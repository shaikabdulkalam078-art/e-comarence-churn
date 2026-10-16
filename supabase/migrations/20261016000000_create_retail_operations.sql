BEGIN;

DROP POLICY IF EXISTS "Anyone can read generated market customers" ON public.market_customers;
DROP POLICY IF EXISTS "Anyone can read generated market purchases" ON public.market_purchases;
DROP POLICY IF EXISTS "Anyone can read generated market offers" ON public.market_recommended_offers;
REVOKE ALL ON public.market_customers, public.market_purchases,
  public.market_recommended_offers, public.market_customer_registrations
  FROM anon, authenticated;

CREATE TABLE public.retail_markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  location TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  product_categories TEXT[] NOT NULL DEFAULT '{}',
  recently_active_days INTEGER NOT NULL DEFAULT 7 CHECK (recently_active_days > 0),
  needs_attention_days INTEGER NOT NULL DEFAULT 14 CHECK (needs_attention_days >= recently_active_days),
  inactive_days INTEGER NOT NULL DEFAULT 30 CHECK (inactive_days >= needs_attention_days),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.retail_market_members (
  market_id UUID NOT NULL REFERENCES public.retail_markets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (market_id, user_id)
);

CREATE FUNCTION public.is_retail_market_member(target_market UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.retail_market_members member
    WHERE member.market_id = target_market
      AND member.user_id = auth.uid()
  );
$$;

CREATE FUNCTION public.is_retail_market_admin(target_market UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.retail_market_members member
    WHERE member.market_id = target_market
      AND member.user_id = auth.uid()
      AND member.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_retail_market_member(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_retail_market_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_retail_market_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_retail_market_admin(UUID) TO authenticated;

CREATE TABLE public.retail_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL REFERENCES public.retail_markets(id) ON DELETE CASCADE,
  customer_number BIGINT GENERATED ALWAYS AS IDENTITY (START WITH 100001),
  customer_code TEXT GENERATED ALWAYS AS ('MK-' || customer_number::TEXT) STORED,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
  mobile TEXT NOT NULL,
  email TEXT,
  location TEXT,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  preferred_language TEXT NOT NULL DEFAULT 'en',
  preferred_contact_method TEXT NOT NULL DEFAULT 'sms'
    CHECK (preferred_contact_method IN ('sms', 'whatsapp', 'email', 'none')),
  marketing_consent BOOLEAN NOT NULL DEFAULT false,
  consent_updated_at TIMESTAMPTZ,
  opted_out_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE (market_id, customer_code),
  UNIQUE (market_id, mobile),
  UNIQUE (market_id, id)
);

CREATE TABLE public.retail_consent_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  consent BOOLEAN NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'staff',
  FOREIGN KEY (market_id, customer_id)
    REFERENCES public.retail_customers(market_id, id) ON DELETE CASCADE
);

CREATE TABLE public.retail_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (market_id, customer_id)
    REFERENCES public.retail_customers(market_id, id) ON DELETE CASCADE
);

CREATE TABLE public.retail_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  receipt_number TEXT NOT NULL,
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (discount_amount >= 0 AND discount_amount <= subtotal),
  final_amount NUMERIC(12, 2) GENERATED ALWAYS AS (subtotal - discount_amount) STORED,
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (market_id, receipt_number),
  UNIQUE (market_id, id),
  FOREIGN KEY (market_id, customer_id)
    REFERENCES public.retail_customers(market_id, id) ON DELETE RESTRICT
);

CREATE TABLE public.retail_purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  purchase_id UUID NOT NULL,
  product_name TEXT NOT NULL CHECK (length(trim(product_name)) > 0),
  category TEXT NOT NULL CHECK (length(trim(category)) > 0),
  quantity NUMERIC(10, 3) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (market_id, purchase_id)
    REFERENCES public.retail_purchases(market_id, id) ON DELETE CASCADE
);

CREATE TABLE public.retail_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL REFERENCES public.retail_markets(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  code TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value > 0),
  categories TEXT[] NOT NULL DEFAULT '{}',
  minimum_purchase NUMERIC(12, 2) CHECK (minimum_purchase IS NULL OR minimum_purchase >= 0),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  eligible_group TEXT NOT NULL DEFAULT 'all',
  maximum_uses INTEGER CHECK (maximum_uses IS NULL OR maximum_uses > 0),
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (market_id, code),
  UNIQUE (market_id, id),
  CHECK (expires_at > starts_at),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);

CREATE TABLE public.retail_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  offer_id UUID,
  recipient TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(trim(body)) > 0),
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval', 'approved', 'scheduled', 'rejected',
                      'cancelled', 'sending', 'sent', 'delivered', 'failed')),
  approved_body TEXT,
  approved_recipient TEXT,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  rejected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  scheduled_at TIMESTAMPTZ,
  idempotency_key UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  provider_message_id TEXT,
  failure_reason TEXT,
  follow_up_period_start DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (market_id, customer_id)
    REFERENCES public.retail_customers(market_id, id) ON DELETE CASCADE,
  FOREIGN KEY (market_id, offer_id)
    REFERENCES public.retail_offers(market_id, id) ON DELETE SET NULL (offer_id),
  CHECK (
    status NOT IN ('approved', 'scheduled', 'sending', 'sent', 'delivered')
    OR (approved_by IS NOT NULL AND approved_at IS NOT NULL
        AND approved_body = body AND approved_recipient = recipient)
  )
);

CREATE UNIQUE INDEX retail_messages_follow_up_unique
  ON public.retail_messages (
    market_id,
    customer_id,
    (coalesce(offer_id, '00000000-0000-0000-0000-000000000000'::UUID)),
    follow_up_period_start
  )
  WHERE follow_up_period_start IS NOT NULL;

CREATE TABLE public.retail_message_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  message_id UUID NOT NULL REFERENCES public.retail_messages(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  details JSONB NOT NULL DEFAULT '{}',
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.retail_purchase_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL,
  purchase_id UUID NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('updated', 'cancelled')),
  before_record JSONB NOT NULL,
  after_record JSONB NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX retail_customers_market_name_idx
  ON public.retail_customers (market_id, full_name);
CREATE INDEX retail_visits_customer_date_idx
  ON public.retail_visits (market_id, customer_id, visited_at DESC);
CREATE INDEX retail_purchases_customer_date_idx
  ON public.retail_purchases (market_id, customer_id, purchased_at DESC)
  WHERE status = 'recorded';
CREATE INDEX retail_messages_market_status_idx
  ON public.retail_messages (market_id, status, created_at DESC);

CREATE FUNCTION public.invalidate_retail_message_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.status IN ('sending', 'sent', 'delivered', 'failed', 'cancelled', 'rejected')
     AND (NEW.body IS DISTINCT FROM OLD.body
          OR NEW.recipient IS DISTINCT FROM OLD.recipient
          OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
          OR NEW.offer_id IS DISTINCT FROM OLD.offer_id) THEN
    RAISE EXCEPTION 'A finalized message cannot be edited';
  END IF;

  IF NEW.body IS DISTINCT FROM OLD.body
     OR NEW.recipient IS DISTINCT FROM OLD.recipient
     OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
     OR NEW.offer_id IS DISTINCT FROM OLD.offer_id THEN
    NEW.status := 'pending_approval';
    NEW.approved_body := NULL;
    NEW.approved_recipient := NULL;
    NEW.approved_by := NULL;
    NEW.approved_at := NULL;
    NEW.scheduled_at := NULL;
  END IF;

  IF NEW.status IN ('sending', 'sent', 'delivered', 'failed')
     AND coalesce(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Only the trusted messaging service can update delivery status';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER retail_message_approval_guard
  BEFORE UPDATE ON public.retail_messages
  FOR EACH ROW EXECUTE FUNCTION public.invalidate_retail_message_approval();

CREATE FUNCTION public.approve_retail_message(target_message UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target public.retail_messages%ROWTYPE;
  consent_is_valid BOOLEAN;
BEGIN
  SELECT * INTO target
  FROM public.retail_messages
  WHERE id = target_message
  FOR UPDATE;

  IF NOT FOUND OR NOT public.is_retail_market_admin(target.market_id) THEN
    RAISE EXCEPTION 'Message not found or administrator access required';
  END IF;
  IF target.status <> 'pending_approval' THEN
    RAISE EXCEPTION 'Only pending messages can be approved';
  END IF;

  SELECT customer.marketing_consent AND customer.opted_out_at IS NULL
         AND customer.mobile = target.recipient
    INTO consent_is_valid
  FROM public.retail_customers customer
  WHERE customer.id = target.customer_id
    AND customer.market_id = target.market_id;

  IF NOT coalesce(consent_is_valid, false) THEN
    RAISE EXCEPTION 'Current promotional consent and recipient must be verified';
  END IF;

  UPDATE public.retail_messages
  SET status = 'approved',
      approved_body = body,
      approved_recipient = recipient,
      approved_by = auth.uid(),
      approved_at = now()
  WHERE id = target_message;

END;
$$;

CREATE FUNCTION public.reject_retail_message(target_message UUID, reason TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target public.retail_messages%ROWTYPE;
BEGIN
  SELECT * INTO target
  FROM public.retail_messages
  WHERE id = target_message
  FOR UPDATE;

  IF NOT FOUND OR NOT public.is_retail_market_admin(target.market_id) THEN
    RAISE EXCEPTION 'Message not found or administrator access required';
  END IF;
  IF target.status <> 'pending_approval' THEN
    RAISE EXCEPTION 'Only pending messages can be rejected';
  END IF;

  UPDATE public.retail_messages
  SET status = 'rejected', rejected_by = auth.uid(), rejected_at = now(),
      rejection_reason = reason
  WHERE id = target_message;

END;
$$;

REVOKE ALL ON FUNCTION public.approve_retail_message(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reject_retail_message(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_retail_message(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_retail_message(UUID, TEXT) TO authenticated;

CREATE FUNCTION public.audit_retail_purchase_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD IS DISTINCT FROM NEW THEN
    INSERT INTO public.retail_purchase_audit
      (market_id, purchase_id, actor_id, action, before_record, after_record)
    VALUES (
      OLD.market_id,
      OLD.id,
      auth.uid(),
      CASE WHEN NEW.status = 'cancelled' THEN 'cancelled' ELSE 'updated' END,
      to_jsonb(OLD),
      to_jsonb(NEW)
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.audit_retail_message_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  event_name TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    event_name := 'draft_created';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    event_name := NEW.status;
  ELSE
    event_name := 'message_edited';
  END IF;

  INSERT INTO public.retail_message_events
    (market_id, message_id, event_type, actor_id, details)
  VALUES (
    NEW.market_id,
    NEW.id,
    event_name,
    auth.uid(),
    jsonb_build_object(
      'recipient', NEW.recipient,
      'body', NEW.body,
      'provider_message_id', NEW.provider_message_id,
      'failure_reason', NEW.failure_reason
    )
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER retail_purchase_audit_trigger
  AFTER UPDATE ON public.retail_purchases
  FOR EACH ROW EXECUTE FUNCTION public.audit_retail_purchase_change();
CREATE TRIGGER retail_message_audit_trigger
  AFTER INSERT OR UPDATE OF status, body, recipient ON public.retail_messages
  FOR EACH ROW EXECUTE FUNCTION public.audit_retail_message_change();
REVOKE ALL ON FUNCTION public.audit_retail_purchase_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_retail_message_change() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.audit_retail_customer_consent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT'
     OR NEW.marketing_consent IS DISTINCT FROM OLD.marketing_consent
     OR NEW.opted_out_at IS DISTINCT FROM OLD.opted_out_at THEN
    INSERT INTO public.retail_consent_events
      (market_id, customer_id, consent, recorded_by, source)
    VALUES (
      NEW.market_id,
      NEW.id,
      NEW.marketing_consent AND NEW.opted_out_at IS NULL,
      auth.uid(),
      'staff'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.set_retail_customer_consent_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.marketing_consent IS DISTINCT FROM OLD.marketing_consent
     OR NEW.opted_out_at IS DISTINCT FROM OLD.opted_out_at THEN
    NEW.consent_updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.audit_retail_customer_consent() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_retail_customer_consent_timestamp() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.invalidate_retail_message_approval() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER retail_customer_consent_audit
  AFTER INSERT OR UPDATE OF marketing_consent, opted_out_at
  ON public.retail_customers
  FOR EACH ROW EXECUTE FUNCTION public.audit_retail_customer_consent();
CREATE TRIGGER retail_customer_consent_timestamp
  BEFORE UPDATE OF marketing_consent, opted_out_at
  ON public.retail_customers
  FOR EACH ROW EXECUTE FUNCTION public.set_retail_customer_consent_timestamp();

ALTER TABLE public.retail_markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_market_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_consent_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_message_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_purchase_audit ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.retail_markets, public.retail_market_members,
  public.retail_customers, public.retail_consent_events, public.retail_visits,
  public.retail_purchases, public.retail_purchase_items, public.retail_offers,
  public.retail_messages, public.retail_message_events, public.retail_purchase_audit
  FROM anon, authenticated;

GRANT SELECT ON public.retail_markets, public.retail_market_members,
  public.retail_customers, public.retail_consent_events, public.retail_visits,
  public.retail_purchases, public.retail_purchase_items, public.retail_offers,
  public.retail_messages, public.retail_message_events, public.retail_purchase_audit
  TO authenticated;
GRANT UPDATE (name, location, contact_phone, contact_email, product_categories,
  recently_active_days, needs_attention_days, inactive_days)
  ON public.retail_markets TO authenticated;
GRANT INSERT, UPDATE ON public.retail_customers, public.retail_purchases,
  public.retail_purchase_items, public.retail_offers
  TO authenticated;
GRANT INSERT ON public.retail_visits
  TO authenticated;
GRANT INSERT ON public.retail_messages TO authenticated;
GRANT UPDATE (body, recipient, offer_id) ON public.retail_messages TO authenticated;
GRANT USAGE ON SEQUENCE public.retail_customers_customer_number_seq TO authenticated;

CREATE POLICY retail_members_read_self ON public.retail_market_members
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY retail_markets_read_member ON public.retail_markets
  FOR SELECT TO authenticated USING (public.is_retail_market_member(id));
CREATE POLICY retail_markets_update_admin ON public.retail_markets
  FOR UPDATE TO authenticated USING (public.is_retail_market_admin(id))
  WITH CHECK (public.is_retail_market_admin(id));

CREATE POLICY retail_customers_market_scope ON public.retail_customers
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_consent_market_scope ON public.retail_consent_events
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_visits_market_scope ON public.retail_visits
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_purchases_market_scope ON public.retail_purchases
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_purchase_items_market_scope ON public.retail_purchase_items
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_offers_market_scope ON public.retail_offers
  FOR ALL TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_messages_market_read ON public.retail_messages
  FOR SELECT TO authenticated USING (public.is_retail_market_member(market_id));
CREATE POLICY retail_messages_market_insert ON public.retail_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_retail_market_member(market_id)
    AND status = 'pending_approval'
  );
CREATE POLICY retail_messages_market_edit ON public.retail_messages
  FOR UPDATE TO authenticated USING (public.is_retail_market_member(market_id))
  WITH CHECK (public.is_retail_market_member(market_id));
CREATE POLICY retail_message_events_market_read ON public.retail_message_events
  FOR SELECT TO authenticated USING (public.is_retail_market_member(market_id));
CREATE POLICY retail_purchase_audit_market_read ON public.retail_purchase_audit
  FOR SELECT TO authenticated USING (public.is_retail_market_member(market_id));

COMMIT;

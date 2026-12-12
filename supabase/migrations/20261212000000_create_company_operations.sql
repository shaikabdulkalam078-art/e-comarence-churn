BEGIN;

CREATE TABLE public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  slug TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.company_memberships (
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL
    CHECK (role IN ('admin', 'retention_manager', 'analyst')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'invited', 'disabled')),
  display_name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, user_id)
);

CREATE TABLE public.company_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT,
  phone TEXT,
  industry TEXT NOT NULL DEFAULT 'Other',
  company_name TEXT,
  plan TEXT NOT NULL DEFAULT 'Starter',
  status TEXT NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'At Risk', 'Inactive')),
  joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
  last_activity_at DATE,
  monthly_revenue NUMERIC(14, 2) NOT NULL DEFAULT 0
    CHECK (monthly_revenue >= 0),
  lifetime_value NUMERIC(14, 2) NOT NULL DEFAULT 0
    CHECK (lifetime_value >= 0),
  purchase_count INTEGER NOT NULL DEFAULT 0 CHECK (purchase_count >= 0),
  engagement NUMERIC(5, 2) NOT NULL DEFAULT 0
    CHECK (engagement >= 0 AND engagement <= 100),
  activity TEXT NOT NULL DEFAULT 'Medium'
    CHECK (activity IN ('High', 'Medium', 'Low')),
  segment TEXT NOT NULL DEFAULT 'Growth',
  location TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, id)
);

CREATE UNIQUE INDEX company_customers_company_email_uidx
  ON public.company_customers(company_id, lower(email))
  WHERE email IS NOT NULL;

CREATE TABLE public.company_customer_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'completed'
    CHECK (status IN ('completed', 'refunded', 'cancelled')),
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_churn_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  probability NUMERIC(5, 4) NOT NULL CHECK (probability >= 0 AND probability <= 1),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
  model_version TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_prediction_factors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  prediction_id UUID NOT NULL,
  factor_name TEXT NOT NULL,
  impact NUMERIC(7, 4) NOT NULL,
  explanation TEXT,
  FOREIGN KEY (company_id, prediction_id)
    REFERENCES public.company_churn_predictions(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_retention_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'phone', 'in_app', 'sms')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  audience JSONB NOT NULL DEFAULT '{}'::JSONB,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, id)
);

CREATE TABLE public.company_campaign_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, campaign_id)
    REFERENCES public.company_retention_campaigns(company_id, id) ON DELETE CASCADE,
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE,
  UNIQUE (campaign_id, customer_id)
);

CREATE TABLE public.company_campaign_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL,
  target_id UUID,
  customer_id UUID,
  event_type TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  FOREIGN KEY (company_id, campaign_id)
    REFERENCES public.company_retention_campaigns(company_id, id) ON DELETE CASCADE,
  FOREIGN KEY (company_id, target_id)
    REFERENCES public.company_campaign_targets(company_id, id) ON DELETE CASCADE,
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  discount_percent NUMERIC(5, 2)
    CHECK (discount_percent IS NULL OR (discount_percent >= 0 AND discount_percent <= 100)),
  discount_amount NUMERIC(14, 2)
    CHECK (discount_amount IS NULL OR discount_amount >= 0),
  audience JSONB NOT NULL DEFAULT '{}'::JSONB,
  usage_limit INTEGER NOT NULL DEFAULT 0 CHECK (usage_limit >= 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'expired')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, id),
  CHECK (discount_percent IS NOT NULL OR discount_amount IS NOT NULL)
);

CREATE TABLE public.company_offer_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revenue_impact NUMERIC(14, 2) NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  FOREIGN KEY (company_id, offer_id)
    REFERENCES public.company_offers(company_id, id) ON DELETE CASCADE,
  FOREIGN KEY (company_id, customer_id)
    REFERENCES public.company_customers(company_id, id) ON DELETE CASCADE
);

CREATE TABLE public.company_report_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL
    CHECK (report_type IN ('monthly_churn', 'customer_retention', 'revenue', 'combined')),
  period_start DATE,
  period_end DATE,
  metrics JSONB NOT NULL DEFAULT '{}'::JSONB,
  monthly_rows JSONB NOT NULL DEFAULT '[]'::JSONB,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE public.company_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX company_customers_company_id_idx
  ON public.company_customers(company_id);
CREATE INDEX company_customers_company_name_idx
  ON public.company_customers(company_id, name);
CREATE INDEX company_customer_activity_customer_idx
  ON public.company_customer_activity(company_id, customer_id, event_at DESC);
CREATE INDEX company_purchases_customer_idx
  ON public.company_purchases(company_id, customer_id, purchased_at DESC);
CREATE INDEX company_predictions_customer_idx
  ON public.company_churn_predictions(company_id, customer_id, generated_at DESC);
CREATE INDEX company_campaign_targets_campaign_idx
  ON public.company_campaign_targets(company_id, campaign_id);
CREATE INDEX company_campaign_events_campaign_idx
  ON public.company_campaign_events(company_id, campaign_id, event_at DESC);
CREATE INDEX company_offer_redemptions_offer_idx
  ON public.company_offer_redemptions(company_id, offer_id, redeemed_at DESC);
CREATE INDEX company_report_snapshots_company_idx
  ON public.company_report_snapshots(company_id, generated_at DESC);

CREATE FUNCTION public.is_company_member(target_company UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_memberships
    WHERE company_id = target_company
      AND user_id = auth.uid()
      AND status = 'active'
  );
$$;

CREATE FUNCTION public.has_company_role(target_company UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_memberships
    WHERE company_id = target_company
      AND user_id = auth.uid()
      AND status = 'active'
      AND role = ANY(allowed_roles)
  );
$$;

CREATE FUNCTION public.is_company_admin(target_company UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_company_role(target_company, ARRAY['admin']);
$$;

REVOKE ALL ON FUNCTION public.is_company_member(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_company_role(UUID, TEXT[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_company_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_company_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_company_role(UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_company_admin(UUID) TO authenticated;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_customer_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_churn_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_prediction_factors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_retention_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_campaign_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_campaign_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_offer_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_report_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.companies, public.company_memberships,
  public.company_customers, public.company_customer_activity,
  public.company_purchases, public.company_churn_predictions,
  public.company_prediction_factors, public.company_retention_campaigns,
  public.company_campaign_targets, public.company_campaign_events,
  public.company_offers, public.company_offer_redemptions,
  public.company_report_snapshots, public.company_audit_logs
  FROM anon, authenticated;

GRANT SELECT ON public.companies, public.company_memberships,
  public.company_customers, public.company_customer_activity,
  public.company_purchases, public.company_churn_predictions,
  public.company_prediction_factors, public.company_retention_campaigns,
  public.company_campaign_targets, public.company_campaign_events,
  public.company_offers, public.company_offer_redemptions,
  public.company_report_snapshots, public.company_audit_logs
  TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.company_customers,
  public.company_customer_activity, public.company_purchases,
  public.company_retention_campaigns, public.company_campaign_targets,
  public.company_offers, public.company_report_snapshots
  TO authenticated;

CREATE POLICY companies_read_member ON public.companies
  FOR SELECT TO authenticated
  USING (public.is_company_member(id));

CREATE POLICY companies_update_admin ON public.companies
  FOR UPDATE TO authenticated
  USING (public.is_company_admin(id))
  WITH CHECK (public.is_company_admin(id));

CREATE POLICY memberships_read_self_or_admin ON public.company_memberships
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_company_admin(company_id)
  );

CREATE POLICY customers_read_member ON public.company_customers
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY customers_insert_manager ON public.company_customers
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY customers_update_manager ON public.company_customers
  FOR UPDATE TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY customers_delete_manager ON public.company_customers
  FOR DELETE TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY activity_read_member ON public.company_customer_activity
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY activity_write_manager ON public.company_customer_activity
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY purchases_read_member ON public.company_purchases
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY purchases_write_manager ON public.company_purchases
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY predictions_read_member ON public.company_churn_predictions
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY prediction_factors_read_member ON public.company_prediction_factors
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY campaigns_read_member ON public.company_retention_campaigns
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY campaigns_write_manager ON public.company_retention_campaigns
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY campaign_targets_read_member ON public.company_campaign_targets
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY campaign_targets_write_manager ON public.company_campaign_targets
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY campaign_events_read_member ON public.company_campaign_events
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY offers_read_member ON public.company_offers
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY offers_write_manager ON public.company_offers
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY redemptions_read_member ON public.company_offer_redemptions
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY report_snapshots_read_member ON public.company_report_snapshots
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY report_snapshots_write_manager ON public.company_report_snapshots
  FOR ALL TO authenticated
  USING (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  )
  WITH CHECK (
    public.has_company_role(company_id, ARRAY['admin', 'retention_manager'])
  );

CREATE POLICY audit_logs_read_admin ON public.company_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_company_admin(company_id));

COMMIT;

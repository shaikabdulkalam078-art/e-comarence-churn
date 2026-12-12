# Retail operations backend setup

The retail operations migration adds market-scoped PostgreSQL tables and row-level security policies. Apply migrations in order using the Supabase CLI or the SQL editor:

1. Apply `20261009000000_create_market_demo_tables.sql` if it has not already been applied.
2. Apply `20261016000000_create_retail_operations.sql`.
3. Create the first `retail_markets` row and its `retail_market_members` admin row from a trusted Supabase SQL session, using the administrator's existing `auth.users.id`. Membership writes are intentionally unavailable to browser clients; use a trusted onboarding process for the initial admin and future staff.
4. Configure Supabase Auth and implement authenticated API access before using customer data outside local development. Never put a service-role key in `VITE_*` variables or browser storage.

The migration revokes anonymous access to the old demo tables but does not delete their rows. Review and archive or remove those records only after confirming they do not contain real customer data.

The schema does not configure an SMS or WhatsApp provider and does not send messages. A trusted server-side sender must re-check consent and the saved approval snapshot before sending, then record provider-confirmed delivery states. Do not enable a browser-side send path.

## ChurnIQ Market app

The browser app reuses `src/lib/supabase.js` and expects `VITE_SUPABASE_URL` plus the public anon key in `.env`. Never use a service-role or secret key in a `VITE_*` variable. Customer registration and live customer search require an authenticated staff user assigned to a market; browser access is constrained by the retail-table RLS policies.

The old `public.customers` and `market_*` tables are separate legacy schemas. Retail workflows use `retail_customers`, `retail_visits`, `retail_purchases`, `retail_purchase_items`, `retail_offers`, and `retail_messages` from the retail operations migration. Apply and verify that migration before using live workflows.

`VITE_MARKET_MAX_DISCOUNT_AMOUNT` sets the example coupon's maximum discount in currency units (default: `250`). Example customers and dashboard figures use separate demo IDs and are never inserted into Supabase. Demo registrations remain in browser local storage. WhatsApp is not configured; coupon downloads do not send messages.

## ChurnIQ Company app

The Company section remains in demo mode by default. Set `VITE_COMPANY_LIVE_DATA=true` only after the Company migration has been reviewed, applied, and verified.

The live Company frontend uses the public Supabase URL and public anon key from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. It never uses a service-role key.

Review `supabase/migrations/20261212000000_create_company_operations.sql` before applying it. The migration creates Company-only tables and RLS policies. It does not change or remove the existing `customers`, `market_*`, or retail tables.

The live database dump currently shows legacy `public.customers` and `public.market_*` tables only. The local retail migration has not been applied to the linked production project. Do not rerun old migrations blindly.

Company access is controlled by `company_memberships`:

- `admin`
- `retention_manager`
- `analyst`

Roles are stored in the database and checked by PostgreSQL RLS. Do not store authorization in user metadata.

Staff account creation uses `supabase/functions/company-create-staff/index.ts`. Deploy that function with the Supabase service-role key configured only as a server secret. The browser must call the function with the user's normal Auth session and never receive the service-role key.

Live test sequence:

1. Review and apply the Company migration in a staging or approved database.
2. Create a test Company and an initial administrator membership through a trusted SQL session or approved onboarding process.
3. Sign in with that administrator account.
4. Set `VITE_COMPANY_LIVE_DATA=true`.
5. Verify customer CRUD, search, dashboard metrics, offers, campaigns, report snapshots, and role restrictions.
6. Test the staff creation function with an admin account.
7. Confirm that analyst and retention-manager users cannot perform unauthorized writes.

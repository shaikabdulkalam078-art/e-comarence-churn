# Retail operations backend setup

The retail operations migration adds market-scoped PostgreSQL tables and row-level security policies. Apply migrations in order using the Supabase CLI or the SQL editor:

1. Apply `20261009000000_create_market_demo_tables.sql` if it has not already been applied.
2. Apply `20261016000000_create_retail_operations.sql`.
3. Create the first `retail_markets` row and its `retail_market_members` admin row from a trusted Supabase SQL session, using the administrator's existing `auth.users.id`. Membership writes are intentionally unavailable to browser clients; use a trusted onboarding process for the initial admin and future staff.
4. Configure Supabase Auth and implement authenticated API access before using customer data outside local development. Never put a service-role key in `VITE_*` variables or browser storage.

The migration revokes anonymous access to the old demo tables but does not delete their rows. Review and archive or remove those records only after confirming they do not contain real customer data.

The schema does not configure an SMS or WhatsApp provider and does not send messages. A trusted server-side sender must re-check consent and the saved approval snapshot before sending, then record provider-confirmed delivery states. Do not enable a browser-side send path.

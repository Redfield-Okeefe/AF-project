-- Additive migration, staging only. Back up first; run as database owner.
BEGIN;
DO $$ BEGIN IF current_database()<>'bnr_academy' THEN RAISE EXCEPTION 'Database bukan bnr_academy'; END IF; END $$;
CREATE TABLE IF NOT EXISTS public.payment_gateway_transactions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 payment_id uuid NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE RESTRICT,
 provider text NOT NULL DEFAULT 'midtrans' CHECK(provider='midtrans'),
 environment text NOT NULL DEFAULT 'sandbox' CHECK(environment='sandbox'),
 order_id text NOT NULL UNIQUE CHECK(order_id ~ '^BNR-SBX-[0-9a-f]{32}$'),
 gateway_transaction_id text UNIQUE,
 gateway_status text NOT NULL DEFAULT 'creating' CHECK(gateway_status IN ('creating','pending','settlement','expire','cancel','deny','failure','review')),
 qr_code_url text,
 last_checked_at timestamptz,
 settlement_at timestamptz,
 review_required boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='bnr_app') THEN
   GRANT SELECT, INSERT, UPDATE ON public.payment_gateway_transactions TO bnr_app;
 END IF;
END $$;
COMMIT;

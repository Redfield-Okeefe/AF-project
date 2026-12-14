-- Additive migration; apply before deploying the updated backend.
BEGIN;
DO $$ BEGIN IF current_database()<>'bnr_academy' THEN RAISE EXCEPTION 'Database bukan bnr_academy'; END IF; END $$;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS publish_at timestamptz;
UPDATE public.announcements SET publish_at=COALESCE(created_at,now()) WHERE publish_at IS NULL;
ALTER TABLE public.announcements ALTER COLUMN publish_at SET DEFAULT now(), ALTER COLUMN publish_at SET NOT NULL;
CREATE INDEX IF NOT EXISTS announcements_publish_at_idx ON public.announcements(publish_at);
COMMIT;

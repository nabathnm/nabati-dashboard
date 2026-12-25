-- Izin Google untuk sinkron harian tanpa membuka aplikasi. Hanya menambah satu tabel.
-- Jalankan setelah 20261227_task_sources.sql.

BEGIN;

CREATE TABLE public.sheets_schedules (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  refresh_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'expired')),
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON COLUMN public.sheets_schedules.refresh_token IS 'Terenkripsi AES-256-GCM. Kuncinya hanya ada di server aplikasi.';

-- Tanpa kebijakan RLS: browser tidak boleh membaca tabel ini, hanya server.
ALTER TABLE public.sheets_schedules ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sheets_schedules FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sheets_schedules TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_sources, public.tasks TO service_role;

COMMIT;

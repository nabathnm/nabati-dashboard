-- Sumber tugas dari Google Sheets. Hanya menambah tabel dan kolom, tidak mengubah
-- atau menghapus tugas yang sudah ada.

BEGIN;

CREATE TABLE public.task_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  spreadsheet_id TEXT NOT NULL CHECK (spreadsheet_id ~ '^[A-Za-z0-9_-]{20,}$'),
  sheet_id BIGINT NOT NULL,
  sheet_title TEXT NOT NULL,
  default_category TEXT NOT NULL DEFAULT 'Lainnya',
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'ok' 
    CHECK (status IN ('ok', 'needs_review', 'missing_rows', 'error')),
  last_error TEXT,
  task_count INTEGER NOT NULL DEFAULT 0,
  dismissed_ids TEXT[] NOT NULL DEFAULT '{}',
  sync_started_at TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (id, user_id),
  UNIQUE (user_id, spreadsheet_id, sheet_id)
);

COMMENT ON COLUMN public.task_sources.sheet_id IS 'gid worksheet, tetap sama walau namanya diganti.';
COMMENT ON COLUMN public.task_sources.config IS 'Pemetaan kolom, format tanggal, dan kamus status.';
COMMENT ON COLUMN public.task_sources.dismissed_ids IS 'external_id tugas yang dihapus pengguna, agar tidak diimpor lagi.';
COMMENT ON COLUMN public.task_sources.sync_started_at IS 'Kunci agar dua sinkron tidak berjalan bersamaan.';

ALTER TABLE public.task_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own task sources"
  ON public.task_sources
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.task_sources FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_sources TO authenticated;

ALTER TABLE public.tasks
  ADD COLUMN source_id UUID,
  ADD COLUMN external_id TEXT,
  ADD COLUMN source_data JSONB,
  ADD COLUMN source_missing_at TIMESTAMPTZ,
  -- Sumber harus milik pengguna yang sama. Hapus sumber tidak menghapus tugasnya.
  ADD CONSTRAINT tasks_source_fkey FOREIGN KEY (source_id, user_id)
    REFERENCES public.task_sources (id, user_id) ON DELETE SET NULL (source_id),
  ADD CONSTRAINT tasks_source_external_id_check
    CHECK (source_id IS NULL OR external_id IS NOT NULL),
  ADD CONSTRAINT tasks_source_external_key UNIQUE (source_id, external_id);

COMMENT ON COLUMN public.tasks.source_data IS 'Nilai terakhir dari sheet, untuk mengetahui apa yang berubah.';
COMMENT ON COLUMN public.tasks.source_missing_at IS 'Terisi jika barisnya tidak ditemukan lagi di sheet.';

CREATE FUNCTION public.remember_dismissed_source_task()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.task_sources
  SET dismissed_ids = array_append(dismissed_ids, OLD.external_id)
  WHERE id = OLD.source_id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER tasks_remember_dismissed
  AFTER DELETE ON public.tasks
  FOR EACH ROW
  WHEN (OLD.source_id IS NOT NULL)
  EXECUTE FUNCTION public.remember_dismissed_source_task();

COMMIT;

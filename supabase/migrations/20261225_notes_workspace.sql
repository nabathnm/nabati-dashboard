-- Mengganti tabel notes lama (Markdown + kategori) dengan halaman bersarang
-- berisi blok JSON.
-- PERINGATAN: semua catatan lama DIHAPUS PERMANEN oleh migrasi ini.

BEGIN;

DROP TABLE IF EXISTS public.notes CASCADE;
DROP FUNCTION IF EXISTS public.handle_notes_updated_at();

CREATE TABLE public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id UUID,
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 300),
  icon TEXT CHECK (char_length(icon) <= 16),
  content JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(content) = 'array'),
  plain_text TEXT NOT NULL DEFAULT '',
  search_text TEXT GENERATED ALWAYS AS (title || E'\n' || plain_text) STORED,
  position DOUBLE PRECISION NOT NULL DEFAULT 0,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  trashed_at TIMESTAMPTZ,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (id, user_id),
  -- Induk harus milik pengguna yang sama. Hapus induk ikut menghapus subhalaman.
  FOREIGN KEY (parent_id, user_id) REFERENCES public.notes (id, user_id) ON DELETE CASCADE
);

COMMENT ON COLUMN public.notes.content IS 'Dokumen BlockNote (array blok).';
COMMENT ON COLUMN public.notes.plain_text IS 'Teks polos dari content, untuk pencarian.';
COMMENT ON COLUMN public.notes.trashed_at IS 'Terisi jika di sampah. Subhalaman ikut tersembunyi lewat induknya.';
COMMENT ON COLUMN public.notes.version IS 'Naik saat judul atau isi berubah, untuk mendeteksi edit dari tab lain.';

CREATE INDEX idx_notes_user_parent ON public.notes (user_id, parent_id, position);
CREATE INDEX idx_notes_parent ON public.notes (parent_id, user_id);

CREATE FUNCTION public.notes_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.version := OLD.version;
    IF (NEW.title, NEW.content) IS DISTINCT FROM (OLD.title, OLD.content) THEN
      NEW.version := OLD.version + 1;
      NEW.updated_at := now();
    END IF;

    -- Halaman tidak boleh dipindah ke dalam dirinya sendiri atau turunannya.
    IF NEW.parent_id IS NOT NULL AND NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
      IF EXISTS (
        WITH RECURSIVE ancestors AS (
          SELECT n.id, n.parent_id FROM public.notes n WHERE n.id = NEW.parent_id
          UNION
          SELECT n.id, n.parent_id
          FROM public.notes n
          JOIN ancestors a ON n.id = a.parent_id
        )
        SELECT 1 FROM ancestors WHERE id = NEW.id
      ) THEN
        RAISE EXCEPTION 'Halaman tidak bisa dipindah ke dalam subhalamannya sendiri'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER notes_before_write
  BEFORE UPDATE ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.notes_before_write();

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own notes"
  ON public.notes
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.notes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;

COMMIT;

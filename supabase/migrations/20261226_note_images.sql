-- Gambar catatan di bucket privat. Jalankan setelah 20261225_notes_workspace.sql.
-- Tidak menghapus data apa pun.

BEGIN;

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS image_paths TEXT[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.notes.image_paths IS
  'Berkas di bucket note-images yang dipakai content, untuk pembersihan saat catatan dihapus.';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'note-images',
  'note-images',
  FALSE,
  10485760, -- 10 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Alamat berkas: <user_id>/<note_id>/<nama acak>. Folder pertama menentukan pemilik.
DROP POLICY IF EXISTS "Users read their own note images" ON storage.objects;
CREATE POLICY "Users read their own note images"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'note-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Users upload their own note images" ON storage.objects;
CREATE POLICY "Users upload their own note images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'note-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Users delete their own note images" ON storage.objects;
CREATE POLICY "Users delete their own note images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'note-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

COMMIT;

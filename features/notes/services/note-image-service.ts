import { supabase } from "@/lib/supabase";

const BUCKET = "note-images";
/** Awalan di isi catatan. URL aslinya dibuat saat tampil karena bucket-nya privat. */
const REF_PREFIX = "note-image:";
const REF_PATTERN = /note-image:([\w./-]+)/g;

const MAX_BYTES = 10 * 1024 * 1024;
const VIEW_SECONDS = 60 * 60;
const EXPORT_SECONDS = 7 * 24 * 60 * 60;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** Alasan berkas ditolak, atau null jika boleh diunggah. */
export function getImageError(file: File): string | null {
  if (!EXTENSIONS[file.type]) {
    return `"${file.name}" tidak didukung. Gunakan PNG, JPG, WebP, GIF, atau AVIF.`;
  }
  if (file.size > MAX_BYTES) {
    return `"${file.name}" terlalu besar. Ukuran maksimal 10 MB.`;
  }
  return null;
}

export async function uploadNoteImage(noteId: string, file: File): Promise<string> {
  const problem = getImageError(file);
  if (problem) throw new Error(problem);

  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) throw new Error("Sesi Anda sudah berakhir. Masuk lagi.");

  const path = `${auth.session.user.id}/${noteId}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) {
    console.error("[notes] mengunggah gambar:", error.message);
    throw new Error(`Gagal mengunggah "${file.name}". Coba lagi.`);
  }
  return REF_PREFIX + path;
}

const signedUrls = new Map<string, { url: string; expiresAt: number }>();

/** Tidak pernah melempar, karena BlockNote tidak menangani kegagalannya. */
export async function resolveNoteImageUrl(ref: string): Promise<string> {
  if (!ref.startsWith(REF_PREFIX)) return ref;

  const cached = signedUrls.get(ref);
  if (cached && cached.expiresAt > Date.now()) return cached.url;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(ref.slice(REF_PREFIX.length), VIEW_SECONDS);
  if (error) {
    console.error("[notes] membuka gambar:", error.message);
    return ref;
  }
  signedUrls.set(ref, {
    url: data.signedUrl,
    expiresAt: Date.now() + (VIEW_SECONDS - 300) * 1000,
  });
  return data.signedUrl;
}

export function getImagePaths(content: readonly unknown[]): string[] {
  const matches = JSON.stringify(content).matchAll(REF_PATTERN);
  return [...new Set([...matches].map(match => match[1]))];
}

/** Ganti referensi gambar dengan tautan sementara agar terbuka di luar aplikasi. */
export async function linkImagesForExport(markdown: string): Promise<string> {
  const paths = [...new Set([...markdown.matchAll(REF_PATTERN)].map(match => match[1]))];
  if (paths.length === 0) return markdown;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, EXPORT_SECONDS);
  if (error) throw new Error("Gagal menyiapkan gambar untuk diunduh.");
  const urls = new Map(data.map(item => [item.path, item.signedUrl]));
  return markdown.replace(REF_PATTERN, (ref, path: string) => urls.get(path) || ref);
}

/** Semua berkas yang pernah diunggah ke catatan ini, termasuk yang sudah tidak dipakai. */
export async function listNoteImages(userId: string, noteId: string): Promise<string[]> {
  const folder = `${userId}/${noteId}`;
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(folder, { limit: 1000 });
  if (error) throw error;
  return data.map(file => `${folder}/${file.name}`);
}

export async function removeNoteImages(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw error;
}

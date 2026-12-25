import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** TOKEN_ENCRYPTION_KEY berisi 32 byte dalam base64. */
export function getEncryptionKey(): Buffer | null {
  const key = Buffer.from(process.env.TOKEN_ENCRYPTION_KEY ?? "", "base64");
  return key.length === 32 ? key : null;
}

/** context mengikat hasilnya ke satu pemilik, jadi tidak bisa dipindah ke baris lain. */
export function encrypt(text: string, key: Buffer, context: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv).setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** null jika kuncinya sudah diganti atau datanya rusak. */
export function decrypt(payload: string, key: Buffer, context: string): string | null {
  try {
    const data = Buffer.from(payload, "base64");
    const decipher = createDecipheriv(ALGORITHM, key, data.subarray(0, IV_BYTES))
      .setAAD(Buffer.from(context))
      .setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const body = data.subarray(IV_BYTES + TAG_BYTES);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import { put } from "@vercel/blob";
import { randomToken } from "./crypto";
import { appSecret } from "./env";

export const MAX_UPLOAD = 8 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"]);

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
const LOCAL_PRIVATE_DIR = path.join(process.cwd(), ".data", "private");

/**
 * Public photos (cars, avatars). Every upload is re-encoded to WebP, which strips EXIF
 * (including GPS), drops anything that is not really an image and keeps pages light on mobile data.
 */
export async function saveImage(file: File, kind: "cars" | "avatars"): Promise<string> {
  if (!IMAGE_TYPES.has(file.type)) throw new Error("Use a JPG, PNG, WebP or AVIF photo.");
  if (file.size > MAX_UPLOAD) throw new Error("Photos must be 8 MB or smaller.");
  const input = Buffer.from(await file.arrayBuffer());
  let out: Buffer;
  try {
    out = await sharp(input, { limitInputPixels: 60_000_000 })
      .rotate()
      .resize(kind === "avatars" ? { width: 400, height: 400, fit: "cover" } : { width: 1600, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
  } catch {
    throw new Error("That file could not be read as a photo.");
  }
  const name = `${kind}/${new Date().toISOString().slice(0, 7)}/${randomToken(12)}.webp`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, out, { access: "public", contentType: "image/webp", addRandomSuffix: false });
    return blob.url;
  }
  const full = path.join(LOCAL_UPLOAD_DIR, name);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, out);
  return `/media/${name}`;
}

export function imageFiles(form: FormData, field: string): File[] {
  return form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}

// ---------- Private documents (IDs, licences, registration books) ----------

/** Separate key from the one used for tokens, derived from APP_SECRET. */
const docKey = () => createHash("sha256").update(Buffer.concat([appSecret(), Buffer.from("drivenest:documents:v1")])).digest();

/**
 * Identity papers are encrypted with AES-256-GCM before they leave the server, under a random name.
 * Even though the store is public by URL, the bytes are useless without APP_SECRET, and the URL is
 * never shown to anyone: files are opened only through /doc/[id], which checks who is asking.
 * Photos are re-encoded (strips EXIF and GPS); PDFs are kept as they are.
 */
export async function saveDocument(file: File): Promise<{ storageKey: string; mime: string; bytes: number }> {
  if (file.size > MAX_UPLOAD) throw new Error("Documents must be 8 MB or smaller.");
  const input = Buffer.from(await file.arrayBuffer());
  let plain: Buffer;
  let mime: string;
  if (file.type === "application/pdf") {
    if (input.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("That file is not a real PDF.");
    plain = input;
    mime = "application/pdf";
  } else if (IMAGE_TYPES.has(file.type)) {
    try {
      plain = await sharp(input, { limitInputPixels: 60_000_000 }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    } catch {
      throw new Error("That file could not be read as a photo.");
    }
    mime = "image/jpeg";
  } else {
    throw new Error("Upload a photo (JPG, PNG, WebP) or a PDF.");
  }
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", docKey(), iv);
  const sealed = Buffer.concat([Buffer.from("DN1"), iv, Buffer.concat([c.update(plain), c.final()]), c.getAuthTag()]);
  const name = `private/${new Date().toISOString().slice(0, 7)}/${randomToken(24)}.bin`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, sealed, { access: "public", contentType: "application/octet-stream", addRandomSuffix: false });
    return { storageKey: blob.url, mime, bytes: plain.length };
  }
  const full = path.join(LOCAL_PRIVATE_DIR, name);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, sealed);
  return { storageKey: `local:${name}`, mime, bytes: plain.length };
}

export async function readDocument(storageKey: string): Promise<Buffer> {
  let sealed: Buffer;
  if (storageKey.startsWith("local:")) {
    const full = path.join(LOCAL_PRIVATE_DIR, storageKey.slice(6));
    if (!full.startsWith(LOCAL_PRIVATE_DIR + path.sep)) throw new Error("Bad document key");
    sealed = await readFile(full);
  } else {
    if (!/^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\//.test(storageKey)) throw new Error("Bad document key");
    const res = await fetch(storageKey, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (!res.ok) throw new Error(`Document fetch ${res.status}`);
    sealed = Buffer.from(await res.arrayBuffer());
  }
  if (sealed.subarray(0, 3).toString("latin1") !== "DN1" || sealed.length < 3 + 12 + 16) throw new Error("Bad document");
  const iv = sealed.subarray(3, 15);
  const tag = sealed.subarray(sealed.length - 16);
  const d = createDecipheriv("aes-256-gcm", docKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(sealed.subarray(15, sealed.length - 16)), d.final()]);
}

export function oneFile(form: FormData, field: string): File | null {
  const f = form.get(field);
  return f instanceof File && f.size > 0 ? f : null;
}

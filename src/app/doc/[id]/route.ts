import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { readDocument } from "@/lib/storage";
import { audit } from "@/lib/audit";

/** Opens a private document for its owner or an admin. Every admin view is logged. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  const doc = await db.document.findUnique({ where: { id: id.slice(0, 40) } });
  if (!doc || (doc.userId !== user.id && user.role !== "ADMIN")) return new Response("Not found", { status: 404 });
  let bytes: Buffer;
  try {
    bytes = await readDocument(doc.storageKey);
  } catch {
    return new Response("This file could not be opened.", { status: 500 });
  }
  if (user.role === "ADMIN" && doc.userId !== user.id) await audit(user.id, "document.view", doc.id, { kind: doc.kind, owner: doc.userId });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": doc.mime,
      "Content-Disposition": `inline; filename="${doc.kind.toLowerCase()}.${doc.mime === "application/pdf" ? "pdf" : "jpg"}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Photos open with nothing else allowed. PDFs need the browser's own viewer, which a strict CSP can break.
      ...(doc.mime === "application/pdf" ? {} : { "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" }),
      "X-Robots-Tag": "noindex",
    },
  });
}

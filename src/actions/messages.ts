"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { displayName, requireUser } from "@/lib/auth";
import { hit } from "@/lib/ratelimit";
import { notify } from "@/lib/notify";
import { str, type FormState } from "@/lib/form";

export async function sendMessage(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const toId = str(form, "toId", 40);
  const body = str(form, "body", 2000);
  const bookingId = str(form, "bookingId", 40) || null;
  const carId = str(form, "carId", 40) || null;
  if (!body) return { ok: false, message: "" };
  if (toId === user.id) return { ok: false, message: "You cannot message yourself." };
  const to = await db.user.findUnique({ where: { id: toId }, select: { id: true, status: true } });
  if (!to || to.status === "SUSPENDED") return { ok: false, message: "This member cannot receive messages." };
  if (!(await hit(`msg:${user.id}`, 60, 600))) return { ok: false, message: "You are sending messages very fast. Wait a few minutes." };
  if (bookingId) {
    const ok = await db.booking.count({ where: { id: bookingId, OR: [{ renterId: user.id, hostId: toId }, { hostId: user.id, renterId: toId }] } });
    if (!ok) return { ok: false, message: "That booking is not between you two." };
  }
  if (carId && !(await db.car.count({ where: { id: carId } }))) return { ok: false, message: "That car no longer exists." };
  // Notify only when this starts a new burst, so a chat does not flood the bell.
  const recent = await db.message.count({ where: { fromId: user.id, toId, createdAt: { gte: new Date(Date.now() - 30 * 60_000) } } });
  await db.message.create({ data: { fromId: user.id, toId, body, bookingId, carId } });
  if (recent === 0) await notify(toId, `New message from ${displayName(user)}`, body.slice(0, 140), `/messages/${user.id}`);
  revalidatePath(`/messages/${toId}`);
  return { ok: true, message: "" };
}

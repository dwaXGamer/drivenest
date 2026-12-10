"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { flushOutbox } from "@/lib/messaging";
import { str, type FormState } from "@/lib/form";
import { carTitle } from "@/lib/cars";

const fail = (message: string): FormState => ({ ok: false, message });

export async function decideHost(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = str(form, "userId", 40);
  const decision = str(form, "decision", 10);
  const note = str(form, "note", 500);
  const u = await db.user.findUnique({ where: { id: userId }, select: { id: true, hostStatus: true, role: true } });
  if (!u || u.role === "ADMIN") return fail("Member not found.");
  if (decision === "approve") {
    await db.user.update({ where: { id: userId }, data: { hostStatus: "ACTIVE", hostNote: note || null } });
    await notify(userId, "You are approved to host", "Your listed cars are now visible to renters. Make sure each car has clear photos and fair prices.", "/hosting", { alert: true });
  } else if (decision === "reject") {
    if (note.length < 5) return fail("Tell the member what to fix. They will see this note.");
    await db.user.update({ where: { id: userId }, data: { hostStatus: "REJECTED", hostNote: note } });
    await notify(userId, "Your host application needs changes", note, "/host", { alert: true });
  } else if (decision === "suspend") {
    if (note.length < 5) return fail("Give a reason. The member will see it.");
    await db.user.update({ where: { id: userId }, data: { hostStatus: "SUSPENDED", hostNote: note } });
    await notify(userId, "Your hosting is suspended", `${note} Your cars are hidden. Existing bookings stay as they are. Contact support to talk about it.`, "/hosting", { alert: true });
  } else if (decision === "restore") {
    await db.user.update({ where: { id: userId }, data: { hostStatus: "ACTIVE", hostNote: note || null } });
    await notify(userId, "Your hosting is active again", "Your listed cars are visible to renters again.", "/hosting");
  } else return fail("Unknown decision.");
  await audit(admin.id, `host.${decision}`, userId, note ? { note } : undefined);
  revalidatePath("/admin/hosts");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Saved and the member was told." };
}

export async function decideLicence(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = str(form, "userId", 40);
  const decision = str(form, "decision", 10);
  const note = str(form, "note", 300);
  if (decision === "verify") {
    await db.user.update({ where: { id: userId }, data: { licenceStatus: "VERIFIED", licenceNote: null } });
    await notify(userId, "Licence verified", "Hosts will see a verified badge on your requests.", "/account");
  } else if (decision === "reject") {
    if (note.length < 5) return fail("Say what is wrong, for example 'photo is blurred' or 'name does not match'.");
    await db.user.update({ where: { id: userId }, data: { licenceStatus: "REJECTED", licenceNote: note } });
    await notify(userId, "Please send your licence again", note, "/account", { alert: true });
  } else return fail("Unknown decision.");
  await audit(admin.id, `licence.${decision}`, userId);
  revalidatePath("/admin/licences");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Saved." };
}

export async function setUserStatus(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = str(form, "userId", 40);
  const to = str(form, "to", 10) === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
  if (userId === admin.id) return;
  await db.user.update({ where: { id: userId }, data: { status: to } });
  if (to === "SUSPENDED") await db.session.deleteMany({ where: { userId } });
  await audit(admin.id, `user.${to.toLowerCase()}`, userId);
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
}

export async function moderateCar(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const carId = str(form, "carId", 40);
  const to = str(form, "to", 10);
  const car = await db.car.findUnique({ where: { id: carId } });
  if (!car) return;
  if (to === "SUSPENDED") {
    await db.car.update({ where: { id: carId }, data: { status: "SUSPENDED" } });
    await notify(car.hostId, `${carTitle(car)} hidden`, `The DriveNest team hid this car. ${str(form, "note", 300) || "Contact support to find out why."}`, `/hosting/cars/${carId}`, { alert: true });
  } else {
    await db.car.update({ where: { id: carId }, data: { status: "PAUSED" } });
    await notify(car.hostId, `${carTitle(car)} can be listed again`, "List it again from your car page when you are ready.", `/hosting/cars/${carId}`);
  }
  await audit(admin.id, `car.admin_${to.toLowerCase()}`, carId);
  revalidatePath("/admin/cars");
}

export async function hideReview(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const r = await db.review.findUnique({ where: { id: str(form, "reviewId", 40) } });
  if (!r) return;
  const hide = !r.hidden;
  await db.$transaction(async (tx) => {
    await tx.review.update({ where: { id: r.id }, data: { hidden: hide } });
    if (r.carId) await tx.car.update({ where: { id: r.carId }, data: hide ? { ratingSum: { decrement: r.rating }, ratingCount: { decrement: 1 } } : { ratingSum: { increment: r.rating }, ratingCount: { increment: 1 } } });
  });
  await audit(admin.id, hide ? "review.hide" : "review.show", r.id);
  revalidatePath("/admin/reviews");
}

/** Sends an in-app notice to everyone, renters only or hosts only. */
export async function broadcast(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const title = str(form, "title", 160);
  const body = str(form, "body", 500);
  const to = str(form, "to", 10);
  if (title.length < 3 || body.length < 5) return fail("Write a title and a message.");
  const where = { role: "MEMBER" as const, status: "ACTIVE" as const, ...(to === "hosts" ? { hostStatus: "ACTIVE" as const } : {}) };
  const users = await db.user.findMany({ where, select: { id: true } });
  await db.notification.createMany({ data: users.map((u) => ({ userId: u.id, title, body, href: str(form, "href", 300).startsWith("/") ? str(form, "href", 300) : null })) });
  await audit(admin.id, "broadcast", to, { title, count: users.length });
  return { ok: true, message: `Sent to ${users.length} member${users.length === 1 ? "" : "s"}.` };
}

export async function retryOutbox(): Promise<void> {
  await requireAdmin();
  await flushOutbox();
  revalidatePath("/admin/outbox");
}

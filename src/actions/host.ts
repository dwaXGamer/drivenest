"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireHost, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { hit } from "@/lib/ratelimit";
import { notify, tellAdmins } from "@/lib/notify";
import { oneFile, saveDocument } from "@/lib/storage";
import { str, type FormState } from "@/lib/form";
import { isProvince } from "@/lib/zw";
import { RESPONSE_HOURS } from "@/lib/bookingflow";

const fail = (message: string, fields?: Record<string, string>): FormState => ({ ok: false, message, fields });

/** Anyone can apply to host. An admin checks their ID before their cars go public. */
export async function applyHost(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/host");
  if (user.role === "ADMIN") return fail("Admin accounts cannot host. Use a separate member account.");
  if (user.hostStatus === "ACTIVE" || user.hostStatus === "PENDING") redirect("/hosting");
  if (user.hostStatus === "SUSPENDED") return fail("Your hosting is suspended. Contact support.");
  const businessName = str(form, "businessName", 160);
  const province = str(form, "province", 60);
  const city = str(form, "city", 80);
  const bio = str(form, "bio", 1000);
  const payEcocash = str(form, "payEcocash", 120);
  const payBank = str(form, "payBank", 500);
  const fields = { businessName, province, city, bio, payEcocash, payBank };
  if (!isProvince(province)) return fail("Choose the province your cars are in.", fields);
  if (city.length < 2) return fail("Enter the town or city your cars are in.", fields);
  if (form.get("terms") !== "on") return fail("Please accept the host rules to continue.", fields);
  const id = oneFile(form, "nationalId");
  const hasId = await db.document.count({ where: { userId: user.id, kind: "NATIONAL_ID" } });
  if (!id && !hasId) return fail("Add a photo of your national ID or passport.", fields);
  if (!(await hit(`doc:${user.id}`, 20, 3600))) return fail("Too many uploads. Try later.", fields);
  try {
    if (id) {
      const saved = await saveDocument(id);
      await db.document.deleteMany({ where: { userId: user.id, kind: "NATIONAL_ID" } });
      await db.document.create({ data: { userId: user.id, kind: "NATIONAL_ID", ...saved } });
    }
    const biz = oneFile(form, "businessDoc");
    if (biz) await db.document.create({ data: { userId: user.id, kind: "BUSINESS_REGISTRATION", ...(await saveDocument(biz)) } });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed.", fields);
  }
  await db.user.update({
    where: { id: user.id },
    data: { businessName: businessName || null, province, city, bio: bio || null, payEcocash: payEcocash || null, payBank: payBank || null, hostStatus: "PENDING", hostAppliedAt: new Date(), hostNote: null },
  });
  await audit(user.id, "host.apply");
  await tellAdmins("New host to check", `${businessName || user.name} in ${city} asked to host.`, "/admin/hosts");
  await notify(user.id, "Your host application is in", "Add your first car now. Renters will see it once we have checked your ID, usually within a day.", "/hosting/cars/new");
  revalidatePath("/", "layout");
  redirect("/hosting");
}

export async function saveHostSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const businessName = str(form, "businessName", 160);
  const bio = str(form, "bio", 1000);
  const payEcocash = str(form, "payEcocash", 120);
  const payBank = str(form, "payBank", 500);
  const responseHours = Number(str(form, "responseHours", 3));
  if (!RESPONSE_HOURS.includes(responseHours)) return fail("Choose how fast you answer requests.");
  await db.user.update({ where: { id: user.id }, data: { businessName: businessName || null, bio: bio || null, payEcocash: payEcocash || null, payBank: payBank || null, responseHours } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

import { PrismaClient } from "@prisma/client";
import { expect, type Page } from "@playwright/test";
import { TEST_DB } from "../../playwright.config";

export const PW = "the road to kariba is long";
export const db = new PrismaClient({ datasources: { db: { url: TEST_DB } } });
export const PHOTO = "tests/e2e/fixtures/photo.jpg";

export async function signIn(page: Page, email: string, password = PW) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

export async function register(page: Page, who: { name: string; email: string; phone: string; host?: boolean }) {
  await page.context().clearCookies();
  await page.goto("/register");
  await page.getByLabel("Full name").fill(who.name);
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Phone (WhatsApp)").fill(who.phone);
  await page.getByLabel("Password").fill(PW);
  if (who.host) await page.getByLabel(/I also want to list a car/).check();
  await page.getByLabel(/community rules/).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(who.host ? /\/host$/ : /\/trips$/);
}

/** Latest message the app "sent" to this address (outbox, log-only mode in tests). */
export async function lastMessageTo(to: string): Promise<string> {
  const row = await db.outbox.findFirst({ where: { to }, orderBy: { createdAt: "desc" } });
  return row?.body ?? "";
}

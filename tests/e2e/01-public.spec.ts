import { expect, test } from "@playwright/test";

test("public pages load under the strict CSP with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const path of ["/", "/cars", "/host", "/how-it-works", "/rules", "/help", "/login", "/register"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    expect(res?.headers()["content-security-policy"]).toContain("nonce-");
  }
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your car for the trip");
  expect(errors).toEqual([]);
});

test("private pages send visitors to sign in", async ({ page }) => {
  for (const path of ["/trips", "/hosting", "/admin", "/account"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, "%2F")}`));
  }
  const doc = await page.request.get("/doc/anything");
  expect(doc.status()).toBe(401);
});

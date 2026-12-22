import { test, expect } from "@playwright/test";

test("pages work under the CSP without violations", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  for (const url of ["/", "/outages", "/outages?view=timeline"]) {
    await page.goto(url);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveCount(0);
  }
  expect(violations).toEqual([]);
});

test("injected inline scripts are blocked", async ({ page }) => {
  await page.goto("/");
  const ran = await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.__injected = true";
    document.body.append(script);
    return "__injected" in window;
  });
  expect(ran).toBe(false);
});

test("hostile timeline parameters do not freeze the page", async ({ page }) => {
  for (const query of ["range=1y&offset=999999999", "range=constructor", "areas=constructor"]) {
    await page.goto(`/outages?view=timeline&${query}`);
    await expect(page.getByRole("button", { name: "次の期間" })).toBeVisible();
  }
});

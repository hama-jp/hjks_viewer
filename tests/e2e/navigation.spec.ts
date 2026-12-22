import { test, expect } from "@playwright/test";

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 667 },
]) {
  test.describe(`Navigation (${viewport.width}px)`, () => {
    test.use({ viewport });

    test("moves between the two tabs and marks the current one", async ({ page }) => {
      await page.goto("/");
      const nav = page.getByRole("navigation", { name: "メイン" });
      await expect(nav.getByRole("link")).toHaveText(["概況", "停止情報"]);
      await expect(nav.locator("[aria-current=page]")).toHaveText("概況");

      await nav.getByRole("link", { name: "停止情報" }).click();
      await expect(page.locator("h1")).toHaveText("停止情報");
      await expect(nav.locator("[aria-current=page]")).toHaveText("停止情報");
    });

    test("pages do not scroll horizontally", async ({ page }) => {
      for (const url of ["/", "/outages", "/outages?view=timeline"]) {
        await page.goto(url);
        await expect(page.getByRole("status")).toHaveCount(0);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, url).toBeLessThanOrEqual(0);
      }
    });
  });
}

test("old timeline URL keeps its filters", async ({ page }) => {
  await page.goto("/timeline?areas=3");
  await expect(page).toHaveURL(/\/outages\?areas=3&view=timeline/);
  await expect(page.getByRole("button", { name: "タイムライン" })).toHaveAttribute("aria-pressed", "true");
});

test("should show 404 for unknown routes", async ({ page }) => {
  const response = await page.goto("/unknown-page");
  expect(response?.status()).toBe(404);
});

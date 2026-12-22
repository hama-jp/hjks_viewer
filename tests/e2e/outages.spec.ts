import { test, expect } from "@playwright/test";

test.describe("Outages list", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/outages");
    await expect(page.locator("table tbody tr").first()).toBeVisible();
  });

  test("filters by search text", async ({ page }) => {
    await page.getByRole("searchbox").fill("北海道");
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator("table tbody tr").first()).toContainText("北海道");
  });

  test("filters by area and clears", async ({ page }) => {
    await page.getByRole("region", { name: "絞り込み" }).getByRole("button", { name: "エリア" }).click();
    await page.getByRole("checkbox", { name: /東京/ }).check();
    await expect(page).toHaveURL(/areas=3/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "エリア" })).toBeHidden();
    await page.getByRole("button", { name: "条件をクリア" }).click();
    await expect(page).not.toHaveURL(/areas=/);
  });

  test("keeps existing conditions when opened with a query", async ({ page }) => {
    await page.goto("/outages?areas=3");
    await page.getByRole("button", { name: /^予定/ }).click();
    await expect(page).toHaveURL(/areas=3&status=scheduled/);
    await expect(page.getByRole("button", { name: /^予定/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("switches status", async ({ page }) => {
    await page.getByRole("button", { name: /^予定/ }).click();
    await expect(page).toHaveURL(/status=scheduled/);
  });

  test("sorts by update time", async ({ page }) => {
    await page.getByRole("button", { name: "更新日時" }).click();
    await expect(page).toHaveURL(/sort=upddt&dir=desc/);
    await expect(page.locator("th", { hasText: "更新日時" })).toHaveAttribute("aria-sort", "descending");
  });

  test("opens the detail with the update time and closes on Escape", async ({ page }) => {
    await page.locator("table tbody tr").first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("情報の更新日時");
    await expect(dialog).toContainText("停止原因");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

for (const width of [1024, 1120, 1280, 1600]) {
  test(`table stays inside its panel at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const status of ["active", "all"]) {
      await page.goto(`/outages?status=${status}`);
      await expect(page.locator("table tbody tr").first()).toBeVisible();
      const overflow = await page.evaluate(() => {
        const panel = document.querySelector("table")!.parentElement!.getBoundingClientRect();
        const outside = [...document.querySelectorAll("table, th, td")].filter(
          (el) => el.getBoundingClientRect().right > panel.right + 0.5
        ).length;
        // 日付などの省略しない列が、隣の列へはみ出していないか
        const clipped = [...document.querySelectorAll("td.whitespace-nowrap, th")].filter(
          (el) => el.scrollWidth > el.clientWidth + 1
        ).length;
        return { outside, clipped };
      });
      expect(overflow).toEqual({ outside: 0, clipped: 0 });
    }
  });
}

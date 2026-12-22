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

import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test("shows totals and breakdowns", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("現在の停止状況");
    await expect(page.getByText("停止容量合計")).toBeVisible();
    await expect(page.getByRole("heading", { name: "エリア別" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "発電形式別" })).toBeVisible();
  });

  test("states the selection rule of the major outage list", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/停止容量30万kW（300 MW）以上、開始から1年以内/)).toBeVisible();
  });

  test("breakdown row opens the filtered list", async ({ page }) => {
    await page.goto("/");
    await page.locator('a[href="/outages?areas=3"]').click();
    await expect(page.locator("h1")).toContainText("停止情報");
    await expect(page.getByRole("button", { name: /エリア 東京/ })).toBeVisible();
  });
});

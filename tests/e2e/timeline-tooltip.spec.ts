import { test, expect } from "@playwright/test";

test.describe("Timeline", () => {
  test("shows details on hover and opens the panel on click", async ({ page }) => {
    await page.goto("/outages?view=timeline");
    const bar = page.getByTestId("timeline-bar").first();
    await bar.hover();
    const tooltip = page.getByRole("tooltip");
    for (const label of ["停止開始", "復旧予定", "期間", "更新日時"]) {
      await expect(tooltip).toContainText(label);
    }
    await bar.click();
    await expect(page.getByRole("dialog")).toContainText("情報の更新日時");
  });

  test("changes the range and moves the window", async ({ page }) => {
    await page.goto("/outages?view=timeline");
    await page.getByRole("button", { name: "1年" }).click();
    await expect(page).toHaveURL(/range=1y/);
    await page.getByRole("button", { name: "次の期間" }).click();
    await expect(page).toHaveURL(/offset=1/);
    await page.getByRole("button", { name: "今日" }).click();
    await expect(page).not.toHaveURL(/offset=/);
  });
});

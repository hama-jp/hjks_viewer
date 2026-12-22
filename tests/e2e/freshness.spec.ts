import { test, expect } from "@playwright/test";

for (const [now, expected] of [
  ["2026-12-22T00:00:00Z", /次回更新の目安 \d+\/\d+ \d+時〜(\d+\/\d+ )?\d+時ごろ/],
  ["2030-01-01T00:00:00Z", /次回更新の目安 通常より遅れています/],
] as const) {
  test(`shows the next update estimate at ${now}`, async ({ page }) => {
    // 表示がデータの中身に左右されないよう、取得日時と履歴を固定する
    const generatedAt = "2026-12-21T22:54:00.000Z";
    const history = [54, 48, 42, 36, 30, 24, 18, 12, 6, 0].map((h) =>
      new Date(Date.parse(generatedAt) - h * 3600_000).toISOString()
    );
    await page.route("**/data/update-history.json", (route) => route.fulfill({ json: history }));
    await page.route("**/data/outages-current.json", (route) =>
      route.fulfill({
        json: {
          meta: { generatedAt, source: "csv", recordCount: 0 },
          records: [],
        },
      })
    );
    await page.clock.setFixedTime(new Date(now));
    await page.goto("/");
    await expect(page.locator("header").getByText(expected)).toBeVisible();
  });
}

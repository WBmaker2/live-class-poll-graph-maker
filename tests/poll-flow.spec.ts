import { expect, test } from "@playwright/test";

test("teacher runs a poll and reviews all three graph types", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "우리 반 통계청" })).toBeVisible();
  await page.getByRole("button", { name: /피자에 투표/ }).click();
  await page.getByRole("button", { name: /피자에 투표/ }).click();
  await page.getByRole("button", { name: /치킨에 투표/ }).click();

  await expect(page.getByText("총 3표")).toBeVisible();
  await page.getByRole("button", { name: "결과 보기" }).click();

  await expect(page.getByRole("heading", { name: "결과 그래프" })).toBeVisible();
  const barChartPanel = page.getByRole("article", { name: "막대그래프 결과" });
  const pieChartPanel = page.getByRole("article", { name: "원그래프 결과" });
  const stripChartPanel = page.getByRole("article", { name: "띠그래프 결과" });

  await expect(barChartPanel).toBeVisible();
  await expect(pieChartPanel).toBeVisible();
  await expect(stripChartPanel).toBeVisible();
  await expect(page.getByTestId("strip-graph")).toBeVisible();

  const barCanvas = barChartPanel.locator("canvas");
  const pieCanvas = pieChartPanel.locator("canvas");

  await expect(barCanvas).toBeVisible();
  await expect(pieCanvas).toBeVisible();

  const barCanvasBox = await barCanvas.boundingBox();
  const pieCanvasBox = await pieCanvas.boundingBox();
  expect(barCanvasBox, "막대그래프 canvas는 렌더링돼야 합니다.").toBeTruthy();
  expect(pieCanvasBox, "원그래프 canvas는 렌더링돼야 합니다.").toBeTruthy();
  if (barCanvasBox) {
    expect(barCanvasBox.width).toBeGreaterThan(0);
    expect(barCanvasBox.height).toBeGreaterThan(0);
  }
  if (pieCanvasBox) {
    expect(pieCanvasBox.width).toBeGreaterThan(0);
    expect(pieCanvasBox.height).toBeGreaterThan(0);
  }

  const overflowContainers = [".app-shell", ".result-dashboard", ".graph-grid"];
  for (const selector of overflowContainers) {
    const container = page.locator(selector);
    await expect(container).toBeVisible();
    const hasHorizontalOverflow = await container.evaluate((element) => {
      return element.scrollWidth > element.clientWidth;
    });
    expect(hasHorizontalOverflow, `${selector}는 가로 오버플로우가 없어야 합니다.`).toBe(false);
  }
});

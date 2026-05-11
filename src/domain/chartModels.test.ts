import { describe, expect, it } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import { castVote } from "./poll";
import {
  buildBarChartData,
  buildPieChartData,
  buildStripSegments,
  getLeadingOptionLabels,
} from "./chartModels";

describe("chart model helpers", () => {
  it("builds Chart.js bar chart data from poll options", () => {
    const poll = castVote(castVote(createDefaultPoll(), "pizza"), "chicken");
    const chartData = buildBarChartData(poll);

    expect(chartData.labels).toEqual(["피자", "치킨", "떡볶이", "햄버거"]);
    expect(chartData.datasets[0].data).toEqual([1, 1, 0, 0]);
    expect(chartData.datasets[0].backgroundColor).toEqual([
      "#2563eb",
      "#dc2626",
      "#16a34a",
      "#f59e0b",
    ]);
  });

  it("builds Chart.js pie chart data from poll options", () => {
    const poll = castVote(createDefaultPoll(), "tteokbokki");
    const chartData = buildPieChartData(poll);

    expect(chartData.labels).toEqual(["피자", "치킨", "떡볶이", "햄버거"]);
    expect(chartData.datasets[0].data).toEqual([0, 0, 1, 0]);
  });

  it("creates strip graph segments with rounded percentages", () => {
    let poll = createDefaultPoll();
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "burger");

    expect(buildStripSegments(poll)).toEqual([
      {
        id: "pizza",
        label: "피자",
        votes: 2,
        color: "#2563eb",
        percent: 67,
        displayPercent: "66.7",
      },
      {
        id: "chicken",
        label: "치킨",
        votes: 0,
        color: "#dc2626",
        percent: 0,
        displayPercent: "0",
      },
      {
        id: "tteokbokki",
        label: "떡볶이",
        votes: 0,
        color: "#16a34a",
        percent: 0,
        displayPercent: "0",
      },
      {
        id: "burger",
        label: "햄버거",
        votes: 1,
        color: "#f59e0b",
        percent: 33,
        displayPercent: "33.3",
      },
    ]);
  });

  it("returns 0 percent segments when there are no votes", () => {
    const poll = createDefaultPoll();

    expect(buildStripSegments(poll).map((segment) => segment.percent)).toEqual([0, 0, 0, 0]);
  });

  it("finds every tied leading option", () => {
    let poll = createDefaultPoll();
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "chicken");

    expect(getLeadingOptionLabels(poll)).toEqual(["피자", "치킨"]);
  });

  it("keeps strip percentages summed to 100 while preserving non-zero segments", () => {
    let poll = createDefaultPoll();
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "chicken");
    poll = castVote(poll, "tteokbokki");

    const segments = buildStripSegments(poll);
    const totalPercent = segments.reduce((sum, segment) => sum + segment.percent, 0);

    expect(totalPercent).toBe(100);
    expect(segments[0].percent).toBe(34);
    expect(segments[1].percent).toBe(33);
    expect(segments[2].percent).toBe(33);
    expect(segments[3].percent).toBe(0);
    expect(segments.map((segment) => segment.displayPercent)).toEqual(["33.3", "33.3", "33.3", "0"]);
    expect(segments.filter((segment) => segment.votes > 0).every((segment) => segment.percent > 0)).toBe(true);
  });
});

import type { ChartData } from "chart.js";
import type { PollState } from "./poll";
import { totalVotes } from "./poll";

export type StripSegment = {
  id: string;
  label: string;
  votes: number;
  color: string;
  percent: number;
  displayPercent: string;
};

function formatDisplayPercent(votes: number, total: number): string {
  if (total === 0) {
    return "0";
  }

  const percent = (votes / total) * 100;
  const rounded = Math.round(percent * 10) / 10;

  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function buildBarChartData(poll: PollState): ChartData<"bar", number[], string> {
  return {
    labels: poll.options.map((option) => option.label),
    datasets: [
      {
        label: "득표수",
        data: poll.options.map((option) => option.votes),
        backgroundColor: poll.options.map((option) => option.color),
        borderRadius: 8,
      },
    ],
  };
}

export function buildPieChartData(poll: PollState): ChartData<"pie", number[], string> {
  return {
    labels: poll.options.map((option) => option.label),
    datasets: [
      {
        label: "득표 비율",
        data: poll.options.map((option) => option.votes),
        backgroundColor: poll.options.map((option) => option.color),
        borderColor: "#ffffff",
        borderWidth: 2,
      },
    ],
  };
}

export function buildStripSegments(poll: PollState): StripSegment[] {
  const total = totalVotes(poll);

  const options = poll.options;

  if (total === 0) {
    return options.map((option) => ({
      id: option.id,
      label: option.label,
      votes: option.votes,
      color: option.color,
      percent: 0,
      displayPercent: "0",
    }));
  }

  const withRaw = options.map((option, index) => {
    const raw = (option.votes / total) * 100;
    return { option, index, raw, floor: Math.floor(raw) };
  });

  let remaining = 100 - withRaw.reduce((sum, item) => sum + item.floor, 0);
  const segmentsByRemainder = [...withRaw]
    .filter((item) => item.option.votes > 0)
    .sort((a, b) => {
      const diff = b.raw - Math.floor(b.raw) - (a.raw - Math.floor(a.raw));
      if (diff === 0) {
        return a.index - b.index;
      }
      return diff;
    });

  const rounded = withRaw.map((item) => item.floor);
  for (let i = 0; i < segmentsByRemainder.length && remaining > 0; i += 1) {
    rounded[segmentsByRemainder[i].index] += 1;
    remaining -= 1;
  }

  return options.map((option, index) => ({
    id: option.id,
    label: option.label,
    votes: option.votes,
    color: option.color,
    percent: rounded[index] ?? 0,
    displayPercent: formatDisplayPercent(option.votes, total),
  }));
}

export function getLeadingOptionLabels(poll: PollState): string[] {
  const highest = Math.max(...poll.options.map((option) => option.votes));

  if (highest === 0) {
    return [];
  }

  return poll.options
    .filter((option) => option.votes === highest)
    .map((option) => option.label);
}

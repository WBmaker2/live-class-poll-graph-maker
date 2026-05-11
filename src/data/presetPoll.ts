import type { PollState } from "../domain/poll";

export const pollColors = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b"] as const;

export function createDefaultPoll(): PollState {
  return {
    question: "다음 주 체육 시간에 하고 싶은 활동은?",
    options: [
      { id: "pizza", label: "피자", votes: 0, color: pollColors[0] },
      { id: "chicken", label: "치킨", votes: 0, color: pollColors[1] },
      { id: "tteokbokki", label: "떡볶이", votes: 0, color: pollColors[2] },
      { id: "burger", label: "햄버거", votes: 0, color: pollColors[3] },
    ],
  };
}

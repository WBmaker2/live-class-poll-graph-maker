import type { PollState } from "../domain/poll";

export type PollPreset = {
  id: string;
  title: string;
  question: string;
  optionLabels: [string, string, string, string];
};

export const pollPresets: PollPreset[] = [
  {
    id: "pe-activity",
    title: "체육 활동 정하기",
    question: "다음 주 체육 시간에 하고 싶은 활동은?",
    optionLabels: ["축구", "피구", "줄넘기", "발야구"],
  },
  {
    id: "field-trip",
    title: "현장체험학습 장소",
    question: "현장체험학습으로 가고 싶은 곳은?",
    optionLabels: ["과학관", "박물관", "생태공원", "도서관"],
  },
  {
    id: "class-meeting",
    title: "학급회의 안건",
    question: "우리 반에서 먼저 정하면 좋을 안건은?",
    optionLabels: ["자리 바꾸기", "학급 규칙", "놀이 시간", "청소 역할"],
  },
];

export function applyPollPreset(poll: PollState, preset: PollPreset): PollState {
  return {
    ...poll,
    question: preset.question,
    options: poll.options.map((option, index) => ({
      ...option,
      label: preset.optionLabels[index],
      votes: 0,
    })),
  };
}

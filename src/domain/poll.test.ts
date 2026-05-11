import { describe, expect, it } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import {
  castVote,
  resetVotes,
  totalVotes,
  updateOptionLabel,
  updateQuestion,
} from "./poll";

describe("poll helpers", () => {
  it("casts a vote without mutating the original poll", () => {
    const poll = createDefaultPoll();
    const updated = castVote(poll, "pizza");

    expect(updated.options.find((option) => option.id === "pizza")?.votes).toBe(1);
    expect(poll.options.find((option) => option.id === "pizza")?.votes).toBe(0);
    expect(totalVotes(updated)).toBe(1);
  });

  it("ignores an unknown option id", () => {
    const poll = createDefaultPoll();
    const updated = castVote(poll, "not-real");

    expect(updated).toEqual(poll);
  });

  it("resets votes while keeping the question and option labels", () => {
    const poll = castVote(castVote(createDefaultPoll(), "chicken"), "tteokbokki");
    const reset = resetVotes(poll);

    expect(totalVotes(reset)).toBe(0);
    expect(reset.question).toBe("다음 주 체육 시간에 하고 싶은 활동은?");
    expect(reset.options.map((option) => option.label)).toEqual([
      "피자",
      "치킨",
      "떡볶이",
      "햄버거",
    ]);
  });

  it("updates teacher-authored question and option labels", () => {
    const poll = createDefaultPoll();
    const updatedQuestion = updateQuestion(poll, "현장체험학습으로 가고 싶은 곳은?");
    const updatedOption = updateOptionLabel(updatedQuestion, "pizza", "과학관");

    expect(updatedOption.question).toBe("현장체험학습으로 가고 싶은 곳은?");
    expect(updatedOption.options[0].label).toBe("과학관");
  });

  it("keeps the previous label when an edited option is blank", () => {
    const poll = createDefaultPoll();
    const updated = updateOptionLabel(poll, "pizza", "   ");

    expect(updated.options[0].label).toBe("피자");
  });
});

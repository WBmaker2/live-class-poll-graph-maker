import { describe, expect, it } from "vitest";
import { normalizeRoomId, replaceOptionLabelPreservingVotes } from "./pollRoomService";

describe("normalizeRoomId", () => {
  it("normalizes user input and falls back when invalid", () => {
    expect(normalizeRoomId("  Classroom  ")).toBe("classroom");
    expect(normalizeRoomId("Class  Room 01")).toBe("class-room-01");
    expect(normalizeRoomId("방 코드 01")).toBe("classroom");
    expect(normalizeRoomId("AA")).toBe("classroom");
    expect(normalizeRoomId("my-very-long-room-name-12")).toBe("my-very-long-room-name-12");
  });

  it("removes trailing whitespace after normalization", () => {
    expect(normalizeRoomId("  alpha-room-01   ")).toBe("alpha-room-01");
  });
});

describe("replaceOptionLabelPreservingVotes", () => {
  it("updates only matching option label and keeps votes intact", () => {
    const result = replaceOptionLabelPreservingVotes(
      [
        { id: "a", label: "기본", votes: 2, color: "#111111" },
        { id: "b", label: "보조", votes: 4, color: "#222222" },
      ],
      "a",
      "  새로운 라벨  ",
    );

    expect(result[0]).toEqual({
      id: "a",
      label: "새로운 라벨",
      votes: 2,
      color: "#111111",
    });
    expect(result[1]).toEqual({
      id: "b",
      label: "보조",
      votes: 4,
      color: "#222222",
    });
  });
});

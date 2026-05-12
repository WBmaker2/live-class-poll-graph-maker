import { describe, expect, it } from "vitest";
import { normalizeRoomId } from "./pollRoomService";

describe("normalizeRoomId", () => {
  it("normalizes user input and falls back when invalid", () => {
    expect(normalizeRoomId("  Classroom  ")).toBe("classroom");
    expect(normalizeRoomId("Class  Room 01")).toBe("class-room-01");
    expect(normalizeRoomId("방 코드 01")).toBe("classroom"); 
    expect(normalizeRoomId("AA")).toBe("classroom");
    expect(normalizeRoomId("my-very-long-room-name-12")).toBe("my-very-long-room-name-12");
  });
});

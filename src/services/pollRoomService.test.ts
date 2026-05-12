import { describe, expect, it, vi } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import * as pollRoomService from "./pollRoomService";

const runTransactionMock = vi.fn();
const docMock = vi.fn();
const getMock = vi.fn();

vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...actual,
    doc: (...args: unknown[]) => docMock(...args),
    getDoc: vi.fn(),
    onSnapshot: vi.fn(),
    runTransaction: (...args: unknown[]) => runTransactionMock(...args),
    updateDoc: vi.fn(),
    setDoc: vi.fn(),
  };
});

vi.mock("./firebaseConfig", () => ({
  getFirebaseRuntime: () => ({
    configured: true,
    app: {} as never,
    db: {} as never,
    missingKeys: [],
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("normalizeRoomId", () => {
  it("normalizes user input and falls back when invalid", () => {
    expect(pollRoomService.normalizeRoomId("  Classroom  ")).toBe("classroom");
    expect(pollRoomService.normalizeRoomId("Class  Room 01")).toBe("class-room-01");
    expect(pollRoomService.normalizeRoomId("방 코드 01")).toBe("classroom");
    expect(pollRoomService.normalizeRoomId("AA")).toBe("classroom");
    expect(pollRoomService.normalizeRoomId("my-very-long-room-name-12")).toBe("my-very-long-room-name-12");
  });

  it("removes trailing whitespace after normalization", () => {
    expect(pollRoomService.normalizeRoomId("  alpha-room-01   ")).toBe("alpha-room-01");
  });
});

describe("replaceOptionLabelPreservingVotes", () => {
  it("updates only matching option label and keeps votes intact", () => {
    const result = pollRoomService.replaceOptionLabelPreservingVotes(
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

describe("ensurePollRoom", () => {
  it("creates room document only when missing", async () => {
    const roomRef = { id: "roomRef" };
    const fallbackPoll = createDefaultPoll();
    const existsFalse = { exists: () => false } as const;
    const setFromTransaction = vi.fn();

    docMock.mockReturnValueOnce(roomRef);
    runTransactionMock.mockImplementation(async (_db: unknown, callback: (tx: { get: unknown; set: typeof setFromTransaction }) => Promise<void>) => {
      const tx = {
        get: getMock.mockResolvedValueOnce(existsFalse),
        set: setFromTransaction,
      } as unknown as { get: typeof getMock; set: typeof setFromTransaction };

      await callback(tx);
    });

    await pollRoomService.ensurePollRoom("Class Room", fallbackPoll);

    expect(runTransactionMock).toHaveBeenCalledTimes(1);
    expect(docMock).toHaveBeenCalledWith({}, "pollRooms", "class-room");
    expect(setFromTransaction).toHaveBeenCalledTimes(1);
    expect(setFromTransaction).toHaveBeenCalledWith(roomRef, expect.objectContaining({
      question: fallbackPoll.question,
      options: fallbackPoll.options,
      showResults: false,
    }));
  });

  it("does not overwrite existing room", async () => {
    const roomRef = { id: "roomRef" };
    const fallbackPoll = createDefaultPoll();
    const existsTrue = { exists: () => true } as const;
    const setFromTransaction = vi.fn();

    docMock.mockReturnValueOnce(roomRef);
    runTransactionMock.mockImplementation(async (_db: unknown, callback: (tx: { get: unknown; set: typeof setFromTransaction }) => Promise<void>) => {
      const tx = {
        get: getMock.mockResolvedValueOnce(existsTrue),
        set: setFromTransaction,
      } as unknown as { get: typeof getMock; set: typeof setFromTransaction };

      await callback(tx);
    });

    await pollRoomService.ensurePollRoom("Class Room", fallbackPoll);

    expect(setFromTransaction).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import * as pollRoomService from "./pollRoomService";

const runTransactionMock = vi.fn();
const docMock = vi.fn((_db: unknown, _collection: string, id: string) => ({ id }));
const updateDocMock = vi.fn();
const onSnapshotMock = vi.fn();

vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...actual,
    doc: (...args: [unknown, string, string]) => docMock(...args),
    onSnapshot: (...args: unknown[]) => onSnapshotMock(...args),
    runTransaction: (...args: unknown[]) => runTransactionMock(...args),
    updateDoc: (...args: unknown[]) => updateDocMock(...args),
    increment: (amount: number) => ({ increment: amount }),
    serverTimestamp: () => "now",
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

const zeroVotes = { pizza: 0, chicken: 0, tteokbokki: 0, burger: 0 };
const storedOptions = createDefaultPoll().options.map(({ id, label, color }) => ({ id, label, color }));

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

describe("generateRoomId", () => {
  it("makes unpredictable codes that the database rules accept", () => {
    const codes = Array.from({ length: 200 }, () => pollRoomService.generateRoomId());

    expect(codes.every((code) => /^[a-z2-9]{8}$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBe(200);
  });
});

describe("createPollRoom", () => {
  function mockTransaction(existing: boolean[]) {
    const set = vi.fn();
    runTransactionMock.mockImplementation(async (_db, callback) =>
      callback({ get: async () => ({ exists: () => existing.shift() ?? false }), set }),
    );
    return set;
  }

  it("stores the teacher as owner and starts every option at zero", async () => {
    const set = mockTransaction([false]);
    const poll = createDefaultPoll();
    poll.options[0].votes = 5;

    const roomId = await pollRoomService.createPollRoom("teacher-1", poll);

    expect(set).toHaveBeenCalledWith(
      { id: roomId },
      {
        ownerUid: "teacher-1",
        question: poll.question,
        options: storedOptions,
        votes: zeroVotes,
        showResults: false,
        updatedAt: "now",
      },
    );
  });

  it("picks another code instead of overwriting a room", async () => {
    const set = mockTransaction([true, false]);

    await pollRoomService.createPollRoom("teacher-1", createDefaultPoll());

    expect(runTransactionMock).toHaveBeenCalledTimes(2);
    expect(set).toHaveBeenCalledTimes(1);
  });
});

describe("room changes", () => {
  it("adds one vote without rewriting the rest of the room", async () => {
    await pollRoomService.castRemoteVote("room-1", "pizza");

    expect(updateDocMock).toHaveBeenCalledWith(
      { id: "room-1" },
      { "votes.pizza": { increment: 1 }, updatedAt: "now" },
    );
  });

  it("changes labels without touching votes", async () => {
    const poll = createDefaultPoll();
    poll.options[0] = { ...poll.options[0], label: "과학관", votes: 3 };

    await pollRoomService.updateRemoteOptions("room-1", poll.options);

    expect(updateDocMock).toHaveBeenCalledWith(
      { id: "room-1" },
      { options: [{ ...storedOptions[0], label: "과학관" }, ...storedOptions.slice(1)], updatedAt: "now" },
    );
  });

  it("keeps the owner when a preset is applied", async () => {
    await pollRoomService.applyRemotePreset("room-1", createDefaultPoll());

    expect(updateDocMock.mock.calls[0][1]).toEqual({
      question: createDefaultPoll().question,
      options: storedOptions,
      votes: zeroVotes,
      showResults: false,
      updatedAt: "now",
    });
  });
});

describe("listenToPollRoom", () => {
  function listen() {
    const handlers = { onValue: vi.fn(), onError: vi.fn(), onUnavailable: vi.fn() };
    pollRoomService.listenToPollRoom(
      "room-1",
      createDefaultPoll(),
      handlers.onValue,
      handlers.onError,
      handlers.onUnavailable,
    );
    const [, next, fail] = onSnapshotMock.mock.calls[0];
    return { ...handlers, next, fail };
  }

  it("reads votes, results and owner", () => {
    const { onValue, next } = listen();
    next({
      exists: () => true,
      data: () => ({
        ownerUid: "teacher-1",
        question: "질문",
        options: storedOptions,
        votes: { ...zeroVotes, chicken: 4 },
        showResults: true,
      }),
    });

    const [poll, showResults, ownerUid] = onValue.mock.calls[0];
    expect(poll.question).toBe("질문");
    expect(poll.options.map((option: { votes: number }) => option.votes)).toEqual([0, 4, 0, 0]);
    expect(showResults).toBe(true);
    expect(ownerUid).toBe("teacher-1");
  });

  it("reports missing rooms and old rooms without an owner as unavailable", () => {
    const { onValue, onUnavailable, next } = listen();
    next({ exists: () => false });
    next({ exists: () => true, data: () => ({ question: "옛 방", options: [] }) });

    expect(onUnavailable).toHaveBeenCalledTimes(2);
    expect(onValue).not.toHaveBeenCalled();
  });

  it("separates rooms closed by the rules from connection errors", () => {
    const { onError, onUnavailable, fail } = listen();
    fail(Object.assign(new Error("denied"), { code: "permission-denied" }));
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();

    fail(Object.assign(new Error("offline"), { code: "unavailable" }));
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

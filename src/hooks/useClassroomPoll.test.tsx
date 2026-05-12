import { act, cleanup, render, waitFor } from "@testing-library/react";
import { createDefaultPoll } from "../data/presetPoll";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useClassroomPoll } from "./useClassroomPoll";
import { useMemo } from "react";

const getFirebaseRuntimeMock = vi.fn();
const ensurePollRoomMock = vi.fn();
const listenToPollRoomMock = vi.fn();
const castRemoteVoteMock = vi.fn();
const updateRemoteQuestionMock = vi.fn();
const updateRemoteOptionLabelMock = vi.fn();
const applyRemotePresetMock = vi.fn();
const resetRemoteVotesMock = vi.fn();
const setRemoteResultsVisibleMock = vi.fn();

vi.mock("../services/firebaseConfig", () => ({
  getFirebaseRuntime: () => getFirebaseRuntimeMock(),
}));

vi.mock("../services/pollRoomService", () => ({
  applyRemotePreset: (...args: unknown[]) => applyRemotePresetMock(...args),
  castRemoteVote: (...args: unknown[]) => castRemoteVoteMock(...args),
  ensurePollRoom: (...args: unknown[]) => ensurePollRoomMock(...args),
  listenToPollRoom: (...args: unknown[]) => listenToPollRoomMock(...args),
  normalizeRoomId: (value: string) => value.toLowerCase().trim().replace(/[\s_]+/g, "-"),
  resetRemoteVotes: (...args: unknown[]) => resetRemoteVotesMock(...args),
  setRemoteResultsVisible: (...args: unknown[]) => setRemoteResultsVisibleMock(...args),
  updateRemoteOptionLabel: (...args: unknown[]) => updateRemoteOptionLabelMock(...args),
  updateRemoteQuestion: (...args: unknown[]) => updateRemoteQuestionMock(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useClassroomPoll", () => {
  function mountHook() {
    const initialPoll = createDefaultPoll();

    const ref: {
      current: ReturnType<typeof useClassroomPoll> | undefined;
    } = { current: undefined };

    function Harness() {
      const memoPoll = useMemo(() => initialPoll, []);
      const value = useClassroomPoll(memoPoll);
      ref.current = value;
      return null;
    }

    const result = render(<Harness />);
    return { ref, result };
  }

  it("falls back to local mode when firebase listener errors", async () => {
    getFirebaseRuntimeMock.mockReturnValue({
      configured: true,
      app: {} as never,
      db: {} as never,
      missingKeys: [],
    });
    ensurePollRoomMock.mockResolvedValue(undefined);
    castRemoteVoteMock.mockResolvedValue(undefined);
    listenToPollRoomMock.mockImplementation(
      (
        _roomId: string,
        _fallbackPoll: unknown,
        _onValue: (poll: unknown, showResults: boolean) => void,
        onError: (error: Error) => void,
      ) => {
        onError(new Error("permission denied"));
        return () => undefined;
      },
    );

    const { ref } = mountHook();

    await waitFor(() => {
      expect(ref.current?.mode).toBe("local");
    });
    expect(ref.current?.errorMessage).toContain("실시간 연결 오류");

    act(() => {
      ref.current?.vote("pizza");
    });

    expect(ref.current?.poll.options[0]?.votes).toBe(1);
    expect(castRemoteVoteMock).not.toHaveBeenCalled();
  });

  it("normalizes room input before change", async () => {
    getFirebaseRuntimeMock.mockReturnValue({
      configured: false,
      app: null,
      db: null,
      missingKeys: ["VITE_FIREBASE_API_KEY"],
    });

    const { ref } = mountHook();

    await waitFor(() => {
      expect(ref.current?.mode).toBe("local");
    });

    act(() => {
      ref.current?.changeRoom("  alpha  Room 01  ");
    });

    expect(ref.current?.roomId).toBe("alpha-room-01");
  });
});

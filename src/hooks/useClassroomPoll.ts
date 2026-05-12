import { useCallback, useEffect, useRef, useState } from "react";
import { applyPollPreset, pollPresets } from "../data/pollPresets";
import type { PollState } from "../domain/poll";
import { castVote, resetVotes, totalVotes, updateOptionLabel, updateQuestion } from "../domain/poll";
import {
  applyRemotePreset,
  castRemoteVote,
  ensurePollRoom,
  listenToPollRoom,
  normalizeRoomId,
  resetRemoteVotes,
  setRemoteResultsVisible,
  updateRemoteOptionLabel,
  updateRemoteQuestion,
} from "../services/pollRoomService";
import { getFirebaseRuntime } from "../services/firebaseConfig";

type ClassroomMode = "local" | "firebase";

type UseClassroomPollReturn = {
  poll: PollState;
  showResults: boolean;
  total: number;
  roomId: string;
  roomUrl: string;
  mode: ClassroomMode;
  isConnecting: boolean;
  statusMessage: string;
  errorMessage: string;
  liveMessage: string;
  confirmReset: boolean;
  vote: (optionId: string) => void;
  updateQuestion: (question: string) => void;
  updateOptionLabel: (optionId: string, label: string) => void;
  applyPreset: (presetId: string) => void;
  resetVotes: () => void;
  setResultsVisible: (visible: boolean) => void;
  changeRoom: (nextRoomId: string) => void;
  clearError: () => void;
};

type OnValue = (poll: PollState, showResults: boolean) => void;

const DEFAULT_ROOM_ID = "classroom";

function getInitialRoomId(): string {
  if (typeof window === "undefined") {
    return DEFAULT_ROOM_ID;
  }

  const params = new URLSearchParams(window.location.search);
  return normalizeRoomId(params.get("room") ?? DEFAULT_ROOM_ID);
}

function getRoomUrl(nextRoomId: string): string {
  if (typeof window === "undefined") {
    return "";
  }

  const encodedRoomId = encodeURIComponent(nextRoomId);
  return `${window.location.origin}${window.location.pathname}?room=${encodedRoomId}`;
}

function getModeMessage(mode: ClassroomMode): string {
  return mode === "firebase" ? "Firebase 실시간 모드" : "로컬 모드";
}

function arePollsEquivalent(left: PollState, right: PollState): boolean {
  if (left.question !== right.question) {
    return false;
  }

  if (left.options.length !== right.options.length) {
    return false;
  }

  return left.options.every((leftOption, index) => {
    const rightOption = right.options[index];
    return (
      leftOption.id === rightOption?.id &&
      leftOption.label === rightOption?.label &&
      leftOption.votes === rightOption?.votes &&
      leftOption.color === rightOption?.color
    );
  });
}

export function useClassroomPoll(initialPoll: PollState): UseClassroomPollReturn {
  const [poll, setPoll] = useState<PollState>(initialPoll);
  const [showResults, setShowResults] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [roomId, setRoomId] = useState(() => getInitialRoomId());
  const [isRemoteActive, setIsRemoteActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [liveMessage, setLiveMessage] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [mode, setMode] = useState<ClassroomMode>("local");

  const initialPollRef = useRef(initialPoll);
  const mountedRef = useRef(true);

  const total = totalVotes(poll);
  const roomUrl = getRoomUrl(roomId);

  const runtime = getFirebaseRuntime();
  const isFirebaseEnabled = runtime.configured && runtime.db != null;
  const useRemoteWrites = isFirebaseEnabled && isRemoteActive;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setMode(isFirebaseEnabled ? "firebase" : "local");
    setStatusMessage(getModeMessage(isFirebaseEnabled ? "firebase" : "local"));
    if (!isFirebaseEnabled) {
      setIsConnecting(false);
      setIsRemoteActive(false);
      setMode("local");
      setStatusMessage(getModeMessage("local"));
      return;
    }

    setIsConnecting(true);
    setIsRemoteActive(false);
    setMode("firebase");
    setStatusMessage("Firebase 실시간 모드 연결 중...");
    setErrorMessage("");

    let unsubscribe = () => {};
    let cancelled = false;

    const roomKey = roomId;
    void (async () => {
      try {
        await ensurePollRoom(roomKey, initialPollRef.current);
        if (!mountedRef.current || cancelled) {
          return;
        }

        const handler: OnValue = (nextPoll, nextShowResults) => {
          if (!mountedRef.current || cancelled) {
            return;
          }

          setPoll(nextPoll);
          setShowResults(nextShowResults);
          setIsConnecting(false);
          setIsRemoteActive(true);
          setMode("firebase");
          setErrorMessage("");
          setStatusMessage("Firebase 실시간 모드");
        };

        unsubscribe = listenToPollRoom(
          roomKey,
          initialPollRef.current,
          handler,
          (error) => {
            if (!mountedRef.current || cancelled) {
              return;
            }

            setErrorMessage(`실시간 연결 오류: ${error.message}`);
            setIsConnecting(false);
            setIsRemoteActive(false);
            setMode("local");
            setStatusMessage("로컬 모드");
          },
        );
      } catch (error) {
        if (!mountedRef.current || cancelled) {
          return;
        }

        setErrorMessage(`${error}`);
        setIsConnecting(false);
        setIsRemoteActive(false);
        setMode("local");
        setStatusMessage("로컬 모드");
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
      setIsRemoteActive(false);
    };
  }, [isFirebaseEnabled, roomId]);

  const clearError = useCallback(() => setErrorMessage(""), []);

  const changeRoom = useCallback((inputRoomId: string) => {
    const nextRoomId = normalizeRoomId(inputRoomId);
    if (nextRoomId === roomId) {
      return;
    }

    setRoomId(nextRoomId);
    setPoll(initialPollRef.current);
    setShowResults(false);
    setConfirmReset(false);

    if (typeof window !== "undefined") {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("room", nextRoomId);
      window.history.replaceState({}, "", nextUrl.pathname + nextUrl.search);
    }
  }, [roomId]);

  const vote = useCallback((optionId: string) => {
    const selected = poll.options.find((option) => option.id === optionId);
    if (!selected) {
      return;
    }

    setConfirmReset(false);

    if (!useRemoteWrites) {
      const updated = castVote(poll, optionId);
      const selectedUpdated = updated.options.find((option) => option.id === optionId);
      setPoll(updated);
      setLiveMessage(
        `${selectedUpdated?.label ?? selected.label} ${selectedUpdated?.votes ?? 0}표, 전체 ${totalVotes(updated)}표`,
      );
      return;
    }

    void castRemoteVote(roomId, optionId)
      .then(() => {
        setLiveMessage("투표를 저장했습니다.");
      })
      .catch(() => {
        setErrorMessage("투표 저장 중 오류가 발생했습니다.");
      });
  }, [useRemoteWrites, poll, roomId]);

  const onQuestionChange = useCallback(
    (question: string) => {
      const nextPoll = updateQuestion(poll, question);
      const isSameQuestion = nextPoll.question === poll.question;
      const normalized = question.trim();

      if (!isSameQuestion && useRemoteWrites) {
        void updateRemoteQuestion(roomId, normalized);
      }

      if (isSameQuestion) {
        return;
      }

      setPoll(nextPoll);
      setConfirmReset(false);
      setLiveMessage("");
    },
      [useRemoteWrites, poll, roomId],
  );

  const onOptionLabelChange = useCallback(
    (optionId: string, label: string) => {
      const previousLabel = poll.options.find((option) => option.id === optionId)?.label ?? "";
      const nextPoll = updateOptionLabel(poll, optionId, label);
      const normalized = label.trim();
      if (!useRemoteWrites) {
        setPoll(nextPoll);
        setConfirmReset(false);
        return;
      }

      setPoll(nextPoll);
      if (normalized.length > 0 && previousLabel !== normalized) {
        void updateRemoteOptionLabel(roomId, optionId, label);
      }
      setConfirmReset(false);
    },
    [useRemoteWrites, poll, roomId],
  );

  const onApplyPreset = useCallback(
    (presetId: string) => {
      const preset = pollPresets.find((item) => item.id === presetId);
      if (!preset) {
        return;
      }

      const nextPoll = applyPollPreset(poll, preset);
      setPoll(nextPoll);
      setShowResults(false);
      setConfirmReset(false);
      setLiveMessage("수업 주제를 불러왔습니다.");

      if (useRemoteWrites) {
        void applyRemotePreset(roomId, nextPoll);
      }
    },
    [useRemoteWrites, poll, roomId],
  );

  const onRequestReset = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    setPoll((current) => resetVotes(current));
    setShowResults(false);
    setConfirmReset(false);
    setLiveMessage("투표가 초기화되었습니다.");

      if (useRemoteWrites) {
        void resetRemoteVotes(roomId);
      }
    }, [confirmReset, useRemoteWrites, roomId]);

  const onSetResultsVisible = useCallback(
    (visible: boolean) => {
      setShowResults(visible);
      if (useRemoteWrites) {
        void setRemoteResultsVisible(roomId, visible);
      }
    },
    [useRemoteWrites, roomId],
  );

  useEffect(() => {
    if (!arePollsEquivalent(initialPollRef.current, initialPoll)) {
      initialPollRef.current = initialPoll;
      setPoll(initialPoll);
    }
  }, [initialPoll]);

  return {
    poll,
    showResults,
    total,
    roomId,
    roomUrl,
    mode,
    isConnecting,
    statusMessage,
    errorMessage,
    liveMessage,
    confirmReset,
    vote,
    updateQuestion: onQuestionChange,
    updateOptionLabel: onOptionLabelChange,
    applyPreset: onApplyPreset,
    resetVotes: onRequestReset,
    setResultsVisible: onSetResultsVisible,
    changeRoom,
    clearError,
  };
}

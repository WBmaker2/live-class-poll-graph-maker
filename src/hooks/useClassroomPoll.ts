import { useCallback, useEffect, useRef, useState } from "react";
import { applyPollPreset, pollPresets } from "../data/pollPresets";
import type { PollState } from "../domain/poll";
import { castVote, resetVotes, totalVotes, updateOptionLabel, updateQuestion } from "../domain/poll";
import {
  applyRemotePreset,
  castRemoteVote,
  createPollRoom,
  listenToPollRoom,
  normalizeRoomId,
  resetRemoteVotes,
  setRemoteResultsVisible,
  updateRemoteOptions,
  updateRemoteQuestion,
} from "../services/pollRoomService";
import { getFirebaseRuntime } from "../services/firebaseConfig";
import { signInTeacher, signOutTeacher, watchTeacher, type Teacher } from "../services/teacherAuth";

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
  loginAvailable: boolean;
  teacher: Teacher | null;
  canManage: boolean;
  canVote: boolean;
  isCreatingRoom: boolean;
  signIn: () => void;
  signOut: () => void;
  createRoom: () => void;
  vote: (optionId: string) => void;
  updateQuestion: (question: string) => void;
  updateOptionLabel: (optionId: string, label: string) => void;
  applyPreset: (presetId: string) => void;
  resetVotes: () => void;
  setResultsVisible: (visible: boolean) => void;
  changeRoom: (nextRoomId: string) => void;
  clearError: () => void;
};

type OnValue = (poll: PollState, showResults: boolean, ownerUid: string) => void;

const DEFAULT_ROOM_ID = "classroom";
const UNAVAILABLE_ROOM_MESSAGE =
  "사용할 수 없는 방입니다. 방 코드를 확인하거나 선생님께 새 공유 링크를 받아 주세요.";

// With Firebase, an empty id means practising without a room.
function getInitialRoomId(isFirebaseEnabled: boolean): string {
  const fallbackRoomId = isFirebaseEnabled ? "" : DEFAULT_ROOM_ID;
  if (typeof window === "undefined") {
    return fallbackRoomId;
  }

  const roomParam = new URLSearchParams(window.location.search).get("room");
  return roomParam ? normalizeRoomId(roomParam) : fallbackRoomId;
}

function getRoomUrl(nextRoomId: string): string {
  if (typeof window === "undefined" || nextRoomId === "") {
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
  const runtime = getFirebaseRuntime();
  const isFirebaseEnabled = runtime.configured && runtime.db != null;

  const [poll, setPoll] = useState<PollState>(initialPoll);
  const [showResults, setShowResults] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [roomId, setRoomId] = useState(() => getInitialRoomId(isFirebaseEnabled));
  const [isRemoteActive, setIsRemoteActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [liveMessage, setLiveMessage] = useState("");
  const [isConnecting, setIsConnecting] = useState(isFirebaseEnabled && roomId !== "");
  const [statusMessage, setStatusMessage] = useState("");
  const [mode, setMode] = useState<ClassroomMode>("local");
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [ownerUid, setOwnerUid] = useState("");
  const [isRoomUnavailable, setIsRoomUnavailable] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  const initialPollRef = useRef(initialPoll);

  const total = totalVotes(poll);
  const roomUrl = getRoomUrl(roomId);

  const useRemoteWrites = isFirebaseEnabled && isRemoteActive;
  const canVote = !isConnecting && !isRoomUnavailable;
  const canManage = useRemoteWrites ? teacher != null && teacher.uid === ownerUid : canVote;

  useEffect(() => (isFirebaseEnabled ? watchTeacher(setTeacher) : undefined), [isFirebaseEnabled]);

  useEffect(() => {
    setIsRoomUnavailable(false);
    setOwnerUid("");
    if (!isFirebaseEnabled || roomId === "") {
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

    let cancelled = false;

    const handleValue: OnValue = (nextPoll, nextShowResults, nextOwnerUid) => {
      if (cancelled) {
        return;
      }

      setPoll(nextPoll);
      setShowResults(nextShowResults);
      setOwnerUid(nextOwnerUid);
      setIsConnecting(false);
      setIsRemoteActive(true);
      setIsRoomUnavailable(false);
      setMode("firebase");
      setErrorMessage((current) => (current === UNAVAILABLE_ROOM_MESSAGE ? "" : current));
      setStatusMessage("Firebase 실시간 모드");
    };

    const unsubscribe = listenToPollRoom(
      roomId,
      initialPollRef.current,
      handleValue,
      (error) => {
        if (cancelled) {
          return;
        }

        setErrorMessage(`실시간 연결 오류: ${error.message}`);
        setIsConnecting(false);
        setIsRemoteActive(false);
        setMode("local");
        setStatusMessage("로컬 모드");
      },
      () => {
        if (cancelled) {
          return;
        }

        setPoll(initialPollRef.current);
        setShowResults(false);
        setIsConnecting(false);
        setIsRemoteActive(false);
        setIsRoomUnavailable(true);
        setStatusMessage("방에 연결되지 않았습니다.");
        setErrorMessage(UNAVAILABLE_ROOM_MESSAGE);
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
      setIsRemoteActive(false);
    };
  }, [isFirebaseEnabled, roomId]);

  const clearError = useCallback(() => setErrorMessage(""), []);

  const saveRemote = useCallback((change: Promise<void>) => {
    setErrorMessage("");
    change.catch(() => setErrorMessage("변경 내용을 저장하지 못했습니다. 로그인과 연결 상태를 확인해 주세요."));
  }, []);

  const showError = useCallback((error: unknown) => {
    setErrorMessage(error instanceof Error ? error.message : String(error));
  }, []);

  const signIn = useCallback(() => {
    setErrorMessage("");
    signInTeacher().catch(showError);
  }, [showError]);

  const signOut = useCallback(() => {
    signOutTeacher().catch(showError);
  }, [showError]);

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

  const createRoom = useCallback(() => {
    if (teacher == null || isCreatingRoom) {
      return;
    }

    setIsCreatingRoom(true);
    createPollRoom(teacher.uid, poll)
      .then(changeRoom)
      .catch(() => setErrorMessage("방을 만들지 못했습니다. 로그인과 연결 상태를 확인해 주세요."))
      .finally(() => setIsCreatingRoom(false));
  }, [teacher, isCreatingRoom, poll, changeRoom]);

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

    setErrorMessage("");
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
        saveRemote(updateRemoteQuestion(roomId, normalized));
      }

      if (isSameQuestion) {
        return;
      }

      setPoll(nextPoll);
      setConfirmReset(false);
      setLiveMessage("");
    },
    [useRemoteWrites, poll, roomId, saveRemote],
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
        saveRemote(updateRemoteOptions(roomId, nextPoll.options));
      }
      setConfirmReset(false);
    },
    [useRemoteWrites, poll, roomId, saveRemote],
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
        saveRemote(applyRemotePreset(roomId, nextPoll));
      }
    },
    [useRemoteWrites, poll, roomId, saveRemote],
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
      saveRemote(resetRemoteVotes(roomId, poll.options));
    }
  }, [confirmReset, useRemoteWrites, poll.options, roomId, saveRemote]);

  const onSetResultsVisible = useCallback(
    (visible: boolean) => {
      setShowResults(visible);
      if (useRemoteWrites) {
        saveRemote(setRemoteResultsVisible(roomId, visible));
      }
    },
    [useRemoteWrites, roomId, saveRemote],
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
    loginAvailable: isFirebaseEnabled,
    teacher,
    canManage,
    canVote,
    isCreatingRoom,
    signIn,
    signOut,
    createRoom,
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

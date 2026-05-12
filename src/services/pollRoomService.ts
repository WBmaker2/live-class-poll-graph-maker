import type { PollOption, PollState } from "../domain/poll";
import { serverTimestamp, type FieldValue } from "firebase/firestore";
import {
  type Firestore,
  type Unsubscribe,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseRuntime } from "./firebaseConfig";

export type PollRoomDocument = {
  question: string;
  options: PollOption[];
  showResults: boolean;
  updatedAt: FieldValue;
};

const ROOM_ID_REGEX = /^[a-z0-9-]{3,32}$/;

export function normalizeRoomId(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

  const collapsed = normalized.replace(/-+/g, "-").replace(/^-+|-+$/g, "");

  if (!ROOM_ID_REGEX.test(collapsed)) {
    return "classroom";
  }

  return collapsed;
}

export function replaceOptionLabelPreservingVotes(
  options: unknown[],
  optionId: string,
  label: string,
): unknown[] {
  const normalizedLabel = label.trim();
  if (normalizedLabel.length === 0) {
    return options;
  }

  return options.map((option) => {
    if (option == null || typeof option !== "object") {
      return option;
    }

    const optionRecord = option as { id?: string; votes?: number };
    if (optionRecord.id !== optionId) {
      return option;
    }

    const votes =
      typeof optionRecord.votes === "number" && Number.isFinite(optionRecord.votes) ? optionRecord.votes : 0;

    return {
      ...optionRecord,
      label: normalizedLabel,
      votes,
    };
  });
}

function resetOptionVotes(options: unknown[]): unknown[] {
  return options.map((option) => {
    if (option == null || typeof option !== "object") {
      return option;
    }

    const optionRecord = option as { votes?: number };
    return {
      ...optionRecord,
      votes: 0,
    };
  });
}

function getReadyDb(): Firestore | null {
  const { configured, db } = getFirebaseRuntime();

  if (!configured || db == null) {
    return null;
  }

  return db;
}

function buildPollFromDocument(data: unknown, fallback: PollState): PollState {
  if (typeof data !== "object" || data === null) {
    return fallback;
  }

  const next: PollState = { ...fallback, question: fallback.question, options: fallback.options };
  const raw = data as Partial<Record<string, unknown>>;

  const nextQuestion =
    typeof raw.question === "string" && raw.question.trim().length > 0
      ? raw.question.trim()
      : fallback.question;
  const remoteOptions = Array.isArray(raw.options) ? raw.options : [];

  const optionById = new Map<string, PollOption>();
  remoteOptions.forEach((item) => {
    if (item && typeof item === "object") {
      const rawOption = item as Partial<Record<string, unknown>>;
      const optionId = typeof rawOption.id === "string" ? rawOption.id : "";
      const votes = typeof rawOption.votes === "number" ? rawOption.votes : Number(rawOption.votes);
      const label = typeof rawOption.label === "string" ? rawOption.label.trim() : "";

      if (optionId.length > 0) {
        optionById.set(optionId, {
          id: optionId,
          label: label.length > 0 ? label : "선택지",
          color: typeof rawOption.color === "string" ? rawOption.color : "#2563eb",
          votes: Number.isFinite(votes) ? votes : 0,
        });
      }
    }
  });

  const options = fallback.options.map((baseOption) => {
    const remoteOption = optionById.get(baseOption.id);
    if (!remoteOption) {
      return baseOption;
    }

    return {
      id: baseOption.id,
      label: remoteOption.label,
      color: baseOption.color,
      votes: remoteOption.votes,
    };
  });

  return {
    question: nextQuestion,
    options,
  };
}

function getPollDocument(fallbackPoll: PollState): PollRoomDocument {
  return {
    question: fallbackPoll.question,
    options: fallbackPoll.options,
    showResults: false,
    updatedAt: serverTimestamp(),
  };
}

export async function ensurePollRoom(roomId: string, fallbackPoll: PollState): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(roomRef);
    if (!snapshot.exists()) {
      transaction.set(roomRef, getPollDocument(fallbackPoll));
    }
  });
}

export function listenToPollRoom(
  roomId: string,
  fallbackPoll: PollState,
  onValue: (poll: PollState, showResults: boolean) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const db = getReadyDb();
  if (db == null) {
    return () => {};
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);

  void ensurePollRoom(normalizedRoomId, fallbackPoll);

  return onSnapshot(
    roomRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        return;
      }

      const data = snapshot.data();
      const poll = buildPollFromDocument(data, fallbackPoll);
      const showResults = Boolean(data?.showResults);
      onValue(poll, showResults);
    },
    (error) => {
      onError(error);
    },
  );
}

export async function castRemoteVote(roomId: string, optionId: string): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(roomRef);
    if (!snapshot.exists()) {
      return;
    }

    const rawData = snapshot.data() as { options?: unknown[] };
    const options = Array.isArray(rawData.options) ? rawData.options : [];
    const optionIndex = options.findIndex((item) => {
      return item != null && typeof item === "object" && (item as { id?: string }).id === optionId;
    });

    if (optionIndex < 0) {
      return;
    }

    const updatedOptions = options.map((option: unknown, index) => {
      if (index !== optionIndex || typeof option !== "object" || option === null) {
        return option;
      }

      const optionRecord = option as { votes?: number };
      const currentVotes = typeof optionRecord.votes === "number" && Number.isFinite(optionRecord.votes) ? optionRecord.votes : 0;
      return { ...(option as Record<string, unknown>), votes: currentVotes + 1 };
    });

    transaction.update(roomRef, {
      options: updatedOptions,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function updateRemoteQuestion(roomId: string, question: string): Promise<void> {
  const db = getReadyDb();
  if (db == null || question.trim().length === 0) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);
  const normalizedQuestion = question.trim();

  await updateDoc(roomRef, {
    question: normalizedQuestion,
    updatedAt: serverTimestamp(),
  });
}

export async function updateRemoteOptionLabel(
  roomId: string,
  optionId: string,
  label: string,
): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedLabel = label.trim();
  if (normalizedLabel.length === 0) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(roomRef);
    if (!snapshot.exists()) {
      return;
    }

    const rawData = snapshot.data();
    const options = Array.isArray(rawData.options) ? rawData.options : [];
    const updatedOptions = replaceOptionLabelPreservingVotes(options, optionId, normalizedLabel);

    transaction.update(roomRef, {
      options: updatedOptions,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function applyRemotePreset(roomId: string, presetPoll: PollState): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);
  const resetPoll = presetPoll.options.map((option) => ({
    ...option,
    votes: 0,
  }));
  await runTransaction(db, async (transaction) => {
    transaction.set(roomRef, {
      question: presetPoll.question,
      options: resetPoll,
      showResults: false,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function resetRemoteVotes(roomId: string): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(roomRef);
    if (!snapshot.exists()) {
      return;
    }

    const rawData = snapshot.data();
    const options = Array.isArray(rawData.options) ? rawData.options : [];
    const resetOptions = resetOptionVotes(options);

    transaction.update(roomRef, {
      options: resetOptions,
      showResults: false,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function setRemoteResultsVisible(roomId: string, visible: boolean): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  const normalizedRoomId = normalizeRoomId(roomId);
  const roomRef = doc(db, "pollRooms", normalizedRoomId);
  const snapshot = await getDoc(roomRef);
  if (!snapshot.exists()) {
    return;
  }

  await updateDoc(roomRef, {
    showResults: visible,
    updatedAt: serverTimestamp(),
  });
}

export function createRemotePollFromState(state: PollState): PollRoomDocument {
  return {
    question: state.question,
    options: state.options,
    showResults: false,
    updatedAt: serverTimestamp(),
  };
}

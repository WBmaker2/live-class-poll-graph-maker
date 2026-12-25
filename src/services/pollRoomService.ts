import type { PollOption, PollState } from "../domain/poll";
import {
  type FieldValue,
  type Firestore,
  type Unsubscribe,
  doc,
  increment,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseRuntime } from "./firebaseConfig";

type StoredOption = Omit<PollOption, "votes">;

export type PollRoomDocument = {
  ownerUid: string;
  question: string;
  options: StoredOption[];
  votes: Record<string, number>;
  showResults: boolean;
  updatedAt: FieldValue;
};

const ROOM_CODE_CHARACTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const ROOM_CODE_LENGTH = 8;
const CREATE_ATTEMPTS = 3;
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

export function generateRoomId(): string {
  const random = crypto.getRandomValues(new Uint32Array(ROOM_CODE_LENGTH));
  return Array.from(random, (value) => ROOM_CODE_CHARACTERS[value % ROOM_CODE_CHARACTERS.length]).join("");
}

function toStoredOptions(options: PollOption[]): StoredOption[] {
  return options.map(({ id, label, color }) => ({ id, label, color }));
}

function zeroVotes(options: PollOption[]): Record<string, number> {
  return Object.fromEntries(options.map((option) => [option.id, 0]));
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
  const remoteVotes = (raw.votes ?? {}) as Record<string, unknown>;
  const remoteOptions = Array.isArray(raw.options) ? raw.options : [];

  const optionById = new Map<string, PollOption>();
  remoteOptions.forEach((item) => {
    if (item && typeof item === "object") {
      const rawOption = item as Partial<Record<string, unknown>>;
      const optionId = typeof rawOption.id === "string" ? rawOption.id : "";
      const votes = Number(remoteVotes[optionId]);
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

export async function createPollRoom(ownerUid: string, poll: PollState): Promise<string> {
  const db = getReadyDb();
  if (db == null) {
    throw new Error("Firebase가 설정되지 않았습니다.");
  }

  for (let attempt = 0; attempt < CREATE_ATTEMPTS; attempt += 1) {
    const roomId = generateRoomId();
    const roomRef = doc(db, "pollRooms", roomId);
    const room: PollRoomDocument = {
      ownerUid,
      question: poll.question,
      options: toStoredOptions(poll.options),
      votes: zeroVotes(poll.options),
      showResults: false,
      updatedAt: serverTimestamp(),
    };

    const created = await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(roomRef);
      if (snapshot.exists()) {
        return false;
      }
      transaction.set(roomRef, room);
      return true;
    });

    if (created) {
      return roomId;
    }
  }

  throw new Error("새 방 코드를 만들지 못했습니다.");
}

export function listenToPollRoom(
  roomId: string,
  fallbackPoll: PollState,
  onValue: (poll: PollState, showResults: boolean, ownerUid: string) => void,
  onError: (error: Error) => void,
  onUnavailable: () => void,
): Unsubscribe {
  const db = getReadyDb();
  if (db == null) {
    return () => {};
  }

  return onSnapshot(
    doc(db, "pollRooms", normalizeRoomId(roomId)),
    (snapshot) => {
      const data = snapshot.exists() ? snapshot.data() : null;
      // Rooms made before teacher login have no owner and can no longer be used.
      if (typeof data?.ownerUid !== "string") {
        onUnavailable();
        return;
      }

      onValue(buildPollFromDocument(data, fallbackPoll), Boolean(data.showResults), data.ownerUid);
    },
    (error) => {
      if (error.code === "permission-denied") {
        onUnavailable();
        return;
      }
      onError(error);
    },
  );
}

async function updateRoom(roomId: string, change: Record<string, unknown>): Promise<void> {
  const db = getReadyDb();
  if (db == null) {
    return;
  }

  await updateDoc(doc(db, "pollRooms", normalizeRoomId(roomId)), {
    ...change,
    updatedAt: serverTimestamp(),
  });
}

export async function castRemoteVote(roomId: string, optionId: string): Promise<void> {
  // An atomic increment keeps every vote when a whole class votes at once.
  await updateRoom(roomId, { [`votes.${optionId}`]: increment(1) });
}

export async function updateRemoteQuestion(roomId: string, question: string): Promise<void> {
  await updateRoom(roomId, { question });
}

export async function updateRemoteOptions(roomId: string, options: PollOption[]): Promise<void> {
  await updateRoom(roomId, { options: toStoredOptions(options) });
}

export async function applyRemotePreset(roomId: string, presetPoll: PollState): Promise<void> {
  await updateRoom(roomId, {
    question: presetPoll.question,
    options: toStoredOptions(presetPoll.options),
    votes: zeroVotes(presetPoll.options),
    showResults: false,
  });
}

export async function resetRemoteVotes(roomId: string, options: PollOption[]): Promise<void> {
  await updateRoom(roomId, { votes: zeroVotes(options), showResults: false });
}

export async function setRemoteResultsVisible(roomId: string, visible: boolean): Promise<void> {
  await updateRoom(roomId, { showResults: visible });
}

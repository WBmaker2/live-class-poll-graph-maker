import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const ROOM = "abcd2345";
const OPTION_IDS = ["pizza", "chicken", "tteokbokki", "burger"];
const ZERO_VOTES = { pizza: 0, chicken: 0, tteokbokki: 0, burger: 0 };

let env: RulesTestEnvironment;

function room(ownerUid = "teacher-1", overrides: Record<string, unknown> = {}) {
  return {
    ownerUid,
    question: "하고 싶은 활동은?",
    options: OPTION_IDS.map((id) => ({ id, label: id, color: "#2563eb" })),
    votes: { ...ZERO_VOTES },
    showResults: false,
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

const student = () => env.unauthenticatedContext().firestore();
const teacher = (uid = "teacher-1", provider = "google.com") =>
  env.authenticatedContext(uid, { firebase: { sign_in_provider: provider } } as never).firestore();

async function seed(id: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "pollRooms", id), data);
  });
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-live-class-poll",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await seed(ROOM, room());
});
afterAll(() => env.cleanup());

describe("students without login", () => {
  it("can open a room by code but cannot list rooms", async () => {
    await assertSucceeds(getDoc(doc(student(), "pollRooms", ROOM)));
    await assertFails(getDocs(collection(student(), "pollRooms")));
  });

  it("can add exactly one vote", async () => {
    const ref = doc(student(), "pollRooms", ROOM);
    await assertSucceeds(updateDoc(ref, { "votes.pizza": increment(1), updatedAt: serverTimestamp() }));
    expect((await getDoc(ref)).data()?.votes.pizza).toBe(1);
  });

  it("does not lose simultaneous votes", async () => {
    await Promise.all(
      Array.from({ length: 25 }, () =>
        updateDoc(doc(student(), "pollRooms", ROOM), {
          "votes.pizza": increment(1),
          updatedAt: serverTimestamp(),
        }),
      ),
    );
    expect((await getDoc(doc(student(), "pollRooms", ROOM))).data()?.votes.pizza).toBe(25);
  });

  it.each([
    ["several votes at once", { "votes.pizza": increment(2) }],
    ["a removed vote", { "votes.pizza": increment(-1) }],
    ["votes for two options", { "votes.pizza": increment(1), "votes.burger": increment(1) }],
    ["a vote moved between options", { "votes.pizza": increment(1), "votes.burger": increment(-1) }],
    ["a fractional vote", { "votes.pizza": increment(0.5) }],
    ["an unknown option", { "votes.other": increment(1) }],
    ["a deleted option", { "votes.pizza": deleteField() }],
    ["no vote", {}],
    ["a new question", { "votes.pizza": increment(1), question: "바뀐 질문" }],
    ["new options", { options: [] }],
    ["opened results", { showResults: true }],
    ["a new owner", { ownerUid: "someone" }],
    ["reset votes", { votes: ZERO_VOTES }],
  ])("cannot save %s", async (_name, change) => {
    await assertFails(
      updateDoc(doc(student(), "pollRooms", ROOM), { ...change, updatedAt: serverTimestamp() }),
    );
  });

  it("cannot create or delete rooms", async () => {
    await assertFails(setDoc(doc(student(), "pollRooms", "wxyz6789"), room()));
    await assertFails(deleteDoc(doc(student(), "pollRooms", ROOM)));
  });
});

describe("teachers", () => {
  it("can create a room they own", async () => {
    await assertSucceeds(setDoc(doc(teacher(), "pollRooms", "wxyz6789"), room()));
  });

  it.each([
    ["owned by someone else", "wxyz6789", room("teacher-2")],
    ["with a guessable code", "classroom", room()],
    ["with votes already in it", "wxyz6789", room("teacher-1", { votes: { ...ZERO_VOTES, pizza: 9 } })],
    ["with extra fields", "wxyz6789", room("teacher-1", { memo: "x" })],
  ])("cannot create a room %s", async (_name, id, data) => {
    await assertFails(setDoc(doc(teacher(), "pollRooms", id), data));
  });

  it("cannot create a room with a non-Google login", async () => {
    await assertFails(setDoc(doc(teacher("teacher-1", "anonymous"), "pollRooms", "wxyz6789"), room()));
  });

  it("can edit, reveal, reset and delete their own room", async () => {
    const ref = doc(teacher(), "pollRooms", ROOM);
    const updatedAt = serverTimestamp();
    await assertSucceeds(updateDoc(ref, { question: "새 질문", updatedAt }));
    await assertSucceeds(
      updateDoc(ref, { options: OPTION_IDS.map((id) => ({ id, label: "새 이름", color: "#111111" })), updatedAt }),
    );
    await assertSucceeds(updateDoc(ref, { showResults: true, updatedAt }));
    await assertSucceeds(updateDoc(ref, { votes: ZERO_VOTES, showResults: false, updatedAt }));
    await assertSucceeds(deleteDoc(ref));
  });

  it("cannot save malformed data or hand the room over", async () => {
    const ref = doc(teacher(), "pollRooms", ROOM);
    const updatedAt = serverTimestamp();
    await assertFails(updateDoc(ref, { question: "가".repeat(201), updatedAt }));
    await assertFails(updateDoc(ref, { options: [], updatedAt }));
    await assertFails(updateDoc(ref, { "votes.pizza": -1, updatedAt }));
    await assertFails(updateDoc(ref, { ownerUid: "teacher-2", updatedAt }));
  });

  it("cannot edit or delete another teacher's room", async () => {
    const ref = doc(teacher("teacher-2"), "pollRooms", ROOM);
    await assertFails(updateDoc(ref, { question: "새 질문", updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(ref));
  });
});

describe("old rooms without an owner", () => {
  beforeEach(() => seed("classroom", { question: "옛 질문", options: [], showResults: false }));

  it("are closed to everyone", async () => {
    for (const db of [student(), teacher()]) {
      const ref = doc(db, "pollRooms", "classroom");
      await assertFails(getDoc(ref));
      await assertFails(updateDoc(ref, { question: "x", updatedAt: serverTimestamp() }));
      await assertFails(setDoc(ref, room()));
      await assertFails(deleteDoc(ref));
    }
  });
});

it("lets anyone learn that a room code does not exist", async () => {
  expect((await assertSucceeds(getDoc(doc(student(), "pollRooms", "nope2345")))).exists()).toBe(false);
});

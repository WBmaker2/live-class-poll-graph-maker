import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { createDefaultPoll } from "./data/presetPoll";
import type { PollState } from "./domain/poll";
import type { Teacher } from "./services/teacherAuth";

type Room = {
  onValue: (poll: PollState, showResults: boolean, ownerUid: string) => void;
  onError: (error: Error) => void;
  onUnavailable: () => void;
};

const service = vi.hoisted(() => ({
  createPollRoom: vi.fn(),
  castRemoteVote: vi.fn(),
  updateRemoteQuestion: vi.fn(),
  updateRemoteOptions: vi.fn(),
  applyRemotePreset: vi.fn(),
  resetRemoteVotes: vi.fn(),
  setRemoteResultsVisible: vi.fn(),
  listenToPollRoom: vi.fn(),
}));
const auth = vi.hoisted(() => ({ signInTeacher: vi.fn(), signOutTeacher: vi.fn(), watchTeacher: vi.fn() }));

vi.mock("./services/firebaseConfig", () => ({
  getFirebaseRuntime: () => ({ configured: true, app: {}, db: {}, missingKeys: [] }),
}));
vi.mock("./services/teacherAuth", () => auth);
vi.mock("./services/pollRoomService", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./services/pollRoomService")>()),
  ...service,
}));

let room: Room;
let setTeacher: (teacher: Teacher | null) => void;
const teacher = { uid: "teacher-1", email: "teacher@example.com" };

function open(path: string, signedIn: Teacher | null = null) {
  window.history.replaceState({}, "", path);
  auth.watchTeacher.mockImplementation((callback: typeof setTeacher) => {
    setTeacher = callback;
    callback(signedIn);
    return () => undefined;
  });
  render(<App />);
}

beforeEach(() => {
  Object.values(service).forEach((mock) => mock.mockResolvedValue(undefined));
  auth.signInTeacher.mockResolvedValue(undefined);
  service.listenToPollRoom.mockImplementation((_id, _poll, onValue, onError, onUnavailable) => {
    room = { onValue, onError, onUnavailable };
    return () => undefined;
  });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.history.replaceState({}, "", "/");
});

const connect = (ownerUid = "teacher-1", showResults = false) =>
  act(() => room.onValue(createDefaultPoll(), showResults, ownerUid));

describe("student in a room", () => {
  it("can vote but sees no teacher controls", async () => {
    open("/?room=abcd2345");
    expect(screen.getByRole("button", { name: /피자에 투표/ })).toBeDisabled();
    expect(screen.queryByRole("heading", { name: "질문과 선택지" })).not.toBeInTheDocument();
    connect();

    await userEvent.click(screen.getByRole("button", { name: /피자에 투표/ }));

    expect(service.castRemoteVote).toHaveBeenCalledWith("abcd2345", "pizza");
    expect(screen.queryByRole("heading", { name: "질문과 선택지" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "결과 보기" })).not.toBeInTheDocument();
  });

  it("sees the graphs once the teacher opens them", () => {
    open("/?room=abcd2345");
    connect("teacher-1", true);
    expect(screen.getByRole("heading", { name: "결과 그래프" })).toBeInTheDocument();
  });

  it("cannot cast a vote that would be lost in a missing room", () => {
    open("/?room=classroom");
    act(() => room.onUnavailable());

    expect(screen.getByRole("button", { name: /피자에 투표/ })).toBeDisabled();
    expect(screen.getByText(/사용할 수 없는 방/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "질문과 선택지" })).not.toBeInTheDocument();
  });
});

describe("teacher", () => {
  it("practises without a room and connects to none", async () => {
    open("/");
    await userEvent.click(screen.getByRole("button", { name: /피자에 투표/ }));

    expect(screen.getByText("총 1표")).toBeInTheDocument();
    expect(service.listenToPollRoom).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("공유 링크")).not.toBeInTheDocument();
  });

  it("signs in, then makes a room and shares its link", async () => {
    service.createPollRoom.mockResolvedValue("newr2345");
    open("/");
    await userEvent.click(screen.getByRole("button", { name: "교사 구글 로그인" }));
    expect(auth.signInTeacher).toHaveBeenCalled();
    act(() => setTeacher(teacher));

    await userEvent.click(screen.getByRole("button", { name: "새 방 만들기" }));

    expect(service.createPollRoom).toHaveBeenCalledWith("teacher-1", expect.objectContaining(createDefaultPoll()));
    await waitFor(() =>
      expect((screen.getByLabelText("공유 링크") as HTMLInputElement).value).toContain("?room=newr2345"),
    );
    expect(window.location.search).toBe("?room=newr2345");
  });

  it("edits and reveals results in their own room", async () => {
    open("/?room=abcd2345", teacher);
    connect("teacher-1");

    await userEvent.type(screen.getByLabelText("투표 질문"), "!");
    expect(service.updateRemoteQuestion).toHaveBeenCalledWith("abcd2345", `${createDefaultPoll().question}!`);
    await userEvent.click(screen.getByRole("button", { name: "결과 보기" }));
    expect(service.setRemoteResultsVisible).toHaveBeenCalledWith("abcd2345", true);
  });

  it("only votes in another teacher's room", () => {
    open("/?room=abcd2345", teacher);
    connect("teacher-2");
    expect(screen.queryByRole("heading", { name: "질문과 선택지" })).not.toBeInTheDocument();
  });

  it("is told when a change was not saved", async () => {
    service.setRemoteResultsVisible.mockRejectedValue(new Error("denied"));
    open("/?room=abcd2345", teacher);
    connect("teacher-1");
    await userEvent.click(screen.getByRole("button", { name: "결과 보기" }));
    expect(await screen.findByText(/저장하지 못했습니다/)).toBeInTheDocument();
    // Firestore restores the saved value right after a refused change.
    connect("teacher-1");
    expect(screen.getByText(/저장하지 못했습니다/)).toBeInTheDocument();
  });

  it("sees why signing in failed", async () => {
    auth.signInTeacher.mockRejectedValue(new Error("팝업이 차단되었습니다."));
    open("/");
    await userEvent.click(screen.getByRole("button", { name: "교사 구글 로그인" }));
    expect(await screen.findByText("팝업이 차단되었습니다.")).toBeInTheDocument();
  });
});

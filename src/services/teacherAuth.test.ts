import { beforeEach, expect, it, vi } from "vitest";
import { signInTeacher } from "./teacherAuth";

const popup = vi.hoisted(() => vi.fn());
vi.mock("firebase/auth", () => ({
  getAuth: () => ({}),
  GoogleAuthProvider: class {
    setCustomParameters() {}
  },
  onAuthStateChanged: vi.fn(),
  signInWithPopup: popup,
  signOut: vi.fn(),
}));
vi.mock("./firebaseConfig", () => ({ getFirebaseRuntime: () => ({ configured: true, app: {}, db: {} }) }));

beforeEach(() => {
  popup.mockReset();
});
const failWith = (code: string) => popup.mockRejectedValue(Object.assign(new Error(code), { code }));

it("treats a closed popup as a cancel", async () => {
  failWith("auth/popup-closed-by-user");
  await expect(signInTeacher()).resolves.toBeUndefined();
});

it.each([
  ["auth/popup-blocked", /팝업/],
  ["auth/unauthorized-domain", /Firebase/],
  ["auth/operation-not-allowed", /Firebase/],
  ["auth/network-request-failed", /다시 시도/],
])("explains %s", async (code, message) => {
  failWith(code);
  await expect(signInTeacher()).rejects.toThrow(message);
});

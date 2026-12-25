import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";
import { getFirebaseRuntime } from "./firebaseConfig";

export type Teacher = {
  uid: string;
  email: string;
};

const CANCEL_CODES = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];
const SETUP_CODES = ["auth/unauthorized-domain", "auth/operation-not-allowed", "auth/configuration-not-found"];

function getTeacherAuth(): Auth | null {
  const { app } = getFirebaseRuntime();
  return app == null ? null : getAuth(app);
}

export function watchTeacher(onChange: (teacher: Teacher | null) => void): () => void {
  const auth = getTeacherAuth();
  if (auth == null) {
    return () => {};
  }

  return onAuthStateChanged(auth, (user) => {
    onChange(user == null ? null : { uid: user.uid, email: user.email ?? "" });
  });
}

export async function signInTeacher(): Promise<void> {
  const auth = getTeacherAuth();
  if (auth == null) {
    return;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    if (CANCEL_CODES.includes(code)) {
      return;
    }
    if (code === "auth/popup-blocked") {
      throw new Error("로그인 팝업이 차단되었습니다. 브라우저에서 팝업을 허용해 주세요.");
    }
    if (SETUP_CODES.includes(code)) {
      throw new Error("Firebase의 구글 로그인 설정이 필요합니다. 관리자에게 알려 주세요.");
    }
    throw new Error("로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
}

export async function signOutTeacher(): Promise<void> {
  const auth = getTeacherAuth();
  if (auth != null) {
    await signOut(auth);
  }
}

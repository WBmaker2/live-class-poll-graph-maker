import { getApps, getApp, initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

const REQUIRED_FIREBASE_KEYS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
] as const;

type EnvValue = string | undefined;

export type FirebaseRuntime = {
  configured: boolean;
  app: FirebaseApp | null;
  db: Firestore | null;
  missingKeys: string[];
};

const FIREBASE_ENV: Record<(typeof REQUIRED_FIREBASE_KEYS)[number], EnvValue> = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
};

function readEnvValue(key: string): string {
  const value = FIREBASE_ENV[key as (typeof REQUIRED_FIREBASE_KEYS)[number]];

  return typeof value === "string" ? value.trim() : "";
}

export function getFirebaseConfigMissingKeys(): string[] {
  const missing = REQUIRED_FIREBASE_KEYS.filter((key) => readEnvValue(key).length === 0);

  return missing;
}

function buildFirebaseConfig() {
  return {
    apiKey: readEnvValue("VITE_FIREBASE_API_KEY"),
    authDomain: readEnvValue("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: readEnvValue("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: readEnvValue("VITE_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: readEnvValue("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    appId: readEnvValue("VITE_FIREBASE_APP_ID"),
  };
}

export function getFirebaseRuntime(): FirebaseRuntime {
  const missingKeys = getFirebaseConfigMissingKeys();
  if (missingKeys.length > 0) {
    return { configured: false, app: null, db: null, missingKeys };
  }

  const config = buildFirebaseConfig();

  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    const db = getFirestore(app);
    return { configured: true, app, db, missingKeys: [] };
  } catch {
    return { configured: false, app: null, db: null, missingKeys: [] };
  }
}

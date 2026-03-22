import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import { Firestore, initializeFirestore } from "firebase/firestore";

type FirebaseClient = {
  app: FirebaseApp;
  db: Firestore;
};

let cachedClient: FirebaseClient | null = null;

function assertEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required Firebase env var: ${name}`);
  }
  return value;
}

export function getFirebaseClient(): FirebaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const config = {
    apiKey: assertEnv("NEXT_PUBLIC_FIREBASE_API_KEY", process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: assertEnv("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: assertEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: assertEnv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: assertEnv(
      "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
    ),
    appId: assertEnv("NEXT_PUBLIC_FIREBASE_APP_ID", process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  };

  const app = getApps().length ? getApp() : initializeApp(config);
  const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "(default)";
  const db = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
    },
    databaseId
  );

  cachedClient = { app, db };
  return cachedClient;
}

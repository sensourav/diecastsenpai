import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const configModules = import.meta.glob<{ default: FirebaseAppletConfig }>(
  '../../firebase-applet-config.json',
  { eager: true }
);
const fileConfig: FirebaseAppletConfig =
  Object.values(configModules)[0]?.default ?? {};

const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();

const resolvedConfig: FirebaseAppletConfig =
  envApiKey && envProjectId
    ? {
        apiKey: envApiKey,
        authDomain:
          import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ||
          `${envProjectId}.firebaseapp.com`,
        projectId: envProjectId,
        storageBucket:
          import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ||
          `${envProjectId}.firebasestorage.app`,
        messagingSenderId:
          import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
        appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
        firestoreDatabaseId:
          import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID?.trim() ||
          '(default)',
      }
    : fileConfig;

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey &&
    resolvedConfig.projectId &&
    !resolvedConfig.projectId.startsWith('YOUR_')
);

let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey: resolvedConfig.apiKey,
          authDomain: resolvedConfig.authDomain,
          projectId: resolvedConfig.projectId,
          storageBucket: resolvedConfig.storageBucket,
          messagingSenderId: resolvedConfig.messagingSenderId,
          appId: resolvedConfig.appId,
        });

  const databaseId = resolvedConfig.firestoreDatabaseId || '(default)';
  try {
    dbInstance = initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      databaseId
    );
  } catch {
    dbInstance = getFirestore(app, databaseId);
  }

  authInstance = getAuth(app);

  if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true') {
    try {
      connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', {
        disableWarnings: true,
      });
      connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
    } catch {
      // Ignore if emulators are already connected during hot evaluation
    }
  }
}

export const db = dbInstance;
export const auth = authInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

import { getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import {
  Firestore,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  setLogLevel,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const ADMIN_EMAIL = 'ar7146913@gmail.com';
export const OWNER_USER_ID = '1000001';

export function isVerifiedOwnerIdentity(
  email?: string | null,
  mehfilId?: string | null,
  emailVerified?: boolean | null
): boolean {
  return (
    Boolean(emailVerified) &&
    typeof email === 'string' &&
    email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    mehfilId === OWNER_USER_ID
  );
}

setLogLevel('silent');

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
let firestoreDb: Firestore;
try {
  firestoreDb = initializeFirestore(
    app,
    {
      ...(typeof window !== 'undefined' ? { experimentalAutoDetectLongPolling: true } : {}),
      localCache: memoryLocalCache(),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}
export const db = firestoreDb;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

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
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

export function isTransientOfflineError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('network')
  );
}

export function handleFirestoreSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  if (isTransientOfflineError(error)) {
    console.warn(`Firestore transient offline notice (${path || 'root'}):`, error);
    return;
  }
  handleFirestoreError(error, operationType, path);
}

import { onAuthStateChanged } from 'firebase/auth';

export async function testConnection(): Promise<boolean> {
  if (firebaseConfig.apiKey?.includes('Dummy')) {
    return true;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  if (!auth.currentUser) {
    return true;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isTransientOfflineError(error)) {
      return false;
    }
    return true;
  }
}

onAuthStateChanged(auth, (fbUser) => {
  if (fbUser) {
    void testConnection();
  }
});

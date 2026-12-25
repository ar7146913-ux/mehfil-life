import { execFile } from 'child_process';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import { applicationDefault, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Firestore } from 'firebase-admin/firestore';
import fs from 'fs';
import http from 'http';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import path from 'path';
import { promisify } from 'util';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

const execFileAsync = promisify(execFile);

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

const LIVEKIT_URL = (process.env.LIVEKIT_URL || '').trim();
const LIVEKIT_API_KEY = (process.env.LIVEKIT_API_KEY || '').trim();
const LIVEKIT_API_SECRET = (process.env.LIVEKIT_API_SECRET || '').trim();

const STRIPE_SECRET_KEY = (process.env.STRIPE_SECRET_KEY || '').trim();

const SESSION_SIGNING_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const UPLOADS_DIR = path.resolve('uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const UPLOADS_GIFTS_DIR = path.join(UPLOADS_DIR, 'gifts');
if (!fs.existsSync(UPLOADS_GIFTS_DIR)) {
  fs.mkdirSync(UPLOADS_GIFTS_DIR, { recursive: true });
}

const UPLOADS_STATE_DIR = path.join(UPLOADS_DIR, 'state');
if (!fs.existsSync(UPLOADS_STATE_DIR)) {
  fs.mkdirSync(UPLOADS_STATE_DIR, { recursive: true });
}

const GIFTS_CATALOG_PATH = path.join(UPLOADS_GIFTS_DIR, 'catalog.json');
const GAME_WINNERS_PATH = path.join(UPLOADS_STATE_DIR, 'game-winners.json');
const TRANSFERS_LEDGER_PATH = path.join(UPLOADS_STATE_DIR, 'transfers.json');

const UPLOADS_APK_DIR = path.resolve('uploads', 'apk');
if (!fs.existsSync(UPLOADS_APK_DIR)) {
  fs.mkdirSync(UPLOADS_APK_DIR, { recursive: true });
}
const APK_FILE_PATH = path.join(UPLOADS_APK_DIR, 'mehfil-life.apk');
const PUBLIC_APK_PATH = path.resolve('public', 'Mehfil-Life.apk');
const APK_META_PATH = path.join(UPLOADS_APK_DIR, 'apk-meta.json');

interface ApkMetaRecord {
  externalUrl?: string;
  version?: string;
  versionCode?: number;
  mandatory?: boolean;
  releaseNotes?: string;
  sha256?: string;
  fileName?: string;
  updatedAt?: number;
}

function readApkMeta(): ApkMetaRecord {
  try {
    if (!fs.existsSync(APK_META_PATH)) return {};
    const raw = fs.readFileSync(APK_META_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ApkMetaRecord) : {};
  } catch {
    return {};
  }
}

function writeApkMeta(meta: ApkMetaRecord): void {
  fs.writeFileSync(APK_META_PATH, JSON.stringify(meta, null, 2), 'utf8');
}

function sanitizeVersionString(raw: unknown, fallback = '1.0'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/^[vV]/, '').replace(/[^0-9a-zA-Z._-]/g, '').slice(0, 24);
  return cleaned || fallback;
}

function isValidHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function computeFileSha256(filePath: string): string | null {
  try {
    const data = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(data).digest('hex');
  } catch {
    return null;
  }
}

function getApkStatus() {
  const meta = readApkMeta();
  const envUrl = (process.env.APK_DOWNLOAD_URL || '').trim();
  const version = sanitizeVersionString(meta.version, '1.0');
  const versionCode =
    typeof meta.versionCode === 'number' && Number.isFinite(meta.versionCode) && meta.versionCode >= 1
      ? Math.floor(meta.versionCode)
      : 1;
  const mandatory = Boolean(meta.mandatory);
  const releaseNotes = typeof meta.releaseNotes === 'string' ? meta.releaseNotes : '';

  const resolvedFilePath =
    fs.existsSync(APK_FILE_PATH) && fs.statSync(APK_FILE_PATH).size > 0
      ? APK_FILE_PATH
      : fs.existsSync(PUBLIC_APK_PATH) && fs.statSync(PUBLIC_APK_PATH).size > 0
        ? PUBLIC_APK_PATH
        : null;

  if (resolvedFilePath) {
    const stat = fs.statSync(resolvedFilePath);
    return {
      available: true,
      source: 'file' as const,
      fileName: meta.fileName || 'Mehfil-Life.apk',
      sizeBytes: stat.size,
      version,
      latestVersion: version,
      versionCode,
      mandatory,
      releaseNotes,
      sha256: meta.sha256 || computeFileSha256(resolvedFilePath),
      signingCertSubject: 'C=PK, O=Mehfil Life, CN=Mehfil Life',
      updatedAt: meta.updatedAt || stat.mtimeMs,
      downloadUrl: '/api/download/mehfil-life.apk',
      externalUrl: null as string | null,
    };
  }

  const externalUrl = isValidHttpsUrl(meta.externalUrl)
    ? meta.externalUrl.trim()
    : isValidHttpsUrl(envUrl)
      ? envUrl
      : null;

  if (externalUrl) {
    return {
      available: true,
      source: 'url' as const,
      fileName: meta.fileName || 'Mehfil-Life.apk',
      sizeBytes: null as number | null,
      version,
      latestVersion: version,
      versionCode,
      mandatory,
      releaseNotes,
      sha256: meta.sha256 || null,
      signingCertSubject: 'C=PK, O=Mehfil Life, CN=Mehfil Life',
      updatedAt: meta.updatedAt || null,
      downloadUrl: '/api/download/mehfil-life.apk',
      externalUrl,
    };
  }

  return {
    available: false,
    source: 'none' as const,
    fileName: 'Mehfil-Life.apk',
    sizeBytes: null as number | null,
    version,
    latestVersion: version,
    versionCode,
    mandatory,
    releaseNotes,
    sha256: null as string | null,
    signingCertSubject: 'C=PK, O=Mehfil Life, CN=Mehfil Life',
    updatedAt: null as number | null,
    downloadUrl: null as string | null,
    externalUrl: null as string | null,
  };
}

async function syncAppVersionToFirestore(meta: ApkMetaRecord): Promise<void> {
  try {
    const db = getAdminDb();
    if (!db) return;
    await db
      .collection('gameConfig')
      .doc('appVersion')
      .set(
        {
          version: sanitizeVersionString(meta.version, '1.0'),
          versionCode:
            typeof meta.versionCode === 'number' && Number.isFinite(meta.versionCode)
              ? Math.max(1, Math.floor(meta.versionCode))
              : 1,
          mandatory: Boolean(meta.mandatory),
          releaseNotes: typeof meta.releaseNotes === 'string' ? meta.releaseNotes.slice(0, 500) : '',
          externalUrl: meta.externalUrl || null,
          sha256: meta.sha256 || null,
          updatedAtMs: meta.updatedAt || Date.now(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  } catch {
    // Non-fatal if Firestore Admin IAM isn't ready yet
  }
}

async function loadAppVersionFromFirestore(): Promise<void> {
  try {
    const db = getAdminDb();
    if (!db) return;
    const snap = await db.collection('gameConfig').doc('appVersion').get();
    if (!snap.exists) {
      await syncAppVersionToFirestore(readApkMeta());
      return;
    }
    const data = snap.data() || {};
    const local = readApkMeta();
    const remoteUpdatedAt = typeof data.updatedAtMs === 'number' ? data.updatedAtMs : 0;
    const localUpdatedAt = typeof local.updatedAt === 'number' ? local.updatedAt : 0;
    if (remoteUpdatedAt > localUpdatedAt && typeof data.version === 'string') {
      writeApkMeta({
        ...local,
        version: sanitizeVersionString(data.version, local.version || '1.0'),
        versionCode:
          typeof data.versionCode === 'number' && Number.isFinite(data.versionCode)
            ? Math.max(1, Math.floor(data.versionCode))
            : local.versionCode || 1,
        mandatory: typeof data.mandatory === 'boolean' ? data.mandatory : Boolean(local.mandatory),
        releaseNotes:
          typeof data.releaseNotes === 'string' ? data.releaseNotes : local.releaseNotes || '',
        externalUrl: typeof data.externalUrl === 'string' ? data.externalUrl : local.externalUrl,
        updatedAt: remoteUpdatedAt,
      });
    }
  } catch {
    // ignore startup sync error
  }
}

function broadcastAppVersionUpdate(): void {
  try {
    broadcastGlobalEvent({ type: 'app:version', ...getApkStatus() });
  } catch {
    // ignore pre-init ws broadcast
  }
}

const HOST_CYCLE_SECONDS = 3 * 60 * 60; // 10,800 seconds = 3 hours = $1.00 = Rs. 280
const USD_TO_PKR = 280;

interface HostSessionState {
  lastTickMs: number;
  accumulatedSeconds: number;
  completedCycles: number;
}

const hostSessionStore = new Map<string, HostSessionState>();

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifySignedToken(authHeader?: string): { valid: boolean; role?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { valid: false };
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeStringEqual(sigB64, expectedSig)) return { valid: false };
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (typeof parsed?.exp === 'number' && parsed.exp > Date.now()) {
      return { valid: true, role: parsed.role };
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
}

let cachedFirebaseApiKey = '';
let cachedFirebaseProjectId = '';
let cachedFirebaseDatabaseId = '';
try {
  const cfgPath = path.resolve('firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (typeof cfg?.apiKey === 'string') cachedFirebaseApiKey = cfg.apiKey;
    if (typeof cfg?.projectId === 'string') cachedFirebaseProjectId = cfg.projectId;
    if (typeof cfg?.firestoreDatabaseId === 'string') {
      cachedFirebaseDatabaseId = cfg.firestoreDatabaseId;
    }
  }
} catch {
  // ignore config read failure
}

const OWNER_EMAIL = 'ar7146913@gmail.com';

async function lookupFirebaseUser(
  authHeader?: string
): Promise<{ localId?: string; email?: string; emailVerified?: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !cachedFirebaseApiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cachedFirebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    return Array.isArray(data?.users) && data.users.length > 0 ? data.users[0] : null;
  } catch {
    return null;
  }
}

async function verifyFirebaseOwnerCaller(authHeader?: string): Promise<boolean> {
  const fbUser = await lookupFirebaseUser(authHeader);
  return Boolean(
    fbUser?.localId &&
      fbUser.emailVerified === true &&
      typeof fbUser.email === 'string' &&
      fbUser.email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
}

async function verifyAuthenticatedCaller(authHeader?: string): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const local = verifySignedToken(authHeader);
  if (local.valid) return true;
  const fbUser = await lookupFirebaseUser(authHeader);
  return Boolean(fbUser?.localId);
}

// ==================== FIREBASE ADMIN SDK (USER-OWNED PROJECT, ADC ONLY) ====================
let adminDbInstance: Firestore | null = null;
function getAdminAppSafe() {
  if (getApps().length > 0) return getApp();
  if (!cachedFirebaseProjectId) return null;
  return initializeApp({
    credential: applicationDefault(),
    projectId: cachedFirebaseProjectId,
  });
}

function getAdminDb(): Firestore | null {
  if (adminDbInstance) return adminDbInstance;
  try {
    const adminApp = getAdminAppSafe();
    if (!adminApp) return null;
    adminDbInstance =
      cachedFirebaseDatabaseId && cachedFirebaseDatabaseId !== '(default)'
        ? getFirestore(adminApp, cachedFirebaseDatabaseId)
        : getFirestore(adminApp);
    return adminDbInstance;
  } catch (err) {
    console.error('[AdminSDK] Failed to initialize Firestore:', err);
    return null;
  }
}

interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  isOwner: boolean;
}

async function verifyAdminIdToken(authHeader?: string): Promise<VerifiedCaller | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const adminApp = getAdminAppSafe();
    if (adminApp) {
      const decoded = await getAuth(adminApp).verifyIdToken(idToken);
      const email = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
      const emailVerified = decoded.email_verified === true;
      return {
        uid: decoded.uid,
        email,
        emailVerified,
        isOwner: emailVerified && email === OWNER_EMAIL.toLowerCase(),
      };
    }
  } catch (err) {
    console.error('[AdminSDK] verifyIdToken failed:', err instanceof Error ? err.message : err);
  }
  return null;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: number | string }).code;
  const msg = String((err as { message?: string }).message || '');
  return (
    code === 7 ||
    code === 'permission-denied' ||
    code === 'PERMISSION_DENIED' ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('Missing or insufficient permissions')
  );
}

class HttpWalletError extends Error {
  status: number;
  errorCode?: string;
  constructor(status: number, message: string, errorCode?: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

function sendAdminWalletError(
  res: express.Response,
  err: unknown,
  label: string,
  passiveRead = false
) {
  if (err instanceof HttpWalletError) {
    return res.status(err.status).json({
      ok: false,
      error: err.message,
      ...(err.errorCode ? { errorCode: err.errorCode } : {}),
    });
  }
  if (isPermissionDeniedError(err)) {
    const logFn = passiveRead ? console.warn : console.error;
    logFn(
      `[AdminSDK] ${label} failed with PERMISSION_DENIED. Grant roles/datastore.user to the preview service account in project ${cachedFirebaseProjectId}.`
    );
    return res.status(503).json({
      ok: false,
      errorCode: 'SERVER_IAM_REQUIRED',
      error:
        'Wallet server needs Cloud Datastore User IAM permission on mehfil-life. Coins were not changed.',
    });
  }
  console.error(`[AdminSDK] ${label} error:`, err);
  return res.status(500).json({
    ok: false,
    error: err instanceof Error ? err.message : 'Wallet transaction failed. Coins were not changed.',
  });
}

// Exact level EXP curve matching src/data/levelSystemData.ts
const SERVER_EXACT_LEVEL_COINS: Record<number, number> = {
  0: 0, 1: 1000000, 2: 2300000, 3: 3500000, 4: 4800000, 5: 6100000,
  6: 7300000, 7: 8600000, 8: 9800000, 9: 11100000, 10: 12400000,
  11: 13600000, 12: 14900000, 13: 16200000, 14: 17400000, 15: 18700000,
  16: 19900000, 17: 21200000, 18: 22500000, 19: 23700000, 20: 25000000,
  21: 28200000, 22: 31500000, 23: 34800000, 24: 38000000, 25: 41200000,
  26: 44500000, 27: 47800000, 28: 51000000, 29: 54200000, 30: 57500000,
  31: 60800000, 32: 64000000, 33: 67200000, 34: 70500000, 35: 73800000,
  36: 77000000, 37: 80200000, 38: 83500000, 39: 86800000, 40: 90000000,
  41: 95500000, 42: 101000000, 43: 106500000, 44: 112000000, 45: 117500000,
  46: 123000000, 47: 128500000, 48: 134000000, 49: 139500000, 50: 145000000,
  51: 150500000, 52: 156000000, 53: 161500000, 54: 167000000, 55: 172500000,
  56: 178000000, 57: 183500000, 58: 189000000, 59: 194500000, 60: 200000000,
};

function serverGetTotalExpForLevel(lv: number): number {
  const clamped = Math.max(0, Math.min(200, Math.floor(lv)));
  if (SERVER_EXACT_LEVEL_COINS[clamped] !== undefined) return SERVER_EXACT_LEVEL_COINS[clamped];
  if (clamped <= 100) return 200000000 + (clamped - 60) * 7500000;
  return 500000000 + (clamped - 100) * 10000000;
}

function serverGetLevelProgress(totalExp: number) {
  const safeExp = Math.max(0, Math.floor(totalExp));
  let level = 1;
  for (let lv = 1; lv <= 200; lv++) {
    if (safeExp >= serverGetTotalExpForLevel(lv)) level = lv;
    else break;
  }
  if (level >= 200) {
    return { level: 200, nextLevelTarget: serverGetTotalExpForLevel(200) };
  }
  const nextTargetLevel = level === 1 && safeExp < serverGetTotalExpForLevel(1) ? 1 : level + 1;
  return { level: Math.max(1, level), nextLevelTarget: serverGetTotalExpForLevel(nextTargetLevel) };
}

const SERVER_DAILY_REWARDS: Record<number, number> = {
  1: 10, 2: 12, 3: 14, 4: 15, 5: 16, 6: 18, 7: 20,
};

function sanitizeTxId(raw: unknown, prefix: string): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
  return cleaned || `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

async function resolveUserUidByIdOrMehfil(
  adminDb: Firestore,
  rawUid?: string,
  rawMehfilId?: string
): Promise<string | null> {
  const cleanUid = typeof rawUid === 'string' ? rawUid.trim() : '';
  if (cleanUid && /^[a-zA-Z0-9_-]{8,128}$/.test(cleanUid) && !/^[0-9]{6,10}$/.test(cleanUid)) {
    const snap = await adminDb.collection('users').doc(cleanUid).get();
    if (snap.exists) return cleanUid;
  }
  const cleanMehfil = typeof rawMehfilId === 'string' ? rawMehfilId.trim() : '';
  const candidate = /^[0-9]{6,10}$/.test(cleanMehfil)
    ? cleanMehfil
    : /^[0-9]{6,10}$/.test(cleanUid)
      ? cleanUid
      : '';
  if (candidate) {
    const qSnap = await adminDb
      .collection('users')
      .where('mehfilId', '==', candidate)
      .limit(1)
      .get();
    if (!qSnap.empty) return qSnap.docs[0].id;
  }
  return null;
}

function sanitizeIdentifier(raw: unknown, fallbackPrefix: string): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = str.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `${fallbackPrefix}-${crypto.randomInt(10000, 99999)}`;
}

function sanitizeDisplayName(raw: unknown): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = str.replace(/[\r\n\t<>]/g, '').slice(0, 48);
  return cleaned || 'Mehfil User';
}

function getLiveKitHttpUrl(wsUrl: string): string {
  if (wsUrl.startsWith('wss://')) return `https://${wsUrl.slice(6)}`;
  if (wsUrl.startsWith('ws://')) return `http://${wsUrl.slice(5)}`;
  return wsUrl;
}

app.use((_, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Static uploads directory (safe image & custom gift animation assets)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Accept-Ranges', 'bytes');
      if (filePath.endsWith('.mp4')) {
        res.setHeader('Content-Type', 'video/mp4');
      } else if (filePath.endsWith('.webm')) {
        res.setHeader('Content-Type', 'video/webm');
      }
    },
  })
);

// Static public assets (MP4 gift videos, thumbnails) with byte ranges and immutable caching for smooth playback
const PUBLIC_ASSETS_DIR = path.resolve('public', 'assets');
if (fs.existsSync(PUBLIC_ASSETS_DIR)) {
  app.use(
    '/assets',
    express.static(PUBLIC_ASSETS_DIR, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res, filePath) => {
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
        if (filePath.endsWith('.mp4')) {
          res.setHeader('Content-Type', 'video/mp4');
        }
      },
    })
  );
}

// ==================== PERSISTENT GIFT REGISTRY, TRANSFERS & GAME WINNERS ====================
interface CustomGiftRecord {
  id: string;
  name: string;
  price: number;
  icon: string;
  tab: 'gifts' | 'customized' | 'lucky' | 'cp' | 'svip' | 'country' | 'rocket';
  priceScale?: 'classic' | 'mehfil';
  category: 'Love' | 'Luxury' | 'Royal' | 'Funny' | 'Festival' | 'Country';
  tier: 'starter' | 'rare' | 'epic' | 'legendary' | 'supreme';
  accent: string;
  subtitle?: string;
  durationMs: number;
  videoUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  animationType: 'video' | 'image' | 'effect';
  isEnabled: boolean;
  createdAt: number;
}

interface GameWinnerEntry {
  userId: string;
  name: string;
  avatar?: string;
  winAmount: number;
  game: string;
  updatedAt: number;
}

interface TransfersLedgerData {
  adminSellerTopups: Array<{
    id: string;
    sellerId: string;
    sellerName: string;
    pkrAmount: number;
    coinsGranted: number;
    date: string;
    note?: string;
  }>;
  sellerTransfers: Array<{
    id: string;
    sellerId: string;
    sellerName: string;
    buyerId: string;
    buyerName: string;
    coins: number;
    pkrAmount: number;
    paymentMethod: 'Bank Transfer' | 'Cash / Offline';
    date: string;
    status: 'Completed' | 'Pending';
    note?: string;
  }>;
}

function readCustomGifts(): CustomGiftRecord[] {
  try {
    if (!fs.existsSync(GIFTS_CATALOG_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(GIFTS_CATALOG_PATH, 'utf8'));
    return Array.isArray(parsed) ? (parsed as CustomGiftRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCustomGifts(gifts: CustomGiftRecord[]): void {
  fs.writeFileSync(GIFTS_CATALOG_PATH, JSON.stringify(gifts, null, 2), 'utf8');
}

function readGameWinners(): GameWinnerEntry[] {
  try {
    if (!fs.existsSync(GAME_WINNERS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(GAME_WINNERS_PATH, 'utf8'));
    return Array.isArray(parsed) ? (parsed as GameWinnerEntry[]) : [];
  } catch {
    return [];
  }
}

function writeGameWinners(winners: GameWinnerEntry[]): void {
  fs.writeFileSync(GAME_WINNERS_PATH, JSON.stringify(winners, null, 2), 'utf8');
}

function getTop3GameWinners(): GameWinnerEntry[] {
  return readGameWinners()
    .filter((w) => w && typeof w.winAmount === 'number' && w.winAmount > 0 && w.name)
    .sort((a, b) => b.winAmount - a.winAmount)
    .slice(0, 3);
}

function recordGameWinner(entry: GameWinnerEntry): GameWinnerEntry[] {
  if (!entry.winAmount || entry.winAmount <= 0 || !entry.userId) {
    return getTop3GameWinners();
  }
  const list = readGameWinners();
  const idx = list.findIndex((w) => w.userId === entry.userId);
  if (idx >= 0) {
    if (entry.winAmount > list[idx].winAmount) {
      list[idx] = {
        ...list[idx],
        name: entry.name || list[idx].name,
        avatar: entry.avatar || list[idx].avatar,
        winAmount: entry.winAmount,
        game: entry.game,
        updatedAt: Date.now(),
      };
    } else {
      list[idx] = {
        ...list[idx],
        name: entry.name || list[idx].name,
        avatar: entry.avatar || list[idx].avatar,
        updatedAt: Date.now(),
      };
    }
  } else {
    list.push({ ...entry, updatedAt: Date.now() });
  }
  const sorted = list
    .filter((w) => w.winAmount > 0)
    .sort((a, b) => b.winAmount - a.winAmount)
    .slice(0, 20);
  writeGameWinners(sorted);
  const top3 = sorted.slice(0, 3);
  broadcastGlobalEvent({ type: 'game:leaderboard', topWinners: top3 });
  return top3;
}

function readTransfersLedger(): TransfersLedgerData {
  try {
    if (!fs.existsSync(TRANSFERS_LEDGER_PATH)) {
      return { adminSellerTopups: [], sellerTransfers: [] };
    }
    const parsed = JSON.parse(fs.readFileSync(TRANSFERS_LEDGER_PATH, 'utf8'));
    return {
      adminSellerTopups: Array.isArray(parsed?.adminSellerTopups) ? parsed.adminSellerTopups : [],
      sellerTransfers: Array.isArray(parsed?.sellerTransfers) ? parsed.sellerTransfers : [],
    };
  } catch {
    return { adminSellerTopups: [], sellerTransfers: [] };
  }
}

function writeTransfersLedger(data: TransfersLedgerData): void {
  fs.writeFileSync(TRANSFERS_LEDGER_PATH, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/gifts', (_, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, gifts: readCustomGifts() });
});

app.post(
  '/api/admin/gifts/cloudinary-upload',
  express.raw({
    type: [
      'video/mp4',
      'video/webm',
      'image/gif',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'application/octet-stream',
    ],
    limit: '26mb',
  }),
  async (req, res) => {
    const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
    if (!isOwner) {
      return res.status(403).json({ error: 'Only the verified Owner can upload gift media.' });
    }

    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

    if (!cloudName || (!uploadPreset && !(apiKey && apiSecret))) {
      return res.status(503).json({
        error:
          'Cloudinary env vars not configured on server yet. Paste your free Cloudinary link (https://res.cloudinary.com/...) directly in the form.',
      });
    }

    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buf.length === 0) {
      return res.status(400).json({ error: 'Empty gift media file.' });
    }
    if (buf.length > 25 * 1024 * 1024) {
      return res.status(413).json({ error: 'File must be 25MB or smaller.' });
    }

    const rawMime = String(req.headers['x-gift-mime'] || req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const allowedMimes = new Set([
      'video/mp4',
      'video/webm',
      'image/gif',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
    ]);
    if (!allowedMimes.has(rawMime)) {
      return res.status(400).json({
        error: 'File must be MP4, WebM, GIF, PNG, JPEG, or WEBP.',
      });
    }

    const isVideo = rawMime.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';
    const ext = rawMime.split('/')[1] || (isVideo ? 'mp4' : 'png');
    const folder = 'mehfil-life-gifts';

    try {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(buf)], { type: rawMime }), `gift-${Date.now()}.${ext}`);
      form.append('folder', folder);

      if (uploadPreset) {
        form.append('upload_preset', uploadPreset);
      } else {
        const timestamp = Math.floor(Date.now() / 1000);
        const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');
        form.append('api_key', apiKey);
        form.append('timestamp', String(timestamp));
        form.append('signature', signature);
      }

      const uploadResp = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
        {
          method: 'POST',
          body: form,
        }
      );
      const data = (await uploadResp.json().catch(() => ({}))) as {
        secure_url?: string;
        error?: { message?: string };
      };
      if (!uploadResp.ok || !data?.secure_url || !data.secure_url.startsWith('https://')) {
        return res.status(502).json({
          error: data?.error?.message || 'Cloudinary upload failed. Check your Cloudinary settings.',
        });
      }

      return res.json({
        ok: true,
        url: data.secure_url,
        animationType: isVideo ? 'video' : 'image',
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Network error uploading to Cloudinary.',
      });
    }
  }
);

app.post(
  '/api/admin/gifts/upload-asset',
  express.raw({
    type: [
      'video/mp4',
      'video/webm',
      'image/gif',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'application/octet-stream',
    ],
    limit: '30mb',
  }),
  async (req, res) => {
    const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
    if (!isOwner) {
      return res.status(403).json({ error: 'Only the verified Owner can upload gift animations.' });
    }

    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buf.length === 0) {
      return res.status(400).json({ error: 'Empty gift animation file.' });
    }
    if (buf.length > 28 * 1024 * 1024) {
      return res.status(413).json({ error: 'Animation file must be 28MB or smaller.' });
    }

    const rawMime = String(req.headers['x-gift-mime'] || req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const mimeMap: Record<string, { ext: string; animationType: 'video' | 'image' }> = {
      'video/mp4': { ext: 'mp4', animationType: 'video' },
      'video/webm': { ext: 'webm', animationType: 'video' },
      'image/gif': { ext: 'gif', animationType: 'image' },
      'image/png': { ext: 'png', animationType: 'image' },
      'image/jpeg': { ext: 'jpg', animationType: 'image' },
      'image/jpg': { ext: 'jpg', animationType: 'image' },
      'image/webp': { ext: 'webp', animationType: 'image' },
    };
    const matched = mimeMap[rawMime];
    if (!matched) {
      return res.status(400).json({
        error: 'Animation file must be MP4, WebM, GIF, PNG, JPEG, or WEBP.',
      });
    }

    const fileName = `gift-asset-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${matched.ext}`;
    fs.writeFileSync(path.join(UPLOADS_GIFTS_DIR, fileName), buf);
    const savedUrl = `/uploads/gifts/${fileName}`;
    return res.json({
      ok: true,
      url: savedUrl,
      animationType: matched.animationType,
      size: buf.length,
    });
  }
);

app.post('/api/admin/gifts', express.json({ limit: '50mb' }), async (req, res) => {
  const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Only the verified Owner can create gifts.' });
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 48) : '';
  const price = Math.floor(Number(req.body?.price) || 0);
  const categoryRaw = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Luxury';
  const validCategories = ['Love', 'Luxury', 'Royal', 'Funny', 'Festival', 'Country'] as const;
  const category = (validCategories as readonly string[]).includes(categoryRaw)
    ? (categoryRaw as CustomGiftRecord['category'])
    : 'Luxury';
  const icon = typeof req.body?.icon === 'string' && req.body.icon.trim() ? req.body.icon.trim().slice(0, 8) : '🎁';
  const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 80) : '';
  const durationMs = Math.max(5000, Math.min(45000, Math.floor(Number(req.body?.durationMs) || 5000)));
  const animationDataUrl = typeof req.body?.animationDataUrl === 'string' ? req.body.animationDataUrl.trim() : '';
  const thumbnailDataUrl = typeof req.body?.thumbnailDataUrl === 'string' ? req.body.thumbnailDataUrl.trim() : '';
  const safeAssetUrl = (u: unknown) =>
    typeof u === 'string' && (u.startsWith('/uploads/') || u.startsWith('/assets/')) ? u.trim() : undefined;

  if (!name || price <= 0) {
    return res.status(400).json({ error: 'Gift name and coin price (> 0) are required.' });
  }

  const giftId = `gift-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  let videoUrl: string | undefined = safeAssetUrl(req.body?.videoUrl);
  let imageUrl: string | undefined = safeAssetUrl(req.body?.imageUrl);
  let thumbnailUrl: string | undefined = safeAssetUrl(req.body?.thumbnailUrl) || imageUrl;
  let animationType: 'video' | 'image' | 'effect' =
    videoUrl ? 'video' : imageUrl ? 'image' : 'effect';

  if (!videoUrl && !imageUrl && animationDataUrl) {
    const match = animationDataUrl.match(
      /^data:(video\/mp4|video\/webm|image\/png|image\/jpeg|image\/jpg|image\/webp|image\/gif);base64,([A-Za-z0-9+/=]+)$/
    );
    if (!match) {
      return res.status(400).json({
        error: 'Animation file must be MP4, WebM, GIF, PNG, JPEG, or WEBP.',
      });
    }
    const mime = match[1];
    const ext = mime === 'video/mp4'
      ? 'mp4'
      : mime === 'video/webm'
        ? 'webm'
        : mime === 'image/jpeg'
          ? 'jpg'
          : mime.split('/')[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 28 * 1024 * 1024) {
      return res.status(413).json({ error: 'Animation file must be 28MB or smaller.' });
    }
    const fileName = `${giftId}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_GIFTS_DIR, fileName), buf);
    const savedUrl = `/uploads/gifts/${fileName}`;
    if (mime.startsWith('video/')) {
      videoUrl = savedUrl;
      animationType = 'video';
    } else {
      imageUrl = savedUrl;
      thumbnailUrl = savedUrl;
      animationType = 'image';
    }
  }

  if (thumbnailDataUrl) {
    const thumbMatch = thumbnailDataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
    if (thumbMatch) {
      const thumbExt = thumbMatch[1] === 'jpeg' ? 'jpg' : thumbMatch[1];
      const thumbBuf = Buffer.from(thumbMatch[2], 'base64');
      if (thumbBuf.length > 0 && thumbBuf.length <= 4 * 1024 * 1024) {
        const thumbName = `${giftId}-thumb.${thumbExt}`;
        fs.writeFileSync(path.join(UPLOADS_GIFTS_DIR, thumbName), thumbBuf);
        thumbnailUrl = `/uploads/gifts/${thumbName}`;
      }
    }
  }

  const tier: CustomGiftRecord['tier'] =
    price >= 10_000_000
      ? 'supreme'
      : price >= 1_000_000
        ? 'legendary'
        : price >= 100_000
          ? 'epic'
          : price >= 10_000
            ? 'rare'
            : 'starter';

  const newGift: CustomGiftRecord = {
    id: giftId,
    name,
    price,
    icon,
    tab: 'gifts',
    priceScale: 'mehfil',
    category,
    tier,
    accent:
      tier === 'supreme'
        ? 'from-amber-400 via-yellow-500 to-orange-600'
        : tier === 'legendary'
          ? 'from-purple-500 via-fuchsia-500 to-amber-500'
          : 'from-teal-400 via-emerald-500 to-cyan-500',
    subtitle: subtitle || `${price.toLocaleString()} Coins · Full-Screen Effect`,
    durationMs,
    videoUrl,
    imageUrl,
    thumbnailUrl,
    animationType,
    isEnabled: true,
    createdAt: Date.now(),
  };

  const gifts = readCustomGifts();
  gifts.unshift(newGift);
  writeCustomGifts(gifts);
  broadcastGlobalEvent({ type: 'gifts:updated', gifts });

  return res.json({ ok: true, gift: newGift, gifts });
});

// Image upload endpoint (10MB JSON body allowed cleanly with 6MB image limit)
app.post('/api/upload', express.json({ limit: '10mb' }), (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Only valid PNG, JPEG, WEBP, or GIF image uploads are allowed.' });
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) {
    return res.status(413).json({ error: 'Uploaded image must be 6MB or smaller.' });
  }
  const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, fileName);
  fs.writeFileSync(fullPath, buffer);
  return res.json({ ok: true, url: `/uploads/${fileName}`, size: buffer.length });
});

// ==================== DISABLE PWA & ENSURE DIRECT APK DOWNLOAD ====================
app.get('/manifest.webmanifest', (_, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(410).json({ error: 'PWA disabled. Use direct Android APK download.' });
});

app.get('/sw.js', (_, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.send(
    "self.addEventListener('install',function(){self.skipWaiting();});self.addEventListener('activate',function(e){e.waitUntil(self.registration.unregister());});"
  );
});

function sendApkDownloadResponse(res: express.Response) {
  const status = getApkStatus();
  const resolvedPath =
    fs.existsSync(APK_FILE_PATH) && fs.statSync(APK_FILE_PATH).size > 0
      ? APK_FILE_PATH
      : fs.existsSync(PUBLIC_APK_PATH) && fs.statSync(PUBLIC_APK_PATH).size > 0
        ? PUBLIC_APK_PATH
        : null;
  if (status.source === 'file' && resolvedPath) {
    const stat = fs.statSync(resolvedPath);
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="Mehfil-Life.apk"');
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return fs.createReadStream(resolvedPath).pipe(res);
  }
  if (status.source === 'url' && status.externalUrl) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.redirect(302, status.externalUrl);
  }
  return res.status(404).json({
    error: 'Mehfil-Life.apk is not available.',
  });
}

// ==================== APK HOSTING, VERSION & DOWNLOAD ROUTES ====================
app.get('/api/apk-status', (_, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.json(getApkStatus());
});

app.get('/api/app-version', (_, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.json(getApkStatus());
});

app.get('/api/download/mehfil-life.apk', (_, res) => sendApkDownloadResponse(res));
app.get('/Mehfil-Life.apk', (_, res) => sendApkDownloadResponse(res));

app.get('/MehfilLife-Android-Project.zip', (_, res) => {
  const zipPath = path.resolve(process.cwd(), 'public', 'MehfilLife-Android-Project.zip');
  if (fs.existsSync(zipPath)) {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="MehfilLife-Android-Project.zip"');
    return res.sendFile(zipPath);
  }
  return res.status(404).send('Project ZIP not found');
});

app.get('/mehfil-life-release.key.pem', (_, res) => {
  const p = path.resolve(process.cwd(), 'signing', 'mehfil-life-release.key.pem');
  if (fs.existsSync(p)) {
    res.setHeader('Content-Type', 'application/x-pem-file');
    res.setHeader('Content-Disposition', 'attachment; filename="mehfil-life-release.key.pem"');
    return res.sendFile(p);
  }
  return res.status(404).send('Key file not found');
});

app.get('/mehfil-life-release.cert.pem', (_, res) => {
  const p = path.resolve(process.cwd(), 'signing', 'mehfil-life-release.cert.pem');
  if (fs.existsSync(p)) {
    res.setHeader('Content-Type', 'application/x-pem-file');
    res.setHeader('Content-Disposition', 'attachment; filename="mehfil-life-release.cert.pem"');
    return res.sendFile(p);
  }
  return res.status(404).send('Cert file not found');
});

app.get('/mehfil-life-release.p12', (_, res) => {
  const p = path.resolve(process.cwd(), 'signing', 'mehfil-life-release.p12');
  if (fs.existsSync(p)) {
    res.setHeader('Content-Type', 'application/x-pkcs12');
    res.setHeader('Content-Disposition', 'attachment; filename="mehfil-life-release.p12"');
    return res.sendFile(p);
  }
  return res.status(404).send('Keystore file not found');
});

app.post(
  '/api/owner/apk-upload',
  express.raw({
    type: ['application/vnd.android.package-archive', 'application/octet-stream'],
    limit: '150mb',
  }),
  async (req, res) => {
    const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
    if (!isOwner) {
      return res.status(403).json({ error: 'Only the verified Owner can upload an APK build.' });
    }
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buf.length < 4) {
      return res.status(400).json({ error: 'Empty or invalid APK upload.' });
    }
    // Valid Android .apk packages are ZIP archives starting with PK\x03\x04
    const isZipApk = buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    if (!isZipApk) {
      return res.status(400).json({
        error: 'Uploaded file is not a valid Android .apk package.',
      });
    }
    const prev = readApkMeta();
    const rawVersion = typeof req.headers['x-apk-version'] === 'string' ? req.headers['x-apk-version'].trim() : '';
    const version = sanitizeVersionString(rawVersion, prev.version || '1.0');
    const rawCode = Number(req.headers['x-apk-version-code']);
    const versionCode =
      Number.isFinite(rawCode) && rawCode >= 1
        ? Math.floor(rawCode)
        : (prev.versionCode || 1) + 1;
    const mandatory =
      typeof req.headers['x-apk-mandatory'] === 'string'
        ? req.headers['x-apk-mandatory'] === 'true' || req.headers['x-apk-mandatory'] === '1'
        : Boolean(prev.mandatory);
    const releaseNotes =
      typeof req.headers['x-apk-notes'] === 'string'
        ? decodeURIComponent(req.headers['x-apk-notes']).slice(0, 500)
        : prev.releaseNotes || '';

    fs.writeFileSync(APK_FILE_PATH, buf);
    try {
      fs.writeFileSync(PUBLIC_APK_PATH, buf);
    } catch {
      // ignore if public/ is read-only in some environments
    }

    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const nextMeta: ApkMetaRecord = {
      version,
      versionCode,
      mandatory,
      releaseNotes,
      sha256,
      fileName: 'Mehfil-Life.apk',
      updatedAt: Date.now(),
    };
    writeApkMeta(nextMeta);
    void syncAppVersionToFirestore(nextMeta);
    broadcastAppVersionUpdate();
    return res.json({ ok: true, status: getApkStatus() });
  }
);

app.use(express.json({ limit: '1mb' }));

app.post('/api/owner/apk-publish-update', async (req, res) => {
  const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Only the verified Owner can build and publish an APK update.' });
  }
  const prev = readApkMeta();
  const version = sanitizeVersionString(req.body?.version, '');
  if (!version) {
    return res.status(400).json({ error: 'Please enter a valid version number (e.g. 1.1 or 1.2).' });
  }
  const requestedCode = Number(req.body?.versionCode);
  const versionCode =
    Number.isFinite(requestedCode) && requestedCode >= 1
      ? Math.floor(requestedCode)
      : (prev.versionCode || 1) + 1;
  const mandatory =
    typeof req.body?.mandatory === 'boolean' ? req.body.mandatory : Boolean(prev.mandatory);
  const releaseNotes =
    typeof req.body?.releaseNotes === 'string' ? req.body.releaseNotes.trim().slice(0, 500) : '';
  const appUrl =
    isValidHttpsUrl(req.body?.appUrl)
      ? req.body.appUrl.trim()
      : 'https://mehfil-life.ai.studio';

  try {
    const scriptPath = path.resolve('scripts', 'build_apk.py');
    const { stdout } = await execFileAsync(
      'python3',
      [
        scriptPath,
        '--version',
        version,
        '--version-code',
        String(versionCode),
        '--app-url',
        appUrl,
      ],
      { cwd: process.cwd(), timeout: 30000 }
    );
    const buildResult = JSON.parse(stdout.trim());
    const nextMeta: ApkMetaRecord = {
      version,
      versionCode,
      mandatory,
      releaseNotes,
      sha256: typeof buildResult.sha256 === 'string' ? buildResult.sha256 : undefined,
      fileName: 'Mehfil-Life.apk',
      updatedAt: Date.now(),
    };
    writeApkMeta(nextMeta);
    void syncAppVersionToFirestore(nextMeta);
    broadcastAppVersionUpdate();
    return res.json({ ok: true, build: buildResult, status: getApkStatus() });
  } catch (err) {
    console.error('[APK Build] Failed:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to build & sign APK update.',
    });
  }
});

app.post('/api/owner/apk-version-settings', async (req, res) => {
  const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Only the verified Owner can update app version rules.' });
  }
  const prev = readApkMeta();
  const version = sanitizeVersionString(req.body?.version, prev.version || '1.0');
  const rawCode = Number(req.body?.versionCode);
  const versionCode =
    Number.isFinite(rawCode) && rawCode >= 1 ? Math.floor(rawCode) : prev.versionCode || 1;
  const mandatory =
    typeof req.body?.mandatory === 'boolean' ? req.body.mandatory : Boolean(prev.mandatory);
  const releaseNotes =
    typeof req.body?.releaseNotes === 'string'
      ? req.body.releaseNotes.trim().slice(0, 500)
      : prev.releaseNotes || '';

  const nextMeta: ApkMetaRecord = {
    ...prev,
    version,
    versionCode,
    mandatory,
    releaseNotes,
    updatedAt: Date.now(),
  };
  writeApkMeta(nextMeta);
  void syncAppVersionToFirestore(nextMeta);
  broadcastAppVersionUpdate();
  return res.json({ ok: true, status: getApkStatus() });
});

app.post('/api/owner/apk-url', async (req, res) => {
  const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Only the verified Owner can update the APK download URL.' });
  }
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const prev = readApkMeta();
  const version = sanitizeVersionString(req.body?.version, prev.version || '1.0');
  const rawCode = Number(req.body?.versionCode);
  const versionCode =
    Number.isFinite(rawCode) && rawCode >= 1 ? Math.floor(rawCode) : prev.versionCode || 1;
  const mandatory =
    typeof req.body?.mandatory === 'boolean' ? req.body.mandatory : Boolean(prev.mandatory);
  const releaseNotes =
    typeof req.body?.releaseNotes === 'string'
      ? req.body.releaseNotes.trim().slice(0, 500)
      : prev.releaseNotes || '';

  if (rawUrl && !isValidHttpsUrl(rawUrl)) {
    return res.status(400).json({ error: 'Please provide a valid HTTPS URL to your signed .apk file.' });
  }

  const nextMeta: ApkMetaRecord = {
    ...prev,
    externalUrl: rawUrl || undefined,
    version,
    versionCode,
    mandatory,
    releaseNotes,
    updatedAt: Date.now(),
  };
  writeApkMeta(nextMeta);
  void syncAppVersionToFirestore(nextMeta);
  broadcastAppVersionUpdate();
  return res.json({ ok: true, status: getApkStatus() });
});

app.delete('/api/owner/apk', async (req, res) => {
  const isOwner = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Only the verified Owner can remove the hosted APK.' });
  }
  if (fs.existsSync(APK_FILE_PATH)) {
    fs.unlinkSync(APK_FILE_PATH);
  }
  writeApkMeta({});
  void syncAppVersionToFirestore({});
  broadcastAppVersionUpdate();
  return res.json({ ok: true, status: getApkStatus() });
});

app.get('/api/wallet/transfers', (_, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, ...readTransfersLedger() });
});

app.post('/api/wallet/transfer', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const kind = req.body?.kind === 'admin-seller-topup' ? 'admin-seller-topup' : 'seller-to-user';
  const txId = sanitizeTxId(req.body?.txId, kind === 'admin-seller-topup' ? 'adm-topup' : 'sell');
  const ledger = readTransfersLedger();

  try {
    if (kind === 'admin-seller-topup') {
      if (!caller.isOwner) {
        return res.status(403).json({ ok: false, error: 'Only Owner can credit seller coin stock.' });
      }
      const sellerId = sanitizeIdentifier(req.body?.sellerId, 'seller');
      const sellerName = sanitizeDisplayName(req.body?.sellerName || `Seller ${sellerId}`);
      const pkrAmount = Math.max(1, Number(req.body?.pkrAmount) || 0);
      const defaultCoins = Math.round((pkrAmount * 600000) / 280);
      const requestedCoins = Math.round(Number(req.body?.coinsGranted) || 0);
      const coinsGranted =
        Number.isFinite(requestedCoins) && requestedCoins > 0 ? requestedCoins : defaultCoins;
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';

      const targetUid = await resolveUserUidByIdOrMehfil(adminDb, req.body?.sellerUid, sellerId);
      if (!targetUid) {
        return res.status(404).json({ ok: false, error: `Seller account ${sellerId} not found in database.` });
      }

      const ledgerRef = adminDb.collection('walletLedger').doc(txId);
      await adminDb.runTransaction(async (tx) => {
        const existingTx = await tx.get(ledgerRef);
        if (existingTx.exists) return;
        const privRef = adminDb.collection('users').doc(targetUid).collection('private').doc('account');
        const privSnap = await tx.get(privRef);
        const curCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
        const nextCoins = curCoins + coinsGranted;
        if (privSnap.exists) {
          tx.update(privRef, { coins: nextCoins, updatedAt: FieldValue.serverTimestamp() });
        } else {
          tx.set(privRef, {
            uid: targetUid,
            coins: nextCoins,
            diamonds: 0,
            earnedCashPkr: 0,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        tx.update(adminDb.collection('users').doc(targetUid), {
          isOfficialReseller: true,
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(ledgerRef, {
          txId,
          kind: 'admin-seller-topup',
          actorUid: caller.uid,
          targetUid,
          coins: coinsGranted,
          pkrAmount,
          createdAt: FieldValue.serverTimestamp(),
        });
      });

      const record = {
        id: txId,
        sellerId,
        sellerName,
        pkrAmount,
        coinsGranted,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        note: note || `Admin credited Rs. ${pkrAmount.toLocaleString()} -> ${coinsGranted.toLocaleString()} Coins`,
      };
      ledger.adminSellerTopups.unshift(record);
      ledger.adminSellerTopups = ledger.adminSellerTopups.slice(0, 150);
      writeTransfersLedger(ledger);
      broadcastGlobalEvent({
        type: 'wallet:credit',
        targetUserId: sellerId,
        coins: coinsGranted,
        pkrAmount,
        kind: 'admin-seller-topup',
        serverPersisted: true,
        record,
      });
      return res.json({ ok: true, record, ...ledger });
    }

    const sellerId = sanitizeIdentifier(req.body?.sellerId, 'seller');
    const sellerName = sanitizeDisplayName(req.body?.sellerName || 'Official Seller');
    const buyerId = sanitizeIdentifier(req.body?.buyerId, 'buyer');
    const buyerName = sanitizeDisplayName(req.body?.buyerName || `User ${buyerId}`);
    const pkrAmount = Math.max(1, Number(req.body?.pkrAmount) || 0);
    const coins = Math.max(1, Math.floor(Number(req.body?.coins) || 0));
    if (!Number.isFinite(coins) || coins <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid coin transfer amount.' });
    }
    const paymentMethod: 'Bank Transfer' | 'Cash / Offline' =
      req.body?.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'Cash / Offline';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';

    const buyerUid = await resolveUserUidByIdOrMehfil(adminDb, req.body?.buyerUid, buyerId);
    if (!buyerUid) {
      return res.status(404).json({ ok: false, error: `Buyer account ${buyerId} not found in database.` });
    }

    const ledgerRef = adminDb.collection('walletLedger').doc(txId);
    let senderNewCoins: number | null = null;
    await adminDb.runTransaction(async (tx) => {
      const existingTx = await tx.get(ledgerRef);
      if (existingTx.exists) {
        senderNewCoins = typeof existingTx.data()?.senderCoinsAfter === 'number'
          ? existingTx.data()?.senderCoinsAfter
          : null;
        return;
      }

      const senderPubRef = adminDb.collection('users').doc(caller.uid);
      const senderPubSnap = await tx.get(senderPubRef);
      const isReseller = Boolean(senderPubSnap.data()?.isOfficialReseller);
      if (!caller.isOwner && !isReseller) {
        throw new HttpWalletError(403, 'Only Owner or Official Resellers can send coins.');
      }

      const senderPrivRef = senderPubRef.collection('private').doc('account');
      const senderPrivSnap = await tx.get(senderPrivRef);
      if (!caller.isOwner) {
        const senderBal = Math.max(0, Math.floor(Number(senderPrivSnap.data()?.coins || 0)));
        if (senderBal < coins) {
          throw new HttpWalletError(400, `Insufficient stock (${senderBal.toLocaleString()} Coins available).`);
        }
        senderNewCoins = senderBal - coins;
        tx.update(senderPrivRef, { coins: senderNewCoins, updatedAt: FieldValue.serverTimestamp() });
      }

      const buyerPrivRef = adminDb.collection('users').doc(buyerUid).collection('private').doc('account');
      const buyerPrivSnap = await tx.get(buyerPrivRef);
      const buyerBal = Math.max(0, Math.floor(Number(buyerPrivSnap.data()?.coins || 0)));
      const buyerNewCoins = buyerBal + coins;
      if (buyerPrivSnap.exists) {
        tx.update(buyerPrivRef, { coins: buyerNewCoins, updatedAt: FieldValue.serverTimestamp() });
      } else {
        tx.set(buyerPrivRef, {
          uid: buyerUid,
          coins: buyerNewCoins,
          diamonds: 0,
          earnedCashPkr: 0,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      if (buyerUid === caller.uid && !caller.isOwner && senderNewCoins !== null) {
        senderNewCoins = buyerNewCoins;
      }

      tx.set(ledgerRef, {
        txId,
        kind: 'seller-to-user',
        actorUid: caller.uid,
        targetUid: buyerUid,
        coins,
        pkrAmount,
        ...(senderNewCoins !== null ? { senderCoinsAfter: senderNewCoins } : {}),
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    const record = {
      id: txId,
      sellerId,
      sellerName,
      buyerId,
      buyerName,
      coins,
      pkrAmount,
      paymentMethod,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      status: 'Completed' as const,
      note: note || `${sellerName} sent ${coins.toLocaleString()} Coins`,
    };
    ledger.sellerTransfers.unshift(record);
    ledger.sellerTransfers = ledger.sellerTransfers.slice(0, 200);
    writeTransfersLedger(ledger);
    broadcastGlobalEvent({
      type: 'wallet:credit',
      targetUserId: buyerId,
      coins,
      pkrAmount,
      kind: 'seller-to-user',
      serverPersisted: true,
      record,
    });
    return res.json({ ok: true, senderCoins: senderNewCoins, record, ...ledger });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/wallet/transfer');
  }
});

// ==================== SERVER-AUTHORITATIVE ATOMIC WALLET SPEND (GIFTS / SEATS / STORE / SELL) ====================
app.post('/api/wallet/spend', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const kind = req.body?.kind === 'store' ? 'store' : req.body?.kind === 'sell' ? 'sell' : 'gift';
  const txId = sanitizeTxId(req.body?.txId, kind);
  const requestedAmount = Math.floor(Number(req.body?.amount) || 0);
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    return res.status(400).json({ ok: false, error: 'Amount must be greater than 0.' });
  }

  try {
    // Pre-resolve recipient UIDs for gifts outside transaction (so queries aren't locked awkwardly)
    const rawTargets = Array.isArray(req.body?.targets) ? req.body.targets.slice(0, 12) : [];
    const resolvedTargets: Array<{
      uid: string | null;
      name: string;
      perTargetCoins: number;
    }> = [];

    if (kind === 'gift') {
      if (rawTargets.length === 0) {
        return res.status(400).json({ ok: false, error: 'No gift recipient specified.' });
      }
      let targetSum = 0;
      for (const t of rawTargets) {
        const perCoins = Math.floor(Number(t?.perTargetCoins) || 0);
        if (!Number.isFinite(perCoins) || perCoins <= 0) continue;
        targetSum += perCoins;
        const name = sanitizeDisplayName(t?.name || 'Host');
        const resolvedUid = await resolveUserUidByIdOrMehfil(adminDb, t?.uid, t?.mehfilId);
        resolvedTargets.push({ uid: resolvedUid, name, perTargetCoins: perCoins });
      }
      if (resolvedTargets.length === 0 || targetSum <= 0) {
        return res.status(400).json({ ok: false, error: 'Invalid gift amount.' });
      }
      if (targetSum !== requestedAmount) {
        return res.status(400).json({ ok: false, error: 'Gift amount mismatch.' });
      }
    }

    const ledgerRef = adminDb.collection('walletLedger').doc(txId);
    const senderPubRef = adminDb.collection('users').doc(caller.uid);
    const senderPrivRef = senderPubRef.collection('private').doc('account');
    const giftName = sanitizeDisplayName(req.body?.giftName || 'Gift');
    const quantity = Math.max(1, Math.min(999, Math.floor(Number(req.body?.quantity) || 1)));
    const roomId = sanitizeIdentifier(req.body?.roomId || '', 'room').slice(0, 64);
    const roomName = typeof req.body?.roomName === 'string' ? req.body.roomName.trim().slice(0, 64) : 'Live Room';
    const isRocket = Boolean(req.body?.isRocket);
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim().slice(0, 80) : '';

    const result = await adminDb.runTransaction(async (tx) => {
      const existingTx = await tx.get(ledgerRef);
      if (existingTx.exists) {
        const d = existingTx.data() || {};
        return {
          duplicate: true,
          coins: Number(d.coinsAfter ?? 0),
          exp: Number(d.expAfter ?? 0),
          level: Number(d.levelAfter ?? 1),
          nextLevelExp: Number(d.nextLevelExpAfter ?? 1000000),
          giftLogIds: Array.isArray(d.giftLogIds) ? d.giftLogIds : [],
        };
      }

      const senderPubSnap = await tx.get(senderPubRef);
      const senderPrivSnap = await tx.get(senderPrivRef);
      if (!senderPrivSnap.exists) {
        throw new HttpWalletError(400, 'Wallet not initialized yet. Please wait a second and try again.');
      }

      const currentCoins = Math.max(0, Math.floor(Number(senderPrivSnap.data()?.coins || 0)));
      if (currentCoins < requestedAmount) {
        throw new HttpWalletError(
          400,
          `Coins kam hain! Need ${requestedAmount.toLocaleString()} Coins (Balance: ${currentCoins.toLocaleString()}).`,
          'INSUFFICIENT_COINS'
        );
      }

      // Pre-read all unique recipient private docs before any writes
      const uniqueRecipientUids = Array.from(
        new Set(
          resolvedTargets
            .map((t) => t.uid)
            .filter((u): u is string => Boolean(u && u !== caller.uid))
        )
      );
      const recipientPrivSnaps = new Map<string, FirebaseFirestore.DocumentSnapshot>();
      for (const rUid of uniqueRecipientUids) {
        const rPrivRef = adminDb.collection('users').doc(rUid).collection('private').doc('account');
        recipientPrivSnaps.set(rUid, await tx.get(rPrivRef));
      }

      const newCoins = Math.max(0, currentCoins - requestedAmount);
      const currentExp = Math.max(0, Math.floor(Number(senderPubSnap.data()?.exp || 0)));
      // Strictly 1 coin spent = 1 exp toward level (no inflation for sell/withdraw requests)
      const gainedExp = kind === 'sell' ? 0 : requestedAmount;
      const newExp = currentExp + gainedExp;
      const stats = serverGetLevelProgress(newExp);
      const senderName = sanitizeDisplayName(senderPubSnap.data()?.nickname || req.body?.senderName || 'User');
      const senderMehfilId = String(senderPubSnap.data()?.mehfilId || '');

      tx.update(senderPrivRef, {
        coins: newCoins,
        updatedAt: FieldValue.serverTimestamp(),
      });

      const pubPatch: Record<string, unknown> = {
        exp: newExp,
        level: stats.level,
        nextLevelExp: stats.nextLevelTarget,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (kind === 'store' && itemId) {
        pubPatch.ownedItemIds = FieldValue.arrayUnion(itemId);
      }
      if (senderPubSnap.exists) {
        tx.update(senderPubRef, pubPatch);
      }

      const giftLogIds: string[] = [];
      if (kind === 'gift') {
        // Aggregate diamonds per recipient UID
        const diamondCredits = new Map<string, number>();
        for (let i = 0; i < resolvedTargets.length; i++) {
          const target = resolvedTargets[i];
          if (target.uid && target.uid !== caller.uid) {
            diamondCredits.set(
              target.uid,
              (diamondCredits.get(target.uid) || 0) + target.perTargetCoins
            );
          }
          const giftDocId = `gf-${txId}-${i}`;
          giftLogIds.push(giftDocId);
          tx.set(adminDb.collection('giftLogs').doc(giftDocId), {
            giftId: giftDocId,
            senderUid: caller.uid,
            senderName,
            senderMehfilId: senderMehfilId.slice(0, 16),
            ...(target.uid ? { recipientUid: target.uid } : {}),
            recipientName: target.name,
            giftName,
            coins: target.perTargetCoins,
            quantity,
            roomId,
            roomName,
            isRocket,
            createdAt: FieldValue.serverTimestamp(),
          });
        }

        // Persist each recipient's diamond share atomically in Firestore
        for (const [rUid, addDiamonds] of diamondCredits.entries()) {
          const rPrivRef = adminDb.collection('users').doc(rUid).collection('private').doc('account');
          const rSnap = recipientPrivSnaps.get(rUid);
          const curDiamonds = Math.max(0, Math.floor(Number(rSnap?.data()?.diamonds || 0)));
          if (rSnap?.exists) {
            tx.update(rPrivRef, {
              diamonds: curDiamonds + addDiamonds,
              updatedAt: FieldValue.serverTimestamp(),
            });
          } else {
            tx.set(rPrivRef, {
              uid: rUid,
              coins: 0,
              diamonds: addDiamonds,
              earnedCashPkr: 0,
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
        }
      }

      if (kind === 'sell') {
        const orderId = `sell-${txId}`.slice(0, 96);
        const method = typeof req.body?.method === 'string' ? req.body.method.trim().slice(0, 64) : 'Bank Transfer';
        const accountInfo = typeof req.body?.accountInfo === 'string' ? req.body.accountInfo.trim().slice(0, 120) : '';
        const pkrAmount = Math.max(1, Number(req.body?.pkrAmount) || 0);
        tx.set(adminDb.collection('orders').doc(orderId), {
          orderId,
          uid: caller.uid,
          mehfilId: senderMehfilId || '000000',
          userName: senderName,
          kind: 'withdrawal',
          method: `Sell Coins · ${method}`,
          coins: requestedAmount,
          pkrAmount,
          accountOrTxId: accountInfo,
          status: 'pending',
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      tx.set(ledgerRef, {
        txId,
        kind,
        uid: caller.uid,
        amount: requestedAmount,
        coinsAfter: newCoins,
        expAfter: newExp,
        levelAfter: stats.level,
        nextLevelExpAfter: stats.nextLevelTarget,
        giftLogIds,
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        duplicate: false,
        coins: newCoins,
        exp: newExp,
        level: stats.level,
        nextLevelExp: stats.nextLevelTarget,
        giftLogIds,
      };
    });

    return res.json({ ok: true, ...result });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/wallet/spend');
  }
});

// ==================== SERVER-AUTHORITATIVE DIAMOND EXCHANGE ====================
const SERVER_DIAMOND_EXCHANGE_BASE_DIAMONDS = 1_000_000;
const SERVER_DIAMOND_EXCHANGE_BASE_COINS = 330_000;
const SERVER_DIAMOND_EXCHANGE_NUMERATOR = 33n;
const SERVER_DIAMOND_EXCHANGE_DENOMINATOR = 100n;
const SERVER_DIAMOND_EXCHANGE_MIN = 4; // floor(4 * 33 / 100) = 1 Coin

function serverCalculateCoinsFromDiamonds(diamonds: number): number {
  const safe = Math.floor(Number(diamonds) || 0);
  if (!Number.isFinite(safe) || safe <= 0) return 0;
  const gained =
    (BigInt(safe) * SERVER_DIAMOND_EXCHANGE_NUMERATOR) /
    SERVER_DIAMOND_EXCHANGE_DENOMINATOR;
  if (gained > BigInt(Number.MAX_SAFE_INTEGER)) {
    return Number.MAX_SAFE_INTEGER;
  }
  return Number(gained);
}

app.get('/api/wallet/diamond-rate', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.json({
    ok: true,
    baseDiamonds: SERVER_DIAMOND_EXCHANGE_BASE_DIAMONDS,
    baseCoins: SERVER_DIAMOND_EXCHANGE_BASE_COINS,
    numerator: Number(SERVER_DIAMOND_EXCHANGE_NUMERATOR),
    denominator: Number(SERVER_DIAMOND_EXCHANGE_DENOMINATOR),
    minDiamonds: SERVER_DIAMOND_EXCHANGE_MIN,
  });
});

app.get('/api/wallet/exchange-history', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  try {
    const snap = await adminDb
      .collection('walletLedger')
      .where('uid', '==', caller.uid)
      .limit(150)
      .get();

    const items = snap.docs
      .map((docSnap) => {
        const d = docSnap.data() || {};
        if (d.kind !== 'exchange-diamonds') return null;
        const createdAtMs =
          typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
            ? d.createdAtMs
            : typeof d.createdAt?.toMillis === 'function'
              ? d.createdAt.toMillis()
              : 0;
        const diamondsSpent = Math.max(0, Math.floor(Number(d.diamondsSpent || 0)));
        const gainedCoins = Math.max(
          0,
          Math.floor(Number(d.gainedCoins ?? serverCalculateCoinsFromDiamonds(diamondsSpent)))
        );
        return {
          id: String(d.txId || docSnap.id),
          txId: String(d.txId || docSnap.id),
          diamondsSpent,
          gainedCoins,
          diamondsBefore: Math.max(0, Math.floor(Number(d.diamondsBefore ?? 0))),
          diamondsAfter: Math.max(0, Math.floor(Number(d.diamondsAfter ?? 0))),
          coinsBefore: Math.max(0, Math.floor(Number(d.coinsBefore ?? 0))),
          coinsAfter: Math.max(0, Math.floor(Number(d.coinsAfter ?? 0))),
          rateLabel: '1,000,000 Diamonds = 330,000 Coins',
          createdAtMs,
          status: 'Completed' as const,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 50);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.json({ ok: true, items });
  } catch (err) {
    return sendAdminWalletError(res, err, 'GET /api/wallet/exchange-history');
  }
});

app.post('/api/wallet/exchange-diamonds', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const rawDiamonds = Number(req.body?.diamonds);
  const cleanDiamonds = Math.floor(rawDiamonds);
  if (
    !Number.isFinite(rawDiamonds) ||
    !Number.isSafeInteger(cleanDiamonds) ||
    cleanDiamonds < SERVER_DIAMOND_EXCHANGE_MIN
  ) {
    return res.status(400).json({
      ok: false,
      errorCode: 'MIN_DIAMONDS_REQUIRED',
      error: `Minimum ${SERVER_DIAMOND_EXCHANGE_MIN} Diamonds required (1,000,000 Diamonds = 330,000 Coins).`,
    });
  }

  // Strictly computed on server; client cannot supply rate or coin amount
  const gainedCoins = serverCalculateCoinsFromDiamonds(cleanDiamonds);
  if (gainedCoins <= 0) {
    return res.status(400).json({
      ok: false,
      errorCode: 'MIN_DIAMONDS_REQUIRED',
      error: `Minimum ${SERVER_DIAMOND_EXCHANGE_MIN} Diamonds required (= 1 Coin).`,
    });
  }

  const txId = sanitizeTxId(req.body?.txId, 'exd');

  try {
    const ledgerRef = adminDb.collection('walletLedger').doc(txId);
    const privRef = adminDb.collection('users').doc(caller.uid).collection('private').doc('account');
    const result = await adminDb.runTransaction(async (tx) => {
      const existingTx = await tx.get(ledgerRef);
      if (existingTx.exists) {
        const d = existingTx.data() || {};
        if (String(d.uid || '') !== caller.uid) {
          throw new HttpWalletError(403, 'Invalid transaction identifier.', 'FORBIDDEN');
        }
        const txCreatedMs =
          typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
            ? d.createdAtMs
            : Date.now();
        return {
          duplicate: true,
          coins: Number(d.coinsAfter ?? 0),
          diamonds: Number(d.diamondsAfter ?? 0),
          diamondsSpent: Number(d.diamondsSpent ?? cleanDiamonds),
          gainedCoins: Number(d.gainedCoins ?? gainedCoins),
          entry: {
            id: txId,
            txId,
            diamondsSpent: Number(d.diamondsSpent ?? cleanDiamonds),
            gainedCoins: Number(d.gainedCoins ?? gainedCoins),
            diamondsBefore: Number(d.diamondsBefore ?? 0),
            diamondsAfter: Number(d.diamondsAfter ?? 0),
            coinsBefore: Number(d.coinsBefore ?? 0),
            coinsAfter: Number(d.coinsAfter ?? 0),
            rateLabel: '1,000,000 Diamonds = 330,000 Coins',
            createdAtMs: txCreatedMs,
            status: 'Completed' as const,
          },
        };
      }

      const privSnap = await tx.get(privRef);
      if (!privSnap.exists) {
        throw new HttpWalletError(
          400,
          'Diamond kam hain! Balance: 0 Diamonds.',
          'INSUFFICIENT_DIAMONDS'
        );
      }

      const curDiamonds = Math.max(0, Math.floor(Number(privSnap.data()?.diamonds || 0)));
      const curCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
      if (curDiamonds < cleanDiamonds) {
        throw new HttpWalletError(
          400,
          `Diamond kam hain! Need ${cleanDiamonds.toLocaleString()} Diamonds (Balance: ${curDiamonds.toLocaleString()}).`,
          'INSUFFICIENT_DIAMONDS'
        );
      }

      const nextDiamonds = curDiamonds - cleanDiamonds;
      const nextCoins = curCoins + gainedCoins;
      if (!Number.isSafeInteger(nextCoins)) {
        throw new HttpWalletError(400, 'Resulting coin balance exceeds safe limit.');
      }

      const nowMs = Date.now();
      tx.update(privRef, {
        diamonds: nextDiamonds,
        coins: nextCoins,
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(ledgerRef, {
        txId,
        kind: 'exchange-diamonds',
        uid: caller.uid,
        diamondsSpent: cleanDiamonds,
        gainedCoins,
        diamondsBefore: curDiamonds,
        diamondsAfter: nextDiamonds,
        coinsBefore: curCoins,
        coinsAfter: nextCoins,
        rateBaseDiamonds: SERVER_DIAMOND_EXCHANGE_BASE_DIAMONDS,
        rateBaseCoins: SERVER_DIAMOND_EXCHANGE_BASE_COINS,
        createdAtMs: nowMs,
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        duplicate: false,
        coins: nextCoins,
        diamonds: nextDiamonds,
        diamondsSpent: cleanDiamonds,
        gainedCoins,
        entry: {
          id: txId,
          txId,
          diamondsSpent: cleanDiamonds,
          gainedCoins,
          diamondsBefore: curDiamonds,
          diamondsAfter: nextDiamonds,
          coinsBefore: curCoins,
          coinsAfter: nextCoins,
          rateLabel: '1,000,000 Diamonds = 330,000 Coins',
          createdAtMs: nowMs,
          status: 'Completed' as const,
        },
      };
    });

    return res.json({ ok: true, ...result });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/wallet/exchange-diamonds');
  }
});

// ==================== SERVER-AUTHORITATIVE DAILY REWARD ====================
app.post('/api/wallet/daily-reward', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  try {
    const pubRef = adminDb.collection('users').doc(caller.uid);
    const privRef = pubRef.collection('private').doc('account');
    const result = await adminDb.runTransaction(async (tx) => {
      const pubSnap = await tx.get(pubRef);
      const privSnap = await tx.get(privRef);
      const lastDate = String(privSnap.data()?.lastDailyClaimDate || '');
      const signedToday = Boolean(privSnap.data()?.signedToday);
      if (signedToday && lastDate === todayKey) {
        throw new HttpWalletError(400, 'You have already signed in today.');
      }
      const prevDay = Math.max(0, Math.floor(Number(privSnap.data()?.dailyCheckInDay || 0)));
      const missedDay = Boolean(lastDate && lastDate !== todayKey && lastDate !== yesterdayKey);
      const nextDay = missedDay || prevDay >= 7 ? 1 : prevDay + 1;
      const baseCoins = SERVER_DAILY_REWARDS[nextDay] || 10;
      const level = Math.max(1, Math.floor(Number(pubSnap.data()?.level || 1)));
      const bonusMult = level >= 100 ? 2 : level >= 50 ? 1.5 : level >= 20 ? 1.25 : 1;
      const scaledCoins = Math.round(baseCoins * bonusMult);

      const curCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
      const nextCoins = curCoins + scaledCoins;
      const curExp = Math.max(0, Math.floor(Number(pubSnap.data()?.exp || 0)));
      const nextExp = curExp + 25;
      const stats = serverGetLevelProgress(nextExp);

      if (privSnap.exists) {
        tx.update(privRef, {
          coins: nextCoins,
          dailyCheckInDay: nextDay,
          signedToday: true,
          lastDailyClaimDate: todayKey,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else {
        tx.set(privRef, {
          uid: caller.uid,
          coins: nextCoins,
          diamonds: 0,
          earnedCashPkr: 0,
          dailyCheckInDay: nextDay,
          signedToday: true,
          lastDailyClaimDate: todayKey,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      if (pubSnap.exists) {
        tx.update(pubRef, {
          exp: nextExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return {
        coins: nextCoins,
        gainedCoins: scaledCoins,
        dailyCheckInDay: nextDay,
        lastDailyClaimDate: todayKey,
        missedDay,
        exp: nextExp,
        level: stats.level,
        nextLevelExp: stats.nextLevelTarget,
      };
    });
    return res.json({ ok: true, ...result });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/wallet/daily-reward');
  }
});

// Health & gateway capability check
app.post('/api/social/sync-follow-counts', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Backend unavailable.' });
  }

  const rawTargetUid = typeof req.body?.targetUid === 'string' ? req.body.targetUid.trim() : '';
  const uidsToSync = new Set<string>([caller.uid]);
  if (rawTargetUid && /^[a-zA-Z0-9_-]{4,128}$/.test(rawTargetUid)) {
    uidsToSync.add(rawTargetUid);
  }

  try {
    const countsByUid: Record<string, { followers: number; following: number }> = {};
    for (const target of uidsToSync) {
      const [fersSnap, fingSnap, pubSnap] = await Promise.all([
        adminDb.collection('follows').where('targetUid', '==', target).get(),
        adminDb.collection('follows').where('followerUid', '==', target).get(),
        adminDb.collection('users').doc(target).get(),
      ]);
      const followers = fersSnap.size;
      const following = fingSnap.size;
      countsByUid[target] = { followers, following };
      if (pubSnap.exists) {
        await adminDb.collection('users').doc(target).update({
          followers,
          following,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
    return res.json({ ok: true, counts: countsByUid });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/social/sync-follow-counts');
  }
});

app.get('/api/health', (_, res) => {
  res.json({
    ok: true,
    gateways: {
      livekit: Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET),
      stripe: Boolean(STRIPE_SECRET_KEY),
    },
  });
});

// ==================== SERVER-AUTHORITATIVE HOST 3-HOUR HEARTBEAT ====================
app.post('/api/economy/host-heartbeat', (req, res) => {
  const uid = sanitizeIdentifier(req.body?.uid, 'host');
  const roomId = sanitizeIdentifier(req.body?.roomId, 'room');
  const key = `${uid}:${roomId}`;
  const now = Date.now();
  const prev = hostSessionStore.get(key);

  let deltaSec = 0;
  if (prev) {
    const rawElapsed = Math.floor((now - prev.lastTickMs) / 1000);
    // Reject absurd client clock jumps; cap single heartbeat at 25 seconds
    deltaSec = Math.max(0, Math.min(25, rawElapsed));
  } else {
    deltaSec = 1;
  }

  const currentSeconds = (prev?.accumulatedSeconds || 0) + deltaSec;
  let newCycles = 0;
  let remainderSeconds = currentSeconds;
  while (remainderSeconds >= HOST_CYCLE_SECONDS) {
    remainderSeconds -= HOST_CYCLE_SECONDS;
    newCycles += 1;
  }

  const nextState: HostSessionState = {
    lastTickMs: now,
    accumulatedSeconds: remainderSeconds,
    completedCycles: (prev?.completedCycles || 0) + newCycles,
  };
  hostSessionStore.set(key, nextState);

  return res.json({
    ok: true,
    deltaSec,
    accumulatedSeconds: remainderSeconds,
    newCycles,
    earnedPkr: newCycles * USD_TO_PKR,
    totalServerCycles: nextState.completedCycles,
  });
});

// ==================== SERVER-AUTHORITATIVE GAMES ENGINE ====================
app.get('/api/games/leaderboard', (_, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, topWinners: getTop3GameWinners() });
});

const GREEDY_BABY_ITEMS = [
  { id: 'apple', name: 'Apple', icon: '🍎', group: 'fruit', multiplier: 5, weight: 2125 },
  { id: 'lemon', name: 'Lemon', icon: '🍋', group: 'fruit', multiplier: 5, weight: 2125 },
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', group: 'fruit', multiplier: 5, weight: 2125 },
  { id: 'mango', name: 'Mango', icon: '🥭', group: 'fruit', multiplier: 5, weight: 2125 },
  { id: 'fish', name: 'Fish', icon: '🐟', group: 'savory', multiplier: 10, weight: 750 },
  { id: 'burger', name: 'Burger', icon: '🍔', group: 'savory', multiplier: 15, weight: 400 },
  { id: 'pizza', name: 'Pizza', icon: '🍕', group: 'savory', multiplier: 25, weight: 230 },
  { id: 'chicken', name: 'Chicken', icon: '🍗', group: 'savory', multiplier: 45, weight: 120 },
] as const;

type GreedyBabyNextMode = 'random' | 'fruit' | 'savory' | 'item';
interface GreedyBabyConfig {
  enabled: boolean;
  betSeconds: number;
  nextMode: GreedyBabyNextMode;
  nextItemId: string;
  updatedAt: number;
}

const GREEDY_BABY_CONFIG_PATH = path.join(UPLOADS_STATE_DIR, 'greedy-baby-config.json');

const DEFAULT_GREEDY_CONFIG: GreedyBabyConfig = {
  enabled: true,
  betSeconds: 30,
  nextMode: 'random',
  nextItemId: 'apple',
  updatedAt: Date.now(),
};

function readGreedyBabyConfig(): GreedyBabyConfig {
  try {
    if (fs.existsSync(GREEDY_BABY_CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(GREEDY_BABY_CONFIG_PATH, 'utf8'));
      const validIds = new Set<string>(GREEDY_BABY_ITEMS.map((i) => i.id));
      const mode: GreedyBabyNextMode =
        parsed?.nextMode === 'fruit' || parsed?.nextMode === 'savory' || parsed?.nextMode === 'item'
          ? parsed.nextMode
          : 'random';
      const betSeconds = Math.max(10, Math.min(60, Math.floor(Number(parsed?.betSeconds) || 30)));
      const nextItemId = typeof parsed?.nextItemId === 'string' && validIds.has(parsed.nextItemId)
        ? parsed.nextItemId
        : 'apple';
      return {
        enabled: parsed?.enabled !== false,
        betSeconds,
        nextMode: mode,
        nextItemId,
        updatedAt: Number(parsed?.updatedAt) || Date.now(),
      };
    }
  } catch {
    // Fallback to safe defaults
  }
  return { ...DEFAULT_GREEDY_CONFIG };
}

function writeGreedyBabyConfig(next: GreedyBabyConfig): void {
  try {
    fs.writeFileSync(GREEDY_BABY_CONFIG_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Ignore transient FS errors
  }
}

const GREEDY_GLOBAL_STATE_PATH = path.join(UPLOADS_STATE_DIR, 'greedy-global-state.json');
const GREEDY_SPIN_DURATION_MS = 3800;
const GREEDY_RESULT_DURATION_MS = 2500;

type GreedyGlobalPhase = 'betting' | 'spinning' | 'result';

interface GreedyWinnerSummary {
  id: string;
  name: string;
  icon: string;
  multiplier: number;
}

interface GreedyLiveBetEvent {
  id: string;
  uid: string;
  mehfilId: string;
  nickname: string;
  avatarUrl: string;
  foodId: string;
  amount: number;
  createdAt: number;
}

interface GlobalGreedyPersistedMeta {
  roundNumber: number;
  recentResults: string[];
}

function readPersistedGreedyMeta(): GlobalGreedyPersistedMeta {
  const fallbackResults = [
    'apple',
    'mango',
    'strawberry',
    'lemon',
    'apple',
    'burger',
    'mango',
    'lemon',
    'fish',
    'lemon',
  ];
  try {
    if (fs.existsSync(GREEDY_GLOBAL_STATE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(GREEDY_GLOBAL_STATE_PATH, 'utf8'));
      const validIds = new Set<string>(GREEDY_BABY_ITEMS.map((i) => i.id));
      const roundNumber = Math.max(1, Math.floor(Number(parsed?.roundNumber) || 1));
      const recentResults = Array.isArray(parsed?.recentResults)
        ? parsed.recentResults.filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id)).slice(0, 12)
        : fallbackResults;
      return {
        roundNumber,
        recentResults: recentResults.length > 0 ? recentResults : fallbackResults,
      };
    }
  } catch {
    // ignore read failure
  }
  return { roundNumber: 1, recentResults: fallbackResults };
}

function writePersistedGreedyMeta(meta: GlobalGreedyPersistedMeta): void {
  try {
    fs.writeFileSync(GREEDY_GLOBAL_STATE_PATH, JSON.stringify(meta, null, 2), 'utf8');
  } catch {
    // ignore write failure
  }
}

interface GlobalGreedyState {
  roundNumber: number;
  roundId: string;
  phase: GreedyGlobalPhase;
  betSeconds: number;
  roundStartedAt: number;
  betEndAt: number;
  spinEndAt: number;
  resultEndAt: number;
  winner: GreedyWinnerSummary | null;
  foodTotals: Record<string, number>;
  liveBets: GreedyLiveBetEvent[];
  recentResults: string[];
  hasAnyBets: boolean;
}

const initialPersistedGreedy = readPersistedGreedyMeta();
const initialGreedyCfg = readGreedyBabyConfig();
const initialNow = Date.now();
const initialBetMs = Math.max(10, Math.min(60, initialGreedyCfg.betSeconds || 30)) * 1000;

const globalGreedyState: GlobalGreedyState = {
  roundNumber: initialPersistedGreedy.roundNumber,
  roundId: `gb-r-${initialPersistedGreedy.roundNumber}`,
  phase: 'betting',
  betSeconds: Math.max(10, Math.min(60, initialGreedyCfg.betSeconds || 30)),
  roundStartedAt: initialNow,
  betEndAt: initialNow + initialBetMs,
  spinEndAt: initialNow + initialBetMs + GREEDY_SPIN_DURATION_MS,
  resultEndAt: initialNow + initialBetMs + GREEDY_SPIN_DURATION_MS + GREEDY_RESULT_DURATION_MS,
  winner: null,
  foodTotals: {},
  liveBets: [],
  recentResults: initialPersistedGreedy.recentResults,
  hasAnyBets: false,
};

let internalGreedyWinner: GreedyWinnerSummary | null = null;
const settledGlobalRoundsSet = new Set<number>();
const settlingGlobalRoundsSet = new Set<number>();

function getPublicGreedySnapshot() {
  const cfg = readGreedyBabyConfig();
  return {
    serverNow: Date.now(),
    enabled: cfg.enabled,
    configuredBetSeconds: cfg.betSeconds,
    roundNumber: globalGreedyState.roundNumber,
    roundId: globalGreedyState.roundId,
    phase: globalGreedyState.phase,
    betSeconds: globalGreedyState.betSeconds,
    roundStartedAt: globalGreedyState.roundStartedAt,
    betEndAt: globalGreedyState.betEndAt,
    spinEndAt: globalGreedyState.spinEndAt,
    resultEndAt: globalGreedyState.resultEndAt,
    winner: globalGreedyState.phase === 'result' ? globalGreedyState.winner : null,
    foodTotals: { ...globalGreedyState.foodTotals },
    liveBets: globalGreedyState.liveBets.slice(0, 40),
    recentResults: globalGreedyState.recentResults.slice(0, 12),
  };
}

function broadcastGreedyState() {
  broadcastGlobalEvent({
    type: 'greedy:state',
    ...getPublicGreedySnapshot(),
  });
}

async function settleTicketAtomic(
  adminDb: Firestore,
  ticketId: string,
  winner: GreedyWinnerSummary,
  roundNumber: number
) {
  const ticketRef = adminDb.collection('greedyRoundTickets').doc(ticketId);
  let uidForLookup = '';
  const txResult = await adminDb.runTransaction(async (tx) => {
    const ticketSnap = await tx.get(ticketRef);
    if (!ticketSnap.exists) return null;
    const td = ticketSnap.data() || {};
    uidForLookup = String(td.uid || '');
    if (td.settled === true) {
      return {
        alreadySettled: true,
        uid: uidForLookup,
        mehfilId: String(td.mehfilId || uidForLookup),
        nickname: String(td.nickname || 'Player'),
        avatarUrl: String(td.avatarUrl || ''),
        bet: Math.max(0, Math.floor(Number(td.totalStaked || 0))),
        payout: Math.max(0, Math.floor(Number(td.payout || 0))),
        net: Math.floor(Number(td.net || 0)),
        coins: null as number | null,
        winner: (td.winner as GreedyWinnerSummary) || winner,
      };
    }

    const betsMap = (td.betsMap && typeof td.betsMap === 'object' ? td.betsMap : {}) as Record<string, number>;
    const sumBets = Object.values(betsMap).reduce((s, v) => s + Math.max(0, Math.floor(Number(v) || 0)), 0);
    const winningStake = Math.max(0, Math.floor(Number(betsMap[winner.id] || 0)));
    const payout = Math.round(winningStake * winner.multiplier);
    const net = payout - sumBets;

    const privRef = adminDb.collection('users').doc(uidForLookup).collection('private').doc('account');
    const privSnap = await tx.get(privRef);
    const currentCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
    const newCoins = Math.max(0, currentCoins + payout);

    if (payout > 0 && privSnap.exists) {
      tx.update(privRef, {
        coins: newCoins,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    tx.update(ticketRef, {
      settled: true,
      winner,
      winnerId: winner.id,
      payout,
      net,
      settledAt: FieldValue.serverTimestamp(),
    });

    return {
      alreadySettled: false,
      uid: uidForLookup,
      mehfilId: String(td.mehfilId || uidForLookup),
      nickname: String(td.nickname || 'Player'),
      avatarUrl: String(td.avatarUrl || ''),
      bet: sumBets,
      payout,
      net,
      coins: newCoins,
      winner,
    };
  });

  if (!txResult || txResult.alreadySettled) return txResult;

  if (txResult.payout > 0) {
    recordGameWinner({
      userId: txResult.mehfilId || txResult.uid,
      name: txResult.nickname || 'Player',
      avatar: txResult.avatarUrl || '',
      winAmount: txResult.payout,
      game: 'Greedy Baby',
      updatedAt: Date.now(),
    });
  }

  const label =
    txResult.payout > 0
      ? `${winner.icon} ${winner.name} (${winner.multiplier}x)! Won ${txResult.payout.toLocaleString()} Coins`
      : `Result: ${winner.icon} ${winner.name} (${winner.multiplier}x)`;

  broadcastGlobalEvent(
    {
      type: 'greedy:payout',
      roundNumber,
      roundId: `gb-r-${roundNumber}`,
      winner,
      bet: txResult.bet,
      payout: txResult.payout,
      net: txResult.net,
      coins: txResult.coins,
      label,
      isBigWin: txResult.payout >= txResult.bet * 10 || (txResult.payout > 0 && winner.multiplier >= 15),
      topWinners: getTop3GameWinners(),
    },
    txResult.uid
  );

  return txResult;
}

async function settleGlobalGreedyRound(
  roundNumber: number,
  winner: GreedyWinnerSummary,
  foodTotals: Record<string, number>,
  forceCheckFirestore = false
) {
  if (settledGlobalRoundsSet.has(roundNumber) || settlingGlobalRoundsSet.has(roundNumber)) return;
  settlingGlobalRoundsSet.add(roundNumber);

  try {
    const adminDb = getAdminDb();
    if (!adminDb) return;

    if (!forceCheckFirestore) {
      settledGlobalRoundsSet.add(roundNumber);
      return;
    }

    const roundDocRef = adminDb.collection('greedyGlobalRounds').doc(String(roundNumber));
    await roundDocRef.set(
      {
        roundNumber,
        roundId: `gb-r-${roundNumber}`,
        winner,
        foodTotals,
        settledAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const unsettledSnap = await adminDb
      .collection('greedyRoundTickets')
      .where('roundNumber', '==', roundNumber)
      .where('settled', '==', false)
      .limit(200)
      .get();

    let anyWinnerAdded = false;
    for (const docSnap of unsettledSnap.docs) {
      try {
        const res = await settleTicketAtomic(adminDb, docSnap.id, winner, roundNumber);
        if (res && !res.alreadySettled && res.payout > 0) {
          anyWinnerAdded = true;
        }
      } catch (ticketErr) {
        console.error(`[Greedy] settleTicketAtomic failed for ${docSnap.id}:`, ticketErr);
      }
    }

    if (anyWinnerAdded) {
      broadcastGlobalEvent({ type: 'game:leaderboard', topWinners: getTop3GameWinners() });
    }
    settledGlobalRoundsSet.add(roundNumber);
  } catch (err) {
    console.error(`[Greedy] settleGlobalGreedyRound #${roundNumber} failed:`, err);
  } finally {
    settlingGlobalRoundsSet.delete(roundNumber);
  }
}

async function recoverPendingGreedyTickets() {
  const adminDb = getAdminDb();
  if (!adminDb) return;
  try {
    const snap = await adminDb
      .collection('greedyRoundTickets')
      .where('settled', '==', false)
      .limit(100)
      .get();
    if (snap.empty) return;

    const roundWinnersCache = new Map<number, GreedyWinnerSummary>();
    for (const docSnap of snap.docs) {
      const td = docSnap.data() || {};
      const rNum = Math.floor(Number(td.roundNumber || 0));
      if (!rNum || rNum >= globalGreedyState.roundNumber) continue;

      let winner = roundWinnersCache.get(rNum);
      if (!winner) {
        const roundDoc = await adminDb.collection('greedyGlobalRounds').doc(String(rNum)).get();
        if (roundDoc.exists && roundDoc.data()?.winner?.id) {
          winner = roundDoc.data()!.winner as GreedyWinnerSummary;
        } else {
          const picked = pickGreedyBabyWinner(readGreedyBabyConfig()).winner;
          winner = { id: picked.id, name: picked.name, icon: picked.icon, multiplier: picked.multiplier };
          await adminDb
            .collection('greedyGlobalRounds')
            .doc(String(rNum))
            .set(
              {
                roundNumber: rNum,
                roundId: `gb-r-${rNum}`,
                winner,
                settledAt: FieldValue.serverTimestamp(),
              },
              { merge: true }
            );
        }
        roundWinnersCache.set(rNum, winner);
      }
      await settleTicketAtomic(adminDb, docSnap.id, winner, rNum);
    }
  } catch (err) {
    console.warn('[Greedy] boot ticket recovery skipped/failed:', err instanceof Error ? err.message : err);
  }
}

let greedyClockTimer: ReturnType<typeof setInterval> | null = null;
function tickGlobalGreedyState() {
  const cfg = readGreedyBabyConfig();
  if (!cfg.enabled) {
    // Freeze countdown safely while Owner has paused the game
    if (globalGreedyState.phase === 'betting') {
      const durMs = Math.max(10, Math.min(60, cfg.betSeconds || 30)) * 1000;
      const now = Date.now();
      globalGreedyState.roundStartedAt = now;
      globalGreedyState.betEndAt = now + durMs;
      globalGreedyState.spinEndAt = globalGreedyState.betEndAt + GREEDY_SPIN_DURATION_MS;
      globalGreedyState.resultEndAt = globalGreedyState.spinEndAt + GREEDY_RESULT_DURATION_MS;
    }
    return;
  }

  const now = Date.now();

  if (globalGreedyState.phase === 'betting' && now >= globalGreedyState.betEndAt) {
    const { winner, consumedOverride } = pickGreedyBabyWinner(cfg);
    if (consumedOverride) {
      writeGreedyBabyConfig({ ...cfg, nextMode: 'random', updatedAt: now });
    }
    internalGreedyWinner = {
      id: winner.id,
      name: winner.name,
      icon: winner.icon,
      multiplier: winner.multiplier,
    };
    globalGreedyState.phase = 'spinning';
    globalGreedyState.winner = null;
    if (now >= globalGreedyState.spinEndAt) {
      globalGreedyState.spinEndAt = now + GREEDY_SPIN_DURATION_MS;
      globalGreedyState.resultEndAt = globalGreedyState.spinEndAt + GREEDY_RESULT_DURATION_MS;
    }
    broadcastGreedyState();
  }

  if (globalGreedyState.phase === 'spinning' && now >= globalGreedyState.spinEndAt) {
    if (!internalGreedyWinner) {
      const { winner } = pickGreedyBabyWinner(cfg);
      internalGreedyWinner = {
        id: winner.id,
        name: winner.name,
        icon: winner.icon,
        multiplier: winner.multiplier,
      };
    }
    globalGreedyState.winner = { ...internalGreedyWinner };
    globalGreedyState.phase = 'result';
    globalGreedyState.recentResults = [
      internalGreedyWinner.id,
      ...globalGreedyState.recentResults,
    ].slice(0, 12);
    writePersistedGreedyMeta({
      roundNumber: globalGreedyState.roundNumber,
      recentResults: globalGreedyState.recentResults,
    });
    if (now >= globalGreedyState.resultEndAt) {
      globalGreedyState.resultEndAt = now + GREEDY_RESULT_DURATION_MS;
    }
    broadcastGreedyState();

    void settleGlobalGreedyRound(
      globalGreedyState.roundNumber,
      globalGreedyState.winner,
      { ...globalGreedyState.foodTotals },
      globalGreedyState.hasAnyBets
    );
  }

  if (globalGreedyState.phase === 'result' && now >= globalGreedyState.resultEndAt) {
    const nextRoundNum = globalGreedyState.roundNumber + 1;
    const betSecs = Math.max(10, Math.min(60, cfg.betSeconds || 30));
    const betMs = betSecs * 1000;
    globalGreedyState.roundNumber = nextRoundNum;
    globalGreedyState.roundId = `gb-r-${nextRoundNum}`;
    globalGreedyState.phase = 'betting';
    globalGreedyState.betSeconds = betSecs;
    globalGreedyState.roundStartedAt = now;
    globalGreedyState.betEndAt = now + betMs;
    globalGreedyState.spinEndAt = now + betMs + GREEDY_SPIN_DURATION_MS;
    globalGreedyState.resultEndAt = globalGreedyState.spinEndAt + GREEDY_RESULT_DURATION_MS;
    globalGreedyState.winner = null;
    globalGreedyState.foodTotals = {};
    globalGreedyState.liveBets = [];
    globalGreedyState.hasAnyBets = false;
    internalGreedyWinner = null;

    writePersistedGreedyMeta({
      roundNumber: nextRoundNum,
      recentResults: globalGreedyState.recentResults,
    });
    broadcastGreedyState();
  }
}

function startGreedyGlobalClock() {
  if (greedyClockTimer) clearInterval(greedyClockTimer);
  greedyClockTimer = setInterval(tickGlobalGreedyState, 250);
  void recoverPendingGreedyTickets();
}

async function isAuthorizedOwnerRequest(req: express.Request): Promise<boolean> {
  return verifyFirebaseOwnerCaller(req.headers.authorization);
}

// ==================== TRIPLE SEVEN CLASSIC SLOT CONFIG (OWNER CONTROLLED) ====================
type TripleSevenSymbol = 'seven' | 'bell' | 'diamond' | 'watermelon' | 'grapes' | 'mango' | 'cherry';

const TRIPLE_SEVEN_SYMBOLS: TripleSevenSymbol[] = [
  'seven',
  'bell',
  'diamond',
  'watermelon',
  'grapes',
  'mango',
  'cherry',
];

// Exact base payouts at bet = 100 (scales proportionally by bet / 100)
const TRIPLE_SEVEN_BASE_PAYTABLE: Record<TripleSevenSymbol, number> = {
  seven: 20000,
  bell: 6000,
  diamond: 2000,
  watermelon: 1000,
  grapes: 600,
  mango: 300,
  cherry: 100,
};

const TRIPLE_SEVEN_ANY_CHERRY_BASE = 50;

const TRIPLE_SEVEN_SYMBOL_WEIGHTS: Array<{ symbol: TripleSevenSymbol; weight: number }> = [
  { symbol: 'cherry', weight: 30 },
  { symbol: 'mango', weight: 25 },
  { symbol: 'grapes', weight: 18 },
  { symbol: 'watermelon', weight: 12 },
  { symbol: 'diamond', weight: 8 },
  { symbol: 'bell', weight: 5 },
  { symbol: 'seven', weight: 2 },
];

const TRIPLE_SEVEN_WIN_LINES: Array<[number, number][]> = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ], // Top horizontal
  [
    [0, 1],
    [1, 1],
    [2, 1],
  ], // Middle horizontal
  [
    [0, 2],
    [1, 2],
    [2, 2],
  ], // Bottom horizontal
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ], // Diagonal TL -> BR
  [
    [0, 2],
    [1, 1],
    [2, 0],
  ], // Diagonal BL -> TR
];

interface TripleSevenConfig {
  enabled: boolean;
  minBet: number;
  maxBet: number;
  winRatePercent: number;
  updatedAt: number;
}

const TRIPLE_SEVEN_CONFIG_PATH = path.join(UPLOADS_STATE_DIR, 'triple-seven-config.json');

const DEFAULT_TRIPLE_SEVEN_CONFIG: TripleSevenConfig = {
  enabled: true,
  minBet: 100,
  maxBet: 100000,
  winRatePercent: 38,
  updatedAt: Date.now(),
};

function readTripleSevenConfig(): TripleSevenConfig {
  try {
    if (fs.existsSync(TRIPLE_SEVEN_CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(TRIPLE_SEVEN_CONFIG_PATH, 'utf8'));
      const minBet = Math.max(50, Math.min(1000000, Math.floor(Number(parsed?.minBet) || 100)));
      const maxBet = Math.max(minBet, Math.min(10000000, Math.floor(Number(parsed?.maxBet) || 100000)));
      const winRatePercent = Math.max(5, Math.min(95, Math.floor(Number(parsed?.winRatePercent) || 38)));
      return {
        enabled: parsed?.enabled !== false,
        minBet,
        maxBet,
        winRatePercent,
        updatedAt: Number(parsed?.updatedAt) || Date.now(),
      };
    }
  } catch {
    // Fallback to defaults
  }
  return { ...DEFAULT_TRIPLE_SEVEN_CONFIG };
}

function writeTripleSevenConfig(next: TripleSevenConfig): void {
  try {
    fs.writeFileSync(TRIPLE_SEVEN_CONFIG_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Ignore transient FS errors
  }
}

function pickWeightedSlotSymbol(): TripleSevenSymbol {
  const total = TRIPLE_SEVEN_SYMBOL_WEIGHTS.reduce((s, x) => s + x.weight, 0);
  const r = crypto.randomInt(0, total);
  let acc = 0;
  for (const entry of TRIPLE_SEVEN_SYMBOL_WEIGHTS) {
    acc += entry.weight;
    if (r < acc) return entry.symbol;
  }
  return 'cherry';
}

function randomNonCherrySymbol(): TripleSevenSymbol {
  const pool = TRIPLE_SEVEN_SYMBOLS.filter((s) => s !== 'cherry');
  return pool[crypto.randomInt(0, pool.length)];
}

function evaluateTripleSevenGrid(grid: TripleSevenSymbol[][], bet: number) {
  const scale = bet / 100;
  const winningLines: Array<{
    lineIndex: number;
    symbol: TripleSevenSymbol;
    kind: 'triple' | 'any-cherry';
    payout: number;
    cells: [number, number][];
  }> = [];
  let totalPayout = 0;

  TRIPLE_SEVEN_WIN_LINES.forEach((cells, lineIndex) => {
    const [c0, r0] = cells[0];
    const [c1, r1] = cells[1];
    const [c2, r2] = cells[2];
    const s0 = grid[c0][r0];
    const s1 = grid[c1][r1];
    const s2 = grid[c2][r2];
    if (s0 === s1 && s1 === s2) {
      const linePayout = Math.round(TRIPLE_SEVEN_BASE_PAYTABLE[s0] * scale);
      totalPayout += linePayout;
      winningLines.push({ lineIndex, symbol: s0, kind: 'triple', payout: linePayout, cells });
    } else if (s0 === 'cherry' || s1 === 'cherry' || s2 === 'cherry') {
      const linePayout = Math.round(TRIPLE_SEVEN_ANY_CHERRY_BASE * scale);
      totalPayout += linePayout;
      winningLines.push({ lineIndex, symbol: 'cherry', kind: 'any-cherry', payout: linePayout, cells });
    }
  });

  return { totalPayout, winningLines };
}

function generateTripleSevenOutcome(cfg: TripleSevenConfig, bet: number) {
  const shouldWin = crypto.randomInt(0, 100) < cfg.winRatePercent;

  // Helper: create a genuinely random 3x3 board
  const makeRandomBoard = (allowCherry: boolean): TripleSevenSymbol[][] => {
    const grid: TripleSevenSymbol[][] = [[], [], []];
    for (let c = 0; c < 3; c++) {
      for (let r = 0; r < 3; r++) {
        grid[c][r] = allowCherry
          ? TRIPLE_SEVEN_SYMBOLS[crypto.randomInt(0, TRIPLE_SEVEN_SYMBOLS.length)]
          : randomNonCherrySymbol();
      }
    }
    return grid;
  };

  if (shouldWin) {
    const grid = makeRandomBoard(true);
    const chosenLineIdx = crypto.randomInt(0, TRIPLE_SEVEN_WIN_LINES.length);
    const lineCells = TRIPLE_SEVEN_WIN_LINES[chosenLineIdx];
    const winRoll = crypto.randomInt(0, 100);
    if (winRoll < 22) {
      // Any Cherry hit on one line (exciting small hit)
      const pickPos = lineCells[crypto.randomInt(0, 3)];
      grid[pickPos[0]][pickPos[1]] = 'cherry';
    } else {
      // Full 3-of-a-kind match!
      const sym = pickWeightedSlotSymbol();
      for (const [c, r] of lineCells) {
        grid[c][r] = sym;
      }
    }
    const evalRes = evaluateTripleSevenGrid(grid, bet);
    return { grid, ...evalRes };
  }

  // Losing spin: genuinely random symbols with zero accidental matches or cherries
  for (let attempt = 0; attempt < 25; attempt++) {
    const grid = makeRandomBoard(false);
    const evalRes = evaluateTripleSevenGrid(grid, bet);
    if (evalRes.totalPayout === 0) {
      return { grid, ...evalRes };
    }
  }
  // Guaranteed diverse no-win fallback
  const fallback: TripleSevenSymbol[][] = [
    ['bell', 'mango', 'diamond'],
    ['grapes', 'watermelon', 'mango'],
    ['diamond', 'bell', 'grapes'],
  ];
  // Shuffle rows per column with crypto.randomInt so even fallback varies
  for (let c = 0; c < 3; c++) {
    const j = crypto.randomInt(0, 3);
    if (j !== 0) {
      const tmp = fallback[c][0];
      fallback[c][0] = fallback[c][j];
      fallback[c][j] = tmp;
    }
  }
  const ev = evaluateTripleSevenGrid(fallback, bet);
  if (ev.totalPayout === 0) return { grid: fallback, ...ev };
  const safe: TripleSevenSymbol[][] = [
    ['bell', 'diamond', 'watermelon'],
    ['mango', 'grapes', 'bell'],
    ['watermelon', 'mango', 'diamond'],
  ];
  return { grid: safe, totalPayout: 0, winningLines: [] };
}

// Public status endpoint for Triple Seven (never leaks winRatePercent!)
app.get('/api/games/triple-seven/status', (_, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = readTripleSevenConfig();
  return res.json({
    ok: true,
    enabled: cfg.enabled,
    minBet: cfg.minBet,
    maxBet: cfg.maxBet,
    updatedAt: cfg.updatedAt,
  });
});

// Owner-only Triple Seven config reader
app.get('/api/admin/triple-seven/config', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await isAuthorizedOwnerRequest(req))) {
    return res.status(401).json({ error: 'Owner authentication required.' });
  }
  return res.json({ ok: true, config: readTripleSevenConfig() });
});

// Owner-only Triple Seven config updater
app.post('/api/admin/triple-seven/config', async (req, res) => {
  if (!(await isAuthorizedOwnerRequest(req))) {
    return res.status(401).json({ error: 'Owner authentication required.' });
  }
  const current = readTripleSevenConfig();
  const enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : current.enabled;
  const rawMin = Number(req.body?.minBet);
  const minBet = Number.isFinite(rawMin)
    ? Math.max(50, Math.min(1000000, Math.floor(rawMin)))
    : current.minBet;
  const rawMax = Number(req.body?.maxBet);
  const maxBet = Number.isFinite(rawMax)
    ? Math.max(minBet, Math.min(10000000, Math.floor(rawMax)))
    : Math.max(minBet, current.maxBet);
  const rawRate = Number(req.body?.winRatePercent);
  const winRatePercent = Number.isFinite(rawRate)
    ? Math.max(5, Math.min(95, Math.floor(rawRate)))
    : current.winRatePercent;

  const updated: TripleSevenConfig = {
    enabled,
    minBet,
    maxBet,
    winRatePercent,
    updatedAt: Date.now(),
  };
  writeTripleSevenConfig(updated);
  return res.json({ ok: true, config: updated });
});

// Public status endpoint (never reveals forced next-round override)
app.get('/api/games/greedy-baby/status', (_, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = readGreedyBabyConfig();
  return res.json({
    ok: true,
    enabled: cfg.enabled,
    betSeconds: cfg.betSeconds,
    updatedAt: cfg.updatedAt,
  });
});

// Owner-only config reader
app.get('/api/admin/greedy-baby/config', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await isAuthorizedOwnerRequest(req))) {
    return res.status(401).json({ error: 'Owner authentication required.' });
  }
  return res.json({ ok: true, config: readGreedyBabyConfig() });
});

// Owner-only config updater
app.post('/api/admin/greedy-baby/config', async (req, res) => {
  if (!(await isAuthorizedOwnerRequest(req))) {
    return res.status(401).json({ error: 'Owner authentication required.' });
  }
  const current = readGreedyBabyConfig();
  const validIds = new Set<string>(GREEDY_BABY_ITEMS.map((i) => i.id));
  const enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : current.enabled;
  const rawSeconds = Number(req.body?.betSeconds);
  const betSeconds = Number.isFinite(rawSeconds)
    ? Math.max(10, Math.min(60, Math.floor(rawSeconds)))
    : current.betSeconds;
  const rawMode = req.body?.nextMode;
  const nextMode: GreedyBabyNextMode =
    rawMode === 'random' || rawMode === 'fruit' || rawMode === 'savory' || rawMode === 'item'
      ? rawMode
      : current.nextMode;
  const rawItem = typeof req.body?.nextItemId === 'string' ? req.body.nextItemId.trim().toLowerCase() : '';
  const nextItemId = validIds.has(rawItem) ? rawItem : current.nextItemId;

  const updated: GreedyBabyConfig = {
    enabled,
    betSeconds,
    nextMode,
    nextItemId,
    updatedAt: Date.now(),
  };
  writeGreedyBabyConfig(updated);
  broadcastGreedyState();
  return res.json({ ok: true, config: updated });
});

function pickGreedyBabyWinner(cfg: GreedyBabyConfig): {
  winner: (typeof GREEDY_BABY_ITEMS)[number];
  consumedOverride: boolean;
} {
  if (cfg.nextMode === 'item') {
    const found = GREEDY_BABY_ITEMS.find((i) => i.id === cfg.nextItemId);
    if (found) return { winner: found, consumedOverride: true };
  }
  if (cfg.nextMode === 'fruit') {
    const pool = GREEDY_BABY_ITEMS.filter((i) => i.group === 'fruit');
    return { winner: pool[crypto.randomInt(0, pool.length)], consumedOverride: true };
  }
  if (cfg.nextMode === 'savory') {
    const pool = GREEDY_BABY_ITEMS.filter((i) => i.group === 'savory');
    const totalW = pool.reduce((s, it) => s + it.weight, 0);
    const r = crypto.randomInt(0, totalW);
    let acc = 0;
    for (const item of pool) {
      acc += item.weight;
      if (r < acc) return { winner: item, consumedOverride: true };
    }
    return { winner: pool[0], consumedOverride: true };
  }

  const totalWeight = GREEDY_BABY_ITEMS.reduce((s, it) => s + it.weight, 0);
  const r = crypto.randomInt(0, totalWeight);
  let acc = 0;
  for (const item of GREEDY_BABY_ITEMS) {
    acc += item.weight;
    if (r < acc) return { winner: item, consumedOverride: false };
  }
  return { winner: GREEDY_BABY_ITEMS[0], consumedOverride: false };
}

// ==================== GREEDY BABY GLOBAL SERVER-SYNCED ENGINE ====================
app.get('/api/games/greedy/state', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  tickGlobalGreedyState();
  const snapshot = getPublicGreedySnapshot();
  let myBetsMap: Record<string, number> = {};
  let myTotalStaked = 0;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    const caller = await verifyAdminIdToken(req.headers.authorization);
    const adminDb = getAdminDb();
    if (caller && adminDb) {
      try {
        const ticketId = `${snapshot.roundNumber}_${caller.uid}`;
        const snap = await adminDb.collection('greedyRoundTickets').doc(ticketId).get();
        if (snap.exists && snap.data()?.settled !== true) {
          const d = snap.data() || {};
          if (d.betsMap && typeof d.betsMap === 'object') {
            myBetsMap = d.betsMap as Record<string, number>;
            myTotalStaked = Math.max(0, Math.floor(Number(d.totalStaked || 0)));
          }
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          console.warn(
            `[AdminSDK] GET /api/games/greedy/state ticket lookup PERMISSION_DENIED on ${cachedFirebaseProjectId}`
          );
        }
      }
    }
  }

  return res.json({
    ok: true,
    ...snapshot,
    myBetsMap,
    myTotalStaked,
  });
});

app.get('/api/games/greedy/active-round', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  tickGlobalGreedyState();
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }
  const snapshot = getPublicGreedySnapshot();
  try {
    const ticketId = `${snapshot.roundNumber}_${caller.uid}`;
    const snap = await adminDb.collection('greedyRoundTickets').doc(ticketId).get();
    if (!snap.exists || snap.data()?.settled === true || Number(snap.data()?.totalStaked || 0) <= 0) {
      return res.json({
        ok: true,
        active: false,
        betsMap: {},
        totalStaked: 0,
        roundId: snapshot.roundId,
        roundNumber: snapshot.roundNumber,
        globalState: snapshot,
      });
    }
    const d = snap.data() || {};
    return res.json({
      ok: true,
      active: true,
      roundId: snapshot.roundId,
      roundNumber: snapshot.roundNumber,
      betsMap: d.betsMap || {},
      totalStaked: Math.max(0, Math.floor(Number(d.totalStaked || 0))),
      globalState: snapshot,
    });
  } catch (err) {
    return sendAdminWalletError(res, err, 'GET /api/games/greedy/active-round', true);
  }
});

app.post('/api/games/greedy/bet', async (req, res) => {
  tickGlobalGreedyState();
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }
  const cfg = readGreedyBabyConfig();
  if (!cfg.enabled) {
    return res.status(403).json({ ok: false, error: 'Greedy Baby is currently paused by Owner.' });
  }

  const now = Date.now();
  if (globalGreedyState.phase !== 'betting' || now >= globalGreedyState.betEndAt - 120) {
    return res.status(409).json({
      ok: false,
      errorCode: 'BETTING_CLOSED',
      error: 'Bet time khatam ho gaya! Agle round me lagayein.',
      globalState: getPublicGreedySnapshot(),
    });
  }

  const requestedRoundNumber = req.body?.roundNumber !== undefined ? Math.floor(Number(req.body.roundNumber)) : null;
  if (
    requestedRoundNumber !== null &&
    Number.isFinite(requestedRoundNumber) &&
    requestedRoundNumber !== globalGreedyState.roundNumber
  ) {
    return res.status(409).json({
      ok: false,
      errorCode: 'ROUND_MISMATCH',
      error: `Round #${requestedRoundNumber} khatam ho chuka! Round #${globalGreedyState.roundNumber} chal raha hai.`,
      globalState: getPublicGreedySnapshot(),
    });
  }

  const validIds = new Set<string>(GREEDY_BABY_ITEMS.map((i) => i.id));
  const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : [];
  const cleanEntries: Array<{ foodId: string; amount: number }> = [];
  let totalBet = 0;

  for (const e of rawEntries.slice(0, 8)) {
    const foodId = typeof e?.foodId === 'string' ? e.foodId.trim().toLowerCase() : '';
    const amount = Math.floor(Number(e?.amount) || 0);
    if (validIds.has(foodId) && Number.isFinite(amount) && amount > 0) {
      cleanEntries.push({ foodId, amount });
      totalBet += amount;
    }
  }
  if (cleanEntries.length === 0 || totalBet <= 0) {
    return res.status(400).json({ ok: false, error: 'Invalid bet selection.' });
  }

  const txId = sanitizeTxId(req.body?.txId, 'gb-bet');
  const activeRoundNumber = globalGreedyState.roundNumber;
  const activeRoundId = globalGreedyState.roundId;

  try {
    const ledgerRef = adminDb.collection('walletLedger').doc(txId);
    const ticketId = `${activeRoundNumber}_${caller.uid}`;
    const ticketRef = adminDb.collection('greedyRoundTickets').doc(ticketId);
    const pubRef = adminDb.collection('users').doc(caller.uid);
    const privRef = pubRef.collection('private').doc('account');

    const result = await adminDb.runTransaction(async (tx) => {
      const existingTx = await tx.get(ledgerRef);
      if (existingTx.exists) {
        const d = existingTx.data() || {};
        return {
          duplicate: true,
          roundNumber: Number(d.roundNumber || activeRoundNumber),
          roundId: String(d.roundId || activeRoundId),
          betsMap: d.betsMapAfter || {},
          totalStaked: Number(d.totalStakedAfter || 0),
          coins: Number(d.coinsAfter || 0),
          exp: Number(d.expAfter || 0),
          level: Number(d.levelAfter || 1),
          nextLevelExp: Number(d.nextLevelExpAfter || 1000000),
          bettor: d.bettor || {
            uid: caller.uid,
            mehfilId: caller.uid,
            nickname: 'Player',
            avatarUrl: '',
          },
        };
      }

      const [pubSnap, privSnap, ticketSnap] = await Promise.all([
        tx.get(pubRef),
        tx.get(privRef),
        tx.get(ticketRef),
      ]);
      const currentCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
      if (currentCoins < totalBet) {
        throw new HttpWalletError(
          400,
          `Coins kam hain! Need ${totalBet.toLocaleString()} Coins (Balance: ${currentCoins.toLocaleString()}).`,
          'INSUFFICIENT_COINS'
        );
      }

      const pubData = pubSnap.exists ? pubSnap.data() || {} : {};
      const bettorInfo = {
        uid: caller.uid,
        mehfilId: String(pubData.mehfilId || caller.uid),
        nickname: sanitizeDisplayName(
          pubData.nickname || (caller.email ? caller.email.split('@')[0] : '') || 'Player'
        ),
        avatarUrl: typeof pubData.avatarUrl === 'string' ? pubData.avatarUrl.slice(0, 300) : '',
      };

      const existingTicket = ticketSnap.exists && ticketSnap.data()?.settled !== true ? ticketSnap.data() : null;
      const nextBetsMap: Record<string, number> = {
        ...((existingTicket?.betsMap && typeof existingTicket.betsMap === 'object'
          ? existingTicket.betsMap
          : {}) as Record<string, number>),
      };
      for (const e of cleanEntries) {
        nextBetsMap[e.foodId] = Math.max(0, Math.floor(Number(nextBetsMap[e.foodId] || 0))) + e.amount;
      }
      const nextTotalStaked = Object.values(nextBetsMap).reduce(
        (s, v) => s + Math.max(0, Math.floor(Number(v) || 0)),
        0
      );

      const newCoins = Math.max(0, currentCoins - totalBet);
      const currentExp = Math.max(0, Math.floor(Number(pubData.exp || 0)));
      const newExp = currentExp + totalBet; // Strictly 1 coin spent = 1 exp
      const stats = serverGetLevelProgress(newExp);

      tx.update(privRef, { coins: newCoins, updatedAt: FieldValue.serverTimestamp() });
      if (pubSnap.exists) {
        tx.update(pubRef, {
          exp: newExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      tx.set(ticketRef, {
        ticketId,
        uid: caller.uid,
        mehfilId: bettorInfo.mehfilId,
        nickname: bettorInfo.nickname,
        avatarUrl: bettorInfo.avatarUrl,
        roundNumber: activeRoundNumber,
        roundId: activeRoundId,
        betsMap: nextBetsMap,
        totalStaked: nextTotalStaked,
        settled: false,
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(ledgerRef, {
        txId,
        kind: 'greedy-bet',
        uid: caller.uid,
        roundNumber: activeRoundNumber,
        roundId: activeRoundId,
        amount: totalBet,
        betsMapAfter: nextBetsMap,
        totalStakedAfter: nextTotalStaked,
        coinsAfter: newCoins,
        expAfter: newExp,
        levelAfter: stats.level,
        nextLevelExpAfter: stats.nextLevelTarget,
        bettor: bettorInfo,
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        duplicate: false,
        roundNumber: activeRoundNumber,
        roundId: activeRoundId,
        betsMap: nextBetsMap,
        totalStaked: nextTotalStaked,
        coins: newCoins,
        exp: newExp,
        level: stats.level,
        nextLevelExp: stats.nextLevelTarget,
        bettor: bettorInfo,
      };
    });

    if (!result.duplicate && globalGreedyState.roundNumber === activeRoundNumber) {
      globalGreedyState.hasAnyBets = true;
      const nowTs = Date.now();
      for (const e of cleanEntries) {
        globalGreedyState.foodTotals[e.foodId] =
          Math.max(0, Math.floor(Number(globalGreedyState.foodTotals[e.foodId] || 0))) + e.amount;
        globalGreedyState.liveBets.unshift({
          id: `${txId}-${e.foodId}`,
          uid: result.bettor.uid,
          mehfilId: result.bettor.mehfilId,
          nickname: result.bettor.nickname,
          avatarUrl: result.bettor.avatarUrl,
          foodId: e.foodId,
          amount: e.amount,
          createdAt: nowTs,
        });
      }
      globalGreedyState.liveBets = globalGreedyState.liveBets.slice(0, 60);

      broadcastGlobalEvent({
        type: 'greedy:bet',
        serverNow: nowTs,
        roundNumber: globalGreedyState.roundNumber,
        roundId: globalGreedyState.roundId,
        foodTotals: { ...globalGreedyState.foodTotals },
        liveBets: globalGreedyState.liveBets.slice(0, 40),
        bettor: result.bettor,
        entries: cleanEntries,
      });
    }

    return res.json({
      ok: true,
      ...result,
      globalState: getPublicGreedySnapshot(),
    });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/games/greedy/bet');
  }
});

// Idempotent lookup/settle helper that ALWAYS honors the shared global round winner
app.post('/api/games/greedy/settle', async (req, res) => {
  tickGlobalGreedyState();
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const requestedRoundNum = Math.floor(Number(req.body?.roundNumber || globalGreedyState.roundNumber));
  if (!Number.isFinite(requestedRoundNum) || requestedRoundNum < 1) {
    return res.status(400).json({ ok: false, error: 'Invalid round number.' });
  }

  try {
    const ticketId = `${requestedRoundNum}_${caller.uid}`;
    const ticketRef = adminDb.collection('greedyRoundTickets').doc(ticketId);
    const ticketSnap = await ticketRef.get();
    if (!ticketSnap.exists) {
      return res.status(400).json({ ok: false, error: 'No active Greedy Baby bets in this round.' });
    }
    const td = ticketSnap.data() || {};

    if (td.settled === true && td.winner?.id) {
      const privSnap = await adminDb.collection('users').doc(caller.uid).collection('private').doc('account').get();
      const coins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
      const w = td.winner as GreedyWinnerSummary;
      const payout = Math.max(0, Math.floor(Number(td.payout || 0)));
      const bet = Math.max(0, Math.floor(Number(td.totalStaked || 0)));
      return res.json({
        ok: true,
        alreadySettled: true,
        roundNumber: requestedRoundNum,
        roundId: `gb-r-${requestedRoundNum}`,
        coins,
        bet,
        payout,
        net: payout - bet,
        isBigWin: payout >= bet * 10 || (payout > 0 && w.multiplier >= 15),
        wheelResult: w,
        label:
          payout > 0
            ? `${w.icon} ${w.name} (${w.multiplier}x)! Won ${payout.toLocaleString()} Coins`
            : `Result: ${w.icon} ${w.name} (${w.multiplier}x)`,
        topWinners: getTop3GameWinners(),
      });
    }

    // Look up shared winner decided by server for this exact roundNumber
    let sharedWinner: GreedyWinnerSummary | null =
      globalGreedyState.roundNumber === requestedRoundNum && globalGreedyState.phase === 'result'
        ? globalGreedyState.winner
        : null;

    if (!sharedWinner) {
      const roundDoc = await adminDb.collection('greedyGlobalRounds').doc(String(requestedRoundNum)).get();
      if (roundDoc.exists && roundDoc.data()?.winner?.id) {
        sharedWinner = roundDoc.data()!.winner as GreedyWinnerSummary;
      }
    }

    if (!sharedWinner) {
      return res.status(409).json({
        ok: false,
        errorCode: 'ROUND_IN_PROGRESS',
        error: 'Round abhi complete nahi hua. Result ke baad auto settle ho ga.',
      });
    }

    const settled = await settleTicketAtomic(adminDb, ticketId, sharedWinner, requestedRoundNum);
    if (!settled) {
      return res.status(400).json({ ok: false, error: 'Ticket not found.' });
    }
    const privSnap = await adminDb.collection('users').doc(caller.uid).collection('private').doc('account').get();
    const coins =
      settled.coins !== null ? settled.coins : Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
    return res.json({
      ok: true,
      alreadySettled: settled.alreadySettled,
      roundNumber: requestedRoundNum,
      roundId: `gb-r-${requestedRoundNum}`,
      coins,
      bet: settled.bet,
      payout: settled.payout,
      net: settled.net,
      isBigWin: settled.payout >= settled.bet * 10 || (settled.payout > 0 && sharedWinner.multiplier >= 15),
      wheelResult: sharedWinner,
      label:
        settled.payout > 0
          ? `${sharedWinner.icon} ${sharedWinner.name} (${sharedWinner.multiplier}x)! Won ${settled.payout.toLocaleString()} Coins`
          : `Result: ${sharedWinner.icon} ${sharedWinner.name} (${sharedWinner.multiplier}x)`,
      topWinners: getTop3GameWinners(),
    });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/games/greedy/settle');
  }
});

// ==================== SERVER-AUTHORITATIVE ATOMIC PLAY (TRIPLE SEVEN / ROCKET / INSTANT GREEDY) ====================
app.post('/api/games/play', async (req, res) => {
  const caller = await verifyAdminIdToken(req.headers.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
  }
  const adminDb = getAdminDb();
  if (!adminDb) {
    return res.status(503).json({ ok: false, error: 'Wallet backend unavailable.' });
  }

  const game = typeof req.body?.game === 'string' ? req.body.game.trim().toLowerCase() : '';
  const bet = Math.floor(Number(req.body?.bet) || 0);
  const playerUserId = sanitizeIdentifier(req.body?.userId, caller.uid);
  const playerName = sanitizeDisplayName(req.body?.name || 'Player');
  const playerAvatar = typeof req.body?.avatar === 'string' ? req.body.avatar.slice(0, 300) : '';
  const maxAllowedBet = game === 'rocket' ? 100000000 : 10000000;
  const txId = sanitizeTxId(req.body?.txId, `gm-${game || 'play'}`);

  if (!Number.isFinite(bet) || bet < 50 || bet > maxAllowedBet) {
    return res.status(400).json({ ok: false, error: `Bet must be between 50 and ${maxAllowedBet.toLocaleString()} Coins.` });
  }

  try {
    const ledgerRef = adminDb.collection('walletLedger').doc(txId);
    const pubRef = adminDb.collection('users').doc(caller.uid);
    const privRef = pubRef.collection('private').doc('account');

    if (game === 'rocket') {
      const level = Math.max(1, Math.min(6, Math.floor(Number(req.body?.level) || 1)));
      const fuelMap: Record<number, number> = { 1: 15, 2: 30, 3: 50, 4: 80, 5: 120, 6: 200 };
      const fuelAdded = fuelMap[level] || 15;

      const out = await adminDb.runTransaction(async (tx) => {
        const existingTx = await tx.get(ledgerRef);
        if (existingTx.exists) return existingTx.data()?.responsePayload;

        const [pubSnap, privSnap] = await Promise.all([tx.get(pubRef), tx.get(privRef)]);
        const currentCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
        if (currentCoins < bet) {
          throw new HttpWalletError(
            400,
            `Coins kam hain! Need ${bet.toLocaleString()} Coins (Balance: ${currentCoins.toLocaleString()}).`,
            'INSUFFICIENT_COINS'
          );
        }

        const roll = crypto.randomInt(0, 100);
        let mult = 0.25;
        let label = `LV.${level} Rocket launched! Standard orbital fuel return`;
        if (roll < 8) {
          mult = 2.0;
          label = `CRITICAL ORBIT! LV.${level} Rocket hit 2.0x Cosmic Jackpot`;
        } else if (roll < 30) {
          mult = 1.25;
          label = `TURBO BOOST! LV.${level} Rocket returned 1.25x Coins`;
        } else if (roll < 65) {
          mult = 0.65;
          label = `LV.${level} Rocket Orbit Complete · Fuel +${fuelAdded}%`;
        }
        const payout = Math.round(bet * mult);
        const newCoins = Math.max(0, currentCoins - bet + payout);
        const newExp = Math.max(0, Math.floor(Number(pubSnap.data()?.exp || 0))) + bet;
        const stats = serverGetLevelProgress(newExp);

        tx.update(privRef, { coins: newCoins, updatedAt: FieldValue.serverTimestamp() });
        if (pubSnap.exists) {
          tx.update(pubRef, {
            exp: newExp,
            level: stats.level,
            nextLevelExp: stats.nextLevelTarget,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        const responsePayload = {
          ok: true,
          game: 'rocket',
          bet,
          payout,
          net: payout - bet,
          fuelAdded,
          coins: newCoins,
          exp: newExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          label: `${label} (+${payout.toLocaleString()} Coins)`,
        };
        tx.set(ledgerRef, { txId, kind: 'game-rocket', uid: caller.uid, responsePayload, createdAt: FieldValue.serverTimestamp() });
        return responsePayload;
      });

      const topWinners =
        out.payout > 0
          ? recordGameWinner({
              userId: playerUserId,
              name: playerName,
              avatar: playerAvatar,
              winAmount: out.payout,
              game: 'Rocket',
              updatedAt: Date.now(),
            })
          : getTop3GameWinners();
      return res.json({ ...out, topWinners });
    }

    if (game === 'greedy-baby' || game === 'greedy baby') {
      const cfg = readGreedyBabyConfig();
      if (!cfg.enabled) {
        return res.status(403).json({ ok: false, error: 'Greedy Baby is currently paused by Owner.' });
      }
      const rawBetsMap = (req.body?.betsMap && typeof req.body.betsMap === 'object' ? req.body.betsMap : {}) as Record<string, number>;
      const sanitizedBets: Record<string, number> = {};
      let sumBets = 0;
      for (const item of GREEDY_BABY_ITEMS) {
        const amt = Math.max(0, Math.floor(Number(rawBetsMap[item.id]) || 0));
        if (amt > 0) {
          sanitizedBets[item.id] = amt;
          sumBets += amt;
        }
      }
      if (sumBets <= 0) {
        sanitizedBets['apple'] = bet;
        sumBets = bet;
      }

      const out = await adminDb.runTransaction(async (tx) => {
        const existingTx = await tx.get(ledgerRef);
        if (existingTx.exists) return existingTx.data()?.responsePayload;

        const [pubSnap, privSnap] = await Promise.all([tx.get(pubRef), tx.get(privRef)]);
        const currentCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
        if (currentCoins < sumBets) {
          throw new HttpWalletError(
            400,
            `Coins kam hain! Need ${sumBets.toLocaleString()} Coins (Balance: ${currentCoins.toLocaleString()}).`,
            'INSUFFICIENT_COINS'
          );
        }
        const { winner, consumedOverride } = pickGreedyBabyWinner(cfg);
        if (consumedOverride) {
          writeGreedyBabyConfig({ ...cfg, nextMode: 'random', updatedAt: Date.now() });
        }
        const winningStake = sanitizedBets[winner.id] || 0;
        const payout = Math.round(winningStake * winner.multiplier);
        const newCoins = Math.max(0, currentCoins - sumBets + payout);
        const newExp = Math.max(0, Math.floor(Number(pubSnap.data()?.exp || 0))) + sumBets;
        const stats = serverGetLevelProgress(newExp);
        const isBigWin = payout >= sumBets * 10 || (payout > 0 && winner.multiplier >= 15);

        tx.update(privRef, { coins: newCoins, updatedAt: FieldValue.serverTimestamp() });
        if (pubSnap.exists) {
          tx.update(pubRef, {
            exp: newExp,
            level: stats.level,
            nextLevelExp: stats.nextLevelTarget,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        const responsePayload = {
          ok: true,
          game: 'greedy-baby',
          bet: sumBets,
          payout,
          net: payout - sumBets,
          isBigWin,
          coins: newCoins,
          exp: newExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          wheelResult: { id: winner.id, name: winner.name, icon: winner.icon, multiplier: winner.multiplier },
          label:
            payout > 0
              ? `${winner.icon} ${winner.name} (${winner.multiplier}x)! Won ${payout.toLocaleString()} Coins`
              : `Result: ${winner.icon} ${winner.name} (${winner.multiplier}x)`,
        };
        tx.set(ledgerRef, { txId, kind: 'game-greedy-baby', uid: caller.uid, responsePayload, createdAt: FieldValue.serverTimestamp() });
        return responsePayload;
      });

      const topWinners =
        out.payout > 0
          ? recordGameWinner({
              userId: playerUserId,
              name: playerName,
              avatar: playerAvatar,
              winAmount: out.payout,
              game: 'Greedy Baby',
              updatedAt: Date.now(),
            })
          : getTop3GameWinners();
      return res.json({ ...out, topWinners });
    }

    if (game === 'triple-seven' || game === 'triple seven' || game === '777') {
      const cfg = readTripleSevenConfig();
      if (!cfg.enabled) {
        return res.status(403).json({ ok: false, error: 'Triple Seven Slot is currently paused by Owner.' });
      }
      if (bet < cfg.minBet || bet > cfg.maxBet) {
        return res.status(400).json({
          ok: false,
          error: `Bet must be between ${cfg.minBet.toLocaleString()} and ${cfg.maxBet.toLocaleString()} Coins.`,
        });
      }

      const out = await adminDb.runTransaction(async (tx) => {
        const existingTx = await tx.get(ledgerRef);
        if (existingTx.exists) return existingTx.data()?.responsePayload;

        const [pubSnap, privSnap] = await Promise.all([tx.get(pubRef), tx.get(privRef)]);
        const currentCoins = Math.max(0, Math.floor(Number(privSnap.data()?.coins || 0)));
        if (currentCoins < bet) {
          throw new HttpWalletError(
            400,
            `Coins kam hain! Need ${bet.toLocaleString()} Coins (Balance: ${currentCoins.toLocaleString()}).`,
            'INSUFFICIENT_COINS'
          );
        }

        const { grid, totalPayout, winningLines } = generateTripleSevenOutcome(cfg, bet);
        const winTier: 'none' | 'win' | 'big' | 'mega' =
          totalPayout >= bet * 50 ? 'mega' : totalPayout >= bet * 10 ? 'big' : totalPayout > 0 ? 'win' : 'none';
        const isBigWin = winTier === 'big' || winTier === 'mega';
        const newCoins = Math.max(0, currentCoins - bet + totalPayout);
        const newExp = Math.max(0, Math.floor(Number(pubSnap.data()?.exp || 0))) + bet;
        const stats = serverGetLevelProgress(newExp);

        tx.update(privRef, { coins: newCoins, updatedAt: FieldValue.serverTimestamp() });
        if (pubSnap.exists) {
          tx.update(pubRef, {
            exp: newExp,
            level: stats.level,
            nextLevelExp: stats.nextLevelTarget,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        const label =
          winTier === 'mega'
            ? `MEGA WIN! 777 Slot paid +${totalPayout.toLocaleString()} Coins!`
            : winTier === 'big'
              ? `BIG WIN! 777 Slot paid +${totalPayout.toLocaleString()} Coins!`
              : totalPayout > 0
                ? `WIN on ${winningLines.length} line(s)! +${totalPayout.toLocaleString()} Coins`
                : 'No matching line. Spin again!';

        const responsePayload = {
          ok: true,
          game: 'triple-seven',
          bet,
          payout: totalPayout,
          net: totalPayout - bet,
          isBigWin,
          coins: newCoins,
          exp: newExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          slotResult: { grid, winningLines, winTier },
          label,
        };
        tx.set(ledgerRef, { txId, kind: 'game-triple-seven', uid: caller.uid, responsePayload, createdAt: FieldValue.serverTimestamp() });
        return responsePayload;
      });

      const topWinners =
        out.payout > 0
          ? recordGameWinner({
              userId: playerUserId,
              name: playerName,
              avatar: playerAvatar,
              winAmount: out.payout,
              game: 'Triple Seven',
              updatedAt: Date.now(),
            })
          : getTop3GameWinners();
      return res.json({ ...out, topWinners });
    }

    return res.status(400).json({ ok: false, error: 'Available games: Greedy Baby and Triple Seven.' });
  } catch (err) {
    return sendAdminWalletError(res, err, 'POST /api/games/play');
  }
});

// ==================== STRIPE CHECKOUT (OPTIONAL LIVE CARD/GPAY) ====================
app.post('/api/payments/create-checkout', async (req, res) => {
  const coins = Math.floor(Number(req.body?.coins) || 0);
  const pkrAmount = Number(req.body?.pkrAmount) || 0;
  const method = typeof req.body?.method === 'string' ? req.body.method.trim() : 'Visa Card';
  const uid = sanitizeIdentifier(req.body?.uid, 'user');

  if (coins <= 0 || pkrAmount <= 0) {
    return res.status(400).json({ error: 'Valid coins and PKR amount are required.' });
  }

  if (!STRIPE_SECRET_KEY) {
    return res.json({
      ok: true,
      gatewayConfigured: false,
      mode: 'manual-pending',
      message: 'Live card processor key not set; submitting order for Admin verification.',
    });
  }

  try {
    const origin =
      (req.headers.origin as string) ||
      (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL' ? process.env.APP_URL : `http://localhost:${PORT}`);
    const unitAmountPaisa = Math.max(15000, Math.round(pkrAmount * 100)); // Stripe minimum ~$0.50
    const params = new URLSearchParams({
      mode: 'payment',
      'line_items[0][price_data][currency]': 'pkr',
      'line_items[0][price_data][product_data][name]': `Mehfil Life ${coins.toLocaleString()} Coins (${method})`,
      'line_items[0][price_data][unit_amount]': String(unitAmountPaisa),
      'line_items[0][quantity]': '1',
      success_url: `${origin}/?checkout_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout_cancelled=1`,
      'metadata[uid]': uid,
      'metadata[coins]': String(coins),
      'metadata[pkrAmount]': String(pkrAmount),
      'metadata[method]': method,
    });

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await stripeRes.json();
    if (!stripeRes.ok || !session?.url) {
      return res.status(502).json({ error: session?.error?.message || 'Stripe checkout initialization failed.' });
    }
    return res.json({
      ok: true,
      gatewayConfigured: true,
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Payment gateway error';
    return res.status(500).json({ error: msg });
  }
});

app.get('/api/payments/verify-session', async (req, res) => {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId.trim() : '';
  if (!STRIPE_SECRET_KEY || !sessionId) {
    return res.status(400).json({ error: 'Stripe key and sessionId required.' });
  }
  try {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` },
      }
    );
    const session = await stripeRes.json();
    if (!stripeRes.ok) {
      return res.status(400).json({ error: session?.error?.message || 'Unable to verify Stripe session.' });
    }
    return res.json({
      ok: true,
      paid: session.payment_status === 'paid',
      coins: Number(session.metadata?.coins || 0),
      pkrAmount: Number(session.metadata?.pkrAmount || 0),
      method: session.metadata?.method || 'Visa Card',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Session verification error';
    return res.status(500).json({ error: msg });
  }
});

// ==================== LIVEKIT AUDIO TOKEN & MODERATION ====================
app.get('/api/livekit-token', async (req, res) => {
  try {
    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
      return res.status(503).json({
        notConfigured: true,
        error: 'LiveKit audio credentials are not configured on the server.',
      });
    }

    const roomName = sanitizeIdentifier(req.query.room, 'mehfil-room');
    const participantIdentity = sanitizeIdentifier(req.query.identity, 'user');
    const participantName = sanitizeDisplayName(req.query.name);
    const canPublish = req.query.canPublish !== 'false';

    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: participantIdentity,
      name: participantName,
    });
    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();
    return res.json({ token, url: LIVEKIT_URL });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate token';
    console.error('Error generating LiveKit token:', err);
    return res.status(500).json({ error: message });
  }
});

app.post('/api/livekit/moderate', async (req, res) => {
  const isOwnerCaller = await verifyFirebaseOwnerCaller(req.headers.authorization);
  if (!isOwnerCaller) {
    return res.status(403).json({ error: 'Valid Owner Google authentication required.' });
  }
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return res.status(503).json({ error: 'LiveKit server credentials not configured.' });
  }

  const room =
    typeof req.body?.room === 'string'
      ? req.body.room.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      : '';
  const identity =
    typeof req.body?.identity === 'string'
      ? req.body.identity.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      : '';
  const action = req.body?.action;
  if (!room || !identity || !['mute', 'kick'].includes(action)) {
    return res.status(400).json({ error: 'Valid room, identity, and action (mute|kick) required.' });
  }

  try {
    const client = new RoomServiceClient(
      getLiveKitHttpUrl(LIVEKIT_URL),
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET
    );
    if (action === 'kick') {
      await client.removeParticipant(room, identity);
    } else {
      const participant = await client.getParticipant(room, identity);
      for (const track of participant.tracks || []) {
        if (track.sid) {
          await client.mutePublishedTrack(room, identity, track.sid, true);
        }
      }
    }
    return res.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Moderation request failed';
    return res.status(500).json({ error: message });
  }
});

// ==================== REAL-TIME WEBSOCKET HUB ====================
interface WsClientMeta {
  ws: WebSocket;
  uid: string;
  roomId: string | null;
}

const wsClients = new Set<WsClientMeta>();

function broadcastRoomEvent(roomId: string, payload: Record<string, unknown>, exclude?: WebSocket) {
  const raw = JSON.stringify(payload);
  for (const client of wsClients) {
    if (client.roomId === roomId && client.ws !== exclude && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(raw);
    }
  }
}

function getRoomViewerCount(roomId: string): number {
  let count = 0;
  for (const client of wsClients) {
    if (client.roomId === roomId && client.ws.readyState === WebSocket.OPEN) {
      count += 1;
    }
  }
  return count;
}

function broadcastGlobalEvent(payload: Record<string, unknown>, targetUid?: string) {
  const raw = JSON.stringify(payload);
  for (const client of wsClients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      if (!targetUid || client.uid === targetUid) {
        client.ws.send(raw);
      }
    }
  }
}

async function startServer() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      if (reqUrl.pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const enableHmr = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    if (!enableHmr) {
      process.env.DISABLE_HMR = 'true';
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server, path: '/vite-hmr' },
        hmr: enableHmr ? { server, path: '/vite-hmr' } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.use(
    (
      err: { type?: string; status?: number; statusCode?: number; message?: string },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err?.type === 'entity.too.large' || err?.status === 413 || err?.statusCode === 413) {
        return res.status(413).json({
          error: 'File is too large for upload. Please choose a smaller file (under 25MB).',
        });
      }
      return next(err);
    }
  );

  wss.on('connection', (ws) => {
    const meta: WsClientMeta = { ws, uid: '', roomId: null };
    wsClients.add(meta);

    // Send current leaderboard, custom gifts, app version, and live Greedy Baby global clock on fresh connection
    try {
      tickGlobalGreedyState();
      ws.send(JSON.stringify({ type: 'game:leaderboard', topWinners: getTop3GameWinners() }));
      const customGifts = readCustomGifts();
      ws.send(JSON.stringify({ type: 'gifts:updated', gifts: customGifts }));
      ws.send(JSON.stringify({ type: 'greedy:state', ...getPublicGreedySnapshot() }));
      ws.send(JSON.stringify({ type: 'app:version', ...getApkStatus() }));
    } catch {
      // ignore initial sync failure
    }

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'identify' && typeof msg.uid === 'string') {
          meta.uid = sanitizeIdentifier(msg.uid, 'user');
          return;
        }

        if (msg.type === 'room:join' && typeof msg.roomId === 'string') {
          const prevRoom = meta.roomId;
          const nextRoom = sanitizeIdentifier(msg.roomId, 'room');
          meta.roomId = nextRoom;
          if (prevRoom && prevRoom !== nextRoom) {
            broadcastRoomEvent(prevRoom, { type: 'room:viewers', roomId: prevRoom, viewers: getRoomViewerCount(prevRoom) });
          }
          broadcastRoomEvent(nextRoom, {
            type: 'room:viewers',
            roomId: nextRoom,
            viewers: getRoomViewerCount(nextRoom),
          });
          if (msg.entry) {
            broadcastRoomEvent(nextRoom, { type: 'room:entry', roomId: nextRoom, entry: msg.entry }, ws);
          }
          return;
        }

        if (msg.type === 'room:leave') {
          const prevRoom = meta.roomId;
          meta.roomId = null;
          if (prevRoom) {
            broadcastRoomEvent(prevRoom, { type: 'room:viewers', roomId: prevRoom, viewers: getRoomViewerCount(prevRoom) });
          }
          return;
        }

        if (
          msg.type === 'room:chat' ||
          msg.type === 'room:seat' ||
          msg.type === 'room:gift' ||
          msg.type === 'room:pk' ||
          msg.type === 'room:heart' ||
          msg.type === 'room:sfx'
        ) {
          const targetRoomId =
            meta.roomId ||
            (typeof msg.roomId === 'string' && msg.roomId.trim()
              ? sanitizeIdentifier(msg.roomId, 'room')
              : null);
          if (targetRoomId) {
            if (!meta.roomId) meta.roomId = targetRoomId;
            broadcastRoomEvent(
              targetRoomId,
              {
                ...msg,
                roomId: targetRoomId,
                ...(meta.uid ? { senderUid: meta.uid } : {}),
              },
              ws
            );
          }
          return;
        }

        if (msg.type === 'notify:push' && typeof msg.recipientUid === 'string') {
          broadcastGlobalEvent(msg, msg.recipientUid);
        }
      } catch {
        // ignore malformed websocket packets
      }
    });

    ws.on('close', () => {
      const prevRoom = meta.roomId;
      wsClients.delete(meta);
      if (prevRoom) {
        broadcastRoomEvent(prevRoom, {
          type: 'room:viewers',
          roomId: prevRoom,
          viewers: getRoomViewerCount(prevRoom),
        });
      }
    });
  });

  startGreedyGlobalClock();
  void loadAppVersionFromFirestore();

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Mehfil Life server + WebSocket running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

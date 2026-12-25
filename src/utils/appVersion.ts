export const CLIENT_APP_VERSION = '1.0';
export const CLIENT_APP_VERSION_CODE = 1;

const APK_FLAG_KEY = 'mehfil_is_native_apk_v1';
const APK_VERSION_KEY = 'mehfil_installed_apk_version_v1';

export interface ServerAppVersionInfo {
  available: boolean;
  source: 'file' | 'url' | 'none';
  fileName: string;
  sizeBytes: number | null;
  version: string;
  latestVersion?: string;
  versionCode: number;
  mandatory: boolean;
  releaseNotes?: string;
  sha256?: string | null;
  signingCertSubject?: string;
  updatedAt: number | null;
  downloadUrl: string | null;
  externalUrl?: string | null;
}

export interface RunningAppInfo {
  isNativeApk: boolean;
  currentVersion: string;
  currentVersionCode: number;
}

export function normalizeVersionString(raw: string | null | undefined): string {
  if (!raw) return '1.0';
  return raw.trim().replace(/^[vV]/, '');
}

/**
 * Compares dotted numeric version strings (e.g. "1.1" > "1.0", "1.10" > "1.2", "1.0.0" == "1.0").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareAppVersions(aRaw: string, bRaw: string): number {
  const aParts = normalizeVersionString(aRaw)
    .split('.')
    .map((seg) => {
      const n = parseInt(seg.replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? n : 0;
    });
  const bParts = normalizeVersionString(bRaw)
    .split('.')
    .map((seg) => {
      const n = parseInt(seg.replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? n : 0;
    });
  const maxLen = Math.max(aParts.length, bParts.length, 2);
  for (let i = 0; i < maxLen; i += 1) {
    const av = aParts[i] ?? 0;
    const bv = bParts[i] ?? 0;
    if (av !== bv) return av > bv ? 1 : -1;
  }
  return 0;
}

export function detectRunningAppInfo(): RunningAppInfo {
  if (typeof window === 'undefined') {
    return {
      isNativeApk: false,
      currentVersion: CLIENT_APP_VERSION,
      currentVersionCode: CLIENT_APP_VERSION_CODE,
    };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const apkFlag = params.get('apk');
    const urlVersion = normalizeVersionString(params.get('apkVersion') || params.get('v'));

    if (apkFlag === '1' || params.get('apkVersion')) {
      localStorage.setItem(APK_FLAG_KEY, '1');
      if (params.get('apkVersion') || params.get('v')) {
        localStorage.setItem(APK_VERSION_KEY, urlVersion);
      }
    }

    const storedApkFlag = localStorage.getItem(APK_FLAG_KEY) === '1';
    const storedApkVersion = localStorage.getItem(APK_VERSION_KEY);
    const isNativeApk = apkFlag === '1' || Boolean(params.get('apkVersion')) || storedApkFlag;

    const currentVersion = isNativeApk
      ? normalizeVersionString(params.get('apkVersion') || storedApkVersion || CLIENT_APP_VERSION)
      : CLIENT_APP_VERSION;

    return {
      isNativeApk,
      currentVersion,
      currentVersionCode: CLIENT_APP_VERSION_CODE,
    };
  } catch {
    return {
      isNativeApk: false,
      currentVersion: CLIENT_APP_VERSION,
      currentVersionCode: CLIENT_APP_VERSION_CODE,
    };
  }
}

export function formatApkSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return 'Android APK';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

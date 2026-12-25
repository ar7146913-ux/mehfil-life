import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  compareAppVersions,
  detectRunningAppInfo,
  formatApkSize,
  ServerAppVersionInfo,
} from '../utils/appVersion';
import { isVerifiedOwnerIdentity } from '../firebase';
import { useApp } from '../context/AppContext';

export const APP_VERSION_EVENT = 'mehfil:check-app-version';

export function triggerManualAppUpdateCheck(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(APP_VERSION_EVENT, { detail: { manual: true } }));
  }
}

export const AppUpdateModal: React.FC = () => {
  const { user, firebaseUser, openSubPage, showToast } = useApp();
  const [runningInfo, setRunningInfo] = useState(() => detectRunningAppInfo());
  const [serverVersion, setServerVersion] = useState<ServerAppVersionInfo | null>(null);
  const [dismissedForVersion, setDismissedForVersion] = useState<string>('');
  const [downloadStarted, setDownloadStarted] = useState(false);

  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const checkVersion = useCallback(
    async (manual = false) => {
      try {
        const latestRunning = detectRunningAppInfo();
        setRunningInfo(latestRunning);
        const resp = await fetch('/api/app-version', { cache: 'no-store' });
        if (!resp.ok) return;
        const data = (await resp.json()) as ServerAppVersionInfo;
        setServerVersion(data);
        const hasUpdate =
          Boolean(data?.available) &&
          compareAppVersions(data.version, latestRunning.currentVersion) > 0;
        if (hasUpdate && manual) {
          setDismissedForVersion('');
        } else if (!hasUpdate && manual) {
          showToast(`Aap latest version (v${latestRunning.currentVersion}) par hain`);
        }
      } catch {
        if (manual) {
          showToast('Version check failed. Internet check karein.');
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    void checkVersion(false);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion(false);
      }
    };
    const onManualEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ manual?: boolean }>)?.detail;
      void checkVersion(Boolean(detail?.manual));
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener(APP_VERSION_EVENT, onManualEvent);

    // Listen for live WebSocket app:version broadcasts when Owner publishes a new APK
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      ws.addEventListener('message', (msgEvent) => {
        try {
          const payload = JSON.parse(String(msgEvent.data || '{}'));
          if (payload?.type === 'app:version' && typeof payload.version === 'string') {
            setServerVersion(payload as ServerAppVersionInfo);
            setDismissedForVersion('');
          }
        } catch {
          // ignore invalid ws payload
        }
      });
    } catch {
      // ignore ws init failure
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener(APP_VERSION_EVENT, onManualEvent);
      try {
        ws?.close();
      } catch {
        // ignore close error
      }
    };
  }, [checkVersion]);

  if (!serverVersion || !serverVersion.available) return null;

  const isUpdateAvailable =
    compareAppVersions(serverVersion.version, runningInfo.currentVersion) > 0;
  if (!isUpdateAvailable) return null;

  const isMandatory = Boolean(serverVersion.mandatory);
  if (!isMandatory && dismissedForVersion === serverVersion.version) {
    return null;
  }

  const apkDownloadHref = `/api/download/mehfil-life.apk?v=${encodeURIComponent(serverVersion.version)}`;
  const apkFileName = serverVersion.fileName || 'Mehfil-Life.apk';

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mehfil-update-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
        {/* Top Banner */}
        <div
          className={`px-6 pt-6 pb-5 text-white relative ${
            isMandatory
              ? 'bg-gradient-to-br from-rose-700 via-amber-700 to-slate-900'
              : 'bg-gradient-to-br from-teal-900 via-teal-700 to-emerald-700'
          }`}
        >
          {!isMandatory && (
            <button
              type="button"
              aria-label="Baad mein"
              onClick={() => setDismissedForVersion(serverVersion.version)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              {isMandatory ? (
                <AlertTriangle className="w-6 h-6 text-amber-300" />
              ) : (
                <Sparkles className="w-6 h-6 text-amber-300" />
              )}
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                {isMandatory ? 'Lazmi Update (Required)' : 'Mehfil Life Update'}
              </div>
              <h2 id="mehfil-update-title" className="font-display text-xl font-extrabold leading-tight">
                Naya update aa gaya hai
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <div className="text-slate-500">Aapka Version</div>
              <div className="font-mono font-bold text-slate-900">v{runningInfo.currentVersion}</div>
            </div>
            <div className="text-slate-400 font-bold">→</div>
            <div className="text-right">
              <div className="text-emerald-700 font-semibold">Naya Version</div>
              <div className="font-mono font-extrabold text-emerald-700">
                v{serverVersion.version} · {formatApkSize(serverVersion.sizeBytes)}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {isMandatory
              ? 'App ka naya version lazmi hai. Aage chalane ke liye Update button dabakar nayi APK download aur install karein.'
              : 'Naya version download karke purani app ke upar install karein. Aapka account, ID, coins aur followers bilkul wohi rahenge.'}
          </p>

          {serverVersion.releaseNotes && (
            <div className="rounded-xl bg-teal-50/70 border border-teal-200/80 px-3.5 py-2.5 text-xs text-teal-950">
              <div className="font-bold text-[11px] text-teal-800 mb-0.5">What&apos;s New:</div>
              <div>{serverVersion.releaseNotes}</div>
            </div>
          )}

          {downloadStarted && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-[11px] text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Mehfil-Life.apk</strong> download shuru ho gayi hai. Downloads folder se file open karke <strong>Install / Update</strong> dabayein — purani app ke upar hi update ho jayegi.
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Same Official Signing Key · Account &amp; Coins Safe Rahenge</span>
          </div>

          <div className="space-y-2.5 pt-1">
            <a
              href={apkDownloadHref}
              download={apkFileName}
              onClick={() => setDownloadStarted(true)}
              className="w-full min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-display font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
            >
              <Download className="w-5 h-5 stroke-[2.5]" />
              <span>Update Now (Download APK v{serverVersion.version})</span>
            </a>

            {!isMandatory && (
              <button
                type="button"
                onClick={() => setDismissedForVersion(serverVersion.version)}
                className="w-full min-h-[42px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                Baad mein
              </button>
            )}

            {isMandatory && isVerifiedOwner && !runningInfo.isNativeApk && (
              <button
                type="button"
                onClick={() => {
                  setDismissedForVersion(serverVersion.version);
                  openSubPage('owner-panel');
                }}
                className="w-full pt-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 underline"
              >
                Owner: Open Admin Panel to Manage Version
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

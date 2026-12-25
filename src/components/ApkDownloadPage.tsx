import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Copy,
  Download,
  Link2,
  MessageCircle,
  Mic,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';

export interface ApkStatusInfo {
  available: boolean;
  source: 'file' | 'url' | 'none';
  fileName: string;
  sizeBytes: number | null;
  version: string;
  versionCode?: number;
  mandatory?: boolean;
  releaseNotes?: string;
  sha256?: string | null;
  updatedAt: number | null;
  downloadUrl: string | null;
  externalUrl?: string | null;
}

interface ApkDownloadPageProps {
  onOpenApp: () => void;
  inviteRef?: string;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return 'Android APK';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ApkDownloadPage: React.FC<ApkDownloadPageProps> = ({ onOpenApp, inviteRef }) => {
  const { user, firebaseUser, showToast } = useApp();

  const [apkStatus, setApkStatus] = useState<ApkStatusInfo>({
    available: true,
    source: 'file',
    fileName: 'Mehfil-Life.apk',
    sizeBytes: null,
    version: '1.0',
    versionCode: 1,
    mandatory: false,
    releaseNotes: '',
    updatedAt: null,
    downloadUrl: '/api/download/mehfil-life.apk',
  });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloadTriggered, setDownloadTriggered] = useState(false);

  // Owner quick upload & update controls
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );
  const apkFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingApk, setUploadingApk] = useState(false);
  const [buildingUpdate, setBuildingUpdate] = useState(false);
  const [apkUrlDraft, setApkUrlDraft] = useState('');
  const [apkVersionDraft, setApkVersionDraft] = useState('1.0');
  const [apkVersionCodeDraft, setApkVersionCodeDraft] = useState(1);
  const [apkMandatoryDraft, setApkMandatoryDraft] = useState(false);
  const [apkNotesDraft, setApkNotesDraft] = useState('');
  const [savingApkUrl, setSavingApkUrl] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const url = new URL('/download', window.location.origin);
    if (inviteRef) {
      url.searchParams.set('ref', inviteRef);
    } else if (user.userId && user.isAuthenticated) {
      url.searchParams.set('ref', user.userId);
    }
    return url.toString();
  }, [inviteRef, user.userId, user.isAuthenticated]);

  const fetchApkStatus = async () => {
    try {
      const resp = await fetch('/api/apk-status', { cache: 'no-store' });
      if (resp.ok) {
        const data = (await resp.json()) as ApkStatusInfo;
        setApkStatus(data);
        if (data.version) setApkVersionDraft(data.version);
        if (typeof data.versionCode === 'number') setApkVersionCodeDraft(data.versionCode);
        if (typeof data.mandatory === 'boolean') setApkMandatoryDraft(data.mandatory);
        if (typeof data.releaseNotes === 'string') setApkNotesDraft(data.releaseNotes);
        if (data.externalUrl) setApkUrlDraft(data.externalUrl);
      }
    } catch {
      // ignore transient network check failures
    }
  };

  useEffect(() => {
    void fetchApkStatus();
  }, []);

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#042f2e', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [shareUrl]);

  const handleCopyDownloadLink = async () => {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      showToast('Download link copied for Chrome');
    } catch {
      showToast('Copy link from address bar');
    }
  };

  const handleSharePage = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Download Mehfil Life App',
          text: 'Download Mehfil Life on Android — Live voice chat rooms, PK battles, and social community.',
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled share dialog
      }
    }
    await handleCopyDownloadLink();
  };

  const directApkHref = apkStatus.downloadUrl || '/api/download/mehfil-life.apk';
  const directApkName = apkStatus.fileName || 'Mehfil-Life.apk';

  const getOwnerAuthHeader = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (firebaseUser) {
      const token = await firebaseUser.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const handleOwnerApkFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.apk')) {
      showToast('Please select a valid .apk Android package file.');
      return;
    }
    setUploadingApk(true);
    try {
      const headers = await getOwnerAuthHeader();
      const resp = await fetch('/api/owner/apk-upload', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/vnd.android.package-archive',
          'x-apk-version': apkVersionDraft || '1.0',
          'x-apk-version-code': String(apkVersionCodeDraft || 1),
          'x-apk-mandatory': apkMandatoryDraft ? 'true' : 'false',
          'x-apk-notes': encodeURIComponent(apkNotesDraft || ''),
        },
        body: file,
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data?.error || 'APK upload failed');
      } else {
        setApkStatus(data.status);
        showToast('Mehfil-Life.apk uploaded and live for Chrome downloads!');
      }
    } catch {
      showToast('Network error while uploading APK.');
    } finally {
      setUploadingApk(false);
    }
  };

  const handleBuildSameKeyUpdate = async () => {
    const cleanVer = apkVersionDraft.trim();
    if (!cleanVer) {
      showToast('Enter version number (e.g. 1.1)');
      return;
    }
    setBuildingUpdate(true);
    try {
      const headers = await getOwnerAuthHeader();
      const resp = await fetch('/api/owner/apk-publish-update', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: cleanVer,
          versionCode: Math.max(1, Number(apkVersionCodeDraft) || 1),
          mandatory: apkMandatoryDraft,
          releaseNotes: apkNotesDraft.trim(),
          appUrl: window.location.origin.startsWith('https://')
            ? window.location.origin
            : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data?.error || 'APK build failed');
      } else {
        setApkStatus(data.status);
        showToast(`Signed APK v${data.status?.version || cleanVer} built & live!`);
      }
    } catch {
      showToast('Network error building signed APK.');
    } finally {
      setBuildingUpdate(false);
    }
  };

  const handleSaveApkUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingApkUrl(true);
    try {
      const headers = await getOwnerAuthHeader();
      const resp = await fetch('/api/owner/apk-url', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: apkUrlDraft.trim(),
          version: apkVersionDraft.trim() || '1.0',
          versionCode: Math.max(1, Number(apkVersionCodeDraft) || 1),
          mandatory: apkMandatoryDraft,
          releaseNotes: apkNotesDraft.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data?.error || 'Could not update APK download link');
      } else {
        setApkStatus(data.status);
        showToast('APK download settings saved!');
      }
    } catch {
      showToast('Failed to save APK URL.');
    } finally {
      setSavingApkUrl(false);
    }
  };

  const handleRemoveApk = async () => {
    try {
      const headers = await getOwnerAuthHeader();
      const resp = await fetch('/api/owner/apk', {
        method: 'DELETE',
        headers,
      });
      const data = await resp.json();
      if (resp.ok) {
        setApkStatus(data.status);
        setApkUrlDraft('');
        showToast('Hosted APK removed');
      }
    } catch {
      showToast('Failed to remove APK');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/mehfil-icon.png"
              alt="Mehfil Life"
              className="w-9 h-9 rounded-xl object-cover shadow-xs shrink-0"
            />
            <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 truncate">
              Mehfil Life
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-teal-700 transition-colors whitespace-nowrap">
              Features
            </a>
            <a href="#install-guide" className="hover:text-teal-700 transition-colors whitespace-nowrap">
              How to Install
            </a>
            <a href="#qr-share" className="hover:text-teal-700 transition-colors whitespace-nowrap">
              Share Link
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSharePage}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-teal-700" />
              <span className="hidden sm:inline">Share Page</span>
            </button>
            <button
              type="button"
              onClick={onOpenApp}
              className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open Web App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Download Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#032624] via-[#06433e] to-[#0f766e] text-white">
        <div className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          {/* Left Column: Headline + Big Download CTA */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
              <img
                src="/mehfil-icon.png"
                alt="Mehfil Life App Icon"
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl shadow-xl border border-white/20 shrink-0"
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Official Android Download
                </div>
                <div className="text-sm text-teal-100/90 mt-0.5 font-medium">
                  Free · Live Voice Chat &amp; Social Community
                </div>
              </div>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
              Download Mehfil Life on Your Mobile.
            </h1>

            <p className="text-base sm:text-lg text-teal-50/90 max-w-xl leading-relaxed">
              Join live voice chat rooms, connect with friends worldwide, send direct messages, and enjoy real-time PK room battles directly on Android.
            </p>

            {/* Primary Download CTA Area */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <a
                  href={`${directApkHref}?v=${encodeURIComponent(apkStatus.version || '1.0')}`}
                  download={directApkName}
                  onClick={() => {
                    setDownloadTriggered(true);
                    showToast('Downloading Mehfil-Life.apk to Downloads folder...');
                  }}
                  className="min-h-[64px] px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-display font-extrabold text-base sm:text-lg shadow-xl shadow-black/25 inline-flex items-center justify-center gap-3 transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <Download className="w-6 h-6 shrink-0 stroke-[2.5]" />
                  <span>Download Android App (APK)</span>
                </a>
              </div>

              {downloadTriggered && (
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/40 px-4 py-2.5 text-xs text-emerald-100">
                  <strong>Mehfil-Life.apk</strong> aapke mobile ke <strong>Downloads</strong> folder mein download ho rahi hai. Download mukammal hone par file par tap karke khud <strong>Install</strong> karein.
                </div>
              )}

              {/* Clear Status Metadata Line */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-teal-100/85 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>
                    {directApkName} · v{apkStatus.version}
                    {apkStatus.sizeBytes ? ` · ${formatFileSize(apkStatus.sizeBytes)}` : ''}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-amber-300" />
                  <span>Android 7.0+ · Signed Release</span>
                </span>
                {inviteRef && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-amber-200">
                    <Users className="w-4 h-4" />
                    <span>Invite ID: {inviteRef}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Clean App Visual Showcase */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden bg-slate-950/60 border border-white/15 shadow-2xl p-3 space-y-3">
              <img
                src="/src/assets/images/mehfil_voice_preview_1797497678380.jpg"
                alt="Mehfil Life live voice chat rooms"
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover rounded-2xl"
              />
              <div className="px-2 pb-1 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Mehfil Life Mobile Experience
                  </div>
                  <div className="text-xs text-teal-100/80">
                    Voice Chat Rooms · Live PK · Private Chat
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenApp}
                  className="min-h-[38px] px-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shrink-0 transition-colors"
                >
                  Try Live Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Owner Quick APK Publishing & Update Control */}
      {isVerifiedOwner && (
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8">
          <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                  Owner APK &amp; Update Control
                </div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Publish Mehfil-Life.apk Updates (Same Signing Key)
                </h2>
              </div>
              <span className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-amber-900">
                {apkStatus.available
                  ? `Active: v${apkStatus.version} (code ${apkStatus.versionCode || 1}) · ${apkStatus.mandatory ? 'MANDATORY' : 'OPTIONAL'}`
                  : 'No .apk built yet'}
              </span>
            </div>

            <div className="rounded-2xl bg-white border border-amber-200/80 p-4 space-y-3">
              <div className="text-xs font-bold text-slate-900">
                Version &amp; Update Rules (Auto-Rebuilt With Persistent Key)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={apkVersionDraft}
                  onChange={(e) => setApkVersionDraft(e.target.value)}
                  placeholder="Version (e.g. 1.1)"
                  className="h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={apkVersionCodeDraft}
                  onChange={(e) => setApkVersionCodeDraft(Math.max(1, Number(e.target.value) || 1))}
                  placeholder="Version Code (e.g. 2)"
                  className="h-10 px-3 rounded-xl border border-slate-200 font-mono text-xs"
                />
                <label className="h-10 px-3 rounded-xl border border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={apkMandatoryDraft}
                    onChange={(e) => setApkMandatoryDraft(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Mandatory (Lazmi Update)</span>
                </label>
              </div>
              <input
                type="text"
                value={apkNotesDraft}
                onChange={(e) => setApkNotesDraft(e.target.value)}
                placeholder="Release notes (e.g. New features & bug fixes)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="button"
                disabled={buildingUpdate}
                onClick={handleBuildSameKeyUpdate}
                className="min-h-[42px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {buildingUpdate
                    ? 'Building & Signing APK...'
                    : `Build & Publish Signed v${apkVersionDraft || '1.1'} (Same Key)`}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Upload .apk file directly */}
              <div className="rounded-2xl bg-white border border-amber-200/80 p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-teal-700" />
                  <span>Option A: Upload Custom Signed .apk File</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={apkFileInputRef}
                    type="file"
                    accept=".apk,application/vnd.android.package-archive"
                    onChange={handleOwnerApkFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingApk}
                    onClick={() => apkFileInputRef.current?.click()}
                    className="flex-1 min-h-[40px] px-4 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingApk ? 'Uploading APK...' : 'Upload .apk File'}</span>
                  </button>
                </div>
              </div>

              {/* Or set direct HTTPS APK URL */}
              <form
                onSubmit={handleSaveApkUrl}
                className="rounded-2xl bg-white border border-amber-200/80 p-4 space-y-3"
              >
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-teal-700" />
                  <span>Option B: Link External .apk Download URL</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={apkUrlDraft}
                    onChange={(e) => setApkUrlDraft(e.target.value)}
                    placeholder="https://your-host.com/Mehfil-Life.apk"
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={savingApkUrl}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shrink-0"
                  >
                    {savingApkUrl ? 'Saving...' : 'Save URL'}
                  </button>
                </div>
              </form>
            </div>

            {apkStatus.available && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleRemoveApk}
                  className="text-xs font-bold text-rose-700 hover:text-rose-800 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Hosted APK</span>
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3-Step Chrome Install Instructions */}
      <section id="install-guide" className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Mobile Installation Guide
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            How to Install Mehfil Life on Android
          </h2>
          <p className="text-sm text-slate-600">
            Follow these three quick steps in Google Chrome on your Android phone to download and install the app.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-mono font-extrabold text-sm flex items-center justify-center">
              01
            </div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Open Link in Chrome &amp; Tap Download
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tap the <strong>Download APK</strong> button above to download <strong>Mehfil-Life.apk</strong> directly to your Android phone.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 font-mono font-extrabold text-sm flex items-center justify-center">
              02
            </div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Allow Chrome Install Permission
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              When installing an APK file, tap <strong>Open</strong> on the Chrome download banner, then enable <strong>Allow from this source</strong> if prompted by Android.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 font-mono font-extrabold text-sm flex items-center justify-center">
              03
            </div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Install, Sign Up &amp; Go Live
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tap <strong>Install</strong> and open Mehfil Life from your Home Screen. Sign in with Google, Gmail, or Mobile Number to get your unique ID and start hosting rooms.
            </p>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Inside the App
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Built for Live Voice Social Communities
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-2.5">
              <Mic className="w-6 h-6 text-teal-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Instant Live Voice Rooms
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create your own live audio room in one tap with custom Room DP, multi-seat mic controls, and real-time PK battles.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-2.5">
              <MessageCircle className="w-6 h-6 text-teal-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Real-Time Friends &amp; Messages
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Connect by unique Mehfil User ID, chat privately, join Families and CP circles, and climb the live Leaderboard.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-2.5">
              <Sparkles className="w-6 h-6 text-amber-600" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Profile Customization &amp; Store
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Upload your Profile DP, unlock VIP and SVIP avatar frames, luxury vehicles, and grand room entry animations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* QR Code & Shareable Chrome Link Box */}
      <section id="qr-share" className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <QrCode className="w-4 h-4" />
              <span>Open in Mobile Chrome</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold">
              Share the Mehfil Life Download Link
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Send this link on WhatsApp or scan the QR code with your phone camera to open the download page in Chrome and install on Android.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 font-mono text-xs text-teal-100 break-all">
                {shareUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyDownloadLink}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Link</span>
              </button>
            </div>
          </div>

          {qrDataUrl && (
            <div className="p-3 rounded-2xl bg-white shadow-lg shrink-0 text-center space-y-1.5">
              <img src={qrDataUrl} alt="Scan to open Mehfil Life download page" className="w-36 h-36 rounded-lg" />
              <div className="text-[11px] font-bold text-slate-700">Scan with Mobile</div>
            </div>
          )}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/mehfil-icon.png" alt="Mehfil Life" className="w-5 h-5 rounded-md" />
            <span className="font-semibold text-slate-700">Mehfil Life</span>
            <span>· Global Live Voice Chat &amp; Social Community</span>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={onOpenApp} className="hover:text-teal-700 font-semibold">
              Launch Web App
            </button>
            <a href="#install-guide" className="hover:text-teal-700">
              Install Guide
            </a>
          </div>
        </div>
      </footer>

    </div>
  );
};

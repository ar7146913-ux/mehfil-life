import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Globe,
  Radio,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GenderTag } from './OfficialBadges';
import { LANGUAGES_LIST } from '../data/mehfilData';
import { compressImageFileToDataUrl, uploadImageDataUrl } from '../utils/uploadImage';
import {
  WORLD_COUNTRIES,
  detectDeviceCountry,
  detectDeviceLanguage,
  formatLocalTime,
  getLocalTimezoneName,
} from '../data/worldCountriesData';

export const AuthFlowScreen: React.FC = () => {
  const {
    user,
    signInWithGoogle,
    completeOnboardingProfile,
    showToast,
  } = useApp();

  const initialCountry = useMemo(() => detectDeviceCountry(), []);
  const initialLang = useMemo(() => detectDeviceLanguage(), []);

  // Global Country, Language & Local Time
  const [localTimeLabel, setLocalTimeLabel] = useState(() => formatLocalTime());
  const timezoneName = useMemo(() => getLocalTimezoneName(), []);

  // Create Profile State (One-time Gender Male / Female only, no Age)
  const [nameInput, setNameInput] = useState('');
  const [genderInput, setGenderInput] = useState<'Male' | 'Female'>('Male');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState<string>('');
  const [profileCountryName, setProfileCountryName] = useState<string>(
    user.country || initialCountry.name
  );
  const [profileLanguage, setProfileLanguage] = useState<string>(
    user.language || initialLang
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync local time label automatically every 30s
  useEffect(() => {
    const id = setInterval(() => {
      setLocalTimeLabel(formatLocalTime());
    }, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (user.country) {
      setProfileCountryName(user.country);
    }
  }, [user.country]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 600, 0.85);
      const uploadedUrl = await uploadImageDataUrl(dataUrl);
      setPhotoPreview(uploadedUrl);
      showToast('Profile photo uploaded!');
    } catch (err: any) {
      showToast(err?.message || 'Could not upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      showToast('Please enter your Name');
      return;
    }
    const chosenCountry =
      WORLD_COUNTRIES.find((c) => c.name === profileCountryName) || initialCountry;
    completeOnboardingProfile({
      name: nameInput.trim(),
      gender: genderInput,
      avatarUrl: photoPreview,
      country: chosenCountry.name,
      countryCode: chosenCountry.dialCode,
      countryFlag: chosenCountry.flag,
      language: profileLanguage,
      referralCode: referralCodeInput.trim(),
    });
  };

  // ==================== STEP 2: CREATE PROFILE PAGE (AFTER GOOGLE SIGN-IN) ====================
  if (user.isAuthenticated && !user.profileCompleted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-teal-950 via-slate-950 to-teal-950 text-white flex items-center justify-center p-4 sm:p-6">
        <form
          onSubmit={handleProfileSubmit}
          className="w-full max-w-md rounded-3xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl border border-teal-200/70 space-y-4"
        >
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Google Account Verified · Create Profile</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Set Up Your Profile
            </h1>
            <p className="text-xs text-slate-500">
              Add your Name, Gender, Country, and Photo to enter Mehfil Life.
            </p>
          </div>

          {/* Photo Picker */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-teal-500 via-emerald-400 to-amber-400 shadow-md group"
            >
              <div className="w-full h-full rounded-full bg-slate-100 overflow-hidden flex items-center justify-center">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Profile preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-10 h-10 text-slate-400" />
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-teal-600 text-white border-2 border-white flex items-center justify-center shadow">
                <Camera className="w-4 h-4" />
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-semibold text-teal-700 hover:underline disabled:opacity-50"
            >
              {uploadingPhoto
                ? 'Uploading photo...'
                : photoPreview
                  ? 'Change Profile Photo'
                  : 'Upload Profile Photo'}
            </button>
          </div>

          {/* Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">Name</label>
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your display name"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          {/* Gender (Male or Female — One time only on signup) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Gender</label>
              <span className="text-[11px] text-slate-400 font-medium">Set once during signup</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Male', 'Female'] as const).map((g) => {
                const selected = genderInput === g;
                return (
                  <button
                    type="button"
                    key={g}
                    onClick={() => setGenderInput(g)}
                    className={`min-h-[44px] rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
                      selected
                        ? g === 'Female'
                          ? 'bg-pink-500 text-white border-pink-500 shadow-xs'
                          : 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    <GenderTag gender={g} size="sm" />
                    <span>{g}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Country + Language */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Country</label>
              <select
                value={profileCountryName}
                onChange={(e) => setProfileCountryName(e.target.value)}
                className="w-full h-11 px-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              >
                {WORLD_COUNTRIES.map((c) => (
                  <option key={c.iso} value={c.name}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Language</label>
              <select
                value={profileLanguage}
                onChange={(e) => setProfileLanguage(e.target.value)}
                className="w-full h-11 px-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              >
                {LANGUAGES_LIST.map((lang) => (
                  <option key={lang.name} value={lang.name}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Invite / Referral Code */}
          {!user.referredByInviterId && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Invite / Referral Code</label>
                <span className="text-[11px] text-slate-400">Optional</span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={referralCodeInput}
                onChange={(e) => setReferralCodeInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter Inviter Mehfil ID (e.g. 1000001)"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-sm shadow-md transition-all"
          >
            Enter Mehfil Life
          </button>
        </form>
      </div>
    );
  }

  // ==================== STEP 1: GOOGLE SIGN-IN ONLY ====================
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-950 via-slate-950 to-teal-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl border border-white/20 space-y-6">
        {/* Mehfil Life Logo + Welcome Title */}
        <div className="text-center space-y-2.5">
          <div className="relative w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-teal-500 via-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-lg">
            <Radio className="w-8 h-8" />
            <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-yellow-500 text-slate-950 flex items-center justify-center shadow">
              <Crown className="w-4 h-4" />
            </span>
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome to Mehfil Life
            </h1>
            <p className="text-xs text-slate-500">
              Global Live Voice Chat, Gifts, Rockets & Social Community
            </p>
          </div>

          {/* Auto-detected Country & Local Time Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[11px] font-semibold text-teal-800">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200/80">
              <Globe className="w-3 h-3 text-teal-600" />
              <span>
                {initialCountry.flag} {initialCountry.name}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 tabular-nums">
              <Clock className="w-3 h-3 text-teal-600" />
              <span>
                {localTimeLabel} · {timezoneName.split('/').pop()?.replace(/_/g, ' ')}
              </span>
            </span>
          </div>
        </div>

        {/* ONLY Sign-In Method: Continue with Google */}
        <div className="space-y-4">
          <button
            type="button"
            disabled={googleSubmitting}
            onClick={async () => {
              if (googleSubmitting) return;
              setGoogleSubmitting(true);
              await signInWithGoogle();
              setGoogleSubmitting(false);
            }}
            className="w-full h-13 rounded-2xl bg-slate-950 hover:bg-slate-900 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-3 shadow-md border border-slate-800 transition-all"
          >
            <span className="w-6 h-6 rounded-full bg-white text-slate-950 flex items-center justify-center text-xs font-black">
              G
            </span>
            <span>
              {googleSubmitting
                ? 'Connecting Google Account...'
                : 'Continue with Google'}
            </span>
          </button>

          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <a
              href="/api/download/mehfil-life.apk"
              download="Mehfil-Life.apk"
              className="w-full min-h-[44px] rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 text-teal-700" />
              <span>Download Android App (APK)</span>
            </a>
            <div className="flex items-center justify-between text-xs px-1">
              <button
                type="button"
                onClick={() => {
                  window.history.pushState({}, '', '/download');
                  window.dispatchEvent(new Event('popstate'));
                }}
                className="text-teal-700 hover:text-teal-800 font-semibold underline"
              >
                Install Guide &amp; QR
              </button>
              <span className="text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Direct APK Download</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

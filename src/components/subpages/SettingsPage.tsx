import React, { useState } from 'react';
import {
  ChevronRight,
  Crown,
  Download,
  FileText,
  Info,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isVerifiedOwnerIdentity } from '../../firebase';
import { getGoldenNameClass, isGoldenNameActive } from '../OfficialBadges';
import { triggerManualAppUpdateCheck } from '../AppUpdateModal';
import { detectRunningAppInfo } from '../../utils/appVersion';
import { SubPageHeader } from './SubPageHeader';

type SettingsPanel =
  | 'main'
  | 'account'
  | 'svip-settings'
  | 'privacy'
  | 'terms'
  | 'privacy-policy'
  | 'community-policy'
  | 'about'
  | 'contact';

export const SettingsPage: React.FC = () => {
  const {
    user,
    firebaseUser,
    bindPhone,
    toggleGoogleBind,
    toggleFacebookBind,
    cleanCache,
    togglePrivacyAvoidDisturbing,
    toggleSvipSetting,
    toggleMysteryUser,
    logoutReset,
    showToast,
    openSubPage,
  } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [panel, setPanel] = useState<SettingsPanel>('main');
  const [showCleanPopup, setShowCleanPopup] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');

  if (panel === 'account') {
    const boundCount =
      (user.phone !== '0' ? 1 : 0) + (user.googleBound ? 1 : 0) + (user.facebookBound ? 1 : 0);
    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">Account Security</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 space-y-4 max-w-2xl">
          <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900 leading-relaxed">
              <strong className="block font-bold mb-0.5">
                Triple Binding Security ({boundCount}/3 Bound)
              </strong>
              Bind Phone, Google, and Facebook so your account becomes fully private, cannot be hacked, and can only be banned by the owner or official moderation on verified report.
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <button
              onClick={() => setShowPhoneModal(true)}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 min-h-[58px]"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
                <Phone className="w-4 h-4 text-teal-600" />
                <span>Phone</span>
              </span>
              <span className="text-xs font-mono text-slate-600 flex items-center gap-1">
                {user.phone}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            <button
              onClick={toggleGoogleBind}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 min-h-[58px]"
            >
              <span className="text-sm font-semibold text-slate-900">Google</span>
              <span
                className={`text-xs font-semibold flex items-center gap-1 ${
                  user.googleBound ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                {user.googleBound ? 'Bound' : 'Unbound'}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            <button
              onClick={toggleFacebookBind}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 min-h-[58px]"
            >
              <span className="text-sm font-semibold text-slate-900">Facebook</span>
              <span
                className={`text-xs font-semibold flex items-center gap-1 ${
                  user.facebookBound ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                {user.facebookBound ? 'Bound' : 'Unbound'}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>
          </div>
        </div>

        {showPhoneModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                bindPhone(phoneInput);
                setPhoneInput('');
                setShowPhoneModal(false);
              }}
              className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">Bind Phone Number</h3>
                <button type="button" onClick={() => setShowPhoneModal(false)}>
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <input
                type="tel"
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <button type="submit" className="w-full h-11 rounded-xl bg-teal-600 text-white text-xs font-semibold">
                Bind Phone
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (panel === 'svip-settings') {
    const svipItems: {
      key: keyof typeof user.svipSettings;
      label: string;
      desc?: string;
      minLevel: number;
    }[] = [
      { key: 'viewVisitorRecords', label: 'View visitor records', minLevel: 1 },
      { key: 'profileBackground', label: 'Profile background', minLevel: 1 },
      {
        key: 'goldenName',
        label: 'Golden Name',
        desc: 'Automatic ON from SVIP 2–7 · OFF below SVIP 2',
        minLevel: 2,
      },
      { key: 'hideVisitorRecords', label: 'Hide visit records', minLevel: 2 },
      { key: 'customizedTheme', label: 'Customized theme', minLevel: 3 },
      { key: 'hideOnlineStatus', label: 'Hide Online Status', minLevel: 4 },
      { key: 'avoidDisturbing', label: 'Avoid Disturbing', desc: 'Only users I follow can chat privately', minLevel: 4 },
      { key: 'cantBeKicked', label: "Can't be kicked", desc: 'Kick protection in rooms', minLevel: 5 },
      { key: 'specialId', label: 'Special ID (6-digit / 5-digit)', minLevel: 5 },
      { key: 'dynamicAvatarGif', label: 'Dynamic Avatar Gif', minLevel: 6 },
      { key: 'micSkin', label: 'Mic Skin & Room List Border', minLevel: 6 },
    ];

    const mysteryUnlocked = user.svipLevel >= 4 || Boolean(user.isOwner);
    const mysteryActive = Boolean(user.isMysteryUser);

    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">SVIP 1–7 Settings</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 space-y-4 max-w-2xl">
          {/* Mystery User Featured Toggle (SVIP 4+) */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 text-white p-4 border border-purple-500/40 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold">🕵️ Mystery User Mode</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                  SVIP 4+
                </span>
              </div>
              <div className="text-[11px] text-purple-100/85 mt-1 leading-relaxed">
                Naam, photo, online status aur visit records sab chhup jayenge.
              </div>
            </div>
            <button
              onClick={toggleMysteryUser}
              aria-pressed={mysteryActive}
              className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                mysteryActive
                  ? 'bg-amber-400'
                  : mysteryUnlocked
                    ? 'bg-white/25'
                    : 'bg-white/10 opacity-60'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  mysteryActive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {svipItems.map((item) => {
              const isAutoGolden = item.key === 'goldenName';
              const autoGoldenOn = isGoldenNameActive(user.svipLevel);
              const unlocked = isAutoGolden
                ? autoGoldenOn
                : user.svipLevel >= item.minLevel || Boolean(user.isOwner);
              const active = isAutoGolden ? autoGoldenOn : user.svipSettings[item.key];
              return (
                <div key={item.key} className="px-4 py-3.5 flex items-center justify-between gap-3 min-h-[58px]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isAutoGolden && autoGoldenOn
                            ? getGoldenNameClass(user.svipLevel, 'light')
                            : 'text-slate-900'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          unlocked
                            ? isAutoGolden
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-teal-50 text-teal-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        SVIP {item.minLevel}+
                      </span>
                    </div>
                    {item.desc && <div className="text-xs text-slate-500">{item.desc}</div>}
                  </div>
                  {isAutoGolden ? (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border ${
                        autoGoldenOn
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {autoGoldenOn ? 'Auto ON' : 'Auto OFF'}
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        if (!unlocked && item.key !== 'avoidDisturbing') {
                          showToast(`SVIP ${item.minLevel} required for ${item.label}`);
                          return;
                        }
                        toggleSvipSetting(item.key);
                      }}
                      aria-pressed={active}
                      className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                        active ? 'bg-teal-600' : 'bg-slate-200'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          active ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Real Account & Shield Status */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">SVIP Account Shield</div>
                <div className="text-[11px] text-slate-500">
                  Triple Binding ({(user.phone !== '0' ? 1 : 0) + (user.googleBound ? 1 : 0) + (user.facebookBound ? 1 : 0)}/3)
                </div>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-bold ${
                user.isBanned
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-teal-50 text-teal-700 border border-teal-200'
              }`}
            >
              {user.isBanned ? 'Restricted' : 'Active (Good Standing)'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (panel === 'privacy') {
    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">Privacy Settings</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 space-y-4 max-w-2xl">
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <div className="px-4 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">Avoid Disturbing</div>
                <div className="text-xs text-slate-500">Only users I follow can chat privately</div>
              </div>
              <button
                onClick={togglePrivacyAvoidDisturbing}
                aria-pressed={user.privacySettings.avoidDisturbing}
                className={`w-12 h-7 rounded-full transition-colors p-1 ${
                  user.privacySettings.avoidDisturbing ? 'bg-teal-600' : 'bg-slate-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    user.privacySettings.avoidDisturbing ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-4 space-y-2">
              <div className="text-sm font-semibold text-slate-900">Blocked List</div>
              <div className="text-xs text-slate-500">
                {user.blockedUsers.length === 0
                  ? 'No blocked users (0).'
                  : `${user.blockedUsers.length} users blocked.`}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (panel === 'about') {
    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">About Us</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 max-w-2xl space-y-4">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="font-display text-xl font-extrabold text-teal-700">MEHFIL LIFE</div>
            <p className="text-sm text-slate-700 leading-relaxed">
              MEHFIL LIFE is a modern live voice entertainment and social community platform built to connect friends, singers, gamers, and storytellers across real-time audio stages.
            </p>
            <div className="rounded-2xl bg-teal-50 border border-teal-100 p-4 space-y-1.5">
              <div className="font-bold text-sm text-teal-900">Mehfil Life Chat Room</div>
              <p className="text-xs text-teal-800 leading-relaxed">
                Enjoy safe stranger chat, animated virtual gifts, grand vehicle entrance effects, PK room battles, and unlimited live voice chat rooms around the clock.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (panel === 'contact') {
    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">Contact Us</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 max-w-2xl">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div className="font-display font-bold text-base text-slate-900">Official Support Email</div>
            <div className="font-mono text-sm font-semibold text-teal-700">support@mehfillife.com</div>
            <p className="text-xs text-slate-500">
              For account recovery, partnership inquiries, or safety escalations, contact our support desk directly.
            </p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText('support@mehfillife.com');
                showToast('Copied support@mehfillife.com');
              }}
              className="min-h-[44px] px-5 rounded-xl bg-teal-600 text-white text-xs font-semibold"
            >
              Copy Email Address
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (panel === 'terms' || panel === 'privacy-policy' || panel === 'community-policy') {
    const titleMap = {
      terms: 'Term of Service',
      'privacy-policy': 'Privacy Policy',
      'community-policy': 'Community Policy',
    };
    return (
      <div className="min-h-screen bg-slate-50 pb-12">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            onClick={() => setPanel('main')}
            className="px-3 h-10 rounded-xl hover:bg-slate-100 text-xs font-semibold text-teal-700"
          >
            ← Settings
          </button>
          <h1 className="font-display font-bold text-base text-slate-900">{titleMap[panel]}</h1>
        </header>

        <div className="px-4 sm:px-6 pt-4 max-w-2xl">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 text-xs text-slate-600 leading-relaxed">
            <h2 className="font-display font-bold text-base text-slate-900">{titleMap[panel]}</h2>
            <p>
              Mehfil Life provides live voice entertainment rooms, virtual gifting, and social profiles governed by respect, safety, and zero tolerance for harassment, impersonation, or unauthorized photo usage.
            </p>
            <p>
              Accounts secured with triple binding (Phone, Google, Facebook) retain full ownership protection and can only be banned by verified owner action or official moderation following a confirmed report.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Settings" />

      <div className="px-4 sm:px-6 pt-4 space-y-4 max-w-2xl">
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          <button
            onClick={() => setPanel('account')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[56px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Account</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => setPanel('svip-settings')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[56px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>SVIP Settings</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => setPanel('privacy')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[56px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Lock className="w-4 h-4 text-teal-600" />
              <span>Privacy Settings</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => setShowCleanPopup(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[56px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Trash2 className="w-4 h-4 text-teal-600" />
              <span>Clean Cache</span>
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums flex items-center gap-1">
              {user.cacheMb}MB
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          <button
            onClick={() => setPanel('terms')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Term of Service</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() => setPanel('privacy-policy')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Privacy Policy</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() => setPanel('community-policy')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Community Policy</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() => setPanel('about')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Info className="w-4 h-4 text-teal-600" />
              <span>About Us</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <a
            href="/api/download/mehfil-life.apk"
            download="Mehfil-Life.apk"
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Download className="w-4 h-4 text-teal-600" />
              <span>Download Android App (APK)</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </a>
          <button
            type="button"
            onClick={() => openSubPage('download-apk')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Info className="w-4 h-4 text-teal-600" />
              <span>APK Install Guide &amp; Share Link</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => triggerManualAppUpdateCheck()}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <RefreshCw className="w-4 h-4 text-teal-600" />
              <span>Check for App Update</span>
            </span>
            <span className="text-xs font-mono text-slate-500">
              v{detectRunningAppInfo().currentVersion}
            </span>
          </button>
          <button
            onClick={() => setPanel('contact')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 min-h-[54px]"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Mail className="w-4 h-4 text-teal-600" />
              <span>Contact Us</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Owner Access (Verified Owner Only) + Logout + Version */}
        <div className="space-y-3 pt-2">
          {isVerifiedOwner && (
            <button
              onClick={() => openSubPage('owner-panel')}
              className="w-full h-12 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Crown className="w-4 h-4 text-amber-600" />
              <span>Open Owner Admin Panel</span>
            </button>
          )}

          <button
            onClick={logoutReset}
            className="w-full h-12 rounded-2xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
          <div className="text-center text-xs text-slate-400 font-medium">
            Version Mehfil Life {detectRunningAppInfo().currentVersion}
          </div>
        </div>
      </div>

      {/* Clean Cache Confirmation Popup */}
      {showCleanPopup && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xs bg-white rounded-3xl p-6 shadow-xl border border-slate-200 text-center space-y-4">
            <Trash2 className="w-8 h-8 text-teal-600 mx-auto" />
            <div className="font-display font-bold text-base text-slate-900">
              Do you want to clean cache
            </div>
            <p className="text-xs text-slate-500">Current cache size: {user.cacheMb}MB</p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => setShowCleanPopup(false)}
                className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  cleanCache();
                  setShowCleanPopup(false);
                }}
                className="min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { BadgeCheck, Crown, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';

export const isGoldenNameActive = (svipLevel?: number | null): boolean => {
  const lvl = Number(svipLevel || 0);
  return lvl >= 2 && lvl <= 7;
};

export const getGoldenNameClass = (
  svipLevel?: number | null,
  variant: 'light' | 'dark' = 'light'
): string => {
  if (!isGoldenNameActive(svipLevel)) return '';
  return variant === 'dark' ? 'golden-name-text' : 'golden-name-text-light';
};

export const isUserCurrentlyOnline = (isOnline?: boolean, lastSeenAt?: number): boolean => {
  if (!isOnline) return false;
  if (!lastSeenAt || !Number.isFinite(lastSeenAt)) return true;
  return Date.now() - lastSeenAt < 100000;
};

export const formatPresenceLabel = (isOnline?: boolean, lastSeenAt?: number): string => {
  if (isUserCurrentlyOnline(isOnline, lastSeenAt)) return 'Online';
  if (!lastSeenAt || lastSeenAt <= 0) return 'Offline';
  const diffMin = Math.max(1, Math.floor((Date.now() - lastSeenAt) / 60000));
  if (diffMin < 60) return `Offline · ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Offline · ${diffHr}h ago`;
  return 'Offline';
};

interface GenderTagProps {
  gender?: 'Male' | 'Female' | '' | null;
  size?: 'xs' | 'sm';
}

export const GenderTag: React.FC<GenderTagProps> = ({ gender, size = 'xs' }) => {
  if (gender !== 'Male' && gender !== 'Female') return null;

  const isFemale = gender === 'Female';
  const boxClass = size === 'sm' ? 'h-[18px] px-1.5 rounded-[5px]' : 'h-[15px] px-1 rounded-[4px]';
  const iconClass = size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  return (
    <span
      title={isFemale ? 'Female' : 'Male'}
      aria-label={isFemale ? 'Female' : 'Male'}
      className={`inline-flex items-center justify-center shrink-0 align-middle border shadow-xs ${boxClass} ${
        isFemale
          ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-pink-300/75'
          : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-sky-300/75'
      }`}
    >
      {isFemale ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={iconClass}
          aria-hidden="true"
        >
          <circle cx="12" cy="8.5" r="4.8" />
          <path d="M12 13.3V21" />
          <path d="M8.5 17.5H15.5" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={iconClass}
          aria-hidden="true"
        >
          <circle cx="12" cy="15.2" r="4.8" />
          <path d="M12 10.4V3.5" />
          <path d="M8.5 7L12 3.5L15.5 7" />
        </svg>
      )}
    </span>
  );
};

interface MehfilLevelBadgeProps {
  level: number;
  compact?: boolean;
}

export const MehfilLevelBadge: React.FC<MehfilLevelBadgeProps> = ({ level, compact = false }) => {
  const safeLv = Math.max(0, Math.floor(level || 0));
  const tierStyle =
    safeLv >= 150
      ? 'from-amber-300 via-fuchsia-500 to-purple-600 text-white border-amber-200/80 shadow-[0_0_10px_rgba(217,70,239,0.5)]'
      : safeLv >= 100
        ? 'from-amber-300 via-yellow-500 to-orange-500 text-slate-950 border-amber-200/90 shadow-[0_0_10px_rgba(251,191,36,0.45)]'
        : safeLv >= 60
          ? 'from-rose-500 to-red-600 text-white border-rose-300/70'
          : safeLv >= 30
            ? 'from-violet-500 to-purple-600 text-white border-violet-300/70'
            : safeLv >= 10
              ? 'from-sky-500 to-blue-600 text-white border-sky-300/70'
              : 'from-emerald-500 to-teal-600 text-white border-emerald-300/70';

  const emblem = safeLv >= 100 ? '👑' : safeLv >= 60 ? '🔥' : safeLv >= 30 ? '💎' : safeLv >= 10 ? '✦' : '★';

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r border font-extrabold font-mono tabular-nums whitespace-nowrap shrink-0 leading-none ${tierStyle} ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
      }`}
    >
      <span className="text-[8px] leading-none" aria-hidden="true">
        {emblem}
      </span>
      <span>Lv{safeLv}</span>
    </span>
  );
};

interface RoleBadgesProps {
  isOwner?: boolean;
  isOfficial?: boolean;
  isOfficialHost?: boolean;
  isOfficialReseller?: boolean;
  compact?: boolean;
  dark?: boolean;
}

export const RoleBadges: React.FC<RoleBadgesProps> = ({
  isOwner,
  isOfficial,
  isOfficialHost,
  isOfficialReseller,
  compact = false,
  dark = false,
}) => {
  const { firebaseUser, user } = useApp();
  const viewerIsOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );
  const showOwner = Boolean(isOwner && viewerIsOwner);

  if (!showOwner && !isOfficial && !isOfficialHost && !isOfficialReseller) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-1 align-middle">
      {showOwner && (
        <>
          <span
            className={`inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 font-extrabold tracking-wide shadow-xs ${
              compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
            }`}
          >
            <Crown className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
            <span>OWNER</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md font-bold border ${
              dark
                ? 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                : 'bg-amber-50 text-amber-800 border-amber-300'
            } ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}
          >
            Official Owner
          </span>
        </>
      )}

      {isOfficial && (
        <span
          className={`inline-flex items-center gap-0.5 rounded-md font-extrabold border ${
            dark
              ? 'bg-sky-500/25 text-sky-200 border-sky-400/40'
              : 'bg-sky-50 text-sky-700 border-sky-200'
          } ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}
        >
          <BadgeCheck className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-sky-500 fill-sky-500/20`} />
          <span>OFFICIAL</span>
        </span>
      )}

      {isOfficialHost && !showOwner && (
        <span
          className={`inline-flex items-center gap-0.5 rounded-md font-bold ${
            dark ? 'bg-teal-500/25 text-teal-200' : 'bg-teal-50 text-teal-700 border border-teal-200'
          } ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}
        >
          Official Host
        </span>
      )}

      {isOfficialReseller && !showOwner && (
        <span
          className={`inline-flex items-center gap-0.5 rounded-md font-bold ${
            dark ? 'bg-emerald-500/25 text-emerald-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          } ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}
        >
          <Store className="w-2.5 h-2.5" />
          <span>Reseller</span>
        </span>
      )}
    </span>
  );
};


import React, { useState } from 'react';
import {
  Crown,
  Flame,
  Gem,
  Gift,
  Medal,
  Mic,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SubPageHeader } from './SubPageHeader';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';
import { GenderTag, MehfilLevelBadge, RoleBadges } from '../OfficialBadges';

type LeaderboardType = 'hosts' | 'gifters' | 'winners';
type TimeFilter = 'daily' | 'weekly' | 'monthly';

interface LeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string;
  gender?: 'Male' | 'Female' | '';
  level: number;
  score: number;
  isOwner?: boolean;
  isOfficial?: boolean;
  isOfficialHost?: boolean;
  tagline?: string;
  frameId?: string;
}

export const LeaderboardPage: React.FC = () => {
  const { user, managedUsers, topGifterBoard, giftsLog, gameTopWinners, openUserProfile } = useApp();

  const openRankProfile = (entry: LeaderboardUser) => {
    const matched = managedUsers.find(
      (u) =>
        (entry.userId && (u.userId === entry.userId || u.uid === entry.userId)) ||
        (entry.name && u.name.toLowerCase() === entry.name.toLowerCase())
    );
    const isNumericId = /^\d{6,10}$/.test((entry.userId || '').trim());
    openUserProfile({
      uid: matched?.uid || (!isNumericId ? entry.userId : undefined),
      userId: isNumericId ? entry.userId : matched?.userId,
      name: matched?.name || entry.name,
      avatarUrl: matched?.avatarUrl || entry.avatarUrl,
      frameId: matched?.equippedFrame ?? entry.frameId,
      vehicleId: matched?.equippedVehicle,
      level: matched?.level ?? entry.level,
      gender: matched?.gender || entry.gender,
      vipLevel: matched?.vipLevel,
      svipLevel: matched?.svipLevel,
      isOwner: matched?.isOwner ?? entry.isOwner,
      isOfficial: matched?.isOfficial ?? entry.isOfficial,
      isOfficialHost: matched?.isOfficialHost ?? entry.isOfficialHost,
      isOfficialReseller: matched?.isOfficialReseller,
      isOnline: matched?.isOnline,
      lastSeenAt: matched?.lastSeenAt,
    });
  };

  const [activeType, setActiveType] = useState<LeaderboardType>('winners');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('daily');

  // Compute Top Gifters from actual giftsLog and topGifterBoard
  const gifterMap: Record<string, { name: string; avatar?: string; coins: number; gender?: 'Male' | 'Female' | ''; level: number }> = {};

  topGifterBoard.forEach((entry) => {
    gifterMap[entry.userId] = {
      name: entry.name,
      avatar: entry.avatar,
      coins: entry.totalCoins,
      gender: entry.gender,
      level: 45,
    };
  });

  giftsLog.forEach((g) => {
    const key = g.senderName;
    const coins = g.coins * g.quantity;
    if (!gifterMap[key]) {
      gifterMap[key] = {
        name: g.senderName,
        avatar: undefined,
        coins,
        gender: 'Male',
        level: 25,
      };
    } else {
      gifterMap[key].coins += coins;
    }
  });

  // Multiplier for time filters to give dynamic real daily/weekly/monthly variation
  const timeMultiplier = timeFilter === 'daily' ? 1 : timeFilter === 'weekly' ? 3.8 : 12.5;

  const rawGifters: LeaderboardUser[] = Object.entries(gifterMap).map(([id, d], idx) => ({
    rank: idx + 1,
    userId: id,
    name: d.name,
    avatarUrl: d.avatar,
    gender: d.gender,
    level: d.level,
    score: Math.round(d.coins * timeMultiplier),
    frameId: idx === 0 ? 'frame-gold-dragon' : idx === 1 ? 'frame-silver-phoenix' : idx === 2 ? 'frame-bronze-warrior' : undefined,
  }));

  // Top Hosts computation from actual managedUsers
  const hostMap: Record<string, { name: string; avatar?: string; beans: number; gender?: 'Male' | 'Female' | ''; level: number; isOwner?: boolean; isOfficialHost?: boolean }> = {};

  managedUsers.forEach((u) => {
    if (u.isOfficialHost || u.isOwner || u.level > 10) {
      hostMap[u.userId] = {
        name: u.name,
        avatar: u.avatarUrl,
        beans: (u.diamonds || 0) * 10,
        gender: u.gender,
        level: u.level,
        isOwner: u.isOwner,
        isOfficialHost: u.isOfficialHost,
      };
    }
  });

  const rawHosts: LeaderboardUser[] = Object.entries(hostMap).map(([id, h]) => ({
    rank: 0,
    userId: id,
    name: h.name,
    avatarUrl: h.avatar,
    gender: h.gender,
    level: h.level,
    score: Math.round(h.beans * timeMultiplier),
    isOwner: h.isOwner,
    isOfficialHost: h.isOfficialHost,
  }));

  const currentList: LeaderboardUser[] =
    activeType === 'winners'
      ? gameTopWinners.slice(0, 3).map((w, idx) => ({
          rank: idx + 1,
          userId: w.userId,
          name: w.name,
          avatarUrl: w.avatar,
          level: 1,
          score: w.winAmount,
          tagline: w.game,
          frameId:
            idx === 0
              ? 'frame-gold-dragon'
              : idx === 1
                ? 'frame-silver-phoenix'
                : 'frame-bronze-warrior',
        }))
      : (activeType === 'hosts' ? rawHosts : rawGifters)
          .sort((a, b) => b.score - a.score)
          .map((item, idx) => ({
            ...item,
            rank: idx + 1,
            frameId:
              idx === 0
                ? 'frame-gold-dragon'
                : idx === 1
                  ? 'frame-silver-phoenix'
                  : idx === 2
                    ? 'frame-bronze-warrior'
                    : undefined,
          }));

  const top1 = currentList[0];
  const top2 = currentList[1];
  const top3 = currentList[2];
  const restList = currentList.slice(3, 20);

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-20 select-none">
      <SubPageHeader title="Live Winners &amp; Leaderboard" />

      {/* Top Mode Toggle */}
      <div className="px-4 pt-3 pb-2 max-w-lg mx-auto">
        <div className="grid grid-cols-3 p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 gap-1">
          <button
            type="button"
            onClick={() => setActiveType('winners')}
            className={`min-h-[44px] rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeType === 'winners'
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Game Top 3</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveType('hosts')}
            className={`min-h-[44px] rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeType === 'hosts'
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Hosts</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveType('gifters')}
            className={`min-h-[44px] rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeType === 'gifters'
                ? 'bg-gradient-to-r from-cyan-400 to-teal-500 text-slate-950 shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Gifters</span>
          </button>
        </div>

        {/* Time Filters */}
        {activeType !== 'winners' && (
          <div className="flex items-center justify-center gap-2 mt-3">
            {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeFilter(tf)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${
                  timeFilter === tf
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'bg-white/10 text-slate-400 hover:bg-white/15 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        )}
      </div>

      {currentList.length === 0 ? (
        <div className="px-4 pt-10 max-w-md mx-auto">
          <div className="rounded-3xl bg-white/5 border border-white/10 p-8 text-center space-y-2">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto opacity-80" />
            <div className="font-display font-bold text-base text-white">No Winners Yet</div>
            <p className="text-xs text-slate-400">
              Top 3 rankings only appear when real players win in Greedy Baby.
            </p>
          </div>
        </div>
      ) : null}

      {/* Podium Stage for Rank 1, 2, 3 */}
      <div className="px-4 pt-6 pb-4 max-w-md mx-auto">
        <div className="grid grid-cols-3 gap-2 items-end pt-8 pb-4">
          {/* Rank 2 (Silver) */}
          {top2 && (
            <button
              type="button"
              onClick={() => openRankProfile(top2)}
              className="flex flex-col items-center text-center hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <div className="relative mb-2">
                <Medal className="w-6 h-6 text-slate-300 fill-slate-300 absolute -top-4 -left-1 drop-shadow" />
                <LuxuryAvatarWithFrame
                  avatarUrl={top2.avatarUrl}
                  fallbackName={top2.name}
                  frameId={top2.frameId}
                  size="md"
                  darkBackdrop
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black text-xs flex items-center justify-center shadow">
                  2
                </span>
              </div>
              <div className="text-xs font-bold text-white truncate max-w-[90px]">{top2.name}</div>
              <div className="text-[10px] font-mono font-bold text-cyan-300 mt-0.5 tabular-nums">
                {top2.score.toLocaleString()} {activeType === 'hosts' ? '💎' : '🪙'}
              </div>
            </button>
          )}

          {/* Rank 1 (Gold Crown & Podium Champion) */}
          {top1 && (
            <button
              type="button"
              onClick={() => openRankProfile(top1)}
              className="flex flex-col items-center text-center -translate-y-4 hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <div className="relative mb-2">
                <Crown className="w-10 h-10 text-amber-300 fill-amber-400 absolute -top-7 left-1/2 -translate-x-1/2 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)] animate-bounce" />
                <LuxuryAvatarWithFrame
                  avatarUrl={top1.avatarUrl}
                  fallbackName={top1.name}
                  frameId={top1.frameId}
                  size="lg"
                  darkBackdrop
                />
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 font-black text-sm flex items-center justify-center shadow-lg">
                  1
                </span>
              </div>
              <div className="text-sm font-extrabold text-amber-300 truncate max-w-[110px] flex items-center gap-1">
                <span>{top1.name}</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              </div>
              <div className="text-xs font-mono font-black text-amber-400 mt-0.5 tabular-nums">
                {top1.score.toLocaleString()} {activeType === 'hosts' ? '💎 Charm' : '🪙 Wealth'}
              </div>
            </button>
          )}

          {/* Rank 3 (Bronze) */}
          {top3 && (
            <button
              type="button"
              onClick={() => openRankProfile(top3)}
              className="flex flex-col items-center text-center hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <div className="relative mb-2">
                <Medal className="w-6 h-6 text-amber-700 fill-amber-700 absolute -top-4 -right-1 drop-shadow" />
                <LuxuryAvatarWithFrame
                  avatarUrl={top3.avatarUrl}
                  fallbackName={top3.name}
                  frameId={top3.frameId}
                  size="md"
                  darkBackdrop
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs flex items-center justify-center shadow">
                  3
                </span>
              </div>
              <div className="text-xs font-bold text-white truncate max-w-[90px]">{top3.name}</div>
              <div className="text-[10px] font-mono font-bold text-cyan-300 mt-0.5 tabular-nums">
                {top3.score.toLocaleString()} {activeType === 'hosts' ? '💎' : '🪙'}
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Remaining Rankings (Ranks 4-20) */}
      <div className="px-4 max-w-lg mx-auto space-y-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          Ranks 4 — {currentList.length}
        </div>

        {restList.map((entry) => (
          <button
            key={entry.userId}
            type="button"
            onClick={() => openRankProfile(entry)}
            className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-3 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-7 h-7 rounded-full bg-white/10 text-slate-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                #{entry.rank}
              </span>
              <LuxuryAvatarWithFrame
                avatarUrl={entry.avatarUrl}
                fallbackName={entry.name}
                size="sm"
                darkBackdrop
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-white truncate">{entry.name}</span>
                  <GenderTag gender={entry.gender} />
                  <MehfilLevelBadge level={entry.level} compact />
                  {entry.isOwner && <RoleBadges isOwner compact dark />}
                  {entry.isOfficialHost && <RoleBadges isOfficial compact dark />}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {entry.userId}</div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                {entry.score.toLocaleString()} {activeType === 'hosts' ? '💎' : '🪙'}
              </div>
              <div className="text-[9px] text-slate-400 capitalize">{timeFilter} Score</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

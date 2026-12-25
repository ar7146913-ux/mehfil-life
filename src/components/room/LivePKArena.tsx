import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Crown,
  Flame,
  Gift,
  RefreshCw,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { MehfilLevelBadge } from '../OfficialBadges';

export const PK_PUNISHMENTS = [
  '🎤 Sing a song on mic for 1 minute',
  '💪 Do 10 squats or pushups live',
  '🐱 Draw cat whiskers / mustache with lipstick',
  '📎 Put clothes clip on ear for 2 minutes',
  '🥛 Drink a full glass of water without stopping',
  '😂 Say "I lost to the Winner" 10 times quickly',
  '💃 Do a 30-second funny victory dance',
];

export interface PKMatchState {
  active: boolean;
  challengerName: string;
  challengerAvatar?: string;
  challengerLevel: number;
  hostScore: number;
  challengerScore: number;
  secondsLeft: number;
  winner: 'host' | 'challenger' | 'tie' | null;
  punishment?: string;
}

interface LivePKArenaProps {
  pk: PKMatchState;
  hostName: string;
  hostAvatar?: string;
  hostLevel: number;
  onTick: () => void;
  onBoostSide: (side: 'host' | 'challenger', points: number) => void;
  onEndPK: () => void;
}

export const LivePKArena: React.FC<LivePKArenaProps> = ({
  pk,
  hostName,
  hostAvatar,
  hostLevel,
  onTick,
  onBoostSide,
  onEndPK,
}) => {
  useEffect(() => {
    if (!pk.active || pk.secondsLeft <= 0) return;
    const t = setInterval(onTick, 1000);
    return () => clearInterval(t);
  }, [pk.active, pk.secondsLeft, onTick]);

  if (!pk.active) return null;

  const total = Math.max(1, pk.hostScore + pk.challengerScore);
  const hostPercent =
    pk.hostScore === 0 && pk.challengerScore === 0
      ? 50
      : Math.min(92, Math.max(8, Math.round((pk.hostScore / total) * 100)));

  const mins = String(Math.floor(pk.secondsLeft / 60)).padStart(2, '0');
  const secs = String(pk.secondsLeft % 60).padStart(2, '0');

  const winnerName =
    pk.winner === 'host' ? hostName : pk.winner === 'challenger' ? pk.challengerName : null;
  const loserName =
    pk.winner === 'host' ? pk.challengerName : pk.winner === 'challenger' ? hostName : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="mx-1 rounded-2xl bg-slate-950/95 border border-white/20 overflow-hidden shadow-2xl backdrop-blur-md"
    >
      {/* Top PK Timer Header */}
      <div className="px-3 py-1.5 bg-gradient-to-r from-sky-600/40 via-slate-900 to-rose-600/40 border-b border-white/10 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-extrabold text-sky-300">
          <Swords className="w-3.5 h-3.5 text-amber-400" />
          <span>MEHFIL 5-MIN PK BATTLE</span>
        </div>

        <div className="flex items-center gap-1 px-3 py-0.5 rounded-full bg-black/60 border border-amber-400/50 font-mono font-black text-amber-300 tabular-nums">
          <Timer className="w-3 h-3 text-amber-400 animate-pulse" />
          <span>{pk.secondsLeft > 0 ? `${mins}:${secs}` : 'PK FINISHED'}</span>
        </div>

        <button
          type="button"
          onClick={onEndPK}
          aria-label="End PK match"
          className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Split Screen Challengers */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-3 relative">
        {/* Left: Host Blue Side */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <div className={`w-14 h-14 rounded-full p-0.5 ${pk.winner === 'host' ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.8)]' : 'bg-gradient-to-tr from-sky-400 to-blue-600 shadow-[0_0_16px_rgba(56,189,248,0.6)]'}`}>
              <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
                {hostAvatar ? (
                  <img
                    src={hostAvatar}
                    alt={hostName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-sky-300" />
                )}
              </div>
            </div>
            {pk.winner === 'host' && (
              <Crown className="w-6 h-6 text-amber-300 fill-amber-400 absolute -top-3 left-1/2 -translate-x-1/2 drop-shadow animate-bounce" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate flex items-center gap-1">
              <span>{hostName}</span>
              {pk.winner === 'host' && <span className="text-[10px] text-amber-400 font-bold">WIN</span>}
            </div>
            <div className="mt-0.5 flex items-center gap-1">
              <MehfilLevelBadge level={hostLevel} compact />
            </div>
          </div>
        </div>

        {/* Center VS Lightning Bolt */}
        <motion.div
          animate={{ scale: [1, 1.18, 1], rotate: [0, -5, 5, 0] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 border border-white/60 flex items-center justify-center shadow-[0_0_22px_rgba(251,191,36,0.9)] shrink-0"
        >
          <Zap className="w-5 h-5 text-slate-950 fill-slate-950" />
        </motion.div>

        {/* Right: Challenger Red Side */}
        <div className="flex items-center justify-end gap-2 min-w-0 text-right">
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate flex items-center justify-end gap-1">
              {pk.winner === 'challenger' && <span className="text-[10px] text-amber-400 font-bold">WIN</span>}
              <span>{pk.challengerName}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1">
              <MehfilLevelBadge level={pk.challengerLevel} compact />
            </div>
          </div>
          <div className="relative shrink-0">
            <div className={`w-14 h-14 rounded-full p-0.5 ${pk.winner === 'challenger' ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.8)]' : 'bg-gradient-to-tr from-rose-500 to-red-600 shadow-[0_0_16px_rgba(244,63,94,0.6)]'}`}>
              <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
                {pk.challengerAvatar ? (
                  <img
                    src={pk.challengerAvatar}
                    alt={pk.challengerName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Flame className="w-6 h-6 text-rose-300" />
                )}
              </div>
            </div>
            {pk.winner === 'challenger' && (
              <Crown className="w-6 h-6 text-amber-300 fill-amber-400 absolute -top-3 left-1/2 -translate-x-1/2 drop-shadow animate-bounce" />
            )}
          </div>
        </div>
      </div>

      {/* Red vs Blue PK Tug-of-War Progress Bar */}
      <div className="px-3 pb-3 space-y-2">
        <div className="relative h-7 rounded-full bg-rose-600 overflow-hidden border border-white/25 flex items-center">
          <motion.div
            animate={{ width: `${hostPercent}%` }}
            transition={{ type: 'spring', stiffness: 160, damping: 20 }}
            className="h-full bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400 relative"
          >
            <span className="absolute right-0 top-0 bottom-0 w-2 bg-white shadow-[0_0_14px_#ffffff]" />
          </motion.div>

          <div className="absolute inset-0 px-3 flex items-center justify-between text-xs font-mono font-black text-white tabular-nums drop-shadow">
            <span className="flex items-center gap-1">
              <span>{pk.hostScore.toLocaleString()}</span>
              <Gift className="w-3 h-3 text-cyan-200" />
            </span>
            <span className="flex items-center gap-1">
              <Gift className="w-3 h-3 text-rose-200" />
              <span>{pk.challengerScore.toLocaleString()}</span>
            </span>
          </div>
        </div>

        {/* Winner Banner + Loser Punishment */}
        {pk.winner ? (
          <div className="space-y-2 pt-1">
            <div className="py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400/30 via-yellow-400/25 to-amber-500/30 border border-amber-300/50 flex items-center justify-center gap-2 text-xs font-black text-amber-200">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>
                {pk.winner === 'tie'
                  ? '⚔️ PK DRAW! Both Hosts Tied with Equal Gifts!'
                  : `🏆 ${winnerName} WINS THE PK BATTLE!`}
              </span>
            </div>

            {/* Loser Punishment Box */}
            {loserName && (
              <div className="p-3 rounded-2xl bg-rose-950/70 border border-rose-500/40 text-xs space-y-1 text-center">
                <div className="font-bold text-rose-300 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Loser Punishment (ہارنے والے کی سزا):</span>
                </div>
                <div className="font-extrabold text-white text-sm">
                  {pk.punishment || PK_PUNISHMENTS[0]}
                </div>
                <div className="text-[10px] text-slate-300">
                  {loserName} must perform this punishment live for viewers!
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <button
              type="button"
              onClick={() => onBoostSide('host', 200)}
              className="flex-1 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/35 text-sky-200 font-bold transition-colors flex items-center justify-center gap-1"
            >
              <span>⚡ Cheer {hostName} (+200)</span>
            </button>
            <button
              type="button"
              onClick={() => onBoostSide('challenger', 200)}
              className="flex-1 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-200 font-bold transition-colors flex items-center justify-center gap-1"
            >
              <span>🔥 Cheer {pk.challengerName} (+200)</span>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

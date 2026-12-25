import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Flame,
  Rocket,
  ShieldAlert,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GenderTag, RoleBadges } from '../OfficialBadges';

export interface RocketGameLevel {
  id: number;
  name: string;
  badge: string;
  price: number;
  color: string;
  glowColor: string;
  iconBg: string;
  description: string;
  fuelBonus: number;
}

export const ROCKET_GAME_LEVELS: RocketGameLevel[] = [
  {
    id: 1,
    name: 'LV.1 Green Rocket',
    badge: 'Standard',
    price: 3000000,
    color: 'from-emerald-400 via-teal-500 to-green-600',
    glowColor: 'shadow-[0_0_30px_rgba(16,185,129,0.7)]',
    iconBg: 'bg-emerald-500 text-slate-950',
    description: 'Entry level green atmospheric propulsion rocket.',
    fuelBonus: 15,
  },
  {
    id: 2,
    name: 'LV.2 Golden Rocket',
    badge: 'Luxury',
    price: 7000000,
    color: 'from-amber-300 via-yellow-400 to-orange-500',
    glowColor: 'shadow-[0_0_35px_rgba(251,191,36,0.8)]',
    iconBg: 'bg-amber-400 text-slate-950',
    description: 'Luxury gold-plated booster for orbital velocity.',
    fuelBonus: 30,
  },
  {
    id: 3,
    name: 'LV.3 Red Rocket',
    badge: 'Inferno',
    price: 14000000,
    color: 'from-rose-500 via-red-600 to-orange-700',
    glowColor: 'shadow-[0_0_40px_rgba(244,63,94,0.85)]',
    iconBg: 'bg-rose-500 text-white',
    description: 'High-thrust red plasma combustion thruster.',
    fuelBonus: 50,
  },
  {
    id: 4,
    name: 'LV.4 Gold Purple Rocket',
    badge: 'Epic',
    price: 30000000,
    color: 'from-fuchsia-500 via-purple-600 to-amber-400',
    glowColor: 'shadow-[0_0_45px_rgba(217,70,239,0.9)]',
    iconBg: 'bg-purple-600 text-amber-200',
    description: 'Epic royal purple and gold stellar cruiser.',
    fuelBonus: 80,
  },
  {
    id: 5,
    name: 'LV.5 Blue Silver Rocket',
    badge: 'Mythic',
    price: 60000000,
    color: 'from-cyan-400 via-blue-600 to-slate-200',
    glowColor: 'shadow-[0_0_50px_rgba(56,189,248,0.95)]',
    iconBg: 'bg-cyan-500 text-slate-950',
    description: 'Mythic silver-titanium deep space explorer.',
    fuelBonus: 120,
  },
  {
    id: 6,
    name: 'LV.6 Green Gold Biggest Rocket',
    badge: 'Supreme',
    price: 100000000,
    color: 'from-emerald-300 via-amber-400 to-emerald-600',
    glowColor: 'shadow-[0_0_60px_rgba(52,211,153,1)]',
    iconBg: 'bg-gradient-to-r from-emerald-400 to-amber-400 text-slate-950',
    description: 'Supreme galactic mega flagship with unlimited fuel burn.',
    fuelBonus: 200,
  },
];

export interface RocketLeaderEntry {
  rank: number;
  name: string;
  userId: string;
  avatar?: string;
  gender?: 'Male' | 'Female' | '';
  rocketName: string;
  coinsContributed: number;
  rewardCoins: number;
}

export const RocketGamePage: React.FC = () => {
  const { user, goBack, showToast, openSubPage, playServerGame, topGifterBoard } = useApp();

  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const selectedRocket = ROCKET_GAME_LEVELS.find((r) => r.id === selectedLevelId) || ROCKET_GAME_LEVELS[0];

  // Fuel bar state (0 to 100%)
  const [fuelPercentage, setFuelPercentage] = useState<number>(0);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);
  const [launchProgress, setLaunchProgress] = useState<number>(0);
  const [lastResultLabel, setLastResultLabel] = useState<string>('');
  const [sessionLaunches, setSessionLaunches] = useState<RocketLeaderEntry[]>([]);

  // Reset timer (real UTC midnight countdown to daily reset)
  const computeUtcCountdown = () => {
    const now = new Date();
    const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((nextMidnight - now.getTime()) / 1000));
    return {
      hours: Math.floor(diffSec / 3600),
      minutes: Math.floor((diffSec % 3600) / 60),
      seconds: diffSec % 60,
    };
  };
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>(computeUtcCountdown);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(computeUtcCountdown());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Merge cloud topGifterBoard + current session server-verified rocket launches (no hardcoded bots)
  const topContributors: RocketLeaderEntry[] = React.useMemo(() => {
    const merged = new Map<string, RocketLeaderEntry>();
    for (const g of topGifterBoard) {
      merged.set(g.userId, {
        rank: 0,
        name: g.name,
        userId: g.userId,
        avatar: g.avatar,
        gender: g.gender,
        rocketName: g.lastRocketName,
        coinsContributed: g.totalCoins,
        rewardCoins: Math.round(g.totalCoins * 0.2),
      });
    }
    for (const s of sessionLaunches) {
      const existing = merged.get(s.userId);
      if (existing) {
        merged.set(s.userId, {
          ...existing,
          coinsContributed: existing.coinsContributed + s.coinsContributed,
          rocketName: s.rocketName,
          rewardCoins: existing.rewardCoins + s.rewardCoins,
        });
      } else {
        merged.set(s.userId, s);
      }
    }
    return Array.from(merged.values())
      .sort((a, b) => b.coinsContributed - a.coinsContributed)
      .slice(0, 3)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [topGifterBoard, sessionLaunches]);

  const handleLaunchRocket = async () => {
    if (isLaunching) return;

    if (user.coins < selectedRocket.price) {
      showToast(`Coins kam hain! Need ${selectedRocket.price.toLocaleString()} Coins to launch ${selectedRocket.name}.`);
      return;
    }

    setIsLaunching(true);
    setLaunchProgress(15);

    const interval = setInterval(() => {
      setLaunchProgress((prev) => (prev >= 85 ? 85 : prev + 15));
    }, 120);

    const res = await playServerGame('rocket', selectedRocket.price, 1, selectedRocket.id);
    clearInterval(interval);

    if (!res) {
      setIsLaunching(false);
      setLaunchProgress(0);
      return;
    }

    setLaunchProgress(100);
    const fuelGain = res.fuelAdded ?? selectedRocket.fuelBonus;
    setFuelPercentage((prev) => Math.min(100, prev + fuelGain));
    setLastResultLabel(res.label);

    const myName = user.nickname.trim() || 'Mehfil Commander';
    const myKey = user.userId || user.firebaseUid || 'me';
    setSessionLaunches((prev) => [
      ...prev,
      {
        rank: 1,
        name: myName,
        userId: myKey,
        avatar: user.avatarUrl || undefined,
        gender: user.gender,
        rocketName: selectedRocket.name,
        coinsContributed: selectedRocket.price,
        rewardCoins: res.payout,
      },
    ]);

    setTimeout(() => {
      setIsLaunching(false);
      setLaunchProgress(0);
    }, 400);
    showToast(`🚀 ${selectedRocket.name}: ${res.label} (+${fuelGain}% Fuel)`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-20 select-none">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <span className="text-teal-200 font-bold text-base">←</span>
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-display font-bold text-base text-white">Galaxy Rocket Game</h1>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-extrabold flex items-center gap-0.5 animate-pulse">
                <Rocket className="w-3 h-3 text-amber-400" />
                6 LEVELS
              </span>
            </div>
            <p className="text-[11px] text-teal-200/80">Launch rockets, fill fuel, and win Top 1-3 rewards</p>
          </div>
        </div>

        {/* User Coins Balance */}
        <div className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/30 text-xs font-mono font-bold text-amber-300 flex items-center gap-1">
          <Coins className="w-3.5 h-3.5" />
          <span>{user.coins.toLocaleString()} 🪙</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-4 space-y-5">
        {/* Main 3-Column Arena: Left Rockets, Center Big Rocket & Launch, Right Fuel Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          
          {/* LEFT: Rocket List (6 Levels) */}
          <section className="lg:col-span-4 rounded-3xl bg-slate-900/90 border border-white/10 p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <Rocket className="w-4 h-4 text-amber-400" />
                <span>Rocket Levels (1 to 6)</span>
              </h2>
              <span className="text-[10px] font-mono text-teal-300">Select Rocket</span>
            </div>

            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {ROCKET_GAME_LEVELS.map((rocket) => {
                const isSelected = rocket.id === selectedLevelId;
                const canAfford = user.isOwner || user.coins >= rocket.price;
                return (
                  <button
                    key={rocket.id}
                    type="button"
                    onClick={() => setSelectedLevelId(rocket.id)}
                    className={`w-full text-left rounded-2xl p-3 border transition-all flex items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-gradient-to-r from-teal-950 via-slate-900 to-amber-950/60 border-amber-400 shadow-lg scale-[1.01]'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl ${rocket.iconBg} flex items-center justify-center shrink-0 font-black text-sm shadow`}>
                        LV.{rocket.id}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-white truncate">{rocket.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-extrabold shrink-0">
                            {rocket.badge}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-amber-300 font-bold mt-0.5">
                          {rocket.price.toLocaleString()} Coins
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {isSelected ? (
                        <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center shadow">
                          ✓
                        </span>
                      ) : (
                        <span className="text-teal-400 text-xs">Select</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* CENTER: Big Rocket in Center & Launch Action */}
          <section className="lg:col-span-5 rounded-3xl bg-gradient-to-b from-slate-900 via-teal-950/40 to-slate-950 border border-teal-500/30 p-5 flex flex-col items-center justify-between text-center shadow-2xl relative overflow-hidden">
            {/* Background glowing stars */}
            <div className="absolute top-10 left-10 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-10 right-10 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 w-full space-y-1">
              <div className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-extrabold uppercase tracking-widest">
                {selectedRocket.badge} Propulsion Bay
              </div>
              <h2 className="font-display font-black text-lg sm:text-xl text-white gold-3d-text">
                {selectedRocket.name}
              </h2>
              <p className="text-xs text-teal-200/80 max-w-xs mx-auto">
                {selectedRocket.description}
              </p>
            </div>

            {/* Giant Center Rocket Graphic with Launch Animation */}
            <div className="relative z-10 my-6 flex flex-col items-center justify-center">
              <div
                className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br ${selectedRocket.color} ${selectedRocket.glowColor} flex items-center justify-center transition-all transform ${
                  isLaunching ? '-translate-y-8 scale-110' : 'animate-pulse'
                }`}
              >
                <Rocket className="w-20 h-20 sm:w-24 sm:h-24 text-slate-950 -rotate-45 drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]" />

                {/* Launch Thruster Fire Exhaust */}
                {isLaunching && (
                  <div className="absolute -bottom-8 flex flex-col items-center animate-bounce">
                    <Flame className="w-12 h-12 text-amber-300 drop-shadow-[0_0_16px_#f59e0b]" />
                    <Zap className="w-8 h-8 text-orange-400 -mt-4 animate-ping" />
                  </div>
                )}
              </div>

              {/* Launch Progress Bar Overlay */}
              {isLaunching && (
                <div className="w-48 mt-4 bg-slate-800 rounded-full h-3 p-0.5 border border-amber-400/50">
                  <div
                    className="bg-gradient-to-r from-amber-400 to-orange-500 h-full rounded-full transition-all duration-150"
                    style={{ width: `${launchProgress}%` }}
                  />
                </div>
              )}
            </div>

            {/* Big Launch Button */}
            <div className="relative z-10 w-full space-y-2">
              <button
                type="button"
                disabled={isLaunching}
                onClick={handleLaunchRocket}
                className={`w-full py-4 rounded-2xl font-display font-black text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl transition-all ${
                  isLaunching
                    ? 'bg-slate-800 text-slate-400 cursor-wait'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 border border-amber-300 shadow-[0_0_25px_rgba(251,191,36,0.6)] active:scale-[0.99] animate-neon-glow'
                }`}
              >
                <Rocket className="w-5 h-5" />
                <span>
                  {isLaunching ? 'Launching Rocket...' : `Launch (${selectedRocket.price.toLocaleString()} Coins)`}
                </span>
              </button>

              <div className="text-[11px] text-teal-200/70 flex items-center justify-center gap-1.5">
                <span>Fuel Boost:</span>
                <span className="font-bold text-amber-300">+{selectedRocket.fuelBonus}% Fuel</span>
              </div>
              {lastResultLabel && (
                <div className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3 py-1.5">
                  {lastResultLabel}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: Fuel Bar */}
          <section className="lg:col-span-3 rounded-3xl bg-slate-900/90 border border-white/10 p-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span>Fuel Tank</span>
                </h2>
                <span className="font-mono font-black text-amber-300 text-sm">
                  {fuelPercentage}%
                </span>
              </div>

              {/* Vertical / Horizontal Fuel Bar */}
              <div className="w-full bg-slate-950 rounded-2xl p-2 border border-white/10 flex flex-col items-center justify-end h-64 relative overflow-hidden">
                <div
                  className="w-full rounded-xl bg-gradient-to-t from-orange-600 via-amber-400 to-emerald-400 transition-all duration-700 shadow-[0_0_20px_rgba(245,158,11,0.6)] flex items-center justify-center"
                  style={{ height: `${fuelPercentage}%` }}
                >
                  <span className="text-[10px] font-black text-slate-950 uppercase rotate-90 tracking-widest whitespace-nowrap">
                    {fuelPercentage >= 80 ? '🔥 SUPER CHARGED' : '🚀 READY'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-teal-200/80 leading-relaxed text-center">
                Launch rockets to increase fuel percentage and win live server payouts.
              </div>
            </div>

            {/* Go to Wallet if balance is below selected rocket cost */}
            {!user.isOwner && user.coins < selectedRocket.price && (
              <button
                type="button"
                onClick={() => openSubPage('wallet')}
                className="mt-3 w-full py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/40 text-xs font-bold transition-colors"
              >
                Recharge in Wallet
              </button>
            )}
          </section>

        </div>

        {/* BOTTOM: Reset Timer & Reward TOP1 TOP2 TOP3 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          
          {/* Reset Timer Card */}
          <section className="lg:col-span-4 rounded-3xl bg-slate-900/90 border border-white/10 p-5 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-400">
                <Clock className="w-5 h-5 animate-pulse" />
                <h3 className="font-display font-bold text-sm text-white">Daily Reset Timer (UTC)</h3>
              </div>
              <p className="text-xs text-teal-200/80">
                Daily leaderboard cycle resets at 00:00 UTC. Every launch is settled live by the server.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-around text-center">
              <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                <div className="font-mono font-black text-amber-300 text-lg tabular-nums">
                  {String(timeLeft.hours).padStart(2, '0')}
                </div>
                <div className="text-[10px] text-teal-200/60 uppercase">Hours</div>
              </div>
              <span className="text-amber-400 font-bold text-lg">:</span>
              <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                <div className="font-mono font-black text-amber-300 text-lg tabular-nums">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </div>
                <div className="text-[10px] text-teal-200/60 uppercase">Mins</div>
              </div>
              <span className="text-amber-400 font-bold text-lg">:</span>
              <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                <div className="font-mono font-black text-amber-300 text-lg tabular-nums">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </div>
                <div className="text-[10px] text-teal-200/60 uppercase">Secs</div>
              </div>
            </div>
          </section>

          {/* Reward TOP1 TOP2 TOP3 Leaderboard */}
          <section className="lg:col-span-8 rounded-3xl bg-slate-900/90 border border-amber-400/30 p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400 animate-bounce" />
                <span>TOP 1, TOP 2, TOP 3 Rocket & Gift Leaders</span>
              </h3>
              <span className="text-[11px] font-mono text-amber-300 font-bold">
                Live Server Settled
              </span>
            </div>

            {topContributors.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center space-y-2">
                <Rocket className="w-8 h-8 text-amber-400/70 mx-auto" />
                <div className="text-sm font-bold text-white">No rocket launches yet today</div>
                <p className="text-xs text-teal-200/70">
                  Launch LV.1–LV.6 rockets or send room rockets to claim Rank #1!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {topContributors.map((entry) => {
                  const isFirst = entry.rank === 1;
                  const isSecond = entry.rank === 2;
                  return (
                    <div
                      key={entry.userId}
                      className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 relative overflow-hidden ${
                        isFirst
                          ? 'bg-gradient-to-br from-amber-500/20 via-slate-900 to-amber-950/40 border-amber-400 shadow-lg'
                          : isSecond
                            ? 'bg-gradient-to-br from-slate-300/15 via-slate-900 to-slate-950 border-slate-300/50'
                            : 'bg-gradient-to-br from-orange-700/15 via-slate-900 to-slate-950 border-orange-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shadow ${
                            isFirst
                              ? 'bg-amber-400 text-slate-950'
                              : isSecond
                                ? 'bg-slate-200 text-slate-950'
                                : 'bg-orange-600 text-white'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold">
                          🏆 {entry.rewardCoins.toLocaleString()} 🪙
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full bg-teal-800 border-2 border-amber-400/70 overflow-hidden shrink-0 flex items-center justify-center">
                          {entry.avatar ? (
                            <img src={entry.avatar} alt={entry.name} className="w-full h-full object-cover" />
                          ) : (
                            <Crown className="w-5 h-5 text-amber-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-xs text-white truncate">{entry.name}</span>
                            <GenderTag gender={entry.gender} />
                          </div>
                          <div className="text-[10px] text-teal-200/70 font-mono mt-0.5 truncate">
                            🚀 {entry.rocketName}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-teal-200">Contributed:</span>
                        <span className="font-bold text-amber-300">{entry.coinsContributed.toLocaleString()} 🪙</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

        </div>
      </main>
    </div>
  );
};

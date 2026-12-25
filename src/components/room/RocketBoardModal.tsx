import React, { useState } from 'react';
import { Coins, Crown, Play, Rocket, Sparkles, Trophy, User, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROOM_ROCKETS, RoomRocketTier } from '../../data/roomGiftsData';
import { GenderTag } from '../OfficialBadges';

interface RocketBoardModalProps {
  open: boolean;
  recipientName?: string;
  recipientUid?: string;
  roomName?: string;
  onClose: () => void;
  onOpenWallet?: () => void;
}

export const RocketBoardModal: React.FC<RocketBoardModalProps> = ({
  open,
  recipientName = 'Room Host',
  recipientUid,
  roomName = 'Mehfil Life',
  onClose,
  onOpenWallet,
}) => {
  const {
    user,
    topGifterBoard,
    topGifter,
    sendGiftTransaction,
    recordRoomGift,
    previewRocket,
    showToast,
  } = useApp();
  const [tab, setTab] = useState<'board' | 'prices'>('board');
  const [launching, setLaunching] = useState(false);

  if (!open) return null;

  const handleLaunchRocket = async (rocket: RoomRocketTier) => {
    if (launching) return;
    if (user.coins < rocket.price) {
      showToast(`Coins kam hain! Need ${rocket.price.toLocaleString()} Coins for ${rocket.name}. Tap Recharge.`);
      return;
    }
    setLaunching(true);
    try {
      const res = await sendGiftTransaction({
        giftName: rocket.name,
        quantity: 1,
        roomName,
        isRocket: true,
        targets: [{ uid: recipientUid, name: recipientName, perTargetCoins: rocket.price }],
      });
      if (!res.ok) return;
      recordRoomGift(recipientName, rocket.name, rocket.price, 1, roomName, true, true);
      onClose();
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-gradient-to-b from-slate-950 via-teal-950 to-slate-950 text-white rounded-t-3xl sm:rounded-3xl border border-amber-400/40 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-teal-500/20 border-b border-amber-400/25 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg">
              <Rocket className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-sm gold-3d-text">
                Room Rocket & Top Gifter Board
              </h3>
              <p className="text-[11px] text-teal-200/80">
                #1 Top Gifter Rocket flies live inside every Mehfil Life room
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Rocket Board"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub Tabs */}
        <div className="px-4 pt-3 flex items-center gap-2">
          <button
            onClick={() => setTab('board')}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'board'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md'
                : 'bg-white/10 text-teal-100 hover:bg-white/15'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Top Gifter Rocket Board</span>
          </button>
          <button
            onClick={() => setTab('prices')}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'prices'
                ? 'bg-gradient-to-r from-teal-400 to-emerald-500 text-slate-950 shadow-md'
                : 'bg-white/10 text-teal-100 hover:bg-white/15'
            }`}
          >
            <Rocket className="w-4 h-4" />
            <span>Rocket Price List</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'board' ? (
            <>
              {/* Current #1 Spotlight */}
              <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-500/20 via-slate-900 to-teal-900/40 border border-amber-400/50 animate-neon-glow">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    <span>Top Gifter Today</span>
                  </span>
                  <span className="text-[10px] font-semibold text-teal-200">All-Room Live Rocket</span>
                </div>

                {topGifter ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-300 via-yellow-500 to-teal-400 shrink-0">
                        <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
                          <User className="w-5 h-5 text-amber-300" />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-base gold-3d-text truncate flex items-center gap-1.5">
                          <span className="truncate">{topGifter.name}</span>
                          <GenderTag
                            gender={topGifter.userId === user.userId ? user.gender : topGifter.gender}
                          />
                        </div>
                        <div className="text-[11px] text-teal-200/90 truncate">
                          ID: {topGifter.userId} · {topGifter.lastRocketName} · {topGifter.roomName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-extrabold text-amber-300 font-mono tabular-nums">
                        {topGifter.totalCoins.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-teal-200/70">Coins Gifted</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 text-center space-y-1">
                    <div className="text-sm font-bold text-white">No Top Gifter Yet (0 Coins)</div>
                    <p className="text-[11px] text-teal-200/75">
                      Send a Room Rocket or big gift to put your Rocket live in every room!
                    </p>
                  </div>
                )}
              </div>

              {/* Leaderboard List */}
              {topGifterBoard.length === 0 ? (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-center space-y-2">
                  <Rocket className="w-9 h-9 text-amber-400/50 mx-auto" />
                  <div className="text-xs font-bold text-white">Rocket Board is Empty (0)</div>
                  <p className="text-[11px] text-teal-200/70">
                    When someone sends the biggest gift in a room, their name, photo, amount, and Rocket appear here and fly live across Mehfil Life.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {topGifterBoard.map((entry, idx) => (
                    <div
                      key={`${entry.userId}-${idx}`}
                      className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-200 text-slate-900'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-white/10 text-teal-200'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="w-9 h-9 rounded-full bg-slate-900 border border-amber-400/40 flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-teal-200" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{entry.name}</span>
                            <GenderTag
                              gender={entry.userId === user.userId ? user.gender : entry.gender}
                            />
                          </div>
                          <div className="text-[10px] text-amber-300/90 truncate">
                            ID: {entry.userId} · 🚀 {entry.lastRocketName} · {entry.updatedAt}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-amber-300 font-mono tabular-nums">
                          {entry.totalCoins.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-teal-200/70">Coins</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {/* Rewards & Chance Info Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-teal-500/20 border border-amber-400/30 p-3 text-[11px] text-teal-100 space-y-1">
                <div className="font-bold text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>6 Lakh Coins Gift (600,000) Comes Sometimes</span>
                </div>
                <div className="text-teal-200/90 text-[10px]">
                  Rewards: <span className="text-amber-300 font-bold">TOP1 = 600,000 Coins</span>,{' '}
                  <span className="text-amber-300 font-bold">TOP2 = EXP</span>,{' '}
                  <span className="text-amber-300 font-bold">TOP3 = Vehicle / Frame</span>
                </div>
              </div>

              {/* 6 Rockets in One Horizontal Line / Scroll Row */}
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-amber-400/30">
                {ROOM_ROCKETS.map((rocket, i) => {
                  const chances = ['8%', '20%', '25%', '40%', '55%', '60%'];
                  const dropChance = chances[i] || '20%';
                  return (
                    <div
                      key={rocket.id}
                      className="min-w-[200px] max-w-[220px] rounded-2xl bg-white/5 border border-amber-400/35 p-3 flex flex-col justify-between shrink-0 space-y-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${rocket.accent} flex items-center justify-center text-xl shadow-md shrink-0`}
                        >
                          {rocket.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">{rocket.name}</div>
                          <div className="text-[10px] font-mono text-amber-300">
                            Chance: {dropChance}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{rocket.price.toLocaleString()}</span>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
                        <button
                          onClick={() => {
                            previewRocket(rocket.name, rocket.price);
                            onClose();
                          }}
                          className="flex-1 min-h-[32px] rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-bold text-teal-100 flex items-center justify-center gap-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                        <button
                          onClick={() => handleLaunchRocket(rocket)}
                          className="flex-1 min-h-[32px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center gap-1 shadow-md"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Send</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-950/90 border-t border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold text-amber-300 tabular-nums">
            <Coins className="w-4 h-4" />
            <span>My Coins: {user.coins.toLocaleString()}</span>
          </div>
          {onOpenWallet && (
            <button
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="min-h-[36px] px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-extrabold"
            >
              Recharge Coins
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

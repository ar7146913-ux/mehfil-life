import React from 'react';
import { Car, Check, Coins, Crown, Frame, Gift, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLevelPerks } from '../data/levelSystemData';
import { DAILY_REWARDS } from '../data/mehfilData';

export const DailyRewardModal: React.FC = () => {
  const { showDailyReward, setShowDailyReward, user, claimDailyReward } = useApp();

  if (!showDailyReward) return null;

  const levelPerks = getLevelPerks(user.level);

  const renderRewardIcon = (type: string, isBig?: boolean) => {
    if (isBig) return <Crown className="w-6 h-6 text-amber-500" />;
    if (type === 'frame') return <Frame className="w-5 h-5 text-teal-600" />;
    if (type === 'vehicle') return <Car className="w-5 h-5 text-teal-700" />;
    return <Coins className="w-5 h-5 text-amber-500" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-reward-heading"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-teal-100">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 px-6 py-5 text-white">
          <button
            onClick={() => setShowDailyReward(false)}
            aria-label="Close Daily Reward"
            className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5 mb-1">
            <Gift className="w-5 h-5 text-amber-300" />
            <span className="text-xs font-semibold tracking-wide text-teal-100">Daily Check-In</span>
            <span className="px-2 py-0.5 rounded-md bg-amber-400/25 border border-amber-300/40 text-[10px] font-extrabold text-amber-200">
              Lv.{user.level} · {levelPerks.dailyBonusMultiplier}x Bonus
            </span>
          </div>
          <h2 id="daily-reward-heading" className="font-display text-xl font-bold text-balance">
            Daily Check-In Bonus (Level Boosted)
          </h2>
          <p className="text-xs text-teal-100 mt-1 tabular-nums">
            Progress: {user.dailyCheckInDay} / 7 Days claimed · Higher Level = More Bonus
          </p>
        </div>

        {/* 7-Day Grid */}
        <div className="p-5">
          <div className="grid grid-cols-3 gap-2.5">
            {DAILY_REWARDS.slice(0, 6).map((item) => {
              const claimed = user.dailyCheckInDay >= item.day;
              const isCurrent =
                (!user.signedToday && user.dailyCheckInDay + 1 === item.day) ||
                (user.signedToday && user.dailyCheckInDay === item.day);
              return (
                <div
                  key={item.day}
                  className={`relative rounded-2xl p-3 border text-center transition-colors ${
                    claimed
                      ? 'bg-teal-50 border-teal-300'
                      : isCurrent
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Day {item.day}</div>
                  <div className="w-10 h-10 mx-auto rounded-xl bg-white border border-slate-100 flex items-center justify-center shadow-xs mb-1.5">
                    {claimed ? <Check className="w-5 h-5 text-teal-600" /> : renderRewardIcon(item.rewardType)}
                  </div>
                  <div className="text-[11px] font-bold text-slate-900 leading-tight">{item.amountLabel}</div>
                </div>
              );
            })}
          </div>

          {/* Day 7 Big Reward */}
          {(() => {
            const day7 = DAILY_REWARDS[6];
            const claimed7 = user.dailyCheckInDay >= 7;
            return (
              <div
                className={`mt-2.5 rounded-2xl p-3.5 border flex items-center justify-between ${
                  claimed7
                    ? 'bg-teal-50 border-teal-300'
                    : 'bg-gradient-to-r from-amber-50 via-yellow-50 to-teal-50 border-amber-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shadow-xs shrink-0">
                    {claimed7 ? <Check className="w-6 h-6 text-teal-600" /> : renderRewardIcon('coins', true)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-700">Day 7 · Jackpot Reward</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{day7.amountLabel}</div>
                    <div className="text-[11px] text-slate-600">7-day streak bonus · Miss a day and streak resets</div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Sign In CTA */}
          <div className="mt-5 flex flex-col gap-2">
            <button
              onClick={claimDailyReward}
              disabled={user.signedToday}
              className={`w-full h-12 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                user.signedToday
                  ? 'bg-teal-100 text-teal-700 cursor-default'
                  : 'bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white shadow-md shadow-teal-600/20'
              }`}
            >
              {user.signedToday ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Signed today</span>
                </>
              ) : (
                <span>Get Reward</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

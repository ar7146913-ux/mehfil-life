import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Gift,
  Mic,
  PlusCircle,
  Shield,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SubPageHeader } from './SubPageHeader';

export const FamilyPage: React.FC = () => {
  const {
    user,
    families,
    rooms,
    openSubPage,
    claimFamilyDailySignIn,
    createFamily,
    joinFamily,
    leaveFamily,
    showToast,
  } = useApp();
  const [familyNameInput, setFamilyNameInput] = useState('');
  const [selectedLogo, setSelectedLogo] = useState('🏰');

  const logos = ['🏰', '🛡️', '🦁', '👑', '⚔️', '💎', '🦅', '🔥'];
  const myFamily = families.find((f) => f.familyId === String(user.familyId));
  const currentPoints = myFamily?.points ?? user.familyBonus ?? 0;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyNameInput.trim()) {
      showToast('Please enter a Family Name');
      return;
    }
    createFamily(familyNameInput.trim(), selectedLogo);
    setFamilyNameInput('');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader
        title="My Family"
        rightAction={
          <button
            onClick={() => openSubPage('family-ranking')}
            className="min-h-[40px] px-3 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold flex items-center gap-1"
          >
            <Trophy className="w-4 h-4" />
            <span>Support Ranking</span>
          </button>
        }
      />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {user.familyId === 0 ? (
          <>
            {/* Create Family Section */}
            <div className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-900 to-slate-950 text-white p-6 shadow-xl space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-3xl">
                  {selectedLogo}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold">Create Your Own Family</h2>
                  <p className="text-xs text-teal-200 mt-0.5">
                    Establish an elite Mehfil family, recruit members, and climb the ranking!
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-teal-200 mb-1.5">
                    Family Name
                  </label>
                  <input
                    type="text"
                    value={familyNameInput}
                    onChange={(e) => setFamilyNameInput(e.target.value)}
                    placeholder="e.g. Mehfil Royals, Kings Club"
                    className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-xs text-white placeholder:text-teal-200/50 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-teal-200 mb-1.5">
                    Family Emblem Logo
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {logos.map((logo) => (
                      <button
                        key={logo}
                        type="button"
                        onClick={() => setSelectedLogo(logo)}
                        className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center transition-all ${
                          selectedLogo === logo
                            ? 'bg-amber-400 text-slate-950 scale-105 shadow-lg'
                            : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                      >
                        {logo}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Create Family Now</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Join Existing Cloud Families */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-slate-900">Join an Existing Family</h3>
                <span className="text-xs text-slate-500">{families.length} Active</span>
              </div>

              {families.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No families created in cloud yet — create the first Mehfil Family above!
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {families.map((fam) => (
                    <div key={fam.familyId} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">{fam.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold">
                            Lv{fam.level}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          ID: {fam.familyId} · Leader: {fam.ownerName} · {fam.membersCount} Members · {fam.points} pts
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => joinFamily(fam.familyId)}
                        className="min-h-[36px] px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          /* My Family Card */
          <div className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 text-white p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-3xl">
                  {user.familyEmblem || '🏰'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold">
                      {myFamily?.name || 'My Family'} Lv{myFamily?.level || user.familyLevel}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                      Elite
                    </span>
                  </div>
                  <div className="text-xs text-teal-100 font-mono tabular-nums mt-0.5">
                    Family ID {user.familyId}
                  </div>
                  <div className="text-xs text-teal-200 tabular-nums mt-0.5">
                    Family Member {myFamily?.membersCount ?? user.familyMembers}/1350
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={leaveFamily}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 border border-white/25 text-[11px] font-bold text-white shrink-0 transition-colors"
              >
                Leave Family
              </button>
            </div>

            {/* Leader & Co-Leaders */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
              <div className="rounded-xl bg-white/10 p-3 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-amber-400/20 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-teal-200">Leader</div>
                  <div className="text-xs font-semibold text-white truncate">
                    {myFamily?.ownerName || user.nickname}
                  </div>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4 text-teal-200" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-teal-200">Co-Leader</div>
                  <div className="text-xs font-semibold text-white truncate">Family Council</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Family Notification */}
        <section className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">Family Notification</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Welcome to Mehfil Family! Sign in daily and gift inside rooms to grow family points.
            </div>
          </div>
        </section>

        {/* Task and Reward */}
        <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-slate-900">Task and Reward</h3>
            <Gift className="w-4 h-4 text-amber-500" />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div>
              <div className="text-sm font-semibold text-slate-900">Daily Family sign-in</div>
              <div className="text-xs text-slate-500">
                Status: {user.familyDailySignedIn ? 'Completed (+50 pts)' : 'Incomplete'}
              </div>
            </div>
            <button
              onClick={claimFamilyDailySignIn}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                user.familyDailySignedIn
                  ? 'bg-teal-50 text-teal-700'
                  : 'bg-teal-600 hover:bg-teal-700 text-white'
              }`}
            >
              {user.familyDailySignedIn ? 'Completed' : 'Sign In'}
            </button>
          </div>
        </section>

        {/* Family Support */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">Family Support</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Weekly TOP20 Supporters share bonus points
              </p>
            </div>
            <button
              onClick={() => openSubPage('family-ranking')}
              className="min-h-[40px] px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <span>Ranking</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Support Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
              <div className="text-[11px] text-slate-500">This week level</div>
              <div className="font-display font-bold text-sm text-teal-700 mt-1">
                Lv{myFamily?.level ?? user.familyLevel}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
              <div className="text-[11px] text-slate-500">Family Points</div>
              <div className="font-display font-bold text-sm text-amber-600 mt-1 tabular-nums">
                {currentPoints}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
              <div className="text-[11px] text-slate-500">Next Level</div>
              <div className="font-display font-bold text-sm text-slate-900 mt-1 tabular-nums">
                {currentPoints % 500}/500
              </div>
            </div>
          </div>

          {/* Top 1, Top 2, Top 3 */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            {[
              { label: 'TOP 1', reward: '600,000 Coins' },
              { label: 'TOP 2', reward: 'EXP Boost' },
              { label: 'TOP 3', reward: 'Vehicle / Frame' },
            ].map((item, idx) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-center space-y-1.5"
              >
                <div
                  className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center font-bold text-xs ${
                    idx === 0
                      ? 'bg-amber-100 text-amber-700'
                      : idx === 1
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {idx + 1}
                </div>
                <div className="text-xs font-bold text-slate-900">{item.label}</div>
                <div className="text-[10px] text-teal-700 font-medium">{item.reward}</div>
              </div>
            ))}
          </div>

          {/* Member Room */}
          <div className="rounded-xl bg-teal-50/70 border border-teal-100 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Mic className="w-4 h-4 text-teal-700" />
              <div>
                <div className="text-xs font-bold text-slate-900">Member Room</div>
                <div className="text-[11px] text-slate-500">Live active voice rooms</div>
              </div>
            </div>
            <span className="text-xs font-semibold text-teal-700 tabular-nums">{rooms.length} Active</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export const FamilyRankingPage: React.FC = () => {
  const { families, user, joinFamily } = useApp();
  const [rankTab, setRankTab] = useState<'this-week' | 'last-week' | 'rules'>('this-week');
  const sortedFamilies = [...families].sort((a, b) => b.points - a.points);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Family Support Ranking" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Bonus Send Time Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-700 text-white p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs font-bold">Bonus send time</div>
              <div className="text-xs text-teal-100">Every Monday 00:00 (UTC+5) automatically</div>
            </div>
          </div>
          <Coins className="w-5 h-5 text-amber-300 shrink-0" />
        </div>

        {/* Ranking Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl max-w-md">
          <button
            onClick={() => setRankTab('this-week')}
            className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              rankTab === 'this-week' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            This week
          </button>
          <button
            onClick={() => setRankTab('last-week')}
            className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              rankTab === 'last-week' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            Last week
          </button>
          <button
            onClick={() => setRankTab('rules')}
            className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              rankTab === 'rules' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            Bonus/Rules
          </button>
        </div>

        {rankTab === 'this-week' ? (
          sortedFamilies.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
              <Trophy className="w-9 h-9 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-800">This week ranking</div>
              <p className="text-xs text-slate-500">
                No families recorded yet. Join or create a Family to climb the Top 20 leaderboard.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {sortedFamilies.map((fam, idx) => (
                <div key={fam.familyId} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                            ? 'bg-slate-200 text-slate-800'
                            : idx === 2
                              ? 'bg-orange-200 text-orange-900'
                              : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">{fam.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        ID: {fam.familyId} · Leader: {fam.ownerName} · {fam.membersCount} Members
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs font-bold tabular-nums">
                      {fam.points.toLocaleString()} pts
                    </span>
                    {user.familyId === 0 && (
                      <button
                        type="button"
                        onClick={() => joinFamily(fam.familyId)}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold"
                      >
                        Join
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : rankTab === 'last-week' ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
            <Trophy className="w-9 h-9 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-800">Last week ranking</div>
            <p className="text-xs text-slate-500">
              Last week archive populates after your first Monday UTC+5 weekly settlement cycle.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
            <h3 className="font-display font-bold text-sm text-slate-900">Bonus & Rules</h3>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span>Family Support Level grows as members sign in daily and send gifts inside Member Rooms.</span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span>Weekly TOP20 Supporters share the Total Bonus pool proportional to their weekly contribution.</span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span>Bonus coins are credited directly to your Wallet every Monday at Bonus send time.</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

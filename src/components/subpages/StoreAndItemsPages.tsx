import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Banknote,
  Building2,
  Car,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  Download,
  Frame,
  History,
  Pickaxe,
  Play,
  Share2,
  TimerOff,
  Trophy,
  UserPlus,
} from 'lucide-react';
import {
  INVITE_BONUS_PKR,
  INVITE_COMMISSION_DAYS,
  USD_TO_PKR,
  useApp,
} from '../../context/AppContext';
import { ALL_LUXURY_CATALOG, findLuxuryItemById } from '../../data/luxuryCatalogData';
import { GENERATED_ASSETS, STORE_ITEMS } from '../../data/mehfilData';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';
import { GenderTag } from '../OfficialBadges';
import { PlayableGamesSuite } from '../games/PlayableGamesSuite';
import { LuxuryShopView } from './LuxuryShopsPage';
import { SubPageHeader } from './SubPageHeader';

export const StorePage: React.FC = () => {
  return <LuxuryShopView initialTab="frame" />;
};

export const MyItemsPage: React.FC = () => {
  const { user, allFrames, equipItem, openSubPage, playEntryPreview } = useApp();

  const ownedCatalog = user.ownedItemIds
    .map((id) => {
      const lux =
        allFrames.find((x) => x.id === id) ||
        ALL_LUXURY_CATALOG.find((x) => x.id === id) ||
        findLuxuryItemById(id);
      if (lux) {
        return {
          id: lux.id,
          name: lux.name,
          category: lux.kind === 'entry' ? ('entrance' as const) : lux.kind,
          lux,
        };
      }
      const legacy = STORE_ITEMS.find((s) => s.id === id);
      if (legacy) {
        return {
          id: legacy.id,
          name: legacy.name,
          category: legacy.category,
          lux: undefined,
        };
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .filter((item, idx, arr) => arr.findIndex((other) => other.id === item.id) === idx);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="My Items" />
      <div className="px-4 sm:px-6 pt-4 space-y-4">
        {ownedCatalog.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <Backpack className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="font-display font-bold text-base text-slate-900">Your bag is empty</div>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Claim daily rewards or visit the Mehfil Life Store to collect 3D Frames, Vehicles, and Room Entries.
            </p>
            <button
              onClick={() => openSubPage('store')}
              className="min-h-[44px] px-6 rounded-xl bg-teal-600 text-white text-xs font-semibold"
            >
              Visit 3D Luxury Store
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ownedCatalog.map((item, idx) => {
              const isFrame = item.category === 'frame';
              const isVeh = item.category === 'vehicle';
              const isEntry = item.category === 'entrance';
              const equipped =
                (isFrame && user.equippedFrame === item.id) ||
                (isVeh && user.equippedVehicle === item.id) ||
                (isEntry && user.equippedEntry === item.id);
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isFrame && item.lux ? (
                      <LuxuryAvatarWithFrame
                        avatarUrl={user.avatarUrl}
                        frameItem={item.lux}
                        size="sm"
                        darkBackdrop
                        showVehicleBelow={false}
                      />
                    ) : isEntry && item.lux?.entryImageUrl ? (
                      <img
                        src={item.lux.entryImageUrl}
                        alt=""
                        className="w-12 h-12 rounded-xl object-cover object-center shrink-0 border border-amber-400/50 bg-black"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-slate-950 text-amber-300 flex items-center justify-center shrink-0 border border-amber-400/40">
                        {isFrame ? (
                          <Frame className="w-5 h-5" />
                        ) : isVeh ? (
                          <Car className="w-5 h-5" />
                        ) : (
                          <Crown className="w-5 h-5" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 capitalize">{item.category}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isEntry && item.lux && (
                      <button
                        type="button"
                        onClick={() => playEntryPreview(item.lux!)}
                        className="min-h-[40px] px-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play</span>
                      </button>
                    )}
                    {(isFrame || isVeh || isEntry) && (
                      <button
                        onClick={() =>
                          equipItem(item.id, isFrame ? 'frame' : isVeh ? 'vehicle' : 'entry')
                        }
                        className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
                          equipped
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 hover:bg-teal-50 text-slate-700'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

function formatRemaining15Days(expiresAt: number, now: number): { active: boolean; label: string } {
  const diff = expiresAt - now;
  if (diff <= 0) {
    return { active: false, label: 'Expired (15 days ended) · Commission Stopped' };
  }
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  return {
    active: true,
    label: `${days}d ${hours}h left · 10% Commission Active`,
  };
}

export const EarnCashPage: React.FC = () => {
  const {
    user,
    showToast,
    withdrawCash,
  } = useApp();

  const [now, setNow] = useState(() => Date.now());
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [wdBankName, setWdBankName] = useState('');
  const [wdAccountTitle, setWdAccountTitle] = useState('');
  const [wdAmount, setWdAmount] = useState('');
  const [wdAccount, setWdAccount] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const invitedList = user.invitedFriends || [];
  const activeInvites = invitedList.filter((f) => now < f.expiresAt);
  const expiredInvites = invitedList.filter((f) => now >= f.expiresAt);
  const inviteAndCommPkr = invitedList.reduce(
    (sum, f) => sum + f.inviteBonusPkr + f.commissionEarnedPkr,
    0
  );
  const cashUsdEquivalent = ((user.earnedCashPkr || 0) / USD_TO_PKR).toFixed(2);
  const inviteCode = user.userId || 'MEHFIL';

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(wdAmount || user.earnedCashPkr);
    if (!wdAccount.trim()) {
      showToast('Please enter your Bank Account Number / IBAN');
      return;
    }
    const fullBankTarget = `${wdBankName.trim() || 'Bank'} - ${wdAccountTitle.trim() || 'Account'} (${wdAccount.trim()})`;
    if (withdrawCash(amt, 'Bank Transfer', fullBankTarget)) {
      setWdAmount('');
      setWdBankName('');
      setWdAccountTitle('');
      setWdAccount('');
      setShowWithdraw(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Earn Cash" />
      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Cash Balance Card */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-700 to-teal-900 text-white p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-emerald-100">Available Cash Balance</div>
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold text-amber-200">
              $1.00 = Rs. {USD_TO_PKR}
            </span>
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <div className="font-display text-4xl font-extrabold tabular-nums">
              Rs. {(user.earnedCashPkr || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </div>
            <div className="text-sm font-bold text-amber-300 tabular-nums">
              (${cashUsdEquivalent} USD)
            </div>
          </div>
          <div className="pt-1 text-xs">
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <div className="text-emerald-100/80 text-[11px]">Invites &amp; 10% Comm</div>
              <div className="font-extrabold text-white mt-0.5 tabular-nums">
                Rs. {inviteAndCommPkr.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if ((user.earnedCashPkr || 0) < USD_TO_PKR) {
                  showToast(
                    `Minimum withdrawal is Rs. ${USD_TO_PKR} ($1.00). Current: Rs. ${user.earnedCashPkr || 0}`
                  );
                  return;
                }
                setWdAmount(String(user.earnedCashPkr || 0));
                setShowWithdraw((v) => !v);
              }}
              className="min-h-[44px] px-5 rounded-xl bg-white text-emerald-800 text-xs font-extrabold hover:bg-emerald-50 transition-colors"
            >
              Withdraw Cash
            </button>
          </div>
        </div>

        {/* Inline Withdraw Cash Panel */}
        {showWithdraw && (
          <form
            onSubmit={handleWithdraw}
            className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-3 shadow-xs"
          >
            <div className="font-bold text-sm text-slate-900 flex items-center justify-between">
              <span>Withdraw Cash (Min Rs. {USD_TO_PKR})</span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>Bank Payout Only</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={wdBankName}
                onChange={(e) => setWdBankName(e.target.value)}
                placeholder="Bank Name (e.g. Meezan Bank / HBL)"
                className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                required
                value={wdAccountTitle}
                onChange={(e) => setWdAccountTitle(e.target.value)}
                placeholder="Account Title (Account Holder Name)"
                className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="number"
                min={USD_TO_PKR}
                max={user.earnedCashPkr || 0}
                value={wdAmount}
                onChange={(e) => setWdAmount(e.target.value)}
                placeholder={`Amount in PKR (Min ${USD_TO_PKR})`}
                className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                required
                value={wdAccount}
                onChange={(e) => setWdAccount(e.target.value)}
                placeholder="Account Number / IBAN"
                className="h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4" />
              <span>Withdraw Directly to Bank Account</span>
            </button>
          </form>
        )}

        {/* Rule 2, 3, 4: 1 Invite = Rs. 10 + 10% Purchase Commission for 15 Days Only */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-slate-900">
                Invite &amp; 15-Day 10% Purchase Commission
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Earn Rs. {INVITE_BONUS_PKR} on 1 invite + 10% commission on whatever your invited user purchases for {INVITE_COMMISSION_DAYS} days only.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-extrabold shrink-0">
              Rs. {INVITE_BONUS_PKR} + 10%
            </span>
          </div>

          {/* 3-Step Rules Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-teal-50 border border-teal-100 p-3">
              <div className="font-extrabold text-teal-900">1 Invite = Rs. {INVITE_BONUS_PKR}</div>
              <div className="text-teal-700 mt-0.5">Instant Rs. 10 cash reward per invited user.</div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 p-3">
              <div className="font-extrabold text-amber-900">10% Purchase Comm</div>
              <div className="text-amber-700 mt-0.5">
                Valid for {INVITE_COMMISSION_DAYS} days on invited user purchases.
              </div>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-100 p-3">
              <div className="font-extrabold text-rose-900">Auto-Stop After 15 Days</div>
              <div className="text-rose-700 mt-0.5">
                Stops after 15 days. Do a new invite to earn again.
              </div>
            </div>
          </div>

          {/* Live 15-Day Commission Window Status */}
          {activeInvites.length > 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                10% Commission ACTIVE · {activeInvites.length} invited user(s) within 15-day window
              </span>
            </div>
          ) : expiredInvites.length > 0 ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-rose-800">
              <TimerOff className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                15 Days Complete · Commission automatically stopped. Do a new invite to get 10% commission again.
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-slate-600">
              <UserPlus className="w-4 h-4 text-slate-500 shrink-0" />
              <span>No active invites yet · Invite a user to get Rs. 10 and 15 days of 10% commission.</span>
            </div>
          )}

          {/* Automatic Referral Link & Code */}
          <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3 space-y-2">
            <div className="text-[11px] font-bold text-teal-900">
              Automatic Invite Attribution — Share your referral link or code. Friends who join through your link are credited automatically!
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3 py-2 rounded-xl bg-white border border-teal-200 font-mono text-xs font-bold text-slate-800">
                Code: {inviteCode}
              </div>
              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/?ref=${inviteCode}`;
                  navigator.clipboard?.writeText(link);
                  showToast('Invite link copied!');
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Invite Link</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/download?ref=${inviteCode}`;
                  navigator.clipboard?.writeText(link);
                  showToast('APK Download link copied for Chrome!');
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Copy APK Download Link</span>
              </button>
            </div>
          </div>

          {/* Invited Users 15-Day Tracker */}
          {invitedList.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-slate-700">
                Invited Users &amp; 15-Day Commission Status
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {invitedList.map((inv) => {
                  const status = formatRemaining15Days(inv.expiresAt, now);
                  return (
                    <div
                      key={inv.id}
                      className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {inv.inviteeName}{' '}
                          <span className="font-mono text-slate-400">(ID: {inv.inviteeId})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Invite Bonus: Rs. {inv.inviteBonusPkr} · Purchases: Rs.{' '}
                          {inv.totalPurchasesPkr.toLocaleString()} · 10% Comm: Rs.{' '}
                          {inv.commissionEarnedPkr.toLocaleString()}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold self-start sm:self-center ${
                          status.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {status.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Cash Earnings History */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-emerald-600" />
              <span>Cash Earnings History</span>
            </div>
            <span className="text-xs text-slate-400">{(user.cashHistory || []).length} entries</span>
          </div>
          {(user.cashHistory || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-3 text-center">
              Invite a friend (Rs. 10 + 10% commission for 15 days) to start earning cash.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {(user.cashHistory || []).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{item.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {item.note || item.date} · {item.date}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-extrabold tabular-nums shrink-0 ${
                      item.pkrAmount >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {item.pkrAmount >= 0 ? '+' : ''}Rs. {item.pkrAmount.toLocaleString()}
                    {item.usdAmount ? ` ($${item.usdAmount})` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const InviteFriendsPage: React.FC = () => {
  const { user, showToast, bindInviterCode } = useApp();
  const [now, setNow] = useState(() => Date.now());
  const [inviterCodeInput, setInviterCodeInput] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const inviteCode = user.userId || 'MEHFIL';
  const invitedList = user.invitedFriends || [];
  const activeCount = invitedList.filter((f) => now < f.expiresAt).length;
  const totalInviteCash = invitedList.reduce(
    (sum, f) => sum + f.inviteBonusPkr + f.commissionEarnedPkr,
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Invite Friends" />
      <div className="px-4 sm:px-6 pt-4 space-y-5">
        <div className="rounded-3xl bg-gradient-to-br from-teal-600 to-cyan-800 text-white p-6 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Banknote className="w-4 h-4" />
            <span>Rs. {INVITE_BONUS_PKR} / Invite + 10% Commission ({INVITE_COMMISSION_DAYS} Days)</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold">Invite Friends &amp; Earn Cash</h2>
          <p className="text-xs text-teal-100">
            Share your automatic invite link. Earn Rs. {INVITE_BONUS_PKR} when a friend signs up, plus 10% commission on their purchases for {INVITE_COMMISSION_DAYS} days only. After {INVITE_COMMISSION_DAYS} days, commission stops automatically until you invite someone new.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <div className="px-4 py-2.5 rounded-xl bg-white/15 font-mono text-sm font-bold">
              {inviteCode}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(inviteCode);
                showToast('Invite code copied');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5"
            >
              <Copy className="w-4 h-4" />
              <span>Copy Code</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/?ref=${inviteCode}`);
                showToast('Invite link copied');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Share2 className="w-4 h-4" />
              <span>Copy Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/download?ref=${inviteCode}`);
                showToast('APK Download link copied for Chrome');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-amber-300" />
              <span>Share APK Download Page</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center">
            <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {user.invitedFriendsCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Total Invites</div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center">
            <div className="font-display text-2xl font-bold text-emerald-600 tabular-nums">
              {activeCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">15d Active</div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center">
            <div className="font-display text-2xl font-bold text-amber-600 tabular-nums">
              Rs. {totalInviteCash.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Invite Cash</div>
          </div>
        </div>

        {/* Bind Someone Else's Invite Code */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <div className="font-bold text-sm text-slate-900">Were You Invited?</div>
          {user.referredByInviterId ? (
            <div className="text-xs text-slate-600">
              Linked to Inviter ID{' '}
              <span className="font-mono font-bold text-teal-700">{user.referredByInviterId}</span>{' '}
              ·{' '}
              {now < (user.commissionExpiresAt || 0)
                ? formatRemaining15Days(user.commissionExpiresAt || 0, now).label
                : '15-day commission window ended'}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (bindInviterCode(inviterCodeInput)) {
                  setInviterCodeInput('');
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={inviterCodeInput}
                onChange={(e) => setInviterCodeInput(e.target.value)}
                placeholder="Enter Inviter ID / Code"
                className="flex-1 h-11 px-3 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0"
              >
                Link Code
              </button>
            </form>
          )}
        </div>

        {/* Invited Users List */}
        {invitedList.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div className="font-bold text-sm text-slate-900">Invited Friends (15-Day Tracker)</div>
            <div className="divide-y divide-slate-100">
              {invitedList.map((inv) => {
                const status = formatRemaining15Days(inv.expiresAt, now);
                return (
                  <div
                    key={inv.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {inv.inviteeName} (ID: {inv.inviteeId})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Bonus: Rs. {inv.inviteBonusPkr} · Comm Earned: Rs. {inv.commissionEarnedPkr}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold self-start sm:self-center ${
                        status.active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {status.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const GoldMinePage: React.FC = () => {
  const { goBack } = useApp();

  return (
    <div className="fixed inset-0 z-[80] h-dvh w-full overflow-hidden bg-[#0a2f82]">
      <PlayableGamesSuite initialGame="greedy-baby" dark onClose={goBack} />
    </div>
  );
};

export const RankingPage: React.FC = () => {
  const { topGifterBoard, user } = useApp();
  const [tab, setTab] = useState<'wealth' | 'charm' | 'room'>('wealth');
  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Ranking" />
      <div className="px-4 sm:px-6 pt-4 space-y-5">
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl max-w-md">
          {(
            [
              { id: 'wealth', label: 'Wealth' },
              { id: 'charm', label: 'Charm' },
              { id: 'room', label: 'Room' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'wealth' && topGifterBoard.length > 0 ? (
          <div className="space-y-2.5">
            {topGifterBoard.map((entry, idx) => {
              const isMe = entry.userId === user.userId;
              return (
                <div
                  key={`${entry.userId}-${idx}`}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <LuxuryAvatarWithFrame
                      avatarUrl={isMe ? user.avatarUrl : entry.avatar}
                      fallbackName={entry.name}
                      frameId={isMe ? user.equippedFrame : undefined}
                      size="sm"
                      darkBackdrop={false}
                      showVehicleBelow={false}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                        <span className="truncate">{entry.name}</span>
                        <GenderTag gender={isMe ? user.gender : entry.gender} />
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">ID: {entry.userId}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-amber-600 tabular-nums">
                      {entry.totalCoins.toLocaleString()} 🪙
                    </div>
                    <div className="text-[10px] text-slate-500">{entry.lastRocketName}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
            <div className="font-display font-bold text-base text-slate-900 capitalize">
              {tab} Leaderboard
            </div>
            <p className="text-xs text-slate-500">
              Send or receive gifts in Mehfil Life live rooms to appear on the daily {tab} leaderboard.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

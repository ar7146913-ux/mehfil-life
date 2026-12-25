import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Coins, History, Loader2, Search, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const OFFLINE_COIN_TABLE_PKR = [
  280, 560, 840, 1120, 1400, 2800, 5600, 14000, 28000,
  100, 500, 1000, 5000, 10000,
];

const calcCoinsFromPkr = (pkr: number): number => {
  if (!Number.isFinite(pkr) || pkr <= 0) return 0;
  return Math.round((pkr * 600000) / 280);
};

interface ResolvedTarget {
  uid?: string;
  userId: string;
  name: string;
  avatarUrl?: string;
}

export const AdminOfflineCoins: React.FC = () => {
  const {
    user,
    firebaseUser,
    managedUsers,
    lookupUserOrRoomById,
    offlineCoinLogs,
    ownerAddOfflineCoins,
    showToast,
  } = useApp();

  const [userIdInput, setUserIdInput] = useState('');
  const [pkrInput, setPkrInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [foundUser, setFoundUser] = useState<ResolvedTarget | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const cleanUserId = userIdInput.trim().replace(/\s+/g, '');
  const numericPkr = Number(pkrInput);
  const calculatedCoins = useMemo(() => calcCoinsFromPkr(numericPkr), [numericPkr]);

  // Auto-resolve user name and photo as Owner types User ID
  useEffect(() => {
    if (!cleanUserId) {
      setFoundUser(null);
      setSearchedOnce(false);
      setSearching(false);
      return;
    }

    // Immediate match against self or loaded managedUsers
    if (user.userId && user.userId === cleanUserId) {
      setFoundUser({
        uid: firebaseUser?.uid,
        userId: user.userId,
        name: user.nickname || 'No Name',
        avatarUrl: user.avatarUrl || undefined,
      });
      setSearchedOnce(true);
      setSearching(false);
      return;
    }

    const localMatch = managedUsers.find(
      (u) => u.userId === cleanUserId || u.id === cleanUserId
    );
    if (localMatch) {
      setFoundUser({
        uid: localMatch.uid,
        userId: localMatch.userId,
        name: localMatch.name,
        avatarUrl: localMatch.avatarUrl,
      });
      setSearchedOnce(true);
      setSearching(false);
      return;
    }

    // Query Firestore for exact numeric ID
    if (cleanUserId.length < 4) {
      setFoundUser(null);
      setSearchedOnce(false);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      void lookupUserOrRoomById(cleanUserId).then(({ user: cloudUser }) => {
        if (cancelled) return;
        if (cloudUser) {
          setFoundUser({
            uid: cloudUser.uid,
            userId: cloudUser.userId,
            name: cloudUser.name,
            avatarUrl: cloudUser.avatarUrl,
          });
        } else {
          setFoundUser(null);
        }
        setSearchedOnce(true);
        setSearching(false);
      });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanUserId, managedUsers, user.userId, user.nickname, user.avatarUrl, firebaseUser?.uid]);

  const handleAddCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!foundUser) {
      showToast('Please enter a valid User ID first');
      return;
    }
    if (!Number.isFinite(numericPkr) || numericPkr <= 0 || calculatedCoins <= 0) {
      showToast('Please enter a valid amount in PKR');
      return;
    }

    setSubmitting(true);
    const res = await ownerAddOfflineCoins(foundUser, numericPkr);
    setSubmitting(false);
    if (res.ok) {
      setPkrInput('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Form Card */}
      <form
        onSubmit={handleAddCoins}
        className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">Offline Coins</h3>
            <p className="text-xs text-slate-500">
              Rate: <span className="font-mono font-bold text-amber-700">280 PKR = 600,000 Coins</span>
            </p>
          </div>
        </div>

        {/* 1. Enter User ID */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 block">
            1. Enter User ID
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              inputMode="numeric"
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
              placeholder="Enter User ID (e.g. 100001)"
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
            {searching && (
              <Loader2 className="w-4 h-4 text-teal-600 animate-spin absolute right-3.5 top-3.5" />
            )}
          </div>

          {/* Live User Preview (Photo + Name confirmation) */}
          {foundUser && (
            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-3 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white border-2 border-emerald-400 overflow-hidden flex items-center justify-center shrink-0">
                {foundUser.avatarUrl ? (
                  <img
                    src={foundUser.avatarUrl}
                    alt={foundUser.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-emerald-700" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                  <span className="truncate">{foundUser.name}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
                <div className="text-xs font-mono text-emerald-800">
                  ID: {foundUser.userId}
                </div>
              </div>
            </div>
          )}

          {!searching && searchedOnce && !foundUser && cleanUserId && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
              No user found with ID &ldquo;{cleanUserId}&rdquo;.
            </div>
          )}
        </div>

        {/* 2. Enter Amount in PKR */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 block">
            2. Enter Amount in PKR
          </label>
          <input
            type="number"
            min="1"
            step="any"
            value={pkrInput}
            onChange={(e) => setPkrInput(e.target.value)}
            placeholder="Example: 560"
            className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          />
        </div>

        {/* 3. Automatic Calculation Preview */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 border border-amber-200 p-4 space-y-1.5">
          <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">
            Automatic Calculation
          </div>
          <div className="text-xs text-slate-600 font-mono">
            Formula: Coins = PKR × 600,000 / 280
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <span className="text-sm font-semibold text-slate-700 font-mono">
              {Number.isFinite(numericPkr) && numericPkr > 0
                ? `${numericPkr.toLocaleString()} PKR =`
                : '0 PKR ='}
            </span>
            <span className="font-display font-extrabold text-xl sm:text-2xl text-amber-700 font-mono tabular-nums">
              {calculatedCoins.toLocaleString()} Coins
            </span>
          </div>
        </div>

        {/* 4. Add Coins Button */}
        <button
          type="submit"
          disabled={submitting || !foundUser || calculatedCoins <= 0}
          className="w-full h-12 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Adding Coins...</span>
            </>
          ) : (
            <>
              <Coins className="w-4 h-4" />
              <span>
                Add Coins{calculatedCoins > 0 ? ` (${calculatedCoins.toLocaleString()})` : ''}
              </span>
            </>
          )}
        </button>
      </form>

      {/* Calculation Table */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
        <div>
          <h4 className="font-display font-bold text-sm text-slate-900">Calculation Table</h4>
          <p className="text-[11px] text-slate-500">
            Rate: 280 PKR = 600,000 Coins · Tap any row to fill PKR amount
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-bold">PKR Amount</th>
                <th className="py-2 pl-3 font-bold text-right">Calculated Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OFFLINE_COIN_TABLE_PKR.map((pkr) => {
                const coins = calcCoinsFromPkr(pkr);
                const isActive = numericPkr === pkr;
                return (
                  <tr
                    key={pkr}
                    onClick={() => setPkrInput(String(pkr))}
                    className={`cursor-pointer transition-colors ${
                      isActive ? 'bg-amber-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 pr-3 font-mono font-semibold text-slate-800">
                      {pkr.toLocaleString()} PKR
                    </td>
                    <td className="py-2 pl-3 font-mono font-bold text-amber-700 text-right tabular-nums">
                      {coins.toLocaleString()} Coins
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Offline Coins History */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-teal-600" />
            <h4 className="font-display font-bold text-sm text-slate-900">History</h4>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {offlineCoinLogs.length} records
          </span>
        </div>

        {offlineCoinLogs.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No offline coins added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-bold">User ID</th>
                  <th className="py-2 px-2 font-bold text-right">PKR</th>
                  <th className="py-2 px-2 font-bold text-right">Coins</th>
                  <th className="py-2 pl-3 font-bold text-right">Date / Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offlineCoinLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-bold text-slate-900">{log.userId}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                        {log.userName}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono font-semibold text-slate-700 text-right whitespace-nowrap tabular-nums">
                      {log.pkrAmount.toLocaleString()} PKR
                    </td>
                    <td className="py-2.5 px-2 font-mono font-bold text-emerald-700 text-right whitespace-nowrap tabular-nums">
                      +{log.coinsAdded.toLocaleString()}
                    </td>
                    <td className="py-2.5 pl-3 font-mono text-[11px] text-slate-500 text-right whitespace-nowrap tabular-nums">
                      {new Date(log.createdAtMs).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

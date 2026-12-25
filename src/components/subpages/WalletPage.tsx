import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Coins,
  Gem,
  History,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RechargeSections } from './RechargeSections';
import { SubPageHeader } from './SubPageHeader';

function computeCoinsPreview(diamonds: number, numerator: number, denominator: number): number {
  const safe = Math.floor(Number(diamonds) || 0);
  if (!Number.isFinite(safe) || safe <= 0 || denominator <= 0) return 0;
  try {
    const res = (BigInt(safe) * BigInt(numerator)) / BigInt(denominator);
    if (res > BigInt(Number.MAX_SAFE_INTEGER)) return Number.MAX_SAFE_INTEGER;
    return Number(res);
  } catch {
    return Math.floor((safe * numerator) / denominator);
  }
}

export const WalletPage: React.FC = () => {
  const {
    user,
    exchangeDiamonds,
    diamondRateConfig,
    diamondExchangeHistory,
    fetchDiamondRate,
    fetchDiamondExchangeHistory,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'coins' | 'diamonds'>('coins');
  const [exchangeInput, setExchangeInput] = useState('');
  const [confirmState, setConfirmState] = useState<{
    diamonds: number;
    coins: number;
    txId: string;
  } | null>(null);
  const [isExchanging, setIsExchanging] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const baseDiamonds = diamondRateConfig.baseDiamonds || 1_000_000;
  const baseCoins = diamondRateConfig.baseCoins || 330_000;
  const minDiamonds = diamondRateConfig.minDiamonds || 4;
  const numerator = diamondRateConfig.numerator || 33;
  const denominator = diamondRateConfig.denominator || 100;

  const numericInput = Math.floor(Number(exchangeInput) || 0);
  const previewCoins =
    numericInput >= minDiamonds ? computeCoinsPreview(numericInput, numerator, denominator) : 0;
  const isInsufficientDiamonds = numericInput > user.diamonds;

  useEffect(() => {
    if (tab === 'diamonds') {
      void fetchDiamondRate();
      setHistoryLoading(true);
      void fetchDiamondExchangeHistory().finally(() => setHistoryLoading(false));
    }
  }, [tab]);

  const coinsFormatted = user.coins.toLocaleString();
  const diamondsFormatted = user.diamonds.toLocaleString();

  const getBalanceFontClass = (formatted: string) => {
    const len = formatted.length;
    if (len <= 9) return 'text-4xl';
    if (len <= 13) return 'text-3xl';
    if (len <= 17) return 'text-2xl';
    if (len <= 21) return 'text-xl';
    if (len <= 26) return 'text-lg';
    return 'text-base';
  };

  const handleOpenConfirm = () => {
    if (isExchanging || confirmState) return;
    if (!Number.isFinite(numericInput) || numericInput < minDiamonds) {
      showToast(
        `Minimum ${minDiamonds.toLocaleString()} Diamonds required (${baseDiamonds.toLocaleString()} Diamonds = ${baseCoins.toLocaleString()} Coins)`
      );
      return;
    }
    if (numericInput > user.diamonds) {
      showToast(
        `Diamond kam hain! Need ${numericInput.toLocaleString()} Diamonds (Balance: ${user.diamonds.toLocaleString()}).`
      );
      return;
    }
    if (previewCoins <= 0) {
      showToast('Enter more diamonds to receive at least 1 Coin.');
      return;
    }
    const txId = `exd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setConfirmState({
      diamonds: numericInput,
      coins: previewCoins,
      txId,
    });
  };

  const handleConfirmExchange = async () => {
    if (!confirmState || isExchanging) return;
    setIsExchanging(true);
    try {
      const ok = await exchangeDiamonds(confirmState.diamonds, confirmState.txId);
      if (ok) {
        setExchangeInput('');
        setConfirmState(null);
      }
    } finally {
      setIsExchanging(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <SubPageHeader title="Wallet" />

      <div className="px-4 sm:px-6 pt-4 space-y-5 max-w-xl mx-auto">
        {/* Coins / Diamonds Tab Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('coins')}
            className={`min-h-[44px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              tab === 'coins' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Coins className="w-4 h-4 text-amber-500" />
            <span>Coins</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('diamonds')}
            className={`min-h-[44px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              tab === 'diamonds' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Gem className="w-4 h-4 text-cyan-500" />
            <span>Diamonds</span>
          </button>
        </div>

        {tab === 'coins' ? (
          <div className="space-y-5">
            {/* My Coins Balance */}
            <div className="rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white p-5 sm:p-6 shadow-sm overflow-hidden">
              <div className="text-xs font-medium text-teal-100">My Coins</div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <span
                  className={`font-display font-extrabold tabular-nums leading-tight tracking-tight break-all min-w-0 max-w-full ${getBalanceFontClass(coinsFormatted)}`}
                >
                  {coinsFormatted}
                </span>
                <span className="text-sm text-amber-300 font-semibold shrink-0">Coins</span>
              </div>
            </div>

            {/* Strictly Offline Coin Sellers Only */}
            <RechargeSections />
          </div>
        ) : (
          <div className="space-y-5">
            {/* My Diamonds Balance */}
            <div className="rounded-3xl bg-gradient-to-br from-cyan-700 via-teal-700 to-slate-900 text-white p-5 sm:p-6 shadow-sm overflow-hidden">
              <div className="text-xs font-medium text-cyan-100">My Diamonds</div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <span
                  className={`font-display font-extrabold tabular-nums leading-tight tracking-tight break-all min-w-0 max-w-full ${getBalanceFontClass(diamondsFormatted)}`}
                >
                  {diamondsFormatted}
                </span>
                <span className="text-sm text-cyan-300 font-semibold shrink-0">Diamonds</span>
              </div>
              <p className="text-xs text-cyan-100/90 mt-2">
                Gift mein poore Diamonds milte hain (1,000,000 gift = 1,000,000 Diamonds).
              </p>
            </div>

            {/* Exchange Diamonds to Coins (Server Rate: 1,000,000 Diamonds = 330,000 Coins) */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-slate-900">
                    Exchange Diamonds to Coins
                  </h2>
                  <p className="text-xs font-medium text-teal-700">
                    Server Rate: {baseDiamonds.toLocaleString()} Diamonds ={' '}
                    {baseCoins.toLocaleString()} Coins
                  </p>
                </div>
              </div>

              {/* Rate Scale Examples */}
              <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                <div className="text-center">
                  <div className="font-bold text-slate-700 tabular-nums">10,000 💎</div>
                  <div className="text-teal-700 font-semibold tabular-nums">
                    = {computeCoinsPreview(10_000, numerator, denominator).toLocaleString()} Coins
                  </div>
                </div>
                <div className="text-center border-x border-slate-200 px-1">
                  <div className="font-bold text-slate-700 tabular-nums">100,000 💎</div>
                  <div className="text-teal-700 font-semibold tabular-nums">
                    = {computeCoinsPreview(100_000, numerator, denominator).toLocaleString()} Coins
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-slate-700 tabular-nums">1,000,000 💎</div>
                  <div className="text-teal-700 font-semibold tabular-nums">
                    = {computeCoinsPreview(1_000_000, numerator, denominator).toLocaleString()} Coins
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={minDiamonds}
                    value={exchangeInput}
                    onChange={(e) => setExchangeInput(e.target.value)}
                    placeholder={`Enter diamonds (${user.diamonds.toLocaleString()} available)`}
                    className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setExchangeInput(String(user.diamonds))}
                    className="h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0"
                  >
                    Max
                  </button>
                </div>

                {/* Quick Amount Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {[10_000, 100_000, 1_000_000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setExchangeInput(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 text-[11px] font-semibold tabular-nums transition-colors"
                    >
                      {preset.toLocaleString()} 💎
                    </button>
                  ))}
                </div>

                {isInsufficientDiamonds && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-700 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      Diamond kam hain! Aap ke account mein {user.diamonds.toLocaleString()} Diamonds
                      hain.
                    </span>
                  </div>
                )}

                {numericInput > 0 && !isInsufficientDiamonds && (
                  <div className="rounded-xl bg-teal-50 border border-teal-100 px-3.5 py-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Diamonds to deduct</span>
                      <span className="font-mono font-bold text-rose-700 tabular-nums">
                        -{numericInput.toLocaleString()} Diamonds
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-teal-800 font-medium">Coins you will receive</span>
                      <span className="font-mono font-extrabold text-teal-900 tabular-nums">
                        +{previewCoins.toLocaleString()} Coins
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isExchanging || isInsufficientDiamonds}
                  onClick={handleOpenConfirm}
                  className="w-full min-h-[44px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-semibold transition-colors"
                >
                  {isExchanging
                    ? 'Exchanging...'
                    : isInsufficientDiamonds
                      ? 'Diamond kam hain'
                      : 'Exchange Now'}
                </button>
              </div>
            </div>

            {/* Persistent Diamond Exchange History */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-teal-600" />
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Diamond Exchange History
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryLoading(true);
                    void fetchDiamondExchangeHistory().finally(() => setHistoryLoading(false));
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {diamondExchangeHistory.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  {historyLoading
                    ? 'Loading exchange history...'
                    : 'Abhi tak koi Diamond Exchange nahi hua.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {diamondExchangeHistory.map((item) => {
                    const timeStr = item.createdAtMs
                      ? new Date(item.createdAtMs).toLocaleString()
                      : 'Just now';
                    return (
                      <div key={item.txId} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 tabular-nums">
                            <span className="text-rose-600">
                              -{item.diamondsSpent.toLocaleString()} 💎
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className="text-teal-700">
                              +{item.gainedCoins.toLocaleString()} Coins
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{timeStr}</div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{item.status}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pre-Exchange Confirmation Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Diamond Exchange"
          onClick={() => {
            if (!isExchanging) setConfirmState(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  Confirm Diamond Exchange
                </h3>
              </div>
              <button
                type="button"
                disabled={isExchanging}
                onClick={() => setConfirmState(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-sm">
              <p className="text-xs text-slate-600">
                Confirm karne par itne Diamonds kat jayenge aur Coins foran wallet mein add ho jayenge:
              </p>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Diamonds Deducted</span>
                  <span className="font-mono font-bold text-rose-600 tabular-nums">
                    -{confirmState.diamonds.toLocaleString()} Diamonds
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Coins Added</span>
                  <span className="font-mono font-extrabold text-teal-700 tabular-nums">
                    +{confirmState.coins.toLocaleString()} Coins
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                  <span className="text-slate-500">Remaining Diamonds</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {Math.max(0, user.diamonds - confirmState.diamonds).toLocaleString()} Diamonds
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Server Rate</span>
                  <span>
                    {baseDiamonds.toLocaleString()} 💎 = {baseCoins.toLocaleString()} Coins
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isExchanging}
                  onClick={() => setConfirmState(null)}
                  className="h-11 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isExchanging}
                  onClick={() => void handleConfirmExchange()}
                  className="h-11 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white font-semibold text-xs transition-colors"
                >
                  {isExchanging ? 'Processing...' : 'Confirm Exchange'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Coins,
  Store,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RechargeSections } from './RechargeSections';
import { SubPageHeader } from './SubPageHeader';

export const BuyCoinsPage: React.FC = () => {
  const { user, resellerSellCoins, coinRatePkr, coinRateCoins, showToast } = useApp();
  const [resellerBuyerId, setResellerBuyerId] = useState('');
  const [resellerCoins, setResellerCoins] = useState(String(coinRateCoins));

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Recharge / Buy Coins" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Current Balance + Clear Official Coin Rate */}
        <div className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 text-white p-5 space-y-3 border border-amber-400/25">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-teal-100">My Coins Balance</div>
              <div className="font-display text-3xl font-extrabold tabular-nums mt-0.5">
                {user.coins.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-amber-300 tabular-nums">
                Official Rate: 280 Rs
              </div>
              <div className="text-[11px] text-teal-100 tabular-nums">
                = 600,000 Coins
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-teal-100 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>Verified Offline Coin Sellers</span>
            </span>
            <span className="text-amber-300">Direct Chat</span>
          </div>
        </div>

        {/* Offline Coin Sellers Only */}
        <RechargeSections />

        {/* Reseller Sell Tool (Visible when user is Official Reseller or Owner) */}
        {(user.isOfficialReseller || user.isOwner) && (
          <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
            <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
              <Store className="w-4 h-4" />
              <span>Official Reseller Console · Sell Coins to User</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={resellerBuyerId}
                onChange={(e) => setResellerBuyerId(e.target.value)}
                placeholder="Buyer User ID"
                className="h-10 px-3 rounded-xl bg-white border border-emerald-200 text-xs"
              />
              <input
                type="number"
                min={100}
                value={resellerCoins}
                onChange={(e) => setResellerCoins(e.target.value)}
                placeholder="Coins"
                className="h-10 px-3 rounded-xl bg-white border border-emerald-200 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!resellerBuyerId.trim()) {
                    showToast('Enter Buyer User ID');
                    return;
                  }
                  resellerSellCoins(resellerBuyerId.trim(), Number(resellerCoins) || 0);
                  setResellerBuyerId('');
                }}
                className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Send Coins
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export const SellCoinsPage: React.FC = () => {
  const {
    user,
    orders,
    sellCoinsToApp,
    coinRatePkr,
    coinRateCoins,
    calculateCoinsFromPkr,
    calculatePkrFromCoins,
    showToast,
  } = useApp();

  const [coinsInput, setCoinsInput] = useState('');
  const [pkrInput, setPkrInput] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const sellOrders = orders.filter((o) => o.kind === 'withdrawal');

  const coinsNum = Math.max(0, Math.floor(Number(coinsInput) || 0));
  const pkrValue = coinsNum > 0 ? calculatePkrFromCoins(coinsNum) : Math.max(0, Math.floor(Number(pkrInput) || 0));

  const handleCoinsChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setCoinsInput(clean);
    if (!clean) {
      setPkrInput('');
      return;
    }
    const num = Number(clean) || 0;
    setPkrInput(String(calculatePkrFromCoins(num)));
  };

  const handlePkrChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setPkrInput(clean);
    if (!clean) {
      setCoinsInput('');
      return;
    }
    const pkrNum = Number(clean) || 0;
    setCoinsInput(String(calculateCoinsFromPkr(pkrNum)));
  };

  const handleQuickPresetCoins = (amount: number) => {
    const clamped = Math.max(0, Math.floor(amount));
    setCoinsInput(String(clamped));
    setPkrInput(String(calculatePkrFromCoins(clamped)));
  };

  const handleSell = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNumber.trim()) {
      showToast('Enter your Bank Account Number / IBAN');
      return;
    }
    const fullBankAcc = `${bankName.trim() || 'Bank'} - ${accountTitle.trim() || 'Account'} (${accountNumber.trim()})`;
    if (sellCoinsToApp(coinsNum, 'Bank Transfer', fullBankAcc)) {
      setCoinsInput('');
      setPkrInput('');
      setBankName('');
      setAccountTitle('');
      setAccountNumber('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Sell Coins" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-900 text-white p-6 space-y-2.5">
          <div className="text-xs text-teal-200">Available Coins to Sell</div>
          <div className="font-display text-4xl font-extrabold tabular-nums">
            {user.coins.toLocaleString()}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/30 text-amber-300 text-xs font-bold tabular-nums">
            <span>
              Official Rate: {coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()} Coins
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSell}
          className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-teal-600" />
              <span>Auto-Calculate Coins &amp; Rupees</span>
            </div>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()} Coins
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Coins Amount to Sell
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={coinsInput}
                onChange={(e) => handleCoinsChange(e.target.value)}
                placeholder={`e.g., ${coinRateCoins}`}
                aria-label="Coins amount to sell"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Rupees You Receive (PKR)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pkrInput}
                onChange={(e) => handlePkrChange(e.target.value)}
                placeholder={`e.g., ${coinRatePkr}`}
                aria-label="Rupees to receive PKR"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-teal-700 tabular-nums focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Quick Amount Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: `${Math.round(coinRateCoins * 0.5).toLocaleString()} Coins`, val: Math.round(coinRateCoins * 0.5) },
              { label: `${coinRateCoins.toLocaleString()} Coins (${coinRatePkr} PKR)`, val: coinRateCoins },
              { label: `${(coinRateCoins * 2).toLocaleString()} Coins (${coinRatePkr * 2} PKR)`, val: coinRateCoins * 2 },
              ...(user.coins > 0 ? [{ label: 'MAX', val: user.coins }] : []),
            ].map((chip) => (
              <button
                type="button"
                key={chip.label}
                onClick={() => handleQuickPresetCoins(chip.val)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-[11px] font-bold text-slate-700 tabular-nums transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2.5 text-xs text-teal-800 font-bold tabular-nums flex items-center justify-between">
            <span>Selling: {coinsNum.toLocaleString()} Coins</span>
            <span>Payout Request: Rs. {pkrValue.toLocaleString()} PKR</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Payout Method</label>
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs font-bold text-teal-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-teal-600" />
                <span>Bank Account Transfer Only</span>
              </span>
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Bank Name
              </label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. Meezan Bank / HBL"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Account Title (Account Holder Name)
              </label>
              <input
                type="text"
                required
                value={accountTitle}
                onChange={(e) => setAccountTitle(e.target.value)}
                placeholder="e.g. Muhammad Ali"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Bank Account Number / IBAN
            </label>
            <input
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="e.g. PK00MEEZ0000000000000000 or Account No."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Request Payout: {coinsNum.toLocaleString()} Coins ({pkrValue.toLocaleString()} PKR)</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 justify-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
            <span>Pending Owner Payout review · Logged in Coin History &amp; Orders</span>
          </div>
        </form>

        {sellOrders.length > 0 && (
          <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-900">
              Recent Payout Orders ({sellOrders.length})
            </h3>
            {sellOrders.slice(0, 6).map((ord) => (
              <div
                key={ord.orderId}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    Rs. {ord.pkrAmount.toLocaleString()} PKR · {ord.method}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    Account: {ord.accountOrTxId}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize shrink-0 ${
                    ord.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-700'
                      : ord.status === 'rejected'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {ord.status}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
};

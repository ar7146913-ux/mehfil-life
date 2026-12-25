import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Coins,
  History,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useApp, formatPkrLive } from '../../context/AppContext';
import { isVerifiedOwnerIdentity } from '../../firebase';
import { GenderTag, RoleBadges } from '../OfficialBadges';

export const CoinSellerPanel: React.FC = () => {
  const {
    user,
    firebaseUser,
    goBack,
    showToast,
    resellerSellCoins,
    sellerTransactions,
    lookupUserById,
    openSubPage,
    coinRatePkr,
    coinRateCoins,
    sellerConfig,
    updateWhatsappNumber,
  } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [buyerId, setBuyerId] = useState('');
  const [pkrAmountInput, setPkrAmountInput] = useState<string>('280');
  const [whatsappInput, setWhatsappInput] = useState(user.whatsappNumber || '');
  const [historyView, setHistoryView] = useState<'sent' | 'received'>('sent');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModalData, setSuccessModalData] = useState<{
    buyerId: string;
    buyerName: string;
    coins: number;
    pkr: number;
    date: string;
  } | null>(null);

  const mySentTransactions = sellerTransactions.filter(
    (tx) => isVerifiedOwner || tx.sellerId === user.userId || tx.sellerName === user.nickname
  );
  const myReceivedTransactions = sellerTransactions.filter(
    (tx) => tx.buyerId === user.userId
  );

  const numPkr = parseFloat(pkrAmountInput.replace(/,/g, '')) || 0;
  const calculatedCoins =
    numPkr > 0 ? Math.round((numPkr * coinRateCoins) / Math.max(1, coinRatePkr)) : 0;
  const mySellerRecord =
    sellerConfig.sellerRecords[user.userId] || sellerConfig.sellerRecords[firebaseUser?.uid || ''];
  const isSellerExpired =
    mySellerRecord?.validityMode === '30d' &&
    mySellerRecord.expiresAt > 0 &&
    Date.now() > mySellerRecord.expiresAt;

  const buyerLookup = buyerId.trim() ? lookupUserById(buyerId.trim()) : null;

  const handlePkrInputChange = (val: string) => {
    const clean = val.replace(/[^0-9.]/g, '');
    setPkrAmountInput(clean);
  };

  const handleSendCoins = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = buyerId.trim();
    if (!cleanId) {
      showToast('Please enter the buyer Mehfil Life ID Number');
      return;
    }
    if (calculatedCoins <= 0 || numPkr <= 0) {
      showToast('Please enter a valid amount received in PKR');
      return;
    }

    if (!user.isOfficialReseller && !isVerifiedOwner) {
      showToast('Only Owner-assigned Official Resellers can send coins');
      return;
    }

    // Check balance for non-owners
    if (!isVerifiedOwner && user.coins < calculatedCoins) {
      showToast(`Stock insufficient: you have ${user.coins.toLocaleString()} Coins. You can top up test stock.`);
      return;
    }

    setIsSubmitting(true);
    const success = resellerSellCoins(cleanId, calculatedCoins, 'Bank Transfer', 'Direct Transfer');
    setIsSubmitting(false);

    if (success) {
      setSuccessModalData({
        buyerId: cleanId,
        buyerName: buyerLookup?.name || `User ${cleanId}`,
        coins: calculatedCoins,
        pkr: numPkr,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setBuyerId('');
      setPkrAmountInput('');
    }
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
              <h1 className="font-display font-bold text-base text-white">Coin Seller Panel</h1>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-extrabold flex items-center gap-0.5">
                <BadgeCheck className="w-3 h-3 text-emerald-400" />
                OFFICIAL
              </span>
            </div>
            <p className="text-[11px] text-teal-200/80">Offline Coin Purchase & Transfer Portal</p>
          </div>
        </div>

        {/* Live Standard Rate Badge */}
        <div className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/30 text-xs font-mono font-bold text-amber-300">
          <span>1 Coin = 0.000466 PKR</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        {/* Seller Info & Stock Card */}
        <section className="rounded-3xl p-4 bg-gradient-to-br from-slate-900 via-teal-950/40 to-slate-900 border border-teal-500/25 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-36 h-36 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-teal-800 border-2 border-amber-400/70 overflow-hidden flex items-center justify-center shrink-0">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.nickname} className="w-full h-full object-cover" />
                ) : (
                  <ShieldCheck className="w-6 h-6 text-amber-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-bold text-sm text-white truncate">
                    {user.nickname || 'Coin Seller'}
                  </span>
                  <GenderTag gender={user.gender} />
                  <RoleBadges
                    isOwner={isVerifiedOwner}
                    isOfficial={user.isOfficial}
                    isOfficialReseller={user.isOfficialReseller}
                    dark
                    compact
                  />
                </div>
                <div className="text-[11px] font-mono text-teal-200/80">
                  Seller ID: {user.userId || 'Assigning...'}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[10px] uppercase font-bold text-teal-300 tracking-wider">
                Seller Stock
              </div>
              <div className="font-mono font-black text-amber-300 text-base sm:text-lg flex items-center justify-end gap-1">
                <Coins className="w-4 h-4 text-amber-400" />
                {isVerifiedOwner ? 'Unlimited 👑' : `${user.coins.toLocaleString()} 🪙`}
              </div>
            </div>
          </div>

          {/* Wallet recharge link if seller stock is low */}
          {!isVerifiedOwner && user.coins < 600000 && (
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-teal-200/90 text-[11px]">Need more seller coin stock?</span>
              <button
                type="button"
                onClick={() => openSubPage('wallet')}
                className="px-2.5 py-1 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/40 text-[11px] font-bold transition-colors"
              >
                Recharge in Wallet
              </button>
            </div>
          )}
        </section>

        {/* WhatsApp Number Settings Card */}
        <section className="rounded-3xl p-4 bg-slate-900 border border-emerald-500/30 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-xs text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>📱 Your WhatsApp Number (For Buyers)</span>
            </h3>
            <span className="text-[11px] text-teal-200/80">Optional</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={whatsappInput}
              onChange={(e) => setWhatsappInput(e.target.value)}
              placeholder="e.g. +923001234567"
              className="flex-1 h-11 bg-white/10 border border-white/20 focus:border-emerald-400 rounded-xl px-3.5 text-sm font-mono text-white placeholder:text-teal-200/40 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => updateWhatsappNumber(whatsappInput)}
              className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition-colors"
            >
              Save Number
            </button>
          </div>
        </section>

        {/* Super Simple Send Coins Form */}
        <section className="rounded-3xl p-5 bg-slate-900/95 border border-white/15 shadow-2xl space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-amber-400" />
              <span>Send Coins Instantly</span>
            </h2>
            <span className="text-[11px] font-mono text-teal-300">Rate: 1 Coin = 0.000466 PKR</span>
          </div>

          <form onSubmit={handleSendCoins} className="space-y-4">
            {/* 1. Receiver ID */}
            <div>
              <label className="block text-xs font-bold text-teal-200 mb-1.5">
                1. Receiver ID (Type ID where coins are going)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={buyerId}
                  onChange={(e) => setBuyerId(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 2481953"
                  maxLength={10}
                  className="w-full h-12 bg-white/10 focus:bg-white/15 border border-white/20 focus:border-amber-400 rounded-2xl pl-11 pr-24 text-base font-mono font-bold text-white placeholder:text-teal-200/40 focus:outline-none transition-colors"
                />
                <Search className="w-5 h-5 text-teal-300 absolute left-3.5 top-3.5 pointer-events-none" />

                {user.userId && buyerId !== user.userId && (
                  <button
                    type="button"
                    onClick={() => setBuyerId(user.userId)}
                    className="absolute right-2 top-2 h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-bold text-teal-200 border border-white/10 transition-colors"
                  >
                    My ID
                  </button>
                )}
              </div>

              {buyerId.trim() && (
                <div className="mt-2 px-3 py-2 rounded-xl bg-teal-950/60 border border-teal-400/30 flex items-center justify-between text-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-teal-200">Receiver:</span>
                    <span className="font-bold text-white">
                      {buyerLookup?.name || `Mehfil User ${buyerId}`}
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    Valid ID
                  </span>
                </div>
              )}
            </div>

            {/* 2. Amount Received (PKR) */}
            <div>
              <label className="block text-xs font-bold text-teal-200 mb-1.5">
                2. Buyer Cash / Transfer Amount (PKR)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={pkrAmountInput}
                  onChange={(e) => handlePkrInputChange(e.target.value)}
                  placeholder="e.g. 280"
                  className="w-full h-12 bg-white/10 focus:bg-white/15 border border-white/20 focus:border-amber-400 rounded-2xl pl-4 pr-16 text-lg font-mono font-bold text-amber-300 placeholder:text-teal-200/40 focus:outline-none transition-colors"
                />
                <span className="absolute right-4 top-3.5 text-xs font-mono font-bold text-teal-200/80">
                  PKR
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[280, 560, 1400, 2800, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setPkrAmountInput(String(amt))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
                      numPkr === amt
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-white/10 text-teal-200 border-white/10 hover:bg-white/20'
                    }`}
                  >
                    Rs. {amt}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Auto Coins Display */}
            <div className="rounded-2xl p-4 bg-teal-950/70 border border-teal-400/40 space-y-1">
              <div className="text-[11px] font-bold text-teal-300 uppercase tracking-wider flex flex-wrap items-center justify-between gap-1">
                <span>
                  3. Auto Rate ({coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()})
                </span>
                <span className="text-amber-300 font-mono">
                  {mySellerRecord
                    ? mySellerRecord.validityMode === 'permanent'
                      ? 'Permanent Seller'
                      : isSellerExpired
                        ? 'Tag Expired'
                        : `Valid till ${new Date(mySellerRecord.expiresAt).toLocaleDateString()}`
                    : 'Instant Delivery'}
                </span>
              </div>
              <div className="font-mono font-black text-2xl text-amber-300 tabular-nums">
                {calculatedCoins > 0 ? `${calculatedCoins.toLocaleString()} Coins` : '0 Coins'}
              </div>
              <div className="text-[11px] text-teal-200/80 font-mono">
                {calculatedCoins >= 100000
                  ? `≈ ${(calculatedCoins / 100000).toFixed(2)} Lakh Coins · Seller Balance decreases, Buyer increases`
                  : `Example: ${coinRatePkr.toLocaleString()} Rs = ${coinRateCoins.toLocaleString()} Coins`}
              </div>
            </div>

            {/* SEND COINS INSTANTLY Button */}
            <button
              type="submit"
              disabled={isSubmitting || !buyerId.trim() || calculatedCoins <= 0}
              className={`w-full h-14 rounded-2xl font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl transition-all ${
                !buyerId.trim() || calculatedCoins <= 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                  : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 border border-amber-300/80 hover:brightness-105 active:scale-[0.99] animate-neon-glow'
              }`}
            >
              <Send className="w-5 h-5" />
              <span>
                {calculatedCoins > 0
                  ? `SEND COINS INSTANTLY (${calculatedCoins.toLocaleString()} Coins)`
                  : 'SEND COINS INSTANTLY'}
              </span>
            </button>
          </form>
        </section>

        {/* History Section for Both Seller (Sent) and Buyer (Received) */}
        <section className="rounded-3xl p-4 sm:p-5 bg-slate-900/90 border border-white/10 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <History className="w-4 h-4 text-teal-300" />
              <span>Transfer History</span>
            </h2>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => setHistoryView('sent')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  historyView === 'sent' ? 'bg-amber-400 text-slate-950' : 'text-teal-200'
                }`}
              >
                Seller Sent ({mySentTransactions.length})
              </button>
              <button
                type="button"
                onClick={() => setHistoryView('received')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  historyView === 'received' ? 'bg-emerald-400 text-slate-950' : 'text-teal-200'
                }`}
              >
                Buyer Received ({myReceivedTransactions.length})
              </button>
            </div>
          </div>

          {(() => {
            const rows = historyView === 'sent' ? mySentTransactions : myReceivedTransactions;
            if (rows.length === 0) {
              return (
                <div className="py-8 text-center text-teal-200/60 text-xs rounded-2xl bg-white/5 border border-white/10">
                  <Wallet className="w-8 h-8 text-teal-400/40 mx-auto mb-2" />
                  <p>
                    {historyView === 'sent'
                      ? 'No coin sales sent yet.'
                      : 'No seller transfers received on your ID yet.'}
                  </p>
                </div>
              );
            }
            return (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {rows.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-2xl p-3 bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white">
                          {historyView === 'sent' ? `To Buyer: ${tx.buyerId}` : `From Seller: ${tx.sellerId}`}
                        </span>
                        <span className="text-[11px] text-teal-200 truncate">
                          ({historyView === 'sent' ? tx.buyerName : tx.sellerName})
                        </span>
                      </div>
                      <div className="text-[10px] text-teal-200/70 flex items-center gap-2 mt-0.5 font-mono">
                        <span>Rs. {tx.pkrAmount.toLocaleString()}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {tx.date}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono font-black text-xs sm:text-sm ${
                          historyView === 'sent' ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {historyView === 'sent' ? '-' : '+'}
                        {tx.coins.toLocaleString()} Coins
                      </div>
                      <div className="text-[10px] text-emerald-400 font-bold flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{tx.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </section>
      </main>

      {/* Success Modal */}
      {successModalData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-amber-400/50 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 mx-auto flex items-center justify-center shadow-lg animate-bounce">
              <CheckCircle2 className="w-9 h-9 text-slate-950" />
            </div>

            <div>
              <h3 className="font-display font-black text-xl text-white">Coins Sent Successfully!</h3>
              <p className="text-xs text-teal-200/90 mt-1">
                Delivered instantly to buyer&apos;s Mehfil Life wallet.
              </p>
            </div>

            <div className="rounded-2xl p-3.5 bg-white/5 border border-white/10 space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-teal-200/80">Buyer ID:</span>
                <span className="font-bold text-white">{successModalData.buyerId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-teal-200/80">Buyer Name:</span>
                <span className="font-bold text-white">{successModalData.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-teal-200/80">Coins Sent:</span>
                <span className="font-black text-amber-300">{successModalData.coins.toLocaleString()} Coins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-teal-200/80">Amount Received:</span>
                <span className="font-bold text-emerald-400">{successModalData.pkr.toLocaleString()} PKR</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSuccessModalData(null)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-display font-black text-xs uppercase tracking-wider shadow-lg hover:brightness-105 transition-all"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

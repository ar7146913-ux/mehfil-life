import React, { useEffect, useMemo, useState } from 'react';
import { Coins, Crown, Play, Send, Sparkles, Users, Volume2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RoomGift } from '../../data/roomGiftsData';

export type GiftPanelTab = 'gifts' | 'customized' | 'lucky' | 'cp' | 'svip' | 'country' | 'rocket';

interface SeatedSpeaker {
  seatIndex: number;
  name: string;
  uid?: string;
  avatar?: string;
}

interface GiftPanelModalProps {
  open: boolean;
  initialTab?: GiftPanelTab;
  recipientName: string;
  hostName: string;
  hostUid?: string;
  hostAvatar?: string;
  seatedSpeakers: SeatedSpeaker[];
  onClose: () => void;
  onTriggerAnimation: (
    gift: RoomGift,
    qty: number,
    isPreview?: boolean,
    fx?: { isRain?: boolean; isBlast?: boolean },
    customRecipient?: string | string[]
  ) => void;
  onOpenRocketBoard?: () => void;
  onOpenWallet?: () => void;
  onOpenSvip?: () => void;
}

function formatGiftScale(price: number): string {
  if (price >= 10_000_000) {
    const cr = price / 10_000_000;
    return `${Number.isInteger(cr) ? cr : cr.toFixed(2)} Crore`;
  }
  if (price >= 100_000) {
    const lakh = price / 100_000;
    return `${Number.isInteger(lakh) ? lakh : lakh.toFixed(2)} Lakh`;
  }
  return '';
}

export const GiftPanelModal: React.FC<GiftPanelModalProps> = ({
  open,
  recipientName,
  hostName,
  hostUid,
  seatedSpeakers,
  onClose,
  onTriggerAnimation,
  onOpenWallet,
}) => {
  const { user, roomGifts, sendGiftTransaction, showToast, toggleFullScreenGiftAnimation } = useApp();
  const enabledGifts = useMemo(
    () => roomGifts.filter((g) => g.isEnabled !== false),
    [roomGifts]
  );

  const [selectedGiftId, setSelectedGiftId] = useState<string>(enabledGifts[0]?.id || '');
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [targetSelection, setTargetSelection] = useState<string>('default');
  const [sending, setSending] = useState<boolean>(false);

  useEffect(() => {
    if (enabledGifts.length > 0 && !enabledGifts.some((g) => g.id === selectedGiftId)) {
      setSelectedGiftId(enabledGifts[0].id);
    }
  }, [enabledGifts, selectedGiftId]);

  const uniqueRecipients = useMemo(() => {
    const map = new Map<string, string>();
    if (hostName) map.set(hostName, hostName);
    seatedSpeakers.forEach((s) => {
      if (s.name) map.set(s.name, s.name);
    });
    return Array.from(map.values());
  }, [hostName, seatedSpeakers]);

  if (!open) return null;

  const selectedGift = enabledGifts.find((g) => g.id === selectedGiftId) || enabledGifts[0];
  if (!selectedGift) {
    return (
      <div
        className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Room Gifts"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#04231c] via-[#061816] to-slate-950 text-white border border-emerald-400/30 shadow-2xl p-6 text-center space-y-3"
        >
          <Crown className="w-8 h-8 text-amber-400 mx-auto opacity-80" />
          <h2 className="font-display font-bold text-base">No Gifts Available</h2>
          <p className="text-xs text-emerald-100/75">
            No gifts available right now. Check back soon!
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const resolvedTargets: string[] =
    targetSelection === 'all' && uniqueRecipients.length > 0
      ? uniqueRecipients
      : [targetSelection === 'default' ? recipientName || hostName : targetSelection];

  const totalCost = selectedGift.price * selectedQty * resolvedTargets.length;
  const canAfford = user.coins >= totalCost;
  const fullAnimOn = user.fullScreenGiftAnimation !== false;

  const resolveRecipientUid = (targetName: string): string | undefined => {
    if (targetName === hostName && hostUid) return hostUid;
    const seatMatch = seatedSpeakers.find((s) => s.name === targetName && s.uid);
    return seatMatch?.uid;
  };

  const handleSend = async () => {
    if (sending) return;
    if (user.coins < totalCost) {
      showToast(
        `Coins kam hain! Need ${totalCost.toLocaleString()} Coins (Your balance: ${user.coins.toLocaleString()})`
      );
      return;
    }
    setSending(true);
    try {
      const perTargetCoins = selectedGift.price * selectedQty;
      const res = await sendGiftTransaction({
        giftName: selectedGift.name,
        quantity: selectedQty,
        roomName: hostName || 'Live Room',
        isRocket: selectedGift.specialScene === 'rocket',
        targets: resolvedTargets.map((name) => ({
          uid: resolveRecipientUid(name),
          name,
          perTargetCoins,
        })),
      });
      if (!res.ok) return;
      onClose();
      onTriggerAnimation(selectedGift, selectedQty, false, {}, resolvedTargets);
    } finally {
      setSending(false);
    }
  };

  const handlePreview = () => {
    onClose();
    onTriggerAnimation(selectedGift, 1, true, {}, resolvedTargets[0]);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Send Room Gift"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#04231c] via-[#061816] to-slate-950 text-white border border-emerald-400/30 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-bold text-sm text-white">Room Gifts ({enabledGifts.length})</h2>
              <p className="text-[11px] text-emerald-200/80">
                Fullscreen Gift Effect: {fullAnimOn ? 'ON (Default)' : 'OFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullScreenGiftAnimation}
              title="Toggle Full Screen Gift Animation"
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                fullAnimOn
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/10 border-white/15 text-slate-300'
              }`}
            >
              FX {fullAnimOn ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-2.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 font-mono text-xs font-bold flex items-center gap-1.5 hover:bg-amber-400/25"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{user.coins.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Gift Panel"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recipient Picker */}
        <div className="px-4 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>To:</span>
          </span>
          <button
            type="button"
            onClick={() => setTargetSelection('default')}
            className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 border transition-colors ${
              targetSelection === 'default'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
            }`}
          >
            {recipientName || hostName}
          </button>
          {uniqueRecipients
            .filter((name) => name !== (recipientName || hostName))
            .map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => setTargetSelection(name)}
                className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 border transition-colors ${
                  targetSelection === name
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
                }`}
              >
                {name}
              </button>
            ))}
          {uniqueRecipients.length > 1 && (
            <button
              type="button"
              onClick={() => setTargetSelection('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 border transition-colors ${
                targetSelection === 'all'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
              }`}
            >
              All Mic ({uniqueRecipients.length})
            </button>
          )}
        </div>

        {/* Gift Catalog List */}
        <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
          {enabledGifts.map((gift) => {
            const active = gift.id === selectedGift.id;
            const scaleLabel = formatGiftScale(gift.price);
            return (
              <div
                key={gift.id}
                onClick={() => setSelectedGiftId(gift.id)}
                className={`rounded-2xl p-3 border transition-all cursor-pointer flex items-center gap-3.5 ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-amber-400/10 border-amber-400 shadow-lg shadow-amber-500/10'
                    : 'bg-white/5 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-950 border border-amber-300/40 shrink-0 flex items-center justify-center">
                  {gift.thumbnailUrl || gift.imageUrl ? (
                    <img
                      src={gift.thumbnailUrl || gift.imageUrl}
                      alt={gift.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl">{gift.icon}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display font-extrabold text-sm text-white truncate">
                      {gift.name}
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-[10px] font-bold text-amber-300 shrink-0 uppercase">
                      {gift.videoUrl ? 'MP4' : gift.imageUrl ? 'FX IMG' : '5s FX'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-amber-300 font-mono font-extrabold text-xs">
                    <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{gift.price.toLocaleString()} Coins</span>
                    {scaleLabel && (
                      <span className="text-[10px] font-sans font-semibold text-amber-200/80">
                        ({scaleLabel})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-200/80">
                    {gift.videoUrl ? (
                      <>
                        <Volume2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>Fullscreen MP4 · Original Audio</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                        <span>Fullscreen 5s Room Animation</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Quantity & Actions */}
        <div className="p-4 pt-2 border-t border-white/10 bg-black/30 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5">
              {[1, 2, 5, 10].map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => setSelectedQty(q)}
                  className={`min-h-[38px] px-2.5 rounded-xl font-mono text-xs font-bold border transition-colors ${
                    selectedQty === q
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                  }`}
                >
                  x{q}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-1 justify-end">
              <button
                type="button"
                onClick={handlePreview}
                className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-amber-300" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => void handleSend()}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg transition-all ${
                  sending
                    ? 'bg-slate-700 text-slate-300 cursor-wait'
                    : canAfford
                      ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:brightness-105 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/30'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : `Send (${totalCost.toLocaleString()})`}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Loader2, MessageCircle, ShieldCheck, Store, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RoleBadges, isUserCurrentlyOnline } from '../OfficialBadges';

export const RechargeSections: React.FC = () => {
  const {
    managedUsers,
    user,
    openDirectConversation,
    openUserProfile,
    lookupUserOrRoomById,
    signInWithGoogle,
    setActiveTab,
    firebaseUser,
    showToast,
  } = useApp();

  const [openingSellerKey, setOpeningSellerKey] = useState<string | null>(null);

  const offlineSellers = React.useMemo(() => {
    const list = [...(managedUsers || [])];
    if (user.isOfficialReseller && !list.some((u) => u.userId === user.userId || u.uid === firebaseUser?.uid)) {
      list.unshift({
        id: firebaseUser?.uid || user.userId,
        uid: firebaseUser?.uid,
        userId: user.userId,
        name: user.nickname,
        avatarUrl: user.avatarUrl,
        coins: user.coins,
        diamonds: user.diamonds,
        level: user.level,
        vipLevel: user.vipLevel,
        svipLevel: user.svipLevel,
        hasM2: user.hasM2,
        isOwner: false,
        isOfficial: user.isOfficial,
        isOfficialHost: user.isOfficialHost,
        isOfficialReseller: true,
        isBanned: false,
        isMuted: false,
        ownedItemIds: [],
        whatsappNumber: user.whatsappNumber,
        isOnline: true,
        lastSeenAt: Date.now(),
      });
    }
    return list
      .filter((u) => u.isOfficialReseller)
      .map((u) => (u.userId === user.userId || u.uid === firebaseUser?.uid ? { ...u, whatsappNumber: user.whatsappNumber || u.whatsappNumber } : u));
  }, [managedUsers, user, firebaseUser?.uid]);

  const handleChatSeller = async (seller: (typeof offlineSellers)[number]) => {
    const key = seller.uid || seller.userId || seller.id;
    if (openingSellerKey) return;
    setOpeningSellerKey(key);
    try {
      if (!firebaseUser?.emailVerified) {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          showToast('Please sign in with Google to chat live with seller');
          return;
        }
      }

      let targetUid = seller.uid;
      if (!targetUid && seller.userId) {
        const { user: cloudMatch } = await lookupUserOrRoomById(seller.userId);
        targetUid = cloudMatch?.uid;
      }

      if (!targetUid) {
        showToast('Seller account is not synced to cloud yet');
        return;
      }

      const convId = await openDirectConversation(targetUid, seller.name, seller.avatarUrl, {
        mehfilId: seller.userId,
        isOfficial: seller.isOfficial,
        isOfficialReseller: seller.isOfficialReseller,
        isOnline: seller.isOnline,
        lastSeenAt: seller.lastSeenAt,
      });

      if (convId) {
        setActiveTab('message');
      }
    } finally {
      setOpeningSellerKey(null);
    }
  };

  return (
    <section aria-label="Offline Coin Sellers" className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-base font-extrabold text-slate-900">
          Offline Coin Sellers
        </h2>
        <span className="text-xs font-semibold text-teal-700 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Verified</span>
        </span>
      </div>

      {offlineSellers.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-2 shadow-xs">
          <Store className="w-9 h-9 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">No Offline Sellers available</div>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Verified offline sellers created by the Owner will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {offlineSellers.map((seller) => {
            const online = isUserCurrentlyOnline(seller.isOnline, seller.lastSeenAt);
            const rowKey = seller.uid || seller.userId || seller.id;
            const isOpening = openingSellerKey === rowKey;
            const hasWhatsapp = Boolean(seller.whatsappNumber && seller.whatsappNumber.trim().length >= 5);
            return (
              <div
                key={rowKey}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    openUserProfile({
                      uid: seller.uid,
                      userId: seller.userId,
                      name: seller.name,
                      avatarUrl: seller.avatarUrl,
                      frameId: seller.equippedFrame,
                      vehicleId: seller.equippedVehicle,
                      level: seller.level,
                      gender: seller.gender,
                      vipLevel: seller.vipLevel,
                      svipLevel: seller.svipLevel,
                      isOwner: seller.isOwner,
                      isOfficial: seller.isOfficial,
                      isOfficialHost: seller.isOfficialHost,
                      isOfficialReseller: seller.isOfficialReseller,
                      isOnline: seller.isOnline,
                      lastSeenAt: seller.lastSeenAt,
                    })
                  }
                  className="flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="relative w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                      {seller.avatarUrl ? (
                        <img
                          src={seller.avatarUrl}
                          alt={seller.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-emerald-700" />
                      )}
                    </div>
                    <span
                      title={online ? 'Online' : 'Offline'}
                      className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        online ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{seller.name}</span>
                      <RoleBadges isOfficial={seller.isOfficial} isOfficialReseller compact />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="text-slate-500 font-mono">
                        ID: {seller.userId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                          online ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            online ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span>{online ? 'Online' : 'Offline'}</span>
                      </span>
                    </div>
                    {hasWhatsapp && (
                      <div className="text-xs text-emerald-700 font-mono font-bold flex items-center gap-1">
                        <span>WhatsApp: {seller.whatsappNumber}</span>
                      </div>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasWhatsapp && (
                    <button
                      type="button"
                      onClick={() => {
                        const cleanNum = seller.whatsappNumber!.replace(/[^0-9]/g, '');
                        window.open(`https://wa.me/${cleanNum}?text=Hi%20${encodeURIComponent(seller.name)},%20I%20want%20to%20buy%20coins%20on%20Mehfil%20Life`, '_blank');
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      title="Open WhatsApp Chat"
                    >
                      <span className="text-sm">💬</span>
                      <span className="hidden sm:inline">WhatsApp</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isOpening}
                    onClick={() => void handleChatSeller(seller)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    {isOpening ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MessageCircle className="w-4 h-4" />
                    )}
                    <span>{isOpening ? 'Opening...' : 'Chat'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

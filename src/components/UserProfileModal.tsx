import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  Coins,
  Copy,
  Gift,
  Loader2,
  LogOut,
  MessageCircle,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, isVerifiedOwnerIdentity, OWNER_USER_ID } from '../firebase';
import { DirectChatMessage, FollowRecord, ManagedUser } from '../types/app';
import { LuxuryAvatarWithFrame } from './LuxuryAvatarFrame';
import {
  GenderTag,
  getGoldenNameClass,
  isUserCurrentlyOnline,
  MehfilLevelBadge,
  RoleBadges,
} from './OfficialBadges';
import { ReportModal } from './ReportModal';

export const UserProfileModal: React.FC = () => {
  const {
    profileStack,
    backUserProfile,
    closeUserProfile,
    openUserProfile,
    resolveCloudUserProfile,
    user,
    firebaseUser,
    activeRoom,
    rooms,
    joinRoom,
    openMyOwnRoom,
    setActiveTab,
    openSubPage,
    managedUsers,
    cloudFollowing,
    cloudFollowers,
    toggleFollowUser,
    subscribeUserFollowGraph,
    openDirectConversation,
    subscribeDirectMessages,
    sendDirectMessage,
    requestRoomGiftForUser,
    roomGifts,
    sendGiftTransaction,
    recordDirectProfileGift,
    triggerRoomSeatLeave,
    triggerRoomSeatRemove,
    toggleBlockUser,
    signInWithGoogle,
    showToast,
  } = useApp();

  const currentTarget = profileStack.length > 0 ? profileStack[profileStack.length - 1] : null;
  const targetKey = currentTarget
    ? `${profileStack.length}:${currentTarget.uid || ''}:${currentTarget.userId || ''}:${currentTarget.name || ''}`
    : '';

  const [resolving, setResolving] = useState(false);
  const [cloudDoc, setCloudDoc] = useState<ManagedUser | null>(null);
  const [profileFollowers, setProfileFollowers] = useState<FollowRecord[]>([]);
  const [profileFollowing, setProfileFollowing] = useState<FollowRecord[]>([]);
  const [socialTab, setSocialTab] = useState<'Followers' | 'Following' | null>(null);

  const [viewMode, setViewMode] = useState<'profile' | 'chat' | 'gift'>('profile');

  // Inline DM chat state (used when chatting without leaving an active room)
  const [chatConvId, setChatConvId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<DirectChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [openingChat, setOpeningChat] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Inline gift picker state (used when gifting outside a room)
  const enabledGifts = useMemo(
    () => roomGifts.filter((g) => g.isEnabled !== false),
    [roomGifts]
  );
  const [selectedGiftId, setSelectedGiftId] = useState<string>(enabledGifts[0]?.id || '');
  const [selectedQty, setSelectedQty] = useState<number>(1);

  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (enabledGifts.length > 0 && !enabledGifts.some((g) => g.id === selectedGiftId)) {
      setSelectedGiftId(enabledGifts[0].id);
    }
  }, [enabledGifts, selectedGiftId]);

  // Reset & resolve target whenever top of stack changes so stale user data NEVER flashes
  useEffect(() => {
    setSocialTab(null);
    setViewMode('profile');
    setChatConvId(null);
    setChatMessages([]);
    setChatInput('');
    setCloudDoc(null);
    setProfileFollowers([]);
    setProfileFollowing([]);

    if (!currentTarget) {
      setResolving(false);
      return;
    }

    let cancelled = false;
    setResolving(true);
    void resolveCloudUserProfile({
      uid: currentTarget.uid,
      userId: currentTarget.userId,
      name: currentTarget.name,
    })
      .then((found) => {
        if (cancelled) return;
        setCloudDoc(found);
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetKey]);

  const isNumericMehfilId = (v?: string | null) => Boolean(v && /^\d{6,10}$/.test(v.trim()));
  const isFirebaseUidLike = (v?: string | null) =>
    Boolean(v && v !== 'local' && !isNumericMehfilId(v) && /^[a-zA-Z0-9_-]{16,128}$/.test(v.trim()));

  const resolvedUid = useMemo(() => {
    if (!currentTarget) return '';
    if (isFirebaseUidLike(cloudDoc?.uid)) return cloudDoc!.uid!.trim();
    if (isFirebaseUidLike(currentTarget.uid)) return currentTarget.uid!.trim();
    const targetNumericId = isNumericMehfilId(currentTarget.userId)
      ? currentTarget.userId!.trim()
      : isNumericMehfilId(currentTarget.uid)
        ? currentTarget.uid!.trim()
        : '';
    if (targetNumericId && user.userId && targetNumericId === user.userId) {
      return firebaseUser?.uid || '';
    }
    const matched = managedUsers.find(
      (mu) =>
        (targetNumericId && mu.userId === targetNumericId) ||
        (currentTarget.name && mu.name.toLowerCase() === currentTarget.name.toLowerCase())
    );
    return isFirebaseUidLike(matched?.uid) ? matched!.uid!.trim() : '';
  }, [currentTarget, cloudDoc?.uid, firebaseUser?.uid, user.userId, managedUsers]);

  const isSelf = Boolean(
    currentTarget &&
      ((resolvedUid && firebaseUser?.uid && resolvedUid === firebaseUser.uid) ||
        (currentTarget.userId && user.userId && currentTarget.userId === user.userId) ||
        (cloudDoc?.userId && user.userId && cloudDoc.userId === user.userId))
  );

  // Live Firestore document subscription for exact resolved UID
  useEffect(() => {
    if (!currentTarget || !resolvedUid || isSelf || !firebaseUser) return;
    const ref = doc(db, 'users', resolvedUid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data() as Record<string, unknown>;
        setCloudDoc({
          id: snap.id,
          uid: snap.id,
          userId:
            typeof d.mehfilId === 'string' && /^\d{6,10}$/.test(d.mehfilId.trim())
              ? d.mehfilId.trim()
              : '',
          name: String(d.nickname || currentTarget.name || 'Mehfil User'),
          gender: d.gender === 'Male' || d.gender === 'Female' ? d.gender : '',
          avatarUrl: typeof d.avatarUrl === 'string' && d.avatarUrl ? d.avatarUrl : undefined,
          equippedFrame: typeof d.equippedFrame === 'string' && d.equippedFrame ? d.equippedFrame : null,
          equippedVehicle:
            typeof d.equippedVehicle === 'string' && d.equippedVehicle ? d.equippedVehicle : null,
          coins: 0,
          diamonds: 0,
          level: Number(d.level || 0),
          vipLevel: Number(d.vipLevel || 0),
          svipLevel: Number(d.svipLevel || 0),
          hasM2: Boolean(d.hasM2),
          isOwner: String(d.mehfilId || '') === OWNER_USER_ID,
          isOfficial: Boolean(d.isOfficial),
          isOfficialHost: Boolean(d.isOfficialHost),
          isOfficialReseller: Boolean(d.isOfficialReseller),
          isBanned: Boolean(d.isBanned),
          isMuted: Boolean(d.isMutedByOwner),
          ownedItemIds: Array.isArray(d.ownedItemIds) ? (d.ownedItemIds as string[]) : [],
          bio: typeof d.bio === 'string' ? d.bio : '',
          country: typeof d.country === 'string' ? d.country : '',
          countryFlag: typeof d.countryFlag === 'string' ? d.countryFlag : '',
          followers: Number(d.followers || 0),
          following: Number(d.following || 0),
          visitors: Number(d.visitors || 0),
          isOnline: Boolean(d.isOnline),
          lastSeenAt: typeof d.lastSeenAt === 'number' ? d.lastSeenAt : undefined,
        });
      },
      (err) => {
        console.error('[Profile] Live profile snapshot error:', err, { resolvedUid });
      }
    );
    return () => unsub();
  }, [targetKey, resolvedUid, isSelf, Boolean(firebaseUser)]);

  // Live Follow graph subscription for exact resolved UID
  useEffect(() => {
    if (!currentTarget) return;
    if (isSelf) {
      setProfileFollowers(cloudFollowers);
      setProfileFollowing(cloudFollowing);
      return;
    }
    if (!resolvedUid) {
      setProfileFollowers([]);
      setProfileFollowing([]);
      return;
    }
    const unsub = subscribeUserFollowGraph(resolvedUid, ({ followers, following }) => {
      setProfileFollowers(followers);
      setProfileFollowing(following);
    });
    return () => unsub();
  }, [targetKey, resolvedUid, isSelf, isSelf ? cloudFollowers : null, isSelf ? cloudFollowing : null]);

  // Subscribe inline DM messages when chat view is active
  useEffect(() => {
    if (viewMode !== 'chat' || !chatConvId) return;
    const unsub = subscribeDirectMessages(chatConvId, (msgs) => {
      setChatMessages(msgs);
    });
    return () => unsub();
  }, [viewMode, chatConvId]);

  useEffect(() => {
    if (viewMode === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages.length, viewMode]);

  if (!currentTarget) return null;

  // Build authentic display fields (Self -> live UserState; Other -> live Firestore doc -> target fallback)
  const displayName = isSelf
    ? user.nickname.trim() || 'Mehfil User'
    : cloudDoc?.name || currentTarget.name || 'Mehfil User';
  const rawTargetNumericId = isNumericMehfilId(currentTarget.userId)
    ? currentTarget.userId!.trim()
    : isNumericMehfilId(currentTarget.uid)
      ? currentTarget.uid!.trim()
      : '';
  const displayUserId = isSelf
    ? (isNumericMehfilId(user.userId) ? user.userId.trim() : '')
    : (isNumericMehfilId(cloudDoc?.userId) ? cloudDoc!.userId.trim() : '') || rawTargetNumericId;
  const displayAvatar = isSelf
    ? user.avatarUrl || undefined
    : cloudDoc?.avatarUrl ?? currentTarget.avatarUrl;
  const displayFrame = isSelf
    ? user.equippedFrame
    : cloudDoc?.equippedFrame !== undefined
      ? cloudDoc.equippedFrame
      : currentTarget.frameId ?? null;
  const displayVehicle = isSelf
    ? user.equippedVehicle
    : cloudDoc?.equippedVehicle !== undefined
      ? cloudDoc.equippedVehicle
      : currentTarget.vehicleId ?? null;
  const displayLevel = isSelf ? user.level : cloudDoc?.level ?? currentTarget.level ?? 0;
  const displayVipLevel = isSelf ? user.vipLevel : cloudDoc?.vipLevel ?? currentTarget.vipLevel ?? 0;
  const displaySvipLevel = isSelf
    ? user.svipLevel
    : cloudDoc?.svipLevel ?? currentTarget.svipLevel ?? 0;
  const displayGender = isSelf ? user.gender : cloudDoc?.gender || currentTarget.gender || '';
  const displayIsOwner = isSelf
    ? isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified)
    : displayUserId === OWNER_USER_ID || Boolean(cloudDoc?.isOwner ?? currentTarget.isOwner);
  const displayIsOfficial = isSelf
    ? user.isOfficial
    : Boolean(cloudDoc?.isOfficial ?? currentTarget.isOfficial);
  const displayIsOfficialHost = isSelf
    ? user.isOfficialHost
    : Boolean(cloudDoc?.isOfficialHost ?? currentTarget.isOfficialHost);
  const displayIsReseller = isSelf
    ? user.isOfficialReseller
    : Boolean(cloudDoc?.isOfficialReseller ?? currentTarget.isOfficialReseller);
  const displayBio = isSelf ? user.bio : cloudDoc?.bio || currentTarget.bio || '';
  const displayCountry = isSelf ? user.country : cloudDoc?.country || currentTarget.country || '';
  const displayFlag = isSelf
    ? user.countryFlag
    : cloudDoc?.countryFlag || currentTarget.countryFlag || '';
  const displayOnline = isSelf
    ? true
    : isUserCurrentlyOnline(
        cloudDoc?.isOnline ?? currentTarget.isOnline,
        cloudDoc?.lastSeenAt ?? currentTarget.lastSeenAt
      );

  const followersList = isSelf ? cloudFollowers : profileFollowers;
  const followingList = isSelf ? cloudFollowing : profileFollowing;
  const followersUidSet = new Set(followersList.map((f) => f.uid));
  const friendsCount = followingList.filter((f) => followersUidSet.has(f.uid)).length;

  const isFollowedByMe = cloudFollowing.some(
    (f) =>
      (resolvedUid && f.uid === resolvedUid) ||
      (displayUserId && f.userId === displayUserId) ||
      f.name === displayName
  );
  const followsMe = cloudFollowers.some(
    (f) =>
      (resolvedUid && f.uid === resolvedUid) ||
      (displayUserId && f.userId === displayUserId)
  );
  const isFriendWithMe = isFollowedByMe && followsMe;

  const targetHostRoom = rooms.find(
    (r) =>
      (displayUserId && r.roomId === displayUserId) ||
      (resolvedUid && r.hostUid === resolvedUid) ||
      r.hostName === displayName
  );

  const blockKey = displayUserId || resolvedUid || displayName;
  const isBlocked = Boolean(user.blockedUsers?.includes(blockKey));

  const handleBack = () => {
    if (viewMode !== 'profile') {
      setViewMode('profile');
      return;
    }
    backUserProfile();
  };

  const handleOpenChat = async () => {
    if (openingChat || isSelf) return;
    setOpeningChat(true);
    try {
      if (!firebaseUser?.emailVerified) {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          showToast('Please sign in with Google to chat');
          return;
        }
      }

      let targetUidToChat = resolvedUid;
      if (!targetUidToChat) {
        const reResolved = await resolveCloudUserProfile({
          uid: currentTarget.uid,
          userId: displayUserId || currentTarget.userId,
          name: displayName,
        });
        targetUidToChat = reResolved?.uid || '';
      }

      if (!targetUidToChat) {
        showToast('User account is not linked to cloud yet');
        return;
      }

      const convId = await openDirectConversation(targetUidToChat, displayName, displayAvatar, {
        mehfilId: displayUserId,
        isOfficial: displayIsOfficial,
        isOfficialReseller: displayIsReseller,
        isOnline: displayOnline,
        lastSeenAt: cloudDoc?.lastSeenAt,
      });

      if (!convId) return;

      if (activeRoom) {
        // Stay inside Live Room — open inline DM drawer inside Profile Modal
        setChatConvId(convId);
        setViewMode('chat');
      } else {
        closeUserProfile();
        openSubPage('none');
        setActiveTab('message');
      }
    } finally {
      setOpeningChat(false);
    }
  };

  const handleSendInlineChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatConvId || !resolvedUid || !chatInput.trim() || sendingChat) return;
    setSendingChat(true);
    try {
      const ok = await sendDirectMessage(chatConvId, resolvedUid, chatInput.trim());
      if (ok) setChatInput('');
    } finally {
      setSendingChat(false);
    }
  };

  const handleOpenGift = () => {
    if (activeRoom) {
      // Open Room Gift Panel pre-selected to this user without leaving the room
      requestRoomGiftForUser(displayName, resolvedUid || undefined);
      closeUserProfile();
      return;
    }
    setViewMode('gift');
  };

  const selectedGift = enabledGifts.find((g) => g.id === selectedGiftId) || enabledGifts[0];
  const totalGiftCost = selectedGift ? selectedGift.price * selectedQty : 0;

  const handleSendProfileGift = async () => {
    if (!selectedGift || isSelf) return;
    if (user.coins < totalGiftCost) {
      showToast(`Coins kam hain! Need ${totalGiftCost.toLocaleString()} Coins. Recharge in Wallet!`);
      return;
    }
    const res = await sendGiftTransaction({
      giftName: selectedGift.name,
      quantity: selectedQty,
      roomName: 'Profile Gift',
      isRocket: false,
      targets: [
        {
          uid: resolvedUid || undefined,
          mehfilId: displayUserId || undefined,
          name: displayName,
          perTargetCoins: totalGiftCost,
        },
      ],
    });
    if (!res.ok) return;
    recordDirectProfileGift(
      { uid: resolvedUid || undefined, userId: displayUserId || undefined, name: displayName },
      selectedGift.name,
      totalGiftCost,
      selectedQty
    );
    showToast(`Sent ${selectedGift.icon} ${selectedGift.name} x${selectedQty} to ${displayName}!`);
    setViewMode('profile');
  };

  const socialList = socialTab === 'Followers' ? followersList : followingList;

  return (
    <>
      <div
        className="fixed inset-0 z-[95] h-dvh w-full bg-gradient-to-b from-slate-900 via-[#10182d] to-slate-950 text-white flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`${displayName} Profile`}
      >
        <div className="w-full h-full flex flex-col overflow-hidden">
          {/* Top Navigation Bar with Clear Back Button */}
          <div className="px-4 py-3 border-b border-white/10 bg-slate-950/60 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="text-center min-w-0 flex-1">
              <div className="text-xs font-extrabold text-white truncate">
                {viewMode === 'chat'
                  ? `Chat · ${displayName}`
                  : viewMode === 'gift'
                    ? `Send Gift · ${displayName}`
                    : 'User Profile'}
              </div>
              {activeRoom && (
                <div className="text-[10px] text-teal-300 font-semibold truncate">
                  Inside Room: {activeRoom.title}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={closeUserProfile}
              aria-label="Close Profile"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-white/80" />
            </button>
          </div>

          {/* Scrollable Body */}
          {viewMode === 'chat' ? (
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Seller / User Chat Mini Banner */}
              <div className="px-4 py-2.5 bg-white/5 border-b border-white/10 flex items-center gap-2.5 shrink-0">
                <div className="relative w-9 h-9 rounded-full bg-white/10 overflow-hidden flex items-center justify-center shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-teal-300" />
                  )}
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                      displayOnline ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-xs font-bold truncate ${getGoldenNameClass(displaySvipLevel, 'dark')}`}>
                      {displayName}
                    </span>
                    <RoleBadges
                      isOwner={displayIsOwner}
                      isOfficial={displayIsOfficial}
                      isOfficialHost={displayIsOfficialHost}
                      isOfficialReseller={displayIsReseller}
                      dark
                      compact
                    />
                  </div>
                  <div className="text-[10px] text-white/65 font-mono">
                    {displayOnline ? '● Online' : '● Offline'}
                    {displayUserId ? ` · ID: ${displayUserId}` : ''}
                  </div>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 min-h-[260px] max-h-[50dvh] overflow-y-auto p-3.5 space-y-2.5 bg-black/20">
                {chatMessages.length === 0 ? (
                  <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-white/55 space-y-1.5">
                    <MessageCircle className="w-7 h-7 text-teal-400/70" />
                    <div className="text-xs font-bold text-white/85">
                      Say Salam to {displayName}
                    </div>
                    <p className="text-[11px] text-white/55 max-w-[230px]">
                      You stay inside the live room while chatting privately via Firestore.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((m) => {
                    const fromMe = m.senderUid === firebaseUser?.uid;
                    return (
                      <div
                        key={m.id}
                        className={`flex items-end gap-2 ${fromMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                            fromMe
                              ? 'bg-teal-600 text-white rounded-br-xs'
                              : 'bg-white/10 text-white border border-white/15 rounded-bl-xs'
                          }`}
                        >
                          {m.imageUrl && (
                            <img
                              src={m.imageUrl}
                              alt=""
                              className="rounded-xl mb-1.5 max-h-40 object-cover"
                            />
                          )}
                          {m.text && <p className="break-words">{m.text}</p>}
                          <div className="text-[9px] text-white/55 mt-0.5 text-right tabular-nums">
                            {new Date(m.createdAtMs).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => void handleSendInlineChat(e)}
                className="p-3 border-t border-white/10 bg-black/30 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${displayName}...`}
                  className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-teal-400"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || sendingChat}
                  className="h-10 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {sendingChat ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send</span>
                </button>
              </form>
            </div>
          ) : viewMode === 'gift' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl px-3.5 py-2.5">
                <div className="text-xs text-white/75">
                  Sending to <span className="font-bold text-amber-300">{displayName}</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-mono font-extrabold text-amber-300 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{user.coins.toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-0.5">
                {enabledGifts.slice(0, 24).map((g) => {
                  const active = selectedGift?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGiftId(g.id)}
                      className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-amber-400/20 border-amber-400 shadow-sm'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {g.thumbnailUrl ? (
                        <img
                          src={g.thumbnailUrl}
                          alt={g.name}
                          className="w-9 h-9 object-contain"
                        />
                      ) : (
                        <span className="text-2xl leading-none">{g.icon}</span>
                      )}
                      <span className="text-[10px] font-bold text-white truncate w-full">
                        {g.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-amber-300 tabular-nums">
                        {g.price.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[1, 5, 10, 99].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSelectedQty(q)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        selectedQty === q
                          ? 'bg-amber-400 border-amber-300 text-slate-950'
                          : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      x{q}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSendProfileGift}
                  disabled={!selectedGift}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-105 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>Send ({totalGiftCost.toLocaleString()})</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pb-8">
              {/* Full-Width Hero Cover + Large Profile Photo */}
              <div className="relative overflow-hidden border-b border-white/10">
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-35 pointer-events-none"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-teal-700/40 via-indigo-900/50 to-slate-950 pointer-events-none" />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-[#10182d]/60 to-[#10182d] pointer-events-none" />

                <div className="relative max-w-lg mx-auto px-5 pt-7 pb-5 flex flex-col items-center text-center gap-3">
                  <div className="relative flex items-center justify-center overflow-visible">
                    {displayFrame ? (
                      <LuxuryAvatarWithFrame
                        avatarUrl={displayAvatar}
                        fallbackName={displayName}
                        frameId={displayFrame}
                        vehicleId={displayVehicle}
                        size="lg"
                        isOwner={displayIsOwner}
                        darkBackdrop
                        showVehicleBelow={false}
                      />
                    ) : (
                      <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full ring-4 ring-white/25 shadow-2xl overflow-hidden bg-slate-800 flex items-center justify-center">
                        {displayAvatar ? (
                          <img
                            src={displayAvatar}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-black text-4xl text-teal-200">
                            {displayName.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}
                    <span
                      title={displayOnline ? 'Online' : 'Offline'}
                      className={`absolute bottom-1 right-1 z-30 w-5 h-5 rounded-full border-3 border-slate-950 ${
                        displayOnline ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </div>

                <div className="space-y-1.5 w-full">
                  <div className="font-display font-extrabold text-lg flex items-center justify-center gap-1.5 flex-wrap">
                    <span className={getGoldenNameClass(displaySvipLevel, 'dark') || 'text-white'}>
                      {displayName}
                    </span>
                    <GenderTag gender={displayGender} />
                    {resolving && (
                      <Loader2 className="w-3.5 h-3.5 text-teal-300 animate-spin" aria-label="Loading profile" />
                    )}
                  </div>

                  {/* ID + Presence + Country */}
                  <div className="flex items-center justify-center gap-2 flex-wrap text-[11px]">
                    {displayUserId && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(displayUserId);
                          showToast(`Copied ID: ${displayUserId}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-teal-300 font-mono font-bold cursor-pointer"
                      >
                        <span>ID: {displayUserId}</span>
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        displayOnline ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          displayOnline ? 'bg-emerald-400' : 'bg-slate-400'
                        }`}
                      />
                      <span>{displayOnline ? 'Online' : 'Offline'}</span>
                    </span>
                    {displayCountry && (
                      <span className="text-white/75">
                        {displayFlag} {displayCountry}
                      </span>
                    )}
                  </div>

                  {/* Level, SVIP, VIP & Official / Reseller / Owner Badges */}
                  <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                    <MehfilLevelBadge level={displayLevel} compact />
                    <RoleBadges
                      isOwner={displayIsOwner}
                      isOfficial={displayIsOfficial}
                      isOfficialHost={displayIsOfficialHost}
                      isOfficialReseller={displayIsReseller}
                      dark
                      compact
                    />
                    {displayVipLevel > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-xs">
                        VIP {displayVipLevel}
                      </span>
                    )}
                    {displaySvipLevel > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 text-white text-[10px] font-black uppercase tracking-wider shadow-xs inline-flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>SVIP {displaySvipLevel}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              </div>

              <div className="max-w-lg mx-auto px-4 sm:px-5 pt-4 space-y-4">

              {displayBio && (
                <p className="text-xs text-white/80 bg-white/5 border border-white/10 rounded-2xl px-3.5 py-2.5 text-center leading-relaxed">
                  {displayBio}
                </p>
              )}

              {/* Real Followers / Following / Friends Strip */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2 text-center bg-white/5 rounded-2xl p-1.5 border border-white/10">
                  <button
                    type="button"
                    onClick={() =>
                      setSocialTab((prev) => (prev === 'Followers' ? null : 'Followers'))
                    }
                    className={`rounded-xl py-1.5 transition-colors cursor-pointer ${
                      socialTab === 'Followers' ? 'bg-teal-500/30 text-teal-200' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="font-display font-bold text-sm tabular-nums">
                      {followersList.length}
                    </div>
                    <div className="text-[10px] text-white/65">Followers</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSocialTab((prev) => (prev === 'Following' ? null : 'Following'))
                    }
                    className={`rounded-xl py-1.5 transition-colors cursor-pointer ${
                      socialTab === 'Following' ? 'bg-teal-500/30 text-teal-200' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="font-display font-bold text-sm tabular-nums">
                      {followingList.length}
                    </div>
                    <div className="text-[10px] text-white/65">Following</div>
                  </button>

                  <div className="rounded-xl py-1.5">
                    <div className="font-display font-bold text-sm tabular-nums text-emerald-300">
                      {friendsCount}
                    </div>
                    <div className="text-[10px] text-white/65">Friends</div>
                  </div>
                </div>

                {socialTab && (
                  <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-bold text-teal-300">
                        {displayName}&apos;s {socialTab} ({socialList.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setSocialTab(null)}
                        className="text-[10px] text-white/55 hover:text-white cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                    {socialList.length === 0 ? (
                      <div className="py-3 text-center text-[11px] text-white/50">
                        No {socialTab.toLowerCase()} yet
                      </div>
                    ) : (
                      <div className="max-h-40 overflow-y-auto divide-y divide-white/10">
                        {socialList.map((rec, idx) => {
                          const matched = managedUsers.find(
                            (mu) => (rec.uid && mu.uid === rec.uid) || (rec.userId && mu.userId === rec.userId)
                          );
                          const recSelf = Boolean(firebaseUser?.uid && rec.uid === firebaseUser.uid);
                          const rName = recSelf ? user.nickname || rec.name : matched?.name || rec.name;
                          const rId = recSelf ? user.userId || rec.userId : rec.userId || matched?.userId || '';
                          const rAvatar = recSelf ? user.avatarUrl || rec.avatarUrl : rec.avatarUrl || matched?.avatarUrl;
                          return (
                            <div
                              key={`${rec.uid}-${idx}`}
                              className="py-1.5 px-1 flex items-center justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  openUserProfile({
                                    uid: rec.uid,
                                    userId: rId,
                                    name: rName,
                                    avatarUrl: rAvatar,
                                    frameId: matched?.equippedFrame,
                                    level: matched?.level,
                                    vipLevel: matched?.vipLevel,
                                    svipLevel: matched?.svipLevel,
                                    isOwner: matched?.isOwner,
                                    isOfficial: matched?.isOfficial,
                                    isOfficialHost: matched?.isOfficialHost,
                                    isOfficialReseller: matched?.isOfficialReseller,
                                  })
                                }
                                className="flex items-center gap-2 min-w-0 flex-1 text-left hover:opacity-90 cursor-pointer"
                              >
                                <div className="w-7 h-7 rounded-full bg-white/10 overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-bold">
                                  {rAvatar ? (
                                    <img
                                      src={rAvatar}
                                      alt={rName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    rName.slice(0, 1).toUpperCase()
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-white truncate flex items-center gap-1">
                                    <span className="truncate">{rName}</span>
                                    {recSelf && (
                                      <span className="px-1 rounded bg-teal-500/25 text-teal-200 text-[9px]">
                                        You
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[9px] font-mono text-white/55 truncate">
                                    {rId ? `ID: ${rId}` : 'Mehfil User'}
                                  </div>
                                </div>
                              </button>
                              {!recSelf && rec.uid && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void toggleFollowUser(rName, {
                                      uid: rec.uid,
                                      userId: rId || undefined,
                                      avatarUrl: rAvatar,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                                    cloudFollowing.some((f) => f.uid === rec.uid)
                                      ? 'bg-white/10 text-white/80'
                                      : 'bg-teal-500 text-slate-950'
                                  }`}
                                >
                                  {cloudFollowing.some((f) => f.uid === rec.uid) ? 'Following' : 'Follow'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Seat Controls (Only when opened from an occupied Live Room seat) */}
              {activeRoom && currentTarget.roomContext?.seatLeaveType !== undefined && (
                <button
                  type="button"
                  onClick={() => {
                    const target = currentTarget.roomContext!.seatLeaveType!;
                    closeUserProfile();
                    triggerRoomSeatLeave(target);
                  }}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>
                    {currentTarget.roomContext.seatLeaveType === 'host'
                      ? 'Leave Host Seat'
                      : `Leave Mic ${currentTarget.roomContext.seatLeaveType}`}
                  </span>
                </button>
              )}

              {activeRoom && currentTarget.roomContext?.seatRemoveType !== undefined && (
                <button
                  type="button"
                  onClick={() => {
                    const target = currentTarget.roomContext!.seatRemoveType!;
                    closeUserProfile();
                    triggerRoomSeatRemove(target, displayName);
                  }}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>
                    {currentTarget.roomContext.seatRemoveType === 'host'
                      ? 'Remove from Host Seat'
                      : `Remove from Mic ${currentTarget.roomContext.seatRemoveType}`}
                  </span>
                </button>
              )}

              {/* Primary Profile Actions: Follow / Chat / Gift */}
              {!isSelf ? (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void toggleFollowUser(displayName, {
                          uid: resolvedUid || undefined,
                          userId: displayUserId || undefined,
                          avatarUrl: displayAvatar,
                        })
                      }
                      className={`min-h-[42px] px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                        isFriendWithMe
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : isFollowedByMe
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : followsMe
                              ? 'bg-amber-400 border-amber-300 text-slate-950'
                              : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                      }`}
                    >
                      {isFriendWithMe ? (
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {isFriendWithMe
                          ? 'Friends'
                          : isFollowedByMe
                            ? 'Following'
                            : followsMe
                              ? 'Follow Back'
                              : 'Follow'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={openingChat}
                      onClick={() => void handleOpenChat()}
                      className="min-h-[42px] px-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    >
                      {openingChat ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenGift}
                      className="min-h-[42px] px-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-105 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>Gift</span>
                    </button>
                  </div>

                  {/* Secondary Controls */}
                  <div className="flex items-center gap-2 text-xs">
                    {!activeRoom && (targetHostRoom || displayUserId) && (
                      <button
                        type="button"
                        onClick={() => {
                          const roomTargetId = targetHostRoom?.roomId || displayUserId;
                          if (!roomTargetId) return;
                          closeUserProfile();
                          joinRoom(roomTargetId);
                        }}
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/45 border border-emerald-400/35 text-emerald-200 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Visit Room</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        toggleBlockUser(blockKey);
                      }}
                      className={`flex-1 min-h-[38px] px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                        isBlocked
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                          : 'bg-rose-500/15 border-rose-400/30 text-rose-200 hover:bg-rose-500/25'
                      }`}
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>{isBlocked ? 'Unblock' : 'Block'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          id: displayUserId || resolvedUid || displayName,
                          name: displayName,
                        })
                      }
                      className="min-h-[38px] px-3.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                      <span>Report</span>
                    </button>
                  </div>
                </div>
              ) : (
                !activeRoom && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        closeUserProfile();
                        openSubPage('none');
                        openMyOwnRoom();
                      }}
                      className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Mic className="w-4 h-4" />
                      <span>My Room</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeUserProfile();
                        openSubPage('none');
                        setActiveTab('me');
                      }}
                      className="min-h-[42px] rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile</span>
                    </button>
                  </div>
                )
              )}
              </div>
            </div>
          )}
        </div>
      </div>

      {reportTarget && (
        <ReportModal
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          roomTitle={activeRoom?.title}
          isOpen={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
        />
      )}
    </>
  );
};

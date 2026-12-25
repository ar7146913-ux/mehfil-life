import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Headphones,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  MessageCircle,
  Search,
  Send,
  ShieldAlert,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import { DirectChatMessage, DirectConversationSummary, MessageThread } from '../types/app';
import { compressImageFileToDataUrl, uploadImageDataUrl } from '../utils/uploadImage';
import {
  formatPresenceLabel,
  getGoldenNameClass,
  isGoldenNameActive,
  isUserCurrentlyOnline,
  RoleBadges,
} from './OfficialBadges';
import { ReportModal } from './ReportModal';

type SelectedView =
  | { kind: 'thread'; id: string }
  | { kind: 'dm'; convId: string }
  | { kind: 'notifications' }
  | null;

export const MessagePage: React.FC = () => {
  const {
    messages,
    sendMessageToThread,
    markThreadRead,
    user,
    firebaseUser,
    signInWithGoogle,
    managedUsers,
    cloudFriends,
    cloudFollowing,
    toggleFollowUser,
    lookupUserOrRoomById,
    searchUsersInCloud,
    directConversations,
    activeDirectConvId,
    setActiveDirectConvId,
    openDirectConversation,
    openUserProfile,
    sendDirectMessage,
    subscribeDirectMessages,
    notifications,
    unreadNotifCount,
    markNotificationRead,
    requestPushPermission,
    showToast,
    toggleBlockUser,
  } = useApp();

  const [selected, setSelected] = useState<SelectedView>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [dmMessages, setDmMessages] = useState<DirectChatMessage[]>([]);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [sendingDm, setSendingDm] = useState(false);

  // User picker modal for starting a new 1-to-1 cloud chat
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [pickerCloudUser, setPickerCloudUser] = useState<{
    uid: string;
    userId: string;
    name: string;
    avatarUrl?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dmMessagesEndRef = useRef<HTMLDivElement | null>(null);

  const pinnedIds = ['pinned-notifications', 'pinned-event', 'pinned-family', 'pinned-support'];
  const pinnedItems = pinnedIds
    .map((id) => messages.find((m) => m.id === id))
    .filter((m): m is MessageThread => Boolean(m));

  const privateChats = messages.filter((m) => !pinnedIds.includes(m.id));
  const selectedThread =
    selected?.kind === 'thread' ? messages.find((m) => m.id === selected.id) || null : null;
  const selectedDm: DirectConversationSummary | null =
    selected?.kind === 'dm'
      ? directConversations.find((c) => c.convId === selected.convId) || null
      : null;

  // Auto-open newly requested 1-to-1 chat (e.g. from Wallet -> Offline Coin Sellers -> Chat)
  useEffect(() => {
    if (activeDirectConvId) {
      setSelected({ kind: 'dm', convId: activeDirectConvId });
      setActiveDirectConvId(null);
    }
  }, [activeDirectConvId, setActiveDirectConvId]);

  const selectedDmOtherUser = selectedDm
    ? managedUsers.find((u) => u.uid === selectedDm.otherUid)
    : undefined;
  const selectedDmOnline = isUserCurrentlyOnline(
    selectedDmOtherUser?.isOnline ?? selectedDm?.otherIsOnline,
    selectedDmOtherUser?.lastSeenAt ?? selectedDm?.otherLastSeenAt
  );
  const selectedDmPresenceText = formatPresenceLabel(
    selectedDmOtherUser?.isOnline ?? selectedDm?.otherIsOnline,
    selectedDmOtherUser?.lastSeenAt ?? selectedDm?.otherLastSeenAt
  );
  const selectedDmIsOfficial = Boolean(
    selectedDmOtherUser?.isOfficial ?? selectedDm?.otherIsOfficial
  );
  const selectedDmIsReseller = Boolean(
    selectedDmOtherUser?.isOfficialReseller ?? selectedDm?.otherIsOfficialReseller
  );
  const selectedDmDisplayName = selectedDmOtherUser?.name || selectedDm?.otherName || 'User';
  const selectedDmDisplayAvatar = selectedDmOtherUser?.avatarUrl || selectedDm?.otherAvatar;

  // Subscribe to real-time Firestore messages for selected 1-to-1 conversation
  useEffect(() => {
    if (selected?.kind !== 'dm' || !selected.convId) {
      setDmMessages([]);
      return;
    }
    const unsub = subscribeDirectMessages(selected.convId, setDmMessages);
    return () => unsub();
  }, [selected?.kind, selected?.kind === 'dm' ? selected.convId : '']);

  // Auto-scroll to latest real-time message
  useEffect(() => {
    if (selected?.kind === 'dm' && dmMessages.length > 0) {
      dmMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selected?.kind, dmMessages.length]);

  // Allow searching ANY Mehfil ID or name directly in Firebase from New Chat picker
  useEffect(() => {
    const trimmed = userSearch.trim();
    const clean = trimmed.replace(/\s+/g, '');
    if (!showNewChatPicker || trimmed.length < 2) {
      setPickerCloudUser(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      if (/^\d{5,12}$/.test(clean)) {
        void lookupUserOrRoomById(clean).then(({ user: found }) => {
          if (!active) return;
          if (found?.uid && found.uid !== firebaseUser?.uid) {
            setPickerCloudUser({
              uid: found.uid,
              userId: found.userId,
              name: found.name,
              avatarUrl: found.avatarUrl,
            });
          } else {
            setPickerCloudUser(null);
          }
        });
      } else {
        void searchUsersInCloud(trimmed).then((hits) => {
          if (!active) return;
          const first = hits[0];
          if (first?.uid && first.uid !== firebaseUser?.uid) {
            setPickerCloudUser({
              uid: first.uid,
              userId: first.userId,
              name: first.name,
              avatarUrl: first.avatarUrl,
            });
          } else {
            setPickerCloudUser(null);
          }
        });
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [userSearch, showNewChatPicker, firebaseUser?.uid]);

  const friendUidSet = useMemo(() => new Set(cloudFriends.map((f) => f.uid)), [cloudFriends]);

  const resolveSvipLevel = (uid?: string, name?: string): number => {
    if (uid && firebaseUser?.uid && uid === firebaseUser.uid) return user.svipLevel || 0;
    const match = managedUsers.find(
      (u) => (uid && u.uid === uid) || (name && u.name === name)
    );
    return match?.svipLevel || 0;
  };

  const cloudUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = managedUsers
      .filter((u) => Boolean(u.uid) && u.uid !== firebaseUser?.uid)
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.userId.toLowerCase().includes(q)
      );
    if (pickerCloudUser && !list.some((u) => u.uid === pickerCloudUser.uid)) {
      return [
        {
          id: pickerCloudUser.uid,
          uid: pickerCloudUser.uid,
          userId: pickerCloudUser.userId,
          name: pickerCloudUser.name,
          avatarUrl: pickerCloudUser.avatarUrl,
          coins: 0,
          diamonds: 0,
          level: 0,
          vipLevel: 0,
          svipLevel: 0,
          hasM2: false,
          isOwner: false,
          isOfficial: false,
          isOfficialHost: false,
          isOfficialReseller: false,
          isBanned: false,
          isMuted: false,
          ownedItemIds: [],
        },
        ...list,
      ];
    }
    return list;
  }, [managedUsers, firebaseUser?.uid, userSearch, pickerCloudUser]);

  const handleSelectThread = (id: string) => {
    if (id === 'pinned-notifications' && notifications.length > 0) {
      setSelected({ kind: 'notifications' });
      markThreadRead(id);
      return;
    }
    setSelected({ kind: 'thread', id });
    markThreadRead(id);
  };

  const handleSelectDm = (convId: string) => {
    setSelected({ kind: 'dm', convId });
  };

  const handleStartDirectChat = async (targetUid: string, targetName: string, targetAvatar?: string) => {
    const convId = await openDirectConversation(targetUid, targetName, targetAvatar);
    if (convId) {
      setShowNewChatPicker(false);
      setUserSearch('');
      setSelected({ kind: 'dm', convId });
    }
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 960, 0.85);
      const uploadedUrl = await uploadImageDataUrl(dataUrl);
      setPendingImageUrl(uploadedUrl);
      showToast('Photo ready to send');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhoto || sendingDm) return;

    if (selectedDm) {
      if (!replyText.trim() && !pendingImageUrl) return;
      setSendingDm(true);
      const ok = await sendDirectMessage(
        selectedDm.convId,
        selectedDm.otherUid,
        replyText.trim(),
        pendingImageUrl || undefined
      );
      setSendingDm(false);
      if (ok) {
        setReplyText('');
        setPendingImageUrl(null);
      }
      return;
    }

    if (selectedThread) {
      if (!replyText.trim() && !pendingImageUrl) return;
      sendMessageToThread(selectedThread.id, replyText.trim(), pendingImageUrl || undefined);
      setReplyText('');
      setPendingImageUrl(null);
    }
  };

  const getPinnedVisual = (type: MessageThread['senderType']) => {
    switch (type) {
      case 'notifications':
        return {
          icon: <Bell className="w-5 h-5 text-teal-600" />,
          bg: 'bg-teal-50 border-teal-100',
          showBadge: true,
        };
      case 'event':
        return {
          icon: <Megaphone className="w-5 h-5 text-amber-600" />,
          bg: 'bg-amber-50 border-amber-100',
          showBadge: true,
        };
      case 'family':
        return {
          icon: <Users className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          showBadge: false,
        };
      case 'support':
      default:
        return {
          icon: <Headphones className="w-5 h-5 text-cyan-600" />,
          bg: 'bg-cyan-50 border-cyan-100',
          showBadge: false,
        };
    }
  };

  const renderPreviewIcon = (kind?: MessageThread['previewKind']) => {
    if (kind === 'image') return <ImageIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />;
    if (kind === 'followed') return <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
    return null;
  };

  const totalUnread = messages.reduce((acc, m) => acc + m.unread, 0) + unreadNotifCount;
  const pushSupported = typeof Notification !== 'undefined';
  const pushPermission = pushSupported ? Notification.permission : 'unsupported';

  return (
    <div className="px-4 sm:px-6 pt-4 pb-8 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-xl font-bold text-slate-900">Message</h1>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            ({totalUnread} unread)
          </span>
          <RoleBadges
            isOwner={isVerifiedOwnerIdentity(
              firebaseUser?.email,
              user.userId,
              firebaseUser?.emailVerified
            )}
            isOfficial={user.isOfficial}
            compact
          />
        </div>

        <div className="flex items-center gap-2">
          {user.privacySettings.avoidDisturbing && (
            <span className="text-xs font-medium text-teal-700 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              Avoid Disturbing On
            </span>
          )}
          <button
            type="button"
            onClick={() => void requestPushPermission()}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              pushPermission === 'granted'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-700 hover:border-teal-300'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>{pushPermission === 'granted' ? 'Push Alerts On' : 'Enable Push'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser?.emailVerified) {
                void signInWithGoogle();
                return;
              }
              setShowNewChatPicker(true);
            }}
            className="min-h-[36px] px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>New 1-to-1 Chat</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Pinned Channels, Live Alerts + Cloud 1-to-1 DMs + Local Chats */}
        <div className={`lg:col-span-5 space-y-4 ${selected ? 'hidden lg:block' : 'block'}`}>
          {/* Top 4 Pinned Items */}
          <section aria-label="Pinned Message Channels">
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
              {pinnedItems.map((item) => {
                const visual = getPinnedVisual(item.senderType);
                const isNotifRow = item.id === 'pinned-notifications';
                const badgeCount = isNotifRow ? unreadNotifCount + item.unread : item.unread;
                const isSelected =
                  (selected?.kind === 'thread' && selected.id === item.id) ||
                  (isNotifRow && selected?.kind === 'notifications');
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectThread(item.id)}
                    className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors min-h-[60px] ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`relative w-11 h-11 rounded-2xl border ${visual.bg} flex items-center justify-center shrink-0`}
                      >
                        {visual.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {item.senderName}
                        </div>
                        <div className="text-xs text-slate-400 truncate mt-0.5 tabular-nums">
                          {isNotifRow && notifications.length > 0
                            ? notifications[0].title
                            : item.messages.length === 0
                            ? '0 messages'
                            : item.preview}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {visual.showBadge && (
                        <span
                          className={`min-w-[22px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                            badgeCount > 0
                              ? 'bg-rose-500 text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Cloud 1-to-1 Direct Messages (including Coin Seller Chats) */}
          <section aria-label="1-to-1 Chats" className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                Chats
              </h2>
              <span className="text-xs text-teal-600 font-semibold tabular-nums">
                {directConversations.length} active
              </span>
            </div>

            {!firebaseUser?.emailVerified ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  Sign in with Google to sync real 1-to-1 messages &amp; Seller chats across devices.
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-3 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold shrink-0"
                >
                  Google Sign-In
                </button>
              </div>
            ) : directConversations.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-2">
                <div className="text-xs font-bold text-slate-800">No 1-to-1 conversations yet</div>
                <p className="text-[11px] text-slate-500">
                  Tap &ldquo;New 1-to-1 Chat&rdquo; above or chat with an Offline Coin Seller in Wallet.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                {directConversations.map((conv) => {
                  const isSelected = selected?.kind === 'dm' && selected.convId === conv.convId;
                  const matchUser = managedUsers.find((u) => u.uid === conv.otherUid);
                  const rowName = matchUser?.name || conv.otherName;
                  const rowAvatar = matchUser?.avatarUrl || conv.otherAvatar;
                  const rowIsOfficial = Boolean(matchUser?.isOfficial ?? conv.otherIsOfficial);
                  const rowIsReseller = Boolean(
                    matchUser?.isOfficialReseller ?? conv.otherIsOfficialReseller
                  );
                  const rowOnline = isUserCurrentlyOnline(
                    matchUser?.isOnline ?? conv.otherIsOnline,
                    matchUser?.lastSeenAt ?? conv.otherLastSeenAt
                  );
                  return (
                    <div
                      key={conv.convId}
                      className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors min-h-[64px] ${
                        isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={`View ${rowName} profile`}
                        onClick={() =>
                          openUserProfile({
                            uid: conv.otherUid,
                            userId: matchUser?.userId || conv.otherMehfilId,
                            name: rowName,
                            avatarUrl: rowAvatar,
                            frameId: matchUser?.equippedFrame,
                            vehicleId: matchUser?.equippedVehicle,
                            level: matchUser?.level,
                            gender: matchUser?.gender,
                            vipLevel: matchUser?.vipLevel,
                            svipLevel: matchUser?.svipLevel,
                            isOwner: matchUser?.isOwner,
                            isOfficial: rowIsOfficial,
                            isOfficialHost: matchUser?.isOfficialHost,
                            isOfficialReseller: rowIsReseller,
                            isOnline: matchUser?.isOnline ?? conv.otherIsOnline,
                            lastSeenAt: matchUser?.lastSeenAt ?? conv.otherLastSeenAt,
                          })
                        }
                        className="relative w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 hover:ring-2 hover:ring-teal-400 transition-all cursor-pointer"
                      >
                        <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                          {rowAvatar ? (
                            <img
                              src={rowAvatar}
                              alt={rowName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <span
                          title={rowOnline ? 'Online' : 'Offline'}
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                            rowOnline ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectDm(conv.convId)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span
                              className={`font-bold text-sm truncate ${
                                getGoldenNameClass(resolveSvipLevel(conv.otherUid, rowName), 'light') ||
                                'text-slate-900'
                              }`}
                            >
                              {rowName}
                            </span>
                            {(rowIsOfficial || rowIsReseller) && (
                              <RoleBadges
                                isOfficial={rowIsOfficial}
                                isOfficialReseller={rowIsReseller}
                                compact
                              />
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                            {new Date(conv.updatedAtMs).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`text-[10px] font-bold shrink-0 ${
                              rowOnline ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            {rowOnline ? '● Online' : '● Offline'}
                          </span>
                          <span className="text-slate-300 text-[10px]">·</span>
                          <p className="text-xs text-slate-500 truncate">
                            {conv.lastMessage || 'Tap to start chatting'}
                          </p>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mutual Friend List (Auto-synced when both users follow each other) */}
          <section aria-label="Friend List" className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Friend List</span>
              </h2>
              <span className="text-xs text-emerald-700 font-semibold tabular-nums">
                {cloudFriends.length} friends
              </span>
            </div>
            {cloudFriends.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 text-xs text-slate-500">
                Follow each other back to appear here instantly and start chatting.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 overflow-x-auto">
                {cloudFriends.map((fr) => (
                  <button
                    key={fr.uid}
                    type="button"
                    onClick={() => void handleStartDirectChat(fr.uid, fr.name, fr.avatarUrl)}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-16 group"
                  >
                    <div className="relative w-12 h-12 rounded-full bg-emerald-50 border-2 border-emerald-400 overflow-hidden flex items-center justify-center">
                      {fr.avatarUrl ? (
                        <img
                          src={fr.avatarUrl}
                          alt={fr.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-emerald-700" />
                      )}
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    </div>
                    <span
                      className={`text-[11px] font-semibold truncate w-full text-center ${
                        getGoldenNameClass(resolveSvipLevel(fr.uid, fr.name), 'light') ||
                        'text-slate-800 group-hover:text-teal-700'
                      }`}
                    >
                      {fr.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Local / Seller Support Threads */}
          {privateChats.length > 0 && (
            <section aria-label="Support & Reseller Chats" className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Reseller &amp; Direct Threads
                </h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {privateChats.length} chats
                </span>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 max-h-[260px] overflow-y-auto">
                {privateChats.map((chat) => {
                  const isSelected = selected?.kind === 'thread' && selected.id === chat.id;
                  return (
                    <button
                      key={chat.id}
                      onClick={() => handleSelectThread(chat.id)}
                      className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors min-h-[64px] ${
                        isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {chat.senderAvatar ? (
                          <img
                            src={chat.senderAvatar}
                            alt={chat.senderName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-bold text-sm truncate ${
                              getGoldenNameClass(resolveSvipLevel(undefined, chat.senderName), 'light') ||
                              'text-slate-900'
                            }`}
                          >
                            {chat.senderName}
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {chat.timeLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {renderPreviewIcon(chat.previewKind)}
                          <p className="text-xs text-slate-500 truncate">{chat.preview}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Notifications Feed OR Selected Thread / Cloud 1-to-1 DM */}
        <div className={`lg:col-span-7 ${selected ? 'block' : 'hidden lg:block'}`}>
          {selected?.kind === 'notifications' ? (
            <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[540px] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelected(null)}
                    className="lg:hidden w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center"
                    aria-label="Back to messages"
                  >
                    <ArrowLeft className="w-5 h-5 text-slate-700" />
                  </button>
                  <div>
                    <div className="font-bold text-sm text-slate-900">Push Notifications</div>
                    <div className="text-[11px] text-teal-600 tabular-nums">
                      {notifications.length} total · {unreadNotifCount} unread
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void requestPushPermission()}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 text-xs font-bold"
                >
                  {pushPermission === 'granted' ? 'Browser Push Active' : 'Turn On Browser Push'}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50">
                {notifications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6">
                    <Bell className="w-9 h-9 text-slate-300 mb-2" />
                    <div className="text-sm font-semibold text-slate-700">No notifications yet</div>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      Live room alerts, gift notices, friend requests, and messages will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className={`w-full text-left rounded-2xl p-3.5 border transition-colors ${
                        n.read
                          ? 'bg-white border-slate-200 text-slate-700'
                          : 'bg-teal-50/70 border-teal-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs">{n.title}</span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {new Date(n.createdAtMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                      {!n.read && (
                        <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold text-teal-700">
                          <Check className="w-3 h-3" /> Tap to mark read
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : selectedDm ? (
            <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[calc(100dvh-150px)] min-h-[450px] lg:h-[580px] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                <button
                  onClick={() => setSelected(null)}
                  className="lg:hidden w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center shrink-0"
                  aria-label="Back to messages"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-700" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openUserProfile({
                      uid: selectedDm.otherUid,
                      userId: selectedDmOtherUser?.userId || selectedDm.otherMehfilId,
                      name: selectedDmDisplayName,
                      avatarUrl: selectedDmDisplayAvatar,
                      frameId: selectedDmOtherUser?.equippedFrame,
                      vehicleId: selectedDmOtherUser?.equippedVehicle,
                      level: selectedDmOtherUser?.level,
                      gender: selectedDmOtherUser?.gender,
                      vipLevel: selectedDmOtherUser?.vipLevel,
                      svipLevel: selectedDmOtherUser?.svipLevel,
                      isOwner: selectedDmOtherUser?.isOwner,
                      isOfficial: selectedDmIsOfficial,
                      isOfficialHost: selectedDmOtherUser?.isOfficialHost,
                      isOfficialReseller: selectedDmIsReseller,
                      isOnline: selectedDmOtherUser?.isOnline ?? selectedDm.otherIsOnline,
                      lastSeenAt: selectedDmOtherUser?.lastSeenAt ?? selectedDm.otherLastSeenAt,
                    })
                  }
                  className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="relative w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center border border-slate-200">
                      {selectedDmDisplayAvatar ? (
                        <img
                          src={selectedDmDisplayAvatar}
                          alt={selectedDmDisplayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <span
                      title={selectedDmOnline ? 'Online' : 'Offline'}
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                        selectedDmOnline ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`font-bold text-sm truncate ${
                          getGoldenNameClass(resolveSvipLevel(selectedDm.otherUid, selectedDmDisplayName), 'light') ||
                          'text-slate-900'
                        }`}
                      >
                        {selectedDmDisplayName}
                      </span>
                      {(selectedDmIsOfficial || selectedDmIsReseller) && (
                        <RoleBadges
                          isOfficial={selectedDmIsOfficial}
                          isOfficialReseller={selectedDmIsReseller}
                          compact
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          selectedDmOnline ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            selectedDmOnline ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span>{selectedDmPresenceText}</span>
                      </span>
                      {(selectedDmOtherUser?.userId || selectedDm.otherMehfilId) && (
                        <span className="text-slate-400 font-mono">
                          · ID: {selectedDmOtherUser?.userId || selectedDm.otherMehfilId}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(() => {
                    const isDmFollowed = cloudFollowing.some(
                      (f) => f.uid === selectedDm.otherUid
                    );
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          void toggleFollowUser(selectedDmDisplayName, {
                            uid: selectedDm.otherUid,
                            userId: selectedDmOtherUser?.userId || selectedDm.otherMehfilId,
                            avatarUrl: selectedDmDisplayAvatar,
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-colors ${
                          isDmFollowed
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-teal-600 border-teal-600 text-white hover:bg-teal-700'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{isDmFollowed ? 'Following' : 'Follow'}</span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => toggleBlockUser(selectedDm.otherUid)}
                    title={user.blockedUsers?.includes(selectedDm.otherUid) ? 'Unblock User' : 'Block User'}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-colors ${
                      user.blockedUsers?.includes(selectedDm.otherUid)
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                    }`}
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {user.blockedUsers?.includes(selectedDm.otherUid) ? 'Unblock' : 'Block'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReportTarget({ id: selectedDm.otherUid, name: selectedDmDisplayName })
                    }
                    title="Report User"
                    className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Report</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                {dmMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6">
                    <MessageCircle className="w-9 h-9 text-slate-300 mb-2" />
                    <div className="text-sm font-semibold text-slate-700">
                      Say Salam to {selectedDmDisplayName}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      Write your message below and tap Send. Both sides see messages live via Firestore.
                    </p>
                  </div>
                ) : (
                  dmMessages.map((m) => {
                    const fromMe = m.senderUid === firebaseUser?.uid;
                    const bubbleDp = fromMe ? user.avatarUrl : selectedDmDisplayAvatar;
                    const bubbleName = fromMe ? user.nickname || 'Me' : selectedDmDisplayName;
                    const bubbleSvip = fromMe
                      ? user.svipLevel
                      : resolveSvipLevel(selectedDm.otherUid, selectedDmDisplayName);
                    const showBubbleGolden = isGoldenNameActive(bubbleSvip);
                    return (
                      <div
                        key={m.id}
                        className={`flex items-end gap-2 ${fromMe ? 'justify-end' : 'justify-start'}`}
                      >
                        {!fromMe && (
                          <button
                            type="button"
                            aria-label={`View ${selectedDmDisplayName} profile`}
                            onClick={() =>
                              openUserProfile({
                                uid: selectedDm.otherUid,
                                userId: selectedDmOtherUser?.userId || selectedDm.otherMehfilId,
                                name: selectedDmDisplayName,
                                avatarUrl: selectedDmDisplayAvatar,
                                frameId: selectedDmOtherUser?.equippedFrame,
                                level: selectedDmOtherUser?.level,
                                gender: selectedDmOtherUser?.gender,
                                vipLevel: selectedDmOtherUser?.vipLevel,
                                svipLevel: selectedDmOtherUser?.svipLevel,
                                isOwner: selectedDmOtherUser?.isOwner,
                                isOfficial: selectedDmIsOfficial,
                                isOfficialHost: selectedDmOtherUser?.isOfficialHost,
                                isOfficialReseller: selectedDmIsReseller,
                              })
                            }
                            className="w-7 h-7 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-bold text-slate-600 border border-white shadow-xs hover:ring-2 hover:ring-teal-400 transition-all cursor-pointer"
                          >
                            {bubbleDp ? (
                              <img
                                src={bubbleDp}
                                alt={bubbleName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              bubbleName.slice(0, 1).toUpperCase()
                            )}
                          </button>
                        )}
                        <div
                          className={`max-w-[76%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-1.5 ${
                            fromMe
                              ? 'bg-teal-600 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          {showBubbleGolden && (
                            <div
                              className={`text-[10px] font-bold leading-none ${getGoldenNameClass(
                                bubbleSvip,
                                fromMe ? 'dark' : 'light'
                              )}`}
                            >
                              {bubbleName}
                            </div>
                          )}
                          {m.imageUrl && (
                            <img
                              src={m.imageUrl}
                              alt="Chat attachment"
                              className="max-h-52 rounded-xl object-cover border border-black/10"
                            />
                          )}
                          {m.text && <p>{m.text}</p>}
                          <div
                            className={`text-[10px] ${
                              fromMe ? 'text-teal-100' : 'text-slate-400'
                            }`}
                          >
                            {new Date(m.createdAtMs).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                        {fromMe && (
                          <div className="w-7 h-7 rounded-full bg-teal-700 overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-bold text-white border border-white shadow-xs">
                            {bubbleDp ? (
                              <img
                                src={bubbleDp}
                                alt={bubbleName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              bubbleName.slice(0, 1).toUpperCase()
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={dmMessagesEndRef} />
              </div>

              {pendingImageUrl && (
                <div className="px-3 pt-2 bg-white border-t border-slate-100 flex items-center gap-2">
                  <img
                    src={pendingImageUrl}
                    alt="Upload preview"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                  />
                  <span className="text-xs text-slate-600 flex-1">Photo attached</span>
                  <button
                    type="button"
                    onClick={() => setPendingImageUrl(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSend}
                className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePickPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
                  aria-label="Upload photo"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Message ${selectedDmDisplayName}...`}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
                <button
                  type="submit"
                  disabled={sendingDm || uploadingPhoto}
                  className="w-11 h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-60"
                  aria-label="Send message"
                >
                  {sendingDm ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          ) : selectedThread ? (
            <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[540px] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                <button
                  onClick={() => setSelected(null)}
                  className="lg:hidden w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center"
                  aria-label="Back to messages"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-700" />
                </button>
                <div>
                  <div className="font-bold text-sm text-slate-900">{selectedThread.senderName}</div>
                  <div className="text-[11px] text-teal-600 tabular-nums">
                    {selectedThread.messages.length} messages · {selectedThread.unread} unread
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                {selectedThread.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6">
                    <MessageCircle className="w-9 h-9 text-slate-300 mb-2" />
                    <div className="text-sm font-semibold text-slate-700">
                      0 messages in {selectedThread.senderName}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      {selectedThread.senderType === 'support'
                        ? 'Send a message below to chat with Mehfil Life Customer service.'
                        : `New ${selectedThread.senderName.toLowerCase()} updates will appear here.`}
                    </p>
                  </div>
                ) : (
                  selectedThread.messages.map((m) => (
                    <div key={m.id} className={`flex ${m.fromMe ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-1.5 ${
                          m.fromMe
                            ? 'bg-teal-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {m.fromMe &&
                          (isVerifiedOwnerIdentity(
                            firebaseUser?.email,
                            user.userId,
                            firebaseUser?.emailVerified
                          ) ||
                            user.isOfficial) && (
                            <div className="mb-1">
                              <RoleBadges
                                isOwner={isVerifiedOwnerIdentity(
                                  firebaseUser?.email,
                                  user.userId,
                                  firebaseUser?.emailVerified
                                )}
                                isOfficial={user.isOfficial}
                                dark
                                compact
                              />
                            </div>
                          )}
                        {m.imageUrl && (
                          <img
                            src={m.imageUrl}
                            alt="Chat attachment"
                            className="max-h-52 rounded-xl object-cover border border-black/10"
                          />
                        )}
                        {m.text && <p>{m.text}</p>}
                        <div
                          className={`text-[10px] ${
                            m.fromMe ? 'text-teal-100' : 'text-slate-400'
                          }`}
                        >
                          {m.time}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {(selectedThread.senderType === 'support' || selectedThread.senderType === 'user') && (
                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePickPhoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Upload photo"
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Message ${selectedThread.senderName}...`}
                    className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                  <button
                    type="submit"
                    className="w-11 h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 h-[540px] flex flex-col items-center justify-center p-8 text-center">
              <MessageCircle className="w-10 h-10 text-teal-600/40 mb-3" />
              <div className="font-semibold text-sm text-slate-800">Select a channel or 1-to-1 chat</div>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Tap Notifications, Customer service, or start a live Cloud 1-to-1 Chat with photos.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New 1-to-1 Chat User Picker Modal */}
      {showNewChatPicker && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowNewChatPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-5 shadow-xl border border-slate-200 space-y-4 max-h-[82vh] flex flex-col"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                Start 1-to-1 Cloud Chat
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChatPicker(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by Name or Mehfil ID..."
                className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {cloudUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No other Google-synced users found yet. Users who sign in with Google appear here automatically.
                </div>
              ) : (
                cloudUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="w-full py-3 px-2 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl text-left transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewChatPicker(false);
                        openUserProfile({
                          uid: u.uid,
                          userId: u.userId,
                          name: u.name,
                          avatarUrl: u.avatarUrl,
                          frameId: u.equippedFrame,
                          level: u.level,
                          gender: u.gender,
                          vipLevel: u.vipLevel,
                          svipLevel: u.svipLevel,
                          isOwner: u.isOwner,
                          isOfficial: u.isOfficial,
                          isOfficialHost: u.isOfficialHost,
                          isOfficialReseller: u.isOfficialReseller,
                          isOnline: u.isOnline,
                          lastSeenAt: u.lastSeenAt,
                        });
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                          <span className={`truncate ${getGoldenNameClass(u.svipLevel, 'light')}`}>
                            {u.name}
                          </span>
                          {u.uid && friendUidSet.has(u.uid) && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold shrink-0">
                              Friend
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">ID: {u.userId}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => u.uid && void handleStartDirectChat(u.uid, u.name, u.avatarUrl)}
                      className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Chat
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          isOpen={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
};

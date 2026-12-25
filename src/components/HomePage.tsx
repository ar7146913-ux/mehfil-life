import React, { useEffect, useState } from 'react';
import {
  Building2,
  Camera,
  Calendar,
  Compass,
  Flame,
  Gamepad2,
  Gift,
  HeartHandshake,
  ImagePlus,
  Loader2,
  Mic,
  Music,
  Plus,
  Radio,
  Rocket,
  Search,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import { LiveRoom, ManagedUser } from '../types/app';
import { compressImageFileToDataUrl, uploadImageDataUrl } from '../utils/uploadImage';
import { LuxuryAvatarWithFrame } from './LuxuryAvatarFrame';
import { getGoldenNameClass, MehfilLevelBadge, GenderTag, RoleBadges } from './OfficialBadges';
import { RocketBoardModal } from './room/RocketBoardModal';
import { RocketOverlay } from './room/RocketOverlay';

export const HomePage: React.FC = () => {
  const {
    rooms,
    joinRoom,
    lookupUserOrRoomById,
    searchUsersInCloud,
    openMyOwnRoom,
    openSubPage,
    setActiveTab,
    user,
    firebaseUser,
    managedUsers,
    createRoom,
    topGifter,
    activeRocketBroadcast,
    clearRocketBroadcast,
    openDirectConversation,
    openUserProfile,
    toggleFollowUser,
    cloudFollowing,
    cloudFollowers,
    showToast,
    setShowDailyReward,
  } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [homeTab, setHomeTab] = useState<'mine' | 'popular'>('popular');
  const [mineSubTab, setMineSubTab] = useState<'recent' | 'followed-rooms' | 'followed-users'>('recent');
  const [filter, setFilter] = useState<'popular' | 'game' | 'video-music'>('popular');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [cloudSearchLoading, setCloudSearchLoading] = useState(false);
  const [cloudMatchedUser, setCloudMatchedUser] = useState<ManagedUser | null>(null);
  const [cloudSearchedUsers, setCloudSearchedUsers] = useState<ManagedUser[]>([]);
  const [cloudMatchedRoom, setCloudMatchedRoom] = useState<LiveRoom | null>(null);
  const [showRocketBoard, setShowRocketBoard] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomCategory, setNewRoomCategory] = useState<LiveRoom['category']>('popular');
  const [newRoomAvatar, setNewRoomAvatar] = useState<string>('');
  const [uploadingRoomAvatar, setUploadingRoomAvatar] = useState(false);
  const roomDpInputRef = React.useRef<HTMLInputElement>(null);

  // Live Firebase lookup by User ID / Name / Room ID (works for ANY user in Firebase)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    const clean = trimmed.replace(/\s+/g, '');
    if (!showSearch || trimmed.length < 2) {
      setCloudMatchedUser(null);
      setCloudSearchedUsers([]);
      setCloudMatchedRoom(null);
      setCloudSearchLoading(false);
      return;
    }
    let active = true;
    setCloudSearchLoading(true);
    const timer = setTimeout(() => {
      const idPromise = /^\d{5,12}$/.test(clean)
        ? lookupUserOrRoomById(clean)
        : Promise.resolve<{ user?: ManagedUser; room?: LiveRoom }>({});
      void Promise.all([idPromise, searchUsersInCloud(trimmed)])
        .then(([idHit, listHits]) => {
          if (!active) return;
          setCloudMatchedUser(idHit.user || null);
          setCloudMatchedRoom(idHit.room || null);
          setCloudSearchedUsers(listHits || []);
        })
        .finally(() => {
          if (active) setCloudSearchLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, showSearch]);

  const filteredRooms = rooms.filter((room) => {
    const matchesCategory = filter === 'popular' ? true : room.category === filter;
    const matchesSearch =
      !searchQuery.trim() ||
      room.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.hostName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.roomId.includes(searchQuery.trim());
    return matchesCategory && matchesSearch;
  });

  const recentRooms = user.recentRoomIds
    .map((id) => rooms.find((r) => r.id === id || r.roomId === id))
    .filter((r): r is LiveRoom => Boolean(r))
    .filter(
      (r) =>
        !searchQuery.trim() ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.hostName.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const followedRooms = user.followedRoomIds
    .map((id) => rooms.find((r) => r.id === id || r.roomId === id))
    .filter((r): r is LiveRoom => Boolean(r));

  const followingUidSet = new Set(cloudFollowing.map((f) => f.uid));
  const followerUidSet = new Set(cloudFollowers.map((f) => f.uid));

  const followedLiveUsers = firebaseUser
    ? cloudFollowing
        .filter((rec) => Boolean(rec.uid))
        .map((rec) => {
          const matchedUser = managedUsers.find(
            (mu) => (rec.uid && mu.uid === rec.uid) || (rec.userId && mu.userId === rec.userId)
          );
          const resolvedName = matchedUser?.name || rec.name;
          const resolvedUserId = rec.userId || matchedUser?.userId || '';
          const hostRoom = rooms.find(
            (r) =>
              (resolvedUserId && r.roomId === resolvedUserId) ||
              (rec.uid && r.hostUid === rec.uid) ||
              r.hostName === resolvedName
          );
          return {
            uid: rec.uid,
            userId: resolvedUserId,
            name: resolvedName,
            room: hostRoom,
            avatar: rec.avatarUrl || matchedUser?.avatarUrl || hostRoom?.hostAvatar,
            isFriend: followerUidSet.has(rec.uid),
            profile: matchedUser,
          };
        })
    : [];

  const handlePickRoomDp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingRoomAvatar(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.85);
      const uploadedUrl = await uploadImageDataUrl(dataUrl);
      setNewRoomAvatar(uploadedUrl);
      showToast('Room DP uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Room DP upload failed');
    } finally {
      setUploadingRoomAvatar(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomTitle.trim() || uploadingRoomAvatar) return;
    createRoom(newRoomTitle, newRoomCategory, newRoomAvatar || undefined);
    setNewRoomTitle('');
    setNewRoomAvatar('');
    setShowCreateModal(false);
  };

  return (
    <div className="px-4 sm:px-6 pt-4 pb-14 space-y-5 relative">
      {/* Top Bar: Mine & Popular tabs + Search Icon */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <button
            onClick={() => setHomeTab('mine')}
            className={`relative min-h-[44px] py-2 font-display text-lg font-extrabold transition-colors whitespace-nowrap ${
              homeTab === 'mine' ? 'text-violet-700' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            Mine
            {homeTab === 'mine' && (
              <span className="absolute bottom-1 left-0 right-0 h-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
            )}
          </button>

          <button
            onClick={() => setHomeTab('popular')}
            className={`relative min-h-[44px] py-2 font-display text-lg font-extrabold transition-colors whitespace-nowrap ${
              homeTab === 'popular' ? 'text-violet-700' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            Popular
            {homeTab === 'popular' && (
              <span className="absolute bottom-1 left-0 right-0 h-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
            )}
          </button>
        </div>

        <button
          onClick={() => setShowSearch((prev) => !prev)}
          aria-label="Toggle search"
          className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-colors shrink-0 ${
            showSearch
              ? 'bg-violet-600 border-violet-600 text-white shadow-sm'
              : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'
          }`}
        >
          <Search className="w-5 h-5" />
        </button>
      </header>

      {/* Expandable Search Input (Search by ID Number, User Name, or Room) */}
      {showSearch && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID (e.g. 2481953), name, or room..."
              aria-label="Search by ID or room"
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-teal-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </div>

          {searchQuery.trim() && (() => {
            const q = searchQuery.trim().toLowerCase();
            const cleanDigits = searchQuery.trim().replace(/\s+/g, '');
            const isNumericIdQuery = /^\d{5,12}$/.test(cleanDigits);
            const selfMatches =
              (user.userId && user.userId.toLowerCase().includes(q)) ||
              (user.nickname && user.nickname.toLowerCase().includes(q));
            const matchedManagedBase = managedUsers.filter(
              (mu) => mu.userId.toLowerCase().includes(q) || mu.name.toLowerCase().includes(q)
            );
            const mergedCandidates = [
              ...(cloudMatchedUser ? [cloudMatchedUser] : []),
              ...cloudSearchedUsers,
              ...matchedManagedBase,
            ];
            const matchedManaged = mergedCandidates.filter(
              (mu, idx, arr) =>
                mu.uid !== firebaseUser?.uid &&
                arr.findIndex((x) => (mu.uid && x.uid === mu.uid) || (mu.userId && x.userId === mu.userId)) === idx
            );
            const hasAnyMatch =
              selfMatches || matchedManaged.length > 0 || filteredRooms.length > 0 || Boolean(cloudMatchedRoom);

            return (
              <div className="rounded-2xl bg-white border border-teal-200 p-3.5 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Search by ID / Room ID &amp; Users
                  </div>
                  {cloudSearchLoading && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-600">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Checking Firebase...</span>
                    </span>
                  )}
                </div>

                {selfMatches && (
                  <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        openUserProfile({
                          uid: firebaseUser?.uid,
                          userId: user.userId,
                          name: user.nickname.trim() || 'Mehfil User',
                          gender: user.gender,
                          avatarUrl: user.avatarUrl || undefined,
                          frameId: user.equippedFrame,
                          vehicleId: user.equippedVehicle,
                          level: user.level,
                          vipLevel: user.vipLevel,
                          svipLevel: user.svipLevel,
                          isOwner: isVerifiedOwner,
                          isOfficial: user.isOfficial,
                          isOfficialHost: user.isOfficialHost,
                          isOfficialReseller: user.isOfficialReseller,
                          bio: user.bio,
                          country: user.country,
                          countryFlag: user.countryFlag,
                          isOnline: true,
                        })
                      }
                      className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                    >
                      <LuxuryAvatarWithFrame
                        avatarUrl={user.avatarUrl}
                        fallbackName={user.nickname}
                        frameId={user.equippedFrame}
                        size="sm"
                        darkBackdrop={false}
                        showVehicleBelow={false}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                          <span className={getGoldenNameClass(user.svipLevel, 'light')}>
                            {user.nickname.trim() || 'No Name'}
                          </span>
                          <GenderTag gender={user.gender} />
                          <RoleBadges isOwner={isVerifiedOwner} isOfficial={user.isOfficial} compact />
                        </div>
                        <div className="text-[11px] font-mono text-teal-700 font-bold">
                          ID / Room ID: {user.userId || 'Assigning...'} · Lv{user.level}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={openMyOwnRoom}
                      className="min-h-[36px] px-3 rounded-lg bg-teal-600 text-white text-[11px] font-bold shrink-0"
                    >
                      My Room
                    </button>
                  </div>
                )}

                {matchedManaged.map((mu) => {
                  const isFollowed = Boolean(mu.uid && followingUidSet.has(mu.uid));
                  const followsMe = Boolean(mu.uid && followerUidSet.has(mu.uid));
                  const isFriend = isFollowed && followsMe;
                  const liveHostRoom = rooms.find(
                    (r) =>
                      r.roomId === mu.userId ||
                      (mu.uid && r.hostUid === mu.uid) ||
                      r.hostName === mu.name
                  );
                  return (
                    <div
                      key={mu.id}
                      className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-between gap-2.5 hover:border-teal-300 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openUserProfile({
                            uid: mu.uid,
                            userId: mu.userId,
                            name: mu.name,
                            gender: mu.gender,
                            avatarUrl: mu.avatarUrl,
                            frameId: mu.equippedFrame,
                            vehicleId: mu.equippedVehicle,
                            level: mu.level,
                            vipLevel: mu.vipLevel,
                            svipLevel: mu.svipLevel,
                            isOwner: mu.isOwner,
                            isOfficial: mu.isOfficial,
                            isOfficialHost: mu.isOfficialHost,
                            isOfficialReseller: mu.isOfficialReseller,
                            bio: mu.bio,
                            country: mu.country,
                            countryFlag: mu.countryFlag,
                            isOnline: mu.isOnline,
                            lastSeenAt: mu.lastSeenAt,
                          })
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <LuxuryAvatarWithFrame
                          avatarUrl={mu.avatarUrl}
                          fallbackName={mu.name}
                          frameId={mu.equippedFrame}
                          size="sm"
                          darkBackdrop={false}
                          showVehicleBelow={false}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                            <span className={getGoldenNameClass(mu.svipLevel, 'light')}>
                              {mu.name}
                            </span>
                            <GenderTag gender={mu.gender} />
                            <RoleBadges
                              isOwner={mu.isOwner}
                              isOfficial={mu.isOfficial}
                              isOfficialHost={mu.isOfficialHost}
                              isOfficialReseller={mu.isOfficialReseller}
                              compact
                            />
                          </div>
                          <div className="text-[11px] font-mono text-slate-600">
                            ID / Room: {mu.userId} · Lv{mu.level}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => joinRoom(liveHostRoom ? liveHostRoom.roomId : mu.userId)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                        >
                          Room
                        </button>
                        {mu.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              await openDirectConversation(mu.uid!, mu.name, mu.avatarUrl);
                              setActiveTab('message');
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold"
                          >
                            Chat
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            toggleFollowUser(mu.name, {
                              uid: mu.uid,
                              userId: mu.userId,
                              avatarUrl: mu.avatarUrl,
                            })
                          }
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                            isFriend
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : isFollowed
                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                : followsMe
                                  ? 'bg-amber-500 border-amber-500 text-white hover:bg-amber-600'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                          }`}
                        >
                          {isFriend
                            ? 'Friends'
                            : isFollowed
                              ? 'Following'
                              : followsMe
                                ? 'Follow Back'
                                : 'Follow'}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {cloudMatchedRoom && !matchedManaged.some((m) => m.userId === cloudMatchedRoom.roomId) && (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-2.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {cloudMatchedRoom.title}
                      </div>
                      <div className="text-[11px] font-mono text-emerald-700">
                        Room ID: {cloudMatchedRoom.roomId} · Host: {cloudMatchedRoom.hostName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => joinRoom(cloudMatchedRoom.roomId)}
                      className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0"
                    >
                      Open Room
                    </button>
                  </div>
                )}

                {!hasAnyMatch && !cloudSearchLoading && (
                  <div className="space-y-2 py-2 text-center">
                    <div className="text-xs text-slate-500">
                      No user or room found for "{searchQuery.trim()}"
                    </div>
                    {isNumericIdQuery && (
                      <button
                        type="button"
                        onClick={() => joinRoom(cleanDigits)}
                        className="min-h-[34px] px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold"
                      >
                        Try Open Room ID: {cleanDigits}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {homeTab === 'mine' ? (
        /* ==================== MINE TAB ==================== */
        <div className="space-y-5">
          {/* My Own Room Card */}
          <button
            onClick={openMyOwnRoom}
            className="w-full text-left rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              <LuxuryAvatarWithFrame
                avatarUrl={user.avatarUrl}
                fallbackName={user.nickname}
                frameId={user.equippedFrame}
                size="md"
                isOwner={isVerifiedOwner}
                darkBackdrop
                showVehicleBelow={false}
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display font-bold text-base truncate">
                    {user.nickname.trim() || 'No Name'}
                  </span>
                  <GenderTag gender={user.gender} />
                  <span className="text-sm" aria-label={user.country || 'Global'}>
                    {user.countryFlag || '🌍'}
                  </span>
                  <RoleBadges isOwner={isVerifiedOwner} isOfficial={user.isOfficial} dark compact />
                </div>
                <p className="text-xs text-teal-100 truncate">Welcome to my room</p>
                <div className="text-[11px] text-teal-200 flex flex-wrap items-center gap-2 tabular-nums">
                  {user.userId && (
                    <span className="font-mono font-bold text-amber-200">ID: {user.userId}</span>
                  )}
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {rooms.find(
                      (r) =>
                        (firebaseUser?.uid && r.hostUid === firebaseUser.uid) ||
                        r.hostName === (user.nickname.trim() || 'No Name')
                    )?.viewers || 0}{' '}
                    viewers
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>My Room</span>
                </div>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold shrink-0 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5" />
              <span>Enter</span>
            </div>
          </button>

          {/* 3 Sub-Tabs: Recent, Followed Rooms, Followed Users */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl">
            {(
              [
                { id: 'recent', label: 'Recent' },
                { id: 'followed-rooms', label: 'Followed Rooms' },
                { id: 'followed-users', label: 'Followed Users' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setMineSubTab(t.id)}
                className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold transition-colors truncate ${
                  mineSubTab === t.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Mine Sub-Tab Views */}
          {mineSubTab === 'recent' && (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-0.5">
              {recentRooms.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-2.5">
                  <Mic className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="font-display font-bold text-sm text-slate-800">
                    No recently visited rooms yet
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Rooms you visit or create will appear here.
                  </p>
                </div>
              ) : (
                recentRooms.map((room) => {
                  const coverUrl = room.roomAvatar || room.hostAvatar;
                  return (
                    <button
                      key={room.id}
                      onClick={() => joinRoom(room.id)}
                      className="w-full text-left rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-3 flex items-center gap-3.5 transition-all shadow-xs"
                    >
                      <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-900 overflow-hidden shrink-0 flex items-center justify-center relative">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={room.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Mic className="w-6 h-6 text-teal-200" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                            {room.title}
                          </h3>
                          <span className="shrink-0 text-xs" aria-label={room.country}>
                            {room.countryFlag}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <div className="w-4 h-4 rounded-full bg-teal-100 overflow-hidden shrink-0 flex items-center justify-center text-[9px] font-bold text-teal-800">
                            {room.hostAvatar ? (
                              <img
                                src={room.hostAvatar}
                                alt={room.hostName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              room.hostName.slice(0, 1).toUpperCase()
                            )}
                          </div>
                          <span className="truncate font-medium">{room.hostName}</span>
                          <MehfilLevelBadge level={room.hostLevel} compact />
                        </div>

                        <p className="text-xs text-slate-500 truncate">{room.description}</p>

                        <div className="text-[11px] text-slate-400 flex items-center gap-2 tabular-nums">
                          <span className="font-mono font-bold text-teal-700">ID: {room.roomId}</span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-teal-600" />
                            <span>{room.viewers} viewers</span>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {mineSubTab === 'followed-rooms' && (
            <div className="space-y-3">
              {followedRooms.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
                    <Compass className="w-7 h-7" />
                  </div>
                  <div className="font-display font-bold text-base text-slate-900">
                    You have not followed any room yet
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Discover live voice rooms in Popular and tap Follow Room to save them here.
                  </p>
                  <button
                    onClick={() => setHomeTab('popular')}
                    className="min-h-[44px] px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
                  >
                    Go to Explore
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {followedRooms.map((room) => {
                    const coverUrl = room.roomAvatar || room.hostAvatar;
                    return (
                      <button
                        key={room.id}
                        onClick={() => joinRoom(room.id)}
                        className="w-full text-left rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-3 flex items-center gap-3.5 transition-all"
                      >
                        <div className="w-16 h-16 rounded-xl bg-teal-800 overflow-hidden shrink-0 flex items-center justify-center">
                          {coverUrl ? (
                            <img
                              src={coverUrl}
                              alt={room.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Mic className="w-5 h-5 text-teal-200" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate">
                            {room.countryFlag} {room.title}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5 flex items-center gap-1.5">
                            <span>{room.hostName} · Lv{room.hostLevel}</span>
                          </div>
                          <div className="text-[11px] text-teal-700 font-medium mt-1 tabular-nums flex items-center gap-2">
                            <span className="font-mono font-bold">ID: {room.roomId}</span>
                            <span>·</span>
                            <span>{room.viewers} viewers</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {mineSubTab === 'followed-users' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold text-slate-700">On Live Follows</h3>
                <span className="text-xs text-slate-400 tabular-nums">
                  {followedLiveUsers.length} users
                </span>
              </div>

              {followedLiveUsers.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-2.5">
                  <Users className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="font-display font-bold text-sm text-slate-800">
                    No followed users on live right now
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Follow hosts inside live rooms to see when they go On mic.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                  {followedLiveUsers.map((fu, idx) => (
                    <div
                      key={`${fu.uid || fu.name}-${idx}`}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left min-h-[64px]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openUserProfile({
                            uid: fu.profile?.uid || fu.uid,
                            userId: fu.profile?.userId || fu.userId,
                            name: fu.profile?.name || fu.name,
                            gender: fu.profile?.gender,
                            avatarUrl: fu.profile?.avatarUrl || fu.avatar,
                            frameId: fu.profile?.equippedFrame,
                            vehicleId: fu.profile?.equippedVehicle,
                            level: fu.profile?.level,
                            vipLevel: fu.profile?.vipLevel,
                            svipLevel: fu.profile?.svipLevel,
                            isOwner: fu.profile?.isOwner,
                            isOfficial: fu.profile?.isOfficial,
                            isOfficialHost: fu.profile?.isOfficialHost,
                            isOfficialReseller: fu.profile?.isOfficialReseller,
                            bio: fu.profile?.bio,
                            country: fu.profile?.country,
                            countryFlag: fu.profile?.countryFlag,
                            isOnline: fu.profile?.isOnline,
                            lastSeenAt: fu.profile?.lastSeenAt,
                          })
                        }
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-full bg-teal-100 overflow-hidden flex items-center justify-center shrink-0">
                          {fu.avatar ? (
                            <img
                              src={fu.avatar}
                              alt={fu.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-5 h-5 text-teal-700" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{fu.name}</span>
                            {fu.isFriend && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                                Friend
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate font-mono">
                            {fu.userId ? `ID: ${fu.userId}` : 'Offline'}
                            {fu.room ? ` · ${fu.room.title}` : ''}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {fu.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              await openDirectConversation(fu.uid, fu.name, fu.avatar);
                              setActiveTab('message');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold"
                          >
                            Chat
                          </button>
                        )}
                        {fu.room && (
                          <button
                            type="button"
                            onClick={() => joinRoom(fu.room!.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Mic className="w-3 h-3" />
                            <span>On mic</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void toggleFollowUser(fu.name, {
                              uid: fu.uid,
                              userId: fu.userId,
                              avatarUrl: fu.avatar,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 text-[11px] font-bold"
                        >
                          Unfollow
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ==================== POPULAR TAB ==================== */
        <div className="space-y-5">
          {/* Top Gifter Today Rocket Board Banner (Hapi Party Hero Strip) */}
          <button
            type="button"
            onClick={() => setShowRocketBoard(true)}
            className="w-full rounded-2xl p-[1.5px] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 shadow-md hover:shadow-lg transition-all text-left"
          >
            <div className="rounded-[15px] bg-gradient-to-r from-[#160b2e] via-[#271048] to-[#120b24] px-4 py-3 flex items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-500 flex items-center justify-center shrink-0 shadow-md">
                  <Rocket className="w-5 h-5 text-slate-950" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3 h-3" />
                    <span>Top Gifter Rocket Board</span>
                  </div>
                  {topGifter ? (
                    <div className="font-display font-extrabold text-sm gold-3d-text truncate flex items-center gap-1.5">
                      <span className="truncate">{topGifter.name}</span>
                      <GenderTag gender={topGifter.userId === user.userId ? user.gender : topGifter.gender} />
                      <span className="text-xs font-semibold text-fuchsia-200">
                        · 🚀 {topGifter.lastRocketName}
                      </span>
                    </div>
                  ) : (
                    <div className="font-display font-bold text-xs text-violet-100 truncate">
                      No Top Gifter Yet (0 Coins) · Tap to view Rocket Board
                    </div>
                  )}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-300/40 text-[11px] font-mono font-bold text-amber-300 tabular-nums shrink-0">
                {topGifter ? `${topGifter.totalCoins.toLocaleString()} 🪙` : '0 🪙'}
              </span>
            </div>
          </button>

          {/* Daily Bonus & Become Host Quick Banner */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowDailyReward(true)}
              className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-amber-500/10 border border-amber-300/80 hover:border-amber-400 text-left transition-all flex items-center justify-between gap-2 shadow-xs group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm font-black group-hover:scale-105 transition-transform">
                  <Gift className="w-5 h-5 text-slate-950" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                    Daily Bonus
                  </div>
                  <div className="text-[10px] text-amber-700 font-bold truncate">
                    10-20 Free Coins
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shrink-0 animate-pulse">
                7 Days
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="p-3 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/15 to-teal-500/10 border border-teal-300/80 hover:border-teal-400 text-left transition-all flex items-center justify-between gap-2 shadow-xs group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm font-black group-hover:scale-105 transition-transform">
                  <Radio className="w-5 h-5 text-teal-100" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                    Create Live Room
                  </div>
                  <div className="text-[10px] text-teal-700 font-bold truncate">
                    Start voice party anytime
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black shrink-0">
                LIVE
              </span>
            </button>
          </div>

          {/* Leaderboard, Agency, Family, CP/Friend Quick Links */}
          <section aria-label="Community Quick Links" className="grid grid-cols-4 gap-2 sm:gap-2.5">
            <button
              onClick={() => {
                openSubPage('leaderboard');
              }}
              className="min-h-[58px] p-2.5 rounded-2xl bg-white border border-amber-200/80 hover:border-amber-400 shadow-xs transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 text-white shadow-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Trophy className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-900 leading-tight">Leaderboard</span>
            </button>

            <button
              onClick={() => {
                openSubPage('agency');
              }}
              className="min-h-[58px] p-2.5 rounded-2xl bg-white border border-indigo-200/80 hover:border-indigo-400 shadow-xs transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Building2 className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-900 leading-tight">Agency</span>
            </button>

            <button
              onClick={() => {
                openSubPage('family');
              }}
              className="min-h-[58px] p-2.5 rounded-2xl bg-white border border-teal-200/80 hover:border-teal-400 shadow-xs transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Users className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-900 leading-tight">Family</span>
            </button>

            <button
              onClick={() => {
                openSubPage('cp-friend');
              }}
              className="min-h-[58px] p-2.5 rounded-2xl bg-white border border-rose-200/80 hover:border-rose-400 shadow-xs transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-900 leading-tight">CP/Friend</span>
            </button>
          </section>

          {/* Hapi Party Filter Tabs */}
          <section aria-label="Live Voice Rooms" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 p-1 bg-slate-200/75 rounded-2xl">
                <button
                  onClick={() => setFilter('popular')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    filter === 'popular'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Party</span>
                </button>
                <button
                  onClick={() => setFilter('game')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    filter === 'game'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Games</span>
                </button>
                <button
                  onClick={() => setFilter('video-music')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    filter === 'video-music'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Music</span>
                </button>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums hidden sm:inline">
                {filteredRooms.length} live rooms
              </span>
            </div>

            {/* Hapi Party Room Grid / Empty State */}
            {filteredRooms.length === 0 ? (
              <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Mic className="w-7 h-7" />
                </div>
                <div className="font-display font-bold text-base text-slate-900">No live rooms yet</div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Be the first to start a voice party room
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Room</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {filteredRooms.map((room) => {
                  const occupiedSeats = (room.seats || []).filter((s) => s.occupiedBy).slice(0, 4);
                  const categoryLabel =
                    room.category === 'game'
                      ? 'Games'
                      : room.category === 'video-music'
                        ? 'Music'
                        : 'Party';
                  const coverUrl = room.roomAvatar || room.hostAvatar;
                  return (
                    <button
                      key={room.id}
                      onClick={() => joinRoom(room.id)}
                      className="group text-left bg-[#160e2c] rounded-3xl border border-violet-900/40 hover:border-fuchsia-400/70 overflow-hidden transition-all shadow-sm hover:shadow-lg active:scale-[0.985] flex flex-col"
                    >
                      <div className="relative aspect-[4/4.3] sm:aspect-[4/3.5] w-full bg-gradient-to-br from-[#231246] via-[#170c33] to-[#0b0718] overflow-hidden">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={room.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/90 gap-2 bg-gradient-to-br from-violet-700 via-fuchsia-800 to-slate-900">
                            <div className="w-16 h-16 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shadow-inner">
                              <Mic className="w-8 h-8 text-amber-300" />
                            </div>
                            <span className="text-xs font-bold px-3 truncate max-w-full text-violet-100">
                              {room.hostName}
                            </span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0718] via-[#0b0718]/35 to-black/25" />

                        {/* Top Row: Hapi Animated Equalizer LIVE / PK Tag + Listener Count */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            {room.isPK ? (
                              <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-sky-500 to-rose-600 text-white text-[10px] font-black tracking-wide shadow-sm">
                                ⚔️ PK
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-violet-600/95 to-fuchsia-600/95 text-white text-[10px] font-extrabold flex items-center gap-1.5 shadow-sm backdrop-blur-xs">
                                <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
                                  <span className="w-[2px] h-full bg-amber-300 rounded-full hapi-eq-bar-1" />
                                  <span className="w-[2px] h-full bg-cyan-300 rounded-full hapi-eq-bar-2" />
                                  <span className="w-[2px] h-full bg-white rounded-full hapi-eq-bar-3" />
                                </span>
                                <span>{categoryLabel}</span>
                              </span>
                            )}
                            {(room.isOfficialRoom || room.hostIsOwner) && (
                              <RoleBadges
                                isOwner={room.hostIsOwner}
                                isOfficial={room.hostIsOfficial || room.isOfficialRoom}
                                dark
                                compact
                              />
                            )}
                          </div>

                          <span className="px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-xs text-white text-[10px] font-bold tabular-nums flex items-center gap-1">
                            <Users className="w-3 h-3 text-cyan-300" />
                            {room.viewers}
                          </span>
                        </div>

                        {/* Bottom Overlay: Title, Room ID, Active Mic Seat Strip & Host DP */}
                        <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display font-extrabold text-xs sm:text-sm leading-snug line-clamp-1 drop-shadow">
                              {room.title}
                            </h3>
                            <span className="px-1.5 py-0.5 rounded bg-black/55 border border-white/15 font-mono text-[9px] font-bold text-amber-200 shrink-0 tabular-nums">
                              ID:{room.roomId}
                            </span>
                          </div>

                          {/* Hapi Active Seat Preview Strip */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center -space-x-1.5">
                              {occupiedSeats.length > 0 ? (
                                occupiedSeats.map((s) => (
                                  <div
                                    key={s.index}
                                    className="w-5 h-5 rounded-full bg-violet-700 border border-white/80 overflow-hidden flex items-center justify-center text-[8px] font-bold text-white shadow-xs"
                                  >
                                    {s.avatar ? (
                                      <img
                                        src={s.avatar}
                                        alt={s.occupiedBy || 'Seat'}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      s.occupiedBy?.slice(0, 1).toUpperCase()
                                    )}
                                  </div>
                                ))
                              ) : (
                                <span className="text-[10px] font-medium text-violet-200/85">
                                  Voice Chat · Open Seats
                                </span>
                              )}
                            </div>
                            <MehfilLevelBadge level={room.hostLevel} compact />
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-violet-100/90 truncate pt-1 border-t border-white/10">
                            <div className="w-4 h-4 rounded-full bg-violet-600 border border-white/60 overflow-hidden shrink-0 flex items-center justify-center text-[8px] font-bold text-white">
                              {room.hostAvatar ? (
                                <img
                                  src={room.hostAvatar}
                                  alt={room.hostName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                room.hostName.slice(0, 1).toUpperCase()
                              )}
                            </div>
                            <span>{room.countryFlag}</span>
                            <span className="truncate font-medium">{room.hostName}</span>
                            <GenderTag gender={room.hostGender} />
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Floating Create Room Button at Bottom Right */}
      <button
        onClick={() => setShowCreateModal(true)}
        aria-label="Create Live Room"
        className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-30 h-13 px-4 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 active:scale-95 text-white shadow-lg shadow-violet-700/35 flex items-center gap-2 transition-all"
      >
        <Plus className="w-5 h-5" />
        <span className="text-xs font-bold whitespace-nowrap">Start Party</span>
      </button>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Create Live Room</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Optional Room DP / Cover Photo */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <input
                ref={roomDpInputRef}
                type="file"
                accept="image/*"
                onChange={handlePickRoomDp}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingRoomAvatar}
                onClick={() => roomDpInputRef.current?.click()}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 overflow-hidden flex items-center justify-center text-white shrink-0 relative shadow-sm border border-white"
              >
                {uploadingRoomAvatar ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : newRoomAvatar || user.avatarUrl ? (
                  <img
                    src={newRoomAvatar || user.avatarUrl}
                    alt="Room DP preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6" />
                )}
              </button>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-xs font-bold text-slate-900">Room DP / Cover Photo</div>
                <div className="text-[11px] text-slate-500">
                  {newRoomAvatar ? 'Custom Room DP selected' : 'Defaults to your Profile DP if skipped'}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={uploadingRoomAvatar}
                    onClick={() => roomDpInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{newRoomAvatar ? 'Change DP' : 'Upload Room DP'}</span>
                  </button>
                  {newRoomAvatar && (
                    <button
                      type="button"
                      onClick={() => setNewRoomAvatar('')}
                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Room Name</label>
              <input
                type="text"
                required
                maxLength={64}
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                placeholder="e.g., Evening Acoustic & Friends"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Category</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'popular', label: 'Popular' },
                    { id: 'game', label: 'Game' },
                    { id: 'video-music', label: 'Video/Music' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewRoomCategory(cat.id)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                      newRoomCategory === cat.id
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={uploadingRoomAvatar}
              className="w-full h-12 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {uploadingRoomAvatar ? 'Uploading Room DP...' : 'Open Live Room'}
            </button>
          </form>
        </div>
      )}

      {/* Rocket Board Modal (Accessible from Home) */}
      <RocketBoardModal
        open={showRocketBoard}
        onClose={() => setShowRocketBoard(false)}
        onOpenWallet={() => {
          setActiveTab('me');
          openSubPage('wallet');
        }}
      />

      {/* Live Rocket Flyover Preview on Home */}
      <RocketOverlay broadcast={activeRocketBroadcast} onClose={clearRocketBroadcast} />
    </div>
  );
};

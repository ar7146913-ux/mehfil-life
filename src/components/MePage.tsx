import React, { useState } from 'react';
import {
  Award,
  Backpack,
  Banknote,
  Camera,
  ChevronRight,
  Copy,
  Crown,
  Globe,
  HeartHandshake,
  HelpCircle,
  Pickaxe,
  Settings,
  Shield,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import { DpEditModal } from './DpEditModal';
import { LuxuryAvatarWithFrame } from './LuxuryAvatarFrame';
import { GenderTag, getGoldenNameClass, RoleBadges } from './OfficialBadges';

export const MePage: React.FC = () => {
  const {
    user,
    firebaseUser,
    rooms,
    openSubPage,
    setActiveTab,
    updateProfile,
    toggleFollowUser,
    cloudFollowing,
    cloudFollowers,
    cloudFriends,
    managedUsers,
    openDirectConversation,
    openUserProfile,
    joinRoom,
    showToast,
  } = useApp();

  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDpModal, setShowDpModal] = useState(false);
  const [nameInput, setNameInput] = useState(user.nickname);
  const [bioInput, setBioInput] = useState(user.bio);
  const [socialListModal, setSocialListModal] = useState<
    'Followers' | 'Following' | 'Friends' | 'Visitors' | null
  >(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(nameInput, bioInput);
    setShowEditModal(false);
  };

  const handleCopyId = () => {
    if (!user.userId) return;
    navigator.clipboard?.writeText(user.userId);
    showToast(`Copied ID: ${user.userId}`);
  };

  const followersCount = firebaseUser ? cloudFollowers.length : 0;
  const followingCount = firebaseUser ? cloudFollowing.length : 0;
  const visitorsCount = user.visitors ?? 0;

  return (
    <div className="px-4 sm:px-6 pt-3 pb-16 space-y-4 max-w-xl mx-auto">
      {/* 1. Top Profile Section: Clean Happy App style with soft mint gradient */}
      <section className="rounded-3xl bg-gradient-to-b from-teal-100/40 via-emerald-50/25 to-white border border-teal-100/70 p-3.5 sm:p-5 shadow-xs overflow-visible">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className={`flex items-center min-w-0 ${user.equippedFrame ? 'gap-2.5 sm:gap-4' : 'gap-3.5'}`}>
            {/* Clickable DP with full unobstructed luxury frame and edit camera icon */}
            <div
              className={`relative shrink-0 overflow-visible flex items-center justify-center ${
                user.equippedFrame ? 'w-[124px] h-[124px] sm:w-[132px] sm:h-[132px]' : ''
              }`}
            >
              <LuxuryAvatarWithFrame
                avatarUrl={user.avatarUrl}
                fallbackName={user.nickname}
                frameId={user.equippedFrame}
                vehicleId={user.equippedVehicle}
                size="lg"
                isOwner={isVerifiedOwner}
                darkBackdrop={false}
                showVehicleBelow={false}
                onClick={() => setShowDpModal(true)}
                ariaLabel="Tap DP to Edit, Crop, or Add Frame"
              />
              <button
                type="button"
                onClick={() => setShowDpModal(true)}
                aria-label="Edit Profile Picture"
                className="absolute bottom-0 right-0 z-30 w-6 h-6 rounded-full bg-teal-600 hover:bg-teal-700 text-white border-2 border-white shadow-xs flex items-center justify-center transition-transform hover:scale-110"
              >
                <Camera className="w-3 h-3" />
              </button>
            </div>

            {/* Name, Gender, Badges & ID Pill */}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(user.nickname);
                    setBioInput(user.bio);
                    setShowEditModal(true);
                  }}
                  className={`font-display text-base sm:text-lg font-bold truncate hover:opacity-85 transition-opacity text-left ${
                    getGoldenNameClass(user.svipLevel, 'light') || 'text-slate-900'
                  }`}
                >
                  {user.nickname ? user.nickname : 'No Name'}
                </button>
                <GenderTag gender={user.gender} />
                <RoleBadges
                  isOwner={isVerifiedOwner}
                  isOfficial={user.isOfficial}
                  isOfficialHost={user.isOfficialHost}
                  isOfficialReseller={user.isOfficialReseller}
                  compact
                />
              </div>

              {/* ID Pill button */}
              <div>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-teal-50 hover:bg-teal-100/80 border border-teal-200/60 text-teal-800 text-[11px] sm:text-xs font-mono font-medium transition-colors whitespace-nowrap"
                  title="Click to copy ID"
                >
                  <span>ID: {user.userId || '100001'}</span>
                  <Copy className="w-3 h-3 text-teal-600 shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Edit Profile Chevron */}
          <button
            type="button"
            onClick={() => {
              setNameInput(user.nickname);
              setBioInput(user.bio);
              setShowEditModal(true);
            }}
            aria-label="Edit Profile"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white border border-slate-200/80 text-slate-500 hover:text-teal-700 flex items-center justify-center shadow-xs transition-colors shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Followers / Following / Visitors */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-teal-100/60">
          <button
            type="button"
            onClick={() => setSocialListModal('Followers')}
            className="py-1 text-center hover:opacity-80 transition-opacity min-h-[46px]"
          >
            <div className="font-display text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {followersCount}
            </div>
            <div className="text-xs text-slate-500 font-medium">Followers</div>
          </button>
          <button
            type="button"
            onClick={() => setSocialListModal('Following')}
            className="py-1 text-center hover:opacity-80 transition-opacity min-h-[46px]"
          >
            <div className="font-display text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {followingCount}
            </div>
            <div className="text-xs text-slate-500 font-medium">Following</div>
          </button>
          <button
            type="button"
            onClick={() => setSocialListModal('Visitors')}
            className="py-1 text-center hover:opacity-80 transition-opacity min-h-[46px]"
          >
            <div className="font-display text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {visitorsCount}
            </div>
            <div className="text-xs text-slate-500 font-medium">Visitors</div>
          </button>
        </div>
      </section>

      {/* Card 1: 11 rows in exact order */}
      <section className="bg-white rounded-3xl border border-slate-100 shadow-xs divide-y divide-slate-100/80 overflow-hidden">
        {/* 1. Wallet */}
        <button
          type="button"
          onClick={() => openSubPage('wallet')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Wallet</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 2. Earn Cash */}
        <button
          type="button"
          onClick={() => openSubPage('earn-cash')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
              <Banknote className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Earn Cash</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 3. Invite Friends - with Earn Coins badge */}
        <button
          type="button"
          onClick={() => openSubPage('invite-friends')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Invite Friends</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 text-[11px] font-bold">
              🎁 Earn Coins
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 4. SVIP - Join Now */}
        <button
          type="button"
          onClick={() => openSubPage('svip')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">SVIP</span>
          </div>
          <div className="flex items-center gap-1.5">
            {user.svipLevel > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-extrabold shadow-xs whitespace-nowrap">
                SVIP {user.svipLevel}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold whitespace-nowrap">
                Join Now
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 5. Greedy Baby - Play Now */}
        <button
          type="button"
          onClick={() => openSubPage('gold-mine')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <Pickaxe className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Greedy Baby</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold">
              Play Now
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 5b. Triple Seven Classic Slot - Play Now */}
        <button
          type="button"
          onClick={() => openSubPage('triple-seven')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700 font-black text-xs shrink-0 border border-emerald-200">
              777
            </div>
            <span className="text-sm font-semibold text-slate-800">Triple Seven Slot</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-semibold">
              Play Now
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 6. Medal */}
        <button
          type="button"
          onClick={() => openSubPage('medal')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Medal</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 7. Level - Individual user level, e.g. Lv.64 */}
        <button
          type="button"
          onClick={() => openSubPage('level')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Level</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200/80 text-xs font-bold font-mono">
              Lv.{user.level || 1}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 8. CP/Friend */}
        <button
          type="button"
          onClick={() => openSubPage('cp-friend')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">CP/Friend</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 9. Family - STRICTLY NO FAMILY NAME OR BANNER */}
        <button
          type="button"
          onClick={() => openSubPage('family')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Family</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 10. Store */}
        <button
          type="button"
          onClick={() => openSubPage('store')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Store</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 11. My Items */}
        <button
          type="button"
          onClick={() => openSubPage('my-items')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
              <Backpack className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">My Items</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </section>

      {/* Card 2: 3 rows (Language, Feedback, Settings) */}
      <section className="bg-white rounded-3xl border border-slate-100 shadow-xs divide-y divide-slate-100/80 overflow-hidden">
        {/* 12. Language */}
        <button
          type="button"
          onClick={() => openSubPage('language')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Language</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 font-medium">English</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>

        {/* 13. Feedback */}
        <button
          type="button"
          onClick={() => openSubPage('help-feedback')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Feedback</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 14. Settings */}
        <button
          type="button"
          onClick={() => openSubPage('settings')}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800">Settings</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </section>

      {/* Coin Seller Panel Entry (Visible ONLY to Official Resellers or Owner) */}
      {(user.isOfficialReseller || isVerifiedOwner) && (
        <section>
          <button
            type="button"
            onClick={() => openSubPage('coin-seller')}
            className="w-full rounded-3xl bg-gradient-to-r from-teal-950 via-teal-900 to-emerald-950 text-white p-4 border border-emerald-400/50 shadow-md flex items-center justify-between gap-3 text-left transition-all hover:brightness-110"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 shadow-sm font-black text-sm">
                🪙
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm flex items-center gap-2">
                  <span>Coin Seller Panel</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-extrabold border border-emerald-400/40">
                    OFFICIAL RESELLER
                  </span>
                </div>
                <div className="text-xs text-teal-200/90 mt-0.5 truncate">
                  Transfer coins to buyers, check rates and view sales history
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-300 shrink-0" />
          </button>
        </section>
      )}

      {/* Card 3: Owner Admin Panel Entry (STRICTLY visible ONLY to verified Owner ID) */}
      {isVerifiedOwner && (
        <section>
          <button
            type="button"
            onClick={() => openSubPage('owner-panel')}
            className="w-full rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-4 border border-amber-400/50 shadow-md flex items-center justify-between gap-3 text-left transition-all hover:brightness-110"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm flex items-center gap-2">
                  <span>Owner Admin Panel</span>
                  <RoleBadges isOwner dark compact />
                </div>
                <div className="text-xs text-amber-200/90 mt-0.5 truncate">
                  Manage users, Official badges, rooms, coins &amp; reports
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-amber-300 shrink-0" />
          </button>
        </section>
      )}

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Nickname</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Enter your Mehfil Life name"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Bio</label>
              <textarea
                rows={3}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Write a short bio..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors"
            >
              Save Profile
            </button>
          </form>
        </div>
      )}

      {/* Followers / Following / Friends / Visitors Modal */}
      {socialListModal && (() => {
        const followingUids = new Set(cloudFollowing.map((f) => f.uid));
        const followerUids = new Set(cloudFollowers.map((f) => f.uid));
        const activeFollowing = firebaseUser ? cloudFollowing.filter((f) => Boolean(f.uid)) : [];
        const activeFollowers = firebaseUser ? cloudFollowers.filter((f) => Boolean(f.uid)) : [];
        const activeFriends = firebaseUser ? cloudFriends.filter((f) => Boolean(f.uid)) : [];

        const listToRender =
          socialListModal === 'Following'
            ? activeFollowing
            : socialListModal === 'Followers'
              ? activeFollowers
              : socialListModal === 'Friends'
                ? activeFriends
                : [];

        const modalTabs: Array<'Followers' | 'Following' | 'Friends' | 'Visitors'> = [
          'Followers',
          'Following',
          'Friends',
          'Visitors',
        ];
        const tabCounts: Record<typeof modalTabs[number], number> = {
          Followers: followersCount,
          Following: followingCount,
          Friends: activeFriends.length,
          Visitors: visitorsCount,
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setSocialListModal(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-xl border border-slate-200 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  {socialListModal} ({tabCounts[socialListModal]})
                </h2>
                <button
                  type="button"
                  onClick={() => setSocialListModal(null)}
                  className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl">
                {modalTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSocialListModal(tab)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                      socialListModal === tab
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {listToRender.length > 0 ? (
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-left">
                  {listToRender.map((person, idx) => {
                    const isFollowingThis = Boolean(person.uid && followingUids.has(person.uid));
                    const isMutual = Boolean(
                      person.uid && followingUids.has(person.uid) && followerUids.has(person.uid)
                    );
                    const personProfile = managedUsers.find(
                      (u) =>
                        (person.uid && u.uid === person.uid) ||
                        (person.userId && u.userId === person.userId) ||
                        u.name === person.name
                    );
                    const resolvedName = personProfile?.name || person.name;
                    const resolvedUserId = person.userId || personProfile?.userId || '';
                    const resolvedAvatar = person.avatarUrl || personProfile?.avatarUrl;
                    const hostRoom = rooms.find(
                      (r) =>
                        (resolvedUserId && r.roomId === resolvedUserId) ||
                        (person.uid && r.hostUid === person.uid) ||
                        r.hostName === resolvedName
                    );
                    const personSvipLevel = personProfile?.svipLevel || 0;
                    return (
                      <div key={`${person.uid || resolvedName}-${idx}`} className="py-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSocialListModal(null);
                            openUserProfile({
                              uid: person.uid || personProfile?.uid,
                              userId: resolvedUserId || undefined,
                              name: resolvedName,
                              avatarUrl: resolvedAvatar,
                              frameId: personProfile?.equippedFrame,
                              vehicleId: personProfile?.equippedVehicle,
                              level: personProfile?.level,
                              gender: personProfile?.gender,
                              vipLevel: personProfile?.vipLevel,
                              svipLevel: personProfile?.svipLevel,
                              isOwner: personProfile?.isOwner,
                              isOfficial: personProfile?.isOfficial,
                              isOfficialHost: personProfile?.isOfficialHost,
                              isOfficialReseller: personProfile?.isOfficialReseller,
                              bio: personProfile?.bio,
                              country: personProfile?.country,
                              countryFlag: personProfile?.countryFlag,
                              isOnline: personProfile?.isOnline,
                              lastSeenAt: personProfile?.lastSeenAt,
                            });
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-100 overflow-hidden flex items-center justify-center shrink-0 text-xs font-bold text-teal-700">
                            {resolvedAvatar ? (
                              <img
                                src={resolvedAvatar}
                                alt={resolvedName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              resolvedName.slice(0, 1).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                              <span className={`truncate ${getGoldenNameClass(personSvipLevel, 'light')}`}>
                                {resolvedName}
                              </span>
                              {isMutual && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold shrink-0">
                                  Friend
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 truncate">
                              {resolvedUserId ? `ID: ${resolvedUserId}` : 'ID: —'}
                              {hostRoom ? ' · Live' : ''}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          {person.uid && (
                            <button
                              type="button"
                              onClick={async () => {
                                setSocialListModal(null);
                                await openDirectConversation(person.uid, resolvedName, resolvedAvatar);
                                setActiveTab('message');
                              }}
                              className="px-2 py-1 rounded-lg bg-teal-600 text-white text-[10px] font-bold"
                            >
                              Chat
                            </button>
                          )}
                          {hostRoom && (
                            <button
                              type="button"
                              onClick={() => {
                                setSocialListModal(null);
                                joinRoom(hostRoom.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold"
                            >
                              Join
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void toggleFollowUser(resolvedName, {
                                uid: person.uid || undefined,
                                userId: resolvedUserId || undefined,
                                avatarUrl: resolvedAvatar,
                              })
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                              isFollowingThis
                                ? 'bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600'
                                : 'bg-amber-500 hover:bg-amber-600 text-white'
                            }`}
                          >
                            {isFollowingThis ? 'Unfollow' : 'Follow Back'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 space-y-2 text-center">
                  <Users className="w-9 h-9 text-slate-300 mx-auto" />
                  <div className="text-sm font-semibold text-slate-700">
                    No {socialListModal.toLowerCase()} yet
                  </div>
                  <p className="text-xs text-slate-500">
                    {socialListModal === 'Friends'
                      ? 'When you and another user follow each other, you appear here automatically.'
                      : 'Join live voice rooms and interact with hosts to grow your social circle.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Direct DP Edit Popup */}
      <DpEditModal open={showDpModal} onClose={() => setShowDpModal(false)} />
    </div>
  );
};

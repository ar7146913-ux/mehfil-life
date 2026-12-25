import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DAILY_REWARDS, INITIAL_MESSAGES, LIVE_ROOMS, SVIP_TIERS } from '../data/mehfilData';
import { getLevelPerks, getLevelProgress } from '../data/levelSystemData';
import {
  detectDeviceCountry,
  detectDeviceLanguage,
  formatLocalDate,
  formatLocalTime,
} from '../data/worldCountriesData';
import {
  ADMIN_EMAIL,
  OWNER_USER_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  handleFirestoreSnapshotError,
  isTransientOfflineError,
  isVerifiedOwnerIdentity,
} from '../firebase';
import {
  AdminSellerTopupRecord,
  AdminSVIPMap,
  AdminSVIPTierConfig,
  Agency,
  AppNotification,
  CashEarningRecord,
  CoinSellerTransaction,
  CoinTransaction,
  DiamondExchangeRecord,
  DiamondRateConfig,
  DirectChatMessage,
  DirectConversationSummary,
  FamilySummary,
  FollowRecord,
  FriendSlotRecord,
  GamePlayResult,
  GameWinLossEntry,
  GameWinnerEntry,
  GiftRecord,
  HostVerificationRequest,
  InvitedFriendRecord,
  LiveRoom,
  LuxuryCatalogItem,
  LuxuryCategory,
  OfflineCoinLogRecord,
  MainTab,
  ManagedUser,
  MessageThread,
  SellerSystemConfig,
  SellerTagRecord,
  PaymentOrderRecord,
  ProfileInspectTarget,
  RechargeRecord,
  ReportRecord,
  RocketBroadcast,
  RoomGiftTargetRequest,
  StoreItem,
  SubPage,
  TopGifterEntry,
  UserState,
} from '../types/app';
import { LUXURY_FRAMES, setDynamicFramesCatalog } from '../data/luxuryCatalogData';
import { ROOM_GIFTS, ROOM_ROCKETS, ROOM_THEMES, RoomGift, RoomTheme } from '../data/roomGiftsData';
import { normalizeCloudinaryFrameUrl, normalizeCloudinaryUrl } from '../utils/cloudinaryUrl';

export const HOST_REWARD_SECONDS = 3 * 60 * 60; // 3 hours = 10,800 seconds
export const USD_TO_PKR = 280; // $1.00 = Rs. 280
export const INVITE_BONUS_PKR = 10; // 1 Invite = 10 Rupees
export const INVITE_COMMISSION_DAYS = 15; // 15 days only
export const INVITE_COMMISSION_MS = INVITE_COMMISSION_DAYS * 24 * 60 * 60 * 1000;
export const INVITE_COMMISSION_RATE = 0.1; // 10% commission

const STORAGE_KEY = 'mehfil_life_user_state_v2';
const ADMIN_STORAGE_KEY = 'mehfil_life_admin_state_v1';
const LOCAL_ORDERS_STORAGE_KEY = 'mehfil_life_local_orders_v1';
const NEXT_UID_STORAGE_KEY = 'mehfil_life_next_uid_v1';
const REF_CAPTURE_KEY = 'mehfil_pending_ref_v1';
const SVIP_ADMIN_STORAGE_KEY = 'mehfil_svip_admin_config_v1';
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export const DEFAULT_ADMIN_SVIP_CONFIG: AdminSVIPMap = {
  1: {
    frameId: 'frame-golden-crown',
    frameName: 'SVIP 1 Silver Wolf Frame',
    vehicleId: 'lux-car-sport',
    vehicleName: 'SVIP 1 Wolf GT Coupe',
    giftId: 'gift-rose-gold',
    giftName: 'SVIP 1 Royal Rose',
    giftIcon: '🌹',
    giftPriceCoins: 10000,
    coinsRewardNum: 300000,
    title: 'SVIP 1 Silver Wolf',
    medalName: 'SVIP 1 Wolf Crest Medal',
    requiredPoints: 10000000,
  },
  2: {
    frameId: 'frame-silver-diamond',
    frameName: 'SVIP 2 Falcon Wing Frame',
    vehicleId: 'lux-car-convertible',
    vehicleName: 'SVIP 2 Falcon Roadster',
    giftId: 'gift-falcon-crown',
    giftName: 'SVIP 2 Falcon Crown',
    giftIcon: '👑',
    giftPriceCoins: 30000,
    coinsRewardNum: 1080000,
    title: 'SVIP 2 Sky Falcon',
    medalName: 'SVIP 2 Falcon Swift Medal',
    requiredPoints: 30000000,
  },
  3: {
    frameId: 'frame-ocean-pearl',
    frameName: 'SVIP 3 Leopard Crown Frame',
    vehicleId: 'lux-car-supercar',
    vehicleName: 'SVIP 3 Leopard Hypercar',
    giftId: 'gift-leopard-statue',
    giftName: 'SVIP 3 Golden Leopard',
    giftIcon: '🐆',
    giftPriceCoins: 80000,
    coinsRewardNum: 4200000,
    title: 'SVIP 3 Shadow Leopard',
    medalName: 'SVIP 3 Leopard Crest Medal',
    requiredPoints: 100000000,
  },
  4: {
    frameId: 'frame-purple-galaxy',
    frameName: 'SVIP 4 Royal Mammoth Frame',
    vehicleId: 'lux-car-phantom',
    vehicleName: 'SVIP 4 Armored Royal Chariot',
    giftId: 'gift-mammoth-tusk',
    giftName: 'SVIP 4 Royal Ivory',
    giftIcon: '🐘',
    giftPriceCoins: 200000,
    coinsRewardNum: 12000000,
    title: 'SVIP 4 Royal Mammoth',
    medalName: 'SVIP 4 Mammoth Guardian Medal',
    requiredPoints: 250000000,
  },
  5: {
    frameId: 'frame-blue-ice',
    frameName: 'SVIP 5 Crystal Bear Frame',
    vehicleId: 'lux-car-hyper',
    vehicleName: 'SVIP 5 Glacier Hyper Cruiser',
    giftId: 'gift-ice-palace',
    giftName: 'SVIP 5 Crystal Bear',
    giftIcon: '🐻‍❄️',
    giftPriceCoins: 500000,
    coinsRewardNum: 27000000,
    title: 'SVIP 5 Glacier Bear',
    medalName: 'SVIP 5 Glacier Bear Medal',
    requiredPoints: 500000000,
  },
  6: {
    frameId: 'frame-red-fire',
    frameName: 'SVIP 6 Sunburst Tiger Frame',
    vehicleId: 'lux-car-royale',
    vehicleName: 'SVIP 6 Tiger GT Supercar',
    giftId: 'gift-sunfire-tiger',
    giftName: 'SVIP 6 Sunfire Roar',
    giftIcon: '🐯',
    giftPriceCoins: 1000000,
    coinsRewardNum: 60000000,
    title: 'SVIP 6 Sunfire Tiger',
    medalName: 'SVIP 6 Sunfire Tiger Medal',
    requiredPoints: 1000000000,
  },
  7: {
    frameId: 'frame-royal-lion',
    frameName: 'SVIP 7 Royal Lion Mane Frame',
    vehicleId: 'lux-car-lion',
    vehicleName: 'SVIP 7 Supreme Lion Chariot',
    giftId: 'gift-lion-throne',
    giftName: 'SVIP 7 Golden Scepter',
    giftIcon: '🦁',
    giftPriceCoins: 2500000,
    coinsRewardNum: 102000000,
    title: 'SVIP 7 Imperial Lion',
    medalName: 'SVIP 7 Imperial Lion Medal',
    requiredPoints: 1800000000,
  },
};

function readLocalAdminSvipConfig(): AdminSVIPMap {
  try {
    const raw = localStorage.getItem(SVIP_ADMIN_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_SVIP_CONFIG;
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null
      ? { ...DEFAULT_ADMIN_SVIP_CONFIG, ...parsed }
      : DEFAULT_ADMIN_SVIP_CONFIG;
  } catch {
    return DEFAULT_ADMIN_SVIP_CONFIG;
  }
}

function readLocalOrders(): PaymentOrderRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(list: PaymentOrderRecord[]) {
  try {
    const localOnly = list.filter((o) => o.uid === 'local');
    localStorage.setItem(LOCAL_ORDERS_STORAGE_KEY, JSON.stringify(localOnly.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

export function allocateNextMehfilId(excludeIds?: Iterable<string>): string {
  const blocked = new Set<string>([OWNER_USER_ID]);
  if (excludeIds) {
    for (const id of excludeIds) {
      const clean = String(id || '').trim();
      if (clean && /^\d{6,10}$/.test(clean)) {
        blocked.add(clean);
      }
    }
  }
  let candidateNum = 1000002;
  while (blocked.has(String(candidateNum))) {
    candidateNum += 1;
  }
  const candidate = String(candidateNum);
  try {
    localStorage.setItem(NEXT_UID_STORAGE_KEY, candidate);
  } catch {
    // ignore storage errors
  }
  return candidate;
}

export function formatPkrLive(coins: number): string {
  if (!Number.isFinite(coins) || coins <= 0) return '0.00 PKR';
  const val = coins * 0.000466;
  if (val < 0.01) {
    return `${val.toFixed(4)} PKR`;
  }
  return `${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PKR`;
}

function safeStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function safeUtf8Str(val: unknown, maxBytes: number): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  const encoder = new TextEncoder();
  let out = '';
  let used = 0;
  for (const ch of trimmed) {
    const len = encoder.encode(ch).length;
    if (used + len > maxBytes) break;
    out += ch;
    used += len;
  }
  return out;
}

function sanitizeImageUrl(url: unknown): string {
  const s = safeStr(url, 512);
  if (!s) return '';
  if (s.startsWith('/uploads/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return '';
}

function sanitizeRoomSeats(seats: Array<{
  index: number;
  occupiedBy?: string;
  avatar?: string;
  gender?: 'Male' | 'Female' | '';
  isSpeaking?: boolean;
  isMuted?: boolean;
  locked?: boolean;
}>) {
  return (seats || []).map((seat) => {
    const clean: Record<string, unknown> = { index: Number(seat.index || 1) };
    if (seat.occupiedBy) clean.occupiedBy = safeStr(seat.occupiedBy, 48);
    const cleanAvatar = sanitizeImageUrl(seat.avatar);
    if (cleanAvatar) clean.avatar = cleanAvatar;
    if (seat.gender === 'Male' || seat.gender === 'Female') clean.gender = seat.gender;
    if (typeof seat.isSpeaking === 'boolean') clean.isSpeaking = seat.isSpeaking;
    if (typeof seat.isMuted === 'boolean') clean.isMuted = seat.isMuted;
    if (typeof seat.locked === 'boolean') clean.locked = seat.locked;
    return clean;
  });
}

function stripUndefinedFields(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (k === 'seats' && Array.isArray(v)) {
      out[k] = sanitizeRoomSeats(v as Parameters<typeof sanitizeRoomSeats>[0]);
    } else if (Array.isArray(v)) {
      out[k] = v.filter((item) => item !== undefined);
    } else if (v && typeof v === 'object' && v.constructor === Object) {
      out[k] = stripUndefinedFields(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

interface AdminStoreState {
  managedUsers: ManagedUser[];
  coinHistory: CoinTransaction[];
  recharges: RechargeRecord[];
  giftsLog: GiftRecord[];
  reports: ReportRecord[];
  rooms: LiveRoom[];
  topGifterBoard: TopGifterEntry[];
  coinRatePkr: number;
  coinRateCoins: number;
  sellerTransactions: CoinSellerTransaction[];
  ownerBankDetails: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    branchCode: string;
  };
  ownerPayoutHistory: Array<{
    id: string;
    method: string;
    account: string;
    pkrAmount: number;
    status: 'Pending' | 'Paid';
    date: string;
  }>;
  hostVerificationRequests: HostVerificationRequest[];
  agencies: Agency[];
  hostTimerEnabled: boolean;
}

const createFreshAdminState = (): AdminStoreState => ({
  managedUsers: [],
  coinHistory: [],
  recharges: [],
  giftsLog: [],
  reports: [],
  rooms: LIVE_ROOMS,
  topGifterBoard: [],
  coinRatePkr: 280,
  coinRateCoins: 600000,
  sellerTransactions: [],
  ownerBankDetails: {
    bankName: 'HBL / Meezan Bank',
    accountTitle: 'Mehfil Life Official',
    accountNumber: '',
    branchCode: '',
  },
  ownerPayoutHistory: [],
  hostVerificationRequests: [],
  agencies: [],
  hostTimerEnabled: false,
});

export const createFreshUserState = (): UserState => {
  const detectedCountry = detectDeviceCountry();
  const detectedLanguage = detectDeviceLanguage();
  return {
    nickname: '',
    userId: '',
    bio: '',
    followers: 0,
    following: 0,
    visitors: 0,
    coins: 0,
    diamonds: 0,
    level: 0,
    exp: 0,
    nextLevelExp: 5000,
    svipLevel: 0,
    svipPoints: 0,
    svipMonthExpiry: undefined,
    svipCurrentMonthSpend: 0,
    isMysteryUser: false,
    obtainedMedals: 0,
    dailyCheckInDay: 0,
    signedToday: false,
    lastDailyClaimDate: '',
    familyLevel: 0,
    familyId: 0,
    familyMembers: 0,
    familyDailySignedIn: false,
    familyBonus: 0,
    familyEmblem: '🏰',
    cpPartner: null,
    friendsList: [],
    friendsCount: 0,
    friendsDays: 0,
    friendsProgress: 0,
    followedRoomIds: [],
    followedUserNames: [],
    recentRoomIds: [],
    language: detectedLanguage,
    phone: '0',
    googleBound: false,
    facebookBound: false,
    cacheMb: 0,
    activeCustomId: null,
    profileBackground: 'empty',
    equippedFrame: null,
    equippedVehicle: null,
    equippedEntry: null,
    ownedItemIds: [],
    blockedUsers: [],
    svipSettings: {
      hideVisitorRecords: false,
      avoidDisturbing: false,
      hideOnlineStatus: false,
      viewVisitorRecords: false,
      profileBackground: false,
      customizedTheme: false,
      specialId: false,
      dynamicAvatarGif: false,
      accountBanned: false,
      isMysteryUser: false,
      hideVisitRecords: false,
      cantBeKicked: false,
      antiMicRemoval: false,
      invisibleInGames: false,
      specialColorfulName: false,
      goldenName: false,
      micSkin: false,
    },
    privacySettings: {
      avoidDisturbing: false,
    },
    feedbackHistory: [],
    earnedCashPkr: 0,
    earnedCashUsd: 0,
    hostRoomSeconds: 0,
    hostCompletedCycles: 0,
    invitedFriendsCount: 0,
    invitedFriends: [],
    cashHistory: [],
    isOwner: false,
    isOfficial: false,
    isOfficialHost: false,
    isOfficialReseller: false,
    vipLevel: 0,
    hasM2: false,
    isBanned: false,
    isMutedByOwner: false,
    isAuthenticated: false,
    profileCompleted: false,
    firebaseUid: undefined,
    authMethod: undefined,
    email: '',
    country: detectedCountry.name,
    countryCode: detectedCountry.dialCode,
    countryFlag: detectedCountry.flag,
    gender: '',
    avatarUrl: '',
    hasReceivedWelcomeGift: false,
    hostVerification: {
      status: 'none',
    },
    agencyRole: 'none',
    agencyEarningsPkr: 0,
    fullScreenGiftAnimation: true,
    gameWinLossHistory: [],
  };
};

export interface RoomSeatSlotRecord {
  slotId: string;
  occupiedByUid: string;
  occupiedBy: string;
  avatar?: string;
  gender?: 'Male' | 'Female' | '';
  isMuted: boolean;
  isSpeaking: boolean;
  locked: boolean;
}

interface AppContextType {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  signInWithGoogle: () => Promise<boolean>;
  getAuthToken: () => Promise<string | null>;
  user: UserState;
  activeTab: MainTab;
  subPage: SubPage;
  setActiveTab: (tab: MainTab) => void;
  openSubPage: (page: SubPage) => void;
  goBack: () => void;
  showDailyReward: boolean;
  setShowDailyReward: (v: boolean) => void;
  claimDailyReward: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  activeRoom: LiveRoom | null;
  joinRoom: (roomId: string) => void;
  lookupUserOrRoomById: (rawId: string) => Promise<{ user?: ManagedUser; room?: LiveRoom }>;
  searchUsersInCloud: (rawQuery: string) => Promise<ManagedUser[]>;
  profileStack: ProfileInspectTarget[];
  openUserProfile: (target: ProfileInspectTarget) => void;
  backUserProfile: () => void;
  closeUserProfile: () => void;
  resolveCloudUserProfile: (target: { uid?: string; userId?: string; name?: string }) => Promise<ManagedUser | null>;
  roomGiftRequest: RoomGiftTargetRequest | null;
  requestRoomGiftForUser: (recipientName: string, recipientUid?: string) => void;
  clearRoomGiftRequest: () => void;
  registerRoomSeatActions: (
    handlers: {
      leaveSeat: (seatLeaveType: 'host' | number) => void;
      removeSeat: (seatRemoveType: 'host' | number, targetName: string) => void;
    } | null
  ) => void;
  triggerRoomSeatLeave: (seatLeaveType: 'host' | number) => void;
  triggerRoomSeatRemove: (seatRemoveType: 'host' | number, targetName: string) => void;
  recordDirectProfileGift: (
    recipient: { uid?: string; userId?: string; name: string },
    giftName: string,
    coins: number,
    quantity: number
  ) => void;
  openMyOwnRoom: () => void;
  leaveRoom: () => void;
  persistRoomState: (roomId: string, patch: Record<string, unknown>) => Promise<void>;
  persistRoomMessage: (roomId: string, text: string, tag?: string) => Promise<void>;
  subscribeRoomMessages: (
    roomId: string,
    onMsgs: (msgs: Array<{
      id: string;
      sender: string;
      senderId?: string;
      senderAvatar?: string;
      level: number;
      text: string;
      tag?: string;
    }>) => void
  ) => () => void;
  subscribeRoomSeatSlots: (
    roomId: string,
    onSlots: (slots: RoomSeatSlotRecord[]) => void
  ) => () => void;
  syncRoomSeatSlot: (
    roomId: string,
    slotId: string,
    payload: {
      occupiedByUid?: string;
      occupiedBy?: string;
      avatar?: string;
      gender?: 'Male' | 'Female' | '';
      isMuted?: boolean;
      isSpeaking?: boolean;
      locked?: boolean;
    } | null
  ) => Promise<boolean>;
  sendRoomWsEvent: (event: Record<string, unknown>) => void;
  subscribeRoomWs: (handler: (event: Record<string, unknown>) => void) => () => void;
  toggleFollowRoom: (roomId: string) => void;
  toggleFollowUser: (
    hostName: string,
    targetMeta?: { uid?: string; userId?: string; avatarUrl?: string }
  ) => Promise<boolean>;
  cloudFollowing: FollowRecord[];
  cloudFollowers: FollowRecord[];
  cloudFriends: FollowRecord[];
  subscribeUserFollowGraph: (
    targetUid: string,
    onUpdate: (graph: { followers: FollowRecord[]; following: FollowRecord[] }) => void
  ) => () => void;
  rooms: LiveRoom[];
  createRoom: (title: string, category?: LiveRoom['category'], roomAvatar?: string) => void;
  updateRoomDetails: (roomId: string, patch: { title?: string; roomAvatar?: string }) => void;
  messages: MessageThread[];
  markThreadRead: (threadId: string) => void;
  sendMessageToThread: (threadId: string, text: string, imageUrl?: string) => void;
  openSellerChat: (sellerName: string) => void;
  // Real 1-to-1 Cloud Chat & Push Notifications
  directConversations: DirectConversationSummary[];
  activeDirectConvId: string | null;
  setActiveDirectConvId: (convId: string | null) => void;
  openDirectConversation: (
    targetUid: string,
    targetName: string,
    targetAvatar?: string,
    targetMeta?: {
      mehfilId?: string;
      isOfficial?: boolean;
      isOfficialReseller?: boolean;
      isOnline?: boolean;
      lastSeenAt?: number;
    }
  ) => Promise<string | null>;
  sendDirectMessage: (convId: string, recipientUid: string, text: string, imageUrl?: string) => Promise<boolean>;
  subscribeDirectMessages: (convId: string, onMessages: (msgs: DirectChatMessage[]) => void) => () => void;
  notifications: AppNotification[];
  unreadNotifCount: number;
  markNotificationRead: (notifId: string) => Promise<void>;
  requestPushPermission: () => Promise<NotificationPermission | 'unsupported'>;
  pushNotificationToUser: (recipientUid: string, type: AppNotification['type'], title: string, body: string) => Promise<void>;
  // Profile & Economy
  updateProfile: (nickname: string, bio?: string) => void;
  updateWhatsappNumber: (number: string) => void;
  rechargeCoins: (amount: number, source: string) => void;
  submitRechargeOrder: (payload: {
    coins: number;
    pkrAmount: number;
    method: string;
    accountOrTxId: string;
    proofUrl?: string;
  }) => Promise<{ ok: boolean; mode: 'stripe-redirect' | 'pending-order' | 'error'; orderId?: string }>;
  approveOrRejectOrder: (orderId: string, decision: 'approved' | 'rejected', adminNote?: string) => Promise<boolean>;
  orders: PaymentOrderRecord[];
  buyCoinsWithMethod: (coins: number, pkrAmount: number, method: string) => void;
  sellCoinsToApp: (coins: number, method: string, accountInfo: string) => boolean;
  resellerSellCoins: (
    targetUserId: string,
    coins: number,
    paymentMethod?: 'Bank Transfer' | 'Cash / Offline',
    notes?: string
  ) => boolean;
  resellerSellCoinsByPkr: (
    targetUserId: string,
    pkrAmount: number,
    paymentMethod?: 'Bank Transfer' | 'Cash / Offline',
    notes?: string
  ) => boolean;
  spendCoins: (amount: number) => boolean;
  sendGiftTransaction: (payload: {
    giftName: string;
    quantity: number;
    roomId?: string;
    roomName: string;
    isRocket?: boolean;
    targets: Array<{ uid?: string; mehfilId?: string; name: string; perTargetCoins: number }>;
    txId?: string;
  }) => Promise<{ ok: boolean; coins?: number; error?: string; errorCode?: string }>;
  exchangeDiamonds: (diamondsAmount: number, txId?: string) => Promise<boolean>;
  diamondRateConfig: DiamondRateConfig;
  diamondExchangeHistory: DiamondExchangeRecord[];
  fetchDiamondRate: () => Promise<DiamondRateConfig>;
  fetchDiamondExchangeHistory: () => Promise<DiamondExchangeRecord[]>;
  bindPhone: (phone: string) => void;
  toggleGoogleBind: () => void;
  toggleFacebookBind: () => void;
  cleanCache: () => void;
  setLanguage: (lang: string) => void;
  togglePrivacyAvoidDisturbing: () => void;
  toggleSvipSetting: (key: keyof UserState['svipSettings']) => void;
  toggleMysteryUser: () => void;
  claimSvipDailyTreasure: (level: number) => void;
  recordSvipProgress: (coinsRecharged: number) => void;
  simulateSvipDowngrade: () => void;
  adminSvipConfig: AdminSVIPMap;
  saveAdminSvipTierConfig: (level: number, tierData: Partial<AdminSVIPTierConfig>) => Promise<void>;
  submitFeedback: (category: string, text: string) => void;
  useCustomId: (pattern: string) => void;
  setProfileBackground: (bgId: string) => void;
  buyStoreItem: (item: StoreItem) => Promise<boolean>;
  equipItem: (itemId: string, type: 'frame' | 'vehicle' | 'entry') => void;
  updateDp: (avatarUrl: string) => void;
  removeDp: () => void;
  applyQuickDpFrame: (frameId: string | null) => void;
  activeEntryPreview: LuxuryCatalogItem | null;
  playEntryPreview: (entry: LuxuryCatalogItem) => void;
  clearEntryPreview: () => void;
  families: FamilySummary[];
  claimFamilyDailySignIn: () => void;
  createFamily: (familyName: string, familyLogo: string) => void;
  joinFamily: (familyId: string) => void;
  leaveFamily: () => void;
  sendCpInvite: (targetId: string) => void;
  sendFriendInvite: (targetId: string) => void;
  acceptCpOrFriendRequest: (notifId: string, kind: 'cp' | 'friend', senderUid: string, senderName: string) => Promise<void>;
  unbindCp: () => void;
  removeFriendSlot: (userId: string) => void;
  logoutReset: () => void;

  // Owner & Official System
  managedUsers: ManagedUser[];
  coinHistory: CoinTransaction[];
  recharges: RechargeRecord[];
  giftsLog: GiftRecord[];
  reports: ReportRecord[];
  registerManagedUser: (userId: string, name: string) => void;
  ownerToggleOfficial: (targetId: string) => void;
  ownerToggleOfficialHost: (targetId: string) => void;
  ownerToggleOfficialReseller: (targetId: string) => void;
  ownerGiveAssets: (
    targetId: string,
    payload: {
      coins?: number;
      diamonds?: number;
      vipLevel?: number;
      svipLevel?: number;
      hasM2?: boolean;
      itemId?: string;
    }
  ) => void;
  ownerGiveSellerCoinsByPkr: (
    sellerId: string,
    pkrAmount: number,
    note?: string
  ) => Promise<boolean>;
  offlineCoinLogs: OfflineCoinLogRecord[];
  ownerAddOfflineCoins: (
    targetUser: {
      uid?: string;
      userId: string;
      name: string;
      avatarUrl?: string;
    },
    pkrAmount: number
  ) => Promise<{ ok: boolean; coinsAdded: number }>;
  adminSellerTopups: AdminSellerTopupRecord[];
  sellerConfig: SellerSystemConfig;
  ownerUpdateSellerConfig: (payload: {
    bonusPercent: number;
    minSellerPkr: number;
  }) => Promise<boolean>;
  ownerSaveSellerRecord: (
    sellerKey: string,
    record: {
      depositPkr: number;
      validityMode: '30d' | 'permanent';
      note?: string;
    }
  ) => Promise<boolean>;
  roomGifts: RoomGift[];
  customGifts: RoomGift[];
  ownerCreateGift: (payload: {
    name: string;
    price: number;
    category: RoomGift['category'];
    icon: string;
    subtitle?: string;
    durationMs?: number;
    cloudinaryUrl?: string;
    animationFile?: File | null;
    animationDataUrl?: string;
    thumbnailDataUrl?: string;
  }) => Promise<boolean>;
  ownerDeleteGift: (giftId: string) => Promise<boolean>;
  ownerToggleGift: (giftId: string, nextEnabled: boolean) => Promise<boolean>;
  customFrames: Array<LuxuryCatalogItem & { isEnabled?: boolean; createdAt?: number }>;
  allFrames: LuxuryCatalogItem[];
  ownerCreateFrame: (payload: {
    name: string;
    priceCoins: number;
    durationDays: number;
    category: LuxuryCategory;
    description?: string;
    cloudinaryUrl: string;
    scalePct?: number;
  }) => Promise<boolean>;
  ownerDeleteFrame: (frameId: string) => Promise<boolean>;
  ownerToggleFrame: (frameId: string, nextEnabled: boolean) => Promise<boolean>;
  customThemes: RoomTheme[];
  allThemes: RoomTheme[];
  ownerCreateTheme: (payload: {
    name: string;
    urduName?: string;
    priceCoins: number;
    badge?: string;
    description?: string;
    cloudinaryUrl: string;
  }) => Promise<boolean>;
  ownerDeleteTheme: (themeId: string) => Promise<boolean>;
  ownerToggleTheme: (themeId: string, nextEnabled: boolean) => Promise<boolean>;
  toggleFullScreenGiftAnimation: () => void;
  ownerModerateUser: (targetId: string, action: 'ban' | 'unban' | 'kick' | 'mute' | 'unmute') => void;
  ownerCreateOfficialRoom: (title: string, category: LiveRoom['category'], hostName?: string) => void;
  recordRoomGift: (recipientName: string, giftName: string, coins: number, quantity: number, roomName: string, isRocket?: boolean, skipCloudLog?: boolean) => void;
  submitReport: (targetId: string, reason: string) => void;
  resolveReport: (reportId: string) => void;
  ownerBankDetails: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    branchCode: string;
  };
  saveOwnerBankDetails: (details: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    branchCode: string;
  }) => void;
  ownerPayoutHistory: Array<{
    id: string;
    method: string;
    account: string;
    pkrAmount: number;
    status: 'Pending' | 'Paid';
    date: string;
  }>;
  ownerWithdrawToBank: (method: string, targetAccount: string, amountPkr: number) => Promise<boolean>;
  cancelOwnerPayout: (payoutId: string) => void;
  ownerEarnings: {
    totalEarningsPkr: number;
    todayEarningsPkr: number;
    monthEarningsPkr: number;
    pendingPayoutPkr: number;
    paidPayoutPkr: number;
    giftEarningsPkr: number;
    rechargeEarningsPkr: number;
    inviteCommissionDeductionsPkr: number;
  };

  // Room Rocket & Top Gifter Rocket Board
  topGifterBoard: TopGifterEntry[];
  topGifter: TopGifterEntry | null;
  activeRocketBroadcast: RocketBroadcast | null;
  clearRocketBroadcast: () => void;
  previewRocket: (rocketName: string, price: number) => void;

  // Profile Onboarding & Online/Offline Coin Purchasing
  completeOnboardingProfile: (payload: {
    name: string;
    gender: 'Male' | 'Female';
    avatarUrl?: string;
    country?: string;
    countryCode?: string;
    countryFlag?: string;
    language?: string;
    referralCode?: string;
  }) => void;
  buyOnlineCoinPackage: (coins: number, pkrAmount: number, method: 'Visa Card' | 'Golden Card' | 'Google Pay', txId?: string) => void;
  buyFromOfflineSeller: (sellerName: string, coins: number, pkrAmount: number, offlineMethod?: 'Bank Transfer', txId?: string) => void;
  coinRatePkr: number;
  coinRateCoins: number;
  updateCoinRate: (pkr: number, coins: number) => boolean;
  calculateCoinsFromPkr: (pkr: number) => number;
  calculatePkrFromCoins: (coins: number) => number;
  sellerTransactions: CoinSellerTransaction[];
  lookupUserById: (targetUserId: string) => {
    found: boolean;
    uid?: string;
    name: string;
    avatar?: string;
    isOfficial?: boolean;
    isOwner?: boolean;
    isOfficialReseller?: boolean;
  };
  bindInviterCode: (inviterCode: string) => boolean;
  withdrawCash: (
    amountPkr: number,
    method: 'Bank Transfer',
    accountInfo: string
  ) => boolean;
  gameTopWinners: GameWinnerEntry[];
  greedyBabyConfig: {
    enabled: boolean;
    betSeconds: number;
  };
  ownerFetchGreedyBabyConfig: () => Promise<{
    enabled: boolean;
    betSeconds: number;
    nextMode: 'random' | 'fruit' | 'savory' | 'item';
    nextItemId: string;
    updatedAt: number;
  } | null>;
  ownerUpdateGreedyBabyConfig: (payload: {
    enabled: boolean;
    betSeconds: number;
    nextMode: 'random' | 'fruit' | 'savory' | 'item';
    nextItemId: string;
  }) => Promise<boolean>;
  tripleSevenConfig: {
    enabled: boolean;
    minBet: number;
    maxBet: number;
  };
  ownerFetchTripleSevenConfig: () => Promise<{
    enabled: boolean;
    minBet: number;
    maxBet: number;
    winRatePercent: number;
    updatedAt: number;
  } | null>;
  ownerUpdateTripleSevenConfig: (payload: {
    enabled: boolean;
    minBet: number;
    maxBet: number;
    winRatePercent: number;
  }) => Promise<boolean>;
  playServerGame: (
    game: 'greedy-baby' | 'triple-seven' | 'rocket',
    betCoins: number,
    spinsOrOptions?: 1 | 10 | {
      spins?: 1 | 10;
      rocketLevel?: number;
      selectedSeat?: 'A' | 'B' | 'C';
      betsMap?: Record<string, number>;
      txId?: string;
    },
    rocketLevel?: number | string
  ) => Promise<GamePlayResult | null>;
  greedyLoadActiveRound: () => Promise<{
    active: boolean;
    roundId: string | null;
    roundNumber?: number;
    betsMap: Record<string, number>;
    totalStaked: number;
  }>;
  greedyLoadGlobalState: () => Promise<{
    serverNow: number;
    enabled: boolean;
    configuredBetSeconds: number;
    roundNumber: number;
    roundId: string;
    phase: 'betting' | 'spinning' | 'result';
    betSeconds: number;
    roundStartedAt: number;
    betEndAt: number;
    spinEndAt: number;
    resultEndAt: number;
    winner: { id: string; name: string; icon: string; multiplier: number } | null;
    foodTotals: Record<string, number>;
    liveBets: Array<{
      id: string;
      uid: string;
      mehfilId: string;
      nickname: string;
      avatarUrl: string;
      foodId: string;
      amount: number;
      createdAt: number;
    }>;
    recentResults: string[];
    myBetsMap: Record<string, number>;
    myTotalStaked: number;
  } | null>;
  greedyPlaceBet: (payload: {
    roundNumber?: number;
    roundId?: string;
    entries: Array<{ foodId: string; amount: number }>;
    txId?: string;
  }) => Promise<{
    ok: boolean;
    roundNumber?: number;
    roundId?: string;
    betsMap?: Record<string, number>;
    totalStaked?: number;
    coins?: number;
    error?: string;
    errorCode?: string;
    globalState?: Record<string, unknown>;
  }>;
  greedySettleRound: (
    roundNumber?: number
  ) => Promise<(GamePlayResult & { alreadySettled?: boolean; roundNumber?: number }) | null>;
  digGoldMine: (
    spins: 1 | 10,
    gameName?: string
  ) => { ok: boolean; spent: number; won: number; label: string };

  // 7 New Features
  showHostVerificationModal: boolean;
  setShowHostVerificationModal: (v: boolean) => void;
  submitHostVerification: (realName: string, cnicOrId: string, cnicPhotoUrl: string, selfiePhotoUrl: string) => Promise<boolean>;
  hostVerificationRequests: HostVerificationRequest[];
  reviewHostVerification: (requestId: string, decision: 'approved' | 'rejected', notes?: string) => Promise<boolean>;
  showWelcomeGiftModal: boolean;
  setShowWelcomeGiftModal: (v: boolean) => void;
  claimWelcomeGift: () => void;
  agencies: Agency[];
  createAgency: (name: string, code: string) => Promise<boolean>;
  joinAgency: (code: string) => Promise<boolean>;
  leaveAgency: () => Promise<boolean>;
  removeHostFromAgency: (agencyId: string, hostUserId: string) => Promise<boolean>;
  submitUserReport: (targetId: string, targetName: string, reason: string, details?: string, roomTitle?: string) => Promise<boolean>;
  ownerTakeReportAction: (reportId: string, action: 'warn' | 'mute' | 'ban' | 'resolve', note?: string) => Promise<boolean>;
  toggleBlockUser: (targetUserId: string) => void;
  hostTimerEnabled: boolean;
  toggleHostTimerSetting: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  const [user, setUser] = useState<UserState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = { ...createFreshUserState(), ...JSON.parse(saved) };
        const stats = getLevelProgress(parsed.exp || 0);
        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const isSameDay = !parsed.lastDailyClaimDate || parsed.lastDailyClaimDate === todayKey;
        const missedDay = Boolean(
          parsed.lastDailyClaimDate &&
            parsed.lastDailyClaimDate !== todayKey &&
            parsed.lastDailyClaimDate !== yesterdayKey
        );
        return {
          ...parsed,
          // Never trust Owner role or reserved Owner ID from unverified localStorage
          isOwner: false,
          userId: parsed.userId === OWNER_USER_ID ? '' : parsed.userId,
          signedToday: isSameDay ? Boolean(parsed.signedToday) : false,
          dailyCheckInDay: missedDay ? 0 : parsed.dailyCheckInDay,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
          followedUserNames: [],
          followers: 0,
          following: 0,
          fullScreenGiftAnimation: parsed.fullScreenGiftAnimation ?? true,
        };
      }
    } catch {
      // ignore storage errors
    }
    return createFreshUserState();
  });

  const [adminStore, setAdminStore] = useState<AdminStoreState>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (saved) {
        const parsed = { ...createFreshAdminState(), ...JSON.parse(saved) } as AdminStoreState;
        const resetFlag = 'mehfil_owner_withdraw_cancelled_v1';
        if (!localStorage.getItem(resetFlag)) {
          parsed.ownerPayoutHistory = (parsed.ownerPayoutHistory || []).filter(
            (p) => p.status !== 'Pending'
          );
          localStorage.setItem(resetFlag, '1');
        }
        const clearTestEarningsFlag = 'mehfil_owner_test_earnings_cleared_v2';
        if (!localStorage.getItem(clearTestEarningsFlag)) {
          parsed.recharges = [];
          parsed.giftsLog = [];
          parsed.topGifterBoard = [];
          parsed.ownerPayoutHistory = [];
          localStorage.setItem(clearTestEarningsFlag, '1');
          localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(parsed));
        }
        const clearDemoAgencyFlag = 'mehfil_demo_agency_cleared_v1';
        if (!localStorage.getItem(clearDemoAgencyFlag)) {
          parsed.agencies = (parsed.agencies || []).filter(
            (ag) =>
              ag.id !== 'ag-1' &&
              ag.code !== 'STARS-786' &&
              ag.name !== 'Mehfil Stars Guild'
          );
          localStorage.setItem(clearDemoAgencyFlag, '1');
          localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return createFreshAdminState();
  });

  const [adminSvipConfig, setAdminSvipConfig] = useState<AdminSVIPMap>(readLocalAdminSvipConfig);
  const [activeTab, setActiveTabState] = useState<MainTab>('home');
  const [subPage, setSubPage] = useState<SubPage>('none');
  const [showDailyReward, setShowDailyReward] = useState<boolean>(true);
  const [showHostVerificationModal, setShowHostVerificationModal] = useState<boolean>(false);
  const [showWelcomeGiftModal, setShowWelcomeGiftModal] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return !parsed.hasReceivedWelcomeGift;
      }
      return true;
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<LiveRoom | null>(null);
  const [profileStack, setProfileStack] = useState<ProfileInspectTarget[]>([]);
  const [roomGiftRequest, setRoomGiftRequest] = useState<RoomGiftTargetRequest | null>(null);
  const roomSeatActionsRef = useRef<{
    leaveSeat: (seatLeaveType: 'host' | number) => void;
    removeSeat: (seatRemoveType: 'host' | number, targetName: string) => void;
  } | null>(null);
  const [messages, setMessages] = useState<MessageThread[]>(INITIAL_MESSAGES);
  const [activeRocketBroadcast, setActiveRocketBroadcast] = useState<RocketBroadcast | null>(null);
  const [activeEntryPreview, setActiveEntryPreview] = useState<LuxuryCatalogItem | null>(null);

  // Cloud Firestore & Server Live States
  const [orders, setOrders] = useState<PaymentOrderRecord[]>(() => readLocalOrders());
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [directConversations, setDirectConversations] = useState<DirectConversationSummary[]>([]);
  const [activeDirectConvId, setActiveDirectConvId] = useState<string | null>(null);
  const [cloudFollowing, setCloudFollowing] = useState<FollowRecord[]>([]);
  const [cloudFollowers, setCloudFollowers] = useState<FollowRecord[]>([]);
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [customGifts, setCustomGifts] = useState<RoomGift[]>([]);
  const [customFrames, setCustomFrames] = useState<Array<LuxuryCatalogItem & { isEnabled?: boolean; createdAt?: number }>>([]);
  const [customThemes, setCustomThemes] = useState<RoomTheme[]>([]);
  const [gameTopWinners, setGameTopWinners] = useState<GameWinnerEntry[]>([]);
  const [greedyBabyConfig, setGreedyBabyConfig] = useState<{ enabled: boolean; betSeconds: number }>({
    enabled: true,
    betSeconds: 30,
  });
  const [tripleSevenConfig, setTripleSevenConfig] = useState<{
    enabled: boolean;
    minBet: number;
    maxBet: number;
  }>({
    enabled: true,
    minBet: 100,
    maxBet: 100000,
  });
  const [adminSellerTopups, setAdminSellerTopups] = useState<AdminSellerTopupRecord[]>([]);
  const [offlineCoinLogs, setOfflineCoinLogs] = useState<OfflineCoinLogRecord[]>([]);
  const [sellerConfig, setSellerConfig] = useState<SellerSystemConfig>({
    bonusPercent: 5,
    minSellerPkr: 84000,
    starterPkr: 84000,
    proPkr: 84000,
    majorPkr: 84000,
    coinRatePkr: 280,
    coinRateCoins: 600000,
    sellerRecords: {},
  });
  const [diamondRateConfig, setDiamondRateConfig] = useState<DiamondRateConfig>({
    baseDiamonds: 1_000_000,
    baseCoins: 330_000,
    numerator: 33,
    denominator: 100,
    minDiamonds: 4,
  });
  const [diamondExchangeHistory, setDiamondExchangeHistory] = useState<DiamondExchangeRecord[]>([]);

  const lastSyncedSocialCountsRef = useRef<{ followers: number; following: number } | null>(null);
  const cloudFriends = React.useMemo<FollowRecord[]>(() => {
    const followerUids = new Set(cloudFollowers.map((f) => f.uid));
    return cloudFollowing.filter((f) => followerUids.has(f.uid));
  }, [cloudFollowing, cloudFollowers]);

  const prevHostCyclesRef = useRef<number>(user.hostCompletedCycles || 0);
  const wsRef = useRef<WebSocket | null>(null);
  const wsHandlersRef = useRef<Set<(event: Record<string, unknown>) => void>>(new Set());
  const wsPendingQueueRef = useRef<Record<string, unknown>[]>([]);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCloudPrivRef = useRef<{ coins: number; diamonds: number; earnedCashPkr: number } | null>(null);
  const walletTxBusyRef = useRef<Set<string>>(new Set());
  const exchangeBusyRef = useRef<boolean>(false);
  const processedCreditIdsRef = useRef<Set<string>>(new Set());
  const processedGreedySettledRoundsRef = useRef<Set<number>>(new Set());
  const idAllocInFlightRef = useRef<Map<string, Promise<string>>>(new Map());
  const activeRoomRef = useRef<LiveRoom | null>(activeRoom);
  activeRoomRef.current = activeRoom;
  const userRef = useRef(user);
  userRef.current = user;

  const getWalletAuthHeaders = async (): Promise<Record<string, string> | null> => {
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser) return null;
    try {
      const idToken = await activeFbUser.getIdToken();
      if (!idToken) return null;
      return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      };
    } catch (err) {
      console.error('[Wallet] Failed to get Firebase ID token:', err);
      return null;
    }
  };

  const applyServerWalletState = (payload: {
    coins?: number;
    diamonds?: number;
    exp?: number;
    level?: number;
    nextLevelExp?: number;
  }) => {
    const nextCoins =
      typeof payload.coins === 'number' && Number.isFinite(payload.coins)
        ? Math.max(0, Math.floor(payload.coins))
        : undefined;
    const nextDiamonds =
      typeof payload.diamonds === 'number' && Number.isFinite(payload.diamonds)
        ? Math.max(0, Math.floor(payload.diamonds))
        : undefined;
    if (nextCoins !== undefined || nextDiamonds !== undefined) {
      lastCloudPrivRef.current = {
        coins: nextCoins ?? lastCloudPrivRef.current?.coins ?? userRef.current.coins,
        diamonds: nextDiamonds ?? lastCloudPrivRef.current?.diamonds ?? userRef.current.diamonds,
        earnedCashPkr: lastCloudPrivRef.current?.earnedCashPkr ?? userRef.current.earnedCashPkr,
      };
    }
    setUser((prev) => {
      const nextExp =
        typeof payload.exp === 'number' && Number.isFinite(payload.exp)
          ? Math.max(prev.exp, Math.floor(payload.exp))
          : prev.exp;
      const stats = getLevelProgress(nextExp);
      return {
        ...prev,
        ...(nextCoins !== undefined ? { coins: nextCoins } : {}),
        ...(nextDiamonds !== undefined ? { diamonds: nextDiamonds } : {}),
        exp: nextExp,
        level: typeof payload.level === 'number' && payload.level >= 1 ? payload.level : stats.level,
        nextLevelExp:
          typeof payload.nextLevelExp === 'number' && payload.nextLevelExp > 0
            ? payload.nextLevelExp
            : stats.nextLevelTarget,
      };
    });
  };

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist lightweight local cache
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminStore));
    } catch {
      // ignore storage errors
    }
  }, [adminStore]);

  useEffect(() => {
    writeLocalOrders(orders);
  }, [orders]);

  // ==================== FIREBASE AUTH GATE & CLOUD HYDRATION ====================
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const isGoogleProvider = fbUser.providerData.some((p) => p.providerId === 'google.com');
          const canWriteToCloud = Boolean(isGoogleProvider && fbUser.emailVerified);
          const isFixedOwnerEmail = Boolean(
            isGoogleProvider &&
              fbUser.emailVerified &&
              fbUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
          );

          // Immediately grant Owner UI state for the verified Owner Google account
          // so Owner Panel in "Me" never disappears during slow/offline Firestore reads.
          if (isFixedOwnerEmail) {
            setUser((prev) => ({
              ...prev,
              firebaseUid: fbUser.uid,
              isAuthenticated: true,
              authMethod: 'google',
              email: fbUser.email || prev.email,
              googleBound: true,
              userId: OWNER_USER_ID,
              isOwner: true,
              isOfficial: true,
              isOfficialHost: true,
              isOfficialReseller: true,
            }));
          }

          const [pubSnap, privSnap] = await Promise.all([
            getDoc(doc(db, 'users', fbUser.uid)),
            getDoc(doc(db, 'users', fbUser.uid, 'private', 'account')),
          ]);

          if (pubSnap.exists()) {
            const pubData = pubSnap.data();
            const privData = privSnap.exists() ? privSnap.data() : {};
            const expVal = Number(pubData.exp || 0);
            const stats = getLevelProgress(expVal);
            const candidateId = typeof pubData.mehfilId === 'string' ? pubData.mehfilId.trim() : '';
            const hasValidNormalId = Boolean(
              candidateId && /^\d{6,10}$/.test(candidateId) && candidateId !== OWNER_USER_ID
            );
            const resolvedUserId = isFixedOwnerEmail
              ? OWNER_USER_ID
              : hasValidNormalId
                ? candidateId
                : canWriteToCloud
                  ? await allocateUniqueCloudMehfilId(fbUser.uid)
                  : '';

            if (privSnap.exists()) {
              lastCloudPrivRef.current = {
                coins: Number(privData.coins ?? 0),
                diamonds: Number(privData.diamonds ?? 0),
                earnedCashPkr: Number(privData.earnedCashPkr ?? 0),
              };
            } else if (canWriteToCloud) {
              try {
                await setDoc(doc(db, 'users', fbUser.uid, 'private', 'account'), {
                  uid: fbUser.uid,
                  email: safeStr(fbUser.email || userRef.current.email, 120),
                  phone: '',
                  coins: 0,
                  diamonds: 0,
                  earnedCashPkr: 0,
                  earnedCashUsd: 0,
                  hostRoomSeconds: 0,
                  hostCompletedCycles: 0,
                  invitedFriendsCount: 0,
                  dailyCheckInDay: 0,
                  signedToday: false,
                  googleBound: isGoogleProvider,
                  facebookBound: false,
                  updatedAt: serverTimestamp(),
                });
              } catch (privErr) {
                console.error(`[Firestore] Failed to backfill private account for users/${fbUser.uid}:`, privErr);
              }
            }

            const remoteNickname = typeof pubData.nickname === 'string' ? pubData.nickname.trim() : '';
            const hasRealRemoteNickname = Boolean(
              remoteNickname && remoteNickname !== 'Mehfil User' && remoteNickname !== 'No Name'
            );
            const effectiveNickname = hasRealRemoteNickname
              ? remoteNickname
              : fbUser.displayName || '';

            setUser((prev) => ({
              ...prev,
              firebaseUid: fbUser.uid,
              isAuthenticated: true,
              profileCompleted: true,
              authMethod: 'google',
              email: fbUser.email || privData.email || prev.email,
              phone: privData.phone || prev.phone,
              googleBound: isGoogleProvider ? true : Boolean(privData.googleBound ?? prev.googleBound),
              userId: resolvedUserId || prev.userId,
              nickname: effectiveNickname || prev.nickname,
              bio: pubData.bio || prev.bio,
              avatarUrl:
                sanitizeImageUrl(pubData.avatarUrl) ||
                sanitizeImageUrl(fbUser.photoURL) ||
                prev.avatarUrl,
              gender: pubData.gender || prev.gender,
              country: pubData.country || prev.country,
              countryCode: pubData.countryCode || prev.countryCode,
              countryFlag: pubData.countryFlag || prev.countryFlag,
              language: pubData.language || prev.language,
              whatsappNumber:
                typeof pubData.whatsappNumber === 'string'
                  ? pubData.whatsappNumber
                  : prev.whatsappNumber,
              level: Math.max(1, stats.level),
              exp: expVal,
              nextLevelExp: stats.nextLevelTarget,
              vipLevel: Number(pubData.vipLevel || 0),
              svipLevel: Number(pubData.svipLevel || 0),
              svipPoints: Number(pubData.svipPoints || 0),
              svipMonthExpiry: Number(pubData.svipMonthExpiry || 0) || prev.svipMonthExpiry,
              svipCurrentMonthSpend: Number(pubData.svipCurrentMonthSpend || 0),
              svipSettings: {
                ...prev.svipSettings,
                goldenName:
                  Number(pubData.svipLevel || 0) >= 2 && Number(pubData.svipLevel || 0) <= 7,
              },
              obtainedMedals: Number(pubData.obtainedMedals || 0),
              familyLevel: Number(pubData.familyLevel || 0),
              familyId: Number(pubData.familyId || 0),
              cpPartner: pubData.cpPartner || null,
              followers: Number(pubData.followers || 0),
              following: Number(pubData.following || 0),
              visitors: Number(pubData.visitors || 0),
              equippedFrame: pubData.equippedFrame || null,
              equippedVehicle: pubData.equippedVehicle || null,
              equippedEntry: pubData.equippedEntry || null,
              ownedItemIds: Array.isArray(pubData.ownedItemIds) ? pubData.ownedItemIds : [],
              isOfficial: isFixedOwnerEmail ? true : Boolean(pubData.isOfficial),
              isOfficialHost: isFixedOwnerEmail ? true : Boolean(pubData.isOfficialHost),
              isOfficialReseller: isFixedOwnerEmail ? true : Boolean(pubData.isOfficialReseller),
              hasM2: Boolean(pubData.hasM2),
              isBanned: Boolean(pubData.isBanned),
              isMutedByOwner: Boolean(pubData.isMutedByOwner),
              isOwner: isFixedOwnerEmail && resolvedUserId === OWNER_USER_ID,
              referredByInviterId: pubData.referredByInviterId || prev.referredByInviterId,
              commissionExpiresAt: pubData.commissionExpiresAt || prev.commissionExpiresAt,
              coins: Number(privData.coins ?? prev.coins ?? 0),
              diamonds: Number(privData.diamonds ?? prev.diamonds ?? 0),
              earnedCashPkr: Number(privData.earnedCashPkr ?? prev.earnedCashPkr ?? 0),
              earnedCashUsd: Number(privData.earnedCashUsd ?? prev.earnedCashUsd ?? 0),
              hostRoomSeconds: Number(privData.hostRoomSeconds ?? prev.hostRoomSeconds ?? 0),
              hostCompletedCycles: Number(privData.hostCompletedCycles ?? prev.hostCompletedCycles ?? 0),
              invitedFriendsCount: Number(privData.invitedFriendsCount ?? prev.invitedFriendsCount ?? 0),
              dailyCheckInDay: Number(privData.dailyCheckInDay ?? prev.dailyCheckInDay ?? 0),
              signedToday: Boolean(privData.signedToday ?? prev.signedToday),
            }));

            // Backfill missing/invalid numeric mehfilId for existing Google users & owner
            const shouldUpdateMehfilId = Boolean(
              resolvedUserId && candidateId !== resolvedUserId
            );
            const shouldUpdateNickname = Boolean(!hasRealRemoteNickname && effectiveNickname);
            if (canWriteToCloud && (shouldUpdateMehfilId || shouldUpdateNickname)) {
              try {
                await updateDoc(doc(db, 'users', fbUser.uid), {
                  ...(shouldUpdateMehfilId ? { mehfilId: resolvedUserId } : {}),
                  ...(shouldUpdateNickname ? { nickname: safeStr(effectiveNickname, 48) } : {}),
                  updatedAt: serverTimestamp(),
                });
              } catch (patchErr) {
                console.error(`[Firestore] Failed to backfill profile fields for users/${fbUser.uid}:`, patchErr);
              }
            }
          } else {
            const pendingRef = (() => {
              try {
                return sessionStorage.getItem(REF_CAPTURE_KEY) || '';
              } catch {
                return '';
              }
            })();
            const verifiedUniqueId = isFixedOwnerEmail
              ? OWNER_USER_ID
              : canWriteToCloud
                ? await allocateUniqueCloudMehfilId(fbUser.uid)
                : '';
            const initialNickname = fbUser.displayName?.trim() || 'Mehfil User';
            const initialAvatar = sanitizeImageUrl(fbUser.photoURL);

            setUser((prev) => ({
              ...prev,
              firebaseUid: fbUser.uid,
              isAuthenticated: true,
              profileCompleted: prev.profileCompleted,
              authMethod: 'google',
              email: fbUser.email || prev.email,
              phone: '',
              googleBound: isGoogleProvider,
              nickname: fbUser.displayName || '',
              avatarUrl: initialAvatar,
              userId: verifiedUniqueId,
              level: Math.max(1, prev.level || 1),
              isOwner: isFixedOwnerEmail,
              isOfficial: isFixedOwnerEmail,
              isOfficialHost: isFixedOwnerEmail,
              isOfficialReseller: isFixedOwnerEmail,
              referredByInviterId: prev.referredByInviterId || pendingRef || undefined,
            }));

            // Immediately persist sequential mehfilId, name, and photo into Firestore "users"
            if (canWriteToCloud && verifiedUniqueId) {
              const safeNick = safeUtf8Str(initialNickname, 48) || 'Mehfil User';
              const safeBio = safeUtf8Str(userRef.current.bio, 240);
              const safeCountry = safeUtf8Str(userRef.current.country, 64);
              const safeCountryCode = safeUtf8Str(userRef.current.countryCode, 16);
              const safeCountryFlag = safeUtf8Str(userRef.current.countryFlag, 16);
              const safeLanguage = safeUtf8Str(userRef.current.language, 32);
              const safeWhatsapp = safeUtf8Str(userRef.current.whatsappNumber, 32);
              const safeRef = safeUtf8Str(pendingRef, 16);
              const safeGender =
                userRef.current.gender === 'Male' || userRef.current.gender === 'Female'
                  ? userRef.current.gender
                  : '';

              const minimalPublicDoc: Record<string, unknown> = {
                uid: fbUser.uid,
                mehfilId: verifiedUniqueId,
                nickname: safeNick,
                ...(initialAvatar ? { avatarUrl: initialAvatar } : {}),
                ...(safeCountry ? { country: safeCountry } : {}),
                ...(safeCountryCode ? { countryCode: safeCountryCode } : {}),
                ...(safeCountryFlag ? { countryFlag: safeCountryFlag } : {}),
                ...(safeLanguage ? { language: safeLanguage } : {}),
                level: 1,
                exp: 0,
                nextLevelExp: 1000000,
                followers: 0,
                following: 0,
                visitors: 0,
                isOfficial: isFixedOwnerEmail,
                isOfficialHost: isFixedOwnerEmail,
                isOfficialReseller: isFixedOwnerEmail,
                hasM2: false,
                isBanned: false,
                isOnline: true,
                lastSeenAt: Date.now(),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };

              const initialPublicDoc: Record<string, unknown> = {
                ...minimalPublicDoc,
                ...(safeBio ? { bio: safeBio } : {}),
                ...(safeGender ? { gender: safeGender } : {}),
                ...(safeWhatsapp ? { whatsappNumber: safeWhatsapp } : {}),
                ...(safeRef ? { referredByInviterId: safeRef } : {}),
              };

              const initialPrivateDoc = {
                uid: fbUser.uid,
                email: safeUtf8Str(fbUser.email, 120),
                phone: '',
                coins: 0,
                diamonds: 0,
                earnedCashPkr: 0,
                earnedCashUsd: 0,
                hostRoomSeconds: 0,
                hostCompletedCycles: 0,
                invitedFriendsCount: 0,
                dailyCheckInDay: 0,
                signedToday: false,
                googleBound: isGoogleProvider,
                facebookBound: false,
                updatedAt: serverTimestamp(),
              };

              const barePublicDoc: Record<string, unknown> = {
                uid: fbUser.uid,
                mehfilId: verifiedUniqueId,
                nickname: safeNick,
                level: 1,
                isBanned: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };

              const userDocRef = doc(db, 'users', fbUser.uid);
              const privateDocRef = doc(db, 'users', fbUser.uid, 'private', 'account');
              let publicSaved = false;
              let privateSaved = false;
              let lastErr: unknown = null;
              let lastFailedPath = `users/${fbUser.uid}`;
              const encoder = new TextEncoder();
              const byteLen = (v: unknown) => (typeof v === 'string' ? encoder.encode(v).length : -1);

              for (let attempt = 1; attempt <= 3 && (!publicSaved || !privateSaved); attempt++) {
                try {
                  if (!publicSaved) {
                    lastFailedPath = `users/${fbUser.uid}`;
                    const payload =
                      attempt === 1
                        ? initialPublicDoc
                        : attempt === 2
                          ? minimalPublicDoc
                          : barePublicDoc;
                    await setDoc(userDocRef, payload);
                    publicSaved = true;
                  }
                  if (!privateSaved) {
                    lastFailedPath = `users/${fbUser.uid}/private/account`;
                    await setDoc(privateDocRef, initialPrivateDoc);
                    privateSaved = true;
                  }
                } catch (saveErr) {
                  lastErr = saveErr;
                  let docExistsOnServer: boolean | 'check-failed' = 'check-failed';
                  if (!publicSaved && lastFailedPath === `users/${fbUser.uid}`) {
                    try {
                      const checkSnap = await getDocFromServer(userDocRef);
                      docExistsOnServer = checkSnap.exists();
                      if (docExistsOnServer) {
                        const existingId = String(checkSnap.data()?.mehfilId || '').trim();
                        const needsId =
                          !existingId ||
                          !/^[0-9]{6,10}$/.test(existingId) ||
                          existingId === OWNER_USER_ID;
                        await updateDoc(userDocRef, {
                          ...(needsId ? { mehfilId: verifiedUniqueId } : {}),
                          nickname: safeNick,
                          ...(initialAvatar ? { avatarUrl: initialAvatar } : {}),
                          isOnline: true,
                          lastSeenAt: Date.now(),
                          updatedAt: serverTimestamp(),
                        });
                        publicSaved = true;
                      }
                    } catch {
                      // keep docExistsOnServer diagnostic
                    }
                  }
                  const errCode =
                    typeof saveErr === 'object' && saveErr !== null && 'code' in saveErr
                      ? String((saveErr as { code?: unknown }).code || '')
                      : '';
                  console.error(
                    `[Firestore] Initial user save failed (attempt ${attempt}/3) for ${lastFailedPath}:`,
                    saveErr,
                    {
                      errCode,
                      docExistsOnServer,
                      mehfilId: verifiedUniqueId,
                      uidLen: fbUser.uid.length,
                      uidValid: /^[a-zA-Z0-9_-]+$/.test(fbUser.uid),
                      emailVerified: fbUser.emailVerified,
                      providers: fbUser.providerData.map((p) => p.providerId),
                      publicSaved,
                      privateSaved,
                      isFixedOwnerEmail,
                      usedMinimalPayload: attempt > 1,
                      nickBytes: byteLen(safeNick),
                      avatarBytes: byteLen(initialAvatar),
                      bioBytes: byteLen(safeBio),
                      countryBytes: byteLen(safeCountry),
                      codeBytes: byteLen(safeCountryCode),
                      flagBytes: byteLen(safeCountryFlag),
                      langBytes: byteLen(safeLanguage),
                      waBytes: byteLen(safeWhatsapp),
                      refBytes: byteLen(safeRef),
                      gender: safeGender,
                      coins: initialPrivateDoc.coins,
                    }
                  );
                  if (attempt < 3) {
                    await new Promise((r) => setTimeout(r, 400 * attempt));
                  }
                }
              }
              if ((!publicSaved || !privateSaved) && lastErr) {
                const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
                showToast(`Could not save profile to database: ${msg.slice(0, 80)}`);
              }
            } else {
              console.error(
                `[Auth] User ${fbUser.uid} is not a verified Google user; cannot write to Firestore.`
              );
            }
          }
        } catch (err) {
          console.error('[Firestore] Cloud profile hydration error:', err);
          if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
            handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
          }
        }
      } else {
        setCloudFollowing([]);
        setCloudFollowers([]);
        setUser((prev) => ({
          ...prev,
          isOwner: false,
          userId: prev.userId === OWNER_USER_ID ? '' : prev.userId,
          followedUserNames: [],
          followers: 0,
          following: 0,
        }));
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  function getKnownUsedUserIds(excludeUid?: string): Set<string> {
    const used = new Set<string>([OWNER_USER_ID]);
    (adminStore.managedUsers || []).forEach((mu) => {
      if (excludeUid && mu.uid === excludeUid) return;
      const clean = String(mu.userId || '').trim();
      if (clean && /^\d{6,10}$/.test(clean)) used.add(clean);
    });
    return used;
  }

  async function allocateUniqueCloudMehfilId(selfUid?: string): Promise<string> {
    if (selfUid) {
      const existingPromise = idAllocInFlightRef.current.get(selfUid);
      if (existingPromise) return existingPromise;
    }

    const work = (async () => {
      const takenUserIds = getKnownUsedUserIds(selfUid);
      try {
        const allSnap = await getDocs(query(collection(db, 'users'), limit(500)));
        allSnap.docs.forEach((d) => {
          if (selfUid && d.id === selfUid) return;
          const val = String(d.data()?.mehfilId || '').trim();
          if (val && /^\d{6,10}$/.test(val)) {
            takenUserIds.add(val);
          }
        });
      } catch (err) {
        console.error('[Firestore] Could not scan existing user mehfilIds:', err);
      }

      const counterRef = doc(db, 'system', 'idCounter');
      let lastTxErr: unknown = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const assigned = await runTransaction(db, async (tx) => {
            const counterSnap = await tx.get(counterRef);
            let nextNum = 1000002;
            if (counterSnap.exists()) {
              const stored = Number(counterSnap.data()?.nextMehfilId || 1000002);
              if (Number.isFinite(stored) && stored >= 1000002) {
                nextNum = Math.floor(stored);
              }
            }
            while (String(nextNum) === OWNER_USER_ID || takenUserIds.has(String(nextNum))) {
              nextNum += 1;
            }
            const payload = {
              nextMehfilId: nextNum + 1,
              updatedAt: serverTimestamp(),
            };
            if (counterSnap.exists()) {
              tx.update(counterRef, payload);
            } else {
              tx.set(counterRef, payload);
            }
            return String(nextNum);
          });
          try {
            localStorage.setItem(NEXT_UID_STORAGE_KEY, assigned);
          } catch {
            // ignore storage errors
          }
          return assigned;
        } catch (txErr) {
          lastTxErr = txErr;
          console.error(`[Firestore] idCounter transaction failed (attempt ${attempt}/3):`, txErr);
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, 300 * attempt));
          }
        }
      }
      throw lastTxErr instanceof Error
        ? lastTxErr
        : new Error('Could not allocate sequential Mehfil ID from Firestore counter.');
    })();

    if (selfUid) {
      idAllocInFlightRef.current.set(selfUid, work);
      work.finally(() => {
        idAllocInFlightRef.current.delete(selfUid);
      }).catch(() => {});
    }
    return work;
  }

  function allocateUniqueRoomIdSync(): string {
    const used = getKnownUsedUserIds();
    (adminStore.rooms || []).forEach((r) => {
      if (r.roomId) used.add(r.roomId);
    });
    if (userRef.current.userId) used.add(userRef.current.userId);
    for (let i = 0; i < 50; i++) {
      const candidate = String(Math.floor(200000 + Math.random() * 7999999));
      if (!used.has(candidate)) return candidate;
    }
    return String(Date.now()).slice(-7);
  }

  const signInWithGoogle = async (): Promise<boolean> => {
    try {
      const isApk = typeof window !== 'undefined' && (new URLSearchParams(window.location.search).get('apk') === '1' || sessionStorage.getItem('mehfil_in_apk') === '1');
      if (isApk) {
        await signInWithRedirect(auth, googleProvider);
        return true;
      }
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        showToast(`Signed in as ${result.user.displayName || result.user.email}`);
        return true;
      }
      return false;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled';
      showToast(msg.includes('popup-closed') ? 'Google sign-in popup closed' : msg);
      return false;
    }
  };

  // ==================== CLOUD SYNC WRITER (DEBOUNCED >= 1.2s) ====================
  const syncUserToCloud = async (targetUser: UserState, fbUser: FirebaseUser | null) => {
    if (!fbUser) {
      console.error('[Firestore] syncUserToCloud skipped: no Firebase Auth user session.');
      return;
    }
    if (!fbUser.emailVerified) {
      console.error(
        `[Firestore] syncUserToCloud blocked: user ${fbUser.uid} is not email-verified.`
      );
      return;
    }
    const uid = fbUser.uid;
    const isGoogleProvider = fbUser.providerData.some((p) => p.providerId === 'google.com');
    const isAdminEmail = Boolean(
      isGoogleProvider &&
        fbUser.emailVerified &&
        fbUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );
    let mehfilId = isAdminEmail
      ? OWNER_USER_ID
      : /^\d{6,10}$/.test(targetUser.userId) && targetUser.userId !== OWNER_USER_ID
        ? targetUser.userId
        : '';
    const safeNum = (val: unknown, minVal = 0): number => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.max(minVal, n) : minVal;
    };
    const safeNick = safeUtf8Str(targetUser.nickname, 48) || 'Mehfil User';
    const safeBio = safeUtf8Str(targetUser.bio, 240);
    const safeAvatar = sanitizeImageUrl(targetUser.avatarUrl);
    const safeGender = targetUser.gender === 'Male' || targetUser.gender === 'Female' ? targetUser.gender : '';
    const safeCountry = safeUtf8Str(targetUser.country, 64);
    const safeCountryCode = safeUtf8Str(targetUser.countryCode, 16);
    const safeCountryFlag = safeUtf8Str(targetUser.countryFlag, 16);
    const safeLanguage = safeUtf8Str(targetUser.language, 32);
    const safeWhatsapp = safeUtf8Str(targetUser.whatsappNumber, 32);
    const safeCp = safeUtf8Str(targetUser.cpPartner, 64);
    const safeFrame = safeUtf8Str(targetUser.equippedFrame, 64);
    const safeVehicle = safeUtf8Str(targetUser.equippedVehicle, 64);
    const safeEntry = safeUtf8Str(targetUser.equippedEntry, 64);
    const safeRef = safeUtf8Str(targetUser.referredByInviterId, 16);
    const cleanOwnedItems = (targetUser.ownedItemIds || [])
      .filter((id) => typeof id === 'string' && id.trim().length > 0)
      .slice(0, 100);

    const publicPayload: Record<string, unknown> = {
      uid,
      mehfilId,
      nickname: safeNick,
      ...(safeBio ? { bio: safeBio } : {}),
      ...(safeAvatar ? { avatarUrl: safeAvatar } : {}),
      ...(safeGender ? { gender: safeGender } : {}),
      ...(safeCountry ? { country: safeCountry } : {}),
      ...(safeCountryCode ? { countryCode: safeCountryCode } : {}),
      ...(safeCountryFlag ? { countryFlag: safeCountryFlag } : {}),
      ...(safeLanguage ? { language: safeLanguage } : {}),
      ...(safeWhatsapp ? { whatsappNumber: safeWhatsapp } : {}),
      level: Math.max(1, Math.floor(safeNum(targetUser.level, 1))),
      exp: Math.floor(safeNum(targetUser.exp, 0)),
      nextLevelExp: Math.floor(safeNum(targetUser.nextLevelExp, 1000000)),
      svipPoints: Math.floor(safeNum(targetUser.svipPoints, 0)),
      obtainedMedals: Math.floor(safeNum(targetUser.obtainedMedals, 0)),
      familyLevel: Math.floor(safeNum(targetUser.familyLevel, 0)),
      familyId: Math.floor(safeNum(targetUser.familyId, 0)),
      ...(safeCp ? { cpPartner: safeCp } : {}),
      followers: Math.floor(safeNum(targetUser.followers, 0)),
      following: Math.floor(safeNum(targetUser.following, 0)),
      visitors: Math.floor(safeNum(targetUser.visitors, 0)),
      ...(safeFrame ? { equippedFrame: safeFrame } : {}),
      ...(safeVehicle ? { equippedVehicle: safeVehicle } : {}),
      ...(safeEntry ? { equippedEntry: safeEntry } : {}),
      ...(cleanOwnedItems.length > 0 ? { ownedItemIds: cleanOwnedItems } : {}),
      ...(safeRef ? { referredByInviterId: safeRef } : {}),
      commissionExpiresAt: safeNum(targetUser.commissionExpiresAt, 0),
      isOnline: true,
      lastSeenAt: Date.now(),
      updatedAt: serverTimestamp(),
    };

    const privatePayload: Record<string, unknown> = {
      uid,
      email: safeUtf8Str(targetUser.email || fbUser.email, 120),
      phone: safeUtf8Str(targetUser.phone, 32),
      coins: Math.floor(safeNum(targetUser.coins, 0)),
      diamonds: Math.floor(safeNum(targetUser.diamonds, 0)),
      earnedCashPkr: Number(safeNum(targetUser.earnedCashPkr, 0).toFixed(2)),
      earnedCashUsd: Number(safeNum(targetUser.earnedCashUsd, 0).toFixed(2)),
      hostRoomSeconds: Math.floor(safeNum(targetUser.hostRoomSeconds, 0)),
      hostCompletedCycles: Math.floor(safeNum(targetUser.hostCompletedCycles, 0)),
      invitedFriendsCount: Math.floor(safeNum(targetUser.invitedFriendsCount, 0)),
      dailyCheckInDay: Math.floor(safeNum(targetUser.dailyCheckInDay, 0)),
      signedToday: Boolean(targetUser.signedToday),
      googleBound: isGoogleProvider ? true : Boolean(targetUser.googleBound),
      facebookBound: Boolean(targetUser.facebookBound),
      updatedAt: serverTimestamp(),
    };

    const userDocRef = doc(db, 'users', uid);
    const privateDocRef = doc(db, 'users', uid, 'private', 'account');
    let lastError: unknown = null;
    let lastFailedPath = `users/${uid}`;
    let lastOpType: 'create' | 'update' | 'private' = 'update';
    let publicCreated = false;
    const encoder = new TextEncoder();
    const byteLen = (v: unknown) => (typeof v === 'string' ? encoder.encode(v).length : -1);

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        lastFailedPath = `users/${uid}`;
        const snap = publicCreated ? null : await getDoc(userDocRef);
        if (!publicCreated && (!snap || !snap.exists())) {
          lastOpType = 'create';
          if (!isAdminEmail && !mehfilId) {
            const guaranteedId = await allocateUniqueCloudMehfilId(uid);
            mehfilId = guaranteedId;
            publicPayload.mehfilId = guaranteedId;
            if (guaranteedId !== targetUser.userId) {
              setUser((prev) => ({ ...prev, userId: guaranteedId }));
            }
          }
          const createPayload = isAdminEmail
            ? {
                ...publicPayload,
                vipLevel: Math.min(10, Math.floor(safeNum(targetUser.vipLevel, 0))),
                svipLevel: Math.min(10, Math.floor(safeNum(targetUser.svipLevel, 0))),
                isOfficial: Boolean(targetUser.isOfficial),
                isOfficialHost: Boolean(targetUser.isOfficialHost),
                isOfficialReseller: Boolean(targetUser.isOfficialReseller),
                hasM2: Boolean(targetUser.hasM2),
                isBanned: Boolean(targetUser.isBanned),
                isMutedByOwner: Boolean(targetUser.isMutedByOwner),
                createdAt: serverTimestamp(),
              }
            : {
                ...publicPayload,
                level: 1,
                exp: 0,
                nextLevelExp: 1000000,
                svipPoints: 0,
                obtainedMedals: 0,
                followers: 0,
                following: 0,
                visitors: 0,
                ownedItemIds: [],
                vipLevel: 0,
                svipLevel: 0,
                isOfficial: false,
                isOfficialHost: false,
                isOfficialReseller: false,
                hasM2: false,
                isBanned: false,
                isMutedByOwner: false,
                createdAt: serverTimestamp(),
              };
          await setDoc(userDocRef, createPayload);
          publicCreated = true;
          const initialPrivatePayload = isAdminEmail
            ? privatePayload
            : {
                ...privatePayload,
                coins: 0,
                diamonds: 0,
                earnedCashPkr: 0,
                earnedCashUsd: 0,
              };
          lastFailedPath = `users/${uid}/private/account`;
          lastOpType = 'private';
          await setDoc(privateDocRef, initialPrivatePayload, { merge: true });
        } else if (publicCreated) {
          lastFailedPath = `users/${uid}/private/account`;
          lastOpType = 'private';
          const initialPrivatePayload = isAdminEmail
            ? privatePayload
            : {
                ...privatePayload,
                coins: 0,
                diamonds: 0,
                earnedCashPkr: 0,
                earnedCashUsd: 0,
              };
          await setDoc(privateDocRef, initialPrivatePayload, { merge: true });
        } else {
          lastOpType = 'update';
          const existingData = snap?.data() || {};
          if (isAdminEmail) {
            publicPayload.mehfilId = OWNER_USER_ID;
            const nextVip = Math.min(10, Math.floor(safeNum(targetUser.vipLevel, 0)));
            const nextSvip = Math.min(10, Math.floor(safeNum(targetUser.svipLevel, 0)));
            if (Number(existingData.vipLevel ?? 0) !== nextVip) {
              publicPayload.vipLevel = nextVip;
            }
            if (Number(existingData.svipLevel ?? 0) !== nextSvip) {
              publicPayload.svipLevel = nextSvip;
            }
            if (Boolean(existingData.isOfficial) !== Boolean(targetUser.isOfficial)) {
              publicPayload.isOfficial = Boolean(targetUser.isOfficial);
            }
            if (Boolean(existingData.isOfficialHost) !== Boolean(targetUser.isOfficialHost)) {
              publicPayload.isOfficialHost = Boolean(targetUser.isOfficialHost);
            }
            if (Boolean(existingData.isOfficialReseller) !== Boolean(targetUser.isOfficialReseller)) {
              publicPayload.isOfficialReseller = Boolean(targetUser.isOfficialReseller);
            }
            if (Boolean(existingData.hasM2) !== Boolean(targetUser.hasM2)) {
              publicPayload.hasM2 = Boolean(targetUser.hasM2);
            }
            if (Boolean(existingData.isBanned) !== Boolean(targetUser.isBanned)) {
              publicPayload.isBanned = Boolean(targetUser.isBanned);
            }
            if (Boolean(existingData.isMutedByOwner) !== Boolean(targetUser.isMutedByOwner)) {
              publicPayload.isMutedByOwner = Boolean(targetUser.isMutedByOwner);
            }
            if (!existingData.createdAt) {
              publicPayload.createdAt = serverTimestamp();
            }
          } else {
            const existingMehfilId = String(existingData.mehfilId || '').trim();
            const hasValidExisting = Boolean(
              existingMehfilId &&
                /^[0-9]{6,10}$/.test(existingMehfilId) &&
                existingMehfilId !== OWNER_USER_ID
            );
            if (hasValidExisting) {
              publicPayload.mehfilId = existingMehfilId;
              if (existingMehfilId !== targetUser.userId) {
                setUser((prev) => ({ ...prev, userId: existingMehfilId }));
              }
            } else {
              const allocatedId = await allocateUniqueCloudMehfilId(uid);
              mehfilId = allocatedId;
              publicPayload.mehfilId = allocatedId;
              setUser((prev) => ({ ...prev, userId: allocatedId }));
            }
          }
          lastFailedPath = `users/${uid}`;
          // Never overwrite server-authoritative exp, level, SVIP points, ownedItemIds, or follow counts during profile syncs
          const {
            exp: _ignoredExp,
            level: _ignoredLv,
            nextLevelExp: _ignoredNext,
            svipPoints: _ignoredSvipPts,
            obtainedMedals: _ignoredMedals,
            followers: _ignoredFollowers,
            following: _ignoredFollowing,
            visitors: _ignoredVisitors,
            ownedItemIds: _ignoredOwned,
            ...rest
          } = publicPayload;
          if (existingData.referredByInviterId) {
            delete rest.referredByInviterId;
          }
          if (String(existingData.mehfilId || '').trim() === String(rest.mehfilId || '').trim()) {
            delete rest.mehfilId;
          }
          const updatePayload = rest;
          await updateDoc(userDocRef, updatePayload);
          lastFailedPath = `users/${uid}/private/account`;
          lastOpType = 'private';
          const privCheckSnap = await getDoc(privateDocRef);
          if (privCheckSnap.exists()) {
            await updateDoc(privateDocRef, {
              uid,
              email: privatePayload.email,
              phone: privatePayload.phone,
              hostRoomSeconds: privatePayload.hostRoomSeconds,
              hostCompletedCycles: privatePayload.hostCompletedCycles,
              invitedFriendsCount: privatePayload.invitedFriendsCount,
              googleBound: privatePayload.googleBound,
              facebookBound: privatePayload.facebookBound,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(privateDocRef, {
              ...privatePayload,
              coins: 0,
              diamonds: 0,
              earnedCashPkr: 0,
              earnedCashUsd: 0,
            });
          }
        }
        return;
      } catch (err) {
        lastError = err;
        let docExistsOnServer: boolean | 'check-failed' = 'check-failed';
        let existingHasCreatedAt: boolean | null = null;
        let existingMehfilIdDiag: string | null = null;
        try {
          const checkSnap = await getDocFromServer(userDocRef);
          docExistsOnServer = checkSnap.exists();
          if (docExistsOnServer) {
            existingHasCreatedAt = Boolean(checkSnap.data()?.createdAt);
            existingMehfilIdDiag = String(checkSnap.data()?.mehfilId || '');
          }
        } catch {
          // ignore diagnostic read failure
        }
        console.error(
          `[Firestore] syncUserToCloud failed (attempt ${attempt}/3) for ${lastFailedPath}:`,
          err,
          {
            opType: lastOpType,
            docExistsOnServer,
            existingHasCreatedAt,
            existingMehfilId: existingMehfilIdDiag,
            mehfilId: publicPayload.mehfilId,
            publicCreated,
            isAdminEmail,
            emailVerified: fbUser.emailVerified,
            nickBytes: byteLen(safeNick),
            avatarBytes: byteLen(safeAvatar),
            bioBytes: byteLen(safeBio),
            countryBytes: byteLen(safeCountry),
            codeBytes: byteLen(safeCountryCode),
            flagBytes: byteLen(safeCountryFlag),
            langBytes: byteLen(safeLanguage),
            waBytes: byteLen(safeWhatsapp),
            refBytes: byteLen(safeRef),
            ownedCount: cleanOwnedItems.length,
            keys: Object.keys(publicPayload),
            coins: privatePayload.coins,
          }
        );
        if (attempt < 3 && isTransientOfflineError(err)) {
          await new Promise((r) => setTimeout(r, 500 * attempt));
          continue;
        }
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
      }
    }
    if (lastError) {
      if (lastError instanceof Error && lastError.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(lastError, OperationType.WRITE, lastFailedPath);
      }
      const msg = lastError instanceof Error ? lastError.message : String(lastError);
      showToast(`Sync error: ${msg.slice(0, 80)}`);
    }
  };

  useEffect(() => {
    if (!authReady || !firebaseUser || !user.profileCompleted) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      void syncUserToCloud(userRef.current, firebaseUser);
    }, 1200);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [
    authReady,
    firebaseUser?.uid,
    user.profileCompleted,
    user.nickname,
    user.bio,
    user.avatarUrl,
    user.hostCompletedCycles,
    user.equippedFrame,
    user.equippedVehicle,
    user.equippedEntry,
    user.ownedItemIds.length,
  ]);

  // ==================== CLOUD REAL-TIME LISTENERS (AUTH-GATED) ====================
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setCloudFollowing([]);
      setCloudFollowers([]);
      lastSyncedSocialCountsRef.current = null;
      return;
    }
    const uid = firebaseUser.uid;
    const isAdminUser = Boolean(
      firebaseUser.emailVerified &&
        firebaseUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );

    // 1. Live Rooms
    const roomsQ = query(collection(db, 'rooms'), limit(30));
    const unsubRooms = onSnapshot(
      roomsQ,
      (snap) => {
        const cloudRooms: LiveRoom[] = snap.docs.map((d) => {
          const r = d.data();
          return {
            id: r.roomId || d.id,
            roomId: r.roomId || d.id,
            title: r.title || 'Mehfil Room',
            description: r.description || 'Welcome to Mehfil Life',
            hostUid: r.hostUid || undefined,
            hostName: r.hostName || 'Host',
            hostAvatar: sanitizeImageUrl(r.hostAvatar) || undefined,
            roomAvatar: sanitizeImageUrl(r.roomAvatar) || undefined,
            hostLevel: Number(r.hostLevel || 1),
            hostGender: r.hostGender || '',
            hostIsOwner: Boolean(r.hostIsOwner),
            hostIsOfficial: Boolean(r.hostIsOfficial),
            isOfficialRoom: Boolean(r.isOfficialRoom),
            category: r.category || 'popular',
            viewers: Number(r.viewers || 0),
            isPK: Boolean(r.isPK),
            pkOpponent: r.pkOpponent,
            pkLeftScore: r.pkLeftScore,
            pkRightScore: r.pkRightScore,
            country: r.country || 'Global',
            countryFlag: r.countryFlag || '🌍',
            roomTag: r.roomTag || 'Live',
            seats: Array.isArray(r.seats) ? r.seats : Array.from({ length: 8 }, (_, i) => ({ index: i + 1 })),
            initialChat: [{ id: 'sys-cloud', sender: 'System', level: 0, text: 'Welcome to Mehfil Life', isSystem: true }],
          };
        });
        setAdminStore((prev) => ({
          ...prev,
          rooms: cloudRooms,
        }));
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'rooms')
    );

    // 2. Users Directory (1-to-1 DM search & Official Resellers)
    const usersQ = query(collection(db, 'users'), limit(200));
    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const list: ManagedUser[] = snap.docs
          .filter((d) => d.id !== uid)
          .map((d) => {
            const u = d.data();
            return {
              id: d.id,
              uid: d.id,
              userId:
                typeof u.mehfilId === 'string' && /^\d{6,10}$/.test(u.mehfilId.trim())
                  ? u.mehfilId.trim()
                  : '',
              name: u.nickname || 'Mehfil User',
              gender: u.gender || '',
              avatarUrl: sanitizeImageUrl(u.avatarUrl) || undefined,
              equippedFrame: u.equippedFrame || null,
              equippedVehicle: u.equippedVehicle || null,
              coins: 0,
              diamonds: 0,
              level: Number(u.level || 0),
              vipLevel: Number(u.vipLevel || 0),
              svipLevel: Number(u.svipLevel || 0),
              hasM2: Boolean(u.hasM2),
              isOwner: false,
              isOfficial: Boolean(u.isOfficial),
              isOfficialHost: Boolean(u.isOfficialHost),
              isOfficialReseller: Boolean(u.isOfficialReseller),
              isBanned: Boolean(u.isBanned),
              isMuted: Boolean(u.isMutedByOwner),
              ownedItemIds: Array.isArray(u.ownedItemIds) ? u.ownedItemIds : [],
              bio: u.bio || '',
              country: u.country || '',
              countryFlag: u.countryFlag || '',
              whatsappNumber: typeof u.whatsappNumber === 'string' ? u.whatsappNumber : '',
              followers: Number(u.followers || 0),
              following: Number(u.following || 0),
              visitors: Number(u.visitors || 0),
              isOnline: Boolean(u.isOnline),
              lastSeenAt: typeof u.lastSeenAt === 'number' ? u.lastSeenAt : 0,
            };
          });
        setAdminStore((prev) => ({ ...prev, managedUsers: list }));
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'users')
    );

    // 2b. Live Own Public Profile Listener (receives real-time SVIP upgrades, Golden Name, Frame, Reseller tags & WhatsApp)
    const unsubMyPubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const pub = snap.data();
        const remoteSvip = Number(pub.svipLevel ?? 0);
        const remoteSvipPts = Number(pub.svipPoints ?? 0);
        const remoteSvipExp = Number(pub.svipMonthExpiry ?? 0) || undefined;
        const remoteSvipSpend = Number(pub.svipCurrentMonthSpend ?? 0);
        const remoteMehfilId =
          typeof pub.mehfilId === 'string' && /^\d{6,10}$/.test(pub.mehfilId) ? pub.mehfilId : '';
        const remoteIsOfficial = Boolean(pub.isOfficial);
        const remoteIsOfficialHost = Boolean(pub.isOfficialHost);
        const remoteIsOfficialReseller = Boolean(pub.isOfficialReseller);
        const remoteHasM2 = Boolean(pub.hasM2);
        const remoteIsBanned = Boolean(pub.isBanned);
        const remoteIsMuted = Boolean(pub.isMutedByOwner);
        const remoteWhatsapp = typeof pub.whatsappNumber === 'string' ? pub.whatsappNumber : undefined;
        setUser((prev) => {
          const nextUserId = isAdminUser ? OWNER_USER_ID : remoteMehfilId || prev.userId;
          const nextOfficial = isAdminUser ? true : remoteIsOfficial;
          const nextHost = isAdminUser ? true : remoteIsOfficialHost;
          const nextReseller = isAdminUser ? true : remoteIsOfficialReseller;
          const nextWhatsapp = remoteWhatsapp !== undefined ? remoteWhatsapp : prev.whatsappNumber;
          const same =
            prev.userId === nextUserId &&
            prev.svipLevel === remoteSvip &&
            prev.svipPoints === remoteSvipPts &&
            prev.svipCurrentMonthSpend === remoteSvipSpend &&
            prev.svipMonthExpiry === (remoteSvipExp ?? prev.svipMonthExpiry) &&
            prev.isOfficial === nextOfficial &&
            prev.isOfficialHost === nextHost &&
            prev.isOfficialReseller === nextReseller &&
            prev.hasM2 === remoteHasM2 &&
            prev.isBanned === remoteIsBanned &&
            prev.isMutedByOwner === remoteIsMuted &&
            prev.whatsappNumber === nextWhatsapp;
          if (same) return prev;
          return {
            ...prev,
            userId: nextUserId,
            svipLevel: remoteSvip,
            svipPoints: remoteSvipPts,
            svipCurrentMonthSpend: remoteSvipSpend,
            ...(remoteSvipExp ? { svipMonthExpiry: remoteSvipExp } : {}),
            ...(pub.equippedFrame ? { equippedFrame: pub.equippedFrame } : {}),
            ...(pub.equippedVehicle ? { equippedVehicle: pub.equippedVehicle } : {}),
            isOfficial: nextOfficial,
            isOfficialHost: nextHost,
            isOfficialReseller: nextReseller,
            hasM2: remoteHasM2,
            isBanned: remoteIsBanned,
            isMutedByOwner: remoteIsMuted,
            whatsappNumber: nextWhatsapp,
            svipSettings: {
              ...prev.svipSettings,
              goldenName: remoteSvip >= 2 && remoteSvip <= 7,
            },
          };
        });
      },
      (err) => {
        console.error(`[Firestore] Live own profile listener error for users/${uid}:`, err);
      }
    );

    // 2c. Live Private Account Listener (always reflects authoritative Firestore wallet balance in real time)
    const privDocRef = doc(db, 'users', uid, 'private', 'account');
    const unsubPrivAccount = onSnapshot(
      privDocRef,
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const p = snap.data();
        const remoteCoins = Math.max(0, Number(p.coins ?? 0));
        const remoteDiamonds = Math.max(0, Number(p.diamonds ?? 0));
        const remoteCash = Math.max(0, Number(p.earnedCashPkr ?? 0));
        lastCloudPrivRef.current = {
          coins: remoteCoins,
          diamonds: remoteDiamonds,
          earnedCashPkr: remoteCash,
        };
        setUser((prev) => ({
          ...prev,
          coins: remoteCoins,
          diamonds: remoteDiamonds,
          earnedCashPkr: remoteCash,
          earnedCashUsd: Number((remoteCash / USD_TO_PKR).toFixed(2)),
          ...(typeof p.dailyCheckInDay === 'number' ? { dailyCheckInDay: p.dailyCheckInDay } : {}),
          ...(typeof p.signedToday === 'boolean' ? { signedToday: p.signedToday } : {}),
          ...(typeof p.lastDailyClaimDate === 'string' ? { lastDailyClaimDate: p.lastDailyClaimDate } : {}),
        }));
      },
      (err) => {
        console.error(`[Firestore] Live private wallet listener error for users/${uid}/private/account:`, err);
      }
    );

    // 3. Orders (own orders or all orders if Admin)
    const ordersQ = isAdminUser
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'orders'), where('uid', '==', uid), limit(30));
    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const cloudList: PaymentOrderRecord[] = snap.docs.map((d) => {
          const o = d.data();
          return {
            id: d.id,
            orderId: o.orderId || d.id,
            uid: o.uid,
            mehfilId: o.mehfilId || '',
            userName: o.userName || 'User',
            kind: o.kind,
            method: o.method,
            coins: Number(o.coins || 0),
            pkrAmount: Number(o.pkrAmount || 0),
            accountOrTxId: o.accountOrTxId || '',
            proofUrl: o.proofUrl || undefined,
            status: o.status || 'pending',
            adminNote: o.adminNote || undefined,
            createdAtMs: o.createdAt?.toMillis?.() || Date.now(),
          };
        });
        const cloudIds = new Set(cloudList.map((o) => o.orderId));
        const localOnly = readLocalOrders().filter((o) => !cloudIds.has(o.orderId));
        setOrders([...cloudList, ...localOnly].sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'orders')
    );

    const unsubOfflineLogs = isAdminUser
      ? onSnapshot(
          query(collection(db, 'offlineCoinLogs'), orderBy('createdAt', 'desc'), limit(50)),
          (snap) => {
            setOfflineCoinLogs(
              snap.docs.map((d) => {
                const row = d.data();
                return {
                  id: d.id,
                  userUid: row.userUid || undefined,
                  userId: String(row.userId || ''),
                  userName: String(row.userName || 'User'),
                  userAvatar: row.userAvatar || undefined,
                  pkrAmount: Number(row.pkrAmount || 0),
                  coinsAdded: Number(row.coinsAdded || 0),
                  createdAtMs: row.createdAt?.toMillis?.() || Date.now(),
                };
              })
            );
          },
          (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'offlineCoinLogs')
        )
      : () => {};

    // 4. Push & In-App Notifications
    const notifQ = query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(30));
    const unsubNotifs = onSnapshot(
      notifQ,
      (snap) => {
        const list: AppNotification[] = snap.docs
          .map((d) => {
            const n = d.data();
            return {
              id: d.id,
              notifId: n.notifId || d.id,
              recipientUid: n.recipientUid,
              senderUid: n.senderUid,
              senderName: n.senderName || 'Mehfil Life',
              type: n.type || 'system',
              title: n.title || 'Notification',
              body: n.body || '',
              read: Boolean(n.read),
              createdAtMs: n.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'notifications')
    );

    // 5. 1-to-1 Conversations
    const convQ = query(collection(db, 'conversations'), where('participants', 'array-contains', uid), limit(30));
    const unsubConvs = onSnapshot(
      convQ,
      (snap) => {
        const list: DirectConversationSummary[] = snap.docs
          .map((d) => {
            const c = d.data();
            const participants: string[] = Array.isArray(c.participants) ? c.participants : [];
            const otherUid = participants.find((p) => p !== uid) || uid;
            const names = (c.participantNames || {}) as Record<string, string>;
            const avatars = (c.participantAvatars || {}) as Record<string, string>;
            return {
              convId: c.convId || d.id,
              participants,
              otherUid,
              otherName: names[otherUid] || `User ${otherUid.slice(0, 6)}`,
              otherAvatar: sanitizeImageUrl(avatars[otherUid]) || undefined,
              lastMessage: c.lastMessage || '',
              updatedAtMs: c.updatedAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setDirectConversations(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'conversations')
    );

    // 6. Invites & Automatic 15-Day Commission Settlement
    const invitesQ = query(collection(db, 'invites'), where('inviterUid', '==', uid), limit(50));
    const unsubInvites = onSnapshot(
      invitesQ,
      (snap) => {
        const rows: InvitedFriendRecord[] = [];
        let unclaimedTotal = 0;
        const claimsToSettle: { id: string; nextClaimed: number }[] = [];

        snap.docs.forEach((d) => {
          const inv = d.data();
          const bonus = Number(inv.inviteBonusPkr || 0);
          const comm = Number(inv.commissionEarnedPkr || 0);
          const claimed = Number(inv.claimedByInviterPkr || 0);
          const earned = bonus + comm;
          if (earned > claimed + 0.001) {
            unclaimedTotal += Number((earned - claimed).toFixed(2));
            claimsToSettle.push({ id: d.id, nextClaimed: Number(earned.toFixed(2)) });
          }
          rows.push({
            id: d.id,
            inviteeId: inv.inviteeMehfilId || inv.inviteeUid,
            inviteeName: inv.inviteeName || 'Invited Friend',
            invitedAt: Number(inv.invitedAt || Date.now()),
            expiresAt: Number(inv.expiresAt || Date.now()),
            inviteBonusPkr: bonus,
            totalPurchasesPkr: Number(inv.totalPurchasesPkr || 0),
            commissionEarnedPkr: comm,
          });
        });

        setUser((prev) => {
          const nextCashPkr =
            unclaimedTotal > 0 ? Number(((prev.earnedCashPkr || 0) + unclaimedTotal).toFixed(2)) : prev.earnedCashPkr;
          return {
            ...prev,
            invitedFriends: rows.sort((a, b) => b.invitedAt - a.invitedAt),
            invitedFriendsCount: rows.length,
            earnedCashPkr: nextCashPkr,
            earnedCashUsd: Number((nextCashPkr / USD_TO_PKR).toFixed(2)),
          };
        });

        if (claimsToSettle.length > 0) {
          claimsToSettle.forEach((c) => {
            void updateDoc(doc(db, 'invites', c.id), { claimedByInviterPkr: c.nextClaimed }).catch(() => {});
          });
        }
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'invites')
    );

    // 7. Live Gift Logs, Real Top Gifter Ranking & 1:1 Recipient Diamond Credit
    const claimedGiftsKey = `mehfil_claimed_gifts_${uid}`;
    let claimedGiftsInitialized = false;
    const claimedGiftIds = new Set<string>();
    try {
      const raw = localStorage.getItem(claimedGiftsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((id) => typeof id === 'string' && claimedGiftIds.add(id));
          claimedGiftsInitialized = true;
        }
      }
    } catch {
      // ignore storage errors
    }
    const saveClaimedGifts = () => {
      try {
        localStorage.setItem(claimedGiftsKey, JSON.stringify(Array.from(claimedGiftIds).slice(-300)));
      } catch {
        // ignore storage errors
      }
    };

    const giftsQ = query(collection(db, 'giftLogs'), orderBy('createdAt', 'desc'), limit(30));
    const unsubGifts = onSnapshot(
      giftsQ,
      (snap) => {
        const logs: GiftRecord[] = [];
        const totals = new Map<string, TopGifterEntry>();
        let newlyReceivedDiamonds = 0;
        let latestGiftSender = '';
        let dirtyClaimed = false;
        const myNick = (userRef.current.nickname || '').trim().toLowerCase();
        const myMehfilId = (userRef.current.userId || '').trim();
        const nowMs = Date.now();

        snap.docs.forEach((d) => {
          const g = d.data();
          const coins = Math.max(0, Math.floor(Number(g.coins || 0)));
          const createdAtMs = g.createdAt?.toMillis?.() || nowMs;
          const rec: GiftRecord = {
            id: d.id,
            senderName: g.senderName || 'User',
            recipientName: g.recipientName || 'Host',
            giftName: g.giftName || 'Gift',
            coins,
            quantity: Number(g.quantity || 1),
            roomName: g.roomName || 'Live Room',
            date: g.createdAt?.toDate ? g.createdAt.toDate().toLocaleTimeString() : formatLocalTime(),
          };
          logs.push(rec);

          // Match recipient by UID first, then fallback to mehfilId/nickname for toast alert only.
          // Diamonds themselves are persisted atomically by the server in users/{uid}/private/account.
          const recipientLower = (g.recipientName || '').trim().toLowerCase();
          const isForMe =
            g.senderUid !== uid &&
            coins > 0 &&
            (g.recipientUid === uid ||
              (Boolean(myNick) && recipientLower === myNick) ||
              (Boolean(myMehfilId) && recipientLower === myMehfilId.toLowerCase()));

          if (!claimedGiftsInitialized && nowMs - createdAtMs > 2 * 60 * 1000) {
            if (!claimedGiftIds.has(d.id)) {
              claimedGiftIds.add(d.id);
              dirtyClaimed = true;
            }
          } else if (isForMe && !claimedGiftIds.has(d.id)) {
            claimedGiftIds.add(d.id);
            dirtyClaimed = true;
            newlyReceivedDiamonds += coins;
            latestGiftSender = g.senderName || 'User';
          }

          const key = g.senderMehfilId || g.senderUid || rec.senderName;
          const prev = totals.get(key);
          totals.set(key, {
            userId: key,
            name: rec.senderName,
            totalCoins: (prev?.totalCoins || 0) + coins,
            lastRocketName: g.isRocket ? rec.giftName : prev?.lastRocketName || rec.giftName,
            lastRocketTier: 'Live',
            roomName: rec.roomName,
            updatedAt: rec.date,
          });
        });

        if (!claimedGiftsInitialized) {
          claimedGiftsInitialized = true;
          dirtyClaimed = true;
        }
        if (dirtyClaimed) {
          saveClaimedGifts();
        }
        if (newlyReceivedDiamonds > 0) {
          showToast(
            `+${newlyReceivedDiamonds.toLocaleString()} Diamonds received from ${latestGiftSender}!`
          );
        }

        if (logs.length > 0) {
          const board = Array.from(totals.values()).sort((a, b) => b.totalCoins - a.totalCoins);
          setAdminStore((prev) => ({
            ...prev,
            giftsLog: logs,
            topGifterBoard: board,
          }));
        }
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'giftLogs')
    );

    // 8. Cloud Families Directory & Rankings
    const familiesQ = query(collection(db, 'families'), orderBy('points', 'desc'), limit(30));
    const unsubFamilies = onSnapshot(
      familiesQ,
      (snap) => {
        const list: FamilySummary[] = snap.docs.map((d) => {
          const f = d.data();
          return {
            familyId: f.familyId || d.id,
            name: f.name || 'Mehfil Family',
            ownerUid: f.ownerUid || '',
            ownerName: f.ownerName || 'Leader',
            level: Number(f.level || 1),
            membersCount: Number(f.membersCount || 1),
            points: Number(f.points || 0),
          };
        });
        setFamilies(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'families')
    );

    // 9. Real-time Follow System (Following, Followers, & Mutual Friends)
    const followingQ = query(
      collection(db, 'follows'),
      where('followerUid', '==', uid),
      limit(100)
    );
    const unsubFollowing = onSnapshot(
      followingQ,
      (snap) => {
        const list: FollowRecord[] = snap.docs
          .map((d) => {
            const f = d.data({ serverTimestamps: 'estimate' });
            return {
              followId: f.followId || d.id,
              uid: f.targetUid || '',
              userId: f.targetMehfilId || '',
              name: f.targetName || 'User',
              avatarUrl: sanitizeImageUrl(f.targetAvatar) || undefined,
              createdAtMs: f.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .filter((r) => Boolean(r.uid))
          .filter((r, idx, arr) => arr.findIndex((x) => x.uid === r.uid) === idx)
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudFollowing(list);
        const names = list.map((r) => r.name);
        setUser((prev) => ({
          ...prev,
          followedUserNames: names,
          following: list.length,
        }));
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'follows')
    );

    const followersQ = query(
      collection(db, 'follows'),
      where('targetUid', '==', uid),
      limit(100)
    );
    const unsubFollowers = onSnapshot(
      followersQ,
      (snap) => {
        const list: FollowRecord[] = snap.docs
          .map((d) => {
            const f = d.data({ serverTimestamps: 'estimate' });
            return {
              followId: f.followId || d.id,
              uid: f.followerUid || '',
              userId: f.followerMehfilId || '',
              name: f.followerName || 'User',
              avatarUrl: sanitizeImageUrl(f.followerAvatar) || undefined,
              createdAtMs: f.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .filter((r) => Boolean(r.uid))
          .filter((r, idx, arr) => arr.findIndex((x) => x.uid === r.uid) === idx)
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudFollowers(list);
        setUser((prev) => ({
          ...prev,
          followers: list.length,
        }));
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'follows')
    );

    // 10. Real-time Gift Catalog from Firestore (videos/images served via free Cloudinary CDN)
    const giftCatalogQ = query(collection(db, 'gifts'), limit(50));
    const unsubGiftCatalog = onSnapshot(
      giftCatalogQ,
      (snap) => {
        const list: RoomGift[] = snap.docs
          .map((d) => {
            const g = d.data();
            return {
              id: g.giftId || d.id,
              name: g.name || 'Gift',
              price: Number(g.price || 1),
              icon: g.icon || '🎁',
              tab: (g.tab as RoomGift['tab']) || 'gifts',
              priceScale: 'mehfil' as const,
              category: (g.category as RoomGift['category']) || 'Royal',
              tier: (g.tier as RoomGift['tier']) || 'supreme',
              accent: g.accent || 'from-amber-400 via-yellow-400 to-orange-500',
              subtitle: g.subtitle || undefined,
              durationMs: Number(g.durationMs || 5000),
              videoUrl: typeof g.videoUrl === 'string' && g.videoUrl ? g.videoUrl : undefined,
              imageUrl: typeof g.imageUrl === 'string' && g.imageUrl ? g.imageUrl : undefined,
              thumbnailUrl:
                typeof g.thumbnailUrl === 'string' && g.thumbnailUrl ? g.thumbnailUrl : undefined,
              animationType: (g.animationType as RoomGift['animationType']) || 'effect',
              isEnabled: g.isEnabled !== false,
              createdAt: g.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);
        setCustomGifts(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'gifts')
    );

    // 11. Real-time Custom Profile Frames Catalog from Firestore (Cloudinary CDN links)
    const framesCatalogQ = query(collection(db, 'frames'), limit(50));
    const unsubFramesCatalog = onSnapshot(
      framesCatalogQ,
      (snap) => {
        const list: Array<LuxuryCatalogItem & { isEnabled?: boolean; createdAt?: number }> = snap.docs
          .map((d) => {
            const f = d.data();
            const mediaUrl = typeof f.mediaUrl === 'string' ? f.mediaUrl : '';
            const posterUrl = typeof f.posterUrl === 'string' ? f.posterUrl : undefined;
            const resolvedFrame =
              posterUrl ||
              normalizeCloudinaryFrameUrl(mediaUrl)?.mediaUrl ||
              mediaUrl;
            return {
              id: f.frameId || d.id,
              name: f.name || 'Custom Frame',
              kind: 'frame' as const,
              category: (f.category as LuxuryCategory) || 'Royal',
              priceCoins: Number(f.priceCoins || 0),
              durationDays: Number(f.durationDays || 30),
              effectStyle: 'golden-shine' as const,
              frameImageUrl: resolvedFrame,
              accentGradient: 'from-amber-300 via-yellow-400 to-amber-600',
              borderHex: typeof f.borderHex === 'string' && f.borderHex ? f.borderHex : '#f59e0b',
              glowHex: typeof f.glowHex === 'string' && f.glowHex ? f.glowHex : undefined,
              description: typeof f.description === 'string' && f.description ? f.description : 'Luxury profile DP frame',
              isEnabled: f.isEnabled !== false,
              createdAt: f.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);
        setCustomFrames(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'frames')
    );

    // 12. Real-time Custom Room Themes Catalog from Firestore (Cloudinary CDN links)
    const themesCatalogQ = query(collection(db, 'themes'), limit(50));
    const unsubThemesCatalog = onSnapshot(
      themesCatalogQ,
      (snap) => {
        const list: RoomTheme[] = snap.docs
          .map((d) => {
            const t = d.data();
            const isVideo = t.mediaType === 'video';
            const mediaUrl = typeof t.mediaUrl === 'string' ? t.mediaUrl : '';
            const posterUrl = typeof t.posterUrl === 'string' ? t.posterUrl : undefined;
            return {
              id: t.themeId || d.id,
              name: t.name || 'Custom Theme',
              urduName: typeof t.urduName === 'string' && t.urduName ? t.urduName : t.name || 'تھیم',
              gradient: 'from-[#071321] via-[#10243d] to-[#030912]',
              auroraA: 'rgba(251, 191, 36, 0.35)',
              auroraB: 'rgba(20, 184, 166, 0.30)',
              badge: typeof t.badge === 'string' && t.badge ? t.badge : 'PREMIUM',
              description: typeof t.description === 'string' && t.description ? t.description : 'Exclusive animated room theme',
              ambientType: 'palace' as const,
              micSeatBorder: 'border-amber-400',
              micSeatBg: 'bg-slate-950/65',
              micSeatGlow: 'shadow-[0_0_16px_rgba(251,191,36,0.55)]',
              chatBubbleStyle: 'bg-gradient-to-r from-slate-950/80 via-slate-900/75 to-slate-950/80 border-amber-400/40 text-amber-100',
              giftBtnStyle: 'bg-gradient-to-br from-amber-400 via-yellow-300 to-amber-600 border-amber-200 text-slate-950 shadow-amber-500/50',
              topTitleStyle: 'gold-3d-text drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]',
              backgroundImage: isVideo ? posterUrl : mediaUrl,
              backgroundVideoUrl: isVideo ? mediaUrl : undefined,
              priceCoins: Number(t.priceCoins || 0),
              isEnabled: t.isEnabled !== false,
              createdAt: t.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);
        setCustomThemes(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'themes')
    );

    // 13. Public Greedy Baby config (ON/OFF + Bet Seconds)
    const unsubGreedyConfig = onSnapshot(
      doc(db, 'gameConfig', 'greedyBaby'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setGreedyBabyConfig({
            enabled: d.enabled !== false,
            betSeconds: Math.max(10, Math.min(60, Math.floor(Number(d.betSeconds) || 30))),
          });
        }
      },
      () => {
        // Fallback silently to public server status endpoint if doc not created yet
      }
    );

    // 14. Real-time SVIP Config from Firestore (Custom frames, entries, gifts, titles, medals)
    const unsubSvipConfig = onSnapshot(
      doc(db, 'gameConfig', 'svipConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (d?.tiers && typeof d.tiers === 'object') {
            setAdminSvipConfig((prev) => {
              const merged = { ...prev, ...d.tiers };
              try {
                localStorage.setItem(SVIP_ADMIN_STORAGE_KEY, JSON.stringify(merged));
              } catch {}
              return merged;
            });
          }
        }
      },
      () => {
        // Fallback silently to local storage config
      }
    );

    // 15. Real-time Official Seller Config from Firestore (Bonus %, packages, synced rate, seller records)
    const unsubSellerConfig = onSnapshot(
      doc(db, 'gameConfig', 'sellerConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const bonusPct =
            typeof d?.bonusPercent === 'number' && Number.isFinite(d.bonusPercent)
              ? Math.max(0, Math.min(50, d.bonusPercent))
              : 5;
          const minSellerPkr = Math.max(1, Math.round(Number(d?.minSellerPkr) || 84000));
          const starterPkr = minSellerPkr;
          const proPkr = minSellerPkr;
          const majorPkr = minSellerPkr;
          const syncedRatePkr = Math.max(1, Math.floor(Number(d?.coinRatePkr) || 280));
          const syncedRateCoins = Math.max(1, Math.floor(Number(d?.coinRateCoins) || 600000));
          const rawRecords = d?.sellerRecords && typeof d.sellerRecords === 'object' ? d.sellerRecords : {};
          const sellerRecords: Record<string, SellerTagRecord> = {};
          Object.entries(rawRecords).forEach(([k, val]) => {
            if (val && typeof val === 'object') {
              const rec = val as Record<string, unknown>;
              sellerRecords[k] = {
                depositPkr: Math.max(0, Math.round(Number(rec.depositPkr) || 0)),
                validityMode: rec.validityMode === '30d' ? '30d' : 'permanent',
                assignedAt: Number(rec.assignedAt) || 0,
                expiresAt: Number(rec.expiresAt) || 0,
                note: typeof rec.note === 'string' ? rec.note.slice(0, 120) : '',
              };
            }
          });
          setSellerConfig({
            bonusPercent: bonusPct,
            minSellerPkr,
            starterPkr,
            proPkr,
            majorPkr,
            coinRatePkr: syncedRatePkr,
            coinRateCoins: syncedRateCoins,
            sellerRecords,
          });
          setAdminStore((prev) =>
            prev.coinRatePkr === syncedRatePkr && prev.coinRateCoins === syncedRateCoins
              ? prev
              : {
                  ...prev,
                  coinRatePkr: syncedRatePkr,
                  coinRateCoins: syncedRateCoins,
                }
          );
        }
      },
      () => {
        // Fallback silently if doc not created yet
      }
    );

    return () => {
      unsubRooms();
      unsubUsers();
      unsubMyPubProfile();
      unsubPrivAccount();
      unsubOrders();
      unsubOfflineLogs();
      unsubNotifs();
      unsubConvs();
      unsubInvites();
      unsubGifts();
      unsubFamilies();
      unsubFollowing();
      unsubFollowers();
      unsubGiftCatalog();
      unsubFramesCatalog();
      unsubThemesCatalog();
      unsubGreedyConfig();
      unsubSvipConfig();
      unsubSellerConfig();
    };
  }, [authReady, firebaseUser?.uid]);

  // Real-time Online / Offline Presence Heartbeat in Firestore
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    const userRefDoc = doc(db, 'users', uid);

    const writePresence = (online: boolean) => {
      void updateDoc(userRefDoc, {
        isOnline: online,
        lastSeenAt: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    };

    writePresence(typeof document === 'undefined' ? true : document.visibilityState === 'visible');

    const heartbeat = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        writePresence(true);
      }
    }, 45000);

    const handleVisibility = () => {
      writePresence(document.visibilityState === 'visible');
    };
    const handlePageHide = () => {
      writePresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      writePresence(false);
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  useEffect(() => {
    setDynamicFramesCatalog(customFrames.filter((f) => f.isEnabled !== false));
  }, [customFrames]);

  // Keep authentic follower/following counts synced via server Admin SDK from real follows docs
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || !user.userId) return;
    const nextFollowers = cloudFollowers.length;
    const nextFollowing = cloudFollowing.length;
    const prev = lastSyncedSocialCountsRef.current;
    if (prev && prev.followers === nextFollowers && prev.following === nextFollowing) return;
    const timer = setTimeout(() => {
      lastSyncedSocialCountsRef.current = { followers: nextFollowers, following: nextFollowing };
      void getWalletAuthHeaders().then((headers) => {
        if (!headers) return;
        return fetch('/api/social/sync-follow-counts', {
          method: 'POST',
          headers,
          body: JSON.stringify({}),
        }).catch(() => {});
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, user.profileCompleted, cloudFollowers.length, cloudFollowing.length]);

  // ==================== SERVER SNAPSHOTS (GAME TOP 3, TRANSFERS) ====================
  useEffect(() => {
    fetch('/api/games/leaderboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.topWinners)) {
          setGameTopWinners(data.topWinners);
        }
      })
      .catch(() => {});

    fetch('/api/wallet/transfers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          if (Array.isArray(data.adminSellerTopups)) {
            setAdminSellerTopups(data.adminSellerTopups);
          }
          if (Array.isArray(data.sellerTransfers) && data.sellerTransfers.length > 0) {
            setAdminStore((prev) => {
              const merged = [...data.sellerTransfers];
              (prev.sellerTransactions || []).forEach((st) => {
                if (!merged.some((m) => m.id === st.id)) merged.push(st);
              });
              return { ...prev, sellerTransactions: merged.slice(0, 200) };
            });
          }
        }
      })
      .catch(() => {});
  }, []);

  // Room stay EXP reward (+20 EXP every 60s inside any live room)
  useEffect(() => {
    if (!activeRoom) return;
    const expTimer = setInterval(() => {
      setUser((prev) => {
        const nextExp = prev.exp + 20;
        const stats = getLevelProgress(nextExp);
        return {
          ...prev,
          exp: nextExp,
          level: stats.level,
          nextLevelExp: stats.nextLevelTarget,
        };
      });
    }, 60000);
    return () => clearInterval(expTimer);
  }, [activeRoom?.roomId]);

  // ==================== REAL-TIME WEBSOCKET CONNECTION ====================
  useEffect(() => {
    if (!user.isAuthenticated) return;
    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        const uid = firebaseUser?.uid || userRef.current.userId || 'guest';
        ws.send(JSON.stringify({ type: 'identify', uid }));
        if (activeRoomRef.current?.roomId) {
          ws.send(
            JSON.stringify({
              type: 'room:join',
              roomId: activeRoomRef.current.roomId,
              entry: { name: userRef.current.nickname || 'Guest', level: userRef.current.level },
            })
          );
        }
        if (wsPendingQueueRef.current.length > 0) {
          const pending = [...wsPendingQueueRef.current];
          wsPendingQueueRef.current = [];
          pending.forEach((ev) => {
            try {
              ws.send(JSON.stringify(ev));
            } catch {
              // ignore send error
            }
          });
        }
      };

      ws.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload?.type === 'notify:push') {
            showToast(`🔔 ${payload.title}: ${payload.body}`);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification(payload.title || 'Mehfil Life', { body: payload.body || '' });
            }
          } else if (payload?.type === 'game:leaderboard' && Array.isArray(payload.topWinners)) {
            setGameTopWinners(payload.topWinners);
          } else if (payload?.type === 'greedy:payout') {
            if (typeof payload.coins === 'number') {
              applyServerWalletState({ coins: payload.coins });
            }
            if (Array.isArray(payload.topWinners)) {
              setGameTopWinners(payload.topWinners);
            }
            const rNum = Number(payload.roundNumber || 0);
            if (rNum > 0 && !processedGreedySettledRoundsRef.current.has(rNum)) {
              processedGreedySettledRoundsRef.current.add(rNum);
              const bet = Number(payload.bet || 0);
              const payout = Number(payload.payout || 0);
              const net = Number(payload.net || 0);
              if (bet > 0) {
                const historyItem: GameWinLossEntry = {
                  id: `gm-gb-r-${rNum}`,
                  game: 'GREEDY-BABY',
                  bet,
                  payout,
                  net,
                  label: String(payload.label || `Round #${rNum}`),
                  date: formatLocalTime(),
                };
                setUser((prev) => ({
                  ...prev,
                  gameWinLossHistory: [historyItem, ...(prev.gameWinLossHistory || [])].slice(0, 40),
                }));
                const tx: CoinTransaction = {
                  id: `tx-gb-r-${rNum}`,
                  type: net >= 0 ? 'game-win' : 'game-bet',
                  amountCoins: net,
                  method: 'GREEDY-BABY',
                  status: 'Completed',
                  date: formatLocalTime(),
                  note: `Greedy Baby Round #${rNum}: Bet ${bet.toLocaleString()}, Won ${payout.toLocaleString()} Coins`,
                };
                setAdminStore((prev) => ({
                  ...prev,
                  coinHistory: [tx, ...prev.coinHistory].slice(0, 120),
                }));
              }
            }
          } else if (payload?.type === 'wallet:credit' && payload.record?.id) {
            const txId = String(payload.record.id);
            if (!processedCreditIdsRef.current.has(txId)) {
              processedCreditIdsRef.current.add(txId);
              if (payload.kind === 'admin-seller-topup') {
                setAdminSellerTopups((prev) =>
                  prev.some((r) => r.id === txId) ? prev : [payload.record, ...prev]
                );
              } else if (payload.kind === 'seller-to-user') {
                setAdminStore((prev) => ({
                  ...prev,
                  sellerTransactions: (prev.sellerTransactions || []).some((r) => r.id === txId)
                    ? prev.sellerTransactions
                    : [payload.record, ...(prev.sellerTransactions || [])],
                }));
              }

              const targetId = String(payload.targetUserId || '');
              const myId = userRef.current.userId;
              const coinsDelta = Number(payload.coins || 0);
              if (myId && targetId === myId && coinsDelta > 0) {
                if (!payload.serverPersisted) {
                  setUser((prev) => ({
                    ...prev,
                    coins: prev.coins + coinsDelta,
                    ...(payload.kind === 'admin-seller-topup' ? { isOfficialReseller: true } : {}),
                  }));
                } else if (payload.kind === 'admin-seller-topup') {
                  setUser((prev) => ({ ...prev, isOfficialReseller: true }));
                }
                const receivedTx: CoinTransaction = {
                  id: `rx-${txId}`,
                  type: payload.kind === 'admin-seller-topup' ? 'admin-seller-topup' : 'reseller-received',
                  amountCoins: coinsDelta,
                  pkrAmount: Number(payload.pkrAmount || 0),
                  method: payload.kind === 'admin-seller-topup' ? 'Admin Seller Stock' : 'Official Coin Seller',
                  status: 'Completed',
                  date: formatLocalTime(),
                  note: payload.record.note || `Received +${coinsDelta.toLocaleString()} Coins`,
                };
                setAdminStore((prev) => ({
                  ...prev,
                  coinHistory: [receivedTx, ...prev.coinHistory],
                }));
                showToast(`💰 +${coinsDelta.toLocaleString()} Coins credited to your wallet!`);
              }
            }
          }
          wsHandlersRef.current.forEach((h) => h(payload));
        } catch {
          // ignore malformed ws message
        }
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (!closedByCleanup) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [user.isAuthenticated, firebaseUser?.uid]);

  const sendRoomWsEvent = (event: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(event));
    } else {
      wsPendingQueueRef.current = [...wsPendingQueueRef.current.slice(-24), event];
    }
  };

  const subscribeRoomWs = (handler: (event: Record<string, unknown>) => void) => {
    wsHandlersRef.current.add(handler);
    return () => {
      wsHandlersRef.current.delete(handler);
    };
  };

  // ==================== STRIPE CHECKOUT RETURN VERIFICATION ====================
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('checkout_session_id');
    if (!sessionId || !authReady) return;
    window.history.replaceState({}, '', window.location.pathname);

    fetch(`/api/payments/verify-session?sessionId=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && data?.paid && data?.coins > 0) {
          const now = formatLocalTime();
          setUser((prev) => ({
            ...prev,
            coins: prev.coins + data.coins,
          }));
          recordSvipProgress(data.coins);
          const tx: CoinTransaction = {
            id: `tx-stripe-${Date.now()}`,
            type: 'buy',
            amountCoins: data.coins,
            pkrAmount: data.pkrAmount,
            method: `${data.method} (Stripe Verified)`,
            status: 'Completed',
            date: now,
            note: `Verified Stripe checkout ${data.coins.toLocaleString()} Coins`,
          };
          setAdminStore((prev) => ({ ...prev, coinHistory: [tx, ...prev.coinHistory] }));
          showToast(`✅ Payment verified! +${data.coins.toLocaleString()} Coins added!`);
        } else {
          showToast('Payment could not be verified.');
        }
      })
      .catch(() => {
        showToast('Could not verify payment session.');
      });
  }, [authReady]);

  // ==================== AUTOMATIC ?ref= INVITE LINK CAPTURE ====================
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref')?.trim();
      if (refCode && /^\d{6,10}$/.test(refCode) && refCode !== user.userId) {
        sessionStorage.setItem(REF_CAPTURE_KEY, refCode);
        if (!user.referredByInviterId) {
          const now = Date.now();
          setUser((prev) =>
            prev.referredByInviterId
              ? prev
              : {
                  ...prev,
                  referredByInviterId: refCode,
                  referredAt: now,
                  commissionExpiresAt: now + INVITE_COMMISSION_MS,
                }
          );
        }
      }
    } catch {
      // ignore URL errors
    }
  }, [user.userId, user.referredByInviterId]);

  // Notify cleanly when a 3-hour host cycle finishes ($1.00 = Rs. 280)
  useEffect(() => {
    const current = user.hostCompletedCycles || 0;
    if (current > prevHostCyclesRef.current) {
      showToast('🎉 3 Hours Host Sitting Complete! Server credited $1.00 (Rs. 280)!');
    }
    prevHostCyclesRef.current = current;
  }, [user.hostCompletedCycles]);

  // Server-Authoritative 3-Hour Host Sitting Timer
  const isHostingActiveRoom = Boolean(
    activeRoom &&
      (activeRoom.id === 'my-own-room' ||
        (Boolean(user.userId) && activeRoom.roomId === user.userId) ||
        (user.isOfficialHost &&
          Boolean(user.nickname.trim()) &&
          activeRoom.hostName === user.nickname.trim()))
  );

  useEffect(() => {
    if (!isHostingActiveRoom || !adminStore.hostTimerEnabled) return;
    // Visual 1-second progress tick
    const uiTick = setInterval(() => {
      setUser((prev) => ({
        ...prev,
        hostRoomSeconds: Math.min(HOST_REWARD_SECONDS - 1, (prev.hostRoomSeconds || 0) + 1),
      }));
    }, 1000);

    // Authoritative server heartbeat every 15s (verifies real wall-clock time)
    const serverUid = firebaseUser?.uid || userRef.current.userId || 'host';
    const roomId = activeRoom?.roomId || 'my-own-room';
    const sendHeartbeat = () => {
      fetch('/api/economy/host-heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: serverUid, roomId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.ok) return;
          setUser((prev) => {
            const addedCycles = Number(data.newCycles || 0);
            const addedPkr = Number(data.earnedPkr || 0);
            const nextCashPkr =
              addedPkr > 0 ? Number(((prev.earnedCashPkr || 0) + addedPkr).toFixed(2)) : prev.earnedCashPkr;
            const newRecords: CashEarningRecord[] =
              addedCycles > 0
                ? [
                    {
                      id: `cash-host-${Date.now()}`,
                      type: 'host-3h' as const,
                      title: 'Host Room Sitting (3 Hours Verified)',
                      usdAmount: addedCycles,
                      pkrAmount: addedPkr,
                      date: formatLocalTime(),
                      note: `Server verified ${addedCycles} × 3h host session`,
                    },
                    ...(prev.cashHistory || []),
                  ].slice(0, 60)
                : prev.cashHistory || [];
            return {
              ...prev,
              hostRoomSeconds: Number(data.accumulatedSeconds ?? prev.hostRoomSeconds),
              hostCompletedCycles: (prev.hostCompletedCycles || 0) + addedCycles,
              earnedCashPkr: nextCashPkr,
              earnedCashUsd: Number((nextCashPkr / USD_TO_PKR).toFixed(2)),
              cashHistory: newRecords,
            };
          });
        })
        .catch(() => {
          // keep local tick running if offline briefly
        });
    };
    sendHeartbeat();
    const hbInterval = setInterval(sendHeartbeat, 15000);

    return () => {
      clearInterval(uiTick);
      clearInterval(hbInterval);
    };
  }, [isHostingActiveRoom, activeRoom?.roomId, firebaseUser?.uid, adminStore.hostTimerEnabled]);

  const setActiveTab = (tab: MainTab) => {
    setActiveTabState(tab);
    setSubPage('none');
  };

  const openSubPage = (page: SubPage) => {
    setSubPage(page);
  };

  const goBack = () => {
    if (subPage === 'family-ranking') {
      setSubPage('family');
      return;
    }
    if (subPage === 'buy-coins' || subPage === 'sell-coins') {
      setSubPage('wallet');
      return;
    }
    if (subPage === 'frame-shop' || subPage === 'vehicle-shop' || subPage === 'entry-shop') {
      setSubPage('store');
      return;
    }
    setSubPage('none');
  };

  const pushNotificationToUser = async (
    recipientUid: string,
    type: AppNotification['type'],
    title: string,
    body: string
  ) => {
    if (!recipientUid) return;
    const cleanTitle = safeStr(title, 80) || 'Mehfil Life';
    const cleanBody = safeStr(body, 240) || 'New activity';
    sendRoomWsEvent({
      type: 'notify:push',
      recipientUid,
      notifType: type,
      title: cleanTitle,
      body: cleanBody,
    });

    if (firebaseUser?.emailVerified) {
      const notifId = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'notifications', notifId), {
          notifId,
          recipientUid,
          senderUid: firebaseUser.uid,
          senderName: safeStr(userRef.current.nickname, 48) || 'Mehfil User',
          type,
          title: cleanTitle,
          body: cleanBody,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // non-blocking notification failure
      }
    }
  };

  const markNotificationRead = async (notifId: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'notifications', notifId), { read: true });
      } catch {
        // ignore
      }
    }
  };

  const requestPushPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof Notification === 'undefined') return 'unsupported';
    const perm = await Notification.requestPermission();
    showToast(
      perm === 'granted'
        ? '🔔 Push notifications enabled!'
        : 'Browser notifications blocked — in-app alerts remain active.'
    );
    return perm;
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const claimDailyReward = async () => {
    const todayKey = new Date().toISOString().slice(0, 10);
    if (userRef.current.signedToday && userRef.current.lastDailyClaimDate === todayKey) {
      showToast('You have already signed in today.');
      return;
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      showToast('Please sign in with Google first.');
      return;
    }
    if (walletTxBusyRef.current.has('daily-reward')) return;
    walletTxBusyRef.current.add('daily-reward');
    try {
      const res = await fetch('/api/wallet/daily-reward', { method: 'POST', headers });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.error('[Wallet] claimDailyReward failed:', data);
        showToast(data?.error || 'Could not claim daily reward');
        return;
      }
      applyServerWalletState({
        coins: data.coins,
        exp: data.exp,
        level: data.level,
        nextLevelExp: data.nextLevelExp,
      });
      setUser((prev) => ({
        ...prev,
        dailyCheckInDay: Number(data.dailyCheckInDay || prev.dailyCheckInDay),
        signedToday: true,
        lastDailyClaimDate: String(data.lastDailyClaimDate || todayKey),
      }));
      const gained = Number(data.gainedCoins || 0);
      if (gained > 0) {
        const tx: CoinTransaction = {
          id: `tx-daily-${Date.now()}`,
          type: 'daily',
          amountCoins: gained,
          method: `Daily Reward (Day ${data.dailyCheckInDay})`,
          status: 'Completed',
          date: formatLocalTime(),
          note: `Day ${data.dailyCheckInDay} Check-In (+${gained.toLocaleString()} Coins)`,
        };
        setAdminStore((prev) => ({ ...prev, coinHistory: [tx, ...prev.coinHistory] }));
      }
      showToast(
        data.missedDay
          ? `Streak reset! Day 1 Reward claimed: +${gained.toLocaleString()} Coins (+25 EXP)`
          : `Day ${data.dailyCheckInDay} Reward claimed: +${gained.toLocaleString()} Coins (+25 EXP)`
      );
    } catch (err) {
      console.error('[Wallet] claimDailyReward error:', err);
      showToast('Network error claiming daily reward');
    } finally {
      walletTxBusyRef.current.delete('daily-reward');
    }
  };

  const persistRoomState = async (roomId: string, patch: Record<string, unknown>) => {
    if (!firebaseUser?.emailVerified || !roomId) return;
    const cleanId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    try {
      await updateDoc(doc(db, 'rooms', cleanId), {
        ...stripUndefinedFields(patch),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore local/demo room IDs not yet persisted
    }
  };

  const persistRoomMessage = async (roomId: string, text: string, tag?: string) => {
    if (!firebaseUser?.emailVerified || !roomId || !text.trim()) return;
    const cleanRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const msgId = `rm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'rooms', cleanRoomId, 'messages', msgId), {
        senderUid: firebaseUser.uid,
        senderName: safeStr(userRef.current.nickname, 48) || 'Mehfil User',
        ...(sanitizeImageUrl(userRef.current.avatarUrl)
          ? { senderAvatar: sanitizeImageUrl(userRef.current.avatarUrl) }
          : {}),
        level: Math.max(0, Math.floor(userRef.current.level || 0)),
        text: safeStr(text, 500),
        ...(tag ? { tag: safeStr(tag, 24) } : {}),
        createdAt: serverTimestamp(),
      });
    } catch {
      // room may be local-only or temporarily offline
    }
  };

  const subscribeRoomMessages = (
    roomId: string,
    onMsgs: (
      msgs: Array<{
        id: string;
        sender: string;
        senderId?: string;
        senderAvatar?: string;
        level: number;
        text: string;
        tag?: string;
      }>
    ) => void
  ) => {
    if (!firebaseUser || !roomId) return () => {};
    const cleanRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    let active = true;
    let unsub: (() => void) | null = null;
    void getDoc(doc(db, 'rooms', cleanRoomId))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const q = query(
          collection(db, 'rooms', cleanRoomId, 'messages'),
          orderBy('createdAt', 'asc'),
          limit(60)
        );
        unsub = onSnapshot(
          q,
          (msgSnap) => {
            const list = msgSnap.docs.map((d) => {
              const m = d.data();
              return {
                id: d.id,
                sender: m.senderName || 'User',
                senderId: m.senderUid,
                senderAvatar: sanitizeImageUrl(m.senderAvatar) || undefined,
                level: Number(m.level || 0),
                text: m.text || '',
                tag: m.tag || undefined,
              };
            });
            onMsgs(list);
          },
          () => {}
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      if (unsub) unsub();
    };
  };

  const subscribeRoomSeatSlots = (
    roomId: string,
    onSlots: (slots: RoomSeatSlotRecord[]) => void
  ) => {
    if (!firebaseUser || !roomId) return () => {};
    const cleanRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    let active = true;
    let unsub: (() => void) | null = null;
    void getDoc(doc(db, 'rooms', cleanRoomId))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        unsub = onSnapshot(
          collection(db, 'rooms', cleanRoomId, 'seatSlots'),
          (slotSnap) => {
            const list: RoomSeatSlotRecord[] = slotSnap.docs.map((d) => {
              const s = d.data();
              return {
                slotId: String(s.slotId || d.id),
                occupiedByUid: typeof s.occupiedByUid === 'string' ? s.occupiedByUid : '',
                occupiedBy: typeof s.occupiedBy === 'string' ? s.occupiedBy : '',
                avatar: sanitizeImageUrl(s.avatar) || undefined,
                gender: s.gender === 'Male' || s.gender === 'Female' ? s.gender : undefined,
                isMuted: Boolean(s.isMuted),
                isSpeaking: Boolean(s.isSpeaking),
                locked: Boolean(s.locked),
              };
            });
            onSlots(list);
          },
          () => {}
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      if (unsub) unsub();
    };
  };

  const syncRoomSeatSlot = async (
    roomId: string,
    slotId: string,
    payload: {
      occupiedByUid?: string;
      occupiedBy?: string;
      avatar?: string;
      gender?: 'Male' | 'Female' | '';
      isMuted?: boolean;
      isSpeaking?: boolean;
      locked?: boolean;
    } | null
  ): Promise<boolean> => {
    if (!firebaseUser?.emailVerified || !roomId || !slotId) return true;
    const cleanRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const cleanSlotId = slotId.trim();
    if (!/^(host|[1-9]|1[0-2])$/.test(cleanSlotId)) return false;
    try {
      const roomSnap = await getDoc(doc(db, 'rooms', cleanRoomId));
      if (!roomSnap.exists()) return true;
      const slotRef = doc(db, 'rooms', cleanRoomId, 'seatSlots', cleanSlotId);
      if (payload === null) {
        await deleteDoc(slotRef);
        return true;
      }
      const cleanAvatar = sanitizeImageUrl(payload.avatar);
      const seatDoc: Record<string, unknown> = {
        slotId: cleanSlotId,
        occupiedByUid: safeStr(payload.occupiedByUid ?? '', 128),
        occupiedBy: safeStr(payload.occupiedBy ?? '', 48),
        isMuted: Boolean(payload.isMuted),
        isSpeaking: Boolean(payload.isSpeaking),
        locked: Boolean(payload.locked),
        updatedAt: serverTimestamp(),
      };
      if (cleanAvatar) seatDoc.avatar = cleanAvatar;
      if (payload.gender === 'Male' || payload.gender === 'Female') {
        seatDoc.gender = payload.gender;
      }
      await setDoc(slotRef, seatDoc);
      return true;
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code.includes('permission-denied')) {
        showToast('Only the Host or Owner can manage other users’ seats');
      }
      return false;
    }
  };

  const mapCloudUserDoc = (docId: string, u: Record<string, unknown>): ManagedUser => ({
    id: docId,
    uid: docId,
    userId:
      typeof u.mehfilId === 'string' && /^\d{6,10}$/.test(u.mehfilId.trim())
        ? u.mehfilId.trim()
        : '',
    name: String(u.nickname || 'Mehfil User'),
    gender: u.gender === 'Male' || u.gender === 'Female' ? u.gender : '',
    avatarUrl: sanitizeImageUrl(typeof u.avatarUrl === 'string' ? u.avatarUrl : '') || undefined,
    equippedFrame: typeof u.equippedFrame === 'string' && u.equippedFrame ? u.equippedFrame : null,
    equippedVehicle: typeof u.equippedVehicle === 'string' && u.equippedVehicle ? u.equippedVehicle : null,
    coins: 0,
    diamonds: 0,
    level: Number(u.level || 0),
    vipLevel: Number(u.vipLevel || 0),
    svipLevel: Number(u.svipLevel || 0),
    hasM2: Boolean(u.hasM2),
    isOwner: String(u.mehfilId || '') === OWNER_USER_ID,
    isOfficial: Boolean(u.isOfficial),
    isOfficialHost: Boolean(u.isOfficialHost),
    isOfficialReseller: Boolean(u.isOfficialReseller),
    isBanned: Boolean(u.isBanned),
    isMuted: Boolean(u.isMutedByOwner),
    ownedItemIds: Array.isArray(u.ownedItemIds) ? (u.ownedItemIds as string[]) : [],
    bio: typeof u.bio === 'string' ? u.bio : '',
    country: typeof u.country === 'string' ? u.country : '',
    countryFlag: typeof u.countryFlag === 'string' ? u.countryFlag : '',
    whatsappNumber: typeof u.whatsappNumber === 'string' ? u.whatsappNumber : '',
    followers: Number(u.followers || 0),
    following: Number(u.following || 0),
    visitors: Number(u.visitors || 0),
    isOnline: Boolean(u.isOnline),
    lastSeenAt: typeof u.lastSeenAt === 'number' ? u.lastSeenAt : undefined,
  });

  const mapCloudRoomDoc = (docId: string, r: Record<string, unknown>): LiveRoom => ({
    id: docId,
    roomId: String(r.roomId || docId),
    title: String(r.title || 'Live Room'),
    description: String(r.description || 'Welcome to my room'),
    hostUid: typeof r.hostUid === 'string' ? r.hostUid : undefined,
    hostName: String(r.hostName || 'Host'),
    hostAvatar: sanitizeImageUrl(typeof r.hostAvatar === 'string' ? r.hostAvatar : '') || undefined,
    roomAvatar: sanitizeImageUrl(typeof r.roomAvatar === 'string' ? r.roomAvatar : '') || undefined,
    hostLevel: Number(r.hostLevel || 0),
    hostGender: r.hostGender === 'Male' || r.hostGender === 'Female' ? r.hostGender : undefined,
    hostIsOwner: Boolean(r.hostIsOwner),
    hostIsOfficial: Boolean(r.hostIsOfficial),
    isOfficialRoom: Boolean(r.isOfficialRoom),
    category: (r.category === 'game' || r.category === 'video-music' ? r.category : 'popular'),
    viewers: Math.max(0, Number(r.viewers || 0)),
    isPK: Boolean(r.isPK),
    pkOpponent: typeof r.pkOpponent === 'string' ? r.pkOpponent : undefined,
    pkLeftScore: typeof r.pkLeftScore === 'number' ? r.pkLeftScore : undefined,
    pkRightScore: typeof r.pkRightScore === 'number' ? r.pkRightScore : undefined,
    country: String(r.country || 'Global'),
    countryFlag: String(r.countryFlag || '🌍'),
    roomTag: typeof r.roomTag === 'string' && r.roomTag ? r.roomTag : 'User Room',
    seats: Array.isArray(r.seats) && r.seats.length > 0
      ? (r.seats as LiveRoom['seats'])
      : Array.from({ length: 8 }, (_, idx) => ({ index: idx + 1 })),
    initialChat: [
      { id: 'sys-cloud', sender: 'System', level: 0, text: 'Welcome to Mehfil Life', isSystem: true },
    ],
  });

  const lookupUserOrRoomById = async (rawId: string): Promise<{ user?: ManagedUser; room?: LiveRoom }> => {
    const cleanId = rawId.trim().replace(/\s+/g, '');
    if (!cleanId) return {};
    const result: { user?: ManagedUser; room?: LiveRoom } = {};

    // Check local cache first
    const localUser = adminStore.managedUsers.find((mu) => mu.userId === cleanId || mu.uid === cleanId);
    const localRoom = adminStore.rooms.find((r) => r.roomId === cleanId || r.id === cleanId);
    if (localUser) result.user = localUser;
    if (localRoom) result.room = localRoom;

    if (!firebaseUser) return result;

    try {
      const [userSnap, roomSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), where('mehfilId', '==', cleanId), limit(1))),
        getDoc(doc(db, 'rooms', cleanId)),
      ]);

      if (!userSnap.empty) {
        const d = userSnap.docs[0];
        const foundUser = mapCloudUserDoc(d.id, d.data() as Record<string, unknown>);
        result.user = foundUser;
        if (d.id !== firebaseUser.uid) {
          setAdminStore((prev) => ({
            ...prev,
            managedUsers: prev.managedUsers.some((m) => m.uid === foundUser.uid)
              ? prev.managedUsers.map((m) => (m.uid === foundUser.uid ? foundUser : m))
              : [foundUser, ...prev.managedUsers],
          }));
        }
      }

      if (roomSnap.exists()) {
        const foundRoom = mapCloudRoomDoc(roomSnap.id, roomSnap.data() as Record<string, unknown>);
        result.room = foundRoom;
        setAdminStore((prev) => ({
          ...prev,
          rooms: prev.rooms.some((r) => r.roomId === foundRoom.roomId)
            ? prev.rooms.map((r) => (r.roomId === foundRoom.roomId ? foundRoom : r))
            : [foundRoom, ...prev.rooms],
        }));
      }
    } catch {
      // ignore transient network errors and return local hits
    }

    return result;
  };

  const searchUsersInCloud = async (rawQuery: string): Promise<ManagedUser[]> => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return [];
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser) return [];
    const qLower = trimmed.toLowerCase();
    const digits = trimmed.replace(/\s+/g, '');
    const resultsMap = new Map<string, ManagedUser>();

    adminStore.managedUsers.forEach((mu) => {
      if (
        mu.uid &&
        mu.uid !== activeFbUser.uid &&
        ((mu.userId && mu.userId.toLowerCase().includes(qLower)) ||
          mu.name.toLowerCase().includes(qLower))
      ) {
        resultsMap.set(mu.uid, mu);
      }
    });

    try {
      const queries = [getDocs(query(collection(db, 'users'), limit(250)))];
      if (/^\d{5,12}$/.test(digits)) {
        queries.push(
          getDocs(query(collection(db, 'users'), where('mehfilId', '==', digits), limit(5)))
        );
      }
      const snaps = await Promise.all(queries);
      const discovered: ManagedUser[] = [];
      snaps.forEach((snap) => {
        snap.docs.forEach((d) => {
          if (d.id === activeFbUser.uid) return;
          const mapped = mapCloudUserDoc(d.id, d.data() as Record<string, unknown>);
          const matchesId = Boolean(mapped.userId && mapped.userId.toLowerCase().includes(qLower));
          const matchesName = Boolean(mapped.name && mapped.name.toLowerCase().includes(qLower));
          if (matchesId || matchesName) {
            resultsMap.set(d.id, mapped);
            discovered.push(mapped);
          }
        });
      });
      if (discovered.length > 0) {
        setAdminStore((prev) => {
          const next = [...prev.managedUsers];
          discovered.forEach((du) => {
            const idx = next.findIndex((m) => m.uid === du.uid);
            if (idx >= 0) next[idx] = du;
            else next.unshift(du);
          });
          return { ...prev, managedUsers: next };
        });
      }
    } catch (err) {
      console.error('[Firestore] searchUsersInCloud failed:', err);
    }

    return Array.from(resultsMap.values()).sort((a, b) => {
      const aExact = a.userId === digits || a.name.toLowerCase() === qLower ? 0 : 1;
      const bExact = b.userId === digits || b.name.toLowerCase() === qLower ? 0 : 1;
      return aExact - bExact;
    });
  };

  const openUserProfile = (target: ProfileInspectTarget) => {
    const rawUid = (target.uid || '').trim();
    const rawUserId = (target.userId || '').trim().replace(/\s+/g, '');
    const cleanName = (target.name || '').trim();

    const isNumeric = (v: string) => /^\d{6,10}$/.test(v);
    let cleanUid = rawUid === 'local' ? '' : rawUid;
    let cleanUserId = rawUserId;

    // Never mix numeric mehfilId into uid or Firebase Auth UID into userId
    if (cleanUid && isNumeric(cleanUid)) {
      if (!cleanUserId) cleanUserId = cleanUid;
      cleanUid = '';
    }
    if (cleanUserId && !isNumeric(cleanUserId)) {
      if (!cleanUid && /^[a-zA-Z0-9_-]{16,128}$/.test(cleanUserId)) {
        cleanUid = cleanUserId;
      }
      cleanUserId = '';
    }

    if (!cleanUid && !cleanUserId && !cleanName) {
      console.error('[Profile] openUserProfile ignored: missing uid, userId, and name', target);
      return;
    }

    const normalized: ProfileInspectTarget = {
      ...target,
      uid: cleanUid || undefined,
      userId: cleanUserId || undefined,
      name: cleanName || target.name,
    };

    setProfileStack((prev) => {
      const top = prev[prev.length - 1];
      const sameTop =
        top &&
        ((cleanUid && top.uid === cleanUid) ||
          (cleanUserId && top.userId === cleanUserId && !cleanUid) ||
          (!cleanUid && !cleanUserId && cleanName && top.name === cleanName));
      if (sameTop) {
        return [...prev.slice(0, -1), { ...top, ...normalized }];
      }
      return [...prev, normalized];
    });
  };

  const backUserProfile = () => {
    setProfileStack((prev) => (prev.length > 0 ? prev.slice(0, -1) : []));
  };

  const closeUserProfile = () => {
    setProfileStack([]);
  };

  const requestRoomGiftForUser = (recipientName: string, recipientUid?: string) => {
    setRoomGiftRequest({
      recipientName: recipientName.trim() || 'Room Host',
      recipientUid,
      requestedAt: Date.now(),
    });
  };

  const clearRoomGiftRequest = () => setRoomGiftRequest(null);

  const registerRoomSeatActions = (
    handlers: {
      leaveSeat: (seatLeaveType: 'host' | number) => void;
      removeSeat: (seatRemoveType: 'host' | number, targetName: string) => void;
    } | null
  ) => {
    roomSeatActionsRef.current = handlers;
  };

  const triggerRoomSeatLeave = (seatLeaveType: 'host' | number) => {
    roomSeatActionsRef.current?.leaveSeat(seatLeaveType);
  };

  const triggerRoomSeatRemove = (seatRemoveType: 'host' | number, targetName: string) => {
    roomSeatActionsRef.current?.removeSeat(seatRemoveType, targetName);
  };

  const resolveCloudUserProfile = async (target: {
    uid?: string;
    userId?: string;
    name?: string;
  }): Promise<ManagedUser | null> => {
    const rawUid = (target.uid || '').trim();
    const rawId = (target.userId || '').trim().replace(/\s+/g, '');
    const cleanName = (target.name || '').trim();

    const isNumeric = (v: string) => /^\d{6,10}$/.test(v);
    let cleanUid = rawUid === 'local' ? '' : rawUid;
    let cleanId = rawId;

    // Strictly separate Firebase Auth UID from numeric mehfilId
    if (cleanUid && isNumeric(cleanUid)) {
      if (!cleanId) cleanId = cleanUid;
      cleanUid = '';
    }
    if (cleanId && !isNumeric(cleanId)) {
      if (!cleanUid && /^[a-zA-Z0-9_-]{16,128}$/.test(cleanId)) {
        cleanUid = cleanId;
      }
      cleanId = '';
    }

    if (
      (cleanUid && firebaseUser?.uid === cleanUid) ||
      (cleanId && user.userId && cleanId === user.userId)
    ) {
      const fbUid = firebaseUser?.uid || cleanUid || 'self';
      return {
        id: fbUid,
        uid: firebaseUser?.uid || cleanUid,
        userId: user.userId,
        name: user.nickname.trim() || 'Mehfil User',
        gender: user.gender,
        avatarUrl: user.avatarUrl || undefined,
        equippedFrame: user.equippedFrame,
        equippedVehicle: user.equippedVehicle,
        coins: user.coins,
        diamonds: user.diamonds,
        level: user.level,
        vipLevel: user.vipLevel,
        svipLevel: user.svipLevel,
        hasM2: user.hasM2,
        isOwner: isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified),
        isOfficial: user.isOfficial,
        isOfficialHost: user.isOfficialHost,
        isOfficialReseller: user.isOfficialReseller,
        isBanned: user.isBanned,
        isMuted: user.isMutedByOwner,
        ownedItemIds: user.ownedItemIds,
        bio: user.bio,
        country: user.country,
        countryFlag: user.countryFlag,
        followers: cloudFollowers.length,
        following: cloudFollowing.length,
        visitors: user.visitors,
        isOnline: true,
        lastSeenAt: Date.now(),
      };
    }

    const activeFbUser = auth.currentUser || firebaseUser;
    if (activeFbUser) {
      try {
        if (cleanUid) {
          const docSnap = await getDoc(doc(db, 'users', cleanUid));
          if (docSnap.exists()) {
            const mapped = mapCloudUserDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
            setAdminStore((prev) => ({
              ...prev,
              managedUsers: prev.managedUsers.some((m) => m.uid === mapped.uid)
                ? prev.managedUsers.map((m) => (m.uid === mapped.uid ? mapped : m))
                : [mapped, ...prev.managedUsers],
            }));
            return mapped;
          }
        }
        if (cleanId) {
          const idSnap = await getDocs(
            query(collection(db, 'users'), where('mehfilId', '==', cleanId), limit(1))
          );
          if (!idSnap.empty) {
            const d = idSnap.docs[0];
            const mapped = mapCloudUserDoc(d.id, d.data() as Record<string, unknown>);
            setAdminStore((prev) => ({
              ...prev,
              managedUsers: prev.managedUsers.some((m) => m.uid === mapped.uid)
                ? prev.managedUsers.map((m) => (m.uid === mapped.uid ? mapped : m))
                : [mapped, ...prev.managedUsers],
            }));
            return mapped;
          }
        }
        if (cleanName) {
          const nameSnap = await getDocs(
            query(collection(db, 'users'), where('nickname', '==', cleanName), limit(1))
          );
          if (!nameSnap.empty) {
            const d = nameSnap.docs[0];
            const mapped = mapCloudUserDoc(d.id, d.data() as Record<string, unknown>);
            setAdminStore((prev) => ({
              ...prev,
              managedUsers: prev.managedUsers.some((m) => m.uid === mapped.uid)
                ? prev.managedUsers.map((m) => (m.uid === mapped.uid ? mapped : m))
                : [mapped, ...prev.managedUsers],
            }));
            return mapped;
          }
        }
      } catch (err) {
        console.error('[Profile] resolveCloudUserProfile Firestore error:', err, {
          cleanUid,
          cleanId,
          cleanName,
        });
      }
    } else {
      console.warn('[Profile] resolveCloudUserProfile skipped Firestore: not signed in', {
        cleanUid,
        cleanId,
        cleanName,
      });
    }

    const cached =
      (cleanUid ? adminStore.managedUsers.find((mu) => mu.uid === cleanUid || mu.id === cleanUid) : undefined) ||
      (cleanId ? adminStore.managedUsers.find((mu) => mu.userId === cleanId) : undefined) ||
      (cleanName
        ? adminStore.managedUsers.find((mu) => mu.name.toLowerCase() === cleanName.toLowerCase())
        : undefined);
    if (!cached) {
      console.warn('[Profile] User profile not found in Firestore or local cache', {
        cleanUid,
        cleanId,
        cleanName,
      });
    }
    return cached || null;
  };

  const enterFoundRoom = (found: LiveRoom) => {
    setActiveRoom({ ...found, viewers: (found.viewers || 0) + 1 });
    setAdminStore((prev) => ({
      ...prev,
      rooms: prev.rooms.some((r) => r.roomId === found.roomId)
        ? prev.rooms.map((r) =>
            r.roomId === found.roomId ? { ...r, viewers: (r.viewers || 0) + 1 } : r
          )
        : [{ ...found, viewers: (found.viewers || 0) + 1 }, ...prev.rooms],
    }));
    void persistRoomState(found.roomId, { viewers: increment(1) });
    setUser((prev) => ({
      ...prev,
      recentRoomIds: [found.roomId, ...prev.recentRoomIds.filter((id) => id !== found.roomId && id !== found.id)].slice(0, 12),
    }));
    sendRoomWsEvent({
      type: 'room:join',
      roomId: found.roomId,
      entry: { name: user.nickname || 'Guest', level: user.level },
    });
  };

  const joinRoom = (roomId: string) => {
    if (user.isBanned) {
      showToast('Your account is currently banned by Owner');
      return;
    }
    const cleanId = roomId.trim();
    if (user.userId && cleanId === user.userId) {
      const ownLocal = adminStore.rooms.find(
        (r) => r.roomId === user.userId || (firebaseUser?.uid && r.hostUid === firebaseUser.uid)
      );
      if (!ownLocal) {
        openMyOwnRoom();
        return;
      }
    }
    const found = adminStore.rooms.find((r) => r.id === cleanId || r.roomId === cleanId);
    if (found) {
      enterFoundRoom(found);
      return;
    }
    // Lookup Room ID directly from Firebase (or matching User ID since User ID = Room ID)
    void lookupUserOrRoomById(cleanId).then(({ room, user: matchedUser }) => {
      if (room) {
        enterFoundRoom(room);
        return;
      }
      if (matchedUser) {
        const synthesizedRoom: LiveRoom = {
          id: matchedUser.userId,
          roomId: matchedUser.userId,
          title: `${matchedUser.name}'s Room`,
          description: matchedUser.bio || 'Welcome to my room',
          hostUid: matchedUser.uid,
          hostName: matchedUser.name,
          hostAvatar: matchedUser.avatarUrl,
          roomAvatar: matchedUser.avatarUrl,
          hostLevel: matchedUser.level,
          hostGender: matchedUser.gender || undefined,
          hostIsOwner: matchedUser.isOwner,
          hostIsOfficial: matchedUser.isOfficial,
          isOfficialRoom: matchedUser.isOfficial || matchedUser.isOwner,
          category: 'popular',
          viewers: 1,
          isPK: false,
          country: matchedUser.country || 'Global',
          countryFlag: matchedUser.countryFlag || '🌍',
          roomTag: matchedUser.isOwner ? 'Official Owner' : 'User Room',
          seats: Array.from({ length: 8 }, (_, idx) =>
            idx === 0
              ? {
                  index: 1,
                  occupiedBy: matchedUser.name,
                  ...(matchedUser.avatarUrl ? { avatar: matchedUser.avatarUrl } : {}),
                  ...(matchedUser.gender ? { gender: matchedUser.gender } : {}),
                  isSpeaking: false,
                }
              : { index: idx + 1 }
          ),
          initialChat: [
            { id: 'sys-user-room', sender: 'System', level: 0, text: `Joined ${matchedUser.name}'s room (ID: ${matchedUser.userId})`, isSystem: true },
          ],
        };
        setActiveRoom(synthesizedRoom);
        setUser((prev) => ({
          ...prev,
          recentRoomIds: [synthesizedRoom.roomId, ...prev.recentRoomIds.filter((id) => id !== synthesizedRoom.roomId)].slice(0, 12),
        }));
        sendRoomWsEvent({
          type: 'room:join',
          roomId: synthesizedRoom.roomId,
          entry: { name: user.nickname || 'Guest', level: user.level },
        });
        return;
      }
      showToast(`No room found for ID: ${cleanId}`);
    });
  };

  const openMyOwnRoom = () => {
    if (user.isBanned) {
      showToast('Your account is currently banned by Owner');
      return;
    }
    const myRoomId =
      user.userId && /^\d{6,10}$/.test(user.userId) ? user.userId : allocateUniqueRoomIdSync();
    const existingOwnRoom = adminStore.rooms.find(
      (r) =>
        r.roomId === myRoomId ||
        (firebaseUser?.uid && r.hostUid === firebaseUser.uid)
    );
    if (existingOwnRoom && existingOwnRoom.roomId === myRoomId) {
      joinRoom(existingOwnRoom.roomId);
      return;
    }

    const isVerifiedOwner = isVerifiedOwnerIdentity(
      firebaseUser?.email,
      user.userId,
      firebaseUser?.emailVerified
    );
    const hostDisplay = user.nickname.trim() || (isVerifiedOwner ? 'Mehfil Owner' : 'Host');
    const roomIdStr = myRoomId;
    const userAvatar = sanitizeImageUrl(user.avatarUrl) || undefined;
    const myRoom: LiveRoom = {
      id: roomIdStr,
      roomId: roomIdStr,
      title: user.nickname.trim() ? `${user.nickname.trim()}'s Room` : 'My Live Room',
      description: 'Welcome to my room',
      hostUid: firebaseUser?.uid,
      hostName: hostDisplay,
      hostAvatar: userAvatar,
      roomAvatar: userAvatar,
      hostLevel: user.level,
      hostGender: user.gender || undefined,
      hostIsOwner: isVerifiedOwner,
      hostIsOfficial: user.isOfficial,
      isOfficialRoom: user.isOfficial || isVerifiedOwner,
      category: 'popular',
      viewers: 1,
      isPK: false,
      country: user.country || 'Global',
      countryFlag: user.countryFlag || '🌍',
      roomTag: isVerifiedOwner ? 'Official Owner' : 'My Room',
      seats: Array.from({ length: 8 }, (_, idx) => {
        if (idx !== 0) return { index: idx + 1 };
        return {
          index: 1,
          occupiedBy: hostDisplay,
          ...(userAvatar ? { avatar: userAvatar } : {}),
          ...(user.gender ? { gender: user.gender } : {}),
          isSpeaking: true,
        };
      }),
      initialChat: [
        { id: 'sys-own', sender: 'System', level: 0, text: 'Welcome to Mehfil Life', isSystem: true },
      ],
    };

    const persistOwnRoom = async () => {
      if (firebaseUser?.emailVerified) {
        try {
          const existingDoc = await getDoc(doc(db, 'rooms', roomIdStr));
          if (existingDoc.exists() && existingDoc.data()?.hostUid === firebaseUser.uid) {
            await updateDoc(doc(db, 'rooms', roomIdStr), {
              hostName: safeStr(hostDisplay, 48) || 'Host',
              hostAvatar: sanitizeImageUrl(user.avatarUrl),
              roomAvatar: sanitizeImageUrl(user.avatarUrl),
              hostLevel: user.level || 0,
              viewers: 1,
              updatedAt: serverTimestamp(),
            });
            return;
          }
          await setDoc(
            doc(db, 'rooms', roomIdStr),
            stripUndefinedFields({
              roomId: roomIdStr,
              title: safeStr(myRoom.title, 64) || 'My Live Room',
              description: safeStr(myRoom.description, 200),
              hostUid: firebaseUser.uid,
              hostName: safeStr(hostDisplay, 48) || 'Host',
              hostAvatar: sanitizeImageUrl(user.avatarUrl),
              roomAvatar: sanitizeImageUrl(user.avatarUrl),
              hostLevel: user.level || 0,
              hostGender: user.gender || '',
              hostIsOwner: Boolean(isVerifiedOwner),
              hostIsOfficial: Boolean(user.isOfficial),
              isOfficialRoom: Boolean(user.isOfficial || isVerifiedOwner),
              roomTag: safeStr(myRoom.roomTag, 32),
              category: 'popular',
              viewers: 1,
              isPK: false,
              country: safeStr(myRoom.country, 64),
              countryFlag: safeStr(myRoom.countryFlag, 16),
              seats: sanitizeRoomSeats(myRoom.seats),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } catch {
          // ignore serialization or offline error
        }
      }
    };

    void persistOwnRoom();
    setAdminStore((prev) => ({
      ...prev,
      rooms: [myRoom, ...prev.rooms.filter((r) => r.roomId !== roomIdStr)],
    }));
    setUser((prev) => ({
      ...prev,
      recentRoomIds: [myRoom.roomId, ...prev.recentRoomIds.filter((id) => id !== myRoom.roomId)].slice(0, 12),
    }));
    setActiveRoom(myRoom);
    sendRoomWsEvent({ type: 'room:join', roomId: myRoom.roomId });
  };

  const leaveRoom = () => {
    if (activeRoom) {
      const nextCount = Math.max(0, (activeRoom.viewers || 1) - 1);
      if ((activeRoom.viewers || 0) >= 1) {
        void persistRoomState(activeRoom.roomId, { viewers: increment(-1) });
      }
      setAdminStore((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => (r.roomId === activeRoom.roomId ? { ...r, viewers: nextCount } : r)),
      }));
    }
    sendRoomWsEvent({ type: 'room:leave' });
    setProfileStack([]);
    setRoomGiftRequest(null);
    setActiveRoom(null);
  };

  const toggleFollowRoom = (roomId: string) => {
    const exists = user.followedRoomIds.includes(roomId);
    setUser((prev) => {
      const next = prev.followedRoomIds.includes(roomId)
        ? prev.followedRoomIds.filter((id) => id !== roomId)
        : [roomId, ...prev.followedRoomIds];
      return { ...prev, followedRoomIds: next };
    });
    showToast(exists ? 'Unfollowed room' : 'Room followed');
  };

  const toggleFollowUser = async (
    hostName: string,
    targetMeta?: { uid?: string; userId?: string; avatarUrl?: string }
  ): Promise<boolean> => {
    let activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser?.uid || !activeFbUser.emailVerified) {
      await signInWithGoogle();
      activeFbUser = auth.currentUser;
      if (!activeFbUser?.uid || !activeFbUser.emailVerified) {
        showToast('Sign in with Google to follow users');
        return false;
      }
    }

    const cleanName = safeStr(hostName, 48) || 'User';
    const matchedManaged = adminStore.managedUsers.find(
      (u) =>
        (targetMeta?.uid && u.uid === targetMeta.uid) ||
        (targetMeta?.userId && u.userId === targetMeta.userId) ||
        u.name === hostName
    );
    const matchedFollower = cloudFollowers.find(
      (f) =>
        (targetMeta?.uid && f.uid === targetMeta.uid) ||
        (targetMeta?.userId && f.userId === targetMeta.userId) ||
        f.name === hostName
    );
    const matchedFollowing = cloudFollowing.find(
      (f) =>
        (targetMeta?.uid && f.uid === targetMeta.uid) ||
        (targetMeta?.userId && f.userId === targetMeta.userId) ||
        f.name === hostName
    );
    const matchedRoom = adminStore.rooms.find(
      (r) =>
        (targetMeta?.uid && r.hostUid === targetMeta.uid) ||
        (targetMeta?.userId && r.roomId === targetMeta.userId) ||
        r.hostName === hostName
    );

    let targetUid =
      targetMeta?.uid ||
      matchedManaged?.uid ||
      matchedFollower?.uid ||
      matchedFollowing?.uid ||
      matchedRoom?.hostUid ||
      '';
    let targetMehfilId =
      targetMeta?.userId ||
      matchedManaged?.userId ||
      matchedFollower?.userId ||
      matchedFollowing?.userId ||
      matchedRoom?.roomId ||
      '';
    let resolvedName =
      safeStr(
        matchedManaged?.name ||
          matchedFollowing?.name ||
          matchedFollower?.name ||
          matchedRoom?.hostName ||
          cleanName,
        48
      ) || 'User';
    let targetAvatar =
      targetMeta?.avatarUrl ||
      matchedManaged?.avatarUrl ||
      matchedFollower?.avatarUrl ||
      matchedFollowing?.avatarUrl ||
      matchedRoom?.hostAvatar ||
      '';

    // Async cloud lookup if caller lacked uid (e.g., LiveRoom card or external ID)
    if (!targetUid && targetMehfilId) {
      const lookup = await lookupUserOrRoomById(targetMehfilId);
      if (lookup.user?.uid) {
        targetUid = lookup.user.uid;
        targetMehfilId = lookup.user.userId || targetMehfilId;
        resolvedName = safeStr(lookup.user.name, 48) || resolvedName;
        targetAvatar = lookup.user.avatarUrl || targetAvatar;
      } else if (lookup.room?.hostUid) {
        targetUid = lookup.room.hostUid;
        targetMehfilId = lookup.room.roomId || targetMehfilId;
        resolvedName = safeStr(lookup.room.hostName, 48) || resolvedName;
        targetAvatar = lookup.room.hostAvatar || targetAvatar;
      }
    }

    if (!targetUid && cleanName && cleanName !== 'User') {
      try {
        const nameSnap = await getDocs(
          query(collection(db, 'users'), where('nickname', '==', cleanName), limit(1))
        );
        if (!nameSnap.empty) {
          const d = nameSnap.docs[0];
          const foundUser = mapCloudUserDoc(d.id, d.data() as Record<string, unknown>);
          targetUid = foundUser.uid || d.id;
          targetMehfilId = foundUser.userId || targetMehfilId;
          resolvedName = safeStr(foundUser.name, 48) || resolvedName;
          targetAvatar = foundUser.avatarUrl || targetAvatar;
        }
      } catch {
        // ignore lookup failure and let guard below report clearly
      }
    }

    if (!targetUid) {
      showToast('User Firebase account par nahi mila');
      return false;
    }

    if (targetUid === activeFbUser.uid) {
      showToast('You cannot follow yourself');
      return false;
    }

    const followId = `${activeFbUser.uid}_${targetUid}`;
    const isAlreadyFollowing = cloudFollowing.some((f) => f.uid === targetUid);
    const prevFollowing = cloudFollowing;
    const currentUser = userRef.current;

    if (isAlreadyFollowing) {
      const nextList = prevFollowing.filter((f) => f.uid !== targetUid);
      setCloudFollowing(nextList);
      setUser((prev) => ({
        ...prev,
        followedUserNames: nextList.map((r) => r.name),
        following: nextList.length,
      }));
      try {
        await deleteDoc(doc(db, 'follows', followId));
        void getWalletAuthHeaders().then((headers) => {
          if (!headers) return;
          return fetch('/api/social/sync-follow-counts', {
            method: 'POST',
            headers,
            body: JSON.stringify({ targetUid }),
          }).catch(() => {});
        });
        showToast(`Unfollowed ${resolvedName}`);
        return true;
      } catch (err) {
        setCloudFollowing(prevFollowing);
        setUser((prev) => ({
          ...prev,
          followedUserNames: prevFollowing.map((r) => r.name),
          following: prevFollowing.length,
        }));
        handleFirestoreError(err, OperationType.DELETE, `follows/${followId}`);
        return false;
      }
    } else {
      // Ensure follower and target profiles both have complete name, photo, and Mehfil ID
      let finalFollowerId = safeStr(currentUser.userId, 16);
      let finalFollowerName =
        safeStr(currentUser.nickname || activeFbUser.displayName || 'Mehfil User', 48) ||
        'Mehfil User';
      let finalFollowerAvatar = sanitizeImageUrl(currentUser.avatarUrl || activeFbUser.photoURL);

      if (!finalFollowerId || finalFollowerName === 'Mehfil User') {
        try {
          const selfSnap = await getDoc(doc(db, 'users', activeFbUser.uid));
          if (selfSnap.exists()) {
            const sd = selfSnap.data();
            finalFollowerId = safeStr(sd.mehfilId, 16) || finalFollowerId;
            finalFollowerName = safeStr(sd.nickname, 48) || finalFollowerName;
            finalFollowerAvatar = sanitizeImageUrl(sd.avatarUrl) || finalFollowerAvatar;
          }
        } catch {
          // keep fallback values
        }
      }

      if (!targetMehfilId || targetMehfilId === targetUid || !targetAvatar) {
        try {
          const targetSnap = await getDoc(doc(db, 'users', targetUid));
          if (targetSnap.exists()) {
            const td = targetSnap.data();
            targetMehfilId = safeStr(td.mehfilId, 16) || targetMehfilId;
            resolvedName = safeStr(td.nickname, 48) || resolvedName;
            targetAvatar = sanitizeImageUrl(td.avatarUrl) || targetAvatar;
          }
        } catch {
          // keep resolved values
        }
      }
      const cleanTargetId = targetMehfilId === targetUid ? '' : safeStr(targetMehfilId, 16);

      const isMutual = cloudFollowers.some((f) => f.uid === targetUid);
      const optimisticRecord: FollowRecord = {
        followId,
        uid: targetUid,
        userId: cleanTargetId,
        name: resolvedName,
        avatarUrl: sanitizeImageUrl(targetAvatar) || undefined,
        createdAtMs: Date.now(),
      };
      const nextList = prevFollowing.some((f) => f.uid === targetUid)
        ? prevFollowing
        : [optimisticRecord, ...prevFollowing];
      setCloudFollowing(nextList);
      setUser((prev) => ({
        ...prev,
        followedUserNames: nextList.map((r) => r.name),
        following: nextList.length,
      }));
      try {
        await setDoc(doc(db, 'follows', followId), {
          followId,
          followerUid: activeFbUser.uid,
          followerMehfilId: finalFollowerId,
          followerName: finalFollowerName,
          followerAvatar: finalFollowerAvatar,
          targetUid,
          targetMehfilId: cleanTargetId,
          targetName: resolvedName,
          targetAvatar: sanitizeImageUrl(targetAvatar),
          createdAt: serverTimestamp(),
        });
        void getWalletAuthHeaders().then((headers) => {
          if (!headers) return;
          return fetch('/api/social/sync-follow-counts', {
            method: 'POST',
            headers,
            body: JSON.stringify({ targetUid }),
          }).catch(() => {});
        });
        showToast(
          isMutual ? `You & ${resolvedName} are now Friends!` : `Followed ${resolvedName}`
        );
        void pushNotificationToUser(
          targetUid,
          'friend',
          isMutual ? 'New Friend Match!' : 'New Follower',
          isMutual
            ? `${finalFollowerName} followed you back! You are now Friends.`
            : `${finalFollowerName} started following you. Follow back to become Friends!`
        ).catch(() => {});
        return true;
      } catch (err) {
        setCloudFollowing(prevFollowing);
        setUser((prev) => ({
          ...prev,
          followedUserNames: prevFollowing.map((r) => r.name),
          following: prevFollowing.length,
        }));
        handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
        return false;
      }
    }
  };

  const subscribeUserFollowGraph = (
    targetUid: string,
    onUpdate: (graph: { followers: FollowRecord[]; following: FollowRecord[] }) => void
  ) => {
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser || !targetUid) {
      onUpdate({ followers: [], following: [] });
      return () => {};
    }
    let currentFollowers: FollowRecord[] = [];
    let currentFollowing: FollowRecord[] = [];

    const followersQ = query(
      collection(db, 'follows'),
      where('targetUid', '==', targetUid),
      limit(100)
    );
    const followingQ = query(
      collection(db, 'follows'),
      where('followerUid', '==', targetUid),
      limit(100)
    );

    const unsubFers = onSnapshot(
      followersQ,
      (snap) => {
        currentFollowers = snap.docs
          .map((d) => {
            const f = d.data({ serverTimestamps: 'estimate' });
            return {
              followId: f.followId || d.id,
              uid: f.followerUid || '',
              userId: f.followerMehfilId || '',
              name: f.followerName || 'User',
              avatarUrl: sanitizeImageUrl(f.followerAvatar) || undefined,
              createdAtMs: f.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .filter((r) => Boolean(r.uid))
          .filter((r, idx, arr) => arr.findIndex((x) => x.uid === r.uid) === idx)
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        onUpdate({ followers: currentFollowers, following: currentFollowing });
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'follows')
    );

    const unsubFing = onSnapshot(
      followingQ,
      (snap) => {
        currentFollowing = snap.docs
          .map((d) => {
            const f = d.data({ serverTimestamps: 'estimate' });
            return {
              followId: f.followId || d.id,
              uid: f.targetUid || '',
              userId: f.targetMehfilId || '',
              name: f.targetName || 'User',
              avatarUrl: sanitizeImageUrl(f.targetAvatar) || undefined,
              createdAtMs: f.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .filter((r) => Boolean(r.uid))
          .filter((r, idx, arr) => arr.findIndex((x) => x.uid === r.uid) === idx)
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        onUpdate({ followers: currentFollowers, following: currentFollowing });
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, 'follows')
    );

    return () => {
      unsubFers();
      unsubFing();
    };
  };

  const createRoom = (title: string, category: LiveRoom['category'] = 'popular', roomAvatar?: string) => {
    if (user.isBanned) {
      showToast('Account banned by Owner');
      return;
    }
    const cleanTitle = safeStr(title, 64);
    if (!cleanTitle) {
      showToast('Please enter a Room Name');
      return;
    }
    const isVerifiedOwner = isVerifiedOwnerIdentity(
      firebaseUser?.email,
      user.userId,
      firebaseUser?.emailVerified
    );
    const hostDisplay = user.nickname.trim() || (isVerifiedOwner ? 'Mehfil Owner' : 'Host');
    const roomIdStr =
      user.userId && /^\d{6,10}$/.test(user.userId) ? user.userId : allocateUniqueRoomIdSync();
    const cleanHostAvatar = sanitizeImageUrl(user.avatarUrl) || undefined;
    const cleanRoomAvatar = sanitizeImageUrl(roomAvatar) || cleanHostAvatar;
    const newRoom: LiveRoom = {
      id: roomIdStr,
      roomId: roomIdStr,
      title: cleanTitle,
      description: 'Welcome to my room',
      hostUid: firebaseUser?.uid,
      hostName: hostDisplay,
      hostAvatar: cleanHostAvatar,
      roomAvatar: cleanRoomAvatar,
      hostLevel: user.level,
      hostGender: user.gender || undefined,
      hostIsOwner: isVerifiedOwner,
      hostIsOfficial: user.isOfficial,
      isOfficialRoom: user.isOfficial || isVerifiedOwner,
      category,
      viewers: 1,
      isPK: false,
      country: user.country || 'Global',
      countryFlag: user.countryFlag || '🌍',
      roomTag: category === 'game' ? 'Game' : category === 'video-music' ? 'Video/Music' : 'Popular',
      seats: Array.from({ length: 8 }, (_, idx) => {
        if (idx !== 0) return { index: idx + 1 };
        return {
          index: 1,
          occupiedBy: hostDisplay,
          ...(cleanHostAvatar ? { avatar: cleanHostAvatar } : {}),
          ...(user.gender ? { gender: user.gender } : {}),
          isSpeaking: true,
        };
      }),
      initialChat: [
        { id: 'sys-1', sender: 'System', level: 0, text: 'Welcome to Mehfil Life', isSystem: true },
      ],
    };

    const persistCreatedRoom = async () => {
      const finalRoomId = roomIdStr;
      if (firebaseUser?.emailVerified) {
        try {
          const existingDoc = await getDoc(doc(db, 'rooms', finalRoomId));
          if (existingDoc.exists() && existingDoc.data()?.hostUid === firebaseUser.uid) {
            await updateDoc(doc(db, 'rooms', finalRoomId), {
              title: cleanTitle,
              hostName: safeStr(hostDisplay, 48) || 'Host',
              hostAvatar: cleanHostAvatar || '',
              roomAvatar: cleanRoomAvatar || '',
              category: category || 'popular',
              updatedAt: serverTimestamp(),
            });
            return;
          }
          await setDoc(
            doc(db, 'rooms', finalRoomId),
            stripUndefinedFields({
              roomId: finalRoomId,
              title: cleanTitle,
              description: 'Welcome to my room',
              hostUid: firebaseUser.uid,
              hostName: safeStr(hostDisplay, 48) || 'Host',
              hostAvatar: cleanHostAvatar || '',
              roomAvatar: cleanRoomAvatar || '',
              hostLevel: user.level || 0,
              hostGender: user.gender || '',
              hostIsOwner: Boolean(isVerifiedOwner),
              hostIsOfficial: Boolean(user.isOfficial),
              isOfficialRoom: Boolean(user.isOfficial || isVerifiedOwner),
              roomTag: safeStr(newRoom.roomTag, 32),
              category: category || 'popular',
              viewers: 1,
              isPK: false,
              country: safeStr(newRoom.country, 64),
              countryFlag: safeStr(newRoom.countryFlag, 16),
              seats: sanitizeRoomSeats(newRoom.seats),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreSnapshotError(err, OperationType.CREATE, `rooms/${finalRoomId}`);
        }
      }
    };

    void persistCreatedRoom();
    setAdminStore((prev) => ({ ...prev, rooms: [newRoom, ...prev.rooms] }));
    setUser((prev) => ({
      ...prev,
      recentRoomIds: [newRoom.roomId, ...prev.recentRoomIds.filter((id) => id !== newRoom.roomId)].slice(0, 12),
    }));
    setActiveRoom(newRoom);
    sendRoomWsEvent({ type: 'room:join', roomId: roomIdStr });
    showToast(`Live Room Created! Room ID: ${roomIdStr}`);
  };

  const updateRoomDetails = (roomId: string, patch: { title?: string; roomAvatar?: string }) => {
    const cleanTitle = patch.title !== undefined ? safeStr(patch.title, 64) : undefined;
    const cleanAvatar =
      patch.roomAvatar !== undefined
        ? patch.roomAvatar === ''
          ? ''
          : sanitizeImageUrl(patch.roomAvatar)
        : undefined;
    setActiveRoom((prev) =>
      prev && (prev.roomId === roomId || prev.id === roomId)
        ? {
            ...prev,
            ...(cleanTitle ? { title: cleanTitle } : {}),
            ...(cleanAvatar !== undefined ? { roomAvatar: cleanAvatar || undefined } : {}),
          }
        : prev
    );
    setAdminStore((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.roomId === roomId || r.id === roomId
          ? {
              ...r,
              ...(cleanTitle ? { title: cleanTitle } : {}),
              ...(cleanAvatar !== undefined ? { roomAvatar: cleanAvatar || undefined } : {}),
            }
          : r
      ),
    }));
    const cloudPatch: Record<string, unknown> = {};
    if (cleanTitle) cloudPatch.title = cleanTitle;
    if (cleanAvatar !== undefined) cloudPatch.roomAvatar = cleanAvatar;
    if (Object.keys(cloudPatch).length > 0) {
      void persistRoomState(roomId, cloudPatch);
    }
  };

  const markThreadRead = (threadId: string) => {
    setMessages((prev) => prev.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)));
  };

  const sendMessageToThread = (threadId: string, text: string, imageUrl?: string) => {
    if (!text.trim() && !imageUrl) return;
    const now = formatLocalTime();
    setMessages((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          preview: text.trim() || '📷 Photo',
          previewKind: imageUrl ? 'image' : 'text',
          timeLabel: now,
          unread: 0,
          messages: [
            ...t.messages,
            { id: `u-${Date.now()}`, fromMe: true, text: text.trim(), imageUrl, time: now },
          ],
        };
      })
    );
  };

  const openSellerChat = (sellerName: string) => {
    const matchedUser = adminStore.managedUsers.find(
      (u) => u.name === sellerName || u.userId === sellerName
    );
    if (matchedUser?.uid && (auth.currentUser?.emailVerified || firebaseUser?.emailVerified)) {
      void openDirectConversation(matchedUser.uid, matchedUser.name, matchedUser.avatarUrl, {
        mehfilId: matchedUser.userId,
        isOfficial: matchedUser.isOfficial,
        isOfficialReseller: matchedUser.isOfficialReseller,
        isOnline: matchedUser.isOnline,
        lastSeenAt: matchedUser.lastSeenAt,
      }).then((convId) => {
        if (convId) {
          setActiveTab('message');
        }
      });
      return;
    }
    showToast('Please sign in with Google to start live chat with seller');
  };

  // ==================== REAL 1-TO-1 FIRESTORE DIRECT CHAT ====================
  const openDirectConversation = async (
    targetUid: string,
    targetName: string,
    targetAvatar?: string,
    targetMeta?: {
      mehfilId?: string;
      isOfficial?: boolean;
      isOfficialReseller?: boolean;
      isOnline?: boolean;
      lastSeenAt?: number;
    }
  ): Promise<string | null> => {
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser?.uid || !activeFbUser.emailVerified) {
      showToast('Sign in with Google to use real 2-way chat');
      return null;
    }
    if (!targetUid || targetUid === activeFbUser.uid) {
      showToast('Select another user to start a 1-to-1 chat');
      return null;
    }
    const myUid = activeFbUser.uid;
    const sorted = [myUid, targetUid].sort();
    const convId = `${sorted[0]}_${sorted[1]}`.slice(0, 128);
    const convRef = doc(db, 'conversations', convId);
    const cleanTargetName = safeStr(targetName, 48) || 'User';
    const cleanTargetAvatar = sanitizeImageUrl(targetAvatar);
    const cleanMyName = safeStr(user.nickname || activeFbUser.displayName, 48) || 'Me';
    const cleanMyAvatar = sanitizeImageUrl(user.avatarUrl || activeFbUser.photoURL);

    try {
      const existingLocal = directConversations.find((c) => c.convId === convId);
      const snap = existingLocal ? null : await getDoc(convRef);
      let resolvedLastMessage = existingLocal?.lastMessage || '';

      if (snap && !snap.exists()) {
        await setDoc(convRef, {
          convId,
          participants: sorted,
          participantNames: {
            [myUid]: cleanMyName,
            [targetUid]: cleanTargetName,
          },
          participantAvatars: {
            [myUid]: cleanMyAvatar,
            [targetUid]: cleanTargetAvatar,
          },
          lastMessage: '',
          updatedAt: serverTimestamp(),
        });
      } else if (snap?.exists()) {
        const cData = snap.data();
        resolvedLastMessage = cData?.lastMessage || '';
      }

      setDirectConversations((prev) => {
        const idx = prev.findIndex((c) => c.convId === convId);
        const entry: DirectConversationSummary = {
          convId,
          participants: sorted,
          otherUid: targetUid,
          otherName: cleanTargetName,
          otherAvatar: cleanTargetAvatar || existingLocal?.otherAvatar,
          otherMehfilId: targetMeta?.mehfilId ?? existingLocal?.otherMehfilId,
          otherIsOfficial: targetMeta?.isOfficial ?? existingLocal?.otherIsOfficial,
          otherIsOfficialReseller:
            targetMeta?.isOfficialReseller ?? existingLocal?.otherIsOfficialReseller,
          otherIsOnline: targetMeta?.isOnline ?? existingLocal?.otherIsOnline,
          otherLastSeenAt: targetMeta?.lastSeenAt ?? existingLocal?.otherLastSeenAt,
          lastMessage: resolvedLastMessage,
          updatedAtMs: existingLocal?.updatedAtMs || Date.now(),
        };
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], ...entry };
          return copy;
        }
        return [entry, ...prev];
      });

      setActiveDirectConvId(convId);
      return convId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `conversations/${convId}`);
      return null;
    }
  };

  const sendDirectMessage = async (
    convId: string,
    recipientUid: string,
    text: string,
    imageUrl?: string
  ): Promise<boolean> => {
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser?.uid || !activeFbUser.emailVerified) {
      showToast('Sign in with Google to send cloud messages');
      return false;
    }
    const cleanText = safeStr(text, 1000);
    const cleanImg = sanitizeImageUrl(imageUrl);
    if (!cleanText && !cleanImg) return false;
    const msgId = `dm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const previewMsg = safeStr(cleanText || '📷 Photo', 300);
    try {
      await setDoc(doc(db, 'conversations', convId, 'messages', msgId), {
        senderUid: activeFbUser.uid,
        senderName: safeStr(user.nickname || activeFbUser.displayName, 48) || 'User',
        text: cleanText,
        ...(cleanImg ? { imageUrl: cleanImg } : {}),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'conversations', convId), {
        lastMessage: previewMsg,
        updatedAt: serverTimestamp(),
      });
      setDirectConversations((prev) =>
        prev
          .map((c) =>
            c.convId === convId ? { ...c, lastMessage: previewMsg, updatedAtMs: Date.now() } : c
          )
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
      void pushNotificationToUser(
        recipientUid,
        'message',
        `New message from ${user.nickname || activeFbUser.displayName || 'Mehfil User'}`,
        cleanText || 'Sent a photo'
      ).catch(() => {});
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}/messages/${msgId}`);
      return false;
    }
  };

  const subscribeDirectMessages = (
    convId: string,
    onMessages: (msgs: DirectChatMessage[]) => void
  ) => {
    const activeFbUser = auth.currentUser || firebaseUser;
    if (!activeFbUser || !convId) return () => {};
    const q = query(
      collection(db, 'conversations', convId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(80)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: DirectChatMessage[] = snap.docs.map((d) => {
          const m = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            senderUid: m.senderUid,
            senderName: m.senderName || 'User',
            text: m.text || '',
            imageUrl: sanitizeImageUrl(m.imageUrl) || undefined,
            createdAtMs: m.createdAt?.toMillis?.() || Date.now(),
          };
        });
        onMessages(list);
      },
      (err) => handleFirestoreSnapshotError(err, OperationType.LIST, `conversations/${convId}/messages`)
    );
  };

  const updateWhatsappNumber = (whatsappNumber: string) => {
    const cleanNum = safeStr(whatsappNumber, 32);
    setUser((prev) => ({ ...prev, whatsappNumber: cleanNum }));
    if (firebaseUser?.uid) {
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        whatsappNumber: cleanNum,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setAdminStore((prev) => ({
      ...prev,
      managedUsers: prev.managedUsers.map((u) =>
        u.uid === firebaseUser?.uid || u.userId === user.userId ? { ...u, whatsappNumber: cleanNum } : u
      ),
    }));
    showToast('WhatsApp number saved successfully!');
  };

  const updateProfile = (nickname: string, bio?: string) => {
    setUser((prev) => ({
      ...prev,
      nickname: safeStr(nickname, 48),
      userId: prev.userId,
      bio: bio !== undefined ? safeStr(bio, 240) : prev.bio,
    }));
    showToast('Profile updated');
  };

  const updateDp = (avatarUrl: string) => {
    const clean = sanitizeImageUrl(avatarUrl) || avatarUrl;
    const myName = user.nickname.trim();
    const isMyRoom = (r: LiveRoom) =>
      (firebaseUser?.uid && r.hostUid === firebaseUser.uid) ||
      (Boolean(myName) && r.hostName === myName);

    setUser((prev) => ({ ...prev, avatarUrl: clean }));
    setAdminStore((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        isMyRoom(r)
          ? {
              ...r,
              hostAvatar: clean,
              seats: r.seats.map((s) =>
                s.occupiedBy === myName ? { ...s, avatar: clean } : s
              ),
            }
          : r
      ),
    }));
    setActiveRoom((prev) =>
      prev && isMyRoom(prev)
        ? {
            ...prev,
            hostAvatar: clean,
            seats: prev.seats.map((s) =>
              s.occupiedBy === myName ? { ...s, avatar: clean } : s
            ),
          }
        : prev
    );
    if (firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        avatarUrl: sanitizeImageUrl(clean),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      adminStore.rooms.filter(isMyRoom).forEach((r) => {
        void persistRoomState(r.roomId, { hostAvatar: sanitizeImageUrl(clean) });
      });
    }
    showToast('Profile DP saved & synced everywhere!');
  };

  const removeDp = () => {
    const myName = user.nickname.trim();
    const isMyRoom = (r: LiveRoom) =>
      (firebaseUser?.uid && r.hostUid === firebaseUser.uid) ||
      (Boolean(myName) && r.hostName === myName);
    setUser((prev) => ({ ...prev, avatarUrl: '' }));
    setAdminStore((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (isMyRoom(r) ? { ...r, hostAvatar: undefined } : r)),
    }));
    setActiveRoom((prev) =>
      prev && isMyRoom(prev) ? { ...prev, hostAvatar: undefined } : prev
    );
    if (firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        avatarUrl: '',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      adminStore.rooms.filter(isMyRoom).forEach((r) => {
        void persistRoomState(r.roomId, { hostAvatar: '' });
      });
    }
    showToast('Profile DP removed');
  };

  const applyQuickDpFrame = (frameId: string | null) => {
    setUser((prev) => ({
      ...prev,
      equippedFrame: frameId,
      ownedItemIds: frameId ? Array.from(new Set([...prev.ownedItemIds, frameId])) : prev.ownedItemIds,
    }));
    showToast(frameId ? 'DP Frame applied!' : 'DP Frame removed');
  };

  const playEntryPreview = (entry: LuxuryCatalogItem) => {
    setActiveEntryPreview(entry);
  };

  const clearEntryPreview = () => {
    setActiveEntryPreview(null);
  };

  // ==================== 15-DAY 10% INVITE COMMISSION ====================
  const recordPurchaseCommissionInCloud = async (pkrAmount: number, buyerUid?: string, buyerName?: string) => {
    if (!Number.isFinite(pkrAmount) || pkrAmount <= 0 || !buyerUid) return;
    try {
      const q = query(collection(db, 'invites'), where('inviteeUid', '==', buyerUid), limit(1));
      const snap = await getDocs(q);
      if (snap.empty) return;
      const inviteDoc = snap.docs[0];
      const invData = inviteDoc.data();
      const now = Date.now();
      const nextPurchases = Number((Number(invData.totalPurchasesPkr || 0) + pkrAmount).toFixed(2));
      if (now < Number(invData.expiresAt || 0)) {
        const comm = Number((pkrAmount * INVITE_COMMISSION_RATE).toFixed(2));
        const nextComm = Number((Number(invData.commissionEarnedPkr || 0) + comm).toFixed(2));
        await updateDoc(doc(db, 'invites', inviteDoc.id), {
          totalPurchasesPkr: nextPurchases,
          commissionEarnedPkr: nextComm,
        });
        await pushNotificationToUser(
          invData.inviterUid,
          'gift',
          `10% Invite Commission (+Rs. ${comm})`,
          `${buyerName || 'Your invited friend'} made a Rs. ${pkrAmount} purchase.`
        );
      } else {
        await updateDoc(doc(db, 'invites', inviteDoc.id), {
          totalPurchasesPkr: nextPurchases,
        });
      }
    } catch {
      // ignore if not linked
    }
  };

  const bindInviterCode = (inviterCode: string): boolean => {
    const cleanCode = (inviterCode || '').trim();
    if (!/^\d{6,10}$/.test(cleanCode)) {
      showToast('Enter a valid 6–10 digit Invite Code');
      return false;
    }
    if (user.userId && cleanCode === user.userId) {
      showToast('You cannot bind your own Invite Code');
      return false;
    }
    if (user.referredByInviterId) {
      showToast(`Already linked to Inviter ID ${user.referredByInviterId}`);
      return false;
    }
    const now = Date.now();
    setUser((prev) => ({
      ...prev,
      referredByInviterId: cleanCode,
      referredAt: now,
      commissionExpiresAt: now + INVITE_COMMISSION_MS,
    }));

    if (firebaseUser?.emailVerified) {
      void (async () => {
        try {
          const inviterQ = query(collection(db, 'users'), where('mehfilId', '==', cleanCode), limit(1));
          const snap = await getDocs(inviterQ);
          if (!snap.empty) {
            const inviterDoc = snap.docs[0];
            if (inviterDoc.id !== firebaseUser.uid) {
              const inviteId = `inv-${firebaseUser.uid}`;
              await setDoc(doc(db, 'invites', inviteId), {
                inviteId,
                inviterUid: inviterDoc.id,
                inviterMehfilId: cleanCode,
                inviteeUid: firebaseUser.uid,
                inviteeMehfilId: user.userId || '',
                inviteeName: safeStr(user.nickname, 48) || 'New User',
                inviteBonusPkr: INVITE_BONUS_PKR,
                totalPurchasesPkr: 0,
                commissionEarnedPkr: 0,
                claimedByInviterPkr: 0,
                invitedAt: now,
                expiresAt: now + INVITE_COMMISSION_MS,
                createdAt: serverTimestamp(),
              });
            }
          }
        } catch {
          // ignore if inviter lookup fails
        }
      })();
    }

    showToast(`Invite code ${cleanCode} linked! 10% commission active for 15 days.`);
    return true;
  };

  // ==================== HONEST PAYMENTS & WITHDRAWAL QUEUE ====================
  const submitRechargeOrder: AppContextType['submitRechargeOrder'] = async ({
    coins,
    pkrAmount,
    method,
    accountOrTxId,
    proofUrl,
  }) => {
    const cleanCoins = Math.max(0, Math.floor(coins));
    const cleanPkr = Number(pkrAmount);
    const cleanTx = safeStr(accountOrTxId, 120);
    if (cleanCoins <= 0 || !Number.isFinite(cleanPkr) || cleanPkr <= 0) {
      showToast('Enter a valid coin package');
      return { ok: false, mode: 'error' };
    }

    // Attempt live Stripe checkout first for card/GPay
    if (['Visa Card', 'Golden Card', 'Google Pay'].includes(method)) {
      try {
        const res = await fetch('/api/payments/create-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            coins: cleanCoins,
            pkrAmount: cleanPkr,
            method,
            uid: firebaseUser?.uid || user.userId || 'guest',
          }),
        });
        const data = await res.json();
        if (data?.gatewayConfigured && data?.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return { ok: true, mode: 'stripe-redirect' };
        }
      } catch {
        // fall through to pending verification order
      }
    }

    if (cleanTx.length < 3) {
      showToast('Enter your Transaction ID (TID) or Payment Reference');
      return { ok: false, mode: 'error' };
    }

    const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowTime = formatLocalTime();

    if (firebaseUser?.emailVerified) {
      try {
        await setDoc(doc(db, 'orders', orderId), {
          orderId,
          uid: firebaseUser.uid,
          mehfilId: user.userId || '000000',
          userName: safeStr(user.nickname, 48) || 'Mehfil User',
          kind: 'recharge',
          method: safeStr(method, 32),
          coins: cleanCoins,
          pkrAmount: cleanPkr,
          accountOrTxId: cleanTx,
          ...(proofUrl ? { proofUrl: sanitizeImageUrl(proofUrl) } : {}),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
        return { ok: false, mode: 'error' };
      }
    } else {
      const cleanProof = sanitizeImageUrl(proofUrl);
      const localOrder: PaymentOrderRecord = {
        id: orderId,
        orderId,
        uid: 'local',
        mehfilId: user.userId || '000000',
        userName: user.nickname || 'User',
        kind: 'recharge',
        method,
        coins: cleanCoins,
        pkrAmount: cleanPkr,
        accountOrTxId: cleanTx,
        ...(cleanProof ? { proofUrl: cleanProof } : {}),
        status: 'pending',
        createdAtMs: Date.now(),
      };
      setOrders((prev) => [localOrder, ...prev]);
    }

    const tx: CoinTransaction = {
      id: `tx-ord-${orderId}`,
      type: 'buy',
      amountCoins: cleanCoins,
      pkrAmount: cleanPkr,
      method: `${method} (Ref: ${cleanTx})`,
      status: 'Pending',
      date: nowTime,
      note: `Payment Under Review · ${cleanCoins.toLocaleString()} Coins`,
    };
    setAdminStore((prev) => ({
      ...prev,
      coinHistory: [tx, ...prev.coinHistory],
      recharges: [
        {
          id: orderId,
          userId: user.userId || 'User',
          userName: user.nickname || 'User',
          coins: cleanCoins,
          pkrAmount: cleanPkr,
          method: `${method} · TID: ${cleanTx}`,
          date: nowTime,
          status: 'Pending',
        },
        ...prev.recharges,
      ],
    }));

    showToast(`Payment Under Review · Order #${orderId.slice(-6)} submitted!`);
    return { ok: true, mode: 'pending-order', orderId };
  };

  const approveOrRejectOrder = async (
    orderId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string
  ): Promise<boolean> => {
    if (!isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified)) {
      showToast('Only Owner Admin can approve or reject orders');
      return false;
    }
    const target = orders.find((o) => o.orderId === orderId || o.id === orderId);
    if (!target || target.status !== 'pending') {
      showToast('Order already processed or not found');
      return false;
    }

    const isCloudOrder = Boolean(firebaseUser?.emailVerified && target.uid && target.uid !== 'local');

    try {
      if (isCloudOrder) {
        let docFoundInCloud = true;
        try {
          await updateDoc(doc(db, 'orders', target.orderId), {
            status: decision,
            adminNote: safeStr(adminNote, 200) || (decision === 'approved' ? 'Verified by Owner' : 'Rejected by Owner'),
            updatedAt: serverTimestamp(),
          });
        } catch (orderErr) {
          const code = (orderErr as { code?: string })?.code || '';
          if (code === 'not-found') {
            docFoundInCloud = false;
          } else {
            throw orderErr;
          }
        }

        if (docFoundInCloud) {
          const privRef = doc(db, 'users', target.uid, 'private', 'account');
          if (decision === 'approved' && target.kind === 'recharge') {
            await updateDoc(privRef, {
              coins: increment(target.coins),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            await applyCloudSvipProgress(target.uid, target.coins);
            if (target.pkrAmount >= (sellerConfig.minSellerPkr || 84000)) {
              await updateDoc(doc(db, 'users', target.uid), {
                isOfficialReseller: true,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
              await pushNotificationToUser(
                target.uid,
                'system',
                'Coin Seller Tag Unlocked!',
                `Congratulations! Single purchase of Rs. ${target.pkrAmount.toLocaleString()} unlocked your Official Coin Seller tag.`
              ).catch(() => {});
            }
            await recordPurchaseCommissionInCloud(target.pkrAmount, target.uid, target.userName);
            await pushNotificationToUser(
              target.uid,
              'system',
              'Coins Credited!',
              `Your recharge of ${target.coins.toLocaleString()} Coins (${target.method}) was approved.`
            ).catch(() => {});
          } else if (decision === 'rejected' && target.kind === 'withdrawal') {
            await updateDoc(privRef, {
              earnedCashPkr: increment(target.pkrAmount),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            await pushNotificationToUser(
              target.uid,
              'system',
              'Withdrawal Rejected & Refunded',
              `Rs. ${target.pkrAmount} refunded to your cash balance.`
            ).catch(() => {});
          } else {
            await pushNotificationToUser(
              target.uid,
              'system',
              decision === 'approved' ? 'Withdrawal Paid!' : 'Recharge Order Rejected',
              decision === 'approved'
                ? `Your withdrawal of Rs. ${target.pkrAmount} via ${target.method} was marked paid.`
                : `Order ${target.accountOrTxId} was rejected: ${adminNote || 'Invalid proof'}`
            ).catch(() => {});
          }
        }
      }

      const isSelfBuyer =
        target.uid === firebaseUser?.uid ||
        target.uid === 'local' ||
        target.uid === user.userId ||
        target.mehfilId === user.userId;

      if (isSelfBuyer) {
        if (decision === 'approved' && target.kind === 'recharge') {
          if (lastCloudPrivRef.current) {
            lastCloudPrivRef.current = {
              ...lastCloudPrivRef.current,
              coins: lastCloudPrivRef.current.coins + target.coins,
            };
          }
          setUser((prev) => ({
            ...prev,
            coins: prev.coins + target.coins,
          }));
          recordSvipProgress(target.coins);
        } else if (decision === 'rejected' && target.kind === 'withdrawal') {
          setUser((prev) => {
            const nextCash = Number(((prev.earnedCashPkr || 0) + target.pkrAmount).toFixed(2));
            return {
              ...prev,
              earnedCashPkr: nextCash,
              earnedCashUsd: Number((nextCash / USD_TO_PKR).toFixed(2)),
            };
          });
        }
      }

      if (target.kind === 'recharge') {
        setAdminStore((prev) => ({
          ...prev,
          managedUsers:
            decision === 'approved'
              ? prev.managedUsers.map((mu) =>
                  mu.userId === target.mehfilId || mu.id === target.uid || mu.uid === target.uid
                    ? {
                        ...mu,
                        coins: mu.coins + target.coins,
                        svipLevel: mu.svipLevel,
                      }
                    : mu
                )
              : prev.managedUsers,
          recharges: prev.recharges.map((r) =>
            r.id === target.orderId
              ? { ...r, status: decision === 'approved' ? 'Completed' : 'Rejected' }
              : r
          ),
          coinHistory: prev.coinHistory.map((h) =>
            h.id === `tx-ord-${target.orderId}`
              ? {
                  ...h,
                  status: decision === 'approved' ? 'Completed' : 'Rejected',
                  note:
                    decision === 'approved'
                      ? `Approved · +${target.coins.toLocaleString()} Coins`
                      : `Rejected · ${adminNote || 'Verification failed'}`,
                }
              : h
          ),
        }));
      }

      setOrders((prev) =>
        prev.map((o) => (o.orderId === target.orderId ? { ...o, status: decision, adminNote } : o))
      );
      showToast(
        decision === 'approved' && target.kind === 'recharge'
          ? `Approved! +${target.coins.toLocaleString()} Coins added to ${target.userName}.`
          : `Order ${decision.toUpperCase()} successfully`
      );
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${target.orderId}`);
      return false;
    }
  };

  const withdrawCash = (
    amountPkr: number,
    method: 'Bank Transfer',
    accountInfo: string
  ): boolean => {
    const cleanAmount = Number(amountPkr);
    const cleanAcc = safeStr(accountInfo, 120);
    if (!Number.isFinite(cleanAmount) || cleanAmount < USD_TO_PKR) {
      showToast(`Minimum withdrawal is Rs. ${USD_TO_PKR} ($1.00)`);
      return false;
    }
    if (cleanAmount > (user.earnedCashPkr || 0)) {
      showToast('Insufficient Cash Balance');
      return false;
    }
    if (cleanAcc.length < 3) {
      showToast(`Please enter your valid ${method} account number`);
      return false;
    }

    const orderId = `wd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const rec: CashEarningRecord = {
      id: orderId,
      type: 'withdraw',
      title: `Withdraw via ${method} (Pending Review)`,
      pkrAmount: -cleanAmount,
      date: formatLocalTime(),
      note: `Pending payout to ${method} (${cleanAcc})`,
    };
    setUser((prev) => {
      const nextCashPkr = Math.max(0, Number(((prev.earnedCashPkr || 0) - cleanAmount).toFixed(2)));
      return {
        ...prev,
        earnedCashPkr: nextCashPkr,
        earnedCashUsd: Number((nextCashPkr / USD_TO_PKR).toFixed(2)),
        cashHistory: [rec, ...(prev.cashHistory || [])].slice(0, 60),
      };
    });

    if (firebaseUser?.emailVerified) {
      void setDoc(doc(db, 'orders', orderId), {
        orderId,
        uid: firebaseUser.uid,
        mehfilId: user.userId || '000000',
        userName: safeStr(user.nickname, 48) || 'User',
        kind: 'withdrawal',
        method,
        coins: 0,
        pkrAmount: cleanAmount,
        accountOrTxId: cleanAcc,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreSnapshotError(err, OperationType.CREATE, `orders/${orderId}`));
    } else {
      setOrders((prev) => [
        {
          id: orderId,
          orderId,
          uid: user.userId || 'local',
          mehfilId: user.userId || '000000',
          userName: user.nickname || 'User',
          kind: 'withdrawal',
          method,
          coins: 0,
          pkrAmount: cleanAmount,
          accountOrTxId: cleanAcc,
          status: 'pending',
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
    }

    showToast(`Withdrawal request of Rs. ${cleanAmount.toLocaleString()} submitted (Pending Owner Payout)!`);
    return true;
  };

  // ==================== SERVER-AUTHORITATIVE PLAYABLE MINI-GAMES ====================
  const playServerGame: AppContextType['playServerGame'] = async (
    game,
    betCoins,
    spinsOrOptions,
    rocketLevelArg
  ) => {
    const cleanBet = Math.floor(Number(betCoins));
    if (cleanBet < 50) {
      showToast('Minimum bet is 50 Coins');
      return null;
    }
    // Enforce wallet balance strictly for ALL users including Owner (zero bypass)
    if (userRef.current.coins < cleanBet) {
      showToast(`Coins kam hain! Need ${cleanBet.toLocaleString()} Coins (Balance: ${userRef.current.coins.toLocaleString()}).`);
      return null;
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      showToast('Please sign in with Google first.');
      return null;
    }

    const opts = typeof spinsOrOptions === 'object' && spinsOrOptions !== null ? spinsOrOptions : {};
    const spins = typeof spinsOrOptions === 'number' ? spinsOrOptions : opts.spins || 1;
    const rocketLevel = opts.rocketLevel ?? (typeof rocketLevelArg === 'number' ? rocketLevelArg : 1);
    const txId = opts.txId || `gm-${game}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      let res: Response;
      try {
        res = await fetch('/api/games/play', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            game,
            txId,
            bet: cleanBet,
            spins,
            level: rocketLevel,
            selectedSeat: opts.selectedSeat,
            betsMap: opts.betsMap,
            userId: userRef.current.userId || 'guest',
            name: userRef.current.nickname || 'Player',
            avatar: userRef.current.avatarUrl || '',
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
      const data = (await res.json()) as GamePlayResult & {
        error?: string;
        coins?: number;
        exp?: number;
        level?: number;
        nextLevelExp?: number;
      };
      if (!res.ok || !data?.ok) {
        console.error(`[Game] playServerGame (${game}) failed:`, data);
        showToast(data?.error || 'Game server error');
        return null;
      }

      if (Array.isArray(data.topWinners)) {
        setGameTopWinners(data.topWinners);
      }

      const historyItem: GameWinLossEntry = {
        id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        game: game.toUpperCase(),
        bet: cleanBet,
        payout: data.payout,
        net: data.net,
        label: data.label,
        date: formatLocalTime(),
      };

      applyServerWalletState({
        coins: data.coins,
        exp: data.exp,
        level: data.level,
        nextLevelExp: data.nextLevelExp,
      });
      setUser((prev) => ({
        ...prev,
        gameWinLossHistory: [historyItem, ...(prev.gameWinLossHistory || [])].slice(0, 40),
      }));

      const tx: CoinTransaction = {
        id: `tx-game-${txId}`,
        type: data.net >= 0 ? 'game-win' : 'game-bet',
        amountCoins: data.net,
        method: game.toUpperCase(),
        status: 'Completed',
        date: formatLocalTime(),
        note: `${game.toUpperCase()}: Bet ${cleanBet.toLocaleString()}, Won ${data.payout.toLocaleString()} Coins`,
      };
      setAdminStore((prev) => ({
        ...prev,
        coinHistory: [tx, ...prev.coinHistory].slice(0, 120),
      }));
      return data;
    } catch (err) {
      console.error(`[Game] playServerGame (${game}) network error:`, err);
      showToast('Unable to reach game server. Coins were not changed.');
      return null;
    }
  };

  const greedyLoadGlobalState: AppContextType['greedyLoadGlobalState'] = async () => {
    const headers = (await getWalletAuthHeaders()) || undefined;
    try {
      const res = await fetch('/api/games/greedy/state', headers ? { headers } : undefined);
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.warn('[Greedy] global state load non-ok:', data);
        return null;
      }
      if (typeof data.enabled === 'boolean' && typeof data.configuredBetSeconds === 'number') {
        setGreedyBabyConfig({ enabled: data.enabled, betSeconds: data.configuredBetSeconds });
      }
      return {
        serverNow: Number(data.serverNow || Date.now()),
        enabled: data.enabled !== false,
        configuredBetSeconds: Number(data.configuredBetSeconds || data.betSeconds || 30),
        roundNumber: Number(data.roundNumber || 1),
        roundId: String(data.roundId || 'gb-r-1'),
        phase:
          data.phase === 'spinning' || data.phase === 'result' ? data.phase : 'betting',
        betSeconds: Number(data.betSeconds || 30),
        roundStartedAt: Number(data.roundStartedAt || Date.now()),
        betEndAt: Number(data.betEndAt || Date.now() + 30000),
        spinEndAt: Number(data.spinEndAt || Date.now() + 33800),
        resultEndAt: Number(data.resultEndAt || Date.now() + 36300),
        winner: data.winner || null,
        foodTotals: data.foodTotals || {},
        liveBets: Array.isArray(data.liveBets) ? data.liveBets : [],
        recentResults: Array.isArray(data.recentResults) ? data.recentResults : [],
        myBetsMap: data.myBetsMap || {},
        myTotalStaked: Number(data.myTotalStaked || 0),
      };
    } catch (err) {
      console.warn('[Greedy] global state fetch failed:', err);
      return null;
    }
  };

  const greedyLoadActiveRound: AppContextType['greedyLoadActiveRound'] = async () => {
    const state = await greedyLoadGlobalState();
    if (!state) {
      return { active: false, roundId: null, betsMap: {}, totalStaked: 0 };
    }
    return {
      active: state.myTotalStaked > 0,
      roundId: state.roundId,
      roundNumber: state.roundNumber,
      betsMap: state.myBetsMap || {},
      totalStaked: Number(state.myTotalStaked || 0),
    };
  };

  const greedyPlaceBet: AppContextType['greedyPlaceBet'] = async ({
    roundNumber,
    roundId,
    entries,
    txId,
  }) => {
    const total = entries.reduce((s, e) => s + Math.max(0, Math.floor(e.amount || 0)), 0);
    if (total <= 0) return { ok: false, error: 'Invalid bet amount' };
    if (userRef.current.coins < total) {
      const msg = `Coins kam hain! Need ${total.toLocaleString()} Coins (Balance: ${userRef.current.coins.toLocaleString()}).`;
      showToast(msg);
      return { ok: false, error: msg, errorCode: 'INSUFFICIENT_COINS' };
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      showToast('Please sign in with Google first.');
      return { ok: false, error: 'Not authenticated' };
    }
    const cleanTxId = txId || `gb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      const res = await fetch('/api/games/greedy/bet', {
        method: 'POST',
        headers,
        body: JSON.stringify({ txId: cleanTxId, roundNumber, roundId, entries }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        if (data?.errorCode !== 'BETTING_CLOSED' && data?.errorCode !== 'ROUND_MISMATCH') {
          console.error('[Greedy] bet failed:', data);
        }
        showToast(data?.error || 'Bet failed. Coins were not changed.');
        return {
          ok: false,
          error: data?.error,
          errorCode: data?.errorCode,
          globalState: data?.globalState,
        };
      }
      applyServerWalletState({
        coins: data.coins,
        exp: data.exp,
        level: data.level,
        nextLevelExp: data.nextLevelExp,
      });
      return {
        ok: true,
        roundNumber: Number(data.roundNumber || roundNumber || 1),
        roundId: data.roundId,
        betsMap: data.betsMap || {},
        totalStaked: Number(data.totalStaked || 0),
        coins: Number(data.coins || 0),
        globalState: data.globalState,
      };
    } catch (err) {
      console.error('[Greedy] bet network error:', err);
      showToast('Network error placing bet. Coins were not changed.');
      return { ok: false, error: 'Network error' };
    }
  };

  const greedySettleRound: AppContextType['greedySettleRound'] = async (roundNumber) => {
    const headers = await getWalletAuthHeaders();
    if (!headers) return null;
    try {
      const res = await fetch('/api/games/greedy/settle', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          roundNumber,
          userId: userRef.current.userId || 'guest',
          name: userRef.current.nickname || 'Player',
          avatar: userRef.current.avatarUrl || '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        if (data?.errorCode !== 'ROUND_IN_PROGRESS') {
          console.warn('[Greedy] settle check:', data);
        }
        return null;
      }
      if (Array.isArray(data.topWinners)) {
        setGameTopWinners(data.topWinners);
      }
      applyServerWalletState({ coins: data.coins });
      const resolvedRoundNum = Number(data.roundNumber || roundNumber || 0);
      const canRecord =
        resolvedRoundNum > 0
          ? !processedGreedySettledRoundsRef.current.has(resolvedRoundNum)
          : !data.alreadySettled;
      if (canRecord && Number(data.bet || 0) > 0) {
        if (resolvedRoundNum > 0) processedGreedySettledRoundsRef.current.add(resolvedRoundNum);
        const historyItem: GameWinLossEntry = {
          id: `gm-gb-r-${resolvedRoundNum || Date.now()}`,
          game: 'GREEDY-BABY',
          bet: Number(data.bet || 0),
          payout: Number(data.payout || 0),
          net: Number(data.net || 0),
          label: data.label || '',
          date: formatLocalTime(),
        };
        setUser((prev) => ({
          ...prev,
          gameWinLossHistory: [historyItem, ...(prev.gameWinLossHistory || [])].slice(0, 40),
        }));
        const tx: CoinTransaction = {
          id: `tx-gb-r-${resolvedRoundNum || Date.now()}`,
          type: Number(data.net || 0) >= 0 ? 'game-win' : 'game-bet',
          amountCoins: Number(data.net || 0),
          method: 'GREEDY-BABY',
          status: 'Completed',
          date: formatLocalTime(),
          note: `Greedy Baby Round #${resolvedRoundNum || '-'}: Bet ${Number(data.bet || 0).toLocaleString()}, Won ${Number(data.payout || 0).toLocaleString()} Coins`,
        };
        setAdminStore((prev) => ({
          ...prev,
          coinHistory: [tx, ...prev.coinHistory].slice(0, 120),
        }));
      }
      return data;
    } catch (err) {
      console.warn('[Greedy] settle check network error:', err);
      return null;
    }
  };

  const digGoldMine = (
    spins: 1 | 10,
    gameName = 'Greedy Baby'
  ): { ok: boolean; spent: number; won: number; label: string } => {
    const cost = spins === 10 ? 1000 : 100;
    if (userRef.current.coins < cost) {
      showToast(`Coins kam hain! Need ${cost.toLocaleString()} Coins to play ${gameName}.`);
      return { ok: false, spent: 0, won: 0, label: 'Insufficient Coins' };
    }
    void playServerGame('greedy-baby', cost, { betsMap: { apple: cost } }).then((res) => {
      if (res) showToast(`${gameName}: ${res.label}`);
    });
    return { ok: true, spent: cost, won: 0, label: `Playing ${gameName}...` };
  };

  const buyOnlineCoinPackage = (
    coins: number,
    pkrAmount: number,
    method: 'Visa Card' | 'Golden Card' | 'Google Pay',
    txId = ''
  ) => {
    void submitRechargeOrder({
      coins,
      pkrAmount,
      method,
      accountOrTxId: txId || `${method}-${Date.now().toString().slice(-6)}`,
    });
  };

  const buyFromOfflineSeller = (
    sellerName: string,
    coins: number,
    pkrAmount: number,
    offlineMethod: 'Bank Transfer' = 'Bank Transfer',
    txId = ''
  ) => {
    void submitRechargeOrder({
      coins,
      pkrAmount,
      method: `Reseller (${sellerName}) · ${offlineMethod}`,
      accountOrTxId: txId || `TID-${Date.now().toString().slice(-6)}`,
    });
  };

  const buyCoinsWithMethod = (coins: number, pkrAmount: number, method: string) => {
    void submitRechargeOrder({
      coins,
      pkrAmount,
      method,
      accountOrTxId: `ORD-${Date.now().toString().slice(-6)}`,
    });
  };

  const coinRatePkr = adminStore.coinRatePkr > 0 ? adminStore.coinRatePkr : 280;
  const coinRateCoins = adminStore.coinRateCoins > 0 ? adminStore.coinRateCoins : 600000;

  const calculateCoinsFromPkr = (pkr: number): number => {
    if (!Number.isFinite(pkr) || pkr <= 0) return 0;
    return Math.round((pkr * coinRateCoins) / coinRatePkr);
  };

  const calculatePkrFromCoins = (coins: number): number => {
    if (!Number.isFinite(coins) || coins <= 0) return 0;
    const val = (coins * coinRatePkr) / coinRateCoins;
    if (val < 0.01) return Number(val.toFixed(4));
    return Number(val.toFixed(2));
  };

  const updateCoinRate = (pkr: number, coins: number): boolean => {
    if (!isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified)) {
      showToast('Only Owner can update coin rates');
      return false;
    }
    const cleanPkr = Math.floor(Number(pkr));
    const cleanCoins = Math.floor(Number(coins));
    if (!Number.isFinite(cleanPkr) || cleanPkr <= 0 || !Number.isFinite(cleanCoins) || cleanCoins <= 0) {
      showToast('Enter valid positive PKR and Coins values');
      return false;
    }
    setAdminStore((prev) => ({
      ...prev,
      coinRatePkr: cleanPkr,
      coinRateCoins: cleanCoins,
    }));
    setSellerConfig((prev) => {
      const next: SellerSystemConfig = {
        ...prev,
        coinRatePkr: cleanPkr,
        coinRateCoins: cleanCoins,
      };
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void setDoc(doc(db, 'gameConfig', 'sellerConfig'), {
          bonusPercent: next.bonusPercent,
          minSellerPkr: next.minSellerPkr || 84000,
          starterPkr: Math.min(10000000, next.minSellerPkr || 84000),
          proPkr: Math.min(10000000, next.minSellerPkr || 84000),
          majorPkr: Math.min(10000000, next.minSellerPkr || 84000),
          coinRatePkr: cleanPkr,
          coinRateCoins: cleanCoins,
          sellerRecords: next.sellerRecords || {},
          updatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return next;
    });
    showToast(`Coin rate updated: ${cleanPkr.toLocaleString()} PKR = ${cleanCoins.toLocaleString()} Coins`);
    return true;
  };

  const rechargeCoins = (amount: number, source: string) => {
    const pkr = Math.max(1, Math.round((amount / coinRateCoins) * coinRatePkr));
    buyCoinsWithMethod(amount, pkr, source);
  };

  const sellCoinsToApp = (coins: number, method: string, accountInfo: string): boolean => {
    const cleanCoins = Math.floor(Number(coins) || 0);
    if (cleanCoins <= 0 || userRef.current.coins < cleanCoins) {
      showToast('Coins kam hain! Insufficient balance to sell.');
      return false;
    }
    const pkr = calculatePkrFromCoins(cleanCoins);
    if (pkr <= 0) {
      const minCoinsForOnePkr = Math.ceil(coinRateCoins / coinRatePkr);
      showToast(`Minimum sell amount is ${minCoinsForOnePkr.toLocaleString()} Coins (1 PKR)`);
      return false;
    }
    const txId = `sell-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = formatLocalTime();

    void (async () => {
      const headers = await getWalletAuthHeaders();
      if (!headers) {
        showToast('Please sign in with Google first.');
        return;
      }
      try {
        const res = await fetch('/api/wallet/spend', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            txId,
            kind: 'sell',
            amount: cleanCoins,
            method,
            accountInfo: safeStr(accountInfo, 120),
            pkrAmount: pkr,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          console.error('[Wallet] sellCoinsToApp failed:', data);
          showToast(data?.error || 'Sell request failed. Coins were not changed.');
          return;
        }
        applyServerWalletState({ coins: data.coins });
        const tx: CoinTransaction = {
          id: `tx-${txId}`,
          type: 'sell',
          amountCoins: -cleanCoins,
          pkrAmount: pkr,
          method,
          status: 'Pending',
          date: now,
          note: `Sell request: ${cleanCoins.toLocaleString()} Coins for ${pkr.toLocaleString()} PKR (${accountInfo})`,
        };
        setAdminStore((prev) => ({
          ...prev,
          coinHistory: [tx, ...prev.coinHistory],
        }));
        showToast(`Sell request submitted for Rs. ${pkr.toLocaleString()} PKR (Pending Payout)!`);
      } catch (err) {
        console.error('[Wallet] sellCoinsToApp network error:', err);
        showToast('Network error submitting sell request. Coins were not changed.');
      }
    })();
    return true;
  };

  const lookupUserById = (targetUserId: string) => {
    const cleanId = (targetUserId || '').trim();
    if (!cleanId) {
      return { found: false, name: '' };
    }
    if (user.userId && cleanId === user.userId) {
      return {
        found: true,
        uid: firebaseUser?.uid,
        name: user.nickname || 'You (Current Account)',
        avatar: user.avatarUrl,
        isOfficial: user.isOfficial,
        isOwner: user.isOwner,
        isOfficialReseller: user.isOfficialReseller,
      };
    }
    const mu = adminStore.managedUsers.find((u) => u.userId === cleanId || u.id === cleanId);
    if (mu) {
      return {
        found: true,
        uid: mu.uid || mu.id,
        name: mu.name,
        avatar: mu.avatarUrl,
        isOfficial: mu.isOfficial,
        isOwner: mu.isOwner,
        isOfficialReseller: mu.isOfficialReseller,
      };
    }
    const rm = adminStore.rooms.find((r) => r.roomId === cleanId || r.id === cleanId);
    if (rm) {
      return {
        found: true,
        name: rm.hostName,
        avatar: rm.hostAvatar,
      };
    }
    return { found: false, name: '' };
  };

  const resellerSellCoins = (
    targetUserId: string,
    coins: number,
    paymentMethod: 'Bank Transfer' | 'Cash / Offline' = 'Bank Transfer',
    notes?: string
  ): boolean => {
    const cleanId = (targetUserId || '').trim();
    if (!cleanId) {
      showToast('Please enter buyer Mehfil Life ID Number');
      return false;
    }
    const isVerifiedOwner = isVerifiedOwnerIdentity(
      firebaseUser?.email,
      user.userId,
      firebaseUser?.emailVerified
    );
    if (!user.isOfficialReseller && !isVerifiedOwner) {
      showToast('Only Official Resellers or Owner can send coins');
      return false;
    }
    if (coins <= 0) {
      showToast('Please enter a valid coin amount');
      return false;
    }
    if (!isVerifiedOwner && user.coins < coins) {
      showToast(`Insufficient stock (${user.coins.toLocaleString()} Coins available)`);
      return false;
    }

    const now = formatLocalTime();
    const pkrAmount = calculatePkrFromCoins(coins);
    const sellerDisplayName =
      user.nickname.trim() || (isVerifiedOwner ? 'Official Owner' : 'Official Coin Seller');
    const lookup = lookupUserById(cleanId);
    const buyerDisplayName = lookup.name || `User ${cleanId}`;

    if (!isVerifiedOwner) {
      setUser((prev) => ({ ...prev, coins: Math.max(0, prev.coins - coins) }));
    }
    if (user.userId && cleanId === user.userId) {
      setUser((prev) => ({ ...prev, coins: prev.coins + coins }));
    }

    if (firebaseUser?.emailVerified && lookup.uid && isVerifiedOwner) {
      void updateDoc(doc(db, 'users', lookup.uid, 'private', 'account'), {
        coins: increment(coins),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      void recordPurchaseCommissionInCloud(pkrAmount, lookup.uid, buyerDisplayName);
      void pushNotificationToUser(
        lookup.uid,
        'system',
        'Coins Received!',
        `${sellerDisplayName} sent ${coins.toLocaleString()} Coins to your account.`
      );
    }

    const sellerTxId = `stx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    processedCreditIdsRef.current.add(sellerTxId);

    const sellerTx: CoinSellerTransaction = {
      id: sellerTxId,
      sellerId: user.userId || '',
      sellerName: sellerDisplayName,
      buyerId: cleanId,
      buyerName: buyerDisplayName,
      coins,
      pkrAmount,
      paymentMethod,
      date: now,
      status: 'Completed',
      note: notes || `Offline payment via ${paymentMethod}`,
    };

    const sentTx: CoinTransaction = {
      id: `tx-sent-${Date.now()}`,
      type: 'reseller-sale',
      amountCoins: -coins,
      pkrAmount,
      method: paymentMethod,
      status: 'Completed',
      date: now,
      note: `Sent to Buyer ID ${cleanId} (${buyerDisplayName})`,
    };

    setAdminStore((prev) => ({
      ...prev,
      managedUsers: prev.managedUsers.map((u) =>
        u.userId === cleanId || u.id === cleanId ? { ...u, coins: u.coins + coins } : u
      ),
      sellerTransactions: [sellerTx, ...(prev.sellerTransactions || [])],
      coinHistory: [sentTx, ...prev.coinHistory],
    }));

    // Persist atomically via authenticated backend endpoint
    void (async () => {
      const headers = await getWalletAuthHeaders();
      if (!headers) {
        showToast('Please sign in with Google to transfer coins.');
        return;
      }
      try {
        const res = await fetch('/api/wallet/transfer', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            txId: sellerTxId,
            kind: 'seller-to-user',
            sellerId: user.userId || 'seller',
            sellerName: sellerDisplayName,
            buyerId: cleanId,
            buyerUid: lookup.uid,
            buyerName: buyerDisplayName,
            pkrAmount,
            coins,
            paymentMethod,
            note: notes || `Offline Rs. ${pkrAmount.toLocaleString()} -> ${coins.toLocaleString()} Coins`,
          }),
        });
        const resData = await res.json();
        if (!res.ok || !resData?.ok) {
          console.error('[Wallet] resellerSellCoins failed:', resData);
          showToast(resData?.error || 'Transfer failed.');
          return;
        }
        if (typeof resData.senderCoins === 'number') {
          applyServerWalletState({ coins: resData.senderCoins });
        }
        if (resData?.record?.id) {
          processedCreditIdsRef.current.add(resData.record.id);
        }
      } catch (err) {
        console.error('[Wallet] resellerSellCoins error:', err);
      }
    })();

    showToast(`Sent ${coins.toLocaleString()} Coins to Buyer ID ${cleanId}!`);
    return true;
  };

  const resellerSellCoinsByPkr = (
    targetUserId: string,
    pkrAmount: number,
    paymentMethod: 'Bank Transfer' | 'Cash / Offline' = 'Cash / Offline',
    notes?: string
  ): boolean => {
    const cleanPkr = Number(pkrAmount);
    if (!Number.isFinite(cleanPkr) || cleanPkr <= 0) {
      showToast('Enter a valid PKR amount');
      return false;
    }
    const coins = calculateCoinsFromPkr(cleanPkr);
    return resellerSellCoins(targetUserId, coins, paymentMethod, notes);
  };

  const spendCoins = (amount: number): boolean => {
    const cleanAmt = Math.floor(Number(amount) || 0);
    if (cleanAmt <= 0 || userRef.current.coins < cleanAmt) {
      return false;
    }
    return true;
  };

  const sendGiftTransaction: AppContextType['sendGiftTransaction'] = async ({
    giftName,
    quantity,
    roomId,
    roomName,
    isRocket,
    targets,
    txId,
  }) => {
    const cleanTargets = targets
      .map((t) => ({
        uid: t.uid,
        mehfilId: t.mehfilId,
        name: safeStr(t.name, 48) || 'Host',
        perTargetCoins: Math.max(0, Math.floor(Number(t.perTargetCoins) || 0)),
      }))
      .filter((t) => t.perTargetCoins > 0);
    const totalCost = cleanTargets.reduce((s, t) => s + t.perTargetCoins, 0);
    if (cleanTargets.length === 0 || totalCost <= 0) {
      return { ok: false, error: 'Invalid gift amount.' };
    }
    if (userRef.current.coins < totalCost) {
      const msg = `Coins kam hain! Need ${totalCost.toLocaleString()} Coins (Balance: ${userRef.current.coins.toLocaleString()}).`;
      showToast(msg);
      return { ok: false, error: msg, errorCode: 'INSUFFICIENT_COINS' };
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      const msg = 'Please sign in with Google first.';
      showToast(msg);
      return { ok: false, error: msg };
    }
    const resolvedTxId = txId || `gift-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    if (walletTxBusyRef.current.has(resolvedTxId)) {
      return { ok: false, error: 'Transaction already in progress.' };
    }
    walletTxBusyRef.current.add(resolvedTxId);
    try {
      const res = await fetch('/api/wallet/spend', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          txId: resolvedTxId,
          kind: 'gift',
          amount: totalCost,
          giftName: safeStr(giftName, 48),
          quantity: Math.max(1, Math.floor(quantity)),
          roomId: safeStr(roomId || activeRoomRef.current?.roomId || '', 64),
          roomName: safeStr(roomName, 64),
          isRocket: Boolean(isRocket),
          senderName: userRef.current.nickname || 'User',
          targets: cleanTargets,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.error('[Wallet] sendGiftTransaction failed:', data);
        showToast(data?.error || 'Could not send gift. Coins were not deducted.');
        return { ok: false, error: data?.error, errorCode: data?.errorCode };
      }
      applyServerWalletState({
        coins: data.coins,
        exp: data.exp,
        level: data.level,
        nextLevelExp: data.nextLevelExp,
      });
      return { ok: true, coins: Number(data.coins ?? 0) };
    } catch (err) {
      console.error('[Wallet] sendGiftTransaction network error:', err);
      showToast('Network error sending gift. Coins were not deducted.');
      return { ok: false, error: 'Network error' };
    } finally {
      walletTxBusyRef.current.delete(resolvedTxId);
    }
  };

  const fetchDiamondRate = async (): Promise<DiamondRateConfig> => {
    try {
      const res = await fetch('/api/wallet/diamond-rate', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.ok) {
        const next: DiamondRateConfig = {
          baseDiamonds: Number(data.baseDiamonds || 1_000_000),
          baseCoins: Number(data.baseCoins || 330_000),
          numerator: Number(data.numerator || 33),
          denominator: Number(data.denominator || 100),
          minDiamonds: Number(data.minDiamonds || 4),
        };
        setDiamondRateConfig(next);
        return next;
      }
    } catch {
      // Keep current rate config on transient network failure
    }
    return diamondRateConfig;
  };

  const fetchDiamondExchangeHistory = async (): Promise<DiamondExchangeRecord[]> => {
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      setDiamondExchangeHistory([]);
      return [];
    }
    try {
      const res = await fetch('/api/wallet/exchange-history', { headers, cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.ok && Array.isArray(data.items)) {
        const items = data.items as DiamondExchangeRecord[];
        setDiamondExchangeHistory(items);
        return items;
      }
    } catch (err) {
      console.error('[Wallet] fetchDiamondExchangeHistory error:', err);
    }
    return [];
  };

  useEffect(() => {
    void fetchDiamondRate();
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      void fetchDiamondExchangeHistory();
    } else {
      setDiamondExchangeHistory([]);
    }
  }, [firebaseUser?.uid]);

  const exchangeDiamonds = async (diamondsAmount: number, txId?: string): Promise<boolean> => {
    if (exchangeBusyRef.current) {
      return false;
    }
    const cleanDiamonds = Math.floor(Number(diamondsAmount) || 0);
    const minReq = diamondRateConfig.minDiamonds || 4;
    if (!Number.isFinite(cleanDiamonds) || cleanDiamonds < minReq) {
      showToast(
        `Minimum ${minReq.toLocaleString()} Diamonds required (1,000,000 Diamonds = 330,000 Coins)`
      );
      return false;
    }
    if (cleanDiamonds > userRef.current.diamonds) {
      showToast(
        `Diamond kam hain! Need ${cleanDiamonds.toLocaleString()} Diamonds (Balance: ${userRef.current.diamonds.toLocaleString()}).`
      );
      return false;
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      showToast('Please sign in with Google first.');
      return false;
    }
    const resolvedTxId =
      typeof txId === 'string' && txId.trim()
        ? txId.trim().slice(0, 96)
        : `exd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (walletTxBusyRef.current.has(resolvedTxId)) {
      return false;
    }
    exchangeBusyRef.current = true;
    walletTxBusyRef.current.add(resolvedTxId);
    try {
      const res = await fetch('/api/wallet/exchange-diamonds', {
        method: 'POST',
        headers,
        body: JSON.stringify({ txId: resolvedTxId, diamonds: cleanDiamonds }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.error('[Wallet] exchangeDiamonds failed:', data);
        showToast(data?.error || 'Diamond exchange failed. Nothing was deducted.');
        return false;
      }

      applyServerWalletState({
        coins: data.coins,
        diamonds: data.diamonds,
      });

      const gained = Number(data.gainedCoins || 0);
      const entry: DiamondExchangeRecord = data.entry || {
        id: resolvedTxId,
        txId: resolvedTxId,
        diamondsSpent: cleanDiamonds,
        gainedCoins: gained,
        diamondsBefore: userRef.current.diamonds,
        diamondsAfter: Number(data.diamonds ?? 0),
        coinsBefore: userRef.current.coins,
        coinsAfter: Number(data.coins ?? 0),
        rateLabel: '1,000,000 Diamonds = 330,000 Coins',
        createdAtMs: Date.now(),
        status: 'Completed',
      };

      setDiamondExchangeHistory((prev) => {
        if (prev.some((item) => item.txId === entry.txId)) return prev;
        return [entry, ...prev].slice(0, 50);
      });

      if (!data.duplicate) {
        const coinTx: CoinTransaction = {
          id: resolvedTxId,
          type: 'diamond-exchange',
          amountCoins: gained,
          method: 'Diamond Exchange',
          status: 'Completed',
          date: formatLocalTime(),
          note: `Exchanged ${cleanDiamonds.toLocaleString()} Diamonds -> +${gained.toLocaleString()} Coins`,
        };
        setAdminStore((prev) => ({
          ...prev,
          coinHistory: prev.coinHistory.some((h) => h.id === resolvedTxId)
            ? prev.coinHistory
            : [coinTx, ...prev.coinHistory].slice(0, 120),
        }));
      }

      showToast(
        `Exchanged ${cleanDiamonds.toLocaleString()} Diamonds for +${gained.toLocaleString()} Coins`
      );
      return true;
    } catch (err) {
      console.error('[Wallet] exchangeDiamonds error:', err);
      showToast('Network error exchanging diamonds');
      return false;
    } finally {
      exchangeBusyRef.current = false;
      walletTxBusyRef.current.delete(resolvedTxId);
    }
  };

  const bindPhone = (phone: string) => {
    if (!phone.trim()) return;
    setUser((prev) => ({ ...prev, phone: safeStr(phone, 32) }));
    showToast('Phone number bound successfully');
  };

  const toggleGoogleBind = () => {
    if (!firebaseUser) {
      void signInWithGoogle();
      return;
    }
    setUser((prev) => ({ ...prev, googleBound: true }));
    showToast('Google account verified & synced');
  };

  const toggleFacebookBind = () => {
    const next = !user.facebookBound;
    setUser((prev) => ({ ...prev, facebookBound: next }));
    showToast(next ? 'Facebook preference saved' : 'Facebook unbound');
  };

  const cleanCache = () => {
    setUser((prev) => ({ ...prev, cacheMb: 0 }));
    showToast('Clean complete');
  };

  const setLanguage = (lang: string) => {
    setUser((prev) => ({ ...prev, language: lang }));
    showToast(`Language set to ${lang}`);
  };

  const togglePrivacyAvoidDisturbing = () => {
    setUser((prev) => ({
      ...prev,
      privacySettings: { ...prev.privacySettings, avoidDisturbing: !prev.privacySettings.avoidDisturbing },
      svipSettings: { ...prev.svipSettings, avoidDisturbing: !prev.privacySettings.avoidDisturbing },
    }));
  };

  const toggleSvipSetting = (key: keyof UserState['svipSettings']) => {
    if (key === 'goldenName') {
      showToast('Golden Name is automatic (ON at SVIP 2–7, OFF below SVIP 2)');
      return;
    }
    if (user.svipLevel === 0 && !user.isOwner && key !== 'avoidDisturbing') {
      showToast('SVIP required to unlock this privilege');
      return;
    }
    setUser((prev) => ({
      ...prev,
      svipSettings: { ...prev.svipSettings, [key]: !prev.svipSettings[key] },
    }));
  };

  // Automatic Golden Name sync: strictly ON for SVIP 2–7, OFF below SVIP 2 (no manual toggle)
  useEffect(() => {
    const shouldHaveGoldenName = user.svipLevel >= 2 && user.svipLevel <= 7;
    if (user.svipSettings.goldenName !== shouldHaveGoldenName) {
      setUser((prev) => {
        const expected = prev.svipLevel >= 2 && prev.svipLevel <= 7;
        if (prev.svipSettings.goldenName === expected) return prev;
        return {
          ...prev,
          svipSettings: {
            ...prev.svipSettings,
            goldenName: expected,
          },
        };
      });
    }
  }, [user.svipLevel, user.svipSettings.goldenName]);

  const calculateSvipLevel = (points: number): number => {
    for (let lvl = 7; lvl >= 1; lvl--) {
      const req = adminSvipConfig[lvl]?.requiredPoints ?? DEFAULT_ADMIN_SVIP_CONFIG[lvl]?.requiredPoints ?? 0;
      if (points >= req) return lvl;
    }
    return 0;
  };

  // Safety sync: if a user already has SVIP points >= threshold (e.g. >= 10M for SVIP 1)
  // but svipLevel is still lower, automatically activate their deserved SVIP 1–7 level!
  useEffect(() => {
    if (!authReady) return;
    const pts = Math.max(user.svipPoints || 0, user.svipCurrentMonthSpend || 0);
    if (pts <= 0) return;
    const earnedLevel = calculateSvipLevel(pts);
    if (earnedLevel > user.svipLevel) {
      const tierCfg = adminSvipConfig[earnedLevel] || DEFAULT_ADMIN_SVIP_CONFIG[earnedLevel];
      const nextExpiry = user.svipMonthExpiry && user.svipMonthExpiry > Date.now()
        ? user.svipMonthExpiry
        : Date.now() + ONE_MONTH_MS;
      setUser((prev) => ({
        ...prev,
        svipLevel: Math.max(prev.svipLevel, earnedLevel),
        svipMonthExpiry: nextExpiry,
        ...(tierCfg?.frameId ? { equippedFrame: tierCfg.frameId } : {}),
        ...(tierCfg?.vehicleId ? { equippedVehicle: tierCfg.vehicleId } : {}),
        svipSettings: {
          ...prev.svipSettings,
          goldenName: Math.max(prev.svipLevel, earnedLevel) >= 2 && Math.max(prev.svipLevel, earnedLevel) <= 7,
        },
      }));
      if (firebaseUser?.uid && firebaseUser?.emailVerified && isCurrentVerifiedOwner()) {
        const pubPatch: Record<string, unknown> = {
          svipLevel: earnedLevel,
          svipMonthExpiry: nextExpiry,
          updatedAt: serverTimestamp(),
        };
        if (tierCfg?.frameId) pubPatch.equippedFrame = tierCfg.frameId;
        if (tierCfg?.vehicleId) pubPatch.equippedVehicle = tierCfg.vehicleId;
        void updateDoc(doc(db, 'users', firebaseUser.uid), pubPatch).catch(() => {});
      }
      showToast(`🎉 مبارک ہو! آپ کا SVIP ${earnedLevel} خودکار فعال ہو گیا ہے!`);
    }
  }, [authReady, user.svipPoints, user.svipCurrentMonthSpend, user.svipLevel]);

  const applyCloudSvipProgress = async (targetUid: string, coinsAdded: number) => {
    if (!targetUid || coinsAdded <= 0) return null;
    const now = Date.now();
    try {
      const userSnap = await getDoc(doc(db, 'users', targetUid));
      const data = userSnap.exists() ? userSnap.data() : {};
      const prevLevel = Number(data.svipLevel || 0);
      const prevPoints = Number(data.svipPoints || 0);
      const prevSpend = Number(data.svipCurrentMonthSpend || 0);
      const prevExpiry = Number(data.svipMonthExpiry || 0);

      const nextPoints = prevPoints + coinsAdded;
      const nextSpend = prevSpend + coinsAdded;
      const nextExpiry = prevExpiry > now ? prevExpiry : now + ONE_MONTH_MS;
      const calculatedLevel = calculateSvipLevel(nextPoints);
      const finalLevel = Math.max(prevLevel, calculatedLevel);
      const upgraded = finalLevel > prevLevel;

      const pubPatch: Record<string, unknown> = {
        svipPoints: nextPoints,
        svipCurrentMonthSpend: nextSpend,
        svipMonthExpiry: nextExpiry,
        svipLevel: finalLevel,
        updatedAt: serverTimestamp(),
      };

      let rewardCoins = 0;
      let equippedFrame: string | undefined;
      let equippedVehicle: string | undefined;

      if (upgraded) {
        const tierCfg = adminSvipConfig[finalLevel] || DEFAULT_ADMIN_SVIP_CONFIG[finalLevel];
        rewardCoins = tierCfg?.coinsRewardNum || 0;
        if (tierCfg?.frameId) {
          equippedFrame = tierCfg.frameId;
          pubPatch.equippedFrame = tierCfg.frameId;
        }
        if (tierCfg?.vehicleId) {
          equippedVehicle = tierCfg.vehicleId;
          pubPatch.equippedVehicle = tierCfg.vehicleId;
        }
      }

      await updateDoc(doc(db, 'users', targetUid), pubPatch);

      if (upgraded && rewardCoins > 0) {
        await updateDoc(doc(db, 'users', targetUid, 'private', 'account'), {
          coins: increment(rewardCoins),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      if (upgraded) {
        void pushNotificationToUser(
          targetUid,
          'system',
          `SVIP ${finalLevel} Activated!`,
          `Congratulations! You reached SVIP ${finalLevel}${
            rewardCoins > 0 ? ` (+${rewardCoins.toLocaleString()} Coins reward!)` : '!'
          }`
        );
      }

      return {
        finalLevel,
        upgraded,
        nextPoints,
        nextSpend,
        nextExpiry,
        rewardCoins,
        equippedFrame,
        equippedVehicle,
      };
    } catch {
      return null;
    }
  };

  const saveAdminSvipTierConfig = async (level: number, tierData: Partial<AdminSVIPTierConfig>) => {
    const updated: AdminSVIPMap = {
      ...adminSvipConfig,
      [level]: {
        ...(adminSvipConfig[level] || DEFAULT_ADMIN_SVIP_CONFIG[level] || {}),
        ...tierData,
      },
    };
    setAdminSvipConfig(updated);
    try {
      localStorage.setItem(SVIP_ADMIN_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    if (isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified)) {
      try {
        await setDoc(
          doc(db, 'gameConfig', 'svipConfig'),
          {
            tiers: updated,
            updatedByUid: firebaseUser?.uid || 'owner',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        showToast(`✅ SVIP ${level} settings saved & synced to all users!`);
      } catch {
        showToast(`Saved locally for SVIP ${level}`);
      }
    } else {
      showToast(`Saved locally for SVIP ${level}`);
    }
  };

  // Automatic SVIP Monthly Downgrade Engine:
  // If user does not maintain or upgrade purchasing in 1 month, tier automatically decreases by 1 level per month.
  useEffect(() => {
    if (!authReady) return;
    if (user.svipLevel > 0) {
      const now = Date.now();
      const expiry = user.svipMonthExpiry;
      if (expiry && now > expiry) {
        const diff = now - expiry;
        const elapsedMonths = Math.max(1, Math.floor(diff / ONE_MONTH_MS) + 1);
        const downgradedLevel = Math.max(0, user.svipLevel - elapsedMonths);
        const nextExpiry = now + ONE_MONTH_MS;

        setUser((prev) => ({
          ...prev,
          svipLevel: downgradedLevel,
          svipPoints: 0,
          svipMonthExpiry: nextExpiry,
          svipCurrentMonthSpend: 0,
          svipSettings: {
            ...prev.svipSettings,
            goldenName: downgradedLevel >= 2 && downgradedLevel <= 7,
          },
        }));

        if (firebaseUser?.uid && isCurrentVerifiedOwner()) {
          void updateDoc(doc(db, 'users', firebaseUser.uid), {
            svipLevel: downgradedLevel,
            svipPoints: 0,
            svipMonthExpiry: nextExpiry,
            svipCurrentMonthSpend: 0,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        showToast(`⚠️ 1 ماہ پرچیزنگ تجدید نہ ہونے کی وجہ سے آپ کا لیول کم ہو کر SVIP ${downgradedLevel} ہو گیا ہے۔`);
      } else if (!expiry) {
        const initExpiry = now + ONE_MONTH_MS;
        setUser((prev) => ({ ...prev, svipMonthExpiry: initExpiry }));
        if (firebaseUser?.uid && isCurrentVerifiedOwner()) {
          void updateDoc(doc(db, 'users', firebaseUser.uid), {
            svipMonthExpiry: initExpiry,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
    }
  }, [authReady, user.svipLevel, user.svipMonthExpiry]);

  const simulateSvipDowngrade = () => {
    if (user.svipLevel <= 0) {
      showToast('آپ کا SVIP لیول پہلے ہی 0 ہے۔');
      return;
    }
    const newLevel = Math.max(0, user.svipLevel - 1);
    const newExpiry = Date.now() + ONE_MONTH_MS;
    setUser((prev) => ({
      ...prev,
      svipLevel: newLevel,
      svipPoints: 0,
      svipMonthExpiry: newExpiry,
      svipCurrentMonthSpend: 0,
      svipSettings: {
        ...prev.svipSettings,
        goldenName: newLevel >= 2 && newLevel <= 7,
      },
    }));
    if (firebaseUser?.uid && isCurrentVerifiedOwner()) {
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        svipLevel: newLevel,
        svipPoints: 0,
        svipMonthExpiry: newExpiry,
        svipCurrentMonthSpend: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    showToast(`🔄 1 ماہ بغیر پرچیزنگ مکمل: SVIP لیول کم ہو کر SVIP ${newLevel} ہو گیا ہے۔`);
  };

  const recordSvipProgress = (coinsRecharged: number) => {
    if (!coinsRecharged || coinsRecharged <= 0) return;
    const now = Date.now();
    setUser((prev) => {
      const curExpiry = prev.svipMonthExpiry && prev.svipMonthExpiry > now
        ? prev.svipMonthExpiry
        : now + ONE_MONTH_MS;
      const nextPoints = prev.svipPoints + coinsRecharged;
      const nextSpend = (prev.svipCurrentMonthSpend || 0) + coinsRecharged;
      const newLevel = calculateSvipLevel(nextPoints);

      let addedCoins = 0;
      let equippedFrame = prev.equippedFrame;
      let equippedVehicle = prev.equippedVehicle;

      if (newLevel > prev.svipLevel) {
        const tierConfig = adminSvipConfig[newLevel] || DEFAULT_ADMIN_SVIP_CONFIG[newLevel];
        addedCoins = tierConfig?.coinsRewardNum || 0;
        if (tierConfig?.frameId) equippedFrame = tierConfig.frameId;
        if (tierConfig?.vehicleId) equippedVehicle = tierConfig.vehicleId;

        showToast(`🎉 مبارک ہو! آپ کا نیا لیول SVIP ${newLevel} فعال ہو گیا ہے! +${addedCoins.toLocaleString()} کوائنز ریوارڈ!`);
      }

      const nextSvipLevel = Math.max(prev.svipLevel, newLevel);
      const nextUser: UserState = {
        ...prev,
        coins: prev.coins + addedCoins,
        svipLevel: nextSvipLevel,
        svipPoints: nextPoints,
        svipMonthExpiry: curExpiry,
        svipCurrentMonthSpend: nextSpend,
        equippedFrame,
        equippedVehicle,
        svipSettings: {
          ...prev.svipSettings,
          goldenName: nextSvipLevel >= 2 && nextSvipLevel <= 7,
        },
      };

      if (firebaseUser?.uid && isCurrentVerifiedOwner()) {
        const pubPatch: Record<string, unknown> = {
          svipLevel: nextUser.svipLevel,
          svipPoints: nextUser.svipPoints,
          svipMonthExpiry: nextUser.svipMonthExpiry,
          svipCurrentMonthSpend: nextUser.svipCurrentMonthSpend,
          updatedAt: serverTimestamp(),
        };
        if (nextUser.equippedFrame) pubPatch.equippedFrame = nextUser.equippedFrame;
        if (nextUser.equippedVehicle) pubPatch.equippedVehicle = nextUser.equippedVehicle;
        void updateDoc(doc(db, 'users', firebaseUser.uid), pubPatch).catch(() => {});

        if (addedCoins > 0) {
          void updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'account'), {
            coins: increment(addedCoins),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }

      return nextUser;
    });
  };

  const claimSvipDailyTreasure = (level: number) => {
    if (user.svipLevel < level && !user.isOwner) {
      showToast(`Requires SVIP ${level} to claim this Daily Treasure.`);
      return;
    }
    const multiplierMap: Record<number, number> = {
      1: 2,
      2: 4,
      3: 6,
      4: 10,
      5: 15,
      6: 20,
      7: 25,
    };
    const mult = multiplierMap[level] || level * 2;
    const treasureCoins = mult * 1000;
    setUser((prev) => ({
      ...prev,
      coins: prev.coins + treasureCoins,
    }));
    showToast(`🎁 Daily Treasure claimed! +${treasureCoins.toLocaleString()} Coins (x${mult})`);
  };

  const toggleMysteryUser = () => {
    if (user.svipLevel < 4 && !user.isOwner) {
      showToast('Mystery User mode SVIP 4 سے شروع ہوتا ہے (SVIP 4 درکار ہے)');
      return;
    }
    const nextVal = !user.isMysteryUser;
    setUser((prev) => ({
      ...prev,
      isMysteryUser: nextVal,
      svipSettings: {
        ...prev.svipSettings,
        isMysteryUser: nextVal,
        hideOnlineStatus: nextVal ? true : prev.svipSettings.hideOnlineStatus,
        hideVisitRecords: nextVal ? true : prev.svipSettings.hideVisitRecords,
      },
    }));
    if (firebaseUser?.uid) {
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        isMysteryUser: nextVal,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    showToast(
      nextVal
        ? '🕵️ Mystery User ON: نام، تصویر، آن لائن اور وزٹس اب پوشیدہ ہیں!'
        : '👤 Mystery User OFF: اصلی پروفائل بحال کر دی گئی ہے۔'
    );
  };

  const submitFeedback = (category: string, text: string) => {
    if (!text.trim()) return;
    const item = {
      id: `fb-${Date.now()}`,
      category,
      message: text.trim(),
      date: formatLocalDate(),
      status: 'Submitted',
    };
    setUser((prev) => ({
      ...prev,
      feedbackHistory: [item, ...prev.feedbackHistory],
    }));
    showToast('Feedback submitted to Mehfil Life team');
  };

  const useCustomId = (pattern: string) => {
    const cleanPattern = pattern.trim();
    if (!cleanPattern) return;
    if (
      cleanPattern === OWNER_USER_ID &&
      !isVerifiedOwnerIdentity(firebaseUser?.email, OWNER_USER_ID, firebaseUser?.emailVerified)
    ) {
      showToast('Owner ID is reserved and cannot be used');
      return;
    }
    setUser((prev) => ({
      ...prev,
      activeCustomId: cleanPattern,
      userId: cleanPattern,
    }));
    showToast(`Applied Custom ID ${cleanPattern}`);
  };

  const setProfileBackground = (bgId: string) => {
    setUser((prev) => ({ ...prev, profileBackground: bgId }));
    showToast('Profile background updated');
  };

  const buyStoreItem = async (item: StoreItem): Promise<boolean> => {
    if (userRef.current.coins < item.priceCoins) {
      showToast(`Coins kam hain! Need ${item.priceCoins.toLocaleString()} Coins.`);
      return false;
    }
    const headers = await getWalletAuthHeaders();
    if (!headers) {
      showToast('Please sign in with Google first.');
      return false;
    }
    const txId = `store-${item.id}-${Date.now()}`;
    try {
      const res = await fetch('/api/wallet/spend', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          txId,
          kind: 'store',
          amount: item.priceCoins,
          itemId: item.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.error('[Wallet] buyStoreItem failed:', data);
        showToast(data?.error || 'Purchase failed. Coins were not deducted.');
        return false;
      }
      applyServerWalletState({
        coins: data.coins,
        exp: data.exp,
        level: data.level,
        nextLevelExp: data.nextLevelExp,
      });
      setUser((prev) => ({
        ...prev,
        ownedItemIds: Array.from(new Set([...prev.ownedItemIds, item.id])),
      }));
      const itemPkr = calculatePkrFromCoins(item.priceCoins);
      if (itemPkr > 0 && firebaseUser?.uid) {
        void recordPurchaseCommissionInCloud(itemPkr, firebaseUser.uid, user.nickname);
      }
      showToast(`Purchased ${item.name}!`);
      return true;
    } catch (err) {
      console.error('[Wallet] buyStoreItem error:', err);
      showToast('Network error purchasing item. Coins were not deducted.');
      return false;
    }
  };

  const equipItem = (itemId: string, type: 'frame' | 'vehicle' | 'entry') => {
    setUser((prev) => ({
      ...prev,
      equippedFrame: type === 'frame' ? (prev.equippedFrame === itemId ? null : itemId) : prev.equippedFrame,
      equippedVehicle: type === 'vehicle' ? (prev.equippedVehicle === itemId ? null : itemId) : prev.equippedVehicle,
      equippedEntry: type === 'entry' ? (prev.equippedEntry === itemId ? null : itemId) : prev.equippedEntry,
    }));
    showToast('Item display updated');
  };

  const claimFamilyDailySignIn = () => {
    if (user.familyId === 0) {
      showToast('Join or create a Family first to complete Family Sign-In');
      return;
    }
    if (user.familyDailySignedIn) {
      showToast('Family Daily Sign-In already completed today');
      return;
    }
    if (firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'families', String(user.familyId)), {
        points: increment(50),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setUser((prev) => ({
      ...prev,
      familyDailySignedIn: true,
      familyBonus: (prev.familyBonus || 0) + 50,
    }));
    showToast('Daily Family Sign-In completed! +50 Family Points');
  };

  const createFamily = (familyName: string, familyLogo: string) => {
    const cleanName = safeStr(familyName, 40);
    if (cleanName.length < 2) {
      showToast('Please enter a Family Name (2–40 chars)');
      return;
    }
    const newFamilyId = Math.floor(100000 + Math.random() * 900000);
    const ownerName = safeStr(user.nickname, 48) || 'Founder';
    if (firebaseUser?.emailVerified) {
      void setDoc(doc(db, 'families', String(newFamilyId)), {
        familyId: String(newFamilyId),
        name: cleanName,
        ownerUid: firebaseUser.uid,
        ownerName,
        level: 1,
        membersCount: 1,
        points: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreSnapshotError(err, OperationType.CREATE, `families/${newFamilyId}`));
    }
    setFamilies((prev) => [
      {
        familyId: String(newFamilyId),
        name: cleanName,
        ownerUid: firebaseUser?.uid || user.userId || 'local',
        ownerName,
        level: 1,
        membersCount: 1,
        points: 0,
      },
      ...prev,
    ]);
    setUser((prev) => ({
      ...prev,
      familyLevel: 1,
      familyId: newFamilyId,
      familyMembers: 1,
      familyDailySignedIn: false,
      familyBonus: 0,
      familyEmblem: familyLogo || '🏰',
    }));
    showToast(`Family "${cleanName}" created! ID: ${newFamilyId}`);
  };

  const joinFamily = (familyId: string) => {
    const target = families.find((f) => f.familyId === familyId);
    if (!target) {
      showToast('Family not found');
      return;
    }
    const nextCount = target.membersCount + 1;
    if (firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'families', target.familyId), {
        membersCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setFamilies((prev) =>
      prev.map((f) => (f.familyId === target.familyId ? { ...f, membersCount: nextCount } : f))
    );
    setUser((prev) => ({
      ...prev,
      familyId: Number(target.familyId) || 1,
      familyLevel: target.level,
      familyMembers: nextCount,
      familyDailySignedIn: false,
    }));
    showToast(`Joined Family "${target.name}"!`);
  };

  const leaveFamily = () => {
    if (user.familyId === 0) return;
    const fam = families.find((f) => f.familyId === String(user.familyId));
    if (firebaseUser?.emailVerified && fam && fam.membersCount > 1) {
      void updateDoc(doc(db, 'families', String(user.familyId)), {
        membersCount: increment(-1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setUser((prev) => ({
      ...prev,
      familyId: 0,
      familyLevel: 0,
      familyMembers: 0,
      familyDailySignedIn: false,
    }));
    showToast('Left current Family');
  };

  const sendCpInvite = (targetId: string) => {
    const cleanTarget = targetId.trim();
    if (!cleanTarget) return;
    if (user.userId && cleanTarget === user.userId) {
      showToast('You cannot send a CP proposal to yourself');
      return;
    }
    const lookup = lookupUserById(cleanTarget);
    if (lookup.uid && firebaseUser?.emailVerified) {
      void pushNotificationToUser(
        lookup.uid,
        'friend',
        'CP Proposal Received',
        `${user.nickname || 'A user'} (ID: ${user.userId}) sent you a CP partner invitation.`
      );
      showToast(`CP proposal sent to ${lookup.name} (ID: ${cleanTarget})`);
      return;
    }
    // Bind locally if offline or non-cloud demo target ID entered
    const label = lookup.found ? `${lookup.name} (ID: ${cleanTarget})` : `User ${cleanTarget}`;
    setUser((prev) => ({
      ...prev,
      cpPartner: label,
    }));
    showToast(`CP paired with ${label}!`);
  };

  const sendFriendInvite = (targetId: string) => {
    const cleanTarget = targetId.trim();
    if (!cleanTarget) return;
    if (user.userId && cleanTarget === user.userId) {
      showToast('You cannot add yourself as a friend');
      return;
    }
    const existingList = user.friendsList || [];
    if (existingList.some((f) => f.userId === cleanTarget)) {
      showToast(`ID ${cleanTarget} is already in your Best Friend slots`);
      return;
    }
    if (existingList.length >= 9) {
      showToast('All 9 Best Friend slots are filled');
      return;
    }
    const lookup = lookupUserById(cleanTarget);
    if (lookup.uid && firebaseUser?.emailVerified) {
      void pushNotificationToUser(
        lookup.uid,
        'friend',
        'Friend Request Received',
        `${user.nickname || 'A user'} (ID: ${user.userId}) sent you a Best Friend request.`
      );
      showToast(`Friend request sent to ${lookup.name} (ID: ${cleanTarget})`);
      return;
    }
    const nextSlot: FriendSlotRecord = {
      userId: cleanTarget,
      uid: lookup.uid,
      name: lookup.found ? lookup.name : `Friend ${cleanTarget}`,
      avatar: lookup.avatar,
      addedAt: Date.now(),
    };
    const nextList = [...existingList, nextSlot];
    setUser((prev) => ({
      ...prev,
      friendsList: nextList,
      friendsCount: nextList.length,
    }));
    showToast(`Added ${nextSlot.name} to Best Friend Slot ${nextList.length}!`);
  };

  const acceptCpOrFriendRequest = async (
    notifId: string,
    kind: 'cp' | 'friend',
    senderUid: string,
    senderName: string
  ) => {
    const senderMu = adminStore.managedUsers.find((u) => u.uid === senderUid || u.name === senderName);
    const senderMehfilId = senderMu?.userId || senderUid.slice(0, 8);
    if (kind === 'cp') {
      const label = `${senderName} (ID: ${senderMehfilId})`;
      setUser((prev) => ({ ...prev, cpPartner: label }));
      if (senderUid) {
        await pushNotificationToUser(
          senderUid,
          'friend',
          'CP Proposal Accepted',
          `${user.nickname || 'User'} accepted your CP proposal!`
        );
      }
      showToast(`💞 You and ${senderName} are now CP partners!`);
    } else {
      const existingList = user.friendsList || [];
      if (existingList.length < 9 && !existingList.some((f) => f.userId === senderMehfilId)) {
        const nextList: FriendSlotRecord[] = [
          ...existingList,
          {
            userId: senderMehfilId,
            uid: senderUid,
            name: senderName,
            avatar: senderMu?.avatarUrl,
            addedAt: Date.now(),
          },
        ];
        setUser((prev) => ({
          ...prev,
          friendsList: nextList,
          friendsCount: nextList.length,
        }));
      }
      if (senderUid) {
        await pushNotificationToUser(
          senderUid,
          'friend',
          'Friend Request Accepted',
          `${user.nickname || 'User'} accepted your Best Friend request!`
        );
      }
      showToast(`🤝 ${senderName} added to your Best Friend slots!`);
    }
    await markNotificationRead(notifId);
  };

  const unbindCp = () => {
    setUser((prev) => ({ ...prev, cpPartner: null }));
    showToast('CP relationship unbound');
  };

  const removeFriendSlot = (userId: string) => {
    const nextList = (user.friendsList || []).filter((f) => f.userId !== userId);
    setUser((prev) => ({
      ...prev,
      friendsList: nextList,
      friendsCount: nextList.length,
    }));
    showToast('Removed from Best Friend slots');
  };

  const logoutReset = () => {
    const curUid = auth.currentUser?.uid || firebaseUser?.uid;
    if (curUid) {
      void updateDoc(doc(db, 'users', curUid), {
        isOnline: false,
        lastSeenAt: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setActiveDirectConvId(null);
    void signOut(auth).catch(() => {});
    const fresh = createFreshUserState();
    const freshAdmin = createFreshAdminState();
    setUser(fresh);
    setAdminStore(freshAdmin);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(freshAdmin));
    try {
      sessionStorage.removeItem('mehfil_session_token');
    } catch {
      // ignore
    }
    idAllocInFlightRef.current.clear();
    setActiveTabState('home');
    setSubPage('none');
    setShowDailyReward(true);
    showToast('Logged out cleanly');
  };

  // ==================== OWNER & OFFICIAL SYSTEM (VERIFIED GOOGLE OWNER ONLY) ====================
  const isCurrentVerifiedOwner = (): boolean =>
    isVerifiedOwnerIdentity(firebaseUser?.email, user.userId, firebaseUser?.emailVerified);

  const isFixedOwnerGoogleUser = (): boolean =>
    Boolean(
      firebaseUser &&
        firebaseUser.emailVerified &&
        firebaseUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );

  const registerManagedUser = (userId: string, name: string) => {
    const cleanId = userId.trim();
    const cleanName = name.trim();
    if (!cleanId || !cleanName) return;
    setAdminStore((prev) => {
      if (prev.managedUsers.some((u) => u.userId === cleanId)) return prev;
      const next: ManagedUser = {
        id: `mu-${Date.now()}`,
        userId: cleanId,
        name: cleanName,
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
      };
      return { ...prev, managedUsers: [next, ...prev.managedUsers] };
    });
    showToast(`Added user ${cleanName} (ID: ${cleanId})`);
  };

  const applyToTargetUser = (
    targetId: string,
    updater: (u: ManagedUser) => ManagedUser,
    selfUpdater?: (u: UserState) => UserState,
    cloudPatch?: Record<string, unknown>
  ) => {
    if (targetId === 'current' || (user.userId && targetId === user.userId) || targetId === firebaseUser?.uid) {
      if (selfUpdater) setUser(selfUpdater);
      return;
    }
    const targetUser = adminStore.managedUsers.find((u) => u.id === targetId || u.userId === targetId);
    if (targetUser?.uid && firebaseUser?.emailVerified && cloudPatch) {
      void updateDoc(doc(db, 'users', targetUser.uid), {
        ...cloudPatch,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setAdminStore((prev) => ({
      ...prev,
      managedUsers: prev.managedUsers.map((u) => (u.id === targetId || u.userId === targetId ? updater(u) : u)),
    }));
  };

  const ownerToggleOfficial = (targetId: string) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const mu = adminStore.managedUsers.find((u) => u.id === targetId || u.userId === targetId);
    const nextVal = mu ? !mu.isOfficial : !user.isOfficial;
    applyToTargetUser(
      targetId,
      (u) => ({ ...u, isOfficial: !u.isOfficial }),
      (s) => ({ ...s, isOfficial: !s.isOfficial }),
      { isOfficial: nextVal }
    );
    showToast('Official status updated');
  };

  const ownerToggleOfficialHost = (targetId: string) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const mu = adminStore.managedUsers.find((u) => u.id === targetId || u.userId === targetId);
    const nextVal = mu ? !mu.isOfficialHost : !user.isOfficialHost;
    applyToTargetUser(
      targetId,
      (u) => ({ ...u, isOfficialHost: !u.isOfficialHost }),
      (s) => ({ ...s, isOfficialHost: !s.isOfficialHost }),
      { isOfficialHost: nextVal }
    );
    showToast('Official Host status updated');
  };

  const ownerToggleOfficialReseller = (targetId: string) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const mu = adminStore.managedUsers.find((u) => u.id === targetId || u.userId === targetId);
    const nextVal = mu ? !mu.isOfficialReseller : !user.isOfficialReseller;
    if (mu?.uid && firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'users', mu.uid), {
        isOfficialReseller: nextVal,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    applyToTargetUser(
      targetId,
      (u) => ({ ...u, isOfficialReseller: !u.isOfficialReseller }),
      (s) => ({ ...s, isOfficialReseller: !s.isOfficialReseller }),
      { isOfficialReseller: nextVal }
    );
    showToast(nextVal ? 'Official Seller Activated' : 'Official Seller Turned Off');
  };

  const ownerUpdateSellerConfig: AppContextType['ownerUpdateSellerConfig'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const bonusPercent = Math.max(0, Math.min(50, Number(payload.bonusPercent) || 0));
    const minSellerPkr = Math.max(
      1,
      Math.min(100000000, Math.round(Number(payload.minSellerPkr) || 84000))
    );
    const legacySyncPkr = Math.min(10000000, minSellerPkr);
    const nextConfig: SellerSystemConfig = {
      ...sellerConfig,
      bonusPercent,
      minSellerPkr,
      starterPkr: legacySyncPkr,
      proPkr: legacySyncPkr,
      majorPkr: legacySyncPkr,
      coinRatePkr,
      coinRateCoins,
    };
    setSellerConfig(nextConfig);
    try {
      await setDoc(doc(db, 'gameConfig', 'sellerConfig'), {
        bonusPercent,
        minSellerPkr,
        starterPkr: legacySyncPkr,
        proPkr: legacySyncPkr,
        majorPkr: legacySyncPkr,
        coinRatePkr,
        coinRateCoins,
        sellerRecords: nextConfig.sellerRecords || {},
        updatedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      showToast(
        `Seller settings saved (+${bonusPercent}% Bonus · Min ${minSellerPkr.toLocaleString()} PKR)`
      );
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'gameConfig/sellerConfig');
      return false;
    }
  };

  const ownerSaveSellerRecord: AppContextType['ownerSaveSellerRecord'] = async (
    sellerKey,
    record
  ) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const cleanKey = (sellerKey || '').trim().slice(0, 64);
    if (!cleanKey) return false;
    const now = Date.now();
    const validityMode = record.validityMode === '30d' ? '30d' : 'permanent';
    const nextRec: SellerTagRecord = {
      depositPkr: Math.max(0, Math.round(Number(record.depositPkr) || 0)),
      validityMode,
      assignedAt: now,
      expiresAt: validityMode === '30d' ? now + 30 * 24 * 60 * 60 * 1000 : 0,
      note: (record.note || '').trim().slice(0, 120),
    };
    const nextRecords: Record<string, SellerTagRecord> = {
      ...(sellerConfig.sellerRecords || {}),
      [cleanKey]: nextRec,
    };
    setSellerConfig((prev) => ({
      ...prev,
      sellerRecords: nextRecords,
    }));
    const legacySyncPkr = Math.min(10000000, sellerConfig.minSellerPkr || 84000);
    try {
      await setDoc(doc(db, 'gameConfig', 'sellerConfig'), {
        bonusPercent: sellerConfig.bonusPercent,
        minSellerPkr: sellerConfig.minSellerPkr || 84000,
        starterPkr: legacySyncPkr,
        proPkr: legacySyncPkr,
        majorPkr: legacySyncPkr,
        coinRatePkr,
        coinRateCoins,
        sellerRecords: nextRecords,
        updatedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      showToast('Seller record saved');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'gameConfig/sellerConfig');
      return false;
    }
  };

  const ownerGiveAssets: AppContextType['ownerGiveAssets'] = (targetId, payload) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const coins = payload.coins || 0;
    const diamonds = payload.diamonds || 0;
    const targetUser = adminStore.managedUsers.find((u) => u.id === targetId || u.userId === targetId);
    if (targetUser?.uid && firebaseUser?.emailVerified) {
      if (coins > 0 || diamonds > 0) {
        void updateDoc(doc(db, 'users', targetUser.uid, 'private', 'account'), {
          ...(coins > 0 ? { coins: increment(coins) } : {}),
          ...(diamonds > 0 ? { diamonds: increment(diamonds) } : {}),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      void updateDoc(doc(db, 'users', targetUser.uid), {
        ...(payload.vipLevel !== undefined ? { vipLevel: payload.vipLevel } : {}),
        ...(payload.svipLevel !== undefined ? { svipLevel: payload.svipLevel } : {}),
        ...(payload.hasM2 !== undefined ? { hasM2: payload.hasM2 } : {}),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    applyToTargetUser(
      targetId,
      (u) => ({
        ...u,
        coins: u.coins + coins,
        diamonds: u.diamonds + diamonds,
        vipLevel: payload.vipLevel !== undefined ? payload.vipLevel : u.vipLevel,
        svipLevel: payload.svipLevel !== undefined ? payload.svipLevel : u.svipLevel,
        hasM2: payload.hasM2 !== undefined ? payload.hasM2 : u.hasM2,
        ownedItemIds: payload.itemId
          ? Array.from(new Set([...u.ownedItemIds, payload.itemId]))
          : u.ownedItemIds,
      }),
      (s) => {
        const nextSvip = payload.svipLevel !== undefined ? payload.svipLevel : s.svipLevel;
        return {
          ...s,
          coins: s.coins + coins,
          diamonds: s.diamonds + diamonds,
          vipLevel: payload.vipLevel !== undefined ? payload.vipLevel : s.vipLevel,
          svipLevel: nextSvip,
          hasM2: payload.hasM2 !== undefined ? payload.hasM2 : s.hasM2,
          svipSettings: {
            ...s.svipSettings,
            goldenName: nextSvip >= 2 && nextSvip <= 7,
          },
          ownedItemIds: payload.itemId
            ? Array.from(new Set([...s.ownedItemIds, payload.itemId]))
            : s.ownedItemIds,
        };
      }
    );
    showToast('Owner gift / privilege granted');
  };

  const ownerGiveSellerCoinsByPkr = async (
    sellerId: string,
    pkrAmount: number,
    note?: string
  ): Promise<boolean> => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    const cleanSellerId = (sellerId || '').trim();
    const cleanPkr = Number(pkrAmount);
    if (!cleanSellerId) {
      showToast('Enter Seller User ID');
      return false;
    }
    if (!Number.isFinite(cleanPkr) || cleanPkr <= 0) {
      showToast('Enter a valid PKR amount');
      return false;
    }
    const minReqPkr = Math.max(1, Number(sellerConfig.minSellerPkr) || 84000);
    const matchedSeller = adminStore.managedUsers.find(
      (u) => u.userId === cleanSellerId || u.id === cleanSellerId
    );
    const alreadySeller = Boolean(matchedSeller?.isOfficialReseller);
    const qualifiesForSellerTag = cleanPkr >= minReqPkr;
    const shouldGrantSeller = alreadySeller || qualifiesForSellerTag;
    if (!shouldGrantSeller) {
      showToast(
        `Coin Seller tag requires a single purchase of at least ${minReqPkr.toLocaleString()} PKR ($300 = 180M Coins)`
      );
      return false;
    }

    const baseCoins = Math.round((cleanPkr * coinRateCoins) / coinRatePkr);
    const bonusPct = Math.max(0, Math.min(50, Number(sellerConfig.bonusPercent) || 0));
    const bonusCoins = Math.round(baseCoins * (bonusPct / 100));
    const coinsGranted = baseCoins + bonusCoins;
    const sellerName = matchedSeller?.name || `Seller ${cleanSellerId}`;

    if (matchedSeller?.uid && firebaseUser?.emailVerified) {
      void updateDoc(doc(db, 'users', matchedSeller.uid, 'private', 'account'), {
        coins: increment(coinsGranted),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      void updateDoc(doc(db, 'users', matchedSeller.uid), {
        isOfficialReseller: true,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      const notifId = `notif_seller_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      void setDoc(doc(db, 'notifications', notifId), {
        notifId,
        recipientUid: matchedSeller.uid,
        senderUid: firebaseUser.uid,
        senderName: 'Mehfil Life Official',
        type: 'system',
        title: !alreadySeller && qualifiesForSellerTag ? 'Coin Seller Tag Activated!' : 'Seller Coins Credited',
        body:
          bonusCoins > 0
            ? `${coinsGranted.toLocaleString()} coins added (${baseCoins.toLocaleString()} + ${bonusCoins.toLocaleString()} seller bonus)`
            : `${coinsGranted.toLocaleString()} coins added to your seller wallet`,
        read: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    applyToTargetUser(
      cleanSellerId,
      (u) => ({
        ...u,
        coins: u.coins + coinsGranted,
        isOfficialReseller: true,
      }),
      (s) => ({
        ...s,
        coins: s.coins + coinsGranted,
        isOfficialReseller: true,
      })
    );

    const localTopupRecord: AdminSellerTopupRecord = {
      id: `seller_topup_${Date.now()}`,
      sellerId: cleanSellerId,
      sellerName,
      pkrAmount: cleanPkr,
      coinsGranted,
      note:
        note ||
        (bonusCoins > 0
          ? `Rs. ${cleanPkr.toLocaleString()} (+${bonusPct}% Seller Bonus: ${bonusCoins.toLocaleString()})`
          : `Admin credited Rs. ${cleanPkr.toLocaleString()}`),
      date: formatLocalDate(),
    };
    setAdminSellerTopups((prev) => [localTopupRecord, ...prev]);

    try {
      const headers = await getWalletAuthHeaders();
      if (!headers) {
        showToast('Owner authentication required.');
        return false;
      }
      const res = await fetch('/api/wallet/transfer', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          txId: localTopupRecord.id,
          kind: 'admin-seller-topup',
          sellerId: cleanSellerId,
          sellerName,
          pkrAmount: cleanPkr,
          coinsGranted,
          note: localTopupRecord.note,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        console.error('[Wallet] adminCreditSeller failed:', data);
        showToast(data?.error || 'Could not credit seller coins.');
        return false;
      }
      if (data?.record?.id) {
        processedCreditIdsRef.current.add(data.record.id);
      }
      if (Array.isArray(data?.adminSellerTopups)) {
        setAdminSellerTopups(data.adminSellerTopups);
      }
    } catch (err) {
      console.error('[Wallet] adminCreditSeller error:', err);
      showToast('Network error crediting seller coins.');
      return false;
    }

    showToast(
      !alreadySeller && qualifiesForSellerTag
        ? `Coin Seller Tag activated & ${coinsGranted.toLocaleString()} Coins credited!`
        : bonusCoins > 0
          ? `Credited ${coinsGranted.toLocaleString()} Coins (${baseCoins.toLocaleString()} + ${bonusPct}% bonus) to Seller ${cleanSellerId}!`
          : `Credited ${coinsGranted.toLocaleString()} Coins (Rs. ${cleanPkr.toLocaleString()}) to Seller ${cleanSellerId}!`
    );
    return true;
  };

  const ownerAddOfflineCoins: AppContextType['ownerAddOfflineCoins'] = async (
    targetUser,
    pkrAmount
  ) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return { ok: false, coinsAdded: 0 };
    }
    const cleanUserId = (targetUser.userId || '').trim().slice(0, 32);
    const cleanName = (targetUser.name || 'User').trim().slice(0, 64) || 'User';
    const cleanPkr = Number(pkrAmount);
    if (!cleanUserId) {
      showToast('Enter a valid User ID');
      return { ok: false, coinsAdded: 0 };
    }
    if (!Number.isFinite(cleanPkr) || cleanPkr <= 0) {
      showToast('Enter a valid PKR amount');
      return { ok: false, coinsAdded: 0 };
    }

    const coinsAdded = Math.round((cleanPkr * 600000) / 280);
    if (!Number.isFinite(coinsAdded) || coinsAdded <= 0) {
      showToast('Calculated coins must be greater than 0');
      return { ok: false, coinsAdded: 0 };
    }

    // Update target user balance in Firestore (real-time synced to user's wallet)
    let svipResult: Awaited<ReturnType<typeof applyCloudSvipProgress>> = null;
    if (targetUser.uid && firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', targetUser.uid, 'private', 'account'), {
          coins: increment(coinsAdded),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${targetUser.uid}/private/account`
        );
        showToast('Failed to update user balance in Firestore');
        return { ok: false, coinsAdded: 0 };
      }

      // Automatically update SVIP points & activate SVIP 1–7 (10M = SVIP 1, 30M = SVIP 2, etc.)
      svipResult = await applyCloudSvipProgress(targetUser.uid, coinsAdded);

      // Single purchase >= 84,000 PKR ($300 = 180M Coins) unlocks Coin Seller tag automatically
      const unlockedSellerTag = cleanPkr >= (sellerConfig.minSellerPkr || 84000);
      if (unlockedSellerTag) {
        await updateDoc(doc(db, 'users', targetUser.uid), {
          isOfficialReseller: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        void pushNotificationToUser(
          targetUser.uid,
          'system',
          'Coin Seller Tag Unlocked!',
          `Single purchase of Rs. ${cleanPkr.toLocaleString()} unlocked your Official Coin Seller tag.`
        );
      }

      // Send exact notification to user
      void pushNotificationToUser(
        targetUser.uid,
        'system',
        'Coins Added',
        `${coinsAdded.toLocaleString()} coins added to your account`
      );
    }

    const grantSellerLocally = cleanPkr >= (sellerConfig.minSellerPkr || 84000);

    // Keep local UI state in sync immediately (skip self coin overwrite when Firestore listener is active)
    if (!(targetUser.uid && firebaseUser?.uid && targetUser.uid === firebaseUser.uid)) {
      applyToTargetUser(
        cleanUserId,
        (u) => ({
          ...u,
          coins: u.coins + coinsAdded + (svipResult?.rewardCoins || 0),
          ...(svipResult ? { svipLevel: svipResult.finalLevel } : {}),
          ...(grantSellerLocally ? { isOfficialReseller: true } : {}),
        }),
        (s) => ({
          ...s,
          coins: s.coins + coinsAdded + (svipResult?.rewardCoins || 0),
          ...(grantSellerLocally ? { isOfficialReseller: true } : {}),
          ...(svipResult
            ? {
                svipLevel: svipResult.finalLevel,
                svipPoints: svipResult.nextPoints,
                svipCurrentMonthSpend: svipResult.nextSpend,
                svipMonthExpiry: svipResult.nextExpiry,
                svipSettings: {
                  ...s.svipSettings,
                  goldenName: svipResult.finalLevel >= 2 && svipResult.finalLevel <= 7,
                },
              }
            : {}),
        })
      );
    } else if (svipResult) {
      setUser((prev) => ({
        ...prev,
        svipLevel: Math.max(prev.svipLevel, svipResult!.finalLevel),
        svipPoints: svipResult!.nextPoints,
        svipCurrentMonthSpend: svipResult!.nextSpend,
        svipMonthExpiry: svipResult!.nextExpiry,
        ...(svipResult!.equippedFrame ? { equippedFrame: svipResult!.equippedFrame } : {}),
        ...(svipResult!.equippedVehicle ? { equippedVehicle: svipResult!.equippedVehicle } : {}),
        svipSettings: {
          ...prev.svipSettings,
          goldenName: svipResult!.finalLevel >= 2 && svipResult!.finalLevel <= 7,
        },
      }));
    }

    const logId = `ofl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowMs = Date.now();
    const safeAvatar =
      targetUser.avatarUrl && /^https?:\/\//i.test(targetUser.avatarUrl)
        ? targetUser.avatarUrl.slice(0, 512)
        : undefined;
    const localRecord: OfflineCoinLogRecord = {
      id: logId,
      userUid: targetUser.uid || undefined,
      userId: cleanUserId,
      userName: cleanName,
      userAvatar: safeAvatar,
      pkrAmount: cleanPkr,
      coinsAdded,
      createdAtMs: nowMs,
    };
    setOfflineCoinLogs((prev) => [localRecord, ...prev.filter((r) => r.id !== logId)]);

    if (firebaseUser?.uid && firebaseUser?.emailVerified) {
      const payload: Record<string, unknown> = {
        logId,
        userId: cleanUserId,
        userName: cleanName,
        pkrAmount: cleanPkr,
        coinsAdded,
        addedByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      };
      if (targetUser.uid) payload.userUid = targetUser.uid.slice(0, 128);
      if (safeAvatar) payload.userAvatar = safeAvatar;
      try {
        await setDoc(doc(db, 'offlineCoinLogs', logId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `offlineCoinLogs/${logId}`);
        showToast('Coins added, but history could not sync to cloud');
      }
    }

    showToast(
      svipResult?.upgraded
        ? `✅ ${coinsAdded.toLocaleString()} coins added & SVIP ${svipResult.finalLevel} activated for ${cleanName}!`
        : `✅ ${coinsAdded.toLocaleString()} coins added to ${cleanName} (ID: ${cleanUserId})`
    );
    return { ok: true, coinsAdded };
  };

  const ownerCreateGift: AppContextType['ownerCreateGift'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }

    const cleanName = payload.name.trim().slice(0, 48);
    const cleanPrice = Math.max(1, Math.floor(Number(payload.price) || 0));
    const cleanIcon = (payload.icon || '🎁').trim().slice(0, 16) || '🎁';
    const cleanSubtitle = payload.subtitle?.trim().slice(0, 160);
    const cleanDuration = Math.min(120000, Math.max(1000, Math.floor(Number(payload.durationMs) || 5000)));
    const pastedUrl = (payload.cloudinaryUrl || '').trim();
    const giftId = `gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (pastedUrl) {
      const normalized = normalizeCloudinaryUrl(pastedUrl);
      if (!normalized) {
        showToast('Please paste a valid https:// Cloudinary link or embed URL.');
        return false;
      }
      try {
        const docData: Record<string, unknown> = {
          giftId,
          name: cleanName,
          price: cleanPrice,
          icon: cleanIcon,
          tab: 'gifts',
          category: payload.category,
          tier: cleanPrice >= 1_000_000 ? 'supreme' : cleanPrice >= 100_000 ? 'legendary' : 'epic',
          accent: 'from-amber-400 via-yellow-400 to-orange-500',
          durationMs: cleanDuration,
          animationType: normalized.mediaType,
          isEnabled: true,
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanSubtitle) docData.subtitle = cleanSubtitle;
        if (normalized.mediaType === 'video') {
          docData.videoUrl = normalized.mediaUrl;
          if (normalized.posterUrl) docData.thumbnailUrl = normalized.posterUrl;
        } else {
          docData.imageUrl = normalized.mediaUrl;
          docData.thumbnailUrl = normalized.posterUrl || normalized.mediaUrl;
        }
        await setDoc(doc(db, 'gifts', giftId), docData);
        showToast(`Saved "${cleanName}" — now live for all users!`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `gifts/${giftId}`);
        return false;
      }
    }

    try {
      let videoUrl: string | undefined;
      let imageUrl: string | undefined;
      let thumbnailUrl: string | undefined;
      let animationType: 'video' | 'image' | 'effect' = 'effect';

      if (payload.animationFile) {
        const file = payload.animationFile;
        if (file.size > 25 * 1024 * 1024) {
          showToast('Gift file is too large (max 25MB).');
          return false;
        }
        const fbToken = await getAuthToken();
        const uploadRes = await fetch('/api/admin/gifts/cloudinary-upload', {
          method: 'POST',
          headers: {
            ...(fbToken ? { Authorization: `Bearer ${fbToken}` } : {}),
            'Content-Type': file.type || 'application/octet-stream',
            'X-Gift-Mime': file.type || 'video/mp4',
          },
          body: file,
        });
        const uploadData = (await uploadRes.json().catch(() => ({}))) as {
          ok?: boolean;
          url?: string;
          animationType?: 'video' | 'image';
          error?: string;
        };
        if (!uploadRes.ok || !uploadData?.ok || !uploadData?.url) {
          showToast(
            uploadData?.error ||
              'Cloudinary upload failed. Paste a free Cloudinary link (https://res.cloudinary.com/...) instead.'
          );
          return false;
        }
        if (uploadData.animationType === 'video') {
          videoUrl = uploadData.url;
          animationType = 'video';
        } else {
          imageUrl = uploadData.url;
          thumbnailUrl = uploadData.url;
          animationType = 'image';
        }
      }

      const docData: Record<string, unknown> = {
        giftId,
        name: cleanName,
        price: cleanPrice,
        icon: cleanIcon,
        tab: 'gifts',
        category: payload.category,
        tier: cleanPrice >= 1_000_000 ? 'supreme' : cleanPrice >= 100_000 ? 'legendary' : 'epic',
        accent: 'from-amber-400 via-yellow-400 to-orange-500',
        durationMs: cleanDuration,
        animationType,
        isEnabled: true,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanSubtitle) docData.subtitle = cleanSubtitle;
      if (videoUrl) docData.videoUrl = videoUrl;
      if (imageUrl) docData.imageUrl = imageUrl;
      if (thumbnailUrl) docData.thumbnailUrl = thumbnailUrl;

      await setDoc(doc(db, 'gifts', giftId), docData);
      showToast(`🎁 Saved "${cleanName}" (Cloudinary link synced in Firestore for all users)!`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `gifts/${giftId}`);
      return false;
    }
  };

  const ownerDeleteGift: AppContextType['ownerDeleteGift'] = async (giftId) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await deleteDoc(doc(db, 'gifts', giftId));
      showToast('Gift deleted from Firestore');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gifts/${giftId}`);
      return false;
    }
  };

  const ownerToggleGift: AppContextType['ownerToggleGift'] = async (giftId, nextEnabled) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await updateDoc(doc(db, 'gifts', giftId), {
        isEnabled: nextEnabled,
        updatedAt: serverTimestamp(),
      });
      showToast(nextEnabled ? 'Gift enabled for all rooms' : 'Gift hidden from rooms');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `gifts/${giftId}`);
      return false;
    }
  };

  const ownerCreateFrame: AppContextType['ownerCreateFrame'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const cleanName = payload.name.trim().slice(0, 48);
    const cleanPrice = Math.max(0, Math.floor(Number(payload.priceCoins) || 0));
    const cleanDays = Math.min(3650, Math.max(1, Math.floor(Number(payload.durationDays) || 30)));
    const normalized = normalizeCloudinaryFrameUrl(payload.cloudinaryUrl || '');
    if (!cleanName || !normalized) {
      showToast('Enter a frame name and valid https:// Cloudinary link.');
      return false;
    }
    const frameId = `cframe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const cleanDesc = (payload.description || '').trim().slice(0, 160);
    const hasCustomScale = typeof payload.scalePct === 'number' && payload.scalePct >= 100;
    const scalePct = hasCustomScale ? Math.min(300, Math.max(100, Math.floor(payload.scalePct!))) : undefined;
    try {
      const docData: Record<string, unknown> = {
        frameId,
        name: cleanName,
        priceCoins: cleanPrice,
        durationDays: cleanDays,
        category: payload.category,
        mediaUrl: normalized.mediaUrl,
        mediaType: normalized.mediaType,
        isEnabled: true,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (scalePct !== undefined) docData.scalePct = scalePct;
      if (cleanDesc) docData.description = cleanDesc;
      if (normalized.posterUrl) docData.posterUrl = normalized.posterUrl;
      await setDoc(doc(db, 'frames', frameId), docData);
      showToast(`Saved frame "${cleanName}" — now live in Frame Shop!`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `frames/${frameId}`);
      return false;
    }
  };

  const ownerDeleteFrame: AppContextType['ownerDeleteFrame'] = async (frameId) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await deleteDoc(doc(db, 'frames', frameId));
      showToast('Frame deleted');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `frames/${frameId}`);
      return false;
    }
  };

  const ownerToggleFrame: AppContextType['ownerToggleFrame'] = async (frameId, nextEnabled) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await updateDoc(doc(db, 'frames', frameId), {
        isEnabled: nextEnabled,
        updatedAt: serverTimestamp(),
      });
      showToast(nextEnabled ? 'Frame enabled for all users' : 'Frame hidden');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `frames/${frameId}`);
      return false;
    }
  };

  const ownerCreateTheme: AppContextType['ownerCreateTheme'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const cleanName = payload.name.trim().slice(0, 48);
    const cleanUrdu = (payload.urduName || '').trim().slice(0, 64);
    const cleanPrice = Math.max(0, Math.floor(Number(payload.priceCoins) || 0));
    const cleanBadge = (payload.badge || 'PREMIUM').trim().slice(0, 24).toUpperCase();
    const cleanDesc = (payload.description || '').trim().slice(0, 160);
    const normalized = normalizeCloudinaryUrl(payload.cloudinaryUrl || '');
    if (!cleanName || !normalized) {
      showToast('Enter a theme name and valid https:// Cloudinary link.');
      return false;
    }
    const themeId = `ctheme-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      const docData: Record<string, unknown> = {
        themeId,
        name: cleanName,
        priceCoins: cleanPrice,
        badge: cleanBadge || 'PREMIUM',
        mediaUrl: normalized.mediaUrl,
        mediaType: normalized.mediaType,
        isEnabled: true,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanUrdu) docData.urduName = cleanUrdu;
      if (cleanDesc) docData.description = cleanDesc;
      if (normalized.posterUrl) docData.posterUrl = normalized.posterUrl;
      await setDoc(doc(db, 'themes', themeId), docData);
      showToast(`Saved theme "${cleanName}" — now live for all rooms!`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `themes/${themeId}`);
      return false;
    }
  };

  const ownerDeleteTheme: AppContextType['ownerDeleteTheme'] = async (themeId) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await deleteDoc(doc(db, 'themes', themeId));
      showToast('Theme deleted');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `themes/${themeId}`);
      return false;
    }
  };

  const ownerToggleTheme: AppContextType['ownerToggleTheme'] = async (themeId, nextEnabled) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    try {
      await updateDoc(doc(db, 'themes', themeId), {
        isEnabled: nextEnabled,
        updatedAt: serverTimestamp(),
      });
      showToast(nextEnabled ? 'Theme enabled for all users' : 'Theme hidden');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `themes/${themeId}`);
      return false;
    }
  };

  // Sync public Greedy Baby & Triple Seven status on boot for signed-out or fresh sessions
  useEffect(() => {
    fetch('/api/games/greedy-baby/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          setGreedyBabyConfig({
            enabled: d.enabled !== false,
            betSeconds: Math.max(10, Math.min(60, Math.floor(Number(d.betSeconds) || 30))),
          });
        }
      })
      .catch(() => {});

    fetch('/api/games/triple-seven/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          const minBet = Math.max(50, Math.min(1000000, Math.floor(Number(d.minBet) || 100)));
          const maxBet = Math.max(minBet, Math.min(10000000, Math.floor(Number(d.maxBet) || 100000)));
          setTripleSevenConfig({
            enabled: d.enabled !== false,
            minBet,
            maxBet,
          });
        }
      })
      .catch(() => {});
  }, []);

  const ownerFetchGreedyBabyConfig: AppContextType['ownerFetchGreedyBabyConfig'] = async () => {
    if (!isCurrentVerifiedOwner()) return null;
    try {
      const fbToken = firebaseUser ? await firebaseUser.getIdToken() : '';
      const res = await fetch('/api/admin/greedy-baby/config', {
        headers: {
          ...(fbToken ? { Authorization: `Bearer ${fbToken}` } : {}),
        },
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.ok && data.config) return data.config;
      return null;
    } catch {
      return null;
    }
  };

  const ownerUpdateGreedyBabyConfig: AppContextType['ownerUpdateGreedyBabyConfig'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const cleanSeconds = Math.max(10, Math.min(60, Math.floor(Number(payload.betSeconds) || 30)));
    try {
      const fbToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/admin/greedy-baby/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(fbToken ? { Authorization: `Bearer ${fbToken}` } : {}),
        },
        body: JSON.stringify({
          enabled: Boolean(payload.enabled),
          betSeconds: cleanSeconds,
          nextMode: payload.nextMode,
          nextItemId: payload.nextItemId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        showToast(data?.error || 'Failed to update Greedy Baby settings');
        return false;
      }

      // Mirror public fields (never forced round override) to Firestore for real-time sync
      try {
        await setDoc(doc(db, 'gameConfig', 'greedyBaby'), {
          enabled: Boolean(payload.enabled),
          betSeconds: cleanSeconds,
          updatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Server state already updated; Firestore mirror is best-effort
      }

      setGreedyBabyConfig({
        enabled: Boolean(payload.enabled),
        betSeconds: cleanSeconds,
      });
      showToast('Greedy Baby settings saved!');
      return true;
    } catch {
      showToast('Unable to save Greedy Baby settings');
      return false;
    }
  };

  const ownerFetchTripleSevenConfig: AppContextType['ownerFetchTripleSevenConfig'] = async () => {
    if (!isCurrentVerifiedOwner()) return null;
    try {
      const fbToken = firebaseUser ? await firebaseUser.getIdToken() : '';
      const res = await fetch('/api/admin/triple-seven/config', {
        headers: {
          ...(fbToken ? { Authorization: `Bearer ${fbToken}` } : {}),
        },
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.ok && data.config) return data.config;
      return null;
    } catch {
      return null;
    }
  };

  const ownerUpdateTripleSevenConfig: AppContextType['ownerUpdateTripleSevenConfig'] = async (payload) => {
    if (!isCurrentVerifiedOwner() || !firebaseUser?.uid) {
      showToast('Owner access required');
      return false;
    }
    const minBet = Math.max(50, Math.min(1000000, Math.floor(Number(payload.minBet) || 100)));
    const maxBet = Math.max(minBet, Math.min(10000000, Math.floor(Number(payload.maxBet) || 100000)));
    const winRatePercent = Math.max(5, Math.min(95, Math.floor(Number(payload.winRatePercent) || 38)));
    try {
      const fbToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/admin/triple-seven/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(fbToken ? { Authorization: `Bearer ${fbToken}` } : {}),
        },
        body: JSON.stringify({
          enabled: Boolean(payload.enabled),
          minBet,
          maxBet,
          winRatePercent,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        showToast(data?.error || 'Failed to update Triple Seven settings');
        return false;
      }
      setTripleSevenConfig({
        enabled: Boolean(payload.enabled),
        minBet,
        maxBet,
      });
      showToast('Triple Seven Slot settings saved!');
      return true;
    } catch {
      showToast('Unable to save Triple Seven settings');
      return false;
    }
  };

  const toggleFullScreenGiftAnimation = () => {
    setUser((prev) => ({
      ...prev,
      fullScreenGiftAnimation: !(prev.fullScreenGiftAnimation ?? true),
    }));
  };

  const ownerModerateUser = (targetId: string, action: 'ban' | 'unban' | 'kick' | 'mute' | 'unmute') => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const cloudPatch: Record<string, unknown> = {};
    if (action === 'ban') cloudPatch.isBanned = true;
    if (action === 'unban') cloudPatch.isBanned = false;
    if (action === 'mute') cloudPatch.isMutedByOwner = true;
    if (action === 'unmute') cloudPatch.isMutedByOwner = false;

    applyToTargetUser(
      targetId,
      (u) => ({
        ...u,
        isBanned: action === 'ban' ? true : action === 'unban' ? false : u.isBanned,
        isMuted: action === 'mute' ? true : action === 'unmute' ? false : u.isMuted,
      }),
      (s) => ({
        ...s,
        isBanned: action === 'ban' ? true : action === 'unban' ? false : s.isBanned,
        isMutedByOwner: action === 'mute' ? true : action === 'unmute' ? false : s.isMutedByOwner,
      }),
      cloudPatch
    );
    if ((action === 'mute' || action === 'kick') && firebaseUser && activeRoom?.roomId) {
      void firebaseUser
        .getIdToken()
        .then((idToken) =>
          fetch('/api/livekit/moderate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              room: activeRoom.roomId,
              identity: targetId,
              action,
            }),
          })
        )
        .catch(() => {});
    }
    showToast(`Owner action applied: ${action.toUpperCase()}`);
  };

  const ownerCreateOfficialRoom = (title: string, category: LiveRoom['category'], hostName?: string) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    const cleanHost = (hostName || '').trim() || user.nickname.trim() || 'Mehfil Owner';
    const roomIdStr = allocateUniqueRoomIdSync();
    const cleanTitle = safeStr(title, 64) || 'Official Mehfil Room';
    const cleanAvatar = sanitizeImageUrl(user.avatarUrl) || undefined;
    const newRoom: LiveRoom = {
      id: roomIdStr,
      roomId: roomIdStr,
      title: cleanTitle,
      description: 'Official Verified Room · Welcome to Mehfil Life',
      hostUid: firebaseUser?.uid,
      hostName: cleanHost,
      hostAvatar: cleanAvatar,
      roomAvatar: cleanAvatar,
      hostLevel: user.level,
      hostGender: user.gender || undefined,
      hostIsOwner: true,
      hostIsOfficial: true,
      isOfficialRoom: true,
      category,
      viewers: 0,
      isPK: false,
      country: user.country || 'Global',
      countryFlag: user.countryFlag || '🌍',
      roomTag: 'OFFICIAL',
      seats: Array.from({ length: 8 }, (_, idx) => ({ index: idx + 1 })),
      initialChat: [
        { id: 'sys-1', sender: 'System', level: 0, text: 'Welcome to Mehfil Life', isSystem: true },
      ],
    };

    if (firebaseUser?.emailVerified) {
      try {
        void setDoc(
          doc(db, 'rooms', roomIdStr),
          stripUndefinedFields({
            roomId: roomIdStr,
            title: cleanTitle,
            description: 'Official Verified Room · Welcome to Mehfil Life',
            hostUid: firebaseUser.uid,
            hostName: safeStr(cleanHost, 48) || 'Mehfil Owner',
            hostAvatar: cleanAvatar || '',
            roomAvatar: cleanAvatar || '',
            hostLevel: user.level || 0,
            hostGender: user.gender || '',
            hostIsOwner: Boolean(user.isOwner),
            hostIsOfficial: true,
            isOfficialRoom: true,
            roomTag: 'OFFICIAL',
            category: category || 'popular',
            viewers: 0,
            isPK: false,
            country: safeStr(newRoom.country, 64),
            countryFlag: safeStr(newRoom.countryFlag, 16),
            seats: sanitizeRoomSeats(newRoom.seats),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ).catch(() => {});
      } catch {
        // ignore serialization error
      }
    }

    setAdminStore((prev) => ({ ...prev, rooms: [newRoom, ...prev.rooms] }));
    showToast(`Created Official Room: ${newRoom.title} (ID: ${roomIdStr})`);
  };

  const getRocketTierForAmount = (coins: number, giftName: string) => {
    const matching = [...ROOM_ROCKETS]
      .reverse()
      .find((r) => coins >= r.price || r.name.toLowerCase() === giftName.toLowerCase());
    if (matching) return matching;
    if (coins >= 200000) return ROOM_ROCKETS[0];
    return null;
  };

  const clearRocketBroadcast = () => setActiveRocketBroadcast(null);

  const previewRocket = (rocketName: string, price: number) => {
    const senderName = user.nickname.trim() || (user.isOwner ? 'Mehfil Owner' : 'Guest User');
    setActiveRocketBroadcast({
      id: `rocket-prev-${Date.now()}`,
      senderName,
      senderGender: user.gender || undefined,
      rocketName,
      price,
      roomName: activeRoom?.title || 'Mehfil Life',
      isNewTopGifter: true,
      isPreview: true,
    });
  };

  const recordRoomGift = (
    recipientName: string,
    giftName: string,
    coins: number,
    quantity: number,
    roomName: string,
    isRocket?: boolean,
    _skipCloudLog?: boolean
  ) => {
    const now = formatLocalTime();
    const senderName = user.nickname.trim() || (user.isOwner ? 'Mehfil Owner' : 'Guest User');
    const senderKey = user.userId || senderName;

    const rec: GiftRecord = {
      id: `grec-${Date.now()}`,
      senderName,
      recipientName,
      giftName,
      coins,
      quantity,
      roomName,
      date: now,
    };
    const tx: CoinTransaction = {
      id: `tx-gift-${Date.now()}`,
      type: 'gift-sent',
      amountCoins: -coins,
      method: 'Live Room Gift',
      status: 'Completed',
      date: now,
      note: `Sent ${giftName} x${quantity} to ${recipientName}`,
    };

    const currentBoard = adminStore.topGifterBoard || [];
    const prevTop = currentBoard[0];
    const existingEntry = currentBoard.find((e) => e.userId === senderKey || e.name === senderName);
    const updatedTotal = (existingEntry?.totalCoins || 0) + coins;
    const rocketMatch = getRocketTierForAmount(coins, giftName);
    const activeRocketLabel = rocketMatch?.name || existingEntry?.lastRocketName || 'Small Rocket';
    const activeRocketTierLabel = rocketMatch?.tierLabel || existingEntry?.lastRocketTier || 'Tier 1';

    const nextEntry: TopGifterEntry = {
      userId: senderKey,
      name: senderName,
      avatar: user.avatarUrl || undefined,
      gender: user.gender || undefined,
      totalCoins: updatedTotal,
      lastRocketName: activeRocketLabel,
      lastRocketTier: activeRocketTierLabel,
      roomName,
      updatedAt: now,
    };

    const nextBoard = [
      nextEntry,
      ...currentBoard.filter((e) => e.userId !== senderKey && e.name !== senderName),
    ].sort((a, b) => b.totalCoins - a.totalCoins);

    const becameNewTopGifter =
      nextBoard[0]?.name === senderName &&
      (!prevTop || prevTop.name !== senderName || updatedTotal > prevTop.totalCoins);

    const giftValuePkr = Math.round(coins * quantity * (coinRatePkr / coinRateCoins));
    const agencyCommPkr = Math.max(1, Math.round(giftValuePkr * 0.05));

    setAdminStore((prev) => {
      const updatedAgencies = (prev.agencies || []).map((ag) => {
        const matchedHost = ag.hosts.find(
          (h) =>
            h.name.toLowerCase() === recipientName.toLowerCase() ||
            (activeRoom?.roomId && h.userId === activeRoom.roomId)
        );
        if (!matchedHost) return ag;
        return {
          ...ag,
          totalEarningsPkr: ag.totalEarningsPkr + agencyCommPkr,
          hosts: ag.hosts.map((h) =>
            h.userId === matchedHost.userId
              ? { ...h, earningsPkr: h.earningsPkr + agencyCommPkr }
              : h
          ),
        };
      });

      return {
        ...prev,
        giftsLog: [rec, ...prev.giftsLog],
        coinHistory: [tx, ...prev.coinHistory],
        topGifterBoard: nextBoard,
        agencies: updatedAgencies,
      };
    });

    if (isRocket && ROOM_ROCKETS.length > 0) {
      setActiveRocketBroadcast({
        id: `rocket-${Date.now()}`,
        senderName,
        rocketName: rocketMatch?.name || giftName,
        price: coins,
        roomName,
        isNewTopGifter: becameNewTopGifter,
        isPreview: false,
      });
    }
  };

  const recordDirectProfileGift = (
    recipient: { uid?: string; userId?: string; name: string },
    giftName: string,
    coins: number,
    quantity: number
  ) => {
    const cleanTargetName = recipient.name.trim() || 'Mehfil User';
    recordRoomGift(cleanTargetName, giftName, coins, quantity, 'Profile Gift', false, true);
    if (recipient.uid && firebaseUser?.emailVerified && recipient.uid !== firebaseUser.uid) {
      const senderLabel = user.nickname.trim() || 'Someone';
      void pushNotificationToUser(
        recipient.uid,
        'gift',
        `🎁 ${senderLabel} sent you ${giftName} x${quantity}!`,
        `Worth ${coins.toLocaleString()} Coins via your Mehfil Life Profile.`
      ).catch(() => {});
    }
  };

  const saveOwnerBankDetails = (details: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    branchCode: string;
  }) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    setAdminStore((prev) => ({
      ...prev,
      ownerBankDetails: details,
    }));
    showToast('Owner Bank Account details saved successfully! Online recharges will route directly to this bank account.');
  };

  const giftEarningsPkr = 0;
  const rechargeEarningsPkr = 0;
  const inviteCommissionDeductionsPkr = 0;
  const totalEarningsPkr = 0;
  const todayEarningsPkr = 0;
  const monthEarningsPkr = 0;
  const pendingPayoutPkr = 0;
  const paidPayoutPkr = 0;

  const ownerWithdrawToBank = async (
    method: string,
    targetAccount: string,
    amountPkr: number
  ): Promise<boolean> => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return false;
    }
    const cleanAmt = Math.floor(Number(amountPkr) || 0);
    const availableBalance = Math.max(0, totalEarningsPkr - paidPayoutPkr - pendingPayoutPkr);
    if (cleanAmt <= 0) {
      showToast('Enter a valid payout amount greater than 0');
      return false;
    }
    if (cleanAmt > availableBalance) {
      showToast(`Amount exceeds available balance (Rs. ${availableBalance.toLocaleString()} PKR)`);
      return false;
    }
    const payoutId = `payout-${Date.now()}`;
    const now = formatLocalTime();
    const record = {
      id: payoutId,
      method,
      account: targetAccount,
      pkrAmount: cleanAmt,
      status: 'Pending' as const,
      date: now,
    };
    setAdminStore((prev) => ({
      ...prev,
      ownerPayoutHistory: [record, ...(prev.ownerPayoutHistory || [])],
    }));
    showToast(`Withdrawal of Rs. ${cleanAmt.toLocaleString()} PKR requested via ${method} (${targetAccount}). Processing payout to bank...`);
    return true;
  };

  const cancelOwnerPayout = (payoutId: string) => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    setAdminStore((prev) => ({
      ...prev,
      ownerPayoutHistory: (prev.ownerPayoutHistory || []).filter((p) => p.id !== payoutId),
    }));
    showToast('Withdrawal request cancelled and reset to Rs. 0.');
  };

  const ownerEarnings = {
    totalEarningsPkr,
    todayEarningsPkr,
    monthEarningsPkr,
    pendingPayoutPkr,
    paidPayoutPkr,
    giftEarningsPkr,
    rechargeEarningsPkr,
    inviteCommissionDeductionsPkr,
  };

  const submitReport = (targetId: string, reason: string) => {
    void submitUserReport(targetId, `User ${targetId}`, reason);
  };

  const resolveReport = (reportId: string) => {
    void ownerTakeReportAction(reportId, 'resolve');
  };

  const submitUserReport = async (
    targetId: string,
    targetName: string,
    reason: string,
    details = '',
    roomTitle = ''
  ): Promise<boolean> => {
    const reportId = `rep-${Date.now()}`;
    const newRep: ReportRecord = {
      id: reportId,
      reporterName: user.nickname || 'User',
      reporterId: user.userId,
      targetId,
      targetName,
      reason,
      details,
      roomTitle,
      date: formatLocalTime(),
      status: 'Open',
    };

    setAdminStore((prev) => ({
      ...prev,
      reports: [newRep, ...(prev.reports || [])],
    }));

    if (firebaseUser?.emailVerified) {
      try {
        await setDoc(doc(db, 'reports', reportId), {
          id: reportId,
          reporterUid: firebaseUser.uid,
          reporterName: safeStr(user.nickname || 'User', 48),
          reporterId: safeStr(user.userId || firebaseUser.uid, 64),
          targetId: safeStr(targetId, 64),
          targetName: safeStr(targetName, 48),
          reason: safeStr(reason, 160) || 'Report',
          details: safeStr(details, 500),
          roomTitle: safeStr(roomTitle, 64),
          date: safeStr(newRep.date, 40),
          status: 'Open',
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.error('Report Firestore error:', e);
      }
    }
    return true;
  };

  const ownerTakeReportAction = async (
    reportId: string,
    action: 'warn' | 'mute' | 'ban' | 'resolve',
    note?: string
  ): Promise<boolean> => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Only Owner Admin can take moderation actions');
      return false;
    }
    const rep = adminStore.reports?.find((r) => r.id === reportId);
    if (!rep) return false;

    const actionLabel =
      action === 'warn'
        ? 'Warned'
        : action === 'mute'
          ? 'Muted'
          : action === 'ban'
            ? 'Banned'
            : 'Resolved';

    if (action === 'ban') {
      ownerModerateUser(rep.targetId, 'ban');
    } else if (action === 'mute') {
      ownerModerateUser(rep.targetId, 'mute');
    }

    setAdminStore((prev) => ({
      ...prev,
      reports: (prev.reports || []).map((r) =>
        r.id === reportId ? { ...r, status: actionLabel, actionTaken: note || `Action: ${actionLabel}` } : r
      ),
    }));

    showToast(`Moderation action taken: ${actionLabel} applied to user ID ${rep.targetId}`);
    return true;
  };

  const toggleBlockUser = (targetUserId: string) => {
    const cleanId = (targetUserId || '').trim();
    if (!cleanId || cleanId === user.userId) return;
    const isCurrentlyBlocked = user.blockedUsers?.includes(cleanId);
    setUser((prev) => {
      const nextBlocked = isCurrentlyBlocked
        ? (prev.blockedUsers || []).filter((id) => id !== cleanId)
        : [...(prev.blockedUsers || []), cleanId];
      return { ...prev, blockedUsers: nextBlocked };
    });
    showToast(isCurrentlyBlocked ? `Unblocked User ${cleanId}` : `Blocked User ${cleanId}. Their messages will be hidden.`);
  };

  const submitHostVerification = async (
    realName: string,
    cnicOrId: string,
    cnicPhotoUrl: string,
    selfiePhotoUrl: string
  ): Promise<boolean> => {
    const now = formatLocalTime();
    const reqId = `host-req-${Date.now()}`;
    const newReq: HostVerificationRequest = {
      id: reqId,
      userId: user.userId || 'User',
      userName: user.nickname || 'Mehfil User',
      realName,
      cnicOrId,
      cnicPhotoUrl,
      selfiePhotoUrl,
      appliedAt: now,
      status: 'pending',
    };

    setAdminStore((prev) => ({
      ...prev,
      hostVerificationRequests: [newReq, ...(prev.hostVerificationRequests || [])],
    }));

    setUser((prev) => ({
      ...prev,
      hostVerification: {
        status: 'pending',
        realName,
        cnicOrId,
        cnicPhotoUrl,
        selfiePhotoUrl,
        appliedAt: now,
      },
    }));

    if (firebaseUser?.emailVerified) {
      try {
        await setDoc(doc(db, 'hostVerifications', reqId), {
          id: reqId,
          uid: firebaseUser.uid,
          userId: safeStr(user.userId || firebaseUser.uid, 32),
          userName: safeStr(user.nickname || 'Mehfil User', 48),
          realName: safeStr(realName, 80),
          cnicOrId: safeStr(cnicOrId, 40),
          cnicPhotoUrl: safeStr(cnicPhotoUrl, 1024),
          selfiePhotoUrl: safeStr(selfiePhotoUrl, 1024),
          appliedAt: safeStr(now, 40),
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.error('Error saving host verification in Firestore:', e);
      }
    }
    return true;
  };

  const reviewHostVerification = async (
    requestId: string,
    decision: 'approved' | 'rejected',
    notes?: string
  ): Promise<boolean> => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Only Owner Admin can approve or reject Host Verifications');
      return false;
    }
    const targetReq = adminStore.hostVerificationRequests?.find((r) => r.id === requestId);
    if (!targetReq) return false;

    setAdminStore((prev) => ({
      ...prev,
      hostVerificationRequests: (prev.hostVerificationRequests || []).map((r) =>
        r.id === requestId ? { ...r, status: decision, adminNotes: notes } : r
      ),
      managedUsers: (prev.managedUsers || []).map((u) =>
        u.userId === targetReq.userId
          ? { ...u, isOfficialHost: decision === 'approved' }
          : u
      ),
    }));

    if (user.userId === targetReq.userId) {
      setUser((prev) => ({
        ...prev,
        isOfficialHost: decision === 'approved',
        hostVerification: prev.hostVerification
          ? { ...prev.hostVerification, status: decision, adminNotes: notes }
          : undefined,
      }));
    }

    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'hostVerifications', requestId), {
          status: decision,
          adminNotes: notes || '',
          updatedAt: serverTimestamp(),
        });
      } catch (e) {
        console.error('Firestore update error:', e);
      }
    }

    showToast(
      decision === 'approved'
        ? `Approved Host: ${targetReq.realName} (ID: ${targetReq.userId})`
        : `Rejected Host Request for ID: ${targetReq.userId}`
    );
    return true;
  };

  const claimWelcomeGift = () => {
    setUser((prev) => ({
      ...prev,
      coins: (prev.coins || 0) + 50,
      hasReceivedWelcomeGift: true,
    }));
    setShowWelcomeGiftModal(false);
    showToast('🎉 Welcome to Mehfil Life! 50 Free Coins credited to your balance.');
    const tx: CoinTransaction = {
      id: `tx-welcome-${Date.now()}`,
      type: 'daily',
      amountCoins: 50,
      method: 'Welcome Gift',
      status: 'Completed',
      date: formatLocalTime(),
      note: 'New User 50 Free Coins Welcome Gift',
    };
    setAdminStore((prev) => ({ ...prev, coinHistory: [tx, ...prev.coinHistory] }));
  };

  const createAgency = async (name: string, code: string): Promise<boolean> => {
    const agencyId = `ag-${Date.now()}`;
    const cleanCode = code.trim().toUpperCase();
    if (adminStore.agencies?.some((a) => a.code === cleanCode)) {
      showToast('This Agency Code is already taken. Choose another code.');
      return false;
    }
    const newAgency: Agency = {
      id: agencyId,
      name,
      code: cleanCode,
      ownerUserId: user.userId || 'Owner',
      ownerName: user.nickname || 'Owner',
      createdAt: formatLocalTime().split(' ')[0],
      totalEarningsPkr: 0,
      hosts: [],
    };
    setAdminStore((prev) => ({
      ...prev,
      agencies: [newAgency, ...(prev.agencies || [])],
    }));
    setUser((prev) => ({
      ...prev,
      agencyId,
      agencyName: name,
      agencyRole: 'owner',
      agencyEarningsPkr: 0,
    }));
    showToast(`Agency "${name}" created successfully! Code: ${cleanCode}`);
    return true;
  };

  const joinAgency = async (code: string): Promise<boolean> => {
    const cleanCode = code.trim().toUpperCase();
    const targetAgency = adminStore.agencies?.find((a) => a.code === cleanCode);
    if (!targetAgency) {
      showToast('Agency Code not found. Please check and try again.');
      return false;
    }
    if (targetAgency.hosts.length >= 20) {
      showToast('This Agency already has the maximum 20 hosts.');
      return false;
    }
    if (targetAgency.hosts.some((h) => h.userId === user.userId)) {
      showToast('You are already a member of this Agency.');
      return false;
    }

    const hostEntry = {
      userId: user.userId || 'Host',
      name: user.nickname || 'Host',
      avatar: user.avatarUrl,
      joinedAt: formatLocalTime().split(' ')[0],
      earningsPkr: 0,
    };

    setAdminStore((prev) => ({
      ...prev,
      agencies: (prev.agencies || []).map((ag) =>
        ag.id === targetAgency.id
          ? { ...ag, hosts: [...ag.hosts, hostEntry] }
          : ag
      ),
    }));

    setUser((prev) => ({
      ...prev,
      agencyId: targetAgency.id,
      agencyName: targetAgency.name,
      agencyRole: 'host',
    }));

    showToast(`Successfully joined Agency "${targetAgency.name}"!`);
    return true;
  };

  const leaveAgency = async (): Promise<boolean> => {
    if (!user.agencyId) return false;
    setAdminStore((prev) => ({
      ...prev,
      agencies: (prev.agencies || []).map((ag) =>
        ag.id === user.agencyId
          ? { ...ag, hosts: ag.hosts.filter((h) => h.userId !== user.userId) }
          : ag
      ),
    }));
    setUser((prev) => ({
      ...prev,
      agencyId: undefined,
      agencyName: undefined,
      agencyRole: 'none',
    }));
    showToast('You have left the agency.');
    return true;
  };

  const removeHostFromAgency = async (agencyId: string, hostUserId: string): Promise<boolean> => {
    setAdminStore((prev) => ({
      ...prev,
      agencies: (prev.agencies || []).map((ag) =>
        ag.id === agencyId
          ? { ...ag, hosts: ag.hosts.filter((h) => h.userId !== hostUserId) }
          : ag
      ),
    }));
    showToast(`Removed host ID ${hostUserId} from agency`);
    return true;
  };

  const toggleHostTimerSetting = () => {
    if (!isCurrentVerifiedOwner()) {
      showToast('Owner access required');
      return;
    }
    setAdminStore((prev) => {
      const next = !prev.hostTimerEnabled;
      showToast(next ? 'Host 3-Hour Sitting Timer Enabled' : 'Host 3-Hour Sitting Timer Disabled');
      return { ...prev, hostTimerEnabled: next };
    });
  };

  // ==================== PROFILE ONBOARDING ====================
  const completeOnboardingProfile: AppContextType['completeOnboardingProfile'] = ({
    name,
    gender,
    avatarUrl,
    country,
    countryCode,
    countryFlag,
    language,
    referralCode,
  }) => {
    const cleanName = safeStr(name, 48);
    if (!cleanName) return;
    const activeFbUser = auth.currentUser || firebaseUser;
    const isFixedOwner = isFixedOwnerGoogleUser();
    const validExistingId =
      user.userId && /^\d{6,10}$/.test(user.userId) && user.userId !== OWNER_USER_ID
        ? user.userId
        : '';
    const assignedId = isFixedOwner ? OWNER_USER_ID : validExistingId;
    const cleanRef = (referralCode || user.referredByInviterId || '').trim();
    const now = Date.now();
    const canBindRef = /^\d{6,10}$/.test(cleanRef) && cleanRef !== assignedId;
    const ownerActive = isVerifiedOwnerIdentity(
      activeFbUser?.email,
      assignedId,
      activeFbUser?.emailVerified
    );

    const updatedUser: UserState = {
      ...user,
      firebaseUid: activeFbUser?.uid || user.firebaseUid,
      nickname: cleanName,
      gender: user.gender || gender,
      avatarUrl: sanitizeImageUrl(avatarUrl) || user.avatarUrl || '',
      country: country || user.country,
      countryCode: countryCode || user.countryCode,
      countryFlag: countryFlag || user.countryFlag,
      language: language || user.language,
      profileCompleted: true,
      userId: assignedId,
      level: Math.max(1, user.level || 1),
      isOwner: ownerActive,
      isOfficial: ownerActive ? true : false,
      isOfficialHost: ownerActive ? true : false,
      isOfficialReseller: ownerActive ? true : false,
      referredByInviterId: canBindRef ? cleanRef : user.referredByInviterId,
      referredAt: canBindRef ? now : user.referredAt,
      commissionExpiresAt: canBindRef ? now + INVITE_COMMISSION_MS : user.commissionExpiresAt,
    };

    setUser(updatedUser);
    if (activeFbUser) {
      void syncUserToCloud(updatedUser, activeFbUser)
        .then(() => {
          if (canBindRef) {
            bindInviterCode(cleanRef);
          }
        })
        .catch((err) => {
          console.error('[Onboarding] Failed to save profile to Firestore:', err);
          showToast('Failed to save profile to database. Please retry.');
        });
    } else {
      console.error('[Onboarding] No active Firebase Auth user; cannot save profile to Firestore.');
      showToast('Account not connected to database yet. Please sign in again.');
    }
    showToast(`Welcome to Mehfil Life, ${cleanName}! (ID: ${assignedId})`);
  };

  const getAuthToken = async (): Promise<string | null> => {
    if (firebaseUser) {
      try {
        return await firebaseUser.getIdToken();
      } catch {
        return null;
      }
    }
    return null;
  };

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        signInWithGoogle,
        getAuthToken,
        user,
        activeTab,
        subPage,
        setActiveTab,
        openSubPage,
        goBack,
        showDailyReward,
        setShowDailyReward,
        claimDailyReward,
        toast,
        showToast,
        activeRoom,
        joinRoom,
        lookupUserOrRoomById,
        searchUsersInCloud,
        profileStack,
        openUserProfile,
        backUserProfile,
        closeUserProfile,
        resolveCloudUserProfile,
        roomGiftRequest,
        requestRoomGiftForUser,
        clearRoomGiftRequest,
        registerRoomSeatActions,
        triggerRoomSeatLeave,
        triggerRoomSeatRemove,
        recordDirectProfileGift,
        openMyOwnRoom,
        leaveRoom,
        persistRoomState,
        persistRoomMessage,
        subscribeRoomMessages,
        subscribeRoomSeatSlots,
        syncRoomSeatSlot,
        sendRoomWsEvent,
        subscribeRoomWs,
        toggleFollowRoom,
        toggleFollowUser,
        cloudFollowing,
        cloudFollowers,
        cloudFriends,
        subscribeUserFollowGraph,
        rooms: adminStore.rooms,
        createRoom,
        updateRoomDetails,
        messages,
        markThreadRead,
        sendMessageToThread,
        openSellerChat,
        directConversations,
        activeDirectConvId,
        setActiveDirectConvId,
        openDirectConversation,
        sendDirectMessage,
        subscribeDirectMessages,
        notifications,
        unreadNotifCount,
        markNotificationRead,
        requestPushPermission,
        pushNotificationToUser,
        updateProfile,
        updateWhatsappNumber,
        rechargeCoins,
        submitRechargeOrder,
        approveOrRejectOrder,
        orders,
        buyCoinsWithMethod,
        sellCoinsToApp,
        resellerSellCoins,
        resellerSellCoinsByPkr,
        spendCoins,
        sendGiftTransaction,
        exchangeDiamonds,
        diamondRateConfig,
        diamondExchangeHistory,
        fetchDiamondRate,
        fetchDiamondExchangeHistory,
        bindPhone,
        toggleGoogleBind,
        toggleFacebookBind,
        cleanCache,
        setLanguage,
        togglePrivacyAvoidDisturbing,
        toggleSvipSetting,
        toggleMysteryUser,
        claimSvipDailyTreasure,
        recordSvipProgress,
        simulateSvipDowngrade,
        adminSvipConfig,
        saveAdminSvipTierConfig,
        submitFeedback,
        useCustomId,
        setProfileBackground,
        buyStoreItem,
        equipItem,
        updateDp,
        removeDp,
        applyQuickDpFrame,
        activeEntryPreview,
        playEntryPreview,
        clearEntryPreview,
        families,
        claimFamilyDailySignIn,
        createFamily,
        joinFamily,
        leaveFamily,
        sendCpInvite,
        sendFriendInvite,
        acceptCpOrFriendRequest,
        unbindCp,
        removeFriendSlot,
        logoutReset,
        managedUsers: adminStore.managedUsers,
        coinHistory: adminStore.coinHistory,
        recharges: adminStore.recharges,
        giftsLog: adminStore.giftsLog,
        reports: adminStore.reports,
        registerManagedUser,
        ownerToggleOfficial,
        ownerToggleOfficialHost,
        ownerToggleOfficialReseller,
        ownerGiveAssets,
        ownerGiveSellerCoinsByPkr,
        offlineCoinLogs,
        ownerAddOfflineCoins,
        adminSellerTopups,
        sellerConfig,
        ownerUpdateSellerConfig,
        ownerSaveSellerRecord,
        roomGifts: [...ROOM_GIFTS, ...customGifts.filter((g) => g.isEnabled !== false)].filter(
          (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
        ),
        customGifts,
        ownerCreateGift,
        ownerDeleteGift,
        ownerToggleGift,
        customFrames,
        allFrames: [
          ...customFrames.filter((f) => f.isEnabled !== false),
          ...LUXURY_FRAMES,
        ].filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx),
        ownerCreateFrame,
        ownerDeleteFrame,
        ownerToggleFrame,
        customThemes,
        allThemes: [
          ...customThemes.filter((t) => t.isEnabled !== false),
          ...ROOM_THEMES,
        ].filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx),
        ownerCreateTheme,
        ownerDeleteTheme,
        ownerToggleTheme,
        toggleFullScreenGiftAnimation,
        ownerModerateUser,
        ownerCreateOfficialRoom,
        recordRoomGift,
        submitReport,
        resolveReport,
        topGifterBoard: adminStore.topGifterBoard || [],
        topGifter: (adminStore.topGifterBoard || [])[0] || null,
        activeRocketBroadcast,
        clearRocketBroadcast,
        previewRocket,
        completeOnboardingProfile,
        buyOnlineCoinPackage,
        buyFromOfflineSeller,
        coinRatePkr,
        coinRateCoins,
        updateCoinRate,
        calculateCoinsFromPkr,
        calculatePkrFromCoins,
        sellerTransactions: adminStore.sellerTransactions || [],
        lookupUserById,
        bindInviterCode,
        withdrawCash,
        gameTopWinners,
        greedyBabyConfig,
        ownerFetchGreedyBabyConfig,
        ownerUpdateGreedyBabyConfig,
        tripleSevenConfig,
        ownerFetchTripleSevenConfig,
        ownerUpdateTripleSevenConfig,
        playServerGame,
        greedyLoadActiveRound,
        greedyLoadGlobalState,
        greedyPlaceBet,
        greedySettleRound,
        digGoldMine,
        ownerBankDetails: adminStore.ownerBankDetails || { bankName: 'HBL / Meezan Bank', accountTitle: 'Mehfil Life Official', accountNumber: '', branchCode: '' },
        saveOwnerBankDetails,
        ownerPayoutHistory: adminStore.ownerPayoutHistory || [],
        ownerWithdrawToBank,
        cancelOwnerPayout,
        ownerEarnings,
        showHostVerificationModal,
        setShowHostVerificationModal,
        submitHostVerification,
        hostVerificationRequests: adminStore.hostVerificationRequests || [],
        reviewHostVerification,
        showWelcomeGiftModal,
        setShowWelcomeGiftModal,
        claimWelcomeGift,
        agencies: adminStore.agencies || [],
        createAgency,
        joinAgency,
        leaveAgency,
        removeHostFromAgency,
        submitUserReport,
        ownerTakeReportAction,
        toggleBlockUser,
        hostTimerEnabled: Boolean(adminStore.hostTimerEnabled),
        toggleHostTimerSetting,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

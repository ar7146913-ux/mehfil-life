export type MainTab = 'home' | 'message' | 'me';

export type SubPage =
  | 'none'
  | 'wallet'
  | 'buy-coins'
  | 'sell-coins'
  | 'owner-panel'
  | 'earn-cash'
  | 'invite-friends'
  | 'svip'
  | 'gold-mine'
  | 'triple-seven'
  | 'medal'
  | 'level'
  | 'cp-friend'
  | 'family'
  | 'family-ranking'
  | 'store'
  | 'frame-shop'
  | 'vehicle-shop'
  | 'entry-shop'
  | 'my-items'
  | 'language'
  | 'help-feedback'
  | 'settings'
  | 'ranking'
  | 'leaderboard'
  | 'agency'
  | 'host-verification'
  | 'coin-seller'
  | 'rocket-game'
  | 'download-apk'
  | 'gift-gallery';

export interface DailyRewardDay {
  day: number;
  title: string;
  rewardType: 'coins' | 'frame' | 'vehicle' | 'bundle';
  amountLabel: string;
  coinsValue: number;
  itemId?: string;
  isBigReward?: boolean;
}

export interface LiveRoom {
  id: string;
  roomId: string;
  title: string;
  description: string;
  hostName: string;
  hostUid?: string;
  hostAvatar?: string;
  roomAvatar?: string;
  hostLevel: number;
  hostGender?: 'Male' | 'Female' | '';
  hostIsOwner?: boolean;
  hostIsOfficial?: boolean;
  isOfficialRoom?: boolean;
  category: 'popular' | 'game' | 'video-music';
  viewers: number;
  isPK: boolean;
  pkOpponent?: string;
  pkLeftScore?: number;
  pkRightScore?: number;
  country: string;
  countryFlag: string;
  roomTag: string;
  seats: {
    index: number;
    occupiedBy?: string;
    avatar?: string;
    gender?: 'Male' | 'Female' | '';
    isMuted?: boolean;
    isSpeaking?: boolean;
  }[];
  initialChat: {
    id: string;
    sender: string;
    senderId?: string;
    senderAvatar?: string;
    senderGender?: 'Male' | 'Female' | '';
    level: number;
    text: string;
    isSystem?: boolean;
  }[];
}

export interface OfficialSeller {
  id: string;
  name: string;
  city: string;
  rateNote: string;
  badge: string;
  whatsapp: string;
  responseTime: string;
  rating: string;
}

export interface SVIPTierPerks {
  identity: string;
  coinsReward: string;
  coinsRewardNum: number;
  title: string;
  medal: string;
  dailyTreasure: string;
  dailyTreasureMultiplier: number;
  frame: string;
  roomCard: string;
  chatBubble: string;
  micWave: string;
  vehicle: string;
  privilegesCount: number;
  extraPerks?: string[];
  customFrameId?: string;
  customVehicleId?: string;
  customGiftId?: string;
  customGiftName?: string;
}

export interface SVIPTier {
  level: number;
  name: string;
  animal: string;
  animalEmoji: string;
  requiredPoints: number;
  themeColor: string;
  isGoldenTier: boolean;
  perks: SVIPTierPerks;
}

export interface SVIPPrivilegeDef {
  id: string;
  name: string;
  urduName: string;
  minLevel: number;
  category: 'social' | 'display' | 'room' | 'protection' | 'special';
  icon: string;
  description: string;
}

export interface AdminSVIPTierConfig {
  frameId?: string;
  frameName?: string;
  frameUrl?: string;
  vehicleId?: string;
  vehicleName?: string;
  vehicleUrl?: string;
  giftId?: string;
  giftName?: string;
  giftIcon?: string;
  giftPriceCoins?: number;
  coinsRewardNum?: number;
  title?: string;
  medalName?: string;
  requiredPoints?: number;
}

export type AdminSVIPMap = Record<number, AdminSVIPTierConfig>;

export interface MedalItem {
  id: string;
  name: string;
  category: 'achievement' | 'gift' | 'activity';
  description: string;
  stars: number;
  maxStars: number;
  locked: boolean;
  requirement: string;
  accent: string;
}

export interface LevelRewardItem {
  id: string;
  name: string;
  minLevel: number;
  category: 'badge' | 'medal' | 'frame' | 'vehicle' | 'opening' | 'entrance';
  state: 'locked' | 'expired' | 'unlocked';
  tierLabel?: string;
  accent: string;
}

export interface CustomIDCard {
  id: string;
  digitsLabel: string;
  samplePattern: string;
  requirement: string;
  state: 'used' | 'use';
}

export type LuxuryCategory =
  | 'Golden'
  | 'Diamond'
  | 'Royal'
  | 'King'
  | 'Fire'
  | 'Ice'
  | 'Rainbow'
  | 'Cute';

export type LuxuryEffectStyle =
  | 'golden-shine'
  | 'diamond-sparkle'
  | 'neon-glow'
  | 'animated-light'
  | 'fire'
  | 'ice'
  | 'rainbow'
  | 'cute-glow';

export type EntryTheme =
  | 'royal-lion'
  | 'phoenix-fire'
  | 'golden-dragon'
  | 'diamond-queen'
  | 'super-car'
  | 'angel-wings'
  | 'white-tiger'
  | 'golden-eagle'
  | 'butterfly-queen'
  | 'ocean-pearl'
  | 'rocket-king'
  | 'ice-wolf'
  | 'red-carpet'
  | 'dragon-fire'
  | 'lion-roar'
  | 'eagle-wings'
  | 'car-smoke'
  | 'royal-crown'
  | 'ice-storm'
  | 'rainbow-aura';

export interface LuxuryCatalogItem {
  id: string;
  name: string;
  kind: 'frame' | 'vehicle' | 'entry';
  category: LuxuryCategory;
  priceCoins: number;
  durationDays: number;
  effectStyle: LuxuryEffectStyle;
  entryTheme?: EntryTheme;
  hasLeftDragon?: boolean;
  frameDesign?:
    | 'golden-crown'
    | 'diamond'
    | 'fire-phoenix'
    | 'neon-galaxy'
    | 'rose-love'
    | 'dragon'
    | 'butterfly'
    | 'royal-lion'
    | 'ice-crystal'
    | 'angel-wings'
    | 'ocean-pearl'
    | 'black-gold-vip'
    | 'silver-diamond'
    | 'red-fire'
    | 'blue-ice'
    | 'pink-flower'
    | 'green-dragon'
    | 'purple-galaxy'
    | 'black-gold'
    | 'golden-phoenix-m';
  vehicleMotif?: 'car' | 'dragon' | 'lion' | 'eagle' | 'crown' | 'jet';
  frameImageUrl?: string;
  frameImageScalePct?: number;
  frameImageCenterX?: number;
  frameImageCenterY?: number;
  frameVideoUrl?: string;
  frameVideoPosterUrl?: string;
  frameVideoScalePct?: number;
  entryImageUrl?: string;
  entryDurationMs?: number;
  accentGradient: string;
  borderHex: string;
  glowHex?: string;
  description: string;
}

export interface StoreItem {
  id: string;
  name: string;
  category: 'frame' | 'vehicle' | 'bubble' | 'entrance' | 'gift';
  priceCoins: number;
  durationDays: number;
  description: string;
  accent: string;
}

export interface HelpQuestion {
  id: string;
  category: 'Hot' | 'Room' | 'Room Support' | 'Recharge' | 'Security rules' | 'Account';
  question: string;
  answer: string;
}

export interface MessageThread {
  id: string;
  senderName: string;
  senderAvatar?: string;
  senderType: 'notifications' | 'event' | 'family' | 'support' | 'user';
  previewKind?: 'system' | 'image' | 'followed' | 'text';
  preview: string;
  timeLabel: string;
  unread: number;
  messages: {
    id: string;
    fromMe: boolean;
    text: string;
    imageUrl?: string;
    time: string;
  }[];
}

export interface PaymentOrderRecord {
  id: string;
  orderId: string;
  uid: string;
  mehfilId: string;
  userName: string;
  kind: 'recharge' | 'withdrawal';
  method: string;
  coins: number;
  pkrAmount: number;
  accountOrTxId: string;
  proofUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAtMs: number;
}

export interface AppNotification {
  id: string;
  notifId: string;
  recipientUid: string;
  senderUid: string;
  senderName: string;
  type: 'gift' | 'message' | 'live' | 'friend' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAtMs: number;
}

export interface DirectConversationSummary {
  convId: string;
  participants: string[];
  otherUid: string;
  otherName: string;
  otherAvatar?: string;
  otherMehfilId?: string;
  otherIsOfficial?: boolean;
  otherIsOfficialReseller?: boolean;
  otherIsOnline?: boolean;
  otherLastSeenAt?: number;
  lastMessage: string;
  updatedAtMs: number;
}

export interface DirectChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  imageUrl?: string;
  createdAtMs: number;
}

export interface GameCard {
  rank: number;
  suit: '♠' | '♥' | '♦' | '♣';
  label: string;
}

export interface GameWinnerEntry {
  userId: string;
  name: string;
  avatar?: string;
  winAmount: number;
  game: string;
  updatedAt: number;
}

export interface GameWinLossEntry {
  id: string;
  game: string;
  bet: number;
  payout: number;
  net: number;
  label: string;
  date: string;
}

export interface GamePlayResult {
  ok: boolean;
  game: string;
  bet: number;
  payout: number;
  net: number;
  label: string;
  isBigWin?: boolean;
  wildCount?: number;
  selectedSeat?: 'A' | 'B' | 'C';
  winnerSeat?: 'A' | 'B' | 'C';
  pot?: number;
  seatsData?: Record<'A' | 'B' | 'C', { cards: GameCard[]; handName: string }>;
  wheelResult?: { id: string; name: string; icon: string; multiplier: number };
  topWinners?: GameWinnerEntry[];
  tiles?: { icon: string; coins: number }[];
  playerCards?: GameCard[];
  dealerCards?: GameCard[];
  playerHand?: string;
  dealerHand?: string;
  outcome?: 'win' | 'lose' | 'tie';
  reels?: string[];
  slotResult?: {
    grid: string[][];
    winningLines: Array<{
      lineIndex: number;
      symbol: string;
      kind: 'triple' | 'any-cherry';
      payout: number;
      cells: [number, number][];
    }>;
    winTier: 'none' | 'win' | 'big' | 'mega';
  };
  playerRoll?: number;
  botRoll?: number;
  fuelAdded?: number;
}

export interface FamilySummary {
  familyId: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  level: number;
  membersCount: number;
  points: number;
}

export interface FriendSlotRecord {
  userId: string;
  uid?: string;
  name: string;
  avatar?: string;
  addedAt: number;
}

export interface FollowRecord {
  followId: string;
  uid: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  createdAtMs: number;
}

export interface InvitedFriendRecord {
  id: string;
  inviteeId: string;
  inviteeName: string;
  invitedAt: number;
  expiresAt: number;
  inviteBonusPkr: number;
  totalPurchasesPkr: number;
  commissionEarnedPkr: number;
}

export interface CashEarningRecord {
  id: string;
  type: 'host-3h' | 'invite-bonus' | 'purchase-commission' | 'withdraw';
  title: string;
  usdAmount?: number;
  pkrAmount: number;
  date: string;
  note?: string;
}

export interface UserState {
  nickname: string;
  userId: string;
  bio: string;
  followers: number;
  following: number;
  visitors: number;
  coins: number;
  diamonds: number;
  level: number;
  exp: number;
  nextLevelExp: number;
  svipLevel: number;
  svipPoints: number;
  obtainedMedals: number;
  dailyCheckInDay: number; // 0 means none claimed yet
  signedToday: boolean;
  lastDailyClaimDate?: string;
  familyLevel: number;
  familyId: number;
  familyMembers: number;
  familyDailySignedIn: boolean;
  familyBonus: number;
  familyEmblem?: string;
  cpPartner: string | null;
  friendsList?: FriendSlotRecord[];
  friendsCount: number;
  friendsDays: number;
  friendsProgress: number;
  followedRoomIds: string[];
  followedUserNames: string[];
  recentRoomIds: string[];
  language: string;
  phone: string;
  googleBound: boolean;
  facebookBound: boolean;
  cacheMb: number;
  activeCustomId: string | null;
  profileBackground: string;
  svipMonthExpiry?: number;
  svipCurrentMonthSpend?: number;
  isMysteryUser?: boolean;
  equippedFrame: string | null;
  equippedVehicle: string | null;
  equippedEntry: string | null;
  entryAnimationEnabled?: boolean;
  ownedItemIds: string[];
  blockedUsers: string[];
  whatsappNumber?: string;
  svipSettings: {
    hideVisitorRecords: boolean;
    avoidDisturbing: boolean;
    hideOnlineStatus: boolean;
    viewVisitorRecords: boolean;
    profileBackground: boolean;
    customizedTheme: boolean;
    specialId: boolean;
    dynamicAvatarGif: boolean;
    accountBanned: boolean;
    isMysteryUser: boolean;
    hideVisitRecords: boolean;
    cantBeKicked: boolean;
    antiMicRemoval: boolean;
    invisibleInGames: boolean;
    specialColorfulName: boolean;
    goldenName: boolean;
    micSkin: boolean;
  };
  privacySettings: {
    avoidDisturbing: boolean;
  };
  feedbackHistory: {
    id: string;
    category: string;
    message: string;
    date: string;
    status: string;
  }[];
  earnedCashPkr: number;
  earnedCashUsd: number;
  hostRoomSeconds: number;
  hostCompletedCycles: number;
  invitedFriendsCount: number;
  invitedFriends: InvitedFriendRecord[];
  referredByInviterId?: string;
  referredAt?: number;
  commissionExpiresAt?: number;
  cashHistory: CashEarningRecord[];
  isOwner: boolean;
  isOfficial: boolean;
  isOfficialHost: boolean;
  isOfficialReseller: boolean;
  vipLevel: number;
  hasM2: boolean;
  isBanned: boolean;
  isMutedByOwner: boolean;
  isAuthenticated: boolean;
  profileCompleted: boolean;
  firebaseUid?: string;
  authMethod?: 'google' | 'gmail' | 'phone' | 'owner';
  email?: string;
  country?: string;
  countryCode?: string;
  countryFlag?: string;
  gender?: 'Male' | 'Female' | '';
  avatarUrl?: string;
  hasReceivedWelcomeGift?: boolean;
  hostVerification?: {
    status: 'none' | 'pending' | 'approved' | 'rejected';
    realName?: string;
    cnicOrId?: string;
    cnicPhotoUrl?: string;
    selfiePhotoUrl?: string;
    appliedAt?: string;
    adminNotes?: string;
  };
  agencyId?: string;
  agencyName?: string;
  agencyRole?: 'owner' | 'host' | 'none';
  agencyEarningsPkr?: number;
  fullScreenGiftAnimation: boolean;
  gameWinLossHistory?: GameWinLossEntry[];
}

export type OtpDeliveryChannel = 'SMS' | 'WhatsApp';

export interface ManagedUser {
  id: string;
  uid?: string;
  userId: string;
  name: string;
  gender?: 'Male' | 'Female' | '';
  avatarUrl?: string;
  equippedFrame?: string | null;
  equippedVehicle?: string | null;
  coins: number;
  diamonds: number;
  level: number;
  vipLevel: number;
  svipLevel: number;
  hasM2: boolean;
  isOwner: boolean;
  isOfficial: boolean;
  isOfficialHost: boolean;
  isOfficialReseller: boolean;
  isBanned: boolean;
  isMuted: boolean;
  ownedItemIds: string[];
  bio?: string;
  country?: string;
  countryFlag?: string;
  followers?: number;
  following?: number;
  visitors?: number;
  isOnline?: boolean;
  lastSeenAt?: number;
  whatsappNumber?: string;
}

export interface CoinTransaction {
  id: string;
  type:
    | 'buy'
    | 'sell'
    | 'gift-sent'
    | 'diamond-exchange'
    | 'owner-grant'
    | 'reseller-sale'
    | 'reseller-received'
    | 'admin-seller-topup'
    | 'game-bet'
    | 'game-win'
    | 'daily';
  amountCoins: number;
  pkrAmount?: number;
  method: string;
  status: 'Completed' | 'Pending' | 'Rejected';
  date: string;
  note: string;
}

export interface DiamondRateConfig {
  baseDiamonds: number;
  baseCoins: number;
  numerator: number;
  denominator: number;
  minDiamonds: number;
}

export interface DiamondExchangeRecord {
  id: string;
  txId: string;
  diamondsSpent: number;
  gainedCoins: number;
  diamondsBefore: number;
  diamondsAfter: number;
  coinsBefore: number;
  coinsAfter: number;
  rateLabel: string;
  createdAtMs: number;
  status: 'Completed';
}

export interface AdminSellerTopupRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  pkrAmount: number;
  coinsGranted: number;
  date: string;
  note?: string;
}

export interface CoinSellerTransaction {
  id: string;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  coins: number;
  pkrAmount: number;
  paymentMethod: 'Bank Transfer' | 'Cash / Offline';
  date: string;
  status: 'Completed' | 'Pending';
  note?: string;
}

export interface RechargeRecord {
  id: string;
  userId: string;
  userName: string;
  coins: number;
  pkrAmount: number;
  method: string;
  date: string;
  status: 'Completed' | 'Pending' | 'Rejected';
}

export interface GiftRecord {
  id: string;
  senderName: string;
  recipientName: string;
  giftName: string;
  coins: number;
  quantity: number;
  roomName: string;
  date: string;
}

export interface HostVerificationRequest {
  id: string;
  userId: string;
  userName: string;
  realName: string;
  cnicOrId: string;
  cnicPhotoUrl: string;
  selfiePhotoUrl: string;
  appliedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
}

export interface Agency {
  id: string;
  name: string;
  code: string;
  ownerUserId: string;
  ownerName: string;
  createdAt: string;
  totalEarningsPkr: number;
  hosts: Array<{
    userId: string;
    name: string;
    avatar?: string;
    joinedAt: string;
    earningsPkr: number;
  }>;
}

export interface ReportRecord {
  id: string;
  reporterName: string;
  reporterId?: string;
  targetId: string;
  targetName?: string;
  reason: string;
  details?: string;
  roomTitle?: string;
  date: string;
  status: 'Open' | 'Resolved' | 'Warned' | 'Muted' | 'Banned';
  actionTaken?: string;
}

export interface TopGifterEntry {
  userId: string;
  name: string;
  avatar?: string;
  gender?: 'Male' | 'Female' | '';
  totalCoins: number;
  lastRocketName: string;
  lastRocketTier: string;
  roomName: string;
  updatedAt: string;
}

export interface RocketBroadcast {
  id: string;
  senderName: string;
  senderAvatar?: string;
  senderGender?: 'Male' | 'Female' | '';
  rocketName: string;
  price: number;
  roomName: string;
  isNewTopGifter: boolean;
  isPreview?: boolean;
}

export interface OfflineCoinLogRecord {
  id: string;
  userUid?: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  pkrAmount: number;
  coinsAdded: number;
  createdAtMs: number;
}

export interface SellerTagRecord {
  depositPkr: number;
  validityMode: '30d' | 'permanent';
  assignedAt: number;
  expiresAt: number; // 0 when permanent
  note?: string;
}

export interface SellerSystemConfig {
  bonusPercent: number;
  minSellerPkr: number;
  starterPkr: number;
  proPkr: number;
  majorPkr: number;
  coinRatePkr: number;
  coinRateCoins: number;
  sellerRecords: Record<string, SellerTagRecord>;
}

export interface ProfileInspectTarget {
  uid?: string;
  userId?: string;
  name?: string;
  avatarUrl?: string;
  frameId?: string | null;
  vehicleId?: string | null;
  level?: number;
  vipLevel?: number;
  svipLevel?: number;
  gender?: 'Male' | 'Female' | '';
  isOwner?: boolean;
  isOfficial?: boolean;
  isOfficialHost?: boolean;
  isOfficialReseller?: boolean;
  bio?: string;
  country?: string;
  countryFlag?: string;
  isOnline?: boolean;
  lastSeenAt?: number;
  roomContext?: {
    roomId: string;
    seatLeaveType?: 'host' | number;
    seatRemoveType?: 'host' | number;
  };
}

export interface RoomGiftTargetRequest {
  recipientName: string;
  recipientUid?: string;
  requestedAt: number;
}

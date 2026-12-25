export type GiftCategory = 'Love' | 'Luxury' | 'Royal' | 'Funny' | 'Festival' | 'Country';

export interface RoomGift {
  id: string;
  name: string;
  price: number;
  icon: string;
  tab: 'gifts' | 'customized' | 'lucky' | 'cp' | 'svip' | 'country' | 'rocket';
  priceScale?: 'classic' | 'mehfil';
  category: GiftCategory;
  tier: 'starter' | 'rare' | 'epic' | 'legendary' | 'supreme';
  accent: string;
  subtitle?: string;
  durationMs?: number;
  specialScene?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  animationType?: 'video' | 'image' | 'effect';
  isEnabled?: boolean;
  createdAt?: number;
}

export interface RoomRocketTier {
  id: string;
  name: string;
  price: number;
  icon: string;
  tierLabel: string;
  accent: string;
  subtitle: string;
}

export interface EmojiPack {
  id: string;
  label: string;
  locked: boolean;
  unlockRequirement?: string;
  emojis: string[];
}

export interface RoomTheme {
  id: string;
  name: string;
  urduName: string;
  gradient: string;
  auroraA: string;
  auroraB: string;
  badge: string;
  description: string;
  ambientType:
    | 'palace'
    | 'aurora'
    | 'neon'
    | 'ocean'
    | 'sakura'
    | 'desert'
    | 'snow'
    | 'diamond'
    | 'forest'
    | 'candy'
    | 'galaxy'
    | 'eid';
  micSeatBorder: string;
  micSeatBg: string;
  micSeatGlow: string;
  chatBubbleStyle: string;
  giftBtnStyle: string;
  topTitleStyle?: string;
  backgroundImage?: string;
  backgroundVideoUrl?: string;
  priceCoins?: number;
  isEnabled?: boolean;
  createdAt?: number;
}

export const ROOM_THEMES: RoomTheme[] = [
  {
    id: 'royal-gold-palace',
    name: 'Royal Gold Palace',
    urduName: 'شاہی گولڈ محل',
    gradient: 'from-[#1c1204] via-[#2d1b06] to-[#0d0701]',
    auroraA: 'rgba(234, 179, 8, 0.35)',
    auroraB: 'rgba(217, 119, 6, 0.30)',
    badge: 'ROYAL',
    description: 'Golden palace, red carpet, golden chairs, luxury',
    ambientType: 'palace',
    micSeatBorder: 'border-amber-400',
    micSeatBg: 'bg-amber-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(251,191,36,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-amber-950/80 via-yellow-950/70 to-slate-950/80 border-amber-400/40 text-amber-100',
    giftBtnStyle: 'bg-gradient-to-br from-amber-400 via-yellow-300 to-amber-600 border-amber-200 text-slate-950 shadow-amber-500/50',
    topTitleStyle: 'gold-3d-text drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA6771_c8346330.jpg',
  },
  {
    id: 'northern-lights',
    name: 'Northern Lights',
    urduName: 'ناردرن لائٹس (سبز آسمان)',
    gradient: 'from-[#02120d] via-[#063229] to-[#041824]',
    auroraA: 'rgba(16, 185, 129, 0.38)',
    auroraB: 'rgba(52, 211, 153, 0.30)',
    badge: 'AURORA',
    description: 'Green aurora sky, mountains, water reflection',
    ambientType: 'aurora',
    micSeatBorder: 'border-emerald-400',
    micSeatBg: 'bg-teal-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(16,185,129,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-emerald-950/80 via-teal-950/70 to-slate-950/80 border-emerald-400/40 text-emerald-100',
    giftBtnStyle: 'bg-gradient-to-br from-emerald-400 via-teal-300 to-cyan-500 border-emerald-200 text-slate-950 shadow-emerald-500/50',
    topTitleStyle: 'text-emerald-300 drop-shadow-[0_0_18px_rgba(52,211,153,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA8646_448aa229.jpg',
  },
  {
    id: 'neon-party-night',
    name: 'Neon Party Night',
    urduName: 'نیون پارٹی نائٹ',
    gradient: 'from-[#170326] via-[#2a0845] to-[#0b0114]',
    auroraA: 'rgba(236, 72, 153, 0.38)',
    auroraB: 'rgba(168, 85, 247, 0.35)',
    badge: 'PARTY',
    description: 'Purple pink neon lights, DJ, disco ball',
    ambientType: 'neon',
    micSeatBorder: 'border-fuchsia-400',
    micSeatBg: 'bg-purple-950/65',
    micSeatGlow: 'shadow-[0_0_18px_rgba(232,121,249,0.6)]',
    chatBubbleStyle: 'bg-gradient-to-r from-purple-950/80 via-fuchsia-950/70 to-slate-950/80 border-fuchsia-400/40 text-fuchsia-100',
    giftBtnStyle: 'bg-gradient-to-br from-fuchsia-500 via-pink-500 to-purple-600 border-pink-200 text-white shadow-fuchsia-500/50',
    topTitleStyle: 'text-fuchsia-300 drop-shadow-[0_0_20px_rgba(236,72,153,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA8026_ba672e6a.jpg',
  },
  {
    id: 'ocean-paradise',
    name: 'Ocean Paradise',
    urduName: 'سمندر کا پیراڈائز',
    gradient: 'from-[#02182b] via-[#063852] to-[#020e1a]',
    auroraA: 'rgba(6, 182, 212, 0.35)',
    auroraB: 'rgba(14, 165, 233, 0.30)',
    badge: 'TROPICAL',
    description: 'Blue sea, beach, sunset, palm trees',
    ambientType: 'ocean',
    micSeatBorder: 'border-cyan-400',
    micSeatBg: 'bg-sky-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(6,182,212,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-sky-950/80 via-cyan-950/70 to-slate-950/80 border-cyan-400/40 text-cyan-100',
    giftBtnStyle: 'bg-gradient-to-br from-cyan-400 via-sky-300 to-blue-500 border-cyan-200 text-slate-950 shadow-cyan-500/50',
    topTitleStyle: 'text-cyan-300 drop-shadow-[0_0_18px_rgba(6,182,212,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA5599_07c0ca72.jpg',
  },
  {
    id: 'cherry-blossom',
    name: 'Cherry Blossom Japan',
    urduName: 'ساکورا چیری بلاسم',
    gradient: 'from-[#240615] via-[#3b0b23] to-[#12020a]',
    auroraA: 'rgba(244, 114, 182, 0.38)',
    auroraB: 'rgba(251, 113, 133, 0.30)',
    badge: 'SAKURA',
    description: 'Pink sakura flowers falling',
    ambientType: 'sakura',
    micSeatBorder: 'border-pink-300',
    micSeatBg: 'bg-rose-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(244,114,182,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-rose-950/80 via-pink-950/70 to-slate-950/80 border-pink-400/40 text-pink-100',
    giftBtnStyle: 'bg-gradient-to-br from-pink-400 via-rose-300 to-red-400 border-pink-200 text-white shadow-pink-500/50',
    topTitleStyle: 'text-pink-300 drop-shadow-[0_0_18px_rgba(244,114,182,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA3634_a900e11d.jpg',
  },
  {
    id: 'desert-nights',
    name: 'Desert Nights Dubai',
    urduName: 'دبئی ڈیزرٹ نائٹس',
    gradient: 'from-[#260e04] via-[#3d1808] to-[#140602]',
    auroraA: 'rgba(245, 158, 11, 0.35)',
    auroraB: 'rgba(249, 115, 22, 0.30)',
    badge: 'DUBAI',
    description: 'Golden desert, Burj Khalifa lights',
    ambientType: 'desert',
    micSeatBorder: 'border-amber-500',
    micSeatBg: 'bg-orange-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(245,158,11,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-orange-950/80 via-amber-950/70 to-slate-950/80 border-amber-500/40 text-amber-100',
    giftBtnStyle: 'bg-gradient-to-br from-amber-500 via-orange-400 to-yellow-400 border-amber-200 text-slate-950 shadow-amber-500/50',
    topTitleStyle: 'text-amber-400 drop-shadow-[0_0_18px_rgba(245,158,11,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA2733_216bca4e.jpg',
  },
  {
    id: 'winter-snow',
    name: 'Winter Snow Love',
    urduName: 'ونٹر سنو لو',
    gradient: 'from-[#071321] via-[#10243d] to-[#030912]',
    auroraA: 'rgba(186, 230, 253, 0.35)',
    auroraB: 'rgba(224, 242, 254, 0.28)',
    badge: 'WINTER',
    description: 'Snow falling, white Christmas lights',
    ambientType: 'snow',
    micSeatBorder: 'border-sky-200',
    micSeatBg: 'bg-slate-900/75',
    micSeatGlow: 'shadow-[0_0_16px_rgba(224,242,254,0.6)]',
    chatBubbleStyle: 'bg-gradient-to-r from-slate-900/85 via-sky-950/75 to-slate-950/85 border-sky-300/40 text-sky-100',
    giftBtnStyle: 'bg-gradient-to-br from-sky-200 via-white to-sky-400 border-sky-100 text-slate-950 shadow-sky-300/50',
    topTitleStyle: 'text-sky-200 drop-shadow-[0_0_18px_rgba(224,242,254,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA3877_67a716c1.jpg',
  },
  {
    id: 'black-diamond',
    name: 'Black Diamond VIP',
    urduName: 'بلیک ڈائمنڈ وی آئی پی',
    gradient: 'from-[#000000] via-[#0d0d0f] to-[#050507]',
    auroraA: 'rgba(147, 197, 253, 0.32)',
    auroraB: 'rgba(244, 244, 245, 0.25)',
    badge: 'VIP ELITE',
    description: 'Black background, shining diamonds, VIP luxury',
    ambientType: 'diamond',
    micSeatBorder: 'border-cyan-200',
    micSeatBg: 'bg-zinc-950/90',
    micSeatGlow: 'shadow-[0_0_18px_rgba(186,230,253,0.7)]',
    chatBubbleStyle: 'bg-gradient-to-r from-black/90 via-zinc-950/85 to-black/90 border-cyan-200/50 text-cyan-100',
    giftBtnStyle: 'bg-gradient-to-br from-zinc-800 via-slate-700 to-black border-cyan-200 text-cyan-200 shadow-cyan-400/40',
    topTitleStyle: 'text-cyan-200 drop-shadow-[0_0_20px_rgba(186,230,253,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA4640_c7277abd.jpg',
  },
  {
    id: 'forest-dream',
    name: 'Forest Dream',
    urduName: 'سبز فارسٹ ڈریم',
    gradient: 'from-[#021f14] via-[#053b27] to-[#01120b]',
    auroraA: 'rgba(163, 230, 53, 0.35)',
    auroraB: 'rgba(34, 197, 94, 0.28)',
    badge: 'MYSTIC',
    description: 'Green forest, fireflies',
    ambientType: 'forest',
    micSeatBorder: 'border-lime-400',
    micSeatBg: 'bg-emerald-950/75',
    micSeatGlow: 'shadow-[0_0_16px_rgba(163,230,53,0.55)]',
    chatBubbleStyle: 'bg-gradient-to-r from-emerald-950/80 via-green-950/70 to-slate-950/80 border-lime-400/40 text-lime-100',
    giftBtnStyle: 'bg-gradient-to-br from-lime-400 via-emerald-400 to-teal-600 border-lime-200 text-slate-950 shadow-lime-500/50',
    topTitleStyle: 'text-lime-300 drop-shadow-[0_0_18px_rgba(163,230,53,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA4538_a1b1721c.jpg',
  },
  {
    id: 'candy-sweet',
    name: 'Candy Sweet',
    urduName: 'کینڈی سویٹ پنک',
    gradient: 'from-[#2a041b] via-[#450a2e] to-[#17010e]',
    auroraA: 'rgba(244, 114, 182, 0.38)',
    auroraB: 'rgba(251, 113, 133, 0.32)',
    badge: 'SWEET',
    description: 'Pink candy, hearts',
    ambientType: 'candy',
    micSeatBorder: 'border-pink-400',
    micSeatBg: 'bg-fuchsia-950/65',
    micSeatGlow: 'shadow-[0_0_16px_rgba(244,114,182,0.6)]',
    chatBubbleStyle: 'bg-gradient-to-r from-pink-950/80 via-rose-950/70 to-slate-950/80 border-pink-400/40 text-pink-100',
    giftBtnStyle: 'bg-gradient-to-br from-pink-400 via-fuchsia-400 to-rose-400 border-pink-200 text-white shadow-pink-500/50',
    topTitleStyle: 'text-pink-300 drop-shadow-[0_0_18px_rgba(244,114,182,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA9594_d361e7e5.jpg',
  },
  {
    id: 'galaxy-space',
    name: 'Galaxy Space',
    urduName: 'کہکشاں اسپیس',
    gradient: 'from-[#060317] via-[#10082b] to-[#03010c]',
    auroraA: 'rgba(129, 140, 248, 0.36)',
    auroraB: 'rgba(192, 132, 252, 0.30)',
    badge: 'COSMIC',
    description: 'Stars, purple galaxy, moon',
    ambientType: 'galaxy',
    micSeatBorder: 'border-indigo-400',
    micSeatBg: 'bg-indigo-950/75',
    micSeatGlow: 'shadow-[0_0_18px_rgba(129,140,248,0.6)]',
    chatBubbleStyle: 'bg-gradient-to-r from-indigo-950/80 via-purple-950/70 to-slate-950/80 border-indigo-400/40 text-indigo-100',
    giftBtnStyle: 'bg-gradient-to-br from-indigo-500 via-purple-500 to-sky-500 border-indigo-200 text-white shadow-indigo-500/50',
    topTitleStyle: 'text-indigo-300 drop-shadow-[0_0_20px_rgba(129,140,248,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA0851_350f65b1.jpg',
  },
  {
    id: 'eid-festival',
    name: 'Eid Festival',
    urduName: 'عید فیسٹیول',
    gradient: 'from-[#021811] via-[#053825] to-[#010f0a]',
    auroraA: 'rgba(234, 179, 8, 0.40)',
    auroraB: 'rgba(16, 185, 129, 0.35)',
    badge: 'EID SPECIAL',
    description: 'Green gold mosque, lanterns, Eid lights, luxury palace view',
    ambientType: 'eid',
    micSeatBorder: 'border-amber-300',
    micSeatBg: 'bg-emerald-950/80',
    micSeatGlow: 'shadow-[0_0_20px_rgba(251,191,36,0.65)]',
    chatBubbleStyle: 'bg-gradient-to-r from-emerald-950/85 via-teal-950/75 to-slate-950/85 border-amber-400/45 text-amber-100',
    giftBtnStyle: 'bg-gradient-to-br from-amber-400 via-yellow-300 to-emerald-500 border-amber-200 text-slate-950 shadow-amber-400/50',
    topTitleStyle: 'gold-3d-text drop-shadow-[0_0_20px_rgba(251,191,36,0.95)]',
    backgroundImage: '/assets/aistudio/IMG-20261219-WA7414_55af7796.jpg',
  },
];

export const EMOJI_PACKS: EmojiPack[] = [
  {
    id: 'normal',
    label: 'Quick Reactions',
    locked: false,
    emojis: ['❤️', '🔥', '👏', '😍', '🎉', '🚀', '⭐', '🌹', '👑', '💎', '😂', '👍'],
  },
  {
    id: 'vip',
    label: 'Expressive',
    locked: false,
    emojis: ['👋', '🙌', '💪', '🙏', '💯', '✨', '🔥', '💫', '🍻', '🎈', '🎁', '🍀'],
  },
];

export const ROOM_GIFTS: RoomGift[] = [];
export const ROOM_ROCKETS: RoomRocketTier[] = [];
export const LUCKY_GAMES_LIST: string[] = ['Greedy Baby', 'Triple Seven'];
export const PARTY_GAMES_LIST: string[] = ['PK', 'Rocket'];
export const ROOM_TOOLS_LIST: string[] = ['My Themes', 'Voice FX', 'Music', 'Activity', 'Effect', 'Themes', 'Store', 'My Items', 'Clean Chat'];

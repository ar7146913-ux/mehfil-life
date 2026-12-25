import {
  EntryTheme,
  LuxuryCatalogItem,
  LuxuryCategory,
  LuxuryEffectStyle,
  StoreItem,
} from '../types/app';

export const LUXURY_CATEGORIES: LuxuryCategory[] = [
  'Golden',
  'Diamond',
  'Royal',
  'King',
  'Fire',
  'Ice',
  'Rainbow',
  'Cute',
];

// ==========================================
// PART 2 - EXACT 12 3D DP FRAMES
// ==========================================
export const LUXURY_FRAMES: LuxuryCatalogItem[] = [
  {
    id: 'frame-golden-phoenix-m',
    name: 'Golden Phoenix Royal Frame',
    kind: 'frame',
    category: 'Royal',
    priceCoins: 250000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'golden-phoenix-m',
    frameImageUrl:
      'https://res.cloudinary.com/nmrdfbss/video/upload/so_1,q_auto,f_jpg/lv_0_20261222125202.jpg',
    accentGradient: 'from-amber-200 via-yellow-400 to-amber-700',
    borderHex: '#f59e0b',
    glowHex: 'rgba(251, 191, 36, 0.9)',
    description:
      'Golden phoenix wings with white & ice-blue feathers, royal crown, and golden M emblem banner',
  },
  {
    id: 'frame-golden-crown',
    name: 'Royal Gold Crown Frame',
    kind: 'frame',
    category: 'Golden',
    priceCoins: 50000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'golden-crown',
    frameImageUrl: '/assets/frames/royal_gold_crown_frame.png',
    accentGradient: 'from-amber-300 via-yellow-400 to-amber-600',
    borderHex: '#f59e0b',
    glowHex: 'rgba(251, 191, 36, 0.85)',
    description: 'Royal gold crown with emerald gems and diamond laurel border',
  },
  {
    id: 'frame-diamond',
    name: 'Diamond Sparkle Frame',
    kind: 'frame',
    category: 'Diamond',
    priceCoins: 50000,
    durationDays: 30,
    effectStyle: 'diamond-sparkle',
    frameDesign: 'diamond',
    frameImageUrl: '/assets/frames/diamond_sparkle_frame.png',
    accentGradient: 'from-cyan-200 via-sky-300 to-blue-500',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.85)',
    description: 'Sparkling silver diamond crown with crystal flower, pearls, and teardrop pendant',
  },
  {
    id: 'frame-fire-phoenix',
    name: 'Fire Phoenix Frame',
    kind: 'frame',
    category: 'Fire',
    priceCoins: 100000,
    durationDays: 30,
    effectStyle: 'fire',
    frameDesign: 'fire-phoenix',
    frameImageUrl: '/assets/frames/fire_phoenix_frame.png',
    accentGradient: 'from-yellow-400 via-orange-500 to-red-600',
    borderHex: '#f97316',
    glowHex: 'rgba(249, 115, 22, 0.85)',
    description: 'Blazing fire phoenix soaring around a glowing golden ring with flame wings and tail',
  },
  {
    id: 'frame-neon-galaxy',
    name: 'Galaxy VIP Frame',
    kind: 'frame',
    category: 'Rainbow',
    priceCoins: 50000,
    durationDays: 30,
    effectStyle: 'rainbow',
    frameDesign: 'neon-galaxy',
    frameImageUrl: '/assets/frames/galaxy_vip_frame.png',
    accentGradient: 'from-purple-400 via-indigo-500 to-pink-500',
    borderHex: '#a855f7',
    glowHex: 'rgba(168, 85, 247, 0.85)',
    description: 'Royal gold amethyst crown over a rainbow galaxy ring with stars and teardrop gem pendant',
  },
  {
    id: 'frame-rose-love',
    name: 'Neon Love Frame',
    kind: 'frame',
    category: 'Cute',
    priceCoins: 800,
    durationDays: 30,
    effectStyle: 'cute-glow',
    frameDesign: 'rose-love',
    frameImageUrl: '/assets/frames/neon_love_frame.png',
    accentGradient: 'from-pink-300 via-rose-400 to-red-500',
    borderHex: '#f43f5e',
    glowHex: 'rgba(244, 63, 94, 0.85)',
    description: 'Glowing pink neon hearts, blooming roses, crystal heart charms, and ribbon bow',
  },
  {
    id: 'frame-ocean-pearl',
    name: 'Ocean Pearl Frame',
    kind: 'frame',
    category: 'Diamond',
    priceCoins: 120000,
    durationDays: 30,
    effectStyle: 'diamond-sparkle',
    frameDesign: 'ocean-pearl',
    frameImageUrl: '/assets/frames/ocean_pearl_frame.png?v=2',
    accentGradient: 'from-cyan-300 via-teal-400 to-blue-600',
    borderHex: '#14b8a6',
    glowHex: 'rgba(20, 184, 166, 0.85)',
    description: 'Luminous gold and pearl ring surrounded by ocean shells, conch, coral, starfish, and waves',
  },
  {
    id: 'frame-cherry-blossom',
    name: 'Cherry Blossom Frame',
    kind: 'frame',
    category: 'Cute',
    priceCoins: 50000,
    durationDays: 30,
    effectStyle: 'cute-glow',
    frameDesign: 'pink-flower',
    frameImageUrl: '/assets/frames/cherry_blossom_frame.png?v=2',
    accentGradient: 'from-pink-200 via-rose-300 to-amber-300',
    borderHex: '#f9a8d4',
    glowHex: 'rgba(249, 168, 212, 0.85)',
    description: 'Delicate double gold ring adorned with pink cherry blossoms, hanging silk tassels, and drifting petals',
  },
  {
    id: 'frame-eid-moon',
    name: 'Eid Moon Frame',
    kind: 'frame',
    category: 'Royal',
    priceCoins: 150000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'golden-crown',
    frameImageUrl: '/assets/frames/eid_moon_frame.png',
    accentGradient: 'from-emerald-400 via-amber-300 to-emerald-700',
    borderHex: '#10b981',
    glowHex: 'rgba(16, 185, 129, 0.85)',
    description: 'Emerald and gold crescent moon arch with glowing lanterns, white jasmine flowers, and illuminated mosque',
  },
  {
    id: 'frame-winter-snow',
    name: 'Winter Snow Frame',
    kind: 'frame',
    category: 'Ice',
    priceCoins: 100000,
    durationDays: 30,
    effectStyle: 'ice',
    frameDesign: 'ice-crystal',
    frameImageUrl: '/assets/frames/winter_snow_frame.png',
    accentGradient: 'from-sky-100 via-cyan-300 to-blue-500',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.85)',
    description: 'Frosted crystal ice wreath with sparkling snowflakes, quartz spires, pearls, and hanging icicles',
  },
  {
    id: 'frame-black-gold-vip',
    name: 'Black Diamond VIP Frame',
    kind: 'frame',
    category: 'King',
    priceCoins: 200000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'black-gold-vip',
    frameImageUrl: '/assets/frames/black_diamond_vip_frame.png?v=2',
    accentGradient: 'from-zinc-900 via-amber-400 to-black',
    borderHex: '#fbbf24',
    glowHex: 'rgba(251, 191, 36, 0.9)',
    description: 'Ornate gold and black diamond baroque bezel guarded by a fierce black panther with amber eyes',
  },
  {
    id: 'frame-royal-lion',
    name: 'King Boy Lion King Frame',
    kind: 'frame',
    category: 'King',
    priceCoins: 50000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'royal-lion',
    frameImageUrl: '/assets/frames/king_lion_frame.png?v=2',
    accentGradient: 'from-yellow-400 via-amber-500 to-amber-700',
    borderHex: '#f59e0b',
    glowHex: 'rgba(245, 158, 11, 0.85)',
    description: 'Boys Special royal gold baroque frame with navy sapphire crown, golden lion, and royal sapphire centerpiece',
  },
  {
    id: 'frame-warrior-blue-fire',
    name: 'Warrior Boy Blue Fire Frame',
    kind: 'frame',
    category: 'Fire',
    priceCoins: 200000,
    durationDays: 30,
    effectStyle: 'fire',
    frameDesign: 'blue-ice',
    frameImageUrl: '/assets/frames/warrior_blue_fire_frame.png',
    accentGradient: 'from-sky-300 via-blue-500 to-indigo-700',
    borderHex: '#3b82f6',
    glowHex: 'rgba(59, 130, 246, 0.9)',
    description: 'Boys Special electric-blue fire warrior frame with gothic crown, runic sword, wolf shield, and lion shield',
  },
  {
    id: 'frame-dragon',
    name: 'Dragon Frame',
    kind: 'frame',
    category: 'King',
    priceCoins: 12000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    frameDesign: 'dragon',
    hasLeftDragon: true,
    accentGradient: 'from-amber-300 via-yellow-500 to-emerald-600',
    borderHex: '#eab308',
    glowHex: 'rgba(234, 179, 8, 0.85)',
    description: 'Golden dragon coiled around DP with fierce aura',
  },
  {
    id: 'frame-butterfly',
    name: 'Butterfly Frame',
    kind: 'frame',
    category: 'Cute',
    priceCoins: 6500,
    durationDays: 30,
    effectStyle: 'cute-glow',
    frameDesign: 'butterfly',
    accentGradient: 'from-pink-300 via-purple-400 to-fuchsia-500',
    borderHex: '#d946ef',
    glowHex: 'rgba(217, 70, 239, 0.85)',
    description: 'Pink purple butterflies fluttering around DP',
  },
  {
    id: 'frame-ice-crystal',
    name: 'Ice Crystal Frame',
    kind: 'frame',
    category: 'Ice',
    priceCoins: 7000,
    durationDays: 30,
    effectStyle: 'ice',
    frameDesign: 'ice-crystal',
    accentGradient: 'from-sky-100 via-cyan-300 to-teal-500',
    borderHex: '#06b6d4',
    glowHex: 'rgba(6, 182, 212, 0.85)',
    description: 'Blue ice crystals and frost snow shimmer',
  },
  {
    id: 'frame-angel-wings',
    name: 'Angel Wings Frame',
    kind: 'frame',
    category: 'Royal',
    priceCoins: 8500,
    durationDays: 30,
    effectStyle: 'animated-light',
    frameDesign: 'angel-wings',
    accentGradient: 'from-white via-amber-100 to-yellow-300',
    borderHex: '#fef08a',
    glowHex: 'rgba(254, 240, 138, 0.85)',
    description: 'White golden wings cradling the avatar',
  },
];

// ==========================================
// PART 1 - EXACT 12 3D LIVE ENTRY ANIMATIONS
// ==========================================
export const LUXURY_ENTRIES: LuxuryCatalogItem[] = [
  {
    id: 'entry-royal-lion',
    name: 'Royal Gold King Entry',
    kind: 'entry',
    category: 'King',
    priceCoins: 15000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    entryTheme: 'royal-lion',
    entryImageUrl: '/assets/aistudio/IMG-20261219-WA8792_0bbbbfdd.jpg',
    entryDurationMs: 5000,
    accentGradient: 'from-amber-400 via-yellow-400 to-orange-600',
    borderHex: '#f59e0b',
    glowHex: 'rgba(251, 191, 36, 0.9)',
    description: 'Full screen 3D royal gold entry: crown drops, lion roars, dhol beat & fire blast',
  },
  {
    id: 'entry-phoenix-fire',
    name: 'Phoenix Fire Entry',
    kind: 'entry',
    category: 'Fire',
    priceCoins: 16000,
    durationDays: 30,
    effectStyle: 'fire',
    entryTheme: 'phoenix-fire',
    accentGradient: 'from-red-500 via-orange-500 to-yellow-400',
    borderHex: '#ef4444',
    glowHex: 'rgba(239, 68, 68, 0.9)',
    description: 'Red golden phoenix flies with fire wings',
  },
  {
    id: 'entry-golden-dragon',
    name: 'Golden Dragon Entry',
    kind: 'entry',
    category: 'King',
    priceCoins: 18000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    entryTheme: 'golden-dragon',
    accentGradient: 'from-amber-300 via-yellow-500 to-amber-700',
    borderHex: '#eab308',
    glowHex: 'rgba(234, 179, 8, 0.9)',
    description: 'Golden dragon flies, fire breath',
  },
  {
    id: 'entry-diamond-queen',
    name: 'Diamond Queen Entry',
    kind: 'entry',
    category: 'Diamond',
    priceCoins: 14000,
    durationDays: 30,
    effectStyle: 'diamond-sparkle',
    entryTheme: 'diamond-queen',
    accentGradient: 'from-pink-300 via-cyan-300 to-fuchsia-400',
    borderHex: '#f472b6',
    glowHex: 'rgba(244, 114, 182, 0.9)',
    description: 'Diamonds rain, pink lights, crown falls',
  },
  {
    id: 'entry-super-car',
    name: 'Super Car Entry',
    kind: 'entry',
    category: 'Golden',
    priceCoins: 12000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    entryTheme: 'super-car',
    accentGradient: 'from-amber-400 via-orange-500 to-red-600',
    borderHex: '#f97316',
    glowHex: 'rgba(249, 115, 22, 0.9)',
    description: 'Luxury sports car with smoke and lights',
  },
  {
    id: 'entry-angel-wings',
    name: 'Angel Wings Entry',
    kind: 'entry',
    category: 'Royal',
    priceCoins: 13000,
    durationDays: 30,
    effectStyle: 'animated-light',
    entryTheme: 'angel-wings',
    accentGradient: 'from-white via-amber-200 to-yellow-400',
    borderHex: '#fef08a',
    glowHex: 'rgba(254, 240, 138, 0.9)',
    description: 'White golden angel wings open',
  },
  {
    id: 'entry-white-tiger',
    name: 'White Tiger King Entry',
    kind: 'entry',
    category: 'Ice',
    priceCoins: 15000,
    durationDays: 30,
    effectStyle: 'ice',
    entryTheme: 'white-tiger',
    accentGradient: 'from-slate-100 via-cyan-400 to-blue-600',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.9)',
    description: 'White tiger with blue neon',
  },
  {
    id: 'entry-golden-eagle',
    name: 'Golden Eagle Entry',
    kind: 'entry',
    category: 'Royal',
    priceCoins: 11000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    entryTheme: 'golden-eagle',
    accentGradient: 'from-yellow-400 via-amber-500 to-orange-600',
    borderHex: '#f59e0b',
    glowHex: 'rgba(245, 158, 11, 0.9)',
    description: 'Golden eagle flying',
  },
  {
    id: 'entry-butterfly-queen',
    name: 'Butterfly Queen Entry',
    kind: 'entry',
    category: 'Cute',
    priceCoins: 10000,
    durationDays: 30,
    effectStyle: 'cute-glow',
    entryTheme: 'butterfly-queen',
    accentGradient: 'from-pink-400 via-fuchsia-500 to-purple-600',
    borderHex: '#ec4899',
    glowHex: 'rgba(236, 72, 153, 0.9)',
    description: 'Pink purple butterflies',
  },
  {
    id: 'entry-ocean-pearl',
    name: 'Ocean Pearl Entry',
    kind: 'entry',
    category: 'Diamond',
    priceCoins: 9000,
    durationDays: 30,
    effectStyle: 'diamond-sparkle',
    entryTheme: 'ocean-pearl',
    accentGradient: 'from-cyan-400 via-teal-500 to-blue-600',
    borderHex: '#06b6d4',
    glowHex: 'rgba(6, 182, 212, 0.9)',
    description: 'Blue ocean waves, pearls, shells',
  },
  {
    id: 'entry-rocket-king',
    name: 'Rocket King Entry',
    kind: 'entry',
    category: 'Golden',
    priceCoins: 17000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    entryTheme: 'rocket-king',
    accentGradient: 'from-amber-400 via-yellow-300 to-orange-500',
    borderHex: '#f59e0b',
    glowHex: 'rgba(251, 191, 36, 0.95)',
    description: 'Golden rocket with fireworks',
  },
  {
    id: 'entry-ice-wolf',
    name: 'Ice Wolf Entry',
    kind: 'entry',
    category: 'Ice',
    priceCoins: 14000,
    durationDays: 30,
    effectStyle: 'ice',
    entryTheme: 'ice-wolf',
    accentGradient: 'from-slate-100 via-sky-300 to-cyan-500',
    borderHex: '#22d3ee',
    glowHex: 'rgba(34, 211, 238, 0.9)',
    description: 'White wolf with ice crystals and snow',
  },
];

// Sleek luxury vehicles collection
export const LUXURY_VEHICLES: LuxuryCatalogItem[] = [
  {
    id: 'veh-super-car',
    name: 'V12 Hypercar Ride',
    kind: 'vehicle',
    category: 'Golden',
    priceCoins: 12000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    vehicleMotif: 'car',
    accentGradient: 'from-amber-400 via-yellow-300 to-orange-500',
    borderHex: '#f59e0b',
    glowHex: 'rgba(251, 191, 36, 0.85)',
    description: 'Gleaming 24K gold sports coupe with roaring exhaust',
  },
  {
    id: 'veh-fire-dragon',
    name: 'Imperial Dragon Ride',
    kind: 'vehicle',
    category: 'King',
    priceCoins: 18000,
    durationDays: 30,
    effectStyle: 'fire',
    vehicleMotif: 'dragon',
    accentGradient: 'from-red-600 via-orange-500 to-amber-400',
    borderHex: '#ef4444',
    glowHex: 'rgba(239, 68, 68, 0.85)',
    description: 'Fiery dragon mount circling with flame aura',
  },
  {
    id: 'veh-supreme-lion',
    name: 'Supreme Lion Steed',
    kind: 'vehicle',
    category: 'Royal',
    priceCoins: 15000,
    durationDays: 30,
    effectStyle: 'golden-shine',
    vehicleMotif: 'lion',
    accentGradient: 'from-yellow-400 via-amber-500 to-amber-700',
    borderHex: '#f59e0b',
    glowHex: 'rgba(245, 158, 11, 0.85)',
    description: 'Mighty golden lion mount with royal banner',
  },
  {
    id: 'veh-silver-sports',
    name: 'Silver Phantom Coupe',
    kind: 'vehicle',
    category: 'Diamond',
    priceCoins: 10000,
    durationDays: 30,
    effectStyle: 'diamond-sparkle',
    vehicleMotif: 'car',
    accentGradient: 'from-slate-200 via-cyan-300 to-blue-500',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.85)',
    description: 'Polished silver speedster with diamond headlights',
  },
  {
    id: 'veh-cyberpunk',
    name: 'Neon Cyber Speedster',
    kind: 'vehicle',
    category: 'Rainbow',
    priceCoins: 11000,
    durationDays: 30,
    effectStyle: 'rainbow',
    vehicleMotif: 'car',
    accentGradient: 'from-fuchsia-500 via-purple-500 to-cyan-400',
    borderHex: '#d946ef',
    glowHex: 'rgba(217, 70, 239, 0.85)',
    description: 'Futuristic hyper-glider with neon drift trail',
  },
  {
    id: 'veh-eagle-knight',
    name: 'Soaring Eagle Mount',
    kind: 'vehicle',
    category: 'Royal',
    priceCoins: 13000,
    durationDays: 30,
    effectStyle: 'animated-light',
    vehicleMotif: 'eagle',
    accentGradient: 'from-teal-400 via-emerald-500 to-amber-400',
    borderHex: '#14b8a6',
    glowHex: 'rgba(20, 184, 166, 0.85)',
    description: 'Golden soaring eagle with broad wings',
  },
];

export const ALL_LUXURY_CATALOG: LuxuryCatalogItem[] = [
  ...LUXURY_FRAMES,
  ...LUXURY_VEHICLES,
  ...LUXURY_ENTRIES,
];

let dynamicFramesRegistry: LuxuryCatalogItem[] = [];

export function setDynamicFramesCatalog(frames: LuxuryCatalogItem[]): void {
  dynamicFramesRegistry = frames;
}

// Fallback lookup: maps any dynamic frame, old frame, or old entry cleanly
export function findLuxuryItemById(id: string | null | undefined): LuxuryCatalogItem | null {
  if (!id) return null;
  const dynamicExact = dynamicFramesRegistry.find((i) => i.id === id);
  if (dynamicExact) return dynamicExact;
  const exact = ALL_LUXURY_CATALOG.find((i) => i.id === id);
  if (exact) return exact;

  // Map any legacy frames to closest new 12 frames
  if (id.includes('crown') || id.includes('golden') || id.startsWith('lux-fr-golden') || id.includes('copper')) {
    return LUXURY_FRAMES[0]; // Golden Crown Frame
  }
  if (id.includes('diamond') || id.startsWith('lux-fr-diamond') || id.includes('crystal')) {
    return LUXURY_FRAMES[1]; // Diamond Frame
  }
  if (id.includes('fire') || id.includes('flame') || id.startsWith('lux-fr-fire')) {
    return LUXURY_FRAMES[2]; // Fire Phoenix Frame
  }
  if (id.includes('galaxy') || id.includes('purple') || id.startsWith('lux-fr-rainbow')) {
    return LUXURY_FRAMES[3]; // Neon Galaxy Frame
  }
  if (id.includes('rose') || id.includes('flower') || id.includes('love') || id.startsWith('lux-fr-cute')) {
    return LUXURY_FRAMES[4]; // Rose Love Frame
  }
  if (id.includes('dragon')) {
    return LUXURY_FRAMES[5]; // Dragon Frame
  }
  if (id.includes('butterfly')) {
    return LUXURY_FRAMES[6]; // Butterfly Frame
  }
  if (id.includes('lion')) {
    return LUXURY_FRAMES[7]; // Royal Lion Frame
  }
  if (id.includes('ice') || id.includes('frost') || id.startsWith('lux-fr-ice')) {
    return LUXURY_FRAMES[8]; // Ice Crystal Frame
  }
  if (id.includes('angel') || id.includes('wing')) {
    return LUXURY_FRAMES[9]; // Angel Wings Frame
  }
  if (id.includes('pearl') || id.includes('ocean')) {
    return LUXURY_FRAMES[10]; // Ocean Pearl Frame
  }
  if (id.includes('vip') || id.includes('black') || id.startsWith('lux-fr-king')) {
    return LUXURY_FRAMES[11]; // Black Gold VIP Frame
  }
  if (id.startsWith('cframe-')) {
    return null;
  }
  if (id.startsWith('fr-') || id.includes('frame')) {
    return LUXURY_FRAMES[0];
  }

  // Map any legacy entries to closest new 12 entries
  if (id.includes('lion') || id.startsWith('lux-ent-king')) {
    return LUXURY_ENTRIES[0]; // Royal Lion King Entry
  }
  if (id.includes('phoenix') || id.startsWith('lux-ent-fire')) {
    return LUXURY_ENTRIES[1]; // Phoenix Fire Entry
  }
  if (id.includes('dragon')) {
    return LUXURY_ENTRIES[2]; // Golden Dragon Entry
  }
  if (id.includes('diamond') || id.startsWith('lux-ent-diamond')) {
    return LUXURY_ENTRIES[3]; // Diamond Queen Entry
  }
  if (id.includes('car') || id.includes('veh') || id.startsWith('lux-ent-golden')) {
    return LUXURY_ENTRIES[4]; // Super Car Entry
  }
  if (id.includes('angel') || id.includes('wings')) {
    return LUXURY_ENTRIES[5]; // Angel Wings Entry
  }
  if (id.includes('tiger')) {
    return LUXURY_ENTRIES[6]; // White Tiger King Entry
  }
  if (id.includes('eagle')) {
    return LUXURY_ENTRIES[7]; // Golden Eagle Entry
  }
  if (id.includes('butterfly')) {
    return LUXURY_ENTRIES[8]; // Butterfly Queen Entry
  }
  if (id.includes('pearl') || id.includes('ocean')) {
    return LUXURY_ENTRIES[9]; // Ocean Pearl Entry
  }
  if (id.includes('rocket')) {
    return LUXURY_ENTRIES[10]; // Rocket King Entry
  }
  if (id.includes('wolf') || id.startsWith('lux-ent-ice')) {
    return LUXURY_ENTRIES[11]; // Ice Wolf Entry
  }
  if (id.startsWith('ent-') || id.startsWith('lux-ent-') || id.includes('entry') || id.includes('entrance')) {
    return LUXURY_ENTRIES[0];
  }

  // Fallback to vehicles if starts with veh
  if (id.startsWith('veh-')) {
    return LUXURY_VEHICLES[0];
  }

  return null;
}

export function toStoreItem(lux: LuxuryCatalogItem): StoreItem {
  return {
    id: lux.id,
    name: lux.name,
    category: lux.kind === 'entry' ? 'entrance' : lux.kind,
    priceCoins: lux.priceCoins,
    durationDays: lux.durationDays,
    description: lux.description,
    accent: lux.accentGradient,
  };
}

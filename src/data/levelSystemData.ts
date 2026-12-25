export interface LevelMilestoneSpec {
  level: number;
  totalExp: number;
  perLevelExpLabel: string;
}

export interface LevelRewardRow {
  level: number;
  totalExp: number;
  perLevelExp: string;
  frame: string;
  vehicle: string;
  medal: string;
  entrance: string;
  opening: string;
  specialId: string;
}

export const EXP_EARNING_RULES = [
  {
    id: 'send-gift',
    title: 'Send Gifts in Rooms',
    rate: '1 Coin = 1 EXP',
    detail: 'Every coin spent sending gifts in live rooms adds equal EXP directly toward your level.',
  },
  {
    id: 'receive-gift',
    title: 'Receive Gifts',
    rate: 'Gift Charm EXP',
    detail: 'Receiving gifts on mic or as room host grants bonus EXP toward level upgrades.',
  },
  {
    id: 'stay-mic',
    title: 'Stay Active on Mic',
    rate: '5 mins = 20 EXP (Max 2,000 EXP / day)',
    detail: 'Staying seated on mic in any live voice room awards 20 EXP per 5 minutes, capped at 2,000 EXP daily.',
  },
  {
    id: 'daily-signin',
    title: 'Daily Sign-In',
    rate: '5 EXP per day',
    detail: 'Signing in daily from the Daily Reward popup grants 5 EXP.',
  },
];

export const TOTAL_EXP_MILESTONES: LevelMilestoneSpec[] = [
  { level: 1, totalExp: 5000, perLevelExpLabel: '5,000 EXP (Lv0 → Lv1)' },
  { level: 10, totalExp: 5000000, perLevelExpLabel: '5,000,000 EXP total at Lv10' },
  { level: 20, totalExp: 50000000, perLevelExpLabel: '5,000,000 EXP / level (Lv10 → Lv20)' },
  { level: 50, totalExp: 500000000, perLevelExpLabel: '20,000,000 EXP / level (Lv20 → Lv50)' },
  { level: 100, totalExp: 5000000000, perLevelExpLabel: '100,000,000 EXP / level (Lv50 → Lv100)' },
  { level: 150, totalExp: 20000000000, perLevelExpLabel: '500,000,000 EXP / level (Lv100 → Lv150)' },
  { level: 200, totalExp: 50000000000, perLevelExpLabel: '1,000,000,000 EXP / level (Lv150 → Lv200)' },
];

export const PER_LEVEL_EXP_BANDS = [
  { range: 'Lv0 → Lv1', expPerLevel: '5,000 EXP' },
  { range: 'Lv10 → Lv20', expPerLevel: '5,000,000 EXP each level' },
  { range: 'Lv20 → Lv50', expPerLevel: '20,000,000 EXP each level' },
  { range: 'Lv50 → Lv100', expPerLevel: '100,000,000 EXP each level' },
  { range: 'Lv100 → Lv150', expPerLevel: '500,000,000 EXP each level' },
  { range: 'Lv150 → Lv200', expPerLevel: '1,000,000,000 EXP each level' },
];

/**
 * Exact cumulative total EXP threshold to reach a given level (0..200)
 * Anchored directly to the Mehfil Life Part 2 specification:
 * Lv0 = 0, Lv1 = 5,000, Lv10 = 5,000,000, Lv20 = 50,000,000,
 * Lv50 = 500,000,000, Lv100 = 5,000,000,000, Lv150 = 20,000,000,000, Lv200 = 50,000,000,000
 */
const EXACT_LEVEL_COINS: Record<number, number> = {
  0: 0,
  1: 1000000,
  2: 2300000,
  3: 3500000,
  4: 4800000,
  5: 6100000,
  6: 7300000,
  7: 8600000,
  8: 9800000,
  9: 11100000,
  10: 12400000,
  11: 13600000,
  12: 14900000,
  13: 16200000,
  14: 17400000,
  15: 18700000,
  16: 19900000,
  17: 21200000,
  18: 22500000,
  19: 23700000,
  20: 25000000,
  21: 28200000,
  22: 31500000,
  23: 34800000,
  24: 38000000,
  25: 41200000,
  26: 44500000,
  27: 47800000,
  28: 51000000,
  29: 54200000,
  30: 57500000,
  31: 60800000,
  32: 64000000,
  33: 67200000,
  34: 70500000,
  35: 73800000,
  36: 77000000,
  37: 80200000,
  38: 83500000,
  39: 86800000,
  40: 90000000,
  41: 95500000,
  42: 101000000,
  43: 106500000,
  44: 112000000,
  45: 117500000,
  46: 123000000,
  47: 128500000,
  48: 134000000,
  49: 139500000,
  50: 145000000,
  51: 150500000,
  52: 156000000,
  53: 161500000,
  54: 167000000,
  55: 172500000,
  56: 178000000,
  57: 183500000,
  58: 189000000,
  59: 194500000,
  60: 200000000,
};

export function getTotalExpForLevel(lv: number): number {
  const clamped = Math.max(0, Math.min(200, Math.floor(lv)));
  if (EXACT_LEVEL_COINS[clamped] !== undefined) {
    return EXACT_LEVEL_COINS[clamped];
  }
  if (clamped <= 100) {
    // 60..100: Level 60 = 200M, Level 100 = 500M (7.5M per level step)
    return 200000000 + (clamped - 60) * 7500000;
  }
  // 100..200: Level 100 = 500M, Level 200 = 1,500M (+10M per level)
  return 500000000 + (clamped - 100) * 10000000;
}

export function getPerLevelBandLabel(lv: number): string {
  if (lv <= 1) return '5,000 EXP';
  if (lv <= 10) return '555,000 EXP';
  if (lv <= 20) return '5,000,000 EXP';
  if (lv <= 50) return '20,000,000 EXP';
  if (lv <= 100) return '100,000,000 EXP';
  if (lv <= 150) return '500,000,000 EXP';
  return '1,000,000,000 EXP';
}

export function getLevelProgress(totalExp: number): {
  level: number;
  currentExp: number;
  nextLevelTarget: number;
  needToNext: number;
  percent: number;
} {
  const safeExp = Math.max(0, Math.floor(totalExp));
  let level = 1;
  for (let lv = 1; lv <= 200; lv++) {
    if (safeExp >= getTotalExpForLevel(lv)) {
      level = lv;
    } else {
      break;
    }
  }

  if (level >= 200) {
    const cap = getTotalExpForLevel(200);
    return {
      level: 200,
      currentExp: safeExp,
      nextLevelTarget: cap,
      needToNext: 0,
      percent: 100,
    };
  }

  const prevFloor = level === 1 && safeExp < getTotalExpForLevel(1) ? 0 : getTotalExpForLevel(level);
  const nextTargetLevel = level === 1 && safeExp < getTotalExpForLevel(1) ? 1 : level + 1;
  const nextTotal = getTotalExpForLevel(nextTargetLevel);
  const span = Math.max(1, nextTotal - prevFloor);
  const progressInSpan = Math.max(0, safeExp - prevFloor);
  const percent = Math.min(100, Math.max(0, Math.floor((progressInSpan / span) * 100)));

  return {
    level: Math.max(1, level),
    currentExp: safeExp,
    nextLevelTarget: nextTotal,
    needToNext: Math.max(0, nextTotal - safeExp),
    percent,
  };
}

const FRAME_NAMES_BY_LEVEL: Record<number, string> = {
  1: 'Teal Crest Frame Lv1',
  5: 'Copper Frame',
  15: 'Silver Dragon',
  25: 'Roaring Horse',
  35: 'Red Eagle',
  45: 'Golden Wings',
  55: 'Sword',
  65: 'King of Eagles',
  75: 'Ice Crystal',
  85: 'Purple Dance',
  90: 'King of Glory',
  95: 'Dragon Heart',
  100: 'Winged Crown',
  105: 'Lv105 King Frame',
  120: 'Lv120 King Frame',
  130: 'Lv130 King Frame',
  140: 'Lv140 King Frame',
  160: 'Lv160 King Frame',
  180: 'Lv180 King Frame',
  200: 'Lv200 King Frame',
};

const VEHICLE_NAMES_BY_LEVEL: Record<number, string> = {
  10: 'Silver Sports Car',
  20: 'Cyberpunk',
  30: 'Super Car',
  40: 'Ferrari',
  50: 'Knight',
  60: 'Fire Dragon',
  70: 'Knightship',
  75: 'Knight Tiger',
  80: 'Angel Knight',
  90: 'Lord of Knights',
  95: 'Knight of Fire',
  100: 'The Supreme Lion',
  110: 'Lv110 Tiger',
  120: 'Lv120 Lion',
  130: 'Eagle Knight',
  140: 'Horse Knight',
  150: 'Lion Knight',
  160: 'Lv160 King Vehicle',
  180: 'Lv180 King Vehicle',
  200: 'Lv200 King Vehicle',
};

export function getRewardRowForLevel(lv: number): LevelRewardRow {
  const frame = FRAME_NAMES_BY_LEVEL[lv] || `Lv${lv} Honor Frame`;
  const vehicle = VEHICLE_NAMES_BY_LEVEL[lv] || `Lv${lv} Stage Ride`;
  const medal = lv >= 10 && lv % 10 === 0 ? `Lv${lv} Medal` : `Lv${lv} Star Medal`;
  const entrance = lv === 0 ? 'Lv0 Teal Breeze Entrance' : `Lv${lv} Entrance Effect`;
  const opening = lv >= 80 ? `Lv${lv} Golden Opening Cover` : `Unlocks at Lv80+`;
  const specialId =
    lv >= 150
      ? '3-7 Digits'
      : lv >= 100
        ? '4-7 Digits'
        : lv >= 60
          ? '5-7 Digits'
          : lv >= 30
            ? '6-7 Digits'
            : lv >= 10
              ? '7-Digits'
              : `Lv${lv} Standard ID`;

  return {
    level: lv,
    totalExp: getTotalExpForLevel(lv),
    perLevelExp: getPerLevelBandLabel(lv),
    frame,
    vehicle,
    medal,
    entrance,
    opening,
    specialId,
  };
}

export const PROFILE_BACKGROUNDS = [
  {
    id: 'empty',
    name: 'Default Clean White',
    minLevel: 0,
    previewClass: 'bg-slate-50 border-slate-300 text-slate-800',
  },
  {
    id: 'teal-breeze',
    name: 'Teal Breeze Card',
    minLevel: 10,
    previewClass: 'bg-gradient-to-br from-teal-600 to-emerald-800 border-teal-400 text-white',
  },
  {
    id: 'aurora-night',
    name: 'Aurora Night Card',
    minLevel: 50,
    previewClass: 'bg-gradient-to-br from-slate-900 via-teal-900 to-indigo-950 border-cyan-400 text-white',
  },
  {
    id: 'imperial-gold',
    name: 'Imperial Golden Stage',
    minLevel: 100,
    previewClass: 'bg-gradient-to-br from-amber-500 via-yellow-600 to-amber-900 border-amber-300 text-white',
  },
  {
    id: 'king-palace',
    name: 'Lv150+ King Sanctuary',
    minLevel: 150,
    previewClass: 'bg-gradient-to-br from-amber-400 via-orange-600 to-rose-900 border-yellow-200 text-white',
  },
];

export interface LevelPerkTier {
  level: number;
  frameTier: string;
  giftEffectTier: string;
  giftEffectScale: number;
  dailyBonusMultiplier: number;
  badgeClass: string;
}

export function getLevelPerks(level: number): LevelPerkTier {
  const lv = Math.max(0, Math.floor(level));
  if (lv >= 40) {
    return {
      level: lv,
      frameTier: 'Imperial Crown Frame (Lv40+)',
      giftEffectTier: 'Supreme Aura +50% Scale',
      giftEffectScale: 1.5,
      dailyBonusMultiplier: 2.5,
      badgeClass: 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-300',
    };
  }
  if (lv >= 25) {
    return {
      level: lv,
      frameTier: 'Roaring Lion Frame (Lv25+)',
      giftEffectTier: 'Royal Burst +35% Scale',
      giftEffectScale: 1.35,
      dailyBonusMultiplier: 2.0,
      badgeClass: 'bg-gradient-to-r from-purple-600 to-amber-500 text-white border-purple-300',
    };
  }
  if (lv >= 15) {
    return {
      level: lv,
      frameTier: 'Silver Dragon Frame (Lv15+)',
      giftEffectTier: 'Starlight Boost +25% Scale',
      giftEffectScale: 1.25,
      dailyBonusMultiplier: 1.5,
      badgeClass: 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-sky-300',
    };
  }
  if (lv >= 5) {
    return {
      level: lv,
      frameTier: 'Copper Crest Frame (Lv5+)',
      giftEffectTier: 'Emerald Spark +15% Scale',
      giftEffectScale: 1.15,
      dailyBonusMultiplier: 1.25,
      badgeClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-emerald-300',
    };
  }
  return {
    level: lv,
    frameTier: lv >= 1 ? 'Teal Crest Frame (Lv1+)' : 'Starter Member Frame',
    giftEffectTier: 'Standard Full-Screen Effect',
    giftEffectScale: 1.0,
    dailyBonusMultiplier: lv >= 1 ? 1.1 : 1.0,
    badgeClass: 'bg-teal-600 text-white border-teal-400',
  };
}


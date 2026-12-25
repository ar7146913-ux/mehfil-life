import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, History, Plus, Users, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export type MiniGameId = 'greedy-baby';

interface PlayableGamesSuiteProps {
  initialGame?: MiniGameId;
  dark?: boolean;
  onClose?: () => void;
  onRoundComplete?: (gameLabel: string, summary: string) => void;
  onNeedCoins?: () => void;
}

type FoodId = 'apple' | 'lemon' | 'strawberry' | 'mango' | 'fish' | 'burger' | 'pizza' | 'chicken';

interface FoodItemConfig {
  id: FoodId;
  name: string;
  multiplier: number;
  group: 'fruit' | 'savory';
  angleDeg: number; // Clockwise from 12:00 (-90 deg CSS polar)
}

// Exact clockwise layout matching reference video (12:00 -> 10:30)
const GREEDY_FOODS: FoodItemConfig[] = [
  { id: 'apple', name: 'Apple', multiplier: 5, group: 'fruit', angleDeg: 0 },
  { id: 'lemon', name: 'Lemon', multiplier: 5, group: 'fruit', angleDeg: 45 },
  { id: 'strawberry', name: 'Strawberry', multiplier: 5, group: 'fruit', angleDeg: 90 },
  { id: 'mango', name: 'Mango', multiplier: 5, group: 'fruit', angleDeg: 135 },
  { id: 'fish', name: 'Fish', multiplier: 10, group: 'savory', angleDeg: 180 },
  { id: 'burger', name: 'Burger', multiplier: 15, group: 'savory', angleDeg: 225 },
  { id: 'pizza', name: 'Pizza', multiplier: 25, group: 'savory', angleDeg: 270 },
  { id: 'chicken', name: 'Chicken', multiplier: 45, group: 'savory', angleDeg: 315 },
];

const WAGER_CHIPS: Array<{ value: number; label: string; outer: string; inner: string; text: string }> = [
  { value: 100, label: '100', outer: '#0ea5e9', inner: '#0369a1', text: '#ffffff' },
  { value: 1000, label: '1K', outer: '#22c55e', inner: '#15803d', text: '#ffffff' },
  { value: 10000, label: '10K', outer: '#3b82f6', inner: '#1d4ed8', text: '#ffffff' },
  { value: 50000, label: '50K', outer: '#f97316', inner: '#c2410c', text: '#ffffff' },
  { value: 100000, label: '100K', outer: '#ec4899', inner: '#be185d', text: '#ffffff' },
];

const CHEST_TIERS = [
  { label: '1M', color: '#38bdf8', rim: '#0369a1', glow: 'rgba(56,189,248,0.45)' },
  { label: '10M', color: '#818cf8', rim: '#4338ca', glow: 'rgba(129,140,248,0.45)' },
  { label: '50M', color: '#a78bfa', rim: '#6d28d9', glow: 'rgba(167,139,250,0.45)' },
  { label: '100M', color: '#e879f9', rim: '#a21caf', glow: 'rgba(232,121,249,0.45)' },
  { label: '500M', color: '#fbbf24', rim: '#b45309', glow: 'rgba(251,191,36,0.6)' },
];

const formatShort = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return String(n);
};

const getWinnerCalloutText = (food: FoodItemConfig): string => {
  switch (food.id) {
    case 'apple':
      return 'Apple mara hai!';
    case 'lemon':
      return 'Lemon mara hai!';
    case 'strawberry':
      return 'Strawberry mari hai!';
    case 'mango':
      return 'Mango mara hai!';
    case 'fish':
      return 'Fish mari hai!';
    case 'burger':
      return 'Burger mara hai!';
    case 'pizza':
      return '25x Pizza mara hai!';
    case 'chicken':
      return '45x Chicken mara hai!';
  }
};

// Digital 3D luxury glossy inline SVG food artwork
const FoodIcon: React.FC<{ id: FoodId; className?: string }> = ({ id, className = 'w-10 h-10' }) => {
  switch (id) {
    case 'apple':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="gb-apple" cx="32%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="35%" stopColor="#ef4444" />
              <stop offset="78%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#450a0a" />
            </radialGradient>
          </defs>
          <path d="M32 18c-1-6 1-10 5-11" stroke="#92400e" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M34 15c6-7 16-6 15 2-4 5-12 5-15-2z" fill="#4ade80" stroke="#15803d" strokeWidth="1.7" />
          <path
            d="M32 21c-6-5-19-3-21 10-2 14 7 27 16 27 3 0 4-1 5-1s2 1 5 1c9 0 18-13 16-27-2-13-15-15-21-10z"
            fill="url(#gb-apple)"
            stroke="#7f1d1d"
            strokeWidth="1.8"
          />
          <ellipse cx="22" cy="29" rx="4.6" ry="8.5" transform="rotate(-18 22 29)" fill="#ffffff" fillOpacity="0.52" />
          <circle cx="40" cy="26" r="1.8" fill="#fef2f2" opacity="0.7" />
        </svg>
      );
    case 'lemon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="gb-lemon" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#fde047" />
              <stop offset="82%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#854d0e" />
            </radialGradient>
          </defs>
          <path d="M37 15c5-7 14-7 15 1-3 5-11 6-15-1z" fill="#4ade80" stroke="#15803d" strokeWidth="1.7" />
          <path
            d="M12 43c-3 4 1 10 6 7 12 8 30 2 37-11 5-9 4-18 1-22 3-3 0-9-5-6-13-6-30 2-36 15-4 8-3 14-3 17z"
            fill="url(#gb-lemon)"
            stroke="#854d0e"
            strokeWidth="1.8"
          />
          <ellipse cx="26.5" cy="26.5" rx="9" ry="4.2" transform="rotate(-28 26.5 26.5)" fill="#ffffff" fillOpacity="0.58" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="gb-berry" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="40%" stopColor="#f43f5e" />
              <stop offset="80%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#4c0519" />
            </radialGradient>
          </defs>
          <path
            d="M12 28c0-10 9-12 20-12s20 2 20 12c0 14-12 28-20 30-8-2-20-16-20-30z"
            fill="url(#gb-berry)"
            stroke="#881337"
            strokeWidth="1.8"
          />
          <ellipse cx="22" cy="30" rx="3.5" ry="6.5" transform="rotate(-14 22 30)" fill="#ffffff" fillOpacity="0.34" />
          <path
            d="M15 20l9-6 8 7 8-7 9 6-7 4 4 4-9-2-5 6-5-6-9 2 4-4z"
            fill="#4ade80"
            stroke="#15803d"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <g fill="#fef08a">
            <ellipse cx="22" cy="34" rx="1.6" ry="2.6" />
            <ellipse cx="32" cy="37" rx="1.6" ry="2.6" />
            <ellipse cx="42" cy="34" rx="1.6" ry="2.6" />
            <ellipse cx="26" cy="45" rx="1.5" ry="2.5" />
            <ellipse cx="37" cy="45" rx="1.5" ry="2.5" />
            <ellipse cx="32" cy="51" rx="1.4" ry="2.2" />
          </g>
        </svg>
      );
    case 'mango':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gb-mango" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="38%" stopColor="#fbbf24" />
              <stop offset="75%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#9a3412" />
            </linearGradient>
          </defs>
          <path d="M35 16c6-7 16-6 17 2-4 5-13 5-17-2z" fill="#4ade80" stroke="#15803d" strokeWidth="1.7" />
          <path
            d="M36 15c13 0 21 12 18 25-3 13-17 21-31 18-11-3-16-14-10-23 5-8 14-7 16-14 1-4 3-6 7-6z"
            fill="url(#gb-mango)"
            stroke="#9a3412"
            strokeWidth="1.8"
          />
          <ellipse cx="26.5" cy="31" rx="5.5" ry="10" transform="rotate(28 26.5 31)" fill="#ffffff" fillOpacity="0.5" />
        </svg>
      );
    case 'fish':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gb-fish" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="35%" stopColor="#fbbf24" />
              <stop offset="75%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <path d="M16 32L5 21v22l11-11z" fill="#d97706" stroke="#78350f" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M29 19c4-7 13-7 16-1" fill="#f59e0b" stroke="#78350f" strokeWidth="1.6" />
          <path
            d="M14 32c6-13 24-16 38-8 5 3 8 6 8 8s-3 5-8 8c-14 8-32 5-38-8z"
            fill="url(#gb-fish)"
            stroke="#78350f"
            strokeWidth="1.9"
          />
          <ellipse cx="32" cy="25.5" rx="11" ry="2.6" fill="#ffffff" fillOpacity="0.45" />
          <path d="M25 26l3 13M33 24l3 17M41 25l2 15" stroke="#78350f" strokeWidth="1.7" strokeLinecap="round" opacity="0.55" />
          <circle cx="50" cy="30" r="2.9" fill="#fef9c3" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="50.5" cy="30" r="1.4" fill="#0f172a" />
        </svg>
      );
    case 'burger':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gb-bun" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path
            d="M10 31c0-13 10-20 22-20s22 7 22 20H10z"
            fill="url(#gb-bun)"
            stroke="#78350f"
            strokeWidth="1.9"
          />
          <ellipse cx="24" cy="18" rx="9" ry="3" transform="rotate(-12 24 18)" fill="#ffffff" fillOpacity="0.35" />
          <g fill="#fef9c3">
            <ellipse cx="22" cy="20" rx="2.2" ry="1.3" transform="rotate(-15 22 20)" />
            <ellipse cx="32" cy="16.5" rx="2.2" ry="1.3" />
            <ellipse cx="42" cy="20" rx="2.2" ry="1.3" transform="rotate(15 42 20)" />
          </g>
          <path d="M9 32c4 4 8-2 12 2s8-2 12 2 8-2 12 2 6-1 10-3v4H9v-7z" fill="#4ade80" stroke="#15803d" strokeWidth="1" />
          <rect x="8" y="36" width="48" height="8" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="1.6" />
          <path d="M12 36h40l-4 7-6-4-7 5-8-5-6 3-9-6z" fill="#fde047" />
          <rect x="11" y="45" width="42" height="8" rx="4" fill="url(#gb-bun)" stroke="#78350f" strokeWidth="1.9" />
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gb-cheese" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <path d="M10 21c12-10 32-10 44 0L50 28c-10-7-26-7-36 0l-4-7z" fill="#d97706" stroke="#78350f" strokeWidth="1.9" />
          <path d="M12 26c11-7 29-7 40 0L32 58 12 26z" fill="url(#gb-cheese)" stroke="#b45309" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="24" cy="31" r="4.3" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.2" />
          <circle cx="22.8" cy="29.8" r="1.2" fill="#fca5a5" />
          <circle cx="38" cy="32" r="4.3" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.2" />
          <circle cx="36.8" cy="30.8" r="1.2" fill="#fca5a5" />
          <circle cx="31" cy="44" r="4.1" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.2" />
          <path d="M21 38l3 2M39 40l-3 1" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'chicken':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="gb-roast" cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="40%" stopColor="#f59e0b" />
              <stop offset="80%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#451a03" />
            </radialGradient>
          </defs>
          <path d="M11 49h42l-4 5H15l-4-5z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <path
            d="M17 47c-3-10 3-24 17-25 12-1 20 8 18 20-1 3-3 5-6 5H17z"
            fill="url(#gb-roast)"
            stroke="#78350f"
            strokeWidth="2"
          />
          <path d="M44 27l9-7" stroke="#fef9c3" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="53" cy="18" r="3.2" fill="#fef9c3" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="56" cy="22" r="3" fill="#fef9c3" stroke="#cbd5e1" strokeWidth="1" />
          <ellipse cx="29" cy="31" rx="8" ry="4" transform="rotate(-18 29 31)" fill="#ffffff" fillOpacity="0.48" />
        </svg>
      );
  }
};

// Glossy luxury white bear mascot with golden royal crown accent
const WhiteBearMascot: React.FC<{ excited?: boolean }> = ({ excited }) => (
  <svg
    viewBox="0 0 120 88"
    className={`w-[64px] h-[48px] sm:w-[76px] sm:h-[56px] drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition-transform duration-300 ${
      excited ? 'scale-110 -translate-y-1' : ''
    }`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="bear-fur" cx="45%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="78%" stopColor="#f1f5f9" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </radialGradient>
      <linearGradient id="bear-crown" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="50%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    {/* Tiny Golden Crown */}
    <path
      d="M46 18l3-10 11 6 11-6 3 10z"
      fill="url(#bear-crown)"
      stroke="#78350f"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* Waving Left Paw */}
    <g transform={excited ? 'rotate(-16 20 64)' : 'rotate(-6 20 64)'}>
      <ellipse cx="18" cy="59" rx="11" ry="15" fill="url(#bear-fur)" stroke="#94a3b8" strokeWidth="1.8" />
      <ellipse cx="18" cy="60" rx="5.5" ry="6.5" fill="#fda4af" opacity="0.7" />
      <circle cx="13" cy="51" r="2.2" fill="#fda4af" opacity="0.75" />
      <circle cx="18" cy="49" r="2.2" fill="#fda4af" opacity="0.75" />
      <circle cx="23" cy="51" r="2.2" fill="#fda4af" opacity="0.75" />
    </g>
    {/* Ears */}
    <circle cx="33" cy="24" r="12" fill="url(#bear-fur)" stroke="#94a3b8" strokeWidth="1.8" />
    <circle cx="33" cy="24" r="6.5" fill="#fda4af" />
    <circle cx="87" cy="24" r="12" fill="url(#bear-fur)" stroke="#94a3b8" strokeWidth="1.8" />
    <circle cx="87" cy="24" r="6.5" fill="#fda4af" />
    {/* Head & Shoulders */}
    <ellipse cx="60" cy="52" rx="35" ry="30" fill="url(#bear-fur)" stroke="#94a3b8" strokeWidth="1.8" />
    {/* Right resting paw */}
    <ellipse cx="95" cy="72" rx="11" ry="8" fill="url(#bear-fur)" stroke="#94a3b8" strokeWidth="1.6" />
    {/* Cheeks */}
    <ellipse cx="38" cy="56" rx="7" ry="4.5" fill="#fb7185" opacity="0.45" />
    <ellipse cx="82" cy="56" rx="7" ry="4.5" fill="#fb7185" opacity="0.45" />
    {/* Eyes */}
    <circle cx="46" cy="46" r="4.5" fill="#0f172a" />
    <circle cx="44.5" cy="44.5" r="1.6" fill="#fff" />
    <circle cx="74" cy="46" r="4.5" fill="#0f172a" />
    <circle cx="72.5" cy="44.5" r="1.6" fill="#fff" />
    {/* Snout */}
    <ellipse cx="60" cy="56" rx="12" ry="9" fill="#ffffff" />
    <ellipse cx="60" cy="52.5" rx="4.2" ry="3" fill="#0f172a" />
    <path d="M52 57.5c2 5 14 5 16 0" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M56 60.2c2.5 1.8 5.5 1.8 8 0" fill="#fda4af" />
    {/* Golden Collar */}
    <path d="M40 78q20 6 40 0" stroke="#facc15" strokeWidth="4" fill="none" strokeLinecap="round" />
  </svg>
);

// Luxury Treasure Chest SVG with soft glow
const TreasureChest: React.FC<{ color: string; rim: string; glow: string }> = ({
  color,
  rim,
  glow,
}) => (
  <svg
    viewBox="0 0 42 32"
    className="w-8 h-6"
    style={{ filter: `drop-shadow(0 2px 5px ${glow})` }}
    aria-hidden="true"
  >
    <rect x="4" y="13" width="34" height="16" rx="3.5" fill={rim} stroke="#fef08a" strokeWidth="1.5" />
    <path d="M4 14c0-6.5 4.5-10.5 17-10.5S38 7.5 38 14H4z" fill={color} stroke="#fef08a" strokeWidth="1.5" />
    <rect x="17.5" y="10.5" width="7" height="8.5" rx="1.8" fill="#fde047" stroke="#78350f" strokeWidth="1" />
    <circle cx="21" cy="14.7" r="1.4" fill="#78350f" />
    <rect x="5" y="18.5" width="32" height="2" fill="#fef9c3" opacity="0.5" />
  </svg>
);

interface LiveBetEntry {
  id: string;
  uid: string;
  mehfilId: string;
  nickname: string;
  avatarUrl: string;
  foodId: string;
  amount: number;
  createdAt: number;
}

export const PlayableGamesSuite: React.FC<PlayableGamesSuiteProps> = ({
  onClose,
  onRoundComplete,
  onNeedCoins,
}) => {
  const {
    user,
    greedyBabyConfig,
    greedyLoadGlobalState,
    greedyPlaceBet,
    greedySettleRound,
    subscribeRoomWs,
    openSubPage,
    showToast,
  } = useApp();

  const [selectedChip, setSelectedChip] = useState<number>(100);
  const [betsMap, setBetsMap] = useState<Partial<Record<FoodId, number>>>({});
  const [tableTotals, setTableTotals] = useState<Partial<Record<FoodId, number>>>({});
  const [liveBets, setLiveBets] = useState<LiveBetEntry[]>([]);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [activeRoundId, setActiveRoundId] = useState<string>('gb-r-1');
  const [betBusy, setBetBusy] = useState<boolean>(false);
  const [roundDuration, setRoundDuration] = useState<number>(greedyBabyConfig.betSeconds || 30);
  const [secondsLeft, setSecondsLeft] = useState<number>(greedyBabyConfig.betSeconds || 30);
  const [spinSecondsLeft, setSpinSecondsLeft] = useState<number>(4);
  const [phase, setPhase] = useState<'betting' | 'spinning' | 'result'>('betting');
  const [activeHighlightIdx, setActiveHighlightIdx] = useState<number>(0);
  const [winnerFood, setWinnerFood] = useState<FoodItemConfig | null>(null);
  const [lastPayout, setLastPayout] = useState<number>(0);
  const [todayWin, setTodayWin] = useState<number>(0);
  const [recentResults, setRecentResults] = useState<FoodId[]>([
    'apple',
    'mango',
    'strawberry',
    'lemon',
    'apple',
    'burger',
    'mango',
    'lemon',
    'fish',
    'lemon',
  ]);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showLiveBets, setShowLiveBets] = useState<boolean>(false);
  const [lastRoundBetSum, setLastRoundBetSum] = useState<number>(0);

  const betsRef = useRef<Partial<Record<FoodId, number>>>({});
  const highlightIdxRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mountedRef = useRef<boolean>(true);
  const betBusyRef = useRef<boolean>(false);
  const activeRoundIdRef = useRef<string>(activeRoundId);
  const roundNumberRef = useRef<number>(roundNumber);
  const phaseRef = useRef<'betting' | 'spinning' | 'result'>(phase);
  const serverClockOffsetRef = useRef<number>(0);
  const phaseTargetsRef = useRef<{
    betEndAt: number;
    spinEndAt: number;
    resultEndAt: number;
  }>({
    betEndAt: Date.now() + 30000,
    spinEndAt: Date.now() + 33800,
    resultEndAt: Date.now() + 36300,
  });
  const announcedResultRoundRef = useRef<number>(0);
  const paidRoundRef = useRef<number>(0);
  const lastDriftPullRef = useRef<number>(0);
  const greedyLoadGlobalStateRef = useRef(greedyLoadGlobalState);
  const greedySettleRoundRef = useRef(greedySettleRound);
  const onRoundCompleteRef = useRef(onRoundComplete);
  const soundOnRef = useRef(soundOn);

  useEffect(() => {
    activeRoundIdRef.current = activeRoundId;
  }, [activeRoundId]);

  useEffect(() => {
    roundNumberRef.current = roundNumber;
  }, [roundNumber]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    greedyLoadGlobalStateRef.current = greedyLoadGlobalState;
  }, [greedyLoadGlobalState]);

  useEffect(() => {
    greedySettleRoundRef.current = greedySettleRound;
  }, [greedySettleRound]);

  useEffect(() => {
    onRoundCompleteRef.current = onRoundComplete;
  }, [onRoundComplete]);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    betsRef.current = betsMap;
  }, [betsMap]);

  useEffect(() => {
    highlightIdxRef.current = activeHighlightIdx;
  }, [activeHighlightIdx]);

  const totalStaked = useMemo(
    () => Object.values(betsMap).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [betsMap]
  );

  // Stable Web Audio beep helper (uses soundOnRef so it never changes identity)
  const playTone = useCallback(
    (freq: number, dur = 0.08, type: OscillatorType = 'sine', gainVal = 0.06) => {
      if (!soundOnRef.current) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') void ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(gainVal, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch {
        // Ignore audio restrictions
      }
    },
    []
  );

  const normalizeFoodTotals = useCallback((raw: Record<string, unknown> | undefined) => {
    const out: Partial<Record<FoodId, number>> = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const f of GREEDY_FOODS) {
      const val = Math.floor(Number(raw[f.id] || 0));
      if (val > 0) out[f.id] = val;
    }
    return out;
  }, []);

  const applyServerSnapshot = useCallback(
    (snap: {
      serverNow?: number;
      roundNumber?: number;
      roundId?: string;
      phase?: string;
      betSeconds?: number;
      betEndAt?: number;
      spinEndAt?: number;
      resultEndAt?: number;
      winner?: { id?: string; name?: string; icon?: string; multiplier?: number } | null;
      foodTotals?: Record<string, unknown>;
      liveBets?: unknown[];
      recentResults?: unknown[];
      myBetsMap?: Record<string, unknown>;
      myTotalStaked?: number;
    }) => {
      if (!mountedRef.current || !snap) return;

      const serverNow = Number(snap.serverNow || Date.now());
      serverClockOffsetRef.current = serverNow - Date.now();

      const nextRoundNumber = Math.max(1, Math.floor(Number(snap.roundNumber || 1)));
      const nextRoundId = String(snap.roundId || `gb-r-${nextRoundNumber}`);
      const nextPhase: 'betting' | 'spinning' | 'result' =
        snap.phase === 'spinning' || snap.phase === 'result' ? snap.phase : 'betting';
      const nextBetSecs = Math.max(10, Math.min(60, Math.floor(Number(snap.betSeconds || 30))));

      phaseTargetsRef.current = {
        betEndAt: Number(snap.betEndAt || serverNow + nextBetSecs * 1000),
        spinEndAt: Number(snap.spinEndAt || serverNow + nextBetSecs * 1000 + 3800),
        resultEndAt: Number(snap.resultEndAt || serverNow + nextBetSecs * 1000 + 6300),
      };

      const roundChanged = nextRoundNumber !== roundNumberRef.current;
      roundNumberRef.current = nextRoundNumber;
      setRoundNumber(nextRoundNumber);
      activeRoundIdRef.current = nextRoundId;
      setActiveRoundId(nextRoundId);
      setRoundDuration(nextBetSecs);

      if (roundChanged) {
        // Clear any previous round's local stakes so old rounds never stick around
        if (snap.myBetsMap && typeof snap.myBetsMap === 'object') {
          const restored: Partial<Record<FoodId, number>> = {};
          for (const f of GREEDY_FOODS) {
            const amt = Math.floor(Number(snap.myBetsMap[f.id] || 0));
            if (amt > 0) restored[f.id] = amt;
          }
          setBetsMap(restored);
          betsRef.current = restored;
        } else {
          setBetsMap({});
          betsRef.current = {};
        }
        setWinnerFood(null);
        if (paidRoundRef.current !== nextRoundNumber) {
          setLastPayout(0);
          setLastRoundBetSum(0);
        }
      } else if (snap.myBetsMap && typeof snap.myBetsMap === 'object' && Number(snap.myTotalStaked || 0) > 0) {
        const restored: Partial<Record<FoodId, number>> = {};
        for (const f of GREEDY_FOODS) {
          const amt = Math.floor(Number(snap.myBetsMap[f.id] || 0));
          if (amt > 0) restored[f.id] = amt;
        }
        setBetsMap(restored);
        betsRef.current = restored;
      }

      if (snap.foodTotals) {
        setTableTotals(normalizeFoodTotals(snap.foodTotals));
      } else if (roundChanged) {
        setTableTotals({});
      }

      if (Array.isArray(snap.liveBets)) {
        setLiveBets(snap.liveBets as LiveBetEntry[]);
      } else if (roundChanged) {
        setLiveBets([]);
      }

      if (Array.isArray(snap.recentResults) && snap.recentResults.length > 0) {
        const validSet = new Set<string>(GREEDY_FOODS.map((f) => f.id));
        const cleanRecent = snap.recentResults.filter(
          (id): id is FoodId => typeof id === 'string' && validSet.has(id)
        );
        if (cleanRecent.length > 0) {
          setRecentResults(cleanRecent.slice(0, 10));
        }
      }

      // Compute exact synced remaining seconds right away
      if (nextPhase === 'betting') {
        const rem = Math.max(0, Math.ceil((phaseTargetsRef.current.betEndAt - serverNow) / 1000));
        setSecondsLeft(rem);
        if (phaseRef.current !== 'betting') {
          setWinnerFood(null);
        }
      } else if (nextPhase === 'spinning') {
        const rem = Math.max(1, Math.ceil((phaseTargetsRef.current.spinEndAt - serverNow) / 1000));
        setSpinSecondsLeft(rem);
        if (phaseRef.current !== 'spinning') {
          playTone(760, 0.09, 'sine', 0.06);
        }
      } else if (nextPhase === 'result') {
        const matched = snap.winner?.id
          ? GREEDY_FOODS.find((f) => f.id === snap.winner?.id) || null
          : null;
        if (matched) {
          const targetIdx = GREEDY_FOODS.findIndex((f) => f.id === matched.id);
          highlightIdxRef.current = targetIdx;
          setActiveHighlightIdx(targetIdx);
          setWinnerFood(matched);

          const myStakeSum = Object.values(betsRef.current).reduce((s, v) => s + (Number(v) || 0), 0);
          if (announcedResultRoundRef.current !== nextRoundNumber) {
            announcedResultRoundRef.current = nextRoundNumber;
            setLastRoundBetSum(myStakeSum);
            const expectedPayout = Math.round((betsRef.current[matched.id] || 0) * matched.multiplier);
            if (paidRoundRef.current !== nextRoundNumber) {
              setLastPayout(expectedPayout);
              if (expectedPayout > 0) {
                playTone(587, 0.14, 'triangle', 0.085);
                window.setTimeout(() => playTone(880, 0.28, 'triangle', 0.095), 110);
              } else {
                playTone(392, 0.16, 'triangle', 0.065);
              }
            }
            // Safety check: confirm payout from server if user had bets in this round and WS payout hasn't fired yet
            if (myStakeSum > 0 && paidRoundRef.current !== nextRoundNumber) {
              window.setTimeout(() => {
                if (!mountedRef.current || paidRoundRef.current === nextRoundNumber) return;
                void greedySettleRoundRef.current(nextRoundNumber).then((settled) => {
                  if (!mountedRef.current || !settled) return;
                  if (paidRoundRef.current !== nextRoundNumber) {
                    paidRoundRef.current = nextRoundNumber;
                    const p = Number(settled.payout || 0);
                    setLastPayout(p);
                    if (p > 0) setTodayWin((w) => w + p);
                  }
                });
              }, 450);
            }
          }
        }
      }

      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    },
    [normalizeFoodTotals, playTone]
  );

  const syncFromServer = useCallback(async () => {
    const state = await greedyLoadGlobalStateRef.current();
    if (state && mountedRef.current) {
      applyServerSnapshot(state);
    }
  }, [applyServerSnapshot]);

  // Initial load + visibility / network reconnect resync
  useEffect(() => {
    mountedRef.current = true;
    void syncFromServer();

    const onVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible') {
        void syncFromServer();
      }
    };
    const onOnline = () => void syncFromServer();

    document.addEventListener('visibilitychange', onVisibilityOrOnline);
    window.addEventListener('online', onOnline);
    return () => {
      mountedRef.current = false;
      document.removeEventListener('visibilitychange', onVisibilityOrOnline);
      window.removeEventListener('online', onOnline);
    };
  }, [syncFromServer]);

  // Subscribe to real-time WebSocket broadcasts from server (shared state, live bets, payouts)
  useEffect(() => {
    const unsub = subscribeRoomWs((ev) => {
      if (!mountedRef.current || !ev) return;

      if (ev.type === 'greedy:state') {
        applyServerSnapshot(ev as Parameters<typeof applyServerSnapshot>[0]);
        return;
      }

      if (ev.type === 'greedy:bet') {
        const evRoundNum = Number(ev.roundNumber || 0);
        if (evRoundNum === roundNumberRef.current) {
          if (ev.foodTotals && typeof ev.foodTotals === 'object') {
            setTableTotals(normalizeFoodTotals(ev.foodTotals as Record<string, unknown>));
          }
          if (Array.isArray(ev.liveBets)) {
            setLiveBets(ev.liveBets as LiveBetEntry[]);
          }
        }
        return;
      }

      if (ev.type === 'greedy:payout') {
        const evRoundNum = Number(ev.roundNumber || 0);
        const payout = Math.max(0, Math.floor(Number(ev.payout || 0)));
        if (evRoundNum > 0 && paidRoundRef.current !== evRoundNum) {
          paidRoundRef.current = evRoundNum;
          setLastPayout(payout);
          if (payout > 0) {
            setTodayWin((w) => w + payout);
            playTone(587, 0.14, 'triangle', 0.085);
            window.setTimeout(() => playTone(880, 0.28, 'triangle', 0.095), 110);
            onRoundCompleteRef.current?.(
              'Greedy Baby',
              String(ev.label || `Round #${evRoundNum} +${payout.toLocaleString()} Coins`)
            );
          } else if (Number(ev.bet || 0) > 0) {
            onRoundCompleteRef.current?.(
              'Greedy Baby',
              String(ev.label || `Round #${evRoundNum} settled`)
            );
          }
        }
      }
    });
    return unsub;
  }, [subscribeRoomWs, applyServerSnapshot, normalizeFoodTotals, playTone]);

  // Display countdown ticker derived purely from Server Clock (never local independent rounds!)
  useEffect(() => {
    if (!greedyBabyConfig.enabled) return;
    let lastBeepSec = -1;

    const id = window.setInterval(() => {
      if (!mountedRef.current) return;
      const syncedNow = Date.now() + serverClockOffsetRef.current;
      const p = phaseRef.current;
      const targets = phaseTargetsRef.current;

      if (p === 'betting') {
        const rem = Math.max(0, Math.ceil((targets.betEndAt - syncedNow) / 1000));
        setSecondsLeft(rem);
        if (rem >= 1 && rem <= 5 && rem !== lastBeepSec) {
          lastBeepSec = rem;
          playTone(660, 0.055, 'sine', 0.042);
        }
        // Fallback resync if client missed a WS transition frame due to slow connection
        if (syncedNow > targets.betEndAt + 1200 && Date.now() - lastDriftPullRef.current > 2000) {
          lastDriftPullRef.current = Date.now();
          void syncFromServer();
        }
      } else if (p === 'spinning') {
        const rem = Math.max(1, Math.ceil((targets.spinEndAt - syncedNow) / 1000));
        setSpinSecondsLeft(rem);
        if (syncedNow > targets.spinEndAt + 1200 && Date.now() - lastDriftPullRef.current > 2000) {
          lastDriftPullRef.current = Date.now();
          void syncFromServer();
        }
      } else if (p === 'result') {
        if (syncedNow > targets.resultEndAt + 1200 && Date.now() - lastDriftPullRef.current > 2000) {
          lastDriftPullRef.current = Date.now();
          void syncFromServer();
        }
      }
    }, 200);

    return () => window.clearInterval(id);
  }, [greedyBabyConfig.enabled, playTone, syncFromServer]);

  // Light chase visual animation during betting (360ms) and spinning (80ms); locks on server winner in result
  useEffect(() => {
    if (!greedyBabyConfig.enabled || phase === 'result') return;
    const delay = phase === 'spinning' ? 80 : 360;
    let step = 0;
    const chaseId = window.setInterval(() => {
      const nextIdx = (highlightIdxRef.current + 1) % GREEDY_FOODS.length;
      highlightIdxRef.current = nextIdx;
      setActiveHighlightIdx(nextIdx);
      step += 1;
      if (phase === 'spinning' && step % 2 === 0) {
        playTone(760, 0.03, 'triangle', 0.028);
      }
    }, delay);
    return () => window.clearInterval(chaseId);
  }, [phase, greedyBabyConfig.enabled, playTone]);

  const handleNeedCoinsClick = () => {
    if (onNeedCoins) onNeedCoins();
    else openSubPage('wallet');
  };

  const placeFoodBet = async (foodId: FoodId) => {
    if (!greedyBabyConfig.enabled) {
      showToast('Greedy Baby is currently paused by Owner.');
      return;
    }
    if (phaseRef.current !== 'betting' || secondsLeft <= 0) {
      showToast('Wait for the next Bet Time round.');
      return;
    }
    if (betBusyRef.current) return;
    if (user.coins < selectedChip) {
      showToast(
        `Coins kam hain! Need ${selectedChip.toLocaleString()} Coins (Balance: ${user.coins.toLocaleString()}).`
      );
      return;
    }
    betBusyRef.current = true;
    setBetBusy(true);
    try {
      const res = await greedyPlaceBet({
        roundNumber: roundNumberRef.current,
        roundId: activeRoundIdRef.current,
        entries: [{ foodId, amount: selectedChip }],
      });
      if (!res.ok) {
        if (res.globalState) {
          applyServerSnapshot(res.globalState as Parameters<typeof applyServerSnapshot>[0]);
        }
        return;
      }
      playTone(540, 0.055, 'sine', 0.05);
      const nextMap: Partial<Record<FoodId, number>> = {};
      for (const f of GREEDY_FOODS) {
        const v = Math.floor(Number(res.betsMap?.[f.id] || 0));
        if (v > 0) nextMap[f.id] = v;
      }
      setBetsMap(nextMap);
      betsRef.current = nextMap;
      if (res.globalState) {
        applyServerSnapshot(res.globalState as Parameters<typeof applyServerSnapshot>[0]);
      }
    } finally {
      betBusyRef.current = false;
      setBetBusy(false);
    }
  };

  const placeGroupBet = async (group: 'fruit' | 'savory') => {
    if (!greedyBabyConfig.enabled) {
      showToast('Greedy Baby is currently paused by Owner.');
      return;
    }
    if (phaseRef.current !== 'betting' || secondsLeft <= 0 || betBusyRef.current) return;
    const targets = GREEDY_FOODS.filter((f) => f.group === group);
    const needed = targets.length * selectedChip;
    if (user.coins < needed) {
      showToast(
        `Coins kam hain! Need ${needed.toLocaleString()} Coins for all ${group === 'fruit' ? 'Fruits' : 'Foods'}.`
      );
      return;
    }
    betBusyRef.current = true;
    setBetBusy(true);
    try {
      const res = await greedyPlaceBet({
        roundNumber: roundNumberRef.current,
        roundId: activeRoundIdRef.current,
        entries: targets.map((f) => ({ foodId: f.id, amount: selectedChip })),
      });
      if (!res.ok) {
        if (res.globalState) {
          applyServerSnapshot(res.globalState as Parameters<typeof applyServerSnapshot>[0]);
        }
        return;
      }
      playTone(620, 0.07, 'triangle', 0.055);
      const nextMap: Partial<Record<FoodId, number>> = {};
      for (const f of GREEDY_FOODS) {
        const v = Math.floor(Number(res.betsMap?.[f.id] || 0));
        if (v > 0) nextMap[f.id] = v;
      }
      setBetsMap(nextMap);
      betsRef.current = nextMap;
      if (res.globalState) {
        applyServerSnapshot(res.globalState as Parameters<typeof applyServerSnapshot>[0]);
      }
    } finally {
      betBusyRef.current = false;
      setBetBusy(false);
    }
  };

  const availableDisplayCoins = Math.max(0, user.coins);
  const latestLiveBet = liveBets[0] || null;
  const latestFoodObj = latestLiveBet
    ? GREEDY_FOODS.find((f) => f.id === latestLiveBet.foodId)
    : null;
  void betBusy;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #103a8c 0%, #09255e 42%, #041338 76%, #02091c 100%)',
      }}
    >
      {/* Subtle royal diamond lattice & golden arena spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(250,204,21,0.34) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          backgroundPosition: '0 0, 12px 12px',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-10 h-80 opacity-50"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(251,191,36,0.22) 0%, rgba(56,189,248,0.08) 48%, transparent 74%)',
        }}
      />

      {/* Centered mobile-proportioned luxury arena (strictly fits screen width & height, zero overflow) */}
      <div className="relative z-10 w-full max-w-[420px] mx-auto h-full flex flex-col justify-between px-2 pt-1.5 pb-1.5 overflow-hidden">
        {/* LUXURY TOP BAR (fits 340px+ phones with zero right-edge clipping) */}
        <header className="flex items-center justify-between gap-1.5 shrink-0 h-8 w-full min-w-0">
          {/* Digital 24K Gold Coin Counter */}
          <button
            type="button"
            onClick={handleNeedCoinsClick}
            className="flex items-center gap-1 h-7 pl-1 pr-0.5 rounded-full bg-gradient-to-b from-slate-950 to-black border border-amber-400/85 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_2px_8px_rgba(251,191,36,0.2)] active:scale-95 transition-transform min-w-0 shrink"
          >
            <span className="w-5 h-5 shrink-0 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border border-yellow-100 flex items-center justify-center text-[10px] font-black text-amber-950 shadow">
              $
            </span>
            <span className="font-mono text-[11px] font-extrabold tabular-nums text-yellow-300 px-0.5 truncate max-w-[78px] sm:max-w-[104px]">
              {availableDisplayCoins.toLocaleString()}
            </span>
            <span className="w-5 h-5 shrink-0 rounded-full bg-gradient-to-b from-yellow-200 to-amber-500 flex items-center justify-center text-amber-950 shadow">
              <Plus className="w-3 h-3 stroke-[3]" />
            </span>
          </button>

          {/* Shared Server Round Number Pill */}
          <div className="flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-full bg-black/65 border border-amber-400/60 shadow-inner">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-[10px] font-black text-yellow-200 whitespace-nowrap">
              R#{roundNumber}
            </span>
          </div>

          {/* Right Gold-Rimmed Utility Controls (always 100% visible inside screen) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              aria-label="Game Rules"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
            >
              <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-label="Toggle Sound"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
            >
              {soundOn ? (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              aria-label="Recent History"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
            >
              <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Greedy Baby"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </header>

        {/* REAL-TIME LIVE TABLE BETS STRIP (shows everyone's bets immediately as they happen) */}
        <div className="shrink-0 mt-0.5 flex items-center justify-between gap-1.5 px-2 py-1 rounded-full bg-black/55 border border-sky-400/35 text-[10px] min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {latestLiveBet && latestFoodObj ? (
              <>
                <span className="px-1.5 py-[1px] rounded-full bg-sky-500/30 border border-sky-300/40 text-sky-200 font-black uppercase text-[8px] shrink-0">
                  Live
                </span>
                <span className="font-bold text-yellow-200 truncate max-w-[96px]">
                  {latestLiveBet.nickname}
                </span>
                <span className="text-sky-200 shrink-0">→</span>
                <FoodIcon id={latestFoodObj.id} className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono font-black text-amber-300 shrink-0">
                  {formatShort(latestLiveBet.amount)}
                </span>
              </>
            ) : (
              <span className="text-sky-200/90 font-semibold truncate">
                Round #{roundNumber} · Live Server Sync · Tap food to bet
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowLiveBets(true)}
            className="flex items-center gap-1 px-2 py-[2px] rounded-full bg-sky-600/45 border border-sky-300/50 text-sky-100 font-bold text-[9.5px] shrink-0 active:scale-95"
          >
            <Users className="w-3 h-3" />
            <span>Bets ({liveBets.length})</span>
          </button>
        </div>

        {/* CENTER LUXURY WHEEL ARENA (container-sized true square: never clips width OR height) */}
        <div
          className="relative flex-1 min-h-0 w-full flex items-center justify-center my-0.5 overflow-hidden"
          style={{ containerType: 'size' }}
        >
          <div
            className="relative flex items-center justify-center"
            style={{
              width: 'min(95cqw, 95cqh, 330px)',
              height: 'min(95cqw, 95cqh, 330px)',
            }}
          >
            {/* Radial 24K Gold Spokes + Outer Luxury Orbit Ring */}
            <svg viewBox="0 0 300 300" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <defs>
                <linearGradient id="gb-spoke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="45%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              {/* Soft inner halo */}
              <circle cx="150" cy="150" r="110" fill="none" stroke="#facc15" strokeWidth="2.2" opacity="0.32" />
              <circle cx="150" cy="150" r="100" fill="none" stroke="#38bdf8" strokeWidth="1" opacity="0.25" strokeDasharray="4 6" />
              {GREEDY_FOODS.map((food) => {
                const rad = ((food.angleDeg - 90) * Math.PI) / 180;
                const x2 = 150 + Math.cos(rad) * 108;
                const y2 = 150 + Math.sin(rad) * 108;
                const isWinnerSpoke = phase === 'result' && winnerFood?.id === food.id;
                return (
                  <line
                    key={food.id}
                    x1="150"
                    y1="150"
                    x2={x2}
                    y2={y2}
                    stroke={isWinnerSpoke ? '#fef08a' : 'url(#gb-spoke)'}
                    strokeWidth={isWinnerSpoke ? '12' : '9'}
                    strokeLinecap="round"
                    opacity={phase === 'result' && !isWinnerSpoke ? 0.25 : 0.92}
                  />
                );
              })}
            </svg>

            {/* 8 Luxury Food Tiles Around Bear (Exact non-overlapping ring inside square) */}
            {GREEDY_FOODS.map((food, idx) => {
              const rad = ((food.angleDeg - 90) * Math.PI) / 180;
              const radiusPct = 36.5;
              const leftPct = 50 + Math.cos(rad) * radiusPct;
              const topPct = 50 + Math.sin(rad) * radiusPct;
              const isHighlighted = activeHighlightIdx === idx;
              const isWinner = phase === 'result' && winnerFood?.id === food.id;
              const isDimmed = phase === 'result' && !isWinner;
              const myStake = betsMap[food.id] || 0;
              const allTableStake = tableTotals[food.id] || 0;

              return (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => placeFoodBet(food.id)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[19.5%] max-w-[66px] flex flex-col items-center group active:scale-95 ${
                    phase === 'spinning' ? 'transition-transform duration-75' : 'transition-all duration-200'
                  } ${
                    isWinner
                      ? 'z-30 scale-110'
                      : isDimmed
                        ? 'z-10 opacity-45 scale-95'
                        : isHighlighted
                          ? 'z-20 scale-106'
                          : 'z-10'
                  }`}
                >
                  {/* 24K Brushed Gold Bezel Food Tile */}
                  <div
                    className={`relative w-full aspect-square rounded-2xl p-[2.5px] shadow-[0_5px_12px_rgba(0,0,0,0.55)] transition-all ${
                      isWinner
                        ? 'bg-gradient-to-b from-white via-yellow-200 to-amber-400 ring-3 ring-yellow-200 shadow-[0_0_26px_5px_rgba(253,224,71,0.98)]'
                        : isHighlighted
                          ? 'bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-600 ring-2 ring-yellow-200 shadow-[0_0_16px_rgba(253,224,71,0.92)]'
                          : 'bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700'
                    }`}
                  >
                    <div
                      className={`w-full h-full rounded-[13px] flex items-center justify-center overflow-hidden shadow-inner pb-1 ${
                        isWinner
                          ? 'bg-gradient-to-b from-white via-yellow-100 to-amber-200'
                          : 'bg-gradient-to-b from-[#fffaf0] via-[#fde8bc] to-[#f4c675]'
                      }`}
                    >
                      <FoodIcon id={food.id} className="w-[78%] h-[78%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.28)]" />
                    </div>

                    {/* Winner Beacon Badge */}
                    {isWinner && (
                      <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 rounded-full bg-yellow-300 border border-amber-900 text-[8px] font-black uppercase text-amber-950 shadow-md whitespace-nowrap">
                        WIN
                      </span>
                    )}

                    {/* All Users Table Total Badge (top-left, sky-blue) */}
                    {allTableStake > 0 && !isWinner && (
                      <span
                        title="Total bets by all players"
                        className="absolute -top-1.5 -left-1.5 px-1 min-w-[18px] h-[15px] rounded-full bg-sky-600 border border-sky-200 font-mono text-[8px] font-black text-white flex items-center justify-center shadow"
                      >
                        {formatShort(allTableStake)}
                      </span>
                    )}

                    {/* My Personal Stake Badge (top-right, rose) */}
                    {myStake > 0 && (
                      <span
                        title="Your bet"
                        className="absolute -top-1.5 -right-1.5 px-1 min-w-[18px] h-[15px] rounded-full bg-rose-600 border border-yellow-200 font-mono text-[8px] font-black text-white flex items-center justify-center shadow"
                      >
                        {formatShort(myStake)}
                      </span>
                    )}

                    {/* High-Contrast Digital Obsidian + Gold Multiplier Badge */}
                    <span
                      className={`absolute -bottom-2 left-1/2 -translate-x-1/2 z-20 px-1.5 py-[1.5px] rounded-md font-mono text-[10.5px] sm:text-[11.5px] font-black tracking-wide leading-none tabular-nums border whitespace-nowrap shadow-[0_2px_5px_rgba(0,0,0,0.9)] ${
                        isWinner
                          ? 'bg-gradient-to-b from-yellow-200 to-amber-400 border-white text-amber-950'
                          : food.multiplier >= 15
                            ? 'bg-gradient-to-b from-slate-900 to-black border-amber-300 text-yellow-300 drop-shadow-[0_0_4px_rgba(253,224,71,0.5)]'
                            : 'bg-gradient-to-b from-[#071530] to-[#020817] border-amber-400/90 text-yellow-200'
                      }`}
                    >
                      {food.multiplier}x
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Center Bear + Luxury 24K Gold & OLED Bet Time Dial */}
            <div className="relative z-20 flex flex-col items-center pointer-events-none mt-1">
              <WhiteBearMascot excited={phase === 'result' && lastPayout > 0} />
              <div
                className="-mt-2.5 w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-full p-[3.5px] shadow-[0_8px_22px_rgba(0,0,0,0.65),0_0_16px_rgba(250,204,21,0.35)]"
                style={{
                  background:
                    'linear-gradient(155deg, #fef9c3 0%, #facc15 30%, #92400e 60%, #fef08a 100%)',
                }}
              >
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#0a1d47] via-[#040d24] to-[#020614] border border-amber-300/80 flex flex-col items-center justify-center text-center shadow-[inset_0_3px_10px_rgba(0,0,0,0.95)]">
                  {phase === 'betting' ? (
                    <>
                      <span className="text-[8px] font-extrabold tracking-widest uppercase text-amber-300 leading-tight">
                        Bet Time
                      </span>
                      <span
                        className={`font-mono text-[21px] sm:text-[23px] font-black leading-none tabular-nums mt-0.5 drop-shadow-[0_0_8px_rgba(253,224,71,0.45)] ${
                          secondsLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-yellow-300'
                        }`}
                      >
                        {secondsLeft}s
                      </span>
                    </>
                  ) : phase === 'spinning' ? (
                    <>
                      <span className="text-[8px] font-extrabold tracking-widest uppercase text-emerald-300 leading-tight">
                        Spin
                      </span>
                      <span className="font-mono text-[21px] sm:text-[23px] font-black text-white leading-none tabular-nums mt-0.5 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]">
                        {spinSecondsLeft}s
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[9px] font-extrabold text-amber-300 leading-tight">
                        {winnerFood?.name}
                      </span>
                      <span className="font-mono text-[19px] font-black text-yellow-200 leading-none mt-0.5">
                        {winnerFood?.multiplier}x
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CLEAN NON-OVERLAPPING QUICK-BET & DIGITAL OLED TODAY'S WIN ROW */}
        <div className="shrink-0 flex items-center justify-between gap-1.5 py-1 w-full">
          <button
            type="button"
            onClick={() => placeGroupBet('fruit')}
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-b from-slate-900 to-black border border-amber-400/85 shadow-md active:scale-95 transition-transform shrink-0"
          >
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-sky-300 to-blue-700 border border-amber-300 flex items-center justify-center shrink-0">
              <FoodIcon id="apple" className="w-3.5 h-3.5" />
            </span>
            <span className="text-[9.5px] font-extrabold text-yellow-200 whitespace-nowrap">
              Fruit 5x
            </span>
          </button>

          <div className="flex items-center justify-center gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#07132c] to-black border border-amber-400/75 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]">
              <span className="text-[9px] font-bold tracking-wider text-amber-300/90 uppercase whitespace-nowrap">
                WIN
              </span>
              <span className="font-mono text-xs font-black tabular-nums text-yellow-300 drop-shadow-[0_0_6px_rgba(253,224,71,0.4)] truncate max-w-[72px]">
                {todayWin.toLocaleString()}
              </span>
            </div>
            {totalStaked > 0 && phase === 'betting' && (
              <span className="px-2 py-1 rounded-xl bg-rose-600/95 border border-yellow-300/80 font-mono text-[9.5px] font-black text-white shadow whitespace-nowrap">
                My {formatShort(totalStaked)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => placeGroupBet('savory')}
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-b from-slate-900 to-black border border-amber-400/85 shadow-md active:scale-95 transition-transform shrink-0"
          >
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-300 to-red-700 border border-amber-300 flex items-center justify-center shrink-0">
              <FoodIcon id="pizza" className="w-3.5 h-3.5" />
            </span>
            <span className="text-[9.5px] font-extrabold text-yellow-200 whitespace-nowrap">
              Food 10-45x
            </span>
          </button>
        </div>

        {/* LOWER LUXURY SAPPHIRE-OBSIDIAN & GOLD WAGER DECK */}
        <section className="shrink-0 rounded-2xl bg-gradient-to-b from-[#0b276b] to-[#041133] border border-amber-400/70 px-2 pt-1 pb-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(253,224,71,0.3)]">
          <div className="text-center text-[9.5px] font-bold text-amber-200/90 mb-1 tracking-wide">
            Select chip amount -&gt; Tap food to bet
          </div>

          {/* 5 Gold-Trimmed Poker-Chip Buttons on ONE Crisp Row */}
          <div className="grid grid-cols-5 gap-1.5 items-center">
            {WAGER_CHIPS.map((chip) => {
              const active = selectedChip === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setSelectedChip(chip.value);
                    playTone(500, 0.05, 'triangle', 0.04);
                  }}
                  className={`relative mx-auto w-full max-w-[58px] aspect-square rounded-full flex items-center justify-center transition-transform active:scale-95 ${
                    active
                      ? '-translate-y-1 ring-2 ring-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.95)]'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                  style={{
                    background: `radial-gradient(circle at 35% 30%, ${chip.outer}, ${chip.inner})`,
                    border: '3px dashed rgba(254,240,138,0.9)',
                  }}
                >
                  <div className="w-[74%] h-[74%] rounded-full border border-white/70 flex items-center justify-center shadow-inner">
                    <span className="font-mono text-[11px] font-black text-white drop-shadow leading-none tabular-nums">
                      {chip.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* LUXURY TREASURE CHEST VAULT STRIP (1M - 500M) */}
        <div className="shrink-0 mt-1 rounded-xl bg-gradient-to-b from-black/75 to-black/90 border border-amber-400/55 px-1.5 py-1 grid grid-cols-5 gap-1 shadow-inner">
          {CHEST_TIERS.map((tier) => (
            <div key={tier.label} className="flex flex-col items-center">
              <TreasureChest color={tier.color} rim={tier.rim} glow={tier.glow} />
              <span className="font-mono text-[10px] font-extrabold text-yellow-200 leading-tight mt-0.5 tabular-nums">
                {tier.label}
              </span>
            </div>
          ))}
        </div>

        {/* BOTTOM RESULT HISTORY STRIP */}
        <div className="shrink-0 mt-1 rounded-xl bg-gradient-to-b from-[#07163b] to-[#030b21] border border-amber-400/55 px-2 py-1.5 flex items-center gap-1.5 overflow-hidden shadow-inner">
          {recentResults.slice(0, 9).map((fid, i) => (
            <div
              key={`${fid}-${i}`}
              className={`relative flex-1 min-w-0 h-8 rounded-lg flex items-center justify-center ${
                i === 0
                  ? 'bg-gradient-to-b from-amber-200 to-amber-400 ring-1 ring-yellow-200 shadow'
                  : 'bg-[#0e2968]/85 border border-sky-400/20'
              }`}
            >
              {i === 0 && (
                <span className="absolute -top-1 -left-0.5 px-1 rounded bg-rose-600 text-white text-[7px] font-black uppercase leading-tight shadow">
                  New
                </span>
              )}
              <FoodIcon id={fid} className="w-6 h-6" />
            </div>
          ))}
        </div>
      </div>

      {/* Always-visible Result Announcement Banner on Every Round */}
      {phase === 'result' && winnerFood && (
        <div className="pointer-events-none absolute inset-x-0 top-12 z-40 flex justify-center px-3">
          <div
            className={`px-4 py-2 rounded-2xl border-2 text-center shadow-[0_8px_28px_rgba(0,0,0,0.55)] flex items-center gap-2.5 ${
              lastPayout > 0
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 border-white text-amber-950 shadow-[0_0_28px_rgba(253,224,71,0.9)] animate-bounce'
                : 'bg-gradient-to-r from-[#0f3494] via-[#1d4ed8] to-[#0f3494] border-yellow-300 text-white'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow">
              <FoodIcon id={winnerFood.id} className="w-7 h-7" />
            </div>
            <div className="text-left">
              <div className="text-sm font-black leading-tight tracking-tight">
                Round #{roundNumber} · {getWinnerCalloutText(winnerFood)}
              </div>
              {lastPayout > 0 ? (
                <div className="text-xs font-black tabular-nums leading-tight text-emerald-900">
                  +{lastPayout.toLocaleString()} Coins jeet gaye!
                </div>
              ) : lastRoundBetSum > 0 ? (
                <div className="text-[10px] font-bold text-sky-200 leading-tight">
                  Is round me nahi laga · Naya round shuru ho raha hai
                </div>
              ) : (
                <div className="text-[10px] font-bold text-yellow-200 leading-tight">
                  ×{winnerFood.multiplier} · Naya round {roundDuration}s se shuru
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner Paused Overlay */}
      {!greedyBabyConfig.enabled && (
        <div className="absolute inset-0 z-50 bg-[#071849]/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="text-5xl">🐻</div>
          <h3 className="font-display text-xl font-extrabold text-yellow-300">
            Greedy Baby Paused
          </h3>
          <p className="text-xs text-sky-100 max-w-xs">
            This game is temporarily paused by the app Owner. Please check back soon.
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-[42px] px-6 rounded-xl bg-yellow-400 text-amber-950 font-extrabold text-xs"
            >
              Go Back
            </button>
          )}
        </div>
      )}

      {/* Live Round Bets Drawer/Modal (shows everyone who placed coins in this round) */}
      {showLiveBets && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowLiveBets(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#0e2e7c] border-2 border-sky-300/60 p-4 text-white space-y-3 max-h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h4 className="font-display font-extrabold text-sm text-yellow-300">
                  Round #{roundNumber} Live Bets
                </h4>
                <p className="text-[11px] text-sky-200">
                  All players see the exact same server round & bets in real time
                </p>
              </div>
              <button type="button" onClick={() => setShowLiveBets(false)} className="text-sky-200 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 shrink-0">
              {GREEDY_FOODS.map((f) => {
                const tot = tableTotals[f.id] || 0;
                return (
                  <div
                    key={f.id}
                    className="rounded-lg bg-[#092058] border border-sky-400/30 p-1.5 flex flex-col items-center"
                  >
                    <FoodIcon id={f.id} className="w-5 h-5" />
                    <span className="font-mono text-[9.5px] font-black text-yellow-200 mt-0.5">
                      {tot > 0 ? formatShort(tot) : '0'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {liveBets.length === 0 ? (
                <div className="text-center py-6 text-xs text-sky-200">
                  No bets placed in Round #{roundNumber} yet. Be the first!
                </div>
              ) : (
                liveBets.map((bet) => {
                  const foodObj = GREEDY_FOODS.find((f) => f.id === bet.foodId);
                  return (
                    <div
                      key={bet.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#092058] border border-sky-400/25"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {bet.avatarUrl ? (
                          <img
                            src={bet.avatarUrl}
                            alt={bet.nickname}
                            className="w-7 h-7 rounded-full object-cover border border-amber-300/60 shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-amber-400/25 border border-amber-300/60 flex items-center justify-center text-[11px] font-black text-yellow-200 shrink-0">
                            {(bet.nickname || 'P').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{bet.nickname}</div>
                          <div className="text-[10px] text-sky-300 font-mono">ID: {bet.mehfilId}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {foodObj && <FoodIcon id={foodObj.id} className="w-5 h-5" />}
                        <span className="font-mono text-xs font-black text-yellow-300">
                          {formatShort(bet.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowRules(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-[#0e2e7c] border-2 border-sky-300/60 p-4 text-white space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display font-extrabold text-sm text-yellow-300">Greedy Baby Rules</h4>
              <button type="button" onClick={() => setShowRules(false)} className="text-sky-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs text-sky-100 space-y-1.5 list-disc pl-4">
              <li>Select a wager chip (100, 1K, 10K, 50K, 100K).</li>
              <li>Every round runs on the shared server clock — all players see the exact same timer &amp; winner.</li>
              <li>Tap any food card during Bet Time; your bets &amp; everyone&apos;s live bets update immediately.</li>
              <li>Fruits (Apple, Lemon, Strawberry, Mango) pay ×5.</li>
              <li>Fish ×10, Burger ×15, Pizza ×25, Chicken ×45.</li>
              <li>Use Fruit or Food quick buttons to bet 4 items at once.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Recent Results Modal */}
      {showHistory && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowHistory(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-[#0e2e7c] border-2 border-sky-300/60 p-4 text-white space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display font-extrabold text-sm text-yellow-300">Recent Results</h4>
              <button type="button" onClick={() => setShowHistory(false)} className="text-sky-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {recentResults.map((fid, i) => {
                const f = GREEDY_FOODS.find((x) => x.id === fid)!;
                return (
                  <div
                    key={`${fid}-h-${i}`}
                    className="rounded-xl bg-[#0c235c] border border-amber-400/45 p-1.5 flex flex-col items-center"
                  >
                    <FoodIcon id={fid} className="w-7 h-7" />
                    <span className="font-mono text-[10px] font-black text-yellow-300">{f.multiplier}x</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

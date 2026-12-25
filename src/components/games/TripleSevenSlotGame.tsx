import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Plus, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export type SlotSymbolId =
  | 'seven'
  | 'bell'
  | 'diamond'
  | 'watermelon'
  | 'grapes'
  | 'mango'
  | 'cherry';

interface WinningLineInfo {
  lineIndex: number;
  symbol: string;
  kind: 'triple' | 'any-cherry';
  payout: number;
  cells: [number, number][];
}

interface TripleSevenSlotGameProps {
  onClose?: () => void;
  onRoundComplete?: (gameLabel: string, summary: string) => void;
  onNeedCoins?: () => void;
}

const SYMBOLS: SlotSymbolId[] = [
  'seven',
  'bell',
  'diamond',
  'watermelon',
  'grapes',
  'mango',
  'cherry',
];

const BET_STEPS = [
  100, 200, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000,
];

const CHEST_TIERS = [
  { label: '1M', color: '#38bdf8', rim: '#0369a1', glow: 'rgba(56,189,248,0.45)' },
  { label: '10M', color: '#818cf8', rim: '#4338ca', glow: 'rgba(129,140,248,0.45)' },
  { label: '50M', color: '#a78bfa', rim: '#6d28d9', glow: 'rgba(167,139,250,0.45)' },
  { label: '100M', color: '#e879f9', rim: '#a21caf', glow: 'rgba(232,121,249,0.45)' },
  { label: '500M', color: '#fbbf24', rim: '#b45309', glow: 'rgba(251,191,36,0.6)' },
];

const LINE_COLORS = ['#fbbf24', '#ef4444', '#10b981', '#38bdf8', '#f472b6'];

const PAYTABLE_ROWS: Array<{
  symbol: SlotSymbolId;
  label: string;
  baseWin: number;
  triple?: boolean;
}> = [
  { symbol: 'seven', label: '7 7 7', baseWin: 20000, triple: true },
  { symbol: 'bell', label: 'Bell ×3', baseWin: 6000, triple: true },
  { symbol: 'diamond', label: 'Diamond ×3', baseWin: 2000, triple: true },
  { symbol: 'watermelon', label: 'Watermelon ×3', baseWin: 1000, triple: true },
  { symbol: 'grapes', label: 'Grapes ×3', baseWin: 600, triple: true },
  { symbol: 'mango', label: 'Mango ×3', baseWin: 300, triple: true },
  { symbol: 'cherry', label: 'Cherry ×3', baseWin: 100, triple: true },
  { symbol: 'cherry', label: 'Any Cherry', baseWin: 50, triple: false },
];

const formatShort = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return n.toLocaleString();
};

const randomSymbol = (): SlotSymbolId => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

const INITIAL_GRID: SlotSymbolId[][] = [
  ['seven', 'bell', 'cherry'],
  ['diamond', 'seven', 'watermelon'],
  ['mango', 'grapes', 'seven'],
];

// High-craft digital 3D luxury metallic & luminous slot icons
const SlotSymbolArt: React.FC<{ id: SlotSymbolId; className?: string }> = ({
  id,
  className = 'w-14 h-14',
}) => {
  switch (id) {
    case 'seven':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Red 7">
          <defs>
            <linearGradient id="ts-7-ruby" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="38%" stopColor="#ef4444" />
              <stop offset="72%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>
            <linearGradient id="ts-7-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="40%" stopColor="#facc15" />
              <stop offset="75%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
            <linearGradient id="ts-7-shine" x1="0%" y1="0%" x2="100%" y2="80%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Outer faceted gold plate */}
          <path
            d="M11 10h42l-3 12H33l-11 33H12l14-31H11V10z"
            fill="url(#ts-7-gold)"
            stroke="#78350f"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Inner ruby bevel */}
          <path
            d="M14 13h35l-2 7H30l-10 31h-5l13-30H14v-8z"
            fill="url(#ts-7-ruby)"
            stroke="#fef08a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Digital specular bevel */}
          <path d="M15 14h32l-1 4H15v-4z" fill="url(#ts-7-shine)" />
          <polygon points="48,9 50,14 55,15 50,16 48,21 46,16 41,15 46,14" fill="#fef9c3" />
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Golden Bell">
          <defs>
            <linearGradient id="ts-bell-gold" x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="28%" stopColor="#fde047" />
              <stop offset="65%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id="ts-bell-rim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="50%" stopColor="#fef9c3" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Crown ring */}
          <circle cx="32" cy="10.5" r="4.8" fill="url(#ts-bell-gold)" stroke="#78350f" strokeWidth="1.8" />
          <circle cx="32" cy="10.5" r="1.8" fill="#451a03" />
          {/* Clapper jewel */}
          <circle cx="32" cy="52" r="5.5" fill="url(#ts-bell-gold)" stroke="#78350f" strokeWidth="1.8" />
          <circle cx="30.5" cy="50.5" r="1.6" fill="#fef9c3" />
          {/* Main luxury bell body */}
          <path
            d="M32 13c-11.5 0-17.5 8.5-17.5 20.5 0 6.5-3.5 10.5-6.5 13h48c-3-2.5-6.5-6.5-6.5-13C49.5 21.5 43.5 13 32 13z"
            fill="url(#ts-bell-gold)"
            stroke="#78350f"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Digital chrome specular ribbon */}
          <path
            d="M23 19c-3 4-4.2 10-4.4 17 0 2.5 2.5 3.5 3.6 0.8 1-6.5 2-12 4.2-15.6 1.2-2-2.2-3.5-3.4-2.2z"
            fill="#ffffff"
            fillOpacity="0.62"
          />
          {/* Metallic base collar */}
          <rect x="7" y="44" width="50" height="4.5" rx="2.25" fill="url(#ts-bell-rim)" stroke="#78350f" strokeWidth="1.3" />
          <polygon points="44,17 45.2,20 48,21 45.2,22 44,25 42.8,22 40,21 42.8,20" fill="#ffffff" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Blue Diamond">
          <defs>
            <linearGradient id="ts-dia-core" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f0f9ff" />
              <stop offset="30%" stopColor="#38bdf8" />
              <stop offset="70%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="ts-dia-top" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="50%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>
          <polygon
            points="16,12 48,12 58,25 32,56 6,25"
            fill="url(#ts-dia-core)"
            stroke="#0c4a6e"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="16,12 32,12 24,25 6,25" fill="url(#ts-dia-top)" opacity="0.88" />
          <polygon points="32,12 48,12 40,25 24,25" fill="#7dd3fc" opacity="0.92" />
          <polygon points="48,12 58,25 40,25" fill="#0ea5e9" opacity="0.85" />
          <polygon points="24,25 40,25 32,56" fill="#38bdf8" opacity="0.72" />
          <polygon points="6,25 24,25 32,56" fill="#0369a1" opacity="0.65" />
          <line x1="6" y1="25" x2="58" y2="25" stroke="#f0f9ff" strokeWidth="1.6" />
          <line x1="24" y1="25" x2="32" y2="12" stroke="#f0f9ff" strokeWidth="1.1" opacity="0.75" />
          <line x1="40" y1="25" x2="32" y2="12" stroke="#f0f9ff" strokeWidth="1.1" opacity="0.75" />
          <polygon points="21,15 22.3,18 25,19 22.3,20 21,23 19.7,20 17,19 19.7,18" fill="#ffffff" />
        </svg>
      );
    case 'watermelon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Watermelon">
          <defs>
            <linearGradient id="ts-wm-flesh" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff4d6d" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
            <linearGradient id="ts-wm-rind" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
          </defs>
          <path
            d="M7 24c2 21 14 33 25 33s23-12 25-33H7z"
            fill="url(#ts-wm-rind)"
            stroke="#052e16"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M11 24c2 17 12 27 21 27s19-10 21-27H11z" fill="#ecfdf5" />
          <path d="M14 24c2 14 10.5 23 18 23s16-9 18-23H14z" fill="url(#ts-wm-flesh)" />
          <path d="M18 26h28c-1 4-5 6-14 6s-13-2-14-6z" fill="#ffffff" opacity="0.22" />
          <g fill="#0f172a">
            <ellipse cx="23" cy="31" rx="1.6" ry="2.6" transform="rotate(-14 23 31)" />
            <ellipse cx="32" cy="33" rx="1.6" ry="2.6" />
            <ellipse cx="41" cy="31" rx="1.6" ry="2.6" transform="rotate(14 41 31)" />
            <ellipse cx="27.5" cy="40" rx="1.5" ry="2.3" />
            <ellipse cx="36.5" cy="40" rx="1.5" ry="2.3" />
          </g>
        </svg>
      );
    case 'grapes':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Purple Grapes">
          <defs>
            <radialGradient id="ts-gr-orb" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#f5d0fe" />
              <stop offset="38%" stopColor="#c026d3" />
              <stop offset="78%" stopColor="#7e22ce" />
              <stop offset="100%" stopColor="#3b0764" />
            </radialGradient>
          </defs>
          <path d="M32 16c-1-6 1-9 6-10" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path
            d="M34 15c6-7 16-6 16 2-4 4-12 4-16-2z"
            fill="#4ade80"
            stroke="#15803d"
            strokeWidth="1.6"
          />
          {[
            [22, 24],
            [32, 24],
            [42, 24],
            [24.5, 34],
            [34.5, 34],
            [41.5, 35],
            [27.5, 43.5],
            [36.5, 44],
            [32, 52],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="7.2" fill="url(#ts-gr-orb)" stroke="#2e1065" strokeWidth="1.3" />
              <ellipse cx={cx - 2.2} cy={cy - 2.4} rx="2.3" ry="1.4" transform={`rotate(-25 ${cx - 2.2} ${cy - 2.4})`} fill="#ffffff" opacity="0.6" />
            </g>
          ))}
        </svg>
      );
    case 'mango':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Mango">
          <defs>
            <linearGradient id="ts-mg-body" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="35%" stopColor="#fbbf24" />
              <stop offset="72%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <path d="M35 16c6-7 17-6 18 2-4 5-14 5-18-2z" fill="#4ade80" stroke="#15803d" strokeWidth="1.6" />
          <path
            d="M36 14c13 0 21 12 18 26-3 13-17 21-31 18-11-3-16-14-10-23 5-8 14-7 16-14 1-4 3-7 7-7z"
            fill="url(#ts-mg-body)"
            stroke="#9a3412"
            strokeWidth="1.9"
          />
          <ellipse cx="26.5" cy="31" rx="5.5" ry="10.5" transform="rotate(26 26.5 31)" fill="#ffffff" fillOpacity="0.48" />
          <circle cx="38" cy="24" r="2.2" fill="#fef9c3" opacity="0.8" />
        </svg>
      );
    case 'cherry':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Red Cherry">
          <defs>
            <radialGradient id="ts-ch-orb" cx="32%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="35%" stopColor="#ef4444" />
              <stop offset="75%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#450a0a" />
            </radialGradient>
          </defs>
          <path d="M21 34C22 18 32 10 39 9" stroke="#16a34a" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M43 36C44 21 39 12 39 9" stroke="#16a34a" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M39 10c7-5 15-3 15 4-4 3-11 2-15-4z" fill="#4ade80" stroke="#15803d" strokeWidth="1.5" />
          <circle cx="22" cy="43" r="12" fill="url(#ts-ch-orb)" stroke="#7f1d1d" strokeWidth="1.8" />
          <ellipse cx="17.5" cy="38.5" rx="3.8" ry="2.2" transform="rotate(-30 17.5 38.5)" fill="#ffffff" opacity="0.6" />
          <circle cx="42" cy="45" r="12" fill="url(#ts-ch-orb)" stroke="#7f1d1d" strokeWidth="1.8" />
          <ellipse cx="37.5" cy="40.5" rx="3.8" ry="2.2" transform="rotate(-30 37.5 40.5)" fill="#ffffff" opacity="0.6" />
        </svg>
      );
  }
};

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

export const TripleSevenSlotGame: React.FC<TripleSevenSlotGameProps> = ({
  onClose,
  onRoundComplete,
  onNeedCoins,
}) => {
  const { user, tripleSevenConfig, playServerGame, openSubPage, showToast } = useApp();

  const availableBets = useMemo(() => {
    const filtered = BET_STEPS.filter(
      (b) => b >= tripleSevenConfig.minBet && b <= tripleSevenConfig.maxBet
    );
    return filtered.length > 0 ? filtered : [tripleSevenConfig.minBet];
  }, [tripleSevenConfig.minBet, tripleSevenConfig.maxBet]);

  const [bet, setBet] = useState<number>(availableBets[0] || 100);
  const [grid, setGrid] = useState<SlotSymbolId[][]>(INITIAL_GRID);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [winningLines, setWinningLines] = useState<WinningLineInfo[]>([]);
  const [todayWin, setTodayWin] = useState<number>(0);
  const [lastWin, setLastWin] = useState<number>(0);
  const [displayWinCount, setDisplayWinCount] = useState<number>(0);
  const [winBannerTier, setWinBannerTier] = useState<'none' | 'big' | 'mega'>('none');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [pendingDeduction, setPendingDeduction] = useState<number>(0);

  const mountedRef = useRef(true);
  const spinningRef = useRef(false);
  const autoSpinRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const reelIntervalsRef = useRef<(number | null)[]>([null, null, null]);
  const stopTimersRef = useRef<number[]>([]);
  const countUpRafRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);

  const fallingCoins = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        leftPct: (i * 3.7 + (i % 5) * 4.2) % 96,
        delayMs: (i % 7) * 90,
        size: 16 + (i % 4) * 5,
      })),
    []
  );

  // Sync bet if owner narrows minBet/maxBet
  useEffect(() => {
    setBet((prev) => {
      if (prev < tripleSevenConfig.minBet) return availableBets[0];
      if (prev > tripleSevenConfig.maxBet) return availableBets[availableBets.length - 1];
      return prev;
    });
  }, [tripleSevenConfig.minBet, tripleSevenConfig.maxBet, availableBets]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  const clearAllTimers = useCallback(() => {
    reelIntervalsRef.current.forEach((id, i) => {
      if (id) window.clearInterval(id);
      reelIntervalsRef.current[i] = null;
    });
    stopTimersRef.current.forEach((id) => window.clearTimeout(id));
    stopTimersRef.current = [];
    if (countUpRafRef.current) {
      cancelAnimationFrame(countUpRafRef.current);
      countUpRafRef.current = null;
    }
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      autoSpinRef.current = false;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const playTone = useCallback(
    (freq: number, dur = 0.06, type: OscillatorType = 'triangle', gainVal = 0.05) => {
      if (!soundOn) return;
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
    [soundOn]
  );

  // Set of winning cell keys "col-row"
  const winningCellKeys = useMemo(() => {
    const s = new Set<string>();
    for (const line of winningLines) {
      for (const [c, r] of line.cells) {
        s.add(`${c}-${r}`);
      }
    }
    return s;
  }, [winningLines]);

  const animateWinCountUp = useCallback((target: number, durationMs = 600) => {
    if (countUpRafRef.current) cancelAnimationFrame(countUpRafRef.current);
    const startTs = performance.now();
    const tick = (now: number) => {
      if (!mountedRef.current) return;
      const p = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayWinCount(Math.round(target * eased));
      if (p < 1) {
        countUpRafRef.current = requestAnimationFrame(tick);
      }
    };
    countUpRafRef.current = requestAnimationFrame(tick);
  }, []);

  const triggerSpin = useCallback(async () => {
    if (spinningRef.current || !mountedRef.current) return;
    if (!tripleSevenConfig.enabled) {
      setAutoSpin(false);
      autoSpinRef.current = false;
      showToast('Triple Seven Slot is currently paused by Owner.');
      return;
    }
    if (user.coins < bet) {
      setAutoSpin(false);
      autoSpinRef.current = false;
      showToast(`Coins kam hain! Need ${bet.toLocaleString()} Coins! Tap + to recharge.`);
      return;
    }

    spinningRef.current = true;
    setIsSpinning(true);
    setWinningLines([]);
    setLastWin(0);
    setDisplayWinCount(0);
    setWinBannerTier('none');
    setPendingDeduction(bet);
    setReelSpinning([true, true, true]);
    playTone(460, 0.07, 'sawtooth', 0.04);

    // 1. High-speed digital cycling for all 3 reels immediately
    for (let col = 0; col < 3; col++) {
      if (reelIntervalsRef.current[col]) window.clearInterval(reelIntervalsRef.current[col]!);
      reelIntervalsRef.current[col] = window.setInterval(() => {
        setGrid((prev) => {
          const next = prev.map((r) => [...r]) as SlotSymbolId[][];
          next[col] = [randomSymbol(), randomSymbol(), randomSymbol()];
          return next;
        });
      }, 45);
    }

    // 2. Fetch authoritative random outcome from server in parallel
    let finalGrid: SlotSymbolId[][] = [
      [randomSymbol(), randomSymbol(), randomSymbol()],
      [randomSymbol(), randomSymbol(), randomSymbol()],
      [randomSymbol(), randomSymbol(), randomSymbol()],
    ];
    let finalLines: WinningLineInfo[] = [];
    let finalPayout = 0;
    let finalTier: 'none' | 'win' | 'big' | 'mega' = 'none';
    let finalLabel = '';

    const serverPromise = playServerGame('triple-seven', bet).catch(() => null);

    // 3. Fast spin floor (~260ms) + crisp left-to-right staggered stops
    const minSpinStart = Date.now();
    const res = await serverPromise;
    if (!mountedRef.current) return;

    if (res?.slotResult?.grid && Array.isArray(res.slotResult.grid)) {
      finalGrid = res.slotResult.grid.map((col) =>
        col.map((sym) => (SYMBOLS.includes(sym as SlotSymbolId) ? (sym as SlotSymbolId) : 'cherry'))
      );
      finalLines = res.slotResult.winningLines || [];
      finalPayout = res.payout || 0;
      finalTier = res.slotResult.winTier || 'none';
      finalLabel = res.label || '';
    }

    setPendingDeduction(0);

    const elapsed = Date.now() - minSpinStart;
    const baseDelay = Math.max(0, 260 - elapsed);

    // Fast crisp reel stops: Left -> Middle -> Right
    const stopDelays = [baseDelay + 70, baseDelay + 250, baseDelay + 430];

    [0, 1, 2].forEach((col) => {
      const tid = window.setTimeout(() => {
        if (!mountedRef.current) return;
        if (reelIntervalsRef.current[col]) {
          window.clearInterval(reelIntervalsRef.current[col]!);
          reelIntervalsRef.current[col] = null;
        }
        setGrid((prev) => {
          const next = prev.map((c) => [...c]) as SlotSymbolId[][];
          next[col] = [...finalGrid[col]];
          return next;
        });
        setReelSpinning((prev) => {
          const next: [boolean, boolean, boolean] = [...prev];
          next[col] = false;
          return next;
        });
        playTone(250 + col * 95, 0.06, 'square', 0.045);

        // Evaluate immediately when rightmost reel stops
        if (col === 2) {
          setWinningLines(finalLines);
          setLastWin(finalPayout);
          if (finalPayout > 0) {
            setTodayWin((w) => w + finalPayout);
            animateWinCountUp(finalPayout, finalTier === 'win' ? 420 : 750);
            if (finalTier === 'big' || finalTier === 'mega') {
              setWinBannerTier(finalTier);
              playTone(523, 0.11, 'triangle', 0.085);
              window.setTimeout(() => playTone(659, 0.11, 'triangle', 0.085), 90);
              window.setTimeout(() => playTone(784, 0.13, 'triangle', 0.085), 180);
              window.setTimeout(() => playTone(1046, 0.24, 'triangle', 0.095), 270);
            } else {
              playTone(640, 0.11, 'triangle', 0.07);
              window.setTimeout(() => playTone(880, 0.16, 'triangle', 0.07), 85);
            }
            onRoundComplete?.(
              'Triple Seven',
              finalLabel || `Won +${finalPayout.toLocaleString()} Coins!`
            );
          }

          const readyDelay =
            finalTier === 'mega' ? 1650 : finalTier === 'big' ? 1350 : finalPayout > 0 ? 420 : 120;
          const finishTid = window.setTimeout(() => {
            if (!mountedRef.current) return;
            setWinBannerTier('none');
            spinningRef.current = false;
            setIsSpinning(false);

            if (autoSpinRef.current) {
              autoTimerRef.current = window.setTimeout(() => {
                if (mountedRef.current && autoSpinRef.current) {
                  void triggerSpin();
                }
              }, 140);
            }
          }, readyDelay);
          stopTimersRef.current.push(finishTid);
        }
      }, stopDelays[col]);
      stopTimersRef.current.push(tid);
    });
  }, [
    tripleSevenConfig.enabled,
    user.isOwner,
    user.coins,
    bet,
    playServerGame,
    playTone,
    showToast,
    animateWinCountUp,
    onRoundComplete,
  ]);

  const changeBet = (dir: -1 | 1) => {
    if (isSpinning) return;
    const idx = availableBets.findIndex((b) => b === bet);
    const safeIdx = idx === -1 ? 0 : idx;
    const nextIdx = Math.max(0, Math.min(availableBets.length - 1, safeIdx + dir));
    setBet(availableBets[nextIdx]);
    playTone(dir > 0 ? 580 : 420, 0.045, 'triangle', 0.04);
  };

  const handleNeedCoins = () => {
    if (onNeedCoins) onNeedCoins();
    else openSubPage('wallet');
  };

  const displayBalance = Math.max(0, user.coins - pendingDeduction);

  // Center of cell (col, row) inside 300x300 SVG overlay for glowing lines
  const cellCenter = (col: number, row: number) => ({
    x: col * 100 + 50,
    y: row * 100 + 50,
  });

  return (
    <div
      className="fixed inset-0 z-[80] h-dvh w-full overflow-hidden select-none flex flex-col justify-between text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, #106c3f 0%, #073f24 44%, #032112 78%, #01120a 100%)',
      }}
    >
      {/* Subtle royal diamond-grid & gold spotlight backdrop */}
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
        className="pointer-events-none absolute inset-x-0 top-12 h-80 opacity-45"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(251,191,36,0.22) 0%, rgba(16,185,129,0.08) 50%, transparent 75%)',
        }}
      />

      {/* Centered mobile-proportioned fixed luxury cabinet (zero scrolling) */}
      <div className="relative z-10 w-full max-w-[440px] mx-auto h-full flex flex-col justify-between px-3 pt-2.5 pb-2.5 overflow-hidden">
        {/* TOP BAR: Profile + Digital Balance Counter (Left) & Audio / Paytable / Close (Right) */}
        <header className="shrink-0 flex items-center justify-between gap-2 h-11">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative w-9 h-9 rounded-full p-[2px] bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 shadow-[0_2px_10px_rgba(251,191,36,0.45)] shrink-0">
              <div className="w-full h-full rounded-full bg-emerald-950 overflow-hidden flex items-center justify-center text-xs font-black text-yellow-200">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.nickname || 'Player'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user.nickname || 'P').slice(0, 1).toUpperCase()
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNeedCoins}
              className="flex items-center gap-1.5 h-8 pl-1.5 pr-1 rounded-full bg-gradient-to-b from-slate-950 to-black border border-amber-400/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_2px_8px_rgba(251,191,36,0.2)] min-w-0 active:scale-95 transition-transform"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 text-[10px] font-black text-amber-950 flex items-center justify-center shrink-0 shadow">
                $
              </span>
              <span className="font-mono text-xs font-extrabold tabular-nums text-yellow-300 tracking-tight truncate max-w-[100px]">
                {displayBalance.toLocaleString()}
              </span>
              <span className="w-5 h-5 rounded-full bg-gradient-to-b from-yellow-200 to-amber-500 text-amber-950 flex items-center justify-center shrink-0 shadow">
                <Plus className="w-3 h-3 stroke-[3]" />
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-label="Toggle Sound"
              className="w-8 h-8 rounded-full bg-gradient-to-b from-emerald-900 to-emerald-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-emerald-300" />}
            </button>
            <button
              type="button"
              onClick={() => setShowPaytable(true)}
              aria-label="Paytable"
              className="w-8 h-8 rounded-full bg-gradient-to-b from-emerald-900 to-emerald-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  autoSpinRef.current = false;
                  onClose();
                }}
                aria-label="Close Triple Seven"
                className="w-8 h-8 rounded-full bg-gradient-to-b from-emerald-900 to-emerald-950 border border-amber-300/70 flex items-center justify-center text-yellow-200 shadow-md active:scale-95 transition-transform"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* LUXURY DIGITAL JACKPOT MARQUEE */}
        <div className="shrink-0 flex items-center justify-center my-0.5">
          <div className="relative flex items-center gap-3 px-6 py-1.5 rounded-2xl bg-gradient-to-b from-[#0f3d23] via-[#072414] to-[#03140b] border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.38),inset_0_1px_0_rgba(254,240,138,0.4)]">
            <span className="font-mono text-[10px] font-black text-amber-300 tracking-widest uppercase">
              5 Lines
            </span>
            <span className="h-3 w-px bg-amber-400/40" aria-hidden="true" />
            <span className="font-display text-lg sm:text-xl font-black gold-3d-text tracking-wider leading-none">
              TRIPLE 777
            </span>
            <span className="h-3 w-px bg-amber-400/40" aria-hidden="true" />
            <span className="font-mono text-[10px] font-black text-emerald-300 tracking-widest uppercase">
              VIP
            </span>
          </div>
        </div>

        {/* MIDDLE: BRUSHED 24K GOLD & ROYAL EMERALD 3×3 REEL DISPLAY */}
        <div className="flex-1 min-h-0 flex items-center justify-center py-1">
          <div
            className="relative w-full h-full max-h-[346px] rounded-[26px] p-[7px] shadow-[0_16px_40px_rgba(0,0,0,0.75),0_0_28px_rgba(250,204,21,0.25)] flex flex-col"
            style={{
              background:
                'linear-gradient(155deg, #fef9c3 0%, #facc15 22%, #92400e 48%, #fbbf24 75%, #fef08a 100%)',
            }}
          >
            {/* Precision Gold Corner Studs */}
            <span className="pointer-events-none absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-950/60" />
            <span className="pointer-events-none absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-950/60" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-950/60" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-950/60" />

            {/* Inner Obsidian-Emerald Housing */}
            <div className="relative flex-1 min-h-0 rounded-[20px] bg-gradient-to-b from-[#062917] via-[#041d10] to-[#062917] p-[5px] flex flex-col overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.9)]">
              {/* Cream-Ivory Luxury 3×3 Reel Drum */}
              <div
                className="relative flex-1 min-h-0 rounded-[15px] overflow-hidden grid grid-cols-3 border-2 border-amber-400/90 shadow-[inset_0_0_22px_rgba(120,53,15,0.25)]"
                style={{
                  background:
                    'linear-gradient(180deg, #dfca96 0%, #fdf6e2 16%, #fffef9 50%, #fdf6e2 84%, #dfca96 100%)',
                }}
              >
                {[0, 1, 2].map((col) => {
                  const colSpinning = reelSpinning[col];
                  return (
                    <div
                      key={col}
                      className={`relative grid grid-rows-3 h-full overflow-hidden ${
                        col < 2 ? 'border-r-2 border-amber-500/65 shadow-[inset_-1px_0_0_rgba(255,255,255,0.65)]' : ''
                      }`}
                    >
                      {[0, 1, 2].map((row) => {
                        const sym = grid[col]?.[row] || 'cherry';
                        const isWinningCell =
                          !isSpinning && winningCellKeys.has(`${col}-${row}`);
                        const hasAnyWin = !isSpinning && winningLines.length > 0;

                        return (
                          <div
                            key={`${col}-${row}`}
                            className={`relative flex items-center justify-center p-1 transition-all duration-100 ${
                              row < 2 ? 'border-b border-amber-400/35' : ''
                            } ${
                              isWinningCell
                                ? 'bg-gradient-to-b from-amber-200/80 via-yellow-100/90 to-amber-200/80 ring-inset ring-2 ring-amber-500 z-10'
                                : hasAnyWin
                                  ? 'opacity-60'
                                  : ''
                            }`}
                          >
                            <div
                              className={`flex items-center justify-center w-full h-full ${
                                colSpinning
                                  ? 'animate-slot-reel-blur'
                                  : isWinningCell
                                    ? 'scale-110 drop-shadow-[0_0_14px_rgba(245,158,11,0.95)]'
                                    : ''
                              }`}
                            >
                              <SlotSymbolArt
                                id={sym}
                                className="w-[82%] h-[82%] max-w-[82px] max-h-[82px] drop-shadow-[0_4px_5px_rgba(0,0,0,0.28)]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {/* Glowing SVG Win Lines Overlay */}
                {!isSpinning && winningLines.length > 0 && (
                  <svg
                    viewBox="0 0 300 300"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full z-20"
                  >
                    {winningLines.map((wl) => {
                      const p0 = cellCenter(wl.cells[0][0], wl.cells[0][1]);
                      const p2 = cellCenter(wl.cells[2][0], wl.cells[2][1]);
                      const color = LINE_COLORS[wl.lineIndex % LINE_COLORS.length];
                      return (
                        <g key={`wl-${wl.lineIndex}`}>
                          <line
                            x1={p0.x}
                            y1={p0.y}
                            x2={p2.x}
                            y2={p2.y}
                            stroke={color}
                            strokeWidth="14"
                            strokeLinecap="round"
                            opacity="0.45"
                          />
                          <line
                            x1={p0.x}
                            y1={p0.y}
                            x2={p2.x}
                            y2={p2.y}
                            stroke="#fef9c3"
                            strokeWidth="5"
                            strokeLinecap="round"
                            className="animate-pulse"
                          />
                        </g>
                      );
                    })}
                  </svg>
                )}

                {/* Glass cylinder drum reflection & bevel shadows */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/25 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/25 to-transparent" />
                <div className="pointer-events-none absolute inset-x-2 top-1 h-3 rounded-full bg-gradient-to-b from-white/35 to-transparent" />
              </div>
            </div>
          </div>
        </div>

        {/* 3 DIGITAL OLED READOUT PANELS: TOTAL BET | TODAY'S WIN | WIN */}
        <div className="shrink-0 grid grid-cols-3 gap-1.5 my-1">
          <div className="rounded-xl bg-gradient-to-b from-[#0a130f] to-black border border-amber-400/80 px-2 py-1.5 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)]">
            <div className="text-[9px] font-bold tracking-widest text-amber-300/90">
              TOTAL BET
            </div>
            <div className="font-mono text-sm font-black tabular-nums text-white leading-tight mt-0.5 truncate drop-shadow-[0_0_6px_rgba(255,255,255,0.25)]">
              {bet.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-gradient-to-b from-[#0a130f] to-black border border-amber-400/80 px-2 py-1.5 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)]">
            <div className="text-[9px] font-bold tracking-widest text-emerald-300">
              TODAY&apos;S WIN
            </div>
            <div className="font-mono text-sm font-black tabular-nums text-yellow-300 leading-tight mt-0.5 truncate drop-shadow-[0_0_6px_rgba(253,224,71,0.35)]">
              {formatShort(todayWin)}
            </div>
          </div>

          <div
            className={`rounded-xl bg-gradient-to-b from-[#0a130f] to-black px-2 py-1.5 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)] transition-colors ${
              lastWin > 0
                ? 'border-2 border-yellow-300 shadow-[0_0_14px_rgba(250,204,21,0.45),inset_0_2px_8px_rgba(0,0,0,0.95)]'
                : 'border border-amber-400/80'
            }`}
          >
            <div className="text-[9px] font-bold tracking-widest text-amber-300/90">
              WIN
            </div>
            <div
              className={`font-mono text-sm font-black tabular-nums leading-tight mt-0.5 truncate ${
                lastWin > 0
                  ? 'text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]'
                  : 'text-slate-400'
              }`}
            >
              {displayWinCount.toLocaleString()}
            </div>
          </div>
        </div>

        {/* LUXURY METALLIC CONTROLS: BET - | BET + | AUTO | SPIN */}
        <div className="shrink-0 grid grid-cols-12 gap-1.5 items-center my-1">
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => changeBet(-1)}
            className="col-span-3 h-12 rounded-xl bg-gradient-to-b from-emerald-600 via-emerald-800 to-emerald-950 border-2 border-amber-400/85 text-white font-black text-xs tracking-wide shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-95 disabled:opacity-50 transition-transform"
          >
            BET -
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => changeBet(1)}
            className="col-span-3 h-12 rounded-xl bg-gradient-to-b from-emerald-600 via-emerald-800 to-emerald-950 border-2 border-amber-400/85 text-white font-black text-xs tracking-wide shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-95 disabled:opacity-50 transition-transform"
          >
            BET +
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !autoSpin;
              setAutoSpin(next);
              autoSpinRef.current = next;
              playTone(next ? 700 : 380, 0.055, 'triangle', 0.045);
              if (next && !spinningRef.current) {
                void triggerSpin();
              }
            }}
            className={`col-span-2 h-12 rounded-xl border-2 font-black text-[11px] tracking-wide active:scale-95 shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all ${
              autoSpin
                ? 'bg-gradient-to-b from-rose-500 via-red-700 to-red-900 border-yellow-200 text-white'
                : 'bg-gradient-to-b from-teal-600 via-emerald-800 to-emerald-950 border-amber-300/85 text-yellow-200'
            }`}
          >
            {autoSpin ? 'STOP' : 'AUTO'}
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => void triggerSpin()}
            className="col-span-4 h-14 rounded-2xl bg-gradient-to-b from-yellow-100 via-amber-400 to-amber-700 border-[3px] border-yellow-100 text-amber-950 font-display font-black text-lg tracking-widest shadow-[0_6px_22px_rgba(251,191,36,0.6),inset_0_2px_0_rgba(255,255,255,0.75)] active:scale-95 disabled:opacity-75 transition-transform"
          >
            {isSpinning ? '•••' : 'SPIN'}
          </button>
        </div>

        {/* BOTTOM TREASURE CHEST VAULTS: 1M, 10M, 50M, 100M, 500M */}
        <div className="shrink-0 rounded-xl bg-gradient-to-b from-black/80 to-black/95 border border-amber-400/60 px-1.5 py-1.5 grid grid-cols-5 gap-1 shadow-inner">
          {CHEST_TIERS.map((tier) => (
            <div key={tier.label} className="flex flex-col items-center">
              <TreasureChest color={tier.color} rim={tier.rim} glow={tier.glow} />
              <span className="font-mono text-[10px] font-extrabold text-yellow-200 leading-tight mt-0.5 tabular-nums">
                {tier.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* BIG WIN / MEGA WIN CELEBRATION OVERLAY */}
      {winBannerTier !== 'none' && (
        <div className="pointer-events-none fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-hidden bg-black/55">
          {fallingCoins.map((c) => (
            <div
              key={c.id}
              style={{
                left: `${c.leftPct}%`,
                animationDelay: `${c.delayMs}ms`,
                width: `${c.size}px`,
                height: `${c.size}px`,
              }}
              className="absolute top-0 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-600 border border-yellow-100 shadow-lg flex items-center justify-center text-[9px] font-black text-amber-950 animate-slot-coin"
            >
              $
            </div>
          ))}

          <div className="absolute left-[18%] top-[24%] w-24 h-24 rounded-full border-4 border-dashed border-yellow-300 animate-slot-firework" />
          <div
            className="absolute right-[18%] top-[22%] w-28 h-28 rounded-full border-4 border-dashed border-amber-400 animate-slot-firework"
            style={{ animationDelay: '0.2s' }}
          />
          <div
            className="absolute left-[50%] bottom-[22%] -translate-x-1/2 w-32 h-32 rounded-full border-4 border-dashed border-rose-300 animate-slot-firework"
            style={{ animationDelay: '0.35s' }}
          />

          <div className="relative z-10 text-center animate-slot-win-pop px-6 py-4 rounded-3xl bg-gradient-to-b from-emerald-950/95 via-black/95 to-emerald-950/95 border-4 border-amber-300 shadow-[0_0_50px_rgba(251,191,36,0.85)]">
            <div className="font-display text-4xl sm:text-5xl font-black gold-3d-text tracking-wider">
              {winBannerTier === 'mega' ? 'MEGA WIN!' : 'BIG WIN!'}
            </div>
            <div className="mt-1 font-mono text-3xl font-black tabular-nums text-yellow-300 drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)]">
              +{displayWinCount.toLocaleString()}
            </div>
            <div className="text-[11px] font-bold tracking-widest text-emerald-200 mt-0.5 uppercase">
              Added to Balance
            </div>
          </div>
        </div>
      )}

      {/* Owner Paused Overlay */}
      {!tripleSevenConfig.enabled && (
        <div className="absolute inset-0 z-[90] bg-emerald-950/92 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="text-5xl">🎰</div>
          <h3 className="font-display text-xl font-extrabold text-yellow-300">
            Triple Seven Paused
          </h3>
          <p className="text-xs text-emerald-100 max-w-xs">
            This game is temporarily paused by the app Owner. Please check back soon.
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-[42px] px-6 rounded-xl bg-amber-400 text-amber-950 font-extrabold text-xs"
            >
              Go Back
            </button>
          )}
        </div>
      )}

      {/* Paytable & 5 Lines Modal */}
      {showPaytable && (
        <div
          className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowPaytable(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-[#07331d] border-2 border-amber-400 p-4 text-white space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display font-extrabold text-sm text-yellow-300">
                777 Paytable (Bet {bet.toLocaleString()})
              </h4>
              <button type="button" onClick={() => setShowPaytable(false)} className="text-amber-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {PAYTABLE_ROWS.map((row, i) => (
                <div
                  key={`${row.label}-${i}`}
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-black/50 border border-amber-400/30 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <SlotSymbolArt id={row.symbol} className="w-6 h-6" />
                    <span className="font-bold text-white">{row.label}</span>
                  </div>
                  <span className="font-mono font-black tabular-nums text-yellow-300">
                    {Math.round(row.baseWin * (bet / 100)).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-emerald-200 text-center">
              5 Win Lines: Top · Middle · Bottom · Diagonal ↘ · Diagonal ↗
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

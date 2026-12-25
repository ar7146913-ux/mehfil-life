import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Flame, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { findLuxuryItemById } from '../../data/luxuryCatalogData';
import { LuxuryCatalogItem } from '../../types/app';
import { playEntryFanfare, playRoyalGoldKingEntryAudio } from '../../utils/soundEffects';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';
import { MehfilLevelBadge, RoleBadges } from '../OfficialBadges';

interface GrandEntryOverlayProps {
  open: boolean;
  userName: string;
  userId?: string;
  avatarUrl?: string;
  frameId?: string | null;
  vehicleId?: string | null;
  entryId?: string | null;
  entryItem?: LuxuryCatalogItem | null;
  level: number;
  isOwner?: boolean;
  isOfficial?: boolean;
  muted?: boolean;
  onClose: () => void;
}

interface GoldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
  kind: 'shard' | 'spark' | 'ember';
  hue: string;
}

const LOOP_MS = 5000;

/**
 * Full-screen vertical 3D animated stage for custom reference artwork room entries.
 * Zero text, names, numbers, or badges stamped on the artwork.
 */
const RoyalGoldKingStage: React.FC<{
  imageUrl: string;
  avatarUrl?: string;
  userName: string;
  frameId?: string | null;
  isOwner?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}> = ({ imageUrl, avatarUrl, userName, frameId, isOwner, muted, onToggleMute, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loopKey, setLoopKey] = useState(0);

  // Advance CSS/Motion keyframes cleanly every 5s loop
  useEffect(() => {
    const id = setInterval(() => setLoopKey((k) => k + 1), LOOP_MS);
    return () => clearInterval(id);
  }, []);

  // High-DPI Canvas exploding gold particles, crystal shards & fire blast embers synced to 5s loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: GoldParticle[] = [];
    const goldPalette = ['#fef08a', '#fbbf24', '#f59e0b', '#fde047', '#ffffff', '#fb923c'];
    const emberPalette = ['#fb923c', '#f97316', '#ef4444', '#fbbf24', '#fde047'];

    const spawnBurst = (cx: number, cy: number, count: number, power = 1) => {
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const speed = (1.6 + Math.random() * 6.8) * power;
        const roll = Math.random();
        const kind: GoldParticle['kind'] = roll < 0.34 ? 'shard' : roll < 0.72 ? 'spark' : 'ember';
        particles.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed - (kind === 'ember' ? 1.8 : 0.9),
          size: kind === 'shard' ? 5 + Math.random() * 11 : 1.8 + Math.random() * 3.8,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.16,
          life: 0,
          maxLife: 45 + Math.random() * 65,
          kind,
          hue:
            kind === 'ember'
              ? emberPalette[Math.floor(Math.random() * emberPalette.length)]
              : goldPalette[Math.floor(Math.random() * goldPalette.length)],
        });
      }
    };

    const spawnAmbient = () => {
      if (particles.length > 190) return;
      // Rising fire embers from side braziers
      const side = Math.random() < 0.5 ? 0.13 + Math.random() * 0.1 : 0.77 + Math.random() * 0.1;
      particles.push({
        x: width * side,
        y: height * (0.58 + Math.random() * 0.25),
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(1.2 + Math.random() * 2.4),
        size: 1.6 + Math.random() * 3.2,
        angle: 0,
        vAngle: 0,
        life: 0,
        maxLife: 55 + Math.random() * 50,
        kind: 'ember',
        hue: emberPalette[Math.floor(Math.random() * emberPalette.length)],
      });
      // Floating royal gold dust from center portal
      if (Math.random() < 0.75) {
        particles.push({
          x: width * (0.28 + Math.random() * 0.44),
          y: height * (0.14 + Math.random() * 0.48),
          vx: (Math.random() - 0.5) * 1.1,
          vy: -(0.3 + Math.random() * 1.4),
          size: 1.2 + Math.random() * 2.6,
          angle: Math.random() * Math.PI,
          vAngle: (Math.random() - 0.5) * 0.08,
          life: 0,
          maxLife: 70 + Math.random() * 55,
          kind: Math.random() < 0.25 ? 'shard' : 'spark',
          hue: goldPalette[Math.floor(Math.random() * goldPalette.length)],
        });
      }
    };

    const startTime = performance.now();
    let lastCycle = -1;
    let didCrownBlast = false;
    let didFireBlast2 = false;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const cycle = Math.floor(elapsed / LOOP_MS);
      const t = elapsed % LOOP_MS;

      if (cycle !== lastCycle) {
        lastCycle = cycle;
        didCrownBlast = false;
        didFireBlast2 = false;
        // Initial portal golden spark burst
        spawnBurst(width * 0.5, height * 0.36, 42, 0.85);
      }

      // Main crown drop + lion roar + fire blast explosion @ 1.26s
      if (!didCrownBlast && t >= 1260) {
        didCrownBlast = true;
        spawnBurst(width * 0.5, height * 0.28, 86, 1.35);
        spawnBurst(width * 0.5, height * 0.56, 36, 1.0);
      }

      // Secondary fire blast flare @ 3.12s
      if (!didFireBlast2 && t >= 3120) {
        didFireBlast2 = true;
        spawnBurst(width * 0.18, height * 0.62, 28, 0.9);
        spawnBurst(width * 0.82, height * 0.62, 28, 0.9);
        spawnBurst(width * 0.5, height * 0.28, 42, 1.05);
      }

      spawnAmbient();

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === 'shard') {
          p.vy += 0.095;
          p.vx *= 0.985;
          p.angle += p.vAngle;
        } else if (p.kind === 'spark') {
          p.vy += 0.04;
          p.vx *= 0.99;
        } else {
          p.vx += (Math.random() - 0.5) * 0.14;
          p.vy -= 0.025;
        }

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.kind === 'shard') {
          // Faceted golden crystal shard
          const g = ctx.createLinearGradient(-p.size, -p.size * 0.4, p.size, p.size * 0.4);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, p.hue);
          g.addColorStop(1, '#b45309');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.85);
          ctx.lineTo(p.size * 0.52, 0);
          ctx.lineTo(0, p.size * 0.85);
          ctx.lineTo(-p.size * 0.42, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'spark') {
          ctx.fillStyle = p.hue;
          ctx.shadowBlur = 12;
          ctx.shadowColor = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.hue;
          ctx.shadowBlur = 14;
          ctx.shadowColor = '#f97316';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.85, p.size * 1.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[85] overflow-hidden bg-black flex items-center justify-center select-none"
    >
      {/* Dimmed ambient edge fill for widescreen viewports */}
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45"
      />

      {/* Full-Screen Vertical 3D Stage Container */}
      <div
        className="relative w-full h-full sm:w-auto sm:aspect-[9/16] sm:max-w-full overflow-hidden bg-black shadow-[0_0_80px_rgba(245,158,11,0.35)]"
        style={{ perspective: '1200px' }}
      >
        {/* EXACT Reference Artwork with 3D Camera Motion + Roar/Fire Blast Rumble */}
        <motion.img
          key={`bg-${loopKey}`}
          src={imageUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
          initial={{ scale: 1.0, x: 0, y: 0, rotateX: 0 }}
          animate={{
            scale: [1.0, 1.06, 1.11, 1.07, 1.03, 1.0],
            x: [0, 0, -5, 6, -4, 3, 0, 0, -3, 3, 0],
            y: [0, -4, 4, -5, 3, -2, 0, 0, 3, -2, 0],
            rotateX: [0, 1.2, 2.1, 0.8, 0.4, 0],
          }}
          transition={{
            duration: 5,
            times: [0, 0.22, 0.255, 0.275, 0.3, 0.33, 0.45, 0.61, 0.635, 0.67, 1],
            ease: 'easeInOut',
          }}
        />

        {/* Subtle warm vignette keeping palace glow rich */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,transparent_25%,rgba(0,0,0,0.42)_100%)]" />

        {/* Golden Light Flash Burst from Palace Doorway */}
        <motion.div
          key={`flash-${loopKey}`}
          className="pointer-events-none absolute inset-0 mix-blend-screen"
          style={{
            background:
              'radial-gradient(circle at 50% 34%, rgba(255,250,210,0.95) 0%, rgba(251,191,36,0.68) 28%, rgba(249,115,22,0.22) 55%, transparent 78%)',
          }}
          initial={{ opacity: 0.72, scale: 0.85 }}
          animate={{
            opacity: [0.65, 0.12, 0.96, 0.35, 0.08, 0.62, 0.14, 0.04],
            scale: [0.85, 1.0, 1.28, 1.08, 1.0, 1.18, 1.02, 0.95],
          }}
          transition={{
            duration: 5,
            times: [0, 0.18, 0.26, 0.38, 0.56, 0.63, 0.78, 1],
            ease: 'easeOut',
          }}
        />

        {/* Fire Blast Lower Flame Surge */}
        <motion.div
          key={`fire-${loopKey}`}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 mix-blend-screen"
          style={{
            background:
              'radial-gradient(ellipse at 50% 92%, rgba(251,146,60,0.72) 0%, rgba(234,88,12,0.34) 40%, transparent 72%)',
          }}
          initial={{ opacity: 0.18 }}
          animate={{
            opacity: [0.18, 0.32, 0.85, 0.42, 0.22, 0.72, 0.25, 0.15],
            scaleY: [0.92, 1.0, 1.22, 1.05, 0.96, 1.18, 0.98, 0.92],
          }}
          transition={{
            duration: 5,
            times: [0, 0.2, 0.26, 0.4, 0.55, 0.63, 0.8, 1],
            ease: 'easeOut',
          }}
        />

        {/* Lion Roar & Fire Blast Expanding Golden Shockwave Ring 1 */}
        <motion.div
          key={`ring1-${loopKey}`}
          className="pointer-events-none absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-amber-200/90 shadow-[0_0_45px_rgba(251,191,36,0.9),inset_0_0_30px_rgba(249,115,22,0.7)]"
          initial={{ width: 24, height: 24, opacity: 0 }}
          animate={{
            width: [24, 24, 560, 680],
            height: [24, 24, 560, 680],
            opacity: [0, 0, 0.95, 0],
          }}
          transition={{
            duration: 5,
            times: [0, 0.245, 0.39, 0.5],
            ease: 'easeOut',
          }}
        />

        {/* Lion Roar & Fire Blast Expanding Ring 2 */}
        <motion.div
          key={`ring2-${loopKey}`}
          className="pointer-events-none absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-orange-300/80 shadow-[0_0_36px_rgba(249,115,22,0.85)]"
          initial={{ width: 16, height: 16, opacity: 0 }}
          animate={{
            width: [16, 16, 520, 640],
            height: [16, 16, 520, 640],
            opacity: [0, 0, 0.85, 0],
          }}
          transition={{
            duration: 5,
            times: [0, 0.615, 0.76, 0.88],
            ease: 'easeOut',
          }}
        />

        {/* Flying 3D Golden Crown Dropping In with Royal Flash */}
        <motion.div
          key={`crown-${loopKey}`}
          className="pointer-events-none absolute left-1/2 top-[19%] -translate-x-1/2 -translate-y-1/2 z-20 will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ y: -260, scale: 0.45, opacity: 0, rotateX: 55, rotateY: -30 }}
          animate={{
            y: [-260, -24, 14, -8, 0, 0, -10, 0, -180],
            scale: [0.45, 1.28, 1.05, 1.12, 1.06, 1.14, 1.06, 1.0, 0.65],
            opacity: [0, 1, 1, 1, 1, 1, 1, 0.9, 0],
            rotateX: [55, 8, -10, 5, 0, 6, 0, 0, -35],
            rotateY: [-30, 14, -6, 4, 0, -10, 8, 0, 28],
          }}
          transition={{
            duration: 5,
            times: [0, 0.24, 0.285, 0.34, 0.42, 0.62, 0.76, 0.88, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {/* Radiant Halo behind Crown */}
          <div className="relative flex items-center justify-center">
            <motion.div
              className="absolute w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(255,250,205,0.95)_0%,rgba(251,191,36,0.55)_38%,transparent_72%)] blur-md"
              animate={{ scale: [0.9, 1.35, 1.05], opacity: [0.55, 1, 0.6] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <svg
              viewBox="0 0 120 76"
              className="relative w-28 h-20 drop-shadow-[0_0_24px_rgba(251,191,36,0.95)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="royalCrownGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="32%" stopColor="#fbbf24" />
                  <stop offset="68%" stopColor="#d97706" />
                  <stop offset="100%" stopColor="#fef08a" />
                </linearGradient>
                <linearGradient id="royalCrownRuby" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff4d6d" />
                  <stop offset="55%" stopColor="#dc2626" />
                  <stop offset="100%" stopColor="#7f1d1d" />
                </linearGradient>
              </defs>
              <path
                d="M12 60 L6 22 L32 39 L46 16 L60 32 L74 16 L88 39 L114 22 L108 60 Z"
                fill="url(#royalCrownGold)"
                stroke="#fffbeb"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect
                x="14"
                y="56"
                width="92"
                height="13"
                rx="5"
                fill="url(#royalCrownGold)"
                stroke="#fef3c7"
                strokeWidth="1.8"
              />
              <polygon points="60,36 68,45 60,54 52,45" fill="url(#royalCrownRuby)" stroke="#fef08a" strokeWidth="1.2" />
              <circle cx="32" cy="49" r="4.5" fill="url(#royalCrownRuby)" stroke="#fef08a" strokeWidth="1" />
              <circle cx="88" cy="49" r="4.5" fill="url(#royalCrownRuby)" stroke="#fef08a" strokeWidth="1" />
              <circle cx="6" cy="20" r="4.5" fill="#fef08a" />
              <circle cx="46" cy="14" r="4.8" fill="#fef08a" />
              <circle cx="74" cy="14" r="4.8" fill="#fef08a" />
              <circle cx="114" cy="20" r="4.5" fill="#fef08a" />
              <circle cx="60" cy="7" r="6" fill="#fef9c3" />
              <path d="M60 13 L60 28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </motion.div>

        {/* Full-Screen High-DPI Gold Particles & Crystal Shards Canvas */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
        />

        {/* User Avatar Entering with Royal Golden Glow — ZERO Name / Number / Text */}
        <motion.div
          key={`avatar-${loopKey}`}
          className="pointer-events-none absolute left-1/2 bottom-[13%] -translate-x-1/2 z-30 flex items-center justify-center"
          initial={{ y: 120, scale: 0.55, opacity: 0 }}
          animate={{
            y: [120, 0, -6, 0, 0, 8],
            scale: [0.55, 1.06, 1.0, 1.08, 1.0, 0.92],
            opacity: [0, 1, 1, 1, 1, 0.85],
          }}
          transition={{
            duration: 5,
            times: [0, 0.24, 0.34, 0.62, 0.85, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {/* Rotating Sunburst Royal Halo behind DP */}
          <motion.div
            animate={{ rotate: 360, scale: [0.96, 1.08, 0.96] }}
            transition={{
              rotate: { duration: 10, repeat: Infinity, ease: 'linear' },
              scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="absolute w-40 h-40 rounded-full opacity-90 blur-[2px]"
            style={{
              background:
                'conic-gradient(from 0deg, transparent, rgba(254,240,138,0.65), transparent, rgba(245,158,11,0.55), transparent, rgba(254,240,138,0.65), transparent)',
            }}
          />
          <div className="relative rounded-full p-1 shadow-[0_0_48px_rgba(251,191,36,0.95),0_0_80px_rgba(249,115,22,0.55)]">
            <LuxuryAvatarWithFrame
              avatarUrl={avatarUrl}
              fallbackName={userName}
              frameId={frameId || 'frame-golden-crown'}
              size="lg"
              isOwner={isOwner}
              darkBackdrop
              showVehicleBelow={false}
            />
          </div>
        </motion.div>
      </div>

      {/* Minimal Top-Right Icon-Only Controls (no text on artwork) */}
      <div className="absolute top-4 right-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute Entry Audio' : 'Mute Entry Audio'}
          className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 border border-amber-300/35 text-amber-200 flex items-center justify-center backdrop-blur-sm transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Close Entry"
          className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 border border-amber-300/35 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </motion.div>
  );
};

export const GrandEntryOverlay: React.FC<GrandEntryOverlayProps> = ({
  open,
  userName,
  userId,
  avatarUrl,
  frameId,
  vehicleId,
  entryId,
  entryItem,
  level,
  isOwner,
  isOfficial,
  muted = false,
  onClose,
}) => {
  const activeEntry = entryItem || findLuxuryItemById(entryId);
  const theme = activeEntry?.entryTheme || 'red-carpet';
  const customImageUrl = activeEntry?.entryImageUrl;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [localMuted, setLocalMuted] = useState(muted);

  useEffect(() => {
    setLocalMuted(muted);
  }, [muted, open]);

  useEffect(() => {
    if (!open) return;
    let stopCustomAudio: (() => void) | undefined;
    if (customImageUrl) {
      stopCustomAudio = playRoyalGoldKingEntryAudio(localMuted);
    } else {
      playEntryFanfare(localMuted, theme);
    }
    const t = setTimeout(() => onCloseRef.current(), 10000);
    return () => {
      clearTimeout(t);
      if (stopCustomAudio) stopCustomAudio();
    };
  }, [open, localMuted, theme, customImageUrl]);

  if (customImageUrl) {
    return (
      <AnimatePresence>
        {open && (
          <RoyalGoldKingStage
            imageUrl={customImageUrl}
            avatarUrl={avatarUrl}
            userName={userName}
            frameId={frameId}
            isOwner={isOwner}
            muted={localMuted}
            onToggleMute={() => setLocalMuted((m) => !m)}
            onClose={onClose}
          />
        )}
      </AnimatePresence>
    );
  }

  const fireworks = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: ((i % 6) - 2.5) * 62,
    y: -150 + Math.floor(i / 6) * 58,
    delay: (i % 6) * 0.11,
    glyph:
      theme === 'dragon-fire'
        ? i % 2 === 0
          ? '🔥'
          : '✨'
        : theme === 'ice-storm'
          ? i % 2 === 0
            ? '❄️'
            : '💎'
          : i % 3 === 0
            ? '🎆'
            : i % 3 === 1
              ? '✨'
              : '🌟',
  }));

  const isDragon = theme === 'dragon-fire';
  const isLion = theme === 'lion-roar';
  const isEagle = theme === 'eagle-wings';
  const isCar = theme === 'car-smoke';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[85] overflow-hidden bg-slate-950/92 backdrop-blur-lg flex flex-col items-center justify-end pb-10 px-4 select-none"
        >
          {/* Ambient Spotlight Beams */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 left-1/4 w-44 h-[75vh] bg-gradient-to-b from-amber-300/25 via-amber-400/5 to-transparent rotate-[18deg] blur-xl" />
            <div className="absolute -top-24 right-1/4 w-44 h-[75vh] bg-gradient-to-b from-amber-300/25 via-teal-400/5 to-transparent -rotate-[18deg] blur-xl" />
          </div>

          {/* Winged VIP Entry Ribbon Sweeping Across Top Stage */}
          <motion.div
            initial={{ x: '85vw', opacity: 0 }}
            animate={{ x: ['85vw', '0vw', '0vw'], opacity: [0, 1, 1] }}
            transition={{ duration: 1.1, times: [0, 0.55, 1], ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-16 left-0 right-0 flex justify-center px-4 z-20 pointer-events-none"
          >
            <div className="relative flex items-center gap-2.5 px-5 py-2 rounded-full bg-gradient-to-r from-amber-500/90 via-yellow-400/95 to-amber-500/90 text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.8)] border border-yellow-100/80 max-w-sm">
              <span className="text-lg leading-none" aria-hidden="true">🪽</span>
              <MehfilLevelBadge level={level} compact />
              <span className="font-display font-black text-xs sm:text-sm truncate">
                {userName} entered the room!
              </span>
              <span className="text-lg leading-none scale-x-[-1]" aria-hidden="true">🪽</span>
            </div>
          </motion.div>

          {/* Fullscreen Golden Fireworks & Particles */}
          {fireworks.map((f) => (
            <motion.div
              key={f.id}
              initial={{ scale: 0, opacity: 0, x: f.x * 0.4, y: f.y }}
              animate={{ scale: [0.3, 1.55, 0.8], opacity: [0, 1, 0], x: f.x, y: f.y - 40 }}
              transition={{ duration: 1.7, delay: f.delay, repeat: 1 }}
              className="absolute top-1/3 text-3xl pointer-events-none"
            >
              {f.glyph}
            </motion.div>
          ))}

          {/* Theme-Specific Dramatic Centerpiece 3D Live Animations */}
          {theme === 'dragon-fire' && (
            <motion.div
              initial={{ x: -280, scale: 0.6, opacity: 0 }}
              animate={{ x: [-280, 0, 0], scale: [0.7, 1.25, 1], opacity: [0, 1, 1] }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <div className="flex items-center gap-3 text-6xl sm:text-7xl drop-shadow-[0_0_35px_rgba(249,115,22,0.95)] animate-bounce">
                <span>🐉</span>
                <Flame className="w-12 h-12 text-orange-400 fill-amber-300 animate-pulse" />
              </div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-orange-600 to-red-600 border border-amber-300 text-[11px] font-black uppercase tracking-widest text-white shadow-lg">
                3D Dragon Fire Breath Entry
              </span>
            </motion.div>
          )}

          {theme === 'lion-roar' && (
            <motion.div
              initial={{ x: -300, scale: 0.5, opacity: 0 }}
              animate={{ x: [-300, 0, 0], scale: [0.6, 1.3, 1], opacity: [0, 1, 1] }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <motion.div
                animate={{ scale: [1, 1.5, 1], rotate: [0, -5, 5, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="text-7xl drop-shadow-[0_0_40px_rgba(251,191,36,0.95)]"
              >
                🦁
              </motion.div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-[11px] font-black uppercase tracking-widest shadow-lg">
                3D Running Lion King Roar!
              </span>
            </motion.div>
          )}

          {theme === 'eagle-wings' && (
            <motion.div
              initial={{ y: -160, scale: 0.5, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 140, damping: 13 }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <motion.div
                animate={{ scaleX: [1, 1.25, 1], y: [0, -10, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="text-7xl drop-shadow-[0_0_35px_rgba(20,184,166,0.9)]"
              >
                🦅
              </motion.div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-teal-500 to-emerald-600 border border-amber-300 text-[11px] font-black uppercase tracking-widest text-white shadow-lg">
                3D Golden Soaring Eagle
              </span>
            </motion.div>
          )}

          {theme === 'car-smoke' && (
            <motion.div
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: [-320, 0, 0], opacity: [0, 1, 1] }}
              transition={{ duration: 1.0, ease: 'easeOut' }}
              className="relative z-10 mb-3 flex items-center gap-3 pointer-events-none"
            >
              <motion.div
                animate={{ x: [-12, -40], opacity: [0.9, 0], scale: [0.8, 1.8] }}
                transition={{ duration: 0.7, repeat: Infinity }}
                className="text-3xl"
              >
                💨💨💨
              </motion.div>
              <div className="relative px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-500 text-slate-950 font-black text-3xl shadow-[0_0_40px_rgba(251,191,36,0.95)] flex items-center gap-2">
                <span>🏎️</span>
                <span className="text-xs uppercase tracking-wider font-extrabold">V12 Drift</span>
              </div>
            </motion.div>
          )}

          {theme === 'ice-storm' && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.9 }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <div className="text-7xl drop-shadow-[0_0_35px_rgba(34,211,238,0.9)] animate-pulse">
                ❄️🚢
              </div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[11px] font-black uppercase tracking-widest shadow-lg">
                3D Arctic Ship & Ice Storm
              </span>
            </motion.div>
          )}

          {theme === 'rainbow-aura' && (
            <motion.div
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 1.0 }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <div className="text-7xl drop-shadow-[0_0_40px_rgba(236,72,153,0.95)] animate-bounce">
                🦄👑
              </div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 text-white text-[11px] font-black uppercase tracking-widest shadow-lg">
                3D Princess & Unicorn Carriage
              </span>
            </motion.div>
          )}

          {theme === 'royal-crown' && (
            <motion.div
              initial={{ y: -100, scale: 0.5, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }}
              className="relative z-10 mb-3 flex flex-col items-center pointer-events-none"
            >
              <div className="text-7xl drop-shadow-[0_0_40px_rgba(251,191,36,0.95)] animate-pulse">
                👑✨
              </div>
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 text-slate-950 text-[11px] font-black uppercase tracking-widest shadow-lg">
                3D Supreme Crown Coronation
              </span>
            </motion.div>
          )}

          {/* Crown + Tight-Fit Framed User DP + Big 3D Golden Name */}
          <motion.div
            initial={{ y: 80, scale: 0.72, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className="relative z-10 flex flex-col items-center text-center space-y-2.5 max-w-sm w-full mb-4"
          >
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="flex flex-col items-center"
            >
              <Crown className="w-10 h-10 text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.95)] -mb-1 z-10" />
              <LuxuryAvatarWithFrame
                avatarUrl={avatarUrl}
                fallbackName={userName}
                frameId={frameId || 'lux-fr-golden-1'}
                vehicleId={vehicleId}
                size="xl"
                isOwner={isOwner}
                darkBackdrop
              />
            </motion.div>

            <div className="px-6 py-3.5 rounded-3xl bg-slate-950/90 border border-amber-400/60 shadow-2xl space-y-1.5 backdrop-blur-md w-full">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{activeEntry?.name || 'Grand Luxury Room Entrance'}</span>
              </div>
              <h2 className="font-display text-3xl font-black tracking-tight gold-3d-text truncate">
                {userName}
              </h2>
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {userId && (
                  <span className="text-[11px] font-mono font-bold text-amber-200">
                    ID: {userId}
                  </span>
                )}
                <MehfilLevelBadge level={level} />
                <RoleBadges isOwner={isOwner} isOfficial={isOfficial} compact />
              </div>
            </div>
          </motion.div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close Entry"
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

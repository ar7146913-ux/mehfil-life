import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Crown, Sparkles, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findLuxuryItemById } from '../data/luxuryCatalogData';
import { LuxuryCatalogItem } from '../types/app';
import { normalizeCloudinaryFrameUrl } from '../utils/cloudinaryUrl';
import {
  STANDARD_MEDIUM_FRAME_OUTER_PCT,
  useExtractedFrameCutout,
} from '../utils/extractFrameCutout';

interface LuxuryVehicleBadgeProps {
  vehicleId?: string | null;
  vehicleItem?: LuxuryCatalogItem | null;
  compact?: boolean;
}

export const LuxuryVehicleBadge: React.FC<LuxuryVehicleBadgeProps> = ({
  vehicleId,
  vehicleItem,
  compact = false,
}) => {
  const item = vehicleItem || findLuxuryItemById(vehicleId);
  if (!item) return null;

  const motif = item.vehicleMotif || 'car';
  const primaryHex = item.borderHex || '#f59e0b';

  return (
    <div
      className={`inline-flex flex-col items-center pointer-events-none select-none ${
        compact ? '-mt-2' : '-mt-2.5'
      }`}
    >
      <div
        className={`relative flex items-center justify-center rounded-full px-2.5 py-0.5 bg-gradient-to-r from-slate-950/95 via-slate-900/95 to-slate-950/95 border shadow-lg ${
          compact ? 'gap-1' : 'gap-1.5'
        }`}
        style={{
          borderColor: primaryHex,
          boxShadow: `0 4px 14px ${item.glowHex || 'rgba(251,191,36,0.45)'}`,
        }}
      >
        {/* Gleaming 3D Golden Luxury Car SVG (or motif variant) */}
        {motif === 'dragon' ? (
          <span className="text-xs leading-none">🐉</span>
        ) : motif === 'lion' ? (
          <span className="text-xs leading-none">🦁</span>
        ) : motif === 'eagle' ? (
          <span className="text-xs leading-none">🦅</span>
        ) : motif === 'jet' ? (
          <span className="text-xs leading-none">🛩️</span>
        ) : motif === 'crown' ? (
          <span className="text-xs leading-none">👑</span>
        ) : (
          <svg
            viewBox="0 0 64 26"
            className={compact ? 'w-9 h-3.5 shrink-0' : 'w-11 h-4 shrink-0'}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`carGold-${item.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor={primaryHex} />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>
            </defs>
            {/* Golden ground glow */}
            <ellipse cx="32" cy="23" rx="26" ry="2.2" fill={primaryHex} opacity="0.45" />
            {/* Sleek luxury coupe silhouette */}
            <path
              d="M6 17 L10 11 L21 6 L41 6 L53 11 L58 15 L58 19 L6 19 Z"
              fill={`url(#carGold-${item.id})`}
              stroke="#fef9c3"
              strokeWidth="1"
            />
            {/* Tinted luxury windshield */}
            <path d="M22 7.5 L39 7.5 L47 11.5 L16 11.5 Z" fill="#0f172a" opacity="0.88" />
            {/* Glowing headlights */}
            <ellipse cx="56" cy="14" rx="2" ry="1.2" fill="#fef08a" />
            <ellipse cx="8" cy="14.5" rx="1.6" ry="1.1" fill="#fb7185" />
            {/* Alloy wheels */}
            <circle cx="17" cy="19.5" r="4" fill="#0f172a" stroke="#fde047" strokeWidth="1.2" />
            <circle cx="17" cy="19.5" r="1.4" fill="#fef08a" />
            <circle cx="46" cy="19.5" r="4" fill="#0f172a" stroke="#fde047" strokeWidth="1.2" />
            <circle cx="46" cy="19.5" r="1.4" fill="#fef08a" />
          </svg>
        )}
        <span
          className={`font-display font-extrabold tracking-tight truncate ${
            compact ? 'text-[9px] max-w-[76px]' : 'text-[10px] max-w-[104px]'
          } gold-3d-text`}
        >
          {item.name}
        </span>
      </div>
    </div>
  );
};

interface LuxuryAvatarWithFrameProps {
  avatarUrl?: string;
  fallbackName?: string;
  frameId?: string | null;
  frameItem?: LuxuryCatalogItem | null;
  vehicleId?: string | null;
  vehicleItem?: LuxuryCatalogItem | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOwner?: boolean;
  darkBackdrop?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  showVehicleBelow?: boolean;
  activeSeatEmoji?: string | null;
}

const SIZE_MAP = {
  xs: { box: 'w-8 h-8', icon: 'w-4 h-4', dragonInset: '-inset-1.5', emojiText: 'text-xl' },
  sm: { box: 'w-12 h-12', icon: 'w-5 h-5', dragonInset: '-inset-2', emojiText: 'text-3xl' },
  md: { box: 'w-16 h-16', icon: 'w-7 h-7', dragonInset: '-inset-2.5', emojiText: 'text-4xl' },
  lg: { box: 'w-20 h-20', icon: 'w-8 h-8', dragonInset: '-inset-3', emojiText: 'text-5xl' },
  xl: { box: 'w-24 h-24', icon: 'w-10 h-10', dragonInset: '-inset-3.5', emojiText: 'text-6xl' },
};

export const LuxuryAvatarWithFrame: React.FC<LuxuryAvatarWithFrameProps> = ({
  avatarUrl,
  fallbackName,
  frameId,
  frameItem,
  vehicleId,
  vehicleItem,
  size = 'lg',
  isOwner = false,
  darkBackdrop = true,
  onClick,
  ariaLabel,
  showVehicleBelow = false,
  activeSeatEmoji = null,
}) => {
  const { allFrames } = useApp();
  const activeFrame =
    frameItem ||
    (frameId ? allFrames.find((f) => f.id === frameId) : undefined) ||
    findLuxuryItemById(frameId);
  const activeVehicle = vehicleItem || findLuxuryItemById(vehicleId);
  const dims = SIZE_MAP[size];

  const rawFrameImageSrc =
    activeFrame?.frameImageUrl ||
    activeFrame?.frameVideoPosterUrl ||
    (activeFrame?.frameVideoUrl
      ? normalizeCloudinaryFrameUrl(activeFrame.frameVideoUrl)?.mediaUrl
      : undefined);
  const extractedFrame = useExtractedFrameCutout(rawFrameImageSrc);
  const resolvedFrameScalePct =
    extractedFrame?.scalePct ?? STANDARD_MEDIUM_FRAME_OUTER_PCT;
  const resolvedDpScalePct = extractedFrame?.dpScalePct ?? 92;
  const resolvedFrameCenterX = extractedFrame?.centerX ?? 50;
  const resolvedFrameCenterY = extractedFrame?.centerY ?? 50;
  const resolvedFrameGlowColor =
    extractedFrame?.glowColor ||
    activeFrame?.glowHex ||
    (activeFrame?.category === 'Fire'
      ? 'rgba(239, 68, 68, 0.45)'
      : activeFrame?.category === 'Ice' || activeFrame?.category === 'Diamond'
        ? 'rgba(56, 189, 248, 0.45)'
        : activeFrame?.category === 'Cute'
          ? 'rgba(244, 63, 94, 0.45)'
          : activeFrame?.category === 'Rainbow'
            ? 'rgba(168, 85, 247, 0.45)'
            : 'rgba(245, 158, 11, 0.40)');

  const hasFrame = Boolean(activeFrame);
  const showLeftDragon =
    hasFrame &&
    (activeFrame?.hasLeftDragon ||
      activeFrame?.category === 'Golden' ||
      activeFrame?.category === 'King' ||
      activeFrame?.category === 'Fire' ||
      activeFrame?.category === 'Royal');

  const isRainbow = activeFrame?.effectStyle === 'rainbow';
  const isFire = activeFrame?.effectStyle === 'fire';
  const isIce = activeFrame?.effectStyle === 'ice';
  const isDiamond = activeFrame?.effectStyle === 'diamond-sparkle';
  const isCute = activeFrame?.effectStyle === 'cute-glow';

  const avatarContent = (
    <div className="flex flex-col items-center select-none overflow-visible">
      <div className={`relative inline-flex items-center justify-center overflow-visible ${dims.box}`}>
        {/* Simple Round DP when NO frame is applied */}
        {!hasFrame ? (
          <div
            className={`relative w-full h-full rounded-full overflow-hidden flex items-center justify-center border-2 ${
              darkBackdrop
                ? 'bg-slate-900/90 border-white/35 text-teal-100'
                : 'bg-slate-100 border-teal-300 text-slate-500'
            } shadow-md`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fallbackName || 'User DP'}
                className="w-full h-full object-cover"
              />
            ) : isOwner ? (
              <Crown className={`${dims.icon} text-amber-400`} />
            ) : (
              <User className={dims.icon} />
            )}

            <AnimatePresence>
              {activeSeatEmoji && (
                <motion.div
                  key={activeSeatEmoji}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: [0.45, 1.08, 1] }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="absolute inset-0 w-full h-full rounded-full bg-slate-950/65 flex items-center justify-center z-20 pointer-events-none"
                >
                  <span className={`${dims.emojiText} leading-none select-none`}>
                    {activeSeatEmoji}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : rawFrameImageSrc ? (
          /* Trimmed transparent frame image normalized to unified medium size around circular DP */
          <div className="relative w-full h-full flex items-center justify-center overflow-visible">
            <div
              style={{
                width: `${resolvedDpScalePct}%`,
                height: `${resolvedDpScalePct}%`,
              }}
              className={`relative rounded-full overflow-hidden flex items-center justify-center ${
                darkBackdrop ? 'bg-slate-950 text-amber-200' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fallbackName || 'User DP'}
                  className="w-full h-full object-cover"
                />
              ) : isOwner ? (
                <Crown className={`${dims.icon} text-amber-300`} />
              ) : (
                <User className={dims.icon} />
              )}

              <AnimatePresence>
                {activeSeatEmoji && (
                  <motion.div
                    key={activeSeatEmoji}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: [0.45, 1.08, 1] }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="absolute inset-0 w-full h-full rounded-full bg-slate-950/65 flex items-center justify-center z-20 pointer-events-none"
                  >
                    <span className={`${dims.emojiText} leading-none select-none`}>
                      {activeSeatEmoji}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {extractedFrame?.url ? (
              <div
                className="pointer-events-none select-none absolute left-1/2 top-1/2 z-10"
                style={{
                  width: `${resolvedFrameScalePct}%`,
                  height: `${resolvedFrameScalePct}%`,
                  transform: `translate(-${resolvedFrameCenterX}%, -${resolvedFrameCenterY}%)`,
                }}
              >
                <div className="relative w-full h-full animate-frame-flutter flex items-center justify-center">
                  <img
                    src={extractedFrame.url}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{
                      ['--frame-glow-color' as any]: resolvedFrameGlowColor,
                    }}
                    className="w-full h-full object-contain select-none animate-frame-wing-pulse"
                  />
                </div>
              </div>
            ) : (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border border-white/20 animate-pulse z-10"
              />
            )}
          </div>
        ) : (
          /* TIGHT-FIT 3D Luxury Frame directly around the Round DP */
          <div
            className={`relative w-full h-full rounded-full animate-frame-flutter ${
              isFire
                ? 'animate-fire-flicker'
                : isRainbow
                  ? 'animate-rainbow-aura'
                  : 'animate-neon-glow'
            }`}
            style={{
              boxShadow: `0 0 14px ${resolvedFrameGlowColor}`,
            }}
          >
            {/* Tight Golden / Category Metallic Ring hugging DP */}
            <div
              className={`w-full h-full rounded-full p-[3px] bg-gradient-to-tr ${
                activeFrame?.accentGradient || 'from-amber-300 via-yellow-500 to-amber-700'
              } relative overflow-hidden`}
            >
              {/* Animated Shine Sweep on Frame */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/55 to-transparent w-1/2 animate-shimmer-sweep" />

              {/* Round DP tightly nested inside metallic border */}
              <div
                className={`relative w-full h-full rounded-full overflow-hidden flex items-center justify-center border border-amber-100/90 ${
                  darkBackdrop ? 'bg-slate-950 text-amber-200' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fallbackName || 'User DP'}
                    className="w-full h-full object-cover"
                  />
                ) : isOwner ? (
                  <Crown className={`${dims.icon} text-amber-300`} />
                ) : (
                  <User className={dims.icon} />
                )}

                <AnimatePresence>
                  {activeSeatEmoji && (
                    <motion.div
                      key={activeSeatEmoji}
                      initial={{ opacity: 0, scale: 0.4 }}
                      animate={{ opacity: 1, scale: [0.45, 1.08, 1] }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                      className="absolute inset-0 w-full h-full rounded-full bg-slate-950/65 flex items-center justify-center z-20 pointer-events-none"
                    >
                      <span className={`${dims.emojiText} leading-none select-none`}>
                        {activeSeatEmoji}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Distinct SVG Bezel Designs for the 8 Frames */}
            <svg
              viewBox="0 0 120 120"
              className="pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
              aria-hidden="true"
            >
              {/* 1. Golden Crown Frame - Gold crown on top, golden glow */}
              {(activeFrame?.frameDesign === 'golden-crown' || (!activeFrame?.frameDesign && activeFrame?.id === 'frame-golden-crown')) && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#f59e0b" strokeWidth="4.5" />
                  <circle cx="60" cy="60" r="49" fill="none" stroke="#fde047" strokeWidth="1.2" opacity="0.8" />
                  {/* Majestic 3D Gold Crown on Top */}
                  <path d="M42 12 L50 3 L60 8 L70 3 L78 12 L72 18 L48 18 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.6" filter="drop-shadow(0 0 4px #f59e0b)" />
                  <circle cx="50" cy="9" r="2.2" fill="#ef4444" />
                  <circle cx="60" cy="7" r="2.8" fill="#38bdf8" />
                  <circle cx="70" cy="9" r="2.2" fill="#ef4444" />
                  <circle cx="60" cy="14" r="1.5" fill="#fde047" />
                  {/* Golden Laurel Side Crests */}
                  <path d="M18 42 C11 55, 11 73, 18 86" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M102 42 C109 55, 109 73, 102 86" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="60" cy="112" r="3" fill="#f59e0b" />
                </g>
              )}

              {/* 2. Diamond Frame - Shining diamonds all around */}
              {(activeFrame?.frameDesign === 'diamond' || activeFrame?.frameDesign === 'silver-diamond') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="6 3" />
                  {/* 8 Shining Faceted Diamonds Around DP */}
                  <polygon points="60,2 65,11 60,20 55,11" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="100,20 108,26 102,34 94,28" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="118,60 109,65 100,60 109,55" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="100,100 94,92 102,86 108,94" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="60,118 55,109 60,100 65,109" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="20,100 26,92 18,86 12,94" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="2,60 11,55 20,60 11,65" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                  <polygon points="20,20 12,26 18,34 26,28" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.4" />
                </g>
              )}

              {/* 3. Fire Phoenix Frame - Fire phoenix around DP */}
              {(activeFrame?.frameDesign === 'fire-phoenix' || activeFrame?.frameDesign === 'red-fire') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#f97316" strokeWidth="4.5" />
                  {/* Soaring Flaming Phoenix Wings wrapping DP */}
                  <path d="M48 2 C55 10, 65 10, 72 2 C84 14, 96 28, 108 46 C96 46, 88 52, 98 64 C90 68, 82 76, 92 90 C78 84, 68 96, 60 106 C52 96, 42 84, 28 90 C38 76, 30 68, 22 64 C32 52, 24 46, 12 46 C24 28, 36 14, 48 2 Z" fill="none" stroke="#ef4444" strokeWidth="2" opacity="0.65" />
                  {/* Phoenix Head and Fiery Crest on top */}
                  <path d="M52 5 L60 0 L68 5 L64 14 L56 14 Z" fill="#fbbf24" stroke="#ef4444" strokeWidth="1.2" />
                  <circle cx="60" cy="6" r="2" fill="#ef4444" />
                  {/* Fiery side flames */}
                  <path d="M14 48 L24 52 L17 62 L28 60 L20 72" fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
                  <path d="M106 48 L96 52 L103 62 L92 60 L100 72" fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
                </g>
              )}

              {/* 4. Neon Galaxy Frame - Purple blue neon galaxy */}
              {(activeFrame?.frameDesign === 'neon-galaxy' || activeFrame?.frameDesign === 'purple-galaxy') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#a855f7" strokeWidth="4.5" strokeDasharray="12 4" />
                  {/* Cosmic Stardust Orbital Ring */}
                  <ellipse cx="60" cy="60" rx="58" ry="24" fill="none" stroke="#c084fc" strokeWidth="1.5" transform="rotate(-25 60 60)" opacity="0.75" />
                  {/* Glowing Crescent Moon & Stars */}
                  <path d="M54 3 C58 8, 66 8, 70 3 C67 9, 61 11, 54 3 Z" fill="#fef08a" stroke="#e9d5ff" strokeWidth="0.8" />
                  <circle cx="20" cy="28" r="2.5" fill="#38bdf8" />
                  <circle cx="100" cy="28" r="2.5" fill="#f472b6" />
                  <circle cx="14" cy="74" r="2" fill="#c084fc" />
                  <circle cx="106" cy="74" r="2" fill="#38bdf8" />
                  <circle cx="60" cy="114" r="3" fill="#ec4899" />
                </g>
              )}

              {/* 5. Rose Love Frame - Red pink roses and hearts */}
              {(activeFrame?.frameDesign === 'rose-love' || activeFrame?.frameDesign === 'pink-flower') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#f43f5e" strokeWidth="4" />
                  {/* Rose Flowers at Cardinals */}
                  <path d="M60 2 C66 8, 69 13, 60 17 C51 13, 54 8, 60 2 Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.2" />
                  <circle cx="60" cy="9" r="2.5" fill="#e11d48" />
                  <path d="M8 60 C14 54, 19 57, 23 63 C19 69, 14 66, 8 60 Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.2" />
                  <circle cx="15" cy="60" r="2.5" fill="#e11d48" />
                  <path d="M112 60 C106 54, 101 57, 97 63 C101 69, 106 66, 112 60 Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.2" />
                  <circle cx="105" cy="60" r="2.5" fill="#e11d48" />
                  <path d="M60 103 C66 97, 69 92, 60 87 C51 92, 54 97, 60 103 Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.2" />
                  <circle cx="60" cy="95" r="2.5" fill="#e11d48" />
                  {/* Floating Love Hearts on Corners */}
                  <path d="M26 24 C23 20, 18 22, 19 26 C20 30, 26 34, 26 34 C26 34, 32 30, 33 26 C34 22, 29 20, 26 24 Z" fill="#f43f5e" />
                  <path d="M94 24 C91 20, 86 22, 87 26 C88 30, 94 34, 94 34 C94 34, 100 30, 101 26 C102 22, 97 20, 94 24 Z" fill="#f43f5e" />
                </g>
              )}

              {/* 6. Dragon Frame - Golden dragon around DP */}
              {(activeFrame?.frameDesign === 'dragon' || activeFrame?.frameDesign === 'green-dragon') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#eab308" strokeWidth="4.5" />
                  {/* Imperial Golden Dragon Coiling Around Left to Top */}
                  <path d="M28 10 C12 24, 6 48, 8 70 C10 92, 26 108, 48 114 C32 102, 20 84, 20 62 C20 40, 28 22, 42 14 Z" fill="#ca8a04" stroke="#fef08a" strokeWidth="1.4" />
                  {/* Dragon Claws & Whiskers */}
                  <path d="M10 40 L2 35 L7 46 L0 52 L6 58" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="22" cy="18" r="2.2" fill="#ef4444" />
                  {/* Golden Dragon Head & Horns */}
                  <path d="M48 2 L60 8 L72 2 L68 12 L52 12 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />
                  <circle cx="60" cy="6" r="2" fill="#ef4444" />
                </g>
              )}

              {/* 7. Butterfly Frame - Pink purple butterflies */}
              {activeFrame?.frameDesign === 'butterfly' && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#d946ef" strokeWidth="4" />
                  {/* Butterfly on Top */}
                  <path d="M60 10 C54 2, 44 4, 46 12 C48 18, 56 16, 60 12 C64 16, 72 18, 74 12 C76 4, 66 2, 60 10 Z" fill="#f472b6" stroke="#fdf4ff" strokeWidth="1" />
                  <line x1="58" y1="6" x2="55" y2="1" stroke="#fdf4ff" strokeWidth="1" />
                  <line x1="62" y1="6" x2="65" y2="1" stroke="#fdf4ff" strokeWidth="1" />
                  {/* Butterflies on Left and Right */}
                  <path d="M14 60 C8 54, 4 64, 12 66 C18 68, 16 60, 14 60 Z" fill="#c084fc" stroke="#fdf4ff" strokeWidth="0.8" />
                  <path d="M106 60 C112 54, 116 64, 108 66 C102 68, 104 60, 106 60 Z" fill="#c084fc" stroke="#fdf4ff" strokeWidth="0.8" />
                  <circle cx="34" cy="22" r="2" fill="#f472b6" />
                  <circle cx="86" cy="22" r="2" fill="#f472b6" />
                  <circle cx="60" cy="112" r="2.5" fill="#e879f9" />
                </g>
              )}

              {/* 8. Royal Lion Frame - Golden lion on top */}
              {activeFrame?.frameDesign === 'royal-lion' && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#f59e0b" strokeWidth="4.5" />
                  {/* Royal Golden Lion Head Sculpt on Top */}
                  <circle cx="60" cy="11" r="10" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.2" />
                  {/* Mane Shards */}
                  <path d="M46 11 L50 4 L56 7 L60 2 L64 7 L70 4 L74 11 L70 17 L60 19 L50 17 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
                  {/* Lion Eyes & Snout */}
                  <circle cx="56" cy="10" r="1.3" fill="#1e1b4b" />
                  <circle cx="64" cy="10" r="1.3" fill="#1e1b4b" />
                  <polygon points="60,13 58,15 62,15" fill="#78350f" />
                  {/* Laurel Wreath at Bottom */}
                  <path d="M36 108 C46 114, 74 114, 84 108" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
                </g>
              )}

              {/* 9. Ice Crystal Frame - Blue ice crystals, snow */}
              {(activeFrame?.frameDesign === 'ice-crystal' || activeFrame?.frameDesign === 'blue-ice') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#06b6d4" strokeWidth="4" strokeDasharray="8 4" />
                  {/* Ice Crystal Spikes on Cardinals */}
                  <path d="M54 0 L60 16 L66 0 L60 8 Z" fill="#a5f3fc" stroke="#06b6d4" strokeWidth="1.5" />
                  <path d="M54 120 L60 104 L66 120 L60 112 Z" fill="#a5f3fc" stroke="#06b6d4" strokeWidth="1.5" />
                  <path d="M0 54 L16 60 L0 66 L8 60 Z" fill="#a5f3fc" stroke="#06b6d4" strokeWidth="1.5" />
                  <path d="M120 54 L104 60 L120 66 L112 60 Z" fill="#a5f3fc" stroke="#06b6d4" strokeWidth="1.5" />
                  {/* Snowflake Shards */}
                  <circle cx="26" cy="26" r="2.5" fill="#e0f2fe" />
                  <circle cx="94" cy="26" r="2.5" fill="#e0f2fe" />
                  <circle cx="26" cy="94" r="2.5" fill="#e0f2fe" />
                  <circle cx="94" cy="94" r="2.5" fill="#e0f2fe" />
                </g>
              )}

              {/* 10. Angel Wings Frame - White golden wings */}
              {activeFrame?.frameDesign === 'angel-wings' && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#fef08a" strokeWidth="3.5" />
                  {/* Left Angel Wing */}
                  <path d="M16 60 C8 45, 4 30, 20 22 C24 34, 28 46, 20 62 C16 74, 18 84, 24 94 C12 88, 8 75, 16 60 Z" fill="#ffffff" stroke="#fde047" strokeWidth="1.4" opacity="0.9" />
                  {/* Right Angel Wing */}
                  <path d="M104 60 C112 45, 116 30, 100 22 C96 34, 92 46, 100 62 C104 74, 102 84, 96 94 C108 88, 112 75, 104 60 Z" fill="#ffffff" stroke="#fde047" strokeWidth="1.4" opacity="0.9" />
                  {/* Golden Halo on Top */}
                  <ellipse cx="60" cy="5" rx="16" ry="4.5" fill="none" stroke="#fde047" strokeWidth="2.2" />
                </g>
              )}

              {/* 11. Ocean Pearl Frame - Blue waves, pearls */}
              {activeFrame?.frameDesign === 'ocean-pearl' && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#0ea5e9" strokeWidth="4" />
                  {/* Rolling Blue Ocean Waves at Base */}
                  <path d="M22 92 C32 84, 42 98, 52 90 C62 82, 72 96, 82 88 C92 82, 98 94, 104 90 C96 106, 80 114, 60 114 C40 114, 28 104, 22 92 Z" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.2" />
                  {/* Iridescent Pearls Encircling DP */}
                  <circle cx="60" cy="5" r="4" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="1.2" />
                  <circle cx="60" cy="5" r="1.5" fill="#ffffff" />
                  <circle cx="98" cy="28" r="3.2" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="1" />
                  <circle cx="22" cy="28" r="3.2" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="1" />
                  <circle cx="106" cy="62" r="3" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="1" />
                  <circle cx="14" cy="62" r="3" fill="#f0f9ff" stroke="#38bdf8" strokeWidth="1" />
                </g>
              )}

              {/* 12. Black Gold VIP Frame - Black gold with VIP crown */}
              {(activeFrame?.frameDesign === 'black-gold-vip' || activeFrame?.frameDesign === 'black-gold') && (
                <g>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#fbbf24" strokeWidth="4.5" />
                  <circle cx="60" cy="60" r="47" fill="none" stroke="#09090b" strokeWidth="3" />
                  {/* Golden VIP Crown on Top */}
                  <path d="M44 9 L52 2 L60 7 L68 2 L76 9 L72 15 L48 15 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.4" />
                  <circle cx="52" cy="6" r="1.8" fill="#ef4444" />
                  <circle cx="60" cy="4" r="2.2" fill="#38bdf8" />
                  <circle cx="68" cy="6" r="1.8" fill="#ef4444" />
                  {/* "VIP" Emblem Banner Below */}
                  <rect x="46" y="104" width="28" height="12" rx="4" fill="#09090b" stroke="#fbbf24" strokeWidth="1.2" />
                  <text x="60" y="113" textAnchor="middle" fill="#fbbf24" fontSize="8" fontWeight="900" fontFamily="sans-serif">VIP</text>
                  {/* Golden Studs */}
                  <polygon points="6,60 13,64 13,56" fill="#fbbf24" />
                  <polygon points="114,60 107,64 107,56" fill="#fbbf24" />
                </g>
              )}

              {/* Default fallback */}
              {!activeFrame?.frameDesign && (
                <g>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#f59e0b" strokeWidth="3.5" />
                  <path d="M47 11 L52 3 L60 8 L68 3 L73 11 Z" fill="#fde047" stroke="#fffbeb" strokeWidth="0.9" />
                </g>
              )}
            </svg>

            {/* Diamond / Sparkle Accent */}
            {(isDiamond || isCute) && (
              <Sparkles
                className="w-3.5 h-3.5 absolute -top-1 -right-1 animate-pulse pointer-events-none"
                style={{ color: isIce ? '#a5f3fc' : isCute ? '#f9a8d4' : '#fde047' }}
              />
            )}
          </div>
        )}
      </div>

      {/* Luxury Vehicle displayed neatly below DP */}
      {showVehicleBelow && activeVehicle && (
        <div
          className={
            rawFrameImageSrc
              ? 'mt-3 sm:mt-4 relative z-20'
              : 'relative z-20'
          }
        >
          <LuxuryVehicleBadge
            vehicleItem={activeVehicle}
            compact={size === 'xs' || size === 'sm'}
          />
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel || 'Edit DP or preview frame'}
        className="group relative inline-flex flex-col items-center overflow-visible focus:outline-none cursor-pointer"
      >
        {avatarContent}
      </button>
    );
  }

  return avatarContent;
};

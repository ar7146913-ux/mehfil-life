import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Coins, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLevelPerks } from '../../data/levelSystemData';
import { ROOM_GIFTS, RoomGift } from '../../data/roomGiftsData';

interface GiftOverlayPayload {
  item?: RoomGift;
  sender?: string;
  senderAvatar?: string;
  recipient?: string;
  quantity?: number;
  isPreview?: boolean;
  comboCount?: number;
}

interface FullscreenGiftOverlayProps {
  gift: GiftOverlayPayload | null;
  muted?: boolean;
  onClose: () => void;
}

export const FullscreenGiftOverlay: React.FC<FullscreenGiftOverlayProps> = ({
  gift,
  muted = false,
  onClose,
}) => {
  const { roomGifts, user } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCloseRef = useRef(onClose);
  const [localMuted, setLocalMuted] = useState<boolean>(muted);
  const [blockedAutoplayUnmuted, setBlockedAutoplayUnmuted] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const catalog = roomGifts.length > 0 ? roomGifts : ROOM_GIFTS;
  const catalogMatch = gift?.item ? catalog.find((g) => g.id === gift.item?.id) : undefined;
  const item = gift?.item
    ? catalogMatch
      ? { ...gift.item, ...catalogMatch }
      : gift.item
    : undefined;
  const videoSrc = !videoFailed ? item?.videoUrl : undefined;
  const effectScale = getLevelPerks(user.level || 1).giftEffectScale;

  useEffect(() => {
    setLocalMuted(muted);
    setBlockedAutoplayUnmuted(false);
    setVideoFailed(false);
  }, [gift, muted]);

  useEffect(() => {
    if (!gift || !item) return;

    if (!videoSrc) {
      // Non-video gift (image / animated effect / video fallback): play full screen for 5 seconds minimum
      const duration = Math.max(5000, item.durationMs || 5000);
      const timer = setTimeout(() => {
        onCloseRef.current();
      }, duration);
      return () => clearTimeout(timer);
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.currentTime = 0;
    videoEl.muted = Boolean(muted);

    const tryPlay = async () => {
      try {
        await videoEl.play();
      } catch {
        videoEl.muted = true;
        setLocalMuted(true);
        setBlockedAutoplayUnmuted(true);
        try {
          await videoEl.play();
        } catch {
          setVideoFailed(true);
        }
      }
    };

    void tryPlay();

    const safetyTimeout = setTimeout(() => {
      onCloseRef.current();
    }, 38000);

    return () => clearTimeout(safetyTimeout);
  }, [gift, videoSrc, muted]);

  if (!gift || !item) return null;

  const toggleSound = () => {
    const nextMuted = !localMuted;
    setLocalMuted(nextMuted);
    setBlockedAutoplayUnmuted(false);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current.paused) {
        void videoRef.current.play();
      }
    }
  };

  const visualArtwork = item.imageUrl || item.thumbnailUrl;

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} Fullscreen Gift`}
      onClick={() => {
        if (blockedAutoplayUnmuted && videoRef.current) {
          videoRef.current.muted = false;
          setLocalMuted(false);
          setBlockedAutoplayUnmuted(false);
        }
      }}
    >
      {videoSrc ? (
        <video
          ref={videoRef}
          src={videoSrc}
          preload="auto"
          playsInline
          autoPlay
          muted={localMuted}
          onEnded={() => onCloseRef.current()}
          onError={() => setVideoFailed(true)}
          className="w-full h-full max-h-screen object-contain"
        />
      ) : (
        /* Fullscreen 5-Second Animated Gift Showcase for Image / Effect Gifts */
        <div className="relative w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#021a14] via-[#040f19] to-black">
          {/* Northern Lights radial energy */}
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.6, 1.35 * effectScale, 1.15 * effectScale], opacity: [0, 0.9, 0.65] }}
            transition={{ duration: 4.8, ease: 'easeOut' }}
            className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-emerald-500/30 via-amber-400/25 to-cyan-400/30 blur-3xl"
          />

          {/* Orbiting sparkle particles */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 80, x: (i - 2.5) * 45, scale: 0.5 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: [-40, -160 - i * 18],
                scale: [0.6, 1.25, 0.8],
              }}
              transition={{ duration: 3.6, delay: i * 0.25, repeat: 1 }}
              className="pointer-events-none absolute text-2xl sm:text-3xl"
            >
              {i % 2 === 0 ? '✨' : '🪙'}
            </motion.span>
          ))}

          {/* Centerpiece Gift Card */}
          <motion.div
            initial={{ scale: 0.35, opacity: 0, y: 40 }}
            animate={{ scale: [0.35, 1.1 * effectScale, 1 * effectScale], opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center gap-4"
          >
            <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-[36px] bg-gradient-to-br from-amber-400/20 via-emerald-500/15 to-amber-500/25 border-2 border-amber-300/60 shadow-[0_0_60px_rgba(251,191,36,0.45)] flex items-center justify-center overflow-hidden p-4">
              {visualArtwork ? (
                <img
                  src={visualArtwork}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
                />
              ) : (
                <span className="text-8xl sm:text-9xl leading-none drop-shadow-2xl">
                  {item.icon}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {gift.sender || 'User'} → {gift.recipient || 'Host'}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-lg">
                {item.name} {(gift.quantity || 1) > 1 ? `x${gift.quantity}` : ''}
              </h2>
              <div className="inline-flex items-center gap-1.5 font-mono text-lg font-extrabold text-amber-300">
                <Coins className="w-5 h-5 text-amber-400" />
                <span>{(item.price * (gift.quantity || 1)).toLocaleString()} Coins</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Top Sender + Gift Info Bar (Always Above Video/Effect) */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-amber-400/45 shadow-xl max-w-[75%]">
          {gift.senderAvatar ? (
            <img
              src={gift.senderAvatar}
              alt={gift.sender || 'Sender'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-amber-300 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0">
              {(gift.sender || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate">
              {gift.sender || 'User'} <span className="text-amber-300">→</span>{' '}
              {gift.recipient || 'Host'}
            </div>
            <div className="text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1">
              <Coins className="w-3 h-3 shrink-0" />
              <span>
                {item.name}
                {(gift.quantity || 1) > 1 ? ` x${gift.quantity}` : ''} ·{' '}
                {(item.price * (gift.quantity || 1)).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {videoSrc && (
            <button
              type="button"
              onClick={toggleSound}
              aria-label={localMuted ? 'Unmute gift audio' : 'Mute gift audio'}
              className="min-h-[38px] px-3 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-md"
            >
              {localMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-300" />
                  <span>{blockedAutoplayUnmuted ? 'Tap for Sound' : 'Muted'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-300" />
                  <span>Sound On</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close gift animation"
            className="w-9 h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-white flex items-center justify-center backdrop-blur-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

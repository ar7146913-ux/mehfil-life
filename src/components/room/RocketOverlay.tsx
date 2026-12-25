import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Flame, Rocket, Sparkles, Trophy, User, X } from 'lucide-react';
import { RocketBroadcast } from '../../types/app';
import { playRocketLaunchSound } from '../../utils/soundEffects';

interface RocketOverlayProps {
  broadcast: RocketBroadcast | null;
  muted?: boolean;
  onClose: () => void;
}

export const RocketOverlay: React.FC<RocketOverlayProps> = ({
  broadcast,
  muted = false,
  onClose,
}) => {
  useEffect(() => {
    if (!broadcast) return;
    playRocketLaunchSound(muted);
    // Stay visible for MINIMUM 10 seconds as requested
    const t = setTimeout(onClose, 10500);
    return () => clearTimeout(t);
  }, [broadcast, muted, onClose]);

  const goldParticles = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: 8 + ((i * 33) % 84),
    delay: (i % 8) * 0.12,
    size: i % 3 === 0 ? 'text-2xl' : 'text-base',
    glyph: i % 4 === 0 ? '✨' : i % 4 === 1 ? '🔥' : i % 4 === 2 ? '🪙' : '🌟',
  }));

  const smokeClouds = Array.from({ length: 16 }, (_, i) => ({
    id: i,
    offsetX: (i % 2 === 0 ? -1 : 1) * (18 + (i % 6) * 16),
    delay: i * 0.08,
  }));

  return (
    <AnimatePresence>
      {broadcast && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] overflow-hidden bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center select-none p-4 pointer-events-auto"
        >
          {/* Radial golden launch flare */}
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.8, 1.5, 1.2], opacity: [0.4, 0.8, 0.45] }}
            transition={{ duration: 3.2, repeat: Infinity }}
            className="absolute bottom-0 w-[550px] h-[550px] rounded-full bg-gradient-to-t from-amber-500/50 via-orange-500/30 to-transparent blur-3xl pointer-events-none"
          />

          {/* Falling / Rising Golden Particles */}
          {goldParticles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ y: '95vh', opacity: 0, scale: 0.4 }}
              animate={{ y: '-15vh', opacity: [0, 1, 1, 0], scale: [0.6, 1.3, 0.7] }}
              transition={{ duration: 4.5, delay: p.delay, ease: 'easeOut' }}
              style={{ left: `${p.left}%` }}
              className={`absolute ${p.size} pointer-events-none z-10`}
            >
              {p.glyph}
            </motion.div>
          ))}

          {/* Big Fire + Smoke Trail Plume Clouds */}
          {smokeClouds.map((s) => (
            <motion.div
              key={s.id}
              initial={{ y: '90vh', x: s.offsetX, scale: 0.3, opacity: 0.8 }}
              animate={{ y: '30vh', x: s.offsetX * 2.4, scale: 2.8, opacity: 0 }}
              transition={{ duration: 4.2, delay: s.delay, ease: 'easeOut' }}
              className="absolute w-32 h-32 rounded-full bg-amber-300/30 blur-3xl pointer-events-none"
            />
          ))}

          {/* Giant Rocket Flying from Bottom to Top Inside Room (Visible for 10s) */}
          <motion.div
            initial={{ y: '92vh', scale: 0.9 }}
            animate={{ y: '-92vh', scale: [0.95, 1.2, 1.05] }}
            transition={{ duration: 9.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex flex-col items-center pointer-events-none"
          >
            {/* Sender Name + LV badge on rocket */}
            <div className="mb-3 px-4 py-1.5 rounded-2xl bg-slate-950/90 border border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.8)] flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-300" />
              <span className="font-display font-black text-sm text-amber-300 gold-3d-text">
                {broadcast.senderName}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">
                {broadcast.rocketName.includes('LV.') ? broadcast.rocketName.slice(0, 4) : 'LV.6'}
              </span>
            </div>

            <div className="relative w-36 h-36 rounded-full bg-gradient-to-b from-amber-300 via-yellow-500 to-orange-600 p-1.5 shadow-[0_0_65px_rgba(251,191,36,1)] flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-slate-950/90 border border-amber-200/70 flex flex-col items-center justify-center">
                <Rocket className="w-16 h-16 text-amber-300 -rotate-45 drop-shadow-[0_0_20px_rgba(251,191,36,0.9)]" />
              </div>
              <Sparkles className="w-7 h-7 text-yellow-200 absolute -top-2 -right-2 animate-pulse" />
            </div>

            {/* Big Fire + Smoke Exhaust Trail */}
            <motion.div
              animate={{ scaleY: [0.95, 1.45, 1.1], opacity: [0.9, 1, 0.95] }}
              transition={{ duration: 0.2, repeat: Infinity }}
              className="w-20 h-36 -mt-2 rounded-b-full bg-gradient-to-b from-yellow-200 via-orange-500 to-rose-600/0 blur-[3px] flex flex-col items-center pt-2"
            >
              <Flame className="w-12 h-12 text-yellow-100 animate-pulse" />
              <div className="w-8 h-16 bg-white/40 blur-md rounded-full mt-1" />
            </motion.div>
          </motion.div>

          {/* Fuel Hard Marker Bar below rocket */}
          <div className="absolute bottom-28 z-30 w-full max-w-sm px-4">
            <div className="rounded-2xl bg-slate-950/90 border border-amber-400/40 p-3 space-y-1.5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                <span className="flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>Fuel Hard Marker Bar</span>
                </span>
                <span className="font-mono">100% SUPERCHARGED</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2.5 p-0.5 border border-amber-400/30">
                <div className="bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 h-full rounded-full w-full shadow-[0_0_12px_#f59e0b]" />
              </div>
            </div>
          </div>

          {/* Below: 4 Small Boxes: TOP1, TOP2, TOP3, IN ROOM */}
          <div className="absolute bottom-4 z-30 w-full max-w-lg px-3 grid grid-cols-4 gap-2">
            
            {/* TOP 1 Box */}
            <div className="rounded-xl p-2 bg-slate-900/95 border border-amber-400/60 text-center space-y-0.5 shadow-lg">
              <div className="text-[9px] font-black uppercase text-amber-400">🏆 TOP 1</div>
              <div className="text-[11px] font-bold text-white truncate">Shahbaz</div>
              <div className="text-[9px] font-mono font-bold text-amber-300">50M 🪙</div>
            </div>

            {/* TOP 2 Box */}
            <div className="rounded-xl p-2 bg-slate-900/95 border border-slate-300/50 text-center space-y-0.5 shadow-lg">
              <div className="text-[9px] font-black uppercase text-slate-300">🥈 TOP 2</div>
              <div className="text-[11px] font-bold text-white truncate">Aliza</div>
              <div className="text-[9px] font-mono font-bold text-amber-300">25M 🪙</div>
            </div>

            {/* TOP 3 Box */}
            <div className="rounded-xl p-2 bg-slate-900/95 border border-orange-500/50 text-center space-y-0.5 shadow-lg">
              <div className="text-[9px] font-black uppercase text-orange-400">🥉 TOP 3</div>
              <div className="text-[11px] font-bold text-white truncate">Bilal</div>
              <div className="text-[9px] font-mono font-bold text-amber-300">10M 🪙</div>
            </div>

            {/* IN ROOM Box */}
            <div className="rounded-xl p-2 bg-slate-900/95 border border-teal-400/50 text-center space-y-0.5 shadow-lg">
              <div className="text-[9px] font-black uppercase text-teal-300">🚀 IN ROOM</div>
              <div className="text-[11px] font-bold text-white truncate">{broadcast.senderName}</div>
              <div className="text-[9px] font-mono font-bold text-amber-300">{broadcast.price.toLocaleString()} 🪙</div>
            </div>

          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close Rocket Animation"
            className="absolute top-4 right-4 z-40 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

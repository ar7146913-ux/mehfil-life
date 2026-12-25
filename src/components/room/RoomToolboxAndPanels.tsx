import React, { useState } from 'react';
import {
  AudioLines,
  Backpack,
  Eraser,
  Gamepad2,
  Lock,
  Music,
  Palette,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  EMOJI_PACKS,
  LUCKY_GAMES_LIST,
  PARTY_GAMES_LIST,
  ROOM_TOOLS_LIST,
} from '../../data/roomGiftsData';

interface EmojiPanelProps {
  open: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
}

export const EmojiPanelModal: React.FC<EmojiPanelProps> = ({ open, onClose, onSelectEmoji }) => {
  const { user, showToast } = useApp();
  const [packId, setPackId] = useState<string>('normal');

  if (!open) return null;

  const activePack = EMOJI_PACKS.find((p) => p.id === packId) || EMOJI_PACKS[0];

  const isPackUnlocked = (id: string) => {
    if (id === 'normal') return true;
    if (user.isOwner) return true;
    if (id === 'vip') return user.vipLevel > 0 || user.svipLevel > 0;
    if (id === 'm2') return user.hasM2;
    if (id === 'svip') return user.svipLevel > 0;
    if (id === 'cp') return Boolean(user.cpPartner);
    if (id === 'family') return user.familyLevel > 0;
    return false;
  };

  const unlocked = isPackUnlocked(activePack.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-slate-900/95 backdrop-blur-md text-white rounded-t-3xl border-t border-teal-500/30 p-4 space-y-3 pb-safe"
      >
        {/* Category Horizontal Line */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {EMOJI_PACKS.map((p) => {
              const ok = isPackUnlocked(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => setPackId(p.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    packId === p.id
                      ? 'bg-teal-500 text-white'
                      : 'bg-white/10 text-teal-100/80'
                  }`}
                >
                  {!ok && <Lock className="w-3 h-3 text-amber-300" />}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Line-wise Scrolling Emojis */}
        {!unlocked ? (
          <div className="py-8 text-center space-y-2 rounded-2xl bg-white/5 border border-white/10">
            <Lock className="w-7 h-7 text-amber-300 mx-auto" />
            <div className="text-xs font-bold text-white">{activePack.label} Emojis Locked</div>
            <p className="text-[11px] text-teal-200/80">
              {activePack.unlockRequirement || 'Locked until unlocked'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1 opacity-40 text-2xl">
              {activePack.emojis.slice(0, 6).map((em, idx) => (
                <span key={idx}>{em}</span>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto py-2 px-1 no-scrollbar">
            {activePack.emojis.map((em) => (
              <button
                key={em}
                onClick={() => {
                  onSelectEmoji(em);
                  onClose();
                }}
                className="w-12 h-12 rounded-2xl bg-white/10 hover:bg-teal-500/40 text-2xl flex items-center justify-center shrink-0 transition-transform active:scale-110"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {!unlocked && (
          <button
            onClick={() => showToast(activePack.unlockRequirement || 'Unlock requirement not met')}
            className="w-full h-10 rounded-xl bg-amber-400/20 text-amber-300 text-xs font-semibold border border-amber-400/30"
          >
            {activePack.unlockRequirement}
          </button>
        )}
      </div>
    </div>
  );
};

interface ToolboxModalProps {
  open: boolean;
  onClose: () => void;
  onToolAction: (action: string) => void;
  onGameSelect: (gameName: string) => void;
}

export const RoomToolboxModal: React.FC<ToolboxModalProps> = ({
  open,
  onClose,
  onToolAction,
  onGameSelect,
}) => {
  if (!open) return null;

  const getToolIcon = (name: string) => {
    switch (name) {
      case 'My Themes':
        return <Palette className="w-5 h-5 text-amber-300" />;
      case 'Voice FX':
        return <AudioLines className="w-5 h-5 text-emerald-300" />;
      case 'Music':
        return <Music className="w-5 h-5 text-teal-300" />;
      case 'Store':
        return <ShoppingBag className="w-5 h-5 text-amber-300" />;
      case 'Effect':
        return <Sparkles className="w-5 h-5 text-cyan-300" />;
      case 'My Items':
        return <Backpack className="w-5 h-5 text-emerald-300" />;
      case 'Clean Chat':
        return <Eraser className="w-5 h-5 text-rose-300" />;
      case 'Activity':
        return <Trophy className="w-5 h-5 text-amber-300" />;
      default:
        return <Palette className="w-5 h-5 text-teal-300" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-slate-900 text-white rounded-t-3xl border-t border-teal-500/30 p-5 space-y-5 max-h-[82vh] overflow-y-auto pb-safe"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">Room Toolbox</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lucky Games */}
        <section className="space-y-2.5">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" />
            <span>Lucky Games</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {LUCKY_GAMES_LIST.map((game) => (
              <button
                key={game}
                onClick={() => onGameSelect(game)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-center space-y-1 transition-colors"
              >
                <div className="w-8 h-8 mx-auto rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-sm font-bold">
                  🎰
                </div>
                <div className="text-[10px] font-semibold text-white truncate">{game}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Party Game */}
        <section className="space-y-2.5">
          <div className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
            <Swords className="w-4 h-4" />
            <span>Party Game</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {PARTY_GAMES_LIST.map((pg) => (
              <button
                key={pg}
                onClick={() => onGameSelect(pg)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-center space-y-1 transition-colors"
              >
                <div className="w-8 h-8 mx-auto rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center text-sm font-bold">
                  🎲
                </div>
                <div className="text-[10px] font-semibold text-white truncate">{pg}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Tools */}
        <section className="space-y-2.5">
          <div className="text-xs font-bold text-slate-300">Tools</div>
          <div className="grid grid-cols-4 gap-2">
            {ROOM_TOOLS_LIST.map((tool) => (
              <button
                key={tool}
                onClick={() => onToolAction(tool)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex flex-col items-center gap-1.5 transition-colors"
              >
                {getToolIcon(tool)}
                <span className="text-[11px] font-semibold text-white truncate max-w-full">
                  {tool}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

import React from 'react';
import { Crown, Palette, Sparkles, Check, X } from 'lucide-react';
import { RoomTheme } from '../../data/roomGiftsData';
import { useApp } from '../../context/AppContext';

interface MyThemesModalProps {
  open: boolean;
  activeThemeId: string;
  onSelectTheme: (themeId: string) => void;
  onClose: () => void;
}

export const MyThemesModal: React.FC<MyThemesModalProps> = ({
  open,
  activeThemeId,
  onSelectTheme,
  onClose,
}) => {
  const { showToast, allThemes } = useApp();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="My Themes Gallery"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#04241c] via-[#061816] to-slate-950 text-white border border-emerald-400/40 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-400/20 to-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                <span>My Themes (مائے تھیمز)</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-extrabold text-amber-300 uppercase">
                  {allThemes.length} Themes
                </span>
              </h2>
              <p className="text-xs text-emerald-200/80">
                Mehfil-e-Live exclusive gorgeous room themes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Themes"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Themes Grid */}
        <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-xs text-teal-100 flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              Tap any theme below to instantly transform your live room background with Northern Lights aurora and glowing ambient lighting.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allThemes.map((t: RoomTheme, index: number) => {
              const active =
                t.id === activeThemeId ||
                (activeThemeId === 'aurora' && t.id === 'northern-lights') ||
                (activeThemeId === 'golden' && t.id === 'royal-gold-palace');
              // Assign rich luxury icons & themes motifs
              const icons = ['✨', '🦁', '🌹', '🌿', '⚡', '👑', '💎', '🔥', '🌌', '🌊', '🌸', '🔮'];
              const icon = icons[index % icons.length];
              return (
                <button
                  key={`${t.id}-${index}`}
                  type="button"
                  onClick={() => {
                    onSelectTheme(t.id);
                    showToast(`✨ Applied Mehfil Life Theme: ${t.name}`);
                  }}
                  className={`rounded-2xl p-4 text-left border-2 transition-all relative overflow-hidden bg-gradient-to-br ${t.gradient} ${
                    active
                      ? 'border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.45)] scale-[1.02]'
                      : 'border-white/20 hover:border-amber-300/60 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full blur-2xl pointer-events-none" style={{ backgroundColor: t.auroraA }} />

                  <div className="relative z-10 space-y-2">
                    {/* Top Branding: Mehfil Life Theme • محفل لائف تھیمز */}
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                      <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                        <span>🛡️ Mehfil Life Theme</span>
                        <span className="opacity-60">•</span>
                        <span className="font-urdu text-[10px]">محفل لائف تھیم</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-[9px] font-extrabold text-amber-300 uppercase">
                        {t.badge}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2 pt-0.5">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base">{icon}</span>
                          <span className="font-display font-black text-sm text-white tracking-tight">
                            {t.name}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-amber-200/90 font-sans mt-0.5">
                          {t.urduName}
                        </div>
                        <div className="text-[11px] text-slate-300/90 mt-1 line-clamp-1">
                          {t.description}
                        </div>
                      </div>

                      {active ? (
                        <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-bold flex items-center justify-center shadow shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-300 bg-white/10 px-2.5 py-1 rounded-md shrink-0">
                          Apply
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

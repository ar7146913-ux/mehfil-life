import React, { useState } from 'react';
import { Headphones, Mic, Sliders, Sparkles, Volume2, X } from 'lucide-react';
import {
  ROOM_SFX_ITEMS,
  RoomSfxId,
  VOICE_EFFECT_PRESETS,
  VoiceEffectPresetId,
} from '../../utils/voiceEffectsEngine';

interface VoiceEffectsModalProps {
  open: boolean;
  activePreset: VoiceEffectPresetId;
  effectIntensity: number;
  micMonitorOn: boolean;
  myMuted: boolean;
  onSelectPreset: (preset: VoiceEffectPresetId) => void;
  onChangeIntensity: (value: number) => void;
  onToggleMonitor: () => void;
  onPlaySfx: (sfxId: RoomSfxId) => void;
  onClose: () => void;
}

export const VoiceEffectsModal: React.FC<VoiceEffectsModalProps> = ({
  open,
  activePreset,
  effectIntensity,
  micMonitorOn,
  myMuted,
  onSelectPreset,
  onChangeIntensity,
  onToggleMonitor,
  onPlaySfx,
  onClose,
}) => {
  const [tab, setTab] = useState<'voice' | 'sfx'>('voice');

  if (!open) return null;

  const currentPreset =
    VOICE_EFFECT_PRESETS.find((p) => p.id === activePreset) || VOICE_EFFECT_PRESETS[0];

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Voice Effects and Soundboard"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#04241c] via-[#061816] to-slate-950 text-white border border-emerald-400/35 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-lg">
              {currentPreset.icon}
            </div>
            <div>
              <h2 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <span>Voice Effects &amp; SFX</span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-extrabold">
                  {currentPreset.badge}
                </span>
              </h2>
              <p className="text-[11px] text-emerald-200/80">
                Active: {currentPreset.name} ({currentPreset.urduLabel})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Voice Effects"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 pt-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('voice')}
            className={`flex-1 min-h-[38px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition-colors ${
              tab === 'voice'
                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice Changer (آواز)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('sfx')}
            className={`flex-1 min-h-[38px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition-colors ${
              tab === 'sfx'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Room SFX (ساؤنڈ)</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {tab === 'voice' ? (
            <>
              {/* Live Monitor + Intensity */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Headphones className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Hear My Voice (اپنی آواز سنیں)</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {myMuted
                        ? 'Turn Mic On or test directly in headphones'
                        : 'Live audio effect applies directly on room mic'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleMonitor}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold border shrink-0 transition-colors ${
                      micMonitorOn
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    }`}
                  >
                    {micMonitorOn ? 'Monitor ON' : 'Test Mic'}
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold flex items-center gap-1">
                      <Sliders className="w-3 h-3 text-amber-300" />
                      <span>Echo / Effect Strength</span>
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      {Math.round(effectIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={effectIntensity}
                    onChange={(e) => onChangeIntensity(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* 8 Voice Presets Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {VOICE_EFFECT_PRESETS.map((preset) => {
                  const active = preset.id === activePreset;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`rounded-2xl p-3 text-left border transition-all bg-gradient-to-br ${preset.accent} ${
                        active
                          ? 'ring-2 ring-amber-400 scale-[1.01] shadow-lg'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-2xl leading-none">{preset.icon}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase ${
                            active
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-black/35 text-white/80'
                          }`}
                        >
                          {active ? 'ACTIVE' : preset.badge}
                        </span>
                      </div>
                      <div className="mt-2 font-display font-extrabold text-xs text-white truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-amber-200/90 font-semibold truncate">
                        {preset.urduLabel}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-300/85 line-clamp-1">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Tap any button to play live sound effects for all members in this room!
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {ROOM_SFX_ITEMS.map((sfx) => (
                  <button
                    key={sfx.id}
                    type="button"
                    onClick={() => onPlaySfx(sfx.id)}
                    className={`rounded-2xl p-3.5 text-left border bg-gradient-to-br ${sfx.color} hover:brightness-110 active:scale-95 transition-all flex items-center gap-3`}
                  >
                    <span className="text-3xl leading-none shrink-0">{sfx.emoji}</span>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-xs text-white truncate">
                        {sfx.label}
                      </div>
                      <div className="text-[11px] text-emerald-200/90 font-semibold truncate">
                        {sfx.urdu}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

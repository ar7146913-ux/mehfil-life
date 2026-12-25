import React, { useState } from 'react';
import { Award, Lock, Star, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MEDALS_LIST } from '../../data/mehfilData';
import { MedalItem } from '../../types/app';
import { SubPageHeader } from './SubPageHeader';

export const MedalPage: React.FC = () => {
  const { user } = useApp();
  const [tab, setTab] = useState<'achievement' | 'gift' | 'activity'>('achievement');
  const [selectedMedal, setSelectedMedal] = useState<MedalItem | null>(null);

  const filtered = MEDALS_LIST.filter((m) => m.category === tab);

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <SubPageHeader title="Medal Wall" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Current Medal Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-800 text-white p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
              <Award className="w-7 h-7 text-amber-300" />
            </div>
            <div>
              <div className="text-xs text-teal-100 font-medium">Current Medal</div>
              <div className="font-display text-lg font-bold mt-0.5">None Equipped</div>
              <div className="text-xs text-teal-100/90 tabular-nums mt-0.5">
                Obtained Medal {user.obtainedMedals}
              </div>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <div className="font-display text-3xl font-extrabold">{user.obtainedMedals}</div>
            <div className="text-[11px] text-teal-200">/ {MEDALS_LIST.length} Total</div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl max-w-md">
          {(
            [
              { id: 'achievement', label: 'Achievement' },
              { id: 'gift', label: 'Gift' },
              { id: 'activity', label: 'Activity' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Medals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((medal) => (
            <button
              key={medal.id}
              onClick={() => setSelectedMedal(medal)}
              className="rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-4 text-center flex flex-col items-center gap-2.5 transition-all"
            >
              <div className="relative w-18 h-18 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-amber-400/70 animate-frame-spin pointer-events-none" />
                <div
                  className={`relative w-16 h-16 rounded-2xl bg-gradient-to-br ${medal.accent} flex items-center justify-center text-white shadow-lg border border-white/30 animate-neon-glow`}
                >
                  <Award className="w-8 h-8 drop-shadow" />
                  {medal.locked && (
                    <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-slate-900 border-2 border-amber-300/80 flex items-center justify-center">
                      <Lock className="w-3 h-3 text-amber-300" />
                    </span>
                  )}
                </div>
              </div>

              <div className="font-bold text-xs text-slate-900 leading-snug">{medal.name}</div>

              {/* 0 Stars */}
              <div className="flex items-center gap-0.5">
                {Array.from({ length: medal.maxStars }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < medal.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {medal.stars} Stars · Locked
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Medal Detail Sheet */}
      {selectedMedal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4 text-center">
            <div className="flex justify-end">
              <button
                onClick={() => setSelectedMedal(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div
              className={`w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${selectedMedal.accent} flex items-center justify-center text-white`}
            >
              <Award className="w-10 h-10" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">{selectedMedal.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{selectedMedal.description}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
              <span className="font-semibold block text-slate-900 mb-0.5">Unlock Condition</span>
              {selectedMedal.requirement}
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              Current Progress: {selectedMedal.stars} / {selectedMedal.maxStars} Stars (Locked)
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

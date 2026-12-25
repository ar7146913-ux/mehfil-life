import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Car,
  Check,
  Crown,
  Frame,
  Hash,
  HelpCircle,
  Image,
  Lock,
  Mic,
  Search,
  Sparkles,
  Table2,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  EXP_EARNING_RULES,
  getLevelProgress,
  getRewardRowForLevel,
  getTotalExpForLevel,
  PER_LEVEL_EXP_BANDS,
  PROFILE_BACKGROUNDS,
  TOTAL_EXP_MILESTONES,
} from '../../data/levelSystemData';
import {
  CUSTOM_ID_CARDS,
  ENTRANCE_EFFECTS,
  LEVEL_FRAMES,
  LEVEL_MEDALS,
  LEVEL_VEHICLES,
  OPENING_PAGES,
} from '../../data/mehfilData';
import { MehfilLevelBadge } from '../OfficialBadges';
import { SubPageHeader } from './SubPageHeader';

type LevelSectionTab =
  | 'badges'
  | 'medal'
  | 'frame'
  | 'vehicle'
  | 'custom-id'
  | 'profile-bg'
  | 'opening'
  | 'entrance'
  | 'rewards-table';

const formatExpNumber = (val: number): string => {
  if (val < 10000) return String(val);
  return val.toLocaleString();
};

export const LevelPage: React.FC = () => {
  const { user, useCustomId, setProfileBackground, showToast } = useApp();
  const [sectionTab, setSectionTab] = useState<LevelSectionTab>('badges');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [levelSearch, setLevelSearch] = useState('');
  const [previewOpening, setPreviewOpening] = useState<{ name: string; minLevel: number } | null>(null);
  const [previewEntrance, setPreviewEntrance] = useState<{ name: string; minLevel: number; accent: string } | null>(
    null
  );

  const stats = useMemo(() => getLevelProgress(user.exp), [user.exp]);

  const badgeLevels = useMemo(() => {
    return Array.from({ length: 200 }, (_, idx) => idx + 1);
  }, []);

  const rewardTableRows = useMemo(() => {
    const rows = Array.from({ length: 200 }, (_, idx) => getRewardRowForLevel(idx + 1));
    const q = levelSearch.trim();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        `lv${r.level}`.includes(q.toLowerCase()) ||
        String(r.level) === q ||
        r.frame.toLowerCase().includes(q.toLowerCase()) ||
        r.vehicle.toLowerCase().includes(q.toLowerCase()) ||
        r.medal.toLowerCase().includes(q.toLowerCase())
    );
  }, [levelSearch]);

  const sectionButtons: { id: LevelSectionTab; label: string }[] = [
    { id: 'badges', label: 'Level Badges' },
    { id: 'medal', label: 'Medal' },
    { id: 'frame', label: 'Frame' },
    { id: 'vehicle', label: 'Vehicle' },
    { id: 'custom-id', label: 'Custom ID' },
    { id: 'profile-bg', label: 'Profile Background' },
    { id: 'opening', label: 'Opening Page' },
    { id: 'entrance', label: 'Entrance' },
    { id: 'rewards-table', label: 'Level Rewards Table' },
  ];

  const activeBg =
    PROFILE_BACKGROUNDS.find((b) => b.id === user.profileBackground) || PROFILE_BACKGROUNDS[0];

  const canUseCustomId = (cardId: string): boolean => {
    if (cardId === 'cid-7') return user.level >= 10 || user.svipLevel >= 1;
    if (cardId === 'cid-6-7') return user.level >= 30 || user.svipLevel >= 3;
    if (cardId === 'cid-5-7') return user.level >= 60 || user.svipLevel >= 5;
    if (cardId === 'cid-4-7') return user.level >= 100 || user.svipLevel >= 7;
    if (cardId === 'cid-3-7') return user.level >= 150 || user.svipLevel >= 7;
    return false;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader
        title="My Level"
        rightAction={
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="min-h-[40px] px-3 rounded-xl bg-teal-50 text-teal-700 text-xs font-semibold flex items-center gap-1"
          >
            <HelpCircle className="w-4 h-4" />
            <span>How to upgrade</span>
          </button>
        }
      />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* User Level Summary Card */}
        <div className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 text-white p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-extrabold">
                Lv{stats.level}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold">Lv{stats.level}</span>
                  <MehfilLevelBadge level={stats.level} />
                </div>
                <div className="text-xs text-teal-100 tabular-nums font-semibold">
                  {formatExpNumber(stats.currentExp)} / {formatExpNumber(stats.nextLevelTarget)} Coins
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors shrink-0"
            >
              How to upgrade
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-teal-100 tabular-nums">
              <span>
                Need {formatExpNumber(stats.needToNext)} Coins to reach Lv{Math.min(200, stats.level + 1)}
              </span>
              <span className="font-bold text-amber-300">{stats.percent}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stats.percent}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"
              />
            </div>
          </div>
        </div>

        {/* View Level Rewards Table Button */}
        <div className="flex items-center justify-end">
          <button
            onClick={() => setSectionTab('rewards-table')}
            className="min-h-[40px] px-3.5 rounded-xl bg-white border border-teal-200 text-teal-700 hover:bg-teal-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Table2 className="w-4 h-4" />
            <span>View Level Rewards Table</span>
          </button>
        </div>

        {/* Sub-section Selector */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {sectionButtons.map((s) => (
            <button
              key={s.id}
              onClick={() => setSectionTab(s.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                sectionTab === s.id
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Section 1: Level Badges Lv1 - Lv200 */}
        {sectionTab === 'badges' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-500 flex items-center justify-between">
              <span>Showing Level 1 – 200 Badges</span>
              <span className="font-semibold text-teal-700">Your Level: Lv{stats.level}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2.5">
              {badgeLevels.map((lv) => {
                const unlocked = stats.level >= lv;
                const reqCoins = getTotalExpForLevel(lv);
                return (
                  <button
                    key={lv}
                    onClick={() =>
                      showToast(
                        unlocked
                          ? `Lv${lv} Badge unlocked!`
                          : `Lv${lv} Badge requires ${reqCoins.toLocaleString()} Coins`
                      )
                    }
                    className={`rounded-2xl bg-white border p-3 text-center space-y-1.5 transition-all ${
                      unlocked
                        ? 'border-teal-400 shadow-xs'
                        : 'border-slate-200 opacity-85 hover:border-teal-300'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center font-display font-extrabold text-xs text-white relative shadow-md border border-white/30 ${
                        lv >= 130
                          ? 'bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-700 animate-neon-glow'
                          : 'bg-gradient-to-br from-teal-400 via-teal-600 to-emerald-800'
                      } ${!unlocked ? 'grayscale-[25%]' : ''}`}
                    >
                      Lv{lv}
                      {!unlocked && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-900 border border-amber-300/60 flex items-center justify-center">
                          <Lock className="w-2.5 h-2.5 text-amber-300" />
                        </span>
                      )}
                    </div>
                    <div className="flex justify-center">
                      <MehfilLevelBadge level={lv} compact />
                    </div>
                    <div className="text-[10px] font-mono font-bold text-slate-700 truncate">
                      {reqCoins >= 10000000 ? `${(reqCoins / 10000000).toFixed(0)} Cr` : `${(reqCoins / 100000).toFixed(0)} Lakh`} Coins
                    </div>
                    <div
                      className={`text-[10px] font-semibold ${
                        unlocked ? 'text-emerald-600 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 2: Medal (Lv10 - Lv200 Medal) */}
        {sectionTab === 'medal' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {LEVEL_MEDALS.map((m) => {
              const unlocked = stats.level >= m.minLevel;
              return (
                <button
                  key={m.id}
                  onClick={() =>
                    showToast(
                      unlocked
                        ? `${m.name} unlocked!`
                        : `${m.name} unlocks at Lv${m.minLevel} (${getTotalExpForLevel(m.minLevel).toLocaleString()} Coins)`
                    )
                  }
                  className="rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-4 text-center space-y-2 transition-colors"
                >
                  <div
                    className={`w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br ${m.accent} flex items-center justify-center text-white relative ${
                      !unlocked ? 'opacity-75' : ''
                    }`}
                  >
                    <Award className="w-7 h-7" />
                    {!unlocked && (
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center">
                        <Lock className="w-3 h-3 text-white" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-900">{m.name}</div>
                  <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    {unlocked ? (
                      <span className="text-emerald-600 font-semibold">Unlocked</span>
                    ) : (
                      <span>Locked · Lv{m.minLevel}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 3: Frame */}
        {sectionTab === 'frame' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {LEVEL_FRAMES.map((frame) => {
              const unlocked = stats.level >= frame.minLevel;
              const statusText = unlocked
                ? 'Unlocked'
                : frame.state === 'expired'
                  ? 'Expired'
                  : 'Locked';
              return (
                <button
                  key={frame.id}
                  onClick={() =>
                    showToast(
                      unlocked
                        ? `${frame.name} is unlocked!`
                        : frame.state === 'expired'
                          ? `${frame.name} status: Expired`
                          : `${frame.name} unlocks at Lv${frame.minLevel}`
                    )
                  }
                  className="rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-4 text-center space-y-2.5 transition-colors"
                >
                  <div className="relative w-18 h-18 mx-auto flex items-center justify-center">
                    <div
                      className={`absolute inset-0 rounded-full border-2 border-dashed ${
                        frame.minLevel >= 105 ? 'border-amber-400' : 'border-teal-400/70'
                      } animate-frame-spin pointer-events-none`}
                    />
                    <div
                      className={`relative w-16 h-16 rounded-full bg-gradient-to-br ${frame.accent} p-1 flex items-center justify-center shadow-lg animate-neon-glow`}
                    >
                      <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center border border-white/25">
                        <Frame className="w-6 h-6 text-amber-300" />
                      </div>
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute -top-0.5 -right-0.5 animate-pulse" />
                      {!unlocked && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-slate-900 border border-amber-300/60 flex items-center justify-center">
                          <Lock className="w-3 h-3 text-amber-300" />
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{frame.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Lv{frame.minLevel} ·{' '}
                      <span
                        className={
                          unlocked
                            ? 'text-emerald-600 font-semibold'
                            : frame.state === 'expired'
                              ? 'text-rose-600 font-semibold'
                              : 'text-slate-500'
                        }
                      >
                        {statusText}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 4: Vehicle */}
        {sectionTab === 'vehicle' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {LEVEL_VEHICLES.map((veh) => {
              const unlocked = stats.level >= veh.minLevel;
              return (
                <button
                  key={veh.id}
                  onClick={() =>
                    showToast(
                      unlocked
                        ? `${veh.name} unlocked!`
                        : `${veh.name} unlocks at Lv${veh.minLevel}`
                    )
                  }
                  className="rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-4 text-center space-y-2.5 transition-colors"
                >
                  <div
                    className={`w-16 h-12 mx-auto rounded-2xl bg-gradient-to-br ${veh.accent} flex items-center justify-center text-white relative shadow-lg border border-amber-300/40 animate-float-3d`}
                  >
                    <Car className="w-6 h-6 drop-shadow" />
                    {!unlocked && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-900 border border-amber-300/60 flex items-center justify-center">
                        <Lock className="w-3 h-3 text-amber-300" />
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{veh.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Lv{veh.minLevel} ·{' '}
                      <span className={unlocked ? 'text-emerald-600 font-semibold' : 'text-slate-500'}>
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 5: Custom ID */}
        {sectionTab === 'custom-id' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CUSTOM_ID_CARDS.map((card) => {
              const eligible = canUseCustomId(card.id);
              const isApplied = user.activeCustomId === card.samplePattern;
              return (
                <div
                  key={card.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700">
                      <Hash className="w-3.5 h-3.5" />
                      <span>{card.digitsLabel}</span>
                    </div>
                    <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                      ID: {card.samplePattern}
                    </div>
                    <div className="text-[11px] text-slate-500">{card.requirement}</div>
                  </div>
                  <button
                    onClick={() => {
                      if (!eligible) {
                        showToast(`Locked: requires ${card.requirement}`);
                        return;
                      }
                      useCustomId(card.samplePattern);
                    }}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors shrink-0 flex items-center gap-1 ${
                      isApplied
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : eligible
                          ? 'bg-teal-600 hover:bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {!eligible && <Lock className="w-3 h-3" />}
                    <span>{isApplied ? 'Used' : eligible ? 'Use' : 'Locked'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Section 6: Customize Profile Background */}
        {sectionTab === 'profile-bg' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 max-w-xl">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Customize profile background
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preview and equip unlocked level profile backgrounds.
                </p>
              </div>
              <div className={`rounded-2xl border p-6 text-center space-y-3 transition-all ${activeBg.previewClass}`}>
                <div className="w-16 h-16 mx-auto rounded-full bg-white/90 border border-slate-200 flex items-center justify-center">
                  <User className="w-7 h-7 text-slate-400" />
                </div>
                <div>
                  <div className="text-sm font-bold">
                    {user.nickname ? user.nickname : 'No Name'}
                  </div>
                  <div className="text-xs opacity-75 font-mono tabular-nums">
                    {user.userId ? `ID: ${user.userId}` : 'ID: No ID data'} · Lv{stats.level}
                  </div>
                </div>
                <div className="text-[11px] font-semibold opacity-80">
                  Active Background: {activeBg.name}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROFILE_BACKGROUNDS.map((bg) => {
                  const unlocked = stats.level >= bg.minLevel;
                  const selected = user.profileBackground === bg.id;
                  return (
                    <button
                      key={bg.id}
                      onClick={() => {
                        if (!unlocked) {
                          showToast(`${bg.name} unlocks at Lv${bg.minLevel}`);
                          return;
                        }
                        setProfileBackground(bg.id);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all ${
                        selected
                          ? 'border-teal-600 bg-teal-50/70'
                          : 'border-slate-200 bg-white hover:border-teal-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl border shrink-0 flex items-center justify-center ${bg.previewClass}`}>
                          <Image className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{bg.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {bg.minLevel === 0 ? 'Default' : `Unlocks Lv${bg.minLevel}`}
                          </div>
                        </div>
                      </div>
                      {selected ? (
                        <Check className="w-4 h-4 text-teal-600 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Section 7: Opening Page (Lv80 - Lv200 Golden Opening Covers) */}
        {sectionTab === 'opening' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-500">
              Lv80 to Lv200 Golden Opening Covers · Tap any cover to preview
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {OPENING_PAGES.map((op) => {
                const unlocked = stats.level >= op.minLevel;
                return (
                  <button
                    key={op.id}
                    onClick={() => setPreviewOpening({ name: op.name, minLevel: op.minLevel })}
                    className="rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-600 to-amber-900 text-white p-4 space-y-2 shadow-lg border border-amber-200/50 animate-neon-glow text-left hover:scale-[1.03] transition-transform"
                  >
                    <div className="flex items-center justify-between">
                      <Crown className="w-6 h-6 text-amber-100 drop-shadow" />
                      {!unlocked && <Lock className="w-4 h-4 text-amber-100/80" />}
                    </div>
                    <div className="font-display font-extrabold text-xs gold-3d-text">{op.name}</div>
                    <div className="text-[11px] text-amber-100">
                      3D Golden Opening · {unlocked ? 'Unlocked' : 'Locked'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 8: Entrance (Lv0 - Lv200 Entrance Effects) */}
        {sectionTab === 'entrance' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ENTRANCE_EFFECTS.map((ent) => {
              const unlocked = stats.level >= ent.minLevel;
              return (
                <button
                  key={ent.id}
                  onClick={() =>
                    setPreviewEntrance({ name: ent.name, minLevel: ent.minLevel, accent: ent.accent })
                  }
                  className="rounded-2xl bg-white border border-slate-200 hover:border-teal-400 p-4 space-y-2 text-left transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ent.accent} text-white flex items-center justify-center`}
                    >
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      ▶ Play
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">{ent.name}</div>
                  <div className="text-[11px] text-slate-500 flex items-center justify-between">
                    {unlocked ? (
                      <span className="text-emerald-600 font-semibold">
                        {ent.minLevel === 0 ? 'Unlocked (Default)' : 'Unlocked'}
                      </span>
                    ) : (
                      <span>Unlocks at Lv{ent.minLevel}</span>
                    )}
                    {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 9: Level Rewards Table (Lv1 - Lv200) */}
        {sectionTab === 'rewards-table' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Level Rewards Table (Level 1 – 200)
                </h3>
                <p className="text-xs text-slate-500">
                  Every level unlocks a Frame, Vehicle, Medal, Entrance, Opening, and Special ID.
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={levelSearch}
                  onChange={(e) => setLevelSearch(e.target.value)}
                  placeholder="Filter level or reward..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <th className="py-3 px-3">Level</th>
                    <th className="py-3 px-3">Total Coins</th>
                    <th className="py-3 px-3">Frame</th>
                    <th className="py-3 px-3">Vehicle</th>
                    <th className="py-3 px-3">Medal</th>
                    <th className="py-3 px-3">Entrance</th>
                    <th className="py-3 px-3">Opening</th>
                    <th className="py-3 px-3">Special ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {rewardTableRows.map((row) => {
                    const unlocked = stats.level >= row.level;
                    return (
                      <tr key={row.level} className={unlocked ? 'bg-teal-50/40' : 'hover:bg-slate-50'}>
                        <td className="py-2.5 px-3 font-bold whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] ${
                              unlocked
                                ? 'bg-emerald-100 text-emerald-800'
                                : row.level >= 130
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Lv{row.level}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 tabular-nums whitespace-nowrap">
                          {row.totalExp.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 font-medium">{row.frame}</td>
                        <td className="py-2.5 px-3 text-slate-800 font-medium">{row.vehicle}</td>
                        <td className="py-2.5 px-3 text-slate-700">{row.medal}</td>
                        <td className="py-2.5 px-3 text-slate-700">{row.entrance}</td>
                        <td className="py-2.5 px-3 text-amber-700 font-medium">{row.opening}</td>
                        <td className="py-2.5 px-3 text-teal-700 font-semibold">{row.specialId}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* How to Upgrade Popup (Exact Part 2 Rules & EXP Milestones) */}
      {showUpgradeModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowUpgradeModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[86vh] overflow-y-auto space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">How to upgrade Level</h3>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* EXP Earning Rules */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                How to Earn EXP
              </div>
              {EXP_EARNING_RULES.map((rule) => (
                <div
                  key={rule.id}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      {rule.id === 'stay-mic' && <Mic className="w-3.5 h-3.5 text-teal-600" />}
                      {rule.title}
                    </span>
                    <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-lg">
                      {rule.rate}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{rule.detail}</p>
                </div>
              ))}
            </div>

            {/* Total EXP Needed Table */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Total EXP Needed
              </div>
              <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                {TOTAL_EXP_MILESTONES.map((m) => (
                  <div
                    key={m.level}
                    className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white"
                  >
                    <span className="font-bold text-slate-900">Lv{m.level}</span>
                    <span className="font-mono font-bold text-teal-700 tabular-nums">
                      {m.totalExp.toLocaleString()} EXP
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Per Level EXP Table */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Per Level EXP
              </div>
              <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                {PER_LEVEL_EXP_BANDS.map((b) => (
                  <div
                    key={b.range}
                    className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-amber-50/30"
                  >
                    <span className="font-bold text-slate-900">{b.range}</span>
                    <span className="font-mono font-semibold text-amber-800 tabular-nums">
                      {b.expPerLevel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Golden Opening Page Preview Modal */}
      <AnimatePresence>
        {previewOpening && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewOpening(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-600 to-amber-900 text-white p-6 text-center space-y-4 shadow-2xl border border-amber-200/40"
            >
              <Crown className="w-12 h-12 text-amber-100 mx-auto" />
              <div className="font-display text-xl font-extrabold">{previewOpening.name}</div>
              <p className="text-xs text-amber-100">
                Golden Opening Cover unlocks at Lv{previewOpening.minLevel} (Requires{' '}
                {getTotalExpForLevel(previewOpening.minLevel).toLocaleString()} total EXP).
              </p>
              <button
                onClick={() => setPreviewOpening(null)}
                className="w-full h-11 rounded-xl bg-white text-amber-900 text-xs font-bold"
              >
                Close Preview
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Entrance Effect Preview Modal */}
      <AnimatePresence>
        {previewEntrance && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewEntrance(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ x: -80, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 80, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl bg-gradient-to-r ${previewEntrance.accent} text-white p-6 text-center space-y-3 shadow-2xl border border-white/25`}
            >
              <Sparkles className="w-10 h-10 text-amber-200 mx-auto" />
              <div className="font-display text-lg font-extrabold">{previewEntrance.name}</div>
              <p className="text-xs text-white/90">
                {stats.level >= previewEntrance.minLevel
                  ? 'Active & ready when you enter a live voice room!'
                  : `Unlocks at Lv${previewEntrance.minLevel} (${getTotalExpForLevel(
                      previewEntrance.minLevel
                    ).toLocaleString()} total EXP).`}
              </p>
              <button
                onClick={() => setPreviewEntrance(null)}
                className="w-full h-10 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

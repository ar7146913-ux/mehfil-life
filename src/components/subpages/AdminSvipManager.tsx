import React, { useEffect, useState } from 'react';
import { Award, Car, Coins, Crown, Frame, Gift, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useApp, DEFAULT_ADMIN_SVIP_CONFIG } from '../../context/AppContext';
import { LEVEL_VEHICLES, SVIP_TIERS } from '../../data/mehfilData';
import { AdminSVIPTierConfig } from '../../types/app';
import { normalizeCloudinaryFrameUrl } from '../../utils/cloudinaryUrl';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';

export const AdminSvipManager: React.FC = () => {
  const {
    user,
    allFrames,
    roomGifts,
    adminSvipConfig,
    saveAdminSvipTierConfig,
    simulateSvipDowngrade,
  } = useApp();

  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  const tierDef = SVIP_TIERS.find((t) => t.level === selectedLevel) || SVIP_TIERS[0];
  const currentConfig: AdminSVIPTierConfig = {
    ...(DEFAULT_ADMIN_SVIP_CONFIG[selectedLevel] || {}),
    ...(adminSvipConfig[selectedLevel] || {}),
  };

  const [draft, setDraft] = useState<AdminSVIPTierConfig>(currentConfig);

  useEffect(() => {
    setDraft({
      ...(DEFAULT_ADMIN_SVIP_CONFIG[selectedLevel] || {}),
      ...(adminSvipConfig[selectedLevel] || {}),
    });
  }, [selectedLevel, adminSvipConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalizedFrame = draft.frameUrl?.trim()
        ? normalizeCloudinaryFrameUrl(draft.frameUrl.trim())?.mediaUrl || draft.frameUrl.trim()
        : undefined;
      await saveAdminSvipTierConfig(selectedLevel, {
        ...draft,
        frameUrl: normalizedFrame,
        coinsRewardNum: Math.max(0, Math.floor(Number(draft.coinsRewardNum) || 0)),
        requiredPoints: Math.max(0, Math.floor(Number(draft.requiredPoints) || tierDef.requiredPoints)),
        giftPriceCoins: Math.max(0, Math.floor(Number(draft.giftPriceCoins) || 0)),
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedFrameObj = allFrames.find((f) => f.id === draft.frameId);
  const previewFrameItem = draft.frameUrl
    ? {
        id: `svip-${selectedLevel}-preview`,
        name: draft.frameName || `SVIP ${selectedLevel} Frame`,
        kind: 'frame' as const,
        category: 'Royal' as const,
        priceCoins: 0,
        durationDays: 30,
        effectStyle: 'golden-shine' as const,
        frameImageUrl: normalizeCloudinaryFrameUrl(draft.frameUrl)?.mediaUrl || draft.frameUrl,
        accentGradient: 'from-amber-300 via-yellow-400 to-amber-600',
        borderHex: '#f59e0b',
        description: 'Custom SVIP frame',
      }
    : selectedFrameObj || null;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 border border-amber-400/40 p-5 text-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" />
              <span>SVIP 1–7 Dynamic Control</span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-extrabold mt-0.5">
              Custom Frames, VIP Entry &amp; SVIP Gifts Manager
            </h3>
            <p className="text-[11px] text-teal-100/80 mt-0.5">
              Har SVIP (1 se 7 tak) ka alag frame, alag entry/vehicle, alag gift, alag title aur medal apni marzi se change karein.
            </p>
          </div>
          <div className="text-[11px] font-bold bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-amber-200">
            Strictly SVIP 1–7 Only
          </div>
        </div>

        {/* Tier Selector */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-1">
          {SVIP_TIERS.map((t) => {
            const active = t.level === selectedLevel;
            return (
              <button
                key={t.level}
                type="button"
                onClick={() => setSelectedLevel(t.level)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 border transition-all ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                    : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                }`}
              >
                {t.animalEmoji} SVIP {t.level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Editor Card */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white border border-slate-200 p-5 space-y-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-4">
            <LuxuryAvatarWithFrame
              avatarUrl={user.avatarUrl}
              fallbackName={user.nickname || 'SVIP'}
              frameItem={previewFrameItem}
              size="md"
              darkBackdrop={false}
              showVehicleBelow={false}
            />
            <div>
              <div className="font-display font-extrabold text-base text-slate-900">
                SVIP {selectedLevel} · {tierDef.animal}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {tierDef.perks.privilegesCount} Privileges · Daily Treasure x{tierDef.perks.dailyTreasureMultiplier}
                {selectedLevel >= 4 ? ' · Mystery User Included' : ''}
                {selectedLevel === 6 ? ' · Mic Skin & Room List Border' : ''}
                {selectedLevel === 7 ? ' · EXP*130% & 5-Digit ID & Unban *1' : ''}
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : `Save SVIP ${selectedLevel}`}</span>
          </button>
        </div>

        {/* Core Identity Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              SVIP Title
            </label>
            <input
              type="text"
              value={draft.title || ''}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder={`SVIP ${selectedLevel} Title`}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-teal-600" />
              SVIP Medal Name
            </label>
            <input
              type="text"
              value={draft.medalName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, medalName: e.target.value }))}
              placeholder={`SVIP ${selectedLevel} Medal`}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              Coins Reward
            </label>
            <input
              type="number"
              min={0}
              value={draft.coinsRewardNum ?? 0}
              onChange={(e) => setDraft((p) => ({ ...p, coinsRewardNum: Number(e.target.value) }))}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700">
              Required Monthly Points
            </label>
            <input
              type="number"
              min={0}
              value={draft.requiredPoints ?? tierDef.requiredPoints}
              onChange={(e) => setDraft((p) => ({ ...p, requiredPoints: Number(e.target.value) }))}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums"
            />
          </div>
        </div>

        {/* 1. Custom Frame Selector */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <Frame className="w-4 h-4 text-teal-600" />
            <span>SVIP {selectedLevel} Frame (Apni marzi se select ya URL lagayein)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={draft.frameId || ''}
              onChange={(e) => {
                const picked = allFrames.find((f) => f.id === e.target.value);
                setDraft((p) => ({
                  ...p,
                  frameId: e.target.value,
                  frameName: picked?.name || p.frameName,
                  frameUrl: picked?.frameImageUrl || '',
                }));
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="">-- Choose Frame --</option>
              {allFrames.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.category})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draft.frameName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, frameName: e.target.value }))}
              placeholder="Custom Frame Name"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <input
              type="url"
              value={draft.frameUrl || ''}
              onChange={(e) => setDraft((p) => ({ ...p, frameUrl: e.target.value }))}
              placeholder="Optional Frame Image / Cloudinary URL"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>
        </div>

        {/* 2. Custom VIP Entry / Vehicle Selector */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <Car className="w-4 h-4 text-amber-600" />
            <span>SVIP {selectedLevel} VIP Entry / Vehicle</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={draft.vehicleId || ''}
              onChange={(e) => {
                const picked = LEVEL_VEHICLES.find((v) => v.id === e.target.value);
                setDraft((p) => ({
                  ...p,
                  vehicleId: e.target.value,
                  vehicleName: picked?.name || p.vehicleName,
                }));
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="">-- Choose Vehicle / Entry --</option>
              {LEVEL_VEHICLES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} (Lv{v.minLevel})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draft.vehicleName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, vehicleName: e.target.value }))}
              placeholder="Custom Vehicle / Entry Name"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <input
              type="url"
              value={draft.vehicleUrl || ''}
              onChange={(e) => setDraft((p) => ({ ...p, vehicleUrl: e.target.value }))}
              placeholder="Optional Entry Media URL"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>
        </div>

        {/* 3. Custom SVIP Gift Selector */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-rose-500" />
            <span>SVIP {selectedLevel} Gift (Apni marzi se gift set karein)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={draft.giftId || ''}
              onChange={(e) => {
                const picked = roomGifts.find((g) => g.id === e.target.value);
                setDraft((p) => ({
                  ...p,
                  giftId: e.target.value,
                  giftName: picked?.name || p.giftName,
                  giftIcon: picked?.icon || p.giftIcon,
                  giftPriceCoins: picked?.price ?? p.giftPriceCoins,
                }));
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="">-- Choose Gift --</option>
              {roomGifts.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.icon} {g.name} ({g.price.toLocaleString()})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draft.giftName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, giftName: e.target.value }))}
              placeholder="Custom Gift Name"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <input
              type="text"
              value={draft.giftIcon || ''}
              onChange={(e) => setDraft((p) => ({ ...p, giftIcon: e.target.value }))}
              placeholder="Emoji (e.g. 🎁)"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <input
              type="number"
              min={0}
              value={draft.giftPriceCoins ?? 0}
              onChange={(e) => setDraft((p) => ({ ...p, giftPriceCoins: Number(e.target.value) }))}
              placeholder="Gift Price Coins"
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white tabular-nums"
            />
          </div>
        </div>
      </form>

      {/* Automatic Monthly Downgrade Engine Status */}
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 leading-relaxed">
            <div className="font-extrabold">Automatic Monthly Downgrade System (Active)</div>
            <div>
              User 1 month mein jitni purchasing karega usi hisab se SVIP lagegi. Agar next month purchasing / upgrade nahi hui to har mahine 1 level automatically kam hoga (Example: SVIP 6 → SVIP 5 → SVIP 4 → SVIP 3...).
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={simulateSvipDowngrade}
          className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Test 1-Month Downgrade</span>
        </button>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Coins,
  Crown,
  Frame,
  Ghost,
  Gift,
  LayoutGrid,
  Lock,
  MessageSquare,
  Radio,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useApp, DEFAULT_ADMIN_SVIP_CONFIG } from '../../context/AppContext';
import { SVIP_ALL_PRIVILEGES, SVIP_TIERS } from '../../data/mehfilData';
import { normalizeCloudinaryFrameUrl } from '../../utils/cloudinaryUrl';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';
import { SubPageHeader } from './SubPageHeader';

const VIP_TIERS = [
  { level: 1, name: 'VIP 1', badge: 'Bronze Crest', price: '1,000 Coins/mo', perks: ['VIP Name Tag', 'Room Priority Entry', 'VIP Emoji Pack'] },
  { level: 2, name: 'VIP 2', badge: 'Silver Crest', price: '3,000 Coins/mo', perks: ['Silver Chat Bubble', 'Custom Profile Aura', 'VIP Emoji Pack'] },
  { level: 3, name: 'VIP 3', badge: 'Teal Crest', price: '8,000 Coins/mo', perks: ['VIP 3 Frame', 'Entrance Banner', 'Mic Ring Effect'] },
  { level: 4, name: 'VIP 4', badge: 'Sapphire Crown', price: '20,000 Coins/mo', perks: ['Create Customized Gifts', 'VIP 4 Ride', 'Hidden Visitor Mode'] },
  { level: 5, name: 'VIP 5', badge: 'Emerald Crown', price: '50,000 Coins/mo', perks: ['Create Customized Gifts', 'VIP 5 Ride', 'Room Kick Protection'] },
  { level: 6, name: 'VIP 6', badge: 'Amber Crown', price: '100,000 Coins/mo', perks: ['Golden Nameplate', 'VIP 6 Luxury Frame', 'Exclusive Support'] },
  { level: 7, name: 'VIP 7', badge: 'Royal Sovereign', price: '250,000 Coins/mo', perks: ['VIP 7 Imperial Ride', 'All VIP Emojis', 'Priority Jackpot'] },
];

const formatPoints = (val: number): string => {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(val % 1_000_000_000 === 0 ? 0 : 1)}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(val % 1_000 === 0 ? 0 : 0)}K`;
  return val.toLocaleString();
};

export const SvipPage: React.FC = () => {
  const {
    user,
    allFrames,
    adminSvipConfig,
    claimSvipDailyTreasure,
    toggleMysteryUser,
    openSubPage,
    showToast,
  } = useApp();
  const [section, setSection] = useState<'svip' | 'vip' | 'm2'>('svip');
  const [selectedLevel, setSelectedLevel] = useState<number>(
    Math.min(7, Math.max(1, user.svipLevel || 1))
  );
  const [selectedVip, setSelectedVip] = useState<number>(1);

  const tier = SVIP_TIERS.find((t) => t.level === selectedLevel) || SVIP_TIERS[0];
  const vipTier = VIP_TIERS.find((v) => v.level === selectedVip) || VIP_TIERS[0];

  const cfg = {
    ...(DEFAULT_ADMIN_SVIP_CONFIG[selectedLevel] || {}),
    ...(adminSvipConfig[selectedLevel] || {}),
  };

  const reqPoints = cfg.requiredPoints ?? tier.requiredPoints;
  const rewardCoins = cfg.coinsRewardNum ?? tier.perks.coinsRewardNum;
  const titleLabel = cfg.title || tier.perks.title;
  const medalLabel = cfg.medalName || tier.perks.medal;
  const frameLabel = cfg.frameName || tier.perks.frame;
  const vehicleLabel = cfg.vehicleName || tier.perks.vehicle;
  const giftLabel = cfg.giftName || tier.perks.customGiftName || `SVIP ${selectedLevel} Gift`;
  const giftIcon = cfg.giftIcon || '🎁';

  const frameItemForPreview = cfg.frameUrl
    ? {
        id: `svip-prev-${selectedLevel}`,
        name: frameLabel,
        kind: 'frame' as const,
        category: 'Royal' as const,
        priceCoins: 0,
        durationDays: 30,
        effectStyle: 'golden-shine' as const,
        frameImageUrl: normalizeCloudinaryFrameUrl(cfg.frameUrl)?.mediaUrl || cfg.frameUrl,
        accentGradient: 'from-amber-300 via-yellow-400 to-amber-600',
        borderHex: '#f59e0b',
        description: 'SVIP Frame',
      }
    : allFrames.find((f) => f.id === (cfg.frameId || tier.perks.customFrameId)) || null;

  const progressPct = Math.min(100, Math.round((Math.max(0, user.svipPoints) / Math.max(1, reqPoints)) * 100));
  const daysLeft = user.svipMonthExpiry
    ? Math.max(0, Math.ceil((user.svipMonthExpiry - Date.now()) / (24 * 60 * 60 * 1000)))
    : 30;

  const tierIdentityItems = [
    { label: 'Coins Reward', value: `${formatPoints(rewardCoins)} Coins`, icon: <Coins className="w-4 h-4" /> },
    { label: 'SVIP Title', value: titleLabel, icon: <Crown className="w-4 h-4" /> },
    { label: 'SVIP Medal', value: medalLabel, icon: <Award className="w-4 h-4" /> },
    { label: 'Daily Treasure', value: tier.perks.dailyTreasure, icon: <Gift className="w-4 h-4" /> },
    { label: 'SVIP Frame', value: frameLabel, icon: <Frame className="w-4 h-4" /> },
    { label: 'Room Card', value: tier.perks.roomCard, icon: <LayoutGrid className="w-4 h-4" /> },
    { label: 'Room Chat Bubble', value: tier.perks.chatBubble, icon: <MessageSquare className="w-4 h-4" /> },
    { label: 'Mic Wave', value: tier.perks.micWave, icon: <Radio className="w-4 h-4" /> },
    { label: 'VIP Entry / Vehicle', value: vehicleLabel, icon: <Car className="w-4 h-4" /> },
    { label: 'SVIP Exclusive Gift', value: `${giftIcon} ${giftLabel}`, icon: <Sparkles className="w-4 h-4" /> },
    ...(selectedLevel >= 6
      ? [
          { label: 'Mic Skin', value: `SVIP ${selectedLevel} Gold Mic Skin`, icon: <Radio className="w-4 h-4" /> },
          { label: 'Room List Border', value: `SVIP ${selectedLevel} Animated Border`, icon: <Shield className="w-4 h-4" /> },
        ]
      : []),
  ];

  // Filter cumulative privileges unlocked up to selectedLevel
  const tierPrivileges = SVIP_ALL_PRIVILEGES.filter((p) => p.minLevel <= selectedLevel);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="VIP · M2 · SVIP Center" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Top Mode Switcher: SVIP 1-7, VIP 1-7, M2 */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl max-w-md">
          <button
            onClick={() => setSection('svip')}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
              section === 'svip' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            SVIP 1–7
          </button>
          <button
            onClick={() => setSection('vip')}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
              section === 'vip' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            VIP 1–7
          </button>
          <button
            onClick={() => setSection('m2')}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
              section === 'm2' ? 'bg-white text-cyan-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            M2
          </button>
        </div>

        {section === 'svip' && (
          <>
            {/* Tier Selector strictly SVIP 1 to SVIP 7 */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {SVIP_TIERS.map((t) => {
                const active = t.level === selectedLevel;
                return (
                  <button
                    key={t.level}
                    onClick={() => setSelectedLevel(t.level)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 border ${
                      active
                        ? t.isGoldenTier
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white border-amber-500 shadow-sm'
                          : 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {t.animalEmoji} {t.name}
                  </button>
                );
              })}
            </div>

            {/* Hero Showcase with Dynamic Frame Preview */}
            <div
              className={`rounded-3xl bg-gradient-to-br ${tier.themeColor} text-white p-6 shadow-sm space-y-4`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <LuxuryAvatarWithFrame
                    avatarUrl={user.avatarUrl}
                    fallbackName={user.nickname || 'SVIP'}
                    frameItem={frameItemForPreview}
                    size="md"
                    showVehicleBelow={false}
                  />
                  <div>
                    <div className="text-xs font-semibold text-white/80">
                      {tier.isGoldenTier ? 'Golden Sovereign Tier' : 'SVIP Exclusive Tier'}
                    </div>
                    <h2 className="font-display text-2xl font-extrabold mt-0.5">
                      {titleLabel}
                    </h2>
                    <div className="text-xs text-white/85 mt-1 tabular-nums">
                      Requires <strong>{formatPoints(reqPoints)}</strong> ({reqPoints.toLocaleString()}) Monthly Points
                    </div>
                  </div>
                </div>

                <div className="bg-black/25 rounded-2xl px-4 py-3 text-xs space-y-1 shrink-0">
                  <div className="font-extrabold text-amber-300">
                    {user.svipLevel > 0 ? `Current: SVIP ${user.svipLevel}` : "You don't have SVIP"}
                  </div>
                  <div className="text-white/90 tabular-nums">
                    Points: {formatPoints(user.svipPoints)} / {formatPoints(reqPoints)}
                  </div>
                  {user.svipLevel > 0 && (
                    <div className="text-[11px] text-teal-200">
                      Monthly cycle: {daysLeft} days left
                    </div>
                  )}
                </div>
              </div>

              {/* Monthly Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full bg-black/30 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-teal-300 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-white/80">
                  <span>{progressPct}% toward SVIP {selectedLevel}</span>
                  <span>
                    {selectedLevel === 7 ? 'EXP*130% Speed up' : selectedLevel >= 2 ? 'EXP*120% Speed up' : 'Base EXP'}
                  </span>
                </div>
              </div>
            </div>

            {/* Mystery User Banner (SVIP 4+) */}
            {selectedLevel >= 4 && (
              <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 border border-purple-500/40 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/25 flex items-center justify-center shrink-0">
                    <Ghost className="w-5 h-5 text-purple-200" />
                  </div>
                  <div className="text-xs leading-relaxed">
                    <div className="font-extrabold text-amber-300">
                      Mystery User Mode (SVIP 4 se start)
                    </div>
                    <div className="text-purple-100/85 mt-0.5">
                      Mystery ON karein to aapka naam, photo, online status aur visit records kisi ko nazar nahi aayenge.
                    </div>
                  </div>
                </div>
                <button
                  onClick={toggleMysteryUser}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold shrink-0 transition-colors ${
                    user.isMysteryUser
                      ? 'bg-amber-400 text-slate-950'
                      : user.svipLevel >= 4 || user.isOwner
                        ? 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                        : 'bg-white/10 text-white/60 border border-white/10'
                  }`}
                >
                  {user.isMysteryUser ? 'Mystery ON ✓' : user.svipLevel >= 4 || user.isOwner ? 'Turn Mystery ON' : 'Unlock at SVIP 4'}
                </button>
              </div>
            )}

            {/* SVIP Identity & Rewards Grid */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {tier.name} Identity &amp; Rewards
                </h3>
                <button
                  onClick={() => claimSvipDailyTreasure(selectedLevel)}
                  className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors"
                >
                  Claim Daily Treasure x{tier.perks.dailyTreasureMultiplier}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {tierIdentityItems.map((perk) => (
                  <div
                    key={perk.label}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        tier.isGoldenTier ? 'bg-amber-50 text-amber-600' : 'bg-teal-50 text-teal-600'
                      }`}
                    >
                      {perk.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">{perk.label}</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5 truncate">{perk.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Privileges List (Exact 9 / 13 / 14 / 16 / 18 / 20 / 22) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {tier.name} Privileges ({tier.perks.privilegesCount})
                </h3>
                <span className="text-xs text-slate-500">
                  Includes SVIP 1–{selectedLevel} perks
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {tierPrivileges.map((priv) => {
                  const unlocked = user.svipLevel >= priv.minLevel || Boolean(user.isOwner);
                  return (
                    <div
                      key={priv.id}
                      className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
                        unlocked
                          ? 'bg-white border-teal-200'
                          : 'bg-white/70 border-slate-200'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          unlocked ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {unlocked ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">{priv.name}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            SVIP {priv.minLevel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {priv.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Automatic Monthly Downgrade Notice */}
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <RefreshCw className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed">
                <div className="font-extrabold">Automatic Monthly Downgrade System</div>
                <div className="mt-0.5">
                  Aap 1 month mein jitni purchasing karein ge, usi hisab se aapki SVIP lagegi. Agar next month purchasing / upgrade nahi hui to aapka SVIP har mahine automatically 1 level kam hoga (maslan: SVIP 6 → SVIP 5 → SVIP 4 → SVIP 3...).
                </div>
              </div>
            </div>

            {/* Bottom Status + Recharge CTA */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <div className="font-bold text-sm text-slate-900">
                  {user.svipLevel > 0 ? `SVIP ${user.svipLevel} Active` : "You don't have SVIP"}
                </div>
                <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                  This Month points {user.svipPoints.toLocaleString()} · Recharge coins to upgrade SVIP automatically
                </div>
              </div>
              <button
                onClick={() => openSubPage('wallet')}
                className="w-full sm:w-auto min-h-[44px] px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Recharge
              </button>
            </div>
          </>
        )}

        {section === 'vip' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {VIP_TIERS.map((v) => (
                <button
                  key={v.level}
                  onClick={() => setSelectedVip(v.level)}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border ${
                    selectedVip === v.level
                      ? 'bg-amber-400 text-slate-950 border-amber-400'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-amber-500 via-yellow-600 to-amber-800 text-white p-6 space-y-2">
              <div className="text-xs font-bold text-amber-100">
                Current Status: {user.vipLevel > 0 ? `VIP ${user.vipLevel}` : "You don't have VIP"}
              </div>
              <h2 className="font-display text-2xl font-extrabold">
                {vipTier.name} · {vipTier.badge}
              </h2>
              <div className="text-xs text-amber-100">{vipTier.price}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {vipTier.perks.map((p) => (
                <div key={p} className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-3">
                  <Crown className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="text-sm font-bold text-slate-900">{p}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => openSubPage('wallet')}
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
            >
              Recharge to Unlock {vipTier.name}
            </button>
          </div>
        )}

        {section === 'm2' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950 to-teal-950 text-white p-6 space-y-3 border border-cyan-400/30">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Sparkles className="w-4 h-4" />
                <span>M2 Exclusive Membership</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold">
                Mehfil M2 Prestige
              </h2>
              <p className="text-xs text-cyan-100/90">
                Status: {user.hasM2 ? 'M2 Active' : 'Locked (0 M2 Points)'} · Unlocks M2 Emoji Pack, M2 Entrance Aura, and Priority Room Seat Wave.
              </p>
              <button
                onClick={() =>
                  showToast(user.hasM2 ? 'M2 Prestige is active on your account' : 'M2 is granted by Owner or via Recharge events')
                }
                className="min-h-[42px] px-5 rounded-xl bg-cyan-400 text-slate-950 text-xs font-extrabold"
              >
                {user.hasM2 ? 'M2 Active' : 'Unlock M2'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

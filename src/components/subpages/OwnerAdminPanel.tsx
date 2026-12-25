import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Frame,
  Gamepad2,
  Gem,
  Gift,
  Link2,
  Lock,
  MessageSquare,
  Palette,
  Plus,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Store,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OWNER_USER_ID, isVerifiedOwnerIdentity } from '../../firebase';
import { LUXURY_CATEGORIES } from '../../data/luxuryCatalogData';
import { LEVEL_FRAMES, LEVEL_VEHICLES } from '../../data/mehfilData';
import { LiveRoom, LuxuryCategory, ManagedUser } from '../../types/app';
import { normalizeCloudinaryFrameUrl, normalizeCloudinaryUrl } from '../../utils/cloudinaryUrl';
import { LuxuryAvatarWithFrame } from '../LuxuryAvatarFrame';
import { GenderTag, getGoldenNameClass, RoleBadges } from '../OfficialBadges';
import { AdminOfflineCoins } from './AdminOfflineCoins';
import { AdminSvipManager } from './AdminSvipManager';
import { SubPageHeader } from './SubPageHeader';

type AdminTab =
  | 'offline-coins'
  | 'secret-studio'
  | 'svip-manager'
  | 'greedy-baby'
  | 'triple-seven'
  | 'orders'
  | 'users'
  | 'rooms'
  | 'recharges'
  | 'gifts'
  | 'reports'
  | 'resellers'
  | 'rate-setting'
  | 'host-approvals'
  | 'agencies'
  | 'apk-hosting';

export const OwnerAdminPanel: React.FC = () => {
  const {
    user,
    firebaseUser,
    goBack,
    rooms,
    managedUsers,
    recharges,
    orders,
    approveOrRejectOrder,
    giftsLog,
    reports,
    registerManagedUser,
    ownerToggleOfficial,
    ownerToggleOfficialHost,
    ownerToggleOfficialReseller,
    ownerGiveAssets,
    ownerModerateUser,
    ownerCreateOfficialRoom,
    resellerSellCoins,
    resolveReport,
    joinRoom,
    showToast,
    coinRatePkr,
    coinRateCoins,
    updateCoinRate,
    sellerTransactions,
    openSubPage,
    hostVerificationRequests,
    reviewHostVerification,
    agencies,
    removeHostFromAgency,
    ownerTakeReportAction,
    ownerGiveSellerCoinsByPkr,
    offlineCoinLogs,
    adminSellerTopups,
    sellerConfig,
    ownerUpdateSellerConfig,
    ownerSaveSellerRecord,
    roomGifts,
    customGifts,
    ownerCreateGift,
    ownerDeleteGift,
    ownerToggleGift,
    customFrames,
    ownerCreateFrame,
    ownerDeleteFrame,
    ownerToggleFrame,
    customThemes,
    ownerCreateTheme,
    ownerDeleteTheme,
    ownerToggleTheme,
    greedyBabyConfig,
    ownerFetchGreedyBabyConfig,
    ownerUpdateGreedyBabyConfig,
    tripleSevenConfig,
    ownerFetchTripleSevenConfig,
    ownerUpdateTripleSevenConfig,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('offline-coins');
  const [studioMode, setStudioMode] = useState<'gift' | 'frame' | 'theme'>('gift');
  const [newUserId, setNewUserId] = useState('');
  const [newUserName, setNewUserName] = useState('');

  // Owner Rate Setting Draft State
  const [ratePkrInput, setRatePkrInput] = useState(String(coinRatePkr));
  const [rateCoinsInput, setRateCoinsInput] = useState(String(coinRateCoins));

  // Give Assets Modal
  const [giftTargetId, setGiftTargetId] = useState<string | null>(null);
  const [giveCoinsInput, setGiveCoinsInput] = useState('10000');
  const [giveDiamondsInput, setGiveDiamondsInput] = useState('0');
  const [giveVipInput, setGiveVipInput] = useState<number>(0);
  const [giveSvipInput, setGiveSvipInput] = useState<number>(0);
  const [giveM2Input, setGiveM2Input] = useState<boolean>(false);
  const [giveItemId, setGiveItemId] = useState<string>('');

  // Official Room Creation
  const [officialRoomTitle, setOfficialRoomTitle] = useState('');
  const [officialRoomCat, setOfficialRoomCat] = useState<LiveRoom['category']>('popular');
  const [officialHostName, setOfficialHostName] = useState('');

  // Reseller / Admin Seller PKR Top-Up Form
  const [sellerTopupId, setSellerTopupId] = useState('');
  const [sellerTopupPkr, setSellerTopupPkr] = useState(String(sellerConfig.minSellerPkr || 84000));
  const [sellerTopupNote, setSellerTopupNote] = useState('');
  const [sellerBonusDraft, setSellerBonusDraft] = useState(String(sellerConfig.bonusPercent));
  const [sellerMinPkrDraft, setSellerMinPkrDraft] = useState(String(sellerConfig.minSellerPkr || 84000));
  const [savingSellerCfg, setSavingSellerCfg] = useState(false);
  const [editingSellerKey, setEditingSellerKey] = useState<string | null>(null);
  const [sellerDepositDraft, setSellerDepositDraft] = useState('0');
  const [sellerValidityDraft, setSellerValidityDraft] = useState<'30d' | 'permanent'>('30d');
  const [sellerNoteDraft, setSellerNoteDraft] = useState('');
  const [savingSellerRec, setSavingSellerRec] = useState(false);
  const [resellerTargetId, setResellerTargetId] = useState('');
  const [resellerCoinsAmount, setResellerCoinsAmount] = useState(String(coinRateCoins));
  const [agentBankNote, setAgentBankNote] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);

  // Admin Custom Gift Creator State
  const [giftNameDraft, setGiftNameDraft] = useState('');
  const [giftPriceDraft, setGiftPriceDraft] = useState('100000');
  const [giftCategoryDraft, setGiftCategoryDraft] = useState<'Royal' | 'Luxury' | 'Love' | 'Funny' | 'Festival' | 'Country'>('Royal');
  const [giftIconDraft, setGiftIconDraft] = useState('🎁');
  const [giftSubtitleDraft, setGiftSubtitleDraft] = useState('');
  const [giftCloudinaryUrlDraft, setGiftCloudinaryUrlDraft] = useState('');
  const [giftAnimFile, setGiftAnimFile] = useState<File | null>(null);
  const [giftAnimFileName, setGiftAnimFileName] = useState('');
  const [creatingGift, setCreatingGift] = useState(false);

  // Secret Studio: Add Frame State
  const [frameNameDraft, setFrameNameDraft] = useState('');
  const [framePriceDraft, setFramePriceDraft] = useState('250000');
  const [frameDaysDraft, setFrameDaysDraft] = useState('30');
  const [frameCategoryDraft, setFrameCategoryDraft] = useState<LuxuryCategory>('Royal');
  const [frameDescDraft, setFrameDescDraft] = useState('');
  const [frameCloudinaryUrlDraft, setFrameCloudinaryUrlDraft] = useState('');
  const [frameScaleDraft, setFrameScaleDraft] = useState('');
  const [uploadingFrameImg, setUploadingFrameImg] = useState(false);
  const [creatingFrame, setCreatingFrame] = useState(false);
  const frameImgInputRef = useRef<HTMLInputElement>(null);

  // Secret Studio: Add Theme State
  const [themeNameDraft, setThemeNameDraft] = useState('');
  const [themeUrduDraft, setThemeUrduDraft] = useState('');
  const [themePriceDraft, setThemePriceDraft] = useState('100000');
  const [themeBadgeDraft, setThemeBadgeDraft] = useState('PREMIUM');
  const [themeDescDraft, setThemeDescDraft] = useState('');
  const [themeCloudinaryUrlDraft, setThemeCloudinaryUrlDraft] = useState('');
  const [creatingTheme, setCreatingTheme] = useState(false);

  // Greedy Baby Owner Control State
  const [gbEnabledDraft, setGbEnabledDraft] = useState<boolean>(greedyBabyConfig.enabled);
  const [gbSecondsDraft, setGbSecondsDraft] = useState<number>(greedyBabyConfig.betSeconds || 30);
  const [gbNextModeDraft, setGbNextModeDraft] = useState<'random' | 'fruit' | 'savory' | 'item'>('random');
  const [gbNextItemDraft, setGbNextItemDraft] = useState<string>('apple');
  const [gbSaving, setGbSaving] = useState<boolean>(false);

  // Triple Seven Slot Owner Control State
  const [tsEnabledDraft, setTsEnabledDraft] = useState<boolean>(tripleSevenConfig.enabled);
  const [tsMinBetDraft, setTsMinBetDraft] = useState<number>(tripleSevenConfig.minBet || 100);
  const [tsMaxBetDraft, setTsMaxBetDraft] = useState<number>(tripleSevenConfig.maxBet || 100000);
  const [tsWinRateDraft, setTsWinRateDraft] = useState<number>(38);
  const [tsSaving, setTsSaving] = useState<boolean>(false);

  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  useEffect(() => {
    setSellerBonusDraft(String(sellerConfig.bonusPercent));
    setSellerMinPkrDraft(String(sellerConfig.minSellerPkr || 84000));
  }, [sellerConfig.bonusPercent, sellerConfig.minSellerPkr]);

  useEffect(() => {
    if (!isVerifiedOwner || tab !== 'greedy-baby') return;
    let active = true;
    void ownerFetchGreedyBabyConfig().then((cfg) => {
      if (!active || !cfg) return;
      setGbEnabledDraft(cfg.enabled !== false);
      setGbSecondsDraft(cfg.betSeconds || 30);
      setGbNextModeDraft(cfg.nextMode || 'random');
      setGbNextItemDraft(cfg.nextItemId || 'apple');
    });
    return () => {
      active = false;
    };
  }, [isVerifiedOwner, tab, ownerFetchGreedyBabyConfig]);

  useEffect(() => {
    if (!isVerifiedOwner || tab !== 'triple-seven') return;
    let active = true;
    void ownerFetchTripleSevenConfig().then((cfg) => {
      if (!active || !cfg) return;
      setTsEnabledDraft(cfg.enabled !== false);
      setTsMinBetDraft(cfg.minBet || 100);
      setTsMaxBetDraft(cfg.maxBet || 100000);
      setTsWinRateDraft(cfg.winRatePercent || 38);
    });
    return () => {
      active = false;
    };
  }, [isVerifiedOwner, tab, ownerFetchTripleSevenConfig]);

  // APK Hosting & Update Manager State
  const apkFileInputRef = useRef<HTMLInputElement>(null);
  const [apkInfo, setApkInfo] = useState<{
    available: boolean;
    source: 'file' | 'url' | 'none';
    fileName: string;
    sizeBytes: number | null;
    version: string;
    versionCode?: number;
    mandatory?: boolean;
    releaseNotes?: string;
    sha256?: string | null;
    externalUrl?: string | null;
  }>({
    available: false,
    source: 'none',
    fileName: 'Mehfil-Life.apk',
    sizeBytes: null,
    version: '1.0',
    versionCode: 1,
    mandatory: false,
    releaseNotes: '',
  });
  const [apkUrlDraft, setApkUrlDraft] = useState('');
  const [apkVersionDraft, setApkVersionDraft] = useState('1.0');
  const [apkVersionCodeDraft, setApkVersionCodeDraft] = useState(1);
  const [apkMandatoryDraft, setApkMandatoryDraft] = useState(false);
  const [apkNotesDraft, setApkNotesDraft] = useState('');
  const [uploadingApk, setUploadingApk] = useState(false);
  const [buildingApkUpdate, setBuildingApkUpdate] = useState(false);
  const [savingVersionRules, setSavingVersionRules] = useState(false);
  const [savingApkUrl, setSavingApkUrl] = useState(false);

  useEffect(() => {
    fetch('/api/apk-status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setApkInfo(data);
          if (data.version) setApkVersionDraft(data.version);
          if (typeof data.versionCode === 'number') setApkVersionCodeDraft(data.versionCode);
          if (typeof data.mandatory === 'boolean') setApkMandatoryDraft(data.mandatory);
          if (typeof data.releaseNotes === 'string') setApkNotesDraft(data.releaseNotes);
          if (data.externalUrl) setApkUrlDraft(data.externalUrl);
        }
      })
      .catch(() => undefined);
  }, []);

  // Silently leave if a non-owner somehow reaches this route — reveal nothing
  useEffect(() => {
    if (!isVerifiedOwner) {
      goBack();
    }
  }, [isVerifiedOwner, goBack]);

  if (!isVerifiedOwner) {
    return null;
  }

  const currentAccountRow: ManagedUser = {
    id: 'current',
    userId: OWNER_USER_ID,
    name: user.nickname.trim() || 'Mehfil Owner',
    gender: user.gender || '',
    coins: user.coins,
    diamonds: user.diamonds,
    level: user.level,
    vipLevel: user.vipLevel,
    svipLevel: user.svipLevel,
    hasM2: user.hasM2,
    isOwner: user.isOwner,
    isOfficial: user.isOfficial,
    isOfficialHost: user.isOfficialHost,
    isOfficialReseller: user.isOfficialReseller,
    isBanned: user.isBanned,
    isMuted: user.isMutedByOwner,
    ownedItemIds: user.ownedItemIds,
  };

  const allUsers: ManagedUser[] = [currentAccountRow, ...managedUsers];
  const totalSystemCoins = allUsers.reduce((acc, u) => acc + u.coins, 0);
  const officialResellers = allUsers.filter((u) => u.isOfficialReseller);

  const handleRegisterUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserId.trim() || !newUserName.trim()) return;
    registerManagedUser(newUserId, newUserName);
    setNewUserId('');
    setNewUserName('');
  };

  const handleGiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftTargetId) return;
    ownerGiveAssets(giftTargetId, {
      coins: Number(giveCoinsInput) || 0,
      diamonds: Number(giveDiamondsInput) || 0,
      vipLevel: giveVipInput,
      svipLevel: giveSvipInput,
      hasM2: giveM2Input,
      itemId: giveItemId || undefined,
    });
    setGiftTargetId(null);
  };

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  const previewGiftMedia = normalizeCloudinaryUrl(giftCloudinaryUrlDraft);
  const previewFrameMedia = normalizeCloudinaryFrameUrl(frameCloudinaryUrlDraft);
  const previewThemeMedia = normalizeCloudinaryUrl(themeCloudinaryUrlDraft);

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    {
      id: 'offline-coins',
      label: 'Offline Coins',
      count: offlineCoinLogs.length,
    },
    {
      id: 'secret-studio',
      label: 'Secret Studio',
      count: customGifts.length + customFrames.length + customThemes.length,
    },
    {
      id: 'svip-manager',
      label: 'SVIP 1–7',
      count: 7,
    },
    {
      id: 'greedy-baby',
      label: 'Greedy Baby',
    },
    {
      id: 'triple-seven',
      label: 'Triple Seven 777',
    },
    {
      id: 'host-approvals',
      label: 'Host Approvals',
      count: hostVerificationRequests.filter((h) => h.status === 'pending').length,
    },
    { id: 'agencies', label: 'Agencies', count: agencies.length },
    { id: 'orders', label: 'Orders & Payouts', count: pendingOrdersCount },
    { id: 'users', label: 'Users', count: allUsers.length },
    { id: 'rooms', label: 'Rooms', count: rooms.length },
    { id: 'recharges', label: 'Recharges', count: recharges.length },
    { id: 'gifts', label: 'Gifts', count: giftsLog.length },
    { id: 'reports', label: 'Reports', count: reports.length },
    { id: 'resellers', label: 'Agent System', count: officialResellers.length },
    { id: 'rate-setting', label: 'Rate Setting' },
    { id: 'apk-hosting', label: 'APK Download' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      <SubPageHeader
        title="Owner Admin Panel"
        rightAction={<RoleBadges isOwner isOfficial compact />}
      />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Top Metrics Overview */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white p-5 space-y-4 border border-amber-400/30 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                Mehfil Life Command Center
              </div>
              <h2 className="font-display text-lg font-extrabold mt-0.5">
                Official Owner Control
              </h2>
            </div>
            <RoleBadges isOwner isOfficial dark compact />
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[
              { label: 'Users', val: allUsers.length },
              { label: 'Rooms', val: rooms.length },
              { label: 'Coins', val: totalSystemCoins.toLocaleString() },
              { label: 'Recharges', val: recharges.length },
              { label: 'Gifts', val: giftsLog.length },
              { label: 'Reports', val: reports.length },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/10 border border-white/10 p-2.5 text-center">
                <div className="font-mono font-extrabold text-sm text-amber-300 tabular-nums truncate">
                  {s.val}
                </div>
                <div className="text-[10px] text-teal-100 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border flex items-center gap-1.5 transition-colors ${
                tab === t.id
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
              }`}
            >
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                    tab === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Quick Alert Banner when Pending Recharge/Payout Orders need Owner Approval */}
        {pendingOrdersCount > 0 && tab !== 'orders' && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-amber-950">
                {pendingOrdersCount} Pending Order{pendingOrdersCount > 1 ? 's' : ''} Waiting for Approval
              </div>
              <div className="text-[11px] text-amber-800 mt-0.5">
                Review payment screenshot and click Approve to credit coins to the user immediately.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold shrink-0"
            >
              Review &amp; Approve ({pendingOrdersCount})
            </button>
          </div>
        )}

        {/* ==================== OFFLINE COINS TAB ==================== */}
        {tab === 'offline-coins' && <AdminOfflineCoins />}

        {/* ==================== SVIP 1–7 MANAGER TAB ==================== */}
        {tab === 'svip-manager' && <AdminSvipManager />}

        {/* ==================== SECRET STUDIO TAB (GIFTS / FRAMES / THEMES) ==================== */}
        {tab === 'secret-studio' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 border border-amber-400/40 p-5 text-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Owner Private Studio</span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold mt-0.5">
                    Add Gift, Frame &amp; Theme (Cloudinary Link)
                  </h3>
                  <p className="text-[11px] text-teal-100/80 mt-0.5">
                    Paste any Cloudinary embed link or direct CDN URL. Saved items appear automatically for all users.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold">
                  Hidden from Users
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'gift', label: 'Add Gift', count: customGifts.length, icon: <Gift className="w-4 h-4" /> },
                    { id: 'frame', label: 'Add Frame', count: customFrames.length, icon: <Frame className="w-4 h-4" /> },
                    { id: 'theme', label: 'Add Theme', count: customThemes.length, icon: <Palette className="w-4 h-4" /> },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setStudioMode(m.id)}
                    className={`min-h-[44px] px-3 rounded-2xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all ${
                      studioMode === m.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                        : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                        studioMode === m.id ? 'bg-slate-950/15 text-slate-950' : 'bg-white/10 text-amber-200'
                      }`}
                    >
                      {m.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* ---- ADD GIFT ---- */}
            {studioMode === 'gift' && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!giftNameDraft.trim()) return;
                    const priceNum = Math.floor(Number(giftPriceDraft) || 0);
                    if (priceNum <= 0) {
                      showToast('Enter a valid coin price');
                      return;
                    }
                    setCreatingGift(true);
                    const ok = await ownerCreateGift({
                      name: giftNameDraft.trim(),
                      price: priceNum,
                      category: giftCategoryDraft,
                      icon: giftIconDraft.trim() || '🎁',
                      subtitle: giftSubtitleDraft.trim() || undefined,
                      durationMs: 5000,
                      cloudinaryUrl: giftCloudinaryUrlDraft.trim() || undefined,
                      animationFile: giftAnimFile,
                    });
                    setCreatingGift(false);
                    if (ok) {
                      setGiftNameDraft('');
                      setGiftPriceDraft('100000');
                      setGiftSubtitleDraft('');
                      setGiftCloudinaryUrlDraft('');
                      setGiftAnimFile(null);
                      setGiftAnimFileName('');
                    }
                  }}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      required
                      value={giftNameDraft}
                      onChange={(e) => setGiftNameDraft(e.target.value)}
                      placeholder="Gift Name"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={1}
                      required
                      value={giftPriceDraft}
                      onChange={(e) => setGiftPriceDraft(e.target.value)}
                      placeholder="Coin Price"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono font-bold tabular-nums"
                    />
                    <input
                      type="text"
                      value={giftIconDraft}
                      onChange={(e) => setGiftIconDraft(e.target.value)}
                      placeholder="Emoji"
                      maxLength={6}
                      className="h-10 px-3 rounded-xl border border-slate-200 text-sm text-center"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={giftCategoryDraft}
                      onChange={(e) =>
                        setGiftCategoryDraft(
                          e.target.value as 'Royal' | 'Luxury' | 'Love' | 'Funny' | 'Festival' | 'Country'
                        )
                      }
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      <option value="Royal">Royal</option>
                      <option value="Luxury">Luxury</option>
                      <option value="Love">Love</option>
                      <option value="Funny">Funny</option>
                      <option value="Festival">Festival</option>
                      <option value="Country">Country</option>
                    </select>
                    <input
                      type="text"
                      value={giftSubtitleDraft}
                      onChange={(e) => setGiftSubtitleDraft(e.target.value)}
                      placeholder="Subtitle (optional)"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:col-span-2"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Cloudinary Link (embed player or direct CDN URL)
                    </label>
                    <input
                      type="url"
                      required={!giftAnimFile}
                      value={giftCloudinaryUrlDraft}
                      onChange={(e) => setGiftCloudinaryUrlDraft(e.target.value)}
                      placeholder="https://player.cloudinary.com/embed/?cloud_name=...&public_id=..."
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                    {previewGiftMedia && (
                      <div className="rounded-xl bg-slate-950 p-2 flex items-center gap-3">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-black shrink-0">
                          {previewGiftMedia.mediaType === 'video' ? (
                            <video
                              src={previewGiftMedia.mediaUrl}
                              poster={previewGiftMedia.posterUrl}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img src={previewGiftMedia.mediaUrl} alt="" className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-300 font-semibold break-all">
                          Ready ({previewGiftMedia.mediaType.toUpperCase()}): {previewGiftMedia.mediaUrl}
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingGift}
                    className="min-h-[42px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creatingGift ? 'Saving Gift...' : 'Save Gift'}</span>
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-900">Saved Gifts ({customGifts.length})</div>
                  {customGifts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                      No gifts saved yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {customGifts.map((gift, idx) => {
                        const enabled = gift.isEnabled !== false;
                        return (
                          <div key={`${gift.id}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-slate-900 text-xl flex items-center justify-center shrink-0 overflow-hidden">
                                {gift.thumbnailUrl || gift.imageUrl ? (
                                  <img src={gift.thumbnailUrl || gift.imageUrl} alt={gift.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span>{gift.icon}</span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">{gift.name}</div>
                                <div className="text-[11px] font-mono font-bold text-amber-600 tabular-nums">
                                  {gift.price.toLocaleString()} Coins
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void ownerToggleGift(gift.id, !enabled)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                  enabled ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-500'
                                }`}
                              >
                                {enabled ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void ownerDeleteGift(gift.id)}
                                className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---- ADD FRAME ---- */}
            {studioMode === 'frame' && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!frameNameDraft.trim() || !frameCloudinaryUrlDraft.trim()) return;
                    setCreatingFrame(true);
                    const parsedScale = Number(frameScaleDraft);
                    const ok = await ownerCreateFrame({
                      name: frameNameDraft.trim(),
                      priceCoins: Math.max(0, Math.floor(Number(framePriceDraft) || 0)),
                      durationDays: Math.max(1, Math.floor(Number(frameDaysDraft) || 30)),
                      category: frameCategoryDraft,
                      description: frameDescDraft.trim() || undefined,
                      cloudinaryUrl: frameCloudinaryUrlDraft.trim(),
                      scalePct: parsedScale >= 100 ? Math.min(300, Math.floor(parsedScale)) : undefined,
                    });
                    setCreatingFrame(false);
                    if (ok) {
                      setFrameNameDraft('');
                      setFramePriceDraft('250000');
                      setFrameDescDraft('');
                      setFrameCloudinaryUrlDraft('');
                      setFrameScaleDraft('');
                    }
                  }}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={frameNameDraft}
                      onChange={(e) => setFrameNameDraft(e.target.value)}
                      placeholder="Frame Name"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={framePriceDraft}
                      onChange={(e) => setFramePriceDraft(e.target.value)}
                      placeholder="Price (Coins)"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={frameCategoryDraft}
                      onChange={(e) => setFrameCategoryDraft(e.target.value as LuxuryCategory)}
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      {LUXURY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={frameDaysDraft}
                      onChange={(e) => setFrameDaysDraft(e.target.value)}
                      placeholder="Days (e.g. 30)"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono tabular-nums"
                    />
                    <div className="h-10 px-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold flex items-center justify-center">
                      Size: Fixed Medium
                    </div>
                  </div>
                  <input
                    type="text"
                    value={frameDescDraft}
                    onChange={(e) => setFrameDescDraft(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Cloudinary Link OR Upload Frame PNG / Image
                      </label>
                      <div>
                        <input
                          ref={frameImgInputRef}
                          type="file"
                          accept="image/png,image/webp,image/jpeg,image/gif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            setUploadingFrameImg(true);
                            try {
                              const rawDataUrl = await new Promise<string>((resolve, reject) => {
                                const reader = new FileReader();
                                reader.onerror = () => reject(new Error('Failed to read file'));
                                reader.onload = () => resolve(String(reader.result || ''));
                                reader.readAsDataURL(file);
                              });
                              // Resize to max 900px while preserving PNG transparency
                              const preparedDataUrl = await new Promise<string>((resolve) => {
                                const img = new Image();
                                img.onerror = () => resolve(rawDataUrl);
                                img.onload = () => {
                                  if (Math.max(img.width, img.height) <= 900 && rawDataUrl.length <= 2_500_000) {
                                    resolve(rawDataUrl);
                                    return;
                                  }
                                  const scale = Math.min(1, 900 / Math.max(img.width, img.height));
                                  const w = Math.max(1, Math.round(img.width * scale));
                                  const h = Math.max(1, Math.round(img.height * scale));
                                  const canvas = document.createElement('canvas');
                                  canvas.width = w;
                                  canvas.height = h;
                                  const ctx = canvas.getContext('2d');
                                  if (!ctx) {
                                    resolve(rawDataUrl);
                                    return;
                                  }
                                  ctx.drawImage(img, 0, 0, w, h);
                                  const outMime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
                                  resolve(canvas.toDataURL(outMime, 0.92));
                                };
                                img.src = rawDataUrl;
                              });
                              const res = await fetch('/api/upload', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ dataUrl: preparedDataUrl }),
                              });
                              const json = await res.json();
                              if (!res.ok || !json?.url) {
                                throw new Error(json?.error || 'Upload failed');
                              }
                              const origin = window.location.origin;
                              const fullUrl =
                                origin.startsWith('https://')
                                  ? `${origin}${json.url}`
                                  : json.url;
                              setFrameCloudinaryUrlDraft(fullUrl);
                              if (!frameNameDraft.trim()) {
                                const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 32);
                                if (baseName) setFrameNameDraft(baseName);
                              }
                              showToast('Frame image uploaded! Preview updated below.');
                            } catch (err: any) {
                              showToast(err?.message || 'Frame upload failed');
                            } finally {
                              setUploadingFrameImg(false);
                            }
                          }}
                        />
                        <button
                          type="button"
                          disabled={uploadingFrameImg}
                          onClick={() => frameImgInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingFrameImg ? 'Uploading...' : 'Upload Frame PNG'}</span>
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      value={frameCloudinaryUrlDraft}
                      onChange={(e) => setFrameCloudinaryUrlDraft(e.target.value)}
                      placeholder="https://player.cloudinary.com/embed/?cloud_name=...&public_id=... or Upload Frame PNG"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                    {previewFrameMedia && (
                      <div className="rounded-xl bg-slate-950 p-5 flex items-center justify-center min-h-[188px]">
                        <LuxuryAvatarWithFrame
                          avatarUrl={user.avatarUrl}
                          fallbackName={user.nickname}
                          size="md"
                          darkBackdrop
                          showVehicleBelow={false}
                          frameItem={{
                            id: 'preview-frame',
                            name: frameNameDraft || 'Preview',
                            kind: 'frame',
                            category: frameCategoryDraft,
                            priceCoins: Number(framePriceDraft) || 0,
                            durationDays: Number(frameDaysDraft) || 30,
                            effectStyle: 'golden-shine',
                            frameImageUrl: previewFrameMedia.mediaUrl,
                            accentGradient: 'from-amber-300 via-yellow-400 to-amber-600',
                            borderHex: '#f59e0b',
                            glowHex: 'rgba(251, 191, 36, 0.85)',
                            description: '',
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingFrame}
                    className="min-h-[42px] px-5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creatingFrame ? 'Saving Frame...' : 'Save Frame'}</span>
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-900">Saved Frames ({customFrames.length})</div>
                  {customFrames.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                      No custom frames saved yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {customFrames.map((f, idx) => {
                        const enabled = f.isEnabled !== false;
                        return (
                          <div key={`${f.id}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-slate-900 overflow-hidden shrink-0">
                                {f.frameVideoPosterUrl || f.frameImageUrl ? (
                                  <img src={f.frameVideoPosterUrl || f.frameImageUrl} alt={f.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-amber-300">
                                    <Frame className="w-4 h-4" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">{f.name}</div>
                                <div className="text-[11px] font-mono font-bold text-amber-600 tabular-nums">
                                  {f.priceCoins.toLocaleString()} Coins · {f.durationDays}d
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void ownerToggleFrame(f.id, !enabled)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                  enabled ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-500'
                                }`}
                              >
                                {enabled ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void ownerDeleteFrame(f.id)}
                                className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---- ADD THEME ---- */}
            {studioMode === 'theme' && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!themeNameDraft.trim() || !themeCloudinaryUrlDraft.trim()) return;
                    setCreatingTheme(true);
                    const ok = await ownerCreateTheme({
                      name: themeNameDraft.trim(),
                      urduName: themeUrduDraft.trim() || undefined,
                      priceCoins: Math.max(0, Math.floor(Number(themePriceDraft) || 0)),
                      badge: themeBadgeDraft.trim() || 'PREMIUM',
                      description: themeDescDraft.trim() || undefined,
                      cloudinaryUrl: themeCloudinaryUrlDraft.trim(),
                    });
                    setCreatingTheme(false);
                    if (ok) {
                      setThemeNameDraft('');
                      setThemeUrduDraft('');
                      setThemePriceDraft('100000');
                      setThemeDescDraft('');
                      setThemeCloudinaryUrlDraft('');
                    }
                  }}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={themeNameDraft}
                      onChange={(e) => setThemeNameDraft(e.target.value)}
                      placeholder="Theme Name"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={themePriceDraft}
                      onChange={(e) => setThemePriceDraft(e.target.value)}
                      placeholder="Price (Coins)"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={themeUrduDraft}
                      onChange={(e) => setThemeUrduDraft(e.target.value)}
                      placeholder="Urdu Name (optional)"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={themeBadgeDraft}
                      onChange={(e) => setThemeBadgeDraft(e.target.value)}
                      placeholder="Badge (e.g. ROYAL)"
                      maxLength={24}
                      className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={themeDescDraft}
                    onChange={(e) => setThemeDescDraft(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Cloudinary Link (embed player or direct CDN URL)
                    </label>
                    <input
                      type="url"
                      required
                      value={themeCloudinaryUrlDraft}
                      onChange={(e) => setThemeCloudinaryUrlDraft(e.target.value)}
                      placeholder="https://player.cloudinary.com/embed/?cloud_name=...&public_id=..."
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                    />
                    {previewThemeMedia && (
                      <div className="relative h-32 rounded-xl overflow-hidden bg-slate-950">
                        {previewThemeMedia.mediaType === 'video' ? (
                          <video
                            src={previewThemeMedia.mediaUrl}
                            poster={previewThemeMedia.posterUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img src={previewThemeMedia.mediaUrl} alt="" className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
                          <span className="text-xs font-extrabold text-white">
                            {themeNameDraft || 'Theme Preview'} ({previewThemeMedia.mediaType.toUpperCase()})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingTheme}
                    className="min-h-[42px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creatingTheme ? 'Saving Theme...' : 'Save Theme'}</span>
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-900">Saved Themes ({customThemes.length})</div>
                  {customThemes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                      No custom themes saved yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {customThemes.map((t, idx) => {
                        const enabled = t.isEnabled !== false;
                        return (
                          <div key={`${t.id}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-12 h-10 rounded-lg bg-slate-900 overflow-hidden shrink-0">
                                {t.backgroundImage ? (
                                  <img src={t.backgroundImage} alt={t.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-teal-300">
                                    <Palette className="w-4 h-4" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">{t.name}</div>
                                <div className="text-[11px] font-mono font-bold text-amber-600 tabular-nums">
                                  {(t.priceCoins || 0).toLocaleString()} Coins · {t.badge}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void ownerToggleTheme(t.id, !enabled)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                  enabled ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-500'
                                }`}
                              >
                                {enabled ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void ownerDeleteTheme(t.id)}
                                className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== GREEDY BABY OWNER CONTROL TAB ==================== */}
        {tab === 'greedy-baby' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#0e2e7c] via-[#13399a] to-slate-950 border border-sky-400/40 p-5 text-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Owner-Only Game Control</span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold mt-0.5">
                    Greedy Baby Settings
                  </h3>
                  <p className="text-[11px] text-sky-100 mt-0.5">
                    Only visible inside this password-protected Owner Panel. Changes apply immediately.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                    gbEnabledDraft
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                      : 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                  }`}
                >
                  {gbEnabledDraft ? 'LIVE (ON)' : 'PAUSED (OFF)'}
                </span>
              </div>

              {/* ON / OFF Switch */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Game Status</div>
                  <div className="text-[11px] text-sky-100">
                    Turn Greedy Baby ON or temporarily pause it for all users.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGbEnabledDraft((v) => !v)}
                  className={`min-h-[42px] px-5 rounded-xl font-extrabold text-xs transition-colors ${
                    gbEnabledDraft
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
                      : 'bg-rose-500 hover:bg-rose-600 text-white'
                  }`}
                >
                  {gbEnabledDraft ? 'Turn OFF' : 'Turn ON'}
                </button>
              </div>

              {/* Bet Time Selector */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2.5">
                <div className="text-sm font-bold text-white">Bet Time (Seconds)</div>
                <div className="grid grid-cols-5 gap-2">
                  {[15, 20, 30, 45, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setGbSecondsDraft(sec)}
                      className={`min-h-[40px] rounded-xl text-xs font-extrabold border transition-colors ${
                        gbSecondsDraft === sec
                          ? 'bg-yellow-400 text-amber-950 border-yellow-200'
                          : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Next Round Control */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
                <div>
                  <div className="text-sm font-bold text-white">Next Round Result Mode</div>
                  <div className="text-[11px] text-sky-100">
                    Forced modes automatically reset back to Auto Random after 1 round.
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'random', label: 'Auto Random' },
                      { id: 'fruit', label: 'Any Fruit (×5)' },
                      { id: 'savory', label: 'Food (×10–×45)' },
                      { id: 'item', label: 'Specific Item' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGbNextModeDraft(m.id)}
                      className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold border transition-colors ${
                        gbNextModeDraft === m.id
                          ? 'bg-yellow-400 text-amber-950 border-yellow-200'
                          : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {gbNextModeDraft === 'item' && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {[
                      { id: 'apple', label: '🍎 Apple ×5' },
                      { id: 'lemon', label: '🍋 Lemon ×5' },
                      { id: 'strawberry', label: '🍓 Berry ×5' },
                      { id: 'mango', label: '🥭 Mango ×5' },
                      { id: 'fish', label: '🐟 Fish ×10' },
                      { id: 'burger', label: '🍔 Burger ×15' },
                      { id: 'pizza', label: '🍕 Pizza ×25' },
                      { id: 'chicken', label: '🍗 Chicken ×45' },
                    ].map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setGbNextItemDraft(it.id)}
                        className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                          gbNextItemDraft === it.id
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/15'
                        }`}
                      >
                        {it.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={gbSaving}
                onClick={async () => {
                  setGbSaving(true);
                  await ownerUpdateGreedyBabyConfig({
                    enabled: gbEnabledDraft,
                    betSeconds: gbSecondsDraft,
                    nextMode: gbNextModeDraft,
                    nextItemId: gbNextItemDraft,
                  });
                  setGbSaving(false);
                }}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 hover:brightness-105 text-slate-950 font-extrabold text-sm shadow-lg disabled:opacity-60"
              >
                {gbSaving ? 'Saving Greedy Baby Settings...' : 'Save Greedy Baby Controls'}
              </button>
            </div>
          </div>
        )}

        {/* ==================== TRIPLE SEVEN SLOT OWNER CONTROL TAB ==================== */}
        {tab === 'triple-seven' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#07331d] via-[#0c4a2b] to-[#041d11] border-2 border-amber-400/70 p-5 text-white space-y-5 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
                    <Gamepad2 className="w-4 h-4" />
                    <span>Triple Seven Classic Slot</span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold mt-0.5">
                    777 Slot Machine Controls
                  </h3>
                  <p className="text-xs text-emerald-100/85 mt-0.5">
                    Control ON/OFF status, min/max bet limits, and server-side win rate % for all users.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                    tsEnabledDraft
                      ? 'bg-emerald-500/25 border-emerald-300 text-emerald-200'
                      : 'bg-rose-500/25 border-rose-300 text-rose-200'
                  }`}
                >
                  {tsEnabledDraft ? 'LIVE' : 'PAUSED'}
                </span>
              </div>

              {/* ON / OFF Toggle */}
              <div className="rounded-2xl bg-black/30 border border-white/10 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Game Status</div>
                  <div className="text-xs text-emerald-100/75">
                    Turn Triple Seven Slot ON or pause it temporarily.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTsEnabledDraft((v) => !v)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold transition-colors ${
                    tsEnabledDraft
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {tsEnabledDraft ? 'Turn OFF' : 'Turn ON'}
                </button>
              </div>

              {/* Min & Max Bet Limits */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-2">
                  <label className="block text-xs font-bold text-yellow-200">
                    Minimum Bet (Coins)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={1000000}
                    step={50}
                    value={tsMinBetDraft}
                    onChange={(e) => setTsMinBetDraft(Number(e.target.value) || 100)}
                    className="w-full h-11 px-3 rounded-xl bg-black/45 border border-amber-400/50 text-sm font-bold text-white focus:outline-none focus:border-yellow-300"
                  />
                </div>
                <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-2">
                  <label className="block text-xs font-bold text-yellow-200">
                    Maximum Bet (Coins)
                  </label>
                  <input
                    type="number"
                    min={tsMinBetDraft}
                    max={10000000}
                    step={100}
                    value={tsMaxBetDraft}
                    onChange={(e) => setTsMaxBetDraft(Number(e.target.value) || 100000)}
                    className="w-full h-11 px-3 rounded-xl bg-black/45 border border-amber-400/50 text-sm font-bold text-white focus:outline-none focus:border-yellow-300"
                  />
                </div>
              </div>

              {/* Win Rate % Slider */}
              <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">Win Rate Control (%)</div>
                    <div className="text-xs text-emerald-100/75">
                      Server-only secret rate controlling how often spins land a winning line.
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-sm tabular-nums">
                    {tsWinRateDraft}%
                  </span>
                </div>

                <input
                  type="range"
                  min={5}
                  max={95}
                  step={1}
                  value={tsWinRateDraft}
                  onChange={(e) => setTsWinRateDraft(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />

                <div className="grid grid-cols-5 gap-2">
                  {[15, 30, 40, 60, 80].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setTsWinRateDraft(pct)}
                      className={`min-h-[36px] rounded-xl text-xs font-extrabold border transition-colors ${
                        tsWinRateDraft === pct
                          ? 'bg-amber-400 text-slate-950 border-yellow-200'
                          : 'bg-white/5 text-emerald-100 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={tsSaving}
                onClick={async () => {
                  setTsSaving(true);
                  await ownerUpdateTripleSevenConfig({
                    enabled: tsEnabledDraft,
                    minBet: tsMinBetDraft,
                    maxBet: tsMaxBetDraft,
                    winRatePercent: tsWinRateDraft,
                  });
                  setTsSaving(false);
                }}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 hover:brightness-105 text-slate-950 font-extrabold text-sm shadow-lg disabled:opacity-60"
              >
                {tsSaving ? 'Saving Triple Seven Settings...' : 'Save Triple Seven Controls'}
              </button>
            </div>
          </div>
        )}

        {/* ==================== ORDERS & PAYOUTS TAB ==================== */}
        {tab === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No payment or withdrawal orders in the queue yet.
              </div>
            ) : (
              [...orders]
                .sort((a, b) => {
                  if (a.status === 'pending' && b.status !== 'pending') return -1;
                  if (a.status !== 'pending' && b.status === 'pending') return 1;
                  return b.createdAtMs - a.createdAtMs;
                })
                .map((ord) => (
                <div
                  key={ord.orderId}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {ord.proofUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(ord.proofUrl || null)}
                        title="View Payment Screenshot"
                        className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 hover:ring-2 hover:ring-teal-500 transition-all"
                      >
                        <img
                          src={ord.proofUrl}
                          alt="Payment Screenshot"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            ord.kind === 'recharge'
                              ? 'bg-teal-100 text-teal-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ord.kind}
                        </span>
                        <span className="font-bold text-xs text-slate-900">
                          {ord.userName} (ID: {ord.mehfilId})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ord.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : ord.status === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {ord.status === 'pending'
                            ? ord.kind === 'recharge'
                              ? 'Payment Under Review'
                              : 'Pending'
                            : ord.status === 'approved'
                            ? ord.kind === 'recharge'
                              ? 'Approved · Coins Added'
                              : 'Approved'
                            : 'Rejected'}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-600 tabular-nums break-all">
                        {ord.method} · Ref/Acc: <strong>{ord.accountOrTxId}</strong>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {ord.coins > 0 ? `${ord.coins.toLocaleString()} Coins · ` : ''}
                        Rs. {ord.pkrAmount.toLocaleString()} PKR · #{ord.orderId.slice(-6)}
                      </div>
                      {ord.status === 'pending' && ord.kind === 'recharge' && ord.coins > 0 && (
                        <div className="text-[11px] font-bold text-emerald-700">
                          Approve will immediately credit +{ord.coins.toLocaleString()} Coins to {ord.userName}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ord.proofUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(ord.proofUrl || null)}
                        className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                      >
                        View Screenshot
                      </button>
                    )}
                    {ord.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={approvingOrderId === ord.orderId}
                          onClick={async () => {
                            setApprovingOrderId(ord.orderId);
                            try {
                              await approveOrRejectOrder(ord.orderId, 'approved');
                            } finally {
                              setApprovingOrderId(null);
                            }
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold"
                        >
                          {approvingOrderId === ord.orderId
                            ? 'Approving...'
                            : ord.kind === 'recharge'
                            ? 'Approve & Add Coins'
                            : 'Approve'}
                        </button>
                        <button
                          type="button"
                          disabled={approvingOrderId === ord.orderId}
                          onClick={async () => {
                            setApprovingOrderId(ord.orderId);
                            try {
                              await approveOrRejectOrder(ord.orderId, 'rejected');
                            } finally {
                              setApprovingOrderId(null);
                            }
                          }}
                          className="min-h-[44px] px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 border border-rose-200 text-xs font-bold"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== USERS TAB ==================== */}
        {tab === 'users' && (
          <div className="space-y-4">
            {/* Add / Register User to Manage */}
            <form
              onSubmit={handleRegisterUser}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-teal-600" />
                <span>Add User by ID to Assign Official / Reseller / Gifts</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  placeholder="User ID (e.g. 204810)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="User Name"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                >
                  Add User
                </button>
              </div>
            </form>

            {/* All Users List */}
            <div className="space-y-3">
              {allUsers.map((u, idx) => (
                <div
                  key={`${u.id}-${u.userId}-${idx}`}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-display font-bold text-sm ${
                            getGoldenNameClass(u.svipLevel, 'light') || 'text-slate-900'
                          }`}
                        >
                          {u.name}
                        </span>
                        <GenderTag gender={u.gender} />
                        <RoleBadges
                          isOwner={u.isOwner}
                          isOfficial={u.isOfficial}
                          isOfficialHost={u.isOfficialHost}
                          isOfficialReseller={u.isOfficialReseller}
                          compact
                        />
                        {u.isBanned && (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                            BANNED
                          </span>
                        )}
                        {u.isMuted && (
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-bold">
                            MUTED
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-1 tabular-nums">
                        ID: {u.userId} · Lv{u.level} · VIP{u.vipLevel} · SVIP{u.svipLevel}
                        {u.hasM2 ? ' · M2' : ''}
                      </div>
                    </div>

                    <div className="text-right text-xs font-mono tabular-nums">
                      <div className="font-bold text-amber-600">{u.coins.toLocaleString()} Coins</div>
                      <div className="text-cyan-700">{u.diamonds.toLocaleString()} Diamonds</div>
                    </div>
                  </div>

                  {/* Owner Controls */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => ownerToggleOfficial(u.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        u.isOfficial
                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                          : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{u.isOfficial ? 'Remove Official' : 'Make Official'}</span>
                    </button>

                    <button
                      onClick={() => ownerToggleOfficialHost(u.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        u.isOfficialHost
                          ? 'bg-teal-50 text-teal-700 border border-teal-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{u.isOfficialHost ? 'Remove Host' : 'Set Official Host'}</span>
                    </button>

                    <button
                      onClick={() => ownerToggleOfficialReseller(u.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        u.isOfficialReseller
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>{u.isOfficialReseller ? 'Remove Reseller' : 'Make Reseller'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setGiftTargetId(u.id);
                        setGiveVipInput(u.vipLevel);
                        setGiveSvipInput(u.svipLevel);
                        setGiveM2Input(u.hasM2);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Give Assets / VIP</span>
                    </button>

                    <button
                      onClick={() => ownerModerateUser(u.id, u.isMuted ? 'unmute' : 'mute')}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-50 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>{u.isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>

                    <button
                      onClick={() => ownerModerateUser(u.id, 'kick')}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 text-orange-700 text-[11px] font-bold"
                    >
                      Kick
                    </button>

                    <button
                      onClick={() => ownerModerateUser(u.id, u.isBanned ? 'unban' : 'ban')}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        u.isBanned
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                      }`}
                    >
                      {u.isBanned ? <ShieldOff className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      <span>{u.isBanned ? 'Unban' : 'Ban'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== ROOMS TAB ==================== */}
        {tab === 'rooms' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!officialRoomTitle.trim()) return;
                ownerCreateOfficialRoom(officialRoomTitle, officialRoomCat, officialHostName);
                setOfficialRoomTitle('');
                setOfficialHostName('');
              }}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-teal-600" />
                <span>Create Official Room</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={officialRoomTitle}
                  onChange={(e) => setOfficialRoomTitle(e.target.value)}
                  placeholder="Official Room Name"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={officialHostName}
                  onChange={(e) => setOfficialHostName(e.target.value)}
                  placeholder="Official Host Name (optional)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={officialRoomCat}
                  onChange={(e) => setOfficialRoomCat(e.target.value as LiveRoom['category'])}
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="popular">Popular</option>
                  <option value="game">Game</option>
                  <option value="video-music">Video/Music</option>
                </select>
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Official Room</span>
              </button>
            </form>

            {rooms.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No active rooms (0 rooms)
              </div>
            ) : (
              <div className="space-y-2.5">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{r.title}</span>
                        {r.isOfficialRoom && <RoleBadges isOfficial compact />}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        ID: {r.roomId} · Host: {r.hostName} · {r.viewers} viewers
                      </div>
                    </div>
                    <button
                      onClick={() => joinRoom(r.id)}
                      className="min-h-[38px] px-4 rounded-xl bg-teal-600 text-white text-xs font-bold"
                    >
                      Enter
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== RECHARGES TAB ==================== */}
        {tab === 'recharges' && (
          <div className="space-y-2.5">
            {recharges.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No coin recharge or sell records yet (0 records)
              </div>
            ) : (
              recharges.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {rec.userName} ({rec.userId})
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {rec.method} · {rec.date}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div
                      className={`text-xs font-bold ${
                        rec.coins >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {rec.coins >= 0 ? '+' : ''}
                      {rec.coins.toLocaleString()} Coins
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {rec.pkrAmount.toLocaleString()} PKR
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== GIFTS LOG TAB ==================== */}
        {tab === 'gifts' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 text-white border border-amber-400/30 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold flex items-center gap-1.5 text-amber-300">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Manage Gifts, Frames &amp; Themes</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Active Gifts: {roomGifts.length} · Custom Frames: {customFrames.length} · Custom Themes: {customThemes.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudioMode('gift');
                  setTab('secret-studio');
                }}
                className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold"
              >
                Open Secret Studio
              </button>
            </div>

            {giftsLog.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No gifts sent yet (0 gifts)
              </div>
            ) : (
              giftsLog.map((g) => (
                <div
                  key={g.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {g.senderName} → {g.recipientName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {g.giftName} x{g.quantity} · {g.roomName} · {g.date}
                    </div>
                  </div>
                  <div className="text-xs font-mono font-bold text-amber-600 tabular-nums">
                    {g.coins.toLocaleString()} Coins
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== REPORTS TAB ==================== */}
        {tab === 'reports' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-sm text-rose-950">
                  User Moderation &amp; Safety Reports ({reports.length})
                </h3>
                <p className="text-xs text-rose-700 mt-0.5">
                  Reported users for bad language, harassment, fake accounts, or misconduct. Take immediate action.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">
                {reports.filter((r) => r.status === 'Open').length} Open
              </span>
            </div>

            {reports.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No reports filed (0 reports)
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                        <span>Offender: {rep.targetName || `User ${rep.targetId}`}</span>
                        <span className="font-mono text-slate-500 font-normal">
                          (ID: {rep.targetId})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rep.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-rose-950 mt-1">
                        Reason: <span className="text-rose-700">{rep.reason}</span>
                      </div>
                      {rep.details && (
                        <div className="text-xs text-slate-600 mt-0.5 bg-slate-50 p-2 rounded-lg border border-slate-200">
                          &quot;{rep.details}&quot;
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-1">
                        Reported by {rep.reporterName} {rep.roomTitle ? `in room "${rep.roomTitle}"` : ''} · {rep.date}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => void ownerTakeReportAction(rep.id, 'warn', 'Warning issued by Admin for inappropriate conduct')}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold transition-colors"
                    >
                      Warn User
                    </button>
                    <button
                      type="button"
                      onClick={() => void ownerTakeReportAction(rep.id, 'mute', 'Muted by Admin for violating community guidelines')}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold transition-colors flex items-center gap-1"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Mute User</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void ownerTakeReportAction(rep.id, 'ban', 'Banned by Admin')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Ban User</span>
                    </button>
                    {rep.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() => void ownerTakeReportAction(rep.id, 'resolve')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors ml-auto"
                      >
                        Resolve Report
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== RESELLERS / ADMIN SELLER SYSTEM TAB ==================== */}
        {tab === 'resellers' && (
          <div className="space-y-4">
            {/* 1. SELLER BONUS % & SINGLE $300 / 84,000 PKR REQUIREMENT */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Coin Seller Tag Rule &amp; Bonus %
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Sirf ek condition: ek sath{' '}
                    <strong className="text-slate-800">
                      $300 ({(sellerConfig.minSellerPkr || 84000).toLocaleString()} PKR = 180,000,000 Coins)
                    </strong>{' '}
                    ki purchasing par Coin Seller tag milega.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-mono font-bold">
                  Active Bonus: +{sellerConfig.bonusPercent}%
                </span>
              </div>

              {/* Bonus % Quick Buttons + Custom Input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Seller Extra Coins Bonus (%)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[0, 5, 8, 10, 12, 15].map((pct) => {
                    const active = Number(sellerBonusDraft) === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSellerBonusDraft(String(pct))}
                        className={`px-3 h-9 rounded-xl text-xs font-mono font-bold border transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step={0.5}
                      value={sellerBonusDraft}
                      onChange={(e) => setSellerBonusDraft(e.target.value)}
                      className="w-20 h-9 px-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900"
                    />
                    <span className="text-xs font-bold text-slate-500">%</span>
                  </div>
                </div>
              </div>

              {/* Single Requirement Input: $300 = 84,000 PKR */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-bold text-slate-700 block">
                    Minimum Single Purchase for Coin Seller Tag (PKR · $300 = 84,000 PKR)
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={sellerMinPkrDraft}
                    onChange={(e) => setSellerMinPkrDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900"
                  />
                </label>
                <div className="h-10 px-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[11px] font-mono font-bold text-amber-800">
                  {Math.round(
                    ((Math.max(1, Number(sellerMinPkrDraft) || 84000)) * coinRateCoins) /
                      Math.max(1, coinRatePkr) /
                      10_000_000
                  )}{' '}
                  Cr Base Coins
                </div>
              </div>

              {/* Live Normal vs Official Seller Comparison */}
              {(() => {
                const draftPct = Math.max(0, Math.min(50, Number(sellerBonusDraft) || 0));
                const reqPkr = Math.max(1, Math.round(Number(sellerMinPkrDraft) || 84000));
                const base = Math.round((reqPkr * coinRateCoins) / Math.max(1, coinRatePkr));
                const bonus = Math.round(base * (draftPct / 100));
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        Normal User ({reqPkr.toLocaleString()} PKR / $300)
                      </div>
                      <div className="font-mono font-extrabold text-sm text-slate-900 mt-0.5 tabular-nums">
                        {base.toLocaleString()} Coins
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        ({(base / 10_000_000).toFixed(2)} Crore Coins)
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">
                        Official Seller ({reqPkr.toLocaleString()} PKR · +{draftPct}%)
                      </div>
                      <div className="font-mono font-extrabold text-sm text-emerald-800 mt-0.5 tabular-nums">
                        {(base + bonus).toLocaleString()} Coins
                      </div>
                      {bonus > 0 && (
                        <div className="text-[10px] font-mono text-emerald-700 mt-0.5">
                          +{bonus.toLocaleString()} extra coins (Seller Profit)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  Official Tag remains Owner manual ON/OFF only (not automatic on SVIP).
                </span>
                <button
                  type="button"
                  disabled={savingSellerCfg}
                  onClick={async () => {
                    setSavingSellerCfg(true);
                    await ownerUpdateSellerConfig({
                      bonusPercent: Math.max(0, Math.min(50, Number(sellerBonusDraft) || 0)),
                      minSellerPkr: Math.max(1, Number(sellerMinPkrDraft) || 84000),
                    });
                    setSavingSellerCfg(false);
                  }}
                  className="px-4 h-10 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{savingSellerCfg ? 'Saving...' : 'Save Seller Settings'}</span>
                </button>
              </div>
            </div>

            {/* 2. ADMIN SELLER TOP-UP: PKR -> Base + Bonus Coins */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const pkr = Number(sellerTopupPkr) || 0;
                if (!sellerTopupId.trim() || pkr <= 0) return;
                const ok = await ownerGiveSellerCoinsByPkr(
                  sellerTopupId.trim(),
                  pkr,
                  sellerTopupNote.trim() || undefined
                );
                if (ok) {
                  setSellerTopupId('');
                  setSellerTopupNote('');
                }
              }}
              className="rounded-2xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white border border-amber-400/40 p-4 sm:p-5 space-y-3 shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>ADMIN SELLER TOP-UP (PKR → Base + Bonus Coins)</span>
                </div>
                <span className="text-[11px] font-mono text-teal-200">
                  Rate: {coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()}
                  {sellerConfig.bonusPercent > 0 ? ` (+${sellerConfig.bonusPercent}% bonus)` : ''}
                </span>
              </div>

              {/* Single Condition Quick Button: $300 / 84,000 PKR */}
              {(() => {
                const reqPkr = sellerConfig.minSellerPkr || 84000;
                const base = Math.round((reqPkr * coinRateCoins) / Math.max(1, coinRatePkr));
                const bonus = Math.round(base * (sellerConfig.bonusPercent / 100));
                const selected = Number(sellerTopupPkr) === reqPkr;
                return (
                  <button
                    type="button"
                    onClick={() => setSellerTopupPkr(String(reqPkr))}
                    className={`w-full sm:w-auto px-4 py-2 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    <div className="text-xs font-extrabold">
                      $300 / {reqPkr.toLocaleString()} PKR = Coin Seller Tag
                    </div>
                    <div
                      className={`text-[10px] font-mono ${
                        selected ? 'text-slate-900' : 'text-emerald-300'
                      }`}
                    >
                      {(base + bonus).toLocaleString()} Coins (
                      {((base + bonus) / 10_000_000).toFixed(2)} Cr)
                      {bonus > 0 ? ` · includes +${sellerConfig.bonusPercent}% seller bonus` : ''}
                    </div>
                  </button>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={sellerTopupId}
                  onChange={(e) => setSellerTopupId(e.target.value.replace(/\D/g, ''))}
                  placeholder="Seller User ID (e.g. 2481953)"
                  className="h-11 px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-mono text-white placeholder:text-white/40"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={sellerTopupPkr}
                  onChange={(e) => setSellerTopupPkr(e.target.value)}
                  placeholder="84000"
                  className="h-11 px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-mono font-bold text-amber-300 placeholder:text-white/40"
                />
                <input
                  type="text"
                  value={sellerTopupNote}
                  onChange={(e) => setSellerTopupNote(e.target.value)}
                  placeholder="Reference note (optional)"
                  className="h-11 px-3 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/40"
                />
              </div>

              {(() => {
                const reqPkr = sellerConfig.minSellerPkr || 84000;
                const pkrVal = Math.max(0, Number(sellerTopupPkr) || 0);
                const baseCoins = Math.round((pkrVal * coinRateCoins) / Math.max(1, coinRatePkr));
                const bonusCoins = Math.round(baseCoins * (sellerConfig.bonusPercent / 100));
                const totalCoins = baseCoins + bonusCoins;
                const crVal = (totalCoins / 10_000_000).toFixed(2);
                const belowMin = pkrVal > 0 && pkrVal < reqPkr;
                return (
                  <div className="rounded-xl bg-black/30 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div>
                        <span className="text-teal-200">Total Seller Credit: </span>
                        <strong className="font-mono text-amber-300 text-sm tabular-nums">
                          {totalCoins.toLocaleString()} Coins
                        </strong>
                        <span className="ml-2 text-emerald-300 font-mono">({crVal} Cr)</span>
                      </div>
                      {bonusCoins > 0 && (
                        <div className="text-[11px] font-mono text-emerald-300">
                          Base: {baseCoins.toLocaleString()} + Bonus ({sellerConfig.bonusPercent}%):{' '}
                          {bonusCoins.toLocaleString()}
                        </div>
                      )}
                      {belowMin && (
                        <div className="text-[11px] text-amber-300">
                          Note: Coin Seller tag requires at least {reqPkr.toLocaleString()} PKR ($300) in one purchase (existing sellers can top up any amount).
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm &amp; Push to Seller Wallet</span>
                    </button>
                  </div>
                );
              })()}
            </form>

            {/* Admin Seller Top-Up History */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900">
                  Admin Seller Top-Up History ({adminSellerTopups.length})
                </div>
                <span className="text-[11px] font-mono text-emerald-700 font-bold">
                  {coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()}
                </span>
              </div>
              {adminSellerTopups.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                  No Admin Seller top-ups recorded yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {adminSellerTopups.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl p-3 bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          Seller: {item.sellerName} (ID: {item.sellerId})
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Rs. {item.pkrAmount.toLocaleString()} PKR · {item.date} {item.note ? `· ${item.note}` : ''}
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                        <div>+{item.coinsGranted.toLocaleString()} Coins</div>
                        <div className="text-[10px] text-slate-500">
                          ({(item.coinsGranted / 10_000_000).toFixed(2)} Cr)
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Legacy Direct Coins to Agent Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!resellerTargetId.trim()) return;
                const coins = Number(resellerCoinsAmount) || 0;
                resellerSellCoins(
                  resellerTargetId.trim(),
                  coins,
                  'Cash / Offline',
                  `Agent Coin Transfer Verified ${agentBankNote ? `(Ref: ${agentBankNote})` : ''}`
                );
                setResellerTargetId('');
                setAgentBankNote('');
              }}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-emerald-600" />
                  <span>Direct Coins to Agent (Exact Coins Input)</span>
                </div>
                <span className="text-[11px] font-mono text-emerald-700 font-bold">Owner Verified</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={resellerTargetId}
                  onChange={(e) => setResellerTargetId(e.target.value)}
                  placeholder="Agent / User ID"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="number"
                  min={100}
                  required
                  value={resellerCoinsAmount}
                  onChange={(e) => setResellerCoinsAmount(e.target.value)}
                  placeholder="Coins amount"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={agentBankNote}
                  onChange={(e) => setAgentBankNote(e.target.value)}
                  placeholder="Reference / Note (optional)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-5 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Send Exact Coins to Agent</span>
              </button>
            </form>

            <div className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-900/10 via-teal-900/10 to-amber-900/10 border border-emerald-500/20">
              <div>
                <div className="text-xs font-bold text-slate-900">Dedicated Offline Coin Seller Panel</div>
                <div className="text-[11px] text-slate-500">Open full interactive coin seller interface</div>
              </div>
              <button
                type="button"
                onClick={() => openSubPage('coin-seller')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
              >
                Open Coin Seller Panel →
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Official Resellers List ({officialResellers.length})
              </div>
              {officialResellers.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center text-xs text-slate-500">
                  No active Official Sellers yet. Assign a Seller ID above or enable Reseller tag in Users tab.
                </div>
              ) : (
                officialResellers.map((res) => {
                  const key = res.userId || res.id;
                  const rec = sellerConfig.sellerRecords[key];
                  const isExpired =
                    rec?.validityMode === '30d' &&
                    rec.expiresAt > 0 &&
                    Date.now() > rec.expiresAt;
                  const suppliedCoins = adminSellerTopups
                    .filter((t) => t.sellerId === res.userId)
                    .reduce((acc, t) => acc + t.coinsGranted, 0);
                  const soldCoins = sellerTransactions
                    .filter((t) => t.sellerId === res.userId || t.sellerName === res.name)
                    .reduce((acc, t) => acc + t.coins, 0);
                  const isEditing = editingSellerKey === key;

                  return (
                    <div
                      key={res.id}
                      className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">{res.name}</span>
                            <RoleBadges
                              isOwner={res.isOwner}
                              isOfficial={res.isOfficial}
                              isOfficialReseller
                              compact
                            />
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isExpired
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isExpired ? 'Expired' : 'Active'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span>ID: {res.userId}</span>
                            <span>
                              Deposit: Rs. {(rec?.depositPkr || 0).toLocaleString()} PKR
                            </span>
                            <span>
                              Validity:{' '}
                              {rec?.validityMode === 'permanent'
                                ? 'Permanent'
                                : rec?.expiresAt
                                  ? new Date(rec.expiresAt).toLocaleDateString()
                                  : 'Not set'}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
                            <span>
                              Supplied:{' '}
                              <strong className="text-emerald-700">
                                {suppliedCoins.toLocaleString()}
                              </strong>
                            </span>
                            <span>
                              Sold:{' '}
                              <strong className="text-teal-700">
                                {soldCoins.toLocaleString()}
                              </strong>
                            </span>
                            {rec?.note && <span className="text-slate-500">· {rec.note}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingSellerKey(null);
                              } else {
                                setEditingSellerKey(key);
                                setSellerDepositDraft(String(rec?.depositPkr || 0));
                                setSellerValidityDraft(
                                  rec?.validityMode === 'permanent' ? 'permanent' : '30d'
                                );
                                setSellerNoteDraft(rec?.note || '');
                              }
                            }}
                            className="min-h-[36px] px-3 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold"
                          >
                            {isEditing ? 'Close' : 'Record'}
                          </button>
                          <button
                            type="button"
                            onClick={() => ownerToggleOfficialReseller(res.id)}
                            className="min-h-[36px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold"
                          >
                            Turn Off
                          </button>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <label className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 block">
                              Deposit / Tag Fee (PKR)
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={sellerDepositDraft}
                              onChange={(e) => setSellerDepositDraft(e.target.value)}
                              className="w-full h-9 px-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 block">
                              Validity
                            </span>
                            <select
                              value={sellerValidityDraft}
                              onChange={(e) =>
                                setSellerValidityDraft(
                                  e.target.value === 'permanent' ? 'permanent' : '30d'
                                )
                              }
                              className="w-full h-9 px-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white"
                            >
                              <option value="30d">30 Days</option>
                              <option value="permanent">Permanent</option>
                            </select>
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 block">
                              Note (optional)
                            </span>
                            <input
                              type="text"
                              value={sellerNoteDraft}
                              onChange={(e) => setSellerNoteDraft(e.target.value)}
                              placeholder="e.g. Verified deposit"
                              className="w-full h-9 px-2.5 rounded-xl border border-slate-300 text-xs text-slate-900"
                            />
                          </label>
                          <div className="flex items-end">
                            <button
                              type="button"
                              disabled={savingSellerRec}
                              onClick={async () => {
                                setSavingSellerRec(true);
                                const ok = await ownerSaveSellerRecord(key, {
                                  depositPkr: Math.max(0, Number(sellerDepositDraft) || 0),
                                  validityMode: sellerValidityDraft,
                                  note: sellerNoteDraft,
                                });
                                setSavingSellerRec(false);
                                if (ok) setEditingSellerKey(null);
                              }}
                              className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold"
                            >
                              {savingSellerRec ? 'Saving...' : 'Save Record'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* All Coin Seller Transactions Log */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>All Coin Seller Transactions ({sellerTransactions.length})</span>
                </div>
                {sellerTransactions.length > 0 && (
                  <span className="text-[11px] font-mono text-emerald-700 font-bold">
                    Total:{' '}
                    {sellerTransactions.reduce((acc, t) => acc + t.coins, 0).toLocaleString()} 🪙
                  </span>
                )}
              </div>

              {sellerTransactions.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs rounded-xl bg-slate-50 border border-slate-100">
                  No coin seller transactions recorded yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {sellerTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-xl p-3 bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>Seller: {tx.sellerName} (ID: {tx.sellerId})</span>
                          <span>→</span>
                          <span className="text-teal-700">Buyer: {tx.buyerName} (ID: {tx.buyerId})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          {tx.paymentMethod} · {tx.date} {tx.note ? `· ${tx.note}` : ''}
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0">
                        <div className="font-bold text-emerald-700">+{tx.coins.toLocaleString()} Coins</div>
                        <div className="text-[10px] text-slate-500">Rs. {tx.pkrAmount.toLocaleString()} PKR</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== RATE SETTING TAB ==================== */}
        {tab === 'rate-setting' && (
          <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5 max-w-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>Official Coin Rate Setting</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Change the Buy &amp; Sell coin exchange rate anytime across the entire Mehfil Life app.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-[11px] font-extrabold text-amber-800 tabular-nums">
                Active: {coinRatePkr.toLocaleString()} PKR = {coinRateCoins.toLocaleString()} Coins
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateCoinRate(Number(ratePkrInput), Number(rateCoinsInput));
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Rupees (PKR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={ratePkrInput}
                    onChange={(e) => setRatePkrInput(e.target.value)}
                    placeholder="280"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:border-teal-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Coins Amount
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={rateCoinsInput}
                    onChange={(e) => setRateCoinsInput(e.target.value)}
                    placeholder="600000"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-amber-700 tabular-nums focus:outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              {/* Live Calculation Preview */}
              {(() => {
                const p = Math.max(1, Math.floor(Number(ratePkrInput) || 0));
                const c = Math.max(1, Math.floor(Number(rateCoinsInput) || 0));
                return (
                  <div className="rounded-2xl bg-teal-50 border border-teal-200 p-3.5 text-xs text-teal-900 space-y-1 tabular-nums">
                    <div className="font-extrabold">Live Auto-Calculate Preview</div>
                    <div>
                      • {p.toLocaleString()} PKR = <strong>{c.toLocaleString()} Coins</strong>
                    </div>
                    <div>
                      • {(p * 2).toLocaleString()} PKR ={' '}
                      <strong>{(c * 2).toLocaleString()} Coins</strong>
                    </div>
                  </div>
                );
              })()}

              {/* Quick Rate Presets */}
              <div className="flex flex-wrap gap-2">
                {[
                  { pkr: 280, coins: 600000, label: '280 PKR = 600,000 Coins (Default)' },
                  { pkr: 100, coins: 200000, label: '100 PKR = 200,000 Coins' },
                  { pkr: 500, coins: 1200000, label: '500 PKR = 1,200,000 Coins' },
                ].map((preset) => (
                  <button
                    type="button"
                    key={preset.label}
                    onClick={() => {
                      setRatePkrInput(String(preset.pkr));
                      setRateCoinsInput(String(preset.coins));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-bold text-slate-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Rate Setting</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRatePkrInput('280');
                    setRateCoinsInput('600000');
                    updateCoinRate(280, 600000);
                  }}
                  className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                >
                  Reset 280 PKR = 600,000 Coins
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ==================== HOST APPROVALS TAB ==================== */}
        {tab === 'host-approvals' && (
          <div className="space-y-3 max-w-3xl">
            <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-teal-950 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  <span>Host Verification Requests ({hostVerificationRequests.length})</span>
                </h3>
                <p className="text-xs text-teal-800 mt-0.5">
                  Verify Real Name, CNIC / ID Card photo, and live Selfie. Only Approved Hosts can go Live.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black shrink-0">
                {hostVerificationRequests.filter((h) => h.status === 'pending').length} Pending
              </span>
            </div>

            {hostVerificationRequests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No Host Verification applications submitted yet.
              </div>
            ) : (
              hostVerificationRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <span>{req.realName}</span>
                        <span className="text-xs font-mono text-slate-500 font-normal">
                          (ID: {req.userId} · @{req.userName})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            req.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-700 mt-1">
                        CNIC / ID No: <strong>{req.cnicOrId}</strong>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Applied: {req.appliedAt}</div>
                    </div>
                  </div>

                  {/* Photos Grid */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-slate-600">CNIC / ID Card Photo</div>
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(req.cnicPhotoUrl)}
                        className="w-full h-28 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden hover:opacity-90 transition-opacity"
                      >
                        <img
                          src={req.cnicPhotoUrl}
                          alt="CNIC"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-slate-600">Live Selfie Photo</div>
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(req.selfiePhotoUrl)}
                        className="w-full h-28 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden hover:opacity-90 transition-opacity"
                      >
                        <img
                          src={req.selfiePhotoUrl}
                          alt="Selfie"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    </div>
                  </div>

                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => void reviewHostVerification(req.id, 'approved')}
                        className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve Host</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void reviewHostVerification(
                            req.id,
                            'rejected',
                            'Documents unclear or mismatch. Please resubmit.'
                          )
                        }
                        className="flex-1 h-10 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== AGENCIES DASHBOARD TAB ==================== */}
        {tab === 'agencies' && (
          <div className="space-y-4 max-w-3xl">
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-indigo-950 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Agency Dashboard ({agencies.length} Active Agencies)</span>
                </h3>
                <p className="text-xs text-indigo-800 mt-0.5">
                  Each Agency Owner manages 10-20 hosts and earns 5% commission from their hosts&apos; live gift earnings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSubPage('agency')}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Open Agency Portal
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-white border border-slate-200 p-3.5 text-center">
                <div className="font-mono text-xl font-black text-slate-900 tabular-nums">
                  {agencies.length}
                </div>
                <div className="text-[11px] font-bold text-slate-500 mt-0.5">Agencies</div>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-3.5 text-center">
                <div className="font-mono text-xl font-black text-slate-900 tabular-nums">
                  {agencies.reduce((sum, ag) => sum + (ag.hosts?.length || 0), 0)}
                </div>
                <div className="text-[11px] font-bold text-slate-500 mt-0.5">Hosts</div>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-3.5 text-center">
                <div className="font-mono text-xl font-black text-emerald-600 tabular-nums">
                  {agencies.reduce((sum, ag) => sum + (ag.totalEarningsPkr || 0), 0).toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-slate-500 mt-0.5">Earnings</div>
              </div>
            </div>

            {agencies.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="font-display font-bold text-sm text-slate-800">
                  No Agency Yet
                </div>
                <div className="text-xs text-slate-500">
                  0 Agencies · 0 Hosts · 0 Earnings
                </div>
              </div>
            ) : (
              agencies.map((ag) => (
                <div
                  key={ag.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-slate-900">
                          {ag.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-mono text-[10px] font-black">
                          Code: {ag.code}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Owner: <strong>{ag.ownerName}</strong> (ID: {ag.ownerUserId}) · Created: {ag.createdAt}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm font-black text-emerald-600">
                        Rs. {ag.totalEarningsPkr.toLocaleString()} PKR
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        5% Commission · {ag.hosts.length} / 20 Hosts
                      </div>
                    </div>
                  </div>

                  {ag.hosts.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-600">Recruited Hosts:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ag.hosts.map((h) => (
                          <div
                            key={h.userId}
                            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{h.name}</div>
                              <div className="text-[10px] font-mono text-slate-500">
                                ID: {h.userId} · +Rs. {h.earningsPkr.toLocaleString()}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void removeHostFromAgency(ag.id, h.userId)}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold shrink-0"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== APK DOWNLOAD PAGE & FILE HOSTING ==================== */}
        {tab === 'apk-hosting' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                    <Download className="w-4 h-4 text-teal-600" />
                    <span>Mehfil Life APK Download Website</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Share this public link so Android users open Chrome, see the big Download APK button, and install Mehfil Life on mobile.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const link = `${window.location.origin}/download`;
                      navigator.clipboard?.writeText(link);
                      showToast('APK Download link copied!');
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy /download Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSubPage('download-apk')}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Download Page</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-700">APK Status: </span>
                  <span className={apkInfo.available ? 'font-bold text-emerald-700' : 'font-bold text-amber-700'}>
                    {apkInfo.available
                      ? `Live (${apkInfo.fileName} · v${apkInfo.version} · Code ${apkInfo.versionCode || 1}${apkInfo.sizeBytes ? ` · ${(apkInfo.sizeBytes / 1024).toFixed(0)} KB` : ''} · ${apkInfo.mandatory ? 'MANDATORY' : 'OPTIONAL'})`
                      : 'No .apk built yet'}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {typeof window !== 'undefined' ? `${window.location.origin}/api/download/mehfil-life.apk` : '/api/download/mehfil-life.apk'}
                </span>
              </div>

              {/* Build & Publish Update with Persistent Key */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-slate-900">
                    App Update Control (Built With Same Signing Key)
                  </div>
                  <span className="text-[11px] font-mono text-amber-900">
                    Key: /signing/mehfil-life-release.p12
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={apkVersionDraft}
                    onChange={(e) => setApkVersionDraft(e.target.value)}
                    placeholder="Version (e.g. 1.1)"
                    className="h-10 px-3 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={apkVersionCodeDraft}
                    onChange={(e) => setApkVersionCodeDraft(Math.max(1, Number(e.target.value) || 1))}
                    placeholder="Version Code (e.g. 2)"
                    className="h-10 px-3 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                  />
                  <label className="h-10 px-3 rounded-xl border border-slate-200 bg-white flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={apkMandatoryDraft}
                      onChange={(e) => setApkMandatoryDraft(e.target.checked)}
                    />
                    <span>Mandatory (Lazmi Update)</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={apkNotesDraft}
                  onChange={(e) => setApkNotesDraft(e.target.value)}
                  placeholder="Update details / What's new (e.g. Bug fixes & faster live rooms)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={buildingApkUpdate}
                    onClick={async () => {
                      const cleanVer = apkVersionDraft.trim();
                      if (!cleanVer) {
                        showToast('Enter a version number like 1.1');
                        return;
                      }
                      setBuildingApkUpdate(true);
                      try {
                        const token = firebaseUser ? await firebaseUser.getIdToken() : '';
                        const resp = await fetch('/api/owner/apk-publish-update', {
                          method: 'POST',
                          headers: {
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            version: cleanVer,
                            versionCode: Math.max(1, Number(apkVersionCodeDraft) || 1),
                            mandatory: apkMandatoryDraft,
                            releaseNotes: apkNotesDraft.trim(),
                            appUrl: window.location.origin.startsWith('https://')
                              ? window.location.origin
                              : undefined,
                          }),
                        });
                        const data = await resp.json();
                        if (!resp.ok) {
                          showToast(data?.error || 'Failed to build APK update');
                        } else {
                          setApkInfo(data.status);
                          showToast(`Signed APK v${data.status?.version || cleanVer} built & live!`);
                        }
                      } catch {
                        showToast('Network error building APK update');
                      } finally {
                        setBuildingApkUpdate(false);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold"
                  >
                    {buildingApkUpdate ? 'Building Signed APK...' : `Build & Publish Signed v${apkVersionDraft || '1.1'}`}
                  </button>
                  <button
                    type="button"
                    disabled={savingVersionRules}
                    onClick={async () => {
                      setSavingVersionRules(true);
                      try {
                        const token = firebaseUser ? await firebaseUser.getIdToken() : '';
                        const resp = await fetch('/api/owner/apk-version-settings', {
                          method: 'POST',
                          headers: {
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            version: apkVersionDraft.trim() || '1.0',
                            versionCode: Math.max(1, Number(apkVersionCodeDraft) || 1),
                            mandatory: apkMandatoryDraft,
                            releaseNotes: apkNotesDraft.trim(),
                          }),
                        });
                        const data = await resp.json();
                        if (!resp.ok) {
                          showToast(data?.error || 'Failed to update rules');
                        } else {
                          setApkInfo(data.status);
                          showToast('Update rules saved!');
                        }
                      } catch {
                        showToast('Network error saving version rules');
                      } finally {
                        setSavingVersionRules(false);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold"
                  >
                    {savingVersionRules ? 'Saving...' : 'Save Optional / Mandatory Mode'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-teal-600" />
                    <span>Upload Custom Signed .apk Package</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={apkFileInputRef}
                      type="file"
                      accept=".apk,application/vnd.android.package-archive"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingApk(true);
                        try {
                          const token = firebaseUser ? await firebaseUser.getIdToken() : '';
                          const resp = await fetch('/api/owner/apk-upload', {
                            method: 'POST',
                            headers: {
                              ...(token ? { Authorization: `Bearer ${token}` } : {}),
                              'Content-Type': 'application/vnd.android.package-archive',
                              'x-apk-version': apkVersionDraft || '1.0',
                              'x-apk-version-code': String(apkVersionCodeDraft || 1),
                              'x-apk-mandatory': apkMandatoryDraft ? 'true' : 'false',
                              'x-apk-notes': encodeURIComponent(apkNotesDraft || ''),
                            },
                            body: file,
                          });
                          const data = await resp.json();
                          if (!resp.ok) {
                            showToast(data?.error || 'APK upload failed');
                          } else {
                            setApkInfo(data.status);
                            showToast('Mehfil-Life.apk uploaded and live!');
                          }
                        } catch {
                          showToast('Network error uploading APK');
                        } finally {
                          setUploadingApk(false);
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingApk}
                      onClick={() => apkFileInputRef.current?.click()}
                      className="flex-1 min-h-[40px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingApk ? 'Uploading...' : 'Select & Upload .apk'}</span>
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSavingApkUrl(true);
                    try {
                      const token = firebaseUser ? await firebaseUser.getIdToken() : '';
                      const resp = await fetch('/api/owner/apk-url', {
                        method: 'POST',
                        headers: {
                          ...(token ? { Authorization: `Bearer ${token}` } : {}),
                          'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                          url: apkUrlDraft.trim(),
                          version: apkVersionDraft.trim() || '1.0',
                          versionCode: Math.max(1, Number(apkVersionCodeDraft) || 1),
                          mandatory: apkMandatoryDraft,
                          releaseNotes: apkNotesDraft.trim(),
                        }),
                      });
                      const data = await resp.json();
                      if (!resp.ok) {
                        showToast(data?.error || 'Failed to save APK URL');
                      } else {
                        setApkInfo(data.status);
                        showToast('APK download URL updated');
                      }
                    } catch {
                      showToast('Network error saving APK URL');
                    } finally {
                      setSavingApkUrl(false);
                    }
                  }}
                  className="rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-teal-600" />
                    <span>Or Host via External HTTPS .apk Link</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={apkUrlDraft}
                      onChange={(e) => setApkUrlDraft(e.target.value)}
                      placeholder="https://example.com/Mehfil-Life.apk"
                      className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs min-w-0"
                    />
                    <button
                      type="submit"
                      disabled={savingApkUrl}
                      className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shrink-0"
                    >
                      {savingApkUrl ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>
              </div>

              {apkInfo.available && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const token = firebaseUser ? await firebaseUser.getIdToken() : '';
                        const resp = await fetch('/api/owner/apk', {
                          method: 'DELETE',
                          headers: token ? { Authorization: `Bearer ${token}` } : {},
                        });
                        const data = await resp.json();
                        if (resp.ok) {
                          setApkInfo(data.status);
                          setApkUrlDraft('');
                          showToast('Hosted APK removed');
                        }
                      } catch {
                        showToast('Failed to remove hosted APK');
                      }
                    }}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Hosted APK</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Document Photo Lightbox */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-xl w-full bg-slate-950 rounded-3xl overflow-hidden border border-white/20">
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewPhoto} alt="Verification Document" referrerPolicy="no-referrer" className="w-full max-h-[80vh] object-contain" />
          </div>
        </div>
      )}

      {/* Give Assets / VIP / Frames / Vehicles Modal */}
      {giftTargetId && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setGiftTargetId(null)}
        >
          <form
            onSubmit={handleGiveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                <span>Owner Gift & Privileges</span>
              </h3>
              <button type="button" onClick={() => setGiftTargetId(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-500" /> Give Coins
                </label>
                <input
                  type="number"
                  min={0}
                  value={giveCoinsInput}
                  onChange={(e) => setGiveCoinsInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Gem className="w-3.5 h-3.5 text-cyan-500" /> Give Diamonds
                </label>
                <input
                  type="number"
                  min={0}
                  value={giveDiamondsInput}
                  onChange={(e) => setGiveDiamondsInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Set VIP (0–7)</label>
                <select
                  value={giveVipInput}
                  onChange={(e) => setGiveVipInput(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                    <option key={v} value={v}>
                      {v === 0 ? 'None' : `VIP ${v}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Set SVIP (0–7)</label>
                <select
                  value={giveSvipInput}
                  onChange={(e) => setGiveSvipInput(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                    <option key={v} value={v}>
                      {v === 0 ? 'None' : `SVIP ${v}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold">
              <span>Grant M2 Badge</span>
              <input
                type="checkbox"
                checked={giveM2Input}
                onChange={(e) => setGiveM2Input(e.target.checked)}
                className="w-4 h-4 accent-teal-600"
              />
            </label>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Give Frame or Vehicle</label>
              <select
                value={giveItemId}
                onChange={(e) => setGiveItemId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="">None</option>
                {LEVEL_FRAMES.slice(0, 8).map((f) => (
                  <option key={f.id} value={f.id}>
                    Frame: {f.name}
                  </option>
                ))}
                {LEVEL_VEHICLES.slice(0, 8).map((v) => (
                  <option key={v.id} value={v.id}>
                    Vehicle: {v.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm Grant</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

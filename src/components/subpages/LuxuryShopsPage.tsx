import React, { useMemo, useState } from 'react';
import {
  Car,
  Coins,
  Crown,
  Eye,
  Frame,
  Gift,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  LUXURY_CATEGORIES,
  LUXURY_ENTRIES,
  LUXURY_VEHICLES,
  toStoreItem,
} from '../../data/luxuryCatalogData';
import { STORE_ITEMS } from '../../data/mehfilData';
import { LuxuryCatalogItem, LuxuryCategory } from '../../types/app';
import { LuxuryAvatarWithFrame, LuxuryVehicleBadge } from '../LuxuryAvatarFrame';
import { SubPageHeader } from './SubPageHeader';

interface LuxuryShopViewProps {
  initialTab?: 'frame' | 'vehicle' | 'entry' | 'other';
}

export const LuxuryShopView: React.FC<LuxuryShopViewProps> = ({ initialTab = 'frame' }) => {
  const {
    user,
    allFrames,
    buyStoreItem,
    equipItem,
    openSubPage,
    playEntryPreview,
  } = useApp();

  const [shopTab, setShopTab] = useState<'frame' | 'vehicle' | 'entry' | 'other'>(initialTab);
  const [catFilter, setCatFilter] = useState<'All' | LuxuryCategory>('All');
  const [query, setQuery] = useState('');
  const [tryOnItem, setTryOnItem] = useState<LuxuryCatalogItem | null>(null);

  const activeCatalog: LuxuryCatalogItem[] = useMemo(() => {
    if (shopTab === 'frame') return allFrames;
    if (shopTab === 'vehicle') return LUXURY_VEHICLES;
    if (shopTab === 'entry') return LUXURY_ENTRIES;
    return [];
  }, [shopTab, allFrames]);

  const filteredLuxury = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    return activeCatalog.filter((item) => {
      if (!item?.id || seen.has(item.id)) return false;
      seen.add(item.id);
      const catOk = catFilter === 'All' ? true : item.category === catFilter;
      const qOk = !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [activeCatalog, catFilter, query]);

  const otherItems = STORE_ITEMS.filter((i) => i.category === 'bubble' || i.category === 'gift');

  const getEntryIcon = (theme?: LuxuryCatalogItem['entryTheme']) => {
    switch (theme) {
      case 'dragon-fire':
        return '🐉';
      case 'lion-roar':
        return '🦁';
      case 'eagle-wings':
        return '🦅';
      case 'car-smoke':
        return '🏎️';
      case 'red-carpet':
        return '🟥';
      case 'ice-storm':
        return '❄️';
      case 'rainbow-aura':
        return '🌈';
      default:
        return '👑';
    }
  };

  const handleBuyLuxury = async (item: LuxuryCatalogItem) => {
    const ok = await buyStoreItem(toStoreItem(item));
    if (ok) {
      equipItem(item.id, item.kind);
    }
  };

  const pageTitle =
    shopTab === 'frame'
      ? 'Frame Shop (108)'
      : shopTab === 'vehicle'
        ? 'Vehicle Shop (108)'
        : shopTab === 'entry'
          ? 'Entry Shop (108)'
          : 'Mehfil Life Store';

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <SubPageHeader
        title={pageTitle}
        rightAction={
          <button
            onClick={() => openSubPage('wallet')}
            className="min-h-[40px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1.5 tabular-nums"
          >
            <Coins className="w-4 h-4 text-amber-500" />
            <span>{user.coins.toLocaleString()}</span>
          </button>
        }
      />

      <div className="px-4 sm:px-6 pt-4 space-y-4">
        {/* Luxury Shop Top Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-teal-950 to-slate-900 p-4 sm:p-5 text-white border border-amber-400/40 shadow-lg flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>3D Luxury Boutique · 324+ Exclusive Effects</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold gold-3d-text">
              Frames, Vehicles & Room Entries
            </h2>
            <p className="text-[11px] text-teal-100/85">
              Tap Try on any item for instant live 3D Host Seat preview or Play full-screen Room Entry.
            </p>
          </div>
          <div className="hidden sm:block shrink-0">
            <LuxuryAvatarWithFrame
              avatarUrl={user.avatarUrl}
              frameId={user.equippedFrame || 'lux-fr-golden-1'}
              vehicleId={user.equippedVehicle || 'lux-veh-golden-1'}
              size="md"
              darkBackdrop
            />
          </div>
        </div>

        {/* Shop Section Switcher: Frame Shop, Vehicle Shop, Entry Shop, Bubbles & Gifts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'frame', label: 'Frame Shop', count: allFrames.length, icon: <Frame className="w-4 h-4" /> },
              { id: 'vehicle', label: 'Vehicle Shop', count: LUXURY_VEHICLES.length, icon: <Car className="w-4 h-4" /> },
              { id: 'entry', label: 'Entry Shop', count: LUXURY_ENTRIES.length, icon: <Crown className="w-4 h-4" /> },
              { id: 'other', label: 'Gift Gallery', count: 1 + otherItems.length, icon: <Gift className="w-4 h-4 text-amber-500" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setShopTab(t.id)}
              className={`min-h-[48px] px-3 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all ${
                shopTab === t.id
                  ? 'bg-gradient-to-r from-teal-700 to-emerald-700 text-white border-teal-500 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-bold truncate">
                {t.icon}
                <span className="truncate">{t.label}</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                  shopTab === t.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {shopTab !== 'other' ? (
          <>
            {/* Search & 8 Luxury Categories */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${shopTab}s across Golden, Diamond, Royal, King, Fire, Ice...`}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(['All', ...LUXURY_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                      catFilter === cat
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Catalog Count */}
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>
                Showing <strong className="text-slate-900 tabular-nums">{filteredLuxury.length}</strong>{' '}
                3D {shopTab === 'frame' ? 'Frames' : shopTab === 'vehicle' ? 'Vehicles' : 'Room Entries'}
              </span>
              <span className="text-[11px] font-semibold text-teal-700">Live 3D Preview Ready</span>
            </div>

            {/* 3D Luxury Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredLuxury.map((item) => {
                const owned = user.ownedItemIds.includes(item.id);
                const equipped =
                  (item.kind === 'frame' && user.equippedFrame === item.id) ||
                  (item.kind === 'vehicle' && user.equippedVehicle === item.id) ||
                  (item.kind === 'entry' && user.equippedEntry === item.id);

                return (
                  <div
                    key={`${shopTab}-${item.id}`}
                    className="rounded-3xl bg-white border border-slate-200 hover:border-amber-400 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                  >
                    {/* Live 3D Stage Box */}
                    {item.kind === 'entry' && item.entryImageUrl ? (
                      <button
                        type="button"
                        onClick={() => playEntryPreview(item)}
                        aria-label={`Play ${item.name}`}
                        className="relative w-full h-[212px] bg-black overflow-hidden group cursor-pointer"
                      >
                        <img
                          src={item.entryImageUrl}
                          alt=""
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-amber-400/90 group-hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.85)] transition-transform group-hover:scale-110">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </div>
                      </button>
                    ) : (
                    <div
                      className={`relative px-4 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white flex flex-col items-center justify-center gap-2 ${
                        item.frameImageUrl || item.frameVideoUrl ? 'py-7 min-h-[192px]' : 'py-6 min-h-[172px]'
                      }`}
                    >
                      <span
                        className={`absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-gradient-to-r ${item.accentGradient} text-slate-950`}
                      >
                        {item.category}
                      </span>
                      <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/10 text-teal-100">
                        {item.durationDays}d
                      </span>

                      {item.kind === 'frame' && (
                        <LuxuryAvatarWithFrame
                          avatarUrl={user.avatarUrl}
                          fallbackName={user.nickname}
                          frameItem={item}
                          size="md"
                          darkBackdrop
                          showVehicleBelow={false}
                        />
                      )}

                      {item.kind === 'vehicle' && (
                        <div className="flex flex-col items-center gap-2 pt-3">
                          <div
                            className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.accentGradient} p-[2px] animate-float-3d shadow-lg`}
                          >
                            <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center text-3xl">
                              {item.vehicleMotif === 'dragon'
                                ? '🐉'
                                : item.vehicleMotif === 'lion'
                                  ? '🦁'
                                  : item.vehicleMotif === 'eagle'
                                    ? '🦅'
                                    : item.vehicleMotif === 'jet'
                                      ? '🛩️'
                                      : item.vehicleMotif === 'crown'
                                        ? '👑'
                                        : '🏎️'}
                            </div>
                          </div>
                          <LuxuryVehicleBadge vehicleItem={item} compact />
                        </div>
                      )}

                      {item.kind === 'entry' && (
                        <div className="flex flex-col items-center gap-2 pt-3">
                          <div
                            className={`px-4 py-2.5 rounded-2xl bg-gradient-to-r ${item.accentGradient} text-slate-950 font-display font-black text-sm shadow-xl flex items-center gap-2 animate-neon-glow`}
                          >
                            <span className="text-xl">{getEntryIcon(item.entryTheme)}</span>
                            <span className="truncate max-w-[155px]">{item.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => playEntryPreview(item)}
                            className="px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 shadow"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Play Entry</span>
                          </button>
                        </div>
                      )}
                    </div>
                    )}

                    {/* Details + Price + Try & Buy Actions */}
                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1 text-sm font-extrabold text-amber-600 tabular-nums">
                          <Coins className="w-4 h-4" />
                          <span>{item.priceCoins.toLocaleString()}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.kind === 'entry') {
                                playEntryPreview(item);
                              } else {
                                setTryOnItem(item);
                              }
                            }}
                            className="min-h-[38px] px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1"
                          >
                            {item.kind === 'entry' ? (
                              <>
                                <Play className="w-3 h-3 fill-current" />
                                <span>Try</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Try</span>
                              </>
                            )}
                          </button>

                          {owned ? (
                            <button
                              type="button"
                              onClick={() => equipItem(item.id, item.kind)}
                              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold ${
                                equipped
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-teal-50 text-teal-700 border border-teal-200'
                              }`}
                            >
                              {equipped ? 'Equipped' : 'Equip'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBuyLuxury(item)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                            >
                              Buy
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Gift Gallery & Items Section */
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <div className="font-display font-bold text-sm text-slate-900">
                    Gift Gallery
                  </div>
                  <p className="text-xs text-slate-500">
                    New gifts will appear here soon.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openSubPage('gift-gallery')}
                className="w-full sm:w-auto min-h-[40px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Eye className="w-4 h-4" />
                <span>Open Gift Gallery</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {otherItems.map((item) => {
                const owned = user.ownedItemIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shrink-0`}
                      >
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">{item.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.durationDays} Days · {item.description}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1 text-sm font-bold text-amber-600 tabular-nums">
                        <Coins className="w-4 h-4" />
                        <span>{item.priceCoins.toLocaleString()}</span>
                      </div>
                      <button
                        onClick={() => buyStoreItem(item)}
                        className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                          owned ? 'bg-teal-50 text-teal-700' : 'bg-teal-600 hover:bg-teal-700 text-white'
                        }`}
                      >
                        {owned ? 'Owned' : 'Buy'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live 3D Host Seat Try-On Modal */}
      {tryOnItem && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setTryOnItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-950 via-teal-950 to-slate-950 text-white border border-amber-400/50 p-6 shadow-2xl space-y-5 text-center"
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-[10px] font-extrabold text-amber-300 uppercase">
                Live Host Seat 3D Try-On
              </span>
              <button
                type="button"
                onClick={() => setTryOnItem(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-12 flex flex-col items-center justify-center space-y-6 rounded-3xl bg-white/5 border border-white/10">
              <LuxuryAvatarWithFrame
                avatarUrl={user.avatarUrl}
                fallbackName={user.nickname}
                frameItem={tryOnItem.kind === 'frame' ? tryOnItem : undefined}
                frameId={tryOnItem.kind !== 'frame' ? user.equippedFrame || 'lux-fr-golden-1' : undefined}
                vehicleItem={tryOnItem.kind === 'vehicle' ? tryOnItem : undefined}
                vehicleId={tryOnItem.kind !== 'vehicle' ? user.equippedVehicle : undefined}
                size="xl"
                isOwner={user.isOwner}
                darkBackdrop
              />
              <div className="pt-2 font-display font-extrabold text-base gold-3d-text">
                {tryOnItem.name}
              </div>
              <div className="text-xs text-teal-100/80">
                {tryOnItem.category} Tier · {tryOnItem.durationDays} Days
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="text-left">
                <div className="text-[10px] text-teal-200">Shop Price</div>
                <div className="text-base font-extrabold text-amber-300 tabular-nums">
                  {tryOnItem.priceCoins.toLocaleString()} Coins
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleBuyLuxury(tryOnItem);
                  setTryOnItem(null);
                }}
                className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-extrabold shadow-lg"
              >
                Buy & Equip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

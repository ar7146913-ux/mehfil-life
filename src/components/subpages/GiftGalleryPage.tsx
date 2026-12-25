import React, { useMemo, useRef, useState } from 'react';
import {
  Crown,
  Gift,
  Maximize2,
  Mic,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RoomGift } from '../../data/roomGiftsData';
import { FullscreenGiftOverlay } from '../room/FullscreenGiftOverlay';
import { SubPageHeader } from './SubPageHeader';

function formatCoinScale(price: number): string {
  if (price >= 10_000_000) {
    const cr = price / 10_000_000;
    return `${Number.isInteger(cr) ? cr : cr.toFixed(2)} Crore Coins`;
  }
  if (price >= 100_000) {
    const lakh = price / 100_000;
    return `${Number.isInteger(lakh) ? lakh : lakh.toFixed(2)} Lakh Coins`;
  }
  return `${price.toLocaleString()} Coins`;
}

export const GiftGalleryPage: React.FC = () => {
  const { user, roomGifts, openSubPage, setActiveTab, rooms, joinRoom, showToast } = useApp();
  const enabledGifts = useMemo(
    () => roomGifts.filter((g) => g.isEnabled !== false),
    [roomGifts]
  );

  const [selectedGiftId, setSelectedGiftId] = useState<string>(enabledGifts[0]?.id || '');
  const [fullscreenPreview, setFullscreenPreview] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (enabledGifts.length > 0 && !enabledGifts.some((g) => g.id === selectedGiftId)) {
      setSelectedGiftId(enabledGifts[0].id);
    }
  }, [enabledGifts, selectedGiftId]);

  const activeGift: RoomGift | undefined =
    enabledGifts.find((g) => g.id === selectedGiftId) || enabledGifts[0];

  const currentVideoUrl = activeGift?.videoUrl;

  React.useEffect(() => {
    if (!currentVideoUrl) return;
    const v = document.createElement('video');
    v.src = currentVideoUrl;
    v.preload = 'auto';
    v.load();
  }, [currentVideoUrl]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !isMuted;
    videoRef.current.muted = next;
    setIsMuted(next);
  };

  const handleReplay = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const handleSendInLiveRoom = () => {
    if (rooms.length > 0) {
      joinRoom(rooms[0].roomId);
      showToast(`Joined ${rooms[0].title}. Tap the Gift Box icon to send!`);
    } else {
      setActiveTab('home');
      openSubPage('none');
      showToast('Create or join a live room from Home to send this gift!');
    }
  };

  if (!activeGift) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
        <SubPageHeader title="Gift Gallery (گفٹ گیلری)" />
        <div className="max-w-md mx-auto px-4 pt-12">
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-xs space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <Gift className="w-8 h-8" />
            </div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Gift Gallery is Empty
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              No gifts available right now. Check back soon!
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Gallery Header — NO Wallet Balance here (Wallet Balance is in Account only) */}
      <SubPageHeader title="Gift Gallery (گفٹ گیلری)" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        {/* Top Hero Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-[#052921] to-[#081f2c] text-white p-5 sm:p-7 shadow-xl border border-emerald-400/35 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                <span>{currentVideoUrl ? 'Supreme MP4 Animated Gift' : 'Animated Room Gift'}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {activeGift.name}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                {currentVideoUrl
                  ? 'Full-screen animated gift with original audio sound. Plays directly on every member screen inside live voice rooms.'
                  : 'Full-screen 5-second celebratory gift animation synced across all room members with sender and coin broadcast.'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-amber-400/50 p-4 shrink-0 text-center space-y-1">
              <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                Official Gift Price
              </div>
              <div className="font-mono text-2xl font-black text-amber-300 tracking-tight tabular-nums">
                {activeGift.price.toLocaleString()}
              </div>
              <div className="text-xs font-extrabold text-amber-100">
                {formatCoinScale(activeGift.price)}
              </div>
            </div>
          </div>
        </div>

        {/* All Available Gifts Catalog Strip (Firebase Synced Gifts) */}
        {enabledGifts.length > 0 && (
          <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-teal-600" />
                <span>All Store &amp; Room Gifts ({enabledGifts.length})</span>
              </div>
              <span className="text-[11px] text-slate-500">Tap any gift to preview animation</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {enabledGifts.map((g) => {
                const selected = g.id === activeGift.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGiftId(g.id)}
                    className={`rounded-2xl p-3 border text-left transition-all flex items-center gap-2.5 ${
                      selected
                        ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400 shadow-xs'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                      {g.thumbnailUrl || g.imageUrl ? (
                        <img
                          src={g.thumbnailUrl || g.imageUrl}
                          alt={g.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl">{g.icon}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">{g.name}</div>
                      <div className="font-mono text-[11px] font-bold text-amber-600 truncate">
                        {formatCoinScale(g.price)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Video / Animation Player & Inspection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left Column: Direct MP4 or Animated Gift Preview */}
          <div className="md:col-span-5 rounded-3xl bg-slate-950 border border-slate-800 p-3 shadow-xl space-y-3">
            {currentVideoUrl ? (
              <div className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-black flex items-center justify-center group cursor-pointer">
                <video
                  ref={videoRef}
                  src={currentVideoUrl}
                  preload="auto"
                  playsInline
                  autoPlay
                  loop
                  muted={isMuted}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onClick={() => setFullscreenPreview(true)}
                  className="w-full h-full object-contain"
                />

                <div
                  onClick={() => setFullscreenPreview(true)}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold flex items-center gap-1 shadow-md transition-all"
                >
                  <Maximize2 className="w-3 h-3 text-amber-300" />
                  <span>Tap Full Screen</span>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-x-2 bottom-2 p-2 rounded-2xl bg-black/75 backdrop-blur-md border border-white/20 flex items-center justify-between gap-2 text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Pause video' : 'Play video'}
                      className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                    >
                      <Play className={`w-4 h-4 ${isPlaying ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute original audio' : 'Mute audio'}
                      className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                    >
                      {isMuted ? (
                        <VolumeX className="w-4 h-4 text-rose-300" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-300" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleReplay}
                      aria-label="Replay from start"
                      className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFullscreenPreview(true)}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] flex items-center gap-1"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => setFullscreenPreview(true)}
                className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-gradient-to-br from-[#021b15] via-slate-950 to-[#042430] flex flex-col items-center justify-center p-6 text-center cursor-pointer border border-emerald-400/20"
              >
                <div className="w-32 h-32 rounded-3xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center overflow-hidden shadow-2xl">
                  {activeGift.imageUrl || activeGift.thumbnailUrl ? (
                    <img
                      src={activeGift.imageUrl || activeGift.thumbnailUrl}
                      alt={activeGift.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-7xl">{activeGift.icon}</span>
                  )}
                </div>
                <div className="mt-4 font-display font-extrabold text-xl text-white">
                  {activeGift.name}
                </div>
                <div className="mt-1 text-xs font-mono font-bold text-amber-300">
                  {activeGift.price.toLocaleString()} Coins
                </div>
                <div className="mt-4 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Preview 5s Fullscreen Effect</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFullscreenPreview(true)}
              className="w-full min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-105 active:scale-[0.99] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <Maximize2 className="w-4 h-4" />
              <span>
                {currentVideoUrl
                  ? 'Open Full Screen Straight · Original Audio'
                  : 'Play 5s Fullscreen Gift Animation'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>HD Live Effect</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 font-mono text-[10px] font-bold">
                {currentVideoUrl ? 'Original Audio 100%' : '5s FX'}
              </span>
            </div>
          </div>

          {/* Right Column: Detailed Specs & Sending Controls */}
          <div className="md:col-span-7 space-y-4">
            <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 font-bold text-xl flex items-center justify-center overflow-hidden">
                    {activeGift.thumbnailUrl || activeGift.imageUrl ? (
                      <img
                        src={activeGift.thumbnailUrl || activeGift.imageUrl}
                        alt={activeGift.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      activeGift.icon
                    )}
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-lg text-slate-900">
                      {activeGift.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeGift.subtitle || 'Synced Room Fullscreen Gift Effect'}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  Active in Live Rooms
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Price in Coins
                  </div>
                  <div className="font-mono text-base font-extrabold text-amber-600">
                    {activeGift.price.toLocaleString()} 🪙
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    {formatCoinScale(activeGift.price)}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Playback Mode
                  </div>
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{currentVideoUrl ? 'Original Video Audio' : '5s Animated Stage'}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    Plays on all room screens
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Category &amp; Tier
                  </div>
                  <div className="font-bold text-slate-900 capitalize">
                    {activeGift.category} · {activeGift.tier}
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    Overlay above all room UI
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Hosting &amp; Sync
                  </div>
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                    <span>Live Room HD</span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    Same video synced for every user
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 text-xs text-teal-950 space-y-1.5 leading-relaxed">
                <div className="font-bold text-teal-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <span>Live Room Fullscreen Gift Broadcast:</span>
                </div>
                <p>
                  1. Sending <strong>{activeGift.name}</strong> triggers the fullscreen animation on{' '}
                  <strong>every room member&apos;s screen</strong> on top of chat and seats.
                </p>
                <p>
                  2. Sender name, Receiver name, Gift name, and{' '}
                  <strong>{activeGift.price.toLocaleString()} Coins</strong> appear cleanly in the banner and room chat.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(true)}
                  className="flex-1 min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:brightness-105 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4 stroke-[2.5]" />
                  <span>Watch Fullscreen Animation</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendInLiveRoom}
                  className="min-h-[48px] px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Mic className="w-4 h-4 text-amber-300" />
                  <span>Send in Live Room</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Gift Overlay Preview */}
      {fullscreenPreview && (
        <FullscreenGiftOverlay
          gift={{
            item: activeGift,
            sender: user.nickname.trim() || 'Mehfil User',
            senderAvatar: user.avatarUrl,
            recipient: 'All Room Guests',
            quantity: 1,
            isPreview: true,
          }}
          muted={false}
          onClose={() => setFullscreenPreview(false)}
        />
      )}
    </div>
  );
};

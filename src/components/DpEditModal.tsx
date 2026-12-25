import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crop,
  Frame,
  Image as ImageIcon,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import { compressImageFileToDataUrl, uploadImageDataUrl } from '../utils/uploadImage';
import { LuxuryAvatarWithFrame } from './LuxuryAvatarFrame';

interface DpEditModalProps {
  open: boolean;
  onClose: () => void;
}

type DpMode = 'menu' | 'camera' | 'crop' | 'frames';

const STARTER_FREE_DP_FRAME_IDS = [
  'frame-golden-crown',
];

export const DpEditModal: React.FC<DpEditModalProps> = ({ open, onClose }) => {
  const { user, firebaseUser, allFrames, updateDp, removeDp, applyQuickDpFrame, equipItem, openSubPage, showToast } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [mode, setMode] = useState<DpMode>('menu');
  const [draftImage, setDraftImage] = useState<string>(user.avatarUrl || '');
  const [zoom, setZoom] = useState<number>(1.15);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [previewFrameId, setPreviewFrameId] = useState<string | null>(user.equippedFrame);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [savingDp, setSavingDp] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setMode('menu');
      return;
    }
    setDraftImage(user.avatarUrl || '');
    setPreviewFrameId(user.equippedFrame);
  }, [open, user.avatarUrl, user.equippedFrame]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    setMode('camera');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live camera preview unavailable here. Use the Snap / Upload button below.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError('Camera access blocked or unavailable. Tap Capture Photo File below.');
    }
  };

  const handleCaptureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      cameraFallbackInputRef.current?.click();
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      stopCamera();
      setDraftImage(dataUrl);
      setZoom(1.15);
      setOffsetX(0);
      setOffsetY(0);
      setRotation(0);
      setMode('crop');
    }
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 900, 0.85);
      stopCamera();
      setDraftImage(compressed);
      setZoom(1.15);
      setOffsetX(0);
      setOffsetY(0);
      setRotation(0);
      setMode('crop');
    } catch (err: any) {
      showToast(err?.message || 'Could not read selected photo');
    }
  };

  const handleApplyCrop = () => {
    if (!draftImage || savingDp) {
      if (!draftImage) showToast('Pick or take a photo first to crop');
      return;
    }
    setSavingDp(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => {
      setSavingDp(false);
      showToast('Could not read photo for cropping');
    };
    img.onload = async () => {
      try {
        const size = 400;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setSavingDp(false);
          return;
        }

        ctx.clearRect(0, 0, size, size);
        ctx.save();
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const scale = Math.max(size / img.width, size / img.height) * zoom;
        ctx.translate(size / 2 + offsetX * 2, size / 2 + offsetY * 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(
          img,
          (-img.width * scale) / 2,
          (-img.height * scale) / 2,
          img.width * scale,
          img.height * scale
        );
        ctx.restore();

        const cropped = canvas.toDataURL('image/png');
        const uploadedUrl = await uploadImageDataUrl(cropped);
        updateDp(uploadedUrl);
        setMode('menu');
      } catch (err: any) {
        showToast(err?.message || 'Failed to upload DP image');
      } finally {
        setSavingDp(false);
      }
    };
    img.src = draftImage;
  };

  const handleSaveDirectNoCrop = async () => {
    if (!draftImage || savingDp) return;
    setSavingDp(true);
    try {
      const uploadedUrl = await uploadImageDataUrl(draftImage);
      updateDp(uploadedUrl);
      setMode('menu');
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload DP image');
    } finally {
      setSavingDp(false);
    }
  };

  const availableQuickFrames = [
    ...allFrames.filter(
      (f) => STARTER_FREE_DP_FRAME_IDS.includes(f.id) || user.ownedItemIds.includes(f.id)
    ),
    ...allFrames.slice(0, 16),
  ].filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DP Edit Popup"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-teal-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-700 text-white flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base">
              {mode === 'menu'
                ? 'Edit Profile DP & Frame'
                : mode === 'camera'
                  ? 'Take Photo'
                  : mode === 'crop'
                    ? 'Crop DP'
                    : 'Mehfil Life DP Frames'}
            </h2>
            <p className="text-[11px] text-teal-100">
              {user.userId ? `ID: ${user.userId} · ` : ''}Unlimited DP changes anytime
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (mode !== 'menu') {
                stopCamera();
                setMode('menu');
              } else {
                onClose();
              }
            }}
            aria-label="Close DP editor"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFilePicked}
          className="hidden"
        />
        <input
          ref={cameraFallbackInputRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFilePicked}
          className="hidden"
        />

        <div className="p-5 overflow-y-auto space-y-5">
          {mode === 'menu' && (
            <>
              {/* Live DP + Tight Frame Preview */}
              <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 px-5 pt-8 pb-6 flex flex-col items-center text-center space-y-5 border border-amber-400/30 overflow-visible">
                <div className="w-[146px] h-[146px] flex items-center justify-center overflow-visible">
                  <LuxuryAvatarWithFrame
                    avatarUrl={user.avatarUrl}
                    fallbackName={user.nickname}
                    frameId={user.equippedFrame}
                    vehicleId={user.equippedVehicle}
                    size="xl"
                    isOwner={isVerifiedOwner}
                    darkBackdrop
                    showVehicleBelow={false}
                  />
                </div>
                <div className="text-xs text-teal-100">
                  {user.avatarUrl ? 'Tap an option below to update or crop your DP' : 'No DP set yet · Pick or take any photo'}
                </div>
              </div>

              {/* 6 Requested DP Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="min-h-[54px] px-3.5 py-2.5 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 flex items-center gap-2.5 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Take Photo</div>
                    <div className="text-[10px] text-teal-700">Live camera snap</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[54px] px-3.5 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 flex items-center gap-2.5 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Choose from Gallery</div>
                    <div className="text-[10px] text-emerald-700">Upload any photo</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!user.avatarUrl) {
                      galleryInputRef.current?.click();
                      return;
                    }
                    setDraftImage(user.avatarUrl);
                    setMode('crop');
                  }}
                  className="min-h-[54px] px-3.5 py-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-950 flex items-center gap-2.5 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <Crop className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Crop DP</div>
                    <div className="text-[10px] text-sky-700">Zoom, pan & round cut</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('frames')}
                  className="min-h-[54px] px-3.5 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 flex items-center gap-2.5 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center shrink-0">
                    <Frame className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Add Frame on DP</div>
                    <div className="text-[10px] text-amber-800">Golden Dragon & 3D</div>
                  </div>
                </button>
              </div>

              {/* Choose from Mehfil Life DP Frames & Remove DP */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setMode('frames')}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-bold text-xs flex items-center justify-between shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Choose from Mehfil Life DP Frames</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-950/15 text-[10px]">108+ 3D Frames</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    removeDp();
                  }}
                  disabled={!user.avatarUrl}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 disabled:opacity-45 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove DP</span>
                </button>
              </div>
            </>
          )}

          {mode === 'camera' && (
            <div className="space-y-4 text-center">
              <div className="relative w-64 h-64 mx-auto rounded-full overflow-hidden bg-slate-950 border-4 border-teal-500 shadow-lg flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {cameraError && (
                  <p className="absolute inset-4 flex items-center justify-center text-xs text-teal-100 bg-slate-900/90 rounded-full p-4">
                    {cameraError}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCaptureFromVideo}
                  className="flex-1 min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Snap Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraFallbackInputRef.current?.click()}
                  className="flex-1 min-h-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                >
                  Capture Photo File
                </button>
              </div>
            </div>
          )}

          {mode === 'crop' && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="relative w-52 h-52 rounded-full overflow-hidden bg-slate-950 border-4 border-teal-500 shadow-xl">
                  {draftImage && (
                    <img
                      src={draftImage}
                      alt="Crop DP preview"
                      style={{
                        transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom}) rotate(${rotation}deg)`,
                      }}
                      className="w-full h-full object-cover transition-transform duration-75"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-3 bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
                <div className="flex items-center gap-3">
                  <ZoomIn className="w-4 h-4 text-teal-600 shrink-0" />
                  <span className="text-[11px] font-semibold text-slate-700 w-14">Zoom</span>
                  <input
                    type="range"
                    min={1}
                    max={2.6}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 accent-teal-600"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-700 w-[72px]">Left / Right</span>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={offsetX}
                    onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                    className="flex-1 accent-teal-600"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-700 w-[72px]">Up / Down</span>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={offsetY}
                    onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                    className="flex-1 accent-teal-600"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="min-h-[46px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Rotate</span>
                </button>
                <button
                  type="button"
                  disabled={savingDp}
                  onClick={handleSaveDirectNoCrop}
                  className="min-h-[46px] px-3 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold disabled:opacity-50"
                >
                  Original
                </button>
                <button
                  type="button"
                  disabled={savingDp}
                  onClick={handleApplyCrop}
                  className="flex-1 min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingDp ? 'Uploading...' : 'Save Cropped DP'}</span>
                </button>
              </div>
            </div>
          )}

          {mode === 'frames' && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-slate-950 px-5 pt-8 pb-6 flex flex-col items-center gap-4 border border-amber-400/30 overflow-visible">
                <div className="w-[146px] h-[146px] flex items-center justify-center overflow-visible">
                  <LuxuryAvatarWithFrame
                    avatarUrl={user.avatarUrl}
                    fallbackName={user.nickname}
                    frameId={previewFrameId}
                    size="xl"
                    isOwner={isVerifiedOwner}
                    darkBackdrop
                    showVehicleBelow={false}
                  />
                </div>
                <div className="text-xs font-bold text-amber-300">
                  {previewFrameId ? 'Tight-Fit 3D Frame Preview' : 'Simple Round DP (No Frame)'}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewFrameId(null);
                    applyQuickDpFrame(null);
                  }}
                  className={`p-2.5 rounded-2xl border text-center space-y-1.5 ${
                    !user.equippedFrame
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-slate-200 bg-white hover:border-teal-300'
                  }`}
                >
                  <div className="text-[11px] font-bold text-slate-900">Simple Round</div>
                  <div className="text-[10px] text-slate-500">No Frame</div>
                </button>

                {availableQuickFrames.map((fr) => {
                  const isStarterFree = STARTER_FREE_DP_FRAME_IDS.includes(fr.id);
                  const isOwned = user.ownedItemIds.includes(fr.id);
                  const isEquipped = user.equippedFrame === fr.id;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => {
                        setPreviewFrameId(fr.id);
                        if (isStarterFree || isOwned) {
                          if (isOwned && !isStarterFree) {
                            equipItem(fr.id, 'frame');
                          } else {
                            applyQuickDpFrame(fr.id);
                          }
                        } else {
                          showToast('Previewing frame! Buy full version in Frame Shop.');
                        }
                      }}
                      className={`p-2 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all ${
                        isEquipped
                          ? 'border-amber-500 bg-amber-50 shadow-sm'
                          : previewFrameId === fr.id
                            ? 'border-teal-500 bg-teal-50/70'
                            : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      <div className="w-[74px] h-[74px] flex items-center justify-center overflow-visible">
                        <LuxuryAvatarWithFrame
                          avatarUrl={user.avatarUrl}
                          frameItem={fr}
                          size="sm"
                          darkBackdrop
                          showVehicleBelow={false}
                        />
                      </div>
                      <div className="text-[10px] font-bold text-slate-900 line-clamp-1">
                        {fr.name}
                      </div>
                      <div className="text-[9px] font-semibold text-amber-700">
                        {isEquipped
                          ? 'Equipped'
                          : isStarterFree || isOwned
                            ? 'Tap to Apply'
                            : `${fr.priceCoins.toLocaleString()} 🪙`}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  openSubPage('frame-shop');
                }}
                className="w-full min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Open Full 108+ Frame Shop</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

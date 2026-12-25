import React, { useRef, useState } from 'react';
import {
  Ban,
  Camera,
  ChevronRight,
  Copy,
  Loader2,
  Lock,
  Mic,
  Palette,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressImageFileToDataUrl, uploadImageDataUrl } from '../../utils/uploadImage';

export interface RoomSettingsState {
  roomName: string;
  announcement: string;
  whoCanChat: 'Anyone' | 'Followers' | 'Admins Only';
  whoCanMic: 'Anyone' | 'Invite Only';
  micCount: 8 | 12 | 15 | 20; // 8, 12, 15, or 20 participant seats
  password: string;
  superMic: boolean;
  themeId: string;
  admins: string[];
  blockedList: string[];
  kickHistory: string[];
}

interface RoomSettingsModalProps {
  open: boolean;
  hostName: string;
  hostId: string;
  roomAvatar?: string;
  onChangeRoomAvatar?: (url: string) => void;
  settings: RoomSettingsState;
  onUpdate: (next: RoomSettingsState) => void;
  onClose: () => void;
}

export const RoomSettingsModal: React.FC<RoomSettingsModalProps> = ({
  open,
  hostName,
  hostId,
  roomAvatar,
  onChangeRoomAvatar,
  settings,
  onUpdate,
  onClose,
}) => {
  const { showToast, allThemes } = useApp();
  const [subView, setSubView] = useState<'main' | 'profile' | 'admins' | 'blocked' | 'kick' | 'theme'>('main');
  const [editingField, setEditingField] = useState<'name' | 'announcement' | 'password' | null>(null);
  const [tempInput, setTempInput] = useState('');
  const [uploadingDp, setUploadingDp] = useState(false);
  const roomDpFileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleUploadRoomDp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onChangeRoomAvatar) return;
    setUploadingDp(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.85);
      const uploadedUrl = await uploadImageDataUrl(dataUrl);
      onChangeRoomAvatar(uploadedUrl);
      showToast('Room DP updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Room DP upload failed');
    } finally {
      setUploadingDp(false);
    }
  };

  const micLabel =
    settings.micCount === 8
      ? 'Standard 9 people'
      : settings.micCount === 12
        ? '13 people'
        : settings.micCount === 15
          ? '16 people'
          : '21 people';

  const activeTheme = allThemes.find((t) => t.id === settings.themeId) || allThemes[0];

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <header className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {subView !== 'main' && (
              <button
                onClick={() => setSubView('main')}
                className="text-xs font-bold text-teal-600 mr-1"
              >
                ← Back
              </button>
            )}
            <h2 className="font-display font-bold text-base">
              {subView === 'main'
                ? 'Room Settings'
                : subView === 'profile'
                  ? 'Room Profile'
                  : subView === 'theme'
                    ? 'Room Theme'
                    : subView === 'admins'
                      ? 'Admins'
                      : subView === 'blocked'
                        ? 'Blocked List'
                        : 'Kick History'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </header>

        <input
          ref={roomDpFileRef}
          type="file"
          accept="image/*"
          onChange={handleUploadRoomDp}
          className="hidden"
        />
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {subView === 'main' && (
            <>
              <div className="bg-slate-50 rounded-2xl border border-slate-200 divide-y divide-slate-200/70 overflow-hidden">
                <button
                  onClick={() => setSubView('profile')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Room Profile &amp; ID</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span className="font-mono font-bold text-teal-700">ID: {hostId}</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                {onChangeRoomAvatar && (
                  <button
                    type="button"
                    disabled={uploadingDp}
                    onClick={() => roomDpFileRef.current?.click()}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-white text-left"
                  >
                    <span className="text-sm font-semibold flex items-center gap-2">
                      <Camera className="w-4 h-4 text-teal-600" />
                      <span>Room DP / Cover</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-teal-700 font-semibold">
                      <span className="w-8 h-8 rounded-lg bg-slate-200 overflow-hidden flex items-center justify-center">
                        {uploadingDp ? (
                          <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                        ) : roomAvatar ? (
                          <img
                            src={roomAvatar}
                            alt={settings.roomName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Mic className="w-4 h-4 text-slate-500" />
                        )}
                      </span>
                      <span>{uploadingDp ? 'Uploading...' : 'Change'}</span>
                    </span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setTempInput(settings.roomName);
                    setEditingField('name');
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Room Name</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1 truncate max-w-[190px]">
                    {settings.roomName} <ChevronRight className="w-4 h-4 shrink-0" />
                  </span>
                </button>

                <button
                  onClick={() => {
                    setTempInput(settings.announcement);
                    setEditingField('announcement');
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Announcement</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1 truncate max-w-[190px]">
                    {settings.announcement} <ChevronRight className="w-4 h-4 shrink-0" />
                  </span>
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200 divide-y divide-slate-200/70 overflow-hidden">
                <button
                  onClick={() => {
                    const order: RoomSettingsState['whoCanChat'][] = ['Anyone', 'Followers', 'Admins Only'];
                    const next = order[(order.indexOf(settings.whoCanChat) + 1) % order.length];
                    onUpdate({ ...settings, whoCanChat: next });
                    showToast(`Who Can Send Room Chat: ${next}`);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Who Can Send Room Chat</span>
                  <span className="text-xs font-bold text-teal-700 flex items-center gap-1">
                    {settings.whoCanChat} <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>

                <button
                  onClick={() => {
                    const next = settings.whoCanMic === 'Anyone' ? 'Invite Only' : 'Anyone';
                    onUpdate({ ...settings, whoCanMic: next });
                    showToast(`Who Can Take The Mic: ${next}`);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Who Can Take The Mic</span>
                  <span className="text-xs font-bold text-teal-700 flex items-center gap-1">
                    {settings.whoCanMic} <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>

                <button
                  onClick={() => {
                    const order: (8 | 12 | 15 | 20)[] = [8, 12, 15, 20];
                    const next = order[(order.indexOf(settings.micCount) + 1) % order.length];
                    onUpdate({ ...settings, micCount: next });
                    showToast(`Number of Mic: ${next} seats`);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold">Number of Mic</span>
                  <span className="text-xs font-bold text-teal-700 flex items-center gap-1">
                    {micLabel} <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>

                <button
                  onClick={() => {
                    setTempInput(settings.password);
                    setEditingField('password');
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Lock className="w-4 h-4 text-teal-600" />
                    <span>Room Password</span>
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    {settings.password ? 'Set (Protected)' : 'Off'} <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                <div className="px-4 py-3.5 flex items-center justify-between">
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Mic className="w-4 h-4 text-teal-600" />
                    <span>Super Mic</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{settings.superMic ? 'On' : 'Off'}</span>
                    <button
                      onClick={() => onUpdate({ ...settings, superMic: !settings.superMic })}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                        settings.superMic ? 'bg-teal-600' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white transition-transform ${
                          settings.superMic ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubView('theme')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Palette className="w-4 h-4 text-amber-500" />
                    <span>Theme (12 Premium Themes)</span>
                  </span>
                  <span className="text-xs text-amber-600 font-bold flex items-center gap-1">
                    {activeTheme.name} <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200 divide-y divide-slate-200/70 overflow-hidden">
                <button
                  onClick={() => setSubView('admins')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Shield className="w-4 h-4 text-teal-600" />
                    <span>Admins</span>
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums flex items-center gap-1">
                    {settings.admins.length} <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                <button
                  onClick={() => setSubView('blocked')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-500" />
                    <span>Blocked List</span>
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums flex items-center gap-1">
                    {settings.blockedList.length} <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                <button
                  onClick={() => setSubView('kick')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white text-left"
                >
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500" />
                    <span>Kick History</span>
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums flex items-center gap-1">
                    {settings.kickHistory.length} <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              </div>
            </>
          )}

          {subView === 'profile' && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-center">
              <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 overflow-hidden flex items-center justify-center shadow-md border-2 border-white">
                {uploadingDp ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : roomAvatar ? (
                  <img
                    src={roomAvatar}
                    alt={settings.roomName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Mic className="w-8 h-8 text-white" />
                )}
              </div>
              <div className="font-display font-bold text-base">{settings.roomName}</div>
              <div className="text-xs text-slate-600">Host: {hostName}</div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(hostId);
                  showToast(`Copied Room ID: ${hostId}`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-xs font-mono font-bold text-teal-700"
              >
                <span>Room ID: {hostId}</span>
                <Copy className="w-3 h-3" />
              </button>
              <div className="text-xs text-slate-600">{settings.announcement}</div>
              {onChangeRoomAvatar && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={uploadingDp}
                    onClick={() => roomDpFileRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{roomAvatar ? 'Change Room DP' : 'Upload Room DP'}</span>
                  </button>
                  {roomAvatar && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeRoomAvatar('');
                        showToast('Room DP removed');
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {subView === 'theme' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-500 font-medium">
                Choose any of the {allThemes.length} Premium Themes for your room:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
                {allThemes.map((t, index) => {
                  const isSelected =
                    settings.themeId === t.id ||
                    (settings.themeId === 'aurora' && t.id === 'northern-lights') ||
                    (settings.themeId === 'golden' && t.id === 'royal-gold-palace');
                  return (
                    <button
                      key={`${t.id}-${index}`}
                      type="button"
                      onClick={() => {
                        onUpdate({ ...settings, themeId: t.id });
                        showToast(`✨ Room theme set to ${t.name}`);
                      }}
                      className={`rounded-2xl p-3.5 text-left text-white bg-gradient-to-br ${t.gradient} border-2 transition-all relative overflow-hidden ${
                        isSelected
                          ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.6)] scale-[1.01]'
                          : 'border-white/15 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs">{t.name}</span>
                        <span className="text-[9px] px-2 py-0.5 rounded-md bg-black/40 border border-white/20 text-amber-300 font-extrabold uppercase">
                          {t.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 line-clamp-1">{t.description}</div>
                      <div className="text-[10px] font-bold text-amber-300 mt-2 flex items-center justify-between">
                        <span>{isSelected ? '✓ Selected' : 'Tap to apply'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(subView === 'admins' || subView === 'blocked' || subView === 'kick') && (
            <div className="py-10 text-center text-xs text-slate-500">
              Empty (0 records)
            </div>
          )}
        </div>
      </div>

      {/* Inline Field Editor */}
      {editingField && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingField(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3"
          >
            <div className="font-display font-bold text-sm capitalize">
              Edit {editingField === 'name' ? 'Room Name' : editingField}
            </div>
            <input
              type="text"
              value={tempInput}
              onChange={(e) => setTempInput(e.target.value)}
              placeholder={editingField === 'password' ? 'Leave blank to turn off' : 'Enter text'}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setEditingField(null)}
                className="h-10 rounded-xl bg-slate-100 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (editingField === 'name' && tempInput.trim()) {
                    onUpdate({ ...settings, roomName: tempInput.trim() });
                  } else if (editingField === 'announcement') {
                    onUpdate({ ...settings, announcement: tempInput.trim() || 'Welcome to my room lets chat together' });
                  } else if (editingField === 'password') {
                    onUpdate({ ...settings, password: tempInput.trim() });
                  }
                  setEditingField(null);
                  showToast('Room setting saved');
                }}
                className="h-10 rounded-xl bg-teal-600 text-white text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  AudioLines,
  Coins,
  Copy,
  Crown,
  Gamepad2,
  Gem,
  Gift,
  Heart,
  LayoutGrid,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Music,
  Play,
  Rocket,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  Smile,
  Sparkles,
  Swords,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  UserX,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Flag,
} from 'lucide-react';
import { HOST_REWARD_SECONDS, useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import {
  ConnectionState,
  LocalAudioTrack,
  LogLevel,
  Room,
  RoomEvent,
  Track,
  setLogLevel,
} from 'livekit-client';
import { RoomGift } from '../data/roomGiftsData';
import { LuxuryAvatarWithFrame } from './LuxuryAvatarFrame';
import { GenderTag, getGoldenNameClass, MehfilLevelBadge, RoleBadges } from './OfficialBadges';
import { FullscreenGiftOverlay } from './room/FullscreenGiftOverlay';
import { GiftPanelModal, GiftPanelTab } from './room/GiftPanelModal';
import { GrandEntryOverlay } from './room/GrandEntryOverlay';
import { LivePKArena, PKMatchState, PK_PUNISHMENTS } from './room/LivePKArena';
import { RocketBoardModal } from './room/RocketBoardModal';
import { RocketOverlay } from './room/RocketOverlay';
import { RoomSettingsModal, RoomSettingsState } from './room/RoomSettingsModal';
import { EmojiPanelModal, RoomToolboxModal } from './room/RoomToolboxAndPanels';
import { VoiceEffectsModal } from './room/VoiceEffectsModal';
import { MyThemesModal } from './room/MyThemesModal';
import { MiniGameId, PlayableGamesSuite } from './games/PlayableGamesSuite';
import { TripleSevenSlotGame } from './games/TripleSevenSlotGame';
import { ReportModal } from './ReportModal';
import {
  LiveKitVoiceEffectsProcessor,
  playRoomSfx,
  ROOM_MUSIC_TRACKS,
  ROOM_SFX_ITEMS,
  RoomMusicTrackId,
  RoomSfxId,
  startRoomAmbientMusic,
  startStandaloneVoiceMonitor,
  stopRoomAmbientMusic,
  stopStandaloneVoiceMonitor,
  updateRoomAmbientMusicVolume,
  updateStandaloneVoiceMonitor,
  VOICE_EFFECT_PRESETS,
  VoiceEffectPresetId,
} from '../utils/voiceEffectsEngine';

interface SeatEmojiState {
  emoji: string;
  ts: number;
}

interface FloatingHeart {
  id: string;
  color: string;
  xOffset: number;
}

interface RoomChatMessage {
  id: string;
  sender: string;
  senderId?: string;
  senderAvatar?: string;
  senderGender?: 'Male' | 'Female' | '';
  level: number;
  text: string;
  isSystem?: boolean;
  tag?: string;
  isOwner?: boolean;
  isOfficial?: boolean;
  senderSvipLevel?: number;
}

interface SeatState {
  index: number;
  occupiedByUid?: string;
  occupiedBy?: string;
  avatar?: string;
  gender?: 'Male' | 'Female' | '';
  isMuted?: boolean;
  isSpeaking?: boolean;
  locked?: boolean;
  charmCoins?: number;
}

export const LiveRoomModal: React.FC = () => {
  const {
    activeRoom,
    leaveRoom,
    user,
    firebaseUser,
    openSubPage,
    setActiveTab,
    showToast,
    toggleFollowRoom,
    openUserProfile,
    roomGiftRequest,
    clearRoomGiftRequest,
    registerRoomSeatActions,
    sendGiftTransaction,
    recordRoomGift,
    persistRoomState,
    persistRoomMessage,
    subscribeRoomMessages,
    subscribeRoomSeatSlots,
    syncRoomSeatSlot,
    sendRoomWsEvent,
    subscribeRoomWs,
    topGifter,
    activeRocketBroadcast,
    clearRocketBroadcast,
    getAuthToken,
    hostTimerEnabled,
    allThemes,
    managedUsers,
    updateRoomDetails,
  } = useApp();
  const isVerifiedSelfOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );

  const [seats, setSeats] = useState<SeatState[]>([]);
  const [hostSeatOccupied, setHostSeatOccupied] = useState(false);
  const [chatList, setChatList] = useState<RoomChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [myMuted, setMyMuted] = useState(false);
  const [roomMuted, setRoomMuted] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicTrack, setMusicTrack] = useState<RoomMusicTrackId>('aurora');
  const [musicVolume, setMusicVolume] = useState<number>(0.25);

  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [giftInitialTab, setGiftInitialTab] = useState<GiftPanelTab>('gifts');
  const [showToolbox, setShowToolbox] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showVoiceEffects, setShowVoiceEffects] = useState(false);
  const [showMyThemesModal, setShowMyThemesModal] = useState(false);
  const [voicePreset, setVoicePreset] = useState<VoiceEffectPresetId>('original');
  const [voiceIntensity, setVoiceIntensity] = useState<number>(0.75);
  const [micMonitorOn, setMicMonitorOn] = useState<boolean>(false);
  const [showRocketBoard, setShowRocketBoard] = useState(false);
  const [showGrandEntry, setShowGrandEntry] = useState(false);
  const [activeGameName, setActiveGameName] = useState<string | null>(null);
  const [giftRecipientName, setGiftRecipientName] = useState<string>('');
  const [roomBeans, setRoomBeans] = useState<number>(0);
  const [hostCharmCoins, setHostCharmCoins] = useState<number>(0);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [entryRibbon, setEntryRibbon] = useState<{
    name: string;
    level: number;
    key: number;
  } | null>(null);
  const entryRibbonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const [pkState, setPkState] = useState<PKMatchState>({
    active: false,
    challengerName: 'Royal PK Challenger',
    challengerLevel: 48,
    hostScore: 0,
    challengerScore: 0,
    secondsLeft: 180,
    winner: null,
  });

  const [seatEmojiMap, setSeatEmojiMap] = useState<Record<string, SeatEmojiState>>({});
  const seatEmojiTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [comboCount, setComboCount] = useState(0);

  useEffect(() => {
    if (!roomGiftRequest || !activeRoom) return;
    setGiftRecipientName(roomGiftRequest.recipientName);
    setShowGiftPanel(true);
    clearRoomGiftRequest();
  }, [roomGiftRequest?.requestedAt, activeRoom?.roomId]);

  useEffect(() => {
    if (!activeRoom) {
      registerRoomSeatActions(null);
      return;
    }
    registerRoomSeatActions({
      leaveSeat: (target) => {
        if (target === 'host') {
          setHostSeatOccupied(false);
          void syncRoomSeatSlot(activeRoom.roomId, 'host', null);
          sendRoomWsEvent({
            type: 'room:seat',
            roomId: activeRoom.roomId,
            seats,
            hostSeatOccupied: false,
          });
          showToast('Left Host Seat');
        } else if (typeof target === 'number') {
          handleSeatTap(target);
        }
      },
      removeSeat: (target, targetName) => {
        if (target === 'host') {
          setHostSeatOccupied(false);
          void syncRoomSeatSlot(activeRoom.roomId, 'host', null);
          sendRoomWsEvent({
            type: 'room:seat',
            roomId: activeRoom.roomId,
            seats,
            hostSeatOccupied: false,
          });
          showToast(`Removed ${targetName} from Host Seat`);
        } else if (typeof target === 'number') {
          void syncRoomSeatSlot(activeRoom.roomId, String(target), null);
          setSeats((prev) => {
            const nextSeats = prev.map((seat) =>
              seat.index === target
                ? { index: seat.index, ...(seat.locked ? { locked: true } : {}) }
                : seat
            );
            sendRoomWsEvent({
              type: 'room:seat',
              roomId: activeRoom.roomId,
              seats: nextSeats,
              hostSeatOccupied,
            });
            void persistRoomState(activeRoom.roomId, { seats: nextSeats });
            return nextSeats;
          });
          showToast(`Removed ${targetName} from Mic ${target}`);
        }
      },
    });
    return () => registerRoomSeatActions(null);
  });
  const [comboVisible, setComboVisible] = useState(false);
  const comboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lastSentGift, setLastSentGift] = useState<{
    gift: RoomGift;
    qty: number;
    recipient: string;
    isRain?: boolean;
    isBlast?: boolean;
  } | null>(null);
  const lastGiftTimeRef = useRef<number>(0);
  const [activeGiftOverlay, setActiveGiftOverlay] = useState<{
    item: RoomGift;
    sender: string;
    senderAvatar?: string;
    recipient: string;
    quantity: number;
    isPreview?: boolean;
    comboCount?: number;
    isRain?: boolean;
    isBlast?: boolean;
  } | null>(null);

  const [roomSettings, setRoomSettings] = useState<RoomSettingsState>({
    roomName: 'My Live Room',
    announcement: 'Welcome to my room lets chat together',
    whoCanChat: 'Anyone',
    whoCanMic: 'Anyone',
    micCount: 8,
    password: '',
    superMic: false,
    themeId: 'aurora',
    admins: [],
    blockedList: [],
    kickHistory: [],
  });

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lkRoomRef = useRef<Room | null>(null);
  const audioElsRef = useRef<HTMLMediaElement[]>([]);
  const roomMutedRef = useRef(roomMuted);
  const initializedRoomIdRef = useRef<string | null>(null);
  const syncedSeatSlotIdsRef = useRef<Set<string>>(new Set());
  const fullScreenGiftAnimRef = useRef<boolean>(user.fullScreenGiftAnimation !== false);
  const voiceProcessorRef = useRef<LiveKitVoiceEffectsProcessor | null>(null);
  const voicePresetRef = useRef<VoiceEffectPresetId>(voicePreset);
  const voiceIntensityRef = useRef<number>(voiceIntensity);
  const [lkStatus, setLkStatus] = useState<'idle' | 'connecting' | 'connected' | 'local' | 'error'>('idle');
  const [lkError, setLkError] = useState<string | null>(null);
  const [liveViewers, setLiveViewers] = useState<number>(activeRoom?.viewers || 0);

  useEffect(() => {
    voicePresetRef.current = voicePreset;
  }, [voicePreset]);

  useEffect(() => {
    voiceIntensityRef.current = voiceIntensity;
  }, [voiceIntensity]);

  useEffect(() => {
    fullScreenGiftAnimRef.current = user.fullScreenGiftAnimation !== false;
  }, [user.fullScreenGiftAnimation]);

  useEffect(() => {
    setLiveViewers(activeRoom?.viewers || 0);
  }, [activeRoom?.roomId, activeRoom?.viewers]);

  useEffect(() => {
    roomMutedRef.current = roomMuted;
  }, [roomMuted]);

  const attachVoiceProcessorToMic = useCallback(async (roomInstance?: Room | null) => {
    const lk = roomInstance ?? lkRoomRef.current;
    if (!lk || lk.state !== ConnectionState.Connected) return;
    const pub = lk.localParticipant.getTrackPublication(Track.Source.Microphone);
    const track = pub?.track;
    if (!track || !(track instanceof LocalAudioTrack)) return;
    if (!voiceProcessorRef.current) {
      voiceProcessorRef.current = new LiveKitVoiceEffectsProcessor(
        voicePresetRef.current,
        voiceIntensityRef.current
      );
    } else {
      voiceProcessorRef.current.setPreset(voicePresetRef.current, voiceIntensityRef.current);
    }
    try {
      await track.setProcessor(voiceProcessorRef.current);
    } catch {
      // Ignore if track already has processor or browser blocks Web Audio
    }
  }, []);

  // Subscribe to cloud-persisted room chat messages
  useEffect(() => {
    if (!activeRoom) return;
    const unsubCloud = subscribeRoomMessages(activeRoom.roomId, (cloudMsgs) => {
      if (!cloudMsgs.length) return;
      setChatList((prev) => {
        const merged = [...prev];
        for (const cm of cloudMsgs) {
          if (!merged.some((m) => m.id === cm.id || (!m.isSystem && m.sender === cm.sender && m.text === cm.text))) {
            merged.push(cm);
          }
        }
        return merged;
      });
    });
    return unsubCloud;
  }, [activeRoom?.roomId]);

  // Subscribe to cloud-persisted per-slot room seats (authoritative source of truth)
  useEffect(() => {
    if (!activeRoom) return;
    const unsubSlots = subscribeRoomSeatSlots(activeRoom.roomId, (slots) => {
      const prevSeen = syncedSeatSlotIdsRef.current;
      if (slots.length === 0 && prevSeen.size === 0) return;

      const byId = new Map(slots.map((s) => [s.slotId, s]));
      const hostSlot = byId.get('host');
      if (hostSlot) {
        setHostSeatOccupied(Boolean(hostSlot.occupiedBy || hostSlot.occupiedByUid));
      } else if (prevSeen.has('host')) {
        setHostSeatOccupied(false);
      }

      setSeats((prev) =>
        prev.map((seat) => {
          const slotKey = String(seat.index);
          const slot = byId.get(slotKey);
          if (slot) {
            if (!slot.occupiedBy && !slot.occupiedByUid) {
              return { index: seat.index, locked: slot.locked };
            }
            return {
              index: seat.index,
              occupiedByUid: slot.occupiedByUid || undefined,
              occupiedBy: slot.occupiedBy || undefined,
              avatar: slot.avatar,
              gender: slot.gender,
              isMuted: slot.isMuted,
              isSpeaking: slot.isSpeaking,
              locked: slot.locked,
            };
          }
          if (prevSeen.has(slotKey)) {
            return { index: seat.index, locked: false };
          }
          return seat;
        })
      );

      syncedSeatSlotIdsRef.current = new Set(slots.map((s) => s.slotId));
    });
    return unsubSlots;
  }, [activeRoom?.roomId]);

  // Join WebSocket room channel so all members in the same room receive gifts, chat, seats, and PK live
  useEffect(() => {
    if (!activeRoom) return;
    sendRoomWsEvent({
      type: 'room:join',
      roomId: activeRoom.roomId,
      entry: {
        name: user.nickname?.trim() || 'Guest User',
        level: user.level || 1,
      },
    });
    return () => {
      sendRoomWsEvent({ type: 'room:leave', roomId: activeRoom.roomId });
    };
  }, [activeRoom?.roomId]);

  // Subscribe to WebSocket real-time room broadcasts (chat, seats, PK, gifts, hearts, viewers)
  useEffect(() => {
    if (!activeRoom) return;
    const unsub = subscribeRoomWs((ev) => {
      if (ev.type === 'room:viewers') {
        const viewerNum =
          typeof ev.viewers === 'number'
            ? ev.viewers
            : typeof ev.count === 'number'
              ? ev.count
              : null;
        if (viewerNum !== null) setLiveViewers(viewerNum);
      } else if (ev.type === 'room:chat' && ev.msg) {
        const msg = ev.msg as RoomChatMessage;
        if (msg?.text) {
          setChatList((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      } else if (ev.type === 'room:seat' && Array.isArray(ev.seats)) {
        const senderUid = typeof ev.senderUid === 'string' ? ev.senderUid : '';
        const isTrustedHostOrSelf =
          !activeRoom.hostUid ||
          (senderUid && (senderUid === activeRoom.hostUid || senderUid === firebaseUser?.uid));
        const incomingSeats = ev.seats as SeatState[];
        if (isTrustedHostOrSelf) {
          setSeats(incomingSeats);
          if (typeof ev.hostSeatOccupied === 'boolean') {
            setHostSeatOccupied(ev.hostSeatOccupied);
          }
        } else if (senderUid) {
          // Non-host WS peers can only sync seats belonging to their own UID or vacant unlocked seats
          setSeats((prev) =>
            prev.map((curr) => {
              const next = incomingSeats.find((s) => s.index === curr.index);
              if (!next || curr.locked || next.locked) return curr;
              if (curr.occupiedByUid && curr.occupiedByUid !== senderUid) return curr;
              if (next.occupiedByUid && next.occupiedByUid !== senderUid) return curr;
              return { ...next, locked: curr.locked };
            })
          );
        }
      } else if (ev.type === 'room:pk' && ev.pk) {
        setPkState(ev.pk as PKMatchState);
      } else if (ev.type === 'room:gift' && ev.gift) {
        const giftOverlay = ev.gift as any;
        if (fullScreenGiftAnimRef.current) {
          setActiveGiftOverlay(giftOverlay);
        }
        const giftValue = (giftOverlay?.item?.price || 0) * (giftOverlay?.quantity || 1);
        if (giftValue > 0 && !giftOverlay?.isPreview) {
          setRoomBeans((b) => b + giftValue);
          setHostCharmCoins((c) => c + giftValue);
        }
        if (ev.chatMsg) {
          const cm = ev.chatMsg as RoomChatMessage;
          setChatList((prev) => (prev.some((m) => m.id === cm.id) ? prev : [...prev, cm]));
        }
      } else if (ev.type === 'room:heart') {
        const colors = ['#f43f5e', '#ec4899', '#fbbf24', '#38bdf8', '#a855f7'];
        const id = `ws-h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setFloatingHearts((prev) => [
          ...prev.slice(-14),
          {
            id,
            color: colors[Math.floor(Math.random() * colors.length)],
            xOffset: Math.round((Math.random() - 0.5) * 34),
          },
        ]);
        setTimeout(() => {
          setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
        }, 1600);
      } else if (ev.type === 'room:sfx' && typeof ev.sfxId === 'string') {
        if (!roomMutedRef.current) {
          playRoomSfx(ev.sfxId as RoomSfxId);
        }
        const sfxInfo = ROOM_SFX_ITEMS.find((s) => s.id === ev.sfxId);
        if (sfxInfo) {
          showToast(`${sfxInfo.emoji} ${String(ev.sender || 'Host')} played ${sfxInfo.label}`);
        }
      }
    });
    return unsub;
  }, [activeRoom?.roomId]);

  useEffect(() => {
    if (!activeRoom) return;
    setLogLevel(LogLevel.silent);

    let lkRoom: Room | null = null;
    let cancelled = false;

    const cleanupAudio = () => {
      audioElsRef.current.forEach((el) => {
        el.pause();
        el.remove();
      });
      audioElsRef.current = [];
    };

    const connectLiveKit = async () => {
      setLkStatus('connecting');
      setLkError(null);
      try {
        const authToken = await getAuthToken();
        const headers: Record<string, string> = {};
        if (authToken) {
          headers['Authorization'] = `Bearer ${authToken}`;
        }
        const res = await fetch(
          `/api/livekit-token?room=${encodeURIComponent(activeRoom.roomId || 'room-1')}&identity=${encodeURIComponent(user.userId || `guest-${Date.now()}`)}&name=${encodeURIComponent(user.nickname || 'Mehfil User')}`,
          { headers }
        );
        const data = await res.json();
        if (res.status === 503 || data?.notConfigured) {
          if (!cancelled) {
            setLkStatus('local');
            setLkError(null);
          }
          return;
        }
        if (!res.ok || !data.token || !data.url) {
          throw new Error(data.error || 'Token generation failed');
        }
        if (cancelled) return;

        lkRoom = new Room({ adaptiveStream: false });
        lkRoomRef.current = lkRoom;

        lkRoom.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === 'audio') {
            const el = track.attach();
            el.muted = roomMutedRef.current;
            document.body.appendChild(el);
            audioElsRef.current.push(el);
          }
        });

        lkRoom.on(RoomEvent.TrackUnsubscribed, (track) => {
          track.detach().forEach((el) => {
            el.remove();
            audioElsRef.current = audioElsRef.current.filter((item) => item !== el);
          });
        });

        lkRoom.on(RoomEvent.DataReceived, (payload) => {
          try {
            const parsed = JSON.parse(new TextDecoder().decode(payload));
            if (parsed?.type === 'gift' && parsed.gift) {
              if (fullScreenGiftAnimRef.current) {
                setActiveGiftOverlay(parsed.gift);
              }
              const giftValue = (parsed.gift.item?.price || 0) * (parsed.gift.quantity || 1);
              if (giftValue > 0 && !parsed.gift.isPreview) {
                setRoomBeans((b) => b + giftValue);
                setHostCharmCoins((c) => c + giftValue);
              }
              if (parsed.chatMsg) {
                setChatList((prev) =>
                  prev.some((m) => m.id === parsed.chatMsg.id) ? prev : [...prev, parsed.chatMsg]
                );
              }
              return;
            }
            if (parsed?.type === 'pk' && parsed.pk) {
              setPkState(parsed.pk);
              return;
            }
            if (parsed?.type === 'heart') {
              const colors = ['#f43f5e', '#ec4899', '#fbbf24', '#38bdf8', '#a855f7'];
              const id = `rh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
              setFloatingHearts((prev) => [
                ...prev.slice(-14),
                {
                  id,
                  color: colors[Math.floor(Math.random() * colors.length)],
                  xOffset: Math.round((Math.random() - 0.5) * 34),
                },
              ]);
              setTimeout(() => {
                setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
              }, 1600);
              return;
            }
            if (parsed?.type === 'sfx' && typeof parsed.sfxId === 'string') {
              if (!roomMutedRef.current) {
                playRoomSfx(parsed.sfxId as RoomSfxId);
              }
              return;
            }
            if (parsed?.type === 'entry' && parsed.name) {
              setEntryRibbon({ name: parsed.name, level: parsed.level || 0, key: Date.now() });
              if (entryRibbonTimerRef.current) clearTimeout(entryRibbonTimerRef.current);
              entryRibbonTimerRef.current = setTimeout(() => setEntryRibbon(null), 4500);
              return;
            }
            const msg = parsed as RoomChatMessage;
            if (msg && msg.text) {
              setChatList((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
            }
          } catch {
            // ignore non-chat packets
          }
        });

        lkRoom.on(RoomEvent.Disconnected, () => {
          if (!cancelled) setLkStatus('idle');
        });

        await lkRoom.connect(data.url, data.token);
        if (cancelled) {
          if (lkRoom.state !== ConnectionState.Disconnected) {
            await lkRoom.disconnect();
          }
          return;
        }

        setLkStatus('connected');
        try {
          const entryPacket = new TextEncoder().encode(
            JSON.stringify({
              type: 'entry',
              name: user.nickname?.trim() || 'Guest User',
              level: user.level || 0,
            })
          );
          await lkRoom.localParticipant.publishData(entryPacket, { reliable: true });
        } catch {
          // ignore entry broadcast failure
        }

        // Enable mic safely without breaking room connection if browser blocks mic permission
        let micPermDenied = false;
        try {
          if (navigator.permissions?.query) {
            const perm = await navigator.permissions.query({
              name: 'microphone' as PermissionName,
            });
            if (perm.state === 'denied') micPermDenied = true;
          }
        } catch {
          // Permissions API unavailable; try enabling directly
        }

        if (micPermDenied || !navigator.mediaDevices?.getUserMedia) {
          setMyMuted(true);
          showToast('🟢 LiveKit Audio Connected (Tap Mic to allow microphone)');
          return;
        }

        try {
          await lkRoom.localParticipant.setMicrophoneEnabled(true);
          if (!cancelled) {
            setMyMuted(false);
            await attachVoiceProcessorToMic(lkRoom);
            showToast('🟢 LiveKit Audio Room Connected (Mic On)');
          }
        } catch {
          if (!cancelled) {
            setMyMuted(true);
            showToast('🟢 LiveKit Audio Connected (Tap Mic to unmute)');
          }
        }
      } catch (e: any) {
        if (cancelled) return;
        setLkStatus('error');
        setLkError(e?.message || 'LiveKit connection failed');
        showToast(e?.message || 'LiveKit audio connection failed');
      }
    };

    const startTimer = setTimeout(() => {
      if (!cancelled) connectLiveKit();
    }, 60);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      cleanupAudio();
      if (lkRoom && lkRoom.state !== ConnectionState.Disconnected) {
        lkRoom.disconnect();
      }
      lkRoomRef.current = null;
    };
  }, [activeRoom?.id, activeRoom?.roomId, user.userId]);

  useEffect(() => {
    if (!activeRoom) {
      initializedRoomIdRef.current = null;
      syncedSeatSlotIdsRef.current = new Set();
      stopRoomAmbientMusic();
      stopStandaloneVoiceMonitor();
      setMusicPlaying(false);
      setMicMonitorOn(false);
      setHostSeatOccupied(false);
      return;
    }
    if (initializedRoomIdRef.current === activeRoom.roomId) {
      return;
    }
    initializedRoomIdRef.current = activeRoom.roomId;
    syncedSeatSlotIdsRef.current = new Set();
    setHostSeatOccupied(false);
    const visitorName = user.isMysteryUser ? 'Mystery User 🕵️' : (user.nickname.trim() || 'Guest User');
    const baseSeats: SeatState[] =
      Array.isArray(activeRoom.seats) && activeRoom.seats.length > 0
        ? activeRoom.seats.map((s, idx) => ({ ...s, index: s.index || idx + 1 }))
        : Array.from({ length: 8 }, (_, idx) => ({
            index: idx + 1,
            locked: false,
          }));
    setSeats(baseSeats);
    setRoomSettings({
      roomName: activeRoom.title || 'My Live Room',
      announcement: 'Welcome to my room lets chat together',
      whoCanChat: 'Anyone',
      whoCanMic: 'Anyone',
      micCount: 8,
      password: '',
      superMic: false,
      themeId: 'aurora',
      admins: [],
      blockedList: [],
      kickHistory: [],
    });
    setChatList([
      {
        id: 'sys-welcome',
        sender: 'System',
        level: 0,
        text: 'Welcome to Mehfil Life',
        isSystem: true,
        tag: 'Welcome',
      },
      {
        id: 'sys-enter',
        sender: 'System',
        level: 0,
        text: `${visitorName} entered the room`,
        isSystem: true,
      },
      {
        id: 'sys-ann',
        sender: 'Announcement',
        level: 0,
        text: 'Welcome to my room lets chat together',
        isSystem: true,
        tag: 'Announcement',
      },
      {
        id: 'sys-mic',
        sender: 'Host',
        level: activeRoom.hostLevel,
        text: 'Come on mic and chat together',
        isSystem: true,
      },
    ]);
    setMyMuted(false);
    setRoomMuted(false);
    setMusicPlaying(false);
    setShowEmojiPanel(false);
    setShowGiftPanel(false);
    setShowToolbox(false);
    setShowSettings(false);
    setShowActivityModal(false);
    setShowMusicModal(false);
    setShowRocketBoard(false);
    setShowGrandEntry(!user.isMysteryUser);
    setActiveGameName(null);
    setGiftRecipientName(activeRoom.hostName || 'Host');
    setRoomBeans(0);
    setHostCharmCoins(0);
    setLastSentGift(null);
    setComboVisible(false);
    setFloatingHearts([]);
    if (!user.isMysteryUser) {
      setEntryRibbon({ name: visitorName, level: user.level, key: Date.now() });
      if (entryRibbonTimerRef.current) clearTimeout(entryRibbonTimerRef.current);
      entryRibbonTimerRef.current = setTimeout(() => setEntryRibbon(null), 4500);
    } else {
      setEntryRibbon(null);
    }
    setPkState({
      active: Boolean(activeRoom.isPK),
      challengerName: activeRoom.pkOpponent || 'Open PK Challenger',
      challengerLevel: Math.max(12, Math.min(200, activeRoom.hostLevel + 4)),
      hostScore: 0,
      challengerScore: 0,
      secondsLeft: 180,
      winner: null,
    });
    setActiveGiftOverlay(null);
    setComboCount(0);
    setSeatEmojiMap({});
    Object.values(seatEmojiTimersRef.current).forEach((t) => clearTimeout(t));
    seatEmojiTimersRef.current = {};
  }, [activeRoom?.roomId]);

  useEffect(() => {
    return () => {
      Object.values(seatEmojiTimersRef.current).forEach((t) => clearTimeout(t));
      seatEmojiTimersRef.current = {};
      if (entryRibbonTimerRef.current) clearTimeout(entryRibbonTimerRef.current);
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      stopRoomAmbientMusic();
      stopStandaloneVoiceMonitor();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatList]);

  useEffect(() => {
    setSeats((prev) => {
      if (prev.length === roomSettings.micCount) return prev;
      return Array.from({ length: roomSettings.micCount }, (_, idx) => {
        const existing = prev.find((s) => s.index === idx + 1);
        return existing || { index: idx + 1, locked: false };
      });
    });
  }, [roomSettings.micCount]);

  const handlePkTick = useCallback(() => {
    setPkState((prev) => {
      if (!prev.active || prev.secondsLeft <= 0) return prev;
      const nextSeconds = prev.secondsLeft - 1;
      if (nextSeconds <= 0) {
        const winner: PKMatchState['winner'] =
          prev.hostScore > prev.challengerScore
            ? 'host'
            : prev.challengerScore > prev.hostScore
              ? 'challenger'
              : 'tie';
        const randomPunishment =
          PK_PUNISHMENTS[Math.floor(Math.random() * PK_PUNISHMENTS.length)];
        return { ...prev, secondsLeft: 0, winner, punishment: randomPunishment };
      }
      return { ...prev, secondsLeft: nextSeconds };
    });
  }, []);

  if (!activeRoom) return null;

  const myName = user.isMysteryUser ? 'Mystery User 🕵️' : (user.nickname.trim() || 'Guest User');
  const myAvatar = user.isMysteryUser ? undefined : (user.avatarUrl || undefined);
  const hostDisplay = activeRoom.hostName || 'No Name';
  const isMyHostedRoom = Boolean(
    (activeRoom.hostUid && firebaseUser?.uid && activeRoom.hostUid === firebaseUser.uid) ||
      activeRoom.id === 'my-own-room' ||
      (!activeRoom.hostUid &&
        user.nickname.trim() &&
        hostDisplay === user.nickname.trim())
  );
  const canModerateRoom = Boolean(isMyHostedRoom || isVerifiedSelfOwner);
  const activeHostAvatar = isMyHostedRoom
    ? user.avatarUrl || activeRoom.hostAvatar
    : activeRoom.hostAvatar;
  const activeRoomCover = activeRoom.roomAvatar || activeHostAvatar;
  const activeHostGender = isMyHostedRoom ? user.gender : activeRoom.hostGender;
  const hostManagedProfile = managedUsers.find(
    (u) =>
      (activeRoom.hostUid && u.uid === activeRoom.hostUid) ||
      u.userId === activeRoom.roomId ||
      u.name === hostDisplay
  );
  const activeHostFrameId = isMyHostedRoom
    ? user.equippedFrame
    : hostManagedProfile?.equippedFrame || null;
  const myDisplaySvipLevel = user.isMysteryUser ? 0 : user.svipLevel;
  const activeHostSvipLevel = isMyHostedRoom
    ? myDisplaySvipLevel
    : hostManagedProfile?.svipLevel || 0;
  const activeTheme =
    allThemes.find(
      (t) =>
        t.id === roomSettings.themeId ||
        (roomSettings.themeId === 'aurora' && t.id === 'northern-lights') ||
        (roomSettings.themeId === 'golden' && t.id === 'royal-gold-palace')
    ) || allThemes[0];
  const isRoomFollowed = user.followedRoomIds.includes(activeRoom.id);

  const isHostOnLowerMic = seats.some(
    (s) =>
      Boolean(s.occupiedBy) &&
      (s.occupiedBy === hostDisplay || (isMyHostedRoom && s.occupiedBy === myName))
  );
  const isHostSeated = hostSeatOccupied && !isHostOnLowerMic;

  const openHostProfileCard = () => {
    openUserProfile({
      uid: isMyHostedRoom ? firebaseUser?.uid : activeRoom.hostUid || hostManagedProfile?.uid,
      userId: isMyHostedRoom
        ? user.userId || activeRoom.roomId
        : hostManagedProfile?.userId || (/^\d{4,12}$/.test(activeRoom.roomId) ? activeRoom.roomId : undefined),
      name: hostDisplay,
      avatarUrl: activeHostAvatar,
      frameId: activeHostFrameId,
      level: isMyHostedRoom ? user.level : hostManagedProfile?.level ?? activeRoom.hostLevel,
      gender: activeHostGender,
      vipLevel: isMyHostedRoom ? user.vipLevel : hostManagedProfile?.vipLevel,
      svipLevel: activeHostSvipLevel,
      isOwner: Boolean((isVerifiedSelfOwner && isMyHostedRoom) || hostManagedProfile?.isOwner || activeRoom.hostIsOwner),
      isOfficial: isMyHostedRoom ? user.isOfficial : hostManagedProfile?.isOfficial ?? activeRoom.hostIsOfficial,
      isOfficialHost: isMyHostedRoom ? user.isOfficialHost : hostManagedProfile?.isOfficialHost,
      isOfficialReseller: isMyHostedRoom ? user.isOfficialReseller : hostManagedProfile?.isOfficialReseller,
      roomContext: {
        roomId: activeRoom.roomId,
        seatLeaveType: isHostSeated && isMyHostedRoom ? 'host' : undefined,
        seatRemoveType: isHostSeated && !isMyHostedRoom && isVerifiedSelfOwner ? 'host' : undefined,
      },
    });
  };

  const handleHostSeatTap = () => {
    if (isHostSeated) {
      openHostProfileCard();
      return;
    }

    if (isMyHostedRoom || isVerifiedSelfOwner) {
      const lowerSeatsToLeave = seats.filter(
        (s) =>
          (s.occupiedByUid && firebaseUser?.uid && s.occupiedByUid === firebaseUser.uid) ||
          s.occupiedBy === myName ||
          (isMyHostedRoom && s.occupiedBy === hostDisplay)
      );
      const nextSeats = lowerSeatsToLeave.length
        ? seats.map((seat) =>
            lowerSeatsToLeave.some((l) => l.index === seat.index)
              ? { index: seat.index, ...(seat.locked ? { locked: true } : {}) }
              : seat
          )
        : seats;
      lowerSeatsToLeave.forEach((s) => {
        void syncRoomSeatSlot(activeRoom.roomId, String(s.index), null);
      });
      if (lowerSeatsToLeave.length) {
        setSeats(nextSeats);
        if (canModerateRoom) {
          void persistRoomState(activeRoom.roomId, { seats: nextSeats });
        }
      }
      setHostSeatOccupied(true);
      void syncRoomSeatSlot(activeRoom.roomId, 'host', {
        occupiedByUid: firebaseUser?.uid || '',
        occupiedBy: myName,
        avatar: myAvatar,
        gender: user.isMysteryUser ? '' : user.gender,
        isMuted: myMuted,
        isSpeaking: !myMuted && !roomMuted,
        locked: false,
      });
      sendRoomWsEvent({
        type: 'room:seat',
        roomId: activeRoom.roomId,
        seats: nextSeats,
        hostSeatOccupied: true,
      });
      showToast('Seated on Host Seat');
    } else {
      showToast('Only the host can sit on the Host Seat');
    }
  };

  const handleSeatTap = (index: number) => {
    const target = seats.find((s) => s.index === index);
    if (!target) return;

    if (target.locked) {
      showToast(`Mic No${index} is locked`);
      return;
    }

    if (roomSettings.whoCanMic === 'Invite Only' && activeRoom.id !== 'my-own-room') {
      showToast('Mic is set to Invite Only by host');
      return;
    }

    const isSelfOnTarget = Boolean(
      (target.occupiedByUid && firebaseUser?.uid && target.occupiedByUid === firebaseUser.uid) ||
        target.occupiedBy === myName
    );

    if (isSelfOnTarget) {
      const otherSelfSeats = seats.filter(
        (s) =>
          s.index !== index &&
          ((s.occupiedByUid && firebaseUser?.uid && s.occupiedByUid === firebaseUser.uid) ||
            s.occupiedBy === myName)
      );
      otherSelfSeats.forEach((s) => {
        void syncRoomSeatSlot(activeRoom.roomId, String(s.index), null);
      });
      void syncRoomSeatSlot(activeRoom.roomId, String(index), null);
      setSeats((prev) => {
        const nextSeats = prev.map((seat) =>
          seat.index === index ||
          (seat.occupiedByUid && firebaseUser?.uid && seat.occupiedByUid === firebaseUser.uid) ||
          seat.occupiedBy === myName
            ? { index: seat.index, ...(seat.locked ? { locked: true } : {}) }
            : seat
        );
        sendRoomWsEvent({
          type: 'room:seat',
          roomId: activeRoom.roomId,
          seats: nextSeats,
          hostSeatOccupied,
        });
        if (canModerateRoom) {
          void persistRoomState(activeRoom.roomId, { seats: nextSeats });
        }
        return nextSeats;
      });
      showToast(`Left Mic No${index}`);
      return;
    }

    if (!target.occupiedBy && !target.occupiedByUid) {
      const nextHostOccupied = isMyHostedRoom ? false : hostSeatOccupied;
      if (isMyHostedRoom && hostSeatOccupied) {
        setHostSeatOccupied(false);
        void syncRoomSeatSlot(activeRoom.roomId, 'host', null);
      }
      const prevSelfSeats = seats.filter(
        (s) =>
          s.index !== index &&
          ((s.occupiedByUid && firebaseUser?.uid && s.occupiedByUid === firebaseUser.uid) ||
            s.occupiedBy === myName)
      );
      prevSelfSeats.forEach((s) => {
        void syncRoomSeatSlot(activeRoom.roomId, String(s.index), null);
      });
      void syncRoomSeatSlot(activeRoom.roomId, String(index), {
        occupiedByUid: firebaseUser?.uid || '',
        occupiedBy: myName,
        avatar: myAvatar,
        gender: user.isMysteryUser ? '' : user.gender,
        isMuted: myMuted,
        isSpeaking: !myMuted && !roomMuted,
        locked: false,
      });
      setSeats((prev) => {
        const nextSeats = prev.map((seat) => {
          if (seat.index === index) {
            return {
              index,
              occupiedByUid: firebaseUser?.uid || undefined,
              occupiedBy: myName,
              ...(myAvatar ? { avatar: myAvatar } : {}),
              ...(!user.isMysteryUser && user.gender ? { gender: user.gender } : {}),
              isMuted: myMuted,
              isSpeaking: !myMuted && !roomMuted,
              locked: false,
            };
          }
          if (
            (seat.occupiedByUid && firebaseUser?.uid && seat.occupiedByUid === firebaseUser.uid) ||
            seat.occupiedBy === myName
          ) {
            return { index: seat.index, ...(seat.locked ? { locked: true } : {}) };
          }
          return seat;
        });
        sendRoomWsEvent({
          type: 'room:seat',
          roomId: activeRoom.roomId,
          seats: nextSeats,
          hostSeatOccupied: nextHostOccupied,
        });
        if (canModerateRoom) {
          void persistRoomState(activeRoom.roomId, { seats: nextSeats });
        }
        return nextSeats;
      });
      showToast(`Took Mic No${index}`);
      return;
    }

    showToast(`No${index} is occupied by ${target.occupiedBy}`);
  };

  const toggleSeatLock = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (!canModerateRoom) {
      showToast('Only the Host or Owner can lock or unlock seats');
      return;
    }
    const target = seats.find((s) => s.index === index);
    const nextLocked = target ? !target.locked : true;
    void syncRoomSeatSlot(
      activeRoom.roomId,
      String(index),
      nextLocked
        ? {
            occupiedByUid: '',
            occupiedBy: '',
            isMuted: false,
            isSpeaking: false,
            locked: true,
          }
        : null
    );
    setSeats((prev) => {
      const nextSeats = prev.map((seat) => {
        if (seat.index !== index) return seat;
        return { index, locked: nextLocked };
      });
      sendRoomWsEvent({ type: 'room:seat', roomId: activeRoom.roomId, seats: nextSeats });
      void persistRoomState(activeRoom.roomId, { seats: nextSeats });
      return nextSeats;
    });
    showToast(nextLocked ? `Locked Mic No${index}` : `Unlocked Mic No${index}`);
  };

  const handleToggleSpeakerMute = async () => {
    if (user.isMutedByOwner) {
      showToast('You are muted by Owner');
      return;
    }
    const nextMuted = !myMuted;
    if (lkRoomRef.current && lkRoomRef.current.state === ConnectionState.Connected) {
      try {
        await lkRoomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted);
        if (!nextMuted) {
          await attachVoiceProcessorToMic(lkRoomRef.current);
        }
      } catch {
        setMyMuted(true);
        showToast('Allow microphone permission in browser to turn Mic On');
        return;
      }
    }
    setMyMuted(nextMuted);
    const myLowerSeat = seats.find(
      (s) =>
        (s.occupiedByUid && firebaseUser?.uid && s.occupiedByUid === firebaseUser.uid) ||
        s.occupiedBy === myName
    );
    if (myLowerSeat) {
      void syncRoomSeatSlot(activeRoom.roomId, String(myLowerSeat.index), {
        occupiedByUid: firebaseUser?.uid || myLowerSeat.occupiedByUid || '',
        occupiedBy: myName,
        avatar: myAvatar,
        gender: user.isMysteryUser ? '' : user.gender,
        isMuted: nextMuted,
        isSpeaking: !nextMuted && !roomMuted,
        locked: false,
      });
    } else if (isHostSeated && isMyHostedRoom) {
      void syncRoomSeatSlot(activeRoom.roomId, 'host', {
        occupiedByUid: firebaseUser?.uid || '',
        occupiedBy: myName,
        avatar: myAvatar,
        gender: user.isMysteryUser ? '' : user.gender,
        isMuted: nextMuted,
        isSpeaking: !nextMuted && !roomMuted,
        locked: false,
      });
    }
    setSeats((prev) =>
      prev.map((s) =>
        (s.occupiedByUid && firebaseUser?.uid && s.occupiedByUid === firebaseUser.uid) ||
        s.occupiedBy === myName
          ? { ...s, isMuted: nextMuted, isSpeaking: !nextMuted && !roomMuted }
          : s
      )
    );
    showToast(nextMuted ? 'Mic Muted (LiveKit Audio)' : 'Mic On · LiveKit Audio Active');
  };

  const handleSelectVoicePreset = async (presetId: VoiceEffectPresetId) => {
    setVoicePreset(presetId);
    voicePresetRef.current = presetId;
    voiceProcessorRef.current?.setPreset(presetId, voiceIntensity);
    updateStandaloneVoiceMonitor(presetId, voiceIntensity);
    await attachVoiceProcessorToMic();
    const meta = VOICE_EFFECT_PRESETS.find((p) => p.id === presetId);
    if (meta) {
      showToast(`${meta.icon} Voice Effect: ${meta.name} (${meta.urduLabel})`);
    }
  };

  const handleChangeVoiceIntensity = (val: number) => {
    setVoiceIntensity(val);
    voiceIntensityRef.current = val;
    voiceProcessorRef.current?.setPreset(voicePreset, val);
    updateStandaloneVoiceMonitor(voicePreset, val);
  };

  const handleToggleMicMonitor = async () => {
    const next = !micMonitorOn;
    if (!next) {
      setMicMonitorOn(false);
      voiceProcessorRef.current?.setMonitorEnabled(false);
      stopStandaloneVoiceMonitor();
      showToast('Mic Monitor Off');
      return;
    }
    if (lkRoomRef.current && lkRoomRef.current.state === ConnectionState.Connected && !myMuted && voiceProcessorRef.current) {
      voiceProcessorRef.current.setMonitorEnabled(true);
      setMicMonitorOn(true);
      showToast('🎧 Mic Monitor ON — speak to test your voice effect!');
      return;
    }
    try {
      await startStandaloneVoiceMonitor(voicePreset, voiceIntensity);
      setMicMonitorOn(true);
      showToast('🎧 Mic Monitor ON — speak to test your voice effect!');
    } catch {
      setMicMonitorOn(false);
      showToast('Allow browser microphone permission to test your voice effect');
    }
  };

  const handlePlayRoomSfx = async (sfxId: RoomSfxId) => {
    if (!roomMuted) {
      playRoomSfx(sfxId);
    }
    const info = ROOM_SFX_ITEMS.find((s) => s.id === sfxId);
    sendRoomWsEvent({
      type: 'room:sfx',
      roomId: activeRoom.roomId,
      sfxId,
      sender: myName,
    });
    await publishLiveKitJson({ type: 'sfx', sfxId, sender: myName });
    if (info) {
      showToast(`${info.emoji} Played ${info.label}`);
    }
  };

  const handleToggleRoomMute = () => {
    const nextRoomMuted = !roomMuted;
    setRoomMuted(nextRoomMuted);
    audioElsRef.current.forEach((el) => {
      el.muted = nextRoomMuted;
    });
    showToast(nextRoomMuted ? 'Room audio muted · No voice output' : 'Room audio unmuted');
  };

  const publishLiveKitJson = async (payload: unknown) => {
    if (lkRoomRef.current && lkStatus === 'connected') {
      try {
        const encoded = new TextEncoder().encode(JSON.stringify(payload));
        await lkRoomRef.current.localParticipant.publishData(encoded, { reliable: true });
      } catch {
        // fallback silently
      }
    }
  };

  const sendQuickChatText = async (text: string) => {
    if (!text.trim()) return;
    const msg: RoomChatMessage = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: myName,
      senderId: user.isMysteryUser ? undefined : (user.userId || undefined),
      senderAvatar: myAvatar,
      senderGender: user.isMysteryUser ? undefined : (user.gender || undefined),
      level: user.level,
      text: text.trim(),
      isOwner: user.isMysteryUser ? false : isVerifiedSelfOwner,
      isOfficial: user.isMysteryUser ? false : user.isOfficial,
      senderSvipLevel: myDisplaySvipLevel,
    };
    setChatList((prev) => [...prev, msg]);
    sendRoomWsEvent({ type: 'room:chat', roomId: activeRoom.roomId, msg });
    void persistRoomMessage(activeRoom.roomId, text.trim());
    await publishLiveKitJson(msg);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    await sendQuickChatText(text);
  };

  const handleSpawnHeart = () => {
    const colors = ['#f43f5e', '#ec4899', '#fbbf24', '#38bdf8', '#a855f7'];
    const id = `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFloatingHearts((prev) => [
      ...prev.slice(-14),
      {
        id,
        color: colors[Math.floor(Math.random() * colors.length)],
        xOffset: Math.round((Math.random() - 0.5) * 34),
      },
    ]);
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1600);
    sendRoomWsEvent({ type: 'room:heart', roomId: activeRoom.roomId });
    publishLiveKitJson({ type: 'heart' });
  };

  const handleTogglePK = () => {
    if (pkState.active) {
      const closed: PKMatchState = { ...pkState, active: false };
      setPkState(closed);
      sendRoomWsEvent({ type: 'room:pk', roomId: activeRoom.roomId, pk: closed });
      if (canModerateRoom) {
        void persistRoomState(activeRoom.roomId, { isPK: false });
      }
      publishLiveKitJson({ type: 'pk', pk: closed });
      showToast('PK battle closed');
      return;
    }
    const freshPk: PKMatchState = {
      active: true,
      challengerName: activeRoom.pkOpponent || 'Open PK Challenger',
      challengerLevel: Math.max(15, Math.min(200, activeRoom.hostLevel + 6)),
      hostScore: 0,
      challengerScore: 0,
      secondsLeft: 300,
      winner: null,
    };
    setPkState(freshPk);
    sendRoomWsEvent({ type: 'room:pk', roomId: activeRoom.roomId, pk: freshPk });
    if (canModerateRoom) {
      void persistRoomState(activeRoom.roomId, { isPK: true });
    }
    publishLiveKitJson({ type: 'pk', pk: freshPk });
    setChatList((prev) => [
      ...prev,
      {
        id: `pk-start-${Date.now()}`,
        sender: 'PK',
        level: 0,
        text: `⚔️ PK Battle started! ${hostDisplay} vs ${freshPk.challengerName} (05:00)`,
        isSystem: true,
        tag: 'PK',
      },
    ]);
    showToast('⚔️ 5-Minute PK Match Started!');
  };

  const handlePkBoost = (side: 'host' | 'challenger', points: number) => {
    setPkState((prev) => {
      if (!prev.active || prev.winner) return prev;
      const next: PKMatchState = {
        ...prev,
        hostScore: side === 'host' ? prev.hostScore + points : prev.hostScore,
        challengerScore: side === 'challenger' ? prev.challengerScore + points : prev.challengerScore,
      };
      sendRoomWsEvent({ type: 'room:pk', roomId: activeRoom.roomId, pk: next });
      publishLiveKitJson({ type: 'pk', pk: next });
      return next;
    });
  };

  const handleSelectEmoji = (emoji: string) => {
    const mySeat = seats.find((s) => s.occupiedBy === myName);
    const targetKey = mySeat ? `seat-${mySeat.index}` : isMyHostedRoom && isHostSeated ? 'host' : null;

    if (targetKey) {
      const ts = Date.now();
      setSeatEmojiMap((prev) => ({
        ...prev,
        [targetKey]: { emoji, ts },
      }));
      if (seatEmojiTimersRef.current[targetKey]) {
        clearTimeout(seatEmojiTimersRef.current[targetKey]);
      }
      seatEmojiTimersRef.current[targetKey] = setTimeout(() => {
        setSeatEmojiMap((prev) => {
          if (!prev[targetKey] || prev[targetKey].ts !== ts) return prev;
          const next = { ...prev };
          delete next[targetKey];
          return next;
        });
      }, 3000);
    } else {
      showToast('Take a mic seat to display emoji on your DP');
    }

    setChatList((prev) => [
      ...prev,
      {
        id: `ec-${Date.now()}`,
        sender: myName,
        senderId: user.isMysteryUser ? undefined : (user.userId || undefined),
        senderAvatar: myAvatar,
        senderGender: user.isMysteryUser ? undefined : (user.gender || undefined),
        level: user.level,
        text: emoji,
        isOwner: user.isMysteryUser ? false : isVerifiedSelfOwner,
        isOfficial: user.isMysteryUser ? false : user.isOfficial,
      },
    ]);
  };

  const handleTriggerGiftAnimation = async (
    gift: RoomGift,
    qty: number,
    isPreview?: boolean,
    fx?: { isRain?: boolean; isBlast?: boolean },
    customRecipient?: string | string[]
  ) => {
    const targets = Array.isArray(customRecipient)
      ? customRecipient.filter(Boolean)
      : [customRecipient || giftRecipientName || hostDisplay];
    const resolvedTargets = targets.length > 0 ? targets : [hostDisplay];
    const targetLabel =
      resolvedTargets.length > 1 ? `All Mic (${resolvedTargets.length})` : resolvedTargets[0];

    const now = Date.now();
    const nextCombo = now - lastGiftTimeRef.current < 8000 ? comboCount + 1 : 1;
    lastGiftTimeRef.current = now;
    setComboCount(nextCombo);

    if (!isPreview) {
      const perTargetTotal = gift.price * qty;
      const grandTotal = perTargetTotal * resolvedTargets.length;
      const isRocketGift = gift.specialScene === 'rocket';
      resolvedTargets.forEach((recipient) => {
        recordRoomGift(recipient, gift.name, perTargetTotal, qty, roomSettings.roomName, isRocketGift, true);
      });
      setRoomBeans((b) => b + grandTotal);

      if (resolvedTargets.includes(hostDisplay)) {
        setHostCharmCoins((c) => c + perTargetTotal);
      }
      setSeats((prev) =>
        prev.map((s) =>
          s.occupiedBy && resolvedTargets.includes(s.occupiedBy)
            ? { ...s, charmCoins: (s.charmCoins || 0) + perTargetTotal }
            : s
        )
      );

      if (pkState.active && !pkState.winner) {
        const updatedPk: PKMatchState = {
          ...pkState,
          hostScore: pkState.hostScore + grandTotal,
        };
        setPkState(updatedPk);
        publishLiveKitJson({ type: 'pk', pk: updatedPk });
      }

      setLastSentGift({
        gift,
        qty,
        recipient: targetLabel,
        isRain: fx?.isRain,
        isBlast: fx?.isBlast,
      });
      setComboVisible(true);
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      comboTimerRef.current = setTimeout(() => setComboVisible(false), 4500);

      const giftChatMsg: RoomChatMessage = {
        id: `gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'Gift',
        level: user.level,
        text: `${myName} sent ${gift.name} x${qty} (${grandTotal.toLocaleString()} Coins) to ${targetLabel}`,
        isSystem: true,
        tag: 'Gift',
      };
      setChatList((prev) => [...prev, giftChatMsg]);

      const overlayPayload = {
        item: gift,
        sender: myName,
        senderAvatar: myAvatar,
        recipient: targetLabel,
        quantity: qty * resolvedTargets.length,
        isPreview: false,
        comboCount: nextCombo,
        isRain: fx?.isRain,
        isBlast: fx?.isBlast,
      };
      if (user.fullScreenGiftAnimation !== false) {
        setActiveGiftOverlay(overlayPayload);
      }
      sendRoomWsEvent({
        type: 'room:gift',
        roomId: activeRoom.roomId,
        gift: overlayPayload,
        chatMsg: giftChatMsg,
      });

      if (lkRoomRef.current && lkStatus === 'connected') {
        try {
          const encoded = new TextEncoder().encode(
            JSON.stringify({ type: 'gift', gift: overlayPayload, chatMsg: giftChatMsg })
          );
          await lkRoomRef.current.localParticipant.publishData(encoded, { reliable: true });
        } catch (err) {
          console.log('LiveKit gift broadcast fallback:', err);
        }
      }
    } else {
      setActiveGiftOverlay({
        item: gift,
        sender: myName,
        senderAvatar: myAvatar,
        recipient: targetLabel,
        quantity: qty,
        isPreview: true,
        comboCount: nextCombo,
        isRain: fx?.isRain,
        isBlast: fx?.isBlast,
      });
    }
  };

  const handleShareRoom = () => {
    const shareText = `Join "${roomSettings.roomName}" on Mehfil Life! Room ID: ${activeRoom.roomId}`;
    navigator.clipboard?.writeText(shareText);
    showToast(`Room ID ${activeRoom.roomId} copied to share`);
  };

  const handleSettingsUpdate = (next: RoomSettingsState) => {
    const announcementChanged = next.announcement !== roomSettings.announcement;
    const countChanged = next.micCount !== roomSettings.micCount;
    const nameChanged = next.roomName.trim() !== roomSettings.roomName;
    setRoomSettings(next);
    if (nameChanged && next.roomName.trim()) {
      updateRoomDetails(activeRoom.roomId, { title: next.roomName.trim() });
    }
    if (countChanged) {
      setSeats((prev) => {
        const targetLen = next.micCount;
        if (targetLen > prev.length) {
          const added: SeatState[] = Array.from({ length: targetLen - prev.length }, (_, idx) => ({
            index: prev.length + idx + 1,
            locked: false,
          }));
          return [...prev, ...added];
        } else if (targetLen < prev.length) {
          return prev.slice(0, targetLen);
        }
        return prev;
      });
    }
    if (announcementChanged) {
      setChatList((prev) => [
        ...prev,
        {
          id: `ann-${Date.now()}`,
          sender: 'Announcement',
          level: 0,
          text: next.announcement,
          isSystem: true,
          tag: 'Announcement',
        },
      ]);
    }
  };

  const handleToolAction = (action: string) => {
    setShowToolbox(false);
    if (action === 'Clean Chat') {
      setChatList([
        {
          id: `clean-${Date.now()}`,
          sender: 'System',
          level: 0,
          text: 'Chat cleared',
          isSystem: true,
        },
      ]);
      showToast('Room chat cleared');
    } else if (action === 'Themes') {
      setShowSettings(true);
    } else if (action === 'Music') {
      setShowMusicModal(true);
    } else if (action === 'Activity') {
      setShowActivityModal(true);
    } else if (action === 'Store') {
      leaveRoom();
      setActiveTab('me');
      openSubPage('store');
    } else if (action === 'My Items') {
      leaveRoom();
      setActiveTab('me');
      openSubPage('my-items');
    } else if (action === 'My Themes') {
      setShowMyThemesModal(true);
    } else if (action === 'Voice FX') {
      setShowVoiceEffects(true);
    } else if (action === 'Effect') {
      setShowGrandEntry(true);
    }
  };

  const handleGameSelect = (gameName: string) => {
    setShowToolbox(false);
    if (gameName === 'PK') {
      if (!pkState.active) {
        handleTogglePK();
      } else {
        showToast('PK Battle is already active on stage!');
      }
      return;
    }
    if (gameName === 'Rocket') {
      setShowRocketBoard(true);
      return;
    }
    setActiveGameName(gameName);
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-gradient-to-b ${activeTheme.gradient} text-white flex flex-col overflow-hidden`}
    >
      {/* Room Photo & Atmospheric Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden select-none">
        {activeRoomCover ? (
          <div className="absolute inset-0 z-0">
            <img
              src={activeRoomCover}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-105 blur-[4px] opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/75" />
          </div>
        ) : activeTheme.backgroundVideoUrl ? (
          <div className="absolute inset-0 z-0">
            <video
              src={activeTheme.backgroundVideoUrl}
              poster={activeTheme.backgroundImage}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/65" />
          </div>
        ) : activeTheme.backgroundImage ? (
          <div className="absolute inset-0 z-0">
            <img
              src={activeTheme.backgroundImage}
              alt={activeTheme.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/65" />
          </div>
        ) : (
          <>
            <div
              className="absolute -top-24 -left-16 w-96 h-96 rounded-full blur-3xl opacity-75"
              style={{ backgroundColor: activeTheme.auroraA }}
            />
            <div
              className="absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-3xl opacity-70"
              style={{ backgroundColor: activeTheme.auroraB }}
            />
          </>
        )}

        {/* 1. Royal Gold Palace */}
        {activeTheme.ambientType === 'palace' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-72 bg-gradient-to-b from-amber-400/25 via-yellow-600/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-40">👑</div>
            <div className="absolute top-14 left-8 text-4xl opacity-30">🏛️</div>
            <div className="absolute top-14 right-8 text-4xl opacity-30">🏛️</div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-80 h-72 bg-gradient-to-t from-red-950/70 via-rose-900/30 to-transparent blur-xl" />
            <span className="absolute top-16 left-1/4 w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping" />
            <span className="absolute top-36 right-1/4 w-1.5 h-1.5 rounded-full bg-yellow-200 animate-pulse" />
          </div>
        )}

        {/* 2. Northern Lights */}
        {activeTheme.ambientType === 'aurora' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[560px] h-72 bg-gradient-to-b from-emerald-400/25 via-teal-400/10 to-transparent blur-2xl" />
            <div className="absolute top-12 left-1/2 -translate-x-1/2 text-5xl opacity-35">🌌</div>
            <div className="absolute bottom-16 inset-x-0 h-44 bg-gradient-to-t from-emerald-950/60 via-[#032018]/40 to-transparent blur-xs flex items-end justify-between px-6 opacity-60">
              <span className="text-6xl opacity-30">🏔️</span>
              <span className="text-7xl opacity-40">⛰️</span>
              <span className="text-6xl opacity-30">🏔️</span>
            </div>
            <span className="absolute top-12 left-1/4 w-1 h-1 rounded-full bg-white/80" />
            <span className="absolute top-24 right-1/3 w-1.5 h-1.5 rounded-full bg-emerald-200/80 animate-pulse" />
          </div>
        )}

        {/* 3. Neon Party Night */}
        {activeTheme.ambientType === 'neon' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-72 bg-gradient-to-b from-fuchsia-500/25 via-purple-600/15 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-50 animate-bounce">🪩</div>
            <div className="absolute top-14 left-8 text-4xl opacity-35">🎧</div>
            <div className="absolute top-14 right-8 text-4xl opacity-35">⚡</div>
            <div className="absolute top-0 left-1/4 w-0.5 h-96 bg-gradient-to-b from-fuchsia-400/60 via-pink-400/30 to-transparent rotate-[25deg] blur-[1px]" />
            <div className="absolute top-0 right-1/4 w-0.5 h-96 bg-gradient-to-b from-purple-400/60 via-cyan-400/30 to-transparent -rotate-[25deg] blur-[1px]" />
          </div>
        )}

        {/* 4. Ocean Paradise */}
        {activeTheme.ambientType === 'ocean' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-cyan-400/20 via-sky-600/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-40">🌅</div>
            <div className="absolute top-12 left-6 text-4xl opacity-40">🌴</div>
            <div className="absolute top-12 right-6 text-4xl opacity-40">🌴</div>
            <div className="absolute bottom-16 inset-x-0 h-40 bg-gradient-to-t from-cyan-900/40 via-sky-950/20 to-transparent blur-md flex items-end justify-center">
              <span className="text-4xl opacity-30">🌊 🌊 🌊</span>
            </div>
          </div>
        )}

        {/* 5. Cherry Blossom Japan */}
        {activeTheme.ambientType === 'sakura' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-pink-400/25 via-rose-500/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-40">🌸</div>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className="absolute text-xl sm:text-2xl opacity-60 animate-bounce"
                style={{
                  top: `${14 + i * 11}%`,
                  left: `${(i * 14 + 8) % 88}%`,
                  animationDuration: `${2.4 + (i % 3) * 0.7}s`,
                }}
              >
                🌸
              </span>
            ))}
          </div>
        )}

        {/* 6. Desert Nights Dubai */}
        {activeTheme.ambientType === 'desert' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-amber-500/25 via-orange-600/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-40">🌙</div>
            <div className="absolute top-12 left-10 text-4xl opacity-35">✨</div>
            <div className="absolute top-12 right-10 text-5xl opacity-40">🏙️</div>
            <div className="absolute bottom-20 inset-x-0 h-36 bg-gradient-to-t from-orange-950/50 via-amber-950/30 to-transparent blur-xs flex items-end justify-around px-4">
              <span className="text-5xl opacity-30">🏜️</span>
              <span className="text-4xl opacity-25">🐪</span>
            </div>
          </div>
        )}

        {/* 7. Winter Snow Love */}
        {activeTheme.ambientType === 'snow' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-sky-200/20 via-blue-400/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-50">❄️</div>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <span
                key={i}
                className="absolute text-lg sm:text-xl opacity-75 animate-pulse"
                style={{
                  top: `${10 + i * 10}%`,
                  left: `${(i * 12 + 6) % 90}%`,
                  animationDuration: `${1.8 + (i % 3) * 0.5}s`,
                }}
              >
                ❄️
              </span>
            ))}
          </div>
        )}

        {/* 8. Black Diamond VIP */}
        {activeTheme.ambientType === 'diamond' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0 bg-black/60">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-cyan-400/15 via-blue-500/5 to-transparent blur-3xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-50 animate-pulse">💎</div>
            <div className="absolute top-14 left-10 text-4xl opacity-40">✨</div>
            <div className="absolute top-14 right-10 text-4xl opacity-40">💎</div>
            <span className="absolute top-28 left-1/3 text-2xl opacity-45 animate-ping">💠</span>
            <span className="absolute top-44 right-1/3 text-2xl opacity-45 animate-bounce">💎</span>
          </div>
        )}

        {/* 9. Forest Dream */}
        {activeTheme.ambientType === 'forest' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-lime-400/20 via-emerald-600/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-40">🌲</div>
            <div className="absolute top-12 left-8 text-4xl opacity-35">🌿</div>
            <div className="absolute top-12 right-8 text-4xl opacity-35">🍃</div>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                className="absolute w-2 h-2 rounded-full bg-lime-300 shadow-[0_0_12px_rgba(190,242,100,0.9)] animate-ping"
                style={{
                  top: `${18 + i * 12}%`,
                  left: `${(i * 16 + 10) % 86}%`,
                  animationDuration: `${1.5 + (i % 3) * 0.6}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* 10. Candy Sweet */}
        {activeTheme.ambientType === 'candy' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-pink-400/25 via-fuchsia-500/10 to-transparent blur-2xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-50 animate-bounce">🍬</div>
            <div className="absolute top-12 left-8 text-4xl opacity-40">🍭</div>
            <div className="absolute top-12 right-8 text-4xl opacity-40">💖</div>
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="absolute text-xl opacity-60 animate-pulse"
                style={{
                  top: `${20 + i * 14}%`,
                  left: `${(i * 18 + 12) % 84}%`,
                  animationDuration: `${2.2 + (i % 2) * 0.8}s`,
                }}
              >
                💕
              </span>
            ))}
          </div>
        )}

        {/* 11. Galaxy Space */}
        {activeTheme.ambientType === 'galaxy' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-indigo-500/25 via-purple-600/15 to-transparent blur-3xl" />
            <div className="absolute top-8 left-1/2 -translate-x-1/2 text-5xl opacity-50">🌙</div>
            <div className="absolute top-12 left-10 text-4xl opacity-40">🪐</div>
            <div className="absolute top-12 right-10 text-4xl opacity-40">✨</div>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className="absolute text-base opacity-70 animate-pulse"
                style={{
                  top: `${12 + i * 11}%`,
                  left: `${(i * 13 + 7) % 88}%`,
                  animationDuration: `${1.4 + (i % 3) * 0.6}s`,
                }}
              >
                ⭐
              </span>
            ))}
          </div>
        )}

        {/* 12. Eid Festival */}
        {activeTheme.ambientType === 'eid' && !activeTheme.backgroundImage && (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64 bg-gradient-to-b from-amber-400/25 via-emerald-600/15 to-transparent blur-2xl" />
            <div className="absolute top-5 left-1/2 -translate-x-1/2 text-6xl opacity-60 filter drop-shadow-[0_0_15px_rgba(251,191,36,0.8)]">
              🕌
            </div>
            <div className="absolute top-10 left-8 text-4xl opacity-60 animate-bounce">🏮</div>
            <div className="absolute top-10 right-8 text-4xl opacity-60 animate-bounce">🏮</div>
            <div className="absolute top-2 left-10 text-3xl opacity-50">🌙</div>
            <div className="absolute top-2 right-10 text-3xl opacity-50">⭐</div>
            <div className="absolute top-14 left-8 w-16 h-28 bg-amber-400/20 blur-xl rounded-full" />
            <div className="absolute top-14 right-8 w-16 h-28 bg-amber-400/20 blur-xl rounded-full" />
          </div>
        )}
      </div>

      {/* Top Clean Header Bar */}
      <header className="relative z-20 px-3 sm:px-4 pt-2 pb-1 flex items-center justify-between gap-2 max-w-3xl w-full mx-auto">
        {/* Left: Room DP + OWNER tag (strictly private to verified owner in own room) + Room ID */}
        <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/20 rounded-full py-1 pl-1 pr-3 shadow-md min-w-0">
          <button
            type="button"
            onClick={openHostProfileCard}
            aria-label={`View ${hostDisplay} Profile`}
            className="w-9 h-9 rounded-full bg-violet-900 border border-amber-300/80 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer"
          >
            {activeRoomCover ? (
              <img
                src={activeRoomCover}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Mic className="w-4 h-4 text-violet-200" />
            )}
          </button>
          <div className="min-w-0 flex flex-col justify-center">
            {isVerifiedSelfOwner && isMyHostedRoom && (
              <div className="flex items-center gap-1 mb-0.5">
                <span className="px-1.5 py-[1px] rounded bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 text-[9px] font-black uppercase tracking-wider shrink-0 inline-flex items-center gap-0.5 shadow-xs">
                  <Crown className="w-2.5 h-2.5" />
                  <span>OWNER</span>
                </span>
              </div>
            )}
            <div className="text-[10px] text-cyan-100 font-mono font-bold flex items-center gap-1">
              <span>ID: {activeRoom.roomId}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeRoom.roomId);
                  showToast(`Copied Room ID: ${activeRoom.roomId}`);
                }}
                className="hover:text-white"
                title="Copy Room ID"
              >
                <Copy className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Listeners + Share + Settings + Exit */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 h-8 rounded-full bg-black/40 border border-white/15 text-[11px] font-mono font-bold tabular-nums text-white">
            <Users className="w-3 h-3 text-cyan-300" />
            <span>{liveViewers}</span>
          </div>

          <button
            onClick={handleShareRoom}
            aria-label="Share room"
            title="Share Room"
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-white/20 border border-white/10 flex items-center justify-center transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowSettings(true)}
            aria-label="Room settings"
            title="Room Settings"
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-white/20 border border-white/10 flex items-center justify-center transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={leaveRoom}
            aria-label="Exit room"
            title="Exit Room"
            className="w-8 h-8 rounded-full bg-rose-500/85 hover:bg-rose-500 flex items-center justify-center transition-colors shadow"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Hapi Stage Area — Fixed Single Screen (No Scrolling) */}
      <div className="relative z-10 flex-1 min-h-0 overflow-hidden max-w-3xl w-full mx-auto px-2 sm:px-4 flex flex-col gap-1.5 pt-0.5 pb-1">
        {/* Live PK Split-Screen Arena */}
        <LivePKArena
          pk={pkState}
          hostName={hostDisplay}
          hostAvatar={activeHostAvatar}
          hostLevel={activeRoom.hostLevel}
          onTick={handlePkTick}
          onBoostSide={handlePkBoost}
          onEndPK={handleTogglePK}
        />

        {/* Top Center: 1 Compact Owner/Host Mic with Equipped Frame or Default Crown */}
        <div
          className={`flex flex-col items-center justify-center shrink-0 ${
            activeHostFrameId ? 'pt-3 pb-3 sm:pb-3.5' : 'pt-2 pb-2.5'
          }`}
        >
          <div className="relative flex flex-col items-center">
            {!activeHostFrameId && (
              <Crown className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-5 h-5 text-amber-300 fill-amber-400/90 drop-shadow-[0_2px_6px_rgba(251,191,36,0.75)] z-30 pointer-events-none" />
            )}
            {activeHostFrameId ? (
              <button
                type="button"
                onClick={handleHostSeatTap}
                aria-label="Host Mic"
                className="relative flex items-center justify-center rounded-full overflow-visible transition-all focus:outline-none shrink-0"
              >
                {isHostSeated && !myMuted && isMyHostedRoom && !roomMuted && (
                  <span className="absolute -inset-2 rounded-full border-2 border-amber-300/60 hapi-speak-ring pointer-events-none z-0" />
                )}
                <LuxuryAvatarWithFrame
                  avatarUrl={activeHostAvatar}
                  fallbackName={hostDisplay}
                  frameId={activeHostFrameId}
                  size="md"
                  isOwner={Boolean(isVerifiedSelfOwner && isMyHostedRoom)}
                  darkBackdrop
                  showVehicleBelow={false}
                  activeSeatEmoji={isHostSeated ? seatEmojiMap['host']?.emoji || null : null}
                />
              </button>
            ) : isHostSeated ? (
              <button
                type="button"
                onClick={handleHostSeatTap}
                aria-label="Host Mic"
                className={`relative w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-[3px] transition-all focus:outline-none shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${
                  !myMuted && isMyHostedRoom && !roomMuted
                    ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.6)] bg-black/50'
                    : 'border-amber-300/85 bg-black/45'
                }`}
              >
                {!myMuted && isMyHostedRoom && !roomMuted && (
                  <span className="absolute -inset-2 rounded-full border-2 border-amber-300/60 hapi-speak-ring pointer-events-none" />
                )}
                <div className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                  {activeHostAvatar ? (
                    <img
                      src={activeHostAvatar}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <Mic className="w-6 h-6 text-amber-200" />
                  )}
                  <AnimatePresence>
                    {seatEmojiMap['host']?.emoji && (
                      <motion.div
                        key={`host-${seatEmojiMap['host']?.ts}`}
                        initial={{ opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: [0.45, 1.08, 1] }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className="absolute inset-0 w-full h-full rounded-full bg-slate-950/65 flex items-center justify-center z-20 pointer-events-none"
                      >
                        <span className="text-3xl leading-none select-none">
                          {seatEmojiMap['host']?.emoji}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleHostSeatTap}
                aria-label="Host Mic"
                className="relative w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full border-[3px] border-amber-300/80 bg-black/35 hover:bg-black/50 backdrop-blur-md flex items-center justify-center overflow-hidden transition-all focus:outline-none shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
              >
                {activeHostAvatar ? (
                  <img
                    src={activeHostAvatar}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover opacity-90"
                  />
                ) : (
                  <Mic className="w-6 h-6 text-amber-200" />
                )}
              </button>
            )}
            {(isHostSeated || (!isHostOnLowerMic && Boolean(hostDisplay))) && (
              <button
                type="button"
                onClick={openHostProfileCard}
                className={`relative z-30 inline-flex items-center justify-center gap-1 max-w-[124px] sm:max-w-[144px] px-2 py-[2px] rounded-full bg-black/70 hover:bg-black/85 backdrop-blur-xs border border-white/15 shadow-[0_2px_8px_rgba(0,0,0,0.55)] cursor-pointer ${
                  activeHostFrameId ? 'mt-5 sm:mt-6' : 'mt-2'
                }`}
              >
                {isHostSeated && !roomMuted && (!isMyHostedRoom || !myMuted) ? (
                  <Mic className="w-2.5 h-2.5 text-emerald-400 shrink-0" aria-label="Host mic open" />
                ) : (
                  <MicOff className="w-2.5 h-2.5 text-rose-400 shrink-0" aria-label="Host mic muted" />
                )}
                <span className="truncate min-w-0 text-[10px] sm:text-[11px] font-bold leading-tight text-white">
                  {hostDisplay}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* 8 Member Mics: Compact Row 1 (4 circular mics) + Row 2 (4 circular mics) positioned higher for spacious display */}
        <div className="relative px-3 sm:px-6 pt-1 pb-1.5">
          <div className="grid grid-cols-4 gap-y-4 gap-x-2 sm:gap-x-4 max-w-[304px] sm:max-w-[344px] mx-auto justify-items-center">
            {seats.slice(0, 8).map((seat) => {
              const isOccupied = Boolean(seat.occupiedBy);
              const seatAvatar =
                seat.occupiedBy === myName ? myAvatar || (user.isMysteryUser ? undefined : seat.avatar) : seat.avatar;
              const activeMicEmoji = seatEmojiMap[`seat-${seat.index}`]?.emoji || null;
              const isSpeakingNow = isOccupied && !seat.locked && !seat.isMuted && !roomMuted;
              const isSeatMicMuted = Boolean(seat.isMuted || roomMuted);
              const seatUserProfile =
                isOccupied && !seat.locked && seat.occupiedBy !== myName
                  ? managedUsers.find((u) => u.name === seat.occupiedBy)
                  : undefined;
              const seatFrameId =
                isOccupied && !seat.locked
                  ? seat.occupiedBy === myName
                    ? user.equippedFrame
                    : seatUserProfile?.equippedFrame || null
                  : null;
              const openSeatProfile = () => {
                if (!isOccupied || !seat.occupiedBy) return;
                const isSelf = Boolean(
                  (seat.occupiedByUid && firebaseUser?.uid && seat.occupiedByUid === firebaseUser.uid) ||
                    seat.occupiedBy === myName
                );
                openUserProfile({
                  uid: isSelf ? firebaseUser?.uid : seat.occupiedByUid || seatUserProfile?.uid,
                  userId: isSelf ? user.userId : seatUserProfile?.userId,
                  name: seat.occupiedBy,
                  avatarUrl: seatAvatar,
                  frameId: seatFrameId,
                  level: isSelf ? user.level : seatUserProfile?.level,
                  gender: isSelf ? user.gender : seat.gender,
                  vipLevel: isSelf ? user.vipLevel : seatUserProfile?.vipLevel,
                  svipLevel: isSelf ? myDisplaySvipLevel : seatUserProfile?.svipLevel,
                  isOwner: isSelf ? isVerifiedSelfOwner : Boolean(seatUserProfile?.isOwner),
                  isOfficial: isSelf ? user.isOfficial : seatUserProfile?.isOfficial,
                  isOfficialHost: isSelf ? user.isOfficialHost : seatUserProfile?.isOfficialHost,
                  isOfficialReseller: isSelf ? user.isOfficialReseller : seatUserProfile?.isOfficialReseller,
                  roomContext: {
                    roomId: activeRoom.roomId,
                    seatLeaveType: isSelf ? seat.index : undefined,
                    seatRemoveType: !isSelf && canModerateRoom ? seat.index : undefined,
                  },
                });
              };
              return (
                <div key={seat.index} className="flex flex-col items-center relative">
                  <button
                    type="button"
                    aria-label={seat.locked ? 'Locked mic' : 'Member mic'}
                    onClick={() => {
                      if (isOccupied) {
                        openSeatProfile();
                        return;
                      }
                      handleSeatTap(seat.index);
                    }}
                    className={`relative w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] rounded-full flex items-center justify-center transition-all shrink-0 ${
                      seatFrameId
                        ? 'overflow-visible bg-transparent'
                        : seat.locked
                          ? 'border-[1.5px] border-white/30 bg-black/50 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.35)]'
                          : isOccupied
                            ? isSpeakingNow
                              ? 'border-2 border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.55)] bg-black/45'
                              : 'border-2 border-white/65 bg-black/45 shadow-[0_4px_14px_rgba(0,0,0,0.35)]'
                            : 'border-[1.5px] border-white/35 bg-white/15 hover:bg-white/25 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.35)]'
                    }`}
                  >
                    {isSpeakingNow && (
                      <span className="absolute -inset-1.5 rounded-full border-2 border-cyan-300/60 hapi-speak-ring pointer-events-none" />
                    )}

                    {seatFrameId ? (
                      <LuxuryAvatarWithFrame
                        avatarUrl={seatAvatar}
                        fallbackName={seat.occupiedBy}
                        frameId={seatFrameId}
                        size="sm"
                        isOwner={seat.occupiedBy === myName ? isVerifiedSelfOwner : Boolean(seatUserProfile?.isOwner)}
                        darkBackdrop
                        showVehicleBelow={false}
                        activeSeatEmoji={activeMicEmoji}
                      />
                    ) : (
                      <div className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                        {seat.locked ? (
                          <Lock className="w-4 h-4 text-white/85" />
                        ) : seatAvatar ? (
                          <img
                            src={seatAvatar}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : isOccupied ? (
                          <span className="text-[11px] font-extrabold text-white">
                            {seat.occupiedBy?.slice(0, 1).toUpperCase()}
                          </span>
                        ) : (
                          <Mic className="w-4 h-4 text-white/80" />
                        )}

                        <AnimatePresence>
                          {isOccupied && !seat.locked && activeMicEmoji && (
                            <motion.div
                              key={`${seat.index}-${seatEmojiMap[`seat-${seat.index}`]?.ts}`}
                              initial={{ opacity: 0, scale: 0.4 }}
                              animate={{ opacity: 1, scale: [0.45, 1.08, 1] }}
                              exit={{ opacity: 0, scale: 0.7 }}
                              transition={{ duration: 0.3, ease: 'easeOut' }}
                              className="absolute inset-0 w-full h-full rounded-full bg-slate-950/65 flex items-center justify-center z-20 pointer-events-none"
                            >
                              <span className="text-2xl leading-none select-none">
                                {activeMicEmoji}
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </button>

                  {!isOccupied && canModerateRoom && (
                    <button
                      type="button"
                      onClick={(e) => toggleSeatLock(e, seat.index)}
                      aria-label={seat.locked ? 'Unlock mic' : 'Lock mic'}
                      className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-black/65 border border-white/25 flex items-center justify-center text-white/80 hover:text-amber-300 z-30"
                    >
                      {seat.locked ? (
                        <Unlock className="w-2 h-2 text-amber-300" />
                      ) : (
                        <Lock className="w-2 h-2" />
                      )}
                    </button>
                  )}

                  {isOccupied && !seat.locked && (
                    <button
                      type="button"
                      onClick={openSeatProfile}
                      className={`relative z-30 inline-flex items-center justify-center gap-1 max-w-[72px] sm:max-w-[82px] px-1.5 py-[2px] rounded-full bg-black/70 hover:bg-black/85 backdrop-blur-xs border border-white/15 shadow-[0_2px_6px_rgba(0,0,0,0.5)] cursor-pointer ${
                        seatFrameId ? 'mt-4 sm:mt-[18px]' : 'mt-1.5'
                      }`}
                    >
                      {isSeatMicMuted ? (
                        <MicOff className="w-2.5 h-2.5 text-rose-400 shrink-0" aria-label="Mic muted" />
                      ) : (
                        <Mic className="w-2.5 h-2.5 text-emerald-400 shrink-0" aria-label="Mic open" />
                      )}
                      <span className="truncate min-w-0 text-[9px] sm:text-[10px] font-bold leading-tight text-white">
                        {seat.occupiedBy}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Hapi VIP Ride / Entry Ribbon Notification */}
        <AnimatePresence>
          {entryRibbon && (
            <motion.div
              key={entryRibbon.key}
              initial={{ x: -240, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 260, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 20 }}
              className="mx-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-violet-600/90 via-fuchsia-600/85 to-amber-500/90 border border-amber-200/75 shadow-lg inline-flex items-center gap-2 text-xs font-extrabold text-white"
            >
              <span>🏎️</span>
              <MehfilLevelBadge level={entryRibbon.level} compact />
              <span className="truncate max-w-[160px]">{entryRibbon.name}</span>
              <span className="text-amber-100 font-semibold">entered the party</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hapi Translucent Room Chat Feed (Fixed Fit — No Scrolling) */}
        <div className="flex-1 min-h-0 overflow-hidden px-2 sm:px-3 py-1 space-y-1.5 pr-14 sm:pr-3 max-w-xl flex flex-col justify-end">
          {chatList
            .filter((msg) => !user.blockedUsers?.includes(msg.sender) && !user.blockedUsers?.includes(msg.senderId || ''))
            .map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl px-3 py-1.5 text-xs max-w-[94%] leading-relaxed backdrop-blur-xs ${
                  msg.tag === 'Announcement'
                    ? 'bg-amber-500/20 border border-amber-400/35 text-amber-100'
                    : msg.tag === 'Gift'
                      ? 'bg-gradient-to-r from-violet-600/45 via-fuchsia-500/35 to-amber-500/30 border border-amber-300/45 text-white shadow-sm font-medium'
                      : msg.tag === 'PK'
                        ? 'bg-gradient-to-r from-sky-600/35 to-rose-600/30 border border-sky-300/40 text-white font-semibold'
                        : msg.isSystem
                          ? 'bg-black/40 border border-white/10 text-violet-100'
                          : `${activeTheme.chatBubbleStyle || 'bg-black/45 border-white/10 text-white'} border`
                }`}
              >
                {msg.tag === 'Announcement' && (
                  <span className="font-extrabold text-amber-300 mr-1.5">📢 Notice:</span>
                )}
                {!msg.isSystem && (
                  <button
                    type="button"
                    onClick={() => {
                      const isSelfChat = msg.sender === myName;
                      const chatSenderProfile = !isSelfChat
                        ? managedUsers.find(
                            (u) =>
                              (msg.senderId && (u.uid === msg.senderId || u.userId === msg.senderId)) ||
                              u.name === msg.sender
                          )
                        : undefined;
                      const numericChatId =
                        msg.senderId && /^\d{6,10}$/.test(msg.senderId) ? msg.senderId : undefined;
                      const uidChatId =
                        msg.senderId && !/^\d{6,10}$/.test(msg.senderId) ? msg.senderId : undefined;
                      openUserProfile({
                        uid: isSelfChat ? firebaseUser?.uid : chatSenderProfile?.uid || uidChatId,
                        userId: isSelfChat ? user.userId : numericChatId || chatSenderProfile?.userId,
                        name: msg.sender,
                        avatarUrl: isSelfChat ? myAvatar || msg.senderAvatar : msg.senderAvatar,
                        frameId: isSelfChat ? user.equippedFrame : chatSenderProfile?.equippedFrame || null,
                        level: isSelfChat ? user.level : chatSenderProfile?.level ?? msg.level,
                        gender: isSelfChat ? user.gender : msg.senderGender,
                        vipLevel: isSelfChat ? user.vipLevel : chatSenderProfile?.vipLevel,
                        svipLevel: isSelfChat ? myDisplaySvipLevel : msg.senderSvipLevel ?? chatSenderProfile?.svipLevel ?? 0,
                        isOwner: isSelfChat ? isVerifiedSelfOwner : Boolean(msg.isOwner || chatSenderProfile?.isOwner),
                        isOfficial: isSelfChat ? user.isOfficial : Boolean(msg.isOfficial || chatSenderProfile?.isOfficial),
                        isOfficialHost: isSelfChat ? user.isOfficialHost : chatSenderProfile?.isOfficialHost,
                        isOfficialReseller: isSelfChat ? user.isOfficialReseller : chatSenderProfile?.isOfficialReseller,
                      });
                    }}
                    className="inline-flex flex-wrap items-center gap-1 mr-1.5 align-middle text-left hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <MehfilLevelBadge level={msg.level} compact />
                    {(() => {
                      const chatDp = msg.sender === myName ? myAvatar || (user.isMysteryUser ? undefined : msg.senderAvatar) : msg.senderAvatar;
                      return chatDp ? (
                        <img
                          src={chatDp}
                          alt={msg.sender}
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 rounded-full object-cover border border-amber-300/70 inline-block"
                        />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-violet-600 text-white text-[9px] font-bold inline-flex items-center justify-center border border-white/30">
                          {msg.sender.slice(0, 1).toUpperCase()}
                        </span>
                      );
                    })()}
                    <RoleBadges isOwner={msg.isOwner} isOfficial={msg.isOfficial} dark compact />
                    {(() => {
                      const chatSvip =
                        msg.sender === myName
                          ? myDisplaySvipLevel
                          : msg.senderSvipLevel ??
                            managedUsers.find(
                              (u) =>
                                (msg.senderId && u.userId === msg.senderId) ||
                                u.name === msg.sender
                            )?.svipLevel ??
                            0;
                      const goldenCls = getGoldenNameClass(chatSvip, 'dark');
                      return (
                        <span className="font-bold inline-flex flex-wrap items-center gap-1">
                          <span className={goldenCls || 'text-cyan-300'}>{msg.sender}</span>
                          <GenderTag gender={msg.sender === myName ? user.gender : msg.senderGender} />
                          <span className="text-cyan-300">:</span>
                        </span>
                      );
                    })()}
                  </button>
                )}
                <span>{msg.text}</span>
              </div>
            ))}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Floating Hearts Fountain on Right Side */}
      <div className="pointer-events-none fixed right-5 bottom-28 z-30 w-16 h-52 overflow-visible">
        <AnimatePresence>
          {floatingHearts.map((heart) => (
            <motion.div
              key={heart.id}
              initial={{ opacity: 0.95, y: 0, x: 0, scale: 0.6 }}
              animate={{
                opacity: [1, 1, 0],
                y: -175,
                x: [0, heart.xOffset, -heart.xOffset * 0.5],
                scale: [0.65, 1.25, 0.95],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              className="absolute bottom-0 right-2"
            >
              <Heart
                className="w-6 h-6 drop-shadow-lg"
                style={{ color: heart.color, fill: heart.color }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 4s Floating Quick-Combo Button after sending a gift */}
      <AnimatePresence>
        {comboVisible && lastSentGift && (
          <motion.button
            type="button"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [1, 1.08, 1], opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={() => {
              const comboTotal = lastSentGift.gift.price * lastSentGift.qty;
              if (user.coins < comboTotal) {
                showToast(`Coins kam hain! Need ${comboTotal.toLocaleString()} Coins`);
                return;
              }
              const targetName = lastSentGift.recipient;
              const matchedSeat = seats.find((s) => s.occupiedBy === targetName);
              const targetUid =
                targetName === hostDisplay ? activeRoom.hostUid : matchedSeat?.occupiedByUid;
              void sendGiftTransaction({
                giftName: lastSentGift.gift.name,
                quantity: lastSentGift.qty,
                roomId: activeRoom.roomId,
                roomName: roomSettings.roomName,
                isRocket: lastSentGift.gift.specialScene === 'rocket',
                targets: [{ uid: targetUid, name: targetName, perTargetCoins: comboTotal }],
              }).then((res) => {
                if (!res.ok) return;
                void handleTriggerGiftAnimation(
                  lastSentGift.gift,
                  lastSentGift.qty,
                  false,
                  { isRain: lastSentGift.isRain, isBlast: lastSentGift.isBlast },
                  targetName
                );
              });
            }}
            className="fixed right-16 bottom-24 sm:bottom-28 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-rose-600 border-2 border-white shadow-[0_0_24px_rgba(251,191,36,0.9)] flex flex-col items-center justify-center text-white active:scale-90 transition-transform"
          >
            <span className="text-lg leading-none">{lastSentGift.gift.icon}</span>
            <span className="text-[10px] font-black tracking-tight leading-tight mt-0.5">
              x{comboCount}
            </span>
            <span className="text-[8px] font-extrabold uppercase tracking-wider text-amber-100">
              Combo
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Right Side Floating Action Buttons: Clean Hapi Style Activity Box with 4 Dots */}
      <div className="absolute right-3 bottom-24 sm:bottom-28 flex flex-col items-center gap-2 z-35 pointer-events-auto">
        <button
          type="button"
          onClick={() => setShowActivityModal(true)}
          className="w-14 py-2.5 rounded-2xl bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 border-2 border-white/90 shadow-[0_0_20px_rgba(251,191,36,0.8)] hover:scale-105 flex flex-col items-center gap-1 transition-transform group"
        >
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-lg shadow-inner">
            😊
          </div>
          <span className="text-[10px] font-black text-white tracking-tight leading-none uppercase drop-shadow">
            Activity
          </span>
          {/* 4 Pagination Dots matching Hapi screenshot */}
          <div className="flex items-center gap-0.5 mt-0.5">
            <span className="w-1 h-1 rounded-full bg-white opacity-100" />
            <span className="w-1 h-1 rounded-full bg-white opacity-60" />
            <span className="w-1 h-1 rounded-full bg-white opacity-60" />
            <span className="w-1 h-1 rounded-full bg-white opacity-60" />
          </div>
        </button>

        <div className="flex flex-col gap-1.5 w-11">
          <button
            type="button"
            onClick={() => setShowRocketBoard(true)}
            className="w-11 py-1.5 rounded-2xl bg-gradient-to-b from-amber-500/30 to-orange-600/25 backdrop-blur-md border border-amber-400/50 hover:brightness-110 flex flex-col items-center gap-0.5 transition-all shadow-lg"
          >
            <Rocket className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[9px] font-extrabold text-amber-200">PK/Game</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVoiceEffects(true)}
            className={`w-11 py-1.5 rounded-2xl backdrop-blur-md border flex flex-col items-center gap-0.5 transition-all shadow-lg ${
              voicePreset !== 'original'
                ? 'bg-emerald-500/30 border-emerald-300/60 text-emerald-100'
                : 'bg-slate-950/90 border-white/15 hover:bg-white/20 text-emerald-100'
            }`}
          >
            <AudioLines className="w-3.5 h-3.5 text-emerald-300" />
            <span className="text-[9px] font-bold">
              {voicePreset !== 'original' ? 'FX' : 'Voice'}
            </span>
          </button>
        </div>
      </div>

      {/* Room Bottom Controls + Say Hi Bar - Theme Matching Dock */}
      <div className={`shrink-0 relative z-40 w-full bg-slate-950/90 backdrop-blur-xl border-t ${activeTheme.micSeatBorder || 'border-emerald-400/20'} px-2 sm:px-4 pt-1.5 pb-2 sm:pb-2.5 pb-safe shadow-2xl space-y-1.5`}>
        {/* Quick Say Hi Chip */}
        <div className="max-w-3xl w-full mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {['Say Hi 👋', 'Nice voice! 🎤', 'Welcome! 🌹', 'PK Go! ⚔️'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendQuickChatText(chip)}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-white whitespace-nowrap shrink-0 transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSendChat}
          className="max-w-3xl w-full mx-auto flex items-center gap-1 sm:gap-2"
        >
          {/* Say Hi Input Box */}
          <div className="flex-1 flex items-center gap-1.5 bg-white/10 hover:bg-white/15 focus-within:bg-white/15 border border-white/20 focus-within:border-amber-300/70 rounded-2xl px-2.5 sm:px-3 h-10 sm:h-11 min-w-0 transition-colors">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Say Hi..."
              className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-white/60 focus:outline-none"
            />
            {chatInput.trim() && (
              <button
                type="submit"
                aria-label="Send message"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold flex items-center justify-center shrink-0 shadow transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mic On / Off Button */}
          <button
            type="button"
            onClick={handleToggleSpeakerMute}
            aria-label={myMuted ? 'Unmute my mic' : 'Mute my mic'}
            title={myMuted ? 'Unmute my mic' : 'Mute my mic'}
            className={`w-9 h-10 sm:w-10 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
              myMuted
                ? 'bg-rose-600/90 text-white shadow'
                : 'bg-white/10 hover:bg-white/20 text-cyan-200 border border-white/15'
            }`}
          >
            {myMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Play Button */}
          <button
            type="button"
            onClick={() => setShowMusicModal(true)}
            aria-label="Room Music Player"
            title="Room Music"
            className={`w-9 h-10 sm:w-10 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
              musicPlaying
                ? 'bg-emerald-500 text-white shadow-emerald-900/50 shadow animate-pulse'
                : 'bg-white/10 hover:bg-white/20 text-emerald-300 border border-white/15'
            }`}
          >
            <Play className={`w-4 h-4 ${musicPlaying ? 'fill-current' : ''}`} />
          </button>

          {/* Emoji Button */}
          <button
            type="button"
            onClick={() => setShowEmojiPanel(true)}
            aria-label="Open Emoji Panel"
            title="Emoji"
            className="w-9 h-10 sm:w-10 sm:h-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 transition-colors"
          >
            <Smile className="w-4 h-4 text-amber-300" />
          </button>

          {/* Theme-styled Gift Box Button */}
          <button
            type="button"
            onClick={() => {
              setGiftRecipientName(hostDisplay);
              setGiftInitialTab('gifts');
              setShowGiftPanel(true);
            }}
            aria-label="Open Gift Panel"
            title="Send Gift"
            className={`w-11 h-10 sm:w-12 sm:h-11 rounded-2xl ${
              activeTheme.giftBtnStyle ||
              'bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white shadow-fuchsia-500/35 border-amber-200/60'
            } hover:brightness-110 flex items-center justify-center shrink-0 shadow-lg border transition-all animate-neon-glow`}
          >
            <Gift className="w-5 h-5" />
          </button>

          {/* Floating Heart Tap Button */}
          <button
            type="button"
            onClick={handleSpawnHeart}
            aria-label="Send Heart"
            title="Send Floating Heart"
            className="w-9 h-10 sm:w-10 sm:h-11 rounded-2xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0 active:scale-90 transition-all"
          >
            <Heart className="w-4 h-4 fill-rose-400 text-rose-300" />
          </button>

          {/* Room Mute Toggle Button */}
          <button
            type="button"
            onClick={handleToggleRoomMute}
            aria-label={roomMuted ? 'Unmute room voice' : 'Mute room voice'}
            title={roomMuted ? 'Unmute room voice' : 'Mute room voice'}
            className={`w-9 h-10 sm:w-10 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
              roomMuted
                ? 'bg-amber-500 text-slate-950 shadow font-bold'
                : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
            }`}
          >
            {roomMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* More / Toolbox Button */}
          <button
            type="button"
            onClick={() => setShowToolbox(true)}
            aria-label="More Room Tools"
            title="More"
            className="w-9 h-10 sm:w-10 sm:h-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 transition-colors"
          >
            <LayoutGrid className="w-4 h-4 text-violet-200" />
          </button>
        </form>
      </div>

      {/* Live Emoji Panel */}
      <EmojiPanelModal
        open={showEmojiPanel}
        onClose={() => setShowEmojiPanel(false)}
        onSelectEmoji={handleSelectEmoji}
      />

      {/* Hapi Gift Panel with Interactive Seat Recipient Selector */}
      <GiftPanelModal
        open={showGiftPanel}
        initialTab={giftInitialTab}
        recipientName={giftRecipientName || hostDisplay}
        hostName={hostDisplay}
        hostUid={activeRoom.hostUid}
        hostAvatar={activeHostAvatar}
        seatedSpeakers={seats
          .filter((s) => Boolean(s.occupiedBy))
          .map((s) => ({
            seatIndex: s.index,
            name: s.occupiedBy!,
            uid: s.occupiedByUid,
            avatar: s.occupiedBy === myName ? myAvatar || (user.isMysteryUser ? undefined : s.avatar) : s.avatar,
          }))}
        onClose={() => setShowGiftPanel(false)}
        onTriggerAnimation={handleTriggerGiftAnimation}
        onOpenRocketBoard={() => setShowRocketBoard(true)}
        onOpenWallet={() => {
          setShowGiftPanel(false);
          leaveRoom();
          setActiveTab('me');
          openSubPage('wallet');
        }}
        onOpenSvip={() => {
          setShowGiftPanel(false);
          leaveRoom();
          setActiveTab('me');
          openSubPage('svip');
        }}
      />

      {/* Room Rocket Price List & Top Gifter Rocket Board Modal */}
      <RocketBoardModal
        open={showRocketBoard}
        recipientName={hostDisplay}
        recipientUid={activeRoom.hostUid}
        roomName={roomSettings.roomName}
        onClose={() => setShowRocketBoard(false)}
        onOpenWallet={() => {
          leaveRoom();
          setActiveTab('me');
          openSubPage('wallet');
        }}
      />

      {/* Room Toolbox (Lucky Games, Party Game, Tools) */}
      <RoomToolboxModal
        open={showToolbox}
        onClose={() => setShowToolbox(false)}
        onToolAction={handleToolAction}
        onGameSelect={handleGameSelect}
      />

      {/* Room Settings Modal */}
      <RoomSettingsModal
        open={showSettings}
        hostName={hostDisplay}
        hostId={activeRoom.roomId}
        roomAvatar={activeRoomCover}
        onChangeRoomAvatar={
          isMyHostedRoom
            ? (url) => updateRoomDetails(activeRoom.roomId, { roomAvatar: url })
            : undefined
        }
        settings={roomSettings}
        onUpdate={handleSettingsUpdate}
        onClose={() => setShowSettings(false)}
      />

      {/* Fullscreen Gift Animation Overlay */}
      <FullscreenGiftOverlay
        gift={activeGiftOverlay}
        muted={roomMuted}
        onClose={() => setActiveGiftOverlay(null)}
      />

      {/* Fullscreen 3D Grand Entry Effect */}
      <GrandEntryOverlay
        open={showGrandEntry && !user.isMysteryUser}
        userName={myName}
        userId={user.isMysteryUser ? '000000' : user.userId}
        avatarUrl={myAvatar || ''}
        frameId={user.isMysteryUser ? null : user.equippedFrame}
        vehicleId={user.isMysteryUser ? null : user.equippedVehicle}
        entryId={user.isMysteryUser ? null : user.equippedEntry}
        level={user.level}
        isOwner={user.isMysteryUser ? false : isVerifiedSelfOwner}
        isOfficial={user.isMysteryUser ? false : user.isOfficial}
        muted={roomMuted}
        onClose={() => setShowGrandEntry(false)}
      />

      {/* Fullscreen Golden Rocket Launch & Top Gifter Broadcast */}
      <RocketOverlay
        broadcast={activeRocketBroadcast}
        muted={roomMuted}
        onClose={clearRocketBroadcast}
      />

      {/* Activity Mini-Modal */}
      {showActivityModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowActivityModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-slate-900 text-white border border-teal-500/30 rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-400" />
                <span>Live Room Activity</span>
              </h3>
              <button onClick={() => setShowActivityModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-teal-300/80 font-bold">
                  Room Gifts Value
                </div>
                <div className="text-base font-extrabold text-amber-300 font-mono mt-0.5">
                  {roomBeans.toLocaleString()} Coins
                </div>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-teal-300/80 font-bold">
                  PK Battle Status
                </div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  {pkState.active
                    ? `${Math.floor(pkState.secondsLeft / 60)}:${String(pkState.secondsLeft % 60).padStart(2, '0')} Live`
                    : 'Standby'}
                </div>
              </div>
            </div>

            {hostTimerEnabled ? (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-teal-200">Host 3-Hour Session ($1.00)</span>
                  <span className="font-mono font-bold text-amber-300">
                    {Math.min(100, Math.round(((user.hostRoomSeconds || 0) / HOST_REWARD_SECONDS) * 100))}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all"
                    style={{
                      width: `${Math.min(100, Math.round(((user.hostRoomSeconds || 0) / HOST_REWARD_SECONDS) * 100))}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-teal-200/80 flex items-center justify-between">
                  <span>
                    {Math.floor((user.hostRoomSeconds || 0) / 60)} / {HOST_REWARD_SECONDS / 60} mins
                  </span>
                  <span>
                    {topGifter ? `Top: ${topGifter.name}` : 'No Top Gifter Yet'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-teal-200">Host Commission Mode Active</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    3-Hour Sitting Timer disabled by Admin · Hosts earn 70% Gifts
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px] shrink-0">
                  70% Share
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowActivityModal(false);
                  if (!pkState.active) handleTogglePK();
                }}
                className="h-10 rounded-xl bg-gradient-to-r from-sky-500 to-rose-600 text-white text-xs font-bold"
              >
                {pkState.active ? 'PK Active' : 'Start PK Battle'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowActivityModal(false);
                  setGiftInitialTab('lucky');
                  setShowGiftPanel(true);
                }}
                className="h-10 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
              >
                Send Lucky Gift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room Music Player Mini-Modal (Real Ambient Tracks) */}
      {showMusicModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowMusicModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-slate-900 text-white border border-teal-500/30 rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Music className="w-4 h-4 text-teal-400" />
                <span>Room Music Player</span>
              </h3>
              <button onClick={() => setShowMusicModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2">
              {ROOM_MUSIC_TRACKS.map((track) => {
                const selected = track.id === musicTrack;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setMusicTrack(track.id);
                      if (musicPlaying) {
                        startRoomAmbientMusic(track.id, musicVolume);
                      }
                    }}
                    className={`w-full text-left p-3 rounded-2xl border transition-colors ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold">{track.title}</div>
                    <div className="text-[10px] text-emerald-200/75">{track.subtitle}</div>
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>Background Volume</span>
                <span className="font-mono font-bold text-emerald-300">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={musicVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMusicVolume(v);
                  updateRoomAmbientMusicVolume(v);
                }}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  const next = !musicPlaying;
                  setMusicPlaying(next);
                  if (next) {
                    startRoomAmbientMusic(musicTrack, musicVolume);
                    showToast('🎵 Room Background Music Started');
                  } else {
                    stopRoomAmbientMusic();
                    showToast('Room Music Paused');
                  }
                }}
                className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-500 text-xs font-bold"
              >
                {musicPlaying ? 'Pause Room Music' : 'Play Selected Track'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voice Effects & Room Soundboard SFX Modal */}
      <VoiceEffectsModal
        open={showVoiceEffects}
        activePreset={voicePreset}
        effectIntensity={voiceIntensity}
        micMonitorOn={micMonitorOn}
        myMuted={myMuted}
        onSelectPreset={handleSelectVoicePreset}
        onChangeIntensity={handleChangeVoiceIntensity}
        onToggleMonitor={handleToggleMicMonitor}
        onPlaySfx={handlePlayRoomSfx}
        onClose={() => setShowVoiceEffects(false)}
      />

      {/* My Themes Gallery Modal */}
      <MyThemesModal
        open={showMyThemesModal}
        activeThemeId={roomSettings.themeId}
        onSelectTheme={(tId) => {
          setRoomSettings((prev) => ({ ...prev, themeId: tId }));
        }}
        onClose={() => setShowMyThemesModal(false)}
      />

      {/* Lucky Games: Triple Seven Classic Slot or Greedy Baby (Fixed Single Screen, Zero Scroll) */}
      {activeGameName &&
        (activeGameName.toLowerCase().includes('triple') || activeGameName.includes('777') ? (
          <TripleSevenSlotGame
            onClose={() => setActiveGameName(null)}
            onRoundComplete={(gLabel, summary) => {
              const msg: RoomChatMessage = {
                id: `gm-${Date.now()}`,
                sender: 'Game',
                level: 0,
                text: `${myName} played ${gLabel}: ${summary}`,
                isSystem: true,
              };
              setChatList((prev) => [...prev, msg]);
              sendRoomWsEvent({ type: 'room:chat', roomId: activeRoom.roomId, msg });
              publishLiveKitJson(msg);
            }}
            onNeedCoins={() => {
              setActiveGameName(null);
              leaveRoom();
              setActiveTab('me');
              openSubPage('wallet');
            }}
          />
        ) : (
          <div className="fixed inset-0 z-[80] h-dvh w-full overflow-hidden bg-[#0a2f82]">
            <PlayableGamesSuite
              initialGame="greedy-baby"
              dark
              onClose={() => setActiveGameName(null)}
              onRoundComplete={(gLabel, summary) => {
                const msg: RoomChatMessage = {
                  id: `gm-${Date.now()}`,
                  sender: 'Game',
                  level: 0,
                  text: `${myName} played ${gLabel}: ${summary}`,
                  isSystem: true,
                };
                setChatList((prev) => [...prev, msg]);
                sendRoomWsEvent({ type: 'room:chat', roomId: activeRoom.roomId, msg });
                publishLiveKitJson(msg);
              }}
              onNeedCoins={() => {
                setActiveGameName(null);
                leaveRoom();
                setActiveTab('me');
                openSubPage('wallet');
              }}
            />
          </div>
        ))}

      {/* Unified global profile modal handles room profile visits without leaving the room */}

      {/* Safety Report Modal */}
      {reportTarget && (
        <ReportModal
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          roomTitle={activeRoom.title}
          isOpen={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
};

import type { AudioProcessorOptions, Track, TrackProcessor } from 'livekit-client';

export type VoiceEffectPresetId =
  | 'original'
  | 'ktv'
  | 'studio'
  | 'concert'
  | 'deep'
  | 'baby'
  | 'robot'
  | 'radio';

export interface VoiceEffectPreset {
  id: VoiceEffectPresetId;
  name: string;
  urduLabel: string;
  icon: string;
  badge: string;
  description: string;
  accent: string;
}

export const VOICE_EFFECT_PRESETS: VoiceEffectPreset[] = [
  {
    id: 'original',
    name: 'Original HD',
    urduLabel: 'اصل آواز',
    icon: '🎙️',
    badge: 'HD',
    description: 'Clean natural voice with gentle noise filter',
    accent: 'from-emerald-500/25 to-teal-500/20 border-emerald-400/40',
  },
  {
    id: 'ktv',
    name: 'KTV Echo',
    urduLabel: 'کے ٹی وی ایکو',
    icon: '🎤',
    badge: 'SING',
    description: 'Warm singing echo + room reverb like Hapi KTV',
    accent: 'from-amber-500/25 to-orange-500/20 border-amber-400/45',
  },
  {
    id: 'studio',
    name: 'Studio Pro',
    urduLabel: 'اسٹوڈیو پرو',
    icon: '🎧',
    badge: 'PRO',
    description: 'Broadcast clarity, warm bass & crisp vocals',
    accent: 'from-cyan-500/25 to-sky-500/20 border-cyan-400/45',
  },
  {
    id: 'concert',
    name: 'Concert Hall',
    urduLabel: 'کنسرٹ ہال',
    icon: '🏟️',
    badge: 'HALL',
    description: 'Deep stadium reverb for poetry, naat & singing',
    accent: 'from-violet-500/25 to-fuchsia-500/20 border-violet-400/45',
  },
  {
    id: 'deep',
    name: 'Deep Bass',
    urduLabel: 'بھاری آواز',
    icon: '🦁',
    badge: 'BASS',
    description: 'Heavy low pitch & rich boss resonance',
    accent: 'from-rose-500/25 to-amber-500/20 border-rose-400/45',
  },
  {
    id: 'baby',
    name: 'Cute Voice',
    urduLabel: 'کیوٹ آواز',
    icon: '🐱',
    badge: 'HIGH',
    description: 'Playful high pitch & bright cartoon tone',
    accent: 'from-pink-500/25 to-rose-400/20 border-pink-400/45',
  },
  {
    id: 'robot',
    name: 'Cyber Robot',
    urduLabel: 'روبوٹ آواز',
    icon: '🤖',
    badge: 'FX',
    description: 'Futuristic metallic sci-fi modulator',
    accent: 'from-indigo-500/25 to-cyan-500/20 border-indigo-400/45',
  },
  {
    id: 'radio',
    name: 'FM Radio',
    urduLabel: 'ریڈیو / میگافون',
    icon: '📻',
    badge: 'LIVE',
    description: 'Classic DJ radio announcer megaphone warmth',
    accent: 'from-yellow-500/25 to-amber-500/20 border-yellow-400/45',
  },
];

export type RoomSfxId =
  | 'applause'
  | 'cheer'
  | 'airhorn'
  | 'drum'
  | 'horn'
  | 'kiss'
  | 'laugh'
  | 'sad';

export interface RoomSfxItem {
  id: RoomSfxId;
  label: string;
  urdu: string;
  emoji: string;
  color: string;
}

export const ROOM_SFX_ITEMS: RoomSfxItem[] = [
  { id: 'applause', label: 'Applause', urdu: 'تالیاں', emoji: '👏', color: 'from-emerald-500/25 to-teal-500/20 border-emerald-400/40' },
  { id: 'cheer', label: 'Victory Cheer', urdu: 'جشن', emoji: '🎉', color: 'from-amber-500/25 to-yellow-500/20 border-amber-400/45' },
  { id: 'airhorn', label: 'DJ Airhorn', urdu: 'ڈی جے ہارن', emoji: '🔥', color: 'from-rose-500/25 to-orange-500/20 border-rose-400/45' },
  { id: 'drum', label: 'Drum Roll', urdu: 'ڈھول / ڈرم', emoji: '🥁', color: 'from-orange-500/25 to-amber-500/20 border-orange-400/45' },
  { id: 'horn', label: 'Royal Fanfare', urdu: 'شاہی بگل', emoji: '👑', color: 'from-yellow-500/25 to-amber-600/20 border-yellow-400/45' },
  { id: 'kiss', label: 'Flying Kiss', urdu: 'فلائنگ کس', emoji: '💋', color: 'from-pink-500/25 to-rose-500/20 border-pink-400/45' },
  { id: 'laugh', label: 'Funny Laugh', urdu: 'ہنسی', emoji: '😂', color: 'from-sky-500/25 to-cyan-500/20 border-sky-400/45' },
  { id: 'sad', label: 'Oh No!', urdu: 'اوہ نو', emoji: '💔', color: 'from-slate-500/25 to-indigo-500/20 border-slate-400/40' },
];

export type RoomMusicTrackId = 'aurora' | 'lofi' | 'party';

export interface RoomMusicTrack {
  id: RoomMusicTrackId;
  title: string;
  subtitle: string;
}

export const ROOM_MUSIC_TRACKS: RoomMusicTrack[] = [
  { id: 'aurora', title: 'Northern Lights Chill', subtitle: 'Soft atmospheric night sky synth pad' },
  { id: 'lofi', title: 'Mehfil Lo-Fi Lounge', subtitle: 'Warm relaxed chords for late night voice chat' },
  { id: 'party', title: 'Hapi Party Pulse', subtitle: 'Upbeat room groove for PK battles & games' },
];

function createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * durationSec));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}

function createSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

interface ActiveDspGraph {
  cleanup: () => void;
  applyPreset: (preset: VoiceEffectPresetId, wetMix: number) => void;
  setMonitorGain: (on: boolean) => void;
}

function buildVoiceDspGraph(
  ctx: AudioContext,
  sourceNode: AudioNode,
  destinationNode: AudioNode,
  initialPreset: VoiceEffectPresetId,
  initialWet: number,
  initialMonitor: boolean
): ActiveDspGraph {
  // Common conditioning & safety compressor
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 75;

  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 220;
  lowShelf.gain.value = 0;

  const midPresence = ctx.createBiquadFilter();
  midPresence.type = 'peaking';
  midPresence.frequency.value = 2400;
  midPresence.Q.value = 1.2;
  midPresence.gain.value = 0;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 16000;

  const shaper = ctx.createWaveShaper();
  shaper.curve = createSaturationCurve(0);
  shaper.oversample = '2x';

  // Pitch shift dual-delay-line section
  const pitchInput = ctx.createGain();
  const pitchDryGain = ctx.createGain();
  const pitchWetGain = ctx.createGain();
  const pitchMerge = ctx.createGain();

  const delayA = ctx.createDelay(0.25);
  const delayB = ctx.createDelay(0.25);
  const winGainA = ctx.createGain();
  const winGainB = ctx.createGain();
  winGainA.gain.value = 0;
  winGainB.gain.value = 0;

  // 2-phase raised-cosine window + ramp modulators
  const modSamples = 4096;
  const modRate = ctx.sampleRate;
  const rampBufUp = ctx.createBuffer(1, modSamples, modRate);
  const rampBufDown = ctx.createBuffer(1, modSamples, modRate);
  const winBufA = ctx.createBuffer(1, modSamples, modRate);
  const winBufB = ctx.createBuffer(1, modSamples, modRate);
  const rUp = rampBufUp.getChannelData(0);
  const rDown = rampBufDown.getChannelData(0);
  const wA = winBufA.getChannelData(0);
  const wB = winBufB.getChannelData(0);
  const maxDelayWindow = 0.065;
  for (let i = 0; i < modSamples; i++) {
    const pA = i / modSamples;
    const pB = (pA + 0.5) % 1;
    rUp[i] = pA * maxDelayWindow;
    rDown[i] = (1 - pA) * maxDelayWindow;
    wA[i] = 0.5 * (1 - Math.cos(2 * Math.PI * pA));
    wB[i] = 0.5 * (1 - Math.cos(2 * Math.PI * pB));
  }

  // Offset rampB by 0.5 cycle
  const rampBufUpB = ctx.createBuffer(1, modSamples, modRate);
  const rampBufDownB = ctx.createBuffer(1, modSamples, modRate);
  const rUpB = rampBufUpB.getChannelData(0);
  const rDownB = rampBufDownB.getChannelData(0);
  for (let i = 0; i < modSamples; i++) {
    const pB = (i / modSamples + 0.5) % 1;
    rUpB[i] = pB * maxDelayWindow;
    rDownB[i] = (1 - pB) * maxDelayWindow;
  }

  let lfoNodes: AudioBufferSourceNode[] = [];
  const startPitchModulators = (pitchRatio: number) => {
    lfoNodes.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {
        // ignore
      }
    });
    lfoNodes = [];
    if (Math.abs(pitchRatio - 1) < 0.02) {
      pitchDryGain.gain.setTargetAtTime(1, ctx.currentTime, 0.02);
      pitchWetGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      return;
    }
    pitchDryGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    pitchWetGain.gain.setTargetAtTime(1, ctx.currentTime, 0.02);

    const speed = Math.abs(1 - pitchRatio) / maxDelayWindow;
    const playbackRate = (speed * modSamples) / modRate;
    const goingDown = pitchRatio < 1;

    const srcModA = ctx.createBufferSource();
    srcModA.buffer = goingDown ? rampBufUp : rampBufDown;
    srcModA.loop = true;
    srcModA.playbackRate.value = playbackRate;

    const srcModB = ctx.createBufferSource();
    srcModB.buffer = goingDown ? rampBufUpB : rampBufDownB;
    srcModB.loop = true;
    srcModB.playbackRate.value = playbackRate;

    const srcWinA = ctx.createBufferSource();
    srcWinA.buffer = winBufA;
    srcWinA.loop = true;
    srcWinA.playbackRate.value = playbackRate;

    const srcWinB = ctx.createBufferSource();
    srcWinB.buffer = winBufB;
    srcWinB.loop = true;
    srcWinB.playbackRate.value = playbackRate;

    delayA.delayTime.value = 0;
    delayB.delayTime.value = 0;

    srcModA.connect(delayA.delayTime);
    srcModB.connect(delayB.delayTime);
    srcWinA.connect(winGainA.gain);
    srcWinB.connect(winGainB.gain);

    srcModA.start();
    srcModB.start();
    srcWinA.start();
    srcWinB.start();
    lfoNodes = [srcModA, srcModB, srcWinA, srcWinB];
  };

  // Ring modulator for Robot
  const ringGain = ctx.createGain();
  ringGain.gain.value = 1;
  const ringOsc = ctx.createOscillator();
  ringOsc.type = 'sine';
  ringOsc.frequency.value = 58;
  const ringDepth = ctx.createGain();
  ringDepth.gain.value = 0;
  ringOsc.connect(ringDepth);
  ringDepth.connect(ringGain.gain);
  ringOsc.start();

  // Echo & Reverb chain
  const dryBus = ctx.createGain();
  const echoDelay = ctx.createDelay(1.0);
  echoDelay.delayTime.value = 0.18;
  const echoFeedback = ctx.createGain();
  echoFeedback.gain.value = 0;
  const echoWet = ctx.createGain();
  echoWet.gain.value = 0;

  const convolver = ctx.createConvolver();
  convolver.buffer = createImpulseResponse(ctx, 1.9, 2.4);
  const reverbWet = ctx.createGain();
  reverbWet.gain.value = 0;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.18;

  const masterOut = ctx.createGain();
  masterOut.gain.value = 1.05;

  const monitorGain = ctx.createGain();
  monitorGain.gain.value = initialMonitor ? 0.85 : 0;

  // Wire graph
  sourceNode.connect(highpass);
  highpass.connect(lowShelf);
  lowShelf.connect(midPresence);
  midPresence.connect(lowpass);
  lowpass.connect(shaper);
  shaper.connect(pitchInput);

  pitchInput.connect(pitchDryGain);
  pitchDryGain.connect(pitchMerge);

  pitchInput.connect(delayA);
  pitchInput.connect(delayB);
  delayA.connect(winGainA);
  delayB.connect(winGainB);
  winGainA.connect(pitchWetGain);
  winGainB.connect(pitchWetGain);
  pitchWetGain.connect(pitchMerge);

  pitchMerge.connect(ringGain);

  ringGain.connect(dryBus);
  dryBus.connect(compressor);

  ringGain.connect(echoDelay);
  echoDelay.connect(echoFeedback);
  echoFeedback.connect(echoDelay);
  echoDelay.connect(echoWet);
  echoWet.connect(compressor);

  ringGain.connect(convolver);
  convolver.connect(reverbWet);
  reverbWet.connect(compressor);

  compressor.connect(masterOut);
  masterOut.connect(destinationNode);
  masterOut.connect(monitorGain);
  monitorGain.connect(ctx.destination);

  const applyPreset = (preset: VoiceEffectPresetId, wetMix: number) => {
    const t = ctx.currentTime;
    const w = Math.max(0.1, Math.min(1, wetMix));

    // Reset baseline
    highpass.frequency.setTargetAtTime(75, t, 0.02);
    lowShelf.gain.setTargetAtTime(0, t, 0.02);
    midPresence.frequency.setTargetAtTime(2400, t, 0.02);
    midPresence.gain.setTargetAtTime(0, t, 0.02);
    lowpass.frequency.setTargetAtTime(16000, t, 0.02);
    shaper.curve = createSaturationCurve(0);
    ringDepth.gain.setTargetAtTime(0, t, 0.02);
    ringGain.gain.setTargetAtTime(1, t, 0.02);
    echoFeedback.gain.setTargetAtTime(0, t, 0.02);
    echoWet.gain.setTargetAtTime(0, t, 0.02);
    reverbWet.gain.setTargetAtTime(0, t, 0.02);
    dryBus.gain.setTargetAtTime(1, t, 0.02);
    startPitchModulators(1);

    if (preset === 'ktv') {
      lowShelf.gain.setTargetAtTime(3.5, t, 0.02);
      midPresence.gain.setTargetAtTime(4.5, t, 0.02);
      echoDelay.delayTime.setTargetAtTime(0.19, t, 0.02);
      echoFeedback.gain.setTargetAtTime(0.28 * w, t, 0.02);
      echoWet.gain.setTargetAtTime(0.38 * w, t, 0.02);
      reverbWet.gain.setTargetAtTime(0.45 * w, t, 0.02);
    } else if (preset === 'studio') {
      highpass.frequency.setTargetAtTime(95, t, 0.02);
      lowShelf.gain.setTargetAtTime(4.5, t, 0.02);
      midPresence.frequency.setTargetAtTime(3100, t, 0.02);
      midPresence.gain.setTargetAtTime(5.5, t, 0.02);
      reverbWet.gain.setTargetAtTime(0.15 * w, t, 0.02);
    } else if (preset === 'concert') {
      lowShelf.gain.setTargetAtTime(3, t, 0.02);
      midPresence.gain.setTargetAtTime(3, t, 0.02);
      echoDelay.delayTime.setTargetAtTime(0.27, t, 0.02);
      echoFeedback.gain.setTargetAtTime(0.34 * w, t, 0.02);
      echoWet.gain.setTargetAtTime(0.32 * w, t, 0.02);
      reverbWet.gain.setTargetAtTime(0.72 * w, t, 0.02);
      dryBus.gain.setTargetAtTime(0.85, t, 0.02);
    } else if (preset === 'deep') {
      lowShelf.gain.setTargetAtTime(8, t, 0.02);
      lowpass.frequency.setTargetAtTime(4200, t, 0.02);
      startPitchModulators(0.74);
      reverbWet.gain.setTargetAtTime(0.18 * w, t, 0.02);
    } else if (preset === 'baby') {
      highpass.frequency.setTargetAtTime(180, t, 0.02);
      midPresence.frequency.setTargetAtTime(3600, t, 0.02);
      midPresence.gain.setTargetAtTime(5, t, 0.02);
      startPitchModulators(1.38);
      reverbWet.gain.setTargetAtTime(0.12 * w, t, 0.02);
    } else if (preset === 'robot') {
      ringOsc.frequency.setTargetAtTime(56, t, 0.02);
      ringGain.gain.setTargetAtTime(0.65, t, 0.02);
      ringDepth.gain.setTargetAtTime(0.65, t, 0.02);
      shaper.curve = createSaturationCurve(18 * w);
      echoDelay.delayTime.setTargetAtTime(0.032, t, 0.02);
      echoFeedback.gain.setTargetAtTime(0.38, t, 0.02);
      echoWet.gain.setTargetAtTime(0.35 * w, t, 0.02);
    } else if (preset === 'radio') {
      highpass.frequency.setTargetAtTime(420, t, 0.02);
      lowpass.frequency.setTargetAtTime(2800, t, 0.02);
      midPresence.frequency.setTargetAtTime(1500, t, 0.02);
      midPresence.gain.setTargetAtTime(8, t, 0.02);
      shaper.curve = createSaturationCurve(12 * w);
    }
  };

  applyPreset(initialPreset, initialWet);

  return {
    applyPreset,
    setMonitorGain: (on: boolean) => {
      monitorGain.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.03);
    },
    cleanup: () => {
      lfoNodes.forEach((n) => {
        try {
          n.stop();
          n.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        ringOsc.stop();
      } catch {
        // ignore
      }
      try {
        sourceNode.disconnect();
        masterOut.disconnect();
        monitorGain.disconnect();
      } catch {
        // ignore
      }
    },
  };
}

export class LiveKitVoiceEffectsProcessor
  implements TrackProcessor<Track.Kind.Audio, AudioProcessorOptions>
{
  name = 'mehfil-voice-fx';
  processedTrack?: MediaStreamTrack;
  private preset: VoiceEffectPresetId = 'original';
  private wetMix = 0.7;
  private monitorEnabled = false;
  private graph: ActiveDspGraph | null = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;

  constructor(initialPreset: VoiceEffectPresetId = 'original', initialWet = 0.7) {
    this.preset = initialPreset;
    this.wetMix = initialWet;
  }

  async init(opts: AudioProcessorOptions): Promise<void> {
    await this.setup(opts);
  }

  async restart(opts: AudioProcessorOptions): Promise<void> {
    await this.destroy();
    await this.setup(opts);
  }

  private async setup(opts: AudioProcessorOptions): Promise<void> {
    const ctx = opts.audioContext;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore autoplay warning
      }
    }
    const stream = new MediaStream([opts.track]);
    const src = ctx.createMediaStreamSource(stream);
    const dest = ctx.createMediaStreamDestination();
    this.destNode = dest;
    this.graph = buildVoiceDspGraph(ctx, src, dest, this.preset, this.wetMix, this.monitorEnabled);
    this.processedTrack = dest.stream.getAudioTracks()[0];
  }

  setPreset(preset: VoiceEffectPresetId, wetMix = this.wetMix): void {
    this.preset = preset;
    this.wetMix = wetMix;
    this.graph?.applyPreset(preset, wetMix);
  }

  setMonitorEnabled(on: boolean): void {
    this.monitorEnabled = on;
    this.graph?.setMonitorGain(on);
  }

  async destroy(): Promise<void> {
    this.graph?.cleanup();
    this.graph = null;
    this.destNode?.disconnect();
    this.destNode = null;
    this.processedTrack = undefined;
  }
}

// Standalone Local Mic Monitor (used when LiveKit isn't configured or user tests Voice FX offline)
let standaloneCtx: AudioContext | null = null;
let standaloneStream: MediaStream | null = null;
let standaloneGraph: ActiveDspGraph | null = null;

export async function startStandaloneVoiceMonitor(
  preset: VoiceEffectPresetId,
  wetMix: number
): Promise<void> {
  stopStandaloneVoiceMonitor();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) throw new Error('Web Audio not supported');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  const sink = ctx.createGain();
  sink.gain.value = 0; // actual ear monitor comes via monitorGain inside graph
  const graph = buildVoiceDspGraph(ctx, src, sink, preset, wetMix, true);
  standaloneCtx = ctx;
  standaloneStream = stream;
  standaloneGraph = graph;
}

export function updateStandaloneVoiceMonitor(preset: VoiceEffectPresetId, wetMix: number): void {
  standaloneGraph?.applyPreset(preset, wetMix);
}

export function stopStandaloneVoiceMonitor(): void {
  standaloneGraph?.cleanup();
  standaloneGraph = null;
  standaloneStream?.getTracks().forEach((t) => t.stop());
  standaloneStream = null;
  if (standaloneCtx) {
    void standaloneCtx.close().catch(() => {});
    standaloneCtx = null;
  }
}

// ==================== ROOM SOUNDBOARD SFX SYNTHESIZER ====================
let sharedSfxCtx: AudioContext | null = null;
function getSfxAudioContext(): AudioContext | null {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedSfxCtx || sharedSfxCtx.state === 'closed') {
    sharedSfxCtx = new AudioCtx();
  }
  if (sharedSfxCtx.state === 'suspended') {
    void sharedSfxCtx.resume().catch(() => {});
  }
  return sharedSfxCtx;
}

export function playRoomSfx(id: RoomSfxId): void {
  const ctx = getSfxAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const playNoiseBurst = (startOffset: number, dur: number, freq: number, gainPeak: number) => {
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now + startOffset);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now + startOffset);
  };

  const playTone = (
    startOffset: number,
    dur: number,
    freqStart: number,
    freqEnd: number,
    type: OscillatorType,
    gainPeak: number
  ) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now + startOffset);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + startOffset + dur);
    }
    g.gain.setValueAtTime(0.001, now + startOffset);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + dur + 0.02);
  };

  if (id === 'applause') {
    for (let i = 0; i < 16; i++) {
      playNoiseBurst(i * 0.095 + Math.random() * 0.03, 0.14, 1400 + Math.random() * 900, 0.28);
    }
  } else if (id === 'cheer') {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      playTone(idx * 0.08, 0.45, f, f * 1.01, 'triangle', 0.22);
    });
    for (let i = 0; i < 8; i++) {
      playNoiseBurst(0.15 + i * 0.1, 0.16, 1800, 0.16);
    }
  } else if (id === 'airhorn') {
    [0, 0.16, 0.34].forEach((offset, i) => {
      const len = i === 2 ? 0.55 : 0.12;
      playTone(offset, len, 466, 462, 'sawtooth', 0.22);
      playTone(offset, len, 622, 618, 'sawtooth', 0.18);
    });
  } else if (id === 'drum') {
    for (let i = 0; i < 10; i++) {
      playTone(i * 0.08, 0.09, 150, 75, 'sine', 0.32);
      playNoiseBurst(i * 0.08, 0.06, 900, 0.18);
    }
    playNoiseBurst(0.84, 0.45, 3500, 0.32);
    playTone(0.84, 0.35, 190, 60, 'triangle', 0.4);
  } else if (id === 'horn') {
    [392, 493.88, 587.33, 783.99].forEach((f, idx) => {
      playTone(idx * 0.11, idx === 3 ? 0.6 : 0.16, f, f, 'sawtooth', 0.14);
    });
  } else if (id === 'kiss') {
    playTone(0, 0.12, 950, 1750, 'sine', 0.24);
    playNoiseBurst(0.12, 0.08, 3200, 0.22);
    playTone(0.22, 0.35, 1318, 1568, 'triangle', 0.18);
  } else if (id === 'laugh') {
    [0, 0.16, 0.32, 0.48, 0.64].forEach((offset, idx) => {
      const f = 540 - idx * 32;
      playTone(offset, 0.13, f, f * 0.82, 'triangle', 0.22);
    });
  } else if (id === 'sad') {
    [
      [0, 392, 370],
      [0.28, 349.23, 330],
      [0.56, 311.13, 277.18],
    ].forEach(([off, f1, f2]) => {
      playTone(off, 0.26, f1, f2, 'sawtooth', 0.13);
    });
  }
}

// ==================== ROOM BACKGROUND MUSIC SYNTH ====================
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicMasterGain: GainNode | null = null;

export function startRoomAmbientMusic(track: RoomMusicTrackId, volume = 0.25): void {
  stopRoomAmbientMusic();
  const ctx = getSfxAudioContext();
  if (!ctx) return;

  const master = ctx.createGain();
  master.gain.value = Math.max(0.05, Math.min(0.6, volume));
  master.connect(ctx.destination);
  musicMasterGain = master;

  const chordsByTrack: Record<RoomMusicTrackId, number[][]> = {
    aurora: [
      [220, 261.63, 329.63, 440],
      [196, 246.94, 293.66, 392],
      [174.61, 220, 261.63, 349.23],
      [164.81, 196, 246.94, 329.63],
    ],
    lofi: [
      [261.63, 311.13, 392, 466.16],
      [233.08, 293.66, 349.23, 440],
      [207.65, 261.63, 311.13, 392],
      [196, 246.94, 293.66, 349.23],
    ],
    party: [
      [293.66, 369.99, 440, 587.33],
      [329.63, 415.3, 493.88, 659.25],
      [246.94, 293.66, 369.99, 493.88],
      [261.63, 329.63, 392, 523.25],
    ],
  };

  let step = 0;
  const playChord = () => {
    if (!musicMasterGain || ctx.state === 'closed') return;
    const chords = chordsByTrack[track];
    const notes = chords[step % chords.length];
    const dur = track === 'party' ? 1.15 : 2.2;
    const now = ctx.currentTime;
    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = track === 'party' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = track === 'party' ? 1800 : 950;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.002, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
    step += 1;
  };

  playChord();
  musicTimer = setInterval(playChord, track === 'party' ? 1200 : 2300);
}

export function updateRoomAmbientMusicVolume(volume: number): void {
  if (musicMasterGain && sharedSfxCtx) {
    musicMasterGain.gain.setTargetAtTime(Math.max(0.05, Math.min(0.6, volume)), sharedSfxCtx.currentTime, 0.05);
  }
}

export function stopRoomAmbientMusic(): void {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (musicMasterGain) {
    try {
      musicMasterGain.disconnect();
    } catch {
      // ignore
    }
    musicMasterGain = null;
  }
}

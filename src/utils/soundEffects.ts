// Web Audio API synthesizer for Mehfil Life luxury sound effects (Entry, Gift, Rocket)

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playEntryFanfare(muted = false, theme?: string) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    if (theme === 'royal-lion' || theme === 'lion-roar') {
      // Deep resonant lion roar + golden brass chord
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.85);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.14, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    } else if (theme === 'super-car' || theme === 'car-smoke') {
      // Luxury V12 engine rev + tire drift screech
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.9);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    } else if (theme === 'phoenix-fire' || theme === 'golden-dragon' || theme === 'dragon-fire') {
      // Blazing fire whoosh + soaring mythical cry
      playTone(ctx, 220, 0, 0.9, 'sawtooth', 0.08);
      playTone(ctx, 330, 0.08, 0.85, 'triangle', 0.09);
      playTone(ctx, 440, 0.16, 0.8, 'sine', 0.07);
    } else if (theme === 'diamond-queen' || theme === 'butterfly-queen' || theme === 'princess-harp') {
      // Sparkling diamond crystal chimes & harp cascade
      [587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.05, 0.65, 'sine', 0.08);
      });
    } else if (theme === 'angel-wings') {
      // Holy celestial chord & heavenly angel glissando
      [440, 554.37, 659.25, 880].forEach((f) => {
        playTone(ctx, f, 0, 1.2, 'sine', 0.06);
      });
      [880, 1108.73, 1318.51].forEach((f, idx) => {
        playTone(ctx, f, 0.2 + idx * 0.08, 0.8, 'triangle', 0.07);
      });
    } else if (theme === 'white-tiger' || theme === 'tiger-roar') {
      // Electric neon tiger roar
      playTone(ctx, 160, 0, 0.8, 'sawtooth', 0.1);
      playTone(ctx, 320, 0.1, 0.7, 'triangle', 0.08);
    } else if (theme === 'golden-eagle' || theme === 'eagle-wings') {
      // Soaring eagle high screech + wind rush
      playTone(ctx, 880, 0, 0.5, 'sine', 0.08);
      playTone(ctx, 1174.66, 0.1, 0.6, 'sine', 0.07);
    } else if (theme === 'ocean-pearl') {
      // Rolling ocean waves & harmonic underwater bell
      playTone(ctx, 130, 0, 1.2, 'triangle', 0.08);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        playTone(ctx, f, 0.15 + idx * 0.08, 0.7, 'sine', 0.07);
      });
    } else if (theme === 'rocket-king') {
      // Rocket thruster launch + fireworks crackle
      playTone(ctx, 80, 0, 1.0, 'sawtooth', 0.1);
      playTone(ctx, 120, 0.2, 0.8, 'sawtooth', 0.08);
      [600, 900, 1200].forEach((f, idx) => {
        playTone(ctx, f, 0.5 + idx * 0.1, 0.4, 'sine', 0.08);
      });
    } else if (theme === 'ice-wolf' || theme === 'ice-storm') {
      // Wolf howl + icy wind gusts
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(440, now + 0.4);
      osc.frequency.linearRampToValueAtTime(330, now + 0.9);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.09, now + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.05);
    }

    // Royal golden entrance arpeggio (C5 - E5 - G5 - B5 - C6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((f, idx) => {
      playTone(ctx, f, 0.08 + idx * 0.085, 0.55, 'triangle', 0.08);
    });
    playTone(ctx, 261.63, 0, 0.9, 'sine', 0.06);
  } catch {
    // ignore audio block
  }
}

/**
 * Synced 5-second looping procedural Web Audio soundtrack for Royal Gold King Entry:
 * - Deep resonant lion roar (sawtooth formant sweep + filtered roar breath)
 * - Driving Punjabi/royal dhol beat (dagga bass thumps + crisp tilli slaps & rolls)
 * - Explosive fire blast (bandpass/lowpass noise burst + sub boom + crackles)
 */
export function playRoyalGoldKingEntryAudio(muted = false): () => void {
  if (muted) return () => {};
  const ctx = getAudioCtx();
  if (!ctx) return () => {};

  let stopped = false;
  let loopTimer: ReturnType<typeof setInterval> | null = null;
  const activeNodes: AudioNode[] = [];
  const activeStoppables: { stop: (when?: number) => void }[] = [];

  const registerStoppable = (node: AudioScheduledSourceNode) => {
    activeStoppables.push(node);
    activeNodes.push(node);
  };

  const makeNoiseBuffer = (durationSec: number) => {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  const scheduleCycle = () => {
    if (stopped) return;
    try {
      const t0 = ctx.currentTime + 0.03;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.95, t0);
      master.connect(ctx.destination);
      activeNodes.push(master);

      // 1) LION ROAR (0.18s -> 2.15s, plus secondary growl at 3.55s)
      const triggerLionRoar = (offset: number, dur: number, peak: number) => {
        const start = t0 + offset;
        // Vocal cord sawtooth formant growl
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const formant = ctx.createBiquadFilter();
        const roarGain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(118, start);
        osc1.frequency.exponentialRampToValueAtTime(165, start + dur * 0.22);
        osc1.frequency.exponentialRampToValueAtTime(84, start + dur * 0.72);
        osc1.frequency.exponentialRampToValueAtTime(58, start + dur);

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(59, start);
        osc2.frequency.exponentialRampToValueAtTime(82, start + dur * 0.24);
        osc2.frequency.exponentialRampToValueAtTime(42, start + dur);

        // Throat rasp vibrato
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(24, start);
        lfoGain.gain.setValueAtTime(18, start);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);

        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(290, start);
        formant.frequency.exponentialRampToValueAtTime(640, start + dur * 0.25);
        formant.frequency.exponentialRampToValueAtTime(210, start + dur);
        formant.Q.setValueAtTime(2.6, start);

        roarGain.gain.setValueAtTime(0.0001, start);
        roarGain.gain.exponentialRampToValueAtTime(peak, start + dur * 0.16);
        roarGain.gain.setValueAtTime(peak * 0.85, start + dur * 0.55);
        roarGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc1.connect(formant);
        osc2.connect(formant);
        formant.connect(roarGain);
        roarGain.connect(master);

        // Roar breath / rasp noise layer
        const breath = ctx.createBufferSource();
        breath.buffer = makeNoiseBuffer(dur);
        const breathFilter = ctx.createBiquadFilter();
        breathFilter.type = 'bandpass';
        breathFilter.frequency.setValueAtTime(460, start);
        breathFilter.frequency.exponentialRampToValueAtTime(980, start + dur * 0.28);
        breathFilter.frequency.exponentialRampToValueAtTime(300, start + dur);
        breathFilter.Q.setValueAtTime(1.8, start);
        const breathGain = ctx.createGain();
        breathGain.gain.setValueAtTime(0.0001, start);
        breathGain.gain.exponentialRampToValueAtTime(peak * 0.82, start + dur * 0.18);
        breathGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        breath.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(master);

        osc1.start(start);
        osc2.start(start);
        lfo.start(start);
        breath.start(start);
        osc1.stop(start + dur + 0.04);
        osc2.stop(start + dur + 0.04);
        lfo.stop(start + dur + 0.04);
        breath.stop(start + dur + 0.04);
        registerStoppable(osc1);
        registerStoppable(osc2);
        registerStoppable(lfo);
        registerStoppable(breath);
      };

      triggerLionRoar(0.18, 1.85, 0.24);
      triggerLionRoar(3.45, 1.15, 0.16);

      // 2) FIRE BLAST (crown impact @ 1.28s + secondary flare @ 3.12s)
      const triggerFireBlast = (offset: number, dur: number, peak: number) => {
        const start = t0 + offset;
        // Sub-bass explosion boom
        const boom = ctx.createOscillator();
        const boomGain = ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(135, start);
        boom.frequency.exponentialRampToValueAtTime(34, start + dur * 0.65);
        boomGain.gain.setValueAtTime(0.0001, start);
        boomGain.gain.exponentialRampToValueAtTime(peak * 1.15, start + 0.03);
        boomGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.72);
        boom.connect(boomGain);
        boomGain.connect(master);
        boom.start(start);
        boom.stop(start + dur * 0.75);
        registerStoppable(boom);

        // Whooshing flame blast noise
        const fire = ctx.createBufferSource();
        fire.buffer = makeNoiseBuffer(dur);
        const fireFilter = ctx.createBiquadFilter();
        fireFilter.type = 'lowpass';
        fireFilter.frequency.setValueAtTime(2200, start);
        fireFilter.frequency.exponentialRampToValueAtTime(360, start + dur);
        const fireGain = ctx.createGain();
        fireGain.gain.setValueAtTime(0.0001, start);
        fireGain.gain.exponentialRampToValueAtTime(peak, start + 0.04);
        fireGain.gain.exponentialRampToValueAtTime(peak * 0.45, start + dur * 0.3);
        fireGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        fire.connect(fireFilter);
        fireFilter.connect(fireGain);
        fireGain.connect(master);
        fire.start(start);
        fire.stop(start + dur + 0.03);
        registerStoppable(fire);
      };

      triggerFireBlast(1.26, 1.15, 0.22);
      triggerFireBlast(3.12, 0.85, 0.16);

      // 3) DHOL BEAT (deep Dagga bass + crisp Tilli slaps driving full 5 seconds)
      const hitDagga = (offset: number, vol = 0.28) => {
        const start = t0 + offset;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(128, start);
        osc.frequency.exponentialRampToValueAtTime(52, start + 0.14);
        osc.frequency.exponentialRampToValueAtTime(40, start + 0.32);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + 0.36);
        registerStoppable(osc);
      };

      const hitTilli = (offset: number, vol = 0.14) => {
        const start = t0 + offset;
        const snap = ctx.createBufferSource();
        snap.buffer = makeNoiseBuffer(0.09);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750, start);
        bp.Q.setValueAtTime(2.8, start);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
        snap.connect(bp);
        bp.connect(g);
        g.connect(master);
        snap.start(start);
        snap.stop(start + 0.1);
        registerStoppable(snap);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(420, start);
        body.frequency.exponentialRampToValueAtTime(220, start + 0.06);
        bg.gain.setValueAtTime(vol * 0.65, start);
        bg.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);
        body.connect(bg);
        bg.connect(master);
        body.start(start);
        body.stop(start + 0.08);
        registerStoppable(body);
      };

      // Energetic royal dhol groove across 5.0 seconds
      const daggaHits: [number, number][] = [
        [0.0, 0.32], [0.36, 0.24], [0.68, 0.28], [1.02, 0.22],
        [1.26, 0.36], [1.72, 0.25], [2.04, 0.28], [2.36, 0.22],
        [2.64, 0.30], [3.12, 0.34], [3.56, 0.26], [3.88, 0.28],
        [4.24, 0.26], [4.54, 0.30], [4.78, 0.34],
      ];
      daggaHits.forEach(([off, vol]) => hitDagga(off, vol));

      const tilliHits: [number, number][] = [
        [0.18, 0.12], [0.52, 0.14], [0.85, 0.12], [1.14, 0.16],
        [1.48, 0.13], [1.88, 0.15], [2.20, 0.12], [2.50, 0.15],
        [2.82, 0.13], [2.98, 0.16], [3.34, 0.14], [3.72, 0.15],
        [4.06, 0.13], [4.40, 0.16], [4.66, 0.15], [4.88, 0.18],
      ];
      tilliHits.forEach(([off, vol]) => hitTilli(off, vol));

      // Subtle royal golden shimmer chord at crown drop
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        playTone(ctx, f, 1.28 + idx * 0.055, 0.9, 'triangle', 0.055);
      });
    } catch {
      // ignore audio playback restrictions
    }
  };

  scheduleCycle();
  loopTimer = setInterval(scheduleCycle, 5000);

  return () => {
    stopped = true;
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    activeStoppables.forEach((n) => {
      try {
        n.stop();
      } catch {
        // already stopped
      }
    });
    activeNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    });
  };
}

export function playGiftSound(
  price: number,
  muted = false,
  options?: { isSmall?: boolean; sceneMode?: string }
) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const sceneMode = options?.sceneMode;

    if (options?.isSmall) {
      // Soft, delicate light sparkle for small gifts (Rose, Heart, Teddy)
      playTone(ctx, 880, 0, 0.16, 'sine', 0.042);
      playTone(ctx, 1174.66, 0.07, 0.22, 'triangle', 0.045);
      return;
    }

    if (sceneMode === 'king-sovereign') {
      // Deep Lion roar + royal brass fanfare
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.85);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);
      [261.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(ctx, f, 0.08 + i * 0.07, 0.85, 'triangle', 0.085);
      });
      return;
    }

    if (sceneMode === 'dragon-inferno') {
      // Dragon fire whoosh + blazing power fifths
      const bufferSize = Math.floor(ctx.sampleRate * 0.9);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      [196, 293.66, 392, 587.33, 783.99].forEach((f, i) => {
        playTone(ctx, f, i * 0.065, 0.8, 'sawtooth', 0.055);
      });
      return;
    }

    if (sceneMode === 'pegasus-flight') {
      // Shimmering heavenly harp glissando
      [523.25, 587.33, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98].forEach((f, i) => {
        playTone(ctx, f, i * 0.05, 0.72, 'sine', 0.07);
      });
      return;
    }

    if (sceneMode === 'universe-portal') {
      // Cosmic sub pulse + spatial celestial arpeggio
      playTone(ctx, 130.81, 0, 1.1, 'sine', 0.08);
      [329.63, 493.88, 659.25, 987.77, 1318.51, 1567.98].forEach((f, i) => {
        playTone(ctx, f, 0.05 + i * 0.08, 0.95, 'triangle', 0.075);
      });
      return;
    }

    if (sceneMode === 'yacht-cruise') {
      // Deep luxury ship horn + sparkling ocean chord
      playTone(ctx, 146.83, 0, 0.75, 'sawtooth', 0.055);
      playTone(ctx, 220, 0, 0.75, 'triangle', 0.055);
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        playTone(ctx, f, 0.14 + i * 0.07, 0.7, 'sine', 0.07);
      });
      return;
    }

    if (sceneMode === 'castle-coronation' || price >= 9999) {
      // Royal coronation brass + grand chime
      [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => {
        playTone(ctx, f, i * 0.07, 0.85, 'triangle', 0.09);
      });
    } else if (price >= 500) {
      // Luxury crystal chord
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        playTone(ctx, f, i * 0.06, 0.55, 'sine', 0.08);
      });
    } else {
      // Crisp celebratory chime
      playTone(ctx, 783.99, 0, 0.28, 'sine', 0.065);
      playTone(ctx, 1046.5, 0.08, 0.38, 'triangle', 0.075);
    }
  } catch {
    // ignore audio block
  }
}

export function playRocketLaunchSound(muted = false) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Deep rocket thruster sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 1.2);
    osc.frequency.exponentialRampToValueAtTime(90, now + 2.0);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.15);

    // Noise burst for rocket exhaust smoke/fire
    const bufferSize = ctx.sampleRate * 1.6;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.9));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.8);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Victory chime at apex
    playTone(ctx, 880, 1.1, 0.6, 'triangle', 0.08);
    playTone(ctx, 1318.51, 1.25, 0.7, 'triangle', 0.09);
  } catch {
    // ignore audio block
  }
}

export function playCasinoSpinSound(muted = false) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, 440, 0, 0.08, 'sine', 0.05);
    playTone(ctx, 587.33, 0.04, 0.08, 'triangle', 0.05);
    playTone(ctx, 880, 0.08, 0.12, 'sine', 0.06);
  } catch {}
}

export function playCasinoWinSound(muted = false, isBigWin = false) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = isBigWin
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      playTone(ctx, f, i * 0.07, 0.45, 'triangle', 0.09);
    });
  } catch {}
}

export function playChipClickSound(muted = false) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    playTone(ctx, 1200, 0, 0.05, 'sine', 0.04);
  } catch {}
}


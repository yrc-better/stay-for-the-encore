export type SoundEffectId =
  | "uiClick"
  | "tabSwitch"
  | "actionComplete"
  | "rehearsalBeat"
  | "albumProgress"
  | "albumRelease"
  | "showLegendary"
  | "showAccident"
  | "monthSettle"
  | "crisisWarning";

export interface AudioSettings {
  muted: boolean;
  volume: number;
}

export const AUDIO_SETTINGS_STORAGE_KEY = "band-backstage-simulator.audio";

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = {
  muted: false,
  volume: 0.35,
};

export const SOUND_EFFECT_IDS: readonly SoundEffectId[] = [
  "uiClick",
  "tabSwitch",
  "actionComplete",
  "rehearsalBeat",
  "albumProgress",
  "albumRelease",
  "showLegendary",
  "showAccident",
  "monthSettle",
  "crisisWarning",
];

type WebAudioGlobal = typeof globalThis & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

let memorySettings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
let sharedAudioContext: AudioContext | null = null;

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, Math.round(value * 1000) / 1000));
}

function sanitizeSettings(
  input: Partial<AudioSettings> | null | undefined,
  base: AudioSettings = DEFAULT_AUDIO_SETTINGS,
): AudioSettings {
  return {
    muted: typeof input?.muted === "boolean" ? input.muted : base.muted,
    volume: clampVolume(input?.volume, base.volume),
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === "undefined" || !("localStorage" in globalThis)) {
      return null;
    }
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getAudioSettings(): AudioSettings {
  const storage = getStorage();
  if (!storage) {
    return { ...memorySettings };
  }

  try {
    const raw = storage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (raw === null) {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<AudioSettings> | null;
    const sanitized = sanitizeSettings(parsed, DEFAULT_AUDIO_SETTINGS);
    memorySettings = sanitized;
    return { ...sanitized };
  } catch {
    return { ...memorySettings };
  }
}

export function updateAudioSettings(
  patch: Partial<AudioSettings>,
): AudioSettings {
  const current = getAudioSettings();
  const next = sanitizeSettings(patch, current);
  memorySettings = next;

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode security errors.
    }
  }

  return { ...next };
}

export function toggleMute(): AudioSettings {
  const current = getAudioSettings();
  return updateAudioSettings({ muted: !current.muted });
}

export function resetSoundEngine(): void {
  if (sharedAudioContext) {
    try {
      if (
        sharedAudioContext.state !== "closed" &&
        typeof sharedAudioContext.close === "function"
      ) {
        void Promise.resolve(sharedAudioContext.close()).catch(() => {});
      }
    } catch {
      // Ignore close errors in mock/headless contexts.
    }
    sharedAudioContext = null;
  }
  memorySettings = { ...DEFAULT_AUDIO_SETTINGS };
}

function resolveAudioContextConstructor(): (typeof AudioContext) | null {
  if (typeof globalThis === "undefined") {
    return null;
  }
  const scope = globalThis as WebAudioGlobal;
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

function ensureAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== "closed") {
    return sharedAudioContext;
  }

  const AudioCtx = resolveAudioContextConstructor();
  if (!AudioCtx) {
    return null;
  }

  try {
    sharedAudioContext = new AudioCtx();
    return sharedAudioContext;
  } catch {
    sharedAudioContext = null;
    return null;
  }
}

interface ToneOptions {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  startTime: number;
  duration: number;
  gain: number;
  attack?: number;
  filterFreq?: number;
  filterType?: BiquadFilterType;
}

function scheduleTone(
  ctx: AudioContext,
  destination: AudioNode,
  options: ToneOptions,
): void {
  const {
    type,
    startFreq,
    endFreq,
    startTime,
    duration,
    gain: peakGain,
    attack = 0.006,
    filterFreq,
    filterType = "lowpass",
  } = options;

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, startTime);
  if (endFreq !== undefined && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
  }

  const safePeak = Math.max(0.0002, peakGain);
  const safeAttack = Math.min(attack, duration * 0.45);
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(safePeak, startTime + safeAttack);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  if (filterFreq !== undefined && typeof ctx.createBiquadFilter === "function") {
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, startTime);
    osc.connect(filter);
    filter.connect(env);
  } else {
    osc.connect(env);
  }

  env.connect(destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

interface NoiseBurstOptions {
  startTime: number;
  duration: number;
  gain: number;
  attack?: number;
  filterFreq: number;
  filterEndFreq?: number;
  filterType?: BiquadFilterType;
  q?: number;
}

function scheduleNoiseBurst(
  ctx: AudioContext,
  destination: AudioNode,
  options: NoiseBurstOptions,
): void {
  if (
    typeof ctx.createBuffer !== "function" ||
    typeof ctx.createBufferSource !== "function"
  ) {
    return;
  }

  const {
    startTime,
    duration,
    gain: peakGain,
    attack = 0.005,
    filterFreq,
    filterEndFreq,
    filterType = "bandpass",
    q = 1.6,
  } = options;

  const sampleRate = ctx.sampleRate || 44100;
  const frameCount = Math.max(64, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const channel = buffer.getChannelData(0);

  // Deterministic LCG white noise for clean, predictable textures.
  let seed = 0x51a7c3d1 ^ frameCount;
  for (let i = 0; i < frameCount; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    channel[i] = (seed / 0xffffffff) * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const env = ctx.createGain();
  const safePeak = Math.max(0.0002, peakGain);
  const safeAttack = Math.min(attack, duration * 0.45);
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(safePeak, startTime + safeAttack);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  if (typeof ctx.createBiquadFilter === "function") {
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(filterFreq, startTime);
    if (filterEndFreq !== undefined && filterEndFreq > 0) {
      filter.frequency.exponentialRampToValueAtTime(
        filterEndFreq,
        startTime + duration,
      );
    }
    source.connect(filter);
    filter.connect(env);
  } else {
    source.connect(env);
  }

  env.connect(destination);
  source.start(startTime);
  source.stop(startTime + duration + 0.02);
}

function synthesizeEffect(
  ctx: AudioContext,
  master: GainNode,
  effect: SoundEffectId,
  now: number,
): void {
  switch (effect) {
    case "uiClick": {
      // Tactile guitar pick / metal microswitch tap
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 960,
        endFreq: 380,
        startTime: now,
        duration: 0.032,
        gain: 0.24,
        attack: 0.003,
        filterFreq: 2600,
      });
      scheduleNoiseBurst(ctx, master, {
        startTime: now,
        duration: 0.018,
        gain: 0.14,
        attack: 0.002,
        filterFreq: 2400,
        q: 2.2,
      });
      break;
    }

    case "tabSwitch": {
      // Stompbox footswitch mechanical click
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 340,
        endFreq: 170,
        startTime: now,
        duration: 0.026,
        gain: 0.22,
        attack: 0.003,
      });
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 1320,
        endFreq: 760,
        startTime: now + 0.022,
        duration: 0.03,
        gain: 0.18,
        attack: 0.003,
        filterFreq: 2800,
      });
      break;
    }

    case "actionComplete": {
      // Warm guitar harmonic dyad (E4 + B4)
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 329.63,
        startTime: now,
        duration: 0.24,
        gain: 0.26,
        attack: 0.008,
        filterFreq: 2200,
      });
      scheduleTone(ctx, master, {
        type: "sine",
        startFreq: 493.88,
        startTime: now + 0.032,
        duration: 0.25,
        gain: 0.22,
        attack: 0.008,
        filterFreq: 2600,
      });
      break;
    }

    case "rehearsalBeat": {
      // Two crisp wooden drumstick count-in clicks
      const hits = [
        { offset: 0, tone: 760, noise: 1480, gain: 0.28 },
        { offset: 0.115, tone: 840, noise: 1680, gain: 0.32 },
      ];
      for (const hit of hits) {
        scheduleTone(ctx, master, {
          type: "triangle",
          startFreq: hit.tone,
          endFreq: hit.tone * 0.68,
          startTime: now + hit.offset,
          duration: 0.036,
          gain: hit.gain,
          attack: 0.002,
        });
        scheduleNoiseBurst(ctx, master, {
          startTime: now + hit.offset,
          duration: 0.024,
          gain: hit.gain * 0.72,
          attack: 0.002,
          filterFreq: hit.noise,
          q: 3.1,
        });
      }
      break;
    }

    case "albumProgress": {
      // Subtle vinyl surface warmth + soft Rhodes piano note (A4)
      scheduleNoiseBurst(ctx, master, {
        startTime: now,
        duration: 0.11,
        gain: 0.08,
        attack: 0.015,
        filterFreq: 1200,
        q: 1.2,
      });
      scheduleTone(ctx, master, {
        type: "sine",
        startFreq: 440,
        startTime: now + 0.02,
        duration: 0.32,
        gain: 0.28,
        attack: 0.01,
      });
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 880,
        startTime: now + 0.02,
        duration: 0.2,
        gain: 0.1,
        attack: 0.008,
        filterFreq: 2000,
      });
      break;
    }

    case "albumRelease": {
      // Vinyl needle drop thump + warm major chord strum
      scheduleTone(ctx, master, {
        type: "sine",
        startFreq: 118,
        endFreq: 54,
        startTime: now,
        duration: 0.045,
        gain: 0.26,
        attack: 0.004,
      });
      scheduleNoiseBurst(ctx, master, {
        startTime: now + 0.01,
        duration: 0.08,
        gain: 0.1,
        attack: 0.008,
        filterFreq: 1500,
        q: 1.4,
      });

      const chord = [261.63, 329.63, 392.0, 493.88, 523.25];
      chord.forEach((freq, index) => {
        scheduleTone(ctx, master, {
          type: index === 0 ? "triangle" : "sine",
          startFreq: freq,
          startTime: now + 0.055 + index * 0.042,
          duration: 0.46,
          gain: 0.2 - index * 0.018,
          attack: 0.01,
          filterFreq: 2800,
        });
      });
      break;
    }

    case "showLegendary": {
      // Filtered crowd cheer swell + warm rock power fifth chord
      scheduleNoiseBurst(ctx, master, {
        startTime: now,
        duration: 0.72,
        gain: 0.24,
        attack: 0.18,
        filterFreq: 880,
        filterEndFreq: 1450,
        filterType: "bandpass",
        q: 1.1,
      });

      const powerChord: Array<{ freq: number; type: OscillatorType; gain: number }> = [
        { freq: 164.81, type: "sawtooth", gain: 0.2 },
        { freq: 246.94, type: "sawtooth", gain: 0.18 },
        { freq: 329.63, type: "triangle", gain: 0.2 },
        { freq: 415.3, type: "triangle", gain: 0.14 },
      ];

      powerChord.forEach((voice, index) => {
        scheduleTone(ctx, master, {
          type: voice.type,
          startFreq: voice.freq,
          startTime: now + 0.03 + index * 0.02,
          duration: 0.62,
          gain: voice.gain,
          attack: 0.018,
          filterFreq: 1750,
        });
      });
      break;
    }

    case "showAccident": {
      // Short amp grit + detuned downward pitch slide
      scheduleNoiseBurst(ctx, master, {
        startTime: now,
        duration: 0.06,
        gain: 0.22,
        attack: 0.004,
        filterFreq: 1300,
        q: 2.0,
      });
      scheduleTone(ctx, master, {
        type: "sawtooth",
        startFreq: 242,
        endFreq: 146,
        startTime: now + 0.01,
        duration: 0.27,
        gain: 0.18,
        attack: 0.008,
        filterFreq: 1100,
        filterType: "bandpass",
      });
      scheduleTone(ctx, master, {
        type: "sawtooth",
        startFreq: 256,
        endFreq: 134,
        startTime: now + 0.018,
        duration: 0.26,
        gain: 0.16,
        attack: 0.008,
        filterFreq: 980,
        filterType: "bandpass",
      });
      break;
    }

    case "monthSettle": {
      // Vintage ledger page rustle + ink stamp thump
      scheduleNoiseBurst(ctx, master, {
        startTime: now,
        duration: 0.085,
        gain: 0.16,
        attack: 0.01,
        filterFreq: 1950,
        filterEndFreq: 980,
        filterType: "bandpass",
        q: 1.5,
      });
      scheduleTone(ctx, master, {
        type: "triangle",
        startFreq: 160,
        endFreq: 64,
        startTime: now + 0.072,
        duration: 0.11,
        gain: 0.3,
        attack: 0.005,
        filterFreq: 480,
      });
      break;
    }

    case "crisisWarning": {
      // Restrained low analog double-pulse alert
      const pulses = [0, 0.21];
      for (const offset of pulses) {
        scheduleTone(ctx, master, {
          type: "sawtooth",
          startFreq: 110,
          endFreq: 104,
          startTime: now + offset,
          duration: 0.16,
          gain: 0.22,
          attack: 0.012,
          filterFreq: 520,
        });
        scheduleTone(ctx, master, {
          type: "triangle",
          startFreq: 155.56,
          endFreq: 148,
          startTime: now + offset,
          duration: 0.15,
          gain: 0.14,
          attack: 0.012,
          filterFreq: 620,
        });
      }
      break;
    }
  }
}

export function playSound(effect: SoundEffectId): void {
  const settings = getAudioSettings();
  if (settings.muted || settings.volume <= 0) {
    return;
  }

  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  try {
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      void Promise.resolve(ctx.resume()).catch(() => {});
    }

    const now = typeof ctx.currentTime === "number" ? ctx.currentTime : 0;
    const master = ctx.createGain();
    master.gain.setValueAtTime(settings.volume, now);
    master.connect(ctx.destination);

    synthesizeEffect(ctx, master, effect, now);
  } catch {
    // Never break UI interactions if Web Audio fails in restricted browsers.
  }
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AUDIO_SETTINGS_STORAGE_KEY,
  DEFAULT_AUDIO_SETTINGS,
  SOUND_EFFECT_IDS,
  getAudioSettings,
  playSound,
  resetSoundEngine,
  toggleMute,
  updateAudioSettings,
} from "./soundEngine";

interface MockAudioNode {
  connect: ReturnType<typeof vi.fn>;
}

interface MockAudioParam {
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
}

function createMockParam(): MockAudioParam {
  return {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
}

function createMockAudioContextClass(initialState: AudioContextState = "running") {
  const instances: Array<{
    state: AudioContextState;
    currentTime: number;
    sampleRate: number;
    destination: MockAudioNode;
    resume: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
    createOscillator: ReturnType<typeof vi.fn>;
    createBiquadFilter: ReturnType<typeof vi.fn>;
    createBuffer: ReturnType<typeof vi.fn>;
    createBufferSource: ReturnType<typeof vi.fn>;
    masterGains: MockAudioParam[];
    oscillatorCount: number;
    noiseCount: number;
  }> = [];

  class MockAudioContext {
    state: AudioContextState = initialState;
    currentTime = 1.25;
    sampleRate = 44100;
    destination: MockAudioNode = { connect: vi.fn() };
    masterGains: MockAudioParam[] = [];
    oscillatorCount = 0;
    noiseCount = 0;

    resume = vi.fn(() => {
      this.state = "running";
      return Promise.resolve();
    });

    close = vi.fn(() => {
      this.state = "closed";
      return Promise.resolve();
    });

    createGain = vi.fn(() => {
      const gainParam = createMockParam();
      const node = {
        gain: gainParam,
        connect: vi.fn((dest: unknown) => {
          if (dest === this.destination) {
            this.masterGains.push(gainParam);
          }
          return dest;
        }),
      };
      return node;
    });

    createOscillator = vi.fn(() => {
      this.oscillatorCount += 1;
      return {
        type: "sine" as OscillatorType,
        frequency: createMockParam(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
    });

    createBiquadFilter = vi.fn(() => ({
      type: "lowpass" as BiquadFilterType,
      frequency: createMockParam(),
      Q: createMockParam(),
      connect: vi.fn(),
    }));

    createBuffer = vi.fn((_channels: number, length: number) => {
      const data = new Float32Array(length);
      return {
        getChannelData: vi.fn(() => data),
      };
    });

    createBufferSource = vi.fn(() => {
      this.noiseCount += 1;
      return {
        buffer: null as unknown,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
    });

    constructor() {
      instances.push(this);
    }
  }

  return { MockAudioContext, instances };
}

describe("soundEngine", () => {
  const originalAudioContext = globalThis.AudioContext;
  const originalWebkitAudioContext = (
    globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }
  ).webkitAudioContext;

  beforeEach(() => {
    resetSoundEngine();
    localStorage.clear();
    delete (globalThis as { AudioContext?: unknown }).AudioContext;
    delete (globalThis as { webkitAudioContext?: unknown }).webkitAudioContext;
  });

  afterEach(() => {
    resetSoundEngine();
    localStorage.clear();
    if (originalAudioContext) {
      globalThis.AudioContext = originalAudioContext;
    } else {
      delete (globalThis as { AudioContext?: unknown }).AudioContext;
    }
    if (originalWebkitAudioContext) {
      (
        globalThis as typeof globalThis & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext = originalWebkitAudioContext;
    } else {
      delete (globalThis as { webkitAudioContext?: unknown }).webkitAudioContext;
    }
    vi.restoreAllMocks();
  });

  it("returns default audio settings and persists updates to localStorage", () => {
    expect(getAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(getAudioSettings()).toEqual({ muted: false, volume: 0.35 });

    const updated = updateAudioSettings({ volume: 0.65 });
    expect(updated).toEqual({ muted: false, volume: 0.65 });

    const stored = JSON.parse(
      localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY) ?? "null",
    );
    expect(stored).toEqual({ muted: false, volume: 0.65 });

    // Clamps out-of-range volume and ignores non-finite values.
    expect(updateAudioSettings({ volume: 2.5 }).volume).toBe(1);
    expect(updateAudioSettings({ volume: -0.4 }).volume).toBe(0);
    expect(updateAudioSettings({ volume: Number.NaN }).volume).toBe(0);
  });

  it("toggles mute state and persists it", () => {
    expect(toggleMute()).toEqual({ muted: true, volume: 0.35 });
    expect(getAudioSettings().muted).toBe(true);
    expect(toggleMute()).toEqual({ muted: false, volume: 0.35 });
    expect(getAudioSettings().muted).toBe(false);
  });

  it("recovers cleanly from malformed stored JSON", () => {
    localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, "{not-valid-json");
    expect(getAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it("safely no-ops for all sound effects in JSDOM/headless without AudioContext", () => {
    for (const effect of SOUND_EFFECT_IDS) {
      expect(() => playSound(effect)).not.toThrow();
    }
  });

  it("lazily initializes AudioContext only on audible playback and reuses it", () => {
    const { MockAudioContext, instances } = createMockAudioContextClass("suspended");
    (globalThis as { AudioContext?: unknown }).AudioContext = MockAudioContext;

    // Reading or muting must not eagerly create an AudioContext.
    getAudioSettings();
    updateAudioSettings({ muted: true });
    playSound("uiClick");
    expect(instances).toHaveLength(0);

    // Zero volume also skips AudioContext creation.
    updateAudioSettings({ muted: false, volume: 0 });
    playSound("uiClick");
    expect(instances).toHaveLength(0);

    // First audible sound lazily creates AudioContext and resumes if suspended.
    updateAudioSettings({ muted: false, volume: 0.5 });
    playSound("uiClick");
    expect(instances).toHaveLength(1);
    expect(instances[0].resume).toHaveBeenCalledTimes(1);
    expect(instances[0].masterGains[0].setValueAtTime).toHaveBeenCalledWith(
      0.5,
      1.25,
    );

    // Subsequent effects reuse the existing AudioContext cleanly.
    for (const effect of SOUND_EFFECT_IDS) {
      expect(() => playSound(effect)).not.toThrow();
    }
    expect(instances).toHaveLength(1);
    expect(instances[0].oscillatorCount).toBeGreaterThan(10);
    expect(instances[0].noiseCount).toBeGreaterThan(4);
  });

  it("stays safe if AudioContext throws during construction or synthesis", () => {
    (globalThis as { AudioContext?: unknown }).AudioContext = class {
      constructor() {
        throw new Error("AudioContext blocked by autoplay policy");
      }
    };

    expect(() => playSound("albumRelease")).not.toThrow();
  });
});

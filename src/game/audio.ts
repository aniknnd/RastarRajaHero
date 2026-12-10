/**
 * Hybrid Audio Manager for DTA - Deshe Thaki Ami:
 * - Plays uploaded Bangla/arcade MP3s from /assets/aistudio/*
 * - Layers procedural Web Audio engine synth, horns, near-miss chimes,
 *   wall thuds, refueling ticks, and crisp impact crunch underneath.
 */

import { EngineSound } from './enginesound';

const audioAsset = (path: string): string =>
  `${import.meta.env.BASE_URL}assets/${path}`.replace(/ /g, '%20');

// Rider taunts aimed at ordinary/small traffic, played in rotation.
const RIDER_SMALL_VEHICLE_SHOUTS = [
  'shouting_to_other_small_vehicles.mp3',
  'shouting_to_other_small_vehicles2.mp3',
  'shouting_to_other_small_vehicles3.mp3',
  'shouting_to_other_small_vehicles4.mp3',
] as const;

const AUDIO_PATHS = {
  accidentAnnouncement: `${import.meta.env.BASE_URL}assets/aistudio/accident_sound_58477596.mp3`,
  bigCrash: `${import.meta.env.BASE_URL}assets/aistudio/big_crash_c8b03ff0.mp3`,
  gameOver: `${import.meta.env.BASE_URL}assets/aistudio/game_over-_c69626c2.mp3`,
  pedHit: `${import.meta.env.BASE_URL}assets/aistudio/ped_hit_7cd56047.mp3`,
  fuelVoice: `${import.meta.env.BASE_URL}assets/aistudio/fuel_voice.mp3`,
  smash1: `${import.meta.env.BASE_URL}assets/aistudio/smash_6ba140df.mp3`,
  smash3: `${import.meta.env.BASE_URL}assets/aistudio/smash3_f2919cb0.mp3`,
  policeComing: `${import.meta.env.BASE_URL}assets/aistudio/police_coming_sound_7d87293b.mp3`,
  bikeHorn: `${import.meta.env.BASE_URL}assets/aistudio/bike_horn.mp3`,

  // Police Voice: short lines during a pursuit + the "tracking you" line at its start.
  policeVoice01: audioAsset('Police Voice/01.mp3'),
  policeVoice02: audioAsset('Police Voice/02.mp3'),
  policeVoice03: audioAsset('Police Voice/03.mp3'),
  policeVoice04: audioAsset('Police Voice/04.mp3'),
  policeVoice05: audioAsset('Police Voice/05.mp3'),
  policeVoice07: audioAsset('Police Voice/07.mp3'),
  policeTracing: audioAsset('Police Voice/while_police_tracing.mp3'),

  // Rider Voice: reaction lines keyed to crashes, traffic and police.
  riderBullyingPolice: audioAsset('Rider Voice/bullying_to_police.mp3'),
  riderRandom: audioAsset('Rider Voice/random1.mp3'),
  riderCrash: audioAsset('Rider Voice/rider_crash.mp3'),
  riderCrash2: audioAsset('Rider Voice/rider_crash2.mp3'),
  riderShoutSmall1: audioAsset(`Rider Voice/${RIDER_SMALL_VEHICLE_SHOUTS[0]}`),
  riderShoutSmall2: audioAsset(`Rider Voice/${RIDER_SMALL_VEHICLE_SHOUTS[1]}`),
  riderShoutSmall3: audioAsset(`Rider Voice/${RIDER_SMALL_VEHICLE_SHOUTS[2]}`),
  riderShoutSmall4: audioAsset(`Rider Voice/${RIDER_SMALL_VEHICLE_SHOUTS[3]}`),
  riderTellVehicles: audioAsset('Rider Voice/telling_to_other_vehicles.mp3'),
} as const;

// Chase taunts rotate through 01-05 + 07 (there is no 06 clip).
const POLICE_VOICE_PATHS = [
  AUDIO_PATHS.policeVoice01,
  AUDIO_PATHS.policeVoice02,
  AUDIO_PATHS.policeVoice03,
  AUDIO_PATHS.policeVoice04,
  AUDIO_PATHS.policeVoice05,
  AUDIO_PATHS.policeVoice07,
] as const;

const RIDER_SHOUT_PATHS = [
  AUDIO_PATHS.riderShoutSmall1,
  AUDIO_PATHS.riderShoutSmall2,
  AUDIO_PATHS.riderShoutSmall3,
  AUDIO_PATHS.riderShoutSmall4,
] as const;

// Voice lines run on their own lane so they start on the exact event frame
// instead of waiting behind an impact/ding clip in the shared SFX queue.
const VOICE_PATHS = new Set<string>([
  AUDIO_PATHS.accidentAnnouncement,
  AUDIO_PATHS.fuelVoice,
  AUDIO_PATHS.policeComing,
  AUDIO_PATHS.gameOver,
  AUDIO_PATHS.policeVoice01,
  AUDIO_PATHS.policeVoice02,
  AUDIO_PATHS.policeVoice03,
  AUDIO_PATHS.policeVoice04,
  AUDIO_PATHS.policeVoice05,
  AUDIO_PATHS.policeVoice07,
  AUDIO_PATHS.policeTracing,
  AUDIO_PATHS.riderBullyingPolice,
  AUDIO_PATHS.riderRandom,
  AUDIO_PATHS.riderCrash,
  AUDIO_PATHS.riderCrash2,
  ...RIDER_SHOUT_PATHS,
  AUDIO_PATHS.riderTellVehicles,
]);

export type MusicMode = 'menu' | 'play' | 'none';

export type MusicDynamicState = {
  speedNorm?: number;
  isBoosting?: boolean;
  feverActive?: boolean;
  isRefueling?: boolean;
  paused?: boolean;
};

const SMASH_BREAK_MS = 180;

const SFX_MUTE_STORAGE_KEY = 'dta_sfx_muted';
const MUSIC_MUTE_STORAGE_KEY = 'dta_music_muted';
const MASTER_SFX_GAIN = 0.2;

function loadMutePref(key: string): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function saveMutePref(key: string, muted: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, muted ? '1' : '0');
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

type QueuedSfx = {
  key: string;
  priority: number;
  expiresAt: number;
  start: (done: () => void) => void;
};

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineSound: EngineSound | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenActive = false;
  private sirenProximity = 0.7;

  private heliNoiseSource: AudioBufferSourceNode | null = null;
  private heliSubOsc: OscillatorNode | null = null;
  private heliRotorLfo: OscillatorNode | null = null;
  private heliGain: GainNode | null = null;
  private heliSoundActive = false;

  private driftNoiseSource: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private driftScreechIntensity = 0;

  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private hatNoiseBuffer: AudioBuffer | null = null;
  private grooveTimer: ReturnType<typeof setInterval> | null = null;
  private grooveStep = 0;
  private nextGrooveTime = 0;
  private musicIntensity = 0.2;
  private musicIsBoosting = false;
  private musicFeverActive = false;
  private musicIsRefueling = false;
  private musicPaused = false;
  private tabHidden = false;

  private sfxCache = new Map<string, HTMLAudioElement>();
  private voiceCache = new Map<string, HTMLAudioElement>();
  private voiceClipCount = 0;
  private voiceTimers = new Map<HTMLAudioElement, ReturnType<typeof setTimeout>>();
  private warmupScheduled = false;
  private activeSfxClip: HTMLAudioElement | null = null;
  private activeSfxGain: GainNode | null = null;
  private activeSfxKey: string | null = null;
  private finishActiveSfx: (() => void) | null = null;
  private sfxQueue: QueuedSfx[] = [];
  private sfxWatchdog: ReturnType<typeof setTimeout> | null = null;

  private musicMode: MusicMode = 'menu';
  private sfxMuted = loadMutePref(SFX_MUTE_STORAGE_KEY);
  private musicMuted = loadMutePref(MUSIC_MUTE_STORAGE_KEY);
  private initialized = false;
  private unlocked = false;

  private lastRefuelBeep = 0;
  private lastAnnouncementMs = 0;
  private announcementPlayedThisRide = false;
  private smashIndex = -1;
  private smashClipEndsAtMs = 0;
  private smashVoiceEndsAtMs = 0;
  private policeVoiceIndex = -1;
  private riderShoutIndex = -1;
  private riderCrashIndex = -1;

  // --- Sound pacing layer: keep EVERY sound available, but stop them from
  // --- hammering over and over. Short synth "feedback" bursts stay instant;
  // --- the long/repetitive ones get randomized cooldowns so nothing loops.
  private sfxLastMs = new Map<string, number>();
  private ambientHornGapMs = 9000;

  private sfxGapOk(key: string, gapMs: number): boolean {
    const nowMs = performance.now();
    const last = this.sfxLastMs.get(key);
    if (last !== undefined && nowMs - last < gapMs) return false;
    this.sfxLastMs.set(key, nowMs);
    return true;
  }

  /** Pick a random clip, never repeating the one that just played. */
  private pickClipIndex(poolLength: number, lastIndex: number): number {
    if (poolLength <= 1) return 0;
    if (lastIndex < 0) return Math.floor(Math.random() * poolLength);
    const next = Math.floor(Math.random() * (poolLength - 1));
    return next >= lastIndex ? next + 1 : next;
  }

  constructor() {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      // Voice lines and impact SFX use separate caches/lanes; game music is
      // synthesised below. Nothing plays until the first user gesture.
      for (const path of Object.values(AUDIO_PATHS)) {
        const target = VOICE_PATHS.has(path) ? this.voiceCache : this.sfxCache;
        target.set(path, this.createTrack(path));
      }

      // Retry AudioContext.resume() when the tab becomes visible again — mobile
      // browsers suspend the context when backgrounded and don't auto-resume.
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private createTrack(src: string): HTMLAudioElement {
    const el = new Audio(src);
    // Nothing is played until the first user gesture (unlock()). Preloading
    // here would fire every MP3 request on load and compete with the game's
    // JS/CSS/cover image. play() fetches the file on demand instead.
    el.preload = 'none';
    el.volume = 0.28;
    return el;
  }

  private enqueueSfx(key: string, priority: number, start: QueuedSfx['start'], maxWaitMs = 2500): void {
    if (this.sfxMuted || !this.unlocked) return;
    const now = performance.now();
    this.sfxQueue = this.sfxQueue.filter((item) => item.expiresAt > now);
    if (this.activeSfxKey === key || this.sfxQueue.some((item) => item.key === key)) return;

    this.sfxQueue.push({
      key,
      priority,
      expiresAt: now + maxWaitMs,
      start,
    });
    if (this.sfxQueue.length > 8) {
      this.sfxQueue.sort((a, b) => b.priority - a.priority);
      this.sfxQueue.length = 8;
    }
    this.pumpSfxQueue();
  }

  private pumpSfxQueue(): void {
    if (this.sfxMuted || this.activeSfxKey) return;
    const now = performance.now();
    this.sfxQueue = this.sfxQueue.filter((item) => item.expiresAt > now);
    if (!this.sfxQueue.length) return;

    this.sfxQueue.sort((a, b) => b.priority - a.priority);
    const next = this.sfxQueue.shift()!;
    this.activeSfxKey = next.key;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (this.sfxWatchdog) clearTimeout(this.sfxWatchdog);
      this.sfxWatchdog = null;
      this.activeSfxClip = null;
      this.activeSfxGain?.disconnect();
      this.activeSfxGain = null;
      this.activeSfxKey = null;
      this.finishActiveSfx = null;
      this.syncMusicBusGain();
      this.pumpSfxQueue();
    };
    this.finishActiveSfx = done;

    try {
      next.start(done);
    } catch (error) {
      done();
      console.error(`Unable to start sound effect "${next.key}"`, error);
    }
  }

  private playProceduralSfx(
    key: string,
    durationSeconds: number,
    createSound: (gain: GainNode, now: number) => void,
    priority = 30,
    maxWaitMs = 2500
  ): void {
    this.enqueueSfx(key, priority, (done) => {
      if (!this.ctx || !this.masterGain || this.sfxMuted) {
        done();
        return;
      }
      const gain = this.ctx.createGain();
      gain.connect(this.masterGain);
      this.activeSfxGain = gain;
      this.sfxWatchdog = setTimeout(done, durationSeconds * 1000 + 50);
      createSound(gain, this.ctx.currentTime);
    }, maxWaitMs);
  }

  public unlock(): void {
    this.unlocked = true;

    if (!this.initialized) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const master = ctx.createGain();
          master.gain.value = this.sfxMuted ? 0 : MASTER_SFX_GAIN;
          master.connect(ctx.destination);
          this.engineSound = new EngineSound(ctx, master);

          // Separate music bus so SFX mute & Music mute are 100% independent,
          // and gentle low-pass keeps the riding groove warm & non-fatiguing.
          const musicFilter = ctx.createBiquadFilter();
          musicFilter.type = 'lowpass';
          musicFilter.frequency.value = 1100;
          musicFilter.Q.value = 0.7;

          const musicGain = ctx.createGain();
          musicGain.gain.value = 0;
          musicFilter.connect(musicGain);
          musicGain.connect(ctx.destination);

          // Prebuild a short noise buffer for soft closed hi-hat ticks
          const hatLen = Math.floor(ctx.sampleRate * 0.045);
          const hatBuf = ctx.createBuffer(1, hatLen, ctx.sampleRate);
          const hatData = hatBuf.getChannelData(0);
          for (let i = 0; i < hatLen; i++) {
            hatData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / hatLen, 2.2);
          }

          // Continuous Police Wail Siren (activated once wantedLevel > 0)
          const sirenOsc = ctx.createOscillator();
          sirenOsc.type = 'triangle';
          sirenOsc.frequency.value = 760;

          const sirenLfo = ctx.createOscillator();
          sirenLfo.type = 'sine';
          sirenLfo.frequency.value = 1.55;
          const sirenLfoGain = ctx.createGain();
          sirenLfoGain.gain.value = 225;
          sirenLfo.connect(sirenLfoGain);
          sirenLfoGain.connect(sirenOsc.frequency);

          const sirenFilter = ctx.createBiquadFilter();
          sirenFilter.type = 'bandpass';
          sirenFilter.frequency.value = 960;
          sirenFilter.Q.value = 1.0;

          const sirenGain = ctx.createGain();
          sirenGain.gain.value = 0;

          sirenOsc.connect(sirenFilter);
          sirenFilter.connect(sirenGain);
          sirenGain.connect(master);
          sirenOsc.start();
          sirenLfo.start();

          // Continuous Helicopter Rotor Chop ("WHOP-WHOP-WHOP-WHOP" overhead!)
          const heliLen = Math.floor(ctx.sampleRate * 2.0);
          const heliBuf = ctx.createBuffer(1, heliLen, ctx.sampleRate);
          const heliData = heliBuf.getChannelData(0);
          let lastOut = 0;
          for (let i = 0; i < heliLen; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + 0.1 * white) / 1.1; // rich rotor air rush
            heliData[i] = Math.max(-1, Math.min(1, lastOut * 4.2));
          }

          const heliNoise = ctx.createBufferSource();
          heliNoise.buffer = heliBuf;
          heliNoise.loop = true;

          const heliSubOsc = ctx.createOscillator();
          heliSubOsc.type = 'sawtooth';
          heliSubOsc.frequency.value = 48;
          const heliSubGain = ctx.createGain();
          heliSubGain.gain.value = 0.58;

          const heliFilter = ctx.createBiquadFilter();
          heliFilter.type = 'lowpass';
          heliFilter.frequency.value = 340;
          heliFilter.Q.value = 2.4;

          const heliPulseGain = ctx.createGain();
          heliPulseGain.gain.value = 0.72;

          const heliRotorLfo = ctx.createOscillator();
          heliRotorLfo.type = 'sine';
          heliRotorLfo.frequency.value = 11.4; // crisp heavy rotor blade chops/sec

          const heliGainLfoDepth = ctx.createGain();
          heliGainLfoDepth.gain.value = 0.65;
          heliRotorLfo.connect(heliGainLfoDepth);
          heliGainLfoDepth.connect(heliPulseGain.gain);

          const heliFilterLfoDepth = ctx.createGain();
          heliFilterLfoDepth.gain.value = 310;
          heliRotorLfo.connect(heliFilterLfoDepth);
          heliFilterLfoDepth.connect(heliFilter.frequency);

          const heliGain = ctx.createGain();
          heliGain.gain.value = 0;

          heliNoise.connect(heliFilter);
          heliSubOsc.connect(heliSubGain);
          heliSubGain.connect(heliFilter);
          heliFilter.connect(heliPulseGain);
          heliPulseGain.connect(heliGain);
          heliGain.connect(master);

          heliNoise.start();
          heliSubOsc.start();
          heliRotorLfo.start();

          this.ctx = ctx;
          this.masterGain = master;
          this.musicGain = musicGain;
          this.musicFilter = musicFilter;
          this.hatNoiseBuffer = hatBuf;
          this.sirenOsc = sirenOsc;
          this.sirenLfo = sirenLfo;
          this.sirenGain = sirenGain;
          this.heliNoiseSource = heliNoise;
          this.heliSubOsc = heliSubOsc;
          this.heliRotorLfo = heliRotorLfo;
          this.heliGain = heliGain;

          // Continuous tire screech loop for realistic drifting
          const driftLen = Math.floor(ctx.sampleRate * 1.0);
          const driftBuf = ctx.createBuffer(1, driftLen, ctx.sampleRate);
          const driftData = driftBuf.getChannelData(0);
          for (let i = 0; i < driftLen; i++) {
            driftData[i] = Math.random() * 2 - 1;
          }
          const driftNoise = ctx.createBufferSource();
          driftNoise.buffer = driftBuf;
          driftNoise.loop = true;

          const driftFilter = ctx.createBiquadFilter();
          driftFilter.type = 'bandpass';
          driftFilter.frequency.value = 1650;
          driftFilter.Q.value = 4.2;

          const driftGain = ctx.createGain();
          driftGain.gain.value = 0;

          driftNoise.connect(driftFilter);
          driftFilter.connect(driftGain);
          driftGain.connect(master);
          driftNoise.start();

          this.driftNoiseSource = driftNoise;
          this.driftFilter = driftFilter;
          this.driftGain = driftGain;
          this.initialized = true;
        }
      } catch {
        // Safe fallback
      }
    } else if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.syncMusicPlayback();
        this.syncLoopingSfx();
      }).catch(() => {});
    }

    this.syncMusicPlayback();
    this.syncLoopingSfx();
    this.warmUpClips();
  }

  /**
   * Fetch MP3s once after the first gesture. Without this, the first time any
   * clip is triggered the browser downloads it on demand and the sound lands
   * noticeably after the game event.
   */
  private warmUpClips(): void {
    if (this.sfxMuted || this.warmupScheduled) return;
    this.warmupScheduled = true;
    setTimeout(() => {
      for (const el of [...this.sfxCache.values(), ...this.voiceCache.values()]) {
        if (el.preload !== 'auto') {
          el.preload = 'auto';
          el.load();
        }
      }
    }, 250);
  }

  /** Pause music when backgrounded; resume AudioContext + music when visible again. */
  private handleVisibilityChange = (): void => {
    this.tabHidden = document.visibilityState === 'hidden';
    if (this.tabHidden) {
      this.syncMusicBusGain();
      this.syncLoopingSfx();
      return;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.syncMusicPlayback();
        this.syncLoopingSfx();
      }).catch(() => {});
    }
    this.syncMusicPlayback();
    this.syncLoopingSfx();
  };

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) {
      this.syncMusicPlayback();
      return;
    }
    this.musicMode = mode;
    if (mode !== 'play') {
      this.musicPaused = false;
    }
    this.syncMusicPlayback();
  }

  public setMusicPaused(paused: boolean): void {
    if (this.musicPaused === paused) return;
    this.musicPaused = paused;
    this.syncMusicBusGain();
  }

  public updateMusicState(state: MusicDynamicState): void {
    const speedNorm = Math.max(0, Math.min(1, state.speedNorm ?? 0));
    const boosting = Boolean(state.isBoosting);
    const fever = Boolean(state.feverActive);
    const refueling = Boolean(state.isRefueling);

    // Smoothly track speed/boost/fever into a 0..1 musical intensity
    const target = refueling
      ? 0.06
      : Math.min(1, speedNorm * 0.72 + (boosting ? 0.22 : 0) + (fever ? 0.2 : 0));
    this.musicIntensity += (target - this.musicIntensity) * 0.14;
    this.musicIsBoosting = boosting;
    this.musicFeverActive = fever;
    this.musicIsRefueling = refueling;
    if (state.paused !== undefined) {
      this.musicPaused = state.paused;
    }

    if (this.ctx && this.musicFilter) {
      // Keep highs warm at low speed, open up smoothly at high speed / fever
      const cutoff = refueling
        ? 680
        : 840 + this.musicIntensity * 1180 + (fever ? 240 : 0);
      this.musicFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.12);
    }
    this.syncMusicBusGain();
  }

  private syncMusicBusGain(): void {
    if (!this.ctx || !this.musicGain) return;
    const activePlay =
      this.unlocked &&
      !this.musicMuted &&
      !this.tabHidden &&
      !this.musicPaused &&
      this.musicMode === 'play';

    if (!activePlay) {
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.14);
      return;
    }

    // Duck smoothly whenever a voice/smash MP3 clip is playing so speech stays clear
    const duckFactor = this.activeSfxClip || this.voiceClipCount > 0 ? 0.3 : 1.0;
    const baseGain = 0.065 + this.musicIntensity * 0.025;
    this.musicGain.gain.setTargetAtTime(baseGain * duckFactor, this.ctx.currentTime, 0.12);
  }

  private startGrooveScheduler(): void {
    if (this.grooveTimer || !this.ctx) return;
    this.nextGrooveTime = this.ctx.currentTime + 0.08;
    this.grooveTimer = setInterval(() => {
      this.scheduleGrooveSteps();
    }, 55);
  }

  private stopGrooveScheduler(): void {
    if (this.grooveTimer) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }

  private scheduleGrooveSteps(): void {
    if (
      !this.ctx ||
      !this.musicFilter ||
      !this.unlocked ||
      this.musicMuted ||
      this.tabHidden ||
      this.musicPaused ||
      this.musicMode !== 'play'
    ) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const bpm =
      116 +
      this.musicIntensity * 8 +
      (this.musicIsBoosting ? 3 : 0) +
      (this.musicFeverActive ? 3 : 0);
    const stepDur = 60 / bpm / 2; // 8th-note grid
    if (!Number.isFinite(stepDur) || stepDur <= 0.04) return;

    // Catch up cleanly if the tab/frame stalled
    if (!Number.isFinite(this.nextGrooveTime) || this.nextGrooveTime < this.ctx.currentTime - 0.25) {
      this.nextGrooveTime = this.ctx.currentTime + 0.04;
    }

    const lookahead = 0.16;
    let scheduledCount = 0;
    while (this.nextGrooveTime < this.ctx.currentTime + lookahead && scheduledCount < 8) {
      this.triggerGrooveStep(this.grooveStep, this.nextGrooveTime, stepDur);
      this.nextGrooveTime += stepDur;
      this.grooveStep = (this.grooveStep + 1) % 64; // 8 bars of 8th notes
      scheduledCount += 1;
    }
  }

  private triggerGrooveStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.musicFilter) return;

    const bar = Math.floor(step / 8) % 4; // 4-bar chord cycle: Dm -> Bb -> C -> Am
    const phraseB = step >= 32; // Second 4 bars add subtle octave/melodic variation
    const sub = step % 8;

    const bassRoots = [73.42, 58.27, 65.41, 55.0]; // D2, Bb1, C2, A1
    const padChords: readonly [number, number, number][] = [
      [293.66, 349.23, 440.0], // Dm
      [233.08, 293.66, 349.23], // Bb
      [261.63, 329.63, 392.0], // C
      [220.0, 261.63, 329.63], // Am
    ];
    const root = bassRoots[bar];
    const intensity = this.musicIntensity;
    const quietMode = this.musicIsRefueling || intensity < 0.12;

    // 1. Warm pad swell on bar downbeat (always gentle, keeps harmonic anchor)
    if (sub === 0) {
      const chord = padChords[bar];
      const padVol = quietMode ? 0.045 : 0.055;
      chord.forEach((freq) => {
        const o = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, time);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(padVol, time + stepDur * 1.4);
        g.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 7.6);
        o.connect(g);
        g.connect(this.musicFilter!);
        o.start(time);
        o.stop(time + stepDur * 7.8);
      });
    }

    // 2. Warm bassline: sparse when slow, driving off-beat bounce when cruising
    const playBass =
      sub === 0 ||
      sub === 4 ||
      (!quietMode && (sub === 2 || sub === 6 || (phraseB && sub === 7)));
    if (playBass) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      const octaveUp = !quietMode && (sub === 2 || sub === 6 || (phraseB && sub === 7));
      const freq = octaveUp ? root * 2 : root;
      o.frequency.setValueAtTime(freq, time);
      const bassGain = quietMode ? 0.16 : 0.22 + intensity * 0.06;
      const dur = octaveUp ? stepDur * 0.78 : stepDur * 1.45;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(bassGain, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g);
      g.connect(this.musicFilter);
      o.start(time);
      o.stop(time + dur + 0.02);
    }

    // 3. Soft rounded kick on quarter beats once moving
    if (!quietMode && (sub === 0 || sub === 2 || sub === 4 || sub === 6)) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(98, time);
      o.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      const kickVol = 0.22 + intensity * 0.1;
      g.gain.setValueAtTime(kickVol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      o.connect(g);
      g.connect(this.musicFilter);
      o.start(time);
      o.stop(time + 0.13);
    }

    // 4. Subtle closed hi-hat on off-beats (very low gain, never harsh)
    if (!quietMode && intensity > 0.25 && this.hatNoiseBuffer && (sub === 1 || sub === 3 || sub === 5 || sub === 7)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.hatNoiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, time);
      const g = this.ctx.createGain();
      const hatVol = (sub === 3 || sub === 7 ? 0.032 : 0.02) * (0.6 + intensity * 0.4);
      g.gain.setValueAtTime(hatVol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicFilter);
      src.start(time);
    }

    // 5. Catchy pentatonic pluck motif when fast / boosting / Raja Fever
    if (!quietMode && (intensity > 0.52 || this.musicFeverActive)) {
      // D minor pentatonic: D5, F5, G5, A5, C6
      const motifA = [587.33, 0, 698.46, 783.99, 0, 880.0, 783.99, 698.46];
      const motifB = [880.0, 0, 1046.5, 880.0, 783.99, 0, 698.46, 587.33];
      const note = (phraseB ? motifB : motifA)[sub];
      if (note > 0) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(note, time);
        const pluckVol = this.musicFeverActive ? 0.068 : 0.048;
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(pluckVol, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 0.9);
        o.connect(g);
        g.connect(this.musicFilter);
        o.start(time);
        o.stop(time + stepDur * 0.95);
      }
    }
  }

  private syncMusicPlayback(): void {
    if (!this.unlocked) return;

    // No menu MP3: 'menu' and 'none' simply keep the procedural groove silent.
    const wantPlay = !this.musicMuted && !this.tabHidden && this.musicMode === 'play';

    if (wantPlay) {
      this.startGrooveScheduler();
    } else {
      this.stopGrooveScheduler();
    }
    this.syncMusicBusGain();
  }

  /**
   * Voice lines play immediately on their own lane. They never wait behind an
   * impact SFX in the queue, so the line lands on the same frame as the event.
   */
  private playVoiceClip(path: string, volume = 0.34): void {
    const el = this.voiceCache.get(path);
    if (!el || this.sfxMuted || !this.unlocked || this.tabHidden) return;
    if (!el.paused && !el.ended) return; // never restart a line mid-sentence

    el.currentTime = 0;
    el.volume = volume;
    this.voiceClipCount += 1;
    this.syncMusicBusGain();

    const finish = () => {
      el.onended = null;
      const timer = this.voiceTimers.get(el);
      if (timer) clearTimeout(timer);
      this.voiceTimers.delete(el);
      this.voiceClipCount = Math.max(0, this.voiceClipCount - 1);
      this.syncMusicBusGain();
    };
    el.onended = finish;
    this.voiceTimers.set(
      el,
      setTimeout(() => {
        if (!el.paused && !el.ended) {
          el.pause();
          el.currentTime = 0;
        }
        finish();
      }, 12000)
    );
    void el.play().catch(finish);
  }

  /** Stop every active voice line (used on mute, game over and dispose). */
  private stopVoices(): void {
    for (const el of this.voiceCache.values()) {
      const timer = this.voiceTimers.get(el);
      if (timer) clearTimeout(timer);
      this.voiceTimers.delete(el);
      el.onended = null;
      if (!el.paused) {
        el.pause();
        el.currentTime = 0;
      }
    }
    this.voiceClipCount = 0;
    this.smashVoiceEndsAtMs = 0;
  }

  /**
   * Only one smash-reaction line may speak at a time. Rider shouts and the
   * accident announcement used to fire together with the impact clip and each
   * other, which buried the smash under 2-3 voices.
   */
  private claimSmashVoice(path: string, gapKey?: string, gapMs = 0): boolean {
    const nowMs = performance.now();
    if (nowMs < this.smashVoiceEndsAtMs || this.voiceClipCount > 0) return false;
    if (gapKey) {
      const last = this.sfxLastMs.get(gapKey);
      if (last !== undefined && nowMs - last < gapMs) return false;
      this.sfxLastMs.set(gapKey, nowMs);
    }
    const el = this.voiceCache.get(path);
    const durationMs = el && Number.isFinite(el.duration) ? el.duration * 1000 : 2200;
    this.smashVoiceEndsAtMs = nowMs + Math.min(Math.max(durationMs + 200, 1200), 5000);
    return true;
  }

  private playMp3Clip(
    path: string,
    volume = 0.3,
    priority = 60,
    maxWaitMs = 6000,
    laneKey = path
  ): void {
    const base = this.sfxCache.get(path);
    if (!base) return;

    this.enqueueSfx(laneKey, priority, (done) => {
      base.currentTime = 0;
      base.volume = volume;
      this.activeSfxClip = base;
      this.syncMusicBusGain();
      base.onended = () => {
        base.onended = null;
        done();
      };
      const durationMs = Number.isFinite(base.duration) ? base.duration * 1000 : 0;
      this.sfxWatchdog = setTimeout(() => {
        if (!base.paused && !base.ended) {
          base.pause();
          base.currentTime = 0;
        }
        base.onended = null;
        done();
      }, Math.min(Math.max(durationMs + 1500, 10000), 20000));
      void base.play().catch(() => {
        base.onended = null;
        done();
      });
    }, maxWaitMs);
  }

  public setMuted(mute: boolean): void {
    this.setSfxMuted(mute);
    this.setMusicMuted(mute);
  }

  // SFX cover both the synthesised Web Audio graph (engine, horns, impacts)
  // routed through masterGain and the MP3 one-shots. Music uses its own
  // bus + menu element, so the two can be toggled independently.
  public setSfxMuted(mute: boolean): void {
    this.sfxMuted = mute;
    saveMutePref(SFX_MUTE_STORAGE_KEY, mute);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : MASTER_SFX_GAIN, this.ctx.currentTime, 0.04);
    }
    if (mute) {
      this.sfxQueue = [];
      this.activeSfxClip?.pause();
      this.activeSfxClip = null;
      this.finishActiveSfx?.();
      this.stopVoices();
    }
    this.syncLoopingSfx();
  }

  public setMusicMuted(mute: boolean): void {
    this.musicMuted = mute;
    saveMutePref(MUSIC_MUTE_STORAGE_KEY, mute);
    this.syncMusicPlayback();
  }

  public isMuted(): boolean {
    return this.sfxMuted || this.musicMuted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  private syncLoopingSfx(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const canPlayLoop = this.unlocked && !this.sfxMuted && !this.tabHidden;

    if (this.sirenGain) {
      const targetSiren = canPlayLoop && this.sirenActive ? 0.11 + this.sirenProximity * 0.16 : 0;
      this.sirenGain.gain.setTargetAtTime(targetSiren, now, 0.12);
    }
    if (this.heliGain) {
      const targetHeli = canPlayLoop && this.heliSoundActive ? 0.95 : 0;
      this.heliGain.gain.setTargetAtTime(targetHeli, now, 0.16);
    }
    if (this.driftGain) {
      const targetDrift = canPlayLoop && this.driftScreechIntensity > 0.06 ? this.driftScreechIntensity * 0.22 : 0;
      this.driftGain.gain.setTargetAtTime(targetDrift, now, 0.05);
    }
  }

  public updateDriftScreech(intensity: number, active: boolean): void {
    const next = active ? Math.max(0, Math.min(1, intensity)) : 0;
    this.driftScreechIntensity = next;
    if (!this.ctx || !this.driftGain || !this.driftFilter) return;
    const now = this.ctx.currentTime;
    const canPlay = this.unlocked && !this.sfxMuted && !this.tabHidden && next > 0.06;
    this.driftFilter.frequency.setTargetAtTime(1380 + next * 560, now, 0.05);
    this.driftGain.gain.setTargetAtTime(canPlay ? next * 0.22 : 0, now, 0.04);
  }

  public setPoliceSirenActive(active: boolean, proximityNorm = 0.7): void {
    this.sirenActive = active;
    this.sirenProximity = Math.max(0, Math.min(1, proximityNorm));
    this.syncLoopingSfx();
  }

  public setHelicopterSoundActive(active: boolean): void {
    if (this.heliSoundActive === active) return;
    this.heliSoundActive = active;
    this.syncLoopingSfx();
  }

  public updateEngine(
    speedKmh: number,
    isBoosting: boolean,
    active: boolean,
    tier: 1 | 2 | 3 = 1,
    throttleActive = false
  ): void {
    this.engineSound?.update(
      speedKmh,
      isBoosting,
      active,
      tier,
      throttleActive,
      this.tabHidden,
      this.activeSfxKey !== null || this.voiceClipCount > 0
    );
  }

  public playHorn(pitchScale = 1, isAmbient = false): void {
    if (!isAmbient) {
      this.playMp3Clip(AUDIO_PATHS.bikeHorn, 0.42, 45, 1000);
      return;
    }

    // Keep ambient traffic horns rare and varied; the player bike uses its own MP3.
    if (!this.sfxGapOk('ambientHorn', this.ambientHornGapMs)) return;
    this.ambientHornGapMs = 9000 + Math.random() * 9000;
    pitchScale *= 0.82 + Math.random() * 0.42;

    this.playProceduralSfx('horn', 0.22, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      o1.type = 'sawtooth';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(380 * pitchScale, now);
      o2.frequency.setValueAtTime(478 * pitchScale, now);
      g.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.11, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      o1.connect(g);
      o2.connect(g);
      g.connect(sfxGain);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.22);
      o2.stop(now + 0.22);
    }, 10);
  }

  public playDing(combo = 1): void {
    // Combo dings fire in bursts — keep them chimey, not machine-gun.
    if (!this.sfxGapOk('ding', 280)) return;
    this.playProceduralSfx('ding', 0.19, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const f = 540 + Math.min(combo, 10) * 58;
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(g);
      g.connect(sfxGain);
      o.start(now);
      o.stop(now + 0.19);
    }, 20);
  }

  public playWhoosh(): void {
    // Near-miss swishes come in chains — a short breather keeps them special.
    if (!this.sfxGapOk('whoosh', 600)) return;
    this.playProceduralSfx('whoosh', 0.28, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const bufSize = Math.floor(ctx.sampleRate * 0.28);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.25);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

      src.connect(filter);
      filter.connect(g);
      g.connect(sfxGain);
      src.start(now);
    }, 15);
  }

  public playSmash(): void {
    // A crowd can wreck 2-3 vehicles in the same instant. Play ONE impact clip
    // and drop the rest, so a smash stays punchy instead of becoming a pile-up
    // of overlapping sound. The breather follows the clip's real duration.
    const nowMs = performance.now();
    if (nowMs < this.smashClipEndsAtMs) return;
    if (!this.sfxGapOk('smash', SMASH_BREAK_MS)) return;

    const smashClips = [AUDIO_PATHS.smash1, AUDIO_PATHS.smash3];
    this.smashIndex = this.pickClipIndex(smashClips.length, this.smashIndex);
    const clip = smashClips[this.smashIndex];

    const el = this.sfxCache.get(clip);
    const clipMs = el && Number.isFinite(el.duration) ? el.duration * 1000 : 2000;
    this.smashClipEndsAtMs = nowMs + Math.min(Math.max(clipMs + 120, 900), 4500);

    // Dedicated lane + short wait: no second smash can stack or queue behind it.
    this.playMp3Clip(clip, 0.3, 75, 900, 'smashImpact');
  }

  public playAccidentAnnouncement(): void {
    // Announcement is a long dramatic voice line: play it ONCE per ride only,
    // never again and again on every crash event.
    if (this.announcementPlayedThisRide) return;
    const nowMs = performance.now();
    if (nowMs - this.lastAnnouncementMs < 9500) return;
    if (!this.claimSmashVoice(AUDIO_PATHS.accidentAnnouncement)) return;
    this.lastAnnouncementMs = nowMs;
    this.announcementPlayedThisRide = true;
    this.playVoiceClip(AUDIO_PATHS.accidentAnnouncement, 0.34);
  }

  /** Call when a new ride starts so one-shot sounds (accident announcement) can play again. */
  public resetRideAudio(): void {
    this.announcementPlayedThisRide = false;
    this.lastAnnouncementMs = 0;
    this.smashIndex = -1;
    this.smashClipEndsAtMs = 0;
    this.smashVoiceEndsAtMs = 0;
    this.policeVoiceIndex = -1;
    this.riderShoutIndex = -1;
    this.riderCrashIndex = -1;
    this.engineSound?.reset();
  }

  public playBigCrash(): void {
    this.setMusicMode('none');
    this.playMp3Clip(AUDIO_PATHS.bigCrash, 0.36, 100, 8000);
  }

  public playSlap(): void {
    this.playProceduralSfx('slap', 0.22, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;

      const bufferLength = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < bufferLength; i++) {
        samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferLength, 2);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1500, now);
      filter.frequency.exponentialRampToValueAtTime(500, now + 0.18);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.38, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(sfxGain);
      noise.start(now);

      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(150, now);
      thump.frequency.exponentialRampToValueAtTime(65, now + 0.12);
      thumpGain.gain.setValueAtTime(0.24, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thump.connect(thumpGain);
      thumpGain.connect(sfxGain);
      thump.start(now);
      thump.stop(now + 0.15);
    }, 90, 8000);
  }

  public playThud(): void {
    // Scraping a wall fires this constantly — space the booms out a bit.
    if (!this.sfxGapOk('thud', 650)) return;
    this.playProceduralSfx('thud', 0.14, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(125, now);
      o.frequency.exponentialRampToValueAtTime(48, now + 0.12);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      o.connect(g);
      g.connect(sfxGain);
      o.start(now);
      o.stop(now + 0.14);
    }, 25);
  }

  public playPedHit(): void {
    this.playMp3Clip(AUDIO_PATHS.pedHit, 0.32, 85, 6000);
  }

  public playViolation(): void {
    if (!this.sfxGapOk('violation', 1500)) return;
    this.playProceduralSfx('violation', 0.23, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(280, now);
      o.frequency.setValueAtTime(390, now + 0.08);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(sfxGain);
      o.start(now);
      o.stop(now + 0.23);
    }, 30);
  }

  public playPoliceSirenPulse(proximityNorm = 0.6): void {
    if (this.sfxMuted || !this.unlocked || proximityNorm <= 0.05) return;
    if (!this.sfxGapOk('policeSiren', 2400)) return;
    const vol = 0.035 + Math.min(1, Math.max(0, proximityNorm)) * 0.055;
    this.playProceduralSfx('policeSiren', 0.56, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);

      o.frequency.setValueAtTime(660, now);
      o.frequency.linearRampToValueAtTime(920, now + 0.24);
      o.frequency.linearRampToValueAtTime(680, now + 0.52);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.04);
      g.gain.setValueAtTime(vol, now + 0.44);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      o.connect(filter);
      filter.connect(g);
      g.connect(sfxGain);
      o.start(now);
      o.stop(now + 0.56);
    }, 18, 800);
  }

  public playPoliceComing(): void {
    if (!this.sfxGapOk('policeComing', 9000)) return;
    this.playVoiceClip(AUDIO_PATHS.policeComing, 0.42);
  }

  /** Picks one of the six numbered DMP lines at random whenever police are in sight. */
  public playPoliceVoice(): void {
    if (!this.sfxGapOk('policeVoice', 8000)) return;
    this.policeVoiceIndex = this.pickClipIndex(POLICE_VOICE_PATHS.length, this.policeVoiceIndex);
    this.playVoiceClip(POLICE_VOICE_PATHS[this.policeVoiceIndex], 0.38);
  }

  /** One-shot "we're tracking you" line when the pursuit begins. */
  public playPoliceTracing(): void {
    if (!this.sfxGapOk('policeTracing', 12000)) return;
    this.playVoiceClip(AUDIO_PATHS.policeTracing, 0.38);
  }

  /** Rider's shout when smashing/hitting a police vehicle. */
  public playRiderBullyingPolice(): void {
    const path = AUDIO_PATHS.riderBullyingPolice;
    if (!this.claimSmashVoice(path, 'riderBullyingPolice', 8000)) return;
    this.playVoiceClip(path, 0.36);
  }

  /** Rider's yell when weaving past or smashing an ordinary small vehicle. */
  public playRiderShoutAtSmallVehicles(): void {
    const nextIndex = this.pickClipIndex(RIDER_SHOUT_PATHS.length, this.riderShoutIndex);
    const path = RIDER_SHOUT_PATHS[nextIndex];
    if (!this.claimSmashVoice(path, 'riderSmallVehicleShout', 7000)) return;
    this.riderShoutIndex = nextIndex;
    this.playVoiceClip(path, 0.34);
  }

  /** Rider telling other vehicles to get out of the way on a gentle bump. */
  public playRiderTellOtherVehicles(): void {
    if (!this.sfxGapOk('riderTellVehicles', 9000)) return;
    this.playVoiceClip(AUDIO_PATHS.riderTellVehicles, 0.34);
  }

  /** Random rider cry on a big crash, layered under the crash SFX. */
  public playRiderCrash(): void {
    if (!this.sfxGapOk('riderCrash', 4000)) return;
    const crashPaths = [AUDIO_PATHS.riderCrash, AUDIO_PATHS.riderCrash2];
    this.riderCrashIndex = this.pickClipIndex(crashPaths.length, this.riderCrashIndex);
    this.playVoiceClip(crashPaths[this.riderCrashIndex], 0.38);
  }

  /** Generic rider outburst that occasionally rides along with a speed quip. */
  public playRiderRandomVoice(): void {
    if (!this.sfxGapOk('riderRandomVoice', 22000)) return;
    this.playVoiceClip(AUDIO_PATHS.riderRandom, 0.3);
  }

  public playRefuelTick(fuelPercent: number): void {
    const perfNow = performance.now();
    if (perfNow - this.lastRefuelBeep < 900) return;
    this.lastRefuelBeep = perfNow;
    this.playProceduralSfx('refuelTick', 0.11, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(360 + (fuelPercent / 100) * 420, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.13, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(sfxGain);
      o.start(now);
      o.stop(now + 0.11);
    }, 10, 1000);
  }

  /**
   * Short voice line that plays once when the rider stops at a fuel pump and
   * refueling begins. It is queued with priority over the recurring pump ticks.
   */
  public playFuelVoice(): void {
    if (!this.sfxGapOk('fuelVoice', 4000)) return;
    this.playVoiceClip(AUDIO_PATHS.fuelVoice, 0.34);
  }

  public playTankFull(): void {
    this.playProceduralSfx('tankFull', 0.34, (sfxGain, now) => {
      [523, 659, 784].forEach((freq, idx) => {
        const o = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.07);
        g.gain.setValueAtTime(0.18, now + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.18);
        o.connect(g);
        g.connect(sfxGain);
        o.start(now + idx * 0.07);
        o.stop(now + idx * 0.07 + 0.19);
      });
    }, 50, 5000);
  }

  public playShowroomOpen(): void {
    this.playProceduralSfx('showroomOpen', 0.35, (sfxGain, now) => {
      [587.33, 880].forEach((freq, idx) => {
        const o = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + idx * 0.09);
        g.gain.setValueAtTime(0.16, now + idx * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25);
        o.connect(g);
        g.connect(sfxGain);
        o.start(now + idx * 0.09);
        o.stop(now + idx * 0.09 + 0.26);
      });
    }, 30, 5000);
  }

  public playUpgradeFanfare(): void {
    this.playProceduralSfx('upgradeFanfare', 0.7, (sfxGain, now) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const o = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.08);
        g.gain.setValueAtTime(0.22, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.34);
        o.connect(g);
        g.connect(sfxGain);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.36);
      });
    }, 40, 5000);
  }

  public playGameOver(): void {
    this.setMusicMode('none');
    // Game over always wins: cut any in-progress voice and start immediately.
    this.stopVoices();
    this.playVoiceClip(AUDIO_PATHS.gameOver, 0.34);
  }

  public dispose(): void {
    this.setMusicMode('none');
    this.stopGrooveScheduler();
    this.sfxQueue = [];
    this.activeSfxClip?.pause();
    this.activeSfxClip = null;
    this.finishActiveSfx?.();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.stopVoices();
    for (const el of [...this.sfxCache.values(), ...this.voiceCache.values()]) {
      el.pause();
      el.src = '';
    }
    this.sfxCache.clear();
    this.voiceCache.clear();
    this.voiceTimers.clear();

    try {
      this.engineSound?.dispose();
      this.sirenOsc?.stop();
      this.sirenLfo?.stop();
      this.heliNoiseSource?.stop();
      this.heliSubOsc?.stop();
      this.heliRotorLfo?.stop();
      this.driftNoiseSource?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}

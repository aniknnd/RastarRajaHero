/**
 * Hybrid Audio Manager for DTA - Dhata Te Achi:
 * - Plays the 9 uploaded Bangla/arcade MP3s from /assets/aistudio/*
 * - Layers procedural Web Audio engine synth, horns, near-miss chimes,
 *   wall thuds, refueling ticks, and crisp impact crunch underneath.
 */

const AUDIO_PATHS = {
  musicMenu: `${import.meta.env.BASE_URL}assets/aistudio/music_menu_70aa1b6a.mp3`,
  accidentAnnouncement: `${import.meta.env.BASE_URL}assets/aistudio/accident_sound_58477596.mp3`,
  bigCrash: `${import.meta.env.BASE_URL}assets/aistudio/big_crash_c8b03ff0.mp3`,
  gameOver: `${import.meta.env.BASE_URL}assets/aistudio/game_over_d533bd70.mp3`,
  slapReact: `${import.meta.env.BASE_URL}assets/aistudio/game_over-_c69626c2.mp3`,
  pedHit: `${import.meta.env.BASE_URL}assets/aistudio/ped_hit_7cd56047.mp3`,
  fuelVoice: `${import.meta.env.BASE_URL}assets/aistudio/fuel_voice.mp3`,
  smash1: `${import.meta.env.BASE_URL}assets/aistudio/smash_6ba140df.mp3`,
  smash2: `${import.meta.env.BASE_URL}assets/aistudio/smash2_93873c2b.mp3`,
  smash3: `${import.meta.env.BASE_URL}assets/aistudio/smash3_f2919cb0.mp3`,
} as const;

export type MusicMode = 'menu' | 'play' | 'none';

export type MusicDynamicState = {
  speedNorm?: number;
  isBoosting?: boolean;
  feverActive?: boolean;
  isRefueling?: boolean;
  paused?: boolean;
};

const SFX_MUTE_STORAGE_KEY = 'dta_sfx_muted';
const MUSIC_MUTE_STORAGE_KEY = 'dta_music_muted';
const MASTER_SFX_GAIN = 0.2;
const MENU_MUSIC_VOLUME = 0.12;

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
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private menuMusic: HTMLAudioElement | null = null;
  private menuFadeTimer: ReturnType<typeof setInterval> | null = null;
  private menuTargetVolume = 0;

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
  private smashIndex = 0;
  private impactCount = 0;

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

  private shouldPlayImpactSound(): boolean {
    this.impactCount += 1;
    if (this.impactCount < 3) return false;
    this.impactCount = 0;
    return true;
  }

  constructor() {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      // Loop gently in the background at a comfortable level; faded in/out smoothly.
      this.menuMusic = this.createTrack(AUDIO_PATHS.musicMenu, true, 0);

      for (const path of Object.values(AUDIO_PATHS)) {
        if (path === AUDIO_PATHS.musicMenu) continue;
        this.sfxCache.set(path, this.createTrack(path, false, 0.28));
      }

      // Retry AudioContext.resume() when the tab becomes visible again — mobile
      // browsers suspend the context when backgrounded and don't auto-resume.
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private createTrack(src: string, loop: boolean, volume: number): HTMLAudioElement {
    const el = new Audio(src);
    el.loop = loop;
    el.preload = 'auto';
    el.volume = volume;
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

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 320;
          filter.Q.value = 2.4;

          const engineGain = ctx.createGain();
          engineGain.gain.value = 0.0;

          const osc1 = ctx.createOscillator();
          osc1.type = 'sawtooth';
          osc1.frequency.value = 54;

          const osc2 = ctx.createOscillator();
          osc2.type = 'triangle';
          osc2.frequency.value = 108;

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(engineGain);
          engineGain.connect(master);

          osc1.start();
          osc2.start();

          this.ctx = ctx;
          this.masterGain = master;
          this.musicGain = musicGain;
          this.musicFilter = musicFilter;
          this.hatNoiseBuffer = hatBuf;
          this.engineOsc = osc1;
          this.engineSubOsc = osc2;
          this.engineFilter = filter;
          this.engineGain = engineGain;
          this.initialized = true;
        }
      } catch {
        // Safe fallback
      }
    } else if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.syncMusicPlayback();
      }).catch(() => {});
    }

    this.syncMusicPlayback();
  }

  /** Pause music when backgrounded; resume AudioContext + music when visible again. */
  private handleVisibilityChange = (): void => {
    this.tabHidden = document.visibilityState === 'hidden';
    if (this.tabHidden) {
      if (this.menuMusic && !this.menuMusic.paused) {
        this.menuMusic.pause();
      }
      this.syncMusicBusGain();
      return;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.syncMusicPlayback();
      }).catch(() => {});
    }
    this.syncMusicPlayback();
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

  private fadeMenuVolume(target: number, durationMs: number, pauseOnZero: boolean): void {
    if (!this.menuMusic) return;
    this.menuTargetVolume = target;
    if (this.menuFadeTimer) {
      clearInterval(this.menuFadeTimer);
      this.menuFadeTimer = null;
    }
    const start = this.menuMusic.volume;
    if (Math.abs(start - target) < 0.005) {
      this.menuMusic.volume = target;
      if (pauseOnZero && target <= 0 && !this.menuMusic.paused) {
        this.menuMusic.pause();
        this.menuMusic.currentTime = 0;
      }
      return;
    }
    const steps = Math.max(1, Math.round(durationMs / 30));
    let step = 0;
    this.menuFadeTimer = setInterval(() => {
      if (!this.menuMusic) {
        if (this.menuFadeTimer) clearInterval(this.menuFadeTimer);
        this.menuFadeTimer = null;
        return;
      }
      step += 1;
      const t = Math.min(1, step / steps);
      this.menuMusic.volume = Math.max(0, Math.min(1, start + (this.menuTargetVolume - start) * t));
      if (t >= 1) {
        if (this.menuFadeTimer) clearInterval(this.menuFadeTimer);
        this.menuFadeTimer = null;
        if (pauseOnZero && this.menuTargetVolume <= 0 && !this.menuMusic.paused) {
          this.menuMusic.pause();
          this.menuMusic.currentTime = 0;
        }
      }
    }, 30);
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
    const duckFactor = this.activeSfxClip ? 0.3 : 1.0;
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

    // Catch up cleanly if the tab/frame stalled
    if (this.nextGrooveTime < this.ctx.currentTime - 0.25) {
      this.nextGrooveTime = this.ctx.currentTime + 0.04;
    }

    const lookahead = 0.16;
    while (this.nextGrooveTime < this.ctx.currentTime + lookahead) {
      this.triggerGrooveStep(this.grooveStep, this.nextGrooveTime, stepDur);
      this.nextGrooveTime += stepDur;
      this.grooveStep = (this.grooveStep + 1) % 64; // 8 bars of 8th notes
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

    const wantMenu = !this.musicMuted && !this.tabHidden && this.musicMode === 'menu';
    const wantPlay = !this.musicMuted && !this.tabHidden && this.musicMode === 'play';

    if (this.menuMusic) {
      if (wantMenu) {
        if (this.menuMusic.paused) {
          this.menuMusic.volume = 0;
          void this.menuMusic.play().then(() => {
            this.fadeMenuVolume(MENU_MUSIC_VOLUME, 650, false);
          }).catch(() => {});
        } else {
          this.fadeMenuVolume(MENU_MUSIC_VOLUME, 350, false);
        }
      } else if (!this.menuMusic.paused) {
        this.fadeMenuVolume(0, 420, true);
      }
    }

    if (wantPlay) {
      this.startGrooveScheduler();
    } else {
      this.stopGrooveScheduler();
    }
    this.syncMusicBusGain();
  }

  private playMp3Clip(path: string, volume = 0.3, priority = 60, maxWaitMs = 6000): void {
    const base = this.sfxCache.get(path);
    if (!base) return;

    this.enqueueSfx(path, priority, (done) => {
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
    }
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

  public updateEngine(speedKmh: number, isBoosting: boolean, active: boolean, tier: 1 | 2 | 3 = 1): void {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const absSpeed = Math.abs(speedKmh);
    const norm = Math.min(absSpeed / 180, 1);
    const tierShift = tier === 3 ? 1.24 : tier === 2 ? 1.12 : 1.0;
    const baseFreq = (42 + norm * 124 + (isBoosting ? 26 : 0)) * tierShift;
    const cutoff = (210 + norm * 920 + (isBoosting ? 460 : 0)) * tierShift;
    const gain = 0.05 + norm * 0.09 + (isBoosting ? 0.035 : 0);

    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * (tier === 3 ? 1.5 : 1.98), now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
    this.engineGain.gain.setTargetAtTime(gain, now, 0.06);
  }

  public playHorn(pitchScale = 1, isAmbient = false): void {
    if (isAmbient) {
      // Traffic honks in the distance: keep them, but rare and varied,
      // so the SAME honk never repeats like a loop.
      if (!this.sfxGapOk('ambientHorn', this.ambientHornGapMs)) return;
      this.ambientHornGapMs = 9000 + Math.random() * 9000; // next honk in 9-18s
      pitchScale *= 0.8 + Math.random() * 0.45; // vary every honk
    }
    this.playProceduralSfx('horn', 0.25, (sfxGain, now) => {
      const ctx = this.ctx;
      if (!ctx) return;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(410 * pitchScale, now);
      o2.frequency.setValueAtTime(515 * pitchScale, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.14, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o1.connect(g);
      o2.connect(g);
      g.connect(sfxGain);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.25);
      o2.stop(now + 0.25);
    }, isAmbient ? 10 : 30);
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
    if (!this.shouldPlayImpactSound()) return;
    const smashClips = [AUDIO_PATHS.smash2, AUDIO_PATHS.smash1, AUDIO_PATHS.smash3];
    const clip = smashClips[this.smashIndex % smashClips.length];
    this.smashIndex += 1;
    this.playMp3Clip(clip, 0.3, 75, 8000);
  }

  public playAccidentAnnouncement(): void {
    // Announcement is a long dramatic voice line: play it ONCE per ride only,
    // never again and again on every crash event.
    if (this.announcementPlayedThisRide) return;
    const nowMs = performance.now();
    if (nowMs - this.lastAnnouncementMs < 9500) return;
    this.lastAnnouncementMs = nowMs;
    this.announcementPlayedThisRide = true;
    this.playMp3Clip(AUDIO_PATHS.accidentAnnouncement, 0.34, 85, 8000);
  }

  /** Call when a new ride starts so one-shot sounds (accident announcement) can play again. */
  public resetRideAudio(): void {
    this.announcementPlayedThisRide = false;
    this.lastAnnouncementMs = 0;
    this.impactCount = 0;
  }

  public playBigCrash(): void {
    this.setMusicMode('none');
    this.playMp3Clip(AUDIO_PATHS.bigCrash, 0.36, 100, 8000);
  }

  public playSlap(): void {
    this.playMp3Clip(AUDIO_PATHS.slapReact, 0.34, 90, 8000);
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
    if (!this.shouldPlayImpactSound()) return;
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
    this.playMp3Clip(AUDIO_PATHS.fuelVoice, 0.34, 70, 8000);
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
    this.playMp3Clip(AUDIO_PATHS.gameOver, 0.34, 100, 8000);
  }

  public dispose(): void {
    this.setMusicMode('none');
    this.stopGrooveScheduler();
    if (this.menuFadeTimer) {
      clearInterval(this.menuFadeTimer);
      this.menuFadeTimer = null;
    }
    this.sfxQueue = [];
    this.activeSfxClip?.pause();
    this.activeSfxClip = null;
    this.finishActiveSfx?.();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (this.menuMusic) {
      this.menuMusic.pause();
      this.menuMusic.src = '';
    }
    for (const el of this.sfxCache.values()) {
      el.pause();
      el.src = '';
    }
    this.sfxCache.clear();

    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}

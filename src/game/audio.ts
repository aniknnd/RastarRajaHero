/**
 * Hybrid Audio Manager for DTA - Deshe Thaki Ami:
 * - Plays uploaded Bangla/arcade MP3s from /assets/aistudio/*
 * - Layers procedural Web Audio engine synth, horns, near-miss chimes,
 *   wall thuds, refueling ticks, and crisp impact crunch underneath.
 */

const AUDIO_PATHS = {
  musicMenu: `${import.meta.env.BASE_URL}assets/aistudio/music_menu_70aa1b6a.mp3`,
  accidentAnnouncement: `${import.meta.env.BASE_URL}assets/aistudio/accident_sound_58477596.mp3`,
  bigCrash: `${import.meta.env.BASE_URL}assets/aistudio/big_crash_c8b03ff0.mp3`,
  gameOver: `${import.meta.env.BASE_URL}assets/aistudio/game_over-_c69626c2.mp3`,
  pedHit: `${import.meta.env.BASE_URL}assets/aistudio/ped_hit_7cd56047.mp3`,
  fuelVoice: `${import.meta.env.BASE_URL}assets/aistudio/fuel_voice.mp3`,
  smash1: `${import.meta.env.BASE_URL}assets/aistudio/smash_6ba140df.mp3`,
  smash2: `${import.meta.env.BASE_URL}assets/aistudio/smash2_93873c2b.mp3`,
  smash3: `${import.meta.env.BASE_URL}assets/aistudio/smash3_f2919cb0.mp3`,
  policeComing: `${import.meta.env.BASE_URL}assets/aistudio/police_coming_sound_7d87293b.mp3`,
  bikeHorn: `${import.meta.env.BASE_URL}assets/aistudio/bike_horn.mp3`,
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
  private engineHarmonicOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineHarmonicGain: GainNode | null = null;
  private engineSubGain: GainNode | null = null;
  private engineLfo: OscillatorNode | null = null;
  private engineLfoGain: GainNode | null = null;
  private engineAmpLfoGain: GainNode | null = null;
  private enginePulseGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineLowPeakFilter: BiquadFilterNode | null = null;
  private enginePeakFilter: BiquadFilterNode | null = null;
  private engineIntakeNoise: AudioBufferSourceNode | null = null;
  private engineIntakeFilter: BiquadFilterNode | null = null;
  private engineIntakeGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineRpmSmoothed = 0.08;
  private engineDuck = 1;
  private lastEngineUpdateTime = 0;
  private lastEngineSpeedKmh = 0;
  private engineAccelSmoothed = 0;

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
    // Nothing is played until the first user gesture (unlock()). Preloading
    // here would fire ~11 MP3 requests on every load and compete with the
    // menu's JS/CSS/cover image. play() fetches the file on demand instead.
    el.preload = 'none';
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

          // Asymmetric combustion saturation (warm 2nd-harmonic exhaust compression, no harsh buzz)
          const shaperCurve = new Float32Array(1024);
          for (let i = 0; i < 1024; i++) {
            const x = (i * 2) / 1023 - 1;
            shaperCurve[i] = Math.tanh(x * 1.5 + 0.15 * x * x);
          }
          const engineDrive = ctx.createWaveShaper();
          engineDrive.curve = shaperCurve;
          engineDrive.oversample = '2x';

          // Custom Fourier combustion pulse waveform (rounded exhaust pressure wave, zero synth sawtooth buzz)
          const pulseHarmonics = [0, 1.0, 0.88, 0.72, 0.54, 0.38, 0.25, 0.16, 0.1, 0.055, 0.028, 0.014, 0.006];
          const pulseReal = new Float32Array(pulseHarmonics.length);
          const pulseImag = new Float32Array(pulseHarmonics.length);
          for (let n = 1; n < pulseHarmonics.length; n++) {
            const phase = n * 0.32;
            pulseReal[n] = pulseHarmonics[n] * Math.cos(phase);
            pulseImag[n] = pulseHarmonics[n] * Math.sin(phase);
          }
          const combustionPulseWave = ctx.createPeriodicWave(pulseReal, pulseImag, { disableNormalization: false });

          // Custom exhaust header snarl waveform (emphasizes 2nd-5th throat harmonics under acceleration)
          const snarlHarmonics = [0, 0.28, 0.96, 0.84, 0.62, 0.4, 0.24, 0.13, 0.065, 0.03, 0.012];
          const snarlReal = new Float32Array(snarlHarmonics.length);
          const snarlImag = new Float32Array(snarlHarmonics.length);
          for (let n = 1; n < snarlHarmonics.length; n++) {
            const phase = n * 0.48;
            snarlReal[n] = snarlHarmonics[n] * Math.cos(phase);
            snarlImag[n] = snarlHarmonics[n] * Math.sin(phase);
          }
          const exhaustSnarlWave = ctx.createPeriodicWave(snarlReal, snarlImag, { disableNormalization: false });

          // Resonant muffler and exhaust formants for a bright, high-rev motorcycle note.
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 340;
          filter.Q.value = 0.88;

          const lowPeakFilter = ctx.createBiquadFilter();
          lowPeakFilter.type = 'peaking';
          lowPeakFilter.frequency.value = 165;
          lowPeakFilter.Q.value = 1.25;
          lowPeakFilter.gain.value = 5.0;

          const peakFilter = ctx.createBiquadFilter();
          peakFilter.type = 'peaking';
          peakFilter.frequency.value = 800;
          peakFilter.Q.value = 1.35;
          peakFilter.gain.value = 4.2;

          const enginePulseGain = ctx.createGain();
          enginePulseGain.gain.value = 0.92;

          const engineGain = ctx.createGain();
          engineGain.gain.value = 0.0;

          const engineCompressor = ctx.createDynamicsCompressor();
          engineCompressor.threshold.value = -12;
          engineCompressor.knee.value = 8;
          engineCompressor.ratio.value = 4;
          engineCompressor.attack.value = 0.004;
          engineCompressor.release.value = 0.12;

          const osc1 = ctx.createOscillator();
          osc1.setPeriodicWave(combustionPulseWave);
          osc1.frequency.value = 34;
          const primaryGain = ctx.createGain();
          primaryGain.gain.value = 0.56;

          const oscHarmonic = ctx.createOscillator();
          oscHarmonic.setPeriodicWave(exhaustSnarlWave);
          oscHarmonic.frequency.value = 51.1;
          const harmonicGain = ctx.createGain();
          harmonicGain.gain.value = 0.22;

          const osc2 = ctx.createOscillator();
          osc2.type = 'sine';
          osc2.frequency.value = 34;
          const subGain = ctx.createGain();
          subGain.gain.value = 0.42;

          // Slow mechanical idle/decel chug LFO (smooths out completely at high RPM)
          const engineLfo = ctx.createOscillator();
          engineLfo.type = 'sine';
          engineLfo.frequency.value = 7.8;
          const engineLfoGain = ctx.createGain();
          engineLfoGain.gain.value = 24;
          engineLfo.connect(engineLfoGain);
          engineLfoGain.connect(filter.frequency);

          const engineAmpLfoGain = ctx.createGain();
          engineAmpLfoGain.gain.value = 0.09;
          engineLfo.connect(engineAmpLfoGain);
          engineAmpLfoGain.connect(enginePulseGain.gain);

          // Deep turbulent exhaust-gas roar (brownian low-mid combustion rush, zero static hiss)
          const intakeLen = Math.floor(ctx.sampleRate * 2.0);
          const intakeBuf = ctx.createBuffer(1, intakeLen, ctx.sampleRate);
          const intakeData = intakeBuf.getChannelData(0);
          let intakeLast = 0;
          for (let i = 0; i < intakeLen; i++) {
            const w = Math.random() * 2 - 1;
            intakeLast = (intakeLast + 0.085 * w) / 1.085;
            intakeData[i] = Math.max(-1, Math.min(1, intakeLast * 3.8));
          }
          const intakeNoise = ctx.createBufferSource();
          intakeNoise.buffer = intakeBuf;
          intakeNoise.loop = true;

          const intakeFilter = ctx.createBiquadFilter();
          intakeFilter.type = 'lowpass';
          intakeFilter.frequency.value = 450;
          intakeFilter.Q.value = 1.15;

          const intakeGain = ctx.createGain();
          intakeGain.gain.value = 0.05;

          osc1.connect(primaryGain);
          primaryGain.connect(engineDrive);
          oscHarmonic.connect(harmonicGain);
          harmonicGain.connect(engineDrive);
          osc2.connect(subGain);
          subGain.connect(engineDrive);
          engineDrive.connect(lowPeakFilter);
          lowPeakFilter.connect(filter);
          filter.connect(peakFilter);
          peakFilter.connect(enginePulseGain);
          enginePulseGain.connect(engineGain);

          intakeNoise.connect(intakeFilter);
          intakeFilter.connect(intakeGain);
          intakeGain.connect(engineGain);

          engineGain.connect(engineCompressor);
          engineCompressor.connect(master);

          osc1.start();
          oscHarmonic.start();
          osc2.start();
          engineLfo.start();
          intakeNoise.start();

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
          this.engineOsc = osc1;
          this.engineHarmonicOsc = oscHarmonic;
          this.engineSubOsc = osc2;
          this.engineHarmonicGain = harmonicGain;
          this.engineSubGain = subGain;
          this.engineLfo = engineLfo;
          this.engineLfoGain = engineLfoGain;
          this.engineAmpLfoGain = engineAmpLfoGain;
          this.enginePulseGain = enginePulseGain;
          this.engineFilter = filter;
          this.engineLowPeakFilter = lowPeakFilter;
          this.enginePeakFilter = peakFilter;
          this.engineIntakeNoise = intakeNoise;
          this.engineIntakeFilter = intakeFilter;
          this.engineIntakeGain = intakeGain;
          this.engineGain = engineGain;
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
  }

  /** Pause music when backgrounded; resume AudioContext + music when visible again. */
  private handleVisibilityChange = (): void => {
    this.tabHidden = document.visibilityState === 'hidden';
    if (this.tabHidden) {
      if (this.menuMusic && !this.menuMusic.paused) {
        this.menuMusic.pause();
      }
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
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || this.tabHidden) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.engineRpmSmoothed = 0.06;
      this.engineDuck = 1;
      this.lastEngineSpeedKmh = 0;
      this.engineAccelSmoothed = 0;
      this.lastEngineUpdateTime = now;
      return;
    }

    const dt =
      this.lastEngineUpdateTime > 0
        ? Math.max(0.004, Math.min(0.1, now - this.lastEngineUpdateTime))
        : 0.016;
    this.lastEngineUpdateTime = now;

    const absSpeed = Math.abs(speedKmh);
    const instantAccel = (absSpeed - this.lastEngineSpeedKmh) / dt;
    this.lastEngineSpeedKmh = absSpeed;
    const accelBlend = 1 - Math.exp(-9.5 * dt);
    this.engineAccelSmoothed += (instantAccel - this.engineAccelSmoothed) * accelBlend;

    // Racing-bike rev model: the engine is held near the TOP of its range and
    // only flickers up and down a little (a small per-gear sawtooth plus a slow
    // organic wobble) instead of sweeping the whole tach. That pinned, restless
    // high note is what makes it read as aggressive and race-bred.
    const tierTopKmh = tier === 3 ? 300 : tier === 2 ? 250 : 150;
    const speedRatio = Math.min(1.18, absSpeed / tierTopKmh);
    const highSpeedBlend = Math.max(0, Math.min(1, (speedRatio - 0.55) / 0.45));
    const lowSpeedBlend = Math.max(0, 1 - absSpeed / 65);

    // Acceleration / deceleration load shapes rev-surge and exhaust throat dynamically
    const accelNorm = Math.max(-1, Math.min(1, this.engineAccelSmoothed / 52));
    const decelFactor = accelNorm < -0.08 ? Math.min(1, (-accelNorm - 0.08) / 0.92) : 0;

    const gearPosition = speedRatio * 6;
    const virtualGear = Math.min(5, Math.floor(gearPosition));
    const gearProgress = Math.max(0, Math.min(1, gearPosition - virtualGear));

    const positiveLoad = Math.max(
      0,
      Math.min(
        1.4,
        Math.max(0, accelNorm) * 0.72 +
          (throttleActive ? 0.48 + lowSpeedBlend * 0.18 : 0) +
          (isBoosting ? 0.5 : 0)
      )
    );

    // High pinned rev + small gear sawtooth (the "little ups and downs") + a
    // continuous low-rate wobble so the note never sits perfectly flat.
    const raceRev = 0.8 + gearProgress * 0.13;
    const revWobble =
      (Math.sin(now * 2.2) * 0.6 + Math.sin(now * 3.6 + 0.9) * 0.4) * 0.035 +
      (throttleActive ? Math.sin(now * 9.5) * 0.012 : 0);
    const launchRev = throttleActive ? lowSpeedBlend * 0.2 : 0;
    const accelRev = Math.max(-0.05, Math.min(0.08, accelNorm * 0.08));
    const boostRev = isBoosting ? 0.09 : 0;

    // Blend from a warm idle up to the race range once moving / on the throttle.
    const rideBlend = Math.max(
      throttleActive ? 0.55 : 0,
      Math.min(1, Math.max(0, (absSpeed - 3) / 22))
    );
    const raceTarget = Math.max(
      0.6,
      Math.min(1.32, raceRev + revWobble + launchRev + accelRev + boostRev - decelFactor * 0.16)
    );
    const idleTarget = 0.06 + (throttleActive ? 0.12 + lowSpeedBlend * 0.1 : 0);
    const targetRpm = idleTarget + (raceTarget - idleTarget) * rideBlend;

    const rpmRate = targetRpm > this.engineRpmSmoothed ? 10.5 : 7.2;
    this.engineRpmSmoothed += (targetRpm - this.engineRpmSmoothed) * (1 - Math.exp(-rpmRate * dt));
    const rpm = this.engineRpmSmoothed;

    // Tier-dependent exhaust pulse frequencies rise with engine RPM.
    const idleHz = tier === 3 ? 44 : tier === 2 ? 40 : 35;
    const sweepHz = tier === 3 ? 205 : tier === 2 ? 168 : 128;
    const revFlutter =
      absSpeed > 5
        ? (Math.sin(now * (throttleActive ? 10.5 : 7.5)) * 0.03 +
            Math.sin(now * 4.2 + 0.8) * 0.012) *
          sweepHz
        : 0;
    const baseFreq = idleHz + rpm * sweepHz + revFlutter + (isBoosting ? 12 : 0);

    // Exhaust muffler warmth & throat opening smoothly with RPM and positive load
    const tierFilterScale = tier === 3 ? 1.15 : tier === 2 ? 1.06 : 0.96;
    const cutoff =
      (300 +
        rpm * 1500 +
        positiveLoad * 700 +
        (throttleActive ? 550 + lowSpeedBlend * 350 : 0) -
        decelFactor * 220 +
        (isBoosting ? 420 : 0)) *
      tierFilterScale;

    // Audible, gutsy volume dynamics: quiet warm idle -> roaring full acceleration -> smooth drop on decel
    const gain = Math.max(
      0.22,
      Math.min(
        0.96,
        0.24 +
          Math.pow(Math.min(1.25, rpm), 0.78) * 0.5 +
          positiveLoad * 0.16 +
          (throttleActive ? 0.06 : 0) -
          decelFactor * 0.1 +
          (isBoosting ? 0.1 : 0)
      )
    );

    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.032);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq, now, 0.032);

    if (this.engineHarmonicOsc && this.engineHarmonicGain) {
      // Tier 2/3 get muscular 1.5x twin/triple exhaust snarl; Tier 1 gets 1.995x thumper octave pulse
      const harmonicRatio = tier === 1 ? 1.995 : 1.503;
      this.engineHarmonicOsc.frequency.setTargetAtTime(baseFreq * harmonicRatio, now, 0.032);
      const harmLevel = Math.max(
        0.1,
        Math.min(0.68, 0.13 + rpm * 0.36 + positiveLoad * 0.22 - decelFactor * 0.1)
      );
      this.engineHarmonicGain.gain.setTargetAtTime(harmLevel, now, 0.038);
    }

    if (this.engineSubGain) {
      const subLevel = Math.max(0.24, Math.min(0.52, 0.44 - rpm * 0.12 + decelFactor * 0.08));
      this.engineSubGain.gain.setTargetAtTime(subLevel, now, 0.042);
    }

    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.038);
    if (this.engineLowPeakFilter) {
      this.engineLowPeakFilter.frequency.setTargetAtTime(140 + rpm * 135, now, 0.045);
    }
    if (this.enginePeakFilter) {
      this.enginePeakFilter.frequency.setTargetAtTime(
        (480 + rpm * 950 + (throttleActive ? 220 + lowSpeedBlend * 180 : 0)) * tierFilterScale,
        now,
        0.045
      );
      this.enginePeakFilter.gain.setTargetAtTime(3.4 + positiveLoad * 2.8 - decelFactor * 1.2, now, 0.045);
    }

    // Keep the engine present but well below the one-shot SFX, and duck it
    // further while any horn/crash/pickup is playing so those always cut through
    // the continuous high-rev note.
    const duckTarget = this.activeSfxKey ? 0.35 : 1.0;
    this.engineDuck += (duckTarget - this.engineDuck) * (1 - Math.exp(-14 * dt));
    this.engineGain.gain.setTargetAtTime(Math.min(0.72, gain * 0.72) * this.engineDuck, now, 0.04);

    if (this.engineIntakeFilter && this.engineIntakeGain) {
      this.engineIntakeFilter.frequency.setTargetAtTime(
        420 + rpm * 1500 + positiveLoad * 900 + (throttleActive ? 350 : 0) + (isBoosting ? 400 : 0),
        now,
        0.045
      );
      const roarLevel = Math.max(
        0.03,
        Math.min(
          0.38,
          0.04 +
            rpm * 0.15 +
            positiveLoad * 0.12 +
            (throttleActive ? 0.07 : 0) -
            decelFactor * 0.035 +
            (isBoosting ? 0.06 : 0)
        )
      ) * (1 - highSpeedBlend * 0.5);
      this.engineIntakeGain.gain.setTargetAtTime(roarLevel, now, 0.045);
    }

    if (this.engineLfo && this.engineLfoGain && this.engineAmpLfoGain && this.enginePulseGain) {
      // Organic uneven combustion chug at idle & deceleration; smooths out cleanly as speed rises
      const idleOrDecel = Math.max(0, Math.min(1, 1 - speedRatio * 1.5 + decelFactor * 0.65));
      const highRpmLoad = throttleActive ? Math.max(0, Math.min(1, (rpm - 0.72) / 0.52)) : 0;
      this.engineLfo.frequency.setTargetAtTime(7.2 + rpm * 3.8, now, 0.06);
      this.engineLfoGain.gain.setTargetAtTime(5 + idleOrDecel * 28 + highRpmLoad * 9, now, 0.055);
      this.engineAmpLfoGain.gain.setTargetAtTime(
        0.012 + idleOrDecel * 0.095 + highRpmLoad * 0.05,
        now,
        0.055
      );
      this.enginePulseGain.gain.setTargetAtTime(0.92, now, 0.055);
    }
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
    this.engineRpmSmoothed = 0.08;
    this.lastEngineSpeedKmh = 0;
    this.engineAccelSmoothed = 0;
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
    this.playMp3Clip(AUDIO_PATHS.policeComing, 0.42, 92, 6000);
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
    this.playMp3Clip(AUDIO_PATHS.gameOver, 0.34, 110, 8000);
    if (this.activeSfxKey !== AUDIO_PATHS.gameOver) {
      this.activeSfxClip?.pause();
      this.activeSfxClip = null;
      this.finishActiveSfx?.();
    }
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
      this.engineHarmonicOsc?.stop();
      this.engineSubOsc?.stop();
      this.engineLfo?.stop();
      this.engineIntakeNoise?.stop();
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

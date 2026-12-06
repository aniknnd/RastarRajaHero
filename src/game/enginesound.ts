export type EngineTier = 1 | 2 | 3;

export class EngineSound {
  private readonly ctx: AudioContext;
  private engineOsc: OscillatorNode;
  private engineHarmonicOsc: OscillatorNode;
  private engineSubOsc: OscillatorNode;
  private engineHarmonicGain: GainNode;
  private engineSubGain: GainNode;
  private engineLfo: OscillatorNode;
  private engineLfoGain: GainNode;
  private engineAmpLfoGain: GainNode;
  private enginePulseGain: GainNode;
  private engineFilter: BiquadFilterNode;
  private engineLowPeakFilter: BiquadFilterNode;
  private enginePeakFilter: BiquadFilterNode;
  private engineIntakeNoise: AudioBufferSourceNode;
  private engineIntakeFilter: BiquadFilterNode;
  private engineIntakeGain: GainNode;
  private engineGain: GainNode;
  private engineRpmSmoothed = 0.08;
  private engineDuck = 1;
  private lastEngineUpdateTime = 0;
  private lastEngineSpeedKmh = 0;
  private engineAccelSmoothed = 0;

  constructor(ctx: AudioContext, masterGain: GainNode) {
    this.ctx = ctx;

    const shaperCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i * 2) / 1023 - 1;
      shaperCurve[i] = Math.tanh(x * 1.5 + 0.15 * x * x);
    }
    const engineDrive = ctx.createWaveShaper();
    engineDrive.curve = shaperCurve;
    engineDrive.oversample = '2x';

    const pulseHarmonics = [0, 1.0, 0.88, 0.72, 0.54, 0.38, 0.25, 0.16, 0.1, 0.055, 0.028, 0.014, 0.006];
    const pulseReal = new Float32Array(pulseHarmonics.length);
    const pulseImag = new Float32Array(pulseHarmonics.length);
    for (let n = 1; n < pulseHarmonics.length; n++) {
      const phase = n * 0.32;
      pulseReal[n] = pulseHarmonics[n] * Math.cos(phase);
      pulseImag[n] = pulseHarmonics[n] * Math.sin(phase);
    }
    const combustionPulseWave = ctx.createPeriodicWave(pulseReal, pulseImag, { disableNormalization: false });

    const snarlHarmonics = [0, 0.28, 0.96, 0.84, 0.62, 0.4, 0.24, 0.13, 0.065, 0.03, 0.012];
    const snarlReal = new Float32Array(snarlHarmonics.length);
    const snarlImag = new Float32Array(snarlHarmonics.length);
    for (let n = 1; n < snarlHarmonics.length; n++) {
      const phase = n * 0.48;
      snarlReal[n] = snarlHarmonics[n] * Math.cos(phase);
      snarlImag[n] = snarlHarmonics[n] * Math.sin(phase);
    }
    const exhaustSnarlWave = ctx.createPeriodicWave(snarlReal, snarlImag, { disableNormalization: false });

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.88;

    const lowPeakFilter = ctx.createBiquadFilter();
    lowPeakFilter.type = 'peaking';
    lowPeakFilter.frequency.value = 165;
    lowPeakFilter.Q.value = 1.25;
    lowPeakFilter.gain.value = 5;

    const peakFilter = ctx.createBiquadFilter();
    peakFilter.type = 'peaking';
    peakFilter.frequency.value = 800;
    peakFilter.Q.value = 1.35;
    peakFilter.gain.value = 4.2;

    const enginePulseGain = ctx.createGain();
    enginePulseGain.gain.value = 0.92;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;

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

    const intakeLen = Math.floor(ctx.sampleRate * 2);
    const intakeBuf = ctx.createBuffer(1, intakeLen, ctx.sampleRate);
    const intakeData = intakeBuf.getChannelData(0);
    let intakeLast = 0;
    for (let i = 0; i < intakeLen; i++) {
      const white = Math.random() * 2 - 1;
      intakeLast = (intakeLast + 0.085 * white) / 1.085;
      intakeData[i] = Math.max(-1, Math.min(1, intakeLast * 3.8));
    }
    const engineIntakeNoise = ctx.createBufferSource();
    engineIntakeNoise.buffer = intakeBuf;
    engineIntakeNoise.loop = true;

    const engineIntakeFilter = ctx.createBiquadFilter();
    engineIntakeFilter.type = 'lowpass';
    engineIntakeFilter.frequency.value = 450;
    engineIntakeFilter.Q.value = 1.15;
    const engineIntakeGain = ctx.createGain();
    engineIntakeGain.gain.value = 0.05;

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

    engineIntakeNoise.connect(engineIntakeFilter);
    engineIntakeFilter.connect(engineIntakeGain);
    engineIntakeGain.connect(engineGain);

    engineGain.connect(engineCompressor);
    engineCompressor.connect(masterGain);

    osc1.start();
    oscHarmonic.start();
    osc2.start();
    engineLfo.start();
    engineIntakeNoise.start();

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
    this.engineIntakeNoise = engineIntakeNoise;
    this.engineIntakeFilter = engineIntakeFilter;
    this.engineIntakeGain = engineIntakeGain;
    this.engineGain = engineGain;
  }

  public reset(): void {
    this.engineRpmSmoothed = 0.08;
    this.lastEngineSpeedKmh = 0;
    this.engineAccelSmoothed = 0;
  }

  public update(
    speedKmh: number,
    isBoosting: boolean,
    active: boolean,
    tier: EngineTier = 1,
    throttleActive = false,
    tabHidden = false,
    sfxActive = false
  ): void {
    const now = this.ctx.currentTime;
    if (!active || tabHidden) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.engineRpmSmoothed = 0.06;
      this.engineDuck = 1;
      this.lastEngineSpeedKmh = 0;
      this.engineAccelSmoothed = 0;
      this.lastEngineUpdateTime = now;
      return;
    }

    const dt = this.lastEngineUpdateTime > 0
      ? Math.max(0.004, Math.min(0.1, now - this.lastEngineUpdateTime))
      : 0.016;
    this.lastEngineUpdateTime = now;

    const absSpeed = Math.abs(speedKmh);
    const instantAccel = (absSpeed - this.lastEngineSpeedKmh) / dt;
    this.lastEngineSpeedKmh = absSpeed;
    const accelBlend = 1 - Math.exp(-9.5 * dt);
    this.engineAccelSmoothed += (instantAccel - this.engineAccelSmoothed) * accelBlend;

    const tierTopKmh = tier === 3 ? 300 : tier === 2 ? 250 : 150;
    const speedRatio = Math.min(1.18, absSpeed / tierTopKmh);
    const highSpeedBlend = Math.max(0, Math.min(1, (speedRatio - 0.55) / 0.45));
    const lowSpeedBlend = Math.max(0, 1 - absSpeed / 65);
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

    const raceRev = 0.8 + gearProgress * 0.13;
    const revWobble =
      (Math.sin(now * 2.2) * 0.6 + Math.sin(now * 3.6 + 0.9) * 0.4) * 0.035 +
      (throttleActive ? Math.sin(now * 9.5) * 0.012 : 0);
    const launchRev = throttleActive ? lowSpeedBlend * 0.2 : 0;
    const accelRev = Math.max(-0.05, Math.min(0.08, accelNorm * 0.08));
    const boostRev = isBoosting ? 0.09 : 0;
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

    const idleHz = tier === 3 ? 44 : tier === 2 ? 40 : 35;
    const sweepHz = tier === 3 ? 205 : tier === 2 ? 168 : 128;
    const revFlutter = absSpeed > 5
      ? (Math.sin(now * (throttleActive ? 10.5 : 7.5)) * 0.03 +
          Math.sin(now * 4.2 + 0.8) * 0.012) * sweepHz
      : 0;
    const baseFreq = idleHz + rpm * sweepHz + revFlutter + (isBoosting ? 12 : 0);

    const tierFilterScale = tier === 3 ? 1.15 : tier === 2 ? 1.06 : 0.96;
    const cutoff =
      (300 +
        rpm * 1500 +
        positiveLoad * 700 +
        (throttleActive ? 550 + lowSpeedBlend * 350 : 0) -
        decelFactor * 220 +
        (isBoosting ? 420 : 0)) * tierFilterScale;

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

    const harmonicRatio = tier === 1 ? 1.995 : 1.503;
    this.engineHarmonicOsc.frequency.setTargetAtTime(baseFreq * harmonicRatio, now, 0.032);
    const harmLevel = Math.max(
      0.1,
      Math.min(0.68, 0.13 + rpm * 0.36 + positiveLoad * 0.22 - decelFactor * 0.1)
    );
    this.engineHarmonicGain.gain.setTargetAtTime(harmLevel, now, 0.038);

    const subLevel = Math.max(0.24, Math.min(0.52, 0.44 - rpm * 0.12 + decelFactor * 0.08));
    this.engineSubGain.gain.setTargetAtTime(subLevel, now, 0.042);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.038);
    this.engineLowPeakFilter.frequency.setTargetAtTime(140 + rpm * 135, now, 0.045);
    this.enginePeakFilter.frequency.setTargetAtTime(
      (480 + rpm * 950 + (throttleActive ? 220 + lowSpeedBlend * 180 : 0)) * tierFilterScale,
      now,
      0.045
    );
    this.enginePeakFilter.gain.setTargetAtTime(3.4 + positiveLoad * 2.8 - decelFactor * 1.2, now, 0.045);

    const duckTarget = sfxActive ? 0.35 : 1;
    this.engineDuck += (duckTarget - this.engineDuck) * (1 - Math.exp(-14 * dt));
    this.engineGain.gain.setTargetAtTime(Math.min(0.72, gain * 0.72) * this.engineDuck, now, 0.04);

    this.engineIntakeFilter.frequency.setTargetAtTime(
      420 + rpm * 1500 + positiveLoad * 900 + (throttleActive ? 350 : 0) + (isBoosting ? 400 : 0),
      now,
      0.045
    );
    const roarLevel = (
      Math.max(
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
      ) * (1 - highSpeedBlend * 0.5)
    );
    this.engineIntakeGain.gain.setTargetAtTime(roarLevel, now, 0.045);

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

  public dispose(): void {
    try {
      this.engineOsc.stop();
      this.engineHarmonicOsc.stop();
      this.engineSubOsc.stop();
      this.engineLfo.stop();
      this.engineIntakeNoise.stop();
    } catch {
      // Nodes may already be stopped during AudioContext teardown.
    }
  }
}

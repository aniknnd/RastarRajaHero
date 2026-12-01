/**
 * Production-grade Elastic-Anchor Swipe & Multi-Touch Gesture Processor
 *
 * Features:
 * - Primary-pointer lock with seamless multi-touch handoff (zero steer snap).
 * - Floating elastic horizontal anchor with instant directional reversal pull
 *   (no "dead overhang" when counter-steering rapidly between lanes).
 * - Non-linear ergonomic curve + micro-deadzone + filtered flick velocity assist.
 * - Vertical swipe gestures on the ride surface (swipe up = Nitro Boost,
 *   swipe down = Brake) with hysteresis and elastic vertical leash.
 * - Zero-allocation per-frame state snapshot for 60/120Hz rAF + direct DOM visuals.
 */

export interface SwipeSurfaceSample {
  id: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  peakX: number;
  peakY: number;
  vx: number;
  vy: number;
  lastMoveMs: number;
}

export interface SwipeFrameOutput {
  active: boolean;
  steer: number; // [-1, 1] (+1 left, -1 right)
  accelerate: boolean;
  swipeBoost: boolean;
  swipeBrake: boolean;
  anchorX: number;
  anchorY: number;
  pointerX: number;
  pointerY: number;
  maxRadius: number;
}

const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

export class SwipeTouchProcessor {
  private pointers = new Map<number, SwipeSurfaceSample>();
  private primaryId: number | null = null;
  private filteredSteer = 0;
  private swipeBoostActive = false;
  private swipeBrakeActive = false;

  private readonly output: SwipeFrameOutput = {
    active: false,
    steer: 0,
    accelerate: false,
    swipeBoost: false,
    swipeBrake: false,
    anchorX: 0,
    anchorY: 0,
    pointerX: 0,
    pointerY: 0,
    maxRadius: 84,
  };

  public get hasActivePointers(): boolean {
    return this.pointers.size > 0;
  }

  public hasPointer(id: number): boolean {
    return this.pointers.has(id);
  }

  public computeMaxRadius(viewportW: number, viewportH: number): number {
    return clamp(Math.min(viewportW, viewportH) * 0.24, 84, 136);
  }

  public pointerDown(id: number, x: number, y: number, nowMs: number): void {
    const sample: SwipeSurfaceSample = {
      id,
      x,
      y,
      anchorX: x,
      anchorY: y,
      peakX: x,
      peakY: y,
      vx: 0,
      vy: 0,
      lastMoveMs: nowMs,
    };
    this.pointers.set(id, sample);

    if (this.primaryId === null || !this.pointers.has(this.primaryId)) {
      this.primaryId = id;
      this.swipeBoostActive = false;
      this.swipeBrakeActive = false;
    }
  }

  public pointerMove(
    id: number,
    x: number,
    y: number,
    nowMs: number,
    viewportW: number,
    viewportH: number
  ): void {
    const pt = this.pointers.get(id);
    if (!pt) return;

    const dtSec = clamp((nowMs - pt.lastMoveMs) / 1000, 0.004, 0.06);
    const stepDx = x - pt.x;
    const stepDy = y - pt.y;

    // Exponentially smoothed pointer velocity (px/s)
    const instVx = stepDx / dtSec;
    const instVy = stepDy / dtSec;
    const velAlpha = 1 - Math.exp(-24 * dtSec);
    pt.vx += (instVx - pt.vx) * velAlpha;
    pt.vy += (instVy - pt.vy) * velAlpha;

    const maxRadius = this.computeMaxRadius(viewportW, viewportH);

    // --- Horizontal Elastic Anchor + Instant Counter-Steer Pull ---
    const dxBefore = pt.x - pt.anchorX;
    if (stepDx !== 0) {
      if (dxBefore === 0 || Math.sign(stepDx) === Math.sign(dxBefore)) {
        // Extending turn: update peak excursion from anchor
        if (Math.abs(x - pt.anchorX) > Math.abs(pt.peakX - pt.anchorX)) {
          pt.peakX = x;
        }
      } else {
        // Reversing toward center / counter-steering:
        // After a small 9px tremor guard from peak, pull anchor smoothly toward finger
        // so opposite steering engages cleanly without snapping too hard.
        const reversalFromPeak = Math.abs(x - pt.peakX);
        if (reversalFromPeak > 9) {
          const pull = -stepDx * 1.12;
          if (dxBefore > 0) {
            pt.anchorX = Math.min(pt.anchorX + pull, x);
          } else {
            pt.anchorX = Math.max(pt.anchorX + pull, x);
          }
          if (Math.sign(x - pt.anchorX) !== Math.sign(dxBefore) || x === pt.anchorX) {
            pt.peakX = x;
          }
        }
      }
    }

    // Clamp horizontal anchor within maxRadius so we never accumulate dead overhang
    const dxAfter = x - pt.anchorX;
    if (Math.abs(dxAfter) > maxRadius) {
      pt.anchorX = x - Math.sign(dxAfter) * maxRadius;
      pt.peakX = x;
    }

    // --- Vertical Elastic Anchor (for smooth Swipe-Up Boost / Swipe-Down Brake) ---
    const dyBefore = pt.y - pt.anchorY;
    if (stepDy !== 0) {
      if (dyBefore === 0 || Math.sign(stepDy) === Math.sign(dyBefore)) {
        if (Math.abs(y - pt.anchorY) > Math.abs(pt.peakY - pt.anchorY)) {
          pt.peakY = y;
        }
      } else {
        const reversalY = Math.abs(y - pt.peakY);
        if (reversalY > 10) {
          const pullY = -stepDy * 1.05;
          if (dyBefore > 0) {
            pt.anchorY = Math.min(pt.anchorY + pullY, y);
          } else {
            pt.anchorY = Math.max(pt.anchorY + pullY, y);
          }
          if (Math.sign(y - pt.anchorY) !== Math.sign(dyBefore) || y === pt.anchorY) {
            pt.peakY = y;
          }
        }
      }
    }

    const maxVertRadius = 92;
    const dyAfter = y - pt.anchorY;
    if (Math.abs(dyAfter) > maxVertRadius) {
      pt.anchorY = y - Math.sign(dyAfter) * maxVertRadius;
      pt.peakY = y;
    }

    pt.x = x;
    pt.y = y;
    pt.lastMoveMs = nowMs;
  }

  public pointerUp(id: number): void {
    if (!this.pointers.has(id)) return;
    this.pointers.delete(id);

    if (this.primaryId === id) {
      // Seamless handoff to any remaining active touch on the ride surface
      const remaining = Array.from(this.pointers.values());
      if (remaining.length > 0) {
        const next = remaining[remaining.length - 1];
        next.anchorX = next.x;
        next.anchorY = next.y;
        next.peakX = next.x;
        next.peakY = next.y;
        next.vx = 0;
        next.vy = 0;
        this.primaryId = next.id;
      } else {
        this.primaryId = null;
      }
      this.swipeBoostActive = false;
      this.swipeBrakeActive = false;
    }
  }

  public clear(): void {
    this.pointers.clear();
    this.primaryId = null;
    this.filteredSteer = 0;
    this.swipeBoostActive = false;
    this.swipeBrakeActive = false;
    this.output.active = false;
    this.output.steer = 0;
    this.output.accelerate = false;
    this.output.swipeBoost = false;
    this.output.swipeBrake = false;
  }

  public step(dtSec: number, viewportW: number, viewportH: number, motionOnlyBrake: boolean): SwipeFrameOutput {
    const dt = clamp(dtSec, 0.001, 0.05);
    const maxRadius = this.computeMaxRadius(viewportW, viewportH);
    this.output.maxRadius = maxRadius;

    if (motionOnlyBrake || this.primaryId === null || !this.pointers.has(this.primaryId)) {
      // Smoothly settle filtered steer back to 0 on release
      this.filteredSteer += (0 - this.filteredSteer) * (1 - Math.exp(-26 * dt));
      if (Math.abs(this.filteredSteer) < 0.003) this.filteredSteer = 0;
      this.swipeBoostActive = false;
      this.swipeBrakeActive = false;

      this.output.active = false;
      this.output.steer = this.filteredSteer;
      this.output.accelerate = false;
      this.output.swipeBoost = false;
      this.output.swipeBrake = false;
      return this.output;
    }

    const pt = this.pointers.get(this.primaryId)!;

    // Decay pointer velocity rapidly when finger pauses so flick assist never lingers
    const velDecay = Math.exp(-15 * dt);
    pt.vx *= velDecay;
    pt.vy *= velDecay;
    if (Math.abs(pt.vx) < 8) pt.vx = 0;
    if (Math.abs(pt.vy) < 8) pt.vy = 0;

    // --- Compute Smooth Ergonomic Analog Steer Target ---
    const dx = pt.x - pt.anchorX;
    const deadzonePx = 8;
    const absDx = Math.abs(dx);
    const effectiveDx = Math.max(0, absDx - deadzonePx);
    const norm = clamp(effectiveDx / Math.max(1, maxRadius - deadzonePx), 0, 1);

    // Progressive curve: gentle & precise near center for high-speed lane control, full lock at rim
    const baseSteer = absDx <= deadzonePx ? 0 : -Math.sign(dx) * Math.pow(norm, 1.58);

    // Subtle velocity assist without jerky snap on fast thumb swipes
    const intentionalMove = absDx > deadzonePx || Math.abs(pt.vx) > 150;
    const flickWeight = 1 - 0.65 * norm;
    const velAssist = intentionalMove ? clamp(-pt.vx / 3200, -0.09, 0.09) * flickWeight : 0;

    const targetSteer = clamp(baseSteer + velAssist, -1, 1);

    // Smooth low-pass filter so touch steering glides cleanly at speed
    const deltaSteer = Math.abs(targetSteer - this.filteredSteer);
    const speedFactor = clamp(deltaSteer * 3.0 + Math.abs(pt.vx) / 900, 0, 1);
    const cutoffHz = 10 + (22 - 10) * speedFactor;
    const alpha = 1 - Math.exp(-cutoffHz * dt);
    this.filteredSteer += (targetSteer - this.filteredSteer) * alpha;
    if (Math.abs(this.filteredSteer) < 0.002 && Math.abs(targetSteer) < 0.002) {
      this.filteredSteer = 0;
    }

    // --- Vertical Swipe Gestures (Swipe Up = Boost, Swipe Down = Brake) ---
    // Require vertical intent to dominate horizontal steering so swerving never triggers accidental Boost.
    const dy = pt.y - pt.anchorY;
    const verticalDominant = Math.abs(dy) > Math.abs(dx) * 1.25;
    if (this.swipeBrakeActive) {
      if (dy < 30 || dy < -20) {
        this.swipeBrakeActive = false;
      }
    } else if (verticalDominant && (dy > 62 || (pt.vy > 650 && dy > 32))) {
      this.swipeBrakeActive = true;
      this.swipeBoostActive = false;
    }

    if (!this.swipeBrakeActive) {
      if (this.swipeBoostActive) {
        if (dy > -24) {
          this.swipeBoostActive = false;
        }
      } else if (verticalDominant && (dy < -52 || (pt.vy < -580 && dy < -28))) {
        this.swipeBoostActive = true;
      }
    }

    this.output.active = true;
    this.output.steer = this.filteredSteer;
    this.output.accelerate = !this.swipeBrakeActive;
    this.output.swipeBoost = this.swipeBoostActive;
    this.output.swipeBrake = this.swipeBrakeActive;
    this.output.anchorX = pt.anchorX;
    this.output.anchorY = pt.anchorY;
    this.output.pointerX = pt.x;
    this.output.pointerY = pt.y;
    return this.output;
  }
}

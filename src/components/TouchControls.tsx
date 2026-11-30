import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Volume2,
} from 'lucide-react';
import type { InputState } from '../game/types';

interface TouchControlsProps {
  onControlChange: (control: keyof InputState, pressed: boolean) => void;
  onSteerAnalogChange: (steer: number) => void;
  onReleaseAll: () => void;
  visible: boolean;
  speedKmh: number;
  motionOnlyBrake?: boolean;
}

interface HoldButtonProps {
  control: keyof InputState;
  ariaLabel: string;
  primaryLabel: string;
  subLabel?: string;
  primaryBengali?: boolean;
  className: string;
  activeClassName: string;
  onControlChange: (control: keyof InputState, pressed: boolean) => void;
  children: React.ReactNode;
}

interface SurfacePointer {
  id: number;
  seq: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  zone: 'left' | 'center' | 'right';
  isDragging: boolean;
  dragSteer: number;
}

interface VisualFinger {
  id: number;
  x: number;
  y: number;
  steer: number;
}

const LEFT_ZONE_RATIO = 0.3;
const RIGHT_ZONE_RATIO = 0.7;
const DRAG_DEADZONE_PX = 12;
const DRAG_FULL_LOCK_PX = 72;
const DRAG_ANCHOR_MAX_PX = 96;

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

const HoldButton: React.FC<HoldButtonProps> = ({
  control,
  ariaLabel,
  primaryLabel,
  subLabel,
  primaryBengali = false,
  className,
  activeClassName,
  onControlChange,
  children,
}) => {
  const [pressed, setPressed] = useState(false);
  const activePointerId = useRef<number | null>(null);

  const release = useCallback(() => {
    if (activePointerId.current !== null) {
      activePointerId.current = null;
      setPressed(false);
      onControlChange(control, false);
    }
  }, [control, onControlChange]);

  useEffect(() => {
    const handleBlur = () => release();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      release();
    };
  }, [release]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback if pointer capture is unsupported
    }
    try {
      navigator.vibrate?.(12);
    } catch {
      // Haptics are best-effort only
    }
    setPressed(true);
    onControlChange(control, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (activePointerId.current === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      release();
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerId.current === e.pointerId && e.pointerType === 'mouse') {
      release();
    }
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={pressed}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={(e) => {
        e.stopPropagation();
        release();
      }}
      onPointerLeave={handlePointerLeave}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-none select-none relative flex flex-col items-center justify-center rounded-2xl border-2 backdrop-blur-sm transition-all duration-75 ${
        pressed
          ? `${activeClassName} translate-y-[3px] scale-[0.96]`
          : `${className} shadow-[0_5px_0_rgba(0,0,0,0.45),0_9px_18px_rgba(0,0,0,0.4)]`
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-1.5 top-1 h-[38%] rounded-t-xl bg-gradient-to-b from-white/20 to-transparent"
      />
      {children}
      <span
        className={`relative ${
          primaryBengali ? 'font-bengali text-xs font-bold' : 'text-[10px] font-extrabold tracking-wider'
        } leading-none mt-0.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]`}
      >
        {primaryLabel}
      </span>
      {subLabel && (
        <span className="relative text-[8px] font-bold tracking-wider uppercase leading-none opacity-85 mt-0.5">
          {subLabel}
        </span>
      )}
    </button>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  onControlChange,
  onSteerAnalogChange,
  onReleaseAll,
  visible,
  speedKmh,
  motionOnlyBrake = false,
}) => {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, SurfacePointer>>(new Map());
  const seqRef = useRef(0);
  const accelActiveRef = useRef(false);
  const lastSteerRef = useRef(0);

  const [visualFingers, setVisualFingers] = useState<VisualFinger[]>([]);
  const [liveSteer, setLiveSteer] = useState(0);
  const [isHoldingRide, setIsHoldingRide] = useState(false);

  const syncSurfaceOutput = useCallback(() => {
    const pointers = pointersRef.current;
    const count = pointers.size;

    const shouldAccel = !motionOnlyBrake && count > 0;
    if (shouldAccel !== accelActiveRef.current) {
      accelActiveRef.current = shouldAccel;
      onControlChange('accelerate', shouldAccel);
    }

    let nextSteer = 0;
    if (count > 0) {
      const sorted = Array.from(pointers.values()).sort((a, b) => b.seq - a.seq);
      const draggingPointer = sorted.find((p) => p.isDragging);
      if (draggingPointer) {
        nextSteer = draggingPointer.dragSteer;
      } else {
        const zonePointer = sorted.find((p) => p.zone !== 'center');
        if (zonePointer) {
          nextSteer = zonePointer.zone === 'left' ? 1 : -1;
        }
      }
    }

    if (Math.abs(nextSteer - lastSteerRef.current) > 0.005 || (nextSteer === 0 && lastSteerRef.current !== 0)) {
      lastSteerRef.current = nextSteer;
      onSteerAnalogChange(nextSteer);
    }

    setLiveSteer(nextSteer);
    setIsHoldingRide(count > 0);
    setVisualFingers(
      Array.from(pointers.values()).map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        steer: p.isDragging ? p.dragSteer : p.zone === 'left' ? 1 : p.zone === 'right' ? -1 : 0,
      }))
    );
  }, [motionOnlyBrake, onControlChange, onSteerAnalogChange]);

  const clearAllSurfacePointers = useCallback(() => {
    if (pointersRef.current.size === 0 && !accelActiveRef.current && lastSteerRef.current === 0) {
      return;
    }
    pointersRef.current.clear();
    accelActiveRef.current = false;
    lastSteerRef.current = 0;
    setLiveSteer(0);
    setIsHoldingRide(false);
    setVisualFingers([]);
    onReleaseAll();
  }, [onReleaseAll]);

  // Clear stuck fingers whenever visibility changes (pause, crash, game over, menu)
  useEffect(() => {
    if (!visible) {
      clearAllSurfacePointers();
    }
  }, [visible, clearAllSurfacePointers]);

  // Global safety net for pointer releases outside the surface or tab switches
  useEffect(() => {
    if (!visible) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      const p = pointersRef.current.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX;
      p.y = e.clientY;

      let dx = p.x - p.startX;
      if (Math.abs(dx) > DRAG_ANCHOR_MAX_PX) {
        p.startX = p.x - Math.sign(dx) * DRAG_ANCHOR_MAX_PX;
        dx = p.x - p.startX;
      }

      if (Math.abs(dx) > DRAG_DEADZONE_PX) {
        p.isDragging = true;
        const norm = clamp((Math.abs(dx) - DRAG_DEADZONE_PX) / DRAG_FULL_LOCK_PX, 0, 1);
        // Dragging right (+dx) steers right (-steer); dragging left (-dx) steers left (+steer)
        p.dragSteer = -Math.sign(dx) * Math.pow(norm, 1.12);
      } else if (p.isDragging) {
        p.dragSteer = 0;
      }

      syncSurfaceOutput();
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.delete(e.pointerId);
      syncSurfaceOutput();
    };

    const handleVisibilityOrBlur = () => {
      clearAllSurfacePointers();
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', handleWindowPointerEnd, { passive: true });
    window.addEventListener('pointercancel', handleWindowPointerEnd, { passive: true });
    window.addEventListener('blur', handleVisibilityOrBlur);
    document.addEventListener('visibilitychange', handleVisibilityOrBlur);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
      window.removeEventListener('blur', handleVisibilityOrBlur);
      document.removeEventListener('visibilitychange', handleVisibilityOrBlur);
    };
  }, [visible, syncSurfaceOutput, clearAllSurfacePointers]);

  const classifyZone = (clientX: number): 'left' | 'center' | 'right' => {
    const w = Math.max(window.innerWidth || 360, 1);
    const ratio = clientX / w;

    // If a primary center finger is already holding throttle, a second finger placed
    // meaningfully to its left or right immediately steers in that direction.
    if (pointersRef.current.size >= 1) {
      const first = Array.from(pointersRef.current.values()).sort((a, b) => a.seq - b.seq)[0];
      if (first && first.zone === 'center') {
        const offsetThreshold = Math.max(46, w * 0.11);
        if (clientX - first.x > offsetThreshold) return 'right';
        if (first.x - clientX > offsetThreshold) return 'left';
      }
    }

    if (ratio < LEFT_ZONE_RATIO) return 'left';
    if (ratio > RIGHT_ZONE_RATIO) return 'right';
    return 'center';
  };

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    const zone = classifyZone(e.clientX);
    seqRef.current += 1;
    pointersRef.current.set(e.pointerId, {
      id: e.pointerId,
      seq: seqRef.current,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      zone,
      isDragging: false,
      dragSteer: 0,
    });

    try {
      navigator.vibrate?.(8);
    } catch {
      // Haptics best-effort
    }

    syncSurfaceOutput();
  };

  if (!visible) return null;

  const steerLeftActive = liveSteer > 0.08;
  const steerRightActive = liveSteer < -0.08;
  const showHoldHint = !motionOnlyBrake && !isHoldingRide && speedKmh < 12;

  return (
    <>
      {/* Full-Screen Multi-Touch Ride Surface (Hold anywhere to ride, left/right tap or drag to steer) */}
      <div
        ref={surfaceRef}
        onPointerDown={handleSurfacePointerDown}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-10 touch-none select-none pointer-events-auto"
        aria-label="Multi-touch bike ride surface"
      >
        {/* Subtle Left / Right Steering Edge Chevrons */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed left-2 sm:left-4 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded-xl border px-2 py-2.5 transition-all duration-100 ${
            steerLeftActive
              ? 'bg-amber-400/90 border-white text-slate-950 scale-105 shadow-[0_0_22px_rgba(251,191,36,0.85)]'
              : 'bg-slate-950/35 border-white/15 text-white/55'
          }`}
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          <span className="font-bengali text-[11px] font-bold hidden sm:inline">বাম</span>
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none fixed right-2 sm:right-4 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded-xl border px-2 py-2.5 transition-all duration-100 ${
            steerRightActive
              ? 'bg-amber-400/90 border-white text-slate-950 scale-105 shadow-[0_0_22px_rgba(251,191,36,0.85)]'
              : 'bg-slate-950/35 border-white/15 text-white/55'
          }`}
        >
          <span className="font-bengali text-[11px] font-bold hidden sm:inline">ডান</span>
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>

        {/* Center Hold-to-Ride Hint when idle */}
        {showHoldHint && (
          <div className="pointer-events-none fixed bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-center px-3">
            <div className="bg-slate-950/78 backdrop-blur-sm border border-emerald-400/60 rounded-2xl px-4 py-2 shadow-xl">
              <p className="font-bengali text-xs sm:text-sm font-extrabold text-emerald-300 whitespace-nowrap">
                মাঝে চাপ দিয়ে ধরে রাখুন — বাইক চলবে
              </p>
              <p className="font-bengali text-[10px] sm:text-xs text-amber-200/95 mt-0.5 whitespace-nowrap">
                দুই আঙুল বা ডান/বাম টাচ ও স্লাইডে ঘোরান · আঙুল তুললে থামবে
              </p>
            </div>
          </div>
        )}

        {/* Active Multi-Touch Finger Rings */}
        {visualFingers.map((f) => {
          const isLeft = f.steer > 0.1;
          const isRight = f.steer < -0.1;
          return (
            <div
              key={f.id}
              aria-hidden="true"
              style={{
                transform: `translate3d(${f.x - 28}px, ${f.y - 28}px, 0)`,
              }}
              className={`pointer-events-none fixed top-0 left-0 w-14 h-14 rounded-full border-2 transition-colors duration-75 flex items-center justify-center ${
                isLeft || isRight
                  ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                  : 'border-emerald-300 bg-emerald-400/20 shadow-[0_0_18px_rgba(52,211,153,0.6)]'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full ${
                  isLeft || isRight ? 'bg-amber-300' : 'bg-emerald-300'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Corner Multi-Touch Action Buttons (Independent pointers via stopPropagation) */}
      {motionOnlyBrake ? (
        <div className="pointer-events-auto fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center gap-2 pb-[env(safe-area-inset-bottom,0px)]">
          <HoldButton
            control="brake"
            ariaLabel="Brake"
            primaryLabel="ব্রেক"
            subLabel="BRAKE"
            primaryBengali
            onControlChange={onControlChange}
            className="w-36 sm:w-44 h-14 sm:h-16 bg-gradient-to-b from-red-600/95 to-red-950/95 border-red-300/85 text-white"
            activeClassName="w-36 sm:w-44 h-14 sm:h-16 bg-red-400 border-white text-slate-950 ring-2 ring-white/90 shadow-[0_0_26px_rgba(248,113,113,0.85)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
              <rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none" rx="1" />
            </svg>
          </HoldButton>
        </div>
      ) : (
        <>
          {/* Bottom-Left: Brake/Reverse & Horn */}
          <div className="pointer-events-auto fixed bottom-3 sm:bottom-4 left-3 sm:left-5 z-30 flex items-end gap-2 pb-[env(safe-area-inset-bottom,0px)]">
            <HoldButton
              control="brake"
              ariaLabel="Brake or Reverse"
              primaryLabel="ব্রেক"
              subLabel="STOP / REV"
              primaryBengali
              onControlChange={onControlChange}
              className="w-[4.5rem] sm:w-20 h-[4rem] sm:h-[4.5rem] bg-gradient-to-b from-red-600/92 to-red-950/95 border-red-300/80 text-white"
              activeClassName="w-[4.5rem] sm:w-20 h-[4rem] sm:h-[4.5rem] bg-red-400 border-white text-slate-950 ring-2 ring-white/90 shadow-[0_0_24px_rgba(248,113,113,0.85)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
                aria-hidden="true"
              >
                <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
                <rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none" rx="1" />
              </svg>
            </HoldButton>

            <HoldButton
              control="horn"
              ariaLabel="Horn"
              primaryLabel="হর্ন"
              subLabel="HORN"
              primaryBengali
              onControlChange={onControlChange}
              className="w-14 sm:w-16 h-14 sm:h-16 bg-gradient-to-b from-amber-600/90 to-amber-900/95 border-amber-300/75 text-amber-50"
              activeClassName="w-14 sm:w-16 h-14 sm:h-16 bg-amber-400 border-amber-100 text-slate-950 ring-2 ring-white/80 shadow-[0_0_22px_rgba(251,191,36,0.75)]"
            >
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </HoldButton>
          </div>

          {/* Bottom-Right: Boost */}
          <div className="pointer-events-auto fixed bottom-3 sm:bottom-4 right-3 sm:right-5 z-30 flex items-end gap-2 pb-[env(safe-area-inset-bottom,0px)]">
            <HoldButton
              control="boost"
              ariaLabel="Boost"
              primaryLabel="বুস্ট"
              subLabel="NITRO"
              primaryBengali
              onControlChange={onControlChange}
              className="w-[4.7rem] sm:w-20 h-[4.2rem] sm:h-[4.6rem] bg-gradient-to-b from-sky-600/92 to-sky-950/95 border-sky-300/80 text-sky-50"
              activeClassName="w-[4.7rem] sm:w-20 h-[4.2rem] sm:h-[4.6rem] bg-sky-400 border-sky-100 text-slate-950 ring-2 ring-white/85 shadow-[0_0_24px_rgba(56,189,248,0.85)]"
            >
              <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
            </HoldButton>
          </div>
        </>
      )}
    </>
  );
};

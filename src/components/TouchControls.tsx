import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Smartphone,
} from 'lucide-react';
import { SwipeTouchProcessor } from '../game/touchInput';
import type { InputState } from '../game/types';

interface TouchControlsProps {
  onControlChange: (control: keyof InputState, pressed: boolean) => void;
  onSteerAnalogChange: (steer: number) => void;
  onReleaseAll: () => void;
  visible: boolean;
  speedKmh: number;
  motionOnlyBrake?: boolean;
}

interface CircleHoldButtonProps {
  control: keyof InputState;
  ariaLabel: string;
  label?: string;
  className: string;
  activeClassName: string;
  onControlChange: (control: keyof InputState, pressed: boolean) => void;
  children: React.ReactNode;
}

const CircleHoldButton: React.FC<CircleHoldButtonProps> = ({
  control,
  ariaLabel,
  label,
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
    const handleVis = () => {
      if (document.visibilityState !== 'visible') release();
    };
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVis);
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
      navigator.vibrate?.(10);
    } catch {
      // Haptics best-effort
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
      className={`touch-none select-none relative flex flex-col items-center justify-center rounded-full border-2 transition-transform duration-75 ${
        pressed ? `${activeClassName} scale-95` : className
      }`}
    >
      {children}
      {label && (
        <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase leading-none mt-0.5 pointer-events-none">
          {label}
        </span>
      )}
    </button>
  );
};

interface SteeringRockerProps {
  steerSize: string;
  onControlChange: (control: keyof InputState, pressed: boolean) => void;
}

/**
 * Slideable Left/Right steering rocker: pressing one button and sliding
 * your thumb across to the other switches direction seamlessly without lifting.
 */
const SteeringRocker: React.FC<SteeringRockerProps> = ({ steerSize, onControlChange }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const activeSideRef = useRef<'left' | 'right' | null>(null);
  const [activeSide, setActiveSide] = useState<'left' | 'right' | null>(null);

  const applySide = useCallback(
    (next: 'left' | 'right' | null, vibrateOnChange = false) => {
      const prev = activeSideRef.current;
      if (prev === next) return;
      activeSideRef.current = next;
      setActiveSide(next);

      if (prev === 'left') onControlChange('left', false);
      if (prev === 'right') onControlChange('right', false);
      if (next === 'left') onControlChange('left', true);
      if (next === 'right') onControlChange('right', true);

      if (vibrateOnChange && next !== null) {
        try {
          navigator.vibrate?.(8);
        } catch {
          // Haptics best-effort
        }
      }
    },
    [onControlChange]
  );

  useEffect(() => {
    const release = () => applySide(null);
    const handleVis = () => {
      if (document.visibilityState !== 'visible') release();
    };
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', handleVis);
      release();
    };
  }, [applySide]);

  const resolveSideFromClientX = (clientX: number): 'left' | 'right' | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const midX = rect.left + rect.width * 0.5;
    // Small 4px center hysteresis when already holding a side prevents edge chatter
    const current = activeSideRef.current;
    if (current === 'left' && clientX < midX + 4) return 'left';
    if (current === 'right' && clientX > midX - 4) return 'right';
    return clientX < midX ? 'left' : 'right';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId.current !== null) return;

    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    applySide(resolveSideFromClientX(e.clientX), true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    applySide(resolveSideFromClientX(e.clientX), true);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    activePointerId.current = null;
    applySide(null);
  };

  const idleClass =
    'bg-slate-950/45 border-white/55 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]';
  const pressedClass =
    'bg-amber-400/90 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.85)] scale-95';

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onContextMenu={(e) => e.preventDefault()}
      className="col-span-2 grid grid-cols-2 place-items-center gap-x-2.5 sm:gap-x-4 touch-none select-none short-landscape:gap-x-2 short-landscape:gap-y-1.5"
      role="group"
      aria-label="Slideable Left and Right Steering Buttons"
    >
      <button
        type="button"
        aria-label="Steer Left"
        aria-pressed={activeSide === 'left'}
        tabIndex={-1}
        className={`pointer-events-none relative flex items-center justify-center rounded-full border-2 transition-transform duration-75 ${steerSize} ${
          activeSide === 'left' ? pressedClass : idleClass
        }`}
      >
        <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10 stroke-[3] short-landscape:w-6 short-landscape:h-6" />
      </button>

      <button
        type="button"
        aria-label="Steer Right"
        aria-pressed={activeSide === 'right'}
        tabIndex={-1}
        className={`pointer-events-none relative flex items-center justify-center rounded-full border-2 transition-transform duration-75 ${steerSize} ${
          activeSide === 'right' ? pressedClass : idleClass
        }`}
      >
        <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10 stroke-[3] short-landscape:w-6 short-landscape:h-6" />
      </button>
    </div>
  );
};

const BikeHornIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Classic bike horn flare */}
    <path
      d="M12 21 H21 L32 14 V34 L21 27 H12 A2 2 0 0 1 10 25 V23 A2 2 0 0 1 12 21 Z"
      fill="currentColor"
      fillOpacity="0.22"
    />
    {/* Sound waves */}
    <path d="M36.5 18.5 C38.8 21.3 38.8 26.7 36.5 29.5" />
    <path d="M40.5 15 C43.8 19.6 43.8 28.4 40.5 33" />
  </svg>
);

const BrakeLeverIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Handlebar grip */}
    <rect x="8" y="25" width="17" height="8" rx="3" fill="currentColor" fillOpacity="0.35" />
    {/* Master cylinder mount */}
    <rect x="25" y="24" width="6" height="9" rx="1.5" fill="currentColor" fillOpacity="0.5" />
    {/* Brake lever blade */}
    <path d="M29 22 C31 16, 36 14, 41 13" strokeWidth="3.2" />
    <circle cx="41.5" cy="13" r="2" fill="currentColor" stroke="none" />
    {/* Lever pivot & pinch */}
    <path d="M12 20 C16 17, 22 17, 26 20" strokeDasharray="2 3" strokeWidth="2" />
  </svg>
);

type MergedControlKey = 'accelerate' | 'boost' | 'brake';

export const TouchControls: React.FC<TouchControlsProps> = ({
  onControlChange,
  onSteerAnalogChange,
  onReleaseAll,
  visible,
  speedKmh,
  motionOnlyBrake = false,
}) => {
  const swipeProcessorRef = useRef<SwipeTouchProcessor | null>(null);
  if (!swipeProcessorRef.current) {
    swipeProcessorRef.current = new SwipeTouchProcessor();
  }

  // Separate button vs surface-swipe sources so neither stomps the other
  const buttonSourcesRef = useRef<Record<MergedControlKey, boolean>>({
    accelerate: false,
    boost: false,
    brake: false,
  });
  const swipeSourcesRef = useRef<Record<MergedControlKey, boolean>>({
    accelerate: false,
    boost: false,
    brake: false,
  });
  const emittedMergedRef = useRef<Record<MergedControlKey, boolean>>({
    accelerate: false,
    boost: false,
    brake: false,
  });

  const lastEmittedSteerRef = useRef(0);
  const [isHoldingRide, setIsHoldingRide] = useState(false);
  const isHoldingRideRef = useRef(false);

  // Direct-DOM visual indicator refs (zero React re-renders during swipe move)
  const anchorRingRef = useRef<HTMLDivElement | null>(null);
  const thumbPuckRef = useRef<HTMLDivElement | null>(null);
  const tetherLineRef = useRef<SVGLineElement | null>(null);
  const swipeSvgRef = useRef<SVGSVGElement | null>(null);

  const syncMergedControl = useCallback(
    (key: MergedControlKey) => {
      const merged = buttonSourcesRef.current[key] || swipeSourcesRef.current[key];
      if (merged !== emittedMergedRef.current[key]) {
        emittedMergedRef.current[key] = merged;
        onControlChange(key, merged);
      }
    },
    [onControlChange]
  );

  const handleButtonControlChange = useCallback(
    (control: keyof InputState, pressed: boolean) => {
      if (control === 'accelerate' || control === 'boost' || control === 'brake') {
        buttonSourcesRef.current[control] = pressed;
        syncMergedControl(control);
        return;
      }
      onControlChange(control, pressed);
    },
    [onControlChange, syncMergedControl]
  );

  const hideSwipeVisuals = useCallback(() => {
    if (anchorRingRef.current) anchorRingRef.current.style.opacity = '0';
    if (thumbPuckRef.current) thumbPuckRef.current.style.opacity = '0';
    if (swipeSvgRef.current) swipeSvgRef.current.style.opacity = '0';
  }, []);

  const clearSurfaceGestures = useCallback(() => {
    swipeProcessorRef.current?.clear();
    swipeSourcesRef.current.accelerate = false;
    swipeSourcesRef.current.boost = false;
    swipeSourcesRef.current.brake = false;
    syncMergedControl('accelerate');
    syncMergedControl('boost');
    syncMergedControl('brake');

    if (lastEmittedSteerRef.current !== 0) {
      lastEmittedSteerRef.current = 0;
      onSteerAnalogChange(0);
    }
    if (isHoldingRideRef.current) {
      isHoldingRideRef.current = false;
      setIsHoldingRide(false);
    }
    hideSwipeVisuals();
  }, [hideSwipeVisuals, onSteerAnalogChange, syncMergedControl]);

  useEffect(() => {
    if (!visible) {
      buttonSourcesRef.current = { accelerate: false, boost: false, brake: false };
      clearSurfaceGestures();
      onReleaseAll();
    }
  }, [visible, clearSurfaceGestures, onReleaseAll]);

  // 60/120Hz frame-paced gesture smoothing & direct-DOM visual update loop
  useEffect(() => {
    if (!visible) return;
    let rafId = 0;
    let lastMs = performance.now();

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const processor = swipeProcessorRef.current!;
      const frame = processor.step(dt, window.innerWidth, window.innerHeight, motionOnlyBrake);

      // Update ride holding hint state only when boolean flips
      const holding = frame.active && !motionOnlyBrake;
      if (holding !== isHoldingRideRef.current) {
        isHoldingRideRef.current = holding;
        setIsHoldingRide(holding);
      }

      // Sync swipe-derived controls without clobbering corner buttons
      if (
        swipeSourcesRef.current.accelerate !== frame.accelerate ||
        swipeSourcesRef.current.boost !== frame.swipeBoost ||
        swipeSourcesRef.current.brake !== frame.swipeBrake
      ) {
        const prevBoost = swipeSourcesRef.current.boost;
        const prevBrake = swipeSourcesRef.current.brake;
        swipeSourcesRef.current.accelerate = frame.accelerate;
        swipeSourcesRef.current.boost = frame.swipeBoost;
        swipeSourcesRef.current.brake = frame.swipeBrake;
        syncMergedControl('accelerate');
        syncMergedControl('boost');
        syncMergedControl('brake');

        if ((frame.swipeBoost && !prevBoost) || (frame.swipeBrake && !prevBrake)) {
          try {
            navigator.vibrate?.(12);
          } catch {
            // Haptics best-effort
          }
        }
      }

      // Emit continuous analog steering only when changed or settling to zero
      const steerToEmit = Math.abs(frame.steer) < 0.003 ? 0 : frame.steer;
      if (Math.abs(steerToEmit - lastEmittedSteerRef.current) > 0.0015 || (steerToEmit === 0 && lastEmittedSteerRef.current !== 0)) {
        lastEmittedSteerRef.current = steerToEmit;
        onSteerAnalogChange(steerToEmit);
      }

      // Direct-DOM visual updates (zero React state churn)
      const anchorEl = anchorRingRef.current;
      const puckEl = thumbPuckRef.current;
      const lineEl = tetherLineRef.current;
      const svgEl = swipeSvgRef.current;

      if (frame.active && !motionOnlyBrake && anchorEl && puckEl && lineEl && svgEl) {
        const anchorSize = Math.round(frame.maxRadius * 1.15);
        anchorEl.style.width = `${anchorSize}px`;
        anchorEl.style.height = `${anchorSize}px`;
        anchorEl.style.transform = `translate3d(${frame.anchorX}px, ${frame.anchorY}px, 0) translate(-50%, -50%)`;
        anchorEl.style.opacity = '1';

        puckEl.style.transform = `translate3d(${frame.pointerX}px, ${frame.pointerY}px, 0) translate(-50%, -50%)`;
        puckEl.style.opacity = '1';

        // Color-code puck cleanly by swipe state: Boost (sky), Brake (red), Carve (amber), Cruise (emerald)
        const modeColor = frame.swipeBrake
          ? 'rgba(239, 68, 68, 0.9)'
          : frame.swipeBoost
            ? 'rgba(56, 189, 248, 0.92)'
            : Math.abs(frame.steer) > 0.55
              ? 'rgba(251, 191, 36, 0.88)'
              : 'rgba(52, 211, 153, 0.85)';
        const modeFill = frame.swipeBrake
          ? 'rgba(239, 68, 68, 0.24)'
          : frame.swipeBoost
            ? 'rgba(56, 189, 248, 0.24)'
            : Math.abs(frame.steer) > 0.55
              ? 'rgba(251, 191, 36, 0.20)'
              : 'rgba(52, 211, 153, 0.16)';

        puckEl.style.borderColor = modeColor;
        puckEl.style.backgroundColor = modeFill;

        lineEl.setAttribute('x1', String(frame.anchorX));
        lineEl.setAttribute('y1', String(frame.anchorY));
        lineEl.setAttribute('x2', String(frame.pointerX));
        lineEl.setAttribute('y2', String(frame.pointerY));
        lineEl.setAttribute('stroke', modeColor);
        svgEl.style.opacity = '1';
      } else {
        hideSwipeVisuals();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, motionOnlyBrake, onSteerAnalogChange, syncMergedControl, hideSwipeVisuals]);

  useEffect(() => {
    const handleGlobalPointerRelease = (e: PointerEvent) => {
      const processor = swipeProcessorRef.current;
      if (processor && processor.hasPointer(e.pointerId)) {
        processor.pointerUp(e.pointerId);
        if (!processor.hasActivePointers) {
          hideSwipeVisuals();
        }
      }
    };
    const handleBlur = () => {
      buttonSourcesRef.current = { accelerate: false, boost: false, brake: false };
      clearSurfaceGestures();
      onReleaseAll();
    };
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') {
        buttonSourcesRef.current = { accelerate: false, boost: false, brake: false };
        clearSurfaceGestures();
        onReleaseAll();
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerRelease);
    window.addEventListener('pointercancel', handleGlobalPointerRelease);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearSurfaceGestures();
    };
  }, [clearSurfaceGestures, hideSwipeVisuals, onReleaseAll]);

  if (!visible) return null;

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionOnlyBrake) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    swipeProcessorRef.current?.pointerDown(e.pointerId, e.clientX, e.clientY, performance.now());
  };

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionOnlyBrake) return;
    const processor = swipeProcessorRef.current;
    if (!processor || !processor.hasPointer(e.pointerId)) return;
    processor.pointerMove(
      e.pointerId,
      e.clientX,
      e.clientY,
      performance.now(),
      window.innerWidth,
      window.innerHeight
    );
  };

  const handleSurfacePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const processor = swipeProcessorRef.current;
    if (!processor || !processor.hasPointer(e.pointerId)) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    processor.pointerUp(e.pointerId);
  };

  const steerSize = 'w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-[74px] sm:h-[74px] short-landscape:w-12 short-landscape:h-12';
  const actionSize = 'w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-[74px] sm:h-[74px] short-landscape:w-12 short-landscape:h-12';
  const secondarySize = 'w-13 h-13 min-[390px]:w-14 min-[390px]:h-14 sm:w-[64px] sm:h-[64px] short-landscape:w-11 short-landscape:h-11';

  return (
    <>
      {/* Full-screen Hold-and-Swipe Ride Surface */}
      <div
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUpOrCancel}
        onPointerCancel={handleSurfacePointerUpOrCancel}
        onContextMenu={(e) => e.preventDefault()}
        className={`fixed inset-0 z-10 touch-none select-none ${
          motionOnlyBrake ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
        aria-label="Hold and swipe anywhere on screen to ride, steer, boost, or brake"
      >
        {/* Dynamic Floating Swipe Visuals (updated via refs at 60/120Hz with zero React re-renders) */}
        <svg
          ref={swipeSvgRef}
          className="pointer-events-none fixed inset-0 w-full h-full opacity-0 transition-opacity duration-100"
          aria-hidden="true"
        >
          <line
            ref={tetherLineRef}
            x1="0"
            y1="0"
            x2="0"
            y2="0"
            stroke="rgba(52, 211, 153, 0.85)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
        </svg>
        <div
          ref={anchorRingRef}
          className="pointer-events-none fixed left-0 top-0 rounded-full border border-white/25 bg-white/[0.04] opacity-0 transition-opacity duration-100"
          style={{ width: 96, height: 96 }}
        />
        <div
          ref={thumbPuckRef}
          className="pointer-events-none fixed left-0 top-0 w-12 h-12 rounded-full border-2 border-emerald-400/85 bg-emerald-400/15 shadow-[0_0_16px_rgba(16,185,129,0.35)] opacity-0 transition-opacity duration-75"
        />

        {!motionOnlyBrake && speedKmh < 12 && !isHoldingRide && (
          <div className="pointer-events-none absolute inset-x-0 bottom-36 sm:bottom-10 flex justify-center px-4 short-landscape:bottom-20">
            <div className="rounded-lg bg-slate-950/75 border border-emerald-400/45 px-3.5 py-1.5 text-center shadow-lg">
              <div className="font-bengali text-[11px] sm:text-xs font-bold text-emerald-200">
                চেপে ধরে ডানে-বামে সোয়াইপ করে স্টিয়ার · উপরে সোয়াইপ বুস্ট
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Corner Controls Layer */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-3 sm:px-6 pb-[max(0.85rem,env(safe-area-inset-bottom,0px))] short-landscape:px-3 short-landscape:pb-[max(0.35rem,env(safe-area-inset-bottom,0px))]">
        {/* Bottom-Left: BOOST & HORN paired directly above slideable Left / Right Steering Rocker */}
        <div className="pointer-events-auto">
          {motionOnlyBrake ? (
            <div className="flex flex-col items-start gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 sm:gap-4">
                <CircleHoldButton
                  control="boost"
                  ariaLabel="Boost"
                  label="BOOST"
                  onControlChange={handleButtonControlChange}
                  className={`${secondarySize} bg-sky-950/65 border-sky-300/80 text-sky-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                  activeClassName={`${secondarySize} bg-sky-400 border-white text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.9)]`}
                >
                  <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
                </CircleHoldButton>

                <CircleHoldButton
                  control="horn"
                  ariaLabel="Bike Horn"
                  label="HORN"
                  onControlChange={handleButtonControlChange}
                  className={`${secondarySize} bg-amber-950/65 border-amber-300/80 text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                  activeClassName={`${secondarySize} bg-amber-400 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.9)]`}
                >
                  <BikeHornIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                </CircleHoldButton>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border-2 border-sky-300/60 bg-slate-950/60 px-3 py-2 text-sky-200 shadow-lg">
                <Smartphone className="w-4 h-4 text-sky-300" />
                <span className="font-bengali text-[11px] font-bold">টিল্ট স্টিয়ারিং</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 place-items-center gap-x-2.5 sm:gap-x-4 gap-y-2.5 sm:gap-y-3 short-landscape:gap-x-2 short-landscape:gap-y-1.5">
              <CircleHoldButton
                control="boost"
                ariaLabel="Boost"
                label="BOOST"
                onControlChange={handleButtonControlChange}
                className={`${secondarySize} bg-sky-950/65 border-sky-300/80 text-sky-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${secondarySize} bg-sky-400 border-white text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.9)]`}
              >
                <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
              </CircleHoldButton>

              <CircleHoldButton
                control="horn"
                ariaLabel="Bike Horn"
                label="HORN"
                onControlChange={handleButtonControlChange}
                className={`${secondarySize} bg-amber-950/65 border-amber-300/80 text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${secondarySize} bg-amber-400 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.9)]`}
              >
                <BikeHornIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </CircleHoldButton>

              <SteeringRocker steerSize={steerSize} onControlChange={handleButtonControlChange} />
            </div>
          )}
        </div>

        {/* Bottom-Right: Circular Brake Control Button */}
        <div className="pointer-events-auto flex items-end">
          <CircleHoldButton
            control="brake"
            ariaLabel="Brake or Reverse"
            onControlChange={handleButtonControlChange}
            className={`${actionSize} bg-slate-950/50 border-white/55 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
            activeClassName={`${actionSize} bg-red-500 border-white text-white shadow-[0_0_22px_rgba(239,68,68,0.9)]`}
          >
            <BrakeLeverIcon className="w-8 h-8 sm:w-10 sm:h-10 short-landscape:w-7 short-landscape:h-7" />
          </CircleHoldButton>
        </div>
      </div>
    </>
  );
};

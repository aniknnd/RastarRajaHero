import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Smartphone,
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
    <path d="M12 21 H21 L32 14 V34 L21 27 H12 A2 2 0 0 1 10 25 V23 A2 2 0 0 1 12 21 Z" fill="currentColor" fillOpacity="0.22" />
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

interface SurfaceTouchPoint {
  startX: number;
  x: number;
  y: number;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onControlChange,
  onSteerAnalogChange,
  onReleaseAll,
  visible,
  speedKmh,
  motionOnlyBrake = false,
}) => {
  const surfacePointersRef = useRef<Map<number, SurfaceTouchPoint>>(new Map());
  const isHoldingRideRef = useRef(false);
  const [touchIndicators, setTouchIndicators] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [isHoldingRide, setIsHoldingRide] = useState(false);

  const syncSurfaceState = useCallback(() => {
    const entries = Array.from(surfacePointersRef.current.entries());
    const count = entries.length;

    const holding = !motionOnlyBrake && count > 0;
    if (holding !== isHoldingRideRef.current) {
      isHoldingRideRef.current = holding;
      setIsHoldingRide(holding);
      onControlChange('accelerate', holding);
    }

    if (motionOnlyBrake || count === 0) {
      onSteerAnalogChange(0);
    } else {
      // Relative drag steering from touch-down point with a generous deadzone so holding still never shakes/steers
      const primary = entries[entries.length - 1][1];
      const dx = primary.x - primary.startX;
      const deadzonePx = 22;
      if (Math.abs(dx) <= deadzonePx) {
        onSteerAnalogChange(0);
      } else {
        const dragSpan = Math.max(80, Math.min(window.innerWidth * 0.25, 160));
        const normalized = (Math.abs(dx) - deadzonePx) / dragSpan;
        const steer = -Math.sign(dx) * Math.min(1, normalized);
        onSteerAnalogChange(steer);
      }
    }

    setTouchIndicators(entries.map(([id, pt]) => ({ id, x: pt.x, y: pt.y })));
  }, [motionOnlyBrake, onControlChange, onSteerAnalogChange]);

  const clearAllSurfacePointers = useCallback(() => {
    if (surfacePointersRef.current.size > 0 || isHoldingRideRef.current) {
      surfacePointersRef.current.clear();
      isHoldingRideRef.current = false;
      setIsHoldingRide(false);
      setTouchIndicators([]);
      onControlChange('accelerate', false);
      onSteerAnalogChange(0);
    }
  }, [onControlChange, onSteerAnalogChange]);

  useEffect(() => {
    if (!visible) {
      clearAllSurfacePointers();
      onReleaseAll();
    }
  }, [visible, clearAllSurfacePointers, onReleaseAll]);

  useEffect(() => {
    const handleGlobalPointerRelease = (e: PointerEvent) => {
      if (surfacePointersRef.current.has(e.pointerId)) {
        surfacePointersRef.current.delete(e.pointerId);
        syncSurfaceState();
      }
    };
    const handleBlur = () => {
      clearAllSurfacePointers();
      onReleaseAll();
    };
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') {
        clearAllSurfacePointers();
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
      clearAllSurfacePointers();
    };
  }, [syncSurfaceState, clearAllSurfacePointers, onReleaseAll]);

  if (!visible) return null;

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionOnlyBrake) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    surfacePointersRef.current.set(e.pointerId, {
      startX: e.clientX,
      x: e.clientX,
      y: e.clientY,
    });
    syncSurfaceState();
  };

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const existing = surfacePointersRef.current.get(e.pointerId);
    if (!existing) return;
    existing.x = e.clientX;
    existing.y = e.clientY;
    syncSurfaceState();
  };

  const handleSurfacePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (surfacePointersRef.current.has(e.pointerId)) {
      surfacePointersRef.current.delete(e.pointerId);
      syncSurfaceState();
    }
  };

  const steerSize = 'w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-[74px] sm:h-[74px]';
  const actionSize = 'w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-[74px] sm:h-[74px]';
  const secondarySize = 'w-13 h-13 min-[390px]:w-14 min-[390px]:h-14 sm:w-[64px] sm:h-[64px]';

  return (
    <>
      {/* Full-screen Hold-Anywhere-to-Ride Surface */}
      <div
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUpOrCancel}
        onPointerCancel={handleSurfacePointerUpOrCancel}
        onContextMenu={(e) => e.preventDefault()}
        className={`fixed inset-0 z-10 touch-none select-none ${
          motionOnlyBrake ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
        aria-label="Hold anywhere on screen to accelerate"
      >
        {!motionOnlyBrake &&
          touchIndicators.map((pt) => (
            <div
              key={pt.id}
              className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-emerald-400/75 bg-emerald-400/15"
              style={{ left: pt.x, top: pt.y }}
            />
          ))}

        {!motionOnlyBrake && speedKmh < 12 && !isHoldingRide && (
          <div className="pointer-events-none absolute inset-x-0 bottom-36 sm:bottom-10 flex justify-center px-4">
            <div className="rounded-lg bg-slate-950/75 border border-emerald-400/45 px-3.5 py-1.5 text-center shadow-lg">
              <div className="font-bengali text-[11px] sm:text-xs font-bold text-emerald-200">
                স্ক্রিনে চাপ দিয়ে ধরে রাখুন — বাইক চলবে
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Corner Controls Layer */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-3 sm:px-6 pb-[max(0.85rem,env(safe-area-inset-bottom,0px))]">
        {/* Bottom-Left: BOOST & HORN paired directly above Left / Right Steering Buttons matching reference image */}
        <div className="pointer-events-auto">
          {motionOnlyBrake ? (
            <div className="flex flex-col items-start gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 sm:gap-4">
                <CircleHoldButton
                  control="boost"
                  ariaLabel="Boost"
                  label="BOOST"
                  onControlChange={onControlChange}
                  className={`${secondarySize} bg-sky-950/65 border-sky-300/80 text-sky-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                  activeClassName={`${secondarySize} bg-sky-400 border-white text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.9)]`}
                >
                  <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
                </CircleHoldButton>

                <CircleHoldButton
                  control="horn"
                  ariaLabel="Bike Horn"
                  label="HORN"
                  onControlChange={onControlChange}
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
            <div className="grid grid-cols-2 place-items-center gap-x-2.5 sm:gap-x-4 gap-y-2.5 sm:gap-y-3">
              <CircleHoldButton
                control="boost"
                ariaLabel="Boost"
                label="BOOST"
                onControlChange={onControlChange}
                className={`${secondarySize} bg-sky-950/65 border-sky-300/80 text-sky-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${secondarySize} bg-sky-400 border-white text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.9)]`}
              >
                <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
              </CircleHoldButton>

              <CircleHoldButton
                control="horn"
                ariaLabel="Bike Horn"
                label="HORN"
                onControlChange={onControlChange}
                className={`${secondarySize} bg-amber-950/65 border-amber-300/80 text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${secondarySize} bg-amber-400 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.9)]`}
              >
                <BikeHornIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </CircleHoldButton>

              <CircleHoldButton
                control="left"
                ariaLabel="Steer Left"
                onControlChange={onControlChange}
                className={`${steerSize} bg-slate-950/45 border-white/55 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${steerSize} bg-amber-400/90 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.85)]`}
              >
                <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10 stroke-[3]" />
              </CircleHoldButton>

              <CircleHoldButton
                control="right"
                ariaLabel="Steer Right"
                onControlChange={onControlChange}
                className={`${steerSize} bg-slate-950/45 border-white/55 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                activeClassName={`${steerSize} bg-amber-400/90 border-white text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.85)]`}
              >
                <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10 stroke-[3]" />
              </CircleHoldButton>
            </div>
          )}
        </div>

        {/* Bottom-Right: Circular Brake Control Button */}
        <div className="pointer-events-auto flex items-end">
          <CircleHoldButton
            control="brake"
            ariaLabel="Brake or Reverse"
            onControlChange={onControlChange}
            className={`${actionSize} bg-slate-950/50 border-white/55 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
            activeClassName={`${actionSize} bg-red-500 border-white text-white shadow-[0_0_22px_rgba(239,68,68,0.9)]`}
          >
            <BrakeLeverIcon className="w-8 h-8 sm:w-10 sm:h-10" />
          </CircleHoldButton>
        </div>
      </div>
    </>
  );
};

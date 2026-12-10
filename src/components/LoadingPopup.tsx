import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingPopupProps {
  /** Whether loading is still in progress. */
  active: boolean;
  /** Avoid a flash on fast connections: only appear after this delay. */
  delayMs?: number;
  /** Positioning / stacking classes supplied by the caller. */
  className?: string;
}

/**
 * Tiny transparent loading pill. It never captures pointer events, so the menu
 * buttons / trailer skip button stay usable while assets are loading.
 */
export function LoadingPopup({
  active,
  delayMs = 600,
  className = 'fixed top-[max(4.5rem,env(safe-area-inset-top,0px))] left-1/2 z-[110] -translate-x-1/2 short-landscape:top-[max(2.25rem,env(safe-area-inset-top,0px))]',
}: LoadingPopupProps) {
  const [visible, setVisible] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  useEffect(() => {
    if (!visible) {
      setPercent(0);
      return;
    }
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - startedAt) / 1000;
      setPercent(Math.min(96, Math.round(96 * (1 - Math.exp(-elapsed / 2.4)))));
    }, 120);
    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={`loading-popup pointer-events-none ${className}`} role="status" aria-live="polite">
      <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/35 px-3 py-1.5 shadow-lg backdrop-blur-sm">
        <Loader2 className="h-3.5 w-3.5 text-amber-200 animate-spin" aria-hidden="true" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/90">Loading</span>
        <span className="text-[11px] font-extrabold tabular-nums text-amber-200">{percent}%</span>
      </div>
    </div>
  );
}

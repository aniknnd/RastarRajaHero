import { useLayoutEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { LoadingPopup } from './LoadingPopup';

interface TrailerPlayerProps {
  src: string;
  poster?: string;
  onEnded: () => void;
  onClose: () => void;
}

const TRAILER_WATCHED_KEY = 'hero_rastar_raja_trailer_watched_v1';

const trailerAlreadyWatched = (): boolean => {
  try {
    return localStorage.getItem(TRAILER_WATCHED_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * Fullscreen trailer overlay.
 *
 * The very first viewing is mandatory: no pause, seeking, skip or close until
 * the clip finishes. Once it has been watched end-to-end, later viewings (a
 * replay, or a replay after changing settings) allow skip / close / pause.
 */
export function TrailerPlayer({ src, poster, onEnded, onClose }: TrailerPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const endedRef = useRef(false);
  const [videoLoading, setVideoLoading] = useState(true);
  // First run is locked; any later run is skippable.
  const [skippable, setSkippable] = useState(trailerAlreadyWatched);
  // If the file cannot load, give the rider a way out instead of trapping them.
  const [videoError, setVideoError] = useState(false);
  const canDismiss = skippable || videoError;

  const finish = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    onEnded();
  };

  const handleEnded = () => {
    try {
      localStorage.setItem(TRAILER_WATCHED_KEY, '1');
    } catch {
      // Storage unavailable - the current view still completes normally.
    }
    setSkippable(true);
    finish();
  };

  useLayoutEffect(() => {
    // Mobile browsers block unmuted autoplay, so start muted (always allowed)
    // to get the video moving, then try to enable sound once it's playing.
    const video = videoRef.current;
    if (video) {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) setVideoLoading(false);
      video.muted = true;
      video.defaultMuted = true;
      video.volume = 1;
      video.currentTime = 0;
      const tryUnmute = () => {
        video.muted = false;
        void video.play().catch(() => {
          // Sound still blocked - keep muted; controls let the user unmute.
          video.muted = true;
        });
      };
      void video.play().then(() => {
        // Give mobile a moment, then attempt to enable sound.
        window.setTimeout(tryUnmute, 300);
      }).catch(() => {
        // Even muted autoplay failed (rare) - retry on next interaction.
        const retry = () => { void video.play().catch(() => {}); };
        window.addEventListener('pointerdown', retry, { once: true });
        window.addEventListener('keydown', retry, { once: true });
      });
    }

    // While the trailer is up, swallow the global Enter/Space/R keys so the
    // engine's menu shortcuts don't start the game behind the overlay.
    // On the mandatory first viewing, Escape must not dismiss the trailer.
    const guard = (e: KeyboardEvent) => {
      if (
        e.code === 'Enter' ||
        e.code === 'Space' ||
        e.code === 'KeyR' ||
        // Native video shortcuts: seek, volume, mute, fullscreen, picture-in-picture.
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyM' ||
        e.code === 'KeyF' ||
        e.code === 'KeyP'
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (canDismiss) onClose();
      }
    };
    window.addEventListener('keydown', guard, true);
    return () => window.removeEventListener('keydown', guard, true);
  }, [onClose, canDismiss]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="Game trailer"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        autoPlay
        muted
        preload="metadata"
        className="w-full h-full object-contain bg-black pointer-events-none"
        onContextMenu={(e) => e.preventDefault()}
        onLoadStart={() => setVideoLoading(true)}
        onLoadedData={() => setVideoLoading(false)}
        onCanPlay={() => setVideoLoading(false)}
        onPlaying={() => setVideoLoading(false)}
        onWaiting={() => setVideoLoading(true)}
        onStalled={() => setVideoLoading(true)}
        onError={() => {
          setVideoError(true);
          setVideoLoading(false);
        }}
        onEnded={handleEnded}
        // First viewing cannot be paused - resume immediately if it is.
        onPause={() => {
          if (!canDismiss && !endedRef.current) {
            void videoRef.current?.play().catch(() => {});
          }
        }}
      >
        Your browser does not support the video tag.
      </video>

      {/* Invisible shield: tapping the video must never pause it, and long
          press must never offer "Save video". Skip / Close sit above this. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1]"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => e.preventDefault()}
        onTouchStart={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Buffering notice - non-blocking so Skip / Close stay clickable. */}
      <LoadingPopup
        active={videoLoading}
        delayMs={500}
        className="absolute top-[max(4.5rem,env(safe-area-inset-top,0px))] left-1/2 z-[5] -translate-x-1/2 short-landscape:top-[max(2.25rem,env(safe-area-inset-top,0px))]"
      />

      {!canDismiss && (
        <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full border border-amber-300/50 bg-slate-950/85 px-3 py-1.5 text-center font-bengali text-[11px] font-bold text-amber-200 shadow-lg">
          প্রথম বারের জন্য পুরো ট্রেলার দেখতে হবে
          <span className="ml-1.5 text-[10px] font-semibold text-slate-300">(Watch the full trailer first time)</span>
        </div>
      )}

      {canDismiss && (
        <>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-xl border-2 border-amber-300/70 bg-slate-900/90 px-3 py-2 text-amber-200 font-bold text-sm shadow-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="font-bengali">বাদ দিন</span>
          </button>

          <button
            type="button"
            onClick={finish}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-xl border-2 border-amber-200 bg-gradient-to-r from-red-600 to-amber-500 px-5 py-2.5 text-white font-bold shadow-lg cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span className="font-bengali">স্কিপ করে খেলুন</span>
          </button>
        </>
      )}
    </div>
  );
}

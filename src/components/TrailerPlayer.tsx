import { useLayoutEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { LoadingPopup } from './LoadingPopup';

interface TrailerPlayerProps {
  src: string;
  poster?: string;
  onEnded: () => void;
  onClose: () => void;
}

/**
 * Fullscreen trailer overlay. Plays the game trailer once; when the clip ends
 * (or the rider skips it) `onEnded` fires so the game can start automatically.
 */
export function TrailerPlayer({ src, poster, onEnded, onClose }: TrailerPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const endedRef = useRef(false);
  const [videoLoading, setVideoLoading] = useState(true);

  const finish = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    onEnded();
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
          // Sound still blocked — keep muted; controls let the user unmute.
          video.muted = true;
        });
      };
      void video.play().then(() => {
        // Give mobile a moment, then attempt to enable sound.
        window.setTimeout(tryUnmute, 300);
      }).catch(() => {
        // Even muted autoplay failed (rare) — retry on next interaction.
        const retry = () => { void video.play().catch(() => {}); };
        window.addEventListener('pointerdown', retry, { once: true });
        window.addEventListener('keydown', retry, { once: true });
      });
    }

    // While the trailer is up, swallow the global Enter/Space/R keys so the
    // engine's menu shortcuts don't start the game behind the overlay.
    const guard = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') {
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', guard, true);
    return () => window.removeEventListener('keydown', guard, true);
  }, [onClose]);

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
        controls
        autoPlay
        muted
        preload="metadata"
        className="w-full h-full object-contain bg-black"
        onLoadStart={() => setVideoLoading(true)}
        onLoadedData={() => setVideoLoading(false)}
        onCanPlay={() => setVideoLoading(false)}
        onPlaying={() => setVideoLoading(false)}
        onWaiting={() => setVideoLoading(true)}
        onStalled={() => setVideoLoading(true)}
        onError={() => setVideoLoading(false)}
        onEnded={finish}
      >
        Your browser does not support the video tag.
      </video>

      {/* Buffering notice — non-blocking so Skip / Close stay clickable. */}
      <LoadingPopup
        active={videoLoading}
        delayMs={500}
        className="absolute top-[max(4.5rem,env(safe-area-inset-top,0px))] left-1/2 z-[5] -translate-x-1/2"
      />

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
    </div>
  );
}
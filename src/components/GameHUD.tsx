import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GoogleUser } from '../auth/googleAuth';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Coffee,
  Compass,
  Gauge,
  Lock,
  Loader2,
  LogOut,
  Moon,
  Music,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Shirt,
  Skull,
  Smartphone,
  Smile,
  Store,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BIKE_COLORS,
  BIKE_ORDER,
  BIKE_SPECS,
  ENVIRONMENT_PRESETS,
  GameState,
  JERSEY_SPECS,
  type BikeTierId,
  type BikeColor,
  type EnvironmentPresetId,
  type HudSnapshot,
  type JerseyId,
  type MotionStatus,
  type PlayMode,
} from '../game/types';
import { TrackMinimap } from './TrackMinimap';
import { TrailerPlayer } from './TrailerPlayer';

const TRAILER_SRC = `${import.meta.env.BASE_URL}assets/video/game-trailer-short.mp4`;
const TRAILER_POSTER = `${import.meta.env.BASE_URL}assets/video/game-trailer-poster.jpg`;

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  sfxMuted: boolean;
  musicMuted: boolean;
  motionActive: boolean;
  motionStatus: MotionStatus;
  onStart: () => void;
  /** Pick the ride mode just before the trailer / game starts. */
  onSelectPlayMode: (mode: PlayMode) => void;
  onExitToMenu?: () => void;
  onToggleMute: () => void;
  onToggleSfxMute: () => void;
  onToggleMusicMute: () => void;
  onToggleMotion: () => void;
  onRecalibrateMotion: () => void;
  motionSensitivity: 'low' | 'medium' | 'high';
  onCycleMotionSensitivity: () => void;
  onCycleEnvironment: () => void;
  onSelectEnvironment: (preset: EnvironmentPresetId) => void;
  onSetBikeColor: (color: BikeColor) => void;
  onOpenShowroom: () => void;
  onCloseShowroom: () => void;
  onSelectBike: (bikeId: BikeTierId) => { ok: boolean; message: string } | void;
  onAutoUpgradeBike: (bikeId: BikeTierId) => { ok: boolean; message: string } | void;
  onDismissUpgradePrompt: (bikeId: BikeTierId) => void;
  onTogglePause: () => void;
  onResumeGame: () => void;
  subscribeMapPose?: (listener: ((x: number, z: number, yaw: number, speedNorm: number) => void) | null) => void;
  /** Signed-in Google rider, shown as a compact chip with a sign-out action. */
  user?: GoogleUser | null;
  onSignOut?: () => void;
}

const EnvPresetIcon: React.FC<{ id: EnvironmentPresetId; className?: string }> = ({ id, className = 'w-3.5 h-3.5' }) => {
  if (id === 'morning') return <Sunrise className={`${className} text-amber-300`} />;
  if (id === 'afternoon') return <Sun className={`${className} text-yellow-300`} />;
  if (id === 'sunset') return <Sunset className={`${className} text-orange-400`} />;
  return <Moon className={`${className} text-sky-300`} />;
};

/** Compact Top-5 strip shared by the start menu and the game-over card. */
const TopScoresStrip: React.FC<{ scores: number[] }> = ({ scores }) => {
  if (scores.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-slate-900/95 px-2 py-1 text-left">
      <Trophy className="h-3 w-3 shrink-0 text-amber-400" />
      <span title="Top 5" className="font-bengali shrink-0 text-[10px] font-bold leading-none text-amber-300">
        শীর্ষ ৫
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums text-[10px] leading-none">
        {scores.map((s, i) => (
          <span key={i} className={i === 0 ? 'font-bold text-amber-200' : 'text-slate-300'}>
            <span className="opacity-60">{i + 1}.</span> {s.toLocaleString()}
          </span>
        ))}
      </div>
    </div>
  );
};

const TitleLockupSVG: React.FC = () => (
  <svg
    viewBox="0 0 560 132"
    className="w-full max-w-[440px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
    aria-label="DTA - Deshe Thaki Ami - ডিটিএ দেশে থাকি আমি"
  >
    <defs>
      <linearGradient id="heroRed" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ef4444" />
        <stop offset="55%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#991b1b" />
      </linearGradient>
      <linearGradient id="goldTrim" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#fef08a" />
      </linearGradient>
    </defs>
    {/* Dhaka Rickshaw-Art Ribbon */}
    <path d="M22 20 L538 12 L520 84 L12 92 Z" fill="#111827" stroke="url(#goldTrim)" strokeWidth="4" />
    <path d="M34 26 L166 23 L152 78 L24 81 Z" fill="url(#heroRed)" />
    <text
      x="97"
      y="62"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="40"
      fontWeight="800"
      fontFamily="Chakra Petch, Noto Sans Bengali, sans-serif"
      letterSpacing="1"
    >
      DTA
    </text>
    <text
      x="344"
      y="58"
      textAnchor="middle"
      fill="url(#goldTrim)"
      fontSize="34"
      fontWeight="800"
      fontFamily="Noto Sans Bengali, sans-serif"
    >
      দেশে থাকি আমি
    </text>
    <text
      x="344"
      y="80"
      textAnchor="middle"
      fill="#fef3c7"
      fontSize="15"
      fontWeight="700"
      fontFamily="Chakra Petch, sans-serif"
      letterSpacing="1.5"
    >
      DESHE THAKI AMI
    </text>
    <rect x="64" y="94" width="432" height="30" rx="6" fill="#065f46" stroke="#fde047" strokeWidth="2" />
    <text
      x="280"
      y="114"
      textAnchor="middle"
      fill="#fef9c3"
      fontSize="15"
      fontWeight="700"
      fontFamily="Noto Sans Bengali, sans-serif"
    >
      Powered By Bhai Brothers
    </text>
  </svg>
);

const BikeSilhouetteSVG: React.FC<{ accentHex: string; tier: 1 | 2 | 3 }> = ({ accentHex, tier }) => (
  <svg viewBox="0 0 180 84" className="w-full h-16" aria-hidden="true">
    {/* Ground shadow */}
    <ellipse cx="90" cy="76" rx="64" ry="5" fill="#020617" opacity="0.6" />
    {/* Rear & Front wheels */}
    <circle cx="40" cy="58" r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
    <circle cx="40" cy="58" r="7" fill={accentHex} opacity="0.85" />
    <circle cx="140" cy="58" r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
    <circle cx="140" cy="58" r="7" fill={accentHex} opacity="0.85" />
    {/* Swingarm & Exhaust */}
    <path d="M40 58 L76 54 L94 60 L44 63 Z" fill="#475569" />
    <path d="M26 54 L66 57 L68 62 L24 58 Z" fill="#cbd5e1" />
    {/* Frame & Engine block */}
    <path d="M62 38 L94 34 L112 52 L74 56 Z" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
    {/* Fuel Tank + Tier Fairing */}
    {tier === 1 && (
      <path d="M52 34 L84 26 L108 32 L98 44 L54 42 Z" fill={accentHex} stroke="#f8fafc" strokeWidth="1.5" />
    )}
    {tier === 2 && (
      <>
        <path d="M46 32 L86 24 L116 32 L106 46 L52 42 Z" fill={accentHex} stroke="#fef08a" strokeWidth="1.8" />
        <path d="M98 34 L124 38 L118 52 L92 48 Z" fill="#0f172a" stroke={accentHex} strokeWidth="1.5" />
      </>
    )}
    {tier === 3 && (
      <>
        <path d="M42 30 L84 22 L122 26 L136 38 L108 50 L48 42 Z" fill={accentHex} stroke="#fef08a" strokeWidth="2" />
        <path d="M116 20 L132 16 L128 28 Z" fill="#38bdf8" opacity="0.85" />
        <path d="M88 38 L126 42 L114 55 L82 52 Z" fill="#0f172a" stroke="#fde047" strokeWidth="1.5" />
      </>
    )}
    {/* Seat & Tail */}
    <path d="M36 30 L68 32 L72 39 L30 35 Z" fill="#090d16" />
    {/* Fork & Headlight */}
    <line x1="112" y1="24" x2="140" y2="58" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
    <polygon points="122,26 138,30 132,38 118,34" fill="#fef08a" />
  </svg>
);

/** Side-view preview of the upcoming 160 cc 4V Carbon bike (start-menu teaser only). */
const CarbonBikePreviewSVG: React.FC<{ className?: string }> = ({ className = 'w-full h-14' }) => (
  <svg viewBox="0 0 180 84" className={className} aria-label="160 cc 4V Carbon bike - Coming Soon">
    <defs>
      <pattern id="carbonWeave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill="#18181b" />
        <rect width="4" height="4" fill="#3f3f46" />
        <rect x="4" y="4" width="4" height="4" fill="#3f3f46" />
      </pattern>
      <linearGradient id="carbonGlint" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#fef08a" />
      </linearGradient>
    </defs>
    {/* Ground shadow */}
    <ellipse cx="90" cy="76" rx="64" ry="5" fill="#020617" opacity="0.6" />
    {/* Wheels */}
    <circle cx="40" cy="58" r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
    <circle cx="40" cy="58" r="7" fill="#f59e0b" opacity="0.85" />
    <circle cx="140" cy="58" r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
    <circle cx="140" cy="58" r="7" fill="#f59e0b" opacity="0.85" />
    {/* Swingarm & exhaust */}
    <path d="M40 58 L76 54 L94 60 L44 63 Z" fill="#475569" />
    <path d="M26 54 L66 57 L68 62 L24 58 Z" fill="#cbd5e1" />
    {/* Engine block */}
    <path d="M62 38 L94 34 L112 52 L74 56 Z" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
    {/* Full carbon-fibre fairing with a 4V badge */}
    <path
      d="M38 32 L84 20 L122 24 L138 36 L110 52 L48 43 Z"
      fill="url(#carbonWeave)"
      stroke="url(#carbonGlint)"
      strokeWidth="2"
    />
    <path d="M52 40 L104 34 L116 42 L96 47 L58 44 Z" fill="#0f172a" opacity="0.85" />
    <text x="83" y="43" textAnchor="middle" fill="#fef08a" fontSize="9" fontWeight="900" fontFamily="Chakra Petch, sans-serif">
      4V
    </text>
    {/* Seat & tail */}
    <path d="M34 28 L68 30 L72 37 L28 33 Z" fill="#090d16" />
    {/* Fork & headlight */}
    <line x1="112" y1="24" x2="140" y2="58" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
    <polygon points="122,26 138,30 132,38 118,34" fill="#7dd3fc" />
  </svg>
);

const JERSEY_TORSO_PATH =
  'M54 11 Q70 19 86 11 L101 18 Q103 34 96 47 C93 66 93 84 96 104 Q70 110 44 104 C47 84 47 66 44 47 Q37 34 39 18 Z';
const JERSEY_LEFT_SLEEVE_PATH =
  'M39 18 Q32 23 27 40 L17 95 Q22 98 28 97 L39 51 Q42 42 44 47 Z';
const JERSEY_RIGHT_SLEEVE_PATH =
  'M101 18 Q108 23 113 40 L123 95 Q118 98 112 97 L101 51 Q98 42 96 47 Z';

const JerseyPreviewSVG: React.FC<{ jerseyId: JerseyId; className?: string }> = ({
  jerseyId,
  className = 'w-full h-24',
}) => {
  if (jerseyId === 'thriller_160r') {
    return (
      <svg viewBox="0 0 140 120" className={`${className} drop-shadow`} aria-label="Thriller 160R 4V Jersey">
        <defs>
          <clipPath id="thrillerTorsoClip">
            <path d={JERSEY_TORSO_PATH} />
          </clipPath>
          <clipPath id="thrillerLeftClip">
            <path d={JERSEY_LEFT_SLEEVE_PATH} />
          </clipPath>
          <clipPath id="thrillerRightClip">
            <path d={JERSEY_RIGHT_SLEEVE_PATH} />
          </clipPath>
        </defs>
        {/* Sleeves */}
        <g clipPath="url(#thrillerLeftClip)">
          <rect x="10" y="10" width="40" height="100" fill="#062940" />
          <polygon points="24,18 42,16 38,34 24,30" fill="#bfe229" />
          <text x="27" y="75" fill="#ffffff" fontSize="4.6" fontWeight="900" fontStyle="italic" transform="rotate(78 27 75)">
            DRAGSTER
          </text>
        </g>
        <g clipPath="url(#thrillerRightClip)">
          <rect x="92" y="10" width="40" height="100" fill="#062940" />
          <polygon points="96,16 116,20 112,35 97,32" fill="#bfe229" />
          <polygon points="108,71 124,79 125,85 109,77" fill="#bfe229" />
          <polygon points="109,80 125,88 126,92 110,84" fill="#ef4444" />
        </g>
        {/* Tailored Torso */}
        <g clipPath="url(#thrillerTorsoClip)">
          <rect x="36" y="10" width="68" height="104" fill="#062940" />
          <polygon points="36,12 68,12 61,38 40,46" fill="#174a66" />
          <polygon points="68,12 104,12 98,38 73,42" fill="#78b433" />
          <polygon points="40,24 58,19 55,36 40,42" fill="#bfe229" />
          <polygon points="71,16 96,16 92,33 74,36" fill="#bfe229" />
          {/* Hero H */}
          <polygon points="79,34 83,33 83,44 79,43" fill="#bfe229" />
          <polygon points="85,33 89,35 89,40 85,41" fill="#bfe229" />
          {/* Thriller 160R + hollow 4V */}
          <g transform="rotate(-12 70 76)">
            <rect x="52" y="57" width="34" height="1.4" fill="#ef4444" />
            <text x="70" y="64" textAnchor="middle" fill="#ffffff" fontSize="7.4" fontWeight="900" fontStyle="italic">
              THRILLER
            </text>
            <text x="77" y="70" textAnchor="middle" fill="#ffffff" fontSize="5.4" fontWeight="900" fontStyle="italic">
              160R
            </text>
            <text x="71" y="90" textAnchor="middle" fill="none" stroke="#b6da2a" strokeWidth="1.5" fontSize="22" fontWeight="900" fontStyle="italic">
              4V
            </text>
          </g>
        </g>
        {/* Inner collar + neon-lime ribbed crew neck */}
        <path d="M56 12 Q70 16 84 12 Q70 22 56 12 Z" fill="#9ca3af" opacity="0.55" />
        <path d="M54 11 Q70 25 86 11" fill="none" stroke="#9ec626" strokeWidth="3.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (jerseyId === 'xtreme_160r') {
    return (
      <svg viewBox="0 0 140 120" className={`${className} drop-shadow`} aria-label="Xtreme 160R Jersey">
        <defs>
          <linearGradient id="x160Grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6b0f13" />
            <stop offset="44%" stopColor="#dc1e26" />
            <stop offset="52%" stopColor="#09090b" />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
          <clipPath id="x160TorsoClip">
            <path d={JERSEY_TORSO_PATH} />
          </clipPath>
          <clipPath id="x160LeftClip">
            <path d={JERSEY_LEFT_SLEEVE_PATH} />
          </clipPath>
          <clipPath id="x160RightClip">
            <path d={JERSEY_RIGHT_SLEEVE_PATH} />
          </clipPath>
        </defs>
        <g clipPath="url(#x160LeftClip)">
          <rect x="10" y="10" width="40" height="100" fill="#dc1e26" />
          <polygon points="22,42 42,35 36,68 18,74" fill="#991117" />
          <rect x="14" y="90" width="20" height="10" fill="#141417" />
        </g>
        <g clipPath="url(#x160RightClip)">
          <rect x="92" y="10" width="40" height="100" fill="#dc1e26" />
          <polygon points="98,35 118,42 122,74 104,68" fill="#991117" />
          <rect x="106" y="90" width="20" height="10" fill="#141417" />
        </g>
        <g clipPath="url(#x160TorsoClip)">
          <rect x="36" y="10" width="68" height="104" fill="url(#x160Grad)" />
          <polygon points="38,39 63,38 70,48 100,29 100,45 81,58 93,70 82,76 70,65 40,86 40,68 59,57 38,46" fill="#e2e8f0" />
          <text x="53" y="29" textAnchor="middle" fill="#ffffff" fontSize="4.6" fontWeight="900" fontStyle="italic">
            XTREME
          </text>
          <polygon points="81,24 84,23 84,32 81,31" fill="#ffffff" />
          <polygon points="86,23 89,25 89,29 86,30" fill="#ffffff" />
          <text x="70" y="99" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900" fontStyle="italic" transform="rotate(-4 70 99)">
            XTREME
          </text>
        </g>
        <path d="M56 12 Q70 16 84 12 Q70 22 56 12 Z" fill="#9ca3af" opacity="0.55" />
        <path d="M54 11 Q70 25 86 11" fill="none" stroke="#09090b" strokeWidth="3.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (jerseyId === 'karizma_xmr') {
    return (
      <svg viewBox="0 0 140 120" className={`${className} drop-shadow`} aria-label="Karizma XMR Jersey">
        <defs>
          <clipPath id="kzmTorsoClip">
            <path d={JERSEY_TORSO_PATH} />
          </clipPath>
          <clipPath id="kzmLeftClip">
            <path d={JERSEY_LEFT_SLEEVE_PATH} />
          </clipPath>
          <clipPath id="kzmRightClip">
            <path d={JERSEY_RIGHT_SLEEVE_PATH} />
          </clipPath>
        </defs>
        <g clipPath="url(#kzmLeftClip)">
          <rect x="10" y="10" width="40" height="100" fill="#ecc914" />
          <polygon points="22,16 44,16 42,40 24,46" fill="#09090b" />
          <polygon points="23,40 42,34 40,44 21,50" fill="#4b5563" />
          <rect x="14" y="90" width="20" height="10" fill="#9e840c" />
        </g>
        <g clipPath="url(#kzmRightClip)">
          <rect x="92" y="10" width="40" height="100" fill="#ecc914" />
          <polygon points="96,16 118,16 116,46 98,40" fill="#09090b" />
          <polygon points="98,34 117,40 119,50 100,44" fill="#4b5563" />
          <rect x="106" y="90" width="20" height="10" fill="#9e840c" />
        </g>
        <g clipPath="url(#kzmTorsoClip)">
          <rect x="36" y="10" width="68" height="104" fill="#ecc914" />
          <polygon points="36,10 104,10 104,40 70,58 36,40" fill="#09090b" />
          <polygon points="36,36 70,54 104,36 104,47 70,66 36,47" fill="#4b5563" />
          <polygon points="36,47 70,66 104,47 104,52 70,70 36,52" fill="#09090b" />
          <text x="53" y="29" textAnchor="middle" fill="#ffffff" fontSize="4.4" fontWeight="900" fontStyle="italic">
            KARIZMA
          </text>
          <polygon points="81,24 84,23 84,32 81,31" fill="#facc15" />
          <polygon points="86,23 89,25 89,29 86,30" fill="#facc15" />
          <text x="70" y="97" textAnchor="middle" fill="#9e840a" fontSize="14.5" fontWeight="900" fontStyle="italic" transform="rotate(-7 70 97)">
            XMR
          </text>
        </g>
        <path d="M56 12 Q70 16 84 12 Q70 22 56 12 Z" fill="#9ca3af" opacity="0.55" />
        <path d="M54 11 Q70 25 86 11" fill="none" stroke="#09090b" strokeWidth="3.8" strokeLinecap="round" />
      </svg>
    );
  }
  // Default: xtreme_125r Black & Grey
  return (
    <svg viewBox="0 0 140 120" className={`${className} drop-shadow`} aria-label="Xtreme 125R Jersey">
      <defs>
        <clipPath id="x125TorsoClip">
          <path d={JERSEY_TORSO_PATH} />
        </clipPath>
        <clipPath id="x125LeftClip">
          <path d={JERSEY_LEFT_SLEEVE_PATH} />
        </clipPath>
        <clipPath id="x125RightClip">
          <path d={JERSEY_RIGHT_SLEEVE_PATH} />
        </clipPath>
      </defs>
      <g clipPath="url(#x125LeftClip)">
        <rect x="10" y="10" width="40" height="100" fill="#0a0b0e" />
        <polygon points="22,42 42,35 36,68 18,74" fill="#34383f" />
        <rect x="14" y="90" width="20" height="10" fill="#90959d" />
      </g>
      <g clipPath="url(#x125RightClip)">
        <rect x="92" y="10" width="40" height="100" fill="#0a0b0e" />
        <polygon points="98,35 118,42 122,74 104,68" fill="#34383f" />
        <rect x="106" y="90" width="20" height="10" fill="#90959d" />
      </g>
      <g clipPath="url(#x125TorsoClip)">
        <rect x="36" y="10" width="68" height="104" fill="#090a0d" />
        <rect x="36" y="10" width="68" height="46" fill="#24272e" />
        <polygon points="38,39 63,38 70,48 100,29 100,45 81,58 93,70 82,76 70,65 40,86 40,68 59,57 38,46" fill="#858a92" stroke="#2b2e35" strokeWidth="1.2" />
        <text x="53" y="29" textAnchor="middle" fill="#ffffff" fontSize="4.6" fontWeight="900" fontStyle="italic">
          XTREME
        </text>
        <polygon points="81,24 84,23 84,32 81,31" fill="#ffffff" />
        <polygon points="86,23 89,25 89,29 86,30" fill="#ffffff" />
        <text x="70" y="99" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900" fontStyle="italic" transform="rotate(-4 70 99)">
          XTREME
        </text>
      </g>
      <path d="M56 12 Q70 16 84 12 Q70 22 56 12 Z" fill="#9ca3af" opacity="0.55" />
      <path d="M54 11 Q70 25 86 11" fill="none" stroke="#09090b" strokeWidth="3.8" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Nearest ancestor that can actually scroll vertically right now.
 * Used to decide whether the wheel should zoom or be handed back to the
 * browser for scrolling.
 */
function getScrollableParent(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const overflowY = window.getComputedStyle(node).overflowY;
    if (/(auto|scroll|overlay)/.test(overflowY) && node.scrollHeight > node.clientHeight + 1) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Wheel / pinch / button zoom for the scrollable overlay cards (menu + game over).
 * The card is scaled with the CSS `zoom` property so its layout reflows and the
 * surrounding overlay can scroll to reach the enlarged content.
 */
function useCardZoom(active: boolean, minZoom = 0.6, maxZoom = 1.75) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const pinchStartDistRef = useRef(0);
  const pinchStartZoomRef = useRef(1);

  const applyZoom = useCallback(
    (next: number) => {
      const clamped = Math.round(Math.min(maxZoom, Math.max(minZoom, next)) * 100) / 100;
      zoomRef.current = clamped;
      setZoom(clamped);
    },
    [minZoom, maxZoom]
  );

  useEffect(() => {
    if (!active) return;
    const el = cardRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      // Ctrl/Cmd + wheel always zooms, matching normal browser conventions.
      // Otherwise, if the card already overflows its scroll container, let the
      // wheel scroll instead of trapping the player at a zoom they can't pan.
      if (!e.ctrlKey && !e.metaKey && getScrollableParent(el)) return;

      e.preventDefault();
      e.stopPropagation();
      const delta = Math.abs(e.deltaY) < 40 ? -e.deltaY * 0.004 : e.deltaY < 0 ? 0.08 : -0.08;
      applyZoom(zoomRef.current + delta);
    };

    const getTouchDist = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStartDistRef.current = getTouchDist(e.touches);
        pinchStartZoomRef.current = zoomRef.current;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDistRef.current > 0) {
        e.preventDefault();
        e.stopPropagation();
        const dist = getTouchDist(e.touches);
        applyZoom(pinchStartZoomRef.current * (dist / pinchStartDistRef.current));
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchStartDistRef.current = 0;
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [active, applyZoom]);

  return {
    cardRef,
    zoom,
    zoomIn: () => applyZoom(zoomRef.current + 0.12),
    zoomOut: () => applyZoom(zoomRef.current - 0.12),
    resetZoom: () => applyZoom(1),
  };
}

const CardZoomBar: React.FC<{
  zoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onReset: () => void;
}> = ({ zoom, onZoomOut, onZoomIn, onReset }) => (
  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
    <span className="font-bengali truncate">মাউস হুইল / দুই আঙুলে জুম</span>
    <div className="inline-flex items-center gap-0.5 bg-slate-900 border border-slate-700 rounded-lg p-0.5 shrink-0">
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out"
        className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onReset}
        title="Reset zoom"
        className="px-1.5 py-0.5 rounded hover:bg-slate-800 font-bold tabular-nums text-amber-300 cursor-pointer whitespace-nowrap"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in"
        className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  sfxMuted,
  musicMuted,
  motionActive,
  motionStatus,
  onStart,
  onSelectPlayMode,
  onExitToMenu,
  onToggleMute,
  onToggleSfxMute,
  onToggleMusicMute,
  onToggleMotion,
  onRecalibrateMotion,
  motionSensitivity,
  onCycleMotionSensitivity,
  onCycleEnvironment,
  onSelectEnvironment,
  onSetBikeColor,
  onOpenShowroom,
  onCloseShowroom,
  onSelectBike,
  onAutoUpgradeBike,
  onDismissUpgradePrompt,
  onTogglePause,
  onResumeGame,
  subscribeMapPose,
  user,
  onSignOut,
}) => {
  const [showroomFeedback, setShowroomFeedback] = useState<string | null>(null);
  const [menuBikeFeedback, setMenuBikeFeedback] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [modePickerOpen, setModePickerOpen] = useState(false);
  const menuZoom = useCardZoom(hud.gameState === GameState.MENU);
  const gameOverZoom = useCardZoom(hud.gameState === GameState.GAME_OVER);

  useEffect(() => {
    if (hud.gameState !== GameState.MENU) return;
    setIntroDone(false);
    const t = window.setTimeout(() => setIntroDone(true), 1000);
    return () => window.clearTimeout(t);
  }, [hud.gameState]);

  useEffect(() => {
    if (hud.gameState !== GameState.SHOWROOM) {
      setShowroomFeedback(null);
    }
    if (hud.gameState !== GameState.MENU) {
      setMenuBikeFeedback(null);
    }
  }, [hud.gameState]);
  const activeBike = BIKE_SPECS[hud.equippedBikeId];
  const affordableUpgradeBike = hud.affordableNextBikeId ? BIKE_SPECS[hud.affordableNextBikeId] : null;

  const handleBikeAction = (bikeId: BikeTierId) => {
    const res = onSelectBike(bikeId);
    if (res && res.message) {
      if (hud.gameState === GameState.MENU) {
        setMenuBikeFeedback(res.message);
      } else if (!res.ok) {
        setShowroomFeedback(res.message);
      } else {
        setShowroomFeedback(null);
      }
    } else if (hud.gameState === GameState.SHOWROOM) {
      setShowroomFeedback(null);
    }
  };

  // === NILOY HERO SHOWROOM MODAL (SINGLE-PAGE BIKE-WISE BIKES + T-SHIRTS) ===
  if (hud.gameState === GameState.SHOWROOM) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4 bg-slate-950/68 pointer-events-auto overflow-y-auto short-landscape:p-2">
        {/* Top Showroom Header */}
        <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-slate-950 via-red-950/90 to-slate-950 border-2 border-amber-400 rounded-2xl px-3.5 py-2.5 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-600 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow">
              <Store className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bengali text-base sm:text-lg font-extrabold text-amber-300 leading-tight">
                  নিলয় হিরো শোরুম • NILOY HERO SHOWROOM
                </h2>
                <span className="bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-[11px] font-bengali font-bold px-2 py-0.5 rounded-md">
                  বাইক আনলক: {hud.unlockedBikes.length}/4
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5">
                যে বাইক বেছে নেবেন, সেই মডেলের হিরো টি-শার্ট অটোমেটিক রাইডারের গায়ে পরিবর্তন হবে!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowroomFeedback(null);
                onCloseShowroom();
              }}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-500 hover:border-amber-300 text-white px-3 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span className="font-bengali">ফিরুন</span>
              <span className="text-[11px] text-slate-300">(Esc)</span>
            </button>
          </div>
        </div>

        {/* Same-page 4 Bike Cards — each bike paired 1-to-1 with its matching Rider T-Shirt */}
        <div className="max-w-6xl w-full mx-auto my-auto pt-2.5 space-y-2.5 short-landscape:space-y-1.5 short-landscape:pt-1">
          {showroomFeedback && (
            <div className="bg-amber-400 text-slate-950 border-2 border-slate-950 rounded-xl px-4 py-1.5 text-center font-bengali text-xs sm:text-sm font-extrabold shadow-lg">
              {showroomFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 short-landscape:grid-cols-4 short-landscape:gap-1.5">
            {BIKE_ORDER.map((bikeId) => {
              const spec = BIKE_SPECS[bikeId];
              const pairedJersey = JERSEY_SPECS[spec.jerseyId];
              const isOwned = hud.unlockedBikes.includes(bikeId);
              const isNextUnlock = hud.nextUnlockBikeId === bikeId;
              const progressionLocked = !isOwned && !isNextUnlock;
              const isEquipped = hud.equippedBikeId === bikeId;
              const canUnlock = isNextUnlock && hud.score >= spec.unlockScore;
              const remainingScore = Math.max(0, spec.unlockScore - hud.score);
              const topSpeedKmh = Math.round(spec.maxNormalMps * 3.4);

              return (
                <div
                  key={bikeId}
                  onClick={() => handleBikeAction(bikeId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleBikeAction(bikeId);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-2xl p-3 shadow-2xl border-2 transition-colors short-landscape:p-2 ${
                    progressionLocked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                  } ${
                    isEquipped
                      ? 'bg-slate-950/95 border-emerald-400 shadow-[0_0_22px_rgba(52,211,153,0.22)]'
                      : isOwned
                        ? 'bg-slate-950/92 border-sky-400/70 hover:border-sky-300'
                        : canUnlock
                          ? 'bg-slate-950/95 border-amber-400 hover:border-amber-200'
                          : 'bg-slate-950/90 border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md text-slate-950"
                        style={{ backgroundColor: spec.accentHex }}
                      >
                        Smash Tier {spec.smashRank} · {spec.ccLabel} · {spec.shortNameEn}
                      </span>
                      {isEquipped ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 font-bengali">
                          <CheckCircle2 className="w-3.5 h-3.5" /> চালু
                        </span>
                      ) : isOwned ? (
                        <span className="text-xs font-bold text-sky-300 font-bengali">আনলকড</span>
                      ) : progressionLocked ? (
                        <span className="text-[10px] font-bold text-slate-400 font-bengali">আগের বাইক আগে</span>
                      ) : canUnlock ? (
                        <span className="text-xs font-extrabold tabular-nums text-amber-300">চালু করুন</span>
                      ) : (
                        <span className="text-xs font-bold text-amber-300">
                          {spec.unlockScore.toLocaleString()} স্কোর
                        </span>
                      )}
                    </div>

                    {/* Paired Bike Silhouette + Matching Rider T-Shirt Side-by-Side */}
                    <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-2 py-1.5 mb-2 grid grid-cols-[1fr_auto] items-center gap-2">
                      <BikeSilhouetteSVG accentHex={spec.accentHex} tier={spec.tier} />
                      <div className="flex flex-col items-center border-l border-slate-800 pl-2">
                        <JerseyPreviewSVG jerseyId={spec.jerseyId} className="w-12 h-11" />
                        <span className="text-[9px] font-bold text-slate-300 leading-none mt-0.5">+ টি-শার্ট</span>
                      </div>
                    </div>

                    <h3 className="font-bengali text-base font-extrabold text-white leading-snug">{spec.nameBn}</h3>
                    <p className="text-[11px] font-semibold text-slate-400">{spec.nameEn}</p>

                    <div className="mt-1.5 flex items-center gap-1.5 bg-slate-900/90 border border-slate-700/80 rounded-lg px-2 py-1 text-[10px]">
                      <Shirt className="w-3 h-3 text-amber-300 shrink-0" />
                      <span className="font-bengali text-slate-300 truncate">
                        টি-শার্ট: <strong className="text-white">{pairedJersey.nameEn}</strong>
                      </span>
                    </div>

                    {/* Smash Power Box */}
                    <div className="mt-1.5 bg-red-950/65 border border-red-400/40 rounded-lg px-2 py-1 flex items-start gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                      <div className="text-[11px] leading-snug">
                        <div className="font-bengali font-bold text-amber-200">{spec.smashSummaryBn}</div>
                        <div className="text-[10px] text-slate-300">{spec.smashSummaryEn}</div>
                      </div>
                    </div>

                    {/* Specs Grid */}
                    <div className="grid grid-cols-2 gap-1.5 mt-2 text-xs">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-sky-400" /> কম্বো / নাইট্রো
                        </div>
                        <div className="font-bold tabular-nums text-white mt-0.5 text-[11px]">
                          {spec.comboHoldSec}s <span className="text-sky-300">/ {spec.nitroDurationSec}s</span>
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Gauge className="w-3 h-3 text-amber-400" /> সর্বোচ্চ গতি
                        </div>
                        <div className="font-bold tabular-nums text-amber-300 mt-0.5 text-[11px]">{topSpeedKmh} km/h</div>
                      </div>
                    </div>
                  </div>

                  {/* CTA Button */}
                  <div className="mt-2.5">
                    {isEquipped ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBikeAction(bikeId);
                        }}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-200 text-white font-bold text-xs cursor-pointer"
                      >
                        <span className="font-bengali">বর্তমান বাইক · চালান (PLAY)</span>
                      </button>
                    ) : isOwned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBikeAction(bikeId);
                        }}
                        className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 border border-sky-200 text-white font-bold text-xs cursor-pointer"
                      >
                        <span className="font-bengali">বাইক ও টি-শার্ট নিন</span>
                      </button>
                    ) : progressionLocked ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-bengali">আগের বাইকটি আগে আনলক করুন</span>
                      </button>
                    ) : canUnlock ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBikeAction(bikeId);
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 border border-amber-200 text-slate-950 font-extrabold text-xs cursor-pointer shadow-lg"
                      >
                        <span className="font-bengali">স্কোর দিয়ে চালু করুন</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-bengali tabular-nums">
                          আরও {remainingScore.toLocaleString()} স্কোর দরকার
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // === PAUSE OVERLAY ===
  if (hud.gameState === GameState.PAUSE) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 pointer-events-auto overflow-y-auto">
        <div className="w-full max-w-sm bg-slate-950 border-2 border-amber-400 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 text-center my-auto short-landscape:max-w-4xl short-landscape:space-y-2 short-landscape:p-3">
          <div>
            <div className="inline-block bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md mb-1.5">
              বিরতি • PAUSED
            </div>
            <h2 className="font-bengali text-2xl sm:text-3xl font-extrabold text-amber-300 tracking-wide">
              খেলা থামানো হয়েছে
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              চাপ দিন <span className="font-bengali">Esc</span> আবার চালু করতে
            </p>
          </div>

          {/* Audio controls: independent SFX + Music toggles */}
          <div className="grid grid-cols-2 gap-2 text-left short-landscape:grid-cols-4">
            <button
              type="button"
              onClick={onToggleSfxMute}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer ${
                sfxMuted
                  ? 'bg-slate-900 border-slate-600 text-slate-400 hover:border-amber-300'
                  : 'bg-slate-900 border-emerald-400/70 text-emerald-200 hover:border-emerald-300'
              }`}
            >
              {sfxMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              <span className="font-bengali">{sfxMuted ? 'প্রভাব বন্ধ' : 'প্রভাব চালু'}</span>
              <span className="text-[10px] text-slate-400">(SFX)</span>
            </button>

            <button
              type="button"
              onClick={onToggleMusicMute}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer ${
                musicMuted
                  ? 'bg-slate-900 border-slate-600 text-slate-400 hover:border-amber-300'
                  : 'bg-slate-900 border-sky-400/70 text-sky-200 hover:border-sky-300'
              }`}
            >
              {musicMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
              <span className="font-bengali">{musicMuted ? 'সঙ্গীত বন্ধ' : 'সঙ্গীত চালু'}</span>
              <span className="text-[10px] text-slate-400">(Music)</span>
            </button>
          </div>

          {/* Environment time-of-day selector */}
          <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-2 text-left">
            <div className="text-[11px] font-bengali font-bold text-amber-300 mb-1.5 flex items-center justify-between">
              <span>পরিবেশ / সময় (Environment)</span>
              <span className="text-[10px] text-slate-400 font-sans">
                {ENVIRONMENT_PRESETS.find((e) => e.id === hud.environmentPreset)?.labelEn}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 short-landscape:grid-cols-8">
              {ENVIRONMENT_PRESETS.map((env) => {
                const active = hud.environmentPreset === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onSelectEnvironment(env.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg border text-[11px] font-bengali font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                        : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <EnvPresetIcon id={env.id} className="w-3.5 h-3.5" />
                    <span>{env.labelBn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Run stats */}
          <div className="grid grid-cols-2 gap-2 text-left short-landscape:grid-cols-4">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
              <span className="text-xs text-slate-300 font-bengali">স্কোর</span>
              <span className="text-sm font-bold tabular-nums text-white">{hud.score.toLocaleString()}</span>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
              <span className="text-xs text-slate-300 font-bengali">দূরত্ব</span>
              <span className="text-sm font-bold tabular-nums text-emerald-300">{hud.distanceMeters}m</span>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
              <span className="text-xs text-slate-300 font-bengali">গাড়ি চুরমার</span>
              <span className="text-sm font-bold tabular-nums text-amber-300">{hud.wrecksCount}</span>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
              <span className="text-xs text-slate-300 font-bengali">ল্যাপ</span>
              <span className="text-sm font-bold tabular-nums text-sky-300">{hud.lapCount}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onResumeGame}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 active:scale-[0.98] text-white font-bold text-base py-3.5 rounded-xl border-2 border-emerald-200 shadow-lg cursor-pointer short-landscape:py-2"
          >
            <Play className="w-5 h-5 fill-current" />
            <span className="font-bengali text-lg font-extrabold">চালিয়ে যান</span>
            <span className="text-xs uppercase tracking-wider text-emerald-100">(RESUME · Esc)</span>
          </button>

          <button
            type="button"
            onClick={() => onExitToMenu?.()}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-amber-200 font-bold text-base py-3 rounded-xl border-2 border-amber-400/60 shadow-lg cursor-pointer short-landscape:py-2"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-bengali text-lg font-extrabold">মেনুতে ফিরুন</span>
            <span className="text-xs uppercase tracking-wider text-amber-100/80">(EXIT · Menu)</span>
          </button>
        </div>
      </div>
    );
  }

  // === MENU SCREEN ===
  if (hud.gameState === GameState.MENU) {
    return (
      <div className="fixed inset-0 z-20 pointer-events-auto overflow-auto overscroll-contain">
        {trailerOpen && (
          <TrailerPlayer
            src={TRAILER_SRC}
            poster={TRAILER_POSTER}
            onClose={() => setTrailerOpen(false)}
            onEnded={() => {
              setTrailerOpen(false);
              onStart();
            }}
          />
        )}
        {modePickerOpen && (
          <div
            className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setModePickerOpen(false)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border-2 border-amber-400/70 bg-slate-950/95 p-4 sm:p-5 shadow-[0_30px_90px_rgba(0,0,0,0.85)] short-landscape:max-w-4xl short-landscape:p-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setModePickerOpen(false)}
                aria-label="Close mode selection"
                className="absolute top-3 right-3 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="font-bengali text-lg font-extrabold text-amber-300 pr-8">
                খেলার মোড বাছুন
              </h2>
              <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Choose play mode · then the trailer plays
              </p>

              <div className="mt-3 grid gap-2 short-landscape:grid-cols-2 short-landscape:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPlayMode('police');
                    setModePickerOpen(false);
                    setTrailerOpen(true);
                  }}
                  className="w-full rounded-xl border-2 border-red-400/60 bg-red-950/45 px-3 py-3 text-left shadow-lg cursor-pointer hover:border-red-300 short-landscape:py-2"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-5 h-5 shrink-0 text-red-300" />
                    <span>
                      <span className="block font-bengali text-base font-extrabold text-white">
                        মামা ভাগিনার খেলা
                      </span>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-200">
                        Mama Vaginar khela
                      </span>
                    </span>
                  </span>
                  <span className="font-bengali mt-1.5 block text-[11px] leading-snug text-slate-300">
                    ট্রাফিক, গাড়ি চুরমার, পুলিশ বাইক ও হেলিকপ্টার — পূর্ণ গেম, সব শব্দসহ।
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectPlayMode('traffic');
                    setModePickerOpen(false);
                    setTrailerOpen(true);
                  }}
                  className="w-full rounded-xl border-2 border-emerald-400/60 bg-emerald-950/40 px-3 py-3 text-left shadow-lg cursor-pointer hover:border-emerald-300 short-landscape:py-2"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-5 h-5 shrink-0 text-emerald-300" />
                    <span>
                      <span className="block font-bengali text-base font-extrabold text-white">
                        একা খেলুন, শহর ঘুরে দেখুন
                      </span>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                        Play alone and explore the city
                      </span>
                    </span>
                  </span>
                  <span className="font-bengali mt-1.5 block text-[11px] leading-snug text-slate-300">
                    রাস্তায় কোনো গাড়ি নেই — চুরমারের শব্দ বা পুলিশের সাইরেন/হেলিকপ্টার শব্দ হবে না।
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
        {rulesOpen && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setRulesOpen(false)}>
            <div className="relative w-full max-w-sm sm:max-w-lg md:max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-amber-400/40 bg-slate-900/95 p-4 sm:p-6 shadow-[0_30px_90px_rgba(0,0,0,0.8)] short-landscape:max-w-5xl short-landscape:max-h-[92vh] short-landscape:p-3" onClick={(e) => e.stopPropagation()}>
              <button type="button" onClick={() => setRulesOpen(false)} className="absolute top-3 right-3 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
              <h2 className="font-bengali text-xl font-extrabold text-amber-300 mb-4">খেলার নিয়ম · Rules</h2>
              <ul className="font-bengali space-y-2 text-sm text-slate-200 list-disc pl-5 short-landscape:grid short-landscape:grid-cols-2 short-landscape:gap-x-6 short-landscape:gap-y-1 short-landscape:space-y-0 short-landscape:text-xs">
                <li>ঢাকার রাস্তায় বাম লেন ধরে ছুটুন—১০+ গাড়ি চুরমারে পুলিশ ও ৩০+ গাড়িতে হেলিকপ্টার নামবে!</li>
                <li>ঢাকার বাম লেনের নিয়ম: বাম লেন দিয়ে সামনে এগোন, ডান পাশে বিপরীত দিকের গাড়ি। রাস্তার মোড়, ফ্লাইওভার ও পাশের এলাকাগুলো ঘুরে দেখুন!</li>
                <li>W/↑ চালান, S/↓ ব্রেক, A/D স্টিয়ার।</li>
                <li>ট্রাফিক বাম দিকে চলে — ডান দিকে যাবেন না।</li>
                <li>লাল বাতি ভাঙলে +২০০ × কম্বো পয়েন্ট।</li>
                <li>সাইডওয়াকে চালালে +১০/সেকেন্ড, ভুল পথে +১৫/সেকেন্ড।</li>
                <li>৳ টাকা কয়েন, পেট্রোল জেরিক্যান, নাইট্রো অর্ব সংগ্রহ করুন।</li>
                <li>পেট্রোল শেষ হলে ৪ সেকেন্ড বন্ধ থাকলে গেম ওভার।</li>
                <li>বড় গাড়ি/পুলিশে ধরা পড়লে স্ল্যাপার সিকোয়েন্স।</li>
                <li>Escape = পজ, Enter = শুরু/রিস্টার্ট, R = রিস্টার্ট।</li>
              </ul>
            </div>
          </div>
        )}
        {/* Cover photo background (menu only) */}
        <img
          src={`${import.meta.env.BASE_URL}assets/coverphoto/Coverphoto.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          fetchPriority="high"
          decoding="async"
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Intro splash: cinematic cover reveal + centered motion-graphic title */}
        {!introDone && (
          <div className="intro-splash fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-black pointer-events-none">
            {/* Zooming cover photo */}
            <div className="intro-cover absolute inset-0">
              <img
                src={`${import.meta.env.BASE_URL}assets/coverphoto/Coverphoto.webp`}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-full h-full object-cover object-center"
              />
            </div>

            {/* Cinematic vignette + darkening */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.85)_100%)]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-black/35" />

            {/* Rotating light rays behind the title */}
            <div
              aria-hidden="true"
              className="intro-rays absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 opacity-30 short-landscape:h-[80vh] short-landscape:w-[80vh]"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.14) 0deg 6deg, transparent 6deg 18deg)',
                maskImage: 'radial-gradient(circle at center, black 0%, transparent 62%)',
                WebkitMaskImage: 'radial-gradient(circle at center, black 0%, transparent 62%)',
              }}
            />

            {/* Centered title block */}
            <div className="relative flex flex-col items-center gap-3 sm:gap-4 px-6 text-center short-landscape:gap-1.5 short-landscape:px-4">
              <div className="intro-title relative w-full max-w-[460px] short-landscape:max-w-[300px]">
                {/* Gold shimmer sweep across the lockup */}
                <div
                  aria-hidden="true"
                  className="intro-shimmer pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-transparent via-amber-200/70 to-transparent"
                />
                <TitleLockupSVG />
              </div>

              {/* Decorative gold divider */}
              <div className="intro-line flex items-center gap-2">
                <span className="block h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-amber-300/90 short-landscape:w-10" />
                <span className="block h-1.5 w-1.5 rotate-45 bg-amber-300" />
                <span className="block h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-amber-300/90 short-landscape:w-10" />
              </div>

              {/* Exclusive byline with soft glow */}
              <div className="intro-glow">
                <span className="intro-letter inline-block font-arcade text-sm sm:text-xl font-bold uppercase tracking-[0.32em] text-amber-200 drop-shadow-[0_0_16px_rgba(251,191,36,0.65)] short-landscape:text-xs">
                  Powered By Bhai Brothers
                </span>
              </div>
            </div>

            {/* Cinematic letterbox bars */}
            <div
              aria-hidden="true"
              className="intro-bar-top absolute inset-x-0 top-0 h-[9vh] bg-black short-landscape:h-[4vh]"
            />
            <div
              aria-hidden="true"
              className="intro-bar-bottom absolute inset-x-0 bottom-0 h-[9vh] bg-black short-landscape:h-[4vh]"
            />
          </div>
        )}

        <div
          aria-hidden="true"
          className="fixed inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/35 to-slate-950/90 pointer-events-none"
        />
        <div
          className={`relative min-h-full flex flex-col gap-2.5 sm:gap-3 p-3 sm:p-6 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] short-landscape:flex-row short-landscape:items-center short-landscape:gap-4 short-landscape:p-2 short-landscape:pl-[max(0.5rem,env(safe-area-inset-left,0px))] short-landscape:pr-[max(0.5rem,env(safe-area-inset-right,0px))] short-landscape:pb-2 ${
            introDone ? 'menu-content-in' : 'opacity-0'
          }`}
        >
          {/* Top bar: Best Score + Audio Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto shrink-0 short-landscape:flex-col short-landscape:items-start short-landscape:gap-2">
          <div className="flex flex-wrap items-center gap-2 short-landscape:flex-col short-landscape:items-start">
            {/* Bhai Brothers logo — transparent, top-left of the front page */}
            <img
              src={`${import.meta.env.BASE_URL}assets/coverphoto/bhaibrotherslogo.webp`}
              alt="Bhai Brothers"
              aria-label="Bhai Brothers"
              draggable={false}
              className="h-9 sm:h-12 w-auto max-w-[34vw] object-contain select-none pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] short-landscape:h-8 short-landscape:max-w-[130px]"
            />
            <div className="flex items-center gap-1.5 bg-slate-950/88 border border-amber-400/55 px-2.5 py-1.5 rounded-xl shadow-lg">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-bengali text-[11px] font-bold text-amber-200">সেরা</span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">(Best)</span>
              <span className="text-sm font-bold tabular-nums text-white">{hud.bestScore.toLocaleString()}</span>
            </div>

          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-1.5 bg-slate-950/88 border border-slate-600 hover:border-amber-400 px-3 py-2 rounded-xl text-xs font-semibold text-slate-100 shadow-lg cursor-pointer"
            >
              {muted || sfxMuted || musicMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              <span className="font-bengali">{muted || sfxMuted || musicMuted ? 'শব্দ বন্ধ' : 'শব্দ চালু'}</span>
              <span className="text-[10px] text-slate-400">({muted || sfxMuted || musicMuted ? 'Muted' : 'Sound'})</span>
            </button>
          </div>
        </div>

        {/* Center Title & Play Card */}
          <div className="my-auto w-full max-w-lg mx-auto pointer-events-auto short-landscape:max-w-[min(68vw,900px)]">
            {/* Front-page teaser: upcoming 160 cc 4V Carbon bike (menu-only preview) */}
            <div className="mb-2.5 flex justify-center px-2 short-landscape:hidden">
              <div className="flex w-full items-center gap-2 rounded-xl border border-amber-300/55 bg-slate-950/85 px-2 py-1.5 shadow-[0_0_18px_rgba(251,191,36,0.25)] sm:px-3">
                <div className="w-24 shrink-0 sm:w-32">
                  <CarbonBikePreviewSVG />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <h1 className="font-arcade text-xs sm:text-base font-extrabold uppercase tracking-[0.1em] bg-gradient-to-r from-amber-200 via-white to-amber-300 bg-clip-text text-transparent drop-shadow-[0_0_8px_rgba(251,191,36,0.35)]">
                    160 cc 4V Carbon
                  </h1>
                  <span className="mt-0.5 inline-block rounded-full border border-amber-300/60 bg-amber-400/15 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-amber-200">
                    Coming Soon
                  </span>
                </div>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[300px] sm:max-w-[440px] short-landscape:hidden">
              <TitleLockupSVG />
            </div>

            <div
              ref={menuZoom.cardRef}
              style={{ zoom: menuZoom.zoom, touchAction: 'pan-x pan-y' }}
              className="w-full bg-slate-950/90 border-2 border-amber-400/60 rounded-2xl p-3 sm:p-4 shadow-2xl space-y-2 sm:space-y-2.5 short-landscape:space-y-1 short-landscape:p-2"
            >
            <CardZoomBar
              zoom={menuZoom.zoom}
              onZoomOut={menuZoom.zoomOut}
              onZoomIn={menuZoom.zoomIn}
              onReset={menuZoom.resetZoom}
            />
            {/* Top 5 leaderboard (shown at start) */}
            <TopScoresStrip scores={hud.topScores} />
            {/* Smash-Everything + Showroom */}
            <div className="flex items-center gap-2 bg-red-950/80 border border-amber-400/50 rounded-xl px-2.5 py-1.5 sm:py-2 text-[11px] sm:text-[13px] text-amber-100 short-landscape:py-0.5 short-landscape:text-[10px]">
              <Skull className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bengali font-semibold leading-snug">
                প্রতি রাইডের স্কোর ৫০,০০০ / ২,০০,০০০ / ৩,০০,০০০ হলে পরের বাইক আনলক হবে।
              </span>
            </div>

            {/* Game mode selection (functionality to be added later) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                  className="flex items-center justify-center gap-2 min-h-12 rounded-xl border-2 border-amber-400/60 bg-slate-900/90 px-3 py-2 text-amber-200 shadow-lg short-landscape:min-h-8 short-landscape:py-1"
              >
                <Users className="w-5 h-5" />
                <span className="text-left">
                  <span className="block font-bengali text-sm font-extrabold">সিঙ্গেল প্লেয়ার</span>
                  <span className="block font-bengali text-[10px] font-bold tracking-wider text-slate-300">
                    মামা ভাগিনার খেলা
                  </span>
                </span>
              </button>
              <button
                type="button"
                disabled
                aria-disabled="true"
                  className="flex cursor-not-allowed items-center justify-center gap-2 min-h-12 rounded-xl border-2 border-slate-600/70 bg-slate-900/70 px-3 py-2 text-slate-400 shadow-lg opacity-80 short-landscape:min-h-8 short-landscape:py-1"
              >
                <Users className="w-5 h-5" />
                <span className="text-left">
                  <span className="block font-bengali text-sm font-extrabold">মাল্টি প্লেয়ার</span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Multi Player</span>
                  <span className="mt-0.5 inline-block rounded-full border border-amber-300/50 bg-amber-400/10 px-1.5 py-px text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                    Coming Soon
                  </span>
                </span>
              </button>
            </div>

            {/* Bike Selection — directly under Single Player / Multi Player */}
            <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-3 py-2 space-y-2 short-landscape:px-2 short-landscape:py-1 short-landscape:space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-400 font-bengali">
                    বর্তমান বাইক ({activeBike.ccLabel}) ·{' '}
                    <span className="text-sky-300">{JERSEY_SPECS[hud.equippedJerseyId].nameEn}</span>
                  </div>
                  <div className="font-bengali text-sm font-extrabold text-white truncate">{activeBike.nameBn}</div>
                </div>
                <button
                  type="button"
                  onClick={onOpenShowroom}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer border bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-400/50"
                >
                  <Store className="w-4 h-4" />
                  <span className="font-bengali">নিলয় হিরো শোরুম</span>
                </button>
              </div>

              <div className="pt-1.5 border-t border-slate-800">
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="font-bengali font-bold text-amber-300 flex items-center gap-1">
                    <Shirt className="w-3 h-3" /> বাইক নির্বাচন করুন
                  </span>
                  <span className="text-slate-400 font-semibold">{hud.unlockedBikes.length}/4 আনলক</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 short-landscape:grid-cols-6 short-landscape:gap-1">
                  {BIKE_ORDER.map((bikeId) => {
                    const spec = BIKE_SPECS[bikeId];
                    const isOwned = hud.unlockedBikes.includes(bikeId);
                    const isNextUnlock = hud.nextUnlockBikeId === bikeId;
                    const canUnlock = isNextUnlock && hud.score >= spec.unlockScore;
                    const progressionLocked = !isOwned && !isNextUnlock;
                    const isEquipped = hud.equippedBikeId === bikeId;

                    return (
                      <button
                        key={bikeId}
                        type="button"
                        onClick={() => handleBikeAction(bikeId)}
                        disabled={progressionLocked}
                        title={`${spec.nameEn} + ${JERSEY_SPECS[spec.jerseyId].nameEn}`}
                        className={`flex flex-col items-center rounded-lg px-1 py-1 border text-center transition-all ${
                          progressionLocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer active:scale-[0.97]'
                        } ${
                          isEquipped
                            ? 'bg-emerald-950/85 border-emerald-400 shadow-sm'
                            : isOwned
                              ? 'bg-slate-950/85 border-sky-400/60 hover:border-sky-300'
                              : canUnlock
                                ? 'bg-amber-950/60 border-amber-400 hover:bg-amber-900/60'
                                : 'bg-slate-950/75 border-slate-700'
                        }`}
                      >
                        <JerseyPreviewSVG jerseyId={spec.jerseyId} className="w-9 h-8 short-landscape:w-7 short-landscape:h-5" />
                        <span className="w-full mt-0.5 rounded-md bg-slate-950/75 border border-slate-700 px-1 py-0.5">
                          <span className="block text-[10px] font-extrabold text-white leading-tight">
                            {spec.ccLabel}
                          </span>
                          <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-300 leading-tight truncate">
                            {spec.shortNameEn}
                          </span>
                        </span>
                        <span
                          className={`text-[9px] font-bold leading-tight ${
                            isEquipped ? 'text-emerald-300' : isOwned ? 'text-sky-300' : canUnlock ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          {isEquipped
                            ? '✓ চালু'
                            : isOwned
                              ? 'চালান'
                              : canUnlock
                                ? 'নিন'
                                : progressionLocked
                                  ? '🔒 আগে'
                                  : `${Math.round(spec.unlockScore / 1000)}K`}
                        </span>
                      </button>
                    );
                  })}
                  {/* Upcoming bike: teaser only, not part of the playable roster */}
                  <button
                    type="button"
                    disabled
                    title="160 cc 4V Carbon - Coming Soon"
                    className="flex cursor-not-allowed flex-col items-center rounded-lg border border-amber-300/40 bg-amber-950/30 px-1 py-1 text-center opacity-80"
                  >
                    <CarbonBikePreviewSVG className="w-10 h-8 short-landscape:w-8 short-landscape:h-5" />
                    <span className="w-full mt-0.5 rounded-md bg-slate-950/75 border border-amber-300/30 px-1 py-0.5">
                      <span className="block text-[10px] font-extrabold text-amber-200 leading-tight">160cc</span>
                      <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-300 leading-tight truncate">
                        4V Carbon
                      </span>
                    </span>
                    <span className="text-[9px] font-bold leading-tight text-amber-300">Coming Soon</span>
                  </button>
                </div>
                {menuBikeFeedback && (
                  <p className="font-bengali text-[10px] font-bold text-amber-300 text-center mt-1">
                    {menuBikeFeedback}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-row flex-wrap items-stretch gap-2">
              <button
                type="button"
                onClick={() => setModePickerOpen(true)}
                className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:to-amber-400 active:scale-[0.98] text-white font-bold text-xs sm:text-sm tracking-wider py-2 sm:py-2.5 px-3 rounded-xl border-2 border-amber-200 shadow-lg transition-transform cursor-pointer short-landscape:py-1"
              >
                <Play className="w-4 h-4 fill-current" />
                <span className="font-bengali text-xs sm:text-sm font-extrabold">চালান</span>
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-100">
                  (PLAY · Trailer)
                </span>
              </button>
              <button
                type="button"
                onClick={onStart}
                className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-600 to-sky-500 hover:from-emerald-500 hover:to-sky-400 active:scale-[0.98] text-white font-bold text-xs sm:text-sm tracking-wider py-2 sm:py-2.5 px-3 rounded-xl border-2 border-emerald-200 shadow-lg transition-transform cursor-pointer short-landscape:py-1"
              >
                <Play className="w-4 h-4 fill-current" />
                <span className="font-bengali text-xs sm:text-sm font-extrabold">সরাসরি খেলুন</span>
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-50">
                  (JUST PLAY · Enter)
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-amber-200 font-bold text-sm sm:text-base tracking-wider py-2.5 sm:py-3 px-4 sm:px-5 rounded-xl border-2 border-amber-400/60 shadow-lg transition-transform cursor-pointer short-landscape:w-auto short-landscape:flex-1 short-landscape:py-1.5 short-landscape:px-2"
              >
                <Settings className="w-5 h-5" />
                <span className="font-bengali text-lg sm:text-xl font-extrabold short-landscape:text-sm">সেটিংস</span>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-100/80 short-landscape:text-[9px]">
                  (Settings)
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-amber-200 font-bold text-sm sm:text-base tracking-wider py-2.5 sm:py-3 px-4 sm:px-5 rounded-xl border-2 border-amber-400/60 shadow-lg transition-transform cursor-pointer short-landscape:w-auto short-landscape:flex-1 short-landscape:py-1.5 short-landscape:px-2"
              >
                <BookOpen className="w-5 h-5" />
                <span className="font-bengali text-lg sm:text-xl font-extrabold short-landscape:text-sm">নিয়ম</span>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-100/80 short-landscape:text-[9px]">
                  (Rules)
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Settings Modal */}
        {settingsOpen && (
          <div className="fixed inset-0 z-40 flex items-start sm:items-center justify-center bg-slate-950/80 p-3 sm:p-6 pointer-events-auto overflow-y-auto short-landscape:p-2">
            <div className="w-full max-w-lg bg-slate-950/95 border-2 border-amber-400/70 rounded-2xl shadow-2xl short-landscape:max-w-5xl">
              {/* Header */}
              <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-slate-950 via-red-950/90 to-slate-950 border-b-2 border-amber-400/70 rounded-t-2xl px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-red-600 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow">
                    <Settings className="w-5 h-5 text-amber-200" />
                  </div>
                  <div>
                    <h2 className="font-bengali text-base sm:text-lg font-extrabold text-amber-300 leading-tight">
                      সেটিংস • SETTINGS
                    </h2>
                    <p className="text-[11px] text-slate-300">আবহাওয়া, শব্দ ও কন্ট্রোল কাস্টমাইজ করুন</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="shrink-0 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-500 hover:border-amber-300 text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-amber-300" />
                  <span className="font-bengali">ফিরুন</span>
                </button>
              </div>

              <div className="p-3 sm:p-4 space-y-2.5 short-landscape:grid short-landscape:grid-cols-2 short-landscape:gap-2 short-landscape:space-y-0 short-landscape:p-2">
                {/* Weather / Time of day */}
                <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-2.5 py-2">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-bengali font-bold text-amber-300">আবহাওয়া ও সময় (Weather & Sky)</span>
                    <span className="text-[10px] font-semibold text-sky-300">
                      {ENVIRONMENT_PRESETS.find((e) => e.id === hud.environmentPreset)?.labelEn}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ENVIRONMENT_PRESETS.map((env) => {
                      const active = hud.environmentPreset === env.id;
                      return (
                        <button
                          key={env.id}
                          type="button"
                          onClick={() => onSelectEnvironment(env.id)}
                          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg border text-xs font-bengali font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-400/20 border-amber-300 text-amber-200 shadow-sm'
                              : 'bg-slate-950/75 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <EnvPresetIcon id={env.id} className="w-4 h-4 shrink-0" />
                          <span>{env.labelBn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Audio */}
                <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-2.5 py-2 space-y-1.5">
                  <div className="text-[11px] font-bengali font-bold text-amber-300">শব্দ (Audio)</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSfxMute}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold cursor-pointer bg-slate-950/75 border-slate-700 text-slate-200 hover:border-amber-400"
                    >
                      {sfxMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                      <span className="font-bengali">এফেক্ট {sfxMuted ? 'বন্ধ' : 'চালু'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleMusicMute}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold cursor-pointer bg-slate-950/75 border-slate-700 text-slate-200 hover:border-amber-400"
                    >
                      {musicMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Music className="w-4 h-4 text-emerald-400" />}
                      <span className="font-bengali">গান {musicMuted ? 'বন্ধ' : 'চালু'}</span>
                    </button>
                  </div>
                </div>

                {/* Bike paint colour — black, red & ash */}
                <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-2.5 py-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bengali font-bold text-amber-300">বাইকের রঙ (Bike Color)</span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {BIKE_COLORS.find((c) => c.id === hud.bikeColor)?.labelEn ?? 'Black'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BIKE_COLORS.map((paint) => {
                      const active = hud.bikeColor === paint.id;
                      return (
                        <button
                          key={paint.id}
                          type="button"
                          onClick={() => onSetBikeColor(paint.id)}
                          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                              : 'bg-slate-950/75 border-slate-700 text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: paint.swatch }}
                          />
                          <span className="font-bengali">{paint.labelBn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Motion / Fullscreen */}
                <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-2.5 py-2 space-y-1.5">
                  <div className="text-[11px] font-bengali font-bold text-amber-300">কন্ট্রোল (Controls)</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleMotion}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold cursor-pointer bg-slate-950/75 border-slate-700 text-slate-200 hover:border-amber-400"
                    >
                      <Smartphone className={`w-4 h-4 ${motionActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span className="font-bengali">মোশন {motionActive ? 'চালু' : 'বন্ধ'}</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 active:scale-[0.98] text-white font-bold text-base py-3 rounded-xl border-2 border-emerald-200 shadow-lg cursor-pointer short-landscape:col-span-2 short-landscape:py-1.5"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-bengali text-lg font-extrabold">সংরক্ষণ করুন</span>
                  <span className="text-xs uppercase tracking-wider text-emerald-100">(DONE)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    );
  }

  // === SCREEN FLASH OVERLAY CLASS ===
  const flashClass =
    hud.screenFlashTone === 'red'
      ? 'bg-red-600/24 border-4 border-red-500/55'
      : hud.screenFlashTone === 'amber'
        ? 'bg-amber-400/18 border-4 border-amber-300/50'
        : hud.screenFlashTone === 'green'
          ? 'bg-emerald-500/18 border-4 border-emerald-300/50'
          : '';

  // === PLAYING / CRASHED / GAME OVER HUD ===
  const missionPct = Math.min(100, Math.round((hud.mission.progress / Math.max(1, hud.mission.target)) * 100));
  const pointsToBest = Math.max(0, hud.bestScore - hud.score);
  const speedMeterProgress = Math.max(0, Math.min(1, hud.speedNorm));
  const speedMeterColor = hud.feverActive ? '#fbbf24' : speedMeterProgress > 0.8 ? '#fb7185' : '#38bdf8';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none p-2 sm:p-3.5 short-landscape:p-1.5">
      {/* Subtle high-speed / Raja Fever perimeter glow */}
      {hud.gameState === GameState.PLAYING && (hud.speedKmh > 105 || hud.feverActive) && (
        <div
          className={`fixed inset-0 pointer-events-none transition-opacity duration-150 ${
            hud.feverActive
              ? 'border-[3px] sm:border-[5px] border-amber-400/45 shadow-[inset_0_0_32px_rgba(251,191,36,0.22)]'
              : 'border-[2px] sm:border-[4px] border-sky-400/35 shadow-[inset_0_0_24px_rgba(56,189,248,0.18)]'
          }`}
        />
      )}

      {/* Non-blocking impact / refuel screen flash */}
      {hud.screenFlashTone !== 'none' && (
        <div className={`fixed inset-0 pointer-events-none transition-opacity duration-100 ${flashClass}`} />
      )}

      {/* Transparent Bottom-Left Circuit Track Map */}
      <TrackMinimap
        visible={hud.gameState === GameState.PLAYING || hud.gameState === GameState.CRASHED}
        playerX={hud.playerX}
        playerZ={hud.playerZ}
        playerYaw={hud.playerYaw}
        speedNorm={hud.speedNorm}
        subscribeMapPose={subscribeMapPose}
      />

      {/* Upper-Middle: Transparent dynamic speed meter */}
      {hud.gameState === GameState.PLAYING && (
        <div
          className="pointer-events-none fixed inset-x-0 top-[max(0.35rem,env(safe-area-inset-top,0px))] z-10 flex justify-center"
          role="meter"
          aria-label="Speed"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(speedMeterProgress * 100)}
          aria-valuetext={`${hud.speedKmh} km/h`}
        >
          <div className="relative h-[76px] w-[140px] select-none sm:scale-110 short-landscape:h-[54px] short-landscape:w-[100px] short-landscape:scale-100">
            <svg viewBox="0 0 140 80" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <path
                d="M 18 70 A 52 52 0 0 1 122 70"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 18 70 A 52 52 0 0 1 122 70"
                fill="none"
                stroke={speedMeterColor}
                strokeWidth="3"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={`${speedMeterProgress * 100} 100`}
                className="transition-[stroke-dasharray,stroke] duration-200"
                style={{ filter: `drop-shadow(0 0 4px ${speedMeterColor})` }}
              />
              {Array.from({ length: 11 }, (_, index) => {
                const angle = Math.PI - (index / 10) * Math.PI;
                const innerRadius = 45;
                const outerRadius = 51;
                const x1 = 70 + Math.cos(angle) * innerRadius;
                const y1 = 70 - Math.sin(angle) * innerRadius;
                const x2 = 70 + Math.cos(angle) * outerRadius;
                const y2 = 70 - Math.sin(angle) * outerRadius;

                return (
                  <line
                    key={index}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={index / 10 <= speedMeterProgress ? speedMeterColor : 'rgba(255,255,255,0.48)'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="transition-colors duration-200"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-x-0 top-[34px] flex flex-col items-center leading-none short-landscape:top-[24px]">
              <span className="font-arcade text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] short-landscape:text-2xl">
                {hud.speedKmh}
              </span>
              <span className="mt-0.5 font-arcade text-[8px] font-semibold tracking-[0.18em] text-white/55">
                KM/H
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Perimeter Row */}
      {hud.gameState === GameState.PLAYING && affordableUpgradeBike && hud.affordableNextBikeId && (
        <div className="pointer-events-auto fixed inset-x-0 top-[calc(max(0.35rem,env(safe-area-inset-top,0px))+74px)] z-30 flex justify-center px-2 short-landscape:top-[calc(max(0.35rem,env(safe-area-inset-top,0px))+54px)]">
          <div className="flex items-center gap-2 bg-slate-950/92 border-2 border-amber-400 rounded-xl px-2.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] max-w-md">
            <div className="w-9 h-8 rounded-lg bg-slate-900 border border-slate-700 p-0.5 shrink-0 flex items-center justify-center">
              <JerseyPreviewSVG jerseyId={affordableUpgradeBike.jerseyId} className="w-full h-full" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-bengali font-extrabold text-amber-300">
                নতুন বাইক আনলক! ({affordableUpgradeBike.unlockScore.toLocaleString()} স্কোর)
              </div>
              <div className="font-bengali text-[11px] font-bold text-white truncate">
                {affordableUpgradeBike.nameBn} + ম্যাচিং টি-শার্ট
              </div>
            </div>
            <button
              type="button"
              onClick={() => onAutoUpgradeBike(hud.affordableNextBikeId!)}
              className="shrink-0 bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 active:scale-[0.97] text-slate-950 font-bengali font-extrabold text-[11px] sm:text-xs px-2.5 py-1.5 rounded-lg border border-white/70 cursor-pointer shadow"
            >
              আপডেট (U)
            </button>
            <button
              type="button"
              onClick={() => onDismissUpgradePrompt(hud.affordableNextBikeId!)}
              aria-label="Close bike update prompt"
              className="shrink-0 text-slate-400 hover:text-white text-xs font-bold px-1 py-0.5 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-3 pt-[env(safe-area-inset-top,0px)] short-landscape:pl-[env(safe-area-inset-left,0px)] short-landscape:pr-[env(safe-area-inset-right,0px)]">
        {/* Top-Left: Compact Score, Active Bike/Zone, Combo & Mission */}
        <div className="flex flex-col gap-1 max-w-[42%] sm:max-w-[244px]">
          <div className="bg-slate-950/82 border border-amber-400/50 rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-md">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bengali text-[10px] sm:text-xs font-bold text-amber-300 shrink-0">স্কোর</span>
              <span className="text-sm sm:text-xl font-bold tabular-nums leading-none text-white truncate">
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 mt-0.5 text-[9px] sm:text-[10px] text-slate-300 tabular-nums">
              <span className="truncate">
                <span className="font-bengali text-slate-400">সেরা</span> {hud.bestScore.toLocaleString()}
              </span>
              <span className="text-emerald-300 font-semibold shrink-0">
                <span className="font-bengali">ল্যাপ</span> {hud.lapCount}
              </span>
            </div>

          </div>

          {/* Compact Zone + Combo + Drift + Rule-Break + Mob Chips */}
          <div className="flex flex-wrap items-center gap-1">
            <div className="bg-slate-950/82 border border-slate-700/90 rounded px-1.5 py-0.5 flex items-center gap-1 text-[9px] sm:text-[10px] text-sky-200 max-w-[140px] sm:max-w-[220px]">
              <Compass className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-sky-400 shrink-0" />
              <span className="font-bengali font-semibold truncate">{hud.zoneLabelBn}</span>
            </div>

            {hud.routeHintBn && (
              <div className="hidden min-[380px]:flex bg-slate-950/82 border border-amber-400/50 rounded px-1.5 py-0.5 items-center gap-1 text-[9px] sm:text-[10px] text-amber-200 max-w-[165px] sm:max-w-[260px]">
                <Navigation className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 shrink-0" />
                <span className="font-bengali font-semibold truncate">{hud.routeHintBn}</span>
              </div>
            )}

            {hud.driftScore > 0 && (
              <div className="bg-sky-500 text-slate-950 border border-white/80 rounded px-1.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold leading-tight shadow tabular-nums">
                DRIFT +{hud.driftScore}
              </div>
            )}

            {hud.combo > 1 && (
              <div
                className={`${
                  hud.feverActive ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-amber-400'
                } text-slate-950 rounded px-1.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold leading-tight shadow`}
              >
                <div className="flex items-center gap-0.5 tabular-nums">
                  <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current" />
                  <span>{hud.feverActive ? 'FEVER ' : ''}x{hud.combo}</span>
                </div>
                <div className="w-full h-[2px] bg-amber-950/30 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className="h-full bg-slate-950 transition-all duration-75"
                    style={{ width: `${Math.round(hud.comboTimerNorm * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {hud.ruleBreakCount > 0 && (
              <div className="bg-rose-950/88 border border-rose-400/60 rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] text-rose-200 tabular-nums">
                <span className="font-bengali">ভঙ্গ</span> <strong className="text-amber-300">{hud.ruleBreakCount}</strong>
              </div>
            )}

            {hud.angryMobCount > 0 && (
              <div className="bg-orange-700/90 border border-amber-300 text-white rounded px-1.5 py-0.5 flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold tabular-nums">
                <Users className="w-2.5 h-2.5 text-amber-200 shrink-0" />
                <span>{hud.angryMobCount}</span>
              </div>
            )}

            {hud.gameState === GameState.PLAYING && hud.wantedLevel > 0 && (
              <div className="bg-slate-950/90 border border-blue-400/75 text-white rounded px-1.5 py-0.5 flex flex-col gap-0.5 text-[9px] sm:text-[10px] font-bold shadow">
                <div className="flex items-center gap-1 tabular-nums">
                  <Shield className="w-2.5 h-2.5 text-sky-300 shrink-0" />
                  <span className="font-bengali text-sky-200">পুলিশ</span>
                  <span className="text-amber-300 tracking-tighter">
                    {'★'.repeat(hud.wantedLevel)}
                    <span className="text-slate-600">{'★'.repeat(3 - hud.wantedLevel)}</span>
                  </span>
                  <span className={hud.policeRemainingSec <= 60 ? 'text-red-400' : 'text-emerald-300'}>
                    {`${String(Math.floor(hud.policeRemainingSec / 60)).padStart(2, '0')}:${String(
                      hud.policeRemainingSec % 60
                    ).padStart(2, '0')}`}
                  </span>
                  {hud.policeNearestMeters < 999 && (
                    <span className="text-rose-300">{hud.policeNearestMeters}m</span>
                  )}
                </div>
                <div className="w-full h-[2px] bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-rose-400 transition-all duration-100"
                    style={{ width: `${Math.round(hud.policeCooldownNorm * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Ultra-slim Micro-Mission */}
          <div className="bg-slate-950/82 border border-emerald-500/45 rounded px-1.5 py-0.5 sm:px-2 sm:py-1 max-w-[170px] sm:max-w-[225px]">
            <div className="flex items-center justify-between gap-1.5 text-[9px] sm:text-[10px] leading-tight">
              <span className="font-bengali font-semibold text-emerald-300 truncate">{hud.mission.titleBn}</span>
              <span className="tabular-nums font-bold text-amber-300 shrink-0">
                {hud.mission.progress}/{hud.mission.target}
              </span>
            </div>
            <div className="w-full h-[3px] bg-slate-800 rounded-full overflow-hidden mt-0.5">
              <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${missionPct}%` }} />
            </div>
          </div>

          {hud.activeViolation && (
            <div className="bg-red-700/92 border border-red-200/80 text-white rounded px-1.5 py-0.5 flex items-center gap-1 text-[9px] sm:text-[10px] font-bold max-w-[170px] sm:max-w-xs">
              <AlertTriangle className="w-2.5 h-2.5 text-amber-300 shrink-0" />
              <span className="font-bengali truncate">{hud.activeViolation}</span>
            </div>
          )}
        </div>

        {/* Desktop Top-Center Dock: keeps center canvas clean below upper-middle speed number */}
        <div className="hidden sm:flex flex-col items-center gap-1 max-w-sm text-center pt-12 short-landscape:pt-6">
          {hud.latestPopup && (
            <div
              className={`rounded-lg px-3 py-1 shadow-md border ${
                hud.latestPopup.tone === 'danger'
                  ? 'bg-red-700/92 border-red-300 text-white'
                  : hud.latestPopup.tone === 'refuel'
                    ? 'bg-emerald-700/92 border-emerald-300 text-white'
                    : hud.latestPopup.tone === 'warning'
                      ? 'bg-amber-600/92 border-amber-200 text-white'
                      : 'bg-slate-950/88 border-amber-400 text-amber-300'
              }`}
            >
              <p className="font-bengali text-xs font-bold leading-tight">
                {hud.latestPopup.title}
                {hud.latestPopup.subtitle && (
                  <span className="text-[11px] font-semibold text-white/95"> · {hud.latestPopup.subtitle}</span>
                )}
              </p>
            </div>
          )}
          {hud.funnyMessage && (
            <div className="bg-amber-400/95 text-slate-950 border border-slate-950 rounded-lg px-3 py-0.5 shadow-md">
              <p className="font-bengali text-xs font-extrabold leading-tight">{hud.funnyMessage}</p>
            </div>
          )}
        </div>

        {/* Top-Right: Nearest Showroom Distance, Light & Utility Controls */}
        <div className="flex flex-col items-end gap-1 max-w-[42%] sm:max-w-[196px]">
          <div className="bg-slate-950/82 border border-slate-600/80 rounded-lg px-2 py-1 shadow-md">
            <div className="flex items-center justify-end gap-1.5 text-[9px] sm:text-[10px] text-slate-300 tabular-nums whitespace-nowrap">
              <span className="font-semibold text-sky-300">
                <span className="font-bengali text-slate-300 font-normal">শোরুম</span> {hud.nearestShowroomMeters}m
              </span>
            </div>
          </div>

          {user && (
            <div className="flex max-w-full items-center gap-1 rounded-lg border border-amber-400/40 bg-slate-950/85 px-1.5 py-1 shadow-md pointer-events-auto">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-4 w-4 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[8px] font-extrabold text-slate-950">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="max-w-[80px] truncate text-[9px] font-bold text-amber-100 sm:max-w-[110px] sm:text-[10px]">
                {user.name}
              </span>

            </div>
          )}

          {/* Signal + Mute + Touch Pad toggle on one compact line */}
          <div className="flex flex-wrap items-center justify-end gap-1 pointer-events-auto max-w-full">
            {hud.upcomingLight && (
              <div className="bg-slate-950/82 border border-slate-600/80 rounded px-1.5 py-1 flex items-center gap-1 text-[9px] sm:text-[10px]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    hud.upcomingLight === 'RED'
                      ? 'bg-red-500'
                      : hud.upcomingLight === 'YELLOW'
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                />
                <span className="tabular-nums font-bold text-white">{hud.upcomingLightMeters}m</span>
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleEnvironment();
              }}
              title={`Sky: ${ENVIRONMENT_PRESETS.find((e) => e.id === hud.environmentPreset)?.labelEn ?? 'Sunset'} (Tap to change)`}
              className="bg-slate-950/82 border border-slate-600/80 hover:border-amber-400 px-1.5 py-1 sm:p-1.5 rounded-md text-slate-200 cursor-pointer flex items-center gap-1"
            >
              <EnvPresetIcon id={hud.environmentPreset} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline font-bengali text-[10px] font-bold text-amber-200">
                {ENVIRONMENT_PRESETS.find((e) => e.id === hud.environmentPreset)?.labelBn}
              </span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMotion();
              }}
              title={
                motionStatus === 'active'
                  ? 'Tilt Steering: On'
                  : motionStatus === 'waiting'
                    ? 'Tilt: searching sensor…'
                    : motionStatus === 'insecure'
                      ? 'Tilt needs HTTPS'
                      : motionStatus === 'denied'
                        ? 'Tilt permission denied'
                        : motionStatus === 'unsupported'
                          ? 'Tilt not supported'
                          : 'Tilt Steering (tilt device)'
              }
              aria-pressed={motionActive}
              className={`flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border cursor-pointer transition-all duration-500 ease-out ${
                motionStatus === 'active'
                  ? 'bg-sky-500/25 border-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.55)]'
                  : motionStatus === 'waiting'
                    ? 'bg-amber-500/25 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.55)] animate-pulse'
                    : motionStatus === 'denied' || motionStatus === 'unsupported' || motionStatus === 'insecure'
                      ? 'bg-red-500/15 border-red-400/80'
                      : 'bg-slate-900/90 border-amber-400/70 hover:border-amber-300 hover:bg-slate-800/90'
              }`}
            >
              {motionStatus === 'waiting' ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 animate-spin" />
              ) : (
                <Smartphone
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                    motionStatus === 'active'
                      ? 'text-sky-300'
                      : motionStatus === 'denied' || motionStatus === 'unsupported' || motionStatus === 'insecure'
                        ? 'text-red-400'
                        : 'text-amber-300'
                  }`}
                />
              )}
              <span
                className={`font-bengali text-[10px] sm:text-xs font-extrabold leading-none ${
                  motionStatus === 'active'
                    ? 'text-sky-200'
                    : motionStatus === 'waiting'
                      ? 'text-amber-200 animate-pulse'
                      : motionStatus === 'denied' || motionStatus === 'unsupported' || motionStatus === 'insecure'
                        ? 'text-red-300'
                        : 'text-amber-200'
                }`}
              >
                {motionStatus === 'active'
                  ? 'টিল্ট চালু'
                  : motionStatus === 'waiting'
                    ? 'খুঁজছে…'
                    : motionStatus === 'denied' || motionStatus === 'unsupported' || motionStatus === 'insecure'
                      ? 'টিল্ট বন্ধ'
                      : 'টিল্ট'}
              </span>
            </button>
            {motionStatus === 'active' && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRecalibrateMotion();
                  }}
                  title="Recenter tilt (hold phone straight, then tap)"
                  className="flex items-center gap-1 px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="font-bengali text-[10px] font-bold leading-none">রিসেন্টার</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCycleMotionSensitivity();
                  }}
                  title={`Sensitivity: ${motionSensitivity} (tap to change)`}
                  className="flex items-center gap-1 px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg border border-sky-400/60 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span className="font-bengali text-[10px] font-bold leading-none">
                    {motionSensitivity === 'low' ? 'ধীর' : motionSensitivity === 'high' ? 'দ্রুত' : 'মাঝারি'}
                  </span>
                </button>
                {/* Visual tilt + throttle indicator */}
                <div className="flex flex-col gap-1 px-1.5 py-1 rounded-lg bg-slate-950/80 border border-slate-600/50">
                  {/* Steering bar: center = straight, left/right = steer direction */}
                  <div className="relative w-14 sm:w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500 z-10" />
                    <div
                      className="absolute top-0 bottom-0 w-2 rounded-full bg-sky-400 transition-none"
                      style={{
                        left: `calc(50% + ${hud.motionSteer * 24}px - 4px)`,
                      }}
                    />
                  </div>
                  {/* Throttle bar: left = brake, center = cruise, right = accelerate */}
                  <div className="relative w-14 sm:w-16 h-1 bg-slate-700 rounded-full overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500 z-10" />
                    <div
                      className={`absolute top-0 bottom-0 w-2 rounded-full ${hud.motionThrottle < -0.1 ? 'bg-red-400' : 'bg-emerald-400'}`}
                      style={{
                        left: `calc(50% + ${hud.motionThrottle * 24}px - 4px)`,
                      }}
                    />
                  </div>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSfxMute();
              }}
              title={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
              className="bg-slate-950/82 border border-slate-600/80 hover:border-amber-400 p-1 sm:p-1.5 rounded-md text-slate-200 cursor-pointer"
            >
              {sfxMuted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMusicMute();
              }}
              title={musicMuted ? 'Unmute Music' : 'Mute Music'}
              className="bg-slate-950/82 border border-slate-600/80 hover:border-amber-400 p-1 sm:p-1.5 rounded-md text-slate-200 cursor-pointer"
            >
              <span className="relative flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4">
                <Music className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${musicMuted ? 'text-red-400' : 'text-sky-400'}`} />
              </span>
            </button>
            {hud.gameState === GameState.PLAYING && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                title="Pause (Esc)"
                className="bg-slate-950/82 border border-slate-600/80 hover:border-amber-400 p-1 sm:p-1.5 rounded-md text-slate-200 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Upper-Sky Slim Notification Strip: stays clear of the bike in center viewport */}
      <div className="relative z-10 mt-1 sm:mt-2 flex flex-col items-center gap-1 text-center mx-auto max-w-[90vw] sm:max-w-sm">
        {/* Mobile-only compact single notification toast (priority: latestPopup > funnyMessage) */}
        <div className="flex sm:hidden flex-col items-center w-full">
          {hud.latestPopup ? (
            <div
              className={`rounded-md px-2.5 py-0.5 shadow border max-w-full ${
                hud.latestPopup.tone === 'danger'
                  ? 'bg-red-700/92 border-red-300 text-white'
                  : hud.latestPopup.tone === 'refuel'
                    ? 'bg-emerald-700/92 border-emerald-300 text-white'
                    : hud.latestPopup.tone === 'warning'
                      ? 'bg-amber-600/92 border-amber-200 text-white'
                      : 'bg-slate-950/88 border-amber-400 text-amber-300'
              }`}
            >
              <p className="font-bengali text-[11px] font-bold leading-tight truncate">
                {hud.latestPopup.title}
                {hud.latestPopup.subtitle && (
                  <span className="font-semibold text-white/95"> · {hud.latestPopup.subtitle}</span>
                )}
              </p>
            </div>
          ) : hud.funnyMessage ? (
            <div className="bg-amber-400/95 text-slate-950 border border-slate-950 rounded-md px-2.5 py-0.5 shadow max-w-full">
              <p className="font-bengali text-[11px] font-extrabold leading-tight truncate">{hud.funnyMessage}</p>
            </div>
          ) : null}
        </div>

        {/* Compact Showroom Zone Approach Pill */}
        {hud.isInShowroomZone && hud.gameState === GameState.PLAYING && (
          <div className="bg-slate-950/90 border border-amber-400 text-white rounded-lg px-2.5 py-1 shadow">
            <p className="font-bengali text-[10px] sm:text-xs font-bold text-amber-300 flex items-center justify-center gap-1">
              <Store className="w-3 h-3 text-emerald-300 shrink-0" />
              শোরুম টিম স্যালুট দিচ্ছে · ঢুকতে গতি কমান (≤২৫ km/h)
            </p>
          </div>
        )}

        {/* Compact Neela Market Bikers Rest Room Pill */}
        {hud.isInRestRoomZone && hud.gameState === GameState.PLAYING && (
          <div className="bg-teal-950/92 border border-teal-300 text-white rounded-lg px-2.5 py-1 shadow">
            <p className="font-bengali text-[10px] sm:text-xs font-bold text-teal-200 flex items-center justify-center gap-1">
              <Coffee className="w-3 h-3 text-amber-300 shrink-0" />
              বাইকারস রেস্ট রুম (নীলা মার্কেট) · চা-নাস্তা ও ফ্রি নাইট্রো নিতে গতি কমান (≤২৬ km/h)
            </p>
          </div>
        )}

        {/* Compact CRASHED sequence alert (keeps 3D rider chase visible) */}
        {hud.gameState === GameState.CRASHED && (
          <div className="bg-red-950/92 border border-amber-400 rounded-xl px-3 py-1.5 shadow-lg max-w-[86vw] sm:max-w-sm">
            <p className="font-bengali text-xs sm:text-sm font-extrabold text-amber-300 leading-tight">
              থামো! পাবলিক আসছে... (WATCH OUT!)
            </p>
            <p className="font-bengali text-[10px] sm:text-xs text-white mt-0.5 leading-snug">{hud.gameOverReasonBn}</p>
          </div>
        )}
      </div>

      {/* === GAME OVER MODAL === */}
      {hud.gameState === GameState.GAME_OVER && (
        <div className="fixed inset-0 z-40 bg-slate-950/75 pointer-events-auto overflow-auto overscroll-contain">
          <div className="min-h-full flex p-3 sm:p-4 short-landscape:p-2">
            <div
              ref={gameOverZoom.cardRef}
              style={{ zoom: gameOverZoom.zoom, touchAction: 'pan-x pan-y' }}
              className="w-full max-w-lg bg-slate-950 border-2 border-amber-400 rounded-2xl p-3 sm:p-4 shadow-2xl space-y-2 text-center m-auto short-landscape:max-w-5xl short-landscape:space-y-1 short-landscape:p-2"
            >
              <CardZoomBar
                zoom={gameOverZoom.zoom}
                onZoomOut={gameOverZoom.zoomOut}
                onZoomIn={gameOverZoom.zoomIn}
                onReset={gameOverZoom.resetZoom}
              />
              <div>
              {hud.isNewBest ? (
                <div className="inline-block bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md mb-1.5">
                  নতুন রেকর্ড! • NEW HIGH SCORE!
                </div>
              ) : pointsToBest > 0 ? (
                <div className="inline-block bg-sky-950 border border-sky-400/60 text-sky-200 text-[11px] font-bold px-2.5 py-0.5 rounded-md mb-1.5 font-bengali">
                  সেরা রেকর্ড ভাঙতে আর মাত্র {pointsToBest.toLocaleString()} পয়েন্ট বাকি!
                </div>
              ) : null}
<h2 className="font-bengali text-xl sm:text-2xl font-extrabold text-red-400 tracking-wide">
                 খেলা শেষ! <span className="text-sm font-sans text-red-300">(RIDE OVER)</span>
               </h2>
              <div className="inline-flex items-center gap-1.5 bg-slate-900 border border-amber-400/40 rounded-lg px-3 py-1 mt-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-bengali text-xs font-bold text-amber-300">
                  উপাধি: {hud.rankTitleBn}
                </span>
              </div>
              <p className="font-bengali text-sm font-bold text-amber-200 mt-1.5">
                {hud.gameOverReasonBn}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{hud.gameOverReasonEn}</p>
            </div>

            {/* Funny Street Reactions / Laughing Comments */}
            {hud.gameOverRoastsBn.length > 0 && (
              <div className="bg-amber-950/60 border border-amber-400/60 rounded-xl p-2 text-left space-y-1">
                <div className="font-bengali text-[11px] font-extrabold text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-amber-300 shrink-0" /> পাবলিক ও মামাদের হাস্যরস কমেন্ট:
                </div>
                {hud.gameOverRoastsBn.map((line, i) => (
                  <p
                    key={i}
                    className={`font-bengali leading-snug ${
                      i === 0
                        ? 'text-xs font-extrabold text-white bg-red-950/75 border border-red-400/40 rounded-lg px-2 py-1'
                        : 'text-[11px] font-semibold text-amber-100 pl-1'
                    }`}
                  >
                    {i > 0 ? '• ' : ''}
                    {line}
                  </p>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-left short-landscape:grid-cols-4">
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 col-span-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-[9px] uppercase text-slate-400 font-bold">
                    <span className="font-bengali text-[11px] text-slate-300 mr-1">মোট স্কোর</span> (Score)
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold tabular-nums text-white">
                    {hud.score.toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5 text-[10px] text-slate-300 tabular-nums">
                  <span>
                    <span className="font-bengali text-amber-300 mr-1">সেরা</span> {hud.bestScore.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
                <span className="text-xs text-slate-300">
                  <span className="font-bengali">দূরত্ব / নিয়ম ভঙ্গ</span>
                </span>
                <span className="text-sm font-bold tabular-nums text-white">
                  {hud.distanceMeters}m · <span className="text-rose-300">{hud.ruleBreakCount}x</span>
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between">
                <span className="text-xs text-slate-300">
                  <span className="font-bengali">চুরমার / পিকআপ</span>
                </span>
                <span className="text-sm font-bold tabular-nums text-emerald-300">
                  {hud.wrecksCount} · <span className="text-amber-300">{hud.collectiblesCount}</span>
                </span>
              </div>
            </div>

            <TopScoresStrip scores={hud.topScores} />

<p className="font-bengali text-[11px] font-semibold text-amber-200/90">
               নতুন খেলায় স্কোর ও বাইক নতুন করে শুরু হবে।
             </p>

            <button
              type="button"
              onClick={onStart}
className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 active:scale-[0.98] text-white font-bold text-sm py-2.5 rounded-xl border-2 border-emerald-200 shadow-lg cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span className="font-bengali text-lg font-extrabold">আবার খেলুন</span>
              <span className="text-xs uppercase tracking-wider">(RIDE AGAIN · R)</span>
            </button>

            <button
              type="button"
              onClick={() => onExitToMenu?.()}
className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-amber-200 font-bold text-sm py-2 rounded-xl border-2 border-amber-400/60 shadow-lg cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-bengali text-lg font-extrabold">মেনুতে ফিরুন</span>
              <span className="text-xs uppercase tracking-wider text-amber-100/80">(EXIT · Menu)</span>
            </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

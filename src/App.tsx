/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { clearStoredUser, loadStoredUser, logUserToDevTerminal, type GoogleUser } from './auth/googleAuth';
import { GameHUD } from './components/GameHUD';
import { GoogleLogin } from './components/GoogleLogin';
import { LoadingPopup } from './components/LoadingPopup';
import { TouchControls } from './components/TouchControls';
import type { HeroRastarEngine } from './game/engine';
import {
  BIKE_ORDER,
  GameState,
  UNLOCK_ALL_BIKES,
  type BikeColor,
  type BikeTierId,
  type EnvironmentPresetId,
  type HudSnapshot,
  type InputState,
  type PlayMode,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: GameState.MENU,
  score: 0,
  bestScore: 0,
  isNewBest: false,
  topScores: [],
  equippedBikeId: 'glamour_125',
  unlockedBikes: UNLOCK_ALL_BIKES ? [...BIKE_ORDER] : ['glamour_125'],
  equippedJerseyId: 'xtreme_125r',
  speedKmh: 0,
  speedNorm: 0,
  fuelPercent: 100,
  fuelAmount: 100,
  fuelCapacity: 100,
  isRefueling: false,
  isInFuelZone: false,
  nearestPumpMeters: 304,
  isInShowroomZone: false,
  nearestShowroomMeters: 0,
  isInRestRoomZone: false,
  nextUnlockBikeId: UNLOCK_ALL_BIKES ? null : 'thriller_160r',
  affordableNextBikeId: null,
  combo: 1,
  comboTimerNorm: 0,
  feverActive: false,
  distanceMeters: 0,
  wrecksCount: 0,
  pedKnockCount: 0,
  nearMissCount: 0,
  ruleBreakCount: 0,
  collectiblesCount: 0,
  angryMobCount: 0,
  wantedLevel: 0,
  policeCount: 0,
  policeNearestMeters: 999,
  policeCooldownNorm: 0,
  policeRemainingSec: 900,
  policeCaptureMaxSec: 900,
  activeViolation: null,
  funnyMessage: null,
  latestPopup: null,
  mission: {
    titleBn: 'গাড়ি চুরমার করুন',
    progress: 0,
    target: 4,
    reward: 500,
  },
  rankTitleBn: 'পাড়ার নতুন বাইকার',
  screenFlashTone: 'none',
  gameOverReasonBn: '',
  gameOverReasonEn: '',
  gameOverRoastsBn: [],
  lapCount: 1,
  zoneLabelBn: 'তেজগাঁও • নিলয় হিরো ফ্ল্যাগশিপ শোরুম',
  routeHintBn: 'তেজগাঁও হিরো শোরুম থেকে মহাখালী ⬆ (নাবিস্কো হয়ে)',
  upcomingLight: null,
  upcomingLightMeters: 0,
  sfxMuted: false,
  musicMuted: false,
  motionStatus: 'off',
  motionSensitivity: 'medium',
  motionSteer: 0,
  motionThrottle: 0,
  driftScore: 0,
  playerX: 136.75,
  playerZ: -1240,
  playerYaw: 0,
  environmentPreset: 'sunset',
  bikeColor: 'black',
};

const START_SOUND_PLAYBACK_RATE = 0.85;
const START_SOUND_VOLUME = 0.5;
const startSoundSeenKey = (userId: string) => `dta_start_sound_seen_v1_${userId}`;

export default function App() {
  const shellRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HeroRastarEngine | null>(null);
  const mapPoseListenerRef = useRef<((x: number, z: number, yaw: number, speedNorm: number) => void) | null>(null);
  const startAudioRef = useRef<HTMLAudioElement | null>(null);
  const startSoundPendingRef = useRef<Promise<boolean> | null>(null);
  const startSoundDisarmRef = useRef<(() => void) | null>(null);
  const startSoundArmedRef = useRef(false);
  /** Chosen once per sign-in: first visit = hero_closed, every later visit = bikesound. */
  const startSoundSrcRef = useRef(`${import.meta.env.BASE_URL}assets/start_sound/heros_closed.mp3`);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  // A signed-in rider (or a persisted session) gates the whole game UI.
  const [user, setUser] = useState<GoogleUser | null>(() => loadStoredUser());
  const [startupError, setStartupError] = useState<string | null>(null);
  /** False while the 3D engine chunk / procedural world is still loading. */
  const [engineReady, setEngineReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [motionActive, setMotionActive] = useState(false);
  const [motionSensitivity, setMotionSensitivity] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    // The 3D world boots only after the rider is signed in, so the login gate
    // is the first thing the user sees when they open the URL.
    if (!user) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let engine: HeroRastarEngine | null = null;
    setEngineReady(false);

    // Load the 3D engine after the first paint. The engine module pulls in
    // Three.js plus all procedural world/texture/model generation, which is
    // too heavy to run before React has shown the menu shell.
    const initEngine = () => {
      void import('./game/engine').then(({ HeroRastarEngine }) => {
        if (disposed || engineRef.current) return;
        try {
          const instance = new HeroRastarEngine(container, (snapshot) => {
            if (disposed) return;
            setHud(snapshot);
            setSfxMuted(snapshot.sfxMuted);
            setMusicMuted(snapshot.musicMuted);
            setMuted(snapshot.sfxMuted || snapshot.musicMuted);
          });
          engine = instance;
          engineRef.current = instance;
          setEngineReady(true);
          if (mapPoseListenerRef.current) {
            instance.setMapPoseListener(mapPoseListenerRef.current);
          }
        } catch (error) {
          if (disposed) return;
          const message = error instanceof Error ? error.message : '';
          setStartupError(
            /webgl/i.test(message)
              ? 'এই ব্রাউজারে WebGL চালু করা যাচ্ছে না। হার্ডওয়্যার অ্যাক্সেলারেশন চালু করে পেজটি আবার লোড করুন।'
              : 'গেমটি চালু করা যায়নি। পেজটি আবার লোড করুন বা অন্য ব্রাউজার ব্যবহার করুন.'
          );
          setEngineReady(true);
        }
      }).catch(() => {
        if (!disposed) setEngineReady(true);
        if (!disposed) setStartupError('গেমের ফাইল লোড করা যায়নি। নেটওয়ার্ক সংযোগ পরীক্ষা করে পেজটি আবার লোড করুন.');
      });
    };

    // Prefer idle time, with a short timeout so slow browsers still start the
    // 3D world promptly. `requestIdleCallback` is not in every browser, and the
    // DOM types assume it always exists, so probe it through a loose type.
    const idle = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let cancelSchedule: () => void = () => {};
    // Start the 3D world as soon as the container is mounted — no idle wait.
    initEngine();

    return () => {
      disposed = true;
      cancelSchedule();
      if (engine) {
        engine.setMapPoseListener(null);
        engine.dispose();
      }
      engineRef.current = null;
    };
  }, [user]);

  // Google renders its sign-in button inside an accounts.google.com iframe, so
  // clicking it does not give this document a user gesture. The OAuth callback
  // is asynchronous too, which means a play() call there is rejected by the
  // browser's autoplay policy. Keep the element referenced (an unreferenced
  // Audio can be garbage-collected mid-playback) and retry on the first real
  // gesture in our own document. touchstart/click are needed alongside
  // pointerdown because iOS Safari does not unlock media on pointerdown.
  const playStartSound = useCallback((): Promise<boolean> => {
    if (startSoundPendingRef.current) return startSoundPendingRef.current;
    const attempt = (() => {
      try {
        const audio = startAudioRef.current ?? new Audio(startSoundSrcRef.current);
        startAudioRef.current = audio;
        // A different rider may have signed in since the element was created.
        if (audio.src !== new URL(startSoundSrcRef.current, window.location.href).href) {
          audio.src = startSoundSrcRef.current;
        }
        // Gentler on the ear: slower playback and a little quieter.
        audio.playbackRate = START_SOUND_PLAYBACK_RATE;
        audio.volume = START_SOUND_VOLUME;
        return audio.play().then(
          () => true,
          (error: unknown) => {
            console.warn('[start sound] play blocked, waiting for a user gesture', error);
            return false;
          }
        );
      } catch (error) {
        console.warn('[start sound] failed to play', error);
        return Promise.resolve(false);
      }
    })();
    startSoundPendingRef.current = attempt;
    void attempt.finally(() => {
      startSoundPendingRef.current = null;
    });
    return attempt;
  }, []);

  const disarmStartSoundRetry = useCallback(() => {
    startSoundDisarmRef.current?.();
    startSoundDisarmRef.current = null;
  }, []);

  // Used for BOTH a fresh Google sign-in and an auto-login from a saved
  // session: try immediately, then fall back to the first real gesture.
  // First entry for this rider plays only hero_closed; every later entry
  // (settings changes, replays, next sessions) plays the bike sound instead.
  const armStartSound = useCallback((rider: GoogleUser) => {
    if (startSoundArmedRef.current) return;
    startSoundArmedRef.current = true;

    let seenBefore = false;
    const key = startSoundSeenKey(rider.id);
    try {
      seenBefore = localStorage.getItem(key) === '1';
      localStorage.setItem(key, '1');
    } catch {
      // Storage blocked - fall back to the first-entry sound for this session.
    }
    startSoundSrcRef.current = seenBefore
      ? `${import.meta.env.BASE_URL}assets/start_sound/bikesound.mp3`
      : `${import.meta.env.BASE_URL}assets/start_sound/heros_closed.mp3`;
    // Force a fresh element so a previous rider's sound cannot leak through.
    startAudioRef.current = null;

    void playStartSound().then((played) => {
      if (played) disarmStartSoundRetry();
    });

    const events = ['pointerdown', 'touchstart', 'click'] as const;
    let timeoutId = 0;
    const onGesture = () => {
      void playStartSound().then((played) => {
        if (played) disarmStartSoundRetry();
      });
    };
    const disarm = () => {
      startSoundArmedRef.current = false;
      window.clearTimeout(timeoutId);
      for (const event of events) {
        window.removeEventListener(event, onGesture, true);
      }
    };
    timeoutId = window.setTimeout(disarmStartSoundRetry, 30000);
    startSoundDisarmRef.current = disarm;
    for (const event of events) {
      window.addEventListener(event, onGesture, { capture: true, passive: true });
    }
  }, [playStartSound, disarmStartSoundRetry]);

  useEffect(() => () => disarmStartSoundRetry(), [disarmStartSoundRetry]);

  useEffect(() => {
    // Auto-login: a restored session never reaches handleSignIn, so the start
    // sound has to be armed here as well. Dev-only logging stays alongside it.
    const restored = loadStoredUser();
    if (restored) {
      logUserToDevTerminal(restored, 'session-restored');
      armStartSound(restored);
    }
  }, [armStartSound]);

  const handleSignIn = useCallback(
    (signedInUser: GoogleUser) => {
      setUser(signedInUser);
      armStartSound(signedInUser);
    },
    [armStartSound]
  );

  const handleSignOut = useCallback(() => {
    disarmStartSoundRetry();
    clearStoredUser();
    setUser(null);
    setHud(INITIAL_HUD);
    setStartupError(null);
    setEngineReady(false);
  }, [disarmStartSoundRetry]);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleSelectPlayMode = useCallback((mode: PlayMode) => {
    engineRef.current?.setPlayMode(mode);
  }, []);

  const handleExitToMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleMute();
    setMuted(next);
  }, []);

  const handleToggleSfxMute = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleSfxMute();
    setSfxMuted(next);
  }, []);

  const handleToggleMusicMute = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleMusicMute();
    setMusicMuted(next);
  }, []);

  const handleToggleMotion = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;

    if (engine.getMotionStatus() !== 'off') {
      engine.disableMotionControl();
      engine.releaseAllTouchControls();
      setMotionActive(false);
      return;
    }

    const enabled = await engine.enableMotionControl();
    if (!enabled) {
      const status = engine.getMotionStatus();
      if (status === 'insecure') {
        engine.showNotice('HTTPS প্রয়োজন', 'মোশন সেন্সর শুধু HTTPS-এ কাজ করে — নিরাপদ URL দিয়ে খুলুন', 'warning');
      } else if (status === 'unsupported') {
        engine.showNotice('মোশন কন্ট্রোল নেই', 'এই ব্রাউজারে ডিভাইস মুভমেন্ট সাপোর্ট করে না', 'warning');
      } else if (status === 'denied') {
        engine.showNotice('অনুমতি পাওয়া যায়নি', 'মোশন সেন্সর ব্যবহারের অনুমতি দিন', 'warning');
      }
      return;
    }

    engine.releaseAllTouchControls();
    setMotionActive(true);
    engine.showNotice('মোশন কন্ট্রোল চালু', 'ফোন কাতিয়ে স্টিয়ার করুন · থামতে শুধু ব্রেক চাপুন', 'bonus');

    // No sensor samples on this device (e.g. desktop) — roll back gracefully.
    window.setTimeout(() => {
      if (engineRef.current === engine && engine.getMotionStatus() === 'waiting') {
        engine.disableMotionControl();
        engine.releaseAllTouchControls();
        setMotionActive(false);
        engine.showNotice('মোশন সেন্সর পাওয়া যায়নি', 'ফোনে HTTPS দিয়ে খুলুন অথবা টাচ কন্ট্রোল ব্যবহার করুন', 'warning');
      }
    }, 2200);
  }, []);

  const handleRecalibrateMotion = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.recalibrateMotionControl();
    engine.showNotice('মোশন রিসেন্টার', 'ফোন সোজা ধরে কয়েক মুহূর্ত স্থির রাখুন', 'bonus');
  }, []);

  const handleCycleMotionSensitivity = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setMotionSensitivity((prev) => {
      const order: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      engine.setMotionSensitivity(next);
      return next;
    });
  }, []);

  const handleCycleEnvironment = useCallback(() => {
    engineRef.current?.cycleEnvironmentPreset();
  }, []);

  const handleSelectEnvironment = useCallback((preset: EnvironmentPresetId) => {
    engineRef.current?.setEnvironmentPreset(preset);
  }, []);

  const handleSetBikeColor = useCallback((color: BikeColor) => {
    engineRef.current?.setBikeColor(color);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleOpenShowroom = useCallback(() => {
    engineRef.current?.openShowroomFromMenu();
  }, []);

  const handleCloseShowroom = useCallback(() => {
    engineRef.current?.closeShowroom();
  }, []);

  const handleSelectBike = useCallback((bikeId: BikeTierId) => {
    const startNow = hud.gameState === GameState.SHOWROOM;
    return engineRef.current?.selectBike(bikeId, startNow);
  }, [hud.gameState]);

  const handleAutoUpgradeBike = useCallback((bikeId: BikeTierId) => {
    return engineRef.current?.upgradeToAvailableBike(bikeId);
  }, []);

  const handleDismissUpgradePrompt = useCallback((bikeId: BikeTierId) => {
    engineRef.current?.dismissAffordableBikePrompt(bikeId);
  }, []);

  const handleTouchControlChange = useCallback((control: keyof InputState, pressed: boolean) => {
    engineRef.current?.setTouchControl(control, pressed);
  }, []);

  const handleTouchSteerAnalogChange = useCallback((steer: number) => {
    engineRef.current?.setTouchSteerAnalog(steer);
  }, []);

  const handleReleaseAllTouchControls = useCallback(() => {
    engineRef.current?.releaseAllTouchControls();
  }, []);

  const subscribeMapPose = useCallback(
    (listener: ((x: number, z: number, yaw: number, speedNorm: number) => void) | null) => {
      mapPoseListenerRef.current = listener;
      engineRef.current?.setMapPoseListener(listener);
    },
    []
  );

  const isMotionMode = motionActive || hud.motionStatus === 'active' || hud.motionStatus === 'waiting';

  return (
    <main ref={shellRef} className="relative w-full h-dvh overflow-hidden bg-amber-950 select-none">
      {/* Isolated WebGL viewport container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none" />

      {!user && <GoogleLogin onSuccess={handleSignIn} />}

      {/* Pro Multi-Touch Ride Surface & Corner Action Controls */}
      {user && <TouchControls
        visible={hud.gameState === GameState.PLAYING}
        speedKmh={hud.speedKmh}
        motionOnlyBrake={isMotionMode}
        onControlChange={handleTouchControlChange}
        onSteerAnalogChange={handleTouchSteerAnalogChange}
        onReleaseAll={handleReleaseAllTouchControls}
      />}

      {/* Full-viewport Game Shell HUD */}
      {user && <GameHUD
        hud={hud}
        muted={muted}
        sfxMuted={sfxMuted}
        musicMuted={musicMuted}
        motionActive={isMotionMode}
        motionStatus={hud.motionStatus}
        onStart={handleStart}
        onSelectPlayMode={handleSelectPlayMode}
        onExitToMenu={handleExitToMenu}
        onToggleMute={handleToggleMute}
        onToggleSfxMute={handleToggleSfxMute}
        onToggleMusicMute={handleToggleMusicMute}
        onToggleMotion={handleToggleMotion}
        onRecalibrateMotion={handleRecalibrateMotion}
        motionSensitivity={motionSensitivity}
        onCycleMotionSensitivity={handleCycleMotionSensitivity}
        onCycleEnvironment={handleCycleEnvironment}
        onSelectEnvironment={handleSelectEnvironment}
        onSetBikeColor={handleSetBikeColor}
        onOpenShowroom={handleOpenShowroom}
        onCloseShowroom={handleCloseShowroom}
        onSelectBike={handleSelectBike}
        onAutoUpgradeBike={handleAutoUpgradeBike}
        onDismissUpgradePrompt={handleDismissUpgradePrompt}
        onTogglePause={handlePause}
        onResumeGame={handleResume}
        subscribeMapPose={subscribeMapPose}
        user={user}
        onSignOut={handleSignOut}
      />}

      {/* Slow-connection notice on the start page. Non-blocking: the menu
          stays fully clickable underneath, and it disappears once ready. */}
      {user && !startupError && (
        <LoadingPopup
          active={!engineReady && hud.gameState === GameState.MENU}
          delayMs={700}
        />
      )}

      {startupError && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4" role="alert">
          <div className="w-full max-w-md border border-red-300/50 bg-slate-900 p-5 text-center text-white shadow-2xl short-landscape:max-w-2xl short-landscape:p-3">
            <h2 className="text-lg font-bold text-red-200">গেম চালু করা যায়নি</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{startupError}</p>
            <p className="mt-3 text-xs text-slate-400">WebGL support is required to render the 3D game.</p>
          </div>
        </div>
      )}
    </main>
  );
}

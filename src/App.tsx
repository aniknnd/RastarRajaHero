/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { TouchControls } from './components/TouchControls';
import { HeroRastarEngine } from './game/engine';
import {
  GameState,
  type BikeTierId,
  type EnvironmentPresetId,
  type HudSnapshot,
  type InputState,
  type JerseyId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: GameState.MENU,
  score: 0,
  bankScore: 0,
  bestScore: 0,
  isNewBest: false,
  topScores: [],
  equippedBikeId: 'glamour_125',
  unlockedBikes: ['glamour_125'],
  equippedJerseyId: 'xtreme_125r',
  unlockedJerseys: ['xtreme_125r'],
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
  nextUnlockBikeId: 'thriller_160r',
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
  policeRemainingSec: 1200,
  policeCaptureMaxSec: 1200,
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
};

export default function App() {
  const shellRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HeroRastarEngine | null>(null);
  const mapPoseListenerRef = useRef<((x: number, z: number, yaw: number, speedNorm: number) => void) | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [motionActive, setMotionActive] = useState(false);
  const [motionSensitivity, setMotionSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fullscreenSupported =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        (document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
          .webkitRequestFullscreen
    );

  useEffect(() => {
    const syncFs = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement ||
        null;
      setIsFullscreen(Boolean(fsEl));
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };

    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HeroRastarEngine(container, (snapshot) => {
      setHud(snapshot);
      setSfxMuted(snapshot.sfxMuted);
      setMusicMuted(snapshot.musicMuted);
      setMuted(snapshot.sfxMuted || snapshot.musicMuted);
    });
    engineRef.current = engine;
    if (mapPoseListenerRef.current) {
      engine.setMapPoseListener(mapPoseListenerRef.current);
    }

    return () => {
      engine.setMapPoseListener(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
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
    return engineRef.current?.purchaseOrEquipBike(bikeId, startNow);
  }, [hud.gameState]);

  const handleAutoUpgradeBike = useCallback((bikeId: BikeTierId) => {
    return engineRef.current?.upgradeToAffordableBike(bikeId);
  }, []);

  const handleDismissUpgradePrompt = useCallback((bikeId: BikeTierId) => {
    engineRef.current?.dismissAffordableBikePrompt(bikeId);
  }, []);

  const handleSelectJersey = useCallback((jerseyId: JerseyId) => {
    return engineRef.current?.purchaseOrEquipJersey(jerseyId);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const fsEl = document.fullscreenElement || doc.webkitFullscreenElement || null;

    if (fsEl) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore browser exit errors
      }
      return;
    }

    const target = (shellRef.current ?? document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
      } else {
        engineRef.current?.showNotice('ফুলস্ক্রিন পাওয়া যায়নি', 'এই ব্রাউজারে ফুলস্ক্রিন সাপোর্ট নেই', 'warning');
      }
    } catch {
      engineRef.current?.showNotice(
        'ফুলস্ক্রিন অনুমোদিত নয়',
        'নতুন ব্রাউজার ট্যাবে খুললে ফুলস্ক্রিন ব্যবহার করা যাবে',
        'warning'
      );
    }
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

      {/* Pro Multi-Touch Ride Surface & Corner Action Controls */}
      <TouchControls
        visible={hud.gameState === GameState.PLAYING}
        speedKmh={hud.speedKmh}
        motionOnlyBrake={isMotionMode}
        onControlChange={handleTouchControlChange}
        onSteerAnalogChange={handleTouchSteerAnalogChange}
        onReleaseAll={handleReleaseAllTouchControls}
      />

      {/* Full-viewport Game Shell HUD */}
      <GameHUD
        hud={hud}
        muted={muted}
        sfxMuted={sfxMuted}
        musicMuted={musicMuted}
        motionActive={isMotionMode}
        motionStatus={hud.motionStatus}
        isFullscreen={isFullscreen}
        fullscreenSupported={fullscreenSupported}
        onStart={handleStart}
        onToggleMute={handleToggleMute}
        onToggleSfxMute={handleToggleSfxMute}
        onToggleMusicMute={handleToggleMusicMute}
        onToggleMotion={handleToggleMotion}
        onRecalibrateMotion={handleRecalibrateMotion}
        motionSensitivity={motionSensitivity}
        onCycleMotionSensitivity={handleCycleMotionSensitivity}
        onCycleEnvironment={handleCycleEnvironment}
        onSelectEnvironment={handleSelectEnvironment}
        onOpenShowroom={handleOpenShowroom}
        onCloseShowroom={handleCloseShowroom}
        onSelectBike={handleSelectBike}
        onAutoUpgradeBike={handleAutoUpgradeBike}
        onDismissUpgradePrompt={handleDismissUpgradePrompt}
        onSelectJersey={handleSelectJersey}
        onTogglePause={handlePause}
        onResumeGame={handleResume}
        onToggleFullscreen={handleToggleFullscreen}
        subscribeMapPose={subscribeMapPose}
      />
    </main>
  );
}

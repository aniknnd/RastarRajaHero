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
  nextUnlockBikeId: 'xtreme_160r',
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
  environmentPreset: 'sunset',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HeroRastarEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(true);
  const [motionActive, setMotionActive] = useState(false);
  const [motionSensitivity, setMotionSensitivity] = useState<'low' | 'medium' | 'high'>('medium');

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

    return () => {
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

  const handleToggleTouchControls = useCallback(() => {
    setShowTouchControls((prev) => {
      if (prev) {
        engineRef.current?.releaseAllTouchControls();
      }
      return !prev;
    });
  }, []);

  const handleTouchControl = useCallback((control: keyof InputState, pressed: boolean) => {
    engineRef.current?.setTouchControl(control, pressed);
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
    return engineRef.current?.purchaseOrEquipBike(bikeId);
  }, []);

  const isMotionMode = motionActive || hud.motionStatus === 'active' || hud.motionStatus === 'waiting';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-amber-950 select-none">
      {/* Isolated WebGL viewport container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none" />

      {/* Full-viewport Game Shell HUD */}
      <GameHUD
        hud={hud}
        muted={muted}
        sfxMuted={sfxMuted}
        musicMuted={musicMuted}
        showTouchControls={showTouchControls}
        motionActive={isMotionMode}
        motionStatus={hud.motionStatus}
        onStart={handleStart}
        onToggleMute={handleToggleMute}
        onToggleSfxMute={handleToggleSfxMute}
        onToggleMusicMute={handleToggleMusicMute}
        onToggleTouchControls={handleToggleTouchControls}
        onToggleMotion={handleToggleMotion}
        onRecalibrateMotion={handleRecalibrateMotion}
        motionSensitivity={motionSensitivity}
        onCycleMotionSensitivity={handleCycleMotionSensitivity}
        onCycleEnvironment={handleCycleEnvironment}
        onSelectEnvironment={handleSelectEnvironment}
        onOpenShowroom={handleOpenShowroom}
        onCloseShowroom={handleCloseShowroom}
        onSelectBike={handleSelectBike}
        onTogglePause={handlePause}
        onResumeGame={handleResume}
      />

      {/* Lower-center multi-touch driving cluster — switches to single BRAKE button in Motion mode */}
      <TouchControls
        visible={hud.gameState === GameState.PLAYING && (showTouchControls || isMotionMode)}
        motionOnlyBrake={isMotionMode}
        onControlChange={handleTouchControl}
      />
    </main>
  );
}

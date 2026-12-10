import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GameAudio } from './audio';
import {
  clampToDrivableCorridors,
  evalStraightZFlyover,
  sampleDhakaSurface,
  SPINE_STRAIGHT_FLYOVERS,
  type CorridorId,
} from './corridors';
import { MotionController, type MotionStatus } from './motion';
import { startRideSession, endRideSession } from './sessionApi';
import {
  buildCollectiblePickup,
  buildHeroMotorcycle,
  buildPedestrian,
  buildPoliceArrestSquad,
  buildPoliceBikeRig,
  buildPoliceHelicopter,
  buildSlapper,
  buildTrafficVehicle,
  type HeroBikeRig,
  type PedestrianRig,
  type PickupKind,
  type PoliceArrestSquadRig,
  type PoliceHelicopterRig,
  type SlapperRig,
  type TrafficModelRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  BIKE_ORDER,
  BIKE_SPECS,
  CORRIDOR_CONFIG,
  ENVIRONMENT_PRESETS,
  FUNNY_BENGALI_MESSAGES,
  FUNNY_DEATH_LINES_BN,
  GAME_CONFIG,
  GAME_OVER_PUBLIC_ROASTS_BN,
  GameState,
  JERSEY_SPECS,
  UNLOCK_ALL_BIKES,
  VEHICLE_SPECS,
  type BikeColor,
  type BikeSpec,
  type BikeTierId,
  type EnvironmentPresetId,
  type EventPopup,
  type HudMission,
  type HudSnapshot,
  type InputState,
  type JerseyId,
  type PlayMode,
  type VehicleKind,
} from './types';
import {
  buildDhakaWorld,
  GOLI_ALLEY_Z_POSITIONS,
  type CityLane,
  type DhakaWorld,
  type FuelStationNode,
  type RestRoomNode,
  type ShowroomNode,
} from './world';

type TrafficRouteTag = 'METRO_LOCAL' | 'SPINE_TO_UTTARA' | 'KURIL_RAMP_TO_300FT' | 'EXPRESSWAY_300FT';

type KurilRampPhase =
  | 'none'
  | 'eb_merge'
  | 'eb_ramp_up'
  | 'eb_arc'
  | 'eb_ramp_down'
  | 'wb_ramp_up'
  | 'wb_arc'
  | 'wb_ramp_down'
  | 'wb_merge';

interface TrafficEntity {
  id: number;
  isCityVehicle: boolean;
  routeTag: TrafficRouteTag;
  kurilPhase: KurilRampPhase;
  arcAngle: number;
  kind: VehicleKind;
  rig: TrafficModelRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  dirX: number;
  dirZ: number;
  laneIdx: number; // artery lane index or cityLane index
  baseSpeed: number;
  currentSpeed: number;
  targetSpeed: number;
  frozen: boolean;
  wrecked: boolean;
  wreckTimer: number;
  nearMissedThisPass: boolean;
  hitCooldown: number;
  lookaheadTimer: number;
  turnCooldown: number;
  deckId: string | null; // flyover deck this vehicle is locked to (null = ground)
}

interface PolicePursuitUnit {
  id: number;
  kind: 'police' | 'rab';
  rig: TrafficModelRig;
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  dirX: number;
  dirZ: number;
  speed: number;
  latSpeed: number;
  targetLaneCoord: number;
  laneChangeCooldown: number;
  deckId: string | null;
  hitCooldown: number;
  respawnTimer: number;
  preferredTrailDist: number;
  preferredLaneSide: -1 | 0 | 1;
  strobePhase: number;
}

interface CorridorLaneFrame {
  axis: 'NS' | 'EW';
  fwdX: number;
  fwdZ: number;
  lanes: number[];
  minBound: number;
  maxBound: number;
  deckId: string | null;
}

type PedMode = 'sidewalk' | 'crossing' | 'fleeing' | 'chasing' | 'knocked';

interface PedestrianEntity {
  rig: PedestrianRig;
  x: number;
  z: number;
  baseZ: number;
  homeX: number;
  isCrosswalk: boolean;
  dir: number;
  walkSpeed: number;
  walkPhase: number;
  mode: PedMode;
  angerTimer: number;
  knockTimer: number;
  knockVx: number;
  knockVy: number;
  knockVz: number;
}

interface Particle {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  startScale: number;
  endScale: number;
}

interface DebrisPiece {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
}

interface PickupEntity {
  id: number;
  kind: PickupKind;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  respawnTimer: number;
  phase: number;
}

type MissionKind = 'smash' | 'ruleBreak' | 'pickup' | 'nearMiss' | 'highSpeed';

interface MissionTemplate {
  kind: MissionKind;
  titleBn: string;
  target: number;
  reward: number;
}

const MISSION_TEMPLATES: readonly MissionTemplate[] = [
  { kind: 'smash', titleBn: 'গাড়ি চুরমার করুন', target: 4, reward: 500 },
  { kind: 'ruleBreak', titleBn: 'নিয়ম / লাল বাতি ভাঙুন', target: 2, reward: 600 },
  { kind: 'pickup', titleBn: 'কয়েন / নাইট্রো পিকআপ নিন', target: 4, reward: 550 },
  { kind: 'highSpeed', titleBn: '১৩০+ km/h গতিতে ৩ সে.', target: 3, reward: 700 },
  { kind: 'nearMiss', titleBn: 'কাছাকাছি কাট (Near Miss)', target: 4, reward: 650 },
  { kind: 'smash', titleBn: 'মহা-তাণ্ডব: গাড়ি চুরমার', target: 8, reward: 1000 },
];

// Pre-allocated math helpers (Zero GC in render loop)
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _smoothLookTarget = new THREE.Vector3();
const _exhaustWorldPos = new THREE.Vector3();
const _fuelPortWorldPos = new THREE.Vector3();
const _hoseStart = new THREE.Vector3();
const _hoseMid = new THREE.Vector3();
const _hoseDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

function wrapAngleRad(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  let wrapped = (angle + Math.PI) % (Math.PI * 2);
  if (wrapped < 0) wrapped += Math.PI * 2;
  return wrapped - Math.PI;
}

function disposeTrafficRig(rig: TrafficModelRig): void {
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) m.dispose();
    }
  });
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectMobileGpu(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(navigator.userAgent)) {
    return true;
  }
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  return coarse && Math.min(window.innerWidth, window.innerHeight) <= 950;
}

function pickWeightedKind(isCity: boolean, bikeSmashRank: BikeSpec['smashRank'] = 1): VehicleKind {
  const entries = Object.entries(VEHICLE_SPECS) as [VehicleKind, (typeof VEHICLE_SPECS)[VehicleKind]][];
  let total = 0;
  for (const [, spec] of entries) {
    let w = isCity ? spec.cityWeight : spec.arteryWeight;
    if (!isCity && bikeSmashRank >= 2 && spec.smashRank >= 2) {
      w *= bikeSmashRank >= 3 ? 1.55 : 1.3;
    }
    total += w;
  }
  let r = Math.random() * total;
  for (const [kind, spec] of entries) {
    let w = isCity ? spec.cityWeight : spec.arteryWeight;
    if (w <= 0) continue;
    if (!isCity && bikeSmashRank >= 2 && spec.smashRank >= 2) {
      w *= bikeSmashRank >= 3 ? 1.55 : 1.3;
    }
    r -= w;
    if (r <= 0) return kind;
  }
  return 'cng';
}

function pickArteryLaneForKind(kind: VehicleKind): number {
  const spec = VEHICLE_SPECS[kind];
  if (kind === 'cycle' || kind === 'rickshaw' || kind === 'vangari') {
    // Slow 2/3-wheelers mostly keep to Dhaka's outer curb lanes (-6.75 / +6.75)
    return Math.random() < 0.84 ? (Math.random() < 0.5 ? 0 : 3) : Math.floor(Math.random() * 4);
  }
  if (spec.tier === 'large') {
    // Heavy buses & trucks predominantly stay in main carriageway lanes (-3.25 / +3.25)
    return Math.random() < 0.78 ? (Math.random() < 0.5 ? 1 : 2) : Math.floor(Math.random() * 4);
  }
  return Math.floor(Math.random() * 4);
}

interface EnvironmentThemeConfig {
  skyTop: string;
  skyUpperMid: string;
  skyMid: string;
  skyHorizon: string;
  skyLowerBounce: string;
  sunDisc: string;
  sunHalo: string;
  cloudTop: string;
  cloudLit: string;
  starAlpha: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  sunHex: number;
  sunIntensity: number;
  sunOffset: [number, number, number];
  rimHex: number;
  rimIntensity: number;
  groundHex: number;
  exposure: number;
  envIntensity: number;
  bloomStrength: number;
  headlightIntensity: number;
  /** Fraction of the pooled traffic that is on the road at this time of day. */
  trafficDensity: number;
}

const ENV_THEMES: Record<EnvironmentPresetId, EnvironmentThemeConfig> = {
  morning: {
    skyTop: '#2f6ea8',
    skyUpperMid: '#68a6d8',
    skyMid: '#b4d3e6',
    skyHorizon: '#dfe4e2',
    skyLowerBounce: '#6a7462',
    sunDisc: '#fffdf2',
    sunHalo: 'rgba(255, 240, 195, 0.44)',
    cloudTop: 'rgba(232, 238, 245, 0.72)',
    cloudLit: 'rgba(255, 250, 240, 0.90)',
    starAlpha: 0,
    fogHex: 0xdfe4e2,
    fogDensity: 0.00062,
    hemiSkyHex: 0xb8d4ec,
    hemiGroundHex: 0x3a4232,
    hemiIntensity: 0.78,
    sunHex: 0xffe8c2,
    sunIntensity: 2.45,
    sunOffset: [42, 24, -26],
    rimHex: 0x93c5fd,
    rimIntensity: 0.35,
    groundHex: 0xc2ccb8,
    exposure: 0.98,
    envIntensity: 0.75,
    bloomStrength: 0.12,
    headlightIntensity: 0,
    // Morning: roads are comparatively free.
    trafficDensity: 0.42,
  },
  afternoon: {
    skyTop: '#1a5ca3',
    skyUpperMid: '#478fd0',
    skyMid: '#98c4e6',
    skyHorizon: '#d4e2ec',
    skyLowerBounce: '#5c6e54',
    sunDisc: '#ffffff',
    sunHalo: 'rgba(255, 250, 224, 0.36)',
    cloudTop: 'rgba(220, 228, 238, 0.65)',
    cloudLit: 'rgba(255, 255, 255, 0.92)',
    starAlpha: 0,
    fogHex: 0xd4e2ec,
    fogDensity: 0.00056,
    hemiSkyHex: 0xc2dcf2,
    hemiGroundHex: 0x424a38,
    hemiIntensity: 0.84,
    sunHex: 0xfff6e5,
    sunIntensity: 2.75,
    sunOffset: [26, 52, 18],
    rimHex: 0xdbeafe,
    rimIntensity: 0.28,
    groundHex: 0xc8d2bc,
    exposure: 0.96,
    envIntensity: 0.78,
    bloomStrength: 0.08,
    headlightIntensity: 0,
    // Afternoon: Dhaka gridlock — every pooled vehicle is on the road.
    trafficDensity: 1,
  },
  sunset: {
    skyTop: '#1d3b66',
    skyUpperMid: '#3a5d8a',
    skyMid: '#7d859e',
    skyHorizon: '#d6b094',
    skyLowerBounce: '#42493b',
    sunDisc: '#fff5d8',
    sunHalo: 'rgba(255, 198, 132, 0.48)',
    cloudTop: 'rgba(78, 88, 110, 0.62)',
    cloudLit: 'rgba(248, 198, 154, 0.80)',
    starAlpha: 0.14,
    fogHex: 0xd6b094,
    fogDensity: 0.00046,
    hemiSkyHex: 0x92afd4,
    hemiGroundHex: 0x353b2c,
    hemiIntensity: 0.62,
    sunHex: 0xffc58a,
    sunIntensity: 2.35,
    sunOffset: [46, 17, -36],
    rimHex: 0x89a8d4,
    rimIntensity: 0.3,
    groundHex: 0xaab896,
    exposure: 0.96,
    envIntensity: 0.72,
    bloomStrength: 0.15,
    headlightIntensity: 16,
    // Just before evening: still heavy, only slightly lighter than afternoon.
    trafficDensity: 0.9,
  },
  night: {
    skyTop: '#02050c',
    skyUpperMid: '#060c18',
    skyMid: '#0b1426',
    skyHorizon: '#101a2d',
    skyLowerBounce: '#06090f',
    sunDisc: '#e6eef8',
    sunHalo: 'rgba(130, 165, 215, 0.24)',
    cloudTop: 'rgba(10, 16, 28, 0.80)',
    cloudLit: 'rgba(42, 58, 86, 0.28)',
    starAlpha: 0.92,
    fogHex: 0x101a2d,
    fogDensity: 0.00055,
    hemiSkyHex: 0x32486e,
    hemiGroundHex: 0x080c12,
    hemiIntensity: 0.28,
    sunHex: 0xb0c8e8,
    sunIntensity: 0.58,
    sunOffset: [22, 42, -22],
    rimHex: 0x475e82,
    rimIntensity: 0.2,
    groundHex: 0x465442,
    exposure: 1.0,
    envIntensity: 0.4,
    bloomStrength: 0.28,
    headlightIntensity: 44,
    // Night: streets open up again.
    trafficDensity: 0.28,
  },
};

const ENV_STORAGE_KEY = 'hero_rastar_raja_env_v1';
const BIKE_COLOR_STORAGE_KEY = 'hero_rastar_raja_bike_color_v1';

/**
 * Hidden handling boost: every bike covers ~25% more ground per second than
 * the speedometer suggests. Only world-space travel is scaled — forwardSpeed,
 * HUD speedKmh/speedNorm, camera, minimap and engine audio stay untouched, so
 * the meter keeps showing the bike's original, "real" km/h values.
 */
const SECRET_TRAVEL_SPEED_MULT = 1.25;

export class HeroRastarEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private skyDome: THREE.Mesh;
  private skyCanvas: HTMLCanvasElement;
  private skyCtx: CanvasRenderingContext2D;
  private skyTex: THREE.CanvasTexture;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTargets = new Map<EnvironmentPresetId, THREE.WebGLRenderTarget>();
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;
  private bikeHeadlightGroup: THREE.Group;
  private bikeHeadlightSpot: THREE.SpotLight;
  private bikeHeadlightCoreSpot: THREE.SpotLight;
  private bikeHeadlightCone: THREE.Mesh;
  private bikeHeadlightSprite: THREE.Sprite;
  private headlightProjTex: THREE.CanvasTexture;
  private headlightBeamTex: THREE.CanvasTexture;
  private headlightFlareTex: THREE.CanvasTexture;
  private roadLightPool: THREE.PointLight[] = [];
  private roadLightBestDist: number[] = new Array(8).fill(Infinity);
  private roadLightBestIdx: number[] = new Array(8).fill(-1);
  private roadLightBaseIntensity = 0;
  private environmentPreset: EnvironmentPresetId = 'sunset';
  /** 'police' = every activity; 'traffic' = rider alone, no smash/police. */
  private playMode: PlayMode = 'police';
  private bikeColor: BikeColor = 'black';
  private motionSensitivity: 'low' | 'medium' | 'high' = 'medium';
  private sunOffset = new THREE.Vector3(42, 17, -34);
  private isSoftwareGl: boolean;
  private isMobileGpu: boolean;
  private textures: ProceduralTextureSet;
  private world: DhakaWorld;
  private heroRig: HeroBikeRig;
  private slapperRig: SlapperRig;
  private fuelHoseGroup: THREE.Group;
  private hoseSegA: THREE.Mesh;
  private hoseSegB: THREE.Mesh;
  private audio = new GameAudio();

  private traffic: TrafficEntity[] = [];
  /** Pooled vehicles benched by the current time-of-day traffic density. */
  private trafficReserve: TrafficEntity[] = [];
  private trafficRigPool = new Map<VehicleKind, TrafficModelRig[]>();
  private policeUnits: PolicePursuitUnit[] = [];
  private pedestrians: PedestrianEntity[] = [];
  private pickups: PickupEntity[] = [];
  private particles: Particle[] = [];
  private debris: DebrisPiece[] = [];
  private debrisCursor = 0;

  // Police Pursuit / Patrol / Helicopter State (strictly vehicle-mounted beacons only — NO overhead lights)
  private policeHeli!: PoliceHelicopterRig;
  private policeArrestSquad!: PoliceArrestSquadRig;
  private heliX = 0;
  private heliY = 14.2;
  private heliZ = -40;
  private heliYaw = 0;
  private heliPitch = -0.08;
  private heliRoll = 0;
  private heliLatPhase = 0;
  private heliStrobePhase = 0;
  private heliInitialized = false;
  private policeHeat = 0;
  private policeEvasionTimer = 0;
  private policeBustTimer = 0;
  private policeCaptureRemainingSec = 15 * 60;
  private policeCaptureMaxSec = 15 * 60;
  private pursuitWarn60Shown = false;
  private police10Announced = false;
  private heli30Announced = false;
  private prevWantedLevel = 0;
  private anyPoliceInSight = false;
  private policeVoiceTimer = 0;
  private crashByPolice = false;
  private arrestHoistTriggered = false;
  /** Time-up capture: officers jump down from the helicopter onto the bike. */
  private heliDropCinematic = false;
  private heliDropCaught = false;
  private heliDropStartX = 0;
  private heliDropStartY = 0;
  private heliDropStartZ = 0;

  private input: InputState = {
    accelerate: false,
    brake: false,
    reverse: false,
    left: false,
    right: false,
    boost: false,
    handbrake: false,
    horn: false,
  };
  private keyboardInput: InputState = { ...this.input };
  private touchInput: InputState = { ...this.input };
  private touchSteerAnalog = 0;
  private commaSteer = false;
  private periodSteer = false;
  private motion = new MotionController();

  // Player Physics State (Yaw-only upright motorcycle with elevation tracking for flyovers)
  private gameState: GameState = GameState.MENU;
  private playerX = 129.8;
  private playerY = 0;
  private playerZ = CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z + 4; // -1236, right outside Tejgaon Hero Showroom
  private playerYaw = -0.14; // Angled gently toward northbound lane (132.6)
  private forwardSpeed = 6; // m/s along bike forward vector
  private lateralSlip = 0;
  private smoothedSteer = 0;
  private bikeLean = 0;
  private bikePitch = 0;
  private bikeSlopePitch = 0;
  private bikeRollCrash = 0;
  private suspOffset = 0;
  private suspVel = 0;
  private prevGroundY = 0;
  private driftIntensity = 0;
  private driftDirection = 0;
  private driftAngle = 0;
  private driftDuration = 0;
  private driftScoreAccum = 0;
  private driftBoostTimer = 0;
  private driftSmokeAccum = 0;
  private lastHapticMs = 0;
  private scrapeFeedbackCooldown = 0;
  private postHitRecoveryTimer = 0;
  private wasBoosting = false;
  private freeNitroTimer = 0;
  private currentCorridor: CorridorId = 'tejgaon';
  private playerDeckId: string | null = null;

  // Fuel & Hose (paused via fuelSystemEnabled while 3D stations remain on the road)
  private readonly fuelSystemEnabled = false;
  private fuelAmount = 100;
  private emptyStoppedTimer = 0;
  private refuelBonusGiven = false;
  private refuelSafeGraceTimer = 0;
  private refuelShieldUsedThisStop = false;

  // Showroom and Bikers Rest Room
  private equippedBikeId: BikeTierId = 'glamour_125';
  private unlockedBikes: BikeTierId[] = UNLOCK_ALL_BIKES ? [...BIKE_ORDER] : ['glamour_125'];
  private equippedJerseyId: JerseyId = 'xtreme_125r';
  private dismissedAffordableBikeId: BikeTierId | null = null;
  private showroomReturnState: GameState = GameState.MENU;
  private showroomExitCooldown = 0;
  private showroomVisitedLock = false;
  private showroomSaluteLock = false;
  private restRoomVisitedLock = false;
  private purbachalTurnBonusGiven = false;
  private uttaraTurnBonusGiven = false;
  private bashundharaAreaBonusGiven = false;

  // Score, Combo, Pickups & Live Micro-Missions
  private score = 0;
  private bestScore = 0;
  private isNewBest = false;
  private topScores: number[] = [];
  private combo = 1;
  private smashSoundsThisFrame = 0;
  private comboTimer = 0;
  private distanceMeters = 0;
  private lapCount = 1;
  private wrecksCount = 0;
  private pedKnockCount = 0;
  private nearMissCount = 0;
  private ruleBreakCount = 0;
  private collectiblesCount = 0;
  private violationPenaltyAccum = 0;
  private ruleBreakSecondAccum = 0;

  private missionIdx = 0;
  private missionLoop = 0;
  private missionProgress = 0;
  private highSpeedSecAccum = 0;

  private activeViolation: string | null = null;
  private violationTimer = 0;
  private funnyMessage: string | null = null;
  private funnyDisplayTimer = 0;
  private funnyCooldownTimer = 3.5;
  private lastFunnyIdx = -1;

  private latestPopup: EventPopup | null = null;
  private popupSeq = 0;
  private popupTimer = 0;
  private screenFlashTone: 'none' | 'red' | 'amber' | 'green' = 'none';
  private screenFlashTimer = 0;

  // Crash & Scripted Slapper Sequence
  private gameOverReasonBn = '';
  private gameOverReasonEn = '';
  private gameOverRoastsBn: string[] = [];
  private crashTimer = 0;
  private slapTriggered = false;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private camLookInitialized = false;

  private elapsedSec = 0;
  private runStartedAt = 0;
  private runActive = false;
  private exhaustAccumulator = 0;
  private ambientHornTimer = 3.5;
  private hudEmitAccumulator = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMapPoseUpdate: ((x: number, z: number, yaw: number, speedNorm: number) => void) | null = null;

  private frameId = 0;
  private lastTimeMs = 0;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobileGpu = detectMobileGpu();
    this.bestScore = this.loadBestScore();
    this.topScores = this.loadTopScores();
    if (this.topScores.length === 0 && this.bestScore > 0) this.topScores = [this.bestScore];
    this.clearLegacyProgressionStorage();
    this.equippedJerseyId = BIKE_SPECS[this.equippedBikeId].jerseyId;
    this.fuelAmount = BIKE_SPECS[this.equippedBikeId].fuelCapacity;

    const targetPixelRatio = this.isSoftwareGl
      ? 1
      : this.isMobileGpu
        ? Math.min(window.devicePixelRatio || 1, 1.15)
        : Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(targetPixelRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.isMobileGpu ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    // Keep browser gestures (scroll / pull-to-refresh / pinch) off the ride
    // surface. Overlay cards opt back into panning via their own touch-action.
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.environmentPreset = this.loadEnvironmentPreset();
    this.bikeColor = this.loadBikeColor();
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xf48466);
    this.scene.background = skyColor;
    // Lighter haze + long view range: keeps upcoming roads, flyovers & U-turns crisp well ahead.
    this.scene.fog = new THREE.FogExp2(0xf48466, 0.00096);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);

    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(container.clientHeight || window.innerHeight, 1);
    const aspect = initW / initH;
    this.camera = new THREE.PerspectiveCamera(this.computeResponsiveFov(60, aspect), aspect, 0.2, 540);

    // Desktop hardware post-processing pipeline (HDR MSAA RenderTarget -> Subtle Bloom -> ACES Output).
    // Mobile browsers render directly via hardware WebGL + ACESFilmicToneMapping to avoid heavy FP16 MSAA + multi-pass blur lag.
    if (!this.isSoftwareGl && !this.isMobileGpu) {
      const maxSamples = Math.min(2, this.renderer.capabilities.maxSamples || 0);
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(initW * targetPixelRatio)),
        Math.max(1, Math.floor(initH * targetPixelRatio)),
        {
          type: THREE.HalfFloatType,
          samples: maxSamples,
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(targetPixelRatio);
      this.composer.setSize(initW, initH);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.18, 0.45, 0.94);
      this.composer.addPass(this.bloomPass);
      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    // Dynamic High-Res GTA 6 Leonida Gradient SkyDome
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 1024;
    this.skyCanvas.height = 512;
    this.skyCtx = this.skyCanvas.getContext('2d')!;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(480, 32, 20),
      new THREE.MeshBasicMaterial({
        map: this.skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    this.scene.add(this.skyDome);

    // 3-point tropical Dhaka atmosphere rig (1 shadow caster)
    const hemi = new THREE.HemisphereLight(0xf472b6, 0x451a03, 1.12);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const sun = new THREE.DirectionalLight(0xff8a3d, 2.75);
    sun.position.set(42, 17, -34);
    sun.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isMobileGpu ? 512 : 1024;
    const shadowHalf = this.isMobileGpu ? 22 : 36;
    sun.shadow.mapSize.width = shadowSize;
    sun.shadow.mapSize.height = shadowSize;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = this.isMobileGpu ? 96 : 140;
    sun.shadow.camera.left = -shadowHalf;
    sun.shadow.camera.right = shadowHalf;
    sun.shadow.camera.top = shadowHalf;
    sun.shadow.camera.bottom = -shadowHalf;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    const rim = new THREE.DirectionalLight(0xe879f9, 0.95);
    rim.position.set(-20, 18, -30);
    this.scene.add(rim);
    this.rimLight = rim;

    this.textures = createProceduralTextures(this.renderer, this.isMobileGpu ? 4 : 8);
    this.world = buildDhakaWorld(this.textures);
    this.scene.add(this.world.root);

    this.heroRig = buildHeroMotorcycle(this.textures, this.equippedBikeId, this.equippedJerseyId, this.bikeColor);
    this.heroRig.group.position.set(this.playerX, 0, this.playerZ);
    this.heroRig.group.rotation.set(0, this.playerYaw, 0);
    this.scene.add(this.heroRig.group);

    // Active Realistic Motorcycle Headlight (asymmetric low-beam projection + core high-beam + soft optical mist & lens flare)
    const projCanvas = document.createElement('canvas');
    projCanvas.width = 256;
    projCanvas.height = 256;
    const pCtx = projCanvas.getContext('2d')!;
    pCtx.fillStyle = '#000000';
    pCtx.fillRect(0, 0, 256, 256);
    pCtx.save();
    pCtx.translate(128, 146);
    pCtx.scale(1.35, 0.68);
    const wideProj = pCtx.createRadialGradient(0, 0, 8, 0, 0, 88);
    wideProj.addColorStop(0, 'rgba(255, 252, 240, 1.0)');
    wideProj.addColorStop(0.42, 'rgba(255, 244, 218, 0.78)');
    wideProj.addColorStop(0.75, 'rgba(255, 232, 190, 0.24)');
    wideProj.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pCtx.fillStyle = wideProj;
    pCtx.beginPath();
    pCtx.arc(0, 0, 88, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.restore();
    // Soft low-beam upper cutoff gradient so light stays cleanly on the road & bumpers
    const cutoff = pCtx.createLinearGradient(0, 56, 0, 118);
    cutoff.addColorStop(0, 'rgba(0, 0, 0, 1)');
    cutoff.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pCtx.fillStyle = cutoff;
    pCtx.fillRect(0, 0, 256, 118);
    this.headlightProjTex = new THREE.CanvasTexture(projCanvas);
    this.headlightProjTex.colorSpace = THREE.SRGBColorSpace;

    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 64;
    beamCanvas.height = 128;
    const bCtx = beamCanvas.getContext('2d')!;
    const beamGrad = bCtx.createLinearGradient(0, 0, 0, 128);
    beamGrad.addColorStop(0.0, 'rgba(255, 250, 238, 0)');
    beamGrad.addColorStop(0.06, 'rgba(255, 248, 232, 0.42)');
    beamGrad.addColorStop(0.32, 'rgba(255, 244, 222, 0.16)');
    beamGrad.addColorStop(0.68, 'rgba(255, 238, 205, 0.04)');
    beamGrad.addColorStop(0.92, 'rgba(255, 235, 195, 0)');
    beamGrad.addColorStop(1.0, 'rgba(255, 235, 195, 0)');
    bCtx.fillStyle = beamGrad;
    bCtx.fillRect(0, 0, 64, 128);
    this.headlightBeamTex = new THREE.CanvasTexture(beamCanvas);
    this.headlightBeamTex.colorSpace = THREE.SRGBColorSpace;

    const flareCanvas = document.createElement('canvas');
    flareCanvas.width = 64;
    flareCanvas.height = 64;
    const fCtx = flareCanvas.getContext('2d')!;
    const flareGrad = fCtx.createRadialGradient(32, 32, 2, 32, 32, 32);
    flareGrad.addColorStop(0.0, 'rgba(255, 253, 245, 0.95)');
    flareGrad.addColorStop(0.28, 'rgba(255, 244, 214, 0.45)');
    flareGrad.addColorStop(0.65, 'rgba(255, 234, 190, 0.10)');
    flareGrad.addColorStop(1.0, 'rgba(255, 234, 190, 0)');
    fCtx.fillStyle = flareGrad;
    fCtx.fillRect(0, 0, 64, 64);
    this.headlightFlareTex = new THREE.CanvasTexture(flareCanvas);
    this.headlightFlareTex.colorSpace = THREE.SRGBColorSpace;

    this.bikeHeadlightGroup = new THREE.Group();
    this.bikeHeadlightSpot = new THREE.SpotLight(0xfff4d8, 0, 88, Math.PI / 4.4, 0.78, 1.0);
    this.bikeHeadlightSpot.map = this.headlightProjTex;
    this.bikeHeadlightSpot.position.set(0, 0.93, -0.84);
    this.bikeHeadlightSpot.target.position.set(0, 0.0, -24);

    this.bikeHeadlightCoreSpot = new THREE.SpotLight(0xffffff, 0, 96, Math.PI / 9.5, 0.85, 1.0);
    this.bikeHeadlightCoreSpot.position.set(0, 0.93, -0.85);
    this.bikeHeadlightCoreSpot.target.position.set(0, 0.12, -36);

    const coneGeo = new THREE.ConeGeometry(1.1, 7.2, 20, 1, true);
    coneGeo.translate(0, -3.6, 0);
    coneGeo.rotateX(Math.PI / 2);
    this.bikeHeadlightCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        map: this.headlightBeamTex,
        color: 0xfff6e3,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
      })
    );
    this.bikeHeadlightCone.position.set(0, 0.93, -0.84);
    this.bikeHeadlightCone.rotation.x = -0.06;

    this.bikeHeadlightSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.headlightFlareTex,
        color: 0xfff8e7,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.bikeHeadlightSprite.position.set(0, 0.93, -0.86);
    this.bikeHeadlightSprite.scale.set(0.64, 0.42, 1);

    this.bikeHeadlightGroup.add(
      this.bikeHeadlightSpot,
      this.bikeHeadlightSpot.target,
      this.bikeHeadlightCoreSpot,
      this.bikeHeadlightCoreSpot.target,
      this.bikeHeadlightCone,
      this.bikeHeadlightSprite
    );
    this.heroRig.frontFork.add(this.bikeHeadlightGroup);
    this.syncHeadlightForBike();

    const roadLightCount = this.isMobileGpu ? 1 : 8;
    const roadLightDist = this.isMobileGpu ? 26 : 34;
    for (let i = 0; i < roadLightCount; i++) {
      const pl = new THREE.PointLight(0xffd28e, 0, roadLightDist, 1.35);
      pl.castShadow = false;
      pl.visible = false;
      this.scene.add(pl);
      this.roadLightPool.push(pl);
    }

    this.applyEnvironmentTheme(this.environmentPreset);

    this.slapperRig = buildSlapper();
    this.slapperRig.group.visible = false;
    this.scene.add(this.slapperRig.group);

    // Animated Fuel Hose (2 curved cylinder segments from pump nozzle to bike tank)
    this.fuelHoseGroup = new THREE.Group();
    const hoseMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    const hoseGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    hoseGeo.translate(0, 0.5, 0);
    this.hoseSegA = new THREE.Mesh(hoseGeo, hoseMat);
    this.hoseSegB = new THREE.Mesh(hoseGeo, hoseMat);
    this.fuelHoseGroup.add(this.hoseSegA, this.hoseSegB);
    this.fuelHoseGroup.visible = false;
    this.scene.add(this.fuelHoseGroup);

    this.initTrafficPools();
    this.applyTrafficDensity();
    this.initPoliceUnits();
    this.initPedestrians();
    this.initPickups();
    this.initParticleAndDebrisPools();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlurAutoPause);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleFirstGesture, { passive: true });
    // iOS Safari requires touchstart or click (not pointerdown) for audio unlock.
    window.addEventListener('touchstart', this.handleFirstGesture, { passive: true });

    this.audio.setMusicMode('menu');
    this.camera.position.set(this.playerX + 5.2, 2.55, this.playerZ + 6.8);
    _lookTarget.set(this.playerX - 3.6, 2.25, this.playerZ - 10);
    this.camera.lookAt(_lookTarget);
    this.world.updateAroundPlayer(this.playerZ, 0, this.playerX, true);
    this.emitHud();

    this.lastTimeMs = performance.now();
    this.startLoop();
  }

  private handleFirstGesture = (): void => {
    this.audio.unlock();
  };

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.BEST_SCORE_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(GAME_CONFIG.BEST_SCORE_STORAGE_KEY, String(Math.floor(value)));
    } catch {
      // Ignore
    }
  }

  private loadTopScores(): number[] {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.TOP_SCORES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0))
        .filter((v) => v > 0)
        .sort((a, b) => b - a)
        .slice(0, 5);
    } catch {
      return [];
    }
  }

  private saveTopScores(): void {
    try {
      localStorage.setItem(GAME_CONFIG.TOP_SCORES_STORAGE_KEY, JSON.stringify(this.topScores));
    } catch {
      // Ignore
    }
  }

  private clearLegacyProgressionStorage(): void {
    try {
      localStorage.removeItem('hero_rastar_raja_bank_v1');
      localStorage.removeItem('hero_rastar_raja_unlocked_bikes_v1');
      localStorage.removeItem('hero_rastar_raja_bike_progression_version');
      localStorage.removeItem('hero_rastar_raja_unlocked_jerseys_v1');
      localStorage.removeItem('hero_rastar_raja_equipped_jersey_v1');
      localStorage.removeItem('hero_rastar_raja_equipped_bike_v1');
    } catch {
      // Storage may be unavailable.
    }
  }

  private getActiveBikeSpec(): BikeSpec {
    return BIKE_SPECS[this.equippedBikeId];
  }

  private getFuelPercent(): number {
    const cap = this.getActiveBikeSpec().fuelCapacity;
    return THREE.MathUtils.clamp((this.fuelAmount / cap) * 100, 0, 100);
  }

  private syncHeadlightForBike(): void {
    const beamHex =
      this.equippedBikeId === 'karizma_210'
        ? 0xfef9c3
        : this.equippedBikeId === 'thriller_160r'
          ? 0xf2ffe0
          : this.equippedBikeId === 'xtreme_160r'
            ? 0xfff8eb
            : 0xfff0cc;
    this.bikeHeadlightSpot.color.setHex(beamHex);
    this.bikeHeadlightCoreSpot.color.setHex(this.equippedBikeId === 'karizma_210' ? 0xffffff : 0xfff7e2);
    (this.bikeHeadlightCone.material as THREE.MeshBasicMaterial).color.setHex(beamHex);
    (this.bikeHeadlightSprite.material as THREE.SpriteMaterial).color.setHex(beamHex);
  }

  private equipBikeModel(bikeId: BikeTierId): void {
    if (this.bikeHeadlightGroup.parent) {
      this.bikeHeadlightGroup.parent.remove(this.bikeHeadlightGroup);
    }
    if (this.heroRig.group.parent) {
      this.scene.remove(this.heroRig.group);
    }
    this.heroRig.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });

    this.equippedBikeId = bikeId;
    this.equippedJerseyId = BIKE_SPECS[bikeId].jerseyId;
    this.heroRig = buildHeroMotorcycle(this.textures, bikeId, this.equippedJerseyId, this.bikeColor);
    this.heroRig.group.position.set(this.playerX, 0, this.playerZ);
    this.heroRig.group.rotation.set(0, this.playerYaw, 0);
    this.heroRig.frontFork.add(this.bikeHeadlightGroup);
    this.syncHeadlightForBike();
    this.applyEnvironmentTheme(this.environmentPreset);
    this.scene.add(this.heroRig.group);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private loadEnvironmentPreset(): EnvironmentPresetId {
    try {
      const saved = localStorage.getItem(ENV_STORAGE_KEY);
      if (saved === 'morning' || saved === 'afternoon' || saved === 'sunset' || saved === 'night') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'sunset';
  }

  private loadBikeColor(): BikeColor {
    try {
      const saved = localStorage.getItem(BIKE_COLOR_STORAGE_KEY);
      if (saved === 'black' || saved === 'red' || saved === 'ash') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'black';
  }

  public getBikeColor(): BikeColor {
    return this.bikeColor;
  }

  public setBikeColor(color: BikeColor): void {
    if (this.bikeColor === color) return;
    this.bikeColor = color;
    try {
      localStorage.setItem(BIKE_COLOR_STORAGE_KEY, color);
    } catch {
      // Ignore
    }
    this.equipBikeModel(this.equippedBikeId);
    this.emitHud();
  }

  public getEnvironmentPreset(): EnvironmentPresetId {
    return this.environmentPreset;
  }

  public setEnvironmentPreset(preset: EnvironmentPresetId): void {
    this.environmentPreset = preset;
    try {
      localStorage.setItem(ENV_STORAGE_KEY, preset);
    } catch {
      // Ignore
    }
    this.applyEnvironmentTheme(preset);
    this.applyTrafficDensity();
    const meta = ENVIRONMENT_PRESETS.find((p) => p.id === preset);
    if (meta) {
      this.pushPopup(`পরিবেশ: ${meta.labelBn}`, meta.labelEn, 'bonus');
    }
    this.emitHud();
  }

  /**
   * Called from the Play popup. 'traffic' benches every traffic vehicle and
   * disables all police activity; 'police' restores the full game.
   */
  public setPlayMode(mode: PlayMode): void {
    if (this.playMode === mode) return;
    this.playMode = mode;
    this.applyTrafficDensity();

    if (mode === 'traffic') {
      this.policeHeat = 0;
      this.police10Announced = false;
      this.heli30Announced = false;
      this.prevWantedLevel = 0;
      this.anyPoliceInSight = false;
      this.policeVoiceTimer = 0;
      for (const u of this.policeUnits) {
        u.active = false;
        u.rig.group.visible = false;
      }
      if (this.heliInitialized) this.policeHeli.group.visible = false;
      this.audio.setPoliceSirenActive(false);
      this.audio.setHelicopterSoundActive(false);
    }
    this.emitHud();
  }

  public getPlayMode(): PlayMode {
    return this.playMode;
  }

  public cycleEnvironmentPreset(): EnvironmentPresetId {
    const idx = ENVIRONMENT_PRESETS.findIndex((p) => p.id === this.environmentPreset);
    const next = ENVIRONMENT_PRESETS[(idx + 1) % ENVIRONMENT_PRESETS.length].id;
    this.setEnvironmentPreset(next);
    return next;
  }

  private applyEnvironmentTheme(preset: EnvironmentPresetId): void {
    const cfg = ENV_THEMES[preset];
    this.renderer.toneMappingExposure = cfg.exposure;
    this.scene.environmentIntensity = cfg.envIntensity;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(cfg.fogHex);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(cfg.fogHex);
      this.scene.fog.density = cfg.fogDensity;
    }

    this.hemiLight.color.setHex(cfg.hemiSkyHex);
    this.hemiLight.groundColor.setHex(cfg.hemiGroundHex);
    this.hemiLight.intensity = cfg.hemiIntensity;

    this.sunLight.color.setHex(cfg.sunHex);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunOffset.set(cfg.sunOffset[0], cfg.sunOffset[1], cfg.sunOffset[2]);

    this.rimLight.color.setHex(cfg.rimHex);
    this.rimLight.intensity = cfg.rimIntensity;

    const gMat = this.world.groundPlane.material as THREE.MeshStandardMaterial;
    if (gMat && gMat.color) {
      gMat.color.setHex(cfg.groundHex);
    }

    const headOn = cfg.headlightIntensity > 0;
    this.bikeHeadlightSpot.intensity =
      this.isMobileGpu && headOn ? cfg.headlightIntensity * 1.25 : cfg.headlightIntensity;
    this.bikeHeadlightCoreSpot.intensity = !this.isMobileGpu && headOn ? cfg.headlightIntensity * 1.25 : 0;
    this.bikeHeadlightCoreSpot.visible = !this.isMobileGpu && headOn;
    this.bikeHeadlightCone.visible = headOn;
    (this.bikeHeadlightCone.material as THREE.MeshBasicMaterial).opacity = preset === 'night' ? 0.14 : 0.055;
    (this.bikeHeadlightSprite.material as THREE.SpriteMaterial).opacity =
      preset === 'night' ? 0.56 : preset === 'sunset' ? 0.34 : 0.1;
    this.heroRig.headlightLensMat.emissiveIntensity =
      preset === 'night' ? 2.8 : preset === 'sunset' ? 1.85 : 0.65;

    if (this.bloomPass) {
      this.bloomPass.strength = cfg.bloomStrength;
    }

    this.roadLightBaseIntensity = preset === 'night' ? 38 : preset === 'sunset' ? 14 : 0;
    this.updateRoadLights();

    this.world.applyThemeVisuals(preset);
    this.redrawSkyDome(cfg, preset);
    this.updateSkyEnvironmentIBL(cfg, preset);
  }

  /**
   * Moves surplus traffic in/out of a reserve so the active count matches the
   * time of day. Benched vehicles are removed from `traffic` entirely, so they
   * cannot be hit, followed, or counted toward the titan cap. Reactivated ones
   * are re-spawned ahead of the rider by recycleVehicle().
   */
  private applyTrafficDensity(): void {
    const all = [...this.traffic, ...this.trafficReserve];
    if (all.length === 0) return;

    // Empty-road mode benches every vehicle so there is nothing to smash and
    // no traffic to trigger police attention.
    const target =
      this.playMode === 'traffic'
        ? 0
        : THREE.MathUtils.clamp(
            Math.round(all.length * ENV_THEMES[this.environmentPreset].trafficDensity),
            12,
            all.length
          );

    // Stable pseudo-random order spreads the active subset across artery and
    // city lanes (and vehicle types) instead of benching whole groups.
    all.sort((a, b) => ((a.id * 2654435761) >>> 0) - ((b.id * 2654435761) >>> 0));

    const active = all.slice(0, target);
    const benched = all.slice(target);
    const wasActive = new Set(this.traffic);

    for (const t of benched) t.rig.group.visible = false;
    for (const t of active) {
      if (!wasActive.has(t)) this.recycleVehicle(t);
      t.rig.group.visible = true;
    }
    this.traffic = active;
    this.trafficReserve = benched;
  }

  private updateRoadLights(): void {
    const baseIntensity = this.roadLightBaseIntensity;
    if (baseIntensity <= 0) {
      for (let i = 0; i < this.roadLightPool.length; i++) {
        const pl = this.roadLightPool[i];
        pl.intensity = 0;
        pl.visible = false;
      }
      return;
    }

    const nodes = this.world.lampLightNodes;
    const count = this.roadLightPool.length;
    const bestDist = this.roadLightBestDist;
    const bestIdx = this.roadLightBestIdx;
    for (let k = 0; k < count; k++) {
      bestDist[k] = Infinity;
      bestIdx[k] = -1;
    }

    const focusX = this.playerX - Math.sin(this.playerYaw) * 14;
    const focusY = this.playerY + 6.0;
    const focusZ = this.playerZ - Math.cos(this.playerYaw) * 14;
    const lightScanRange = this.isMobileGpu ? 68 : 95;

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const dx = n.x - focusX;
      const dz = n.z - focusZ;
      if (dx > lightScanRange || dx < -lightScanRange || dz > lightScanRange || dz < -lightScanRange) continue;
      const dy = n.y - focusY;
      const d2 = dx * dx + dz * dz + dy * dy * 3.0;
      if (d2 >= bestDist[count - 1]) continue;

      let insertAt = count - 1;
      while (insertAt > 0 && d2 < bestDist[insertAt - 1]) {
        bestDist[insertAt] = bestDist[insertAt - 1];
        bestIdx[insertAt] = bestIdx[insertAt - 1];
        insertAt--;
      }
      bestDist[insertAt] = d2;
      bestIdx[insertAt] = i;
    }

    for (let k = 0; k < count; k++) {
      const idx = bestIdx[k];
      const pl = this.roadLightPool[k];
      if (idx >= 0) {
        const node = nodes[idx];
        pl.visible = true;
        pl.position.set(node.x, node.y - 0.45, node.z);
        const fade = THREE.MathUtils.clamp(1 - Math.max(0, Math.sqrt(bestDist[k]) - 72) / 23, 0, 1);
        pl.intensity = baseIntensity * fade;
      } else {
        pl.visible = false;
        pl.intensity = 0;
      }
    }
  }

  private updateSkyEnvironmentIBL(cfg: EnvironmentThemeConfig, preset: EnvironmentPresetId): void {
    let cached = this.envTargets.get(preset);
    if (!cached) {
      const probeScene = new THREE.Scene();
      const skyProbeGeo = new THREE.SphereGeometry(20, 24, 16);
      const skyProbeMat = new THREE.MeshBasicMaterial({
        map: this.skyTex,
        side: THREE.BackSide,
      });
      const skyProbe = new THREE.Mesh(skyProbeGeo, skyProbeMat);
      probeScene.add(skyProbe);

      // Ground bounce disc + bright directional key card for crisp vehicle/water speculars
      const groundGeo = new THREE.CircleGeometry(18, 24);
      groundGeo.rotateX(-Math.PI / 2);
      const groundMat = new THREE.MeshBasicMaterial({ color: cfg.hemiGroundHex });
      const groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.position.y = -2.2;
      probeScene.add(groundMesh);

      const sunCardGeo = new THREE.CircleGeometry(2.6, 16);
      const sunCardMat = new THREE.MeshBasicMaterial({ color: cfg.sunHex });
      const sunCard = new THREE.Mesh(sunCardGeo, sunCardMat);
      sunCard.position.set(cfg.sunOffset[0], cfg.sunOffset[1], cfg.sunOffset[2]).normalize().multiplyScalar(12);
      sunCard.lookAt(0, 0, 0);
      probeScene.add(sunCard);

      cached = this.pmremGenerator.fromScene(probeScene, 0.035);
      this.envTargets.set(preset, cached);

      skyProbeGeo.dispose();
      skyProbeMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      sunCardGeo.dispose();
      sunCardMat.dispose();
    }
    this.scene.environment = cached.texture;
  }

  private redrawSkyDome(cfg: EnvironmentThemeConfig, preset: EnvironmentPresetId): void {
    const ctx = this.skyCtx;
    const w = this.skyCanvas.width;
    const h = this.skyCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, cfg.skyTop);
    grad.addColorStop(0.2, cfg.skyUpperMid);
    grad.addColorStop(0.38, cfg.skyMid);
    grad.addColorStop(0.5, cfg.skyHorizon);
    grad.addColorStop(0.6, cfg.skyLowerBounce);
    grad.addColorStop(1.0, cfg.skyLowerBounce);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (cfg.starAlpha > 0) {
      for (let i = 0; i < 240; i++) {
        const sx = (i * 251 + 43) % w;
        const sy = (i * 113 + 19) % Math.floor(h * 0.38);
        const r = i % 7 === 0 ? 2.2 : i % 3 === 0 ? 1.5 : 1.0;
        const alpha = cfg.starAlpha * (0.45 + ((i * 37) % 55) / 100);
        ctx.fillStyle = i % 9 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
        ctx.fillRect(sx, sy, r, r);
      }
    }

    // Align glowing Sun / Moon Disc directly with cfg.sunOffset spherical angle
    const [ox, oy, oz] = cfg.sunOffset;
    const oLen = Math.hypot(ox, oy, oz) || 1;
    let phi = Math.atan2(oz, -ox);
    if (phi < 0) phi += Math.PI * 2;
    const theta = Math.acos(THREE.MathUtils.clamp(oy / oLen, -1, 1));
    const baseDiscX = (phi / (Math.PI * 2)) * w;
    const discY = (theta / Math.PI) * h;

    const wideHaloR = preset === 'sunset' ? 280 : 190;
    const haloR = preset === 'sunset' ? 120 : 84;
    const discR = preset === 'sunset' ? 28 : 19;

    for (const dxOff of [-w, 0, w]) {
      const discX = baseDiscX + dxOff;
      if (discX + wideHaloR < 0 || discX - wideHaloR > w) continue;

      const wideHalo = ctx.createRadialGradient(discX, discY, 14, discX, discY, wideHaloR);
      wideHalo.addColorStop(0, cfg.sunHalo);
      wideHalo.addColorStop(0.35, cfg.sunHalo);
      wideHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wideHalo;
      ctx.fillRect(discX - wideHaloR, discY - wideHaloR, wideHaloR * 2, wideHaloR * 2);

      const halo = ctx.createRadialGradient(discX, discY, 8, discX, discY, haloR);
      halo.addColorStop(0, cfg.sunDisc);
      halo.addColorStop(0.32, cfg.sunHalo);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(discX - haloR, discY - haloR, haloR * 2, haloR * 2);

      ctx.fillStyle = cfg.sunDisc;
      ctx.beginPath();
      ctx.arc(discX, discY, discR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Volumetric-style GTA 6 Tropical Cumulus Banks (dark top + warm golden/pink sunlit underside)
    const drawCumulusCluster = (cx: number, cy: number, scaleX: number, scaleY: number) => {
      const puffs = 5;
      for (let p = 0; p < puffs; p++) {
        const px = cx + (p - 2) * 34 * scaleX;
        const py = cy - Math.sin((p / (puffs - 1)) * Math.PI) * 18 * scaleY;
        const rx = (46 + (p % 2) * 16) * scaleX;
        const ry = (18 + (p % 3) * 8) * scaleY;

        ctx.fillStyle = cfg.cloudTop;
        ctx.beginPath();
        ctx.ellipse(px, py - ry * 0.25, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = cfg.cloudLit;
        ctx.beginPath();
        ctx.ellipse(px, py + ry * 0.28, rx * 0.92, ry * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    for (let i = 0; i < 12; i++) {
      const cx = ((i * 192 + 60) % (w - 100)) + 50;
      const cy = h * (0.24 + (i % 4) * 0.058);
      drawCumulusCluster(cx, cy, 0.85 + (i % 3) * 0.35, 0.72 + (i % 2) * 0.32);
    }

    // High-altitude wispy tropical cirrus streaks catching twilight light
    ctx.fillStyle = cfg.cloudLit;
    for (let i = 0; i < 18; i++) {
      const cx = ((i * 138 + 30) % (w - 140)) + 70;
      const cy = h * (0.14 + (i % 6) * 0.045);
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90 + (i % 4) * 35, 5 + (i % 3) * 3, -0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    this.skyTex.needsUpdate = true;
  }

  private addPoints(pts: number): void {
    if (pts <= 0) return;
    this.score += pts;
  }

  private spawnTrafficSlot(
    entity: TrafficEntity,
    kind: VehicleKind,
    zPos: number,
    xPos: number,
    yaw: number,
    deckHint?: { deckId: string; prevY: number }
  ): void {
    const spec = VEHICLE_SPECS[kind];
    const dirX = -Math.sin(yaw);
    const dirZ = -Math.cos(yaw);
    const deckLockHint =
      deckHint?.deckId ??
      (entity.kurilPhase.startsWith('eb_')
        ? 'flyover_kuril_eb'
        : entity.kurilPhase.startsWith('wb_')
          ? 'flyover_kuril_wb'
          : null);
    const prevYHint =
      deckHint?.prevY ??
      (entity.kurilPhase === 'eb_arc'
        ? 10.6
        : entity.kurilPhase === 'wb_arc'
          ? 5.2
          : deckLockHint
            ? 4.0
            : 0);
    const surf = sampleDhakaSurface(xPos, zPos, prevYHint, dirX, dirZ, deckLockHint);

    const prevRig = entity.rig as TrafficModelRig | null;
    const prevKind = entity.kind;
    entity.kind = kind;
    entity.x = xPos;
    entity.y = surf.groundY;
    entity.z = zPos;
    entity.yaw = yaw;
    entity.dirX = dirX;
    entity.dirZ = dirZ;
    entity.deckId = surf.deckId;
    entity.baseSpeed =
      (spec.minSpeed + Math.random() * (spec.maxSpeed - spec.minSpeed)) * GAME_CONFIG.TRAFFIC_SPEED_BOOST;
    entity.currentSpeed = entity.baseSpeed;
    entity.targetSpeed = entity.baseSpeed;
    entity.wrecked = false;
    entity.frozen = false;
    entity.nearMissedThisPass = false;
    entity.hitCooldown = 0;
    entity.turnCooldown = 0;

    let rig: TrafficModelRig;
    if (prevRig && prevKind === kind) {
      for (const w of prevRig.wheels) w.rotation.x = 0;
      rig = prevRig;
    } else {
      if (prevRig) {
        if (prevRig.group.parent) {
          this.scene.remove(prevRig.group);
        }
        for (const w of prevRig.wheels) w.rotation.x = 0;
        let pool = this.trafficRigPool.get(prevKind);
        if (!pool) {
          pool = [];
          this.trafficRigPool.set(prevKind, pool);
        }
        if (pool.length < 6) {
          pool.push(prevRig);
        } else {
          disposeTrafficRig(prevRig);
        }
      }
      const kindPool = this.trafficRigPool.get(kind);
      const pooledRig = kindPool && kindPool.length > 0 ? kindPool.pop()! : null;
      rig = pooledRig ?? buildTrafficVehicle(kind, this.textures, entity.id + Math.floor(Math.random() * 7));
    }

    rig.group.visible = true;
    rig.group.scale.setScalar(0.58);
    rig.group.rotation.order = 'YXZ';
    rig.group.rotation.set(surf.pitchRad, yaw, 0);
    rig.group.position.set(xPos, surf.groundY, zPos);
    if (rig.group.parent !== this.scene) {
      this.scene.add(rig.group);
    }
    entity.rig = rig;
  }

  private setupInitialArterySlot(
    i: number,
    kind: VehicleKind
  ): {
    laneIdx: number;
    laneX: number;
    z: number;
    yaw: number;
    routeTag: TrafficRouteTag;
    kurilPhase: KurilRampPhase;
    arcAngle: number;
  } {
    let laneIdx =
      i === 0 || i === 1
        ? 0
        : i === 2 || i === 3
          ? 1
          : i === 4
            ? 2
            : pickArteryLaneForKind(kind);
    let laneX = GAME_CONFIG.ARTERY_LANES[laneIdx];
    let z =
      i === 0
        ? -38
        : i === 1
          ? -50
          : i === 2
            ? -66
            : i === 3
              ? -88
              : i === 4
                ? -152
                : i >= 22 && i <= 25
                  ? -910 - (i - 22) * 44
                  : -((i * 42 + 44) % 1090);
    let yaw = laneX > 0 ? Math.PI : 0;
    let routeTag: TrafficRouteTag = 'METRO_LOCAL';
    let kurilPhase: KurilRampPhase = 'none';
    let arcAngle = 0;

    if (i >= 22 && i <= 25) {
      laneIdx = i % 2 === 0 ? 1 : 0;
      laneX = GAME_CONFIG.ARTERY_LANES[laneIdx];
      yaw = 0;
    } else if (i >= 26 && i <= 30) {
      // Pre-seed Tejgaon Link Road (z = -1120, x = 22..120) — Keep-Left: Eastbound North (-1124.5), Westbound South (-1115.5)
      const slot = i - 26;
      const goEast = slot % 3 !== 0;
      laneX = 22 + slot * 22;
      z = goEast ? -1124.5 : -1115.5;
      yaw = goEast ? -Math.PI / 2 : Math.PI / 2;
    } else if (i >= 31 && i <= 35) {
      // Dedicated straight-through Uttara vehicles (straight outer NB lane 132.6; inner SB lane 143.25)
      const slot = i - 31;
      routeTag = 'SPINE_TO_UTTARA';
      const goNorth = slot < 4;
      laneIdx = goNorth ? 0 : 2;
      z = goNorth ? -2580 - slot * 210 : -3180;
      laneX = CORRIDOR_CONFIG.SPINE_LANES[laneIdx];
      yaw = goNorth ? 0 : Math.PI;
    } else if (i >= 36) {
      // Dedicated Kuril Flyover -> 300ft vehicles (Upper 10.6m Eastbound off Mohakhali->Uttara & Lower 5.2m Westbound onto Uttara->Mohakhali)
      const slot = i - 36;
      routeTag = 'KURIL_RAMP_TO_300FT';
      laneIdx = 1;
      if (slot === 0) {
        laneX = 136.75;
        z = -2692;
        yaw = 0;
      } else if (slot === 1) {
        laneX = 136.75;
        z = -2765;
        yaw = 0;
        kurilPhase = 'eb_ramp_up';
      } else if (slot === 2) {
        arcAngle = Math.PI * 0.78;
        laneX = 240.5 + 103.75 * Math.cos(arcAngle);
        z = -2826.75 - 103.75 * Math.sin(arcAngle);
        yaw = Math.atan2(-Math.sin(arcAngle), -Math.cos(arcAngle));
        kurilPhase = 'eb_arc';
      } else if (slot === 3) {
        laneX = 330.0;
        z = -2930.5;
        yaw = -Math.PI / 2;
        kurilPhase = 'eb_ramp_down';
      } else if (slot === 4) {
        laneX = 480.0;
        z = -2930.5;
        yaw = -Math.PI / 2;
      } else {
        arcAngle = -Math.PI * 0.72;
        laneX = 212.0 + 62.5 * Math.cos(arcAngle);
        z = -2847.0 + 62.5 * Math.sin(arcAngle);
        yaw = Math.atan2(-Math.sin(arcAngle), Math.cos(arcAngle));
        kurilPhase = 'wb_arc';
      }
    }

    return { laneIdx, laneX, z, yaw, routeTag, kurilPhase, arcAngle };
  }

  private initTrafficPools(): void {
    const smashRank = this.getActiveBikeSpec().smashRank;
    for (let i = 0; i < GAME_CONFIG.ARTERY_TRAFFIC_COUNT; i++) {
      const kind: VehicleKind =
        i === 0
          ? 'cycle'
          : i === 1
            ? 'rickshaw'
            : i === 2
              ? 'cng'
              : i === 3
                ? 'bus_nitol_staff'
                : i === 4
                  ? 'bus_nitol'
                  : i === 5
                    ? 'covered_van'
                    : i === 6
                      ? 'bus_double_decker'
                      : i === 7
                        ? 'suv_prado'
                        : i === 8
                          ? 'cement_mixer'
                          : i === 9
                            ? 'oil_tanker'
                            : i === 10
                              ? 'fire_truck'
                              : pickWeightedKind(false, smashRank);

      const slot = this.setupInitialArterySlot(i, kind);
      const entity: TrafficEntity = {
        id: i,
        isCityVehicle: false,
        routeTag: slot.routeTag,
        kurilPhase: slot.kurilPhase,
        arcAngle: slot.arcAngle,
        kind,
        rig: null as unknown as TrafficModelRig,
        x: slot.laneX,
        y: 0,
        z: slot.z,
        yaw: slot.yaw,
        dirX: -Math.sin(slot.yaw),
        dirZ: -Math.cos(slot.yaw),
        laneIdx: slot.laneIdx,
        baseSpeed: 12,
        currentSpeed: 12,
        targetSpeed: 12,
        frozen: false,
        wrecked: false,
        wreckTimer: 0,
        nearMissedThisPass: false,
        hitCooldown: 0,
        lookaheadTimer: (i % 5) * 0.04,
        turnCooldown: 0,
        deckId: null,
      };
      this.spawnTrafficSlot(entity, kind, slot.z, slot.laneX, slot.yaw);
      this.traffic.push(entity);
    }

    for (let i = 0; i < GAME_CONFIG.CITY_TRAFFIC_COUNT; i++) {
      const laneIdx = i % this.world.cityLanes.length;
      const lane = this.world.cityLanes[laneIdx];
      const kind =
        i === 0 ? 'rickshaw' : i === 1 ? 'cycle' : i === 2 ? 'cng' : pickWeightedKind(true);
      const { x, z, yaw } = this.sampleCityLanePoint(lane, (i * 0.37) % 1);
      const entity: TrafficEntity = {
        id: 100 + i,
        isCityVehicle: true,
        routeTag: 'METRO_LOCAL',
        kurilPhase: 'none',
        arcAngle: 0,
        kind,
        rig: null as unknown as TrafficModelRig,
        x,
        y: 0,
        z,
        yaw,
        dirX: -Math.sin(yaw),
        dirZ: -Math.cos(yaw),
        laneIdx,
        baseSpeed: 6.5 + Math.random() * 4,
        currentSpeed: 7,
        targetSpeed: 7,
        frozen: false,
        wrecked: false,
        wreckTimer: 0,
        nearMissedThisPass: false,
        hitCooldown: 0,
        lookaheadTimer: (i % 5) * 0.05,
        turnCooldown: 0,
        deckId: null,
      };
      this.spawnTrafficSlot(entity, kind, z, x, yaw);
      entity.baseSpeed = Math.min(entity.baseSpeed, 10.5);
      entity.currentSpeed = entity.baseSpeed;
      this.traffic.push(entity);
    }
  }

  private initPoliceUnits(): void {
    const configs: Array<{ kind: 'police'; trail: number; laneSide: -1 | 0 | 1 }> = [
      { kind: 'police', trail: 3.4, laneSide: -1 },
      { kind: 'police', trail: 5.2, laneSide: 1 },
      { kind: 'police', trail: 7.4, laneSide: -1 },
    ];
    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const rig = buildPoliceBikeRig(this.textures, i);
      rig.group.scale.setScalar(0.68);
      rig.group.rotation.order = 'YXZ';
      rig.group.visible = false;
      this.scene.add(rig.group);
      this.policeUnits.push({
        id: i,
        kind: cfg.kind,
        rig,
        active: false,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        roll: 0,
        dirX: 0,
        dirZ: -1,
        speed: 0,
        latSpeed: 0,
        targetLaneCoord: 0,
        laneChangeCooldown: 0,
        deckId: null,
        hitCooldown: 0,
        respawnTimer: 0,
        preferredTrailDist: cfg.trail,
        preferredLaneSide: cfg.laneSide,
        strobePhase: i * 1.1,
      });
    }

    this.policeHeli = buildPoliceHelicopter(this.textures);
    this.policeHeli.group.scale.setScalar(1.05);
    this.policeHeli.group.rotation.order = 'YXZ';
    this.heliX = this.playerX - 2;
    this.heliY = 14.4;
    this.heliZ = this.playerZ - 38;
    this.policeHeli.group.position.set(this.heliX, this.heliY, this.heliZ);
    this.policeHeli.group.visible = false;
    this.scene.add(this.policeHeli.group);
    this.heliInitialized = true;

    this.policeArrestSquad = buildPoliceArrestSquad(this.textures);
    this.policeArrestSquad.group.visible = false;
    this.scene.add(this.policeArrestSquad.group);
  }

  private sampleCityLanePoint(lane: CityLane, tNorm: number): { x: number; z: number; yaw: number } {
    if (lane.axis === 'NS') {
      const z = lane.minRange + tNorm * (lane.maxRange - lane.minRange);
      const yaw = lane.dir < 0 ? 0 : Math.PI;
      return { x: lane.fixedCoord, z, yaw };
    } else {
      // Spawn E-W cross-street vehicles cleanly outside the [-16, +16] main artery junction box
      let x = lane.minRange + tNorm * (lane.maxRange - lane.minRange);
      if (Math.abs(x) < 17) {
        x = x < 0 ? -24 : 24;
      }
      // +X East = yaw -PI/2; -X West = yaw +PI/2
      const yaw = lane.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      return { x, z: lane.fixedCoord, yaw };
    }
  }

  private initPedestrians(): void {
    const shirtPalette = [0xe11d48, 0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0xf59e0b];

    // Crosswalk pedestrians at intersections
    GAME_CONFIG.INTERSECTION_Z_POSITIONS.forEach((iz, idx) => {
      for (let k = 0; k < 3; k++) {
        const rig = buildPedestrian(shirtPalette[(idx * 3 + k) % shirtPalette.length]);
        const dir = k % 2 === 0 ? 1 : -1;
        const startX = dir > 0 ? -10.5 : 10.5;
        const pz = iz + (k === 0 ? -8.2 : k === 1 ? 8.2 : -8.5);
        rig.group.position.set(startX, 0.02, pz);
        this.scene.add(rig.group);
        this.pedestrians.push({
          rig,
          x: startX,
          z: pz,
          baseZ: pz,
          homeX: startX,
          isCrosswalk: true,
          dir,
          walkSpeed: 2.0 + k * 0.35,
          walkPhase: idx + k * 1.4,
          mode: 'crossing',
          angerTimer: 0,
          knockTimer: 0,
          knockVx: 0,
          knockVy: 0,
          knockVz: 0,
        });
      }
    });

    // Sidewalk pedestrians along Metro & Spine + Neela Market
    for (let i = 0; i < 24; i++) {
      const rig = buildPedestrian(shirtPalette[(i + 2) % shirtPalette.length], 0x334155);
      const side = i % 2 === 0 ? -1 : 1;
      let x = 0;
      let pz = 0;
      if (i >= 18) {
        // Neela Market & Bikers Rest Room (300ft South/North edges)
        x = CORRIDOR_CONFIG.NEELA_MARKET_X + (i - 20.5) * 14;
        pz = CORRIDOR_CONFIG.EXPRESSWAY_Z + (side > 0 ? 19.2 : -19.2);
      } else if (i >= 12) {
        // Tejgaon / Mohakhali / Banani / Uttara Spine sidewalks
        x = CORRIDOR_CONFIG.SPINE_X + side * (CORRIDOR_CONFIG.SPINE_HALF_WIDTH + 1.5);
        pz = -1260 - (i - 12) * 380;
      } else {
        // Metro artery & downtown avenues
        x =
          i >= 9
            ? side * 56.5
            : i >= 6
              ? side * 28.5
              : side * (GAME_CONFIG.ARTERY_HALF_WIDTH + 1.5);
        pz = -((i * 75 + 24) % 1020);
      }
      rig.group.position.set(x, 0.14, pz);
      this.scene.add(rig.group);
      this.pedestrians.push({
        rig,
        x,
        z: pz,
        baseZ: pz,
        homeX: x,
        isCrosswalk: false,
        dir: i % 2 === 0 ? 1 : -1,
        walkSpeed: 1.55,
        walkPhase: i * 0.8,
        mode: 'sidewalk',
        angerTimer: 0,
        knockTimer: 0,
        knockVx: 0,
        knockVy: 0,
        knockVz: 0,
      });
    }
  }

  private samplePickupLocation(slotIdx: number): { x: number; y: number; z: number } {
    // Place pickups ahead of the player's current corridor so every district stays rich
    if (this.playerX > 165) {
      const lanesZ = [...CORRIDOR_CONFIG.EXPRESSWAY_OUTBOUND_LANES_Z, ...CORRIDOR_CONFIG.EXPRESSWAY_INBOUND_LANES_Z];
      const z = lanesZ[slotIdx % lanesZ.length];
      const x = THREE.MathUtils.clamp(
        this.playerX + (slotIdx % 2 === 0 ? 1 : -1) * (35 + (slotIdx * 23) % 190),
        220,
        2190
      );
      return { x, y: 0, z };
    }
    if (this.playerX >= 12 && this.playerX < 100 && Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 60) {
      const x = THREE.MathUtils.clamp(20 + ((slotIdx * 19) % 110), 16, 130);
      const z = slotIdx % 2 === 0 ? -1115.5 : -1124.5;
      return { x, y: 0, z };
    }
    if (this.playerX >= 100 && this.playerX <= 165) {
      let x = CORRIDOR_CONFIG.SPINE_LANES[slotIdx % CORRIDOR_CONFIG.SPINE_LANES.length];
      const z = THREE.MathUtils.clamp(
        this.playerZ - 25 - ((slotIdx * 34) % 240),
        CORRIDOR_CONFIG.SPINE_MIN_Z + 30,
        CORRIDOR_CONFIG.SPINE_MAX_Z - 20
      );
      let y = 0;
      for (const f of SPINE_STRAIGHT_FLYOVERS) {
        if (z <= f.startZ && z >= f.endZ) {
          const deckY = evalStraightZFlyover(x, z, CORRIDOR_CONFIG.SPINE_X, 4.65, f.startZ, f.rampLen, f.endZ, f.peakY);
          if (deckY !== null) {
            y = deckY;
          }
          break;
        }
      }
      if (z <= -2705 && z >= -2855 && Math.abs(x - 136.75) < 1.5) {
        x = 132.6;
      }
      return { x, y, z };
    }
    const roadXs = [
      ...GAME_CONFIG.ARTERY_LANES,
      GAME_CONFIG.AVENUE_LEFT_INNER_X - 2.2,
      GAME_CONFIG.AVENUE_RIGHT_INNER_X + 2.2,
      GAME_CONFIG.AVENUE_LEFT_OUTER_X - 2.0,
      GAME_CONFIG.AVENUE_RIGHT_OUTER_X + 2.0,
    ];
    const x = roadXs[(slotIdx * 3 + Math.floor(Math.random() * roadXs.length)) % roadXs.length];
    const z = -((slotIdx * 52 + 46 + Math.random() * 14) % 1140);
    return { x, y: 0, z };
  }

  private initPickups(): void {
    const kinds: PickupKind[] = this.fuelSystemEnabled
      ? ['coin', 'coin', 'coin', 'fuel', 'coin', 'nitro']
      : ['coin', 'coin', 'coin', 'nitro', 'coin', 'nitro'];
    for (let i = 0; i < 18; i++) {
      const kind = kinds[i % kinds.length];
      const mesh = buildCollectiblePickup(kind);
      const { x, y, z } = this.samplePickupLocation(i);
      mesh.position.set(x, y + 0.9, z);
      this.scene.add(mesh);
      this.pickups.push({
        id: i,
        kind,
        mesh,
        x,
        y,
        z,
        respawnTimer: 0,
        phase: i * 0.65,
      });
    }
  }

  private initParticleAndDebrisPools(): void {
    const smokeGeo = new THREE.SphereGeometry(0.18, 12, 12);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xd1d5db, transparent: true, opacity: 0.7, depthWrite: false });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, active: false, life: 0, maxLife: 0.5, vx: 0, vy: 0, vz: 0, startScale: 0.4, endScale: 1.5 });
    }

    const debrisGeo = new THREE.BoxGeometry(0.32, 0.22, 0.42);
    const debrisColors = [0xdc2626, 0xfacc15, 0x15803d, 0x1f2937, 0x94a3b8];
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: debrisColors[i % debrisColors.length],
        roughness: 0.5,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(debrisGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.debris.push({ mesh, active: false, life: 0, maxLife: 2.2, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0 });
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    maxLife: number,
    startScale: number,
    endScale: number
  ): void {
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = maxLife;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.startScale = startScale;
        p.endScale = endScale;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(startScale);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(colorHex);
        mat.opacity = 0.6;
        p.mesh.visible = true;
        return;
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle(
        x + (Math.random() - 0.5) * 0.6,
        y + Math.random() * 0.5,
        z + (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.5) * 8,
        2 + Math.random() * 6,
        (Math.random() - 0.5) * 8,
        colorHex,
        0.45 + Math.random() * 0.35,
        0.65,
        0.1
      );
    }
  }

  private spawnDebrisBurst(x: number, y: number, z: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      const d = this.debris[this.debrisCursor];
      this.debrisCursor = (this.debrisCursor + 1) % this.debris.length;
      d.active = true;
      d.life = 0;
      d.maxLife = 1.8 + Math.random() * 0.8;
      d.vx = (Math.random() - 0.5) * 14;
      d.vy = 5 + Math.random() * 6;
      d.vz = (Math.random() - 0.5) * 14;
      d.rx = (Math.random() - 0.5) * 10;
      d.rz = (Math.random() - 0.5) * 10;
      d.mesh.position.set(x + (Math.random() - 0.5) * 0.8, y + 0.4, z + (Math.random() - 0.5) * 0.8);
      d.mesh.rotation.set(0, Math.random() * Math.PI, 0);
      (d.mesh.material as THREE.MeshStandardMaterial).opacity = 1;
      d.mesh.visible = true;
    }
  }

  private pushPopup(title: string, subtitle: string | undefined, tone: EventPopup['tone']): void {
    this.popupSeq += 1;
    this.latestPopup = { id: this.popupSeq, title, subtitle, tone };
    this.popupTimer = 1.45;
  }

  private flashScreen(tone: 'red' | 'amber' | 'green', duration = 0.25): void {
    this.screenFlashTone = tone;
    this.screenFlashTimer = duration;
  }

  public togglePause(): void {
    if (this.gameState !== GameState.PLAYING) return;
    this.gameState = GameState.PAUSE;
    // Drop every held key/touch so resuming never inherits a stuck throttle.
    this.handleWindowBlur();
    this.audio.updateEngine(0, false, false);
    this.audio.setPoliceSirenActive(false);
    this.audio.setHelicopterSoundActive(false);
    this.audio.setMusicPaused(true);
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.gameState !== GameState.PAUSE) return;
    this.motion.recalibrate();
    this.gameState = GameState.PLAYING;
    this.audio.setMusicPaused(false);
    this.audio.updateEngine(
      Math.abs(this.forwardSpeed) * GAME_CONFIG.SPEED_KMH_FACTOR,
      this.wasBoosting,
      true,
      this.getActiveBikeSpec().tier,
      this.input.accelerate
    );
    this.emitHud();
  }

  public returnToMenu(): void {
    console.log('[exit] returnToMenu called, runActive=', this.runActive, 'state=', this.gameState);
    if (this.runActive) {
      const timePlayedSec = Math.max(0, (Date.now() - this.runStartedAt) / 1000);
      endRideSession(timePlayedSec, {
        score: Math.floor(this.score),
        distanceMeters: Math.round(this.distanceMeters),
        wrecksCount: this.wrecksCount,
        pedKnockCount: this.pedKnockCount,
        nearMissCount: this.nearMissCount,
        ruleBreakCount: this.ruleBreakCount,
        collectiblesCount: this.collectiblesCount,
        angerMobCount: 0,
        driftScore: Math.round(this.driftScoreAccum),
        combo: this.combo,
        lapCount: this.lapCount,
        wantedLevel: this.getWantedLevel(),
        gameOverReason: 'Exited to menu',
        bikeId: this.equippedBikeId,
        environmentPreset: this.environmentPreset,
      });
      this.runActive = false;
    }
    this.gameState = GameState.MENU;
    this.heliDropCinematic = false;
    this.heliDropCaught = false;
    this.crashByPolice = false;
    this.arrestHoistTriggered = false;
    this.slapTriggered = false;
    this.policeArrestSquad.group.visible = false;
    this.policeArrestSquad.captiveRider.visible = false;
    this.slapperRig.group.visible = false;
    this.heroRig.riderGroup.visible = true;
    this.audio.setMusicMode('menu');
    this.audio.updateEngine(0, false, false);
    this.emitHud();
  }

  public startGame(): void {
    // If a previous run is still open (e.g. restart from the game-over screen),
    // record it before the state is reset below.
    this.completeRunIfNeeded();
    this.audio.unlock();
    this.audio.resetRideAudio();
    this.audio.setMusicMode('play');
    this.gameState = GameState.PLAYING;
    this.runStartedAt = Date.now();
    this.runActive = true;
    startRideSession(this.equippedBikeId, this.environmentPreset);
    this.playerX = 129.8;
    this.playerY = 0;
    this.playerZ = CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z + 4;
    this.playerYaw = -0.14;
    // Testing phase: keep every bike unlocked and keep the rider's chosen bike
    // across rides. Restore the original per-ride reset when UNLOCK_ALL_BIKES
    // is turned off.
    if (!UNLOCK_ALL_BIKES) {
      this.unlockedBikes = ['glamour_125'];
      if (this.equippedBikeId !== 'glamour_125') this.equipBikeModel('glamour_125');
    }
    this.dismissedAffordableBikeId = null;
    this.forwardSpeed = 6;
    this.lateralSlip = 0;
    this.smoothedSteer = 0;
    this.camLookInitialized = false;
    this.bikeLean = 0;
    this.bikePitch = 0;
    this.bikeSlopePitch = 0;
    this.bikeRollCrash = 0;
    this.suspOffset = 0;
    this.suspVel = 0;
    this.prevGroundY = 0;
    this.driftIntensity = 0;
    this.driftDirection = 0;
    this.driftAngle = 0;
    this.driftDuration = 0;
    this.driftScoreAccum = 0;
    this.driftBoostTimer = 0;
    this.driftSmokeAccum = 0;
    this.scrapeFeedbackCooldown = 0;
    this.postHitRecoveryTimer = 0;
    this.wasBoosting = false;
    this.freeNitroTimer = 0;
    this.currentCorridor = 'tejgaon';
    this.playerDeckId = null;
    this.audio.updateDriftScreech(0, false);
    this.motion.recalibrate();

    this.fuelAmount = this.getActiveBikeSpec().fuelCapacity;
    this.emptyStoppedTimer = 0;
    this.refuelBonusGiven = false;
    this.refuelSafeGraceTimer = 0;
    this.refuelShieldUsedThisStop = false;
    this.showroomExitCooldown = 3.5;
    this.showroomVisitedLock = true;
    this.showroomSaluteLock = true;
    this.restRoomVisitedLock = false;
    this.purbachalTurnBonusGiven = false;
    this.uttaraTurnBonusGiven = false;
    this.bashundharaAreaBonusGiven = false;
    this.score = 0;
    this.isNewBest = false;
    this.combo = 1;
    this.comboTimer = 0;
    this.distanceMeters = 0;
    this.lapCount = 1;
    this.wrecksCount = 0;
    this.pedKnockCount = 0;
    this.nearMissCount = 0;
    this.ruleBreakCount = 0;
    this.collectiblesCount = 0;
    this.violationPenaltyAccum = 0;
    this.ruleBreakSecondAccum = 0;

    this.missionIdx = 0;
    this.missionLoop = 0;
    this.missionProgress = 0;
    this.highSpeedSecAccum = 0;

    this.activeViolation = null;
    this.violationTimer = 0;
    this.funnyMessage = null;
    this.funnyDisplayTimer = 0;
    this.funnyCooldownTimer = 3.0;
    this.latestPopup = null;
    this.popupTimer = 0;
    this.screenFlashTone = 'none';
    this.screenFlashTimer = 0;
    this.crashTimer = 0;
    this.slapTriggered = false;
    this.crashByPolice = false;
    this.heliDropCinematic = false;
    this.heliDropCaught = false;
    this.arrestHoistTriggered = false;
    this.hitstopTimer = 0;
    this.cameraShake = 0;
    this.gameOverReasonBn = '';
    this.gameOverReasonEn = '';
    this.gameOverRoastsBn = [];

    this.slapperRig.group.visible = false;
    this.policeArrestSquad.group.visible = false;
    this.policeArrestSquad.captiveRider.visible = false;
    this.heroRig.riderGroup.visible = true;
    this.fuelHoseGroup.visible = false;

    for (const inter of this.world.intersections) {
      inter.violatedThisPass = false;
      inter.bonusAwardedThisPass = false;
    }

    for (const d of this.debris) {
      d.active = false;
      d.mesh.visible = false;
    }

    // Bring benched vehicles back so every pooled vehicle is reset cleanly,
    // then re-bench the surplus for the current time of day.
    if (this.trafficReserve.length > 0) {
      this.traffic.push(...this.trafficReserve);
      this.trafficReserve.length = 0;
    }

    // Reset Traffic cleanly away from spawn across Metro, Tejgaon Link, Uttara & Kuril Flyover corridors
    for (let i = 0; i < this.traffic.length; i++) {
      const t = this.traffic[i];
      if (!t.isCityVehicle) {
        const slot = this.setupInitialArterySlot(t.id, t.kind);
        t.routeTag = slot.routeTag;
        t.kurilPhase = slot.kurilPhase;
        t.arcAngle = slot.arcAngle;
        t.laneIdx = slot.laneIdx;
        let z = slot.z;
        if (Math.abs(slot.laneX - CORRIDOR_CONFIG.SPINE_X) < 14 && z <= this.playerZ + 20 && z >= this.playerZ - 75) {
          z -= 95;
        }
        this.spawnTrafficSlot(t, t.kind, z, slot.laneX, slot.yaw);
      } else {
        const lane = this.world.cityLanes[t.laneIdx];
        const pt = this.sampleCityLanePoint(lane, ((t.id - 100) * 0.37) % 1);
        t.routeTag = 'METRO_LOCAL';
        t.kurilPhase = 'none';
        t.arcAngle = 0;
        this.spawnTrafficSlot(t, t.kind, pt.z, pt.x, pt.yaw);
        t.baseSpeed = Math.min(t.baseSpeed, 10.5);
        t.currentSpeed = t.baseSpeed;
      }
    }
    this.applyTrafficDensity();

    // Reset Pickups
    for (const pk of this.pickups) {
      const loc = this.samplePickupLocation(pk.id);
      pk.x = loc.x;
      pk.y = loc.y;
      pk.z = loc.z;
      pk.respawnTimer = 0;
      pk.mesh.visible = true;
      pk.mesh.position.set(pk.x, pk.y + 0.9, pk.z);
    }

    // Reset Pedestrians
    for (const p of this.pedestrians) {
      p.mode = p.isCrosswalk ? 'crossing' : 'sidewalk';
      p.x = p.homeX;
      p.z = p.baseZ;
      p.angerTimer = 0;
      p.knockTimer = 0;
      p.rig.angryBadge.visible = false;
      p.rig.group.rotation.set(0, 0, 0);
      p.rig.group.position.set(p.x, p.isCrosswalk ? 0.02 : 0.14, p.z);
    }

    // Reset Police Bike Patrol / Pursuit & Helicopter (10+ wrecks or rule-breaking = police bikes; 30+ wrecks or 6+ rule-breaks = helicopter)
    this.policeCaptureMaxSec = 15 * 60;
    this.policeCaptureRemainingSec = this.policeCaptureMaxSec;
    this.pursuitWarn60Shown = false;
    this.policeHeat = 0;
    this.policeEvasionTimer = 0;
    this.policeBustTimer = 0;
    this.police10Announced = false;
    this.heli30Announced = false;
    this.prevWantedLevel = 0;
    this.anyPoliceInSight = false;
    this.policeVoiceTimer = 3 + Math.random() * 2;
    this.audio.setPoliceSirenActive(false);
    this.audio.setHelicopterSoundActive(false);
    for (const u of this.policeUnits) {
      u.active = false;
      u.speed = 0;
      u.latSpeed = 0;
      u.hitCooldown = 0;
      u.respawnTimer = 0;
      u.rig.group.visible = false;
    }
    this.heliLatPhase = 0;
    this.heliX = this.playerX;
    this.heliY = 14.4;
    this.heliZ = this.playerZ - 38;
    this.heliYaw = this.playerYaw;
    if (this.heliInitialized) {
      this.policeHeli.group.visible = false;
      this.policeHeli.group.position.set(this.heliX, this.heliY, this.heliZ);
      this.policeHeli.group.rotation.set(0, this.heliYaw, 0);
    }

    this.heroRig.group.position.set(this.playerX, 0, this.playerZ);
    this.heroRig.group.rotation.set(0, this.playerYaw, 0);
    this.heroRig.leanGroup.rotation.set(0, 0, 0);
    this.heroRig.riderGroup.position.set(0, 0, 0);
    this.heroRig.riderGroup.rotation.set(0, 0, 0);
    this.camera.position.set(this.playerX + 1.2, 2.35, this.playerZ + 5.2);
    _lookTarget.set(this.playerX - 1.5, 1.2, this.playerZ - 10);
    this.camera.lookAt(_lookTarget);
    this.world.updateAroundPlayer(this.playerZ, this.elapsedSec, this.playerX, true);
    this.emitHud();
  }

  public setTouchControl(control: keyof InputState, pressed: boolean): void {
    this.audio.unlock();
    if (control === 'horn' && pressed && !this.touchInput.horn) {
      this.audio.playHorn(1.0);
    }
    this.touchInput[control] = pressed;
    this.syncCombinedInput();
  }

  /** Sets continuous multi-touch steering in [-1, 1] (+1 left, -1 right, 0 straight). */
  public setTouchSteerAnalog(steer: number): void {
    this.touchSteerAnalog = THREE.MathUtils.clamp(steer, -1, 1);
  }

  public releaseAllTouchControls(): void {
    this.touchSteerAnalog = 0;
    this.touchInput = {
      accelerate: false,
      brake: false,
      reverse: false,
      left: false,
      right: false,
      boost: false,
      handbrake: false,
      horn: false,
    };
    this.syncCombinedInput();
  }

  /** Turns on gyroscope / device-tilt steering. Resolves false when unsupported or denied. */
  public async enableMotionControl(): Promise<boolean> {
    this.audio.unlock();
    return this.motion.enable();
  }

  public disableMotionControl(): void {
    this.motion.disable();
    this.smoothedSteer = 0;
  }

  /** Re-captures the neutral tilt so the rider's current hold angle becomes "straight". */
  public recalibrateMotionControl(): void {
    this.motion.recalibrate();
  }

  /** Sets motion steering sensitivity (low = more tilt needed, high = less). */
  public setMotionSensitivity(preset: 'low' | 'medium' | 'high'): void {
    this.motionSensitivity = preset;
    this.motion.setSensitivity(preset);
    this.emitHud();
  }

  public getMotionStatus(): MotionStatus {
    return this.motion.getStatus();
  }

  public isMotionControlEnabled(): boolean {
    return this.motion.isEnabled;
  }

  /** Surfaces a short HUD toast outside the normal gameplay flow. */
  public showNotice(title: string, subtitle?: string, tone: EventPopup['tone'] = 'warning'): void {
    this.pushPopup(title, subtitle, tone);
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public toggleSfxMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isSfxMuted();
    this.audio.setSfxMuted(next);
    return next;
  }

  public toggleMusicMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isMusicMuted();
    this.audio.setMusicMuted(next);
    return next;
  }

  public openShowroomFromMenu(): void {
    this.audio.unlock();
    this.audio.playShowroomOpen();
    this.showroomReturnState = GameState.MENU;
    this.gameState = GameState.SHOWROOM;
    this.emitHud();
  }

  public closeShowroom(): void {
    if (this.gameState !== GameState.SHOWROOM) return;
    this.handleWindowBlur();
    if (this.showroomReturnState === GameState.PLAYING) {
      this.showroomVisitedLock = true;
      this.showroomExitCooldown = 3.0;
      this.forwardSpeed = Math.max(this.forwardSpeed, 8.5);
      this.audio.setMusicMode('play');
    }
    this.gameState = this.showroomReturnState;
    this.emitHud(false, false, false);
  }

  public selectBike(bikeId: BikeTierId, startImmediately = true): { ok: boolean; message: string } {
    this.audio.unlock();
    const spec = BIKE_SPECS[bikeId];
    const jerseySpec = JERSEY_SPECS[spec.jerseyId];
    const isNewUnlock = !this.unlockedBikes.includes(bikeId);
    if (isNewUnlock) {
      // Testing phase: skip the progressive unlock gates entirely.
      if (!UNLOCK_ALL_BIKES) {
        if (bikeId !== this.getNextUnlockBikeId()) {
          return { ok: false, message: 'আগের বাইকটি আগে আনলক করুন!' };
        }
        if (this.score < spec.unlockScore) {
          return {
            ok: false,
            message: `আরও ${(spec.unlockScore - Math.floor(this.score)).toLocaleString()} স্কোর দরকার!`,
          };
        }
        this.dismissedAffordableBikeId = null;
      }
      this.unlockedBikes = [...this.unlockedBikes, bikeId];
    }

    this.equipBikeModel(bikeId);
    this.fuelAmount = spec.fuelCapacity;
    if (isNewUnlock) {
      this.audio.playUpgradeFanfare();
      this.flashScreen('green', 0.35);
      this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xfacc15, 20);
    } else {
      this.audio.playTankFull();
      this.flashScreen('green', 0.2);
    }

    if (this.showroomReturnState === GameState.PLAYING && startImmediately) {
      this.handleWindowBlur();
      this.showroomVisitedLock = true;
      this.showroomExitCooldown = 3.0;
      this.forwardSpeed = Math.max(this.forwardSpeed, 9.5);
      this.audio.setMusicMode('play');
      this.gameState = GameState.PLAYING;
      this.pushPopup('বাইক ও টি-শার্ট পরিবর্তন!', `${spec.nameBn} + ${jerseySpec.nameEn} প্রস্তুত!`, 'bonus');
      this.emitHud(false, false, false);
    } else if (startImmediately) {
      this.startGame();
      this.pushPopup('বাইক ও টি-শার্ট পরিবর্তন!', `${spec.nameBn} + ${jerseySpec.nameEn} নিয়ে যাত্রা শুরু!`, 'bonus');
      this.emitHud(false, false, false);
    } else {
      this.emitHud(false, false, false);
    }
    return { ok: true, message: `${spec.nameBn} + ${jerseySpec.nameEn} নির্বাচিত!` };
  }

  public upgradeToAvailableBike(bikeId: BikeTierId): { ok: boolean; message: string } {
    if (this.gameState !== GameState.PLAYING) {
      return { ok: false, message: 'রাইডের সময় স্কোর করে বাইক আনলক করুন!' };
    }
    if (!UNLOCK_ALL_BIKES) {
      if (bikeId !== this.getNextUnlockBikeId()) {
        return { ok: false, message: 'আগের বাইকটি আগে আনলক করুন!' };
      }
      const spec = BIKE_SPECS[bikeId];
      if (this.score < spec.unlockScore) {
        return {
          ok: false,
          message: `আরও ${(spec.unlockScore - Math.floor(this.score)).toLocaleString()} স্কোর দরকার!`,
        };
      }
    }

    const spec = BIKE_SPECS[bikeId];
    if (!this.unlockedBikes.includes(bikeId)) {
      this.unlockedBikes = [...this.unlockedBikes, bikeId];
    }
    this.dismissedAffordableBikeId = null;
    this.equipBikeModel(bikeId);
    this.fuelAmount = spec.fuelCapacity;
    this.forwardSpeed = Math.max(this.forwardSpeed, 10.5);
    this.audio.playUpgradeFanfare();
    this.flashScreen('green', 0.35);
    this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xfacc15, 20);
    this.pushPopup(
      'নতুন বাইক ও টি-শার্ট চালু!',
      `${spec.nameBn} + ${JERSEY_SPECS[spec.jerseyId].nameEn} নির্বাচিত!`,
      'bonus'
    );
    this.emitHud(false, false, false);
    return { ok: true, message: `${spec.nameBn} + ${JERSEY_SPECS[spec.jerseyId].nameEn} আনলক!` };
  }

  public dismissAffordableBikePrompt(bikeId: BikeTierId): void {
    this.dismissedAffordableBikeId = bikeId;
    this.emitHud(false, false, false);
  }

  private syncCombinedInput(): void {
    this.input.accelerate = this.keyboardInput.accelerate || this.touchInput.accelerate;
    this.input.brake = this.keyboardInput.brake || this.touchInput.brake;
    this.input.reverse = this.keyboardInput.reverse || this.touchInput.reverse;
    this.input.left = this.keyboardInput.left || this.touchInput.left || this.commaSteer;
    this.input.right = this.keyboardInput.right || this.touchInput.right || this.periodSteer;
    this.input.boost = this.keyboardInput.boost || this.touchInput.boost;
    this.input.handbrake = this.keyboardInput.handbrake || this.touchInput.handbrake;
    this.input.horn = this.keyboardInput.horn || this.touchInput.horn;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.audio.unlock();

    if (e.code === 'Escape' && this.gameState === GameState.SHOWROOM) {
      this.closeShowroom();
      return;
    }
    if (e.code === 'Escape' && this.gameState === GameState.PLAYING) {
      this.togglePause();
      return;
    }
    if (e.code === 'Escape' && this.gameState === GameState.PAUSE) {
      this.resumeGame();
      return;
    }
    if (e.code === 'Enter' && this.gameState === GameState.MENU) {
      this.startGame();
      return;
    }
    if ((e.code === 'KeyR' || e.code === 'Enter') && this.gameState === GameState.GAME_OVER) {
      this.startGame();
      return;
    }
    if (e.code === 'KeyU' && this.gameState === GameState.PLAYING) {
      const affordable = this.getAffordableNextBikeId();
      if (affordable) {
        this.upgradeToAvailableBike(affordable);
        return;
      }
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keyboardInput.accelerate = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keyboardInput.reverse = true;
    if (e.code === 'Space') this.keyboardInput.handbrake = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keyboardInput.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keyboardInput.right = true;
    if (e.code === 'Comma') this.commaSteer = true;
    if (e.code === 'Period') this.periodSteer = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keyboardInput.boost = true;
    if (e.code === 'KeyH') {
      if (!this.keyboardInput.horn) this.audio.playHorn(1.0);
      this.keyboardInput.horn = true;
    }

    this.syncCombinedInput();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keyboardInput.accelerate = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keyboardInput.reverse = false;
    if (e.code === 'Space') this.keyboardInput.handbrake = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keyboardInput.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keyboardInput.right = false;
    if (e.code === 'Comma') this.commaSteer = false;
    if (e.code === 'Period') this.periodSteer = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keyboardInput.boost = false;
    if (e.code === 'KeyH') this.keyboardInput.horn = false;

    this.syncCombinedInput();
  };

  private handleWindowBlur = (): void => {
    this.keyboardInput = {
      accelerate: false,
      brake: false,
      reverse: false,
      left: false,
      right: false,
      boost: false,
      handbrake: false,
      horn: false,
    };
    this.commaSteer = false;
    this.periodSteer = false;
    this.releaseAllTouchControls();
  };

  // Auto-pause when the tab/window loses focus mid-ride so the player never
  // comes back to a wreck they couldn't see coming.
  private handleWindowBlurAutoPause = (): void => {
    this.handleWindowBlur();
    if (this.gameState === GameState.PLAYING) {
      this.togglePause();
    }
  };

  private computeResponsiveFov(baseVerticalFovDeg: number, aspect: number): number {
    if (aspect >= 1) return baseVerticalFovDeg;
    const minHorizRad = THREE.MathUtils.degToRad(66);
    const neededVertRad = 2 * Math.atan(Math.tan(minHorizRad * 0.5) / Math.max(aspect, 0.42));
    return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(neededVertRad), baseVerticalFovDeg, 88);
  }

  private triggerHaptic(pattern: number | number[], cooldownMs = 70): void {
    const now = performance.now();
    if (cooldownMs > 0 && now - this.lastHapticMs < cooldownMs) return;
    this.lastHapticMs = now;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Best-effort haptics
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(this.container.clientHeight || window.innerHeight, 1);
    const pr = this.isSoftwareGl
      ? 1
      : this.isMobileGpu
        ? Math.min(window.devicePixelRatio || 1, 1.15)
        : Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = w / h;
    this.camera.fov = this.computeResponsiveFov(60, this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(pr);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.emitMapPose();
      this.updateRoadLights();
      this.skyDome.position.copy(this.camera.position);
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private triggerBigCrash(reasonBn: string, reasonEn: string, byPolice = false): void {
    if (this.gameState !== GameState.PLAYING) return;
    this.gameState = GameState.CRASHED;
    this.crashByPolice = byPolice;
    this.heliDropCinematic = false;
    this.heliDropCaught = false;
    this.arrestHoistTriggered = false;
    this.crashTimer = byPolice ? 3.2 : 2.1;
    this.slapTriggered = false;
    this.hitstopTimer = 0.065;
    this.cameraShake = 0.95;
    this.fuelHoseGroup.visible = false;
    this.audio.updateDriftScreech(0, false);
    this.audio.setPoliceSirenActive(false);
    this.audio.setHelicopterSoundActive(false);
    this.gameOverReasonBn = reasonBn;
    this.gameOverReasonEn = reasonEn;
    this.gameOverRoastsBn = this.pickGameOverRoasts();
    this.audio.playBigCrash();
    this.audio.playRiderCrash();
    this.triggerHaptic([85, 35, 130], 0);
    this.flashScreen('red', 0.35);
    this.spawnBurst(this.playerX, 0.8, this.playerZ, 0xf97316, 20);
    this.spawnDebrisBurst(this.playerX, 0.6, this.playerZ, 8);

    // Freeze all traffic on big crash!
    for (const t of this.traffic) {
      t.frozen = true;
    }
    for (const u of this.policeUnits) {
      u.speed = 0;
      u.latSpeed = 0;
    }

    const dirX = -Math.sin(this.playerYaw);
    const dirZ = -Math.cos(this.playerYaw);
    if (byPolice) {
      this.slapperRig.group.visible = false;
      this.policeArrestSquad.group.position.set(
        this.playerX + dirX * 4.4 - dirZ * 1.4,
        this.playerY,
        this.playerZ + dirZ * 4.4 + dirX * 1.4
      );
      this.policeArrestSquad.captiveRider.visible = false;
      this.policeArrestSquad.armsGroupA.rotation.set(0, 0, 0);
      this.policeArrestSquad.armsGroupB.rotation.set(0, 0, 0);
      this.policeArrestSquad.leftLegA.rotation.set(0, 0, 0);
      this.policeArrestSquad.rightLegA.rotation.set(0, 0, 0);
      this.policeArrestSquad.leftLegB.rotation.set(0, 0, 0);
      this.policeArrestSquad.rightLegB.rotation.set(0, 0, 0);
      this.policeArrestSquad.group.visible = true;
    } else {
      // Place Scripted Slapper ~4m ahead-left of bike to run in and slap!
      this.policeArrestSquad.group.visible = false;
      this.slapperRig.group.position.set(this.playerX + dirX * 3.8 + dirZ * 1.4, 0, this.playerZ + dirZ * 3.8 - dirX * 1.4);
      this.slapperRig.rightArmPivot.rotation.set(0, 0, 0);
      this.slapperRig.group.visible = true;
    }

    this.finalizeBestScore();
    this.emitHud();
  }

  /**
   * Pursuit timeout capture: the police helicopter hovers over the bike while
   * two DMP officers jump down, catch the rider and end the ride.
   */
  private triggerHelicopterCapture(): void {
    if (this.gameState !== GameState.PLAYING) return;
    this.gameState = GameState.CRASHED;
    this.crashByPolice = true;
    this.heliDropCinematic = true;
    this.heliDropCaught = false;
    this.arrestHoistTriggered = false;
    this.crashTimer = 4.6;
    this.hitstopTimer = 0.065;
    this.cameraShake = 0.95;
    this.fuelHoseGroup.visible = false;
    this.audio.updateDriftScreech(0, false);
    this.audio.setPoliceSirenActive(false);
    this.gameOverReasonBn = 'সময় শেষ! পুলিশ হেলিকপ্টার থেকে লাফিয়ে নেমে আপনাকে ধরে ফেলল!';
    this.gameOverReasonEn = 'Time up! Police jumped down from the helicopter and caught you!';
    this.gameOverRoastsBn = this.pickGameOverRoasts();
    this.audio.playBigCrash();
    this.audio.playRiderCrash();
    this.triggerHaptic([85, 35, 130], 0);
    this.flashScreen('red', 0.35);
    this.spawnBurst(this.playerX, 0.8, this.playerZ, 0xf97316, 20);
    this.spawnDebrisBurst(this.playerX, 0.6, this.playerZ, 8);

    for (const t of this.traffic) {
      t.frozen = true;
    }
    for (const u of this.policeUnits) {
      u.speed = 0;
      u.latSpeed = 0;
    }

    // Make sure the helicopter is in the scene even at a low wanted level.
    this.heli30Announced = true;
    this.audio.setHelicopterSoundActive(true);

    this.slapperRig.group.visible = false;
    const squad = this.policeArrestSquad;
    squad.captiveRider.visible = false;
    squad.armsGroupA.rotation.set(0, 0, 0);
    squad.armsGroupB.rotation.set(0, 0, 0);
    squad.leftLegA.rotation.set(0, 0, 0);
    squad.rightLegA.rotation.set(0, 0, 0);
    squad.leftLegB.rotation.set(0, 0, 0);
    squad.rightLegB.rotation.set(0, 0, 0);
    // Start the jump team up at the helicopter, then drop onto the bike.
    this.heliDropStartX = this.heliX;
    this.heliDropStartY = Math.max(this.heliY - 1.2, this.playerY + 9);
    this.heliDropStartZ = this.heliZ;
    squad.group.position.set(this.heliDropStartX, this.heliDropStartY, this.heliDropStartZ);
    squad.group.rotation.set(0, 0, 0);
    squad.group.visible = true;

    this.pushPopup('হেলিকপ্টার থেকে পুলিশ নামল!', 'দুই অফিসার বাইকের ওপর ঝাঁপিয়ে পড়ল!', 'danger');
    this.finalizeBestScore();
    this.emitHud();
  }

  /** Animate the officers' jump from the helicopter and the rider capture. */
  private updateHeliDropCinematic(dt: number): void {
    const squad = this.policeArrestSquad;
    const dropT = THREE.MathUtils.clamp((4.6 - this.crashTimer) / 1.8, 0, 1);
    const ease = dropT * dropT * (3 - 2 * dropT);

    squad.group.position.x = THREE.MathUtils.lerp(this.heliDropStartX, this.playerX, ease);
    squad.group.position.y = THREE.MathUtils.lerp(this.heliDropStartY, this.playerY, ease);
    squad.group.position.z = THREE.MathUtils.lerp(this.heliDropStartZ, this.playerZ, ease);
    squad.group.rotation.y = Math.atan2(
      this.camera.position.x - squad.group.position.x,
      this.camera.position.z - squad.group.position.z
    );

    if (dropT < 1) {
      // Mid-air: arms spread, legs cycling as they leap down onto the bike.
      const flutter = Math.sin(this.elapsedSec * 18) * 0.75;
      squad.armsGroupA.rotation.x = -1.1 + flutter * 0.2;
      squad.armsGroupB.rotation.x = -1.1 - flutter * 0.2;
      squad.leftLegA.rotation.x = flutter;
      squad.rightLegA.rotation.x = -flutter;
      squad.leftLegB.rotation.x = -flutter;
      squad.rightLegB.rotation.x = flutter;
      return;
    }

    if (!this.heliDropCaught) {
      this.heliDropCaught = true;
      this.heroRig.riderGroup.visible = false;
      squad.captiveRider.visible = true;
      this.audio.playSlap();
      this.cameraShake = 0.8;
      this.flashScreen('amber', 0.28);
      this.spawnBurst(this.playerX, this.playerY + 1.6, this.playerZ, 0x3b82f6, 16);
      this.pushPopup('ধরা পড়লেন!', 'হেলিকপ্টার থেকে নামা পুলিশ হিরোকে শূন্যে তুলে নিল!', 'danger');
    }

    squad.group.position.set(this.playerX, this.playerY, this.playerZ);
    squad.armsGroupA.rotation.x = THREE.MathUtils.damp(squad.armsGroupA.rotation.x, -Math.PI * 0.94, 14, dt);
    squad.armsGroupB.rotation.x = THREE.MathUtils.damp(squad.armsGroupB.rotation.x, -Math.PI * 0.94, 14, dt);
    const strut = Math.sin(this.elapsedSec * 10) * 0.35;
    squad.leftLegA.rotation.x = strut;
    squad.rightLegA.rotation.x = -strut;
    squad.leftLegB.rotation.x = -strut;
    squad.rightLegB.rotation.x = strut;
    squad.captiveRider.position.y = 2.02 + Math.abs(Math.sin(this.elapsedSec * 9)) * 0.14;
    const flail = Math.sin(this.elapsedSec * 20) * 1.1;
    squad.captiveArmL.rotation.x = flail;
    squad.captiveArmR.rotation.x = -flail;
    squad.captiveLegL.rotation.z = Math.sin(this.elapsedSec * 16) * 0.52;
    squad.captiveLegR.rotation.z = -Math.sin(this.elapsedSec * 16) * 0.52;
  }

  private pickGameOverRoasts(): string[] {
    const deathHeadline = FUNNY_DEATH_LINES_BN[Math.floor(Math.random() * FUNNY_DEATH_LINES_BN.length)];
    const pool = [...GAME_OVER_PUBLIC_ROASTS_BN];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return [deathHeadline, ...pool.slice(0, 3)];
  }

  private triggerOutOfFuel(): void {
    if (this.gameState !== GameState.PLAYING) return;
    this.gameState = GameState.GAME_OVER;
    this.fuelHoseGroup.visible = false;
    this.gameOverReasonBn = 'জ্বালানি শেষ! পাম্পের বাইরে তেল ফুরিয়ে আটকে গেছেন।';
    this.gameOverReasonEn = 'Out of fuel! Stop on Arterial or Downtown Fuel Pads to refill.';
    this.gameOverRoastsBn = this.pickGameOverRoasts();
    this.audio.updateEngine(0, false, false);
    this.audio.setPoliceSirenActive(false);
    this.audio.setHelicopterSoundActive(false);
    this.audio.playGameOver();
    this.finalizeBestScore();
    this.emitHud();
  }

  /**
   * Close the active play session once the run reaches GAME_OVER, sending the
   * rider's time + stats to our API so the user-details endpoint stays current.
   */
  private completeRunIfNeeded(): void {
    if (!this.runActive || this.gameState !== GameState.GAME_OVER) return;
    this.runActive = false;
    const timePlayedSec = Math.max(0, (Date.now() - this.runStartedAt) / 1000);

    let angryMobCount = 0;
    for (const p of this.pedestrians) {
      if (p.mode === 'chasing') angryMobCount += 1;
    }

    endRideSession(timePlayedSec, {
      score: Math.floor(this.score),
      distanceMeters: Math.round(this.distanceMeters),
      wrecksCount: this.wrecksCount,
      pedKnockCount: this.pedKnockCount,
      nearMissCount: this.nearMissCount,
      ruleBreakCount: this.ruleBreakCount,
      collectiblesCount: this.collectiblesCount,
      angerMobCount: angryMobCount,
      driftScore: Math.round(this.driftScoreAccum),
      combo: this.combo,
      lapCount: this.lapCount,
      wantedLevel: this.getWantedLevel(),
      gameOverReason: this.gameOverReasonEn || null,
      bikeId: this.equippedBikeId,
      environmentPreset: this.environmentPreset,
    });
  }

  private finalizeBestScore(): void {
    const finalInt = Math.floor(this.score);
    if (finalInt <= 0) return;
    const prevTop = this.topScores.length > 0 ? this.topScores[0] : this.bestScore;
    // Insert this run into the top-5 leaderboard (sorted desc, keep best 5).
    this.topScores = [...this.topScores, finalInt].sort((a, b) => b - a).slice(0, 5);
    this.bestScore = this.topScores[0];
    this.isNewBest = finalInt > prevTop;
    this.saveBestScore(this.bestScore);
    this.saveTopScores();
  }

  private update(dt: number): void {
    this.elapsedSec += dt;
    this.smashSoundsThisFrame = 0;
    this.completeRunIfNeeded();

    if (this.screenFlashTimer > 0) {
      this.screenFlashTimer -= dt;
      if (this.screenFlashTimer <= 0) this.screenFlashTone = 'none';
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    // === PAUSE: freeze the entire simulation (traffic, peds, particles, bike) ===
    if (this.gameState === GameState.PAUSE) {
      this.audio.updateEngine(0, false, false);
      this.audio.updateDriftScreech(0, false);
      this.hudEmitAccumulator += dt;
      if (this.hudEmitAccumulator >= 0.25) {
        this.hudEmitAccumulator = 0;
        this.emitHud();
      }
      return;
    }

    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.9);
    const camFwdX = this.gameState === GameState.PLAYING ? -Math.sin(this.playerYaw) : undefined;
    const camFwdZ = this.gameState === GameState.PLAYING ? -Math.cos(this.playerYaw) : undefined;
    this.world.updateAroundPlayer(
      this.playerZ,
      this.elapsedSec,
      this.playerX,
      this.gameState === GameState.SHOWROOM,
      this.isMobileGpu ? 245 : 460,
      camFwdX,
      camFwdZ
    );
    this.updateTraffic(dt);
    this.updatePedestrians(dt);
    this.updateParticles(dt);
    this.updateDebris(dt);
    if (this.gameState !== GameState.PLAYING) {
      this.syncInactivePoliceVisuals(dt);
    }
    this.updatePoliceHelicopter(dt);

    if (this.gameState === GameState.MENU) {
      this.audio.updateEngine(0, false, false);
      this.audio.updateDriftScreech(0, false);
      this.audio.setPoliceSirenActive(false);
      this.audio.setHelicopterSoundActive(false);
      this.heroRig.group.position.set(this.playerX, 0, this.playerZ);
      this.heroRig.group.rotation.set(0, this.playerYaw, 0);
      this.heroRig.leanGroup.rotation.set(0, 0, 0);
      this.heroRig.riderGroup.position.set(0, 0, 0);
      this.heroRig.riderGroup.rotation.set(0, 0, 0);

      const portrait = this.camera.aspect < 1;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.computeResponsiveFov(60, this.camera.aspect), 6, dt);
      this.camera.updateProjectionMatrix();
      const panX = this.playerX + (portrait ? 3.8 : 5.2) + Math.sin(this.elapsedSec * 0.4) * 1.6;
      const panZ = this.playerZ + (portrait ? 7.6 : 6.8) + Math.cos(this.elapsedSec * 0.35) * 1.2;
      _camTarget.set(panX, portrait ? 2.85 : 2.55, panZ);
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-4 * dt));
      _lookTarget.set(this.playerX - (portrait ? 1.8 : 3.6), 2.1, this.playerZ - 10);
      this.camera.lookAt(_lookTarget);
      this.sunLight.position.set(
        this.playerX + this.sunOffset.x,
        this.sunOffset.y,
        this.playerZ + this.sunOffset.z
      );
      this.sunLight.target.position.set(this.playerX, 0, this.playerZ - 15);
      return;
    }

    if (this.gameState === GameState.CRASHED) {
      this.crashTimer -= dt;
      this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, 0, 4.5, dt);
      const fwdX = -Math.sin(this.playerYaw);
      const fwdZ = -Math.cos(this.playerYaw);
      this.playerX += fwdX * this.forwardSpeed * dt;
      this.playerZ += fwdZ * this.forwardSpeed * dt;

      this.bikeRollCrash = THREE.MathUtils.damp(this.bikeRollCrash, Math.PI * 0.45, 7, dt);
      this.heroRig.group.position.set(this.playerX, this.playerY + 0.1, this.playerZ);
      this.heroRig.group.rotation.set(0, this.playerYaw, 0);
      this.heroRig.leanGroup.rotation.set(this.bikePitch + this.bikeSlopePitch, 0, this.bikeRollCrash);
      this.audio.updateEngine(0, false, false);

      if (this.heliDropCinematic) {
        this.updateHeliDropCinematic(dt);
      } else if (this.crashByPolice) {
        // 2 uniformed DMP police officers rush up and hoist the Hero rider overhead with both hands!
        const sqX = this.policeArrestSquad.group.position.x;
        const sqZ = this.policeArrestSquad.group.position.z;
        const dx = this.playerX - sqX;
        const dz = this.playerZ - sqZ;
        const dist = Math.hypot(dx, dz);
        this.policeArrestSquad.group.position.y = this.playerY;

        if (dist > 1.05 && !this.arrestHoistTriggered) {
          this.policeArrestSquad.group.rotation.y = Math.atan2(dx, dz);
          const step = Math.min(dist - 1.0, 6.8 * dt);
          this.policeArrestSquad.group.position.x += (dx / dist) * step;
          this.policeArrestSquad.group.position.z += (dz / dist) * step;
          const runSwing = Math.sin(this.elapsedSec * 17) * 0.72;
          this.policeArrestSquad.leftLegA.rotation.x = runSwing;
          this.policeArrestSquad.rightLegA.rotation.x = -runSwing;
          this.policeArrestSquad.leftLegB.rotation.x = -runSwing;
          this.policeArrestSquad.rightLegB.rotation.x = runSwing;
          this.policeArrestSquad.armsGroupA.rotation.x = -0.5;
          this.policeArrestSquad.armsGroupB.rotation.x = -0.5;
        } else {
          if (!this.arrestHoistTriggered) {
            this.arrestHoistTriggered = true;
            this.heroRig.riderGroup.visible = false;
            this.policeArrestSquad.captiveRider.visible = true;
            this.audio.playSlap();
            this.cameraShake = 0.65;
            this.flashScreen('amber', 0.24);
            this.spawnBurst(this.playerX, this.playerY + 1.8, this.playerZ, 0x3b82f6, 14);
            this.pushPopup(
              'দুই হাতে মাথায় তুলে নিয়েছে!',
              'ডিএমপি পুলিশ হিরোকে শূন্যে চ্যাংদোলা করে ধরে ফেলল!',
              'danger'
            );
          }

          // Face the chase camera so both police lifting the rider overhead are clearly framed!
          const faceCamYaw = Math.atan2(this.camera.position.x - sqX, this.camera.position.z - sqZ);
          this.policeArrestSquad.group.rotation.y = faceCamYaw + Math.sin(this.elapsedSec * 5.2) * 0.16;

          // Both hands straight up overhead holding captive rider
          this.policeArrestSquad.armsGroupA.rotation.x = THREE.MathUtils.damp(
            this.policeArrestSquad.armsGroupA.rotation.x,
            -Math.PI * 0.94,
            14,
            dt
          );
          this.policeArrestSquad.armsGroupB.rotation.x = THREE.MathUtils.damp(
            this.policeArrestSquad.armsGroupB.rotation.x,
            -Math.PI * 0.94,
            14,
            dt
          );

          // Victory march + comical rider kicking/flailing overhead
          const strut = Math.sin(this.elapsedSec * 10) * 0.35;
          this.policeArrestSquad.leftLegA.rotation.x = strut;
          this.policeArrestSquad.rightLegA.rotation.x = -strut;
          this.policeArrestSquad.leftLegB.rotation.x = -strut;
          this.policeArrestSquad.rightLegB.rotation.x = strut;

          this.policeArrestSquad.captiveRider.position.y =
            2.02 + Math.abs(Math.sin(this.elapsedSec * 9.0)) * 0.14;
          const flail = Math.sin(this.elapsedSec * 20) * 1.1;
          this.policeArrestSquad.captiveArmL.rotation.x = flail;
          this.policeArrestSquad.captiveArmR.rotation.x = -flail;
          this.policeArrestSquad.captiveLegL.rotation.z = Math.sin(this.elapsedSec * 16) * 0.52;
          this.policeArrestSquad.captiveLegR.rotation.z = -Math.sin(this.elapsedSec * 16) * 0.52;
        }
      } else {
        // Scripted Slapper runs up to the bike and delivers dramatic slap!
        const sx = this.slapperRig.group.position.x;
        const sz = this.slapperRig.group.position.z;
        const dx = this.playerX - sx;
        const dz = this.playerZ - sz;
        const dist = Math.hypot(dx, dz);
        this.slapperRig.group.rotation.y = Math.atan2(dx, dz);
        this.slapperRig.group.position.y = this.playerY;

        if (dist > 1.15) {
          const runStep = Math.min(dist - 1.1, 6.2 * dt);
          this.slapperRig.group.position.x += (dx / dist) * runStep;
          this.slapperRig.group.position.z += (dz / dist) * runStep;
          const swing = Math.sin(this.elapsedSec * 16) * 0.65;
          this.slapperRig.leftLeg.rotation.x = swing;
          this.slapperRig.rightLeg.rotation.x = -swing;
          this.slapperRig.rightArmPivot.rotation.x = -0.6;
        } else {
          this.slapperRig.leftLeg.rotation.x = 0;
          this.slapperRig.rightLeg.rotation.x = 0;
          if (!this.slapTriggered) {
            this.slapTriggered = true;
            this.audio.playSlap();
            this.cameraShake = 0.75;
            this.flashScreen('amber', 0.22);
            this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xfef08a, 10);
            const deathQuip = FUNNY_DEATH_LINES_BN[Math.floor(Math.random() * FUNNY_DEATH_LINES_BN.length)];
            this.pushPopup('ঠাস! চড় খেলেন হিরো!', deathQuip, 'danger');
          }
          // Wind-up & slap follow-through
          const slapSwing = Math.sin(Math.min(1, (1.4 - this.crashTimer) * 4) * Math.PI) * 2.2;
          this.slapperRig.rightArmPivot.rotation.x = -slapSwing;
        }
      }

      // Snap crash focus camera — pull back for the helicopter drop so both
      // the hovering helicopter and the bike are in frame.
      if (this.heliDropCinematic) {
        _camTarget.set(this.playerX + 9.5, this.playerY + 7.2, this.playerZ + 11.5);
      } else {
        _camTarget.set(this.playerX + 3.6, this.playerY + 2.35, this.playerZ + 4.4);
      }
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-6 * dt));
      _lookTarget.set(
        this.playerX,
        this.playerY + (this.heliDropCinematic ? 4.2 : this.crashByPolice ? 1.35 : 0.85),
        this.playerZ
      );
      this.camera.lookAt(_lookTarget);

      if (this.crashTimer <= 0) {
        this.gameState = GameState.GAME_OVER;
        this.audio.playGameOver();
        this.emitHud();
      } else {
        this.hudEmitAccumulator += dt;
        if (this.hudEmitAccumulator >= 0.08) {
          this.hudEmitAccumulator = 0;
          this.emitHud();
        }
      }
      return;
    }

    if (this.gameState === GameState.SHOWROOM) {
      this.audio.updateEngine(0, false, false, this.getActiveBikeSpec().tier);
      this.audio.updateDriftScreech(0, false);
      this.audio.setPoliceSirenActive(false);
      this.audio.setHelicopterSoundActive(false);
      this.heroRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.heroRig.group.rotation.set(0, this.playerYaw, 0);
      this.heroRig.leanGroup.rotation.set(0, 0, 0);
      this.heroRig.riderGroup.position.set(0, 0, 0);
      this.heroRig.riderGroup.rotation.set(0, 0, 0);

      const portrait = this.camera.aspect < 1;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.computeResponsiveFov(60, this.camera.aspect), 6, dt);
      this.camera.updateProjectionMatrix();
      const angle = this.elapsedSec * 0.55;
      const orbitDist = portrait ? 4.35 : 3.55;
      _camTarget.set(
        this.playerX + Math.sin(angle) * orbitDist,
        this.playerY + (portrait ? 2.0 : 1.8),
        this.playerZ + Math.cos(angle) * orbitDist
      );
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-5 * dt));
      _lookTarget.set(this.playerX, this.playerY + 1.05, this.playerZ);
      this.camera.lookAt(_lookTarget);
      this.sunLight.position.set(
        this.playerX + this.sunOffset.x,
        this.playerY + this.sunOffset.y,
        this.playerZ + this.sunOffset.z
      );
      this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ - 12);
      return;
    }

    if (this.gameState === GameState.GAME_OVER) {
      this.audio.updateEngine(0, false, false, this.getActiveBikeSpec().tier);
      this.audio.updateDriftScreech(0, false);
      this.audio.setPoliceSirenActive(false);
      this.audio.setHelicopterSoundActive(false);
      return;
    }

    // === PLAYING STATE ===
    const bikeSpec = this.getActiveBikeSpec();
    if (this.postHitRecoveryTimer > 0) this.postHitRecoveryTimer -= dt;
    if (this.scrapeFeedbackCooldown > 0) this.scrapeFeedbackCooldown = Math.max(0, this.scrapeFeedbackCooldown - dt);
    if (this.freeNitroTimer > 0) this.freeNitroTimer = Math.max(0, this.freeNitroTimer - dt);
    if (this.driftBoostTimer > 0) this.driftBoostTimer = Math.max(0, this.driftBoostTimer - dt);
    if (this.showroomExitCooldown > 0) this.showroomExitCooldown = Math.max(0, this.showroomExitCooldown - dt);

    if (!this.fuelSystemEnabled) {
      this.fuelAmount = bikeSpec.fuelCapacity;
    }
    const hasFuel = !this.fuelSystemEnabled || this.fuelAmount > 0.05;
    const hasFreeNitro = this.freeNitroTimer > 0 || this.driftBoostTimer > 0;
    const isBoosting = (this.input.boost && hasFuel && this.forwardSpeed > 4) || (hasFreeNitro && this.forwardSpeed > 2);
    if (isBoosting && !this.wasBoosting) {
      this.audio.playWhoosh();
    }
    this.wasBoosting = isBoosting;

    // 1. Progressive Longitudinal Speed Drive Model
    // Starts around ~80 km/h on Tier 1 and climbs smoothly to each bike's true ceiling:
    // Tier 1: 150 km/h, Tier 2: 250 km/h, Tier 3: 300 km/h.
    const speedUnlockT = THREE.MathUtils.clamp(
      Math.max(this.wrecksCount / 16, this.distanceMeters / 1200),
      0,
      1
    );
    const startNormalMps = bikeSpec.tier === 1 ? 23.55 : bikeSpec.tier === 2 ? 29.4 : 36.8;
    const progressiveNormalMps = THREE.MathUtils.lerp(startNormalMps, bikeSpec.maxNormalMps, speedUnlockT);
    const progressiveBoostMps = THREE.MathUtils.lerp(startNormalMps + 4.5, bikeSpec.maxBoostMps, speedUnlockT);

    const maxFwdMps =
      !hasFuel && !hasFreeNitro
        ? GAME_CONFIG.MAX_SPEED_EMPTY_MPS
        : isBoosting
          ? progressiveBoostMps
          : progressiveNormalMps;
    const maxRevMps = -GAME_CONFIG.MAX_REVERSE_MPS;

    const brakingWithTouchBrake = this.input.brake && this.forwardSpeed > 2.5;
    const reversingWithTouchBrake = this.input.brake && this.forwardSpeed <= 2.5;

    // Motion steering implies auto-throttle: while tilt mode is live the bike
    // keeps rolling forward so the rider only has to lean the phone to steer.
    // The rider can modulate speed by leaning forward (accelerate) or back (brake).
    // Braking / reverse / handbrake always take priority below.
    const motionThrottleAxis = this.motion.getThrottle(dt);
    const motionThrottle =
      this.motion.isActive() && !this.input.brake && !this.input.reverse && !this.input.handbrake;

    // In motion mode, cap auto-throttle to a controllable cruising pace (~72% of
    // the bike's normal max) so the bike doesn't pin to top speed where tilt
    // steering becomes twitchy. Boost still overrides (to exceed the cap), and the
    // brake can slow further. This is what makes motion mode feel "planted" at speed.
    // The throttle axis modulates: forward lean raises the cap, back lean lowers it.
    const throttleModulation = 1.0 + motionThrottleAxis * 0.28; // ±28% from center
    const effectiveMaxFwdMps = motionThrottle
      ? progressiveNormalMps * THREE.MathUtils.clamp(throttleModulation, 0.5, 1.0)
      : maxFwdMps;

    let accel = 0;
    if (this.input.handbrake || brakingWithTouchBrake) {
      accel = this.forwardSpeed > 0.5 ? -32 : this.forwardSpeed < -0.5 ? 24 : 0;
      if (Math.abs(this.forwardSpeed) <= 0.5) this.forwardSpeed = 0;
    } else if (this.input.reverse || reversingWithTouchBrake) {
      if (this.forwardSpeed > 1.2) {
        accel = -26;
      } else {
        accel = -11;
      }
    } else if (this.input.accelerate || hasFreeNitro || motionThrottle) {
      accel = (isBoosting ? 27 : hasFuel ? 17.5 : 6.0) * bikeSpec.accelMult;
    } else {
      accel = -Math.sign(this.forwardSpeed) * 4.5;
      if (Math.abs(this.forwardSpeed) < 0.35) this.forwardSpeed = 0;
    }

    this.forwardSpeed = THREE.MathUtils.clamp(this.forwardSpeed + accel * dt, maxRevMps, effectiveMaxFwdMps);
    // In motion mode, gently settle to the cruise cap (unless boosting).
    const overspeedTarget = motionThrottle
      ? Math.min(hasFuel ? progressiveNormalMps : GAME_CONFIG.MAX_SPEED_EMPTY_MPS, effectiveMaxFwdMps)
      : hasFuel
        ? progressiveNormalMps
        : GAME_CONFIG.MAX_SPEED_EMPTY_MPS;
    if (!isBoosting && this.forwardSpeed > overspeedTarget) {
      this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, overspeedTarget, 2.6, dt);
    }
    // Motion throttle-axis braking: leaning the phone back applies gentle engine
    // braking (in addition to the dedicated brake button).
    if (motionThrottle && motionThrottleAxis < -0.3 && this.forwardSpeed > 3) {
      this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, 6, 3.5, dt);
    }

    // 2. Smooth Speed-Scaled Steering + Realistic Drift Mechanics
    const keySteer = (this.input.left ? 1 : 0) - (this.input.right ? 1 : 0); // +1 left (+Yaw CCW), -1 right
    const touchAnalog = Math.abs(this.touchSteerAnalog) > 0.005 ? this.touchSteerAnalog : 0;
    const speedNormPre = THREE.MathUtils.clamp(Math.abs(this.forwardSpeed) / bikeSpec.maxBoostMps, 0, 1);
    const motionSteer = this.motion.getSteer(dt, speedNormPre);
    const rawSteer = keySteer !== 0 ? keySteer : touchAnalog !== 0 ? touchAnalog : motionSteer;
    const usingMotionOnly = keySteer === 0 && touchAnalog === 0 && this.motion.isActive();
    const isCounterSteering =
      rawSteer !== 0 &&
      Math.abs(this.smoothedSteer) > 0.05 &&
      Math.sign(rawSteer) !== Math.sign(this.smoothedSteer);

    // Smooth, progressive turn-in so mobile touch slides & taps feel calm at high speed
    const buttonTurnInRate = THREE.MathUtils.lerp(11.5, 8.2, speedNormPre);
    const touchTurnInRate = THREE.MathUtils.lerp(14.0, 10.2, speedNormPre);
    const steerRate =
      rawSteer === 0
        ? 14.0
        : usingMotionOnly
          ? 17.5
          : touchAnalog !== 0 && keySteer === 0
            ? isCounterSteering
              ? touchTurnInRate * 1.35
              : touchTurnInRate
            : isCounterSteering
              ? buttonTurnInRate * 1.35
              : buttonTurnInRate;
    this.smoothedSteer = THREE.MathUtils.damp(this.smoothedSteer, rawSteer, steerRate, dt);
    if (rawSteer === 0 && Math.abs(this.smoothedSteer) < 0.004) {
      this.smoothedSteer = 0;
    }
    const sAbs = Math.abs(this.smoothedSteer);
    const effectiveSteer = Math.sign(this.smoothedSteer) * Math.pow(sAbs, 1.12);

    // 2b. Realistic Rear-Wheel Drift Initiation & Slip Physics (no camera shake on steering/drifting)
    const absSpeedPre = Math.abs(this.forwardSpeed);
    const driftBrakeTrigger = (this.input.handbrake || brakingWithTouchBrake) && absSpeedPre > 11.5 && Math.abs(effectiveSteer) > 0.35;
    const driftHighCarveTrigger =
      absSpeedPre > 26.0 &&
      Math.abs(effectiveSteer) > 0.88 &&
      (this.input.accelerate || isBoosting || motionThrottle);
    const counterSteeringOutOfDrift =
      this.driftDirection !== 0 &&
      this.driftIntensity > 0.04 &&
      Math.abs(effectiveSteer) > 0.2 &&
      Math.sign(effectiveSteer) !== this.driftDirection;
    const shouldDrift =
      this.forwardSpeed > 10.5 &&
      !counterSteeringOutOfDrift &&
      (driftBrakeTrigger || driftHighCarveTrigger);

    if (shouldDrift) {
      const targetDir = Math.sign(effectiveSteer);
      if (this.driftDirection === 0 || Math.abs(this.driftIntensity) < 0.15) {
        this.driftDirection = targetDir;
      } else if (targetDir !== 0 && targetDir !== this.driftDirection && Math.abs(effectiveSteer) > 0.65) {
        this.driftDirection = targetDir;
      }
      const targetIntensity = driftBrakeTrigger ? 0.92 : THREE.MathUtils.clamp((absSpeedPre - 24) / 16, 0.35, 0.78);
      this.driftIntensity = THREE.MathUtils.damp(this.driftIntensity, targetIntensity, 7.5, dt);
      this.driftDuration += dt;
      this.driftScoreAccum += 165 * this.driftIntensity * dt;
      this.forwardSpeed = Math.max(9.0, this.forwardSpeed - (driftBrakeTrigger ? 4.0 : 2.2) * this.driftIntensity * dt);
    } else {
      if (this.driftDuration > 0.55 && this.driftScoreAccum >= 40) {
        const driftBonus = Math.round(this.driftScoreAccum);
        this.addPoints(driftBonus);
        this.combo = Math.min(10, this.combo + 1);
        this.comboTimer = bikeSpec.comboHoldSec;
        this.driftBoostTimer = Math.max(this.driftBoostTimer, 0.85);
        this.audio.playDing(this.combo);
        this.pushPopup('পাওয়ার ড্রিফট!', `+${driftBonus} pts • এক্সিট বুস্ট!`, 'bonus');
      }
      this.driftIntensity = THREE.MathUtils.damp(this.driftIntensity, 0, counterSteeringOutOfDrift ? 18 : 9.5, dt);
      if (this.driftIntensity < 0.04) {
        this.driftIntensity = 0;
        this.driftDirection = 0;
        this.driftDuration = 0;
        this.driftScoreAccum = 0;
      }
    }

    // 2c. Automatic U-Turn Speed Reduction & Cornering Assist
    const inUTurnPlaza = this.isInUTurnZone(this.playerX, this.playerZ);
    const isSharpUTurnSteer =
      Math.abs(this.smoothedSteer) > 0.78 && !shouldDrift && !counterSteeringOutOfDrift;
    if (inUTurnPlaza && this.forwardSpeed > 4.0) {
      const uTurnCapMps = Math.abs(this.smoothedSteer) > 0.35 ? 11.8 : 14.0;
      if (this.forwardSpeed > uTurnCapMps) {
        this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, uTurnCapMps, 4.8, dt);
      }
    } else if (isSharpUTurnSteer && this.forwardSpeed > 20.0 && !isBoosting) {
      this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, 18.0, 1.6, dt);
    }

    const absSpeed = Math.abs(this.forwardSpeed);
    const speedNorm = THREE.MathUtils.clamp(absSpeed / bikeSpec.maxBoostMps, 0, 1);
    // Continuous speed-scaled turn authority (0 at standstill, nimble at city speeds, calm & stable at high speed)
    const movingScale = THREE.MathUtils.smoothstep(absSpeed, 0.15, 4.2);
    const midSpeedCurve = THREE.MathUtils.smoothstep(absSpeed, 3.0, 16.0);
    const highSpeedTaper = THREE.MathUtils.smoothstep(absSpeed, 16.0, bikeSpec.maxBoostMps);
    let turnAuthority = THREE.MathUtils.lerp(1.10, 1.56, midSpeedCurve);
    turnAuthority = THREE.MathUtils.lerp(turnAuthority, 0.74, highSpeedTaper);
    turnAuthority *=
      movingScale *
      (inUTurnPlaza ? 1.32 : 1.0) *
      (1 + this.driftIntensity * (counterSteeringOutOfDrift ? 0.12 : 0.28));
    const reverseFlip = this.forwardSpeed < -0.5 ? -1 : 1;
    this.playerYaw += effectiveSteer * turnAuthority * reverseFlip * dt;

    // Gentle straight-line auto-straightening when steering is centered on straight corridors
    const onKurilCurve =
      this.playerDeckId === 'flyover_kuril_eb' || this.playerDeckId === 'flyover_kuril_wb';
    if (
      Math.abs(rawSteer) <= 0.02 &&
      Math.abs(this.smoothedSteer) < 0.05 &&
      this.forwardSpeed > 4.0 &&
      !inUTurnPlaza &&
      !onKurilCurve &&
      this.driftIntensity < 0.05
    ) {
      const nearestCardinal = Math.round(this.playerYaw / (Math.PI * 0.5)) * (Math.PI * 0.5);
      const yawDiff = Math.atan2(
        Math.sin(nearestCardinal - this.playerYaw),
        Math.cos(nearestCardinal - this.playerYaw)
      );
      if (Math.abs(yawDiff) <= 0.34) {
        const alignRate = THREE.MathUtils.lerp(1.5, 3.2, speedNorm);
        this.playerYaw += yawDiff * (1 - Math.exp(-alignRate * dt));
      }
    }

    // Forward vector from yaw (0 = -Z)
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);

    // Lateral grip vs controlled drift rear slip (no artificial cameraShake)
    if (this.driftIntensity > 0.08 && this.driftDirection !== 0) {
      const targetSlip = -this.driftDirection * absSpeed * 0.24 * this.driftIntensity;
      this.lateralSlip = THREE.MathUtils.damp(this.lateralSlip, targetSlip, 9, dt);
      this.driftAngle = THREE.MathUtils.damp(
        this.driftAngle,
        this.driftDirection * this.driftIntensity * 0.26,
        9.5,
        dt
      );
    } else {
      const gripDamp = counterSteeringOutOfDrift ? 28 : this.postHitRecoveryTimer > 0 ? 24 : 17;
      this.lateralSlip = THREE.MathUtils.damp(this.lateralSlip, 0, gripDamp, dt);
      this.driftAngle = THREE.MathUtils.damp(this.driftAngle, 0, counterSteeringOutOfDrift ? 20 : 12, dt);
    }

    const travelSpeed = this.forwardSpeed * SECRET_TRAVEL_SPEED_MULT;
    this.playerX += (fwdX * travelSpeed + Math.cos(this.playerYaw) * this.lateralSlip) * dt;
    this.playerZ += (fwdZ * travelSpeed - Math.sin(this.playerYaw) * this.lateralSlip) * dt;

    // Metro Rail south-end turnaround: at the far end, place the bike onto
    // the opposite lane and reverse heading toward the Tejgaon turnoff.
    if (
      this.forwardSpeed > 2 &&
      fwdZ < -0.5 &&
      Math.abs(this.playerX) < 18 &&
      this.playerZ <= CORRIDOR_CONFIG.METRO_END_UTURN_Z - 28
    ) {
      this.playerX = this.playerX <= 0 ? 3.25 : -3.25;
      this.playerZ = -1238;
      this.playerYaw = Math.PI;
      this.forwardSpeed = Math.min(this.forwardSpeed, 10);
      this.lateralSlip = 0;
      this.driftIntensity = 0;
      this.pushPopup('মেট্রো রেল ইউ-টার্ন!', 'তেজগাঁওয়ের দিকে ফিরুন • +400 pts!', 'bonus');
      this.addPoints(400);
    }

    // Downtown south/start-end turnaround: the mirror of the Metro End loop.
    // Swing the bike around onto the opposite lane and head back north so the
    // road behind the spawn never feels like it simply runs out.
    if (
      this.forwardSpeed > 2 &&
      fwdZ > 0.5 &&
      Math.abs(this.playerX) < 25 &&
      this.playerZ >= CORRIDOR_CONFIG.DOWNTOWN_SOUTH_UTURN_Z + 20
    ) {
      this.playerX = this.playerX <= 0 ? 3.25 : -3.25;
      this.playerZ = CORRIDOR_CONFIG.DOWNTOWN_SOUTH_UTURN_Z - 4;
      this.playerYaw = 0;
      this.forwardSpeed = Math.min(this.forwardSpeed, 10);
      this.lateralSlip = 0;
      this.driftIntensity = 0;
      this.pushPopup('ইউ-টার্ন!', 'মেট্রো ও ফার্মগেটের দিকে ফিরুন', 'bonus');
    }

    // 3. Solid Building, Corridor Bounds & Flyover Guardrails
    this.resolveSolidCollisions();

    // 4. Sample Continuous 3D Road & Flyover Surface Elevation + Smooth Spring-Damper Suspension
    const surface = sampleDhakaSurface(this.playerX, this.playerZ, this.playerY, fwdX, fwdZ, this.playerDeckId);
    const groundStep = surface.groundY - this.prevGroundY;
    this.prevGroundY = surface.groundY;
    const roadChatter = Math.sin(this.distanceMeters * 2.2) * 0.0018 * speedNorm;
    this.suspVel -= groundStep * 12.0;
    const suspStiffness = 240;
    const suspDamping = 30;
    const suspAccel = -suspStiffness * (this.suspOffset - roadChatter) - suspDamping * this.suspVel;
    this.suspVel += suspAccel * dt;
    this.suspOffset = THREE.MathUtils.clamp(this.suspOffset + this.suspVel * dt, -0.11, 0.11);
    this.playerY = surface.groundY + this.suspOffset;
    this.bikeSlopePitch = THREE.MathUtils.damp(this.bikeSlopePitch, surface.pitchRad, 18, dt);
    this.currentCorridor = surface.corridor;
    this.playerDeckId = surface.deckId;

    // U-Turn Destination Bonuses (Purbachal 300ft End & Uttara End)
    if (
      !this.bashundharaAreaBonusGiven &&
      this.currentCorridor === 'expressway300ft' &&
      this.playerX >= 330 &&
      this.playerX <= 410 &&
      Math.abs(this.playerZ - CORRIDOR_CONFIG.EXPRESSWAY_Z) < 34
    ) {
      this.bashundharaAreaBonusGiven = true;
      this.addPoints(100);
      this.audio.playDing(this.combo);
      this.flashScreen('green', 0.18);
      this.pushPopup('বসুন্ধরা আবাসিক এলাকা!', 'আবাসিক সিটির প্রবেশগেট পার হয়েছেন • +100 pts', 'bonus');
    }
    if (!this.purbachalTurnBonusGiven && this.playerX > CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 35) {
      this.purbachalTurnBonusGiven = true;
      this.addPoints(400);
      this.audio.playDing(this.combo);
      this.flashScreen('green', 0.22);
      this.pushPopup('পূর্বাচল শেষ প্রান্ত!', 'ইউ-টার্ন নিয়ে মহাখালী ফিরুন • +400 pts!', 'bonus');
    }
    if (!this.uttaraTurnBonusGiven && this.playerZ < CORRIDOR_CONFIG.UTTARA_UTURN_Z + 40) {
      this.uttaraTurnBonusGiven = true;
      this.addPoints(400);
      this.audio.playDing(this.combo);
      this.flashScreen('green', 0.22);
      this.pushPopup('উত্তরা হিরো ও ইউ-টার্ন!', 'শোরুম ঘুরে মহাখালী ফিরুন • +400 pts!', 'bonus');
    }

    if (this.forwardSpeed > 0) {
      const distDelta = this.forwardSpeed * dt;
      this.distanceMeters += distDelta;
      this.addPoints(distDelta * (0.4 + speedNorm * 0.9) * (isBoosting ? 1.35 : 1) * (this.combo >= 5 ? 1.25 : 1));
    }

    // 5. Fuel ("তেল / জ্বালানি") + Animated Pump Hose (paused when fuelSystemEnabled is false)
    const speedKmh = Math.round(absSpeed * GAME_CONFIG.SPEED_KMH_FACTOR);
    let inFuelZone = false;
    let isRefueling = false;

    if (this.fuelSystemEnabled) {
      if (absSpeed > 1.2 && hasFuel && !hasFreeNitro) {
        const burnRate = (0.4 + (speedKmh / 100) * 2.1) * (this.input.boost ? 2.15 : 1.0) * bikeSpec.fuelBurnMult;
        this.fuelAmount = Math.max(0, this.fuelAmount - burnRate * dt);
      }

      const activeStation = this.getActiveFuelStation();
      inFuelZone = activeStation !== null;
      const fuelPct = this.getFuelPercent();

      if (!inFuelZone) {
        this.refuelBonusGiven = false;
        this.refuelShieldUsedThisStop = false;
      }

      if (activeStation && speedKmh <= GAME_CONFIG.FUEL_REFILL_MAX_SPEED_KMH && fuelPct < 99.9) {
        isRefueling = true;
        if (!this.refuelShieldUsedThisStop) {
          this.refuelShieldUsedThisStop = true;
          this.refuelSafeGraceTimer = 2.0;
          this.audio.playFuelVoice();
        }
        const capScale = bikeSpec.fuelCapacity / 100;
        this.fuelAmount = Math.min(
          bikeSpec.fuelCapacity,
          this.fuelAmount + GAME_CONFIG.FUEL_REFILL_RATE_PER_SEC * capScale * dt
        );
        this.audio.playRefuelTick(this.getFuelPercent());
        this.updateFuelHose(activeStation);
        if (this.getFuelPercent() >= 99.5 && !this.refuelBonusGiven) {
          this.refuelBonusGiven = true;
          this.addPoints(100);
          this.audio.playTankFull();
          this.flashScreen('green', 0.25);
          this.pushPopup('ট্যাংক ফুল!', `তেল ${bikeSpec.fuelCapacity}L ১০০% • +100 pts`, 'refuel');
        }
      } else {
        this.fuelHoseGroup.visible = false;
      }

      if (this.refuelSafeGraceTimer > 0) {
        this.refuelSafeGraceTimer = Math.max(0, this.refuelSafeGraceTimer - dt);
      }

      // Empty tank + stopped off-station for ~4s => "জ্বালানি শেষ!" Game Over
      if (this.fuelAmount <= 0 && !inFuelZone && speedKmh < 4) {
        this.emptyStoppedTimer += dt;
        if (this.emptyStoppedTimer >= GAME_CONFIG.EMPTY_STOPPED_GAMEOVER_SEC) {
          this.triggerOutOfFuel();
          return;
        }
      } else {
        this.emptyStoppedTimer = 0;
      }
    } else {
      this.fuelAmount = bikeSpec.fuelCapacity;
      this.fuelHoseGroup.visible = false;
      this.emptyStoppedTimer = 0;
      this.refuelSafeGraceTimer = 0;
      this.refuelBonusGiven = false;
      this.refuelShieldUsedThisStop = false;
    }

    if (speedKmh >= 130 && this.getCurrentMission().kind === 'highSpeed') {
      this.highSpeedSecAccum += dt;
      if (this.highSpeedSecAccum >= 1) {
        this.highSpeedSecAccum -= 1;
        this.advanceMission('highSpeed', 1);
      }
    } else {
      this.highSpeedSecAccum = 0;
    }

    // 5b. Niloy Hero Showroom Pad Entry
    const activeShowroom = this.getActiveShowroom();
    if (!activeShowroom) {
      this.showroomVisitedLock = false;
      this.showroomSaluteLock = false;
    } else if (!this.showroomSaluteLock) {
      this.showroomSaluteLock = true;
      this.pushPopup('স্যালুট বস! শোরুমে স্বাগতম!', `${activeShowroom.labelBn}-এ স্বাগতম!`, 'bonus');
    }
    const showShowroomBanner =
      activeShowroom !== null && !this.showroomVisitedLock && this.showroomExitCooldown <= 0;
    if (showShowroomBanner && speedKmh <= GAME_CONFIG.SHOWROOM_MAX_SPEED_KMH) {
      this.forwardSpeed = 0;
      this.lateralSlip = 0;
      this.handleWindowBlur();
      this.showroomVisitedLock = true;
      this.showroomReturnState = GameState.PLAYING;
      this.gameState = GameState.SHOWROOM;
      this.audio.updateEngine(0, false, false, bikeSpec.tier);
      this.audio.playShowroomOpen();
      this.emitHud(false, inFuelZone, false, false);
      return;
    }

    // 5c. 300 Feet Neela Market Bikers Rest Room (tea & snack stop: full tank + calm mob + free nitro)
    const activeRestRoom = this.getActiveRestRoom();
    const isInRestRoomZone = activeRestRoom !== null;
    if (!activeRestRoom) {
      this.restRoomVisitedLock = false;
    } else if (!this.restRoomVisitedLock && speedKmh <= GAME_CONFIG.RESTROOM_MAX_SPEED_KMH) {
      this.restRoomVisitedLock = true;
      this.fuelAmount = bikeSpec.fuelCapacity;
      for (const p of this.pedestrians) {
        if (p.mode === 'chasing') {
          p.mode = p.isCrosswalk ? 'crossing' : 'sidewalk';
          p.rig.angryBadge.visible = false;
        }
      }
      this.freeNitroTimer = Math.max(this.freeNitroTimer, 4.0);
      this.refuelSafeGraceTimer = Math.max(this.refuelSafeGraceTimer, 5.0);
      this.policeHeat = Math.min(this.policeHeat, 1.0);
      this.policeBustTimer = 0;
      this.addPoints(350);
      this.audio.playTankFull();
      this.flashScreen('green', 0.3);
      this.pushPopup(
        'বাইকারস রেস্ট রুম!',
        'চা-নাস্তা ব্রেক: ফ্রি নাইট্রো ও ক্ষিপ্ত পাবলিক শান্ত +350 pts!',
        'refuel'
      );
    }

    // 6. Violations: Wrong-Way (+15/s) & Sidewalk Driving (+10/s)
    this.updateViolations(dt, speedKmh, fwdX, fwdZ);

    // 7. Real-Bike Kinematics (0 lean at standstill, smooth speed-scaled cornering lean, subtle rider shift)
    const speedLeanScale = THREE.MathUtils.smoothstep(absSpeed, 0.9, 15.0);
    const leanDrive = THREE.MathUtils.clamp(effectiveSteer + this.driftDirection * this.driftIntensity * 0.12, -1.0, 1.0);
    const targetLean = leanDrive * 0.48 * speedLeanScale;
    this.bikeLean = THREE.MathUtils.damp(this.bikeLean, targetLean, 9.0, dt);

    const targetPitch =
      (this.input.handbrake || brakingWithTouchBrake ? -0.055 : isBoosting ? 0.05 : 0) -
      this.suspVel * 0.014;
    this.bikePitch = THREE.MathUtils.damp(this.bikePitch, targetPitch, 13, dt);

    this.heroRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.heroRig.group.rotation.set(0, this.playerYaw + this.driftAngle, 0);
    this.heroRig.leanGroup.rotation.set(this.bikePitch + this.bikeSlopePitch, 0, this.bikeLean);

    // Subtle natural rider lean synced with motorcycle lean
    this.heroRig.riderGroup.position.set(
      -this.bikeLean * 0.09,
      -Math.abs(this.bikeLean) * 0.03,
      -speedNorm * 0.04
    );
    this.heroRig.riderGroup.rotation.set(-speedNorm * 0.05, 0, this.bikeLean * 0.09);

    // Front fork turns naturally at low speed and smoothly counter-steers during drifts
    const targetForkYaw = effectiveSteer * (0.28 - speedNorm * 0.1) - this.driftAngle * 1.15;
    this.heroRig.frontFork.rotation.y = THREE.MathUtils.damp(
      this.heroRig.frontFork.rotation.y,
      targetForkYaw,
      11,
      dt
    );

    const wheelAng = (this.forwardSpeed / 0.33) * dt;
    this.heroRig.frontWheel.rotation.x -= wheelAng;
    this.heroRig.rearWheel.rotation.x -= wheelAng * (1 + this.driftIntensity * 0.35);

    this.heroRig.brakeLightMat.emissiveIntensity =
      this.input.handbrake || this.input.brake || this.input.reverse ? 3.2 : 0.7;
    this.heroRig.boostFlame.visible = isBoosting;
    if (isBoosting) {
      this.heroRig.boostFlame.scale.set(
        0.9 + Math.random() * 0.35,
        0.8 + Math.random() * 0.6,
        0.9 + Math.random() * 0.35
      );
    }

    // Tire smoke + audio during drift
    this.audio.updateDriftScreech(this.driftIntensity, this.driftIntensity > 0.08);
    if (this.driftIntensity > 0.14) {
      this.driftSmokeAccum += dt * (18 + this.driftIntensity * 26);
      if (this.driftSmokeAccum >= 1) {
        this.driftSmokeAccum = 0;
        const rearX = this.playerX - Math.sin(this.playerYaw + this.driftAngle) * -0.75;
        const rearZ = this.playerZ - Math.cos(this.playerYaw + this.driftAngle) * -0.75;
        this.spawnParticle(
          rearX + (Math.random() - 0.5) * 0.22,
          this.playerY + 0.12,
          rearZ + (Math.random() - 0.5) * 0.22,
          -fwdX * 0.9 + Math.cos(this.playerYaw) * this.lateralSlip * 0.25 + (Math.random() - 0.5) * 0.6,
          0.45 + Math.random() * 0.4,
          -fwdZ * 0.9 - Math.sin(this.playerYaw) * this.lateralSlip * 0.25 + (Math.random() - 0.5) * 0.6,
          0xe2e8f0,
          0.38 + this.driftIntensity * 0.22,
          0.32,
          1.6
        );
      }
    }

    this.exhaustAccumulator += dt * (isBoosting ? 28 : 8 + absSpeed * 0.35);
    if (this.exhaustAccumulator >= 1) {
      this.exhaustAccumulator = 0;
      this.heroRig.exhaustTip.getWorldPosition(_exhaustWorldPos);
      this.spawnParticle(
        _exhaustWorldPos.x,
        _exhaustWorldPos.y,
        _exhaustWorldPos.z,
        -fwdX * 0.9 + (Math.random() - 0.5) * 0.6,
        0.9 + Math.random() * 0.6,
        -fwdZ * 0.9 + (Math.random() - 0.5) * 0.6,
        isBoosting ? 0x93c5fd : 0xe5e7eb,
        1.6,
        0.18,
        2.2
      );
    }

    // 8. Collisions, Near-Misses, Pickups, Pedestrian Knockdowns, Traffic Lights & Police Pursuit
    this.checkTrafficCollisions(speedKmh, isBoosting);
    if (this.gameState !== GameState.PLAYING) return;

    this.updatePickups(dt);

    this.checkPedestrianInteractions(isBoosting);
    if (this.gameState !== GameState.PLAYING) return;

    this.checkIntersections(speedKmh);

    this.updatePolicePursuit(
      dt,
      speedKmh,
      isBoosting,
      isRefueling || activeShowroom !== null || isInRestRoomZone
    );
    if (this.gameState !== GameState.PLAYING) return;

    // 9. Combo, Funny Speed Quips & Ambient Horns
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.violationTimer > 0) {
      this.violationTimer -= dt;
      if (this.violationTimer <= 0) this.activeViolation = null;
    }
    if (this.popupTimer > 0) {
      this.popupTimer -= dt;
      if (this.popupTimer <= 0) this.latestPopup = null;
    }

    this.updateFunnyMessages(dt, speedKmh);

    this.ambientHornTimer -= dt;
    if (this.ambientHornTimer <= 0) {
      this.ambientHornTimer = 9 + Math.random() * 8;
      if (absSpeed > 4) this.audio.playHorn(0.65 + Math.random() * 0.55, true);
    }

    const throttleActive =
      (this.input.accelerate || hasFreeNitro || motionThrottle) &&
      !this.input.handbrake &&
      !brakingWithTouchBrake &&
      !this.input.reverse;
    this.audio.updateEngine(speedKmh, isBoosting, true, bikeSpec.tier, throttleActive);
    this.audio.updateMusicState({
      speedNorm,
      isBoosting,
      feverActive: this.combo >= 5,
      isRefueling,
      paused: false,
    });

    if (Math.floor(this.score) > this.bestScore) {
      this.bestScore = Math.floor(this.score);
      this.isNewBest = true;
    }

    this.updateChaseCamera(dt, isBoosting);
    this.sunLight.position.set(
      this.playerX + this.sunOffset.x,
      this.playerY + this.sunOffset.y,
      this.playerZ + this.sunOffset.z
    );
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ - 16);

    this.hudEmitAccumulator += dt;
    const hudInterval = this.isMobileGpu ? 0.1 : 0.05;
    if (this.hudEmitAccumulator >= hudInterval || isRefueling) {
      this.hudEmitAccumulator = 0;
      this.emitHud(isRefueling, inFuelZone, showShowroomBanner, isInRestRoomZone);
    }
  }

  private isInUTurnZone(x: number, z: number): boolean {
    // 0. Downtown South/Start-End U-Turn Loop (z >= 0, behind the spawn)
    if (Math.abs(x) <= 25 && z >= 0 && z <= 78) return true;
    // 1. Metro End U-Turn Loop (z <= -1198)
    if (Math.abs(x) <= 20 && z <= -1198) return true;
    // 2. Tejgaon South U-Turn Loop (z >= -1064, x ~ 140)
    if (x >= 122 && x <= 158 && z >= -1066 && z <= -1000) return true;
    // 3. Uttara End U-Turn Loop (z <= UTTARA_UTURN_Z + 40, x ~ 140)
    if (x >= 122 && x <= 158 && z <= CORRIDOR_CONFIG.UTTARA_UTURN_Z + 40) return true;
    // 4. Purbachal 300ft End U-Turn Loop (x >= PURBACHAL_UTURN_X - 65, z ~ -2920)
    if (x >= CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 65 && z <= -2894 && z >= -2946) return true;
    // 5. 300ft Canal Crossing Bridges when crossing between Eastbound & Westbound
    if ((x >= 778 && x <= 818) || (x >= 1356 && x <= 1404)) {
      if (z >= -2926 && z <= -2914) return true;
    }
    return false;
  }

  private resolveSolidCollisions(): void {
    const bikeR = 0.52;
    let scraped = false;

    // 1. Multi-corridor road bounds, 300ft canal banks & elevated flyover guardrails
    const clamped = clampToDrivableCorridors(this.playerX, this.playerZ, this.playerY);
    if (clamped.scraped) {
      this.playerX = clamped.x;
      this.playerZ = clamped.z;
      scraped = true;
    }

    // 2. Metro Rail center piers along Metro Corridor (x ~ 0, z = -1194..0), open at intersections, Golis, Tejgaon turnoff & Metro End U-Turn
    if (Math.abs(this.playerX) < 12 && this.playerZ > -1194 && this.playerZ < 0) {
      const atIntersectionOrTurnoff =
        GAME_CONFIG.INTERSECTION_Z_POSITIONS.some((iz) => Math.abs(this.playerZ - iz) < 11) ||
        GOLI_ALLEY_Z_POSITIONS.some((gz) => Math.abs(this.playerZ - gz) < 5.2) ||
        Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 18;
      if (!atIntersectionOrTurnoff && Math.abs(this.playerX) < GAME_CONFIG.MEDIAN_HALF_WIDTH + 0.36) {
        this.playerX = (this.playerX <= 0 ? -1 : 1) * (GAME_CONFIG.MEDIAN_HALF_WIDTH + 0.36);
        scraped = true;
      }
    }

    // 2b. Ground-level Under-Viaduct Pier Median Island for Straight Spine Flyovers (NO driving under flyovers!)
    if (this.playerY < 0.45 && !this.playerDeckId && Math.abs(this.playerX - CORRIDOR_CONFIG.SPINE_X) < 4.55) {
      for (const f of SPINE_STRAIGHT_FLYOVERS) {
        if (this.playerZ <= f.coreStartZ && this.playerZ >= f.coreEndZ) {
          this.playerX =
            this.playerX <= CORRIDOR_CONFIG.SPINE_X
              ? CORRIDOR_CONFIG.SPINE_X - 4.65
              : CORRIDOR_CONFIG.SPINE_X + 4.65;
          scraped = true;
          break;
        }
      }
    }

    // 3. Solid City Building AABBs (only at ground level; flyovers pass cleanly overhead!)
    if (this.playerY < 2.0) {
      for (const b of this.world.solidBuildings) {
        if (Math.abs(this.playerX - (b.minX + b.maxX) * 0.5) > 25) continue;
        if (Math.abs(this.playerZ - (b.minZ + b.maxZ) * 0.5) > 25) continue;

        const closestX = THREE.MathUtils.clamp(this.playerX, b.minX, b.maxX);
        const closestZ = THREE.MathUtils.clamp(this.playerZ, b.minZ, b.maxZ);
        const dx = this.playerX - closestX;
        const dz = this.playerZ - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < bikeR * bikeR) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = bikeR - dist;
            this.playerX += (dx / dist) * push;
            this.playerZ += (dz / dist) * push;
          } else {
            const toLeft = Math.abs(this.playerX - b.minX);
            const toRight = Math.abs(b.maxX - this.playerX);
            this.playerX = toLeft < toRight ? b.minX - bikeR : b.maxX + bikeR;
          }
          scraped = true;
        }
      }
    }

    if (scraped && Math.abs(this.forwardSpeed) > 3) {
      this.lateralSlip = 0;
      this.forwardSpeed *= 0.985;
      if (this.scrapeFeedbackCooldown <= 0) {
        this.scrapeFeedbackCooldown = 0.28;
        this.suspVel -= 0.7;
        this.cameraShake = Math.max(this.cameraShake, 0.12);
        this.audio.playThud();
        this.triggerHaptic(22, 120);
        this.spawnParticle(
          this.playerX,
          this.playerY + 0.45,
          this.playerZ,
          (Math.random() - 0.5) * 4,
          2,
          (Math.random() - 0.5) * 4,
          0xfacc15,
          0.25,
          0.35,
          0.05
        );
      }
    }
  }

  private updateFuelHose(station: FuelStationNode): void {
    _hoseStart.set(station.nozzleX, station.nozzleY, station.nozzleZ);
    this.heroRig.fuelPortTip.getWorldPosition(_fuelPortWorldPos);

    _hoseMid.addVectors(_hoseStart, _fuelPortWorldPos).multiplyScalar(0.5);
    _hoseMid.y -= 0.25; // Realistic slack sag

    const alignSeg = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
      mesh.position.copy(a);
      _hoseDir.subVectors(b, a);
      const len = _hoseDir.length();
      mesh.scale.set(1, Math.max(len, 0.01), 1);
      if (len > 0.001) {
        mesh.quaternion.setFromUnitVectors(_upVec, _hoseDir.normalize());
      }
    };
    alignSeg(this.hoseSegA, _hoseStart, _hoseMid);
    alignSeg(this.hoseSegB, _hoseMid, _fuelPortWorldPos);
    this.fuelHoseGroup.visible = true;
  }

  private updateViolations(dt: number, speedKmh: number, fwdX: number, fwdZ: number): void {
    const onMetroWrongWay =
      this.playerZ >= -1198 &&
      Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) > 18 &&
      ((this.playerX > 1.2 && this.playerX < GAME_CONFIG.ARTERY_HALF_WIDTH && fwdZ < -0.35) ||
        (this.playerX < -1.2 && this.playerX > -GAME_CONFIG.ARTERY_HALF_WIDTH && fwdZ > 0.35)) &&
      speedKmh > 12;

    const onSpineWrongWay =
      this.playerZ <= -1070 &&
      this.playerZ >= -3645 &&
      Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) > 18 &&
      Math.abs(this.playerZ - CORRIDOR_CONFIG.KURIL_SPLIT_Z) > 22 &&
      this.playerX >= CORRIDOR_CONFIG.SPINE_X - CORRIDOR_CONFIG.SPINE_HALF_WIDTH &&
      this.playerX <= CORRIDOR_CONFIG.SPINE_X + CORRIDOR_CONFIG.SPINE_HALF_WIDTH &&
      ((this.playerX > CORRIDOR_CONFIG.SPINE_X + 1.0 && fwdZ < -0.35) ||
        (this.playerX < CORRIDOR_CONFIG.SPINE_X - 1.0 && fwdZ > 0.35)) &&
      speedKmh > 14;

    const on300ftWrongWay =
      this.playerY < 1.5 &&
      this.playerX > 220 &&
      this.playerX < CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 70 &&
      Math.abs(this.playerZ - CORRIDOR_CONFIG.EXPRESSWAY_Z) < 18 &&
      ((this.playerZ < CORRIDOR_CONFIG.EXPRESSWAY_Z - 4 && fwdX < -0.35) ||
        (this.playerZ > CORRIDOR_CONFIG.EXPRESSWAY_Z + 4 && fwdX > 0.35)) &&
      speedKmh > 14;

    const onSidewalk = this.playerY < 0.8 && this.world.isOnArterySidewalk(this.playerX, this.playerZ) && speedKmh > 8;

    if (onMetroWrongWay || onSpineWrongWay || on300ftWrongWay) {
      this.activeViolation = 'ভুল দিক! (+15/s নিয়ম ভঙ্গ বোনাস)';
      this.violationTimer = 0.6;
      this.violationPenaltyAccum += 15 * dt;
      this.ruleBreakSecondAccum += dt;
    } else if (onSidewalk) {
      this.activeViolation = 'ফুটপাতে বাইক! (+10/s নিয়ম ভঙ্গ বোনাস)';
      this.violationTimer = 0.6;
      this.violationPenaltyAccum += 10 * dt;
      this.ruleBreakSecondAccum += dt;
    }

    if (this.violationPenaltyAccum >= 1) {
      const reward = Math.floor(this.violationPenaltyAccum);
      this.violationPenaltyAccum -= reward;
      this.addPoints(reward);
    }

    if (this.ruleBreakSecondAccum >= 2.5) {
      this.ruleBreakSecondAccum = 0;
      this.ruleBreakCount += 1;
      this.advanceMission('ruleBreak', 1);
      this.audio.playAccidentAnnouncement();
      this.checkPoliceAndHeliTriggers();
      if (this.wrecksCount >= 10 || this.ruleBreakCount >= 4) this.addPoliceHeat(0.65);
    }
  }

  private getCurrentMission(): MissionTemplate {
    return MISSION_TEMPLATES[this.missionIdx % MISSION_TEMPLATES.length];
  }

  // Missions pay out more each time the player clears a full lap of the
  // template list, so late runs stay worth chasing instead of repeating the
  // same four objectives for the same reward forever.
  private getMissionBonus(m: MissionTemplate): number {
    return m.reward + this.missionLoop * 150 + this.missionLoop * this.missionLoop * 40;
  }

  private advanceMission(kind: MissionKind, amount = 1): void {
    const m = this.getCurrentMission();
    if (m.kind !== kind) return;
    this.missionProgress += amount;
    if (this.missionProgress >= m.target) {
      const bonus = this.getMissionBonus(m);
      const bikeSpec = this.getActiveBikeSpec();
      this.addPoints(bonus);
      this.combo = Math.min(10, this.combo + 1);
      this.comboTimer = Math.max(this.comboTimer, bikeSpec.comboHoldSec);
      this.audio.playTankFull();
      this.flashScreen('green', 0.22);
      this.pushPopup('মিশন সম্পন্ন!', `${m.titleBn} • +${bonus} pts!`, 'bonus');

      this.missionIdx += 1;
      if (this.missionIdx >= MISSION_TEMPLATES.length) {
        this.missionIdx = 0;
        this.missionLoop += 1;
      }
      this.missionProgress = 0;
    }
  }

  private updatePickups(dt: number): void {
    const bikeSpec = this.getActiveBikeSpec();
    for (const pk of this.pickups) {
      if (pk.respawnTimer > 0) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          const loc = this.samplePickupLocation(pk.id + Math.floor(Math.random() * 5));
          pk.x = loc.x;
          pk.y = loc.y;
          pk.z = loc.z;
          pk.mesh.position.set(pk.x, pk.y + 0.92 + Math.sin(pk.phase) * 0.16, pk.z);
          pk.mesh.visible = true;
        }
        continue;
      }

      if (Math.hypot(pk.x - this.playerX, pk.z - this.playerZ) > 360) {
        const loc = this.samplePickupLocation(pk.id + Math.floor(Math.random() * 7));
        pk.x = loc.x;
        pk.y = loc.y;
        pk.z = loc.z;
      }

      pk.phase += dt * 3.2;
      pk.mesh.position.set(pk.x, pk.y + 0.92 + Math.sin(pk.phase) * 0.16, pk.z);
      pk.mesh.rotation.y += dt * 2.8;

      if (Math.abs(pk.z - this.playerZ) < 1.75 && Math.abs(this.playerX - pk.x) < 1.55 && Math.abs(this.playerY - pk.y) < 2.1) {
        pk.respawnTimer = 7.5;
        pk.mesh.visible = false;
        this.collectiblesCount += 1;
        this.advanceMission('pickup', 1);

        if (pk.kind === 'coin') {
          const feverMult = this.combo >= 5 ? 2 : 1;
          const pts = 150 * this.combo * feverMult;
          this.addPoints(pts);
          this.comboTimer = Math.max(this.comboTimer, bikeSpec.comboHoldSec);
          this.audio.playDing(this.combo);
          this.spawnBurst(pk.x, pk.y + 1.0, pk.z, 0xfacc15, 10);
          this.pushPopup('৳ টাকা কয়েন!', `+${pts} pts${feverMult > 1 ? ' (FEVER 2x!)' : ''}`, 'bonus');
        } else if (pk.kind === 'fuel') {
          const fuelGain = bikeSpec.fuelCapacity * 0.18;
          this.fuelAmount = Math.min(bikeSpec.fuelCapacity, this.fuelAmount + fuelGain);
          this.audio.playTankFull();
          this.flashScreen('green', 0.18);
          this.spawnBurst(pk.x, pk.y + 1.0, pk.z, 0x22c55e, 10);
          this.pushPopup('পেট্রোল ক্যান!', `+${Math.round(fuelGain)}L তেল (+18%)`, 'refuel');
        } else {
          this.freeNitroTimer = bikeSpec.nitroDurationSec;
          this.audio.playWhoosh();
          this.flashScreen('amber', 0.16);
          this.spawnBurst(pk.x, pk.y + 1.0, pk.z, 0x38bdf8, 12);
          this.pushPopup('নাইট্রো চার্জ!', `ফ্রি টার্বো বুস্ট (${bikeSpec.nitroDurationSec.toFixed(1)} সে.)`, 'bonus');
        }
      }
    }
  }

  private advanceKurilRampMotion(t: TrafficEntity, step: number): void {
    switch (t.kurilPhase) {
      case 'eb_merge': {
        // Align onto Mohakhali -> Uttara inner lane (x = 136.75) before ramp start (z = -2710.0)
        const dx = 136.75 - t.x;
        const dz = -2710.0 - t.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= Math.max(0.85, step) || t.z <= -2710.0) {
          t.x = 136.75;
          t.z = Math.min(t.z, -2710.0);
          t.dirX = 0;
          t.dirZ = -1;
          t.yaw = 0;
          t.kurilPhase = 'eb_ramp_up';
        } else {
          t.dirX = dx / dist;
          t.dirZ = dz / dist;
          t.yaw = Math.atan2(-t.dirX, -t.dirZ);
          t.x += t.dirX * step;
          t.z += t.dirZ * step;
        }
        return;
      }
      case 'eb_ramp_up': {
        t.dirX = 0;
        t.dirZ = -1;
        t.yaw = 0;
        t.x = 136.75;
        t.z -= step;
        if (t.z <= -2826.75) {
          t.z = -2826.75;
          t.arcAngle = Math.PI;
          t.kurilPhase = 'eb_arc';
        }
        return;
      }
      case 'eb_arc': {
        t.arcAngle -= step / 103.75;
        if (t.arcAngle <= Math.PI / 2) {
          t.x = 240.5;
          t.z = -2930.5;
          t.dirX = 1;
          t.dirZ = 0;
          t.yaw = -Math.PI / 2;
          t.kurilPhase = 'eb_ramp_down';
        } else {
          t.x = 240.5 + 103.75 * Math.cos(t.arcAngle);
          t.z = -2826.75 - 103.75 * Math.sin(t.arcAngle);
          t.dirX = Math.sin(t.arcAngle);
          t.dirZ = Math.cos(t.arcAngle);
          t.yaw = Math.atan2(-t.dirX, -t.dirZ);
        }
        return;
      }
      case 'eb_ramp_down': {
        t.dirX = 1;
        t.dirZ = 0;
        t.yaw = -Math.PI / 2;
        t.z = -2930.5;
        t.x += step;
        if (t.x >= 425.5) {
          t.kurilPhase = 'none';
          t.turnCooldown = 3.5;
        }
        return;
      }
      case 'wb_ramp_up': {
        t.dirX = -1;
        t.dirZ = 0;
        t.yaw = Math.PI / 2;
        t.z = -2909.5;
        t.x -= step;
        if (t.x <= 212.0) {
          t.x = 212.0;
          t.arcAngle = -Math.PI / 2;
          t.kurilPhase = 'wb_arc';
        }
        return;
      }
      case 'wb_arc': {
        t.arcAngle -= step / 62.5;
        if (t.arcAngle <= -Math.PI) {
          t.x = 149.5;
          t.z = -2847.0;
          t.dirX = 0;
          t.dirZ = 1;
          t.yaw = Math.PI;
          t.kurilPhase = 'wb_ramp_down';
        } else {
          t.x = 212.0 + 62.5 * Math.cos(t.arcAngle);
          t.z = -2847.0 + 62.5 * Math.sin(t.arcAngle);
          t.dirX = Math.sin(t.arcAngle);
          t.dirZ = -Math.cos(t.arcAngle);
          t.yaw = Math.atan2(-t.dirX, -t.dirZ);
        }
        return;
      }
      case 'wb_ramp_down': {
        t.dirX = 0;
        t.dirZ = 1;
        t.yaw = Math.PI;
        t.x = 149.5;
        t.z += step;
        if (t.z >= -2775.0) {
          t.z = -2775.0;
          t.kurilPhase = 'wb_merge';
        }
        return;
      }
      case 'wb_merge': {
        // Taper smoothly onto Uttara -> Mohakhali Keep-Left outer lane (x = 147.4)
        const targetX = 147.4;
        const dx = targetX - t.x;
        const dz = -2740.0 - t.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= Math.max(0.85, step)) {
          t.x = targetX;
          t.z = -2740.0;
          t.dirX = 0;
          t.dirZ = 1;
          t.yaw = Math.PI;
          t.kurilPhase = 'none';
          t.turnCooldown = 3.5;
        } else {
          t.dirX = dx / dist;
          t.dirZ = dz / dist;
          t.yaw = Math.atan2(-t.dirX, -t.dirZ);
          t.x += t.dirX * step;
          t.z += t.dirZ * step;
        }
        return;
      }
    }
  }

  private steerTrafficThroughJunctions(t: TrafficEntity): void {
    if (t.kurilPhase !== 'none' || t.turnCooldown > 0) return;

    // 1. Metro Northbound -> Turn East onto Tejgaon Link Road Keep-Left Eastbound lane (z = -1124.5)
    if (Math.abs(t.x) < 10 && t.dirZ < -0.5 && t.z <= -1118 && t.z >= -1127) {
      if (t.id % 4 !== 0) {
        t.x = Math.max(t.x, 1.5);
        t.z = -1124.5;
        t.yaw = -Math.PI / 2;
        t.dirX = 1;
        t.dirZ = 0;
        t.turnCooldown = 3.5;
        return;
      }
      t.turnCooldown = 1.6;
      return;
    }

    // 2. Metro End U-Turn (z <= -1224 -> swing around onto Metro Southbound)
    if (Math.abs(t.x) < 18 && t.dirZ < -0.5 && t.z <= -1224) {
      t.x = t.id % 2 === 0 ? 3.25 : 6.75;
      t.z = -1222;
      t.yaw = Math.PI;
      t.dirX = 0;
      t.dirZ = 1;
      t.turnCooldown = 3.5;
      return;
    }

    // 3. Metro Southbound reaching Farmgate start -> loop back North onto Metro
    if (Math.abs(t.x) < 12 && t.dirZ > 0.5 && t.z >= -14) {
      t.x = t.id % 2 === 0 ? -3.25 : -6.75;
      t.z = -18;
      t.yaw = 0;
      t.dirX = 0;
      t.dirZ = -1;
      t.turnCooldown = 3.5;
      return;
    }

    // 4. Tejgaon Link Road Eastbound -> Merge onto Tejgaon Spine (80% North to Showroom/Mohakhali, 20% South to U-Turn)
    if (t.dirX > 0.5 && Math.abs(t.z - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 10 && t.x >= 133) {
      if (t.id % 5 !== 0) {
        t.x = t.id % 2 === 0 ? 132.6 : 136.75;
        t.z = -1126;
        t.yaw = 0;
        t.dirX = 0;
        t.dirZ = -1;
      } else {
        t.x = 143.25;
        t.z = -1114;
        t.yaw = Math.PI;
        t.dirX = 0;
        t.dirZ = 1;
      }
      t.turnCooldown = 3.5;
      return;
    }

    // 5. Tejgaon Link Road Westbound -> Merge South onto Metro Rail road
    if (t.dirX < -0.5 && Math.abs(t.z - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 10 && t.x <= 6) {
      t.x = t.id % 2 === 0 ? 3.25 : 6.75;
      t.z = -1114;
      t.yaw = Math.PI;
      t.dirX = 0;
      t.dirZ = 1;
      t.turnCooldown = 3.5;
      return;
    }

    // 6. Tejgaon South U-Turn Plaza -> Swing back North toward Tejgaon Showroom / Mohakhali
    if (Math.abs(t.x - CORRIDOR_CONFIG.SPINE_X) < 18 && t.dirZ > 0.5 && t.z >= -1034) {
      t.x = t.id % 2 === 0 ? 132.6 : 136.75;
      t.z = -1036;
      t.yaw = 0;
      t.dirX = 0;
      t.dirZ = -1;
      t.turnCooldown = 3.5;
      return;
    }

    // 7. Spine Southbound at Tejgaon Link -> 45% turn West into Tejgaon Link Road Keep-Left Westbound lane (z = -1115.5)
    if (Math.abs(t.x - CORRIDOR_CONFIG.SPINE_X) < 18 && t.dirZ > 0.5 && t.z >= -1121 && t.z <= -1113) {
      if (t.id % 2 === 0) {
        t.x = 138;
        t.z = -1115.5;
        t.yaw = Math.PI / 2;
        t.dirX = -1;
        t.dirZ = 0;
        t.turnCooldown = 3.5;
        return;
      }
      t.turnCooldown = 1.6;
      return;
    }

    // 8. Spine Northbound at Kuril Ramp 1 Fork (z = -2690..-2712):
    //    - KURIL_RAMP_TO_300FT vehicles enter Upper Ramp 1 directly from Mohakhali -> Uttara (x=136.75, z=-2710) -> 300ft!
    //    - SPINE_TO_UTTARA vehicles stay strictly on straight West bypass lane (131.0..133.25) to Uttara!
    if (Math.abs(t.x - CORRIDOR_CONFIG.SPINE_X) < 18 && t.dirZ < -0.5 && t.z <= -2690 && t.z >= -2712) {
      if (t.routeTag === 'KURIL_RAMP_TO_300FT') {
        t.kurilPhase = 'eb_merge';
        return;
      }
      t.turnCooldown = 2.5;
      return;
    }

    // 9. Uttara End U-Turn -> Swing South back toward Mohakhali
    if (Math.abs(t.x - CORRIDOR_CONFIG.SPINE_X) < 18 && t.dirZ < -0.5 && t.z <= CORRIDOR_CONFIG.UTTARA_UTURN_Z - 12) {
      t.x = t.id % 2 === 0 ? 143.25 : 147.4;
      t.z = CORRIDOR_CONFIG.UTTARA_UTURN_Z - 8;
      t.yaw = Math.PI;
      t.dirX = 0;
      t.dirZ = 1;
      t.turnCooldown = 3.5;
      return;
    }

    // 10. 300ft Eastbound at Purbachal U-Turn -> Loop onto 300ft Keep-Left Westbound South carriageway
    if (t.dirX > 0.5 && t.x >= CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 2) {
      t.x = CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 6;
      t.z =
        t.routeTag === 'KURIL_RAMP_TO_300FT'
          ? -2909.5
          : CORRIDOR_CONFIG.EXPRESSWAY_INBOUND_LANES_Z[t.id % 3];
      t.yaw = Math.PI / 2;
      t.dirX = -1;
      t.dirZ = 0;
      t.turnCooldown = 3.5;
      return;
    }

    // 11. 300ft Westbound approaching Kuril Lower Return Flyover (x <= 395): climb Lower Flyover back to Mohakhali!
    if (t.dirX < -0.5 && t.x <= 395 && t.x >= 375 && Math.abs(t.z - -2909.5) < 6.5) {
      t.z = -2909.5;
      t.kurilPhase = 'wb_ramp_up';
      return;
    }

    // Ground-level Kuril 300ft Westbound (outer lanes) -> Merge South onto Banani/Mohakhali Spine
    if (t.dirX < -0.5 && t.x <= 150) {
      t.x = t.id % 2 === 0 ? 143.25 : 147.4;
      t.z = -2904;
      t.yaw = Math.PI;
      t.dirX = 0;
      t.dirZ = 1;
      t.turnCooldown = 3.5;
    }
  }

  private updateTraffic(dt: number): void {
    const nearMetro = Math.abs(this.playerX) < 160 && this.playerZ > CORRIDOR_CONFIG.METRO_EXT_MIN_Z - 260;
    const cityCullDist = this.isMobileGpu ? 165 : 280;
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const canCullBehind = this.gameState === GameState.PLAYING;

    for (const t of this.traffic) {
      if (t.hitCooldown > 0) t.hitCooldown -= dt;
      if (t.turnCooldown > 0) t.turnCooldown = Math.max(0, t.turnCooldown - dt);

      if (t.wrecked) {
        t.wreckTimer -= dt;
        t.rig.group.position.y = THREE.MathUtils.damp(t.rig.group.position.y, t.y - 2.5, 4, dt);
        if (t.wreckTimer <= 0) {
          this.recycleVehicle(t);
        }
        continue;
      }

      if (t.isCityVehicle && !nearMetro) {
        t.rig.group.visible = false;
        continue;
      }

      if (t.frozen) {
        t.currentSpeed = 0;
        continue;
      }

      t.lookaheadTimer -= dt;
      if (t.lookaheadTimer <= 0) {
        t.lookaheadTimer = 0.14;
        t.targetSpeed = this.computeTrafficTargetSpeed(t);
      }

      t.currentSpeed = THREE.MathUtils.damp(t.currentSpeed, t.targetSpeed, 6, dt);
      const step = t.currentSpeed * dt;

      if (!t.isCityVehicle && t.kurilPhase !== 'none') {
        this.advanceKurilRampMotion(t, step);
      } else {
        t.x += t.dirX * step;
        t.z += t.dirZ * step;
        // Ground vehicles travel straight in their own lanes beside straight flyovers;
        // only Kuril Interchange ramps gently separate outer bypass lanes around Ramp 1 & Ramp 2.
        if (!t.isCityVehicle && Math.abs(t.x - CORRIDOR_CONFIG.SPINE_X) < 18 && t.y < 0.35 && !t.deckId) {
          if (t.dirZ < -0.5 && t.routeTag !== 'KURIL_RAMP_TO_300FT') {
            if (t.z <= -2688 && t.z >= -2840) {
              t.x = THREE.MathUtils.damp(t.x, 131.6, 6, dt);
            } else if (t.z < -2840 && t.z >= -2885) {
              t.x = THREE.MathUtils.damp(t.x, 132.6, 5, dt);
            } else if (t.laneIdx === 0 && Math.abs(t.x - 132.6) > 0.25) {
              t.x = THREE.MathUtils.damp(t.x, 132.6, 5, dt);
            }
          } else if (t.dirZ > 0.5) {
            if (t.z <= -2745 && t.z >= -2865) {
              t.x = THREE.MathUtils.damp(t.x, 143.25, 6, dt);
            } else if (t.laneIdx === 3 && Math.abs(t.x - 147.4) > 0.25) {
              t.x = THREE.MathUtils.damp(t.x, 147.4, 5, dt);
            }
          }
        }
      }

      const relX = t.x - this.playerX;
      const relZ = t.z - this.playerZ;
      const distSq = relX * relX + relZ * relZ;

      if (!t.isCityVehicle) {
        this.steerTrafficThroughJunctions(t);
        if (distSq > 320 * 320) {
          this.recycleVehicle(t);
          continue;
        }
        if (distSq > 40 * 40) t.nearMissedThisPass = false;
      } else {
        const lane = this.world.cityLanes[t.laneIdx];
        if (lane.axis === 'NS') {
          if (t.z < -GAME_CONFIG.LOOP_LENGTH) t.z += GAME_CONFIG.LOOP_LENGTH;
          if (t.z > 0) t.z -= GAME_CONFIG.LOOP_LENGTH;
        } else {
          if (t.x < lane.minRange || t.x > lane.maxRange) {
            const entryX = t.dirX > 0 ? lane.minRange + 1 : lane.maxRange - 1;
            const blocked = this.traffic.some(
              (o) => o.id !== t.id && !o.wrecked && o.isCityVehicle && o.laneIdx === t.laneIdx && Math.abs(o.x - entryX) < 10
            );
            t.x = blocked ? (t.dirX > 0 ? lane.minRange - 8 : lane.maxRange + 8) : entryX;
          }
        }
      }

      // Visibility culling for far-off city vehicles and vehicles far behind the chase camera
      let isVisible = true;
      if (t.isCityVehicle) {
        isVisible = Math.abs(relZ) <= cityCullDist && Math.abs(relX) <= 180;
        if (isVisible && this.isMobileGpu && canCullBehind && relX * fwdX + relZ * fwdZ < -45) {
          isVisible = false;
        }
      } else if (this.isMobileGpu) {
        if (distSq > 220 * 220) {
          isVisible = false;
        } else if (canCullBehind && relX * fwdX + relZ * fwdZ < -45) {
          isVisible = false;
        }
      }
      t.rig.group.visible = isVisible;
      if (!isVisible) continue;

      const wheelSpin = (t.currentSpeed / 0.35) * dt;
      for (const w of t.rig.wheels) w.rotation.x -= wheelSpin;

      // Flyover behaviour (correct lanes, no wrong-way): the divided flyover deck
      // carries the INNER lane of each direction (northbound x=136.75 on the west
      // half, southbound x=143.25 on the east half) — they ride up and over. The
      // OUTER lanes (northbound x=132.6, southbound x=147.4) travel straight on
      // the ground service lanes alongside the flyover with zero swerving.
      const surf = sampleDhakaSurface(t.x, t.z, t.y, t.dirX, t.dirZ, t.deckId);
      t.y = surf.groundY;
      t.deckId = surf.deckId;
      t.rig.group.position.set(t.x, t.y, t.z);
      t.rig.group.rotation.x = surf.pitchRad;
      t.rig.group.rotation.z = 0;
      const yawDiff = wrapAngleRad(t.yaw - t.rig.group.rotation.y);
      t.rig.group.rotation.y = wrapAngleRad(t.rig.group.rotation.y + yawDiff * Math.min(1, dt * 12));
    }
  }

  private computeTrafficTargetSpeed(t: TrafficEntity): number {
    let target = t.baseSpeed;
    const spec = VEHICLE_SPECS[t.kind];
    const stopGap = spec.halfLength * 0.58 + 5.5;

    // 1. Slow/yield if player is directly ahead on same level
    if (Math.abs(this.playerY - t.y) < 1.8) {
      const pdx = this.playerX - t.x;
      const pdz = this.playerZ - t.z;
      const pAlong = pdx * t.dirX + pdz * t.dirZ;
      const pLateral = Math.abs(pdx * t.dirZ - pdz * t.dirX);
      if (pAlong > 0.5 && pAlong < stopGap + 3.5 && pLateral < spec.halfWidth * 0.58 + 1.0) {
        target = Math.min(target, 2.5);
      }
    }

    // 2. Car-following in lane + perpendicular junction yield
    for (const other of this.traffic) {
      if (other.id === t.id || other.wrecked || Math.abs(other.y - t.y) > 1.8) continue;
      const otherSpec = VEHICLE_SPECS[other.kind];
      const combinedHalf = (spec.halfLength + otherSpec.halfLength) * 0.58;
      const odx = other.x - t.x;
      const odz = other.z - t.z;
      const along = odx * t.dirX + odz * t.dirZ;
      const lat = Math.abs(odx * t.dirZ - odz * t.dirX);
      const dirDot = t.dirX * other.dirX + t.dirZ * other.dirZ;

      if (dirDot > 0.7) {
        if (along > 0.35 && along < combinedHalf + 6.5 && lat < 1.45) {
          if (other.currentSpeed < 1.2 && along < combinedHalf + 3.2) {
            return 0;
          }
          target = Math.min(target, other.currentSpeed * 0.88);
        }
      } else if (Math.abs(dirDot) < 0.45) {
        const crossWidth = otherSpec.halfLength * 0.58 + spec.halfWidth * 0.58 + 1.2;
        if (along > 0.4 && along < combinedHalf + 7.5 && lat < crossWidth) {
          return 0;
        }
      }
    }

    // 3. Stop for pedestrian directly ahead
    if (t.y < 1.2) {
      for (const p of this.pedestrians) {
        if (p.mode === 'knocked') continue;
        const dx = p.x - t.x;
        const dz = p.z - t.z;
        const along = dx * t.dirX + dz * t.dirZ;
        const lat = Math.abs(dx * t.dirZ - dz * t.dirX);
        if (along > 0.4 && along < stopGap + 2.5 && lat < 1.35) {
          return 0;
        }
      }
    }

    // 4a. All N-S Traffic obeys nsPhase stop lines behind crosswalks
    if (Math.abs(t.dirZ) > 0.5 && t.y < 1.2) {
      for (const inter of this.world.intersections) {
        if (Math.abs(t.x - inter.baseX) > 70) continue;
        if (inter.nsPhase !== 'RED' && inter.nsPhase !== 'YELLOW') continue;
        const stopLineZ = inter.baseZ + (t.dirZ < 0 ? 11.8 : -11.8);
        const dz = (stopLineZ - t.z) * t.dirZ;
        if (dz > -0.6 && dz < 16.5) {
          return 0;
        }
      }
    } else if (t.isCityVehicle && Math.abs(t.dirX) > 0.5) {
      const lane = this.world.cityLanes[t.laneIdx];
      if (lane?.isSignalizedEw) {
        for (const inter of this.world.intersections) {
          if (inter.baseX !== 0 || Math.abs(inter.baseZ - t.z) > 8) continue;
          if (inter.ewPhase !== 'RED' && inter.ewPhase !== 'YELLOW') continue;
          const stopLineX = t.dirX > 0 ? -13.2 : 13.2;
          const dx = (stopLineX - t.x) * t.dirX;
          if (dx > -0.6 && dx < 16.0) {
            return 0;
          }
        }
      } else {
        const stopLineX = t.dirX > 0 ? -13.0 : 13.0;
        const dx = (stopLineX - t.x) * t.dirX;
        if (dx > -0.4 && dx < 10.0) {
          if (Math.abs(this.playerX) < 11.5 && Math.abs(this.playerZ - t.z) < 26) {
            return 0;
          }
          for (const other of this.traffic) {
            if (other.id === t.id || other.wrecked || other.isCityVehicle) continue;
            if (Math.abs(other.x) < 12 && Math.abs(other.z - t.z) < 22 && other.currentSpeed > 1.8) {
              return 0;
            }
          }
        }
      }
    }

    return target;
  }

  private recycleVehicle(t: TrafficEntity): void {
    const smashRank = this.getActiveBikeSpec().smashRank;
    if (!t.isCityVehicle) {
      let chosenKind = pickWeightedKind(false, smashRank);
      if (smashRank >= 3 && VEHICLE_SPECS[chosenKind].smashRank >= 3) {
        const activeTitans = this.traffic.filter(
          (o) => !o.isCityVehicle && !o.wrecked && VEHICLE_SPECS[o.kind].smashRank >= 3
        ).length;
        if (activeTitans >= GAME_CONFIG.TITAN_TRAFFIC_CAP) {
          chosenKind = pickWeightedKind(false, 2);
        }
      }

      const fwdX = -Math.sin(this.playerYaw);
      const fwdZ = -Math.cos(this.playerYaw);

      // Recycle onto player's active highway corridor (300ft / Tejgaon Link / Spine / Metro)
      t.kurilPhase = 'none';
      t.arcAngle = 0;

      if (this.playerX > 165) {
        // 300 Feet 6-Lane Purbachal Expressway (Keep-Left + Westbound Kuril Lower Flyover climbers)
        t.routeTag = t.id % 3 === 0 ? 'KURIL_RAMP_TO_300FT' : 'EXPRESSWAY_300FT';
        const goEast = Math.random() < (fwdX >= 0 ? 0.58 : 0.42);
        const lanesZ = goEast
          ? CORRIDOR_CONFIG.EXPRESSWAY_OUTBOUND_LANES_Z
          : CORRIDOR_CONFIG.EXPRESSWAY_INBOUND_LANES_Z;
        const laneZ =
          t.routeTag === 'KURIL_RAMP_TO_300FT'
            ? goEast
              ? -2930.5
              : -2909.5
            : lanesZ[Math.floor(Math.random() * lanesZ.length)];
        const yaw = goEast ? -Math.PI / 2 : Math.PI / 2;
        const aheadSign = fwdX >= 0 ? 1 : -1;
        // Keep ground spawns east of flyover ramp touchdowns (x >= 435) on middle lanes (-2930.5/-2909.5)
        const minGroundX = laneZ === -2930.5 || laneZ === -2909.5 ? 435 : 225;
        let newX = THREE.MathUtils.clamp(
          this.playerX + aheadSign * (100 + Math.random() * 115),
          minGroundX,
          CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 20
        );
        for (const other of this.traffic) {
          if (other.id !== t.id && !other.isCityVehicle && Math.abs(other.z - laneZ) < 1.5 && Math.abs(other.x - newX) < 14) {
            newX += aheadSign * 18;
          }
        }
        newX = THREE.MathUtils.clamp(newX, minGroundX, CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 20);
        this.spawnTrafficSlot(t, chosenKind, laneZ, newX, yaw);
        return;
      }

      if (
        this.playerX >= 12 &&
        this.playerX < 126 &&
        Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 65
      ) {
        // Tejgaon Link Road (x = 0..140, z = -1120) — Keep-Left: Eastbound North (-1124.5), Westbound South (-1115.5)
        t.routeTag = 'METRO_LOCAL';
        if (Math.random() < 0.58) {
          const goEast = Math.random() < (fwdX >= 0 ? 0.65 : 0.35);
          const laneZ = goEast ? -1124.5 : -1115.5;
          const yaw = goEast ? -Math.PI / 2 : Math.PI / 2;
          const newX = goEast ? 10 + Math.random() * 60 : 80 + Math.random() * 52;
          this.spawnTrafficSlot(t, chosenKind, laneZ, newX, yaw);
        } else {
          const laneIdx = pickArteryLaneForKind(chosenKind);
          const laneX = CORRIDOR_CONFIG.SPINE_LANES[laneIdx];
          const yaw = laneX > CORRIDOR_CONFIG.SPINE_X ? Math.PI : 0;
          const newZ = -1045 - Math.random() * 240;
          t.laneIdx = laneIdx;
          this.spawnTrafficSlot(t, chosenKind, newZ, laneX, yaw);
        }
        return;
      }

      if (this.playerX >= 100 && this.playerX <= 165) {
        // Tejgaon -> Mohakhali -> Banani -> Kuril -> Uttara Spine
        if (this.playerZ > -1260 && Math.random() < 0.25) {
          t.routeTag = 'METRO_LOCAL';
          const newX = 28 + Math.random() * 90;
          this.spawnTrafficSlot(t, chosenKind, -1124.5, newX, -Math.PI / 2);
          return;
        }

        // Strict conflict-free split around Banani/Kuril: half SPINE_TO_UTTARA (straight), half KURIL_RAMP_TO_300FT (Upper flyover ramp)
        t.routeTag =
          this.playerZ < -2960
            ? 'SPINE_TO_UTTARA'
            : t.id % 2 === 0
              ? 'SPINE_TO_UTTARA'
              : 'KURIL_RAMP_TO_300FT';

        if (t.routeTag === 'KURIL_RAMP_TO_300FT' && this.playerZ < -2480 && this.playerZ > -2960) {
          // Spawn along Banani Deck (top, never under viaduct!), past Banani touchdown -> Kuril Ramp 1, or on Upper Arc
          if (this.playerZ > -2660 && Math.random() < 0.45) {
            const bananiF = SPINE_STRAIGHT_FLYOVERS[1];
            const newZ = THREE.MathUtils.clamp(
              this.playerZ - (80 + Math.random() * 85),
              bananiF.endZ + 12,
              bananiF.startZ - 12
            );
            const deckY =
              evalStraightZFlyover(
                136.75,
                newZ,
                CORRIDOR_CONFIG.SPINE_X,
                4.65,
                bananiF.startZ,
                bananiF.rampLen,
                bananiF.endZ,
                bananiF.peakY
              ) ?? bananiF.peakY;
            t.laneIdx = 1;
            this.spawnTrafficSlot(t, chosenKind, newZ, 136.75, 0, { deckId: bananiF.id, prevY: deckY });
          } else if (Math.random() < 0.52) {
            const newZ = -2684 - Math.random() * 20;
            t.laneIdx = 1;
            this.spawnTrafficSlot(t, chosenKind, newZ, 136.75, 0);
          } else {
            const angle = Math.PI * (0.62 + Math.random() * 0.34);
            const newX = 240.5 + 103.75 * Math.cos(angle);
            const newZ = -2826.75 - 103.75 * Math.sin(angle);
            const yaw = Math.atan2(-Math.sin(angle), -Math.cos(angle));
            t.kurilPhase = 'eb_arc';
            t.arcAngle = angle;
            this.spawnTrafficSlot(t, chosenKind, newZ, newX, yaw);
            t.y = 10.6;
          }
          return;
        }

        let laneIdx = pickArteryLaneForKind(chosenKind);
        let laneX = CORRIDOR_CONFIG.SPINE_LANES[laneIdx];
        let yaw = laneX > CORRIDOR_CONFIG.SPINE_X ? Math.PI : 0;
        const aheadSign = fwdZ <= 0 ? -1 : 1;
        let newZ = THREE.MathUtils.clamp(
          this.playerZ + aheadSign * (100 + Math.random() * 110),
          CORRIDOR_CONFIG.SPINE_MIN_Z + 55,
          CORRIDOR_CONFIG.SPINE_MAX_Z - 25
        );
        for (const other of this.traffic) {
          if (other.id !== t.id && !other.isCityVehicle && Math.abs(other.x - laneX) < 2.2 && Math.abs(other.z - newZ) < 14) {
            newZ += aheadSign * 18;
          }
        }
        newZ = THREE.MathUtils.clamp(newZ, CORRIDOR_CONFIG.SPINE_MIN_Z + 55, CORRIDOR_CONFIG.SPINE_MAX_Z - 25);

        // Keep ground spawns cleanly clear of Ramp 1 (x=136.75, z=-2700..-2840) & Ramp 2 (x=149.5, z=-2855..-2745)
        if (yaw === 0 && newZ <= -2690 && newZ >= -2855) {
          laneIdx = 0;
          laneX = t.routeTag === 'KURIL_RAMP_TO_300FT' ? 136.75 : 131.6;
          if (t.routeTag === 'KURIL_RAMP_TO_300FT' && newZ < -2710) {
            newZ = -2688;
          }
        }
        if (yaw === Math.PI && newZ <= -2745 && newZ >= -2865) {
          laneIdx = 2;
          laneX = 143.25;
        }

        // Across ALL 4 straight Spine flyovers (Mohakhali, Banani, Airport, Jashimuddin):
        // Never spawn vehicles underneath a viaduct! Inner lanes spawn cleanly ON TOP of the deck,
        // and outer lanes stay on their exact straight ground service lanes (132.6 / 147.4).
        let deckHint: { deckId: string; prevY: number } | undefined;
        for (const f of SPINE_STRAIGHT_FLYOVERS) {
          if (newZ <= f.startZ && newZ >= f.endZ) {
            const isInner = laneIdx === 1 || laneIdx === 2;
            const deckY = evalStraightZFlyover(
              CORRIDOR_CONFIG.SPINE_X,
              newZ,
              CORRIDOR_CONFIG.SPINE_X,
              4.65,
              f.startZ,
              f.rampLen,
              f.endZ,
              f.peakY
            );
            if (isInner && deckY !== null && deckY > 0.15) {
              laneX = CORRIDOR_CONFIG.SPINE_LANES[laneIdx];
              deckHint = { deckId: f.id, prevY: deckY };
            } else {
              laneIdx = yaw === Math.PI ? 3 : 0;
              laneX = CORRIDOR_CONFIG.SPINE_LANES[laneIdx];
            }
            break;
          }
        }

        t.laneIdx = laneIdx;
        this.spawnTrafficSlot(t, chosenKind, newZ, laneX, yaw, deckHint);
        return;
      }

      // Metro Corridor (0 .. -1220) + Tejgaon turnoff stream when player is past -880
      t.routeTag = 'METRO_LOCAL';
      if (this.playerZ < -880 && Math.random() < 0.45) {
        if (Math.random() < 0.5) {
          const newX = 12 + Math.random() * 100;
          this.spawnTrafficSlot(t, chosenKind, -1124.5, newX, -Math.PI / 2);
        } else {
          const laneIdx = Math.random() < 0.5 ? 0 : 1;
          const laneX = GAME_CONFIG.ARTERY_LANES[laneIdx];
          const newZ = -940 - Math.random() * 168;
          t.laneIdx = laneIdx;
          this.spawnTrafficSlot(t, chosenKind, newZ, laneX, 0);
        }
        return;
      }

      const laneIdx = pickArteryLaneForKind(chosenKind);
      const laneX = GAME_CONFIG.ARTERY_LANES[laneIdx];
      const yaw = laneX > 0 ? Math.PI : 0;
      const aheadSign = fwdZ <= 0 ? -1 : 1;
      let newZ = THREE.MathUtils.clamp(
        this.playerZ + aheadSign * (100 + Math.random() * 110),
        -1215,
        -20
      );
      for (const other of this.traffic) {
        if (other.id !== t.id && !other.isCityVehicle && Math.abs(other.x - laneX) < 1.5 && Math.abs(other.z - newZ) < 14) {
          newZ += aheadSign * 18;
        }
      }
      newZ = THREE.MathUtils.clamp(newZ, -1215, -20);
      t.laneIdx = laneIdx;
      this.spawnTrafficSlot(t, chosenKind, newZ, laneX, yaw);
    } else {
      const laneIdx = Math.floor(Math.random() * this.world.cityLanes.length);
      const lane = this.world.cityLanes[laneIdx];
      const pt = this.sampleCityLanePoint(lane, Math.random());
      t.laneIdx = laneIdx;
      this.spawnTrafficSlot(t, pickWeightedKind(true, smashRank), pt.z, pt.x, pt.yaw);
      t.baseSpeed = Math.min(t.baseSpeed, 10.5);
      t.currentSpeed = t.baseSpeed;
    }
  }

  private updatePedestrians(dt: number): void {
    for (const p of this.pedestrians) {
      if (p.knockTimer > 0) {
        p.knockTimer -= dt;
        p.x += p.knockVx * dt;
        p.z += p.knockVz * dt;
        p.rig.group.position.y = Math.max(0.05, p.rig.group.position.y + p.knockVy * dt);
        p.knockVy -= 20 * dt;
        p.rig.group.rotation.x = Math.PI * 0.45;
        p.rig.group.position.set(p.x, p.rig.group.position.y, p.z);
        if (p.knockTimer <= 0) {
          p.mode = p.isCrosswalk ? 'crossing' : 'sidewalk';
          p.x = p.homeX;
          p.z = p.baseZ;
          p.rig.group.rotation.set(0, 0, 0);
          p.rig.angryBadge.visible = false;
        }
        continue;
      }

      if (
        p.mode === 'chasing' &&
        (this.gameState === GameState.PLAYING || this.gameState === GameState.CRASHED)
      ) {
        p.angerTimer -= dt;
        const dx = this.playerX - p.x;
        const dz = this.playerZ - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          const chaseSpd = this.gameState === GameState.CRASHED ? 7.8 : 5.2;
          p.x += (dx / dist) * chaseSpd * dt;
          p.z += (dz / dist) * chaseSpd * dt;
          p.rig.group.rotation.y = Math.atan2(dx, dz);
          p.walkPhase += dt * 13;
        } else {
          p.walkPhase += dt * 16;
        }
        if (this.gameState === GameState.PLAYING && (p.angerTimer <= 0 || dist > 48)) {
          p.mode = p.isCrosswalk ? 'crossing' : 'sidewalk';
          p.rig.angryBadge.visible = false;
        }
      } else {
        // Cull animation updates for far-away or behind-camera pedestrians
        const pedCullDist = this.isMobileGpu ? 105 : 180;
        const pRelX = p.x - this.playerX;
        const pRelZ = p.z - this.playerZ;
        const pedFwdDot =
          this.isMobileGpu && this.gameState === GameState.PLAYING
            ? pRelX * -Math.sin(this.playerYaw) + pRelZ * -Math.cos(this.playerYaw)
            : 0;
        if (Math.hypot(pRelX, pRelZ) > pedCullDist || pedFwdDot < -28) {
          p.rig.group.visible = false;
          continue;
        }
        p.rig.group.visible = true;

        const pdx = p.x - this.playerX;
        const pdz = p.z - this.playerZ;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist < 7.5 && Math.abs(this.forwardSpeed) > 12 && !p.isCrosswalk && this.playerY < 1.2) {
          p.mode = 'fleeing';
          const awayX = pdx >= 0 ? 1 : -1;
          p.x += awayX * 4.0 * dt;
          p.walkPhase += dt * 12;
        } else if (p.isCrosswalk) {
          p.mode = 'crossing';
          const inter = this.world.intersections.find(
            (node) => node.baseX === 0 && Math.abs(node.baseZ - p.baseZ) < 12
          );
          const canWalk = !inter || inter.nsPhase !== 'GREEN' || Math.abs(p.x) < 9.9;
          p.rig.group.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          if (canWalk) {
            p.x += p.dir * p.walkSpeed * dt;
            if (p.x > 11.2) p.dir = -1;
            if (p.x < -11.2) p.dir = 1;
            p.walkPhase += dt * p.walkSpeed * 3.8;
          } else {
            p.walkPhase = 0;
          }
        } else {
          p.mode = 'sidewalk';
          if (p.homeX > 200) {
            // 300ft Neela Market sidewalk walkers patrol along X
            p.x += p.dir * p.walkSpeed * dt;
            if (Math.abs(p.x - p.homeX) > 16) p.dir *= -1;
            p.rig.group.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else {
            p.z += p.dir * p.walkSpeed * dt;
            if (Math.abs(p.z - p.baseZ) > 16) p.dir *= -1;
            p.rig.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
          }
          p.walkPhase += dt * p.walkSpeed * 3.8;
        }
      }

      const swing = Math.sin(p.walkPhase) * 0.55;
      p.rig.leftLeg.rotation.x = swing;
      p.rig.rightLeg.rotation.x = -swing;
      p.rig.leftArm.rotation.x = -swing * 0.7;
      p.rig.rightArm.rotation.x = swing * 0.7;

      const groundY = p.isCrosswalk || Math.abs(p.x) < 9.6 ? 0.02 : 0.14;
      p.rig.group.position.set(p.x, groundY, p.z);
    }
  }

  private angerNearbyWitnesses(originX: number, originZ: number): void {
    if (this.playerY > 1.2) return;
    let activeChasers = 0;
    for (const p of this.pedestrians) {
      if (p.mode === 'chasing') activeChasers += 1;
    }
    if (activeChasers >= 4) return;

    let angered = 0;
    for (const p of this.pedestrians) {
      if (p.mode === 'knocked' || p.mode === 'chasing') continue;
      const dist = Math.hypot(p.x - originX, p.z - originZ);
      if (dist < 22 && angered < 2 && activeChasers + angered < 4) {
        p.mode = 'chasing';
        p.angerTimer = 8.5;
        p.rig.angryBadge.visible = true;
        angered += 1;
      }
    }
    if (angered > 0) {
      this.pushPopup('জনতা ক্ষেপে গেছে!', 'থামলেই ধরে পিটাবে — জোরে চালিয়ে যান!', 'warning');
    }
  }

  private checkTrafficCollisions(speedKmh: number, isBoosting: boolean): void {
    const bikeSpec = this.getActiveBikeSpec();
    const isApexTitan = bikeSpec.id === 'karizma_210';
    const bikeHalfW = isApexTitan ? 0.38 : 0.32;
    const bikeHalfL = isApexTitan ? 0.76 : 0.65;
    // Player's exact flyover deck lock (null when on the ground; e.g. 'flyover_kuril_eb' / 'flyover_kuril_wb').
    const playerDeck = this.playerDeckId;

    for (const t of this.traffic) {
      if (t.wrecked || t.hitCooldown > 0 || !t.rig.group.visible) continue;
      if (Math.abs(this.playerY - t.y) > 1.85) continue;
      // Same-deck guard (defense in depth): never collide with traffic on a different
      // elevated deck or ground vs elevated ramp, while still allowing collisions right
      // at the ground-to-ramp mouth (<= 0.6m).
      if (playerDeck !== t.deckId && (this.playerY > 0.6 || t.y > 0.6)) continue;

      const spec = VEHICLE_SPECS[t.kind];
      const scale = 0.58;
      const absDirX = Math.abs(t.dirX);
      const absDirZ = Math.abs(t.dirZ);
      const tHalfW = (spec.halfWidth * absDirZ + spec.halfLength * absDirX) * scale;
      const tHalfL = (spec.halfLength * absDirZ + spec.halfWidth * absDirX) * scale;

      const dx = Math.abs(this.playerX - t.x);
      const dz = Math.abs(this.playerZ - t.z);

      if (dx < bikeHalfW + tHalfW && dz < bikeHalfL + tHalfL) {
        t.hitCooldown = 0.45;

        // Apex Titan power does not extend to police: a police contact ends
        // the ride instead of treating officers / emergency units as wreckage.
        if (isApexTitan && (t.kind === 'police' || t.kind === 'rab')) {
          this.triggerBigCrash(
            'চতুর্থ বাইক দিয়ে পুলিশ চুরমার করা যাবে না! পুলিশের সাথে সংঘর্ষ — গেম শেষ!',
            '4th bike cannot smash police! Police contact ends the ride.',
            true
          );
          return;
        }

        const canSmash = bikeSpec.smashRank >= spec.smashRank;

        if (!canSmash) {
          if (Math.abs(this.forwardSpeed) > 11) {
            const smashHintBn =
              spec.smashRank === 2
                ? 'এটি ভাঙতে শোরুম থেকে হিরো এক্সট্রিম ১২৫আর বেছে নিন!'
                : spec.smashRank === 3
                  ? 'এটি ভাঙতে শোরুম থেকে এক্সট্রিম ১৬০আর বেছে নিন!'
                  : 'এটি ভাঙতে শোরুম থেকে হিরো এক্সট্রিম ২৫০আর বেছে নিন!';
            const smashHintEn =
              spec.smashRank === 2
                ? 'Select the Hero Xtreme 125R in the showroom to smash it!'
                : spec.smashRank === 3
                  ? 'Select the Hero Xtreme 160R in the showroom to smash heavy vehicles!'
                  : 'Select the Hero Xtreme 250R in the showroom to smash the biggest vehicles!';
            this.triggerBigCrash(
              `${spec.nameBn}-এর সাথে ধাক্কা! ${smashHintBn}`,
              `Crashed with ${spec.nameEn}! ${smashHintEn}`
            );
            return;
          } else {
            this.forwardSpeed = -Math.sign(this.forwardSpeed || 1) * 3.5;
            this.lateralSlip = 0;
            this.suspVel -= 2.2;
            this.playerX += this.playerX < t.x ? -0.75 : 0.75;
            this.cameraShake = 0.35;
            this.audio.playThud();
            this.audio.playRiderTellOtherVehicles();
            this.triggerHaptic([35, 20, 30], 120);
          }
        } else {
          if (Math.abs(this.forwardSpeed) > 4.5 || isBoosting) {
            const impactScale = isApexTitan ? 1.55 : 1;
            t.wrecked = true;
            t.wreckTimer = 0.35;
            t.rig.group.position.y = t.y - 2.5;

            this.wrecksCount += 1;
            this.advanceMission('smash', spec.smashRank >= 2 ? 2 : 1);
            const feverMult = this.combo >= 5 ? 1.5 : 1;
            const pts = Math.round(spec.scoreValue * this.combo * feverMult);
            this.addPoints(pts);
            this.combo = Math.min(10, this.combo + 1);
            this.comboTimer = bikeSpec.comboHoldSec;

            // Keep collision response reciprocal without injecting speed or
            // reversing travel. A stronger impact changes dynamics, not which
            // vehicles are eligible to be smashed. The struck vehicle's
            // reaction is `wrecked`; the rider receives knockback, suspension
            // recoil and impact feedback.
            const lateralX = Math.cos(this.playerYaw);
            const lateralZ = -Math.sin(this.playerYaw);
            const vehicleLateral =
              (t.x - this.playerX) * lateralX + (t.z - this.playerZ) * lateralZ;
            const knockSide = vehicleLateral >= 0 ? -1 : 1;
            const knockback = (isApexTitan ? 3.2 : 1.4) * (spec.smashRank >= 2 ? 1.15 : 1);
            this.forwardSpeed *= isApexTitan ? 0.94 : 0.9;
            this.lateralSlip = knockSide * knockback;
            this.suspVel -= (spec.smashRank >= 2 ? 2.6 : 1.6) * impactScale;
            this.postHitRecoveryTimer = 0.65;
            const shakeAmount = (spec.smashRank >= 2 ? 0.62 : 0.44) * impactScale;
            this.cameraShake = Math.max(this.cameraShake, shakeAmount);

            if (this.playMode !== 'traffic' && this.smashSoundsThisFrame < 3) {
              this.smashSoundsThisFrame += 1;
              this.audio.playSmash();
            }
            if (t.kind === 'police' || t.kind === 'rab') {
              this.audio.playRiderBullyingPolice();
            } else if (spec.smashRank === 1) {
              this.audio.playRiderShoutAtSmallVehicles();
            }
            const hapticPattern = spec.smashRank >= 2 ? [45, 20, 65] : [30, 15, 40];
            this.triggerHaptic(
              isApexTitan ? hapticPattern.map((strength) => Math.round(strength * impactScale)) : hapticPattern,
              80
            );
            if (this.wrecksCount % 3 === 2) {
              this.audio.playAccidentAnnouncement();
            }
            this.flashScreen('amber', isApexTitan ? 0.22 : 0.16);
            this.spawnBurst(
              t.x,
              t.y + 0.7,
              t.z,
              0xf97316,
              Math.round((spec.smashRank >= 2 ? 20 : 14) * impactScale)
            );
            this.spawnDebrisBurst(
              t.x,
              t.y + 0.5,
              t.z,
              Math.round((spec.smashRank >= 2 ? 10 : 6) * impactScale)
            );

            if (this.fuelSystemEnabled && t.kind === 'oil_tanker') {
              const tankBoost = bikeSpec.fuelCapacity * 0.2;
              this.fuelAmount = Math.min(bikeSpec.fuelCapacity, this.fuelAmount + tankBoost);
              this.pushPopup(`${spec.nameBn} চুরমার!`, `+${pts} pts • +20% তেল রিফিল!`, 'refuel');
            } else {
              this.pushPopup(`${spec.nameBn} চুরমার!`, `+${pts} pts • x${this.combo}`, 'bonus');
            }
            this.checkPoliceAndHeliTriggers();
            if (this.wrecksCount >= 10 || this.ruleBreakCount >= 4 || t.kind === 'police' || t.kind === 'rab') {
              const heatGain = t.kind === 'police' || t.kind === 'rab' ? 1.25 : 0.42;
              this.addPoliceHeat(heatGain);
            }
            this.angerNearbyWitnesses(t.x, t.z);
          } else {
            this.forwardSpeed *= 0.45;
            this.lateralSlip = 0;
            this.suspVel -= 1.4;
            this.playerX += this.playerX < t.x ? -0.65 : 0.65;
            this.audio.playThud();
            this.audio.playRiderTellOtherVehicles();
            this.triggerHaptic(32, 120);
          }
        }
      } else if (
        !t.nearMissedThisPass &&
        speedKmh >= 45 &&
        dz < bikeHalfL + tHalfL + 0.45 &&
        dx < bikeHalfW + tHalfW + 1.45
      ) {
        t.nearMissedThisPass = true;
        this.nearMissCount += 1;
        this.advanceMission('nearMiss', 1);
        this.combo = Math.min(10, this.combo + 1);
        this.comboTimer = bikeSpec.comboHoldSec;
        const pts = 60 * this.combo;
        this.addPoints(pts);
        this.audio.playDing(this.combo);
        if (spec.smashRank === 1) this.audio.playRiderShoutAtSmallVehicles();
        this.pushPopup('কাছাকাছি কাট!', `NEAR MISS +${pts} • x${this.combo}`, 'bonus');
      }
    }
  }

  private checkPedestrianInteractions(isBoosting: boolean): void {
    if (this.playerY > 1.2) return;
    const absSpd = Math.abs(this.forwardSpeed);
    const isMovingFastEnoughToRam = absSpd > 3.0 || isBoosting;
    const bikeSpec = this.getActiveBikeSpec();

    for (const p of this.pedestrians) {
      if (p.mode === 'knocked') continue;
      const dx = this.playerX - p.x;
      const dz = this.playerZ - p.z;
      const dist = Math.hypot(dx, dz);

      const catchRadius = p.mode === 'chasing' && !isMovingFastEnoughToRam ? 0.96 : 0.95;
      if (dist < catchRadius) {
        if (p.mode === 'chasing' && !isMovingFastEnoughToRam && this.refuelSafeGraceTimer <= 0) {
          this.triggerBigCrash(
            'দাঁড়িয়ে যাওয়ায় ক্ষিপ্ত জনতা ধরে পিটিয়েছে!',
            'Caught & beaten by angry crowd after stopping!'
          );
          return;
        }

        if (absSpd > 2.2 || isBoosting) {
          const wasChasing = p.mode === 'chasing';
          p.mode = 'knocked';
          p.rig.angryBadge.visible = false;
          p.knockTimer = 2.6;
          p.knockVx = (dx >= 0 ? -1 : 1) * (4.5 + Math.random() * 3.5);
          p.knockVy = 6.8;
          p.knockVz = -this.forwardSpeed * 0.45;

          this.pedKnockCount += 1;
          const pts = (wasChasing ? 140 : 80) * this.combo;
          this.addPoints(pts);
          this.combo = Math.min(10, this.combo + 1);
          this.comboTimer = bikeSpec.comboHoldSec;
          this.audio.playPedHit();
          this.triggerHaptic(32, 90);
          this.flashScreen('red', 0.14);
          this.spawnBurst(p.x, 0.9, p.z, 0xef4444, 8);
          this.pushPopup(
            wasChasing ? 'ক্ষিপ্ত পাবলিক উড়ে গেল!' : 'পথচারী নকআউট!',
            `+${pts} pts • জোরে চালাও, থামলেই মাইর!`,
            'warning'
          );
          if (this.wrecksCount >= 10) this.addPoliceHeat(0.85);
          this.angerNearbyWitnesses(p.x, p.z);
        }
      }
    }
  }

  private checkIntersections(speedKmh: number): void {
    if (this.playerY > 1.2) return;
    const bikeSpec = this.getActiveBikeSpec();
    for (const inter of this.world.intersections) {
      const relX = Math.abs(this.playerX - inter.baseX);
      const relZ = Math.abs(inter.baseZ - this.playerZ);
      if (relX > 25 || relZ > 30) {
        inter.violatedThisPass = false;
        inter.bonusAwardedThisPass = false;
        continue;
      }

      if (relX < GAME_CONFIG.ARTERY_HALF_WIDTH + 1.2 && relZ < 2.8 && speedKmh > 18) {
        if (inter.nsPhase === 'RED' && !inter.violatedThisPass) {
          inter.violatedThisPass = true;
          this.ruleBreakCount += 1;
          this.advanceMission('ruleBreak', 1);
          this.combo = Math.min(10, this.combo + 1);
          this.comboTimer = bikeSpec.comboHoldSec;
          const pts = 200 * this.combo;
          this.addPoints(pts);
          this.activeViolation = `লাল বাতি ভঙ্গ! (+${pts} নিয়ম ভঙ্গ বোনাস!)`;
          this.violationTimer = 2.6;
          this.audio.playViolation();
          this.audio.playAccidentAnnouncement();
          this.flashScreen('amber', 0.24);
          this.pushPopup('সিগন্যাল অমান্য! দারুণ!', `+${pts} Rule-Breaker Bonus • x${this.combo}`, 'warning');
          this.checkPoliceAndHeliTriggers();
          if (this.wrecksCount >= 10 || this.ruleBreakCount >= 4) this.addPoliceHeat(1.0);
          this.angerNearbyWitnesses(this.playerX, this.playerZ);
        } else if (inter.nsPhase === 'GREEN' && !inter.bonusAwardedThisPass && speedKmh > 35) {
          inter.bonusAwardedThisPass = true;
          this.addPoints(100);
          this.audio.playDing(this.combo);
          this.pushPopup('সবুজ সংকেত বোনাস!', '+100 pts', 'bonus');
        }
      }
    }
  }

  private checkPoliceAndHeliTriggers(): void {
    if (this.playMode === 'traffic') return;
    if (!this.police10Announced && (this.wrecksCount >= 10 || this.ruleBreakCount >= 4)) {
      this.police10Announced = true;
      this.policeHeat = Math.max(this.policeHeat, 1.5);
      this.pushPopup(
        'পুলিশ বাইক ধাওয়া শুরু!',
        'ডিএমপি পুলিশ বাইক সাইরেন বাজিয়ে চারপাশে ঘিরে ধরেছে!',
        'warning'
      );
    }
    if (!this.heli30Announced && (this.wrecksCount >= 30 || this.ruleBreakCount >= 6)) {
      this.heli30Announced = true;
      this.policeHeat = 3.0;
      this.pushPopup(
        this.wrecksCount >= 30 ? '৩০+ গাড়ি চুরমার! হেলিকপ্টার নামল!' : 'নিয়ম ভঙ্গ! পুলিশ হেলিকপ্টার নামল!',
        'আকাশে পুলিশের হেলিকপ্টার ও পুলিশ বাইক হাই-অ্যালার্ট!',
        'danger'
      );
    }
  }

  private getWantedLevel(): 0 | 1 | 2 | 3 {
    if (this.playMode === 'traffic') return 0;
    if (this.wrecksCount >= 30 || this.ruleBreakCount >= 6 || this.heli30Announced) return 3;
    const heatLevel: 0 | 1 | 2 | 3 =
      this.policeHeat <= 0.05 ? 0 : this.policeHeat <= 1.2 ? 1 : this.policeHeat <= 2.2 ? 2 : 3;
    if (this.wrecksCount >= 20 || this.ruleBreakCount >= 5) return Math.max(2, heatLevel) as 2 | 3;
    if (this.wrecksCount >= 10 || this.ruleBreakCount >= 4 || this.police10Announced) return Math.max(1, heatLevel) as 1 | 2 | 3;
    return 0;
  }

  private addPoliceHeat(amount: number): void {
    if (this.playMode === 'traffic') return;
    const prevLevel = this.getWantedLevel();
    this.policeHeat = Math.min(3.0, this.policeHeat + amount);
    this.policeEvasionTimer = 0;
    const nextLevel = this.getWantedLevel();
    if (nextLevel > prevLevel) {
      if (nextLevel === 1) {
        this.pushPopup('পেছনে ডিএমপি পুলিশ ধাওয়া করছে!', 'গতি ধরে রাখুন — দাঁড়ালেই ধরে ফেলবে!', 'warning');
      } else if (nextLevel === 2) {
        this.pushPopup('পুলিশ বাইক স্কোয়াড অ্যালার্ট!', 'তিনটি পুলিশ বাইক পেছন থেকে ধাওয়া করছে!', 'warning');
      } else {
        this.pushPopup('হেলিকপ্টার + পুলিশ বাইক হাই অ্যালার্ট!', 'সর্বোচ্চ সতর্কতা — থামলেই ধরা পড়বেন!', 'danger');
      }
    }
  }

  private resolveCorridorFrame(
    x: number,
    z: number,
    y: number,
    fwdX: number,
    fwdZ: number,
    deckId: string | null
  ): CorridorLaneFrame {
    // 1. Elevated straight Spine flyovers (Mohakhali, Banani, Airport, Jasimuddin)
    if (y > 0.35 && deckId && deckId !== 'flyover_kuril_eb' && deckId !== 'flyover_kuril_wb') {
      const signZ = fwdZ <= 0 ? -1 : 1;
      return {
        axis: 'NS',
        fwdX: 0,
        fwdZ: signZ,
        lanes: [137.4, 142.6],
        minBound: CORRIDOR_CONFIG.SPINE_X - 3.9,
        maxBound: CORRIDOR_CONFIG.SPINE_X + 3.9,
        deckId,
      };
    }

    // 2. 300ft Purbachal Expressway (E-W divided by canal at z = -2920)
    if (x > 165) {
      const signX = fwdX >= 0 ? 1 : -1;
      const northSide = z < CORRIDOR_CONFIG.EXPRESSWAY_Z;
      return {
        axis: 'EW',
        fwdX: signX,
        fwdZ: 0,
        lanes: northSide
          ? [...CORRIDOR_CONFIG.EXPRESSWAY_OUTBOUND_LANES_Z]
          : [...CORRIDOR_CONFIG.EXPRESSWAY_INBOUND_LANES_Z],
        minBound: northSide ? -2940.5 : -2915.2,
        maxBound: northSide ? -2924.8 : -2899.5,
        deckId: null,
      };
    }

    // 3. Tejgaon Link Road (E-W connector at z ~ -1120)
    if (x >= 12 && x < 126 && Math.abs(z - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 28) {
      const signX = fwdX >= 0 ? 1 : -1;
      return {
        axis: 'EW',
        fwdX: signX,
        fwdZ: 0,
        lanes: [-1124.5, -1115.5],
        minBound: -1129.0,
        maxBound: -1111.0,
        deckId: null,
      };
    }

    // 4. Tejgaon -> Mohakhali -> Banani -> Kuril -> Uttara North Highway Spine
    if (x >= 100 && x <= 165) {
      const signZ = fwdZ <= 0 ? -1 : 1;
      const underViaduct = SPINE_STRAIGHT_FLYOVERS.some((f) => z <= f.coreStartZ && z >= f.coreEndZ);
      const westSide = x < CORRIDOR_CONFIG.SPINE_X;
      if (underViaduct && y < 0.45) {
        return {
          axis: 'NS',
          fwdX: 0,
          fwdZ: signZ,
          lanes: westSide ? [132.6] : [147.4],
          minBound: westSide ? 129.6 : 145.4,
          maxBound: westSide ? 134.6 : 150.4,
          deckId: null,
        };
      }
      return {
        axis: 'NS',
        fwdX: 0,
        fwdZ: signZ,
        lanes: westSide ? [132.6, 136.75] : [143.25, 147.4],
        minBound: 130.0,
        maxBound: 150.0,
        deckId: null,
      };
    }

    // 5. Downtown Side Avenues (±34, ±62)
    if (Math.abs(x) > 22 && Math.abs(x) < 82) {
      const signZ = fwdZ <= 0 ? -1 : 1;
      const center = Math.abs(x) > 48 ? (x < 0 ? -62 : 62) : x < 0 ? -34 : 34;
      return {
        axis: 'NS',
        fwdX: 0,
        fwdZ: signZ,
        lanes: [center - 2.2, center + 2.2],
        minBound: center - 4.2,
        maxBound: center + 4.2,
        deckId: null,
      };
    }

    // 6. Main Metro Artery (respecting center Metro piers at x = 0)
    const signZ = fwdZ <= 0 ? -1 : 1;
    const westOfPiers = x < 0;
    return {
      axis: 'NS',
      fwdX: 0,
      fwdZ: signZ,
      lanes: westOfPiers ? [-6.75, -3.25] : [3.25, 6.75],
      minBound: westOfPiers ? -8.8 : 1.6,
      maxBound: westOfPiers ? -1.6 : 8.8,
      deckId: null,
    };
  }

  private pickClearPoliceLane(
    unit: PolicePursuitUnit,
    frame: CorridorLaneFrame,
    playerLat: number
  ): number {
    const candidates = frame.lanes;
    if (candidates.length === 1) return candidates[0];

    // Prefer adjacent flanking lanes away from the player's direct line so cruisers
    // stay visible alongside/behind without riding directly onto the player's bike.
    const ranked = [...candidates].sort((a, b) => Math.abs(a - playerLat) - Math.abs(b - playerLat));
    const ordered =
      ranked.length > 1
        ? [ranked[1], ...ranked.slice(2), ranked[0]]
        : ranked;

    for (const laneCoord of ordered) {
      let blocked = false;
      for (const t of this.traffic) {
        if (t.wrecked || !t.rig.group.visible || Math.abs(t.y - unit.y) > 1.8) continue;
        const tLat = frame.axis === 'NS' ? t.x : t.z;
        const tLong = frame.axis === 'NS' ? t.z : t.x;
        const uLong = frame.axis === 'NS' ? unit.z : unit.x;
        if (Math.abs(tLat - laneCoord) < 1.65 && Math.abs(tLong - uLong) < 14) {
          blocked = true;
          break;
        }
      }
      if (!blocked) return laneCoord;
    }

    return ordered[0];
  }

  private spawnPoliceUnitAroundPlayer(
    unit: PolicePursuitUnit,
    slotIndex: number,
    spawnAhead = false
  ): void {
    const pFwdX = -Math.sin(this.playerYaw);
    const pFwdZ = -Math.cos(this.playerYaw);
    const frame = this.resolveCorridorFrame(
      this.playerX,
      this.playerZ,
      this.playerY,
      pFwdX,
      pFwdZ,
      this.playerDeckId
    );
    const playerLat = frame.axis === 'NS' ? this.playerX : this.playerZ;
    // Pick an adjacent lane whenever available so cruisers never spawn in front of/onto the player
    const orderedLanes = [...frame.lanes].sort((a, b) => Math.abs(a - playerLat) - Math.abs(b - playerLat));
    const flankLanes = orderedLanes.length > 1 ? [...orderedLanes.slice(1), orderedLanes[0]] : orderedLanes;
    const laneCoord = flankLanes[slotIndex % flankLanes.length] ?? frame.lanes[0];

    const offsetDist = spawnAhead ? 28 + slotIndex * 14 : 5.6 + slotIndex * 4.2;
    const dirSign = spawnAhead ? 1 : -1;
    let sx = frame.axis === 'NS' ? laneCoord : this.playerX + frame.fwdX * offsetDist * dirSign;
    let sz = frame.axis === 'NS' ? this.playerZ + frame.fwdZ * offsetDist * dirSign : laneCoord;

    // Keep within world road bounds
    if (frame.axis === 'NS') {
      if (sx > 100 && sx < 165) {
        sz = THREE.MathUtils.clamp(sz, CORRIDOR_CONFIG.SPINE_MIN_Z + 40, CORRIDOR_CONFIG.SPINE_MAX_Z - 20);
      } else {
        sz = THREE.MathUtils.clamp(sz, -1215, 16);
      }
    } else {
      sx = THREE.MathUtils.clamp(sx, 20, CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 25);
    }

    // Never spawn right on top of the player (keep at least 5.2m clearance)
    if (Math.hypot(sx - this.playerX, sz - this.playerZ) < 5.2) {
      return;
    }

    const surf = sampleDhakaSurface(
      sx,
      sz,
      frame.deckId ? this.playerY : 0,
      frame.fwdX,
      frame.fwdZ,
      frame.deckId
    );
    unit.active = true;
    unit.x = sx;
    unit.y = surf.groundY;
    unit.z = sz;
    unit.deckId = surf.deckId;
    unit.dirX = frame.fwdX;
    unit.dirZ = frame.fwdZ;
    unit.yaw = Math.atan2(-frame.fwdX, -frame.fwdZ);
    unit.pitch = surf.pitchRad;
    unit.roll = 0;
    unit.latSpeed = 0;
    unit.targetLaneCoord = laneCoord;
    unit.laneChangeCooldown = 1.1;
    unit.hitCooldown = 0.7;
    unit.respawnTimer = 0;
    unit.speed = THREE.MathUtils.clamp(Math.abs(this.forwardSpeed) * 0.96, 13, 38);

    unit.rig.group.position.set(unit.x, unit.y, unit.z);
    unit.rig.group.rotation.set(unit.pitch, unit.yaw, 0);
    unit.rig.group.visible = true;
  }

  private syncInactivePoliceVisuals(dt: number): void {
    for (const u of this.policeUnits) {
      if (!u.active || !u.rig.group.visible) continue;
      u.strobePhase += dt * 11;
      const flash = Math.sin(u.strobePhase) >= 0;
      if (u.rig.lightbarLeftMat) u.rig.lightbarLeftMat.emissiveIntensity = flash ? 2.6 : 0.35;
      if (u.rig.lightbarRightMat) u.rig.lightbarRightMat.emissiveIntensity = flash ? 0.35 : 2.6;
    }
  }

  private updatePoliceHelicopter(dt: number): void {
    if (!this.heliInitialized) return;

    const shouldDeploy =
      this.playMode !== 'traffic' &&
      (this.gameState === GameState.PLAYING ||
        this.gameState === GameState.CRASHED ||
        this.gameState === GameState.GAME_OVER) &&
      (this.heliDropCinematic ||
        this.wrecksCount >= 30 ||
        this.ruleBreakCount >= 6 ||
        this.heli30Announced);

    if (!shouldDeploy) {
      this.policeHeli.group.visible = false;
      this.audio.setHelicopterSoundActive(false);
      return;
    }

    const wasVisible = this.policeHeli.group.visible;
    this.policeHeli.group.visible = true;
    this.audio.setHelicopterSoundActive(
      this.gameState === GameState.PLAYING ||
        (this.heliDropCinematic && this.gameState === GameState.CRASHED)
    );

    const wanted = this.getWantedLevel();
    const pFwdX = -Math.sin(this.playerYaw);
    const pFwdZ = -Math.cos(this.playerYaw);

    this.heliLatPhase += dt * 0.65;
    this.heliStrobePhase += dt * 11;

    // Anchor ahead of player along the open road corridor, NEVER into roadside buildings.
    // During the helicopter capture it hovers directly above the bike instead.
    const leadDist = this.heliDropCinematic
      ? 0
      : this.gameState === GameState.CRASHED || this.gameState === GameState.GAME_OVER
        ? 26
        : 34 + Math.sin(this.heliLatPhase * 0.7) * 4.0;
    const anchorX = this.playerX + pFwdX * leadDist;
    const anchorZ = this.playerZ + pFwdZ * leadDist;

    let roadAxis: 'NS' | 'EW' = 'NS';
    let roadCenter = 0;
    let safeAirHalfW = 5.4;

    if (anchorX > 165) {
      // 300ft Purbachal Expressway: wide open sky corridor over both carriageways & canal
      roadAxis = 'EW';
      roadCenter = CORRIDOR_CONFIG.EXPRESSWAY_Z;
      safeAirHalfW = 13.0;
    } else if (anchorX >= 12 && anchorX < 126 && Math.abs(anchorZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 28) {
      roadAxis = 'EW';
      roadCenter = CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z;
      safeAirHalfW = 5.2;
    } else if (anchorX >= 100 && anchorX <= 165) {
      // Tejgaon -> Mohakhali -> Banani -> Airport -> Uttara Spine (road X = 129..151, buildings outside 126/154)
      roadAxis = 'NS';
      roadCenter = CORRIDOR_CONFIG.SPINE_X;
      safeAirHalfW = 6.8;
    } else if (Math.abs(anchorX) > 22 && Math.abs(anchorX) < 82) {
      roadAxis = 'NS';
      roadCenter = Math.abs(anchorX) > 48 ? (anchorX < 0 ? -62 : 62) : anchorX < 0 ? -34 : 34;
      safeAirHalfW = 2.6;
    } else {
      // Main Metro Rail Corridor (road X = -9..+9, buildings at +/-15..27)
      roadAxis = 'NS';
      roadCenter = 0;
      safeAirHalfW = 5.6;
    }

    const latSweep = Math.sin(this.heliLatPhase) * safeAirHalfW;
    const clampedCoord = THREE.MathUtils.clamp(roadCenter + latSweep, roadCenter - safeAirHalfW, roadCenter + safeAirHalfW);

    const targetX = this.heliDropCinematic ? this.playerX : roadAxis === 'NS' ? clampedCoord : anchorX;
    const targetZ = this.heliDropCinematic ? this.playerZ : roadAxis === 'NS' ? anchorZ : clampedCoord;
    const targetY = this.heliDropCinematic
      ? this.playerY + 11.5
      : Math.max(this.playerY + 13.4, 14.4) + Math.sin(this.heliLatPhase * 1.9) * 0.42;
    const targetRoll = THREE.MathUtils.clamp(-Math.cos(this.heliLatPhase) * 0.15, -0.18, 0.18);
    const speedNorm = THREE.MathUtils.clamp(Math.abs(this.forwardSpeed) / 42, 0, 1);
    const targetPitch = this.gameState === GameState.CRASHED ? -0.03 : -(0.06 + speedNorm * 0.1);

    // Dramatic fly-in from ahead when first becoming visible, or snap cleanly on corridor teleport
    if (!wasVisible && this.heliDropCinematic) {
      // Capture scene: arrive right above the bike so the jump is visible.
      this.heliX = targetX;
      this.heliY = targetY + 3;
      this.heliZ = targetZ;
    } else if (!wasVisible) {
      this.heliX = targetX + pFwdX * 36;
      this.heliY = targetY + 6;
      this.heliZ = targetZ + pFwdZ * 36;
    } else if (Math.hypot(targetX - this.heliX, targetZ - this.heliZ) > 130) {
      this.heliX = targetX;
      this.heliY = targetY;
      this.heliZ = targetZ;
    } else {
      this.heliX = THREE.MathUtils.damp(this.heliX, targetX, 4.4, dt);
      this.heliY = THREE.MathUtils.damp(this.heliY, targetY, 3.6, dt);
      this.heliZ = THREE.MathUtils.damp(this.heliZ, targetZ, 4.4, dt);
    }

    // Extra defense-in-depth clamp so damped X/Z can NEVER drift into roadside buildings
    if (this.heliDropCinematic) {
      // Directly above the bike — no road corridor clamp during the capture.
    } else if (roadAxis === 'NS') {
      this.heliX = THREE.MathUtils.clamp(this.heliX, roadCenter - safeAirHalfW, roadCenter + safeAirHalfW);
    } else {
      this.heliZ = THREE.MathUtils.clamp(this.heliZ, roadCenter - safeAirHalfW, roadCenter + safeAirHalfW);
    }

    const desiredYaw = Math.atan2(-pFwdX, -pFwdZ) + Math.cos(this.heliLatPhase) * 0.14;
    const yawDiff = wrapAngleRad(desiredYaw - this.heliYaw);
    this.heliYaw = wrapAngleRad(this.heliYaw + yawDiff * Math.min(1, dt * 4.5));

    this.heliPitch = THREE.MathUtils.damp(this.heliPitch, targetPitch, 5.0, dt);
    this.heliRoll = THREE.MathUtils.damp(this.heliRoll, targetRoll, 5.0, dt);

    this.policeHeli.group.position.set(this.heliX, this.heliY, this.heliZ);
    this.policeHeli.group.rotation.set(this.heliPitch, this.heliYaw, this.heliRoll);

    // Visibly spin main rotor & tail rotor every frame
    this.policeHeli.mainRotor.rotation.y -= dt * (wanted > 0 ? 19.5 : 15.0);
    this.policeHeli.tailRotor.rotation.x += dt * 32.0;

    // Self-lit tail & belly beacons only (NO downward spotlight / cone)
    const flash = Math.sin(this.heliStrobePhase) >= 0;
    this.policeHeli.beaconLeftMat.emissiveIntensity = flash ? 2.6 : 0.4;
    this.policeHeli.beaconRightMat.emissiveIntensity = flash ? 0.4 : 2.6;
  }

  private updatePolicePursuit(
    dt: number,
    speedKmh: number,
    _isBoosting: boolean,
    isRefueling: boolean
  ): void {
    const wanted = this.getWantedLevel();
    if (wanted === 0) {
      this.policeBustTimer = 0;
    }

    const bikeSpec = this.getActiveBikeSpec();
    const pFwdX = -Math.sin(this.playerYaw);
    const pFwdZ = -Math.cos(this.playerYaw);
    const playerOnKurilCurve =
      this.playerDeckId === 'flyover_kuril_eb' || this.playerDeckId === 'flyover_kuril_wb';

    // Keep road clear ahead when not wanted; deploy all 3 DMP Police Bikes BEHIND player during chase!
    const desiredCount = wanted === 0 ? 0 : 3;
    const justEnteredChase = wanted > 0 && this.prevWantedLevel === 0;
    if (justEnteredChase) this.audio.playPoliceTracing();
    this.prevWantedLevel = wanted;
    let nearestDist = 999;
    let anyPoliceInSightNow = false;

    const inSafeHold = isRefueling || this.refuelSafeGraceTimer > 0;
    const playerStopped = wanted > 0 && speedKmh < 10 && !inSafeHold;

    for (let i = 0; i < this.policeUnits.length; i++) {
      const u = this.policeUnits[i];
      if (i >= desiredCount) {
        if (u.active) {
          u.active = false;
          u.rig.group.visible = false;
        }
        continue;
      }

      if (u.hitCooldown > 0) u.hitCooldown = Math.max(0, u.hitCooldown - dt);
      if (u.laneChangeCooldown > 0) u.laneChangeCooldown = Math.max(0, u.laneChangeCooldown - dt);

      if (u.respawnTimer > 0) {
        u.respawnTimer -= dt;
        u.rig.group.visible = false;
        if (u.respawnTimer <= 0 && !playerOnKurilCurve) {
          this.spawnPoliceUnitAroundPlayer(u, i, false);
        }
        continue;
      }

      if (!u.active) {
        if (!playerOnKurilCurve) {
          this.spawnPoliceUnitAroundPlayer(u, i, false);
        }
        continue;
      }

      const distToPlayer = Math.hypot(u.x - this.playerX, u.z - this.playerZ);
      const elevMismatch = Math.abs(u.y - this.playerY) > 3.2 && distToPlayer > 32;
      const initialAlong = (this.playerX - u.x) * u.dirX + (this.playerZ - u.z) * u.dirZ;
      const tooFarBehind = initialAlong > 46;
      const driftedFarAhead = initialAlong < -10;
      if (
        !playerOnKurilCurve &&
        (distToPlayer > 110 || elevMismatch || tooFarBehind || driftedFarAhead || (justEnteredChase && initialAlong < 1.0))
      ) {
        // Bring Police Bike cleanly back BEHIND the player on current corridor
        this.spawnPoliceUnitAroundPlayer(u, i, false);
        continue;
      }

      // Compute stable road-locked frame for THIS Police Bike
      const frame = this.resolveCorridorFrame(u.x, u.z, u.y, u.dirX, u.dirZ, u.deckId);
      const curLat = frame.axis === 'NS' ? u.x : u.z;
      const playerLat = frame.axis === 'NS' ? this.playerX : this.playerZ;
      const playerLatDist = Math.abs(curLat - playerLat);

      // Ensure targetLaneCoord stays valid inside current carriageway lanes
      if (!frame.lanes.some((l) => Math.abs(l - u.targetLaneCoord) < 0.5)) {
        u.targetLaneCoord = frame.lanes.reduce((best, l) =>
          Math.abs(l - curLat) < Math.abs(best - curLat) ? l : best
        );
      }

      // Check car-following distance in current lane
      let trafficBlockingSpeed: number | null = null;
      let laneBlockedAhead = false;
      for (const t of this.traffic) {
        if (t.wrecked || !t.rig.group.visible || Math.abs(t.y - u.y) > 1.8) continue;
        const dx = t.x - u.x;
        const dz = t.z - u.z;
        const along = dx * frame.fwdX + dz * frame.fwdZ;
        const lat = Math.abs(frame.axis === 'NS' ? t.x - u.x : t.z - u.z);
        if (along > 0.5 && along < 14.5 && lat < 1.45) {
          laneBlockedAhead = true;
          const cap = along < 5.5 ? Math.min(t.currentSpeed * 0.72, 2.0) : t.currentSpeed * 0.94;
          trafficBlockingSpeed = trafficBlockingSpeed === null ? cap : Math.min(trafficBlockingSpeed, cap);
        }
      }

      // Check spacing behind any lead police bike in same lane
      for (let j = 0; j < i; j++) {
        const lead = this.policeUnits[j];
        if (!lead.active || Math.abs(lead.y - u.y) > 1.8) continue;
        const along = (lead.x - u.x) * frame.fwdX + (lead.z - u.z) * frame.fwdZ;
        const lat = Math.abs(frame.axis === 'NS' ? lead.x - u.x : lead.z - u.z);
        if (along > 0 && along < 6.5 && lat < 1.35) {
          const cap = Math.max(0, lead.speed - 2.4);
          trafficBlockingSpeed = trafficBlockingSpeed === null ? cap : Math.min(trafficBlockingSpeed, cap);
        }
      }

      const alongBehind = (this.playerX - u.x) * frame.fwdX + (this.playerZ - u.z) * frame.fwdZ;

      // Stay in adjacent flanking lanes behind/near the player without blocking or piling in
      const needsAvoidPlayerLine =
        alongBehind > -1.5 && alongBehind < 8.5 && playerLatDist < 1.6 && frame.lanes.length > 1;
      if (
        u.laneChangeCooldown <= 0 &&
        (laneBlockedAhead || needsAvoidPlayerLine || (Math.abs(u.targetLaneCoord - playerLat) < 1.3 && frame.lanes.length > 1))
      ) {
        const nextLane = this.pickClearPoliceLane(u, frame, playerLat);
        if (Math.abs(nextLane - u.targetLaneCoord) > 0.5) {
          u.targetLaneCoord = nextLane;
          u.laneChangeCooldown = 1.4;
        } else {
          u.laneChangeCooldown = 0.85;
        }
      }

      // Smooth damped lateral weave (Police Bikes glide between lanes cleanly)
      const latErr = u.targetLaneCoord - curLat;
      const desiredLatVel = THREE.MathUtils.clamp(latErr * 3.1, -3.8, 3.8);
      u.latSpeed = THREE.MathUtils.damp(u.latSpeed, desiredLatVel, 8.0, dt);

      // Longitudinal pursuit pacing: stay BEHIND player (+3.4..+7.4m), occasionally surge beside (+0.45m..+0.95m),
      // and sprint in to surround the player whenever stopped!
      const playerRoadSpeed = Math.max(0, (pFwdX * frame.fwdX + pFwdZ * frame.fwdZ) * this.forwardSpeed);
      let targetSpeed: number;
      let speedDamp = 4.8;

      if (playerStopped) {
        const catchGap = i === 0 ? 1.25 : i === 1 ? 1.75 : 2.35;
        const gapError = alongBehind - catchGap;
        targetSpeed = THREE.MathUtils.clamp(gapError * 2.4, 0, 26.0);
        speedDamp = 7.5;
      } else {
        const surgeWave = 0.5 + 0.5 * Math.sin(this.elapsedSec * (0.58 + i * 0.14) + i * 2.2);
        const surgeMinGap = 0.45 + i * 0.25;
        const baseGap = inSafeHold ? u.preferredTrailDist + 9.0 : u.preferredTrailDist;
        const desiredGap = inSafeHold
          ? baseGap
          : THREE.MathUtils.lerp(baseGap, surgeMinGap, Math.pow(surgeWave, 2.2));

        const maxBikePursuitSpeed = Math.max(40, bikeSpec.maxBoostMps * 1.06);
        const gapError = alongBehind - desiredGap;
        targetSpeed = THREE.MathUtils.clamp(playerRoadSpeed + gapError * 1.35, 3.0, maxBikePursuitSpeed);

        // STRICT STAY-BEHIND RULE: While player is riding, police never cruise ahead of the player!
        if (alongBehind < 0.25 && playerRoadSpeed > 3) {
          const backOff = Math.min(12.0, (0.25 - alongBehind) * 4.5 + 3.5);
          targetSpeed = Math.min(targetSpeed, Math.max(0, playerRoadSpeed - backOff));
          speedDamp = 9.5;
        }
      }

      // HARD ANTI-RAM BARRIER: If a Police Bike is directly behind in the player's line while moving,
      // brake cleanly so it NEVER climbs onto the player's motorcycle from behind!
      if (!playerStopped && alongBehind > -1.2 && alongBehind < 8.0 && playerLatDist < 1.65) {
        if (alongBehind < 5.5) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, playerRoadSpeed - 5.5));
          speedDamp = 9.0;
        } else {
          targetSpeed = Math.min(targetSpeed, playerRoadSpeed + 0.5);
          speedDamp = 6.5;
        }
      }

      if (trafficBlockingSpeed !== null) {
        targetSpeed = Math.min(targetSpeed, trafficBlockingSpeed);
      }
      u.speed = THREE.MathUtils.damp(u.speed, targetSpeed, speedDamp, dt);

      // Integrate cleanly in corridor frame
      const moveX = frame.axis === 'NS' ? u.latSpeed : frame.fwdX * u.speed;
      const moveZ = frame.axis === 'NS' ? frame.fwdZ * u.speed : u.latSpeed;
      u.x += moveX * dt;
      u.z += moveZ * dt;

      if (frame.axis === 'NS') {
        const clampedX = THREE.MathUtils.clamp(u.x, frame.minBound, frame.maxBound);
        if (clampedX !== u.x) {
          u.x = clampedX;
          u.latSpeed = 0;
        }
      } else {
        const clampedZ = THREE.MathUtils.clamp(u.z, frame.minBound, frame.maxBound);
        if (clampedZ !== u.z) {
          u.z = clampedZ;
          u.latSpeed = 0;
        }
      }

      // Smooth velocity-aligned yaw + agile motorcycle banking/lean into lane weaves
      const spdMag = Math.hypot(moveX, moveZ);
      const desiredYaw =
        spdMag > 0.8 ? Math.atan2(-moveX, -moveZ) : Math.atan2(-frame.fwdX, -frame.fwdZ);
      const yawDiff = wrapAngleRad(desiredYaw - u.yaw);
      u.yaw = wrapAngleRad(u.yaw + yawDiff * Math.min(1, dt * 8.5));
      u.dirX = frame.fwdX;
      u.dirZ = frame.fwdZ;

      const targetRoll = THREE.MathUtils.clamp(-u.latSpeed * 0.085, -0.34, 0.34);
      u.roll = THREE.MathUtils.damp(u.roll, targetRoll, 9.0, dt);

      // Continuous road & flyover surface elevation + slope pitch
      const surf = sampleDhakaSurface(u.x, u.z, u.y, frame.fwdX, frame.fwdZ, u.deckId);
      u.y = surf.groundY;
      u.deckId = surf.deckId;
      u.pitch = THREE.MathUtils.damp(u.pitch, surf.pitchRad, 10, dt);

      u.rig.group.position.set(u.x, u.y, u.z);
      u.rig.group.rotation.set(u.pitch, u.yaw, u.roll);
      u.rig.group.visible = true;

      const wheelSpin = (u.speed / 0.35) * dt;
      for (const w of u.rig.wheels) w.rotation.x -= wheelSpin;

      // Animate vehicle-mounted roof lightbar strobes ONLY (NO overhead light/cone)
      u.strobePhase += dt * (wanted > 0 ? 11 : 5);
      const flash = Math.sin(u.strobePhase) >= 0;
      if (u.rig.lightbarLeftMat) u.rig.lightbarLeftMat.emissiveIntensity = flash ? 2.6 : 0.35;
      if (u.rig.lightbarRightMat) u.rig.lightbarRightMat.emissiveIntensity = flash ? 0.35 : 2.6;

      const dNow = Math.hypot(u.x - this.playerX, u.z - this.playerZ);
      if (wanted > 0 && dNow < nearestDist) nearestDist = dNow;
      const postAlongBehind = (this.playerX - u.x) * frame.fwdX + (this.playerZ - u.z) * frame.fwdZ;
      if (
        wanted > 0 &&
        u.rig.group.visible &&
        postAlongBehind >= -4.5 &&
        postAlongBehind <= 5.8 &&
        Math.abs(this.playerY - u.y) < 3.5
      ) {
        anyPoliceInSightNow = true;
      }

      // Player <-> Police Bike interaction: police CANNOT be smashed. Other bikes
      // get a clean yield on contact; `karizma_210` instead ends the ride.
      if (!playerStopped && u.hitCooldown <= 0 && Math.abs(this.playerY - u.y) < 1.85) {
        const spec = VEHICLE_SPECS[u.kind];
        const halfW = (spec.halfWidth * Math.abs(u.dirZ) + spec.halfLength * Math.abs(u.dirX)) * 0.58;
        const halfL = (spec.halfLength * Math.abs(u.dirZ) + spec.halfWidth * Math.abs(u.dirX)) * 0.58;
        const dx = Math.abs(this.playerX - u.x);
        const dz = Math.abs(this.playerZ - u.z);

        if (dx < 0.32 + halfW && dz < 0.65 + halfL) {
          if (bikeSpec.id === 'karizma_210') {
            this.triggerBigCrash(
              'চতুর্থ বাইক দিয়ে পুলিশ চুরমার করা যাবে না! পুলিশের সাথে সংঘর্ষ — গেম শেষ!',
              '4th bike cannot smash police! Police contact ends the ride.',
              true
            );
            return;
          }

          u.hitCooldown = 0.5;
          u.speed = Math.min(u.speed, Math.max(0, playerRoadSpeed - 6.0));
          u.x -= frame.fwdX * 0.9;
          u.z -= frame.fwdZ * 0.9;
          if (frame.axis === 'NS') {
            const away = u.x >= this.playerX ? 1 : -1;
            u.x = THREE.MathUtils.clamp(u.x + away * 0.55, frame.minBound, frame.maxBound);
            this.playerX -= away * 0.3;
          } else {
            const away = u.z >= this.playerZ ? 1 : -1;
            u.z = THREE.MathUtils.clamp(u.z + away * 0.55, frame.minBound, frame.maxBound);
            this.playerZ -= away * 0.3;
          }
          this.lateralSlip = 0;
          this.suspVel -= 1.3;
          this.cameraShake = Math.max(this.cameraShake, 0.14);
          this.audio.playThud();
          this.triggerHaptic([32, 18, 36], 120);
        }
      }
    }

    if (wanted === 0) {
      this.anyPoliceInSight = false;
      this.policeVoiceTimer = 0;
      this.audio.setPoliceSirenActive(false);
      return;
    }

    if (anyPoliceInSightNow) {
      this.policeVoiceTimer -= dt;
      if (this.policeVoiceTimer <= 0) {
        this.audio.playPoliceVoice();
        this.policeVoiceTimer = 18 + Math.random() * 8;
      }
    } else {
      this.policeVoiceTimer = Math.min(this.policeVoiceTimer, 2.5);
    }
    this.anyPoliceInSight = anyPoliceInSightNow;

    // Continuous background police wail siren while police are chasing!
    const proxNorm = THREE.MathUtils.clamp(1 - nearestDist / 85, 0.35, 1.0);
    this.audio.setPoliceSirenActive(true, proxNorm);

    // 1. Arrest ONLY when the player stops/slows down and police close in from behind!
    if (playerStopped && nearestDist < 6.2) {
      this.policeBustTimer += dt;
      if (this.policeBustTimer >= 1.2) {
        this.triggerBigCrash(
          'থেমে যাওয়ায় ডিএমপি পুলিশ ঘিরে ধরেছে! দুই হাতে মাথায় তুলে নিয়েছে!',
          'Stopped and arrested by DMP Police!',
          true
        );
        return;
      }
    } else {
      this.policeBustTimer = Math.max(0, this.policeBustTimer - dt * 2.5);
    }

    // 2. Maximum 15-minute pursuit capture countdown.
    if (!inSafeHold) {
      this.policeCaptureRemainingSec = Math.max(0, this.policeCaptureRemainingSec - dt);
      if (!this.pursuitWarn60Shown && this.policeCaptureRemainingSec <= 60 && this.policeCaptureRemainingSec > 0) {
        this.pursuitWarn60Shown = true;
        this.pushPopup(
          'সাবধান! মাত্র ১ মিনিট বাকি!',
          'ধাওয়া থেকে বাঁচতে পুলিশকে এড়িয়ে চলুন!',
          'danger'
        );
      }
      if (this.policeCaptureRemainingSec <= 0) {
        this.triggerHelicopterCapture();
        return;
      }
    }
  }

  private getActiveFuelStation(): FuelStationNode | null {
    if (this.playerY > 1.2) return null;
    for (const fs of this.world.fuelStations) {
      if (
        this.playerX >= fs.padMinX &&
        this.playerX <= fs.padMaxX &&
        this.playerZ >= fs.padMinZ &&
        this.playerZ <= fs.padMaxZ
      ) {
        return fs;
      }
    }
    return null;
  }

  private getNearestFuelStationMeters(): number {
    let best = 9999;
    for (const fs of this.world.fuelStations) {
      const dx = this.playerX - (fs.padMinX + fs.padMaxX) * 0.5;
      const dz = this.playerZ - (fs.padMinZ + fs.padMaxZ) * 0.5;
      const d = Math.hypot(dx, dz);
      if (d < best) best = d;
    }
    return Math.round(best);
  }

  private getActiveShowroom(): ShowroomNode | null {
    if (this.playerY > 1.2) return null;
    for (const sr of this.world.showrooms) {
      if (
        this.playerX >= sr.padMinX &&
        this.playerX <= sr.padMaxX &&
        this.playerZ >= sr.padMinZ &&
        this.playerZ <= sr.padMaxZ
      ) {
        return sr;
      }
    }
    return null;
  }

  private getNearestShowroomMeters(): number {
    let best = 9999;
    for (const sr of this.world.showrooms) {
      const dx = this.playerX - (sr.padMinX + sr.padMaxX) * 0.5;
      const dz = this.playerZ - (sr.padMinZ + sr.padMaxZ) * 0.5;
      const d = Math.hypot(dx, dz);
      if (d < best) best = d;
    }
    return Math.round(best);
  }

  private getActiveRestRoom(): RestRoomNode | null {
    if (this.playerY > 1.2) return null;
    for (const rr of this.world.restRooms) {
      if (
        this.playerX >= rr.minX &&
        this.playerX <= rr.maxX &&
        this.playerZ >= rr.minZ &&
        this.playerZ <= rr.maxZ
      ) {
        return rr;
      }
    }
    return null;
  }

  private getUpcomingLight(): { phase: 'GREEN' | 'YELLOW' | 'RED' | null; meters: number } {
    if (this.playerY > 1.2) return { phase: null, meters: 0 };
    let bestMeters = 999;
    let bestPhase: 'GREEN' | 'YELLOW' | 'RED' | null = null;
    for (const inter of this.world.intersections) {
      if (Math.abs(this.playerX - inter.baseX) > 14) continue;
      const dist = this.playerZ - inter.baseZ;
      if (dist > 0 && dist < 120 && dist < bestMeters) {
        bestMeters = dist;
        bestPhase = inter.nsPhase;
      }
    }
    return { phase: bestPhase, meters: Math.round(bestMeters) };
  }

  private updateFunnyMessages(dt: number, speedKmh: number): void {
    if (this.funnyDisplayTimer > 0) {
      this.funnyDisplayTimer -= dt;
      if (this.funnyDisplayTimer <= 0) this.funnyMessage = null;
    }
    if (speedKmh > GAME_CONFIG.HIGH_SPEED_MSG_THRESHOLD_KMH) {
      this.funnyCooldownTimer -= dt;
      if (this.funnyCooldownTimer <= 0 && !this.funnyMessage) {
        let idx = Math.floor(Math.random() * FUNNY_BENGALI_MESSAGES.length);
        if (idx === this.lastFunnyIdx) idx = (idx + 1) % FUNNY_BENGALI_MESSAGES.length;
        this.lastFunnyIdx = idx;
        this.funnyMessage = FUNNY_BENGALI_MESSAGES[idx];
        this.audio.playRiderRandomVoice();
        this.funnyDisplayTimer = 3.6;
        this.funnyCooldownTimer = 7.5 + Math.random() * 3.5;
      }
    } else {
      this.funnyCooldownTimer = Math.max(this.funnyCooldownTimer, 2.0);
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const norm = p.life / p.maxLife;
      const ease = norm * norm;
      p.vx *= 0.96;
      p.vy *= 0.97;
      p.vz *= 0.96;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 0.6;
      p.mesh.rotation.y += dt * 0.9;
      p.mesh.scale.setScalar(THREE.MathUtils.lerp(p.startScale, p.endScale, ease));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - norm) * (1 - norm) * 0.6;
    }
  }

  private updateDebris(dt: number): void {
    for (const d of this.debris) {
      if (!d.active) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y = Math.max(0.12, d.mesh.position.y + d.vy * dt);
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y <= 0.13) {
        d.vy = Math.abs(d.vy) * 0.35;
        d.vx *= 0.8;
        d.vz *= 0.8;
      } else {
        d.vy -= 18 * dt;
      }
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.z += d.rz * dt;
      if (d.life > d.maxLife * 0.6) {
        const fade = 1 - (d.life - d.maxLife * 0.6) / (d.maxLife * 0.4);
        (d.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, fade);
      }
    }
  }

  private updateChaseCamera(dt: number, isBoosting = false): void {
    const bikeSpec = this.getActiveBikeSpec();
    const absSpeed = Math.abs(this.forwardSpeed);
    const speedNorm = THREE.MathUtils.clamp(absSpeed / bikeSpec.maxBoostMps, 0, 1);

    const baseFov = 58 + speedNorm * 13 + (isBoosting ? 5 : 0);
    const desiredFov = this.computeResponsiveFov(baseFov, this.camera.aspect);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 7, dt);
    this.camera.updateProjectionMatrix();

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.5 : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.4 : 0;

    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const portrait = this.camera.aspect < 1;
    const followDist = (portrait ? 5.15 : 5.4) + speedNorm * 0.85;
    const followHeight = (portrait ? 2.3 : 2.4) + speedNorm * 0.3;

    _camTarget.set(
      this.playerX - fwdX * followDist + shakeX,
      this.playerY + followHeight + shakeY,
      this.playerZ - fwdZ * followDist
    );
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTarget.x, 15, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTarget.y, 15, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTarget.z, 18, dt);

    _lookTarget.set(
      this.playerX + fwdX * (10 + speedNorm * 6),
      this.playerY + 1.0,
      this.playerZ + fwdZ * (10 + speedNorm * 6)
    );
    if (!this.camLookInitialized) {
      _smoothLookTarget.copy(_lookTarget);
      this.camLookInitialized = true;
    } else {
      _smoothLookTarget.x = THREE.MathUtils.damp(_smoothLookTarget.x, _lookTarget.x, 12, dt);
      _smoothLookTarget.y = THREE.MathUtils.damp(_smoothLookTarget.y, _lookTarget.y, 12, dt);
      _smoothLookTarget.z = THREE.MathUtils.damp(_smoothLookTarget.z, _lookTarget.z, 12, dt);
    }
    this.camera.lookAt(_smoothLookTarget);
    // Subtle chase-cam horizon lean synced smoothly with motorcycle banking
    this.camera.rotateZ(this.bikeLean * 0.055);
  }

  private getDhakaZoneLabel(): string {
    switch (this.currentCorridor) {
      case 'flyover_mohakhali':
        return 'মহাখালী ফ্লাইওভার';
      case 'flyover_banani':
        return 'বনানী ফ্লাইওভার';
      case 'flyover_kuril':
        return 'কুড়িল ফ্লাইওভার ইন্টারচেঞ্জ';
      case 'flyover_airport':
        return 'বিমানবন্দর ফ্লাইওভার (HSIA)';
      case 'flyover_josimuddin':
        return 'জসীমউদ্দীন ফ্লাইওভার • উত্তরা';
      case 'connector':
        return 'তেজগাঁও লিংক রোড';
      case 'expressway300ft':
        if (this.playerX >= 330 && this.playerX <= 650) return '৩০০ ফিট • বসুন্ধরা আবাসিক এলাকা';
        if (this.playerX > CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 120) return '৩০০ ফিট • পূর্বাচল ইউ-টার্ন';
        if (Math.abs(this.playerX - CORRIDOR_CONFIG.NEELA_MARKET_X) < 130) return '৩০০ ফিট • নীলা মার্কেট';
        return '৩০০ ফিট • পূর্বাচল এক্সপ্রেসওয়ে';
      case 'tejgaon':
        if (Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z) < 40) {
          return 'তেজগাঁও • নিলয় হিরো ফ্ল্যাগশিপ শোরুম';
        }
        return 'তেজগাঁও • হিরো শোরুম রোড';
      case 'mohakhali':
        return 'মহাখালী বাস টার্মিনাল রোড';
      case 'banani':
        return 'বনানী এয়ারপোর্ট রোড';
      case 'kuril':
        return 'কুড়িল বিশ্বরোড মোড়';
      case 'airport':
        return 'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর';
      case 'josimuddin':
        return 'জসীমউদ্দীন মোড় • উত্তরা সেক্টর ৩ ও ৪';
      case 'uttara':
        return 'উত্তরা • হিরো শোরুম ও ইউ-টার্ন';
      default: {
        if (Math.abs(this.playerX) > GAME_CONFIG.ARTERY_HALF_WIDTH + 3) {
          return this.playerX < 0 ? 'ফার্মগেট-ধানমন্ডি গলি (Grid)' : 'কারওয়ান-তেজগাঁও এভিনিউ (Grid)';
        }
        const zAbs = Math.abs(this.playerZ);
        if (zAbs < 240) return 'ফার্মগেট • ফার্মগেট মেট্রো';
        if (zAbs < 520) return 'বিজয় সরণি • মেট্রো রোড';
        if (zAbs < 820) return 'তালতলা • মেট্রো রোড';
        if (zAbs < 1040) return 'আগারগাঁও • মেট্রো স্টেশন';
        return 'আগারগাঁও • তেজগাঁও বিলবোর্ড মোড়';
      }
    }
  }

  private getRouteHintBn(): string {
    if (this.currentCorridor === 'expressway300ft') {
      if (this.playerZ > CORRIDOR_CONFIG.EXPRESSWAY_Z) {
        return 'পশ্চিমে কুড়িল লোয়ার ফ্লাইওভার দিয়ে মহাখালী ফিরুন ⬅';
      }
      if (this.playerX >= 330 && this.playerX <= 650) {
        return 'বসুন্ধরা আবাসিক এলাকা • সামনে নীলা মার্কেট ও রেস্ট রুম';
      }
      if (this.playerX < CORRIDOR_CONFIG.NEELA_SHOWROOM_X - 90) {
        return 'সামনে নীলা মার্কেট: হিরো শোরুম ও রেস্ট রুম';
      }
      if (this.playerX < CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 70) {
        return 'পূর্বাচল শেষ প্রান্তে ইউ-টার্ন ↩';
      }
      return 'ইউ-টার্ন নিয়ে দক্ষিণ লেনে মহাখালী ফিরুন ⬅';
    }
    if (this.currentCorridor === 'flyover_kuril') {
      return 'কুড়িল ফ্লাইওভার: ৩০০ ফিট পূর্বাচল ➡ মহাখালী';
    }
    if (this.currentCorridor === 'connector') {
      return 'সোজা তেজগাঁও হিরো শোরুম ও মহাখালী রোড';
    }
    if (this.playerX >= 100 && this.playerX <= 165) {
      if (this.playerZ > -1420) return 'তেজগাঁও হিরো শোরুম থেকে মহাখালী ⬆ (নাবিস্কো হয়ে)';
      if (this.playerZ > -1760) return 'মহাখালী মোড় (ব্র্যাক / আমতলী) -> মহাখালী ফ্লাইওভার ⬆';
      if (this.playerZ > -2400) return 'মহাখালী -> কাকলী ও বনানী ফ্লাইওভার ⬆';
      if (this.playerZ > -2740) return 'বাম লেনে উত্তরা ⬆ | ডানের র‍্যাম্পে ৩০০ ফিট ➡';
      if (this.playerZ > -3020) return 'ডানে ৩০০ ফিট এক্সপ্রেসওয়ে ➡ | সোজা বিমানবন্দর ও উত্তরা';
      if (this.playerZ > -4140) return 'সামনে হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর ও ফ্লাইওভার ✈';
      if (this.playerZ > -4600) return 'বামে বিমানবন্দর টার্মিনাল ✈ | সামনে জসীমউদ্দীন ফ্লাইওভার';
      if (this.playerZ > -5440) return 'সামনে জসীমউদ্দীন ফ্লাইওভার ও উত্তরা সেক্টর ৩/৪ ⬆';
      if (this.playerZ > -5900) return 'জসীমউদ্দীন ফ্লাইওভার • সামনে উত্তরা হিরো শোরুম ও ইউ-টার্ন';
      if (this.playerZ > CORRIDOR_CONFIG.UTTARA_UTURN_Z + 120) return 'সামনে উত্তরা হিরো শোরুম ও ইউ-টার্ন';
      return 'ইউ-টার্ন নিয়ে মহাখালী ফিরুন ⬇';
    }
    if (this.playerZ < -1140) return 'সামনে মেট্রো শেষ প্রান্তে ইউ-টার্ন ↩ (তেজগাঁও ফেরত)';
    if (Math.abs(this.playerZ - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) <= 28) {
      return 'ডানে মোড় নিন ➡ তেজগাঁও লিংক রোড!';
    }
    if (this.playerZ > -900) return 'আগারগাঁও মেট্রো পেরিয়ে তেজগাঁও টার্ন ➡';
    return 'সামনে ডানে "তেজগাঁও এই দিকে ➡" বিলবোর্ড';
  }

  private getRankTitleBn(scoreInt: number): string {
    if (scoreInt >= 15000) return 'ঢাকার রাস্তার রাজা';
    if (scoreInt >= 8500) return 'মহাখালী তুফান';
    if (scoreInt >= 4000) return 'ফার্মগেট ফ্লায়ার';
    if (scoreInt >= 1500) return 'গলির চ্যাম্পিয়ন';
    return 'পাড়ার নতুন বাইকার';
  }

  private getNextUnlockBikeId(): BikeTierId | null {
    for (const bikeId of BIKE_ORDER) {
      if (!this.unlockedBikes.includes(bikeId)) return bikeId;
    }
    return null;
  }

  private getAffordableNextBikeId(): BikeTierId | null {
    const nextBikeId = this.getNextUnlockBikeId();
    if (
      !nextBikeId ||
      nextBikeId === this.dismissedAffordableBikeId ||
      this.score < BIKE_SPECS[nextBikeId].unlockScore
    ) {
      return null;
    }
    return nextBikeId;
  }

  private emitHud(
    isRefueling = false,
    isInFuelZone = false,
    isInShowroomZone = false,
    isInRestRoomZone = false
  ): void {
    const bikeSpec = this.getActiveBikeSpec();
    const light = this.getUpcomingLight();
    const speedKmh = Math.round(Math.abs(this.forwardSpeed) * GAME_CONFIG.SPEED_KMH_FACTOR);
    const maxDisplayKmh = Math.round(bikeSpec.maxBoostMps * GAME_CONFIG.SPEED_KMH_FACTOR);
    let angryMobCount = 0;
    for (const p of this.pedestrians) {
      if (p.mode === 'chasing') angryMobCount += 1;
    }

    const wantedLevel = this.getWantedLevel();
    let policeCount = 0;
    let policeNearestMeters = 999;
    if (wantedLevel > 0) {
      for (const u of this.policeUnits) {
        if (u.active) {
          policeCount += 1;
          const d = Math.round(Math.hypot(u.x - this.playerX, u.z - this.playerZ));
          if (d < policeNearestMeters) policeNearestMeters = d;
        }
      }
    }
    const policeCooldownNorm =
      wantedLevel > 0
        ? THREE.MathUtils.clamp(this.policeCaptureRemainingSec / Math.max(1, this.policeCaptureMaxSec), 0, 1)
        : 0;

    const scoreInt = Math.floor(this.score);
    const m = this.getCurrentMission();
    const mission: HudMission = {
      titleBn: m.titleBn,
      progress: this.missionProgress,
      target: m.target,
      reward: this.getMissionBonus(m),
    };

    this.onHudUpdate({
      gameState: this.gameState,
      score: scoreInt,
      bestScore: Math.max(this.bestScore, scoreInt),
      isNewBest: this.isNewBest,
      topScores: [...this.topScores],
      equippedBikeId: this.equippedBikeId,
      unlockedBikes: [...this.unlockedBikes],
      equippedJerseyId: this.equippedJerseyId,
      speedKmh,
      speedNorm: THREE.MathUtils.clamp(speedKmh / maxDisplayKmh, 0, 1),
      fuelPercent: Math.round(this.getFuelPercent()),
      fuelAmount: Math.round(this.fuelAmount),
      fuelCapacity: bikeSpec.fuelCapacity,
      isRefueling,
      isInFuelZone,
      nearestPumpMeters: this.getNearestFuelStationMeters(),
      isInShowroomZone,
      nearestShowroomMeters: this.getNearestShowroomMeters(),
      isInRestRoomZone,
      nextUnlockBikeId: this.getNextUnlockBikeId(),
      affordableNextBikeId: this.getAffordableNextBikeId(),
      combo: this.combo,
      comboTimerNorm: THREE.MathUtils.clamp(this.comboTimer / bikeSpec.comboHoldSec, 0, 1),
      feverActive: this.combo >= 5,
      distanceMeters: Math.round(this.distanceMeters),
      wrecksCount: this.wrecksCount,
      pedKnockCount: this.pedKnockCount,
      nearMissCount: this.nearMissCount,
      ruleBreakCount: this.ruleBreakCount,
      collectiblesCount: this.collectiblesCount,
      angryMobCount,
      wantedLevel,
      policeCount,
      policeNearestMeters,
      policeCooldownNorm,
      policeRemainingSec: Math.ceil(this.policeCaptureRemainingSec),
      policeCaptureMaxSec: Math.round(this.policeCaptureMaxSec),
      activeViolation: this.activeViolation,
      funnyMessage: this.funnyMessage,
      latestPopup: this.latestPopup,
      mission,
      rankTitleBn: this.getRankTitleBn(scoreInt),
      screenFlashTone: this.screenFlashTone,
      gameOverReasonBn: this.gameOverReasonBn,
      gameOverReasonEn: this.gameOverReasonEn,
      gameOverRoastsBn: this.gameOverRoastsBn,
      lapCount: this.lapCount,
      zoneLabelBn: this.getDhakaZoneLabel(),
      routeHintBn: this.getRouteHintBn(),
      upcomingLight: light.phase,
      upcomingLightMeters: light.meters,
      sfxMuted: this.audio.isSfxMuted(),
      musicMuted: this.audio.isMusicMuted(),
      motionStatus: this.motion.getStatus(),
      motionSensitivity: this.motionSensitivity,
      motionSteer: this.smoothedSteer,
      motionThrottle: this.motion.getThrottle(0),
      driftScore: this.driftIntensity > 0.25 ? Math.round(this.driftScoreAccum) : 0,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      environmentPreset: this.environmentPreset,
      bikeColor: this.bikeColor,
    });
  }

  public setMapPoseListener(
    listener: ((x: number, z: number, yaw: number, speedNorm: number) => void) | null
  ): void {
    this.onMapPoseUpdate = listener;
    this.emitMapPose();
  }

  private emitMapPose(): void {
    if (!this.onMapPoseUpdate) return;
    const maxMps = Math.max(1, this.getActiveBikeSpec().maxBoostMps);
    const speedNorm = THREE.MathUtils.clamp(Math.abs(this.forwardSpeed) / maxMps, 0, 1);
    this.onMapPoseUpdate(this.playerX, this.playerZ, this.playerYaw, speedNorm);
  }

  public dispose(): void {
    this.disposed = true;
    this.onMapPoseUpdate = null;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlurAutoPause);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('touchstart', this.handleFirstGesture);

    this.motion.disable();
    this.audio.dispose();
    this.skyTex.dispose();
    this.headlightProjTex.dispose();
    this.headlightBeamTex.dispose();
    this.headlightFlareTex.dispose();
    this.textures.dispose();
    this.envTargets.forEach((rt) => rt.dispose());
    this.envTargets.clear();
    this.pmremGenerator.dispose();
    if (this.bloomPass) this.bloomPass.dispose();
    if (this.outputPass) this.outputPass.dispose();
    if (this.composer) this.composer.dispose();

    this.trafficRigPool.forEach((pool) => {
      for (const rig of pool) {
        disposeTrafficRig(rig);
      }
    });
    this.trafficRigPool.clear();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        obj.material.dispose();
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

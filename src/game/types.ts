export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSE = 'PAUSE',
  SHOWROOM = 'SHOWROOM',
  CRASHED = 'CRASHED',
  GAME_OVER = 'GAME_OVER',
}

export type BikeTierId = 'glamour_125' | 'thriller_160r' | 'xtreme_160r' | 'karizma_210';

/** Play mode chosen right before a ride starts. */
export type PlayMode = 'police' | 'traffic';

export type SmashClass = 'small_vehicle' | 'medium_commercial' | 'heavy_duty' | 'apex_titan';
export type SmashRank = 1 | 2 | 3 | 4;

export interface BikeSpec {
  id: BikeTierId;
  tier: 1 | 2 | 3;
  smashRank: SmashRank;
  ccLabel: string;
  /** Compact bike name shown next to the CC label on small cards. */
  shortNameBn: string;
  shortNameEn: string;
  unlockScore: number;
  jerseyId: JerseyId;
  /** Visual model scale — bigger for larger-displacement models. */
  modelScale: number;
  nameBn: string;
  nameEn: string;
  taglineBn: string;
  taglineEn: string;
  smashClass: SmashClass;
  smashSummaryBn: string;
  smashSummaryEn: string;
  fuelCapacity: number;
  fuelBurnMult: number;
  comboHoldSec: number;
  nitroDurationSec: number;
  maxNormalMps: number;
  maxBoostMps: number;
  accelMult: number;
  accentHex: string;
}

export const BIKE_ORDER: readonly BikeTierId[] = [
  'glamour_125',
  'thriller_160r',
  'xtreme_160r',
  'karizma_210',
];

/**
 * TESTING PHASE ONLY: every bike is unlocked from the start and stays unlocked
 * across rides. Set this back to `false` to restore score-based progressive
 * unlocks (gated in engine.selectBike / upgradeToAvailableBike / startGame).
 */
export const UNLOCK_ALL_BIKES = true;

/**
 * Bike keys are legacy internal IDs; the names/speeds below are the current
 * Hero Bangladesh models. Speeds are stored as km/h / 3.4 (m/s) because the
 * engine works in metres per second (GAME_CONFIG.SPEED_KMH_FACTOR = 3.4).
 */
export const BIKE_SPECS: Record<BikeTierId, BikeSpec> = {
  glamour_125: {
    id: 'glamour_125',
    tier: 1,
    smashRank: 1,
    ccLabel: '100cc',
    shortNameBn: 'স্প্লেন্ডার প্লাস',
    shortNameEn: 'Splendor Plus',
    unlockScore: 0,
    jerseyId: 'xtreme_125r',
    modelScale: 0.6,
    nameBn: 'হিরো স্প্লেন্ডার প্লাস ১০০সিসি',
    nameEn: 'Hero Splendor Plus 100cc',
    taglineBn: '১০০ সিসি — নির্ভরযোগ্য দৈনন্দিন কমিউটার',
    taglineEn: '100cc Everyday Commuter',
    smashClass: 'small_vehicle',
    smashSummaryBn: 'সাইকেল, রিকশা, সিএনজি, বাইকার, হ্যাচব্যাক ও ছোট প্রাইভেট কার চুরমার',
    smashSummaryEn: 'Smashes small vehicles and private cars',
    fuelCapacity: 100,
    fuelBurnMult: 1.0,
    comboHoldSec: 4.5,
    nitroDurationSec: 2.6,
    maxNormalMps: 90 / 3.4,
    maxBoostMps: 110 / 3.4,
    accelMult: 1.05,
    accentHex: '#ef4444',
  },
  thriller_160r: {
    id: 'thriller_160r',
    tier: 2,
    smashRank: 2,
    ccLabel: '125cc',
    shortNameBn: 'এক্সট্রিম ১২৫আর',
    shortNameEn: 'Xtreme 125R',
    unlockScore: 50000,
    jerseyId: 'karizma_xmr',
    modelScale: 0.65,
    nameBn: 'হিরো এক্সট্রিম ১২৫আর',
    nameEn: 'Hero Xtreme 125R',
    taglineBn: '১২৪.৭ সিসি — স্পোর্টি সিটি কমিউটার',
    taglineEn: '124.7cc Sporty City Commuter',
    smashClass: 'medium_commercial',
    smashSummaryBn: 'কার, এসইউভি, ভ্যান, সিটি বাস ও কার্গো ট্রাক চুরমার',
    smashSummaryEn: 'Smashes cars, vans, city buses & cargo trucks',
    fuelCapacity: 145,
    fuelBurnMult: 0.8,
    comboHoldSec: 6.5,
    nitroDurationSec: 3.8,
    maxNormalMps: 110 / 3.4,
    maxBoostMps: 120 / 3.4,
    accelMult: 1.22,
    accentHex: '#b6da2a',
  },
  xtreme_160r: {
    id: 'xtreme_160r',
    tier: 2,
    smashRank: 3,
    ccLabel: '160cc',
    shortNameBn: 'এক্সট্রিম ১৬০আর',
    shortNameEn: 'Xtreme 160R',
    unlockScore: 200000,
    jerseyId: 'xtreme_160r',
    modelScale: 0.66,
    nameBn: 'হিরো এক্সট্রিম ১৬০আর ৪ভি',
    nameEn: 'Hero Xtreme 160R 4V',
    taglineBn: '১৬৩.২ সিসি ৪-ভাল্ভ — স্পোর্টি স্ট্রিটফাইটার',
    taglineEn: '163.2cc 4V Streetfighter',
    smashClass: 'heavy_duty',
    smashSummaryBn: 'ভারী স্টাফ বাস ও ফায়ার সার্ভিস ট্রাক চুরমার',
    smashSummaryEn: 'Smashes heavy staff buses and fire trucks',
    fuelCapacity: 175,
    fuelBurnMult: 0.7,
    comboHoldSec: 7.5,
    nitroDurationSec: 4.6,
    maxNormalMps: 130 / 3.4,
    maxBoostMps: 160 / 3.4,
    accelMult: 1.35,
    accentHex: '#dc1e26',
  },
  karizma_210: {
    id: 'karizma_210',
    tier: 3,
    smashRank: 4,
    ccLabel: '250cc',
    shortNameBn: 'এক্সট্রিম ২৫০আর',
    shortNameEn: 'Xtreme 250R',
    unlockScore: 300000,
    jerseyId: 'xtreme_125r',
    modelScale: 0.67,
    nameBn: 'হিরো এক্সট্রিম ২৫০আর',
    nameEn: 'Hero Xtreme 250R',
    taglineBn: '২৪৯ সিসি — শক্তিশালী স্ট্রিটফাইটার',
    taglineEn: '249cc Powerful Streetfighter',
    smashClass: 'apex_titan',
    smashSummaryBn: 'পুলিশ ছাড়া সব গাড়ি চুরমার; পুলিশের সাথে ধাক্কা মানেই গেম শেষ!',
    smashSummaryEn: 'Smashes every vehicle except police — police contact ends the ride',
    fuelCapacity: 220,
    fuelBurnMult: 0.55,
    comboHoldSec: 9.5,
    nitroDurationSec: 6.0,
    maxNormalMps: 160 / 3.4,
    maxBoostMps: 175 / 3.4,
    accelMult: 1.55,
    accentHex: '#ecc914',
  },
};

export type JerseyId = 'xtreme_125r' | 'thriller_160r' | 'xtreme_160r' | 'karizma_xmr';

export interface JerseySpec {
  id: JerseyId;
  bikeId: BikeTierId;
  nameBn: string;
  nameEn: string;
  subtitleBn: string;
  subtitleEn: string;
  isDefault: boolean;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  collarHex: string;
  cuffHex: string;
  shoulderHex: string;
}

export const JERSEY_ORDER: readonly JerseyId[] = [
  'xtreme_125r',
  'thriller_160r',
  'xtreme_160r',
  'karizma_xmr',
];

export const JERSEY_SPECS: Record<JerseyId, JerseySpec> = {
  xtreme_125r: {
    id: 'xtreme_125r',
    bikeId: 'glamour_125',
    nameBn: 'ব্ল্যাক-গ্রে স্টেলথ',
    nameEn: 'Stealth Black',
    subtitleBn: 'স্প্লেন্ডার ১০০সিসি ও এক্সট্রিম ২৫০আর বাইকের সাথে অটো পরিহিত',
    subtitleEn: 'Paired with Splendor 100cc & Xtreme 250R',
    isDefault: true,
    primaryHex: '#0a0a0c',
    secondaryHex: '#5a5e60',
    accentHex: '#ffffff',
    collarHex: '#09090b',
    cuffHex: '#737779',
    shoulderHex: '#0a0a0c',
  },
  thriller_160r: {
    id: 'thriller_160r',
    bikeId: 'thriller_160r',
    nameBn: 'থ্রিলার ১৬০আর ৪ভি (নেভি-লাইম)',
    nameEn: 'Thriller 160R 4V',
    subtitleBn: 'থ্রিলার ১৬০আর ৪ভি বাইকের সাথে অটো পরিহিত',
    subtitleEn: 'Paired with Hero Thriller 160R 4V',
    isDefault: false,
    primaryHex: '#072b42',
    secondaryHex: '#b6da2a',
    accentHex: '#ef4444',
    collarHex: '#9ec626',
    cuffHex: '#072b42',
    shoulderHex: '#0c3a57',
  },
  xtreme_160r: {
    id: 'xtreme_160r',
    bikeId: 'xtreme_160r',
    nameBn: 'এক্সট্রিম ১৬০আর (রেড-ব্ল্যাক)',
    nameEn: 'Xtreme 160R Crimson',
    subtitleBn: 'এক্সট্রিম ১৬০আর বাইকের সাথে অটো পরিহিত',
    subtitleEn: 'Paired with Hero Xtreme 160R',
    isDefault: false,
    primaryHex: '#dc1e26',
    secondaryHex: '#0b0b0d',
    accentHex: '#e5e7eb',
    collarHex: '#09090b',
    cuffHex: '#18181b',
    shoulderHex: '#dc1e26',
  },
  karizma_xmr: {
    id: 'karizma_xmr',
    bikeId: 'thriller_160r',
    nameBn: 'এক্সট্রিম ১২৫আর (ইয়েলো-ব্ল্যাক)',
    nameEn: 'Xtreme 125R Yellow',
    subtitleBn: 'এক্সট্রিম ১২৫আর বাইকের সাথে অটো পরিহিত',
    subtitleEn: 'Paired with Hero Xtreme 125R',
    isDefault: false,
    primaryHex: '#ecc914',
    secondaryHex: '#09090b',
    accentHex: '#52525b',
    collarHex: '#09090b',
    cuffHex: '#9e840c',
    shoulderHex: '#09090b',
  },
};

export type VehicleTier = 'small' | 'medium' | 'large';

export type VehicleKind =
  | 'cycle'
  | 'rickshaw'
  | 'cng'
  | 'biker'
  | 'vangari'
  | 'hatchback'
  | 'car'
  | 'taxi'
  | 'sport'
  | 'muscle'
  | 'suv_prado'
  | 'pickup'
  | 'leguna'
  | 'van'
  | 'police'
  | 'ambulance'
  | 'rab'
  | 'covered_van'
  | 'cement_mixer'
  | 'bus_nitol'
  | 'bus_nitol_staff'
  | 'bus_brtc'
  | 'bus_hanif'
  | 'bus_shohag'
  | 'bus_double_decker'
  | 'truck'
  | 'oil_tanker'
  | 'fire_truck'
  | 'army'
  | 'monster';

export type TrafficLightPhase = 'GREEN' | 'YELLOW' | 'RED';

export interface VehicleSpec {
  tier: VehicleTier;
  smashRank: SmashRank; // 1 small, 2 medium/commercial, 3 heavy, 4 largest titans
  nameBn: string;
  nameEn: string;
  scoreValue: number;
  minSpeed: number;
  maxSpeed: number;
  halfWidth: number;
  halfLength: number;
  canTint: boolean;
  isBike?: boolean;
  arteryWeight: number;
  cityWeight: number;
}

export interface InputState {
  accelerate: boolean;
  brake: boolean;
  reverse: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
  handbrake: boolean;
  horn: boolean;
}

export interface EventPopup {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'bonus' | 'warning' | 'danger' | 'refuel';
}

export interface HudMission {
  titleBn: string;
  progress: number;
  target: number;
  reward: number;
}

export type MotionStatus = 'off' | 'waiting' | 'active' | 'unsupported' | 'denied' | 'insecure';

export type EnvironmentPresetId = 'morning' | 'afternoon' | 'sunset' | 'night';
export type BikeColor = 'black' | 'red' | 'ash';

export const BIKE_COLORS: readonly {
  id: BikeColor;
  labelBn: string;
  labelEn: string;
  swatch: string;
}[] = [
  { id: 'black', labelBn: 'কালো', labelEn: 'Black', swatch: '#09090b' },
  { id: 'red', labelBn: 'লাল', labelEn: 'Red', swatch: '#dc1e26' },
  { id: 'ash', labelBn: 'অ্যাশ', labelEn: 'Ash', swatch: '#9ca3af' },
] as const;

export const ENVIRONMENT_PRESETS: readonly {
  id: EnvironmentPresetId;
  labelBn: string;
  labelEn: string;
}[] = [
  { id: 'morning', labelBn: 'সকাল', labelEn: 'Morning' },
  { id: 'afternoon', labelBn: 'দুপুর', labelEn: 'Afternoon' },
  { id: 'sunset', labelBn: 'গোধূলি', labelEn: 'GTA 6 Sunset' },
  { id: 'night', labelBn: 'রাত', labelEn: 'Neon Night' },
] as const;

export interface HudSnapshot {
  gameState: GameState;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  topScores: number[];
  equippedBikeId: BikeTierId;
  unlockedBikes: BikeTierId[];
  equippedJerseyId: JerseyId;
  speedKmh: number;
  speedNorm: number; // 0..1
  fuelPercent: number;
  fuelAmount: number;
  fuelCapacity: number;
  isRefueling: boolean;
  isInFuelZone: boolean;
  nearestPumpMeters: number;
  isInShowroomZone: boolean;
  nearestShowroomMeters: number;
  isInRestRoomZone: boolean;
  nextUnlockBikeId: BikeTierId | null;
  affordableNextBikeId: BikeTierId | null;
  combo: number;
  comboTimerNorm: number; // 0..1
  feverActive: boolean;
  distanceMeters: number;
  wrecksCount: number;
  pedKnockCount: number;
  nearMissCount: number;
  ruleBreakCount: number;
  collectiblesCount: number;
  angryMobCount: number;
  wantedLevel: 0 | 1 | 2 | 3;
  policeCount: number;
  policeNearestMeters: number;
  policeCooldownNorm: number;
  policeRemainingSec: number;
  policeCaptureMaxSec: number;
  activeViolation: string | null;
  funnyMessage: string | null;
  latestPopup: EventPopup | null;
  mission: HudMission;
  rankTitleBn: string;
  screenFlashTone: 'none' | 'red' | 'amber' | 'green';
  gameOverReasonBn: string;
  gameOverReasonEn: string;
  gameOverRoastsBn: string[];
  lapCount: number;
  zoneLabelBn: string;
  routeHintBn: string;
  upcomingLight: TrafficLightPhase | null;
  upcomingLightMeters: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  motionStatus: MotionStatus;
  motionSensitivity: 'low' | 'medium' | 'high';
  motionSteer: number;
  motionThrottle: number;
  driftScore: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  environmentPreset: EnvironmentPresetId;
  bikeColor: BikeColor;
}

export const GAME_CONFIG = {
  LOOP_LENGTH: 960, // Extended downtown/city grid: 12 blocks * 80m
  BLOCK_LENGTH: 80,
  BLOCK_COUNT: 12,
  ARTERY_HALF_WIDTH: 9.6, // -9.6 to +9.6
  ARTERY_LANES: [-6.75, -3.25, 3.25, 6.75] as readonly number[], // Keep-left: -6.75/-3.25 go -Z; +3.25/+6.75 oncoming +Z
  AVENUE_LEFT_INNER_X: -34,
  AVENUE_RIGHT_INNER_X: 34,
  AVENUE_LEFT_OUTER_X: -62,
  AVENUE_RIGHT_OUTER_X: 62,
  WORLD_PERIMETER_X: 78,
  MEDIAN_HALF_WIDTH: 0.72,
  INTERSECTION_Z_POSITIONS: [-200, -280, -520, -680, -840, -920] as readonly number[],
  FUEL_PAD_HALF_LENGTH: 11.5,
  FUEL_REFILL_MAX_SPEED_KMH: 24,
  FUEL_REFILL_RATE_PER_SEC: 55,
  SHOWROOM_PAD_HALF_LENGTH: 11.5,
  SHOWROOM_MAX_SPEED_KMH: 25,
  RESTROOM_PAD_HALF_LENGTH: 11.5,
  RESTROOM_MAX_SPEED_KMH: 26,
  EMPTY_STOPPED_GAMEOVER_SEC: 4.0,
  BIKE_SCALE: 0.62,
  MAX_SPEED_NORMAL_MPS: 38,
  MAX_SPEED_BOOST_MPS: 50,
  MAX_SPEED_APEX_BOOST_MPS: 66,
  MAX_SPEED_EMPTY_MPS: 10,
  MAX_REVERSE_MPS: 8.5,
  SPEED_KMH_FACTOR: 3.4,
  TRAFFIC_SPEED_BOOST: 1.25,
  ARTERY_TRAFFIC_COUNT: 48,
  CITY_TRAFFIC_COUNT: 36,
  HIGH_SPEED_MSG_THRESHOLD_KMH: 80,
  TITAN_TRAFFIC_CAP: 6, // Max rank-3+ heavy vehicles on the road at once
  BEST_SCORE_STORAGE_KEY: 'hero_rastar_raja_best_score_v2',
  TOP_SCORES_STORAGE_KEY: 'hero_rastar_raja_top_scores_v1',
} as const;

export const CORRIDOR_CONFIG = {
  // Metro extension: Farmgate -> Agargaon Metro -> Tejgaon Turnoff
  METRO_EXT_MIN_Z: -1240,
  AGARGAON_STATION_Z: -920,
  TEJGAON_TURNOFF_Z: -1120,
  METRO_END_UTURN_Z: -1220,

  // Downtown south/start-end wide U-turn turnaround (behind the spawn point)
  DOWNTOWN_SOUTH_UTURN_Z: 20,

  // Tejgaon -> Mohakhali -> Banani -> Kuril -> Uttara North Highway Spine
  SPINE_X: 140,
  SPINE_HALF_WIDTH: 10.4, // x = 129.6..150.4
  SPINE_LANES: [132.6, 136.75, 143.25, 147.4] as readonly number[], // 132.6/136.75 North (-Z); 143.25/147.4 South (+Z)
  SPINE_MAX_Z: -1020,
  SPINE_MIN_Z: -6940,
  TEJGAON_SHOWROOM_Z: -1240,
  TEJGAON_PUMP_Z: -1540,
  MOHAKHALI_FLYOVER_START_Z: -1780,
  MOHAKHALI_FLYOVER_END_Z: -2020,
  MOHAKHALI_FLYOVER_PEAK_Y: 4.8,
  MOHAKHALI_BUS_TERMINAL_Z: -1670,
  BANANI_PUMP_Z: -2280,
  BANANI_FLYOVER_START_Z: -2420,
  BANANI_FLYOVER_END_Z: -2680,
  BANANI_FLYOVER_PEAK_Y: 5.2,
  KURIL_SPLIT_Z: -2920,
  AIRPORT_FLYOVER_START_Z: -4180,
  AIRPORT_FLYOVER_END_Z: -4540,
  AIRPORT_FLYOVER_PEAK_Y: 5.8,
  AIRPORT_TERMINAL_Z: -4360,
  JOSIMUDDIN_FLYOVER_START_Z: -5480,
  JOSIMUDDIN_FLYOVER_END_Z: -5840,
  JOSIMUDDIN_FLYOVER_PEAK_Y: 5.6,
  UTTARA_PUMP_Z: -6560,
  UTTARA_SHOWROOM_Z: -6740,
  UTTARA_UTURN_Z: -6880,

  // 300 Feet / Purbachal 6-Lane Expressway
  EXPRESSWAY_Z: -2920,
  EXPRESSWAY_MIN_X: 140,
  EXPRESSWAY_MAX_X: 5240,
  EXPRESSWAY_HALF_WIDTH: 22, // z = -2942 .. -2898
  EXPRESSWAY_OUTBOUND_LANES_Z: [-2934.5, -2930.5, -2926.5] as readonly number[], // East (+X) Keep-Left (North side)
  EXPRESSWAY_INBOUND_LANES_Z: [-2913.5, -2909.5, -2905.5] as readonly number[], // West (-X) Keep-Left (South side)
  EXPRESSWAY_CANAL_MIN_Z: -2922.5,
  EXPRESSWAY_CANAL_MAX_Z: -2917.5,
  EXPRESSWAY_SOUTH_PUMP_X: 920,
  EXPRESSWAY_NORTH_PUMP_X: 1750,
  NEELA_MARKET_X: 1380,
  NEELA_SHOWROOM_X: 1340,
  NEELA_RESTROOM_X: 1420,
  PURBACHAL_UTURN_X: 5170,
} as const;

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  cycle: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'সাইকেল',
    nameEn: 'Bicycle',
    scoreValue: 80,
    minSpeed: 5.5,
    maxSpeed: 8.5,
    halfWidth: 0.36,
    halfLength: 0.9,
    canTint: true,
    isBike: true,
    arteryWeight: 7,
    cityWeight: 10,
  },
  rickshaw: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'রিকশা',
    nameEn: 'Rickshaw',
    scoreValue: 110,
    minSpeed: 6,
    maxSpeed: 9.5,
    halfWidth: 0.64,
    halfLength: 1.3,
    canTint: true,
    arteryWeight: 9,
    cityWeight: 12,
  },
  vangari: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'ভ্যানগাড়ি',
    nameEn: 'Van-Gari',
    scoreValue: 100,
    minSpeed: 5.5,
    maxSpeed: 8.5,
    halfWidth: 0.68,
    halfLength: 1.35,
    canTint: true,
    arteryWeight: 4,
    cityWeight: 6,
  },
  cng: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'সিএনজি',
    nameEn: 'CNG Auto',
    scoreValue: 160,
    minSpeed: 10,
    maxSpeed: 14.5,
    halfWidth: 0.68,
    halfLength: 1.3,
    canTint: false,
    arteryWeight: 10,
    cityWeight: 9,
  },
  biker: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'বাইকার',
    nameEn: 'Commuter Bike',
    scoreValue: 140,
    minSpeed: 12,
    maxSpeed: 18,
    halfWidth: 0.38,
    halfLength: 0.95,
    canTint: true,
    isBike: true,
    arteryWeight: 7,
    cityWeight: 6,
  },
  hatchback: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'হ্যাচব্যাক',
    nameEn: 'Hatchback',
    scoreValue: 180,
    minSpeed: 11,
    maxSpeed: 16,
    halfWidth: 0.78,
    halfLength: 1.65,
    canTint: true,
    arteryWeight: 5,
    cityWeight: 5,
  },
  car: {
    tier: 'medium',
    smashRank: 1,
    nameBn: 'প্রাইভেট কার',
    nameEn: 'Sedan',
    scoreValue: 220,
    minSpeed: 12,
    maxSpeed: 18,
    halfWidth: 0.82,
    halfLength: 1.85,
    canTint: true,
    arteryWeight: 8,
    cityWeight: 6,
  },
  taxi: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'ট্যাক্সি ক্যাব',
    nameEn: 'Dhaka Taxi',
    scoreValue: 230,
    minSpeed: 12,
    maxSpeed: 17,
    halfWidth: 0.82,
    halfLength: 1.85,
    canTint: false,
    arteryWeight: 4,
    cityWeight: 4,
  },
  sport: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'স্পোর্টস কার',
    nameEn: 'Sport Car',
    scoreValue: 300,
    minSpeed: 15,
    maxSpeed: 22,
    halfWidth: 0.85,
    halfLength: 1.9,
    canTint: true,
    arteryWeight: 3,
    cityWeight: 2,
  },
  muscle: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'মাসল কার',
    nameEn: 'Muscle Car',
    scoreValue: 290,
    minSpeed: 14,
    maxSpeed: 21,
    halfWidth: 0.86,
    halfLength: 1.95,
    canTint: true,
    arteryWeight: 2,
    cityWeight: 1,
  },
  suv_prado: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'প্রাডো ভিআইপি জিপ',
    nameEn: 'Prado VIP SUV',
    scoreValue: 380,
    minSpeed: 13.5,
    maxSpeed: 20,
    halfWidth: 0.92,
    halfLength: 2.15,
    canTint: true,
    arteryWeight: 4,
    cityWeight: 3,
  },
  pickup: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'পিকআপ',
    nameEn: 'Pickup',
    scoreValue: 240,
    minSpeed: 11,
    maxSpeed: 16,
    halfWidth: 0.86,
    halfLength: 2.0,
    canTint: true,
    arteryWeight: 4,
    cityWeight: 4,
  },
  leguna: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'লেগুনা',
    nameEn: 'Leguna',
    scoreValue: 250,
    minSpeed: 11,
    maxSpeed: 15.5,
    halfWidth: 0.78,
    halfLength: 1.95,
    canTint: false,
    arteryWeight: 5,
    cityWeight: 4,
  },
  van: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'মাইক্রোবাস',
    nameEn: 'Microbus Van',
    scoreValue: 240,
    minSpeed: 11,
    maxSpeed: 16,
    halfWidth: 0.86,
    halfLength: 2.0,
    canTint: true,
    arteryWeight: 4,
    cityWeight: 4,
  },
  police: {
    tier: 'small',
    smashRank: 1,
    nameBn: 'ডিএমপি পুলিশ বাইক',
    nameEn: 'DMP Police Bike',
    scoreValue: 340,
    minSpeed: 15,
    maxSpeed: 24,
    halfWidth: 0.44,
    halfLength: 1.15,
    canTint: false,
    isBike: true,
    arteryWeight: 0,
    cityWeight: 0,
  },
  ambulance: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'অ্যাম্বুলেন্স',
    nameEn: 'Ambulance',
    scoreValue: 320,
    minSpeed: 14,
    maxSpeed: 20,
    halfWidth: 0.88,
    halfLength: 2.1,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 2,
  },
  rab: {
    tier: 'medium',
    smashRank: 2,
    nameBn: 'র‍্যাব ভ্যান',
    nameEn: 'RAB Van',
    scoreValue: 360,
    minSpeed: 13,
    maxSpeed: 19,
    halfWidth: 0.88,
    halfLength: 2.1,
    canTint: false,
    arteryWeight: 0,
    cityWeight: 0,
  },
  covered_van: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'কাভার্ড ভ্যান',
    nameEn: 'Covered Freight Van',
    scoreValue: 540,
    minSpeed: 9.5,
    maxSpeed: 14,
    halfWidth: 1.02,
    halfLength: 3.15,
    canTint: false,
    arteryWeight: 3,
    cityWeight: 0,
  },
  cement_mixer: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'নিটল সিমেন্ট মিক্সার',
    nameEn: 'Nitol Cement Mixer',
    scoreValue: 680,
    minSpeed: 8.5,
    maxSpeed: 12.5,
    halfWidth: 1.04,
    halfLength: 3.25,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  bus_nitol: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'নিটল বাস',
    nameEn: 'Nitol Bus',
    scoreValue: 560,
    minSpeed: 10,
    maxSpeed: 14.5,
    halfWidth: 1.05,
    halfLength: 3.6,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  bus_brtc: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'বিআরটিসি বাস',
    nameEn: 'BRTC Bus',
    scoreValue: 560,
    minSpeed: 9.5,
    maxSpeed: 13.5,
    halfWidth: 1.08,
    halfLength: 3.85,
    canTint: false,
    arteryWeight: 3,
    cityWeight: 0,
  },
  bus_hanif: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'হানিফ এন্টারপ্রাইজ',
    nameEn: 'Hanif Bus',
    scoreValue: 580,
    minSpeed: 11,
    maxSpeed: 15.5,
    halfWidth: 1.05,
    halfLength: 3.7,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  bus_shohag: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'সোহাগ পরিবহন',
    nameEn: 'Shohag Bus',
    scoreValue: 580,
    minSpeed: 11,
    maxSpeed: 15.5,
    halfWidth: 1.05,
    halfLength: 3.7,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  truck: {
    tier: 'large',
    smashRank: 2,
    nameBn: 'কার্গো ট্রাক',
    nameEn: 'Cargo Truck',
    scoreValue: 520,
    minSpeed: 9,
    maxSpeed: 13,
    halfWidth: 1.04,
    halfLength: 3.35,
    canTint: false,
    arteryWeight: 3,
    cityWeight: 0,
  },
  bus_nitol_staff: {
    tier: 'large',
    smashRank: 3,
    nameBn: 'নিটল-নিলয় স্টাফ বাস',
    nameEn: 'Nitol-Niloy Staff Bus',
    scoreValue: 760,
    minSpeed: 10.5,
    maxSpeed: 15,
    halfWidth: 1.06,
    halfLength: 3.7,
    canTint: false,
    arteryWeight: 3,
    cityWeight: 0,
  },
  bus_double_decker: {
    tier: 'large',
    smashRank: 4,
    nameBn: 'বিআরটিসি ডাবল ডেকার',
    nameEn: 'BRTC Double-Decker',
    scoreValue: 860,
    minSpeed: 9.5,
    maxSpeed: 13.5,
    halfWidth: 1.1,
    halfLength: 3.95,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  oil_tanker: {
    tier: 'large',
    smashRank: 4,
    nameBn: 'তেলের ট্যাংকার',
    nameEn: 'Fuel Oil Tanker',
    scoreValue: 920,
    minSpeed: 9,
    maxSpeed: 13,
    halfWidth: 1.08,
    halfLength: 3.8,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  fire_truck: {
    tier: 'large',
    smashRank: 3,
    nameBn: 'ফায়ার সার্ভিস ট্রাক',
    nameEn: 'Fire Service Truck',
    scoreValue: 960,
    minSpeed: 12,
    maxSpeed: 17,
    halfWidth: 1.06,
    halfLength: 3.55,
    canTint: false,
    arteryWeight: 2,
    cityWeight: 0,
  },
  army: {
    tier: 'large',
    smashRank: 4,
    nameBn: 'বাংলাদেশ সেনাবাহিনী',
    nameEn: 'Bangladesh Army Van',
    scoreValue: 820,
    minSpeed: 10,
    maxSpeed: 14,
    halfWidth: 1.02,
    halfLength: 3.1,
    canTint: false,
    arteryWeight: 1,
    cityWeight: 0,
  },
  monster: {
    tier: 'large',
    smashRank: 4,
    nameBn: 'মনস্টার ট্রাক',
    nameEn: 'Monster Truck',
    scoreValue: 980,
    minSpeed: 10.5,
    maxSpeed: 15,
    halfWidth: 1.15,
    halfLength: 2.6,
    canTint: false,
    arteryWeight: 1,
    cityWeight: 0,
  },
};

export const FUNNY_BENGALI_MESSAGES: readonly string[] = [
  'আস্তে চালাও ভাই, তুমি স্পাইডার-ম্যান না!',
  'হিরো বাইক চালাও, গতি তো বাড়বেই—বউ-পোলাপানের কথাও ভাবো!',
  'ভাই, মহাখালী-গুলিস্তান রাস্তাটা রেসিং ট্র্যাক না!',
  'ব্রেকটা মনে আছে তো, হিরো?',
  'হেলমেট শক্ত করে ধরো, রকেট হয়ে যাচ্ছ!',
  'এত স্পিড! পেছনে কি ডিএমপি নাকি বউ?',
  'রাস্তার রাজা মানেই উড়ালপঙ্খী না ভাই!',
  'একটি দুর্ঘটনা, সারা জীবনের কান্না—গতি কমাও হিরো!',
  'নিটল-নিলয় স্টাফ বাস দেখলে সালাম দিয়ে সাইড নাও!',
];

export const FUNNY_DEATH_LINES_BN: readonly string[] = [
  'চড় খেয়ে রাস্তার রাজা এখন রাস্তার প্রজা!',
  'একটি দুর্ঘটনা, সারা জীবনের কান্না — ব্রেক ধরলে আজকে বাঁচতা!',
  'ভাই, বাসের সাথে হিরোগিরি করতে গিয়ে ফ্ল্যাট হয়ে গেলা!',
  'পাবলিকের মাইর দুনিয়ার বাইর—পরের বার ব্রেক চাপিও!',
  'হেলমেট ছিল বলে রক্ষা, না হলে আজ বিরিয়ানি মিস হতো!',
  'রাস্তার মাঝে কলাগাছ হয়ে গেলা তো ভাই — একটু আস্তে চালাও!',
  'ট্রাক ভাই বললো: "আমি তো লাইনেই ছিলাম, তুই আইসা সালাম দিলি কেন?"',
  'বউ ফোন দিয়ে বলছে: "কই তুমি?" — এখন বলো "আকাশে উড়তেসি!"',
  'রিকশার ঘণ্টি শুনেও সরলা না, এখন রাস্তার ময়লা গুনো!',
  'স্পিড ছিল রকেটের মতো, আর ব্রেকটা ছিল চায়ের ছুটিতে!',
  'এমন ল্যান্ডিং করলা যে গুগল ম্যাপও বলছে: "রাস্তা হারিয়েছে!"',
  'ভ্যানগাড়ির আলু আর তোমার স্বপ্ন — দুটোই ছড়িয়ে গেল রাস্তায়!',
  'ডাবল-ডেকার বাস বললো: "ছোট ভাই, আগে বড় বাইক আনো!"',
  'ফেসবুক লাইভে পাবলিক ক্যাপশন দিছে: "রাস্তার রাজার জরুরি বৈঠক!"',
  'দোকানের কাকা জিজ্ঞেস করে: "ভাই, ডানায় চোট লাগে নাই তো?"',
  'হিরো বাইক তো মজবুত, কিন্তু রাস্তার খাম্বা আরও মজবুত!',
  'ভাই, এই স্টান্টের জন্য অস্কার না—এক কাপ আদা চা প্রাপ্য!',
  'মহাখালী ফ্লাইওভারের কাকগুলোও তালি দিচ্ছে তোমার উড়াল দেখে!',
  'হর্ন বাজালেই রাস্তা খালি হয় না — মাঝে মাঝে ডানে-বামেও তাকাইও!',
  'আয়হায়! এক ধাক্কায় সব কম্বো শেষ, পকেটও খালি!',
  'বন্ধুরা বললো: "ভাই, তুই কি রাস্তা মাপতে বের হইছিস?"',
  'সিগন্যাল লাল ছিল, কিন্তু তোমার মন ছিল সবুজ — ফল হাতে নাতে!',
  'রাস্তার কুকুরও মাথা নেড়ে বললো: "এভাবে কেউ চালায় রে পাগলা!"',
  'আজকের রাইড স্পন্সরড বাই: মামা-চাচা ও পাবলিকের থাপ্পড়!',
  'এত জোরে চালানোর পর এখন পাদুকাও খুঁজে পাওয়া যাচ্ছে না!',
  'উড়ালপঙ্খী হতে গিয়ে সিএনজির বাম্পারে চুমু খেয়ে গেলা!',
  'এক সেকেন্ড আগেও হিরো ছিলা, এক ধাক্কায় পুরো জিরো!',
  'ভাই, ব্রেক প্যাডেলটা কি শোরুমে রেখে আসছিলা?!',
  'সার্ফিং করতে গেলা রাস্তায়—তাও আবার বাসের সামনে!',
  'পাশের টংয়ের চা ঠান্ডা হয়ে গেল তোমার ওভারটেক দেখতে দেখতে!',
];

export const GAME_OVER_PUBLIC_ROASTS_BN: readonly string[] = [
  'চায়ের মামা: "হাসতে হাসতে আমার দুধ-চা পড়ে গেল রে ভাই!"',
  'রিকশাওয়ালা চাচা: "বাবা, আমার তিন চাকার বেল শুনেও ব্রেক দিলা না!"',
  'বাসের হেল্পার: "ওস্তাদ, বামে তো পুরো রানওয়ে খালি ছিল!"',
  'সিএনজি ড্রাইভার: "মামা, আজ মিটার ছাড়াই আকাশ ভ্রমণ হয়ে গেল!"',
  'পাশের আন্টি: "ও মাগো! ছেলেটা তো বাইক ছেড়ে সুপারম্যান হয়ে গেল!"',
  'ট্রাফিক সার্জেন্ট: "কেস লিখব কি ভাই, হাসিই তো থামতেসে না!"',
  'ফুচকা মামা: "ভাইয়ের এমন ফ্লাইট দেখে আমার টকও টক হয়ে গেছে!"',
  'ফেসবুক পাবলিক: "ভিডিও ভাইরাল! ক্যাপশন: ব্রেক কী জিনিস?"',
  'শোরুমের গার্ড: "বস, আগে হেলমেট ঠিক করেন, তারপর হিরোগিরি!"',
  'মুরব্বি পথচারী: "একটি দুর্ঘটনা, সারা জীবনের কান্না — মনে রাইখো বাবা!"',
  'হকার ভাই: "ঝালমুড়ি লাগবে ভাই? পড়ার পর তো খিদা লাগার কথা!"',
  'স্কুলছাত্র: "ওয়াও আংকেল! সার্কাসের চেয়েও দারুণ জাম্প দিলেন!"',
  'টংয়ের কাস্টমার: "এই বাইকারকে কেউ একটু আদা-চা আর ব্যথার মলম দাও!"',
  'প্রাইভেট কার চালক: "ভাই, আমার বনেটটা কি বিছানা মনে হইছে?"',
  'মেট্রোরেলের যাত্রী: "উপর থেকে দেখলাম — আজকের সেরা কমেডি শো!"',
  'বন্ধুমহল: "দোস্ত, তোর লাইসেন্স না—রকেট চালানোর পারমিট লাগবে!"',
  'পানের দোকানদার: "পান খাবা ভাই? ধাক্কা খেয়ে তো মুখ শুকায় গেছে!"',
  'কাকের ঝাঁক: "কা কা! এই রাস্তায় আমরাই এর চেয়ে ভালো ল্যান্ড করি!"',
];

export const NITOL_NILOY_SIGNS: readonly {
  title: string;
  sub: string;
  bg: string;
  fg: string;
  accent: string;
  isMedical?: boolean;
}[] = [
  {
    title: 'নিটল-নিলয় গ্রুপ',
    sub: 'NITOL NILOY GROUP • হিরো অফিশিয়াল',
    bg: '#0f172a',
    fg: '#fde047',
    accent: '#dc2626',
  },
  {
    title: 'নিলয় মোটরস লিমিটেড',
    sub: 'হিরো মোটরসাইকেল শোরুম ও সার্ভিস',
    bg: '#991b1b',
    fg: '#ffffff',
    accent: '#facc15',
  },
  {
    title: 'নিটল-নিলয় টাওয়ার • মহাখালী',
    sub: 'টাটা বাস-ট্রাক ও স্টাফ সার্ভিস হাব',
    bg: '#1e3a8a',
    fg: '#fef08a',
    accent: '#38bdf8',
  },
  {
    title: 'নিটল সিমেন্ট',
    sub: 'মজবুত নির্মাণের ভরসা • ঢাকা',
    bg: '#065f46',
    fg: '#ffffff',
    accent: '#fde047',
  },
  {
    title: 'নিটল ইন্স্যুরেন্স',
    sub: 'নিরাপদ পথচলার সঙ্গী • গুলিস্তান শাখা',
    bg: '#7c2d12',
    fg: '#fef3c7',
    accent: '#f59e0b',
  },
  {
    title: 'হাজী বিরিয়ানি ও মামা চা',
    sub: 'গরম সিঙ্গারা • ফার্মগেট মোড়',
    bg: '#111827',
    fg: '#f8fafc',
    accent: '#ef4444',
  },
  // Hospitals & Clinics
  {
    title: 'ঢাকা স্পেশালাইজড হাসপাতাল',
    sub: 'EMERGENCY 24/7 • আইসিইউ ও ট্রমা সেন্টার',
    bg: '#f8fafc',
    fg: '#b91c1c',
    accent: '#dc2626',
    isMedical: true,
  },
  {
    title: 'ল্যাবএইড হাসপাতাল',
    sub: 'LABAID SPECIALIZED • ২৪ ঘণ্টা জরুরি সেবা',
    bg: '#0f172a',
    fg: '#f8fafc',
    accent: '#ef4444',
    isMedical: true,
  },
  {
    title: 'ইবনে সিনা হাসপাতাল ও ক্লিনিক',
    sub: 'IBNE SINA HOSPITAL • কনসালটেশন ও সার্জারি',
    bg: '#065f46',
    fg: '#ffffff',
    accent: '#34d399',
    isMedical: true,
  },
  {
    title: 'পপুলার মেডিকেল হাসপাতাল',
    sub: 'POPULAR HOSPITAL • কেবিন ও ইমার্জেন্সি',
    bg: '#1e3a8a',
    fg: '#fef08a',
    accent: '#38bdf8',
    isMedical: true,
  },
  {
    title: 'ইউনাইটেড সিটি হাসপাতাল',
    sub: 'CARDIAC & ORTHOPEDIC TRAUMA CARE',
    bg: '#f1f5f9',
    fg: '#0f766e',
    accent: '#0d9488',
    isMedical: true,
  },
  {
    title: 'মা ও শিশু জেনারেল হাসপাতাল',
    sub: 'MATERNITY & CHILD CARE • ২৪ ঘণ্টা খোলা',
    bg: '#881337',
    fg: '#ffffff',
    accent: '#fda4af',
    isMedical: true,
  },
  // Diagnostic Centers & Pharmacies
  {
    title: 'পপুলার ডায়াগনস্টিক সেন্টার',
    sub: 'MRI • CT SCAN • ডিজিটাল এক্স-রে ল্যাব',
    bg: '#172554',
    fg: '#ffffff',
    accent: '#ef4444',
    isMedical: true,
  },
  {
    title: 'ল্যাবএইড ডায়াগনস্টিক ল্যাব',
    sub: 'BLOOD TEST • ECG • আল্ট্রাসনোগ্রাম',
    bg: '#ffffff',
    fg: '#1e293b',
    accent: '#dc2626',
    isMedical: true,
  },
  {
    title: 'মেডিনোভা ডায়াগনস্টিক সেন্টার',
    sub: 'MEDINOVA MEDICAL • দ্রুত প্যাথলজি রিপোর্ট',
    bg: '#134e4a',
    fg: '#fef9c3',
    accent: '#2dd4bf',
    isMedical: true,
  },
  {
    title: 'কমফোর্ট ডায়াগনস্টিক ও ল্যাব',
    sub: 'DIGITAL X-RAY • PATHOLOGY • USG',
    bg: '#312e81',
    fg: '#f8fafc',
    accent: '#f43f5e',
    isMedical: true,
  },
  {
    title: 'লাজ ফার্মা ২৪/৭ (LAZZ PHARMA)',
    sub: 'জরুরি ওষুধ, অক্সিজেন ও সার্জিক্যাল স্টোর',
    bg: '#047857',
    fg: '#fef08a',
    accent: '#ef4444',
    isMedical: true,
  },
  {
    title: 'তমাল ফার্মেসি ও হেলথ মার্ট',
    sub: 'MEDICINE CORNER • ২৪ ঘণ্টা ফার্মেসি',
    bg: '#f8fafc',
    fg: '#065f46',
    accent: '#10b981',
    isMedical: true,
  },
  // Shops, Supermarkets, Electronics, Food, Banks & Hotels
  {
    title: 'স্বপ্ন সুপারশপ (SHWAPNO)',
    sub: 'DAILY GROCERY • ফ্রেশ বাজার ও বেকারি',
    bg: '#b91c1c',
    fg: '#fef08a',
    accent: '#22c55e',
  },
  {
    title: 'আড়ং ও ফ্যাশন প্লাজা',
    sub: 'দেশি পোশাক • লাইফস্টাইল শপিং মল',
    bg: '#4c1d95',
    fg: '#fde047',
    accent: '#f472b6',
  },
  {
    title: 'ওয়ালটন প্লাজা (WALTON)',
    sub: 'FRIDGE • AC • SMART TV শো-রুম',
    bg: '#0369a1',
    fg: '#ffffff',
    accent: '#38bdf8',
  },
  {
    title: 'মোবাইল ও গ্যাজেট গ্যালারি',
    sub: 'SMARTPHONE • LAPTOP • সার্ভিসিং সেন্টার',
    bg: '#111827',
    fg: '#38bdf8',
    accent: '#facc15',
  },
  {
    title: 'কাচ্চি ভাই ও সুলতানস ডাইন',
    sub: 'বাসমতি কাচ্চি • বোরহানি ও কাবাব',
    bg: '#7f1d1d',
    fg: '#fde047',
    accent: '#f59e0b',
  },
  {
    title: 'স্টার কাবাব ও ফুড কর্নার',
    sub: 'গ্রিল • নান • ২৪ ঘণ্টা চা-নাস্তা',
    bg: '#14532d',
    fg: '#fef08a',
    accent: '#f97316',
  },
  {
    title: 'ডাচ-বাংলা ব্যাংক ও এপেক্স',
    sub: '24/7 ATM বুথ • বাটা ও এপেক্স শোরুম',
    bg: '#1e293b',
    fg: '#4ade80',
    accent: '#22c55e',
  },
  {
    title: 'হেলমেট ও বাইক পার্টস বাজার',
    sub: 'HERO GENUINE PARTS • টায়ার ও ইঞ্জিন অয়েল',
    bg: '#0f172a',
    fg: '#f97316',
    accent: '#dc2626',
  },
  {
    title: 'উদ্ভাস কোচিং ও বই ঘর',
    sub: 'ভর্তি কোচিং • প্রিন্টিং ও স্টেশনারি',
    bg: '#9a3412',
    fg: '#ffffff',
    accent: '#fde047',
  },
  {
    title: 'হোটেল গ্র্যান্ড ঢাকা ইন',
    sub: 'AC ROOMS • কনভেনশন ও রুফটপ ক্যাফে',
    bg: '#3b0764',
    fg: '#fde047',
    accent: '#a855f7',
  },
];

export const DHAKA_ROAD_SIGNS: readonly {
  title: string;
  sub: string;
  accent: string;
}[] = [
  { title: 'একটি দুর্ঘটনা', sub: 'সারা জীবনের কান্না • সাবধানে চালান!', accent: '#b91c1c' },
  { title: 'ধীরে চলুন ভাই!', sub: 'বউ বাসায় অপেক্ষা করছে', accent: '#dc2626' },
  { title: 'হর্ন দিয়েন না!', sub: 'বাজালেও জ্যাম ছুটবে না', accent: '#d97706' },
  { title: 'আস্তে ওভারটেক!', sub: 'আগে নিটল ইন্স্যুরেন্স দেখুন', accent: '#2563eb' },
  { title: 'রেসিং ট্র্যাক না!', sub: 'পাশের টংয়ে গরম চা ঠান্ডা হচ্ছে', accent: '#059669' },
  { title: 'রং সাইডে ভাইরাল!', sub: 'পাবলিক ভিডিও করতেছে ভাই', accent: '#be123c' },
  { title: 'হেলমেট মাথায় দিন!', sub: 'চুল নষ্ট হলেও মাথা বাঁচবে', accent: '#7c3aed' },
  { title: 'একটি দুর্ঘটনা', sub: 'সারা জীবনের কান্না • গতি কমান!', accent: '#dc2626' },
  { title: 'মহাখালী জ্যাম সামনে!', sub: 'বাইক নিয়ে গলি দিয়ে কাটান', accent: '#0284c7' },
  { title: 'গুলিস্তান চত্বর সাবধান!', sub: 'বাস দেখলে হিরোগিরি কম করুন', accent: '#b91c1c' },
  { title: 'উড়ালপঙ্খী মোড অফ!', sub: 'এটা হিরো বাইক, রকেট না', accent: '#c2410c' },
  { title: 'বাম লেনে থাকুন!', sub: 'ডান দিক থেকে স্টাফ বাস আসছে', accent: '#0f766e' },
];

export const DHAKA_DIRECTION_SIGNS: readonly {
  topLine: string;
  midLine: string;
  bottomLine: string;
  bg: string;
}[] = [
  {
    topLine: '⬆ মহাখালী ২ কি.মি.  •  গুলশান-১',
    midLine: '⬅ মিরপুর-১০  |  তেজগাঁও ➡',
    bottomLine: 'MOHAKHALI  •  GULSHAN  •  TEJGAON',
    bg: '#065f46',
  },
  {
    topLine: '⬆ ফার্মগেট  •  কারওয়ান বাজার',
    midLine: '⬅ ধানমন্ডি-২৭  |  হাতিরঝিল ➡',
    bottomLine: 'FARMGATE  •  DHANMONDI  •  HATIRJHEEL',
    bg: '#1e3a8a',
  },
  {
    topLine: '⬆ শাহবাগ  •  ঢাকা বিশ্ববিদ্যালয়',
    midLine: '⬅ নিউমার্কেট  |  পল্টন ➡',
    bottomLine: 'SHAHBAG  •  NEW MARKET  •  PALTAN',
    bg: '#065f46',
  },
  {
    topLine: '⬆ গুলিস্তান জিরো পয়েন্ট  •  মতিঝিল',
    midLine: '⬅ সদরঘাট  |  কমলাপুর ➡',
    bottomLine: 'GULISTAN  •  MOTIJHEEL  •  SADARGHAT',
    bg: '#1e3a8a',
  },
  {
    topLine: '⬆ উত্তরা উত্তর  •  এয়ারপোর্ট রোড',
    midLine: '⬅ আগারগাঁও  |  বনানী ➡',
    bottomLine: 'UTTARA  •  AIRPORT  •  BANANI',
    bg: '#065f46',
  },
];

export const RICKSHAW_BACK_SIGNS: readonly {
  title: string;
  sub: string;
  bg: string;
  fg: string;
}[] = [
  { title: 'বৌয়ের দোয়া পরিবহন', sub: 'আস্তে চাপুন • সংসার আছে!', bg: '#be123c', fg: '#fde047' },
  { title: 'মায়ের দোয়া পরিবহন', sub: 'ভাড়া নিয়ে তর্ক করিবেন না', bg: '#1d4ed8', fg: '#ffffff' },
  { title: 'রাস্তার বাঘ রিকশা', sub: 'ঘন্টি বাজাইলে সাইড দিমু', bg: '#065f46', fg: '#fef08a' },
];

export const CNG_BACK_SIGNS: readonly {
  title: string;
  sub: string;
  bg: string;
  fg: string;
}[] = [
  { title: 'ভাই ভাই পরিবহন', sub: 'মিটারে চলি না • দূরত্ব রাখুন', bg: '#14532d', fg: '#fde047' },
  { title: 'আল্লাহ ভরসা সিএনজি', sub: 'চাকা ঘুরলে টাকা বাড়ে!', bg: '#0f172a', fg: '#4ade80' },
  { title: 'দুই বন্ধুর স্বপ্ন', sub: 'হিরো বাইক দেখলে সালাম!', bg: '#166534', fg: '#ffffff' },
];

export const REAL_TRAFFIC_SIGNS: readonly {
  badge: string;
  title: string;
  sub: string;
  bg: string;
  border: string;
}[] = [
  { badge: 'STOP', title: 'থামুন • লাল বাতি', sub: 'সামনে ক্রসিং • CROSSWALK', bg: '#991b1b', border: '#ffffff' },
  { badge: 'LEFT', title: 'বাম লেনে চলুন', sub: 'KEEP LEFT • রিকশা ও সাইকেল বামে', bg: '#1e3a8a', border: '#fde047' },
  { badge: '40', title: 'সর্বোচ্চ গতি ৪০', sub: 'হিরো বাইকারদের জন্য প্রযোজ্য নয়!', bg: '#ffffff', border: '#dc2626' },
  { badge: 'MRT-6', title: 'সামনে মেট্রো স্টেশন', sub: 'চলন্ত সিঁড়ি ও যাত্রী পারাপার', bg: '#065f46', border: '#4ade80' },
];

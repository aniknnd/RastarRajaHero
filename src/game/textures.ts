import * as THREE from 'three';
import {
  CNG_BACK_SIGNS,
  DHAKA_DIRECTION_SIGNS,
  DHAKA_ROAD_SIGNS,
  NITOL_NILOY_SIGNS,
  REAL_TRAFFIC_SIGNS,
  RICKSHAW_BACK_SIGNS,
  type BikeColor,
  type JerseyId,
} from './types';

export interface RiderJerseyTextures {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  side: THREE.CanvasTexture;
  leftSleeve: THREE.CanvasTexture;
  rightSleeve: THREE.CanvasTexture;
}

export interface ProceduralTextureSet {
  road: THREE.CanvasTexture;
  cityRoad: THREE.CanvasTexture;
  zebra: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  fuelPad: THREE.CanvasTexture;
  fuelCanopySign: THREE.CanvasTexture;
  fuelCanopySideSign: THREE.CanvasTexture;
  fuelPylonSign: THREE.CanvasTexture;
  showroomPad: THREE.CanvasTexture;
  showroomFacadeSign: THREE.CanvasTexture;
  showroomBanner: THREE.CanvasTexture;
  showroomPylonSign: THREE.CanvasTexture;
  metroBanner: THREE.CanvasTexture;
  metroStationBoards: THREE.CanvasTexture[];
  escalatorSign: THREE.CanvasTexture;
  directionSigns: THREE.CanvasTexture[];
  dhakaArchBanner: THREE.CanvasTexture;
  tongSign: THREE.CanvasTexture;
  pillarSign: THREE.CanvasTexture;
  metroTrainSide: THREE.CanvasTexture;
  busNitol: THREE.CanvasTexture;
  busNitolStaff: THREE.CanvasTexture;
  busBrtc: THREE.CanvasTexture;
  busHanif: THREE.CanvasTexture;
  busShohag: THREE.CanvasTexture;
  doubleDeckerLivery: THREE.CanvasTexture;
  coveredVanLivery: THREE.CanvasTexture;
  cementMixerLivery: THREE.CanvasTexture;
  oilTankerLivery: THREE.CanvasTexture;
  fireTruckLivery: THREE.CanvasTexture;
  policeLivery: THREE.CanvasTexture;
  rabLivery: THREE.CanvasTexture;
  armyLivery: THREE.CanvasTexture;
  ambulanceLivery: THREE.CanvasTexture;
  legunaLivery: THREE.CanvasTexture;
  truckArt: THREE.CanvasTexture;
  rickshawBacks: THREE.CanvasTexture[];
  cngBacks: THREE.CanvasTexture[];
  vangariBack: THREE.CanvasTexture;
  heroTank: THREE.CanvasTexture;
  heroTankThriller: THREE.CanvasTexture;
  heroTankXtreme: THREE.CanvasTexture;
  heroTankKarizma: THREE.CanvasTexture;
  heroTankRed: THREE.CanvasTexture;
  heroTankThrillerRed: THREE.CanvasTexture;
  heroTankXtremeRed: THREE.CanvasTexture;
  heroTankKarizmaRed: THREE.CanvasTexture;
  heroTankAsh: THREE.CanvasTexture;
  heroTankThrillerAsh: THREE.CanvasTexture;
  heroTankXtremeAsh: THREE.CanvasTexture;
  heroTankKarizmaAsh: THREE.CanvasTexture;
  heroRiderTshirt: THREE.CanvasTexture;
  riderJerseys: Record<JerseyId, RiderJerseyTextures>;
  buildingFacades: THREE.CanvasTexture[];
  shopSigns: THREE.CanvasTexture[];
  roadSigns: THREE.CanvasTexture[];
  jokeSigns: THREE.Texture[];
  trafficControlSigns: THREE.CanvasTexture[];
  accidentSloganSign: THREE.CanvasTexture;
  tejgaonTurnBillboard: THREE.CanvasTexture;
  mohakhaliBusTerminal: THREE.CanvasTexture;
  kurilSplitGantry: THREE.CanvasTexture;
  expresswayRoad: THREE.CanvasTexture;
  canalWater: THREE.CanvasTexture;
  neelaMarketSign: THREE.CanvasTexture;
  restRoomSign: THREE.CanvasTexture;
  restRoomPad: THREE.CanvasTexture;
  uturnLoopRoad: THREE.CanvasTexture;
  turnPavementArrow: THREE.CanvasTexture;
  bridgeCrossRoad: THREE.CanvasTexture;
  flyoverSlipArrow: THREE.CanvasTexture;
  routeBadgeUttara: THREE.CanvasTexture;
  routeBadge300ft: THREE.CanvasTexture;
  expresswayBillboards: THREE.CanvasTexture[];
  bashundharaSigns: {
    gate: THREE.CanvasTexture;
    school: THREE.CanvasTexture;
    mosque: THREE.CanvasTexture;
    market: THREE.CanvasTexture;
    sports: THREE.CanvasTexture;
    lake: THREE.CanvasTexture;
    sector: THREE.CanvasTexture;
  };
  duckStallSign: THREE.CanvasTexture;
  baluBridgeSign: THREE.CanvasTexture;
  restaurantSigns: THREE.CanvasTexture[];
  flyoverFunnyBanners: THREE.CanvasTexture[];
  uturnSigns: {
    metroEnd: THREE.CanvasTexture;
    downtownSouth: THREE.CanvasTexture;
    tejgaonSouth: THREE.CanvasTexture;
    uttara: THREE.CanvasTexture;
    purbachal: THREE.CanvasTexture;
  };
  corridorGantries: {
    tejgaon: THREE.CanvasTexture;
    mohakhali: THREE.CanvasTexture;
    banani: THREE.CanvasTexture;
    airport: THREE.CanvasTexture;
    josimuddin: THREE.CanvasTexture;
    expressway300ft: THREE.CanvasTexture;
    uttara: THREE.CanvasTexture;
  };
  airportSigns: {
    terminalFacade: THREE.CanvasTexture;
    terminalEntry: THREE.CanvasTexture;
    terminal3: THREE.CanvasTexture;
    railHajjCamp: THREE.CanvasTexture;
    flyoverBanner: THREE.CanvasTexture;
  };
  josimuddinSigns: {
    sectorLeft: THREE.CanvasTexture;
    sectorRight: THREE.CanvasTexture;
    flyoverBanner: THREE.CanvasTexture;
  };
  tejgaonFlagshipSign: THREE.CanvasTexture;
  corridorLandmarks: {
    nabisco: THREE.CanvasTexture;
    brac: THREE.CanvasTexture;
    amtoli: THREE.CanvasTexture;
    kakoli: THREE.CanvasTexture;
    armyStadium: THREE.CanvasTexture;
    radissonBlu: THREE.CanvasTexture;
    leMeridien: THREE.CanvasTexture;
    airportStation: THREE.CanvasTexture;
    balaka: THREE.CanvasTexture;
    rajlakshmi: THREE.CanvasTexture;
    azampur: THREE.CanvasTexture;
    houseBuilding: THREE.CanvasTexture;
  };
  groundGrass: THREE.CanvasTexture;
  groundGrassBump: THREE.CanvasTexture;
  turfGrass: THREE.CanvasTexture;
  turfGrassBump: THREE.CanvasTexture;
  plainAsphalt: THREE.CanvasTexture;
  plainAsphaltRoughness: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  cityRoadRoughness: THREE.CanvasTexture;
  expresswayRoughness: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  concreteWall: THREE.CanvasTexture;
  concreteWallBump: THREE.CanvasTexture;
  canalBump: THREE.CanvasTexture;
  buildingFacadeRoughness: THREE.CanvasTexture[];
  buildingFacadeBump: THREE.CanvasTexture[];
  buildingFacadeEmissive: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
  roadLampPool: THREE.CanvasTexture;
  roadLampHalo: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeLiveryTexture(
  aniso: number,
  bg: string,
  stripe: string,
  title: string,
  sub: string,
  fg: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 128, 512, 34);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 18, 464, 54);
  ctx.fillStyle = '#64748b';
  for (let x = 36; x < 460; x += 68) {
    ctx.fillRect(x, 24, 52, 42);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = 'bold 40px "Noto Sans Bengali", "Chakra Petch", sans-serif';
  ctx.fillText(title, 256, 102);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 21px "Chakra Petch", "Noto Sans Bengali", sans-serif';
  ctx.fillText(sub, 256, 145);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  renderer: THREE.WebGLRenderer,
  maxAnisotropy = 8
): ProceduralTextureSet {
  const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), maxAnisotropy);
  const allTextures: THREE.CanvasTexture[] = [];
  const track = <T extends THREE.CanvasTexture>(t: T): T => {
    allTextures.push(t);
    return t;
  };

  // Deterministic PRNG helper for photoreal procedural micro-detail
  const makeRng = (seedInit: number) => {
    let s = seedInit >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  // Shared helper: draw realistic sun-baked Leonida/Dhaka asphalt grain, cracks, and damp wheel-rut roughness/bump
  const paintAsphaltBase = (
    ctx: CanvasRenderingContext2D,
    roughCtx: CanvasRenderingContext2D | null,
    bumpCtx: CanvasRenderingContext2D | null,
    w: number,
    h: number,
    seed: number,
    rutXs: number[],
    rutWidth: number
  ) => {
    const rng = makeRng(seed);
    ctx.fillStyle = '#2d3035';
    ctx.fillRect(0, 0, w, h);
    if (roughCtx) {
      roughCtx.fillStyle = '#e0e0e0'; // base weathered aggregate roughness (~0.88)
      roughCtx.fillRect(0, 0, w, h);
    }
    if (bumpCtx) {
      bumpCtx.fillStyle = '#808080';
      bumpCtx.fillRect(0, 0, w, h);
    }

    // Subtle longitudinal paving machine seam bands
    for (let x = 0; x < w; x += Math.max(32, Math.floor(w / 8))) {
      ctx.fillStyle = 'rgba(255,255,255,0.015)';
      ctx.fillRect(x, 0, Math.floor(w / 16), h);
    }

    // Micro mineral aggregate speckles (natural grey stone & dark bitumen)
    const count = Math.floor((w * h) / 14);
    for (let i = 0; i < count; i++) {
      const x = Math.floor(rng() * w);
      const y = Math.floor(rng() * h);
      const tone = rng();
      const sz = tone > 0.85 ? 2 : 1;
      if (tone > 0.72) {
        const v = 60 + Math.floor(rng() * 20);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        if (bumpCtx) {
          bumpCtx.fillStyle = '#9a9a9a';
          bumpCtx.fillRect(x, y, sz, sz);
        }
      } else {
        const v = 30 + Math.floor(rng() * 16);
        ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
        if (bumpCtx) {
          bumpCtx.fillStyle = '#686868';
          bumpCtx.fillRect(x, y, sz, sz);
        }
      }
      ctx.fillRect(x, y, sz, sz);
    }

    // Fine tarred asphalt hairline cracks
    ctx.strokeStyle = 'rgba(14, 15, 18, 0.45)';
    ctx.lineWidth = 1.3;
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      let cx = rng() * w;
      let cy = rng() * h;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let step = 0; step < 6; step++) {
        cx += (rng() - 0.5) * 32;
        cy += 18 + rng() * 26;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Subtle tire-worn wheel tracks (realistic sheen, ~0.58 roughness)
    for (const rx of rutXs) {
      const rutGrad = ctx.createLinearGradient(rx - rutWidth, 0, rx + rutWidth, 0);
      rutGrad.addColorStop(0, 'rgba(14, 15, 18, 0)');
      rutGrad.addColorStop(0.5, 'rgba(14, 15, 18, 0.25)');
      rutGrad.addColorStop(1, 'rgba(14, 15, 18, 0)');
      ctx.fillStyle = rutGrad;
      ctx.fillRect(rx - rutWidth, 0, rutWidth * 2, h);

      if (roughCtx) {
        const rGrad = roughCtx.createLinearGradient(rx - rutWidth, 0, rx + rutWidth, 0);
        rGrad.addColorStop(0, 'rgba(145, 145, 145, 0)');
        rGrad.addColorStop(0.5, 'rgba(145, 145, 145, 0.8)');
        rGrad.addColorStop(1, 'rgba(145, 145, 145, 0)');
        roughCtx.fillStyle = rGrad;
        roughCtx.fillRect(rx - rutWidth, 0, rutWidth * 2, h);
      }
    }

    // Subtle worn bitumen patches (no mirror-like wet puddles everywhere)
    if (roughCtx) {
      for (let p = 0; p < 7; p++) {
        const px = rng() * w;
        const py = rng() * h;
        const prx = 16 + rng() * 28;
        const pry = 32 + rng() * 68;
        const pGrad = roughCtx.createRadialGradient(px, py, 2, px, py, Math.max(prx, pry));
        pGrad.addColorStop(0, 'rgba(128, 128, 128, 0.72)');
        pGrad.addColorStop(0.7, 'rgba(170, 170, 170, 0.35)');
        pGrad.addColorStop(1, 'rgba(220, 220, 220, 0)');
        roughCtx.save();
        roughCtx.translate(px, py);
        roughCtx.scale(prx / Math.max(prx, pry), pry / Math.max(prx, pry));
        roughCtx.translate(-px, -py);
        roughCtx.fillStyle = pGrad;
        roughCtx.beginPath();
        roughCtx.arc(px, py, Math.max(prx, pry), 0, Math.PI * 2);
        roughCtx.fill();
        roughCtx.restore();
      }
    }
  };

  // 1. Road asphalt + paired roughness & bump maps
  const [roadCanvas, roadCtx] = makeCanvas(512, 512);
  const [roadRoughCanvas, roadRoughCtx] = makeCanvas(512, 512);
  const [roadBumpCanvas, roadBumpCtx] = makeCanvas(512, 512);
  paintAsphaltBase(roadCtx, roadRoughCtx, roadBumpCtx, 512, 512, 1011, [74, 186, 326, 438], 28);

  // Subtle asphalt shoulder wear + crisp sun-warmed lane markings
  roadCtx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  roadCtx.fillRect(16, 0, 10, 512);
  roadCtx.fillRect(486, 0, 10, 512);
  roadCtx.fillStyle = '#fbbf24';
  roadCtx.fillRect(236, 0, 6, 512);
  roadCtx.fillRect(270, 0, 6, 512);
  roadCtx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  for (let y = 16; y < 512; y += 64) {
    roadCtx.fillRect(126, y, 8, 36);
    roadCtx.fillRect(378, y, 8, 36);
  }
  // Thermoplastic road markings sit slightly smoother & proud on bump
  roadRoughCtx.fillStyle = '#9e9e9e';
  roadRoughCtx.fillRect(16, 0, 10, 512);
  roadRoughCtx.fillRect(486, 0, 10, 512);
  roadRoughCtx.fillRect(236, 0, 6, 512);
  roadRoughCtx.fillRect(270, 0, 6, 512);

  const roadTex = track(finalizeColorTexture(roadCanvas, aniso, 1, 16));
  const roadRoughness = track(finalizeDataTexture(roadRoughCanvas, aniso, 1, 16));
  const roadBump = track(finalizeDataTexture(roadBumpCanvas, aniso, 1, 16));

  // 1b. Side Avenue / Cross Street 2-lane Dhaka Asphalt
  const [cityRoadCanvas, cityRoadCtx] = makeCanvas(256, 256);
  const [cityRoughCanvas, cityRoughCtx] = makeCanvas(256, 256);
  paintAsphaltBase(cityRoadCtx, cityRoughCtx, null, 256, 256, 2022, [64, 192], 24);
  cityRoadCtx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  cityRoadCtx.fillRect(6, 0, 6, 256);
  cityRoadCtx.fillRect(244, 0, 6, 256);
  cityRoadCtx.fillStyle = '#fbbf24';
  for (let y = 12; y < 256; y += 64) {
    cityRoadCtx.fillRect(124, y, 8, 36);
  }
  const cityRoadTex = track(finalizeColorTexture(cityRoadCanvas, aniso, 1, 10));
  const cityRoadRoughness = track(finalizeDataTexture(cityRoughCanvas, aniso, 1, 10));

  // 1c. Plain unmarked GTA asphalt for flyover ramps, slips & cross-streets
  const [plainAsphaltCanvas, plainAsphaltCtx] = makeCanvas(256, 256);
  const [plainRoughCanvas, plainRoughCtx] = makeCanvas(256, 256);
  paintAsphaltBase(plainAsphaltCtx, plainRoughCtx, null, 256, 256, 3033, [64, 192], 32);
  const plainAsphalt = track(finalizeColorTexture(plainAsphaltCanvas, aniso, 2, 12));
  const plainAsphaltRoughness = track(finalizeDataTexture(plainRoughCanvas, aniso, 2, 12));

  // 2. Zebra crossing
  const zebraTex = (() => {
    const [c, ctx] = makeCanvas(512, 128);
    paintAsphaltBase(c.getContext('2d')!, null, null, 512, 128, 4044, [110, 256, 400], 30);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    for (let x = 20; x < 490; x += 44) {
      ctx.fillRect(x, 12, 25, 104);
      ctx.fillStyle = 'rgba(30, 34, 42, 0.14)';
      ctx.fillRect(x + 4, 24, 17, 18);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    }
    return track(finalizeColorTexture(c, aniso));
  })();

  // 3. Weathered Urban Concrete & Stone Sidewalk Pavers + Bump
  const [sidewalkCanvas, sidewalkCtx] = makeCanvas(256, 256);
  const [sidewalkBumpCanvas, sidewalkBumpCtx] = makeCanvas(256, 256);
  {
    const rng = makeRng(5055);
    sidewalkCtx.fillStyle = '#6f6b64'; // mortar joint base
    sidewalkCtx.fillRect(0, 0, 256, 256);
    sidewalkBumpCtx.fillStyle = '#4a4a4a';
    sidewalkBumpCtx.fillRect(0, 0, 256, 256);

    const paverPalette = ['#a6a096', '#9d978e', '#afa99f', '#969087', '#a39d93'];
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        const pCol = paverPalette[Math.floor(rng() * paverPalette.length)];
        sidewalkCtx.fillStyle = pCol;
        sidewalkCtx.fillRect(x + 2, y + 2, 28, 28);
        for (let k = 0; k < 14; k++) {
          const sx = x + 3 + Math.floor(rng() * 26);
          const sy = y + 3 + Math.floor(rng() * 26);
          sidewalkCtx.fillStyle = rng() > 0.5 ? 'rgba(255,252,246,0.12)' : 'rgba(42,38,34,0.14)';
          sidewalkCtx.fillRect(sx, sy, 2, 2);
        }
        sidewalkBumpCtx.fillStyle = '#b8b8b8';
        sidewalkBumpCtx.fillRect(x + 2, y + 2, 28, 28);
      }
    }
    // Weathered amber/charcoal urban curb along left edge
    for (let y = 0; y < 256; y += 64) {
      sidewalkCtx.fillStyle = (y / 64) % 2 === 0 ? '#b88b2e' : '#2d3138';
      sidewalkCtx.fillRect(0, y, 20, 64);
      sidewalkCtx.fillStyle = 'rgba(0,0,0,0.22)';
      sidewalkCtx.fillRect(16, y, 4, 64);
      sidewalkBumpCtx.fillStyle = '#e0e0e0';
      sidewalkBumpCtx.fillRect(0, y, 20, 62);
    }
  }
  const sidewalkTex = track(finalizeColorTexture(sidewalkCanvas, aniso, 1, 16));
  const sidewalkBump = track(finalizeDataTexture(sidewalkBumpCanvas, aniso, 1, 16));

  // 3b. Natural Tropical Ground Turf + Earth Verge Texture + Bump
  const [grassCanvas, grassCtx] = makeCanvas(512, 512);
  const [grassBumpCanvas, grassBumpCtx] = makeCanvas(512, 512);
  {
    const rng = makeRng(6066);
    grassCtx.fillStyle = '#3d5326';
    grassCtx.fillRect(0, 0, 512, 512);
    grassBumpCtx.fillStyle = '#787878';
    grassBumpCtx.fillRect(0, 0, 512, 512);

    // Organic soil & natural turf variation
    for (let i = 0; i < 60; i++) {
      const px = rng() * 512;
      const py = rng() * 512;
      const r = 24 + rng() * 54;
      const g = grassCtx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, rng() > 0.35 ? 'rgba(72, 98, 42, 0.34)' : 'rgba(92, 82, 52, 0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      grassCtx.fillStyle = g;
      grassCtx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    // Fine grass blades
    for (let i = 0; i < 6500; i++) {
      const gx = rng() * 512;
      const gy = rng() * 512;
      grassCtx.fillStyle = rng() > 0.45 ? 'rgba(96, 124, 54, 0.3)' : 'rgba(34, 48, 20, 0.35)';
      grassCtx.fillRect(gx, gy, 2, 3 + rng() * 3);
      grassBumpCtx.fillStyle = rng() > 0.5 ? '#9c9c9c' : '#5e5e5e';
      grassBumpCtx.fillRect(gx, gy, 2, 3);
    }
  }
  const groundGrass = track(finalizeColorTexture(grassCanvas, aniso, 56, 56));
  const groundGrassBump = track(finalizeDataTexture(grassBumpCanvas, aniso, 56, 56));
  const turfGrass = track(finalizeColorTexture(grassCanvas, aniso, 5, 5));
  const turfGrassBump = track(finalizeDataTexture(grassBumpCanvas, aniso, 5, 5));

  // 3c. Architectural Poured Concrete Texture + Bump (flyovers, piers, viaducts)
  const [concCanvas, concCtx] = makeCanvas(256, 256);
  const [concBumpCanvas, concBumpCtx] = makeCanvas(256, 256);
  {
    const rng = makeRng(7077);
    concCtx.fillStyle = '#cfc9bf';
    concCtx.fillRect(0, 0, 256, 256);
    concBumpCtx.fillStyle = '#808080';
    concBumpCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      concCtx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.12)' : 'rgba(72,66,58,0.11)';
      concCtx.fillRect(x, y, 2, 2);
      concBumpCtx.fillStyle = rng() > 0.5 ? '#949494' : '#6b6b6b';
      concBumpCtx.fillRect(x, y, 2, 2);
    }
    // Formwork panel seams & tie holes
    concCtx.strokeStyle = 'rgba(84, 78, 70, 0.25)';
    concCtx.lineWidth = 2;
    concBumpCtx.strokeStyle = '#4f4f4f';
    concBumpCtx.lineWidth = 2;
    for (let y = 0; y < 256; y += 64) {
      concCtx.beginPath();
      concCtx.moveTo(0, y);
      concCtx.lineTo(256, y);
      concCtx.stroke();
      concBumpCtx.beginPath();
      concBumpCtx.moveTo(0, y);
      concBumpCtx.lineTo(256, y);
      concBumpCtx.stroke();
    }
    for (let x = 0; x < 256; x += 128) {
      concCtx.beginPath();
      concCtx.moveTo(x, 0);
      concCtx.lineTo(x, 256);
      concCtx.stroke();
    }
  }
  const concreteWall = track(finalizeColorTexture(concCanvas, aniso, 2, 2));
  const concreteWallBump = track(finalizeDataTexture(concBumpCanvas, aniso, 2, 2));

  // 4. Fuel stopping pad
  const fuelPadTex = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 484, 484);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(42, 42, 428, 428);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(62, 62, 388, 388);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 64px "Noto Sans Bengali", sans-serif';
    ctx.fillText('তেল পাম্প', 256, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ধীরে থামুন', 256, 265);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 40px "Chakra Petch", sans-serif';
    ctx.fillText('STOP TO REFUEL', 256, 355);
    return track(finalizeColorTexture(c, aniso));
  })();

  // Helper: draw crisp geometric fuel droplet + nozzle crest badge
  const drawFuelDropBadge = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    ringColor: string,
    fillTop: string,
    fillBottom: string
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.lineWidth = Math.max(3, radius * 0.1);
    ctx.strokeStyle = ringColor;
    ctx.stroke();

    const r = radius * 0.52;
    const dropGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    dropGrad.addColorStop(0, fillTop);
    dropGrad.addColorStop(1, fillBottom);
    ctx.fillStyle = dropGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.95, cy + r * 0.12, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.95, cy + r * 0.12, cx, cy - r);
    ctx.closePath();
    ctx.fill();

    // Inner specular gleam on droplet
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.18, cy + r * 0.18, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 5. Fuel Canopy End Banner (1024x256 -> exact 4:1 match for 7.0x1.75 front/rear canopy banners)
  const fuelCanopySign = (() => {
    const [c, ctx] = makeCanvas(1024, 256);
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 256);
    bgGrad.addColorStop(0, '#7f1d1d');
    bgGrad.addColorStop(0.5, '#dc2626');
    bgGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 256);

    // Subtle speed-chevron accents on left & right wings
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    for (let i = 0; i < 3; i++) {
      const lx = 155 + i * 26;
      ctx.beginPath();
      ctx.moveTo(lx, 18);
      ctx.lineTo(lx + 16, 18);
      ctx.lineTo(lx - 14, 184);
      ctx.lineTo(lx - 30, 184);
      ctx.closePath();
      ctx.fill();

      const rx = 869 - i * 26;
      ctx.beginPath();
      ctx.moveTo(rx, 18);
      ctx.lineTo(rx - 16, 18);
      ctx.lineTo(rx + 14, 184);
      ctx.lineTo(rx + 30, 184);
      ctx.closePath();
      ctx.fill();
    }

    // Outer gold & inner obsidian trim border
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 1008, 240);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 988, 220);

    // Lower dark-gold info ribbon
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 182, 984, 54);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(20, 178, 984, 6);

    // Left & right medallions
    drawFuelDropBadge(ctx, 88, 98, 52, '#fde047', '#fef08a', '#f97316');

    ctx.fillStyle = '#090d16';
    ctx.fillRect(868, 42, 118, 112);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.strokeRect(868, 42, 118, 112);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 40px "Chakra Petch", sans-serif';
    ctx.fillText('24H', 927, 84);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
    ctx.fillText('খোলা', 927, 126);

    // Center headline
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো তেল স্টেশন', 512, 74);
    ctx.restore();

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText('পেট্রোল  •  অকটেন  •  সিএনজি পাম্প', 512, 138);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('NITOL-NILOY FUEL STOP   •   OCTANE 95   •   PETROL 92   •   FREE AIR', 512, 210);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5a-2. Fuel Canopy Long Roadside Fascia Banner (1536x192 -> exact 8:1 match for 14.4x1.8 side banner)
  const fuelCanopySideSign = (() => {
    const [c, ctx] = makeCanvas(1536, 192);
    const bgGrad = ctx.createLinearGradient(0, 0, 1536, 0);
    bgGrad.addColorStop(0, '#7f1d1d');
    bgGrad.addColorStop(0.22, '#dc2626');
    bgGrad.addColorStop(0.5, '#ef4444');
    bgGrad.addColorStop(0.78, '#dc2626');
    bgGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1536, 192);

    // Diagonal racing stripes at wings
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    for (let i = 0; i < 4; i++) {
      const lx = 175 + i * 28;
      ctx.beginPath();
      ctx.moveTo(lx, 12);
      ctx.lineTo(lx + 16, 12);
      ctx.lineTo(lx - 18, 132);
      ctx.lineTo(lx - 34, 132);
      ctx.closePath();
      ctx.fill();

      const rx = 1361 - i * 28;
      ctx.beginPath();
      ctx.moveTo(rx, 12);
      ctx.lineTo(rx - 16, 12);
      ctx.lineTo(rx + 18, 132);
      ctx.lineTo(rx + 34, 132);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 1524, 180);

    // Lower ticker band
    ctx.fillStyle = '#090d16';
    ctx.fillRect(10, 136, 1516, 46);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(10, 132, 1516, 5);

    drawFuelDropBadge(ctx, 86, 70, 46, '#fde047', '#fef08a', '#f97316');
    drawFuelDropBadge(ctx, 1450, 70, 46, '#fde047', '#fef08a', '#f97316');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো তেল স্টেশন  •  পেট্রোল ও অকটেন পাম্প', 768, 52);
    ctx.restore();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ধীরে থামুন ও দ্রুত রিফুয়েল করুন  •  ২৪ ঘণ্টা সার্ভিস', 768, 108);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('NITOL-NILOY FUEL STOP   •   OCTANE 95   •   PETROL 92   •   24 HRS OPEN', 768, 160);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5a-3. Roadside Fuel Station Totem / Pylon Banner (384x768 -> 1:2 portrait ratio)
  const fuelPylonSign = (() => {
    const [c, ctx] = makeCanvas(384, 768);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 384, 768);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 364, 748);

    // Top crimson crest header
    const hdrGrad = ctx.createLinearGradient(24, 24, 360, 210);
    hdrGrad.addColorStop(0, '#991b1b');
    hdrGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(24, 24, 336, 186);

    drawFuelDropBadge(ctx, 192, 84, 42, '#fde047', '#fef08a', '#f97316');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো তেল পাম্প', 192, 156);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px "Chakra Petch", sans-serif';
    ctx.fillText('24H FUEL STATION', 192, 192);

    // Digital LED Price & Grade Rows
    const grades = [
      { label: 'অকটেন ৯৫ • OCTANE', price: '125৳', color: '#4ade80' },
      { label: 'পেট্রোল ৯২ • PETROL', price: '120৳', color: '#facc15' },
      { label: 'সিএনজি • CNG / AIR', price: '43৳', color: '#38bdf8' },
    ];
    grades.forEach((g, idx) => {
      const y = 242 + idx * 124;
      ctx.fillStyle = '#111827';
      ctx.fillRect(32, y, 320, 104);
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(32, y, 320, 104);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 22px "Noto Sans Bengali", "Chakra Petch", sans-serif';
      ctx.fillText(g.label, 192, y + 30);

      ctx.fillStyle = g.color;
      ctx.font = 'bold 44px "Chakra Petch", sans-serif';
      ctx.fillText(g.price, 192, y + 74);
    });

    // Bottom bright green STOP TO REFUEL beacon panel
    ctx.fillStyle = '#14532d';
    ctx.fillRect(32, 624, 320, 114);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 5;
    ctx.strokeRect(32, 624, 320, 114);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText('▼ থামুন ও তেল নিন', 192, 666);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 22px "Chakra Petch", sans-serif';
    ctx.fillText('STOP TO REFUEL', 192, 710);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5b. Niloy Hero Showroom Pad (512x1536 -> matches 5.8x18 bay cleanly, zero stretch)
  const showroomPad = (() => {
    const [c, ctx] = makeCanvas(512, 1536);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 1536);

    // Outer crimson & gold checkered safety border
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, 484, 1508);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, 440, 1464);

    // Inner dark metallic tarmac bay
    ctx.fillStyle = '#090d16';
    ctx.fillRect(54, 54, 404, 1428);

    // Top & Bottom entry chevrons
    ctx.fillStyle = '#22c55e';
    for (const cy of [170, 260, 1276, 1366]) {
      ctx.beginPath();
      ctx.moveTo(140, cy + 32);
      ctx.lineTo(256, cy - 22);
      ctx.lineTo(372, cy + 32);
      ctx.lineTo(372, cy + 56);
      ctx.lineTo(256, cy + 4);
      ctx.lineTo(140, cy + 56);
      ctx.closePath();
      ctx.fill();
    }

    // Center Hero Crest Badge
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(88, 430, 336, 150);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.strokeRect(88, 430, 336, 150);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 58px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিলয় হিরো', 256, 505);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বাইক শোরুম', 256, 675);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px "Chakra Petch", sans-serif';
    ctx.fillText('NILOY HERO', 256, 770);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 36px "Noto Sans Bengali", sans-serif';
    ctx.fillText('আপগ্রেড জোন', 256, 895);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('SLOW <= 25 KM/H', 256, 980);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5c. Niloy Hero Showroom Facade Sign (1536x256 -> exact 6:1 match for 16.8x2.8 lightbox)
  const showroomFacadeSign = (() => {
    const [c, ctx] = makeCanvas(1536, 256);
    const bgGrad = ctx.createLinearGradient(0, 0, 1536, 256);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(0.55, '#111827');
    bgGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1536, 256);

    // Sleek racing accent stripes on right edge
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(1370, 0);
    ctx.lineTo(1536, 0);
    ctx.lineTo(1536, 256);
    ctx.lineTo(1310, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 1536, 12);
    ctx.fillRect(0, 244, 1536, 12);

    // Hero Emblem Block on left
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(36, 36, 184, 184);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(36, 36, 184, 184);

    // Hero stylized "H" wing emblem
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(72, 62, 26, 90);
    ctx.fillRect(158, 62, 26, 90);
    ctx.fillRect(98, 96, 60, 22);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 30px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HERO', 128, 186);

    // Main Crisp Title
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 72px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিলয় হিরো শোরুম • নিলয় মোটরস লি.', 790, 96);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 32px "Chakra Petch", sans-serif';
    ctx.fillText('NILOY HERO FLAGSHIP SHOWROOM  •  UPGRADE & SUPERBIKE HUB', 790, 182);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5d. Niloy Hero Showroom Offer Banner (1024x256 -> exact 4:1 match for 10.8x2.7 end gantry)
  const showroomBanner = (() => {
    const [c, ctx] = makeCanvas(1024, 256);
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#7f1d1d');
    grad.addColorStop(0.5, '#b91c1c');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 1004, 236);

    // Left Hero badge
    ctx.fillStyle = '#090d16';
    ctx.fillRect(30, 34, 150, 188);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 34, 150, 188);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 46px "Chakra Petch", sans-serif';
    ctx.fillText('HERO', 105, 106);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্বাগতম', 105, 166);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিলয় হিরো শোরুম ও আপগ্রেড', 595, 86);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Noto Sans Bengali", sans-serif';
    ctx.fillText('১ লাখে Thriller 160R  •  ২ লাখে Xtreme 160R  •  ৩ লাখে Karizma 210', 595, 162, 790);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 22px "Chakra Petch", sans-serif';
    ctx.fillText('BIGGER SMASH  •  MORE FUEL  •  LONGER COMBO & NITRO', 595, 212);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 5e. Roadside Niloy Hero Showroom Pylon Sign (384x768 -> 1:2 ratio)
  const showroomPylonSign = (() => {
    const [c, ctx] = makeCanvas(384, 768);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 384, 768);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 364, 748);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(28, 30, 328, 170);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Chakra Petch", sans-serif';
    ctx.fillText('HERO', 192, 95);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 30px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিলয় মোটরস লি.', 192, 162);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিলয় হিরো', 192, 290);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Noto Sans Bengali", sans-serif';
    ctx.fillText('শোরুম', 192, 360);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 430, 312, 190);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 430, 312, 190);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বাইক আপগ্রেড', 192, 490);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('TIER 2: 100K / 200K', 192, 545);
    ctx.fillStyle = '#facc15';
    ctx.fillText('TIER 3: 300K', 192, 588);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্বাগতম বস!', 192, 692);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 6. Dhaka Metro Rail Viaduct Banner
  const metroBanner = (() => {
    const [c, ctx] = makeCanvas(1024, 192);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 148, 1024, 44);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 1024, 12);
    for (const cx of [86, 938]) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, 76, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MRT-6', cx, 76);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ঢাকা মেট্রো রেল • DHAKA METRO RAIL', 512, 74);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
    ctx.fillText('উত্তরা উত্তর ⇄ মতিঝিল • দ্রুত, নিরাপদ ও আধুনিক ঢাকা', 512, 170);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 7. Official DMTCL MRT Line-6 Real Station Boards
  const stationDefs = [
    { bn: 'ফার্মগেট স্টেশন', en: 'FARMGATE • ঢাকা মেট্রো রেল (MRT-6)' },
    { bn: 'শাহবাগ স্টেশন', en: 'SHAHBAG • ঢাকা মেট্রো রেল (MRT-6)' },
    { bn: 'মতিঝিল স্টেশন', en: 'MOTIJHEEL • ঢাকা মেট্রো রেল (MRT-6)' },
    { bn: 'আগারগাঁও স্টেশন', en: 'AGARGAON • সামনেই তেজগাঁও টার্ন ➡' },
  ];
  const metroStationBoards = stationDefs.map((st) => {
    const [c, ctx] = makeCanvas(1024, 224);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 224);
    ctx.fillStyle = '#059669';
    ctx.fillRect(0, 0, 1024, 34);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 186, 1024, 38);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 208);

    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.arc(100, 112, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(100, 112, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('MRT-6', 100, 112);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 66px "Noto Sans Bengali", sans-serif';
    ctx.fillText(st.bn, 560, 94);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Chakra Petch", "Noto Sans Bengali", sans-serif';
    ctx.fillText(st.en, 560, 158);
    return track(finalizeColorTexture(c, aniso));
  });

  // 8. Escalator Entry Portal Sign ("চলন্ত সিঁড়ি • ESCALATOR")
  const escalatorSign = (() => {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 148);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 40px "Noto Sans Bengali", sans-serif';
    ctx.fillText('▲ চলন্ত সিঁড়ি • প্রবেশ', 256, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('METRO ESCALATOR  |  PLATFORM', 256, 114);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 9. Dhaka Highway Directional Gantry Signs (Mohakhali, Gulistan, Farmgate, Shahbag, Uttara)
  const directionSigns = DHAKA_DIRECTION_SIGNS.map((d) => {
    const [c, ctx] = makeCanvas(768, 224);
    ctx.fillStyle = d.bg;
    ctx.fillRect(0, 0, 768, 224);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 748, 204);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 82, 748, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 38px "Noto Sans Bengali", sans-serif';
    ctx.fillText(d.topLine, 384, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px "Noto Sans Bengali", sans-serif';
    ctx.fillText(d.midLine, 384, 126);
    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 22px "Chakra Petch", sans-serif';
    ctx.fillText(d.bottomLine, 384, 182);
    return track(finalizeColorTexture(c, aniso));
  });

  // 10. Colorful Dhaka Welcome Toran / Rickshaw-Art Arch Banner
  const dhakaArchBanner = (() => {
    const [c, ctx] = makeCanvas(1024, 192);
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#be123c');
    grad.addColorStop(0.5, '#065f46');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 1008, 176);

    const flowerColors = ['#facc15', '#38bdf8', '#f472b6', '#4ade80'];
    for (let i = 0; i < 4; i++) {
      const fx = i < 2 ? 78 + i * 74 : 872 + (i - 2) * 74;
      ctx.fillStyle = flowerColors[i];
      ctx.beginPath();
      ctx.arc(fx, 96, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(fx, 96, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 52px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্বাগতম ঢাকা • হিরো রাস্তার রাজা', 512, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিটল-নিলয় সিটি • সব নিয়ম ভেঙ্গে ঝড়ের বেগে এগিয়ে চলুন!', 512, 138);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 11. Colorful Tong (Tea Stall) Sign
  const tongSign = (() => {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 118, 512, 42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Noto Sans Bengali", sans-serif';
    ctx.fillText('মামা চা ও সিঙ্গারা টং', 256, 62);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 24px "Noto Sans Bengali", sans-serif';
    ctx.fillText('গরম দুধ চা • বনরুটি • ঝালমুড়ি', 256, 139);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 12. Eye-level Metro Pillar Sign (Nitol-Niloy / Bangla)
  const pillarSign = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(16, 16, 224, 62);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিটল-নিলয়', 128, 48);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 28px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো রাস্তার রাজা', 128, 126);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নিয়ম ভেঙে এগিয়ে চলো!', 128, 188);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 13. Metro Train Side
  const metroTrainSide = (() => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#059669';
    ctx.fillRect(0, 90, 512, 24);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 114, 512, 14);
    ctx.fillStyle = '#0f172a';
    for (let x = 22; x < 480; x += 62) {
      ctx.fillRect(x, 26, 44, 48);
    }
    return track(finalizeColorTexture(c, aniso));
  })();

  // 14. Liveried Buses & Nitol-Niloy Group Staff Bus
  const busNitol = track(
    makeLiveryTexture(aniso, '#1e3a8a', '#facc15', 'নিটল-নিলয় এক্সপ্রেস', 'NITOL-NILOY • HERO SPECIAL', '#ffffff')
  );
  const busNitolStaff = track(
    makeLiveryTexture(
      aniso,
      '#0f172a',
      '#dc2626',
      'নিটল-নিলয় স্টাফ বাস',
      'NITOL-NILOY GROUP • STAFF SERVICE',
      '#fde047'
    )
  );
  const busBrtc = track(
    makeLiveryTexture(aniso, '#dc2626', '#f8fafc', 'বিআরটিসি • BRTC', 'ঢাকা মহানগর সার্ভিস', '#fef08a')
  );
  const busHanif = track(
    makeLiveryTexture(aniso, '#0284c7', '#f97316', 'হানিফ এন্টারপ্রাইজ', 'HANIF • ঢাকা ⇄ চট্টগ্রাম', '#ffffff')
  );
  const busShohag = track(
    makeLiveryTexture(aniso, '#047857', '#fde047', 'সোহাগ পরিবহন', 'SHOHAG ELITE • ঢাকা', '#ffffff')
  );
  const doubleDeckerLivery = track(
    makeLiveryTexture(aniso, '#b91c1c', '#facc15', 'বিআরটিসি ডাবল ডেকার', 'BRTC DOUBLE-DECKER • ঢাকা', '#fef08a')
  );
  const coveredVanLivery = track(
    makeLiveryTexture(aniso, '#1e293b', '#38bdf8', 'নিলয় কার্গো কাভার্ড ভ্যান', 'NITOL-NILOY LOGISTICS • EXPRESS', '#f8fafc')
  );
  const cementMixerLivery = track(
    makeLiveryTexture(aniso, '#065f46', '#fde047', 'নিটল রেডিমিক্স সিমেন্ট', 'NITOL CEMENT MIXER • ঢাকা', '#ffffff')
  );
  const oilTankerLivery = track(
    makeLiveryTexture(aniso, '#c2410c', '#facc15', 'দাহ্য তেলের ট্যাংকার', 'DANGER • PETROL & OCTANE TANKER', '#ffffff')
  );
  const fireTruckLivery = track(
    makeLiveryTexture(aniso, '#dc2626', '#f8fafc', 'ফায়ার সার্ভিস • ৯৯৯', 'BANGLADESH FIRE SERVICE & CD', '#fef08a')
  );
  const policeLivery = track(
    makeLiveryTexture(aniso, '#1d4ed8', '#f8fafc', 'ডিএমপি পুলিশ • DMP', 'DHAKA METROPOLITAN POLICE', '#fef08a')
  );
  const rabLivery = track(
    makeLiveryTexture(aniso, '#111827', '#dc2626', 'র‍্যাব • RAB FORCE', 'RAPID ACTION BATTALION', '#ffffff')
  );
  const armyLivery = track(
    makeLiveryTexture(aniso, '#3f6212', '#1a2e05', 'বাংলাদেশ সেনাবাহিনী', 'BANGLADESH ARMY', '#fef9c3')
  );
  const ambulanceLivery = track(
    makeLiveryTexture(aniso, '#f8fafc', '#dc2626', 'জরুরি অ্যাম্বুলেন্স +', 'EMERGENCY AMBULANCE 999', '#dc2626')
  );
  const legunaLivery = track(
    makeLiveryTexture(aniso, '#0369a1', '#facc15', 'মহাখালী ⇄ গুলিস্তান', 'ঢাকা লেগুনা সার্ভিস', '#ffffff')
  );

  // 15. Bangladeshi Truck Art
  const truckArt = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, 10, 492, 236);
    ctx.fillStyle = '#be123c';
    ctx.fillRect(24, 24, 464, 208);
    const colors = ['#facc15', '#22c55e', '#38bdf8', '#ffffff'];
    for (let x = 64; x < 460; x += 96) {
      ctx.fillStyle = colors[(x / 96) % colors.length];
      ctx.beginPath();
      ctx.arc(x, 70, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x, 70, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো দেখলে সাইড দিন', 256, 165);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 15b. Rickshaw Back Art Plates ("বৌয়ের দোয়া পরিবহন" etc.)
  const rickshawBacks = RICKSHAW_BACK_SIGNS.map((r) => {
    const [c, ctx] = makeCanvas(384, 224);
    ctx.fillStyle = r.bg;
    ctx.fillRect(0, 0, 384, 224);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 368, 208);

    // Classic rickshaw flower garlands in corners
    const fCols = ['#22c55e', '#38bdf8', '#f472b6', '#facc15'];
    for (let i = 0; i < 4; i++) {
      const fx = i < 2 ? 36 : 348;
      const fy = i % 2 === 0 ? 36 : 188;
      ctx.fillStyle = fCols[i];
      ctx.beginPath();
      ctx.arc(fx, fy, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = r.fg;
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(r.title, 192, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px "Noto Sans Bengali", sans-serif';
    ctx.fillText(r.sub, 192, 152);
    return track(finalizeColorTexture(c, aniso));
  });

  // 15c. CNG Back Plates ("ভাই ভাই পরিবহন" etc.)
  const cngBacks = CNG_BACK_SIGNS.map((cg) => {
    const [c, ctx] = makeCanvas(384, 192);
    ctx.fillStyle = cg.bg;
    ctx.fillRect(0, 0, 384, 192);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 372, 180);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, 14, 356, 34);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ঢাকা মেট্রো-থ • সিএনজি অটো', 192, 31);
    ctx.fillStyle = cg.fg;
    ctx.font = 'bold 36px "Noto Sans Bengali", sans-serif';
    ctx.fillText(cg.title, 192, 96);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
    ctx.fillText(cg.sub, 192, 148);
    return track(finalizeColorTexture(c, aniso));
  });

  // 15d. Van-Gari Back Sign
  const vangariBack = (() => {
    const [c, ctx] = makeCanvas(320, 160);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, 320, 160);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 308, 148);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 32px "Noto Sans Bengali", sans-serif';
    ctx.fillText('গরীবের রকেট', 160, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ধাক্কা দিলেই ডিম ভাজি!', 160, 114);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 16. Hero Tank Liveries — black, red and ash. Each livery is generated in
  // all three paint variants for the Settings toggle.
  type TankPalette = {
    base: string;
    panel: string;
    panel2: string;
    stripe: string;
    ink: string;
    sub: string;
  };
  const TANK_PALETTES: Record<BikeColor, TankPalette> = {
    black: {
      base: '#000000',
      panel: '#3f3f46',
      panel2: '#09090b',
      stripe: '#ffffff',
      ink: '#ffffff',
      sub: '#d4d4d8',
    },
    red: {
      base: '#7f161c',
      panel: '#dc1e26',
      panel2: '#450a0a',
      stripe: '#f8fafc',
      ink: '#ffffff',
      sub: '#fecaca',
    },
    ash: {
      base: '#52525b',
      panel: '#a1a1aa',
      panel2: '#27272a',
      stripe: '#e4e4e7',
      ink: '#18181b',
      sub: '#3f3f46',
    },
  };

  const makeTankLivery = (
    draw: (ctx: CanvasRenderingContext2D, p: TankPalette) => void,
    variant: BikeColor
  ): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(256, 256);
    draw(ctx, TANK_PALETTES[variant]);
    return track(finalizeColorTexture(c, aniso));
  };

  const drawSplendorTank = (ctx: CanvasRenderingContext2D, p: TankPalette) => {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = p.panel;
    ctx.fillRect(0, 92, 256, 72);
    ctx.fillStyle = p.stripe;
    ctx.fillRect(0, 84, 256, 10);
    ctx.fillRect(0, 162, 256, 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('SPLENDOR 100', 128, 118);
    ctx.fillStyle = p.sub;
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillText('NILOY HERO · TIER 1', 128, 148);
  };

  const drawXtreme125Tank = (ctx: CanvasRenderingContext2D, p: TankPalette) => {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = p.panel;
    ctx.fillRect(0, 92, 256, 72);
    ctx.fillStyle = p.stripe;
    ctx.fillRect(0, 74, 256, 10);
    ctx.fillRect(0, 162, 256, 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = 'bold 27px "Chakra Petch", sans-serif';
    ctx.fillText('XTREME 125R', 128, 118);
    ctx.fillStyle = p.sub;
    ctx.font = 'bold 14px "Chakra Petch", sans-serif';
    ctx.fillText('125CC · TIER 2', 128, 148);
  };

  const drawXtreme160Tank = (ctx: CanvasRenderingContext2D, p: TankPalette) => {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = p.panel;
    ctx.fillRect(0, 74, 256, 108);
    ctx.fillStyle = p.panel2;
    ctx.fillRect(0, 92, 256, 72);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = 'bold 27px "Chakra Petch", sans-serif';
    ctx.fillText('XTREME 160R 4V', 128, 118);
    ctx.fillStyle = p.sub;
    ctx.font = 'bold 14px "Chakra Petch", sans-serif';
    ctx.fillText('160CC 4V · TIER 2', 128, 148);
  };

  const drawXtreme250Tank = (ctx: CanvasRenderingContext2D, p: TankPalette) => {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = p.panel;
    ctx.fillRect(0, 72, 256, 112);
    ctx.fillStyle = p.panel2;
    ctx.fillRect(0, 88, 256, 80);
    ctx.fillStyle = p.stripe;
    ctx.fillRect(0, 84, 256, 8);
    ctx.fillRect(0, 164, 256, 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('XTREME 250R', 128, 118);
    ctx.fillStyle = p.sub;
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillText('250CC · TIER 3', 128, 148);
  };

  const heroTank = makeTankLivery(drawSplendorTank, 'black');
  const heroTankThriller = makeTankLivery(drawXtreme125Tank, 'black');
  const heroTankXtreme = makeTankLivery(drawXtreme160Tank, 'black');
  const heroTankKarizma = makeTankLivery(drawXtreme250Tank, 'black');
  const heroTankRed = makeTankLivery(drawSplendorTank, 'red');
  const heroTankThrillerRed = makeTankLivery(drawXtreme125Tank, 'red');
  const heroTankXtremeRed = makeTankLivery(drawXtreme160Tank, 'red');
  const heroTankKarizmaRed = makeTankLivery(drawXtreme250Tank, 'red');
  const heroTankAsh = makeTankLivery(drawSplendorTank, 'ash');
  const heroTankThrillerAsh = makeTankLivery(drawXtreme125Tank, 'ash');
  const heroTankXtremeAsh = makeTankLivery(drawXtreme160Tank, 'ash');
  const heroTankKarizmaAsh = makeTankLivery(drawXtreme250Tank, 'ash');

  // 17. Realistic Architectural Dhaka / Leonida Building Facades + Paired PBR Roughness / Bump / Emissive
  const facadePalettes = [
    // 0: Warm Sun-Bleached Limestone & Coral Stucco
    { wallTop: '#cfc2b4', wallBot: '#b6a494', trim: '#e6dfd5', mullion: '#3a2f2d', balcony: '#dcd4c8', glassTower: false },
    // 1: Modern Architectural Slate-Blue Glass Curtain Tower
    { wallTop: '#334152', wallBot: '#242f3d', trim: '#7b8794', mullion: '#141a22', balcony: '#9aa5b1', glassTower: true },
    // 2: Sandstone & Travertine Commercial Mid-Rise
    { wallTop: '#cbb799', wallBot: '#b09a7a', trim: '#6e573e', mullion: '#382a1e', balcony: '#dfd3be', glassTower: false },
    // 3: Muted Coastal Sage Concrete Apartment Block
    { wallTop: '#9fb0a9', wallBot: '#81948d', trim: '#dfe5e2', mullion: '#26332f', balcony: '#d0d9d5', glassTower: false },
    // 4: Weathered Brick & Dusty Terracotta High-Rise
    { wallTop: '#b9887d', wallBot: '#98695f', trim: '#e4dad5', mullion: '#362321', balcony: '#d6c8c3', glassTower: false },
    // 5: Charcoal Steel & Reflective Dark-Glass Office Tower
    { wallTop: '#2c3542', wallBot: '#1d242e', trim: '#8b95a3', mullion: '#0f141b', balcony: '#94a3b8', glassTower: true },
    // 6: Warm Earthy Ochre Plaster Residential Block
    { wallTop: '#c49674', wallBot: '#a27656', trim: '#e6d8c5', mullion: '#382419', balcony: '#dccab4', glassTower: false },
    // 7: Pale Travertine Concrete & Anodized Mullion Modernist
    { wallTop: '#d6d1c7', wallBot: '#b8b1a4', trim: '#2d343e', mullion: '#181c22', balcony: '#c2bab0', glassTower: false },
  ];

  const buildingFacades: THREE.CanvasTexture[] = [];
  const buildingFacadeRoughness: THREE.CanvasTexture[] = [];
  const buildingFacadeBump: THREE.CanvasTexture[] = [];
  const buildingFacadeEmissive: THREE.CanvasTexture[] = [];

  facadePalettes.forEach((pal, idx) => {
    const [c, ctx] = makeCanvas(512, 1024);
    const [rc, rCtx] = makeCanvas(512, 1024);
    const [bc, bCtx] = makeCanvas(512, 1024);
    const [ec, eCtx] = makeCanvas(512, 1024);
    const rng = makeRng(8100 + idx * 317);

    // Base architectural wall gradient + subtle realistic stucco/concrete weathering
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    wallGrad.addColorStop(0, pal.wallTop);
    wallGrad.addColorStop(1, pal.wallBot);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 512, 1024);

    // Roughness base: matte stucco (0.86) vs satin aluminum cladding (0.50)
    rCtx.fillStyle = pal.glassTower ? '#828282' : '#dedede';
    rCtx.fillRect(0, 0, 512, 1024);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 1024);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, 512, 1024);

    // Subtle plaster / concrete grain
    for (let i = 0; i < 4200; i++) {
      const gx = rng() * 512;
      const gy = rng() * 1024;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,16,18,0.055)';
      ctx.fillRect(gx, gy, 3, 3);
      bCtx.fillStyle = rng() > 0.5 ? '#8c8c8c' : '#747474';
      bCtx.fillRect(gx, gy, 2, 2);
    }

    // Architectural floors (8 floors along 1024px height)
    const floorH = 128;
    for (let y = 0; y < 1024; y += floorH) {
      // Concrete slab reveal / cornice band
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, y, 512, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 14, 512, 5);
      bCtx.fillStyle = '#d8d8d8';
      bCtx.fillRect(0, y, 512, 14);
      bCtx.fillStyle = '#525252';
      bCtx.fillRect(0, y + 14, 512, 4);

      if (pal.glassTower) {
        // Curtain-wall dark tinted architectural glass (lets physical envMap handle sky reflection!)
        for (let x = 22; x < 480; x += 96) {
          const wW = 82;
          const wH = 92;
          const wY = y + 24;
          const gGrad = ctx.createLinearGradient(x, wY, x, wY + wH);
          gGrad.addColorStop(0, '#2a3848');
          gGrad.addColorStop(0.5, '#1b2633');
          gGrad.addColorStop(1, '#121922');
          ctx.fillStyle = pal.mullion;
          ctx.fillRect(x - 4, wY - 4, wW + 8, wH + 8);
          ctx.fillStyle = gGrad;
          ctx.fillRect(x, wY, wW, wH);

          // Glossy glass specular roughness (~0.15)
          rCtx.fillStyle = '#262626';
          rCtx.fillRect(x, wY, wW, wH);
          bCtx.fillStyle = '#585858';
          bCtx.fillRect(x, wY, wW, wH);

          // Split vertical mullion
          ctx.fillStyle = pal.mullion;
          ctx.fillRect(x + wW / 2 - 2, wY, 4, wH);
          rCtx.fillStyle = '#8a8a8a';
          rCtx.fillRect(x + wW / 2 - 2, wY, 4, wH);

          // Natural warm interior office lighting (realistic tungsten/daylight bulbs, modulated by time of day)
          const litRoll = rng();
          if (litRoll > 0.44) {
            const warmCol = litRoll > 0.72 ? '#ffcf86' : litRoll > 0.56 ? '#f5e2c8' : '#b7d4e8';
            eCtx.fillStyle = warmCol;
            eCtx.fillRect(x + 3, wY + 6, wW / 2 - 6, wH - 12);
            if (rng() > 0.35) {
              eCtx.fillRect(x + wW / 2 + 3, wY + 6, wW / 2 - 6, wH - 12);
            }
            eCtx.fillStyle = 'rgba(0,0,0,0.32)';
            eCtx.fillRect(x + 2, wY + 6, wW - 4, Math.floor(wH * (0.2 + rng() * 0.25)));
          }
        }
      } else {
        // Residential / Commercial Bays with Recessed Dark Glass Windows & Concrete Balconies
        for (let x = 28; x < 464; x += 116) {
          const wW = 84;
          const wH = 74;
          const wY = y + 26;

          ctx.fillStyle = pal.mullion;
          ctx.fillRect(x - 4, wY - 4, wW + 8, wH + 8);
          bCtx.fillStyle = '#484848';
          bCtx.fillRect(x, wY, wW, wH);

          // Realistic dark tinted apartment window glass
          const paneGrad = ctx.createLinearGradient(x, wY, x, wY + wH);
          paneGrad.addColorStop(0, '#1e2833');
          paneGrad.addColorStop(0.55, '#151c24');
          paneGrad.addColorStop(1, '#10151b');
          ctx.fillStyle = paneGrad;
          ctx.fillRect(x + 4, wY + 4, wW - 8, wH - 8);
          ctx.fillStyle = pal.mullion;
          ctx.fillRect(x + wW / 2 - 3, wY, 6, wH);
          ctx.fillRect(x, wY + wH * 0.52, wW, 4);

          // Glossy glass on roughness map
          rCtx.fillStyle = '#2d2d2d';
          rCtx.fillRect(x + 4, wY + 4, wW - 8, wH - 8);

          // Warm indoor room lights (only visible at dusk/night)
          const lit = rng();
          if (lit > 0.42) {
            const glowCol = lit > 0.72 ? '#ffca7a' : lit > 0.55 ? '#f4d9b8' : '#b8d4e3';
            eCtx.fillStyle = glowCol;
            eCtx.fillRect(x + 5, wY + 5, wW / 2 - 8, wH - 10);
            if (rng() > 0.35) {
              eCtx.fillRect(x + wW / 2 + 3, wY + 5, wW / 2 - 8, wH - 10);
            }
            eCtx.fillStyle = 'rgba(0,0,0,0.36)';
            eCtx.fillRect(x + 4, wY + 4, wW - 8, 12);
          }

          // Balcony slab
          ctx.fillStyle = pal.balcony;
          ctx.fillRect(x - 8, wY + wH + 2, wW + 16, 14);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x - 8, wY + wH + 14, wW + 16, 5);
          bCtx.fillStyle = '#ececec';
          bCtx.fillRect(x - 8, wY + wH + 2, wW + 16, 14);
        }
      }
    }

    const colorTex = track(finalizeColorTexture(c, aniso));
    const roughTex = track(finalizeDataTexture(rc, aniso));
    const bumpTex = track(finalizeDataTexture(bc, aniso));
    const emissiveTex = track(finalizeColorTexture(ec, aniso));
    colorTex.userData.pbr = {
      roughnessMap: roughTex,
      bumpMap: bumpTex,
      emissiveMap: emissiveTex,
    };

    buildingFacades.push(colorTex);
    buildingFacadeRoughness.push(roughTex);
    buildingFacadeBump.push(bumpTex);
    buildingFacadeEmissive.push(emissiveTex);
  });

  // 18. Dhaka Commercial, Hospital, Diagnostic & Shop Signs
  const shopSigns = NITOL_NILOY_SIGNS.map((s) => {
    const [c, ctx] = makeCanvas(640, 192);
    const isLightBg = s.bg === '#ffffff' || s.bg === '#f8fafc' || s.bg === '#f1f5f9';
    ctx.fillStyle = s.bg;
    ctx.fillRect(0, 0, 640, 192);
    ctx.fillStyle = s.accent;
    ctx.fillRect(0, 0, 640, 14);
    ctx.fillRect(0, 178, 640, 14);
    ctx.strokeStyle = s.fg;
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 20, 620, 152);

    if (s.isMedical) {
      for (const cx of [54, 586]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, 96, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx - 16, 89, 32, 14);
        ctx.fillRect(cx - 7, 80, 14, 32);
      }
    }

    const maxTextW = s.isMedical ? 446 : 580;
    ctx.fillStyle = s.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px "Noto Sans Bengali", sans-serif';
    ctx.fillText(s.title, 320, 74, maxTextW);
    ctx.fillStyle = isLightBg ? '#0f172a' : '#ffffff';
    ctx.font = 'bold 24px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText(s.sub, 320, 136, maxTextW);
    return track(finalizeColorTexture(c, aniso));
  });

  // 19. Funny Bangla Roadside Signs
  const roadSigns = DHAKA_ROAD_SIGNS.map((s) => {
    const [c, ctx] = makeCanvas(384, 300);
    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 0, 384, 300);
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 20;
    ctx.strokeRect(14, 14, 356, 272);
    ctx.fillStyle = s.accent;
    ctx.fillRect(24, 24, 336, 52);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 25px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ঢাকা রাস্তার সতর্ক বার্তা', 192, 50);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 38px "Noto Sans Bengali", sans-serif';
    ctx.fillText(s.title, 192, 138, 336);
    ctx.fillStyle = s.accent;
    ctx.font = 'bold 24px "Noto Sans Bengali", sans-serif';
    ctx.fillText(s.sub, 192, 212, 336);
    return track(finalizeColorTexture(c, aniso));
  });

  const jokeSigns = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16].map((number) => {
    const url = `${import.meta.env.BASE_URL}assets/jokes/Joke_${String(number).padStart(2, '0')}.webp`;
    const tex = new THREE.TextureLoader().load(url, undefined, undefined, (error) => {
      console.error(`Failed to load roadside joke sign: ${url}`, error);
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  });

  // 19b. Official Dhaka Road Control Signs (STOP, KEEP LEFT, SPEED 40, MRT-6)
  const trafficControlSigns = REAL_TRAFFIC_SIGNS.map((ts) => {
    const [c, ctx] = makeCanvas(320, 320);
    ctx.fillStyle = ts.bg;
    ctx.fillRect(0, 0, 320, 320);
    ctx.strokeStyle = ts.border;
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, 296, 296);

    ctx.fillStyle = ts.bg === '#ffffff' ? '#dc2626' : '#facc15';
    ctx.beginPath();
    ctx.arc(160, 102, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ts.bg === '#ffffff' ? '#ffffff' : '#0f172a';
    ctx.font = 'bold 30px "Chakra Petch", sans-serif';
    ctx.fillText(ts.badge, 160, 102);

    ctx.fillStyle = ts.bg === '#ffffff' ? '#111827' : '#ffffff';
    ctx.font = 'bold 32px "Noto Sans Bengali", sans-serif';
    ctx.fillText(ts.title, 160, 200, 276);

    ctx.fillStyle = ts.bg === '#ffffff' ? '#b91c1c' : '#fde047';
    ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
    ctx.fillText(ts.sub, 160, 255, 276);
    return track(finalizeColorTexture(c, aniso));
  });

  // 19c. Classic Bangladesh Highway Slogan Hoarding ("একটি দুর্ঘটনা সারা জীবনের কান্না")
  const accidentSloganSign = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(20, 20, 472, 42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 23px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সড়ক নিরাপত্তা সতর্কতা • ঢাকা', 256, 41);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('একটি দুর্ঘটনা', 256, 108, 460);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সারা জীবনের কান্না', 256, 166, 460);
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সাবধানে বাইক চালান • নিরাপদ থাকুন', 256, 218, 460);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 20. Contact shadow
  const contactShadow = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.26)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return track(tex);
  })();

  // 20b. Streetlamp ground light-pool decal & luminaire optical halo
  const roadLampPool = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 226, 170, 1.0)');
    grad.addColorStop(0.24, 'rgba(255, 202, 124, 0.72)');
    grad.addColorStop(0.54, 'rgba(255, 176, 88, 0.28)');
    grad.addColorStop(0.82, 'rgba(255, 152, 64, 0.06)');
    grad.addColorStop(1.0, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return track(finalizeColorTexture(c, aniso));
  })();

  const roadLampHalo = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    grad.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
    grad.addColorStop(0.2, 'rgba(255, 228, 170, 0.75)');
    grad.addColorStop(0.5, 'rgba(255, 196, 115, 0.22)');
    grad.addColorStop(1.0, 'rgba(255, 175, 90, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 21. Tejgaon Turnoff Billboard ("তেজগাঁও এই দিকে ➡")
  const tejgaonTurnBillboard = (() => {
    const [c, ctx] = makeCanvas(1024, 384);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 1004, 364);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(28, 28, 968, 78);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 40px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো মোটরস করিডোর  •  আগারগাঁও লিংক রোড', 512, 67);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px "Noto Sans Bengali", sans-serif';
    ctx.fillText('তেজগাঁও এই দিকে ➡', 512, 185);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 34px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText('তেজগাঁও হিরো শোরুম · মহাখালী · বনানী · কুড়িল · ৩০০ ফিট', 512, 275);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('TURN RIGHT INTO TEJGAON LINK ROAD  ➡', 512, 330);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 21b. Mohakhali Bus Terminal Billboard ("মহাখালী বাস টার্মিনাল")
  const mohakhaliBusTerminal = (() => {
    const [c, ctx] = makeCanvas(1024, 384);
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 1004, 364);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(28, 28, 968, 78);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 40px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ঢাকা পরিবহন  •  বাস কাউন্টার ১-৮', 512, 67);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 82px "Noto Sans Bengali", sans-serif';
    ctx.fillText('মহাখালী বাস টার্মিনাল', 512, 185);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 34px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText('গুলশান · বনানী · উত্তরা · বিমানবন্দর', 512, 275);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('MOHAKHALI BUS TERMINAL  •  COUNTERS 1-8', 512, 330);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 22. Kuril Interchange Split Gantry ("⬆ উত্তরা  |  ৩০০ ফিট ➡")
  const kurilSplitGantry = (() => {
    const [c, ctx] = makeCanvas(1024, 320);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 1024, 320);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 1004, 300);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(22, 22, 470, 276);
    ctx.fillStyle = '#047857';
    ctx.fillRect(512, 22, 490, 276);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(496, 22, 12, 276);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px "Noto Sans Bengali", sans-serif';
    ctx.fillText('⬆ উত্তরা / এয়ারপোর্ট', 257, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সোজা যান • উত্তরা শোরুম ও ইউ-টার্ন', 257, 175);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('STRAIGHT AHEAD TO UTTARA', 257, 240);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 48px "Noto Sans Bengali", sans-serif';
    ctx.fillText('৩০০ ফিট (পূর্বাচল) ➡', 757, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ফ্লাইওভারে উঠুন • নীলা মার্কেট', 757, 175);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('TAKE FLYOVER RAMP TO 300 FT', 757, 240);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 23. 300 Feet 3-Lane One-Way Expressway Asphalt + Paired Roughness Map
  const [expCanvas, expCtx] = makeCanvas(512, 512);
  const [expRoughCanvas, expRoughCtx] = makeCanvas(512, 512);
  paintAsphaltBase(expCtx, expRoughCtx, null, 512, 512, 9101, [90, 256, 422], 32);
  expCtx.fillStyle = '#fbbf24';
  expCtx.fillRect(10, 0, 10, 512);
  expCtx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  expCtx.fillRect(492, 0, 10, 512);
  for (let y = 12; y < 512; y += 64) {
    expCtx.fillRect(170, y, 8, 36);
    expCtx.fillRect(334, y, 8, 36);
  }
  const expresswayRoad = track(finalizeColorTexture(expCanvas, aniso, 1, 24));
  const expresswayRoughness = track(finalizeDataTexture(expRoughCanvas, aniso, 1, 24));

  // 24. 300 Feet Central Water Canal (Leonida/Miami Deep Turquoise-Indigo Water + Ripple Bump)
  const [canalCanvas, canalCtx] = makeCanvas(256, 512);
  const [canalBumpCanvas, canalBumpCtx] = makeCanvas(256, 512);
  {
    const rng = makeRng(9202);
    const grad = canalCtx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#09434b');
    grad.addColorStop(0.28, '#0c6b78');
    grad.addColorStop(0.5, '#0e8594');
    grad.addColorStop(0.72, '#0c6b78');
    grad.addColorStop(1, '#09434b');
    canalCtx.fillStyle = grad;
    canalCtx.fillRect(0, 0, 256, 512);

    canalBumpCtx.fillStyle = '#808080';
    canalBumpCtx.fillRect(0, 0, 256, 512);

    for (let i = 0; i < 420; i++) {
      const x = rng() * 224 + 8;
      const y = rng() * 504;
      const wW = 20 + rng() * 34;
      canalCtx.fillStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.24)' : i % 3 === 1 ? 'rgba(251, 146, 60, 0.12)' : 'rgba(6, 78, 89, 0.35)';
      canalCtx.fillRect(x, y, wW, 3);
      canalBumpCtx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
      canalBumpCtx.fillRect(x, y, wW, 4);
    }
  }
  const canalWater = track(finalizeColorTexture(canalCanvas, aniso, 1, 30));
  const canalBump = track(finalizeDataTexture(canalBumpCanvas, aniso, 1, 30));

  // 25. Neela Market Sign
  const neelaMarketSign = (() => {
    const [c, ctx] = makeCanvas(768, 224);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, 768, 224);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 768, 24);
    ctx.fillRect(0, 200, 768, 24);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 32, 744, 160);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 58px "Noto Sans Bengali", sans-serif';
    ctx.fillText('নীলা মার্কেট • পূর্বাচল ৩০০ ফিট', 384, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হিরো শোরুম  •  বাইকারস রেস্ট রুম  •  দেশি খাবার ও চা', 384, 158);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 26. Bikers Rest Room Sign & Pad
  const restRoomSign = (() => {
    const [c, ctx] = makeCanvas(768, 224);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 768, 224);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 768, 22);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 202, 768, 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 30, 744, 164);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 52px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বাইকারস রেস্ট রুম • হিরো পয়েন্ট', 384, 92);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText('BIKERS REST ROOM  •  চা-নাস্তা, বিশ্রাম ও ফুল ট্যাংক ফ্রি!', 384, 156);
    return track(finalizeColorTexture(c, aniso));
  })();

  const restRoomPad = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 484, 484);
    ctx.fillStyle = '#075985';
    ctx.fillRect(42, 42, 428, 428);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বাইকারস রেস্ট রুম', 256, 165);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px "Noto Sans Bengali", sans-serif';
    ctx.fillText('থামুন • বিশ্রাম ও চা', 256, 265);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 34px "Chakra Petch", sans-serif';
    ctx.fillText('REST + FULL FUEL + NITRO', 256, 360);
    return track(finalizeColorTexture(c, aniso));
  })();

  const makeUTurnTex = (titleBn: string, subBn: string, bg: string): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(768, 200);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 200);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 752, 184);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px "Noto Sans Bengali", sans-serif';
    ctx.fillText(titleBn, 384, 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText(subBn, 384, 144);
    return track(finalizeColorTexture(c, aniso));
  };

  const makeGantryTex = (topLine: string, midLine: string, bottomLine: string, bg: string): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(768, 224);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 224);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 748, 204);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 82, 748, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 38px "Noto Sans Bengali", sans-serif';
    ctx.fillText(topLine, 384, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(midLine, 384, 126);
    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 22px "Chakra Petch", sans-serif';
    ctx.fillText(bottomLine, 384, 182);
    return track(finalizeColorTexture(c, aniso));
  };

  // 27. U-Turn Loop Road Texture (curved dashed turnaround arcs + ↺ U-TURN arrows + chevron tip)
  const uturnLoopRoad = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#292e36';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) {
      const x = (i * 79) % 512;
      const y = (i * 191 + Math.floor(i / 6) * 13) % 512;
      const v = 38 + ((i * 19) % 20);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Red-white chevron top turnaround bumper strip (at -Z / top of canvas)
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(x, 0, 64, 26);
    }
    // Outer white turnaround edge
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 210, Math.PI, 0, false);
    ctx.stroke();

    // Inner bright yellow dashed U-turn guide arc
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 18]);
    ctx.beginPath();
    ctx.arc(256, 256, 138, Math.PI, 0, false);
    ctx.stroke();
    ctx.setLineDash([]);

    // Big crisp U-turn arrows painted on asphalt
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 64px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText('↺ U-TURN', 256, 230);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ইউ-টার্ন লুপ', 256, 300);

    // Entry & exit lane arrows on bottom half
    ctx.font = 'bold 54px sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('⬆', 118, 415);
    ctx.fillStyle = '#fde047';
    ctx.fillText('⬇', 394, 415);

    return track(finalizeColorTexture(c, aniso));
  })();

  // 28. Right-Turn Pavement Arrow Stencil ("তেজগাঁও ➡")
  const turnPavementArrow = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 488, 488);

    // Big white painted turn arrow curving right
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(180, 430);
    ctx.lineTo(180, 220);
    ctx.quadraticCurveTo(180, 140, 270, 140);
    ctx.lineTo(395, 140);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(455, 140);
    ctx.lineTo(375, 85);
    ctx.lineTo(375, 195);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px "Noto Sans Bengali", sans-serif';
    ctx.fillText('তেজগাঁও ➡', 290, 325);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('TURN RIGHT', 290, 385);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 29. 300 Feet Canal Crossing Bridge Deck Texture
  const bridgeCrossRoad = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(18, 0, 14, 512);
    ctx.fillRect(480, 0, 14, 512);
    ctx.fillStyle = '#f8fafc';
    for (let y = 24; y < 490; y += 72) {
      ctx.fillRect(250, y, 12, 42);
    }
    return track(finalizeColorTexture(c, aniso));
  })();

  // 30. Kuril Flyover Entry Pavement Arrow ("৩০০ ফিট ফ্লাইওভার ↗")
  const flyoverSlipArrow = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 488, 488);

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(150, 435);
    ctx.quadraticCurveTo(185, 245, 345, 115);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(395, 78);
    ctx.lineTo(300, 92);
    ctx.lineTo(366, 174);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    ctx.fillText('৩০০ ফিট ফ্লাইওভার', 270, 355);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillText('KURIL FLYOVER RAMP', 270, 412);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 31. Vehicle Route Destination Badges ("উত্তরা ⬆" vs "৩০০ ফিট ✈")
  const makeRouteBadge = (bnLabel: string, enLabel: string, bg: string, border: string, accent: string) => {
    const [c, ctx] = makeCanvas(256, 96);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(bnLabel, 128, 36);
    ctx.fillStyle = accent;
    ctx.font = 'bold 18px "Chakra Petch", sans-serif';
    ctx.fillText(enLabel, 128, 70);
    return track(finalizeColorTexture(c, aniso));
  };

  const routeBadgeUttara = makeRouteBadge('উত্তরা ⬆', 'STRAIGHT UTTARA', '#14532d', '#4ade80', '#fde047');
  const routeBadge300ft = makeRouteBadge('৩০০ ফিট ✈', 'KURIL FLYOVER', '#0c4a6e', '#38bdf8', '#fde047');

  // 32. Real-time 300 Feet / Purbachal Expressway Billboards (Bashundhara, Balu Bridge, Jolshiri, Duck House, Resorts, Hero)
  const makeExpresswayBillboard = (
    topBadge: string,
    headlineBn: string,
    subLine: string,
    enFooter: string,
    bgTop: string,
    bgBot: string,
    accent: string
  ): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(1024, 384);
    const grad = ctx.createLinearGradient(0, 0, 1024, 384);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 1004, 364);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(28, 26, 968, 66);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = 'bold 34px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText(topBadge, 512, 59, 930);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 68px "Noto Sans Bengali", sans-serif';
    ctx.fillText(headlineBn, 512, 168, 940);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(subLine, 512, 255, 930);

    ctx.fillStyle = accent;
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText(enFooter, 512, 326, 920);
    return track(finalizeColorTexture(c, aniso));
  };

  const expresswayBillboards: THREE.CanvasTexture[] = [
    makeExpresswayBillboard(
      'বসুন্ধরা আবাসিক ও স্পোর্টস সিটি • খিলক্ষেত - ৩০০ ফিট গেট',
      'বসুন্ধরা R/A ও স্পোর্টস কমপ্লেক্স',
      'আধুনিক আবাসন, স্টেডিয়াম ও শপিং জোন ডানে',
      'BASHUNDHARA RESIDENTIAL & SPORTS CITY • 300 FT CORRIDOR',
      '#1e3a8a',
      '#0f172a',
      '#fde047'
    ),
    makeExpresswayBillboard(
      'জুলাই ৩৬ এক্সপ্রেসওয়ে • পূর্বাচল হাইওয়ে অথরিটি',
      'বালু নদী ব্রিজ · সেক্টর ১ সামনে',
      'গতিসীমা মেনে চলুন • লেন পরিবর্তন সাবধানে',
      'JULY 36 EXPRESSWAY • BALU RIVER BRIDGE AHEAD',
      '#065f46',
      '#022c22',
      '#6ee7b7'
    ),
    makeExpresswayBillboard(
      'জলসিঁড়ি আবাসন • ন্যাচারাল গ্রিন সিটি',
      'জলসিঁড়ি আবাসন ও লেকভিউ',
      '৩০০ ফিট পূর্বাচল সেক্টর ১ সংযোগ সড়ক',
      'JOLSHIRI ABASHON • MODERN TOWNSHIP PURBACHAL',
      '#155e75',
      '#083344',
      '#fbbf24'
    ),
    makeExpresswayBillboard(
      'পূর্বাচলের বিখ্যাত খাবার • আমানউল্লাহ ও দেশি হাঁস ঘর',
      'নীলা মার্কেট হাঁসের মাংস ও চিতই পিঠা',
      'কড়াইয়ে ভুনা দেশি হাঁস, ভর্তা ও গরম চা',
      'NEELA MARKET SIGNATURE DUCK BHUNA • SECTOR 1 PURBACHAL',
      '#991b1b',
      '#450a0a',
      '#fde047'
    ),
    makeExpresswayBillboard(
      'বাণিজ্য মেলা ও ইকো ট্যুরিজম • সেক্টর ৪ ও ২১',
      'ব্লু লেক ও নিঝুম পল্লী রিসোর্ট',
      'বাংলাদেশ-চায়না ফ্রেন্ডশিপ এক্সপো সেন্টার সামনে',
      'PURBACHAL BLUE LAKE • NIJHUM POLLI • EXHIBITION CENTRE',
      '#581c87',
      '#1e1b4b',
      '#f472b6'
    ),
    makeExpresswayBillboard(
      'নিলয় মোটরস লিমিটেড • অফিসিয়াল হাইওয়ে পার্টনার',
      'হিরো এক্সট্রিম ২৫০আর • রাস্তার রাজা',
      'নীলা মার্কেট শোরুম ও বাইকারস রেস্ট রুম সামনে',
      'HERO MOTOCORP BANGLADESH • 300 FT RIDER ZONE',
      '#b91c1c',
      '#18181b',
      '#facc15'
    ),
  ];

  // 32b. Bashundhara Residential Area township signage (gate, amenities, sector boards)
  const bashundharaSigns = {
    gate: makeUTurnTex(
      'বসুন্ধরা আবাসিক এলাকা • ৩০০ ফিট গেট',
      'আধুনিক আবাসন, স্কুল, মসজিদ, লেক পার্ক ও স্পোর্টস সিটি',
      '#1e3a8a'
    ),
    school: makeUTurnTex(
      'বসুন্ধরা স্কুল এন্ড কলেজ',
      'শিক্ষা • ক্রীড়া • সংস্কৃতি — সেক্টর ১ আবাসিক zone',
      '#0f766e'
    ),
    mosque: makeUTurnTex(
      'বসুন্ধরা কমিউনিটি মসজিদ',
      'জামা-আদায় • ইসলামিক সেন্টার • সবুজ মসজিদ চত্বর',
      '#065f46'
    ),
    market: makeUTurnTex(
      'বসুন্ধরা শপিং কমপ্লেক্স',
      'দৈনিক বাজার • বুটিক • ক্যাফে • সুবিধাজনক পার্কিং',
      '#9a3412'
    ),
    sports: makeUTurnTex(
      'বসুন্ধরা স্পোর্টস সিটি',
      'ফুটবল মাঠ • রানিং ট্র্যাক • ক্রিকেট একাডেমি',
      '#1d4ed8'
    ),
    lake: makeUTurnTex(
      'বসুন্ধরা লেক পার্ক',
      'হাঁটা পথ • বেঞ্চ • নৌকা • পরিবারের জন্য শান্ত জায়গা',
      '#0e7490'
    ),
    sector: makeUTurnTex(
      'বসুন্ধরা আবাসিক এলাকা',
      'সেক্টর ১ • ২ • ৩ — বামে আবাসন, ডানে সুবিধা',
      '#4338ca'
    ),
  };

  // 33. 300 Feet Duck Meat Stall Sign ("হাঁসের মাংস ও চিতই পিঠা")
  const duckStallSign = (() => {
    const [c, ctx] = makeCanvas(768, 224);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, 768, 224);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 768, 24);
    ctx.fillRect(0, 200, 768, 24);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 32, 744, 160);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px "Noto Sans Bengali", sans-serif';
    ctx.fillText('হাঁসের মাংস ও চিতই পিঠা', 384, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Noto Sans Bengali", "Chakra Petch", sans-serif';
    ctx.fillText('গরম কড়াই ভুনা হাঁস • চালাই রুটি • নীলা মার্কেট ৩০০ ফিট', 384, 156);
    return track(finalizeColorTexture(c, aniso));
  })();

  // 34. Balu River Bridge & 300ft Restaurant/Resort Signs
  const baluBridgeSign = makeGantryTex(
    'বালু নদী ব্রিজ • BALU RIVER BRIDGE',
    'নীলা মার্কেট ও পূর্বাচল সেক্টর ১ সামনে',
    '300 FT EXPRESSWAY • BALU CANAL CROSSING',
    '#0f766e'
  );

  const restaurantSigns: THREE.CanvasTexture[] = [
    makeUTurnTex('রিকশা ক্যাফে ও দ্য স্পট • ৩০০ ফিট', 'লাইভ বি.বি.কিউ · ওপেন এয়ার আড্ডা • বসুন্ধরা সংলগ্ন', '#1e293b'),
    makeUTurnTex('নকশী পল্লী ও নিঝুম পল্লী রিসোর্ট', 'ব্লু লেক, কটেজ ও দেশি খাবার • পূর্বাচল ৩০০ ফিট', '#3f1d38'),
  ];

  // 35. Hilarious Dhaka Flyover Overhead Banners ("ফানি ব্যানার")
  const makeFunnyFlyoverBanner = (
    headlineBn: string,
    punchlineBn: string,
    tagEn: string,
    bgTop: string,
    bgBot: string,
    border: string,
    badgeBg: string
  ): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(1024, 256);
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = border;
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 1008, 240);

    // Corner rickshaw-art style hazard stripes
    ctx.fillStyle = badgeBg;
    ctx.fillRect(20, 20, 984, 52);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px "Chakra Petch", "Noto Sans Bengali", sans-serif';
    ctx.fillText(tagEn, 512, 46, 940);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 52px "Noto Sans Bengali", sans-serif';
    ctx.fillText(headlineBn, 512, 122, 950);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px "Noto Sans Bengali", sans-serif';
    ctx.fillText(punchlineBn, 512, 198, 950);
    return track(finalizeColorTexture(c, aniso));
  };

  const flyoverFunnyBanners: THREE.CanvasTexture[] = [
    makeFunnyFlyoverBanner(
      'ফ্লাইওভারে উড়াল দিচ্ছেন?',
      'ভাই ব্রেকটাও সাথে নিছেন তো! 😜',
      'DHAKA FLYOVER AIRLINES • CHECK BRAKES BEFORE TAKEOFF',
      '#7f1d1d',
      '#18181b',
      '#facc15',
      '#fde047'
    ),
    makeFunnyFlyoverBanner(
      'উপরের ফ্লাইওভার ১০ তলা সমান!',
      'সেলফি তুলতে গিয়া লেন ছাড়বেন না ভাই 🤳',
      'KURIL UPPER SKYWAY (10.6M) • EYES ON THE ASPHALT',
      '#0c4a6e',
      '#0f172a',
      '#38bdf8',
      '#7dd3fc'
    ),
    makeFunnyFlyoverBanner(
      'জ্যাম নাই বলে স্পিড ১৬০?!',
      'আম্মু বাসায় জুতা হাতে ওয়েট করছে! 🩴',
      'ZERO TRAFFIC ≠ ZERO GRAVITY • SLOW DOWN RIDER',
      '#581c87',
      '#1e1b4b',
      '#f472b6',
      '#fbcfe8'
    ),
    makeFunnyFlyoverBanner(
      'গুগল ম্যাপ বলছে ডানে নামুন...',
      'ভাই এটা ফ্লাইওভার, ডানে নামলে সোজা খাল! 🌊',
      'TRUST THE FLYOVER RAMP • NOT YOUR COUSIN',
      '#065f46',
      '#022c22',
      '#34d399',
      '#6ee7b7'
    ),
    makeFunnyFlyoverBanner(
      'হিরো বাইক নিয়ে উড়ছেন ভালো...',
      'তেল ফুরালে ফ্লাইওভারে ঠেলতে খবর আছে! ⛽',
      'LOW FUEL ALERT ON FLYOVER = EXTRA LEG DAY',
      '#9a3412',
      '#27272a',
      '#fb923c',
      '#fed7aa'
    ),
    makeFunnyFlyoverBanner(
      'বামে তাকাবেন না, নিচে আরেক ফ্লাইওভার!',
      'দুই তলা কুড়িল হাইওয়েতে স্বাগতম 🏍💨',
      'DOUBLE-DECKER INTERCHANGE • STAY IN YOUR LEFT LANE',
      '#1e3a8a',
      '#09090b',
      '#facc15',
      '#93c5fd'
    ),
  ];

  const makeCanvasTex = (c: HTMLCanvasElement): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return track(tex);
  };

  const drawHeroEmblem = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    color: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    const w = size * 0.68;
    const h = size;
    // Left tall angular bar of Hero 'H'
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.42);
    ctx.lineTo(-w * 0.14, -h * 0.5);
    ctx.lineTo(-w * 0.14, h * 0.5);
    ctx.lineTo(-w * 0.5, h * 0.36);
    ctx.closePath();
    ctx.fill();
    // Right split angular bar of Hero 'H'
    ctx.beginPath();
    ctx.moveTo(w * 0.14, -h * 0.5);
    ctx.lineTo(w * 0.5, -h * 0.34);
    ctx.lineTo(w * 0.5, -h * 0.04);
    ctx.lineTo(w * 0.14, h * 0.12);
    ctx.closePath();
    ctx.fill();
    // Lower right triangle accent of Hero 'H'
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.24);
    ctx.lineTo(w * 0.5, h * 0.08);
    ctx.lineTo(w * 0.5, h * 0.38);
    ctx.lineTo(w * 0.14, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const addFabricWeave = (ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.045) => {
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.fillStyle = `rgba(0,0,0,${alpha * 1.4})`;
    for (let x = 0; x < w; x += 8) {
      ctx.fillRect(x, 0, 1, h);
    }
    ctx.restore();
  };

  const drawXtremeBottomLogo = (
    ctx: CanvasRenderingContext2D,
    yBase: number,
    w: number,
    color = '#ffffff'
  ) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(w * 0.5, yBase);
    ctx.rotate(-0.065);
    ctx.scale(0.82, 0.92);
    // Bold stylized 'X' on left
    ctx.beginPath();
    ctx.moveTo(-215, -34);
    ctx.lineTo(-165, -34);
    ctx.lineTo(-125, 2);
    ctx.lineTo(-82, -34);
    ctx.lineTo(-42, -34);
    ctx.lineTo(-105, 16);
    ctx.lineTo(-65, 52);
    ctx.lineTo(-115, 52);
    ctx.lineTo(-148, 22);
    ctx.lineTo(-195, 52);
    ctx.lineTo(-240, 52);
    ctx.lineTo(-168, 8);
    ctx.closePath();
    ctx.fill();
    // Bold italic 'TREME'
    ctx.font = 'italic 900 54px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TREME', -64, 6);
    ctx.restore();
  };

  const drawXtremeChestWordmark = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sub: '125R' | '160R'
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 22px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('XTREME', -46, -4);
    ctx.font = 'italic 800 13px "Chakra Petch", sans-serif';
    ctx.fillStyle = sub === '160R' ? '#fca5a5' : '#d4d4d8';
    ctx.fillText(sub, 0, 11);
    ctx.restore();
  };

  const buildXtremeJersey = (variant: '125r' | '160r'): RiderJerseyTextures => {
    const isRed = variant === '160r';
    const drawTorso = (isBack: boolean): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;

      if (isRed) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, 512, 512);
        const topGrad = ctx.createLinearGradient(0, 0, 0, 260);
        topGrad.addColorStop(0, '#3f080a');
        topGrad.addColorStop(0.45, '#b91c1c');
        topGrad.addColorStop(1, '#dc1e26');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, 512, 235);
      } else {
        ctx.fillStyle = '#090a0d';
        ctx.fillRect(0, 0, 512, 512);
        // Charcoal upper chest & shoulder panel matching Xtreme 125R reference
        const topCharcoal = ctx.createLinearGradient(0, 0, 0, 260);
        topCharcoal.addColorStop(0, '#2e323a');
        topCharcoal.addColorStop(0.62, '#22252b');
        topCharcoal.addColorStop(1, '#090a0d');
        ctx.fillStyle = topCharcoal;
        ctx.fillRect(0, 0, 512, 250);
      }

      // Giant center stylized 'X'
      const drawBigX = () => {
        ctx.beginPath();
        ctx.moveTo(0, 145);
        ctx.lineTo(188, 138);
        ctx.lineTo(256, 194);
        ctx.lineTo(512, 92);
        ctx.lineTo(512, 184);
        ctx.lineTo(352, 250);
        ctx.lineTo(445, 308);
        ctx.lineTo(368, 342);
        ctx.lineTo(256, 280);
        ctx.lineTo(0, 392);
        ctx.lineTo(0, 296);
        ctx.lineTo(155, 240);
        ctx.lineTo(0, 172);
        ctx.closePath();
      };

      // Thin outer contour accent around X (double contour on Xtreme 125R)
      ctx.save();
      drawBigX();
      ctx.lineWidth = isRed ? 8 : 14;
      ctx.strokeStyle = isRed ? 'rgba(255,255,255,0.16)' : '#2b2e35';
      ctx.stroke();

      if (isRed) {
        const xGrad = ctx.createLinearGradient(0, 100, 512, 380);
        xGrad.addColorStop(0, '#cbd5e1');
        xGrad.addColorStop(0.45, '#f8fafc');
        xGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = xGrad;
      } else {
        const xGrad = ctx.createLinearGradient(0, 100, 512, 380);
        xGrad.addColorStop(0, '#a1a6ae');
        xGrad.addColorStop(0.5, '#858a92');
        xGrad.addColorStop(1, '#686d75');
        ctx.fillStyle = xGrad;
      }
      drawBigX();
      ctx.fill();
      ctx.restore();

      // Chest / upper-back emblems
      if (!isBack) {
        drawXtremeChestWordmark(ctx, 148, 104, isRed ? '160R' : '125R');
        drawHeroEmblem(ctx, 356, 104, 40, '#ffffff');
      } else {
        // Back upper shoulders: Hero emblem + Xtreme model label
        drawHeroEmblem(ctx, 256, 84, 42, '#ffffff');
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 26px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isRed ? 'XTREME 160R' : 'XTREME 125R', 256, 130);
        ctx.restore();
      }

      // Bold bottom hem 'XTREME' wordmark
      drawXtremeBottomLogo(ctx, 452, 512, '#ffffff');
      addFabricWeave(ctx, 512, 512, 0.035);
      return makeCanvasTex(c);
    };

    const drawSleeve = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      if (isRed) {
        ctx.fillStyle = '#dc1e26';
        ctx.fillRect(0, 0, 256, 512);
        ctx.fillStyle = '#991117';
        ctx.beginPath();
        ctx.moveTo(0, 185);
        ctx.lineTo(256, 155);
        ctx.lineTo(256, 330);
        ctx.lineTo(0, 380);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#141417';
        ctx.fillRect(0, 444, 256, 68);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(0, 444, 256, 3);
      } else {
        ctx.fillStyle = '#0a0b0e';
        ctx.fillRect(0, 0, 256, 512);
        const midGrad = ctx.createLinearGradient(0, 160, 0, 355);
        midGrad.addColorStop(0, '#50555e');
        midGrad.addColorStop(0.5, '#34383f');
        midGrad.addColorStop(1, '#0a0b0e');
        ctx.fillStyle = midGrad;
        ctx.beginPath();
        ctx.moveTo(0, 175);
        ctx.lineTo(256, 150);
        ctx.lineTo(256, 335);
        ctx.lineTo(0, 365);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#90959d';
        ctx.fillRect(0, 444, 256, 68);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, 444, 256, 3);
      }
      // Hero sleeve mark centered at u=0.5 (x=128) on outer upper sleeve
      drawHeroEmblem(ctx, 96, 108, 22, '#ffffff');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 23px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Hero', 114, 108);
      addFabricWeave(ctx, 256, 512, 0.035);
      return makeCanvasTex(c);
    };

    const drawSide = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, 128, 256);
      if (isRed) {
        const g = ctx.createLinearGradient(0, 0, 0, 130);
        g.addColorStop(0, '#7f1d1d');
        g.addColorStop(0.7, '#dc1e26');
        g.addColorStop(1, '#09090b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 120);
      }
      addFabricWeave(ctx, 128, 256, 0.035);
      return makeCanvasTex(c);
    };

    const sleeveTex = drawSleeve();
    return {
      front: drawTorso(false),
      back: drawTorso(true),
      side: drawSide(),
      leftSleeve: sleeveTex,
      rightSleeve: sleeveTex,
    };
  };

  const buildThrillerJersey = (): RiderJerseyTextures => {
    const drawTorso = (isBack: boolean): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;

      // Deep midnight navy base
      ctx.fillStyle = '#062940';
      ctx.fillRect(0, 0, 512, 512);

      // Jagged geometric shatter pattern on upper chest/shoulders
      const drawPoly = (pts: [number, number][], fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fill();
      };

      // Teal mid-tone under-shards
      drawPoly([[0, 0], [220, 0], [185, 135], [40, 235], [0, 195]], '#144968');
      drawPoly([[240, 0], [512, 0], [512, 110], [340, 175], [210, 125]], '#144968');
      // Olive-lime shards
      drawPoly([[0, 20], [140, 0], [95, 110], [0, 175]], '#6aa331');
      drawPoly([[135, 135], [235, 55], [190, 170], [105, 225]], '#78b433');
      drawPoly([[300, 0], [450, 0], [495, 65], [355, 85]], '#78b433');
      // Neon lime-yellow sharp geometric camo shards
      drawPoly([[20, 55], [125, 35], [155, 105], [75, 125]], '#bfe229');
      drawPoly([[235, 15], [360, 10], [420, 70], [310, 115], [215, 105]], '#bfe229');
      drawPoly([[385, 55], [505, 42], [470, 145], [390, 155]], '#bfe229');
      drawPoly([[175, 40], [230, 38], [215, 115], [175, 105]], '#062940');
      drawPoly([[270, 48], [340, 42], [320, 82], [260, 85]], '#062940');

      // Subtle halftone fade below shards
      ctx.fillStyle = 'rgba(182, 218, 42, 0.16)';
      for (let rx = 135; rx < 425; rx += 14) {
        for (let ry = 130; ry < 205; ry += 14) {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Hero 'H' emblem on chest/upper back
      drawHeroEmblem(ctx, isBack ? 256 : 338, isBack ? 132 : 166, 44, '#bfe229');

      // 'THRILLER 160R' + hollow '4V FOUR VALVE' graphic
      ctx.save();
      ctx.translate(256, isBack ? 320 : 344);
      ctx.rotate(-0.22);
      ctx.scale(0.88, 0.88);

      // Red accent underline above THRILLER
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-130, -68, 250, 5);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 38px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('THRILLER', -6, -48);

      ctx.font = 'italic 900 28px "Chakra Petch", sans-serif';
      ctx.fillText('160R', 56, -20);

      // Hollow neon-lime '4V'
      ctx.strokeStyle = '#b6da2a';
      ctx.lineWidth = 4.5;
      ctx.font = 'italic 900 116px "Chakra Petch", sans-serif';
      ctx.strokeText('4V', 2, 42);

      // 'FOUR VALVE' tucked bottom-left of 4V
      ctx.fillStyle = '#b6da2a';
      ctx.font = 'italic 800 18px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('FOUR VALVE', -48, 84);
      ctx.restore();

      addFabricWeave(ctx, 512, 512, 0.03);
      return makeCanvasTex(c);
    };

    const drawRightSleeve = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#062940';
      ctx.fillRect(0, 0, 256, 512);
      // Shoulder lime/teal geometric shards
      ctx.fillStyle = '#144968';
      ctx.fillRect(0, 0, 256, 130);
      ctx.fillStyle = '#bfe229';
      ctx.beginPath();
      ctx.moveTo(20, 10);
      ctx.lineTo(145, 25);
      ctx.lineTo(95, 115);
      ctx.lineTo(10, 95);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78b433';
      ctx.beginPath();
      ctx.moveTo(155, 0);
      ctx.lineTo(256, 20);
      ctx.lineTo(220, 120);
      ctx.lineTo(135, 95);
      ctx.closePath();
      ctx.fill();

      // Vertical white brush-style "I'M A DRAGSTER" along outer forearm (u=0.5)
      ctx.save();
      ctx.translate(128, 325);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 26px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText("I'M A DRAGSTER", 0, 0);
      ctx.restore();

      // Subtle navy cuff stitch seam
      ctx.fillStyle = '#041d2e';
      ctx.fillRect(0, 452, 256, 60);
      ctx.fillStyle = 'rgba(191,226,41,0.18)';
      ctx.fillRect(0, 452, 256, 2);

      addFabricWeave(ctx, 256, 512, 0.03);
      return makeCanvasTex(c);
    };

    const drawLeftSleeve = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#062940';
      ctx.fillRect(0, 0, 256, 512);
      // Shoulder shards
      ctx.fillStyle = '#144968';
      ctx.fillRect(0, 0, 256, 125);
      ctx.fillStyle = '#bfe229';
      ctx.beginPath();
      ctx.moveTo(35, 15);
      ctx.lineTo(215, 0);
      ctx.lineTo(180, 110);
      ctx.lineTo(40, 85);
      ctx.closePath();
      ctx.fill();

      // Diagonal forearm stripes (dark navy, lime-green, white + red)
      ctx.save();
      ctx.translate(128, 345);
      ctx.rotate(0.55);
      ctx.fillStyle = '#0e3c59';
      ctx.fillRect(-160, -48, 320, 24);
      ctx.fillStyle = '#bfe229';
      ctx.fillRect(-160, -16, 320, 34);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-160, 28, 140, 20);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-10, 28, 170, 20);
      ctx.restore();

      // Subtle navy cuff stitch seam
      ctx.fillStyle = '#041d2e';
      ctx.fillRect(0, 452, 256, 60);
      ctx.fillStyle = 'rgba(191,226,41,0.18)';
      ctx.fillRect(0, 452, 256, 2);

      addFabricWeave(ctx, 256, 512, 0.03);
      return makeCanvasTex(c);
    };

    const drawSide = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#062940';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#78b433';
      ctx.fillRect(0, 0, 128, 52);
      addFabricWeave(ctx, 128, 256, 0.03);
      return makeCanvasTex(c);
    };

    return {
      front: drawTorso(false),
      back: drawTorso(true),
      side: drawSide(),
      leftSleeve: drawLeftSleeve(),
      rightSleeve: drawRightSleeve(),
    };
  };

  const buildKarizmaJersey = (): RiderJerseyTextures => {
    const drawTorso = (isBack: boolean): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;

      // Lower racing yellow body
      const yelGrad = ctx.createLinearGradient(0, 180, 0, 512);
      yelGrad.addColorStop(0, '#f3d117');
      yelGrad.addColorStop(0.75, '#e2b90c');
      yelGrad.addColorStop(1, '#c89f08');
      ctx.fillStyle = yelGrad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle darker gold 'XMR' graphic at lower hem
      ctx.save();
      ctx.translate(256, 448);
      ctx.rotate(-0.16);
      ctx.scale(0.84, 0.90);
      ctx.fillStyle = '#9e840a';
      ctx.fillRect(-260, 18, 520, 62);
      ctx.font = 'italic 900 104px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('XMR', 0, -4);
      ctx.restore();

      // Jet black upper chest V-yoke
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(512, 0);
      ctx.lineTo(512, 138);
      ctx.lineTo(256, 260);
      ctx.lineTo(0, 138);
      ctx.closePath();
      ctx.fill();

      // Two-tone charcoal grey & silver V-chevron band
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(0, 118);
      ctx.lineTo(256, 240);
      ctx.lineTo(512, 118);
      ctx.lineTo(512, 178);
      ctx.lineTo(256, 298);
      ctx.lineTo(0, 178);
      ctx.closePath();
      ctx.fill();

      // Black border under charcoal chevron
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.lineTo(256, 298);
      ctx.lineTo(512, 178);
      ctx.lineTo(512, 206);
      ctx.lineTo(256, 326);
      ctx.lineTo(0, 206);
      ctx.closePath();
      ctx.fill();

      // Light grey side wing triangles near armholes
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(18, 172);
      ctx.lineTo(108, 214);
      ctx.lineTo(36, 245);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(494, 172);
      ctx.lineTo(404, 214);
      ctx.lineTo(476, 245);
      ctx.closePath();
      ctx.fill();

      if (!isBack) {
        // Right chest: KARIZMA XMR
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 22px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('KARIZMA', 102, 102);
        ctx.fillStyle = '#facc15';
        ctx.font = 'italic 900 16px "Chakra Petch", sans-serif';
        ctx.fillText('XMR', 156, 120);
        ctx.restore();
        // Left chest: Yellow Hero emblem
        drawHeroEmblem(ctx, 358, 102, 40, '#facc15');
      } else {
        drawHeroEmblem(ctx, 256, 86, 42, '#facc15');
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 25px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('KARIZMA', 228, 134);
        ctx.fillStyle = '#facc15';
        ctx.fillText('XMR', 320, 134);
        ctx.restore();
      }

      addFabricWeave(ctx, 512, 512, 0.03);
      return makeCanvasTex(c);
    };

    const drawSleeve = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      // Yellow forearm
      ctx.fillStyle = '#ecc914';
      ctx.fillRect(0, 0, 256, 512);
      // Black upper shoulder
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(256, 0);
      ctx.lineTo(256, 150);
      ctx.lineTo(0, 195);
      ctx.closePath();
      ctx.fill();
      // Charcoal chevron stripe
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.lineTo(256, 112);
      ctx.lineTo(256, 165);
      ctx.lineTo(0, 205);
      ctx.closePath();
      ctx.fill();
      // Thin black + grey accent stripes
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, 205);
      ctx.lineTo(256, 165);
      ctx.lineTo(256, 205);
      ctx.lineTo(0, 245);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(0, 212);
      ctx.lineTo(256, 174);
      ctx.lineTo(256, 186);
      ctx.lineTo(0, 224);
      ctx.closePath();
      ctx.fill();
      // Olive-gold wrist cuff
      ctx.fillStyle = '#9e840c';
      ctx.fillRect(0, 444, 256, 68);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, 444, 256, 3);
      // White Hero sleeve emblem centered on u=0.5 (x=128)
      drawHeroEmblem(ctx, 96, 102, 22, '#ffffff');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 23px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Hero', 114, 102);
      addFabricWeave(ctx, 256, 512, 0.03);
      return makeCanvasTex(c);
    };

    const drawSide = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ecc914';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, 128, 92);
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(0, 92, 128, 28);
      addFabricWeave(ctx, 128, 256, 0.03);
      return makeCanvasTex(c);
    };

    const sleeveTex = drawSleeve();
    return {
      front: drawTorso(false),
      back: drawTorso(true),
      side: drawSide(),
      leftSleeve: sleeveTex,
      rightSleeve: sleeveTex,
    };
  };

  const riderJerseys: Record<JerseyId, RiderJerseyTextures> = {
    xtreme_125r: buildXtremeJersey('125r'),
    thriller_160r: buildThrillerJersey(),
    xtreme_160r: buildXtremeJersey('160r'),
    karizma_xmr: buildKarizmaJersey(),
  };

  const heroRiderTshirt = riderJerseys.xtreme_125r.back;

  return {
    road: roadTex,
    cityRoad: cityRoadTex,
    zebra: zebraTex,
    sidewalk: sidewalkTex,
    fuelPad: fuelPadTex,
    fuelCanopySign,
    fuelCanopySideSign,
    fuelPylonSign,
    showroomPad,
    showroomFacadeSign,
    showroomBanner,
    showroomPylonSign,
    metroBanner,
    metroStationBoards,
    escalatorSign,
    directionSigns,
    dhakaArchBanner,
    tongSign,
    pillarSign,
    metroTrainSide,
    busNitol,
    busNitolStaff,
    busBrtc,
    busHanif,
    busShohag,
    doubleDeckerLivery,
    coveredVanLivery,
    cementMixerLivery,
    oilTankerLivery,
    fireTruckLivery,
    policeLivery,
    rabLivery,
    armyLivery,
    ambulanceLivery,
    legunaLivery,
    truckArt,
    rickshawBacks,
    cngBacks,
    vangariBack,
    heroTank,
    heroTankThriller,
    heroTankXtreme,
    heroTankKarizma,
    heroTankRed,
    heroTankThrillerRed,
    heroTankXtremeRed,
    heroTankKarizmaRed,
    heroTankAsh,
    heroTankThrillerAsh,
    heroTankXtremeAsh,
    heroTankKarizmaAsh,
    heroRiderTshirt,
    riderJerseys,
    buildingFacades,
    shopSigns,
    roadSigns,
    jokeSigns,
    trafficControlSigns,
    accidentSloganSign,
    tejgaonTurnBillboard,
    mohakhaliBusTerminal,
    kurilSplitGantry,
    expresswayRoad,
    canalWater,
    neelaMarketSign,
    restRoomSign,
    restRoomPad,
    uturnLoopRoad,
    turnPavementArrow,
    bridgeCrossRoad,
    flyoverSlipArrow,
    routeBadgeUttara,
    routeBadge300ft,
    expresswayBillboards,
    bashundharaSigns,
    duckStallSign,
    baluBridgeSign,
    restaurantSigns,
    flyoverFunnyBanners,
    uturnSigns: {
      metroEnd: makeUTurnTex('↺ ইউ-টার্ন • তেজগাঁও মোড়', 'ঘুরে তেজগাঁও লিংক রোডে ঢুকুন', '#1e3a8a'),
      downtownSouth: makeUTurnTex('↺ ইউ-টার্ন • ফার্মগেট-তেজগাঁও', 'শুরুতে ঘুরে মেট্রো রোডে ফিরুন', '#1e3a8a'),
      tejgaonSouth: makeUTurnTex('↺ ইউ-টার্ন • মহাখালী-উত্তরা', 'উত্তরের দিকে মহাখালী ও ৩০০ ফিট যান', '#065f46'),
      uttara: makeUTurnTex('↺ উত্তরা ইউ-টার্ন • মহাখালী ফিরুন', 'পাশেই উত্তরা হিরো শোরুম • ঘুরে ফিরুন', '#991b1b'),
      purbachal: makeUTurnTex('↺ পূর্বাচল শেষ প্রান্ত • ইউ-টার্ন', 'ঘুরে নীলা মার্কেট হয়ে কুড়িল-মহাখালী ফিরুন', '#065f46'),
    },
    corridorGantries: {
      tejgaon: makeGantryTex('⬆ মহাখালী  •  বনানী  •  উত্তরা', 'তেজগাঁও শিল্পাঞ্চল • হিরো শোরুম জোন', 'TEJGAON HERO CORRIDOR', '#065f46'),
      mohakhali: makeGantryTex('⬆ মহাখালী ফ্লাইওভার সামনে', 'সার্ভিস লেন বামে  |  ফ্লাইওভার মাঝখানে', 'MOHAKHALI FLYOVER • KEEP SPEED', '#1e3a8a'),
      banani: makeGantryTex('⬆ বনানী ফ্লাইওভার • দ্বিতীয় ফ্লাইওভার', 'সার্ভিস লেন দু-পাশে  |  ফ্লাইওভার মাঝখানে', 'BANANI FLYOVER • NO ROAD UNDER VIADUCT', '#065f46'),
      airport: makeGantryTex('✈ হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর', 'বামে টার্মিনাল ১, ২ ও ৩  |  সামনে বিমানবন্দর ফ্লাইওভার ⬆', 'HAZRAT SHAHJALAL INT. AIRPORT (DAC) • FLYOVER AHEAD', '#0c4a6e'),
      josimuddin: makeGantryTex('⬆ জসীমউদ্দীন ফ্লাইওভার • উত্তরা', 'বামে সেক্টর ৩ ও ৭  |  ডানে সেক্টর ১ ও ৪', 'JASHIMUDDIN FLYOVER • UTTARA SECTOR 3 & 4', '#312e81'),
      expressway300ft: makeGantryTex('পূর্বাচল ৩০০ ফিট এক্সপ্রেসওয়ে', 'সামনে নীলা মার্কেট  •  বাইকারস রেস্ট রুম', '6-LANE CANAL EXPRESSWAY • PURBACHAL', '#065f46'),
      uttara: makeGantryTex('উত্তরা • বিমানবন্দর সড়ক', 'সামনে উত্তরা হিরো শোরুম ও ইউ-টার্ন', 'UTTARA NORTH • HERO SHOWROOM', '#1e3a8a'),
    },
    airportSigns: {
      terminalFacade: makeGantryTex(
        'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর',
        '✈ আন্তর্জাতিক ও অভ্যন্তরীণ টার্মিনাল • DEPARTURES / ARRIVALS',
        'HAZRAT SHAHJALAL INTERNATIONAL AIRPORT · DHAKA (DAC)',
        '#0f172a'
      ),
      terminalEntry: makeUTurnTex(
        '⬅ বিমানবন্দর টার্মিনাল ১ ও ২ ✈',
        'আন্তর্জাতিক বহির্গমন ও আগমন • ভিআইপি গেট বামে',
        '#0c4a6e'
      ),
      terminal3: makeUTurnTex(
        '⬅ টার্মিনাল ৩ • কার্গো ভিলেজ ✈',
        'বামে বিমানবন্দর • সোজা ফ্লাইওভারে জসীমউদ্দীন ও উত্তরা ⬆',
        '#0369a1'
      ),
      railHajjCamp: makeUTurnTex(
        'বিমানবন্দর রেল স্টেশন ও হাজী ক্যাম্প ➡',
        'আশকোনা ও দক্ষিনখান ডানে • ফ্লাইওভার দিয়ে সোজা উত্তরা ⬆',
        '#065f46'
      ),
      flyoverBanner: makeFunnyFlyoverBanner(
        'বিমানবন্দর ফ্লাইওভার ✈ · HSIA',
        'বামে রানওয়ে ও টার্মিনাল • গতি নিয়ন্ত্রণে রাখুন!',
        'AIRPORT FLYOVER • HAZRAT SHAHJALAL INT. AIRPORT BELOW',
        '#0c4a6e',
        '#0f172a',
        '#38bdf8',
        '#bae6fd'
      ),
    },
    josimuddinSigns: {
      sectorLeft: makeUTurnTex(
        'জসীমউদ্দীন মোড় • সেক্টর ৩, ৭ ও ১১ ⬅',
        'জসীমউদ্দীন এভিনিউ বামে • ফ্লাইওভারে সোজা উত্তরা শোরুম ⬆',
        '#312e81'
      ),
      sectorRight: makeUTurnTex(
        'জসীমউদ্দীন রোড • সেক্টর ১, ৪ ও ৬ ➡',
        'দক্ষিনখান সংযোগ ডানে • উত্তরা হিরো শোরুম সামনে ⬆',
        '#1e3a8a'
      ),
      flyoverBanner: makeFunnyFlyoverBanner(
        'জসীমউদ্দীন ফ্লাইওভার • উত্তরা',
        'সামনে উত্তরা হিরো শোরুম ও ইউ-টার্ন 🏍',
        'JASHIMUDDIN FLYOVER • UTTARA GATEWAY ELEVATED CORRIDOR',
        '#312e81',
        '#0f172a',
        '#facc15',
        '#fde68a'
      ),
    },
    tejgaonFlagshipSign: makeGantryTex(
      'নিলয় হিরো ফ্ল্যাগশিপ শোরুম • তেজগাঁও',
      '৮৮ শহীদ তাজউদ্দীন সরণি • এখান থেকেই আপনার যাত্রা শুরু 🏍',
      'NILOY MOTORS LTD · HERO MOTOCORP CORPORATE FLAGSHIP TEJGAON',
      '#991b1b'
    ),
    corridorLandmarks: {
      nabisco: makeExpresswayBillboard(
        'তেজগাঁও শিল্প এলাকা • শহীদ তাজউদ্দীন সরণি সংযোগ',
        'নাবিস্কো বিস্কুট মোড় • তেজগাঁও',
        'মহাখালী ও গুলশান সংযোগ সড়ক ডানে',
        'NABISCO JUNCTION · TEJGAON INDUSTRIAL HUB',
        '#991b1b',
        '#18181b',
        '#fde047'
      ),
      brac: makeExpresswayBillboard(
        'মহাখালী বাণিজ্যিক এলাকা • কর্পোরেট জোন',
        'ব্র্যাক সেন্টার • ব্র্যাক বিশ্ববিদ্যালয়',
        'গুলশান ১ ও বনানী সংযোগ — মহাখালী',
        'BRAC CENTRE · MOHAKHALI COMMERCIAL TOWER',
        '#0369a1',
        '#0f172a',
        '#7dd3fc'
      ),
      amtoli: makeExpresswayBillboard(
        'মহাখালী ক্রসিং • রেলগেট ও এয়ারপোর্ট রোড',
        'আমতলী মোড় • মহাখালী ফ্লাইওভার',
        'ফ্লাইওভারে সোজা বনানী ও বিমানবন্দর সড়ক ⬆',
        'AMTOLI MORE · MOHAKHALI FLYOVER GATEWAY',
        '#1e3a8a',
        '#09090b',
        '#facc15'
      ),
      kakoli: makeExpresswayBillboard(
        'বনানী - গুলশান ২ ক্রসিং • বিমানবন্দর সড়ক',
        'কাকলী মোড় • বনানী বাজার',
        'বনানী ফ্লাইওভার ও আর্মি স্টেডিয়াম সামনে ⬆',
        'KAKOLI CROSSING · BANANI COMMERCIAL HUB',
        '#065f46',
        '#022c22',
        '#fde047'
      ),
      armyStadium: makeExpresswayBillboard(
        'ক্যান্টনমেন্ট সীমানা • বনানী এয়ারপোর্ট রোড',
        'বাংলাদেশ আর্মি স্টেডিয়াম • সৈনিক ক্লাব',
        'বামে সেনা ক্রীড়া কমপ্লেক্স ও স্টাফ রোড',
        'BANGLADESH ARMY STADIUM · BANANI CANTONMENT',
        '#14532d',
        '#052e16',
        '#facc15'
      ),
      radissonBlu: makeExpresswayBillboard(
        'কুর্মিটোলা • ঢাকা সেনানিবাস ও গলফ ক্লাব',
        'র‍্যাডিসন ব্লু ওয়াটার গার্ডেন',
        'আর্মি গলফ ক্লাব ও বিমানবন্দর সড়ক পশ্চিম পাশে',
        'RADISSON BLU DHAKA WATER GARDEN · KURMITOLA',
        '#0c4a6e',
        '#0f172a',
        '#fbbf24'
      ),
      leMeridien: makeExpresswayBillboard(
        'খিলক্ষেত এয়ারপোর্ট রোড • নিকুঞ্জ ২ বিপরীত',
        'ল্য মেরিডিয়ান ঢাকা (Le Méridien)',
        'হযরত শাহজালাল বিমানবন্দর পূর্ব অভিমুখী হোটেল',
        'LE MERIDIEN DHAKA · KHILKHET AIRPORT HIGHWAY',
        '#18181b',
        '#27272a',
        '#e2e8f0'
      ),
      airportStation: makeExpresswayBillboard(
        'বাংলাদেশ রেলওয়ে • ঢাকা-টঙ্গী লাইন',
        'বিমানবন্দর রেলওয়ে স্টেশন',
        'বিমানবন্দর টার্মিনালের বিপরীতে পূর্ব পাশে',
        'AIRPORT RAILWAY STATION · BANGLADESH RAILWAY',
        '#064e3b',
        '#022c22',
        '#fde68a'
      ),
      balaka: makeExpresswayBillboard(
        'বিমান বাংলাদেশ এয়ারলাইনস • সদর দপ্তর',
        'বলাকা ভবন • বলাকা চত্বর',
        'সিভিল এভিয়েশন ও বিমানবন্দর গোলচত্বর সংলগ্ন',
        'BALAKA BHABAN · BIMAN BANGLADESH AIRLINES HQ',
        '#065f46',
        '#09090b',
        '#ef4444'
      ),
      rajlakshmi: makeExpresswayBillboard(
        'উত্তরা মডেল টাউন • সেক্টর ৩ ও ৭',
        'রাজলক্ষ্মী কমপ্লেক্স • উত্তরা',
        'শপিং মল, ব্যাংক ও কমার্শিয়াল প্লাজা বামে',
        'RAJLAKSHMI COMPLEX · UTTARA SECTOR 3',
        '#7c2d12',
        '#1c1917',
        '#fde047'
      ),
      azampur: makeExpresswayBillboard(
        'উত্তরা সেক্টর ৪ ও ৬ • প্রধান বাণিজ্যিক কেন্দ্র',
        'আজমপুর বাস স্ট্যান্ড ও কাঁচাবাজার',
        'দক্ষিনখান ও উত্তরা আজমপুর ক্রসিং ডানে',
        'AZAMPUR COMMERCIAL HUB · UTTARA SECTOR 6',
        '#312e81',
        '#0f172a',
        '#facc15'
      ),
      houseBuilding: makeExpresswayBillboard(
        'উত্তরা উত্তর প্রবেশদ্বার • বি-এন-এস সেন্টার',
        'হাউস বিল্ডিং • উত্তরা সেক্টর ৭ ও ৯',
        'সামনে উত্তরা হিরো শোরুম ও আব্দুল্লাহপুর ইউ-টার্ন ⬆',
        'HOUSE BUILDING & BNS CENTER · NORTH UTTARA',
        '#1e293b',
        '#09090b',
        '#38bdf8'
      ),
    },
    contactShadow,
    roadLampPool,
    roadLampHalo,
    groundGrass,
    groundGrassBump,
    turfGrass,
    turfGrassBump,
    plainAsphalt,
    plainAsphaltRoughness,
    roadRoughness,
    roadBump,
    cityRoadRoughness,
    expresswayRoughness,
    sidewalkBump,
    concreteWall,
    concreteWallBump,
    canalBump,
    buildingFacadeRoughness,
    buildingFacadeBump,
    buildingFacadeEmissive,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
      jokeSigns.forEach((t) => t.dispose());
    },
  };
}

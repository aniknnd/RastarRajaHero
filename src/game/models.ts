import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import {
  BIKE_SPECS,
  JERSEY_SPECS,
  VEHICLE_SPECS,
  type BikeTierId,
  type BikeColor,
  type JerseyId,
  type TrafficLightPhase,
  type VehicleKind,
} from './types';

export interface HeroBikeRig {
  group: THREE.Group;
  leanGroup: THREE.Group;
  riderGroup: THREE.Group;
  frontFork: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  exhaustTip: THREE.Object3D;
  fuelPortTip: THREE.Object3D;
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightLensMat: THREE.MeshStandardMaterial;
  boostFlame: THREE.Mesh;
  applyJersey: (textures: ProceduralTextureSet, jerseyId: JerseyId) => void;
}

export interface TrafficModelRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  halfWidth: number;
  halfLength: number;
  isLarge: boolean;
  lightbarLeftMat?: THREE.MeshStandardMaterial;
  lightbarRightMat?: THREE.MeshStandardMaterial;
}

export interface PoliceHelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  beaconLeftMat: THREE.MeshStandardMaterial;
  beaconRightMat: THREE.MeshStandardMaterial;
}

export interface PoliceArrestSquadRig {
  group: THREE.Group;
  officerA: THREE.Group;
  officerB: THREE.Group;
  leftLegA: THREE.Mesh;
  rightLegA: THREE.Mesh;
  leftLegB: THREE.Mesh;
  rightLegB: THREE.Mesh;
  armsGroupA: THREE.Group;
  armsGroupB: THREE.Group;
  captiveRider: THREE.Group;
  captiveArmL: THREE.Mesh;
  captiveArmR: THREE.Mesh;
  captiveLegL: THREE.Mesh;
  captiveLegR: THREE.Mesh;
}

export interface PedestrianRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  angryBadge: THREE.Mesh;
}

export interface SlapperRig {
  group: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export interface TrafficLightRig {
  group: THREE.Group;
  setPhase: (phase: TrafficLightPhase) => void;
}

export interface ShowroomAttendantRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  saluteIntensity: number;
}

export interface ShowroomStaffInstance {
  rig: ShowroomAttendantRig;
  localX: number;
  localZ: number;
  baseYaw: number;
}

function addContactShadow(parent: THREE.Group, tex: THREE.CanvasTexture, w: number, l: number): void {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.02;
  parent.add(plane);
}

function makeWheel(radius: number, width: number, rimColor = 0xd1d5db): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.28,
    metalness: 0.82,
  });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 14), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 10), rimMat);
  rim.rotation.z = Math.PI / 2;
  wheel.add(rim);

  const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, radius * 1.1, radius * 0.16), rimMat);
  wheel.add(spoke);

  return wheel;
}

function makeSportBikeWheel(outerRadius: number, tubeRadius: number, isFront: boolean): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.86, metalness: 0.06 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.28, metalness: 0.85 });
  const rimStripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.5 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.22, metalness: 0.94 });

  const majorR = outerRadius - tubeRadius;
  const tire = new THREE.Mesh(new THREE.TorusGeometry(majorR, tubeRadius, 12, 24), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(majorR - tubeRadius * 0.6, majorR - tubeRadius * 0.6, tubeRadius * 1.45, 18, 1, true),
    alloyMat
  );
  rimBarrel.rotation.z = Math.PI / 2;
  wheel.add(rimBarrel);

  const rimStripe = new THREE.Mesh(new THREE.TorusGeometry(majorR - tubeRadius * 0.68, 0.012, 8, 24), rimStripeMat);
  rimStripe.rotation.y = Math.PI / 2;
  rimStripe.position.x = tubeRadius * 0.68;
  wheel.add(rimStripe);
  const rimStripeL = rimStripe.clone();
  rimStripeL.position.x = -tubeRadius * 0.68;
  wheel.add(rimStripeL);

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.04, majorR * 0.95, 0.032), alloyMat);
    spoke.position.set(0, Math.cos(angle) * (majorR * 0.45), Math.sin(angle) * (majorR * 0.45));
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, tubeRadius * 2.1, 12), alloyMat);
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(isFront ? 0.16 : 0.13, isFront ? 0.16 : 0.13, 0.016, 18),
    rotorMat
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = isFront ? -0.095 : 0.095;
  wheel.add(rotor);

  return wheel;
}

interface TailoredTorsoOpts {
  height: number;
  chestHalfW: number;
  waistHalfW: number;
  hemHalfW: number;
  chestDepth: number;
  waistDepth: number;
  neckHalfW: number;
  shoulderDrop: number;
  frontNeckScoop: number;
  backNeckScoop: number;
  hemCurve: number;
  tuckInBottom: boolean;
  frontFacesPlusZ: boolean;
}

const JERSEY_NECK_FRAC = 0.38;

function evalTorsoHalfW(v: number, opts: TailoredTorsoOpts): number {
  const { hemHalfW, waistHalfW, chestHalfW } = opts;
  const shoulderHalfW = chestHalfW * 1.02;
  const smooth = (a: number, b: number, t: number) => {
    const s = t * t * (3 - 2 * t);
    return a + (b - a) * s;
  };
  if (v < 0.26) return smooth(hemHalfW, waistHalfW, v / 0.26);
  if (v < 0.64) return smooth(waistHalfW, chestHalfW, (v - 0.26) / 0.38);
  if (v < 0.88) return smooth(chestHalfW, shoulderHalfW, (v - 0.64) / 0.24);
  return smooth(shoulderHalfW, shoulderHalfW * 0.95, (v - 0.88) / 0.12);
}

function evalTorsoTopY(s: number, isFront: boolean, opts: TailoredTorsoOpts): number {
  const absS = Math.abs(s);
  const halfH = opts.height * 0.5;
  const scoop = isFront ? opts.frontNeckScoop : opts.backNeckScoop;
  if (absS <= JERSEY_NECK_FRAC) {
    const tn = absS / JERSEY_NECK_FRAC;
    return halfH - scoop * (1 - tn * tn);
  }
  const ts = (absS - JERSEY_NECK_FRAC) / (1 - JERSEY_NECK_FRAC);
  return halfH - opts.shoulderDrop * Math.pow(ts, 0.92);
}

function evalTorsoBottomY(s: number, opts: TailoredTorsoOpts): number {
  return -opts.height * 0.5 - opts.hemCurve * (1 - s * s);
}

function buildTailoredJerseyTorsoGeometry(opts: TailoredTorsoOpts): THREE.BufferGeometry {
  const ROWS = 20;
  const COLS = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const frontIndices: number[] = [];
  const backIndices: number[] = [];
  const innerIndices: number[] = [];

  const evalDepthScale = (v: number): number => {
    const smooth = (a: number, b: number, t: number) => {
      const s = t * t * (3 - 2 * t);
      return a + (b - a) * s;
    };
    const baseRatio = opts.waistDepth / opts.chestDepth;
    if (v < 0.26) return smooth(opts.tuckInBottom ? baseRatio * 0.78 : baseRatio * 0.92, baseRatio, v / 0.26);
    if (v < 0.68) return smooth(baseRatio, 1.04, (v - 0.26) / 0.42);
    return smooth(1.04, 0.72, (v - 0.68) / 0.32);
  };

  const addPanel = (isFront: boolean): number[][] => {
    const grid: number[][] = [];
    const zSign = isFront ? (opts.frontFacesPlusZ ? 1 : -1) : (opts.frontFacesPlusZ ? -1 : 1);

    for (let r = 0; r <= ROWS; r++) {
      const v = r / ROWS;
      const hw = evalTorsoHalfW(v, opts);
      const dScale = evalDepthScale(v);
      const rowVerts: number[] = [];

      for (let c = 0; c <= COLS; c++) {
        const s = -1 + (2 * c) / COLS;
        const absS = Math.abs(s);
        const x = s * hw;
        const botY = evalTorsoBottomY(s, opts);
        const topY = evalTorsoTopY(s, isFront, opts);
        const y = THREE.MathUtils.lerp(botY, topY, v);

        // Rounded anatomical ribcage/chest cross-section (zero rectangular box corners)
        const sideRound = Math.pow(Math.max(0, 1 - s * s), 0.46);
        let depth = opts.chestDepth * dScale * sideRound;

        // Subtle anatomical pectoral / shoulder-blade / spine & fabric drape detail
        if (isFront) {
          const pecBell = Math.sin(THREE.MathUtils.clamp((v - 0.48) / 0.38, 0, 1) * Math.PI);
          depth += opts.chestDepth * 0.12 * pecBell * Math.exp(-Math.pow(absS - 0.38, 2) * 8);
        } else {
          const backBell = Math.sin(THREE.MathUtils.clamp((v - 0.44) / 0.44, 0, 1) * Math.PI);
          const spineGroove = Math.exp(-s * s * 16);
          const scapula = Math.exp(-Math.pow(absS - 0.42, 2) * 10);
          depth += opts.chestDepth * backBell * (0.09 * scapula - 0.11 * spineGroove);
        }

        if (!opts.tuckInBottom) {
          const drape = Math.pow(1 - v, 2) * Math.sin(s * 9.5) * 0.0045;
          depth += drape;
        }

        // Blend top boundary smoothly: open oval at crew-neck, stitched flat ridge along shoulders
        if (v > 0.82) {
          const tTop = (v - 0.82) / 0.18;
          const sBlend = tTop * tTop * (3 - 2 * tTop);
          const neckOpening =
            absS < JERSEY_NECK_FRAC
              ? opts.chestDepth * 0.52 * Math.sqrt(Math.max(0, 1 - Math.pow(absS / JERSEY_NECK_FRAC, 2)))
              : 0;
          depth = THREE.MathUtils.lerp(depth, neckOpening, sBlend);
        }

        const z = zSign * Math.max(0, depth);
        const idx = positions.length / 3;
        positions.push(x, y, z);

        // Map texture left-to-right cleanly on whichever face viewer looks at
        const u = zSign > 0 ? (s + 1) * 0.5 : (1 - s) * 0.5;
        uvs.push(u, v);
        rowVerts.push(idx);
      }
      grid.push(rowVerts);
    }

    const targetList = isFront ? frontIndices : backIndices;
    const flipWinding = zSign < 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = grid[r][c];
        const b = grid[r][c + 1];
        const d = grid[r + 1][c + 1];
        const e = grid[r + 1][c];
        if (!flipWinding) {
          targetList.push(a, b, d, a, d, e);
        } else {
          targetList.push(a, d, b, a, e, d);
        }
      }
    }
    return grid;
  };

  const frontGrid = addPanel(true);
  const backGrid = addPanel(false);

  // Build dark inner-neck fabric liner inside the crew-neck opening (for realistic 3D collar depth)
  const neckCols: number[] = [];
  for (let c = 0; c <= COLS; c++) {
    const s = -1 + (2 * c) / COLS;
    if (Math.abs(s) <= JERSEY_NECK_FRAC + 0.02) neckCols.push(c);
  }
  if (neckCols.length >= 2) {
    const neckDepthY = opts.height * 0.11;
    const backZSign = opts.frontFacesPlusZ ? -1 : 1;
    const innerTopRow: number[] = [];
    const innerBotRow: number[] = [];
    for (const c of neckCols) {
      const s = -1 + (2 * c) / COLS;
      const hw = evalTorsoHalfW(1, opts);
      const x = s * hw * 0.96;
      const topY = evalTorsoTopY(s, false, opts) - 0.004;
      const tn = Math.min(1, Math.abs(s) / JERSEY_NECK_FRAC);
      const zCurve = backZSign * opts.chestDepth * 0.48 * Math.sqrt(Math.max(0, 1 - tn * tn));
      const iTop = positions.length / 3;
      positions.push(x, topY, zCurve);
      uvs.push((s + 1) * 0.5, 0.95);
      innerTopRow.push(iTop);

      const iBot = positions.length / 3;
      positions.push(x * 0.88, topY - neckDepthY, zCurve * 0.72);
      uvs.push((s + 1) * 0.5, 0.72);
      innerBotRow.push(iBot);
    }
    const faceFront = backZSign < 0; // inner back collar faces +Z when back is -Z
    for (let k = 0; k < innerTopRow.length - 1; k++) {
      const t0 = innerTopRow[k];
      const t1 = innerTopRow[k + 1];
      const b1 = innerBotRow[k + 1];
      const b0 = innerBotRow[k];
      if (faceFront) {
        innerIndices.push(b0, b1, t1, b0, t1, t0);
      } else {
        innerIndices.push(b0, t1, b1, b0, t0, t1);
      }
    }
  }

  // Close bottom hem cleanly on pickup jersey so underside never looks hollow
  if (!opts.tuckInBottom) {
    const fRow = frontGrid[0];
    const bRow = backGrid[0];
    const hemCenterRow: number[] = [];
    for (let c = 0; c <= COLS; c++) {
      const s = -1 + (2 * c) / COLS;
      const hw = evalTorsoHalfW(0, opts);
      const idx = positions.length / 3;
      positions.push(s * hw * 0.92, evalTorsoBottomY(s, opts) + 0.02, 0);
      uvs.push(0.5, 0.05);
      hemCenterRow.push(idx);
    }
    const frontIsPlus = opts.frontFacesPlusZ;
    for (let c = 0; c < COLS; c++) {
      if (frontIsPlus) {
        innerIndices.push(fRow[c], hemCenterRow[c], hemCenterRow[c + 1], fRow[c], hemCenterRow[c + 1], fRow[c + 1]);
        innerIndices.push(bRow[c], hemCenterRow[c + 1], hemCenterRow[c], bRow[c], bRow[c + 1], hemCenterRow[c + 1]);
      } else {
        innerIndices.push(fRow[c], hemCenterRow[c + 1], hemCenterRow[c], fRow[c], fRow[c + 1], hemCenterRow[c + 1]);
        innerIndices.push(bRow[c], hemCenterRow[c], hemCenterRow[c + 1], bRow[c], hemCenterRow[c + 1], bRow[c + 1]);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  const allIndices = [...frontIndices, ...backIndices, ...innerIndices];
  geo.setIndex(allIndices);
  geo.addGroup(0, frontIndices.length, 0);
  geo.addGroup(frontIndices.length, backIndices.length, 1);
  if (innerIndices.length > 0) {
    geo.addGroup(frontIndices.length + backIndices.length, innerIndices.length, 2);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function buildCrewCollarGeometry(opts: TailoredTorsoOpts, tubeRadius: number): THREE.TubeGeometry {
  const hw = evalTorsoHalfW(1, opts);
  const neckHalfX = JERSEY_NECK_FRAC * hw;
  const neckDepthZ = opts.chestDepth * 0.52;
  const pts: THREE.Vector3[] = [];
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const s = cosA * JERSEY_NECK_FRAC;
    const isFront = opts.frontFacesPlusZ ? sinA >= 0 : sinA <= 0;
    const y = evalTorsoTopY(s, isFront, opts) + 0.002;
    pts.push(new THREE.Vector3(cosA * neckHalfX, y, sinA * neckDepthZ));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 36, tubeRadius, 8, true);
}

function buildLoftedSleeveGeometry(
  points: THREE.Vector3[],
  profileAt: (t: number) => { rOut: number; rPerp: number },
  radialSegs: number,
  tubularSegs: number,
  isLeft: boolean,
  capWrist = false
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const outHint = new THREE.Vector3(isLeft ? -1 : 1, 0.35, 0).normalize();
  const ringStarts: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const outAxis = outHint.clone().addScaledVector(tangent, -outHint.dot(tangent));
    if (outAxis.lengthSq() < 1e-5) {
      outAxis.set(isLeft ? -1 : 1, 0, 0);
    } else {
      outAxis.normalize();
    }
    const perpAxis = new THREE.Vector3().crossVectors(tangent, outAxis).normalize();
    const { rOut, rPerp } = profileAt(t);

    ringStarts.push(positions.length / 3);
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const phi = (u - 0.5) * Math.PI * 2; // phi=0 (u=0.5) points along outAxis
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const px = center.x + outAxis.x * rOut * c + perpAxis.x * rPerp * s;
      const py = center.y + outAxis.y * rOut * c + perpAxis.y * rPerp * s;
      const pz = center.z + outAxis.z * rOut * c + perpAxis.z * rPerp * s;
      positions.push(px, py, pz);
      uvs.push(u, 1 - t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    const r0 = ringStarts[i];
    const r1 = ringStarts[i + 1];
    for (let j = 0; j < radialSegs; j++) {
      const a = r0 + j;
      const b = r1 + j;
      const c = r1 + j + 1;
      const d = r0 + j + 1;
      indices.push(a, d, c, a, c, b);
    }
  }

  if (capWrist) {
    const endCenter = curve.getPointAt(1);
    const endTan = curve.getTangentAt(1).normalize();
    const capCenterIdx = positions.length / 3;
    positions.push(
      endCenter.x - endTan.x * 0.015,
      endCenter.y - endTan.y * 0.015,
      endCenter.z - endTan.z * 0.015
    );
    uvs.push(0.5, 0.02);
    const lastRing = ringStarts[tubularSegs];
    for (let j = 0; j < radialSegs; j++) {
      indices.push(lastRing + j, lastRing + j + 1, capCenterIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function buildHeroMotorcycle(
  textures: ProceduralTextureSet,
  bikeId: BikeTierId = 'glamour_125',
  jerseyIdOverride?: JerseyId,
  color: BikeColor = 'black'
): HeroBikeRig {
  const jerseyId: JerseyId = jerseyIdOverride ?? BIKE_SPECS[bikeId].jerseyId;
  // Older saves may still hold the removed 'white' value; fall back to black.
  const paint: BikeColor = color === 'red' || color === 'ash' ? color : 'black';
  const root = new THREE.Group();
  root.scale.setScalar(BIKE_SPECS[bikeId].modelScale);
  addContactShadow(root, textures.contactShadow, 1.65, 3.0);

  const leanGroup = new THREE.Group();
  root.add(leanGroup);

  const isThriller = bikeId === 'thriller_160r';
  const isXtreme160 = bikeId === 'xtreme_160r';
  const isKarizma = bikeId === 'karizma_210';
  const isMidSport = isThriller || isXtreme160;

  const tankTexByColor: Record<BikeColor, THREE.CanvasTexture> = {
    black: isKarizma
      ? textures.heroTankKarizma
      : isThriller
        ? textures.heroTankThriller
        : isXtreme160
          ? textures.heroTankXtreme
          : textures.heroTank,
    red: isKarizma
      ? textures.heroTankKarizmaRed
      : isThriller
        ? textures.heroTankThrillerRed
        : isXtreme160
          ? textures.heroTankXtremeRed
          : textures.heroTankRed,
    ash: isKarizma
      ? textures.heroTankKarizmaAsh
      : isThriller
        ? textures.heroTankThrillerAsh
        : isXtreme160
          ? textures.heroTankXtremeAsh
          : textures.heroTankAsh,
  };
  const tankTex = tankTexByColor[paint];

  // Settings paint toggle: black / red / ash. Each paint also drives the
  // cowl, trim and fork accents so the whole bike changes tone, not just the tank.
  const paintScheme: Record<
    BikeColor,
    { cowl: number; trim: number; accent: number; fork: number }
  > = {
    black: {
      cowl: isKarizma ? 0x09090b : isThriller ? 0xf4f4f5 : isXtreme160 ? 0x18181b : 0x3f3f46,
      trim: isKarizma ? 0xffffff : isThriller ? 0x18181b : isXtreme160 ? 0xffffff : 0xd4d4d8,
      accent: 0xe5e7eb,
      fork: isKarizma ? 0xffffff : isThriller ? 0x18181b : 0xe5e7eb,
    },
    red: {
      cowl: isKarizma ? 0x450a0a : isThriller ? 0xb91c1c : isXtreme160 ? 0x7f1d1d : 0x991b1b,
      trim: 0xffffff,
      accent: 0xffffff,
      fork: 0xdc1e26,
    },
    ash: {
      cowl: isKarizma ? 0x3f3f46 : isThriller ? 0x9ca3af : isXtreme160 ? 0x52525b : 0xa1a1aa,
      trim: 0x27272a,
      accent: 0x27272a,
      fork: 0x71717a,
    },
  };
  const scheme = paintScheme[paint];
  const cowlColor = scheme.cowl;
  const trimAccentColor = scheme.trim;
  const accentSolid = scheme.accent;

  const redPaint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.52,
    clearcoat: 0.96,
    clearcoatRoughness: 0.06,
    map: tankTex,
  });
  const redCowl = new THREE.MeshPhysicalMaterial({
    color: cowlColor,
    roughness: 0.22,
    metalness: 0.45,
    clearcoat: 0.88,
  });
  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.25 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.36, metalness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.95 });
  const goldForkMat = new THREE.MeshStandardMaterial({
    color: scheme.fork,
    roughness: 0.22,
    metalness: 0.88,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88, metalness: 0.04 });
  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const rearRadius = 0.33;
  const frontRadius = 0.33;
  const rearWheel = makeSportBikeWheel(rearRadius, 0.095, false);
  rearWheel.position.set(0, rearRadius, 0.82);
  leanGroup.add(rearWheel);

  const frontWheel = makeSportBikeWheel(frontRadius, 0.075, true);
  frontWheel.position.set(0, frontRadius, -0.82);

  for (const sx of [-0.14, 0.14]) {
    const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.76), gunmetal);
    swingarm.position.set(sx, 0.35, 0.48);
    swingarm.rotation.x = 0.07;
    leanGroup.add(swingarm);

    const shockSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.36, 10), redCowl);
    shockSpring.position.set(sx * 1.1, 0.56, 0.62);
    shockSpring.rotation.x = 0.42;
    leanGroup.add(shockSpring);
  }

  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.42), gunmetal);
  engineBlock.position.set(0, 0.42, 0.02);
  engineBlock.castShadow = true;
  leanGroup.add(engineBlock);

  for (let fy = 0; fy < 4; fy++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.28), chromeMat);
    fin.position.set(0, 0.47 + fy * 0.048, -0.05);
    leanGroup.add(fin);
  }

  const crankcaseL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), chromeMat);
  crankcaseL.rotation.z = Math.PI / 2;
  crankcaseL.position.set(-0.17, 0.34, 0.06);
  leanGroup.add(crankcaseL);
  const crankcaseR = crankcaseL.clone();
  crankcaseR.position.x = 0.17;
  leanGroup.add(crankcaseR);

  for (const sx of [-0.16, 0.16]) {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.085, 0.92), matteBlack);
    spar.position.set(sx, 0.68, -0.02);
    spar.rotation.x = 0.22;
    leanGroup.add(spar);
  }

  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.34, 0.0);
  tankShape.lineTo(0.34, 0.0);
  tankShape.quadraticCurveTo(0.36, 0.18, 0.14, 0.29);
  tankShape.quadraticCurveTo(-0.08, 0.34, -0.3, 0.16);
  tankShape.closePath();

  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  tankGeo.center();
  tankGeo.rotateY(Math.PI / 2);

  const tank = new THREE.Mesh(tankGeo, redPaint);
  tank.position.set(0, 0.85, -0.18);
  tank.castShadow = true;
  leanGroup.add(tank);

  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 12), chromeMat);
  fuelCap.position.set(0, 1.02, -0.2);
  leanGroup.add(fuelCap);

  const fuelPortTip = new THREE.Object3D();
  fuelPortTip.position.set(0, 1.05, -0.2);
  leanGroup.add(fuelPortTip);

  for (const sx of [-0.21, 0.21]) {
    const shroud = new THREE.Mesh(
      new THREE.BoxGeometry(isKarizma ? 0.08 : 0.055, isKarizma ? 0.34 : isMidSport ? 0.28 : 0.24, isKarizma ? 0.62 : 0.36),
      isThriller ? new THREE.MeshPhysicalMaterial({ color: accentSolid, roughness: 0.24, metalness: 0.35, clearcoat: 0.85 }) : redCowl
    );
    shroud.position.set(sx, isKarizma ? 0.74 : 0.78, -0.34);
    shroud.rotation.x = 0.24;
    shroud.rotation.y = sx > 0 ? -0.15 : 0.15;
    leanGroup.add(shroud);
  }

  // Tier 2 / Tier 3 sculpted belly pan & aerodynamic lower fairings
  if (isMidSport || isKarizma) {
    const bellyPan = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.56),
      isKarizma ? matteBlack : isThriller ? new THREE.MeshPhysicalMaterial({ color: accentSolid, roughness: 0.28, metalness: 0.3 }) : redCowl
    );
    bellyPan.position.set(0, 0.25, -0.06);
    bellyPan.rotation.x = -0.14;
    leanGroup.add(bellyPan);
  }

  if (isKarizma) {
    // Karizma XMR 210cc full-faired sport wings, black stealth louvers, & front ram guard
    for (const sx of [-0.245, 0.245]) {
      const sideFairing = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.7), redCowl);
      sideFairing.position.set(sx, 0.58, -0.42);
      sideFairing.rotation.x = 0.14;
      leanGroup.add(sideFairing);

      const blackStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.085, 0.64),
        new THREE.MeshStandardMaterial({ color: trimAccentColor, roughness: 0.35, metalness: 0.45 })
      );
      blackStripe.position.set(sx, 0.64, -0.42);
      blackStripe.rotation.x = 0.14;
      leanGroup.add(blackStripe);

      const upperWing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.36), matteBlack);
      upperWing.position.set(sx * 0.96, 0.86, -0.58);
      upperWing.rotation.x = 0.28;
      leanGroup.add(upperWing);
    }

    const noseCowl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.34), redCowl);
    noseCowl.position.set(0, 0.9, -0.74);
    noseCowl.rotation.x = 0.34;
    leanGroup.add(noseCowl);

    const ramBar = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 8, 16, Math.PI),
      goldForkMat
    );
    ramBar.rotation.x = Math.PI / 2;
    ramBar.rotation.z = Math.PI;
    ramBar.position.set(0, 0.52, -0.92);
    leanGroup.add(ramBar);
  }

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.42, 0.0);
  seatShape.lineTo(0.42, 0.02);
  seatShape.lineTo(0.4, 0.15);
  seatShape.lineTo(0.06, 0.16);
  seatShape.quadraticCurveTo(-0.08, 0.08, -0.4, 0.09);
  seatShape.closePath();

  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  seatGeo.center();
  seatGeo.rotateY(Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, seatMat);
  seat.position.set(0, 0.8, 0.44);
  seat.castShadow = true;
  leanGroup.add(seat);

  const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.44), redCowl);
  tailCowl.position.set(0, 0.84, 0.8);
  tailCowl.rotation.x = -0.18;
  leanGroup.add(tailCowl);

  const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 12, Math.PI), gunmetal);
  grabRail.rotation.x = Math.PI / 2 - 0.18;
  grabRail.position.set(0, 0.91, 0.94);
  leanGroup.add(grabRail);

  const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.34), matteBlack);
  rearFender.position.set(0, 0.65, 0.98);
  rearFender.rotation.x = -0.78;
  leanGroup.add(rearFender);

  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.07), brakeLightMat);
  tailLight.position.set(0, 0.84, 1.01);
  leanGroup.add(tailLight);

  // Number plate on the rear fender
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256;
  plateCanvas.height = 64;
  const pctx = plateCanvas.getContext('2d');
  if (pctx) {
    pctx.fillStyle = '#f8fafc';
    pctx.fillRect(0, 0, plateCanvas.width, plateCanvas.height);
    pctx.strokeStyle = '#0f172a';
    pctx.lineWidth = 4;
    pctx.strokeRect(2, 2, plateCanvas.width - 4, plateCanvas.height - 4);
    pctx.fillStyle = '#0f172a';
    pctx.font = 'bold 26px sans-serif';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.fillText('ঢাকা মেট্রো ঃ ০০০', plateCanvas.width / 2, plateCanvas.height / 2);
  }
  const plateTex = new THREE.CanvasTexture(plateCanvas);
  plateTex.anisotropy = 4;
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.065), plateMat);
  plate.position.set(0, 0.78, 1.02);
  plate.rotation.x = -0.35;
  leanGroup.add(plate);

  const exhaustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.44, -0.18),
    new THREE.Vector3(0.21, 0.26, 0.04),
    new THREE.Vector3(0.24, 0.3, 0.38),
    new THREE.Vector3(0.25, 0.48, 0.88),
  ]);
  const exhaustHeader = new THREE.Mesh(new THREE.TubeGeometry(exhaustCurve, 16, 0.032, 8, false), chromeMat);
  exhaustHeader.castShadow = true;
  leanGroup.add(exhaustHeader);

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.56, 12), gunmetal);
  muffler.rotation.x = Math.PI / 2 - 0.28;
  muffler.position.set(0.25, 0.46, 0.78);
  muffler.castShadow = true;
  leanGroup.add(muffler);

  const mufflerShield = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.42), chromeMat);
  mufflerShield.rotation.x = -0.28;
  mufflerShield.position.set(0.31, 0.46, 0.78);
  leanGroup.add(mufflerShield);

  if (isMidSport || isKarizma) {
    // Left twin sport exhaust cannon for upgraded Hero bikes
    const mufflerL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.54, 12), gunmetal);
    mufflerL.rotation.x = Math.PI / 2 - 0.28;
    mufflerL.position.set(-0.25, 0.46, 0.78);
    mufflerL.castShadow = true;
    const shieldL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.4), isKarizma ? goldForkMat : chromeMat);
    shieldL.rotation.x = -0.28;
    shieldL.position.set(-0.31, 0.46, 0.78);
    leanGroup.add(mufflerL, shieldL);
  }

  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(0.25, 0.55, 1.06);
  leanGroup.add(exhaustTip);

  const flameMat = new THREE.MeshBasicMaterial({
    color: isKarizma ? 0xfacc15 : isThriller ? 0xa3e635 : isXtreme160 ? 0xfb7185 : 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const boostFlame = new THREE.Mesh(new THREE.ConeGeometry(isKarizma ? 0.12 : 0.09, isKarizma ? 0.78 : 0.62, 10), flameMat);
  boostFlame.rotation.x = Math.PI / 2;
  boostFlame.position.set(0.25, 0.57, 1.32);
  boostFlame.visible = false;
  leanGroup.add(boostFlame);

  const frontFork = new THREE.Group();
  leanGroup.add(frontFork);
  frontFork.add(frontWheel);

  for (const sx of [-0.115, 0.115]) {
    const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.48, 8), gunmetal);
    lowerLeg.position.set(sx, 0.52, -0.74);
    lowerLeg.rotation.x = 0.34;
    frontFork.add(lowerLeg);

    const upperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 8), goldForkMat);
    upperTube.position.set(sx, 0.83, -0.61);
    upperTube.rotation.x = 0.34;
    frontFork.add(upperTube);
  }

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.09), redCowl);
  caliper.position.set(-0.11, 0.42, -0.69);
  frontFork.add(caliper);

  const fender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.48), redCowl);
  fender.position.set(0, 0.68, -0.8);
  fender.rotation.x = 0.2;
  frontFork.add(fender);

  const cowl = new THREE.Mesh(new THREE.BoxGeometry(isKarizma ? 0.33 : 0.28, 0.24, 0.26), redCowl);
  cowl.position.set(0, 0.94, -0.7);
  cowl.rotation.x = 0.28;
  frontFork.add(cowl);

  const windscreen = new THREE.Mesh(
    new THREE.BoxGeometry(isKarizma ? 0.34 : 0.24, isKarizma ? 0.32 : 0.2, 0.04),
    tintedGlassMat
  );
  windscreen.position.set(0, isKarizma ? 1.15 : 1.1, -0.64);
  windscreen.rotation.x = -0.65;
  frontFork.add(windscreen);

  const headlightBezel = new THREE.Mesh(
    new THREE.BoxGeometry(isKarizma ? 0.31 : 0.23, 0.155, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x0b0f16, roughness: 0.28, metalness: 0.72 })
  );
  headlightBezel.position.set(0, 0.93, -0.805);
  headlightBezel.rotation.x = 0.2;
  frontFork.add(headlightBezel);

  const headlightLensMat = new THREE.MeshStandardMaterial({
    color: isKarizma ? 0xfef9c3 : isMidSport ? 0xfff8eb : 0xfff4d6,
    emissive: isKarizma ? 0xfef08a : isMidSport ? 0xffefd2 : 0xffe4a8,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.12,
  });
  const headlightLens = new THREE.Mesh(
    new THREE.BoxGeometry(isKarizma ? 0.25 : 0.18, 0.105, 0.035),
    headlightLensMat
  );
  headlightLens.position.set(0, 0.93, -0.825);
  headlightLens.rotation.x = 0.2;
  frontFork.add(headlightLens);

  const drlBar = new THREE.Mesh(
    new THREE.BoxGeometry(isKarizma ? 0.29 : 0.21, 0.02, 0.03),
    headlightLensMat
  );
  drlBar.position.set(0, 1.0, -0.81);
  drlBar.rotation.x = 0.2;
  frontFork.add(drlBar);

  const blinkerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 });
  for (const sx of [-0.18, 0.18]) {
    const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), blinkerMat);
    blinker.position.set(sx, 0.97, -0.68);
    frontFork.add(blinker);
  }

  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), matteBlack);
  dash.position.set(0, 1.05, -0.58);
  dash.rotation.x = -0.55;
  frontFork.add(dash);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8), gunmetal);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.04, -0.52);
  frontFork.add(handlebar);

  for (const sx of [-0.32, 0.32]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.14, 8), seatMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 1.04, -0.52);
    frontFork.add(grip);

    const mirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), matteBlack);
    mirrorStalk.position.set(sx * 0.92, 1.13, -0.53);
    mirrorStalk.rotation.z = sx > 0 ? -0.35 : 0.35;
    frontFork.add(mirrorStalk);

    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), matteBlack);
    mirrorHead.position.set(sx * 1.1, 1.21, -0.53);
    frontFork.add(mirrorHead);
  }

  // Rider (Sculpted forward-leaning athletic upper body wearing faithful Hero Motorsport Jersey!)
  const riderGroup = new THREE.Group();
  leanGroup.add(riderGroup);

  const initJerseySpec = JERSEY_SPECS[jerseyId];
  const initJerseyTex = textures.riderJerseys[jerseyId];

  const torsoFrontMat = new THREE.MeshStandardMaterial({
    map: initJerseyTex.front,
    roughness: 0.66,
    metalness: 0.04,
    emissive: 0xffffff,
    emissiveMap: initJerseyTex.front,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const torsoBackMat = new THREE.MeshStandardMaterial({
    map: initJerseyTex.back,
    roughness: 0.66,
    metalness: 0.04,
    emissive: 0xffffff,
    emissiveMap: initJerseyTex.back,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const innerNeckMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: initJerseySpec.collarHex,
    roughness: 0.64,
  });
  const leftSleeveMat = new THREE.MeshStandardMaterial({
    map: initJerseyTex.leftSleeve,
    roughness: 0.66,
    metalness: 0.04,
    emissive: 0xffffff,
    emissiveMap: initJerseyTex.leftSleeve,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const rightSleeveMat = new THREE.MeshStandardMaterial({
    map: initJerseyTex.rightSleeve,
    roughness: 0.66,
    metalness: 0.04,
    emissive: 0xffffff,
    emissiveMap: initJerseyTex.rightSleeve,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: isKarizma ? 0xecc914 : isThriller ? 0xb6da2a : isXtreme160 ? 0xdc1e26 : 0x27272a,
    roughness: 0.15,
    metalness: 0.45,
    clearcoat: 0.94,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x09090b, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });

  const riderTorsoOpts: TailoredTorsoOpts = {
    height: 0.56,
    chestHalfW: 0.212,
    waistHalfW: 0.156,
    hemHalfW: 0.144,
    chestDepth: 0.126,
    waistDepth: 0.092,
    neckHalfW: 0.084,
    shoulderDrop: 0.046,
    frontNeckScoop: 0.046,
    backNeckScoop: 0.016,
    hemCurve: 0.014,
    tuckInBottom: true,
    frontFacesPlusZ: false, // Bike faces -Z, chase camera views rider's back (+Z)
  };
  const torsoGeo = buildTailoredJerseyTorsoGeometry(riderTorsoOpts);
  const torso = new THREE.Mesh(torsoGeo, [torsoFrontMat, torsoBackMat, innerNeckMat]);
  torso.position.set(0, 1.15, 0.16);
  torso.rotation.x = -0.44; // Negative X rotates +Y forward toward -Z over the fuel tank!
  torso.castShadow = true;
  riderGroup.add(torso);

  // Ribbed crew-neck collar mounted directly on torso so it tilts seamlessly with the chest
  const collarRing = new THREE.Mesh(buildCrewCollarGeometry(riderTorsoOpts, 0.022), collarMat);
  torso.add(collarRing);

  // Neck + full-face helmet properly aligned above forward-tilted collar
  const neckMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.78 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.076, 0.11, 12), neckMat);
  neck.position.set(0, 1.44, 0.018);
  neck.rotation.x = -0.32;
  riderGroup.add(neck);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 12), helmetMat);
  helmet.position.set(0, 1.535, -0.04);
  helmet.castShadow = true;
  riderGroup.add(helmet);

  const chinBar = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.105, 0.175), helmetMat);
  chinBar.position.set(0, 1.455, -0.105);
  riderGroup.add(chinBar);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.095, 0.135), visorMat);
  visor.position.set(0, 1.535, -0.145);
  riderGroup.add(visor);

  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });

  // Pelvis/hip denim base cleanly beneath the tucked jersey waist on the motorcycle seat
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), legMat);
  pelvis.position.set(0, 0.835, 0.29);
  pelvis.rotation.x = -0.16;
  riderGroup.add(pelvis);

  for (const sx of [-1, 1]) {
    const isLeft = sx < 0;
    const armPoints = [
      new THREE.Vector3(sx * 0.178, 1.305, 0.082), // anchored inside sloped shoulder armhole
      new THREE.Vector3(sx * 0.268, 1.235, -0.045), // deltoid sweep
      new THREE.Vector3(sx * 0.296, 1.135, -0.225), // natural bent elbow
      new THREE.Vector3(sx * 0.315, 1.045, -0.475), // wrist cuff meeting riding glove
    ];

    const sleeveGeo = buildLoftedSleeveGeometry(
      armPoints,
      (t) => {
        if (t < 0.25) {
          const k = t / 0.25;
          return { rOut: THREE.MathUtils.lerp(0.088, 0.066, k), rPerp: THREE.MathUtils.lerp(0.072, 0.058, k) };
        }
        if (t < 0.65) {
          const k = (t - 0.25) / 0.4;
          return { rOut: THREE.MathUtils.lerp(0.066, 0.055, k), rPerp: THREE.MathUtils.lerp(0.058, 0.051, k) };
        }
        const k = (t - 0.65) / 0.35;
        return { rOut: THREE.MathUtils.lerp(0.055, 0.043, k), rPerp: THREE.MathUtils.lerp(0.051, 0.039, k) };
      },
      12,
      16,
      isLeft,
      false
    );

    const sleeveMesh = new THREE.Mesh(sleeveGeo, isLeft ? leftSleeveMat : rightSleeveMat);
    sleeveMesh.castShadow = true;
    riderGroup.add(sleeveMesh);

    // Riding glove gripping handlebar
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.06, 0.095), gloveMat);
    glove.position.set(sx * 0.32, 1.045, -0.52);
    glove.rotation.x = 0.25;
    riderGroup.add(glove);

    // Thigh from hip (+Z) down forward to fuel-tank knee pocket (-Z)
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.35, 0.145), legMat);
    thigh.position.set(sx * 0.195, 0.785, 0.17);
    thigh.rotation.x = 0.72;
    riderGroup.add(thigh);

    // Shin from knee down to footpeg boot
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.34, 0.125), legMat);
    shin.position.set(sx * 0.205, 0.52, 0.085);
    shin.rotation.x = -0.22;
    riderGroup.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.088, 0.215), bootMat);
    boot.position.set(sx * 0.205, 0.36, 0.09);
    riderGroup.add(boot);
  }

  const applyJersey = (texSet: ProceduralTextureSet, nextJerseyId: JerseyId): void => {
    const nextSpec = JERSEY_SPECS[nextJerseyId];
    const nextTex = texSet.riderJerseys[nextJerseyId];
    torsoFrontMat.map = nextTex.front;
    torsoFrontMat.emissiveMap = nextTex.front;
    torsoFrontMat.needsUpdate = true;
    torsoBackMat.map = nextTex.back;
    torsoBackMat.emissiveMap = nextTex.back;
    torsoBackMat.needsUpdate = true;
    leftSleeveMat.map = nextTex.leftSleeve;
    leftSleeveMat.emissiveMap = nextTex.leftSleeve;
    leftSleeveMat.needsUpdate = true;
    rightSleeveMat.map = nextTex.rightSleeve;
    rightSleeveMat.emissiveMap = nextTex.rightSleeve;
    rightSleeveMat.needsUpdate = true;
    collarMat.color.set(nextSpec.collarHex);
  };

  return {
    group: root,
    leanGroup,
    riderGroup,
    frontFork,
    frontWheel,
    rearWheel,
    exhaustTip,
    fuelPortTip,
    brakeLightMat,
    headlightLensMat,
    boostFlame,
    applyJersey,
  };
}

export function buildMetroRailViaductSegment(
  textures: ProceduralTextureSet,
  blockLen: number,
  hasIntersection: boolean,
  blockIdx = 0
): THREE.Group {
  const metro = new THREE.Group();

  // বৈশাখী মেলার রংতুলি — the whole viaduct structure is hand-painted in
  // festive Boishakhi-Mela / rickshaw-art colours. Each city block gets a
  // different mix, and the two piers inside a block never match.
  const BOISHAKHI_PALETTE = [
    0xdc2626, // লাল — Boishakhi crimson
    0xf59e0b, // সরিষা হলুদ — marigold yellow
    0x059669, // ধান-সবুজ — paddy emerald
    0x0ea5e9, // আকাশি — monsoon sky blue
    0xf97316, // কমলা — tangerine
    0xec4899, // রিকশা গোলাপি — rickshaw pink
    0x7c3aed, // জাম — festival purple
    0x0d9488, // টিয়া — teal
  ];
  const pal = (offset: number) =>
    BOISHAKHI_PALETTE[((blockIdx + offset) % BOISHAKHI_PALETTE.length + BOISHAKHI_PALETTE.length) % BOISHAKHI_PALETTE.length];
  const paintMat = (offset: number): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      color: pal(offset),
      map: textures.concreteWall,
      bumpMap: textures.concreteWallBump,
      bumpScale: 0.035,
      roughness: 0.64,
      metalness: 0.05,
    });

  // Warm cream deck + deep teal pier bases keep the riot of colour grounded.
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    map: textures.concreteWall,
    bumpMap: textures.concreteWallBump,
    bumpScale: 0.03,
    roughness: 0.72,
  });
  const girderMat = paintMat(0);
  const deckMat = creamMat;
  const parapetMat = paintMat(1);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x115e59,
    map: textures.concreteWall,
    bumpMap: textures.concreteWallBump,
    bumpScale: 0.035,
    roughness: 0.78,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.85, roughness: 0.28 });
  const bannerMat = new THREE.MeshBasicMaterial({ map: textures.metroBanner });
  const pillarSignMat = new THREE.MeshBasicMaterial({ map: textures.pillarSign });

  const girderBottom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, blockLen), girderMat);
  girderBottom.position.set(0, 6.45, 0);
  girderBottom.castShadow = true;
  girderBottom.receiveShadow = true;
  metro.add(girderBottom);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, blockLen), deckMat);
  deck.position.set(0, 7.12, 0);
  deck.castShadow = true;
  metro.add(deck);

  for (const sx of [-3.05, 3.05]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, blockLen), parapetMat);
    parapet.position.set(sx, 7.65, 0);
    metro.add(parapet);
  }

  for (const rx of [-1.45, 1.45]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, blockLen), railSteelMat);
    rail.position.set(rx, 7.42, 0);
    metro.add(rail);
  }

  for (const sx of [-3.22, 3.22]) {
    const sideBanner = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.2), bannerMat);
    sideBanner.position.set(sx, 7.15, 0);
    sideBanner.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    metro.add(sideBanner);
  }

  if (!hasIntersection) {
    const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.35), bannerMat);
    frontBanner.position.set(0, 5.35, 14);
    metro.add(frontBanner);

    const backBanner = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.35), bannerMat);
    backBanner.position.set(0, 5.35, 13.9);
    backBanner.rotation.y = Math.PI;
    metro.add(backBanner);
  }

  const pierOffsets = hasIntersection ? [-28, 28] : [-24, 16];
  for (let pierIdx = 0; pierIdx < pierOffsets.length; pierIdx++) {
    const pz = pierOffsets[pierIdx];
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 2.4), baseMat);
    base.position.set(0, 0.3, pz);
    metro.add(base);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 5.4, 10), paintMat(2 + pierIdx * 2));
    column.position.set(0, 3.0, pz);
    column.castShadow = true;
    metro.add(column);

    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.75, 1.8), creamMat);
    pierCap.position.set(0, 5.85, pz);
    pierCap.castShadow = true;
    metro.add(pierCap);

    // Eye-level Bangla / Nitol-Niloy Pillar Sign on pier faces!
    const pSignL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.25), pillarSignMat);
    pSignL.position.set(-0.76, 2.05, pz);
    const pSignR = pSignL.clone();
    pSignR.position.x = 0.76;
    const pSignF = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 0.08), pillarSignMat);
    pSignF.position.set(0, 2.05, pz + 0.76);
    metro.add(pSignL, pSignR, pSignF);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), railSteelMat);
  mast.position.set(0, 8.9, -12);
  metro.add(mast);

  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.12), railSteelMat);
  crossArm.position.set(0, 10.2, -12);
  metro.add(crossArm);

  return metro;
}

export function buildMetroTrain(textures: ProceduralTextureSet): THREE.Group {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: textures.metroTrainSide,
    roughness: 0.25,
    metalness: 0.25,
    clearcoat: 0.8,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const frontGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.8 });

  for (let i = 0; i < 4; i++) {
    const carZ = (i - 1.5) * 14.8;
    const car = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.75, 13.8), bodyMat);
    car.position.set(0, 1.55, carZ);
    car.castShadow = true;
    train.add(car);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.28, 13.6), roofMat);
    roof.position.set(0, 3.02, carZ);
    train.add(roof);
  }

  for (const endSign of [-1, 1]) {
    const endZ = endSign * 29.2;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.15), frontGlassMat);
    windshield.position.set(0, 2.05, endZ);
    train.add(windshield);

    for (const hx of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.15), headMat);
      hl.position.set(hx, 0.95, endZ);
      train.add(hl);
    }
  }

  return train;
}

const RANDOM_TINTS = [0xf8fafc, 0x94a3b8, 0x0284c7, 0xd97706, 0x334155, 0x0d9488, 0xb91c1c, 0x4338ca];

export function buildTrafficVehicle(
  kind: VehicleKind,
  textures: ProceduralTextureSet,
  variantIdx = 0
): TrafficModelRig {
  const spec = VEHICLE_SPECS[kind];
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const tintHex = spec.canTint ? RANDOM_TINTS[variantIdx % RANDOM_TINTS.length] : 0xffffff;
  const isLarge = spec.tier === 'large';

  // === SMALL TIER ===
  if (kind === 'cycle') {
    addContactShadow(group, textures.contactShadow, 0.9, 2.0);
    const frameMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.32, metalness: 0.65 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
    const shirtColors = [0x0284c7, 0xd97706, 0x059669, 0xe11d48];
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColors[variantIdx % shirtColors.length], roughness: 0.75 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb47b56, roughness: 0.75 });

    const makeCycleWheel = () => {
      const w = new THREE.Group();
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.038, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
      );
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      w.add(tire);
      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.6, 0.015), chromeMat);
        spoke.rotation.x = (s / 4) * Math.PI;
        w.add(spoke);
      }
      return w;
    };

    const wF = makeCycleWheel();
    wF.position.set(0, 0.35, -0.62);
    const wR = makeCycleWheel();
    wR.position.set(0, 0.35, 0.62);
    group.add(wF, wR);
    wheels.push(wF, wR);

    // Diamond bicycle frame + fork + handlebars + basket + rear rack
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 6), frameMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(0, 0.78, -0.05);
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), frameMat);
    seatPost.position.set(0, 0.62, 0.25);
    seatPost.rotation.x = -0.22;
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.68, 6), frameMat);
    fork.position.set(0, 0.66, -0.5);
    fork.rotation.x = 0.28;
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 6), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.98, -0.44);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.42), chromeMat);
    carrier.position.set(0, 0.72, 0.58);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    basket.position.set(0, 0.84, -0.58);
    const tailReflector = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 })
    );
    tailReflector.position.set(0, 0.71, 0.8);
    group.add(topBar, seatPost, fork, handlebar, carrier, basket, tailReflector);

    // Cyclist
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.22), shirtMat);
    torso.position.set(0, 1.12, 0.04);
    torso.rotation.x = 0.36;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skinMat);
    head.position.set(0, 1.46, -0.1);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfacc15 })
    );
    cap.position.set(0, 1.48, -0.1);
    group.add(torso, head, cap);

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'rickshaw') {
    addContactShadow(group, textures.contactShadow, 1.45, 2.6);
    const hoodColors = [0xdc2626, 0x2563eb, 0x059669, 0xd97706];
    const hoodMat = new THREE.MeshStandardMaterial({ color: hoodColors[variantIdx % hoodColors.length], roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.5, metalness: 0.6 });
    const backArtMat = new THREE.MeshBasicMaterial({
      map: textures.rickshawBacks[variantIdx % textures.rickshawBacks.length],
    });

    const wF = makeWheel(0.28, 0.07, 0xd1d5db);
    wF.position.set(0, 0.28, -0.92);
    const wRL = makeWheel(0.28, 0.07, 0xd1d5db);
    wRL.position.set(-0.56, 0.28, 0.56);
    const wRR = makeWheel(0.28, 0.07, 0xd1d5db);
    wRR.position.set(0.56, 0.28, 0.56);
    group.add(wF, wRL, wRR);
    wheels.push(wF, wRL, wRR);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.16), metalMat);
    deck.position.set(0, 0.48, 0.5);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.98, 1.0), hoodMat);
    hood.position.set(0, 1.12, 0.56);
    hood.castShadow = true;
    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 1.04), trimMat);
    canopyTrim.position.set(0, 1.62, 0.56);

    // Prominent Dhaka Rickshaw Back Art Sign ("বৌয়ের দোয়া পরিবহন"!) facing +Z rear traffic
    const backArt = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.72, 0.06), backArtMat);
    backArt.position.set(0, 1.14, 1.07);

    const lowerArt = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.32, 0.06), trimMat);
    lowerArt.position.set(0, 0.52, 1.09);

    const puller = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.54, 0.22),
      new THREE.MeshStandardMaterial({ color: variantIdx % 2 === 0 ? 0x0d9488 : 0xe11d48 })
    );
    puller.position.set(0, 1.02, -0.45);
    puller.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb47b56 }));
    head.position.set(0, 1.38, -0.52);
    group.add(deck, hood, canopyTrim, backArt, lowerArt, puller, head);

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'vangari') {
    addContactShadow(group, textures.contactShadow, 1.5, 2.7);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.55 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.75 });
    const backMat = new THREE.MeshBasicMaterial({ map: textures.vangariBack });

    const wF = makeWheel(0.26, 0.07);
    wF.position.set(0, 0.26, -0.95);
    const wRL = makeWheel(0.28, 0.08);
    wRL.position.set(-0.6, 0.28, 0.6);
    const wRR = makeWheel(0.28, 0.08);
    wRR.position.set(0.6, 0.28, 0.6);
    group.add(wF, wRL, wRR);
    wheels.push(wF, wRL, wRR);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.2, 1.48), woodMat);
    bed.position.set(0, 0.48, 0.55);
    bed.castShadow = true;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 1.05), cargoMat);
    crate.position.set(0, 0.85, 0.55);
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.48, 0.06), backMat);
    backPlate.position.set(0, 0.74, 1.29);
    const driver = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.22), metalMat);
    driver.position.set(0, 0.98, -0.5);
    group.add(bed, crate, backPlate, driver);

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'cng') {
    addContactShadow(group, textures.contactShadow, 1.6, 2.5);
    const cngGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.36, metalness: 0.24 });
    const hoodYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.68, metalness: 0.08 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.3 });
    const backArtMat = new THREE.MeshBasicMaterial({
      map: textures.cngBacks[variantIdx % textures.cngBacks.length],
    });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.64, 2.04), cngGreen);
    body.position.set(0, 0.54, 0);
    body.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 0.54), cngGreen);
    nose.position.set(0, 0.52, -0.98);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.62, 1.72), hoodYellow);
    roof.position.set(0, 1.15, 0.1);
    roof.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.08), glassMat);
    windshield.position.set(0, 1.05, -0.76);

    // Prominent CNG Rear Bumper Plate ("ভাই ভাই পরিবহন"!) facing +Z rear traffic
    const backSign = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.56, 0.06), backArtMat);
    backSign.position.set(0, 0.68, 1.04);

    for (const tx of [-0.46, 0.46]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), tailMat);
      tl.position.set(tx, 0.42, 1.04);
      group.add(tl);
    }
    group.add(body, nose, roof, windshield, backSign);

    const wF = makeWheel(0.22, 0.13);
    wF.position.set(0, 0.22, -0.96);
    const wRL = makeWheel(0.22, 0.14);
    wRL.position.set(-0.62, 0.22, 0.66);
    const wRR = makeWheel(0.22, 0.14);
    wRR.position.set(0.62, 0.22, 0.66);
    group.add(wF, wRL, wRR);
    wheels.push(wF, wRL, wRR);

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'biker') {
    addContactShadow(group, textures.contactShadow, 1.0, 2.0);
    const paint = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.3, metalness: 0.45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });

    const wF = makeWheel(0.27, 0.11);
    wF.position.set(0, 0.27, -0.66);
    const wR = makeWheel(0.27, 0.13);
    wR.position.set(0, 0.27, 0.66);
    group.add(wF, wR);
    wheels.push(wF, wR);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1.24), paint);
    body.position.set(0, 0.62, 0);
    body.castShadow = true;
    const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.22), dark);
    riderBody.position.set(0, 1.04, 0.08);
    riderBody.rotation.x = 0.28;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf3f4f6 }));
    helmet.position.set(0, 1.36, -0.02);
    group.add(body, riderBody, helmet);

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  // === MEDIUM CARS, TAXI, SPORT, MUSCLE, PICKUP, LEGUNA, SERVICE VANS ===
  if (
    kind === 'hatchback' ||
    kind === 'car' ||
    kind === 'taxi' ||
    kind === 'sport' ||
    kind === 'muscle'
  ) {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.4, len + 0.5);

    const bodyColor =
      kind === 'taxi' ? 0xfacc15 : kind === 'sport' ? 0xe11d48 : kind === 'muscle' ? 0xf97316 : tintHex;
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      roughness: 0.24,
      metalness: 0.5,
      clearcoat: 0.85,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.65 });

    const chassisH = kind === 'sport' ? 0.5 : 0.58;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(wid, chassisH, len), bodyMat);
    chassis.position.set(0, 0.5, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const cabinLen = kind === 'hatchback' ? len * 0.62 : len * 0.5;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.84, 0.48, cabinLen), glassMat);
    cabin.position.set(0, 0.98, kind === 'hatchback' ? 0.25 : 0.1);
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.8, 0.08, cabinLen * 0.86), bodyMat);
    roof.position.set(0, 1.24, kind === 'hatchback' ? 0.25 : 0.1);
    group.add(roof);

    if (kind === 'taxi') {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.26), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      sign.position.set(0, 1.36, 0.1);
      group.add(sign);
    } else if (kind === 'sport') {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.92, 0.07, 0.24), glassMat);
      spoiler.position.set(0, 0.92, len * 0.45);
      group.add(spoiler);
    } else if (kind === 'muscle') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.72), glassMat);
      scoop.position.set(0, 0.84, -len * 0.26);
      group.add(scoop);
    }

    const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.0 });
    for (const sx of [-wid * 0.34, wid * 0.34]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), headMat);
      h.position.set(sx, 0.54, -len / 2 - 0.02);
      group.add(h);
    }

    const wz = len * 0.32;
    const wx = wid * 0.46;
    for (const [px, pz] of [
      [-wx, -wz],
      [wx, -wz],
      [-wx, wz],
      [wx, wz],
    ]) {
      const w = makeWheel(0.29, 0.2);
      w.position.set(px, 0.29, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'suv_prado') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.5, len + 0.5);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: variantIdx % 2 === 0 ? 0xf8fafc : 0x0f172a,
      roughness: 0.2,
      metalness: 0.48,
      clearcoat: 0.9,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.74, len), bodyMat);
    chassis.position.set(0, 0.66, 0);
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.9, 0.62, len * 0.68), glassMat);
    cabin.position.set(0, 1.32, 0.25);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, 0.12, len * 0.66), bodyMat);
    roof.position.set(0, 1.66, 0.25);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.68, 0.36, 0.08), chromeMat);
    grille.position.set(0, 0.68, -len / 2 - 0.02);
    const spareWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 })
    );
    spareWheel.rotation.x = Math.PI / 2;
    spareWheel.position.set(0, 0.92, len / 2 + 0.1);
    group.add(chassis, cabin, roof, grille, spareWheel);

    for (const [px, pz] of [
      [-wid * 0.46, -len * 0.32],
      [wid * 0.46, -len * 0.32],
      [-wid * 0.46, len * 0.32],
      [wid * 0.46, len * 0.32],
    ]) {
      const w = makeWheel(0.37, 0.24, 0xd1d5db);
      w.position.set(px, 0.37, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (kind === 'pickup') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.4, len + 0.5);
    const bodyMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.34, metalness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.62, len), bodyMat);
    base.position.set(0, 0.56, 0);
    base.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, 0.66, 1.5), bodyMat);
    cab.position.set(0, 1.15, -0.65);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, 0.45, 0.1), glassMat);
    glass.position.set(0, 1.2, -1.4);
    group.add(base, cab, glass);

    for (const [px, pz] of [
      [-0.78, -1.3],
      [0.78, -1.3],
      [-0.78, 1.3],
      [0.78, 1.3],
    ]) {
      const w = makeWheel(0.34, 0.22);
      w.position.set(px, 0.34, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge };
  }

  if (
    kind === 'leguna' ||
    kind === 'van' ||
    kind === 'police' ||
    kind === 'ambulance' ||
    kind === 'rab'
  ) {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.4, len + 0.5);

    const liveryTex =
      kind === 'police'
        ? textures.policeLivery
        : kind === 'rab'
          ? textures.rabLivery
          : kind === 'ambulance'
            ? textures.ambulanceLivery
            : kind === 'leguna'
              ? textures.legunaLivery
              : null;

    const bodyMat = liveryTex
      ? new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.35 })
      : new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.35, metalness: 0.3 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(wid, 1.28, len), bodyMat);
    body.position.set(0, 0.96, 0);
    body.castShadow = true;
    group.add(body);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(wid * 0.85, 0.52, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 })
    );
    windshield.position.set(0, 1.24, -len / 2 - 0.02);
    group.add(windshield);

    // Police / RAB / Ambulance Roof Lightbar & Tactical Bumper / Headlights / Taillights
    let lightbarLeftMat: THREE.MeshStandardMaterial | undefined;
    let lightbarRightMat: THREE.MeshStandardMaterial | undefined;
    if (kind === 'police' || kind === 'rab' || kind === 'ambulance') {
      lightbarLeftMat = new THREE.MeshStandardMaterial({
        color: kind === 'ambulance' ? 0xef4444 : 0x3b82f6,
        emissive: kind === 'ambulance' ? 0xdc2626 : 0x2563eb,
        emissiveIntensity: 2.0,
      });
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), lightbarLeftMat);
      barL.position.set(-0.24, 1.68, -0.4);

      lightbarRightMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 2.0,
      });
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), lightbarRightMat);
      barR.position.set(0.24, 1.68, -0.4);

      const barMount = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.06, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
      );
      barMount.position.set(0, 1.61, -0.4);
      group.add(barMount, barL, barR);

      // Front tactical push-bar + twin crisp headlights (self-lit lenses only, no overhead cones)
      const headMat = new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfef08a,
        emissiveIntensity: 1.5,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.4,
      });
      for (const sx of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), headMat);
        hl.position.set(sx * (wid * 0.34), 0.72, -len / 2 - 0.02);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.06), tailMat);
        tl.position.set(sx * (wid * 0.34), 0.74, len / 2 + 0.02);
        group.add(hl, tl);
      }

      if (kind === 'police' || kind === 'rab') {
        const pushBar = new THREE.Mesh(
          new THREE.BoxGeometry(wid * 0.76, 0.28, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 })
        );
        pushBar.position.set(0, 0.56, -len / 2 - 0.07);
        group.add(pushBar);
      }
    }

    for (const [px, pz] of [
      [-wid * 0.45, -len * 0.32],
      [wid * 0.45, -len * 0.32],
      [-wid * 0.45, len * 0.32],
      [wid * 0.45, len * 0.32],
    ]) {
      const w = makeWheel(0.32, 0.22);
      w.position.set(px, 0.32, pz);
      group.add(w);
      wheels.push(w);
    }

    return {
      group,
      wheels,
      halfWidth: spec.halfWidth,
      halfLength: spec.halfLength,
      isLarge,
      lightbarLeftMat,
      lightbarRightMat,
    };
  }

  // === LARGE TIER: LIVERIED BUSES (NITOL, NITOL STAFF, BRTC, HANIF, SHOHAG) ===
  if (
    kind === 'bus_nitol' ||
    kind === 'bus_nitol_staff' ||
    kind === 'bus_brtc' ||
    kind === 'bus_hanif' ||
    kind === 'bus_shohag'
  ) {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.5, len + 0.7);

    const busTex =
      kind === 'bus_nitol'
        ? textures.busNitol
        : kind === 'bus_nitol_staff'
          ? textures.busNitolStaff
          : kind === 'bus_brtc'
            ? textures.busBrtc
            : kind === 'bus_hanif'
              ? textures.busHanif
              : textures.busShohag;

    const sideMat = new THREE.MeshStandardMaterial({ map: busTex, roughness: 0.36 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(wid, 2.05, len), sideMat);
    body.position.set(0, 1.44, 0);
    body.castShadow = true;
    group.add(body);

    const roofColor = kind === 'bus_nitol_staff' ? 0xfacc15 : 0xf8fafc;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(wid * 0.96, 0.22, len * 0.96),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.45 })
    );
    roof.position.set(0, 2.55, 0);
    group.add(roof);

    if (kind === 'bus_nitol_staff') {
      // Corporate AC pods + glowing Nitol-Niloy Staff front destination bar
      const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
      for (const acZ of [-1.4, 1.2]) {
        const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, 1.5), acMat);
        acPod.position.set(0, 2.76, acZ);
        group.add(acPod);
      }
      const destBar = new THREE.Mesh(
        new THREE.BoxGeometry(wid * 0.82, 0.24, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
      );
      destBar.position.set(0, 2.42, -len / 2 - 0.04);
      group.add(destBar);
    }

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(wid * 0.88, 0.85, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 })
    );
    windshield.position.set(0, 1.85, -len / 2 - 0.02);
    group.add(windshield);

    const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 1.5 });
    for (const sx of [-0.72, 0.72]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.1), headMat);
      h.position.set(sx, 0.68, -len / 2 - 0.03);
      group.add(h);
    }

    for (const [px, pz] of [
      [-wid * 0.45, -len * 0.32],
      [wid * 0.45, -len * 0.32],
      [-wid * 0.45, len * 0.3],
      [wid * 0.45, len * 0.3],
    ]) {
      const w = makeWheel(0.42, 0.28, 0x9ca3af);
      w.position.set(px, 0.42, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === LARGE TIER: BRTC DOUBLE-DECKER BUS (TITAN) ===
  if (kind === 'bus_double_decker') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.6, len + 0.8);

    const sideMat = new THREE.MeshStandardMaterial({ map: textures.doubleDeckerLivery, roughness: 0.35 });
    const upperMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14 });

    const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(wid, 1.75, len), sideMat);
    lowerDeck.position.set(0, 1.28, 0);
    lowerDeck.castShadow = true;
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.98, 1.65, len * 0.98), upperMat);
    upperDeck.position.set(0, 2.98, 0);
    upperDeck.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(wid * 0.95, 0.16, len * 0.96),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
    );
    roof.position.set(0, 3.86, 0);

    const lowerGlass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, 0.72, 0.1), glassMat);
    lowerGlass.position.set(0, 1.52, -len / 2 - 0.02);
    const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, 0.72, 0.1), glassMat);
    upperGlass.position.set(0, 3.05, -len / 2 - 0.02);
    group.add(lowerDeck, upperDeck, roof, lowerGlass, upperGlass);

    for (const [px, pz] of [
      [-wid * 0.45, -len * 0.32],
      [wid * 0.45, -len * 0.32],
      [-wid * 0.45, len * 0.3],
      [wid * 0.45, len * 0.3],
    ]) {
      const w = makeWheel(0.44, 0.28, 0x9ca3af);
      w.position.set(px, 0.44, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === LARGE TIER: COVERED VAN ===
  if (kind === 'covered_van') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.5, len + 0.6);

    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const boxMat = new THREE.MeshStandardMaterial({ map: textures.coveredVanLivery, roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.9, 1.7, 1.8), cabMat);
    cab.position.set(0, 1.25, -len / 2 + 0.92);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, 0.62, 0.1), glassMat);
    windshield.position.set(0, 1.58, -len / 2 + 0.01);
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(wid, 2.25, len - 1.95), boxMat);
    cargoBox.position.set(0, 1.65, 0.92);
    cargoBox.castShadow = true;
    group.add(cab, windshield, cargoBox);

    for (const [px, pz] of [
      [-wid * 0.44, -len * 0.32],
      [wid * 0.44, -len * 0.32],
      [-wid * 0.44, len * 0.28],
      [wid * 0.44, len * 0.28],
    ]) {
      const w = makeWheel(0.4, 0.26, 0xd1d5db);
      w.position.set(px, 0.4, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === LARGE TIER: NITOL CEMENT MIXER ===
  if (kind === 'cement_mixer') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.5, len + 0.6);

    const cabMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.4 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const drumMat = new THREE.MeshStandardMaterial({ map: textures.cementMixerLivery, roughness: 0.42 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.9, 0.45, len), frameMat);
    chassis.position.set(0, 0.65, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.92, 1.75, 1.85), cabMat);
    cab.position.set(0, 1.32, -len / 2 + 0.95);
    cab.castShadow = true;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 3.6, 14), drumMat);
    drum.rotation.x = Math.PI / 2 - 0.24;
    drum.position.set(0, 1.92, 0.85);
    drum.castShadow = true;
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 1.1), frameMat);
    chute.position.set(0, 1.35, len / 2 - 0.15);
    chute.rotation.x = 0.4;
    group.add(chassis, cab, drum, chute);

    for (const [px, pz] of [
      [-wid * 0.44, -len * 0.34],
      [wid * 0.44, -len * 0.34],
      [-wid * 0.44, len * 0.14],
      [wid * 0.44, len * 0.14],
      [-wid * 0.44, len * 0.36],
      [wid * 0.44, len * 0.36],
    ]) {
      const w = makeWheel(0.42, 0.28, 0xfacc15);
      w.position.set(px, 0.42, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === LARGE TIER: FUEL OIL TANKER (TITAN) ===
  if (kind === 'oil_tanker') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.6, len + 0.7);

    const cabMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 });
    const tankMat = new THREE.MeshPhysicalMaterial({
      map: textures.oilTankerLivery,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.7,
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(wid * 0.88, 0.4, len),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 })
    );
    chassis.position.set(0, 0.62, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.92, 1.85, 1.9), cabMat);
    cab.position.set(0, 1.38, -len / 2 + 0.96);
    cab.castShadow = true;
    const tankCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, len - 2.2, 16), tankMat);
    tankCyl.rotation.x = Math.PI / 2;
    tankCyl.position.set(0, 1.75, 0.95);
    tankCyl.castShadow = true;
    group.add(chassis, cab, tankCyl);

    for (const hz of [-0.6, 0.8, 2.2]) {
      const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10), chromeMat);
      hatch.position.set(0, 2.75, hz);
      group.add(hatch);
    }

    for (const [px, pz] of [
      [-wid * 0.44, -len * 0.35],
      [wid * 0.44, -len * 0.35],
      [-wid * 0.44, len * 0.12],
      [wid * 0.44, len * 0.12],
      [-wid * 0.44, len * 0.35],
      [wid * 0.44, len * 0.35],
    ]) {
      const w = makeWheel(0.43, 0.28, 0xd1d5db);
      w.position.set(px, 0.43, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === LARGE TIER: FIRE SERVICE TRUCK (TITAN) ===
  if (kind === 'fire_truck') {
    const len = spec.halfLength * 2;
    const wid = spec.halfWidth * 2;
    addContactShadow(group, textures.contactShadow, wid + 0.6, len + 0.7);

    const bodyMat = new THREE.MeshStandardMaterial({ map: textures.fireTruckLivery, roughness: 0.3 });
    const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(wid, 1.95, len), bodyMat);
    body.position.set(0, 1.42, 0);
    body.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.84, 0.68, 0.1), glassMat);
    windshield.position.set(0, 1.78, -len / 2 - 0.02);
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, len * 0.78), ladderMat);
    ladder.position.set(0, 2.52, 0.4);
    const sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.2, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2.2 })
    );
    sirenL.position.set(-0.42, 2.48, -len / 2 + 0.85);
    const sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.2, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 2.2 })
    );
    sirenR.position.set(0.42, 2.48, -len / 2 + 0.85);
    group.add(body, windshield, ladder, sirenL, sirenR);

    for (const [px, pz] of [
      [-wid * 0.44, -len * 0.34],
      [wid * 0.44, -len * 0.34],
      [-wid * 0.44, len * 0.14],
      [wid * 0.44, len * 0.14],
      [-wid * 0.44, len * 0.36],
      [wid * 0.44, len * 0.36],
    ]) {
      const w = makeWheel(0.43, 0.28, 0xfacc15);
      w.position.set(px, 0.43, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === MONSTER TRUCK (LARGE) ===
  if (kind === 'monster') {
    addContactShadow(group, textures.contactShadow, 2.8, 5.4);
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.25, clearcoat: 0.8 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 4.4), bodyMat);
    chassis.position.set(0, 1.38, 0);
    chassis.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.7, 1.9), bodyMat);
    cab.position.set(0, 2.15, -0.35);
    group.add(chassis, cab);

    for (const [px, pz] of [
      [-1.02, -1.45],
      [1.02, -1.45],
      [-1.02, 1.45],
      [1.02, 1.45],
    ]) {
      const w = makeWheel(0.68, 0.48, 0xfacc15);
      w.position.set(px, 0.68, pz);
      group.add(w);
      wheels.push(w);
    }

    return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
  }

  // === CARGO TRUCK & BANGLADESH ARMY VAN (LARGE) ===
  const isArmy = kind === 'army';
  const len = spec.halfLength * 2;
  const wid = spec.halfWidth * 2;
  addContactShadow(group, textures.contactShadow, wid + 0.5, len + 0.6);

  const cabMat = new THREE.MeshStandardMaterial({
    color: isArmy ? 0x3f6212 : 0x0284c7,
    roughness: isArmy ? 0.65 : 0.35,
  });
  const bedMat = new THREE.MeshStandardMaterial({
    map: isArmy ? textures.armyLivery : textures.truckArt,
    roughness: 0.55,
  });

  const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.95, 1.75, 1.95), cabMat);
  cab.position.set(0, 1.28, -len / 2 + 1.0);
  cab.castShadow = true;
  const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(wid, 1.95, len - 2.1), bedMat);
  cargoBed.position.set(0, 1.6, 0.95);
  cargoBed.castShadow = true;
  group.add(cab, cargoBed);

  for (const [px, pz] of [
    [-wid * 0.44, -len * 0.32],
    [wid * 0.44, -len * 0.32],
    [-wid * 0.44, len * 0.14],
    [wid * 0.44, len * 0.14],
    [-wid * 0.44, len * 0.36],
    [wid * 0.44, len * 0.36],
  ]) {
    const w = makeWheel(0.42, 0.28, isArmy ? 0x365314 : 0xd1d5db);
    w.position.set(px, 0.42, pz);
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, halfWidth: spec.halfWidth, halfLength: spec.halfLength, isLarge: true };
}

export function buildPedestrian(shirtColor: number, pantsColor = 0x1e293b): PedestrianRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb47b56, roughness: 0.75 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  const legGeo = new THREE.BoxGeometry(0.14, 0.68, 0.16);
  legGeo.translate(0, -0.34, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.11, 0.68, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.11, 0.68, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), shirtMat);
  torso.position.set(0, 1.0, 0);
  torso.castShadow = true;

  const armGeo = new THREE.BoxGeometry(0.12, 0.52, 0.13);
  armGeo.translate(0, -0.24, 0);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.28, 1.26, 0);
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.28, 1.26, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
  head.position.set(0, 1.48, 0);
  head.castShadow = true;

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.set(0, 1.5, 0);

  // Floating red anger exclamation marker when chasing player
  const angryBadge = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.36, 6),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  angryBadge.rotation.x = Math.PI;
  angryBadge.position.set(0, 2.02, 0);
  angryBadge.visible = false;

  group.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair, angryBadge);
  return { group, leftLeg, rightLeg, leftArm, rightArm, angryBadge };
}

export function buildSlapper(): SlapperRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb47b56, roughness: 0.72 });
  const panjabiMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 });
  const lungiMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.88 });

  const legGeo = new THREE.BoxGeometry(0.16, 0.72, 0.18);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, lungiMat);
  leftLeg.position.set(-0.13, 0.72, 0);
  const rightLeg = new THREE.Mesh(legGeo, lungiMat);
  rightLeg.position.set(0.13, 0.72, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.7, 0.3), panjabiMat);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), skinMat);
  leftArm.position.set(-0.36, 1.12, 0);

  // Articulated slapping arm pivot at right shoulder
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.36, 1.38, 0);
  const slapArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.16), skinMat);
  slapArm.position.set(0, -0.32, 0);
  const bigPalm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.1), skinMat);
  bigPalm.position.set(0, -0.68, 0);
  rightArmPivot.add(slapArm, bigPalm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skinMat);
  head.position.set(0, 1.62, 0);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
  hair.position.set(0, 1.64, 0);

  group.scale.setScalar(1.12);
  group.add(leftLeg, rightLeg, torso, leftArm, rightArmPivot, head, hair);
  return { group, rightArmPivot, leftLeg, rightLeg };
}

export function buildFuelStation(textures: ProceduralTextureSet, faceRight = true): THREE.Group {
  const station = new THREE.Group();
  const dir = faceRight ? 1 : -1;

  const padMat = new THREE.MeshStandardMaterial({
    map: textures.fuelPad,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 22), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(dir * 1.1, 0.035, 0);
  pad.receiveShadow = true;
  station.add(pad);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.3 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.72 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.28, metalness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const hazardDarkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.25 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const soffitLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  // Canopy pillars with stepped concrete plinths, hazard bumper guards & upper capitals
  for (const pz of [-5.5, 5.5]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.95), hazardDarkMat);
    plinth.position.set(-dir * 3.0, 0.29, pz);
    const guardRing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.84), pillarMat);
    guardRing.position.set(-dir * 3.0, 0.56, pz);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.9, 0.56), pillarMat);
    pillar.position.set(-dir * 3.0, 2.75, pz);
    pillar.castShadow = true;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.82), darkSteelMat);
    capital.position.set(-dir * 3.0, 4.82, pz);
    station.add(plinth, guardRing, pillar, capital);
  }

  // Stepped canopy roof deck, crimson fascia, brushed-gold lip & warm LED edge trim
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.38, 15.5), darkSteelMat);
  roofDeck.position.set(-dir * 1.6, 5.42, 0);
  roofDeck.castShadow = true;
  station.add(roofDeck);

  const roofFascia = new THREE.Mesh(new THREE.BoxGeometry(7.52, 0.32, 15.68), redTrimMat);
  roofFascia.position.set(-dir * 1.6, 5.14, 0);
  roofFascia.castShadow = true;
  station.add(roofFascia);

  const goldLip = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 15.76), goldTrimMat);
  goldLip.position.set(-dir * 1.6, 4.94, 0);
  station.add(goldLip);

  const underLed = new THREE.Mesh(new THREE.BoxGeometry(7.54, 0.05, 15.7), ledStripMat);
  underLed.position.set(-dir * 1.6, 4.86, 0);
  station.add(underLed);

  // Under-canopy recessed soffit light panels over the fueling bay
  for (const lx of [-dir * 0.6, -dir * 2.1]) {
    for (const lz of [-3.6, 3.6]) {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 2.2), darkSteelMat);
      panelFrame.position.set(lx, 4.91, lz);
      const panelGlow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 1.98), soffitLightMat);
      panelGlow.position.set(lx, 4.89, lz);
      station.add(panelFrame, panelGlow);
    }
  }

  // Front & Rear illuminated canopy end banners (+Z and -Z approach directions)
  const endSignMat = new THREE.MeshBasicMaterial({ map: textures.fuelCanopySign });
  for (const endDir of [-1, 1] as const) {
    const endBox = new THREE.Mesh(new THREE.BoxGeometry(7.24, 1.88, 0.24), darkSteelMat);
    endBox.position.set(-dir * 1.6, 6.26, endDir * 7.86);
    endBox.castShadow = true;

    const endTopRail = new THREE.Mesh(new THREE.BoxGeometry(7.34, 0.1, 0.3), goldTrimMat);
    endTopRail.position.set(-dir * 1.6, 7.22, endDir * 7.86);
    const endBotRail = new THREE.Mesh(new THREE.BoxGeometry(7.34, 0.1, 0.3), goldTrimMat);
    endBotRail.position.set(-dir * 1.6, 5.3, endDir * 7.86);

    for (const sx of [-dir * 4.4, -dir * 1.6, dir * 1.2]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.22), darkSteelMat);
      strut.position.set(sx, 5.56, endDir * 7.72);
      station.add(strut);
    }

    const endSign = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.75), endSignMat);
    endSign.position.set(-dir * 1.6, 6.26, endDir * 7.99);
    if (endDir < 0) endSign.rotation.y = Math.PI;

    station.add(endBox, endTopRail, endBotRail, endSign);
  }

  // Long roadside framed canopy fascia banner (exact 8:1 aspect ratio, zero distortion)
  const sideSignMat = new THREE.MeshBasicMaterial({ map: textures.fuelCanopySideSign });
  const sideBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.92, 14.66), darkSteelMat);
  sideBox.position.set(dir * 2.18, 6.26, 0);
  sideBox.castShadow = true;

  const sideTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 14.76), goldTrimMat);
  sideTopRail.position.set(dir * 2.18, 7.24, 0);
  const sideBotRail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 14.76), goldTrimMat);
  sideBotRail.position.set(dir * 2.18, 5.28, 0);

  const signSide = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 1.8), sideSignMat);
  signSide.position.set(dir * 2.31, 6.26, 0);
  signSide.rotation.y = (dir * Math.PI) / 2;

  // Backlit inner crown badge on rear fascia edge
  const rearSideSign = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 1.8), sideSignMat);
  rearSideSign.position.set(-dir * 5.38, 6.26, 0);
  rearSideSign.rotation.y = (-dir * Math.PI) / 2;
  const rearBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.92, 14.66), darkSteelMat);
  rearBox.position.set(-dir * 5.26, 6.26, 0);
  station.add(sideBox, sideTopRail, sideBotRail, signSide, rearBox, rearSideSign);

  // Curbed pump island with hazard edge strip
  const island = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 12.6), whiteMat);
  island.position.set(-dir * 3.0, 0.12, 0);
  const islandCurb = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 12.68), pillarMat);
  islandCurb.position.set(-dir * 3.0, 0.22, 0);
  station.add(island, islandCurb);

  // Detailed twin fuel dispensers with stainless crown, hose loop & glowing meter display
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.34, metalness: 0.28 });
  const pumpCapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.8 });
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.78 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.0 });
  for (const pz of [-2.8, 2.8]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.88, 0.74), pumpMat);
    pump.position.set(-dir * 3.0, 1.12, pz);
    pump.castShadow = true;
    const pumpCrown = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.82), pumpCapMat);
    pumpCrown.position.set(-dir * 3.0, 2.12, pz);
    const display = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.78), screenMat);
    display.position.set(-dir * 3.0, 1.54, pz);
    const holster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.24), hoseMat);
    holster.position.set(-dir * 2.46, 1.24, pz);
    const hoseLoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 14, Math.PI * 1.15), hoseMat);
    hoseLoop.position.set(-dir * 2.44, 0.96, pz);
    hoseLoop.rotation.y = Math.PI / 2;
    hoseLoop.rotation.z = Math.PI * 0.9;
    station.add(pump, pumpCrown, display, holster, hoseLoop);
  }

  // Roadside Illuminated Fuel Station Totem / Pylon Banner (clear of refuel pad)
  const pylonX = -dir * 3.55;
  const pylonZ = 8.95;
  const pylonPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.75, 0.56), redTrimMat);
  pylonPedestal.position.set(pylonX, 0.375, pylonZ);
  pylonPedestal.castShadow = true;

  const pylonPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.2, 0.68), darkSteelMat);
  pylonPlinth.position.set(pylonX, 0.1, pylonZ);

  const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(1.52, 3.16, 0.4), darkSteelMat);
  pylonBody.position.set(pylonX, 2.33, pylonZ);
  pylonBody.castShadow = true;

  const pylonTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.48), goldTrimMat);
  pylonTopCap.position.set(pylonX, 3.96, pylonZ);

  const pylonFin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 0.18), ledStripMat);
  pylonFin.position.set(pylonX, 4.18, pylonZ);

  const pylonMat = new THREE.MeshBasicMaterial({ map: textures.fuelPylonSign });
  const pylonFront = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2.84), pylonMat);
  pylonFront.position.set(pylonX, 2.33, pylonZ + 0.21);
  const pylonBack = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2.84), pylonMat);
  pylonBack.position.set(pylonX, 2.33, pylonZ - 0.21);
  pylonBack.rotation.y = Math.PI;

  station.add(pylonPlinth, pylonPedestal, pylonBody, pylonTopCap, pylonFin, pylonFront, pylonBack);

  return station;
}

export function buildShowroomAttendant(variant: 0 | 1 | 2 = 0): ShowroomAttendantRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb47b56, roughness: 0.72 });
  const shirtColor = variant === 1 ? 0x111827 : 0xdc2626;
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.65 });

  // Legs & polished shoes
  const legGeo = new THREE.BoxGeometry(0.15, 0.72, 0.17);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(0.11, 0.72, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(-0.11, 0.72, 0);
  rightLeg.castShadow = true;

  for (const sx of [-0.11, 0.11]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.24), shoeMat);
    shoe.position.set(sx, 0.04, 0.03);
    group.add(shoe);
  }

  // Uniform Torso + Gold Hero Crest Badge on chest (+Z front)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.25), shirtMat);
  torso.position.set(0, 1.04, 0);
  torso.castShadow = true;

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), trimGoldMat);
  badge.position.set(0.11, 1.18, 0.13);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.27), trimGoldMat);
  collar.position.set(0, 1.35, 0);

  // Left arm (body +X)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.29, 1.29, 0);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), shirtMat);
  leftSleeve.position.set(0, -0.1, 0);
  const leftForearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), skinMat);
  leftForearm.position.set(0, -0.35, 0);
  leftArmPivot.add(leftSleeve, leftForearm);

  // Articulated Right Arm (body -X) with elbow pivot for crisp VIP salute
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.29, 1.29, 0);
  const rightUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), shirtMat);
  rightUpper.position.set(0, -0.13, 0);
  rightArmPivot.add(rightUpper);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0, -0.26, 0);
  const rightForearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.11), skinMat);
  rightForearm.position.set(0, -0.14, 0);
  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.06), skinMat);
  rightHand.position.set(0, -0.3, 0.02);
  rightForearmPivot.add(rightForearm, rightHand);
  rightArmPivot.add(rightForearmPivot);

  // Head + Peaked Niloy Hero Cap facing +Z
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), skinMat);
  head.castShadow = true;
  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  capCrown.position.set(0, 0.03, 0);
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.16), trimGoldMat);
  capVisor.position.set(0, 0.045, 0.15);
  headGroup.add(head, capCrown, capVisor);

  group.scale.setScalar(1.08);
  group.add(leftLeg, rightLeg, torso, badge, collar, leftArmPivot, rightArmPivot, headGroup);

  return {
    group,
    headGroup,
    rightArmPivot,
    rightForearmPivot,
    leftArmPivot,
    saluteIntensity: 0,
  };
}

export function buildNiloyHeroShowroom(
  textures: ProceduralTextureSet,
  faceRight = true
): { group: THREE.Group; displayBikes: THREE.Object3D[]; attendants: ShowroomStaffInstance[] } {
  const showroom = new THREE.Group();
  const displayBikes: THREE.Object3D[] = [];
  const attendants: ShowroomStaffInstance[] = [];
  const dir = faceRight ? 1 : -1;

  // 1. Road-edge Niloy Hero Stopping Pad (5.8 x 18 -> exact 1:3 aspect match for 512x1536)
  const padMat = new THREE.MeshStandardMaterial({
    map: textures.showroomPad,
    roughness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 18.0), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(dir * 1.1, 0.036, 0);
  pad.receiveShadow = true;
  showroom.add(pad);

  const crimsonMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.26, clearcoat: 0.8 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.38,
  });

  // 2. Elevated Showroom Plinth & Glass Pavilion behind pad
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 18.5), floorMat);
  plinth.position.set(-dir * 8.2, 0.15, 0);
  plinth.receiveShadow = true;
  showroom.add(plinth);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 18.2), darkSteelMat);
  backWall.position.set(-dir * 12.8, 2.85, 0);
  backWall.castShadow = true;
  showroom.add(backWall);

  for (const ez of [-8.9, 8.9]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.4, 0.35), darkSteelMat);
    sideWall.position.set(-dir * 8.2, 2.85, ez);
    showroom.add(sideWall);
  }

  // Front glass showcase window & steel mullions
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.4, 17.4), glassMat);
  frontGlass.position.set(-dir * 3.65, 2.5, 0);
  showroom.add(frontGlass);

  for (const pz of [-8.6, -2.8, 2.8, 8.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.6, 0.42), crimsonMat);
    col.position.set(-dir * 3.55, 2.8, pz);
    col.castShadow = true;
    showroom.add(col);
  }

  // 3. Cantilevered Niloy Hero Red-Gold Canopy reaching over the pad
  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.68, 19.6), darkSteelMat);
  roof.position.set(-dir * 7.2, 5.85, 0);
  roof.castShadow = true;
  showroom.add(roof);

  const fasciaRed = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.42, 19.8), crimsonMat);
  fasciaRed.position.set(-dir * 7.2, 5.38, 0);
  showroom.add(fasciaRed);

  const fasciaGold = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.14, 19.9), goldMat);
  fasciaGold.position.set(-dir * 7.2, 5.12, 0);
  showroom.add(fasciaGold);

  // 4. Illuminated Rooftop & End Gantry Showroom Banners (proper backing boxes, zero roof clipping, crisp ratios)
  const sideHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.82, 17.0), darkSteelMat);
  sideHousing.position.set(-dir * 1.65, 7.62, 0);
  showroom.add(sideHousing);

  const sideTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 17.1), goldMat);
  sideTopTrim.position.set(-dir * 1.65, 9.05, 0);
  showroom.add(sideTopTrim);

  const facadeMat = new THREE.MeshBasicMaterial({ map: textures.showroomFacadeSign });
  const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 2.66), facadeMat);
  sideSign.position.set(-dir * 1.4, 7.62, 0);
  sideSign.rotation.y = (dir * Math.PI) / 2;
  showroom.add(sideSign);

  const bannerMat = new THREE.MeshBasicMaterial({ map: textures.showroomBanner });
  for (const endDir of [-1, 1]) {
    const gantryBox = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.75, 0.36), darkSteelMat);
    gantryBox.position.set(-dir * 7.2, 7.58, endDir * 9.65);
    showroom.add(gantryBox);

    for (const sx of [-dir * 3.0, -dir * 11.4]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, 0.28), goldMat);
      strut.position.set(sx, 6.28, endDir * 9.65);
      showroom.add(strut);
    }

    const endSign = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 2.55), bannerMat);
    endSign.position.set(-dir * 7.2, 7.58, endDir * 9.85);
    if (endDir < 0) endSign.rotation.y = Math.PI;
    showroom.add(endSign);
  }

  // Roadside Hero Dealership Pylon Totem at approach edge of showroom bay
  const pylonPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.52), crimsonMat);
  pylonPedestal.position.set(-dir * 2.55, 0.45, 9.95);
  const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.45, 0.44), darkSteelMat);
  pylonBody.position.set(-dir * 2.55, 2.62, 9.95);
  const pylonMat = new THREE.MeshBasicMaterial({ map: textures.showroomPylonSign });
  const pylonFront = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 3.24), pylonMat);
  pylonFront.position.set(-dir * 2.55, 2.62, 10.19);
  const pylonBack = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 3.24), pylonMat);
  pylonBack.position.set(-dir * 2.55, 2.62, 9.71);
  pylonBack.rotation.y = Math.PI;
  showroom.add(pylonPedestal, pylonBody, pylonFront, pylonBack);

  // 5. Two Rotating Display Bikes inside the glass showroom (Thriller 160R 4V & Karizma XMR 210)
  const displayDefs: { id: BikeTierId; z: number }[] = [
    { id: 'thriller_160r', z: -4.4 },
    { id: 'karizma_210', z: 4.4 },
  ];
  for (const def of displayDefs) {
    const turntable = new THREE.Group();
    turntable.position.set(-dir * 6.8, 0.32, def.z);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.24, 24), crimsonMat);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.82, 0.08, 24), goldMat);
    ring.position.y = 0.12;
    turntable.add(disc, ring);

    const bikeRig = buildHeroMotorcycle(textures, def.id);
    bikeRig.group.scale.setScalar(1.15);
    bikeRig.group.position.set(0, 0.14, 0);
    bikeRig.group.rotation.y = dir * 0.45;
    turntable.add(bikeRig.group);

    showroom.add(turntable);
    displayBikes.push(turntable);
  }

  // 6. Three Uniformed Niloy Hero Showroom Staff standing along the entrance apron to welcome & salute!
  const staffSpots: { z: number; variant: 0 | 1 | 2 }[] = [
    { z: -5.6, variant: 0 },
    { z: 0.0, variant: 1 },
    { z: 5.6, variant: 2 },
  ];
  const baseYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  for (const spot of staffSpots) {
    const rig = buildShowroomAttendant(spot.variant);
    const localX = -dir * 2.45;
    rig.group.position.set(localX, 0.04, spot.z);
    rig.group.rotation.y = baseYaw;
    showroom.add(rig.group);
    attendants.push({
      rig,
      localX,
      localZ: spot.z,
      baseYaw,
    });
  }

  return { group: showroom, displayBikes, attendants };
}

export function buildTrafficLight(): TrafficLightRig {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.45, metalness: 0.65 });
  const yellowBandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5, metalness: 0.4 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 8), poleMat);
  post.position.set(0, 3.2, 0);
  post.castShadow = true;
  group.add(post);

  // Dhaka hazard yellow rings on lower post
  for (const by of [0.8, 1.5, 2.2]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.24, 8), yellowBandMat);
    band.position.set(0, by, 0);
    group.add(band);
  }

  const arm = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 0.18), poleMat);
  arm.position.set(2.2, 6.1, 0);
  group.add(arm);

  // Overhead cantilevered signal head + lower eye-level pedestrian/biker signal head
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.85, 0.46), housingMat);
  box.position.set(4.1, 5.7, 0);
  group.add(box);

  const postBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.25, 0.36), housingMat);
  postBox.position.set(0, 3.4, 0.14);
  group.add(postBox);

  const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xfacc15, emissiveIntensity: 0 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 2.2 });

  const bulbGeo = new THREE.SphereGeometry(0.21, 10, 8);
  const redBulb = new THREE.Mesh(bulbGeo, redMat);
  redBulb.position.set(4.1, 6.28, 0.22);
  const yellowBulb = new THREE.Mesh(bulbGeo, yellowMat);
  yellowBulb.position.set(4.1, 5.7, 0.22);
  const greenBulb = new THREE.Mesh(bulbGeo, greenMat);
  greenBulb.position.set(4.1, 5.12, 0.22);

  // Side post lenses so nearby riders also see light at eye height
  const smallGeo = new THREE.SphereGeometry(0.13, 8, 6);
  const postRed = new THREE.Mesh(smallGeo, redMat);
  postRed.position.set(0, 3.78, 0.31);
  const postYellow = new THREE.Mesh(smallGeo, yellowMat);
  postYellow.position.set(0, 3.4, 0.31);
  const postGreen = new THREE.Mesh(smallGeo, greenMat);
  postGreen.position.set(0, 3.02, 0.31);

  group.add(redBulb, yellowBulb, greenBulb, postRed, postYellow, postGreen);

  const setPhase = (phase: TrafficLightPhase) => {
    redMat.emissiveIntensity = phase === 'RED' ? 3.2 : 0.08;
    yellowMat.emissiveIntensity = phase === 'YELLOW' ? 2.8 : 0.08;
    greenMat.emissiveIntensity = phase === 'GREEN' ? 2.8 : 0.08;
  };
  setPhase('GREEN');

  return { group, setPhase };
}

export function buildMetroStation(
  textures: ProceduralTextureSet,
  stationIndex: number
): THREE.Group {
  const station = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
  const tealSteelMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.55, roughness: 0.35 });
  const roofBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.3,
    clearcoat: 0.65,
  });
  const whiteRoofTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 1.4,
  });
  const boardTex = textures.metroStationBoards[stationIndex % textures.metroStationBoards.length];
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex });

  // Concourse & Elevated Platform Deck spanning 40m along Z at y = 6.25m (road lanes below are 100% clear)
  const concourseDeck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.7, 40), concreteMat);
  concourseDeck.position.set(0, 6.25, 0);
  concourseDeck.castShadow = true;
  concourseDeck.receiveShadow = true;
  station.add(concourseDeck);

  // Under-deck bright MRT station ceiling strips
  for (const lx of [-4.2, 4.2]) {
    const underStrip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 38), ledStripMat);
    underStrip.position.set(lx, 5.88, 0);
    station.add(underStrip);
  }

  // Platform safety glass walls & teal steel ribs
  for (const sx of [-5.85, 5.85]) {
    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 38), glassMat);
    glassWall.position.set(sx, 7.75, 0);
    station.add(glassWall);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 40), tealSteelMat);
    fascia.position.set(sx, 9.1, 0);
    station.add(fascia);

    // Side station signboard facing street & downtown
    const sideBoard = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.1), boardMat);
    sideBoard.position.set(sx + Math.sign(sx) * 0.18, 8.2, 0);
    sideBoard.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    station.add(sideBoard);
  }

  // Structural arches & Curved Dhaka MRT-6 Canopy Roof
  for (let pz = -16; pz <= 16; pz += 8) {
    for (const sx of [-5.8, 5.8]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.35), tealSteelMat);
      rib.position.set(sx, 8.4, pz);
      station.add(rib);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.32, 0.38), tealSteelMat);
    crossBeam.position.set(0, 10.35, pz);
    station.add(crossBeam);
  }

  const roofCenter = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.42, 42), roofBlueMat);
  roofCenter.position.set(0, 10.75, 0);
  roofCenter.castShadow = true;
  station.add(roofCenter);

  for (const sx of [-6.4, 6.4]) {
    const eave = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 42), whiteRoofTrimMat);
    eave.position.set(sx, 10.45, 0);
    eave.rotation.z = sx > 0 ? -0.22 : 0.22;
    station.add(eave);
  }

  // Prominent Front & Back Station Nameboards over the road so approaching bikers read it clearly!
  for (const endSign of [-1, 1]) {
    const endZ = endSign * 20.15;
    const frontBoard = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.35, 0.22), boardMat);
    frontBoard.position.set(0, 7.65, endZ);
    station.add(frontBoard);
  }

  // Left & Right Open Diagonal Escalators (চলন্ত সিঁড়ি) under station from sidewalk up to concourse!
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const stepYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const handrailMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 });
  const escSignMat = new THREE.MeshBasicMaterial({ map: textures.escalatorSign });

  for (const side of [-1, 1]) {
    const escX = side * 11.4;

    // Upper Skybridge Landing Pier & Platform (z = +2.5, y = 6.25)
    const upperPier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.2, 2.6), concreteMat);
    upperPier.position.set(escX, 3.1, 2.5);
    upperPier.castShadow = true;
    station.add(upperPier);

    const upperLanding = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 3.2), concreteMat);
    upperLanding.position.set(escX, 6.25, 2.5);
    station.add(upperLanding);

    // Skybridge linking escalator landing to elevated concourse
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 3.4), concreteMat);
    bridge.position.set(side * 8.4, 6.25, 2.5);
    station.add(bridge);

    const bridgeCanopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 3.6), roofBlueMat);
    bridgeCanopy.position.set(side * 8.4, 8.85, 2.5);
    station.add(bridgeCanopy);

    // Sidewalk bottom entry apron at z = +11.6
    const bottomPad = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 2.4), concreteMat);
    bottomPad.position.set(escX, 0.12, 11.6);
    station.add(bottomPad);

    // Diagonal Escalator Truss (spans z = +10.8 -> z = +3.2, y = 0.25 -> 6.15)
    const rise = 5.9;
    const run = 7.6;
    const diagLen = Math.hypot(rise, run);
    const slopeAngle = Math.atan2(rise, run); // ~0.66 rad

    const escTruss = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, diagLen), tealSteelMat);
    escTruss.position.set(escX, 3.15, 7.0);
    escTruss.rotation.x = slopeAngle;
    escTruss.castShadow = true;
    station.add(escTruss);

    // Glass Balustrades & Black Handrails along both sides of escalator
    for (const bx of [-0.96, 0.96]) {
      const balGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, diagLen), glassMat);
      balGlass.position.set(escX + bx, 3.85, 7.0);
      balGlass.rotation.x = slopeAngle;
      station.add(balGlass);

      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, diagLen + 0.6), handrailMat);
      handrail.position.set(escX + bx, 4.38, 7.0);
      handrail.rotation.x = slopeAngle;
      station.add(handrail);
    }

    // 14 Visible Escalator Steps with yellow safety edges!
    const stepCount = 14;
    for (let s = 0; s < stepCount; s++) {
      const t = (s + 0.5) / stepCount;
      const sy = 0.35 + t * rise;
      const sz = 10.8 - t * run;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.52), stepMat);
      tread.position.set(escX, sy, sz);
      station.add(tread);

      const yellowEdge = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 0.1), stepYellowMat);
      yellowEdge.position.set(escX, sy + 0.07, sz - 0.22);
      station.add(yellowEdge);
    }

    // Protective sloped canopy over escalator
    const escRoof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, diagLen + 1.4), roofBlueMat);
    escRoof.position.set(escX, 5.45, 7.0);
    escRoof.rotation.x = slopeAngle;
    station.add(escRoof);

    // Ground-level Entrance Portal Arch with "▲ চলন্ত সিঁড়ি • প্রবেশ | METRO ESCALATOR" sign!
    for (const px of [-1.05, 1.05]) {
      const portalPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.18), tealSteelMat);
      portalPost.position.set(escX + px, 1.35, 11.9);
      station.add(portalPost);
    }
    const portalSign = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.82, 0.16), escSignMat);
    portalSign.position.set(escX, 2.72, 11.9);
    station.add(portalSign);
  }

  return station;
}

export function buildDhakaWelcomeArch(textures: ProceduralTextureSet): THREE.Group {
  const arch = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
  const bannerMat = new THREE.MeshBasicMaterial({ map: textures.dhakaArchBanner });

  for (const sx of [-10.6, 10.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.6, 0.55), pillarMat);
    col.position.set(sx, 2.8, 0);
    col.castShadow = true;
    arch.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.85), goldMat);
    cap.position.set(sx, 5.65, 0);
    arch.add(cap);
  }

  // Overhead rickshaw-art truss & banner spanning roadway at y = 5.15m (leaves 4.5m clearance)
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.26, 0.45), goldMat);
  crossBeam.position.set(0, 5.55, 0);
  arch.add(crossBeam);

  const banner = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.25, 0.16), bannerMat);
  banner.position.set(0, 4.95, 0);
  arch.add(banner);

  // Festive colorful triangular garlands along top beam
  const pennantColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xf472b6];
  for (let i = 0; i < 16; i++) {
    const px = -9.4 + i * 1.25;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.45, 3),
      new THREE.MeshBasicMaterial({ color: pennantColors[i % pennantColors.length] })
    );
    flag.rotation.x = Math.PI;
    flag.position.set(px, 4.18, 0.12);
    arch.add(flag);
  }

  return arch;
}

export function buildTongStall(textures: ProceduralTextureSet, variant = 0): THREE.Group {
  const stall = new THREE.Group();
  const canopyColors = [0x0284c7, 0x059669, 0xd97706, 0xe11d48];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.86 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: canopyColors[variant % canopyColors.length],
    roughness: 0.65,
  });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });

  // Base kiosk frame
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 2.8), woodMat);
  counter.position.set(0, 0.48, 0);
  counter.castShadow = true;
  stall.add(counter);

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.9), counterMat);
  topDeck.position.set(0, 0.98, 0);
  stall.add(topDeck);

  // Corner poles & colorful striped roof canopy
  for (const [px, pz] of [
    [-0.95, -1.25],
    [0.95, -1.25],
    [-0.95, 1.25],
    [0.95, 1.25],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), woodMat);
    pole.position.set(px, 1.7, pz);
    stall.add(pole);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 3.4), canopyMat);
  roof.position.set(0, 2.48, 0);
  roof.rotation.z = 0.08;
  roof.castShadow = true;
  stall.add(roof);

  // Bangla Tong signage facing street
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.75, 2.7),
    new THREE.MeshBasicMaterial({ map: textures.tongSign })
  );
  sign.position.set(1.12, 2.15, 0);
  stall.add(sign);

  // Glowing kettle & biscuit jars on counter
  const jarColors = [0xfef08a, 0xfca5a5, 0x86efac];
  for (let i = 0; i < 3; i++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: jarColors[i], roughness: 0.3 })
    );
    jar.position.set(0.65, 1.15, -0.7 + i * 0.5);
    stall.add(jar);
  }

  return stall;
}

export function buildHighwayDirectionGantry(tex: THREE.CanvasTexture): THREE.Group {
  const gantry = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.35 });
  const boardMat = new THREE.MeshBasicMaterial({ map: tex });

  for (const sx of [-10.7, 10.7]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.6, 8), steelMat);
    col.position.set(sx, 2.8, 0);
    col.castShadow = true;
    gantry.add(col);
  }

  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.24, 0.28), steelMat);
  crossBar.position.set(0, 5.45, 0);
  gantry.add(crossBar);

  // Directional gantry boards cleanly centered over Left (-5.5) and Right (+5.5) carriageways
  const signLeft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.05, 0.16), boardMat);
  signLeft.position.set(-5.5, 4.75, 0);
  gantry.add(signLeft);

  const signRight = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.05, 0.16), boardMat);
  signRight.position.set(5.5, 4.75, 0);
  gantry.add(signRight);

  return gantry;
}

export type PickupKind = 'coin' | 'fuel' | 'nitro' | 'jersey';

export function buildCollectiblePickup(
  kind: PickupKind,
  textures?: ProceduralTextureSet,
  jerseyId: JerseyId = 'thriller_160r'
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'jersey' && textures) {
    const jSpec = JERSEY_SPECS[jerseyId];
    const jTex = textures.riderJerseys[jerseyId];
    const frontMat = new THREE.MeshStandardMaterial({
      map: jTex.front,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveMap: jTex.front,
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: jTex.back,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveMap: jTex.back,
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
    });
    const innerLinerMat = new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });

    // Tailored 3D athletic motocross jersey (sloped shoulders, scooped crew-neck, tapered waist, draped hem)
    const pickupTorsoOpts: TailoredTorsoOpts = {
      height: 0.88,
      chestHalfW: 0.295,
      waistHalfW: 0.232,
      hemHalfW: 0.268,
      chestDepth: 0.096,
      waistDepth: 0.068,
      neckHalfW: 0.115,
      shoulderDrop: 0.095,
      frontNeckScoop: 0.092,
      backNeckScoop: 0.028,
      hemCurve: 0.032,
      tuckInBottom: false,
      frontFacesPlusZ: true,
    };

    const shirtBody = new THREE.Mesh(
      buildTailoredJerseyTorsoGeometry(pickupTorsoOpts),
      [frontMat, backMat, innerLinerMat]
    );
    shirtBody.position.set(0, 0.12, 0);
    group.add(shirtBody);

    // Ribbed 3D crew-neck collar hugging the scooped neckline
    const collar = new THREE.Mesh(
      buildCrewCollarGeometry(pickupTorsoOpts, 0.028),
      new THREE.MeshStandardMaterial({
        color: jSpec.collarHex,
        roughness: 0.52,
        emissive: new THREE.Color(jSpec.collarHex),
        emissiveIntensity: 0.28,
      })
    );
    shirtBody.add(collar);

    // Integrated contoured long sleeves flowing seamlessly out of sloped shoulder armholes
    for (const sx of [-1, 1]) {
      const isLeft = sx < 0;
      const sleeveTex = isLeft ? jTex.leftSleeve : jTex.rightSleeve;
      const slMat = new THREE.MeshStandardMaterial({
        map: sleeveTex,
        roughness: 0.5,
        emissive: 0xffffff,
        emissiveMap: sleeveTex,
        emissiveIntensity: 0.34,
        side: THREE.DoubleSide,
      });
      const sleeveCurvePts = [
        new THREE.Vector3(sx * 0.245, 0.34, 0.0),
        new THREE.Vector3(sx * 0.365, 0.235, 0.008),
        new THREE.Vector3(sx * 0.445, 0.025, 0.02),
        new THREE.Vector3(sx * 0.495, -0.22, 0.032),
      ];
      const sleeveGeo = buildLoftedSleeveGeometry(
        sleeveCurvePts,
        (t) => {
          if (t < 0.28) {
            const k = t / 0.28;
            return { rOut: THREE.MathUtils.lerp(0.114, 0.078, k), rPerp: THREE.MathUtils.lerp(0.072, 0.062, k) };
          }
          if (t < 0.72) {
            const k = (t - 0.28) / 0.44;
            return { rOut: THREE.MathUtils.lerp(0.078, 0.06, k), rPerp: THREE.MathUtils.lerp(0.062, 0.052, k) };
          }
          const k = (t - 0.72) / 0.28;
          return { rOut: THREE.MathUtils.lerp(0.06, 0.05, k), rPerp: THREE.MathUtils.lerp(0.052, 0.044, k) };
        },
        14,
        16,
        isLeft,
        true
      );
      const sleeve = new THREE.Mesh(sleeveGeo, slMat);
      group.add(sleeve);
    }

    const accentHex = jSpec.secondaryHex === '#0b0b0d' ? 0xfacc15 : new THREE.Color(jSpec.secondaryHex).getHex();

    // High-contrast ground halo rings + tall light beacon so road jersey pickups are unmistakable ahead
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.055, 8, 28),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    halo.position.set(0, -0.46, 0);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);

    const outerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.032, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
    );
    outerHalo.position.set(0, -0.46, 0);
    outerHalo.rotation.x = Math.PI / 2;
    group.add(outerHalo);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.56, 2.5, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beacon.position.set(0, 0.65, 0);
    group.add(beacon);

    group.scale.setScalar(1.52);
    return group;
  }

  if (kind === 'coin') {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.2,
    });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.35 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16), goldMat);
    disc.rotation.x = Math.PI / 2;
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), innerMat);
    group.add(disc, emblem);
    return group;
  }

  if (kind === 'fuel') {
    const canMat = new THREE.MeshPhysicalMaterial({
      color: 0x16a34a,
      emissive: 0x14532d,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      clearcoat: 0.6,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.34), canMat);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 8), capMat);
    spout.position.set(0.18, 0.44, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.36), capMat);
    group.add(body, spout, stripe);
    return group;
  }

  // Nitro orb
  const nitroMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
    roughness: 0.12,
    metalness: 0.3,
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), nitroMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 18), ringMat);
  ring.rotation.x = Math.PI / 3;
  group.add(core, ring);
  return group;
}

export function buildFootOverbridge(
  spanWidth = 23.5,
  clearanceY = 5.4,
  bannerTex?: THREE.Texture
): THREE.Group {
  const bridge = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.65, roughness: 0.38 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.25 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.3 });

  const halfSpan = spanWidth / 2;

  // Main elevated pedestrian deck spanning across the carriageway
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanWidth, 0.42, 2.6), concreteMat);
  deck.position.set(0, clearanceY, 0);
  deck.castShadow = true;
  bridge.add(deck);

  // Protective steel side trusses & safety mesh rails along the walkway
  for (const rz of [-1.22, 1.22]) {
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(spanWidth, 0.18, 0.16), steelMat);
    topChord.position.set(0, clearanceY + 1.45, rz);
    bridge.add(topChord);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(spanWidth, 0.1, 0.1), railMat);
    midRail.position.set(0, clearanceY + 0.78, rz);
    bridge.add(midRail);

    const trussPosts = 9;
    for (let p = 0; p < trussPosts; p++) {
      const px = -halfSpan + 0.8 + (p / (trussPosts - 1)) * (spanWidth - 1.6);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), steelMat);
      post.position.set(px, clearanceY + 0.75, rz);
      bridge.add(post);
    }
  }

  // Sun/rain canopy roof over the bridge deck
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.6, 0.16, 3.0), roofMat);
  canopy.position.set(0, clearanceY + 2.35, 0);
  bridge.add(canopy);

  for (const sx of [-halfSpan, halfSpan]) {
    // Sidewalk support piers (outside roadway)
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, clearanceY + 0.4, 1.8), concreteMat);
    pier.position.set(sx, (clearanceY + 0.4) / 2, 0);
    pier.castShadow = true;
    bridge.add(pier);

    // Sidewalk staircase descending along Z
    const stairLen = Math.hypot(clearanceY, 6.2);
    const stairAngle = Math.atan2(clearanceY, 6.2);
    const stairStringer = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, stairLen), steelMat);
    stairStringer.position.set(sx + Math.sign(sx) * 0.95, clearanceY * 0.5, 3.6);
    stairStringer.rotation.x = stairAngle;
    bridge.add(stairStringer);

    const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, stairLen), railMat);
    stairRail.position.set(sx + Math.sign(sx) * 0.28, clearanceY * 0.5 + 0.85, 3.6);
    stairRail.rotation.x = stairAngle;
    bridge.add(stairRail);
  }

  if (bannerTex) {
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(spanWidth * 0.56, 1.15, 0.16),
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    banner.position.set(0, clearanceY + 0.85, 1.38);
    bridge.add(banner);
    const bannerBack = banner.clone();
    bannerBack.position.z = -1.38;
    bridge.add(bannerBack);
  }

  return bridge;
}

export function buildTejgaonTurnBillboard(tex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
  const boardMat = new THREE.MeshBasicMaterial({ map: tex });

  for (const px of [-3.6, 3.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 6.2, 10), steelMat);
    col.position.set(px, 3.1, 0);
    col.castShadow = true;
    g.add(col);
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.4, 0.38), trimMat);
  frame.position.set(0, 6.6, 0);
  frame.castShadow = true;
  g.add(frame);

  const board = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.05, 0.44), boardMat);
  board.position.set(0, 6.6, 0);
  g.add(board);

  // Top beacon lamps
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (const lx of [-3.8, 0, 3.8]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.75), bulbMat);
    lamp.position.set(lx, 8.92, 0.45);
    g.add(lamp);
  }

  return g;
}

export function buildBikersRestRoom(textures: ProceduralTextureSet): THREE.Group {
  const lounge = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  const roofMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.25, clearcoat: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

  // Glowing Rest Pad directly along the service bay edge (z = +5.2 local, centered along X)
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 7.6),
    new THREE.MeshBasicMaterial({ map: textures.restRoomPad })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.04, 4.2);
  lounge.add(pad);

  // Raised Lounge Deck behind pad (z = -3.8)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 7.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
  deck.position.set(0, 0.12, -3.8);
  deck.receiveShadow = true;
  lounge.add(deck);

  // Back wall + Pergola columns + Illuminated Roof
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 3.4, 0.45), wallMat);
  backWall.position.set(0, 1.9, -7.1);
  backWall.castShadow = true;
  lounge.add(backWall);

  for (const px of [-7.2, -2.4, 2.4, 7.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), timberMat);
    col.position.set(px, 2.0, -0.5);
    col.castShadow = true;
    lounge.add(col);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.28, 8.2), roofMat);
  roof.position.set(0, 3.9, -3.7);
  roof.castShadow = true;
  lounge.add(roof);

  const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(16.7, 0.14, 0.18), accentMat);
  neonTrim.position.set(0, 3.76, 0.42);
  lounge.add(neonTrim);

  // Prominent Bikers Rest Room Facade Sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 2.1, 0.22),
    new THREE.MeshBasicMaterial({ map: textures.restRoomSign })
  );
  sign.position.set(0, 4.95, -0.35);
  lounge.add(sign);

  // Tea Counter & Outdoor Benches
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 1.1), timberMat);
  counter.position.set(-4.2, 0.72, -5.2);
  lounge.add(counter);

  for (const bx of [1.8, 5.2]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.8), benchMat);
    bench.position.set(bx, 0.48, -3.4);
    lounge.add(bench);
  }

  // Parked display Hero bike outside the rest room
  const parkedBike = buildHeroMotorcycle(textures, 'xtreme_160r');
  parkedBike.group.position.set(5.5, 0.24, -1.6);
  parkedBike.group.rotation.y = -0.65;
  lounge.add(parkedBike.group);

  return lounge;
}

export function buildNeelaMarketStalls(textures: ProceduralTextureSet): THREE.Group {
  const market = new THREE.Group();
  const canopyPalette = [0xe11d48, 0x059669, 0xd97706, 0x2563eb, 0x9333ea];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.45 });
  const curryMat = new THREE.MeshPhysicalMaterial({ color: 0x9a3412, roughness: 0.2, clearcoat: 0.8 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  // Overhead Neela Market Arch Banner
  const archPostL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.8, 0.45), woodMat);
  archPostL.position.set(-14, 2.9, 0);
  const archPostR = archPostL.clone();
  archPostR.position.set(14, 2.9, 0);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 2.2, 0.24),
    new THREE.MeshBasicMaterial({ map: textures.neelaMarketSign })
  );
  signBoard.position.set(0, 5.4, 0);
  market.add(archPostL, archPostR, signBoard);

  // Row of colorful Neela Market roadside stalls, karai pots & hanging warm bulbs
  for (let i = 0; i < 6; i++) {
    const sx = -26 + i * 10.4;
    const stall = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 3.0), woodMat);
    base.position.y = 0.52;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.2, 3.6),
      new THREE.MeshStandardMaterial({ color: canopyPalette[i % canopyPalette.length], roughness: 0.6 })
    );
    roof.position.y = 2.6;
    roof.rotation.x = 0.08;
    for (const cx of [-1.9, 1.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6), woodMat);
      pole.position.set(cx, 1.75, 1.3);
      stall.add(pole);
    }
    const karai = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.34, 0.28, 12), ironMat);
    karai.position.set(-0.8, 1.15, 0.45);
    const stew = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.06, 12), curryMat);
    stew.position.set(-0.8, 1.28, 0.45);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bulbMat);
    bulb.position.set(0, 2.38, 1.25);
    stall.add(base, roof, karai, stew, bulb);
    stall.position.set(sx, 0, -4.5);
    market.add(stall);
  }

  return market;
}

export function buildDuckMeatStall(textures: ProceduralTextureSet, variant = 0): THREE.Group {
  const stall = new THREE.Group();
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const tinColors = [0xb91c1c, 0x047857, 0xd97706];
  const tinMat = new THREE.MeshStandardMaterial({
    color: tinColors[variant % tinColors.length],
    roughness: 0.48,
    metalness: 0.35,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.72, roughness: 0.42 });
  const duckCurryMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c2d12,
    roughness: 0.16,
    clearcoat: 0.9,
    emissive: 0x431407,
    emissiveIntensity: 0.35,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.8,
  });
  const pithaMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Bamboo corner posts & corrugated shed roof
  for (const [px, pz] of [
    [-3.1, -1.8],
    [3.1, -1.8],
    [-3.1, 1.8],
    [3.1, 1.8],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.1, 8), bambooMat);
    pole.position.set(px, 1.55, pz);
    pole.castShadow = true;
    stall.add(pole);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.18, 4.5), tinMat);
  roof.position.set(0, 3.15, 0);
  roof.rotation.x = 0.09;
  roof.castShadow = true;
  stall.add(roof);

  // Timber front counter & warm charcoal stoves
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.9, 1.0, 1.45), counterMat);
  counter.position.set(0, 0.5, 0.65);
  counter.castShadow = true;
  stall.add(counter);

  for (const kx of [-1.75, 0.15]) {
    const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.42, 12), emberMat);
    stove.position.set(kx, 1.08, 0.65);
    const karai = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.42, 0.34, 14), ironMat);
    karai.position.set(kx, 1.32, 0.65);
    const curry = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 14), duckCurryMat);
    curry.position.set(kx, 1.47, 0.65);
    stall.add(stove, karai, curry);
  }

  // Stacked Chitoi Pitha clay basket on counter
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.14, 12), bambooMat);
  platter.position.set(1.9, 1.07, 0.65);
  const pithaStack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.24, 10), pithaMat);
  pithaStack.position.set(1.9, 1.24, 0.65);
  stall.add(platter, pithaStack);

  // Roadside dining benches in front for hungry riders
  for (const bx of [-1.6, 1.6]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.72), counterMat);
    bench.position.set(bx, 0.24, 2.35);
    stall.add(bench);
  }

  // Hanging yellow market lanterns + bright Duck Meat sign
  for (const lx of [-2.2, 0, 2.2]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lanternMat);
    bulb.position.set(lx, 2.86, 1.95);
    stall.add(bulb);
  }

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.45, 0.18),
    new THREE.MeshBasicMaterial({ map: textures.duckStallSign })
  );
  sign.position.set(0, 3.92, 1.85);
  stall.add(sign);

  return stall;
}

export function buildExpresswayBillboard(tex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.28 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.42 });
  const boardMat = new THREE.MeshBasicMaterial({ map: tex });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  for (const px of [-4.2, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 7.6, 10), steelMat);
    col.position.set(px, 3.8, 0);
    col.castShadow = true;
    g.add(col);
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.1, 0.45), trimMat);
  frame.position.set(0, 8.3, 0);
  frame.castShadow = true;
  g.add(frame);

  const board = new THREE.Mesh(new THREE.BoxGeometry(13.1, 4.7, 0.52), boardMat);
  board.position.set(0, 8.3, 0);
  g.add(board);

  for (const lx of [-4.4, 0, 4.4]) {
    const flood = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.9), lampMat);
    flood.position.set(lx, 11.0, 0.55);
    g.add(flood);
  }

  return g;
}

export function buildExpresswayBuilding(
  width: number,
  height: number,
  depth: number,
  facadeTex: THREE.CanvasTexture,
  signTex: THREE.CanvasTexture,
  isResort = false
): THREE.Group {
  const g = new THREE.Group();
  const pbr = facadeTex.userData?.pbr as
    | { roughnessMap?: THREE.Texture; bumpMap?: THREE.Texture; emissiveMap?: THREE.Texture }
    | undefined;
  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughnessMap: pbr?.roughnessMap,
    bumpMap: pbr?.bumpMap,
    bumpScale: 0.05,
    emissiveMap: pbr?.emissiveMap,
    emissive: pbr?.emissiveMap ? 0xffe8c2 : 0x000000,
    emissiveIntensity: pbr?.emissiveMap ? 0.04 : 0,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.95,
  });
  wallMat.userData.dynamicWindowGlow = Boolean(pbr?.emissiveMap);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: isResort ? 0x263844 : 0x1a2634,
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 0.92,
    envMapIntensity: 1.45,
    emissive: isResort ? 0xc28540 : 0x8ea4b8,
    emissiveIntensity: 0.06,
  });
  glassMat.userData.dynamicGlassGlow = true;

  const podiumMat = new THREE.MeshStandardMaterial({
    color: isResort ? 0x6b3a1f : 0x222933,
    roughness: 0.68,
  });

  // Main Tower or Resort Pavilion
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Realistic tinted architectural glass curtain band
  const glassStrip = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.68, height * 0.78, depth + 0.18),
    glassMat
  );
  glassStrip.position.y = height * 0.52;
  g.add(glassStrip);

  // Rooftop crown / pergola trim
  const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.7, depth + 0.8), podiumMat);
  crown.position.y = height + 0.35;
  g.add(crown);

  const roofGlowMat = new THREE.MeshStandardMaterial({
    color: isResort ? 0xd99b4e : 0x475569,
    emissive: isResort ? 0xd98a3c : 0x7dd3fc,
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });
  roofGlowMat.userData.dynamicLampGlow = true;
  const roofGlow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.9, 0.18, depth + 0.9),
    roofGlowMat
  );
  roofGlow.position.y = height + 0.75;
  g.add(roofGlow);

  // Road-facing billboard sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(width * 0.95, 11.5), 2.3, 0.28),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, Math.min(height * 0.45, 5.2), depth * 0.5 + 0.24);
  g.add(sign);

  return g;
}

export function buildUTurnSignArch(tex: THREE.CanvasTexture, spanWidth = 24): THREE.Group {
  const arch = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const half = spanWidth / 2;

  for (const sx of [-half, half]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.8, 8), steelMat);
    post.position.set(sx, 2.9, 0);
    post.castShadow = true;
    arch.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.8, 0.28, 0.28), steelMat);
  beam.position.set(0, 5.7, 0);
  arch.add(beam);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(13.5, spanWidth * 0.65), 2.3, 0.2),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  sign.position.set(0, 5.0, 0);
  arch.add(sign);

  return arch;
}

export function buildFlyoverLampPost(side: -1 | 1, accentTheme: 'sky' | 'gold' = 'sky'): THREE.Group {
  const lamp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.28 });
  const flangeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });
  const accentHex = accentTheme === 'gold' ? 0xd99b38 : 0x6495b8;
  const accentEmissive = accentTheme === 'gold' ? 0xd97706 : 0x38bdf8;
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentEmissive,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  accentGlowMat.userData.dynamicLampGlow = true;
  const headMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe8e4d8,
    emissive: 0xffe6a3,
    emissiveIntensity: 0.3,
  });
  ledMat.userData.dynamicLampGlow = true;

  const inward = -side;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.42, 8), flangeMat);
  base.position.y = 0.21;
  lamp.add(base);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.14, 5.4, 8), poleMat);
  mast.position.y = 2.9;
  lamp.add(mast);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.22, 10), accentGlowMat);
  collar.position.y = 3.2;
  lamp.add(collar);

  const upperCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), accentGlowMat);
  upperCollar.position.y = 5.1;
  lamp.add(upperCollar);

  const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.11, 0.11), poleMat);
  lowerArm.position.set(inward * 0.48, 5.78, 0);
  lowerArm.rotation.z = side * 0.34;
  lamp.add(lowerArm);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), flangeMat);
  brace.position.set(inward * 0.35, 5.25, 0);
  brace.rotation.z = side * 0.62;
  lamp.add(brace);

  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.12), poleMat);
  upperArm.position.set(inward * 1.48, 6.08, 0);
  upperArm.rotation.z = side * 0.1;
  lamp.add(upperArm);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.42), headMat);
  housing.position.set(inward * 2.15, 6.14, 0);
  lamp.add(housing);

  const topAccent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.3), accentGlowMat);
  topAccent.position.set(inward * 2.15, 6.24, 0);
  lamp.add(topAccent);

  const ledLens = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.32), ledMat);
  ledLens.position.set(inward * 2.15, 6.04, 0);
  ledLens.userData.isRoadLampHead = true;
  lamp.add(ledLens);

  const poolAnchor = new THREE.Object3D();
  poolAnchor.position.set(inward * 2.15, -0.30, 0);
  poolAnchor.userData.isRoadLampPoolAnchor = true;
  poolAnchor.userData.poolRadius = 5.6;
  lamp.add(poolAnchor);

  return lamp;
}

export interface RoadsideLampOptions {
  side?: 1 | -1;
  bannerTex?: THREE.Texture;
  dualArm?: boolean;
  height?: number;
  armReach?: number;
  accentHex?: number;
  poleHex?: number;
}

export function buildRoadsideLampPost(options: RoadsideLampOptions = {}): THREE.Group {
  const {
    side = 1,
    bannerTex,
    dualArm = false,
    height = 6.0,
    armReach = 1.85,
    accentHex = 0xf59e0b,
    poleHex = 0x334155,
  } = options;

  const lamp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: poleHex, metalness: 0.76, roughness: 0.3 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.46 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.32 });
  const accentRingMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.22,
    roughness: 0.28,
  });
  accentRingMat.userData.dynamicLampGlow = true;
  const headMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.28 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe8e4d8,
    emissive: 0xffe6a3,
    emissiveIntensity: 0.3,
    roughness: 0.18,
  });
  ledMat.userData.dynamicLampGlow = true;

  // 1. Cast-iron stepped octagonal pedestal & bolted anchor flange (grounded at y = 0)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, 0.42, 8), baseMat);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  lamp.add(plinth);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 8), collarMat);
  flange.position.y = 0.49;
  lamp.add(flange);

  // 2. Two-stage tapered steel mast + machined decorative collars & illuminated safety ring
  const lowerH = Math.max(2.4, height * 0.48);
  const lowerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.145, lowerH, 8), poleMat);
  lowerShaft.position.y = 0.56 + lowerH * 0.5;
  lowerShaft.castShadow = true;
  lamp.add(lowerShaft);

  const midCollarY = 0.56 + lowerH;
  const midCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.18, 10), collarMat);
  midCollar.position.y = midCollarY;
  lamp.add(midCollar);

  const glowBand = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), accentRingMat);
  glowBand.position.y = midCollarY + 0.14;
  lamp.add(glowBand);

  const upperStart = midCollarY + 0.18;
  const upperH = Math.max(1.8, height - upperStart);
  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.105, upperH, 8), poleMat);
  upperShaft.position.y = upperStart + upperH * 0.5;
  upperShaft.castShadow = true;
  lamp.add(upperShaft);

  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.14, 8), collarMat);
  crownCap.position.y = height;
  lamp.add(crownCap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), collarMat);
  finial.position.y = height + 0.11;
  lamp.add(finial);

  // 3. Swept cantilever luminaire arm(s) + structural gusset brace + cobra-head LED housing
  const dirs: (1 | -1)[] = dualArm ? [-1, 1] : [-side as 1 | -1];
  for (const armDir of dirs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, height - 0.35, 0),
      new THREE.Vector3(armDir * armReach * 0.38, height + 0.24, 0),
      new THREE.Vector3(armDir * armReach * 0.88, height + 0.42, 0),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.052, 7, false), poleMat);
    armMesh.castShadow = true;
    lamp.add(armMesh);

    const gusset = new THREE.Mesh(new THREE.BoxGeometry(armReach * 0.52, 0.045, 0.045), collarMat);
    gusset.position.set(armDir * armReach * 0.24, height - 0.42, 0);
    gusset.rotation.z = armDir * 0.65;
    lamp.add(gusset);

    const headX = armDir * armReach;
    const headY = height + 0.42;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.15, 0.4), headMat);
    hood.position.set(headX, headY + 0.04, 0);
    hood.rotation.z = -armDir * 0.08;
    lamp.add(hood);

    const finRib = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.22), collarMat);
    finRib.position.set(headX - armDir * 0.04, headY + 0.13, 0);
    finRib.rotation.z = -armDir * 0.08;
    lamp.add(finRib);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.3), ledMat);
    lens.position.set(headX + armDir * 0.02, headY - 0.05, 0);
    lens.rotation.z = -armDir * 0.08;
    lens.userData.isRoadLampHead = true;
    lamp.add(lens);

    const poolAnchor = new THREE.Object3D();
    poolAnchor.position.set(headX + armDir * 0.65, 0.045, 0);
    poolAnchor.userData.isRoadLampPoolAnchor = true;
    poolAnchor.userData.poolRadius = dualArm ? 7.6 : 6.4;
    lamp.add(poolAnchor);
  }

  // 4. Optional Framed Double-Sided Lamp-Post Banner with mast clamps & top LED hood
  if (bannerTex) {
    const roadDir = -side;
    const bannerX = roadDir * 0.48;
    const bannerY = Math.min(height - 1.45, 4.45);
    const frameW = 3.12;
    const frameH = 1.3;

    // Two heavy mast clamp collars + horizontal steel bracket arms
    for (const dy of [-0.54, 0.54]) {
      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.12, 8), collarMat);
      clamp.position.set(0, bannerY + dy, 0);
      lamp.add(clamp);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(bannerX) + 0.35, 0.07, 0.09), collarMat);
      bracket.position.set(bannerX * 0.5, bannerY + dy, 0);
      lamp.add(bracket);
    }

    // Outer dark-steel lightbox bezel + brushed-gold top & bottom rails
    const frameBox = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.14), baseMat);
    frameBox.position.set(bannerX, bannerY, 0);
    frameBox.castShadow = true;
    lamp.add(frameBox);

    for (const dy of [-frameH * 0.5 - 0.035, frameH * 0.5 + 0.035]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.08, 0.07, 0.18), goldMat);
      rail.position.set(bannerX, bannerY + dy, 0);
      lamp.add(rail);
    }

    // Sleek overhead mini sign light bar
    const signHood = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.36), headMat);
    signHood.position.set(bannerX, bannerY + frameH * 0.5 + 0.12, 0);
    const signLed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.28), ledMat);
    signLed.position.set(bannerX, bannerY + frameH * 0.5 + 0.09, 0);
    lamp.add(signHood, signLed);

    const signGeometry = new THREE.PlaneGeometry(2.96, 1.18);
    const signMaterial = new THREE.MeshBasicMaterial({ map: bannerTex });

    const frontSign = new THREE.Mesh(signGeometry, signMaterial);
    frontSign.position.set(bannerX, bannerY, 0.08);
    lamp.add(frontSign);

    const backSign = new THREE.Mesh(signGeometry, signMaterial);
    backSign.position.set(bannerX, bannerY, -0.08);
    backSign.rotation.y = Math.PI;
    lamp.add(backSign);
  }

  return lamp;
}

export function buildFlyoverBannerArch(
  tex: THREE.CanvasTexture,
  spanWidth = 8.2,
  clearanceY = 5.05,
  accentColor = 0xfacc15
): THREE.Group {
  const arch = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.45 });
  const boardMat = new THREE.MeshBasicMaterial({ map: tex });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const half = spanWidth * 0.5;
  const topY = clearanceY + 1.05;

  for (const sx of [-half, half]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, topY, 8), steelMat);
    col.position.set(sx, topY * 0.5, 0);
    col.castShadow = true;
    arch.add(col);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 8), trimMat);
    collar.position.set(sx, topY - 0.3, 0);
    arch.add(collar);
  }

  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.55, 0.24, 0.28), steelMat);
  crossBeam.position.set(0, topY, 0);
  arch.add(crossBeam);

  const frameW = Math.max(6.8, spanWidth - 0.45);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.24, 1.84, 0.22), trimMat);
  frame.position.set(0, clearanceY, 0);
  arch.add(frame);

  const board = new THREE.Mesh(new THREE.BoxGeometry(frameW, 1.66, 0.26), boardMat);
  board.position.set(0, clearanceY, 0);
  arch.add(board);

  for (const lx of [-frameW * 0.32, 0, frameW * 0.32]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.62), bulbMat);
    lamp.position.set(lx, clearanceY + 1.0, 0);
    arch.add(lamp);
  }

  return arch;
}

export function buildRoadsideDirectionSign(
  tex: THREE.CanvasTexture,
  boardW = 5.8,
  boardH = 1.65
): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.35 });
  const backingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 });
  const boardMat = new THREE.MeshBasicMaterial({ map: tex });

  for (const sx of [-boardW * 0.34, boardW * 0.34]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.1, 8), postMat);
    post.position.set(sx, 2.05, 0);
    post.castShadow = true;
    g.add(post);
  }

  const backing = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.14, boardH + 0.14, 0.12), backingMat);
  backing.position.set(0, 4.15, -0.02);
  g.add(backing);

  const board = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.14), boardMat);
  board.position.set(0, 4.15, 0.02);
  g.add(board);

  return g;
}

function buildParkedJetliner(): THREE.Group {
  const plane = new THREE.Group();
  const fuselageMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.15,
    clearcoat: 0.7,
  });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.36, metalness: 0.22 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.35, metalness: 0.38 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22 });
  const strutMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.35 });

  // Grounded fuselage resting cleanly on landing gear (fuselage center y = 2.65)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 22, 16), fuselageMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 2.65;
  body.castShadow = true;
  plane.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.6, 16), fuselageMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 2.55, -13.3);
  plane.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.2, 16), fuselageMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 2.75, 13.1);
  plane.add(tailCone);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 1.6), darkMat);
  cockpit.position.set(0, 3.25, -11.4);
  plane.add(cockpit);

  // Red-green tail fin
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 3.4), redMat);
  fin.position.set(0, 5.6, 10.6);
  fin.rotation.x = -0.34;
  plane.add(fin);

  const finBand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.4, 3.2), greenMat);
  finBand.position.set(0, 4.2, 10.2);
  finBand.rotation.x = -0.34;
  plane.add(finBand);

  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.24, 3.1), wingMat);
    wing.position.set(side * 6.0, 2.15, 0.8);
    wing.rotation.y = side * -0.38;
    wing.castShadow = true;
    plane.add(wing);

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.18, 1.7), wingMat);
    hStab.position.set(side * 2.4, 2.95, 11.4);
    hStab.rotation.y = side * -0.3;
    plane.add(hStab);

    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.64, 3.1, 12), greenMat);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(side * 4.5, 1.45, -0.4);
    plane.add(engine);

    // Main landing gear strut + tires touching y = 0
    const mainStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 8), strutMat);
    mainStrut.position.set(side * 1.65, 1.05, 1.2);
    plane.add(mainStrut);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 10), darkMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(side * 1.65, 0.46, 1.2);
    plane.add(tire);
  }

  // Nose landing gear strut + tire
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.7, 8), strutMat);
  noseStrut.position.set(0, 0.95, -9.2);
  plane.add(noseStrut);
  const noseTire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10), darkMat);
  noseTire.rotation.z = Math.PI / 2;
  noseTire.position.set(0, 0.36, -9.2);
  plane.add(noseTire);

  return plane;
}

/**
 * Builds Hazrat Shahjalal International Airport (HSIA) roadside scene on the West side
 * of Airport Road, flush with the sidewalk curb (x <= SPINE_X - 13.5).
 */
export function buildAirportComplex(textures: ProceduralTextureSet): {
  group: THREE.Group;
  solidBuildings: { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[];
} {
  const group = new THREE.Group();
  const solidBuildings: { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  const concourseMat = new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.58, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x222b36, roughness: 0.42, metalness: 0.35 });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x264c6b,
    roughness: 0.28,
    metalness: 0.28,
    clearcoat: 0.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2b38,
    roughness: 0.14,
    metalness: 0.24,
    clearcoat: 0.88,
    envMapIntensity: 1.4,
    emissive: 0x8ea4b8,
    emissiveIntensity: 0.06,
  });
  glassMat.userData.dynamicGlassGlow = true;
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0x333840, roughness: 0.88 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x385426, roughness: 0.92 });
  const runwayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const taxiYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // 1. Landscaped Airport Front Lawn & Drop-off Plaza (local x = -34 .. -14, stays cleanly west of sidewalk)
  const frontLawn = new THREE.Mesh(new THREE.PlaneGeometry(22, 220), lawnMat);
  frontLawn.rotation.x = -Math.PI / 2;
  frontLawn.position.set(-24, 0.014, 0);
  group.add(frontLawn);

  const dropoffDrive = new THREE.Mesh(new THREE.PlaneGeometry(11, 145), plazaMat);
  dropoffDrive.rotation.x = -Math.PI / 2;
  dropoffDrive.position.set(-25, 0.02, 0);
  dropoffDrive.receiveShadow = true;
  group.add(dropoffDrive);

  // 2. Main Terminal Concourse (3 sleek bays along local x = -43, total length 116m)
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(19, 11.0, 114), concourseMat);
  terminal.position.set(-43, 5.5, 0);
  terminal.castShadow = true;
  terminal.receiveShadow = true;
  group.add(terminal);

  const roofFascia = new THREE.Mesh(new THREE.BoxGeometry(22, 1.0, 118), trimMat);
  roofFascia.position.set(-43, 11.4, 0);
  group.add(roofFascia);

  // Cantilevered blue departure canopy + bay columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 102), canopyMat);
  canopy.position.set(-29.5, 7.6, 0);
  canopy.rotation.z = -0.05;
  canopy.castShadow = true;
  group.add(canopy);

  const glassCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.4, 104), glassMat);
  glassCurtain.position.set(-33.4, 4.6, 0);
  group.add(glassCurtain);

  for (let pz = -44; pz <= 44; pz += 14.5) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 7.6, 8), pillarMat);
    col.position.set(-25.4, 3.8, pz);
    col.castShadow = true;
    group.add(col);
  }

  // Integrated terminal rooftop fascia sign (cleanly mounted on roof edge facing East/South-East)
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 3.2, 28),
    new THREE.MeshBasicMaterial({ map: textures.airportSigns.terminalFacade })
  );
  roofSign.position.set(-32.2, 13.0, 0);
  group.add(roofSign);

  const southCantileverSign = new THREE.Mesh(
    new THREE.BoxGeometry(18, 3.0, 0.36),
    new THREE.MeshBasicMaterial({ map: textures.airportSigns.terminalFacade })
  );
  southCantileverSign.position.set(-29.5, 11.4, 58);
  southCantileverSign.rotation.y = 0.22;
  group.add(southCantileverSign);

  solidBuildings.push({
    id: 'HSIA_Terminal_Concourse',
    minX: -54,
    maxX: -24,
    minZ: -58,
    maxZ: 58,
  });

  // 3. Sleek Air Traffic Control (ATC) Tower (local x = -60, z = +72, height 28m)
  const atcBase = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 8), concourseMat);
  atcBase.position.set(-60, 2.5, 72);
  atcBase.castShadow = true;
  group.add(atcBase);

  const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.5, 18.5, 12), concourseMat);
  atcShaft.position.set(-60, 14.2, 72);
  atcShaft.castShadow = true;
  group.add(atcShaft);

  const atcCabBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 2.0, 1.8, 12), trimMat);
  atcCabBase.position.set(-60, 24.3, 72);
  group.add(atcCabBase);

  const atcCabGlass = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.8, 2.5, 12), glassMat);
  atcCabGlass.position.set(-60, 26.4, 72);
  group.add(atcCabGlass);

  const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, 1.1, 12), trimMat);
  atcRoof.position.set(-60, 28.2, 72);
  group.add(atcRoof);

  const atcMast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.5, 8), pillarMat);
  atcMast.position.set(-60, 30.8, 72);
  group.add(atcMast);

  const atcBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), beaconMat);
  atcBeacon.position.set(-60, 33.2, 72);
  group.add(atcBeacon);

  // 4. Apron & Runway (local x = -98 .. -56, z = -155 .. +155)
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(42, 310), runwayMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(-79, 0.016, 0);
  tarmac.receiveShadow = true;
  group.add(tarmac);

  for (let rz = -140; rz <= 140; rz += 24) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 12), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(-87, 0.024, rz);
    group.add(dash);

    const edgeBulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.4), taxiYellowMat);
    edgeBulb.position.set(-67, 0.06, rz);
    group.add(edgeBulb);
  }
  for (const tz of [-138, 138]) {
    for (let kx = -95; kx <= -79; kx += 3.0) {
      const pianoKey = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 10), stripeMat);
      pianoKey.rotation.x = -Math.PI / 2;
      pianoKey.position.set(kx, 0.025, tz);
      group.add(pianoKey);
    }
  }

  // 5. Two Grounded Biman-style Jetliners resting cleanly on landing gear at the apron gates
  const jet1 = buildParkedJetliner();
  jet1.position.set(-66, 0, -24);
  jet1.rotation.y = Math.PI * 0.24;
  group.add(jet1);

  const jet2 = buildParkedJetliner();
  jet2.position.set(-66, 0, 28);
  jet2.rotation.y = Math.PI * 0.2;
  group.add(jet2);

  return { group, solidBuildings };
}

/**
 * Upgraded Corporate Flagship Hero MotoCorp Showroom Plaza at Tejgaon (Game Start Hub).
 * Anchored so local x=+1.1 sits on the northbound road edge, building pavilion behind sidewalk.
 */
export function buildTejgaonFlagshipShowroom(textures: ProceduralTextureSet): {
  group: THREE.Group;
  displayBikes: THREE.Object3D[];
  attendants: ShowroomStaffInstance[];
} {
  const showroom = new THREE.Group();
  const displayBikes: THREE.Object3D[] = [];
  const attendants: ShowroomStaffInstance[] = [];

  // 1. Wide Road-Side Rollout & Stopping Pad (5.8 x 30m)
  const padMat = new THREE.MeshStandardMaterial({
    map: textures.showroomPad,
    roughness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 30.0), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(1.1, 0.036, 0);
  pad.receiveShadow = true;
  showroom.add(pad);

  const crimsonMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.26, clearcoat: 0.8 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.2 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68, metalness: 0.08 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.4,
  });

  // 2. Flagship Concrete Forecourt & Elevated Two-Bay Glass Pavilion (local x = -3.5 .. -17.5, z = -17 .. +17)
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.26, 35.5), floorMat);
  forecourt.position.set(-10.5, 0.13, 0);
  forecourt.receiveShadow = true;
  showroom.add(forecourt);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.2, 34.4), graniteMat);
  backWall.position.set(-17.4, 3.7, 0);
  backWall.castShadow = true;
  showroom.add(backWall);

  for (const ez of [-17.1, 17.1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(13.6, 7.2, 0.4), darkSteelMat);
    sideWall.position.set(-10.6, 3.7, ez);
    showroom.add(sideWall);
  }

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.0, 33.4), glassMat);
  frontGlass.position.set(-3.85, 3.25, 0);
  showroom.add(frontGlass);

  for (const pz of [-16.8, -8.4, 0, 8.4, 16.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.3, 0.5), crimsonMat);
    col.position.set(-3.7, 3.65, pz);
    col.castShadow = true;
    showroom.add(col);
  }

  // 3. Double-Height Cantilevered Hero Flagship Roof & Red-Gold Fascia
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.85, 36.2), darkSteelMat);
  roof.position.set(-10.1, 7.65, 0);
  roof.castShadow = true;
  showroom.add(roof);

  const fasciaRed = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.55, 36.4), crimsonMat);
  fasciaRed.position.set(-10.1, 7.0, 0);
  showroom.add(fasciaRed);

  const fasciaGold = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.16, 36.5), goldMat);
  fasciaGold.position.set(-10.1, 6.66, 0);
  showroom.add(fasciaGold);

  // 4. Prominent Rooftop Flagship Signboard Facing Highway (+X) & End Gantries
  const flagshipBoardHousing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.3, 29.0), darkSteelMat);
  flagshipBoardHousing.position.set(-2.35, 9.75, 0);
  showroom.add(flagshipBoardHousing);

  const flagshipBoardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 29.2), goldMat);
  flagshipBoardTrim.position.set(-2.35, 11.45, 0);
  showroom.add(flagshipBoardTrim);

  const flagshipSign = new THREE.Mesh(
    new THREE.PlaneGeometry(28.4, 3.05),
    new THREE.MeshBasicMaterial({ map: textures.tejgaonFlagshipSign })
  );
  flagshipSign.position.set(-2.05, 9.75, 0);
  flagshipSign.rotation.y = Math.PI / 2;
  showroom.add(flagshipSign);

  const bannerMat = new THREE.MeshBasicMaterial({ map: textures.showroomBanner });
  for (const endDir of [-1, 1] as const) {
    const endSign = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 2.8), bannerMat);
    endSign.position.set(-10.1, 9.5, endDir * 18.18);
    if (endDir < 0) endSign.rotation.y = Math.PI;
    showroom.add(endSign);
  }

  // Hero Dealership Totem Pylon at the front departure corner
  const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.2, 0.5), darkSteelMat);
  pylonBody.position.set(-2.7, 2.6, -18.2);
  const pylonMat = new THREE.MeshBasicMaterial({ map: textures.showroomPylonSign });
  const pylonFront = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 4.6), pylonMat);
  pylonFront.position.set(-2.7, 2.7, -17.92);
  const pylonBack = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 4.6), pylonMat);
  pylonBack.position.set(-2.7, 2.7, -18.48);
  pylonBack.rotation.y = Math.PI;
  showroom.add(pylonBody, pylonFront, pylonBack);

  // 5. Three Rotating Hero Display Bikes inside Pavilion + Two Parked Outdoor Bikes on Apron
  const displayDefs: { id: BikeTierId; z: number }[] = [
    { id: 'thriller_160r', z: -9.5 },
    { id: 'xtreme_160r', z: 0 },
    { id: 'karizma_210', z: 9.5 },
  ];
  for (const def of displayDefs) {
    const turntable = new THREE.Group();
    turntable.position.set(-8.6, 0.28, def.z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, 0.24, 24), crimsonMat);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.92, 0.08, 24), goldMat);
    ring.position.y = 0.12;
    turntable.add(disc, ring);
    const bikeRig = buildHeroMotorcycle(textures, def.id);
    bikeRig.group.scale.setScalar(1.18);
    bikeRig.group.position.set(0, 0.14, 0);
    bikeRig.group.rotation.y = 0.45;
    turntable.add(bikeRig.group);
    showroom.add(turntable);
    displayBikes.push(turntable);
  }

  for (const [idx, pz] of [-13.5, 13.5].entries()) {
    const outdoorBike = buildHeroMotorcycle(textures, idx === 0 ? 'karizma_210' : 'glamour_125');
    outdoorBike.group.scale.setScalar(0.86);
    outdoorBike.group.position.set(-2.55, 0.04, pz);
    outdoorBike.group.rotation.y = -Math.PI * 0.22;
    showroom.add(outdoorBike.group);
  }

  // 6. Four Uniformed Hero Attendants along the Flagship Forecourt welcoming riders
  const baseYaw = Math.PI / 2;
  for (const [i, pz] of [-10.5, -3.5, 3.5, 10.5].entries()) {
    const rig = buildShowroomAttendant((i % 3) as 0 | 1 | 2);
    const localX = -2.45;
    rig.group.position.set(localX, 0.04, pz);
    rig.group.rotation.y = baseYaw;
    showroom.add(rig.group);
    attendants.push({
      rig,
      localX,
      localZ: pz,
      baseYaw,
    });
  }

  return { group: showroom, displayBikes, attendants };
}

export type LandmarkStyle = 'industrial' | 'tower' | 'plaza' | 'stadium' | 'resort' | 'railway' | 'aviation';

/**
 * Clean, basic composite landmark building + bold roadside billboard along Mohakhali -> Uttara.
 * `side === -1` places building on West side facing East; `side === 1` on East side facing West.
 */
export function buildRoadsideLandmarkScene(
  billboardTex: THREE.CanvasTexture,
  facadeTex: THREE.CanvasTexture,
  side: -1 | 1,
  style: LandmarkStyle
): { group: THREE.Group; halfW: number; halfD: number; centerOffsetX: number } {
  const g = new THREE.Group();
  const trimSlate = new THREE.MeshStandardMaterial({ color: 0x232b36, roughness: 0.46, metalness: 0.38 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2634,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.88,
    envMapIntensity: 1.4,
    emissive: 0x8ea4b8,
    emissiveIntensity: 0.06,
  });
  glassMat.userData.dynamicGlassGlow = true;
  const pbr = facadeTex.userData?.pbr as
    | { roughnessMap?: THREE.Texture; bumpMap?: THREE.Texture; emissiveMap?: THREE.Texture }
    | undefined;
  const wallFacadeMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughnessMap: pbr?.roughnessMap,
    bumpMap: pbr?.bumpMap,
    bumpScale: 0.05,
    emissiveMap: pbr?.emissiveMap,
    emissive: pbr?.emissiveMap ? 0xffe8c2 : 0x000000,
    emissiveIntensity: pbr?.emissiveMap ? 0.04 : 0,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.95,
  });
  wallFacadeMat.userData.dynamicWindowGlow = Boolean(pbr?.emissiveMap);
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.78, metalness: 0.04 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.34 });

  // Place building compound cleanly behind sidewalk (outer road curb is at ±10.4, sidewalk ends ±13.6)
  // Default building center sits at side * 26.5 (inner edge ~ side * 17.5..19)
  let halfW = 8.5;
  let halfD = 15;
  let centerOffsetX = side * 26.5;
  let boardY = 7.4;

  if (style === 'stadium') {
    halfW = 10.5;
    halfD = 32;
    centerOffsetX = side * 28.5;
    const bowlWall = new THREE.Mesh(
      new THREE.BoxGeometry(21, 10.5, 64),
      new THREE.MeshStandardMaterial({ color: 0x2f4f30, roughness: 0.84 })
    );
    bowlWall.position.set(centerOffsetX, 5.25, 0);
    bowlWall.castShadow = true;
    bowlWall.receiveShadow = true;
    g.add(bowlWall);

    const upperStand = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 60), creamWallMat);
    upperStand.position.set(centerOffsetX, 12.6, 0);
    g.add(upperStand);

    const roofHood = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.8, 52), trimSlate);
    roofHood.position.set(centerOffsetX - side * 5.2, 15.2, 0);
    g.add(roofHood);

    // Corner stadium floodlight masts
    const lampGlow = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      emissive: 0xfff0c2,
      emissiveIntensity: 0.25,
    });
    lampGlow.userData.dynamicLampGlow = true;
    for (const fz of [-27, 27]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 25, 8), postMat);
      mast.position.set(centerOffsetX - side * 7.5, 12.5, fz);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 4.2), lampGlow);
      bank.position.set(centerOffsetX - side * 7.5, 25.4, fz);
      g.add(mast, bank);
    }
    boardY = 6.5;
  } else if (style === 'tower') {
    halfW = 9.0;
    halfD = 14;
    centerOffsetX = side * 27.0;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(18.5, 4.2, 30), trimSlate);
    podium.position.set(centerOffsetX, 2.1, 0);
    g.add(podium);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(16, 26, 25), wallFacadeMat);
    shaft.position.set(centerOffsetX, 17.2, 0);
    shaft.castShadow = true;
    g.add(shaft);

    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.3, 23, 21), glassMat);
    curtain.position.set(centerOffsetX - side * 8.1, 17.5, 0);
    g.add(curtain);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.8, 25.8), trimSlate);
    crown.position.set(centerOffsetX, 31.1, 0);
    g.add(crown);
    boardY = 7.4;
  } else if (style === 'resort') {
    halfW = 10.0;
    halfD = 26;
    centerOffsetX = side * 28.0;
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(19, 13.5, 52),
      new THREE.MeshStandardMaterial({ color: 0xe7d5be, roughness: 0.72, metalness: 0.06 })
    );
    wing.position.set(centerOffsetX, 6.75, 0);
    wing.castShadow = true;
    g.add(wing);

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 8.5, 46), glassMat);
    glassBand.position.set(centerOffsetX - side * 9.55, 7.6, 0);
    g.add(glassBand);

    const porteCochere = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.65, 16), trimSlate);
    porteCochere.position.set(centerOffsetX - side * 11.2, 4.6, 0);
    g.add(porteCochere);
    boardY = 6.6;
  } else if (style === 'railway') {
    halfW = 9.0;
    halfD = 27;
    centerOffsetX = side * 27.0;
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(17, 9.5, 54),
      new THREE.MeshStandardMaterial({ color: 0x244f3c, roughness: 0.72, metalness: 0.06 })
    );
    hall.position.set(centerOffsetX, 4.75, 0);
    hall.castShadow = true;
    g.add(hall);

    const portico = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.7, 34), creamWallMat);
    portico.position.set(centerOffsetX - side * 9.8, 5.4, 0);
    g.add(portico);

    const clockTower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 17, 6.5), creamWallMat);
    clockTower.position.set(centerOffsetX - side * 4.5, 8.5, 0);
    g.add(clockTower);
    boardY = 7.0;
  } else if (style === 'aviation') {
    halfW = 9.5;
    halfD = 22;
    centerOffsetX = side * 27.5;
    const hq = new THREE.Mesh(new THREE.BoxGeometry(18, 16, 44), creamWallMat);
    hq.position.set(centerOffsetX, 8.0, 0);
    hq.castShadow = true;
    g.add(hq);

    const greenBand = new THREE.Mesh(
      new THREE.BoxGeometry(18.3, 1.4, 44.3),
      new THREE.MeshStandardMaterial({ color: 0x1f5944, roughness: 0.52 })
    );
    greenBand.position.set(centerOffsetX, 15.2, 0);
    g.add(greenBand);

    const redRibbon = new THREE.Mesh(
      new THREE.BoxGeometry(18.4, 0.55, 44.4),
      new THREE.MeshStandardMaterial({ color: 0xb5342b, roughness: 0.45 })
    );
    redRibbon.position.set(centerOffsetX, 14.1, 0);
    g.add(redRibbon);
    boardY = 7.4;
  } else if (style === 'industrial') {
    halfW = 9.0;
    halfD = 18;
    centerOffsetX = side * 27.0;
    const plant = new THREE.Mesh(
      new THREE.BoxGeometry(17, 10.5, 36),
      new THREE.MeshStandardMaterial({ color: 0x7c342b, roughness: 0.82 })
    );
    plant.position.set(centerOffsetX, 5.25, 0);
    plant.castShadow = true;
    g.add(plant);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.1, 36.6), creamWallMat);
    trim.position.set(centerOffsetX, 10.8, 0);
    g.add(trim);
    boardY = 6.8;
  } else {
    // 'plaza'
    halfW = 8.5;
    halfD = 16;
    centerOffsetX = side * 26.5;
    const block = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 32), wallFacadeMat);
    block.position.set(centerOffsetX, 7.5, 0);
    block.castShadow = true;
    g.add(block);

    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 10.5, 26), glassMat);
    glassFront.position.set(centerOffsetX - side * 8.12, 7.8, 0);
    g.add(glassFront);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.85, 32.8), trimSlate);
    roofCap.position.set(centerOffsetX, 15.4, 0);
    g.add(roofCap);
    boardY = 6.8;
  }

  // Prominent Roadside Landmark Billboard (angled smoothly toward northbound riders)
  const boardGroup = new THREE.Group();
  const poleX = side * 14.6;
  const poleZ = halfD * 0.45;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, boardY, 8), postMat);
  mast.position.y = boardY * 0.5;
  mast.castShadow = true;
  boardGroup.add(mast);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.3, 0.34), trimSlate);
  frame.position.y = boardY + 1.8;
  boardGroup.add(frame);

  const boardMat = new THREE.MeshBasicMaterial({ map: billboardTex });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 4.0), boardMat);
  frontFace.position.set(0, boardY + 1.8, 0.19);
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 4.0), boardMat);
  backFace.position.set(0, boardY + 1.8, -0.19);
  backFace.rotation.y = Math.PI;
  boardGroup.add(frontFace, backFace);

  boardGroup.position.set(poleX, 0, poleZ);
  boardGroup.rotation.y = side === -1 ? 0.36 : -0.36;
  g.add(boardGroup);

  return { group: g, halfW, halfD, centerOffsetX };
}

export function buildPoliceHelicopter(textures: ProceduralTextureSet): PoliceHelicopterRig {
  const group = new THREE.Group();

  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.28,
    metalness: 0.45,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.15,
  });
  const stripeBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.32,
    metalness: 0.25,
  });
  const stripeRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x082f49,
    roughness: 0.08,
    metalness: 0.75,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.8,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.35,
  });
  const tipYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });

  // 1. Primary Fuselage Cabin (facing -Z)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 3.6), navyMat);
  cabin.position.set(0, 0.95, 0);
  group.add(cabin);

  // Lower white livery belly fairing
  const belly = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.48, 3.45), whiteMat);
  belly.position.set(0, 0.5, 0.05);
  group.add(belly);

  // Side Police Livery Stripes & Door Panels
  for (const sx of [-1, 1]) {
    const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 3.35), stripeBlueMat);
    blueStripe.position.set(sx * 0.89, 0.78, 0);
    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 3.2), stripeRedMat);
    redStripe.position.set(sx * 0.89, 0.64, 0.04);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 1.55), glassMat);
    sideWin.position.set(sx * 0.88, 1.15, -0.45);
    const liveryPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.48),
      new THREE.MeshBasicMaterial({ map: textures.policeLivery })
    );
    liveryPlate.position.set(sx * 0.91, 0.86, 0.45);
    liveryPlate.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(blueStripe, redStripe, sideWin, liveryPlate);
  }

  // Tapered Nose Cone & Wrap-Around Cockpit Canopy
  const noseLower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.72, 1.35), navyMat);
  noseLower.position.set(0, 0.68, -2.15);
  noseLower.rotation.x = 0.22;
  group.add(noseLower);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 1.48), glassMat);
  canopy.position.set(0, 1.06, -1.92);
  canopy.rotation.x = 0.42;
  group.add(canopy);

  // Dorsal Twin-Turbine Cowling & Exhaust Pipes
  const engineCowling = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 2.35), whiteMat);
  engineCowling.position.set(0, 1.78, 0.22);
  group.add(engineCowling);

  for (const sx of [-0.34, 0.34]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.55, 10), metalMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(sx, 1.8, 1.45);
    group.add(exhaust);
  }

  // 2. Tail Boom, Horizontal Stabilizers & Vertical Tail Fin (+Z)
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 4.1), navyMat);
  tailBoom.position.set(0, 1.28, 3.35);
  tailBoom.rotation.x = -0.05;
  group.add(tailBoom);

  const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 3.6), whiteMat);
  tailStripe.position.set(0, 1.24, 3.25);
  tailStripe.rotation.x = -0.05;
  group.add(tailStripe);

  const horizStab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.52), stripeBlueMat);
  horizStab.position.set(0, 1.3, 4.35);
  group.add(horizStab);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.82), navyMat);
  tailFin.position.set(0, 1.88, 5.18);
  tailFin.rotation.x = -0.24;
  group.add(tailFin);

  const tailFinAccent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.72), stripeRedMat);
  tailFinAccent.position.set(0, 2.28, 5.28);
  tailFinAccent.rotation.x = -0.24;
  group.add(tailFinAccent);

  // 3. Tubular Landing Skids & Struts
  for (const sx of [-0.92, 0.92]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.85, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.08, -0.15);
    group.add(skid);

    for (const sz of [-0.95, 0.85]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 8), metalMat);
      strut.position.set(sx * 0.76, 0.32, sz);
      strut.rotation.z = sx > 0 ? 0.42 : -0.42;
      group.add(strut);
    }
  }

  // 4. Compact Fuselage-Mounted Strobe Beacons ONLY (Zero overhead downward lights/cones!)
  const beaconLeftMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 2.4,
  });
  const beaconRightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.4,
  });
  const tailBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), beaconRightMat);
  tailBeacon.position.set(0, 2.66, 5.38);
  const bellyBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), beaconLeftMat);
  bellyBeacon.position.set(0, 0.23, -1.15);
  group.add(tailBeacon, bellyBeacon);

  // 5. Spinning Main Rotor Assembly (4 high-contrast tipped blades + subtle blur ring)
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.22, -0.05);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.42, 10), metalMat);
  mast.position.y = -0.14;
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 12), metalMat);
  hubCap.position.y = 0.08;
  mainRotor.add(mast, hubCap);

  const rotorBlurDisc = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 4.35, 36),
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  rotorBlurDisc.rotation.x = -Math.PI / 2;
  rotorBlurDisc.position.y = 0.08;
  mainRotor.add(rotorBlurDisc);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI) / 2;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.04, 0.28), bladeMat);
    blade.position.set(2.02, 0.11, 0);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.045, 0.29), tipYellowMat);
    tip.position.set(4.12, 0.11, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.046, 0.29), whiteMat);
    stripe.position.set(3.65, 0.11, 0);

    arm.add(blade, tip, stripe);
    mainRotor.add(arm);
  }
  group.add(mainRotor);

  // 6. Spinning Tail Rotor Assembly (port side of tail fin)
  const tailRotor = new THREE.Group();
  tailRotor.position.set(-0.22, 1.92, 5.26);

  const tailHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10), metalMat);
  tailHub.rotation.z = Math.PI / 2;
  tailRotor.add(tailHub);

  for (let i = 0; i < 4; i++) {
    const tArm = new THREE.Group();
    tArm.rotation.x = (i * Math.PI) / 2;

    const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.68, 0.12), bladeMat);
    tBlade.position.set(-0.06, 0.36, 0);
    const tTip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.125), tipYellowMat);
    tTip.position.set(-0.06, 0.76, 0);
    tArm.add(tBlade, tTip);
    tailRotor.add(tArm);
  }
  group.add(tailRotor);

  return {
    group,
    mainRotor,
    tailRotor,
    beaconLeftMat,
    beaconRightMat,
  };
}

export function buildPoliceArrestSquad(textures: ProceduralTextureSet): PoliceArrestSquadRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 }); // DMP Police navy-blue
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.45 }); // High-vis Dhaka police vest
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 });

  const makeOfficer = (offsetX: number) => {
    const officer = new THREE.Group();
    officer.position.set(offsetX, 0, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), shirtMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    officer.add(torso);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.26), vestMat);
    vest.position.y = 1.1;
    officer.add(vest);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 10), skinMat);
    head.position.y = 1.56;
    officer.add(head);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.11, 10), capMat);
    cap.position.y = 1.7;
    const capPeak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.14), capMat);
    capPeak.position.set(0, 1.66, 0.14);
    officer.add(cap, capPeak);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.18), pantsMat);
    leftLeg.position.set(-0.12, 0.36, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.18), pantsMat);
    rightLeg.position.set(0.12, 0.36, 0);
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.24), bootMat);
    bootL.position.set(0, -0.32, 0.03);
    leftLeg.add(bootL);
    const bootR = bootL.clone();
    rightLeg.add(bootR);
    officer.add(leftLeg, rightLeg);

    // Shoulder-pivoted arms so both hands lift straight up overhead to hold the player!
    const armsGroup = new THREE.Group();
    armsGroup.position.set(0, 1.34, 0);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.14), shirtMat);
      arm.position.set(sx * 0.28, -0.22, 0);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
      hand.position.set(0, -0.3, 0);
      arm.add(hand);
      armsGroup.add(arm);
    }
    officer.add(armsGroup);

    group.add(officer);
    return { officer, leftLeg, rightLeg, armsGroup };
  };

  const a = makeOfficer(-0.52);
  const b = makeOfficer(0.52);

  // Captive Hero Rider (wearing the Hero T-shirt!) carried overhead in the officers' hands
  const captiveRider = new THREE.Group();
  captiveRider.position.set(0, 1.98, 0);

  const riderTorso = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.24),
    new THREE.MeshStandardMaterial({ map: textures.heroRiderTshirt, roughness: 0.6 })
  );
  riderTorso.rotation.z = Math.PI / 2; // carried sideways/overhead across both officers' hands!
  captiveRider.add(riderTorso);

  const riderHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2, metalness: 0.4 })
  );
  riderHelmet.position.set(-0.44, 0.05, 0);
  const riderVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1 })
  );
  riderVisor.position.set(-0.49, 0.06, 0.08);
  captiveRider.add(riderHelmet, riderVisor);

  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
  const redSleeveMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

  const captiveArmL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), redSleeveMat);
  captiveArmL.position.set(-0.18, 0.22, -0.2);
  const captiveArmR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), redSleeveMat);
  captiveArmR.position.set(-0.18, 0.22, 0.2);
  const captiveLegL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), jeansMat);
  captiveLegL.position.set(0.48, -0.04, -0.1);
  const captiveLegR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), jeansMat);
  captiveLegR.position.set(0.48, -0.04, 0.1);

  captiveRider.add(captiveArmL, captiveArmR, captiveLegL, captiveLegR);
  captiveRider.visible = false;
  group.add(captiveRider);

  return {
    group,
    officerA: a.officer,
    officerB: b.officer,
    leftLegA: a.leftLeg,
    rightLegA: a.rightLeg,
    leftLegB: b.leftLeg,
    rightLegB: b.rightLeg,
    armsGroupA: a.armsGroup,
    armsGroupB: b.armsGroup,
    captiveRider,
    captiveArmL,
    captiveArmR,
    captiveLegL,
    captiveLegR,
  };
}

export function buildPoliceBikeRig(textures: ProceduralTextureSet, variantIdx = 0): TrafficModelRig {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  addContactShadow(group, textures.contactShadow, 1.15, 2.35);

  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.25,
    clearcoat: 0.85,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x0f2557,
    roughness: 0.35,
    metalness: 0.35,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({
    color: variantIdx % 2 === 0 ? 0x84cc16 : 0x38bdf8,
    roughness: 0.45,
  });
  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x0f2557, roughness: 0.65 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.2,
    clearcoat: 0.9,
  });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1, metalness: 0.85 });

  const makeBikeWheel = (zPos: number) => {
    const wg = new THREE.Group();
    wg.position.set(0, 0.32, zPos);
    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.08, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 })
    );
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.11, 12),
      chromeMat
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    group.add(wg);
    wheels.push(wg);
  };

  makeBikeWheel(-0.76);
  makeBikeWheel(0.74);

  // Chassis, Engine & Twin Chrome Exhausts
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 1.15), darkMetal);
  frame.position.set(0, 0.56, 0.02);
  group.add(frame);

  for (const sx of [-0.18, 0.18]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.85, 8), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx, 0.42, 0.38);
    group.add(pipe);
  }

  // Front Fork, Police Fairing Cowl, Windscreen & Headlight
  for (const sx of [-0.11, 0.11]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), chromeMat);
    fork.position.set(sx, 0.64, -0.58);
    fork.rotation.x = -0.36;
    group.add(fork);
  }

  const frontFairing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.44), whiteMat);
  frontFairing.position.set(0, 0.9, -0.52);
  frontFairing.rotation.x = 0.18;
  group.add(frontFairing);

  const fairingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.36), navyMat);
  fairingStripe.position.set(0, 0.84, -0.52);
  group.add(fairingStripe);

  const windscreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.28, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.1 })
  );
  windscreen.position.set(0, 1.15, -0.56);
  windscreen.rotation.x = -0.55;
  group.add(windscreen);

  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 2.2 })
  );
  headlight.position.set(0, 0.88, -0.75);
  group.add(headlight);

  // Fuel Tank, Saddle, Side Panniers & DMP Tail Strobe Pole
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.56), whiteMat);
  tank.position.set(0, 0.86, -0.14);
  const tankBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.5), navyMat);
  tankBand.position.set(0, 0.87, -0.14);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.56), seatMat);
  seat.position.set(0, 0.81, 0.36);
  group.add(tank, tankBand, seat);

  for (const sx of [-0.24, 0.24]) {
    const pannier = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.42), whiteMat);
    pannier.position.set(sx, 0.64, 0.56);
    const pannierBand = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.07, 0.4), navyMat);
    pannierBand.position.set(sx, 0.68, 0.56);
    group.add(pannier, pannierBand);
  }

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.09, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.8 })
  );
  taillight.position.set(0, 0.78, 0.86);
  group.add(taillight);

  // Flashing Police Red & Blue Strobes (on Front Cowl + Rear Police Strobe Pole)
  const lightbarLeftMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 2.6,
  });
  const lightbarRightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.6,
  });

  const strobePole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), chromeMat);
  strobePole.position.set(-0.18, 1.18, 0.82);
  const rearStrobeBlue = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lightbarLeftMat);
  rearStrobeBlue.position.set(-0.18, 1.56, 0.82);
  const frontStrobeBlue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), lightbarLeftMat);
  frontStrobeBlue.position.set(-0.18, 0.96, -0.71);
  const frontStrobeRed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), lightbarRightMat);
  frontStrobeRed.position.set(0.18, 0.96, -0.71);
  group.add(strobePole, rearStrobeBlue, frontStrobeBlue, frontStrobeRed);

  // Uniformed DMP Police Officer Rider
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.04, -0.44);
  group.add(handlebar);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.24), vestMat);
  torso.position.set(0, 1.18, 0.18);
  torso.rotation.x = 0.36;
  torso.castShadow = true;
  group.add(torso);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), helmetMat);
  helmet.position.set(0, 1.52, 0.0);
  const helmetBand = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.05, 12), navyMat);
  helmetBand.position.set(0, 1.5, 0.0);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.14), visorMat);
  visor.position.set(0, 1.51, -0.11);
  group.add(helmet, helmetBand, visor);

  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), uniformMat);
    arm.position.set(sx * 0.25, 1.16, -0.18);
    arm.rotation.x = 1.02;
    arm.rotation.z = sx * 0.16;
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.15), uniformMat);
    thigh.position.set(sx * 0.2, 0.78, 0.18);
    thigh.rotation.x = -0.65;
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), seatMat);
    shin.position.set(sx * 0.21, 0.54, 0.1);
    shin.rotation.x = 0.22;
    group.add(arm, thigh, shin);
  }

  return {
    group,
    wheels,
    halfWidth: 0.44,
    halfLength: 1.15,
    isLarge: false,
    lightbarLeftMat,
    lightbarRightMat,
  };
}






import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  buildExpandedDhakaCorridors,
  type RestRoomNode,
  type WorldChunk,
} from './corridors';
import {
  buildDhakaWelcomeArch,
  buildFuelStation,
  buildHighwayDirectionGantry,
  buildMetroRailViaductSegment,
  buildMetroStation,
  buildMetroTrain,
  buildNiloyHeroShowroom,
  buildRoadsideLampPost,
  buildTongStall,
  buildTrafficLight,
  type ShowroomAttendantRig,
  type TrafficLightRig,
} from './models';
import type { ProceduralTextureSet } from './textures';
import {
  CORRIDOR_CONFIG,
  GAME_CONFIG,
  NITOL_NILOY_SIGNS,
  type EnvironmentPresetId,
  type TrafficLightPhase,
} from './types';

export type { RestRoomNode };

export interface WorldBlock {
  index: number;
  baseZ: number;
  group: THREE.Group;
}

export interface IntersectionNode {
  baseX: number;
  baseZ: number;
  nsLightRigs: TrafficLightRig[];
  ewLightRigs: TrafficLightRig[];
  nsPhase: TrafficLightPhase;
  ewPhase: TrafficLightPhase;
  cycleOffset: number;
  violatedThisPass: boolean;
  bonusAwardedThisPass: boolean;
}

export interface SolidBuildingBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FuelStationNode {
  id: string;
  label: string;
  padMinX: number;
  padMaxX: number;
  padMinZ: number;
  padMaxZ: number;
  nozzleX: number;
  nozzleY: number;
  nozzleZ: number;
}

export interface ShowroomNode {
  id: string;
  labelBn: string;
  padMinX: number;
  padMaxX: number;
  padMinZ: number;
  padMaxZ: number;
}

export interface CityLane {
  id: string;
  axis: 'NS' | 'EW';
  fixedCoord: number;
  dir: 1 | -1;
  minRange: number;
  maxRange: number;
  isSignalizedEw?: boolean;
}

export interface LampLightNode {
  x: number;
  y: number;
  z: number;
}

export interface DhakaWorld {
  root: THREE.Group;
  groundPlane: THREE.Mesh;
  metroTrain: THREE.Group;
  blocks: WorldBlock[];
  chunks: WorldChunk[];
  intersections: IntersectionNode[];
  solidBuildings: SolidBuildingBox[];
  fuelStations: FuelStationNode[];
  showrooms: ShowroomNode[];
  restRooms: RestRoomNode[];
  cityLanes: CityLane[];
  lampLightNodes: LampLightNode[];
  updateAroundPlayer: (
    playerZ: number,
    elapsedSec: number,
    playerX?: number,
    forceSalute?: boolean,
    cullRange?: number,
    camFwdX?: number,
    camFwdZ?: number
  ) => void;
  applyThemeVisuals: (preset: EnvironmentPresetId) => void;
  isOnArterySidewalk: (x: number, z: number) => boolean;
}

export const GOLI_ALLEY_Z_POSITIONS: readonly number[] = [-80, -160, -320, -400, -480, -720, -800, -880];

function wrapLoopDelta(targetZ: number, refZ: number): number {
  const len = GAME_CONFIG.LOOP_LENGTH;
  if (!Number.isFinite(targetZ) || !Number.isFinite(refZ) || len <= 0) return 0;
  const half = len / 2;
  let d = (targetZ - refZ + half) % len;
  if (d < 0) d += len;
  return d - half;
}

function wrapAngleDiff(delta: number): number {
  if (!Number.isFinite(delta)) return 0;
  let d = (delta + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

interface DowntownBuildingMats {
  facadeMats: THREE.MeshStandardMaterial[];
  signMats: THREE.MeshBasicMaterial[];
  parapetMat: THREE.MeshStandardMaterial;
  tankMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
  shopGlassMat: THREE.MeshStandardMaterial;
  medCrossMat: THREE.MeshBasicMaterial;
  awningRedMat: THREE.MeshStandardMaterial;
  awningTealMat: THREE.MeshStandardMaterial;
  awningGoldMat: THREE.MeshStandardMaterial;
}

function createRoadsideBuilding(
  width: number,
  height: number,
  depth: number,
  facadeIdx: number,
  signIdx: number,
  addRooftopBillboard: boolean,
  faceDirX: number,
  mats: DowntownBuildingMats,
  doubleSidedX = false
): THREE.Group {
  const b = new THREE.Group();
  const isMedical = Boolean(NITOL_NILOY_SIGNS[signIdx % NITOL_NILOY_SIGNS.length]?.isMedical);
  const facadeMat = mats.facadeMats[facadeIdx % mats.facadeMats.length];
  const signMat = mats.signMats[signIdx % mats.signMats.length];
  const awningMat = isMedical
    ? mats.awningTealMat
    : (signIdx + facadeIdx) % 3 === 0
      ? mats.awningGoldMat
      : faceDirX < 0
        ? mats.awningRedMat
        : mats.awningTealMat;

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), facadeMat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  b.add(body);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.55, depth + 0.3), mats.parapetMat);
  parapet.position.y = height + 0.25;
  b.add(parapet);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.4, 8), mats.tankMat);
  tank.position.set(-faceDirX * 1.2, height + 1.15, 0);
  b.add(tank);

  const addShopFront = (dirX: number) => {
    const shopBand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, depth * 0.84), mats.shopGlassMat);
    shopBand.position.set(dirX * (width / 2 + 0.06), 1.45, 0);
    b.add(shopBand);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, depth * 0.82), awningMat);
    awning.position.set(dirX * (width / 2 + 0.65), 3.05, 0);
    awning.rotation.z = -dirX * 0.18;
    b.add(awning);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.95, Math.min(depth * 0.84, 8.6)),
      signMat
    );
    signBoard.position.set(dirX * (width / 2 + 0.16), 4.35, 0);
    b.add(signBoard);

    if (isMedical) {
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.42), mats.medCrossMat);
      crossV.position.set(dirX * (width / 2 + 0.16), height - 1.15, 0);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 1.45), mats.medCrossMat);
      crossH.position.set(dirX * (width / 2 + 0.16), height - 1.15, 0);
      b.add(crossV, crossH);
    }
  };

  addShopFront(faceDirX);
  if (doubleSidedX) {
    addShopFront(-faceDirX);
  }

  if (addRooftopBillboard) {
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.1, 0.24), mats.frameMat);
    legL.position.set(faceDirX * (width * 0.28), height + 1.05, -3.4);
    const legR = legL.clone();
    legR.position.z = 3.4;
    b.add(legL, legR);

    const roofBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 2.55, 8.9),
      signMat
    );
    roofBoard.position.set(faceDirX * (width * 0.28), height + 2.65, 0);
    b.add(roofBoard);
  }

  return b;
}

const SHARED_TREE_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
const SHARED_TREE_LEAF_MAT = new THREE.MeshStandardMaterial({ color: 0x2d5224, roughness: 0.86 });
const SHARED_FLAME_BLOOM_MAT = new THREE.MeshStandardMaterial({ color: 0xb83c28, roughness: 0.82 });
const SHARED_LEAF_BLOOM_MAT = new THREE.MeshStandardMaterial({ color: 0x3b612b, roughness: 0.82 });
const SHARED_FLAME_GOLD_MAT = new THREE.MeshStandardMaterial({ color: 0xd16628, roughness: 0.82 });
const SHARED_LEAF_GOLD_MAT = new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.82 });
const SHARED_PALM_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: 0x6b4d34, roughness: 0.92 });
const SHARED_PALM_FROND_MAT = new THREE.MeshStandardMaterial({ color: 0x2e5424, roughness: 0.85 });
const SHARED_SIGN_POLE_MAT = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.35 });
const SHARED_HOARDING_POLE_MAT = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.7, roughness: 0.35 });

function createKrishnachuraTree(scale = 1, isFlame = true): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.6 * scale, 6),
    SHARED_TREE_TRUNK_MAT
  );
  trunk.position.y = 1.3 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * scale, 0), SHARED_TREE_LEAF_MAT);
  c1.position.set(0, 3.05 * scale, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.05 * scale, 0),
    isFlame ? SHARED_FLAME_BLOOM_MAT : SHARED_LEAF_BLOOM_MAT
  );
  c2.position.set(0.55 * scale, 3.55 * scale, 0.28 * scale);
  const c3 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.88 * scale, 0),
    isFlame ? SHARED_FLAME_GOLD_MAT : SHARED_LEAF_GOLD_MAT
  );
  c3.position.set(-0.55 * scale, 3.45 * scale, -0.25 * scale);
  tree.add(c1, c2, c3);
  return tree;
}

function createPalmTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 4.6 * scale, 7),
    SHARED_PALM_TRUNK_MAT
  );
  trunk.position.y = 2.3 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.08 * scale, 2.0 * scale), SHARED_PALM_FROND_MAT);
    frond.position.set(Math.sin(angle) * 0.95 * scale, 4.55 * scale, Math.cos(angle) * 0.95 * scale);
    frond.rotation.y = angle;
    frond.rotation.x = 0.28;
    tree.add(frond);
  }
  return tree;
}

function createFunnyRoadSign(tex: THREE.CanvasTexture, yaw = 0.28, boardMatCache?: Map<string, THREE.MeshBasicMaterial>): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.08, 3.2, 6),
    SHARED_SIGN_POLE_MAT
  );
  pole.position.y = 1.6;
  g.add(pole);

  let boardMat = boardMatCache?.get(tex.uuid);
  if (!boardMat) {
    boardMat = new THREE.MeshBasicMaterial({ map: tex });
    boardMatCache?.set(tex.uuid, boardMat);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.65, 0.1), boardMat);
  board.position.y = 3.25;
  board.rotation.y = yaw;
  g.add(board);
  return g;
}

function createStreetLamp(tex: THREE.Texture, side: 1 | -1 = 1): THREE.Group {
  return buildRoadsideLampPost({
    side,
    bannerTex: tex,
    height: 6.0,
    armReach: 1.85,
    accentHex: 0xf59e0b,
  });
}

function createAccidentSloganHoarding(tex: THREE.CanvasTexture, yaw = 0.25, boardMatCache?: Map<string, THREE.MeshBasicMaterial>): THREE.Group {
  const g = new THREE.Group();
  for (const px of [-1.05, 1.05]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), SHARED_HOARDING_POLE_MAT);
    pole.position.set(Math.cos(yaw) * px, 1.7, -Math.sin(yaw) * px);
    g.add(pole);
  }
  let boardMat = boardMatCache?.get(tex.uuid);
  if (!boardMat) {
    boardMat = new THREE.MeshBasicMaterial({ map: tex });
    boardMatCache?.set(tex.uuid, boardMat);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.45, 0.12), boardMat);
  board.position.y = 3.25;
  board.rotation.y = yaw;
  g.add(board);
  return g;
}

function getStaticMaterialSignature(mat: THREE.Material): string | null {
  if (
    !(mat instanceof THREE.MeshBasicMaterial) &&
    !(mat instanceof THREE.MeshStandardMaterial) &&
    !(mat instanceof THREE.MeshPhysicalMaterial)
  ) {
    return null;
  }
  if (mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
    return null;
  }
  const mapKey = (t: THREE.Texture | null | undefined): string =>
    t ? `${t.uuid}:${t.repeat.x.toFixed(3)},${t.repeat.y.toFixed(3)}:${t.offset.x.toFixed(3)},${t.offset.y.toFixed(3)}` : '';

  const base = [
    mat.type,
    mat.side,
    mat.blending,
    mat.transparent ? 1 : 0,
    mat.opacity.toFixed(4),
    mat.depthWrite ? 1 : 0,
    mat.depthTest ? 1 : 0,
    mat.alphaTest.toFixed(4),
    mat.polygonOffset ? 1 : 0,
    mat.polygonOffsetFactor,
    mat.polygonOffsetUnits,
    mat.fog ? 1 : 0,
    mat.toneMapped ? 1 : 0,
    mat.vertexColors ? 1 : 0,
    mat.color.getHexString(),
    mapKey(mat.map),
    mat.userData?.dynamicWindowGlow ? 'dw1' : 'dw0',
    mat.userData?.dynamicGlassGlow ? 'dg1' : 'dg0',
    mat.userData?.dynamicLampGlow ? 'dl1' : 'dl0',
    mat.userData?.dynamicShopGlass ? 'ds1' : 'ds0',
    mat.userData?.isRoadLampPoolMat ? 'lp1' : 'lp0',
  ];

  if (mat instanceof THREE.MeshStandardMaterial) {
    base.push(
      mat.emissive.getHexString(),
      mat.emissiveIntensity.toFixed(4),
      mat.roughness.toFixed(4),
      mat.metalness.toFixed(4),
      mat.envMapIntensity.toFixed(4),
      mat.bumpScale.toFixed(4),
      mapKey(mat.roughnessMap),
      mapKey(mat.bumpMap),
      mapKey(mat.emissiveMap),
      mapKey(mat.alphaMap)
    );
  }
  if (mat instanceof THREE.MeshPhysicalMaterial) {
    base.push(
      mat.clearcoat.toFixed(4),
      mat.clearcoatRoughness.toFixed(4),
      mat.ior.toFixed(4),
      mat.reflectivity.toFixed(4),
      mat.transmission.toFixed(4),
      mat.thickness.toFixed(4)
    );
  }
  return base.join('|');
}

function optimizeWorldChunks(root: THREE.Group, chunks: WorldChunk[]): void {
  const canonBySig = new Map<string, THREE.Material>();
  const keptGeos = new Set<THREE.BufferGeometry>();
  const replacedGeos = new Set<THREE.BufferGeometry>();
  const keptMats = new Set<THREE.Material>();
  const replacedMats = new Set<THREE.Material>();

  const canonizeMaterial = (mat: THREE.Material): THREE.Material => {
    const sig = getStaticMaterialSignature(mat);
    if (!sig) return mat;
    const existing = canonBySig.get(sig);
    if (existing) {
      if (existing !== mat) replacedMats.add(mat);
      return existing;
    }
    canonBySig.set(sig, mat);
    return mat;
  };

  interface MergeCandidate {
    mesh: THREE.Mesh;
    localMatrix: THREE.Matrix4;
    worldPos: THREE.Vector3;
  }

  const TILE_SIZE = 180;
  const invChunkMatrix = new THREE.Matrix4();

  for (const chunk of chunks) {
    chunk.group.updateMatrixWorld(true);
    invChunkMatrix.copy(chunk.group.matrixWorld).invert();

    const candidates: MergeCandidate[] = [];
    const walk = (node: THREE.Object3D) => {
      if (node.userData?.noMerge) return;
      if (node instanceof THREE.Mesh) {
        if (
          (node as THREE.InstancedMesh).isInstancedMesh ||
          (node as THREE.SkinnedMesh).isSkinnedMesh
        ) {
          return;
        }
        const geo = node.geometry;
        if (
          !geo ||
          !geo.attributes.position ||
          Array.isArray(node.material) ||
          (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0)
        ) {
          return;
        }
        const localMatrix = new THREE.Matrix4().multiplyMatrices(invChunkMatrix, node.matrixWorld);
        if (localMatrix.determinant() < 0) return;
        const worldPos = new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
        candidates.push({ mesh: node, localMatrix, worldPos });
        return;
      }
      for (const child of node.children) {
        walk(child);
      }
    };
    walk(chunk.group);

    const buckets = new Map<
      string,
      {
        mat: THREE.Material;
        castShadow: boolean;
        receiveShadow: boolean;
        renderOrder: number;
        hasUv: boolean;
        items: MergeCandidate[];
      }
    >();

    for (const item of candidates) {
      const canonMat = canonizeMaterial(item.mesh.material as THREE.Material);
      if (canonMat !== item.mesh.material) {
        item.mesh.material = canonMat;
      }
      const tx = Math.round(item.worldPos.x / TILE_SIZE);
      const tz = Math.round(item.worldPos.z / TILE_SIZE);
      const hasUv = Boolean(item.mesh.geometry.attributes.uv);
      const key = `${tx}|${tz}|${canonMat.uuid}|${item.mesh.castShadow ? 1 : 0}|${item.mesh.receiveShadow ? 1 : 0}|${item.mesh.renderOrder}|${hasUv ? 1 : 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          mat: canonMat,
          castShadow: item.mesh.castShadow,
          receiveShadow: item.mesh.receiveShadow,
          renderOrder: item.mesh.renderOrder,
          hasUv,
          items: [],
        };
        buckets.set(key, bucket);
      }
      bucket.items.push(item);
    }

    for (const bucket of buckets.values()) {
      if (bucket.items.length < 2) continue;

      let hasIndexed = false;
      let hasNonIndexed = false;
      for (const item of bucket.items) {
        if (item.mesh.geometry.index) hasIndexed = true;
        else hasNonIndexed = true;
      }
      const forceNonIndexed = hasIndexed && hasNonIndexed;

      const preparedGeos: THREE.BufferGeometry[] = [];
      for (const item of bucket.items) {
        let g = item.mesh.geometry.clone();
        if (!g.attributes.normal) {
          g.computeVertexNormals();
        }
        for (const attrName of Object.keys(g.attributes)) {
          if (attrName !== 'position' && attrName !== 'normal' && !(bucket.hasUv && attrName === 'uv')) {
            g.deleteAttribute(attrName);
          }
        }
        if (forceNonIndexed && g.index) {
          const ni = g.toNonIndexed();
          g.dispose();
          g = ni;
        }
        g.applyMatrix4(item.localMatrix);
        preparedGeos.push(g);
      }

      const mergedGeo = mergeGeometries(preparedGeos, false);
      for (const g of preparedGeos) g.dispose();
      if (!mergedGeo) continue;

      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();

      const mergedMesh = new THREE.Mesh(mergedGeo, bucket.mat);
      mergedMesh.castShadow = bucket.castShadow;
      mergedMesh.receiveShadow = bucket.receiveShadow;
      mergedMesh.renderOrder = bucket.renderOrder;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      chunk.group.add(mergedMesh);

      for (const item of bucket.items) {
        replacedGeos.add(item.mesh.geometry);
        item.mesh.parent?.remove(item.mesh);
      }
    }

    // Prune empty static intermediate groups left behind after leaf extraction
    const pruneEmpty = (node: THREE.Object3D): boolean => {
      if (node.userData?.noMerge || node === chunk.group) {
        if (node === chunk.group) {
          for (let i = node.children.length - 1; i >= 0; i--) {
            if (pruneEmpty(node.children[i])) {
              node.remove(node.children[i]);
            }
          }
        }
        return false;
      }
      if (node instanceof THREE.Mesh || node instanceof THREE.Sprite) {
        return false;
      }
      for (let i = node.children.length - 1; i >= 0; i--) {
        if (pruneEmpty(node.children[i])) {
          node.remove(node.children[i]);
        }
      }
      return node.children.length === 0;
    };
    pruneEmpty(chunk.group);
  }

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      keptGeos.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) keptMats.add(m);
    } else if (obj instanceof THREE.Sprite) {
      keptMats.add(obj.material);
    }
  });

  for (const g of replacedGeos) {
    if (!keptGeos.has(g)) g.dispose();
  }
  for (const m of replacedMats) {
    if (!keptMats.has(m)) m.dispose();
  }
}

export function buildDhakaWorld(textures: ProceduralTextureSet): DhakaWorld {
  const root = new THREE.Group();

  // Natural tropical urban verge ground centered dynamically under the rider
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.groundGrass,
    bumpMap: textures.groundGrassBump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
  });
  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(820, 820), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.05;
  groundPlane.receiveShadow = true;
  root.add(groundPlane);

  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.road,
    roughnessMap: textures.roadRoughness,
    bumpMap: textures.roadBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.65,
  });
  const cityRoadMat = new THREE.MeshStandardMaterial({
    map: textures.cityRoad,
    roughnessMap: textures.cityRoadRoughness,
    bumpMap: textures.roadBump,
    bumpScale: 0.03,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.62,
  });
  const cityAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures.plainAsphalt,
    roughnessMap: textures.plainAsphaltRoughness,
    bumpMap: textures.roadBump,
    bumpScale: 0.03,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.6,
  });
  const goliAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures.plainAsphalt,
    roughnessMap: textures.plainAsphaltRoughness,
    color: 0xd0d4dc,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.045,
    roughness: 0.84,
    metalness: 0.0,
  });
  const medianMat = new THREE.MeshStandardMaterial({ color: 0xd4a82a, roughness: 0.68 });
  const medianDarkMat = new THREE.MeshStandardMaterial({ color: 0x2f5425, roughness: 0.8 });
  const perimeterWallMat = new THREE.MeshStandardMaterial({
    map: textures.concreteWall,
    bumpMap: textures.concreteWallBump,
    bumpScale: 0.03,
    color: 0x4b635b,
    roughness: 0.82,
    metalness: 0.0,
  });
  const buildingMats: DowntownBuildingMats = {
    facadeMats: textures.buildingFacades.map(
      (tex, idx) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughnessMap: textures.buildingFacadeRoughness[idx],
          bumpMap: textures.buildingFacadeBump[idx],
          bumpScale: 0.055,
          emissiveMap: textures.buildingFacadeEmissive[idx],
          emissive: 0xffe8c2,
          emissiveIntensity: 0.04,
          roughness: 0.85,
          metalness: 0.04,
          envMapIntensity: 0.95,
        })
    ),
    signMats: textures.shopSigns.map((tex) => new THREE.MeshBasicMaterial({ map: tex })),
    parapetMat: new THREE.MeshStandardMaterial({
      map: textures.concreteWall,
      bumpMap: textures.concreteWallBump,
      bumpScale: 0.03,
      color: 0xe3ded4,
      roughness: 0.84,
    }),
    tankMat: new THREE.MeshStandardMaterial({ color: 0x161f2a, roughness: 0.52 }),
    frameMat: new THREE.MeshStandardMaterial({ color: 0x252d38, metalness: 0.65, roughness: 0.42 }),
    shopGlassMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xeab364,
      emissiveIntensity: 0.06,
      roughness: 0.16,
      metalness: 0.18,
      envMapIntensity: 1.35,
    }),
    medCrossMat: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    awningRedMat: new THREE.MeshStandardMaterial({ color: 0xb5342b, roughness: 0.6 }),
    awningTealMat: new THREE.MeshStandardMaterial({ color: 0x1f6b53, roughness: 0.6 }),
    awningGoldMat: new THREE.MeshStandardMaterial({ color: 0xc28326, roughness: 0.6 }),
  };
  const metroTrain = buildMetroTrain(textures);
  metroTrain.position.set(-1.35, 7.55, -80);
  root.add(metroTrain);

  const blocks: WorldBlock[] = [];
  const chunks: WorldChunk[] = [];
  const intersections: IntersectionNode[] = [];
  const solidBuildings: SolidBuildingBox[] = [];

  const fuelStations: FuelStationNode[] = [
    {
      id: 'arterial_pump',
      label: 'আর্টারিয়াল তেল পাম্প',
      padMinX: -15.6,
      padMaxX: -9.8,
      padMinZ: -360 - GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      padMaxZ: -360 + GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      nozzleX: -16.8,
      nozzleY: 1.25,
      nozzleZ: -360,
    },
    {
      id: 'downtown_west_pump',
      label: 'পশ্চিম ডাউনটাউন পাম্প',
      padMinX: -46.2,
      padMaxX: -39.0,
      padMinZ: -40 - GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      padMaxZ: -40 + GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      nozzleX: -47.2,
      nozzleY: 1.25,
      nozzleZ: -40,
    },
    {
      id: 'downtown_east_pump',
      label: 'পূর্ব ডাউনটাউন পাম্প',
      padMinX: 39.0,
      padMaxX: 46.2,
      padMinZ: -360 - GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      padMaxZ: -360 + GAME_CONFIG.FUEL_PAD_HALF_LENGTH,
      nozzleX: 47.2,
      nozzleY: 1.25,
      nozzleZ: -360,
    },
  ];

  const showrooms: ShowroomNode[] = [
    {
      id: 'arterial_showroom',
      labelBn: 'নিলয় হিরো মেইন শোরুম',
      padMinX: -12.8,
      padMaxX: -7.2,
      padMinZ: -48 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -48 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'arterial_east_48_showroom',
      labelBn: 'নিলয় হিরো মেইন রিটার্ন শোরুম',
      padMinX: 7.2,
      padMaxX: 12.8,
      padMinZ: -48 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -48 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'downtown_west_showroom',
      labelBn: 'নিলয় হিরো ধানমন্ডি/পশ্চিম শোরুম',
      padMinX: -45.8,
      padMaxX: -38.8,
      padMinZ: -120 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -120 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'downtown_east_showroom',
      labelBn: 'নিলয় হিরো ফার্মগেট/গুলশান শোরুম',
      padMinX: 38.8,
      padMaxX: 45.8,
      padMinZ: -120 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -120 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'arterial_east_360_showroom',
      labelBn: 'কারওয়ান বাজার মেট্রো পূর্ব হিরো শোরুম',
      padMinX: 7.2,
      padMaxX: 12.8,
      padMinZ: -360 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -360 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'shahbag_showroom',
      labelBn: 'শাহবাগ মেট্রো হিরো শোরুম',
      padMinX: -12.8,
      padMaxX: -7.2,
      padMinZ: -440 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -440 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'shahbag_east_showroom',
      labelBn: 'শাহবাগ পূর্ব রিটার্ন হিরো শোরুম',
      padMinX: 7.2,
      padMaxX: 12.8,
      padMinZ: -458 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -458 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'motijheel_showroom',
      labelBn: 'মতিঝিল মেট্রো হিরো শোরুম',
      padMinX: -12.8,
      padMaxX: -7.2,
      padMinZ: -600 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -600 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'motijheel_east_showroom',
      labelBn: 'মতিঝিল পূর্ব রিটার্ন হিরো শোরুম',
      padMinX: 7.2,
      padMaxX: 12.8,
      padMinZ: -618 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -618 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'downtown_west_600_showroom',
      labelBn: 'পুরানা পল্টন পশ্চিম হিরো শোরুম',
      padMinX: -45.8,
      padMaxX: -38.8,
      padMinZ: -600 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -600 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
    {
      id: 'downtown_east_600_showroom',
      labelBn: 'কাকরাইল/দিলকুশা পূর্ব হিরো শোরুম',
      padMinX: 38.8,
      padMaxX: 45.8,
      padMinZ: -600 - GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
      padMaxZ: -600 + GAME_CONFIG.SHOWROOM_PAD_HALF_LENGTH,
    },
  ];
  const showroomDisplayBikes: THREE.Object3D[] = [];
  const showroomStaff: {
    rig: ShowroomAttendantRig;
    worldX: number;
    baseZ: number;
    baseYaw: number;
    idx: number;
  }[] = [];

  // 4 parallel N-S side avenues (inner ±34 & outer ±62) + 4 major E-W boulevards + 5 connector Golis
  const cityLanes: CityLane[] = [
    { id: 'ave_li_north', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_LEFT_INNER_X - 2.3, dir: -1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_li_south', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_LEFT_INNER_X + 2.3, dir: 1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_ri_north', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_RIGHT_INNER_X - 2.3, dir: -1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_ri_south', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_RIGHT_INNER_X + 2.3, dir: 1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_lo_north', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_LEFT_OUTER_X - 2.1, dir: -1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_lo_south', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_LEFT_OUTER_X + 2.1, dir: 1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_ro_north', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_RIGHT_OUTER_X - 2.1, dir: -1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
    { id: 'ave_ro_south', axis: 'NS', fixedCoord: GAME_CONFIG.AVENUE_RIGHT_OUTER_X + 2.1, dir: 1, minRange: -GAME_CONFIG.LOOP_LENGTH, maxRange: 0 },
  ];

  for (const iz of GAME_CONFIG.INTERSECTION_Z_POSITIONS) {
    cityLanes.push(
      { id: `ew_east_${iz}`, axis: 'EW', fixedCoord: iz - 3.0, dir: 1, minRange: -75, maxRange: 75, isSignalizedEw: true },
      { id: `ew_west_${iz}`, axis: 'EW', fixedCoord: iz + 3.0, dir: -1, minRange: -75, maxRange: 75, isSignalizedEw: true }
    );
  }

  for (const gz of GOLI_ALLEY_Z_POSITIONS) {
    cityLanes.push(
      { id: `goli_east_${gz}`, axis: 'EW', fixedCoord: gz - 2.0, dir: 1, minRange: -75, maxRange: 75, isSignalizedEw: false },
      { id: `goli_west_${gz}`, axis: 'EW', fixedCoord: gz + 2.0, dir: -1, minRange: -75, maxRange: 75, isSignalizedEw: false }
    );
  }

  // Official DMTCL MRT Line-6 Real Stations:
  // Block 1 (-120): Farmgate | Block 5 (-440): Shahbag | Block 7 (-600): Motijheel
  const stationBlockMap = new Map<number, number>([
    [1, 0],
    [5, 1],
    [7, 2],
  ]);

  // Overhead Highway Direction Gantry Sign blocks (Mohakhali, Farmgate, Shahbag, Gulistan, Uttara)
  const gantryBlockMap = new Map<number, number>([
    [0, 0], // Mohakhali / Gulshan gantry right ahead of start!
    [2, 1], // Farmgate / Dhanmondi
    [3, 2], // Shahbag / Paltan
    [6, 3], // Gulistan / Motijheel
    [8, 4], // Uttara / Airport
  ]);

  const avenues = [
    { x: GAME_CONFIG.AVENUE_LEFT_INNER_X, width: 10 },
    { x: GAME_CONFIG.AVENUE_RIGHT_INNER_X, width: 10 },
    { x: GAME_CONFIG.AVENUE_LEFT_OUTER_X, width: 9 },
    { x: GAME_CONFIG.AVENUE_RIGHT_OUTER_X, width: 9 },
  ];

  const ewDashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const ewEdgeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const goliDashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const zebraMat = new THREE.MeshStandardMaterial({
    map: textures.zebra,
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const signBoardMatCache = new Map<string, THREE.MeshBasicMaterial>();

  for (let i = 0; i < GAME_CONFIG.BLOCK_COUNT; i++) {
    const blockLen = GAME_CONFIG.BLOCK_LENGTH; // 80m -> 9 * 80 = 720m
    const baseZ = -(i * blockLen + blockLen / 2);
    const g = new THREE.Group();
    g.position.z = baseZ;

    // 1. Main 4-Lane Arterial Road
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(GAME_CONFIG.ARTERY_HALF_WIDTH * 2, blockLen),
      roadMat
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    g.add(roadMesh);

    // 2. 4 Parallel Downtown N-S Avenues (x = ±34 and x = ±62) with 2-lane road markings
    for (const ave of avenues) {
      const dtRoad = new THREE.Mesh(new THREE.PlaneGeometry(ave.width, blockLen), cityRoadMat);
      dtRoad.rotation.x = -Math.PI / 2;
      dtRoad.position.set(ave.x, 0.005, 0);
      dtRoad.receiveShadow = true;
      g.add(dtRoad);
    }

    const blockStartZ = -i * blockLen;
    const blockEndZ = -(i + 1) * blockLen;
    const intersectionZ = GAME_CONFIG.INTERSECTION_Z_POSITIONS.find(
      (iz) => iz <= blockStartZ && iz > blockEndZ
    );
    const hasStartGoli = GOLI_ALLEY_Z_POSITIONS.some((gz) => Math.abs(wrapLoopDelta(gz, blockStartZ)) < 1);
    const hasEndGoli = GOLI_ALLEY_Z_POSITIONS.some((gz) => Math.abs(wrapLoopDelta(gz, blockEndZ)) < 1);

    // Sidewalks flanking artery: NEVER cross intersections, fuel pad (block 4 west), showroom pad (block 0 west), or any start/end Goli!
    const zMinSafe = hasEndGoli ? -35.2 : -40;
    const zMaxSafe = hasStartGoli ? 35.2 : 40;

    for (const side of [-1, 1]) {
      const bayShowroom = showrooms.find((sr) => {
        const srCenterX = (sr.padMinX + sr.padMaxX) * 0.5;
        const srZ = (sr.padMinZ + sr.padMaxZ) * 0.5;
        const onSide = side < 0 ? srCenterX < 0 : srCenterX > 0;
        return Math.abs(srCenterX) < 20 && onSide && srZ <= blockStartZ && srZ > blockEndZ;
      });
      const hasShowroomBay = bayShowroom !== undefined;
      const hasMidGap = intersectionZ !== undefined || (i === 4 && side === -1) || hasShowroomBay;
      const midCenter =
        intersectionZ !== undefined
          ? 0
          : bayShowroom
            ? (bayShowroom.padMinZ + bayShowroom.padMaxZ) * 0.5 - baseZ
            : 0;
      const midGapHalf = intersectionZ !== undefined ? 9.5 : 11.6;
      const swCenterX = side * (GAME_CONFIG.ARTERY_HALF_WIDTH + 1.6);

      if (!hasMidGap) {
        const len = zMaxSafe - zMinSafe;
        const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, len), sidewalkMat);
        sw.position.set(swCenterX, 0.045, (zMinSafe + zMaxSafe) * 0.5);
        sw.receiveShadow = true;
        g.add(sw);
      } else {
        const gapMin = midCenter - midGapHalf;
        const gapMax = midCenter + midGapHalf;
        const segALen = gapMin - zMinSafe;
        if (segALen > 1.0) {
          const swA = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, segALen), sidewalkMat);
          swA.position.set(swCenterX, 0.045, (zMinSafe + gapMin) * 0.5);
          swA.receiveShadow = true;
          g.add(swA);
        }
        const segBLen = zMaxSafe - gapMax;
        if (segBLen > 1.0) {
          const swB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, segBLen), sidewalkMat);
          swB.position.set(swCenterX, 0.045, (gapMax + zMaxSafe) * 0.5);
          swB.receiveShadow = true;
          g.add(swB);
        }
      }
    }

    if (intersectionZ !== undefined) {
      const localZ = intersectionZ - baseZ;

      const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(154, 13.5), cityAsphaltMat);
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.position.set(0, 0.012, localZ);
      crossRoad.receiveShadow = true;
      g.add(crossRoad);

      // E-W yellow center dashes & crisp white edges on left/right of main intersection & avenue caps
      for (const side of [-1, 1]) {
        for (const zEdge of [-6.35, 6.35]) {
          const edge = new THREE.Mesh(new THREE.PlaneGeometry(66, 0.24), ewEdgeMat);
          edge.rotation.x = -Math.PI / 2;
          edge.position.set(side * 44, 0.016, localZ + zEdge);
          g.add(edge);
        }
        for (let dx = 16; dx <= 74; dx += 10) {
          if (Math.abs(dx - 34) < 5.5 || Math.abs(dx - 62) < 5.0) continue;
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.24), ewDashMat);
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(side * dx, 0.017, localZ);
          g.add(dash);
        }
      }

      // Clean junction pavement caps where E-W meets N-S avenues (removes visual line clashes)
      for (const ave of avenues) {
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(ave.width + 0.4, 13.6), cityAsphaltMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(ave.x, 0.015, localZ);
        g.add(cap);
      }

      for (const zOff of [-8.2, 8.2]) {
        const zebra = new THREE.Mesh(
          new THREE.PlaneGeometry(GAME_CONFIG.ARTERY_HALF_WIDTH * 1.9, 4.2),
          zebraMat
        );
        zebra.rotation.x = -Math.PI / 2;
        zebra.position.set(0, 0.02, localZ + zOff);
        zebra.receiveShadow = true;
        g.add(zebra);
      }

      // 4-Way Traffic Light Rigs (2 for N-S + 2 for E-W cross traffic)
      const nsRigSouth = buildTrafficLight();
      nsRigSouth.group.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 0.55, 0, localZ + 7.2);
      g.add(nsRigSouth.group);

      const nsRigNorth = buildTrafficLight();
      nsRigNorth.group.position.set(GAME_CONFIG.ARTERY_HALF_WIDTH + 0.55, 0, localZ - 7.2);
      nsRigNorth.group.rotation.y = Math.PI;
      g.add(nsRigNorth.group);

      const ewRigWest = buildTrafficLight();
      ewRigWest.group.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 1.6, 0, localZ - 7.3);
      ewRigWest.group.rotation.y = -Math.PI / 2;
      g.add(ewRigWest.group);

      const ewRigEast = buildTrafficLight();
      ewRigEast.group.position.set(GAME_CONFIG.ARTERY_HALF_WIDTH + 1.6, 0, localZ + 7.3);
      ewRigEast.group.rotation.y = Math.PI / 2;
      g.add(ewRigEast.group);

      intersections.push({
        baseX: 0,
        baseZ: intersectionZ,
        nsLightRigs: [nsRigSouth, nsRigNorth],
        ewLightRigs: [ewRigWest, ewRigEast],
        nsPhase: 'GREEN',
        ewPhase: 'RED',
        cycleOffset: intersections.length * 4.5,
        violatedThisPass: false,
        bonusAwardedThisPass: false,
      });
    }

    // Drivable Connecting Dhaka Side Alleys (গলি) on block edge z = blockEndZ (localZ = -40):
    // Sidewalks & medians already leave [-40..-35.2] here and [+35.2..+40] on the next block completely open!
    if (hasEndGoli) {
      const goliFullRoad = new THREE.Mesh(new THREE.PlaneGeometry(156, 9.6), goliAsphaltMat);
      goliFullRoad.rotation.x = -Math.PI / 2;
      goliFullRoad.position.set(0, 0.013, -blockLen / 2);
      goliFullRoad.receiveShadow = true;
      g.add(goliFullRoad);

      for (const side of [-1, 1]) {
        for (let dx = 15; dx <= 73; dx += 9) {
          if (Math.abs(dx - 34) < 5.0 || Math.abs(dx - 62) < 4.5) continue;
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.18), goliDashMat);
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(side * dx, 0.017, -blockLen / 2);
          g.add(dash);
        }
      }
      for (const ave of avenues) {
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(ave.width + 0.3, 9.8), goliAsphaltMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(ave.x, 0.016, -blockLen / 2);
        g.add(cap);
      }
    }

    // Center Metro Rail Viaduct & Banners + Eye-level Pillar Signs (বৈশাখী রংতুলি paint)
    const metroViaduct = buildMetroRailViaductSegment(textures, blockLen, intersectionZ !== undefined, i);
    g.add(metroViaduct);

    // Elevated Dhaka Metro Rail Stations (Farmgate, Shahbag, Motijheel) with visible Diagonal Escalators
    const stationIdx = stationBlockMap.get(i);
    if (stationIdx !== undefined) {
      const station = buildMetroStation(textures, stationIdx);
      g.add(station);

      // Register solid colliders along sidewalk escalator trusses/piers (x = ±11.4, local z = +1 .. +12.2)
      for (const side of [-1, 1]) {
        const tx = side * 11.4;
        solidBuildings.push({
          id: `Bld_metro_esc_${i}_${side}`,
          minX: tx - 1.25,
          maxX: tx + 1.25,
          minZ: baseZ + 1.0,
          maxZ: baseZ + 12.2,
        });
      }
    }

    // Colorful Dhaka Welcome Rickshaw-Art Arch in Block 0 & Block 4
    if (i === 0 || i === 4) {
      const arch = buildDhakaWelcomeArch(textures);
      arch.position.set(0, 0, i === 0 ? 18 : 12);
      g.add(arch);
    }

    // Overhead Highway Directional Gantries (মহাখালী, গুলিস্তান, ফার্মগেট, শাহবাগ, উত্তরা)
    const gantryIdx = gantryBlockMap.get(i);
    if (gantryIdx !== undefined) {
      const gantry = buildHighwayDirectionGantry(textures.directionSigns[gantryIdx]);
      gantry.position.set(0, 0, i === 0 ? -24 : 26);
      g.add(gantry);
    }

    // Colorful alternating yellow-green Dhaka median dividers (strictly clear of Golis & Intersections!)
    if (intersectionZ === undefined) {
      for (let mz = -32; mz <= 32; mz += 16) {
        if (mz - 6.2 < zMinSafe || mz + 6.2 > zMaxSafe) continue;
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(GAME_CONFIG.MEDIAN_HALF_WIDTH * 2, 0.36, 12.5),
          (Math.abs(mz / 16) + i) % 2 === 0 ? medianMat : medianDarkMat
        );
        seg.position.set(0, 0.18, mz);
        seg.castShadow = true;
        seg.receiveShadow = true;
        g.add(seg);
      }
    }

    // Fuel Stations inside this block (Arterial + West Downtown + East Downtown)
    for (const fs of fuelStations) {
      if (fs.nozzleZ <= blockStartZ && fs.nozzleZ > blockEndZ) {
        const localZ = fs.nozzleZ - baseZ;
        const isEast = fs.id === 'downtown_east_pump';
        const station = buildFuelStation(textures, !isEast);
        const stX = fs.id === 'arterial_pump' ? -13.8 : isEast ? 44.2 : -44.2;
        station.position.set(stX, 0, localZ);
        g.add(station);
      }
    }

    // Niloy Hero Showrooms inside this block (Arterial Both Sides + Downtown West/East)
    for (const sr of showrooms) {
      const srZ = (sr.padMinZ + sr.padMaxZ) * 0.5;
      if (srZ <= blockStartZ && srZ > blockEndZ) {
        const localZ = srZ - baseZ;
        const isDowntownEast = sr.padMinX > 25;
        const isDowntownWest = sr.padMaxX < -25;
        const isArterialEast = sr.padMinX > 0 && sr.padMaxX < 20;
        const facingRight = !(isDowntownEast || isArterialEast);
        const built = buildNiloyHeroShowroom(textures, facingRight);
        const srX = isDowntownEast ? 44.2 : isDowntownWest ? -44.2 : isArterialEast ? 10.2 : -10.2;
        built.group.position.set(srX, 0, localZ);
        g.add(built.group);
        showroomDisplayBikes.push(...built.displayBikes);
        for (const st of built.attendants) {
          showroomStaff.push({
            rig: st.rig,
            worldX: srX + st.localX,
            baseZ: srZ + st.localZ,
            baseYaw: st.baseYaw,
            idx: showroomStaff.length,
          });
        }

        solidBuildings.push({
          id: `Bld_showroom_${sr.id}`,
          minX: facingRight ? srX - 13.3 : srX + 3.4,
          maxX: facingRight ? srX - 3.4 : srX + 13.3,
          minZ: srZ - 9.5,
          maxZ: srZ + 9.5,
        });
      }
    }

    // Dense Solid City Buildings (Shops, Hospitals, Diagnostic Centers, Plazas) across 3 columns per side
    const innerSlots = [-27.5, -9.5, 9.5, 27.5];
    for (const [slotIdx, slotZ] of innerSlots.entries()) {
      const worldSlotZ = baseZ + slotZ;
      if (intersectionZ !== undefined && Math.abs(worldSlotZ - intersectionZ) < 15.5) {
        continue;
      }

      // Column 1: Inner Road-facing blocks (x = ±21, width 12 -> ±15..±27)
      for (const side of [-1, 1]) {
        const nearArterialPump = side === -1 && Math.abs(worldSlotZ - fuelStations[0].nozzleZ) < 18;
        const nearArterialShowroom = showrooms.some((sr) => {
          const srCenterX = (sr.padMinX + sr.padMaxX) * 0.5;
          const onSide = side < 0 ? srCenterX < 0 : srCenterX > 0;
          return (
            Math.abs(srCenterX) < 20 &&
            onSide &&
            Math.abs(worldSlotZ - (sr.padMinZ + sr.padMaxZ) * 0.5) < 18
          );
        });
        if (nearArterialPump || nearArterialShowroom) continue;

        const w = 12;
        const h = 10 + ((i * 7 + slotIdx * 5 + (side > 0 ? 3 : 0)) % 14);
        const d = 15;
        const cx = side * 21;
        const facadeIdx = i * 3 + (side > 0 ? 1 : 0) + slotIdx;
        const signIdx = i * 7 + slotIdx * 3 + (side > 0 ? 5 : 2);

        const bld = createRoadsideBuilding(w, h, d, facadeIdx, signIdx, slotIdx === 1, -side, buildingMats);
        bld.position.set(cx, 0, slotZ);
        g.add(bld);

        solidBuildings.push({
          id: `Bld_in_${i}_${side}_${slotZ}`,
          minX: cx - w / 2,
          maxX: cx + w / 2,
          minZ: worldSlotZ - d / 2,
          maxZ: worldSlotZ + d / 2,
        });
      }

      // Column 2: Mid City blocks between avenues ±34 and ±62 (x = ±48, width 12 -> ±42..±54), double-sided shopfronts!
      for (const side of [-1, 1]) {
        const nearWestPump = side === -1 && Math.abs(worldSlotZ - fuelStations[1].nozzleZ) < 18;
        const nearEastPump = side === 1 && Math.abs(worldSlotZ - fuelStations[2].nozzleZ) < 18;
        const nearDowntownShowroom = showrooms.some((sr) => {
          const isSideMatch = side < 0 ? sr.padMaxX < -25 : sr.padMinX > 25;
          return isSideMatch && Math.abs(worldSlotZ - (sr.padMinZ + sr.padMaxZ) * 0.5) < 18;
        });
        if (nearWestPump || nearEastPump || nearDowntownShowroom) continue;

        const w = 12;
        const h = 11 + ((i * 5 + slotIdx * 4 + (side > 0 ? 2 : 0)) % 12);
        const d = 15;
        const cx = side * 48;
        const facadeIdx = i * 2 + 4 + slotIdx;
        const signIdx = i * 5 + slotIdx * 4 + (side > 0 ? 11 : 6);

        const bld = createRoadsideBuilding(w, h, d, facadeIdx, signIdx, slotIdx === 2, -side, buildingMats, true);
        bld.position.set(cx, 0, slotZ);
        g.add(bld);

        solidBuildings.push({
          id: `Bld_mid_${i}_${side}_${slotZ}`,
          minX: cx - w / 2,
          maxX: cx + w / 2,
          minZ: worldSlotZ - d / 2,
          maxZ: worldSlotZ + d / 2,
        });
      }

      // Column 3: Outer Rim blocks beside avenues ±62 (x = ±72.5, width 8.5 -> ±68.25..±76.75)
      for (const side of [-1, 1]) {
        const w = 8.5;
        const h = 9 + ((i * 3 + slotIdx * 6 + (side > 0 ? 4 : 1)) % 11);
        const d = 15;
        const cx = side * 72.5;
        const facadeIdx = i * 5 + (side > 0 ? 2 : 0) + slotIdx;
        const signIdx = i * 6 + slotIdx * 5 + (side > 0 ? 14 : 9);

        const bld = createRoadsideBuilding(w, h, d, facadeIdx, signIdx, false, -side, buildingMats);
        bld.position.set(cx, 0, slotZ);
        g.add(bld);

        solidBuildings.push({
          id: `Bld_rim_${i}_${side}_${slotZ}`,
          minX: cx - w / 2,
          maxX: cx + w / 2,
          minZ: worldSlotZ - d / 2,
          maxZ: worldSlotZ + d / 2,
        });
      }
    }

    // Roadside Tong Tea Stalls on sidewalks
    if (intersectionZ === undefined && stationIdx === undefined && i !== 4) {
      const tong = buildTongStall(textures, i);
      const side = i % 2 === 0 ? 1 : -1;
      tong.position.set(side * (GAME_CONFIG.ARTERY_HALF_WIDTH + 3.4), 0.08, -14);
      if (side > 0) tong.rotation.y = Math.PI;
      g.add(tong);
    }

    // Perimeter Boundary Walls at x = ±78
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, blockLen), perimeterWallMat);
      wall.position.set(side * GAME_CONFIG.WORLD_PERIMETER_X, 1.1, 0);
      g.add(wall);
    }

    // Streetlights, Krishnachura Flame Trees, Palm Trees & Funny Bangla Roadside Signs
    for (let pz = -28; pz <= 28; pz += 28) {
      const worldZ = baseZ + pz;
      const nearCross = intersectionZ !== undefined && Math.abs(worldZ - intersectionZ) < 14;
      const nearPump = Math.abs(worldZ - fuelStations[0].nozzleZ) < 16;
      const nearShowroom = Math.abs(worldZ - ((showrooms[0].padMinZ + showrooms[0].padMaxZ) * 0.5)) < 18;

      if (!nearCross && !nearShowroom) {
        for (const side of [-1, 1] as const) {
          const lamp = createStreetLamp(
            textures.jokeSigns[
              (i * 3 + Math.abs(pz / 28) + (side < 0 ? 8 : 0)) % textures.jokeSigns.length
            ],
            side
          );
          lamp.position.set(side * (GAME_CONFIG.ARTERY_HALF_WIDTH + 1.1), 0, pz);
          g.add(lamp);
        }
      }

      if (!nearCross && !nearPump && !nearShowroom && stationIdx === undefined) {
        if (pz === -28) {
          const flameTree = createKrishnachuraTree(1.05, true);
          flameTree.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 2.6, 0.12, -26);
          g.add(flameTree);
        } else if (pz === 28) {
          const palm = createPalmTree(1.0);
          palm.position.set(GAME_CONFIG.ARTERY_HALF_WIDTH + 2.7, 0.12, 24);
          g.add(palm);
        }
      }
    }

    // Add signed streetlights along all four downtown N-S avenues (both sides).
    for (let avenueIdx = 0; avenueIdx < avenues.length; avenueIdx++) {
      const avenue = avenues[avenueIdx];
      for (const roadSide of [-1, 1] as const) {
        const lamp = createStreetLamp(
          textures.jokeSigns[(i * 5 + avenueIdx + 1 + (roadSide < 0 ? 8 : 0)) % textures.jokeSigns.length],
          roadSide
        );
        lamp.position.set(
          avenue.x + roadSide * (avenue.width / 2 + 1.15),
          0,
          -12
        );
        g.add(lamp);
      }
    }

    // Light and sign the ends of each east-west boulevard and connecting alley.
    const eastWestRoadZs = [
      ...(intersectionZ === undefined ? [] : [intersectionZ - baseZ]),
      ...(hasEndGoli ? [-blockLen / 2] : []),
    ];
    for (const roadZ of eastWestRoadZs) {
      for (const roadSide of [-1, 1] as const) {
        const lamp = createStreetLamp(
          textures.jokeSigns[
            (i * 7 + Math.round(Math.abs(roadZ)) + (roadSide > 0 ? 1 : 0)) % textures.jokeSigns.length
          ],
          roadSide
        );
        lamp.position.set(roadSide * 76.8, 0, roadZ);
        g.add(lamp);
      }
    }

    // Funny Bangla signs + Official Dhaka Traffic Control Signs placed clearly along roadsides!
    if (Math.abs(baseZ - fuelStations[0].nozzleZ) > 30 && stationIdx === undefined) {
      const signTexLeft = textures.roadSigns[i % textures.roadSigns.length];
      const signLeft = createFunnyRoadSign(signTexLeft, 0.32, signBoardMatCache);
      signLeft.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 1.35, 0.12, 18);
      g.add(signLeft);
    }
    if (intersectionZ === undefined && stationIdx === undefined) {
      const signTexRight = textures.roadSigns[(i + 5) % textures.roadSigns.length];
      const signRight = createFunnyRoadSign(signTexRight, -0.35, signBoardMatCache);
      signRight.position.set(GAME_CONFIG.ARTERY_HALF_WIDTH + 1.35, 0.12, -18);
      g.add(signRight);
    }

    // Official Traffic Control Signs (STOP, KEEP LEFT, 40 SPEED LIMIT, MRT-6 STATION)
    if (intersectionZ !== undefined) {
      const stopSign = createFunnyRoadSign(textures.trafficControlSigns[0], 0.2, signBoardMatCache);
      stopSign.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 1.4, 0.12, 23);
      g.add(stopSign);
    } else if (i === 4 || i === 6) {
      const mrtSign = createFunnyRoadSign(textures.trafficControlSigns[3], 0.25, signBoardMatCache);
      mrtSign.position.set(-GAME_CONFIG.ARTERY_HALF_WIDTH - 1.4, 0.12, -26);
      g.add(mrtSign);
    } else if (i !== 0) {
      const speedOrLeftIdx = i % 2 === 0 ? 1 : 2;
      const ctrlSign = createFunnyRoadSign(textures.trafficControlSigns[speedOrLeftIdx], -0.2, signBoardMatCache);
      ctrlSign.position.set(GAME_CONFIG.ARTERY_HALF_WIDTH + 1.4, 0.12, 16);
      g.add(ctrlSign);
    }

    // Funny Bangla signs & Keep-Left signs along downtown side avenues (±28.2 & ±56.6)
    const aveSign = createFunnyRoadSign(textures.roadSigns[(i * 3 + 2) % textures.roadSigns.length], 0.18, signBoardMatCache);
    aveSign.position.set(i % 2 === 0 ? -28.2 : 28.2, 0.04, -14);
    g.add(aveSign);

    const outerSign = createFunnyRoadSign(textures.roadSigns[(i * 2 + 7) % textures.roadSigns.length], -0.22, signBoardMatCache);
    outerSign.position.set(i % 2 === 0 ? 56.6 : -56.6, 0.04, 16);
    g.add(outerSign);

    // Classic Road-Safety Hoarding ("একটি দুর্ঘটনা সারা জীবনের কান্না") scattered across artery & side streets
    if (i === 0 || i === 3 || i === 5 || i === 7) {
      const side = i % 2 === 0 ? 1 : -1;
      const sloganZ = i === 0 ? 14 : i === 3 ? -22 : 24;
      const sloganBoard = createAccidentSloganHoarding(textures.accidentSloganSign, -side * 0.28, signBoardMatCache);
      sloganBoard.position.set(side * (GAME_CONFIG.ARTERY_HALF_WIDTH + 1.45), 0.12, sloganZ);
      g.add(sloganBoard);
    }
    if (i === 2 || i === 4 || i === 6 || i === 8) {
      const sideX = i === 2 ? -28.2 : i === 4 ? 56.4 : i === 6 ? 28.2 : -56.4;
      const sideSlogan = createAccidentSloganHoarding(textures.accidentSloganSign, sideX < 0 ? 0.2 : -0.2, signBoardMatCache);
      sideSlogan.position.set(sideX, 0.04, 12);
      g.add(sideSlogan);
    }

    root.add(g);
    blocks.push({ index: i, baseZ, group: g });
    chunks.push({ id: `metro_start_${i}`, centerX: 0, centerZ: baseZ, halfExtent: 90, group: g });
  }

  // Merge Extended Dhaka Corridors (Agargaon Metro + Tejgaon Billboard + Link + Mohakhali/Banani/Kuril Flyovers + 300ft Expressway + Neela Market + Uttara U-Turn)
  const expanded = buildExpandedDhakaCorridors(textures);
  root.add(expanded.root);
  chunks.push(...expanded.chunks);
  fuelStations.push(...expanded.fuelStations);
  showrooms.push(...expanded.showrooms);
  const restRooms: RestRoomNode[] = [...expanded.restRooms];
  solidBuildings.push(...expanded.solidBuildings);
  intersections.push(...expanded.intersections);
  showroomDisplayBikes.push(...expanded.displayBikes);
  showroomStaff.push(...expanded.staff);

  buildingMats.shopGlassMat.userData.dynamicShopGlass = true;
  for (const m of expanded.dynamicShopGlassMats) {
    m.userData.dynamicShopGlass = true;
  }

  for (const bikePedestal of showroomDisplayBikes) {
    bikePedestal.userData.noMerge = true;
  }
  for (const st of showroomStaff) {
    st.rig.group.userData.noMerge = true;
  }
  for (const inter of intersections) {
    for (const r of inter.nsLightRigs) r.group.userData.noMerge = true;
    for (const r of inter.ewLightRigs) r.group.userData.noMerge = true;
  }

  const lampHeadTargets: THREE.Object3D[] = [];
  const lampPoolAnchors: THREE.Object3D[] = [];

  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (obj.userData?.isRoadLampHead) {
      lampHeadTargets.push(obj);
    }
    if (obj.userData?.isRoadLampPoolAnchor) {
      lampPoolAnchors.push(obj);
    }
  });

  const chunkGroupSet = new Set<THREE.Object3D>(chunks.map((c) => c.group));
  const findOwningChunkGroup = (obj: THREE.Object3D): THREE.Group | null => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (chunkGroupSet.has(cur)) return cur as THREE.Group;
      cur = cur.parent;
    }
    return null;
  };

  const lampLightNodes: LampLightNode[] = [];
  const unitPoolGeo = new THREE.PlaneGeometry(1, 1);
  unitPoolGeo.rotateX(-Math.PI / 2);
  const roadLampPoolMat = new THREE.MeshBasicMaterial({
    map: textures.roadLampPool,
    color: 0xffd596,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  roadLampPoolMat.userData.isRoadLampPoolMat = true;
  const roadLampHaloMat = new THREE.SpriteMaterial({
    map: textures.roadLampHalo,
    color: 0xffe4b2,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const tmpLampWorldPos = new THREE.Vector3();
  const tmpHaloWorldPos = new THREE.Vector3();
  for (const head of lampHeadTargets) {
    tmpLampWorldPos.setFromMatrixPosition(head.matrixWorld);
    lampLightNodes.push({
      x: tmpLampWorldPos.x,
      y: tmpLampWorldPos.y,
      z: tmpLampWorldPos.z,
    });
    const halo = new THREE.Sprite(roadLampHaloMat);
    halo.scale.set(2.8, 2.8, 1);
    halo.userData.noMerge = true;
    const ownerGroup = findOwningChunkGroup(head);
    if (ownerGroup) {
      tmpHaloWorldPos.set(0, -0.05, 0).applyMatrix4(head.matrixWorld);
      ownerGroup.worldToLocal(tmpHaloWorldPos);
      halo.position.copy(tmpHaloWorldPos);
      ownerGroup.add(halo);
    } else {
      halo.position.set(0, -0.05, 0);
      head.add(halo);
    }
  }

  for (const anchor of lampPoolAnchors) {
    const r = typeof anchor.userData.poolRadius === 'number' ? anchor.userData.poolRadius : 6.4;
    const pool = new THREE.Mesh(unitPoolGeo, roadLampPoolMat);
    pool.scale.set(r * 2, 1, r * 2);
    pool.renderOrder = 1;
    const ownerGroup = findOwningChunkGroup(anchor);
    if (ownerGroup) {
      tmpLampWorldPos.setFromMatrixPosition(anchor.matrixWorld);
      ownerGroup.worldToLocal(tmpLampWorldPos);
      pool.position.copy(tmpLampWorldPos);
      ownerGroup.add(pool);
    } else {
      anchor.add(pool);
    }
  }

  optimizeWorldChunks(root, chunks);

  const dynamicWindowMats = new Set<THREE.MeshStandardMaterial>(buildingMats.facadeMats);
  for (const m of expanded.dynamicFacadeMats) dynamicWindowMats.add(m);
  const dynamicGlassMats = new Set<THREE.MeshStandardMaterial>();
  const dynamicLampMats = new Set<THREE.MeshStandardMaterial>();
  const dynamicShopGlassMats = new Set<THREE.MeshStandardMaterial>([
    buildingMats.shopGlassMat,
    ...expanded.dynamicShopGlassMats,
  ]);
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (mat.userData?.dynamicWindowGlow) dynamicWindowMats.add(mat);
      if (mat.userData?.dynamicGlassGlow) dynamicGlassMats.add(mat);
      if (mat.userData?.dynamicLampGlow) dynamicLampMats.add(mat);
      if (mat.userData?.dynamicShopGlass) dynamicShopGlassMats.add(mat);
    }
  });

  const updateAroundPlayer = (
    playerZ: number,
    elapsedSec: number,
    playerX = -3.25,
    forceSalute = false,
    cullRange = 460,
    camFwdX?: number,
    camFwdZ?: number
  ) => {
    groundPlane.position.set(playerX, -0.05, playerZ);
    // Gentle Leonida canal flow & shimmer
    textures.canalWater.offset.y = (elapsedSec * 0.045) % 1;
    textures.canalBump.offset.y = (elapsedSec * 0.068) % 1;

    // Distance + directional behind-camera visibility culling across the Dhaka corridor network
    const useCamCull = camFwdX !== undefined && camFwdZ !== undefined;
    for (const chunk of chunks) {
      const dx = chunk.centerX - playerX;
      const dz = chunk.centerZ - playerZ;
      const maxDist = cullRange + chunk.halfExtent;
      let visible = Math.abs(dx) < maxDist && Math.abs(dz) < maxDist;
      if (visible && useCamCull) {
        const along = dx * camFwdX + dz * camFwdZ;
        if (along < -(chunk.halfExtent + 55)) {
          visible = false;
        }
      }
      chunk.group.visible = visible;
    }

    // Rotate showroom display motorcycles on their glass turntables
    for (const bikePedestal of showroomDisplayBikes) {
      bikePedestal.rotation.y = elapsedSec * 0.85;
    }

    // Animate Niloy Hero showroom attendants saluting & welcoming approaching riders
    for (const st of showroomStaff) {
      const dx = playerX - st.worldX;
      const dz = playerZ - st.baseZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 48 && st.rig.saluteIntensity < 0.005) {
        continue;
      }
      const shouldSalute = dist < 30 || (forceSalute && dist < 24);
      const targetIntensity = shouldSalute ? 1 : 0;
      st.rig.saluteIntensity += (targetIntensity - st.rig.saluteIntensity) * 0.14;
      const s = st.rig.saluteIntensity;

      if (shouldSalute) {
        const faceAngle = Math.atan2(dx, dz);
        const diff = wrapAngleDiff(faceAngle - st.rig.group.rotation.y);
        st.rig.group.rotation.y = wrapAngleDiff(st.rig.group.rotation.y + diff * 0.15);
      } else {
        const diff = wrapAngleDiff(st.baseYaw - st.rig.group.rotation.y);
        st.rig.group.rotation.y = wrapAngleDiff(st.rig.group.rotation.y + diff * 0.1);
      }

      st.rig.rightArmPivot.rotation.x = -1.42 * s;
      st.rig.rightArmPivot.rotation.z = -0.52 * s;
      st.rig.rightForearmPivot.rotation.x = -1.32 * s;
      st.rig.rightForearmPivot.rotation.z = 0.62 * s;
      st.rig.headGroup.rotation.x = 0.14 * s * Math.sin(Math.min(1, s) * Math.PI * 0.5);
      st.rig.leftArmPivot.rotation.z = 0.08 + s * (0.26 + Math.sin(elapsedSec * 5.2 + st.idx) * 0.16);
      st.rig.leftArmPivot.rotation.x = -0.35 * s;
    }

    // Animated Metro Rail train glides overhead along Farmgate -> Agargaon viaduct
    const trainWorldZ = -((elapsedSec * 24) % Math.abs(CORRIDOR_CONFIG.METRO_EXT_MIN_Z));
    metroTrain.position.set(-1.35, 7.55, trainWorldZ);
    metroTrain.visible = Math.abs(playerX) < 180 && playerZ > CORRIDOR_CONFIG.METRO_EXT_MIN_Z - 240;

    // Realistic 16s 4-Way Signal Cycle with All-Red Clearance Gaps
    for (const inter of intersections) {
      const t = (elapsedSec + inter.cycleOffset) % 16.0;
      let nsPhase: TrafficLightPhase = 'RED';
      let ewPhase: TrafficLightPhase = 'RED';
      if (t < 6.2) {
        nsPhase = 'GREEN';
        ewPhase = 'RED';
      } else if (t < 8.0) {
        nsPhase = 'YELLOW';
        ewPhase = 'RED';
      } else if (t < 8.8) {
        nsPhase = 'RED';
        ewPhase = 'RED';
      } else if (t < 14.0) {
        nsPhase = 'RED';
        ewPhase = 'GREEN';
      } else if (t < 15.5) {
        nsPhase = 'RED';
        ewPhase = 'YELLOW';
      }

      if (nsPhase !== inter.nsPhase) {
        inter.nsPhase = nsPhase;
        for (const r of inter.nsLightRigs) r.setPhase(nsPhase);
      }
      if (ewPhase !== inter.ewPhase) {
        inter.ewPhase = ewPhase;
        for (const r of inter.ewLightRigs) r.setPhase(ewPhase);
      }
    }
  };

  const isOnArterySidewalk = (x: number, z: number): boolean => {
    // 1. Metro Rail Artery Sidewalks (x ~ ±9.75 .. ±12.5, z = 0 .. -1198; U-turn plaza open)
    if (z <= 0 && z >= -1198 && Math.abs(x) < 20) {
      const absX = Math.abs(x);
      if (absX < GAME_CONFIG.ARTERY_HALF_WIDTH + 0.15 || absX > GAME_CONFIG.ARTERY_HALF_WIDTH + 2.9) {
        return false;
      }
      for (const iz of GAME_CONFIG.INTERSECTION_Z_POSITIONS) {
        if (Math.abs(z - iz) < 9.5) return false;
      }
      for (const gz of GOLI_ALLEY_Z_POSITIONS) {
        if (Math.abs(z - gz) < 5.0) return false;
      }
      if (x > 0 && Math.abs(z - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 16) {
        return false;
      }
      for (const fs of fuelStations) {
        if (fs.id === 'arterial_pump' && z >= fs.padMinZ && z <= fs.padMaxZ && x < 0) return false;
      }
      for (const sr of showrooms) {
        const srCenterX = (sr.padMinX + sr.padMaxX) * 0.5;
        if (Math.abs(srCenterX) >= 20) continue;
        const onSide = x < 0 ? srCenterX < 0 : srCenterX > 0;
        if (onSide && z >= sr.padMinZ && z <= sr.padMaxZ) return false;
      }
      return true;
    }

    // 2. Tejgaon -> Uttara Spine Sidewalks (uniform straight lines at ±10.55..13.4)
    if (z <= -1070 && z >= CORRIDOR_CONFIG.UTTARA_UTURN_Z + 30 && Math.abs(x - CORRIDOR_CONFIG.SPINE_X) < 16) {
      const relX = x - CORRIDOR_CONFIG.SPINE_X;
      const absRelX = Math.abs(relX);
      if (absRelX < CORRIDOR_CONFIG.SPINE_HALF_WIDTH + 0.15 || absRelX > CORRIDOR_CONFIG.SPINE_HALF_WIDTH + 3.0) {
        return false;
      }
      if (Math.abs(z - -5660) < 10) return false;
      if (relX < 0 && Math.abs(z - CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z) < 16) return false;
      if (relX > 0 && z <= -2620 && z >= -3020) return false;
      for (const sr of showrooms) {
        if (z >= sr.padMinZ && z <= sr.padMaxZ && x >= sr.padMinX - 2 && x <= sr.padMaxX + 2) return false;
      }
      for (const fs of fuelStations) {
        if (z >= fs.padMinZ && z <= fs.padMaxZ && x >= fs.padMinX - 2 && x <= fs.padMaxX + 2) return false;
      }
      return true;
    }

    return false;
  };

  const applyThemeVisuals = (preset: EnvironmentPresetId) => {
    const windowGlow =
      preset === 'night' ? 1.15 : preset === 'sunset' ? 0.58 : preset === 'morning' ? 0.09 : 0.02;
    const glassGlow =
      preset === 'night' ? 0.28 : preset === 'sunset' ? 0.16 : preset === 'morning' ? 0.08 : 0.05;
    const shopGlow =
      preset === 'night' ? 0.95 : preset === 'sunset' ? 0.48 : preset === 'morning' ? 0.12 : 0.06;
    const lampGlow =
      preset === 'night' ? 2.2 : preset === 'sunset' ? 1.25 : preset === 'morning' ? 0.25 : 0.14;

    for (const mat of dynamicWindowMats) {
      mat.emissiveIntensity = windowGlow;
    }
    for (const mat of dynamicGlassMats) {
      mat.emissiveIntensity = glassGlow;
    }
    for (const mat of dynamicLampMats) {
      mat.emissiveIntensity = lampGlow;
    }
    for (const mat of dynamicShopGlassMats) {
      mat.emissiveIntensity = shopGlow;
    }

    const lampsLit = preset === 'night' || preset === 'sunset';
    roadLampPoolMat.visible = lampsLit;
    roadLampPoolMat.opacity = preset === 'night' ? 0.44 : preset === 'sunset' ? 0.16 : 0;
    roadLampHaloMat.visible = lampsLit;
    roadLampHaloMat.opacity = preset === 'night' ? 0.78 : preset === 'sunset' ? 0.42 : 0;
  };

  return {
    root,
    groundPlane,
    metroTrain,
    blocks,
    chunks,
    intersections,
    solidBuildings,
    fuelStations,
    showrooms,
    restRooms,
    cityLanes,
    lampLightNodes,
    updateAroundPlayer,
    applyThemeVisuals,
    isOnArterySidewalk,
  };
}

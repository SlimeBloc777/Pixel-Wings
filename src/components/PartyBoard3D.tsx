import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BIRD_SKIN_MAP } from '../game/constants';
import { PARTY_BOARD_TILES, type PartyParticipant, type PartyTileDef } from '../game/multiplayer';
import type { BirdSkinId } from '../game/types';

export interface PartyBoardMoveAnim {
  actorId: string;
  steps: number[];
  seq: number;
}

interface PartyBoard3DProps {
  participants: PartyParticipant[];
  activeActorId: string | null;
  diceValue: number | null;
  rolling: boolean;
  tvLite: boolean;
  moveAnim: PartyBoardMoveAnim | null;
  resetCamSeq: number;
  onWebglUnavailable: () => void;
}

const TILE_SPACING = 2.1;
const TILE_SIZE = 1.88;
const TILE_HEIGHT = 0.62;
const BOARD_HALF = 2 * TILE_SPACING;

// 16 perimeter coordinates mapped onto centered 5x5 XZ grid (clockwise from top-left)
const PERIMETER_XZ: { x: number; z: number }[] = [
  // Top row (left -> right)
  { x: -2, z: -2 },
  { x: -1, z: -2 },
  { x: 0, z: -2 },
  { x: 1, z: -2 },
  { x: 2, z: -2 },
  // Right col (top+1 -> bottom)
  { x: 2, z: -1 },
  { x: 2, z: 0 },
  { x: 2, z: 1 },
  { x: 2, z: 2 },
  // Bottom row (right-1 -> left)
  { x: 1, z: 2 },
  { x: 0, z: 2 },
  { x: -1, z: 2 },
  { x: -2, z: 2 },
  // Left col (bottom-1 -> top+1)
  { x: -2, z: 1 },
  { x: -2, z: 0 },
  { x: -2, z: -1 },
].map((p) => ({ x: p.x * TILE_SPACING, z: p.z * TILE_SPACING }));

// Pre-allocated math helpers (zero GC in render loop)
const _v3 = new THREE.Vector3();
const _v3Target = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function tilePalette(type: PartyTileDef['type']) {
  switch (type) {
    case 'start':
      return { top: 0x38bdf8, side: 0x0369a1, symbol: 'INI', fg: '#e0f2fe', bg: '#0284c7' };
    case 'coins':
      return { top: 0xfbbf24, side: 0xb45309, symbol: '+$', fg: '#fef9c3', bg: '#d97706' };
    case 'trap':
      return { top: 0xf43f5e, side: 0x9f1239, symbol: '-$', fg: '#ffe4e6', bg: '#be123c' };
    case 'boost':
      return { top: 0x34d399, side: 0x047857, symbol: '+2', fg: '#d1fae5', bg: '#059669' };
    case 'back':
      return { top: 0xfb923c, side: 0xc2410c, symbol: '-1', fg: '#ffedd5', bg: '#ea580c' };
    case 'star':
      return { top: 0xfde047, side: 0xa16207, symbol: '★', fg: '#fef9c3', bg: '#ca8a04' };
    case 'minigame':
      return { top: 0xc084fc, side: 0x6b21a8, symbol: 'MG', fg: '#f3e8ff', bg: '#7e22ce' };
    default:
      return { top: 0x64748b, side: 0x334155, symbol: '', fg: '#e2e8f0', bg: '#475569' };
  }
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeTileTexture(tile: PartyTileDef, maxAniso: number): THREE.CanvasTexture {
  const pal = tilePalette(tile.type);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle voxel bevel border
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(4, 4, 120, 10);
  ctx.fillRect(4, 4, 10, 120);
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.fillRect(4, 114, 120, 10);
  ctx.fillRect(114, 4, 10, 120);

  // Inner plate
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.fillRect(16, 16, 96, 96);

  // Tile index top-left
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(tile.index + 1), 22, 20);

  // Center symbol
  if (pal.symbol) {
    ctx.fillStyle = pal.fg;
    ctx.font = tile.type === 'star' ? 'bold 58px sans-serif' : 'bold 34px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.symbol, 64, 70);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(54, 62, 20, 20);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeDiceFaceTexture(value: number, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  const pips: Record<number, [number, number][]> = {
    1: [[64, 64]],
    2: [[36, 36], [92, 92]],
    3: [[36, 36], [64, 64], [92, 92]],
    4: [[36, 36], [92, 36], [36, 92], [92, 92]],
    5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
    6: [[36, 34], [92, 34], [36, 64], [92, 64], [36, 94], [92, 94]],
  };
  ctx.fillStyle = value === 1 ? '#dc2626' : '#0f172a';
  for (const [px, py] of pips[value] ?? pips[1]) {
    ctx.fillRect(px - 11, py - 11, 22, 22);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

// Target Euler rotations so face `value` points straight up (+Y) on the cube
// BoxGeometry material order: [+X (2), -X (5), +Y (1), -Y (6), +Z (3), -Z (4)]
function getDiceTargetEuler(value: number): THREE.Euler {
  switch (value) {
    case 1:
      return new THREE.Euler(0, 0, 0);
    case 6:
      return new THREE.Euler(Math.PI, 0, 0);
    case 2:
      return new THREE.Euler(0, 0, Math.PI / 2);
    case 5:
      return new THREE.Euler(0, 0, -Math.PI / 2);
    case 3:
      return new THREE.Euler(-Math.PI / 2, 0, 0);
    case 4:
    default:
      return new THREE.Euler(Math.PI / 2, 0, 0);
  }
}

interface BirdPieceRig {
  group: THREE.Group;
  birdPivot: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  ringMesh: THREE.Mesh;
  currentTile: number;
  visualX: number;
  visualZ: number;
  hopProgress: number;
  hopQueue: number[];
  hopFromX: number;
  hopFromZ: number;
  hopToX: number;
  hopToZ: number;
  facingAngle: number;
  skinId: BirdSkinId;
  color: string;
  dispose: () => void;
}

function buildVoxelBirdOnPedestal(
  skinId: BirdSkinId,
  ringColor: string,
  castShadow: boolean,
): BirdPieceRig {
  const skin = BIRD_SKIN_MAP[skinId] ?? BIRD_SKIN_MAP.classic;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Pedestal base (grounded at y = 0)
  const pedBaseGeo = track(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 16));
  const pedBaseMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 }),
  );
  const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
  pedBase.position.y = 0.07;
  pedBase.castShadow = castShadow;
  pedBase.receiveShadow = true;
  group.add(pedBase);

  // Colored player ring on pedestal top
  const ringGeo = track(new THREE.CylinderGeometry(0.41, 0.44, 0.07, 16));
  const ringMat = track(
    new THREE.MeshStandardMaterial({
      color: ringColor,
      roughness: 0.3,
      metalness: 0.45,
      emissive: new THREE.Color(ringColor),
      emissiveIntensity: 0.18,
    }),
  );
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.165;
  ringMesh.receiveShadow = true;
  group.add(ringMesh);

  // Bird pivot above pedestal
  const birdPivot = new THREE.Group();
  birdPivot.position.y = 0.52;
  group.add(birdPivot);

  const bodyMat = track(
    new THREE.MeshStandardMaterial({ color: skin.body, roughness: 0.52, metalness: 0.08 }),
  );
  const darkMat = track(
    new THREE.MeshStandardMaterial({ color: skin.bodyDark, roughness: 0.65, metalness: 0.05 }),
  );
  const lightMat = track(
    new THREE.MeshStandardMaterial({ color: skin.bodyLight, roughness: 0.45, metalness: 0.1 }),
  );
  const bellyMat = track(
    new THREE.MeshStandardMaterial({ color: skin.belly, roughness: 0.7, metalness: 0.02 }),
  );
  const wingMat = track(
    new THREE.MeshStandardMaterial({ color: skin.wing, roughness: 0.42, metalness: 0.12 }),
  );
  const beakMat = track(
    new THREE.MeshStandardMaterial({ color: skin.beak, roughness: 0.32, metalness: 0.18 }),
  );
  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 }),
  );
  const eyeBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.3 }),
  );

  // Primary voxel body
  const bodyMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.48, 0.62)), bodyMat);
  bodyMesh.castShadow = castShadow;
  birdPivot.add(bodyMesh);

  // Top highlight voxel crown cap
  const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.08, 0.48)), lightMat);
  topCap.position.set(0, 0.27, -0.02);
  birdPivot.add(topCap);

  // Belly patch
  const belly = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.16, 0.5)), bellyMat);
  belly.position.set(0, -0.2, 0.04);
  birdPivot.add(belly);

  // Tail blocks (pointing -Z)
  const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.2, 0.2)), darkMat);
  tail.position.set(0, 0.02, -0.38);
  birdPivot.add(tail);

  // Head crest / feather tuft (or hat for santa / royal crown for gold/celestial/monarch)
  const crestColor =
    skinId === 'santa'
      ? 0xdc2626
      : skinId === 'gold' || skinId === 'celestial' || skinId === 'monarch'
        ? 0xfacc15
        : skin.bodyDark;
  const crestMat = track(
    new THREE.MeshStandardMaterial({
      color: crestColor,
      roughness: skinId === 'gold' ? 0.22 : 0.55,
      metalness: skinId === 'gold' ? 0.78 : 0.12,
    }),
  );
  const crest = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.14, 0.2)), crestMat);
  crest.position.set(0, 0.36, -0.04);
  birdPivot.add(crest);

  // Beak (facing +Z)
  const beakUpper = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.11, 0.24)), beakMat);
  beakUpper.position.set(0, -0.01, 0.41);
  birdPivot.add(beakUpper);
  const beakLower = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.08, 0.18)), beakMat);
  beakLower.position.set(0, -0.09, 0.36);
  birdPivot.add(beakLower);

  // Eyes (both left and right sides + front glint)
  const eyeGeo = track(new THREE.BoxGeometry(0.08, 0.15, 0.15));
  const pupilGeo = track(new THREE.BoxGeometry(0.06, 0.08, 0.07));
  [-1, 1].forEach((side) => {
    const ew = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    ew.position.set(side * 0.28, 0.09, 0.15);
    birdPivot.add(ew);
    const ep = new THREE.Mesh(pupilGeo, eyeBlackMat);
    ep.position.set(side * 0.31, 0.09, 0.2);
    birdPivot.add(ep);
  });

  // Flapping voxel wings
  const wingGeo = track(new THREE.BoxGeometry(0.12, 0.24, 0.36));
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.34, 0.02, -0.02);
  leftWing.castShadow = castShadow;
  birdPivot.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.34, 0.02, -0.02);
  rightWing.castShadow = castShadow;
  birdPivot.add(rightWing);

  // Subtle dark rim legs connecting bird to pedestal
  const legGeo = track(new THREE.BoxGeometry(0.08, 0.12, 0.08));
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, beakMat);
    leg.position.set(lx, 0.25, 0);
    group.add(leg);
  });

  return {
    group,
    birdPivot,
    leftWing,
    rightWing,
    ringMesh,
    currentTile: 0,
    visualX: PERIMETER_XZ[0].x,
    visualZ: PERIMETER_XZ[0].z,
    hopProgress: 1,
    hopQueue: [],
    hopFromX: PERIMETER_XZ[0].x,
    hopFromZ: PERIMETER_XZ[0].z,
    hopToX: PERIMETER_XZ[0].x,
    hopToZ: PERIMETER_XZ[0].z,
    facingAngle: 0,
    skinId,
    color: ringColor,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function getSlotOffset(slotIdx: number, totalOnTile: number): { dx: number; dz: number; scale: number } {
  if (totalOnTile <= 1) return { dx: 0, dz: 0, scale: 1 };
  const cols = totalOnTile <= 2 ? 2 : totalOnTile <= 4 ? 2 : 3;
  const rows = Math.ceil(totalOnTile / cols);
  const c = slotIdx % cols;
  const r = Math.floor(slotIdx / cols);
  const spread = totalOnTile <= 2 ? 0.44 : totalOnTile <= 4 ? 0.42 : 0.36;
  const dx = (c - (cols - 1) / 2) * spread * 2;
  const dz = (r - (rows - 1) / 2) * spread * 2;
  const scale = totalOnTile <= 2 ? 0.84 : totalOnTile <= 4 ? 0.7 : 0.56;
  return { dx, dz, scale };
}

export function PartyBoard3D({
  participants,
  activeActorId,
  diceValue,
  rolling,
  tvLite,
  moveAnim,
  resetCamSeq,
  onWebglUnavailable,
}: PartyBoard3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    participants,
    activeActorId,
    diceValue,
    rolling,
    moveAnim,
  });
  stateRef.current = { participants, activeActorId, diceValue, rolling, moveAnim };

  const lastMoveSeqRef = useRef(0);
  const camOrbitRef = useRef({ yaw: 0.42, pitch: 0.74, targetYaw: 0.42, targetPitch: 0.74, dist: 15.8 });
  const resetCamSeqRef = useRef(resetCamSeq);

  useEffect(() => {
    if (resetCamSeq !== resetCamSeqRef.current) {
      resetCamSeqRef.current = resetCamSeq;
      camOrbitRef.current.targetYaw = 0.42;
      camOrbitRef.current.targetPitch = 0.74;
    }
  }, [resetCamSeq]);

  const onFailRef = useRef(onWebglUnavailable);
  onFailRef.current = onWebglUnavailable;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const lite = tvLite || isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lite,
        powerPreference: lite ? 'low-power' : 'high-performance',
      });
    } catch {
      onFailRef.current();
      return;
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !lite;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 320, container.clientHeight || 260);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c192c);
    scene.fog = new THREE.FogExp2(0x0c192c, lite ? 0.022 : 0.026);

    // Procedural Studio RoomEnvironment (ensures glossy coins/stars/pedestals never appear flat)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 320) / Math.max(1, container.clientHeight || 260),
      0.5,
      90,
    );

    // Balanced warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    keyLight.position.set(10, 16, 10);
    if (!lite) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 36;
      const d = 9;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.03;
    }
    scene.add(keyLight);

    if (!lite) {
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
      rimLight.position.set(-10, 8, -9);
      scene.add(rimLight);
    }

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // Floating voxel island underside
    const islandTopGeo = track(new THREE.BoxGeometry(BOARD_HALF * 2 + 2.6, 0.68, BOARD_HALF * 2 + 2.6));
    const islandTopMat = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, metalness: 0.04 }));
    const islandTop = new THREE.Mesh(islandTopGeo, islandTopMat);
    islandTop.position.y = -0.35;
    islandTop.receiveShadow = true;
    scene.add(islandTop);

    const islandMidGeo = track(new THREE.BoxGeometry(BOARD_HALF * 2 + 1.8, 0.9, BOARD_HALF * 2 + 1.8));
    const islandMidMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92, metalness: 0.02 }));
    const islandMid = new THREE.Mesh(islandMidGeo, islandMidMat);
    islandMid.position.y = -1.12;
    scene.add(islandMid);

    const islandTipGeo = track(new THREE.BoxGeometry(BOARD_HALF * 1.45, 0.7, BOARD_HALF * 1.45));
    const islandTip = new THREE.Mesh(islandTipGeo, islandMidMat);
    islandTip.position.y = -1.85;
    scene.add(islandTip);

    // Cozy inner courtyard plaza + water rim
    const plazaGeo = track(new THREE.BoxGeometry(TILE_SPACING * 3 - 0.15, 0.2, TILE_SPACING * 3 - 0.15));
    const plazaMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.14 }));
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.position.y = 0.08;
    plaza.receiveShadow = true;
    scene.add(plaza);

    const centerPadGeo = track(new THREE.CylinderGeometry(1.45, 1.65, 0.22, 12));
    const centerPadMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 }));
    const centerPad = new THREE.Mesh(centerPadGeo, centerPadMat);
    centerPad.position.y = 0.22;
    centerPad.receiveShadow = true;
    scene.add(centerPad);

    // Active tile glowing ring marker
    const activeRingGeo = track(new THREE.RingGeometry(0.95, 1.12, 4));
    activeRingGeo.rotateX(-Math.PI / 2);
    activeRingGeo.rotateY(Math.PI / 4);
    const activeRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    const activeRing = new THREE.Mesh(activeRingGeo, activeRingMat);
    activeRing.position.set(PERIMETER_XZ[0].x, TILE_HEIGHT + 0.03, PERIMETER_XZ[0].z);
    scene.add(activeRing);

    // 16 stepped voxel tiles + spinning star markers
    const starMarkers: THREE.Mesh[] = [];
    const tileSideGeo = track(new THREE.BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE));
    const tileTopFaceGeo = track(new THREE.PlaneGeometry(TILE_SIZE - 0.08, TILE_SIZE - 0.08));
    tileTopFaceGeo.rotateX(-Math.PI / 2);
    const starGeo = track(new THREE.OctahedronGeometry(0.32, 0));
    const starMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.85,
      }),
    );

    PARTY_BOARD_TILES.forEach((tile, idx) => {
      const pos = PERIMETER_XZ[idx];
      const pal = tilePalette(tile.type);
      const sideMat = track(
        new THREE.MeshStandardMaterial({ color: pal.side, roughness: 0.72, metalness: 0.08 }),
      );
      const box = new THREE.Mesh(tileSideGeo, sideMat);
      box.position.set(pos.x, TILE_HEIGHT / 2, pos.z);
      box.castShadow = !lite;
      box.receiveShadow = true;
      scene.add(box);

      const tex = track(makeTileTexture(tile, maxAniso));
      const topMat = track(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.55,
          metalness: 0.1,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      const cap = new THREE.Mesh(tileTopFaceGeo, topMat);
      cap.position.set(pos.x, TILE_HEIGHT + 0.012, pos.z);
      cap.receiveShadow = true;
      scene.add(cap);

      if (tile.type === 'star') {
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(pos.x, TILE_HEIGHT + 1.45, pos.z);
        scene.add(star);
        starMarkers.push(star);
      }
    });

    // Voxel corner trees around the courtyard edges (using InstancedMesh for efficiency)
    const trunkGeo = track(new THREE.BoxGeometry(0.28, 0.55, 0.28));
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    const leafGeo = track(new THREE.BoxGeometry(0.75, 0.65, 0.75));
    const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 }));
    const treePositions = [
      [-1.85, -1.85],
      [1.85, -1.85],
      [-1.85, 1.85],
      [1.85, 1.85],
    ];
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treePositions.length);
    treePositions.forEach(([tx, tz], i) => {
      _mat4.makeTranslation(tx, 0.44, tz);
      trunks.setMatrixAt(i, _mat4);
      _scale.setScalar(0.92 + (i % 2) * 0.12);
      _quat.identity();
      _v3.set(tx, 0.95, tz);
      _mat4.compose(_v3, _quat, _scale);
      leaves.setMatrixAt(i, _mat4);
      _color.setHex(i % 2 === 0 ? 0x22c55e : 0x16a34a);
      leaves.setColorAt(i, _color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    scene.add(trunks);
    scene.add(leaves);

    // Floating voxel clouds around perimeter (drastically reduced on TV Lite)
    const cloudCount = lite ? 5 : 14;
    const cloudGeo = track(new THREE.BoxGeometry(1.7, 0.55, 1.2));
    const cloudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.9,
        metalness: 0.0,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    const cloudSeeds = Array.from({ length: cloudCount }, (_, i) => ({
      angle: (i / cloudCount) * Math.PI * 2,
      radius: 9.5 + (i % 3) * 2.1,
      height: -0.6 + (i % 4) * 1.4,
      speed: 0.04 + (i % 3) * 0.015,
      scale: 0.8 + (i % 4) * 0.2,
    }));
    clouds.frustumCulled = false;
    scene.add(clouds);

    // Animated 3D voxel dice in center plaza
    const diceGeo = track(new THREE.BoxGeometry(1.22, 1.22, 1.22));
    // BoxGeometry material order: +X (2), -X (5), +Y (1), -Y (6), +Z (3), -Z (4)
    const diceFaceOrder = [2, 5, 1, 6, 3, 4];
    const diceMats = diceFaceOrder.map((val) => {
      const tex = track(makeDiceFaceTexture(val, maxAniso));
      return track(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.35,
          metalness: 0.08,
        }),
      );
    });
    const diceMesh = new THREE.Mesh(diceGeo, diceMats);
    diceMesh.position.set(0, 1.38, 0);
    diceMesh.castShadow = !lite;
    scene.add(diceMesh);

    // Dynamic player bird rigs
    const rigs = new Map<string, BirdPieceRig>();
    const syncRigs = (list: PartyParticipant[]) => {
      const aliveIds = new Set(list.map((p) => p.id));
      for (const [id, rig] of rigs.entries()) {
        if (!aliveIds.has(id)) {
          scene.remove(rig.group);
          rig.dispose();
          rigs.delete(id);
        }
      }
      for (const p of list) {
        let rig = rigs.get(p.id);
        if (!rig || rig.skinId !== p.skinId || rig.color !== p.color) {
          if (rig) {
            scene.remove(rig.group);
            rig.dispose();
          }
          rig = buildVoxelBirdOnPedestal(p.skinId, p.color, !lite);
          const tilePos = PERIMETER_XZ[p.pos % PERIMETER_XZ.length];
          rig.currentTile = p.pos;
          rig.visualX = tilePos.x;
          rig.visualZ = tilePos.z;
          rig.group.position.set(tilePos.x, TILE_HEIGHT, tilePos.z);
          scene.add(rig.group);
          rigs.set(p.id, rig);
        }
      }
    };

    syncRigs(stateRef.current.participants);

    // Gentle pointer drag orbit
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;
    const onPointerDown = (ev: PointerEvent) => {
      dragging = true;
      lastPx = ev.clientX;
      lastPy = ev.clientY;
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging) return;
      const dx = ev.clientX - lastPx;
      const dy = ev.clientY - lastPy;
      lastPx = ev.clientX;
      lastPy = ev.clientY;
      camOrbitRef.current.targetYaw -= dx * 0.008;
      camOrbitRef.current.targetPitch = Math.max(
        0.42,
        Math.min(1.18, camOrbitRef.current.targetPitch + dy * 0.006),
      );
    };
    const onPointerUp = () => {
      dragging = false;
    };
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 320;
      const h = Math.max(1, container.clientHeight || 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const cur = stateRef.current;
      syncRigs(cur.participants);

      // Enqueue step-by-step hop animation when a new move arrives
      if (cur.moveAnim && cur.moveAnim.seq > lastMoveSeqRef.current) {
        lastMoveSeqRef.current = cur.moveAnim.seq;
        const rig = rigs.get(cur.moveAnim.actorId);
        if (rig && cur.moveAnim.steps.length > 0) {
          rig.hopQueue = [...cur.moveAnim.steps];
          rig.hopProgress = 1;
        }
      }

      // Compute occupancy offsets so multiple birds on one tile sit neatly side by side
      const tileGroups = new Map<number, string[]>();
      for (const p of cur.participants) {
        const rig = rigs.get(p.id);
        const tIdx = rig ? rig.currentTile : p.pos;
        const arr = tileGroups.get(tIdx) ?? [];
        arr.push(p.id);
        tileGroups.set(tIdx, arr);
      }

      // Animate birds
      for (const p of cur.participants) {
        const rig = rigs.get(p.id);
        if (!rig) continue;
        const isActive = p.id === cur.activeActorId;

        if (rig.hopProgress < 1) {
          rig.hopProgress = Math.min(1, rig.hopProgress + dt * 4.4);
          const ease = rig.hopProgress;
          const x = THREE.MathUtils.lerp(rig.hopFromX, rig.hopToX, ease);
          const z = THREE.MathUtils.lerp(rig.hopFromZ, rig.hopToZ, ease);
          const arcY = Math.sin(ease * Math.PI) * 1.15;
          rig.group.position.set(x, TILE_HEIGHT + arcY, z);
          rig.visualX = x;
          rig.visualZ = z;
          if (rig.hopProgress >= 1) {
            rig.currentTile = rig.hopQueue.shift() ?? p.pos;
          }
        } else if (rig.hopQueue.length > 0) {
          const nextTile = rig.hopQueue[0] % PERIMETER_XZ.length;
          const target = PERIMETER_XZ[nextTile];
          rig.hopFromX = rig.visualX;
          rig.hopFromZ = rig.visualZ;
          rig.hopToX = target.x;
          rig.hopToZ = target.z;
          rig.hopProgress = 0;
          const dx = target.x - rig.visualX;
          const dz = target.z - rig.visualZ;
          if (Math.hypot(dx, dz) > 0.05) {
            rig.facingAngle = Math.atan2(dx, dz);
          }
        } else {
          // Snap cleanly if state jumped (e.g. remote sync)
          rig.currentTile = p.pos;
          const occupants = tileGroups.get(p.pos) ?? [p.id];
          const slotIdx = Math.max(0, occupants.indexOf(p.id));
          const { dx, dz, scale } = getSlotOffset(slotIdx, occupants.length);
          const tp = PERIMETER_XZ[p.pos % PERIMETER_XZ.length];
          const tx = tp.x + dx;
          const tz = tp.z + dz;
          rig.visualX = THREE.MathUtils.damp(rig.visualX, tx, 8, dt);
          rig.visualZ = THREE.MathUtils.damp(rig.visualZ, tz, 8, dt);
          const idleBounce = isActive ? Math.abs(Math.sin(elapsed * 4.5)) * 0.14 : 0;
          rig.group.position.set(rig.visualX, TILE_HEIGHT + idleBounce, rig.visualZ);
          rig.group.scale.setScalar(THREE.MathUtils.damp(rig.group.scale.x, scale, 10, dt));
        }

        // Smooth facing + gentle wing flap
        rig.group.rotation.y = THREE.MathUtils.damp(
          rig.group.rotation.y,
          rig.facingAngle,
          9,
          dt,
        );
        const flap = Math.sin(elapsed * (isActive || rig.hopProgress < 1 ? 14 : 4)) * 0.38;
        rig.leftWing.rotation.z = 0.15 + flap;
        rig.rightWing.rotation.z = -0.15 - flap;
      }

      // Active tile marker tracks current turn player
      const activePlayer = cur.participants.find((p) => p.id === cur.activeActorId);
      if (activePlayer) {
        const rig = rigs.get(activePlayer.id);
        const targetPos = rig ? rig.group.position : PERIMETER_XZ[activePlayer.pos % PERIMETER_XZ.length];
        activeRing.position.x = THREE.MathUtils.damp(activeRing.position.x, targetPos.x, 7, dt);
        activeRing.position.z = THREE.MathUtils.damp(activeRing.position.z, targetPos.z, 7, dt);
        activeRingMat.color.set(activePlayer.color);
        activeRing.rotation.z = elapsed * 0.8;
      }

      // Spin 3D stars above star tiles
      starMarkers.forEach((s, i) => {
        s.rotation.y = elapsed * 1.8 + i;
        s.position.y = TILE_HEIGHT + 1.4 + Math.sin(elapsed * 2.6 + i) * 0.16;
      });

      // Drift floating voxel clouds
      cloudSeeds.forEach((c, i) => {
        const a = c.angle + elapsed * c.speed;
        _v3.set(Math.cos(a) * c.radius, c.height + Math.sin(elapsed * 0.7 + i) * 0.12, Math.sin(a) * c.radius);
        _quat.identity();
        _scale.setScalar(c.scale);
        _mat4.compose(_v3, _quat, _scale);
        clouds.setMatrixAt(i, _mat4);
      });
      clouds.instanceMatrix.needsUpdate = true;

      // Animate central 3D voxel dice
      if (cur.rolling) {
        diceMesh.rotation.x += dt * 11;
        diceMesh.rotation.y += dt * 13;
        diceMesh.rotation.z += dt * 7;
        diceMesh.position.y = 2.0 + Math.abs(Math.sin(elapsed * 9)) * 0.55;
      } else {
        const targetE = getDiceTargetEuler(cur.diceValue ?? 1);
        _euler.set(targetE.x, targetE.y, targetE.z);
        _quat.setFromEuler(_euler);
        diceMesh.quaternion.slerp(_quat, 1 - Math.exp(-8 * dt));
        diceMesh.position.y = 1.4 + Math.sin(elapsed * 2.2) * 0.1;
      }

      // Smooth damped camera orbit gently centered toward active board/player
      const orb = camOrbitRef.current;
      orb.yaw = THREE.MathUtils.damp(orb.yaw, orb.targetYaw, 6, dt);
      orb.pitch = THREE.MathUtils.damp(orb.pitch, orb.targetPitch, 6, dt);
      const focusX = activePlayer ? (rigs.get(activePlayer.id)?.visualX ?? 0) * 0.22 : 0;
      const focusZ = activePlayer ? (rigs.get(activePlayer.id)?.visualZ ?? 0) * 0.22 : 0;
      _v3Target.set(focusX, 0.4, focusZ);
      const baseDist = lite ? orb.dist + 0.6 : orb.dist;
      const aspectBoost =
        camera.aspect < 1
          ? Math.min(1.65, 1 / Math.max(0.58, camera.aspect))
          : camera.aspect > 1.35
            ? Math.max(0.84, 1 - (camera.aspect - 1.35) * 0.14)
            : 1;
      const dist = baseDist * aspectBoost;
      camera.position.set(
        focusX + Math.sin(orb.yaw) * Math.cos(orb.pitch) * dist,
        Math.sin(orb.pitch) * dist,
        focusZ + Math.cos(orb.yaw) * Math.cos(orb.pitch) * dist,
      );
      camera.lookAt(_v3Target);

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      rigs.forEach((rig) => {
        scene.remove(rig.group);
        rig.dispose();
      });
      rigs.clear();
      disposables.forEach((d) => d.dispose());
      envRT.dispose();
      renderer.dispose();
    };
  }, [tvLite]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full min-h-[250px] sm:min-h-[300px] rounded-xl overflow-hidden bg-[#0c192c] border border-[#263854]"
    />
  );
}

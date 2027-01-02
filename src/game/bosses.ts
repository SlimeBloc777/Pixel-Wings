import type { MapId } from './types';

export type BossAttackKind =
  | 'volley'
  | 'lanes_beam'
  | 'wave_orbs'
  | 'burst_spread'
  | 'sweeping_laser'
  | 'spiral_ring'
  | 'cross_barrage';

/** Guaranteed pause (in seconds) after an attack finishes before the next telegraph starts. */
export const BOSS_POST_ATTACK_COOLDOWN = 1.8;

export interface BossDef {
  world: number; // 1..10
  mapId: MapId;
  maxHp: number;
  attackInterval: number; // baseline cadence reference (seconds)
  telegraphDuration: number; // seconds before attack launches
  projectileSpeed: number;
  laserSpawnInterval: number; // seconds between guaranteed Laser pickup spawns
  rewardCoins: number;
  bodyColor: string;
  accentColor: string;
  darkColor: string;
  eyeColor: string;
  glowColor: string;
  lightColor: string;
  patterns: BossAttackKind[];
}

export const BOSS_DEFS: BossDef[] = [
  {
    world: 1,
    mapId: 'default',
    maxHp: 3,
    attackInterval: 3.85,
    telegraphDuration: 1.2,
    projectileSpeed: 128,
    laserSpawnInterval: 4.4,
    rewardCoins: 35,
    bodyColor: '#d97706',
    accentColor: '#facc15',
    darkColor: '#78350f',
    lightColor: '#fde68a',
    eyeColor: '#fef08a',
    glowColor: '#fde047',
    patterns: ['volley', 'lanes_beam', 'cross_barrage'],
  },
  {
    world: 2,
    mapId: 'city',
    maxHp: 4,
    attackInterval: 3.55,
    telegraphDuration: 1.16,
    projectileSpeed: 140,
    laserSpawnInterval: 4.5,
    rewardCoins: 42,
    bodyColor: '#475569',
    accentColor: '#38bdf8',
    darkColor: '#1e293b',
    lightColor: '#94a3b8',
    eyeColor: '#fb7185',
    glowColor: '#38bdf8',
    patterns: ['lanes_beam', 'sweeping_laser', 'burst_spread', 'cross_barrage'],
  },
  {
    world: 3,
    mapId: 'forest',
    maxHp: 4,
    attackInterval: 3.4,
    telegraphDuration: 1.14,
    projectileSpeed: 148,
    laserSpawnInterval: 4.6,
    rewardCoins: 48,
    bodyColor: '#15803d',
    accentColor: '#86efac',
    darkColor: '#3f2e1f',
    lightColor: '#4ade80',
    eyeColor: '#facc15',
    glowColor: '#4ade80',
    patterns: ['wave_orbs', 'spiral_ring', 'volley'],
  },
  {
    world: 4,
    mapId: 'desert',
    maxHp: 5,
    attackInterval: 3.25,
    telegraphDuration: 1.1,
    projectileSpeed: 158,
    laserSpawnInterval: 4.6,
    rewardCoins: 55,
    bodyColor: '#d97706',
    accentColor: '#fde68a',
    darkColor: '#92400e',
    lightColor: '#fbbf24',
    eyeColor: '#f97316',
    glowColor: '#fbbf24',
    patterns: ['lanes_beam', 'cross_barrage', 'burst_spread'],
  },
  {
    world: 5,
    mapId: 'snow',
    maxHp: 5,
    attackInterval: 3.1,
    telegraphDuration: 1.08,
    projectileSpeed: 164,
    laserSpawnInterval: 4.7,
    rewardCoins: 62,
    bodyColor: '#cbd5e1',
    accentColor: '#38bdf8',
    darkColor: '#475569',
    lightColor: '#f8fafc',
    eyeColor: '#0ea5e9',
    glowColor: '#bae6fd',
    patterns: ['spiral_ring', 'burst_spread', 'sweeping_laser'],
  },
  {
    world: 6,
    mapId: 'volcano',
    maxHp: 6,
    attackInterval: 2.95,
    telegraphDuration: 1.04,
    projectileSpeed: 172,
    laserSpawnInterval: 4.7,
    rewardCoins: 70,
    bodyColor: '#991b1b',
    accentColor: '#fb923c',
    darkColor: '#450a0a',
    lightColor: '#ef4444',
    eyeColor: '#fef08a',
    glowColor: '#f97316',
    patterns: ['sweeping_laser', 'burst_spread', 'spiral_ring'],
  },
  {
    world: 7,
    mapId: 'ocean',
    maxHp: 6,
    attackInterval: 2.8,
    telegraphDuration: 1.02,
    projectileSpeed: 180,
    laserSpawnInterval: 4.8,
    rewardCoins: 78,
    bodyColor: '#0f766e',
    accentColor: '#5eead4',
    darkColor: '#134e4a',
    lightColor: '#2dd4bf',
    eyeColor: '#fda4af',
    glowColor: '#2dd4bf',
    patterns: ['wave_orbs', 'spiral_ring', 'cross_barrage', 'lanes_beam'],
  },
  {
    world: 8,
    mapId: 'factory',
    maxHp: 7,
    attackInterval: 2.7,
    telegraphDuration: 0.98,
    projectileSpeed: 188,
    laserSpawnInterval: 4.8,
    rewardCoins: 86,
    bodyColor: '#52525b',
    accentColor: '#f59e0b',
    darkColor: '#27272a',
    lightColor: '#a1a1aa',
    eyeColor: '#ef4444',
    glowColor: '#fbbf24',
    patterns: ['sweeping_laser', 'cross_barrage', 'lanes_beam', 'burst_spread'],
  },
  {
    world: 9,
    mapId: 'sky',
    maxHp: 7,
    attackInterval: 2.6,
    telegraphDuration: 0.96,
    projectileSpeed: 196,
    laserSpawnInterval: 4.9,
    rewardCoins: 95,
    bodyColor: '#bae6fd',
    accentColor: '#facc15',
    darkColor: '#1d4ed8',
    lightColor: '#f0f9ff',
    eyeColor: '#fde047',
    glowColor: '#67e8f9',
    patterns: ['sweeping_laser', 'spiral_ring', 'wave_orbs'],
  },
  {
    world: 10,
    mapId: 'castle',
    maxHp: 8,
    attackInterval: 2.45,
    telegraphDuration: 0.94,
    projectileSpeed: 206,
    laserSpawnInterval: 4.9,
    rewardCoins: 120,
    bodyColor: '#581c87',
    accentColor: '#facc15',
    darkColor: '#1e1b4b',
    lightColor: '#9333ea',
    eyeColor: '#fb7185',
    glowColor: '#c084fc',
    patterns: ['sweeping_laser', 'spiral_ring', 'cross_barrage', 'lanes_beam'],
  },
];

export function getBossDef(world: number): BossDef {
  const safe = Math.max(1, Math.min(BOSS_DEFS.length, Math.floor(world)));
  return BOSS_DEFS[safe - 1];
}

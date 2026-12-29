import type { MapId } from './types';

export type BossAttackKind = 'volley' | 'lanes_beam' | 'wave_orbs' | 'burst_spread';

export interface BossDef {
  world: number; // 1..10
  mapId: MapId;
  maxHp: number;
  attackInterval: number; // seconds between telegraphed patterns
  telegraphDuration: number; // seconds before attack launches
  projectileSpeed: number;
  laserSpawnInterval: number; // seconds between guaranteed Laser pickup spawns
  rewardCoins: number;
  bodyColor: string;
  accentColor: string;
  darkColor: string;
  eyeColor: string;
  glowColor: string;
  patterns: BossAttackKind[];
}

export const BOSS_DEFS: BossDef[] = [
  {
    world: 1,
    mapId: 'default',
    maxHp: 3,
    attackInterval: 3.1,
    telegraphDuration: 0.72,
    projectileSpeed: 175,
    laserSpawnInterval: 4.8,
    rewardCoins: 35,
    bodyColor: '#d97706',
    accentColor: '#facc15',
    darkColor: '#78350f',
    eyeColor: '#fef08a',
    glowColor: '#fde047',
    patterns: ['volley', 'lanes_beam'],
  },
  {
    world: 2,
    mapId: 'city',
    maxHp: 4,
    attackInterval: 2.85,
    telegraphDuration: 0.68,
    projectileSpeed: 192,
    laserSpawnInterval: 4.9,
    rewardCoins: 42,
    bodyColor: '#475569',
    accentColor: '#38bdf8',
    darkColor: '#1e293b',
    eyeColor: '#fb7185',
    glowColor: '#38bdf8',
    patterns: ['volley', 'lanes_beam', 'burst_spread'],
  },
  {
    world: 3,
    mapId: 'forest',
    maxHp: 4,
    attackInterval: 2.7,
    telegraphDuration: 0.66,
    projectileSpeed: 205,
    laserSpawnInterval: 5.0,
    rewardCoins: 48,
    bodyColor: '#166534',
    accentColor: '#86efac',
    darkColor: '#3f2e1f',
    eyeColor: '#facc15',
    glowColor: '#4ade80',
    patterns: ['wave_orbs', 'volley', 'lanes_beam'],
  },
  {
    world: 4,
    mapId: 'desert',
    maxHp: 5,
    attackInterval: 2.55,
    telegraphDuration: 0.64,
    projectileSpeed: 216,
    laserSpawnInterval: 5.0,
    rewardCoins: 55,
    bodyColor: '#d97706',
    accentColor: '#fde68a',
    darkColor: '#92400e',
    eyeColor: '#f97316',
    glowColor: '#fbbf24',
    patterns: ['lanes_beam', 'burst_spread', 'wave_orbs'],
  },
  {
    world: 5,
    mapId: 'snow',
    maxHp: 5,
    attackInterval: 2.45,
    telegraphDuration: 0.62,
    projectileSpeed: 228,
    laserSpawnInterval: 5.1,
    rewardCoins: 62,
    bodyColor: '#e2e8f0',
    accentColor: '#38bdf8',
    darkColor: '#64748b',
    eyeColor: '#0ea5e9',
    glowColor: '#bae6fd',
    patterns: ['burst_spread', 'lanes_beam', 'wave_orbs'],
  },
  {
    world: 6,
    mapId: 'volcano',
    maxHp: 6,
    attackInterval: 2.3,
    telegraphDuration: 0.58,
    projectileSpeed: 240,
    laserSpawnInterval: 5.1,
    rewardCoins: 70,
    bodyColor: '#991b1b',
    accentColor: '#fb923c',
    darkColor: '#450a0a',
    eyeColor: '#fef08a',
    glowColor: '#f97316',
    patterns: ['burst_spread', 'lanes_beam', 'volley', 'wave_orbs'],
  },
  {
    world: 7,
    mapId: 'ocean',
    maxHp: 6,
    attackInterval: 2.2,
    telegraphDuration: 0.56,
    projectileSpeed: 250,
    laserSpawnInterval: 5.2,
    rewardCoins: 78,
    bodyColor: '#0f766e',
    accentColor: '#5eead4',
    darkColor: '#134e4a',
    eyeColor: '#fda4af',
    glowColor: '#2dd4bf',
    patterns: ['wave_orbs', 'burst_spread', 'lanes_beam'],
  },
  {
    world: 8,
    mapId: 'factory',
    maxHp: 7,
    attackInterval: 2.1,
    telegraphDuration: 0.54,
    projectileSpeed: 262,
    laserSpawnInterval: 5.2,
    rewardCoins: 86,
    bodyColor: '#71717a',
    accentColor: '#f59e0b',
    darkColor: '#27272a',
    eyeColor: '#ef4444',
    glowColor: '#fbbf24',
    patterns: ['lanes_beam', 'volley', 'burst_spread', 'wave_orbs'],
  },
  {
    world: 9,
    mapId: 'sky',
    maxHp: 7,
    attackInterval: 2.0,
    telegraphDuration: 0.52,
    projectileSpeed: 274,
    laserSpawnInterval: 5.3,
    rewardCoins: 95,
    bodyColor: '#e0f2fe',
    accentColor: '#facc15',
    darkColor: '#1d4ed8',
    eyeColor: '#fde047',
    glowColor: '#67e8f9',
    patterns: ['wave_orbs', 'lanes_beam', 'burst_spread', 'volley'],
  },
  {
    world: 10,
    mapId: 'castle',
    maxHp: 8,
    attackInterval: 1.88,
    telegraphDuration: 0.5,
    projectileSpeed: 288,
    laserSpawnInterval: 5.4,
    rewardCoins: 120,
    bodyColor: '#581c87',
    accentColor: '#facc15',
    darkColor: '#1e1b4b',
    eyeColor: '#fb7185',
    glowColor: '#c084fc',
    patterns: ['lanes_beam', 'burst_spread', 'wave_orbs', 'volley'],
  },
];

export function getBossDef(world: number): BossDef {
  const safe = Math.max(1, Math.min(BOSS_DEFS.length, Math.floor(world)));
  return BOSS_DEFS[safe - 1];
}

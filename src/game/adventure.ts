import type { AdventureLevelDef, AdventureSaveState, BirdSkinId, MapId } from './types';

export const ADVENTURE_WORLD_COUNT = 10;
export const ADVENTURE_STAGES_PER_WORLD = 5;
export const ADVENTURE_TOTAL_LEVELS = ADVENTURE_WORLD_COUNT * ADVENTURE_STAGES_PER_WORLD;

export const ADVENTURE_WORLD_MAPS: MapId[] = [
  'default',
  'city',
  'forest',
  'desert',
  'snow',
  'volcano',
  'ocean',
  'factory',
  'sky',
  'castle',
];

export const ADVENTURE_SKIN_REWARDS: Record<number, BirdSkinId> = {
  2: 'cup',
  4: 'mug',
  7: 'chalice',
  10: 'dice',
};

export const ADVENTURE_MAP_UNLOCKS: Record<number, MapId> = {
  6: 'volcano',
  7: 'ocean',
  8: 'factory',
  9: 'sky',
  10: 'castle',
};

export const ADVENTURE_UNLOCKED_ONLY_MAPS = new Set<MapId>([
  'volcano',
  'ocean',
  'factory',
  'sky',
  'castle',
]);

export const ADVENTURE_LEAD_IN = 220;
export const ADVENTURE_OUTRO = 165;
const ADVENTURE_PIPE_WIDTH = 52;

export const ADVENTURE_LEVELS: AdventureLevelDef[] = (() => {
  const levels: AdventureLevelDef[] = [];
  for (let w = 1; w <= ADVENTURE_WORLD_COUNT; w++) {
    const mapId = ADVENTURE_WORLD_MAPS[w - 1];
    const baseSpeed = 114 + (w - 1) * 7;
    const baseGap = Math.max(114, 154 - (w - 1) * 4);
    const baseSpacing = Math.max(186, 224 - (w - 1) * 3);

    for (let s = 1; s <= ADVENTURE_STAGES_PER_WORLD; s++) {
      const index = (w - 1) * ADVENTURE_STAGES_PER_WORLD + (s - 1);
      const isFinale = s === 5;
      const pipeSpacing = Math.max(178, baseSpacing - (isFinale ? 10 : 0));

      let goalType: AdventureLevelDef['goalType'] = 'distance';
      let pipeCount = 5;
      let goalTarget = 0;
      const bonusCoinPipeIndices: number[] = [];
      const powerUpPipeIndices: number[] = [];

      if (s === 1) {
        goalType = 'distance';
        pipeCount = 4 + Math.floor(w * 0.4); // 4..8 pipes
      } else if (s === 2) {
        goalType = 'coins';
        pipeCount = 5 + Math.floor(w * 0.5); // 5..10 pipes
      } else if (s === 3) {
        goalType = 'pipes';
        pipeCount = 6 + Math.floor(w * 0.55); // 6..11 pipes
      } else if (s === 4) {
        goalType = 'powerups';
        pipeCount = 6 + Math.floor(w * 0.45); // 6..10 pipes
      } else {
        goalType = 'finale';
        pipeCount = 8 + Math.floor(w * 0.55); // 8..13 pipes
      }

      // Deterministic guaranteed bonus coins between consecutive pipes
      if (s === 2 || s === 5) {
        for (let i = 0; i < pipeCount - 1; i++) bonusCoinPipeIndices.push(i);
      } else {
        for (let i = 0; i < pipeCount - 1; i += 2) bonusCoinPipeIndices.push(i);
      }
      const guaranteedCoins = pipeCount + bonusCoinPipeIndices.length;

      // Deterministic targetDistance derived directly from exact pipeCount
      const targetDistance =
        ADVENTURE_LEAD_IN + (pipeCount - 1) * pipeSpacing + ADVENTURE_PIPE_WIDTH + ADVENTURE_OUTRO;

      if (s === 1) {
        goalTarget = Math.round(targetDistance / 10);
      } else if (s === 2) {
        goalTarget = Math.max(4, Math.min(pipeCount, Math.floor(guaranteedCoins * 0.5)));
      } else if (s === 3) {
        goalTarget = pipeCount;
      } else if (s === 4) {
        goalTarget = w >= 4 ? 2 : 1;
        const desiredCount = goalTarget + 1; // extra backup power-up so missing 1 never soft-locks
        const maxIdx = Math.max(0, pipeCount - 2);
        const set = new Set<number>();
        for (let k = 0; k < desiredCount; k++) {
          const frac = (k + 0.5) / desiredCount;
          const idx = Math.max(0, Math.min(maxIdx, Math.round(frac * maxIdx)));
          set.add(idx);
        }
        // Guarantee count >= desiredCount when pipeCount permits
        for (let i = 0; i <= maxIdx && set.size < desiredCount; i++) {
          set.add(i);
        }
        powerUpPipeIndices.push(...Array.from(set).sort((a, b) => a - b));
      } else {
        goalTarget = Math.max(5, Math.min(guaranteedCoins - 2, Math.floor(guaranteedCoins * 0.45)));
        const idxA = Math.min(Math.max(0, pipeCount - 2), 1);
        const idxB = Math.min(Math.max(0, pipeCount - 2), Math.floor(pipeCount * 0.55));
        const set = new Set<number>([idxA, idxB]);
        powerUpPipeIndices.push(...Array.from(set).sort((a, b) => a - b));
      }

      // Star thresholds strictly bounded inside guaranteedCoins so 3 stars is 100% reachable
      const rawStar2 =
        s === 2
          ? Math.max(goalTarget + 1, Math.ceil(guaranteedCoins * 0.62))
          : Math.max(3, Math.ceil(guaranteedCoins * 0.45));
      const star2Coins = Math.min(guaranteedCoins - 1, rawStar2);
      const rawStar3 =
        s === 2
          ? Math.max(star2Coins + 1, Math.ceil(guaranteedCoins * 0.78))
          : Math.max(star2Coins + 1, Math.ceil(guaranteedCoins * 0.68));
      const star3Coins = Math.min(guaranteedCoins, Math.max(star2Coins + 1, rawStar3));

      const speed = baseSpeed + (s - 1) * 4 + (isFinale ? 8 : 0);
      const gapHeight = Math.max(106, baseGap - (isFinale ? 8 : s === 4 ? 4 : 0));
      const movingPipes = isFinale ? w >= 2 : s === 4 ? w >= 3 : s === 3 && w >= 6;

      levels.push({
        index,
        world: w,
        stage: s,
        mapId,
        goalType,
        pipeCount,
        leadInDistance: ADVENTURE_LEAD_IN,
        targetDistance,
        goalTarget,
        guaranteedCoins,
        bonusCoinPipeIndices,
        powerUpPipeIndices,
        star2Coins,
        star3Coins,
        speed,
        gapHeight,
        movingPipes,
        pipeSpacing,
        rewardCoins: 10 + w * 4 + s * 3 + (isFinale ? 15 : 0),
        star3BonusCoins: 8 + w * 2,
        rewardSkin: isFinale ? ADVENTURE_SKIN_REWARDS[w] : undefined,
        unlocksMap: isFinale ? ADVENTURE_MAP_UNLOCKS[w] : undefined,
      });
    }
  }
  return levels;
})();

export function getAdventureLevel(index: number): AdventureLevelDef {
  const safe = Math.max(0, Math.min(ADVENTURE_TOTAL_LEVELS - 1, Math.floor(index)));
  return ADVENTURE_LEVELS[safe];
}

export function createDefaultAdventureState(): AdventureSaveState {
  return {
    stars: '0'.repeat(ADVENTURE_TOTAL_LEVELS),
    highestWorld: 1,
    bossStars: '0'.repeat(ADVENTURE_WORLD_COUNT),
    bossRushBest: 0,
  };
}

export function sanitizeAdventureState(raw: unknown): AdventureSaveState {
  if (!raw || typeof raw !== 'object') return createDefaultAdventureState();
  const obj = raw as Partial<AdventureSaveState>;
  const rawStars = typeof obj.stars === 'string' ? obj.stars : '';
  let stars = '';
  for (let i = 0; i < ADVENTURE_TOTAL_LEVELS; i++) {
    const ch = rawStars[i];
    stars += ch === '1' || ch === '2' || ch === '3' ? ch : '0';
  }
  const rawBoss = typeof obj.bossStars === 'string' ? obj.bossStars : '';
  let bossStars = '';
  for (let i = 0; i < ADVENTURE_WORLD_COUNT; i++) {
    const ch = rawBoss[i];
    bossStars += ch === '1' || ch === '2' || ch === '3' ? ch : '0';
  }
  const bossRushBest =
    typeof obj.bossRushBest === 'number' && Number.isFinite(obj.bossRushBest)
      ? Math.max(0, Math.min(ADVENTURE_WORLD_COUNT, Math.floor(obj.bossRushBest)))
      : 0;
  const hw =
    typeof obj.highestWorld === 'number' && Number.isFinite(obj.highestWorld)
      ? Math.max(1, Math.min(ADVENTURE_WORLD_COUNT, Math.floor(obj.highestWorld)))
      : 1;
  // Ensure highestWorld reflects any completed world finals in stars
  let derived = hw;
  for (let w = 1; w < ADVENTURE_WORLD_COUNT; w++) {
    if (getLevelStars({ stars, highestWorld: derived }, w * 5 - 1) > 0) {
      derived = Math.max(derived, w + 1);
    }
  }
  return {
    stars,
    highestWorld: Math.min(ADVENTURE_WORLD_COUNT, derived),
    bossStars,
    bossRushBest,
  };
}

export function getLevelStars(state: AdventureSaveState, levelIndex: number): number {
  const ch = state.stars[levelIndex];
  if (ch === '3') return 3;
  if (ch === '2') return 2;
  if (ch === '1') return 1;
  return 0;
}

export function getTotalAdventureStars(state: AdventureSaveState): number {
  let sum = 0;
  for (let i = 0; i < ADVENTURE_TOTAL_LEVELS; i++) {
    sum += getLevelStars(state, i);
  }
  return sum;
}

export function getWorldStars(state: AdventureSaveState, world: number): number {
  const start = (world - 1) * ADVENTURE_STAGES_PER_WORLD;
  let sum = 0;
  for (let i = 0; i < ADVENTURE_STAGES_PER_WORLD; i++) {
    sum += getLevelStars(state, start + i);
  }
  return sum;
}

export function isLevelUnlocked(state: AdventureSaveState, levelIndex: number): boolean {
  if (levelIndex <= 0) return true;
  const def = getAdventureLevel(levelIndex);
  if (def.world > state.highestWorld) return false;
  if (def.stage === 1) return true;
  return getLevelStars(state, levelIndex - 1) > 0;
}

export function isWorldCompleted(state: AdventureSaveState, world: number): boolean {
  const finalIndex = world * ADVENTURE_STAGES_PER_WORLD - 1;
  return getLevelStars(state, finalIndex) > 0;
}

export function getAdventureUnlockedSkins(state: AdventureSaveState): BirdSkinId[] {
  const out: BirdSkinId[] = [];
  for (const [worldStr, skinId] of Object.entries(ADVENTURE_SKIN_REWARDS)) {
    if (isWorldCompleted(state, Number(worldStr))) {
      out.push(skinId);
    }
  }
  return out;
}

export function getAdventureUnlockedMaps(state: AdventureSaveState): MapId[] {
  const out: MapId[] = [];
  for (const [worldStr, mapId] of Object.entries(ADVENTURE_MAP_UNLOCKS)) {
    if (isWorldCompleted(state, Number(worldStr))) {
      out.push(mapId);
    }
  }
  return out;
}

export function getBossStars(state: AdventureSaveState, world: number): number {
  const idx = Math.max(0, Math.min(ADVENTURE_WORLD_COUNT - 1, Math.floor(world) - 1));
  const ch = state.bossStars?.[idx];
  if (ch === '3') return 3;
  if (ch === '2') return 2;
  if (ch === '1') return 1;
  return 0;
}

export function getTotalBossStars(state: AdventureSaveState): number {
  let sum = 0;
  for (let w = 1; w <= ADVENTURE_WORLD_COUNT; w++) {
    sum += getBossStars(state, w);
  }
  return sum;
}

export function getDefeatedBossCount(state: AdventureSaveState): number {
  let count = 0;
  for (let w = 1; w <= ADVENTURE_WORLD_COUNT; w++) {
    if (getBossStars(state, w) > 0) count += 1;
  }
  return count;
}

export function isBossUnlocked(state: AdventureSaveState, world: number): boolean {
  // Backwards compatible: any world where stage 5 was already cleared immediately unlocks its Boss!
  return isWorldCompleted(state, world);
}

export function isBossRushUnlocked(state: AdventureSaveState): boolean {
  return getDefeatedBossCount(state) >= 1;
}

export function getUnlockedAdventureLevelIndices(state: AdventureSaveState): number[] {
  const out: number[] = [];
  for (let i = 0; i < ADVENTURE_TOTAL_LEVELS; i++) {
    if (isLevelUnlocked(state, i)) out.push(i);
  }
  return out.length > 0 ? out : [0];
}

export function recordBossClear(
  current: AdventureSaveState,
  world: number,
  starsEarned: number,
): { nextState: AdventureSaveState; isFirstClear: boolean; prevStars: number } {
  const safe = sanitizeAdventureState(current);
  const idx = Math.max(0, Math.min(ADVENTURE_WORLD_COUNT - 1, Math.floor(world) - 1));
  const clamped = Math.max(1, Math.min(3, Math.floor(starsEarned)));
  const prevStars = getBossStars(safe, world);
  const nextVal = Math.max(prevStars, clamped);
  const arr = (safe.bossStars ?? '0'.repeat(ADVENTURE_WORLD_COUNT)).split('');
  arr[idx] = String(nextVal);
  return {
    nextState: {
      ...safe,
      bossStars: arr.join(''),
    },
    isFirstClear: prevStars === 0,
    prevStars,
  };
}

export function recordBossRushBest(
  current: AdventureSaveState,
  bossesDefeated: number,
): AdventureSaveState {
  const safe = sanitizeAdventureState(current);
  const clamped = Math.max(0, Math.min(ADVENTURE_WORLD_COUNT, Math.floor(bossesDefeated)));
  return {
    ...safe,
    bossRushBest: Math.max(safe.bossRushBest ?? 0, clamped),
  };
}

export function mergeAdventureStates(
  a: AdventureSaveState,
  b?: AdventureSaveState | null,
): AdventureSaveState {
  const sa = sanitizeAdventureState(a);
  if (!b) return sa;
  const sb = sanitizeAdventureState(b);
  let stars = '';
  for (let i = 0; i < ADVENTURE_TOTAL_LEVELS; i++) {
    const va = Number(sa.stars[i] || 0);
    const vb = Number(sb.stars[i] || 0);
    stars += String(Math.max(va, vb));
  }
  let bossStars = '';
  for (let i = 0; i < ADVENTURE_WORLD_COUNT; i++) {
    const va = Number(sa.bossStars?.[i] || 0);
    const vb = Number(sb.bossStars?.[i] || 0);
    bossStars += String(Math.max(va, vb));
  }
  return sanitizeAdventureState({
    stars,
    highestWorld: Math.max(sa.highestWorld, sb.highestWorld),
    bossStars,
    bossRushBest: Math.max(sa.bossRushBest ?? 0, sb.bossRushBest ?? 0),
  });
}

export function recordAdventureClear(
  current: AdventureSaveState,
  levelIndex: number,
  starsEarned: number,
): {
  nextState: AdventureSaveState;
  prevStars: number;
  isFirstClear: boolean;
  newlyEarnedThreeStars: boolean;
  unlockedSkin: BirdSkinId | null;
  unlockedMap: MapId | null;
} {
  const safe = sanitizeAdventureState(current);
  const clampedStars = Math.max(1, Math.min(3, Math.floor(starsEarned)));
  const prevStars = getLevelStars(safe, levelIndex);
  const nextStarsVal = Math.max(prevStars, clampedStars);
  const arr = safe.stars.split('');
  arr[levelIndex] = String(nextStarsVal);

  const def = getAdventureLevel(levelIndex);
  const wasWorldDone = isWorldCompleted(safe, def.world);
  const nextHighest =
    def.stage === 5 && def.world < ADVENTURE_WORLD_COUNT
      ? Math.max(safe.highestWorld, def.world + 1)
      : safe.highestWorld;

  const nextState: AdventureSaveState = {
    ...safe,
    stars: arr.join(''),
    highestWorld: nextHighest,
  };

  const nowWorldDone = isWorldCompleted(nextState, def.world);
  const unlockedSkin = !wasWorldDone && nowWorldDone && def.rewardSkin ? def.rewardSkin : null;
  const unlockedMap = !wasWorldDone && nowWorldDone && def.unlocksMap ? def.unlocksMap : null;

  return {
    nextState,
    prevStars,
    isFirstClear: prevStars === 0,
    newlyEarnedThreeStars: prevStars < 3 && nextStarsVal === 3,
    unlockedSkin,
    unlockedMap,
  };
}

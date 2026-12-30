import type { AchievementId, AchievementStats, AdventureSaveState, BirdSkinId } from './types';
import { getDefeatedBossCount } from './adventure';

export interface AchievementDef {
  id: AchievementId;
  category: 'general' | 'christmas';
  seasonal?: 'christmas';
  isMaster?: boolean;
  icon:
    | 'trophy'
    | 'star'
    | 'medal'
    | 'coins'
    | 'flame'
    | 'shield'
    | 'magnet'
    | 'clock'
    | 'gamepad'
    | 'palette'
    | 'crown'
    | 'zap'
    | 'snowflake'
    | 'swords'
    | 'flag';
  goal: number;
  getProgress: (ctx: AchievementEvalContext) => number;
}

export interface AchievementEvalContext {
  bestScore: number;
  totalCoins: number;
  gamesPlayed: number;
  unlockedSkins: BirdSkinId[];
  stats: AchievementStats;
  christmasActive: boolean;
  adventure?: AdventureSaveState;
  unlockedAchievements?: AchievementId[];
}

export const CHRISTMAS_SKIN_IDS: BirdSkinId[] = ['santa', 'reindeer', 'snowman'];

export const DEFAULT_ACHIEVEMENT_STATS: AchievementStats = {
  bestCoinsRun: 0,
  bestStreak: 0,
  shieldsBroken: 0,
  magnetsCollected: 0,
  slowmosCollected: 0,
  snowballsCollected: 0,
  doubleSnowShields: 0,
  recordsBroken: 0,
  lanGames: 0,
  lanSteals: 0,
  xmasGames: 0,
  xmasBestScore: 0,
  bossesDefeated: 0,
  bossRushBest: 0,
  laserHits: 0,
  turboUses: 0,
  raceGames: 0,
  raceWins: 0,
  partyGames: 0,
};

function clampInt(val: unknown, max = 999999): number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0
    ? Math.min(max, Math.floor(val))
    : 0;
}

export function sanitizeAchievementStats(raw: unknown): AchievementStats {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<AchievementStats>;
  return {
    bestCoinsRun: clampInt(s.bestCoinsRun, 9999),
    bestStreak: clampInt(s.bestStreak, 999),
    shieldsBroken: clampInt(s.shieldsBroken, 99999),
    magnetsCollected: clampInt(s.magnetsCollected, 99999),
    slowmosCollected: clampInt(s.slowmosCollected, 99999),
    snowballsCollected: clampInt(s.snowballsCollected, 99999),
    doubleSnowShields: clampInt(s.doubleSnowShields, 99999),
    recordsBroken: clampInt(s.recordsBroken, 99999),
    lanGames: clampInt(s.lanGames, 99999),
    lanSteals: clampInt(s.lanSteals, 99999),
    xmasGames: clampInt(s.xmasGames, 99999),
    xmasBestScore: clampInt(s.xmasBestScore, 99999),
    bossesDefeated: clampInt(s.bossesDefeated, 10),
    bossRushBest: clampInt(s.bossRushBest, 10),
    laserHits: clampInt(s.laserHits, 99999),
    turboUses: clampInt(s.turboUses, 99999),
    raceGames: clampInt(s.raceGames, 99999),
    raceWins: clampInt(s.raceWins, 99999),
    partyGames: clampInt(s.partyGames, 99999),
  };
}

function countChristmasSkins(unlocked: BirdSkinId[]): number {
  return CHRISTMAS_SKIN_IDS.filter((id) => unlocked.includes(id)).length;
}

function getEffectiveBossesDefeated(c: AchievementEvalContext): number {
  const fromAdv = c.adventure ? getDefeatedBossCount(c.adventure) : 0;
  return Math.max(c.stats.bossesDefeated ?? 0, fromAdv);
}

function getEffectiveBossRushBest(c: AchievementEvalContext): number {
  const fromAdv = c.adventure?.bossRushBest ?? 0;
  return Math.max(c.stats.bossRushBest ?? 0, fromAdv);
}

const GENERAL_NON_MASTER_GOAL_IDS: AchievementId[] = [
  'first_flight',
  'airborne',
  'medal_bronze',
  'medal_silver',
  'medal_gold',
  'medal_platinum',
  'coin_run_10',
  'streak_5',
  'coins_100',
  'coins_300',
  'shields_broken_3',
  'magnets_5',
  'slowmos_5',
  'games_15',
  'skins_4',
  'record_breaker',
  'lan_steal_1',
  'lan_bandit',
  'boss_first',
  'bosses_5',
  'bosses_10',
  'boss_rush_run',
  'boss_rush_clear',
  'laser_hits_10',
  'turbo_uses_5',
  'race_played_3',
  'race_win_1',
  'party_games_3',
];

function countCompletedGeneralNonMaster(c: AchievementEvalContext): number {
  const unlockedSet = new Set<AchievementId>(c.unlockedAchievements ?? []);
  let count = 0;
  for (const id of GENERAL_NON_MASTER_GOAL_IDS) {
    if (unlockedSet.has(id)) {
      count += 1;
    } else {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def && def.getProgress(c) >= def.goal) count += 1;
    }
  }
  return count;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // Score & Medals (6 — kept intact)
  {
    id: 'first_flight',
    category: 'general',
    icon: 'star',
    goal: 5,
    getProgress: (c) => c.bestScore,
  },
  {
    id: 'airborne',
    category: 'general',
    icon: 'star',
    goal: 15,
    getProgress: (c) => c.bestScore,
  },
  {
    id: 'medal_bronze',
    category: 'general',
    icon: 'medal',
    goal: 10,
    getProgress: (c) => c.bestScore,
  },
  {
    id: 'medal_silver',
    category: 'general',
    icon: 'medal',
    goal: 25,
    getProgress: (c) => c.bestScore,
  },
  {
    id: 'medal_gold',
    category: 'general',
    icon: 'trophy',
    goal: 50,
    getProgress: (c) => c.bestScore,
  },
  {
    id: 'medal_platinum',
    category: 'general',
    icon: 'crown',
    goal: 85,
    getProgress: (c) => c.bestScore,
  },

  // Coins & Streaks (4 — kept intact)
  {
    id: 'coin_run_10',
    category: 'general',
    icon: 'coins',
    goal: 10,
    getProgress: (c) => c.stats.bestCoinsRun,
  },
  {
    id: 'streak_5',
    category: 'general',
    icon: 'flame',
    goal: 5,
    getProgress: (c) => c.stats.bestStreak,
  },
  {
    id: 'coins_100',
    category: 'general',
    icon: 'coins',
    goal: 100,
    getProgress: (c) => c.totalCoins,
  },
  {
    id: 'coins_300',
    category: 'general',
    icon: 'coins',
    goal: 300,
    getProgress: (c) => c.totalCoins,
  },

  // Survival & Power-ups (5 — kept intact)
  {
    id: 'shields_broken_3',
    category: 'general',
    icon: 'shield',
    goal: 3,
    getProgress: (c) => c.stats.shieldsBroken,
  },
  {
    id: 'magnets_5',
    category: 'general',
    icon: 'magnet',
    goal: 5,
    getProgress: (c) => c.stats.magnetsCollected,
  },
  {
    id: 'slowmos_5',
    category: 'general',
    icon: 'clock',
    goal: 5,
    getProgress: (c) => c.stats.slowmosCollected,
  },
  {
    id: 'games_15',
    category: 'general',
    icon: 'gamepad',
    goal: 15,
    getProgress: (c) => c.gamesPlayed,
  },
  {
    id: 'skins_4',
    category: 'general',
    icon: 'palette',
    goal: 4,
    getProgress: (c) => c.unlockedSkins.length,
  },

  // Competition & LAN (3 — kept intact)
  {
    id: 'record_breaker',
    category: 'general',
    icon: 'crown',
    goal: 1,
    getProgress: (c) => c.stats.recordsBroken,
  },
  {
    id: 'lan_steal_1',
    category: 'general',
    icon: 'zap',
    goal: 1,
    getProgress: (c) => c.stats.lanSteals,
  },
  {
    id: 'lan_bandit',
    category: 'general',
    icon: 'zap',
    goal: 5,
    getProgress: (c) => (c.stats.lanGames >= 3 ? 5 : c.stats.lanSteals),
  },

  // New Bosses, Boss Rush, Race, Party & Items (10)
  {
    id: 'boss_first',
    category: 'general',
    icon: 'swords',
    goal: 1,
    getProgress: getEffectiveBossesDefeated,
  },
  {
    id: 'bosses_5',
    category: 'general',
    icon: 'swords',
    goal: 5,
    getProgress: getEffectiveBossesDefeated,
  },
  {
    id: 'bosses_10',
    category: 'general',
    icon: 'crown',
    goal: 10,
    getProgress: getEffectiveBossesDefeated,
  },
  {
    id: 'boss_rush_run',
    category: 'general',
    icon: 'flame',
    goal: 3,
    getProgress: getEffectiveBossRushBest,
  },
  {
    id: 'boss_rush_clear',
    category: 'general',
    icon: 'trophy',
    goal: 10,
    getProgress: getEffectiveBossRushBest,
  },
  {
    id: 'laser_hits_10',
    category: 'general',
    icon: 'zap',
    goal: 10,
    getProgress: (c) => c.stats.laserHits ?? 0,
  },
  {
    id: 'turbo_uses_5',
    category: 'general',
    icon: 'flame',
    goal: 5,
    getProgress: (c) => c.stats.turboUses ?? 0,
  },
  {
    id: 'race_played_3',
    category: 'general',
    icon: 'flag',
    goal: 3,
    getProgress: (c) => c.stats.raceGames ?? 0,
  },
  {
    id: 'race_win_1',
    category: 'general',
    icon: 'trophy',
    goal: 1,
    getProgress: (c) => c.stats.raceWins ?? 0,
  },
  {
    id: 'party_games_3',
    category: 'general',
    icon: 'gamepad',
    goal: 3,
    getProgress: (c) => c.stats.partyGames ?? 0,
  },

  // Master Completionist Achievement (awarded once all general achievements are unlocked!)
  {
    id: 'all_achievements',
    category: 'general',
    isMaster: true,
    icon: 'crown',
    goal: GENERAL_NON_MASTER_GOAL_IDS.length,
    getProgress: countCompletedGeneralNonMaster,
  },

  // Christmas Seasonal (6 — permanently kept once unlocked)
  {
    id: 'xmas_first_snow',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'snowflake',
    goal: 1,
    getProgress: (c) => c.stats.xmasGames,
  },
  {
    id: 'xmas_snowball',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'snowflake',
    goal: 1,
    getProgress: (c) => c.stats.snowballsCollected,
  },
  {
    id: 'xmas_double_shield',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'shield',
    goal: 1,
    getProgress: (c) => c.stats.doubleSnowShields,
  },
  {
    id: 'xmas_skin_1',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'palette',
    goal: 1,
    getProgress: (c) => countChristmasSkins(c.unlockedSkins),
  },
  {
    id: 'xmas_skin_3',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'palette',
    goal: 3,
    getProgress: (c) => countChristmasSkins(c.unlockedSkins),
  },
  {
    id: 'xmas_score_25',
    category: 'christmas',
    seasonal: 'christmas',
    icon: 'trophy',
    goal: 26,
    getProgress: (c) => c.stats.xmasBestScore,
  },
];

export const VALID_ACHIEVEMENT_IDS: AchievementId[] = ACHIEVEMENTS.map((a) => a.id);

export function getUnlockedAchievementSkins(
  unlockedIds: AchievementId[],
  adventure?: AdventureSaveState,
): BirdSkinId[] {
  const set = new Set<AchievementId>(unlockedIds);
  const out: BirdSkinId[] = [];
  if (set.has('boss_rush_clear') || (adventure?.bossRushBest ?? 0) >= 10) {
    out.push('monarch');
  }
  if (set.has('bosses_5') || (adventure ? getDefeatedBossCount(adventure) >= 5 : false)) {
    out.push('stormer');
  }
  if (set.has('bosses_10') || (adventure ? getDefeatedBossCount(adventure) >= 10 : false)) {
    out.push('bones');
  }
  if (set.has('race_win_1')) {
    out.push('jester');
  }
  return out;
}

export function evaluateNewAchievements(
  currentlyUnlocked: AchievementId[],
  ctx: AchievementEvalContext,
): AchievementId[] {
  const unlockedSet = new Set<AchievementId>(currentlyUnlocked);
  const newlyUnlocked: AchievementId[] = [];

  // Pass 1: evaluate all non-master achievements first
  for (const def of ACHIEVEMENTS) {
    if (def.isMaster || unlockedSet.has(def.id)) continue;
    if (def.seasonal === 'christmas' && !ctx.christmasActive) continue;
    if (def.getProgress(ctx) >= def.goal) {
      newlyUnlocked.push(def.id);
      unlockedSet.add(def.id);
    }
  }

  // Pass 2: evaluate the master achievement with updated unlockedSet
  const master = ACHIEVEMENTS.find((a) => a.isMaster);
  if (master && !unlockedSet.has(master.id)) {
    const evalCtx: AchievementEvalContext = {
      ...ctx,
      unlockedAchievements: Array.from(unlockedSet),
    };
    if (master.getProgress(evalCtx) >= master.goal) {
      newlyUnlocked.push(master.id);
    }
  }

  return newlyUnlocked;
}

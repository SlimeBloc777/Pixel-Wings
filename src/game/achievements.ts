import type { AchievementId, AchievementStats, BirdSkinId } from './types';

export interface AchievementDef {
  id: AchievementId;
  category: 'general' | 'christmas';
  seasonal?: 'christmas';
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
    | 'snowflake';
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
  };
}

function countChristmasSkins(unlocked: BirdSkinId[]): number {
  return CHRISTMAS_SKIN_IDS.filter((id) => unlocked.includes(id)).length;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // Score & Medals (6)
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

  // Coins & Streaks (4)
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

  // Survival & Power-ups (5)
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

  // Competition & LAN (3)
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

  // Christmas Seasonal (6 — permanently kept once unlocked; locked until next Christmas otherwise)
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

export function evaluateNewAchievements(
  currentlyUnlocked: AchievementId[],
  ctx: AchievementEvalContext,
): AchievementId[] {
  const unlockedSet = new Set<AchievementId>(currentlyUnlocked);
  const newlyUnlocked: AchievementId[] = [];
  for (const def of ACHIEVEMENTS) {
    if (unlockedSet.has(def.id)) continue;
    if (def.seasonal === 'christmas' && !ctx.christmasActive) continue;
    if (def.getProgress(ctx) >= def.goal) {
      newlyUnlocked.push(def.id);
    }
  }
  return newlyUnlocked;
}

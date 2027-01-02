import {
  DEFAULT_ACHIEVEMENT_STATS,
  VALID_ACHIEVEMENT_IDS,
  sanitizeAchievementStats,
} from './achievements';
import { createDefaultAdventureState, sanitizeAdventureState } from './adventure';
import { STORAGE_KEY, VALID_MAP_IDS, VALID_SKIN_IDS } from './constants';
import { createDefaultDailyQuests, sanitizeDailyQuests } from './dailyQuests';
import { detectDeviceLanguage, isValidLanguage } from './i18n';
import type {
  AchievementId,
  BackdropMode,
  BirdSkinId,
  FpsCap,
  GraphicsSettings,
  LanguageId,
  LocalSaveData,
  MapId,
  ParticlesMode,
  PartyBoardRenderMode,
  ResolutionMode,
  ViewMode,
} from './types';

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  resolution: 'high',
  particles: 'full',
  backdrop: 'full',
  fpsCap: 'auto',
  screenShake: true,
  haptics: true,
  partyBoardRender: '3d',
};

const DEFAULT_SAVE: LocalSaveData = {
  bestScore: 0,
  totalCoins: 0,
  gamesPlayed: 0,
  selectedSkin: 'classic',
  unlockedSkins: ['classic'],
  selectedMap: 'default',
  unlockedMaps: ['default'],
  soundMuted: false,
  viewMode: 'wide',
  language: 'es',
  graphics: DEFAULT_GRAPHICS,
  unlockedAchievements: [],
  achievementStats: { ...DEFAULT_ACHIEVEMENT_STATS },
  lastKnownRank: null,
  lanAlias: '',
  dailyQuests: createDefaultDailyQuests(),
  adventure: createDefaultAdventureState(),
};

function sanitizeGraphics(raw: unknown): GraphicsSettings {
  const g = (raw && typeof raw === 'object' ? raw : {}) as Partial<GraphicsSettings>;
  const resolution: ResolutionMode =
    g.resolution === 'low' || g.resolution === 'medium' || g.resolution === 'high'
      ? g.resolution
      : 'high';
  const particles: ParticlesMode =
    g.particles === 'off' || g.particles === 'low' || g.particles === 'full'
      ? g.particles
      : 'full';
  const backdrop: BackdropMode = g.backdrop === 'low' || g.backdrop === 'full' ? g.backdrop : 'full';
  const fpsCap: FpsCap =
    g.fpsCap === 60 || g.fpsCap === 90 || g.fpsCap === 120 || g.fpsCap === 144 || g.fpsCap === 'auto'
      ? g.fpsCap
      : 'auto';
  return {
    resolution,
    particles,
    backdrop,
    fpsCap,
    screenShake: typeof g.screenShake === 'boolean' ? g.screenShake : true,
    haptics: typeof g.haptics === 'boolean' ? g.haptics : true,
    partyBoardRender: (g.partyBoardRender === '2d' ? '2d' : '3d') as PartyBoardRenderMode,
  };
}

const memoryStorageFallback = new Map<string, string>();

function safeReadStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStorageFallback.get(key) ?? null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
    memoryStorageFallback.delete(key);
  } catch {
    memoryStorageFallback.set(key, value);
  }
}

function safeNonNegativeInt(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
}

export function loadLocalSave(): LocalSaveData {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_SAVE,
      graphics: { ...DEFAULT_GRAPHICS },
      achievementStats: { ...DEFAULT_ACHIEVEMENT_STATS },
    };
  }
  try {
    const raw = safeReadStorage(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        language: detectDeviceLanguage(),
        graphics: { ...DEFAULT_GRAPHICS },
        achievementStats: { ...DEFAULT_ACHIEVEMENT_STATS },
        dailyQuests: createDefaultDailyQuests(),
        adventure: createDefaultAdventureState(),
      };
    }
    const parsedRaw: unknown = JSON.parse(raw);
    const parsed = (
      parsedRaw && typeof parsedRaw === 'object' && !Array.isArray(parsedRaw)
        ? parsedRaw
        : {}
    ) as Partial<LocalSaveData>;
    const unlockedRaw = Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : ['classic'];
    const unlocked = Array.from(
      new Set<BirdSkinId>([
        'classic',
        ...unlockedRaw.filter((id): id is BirdSkinId => VALID_SKIN_IDS.includes(id as BirdSkinId)),
      ]),
    );
    const selected: BirdSkinId =
      typeof parsed.selectedSkin === 'string' &&
      unlocked.includes(parsed.selectedSkin as BirdSkinId)
        ? (parsed.selectedSkin as BirdSkinId)
        : 'classic';
    const viewMode: ViewMode = parsed.viewMode === 'classic' ? 'classic' : 'wide';
    const language: LanguageId = isValidLanguage(parsed.language)
      ? parsed.language
      : detectDeviceLanguage();

    const achRaw = Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [];
    const unlockedAchievements = Array.from(
      new Set<AchievementId>(
        achRaw.filter((id): id is AchievementId => VALID_ACHIEVEMENT_IDS.includes(id as AchievementId)),
      ),
    );
    const lastKnownRank =
      typeof parsed.lastKnownRank === 'number' &&
      Number.isInteger(parsed.lastKnownRank) &&
      parsed.lastKnownRank >= 1 &&
      parsed.lastKnownRank <= 25
        ? parsed.lastKnownRank
        : null;
    const lanAlias =
      typeof parsed.lanAlias === 'string' ? parsed.lanAlias.trim().slice(0, 16) : '';

    const mapsRaw = Array.isArray(parsed.unlockedMaps) ? parsed.unlockedMaps : ['default'];
    const unlockedMaps = Array.from(
      new Set<MapId>([
        'default',
        ...mapsRaw.filter((id): id is MapId => VALID_MAP_IDS.includes(id as MapId)),
      ]),
    );
    const selectedMap: MapId =
      typeof parsed.selectedMap === 'string' &&
      unlockedMaps.includes(parsed.selectedMap as MapId)
        ? (parsed.selectedMap as MapId)
        : 'default';

    return {
      bestScore: safeNonNegativeInt(parsed.bestScore),
      totalCoins: safeNonNegativeInt(parsed.totalCoins),
      gamesPlayed: safeNonNegativeInt(parsed.gamesPlayed),
      selectedSkin: selected,
      unlockedSkins: unlocked,
      selectedMap,
      unlockedMaps,
      soundMuted: Boolean(parsed.soundMuted),
      viewMode,
      language,
      graphics: sanitizeGraphics(parsed.graphics),
      unlockedAchievements,
      achievementStats: sanitizeAchievementStats(parsed.achievementStats),
      lastKnownRank,
      lanAlias,
      dailyQuests: sanitizeDailyQuests(parsed.dailyQuests),
      adventure: sanitizeAdventureState(parsed.adventure),
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      language: detectDeviceLanguage(),
      graphics: { ...DEFAULT_GRAPHICS },
      achievementStats: { ...DEFAULT_ACHIEVEMENT_STATS },
      dailyQuests: createDefaultDailyQuests(),
      adventure: createDefaultAdventureState(),
    };
  }
}

export function saveLocalSave(data: LocalSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    safeWriteStorage(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore serialization errors gracefully
  }
}

export const PENDING_SYNC_KEY = 'pixel_wing_pending_cloud_sync_v1';
export const MAX_BACKUP_BYTES = 256 * 1024;

export function loadPendingCloudSync(): boolean {
  return safeReadStorage(PENDING_SYNC_KEY) === '1';
}

export function savePendingCloudSync(pending: boolean): void {
  safeWriteStorage(PENDING_SYNC_KEY, pending ? '1' : '0');
}

export interface PortableBackupEnvelope {
  app: 'pixel-wing';
  schemaVersion: 1;
  exportedAt: string;
  data: {
    bestScore: number;
    totalCoins: number;
    gamesPlayed: number;
    selectedSkin: BirdSkinId;
    unlockedSkins: BirdSkinId[];
    selectedMap: MapId;
    unlockedMaps: MapId[];
    soundMuted: boolean;
    unlockedAchievements: AchievementId[];
    achievementStats: LocalSaveData['achievementStats'];
    lanAlias: string;
    dailyQuests: LocalSaveData['dailyQuests'];
    adventure: LocalSaveData['adventure'];
  };
}

/**
 * Exports game progress only (no email, UID, tokens, or credentials).
 */
export function exportBackupJson(save: LocalSaveData): string {
  const envelope: PortableBackupEnvelope = {
    app: 'pixel-wing',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      bestScore: safeNonNegativeInt(save.bestScore),
      totalCoins: safeNonNegativeInt(save.totalCoins),
      gamesPlayed: safeNonNegativeInt(save.gamesPlayed),
      selectedSkin: save.selectedSkin,
      unlockedSkins: save.unlockedSkins,
      selectedMap: save.selectedMap,
      unlockedMaps: save.unlockedMaps,
      soundMuted: Boolean(save.soundMuted),
      unlockedAchievements: save.unlockedAchievements,
      achievementStats: save.achievementStats,
      lanAlias: (save.lanAlias || '').trim().slice(0, 16),
      dailyQuests: save.dailyQuests,
      adventure: save.adventure,
    },
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Validates and non-destructively merges a portable backup JSON into current LocalSaveData.
 */
export function parseAndMergeBackupJson(
  rawJson: string,
  current: LocalSaveData,
):
  | { ok: true; merged: LocalSaveData }
  | { ok: false; error: 'too_large' | 'invalid_json' | 'invalid_format' } {
  if (rawJson.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'too_large' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'invalid_format' };
  }
  const obj = parsed as Record<string, unknown>;
  const dataObj =
    obj.app === 'pixel-wing' && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : obj;

  const hasKnownField =
    'bestScore' in dataObj ||
    'totalCoins' in dataObj ||
    'gamesPlayed' in dataObj ||
    'unlockedSkins' in dataObj ||
    'adventure' in dataObj;
  if (!hasKnownField) {
    return { ok: false, error: 'invalid_format' };
  }

  const importedSkins = Array.isArray(dataObj.unlockedSkins)
    ? dataObj.unlockedSkins.filter((id): id is BirdSkinId =>
        VALID_SKIN_IDS.includes(id as BirdSkinId),
      )
    : [];
  const unlockedSkins = Array.from(
    new Set<BirdSkinId>(['classic', ...current.unlockedSkins, ...importedSkins]),
  );

  const importedMaps = Array.isArray(dataObj.unlockedMaps)
    ? dataObj.unlockedMaps.filter((id): id is MapId => VALID_MAP_IDS.includes(id as MapId))
    : [];
  const unlockedMaps = Array.from(
    new Set<MapId>(['default', ...current.unlockedMaps, ...importedMaps]),
  );

  const importedAch = Array.isArray(dataObj.unlockedAchievements)
    ? dataObj.unlockedAchievements.filter((id): id is AchievementId =>
        VALID_ACHIEVEMENT_IDS.includes(id as AchievementId),
      )
    : [];
  const unlockedAchievements = Array.from(
    new Set<AchievementId>([...current.unlockedAchievements, ...importedAch]),
  );

  const impStats = sanitizeAchievementStats(dataObj.achievementStats);
  const curStats = current.achievementStats;
  const mergedStats: LocalSaveData['achievementStats'] = {
    bestCoinsRun: Math.max(curStats.bestCoinsRun, impStats.bestCoinsRun),
    bestStreak: Math.max(curStats.bestStreak, impStats.bestStreak),
    shieldsBroken: Math.max(curStats.shieldsBroken, impStats.shieldsBroken),
    magnetsCollected: Math.max(curStats.magnetsCollected, impStats.magnetsCollected),
    slowmosCollected: Math.max(curStats.slowmosCollected, impStats.slowmosCollected),
    snowballsCollected: Math.max(curStats.snowballsCollected, impStats.snowballsCollected),
    doubleSnowShields: Math.max(curStats.doubleSnowShields, impStats.doubleSnowShields),
    recordsBroken: Math.max(curStats.recordsBroken, impStats.recordsBroken),
    lanGames: Math.max(curStats.lanGames, impStats.lanGames),
    lanSteals: Math.max(curStats.lanSteals, impStats.lanSteals),
    xmasGames: Math.max(curStats.xmasGames, impStats.xmasGames),
    xmasBestScore: Math.max(curStats.xmasBestScore, impStats.xmasBestScore),
    bossesDefeated: Math.max(curStats.bossesDefeated, impStats.bossesDefeated),
    bossRushBest: Math.max(curStats.bossRushBest, impStats.bossRushBest),
    laserHits: Math.max(curStats.laserHits, impStats.laserHits),
    turboUses: Math.max(curStats.turboUses, impStats.turboUses),
    raceGames: Math.max(curStats.raceGames, impStats.raceGames),
    raceWins: Math.max(curStats.raceWins, impStats.raceWins),
    partyGames: Math.max(curStats.partyGames, impStats.partyGames),
  };

  const impAdv = sanitizeAdventureState(dataObj.adventure);
  const curAdv = current.adventure;
  const mergedStars = Array.from({ length: 50 }, (_, i) =>
    String(Math.max(Number(curAdv.stars[i] || 0), Number(impAdv.stars[i] || 0))),
  ).join('');
  const curBossStars = (curAdv.bossStars ?? '0000000000').padEnd(10, '0');
  const impBossStars = (impAdv.bossStars ?? '0000000000').padEnd(10, '0');
  const mergedBossStars = Array.from({ length: 10 }, (_, i) =>
    String(Math.max(Number(curBossStars[i] || 0), Number(impBossStars[i] || 0))),
  ).join('');

  const impDq = sanitizeDailyQuests(dataObj.dailyQuests);
  const curDq = current.dailyQuests;
  const preferImpDq = impDq.dateKey > curDq.dateKey || impDq.totalCompleted > curDq.totalCompleted;

  const selectedSkin: BirdSkinId = unlockedSkins.includes(current.selectedSkin)
    ? current.selectedSkin
    : typeof dataObj.selectedSkin === 'string' &&
        unlockedSkins.includes(dataObj.selectedSkin as BirdSkinId)
      ? (dataObj.selectedSkin as BirdSkinId)
      : 'classic';

  const selectedMap: MapId = unlockedMaps.includes(current.selectedMap)
    ? current.selectedMap
    : typeof dataObj.selectedMap === 'string' &&
        unlockedMaps.includes(dataObj.selectedMap as MapId)
      ? (dataObj.selectedMap as MapId)
      : 'default';

  const merged: LocalSaveData = {
    ...current,
    bestScore: Math.max(current.bestScore, safeNonNegativeInt(dataObj.bestScore)),
    totalCoins: Math.max(current.totalCoins, safeNonNegativeInt(dataObj.totalCoins)),
    gamesPlayed: Math.max(current.gamesPlayed, safeNonNegativeInt(dataObj.gamesPlayed)),
    unlockedSkins,
    selectedSkin,
    unlockedMaps,
    selectedMap,
    unlockedAchievements,
    achievementStats: mergedStats,
    lanAlias:
      current.lanAlias ||
      (typeof dataObj.lanAlias === 'string' ? dataObj.lanAlias.trim().slice(0, 16) : ''),
    dailyQuests: {
      ...(preferImpDq ? impDq : curDq),
      bestStreak: Math.max(curDq.bestStreak, impDq.bestStreak),
      totalCompleted: Math.max(curDq.totalCompleted, impDq.totalCompleted),
    },
    adventure: {
      stars: mergedStars,
      highestWorld: Math.max(curAdv.highestWorld, impAdv.highestWorld),
      bossStars: mergedBossStars,
      bossRushBest: Math.max(curAdv.bossRushBest ?? 0, impAdv.bossRushBest ?? 0),
    },
  };
  return { ok: true, merged };
}

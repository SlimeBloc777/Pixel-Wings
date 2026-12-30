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

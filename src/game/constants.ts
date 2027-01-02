import type { BirdSkin, BirdSkinId, GameMapDef, MapId, MedalId, PowerUpType } from './types';

export const CLASSIC_WIDTH = 360;
export const WIDE_WIDTH = 960;
export const GAME_WIDTH = CLASSIC_WIDTH;
export const GAME_HEIGHT = 540;
export const GROUND_HEIGHT = 76;
export const PLAY_HEIGHT = GAME_HEIGHT - GROUND_HEIGHT;

// Physics tuned for crisp, forgiving arcade control
export const GRAVITY = 1040;
export const FLAP_VELOCITY = -325;
export const MAX_FALL_SPEED = 490;
export const BIRD_X_CLASSIC = 96;
export const BIRD_X_WIDE = 196;
export const BIRD_X = BIRD_X_CLASSIC;
export const BIRD_RADIUS_X = 11;
export const BIRD_RADIUS_Y = 9;

// Progressive difficulty bounds
export const BASE_SPEED = 118;
export const MAX_SPEED = 205;
export const SPEED_STEP_PER_LEVEL = 12;
export const LEVEL_SCORE_INTERVAL = 5;

export const BASE_GAP = 148;
export const MIN_GAP = 108;
export const GAP_REDUCTION_PER_LEVEL = 5;

export const PIPE_WIDTH = 52;
export const PIPE_CAP_OVERHANG = 4;
export const PIPE_CAP_HEIGHT = 20;
export const PIPE_SPACING = 212;
export const MOVING_PIPE_SCORE_THRESHOLD = 15;

// Collectibles & Power-ups
export const COIN_RADIUS = 10;
export const COIN_BASE_BONUS = 1;
export const COIN_STREAK_BONUS_THRESHOLD = 5;
export const POWERUP_RADIUS = 13;
export const MAGNET_DURATION = 6.5;
export const MAGNET_RANGE = 145;
export const SLOWMO_DURATION = 5.5;
export const SLOWMO_SPEED_FACTOR = 0.62;
export const SLOWMO_GRAVITY_FACTOR = 0.72;
export const INVULN_AFTER_SHIELD_BREAK = 1.15;
export const MAX_SHIELD_CHARGES = 2;
export const SNOWBALL_SPAWN_CHANCE = 0.24;
export const SNOWBALL_COOLDOWN_PIPES = 5;
export const TURBO_DURATION = 2.4;
export const TURBO_SPEED_FACTOR = 1.65;
export const LASER_SLOW_DURATION = 2.6;
export const LASER_SLOW_FACTOR = 0.52;
export const RACE_TOTAL_LAPS = 3;
export const RACE_TURN_DURATION = 1.15;
export const RACE_HIT_SLOW_DURATION = 1.4;
export const BOSS_PLAYER_MAX_HEARTS = 3;

/**
 * Control del evento temporal de Navidad (invisible en la interfaz del juego).
 * - null: automático según fecha (1 de diciembre al 15 de enero, inclusive).
 * - true: forzar evento activo en cualquier fecha.
 * - false: forzar evento desactivado.
 * También puedes probar añadiendo ?navidad=1 o ?navidad=0 a la URL.
 */
export const CHRISTMAS_EVENT_FORCE: boolean | null = null;

export function isChristmasEventActive(now: Date = new Date()): boolean {
  if (typeof window !== 'undefined') {
    try {
      const param = new URLSearchParams(window.location.search).get('navidad');
      if (param === '1' || param === 'true') return true;
      if (param === '0' || param === 'false') return false;
    } catch {
      // ignore URL parsing issues
    }
  }
  if (CHRISTMAS_EVENT_FORCE !== null) return CHRISTMAS_EVENT_FORCE;
  const month = now.getMonth(); // 0 = enero, 11 = diciembre
  const day = now.getDate();
  return month === 11 || (month === 0 && day <= 15);
}

export const POWERUP_META: Record<
  PowerUpType,
  { label: string; short: string; color: string; bg: string; border: string }
> = {
  shield: {
    label: 'Escudo',
    short: 'ESC',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.55)',
  },
  magnet: {
    label: 'Imán',
    short: 'IMN',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.16)',
    border: 'rgba(192, 132, 252, 0.55)',
  },
  slowmo: {
    label: 'Lento',
    short: 'LNT',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.16)',
    border: 'rgba(52, 211, 153, 0.55)',
  },
  snowball: {
    label: 'Nieve',
    short: 'NIE',
    color: '#e0f2fe',
    bg: 'rgba(224, 242, 254, 0.2)',
    border: 'rgba(186, 230, 253, 0.72)',
  },
  laser: {
    label: 'Rayo',
    short: 'RAY',
    color: '#facc15',
    bg: 'rgba(250, 204, 21, 0.18)',
    border: 'rgba(250, 204, 21, 0.65)',
  },
  turbo: {
    label: 'Turbo',
    short: 'TRB',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.18)',
    border: 'rgba(251, 146, 60, 0.65)',
  },
};

export const BIRD_SKINS: BirdSkin[] = [
  {
    id: 'classic',
    name: 'Clásico',
    cost: 0,
    body: '#f7d51d',
    bodyDark: '#d99b08',
    bodyLight: '#fff08a',
    belly: '#fef3c7',
    wing: '#ffffff',
    beak: '#f97316',
    beakDark: '#c2410c',
    outline: '#1e1b18',
  },
  {
    id: 'crimson',
    name: 'Carmesí',
    cost: 25,
    body: '#ef4444',
    bodyDark: '#b91c1c',
    bodyLight: '#fca5a5',
    belly: '#fee2e2',
    wing: '#fef3c7',
    beak: '#fbbf24',
    beakDark: '#b45309',
    outline: '#1e1b18',
  },
  {
    id: 'emerald',
    name: 'Esmeralda',
    cost: 60,
    body: '#10b981',
    bodyDark: '#047857',
    bodyLight: '#6ee7b7',
    belly: '#d1fae5',
    wing: '#ecfdf5',
    beak: '#fb923c',
    beakDark: '#c2410c',
    outline: '#122620',
  },
  {
    id: 'sapphire',
    name: 'Zafiro',
    cost: 120,
    body: '#3b82f6',
    bodyDark: '#1d4ed8',
    bodyLight: '#93c5fd',
    belly: '#dbeafe',
    wing: '#eff6ff',
    beak: '#facc15',
    beakDark: '#ca8a04',
    outline: '#131d33',
  },
  {
    id: 'gold',
    name: 'Dorado',
    cost: 250,
    body: '#fbbf24',
    bodyDark: '#b45309',
    bodyLight: '#fef08a',
    belly: '#ffffff',
    wing: '#fde68a',
    beak: '#f43f5e',
    beakDark: '#be123c',
    outline: '#271705',
  },
  // Aspectos temporales del evento de Navidad
  {
    id: 'santa',
    name: 'Papá Noel',
    cost: 40,
    seasonal: 'christmas',
    body: '#dc2626',
    bodyDark: '#991b1b',
    bodyLight: '#f87171',
    belly: '#ffffff',
    wing: '#f8fafc',
    beak: '#fbbf24',
    beakDark: '#b45309',
    outline: '#1e1b18',
  },
  {
    id: 'reindeer',
    name: 'Reno',
    cost: 80,
    seasonal: 'christmas',
    body: '#92400e',
    bodyDark: '#5c2407',
    bodyLight: '#c26b2a',
    belly: '#fde68a',
    wing: '#b45309',
    beak: '#ef4444',
    beakDark: '#991b1b',
    outline: '#1c1108',
  },
  {
    id: 'snowman',
    name: 'Muñeco',
    cost: 140,
    seasonal: 'christmas',
    body: '#f1f5f9',
    bodyDark: '#94a3b8',
    bodyLight: '#ffffff',
    belly: '#e0f2fe',
    wing: '#cbd5e1',
    beak: '#f97316',
    beakDark: '#c2410c',
    outline: '#0f172a',
  },
  // Aspectos exclusivos de misiones diarias (nunca se compran con monedas)
  {
    id: 'phoenix',
    name: 'Fénix',
    cost: 0,
    exclusiveSource: 'quests',
    body: '#f97316',
    bodyDark: '#be123c',
    bodyLight: '#fde047',
    belly: '#ffedd5',
    wing: '#fb7185',
    beak: '#facc15',
    beakDark: '#d97706',
    outline: '#2b0b12',
  },
  {
    id: 'celestial',
    name: 'Celestial',
    cost: 0,
    exclusiveSource: 'quests',
    body: '#6366f1',
    bodyDark: '#312e81',
    bodyLight: '#67e8f9',
    belly: '#e0e7ff',
    wing: '#a5f3fc',
    beak: '#fde047',
    beakDark: '#ca8a04',
    outline: '#0c1028',
  },
  // Aspectos exclusivos inspirados en Cuphead (1930s pixel art, solo Modo Aventura)
  {
    id: 'cup',
    name: 'Cup',
    cost: 0,
    exclusiveSource: 'adventure',
    unlockWorld: 2,
    body: '#fff7ed',
    bodyDark: '#fed7aa',
    bodyLight: '#ffffff',
    belly: '#dc2626',
    wing: '#ffffff',
    beak: '#dc2626',
    beakDark: '#991b1b',
    outline: '#18141c',
  },
  {
    id: 'mug',
    name: 'Mug',
    cost: 0,
    exclusiveSource: 'adventure',
    unlockWorld: 4,
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    bodyLight: '#ffffff',
    belly: '#2563eb',
    wing: '#ffffff',
    beak: '#2563eb',
    beakDark: '#1e3a8a',
    outline: '#141724',
  },
  {
    id: 'chalice',
    name: 'Chalice',
    cost: 0,
    exclusiveSource: 'adventure',
    unlockWorld: 7,
    body: '#fbbf24',
    bodyDark: '#b45309',
    bodyLight: '#fef08a',
    belly: '#fef9c3',
    wing: '#fffbeb',
    beak: '#14b8a6',
    beakDark: '#0f766e',
    outline: '#1e160d',
  },
  {
    id: 'dice',
    name: 'Dice',
    cost: 0,
    exclusiveSource: 'adventure',
    unlockWorld: 10,
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    bodyLight: '#ffffff',
    belly: '#7e22ce',
    wing: '#f1f5f9',
    beak: '#10b981',
    beakDark: '#047857',
    outline: '#140f1f',
  },
  // Homenajes estilo Marvel (nombres originales)
  {
    id: 'monarch',
    name: 'Monarca Verde',
    cost: 0,
    exclusiveSource: 'boss_rush',
    unlockAchievement: 'boss_rush_clear',
    body: '#15803d',
    bodyDark: '#052e16',
    bodyLight: '#4ade80',
    belly: '#64748b',
    wing: '#166534',
    beak: '#cbd5e1',
    beakDark: '#475569',
    outline: '#091410',
  },
  {
    id: 'reactor',
    name: 'Ala Reactor',
    cost: 220,
    body: '#dc2626',
    bodyDark: '#7f1d1d',
    bodyLight: '#f87171',
    belly: '#facc15',
    wing: '#fbbf24',
    beak: '#facc15',
    beakDark: '#b45309',
    outline: '#1f0b0b',
  },
  {
    id: 'arachnid',
    name: 'Tejedor Carmesí',
    cost: 180,
    body: '#e11d48',
    bodyDark: '#881337',
    bodyLight: '#fb7185',
    belly: '#2563eb',
    wing: '#1d4ed8',
    beak: '#ffffff',
    beakDark: '#94a3b8',
    outline: '#0f172a',
  },
  {
    id: 'stormer',
    name: 'Heraldo del Trueno',
    cost: 0,
    exclusiveSource: 'achievement',
    unlockAchievement: 'bosses_5',
    body: '#334155',
    bodyDark: '#0f172a',
    bodyLight: '#94a3b8',
    belly: '#cbd5e1',
    wing: '#dc2626',
    beak: '#38bdf8',
    beakDark: '#0284c7',
    outline: '#0b1220',
  },
  // Homenajes estilo Undertale / Deltarune (nombres originales)
  {
    id: 'bones',
    name: 'Juez Azul',
    cost: 0,
    exclusiveSource: 'achievement',
    unlockAchievement: 'bosses_10',
    body: '#2563eb',
    bodyDark: '#1e3a8a',
    bodyLight: '#60a5fa',
    belly: '#f8fafc',
    wing: '#3b82f6',
    beak: '#f1f5f9',
    beakDark: '#94a3b8',
    outline: '#0f172a',
  },
  {
    id: 'dealer',
    name: 'Vendedor Neón',
    cost: 200,
    body: '#f8fafc',
    bodyDark: '#94a3b8',
    bodyLight: '#ffffff',
    belly: '#0f172a',
    wing: '#1e293b',
    beak: '#f472b6',
    beakDark: '#db2777',
    outline: '#090d16',
  },
  {
    id: 'jester',
    name: 'Bufón del Caos',
    cost: 0,
    exclusiveSource: 'achievement',
    unlockAchievement: 'race_win_1',
    body: '#7c3aed',
    bodyDark: '#3b0764',
    bodyLight: '#c084fc',
    belly: '#0f172a',
    wing: '#facc15',
    beak: '#facc15',
    beakDark: '#ca8a04',
    outline: '#140924',
  },
  // Homenajes estilo aves furiosas (tienda con monedas, nombres originales)
  {
    id: 'angry_red',
    name: 'Cardenal Furioso',
    cost: 180,
    body: '#dc2626',
    bodyDark: '#991b1b',
    bodyLight: '#f87171',
    belly: '#fef3c7',
    wing: '#b91c1c',
    beak: '#f59e0b',
    beakDark: '#b45309',
    outline: '#1f0b0b',
  },
  {
    id: 'angry_yellow',
    name: 'Rayo Amarillo',
    cost: 220,
    body: '#facc15',
    bodyDark: '#ca8a04',
    bodyLight: '#fef08a',
    belly: '#fefce8',
    wing: '#eab308',
    beak: '#f97316',
    beakDark: '#c2410c',
    outline: '#1c1917',
  },
  {
    id: 'angry_black',
    name: 'Bomba Negra',
    cost: 260,
    body: '#334155',
    bodyDark: '#0f172a',
    bodyLight: '#64748b',
    belly: '#475569',
    wing: '#1e293b',
    beak: '#f59e0b',
    beakDark: '#b45309',
    outline: '#090d16',
  },
  {
    id: 'angry_blue',
    name: 'Azulejo Trío',
    cost: 200,
    body: '#0ea5e9',
    bodyDark: '#0369a1',
    bodyLight: '#7dd3fc',
    belly: '#e0f2fe',
    wing: '#0284c7',
    beak: '#fb923c',
    beakDark: '#c2410c',
    outline: '#082f49',
  },
];

export const QUEST_BONUS_COINS = 50;
export const QUEST_PHOENIX_GOAL = 12;
export const QUEST_CELESTIAL_STREAK_GOAL = 7;

export const BIRD_SKIN_MAP: Record<BirdSkinId, BirdSkin> = BIRD_SKINS.reduce(
  (acc, skin) => {
    acc[skin.id] = skin;
    return acc;
  },
  {} as Record<BirdSkinId, BirdSkin>,
);

export const VALID_SKIN_IDS: BirdSkinId[] = BIRD_SKINS.map((s) => s.id);

export const GAME_MAPS: GameMapDef[] = [
  {
    id: 'default',
    name: 'Clásico',
    cost: 0,
    skyPreviewTop: '#4dc1cb',
    skyPreviewBottom: '#a7ebf0',
    horizonColor: '#76b69d',
    accentColor: '#56c25b',
    groundTop: '#73bf2e',
    groundBody: '#ded895',
    pipeBase: '#5bb333',
    pipeLight: '#9ee558',
  },
  {
    id: 'city',
    name: 'Ciudad',
    cost: 150,
    skyPreviewTop: '#1e3a5f',
    skyPreviewBottom: '#64748b',
    horizonColor: '#334155',
    accentColor: '#fde047',
    groundTop: '#64748b',
    groundBody: '#334155',
    pipeBase: '#64748b',
    pipeLight: '#94a3b8',
  },
  {
    id: 'forest',
    name: 'Bosque',
    cost: 250,
    skyPreviewTop: '#38bdf8',
    skyPreviewBottom: '#bae6fd',
    horizonColor: '#166534',
    accentColor: '#4ade80',
    groundTop: '#22c55e',
    groundBody: '#78350f',
    pipeBase: '#713f12',
    pipeLight: '#a16207',
  },
  {
    id: 'desert',
    name: 'Desierto',
    cost: 350,
    skyPreviewTop: '#ea580c',
    skyPreviewBottom: '#fde68a',
    horizonColor: '#d97706',
    accentColor: '#15803d',
    groundTop: '#f59e0b',
    groundBody: '#b45309',
    pipeBase: '#c2410c',
    pipeLight: '#fb923c',
  },
  {
    id: 'snow',
    name: 'Nieve',
    cost: 450,
    skyPreviewTop: '#3b82f6',
    skyPreviewBottom: '#e0f2fe',
    horizonColor: '#94a3b8',
    accentColor: '#ffffff',
    groundTop: '#f8fafc',
    groundBody: '#cbd5e1',
    pipeBase: '#38bdf8',
    pipeLight: '#bae6fd',
  },
  {
    id: 'volcano',
    name: 'Volcán',
    cost: 0,
    unlockWorld: 6,
    skyPreviewTop: '#2a0f12',
    skyPreviewBottom: '#b45309',
    horizonColor: '#7c2d12',
    accentColor: '#fb923c',
    groundTop: '#44403c',
    groundBody: '#1c1917',
    pipeBase: '#57534e',
    pipeLight: '#a8a29e',
  },
  {
    id: 'ocean',
    name: 'Océano',
    cost: 0,
    unlockWorld: 7,
    skyPreviewTop: '#0369a1',
    skyPreviewBottom: '#2dd4bf',
    horizonColor: '#0f766e',
    accentColor: '#99f6e4',
    groundTop: '#f5d08a',
    groundBody: '#b48a4e',
    pipeBase: '#0d9488',
    pipeLight: '#5eead4',
  },
  {
    id: 'factory',
    name: 'Fábrica',
    cost: 0,
    unlockWorld: 8,
    skyPreviewTop: '#3f3f46',
    skyPreviewBottom: '#a16207',
    horizonColor: '#52525b',
    accentColor: '#f59e0b',
    groundTop: '#71717a',
    groundBody: '#27272a',
    pipeBase: '#b45309',
    pipeLight: '#f59e0b',
  },
  {
    id: 'sky',
    name: 'Cielo',
    cost: 0,
    unlockWorld: 9,
    skyPreviewTop: '#2563eb',
    skyPreviewBottom: '#fef3c7',
    horizonColor: '#f8fafc',
    accentColor: '#fde047',
    groundTop: '#ffffff',
    groundBody: '#dbeafe',
    pipeBase: '#e2e8f0',
    pipeLight: '#ffffff',
  },
  {
    id: 'castle',
    name: 'Castillo Retro',
    cost: 0,
    unlockWorld: 10,
    skyPreviewTop: '#1e1033',
    skyPreviewBottom: '#7e22ce',
    horizonColor: '#4c1d95',
    accentColor: '#facc15',
    groundTop: '#94a3b8',
    groundBody: '#312e81',
    pipeBase: '#475569',
    pipeLight: '#94a3b8',
  },
];

export const GAME_MAP_BY_ID: Record<MapId, GameMapDef> = GAME_MAPS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MapId, GameMapDef>,
);

export const VALID_MAP_IDS: MapId[] = GAME_MAPS.map((m) => m.id);

export const MEDAL_META: Record<
  MedalId,
  { label: string; minScore: number; primary: string; secondary: string; border: string }
> = {
  none: {
    label: 'Sin medalla',
    minScore: 0,
    primary: '#475569',
    secondary: '#334155',
    border: '#1e293b',
  },
  bronze: {
    label: 'Bronce',
    minScore: 10,
    primary: '#d97706',
    secondary: '#92400e',
    border: '#fde68a',
  },
  silver: {
    label: 'Plata',
    minScore: 25,
    primary: '#cbd5e1',
    secondary: '#64748b',
    border: '#f8fafc',
  },
  gold: {
    label: 'Oro',
    minScore: 50,
    primary: '#facc15',
    secondary: '#ca8a04',
    border: '#fef9c3',
  },
  platinum: {
    label: 'Platino',
    minScore: 85,
    primary: '#67e8f9',
    secondary: '#0891b2',
    border: '#ecfeff',
  },
};

export function calculateMedal(score: number): MedalId {
  if (score >= MEDAL_META.platinum.minScore) return 'platinum';
  if (score >= MEDAL_META.gold.minScore) return 'gold';
  if (score >= MEDAL_META.silver.minScore) return 'silver';
  if (score >= MEDAL_META.bronze.minScore) return 'bronze';
  return 'none';
}

export const LEADERBOARD_LIMIT = 25;
export const DISPLAY_NAME_MAX_LENGTH = 24;
export const DISPLAY_NAME_MIN_LENGTH = 1;
export const MAX_PLAUSIBLE_SCORE = 99999;
export const MAX_PLAUSIBLE_COINS = 999999;
export const STORAGE_KEY = 'pixel_wing_save_v1';
export const APP_VERSION = '4.0.0';
export const UPDATE_SPLASH_TEXT = 'Party 3D Voxel!';
export const BUG_REPORT_URL = 'https://github.com/SlimeBloc777/pixel-wing-game/issues/new';

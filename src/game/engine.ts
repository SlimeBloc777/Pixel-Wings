import { arcadeAudio } from './audio';
import {
  BASE_GAP,
  BASE_SPEED,
  BIRD_RADIUS_X,
  BIRD_RADIUS_Y,
  BIRD_SKIN_MAP,
  BIRD_X_CLASSIC,
  BIRD_X_WIDE,
  BOSS_PLAYER_MAX_HEARTS,
  CLASSIC_WIDTH,
  COIN_BASE_BONUS,
  COIN_RADIUS,
  COIN_STREAK_BONUS_THRESHOLD,
  FLAP_VELOCITY,
  GAME_HEIGHT,
  GAP_REDUCTION_PER_LEVEL,
  GRAVITY,
  GROUND_HEIGHT,
  INVULN_AFTER_SHIELD_BREAK,
  LASER_SLOW_DURATION,
  LASER_SLOW_FACTOR,
  LEVEL_SCORE_INTERVAL,
  MAGNET_DURATION,
  MAGNET_RANGE,
  MAX_FALL_SPEED,
  MAX_SHIELD_CHARGES,
  MAX_SPEED,
  MIN_GAP,
  MOVING_PIPE_SCORE_THRESHOLD,
  PIPE_CAP_HEIGHT,
  PIPE_CAP_OVERHANG,
  PIPE_SPACING,
  PIPE_WIDTH,
  PLAY_HEIGHT,
  POWERUP_RADIUS,
  RACE_HIT_SLOW_DURATION,
  RACE_TOTAL_LAPS,
  RACE_TURN_DURATION,
  SLOWMO_DURATION,
  SLOWMO_GRAVITY_FACTOR,
  SLOWMO_SPEED_FACTOR,
  SNOWBALL_COOLDOWN_PIPES,
  SNOWBALL_SPAWN_CHANCE,
  SPEED_STEP_PER_LEVEL,
  TURBO_DURATION,
  TURBO_SPEED_FACTOR,
  WIDE_WIDTH,
  calculateMedal,
  isChristmasEventActive,
} from './constants';
import {
  BOSS_POST_ATTACK_COOLDOWN,
  getBossDef,
  type BossAttackKind,
  type BossDef,
} from './bosses';
import { TRANSLATIONS } from './i18n';
import { drawBirdSprite, drawBossSprite, drawCoinSprite, drawPowerUpSprite } from './sprites';
import { DEFAULT_GRAPHICS } from './storage';
import {
  ARENA_AUTO_FIRE_INTERVAL,
  ARENA_MAX_LIVES,
  BATTLE_MAX_LIVES,
  type PartyMinigameId,
} from './multiplayer';
import { DEFAULT_PHYSICS_MULTIPLIERS, type ModPhysicsTweaks } from './mods';
import type {
  AdventureLevelDef,
  ArenaTeam,
  BirdSkin,
  BirdSkinId,
  GameMapDef,
  GameResult,
  GameState,
  GraphicsSettings,
  HudSnapshot,
  LanPlayerState,
  LanguageId,
  MapId,
  MultiplayerMode,
  PowerUpType,
  ShieldKind,
  TimePhaseId,
  ViewMode,
} from './types';

interface PipeGap {
  gapY: number;
  gapHeight: number;
}

interface Pipe {
  x: number;
  baseGapY: number;
  gapY: number;
  gapHeight: number;
  extraGaps?: PipeGap[];
  passed: boolean;
  moving: boolean;
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
  perfectFlashTimer?: number;
}

interface BossProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  core: string;
  waveAmp?: number;
  waveFreq?: number;
  baseY: number;
  age: number;
}

interface BossPillar {
  x: number;
  width: number;
  baseGapY: number;
  gapY: number;
  gapHeight: number;
  moveAmp: number;
  moveSpeed: number;
  phase: number;
  passed: boolean;
}

interface BossEscort {
  id: number;
  orbitAngle: number;
  orbitRx: number;
  orbitRy: number;
  x: number;
  y: number;
  fireCooldown: number;
  stunTimer: number;
}

interface ActiveBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  coreColor: string;
  width: number;
  life: number;
  maxLife: number;
}

interface ArenaProjectile {
  x: number;
  y: number;
  vx: number;
  team: ArenaTeam;
  ownerId: string;
  fromLocal: boolean;
}

interface Coin {
  x: number;
  y: number;
  baseY: number;
  collected: boolean;
  phase: number;
  magnetized: boolean;
}

interface PowerUpItem {
  x: number;
  y: number;
  baseY: number;
  type: PowerUpType;
  collected: boolean;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  twinkleOffset: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  speed: number;
}

interface Snowflake {
  x: number;
  y: number;
  vy: number;
  driftAmp: number;
  driftSpeed: number;
  phase: number;
  size: number;
  alpha: number;
}

interface RivalRender extends LanPlayerState {
  targetY: number;
  targetAngle: number;
  xOffset: number;
}

interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onGameOver: (result: GameResult) => void;
  onNewBest?: (score: number) => void;
  onShieldBreak?: () => void;
  onPowerUpCollect?: (type: PowerUpType, shieldCharges: number) => void;
  onLocalStateTick?: (snapshot: {
    y: number;
    vy: number;
    angle: number;
    score: number;
    alive: boolean;
    activePowerUp: PowerUpType | null;
    lives?: number;
    team?: ArenaTeam;
    raceProgress?: number;
    raceLap?: number;
    raceFinished?: boolean;
    raceFinishMs?: number;
  }) => void;
  onStealRequest?: (targetId: string, powerType: PowerUpType) => void;
  onLaserFire?: (targetId: string) => void;
  onArenaBotHit?: (botId: string) => void;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRGB(c1: RGB, c2: RGB, t: number): string {
  const r = Math.round(lerp(c1.r, c2.r, t));
  const g = Math.round(lerp(c1.g, c2.g, t));
  const b = Math.round(lerp(c1.b, c2.b, t));
  return `rgb(${r}, ${g}, ${b})`;
}

function hexToRgbTuple(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (!Number.isFinite(n)) return { r: 78, g: 192, b: 202 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const SKY_PALETTES = {
  day: {
    top: { r: 78, g: 192, b: 202 },
    mid: { r: 112, g: 214, b: 222 },
    horizon: { r: 185, g: 238, b: 242 },
    city: { r: 94, g: 173, b: 178 },
    hill: { r: 114, g: 194, b: 120 },
  },
  sunset: {
    top: { r: 88, g: 68, b: 138 },
    mid: { r: 214, g: 118, b: 92 },
    horizon: { r: 248, g: 196, b: 113 },
    city: { r: 76, g: 52, b: 98 },
    hill: { r: 72, g: 114, b: 78 },
  },
  night: {
    top: { r: 15, g: 25, b: 52 },
    mid: { r: 24, g: 40, b: 78 },
    horizon: { r: 44, g: 68, b: 112 },
    city: { r: 18, g: 28, b: 52 },
    hill: { r: 30, g: 58, b: 52 },
  },
};

const MAP_SKY_PALETTES: Record<MapId, typeof SKY_PALETTES> = {
  default: SKY_PALETTES,
  city: {
    day: {
      top: { r: 38, g: 64, b: 102 },
      mid: { r: 70, g: 102, b: 142 },
      horizon: { r: 134, g: 162, b: 192 },
      city: { r: 30, g: 46, b: 72 },
      hill: { r: 46, g: 60, b: 84 },
    },
    sunset: {
      top: { r: 46, g: 38, b: 84 },
      mid: { r: 148, g: 76, b: 96 },
      horizon: { r: 234, g: 148, b: 92 },
      city: { r: 32, g: 26, b: 52 },
      hill: { r: 52, g: 40, b: 68 },
    },
    night: {
      top: { r: 10, g: 16, b: 36 },
      mid: { r: 18, g: 28, b: 58 },
      horizon: { r: 38, g: 52, b: 88 },
      city: { r: 12, g: 18, b: 38 },
      hill: { r: 22, g: 30, b: 48 },
    },
  },
  forest: {
    day: {
      top: { r: 58, g: 158, b: 196 },
      mid: { r: 112, g: 204, b: 210 },
      horizon: { r: 192, g: 238, b: 198 },
      city: { r: 32, g: 104, b: 72 },
      hill: { r: 46, g: 138, b: 76 },
    },
    sunset: {
      top: { r: 62, g: 66, b: 108 },
      mid: { r: 178, g: 112, b: 84 },
      horizon: { r: 238, g: 198, b: 128 },
      city: { r: 36, g: 66, b: 52 },
      hill: { r: 44, g: 92, b: 56 },
    },
    night: {
      top: { r: 12, g: 26, b: 38 },
      mid: { r: 20, g: 46, b: 58 },
      horizon: { r: 34, g: 76, b: 74 },
      city: { r: 14, g: 36, b: 32 },
      hill: { r: 22, g: 54, b: 42 },
    },
  },
  desert: {
    day: {
      top: { r: 224, g: 134, b: 64 },
      mid: { r: 244, g: 182, b: 104 },
      horizon: { r: 254, g: 228, b: 162 },
      city: { r: 198, g: 122, b: 54 },
      hill: { r: 214, g: 146, b: 68 },
    },
    sunset: {
      top: { r: 142, g: 58, b: 74 },
      mid: { r: 224, g: 104, b: 62 },
      horizon: { r: 252, g: 188, b: 96 },
      city: { r: 126, g: 56, b: 48 },
      hill: { r: 168, g: 88, b: 50 },
    },
    night: {
      top: { r: 24, g: 18, b: 48 },
      mid: { r: 48, g: 32, b: 68 },
      horizon: { r: 92, g: 62, b: 78 },
      city: { r: 42, g: 26, b: 44 },
      hill: { r: 66, g: 42, b: 48 },
    },
  },
  snow: {
    day: {
      top: { r: 88, g: 152, b: 224 },
      mid: { r: 156, g: 204, b: 246 },
      horizon: { r: 224, g: 242, b: 254 },
      city: { r: 128, g: 166, b: 204 },
      hill: { r: 196, g: 220, b: 240 },
    },
    sunset: {
      top: { r: 78, g: 88, b: 148 },
      mid: { r: 174, g: 142, b: 196 },
      horizon: { r: 246, g: 212, b: 226 },
      city: { r: 102, g: 112, b: 156 },
      hill: { r: 178, g: 182, b: 216 },
    },
    night: {
      top: { r: 12, g: 22, b: 48 },
      mid: { r: 26, g: 48, b: 86 },
      horizon: { r: 62, g: 98, b: 138 },
      city: { r: 32, g: 52, b: 86 },
      hill: { r: 78, g: 108, b: 142 },
    },
  },
  volcano: {
    day: {
      top: { r: 58, g: 18, b: 22 },
      mid: { r: 122, g: 38, b: 24 },
      horizon: { r: 214, g: 96, b: 36 },
      city: { r: 66, g: 24, b: 20 },
      hill: { r: 92, g: 34, b: 22 },
    },
    sunset: {
      top: { r: 44, g: 14, b: 18 },
      mid: { r: 108, g: 30, b: 20 },
      horizon: { r: 196, g: 76, b: 28 },
      city: { r: 54, g: 18, b: 16 },
      hill: { r: 78, g: 26, b: 20 },
    },
    night: {
      top: { r: 28, g: 10, b: 14 },
      mid: { r: 76, g: 20, b: 18 },
      horizon: { r: 152, g: 48, b: 22 },
      city: { r: 40, g: 14, b: 14 },
      hill: { r: 62, g: 20, b: 16 },
    },
  },
  ocean: {
    day: {
      top: { r: 14, g: 78, b: 138 },
      mid: { r: 24, g: 126, b: 178 },
      horizon: { r: 96, g: 204, b: 228 },
      city: { r: 16, g: 82, b: 122 },
      hill: { r: 26, g: 112, b: 146 },
    },
    sunset: {
      top: { r: 18, g: 52, b: 108 },
      mid: { r: 34, g: 96, b: 148 },
      horizon: { r: 128, g: 162, b: 198 },
      city: { r: 18, g: 58, b: 96 },
      hill: { r: 28, g: 86, b: 124 },
    },
    night: {
      top: { r: 8, g: 28, b: 64 },
      mid: { r: 14, g: 54, b: 98 },
      horizon: { r: 38, g: 104, b: 142 },
      city: { r: 10, g: 38, b: 68 },
      hill: { r: 18, g: 56, b: 88 },
    },
  },
  factory: {
    day: {
      top: { r: 62, g: 58, b: 64 },
      mid: { r: 108, g: 86, b: 68 },
      horizon: { r: 178, g: 134, b: 82 },
      city: { r: 58, g: 48, b: 44 },
      hill: { r: 84, g: 68, b: 56 },
    },
    sunset: {
      top: { r: 48, g: 42, b: 50 },
      mid: { r: 96, g: 68, b: 52 },
      horizon: { r: 162, g: 108, b: 62 },
      city: { r: 46, g: 38, b: 36 },
      hill: { r: 68, g: 52, b: 44 },
    },
    night: {
      top: { r: 28, g: 26, b: 36 },
      mid: { r: 54, g: 44, b: 48 },
      horizon: { r: 108, g: 76, b: 52 },
      city: { r: 32, g: 28, b: 32 },
      hill: { r: 48, g: 38, b: 38 },
    },
  },
  sky: {
    day: {
      top: { r: 46, g: 128, b: 224 },
      mid: { r: 112, g: 186, b: 250 },
      horizon: { r: 222, g: 242, b: 255 },
      city: { r: 176, g: 214, b: 248 },
      hill: { r: 236, g: 246, b: 255 },
    },
    sunset: {
      top: { r: 92, g: 72, b: 168 },
      mid: { r: 204, g: 128, b: 176 },
      horizon: { r: 255, g: 218, b: 188 },
      city: { r: 212, g: 166, b: 196 },
      hill: { r: 252, g: 224, b: 216 },
    },
    night: {
      top: { r: 18, g: 28, b: 78 },
      mid: { r: 42, g: 64, b: 132 },
      horizon: { r: 104, g: 132, b: 188 },
      city: { r: 74, g: 98, b: 152 },
      hill: { r: 126, g: 148, b: 196 },
    },
  },
  castle: {
    day: {
      top: { r: 38, g: 30, b: 56 },
      mid: { r: 74, g: 52, b: 96 },
      horizon: { r: 134, g: 88, b: 128 },
      city: { r: 42, g: 32, b: 56 },
      hill: { r: 62, g: 46, b: 78 },
    },
    sunset: {
      top: { r: 32, g: 22, b: 48 },
      mid: { r: 66, g: 42, b: 82 },
      horizon: { r: 126, g: 72, b: 102 },
      city: { r: 36, g: 26, b: 48 },
      hill: { r: 54, g: 38, b: 66 },
    },
    night: {
      top: { r: 18, g: 14, b: 32 },
      mid: { r: 38, g: 26, b: 56 },
      horizon: { r: 82, g: 52, b: 88 },
      city: { r: 26, g: 18, b: 38 },
      hill: { r: 40, g: 28, b: 54 },
    },
  },
};

const CITY_BUILDINGS = [
  { w: 24, h: 66 },
  { w: 18, h: 48 },
  { w: 30, h: 82 },
  { w: 22, h: 54 },
  { w: 26, h: 94 },
  { w: 20, h: 44 },
  { w: 28, h: 72 },
  { w: 18, h: 58 },
  { w: 34, h: 88 },
  { w: 22, h: 50 },
  { w: 24, h: 68 },
  { w: 20, h: 76 },
  { w: 28, h: 46 },
  { w: 26, h: 64 },
  { w: 20, h: 56 },
];

export class PixelWingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;
  private lastFrameTime = 0;
  private elapsed = 0;

  private viewMode: ViewMode = 'wide';
  private width = WIDE_WIDTH;
  private viewHeight = GAME_HEIGHT;
  private viewOffsetY = 0;
  private viewBottomPad = 0;
  private birdX = BIRD_X_WIDE;
  private renderScale = 1;
  private viewportAspect = 16 / 9;
  private graphics: GraphicsSettings = { ...DEFAULT_GRAPHICS };
  private language: LanguageId = 'es';
  private readonly christmasActive: boolean;

  private gameState: GameState = 'TITLE_MENU';
  private skinId: BirdSkinId = 'classic';
  private mapId: MapId = 'default';
  private modSkinOverride: BirdSkin | null = null;
  private modMapOverride: GameMapDef | null = null;
  private modPhysics: Required<ModPhysicsTweaks> = { ...DEFAULT_PHYSICS_MULTIPLIERS };
  private bestScore = 0;

  // Bird state
  private birdY = PLAY_HEIGHT * 0.44;
  private birdVy = 0;
  private birdAngle = 0;
  private wingTimer = 0;
  private invulnTimer = 0;

  // Score & stats
  private score = 0;
  private pipesCleared = 0;
  private coins = 0;
  private coinStreak = 0;
  private maxStreak = 0;
  private coinCooldown = 0;
  private pipeCountSpawned = 0;
  private nextPowerUpPipe = 6;
  private snowballCooldownPipes = 0;
  private adventureLevel: AdventureLevelDef | null = null;
  private adventureDistance = 0;
  private adventurePowerups = 0;
  private adventureShieldBreaks = 0;
  private adventureCleared = false;
  private lastPowerUpType: PowerUpType | null = null;

  // Active power-ups (stackable shield stack up to MAX_SHIELD_CHARGES = 2)
  private shieldStack: ('normal' | 'snow')[] = [];
  private magnetTime = 0;
  private slowmoTime = 0;
  private turboTime = 0;
  private laserSlowTime = 0;
  private raceHitSlowTime = 0;

  // World scroll & FX
  private scrollX = 0;
  private groundOffset = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = '#ffffff';
  private hitPauseTimer = 0;
  private gameOverEmitted = false;
  private deathFallDone = false;
  private newBestTriggered = false;

  // LAN / Multiplayer state
  private matchSeed: number | null = null;
  private rngState = 123456789;
  private rivals = new Map<string, RivalRender>();
  private lanSyncTimer = 0;
  private stealReqCooldowns = new Map<string, number>();
  private mpMode: MultiplayerMode = 'classic';
  private battleLives = BATTLE_MAX_LIVES;
  private battleRespawnTimer = 0;
  private battleRespawnTargetY = PLAY_HEIGHT * 0.44;

  // Race mode state (3 laps A -> B -> A -> B)
  private raceLevel: AdventureLevelDef | null = null;
  private raceSpawnIndex = 0;
  private raceTotalPlayers = 1;
  private raceLap = 1;
  private raceDirection: 'AtoB' | 'BtoA' = 'AtoB';
  private raceLapDist = 0;
  private raceTargetDist = 1650;
  private raceTurnTimer = 0;
  private raceElapsed = 0;
  private raceFinished = false;
  private raceFinishMs = 0;

  // Arena 2v2 state
  private arenaTeam: ArenaTeam = 'blue';
  private arenaLives = ARENA_MAX_LIVES;
  private arenaHitsLanded = 0;
  private arenaFireTimer = 0.65;
  private arenaProjectiles: ArenaProjectile[] = [];
  private arenaRivalFireTimers = new Map<string, number>();
  private arenaWinnerTeam: ArenaTeam | null = null;
  private arenaSavedBirdX: number | null = null;

  // Embedded Party Mode minigame state
  private partyVariant: PartyMinigameId | null = null;
  private partyTimeLeft = 0;
  private partyScore = 0;
  private partyCoinSpawnTimer = 0;
  private partyWinnerFlag = false;
  private partyPrevCoinGapY = PLAY_HEIGHT * 0.48;
  private partyLastSpeedTier = 0;

  // Boss & Boss Rush state
  private bossActive = false;
  private bossRush = false;
  private bossWorld = 1;
  private bossDef: BossDef | null = null;
  private bossHp = 3;
  private bossMaxHp = 3;
  private bossX = 0;
  private bossY = PLAY_HEIGHT * 0.42;
  private bossTargetY = PLAY_HEIGHT * 0.42;
  private bossHurtFlash = 0;
  private bossAttackPhase: 'cooldown' | 'telegraph' | 'attacking' = 'cooldown';
  private bossCooldownTimer = BOSS_POST_ATTACK_COOLDOWN;
  private bossTelegraphTimer = 0;
  private bossTelegraphTotal = 1.1;
  private bossAttackBeamTimer = 0;
  private bossVolleySafeSlot = 0;
  private bossActivePattern: BossAttackKind = 'volley';
  private bossLastPattern: BossAttackKind | null = null;
  private bossTelegraphLanes: number[] = [];
  private bossLaserSpawnTimer = 2.4;
  private bossShieldSpawnTimer = 9.0;
  private bossPlayerHearts = BOSS_PLAYER_MAX_HEARTS;
  private bossTotalDefeated = 0;
  private bossTransitionTimer = 0;
  private bossTransitionFromMap: MapId = 'default';
  private bossTransitionToMap: MapId = 'default';
  private bossVictory = false;
  private bossProjectiles: BossProjectile[] = [];
  private bossPillars: BossPillar[] = [];
  private bossEscorts: BossEscort[] = [];
  private bossPillarSpawnTimer = 2.6;
  private activeBeams: ActiveBeam[] = [];

  // Entities
  private pipes: Pipe[] = [];
  private coinsList: Coin[] = [];
  private powerUps: PowerUpItem[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private stars: Star[] = [];
  private snowflakes: Snowflake[] = [];

  private lastHudKey = '';

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: EngineCallbacks,
    initialViewMode: ViewMode = 'wide',
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.christmasActive = isChristmasEventActive();
    this.viewMode = initialViewMode;
    this.width = initialViewMode === 'wide' ? WIDE_WIDTH : CLASSIC_WIDTH;
    this.birdX = initialViewMode === 'wide' ? BIRD_X_WIDE : BIRD_X_CLASSIC;
    this.applyCanvasResolution();
    this.callbacks = callbacks;

    this.initBackdrop();
    this.emitHud(true);
  }

  private getBackdropSpan(): number {
    return Math.max(this.width, WIDE_WIDTH, 1440);
  }

  private computeCameraLayout(mode: ViewMode, aspect: number) {
    const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 16 / 9;
    if (mode !== 'wide') {
      return {
        width: CLASSIC_WIDTH,
        viewHeight: GAME_HEIGHT,
        viewOffsetY: 0,
        viewBottomPad: 0,
        birdX: BIRD_X_CLASSIC,
      };
    }
    const minWideAspect = CLASSIC_WIDTH / GAME_HEIGHT;
    if (safeAspect < minWideAspect) {
      const width = CLASSIC_WIDTH;
      const viewHeight = Math.max(GAME_HEIGHT, Math.round(width / safeAspect));
      const extraV = viewHeight - GAME_HEIGHT;
      const viewOffsetY = Math.round(extraV * 0.56);
      const viewBottomPad = extraV - viewOffsetY;
      return { width, viewHeight, viewOffsetY, viewBottomPad, birdX: BIRD_X_CLASSIC };
    }
    const rawWidth = Math.round(GAME_HEIGHT * safeAspect);
    const width = Math.max(CLASSIC_WIDTH, Math.min(1440, rawWidth));
    const birdX = Math.max(BIRD_X_CLASSIC, Math.min(220, Math.round(width * 0.22)));
    return { width, viewHeight: GAME_HEIGHT, viewOffsetY: 0, viewBottomPad: 0, birdX };
  }

  private applyCanvasResolution() {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.renderScale =
      this.graphics.resolution === 'low'
        ? 0.75
        : this.graphics.resolution === 'medium'
          ? 1
          : Math.min(2, Math.max(1, dpr));
    const targetW = Math.max(1, Math.round(this.width * this.renderScale));
    const targetH = Math.max(1, Math.round(this.viewHeight * this.renderScale));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  public setGraphics(next: GraphicsSettings) {
    const resChanged = next.resolution !== this.graphics.resolution;
    this.graphics = { ...next };
    if (!next.screenShake) {
      this.shakeTimer = 0;
      this.flashAlpha = 0;
    }
    if (resChanged) {
      this.applyCanvasResolution();
    }
    this.render();
  }

  public setLanguage(lang: LanguageId) {
    this.language = lang;
  }

  public setViewportAspect(aspect: number) {
    if (!Number.isFinite(aspect) || aspect <= 0.2) return;
    this.viewportAspect = aspect;
    if (this.viewMode !== 'wide') return;
    const next = this.computeCameraLayout('wide', aspect);
    if (
      next.width === this.width &&
      next.viewHeight === this.viewHeight &&
      next.viewOffsetY === this.viewOffsetY
    ) {
      return;
    }
    const deltaX = next.birdX - this.birdX;

    this.width = next.width;
    this.viewHeight = next.viewHeight;
    this.viewOffsetY = next.viewOffsetY;
    this.viewBottomPad = next.viewBottomPad;
    this.birdX = this.mpMode === 'arena' ? this.getArenaPlayerX(this.arenaTeam, 0) : next.birdX;
    this.applyCanvasResolution();

    for (const p of this.pipes) p.x += deltaX;
    for (const c of this.coinsList) c.x += deltaX;
    for (const item of this.powerUps) item.x += deltaX;
    for (const pt of this.particles) pt.x += deltaX;
    for (const ft of this.floatingTexts) ft.x += deltaX;

    this.render();
  }

  private initBackdrop() {
    const span = this.getBackdropSpan();
    this.clouds = [
      { x: 24, y: 66, w: 54, speed: 12 },
      { x: 145, y: 112, w: 72, speed: 17 },
      { x: 265, y: 78, w: 46, speed: 10 },
      { x: 370, y: 148, w: 62, speed: 14 },
      { x: 495, y: 84, w: 68, speed: 11 },
      { x: 635, y: 126, w: 56, speed: 16 },
      { x: 760, y: 68, w: 74, speed: 13 },
      { x: 890, y: 142, w: 50, speed: 15 },
      { x: 1040, y: 92, w: 64, speed: 12 },
      { x: 1210, y: 136, w: 58, speed: 16 },
      { x: 1340, y: 74, w: 62, speed: 13 },
    ];
    this.stars = [];
    for (let i = 0; i < 84; i++) {
      this.stars.push({
        x: (i * 59 + 19) % span,
        y: (i * 37 + 11) % (PLAY_HEIGHT - 120),
        size: i % 5 === 0 ? 3 : 2,
        twinkleOffset: i * 0.8,
      });
    }
    // Lightweight snowfall pool (rendered when Christmas event or Snow map is active)
    this.snowflakes = [];
    for (let i = 0; i < 64; i++) {
      this.snowflakes.push({
        x: (i * 73 + Math.random() * 25) % span,
        y: Math.random() * PLAY_HEIGHT,
        vy: 22 + Math.random() * 26,
        driftAmp: 10 + Math.random() * 14,
        driftSpeed: 0.7 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        size: i % 4 === 0 ? 3 : 2,
        alpha: 0.32 + Math.random() * 0.36,
      });
    }
  }

  public setViewMode(mode: ViewMode) {
    if (this.viewMode === mode) return;
    const next = this.computeCameraLayout(mode, this.viewportAspect);
    const deltaX = next.birdX - this.birdX;

    this.viewMode = mode;
    this.width = next.width;
    this.viewHeight = next.viewHeight;
    this.viewOffsetY = next.viewOffsetY;
    this.viewBottomPad = next.viewBottomPad;
    this.birdX = next.birdX;
    this.applyCanvasResolution();

    for (const p of this.pipes) p.x += deltaX;
    for (const c of this.coinsList) c.x += deltaX;
    for (const item of this.powerUps) item.x += deltaX;
    for (const pt of this.particles) pt.x += deltaX;
    for (const ft of this.floatingTexts) ft.x += deltaX;

    this.render();
  }

  public setSkin(skinId: BirdSkinId) {
    this.skinId = skinId;
  }

  public setModSkin(skin: BirdSkin | null) {
    this.modSkinOverride = skin;
    this.render();
  }

  public setMap(mapId: MapId) {
    if (this.mapId === mapId && !this.modMapOverride) return;
    this.mapId = mapId;
    this.render();
  }

  public setModMap(map: GameMapDef | null) {
    this.modMapOverride = map;
    this.render();
  }

  public setModPhysics(tweaks: Required<ModPhysicsTweaks> | null) {
    this.modPhysics = tweaks ? { ...tweaks } : { ...DEFAULT_PHYSICS_MULTIPLIERS };
  }

  private getActivePhysics(): Required<ModPhysicsTweaks> {
    // Keep competitive modes (Adventure, Bosses, LAN/Multiplayer) strictly vanilla.
    if (this.adventureLevel || this.bossActive || this.matchSeed !== null || this.mpMode === 'race') {
      return DEFAULT_PHYSICS_MULTIPLIERS;
    }
    return this.modPhysics;
  }

  public setBestScore(best: number) {
    this.bestScore = best;
  }

  private rand(): number {
    if (this.matchSeed === null) return Math.random();
    // Deterministic mulberry32 for shared LAN obstacle courses
    this.rngState |= 0;
    this.rngState = (this.rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngState ^ (this.rngState >>> 15), 1 | this.rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public setMatchSeed(seed: number | null) {
    this.matchSeed = seed;
    this.rngState = (seed ?? 123456789) >>> 0;
  }

  public setMultiplayerMode(mode: MultiplayerMode) {
    this.mpMode = mode;
    this.battleLives = BATTLE_MAX_LIVES;
    this.emitHud(true);
  }

  public upsertRival(player: LanPlayerState) {
    const existing = this.rivals.get(player.id);
    if (existing) {
      existing.alias = player.alias;
      existing.skinId = player.skinId;
      existing.color = player.color;
      existing.targetY = player.y;
      existing.vy = player.vy;
      existing.targetAngle = player.angle;
      existing.score = player.score;
      existing.alive = player.alive;
      existing.activePowerUp = player.activePowerUp;
      existing.lives = player.lives;
      if (player.team) existing.team = player.team;
      existing.isBot = player.isBot;
      existing.botDifficulty = player.botDifficulty;
      existing.raceProgress = player.raceProgress;
      existing.raceLap = player.raceLap;
      existing.raceFinished = player.raceFinished;
      existing.raceFinishMs = player.raceFinishMs;
      return;
    }
    let hash = 0;
    for (let i = 0; i < player.id.length; i++) hash = (hash * 31 + player.id.charCodeAt(i)) | 0;
    const xOffset = (Math.abs(hash) % 24) - 12;
    this.rivals.set(player.id, {
      ...player,
      targetY: player.y,
      targetAngle: player.angle,
      xOffset,
    });
  }

  public syncRivalsList(players: LanPlayerState[], selfId: string | null) {
    const aliveIds = new Set<string>();
    for (const p of players) {
      if (selfId && p.id === selfId) continue;
      aliveIds.add(p.id);
      this.upsertRival(p);
    }
    for (const id of Array.from(this.rivals.keys())) {
      if (!aliveIds.has(id)) this.rivals.delete(id);
    }
  }

  public clearRivals() {
    this.rivals.clear();
    this.stealReqCooldowns.clear();
  }

  public applyLaserHitFromRival() {
    if (this.gameState !== 'PLAYING' || this.mpMode !== 'race') return;
    const t = TRANSLATIONS[this.language];
    this.laserSlowTime = LASER_SLOW_DURATION;
    if (this.graphics.screenShake) {
      this.shakeTimer = 0.2;
      this.shakeIntensity = 5;
      this.flashAlpha = 0.4;
    }
    this.flashColor = '#38bdf8';
    arcadeAudio.laserFire();
    this.emitParticles(this.birdX, this.birdY, '#38bdf8', 12, 130);
    this.addFloatingText(this.birdX, this.birdY - 26, t.floatLaserHit, '#7dd3fc');
    this.activeBeams.push({
      x1: Math.max(20, this.birdX + 120),
      y1: this.birdY - 12,
      x2: this.birdX,
      y2: this.birdY,
      color: '#38bdf8',
      coreColor: '#f8fafc',
      width: 6,
      life: 0.34,
      maxLife: 0.34,
    });
    this.emitHud(true);
  }

  public getActiveLanPowerUp(): PowerUpType | null {
    if (this.shieldStack.length > 0) {
      return this.shieldStack[this.shieldStack.length - 1] === 'snow' ? 'snowball' : 'shield';
    }
    if (this.turboTime > 0) return 'turbo';
    if (this.magnetTime > 0) return 'magnet';
    if (this.slowmoTime > 0) return 'slowmo';
    return null;
  }

  public grantStolenPowerUp(type: PowerUpType) {
    const t = TRANSLATIONS[this.language];
    if (type === 'shield') {
      if (!this.shieldStack.includes('normal') && this.shieldStack.length < MAX_SHIELD_CHARGES) {
        this.shieldStack.push('normal');
      }
    } else if (type === 'snowball') {
      if (this.shieldStack.length < MAX_SHIELD_CHARGES) this.shieldStack.push('snow');
    } else if (type === 'magnet') {
      this.magnetTime = MAGNET_DURATION;
    } else if (type === 'slowmo') {
      this.slowmoTime = SLOWMO_DURATION;
    }
    arcadeAudio.steal(true);
    this.emitParticles(this.birdX, this.birdY, '#fde047', 14, 145);
    this.addFloatingText(this.birdX, this.birdY - 26, t.floatStolen, '#fde047');
    this.emitHud(true);
  }

  public removeStolenPowerUp(type: PowerUpType) {
    const t = TRANSLATIONS[this.language];
    if (type === 'snowball') {
      const idx = this.shieldStack.lastIndexOf('snow');
      if (idx >= 0) this.shieldStack.splice(idx, 1);
      else this.shieldStack.pop();
    } else if (type === 'shield') {
      const idx = this.shieldStack.lastIndexOf('normal');
      if (idx >= 0) this.shieldStack.splice(idx, 1);
      else this.shieldStack.pop();
    } else if (type === 'magnet') {
      this.magnetTime = 0;
    } else if (type === 'slowmo') {
      this.slowmoTime = 0;
    }
    arcadeAudio.steal(false);
    this.emitParticles(this.birdX, this.birdY, '#fb7185', 10, 120);
    this.addFloatingText(this.birdX, this.birdY - 26, t.floatRobbed, '#fb7185');
    this.emitHud(true);
  }

  public getLanRivalSnapshots(): { id: string; y: number }[] {
    return Array.from(this.rivals.values()).map((r) => ({ id: r.id, y: r.y }));
  }

  private checkLiveNewBest() {
    if (this.newBestTriggered || this.bestScore <= 0 || this.score <= this.bestScore) return;
    this.newBestTriggered = true;
    arcadeAudio.newRecord();
    this.emitParticles(this.birdX, this.birdY - 8, '#facc15', 18, 165);
    this.addFloatingText(
      this.birdX,
      this.birdY - 28,
      TRANSLATIONS[this.language].floatNewBest,
      '#fde047',
    );
    this.callbacks.onNewBest?.(this.score);
  }

  public start() {
    if (this.rafId !== null) return;
    const now0 = performance.now();
    this.lastTime = now0;
    this.lastFrameTime = now0;
    const tick = (now: number) => {
      const cap = this.graphics.fpsCap;
      if (cap !== 'auto') {
        const minInterval = 1000 / cap;
        if (now - this.lastFrameTime < minInterval - 0.8) {
          this.rafId = requestAnimationFrame(tick);
          return;
        }
      }
      this.lastFrameTime = now;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public getState(): GameState {
    return this.gameState;
  }

  public enterTitleMenu() {
    this.adventureLevel = null;
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.raceLevel = null;
    this.resetWorld();
    this.gameState = 'TITLE_MENU';
    this.emitHud(true);
  }

  public startAdventureLevel(level: AdventureLevelDef) {
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.raceLevel = null;
    this.mpMode = 'classic';
    this.adventureLevel = level;
    this.mapId = level.mapId;
    this.resetWorld();
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public startRaceCourse(
    level: AdventureLevelDef | null,
    spawnIndex = 0,
    totalPlayers = 1,
    seed?: number,
  ) {
    this.adventureLevel = null;
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.mpMode = 'race';
    this.raceLevel = level;
    this.raceSpawnIndex = Math.max(0, spawnIndex);
    this.raceTotalPlayers = Math.max(1, totalPlayers);
    if (level) {
      this.mapId = level.mapId;
    }
    if (typeof seed === 'number') {
      this.setMatchSeed(seed);
    }
    this.resetWorld();
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public startBossBattle(world: number, isBossRush = false) {
    const safeWorld = Math.max(1, Math.min(10, Math.floor(world)));
    const def = getBossDef(isBossRush ? 1 : safeWorld);
    this.adventureLevel = null;
    this.raceLevel = null;
    this.mpMode = 'classic';
    this.bossActive = true;
    this.bossRush = isBossRush;
    this.bossWorld = def.world;
    this.bossDef = def;
    this.mapId = def.mapId;
    this.resetWorld();
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public startArenaMatch(team: ArenaTeam, seed?: number) {
    this.adventureLevel = null;
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.raceLevel = null;
    this.partyVariant = null;
    this.mpMode = 'arena';
    this.arenaTeam = team;
    this.arenaLives = ARENA_MAX_LIVES;
    this.arenaHitsLanded = 0;
    this.arenaFireTimer = 0.65;
    this.arenaProjectiles = [];
    this.arenaRivalFireTimers.clear();
    this.arenaWinnerTeam = null;
    if (this.arenaSavedBirdX === null) {
      this.arenaSavedBirdX = this.birdX;
    }
    if (typeof seed === 'number') {
      this.setMatchSeed(seed);
    }
    this.resetWorld();
    this.birdX = this.getArenaPlayerX(this.arenaTeam, 0);
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public startPartyMinigame(variant: PartyMinigameId, opts?: { team?: ArenaTeam; seed?: number }) {
    this.adventureLevel = null;
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.raceLevel = null;
    this.partyVariant = variant;
    this.partyTimeLeft = variant === 'race' ? 45 : variant === 'arena' ? 35 : 15;
    this.partyScore = 0;
    this.partyCoinSpawnTimer = 0.35;
    this.partyWinnerFlag = false;
    this.partyPrevCoinGapY = PLAY_HEIGHT * 0.48;
    this.partyLastSpeedTier = 0;
    if (typeof opts?.seed === 'number') {
      this.setMatchSeed(opts.seed);
    }
    if (variant === 'race') {
      this.mpMode = 'race';
      this.raceSpawnIndex = 0;
      this.raceTotalPlayers = Math.max(2, this.rivals.size + 1);
      this.resetWorld();
      this.raceTargetDist = 1350;
    } else if (variant === 'arena') {
      this.mpMode = 'arena';
      this.arenaTeam = opts?.team ?? 'blue';
      this.arenaLives = ARENA_MAX_LIVES;
      this.arenaHitsLanded = 0;
      this.arenaFireTimer = 0.6;
      this.arenaProjectiles = [];
      this.arenaRivalFireTimers.clear();
      this.arenaWinnerTeam = null;
      if (this.arenaSavedBirdX === null) {
        this.arenaSavedBirdX = this.birdX;
      }
      this.resetWorld();
      this.birdX = this.getArenaPlayerX(this.arenaTeam, 0);
    } else {
      this.mpMode = 'classic';
      this.resetWorld();
      if (variant === 'coin_rain') {
        this.nextPowerUpPipe = 999;
      }
    }
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public clearPartyMinigame() {
    this.partyVariant = null;
    this.partyTimeLeft = 0;
    this.partyScore = 0;
    this.arenaProjectiles = [];
    this.arenaRivalFireTimers.clear();
    if (this.arenaSavedBirdX !== null) {
      this.birdX = this.arenaSavedBirdX;
      this.arenaSavedBirdX = null;
    }
  }

  private getArenaPlayerX(team: ArenaTeam, slotInTeam: number): number {
    const safeSlot = Math.max(0, Math.min(1, slotInTeam));
    if (team === 'blue') {
      return Math.round(this.width * (safeSlot === 0 ? 0.16 : 0.27));
    }
    return Math.round(this.width * (safeSlot === 0 ? 0.84 : 0.73));
  }

  public clearBossMode(fallbackMap?: MapId) {
    this.bossActive = false;
    this.bossRush = false;
    this.bossDef = null;
    this.bossProjectiles = [];
    this.bossPillars = [];
    this.bossEscorts = [];
    this.activeBeams = [];
    if (fallbackMap) this.mapId = fallbackMap;
  }

  public clearAdventureLevel(fallbackMap?: MapId) {
    this.adventureLevel = null;
    this.clearBossMode(fallbackMap);
  }

  public isAdventureMode(): boolean {
    return this.adventureLevel !== null || this.bossActive;
  }

  public isBossMode(): boolean {
    return this.bossActive;
  }

  public prepareGame() {
    this.resetWorld();
    this.gameState = 'READY';
    this.emitHud(true);
  }

  public togglePause(): boolean {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      arcadeAudio.click();
      this.emitHud(true);
      return true;
    }
    if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.lastTime = performance.now();
      arcadeAudio.click();
      this.emitHud(true);
      return true;
    }
    return false;
  }

  public handlePrimaryAction() {
    arcadeAudio.unlock();
    if (this.gameState === 'TITLE_MENU') {
      this.prepareGame();
      return;
    }
    if (this.gameState === 'READY') {
      this.gameState = 'PLAYING';
      this.doFlap();
      this.emitHud(true);
      return;
    }
    if (this.gameState === 'PLAYING') {
      if (this.battleRespawnTimer > 0) {
        // Ignore accidental tap right after impact; allow manual launch after 0.5s preview
        if (this.battleRespawnTimer <= 1.5) {
          this.battleRespawnTimer = 0;
          this.invulnTimer = Math.max(this.invulnTimer, 1.0);
          this.doFlap();
          this.emitHud(true);
        }
        return;
      }
      this.doFlap();
      return;
    }
    if (this.gameState === 'GAME_OVER' && this.deathFallDone) {
      this.prepareGame();
    }
  }

  private getShieldKind(): ShieldKind {
    if (this.shieldStack.length === 0) return 'none';
    if (this.shieldStack.length >= 2) return 'stacked';
    return this.shieldStack[0] === 'snow' ? 'snow' : 'normal';
  }

  private getRaceSpawnY(index: number, total: number): number {
    if (total <= 1) return PLAY_HEIGHT * 0.44;
    const minY = 92;
    const maxY = PLAY_HEIGHT - 110;
    const step = (maxY - minY) / Math.max(1, total - 1);
    return Math.round(minY + step * Math.max(0, Math.min(total - 1, index)));
  }

  private getRaceTotalProgress(): number {
    const legRatio = Math.max(0, Math.min(1, this.raceLapDist / Math.max(1, this.raceTargetDist)));
    return (this.raceLap - 1) + legRatio;
  }

  private getRaceRank(): { position: number; total: number } {
    const selfProg = this.raceFinished ? RACE_TOTAL_LAPS + 1 : this.getRaceTotalProgress();
    const selfFinish = this.raceFinished ? this.raceFinishMs : Number.MAX_SAFE_INTEGER;
    let ahead = 0;
    let total = 1;
    for (const r of this.rivals.values()) {
      total++;
      const rFin = Boolean(r.raceFinished);
      if (this.raceFinished && rFin) {
        if ((r.raceFinishMs ?? Number.MAX_SAFE_INTEGER) < selfFinish) ahead++;
      } else if (rFin && !this.raceFinished) {
        ahead++;
      } else if (!rFin && (r.raceProgress ?? 0) > selfProg) {
        ahead++;
      }
    }
    return { position: ahead + 1, total };
  }

  private getRaceMarkers(): {
    id: string;
    color: string;
    progress: number;
    isSelf: boolean;
    sameLap: boolean;
  }[] {
    const selfTotal = this.raceFinished ? RACE_TOTAL_LAPS : this.getRaceTotalProgress();
    const selfLapIdx = Math.min(RACE_TOTAL_LAPS - 1, Math.max(0, Math.floor(selfTotal)));
    const toTrackPos = (totalProg: number) => {
      const clamped = Math.max(0, Math.min(RACE_TOTAL_LAPS - 0.0001, totalProg));
      const lapIdx = Math.floor(clamped);
      const frac = clamped - lapIdx;
      return {
        lapIdx,
        pos: lapIdx % 2 === 0 ? frac : 1 - frac,
      };
    };
    const selfMapped = toTrackPos(selfTotal);
    const out: {
      id: string;
      color: string;
      progress: number;
      isSelf: boolean;
      sameLap: boolean;
    }[] = [
      {
        id: 'self',
        color: '#facc15',
        progress: selfMapped.pos,
        isSelf: true,
        sameLap: true,
      },
    ];
    for (const r of this.rivals.values()) {
      const rTotal = r.raceFinished ? RACE_TOTAL_LAPS : Math.max(0, r.raceProgress ?? 0);
      const mapped = toTrackPos(rTotal);
      out.push({
        id: r.id,
        color: r.color || '#38bdf8',
        progress: mapped.pos,
        isSelf: false,
        sameLap: mapped.lapIdx === selfLapIdx,
      });
    }
    return out.slice(0, 8);
  }

  private spawnBossEscorts(world: number) {
    const count = this.width >= 520 || world >= 5 ? 3 : 2;
    this.bossEscorts = [];
    for (let i = 0; i < count; i++) {
      this.bossEscorts.push({
        id: i,
        orbitAngle: (Math.PI * 2 * i) / count,
        orbitRx: this.width >= 520 ? 92 : 58,
        orbitRy: this.width >= 520 ? 112 : 88,
        x: this.bossX - 70,
        y: this.bossY + (i - 1) * 60,
        fireCooldown: 2.8 + i * 1.4,
        stunTimer: 0,
      });
    }
  }

  private resetWorld() {
    this.birdY =
      this.mpMode === 'race'
        ? this.getRaceSpawnY(this.raceSpawnIndex, this.raceTotalPlayers)
        : PLAY_HEIGHT * 0.44;
    this.birdVy = 0;
    this.birdAngle = 0;
    this.invulnTimer = 0;

    this.score = 0;
    this.pipesCleared = 0;
    this.coins = 0;
    this.coinStreak = 0;
    this.maxStreak = 0;
    this.coinCooldown = 0;
    this.battleLives = BATTLE_MAX_LIVES;
    this.battleRespawnTimer = 0;
    this.battleRespawnTargetY = PLAY_HEIGHT * 0.44;
    this.pipeCountSpawned = 0;
    this.nextPowerUpPipe = this.adventureLevel ? 2 : 6;
    this.snowballCooldownPipes = 0;
    this.adventureDistance = 0;
    this.adventurePowerups = 0;
    this.adventureShieldBreaks = 0;
    this.adventureCleared = false;

    // Race reset
    this.raceLap = 1;
    this.raceDirection = 'AtoB';
    this.raceLapDist = 0;
    this.raceTargetDist = this.raceLevel
      ? Math.max(1250, Math.min(2200, this.raceLevel.targetDistance))
      : 1650;
    this.raceTurnTimer = 0;
    this.raceElapsed = 0;
    this.raceFinished = false;
    this.raceFinishMs = 0;

    // Arena reset
    this.arenaLives = ARENA_MAX_LIVES;
    this.arenaHitsLanded = 0;
    this.arenaFireTimer = 0.65;
    this.arenaProjectiles = [];
    this.arenaRivalFireTimers.clear();
    this.arenaWinnerTeam = null;
    if (this.mpMode === 'arena') {
      if (this.arenaSavedBirdX === null) this.arenaSavedBirdX = this.birdX;
      this.birdX = this.getArenaPlayerX(this.arenaTeam, 0);
    } else if (this.arenaSavedBirdX !== null) {
      this.birdX = this.arenaSavedBirdX;
      this.arenaSavedBirdX = null;
    }

    // Boss reset
    this.bossProjectiles = [];
    this.bossPillars = [];
    this.bossEscorts = [];
    this.activeBeams = [];
    this.bossHurtFlash = 0;
    this.bossTransitionTimer = 0;
    this.bossVictory = false;
    this.bossTotalDefeated = 0;
    this.bossPlayerHearts = BOSS_PLAYER_MAX_HEARTS;
    if (this.bossActive) {
      const def = getBossDef(this.bossRush ? 1 : this.bossWorld);
      this.bossWorld = def.world;
      this.bossDef = def;
      this.mapId = def.mapId;
      this.bossMaxHp = def.maxHp;
      this.bossHp = def.maxHp;
      this.bossX = this.width + 96;
      this.bossY = PLAY_HEIGHT * 0.42;
      this.bossTargetY = PLAY_HEIGHT * 0.42;
      this.bossAttackPhase = 'cooldown';
      this.bossCooldownTimer = BOSS_POST_ATTACK_COOLDOWN;
      this.bossTelegraphTimer = 0;
      this.bossTelegraphTotal = def.telegraphDuration;
      this.bossAttackBeamTimer = 0;
      this.bossVolleySafeSlot = 0;
      this.bossTelegraphLanes = [];
      this.bossLastPattern = null;
      this.bossLaserSpawnTimer = 2.1;
      this.bossShieldSpawnTimer = 9.5;
      this.bossPillarSpawnTimer = 2.2;
      this.spawnBossEscorts(def.world);
    }

    this.shieldStack = [];
    this.magnetTime = 0;
    this.slowmoTime = 0;
    this.turboTime = 0;
    this.laserSlowTime = 0;
    this.raceHitSlowTime = 0;

    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.hitPauseTimer = 0;
    this.gameOverEmitted = false;
    this.deathFallDone = false;
    this.newBestTriggered = false;
    this.lanSyncTimer = 0;
    this.stealReqCooldowns.clear();
    if (this.matchSeed !== null) {
      this.rngState = this.matchSeed >>> 0;
    }

    this.pipes = [];
    this.coinsList = [];
    this.powerUps = [];
    this.particles = [];
    this.floatingTexts = [];

    if (this.mpMode === 'race') {
      this.buildRaceLeg(1);
    } else if (this.adventureLevel && !this.bossActive) {
      this.buildAdventureCourse(this.adventureLevel);
    }
  }

  private buildRaceLeg(lapNum: number) {
    this.pipes = [];
    this.coinsList = [];
    this.powerUps = [];
    // Deterministic seed per match + lap so every player faces the same multi-path lanes
    const baseSeed = this.matchSeed ?? (this.raceLevel ? (this.raceLevel.index + 1) * 9173 : 424242);
    this.rngState = (baseSeed ^ Math.imul(lapNum, 2654435761)) >>> 0;

    const spacing = this.raceLevel ? Math.max(210, Math.min(255, this.raceLevel.pipeSpacing + 18)) : 230;
    const leadIn = 230;
    const count = Math.max(4, Math.floor((this.raceTargetDist - leadIn - 120) / spacing));
    const gapHeight = this.raceLevel ? Math.max(82, Math.min(100, this.raceLevel.gapHeight - 8)) : 90;

    const raceItems: PowerUpType[] = ['turbo', 'laser', 'shield', 'magnet', 'turbo', 'laser', 'slowmo'];
    for (let i = 0; i < count; i++) {
      const pipeX = this.birdX + leadIn + i * spacing;
      // 2 or 3 passable stacked gaps per column
      const gapCount = i % 2 === 0 ? 3 : 2;
      const gaps: PipeGap[] = [];
      if (gapCount === 3) {
        const g1 = 76 + (this.rand() - 0.5) * 16;
        const g2 = PLAY_HEIGHT * 0.48 + (this.rand() - 0.5) * 20;
        const g3 = PLAY_HEIGHT - 84 + (this.rand() - 0.5) * 16;
        gaps.push(
          { gapY: g1, gapHeight: Math.min(82, gapHeight - 4) },
          { gapY: g2, gapHeight: Math.min(84, gapHeight - 2) },
          { gapY: g3, gapHeight: Math.min(82, gapHeight - 4) },
        );
      } else {
        const g1 = 112 + (this.rand() - 0.5) * 28;
        const g2 = PLAY_HEIGHT - 118 + (this.rand() - 0.5) * 28;
        gaps.push({ gapY: g1, gapHeight }, { gapY: g2, gapHeight });
      }
      gaps.sort((a, b) => a.gapY - b.gapY);

      const primary = gaps[0];
      this.pipes.push({
        x: pipeX,
        baseGapY: primary.gapY,
        gapY: primary.gapY,
        gapHeight: primary.gapHeight,
        extraGaps: gaps.slice(1),
        passed: false,
        moving: Boolean(this.raceLevel?.movingPipes && i % 3 === 2),
        moveAmp: 10,
        moveSpeed: 1.2,
        movePhase: i * 1.1,
      });

      // Coins on alternating lanes
      const coinGap = gaps[Math.floor(this.rand() * gaps.length)];
      this.coinsList.push({
        x: pipeX + PIPE_WIDTH / 2,
        y: coinGap.gapY,
        baseY: coinGap.gapY,
        collected: false,
        phase: i * 0.7,
        magnetized: false,
      });

      // Auto-activated items (including Laser & Turbo!) between pipe columns
      if (i % 1 === 0 && i < count - 1) {
        const itemLane = gaps[(i + lapNum) % gaps.length];
        const chosen = raceItems[(i + lapNum) % raceItems.length];
        this.powerUps.push({
          x: pipeX + PIPE_WIDTH / 2 + spacing * 0.52,
          y: itemLane.gapY,
          baseY: itemLane.gapY,
          type: chosen,
          collected: false,
          phase: i * 0.9,
        });
      }
    }
  }

  private buildAdventureCourse(adv: AdventureLevelDef) {
    // Seed RNG per level index so every attempt has a fair, reproducible handcrafted layout
    this.rngState = ((adv.index + 1) * 2654435761) >>> 0;
    const gapHeight = adv.gapHeight;
    const minGapY = 68 + gapHeight / 2;
    const maxGapY = PLAY_HEIGHT - 58 - gapHeight / 2;
    const bonusSet = new Set(adv.bonusCoinPipeIndices);
    const powerSet = new Set(adv.powerUpPipeIndices);
    const gapYs: number[] = [];

    let prevGapY = PLAY_HEIGHT * 0.45;
    for (let i = 0; i < adv.pipeCount; i++) {
      const target = minGapY + this.rand() * Math.max(20, maxGapY - minGapY);
      // Limit vertical jump between consecutive pipes so every level is smoothly flyable
      const maxDelta = 92;
      const clamped = Math.max(prevGapY - maxDelta, Math.min(prevGapY + maxDelta, target));
      const baseGapY = Math.max(minGapY, Math.min(maxGapY, clamped));
      gapYs.push(baseGapY);
      prevGapY = baseGapY;

      const pipeX = this.birdX + adv.leadInDistance + i * adv.pipeSpacing;
      const shouldMove = adv.movingPipes && i % 2 === 1;
      const moveAmp = shouldMove ? 18 + Math.min(18, (adv.world - 1) * 2) : 0;
      const moveSpeed = 1.35 + Math.min(0.85, (adv.world - 1) * 0.08);

      this.pipes.push({
        x: pipeX,
        baseGapY,
        gapY: baseGapY,
        gapHeight,
        passed: false,
        moving: shouldMove,
        moveAmp,
        moveSpeed,
        movePhase: i * 1.15,
      });

      // Guaranteed centered coin inside every Adventure pipe gap
      this.coinsList.push({
        x: pipeX + PIPE_WIDTH / 2,
        y: baseGapY,
        baseY: baseGapY,
        collected: false,
        phase: i * 0.65,
        magnetized: false,
      });
    }

    const powerCycle: PowerUpType[] = ['shield', 'magnet', 'slowmo'];
    let powerIdx = 0;

    for (let i = 0; i < adv.pipeCount - 1; i++) {
      const pipeX = this.birdX + adv.leadInDistance + i * adv.pipeSpacing;
      const midY = Math.max(76, Math.min(PLAY_HEIGHT - 76, (gapYs[i] + gapYs[i + 1]) / 2));

      if (bonusSet.has(i)) {
        const offsetX = powerSet.has(i) ? adv.pipeSpacing * 0.34 : adv.pipeSpacing * 0.5;
        this.coinsList.push({
          x: pipeX + PIPE_WIDTH / 2 + offsetX,
          y: midY,
          baseY: midY,
          collected: false,
          phase: i * 0.9 + 0.5,
          magnetized: false,
        });
      }

      if (powerSet.has(i)) {
        const offsetX = bonusSet.has(i) ? adv.pipeSpacing * 0.66 : adv.pipeSpacing * 0.5;
        const chosen = powerCycle[powerIdx % powerCycle.length];
        powerIdx++;
        this.powerUps.push({
          x: pipeX + PIPE_WIDTH / 2 + offsetX,
          y: midY,
          baseY: midY,
          type: chosen,
          collected: false,
          phase: i * 1.1,
        });
      }
    }
    this.pipeCountSpawned = adv.pipeCount;
  }

  private doFlap() {
    const slowFactor = this.slowmoTime > 0 ? 0.88 : 1;
    const phys = this.getActivePhysics();
    this.birdVy = FLAP_VELOCITY * slowFactor * phys.flapScale;
    this.wingTimer = 0.22;
    arcadeAudio.flap();

    if (this.graphics.particles !== 'off') {
      const puffCount = this.graphics.particles === 'low' ? 2 : 4;
      for (let i = 0; i < puffCount; i++) {
        this.particles.push({
          x: this.birdX - 8 + Math.random() * 8,
          y: this.birdY + 10,
          vx: -28 - Math.random() * 32,
          vy: 18 + Math.random() * 44,
          size: Math.random() > 0.5 ? 3 : 2,
          color: this.shieldStack.length > 0 ? '#e0f2fe' : '#f8fafc',
          life: 0.24 + Math.random() * 0.12,
          maxLife: 0.36,
          gravity: 40,
        });
      }
    }
  }

  private getSpeedLevel(): number {
    return Math.floor(this.pipesCleared / LEVEL_SCORE_INTERVAL);
  }

  private getCurrentSpeed(): number {
    const respawnScale = this.battleRespawnTimer > 0 ? 0.35 : 1;
    const turboScale = this.turboTime > 0 ? TURBO_SPEED_FACTOR : 1;
    const laserScale = this.laserSlowTime > 0 ? LASER_SLOW_FACTOR : 1;
    const raceHitScale = this.raceHitSlowTime > 0 ? 0.58 : 1;
    const turnScale = this.raceTurnTimer > 0 ? 0.22 : 1;
    if (this.bossActive) {
      return BASE_SPEED * 0.78 * (this.slowmoTime > 0 ? 0.7 : 1);
    }
    if (this.mpMode === 'race') {
      const baseRace = this.raceLevel ? this.raceLevel.speed : BASE_SPEED + 18;
      const slowScale = this.slowmoTime > 0 ? SLOWMO_SPEED_FACTOR : 1;
      return baseRace * slowScale * turboScale * laserScale * raceHitScale * turnScale;
    }
    if (this.adventureLevel) {
      const base = this.slowmoTime > 0
        ? this.adventureLevel.speed * SLOWMO_SPEED_FACTOR
        : this.adventureLevel.speed;
      return base * respawnScale;
    }
    if (this.partyVariant === 'pipe_sprint') {
      const sprintRaw = Math.min(290, BASE_SPEED + 12 + this.pipesCleared * 14);
      const sprintScaled = this.slowmoTime > 0 ? sprintRaw * SLOWMO_SPEED_FACTOR : sprintRaw;
      return sprintScaled * respawnScale;
    }
    const raw = Math.min(MAX_SPEED, BASE_SPEED + this.getSpeedLevel() * SPEED_STEP_PER_LEVEL);
    const scaled = this.slowmoTime > 0 ? raw * SLOWMO_SPEED_FACTOR : raw;
    return scaled * respawnScale * this.getActivePhysics().speedScale;
  }

  private getCurrentGap(): number {
    if (this.adventureLevel) return this.adventureLevel.gapHeight;
    const raw = Math.max(MIN_GAP, BASE_GAP - this.getSpeedLevel() * GAP_REDUCTION_PER_LEVEL);
    const phys = this.getActivePhysics();
    return Math.round(Math.max(84, Math.min(240, raw * phys.gapScale)));
  }

  private getAdventureGoalCurrent(): number {
    const adv = this.adventureLevel;
    if (!adv) return 0;
    if (adv.goalType === 'coins' || adv.goalType === 'finale') return this.coins;
    if (adv.goalType === 'pipes') return this.pipesCleared;
    if (adv.goalType === 'powerups') return this.adventurePowerups;
    return Math.min(adv.goalTarget, Math.round(this.adventureDistance / 10));
  }

  private evaluateAdventureStars(cleared: boolean): number {
    const adv = this.adventureLevel;
    if (!adv || !cleared) return 0;
    let stars = 1;
    const star2Met = this.coins >= adv.star2Coins;
    const star3Met = this.adventureShieldBreaks === 0 && this.coins >= adv.star3Coins;
    if (star2Met) stars = 2;
    if (star2Met && star3Met) stars = 3;
    return stars;
  }

  private getTimePhase(): {
    phase: TimePhaseId;
    from: keyof typeof SKY_PALETTES;
    to: keyof typeof SKY_PALETTES;
    t: number;
    nightFactor: number;
  } {
    const cycle = this.score % 45;
    if (cycle < 12) {
      return { phase: 'day', from: 'day', to: 'day', t: 0, nightFactor: 0 };
    }
    if (cycle < 18) {
      const t = (cycle - 12) / 6;
      return { phase: 'sunset', from: 'day', to: 'sunset', t, nightFactor: t * 0.35 };
    }
    if (cycle < 27) {
      return { phase: 'sunset', from: 'sunset', to: 'sunset', t: 0, nightFactor: 0.35 };
    }
    if (cycle < 33) {
      const t = (cycle - 27) / 6;
      return { phase: 'night', from: 'sunset', to: 'night', t, nightFactor: 0.35 + t * 0.65 };
    }
    if (cycle < 40) {
      return { phase: 'night', from: 'night', to: 'night', t: 0, nightFactor: 1 };
    }
    const t = (cycle - 40) / 5;
    return { phase: 'day', from: 'night', to: 'day', t, nightFactor: 1 - t };
  }

  private spawnPipe() {
    this.pipeCountSpawned++;
    if (this.snowballCooldownPipes > 0) this.snowballCooldownPipes--;

    if (this.mpMode === 'arena') {
      const gapH = 104;
      const topGapY = 126 + (this.rand() - 0.5) * 32;
      const botGapY = 336 + (this.rand() - 0.5) * 32;
      const pipeX = this.width + 18;
      this.pipes.push({
        x: pipeX,
        baseGapY: topGapY,
        gapY: topGapY,
        gapHeight: gapH,
        extraGaps: [{ gapY: botGapY, gapHeight: gapH }],
        passed: false,
        moving: false,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
      });
      return;
    }

    const gapHeight =
      this.partyVariant === 'reflex_turbo'
        ? Math.max(92, this.getCurrentGap() - 26)
        : this.partyVariant === 'coin_rain'
          ? Math.min(182, this.getCurrentGap() + 26)
          : this.getCurrentGap();
    const minGapY = 64 + gapHeight / 2;
    const maxGapY = PLAY_HEIGHT - 54 - gapHeight / 2;
    const baseGapY = minGapY + this.rand() * Math.max(20, maxGapY - minGapY);
    const shouldMove = this.adventureLevel
      ? this.adventureLevel.movingPipes && this.pipeCountSpawned % 2 === 0
      : this.pipesCleared >= MOVING_PIPE_SCORE_THRESHOLD && this.pipeCountSpawned % 2 === 0;

    const pipeX = this.width + 18;
    const pipe: Pipe = {
      x: pipeX,
      baseGapY,
      gapY: baseGapY,
      gapHeight,
      passed: false,
      moving: shouldMove,
      moveAmp: shouldMove ? 18 + Math.min(20, (this.getSpeedLevel() - 2) * 4) : 0,
      moveSpeed: 1.5 + Math.min(1.0, this.getSpeedLevel() * 0.12),
      movePhase: this.rand() * Math.PI * 2,
    };
    this.pipes.push(pipe);

    let spawnedPowerUpThisPipe = false;

    // Classic periodic power-up schedule (faster in Adventure powerup stages)
    if (this.pipeCountSpawned >= this.nextPowerUpPipe) {
      const adv = this.adventureLevel;
      this.nextPowerUpPipe =
        this.pipeCountSpawned +
        (adv && adv.goalType === 'powerups' ? 2 + Math.floor(this.rand() * 2) : 6 + Math.floor(this.rand() * 4));
      const types: PowerUpType[] = ['shield', 'magnet', 'slowmo'];
      const hasNormalShield = this.shieldStack.includes('normal');
      const filtered = hasNormalShield
        ? types.filter((t) => t !== 'shield')
        : types.filter((t) => t !== this.lastPowerUpType);
      const pool = filtered.length > 0 ? filtered : types;
      const chosen = pool[Math.floor(this.rand() * pool.length)];
      this.lastPowerUpType = chosen;

      const py = Math.max(76, Math.min(PLAY_HEIGHT - 76, baseGapY + (this.rand() * 50 - 25)));
      this.powerUps.push({
        x: pipeX + PIPE_WIDTH / 2 + PIPE_SPACING * 0.45,
        y: py,
        baseY: py,
        type: chosen,
        collected: false,
        phase: this.rand() * Math.PI * 2,
      });
      spawnedPowerUpThisPipe = true;
    }

    // Christmas event Snowball power-up: random chance from start of run with cooldown
    if (
      this.christmasActive &&
      !spawnedPowerUpThisPipe &&
      this.snowballCooldownPipes === 0 &&
      this.shieldStack.length < MAX_SHIELD_CHARGES &&
      this.rand() < SNOWBALL_SPAWN_CHANCE
    ) {
      this.snowballCooldownPipes = SNOWBALL_COOLDOWN_PIPES;
      const py = Math.max(76, Math.min(PLAY_HEIGHT - 76, baseGapY + (this.rand() * 48 - 24)));
      this.powerUps.push({
        x: pipeX + PIPE_WIDTH / 2 + PIPE_SPACING * 0.45,
        y: py,
        baseY: py,
        type: 'snowball',
        collected: false,
        phase: this.rand() * Math.PI * 2,
      });
    }

    if (this.partyVariant === 'coin_rain') {
      // Guided, 100% reachable 3-coin lane flowing from previous gap center into this pipe's open gap
      const prevY = this.partyPrevCoinGapY;
      this.partyPrevCoinGapY = baseGapY;
      const spacing = PIPE_SPACING;
      const clampOpenY = (val: number) => Math.max(76, Math.min(PLAY_HEIGHT - 68, val));
      const x1 = pipeX - spacing * 0.46;
      const x2 = pipeX - spacing * 0.22;
      const x3 = pipeX + PIPE_WIDTH / 2;
      const y1 = clampOpenY(prevY + (baseGapY - prevY) * 0.35);
      const y2 = clampOpenY(prevY + (baseGapY - prevY) * 0.78);
      const y3 = clampOpenY(baseGapY);
      const lane: Array<{ x: number; y: number }> = [
        { x: x1, y: y1 },
        { x: x2, y: y2 },
        { x: x3, y: y3 },
      ];
      for (const pt of lane) {
        if (pt.x > this.birdX + 48) {
          this.coinsList.push({
            x: pt.x,
            y: pt.y,
            baseY: pt.y,
            collected: false,
            phase: this.rand() * Math.PI * 2,
            magnetized: false,
          });
        }
      }
      return;
    }

    const coinRoll = this.rand();
    if (coinRoll < 0.72) {
      this.coinsList.push({
        x: pipeX + PIPE_WIDTH / 2,
        y: baseGapY,
        baseY: baseGapY,
        collected: false,
        phase: this.rand() * Math.PI * 2,
        magnetized: false,
      });
      if (coinRoll < 0.25) {
        const extraY = Math.max(
          74,
          Math.min(PLAY_HEIGHT - 74, baseGapY + (this.rand() > 0.5 ? -28 : 28)),
        );
        this.coinsList.push({
          x: pipeX + PIPE_WIDTH / 2 + PIPE_SPACING * 0.36,
          y: extraY,
          baseY: extraY,
          collected: false,
          phase: this.rand() * Math.PI * 2,
          magnetized: false,
        });
      }
    }
  }

  private emitParticles(x: number, y: number, color: string, count: number, speed = 110) {
    if (this.graphics.particles === 'off') return;
    const actualCount =
      this.graphics.particles === 'low' ? Math.max(2, Math.floor(count / 2)) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        size: Math.random() > 0.45 ? 4 : 3,
        color,
        life: 0.38 + Math.random() * 0.22,
        maxLife: 0.6,
        gravity: 240,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  private triggerShieldBreak() {
    const t = TRANSLATIONS[this.language];
    const consumed = this.shieldStack.pop() ?? 'normal';
    this.invulnTimer = INVULN_AFTER_SHIELD_BREAK;
    this.birdVy = -190;
    if (this.graphics.screenShake) {
      this.shakeTimer = 0.22;
      this.shakeIntensity = 5;
      this.flashAlpha = 0.48;
    }
    const isSnow = consumed === 'snow';
    this.flashColor = isSnow ? '#e0f2fe' : '#7dd3fc';
    arcadeAudio.shieldBreak();
    this.emitParticles(this.birdX, this.birdY, isSnow ? '#f0f9ff' : '#7dd3fc', 16, 150);
    this.addFloatingText(
      this.birdX,
      this.birdY - 22,
      this.shieldStack.length > 0 ? t.floatOneLeft : isSnow ? t.floatSnowBreak : t.floatShieldBreak,
      isSnow ? '#f0f9ff' : '#7dd3fc',
    );
    this.adventureShieldBreaks++;
    this.callbacks.onShieldBreak?.();
    this.emitHud(true);
  }

  private triggerGameOver() {
    if (this.gameState === 'GAME_OVER') return;
    // Battle mode (3 lives): keep accumulated score and respawn safely while lives remain
    if (this.mpMode === 'battle' && this.battleLives > 1) {
      this.battleLives -= 1;
      const t = TRANSLATIONS[this.language];
      const nextPipe = this.pipes.find((p) => p.x + PIPE_WIDTH > this.birdX - 10);
      const safeY = nextPipe
        ? Math.max(76, Math.min(PLAY_HEIGHT - 86, nextPipe.gapY))
        : PLAY_HEIGHT * 0.44;
      this.birdY = safeY;
      this.battleRespawnTargetY = safeY;
      this.birdVy = 0;
      this.birdAngle = 0;
      this.battleRespawnTimer = 2.0;
      this.invulnTimer = 3.0; // 2.0s slow-mo respawn + 1.0s post-respawn blink safety
      if (this.graphics.screenShake) {
        this.shakeTimer = 0.24;
        this.shakeIntensity = 6;
        this.flashAlpha = 0.5;
      }
      this.flashColor = '#fb7185';
      arcadeAudio.hit();
      this.emitParticles(this.birdX, this.birdY, '#fb7185', 16, 150);
      this.addFloatingText(
        this.birdX,
        this.birdY - 26,
        t.mpBattleRespawn(this.battleLives),
        '#fda4af',
      );
      this.callbacks.onLocalStateTick?.({
        y: this.birdY,
        vy: this.birdVy,
        angle: this.birdAngle,
        score: this.score,
        alive: true,
        activePowerUp: this.getActiveLanPowerUp(),
        lives: this.battleLives,
      });
      this.emitHud(true);
      return;
    }

    if (this.mpMode === 'battle') {
      this.battleLives = 0;
    }
    this.gameState = 'GAME_OVER';
    this.hitPauseTimer = 0.08;
    if (this.graphics.screenShake) {
      this.shakeTimer = 0.28;
      this.shakeIntensity = 7;
      this.flashAlpha = 0.65;
    }
    this.flashColor = '#ffffff';
    this.birdVy = -120;
    arcadeAudio.hit();
    arcadeAudio.die();
    this.emitParticles(this.birdX, this.birdY, '#fbbf24', 12, 130);
    this.emitHud(true);
  }

  private finalizeGameOver() {
    if (this.gameOverEmitted) return;
    this.gameOverEmitted = true;
    this.deathFallDone = true;
    const isNewBest = this.score > this.bestScore;
    if (isNewBest && this.score > 0 && !this.newBestTriggered) {
      arcadeAudio.newRecord();
    }
    this.callbacks.onLocalStateTick?.({
      y: this.birdY,
      vy: this.birdVy,
      angle: this.birdAngle,
      score: this.score,
      alive: this.mpMode === 'arena' ? this.arenaLives > 0 : false,
      activePowerUp: null,
      ...(this.mpMode === 'battle' ? { lives: 0 } : {}),
      ...(this.mpMode === 'arena' ? { lives: this.arenaLives, team: this.arenaTeam } : {}),
    });
    const adv = this.adventureLevel;
    const advPayload = adv
      ? (() => {
          const goalCurrent = this.getAdventureGoalCurrent();
          const goalMet =
            adv.goalType === 'distance' || goalCurrent >= adv.goalTarget;
          const cleared = this.adventureCleared && goalMet;
          const starsEarned = this.evaluateAdventureStars(cleared);
          return {
            levelIndex: adv.index,
            world: adv.world,
            stage: adv.stage,
            cleared,
            starsEarned,
            distance: Math.min(adv.targetDistance, Math.round(this.adventureDistance)),
            targetDistance: adv.targetDistance,
            goalType: adv.goalType,
            goalCurrent,
            goalTarget: adv.goalTarget,
            powerupsCollected: this.adventurePowerups,
            shieldsBroken: this.adventureShieldBreaks,
            coinsEarned: this.coins,
          };
        })()
      : undefined;
    const rankInfo = this.mpMode === 'race' ? this.getRaceRank() : null;
    const arenaResult =
      this.mpMode === 'arena'
        ? (() => {
            const winTeam: ArenaTeam =
              this.arenaWinnerTeam ?? (this.arenaLives > 0 ? this.arenaTeam : this.arenaTeam === 'blue' ? 'red' : 'blue');
            return {
              team: this.arenaTeam,
              winnerTeam: winTeam,
              victory: winTeam === this.arenaTeam,
              livesLeft: this.arenaLives,
              maxLives: ARENA_MAX_LIVES,
              hitsLanded: this.arenaHitsLanded,
            };
          })()
        : undefined;
    const partyResult = this.partyVariant
      ? (() => {
          let finalScore = this.partyScore;
          let won: boolean | undefined;
          if (this.partyVariant === 'coin_rain') finalScore = Math.max(this.coins, this.partyScore);
          else if (this.partyVariant === 'pipe_sprint') finalScore = this.pipesCleared;
          else if (this.partyVariant === 'reflex_turbo') finalScore = Math.max(this.score, this.partyScore);
          else if (this.partyVariant === 'race') {
            const pos = rankInfo?.position ?? 2;
            const total = Math.max(2, rankInfo?.total ?? 2);
            finalScore = Math.max(2, (total - pos + 1) * 6 + Math.floor(this.score / 2));
            won = pos === 1;
          } else if (this.partyVariant === 'arena') {
            const isWin = arenaResult ? arenaResult.victory : this.partyWinnerFlag;
            finalScore = (isWin ? 14 : 4) + this.arenaHitsLanded * 3 + this.arenaLives * 2;
            won = isWin;
          }
          return {
            variant: this.partyVariant,
            score: finalScore,
            won,
          };
        })()
      : undefined;
    this.callbacks.onGameOver({
      score: this.score,
      pipesCleared: this.pipesCleared,
      coins: this.coins,
      medal: calculateMedal(this.score),
      isNewBest: adv || this.bossActive || this.mpMode === 'race' || this.mpMode === 'arena' || this.partyVariant ? false : isNewBest,
      maxStreak: this.maxStreak,
      adventure: advPayload,
      battle:
        this.mpMode === 'battle'
          ? { livesLeft: this.battleLives, maxLives: BATTLE_MAX_LIVES }
          : undefined,
      arena: arenaResult,
      partyMinigame: partyResult,
      race:
        this.mpMode === 'race' && rankInfo
          ? {
              position: rankInfo.position,
              totalPlayers: rankInfo.total,
              finishMs: this.raceFinishMs || Math.round(this.raceElapsed * 1000),
              lap: Math.min(RACE_TOTAL_LAPS, this.raceLap),
              totalLaps: RACE_TOTAL_LAPS,
              finished: this.raceFinished,
            }
          : undefined,
      boss: this.bossActive
        ? {
            world: this.bossWorld,
            isBossRush: this.bossRush,
            victory: this.bossVictory,
            bossesDefeated: this.bossTotalDefeated,
            heartsLeft: this.bossPlayerHearts,
            starsEarned: this.bossVictory
              ? Math.max(1, Math.min(3, this.bossPlayerHearts))
              : 0,
          }
        : undefined,
    });
  }

  private update(dt: number) {
    this.elapsed += dt;

    if (this.gameState === 'PAUSED') return;

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.hitPauseTimer > 0) {
      this.hitPauseTimer -= dt;
      return;
    }

    const worldSpeed =
      this.gameState === 'GAME_OVER'
        ? 0
        : this.gameState === 'PLAYING'
          ? this.getCurrentSpeed()
          : BASE_SPEED * 0.72;
    this.scrollX += worldSpeed * dt;
    this.groundOffset = (this.groundOffset + worldSpeed * dt) % 24;

    const span = this.getBackdropSpan();
    for (const cloud of this.clouds) {
      cloud.x -= cloud.speed * dt * (this.slowmoTime > 0 ? 0.6 : 1);
      if (cloud.x + cloud.w < -16) {
        cloud.x = span + 16;
        cloud.y = 48 + Math.random() * 115;
      }
    }

    // Update lightweight snowfall (snow map/xmas) or ambient rising particles (volcano/ocean)
    if (this.christmasActive || this.mapId === 'snow' || this.mapId === 'volcano' || this.mapId === 'ocean') {
      const slowScale = this.slowmoTime > 0 ? 0.65 : 1;
      const rising = this.mapId === 'volcano' || this.mapId === 'ocean';
      const windX = this.gameState === 'GAME_OVER' ? -6 : -18 * slowScale;
      for (const f of this.snowflakes) {
        f.y += (rising ? -f.vy * 0.85 : f.vy) * dt * slowScale;
        f.x += (windX + Math.sin(this.elapsed * f.driftSpeed + f.phase) * f.driftAmp) * dt;
        if (!rising && f.y > PLAY_HEIGHT + 4) {
          f.y = -this.viewOffsetY - 4;
          f.x = Math.random() * span;
        } else if (rising && f.y < -this.viewOffsetY - 6) {
          f.y = PLAY_HEIGHT - 4;
          f.x = Math.random() * span;
        }
        if (f.x < -8) f.x += span + 16;
        if (f.x > span + 8) f.x -= span + 16;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 34 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.gameState === 'TITLE_MENU' || this.gameState === 'READY') {
      this.birdY = PLAY_HEIGHT * 0.43 + Math.sin(this.elapsed * 3.8) * 9;
      this.birdAngle = Math.sin(this.elapsed * 3.8) * 0.14;
      this.wingTimer = 0.5;
      return;
    }

    if (this.gameState === 'GAME_OVER') {
      if (this.birdY + BIRD_RADIUS_Y < PLAY_HEIGHT) {
        this.birdVy = Math.min(MAX_FALL_SPEED, this.birdVy + GRAVITY * dt);
        this.birdY += this.birdVy * dt;
        this.birdAngle = Math.min(Math.PI / 2, this.birdAngle + dt * 5.2);
        if (this.birdY + BIRD_RADIUS_Y >= PLAY_HEIGHT) {
          this.birdY = PLAY_HEIGHT - BIRD_RADIUS_Y;
          this.finalizeGameOver();
        }
      } else {
        this.birdY = PLAY_HEIGHT - BIRD_RADIUS_Y;
        this.finalizeGameOver();
      }
      return;
    }

    // PLAYING state
    const wasRespawning = this.battleRespawnTimer > 0;
    if (this.battleRespawnTimer > 0) {
      this.battleRespawnTimer = Math.max(0, this.battleRespawnTimer - dt);
      if (this.battleRespawnTimer === 0) {
        this.birdVy = -140;
        this.invulnTimer = Math.max(this.invulnTimer, 1.0);
        this.emitHud(true);
      }
    }
    const inBattleRespawn = this.battleRespawnTimer > 0;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.magnetTime > 0) this.magnetTime = Math.max(0, this.magnetTime - dt);
    if (this.slowmoTime > 0) this.slowmoTime = Math.max(0, this.slowmoTime - dt);
    if (this.turboTime > 0) {
      this.turboTime = Math.max(0, this.turboTime - dt);
      if (this.graphics.particles !== 'off' && Math.random() < 0.65) {
        this.particles.push({
          x: this.birdX - 16,
          y: this.birdY + (Math.random() - 0.5) * 14,
          vx: -180 - Math.random() * 80,
          vy: (Math.random() - 0.5) * 26,
          size: Math.random() > 0.5 ? 4 : 3,
          color: Math.random() > 0.4 ? '#fb923c' : '#fde047',
          life: 0.22,
          maxLife: 0.22,
          gravity: 0,
        });
      }
    }
    if (this.laserSlowTime > 0) this.laserSlowTime = Math.max(0, this.laserSlowTime - dt);
    if (this.raceHitSlowTime > 0) this.raceHitSlowTime = Math.max(0, this.raceHitSlowTime - dt);
    if (this.wingTimer > 0) this.wingTimer = Math.max(0, this.wingTimer - dt);
    if (this.coinCooldown > 0) {
      this.coinCooldown -= dt;
      if (this.coinCooldown <= 0) {
        this.coinStreak = 0;
      }
    }

    // Active laser beams decay
    for (let i = this.activeBeams.length - 1; i >= 0; i--) {
      const b = this.activeBeams[i];
      b.life -= dt;
      if (b.life <= 0) this.activeBeams.splice(i, 1);
    }

    if (inBattleRespawn) {
      // Smoothly track the upcoming pipe gap center in slow motion so player sees where they'll respawn
      const nextPipe = this.pipes.find((p) => p.x + PIPE_WIDTH > this.birdX - 6);
      const desiredY = nextPipe
        ? Math.max(76, Math.min(PLAY_HEIGHT - 86, nextPipe.gapY))
        : PLAY_HEIGHT * 0.44;
      this.battleRespawnTargetY = lerp(this.battleRespawnTargetY, desiredY, 1 - Math.exp(-8 * dt));
      this.birdY = this.battleRespawnTargetY + Math.sin(this.elapsed * 9) * 3;
      this.birdVy = 0;
      this.birdAngle = lerp(this.birdAngle, 0, 1 - Math.exp(-12 * dt));
      this.wingTimer = 0.25;
    } else {
      const phys = this.getActivePhysics();
      const gravityScale = (this.slowmoTime > 0 ? SLOWMO_GRAVITY_FACTOR : 1) * phys.gravityScale;
      const maxFall = MAX_FALL_SPEED * phys.maxFallScale;
      this.birdVy = Math.min(maxFall, this.birdVy + GRAVITY * gravityScale * dt);
      this.birdY += this.birdVy * dt;

      const targetAngle =
        this.birdVy < 0
          ? Math.max(-0.48, this.birdVy / 700)
          : Math.min(1.38, this.birdVy / 360);
      // Frame-rate independent exponential smoothing (identical feel at 60/90/120/144 Hz)
      this.birdAngle = lerp(this.birdAngle, targetAngle, 1 - Math.exp(-11 * dt));

      if (this.birdY - BIRD_RADIUS_Y < 0) {
        this.birdY = BIRD_RADIUS_Y;
        this.birdVy = 0;
      }
      if (this.birdY + BIRD_RADIUS_Y >= PLAY_HEIGHT) {
        this.birdY = PLAY_HEIGHT - BIRD_RADIUS_Y;
        if (this.mpMode === 'race' || this.mpMode === 'arena') {
          this.triggerRaceBounce(-220);
        } else if (this.bossActive) {
          this.birdVy = -220;
          if (this.invulnTimer <= 0) {
            if (this.shieldStack.length > 0) this.triggerShieldBreak();
            else this.damageBossPlayer();
          }
        } else if (this.shieldStack.length > 0) {
          this.triggerShieldBreak();
          this.birdVy = -260;
        } else if (this.partyVariant) {
          this.birdVy = -210;
          this.invulnTimer = 0.7;
          arcadeAudio.hit();
        } else {
          this.triggerGameOver();
          return;
        }
      }
    }
    if (wasRespawning && !inBattleRespawn) {
      this.emitHud(true);
    }

    // ---- Embedded Party Mode minigame countdown ----
    if (this.partyVariant && this.gameState === 'PLAYING') {
      this.partyTimeLeft = Math.max(0, this.partyTimeLeft - dt);
      if (this.partyTimeLeft <= 0 && this.partyVariant !== 'arena') {
        this.gameState = 'GAME_OVER';
        this.deathFallDone = true;
        this.birdVy = 0;
        arcadeAudio.raceFinish();
        this.emitHud(true);
        this.finalizeGameOver();
        return;
      }
    }

    // ---- Arena 2v2 auto-fire projectiles & team victory check ----
    if (this.mpMode === 'arena' && this.gameState === 'PLAYING') {
      this.updateArenaCombat(dt);
      if (this.gameState !== 'PLAYING') return;
    }

    // ---- Boss Battle & Boss Rush arena update ----
    if (this.bossActive) {
      this.updateBossArena(dt, worldSpeed);
      this.updatePowerUpsAndRivals(dt, worldSpeed);
      this.emitHud(false);
      return;
    }

    // ---- Race Mode 3-lap A -> B -> A -> B update (1 lap in Party) ----
    if (this.mpMode === 'race') {
      this.raceElapsed += dt;
      const targetLaps = this.partyVariant === 'race' ? 1 : RACE_TOTAL_LAPS;
      if (this.raceTurnTimer > 0) {
        this.raceTurnTimer = Math.max(0, this.raceTurnTimer - dt);
        if (this.raceTurnTimer === 0) {
          this.raceDirection = this.raceDirection === 'AtoB' ? 'BtoA' : 'AtoB';
          this.raceLap += 1;
          this.raceLapDist = 0;
          this.buildRaceLeg(this.raceLap);
          this.emitHud(true);
        }
      } else {
        this.raceLapDist += worldSpeed * dt;
        if (this.raceLapDist >= this.raceTargetDist) {
          if (this.raceLap >= targetLaps) {
            this.raceFinished = true;
            this.raceFinishMs = Math.round(this.raceElapsed * 1000);
            this.gameState = 'GAME_OVER';
            this.deathFallDone = true;
            this.birdVy = 0;
            arcadeAudio.raceFinish();
            this.emitParticles(this.birdX, this.birdY, '#facc15', 22, 165);
            this.emitHud(true);
            this.finalizeGameOver();
            return;
          }
          // Slow turnaround at point B / A before reversing direction
          this.raceTurnTimer = RACE_TURN_DURATION;
          this.invulnTimer = Math.max(this.invulnTimer, RACE_TURN_DURATION + 0.6);
          this.pipes = [];
          this.coinsList = [];
          this.powerUps = [];
          arcadeAudio.raceTurn();
          const t = TRANSLATIONS[this.language];
          this.addFloatingText(this.birdX + 40, this.birdY - 26, t.raceTurnCue, '#fde047');
          this.emitHud(true);
        }
      }
    }

    // Adventure A -> B distance progress & checkered finish line arrival
    if (this.adventureLevel) {
      this.adventureDistance += worldSpeed * dt;
      if (this.adventureDistance >= this.adventureLevel.targetDistance) {
        this.adventureCleared = true;
        this.gameState = 'GAME_OVER';
        this.deathFallDone = true;
        this.birdVy = 0;
        arcadeAudio.newRecord();
        this.emitParticles(this.birdX, this.birdY, '#facc15', 18, 150);
        this.emitHud(true);
        this.finalizeGameOver();
        return;
      }
    }

    if (!this.adventureLevel && this.mpMode !== 'race') {
      const lastPipe = this.pipes[this.pipes.length - 1];
      const pipeGapDist =
        this.mpMode === 'arena'
          ? 275
          : this.partyVariant === 'pipe_sprint'
            ? Math.round(186 + Math.min(58, this.pipesCleared * 4))
            : PIPE_SPACING;
      if (!lastPipe || lastPipe.x <= this.width - pipeGapDist) {
        this.spawnPipe();
      }
    }

    for (let i = this.pipes.length - 1; i >= 0; i--) {
      const p = this.pipes[i];
      p.x -= worldSpeed * dt;
      if (p.perfectFlashTimer && p.perfectFlashTimer > 0) {
        p.perfectFlashTimer = Math.max(0, p.perfectFlashTimer - dt);
      }
      if (p.moving) {
        p.movePhase += p.moveSpeed * dt * (this.slowmoTime > 0 ? 0.65 : 1);
        const offset = Math.sin(p.movePhase) * p.moveAmp;
        p.gapY = Math.max(
          56 + p.gapHeight / 2,
          Math.min(PLAY_HEIGHT - 46 - p.gapHeight / 2, p.baseGapY + offset),
        );
      }

      if (!p.passed && p.x + PIPE_WIDTH < this.birdX) {
        p.passed = true;
        if (!inBattleRespawn) {
          this.pipesCleared++;
          this.score++;
          if (this.partyVariant === 'pipe_sprint') {
            const tier = Math.floor(this.pipesCleared / 2);
            if (tier > this.partyLastSpeedTier && tier <= 6) {
              this.partyLastSpeedTier = tier;
              const mult = (this.getCurrentSpeed() / BASE_SPEED).toFixed(1);
              this.addFloatingText(this.birdX, this.birdY - 24, `x${mult} VEL!`, '#38bdf8');
            }
          }
          if (this.partyVariant === 'reflex_turbo') {
            const distFromCenter = Math.abs(this.birdY - p.gapY);
            const bonus = distFromCenter <= 18 ? 2 : 1;
            this.partyScore += bonus;
            if (bonus === 2) {
              p.perfectFlashTimer = 0.55;
              this.emitParticles(this.birdX, p.gapY, '#fde047', 14, 150);
              this.addFloatingText(this.birdX, this.birdY - 22, '+2 PERFECT', '#fde047');
            }
          }
          arcadeAudio.score();
          this.checkLiveNewBest();
          this.emitHud(true);
        }
      }

      if (this.invulnTimer <= 0 && !inBattleRespawn) {
        const withinPipeX =
          this.birdX + BIRD_RADIUS_X > p.x + 2 && this.birdX - BIRD_RADIUS_X < p.x + PIPE_WIDTH - 2;
        if (withinPipeX) {
          const gaps = this.getPipeGaps(p);
          const insideAnyGap = gaps.some(
            (g) =>
              this.birdY - BIRD_RADIUS_Y >= g.gapY - g.gapHeight / 2 &&
              this.birdY + BIRD_RADIUS_Y <= g.gapY + g.gapHeight / 2,
          );
          if (!insideAnyGap) {
            if (this.mpMode === 'race' || this.mpMode === 'arena' || this.partyVariant) {
              // Find closest gap center to bounce safely toward it
              const nearest = gaps.reduce((best, g) =>
                Math.abs(g.gapY - this.birdY) < Math.abs(best.gapY - this.birdY) ? g : best,
              );
              this.triggerRaceBounce(this.birdY > nearest.gapY ? -195 : 130);
            } else if (this.shieldStack.length > 0) {
              this.triggerShieldBreak();
            } else {
              this.triggerGameOver();
              return;
            }
          }
        }
      }

      if (p.x + PIPE_WIDTH + PIPE_CAP_OVERHANG < -20) {
        this.pipes.splice(i, 1);
      }
    }

    for (let i = this.coinsList.length - 1; i >= 0; i--) {
      const c = this.coinsList[i];
      if (c.collected) {
        this.coinsList.splice(i, 1);
        continue;
      }
      c.phase += dt * 7;
      if (!c.magnetized) {
        c.x -= worldSpeed * dt;
        c.y = c.baseY + Math.sin(c.phase * 0.65) * 4;
      }

      const dx = this.birdX - c.x;
      const dy = this.birdY - c.y;
      const dist = Math.hypot(dx, dy);

      if (this.magnetTime > 0 && dist < MAGNET_RANGE) {
        c.magnetized = true;
        const pullSpeed = 420;
        const inv = dist > 0.001 ? 1 / dist : 0;
        c.x += dx * inv * pullSpeed * dt;
        c.y += dy * inv * pullSpeed * dt;
      } else if (c.magnetized) {
        c.x -= worldSpeed * dt;
      }

      if (dist <= BIRD_RADIUS_X + COIN_RADIUS + 3) {
        c.collected = true;
        this.coins++;
        this.coinStreak++;
        this.coinCooldown = 3.2;
        if (this.coinStreak > this.maxStreak) this.maxStreak = this.coinStreak;

        const streakBonus = this.coinStreak >= COIN_STREAK_BONUS_THRESHOLD ? 2 : COIN_BASE_BONUS;
        this.score += streakBonus;
        arcadeAudio.coin(this.coinStreak);
        this.checkLiveNewBest();
        this.emitParticles(c.x, c.y, '#facc15', 8, 95);
        this.addFloatingText(
          c.x,
          c.y - 10,
          streakBonus > 1 ? TRANSLATIONS[this.language].floatStreak(streakBonus) : `+${streakBonus}`,
          '#fef08a',
        );
        this.emitHud(true);
      } else if (c.x < -30) {
        this.coinsList.splice(i, 1);
      }
    }

    this.updatePowerUpsAndRivals(dt, worldSpeed);
    this.emitHud(false);
  }

  private getPipeGaps(p: Pipe): PipeGap[] {
    if (!p.extraGaps || p.extraGaps.length === 0) {
      return [{ gapY: p.gapY, gapHeight: p.gapHeight }];
    }
    return [{ gapY: p.gapY, gapHeight: p.gapHeight }, ...p.extraGaps].sort(
      (a, b) => a.gapY - b.gapY,
    );
  }

  private triggerRaceBounce(bounceVy: number) {
    const t = TRANSLATIONS[this.language];
    this.birdVy = bounceVy;
    this.raceHitSlowTime = RACE_HIT_SLOW_DURATION;
    this.invulnTimer = 1.25;
    if (this.graphics.screenShake) {
      this.shakeTimer = 0.2;
      this.shakeIntensity = 5;
      this.flashAlpha = 0.35;
    }
    this.flashColor = '#f97316';
    arcadeAudio.hit();
    this.emitParticles(this.birdX, this.birdY, '#fdba74', 10, 120);
    this.addFloatingText(this.birdX, this.birdY - 22, t.floatBounce, '#fed7aa');
    this.emitHud(true);
  }

  private firePlayerLaserAuto() {
    const t = TRANSLATIONS[this.language];
    if (this.bossActive && this.bossDef) {
      // Auto-fire bright laser directly at boss!
      this.activeBeams.push({
        x1: this.birdX + 16,
        y1: this.birdY,
        x2: this.bossX,
        y2: this.bossY,
        color: '#22d3ee',
        coreColor: '#ffffff',
        width: 8,
        life: 0.36,
        maxLife: 0.36,
      });
      this.bossHp = Math.max(0, this.bossHp - 1);
      this.bossHurtFlash = 0.35;
      this.score += 10;
      arcadeAudio.bossHit();
      this.emitParticles(this.bossX, this.bossY, '#22d3ee', 20, 185);
      this.addFloatingText(this.bossX, this.bossY - 48, '-1 HP!', '#fde047');
      // Secondary arc stuns the nearest active escort drone
      const activeEscort = this.bossEscorts
        .filter((e) => e.stunTimer <= 0)
        .sort(
          (a, b) =>
            Math.hypot(a.x - this.birdX, a.y - this.birdY) -
            Math.hypot(b.x - this.birdX, b.y - this.birdY),
        )[0];
      if (activeEscort) {
        activeEscort.stunTimer = 4.5;
        this.activeBeams.push({
          x1: this.birdX + 14,
          y1: this.birdY,
          x2: activeEscort.x,
          y2: activeEscort.y,
          color: '#38bdf8',
          coreColor: '#ffffff',
          width: 4,
          life: 0.28,
          maxLife: 0.28,
        });
        this.emitParticles(activeEscort.x, activeEscort.y, '#7dd3fc', 10, 120);
      }
      if (this.graphics.screenShake) {
        this.shakeTimer = 0.22;
        this.shakeIntensity = 6;
      }
      if (this.bossHp <= 0) {
        this.handleBossDefeated();
      }
      this.emitHud(true);
      return;
    }

    if (this.mpMode === 'race') {
      // Target closest rival AHEAD in Race progress; only shoot BEHIND if in 1st place!
      const selfProg = this.getRaceTotalProgress();
      let bestAhead: RivalRender | null = null;
      let bestAheadProg = Number.POSITIVE_INFINITY;
      let bestBehind: RivalRender | null = null;
      let bestBehindProg = -1;
      for (const r of this.rivals.values()) {
        if (r.raceFinished) continue;
        const rp = r.raceProgress ?? 0;
        if (rp > selfProg && rp < bestAheadProg) {
          bestAheadProg = rp;
          bestAhead = r;
        } else if (rp <= selfProg && rp > bestBehindProg) {
          bestBehindProg = rp;
          bestBehind = r;
        }
      }
      const target = bestAhead ?? bestBehind;
      const shootingForward = Boolean(bestAhead);
      const beamColor = shootingForward ? '#22d3ee' : '#facc15';
      this.activeBeams.push({
        x1: shootingForward ? this.birdX + 12 : this.birdX - 12,
        y1: this.birdY,
        x2: shootingForward ? Math.min(this.width - 12, this.birdX + 195) : Math.max(10, this.birdX - 160),
        y2: target ? target.y : this.birdY,
        color: beamColor,
        coreColor: '#ffffff',
        width: 7,
        life: 0.36,
        maxLife: 0.36,
      });
      arcadeAudio.laserFire();
      if (target) {
        this.callbacks.onLaserFire?.(target.id);
        this.addFloatingText(this.birdX, this.birdY - 20, `${t.itemLaser}!`, shootingForward ? '#67e8f9' : '#fde047');
      } else {
        this.addFloatingText(this.birdX, this.birdY - 20, t.itemLaser.toUpperCase(), '#67e8f9');
      }
      this.emitParticles(this.birdX + (shootingForward ? 14 : -14), this.birdY, beamColor, 10, 120);
      return;
    }

    arcadeAudio.laserFire();
    this.emitParticles(this.birdX, this.birdY, '#22d3ee', 12, 130);
    this.addFloatingText(this.birdX, this.birdY - 18, t.itemLaser.toUpperCase(), '#67e8f9');
  }

  private getArenaRivalScreenPos(r: RivalRender, idxInTeam: number): { x: number; y: number } {
    const rTeam: ArenaTeam = r.team === 'red' || r.team === 'blue' ? r.team : this.arenaTeam === 'blue' ? 'red' : 'blue';
    const slot = rTeam === this.arenaTeam ? 1 : idxInTeam % 2;
    return { x: this.getArenaPlayerX(rTeam, slot), y: r.y };
  }

  private updateArenaCombat(dt: number) {
    // 1. Local player auto-fire toward enemy side
    if (this.arenaLives > 0) {
      this.arenaFireTimer -= dt;
      if (this.arenaFireTimer <= 0) {
        this.arenaFireTimer = ARENA_AUTO_FIRE_INTERVAL;
        const dir = this.arenaTeam === 'blue' ? 1 : -1;
        this.arenaProjectiles.push({
          x: this.birdX + dir * 16,
          y: this.birdY,
          vx: dir * 320,
          team: this.arenaTeam,
          ownerId: 'self',
          fromLocal: true,
        });
        arcadeAudio.laserFire();
      }
    }

    // 2. Rival auto-fire timers (bots & remote synced rivals)
    let blueIdx = 0;
    let redIdx = 0;
    const rivalPositions = new Map<string, { x: number; y: number; team: ArenaTeam }>();
    for (const r of this.rivals.values()) {
      const rTeam: ArenaTeam = r.team === 'red' || r.team === 'blue' ? r.team : this.arenaTeam === 'blue' ? 'red' : 'blue';
      const slot = rTeam === 'blue' ? blueIdx++ : redIdx++;
      const pos = this.getArenaRivalScreenPos(r, slot);
      rivalPositions.set(r.id, { ...pos, team: rTeam });
      if (!r.alive || (r.lives ?? ARENA_MAX_LIVES) <= 0) continue;
      const prev = this.arenaRivalFireTimers.get(r.id) ?? 0.8 + (slot * 0.25);
      const next = prev - dt;
      if (next <= 0) {
        this.arenaRivalFireTimers.set(r.id, ARENA_AUTO_FIRE_INTERVAL + (r.isBot ? 0.18 : 0));
        const dir = rTeam === 'blue' ? 1 : -1;
        this.arenaProjectiles.push({
          x: pos.x + dir * 16,
          y: pos.y,
          vx: dir * 305,
          team: rTeam,
          ownerId: r.id,
          fromLocal: false,
        });
      } else {
        this.arenaRivalFireTimers.set(r.id, next);
      }
    }

    // 3. Move projectiles & resolve collisions with pipes, local bird, and enemy bots
    for (let i = this.arenaProjectiles.length - 1; i >= 0; i--) {
      const proj = this.arenaProjectiles[i];
      proj.x += proj.vx * dt;
      if (proj.x < -16 || proj.x > this.width + 16) {
        this.arenaProjectiles.splice(i, 1);
        continue;
      }

      // Blocked by solid pipe segments (passes cleanly through the 2 open gaps)
      let hitSolidPipe = false;
      for (const p of this.pipes) {
        if (proj.x >= p.x && proj.x <= p.x + PIPE_WIDTH) {
          const gaps = this.getPipeGaps(p);
          const inGap = gaps.some((g) => proj.y >= g.gapY - g.gapHeight / 2 && proj.y <= g.gapY + g.gapHeight / 2);
          if (!inGap) {
            hitSolidPipe = true;
            break;
          }
        }
      }
      if (hitSolidPipe) {
        this.emitParticles(proj.x, proj.y, proj.team === 'blue' ? '#38bdf8' : '#fb7185', 4, 80);
        this.arenaProjectiles.splice(i, 1);
        continue;
      }

      // Hit local player (enemy projectile only)
      if (proj.team !== this.arenaTeam && this.arenaLives > 0 && this.invulnTimer <= 0) {
        const dx = proj.x - this.birdX;
        const dy = proj.y - this.birdY;
        if (dx * dx + dy * dy <= 16 * 16) {
          this.arenaProjectiles.splice(i, 1);
          this.arenaLives = Math.max(0, this.arenaLives - 1);
          this.invulnTimer = 1.25;
          if (this.graphics.screenShake) {
            this.shakeTimer = 0.22;
            this.shakeIntensity = 6;
            this.flashAlpha = 0.45;
          }
          this.flashColor = '#fb7185';
          arcadeAudio.hit();
          this.emitParticles(this.birdX, this.birdY, '#fb7185', 14, 150);
          this.addFloatingText(this.birdX, this.birdY - 22, '-1 ♥', '#fda4af');
          this.emitHud(true);
          continue;
        }
      }

      // Hit enemy bots (or visual feedback on enemy players)
      let hitEnemy = false;
      for (const r of this.rivals.values()) {
        if (!r.alive || (r.lives ?? ARENA_MAX_LIVES) <= 0) continue;
        const pos = rivalPositions.get(r.id);
        if (!pos || pos.team === proj.team) continue;
        const dx = proj.x - pos.x;
        const dy = proj.y - pos.y;
        if (dx * dx + dy * dy <= 16 * 16) {
          hitEnemy = true;
          this.emitParticles(pos.x, pos.y, pos.team === 'blue' ? '#38bdf8' : '#fb7185', 10, 125);
          if (proj.fromLocal) {
            this.arenaHitsLanded += 1;
            this.score += 1;
            arcadeAudio.score();
          }
          if (r.isBot) {
            const nextLives = Math.max(0, (r.lives ?? ARENA_MAX_LIVES) - 1);
            r.lives = nextLives;
            if (nextLives <= 0) r.alive = false;
            this.callbacks.onArenaBotHit?.(r.id);
          }
          break;
        }
      }
      if (hitEnemy) {
        this.arenaProjectiles.splice(i, 1);
      }
    }

    // 4. Evaluate team survival victory / defeat
    const counts = this.getArenaTeamCounts();
    if (counts.blueAlive === 0 || counts.redAlive === 0 || (this.partyVariant === 'arena' && this.partyTimeLeft <= 0)) {
      if (counts.blueAlive === 0 && counts.redAlive > 0) {
        this.arenaWinnerTeam = 'red';
      } else if (counts.redAlive === 0 && counts.blueAlive > 0) {
        this.arenaWinnerTeam = 'blue';
      } else {
        this.arenaWinnerTeam = counts.blueAlive >= counts.redAlive ? 'blue' : 'red';
      }
      this.partyWinnerFlag = this.arenaWinnerTeam === this.arenaTeam;
      this.gameState = 'GAME_OVER';
      this.deathFallDone = true;
      this.birdVy = 0;
      arcadeAudio.raceFinish();
      this.emitHud(true);
      this.finalizeGameOver();
    }
  }

  private getArenaTeamCounts(): { blueAlive: number; blueTotal: number; redAlive: number; redTotal: number } {
    let blueAlive = this.arenaTeam === 'blue' && this.arenaLives > 0 ? 1 : 0;
    let blueTotal = this.arenaTeam === 'blue' ? 1 : 0;
    let redAlive = this.arenaTeam === 'red' && this.arenaLives > 0 ? 1 : 0;
    let redTotal = this.arenaTeam === 'red' ? 1 : 0;
    for (const r of this.rivals.values()) {
      const t: ArenaTeam = r.team === 'red' || r.team === 'blue' ? r.team : this.arenaTeam === 'blue' ? 'red' : 'blue';
      const isAlive = r.alive && (r.lives ?? ARENA_MAX_LIVES) > 0;
      if (t === 'blue') {
        blueTotal++;
        if (isAlive) blueAlive++;
      } else {
        redTotal++;
        if (isAlive) redAlive++;
      }
    }
    return { blueAlive, blueTotal, redAlive, redTotal };
  }

  private damageBossPlayer() {
    if (this.invulnTimer > 0 || this.gameState === 'GAME_OVER') return;
    this.bossPlayerHearts = Math.max(0, this.bossPlayerHearts - 1);
    this.invulnTimer = 1.65;
    if (this.graphics.screenShake) {
      this.shakeTimer = 0.25;
      this.shakeIntensity = 7;
      this.flashAlpha = 0.48;
    }
    this.flashColor = '#fb7185';
    arcadeAudio.hit();
    this.emitParticles(this.birdX, this.birdY, '#fb7185', 14, 145);
    if (this.bossPlayerHearts <= 0) {
      this.bossVictory = false;
      this.gameState = 'GAME_OVER';
      this.hitPauseTimer = 0.08;
      this.birdVy = -110;
      arcadeAudio.die();
      this.emitHud(true);
    } else {
      this.emitHud(true);
    }
  }

  private handleBossDefeated() {
    this.bossTotalDefeated += 1;
    this.bossProjectiles = [];
    this.bossPillars = [];
    this.bossEscorts = [];
    this.bossAttackPhase = 'cooldown';
    this.bossCooldownTimer = BOSS_POST_ATTACK_COOLDOWN;
    this.bossTelegraphTimer = 0;
    this.bossAttackBeamTimer = 0;
    this.bossTelegraphLanes = [];
    this.bossLastPattern = null;
    this.powerUps = [];
    this.coins += this.bossDef?.rewardCoins ?? 20;
    arcadeAudio.bossDefeat();
    this.emitParticles(this.bossX, this.bossY, '#fde047', 26, 195);
    this.emitParticles(this.bossX, this.bossY, '#f97316', 18, 155);

    if (this.bossRush && this.bossWorld < 10) {
      // Smooth continuous transition to next zone + recover 1 heart (max 3)
      const prevMap = this.bossDef?.mapId ?? this.mapId;
      const nextDef = getBossDef(this.bossWorld + 1);
      this.bossPlayerHearts = Math.min(BOSS_PLAYER_MAX_HEARTS, this.bossPlayerHearts + 1);
      this.bossTransitionFromMap = prevMap;
      this.bossTransitionToMap = nextDef.mapId;
      this.bossTransitionTimer = 2.2;
      this.invulnTimer = Math.max(this.invulnTimer, 2.4);
      const t = TRANSLATIONS[this.language];
      this.addFloatingText(this.birdX + 80, PLAY_HEIGHT * 0.36, t.bossRushHeartUp, '#4ade80');
      this.emitHud(true);
      return;
    }

    this.bossVictory = true;
    this.gameState = 'GAME_OVER';
    this.deathFallDone = true;
    this.birdVy = 0;
    arcadeAudio.newRecord();
    this.emitHud(true);
    this.finalizeGameOver();
  }

  private updateBossArena(dt: number, _worldSpeed: number) {
    const def = this.bossDef;
    if (!def) return;
    if (this.bossHurtFlash > 0) this.bossHurtFlash = Math.max(0, this.bossHurtFlash - dt);

    // Handle smooth Boss Rush transition between zones
    if (this.bossTransitionTimer > 0) {
      this.bossTransitionTimer = Math.max(0, this.bossTransitionTimer - dt);
      // Slide defeated boss off right
      this.bossX += 140 * dt;
      if (this.bossTransitionTimer === 0) {
        const nextDef = getBossDef(this.bossWorld + 1);
        this.bossWorld = nextDef.world;
        this.bossDef = nextDef;
        this.mapId = nextDef.mapId;
        this.bossMaxHp = nextDef.maxHp;
        this.bossHp = nextDef.maxHp;
        this.bossX = this.width + 96;
        this.bossY = PLAY_HEIGHT * 0.42;
        this.bossAttackPhase = 'cooldown';
        this.bossCooldownTimer = BOSS_POST_ATTACK_COOLDOWN;
        this.bossTelegraphTimer = 0;
        this.bossTelegraphTotal = nextDef.telegraphDuration;
        this.bossAttackBeamTimer = 0;
        this.bossTelegraphLanes = [];
        this.bossLastPattern = null;
        this.bossLaserSpawnTimer = 2.0;
        this.bossPillarSpawnTimer = 2.4;
        this.spawnBossEscorts(nextDef.world);
        this.emitHud(true);
      }
      return;
    }

    // Smooth entry & vertical hovering (larger presence in widescreen & classic)
    const isWideArena = this.width >= 520;
    const targetBossX = isWideArena
      ? this.width - 134 + Math.sin(this.elapsed * 0.9) * 26
      : Math.max(this.birdX + 165, this.width - 80);
    this.bossX = lerp(this.bossX, targetBossX, 1 - Math.exp(-3.8 * dt));
    this.bossTargetY =
      PLAY_HEIGHT * 0.42 + Math.sin(this.elapsed * (1.2 + def.world * 0.08)) * 96;
    this.bossY = lerp(this.bossY, this.bossTargetY, 1 - Math.exp(-3.2 * dt));

    // Update orbiting escort drones
    for (const esc of this.bossEscorts) {
      if (esc.stunTimer > 0) {
        esc.stunTimer = Math.max(0, esc.stunTimer - dt);
      }
      esc.orbitAngle += dt * (esc.stunTimer > 0 ? 0.5 : 1.15 + def.world * 0.04);
      const tx = this.bossX - (isWideArena ? 95 : 58) + Math.cos(esc.orbitAngle) * esc.orbitRx;
      const ty = this.bossY + Math.sin(esc.orbitAngle * 1.1) * esc.orbitRy;
      esc.x = lerp(esc.x, Math.max(this.birdX + 110, tx), 1 - Math.exp(-4.0 * dt));
      esc.y = lerp(esc.y, Math.max(58, Math.min(PLAY_HEIGHT - 68, ty)), 1 - Math.exp(-4.0 * dt));
      if (esc.stunTimer <= 0) {
        esc.fireCooldown -= dt;
        if (esc.fireCooldown <= 0) {
          esc.fireCooldown = Math.max(3.1, 5.2 - def.world * 0.16) + Math.random() * 1.4;
          const dx = this.birdX - esc.x;
          const dy = this.birdY - esc.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const es = Math.min(185, def.projectileSpeed * 0.72);
          this.bossProjectiles.push({
            x: esc.x - 10,
            y: esc.y,
            baseY: esc.y,
            vx: (dx / d) * es,
            vy: Math.max(-55, Math.min(55, (dy / d) * es)),
            r: 7,
            color: def.accentColor,
            core: '#ffffff',
            age: 0,
          });
        }
      }
    }

    // Moving zone-themed pillars to keep both classic & widescreen arenas lively
    this.bossPillarSpawnTimer -= dt;
    if (this.bossPillarSpawnTimer <= 0) {
      this.bossPillarSpawnTimer = isWideArena
        ? Math.max(2.3, 3.35 - def.world * 0.08)
        : Math.max(2.8, 4.1 - def.world * 0.08);
      const gapHeight = Math.max(132, 162 - def.world * 2.5);
      const minGapY = 66 + gapHeight / 2;
      const maxGapY = PLAY_HEIGHT - 62 - gapHeight / 2;
      const baseGapY = minGapY + Math.random() * Math.max(20, maxGapY - minGapY);
      this.bossPillars.push({
        x: Math.max(this.width + 40, this.bossX - 55),
        width: 34,
        baseGapY,
        gapY: baseGapY,
        gapHeight,
        moveAmp: 22 + Math.min(26, def.world * 2.2),
        moveSpeed: 1.3 + def.world * 0.08,
        phase: Math.random() * Math.PI * 2,
        passed: false,
      });
    }
    const pillarSpeed = Math.max(115, 138 + def.world * 4);
    for (let i = this.bossPillars.length - 1; i >= 0; i--) {
      const pil = this.bossPillars[i];
      pil.x -= pillarSpeed * dt;
      pil.phase += dt * pil.moveSpeed;
      pil.gapY = Math.max(
        56 + pil.gapHeight / 2,
        Math.min(PLAY_HEIGHT - 48 - pil.gapHeight / 2, pil.baseGapY + Math.sin(pil.phase) * pil.moveAmp),
      );
      if (!pil.passed && pil.x + pil.width < this.birdX) {
        pil.passed = true;
        this.score += 1;
      }
      if (this.invulnTimer <= 0) {
        const halfGap = pil.gapHeight / 2;
        const hitX =
          this.birdX + BIRD_RADIUS_X - 4 > pil.x &&
          this.birdX - BIRD_RADIUS_X + 4 < pil.x + pil.width;
        const hitY =
          this.birdY - BIRD_RADIUS_Y + 4 < pil.gapY - halfGap ||
          this.birdY + BIRD_RADIUS_Y - 4 > pil.gapY + halfGap;
        if (hitX && hitY) {
          if (this.shieldStack.length > 0) this.triggerShieldBreak();
          else {
            this.damageBossPlayer();
            if (this.gameState === 'GAME_OVER') return;
          }
        }
      }
      if (pil.x + pil.width < -24) {
        this.bossPillars.splice(i, 1);
      }
    }

    // Periodic Laser item spawns so player can strike the boss
    this.bossLaserSpawnTimer -= dt;
    if (this.bossLaserSpawnTimer <= 0) {
      this.bossLaserSpawnTimer = def.laserSpawnInterval;
      const py = 86 + Math.random() * (PLAY_HEIGHT - 180);
      this.powerUps.push({
        x: this.width + 20,
        y: py,
        baseY: py,
        type: 'laser',
        collected: false,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Occasional shield pickup when below max hearts
    this.bossShieldSpawnTimer -= dt;
    if (this.bossShieldSpawnTimer <= 0) {
      this.bossShieldSpawnTimer = 11.5;
      if (this.bossPlayerHearts < BOSS_PLAYER_MAX_HEARTS && this.shieldStack.length === 0) {
        const py = 96 + Math.random() * (PLAY_HEIGHT - 190);
        this.powerUps.push({
          x: this.width + 20,
          y: py,
          baseY: py,
          type: 'shield',
          collected: false,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    // Anti-stack attack state machine: cooldown (1.8s after clear) -> telegraph -> attacking
    const enraged = this.bossHp <= Math.ceil(this.bossMaxHp * 0.5);
    if (this.bossAttackBeamTimer > 0) {
      this.bossAttackBeamTimer = Math.max(0, this.bossAttackBeamTimer - dt);
    }

    if (this.bossAttackPhase === 'telegraph') {
      this.bossTelegraphTimer = Math.max(0, this.bossTelegraphTimer - dt);
      if (this.bossTelegraphTimer === 0) {
        this.executeBossAttack(def, enraged);
        this.bossAttackBeamTimer =
          this.bossActivePattern === 'lanes_beam'
            ? 0.46
            : this.bossActivePattern === 'sweeping_laser'
              ? 0.52
              : 0;
        this.bossAttackPhase = 'attacking';
      }
    } else if (this.bossAttackPhase === 'attacking') {
      if (this.bossProjectiles.length === 0 && this.bossAttackBeamTimer <= 0) {
        this.bossAttackPhase = 'cooldown';
        this.bossCooldownTimer = BOSS_POST_ATTACK_COOLDOWN;
        this.bossTelegraphLanes = [];
      }
    } else {
      this.bossCooldownTimer -= dt;
      if (this.bossCooldownTimer <= 0) {
        const pool =
          def.patterns.length > 1 && this.bossLastPattern
            ? def.patterns.filter((p) => p !== this.bossLastPattern)
            : def.patterns;
        const pat = pool[Math.floor(Math.random() * pool.length)];
        this.bossLastPattern = pat;
        this.bossActivePattern = pat;
        this.bossTelegraphTotal = enraged
          ? Math.max(0.84, def.telegraphDuration * 0.92)
          : def.telegraphDuration;
        this.bossTelegraphTimer = this.bossTelegraphTotal;
        this.bossAttackPhase = 'telegraph';

        // Precompute exact lanes so visual guide lines match incoming projectiles/beams
        if (pat === 'lanes_beam') {
          const allLanes = [82, 174, 268, 358];
          const chosenIdx = Math.floor(Math.random() * allLanes.length);
          this.bossTelegraphLanes = [
            allLanes[chosenIdx],
            allLanes[(chosenIdx + 2) % allLanes.length],
          ];
        } else if (pat === 'sweeping_laser') {
          const topSweep = Math.random() < 0.5;
          this.bossTelegraphLanes = topSweep ? [92, 152, 212] : [228, 288, 348];
        } else if (pat === 'cross_barrage') {
          this.bossTelegraphLanes = [92, 336];
        } else if (pat === 'volley') {
          this.bossVolleySafeSlot = Math.floor(Math.random() * 4);
          const heights = [76, 168, 260, 350];
          this.bossTelegraphLanes = heights.filter((_, idx) => idx !== this.bossVolleySafeSlot);
        } else if (pat === 'wave_orbs') {
          const count = def.world >= 6 || enraged ? 3 : 2;
          this.bossTelegraphLanes = Array.from({ length: count }, (_, i) => 110 + i * 115);
        } else {
          this.bossTelegraphLanes = [Math.max(76, Math.min(PLAY_HEIGHT - 86, this.bossY))];
        }
      }
    }

    // Update projectiles & player collision
    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const pr = this.bossProjectiles[i];
      pr.age += dt;
      pr.x += pr.vx * dt;
      if (pr.waveAmp && pr.waveFreq) {
        pr.y = pr.baseY + Math.sin(pr.age * pr.waveFreq) * pr.waveAmp;
      } else {
        pr.y += pr.vy * dt;
      }
      const dist = Math.hypot(pr.x - this.birdX, pr.y - this.birdY);
      if (this.invulnTimer <= 0 && dist < pr.r + BIRD_RADIUS_X - 2) {
        this.bossProjectiles.splice(i, 1);
        if (this.shieldStack.length > 0) {
          this.triggerShieldBreak();
        } else {
          this.damageBossPlayer();
          if (this.gameState === 'GAME_OVER') return;
        }
        continue;
      }
      if (pr.x < -30 || pr.y < -40 || pr.y > PLAY_HEIGHT + 40) {
        this.bossProjectiles.splice(i, 1);
      }
    }
  }

  private executeBossAttack(def: BossDef, enraged = false) {
    const pat = this.bossActivePattern;
    const spd = def.projectileSpeed * (enraged ? 1.12 : 1);
    const pColor = enraged ? '#fb7185' : def.eyeColor;
    const core = '#ffffff';

    if (pat === 'lanes_beam') {
      for (const ly of this.bossTelegraphLanes) {
        this.activeBeams.push({
          x1: this.bossX - 20,
          y1: ly,
          x2: -10,
          y2: ly,
          color: pColor,
          coreColor: core,
          width: 12,
          life: 0.44,
          maxLife: 0.44,
        });
        if (this.invulnTimer <= 0 && Math.abs(this.birdY - ly) < 16) {
          if (this.shieldStack.length > 0) this.triggerShieldBreak();
          else this.damageBossPlayer();
        }
      }
      arcadeAudio.laserFire();
      return;
    }

    if (pat === 'sweeping_laser') {
      // Three-band beam sweep leaving an unmistakable safe half of the arena
      this.bossTelegraphLanes.forEach((ly, i) => {
        this.activeBeams.push({
          x1: this.bossX - 22,
          y1: ly,
          x2: -10,
          y2: ly + (i - 1) * 14,
          color: '#38bdf8',
          coreColor: '#ffffff',
          width: 10,
          life: 0.5,
          maxLife: 0.5,
        });
        if (this.invulnTimer <= 0 && Math.abs(this.birdY - ly) < 18) {
          if (this.shieldStack.length > 0) this.triggerShieldBreak();
          else this.damageBossPlayer();
        }
      });
      arcadeAudio.laserFire();
      return;
    }

    if (pat === 'spiral_ring') {
      const count = enraged ? 6 : 5;
      for (let i = 0; i < count; i++) {
        const ang = -0.52 + (i / (count - 1)) * 1.04;
        this.bossProjectiles.push({
          x: this.bossX - 24,
          y: this.bossY,
          baseY: this.bossY,
          vx: -Math.cos(ang) * spd * 0.88,
          vy: Math.sin(ang) * spd * 0.82,
          r: 9,
          color: def.glowColor,
          core,
          waveAmp: 24,
          waveFreq: 4.5,
          age: i * 0.25,
        });
      }
      return;
    }

    if (pat === 'cross_barrage') {
      const lanes = [92, 336];
      const shots = enraged ? 3 : 2;
      lanes.forEach((ly, li) => {
        for (let s = 0; s < shots; s++) {
          this.bossProjectiles.push({
            x: this.bossX - 20 + s * 68,
            y: ly,
            baseY: ly,
            vx: -spd * 0.96,
            vy: li === 0 ? 18 : -18,
            r: 10,
            color: pColor,
            core,
            age: 0,
          });
        }
      });
      return;
    }

    if (pat === 'volley') {
      const safeSlot = this.bossVolleySafeSlot;
      const heights = [76, 168, 260, 350];
      heights.forEach((hy, idx) => {
        if (idx === safeSlot) return;
        this.bossProjectiles.push({
          x: this.bossX - 28,
          y: hy,
          baseY: hy,
          vx: -spd,
          vy: 0,
          r: 10,
          color: pColor,
          core,
          age: 0,
        });
      });
      return;
    }

    if (pat === 'wave_orbs') {
      const count = def.world >= 6 || enraged ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const y0 = 110 + i * 115;
        this.bossProjectiles.push({
          x: this.bossX - 26,
          y: y0,
          baseY: y0,
          vx: -spd * 0.92,
          vy: 0,
          r: 11,
          color: pColor,
          core,
          waveAmp: 46,
          waveFreq: 3.6,
          age: i * 0.6,
        });
      }
      return;
    }

    // burst_spread
    const spreadAngles = def.world >= 7 || enraged ? [-0.38, -0.14, 0.14, 0.38] : [-0.32, 0, 0.32];
    for (const ang of spreadAngles) {
      this.bossProjectiles.push({
        x: this.bossX - 24,
        y: this.bossY,
        baseY: this.bossY,
        vx: -Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 9,
        color: pColor,
        core,
        age: 0,
      });
    }
  }

  private getBossAttackColor(pat: BossAttackKind): { main: string; light: string } {
    switch (pat) {
      case 'lanes_beam':
        return { main: '#f43f5e', light: '#fecdd3' };
      case 'sweeping_laser':
        return { main: '#38bdf8', light: '#e0f2fe' };
      case 'volley':
        return { main: '#f59e0b', light: '#fde68a' };
      case 'burst_spread':
        return { main: '#fb923c', light: '#fed7aa' };
      case 'wave_orbs':
        return { main: '#a855f7', light: '#e9d5ff' };
      case 'spiral_ring':
        return { main: '#2dd4bf', light: '#ccfbf1' };
      case 'cross_barrage':
        return { main: '#fb7185', light: '#ffe4e6' };
    }
  }

  private drawBossTelegraphGuides(
    ctx: CanvasRenderingContext2D,
    bossPixelSize: number,
    world: number,
  ) {
    const pat = this.bossActivePattern;
    const { main, light } = this.getBossAttackColor(pat);
    const ratio = Math.max(0, Math.min(1, this.bossTelegraphTimer / Math.max(0.01, this.bossTelegraphTotal)));
    const urgency = 1 - ratio;
    const blink = Math.floor(this.elapsed * (10 + urgency * 14)) % 2 === 0;
    const strokeCol = blink ? main : light;
    const originX = this.bossX - bossPixelSize * 5;
    const enraged = this.bossHp <= Math.ceil(this.bossMaxHp * 0.5);

    ctx.save();
    if (pat === 'lanes_beam') {
      for (const ly of this.bossTelegraphLanes) {
        ctx.fillStyle = main;
        ctx.globalAlpha = 0.14 + urgency * 0.16;
        ctx.fillRect(0, ly - 10, Math.max(0, originX), 20);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 6]);
        ctx.beginPath();
        ctx.moveTo(originX, ly);
        ctx.lineTo(0, ly);
        ctx.stroke();
        // Left edge chevron warning marker
        ctx.setLineDash([]);
        ctx.fillStyle = blink ? '#fde047' : main;
        ctx.fillRect(6, ly - 7, 12, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(10, ly - 4, 4, 5);
        ctx.fillRect(10, ly + 2, 4, 2);
      }
    } else if (pat === 'sweeping_laser' && this.bossTelegraphLanes.length >= 3) {
      const topY = this.bossTelegraphLanes[0] - 16;
      const botY = this.bossTelegraphLanes[this.bossTelegraphLanes.length - 1] + 16;
      ctx.fillStyle = main;
      ctx.globalAlpha = 0.12 + urgency * 0.14;
      ctx.fillRect(0, topY, Math.max(0, originX), botY - topY);
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      for (const ly of this.bossTelegraphLanes) {
        ctx.beginPath();
        ctx.moveTo(originX, ly);
        ctx.lineTo(0, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // Border lines on danger band edges
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, topY);
      ctx.lineTo(originX, topY);
      ctx.moveTo(0, botY);
      ctx.lineTo(originX, botY);
      ctx.stroke();
    } else if (pat === 'volley') {
      const allHeights = [76, 168, 260, 350];
      const safeY = allHeights[this.bossVolleySafeSlot] ?? 168;
      // Subtle safe corridor indicator
      ctx.fillStyle = '#4ade80';
      ctx.globalAlpha = 0.08 + (blink ? 0.05 : 0);
      ctx.fillRect(0, safeY - 18, Math.max(0, originX), 36);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 8]);
      for (const ly of this.bossTelegraphLanes) {
        ctx.beginPath();
        ctx.moveTo(originX, ly);
        ctx.lineTo(0, ly);
        ctx.stroke();
        // Arrowhead near boss pointing left
        ctx.setLineDash([]);
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.moveTo(originX - 10, ly);
        ctx.lineTo(originX - 1, ly - 5);
        ctx.lineTo(originX - 1, ly + 5);
        ctx.closePath();
        ctx.fill();
        ctx.setLineDash([10, 8]);
      }
    } else if (pat === 'cross_barrage') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      this.bossTelegraphLanes.forEach((ly, li) => {
        const drift = li === 0 ? 34 : -34;
        ctx.beginPath();
        ctx.moveTo(originX, ly);
        ctx.lineTo(0, ly + drift);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = strokeCol;
        ctx.fillRect(originX - 6, ly - 5, 6, 10);
        ctx.setLineDash([8, 6]);
      });
    } else if (pat === 'wave_orbs') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      for (const y0 of this.bossTelegraphLanes) {
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const px = originX - (originX * s) / steps;
          const tWave = (originX - px) * 0.025 + this.elapsed * 3.5;
          const py = y0 + Math.sin(tWave) * 32;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (pat === 'spiral_ring') {
      const count = enraged ? 6 : 5;
      const len = Math.min(originX, 240);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      for (let i = 0; i < count; i++) {
        const ang = -0.52 + (i / (count - 1)) * 1.04;
        ctx.beginPath();
        ctx.moveTo(this.bossX - 24, this.bossY);
        ctx.lineTo(
          this.bossX - 24 - Math.cos(ang) * len,
          this.bossY + Math.sin(ang) * len,
        );
        ctx.stroke();
      }
    } else {
      // burst_spread
      const spreadAngles = world >= 7 || enraged ? [-0.38, -0.14, 0.14, 0.38] : [-0.32, 0, 0.32];
      const len = Math.min(originX, 260);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 6]);
      for (const ang of spreadAngles) {
        ctx.beginPath();
        ctx.moveTo(this.bossX - 24, this.bossY);
        ctx.lineTo(
          this.bossX - 24 - Math.cos(ang) * len,
          this.bossY + Math.sin(ang) * len,
        );
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawBossTelegraphCard(ctx: CanvasRenderingContext2D, bossPixelSize: number) {
    const pat = this.bossActivePattern;
    const t = TRANSLATIONS[this.language];
    const label = t.bossAttackNames[pat];
    const { main, light } = this.getBossAttackColor(pat);
    const ratio = Math.max(0, Math.min(1, this.bossTelegraphTimer / Math.max(0.01, this.bossTelegraphTotal)));
    const pulse = ratio < 0.32 && Math.floor(this.elapsed * 18) % 2 === 0;

    ctx.save();
    ctx.font = 'bold 7px "Press Start 2P", monospace';
    const textW = Math.ceil(ctx.measureText(label).width);
    const iconBox = 18;
    const padX = 7;
    const cardW = Math.max(92, padX * 2 + iconBox + 6 + textW);
    const cardH = 29;
    const rawX = this.bossX - cardW / 2;
    const cardX = Math.round(Math.max(8, Math.min(this.width - cardW - 8, rawX)));
    const minTop = Math.max(58, -this.viewOffsetY + 58);
    const rawY = this.bossY - bossPixelSize * 7 - cardH - 12;
    const cardY = Math.round(Math.max(minTop, Math.min(PLAY_HEIGHT - cardH - 40, rawY)));

    // Translucent dark arcade frame
    ctx.fillStyle = 'rgba(11, 18, 32, 0.92)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = pulse ? '#fde047' : main;
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    // Icon badge
    const ix = cardX + padX;
    const iy = cardY + 5;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(ix, iy, iconBox, 14);
    ctx.strokeStyle = main;
    ctx.lineWidth = 1;
    ctx.strokeRect(ix, iy, iconBox, 14);

    // Minimal crisp icon per pattern
    ctx.fillStyle = pulse ? '#ffffff' : light;
    if (pat === 'lanes_beam') {
      ctx.fillRect(ix + 2, iy + 3, 14, 2);
      ctx.fillRect(ix + 2, iy + 9, 14, 2);
    } else if (pat === 'sweeping_laser') {
      ctx.fillRect(ix + 2, iy + 2, 14, 2);
      ctx.fillRect(ix + 2, iy + 6, 14, 2);
      ctx.fillRect(ix + 2, iy + 10, 14, 2);
    } else if (pat === 'volley') {
      ctx.fillRect(ix + 3, iy + 2, 4, 3);
      ctx.fillRect(ix + 7, iy + 6, 4, 3);
      ctx.fillRect(ix + 11, iy + 10, 4, 3);
    } else if (pat === 'cross_barrage') {
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ix + 3, iy + 3);
      ctx.lineTo(ix + 15, iy + 11);
      ctx.moveTo(ix + 3, iy + 11);
      ctx.lineTo(ix + 15, iy + 3);
      ctx.stroke();
    } else if (pat === 'wave_orbs') {
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ix + 2, iy + 7);
      ctx.quadraticCurveTo(ix + 6, iy + 1, ix + 9, iy + 7);
      ctx.quadraticCurveTo(ix + 12, iy + 13, ix + 16, iy + 7);
      ctx.stroke();
    } else if (pat === 'spiral_ring') {
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ix + 9, iy + 7, 4.5, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillRect(ix + 8, iy + 6, 2, 2);
    } else {
      // burst_spread fan
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ix + 15, iy + 7);
      ctx.lineTo(ix + 3, iy + 2);
      ctx.moveTo(ix + 15, iy + 7);
      ctx.lineTo(ix + 3, iy + 7);
      ctx.moveTo(ix + 15, iy + 7);
      ctx.lineTo(ix + 3, iy + 12);
      ctx.stroke();
    }

    // Attack name text
    ctx.fillStyle = pulse ? '#fde047' : '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, ix + iconBox + 6, cardY + 12);

    // Draining charge progress bar at bottom of card
    const barX = cardX + padX;
    const barY = cardY + cardH - 7;
    const barW = cardW - padX * 2;
    const barH = 4;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = pulse ? '#fde047' : main;
    ctx.fillRect(barX, barY, Math.max(2, Math.round(barW * ratio)), barH);

    ctx.restore();
  }

  private updatePowerUpsAndRivals(dt: number, worldSpeed: number) {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const item = this.powerUps[i];
      if (item.collected) {
        this.powerUps.splice(i, 1);
        continue;
      }
      item.x -= worldSpeed * dt;
      item.phase += dt * 4.5;
      item.y = item.baseY + Math.sin(item.phase) * 7;

      const dist = Math.hypot(this.birdX - item.x, this.birdY - item.y);
      if (dist <= BIRD_RADIUS_X + POWERUP_RADIUS + 4) {
        const t = TRANSLATIONS[this.language];
        item.collected = true;
        arcadeAudio.powerUp(item.type);
        if (item.type === 'shield') {
          if (!this.shieldStack.includes('normal') && this.shieldStack.length < MAX_SHIELD_CHARGES) {
            this.shieldStack.push('normal');
          }
          this.emitParticles(item.x, item.y, '#38bdf8', 12, 115);
          this.addFloatingText(
            item.x,
            item.y - 14,
            this.shieldStack.length >= 2 ? t.floatShieldStack : t.shield.toUpperCase(),
            '#7dd3fc',
          );
        } else if (item.type === 'snowball') {
          if (this.shieldStack.length < MAX_SHIELD_CHARGES) {
            this.shieldStack.push('snow');
            this.emitParticles(item.x, item.y, '#f0f9ff', 14, 125);
            this.addFloatingText(
              item.x,
              item.y - 14,
              this.shieldStack.length >= 2 ? t.floatShieldStack : t.floatSnowShield,
              '#f0f9ff',
            );
          } else {
            this.emitParticles(item.x, item.y, '#bae6fd', 10, 100);
            this.addFloatingText(item.x, item.y - 14, t.floatMax, '#e0f2fe');
          }
        } else if (item.type === 'magnet') {
          this.magnetTime = MAGNET_DURATION;
          this.emitParticles(item.x, item.y, '#c084fc', 12, 115);
          this.addFloatingText(item.x, item.y - 14, t.magnet.toUpperCase(), '#d8b4fe');
        } else if (item.type === 'slowmo') {
          this.slowmoTime = SLOWMO_DURATION;
          this.emitParticles(item.x, item.y, '#34d399', 12, 115);
          this.addFloatingText(item.x, item.y - 14, t.slowmo.toUpperCase(), '#6ee7b7');
        } else if (item.type === 'turbo') {
          this.turboTime = TURBO_DURATION;
          arcadeAudio.turboBoost();
          this.emitParticles(item.x, item.y, '#fb923c', 16, 150);
          this.addFloatingText(item.x, item.y - 14, `${t.itemTurbo.toUpperCase()}!`, '#fdba74');
        } else if (item.type === 'laser') {
          this.firePlayerLaserAuto();
        }
        this.adventurePowerups++;
        this.callbacks.onPowerUpCollect?.(item.type, this.shieldStack.length);
        this.emitHud(true);
      } else if (item.x < -32) {
        this.powerUps.splice(i, 1);
      }
    }

    // Smooth rival interpolation + item steal collision check
    if (this.rivals.size > 0) {
      const interp = 1 - Math.exp(-14 * dt);
      const nowMs = performance.now();
      for (const r of this.rivals.values()) {
        r.y = lerp(r.y, r.targetY, interp);
        r.angle = lerp(r.angle, r.targetAngle, interp);
        if (r.alive && r.activePowerUp && this.mpMode !== 'race') {
          const rx = this.birdX + r.xOffset;
          const dist = Math.hypot(rx - this.birdX, r.y - this.birdY);
          if (dist < 32) {
            const blockedUntil = this.stealReqCooldowns.get(r.id) ?? 0;
            if (nowMs >= blockedUntil) {
              this.stealReqCooldowns.set(r.id, nowMs + 1200);
              this.callbacks.onStealRequest?.(r.id, r.activePowerUp);
            }
          }
        }
      }
      this.lanSyncTimer += dt;
      if (this.lanSyncTimer >= 0.065) {
        this.lanSyncTimer = 0;
        this.callbacks.onLocalStateTick?.({
          y: this.birdY,
          vy: this.birdVy,
          angle: this.birdAngle,
          score: this.score,
          alive: true,
          activePowerUp: this.getActiveLanPowerUp(),
          ...(this.mpMode === 'battle' ? { lives: this.battleLives } : {}),
          ...(this.mpMode === 'arena' ? { lives: this.arenaLives, team: this.arenaTeam } : {}),
          ...(this.mpMode === 'race'
            ? {
                raceProgress: this.getRaceTotalProgress(),
                raceLap: this.raceLap,
                raceFinished: this.raceFinished,
                raceFinishMs: this.raceFinishMs,
              }
            : {}),
        });
      }
    }
  }

  private emitHud(force: boolean) {
    const magnetDisplay = Math.ceil(this.magnetTime * 10) / 10;
    const slowmoDisplay = Math.ceil(this.slowmoTime * 10) / 10;
    const turboDisplay = Math.ceil(this.turboTime * 10) / 10;
    const laserSlowDisplay = Math.ceil(this.laserSlowTime * 10) / 10;
    const timePhase = this.getTimePhase().phase;
    const speedLevel = this.getSpeedLevel() + 1;
    const shieldCharges = this.shieldStack.length;
    const shieldKind = this.getShieldKind();
    const adv = this.adventureLevel;
    const advDist = adv ? Math.min(adv.targetDistance, Math.floor(this.adventureDistance)) : 0;
    const advGoalCur = adv ? this.getAdventureGoalCurrent() : 0;
    const battleRespawnSec = this.battleRespawnTimer > 0 ? Math.ceil(this.battleRespawnTimer) : 0;
    const battleKey = this.mpMode === 'battle' ? `b:${this.battleLives}:${battleRespawnSec}` : '';
    const arenaCounts = this.mpMode === 'arena' ? this.getArenaTeamCounts() : null;
    const arenaKey =
      this.mpMode === 'arena' && arenaCounts
        ? `a:${this.arenaTeam}:${this.arenaLives}:${arenaCounts.blueAlive}:${arenaCounts.redAlive}:${this.arenaHitsLanded}`
        : '';
    const partySec = this.partyVariant ? Math.ceil(this.partyTimeLeft) : 0;
    const partyKey = this.partyVariant ? `p:${this.partyVariant}:${partySec}:${this.partyScore}` : '';
    const raceInfo = this.mpMode === 'race' ? this.getRaceRank() : null;
    const raceLegPct = this.mpMode === 'race' ? Math.round((this.raceLapDist / Math.max(1, this.raceTargetDist)) * 100) : 0;
    const raceKey =
      this.mpMode === 'race'
        ? `r:${this.raceLap}:${this.raceDirection}:${Math.round(raceLegPct / 2)}:${this.raceTurnTimer > 0 ? 1 : 0}:${raceInfo?.position}`
        : '';
    const bossKey = this.bossActive
      ? `boss:${this.bossWorld}:${this.bossHp}:${this.bossPlayerHearts}:${this.bossTransitionTimer > 0 ? 1 : 0}`
      : '';
    const key = `${this.gameState}|${this.score}|${this.pipesCleared}|${this.coins}|${this.coinStreak}|${speedLevel}|${timePhase}|${shieldCharges}|${shieldKind}|${magnetDisplay.toFixed(1)}|${slowmoDisplay.toFixed(1)}|${turboDisplay.toFixed(1)}|${laserSlowDisplay.toFixed(1)}|${battleKey}|${arenaKey}|${partyKey}|${raceKey}|${bossKey}|${adv ? `${adv.index}:${Math.floor(advDist / 20)}:${advGoalCur}` : ''}`;
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudChange({
      gameState: this.gameState,
      score: this.score,
      pipesCleared: this.pipesCleared,
      coins: this.coins,
      coinStreak: this.coinStreak,
      speedLevel,
      timePhase,
      activePowerUps: {
        shield: shieldCharges > 0,
        shieldCharges,
        shieldKind,
        magnetTime: this.magnetTime,
        magnetDuration: MAGNET_DURATION,
        slowmoTime: this.slowmoTime,
        slowmoDuration: SLOWMO_DURATION,
        turboTime: this.turboTime,
        turboDuration: TURBO_DURATION,
        laserSlowTime: this.laserSlowTime,
      },
      battle:
        this.mpMode === 'battle'
          ? {
              lives: this.battleLives,
              maxLives: BATTLE_MAX_LIVES,
              respawnCooldown: this.battleRespawnTimer > 0 ? this.battleRespawnTimer : undefined,
            }
          : undefined,
      arena:
        this.mpMode === 'arena' && arenaCounts
          ? {
              team: this.arenaTeam,
              lives: this.arenaLives,
              maxLives: ARENA_MAX_LIVES,
              blueAlive: arenaCounts.blueAlive,
              blueTotal: arenaCounts.blueTotal,
              redAlive: arenaCounts.redAlive,
              redTotal: arenaCounts.redTotal,
              hitsLanded: this.arenaHitsLanded,
            }
          : undefined,
      partyMinigame: this.partyVariant
        ? {
            variant: this.partyVariant,
            timeLeft: this.partyTimeLeft,
            score:
              this.partyVariant === 'coin_rain'
                ? this.coins
                : this.partyVariant === 'pipe_sprint'
                  ? this.pipesCleared
                  : this.score,
          }
        : undefined,
      race:
        this.mpMode === 'race' && raceInfo
          ? {
              lap: Math.min(this.partyVariant === 'race' ? 1 : RACE_TOTAL_LAPS, this.raceLap),
              totalLaps: this.partyVariant === 'race' ? 1 : RACE_TOTAL_LAPS,
              direction: this.raceDirection,
              turning: this.raceTurnTimer > 0,
              legProgress: Math.max(0, Math.min(1, this.raceLapDist / Math.max(1, this.raceTargetDist))),
              position: raceInfo.position,
              totalPlayers: raceInfo.total,
              levelLabel: this.raceLevel ? `${this.raceLevel.world}-${this.raceLevel.stage}` : undefined,
              markers: this.getRaceMarkers(),
            }
          : undefined,
      boss: this.bossActive && this.bossDef
        ? {
            world: this.bossWorld,
            hp: this.bossHp,
            maxHp: this.bossMaxHp,
            playerHearts: this.bossPlayerHearts,
            playerMaxHearts: BOSS_PLAYER_MAX_HEARTS,
            isBossRush: this.bossRush,
            bossesDefeated: this.bossTotalDefeated,
            transitioning: this.bossTransitionTimer > 0,
          }
        : undefined,
      adventureProgress: adv
        ? {
            levelIndex: adv.index,
            world: adv.world,
            stage: adv.stage,
            distance: advDist,
            targetDistance: adv.targetDistance,
            goalType: adv.goalType,
            goalCurrent: advGoalCur,
            goalTarget: adv.goalTarget,
            star2Met: this.coins >= adv.star2Coins,
            star3Met: this.adventureShieldBreaks === 0 && this.coins >= adv.star3Coins,
          }
        : undefined,
    });
  }

  private render() {
    const ctx = this.ctx;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    const skyInfo = this.getTimePhase();
    const mapPalettes = MAP_SKY_PALETTES[this.mapId] || SKY_PALETTES;
    const fromP = mapPalettes[skyInfo.from];
    const toP = mapPalettes[skyInfo.to];

    let skyTop = lerpRGB(fromP.top, toP.top, skyInfo.t);
    let skyMid = lerpRGB(fromP.mid, toP.mid, skyInfo.t);
    let skyHorizon = lerpRGB(fromP.horizon, toP.horizon, skyInfo.t);
    // Apply local mod map sky theme when active (outside Boss Rush transitions)
    if (this.modMapOverride && !this.bossActive) {
      const nightDim = skyInfo.nightFactor * 0.45;
      const darkBase: RGB = { r: 10, g: 14, b: 28 };
      skyTop = lerpRGB(hexToRgbTuple(this.modMapOverride.skyPreviewTop), darkBase, nightDim);
      skyMid = lerpRGB(hexToRgbTuple(this.modMapOverride.horizonColor), darkBase, nightDim);
      skyHorizon = lerpRGB(hexToRgbTuple(this.modMapOverride.skyPreviewBottom), darkBase, nightDim);
    }
    // Smooth biome color cross-fade during Boss Rush zone transitions
    if (this.bossActive && this.bossTransitionTimer > 0) {
      const tr = 1 - Math.max(0, Math.min(1, this.bossTransitionTimer / 2.2));
      const aP = (MAP_SKY_PALETTES[this.bossTransitionFromMap] || SKY_PALETTES).day;
      const bP = (MAP_SKY_PALETTES[this.bossTransitionToMap] || SKY_PALETTES).day;
      skyTop = lerpRGB(aP.top, bP.top, tr);
      skyMid = lerpRGB(aP.mid, bP.mid, tr);
      skyHorizon = lerpRGB(aP.horizon, bP.horizon, tr);
    }

    // Paint extended background before translating into the fixed 540px play world
    ctx.fillStyle = skyTop;
    ctx.fillRect(0, 0, this.width, this.viewHeight);
    ctx.translate(0, this.viewOffsetY);

    if (this.graphics.screenShake && this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(Math.round(sx), Math.round(sy));
    }

    const skyBandTop = -this.viewOffsetY - 8;
    ctx.fillStyle = skyTop;
    ctx.fillRect(-8, skyBandTop, this.width + 16, Math.round(PLAY_HEIGHT * 0.48) - skyBandTop);
    ctx.fillStyle = skyMid;
    ctx.fillRect(-8, Math.round(PLAY_HEIGHT * 0.48), this.width + 16, Math.round(PLAY_HEIGHT * 0.3));
    ctx.fillStyle = skyHorizon;
    ctx.fillRect(-8, Math.round(PLAY_HEIGHT * 0.78), this.width + 16, PLAY_HEIGHT - Math.round(PLAY_HEIGHT * 0.78) + 8);

    // Stars & moon during sunset/night
    const fullBackdrop = this.graphics.backdrop === 'full';
    if (skyInfo.nightFactor > 0.08) {
      for (let i = 0; i < this.stars.length; i++) {
        if (!fullBackdrop && i % 2 === 1) continue;
        const s = this.stars[i];
        if (s.x > this.width) continue;
        const twinkle = fullBackdrop
          ? 0.55 + 0.45 * Math.sin(this.elapsed * 3.1 + s.twinkleOffset)
          : 0.8;
        ctx.fillStyle = `rgba(255, 250, 220, ${(skyInfo.nightFactor * twinkle).toFixed(2)})`;
        ctx.fillRect(s.x, s.y, s.size, s.size);
        if (this.viewOffsetY > 18 && i % 2 === 0) {
          const upperY = -((i * 29 + 13) % Math.max(12, this.viewOffsetY - 6)) - 4;
          ctx.fillRect(s.x, upperY, s.size, s.size);
        }
      }
      const moonX = this.width - 76;
      const moonY = 52 - Math.round(this.viewOffsetY * 0.38);
      const moonAlpha = Math.min(1, skyInfo.nightFactor * 1.15);
      ctx.fillStyle = `rgba(254, 243, 199, ${moonAlpha.toFixed(2)})`;
      ctx.fillRect(moonX, moonY, 26, 26);
      ctx.fillRect(moonX + 4, moonY - 4, 18, 34);
      ctx.fillRect(moonX - 4, moonY + 4, 34, 18);
      ctx.fillStyle = `rgba(253, 230, 138, ${moonAlpha.toFixed(2)})`;
      ctx.fillRect(moonX + 6, moonY + 6, 6, 6);
      ctx.fillRect(moonX + 16, moonY + 14, 5, 5);
    }

    // Parallax clouds
    const cloudColor =
      skyInfo.nightFactor > 0.65
        ? 'rgba(148, 163, 184, 0.25)'
        : skyInfo.nightFactor > 0.2
          ? 'rgba(255, 230, 200, 0.7)'
          : 'rgba(255, 255, 255, 0.92)';
    const cloudShade =
      skyInfo.nightFactor > 0.65
        ? 'rgba(100, 116, 139, 0.18)'
        : 'rgba(203, 213, 225, 0.45)';
    for (let i = 0; i < this.clouds.length; i++) {
      if (!fullBackdrop && i % 2 === 1) continue;
      const c = this.clouds[i];
      if (c.x > this.width + 20) continue;
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      ctx.fillStyle = cloudColor;
      ctx.fillRect(cx, cy + 8, c.w, 12);
      ctx.fillRect(cx + 8, cy, c.w - 16, 10);
      ctx.fillRect(cx + 16, cy - 6, Math.max(12, c.w - 32), 8);
      ctx.fillStyle = cloudShade;
      ctx.fillRect(cx + 2, cy + 16, c.w - 4, 4);
    }

    // Map-specific parallax scenery layers
    const farColor = lerpRGB(fromP.city, toP.city, skyInfo.t);
    const nearColor = lerpRGB(fromP.hill, toP.hill, skyInfo.t);
    this.drawMapBackdrop(ctx, farColor, nearColor, skyInfo.nightFactor, fullBackdrop);

    // Ambient snowfall (Snow / Xmas), embers (Volcano), or bubbles (Ocean)
    if (this.christmasActive || this.mapId === 'snow' || this.mapId === 'volcano' || this.mapId === 'ocean') {
      const snowStep = fullBackdrop ? 1 : 2;
      for (let i = 0; i < this.snowflakes.length; i += snowStep) {
        const f = this.snowflakes[i];
        if (f.x < -4 || f.x > this.width + 4) continue;
        if (this.mapId === 'volcano') {
          ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
          ctx.globalAlpha = Math.min(0.9, f.alpha + 0.2);
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        } else if (this.mapId === 'ocean') {
          ctx.strokeStyle = '#cffafe';
          ctx.globalAlpha = Math.min(0.65, f.alpha);
          ctx.lineWidth = 1;
          ctx.strokeRect(Math.round(f.x), Math.round(f.y), f.size + 1, f.size + 1);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = this.mapId === 'snow' ? Math.min(1, f.alpha + 0.12) : f.alpha;
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Subtle floating leaves in Forest or dust motes in Desert
    if (fullBackdrop && (this.mapId === 'forest' || this.mapId === 'desert')) {
      ctx.fillStyle = this.mapId === 'forest' ? '#86efac' : '#fde68a';
      ctx.globalAlpha = this.mapId === 'forest' ? 0.55 : 0.35;
      for (let i = 0; i < 14; i++) {
        const px =
          ((i * 89 + this.elapsed * (this.mapId === 'desert' ? -52 : -22)) % (this.width + 24) +
            (this.width + 24)) %
            (this.width + 24) -
          12;
        const py =
          this.mapId === 'forest'
            ? (i * 47 + Math.sin(this.elapsed * 1.4 + i) * 18) % (PLAY_HEIGHT - 24)
            : PLAY_HEIGHT - 36 - ((i * 23) % 120) + Math.sin(this.elapsed * 2 + i) * 5;
        ctx.fillRect(Math.round(px), Math.round(py), this.mapId === 'forest' ? 4 : 3, 2);
      }
      ctx.globalAlpha = 1;
    }

    // Mirror gameplay layer cleanly during Race return leg (B -> A)
    const mirrorRace = this.mpMode === 'race' && this.raceDirection === 'BtoA';
    if (mirrorRace) {
      ctx.save();
      ctx.translate(this.width, 0);
      ctx.scale(-1, 1);
    }

    // Adventure Mode / Race checkered finish line arch (moves in exact direction of travel!)
    if (this.adventureLevel || this.mpMode === 'race') {
      const finishDist = this.mpMode === 'race'
        ? this.raceTargetDist - this.raceLapDist
        : this.adventureLevel!.targetDistance - this.adventureDistance;
      const finishX = Math.round(this.birdX + finishDist);
      if (finishX >= -36 && finishX <= this.width + 48) {
        const sq = 10;
        for (let r = 0; r < Math.ceil(PLAY_HEIGHT / sq); r++) {
          for (let c = 0; c < 2; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
            ctx.fillRect(finishX + c * sq, r * sq, sq, sq);
          }
        }
        ctx.fillStyle = '#facc15';
        ctx.fillRect(finishX - 3, 0, 3, PLAY_HEIGHT);
        ctx.fillRect(finishX + 20, 0, 3, PLAY_HEIGHT);
        ctx.fillStyle = mirrorRace ? '#2563eb' : '#dc2626';
        ctx.fillRect(finishX - 10, 16, 40, 16);
        ctx.save();
        ctx.translate(finishX + 10, 28);
        if (mirrorRace) ctx.scale(-1, 1);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(mirrorRace ? 'A' : 'B', 0, 0);
        ctx.restore();
      }
    }

    // Pipes
    for (const p of this.pipes) {
      this.drawPipe(ctx, p, skyInfo.nightFactor);
    }

    // Coins
    for (const c of this.coinsList) {
      if (!c.collected) {
        drawCoinSprite(ctx, Math.floor(c.phase), c.x, c.y, 2);
      }
    }

    // Power-ups
    for (const item of this.powerUps) {
      if (!item.collected) {
        drawPowerUpSprite(ctx, item.type, item.x, item.y, 2);
      }
    }

    // Boss arena monoliths, moving pillars, escort drones, telegraph lines, projectiles, and giant boss
    if (this.bossActive && this.bossDef) {
      const def = this.bossDef;
      const isWideArena = this.width >= 520;
      const bossPixelSize = isWideArena ? 6 : 5;

      // Ambient floating zone embers & distant arena monoliths to fill widescreen & classic depth
      ctx.save();
      ctx.fillStyle = def.darkColor;
      ctx.globalAlpha = 0.22;
      const monoCount = isWideArena ? 6 : 3;
      for (let m = 0; m < monoCount; m++) {
        const mx = ((m * 190 - this.elapsed * 22) % (this.width + 180) + (this.width + 180)) % (this.width + 180) - 90;
        const mh = 70 + (m % 3) * 38;
        ctx.fillRect(Math.round(mx), PLAY_HEIGHT - mh, 28, mh);
        ctx.fillStyle = def.glowColor;
        ctx.fillRect(Math.round(mx) + 10, PLAY_HEIGHT - mh + 12, 8, 8);
        ctx.fillStyle = def.darkColor;
      }
      ctx.fillStyle = def.glowColor;
      ctx.globalAlpha = 0.35;
      const moteCount = isWideArena ? 18 : 10;
      for (let k = 0; k < moteCount; k++) {
        const ex = ((k * 137 - this.elapsed * (28 + (k % 4) * 9)) % this.width + this.width) % this.width;
        const ey = 36 + ((k * 73 + Math.sin(this.elapsed * 1.4 + k) * 28) % (PLAY_HEIGHT - 80));
        ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
      }
      ctx.restore();

      // Moving themed pillars with glowing rune caps
      const topPillarStart = -this.viewOffsetY - 8;
      for (const pil of this.bossPillars) {
        const topH = Math.max(0, Math.round(pil.gapY - pil.gapHeight / 2));
        const topSpan = topH - topPillarStart;
        const botY = Math.round(pil.gapY + pil.gapHeight / 2);
        const botH = Math.max(0, PLAY_HEIGHT - botY);
        const px = Math.round(pil.x);
        // Top pillar (extends to the very top of portrait viewports)
        if (topH > 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 2, topPillarStart, pil.width + 4, topSpan + 2);
          ctx.fillStyle = def.darkColor;
          ctx.fillRect(px, topPillarStart, pil.width, topSpan);
          ctx.fillStyle = def.bodyColor;
          ctx.fillRect(px + 4, topPillarStart, pil.width - 12, Math.max(0, topSpan - 6));
          ctx.fillStyle = def.accentColor;
          ctx.fillRect(px - 4, topH - 12, pil.width + 8, 12);
          ctx.fillStyle = def.eyeColor;
          ctx.fillRect(px + pil.width / 2 - 4, Math.max(4, topH - 8), 8, 4);
        }
        // Bottom pillar
        if (botH > 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 2, botY - 2, pil.width + 4, botH + 2);
          ctx.fillStyle = def.darkColor;
          ctx.fillRect(px, botY, pil.width, botH);
          ctx.fillStyle = def.bodyColor;
          ctx.fillRect(px + 4, botY + 6, pil.width - 12, botH - 6);
          ctx.fillStyle = def.accentColor;
          ctx.fillRect(px - 4, botY, pil.width + 8, 12);
          ctx.fillStyle = def.eyeColor;
          ctx.fillRect(px + pil.width / 2 - 4, botY + 4, 8, 4);
        }
      }

      if (this.bossAttackPhase === 'telegraph' && this.bossTelegraphTimer > 0) {
        this.drawBossTelegraphGuides(ctx, bossPixelSize, def.world);
      }

      // Escort energy tethers + drones
      for (const esc of this.bossEscorts) {
        ctx.save();
        ctx.strokeStyle = esc.stunTimer > 0 ? '#64748b' : def.glowColor;
        ctx.globalAlpha = esc.stunTimer > 0 ? 0.16 : 0.28;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.bossX, this.bossY);
        ctx.lineTo(esc.x, esc.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const ex = Math.round(esc.x);
        const ey = Math.round(esc.y);
        const bob = Math.round(Math.sin(this.elapsed * 6 + esc.id) * 2);
        ctx.save();
        if (esc.stunTimer > 0) ctx.globalAlpha = 0.55;
        // Outer outline & body
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(ex - 13, ey - 10 + bob, 26, 20);
        ctx.fillStyle = esc.stunTimer > 0 ? '#475569' : def.bodyColor;
        ctx.fillRect(ex - 11, ey - 8 + bob, 22, 16);
        // Side fins
        ctx.fillStyle = esc.stunTimer > 0 ? '#94a3b8' : def.accentColor;
        ctx.fillRect(ex - 15, ey - 4 + bob, 4, 8);
        ctx.fillRect(ex + 11, ey - 4 + bob, 4, 8);
        // Core eye
        ctx.fillStyle = esc.stunTimer > 0 ? '#bae6fd' : def.eyeColor;
        ctx.fillRect(ex - 7, ey - 3 + bob, 8, 6);
        ctx.restore();
      }

      for (const pr of this.bossProjectiles) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.r + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.core;
        ctx.beginPath();
        ctx.arc(Math.round(pr.x) - 2, Math.round(pr.y) - 2, Math.max(2, pr.r * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      drawBossSprite(
        ctx,
        def.world,
        this.bossX,
        this.bossY,
        this.elapsed,
        this.bossHurtFlash > 0,
        def,
        bossPixelSize,
        this.bossHp <= Math.ceil(this.bossMaxHp * 0.5),
      );
      if (this.bossAttackPhase === 'telegraph' && this.bossTelegraphTimer > 0) {
        this.drawBossTelegraphCard(ctx, bossPixelSize);
      }
    }

    // Active Laser beams (player->boss, player->rival, boss lanes)
    for (const b of this.activeBeams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = Math.max(2, b.width * 0.45);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground scrolling layer
    this.drawGround(ctx);

    // Arena 2v2 center line divider & auto-fire projectiles
    if (this.mpMode === 'arena') {
      const midX = Math.round(this.width / 2);
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, PLAY_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      for (const proj of this.arenaProjectiles) {
        ctx.save();
        ctx.fillStyle = proj.team === 'blue' ? '#38bdf8' : '#fb7185';
        ctx.fillRect(Math.round(proj.x - 8), Math.round(proj.y - 3), 16, 6);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(Math.round(proj.x - 4), Math.round(proj.y - 1), 8, 2);
        ctx.restore();
      }
    }

    // LAN Rival birds (drawn behind local bird so your own bird stays crisp)
    if (this.rivals.size > 0) {
      const rivalFrame = Math.floor(this.elapsed * 9) % 3;
      let arenaBlueSlot = 0;
      let arenaRedSlot = 0;
      for (const r of this.rivals.values()) {
        const rTeam: ArenaTeam =
          r.team === 'red' || r.team === 'blue' ? r.team : this.arenaTeam === 'blue' ? 'red' : 'blue';
        let rx = Math.round(this.birdX + r.xOffset);
        if (this.mpMode === 'arena') {
          const slot = rTeam === 'blue' ? arenaBlueSlot++ : arenaRedSlot++;
          rx = Math.round(this.getArenaRivalScreenPos(r, slot).x);
        }
        const ry = Math.round(r.y);
        const faceLeft = this.mpMode === 'arena' && rTeam === 'red';
        ctx.save();
        ctx.globalAlpha = r.alive ? 0.85 : 0.22;
        ctx.strokeStyle = this.mpMode === 'arena' ? (rTeam === 'blue' ? '#38bdf8' : '#fb7185') : r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.translate(rx, ry);
        if (faceLeft) ctx.scale(-1, 1);
        ctx.rotate(faceLeft ? -r.angle : r.angle);
        drawBirdSprite(ctx, rivalFrame, BIRD_SKIN_MAP[r.skinId] || BIRD_SKIN_MAP.classic, 2);
        ctx.restore();

        // Compact alias + active power indicator (un-mirrored so text reads cleanly on B -> A)
        ctx.save();
        ctx.translate(rx, ry);
        if (mirrorRace) ctx.scale(-1, 1);
        ctx.globalAlpha = r.alive ? 0.92 : 0.4;
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        const label =
          (this.mpMode === 'battle' || this.mpMode === 'arena') && typeof r.lives === 'number'
            ? `${r.alias.slice(0, 8)} ${'♥'.repeat(Math.max(0, Math.min(3, r.lives)))}`
            : this.mpMode === 'race' && typeof r.raceLap === 'number'
              ? `${r.alias.slice(0, 7)} L${Math.min(3, r.raceLap)}`
              : r.alias.slice(0, 10);
        ctx.fillText(label, 1, -23);
        ctx.fillStyle = this.mpMode === 'arena' ? (rTeam === 'blue' ? '#7dd3fc' : '#fda4af') : r.color;
        ctx.fillText(label, 0, -24);
        if (r.alive && r.activePowerUp) {
          const pColor =
            r.activePowerUp === 'snowball'
              ? '#e0f2fe'
              : r.activePowerUp === 'shield'
                ? '#38bdf8'
                : r.activePowerUp === 'magnet'
                  ? '#c084fc'
                  : r.activePowerUp === 'turbo'
                    ? '#fb923c'
                    : r.activePowerUp === 'laser'
                      ? '#22d3ee'
                      : '#34d399';
          ctx.fillStyle = pColor;
          ctx.fillRect(-5, 18, 10, 5);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1;
          ctx.strokeRect(-5, 18, 10, 5);
        }
        ctx.restore();
      }
    }

    // Subtle magnet ring around bird when active
    if (this.magnetTime > 0 && this.gameState === 'PLAYING') {
      const pulse = 1 + 0.08 * Math.sin(this.elapsed * 12);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.birdX, this.birdY, 26 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Battle slow-motion respawn guide reticle & countdown
    if (this.battleRespawnTimer > 0 && this.gameState === 'PLAYING') {
      const gx = Math.round(this.birdX);
      const gy = Math.round(this.battleRespawnTargetY);
      const progress = Math.max(0, Math.min(1, this.battleRespawnTimer / 2.0));
      const pulse = 1 + 0.08 * Math.sin(this.elapsed * 14);
      ctx.save();
      // Dashed horizontal safe-height sightline ahead of the bird
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(Math.min(this.width, gx + 150), gy);
      ctx.stroke();
      ctx.setLineDash([]);
      // Outer subtle ring
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 24 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      // Sweeping countdown arc
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 24 * pulse, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      // Countdown number above bird
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b1220';
      ctx.fillText(`${this.battleRespawnTimer.toFixed(1)}s`, gx + 1, gy - 30);
      ctx.fillStyle = '#fecdd3';
      ctx.fillText(`${this.battleRespawnTimer.toFixed(1)}s`, gx, gy - 31);
      ctx.restore();
    }

    // Bird sprite
    const shouldBlink =
      this.battleRespawnTimer > 0
        ? Math.floor(this.elapsed * 10) % 2 === 0 && false // Keep visible (translucent below) during preview!
        : this.invulnTimer > 0 && Math.floor(this.elapsed * 18) % 2 === 0;
    if (!shouldBlink) {
      const frame =
        this.gameState === 'GAME_OVER'
          ? 1
          : this.wingTimer > 0
            ? Math.floor(this.elapsed * 16) % 3
            : Math.floor(this.elapsed * 7) % 3;
      ctx.save();
      if (this.battleRespawnTimer > 0) {
        ctx.globalAlpha = 0.72 + 0.18 * Math.sin(this.elapsed * 14);
      }
      ctx.translate(Math.round(this.birdX), Math.round(this.birdY));
      const flipLocalArena = this.mpMode === 'arena' && this.arenaTeam === 'red';
      if (flipLocalArena) ctx.scale(-1, 1);
      ctx.rotate(flipLocalArena ? -this.birdAngle : this.birdAngle);
      drawBirdSprite(ctx, frame, this.modSkinOverride ?? BIRD_SKIN_MAP[this.skinId], 2);
      ctx.restore();
    }

    // Shield bubble(s): normal blue, snow white-ice, or double-ring stacked!
    if (this.shieldStack.length > 0) {
      const cx = Math.round(this.birdX);
      const cy = Math.round(this.birdY);
      const wobble = Math.sin(this.elapsed * 7) * 1.5;
      const topKind = this.shieldStack[this.shieldStack.length - 1];

      if (this.shieldStack.length >= 2) {
        // Outer double shield frost ring
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, 25 + wobble, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny icy pixel glints
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 15, cy - 16, 3, 3);
        ctx.fillRect(cx - 19, cy + 12, 3, 3);
      }

      ctx.strokeStyle = topKind === 'snow' && this.shieldStack.length === 1 ? '#e0f2fe' : '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.fillStyle =
        topKind === 'snow' && this.shieldStack.length === 1
          ? 'rgba(224, 242, 254, 0.2)'
          : 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(cx, cy, 20 + wobble, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = topKind === 'snow' ? '#ffffff' : '#e0f2fe';
      ctx.fillRect(cx - 11, cy - 12, 4, 4);
      ctx.fillRect(cx - 7, cy - 15, 4, 2);
    }

    // Restore mirror transform after world/birds so text & particles stay crisp & readable
    if (mirrorRace) {
      ctx.restore();
    }

    // Subtle visual glow during Turbo / Laser Slow
    if (this.turboTime > 0 && this.gameState === 'PLAYING') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, -this.viewOffsetY + 2, this.width - 4, this.viewHeight - 4);
    } else if (this.laserSlowTime > 0 && this.gameState === 'PLAYING') {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, -this.viewOffsetY + 2, this.width - 4, this.viewHeight - 4);
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating feedback texts
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    // Slow-mo subtle border (spans full extended viewport)
    if (this.slowmoTime > 0 && this.gameState === 'PLAYING') {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
      ctx.fillRect(0, -this.viewOffsetY, this.width, PLAY_HEIGHT + this.viewOffsetY);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, -this.viewOffsetY + 2, this.width - 4, this.viewHeight - 4);
    }

    // Flash on hit / shield break (spans full extended viewport)
    if (this.graphics.screenShake && this.flashAlpha > 0) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-8, -this.viewOffsetY - 8, this.width + 16, this.viewHeight + 16);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawMapBackdrop(
    ctx: CanvasRenderingContext2D,
    farColor: string,
    nearColor: string,
    nightFactor: number,
    fullBackdrop: boolean,
  ) {
    if (this.mapId === 'city') {
      // Inside-the-city: tall far skyline + closer illuminated towers + street lamps
      const farOff = Math.floor((this.scrollX * 0.14) % 360);
      const reps = Math.ceil(this.width / 360) + 2;
      for (let r = 0; r < reps; r++) {
        let bx = -farOff + r * 360;
        if (bx > this.width + 40) break;
        for (let i = 0; i < CITY_BUILDINGS.length; i++) {
          const b = CITY_BUILDINGS[i];
          const bh = Math.round(b.h * 1.65) + 34;
          const by = PLAY_HEIGHT - bh;
          if (bx + b.w >= 0 && bx <= this.width) {
            ctx.fillStyle = farColor;
            ctx.fillRect(bx, by, b.w + 4, bh);
            if (i % 3 === 0) {
              ctx.fillRect(bx + Math.floor(b.w / 2), by - 16, 2, 16);
              if (fullBackdrop) {
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(bx + Math.floor(b.w / 2) - 1, by - 18, 4, 3);
              }
            }
          }
          bx += b.w;
        }
      }

      const nearOff = Math.floor((this.scrollX * 0.34) % 240);
      const nearDefs = [
        { w: 46, h: 112 },
        { w: 38, h: 86 },
        { w: 54, h: 132 },
        { w: 42, h: 96 },
        { w: 60, h: 78 },
      ];
      for (let r = -1; r < Math.ceil(this.width / 240) + 2; r++) {
        let x = -nearOff + r * 240;
        for (let i = 0; i < nearDefs.length; i++) {
          const d = nearDefs[i];
          const y = PLAY_HEIGHT - d.h;
          if (x + d.w >= -4 && x <= this.width + 4) {
            ctx.fillStyle = nearColor;
            ctx.fillRect(x, y, d.w - 4, d.h);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(x, y, 4, d.h);
            if (fullBackdrop) {
              const winAlpha = nightFactor > 0.2 ? 0.85 : 0.45;
              ctx.fillStyle = `rgba(253, 224, 71, ${winAlpha})`;
              for (let wy = y + 10; wy < PLAY_HEIGHT - 28; wy += 12) {
                for (let wx = x + 6; wx < x + d.w - 12; wx += 10) {
                  if ((wx * 3 + wy + i) % 5 !== 0) {
                    ctx.fillRect(wx, wy, 5, 6);
                  }
                }
              }
            }
          }
          x += d.w;
        }
      }
      // Street lamps
      const lampOff = Math.floor((this.scrollX * 0.56) % 120);
      for (let lx = -lampOff - 20; lx < this.width + 20; lx += 120) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx, PLAY_HEIGHT - 44, 3, 44);
        ctx.fillRect(lx - 4, PLAY_HEIGHT - 44, 11, 3);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(lx - 2, PLAY_HEIGHT - 41, 7, 3);
      }
      return;
    }

    if (this.mapId === 'forest') {
      if (fullBackdrop && nightFactor < 0.55) {
        ctx.fillStyle = 'rgba(254, 249, 195, 0.08)';
        for (let sx = 40; sx < this.width; sx += 170) {
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 48, 0);
          ctx.lineTo(sx - 54, PLAY_HEIGHT);
          ctx.lineTo(sx - 92, PLAY_HEIGHT);
          ctx.closePath();
          ctx.fill();
        }
      }
      const farOff = Math.floor((this.scrollX * 0.16) % 96);
      for (let tx = -farOff - 96; tx < this.width + 96; tx += 96) {
        ctx.fillStyle = farColor;
        ctx.fillRect(tx + 18, PLAY_HEIGHT - 118, 12, 118);
        ctx.fillRect(tx + 2, PLAY_HEIGHT - 140, 44, 34);
        ctx.fillRect(tx + 8, PLAY_HEIGHT - 156, 32, 20);
        ctx.fillRect(tx + 66, PLAY_HEIGHT - 96, 10, 96);
        ctx.fillRect(tx + 52, PLAY_HEIGHT - 112, 38, 28);
        ctx.fillRect(tx + 58, PLAY_HEIGHT - 126, 26, 18);
      }
      const nearOff = Math.floor((this.scrollX * 0.36) % 84);
      for (let tx = -nearOff - 84; tx < this.width + 84; tx += 84) {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(tx + 34, PLAY_HEIGHT - 48, 10, 48);
        ctx.fillStyle = nearColor;
        ctx.fillRect(tx + 10, PLAY_HEIGHT - 62, 58, 22);
        ctx.fillRect(tx + 18, PLAY_HEIGHT - 80, 42, 20);
        ctx.fillRect(tx + 26, PLAY_HEIGHT - 94, 26, 16);
      }
      return;
    }

    if (this.mapId === 'desert') {
      // Layered pixel sand dunes + saguaro cacti + stepped ruins
      const farOff = Math.floor((this.scrollX * 0.12) % 180);
      ctx.fillStyle = farColor;
      for (let dx = -farOff - 180; dx < this.width + 180; dx += 180) {
        ctx.fillRect(dx, PLAY_HEIGHT - 36, 182, 36);
        ctx.fillRect(dx + 18, PLAY_HEIGHT - 56, 132, 22);
        ctx.fillRect(dx + 40, PLAY_HEIGHT - 76, 84, 22);
        ctx.fillRect(dx + 64, PLAY_HEIGHT - 92, 38, 18);
      }
      const nearOff = Math.floor((this.scrollX * 0.3) % 140);
      for (let dx = -nearOff - 140; dx < this.width + 140; dx += 140) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(dx, PLAY_HEIGHT - 22, 142, 22);
        ctx.fillRect(dx + 20, PLAY_HEIGHT - 34, 96, 14);
        ctx.fillRect(dx + 38, PLAY_HEIGHT - 44, 58, 12);
        // Saguaro cactus
        const cx = dx + 108;
        ctx.fillStyle = nightFactor > 0.5 ? '#14532d' : '#15803d';
        ctx.fillRect(cx, PLAY_HEIGHT - 64, 8, 44);
        ctx.fillRect(cx - 8, PLAY_HEIGHT - 48, 8, 6);
        ctx.fillRect(cx - 8, PLAY_HEIGHT - 58, 6, 12);
        ctx.fillRect(cx + 8, PLAY_HEIGHT - 42, 8, 6);
        ctx.fillRect(cx + 10, PLAY_HEIGHT - 52, 6, 12);
      }
      return;
    }

    if (this.mapId === 'snow') {
      // Snow-capped mountains + frosted pines
      const farOff = Math.floor((this.scrollX * 0.14) % 160);
      for (let mx = -farOff - 160; mx < this.width + 160; mx += 160) {
        ctx.fillStyle = farColor;
        ctx.fillRect(mx + 10, PLAY_HEIGHT - 56, 140, 56);
        ctx.fillRect(mx + 26, PLAY_HEIGHT - 84, 108, 30);
        ctx.fillRect(mx + 44, PLAY_HEIGHT - 110, 72, 28);
        ctx.fillRect(mx + 62, PLAY_HEIGHT - 130, 36, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(mx + 48, PLAY_HEIGHT - 110, 64, 12);
        ctx.fillRect(mx + 62, PLAY_HEIGHT - 130, 36, 22);
      }
      const nearOff = Math.floor((this.scrollX * 0.34) % 92);
      for (let tx = -nearOff - 92; tx < this.width + 92; tx += 92) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(tx, PLAY_HEIGHT - 18, 94, 18);
        ctx.fillRect(tx + 16, PLAY_HEIGHT - 28, 56, 12);
        // Frosted pine
        ctx.fillStyle = '#334155';
        ctx.fillRect(tx + 42, PLAY_HEIGHT - 40, 8, 22);
        ctx.fillStyle = nightFactor > 0.5 ? '#1e3a5f' : '#2f6a7d';
        ctx.fillRect(tx + 22, PLAY_HEIGHT - 54, 48, 16);
        ctx.fillRect(tx + 30, PLAY_HEIGHT - 70, 32, 18);
        ctx.fillRect(tx + 38, PLAY_HEIGHT - 82, 16, 14);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(tx + 30, PLAY_HEIGHT - 70, 32, 4);
        ctx.fillRect(tx + 38, PLAY_HEIGHT - 82, 16, 5);
      }
      return;
    }

    if (this.mapId === 'volcano') {
      const farOff = Math.floor((this.scrollX * 0.12) % 190);
      for (let vx = -farOff - 190; vx < this.width + 190; vx += 190) {
        ctx.fillStyle = farColor;
        ctx.fillRect(vx + 10, PLAY_HEIGHT - 56, 160, 56);
        ctx.fillRect(vx + 34, PLAY_HEIGHT - 96, 112, 42);
        ctx.fillRect(vx + 58, PLAY_HEIGHT - 134, 64, 40);
        // Glowing lava crater lip
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(vx + 68, PLAY_HEIGHT - 136, 44, 6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(vx + 76, PLAY_HEIGHT - 138, 28, 4);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(vx + 86, PLAY_HEIGHT - 132, 6, 42);
        ctx.fillRect(vx + 94, PLAY_HEIGHT - 118, 4, 34);
      }
      const nearOff = Math.floor((this.scrollX * 0.3) % 120);
      for (let rx = -nearOff - 120; rx < this.width + 120; rx += 120) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(rx, PLAY_HEIGHT - 24, 122, 24);
        ctx.fillRect(rx + 22, PLAY_HEIGHT - 38, 66, 16);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(rx + 12, PLAY_HEIGHT - 4, 28, 4);
      }
      return;
    }

    if (this.mapId === 'ocean') {
      if (fullBackdrop) {
        ctx.fillStyle = 'rgba(207, 250, 254, 0.08)';
        for (let sx = 30; sx < this.width; sx += 150) {
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 42, 0);
          ctx.lineTo(sx - 40, PLAY_HEIGHT);
          ctx.lineTo(sx - 78, PLAY_HEIGHT);
          ctx.closePath();
          ctx.fill();
        }
      }
      const farOff = Math.floor((this.scrollX * 0.14) % 150);
      for (let ox = -farOff - 150; ox < this.width + 150; ox += 150) {
        ctx.fillStyle = farColor;
        ctx.fillRect(ox, PLAY_HEIGHT - 46, 152, 46);
        ctx.fillRect(ox + 26, PLAY_HEIGHT - 74, 88, 30);
        ctx.fillRect(ox + 56, PLAY_HEIGHT - 96, 36, 24);
      }
      const nearOff = Math.floor((this.scrollX * 0.32) % 110);
      for (let cx = -nearOff - 110; cx < this.width + 110; cx += 110) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(cx, PLAY_HEIGHT - 18, 112, 18);
        // Coral branches
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(cx + 28, PLAY_HEIGHT - 48, 6, 30);
        ctx.fillRect(cx + 22, PLAY_HEIGHT - 40, 6, 6);
        ctx.fillRect(cx + 34, PLAY_HEIGHT - 36, 6, 6);
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(cx + 76, PLAY_HEIGHT - 40, 6, 22);
        ctx.fillRect(cx + 70, PLAY_HEIGHT - 32, 6, 5);
      }
      return;
    }

    if (this.mapId === 'factory') {
      const farOff = Math.floor((this.scrollX * 0.15) % 180);
      for (let fx = -farOff - 180; fx < this.width + 180; fx += 180) {
        ctx.fillStyle = farColor;
        ctx.fillRect(fx + 10, PLAY_HEIGHT - 116, 24, 116);
        ctx.fillRect(fx + 38, PLAY_HEIGHT - 72, 116, 72);
        ctx.fillRect(fx + 132, PLAY_HEIGHT - 134, 20, 134);
        // Sawtooth roof + warm furnace windows
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(fx + 52, PLAY_HEIGHT - 46, 14, 10);
        ctx.fillRect(fx + 80, PLAY_HEIGHT - 46, 14, 10);
        ctx.fillRect(fx + 108, PLAY_HEIGHT - 46, 14, 10);
        // Smoke puff
        const puffX = fx + 22 + Math.round(Math.sin(this.elapsed * 2 + fx) * 6);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.fillRect(puffX - 6, PLAY_HEIGHT - 134, 16, 10);
      }
      const nearOff = Math.floor((this.scrollX * 0.34) % 120);
      for (let gx = -nearOff - 120; gx < this.width + 120; gx += 120) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(gx, PLAY_HEIGHT - 22, 122, 22);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(gx + 44, PLAY_HEIGHT - 54, 28, 28);
        ctx.fillStyle = '#27272a';
        ctx.fillRect(gx + 52, PLAY_HEIGHT - 46, 12, 12);
      }
      return;
    }

    if (this.mapId === 'sky') {
      const farOff = Math.floor((this.scrollX * 0.14) % 160);
      for (let kx = -farOff - 160; kx < this.width + 160; kx += 160) {
        ctx.fillStyle = farColor;
        ctx.fillRect(kx, PLAY_HEIGHT - 36, 162, 36);
        ctx.fillRect(kx + 20, PLAY_HEIGHT - 60, 112, 26);
        ctx.fillRect(kx + 46, PLAY_HEIGHT - 82, 60, 24);
        // Golden temple spire on cloud bank
        ctx.fillStyle = '#fde047';
        ctx.fillRect(kx + 70, PLAY_HEIGHT - 110, 12, 28);
        ctx.fillRect(kx + 66, PLAY_HEIGHT - 96, 20, 6);
      }
      const nearOff = Math.floor((this.scrollX * 0.3) % 100);
      ctx.fillStyle = nearColor;
      for (let cx = -nearOff - 100; cx < this.width + 100; cx += 100) {
        ctx.fillRect(cx, PLAY_HEIGHT - 22, 102, 22);
        ctx.fillRect(cx + 14, PLAY_HEIGHT - 36, 70, 16);
        ctx.fillRect(cx + 28, PLAY_HEIGHT - 46, 40, 12);
      }
      return;
    }

    if (this.mapId === 'castle') {
      const farOff = Math.floor((this.scrollX * 0.14) % 180);
      for (let cx = -farOff - 180; cx < this.width + 180; cx += 180) {
        ctx.fillStyle = farColor;
        ctx.fillRect(cx + 14, PLAY_HEIGHT - 118, 42, 118);
        ctx.fillRect(cx + 10, PLAY_HEIGHT - 128, 12, 12);
        ctx.fillRect(cx + 29, PLAY_HEIGHT - 128, 12, 12);
        ctx.fillRect(cx + 48, PLAY_HEIGHT - 128, 12, 12);
        ctx.fillRect(cx + 56, PLAY_HEIGHT - 64, 72, 64);
        ctx.fillRect(cx + 128, PLAY_HEIGHT - 102, 38, 102);
        // Glowing arched windows & red pennant
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx + 30, PLAY_HEIGHT - 92, 10, 16);
        ctx.fillRect(cx + 88, PLAY_HEIGHT - 46, 10, 14);
        ctx.fillRect(cx + 142, PLAY_HEIGHT - 78, 8, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx + 34, PLAY_HEIGHT - 144, 16, 8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx + 33, PLAY_HEIGHT - 146, 2, 18);
      }
      const nearOff = Math.floor((this.scrollX * 0.34) % 108);
      for (let hx = -nearOff - 108; hx < this.width + 108; hx += 108) {
        ctx.fillStyle = nearColor;
        ctx.fillRect(hx, PLAY_HEIGHT - 24, 110, 24);
        ctx.fillRect(hx + 20, PLAY_HEIGHT - 36, 18, 12);
        ctx.fillRect(hx + 66, PLAY_HEIGHT - 36, 18, 12);
      }
      return;
    }

    // Default classic city silhouette + rolling bushes
    const cityOffset = Math.floor((this.scrollX * 0.16) % 360);
    const cityRepeats = Math.ceil(this.width / 360) + 2;
    for (let repeat = 0; repeat < cityRepeats; repeat++) {
      let bx = -cityOffset + repeat * 360;
      if (bx > this.width + 40) break;
      for (let i = 0; i < CITY_BUILDINGS.length; i++) {
        const b = CITY_BUILDINGS[i];
        const by = PLAY_HEIGHT - b.h - 22;
        if (bx + b.w >= 0 && bx <= this.width) {
          ctx.fillStyle = farColor;
          ctx.fillRect(bx, by, b.w - 2, b.h + 22);
          if (fullBackdrop && nightFactor > 0.25) {
            ctx.fillStyle = `rgba(253, 224, 71, ${(nightFactor * 0.7).toFixed(2)})`;
            for (let wy = by + 8; wy < PLAY_HEIGHT - 32; wy += 12) {
              for (let wx = bx + 4; wx < bx + b.w - 6; wx += 8) {
                if ((wx + wy + i) % 3 !== 0) {
                  ctx.fillRect(wx, wy, 3, 4);
                }
              }
            }
          }
        }
        bx += b.w;
      }
    }

    const hillOffset = Math.floor((this.scrollX * 0.35) % 90);
    ctx.fillStyle = nearColor;
    for (let hx = -hillOffset - 90; hx < this.width + 90; hx += 90) {
      ctx.fillRect(hx, PLAY_HEIGHT - 22, 92, 22);
      ctx.fillRect(hx + 12, PLAY_HEIGHT - 32, 56, 12);
      ctx.fillRect(hx + 24, PLAY_HEIGHT - 38, 32, 8);
    }
  }

  private getPipePalette(nightFactor: number) {
    if (this.modMapOverride && !this.bossActive) {
      return {
        outline: '#0f172a',
        base: this.modMapOverride.pipeBase,
        light: this.modMapOverride.pipeLight,
        dark: this.modMapOverride.pipeBase,
        accent: this.modMapOverride.accentColor,
      };
    }
    if (this.mapId === 'city') {
      return {
        outline: '#0f172a',
        base: nightFactor > 0.5 ? '#475569' : '#64748b',
        light: nightFactor > 0.5 ? '#64748b' : '#cbd5e1',
        dark: '#334155',
        accent: '#facc15',
      };
    }
    if (this.mapId === 'forest') {
      return {
        outline: '#271204',
        base: nightFactor > 0.5 ? '#5c3317' : '#7c471b',
        light: nightFactor > 0.5 ? '#7c4a24' : '#a86428',
        dark: '#3e200a',
        accent: '#22c55e',
      };
    }
    if (this.mapId === 'desert') {
      return {
        outline: '#431407',
        base: nightFactor > 0.5 ? '#9a3412' : '#c2591a',
        light: nightFactor > 0.5 ? '#c2410c' : '#fb923c',
        dark: '#7c2d12',
        accent: '#fde68a',
      };
    }
    if (this.mapId === 'snow') {
      return {
        outline: '#0c4a6e',
        base: nightFactor > 0.5 ? '#0284c7' : '#38bdf8',
        light: '#bae6fd',
        dark: '#0369a1',
        accent: '#ffffff',
      };
    }
    if (this.mapId === 'volcano') {
      return {
        outline: '#1c1917',
        base: '#44403c',
        light: '#78716c',
        dark: '#292524',
        accent: '#f97316',
      };
    }
    if (this.mapId === 'ocean') {
      return {
        outline: '#042f2e',
        base: '#0d9488',
        light: '#5eead4',
        dark: '#115e59',
        accent: '#99f6e4',
      };
    }
    if (this.mapId === 'factory') {
      return {
        outline: '#1c1917',
        base: '#b45309',
        light: '#f59e0b',
        dark: '#78350f',
        accent: '#fbbf24',
      };
    }
    if (this.mapId === 'sky') {
      return {
        outline: '#334155',
        base: '#e2e8f0',
        light: '#ffffff',
        dark: '#94a3b8',
        accent: '#fde047',
      };
    }
    if (this.mapId === 'castle') {
      return {
        outline: '#0f172a',
        base: '#475569',
        light: '#94a3b8',
        dark: '#1e293b',
        accent: '#facc15',
      };
    }
    return {
      outline: '#1b2e13',
      base: nightFactor > 0.5 ? '#3b8c52' : '#5bb333',
      light: nightFactor > 0.5 ? '#66c27c' : '#9ee558',
      dark: nightFactor > 0.5 ? '#265c36' : '#3d7d1f',
      accent: null as string | null,
    };
  }

  private drawPipe(ctx: CanvasRenderingContext2D, p: Pipe, nightFactor: number) {
    const x = Math.round(p.x);
    const { outline, base, light, dark, accent } = this.getPipePalette(nightFactor);

    const drawBody = (bx: number, by: number, bw: number, bh: number) => {
      if (bh <= 0) return;
      ctx.fillStyle = outline;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = base;
      ctx.fillRect(bx + 2, by, bw - 4, bh);
      ctx.fillStyle = light;
      ctx.fillRect(bx + 6, by, 7, bh);
      ctx.fillRect(bx + 15, by, 3, bh);
      ctx.fillStyle = dark;
      ctx.fillRect(bx + bw - 12, by, 10, bh);
    };

    const drawCap = (cx: number, cy: number, cw: number, ch: number) => {
      ctx.fillStyle = outline;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = base;
      ctx.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
      ctx.fillStyle = light;
      ctx.fillRect(cx + 6, cy + 2, 8, ch - 4);
      ctx.fillRect(cx + 16, cy + 2, 3, ch - 4);
      ctx.fillStyle = dark;
      ctx.fillRect(cx + cw - 12, cy + 2, 10, ch - 4);
      if (accent) {
        ctx.fillStyle = accent;
        ctx.fillRect(cx + 2, cy + 2, cw - 4, 4);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(cx + 2, cy + 2, cw - 4, 2);
      }
    };

    const topPipeStart = -this.viewOffsetY - 8;
    const gaps = this.getPipeGaps(p);

    if (gaps.length === 1) {
      const topH = Math.max(0, Math.round(p.gapY - p.gapHeight / 2));
      const botY = Math.round(p.gapY + p.gapHeight / 2);
      const botH = Math.max(0, PLAY_HEIGHT - botY);
      drawBody(x, topPipeStart, PIPE_WIDTH, topH - PIPE_CAP_HEIGHT - topPipeStart);
      drawCap(
        x - PIPE_CAP_OVERHANG,
        topH - PIPE_CAP_HEIGHT,
        PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
        PIPE_CAP_HEIGHT,
      );
      drawBody(x, botY + PIPE_CAP_HEIGHT, PIPE_WIDTH, botH - PIPE_CAP_HEIGHT);
      drawCap(
        x - PIPE_CAP_OVERHANG,
        botY,
        PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
        PIPE_CAP_HEIGHT,
      );

      // Brecha Precisa (reflex_turbo): golden center line, exact ±18px target band & hit flash
      if (this.partyVariant === 'reflex_turbo') {
        const bandTop = Math.round(p.gapY - 18);
        const bandH = 36;
        const flash = p.perfectFlashTimer ? Math.min(1, p.perfectFlashTimer / 0.55) : 0;
        const bandX = x - PIPE_CAP_OVERHANG;
        const bandW = PIPE_WIDTH + PIPE_CAP_OVERHANG * 2;
        ctx.save();
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.16 + flash * 0.45).toFixed(3)})`;
        ctx.fillRect(bandX, bandTop, bandW, bandH);

        // Top & bottom subtle target rails
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.55 + flash * 0.4).toFixed(3)})`;
        ctx.fillRect(bandX, bandTop, bandW, 2);
        ctx.fillRect(bandX, bandTop + bandH - 2, bandW, 2);

        // Crisp golden dashed center line
        ctx.strokeStyle = flash > 0 ? '#fef08a' : '#fbbf24';
        ctx.lineWidth = flash > 0 ? 3 : 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(bandX - 6, Math.round(p.gapY));
        ctx.lineTo(bandX + bandW + 6, Math.round(p.gapY));
        ctx.stroke();
        ctx.setLineDash([]);

        // Side precision chevrons / ticks
        ctx.fillStyle = flash > 0 ? '#fef9c3' : '#fde047';
        ctx.fillRect(bandX - 6, Math.round(p.gapY) - 5, 4, 10);
        ctx.fillRect(bandX + bandW + 2, Math.round(p.gapY) - 5, 4, 10);

        if (flash > 0) {
          ctx.strokeStyle = `rgba(254, 240, 138, ${flash.toFixed(3)})`;
          ctx.lineWidth = 3;
          const pad = (1 - flash) * 14;
          ctx.strokeRect(bandX - pad, bandTop - pad * 0.5, bandW + pad * 2, bandH + pad);
        }
        ctx.restore();
      }
      return;
    }

    // Multi-gap Race pipe column: render solid segments & caps around every passable lane
    let segStart = topPipeStart;
    for (let i = 0; i < gaps.length; i++) {
      const g = gaps[i];
      const segEnd = Math.max(segStart, Math.round(g.gapY - g.gapHeight / 2));
      const segH = segEnd - segStart;
      if (segH > PIPE_CAP_HEIGHT) {
        if (i === 0) {
          drawBody(x, segStart, PIPE_WIDTH, segH - PIPE_CAP_HEIGHT);
          drawCap(
            x - PIPE_CAP_OVERHANG,
            segEnd - PIPE_CAP_HEIGHT,
            PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
            PIPE_CAP_HEIGHT,
          );
        } else {
          drawCap(x - PIPE_CAP_OVERHANG, segStart, PIPE_WIDTH + PIPE_CAP_OVERHANG * 2, PIPE_CAP_HEIGHT);
          if (segH > PIPE_CAP_HEIGHT * 2) {
            drawBody(x, segStart + PIPE_CAP_HEIGHT, PIPE_WIDTH, segH - PIPE_CAP_HEIGHT * 2);
          }
          drawCap(
            x - PIPE_CAP_OVERHANG,
            segEnd - PIPE_CAP_HEIGHT,
            PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
            PIPE_CAP_HEIGHT,
          );
        }
      } else if (segH > 2) {
        drawCap(x - PIPE_CAP_OVERHANG, segStart, PIPE_WIDTH + PIPE_CAP_OVERHANG * 2, segH);
      }
      segStart = Math.round(g.gapY + g.gapHeight / 2);
    }
    const botH = Math.max(0, PLAY_HEIGHT - segStart);
    if (botH > 2) {
      drawCap(x - PIPE_CAP_OVERHANG, segStart, PIPE_WIDTH + PIPE_CAP_OVERHANG * 2, Math.min(PIPE_CAP_HEIGHT, botH));
      if (botH > PIPE_CAP_HEIGHT) {
        drawBody(x, segStart + PIPE_CAP_HEIGHT, PIPE_WIDTH, botH - PIPE_CAP_HEIGHT);
      }
    }
  }

  private drawGround(ctx: CanvasRenderingContext2D) {
    const gy = PLAY_HEIGHT;
    const off = Math.floor(this.groundOffset);

    let border = '#2d1e0f';
    let top = '#73bf2e';
    let highlight = '#a3e635';
    let stripe = '#55961e';
    let body = '#ded895';
    let shade = '#c4ba72';
    let speck = '#cfc77f';

    if (this.modMapOverride && !this.bossActive) {
      border = '#0f172a';
      top = this.modMapOverride.groundTop;
      highlight = this.modMapOverride.accentColor;
      stripe = this.modMapOverride.pipeBase;
      body = this.modMapOverride.groundBody;
      shade = '#0b1220';
      speck = this.modMapOverride.pipeLight;
    } else if (this.mapId === 'city') {
      border = '#0f172a';
      top = '#94a3b8';
      highlight = '#cbd5e1';
      stripe = '#64748b';
      body = '#334155';
      shade = '#1e293b';
      speck = '#facc15';
    } else if (this.mapId === 'forest') {
      border = '#1c1917';
      top = '#16a34a';
      highlight = '#4ade80';
      stripe = '#14532d';
      body = '#78350f';
      shade = '#451a03';
      speck = '#92400e';
    } else if (this.mapId === 'desert') {
      border = '#451a03';
      top = '#f59e0b';
      highlight = '#fde68a';
      stripe = '#d97706';
      body = '#c26b2a';
      shade = '#9a4d18';
      speck = '#e08b3e';
    } else if (this.mapId === 'snow') {
      border = '#334155';
      top = '#f8fafc';
      highlight = '#ffffff';
      stripe = '#cbd5e1';
      body = '#bae6fd';
      shade = '#7dd3fc';
      speck = '#e0f2fe';
    } else if (this.mapId === 'volcano') {
      border = '#0c0a09';
      top = '#57534e';
      highlight = '#a8a29e';
      stripe = '#ea580c';
      body = '#1c1917';
      shade = '#0c0a09';
      speck = '#f97316';
    } else if (this.mapId === 'ocean') {
      border = '#134e4a';
      top = '#f5d08a';
      highlight = '#fef3c7';
      stripe = '#d9a75a';
      body = '#b48a4e';
      shade = '#85602d';
      speck = '#fde68a';
    } else if (this.mapId === 'factory') {
      border = '#18181b';
      top = '#71717a';
      highlight = '#a1a1aa';
      stripe = '#f59e0b';
      body = '#27272a';
      shade = '#18181b';
      speck = '#d97706';
    } else if (this.mapId === 'sky') {
      border = '#64748b';
      top = '#ffffff';
      highlight = '#fef9c3';
      stripe = '#e2e8f0';
      body = '#dbeafe';
      shade = '#bfdbfe';
      speck = '#ffffff';
    } else if (this.mapId === 'castle') {
      border = '#0f172a';
      top = '#94a3b8';
      highlight = '#e2e8f0';
      stripe = '#facc15';
      body = '#312e81';
      shade = '#1e1b4b';
      speck = '#6366f1';
    }

    ctx.fillStyle = border;
    ctx.fillRect(0, gy, this.width, 3);
    ctx.fillStyle = top;
    ctx.fillRect(0, gy + 3, this.width, 14);
    ctx.fillStyle = highlight;
    ctx.fillRect(0, gy + 3, this.width, 3);

    ctx.fillStyle = stripe;
    for (let gx = -off - 24; gx < this.width + 24; gx += 24) {
      ctx.fillRect(gx, gy + 6, 12, 4);
      ctx.fillRect(gx + 4, gy + 10, 12, 4);
      ctx.fillRect(gx + 8, gy + 14, 12, 3);
    }

    const totalGroundH = GROUND_HEIGHT + this.viewBottomPad + 8;
    ctx.fillStyle = body;
    ctx.fillRect(-8, gy + 17, this.width + 16, totalGroundH - 17);
    ctx.fillStyle = shade;
    ctx.fillRect(-8, gy + 17, this.width + 16, 4);
    ctx.fillStyle = speck;
    if (this.mapId === 'city') {
      for (let dx = -off - 48; dx < this.width + 48; dx += 48) {
        ctx.fillRect(dx + 4, gy + 42, 22, 5);
      }
      if (this.viewBottomPad > 0) {
        ctx.fillStyle = shade;
        ctx.fillRect(-8, gy + GROUND_HEIGHT, this.width + 16, this.viewBottomPad + 8);
      }
    } else {
      for (let dx = -off - 24; dx < this.width + 24; dx += 24) {
        ctx.fillRect(dx + 2, gy + 28, 10, 6);
        ctx.fillRect(dx + 14, gy + 44, 8, 6);
        ctx.fillRect(dx + 4, gy + 60, 12, 5);
      }
      if (this.viewBottomPad > 0) {
        for (let row = gy + 82; row < gy + totalGroundH - 10; row += 28) {
          const shift = ((Math.floor(row / 28) % 2) * 12);
          ctx.fillStyle = shade;
          for (let dx = -off - 24; dx < this.width + 24; dx += 24) {
            ctx.fillRect(dx + shift, row, 10, 5);
          }
          ctx.fillStyle = speck;
          for (let dx = -off - 24; dx < this.width + 24; dx += 24) {
            ctx.fillRect(dx + ((shift + 10) % 24), row + 13, 8, 5);
          }
        }
      }
    }
  }
}

export type GameState = 'TITLE_MENU' | 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PowerUpType = 'shield' | 'magnet' | 'slowmo' | 'snowball' | 'laser' | 'turbo';

export type BirdSkinId =
  | 'classic'
  | 'crimson'
  | 'emerald'
  | 'sapphire'
  | 'gold'
  | 'santa'
  | 'reindeer'
  | 'snowman'
  | 'phoenix'
  | 'celestial'
  | 'cup'
  | 'mug'
  | 'chalice'
  | 'dice'
  | 'monarch'
  | 'reactor'
  | 'arachnid'
  | 'stormer'
  | 'bones'
  | 'dealer'
  | 'jester'
  | 'angry_red'
  | 'angry_yellow'
  | 'angry_black'
  | 'angry_blue';

export type MapId =
  | 'default'
  | 'city'
  | 'forest'
  | 'desert'
  | 'snow'
  | 'volcano'
  | 'ocean'
  | 'factory'
  | 'sky'
  | 'castle';

export interface GameMapDef {
  id: MapId;
  name: string;
  cost: number;
  unlockWorld?: number;
  skyPreviewTop: string;
  skyPreviewBottom: string;
  horizonColor: string;
  accentColor: string;
  groundTop: string;
  groundBody: string;
  pipeBase: string;
  pipeLight: string;
}

export type MedalId = 'none' | 'bronze' | 'silver' | 'gold' | 'platinum';

export type TimePhaseId = 'day' | 'sunset' | 'night';

export type ViewMode = 'classic' | 'wide';

export type ShieldKind = 'none' | 'normal' | 'snow' | 'stacked';

export type LanguageId = 'es' | 'en' | 'pt' | 'fr';
export type ResolutionMode = 'low' | 'medium' | 'high';
export type ParticlesMode = 'off' | 'low' | 'full';
export type BackdropMode = 'low' | 'full';
export type FpsCap = 'auto' | 60 | 90 | 120 | 144;
export type PartyBoardRenderMode = '3d' | '2d';

export interface GraphicsSettings {
  resolution: ResolutionMode;
  particles: ParticlesMode;
  backdrop: BackdropMode;
  fpsCap: FpsCap;
  screenShake: boolean;
  haptics: boolean;
  partyBoardRender?: PartyBoardRenderMode;
}

export interface BirdSkin {
  id: BirdSkinId;
  name: string;
  cost: number;
  seasonal?: 'christmas';
  exclusiveSource?: 'quests' | 'adventure' | 'boss_rush' | 'achievement';
  unlockWorld?: number;
  unlockAchievement?: AchievementId;
  body: string;
  bodyDark: string;
  bodyLight: string;
  belly: string;
  wing: string;
  beak: string;
  beakDark: string;
  outline: string;
}

export interface ActivePowerUps {
  shield: boolean;
  shieldCharges: number;
  shieldKind: ShieldKind;
  magnetTime: number;
  magnetDuration: number;
  slowmoTime: number;
  slowmoDuration: number;
  turboTime?: number;
  turboDuration?: number;
  laserSlowTime?: number;
}

export interface HudSnapshot {
  gameState: GameState;
  score: number;
  pipesCleared: number;
  coins: number;
  coinStreak: number;
  speedLevel: number;
  timePhase: TimePhaseId;
  activePowerUps: ActivePowerUps;
  adventureProgress?: {
    levelIndex: number;
    world: number;
    stage: number;
    distance: number;
    targetDistance: number;
    goalType: AdventureGoalType;
    goalCurrent: number;
    goalTarget: number;
    star2Met: boolean;
    star3Met: boolean;
  };
  battle?: {
    lives: number;
    maxLives: number;
    respawnCooldown?: number;
  };
  race?: {
    lap: number;
    totalLaps: number;
    direction: 'AtoB' | 'BtoA';
    turning: boolean;
    legProgress: number;
    position: number;
    totalPlayers: number;
    levelLabel?: string;
    markers?: {
      id: string;
      color: string;
      progress: number; // 0..1 along current leg (or A->B corridor)
      isSelf: boolean;
      sameLap: boolean;
    }[];
  };
  boss?: {
    world: number;
    hp: number;
    maxHp: number;
    playerHearts: number;
    playerMaxHearts: number;
    isBossRush: boolean;
    bossesDefeated: number;
    transitioning: boolean;
  };
  arena?: {
    team: ArenaTeam;
    lives: number;
    maxLives: number;
    blueAlive: number;
    blueTotal: number;
    redAlive: number;
    redTotal: number;
    hitsLanded: number;
  };
  partyMinigame?: {
    variant: 'coin_rain' | 'reflex_turbo' | 'pipe_sprint' | 'race' | 'arena';
    timeLeft: number;
    score: number;
  };
}

export interface GameResult {
  score: number;
  pipesCleared: number;
  coins: number;
  medal: MedalId;
  isNewBest: boolean;
  maxStreak: number;
  battle?: {
    livesLeft: number;
    maxLives: number;
  };
  race?: {
    position: number;
    totalPlayers: number;
    finishMs: number;
    lap: number;
    totalLaps: number;
    finished: boolean;
  };
  boss?: {
    world: number;
    isBossRush: boolean;
    victory: boolean;
    bossesDefeated: number;
    heartsLeft: number;
    starsEarned: number;
    bonusCoins?: number;
  };
  arena?: {
    team: ArenaTeam;
    winnerTeam: ArenaTeam;
    victory: boolean;
    livesLeft: number;
    maxLives: number;
    hitsLanded: number;
  };
  partyMinigame?: {
    variant: 'coin_rain' | 'reflex_turbo' | 'pipe_sprint' | 'race' | 'arena';
    score: number;
    won?: boolean;
  };
  adventure?: {
    levelIndex: number;
    world: number;
    stage: number;
    cleared: boolean;
    starsEarned: number;
    distance: number;
    targetDistance: number;
    goalType: AdventureGoalType;
    goalCurrent: number;
    goalTarget: number;
    powerupsCollected: number;
    shieldsBroken: number;
    coinsEarned: number;
    bonusCoins?: number;
    unlockedSkin?: BirdSkinId | null;
    unlockedMap?: MapId | null;
  };
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  skinId: BirdSkinId;
  bestScore: number;
  bestCoins: number;
  totalCoins: number;
  medal: MedalId;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  unlockedSkins: BirdSkinId[];
  selectedSkin: BirdSkinId;
  unlockedMaps?: MapId[];
  selectedMap?: MapId;
  totalCoins: number;
  bestScore: number;
  gamesPlayed: number;
  soundMuted: boolean;
  dailyQuests?: DailyQuestState;
  adventure?: AdventureSaveState;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AdventureGoalType = 'distance' | 'coins' | 'pipes' | 'powerups' | 'finale';

export interface AdventureLevelDef {
  index: number; // 0..49
  world: number; // 1..10
  stage: number; // 1..5
  mapId: MapId;
  goalType: AdventureGoalType;
  pipeCount: number; // exact guaranteed pipes before finish line
  leadInDistance: number; // distance from bird X to first pipe center
  targetDistance: number; // derived deterministic A -> B distance
  goalTarget: number; // secondary objective target (coins/pipes/powerups/meters)
  guaranteedCoins: number; // exact total coins placed in the level
  bonusCoinPipeIndices: number[]; // pipe indices followed by a guaranteed arc coin
  powerUpPipeIndices: number[]; // pipe indices followed by a guaranteed power-up
  star2Coins: number;
  star3Coins: number;
  speed: number;
  gapHeight: number;
  movingPipes: boolean;
  pipeSpacing: number;
  rewardCoins: number;
  star3BonusCoins: number;
  rewardSkin?: BirdSkinId;
  unlocksMap?: MapId;
}

export interface AdventureSaveState {
  stars: string; // 50-char string of '0'..'3' (stages 1..5, kept intact for legacy saves)
  highestWorld: number; // 1..10
  bossStars?: string; // 10-char string of '0'..'3' (stage 6 boss per world)
  bossRushBest?: number; // 0..10 bosses defeated consecutively
}

export type DailyQuestId =
  | 'q_games_3'
  | 'q_pipes_10'
  | 'q_coins_10'
  | 'q_score_8'
  | 'q_pipes_30'
  | 'q_coins_25'
  | 'q_powerups_3'
  | 'q_score_18'
  | 'q_score_30'
  | 'q_streak_5'
  | 'q_shields_2'
  | 'q_coins_50';

export type DailyQuestDifficulty = 'easy' | 'medium' | 'hard';

export type DailyQuestMetric =
  | 'games'
  | 'pipes'
  | 'coins'
  | 'bestRunScore'
  | 'bestRunStreak'
  | 'powerups'
  | 'shieldsBroken';

export interface DailyQuestDef {
  id: DailyQuestId;
  difficulty: DailyQuestDifficulty;
  metric: DailyQuestMetric;
  goal: number;
  rewardCoins: number;
}

export interface DailyQuestState {
  dateKey: string;
  streak: number;
  bestStreak: number;
  lastCompletedDate: string;
  totalCompleted: number;
  questIds: DailyQuestId[];
  progress: Record<string, number>;
  claimedIds: DailyQuestId[];
  bonusClaimed: boolean;
}

export type AchievementId =
  | 'first_flight'
  | 'airborne'
  | 'medal_bronze'
  | 'medal_silver'
  | 'medal_gold'
  | 'medal_platinum'
  | 'coin_run_10'
  | 'streak_5'
  | 'coins_100'
  | 'coins_300'
  | 'shields_broken_3'
  | 'magnets_5'
  | 'slowmos_5'
  | 'games_15'
  | 'skins_4'
  | 'record_breaker'
  | 'lan_steal_1'
  | 'lan_bandit'
  | 'xmas_first_snow'
  | 'xmas_snowball'
  | 'xmas_double_shield'
  | 'xmas_skin_1'
  | 'xmas_skin_3'
  | 'xmas_score_25'
  | 'boss_first'
  | 'bosses_5'
  | 'bosses_10'
  | 'boss_rush_run'
  | 'boss_rush_clear'
  | 'laser_hits_10'
  | 'turbo_uses_5'
  | 'race_played_3'
  | 'race_win_1'
  | 'party_games_3'
  | 'all_achievements';

export interface AchievementStats {
  bestCoinsRun: number;
  bestStreak: number;
  shieldsBroken: number;
  magnetsCollected: number;
  slowmosCollected: number;
  snowballsCollected: number;
  doubleSnowShields: number;
  recordsBroken: number;
  lanGames: number;
  lanSteals: number;
  xmasGames: number;
  xmasBestScore: number;
  bossesDefeated: number;
  bossRushBest: number;
  laserHits: number;
  turboUses: number;
  raceGames: number;
  raceWins: number;
  partyGames: number;
}

export type LanTransportMode = 'none' | 'ws' | 'http' | 'firestore' | 'p2p' | 'broadcast' | 'android';

export type MultiplayerMode = 'classic' | 'battle' | 'party' | 'race' | 'arena';

export type ArenaTeam = 'blue' | 'red';

export type BotDifficulty = 'easy' | 'normal' | 'hard';

export interface LanPlayerState {
  id: string;
  alias: string;
  skinId: BirdSkinId;
  color: string;
  isHost: boolean;
  y: number;
  vy: number;
  angle: number;
  score: number;
  alive: boolean;
  activePowerUp: PowerUpType | null;
  lives?: number;
  team?: ArenaTeam;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
  raceProgress?: number; // total cumulative distance across laps
  raceLap?: number; // 1..3
  raceFinished?: boolean;
  raceFinishMs?: number;
}

export interface LanRoomSnapshot {
  code: string;
  hostId: string;
  status: 'lobby' | 'playing';
  seed: number;
  players: LanPlayerState[];
  hostIp?: string;
  mapId?: MapId;
  gameMode?: MultiplayerMode;
  raceLevelIndex?: number | null; // null/undefined = random unlocked adventure track
  raceRandom?: boolean;
}

export interface LanStealEvent {
  thiefId: string;
  thiefAlias: string;
  targetId: string;
  targetAlias: string;
  powerType: PowerUpType;
}

export interface LanLaserEvent {
  shooterId: string;
  shooterAlias: string;
  targetId: string;
  targetAlias: string;
}

export interface ToastItem {
  id: string;
  kind: 'achievement' | 'rankUp' | 'steal' | 'quest' | 'adventure';
  title: string;
  subtitle?: string;
}

export interface LocalSaveData {
  bestScore: number;
  totalCoins: number;
  gamesPlayed: number;
  selectedSkin: BirdSkinId;
  unlockedSkins: BirdSkinId[];
  selectedMap: MapId;
  unlockedMaps: MapId[];
  soundMuted: boolean;
  viewMode: ViewMode;
  language: LanguageId;
  graphics: GraphicsSettings;
  unlockedAchievements: AchievementId[];
  achievementStats: AchievementStats;
  lastKnownRank: number | null;
  lanAlias: string;
  dailyQuests: DailyQuestState;
  adventure: AdventureSaveState;
}

export type AuthStage = 'guest' | 'verify_email' | 'choose_name' | 'signed_in';
export type AuthFormMode = 'menu' | 'login' | 'register' | 'reset';

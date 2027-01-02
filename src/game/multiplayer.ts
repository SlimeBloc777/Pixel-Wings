import { VALID_SKIN_IDS } from './constants';
import type {
  BirdSkinId,
  BotDifficulty,
  LanPlayerState,
  MultiplayerMode,
  PowerUpType,
} from './types';

export const BATTLE_MAX_LIVES = 3;
export const ARENA_MAX_PLAYERS = 4;
export const ARENA_MAX_LIVES = 3;
export const ARENA_AUTO_FIRE_INTERVAL = 1.05;
export const MAX_MULTIPLAYER_PLAYERS = 8;
export const MAX_MULTIPLAYER_BOTS = 7;
export const PARTY_BOARD_SIZE = 16;
export const PARTY_TOTAL_ROUNDS = 4;

export const BOT_COLORS = [
  '#38bdf8',
  '#fb7185',
  '#34d399',
  '#c084fc',
  '#fb923c',
  '#f472b6',
  '#a3e635',
  '#22d3ee',
];

export const BOT_NAMES = [
  'Pip-Bot',
  'TurboAla',
  'PixelBot',
  'SkyByte',
  'AeroCPU',
  'GliderX',
  'WingOS',
  'NanoPio',
];

const POWER_TYPES: PowerUpType[] = ['shield', 'magnet', 'slowmo', 'snowball', 'laser', 'turbo'];

export interface BotRuntimeState {
  player: LanPlayerState;
  phase: number;
  targetY: number;
  scoreAccum: number;
  respawnTimer: number;
  crashRate: number;
  flapRate: number;
  raceTurboTimer?: number;
  raceSlowTimer?: number;
  raceElapsed?: number;
}

export interface PartyTileDef {
  index: number;
  type: 'start' | 'coins' | 'trap' | 'boost' | 'back' | 'star' | 'minigame' | 'normal';
  value: number;
}

export type PartyMinigameId = 'coin_rain' | 'reflex_turbo' | 'pipe_sprint' | 'race' | 'arena';

export const PARTY_MINIGAMES: PartyMinigameId[] = [
  'coin_rain',
  'reflex_turbo',
  'pipe_sprint',
  'race',
  'arena',
];

export const PARTY_BOARD_TILES: PartyTileDef[] = [
  { index: 0, type: 'start', value: 10 },
  { index: 1, type: 'coins', value: 8 },
  { index: 2, type: 'normal', value: 0 },
  { index: 3, type: 'boost', value: 2 },
  { index: 4, type: 'minigame', value: 0 },
  { index: 5, type: 'coins', value: 12 },
  { index: 6, type: 'trap', value: 6 },
  { index: 7, type: 'star', value: 1 },
  { index: 8, type: 'normal', value: 0 },
  { index: 9, type: 'coins', value: 10 },
  { index: 10, type: 'back', value: 1 },
  { index: 11, type: 'minigame', value: 0 },
  { index: 12, type: 'boost', value: 2 },
  { index: 13, type: 'trap', value: 8 },
  { index: 14, type: 'coins', value: 15 },
  { index: 15, type: 'star', value: 1 },
];

export function getDifficultyParams(difficulty: BotDifficulty) {
  if (difficulty === 'easy') {
    return {
      scorePerSec: 0.42,
      crashPerSec: 0.085,
      yAmp: 58,
      powerChancePerSec: 0.025,
      partyScoreFactor: 0.65,
      reflexMinMs: 360,
      reflexMaxMs: 680,
    };
  }
  if (difficulty === 'hard') {
    return {
      scorePerSec: 0.92,
      crashPerSec: 0.022,
      yAmp: 28,
      powerChancePerSec: 0.065,
      partyScoreFactor: 1.12,
      reflexMinMs: 185,
      reflexMaxMs: 320,
    };
  }
  return {
    scorePerSec: 0.66,
    crashPerSec: 0.048,
    yAmp: 42,
    powerChancePerSec: 0.042,
    partyScoreFactor: 0.88,
    reflexMinMs: 255,
    reflexMaxMs: 470,
  };
}

export function assignArenaTeams(players: LanPlayerState[]): LanPlayerState[] {
  const capped = players.slice(0, ARENA_MAX_PLAYERS);
  const half = Math.ceil(capped.length / 2);
  return capped.map((p, idx) => ({
    ...p,
    team: p.team === 'blue' || p.team === 'red' ? p.team : idx < half ? 'blue' : 'red',
    lives: typeof p.lives === 'number' ? p.lives : ARENA_MAX_LIVES,
  }));
}

export function createBotPlayers(
  count: number,
  difficulty: BotDifficulty,
  mode: MultiplayerMode,
  existingPlayers: LanPlayerState[] = [],
): LanPlayerState[] {
  const maxForMode = mode === 'arena' ? ARENA_MAX_PLAYERS : MAX_MULTIPLAYER_PLAYERS;
  const safeCount = Math.max(
    0,
    Math.min(MAX_MULTIPLAYER_BOTS, Math.min(count, maxForMode - existingPlayers.length)),
  );
  const usedColors = new Set(existingPlayers.map((p) => p.color));
  const usedNames = new Set(existingPlayers.map((p) => p.alias));
  const bots: LanPlayerState[] = [];
  const baseLives = mode === 'battle' ? BATTLE_MAX_LIVES : mode === 'arena' ? ARENA_MAX_LIVES : 1;

  for (let i = 0; i < safeCount; i++) {
    const teamIndex = existingPlayers.length + i;
    const assignedTeam =
      mode === 'arena' ? (teamIndex < Math.ceil(Math.min(ARENA_MAX_PLAYERS, existingPlayers.length + safeCount) / 2) ? 'blue' : 'red') : undefined;
    const color =
      mode === 'arena'
        ? assignedTeam === 'blue'
          ? i % 2 === 0
            ? '#38bdf8'
            : '#0ea5e9'
          : i % 2 === 0
            ? '#fb7185'
            : '#f43f5e'
        : BOT_COLORS.find((c) => !usedColors.has(c)) ?? BOT_COLORS[teamIndex % BOT_COLORS.length];
    usedColors.add(color);
    let alias = BOT_NAMES[i % BOT_NAMES.length];
    if (usedNames.has(alias)) {
      alias = `${alias}${i + 1}`;
    }
    usedNames.add(alias);
    const skinId = VALID_SKIN_IDS[(i * 2 + 1) % VALID_SKIN_IDS.length] as BirdSkinId;
    bots.push({
      id: `bot_${i + 1}`,
      alias,
      skinId,
      color,
      isHost: false,
      isBot: true,
      botDifficulty: difficulty,
      y: 185 + ((i % 3) - 1) * 48,
      vy: 0,
      angle: 0,
      score: 0,
      alive: true,
      lives: baseLives,
      ...(assignedTeam ? { team: assignedTeam } : {}),
      activePowerUp: null,
      raceProgress: mode === 'race' ? 0 : undefined,
      raceLap: mode === 'race' ? 1 : undefined,
      raceFinished: mode === 'race' ? false : undefined,
      raceFinishMs: mode === 'race' ? 0 : undefined,
    });
  }
  return bots;
}

export function initBotRuntimes(
  bots: LanPlayerState[],
  difficulty: BotDifficulty,
): BotRuntimeState[] {
  const params = getDifficultyParams(difficulty);
  return bots.map((player, idx) => ({
    player: { ...player },
    phase: idx * 1.15,
    targetY: player.y,
    scoreAccum: 0,
    respawnTimer: 0,
    crashRate: params.crashPerSec * (0.85 + (idx % 3) * 0.14),
    flapRate: params.scorePerSec * (0.88 + (idx % 4) * 0.08),
    raceTurboTimer: 0,
    raceSlowTimer: 0,
    raceElapsed: 0,
  }));
}

export function stepBotFlight(
  runtime: BotRuntimeState,
  mode: MultiplayerMode,
  dt: number,
  elapsed: number,
  humanScore: number,
): LanPlayerState {
  const p = runtime.player;
  const diff = p.botDifficulty ?? 'normal';
  const params = getDifficultyParams(diff);

  if (runtime.respawnTimer > 0) {
    runtime.respawnTimer = Math.max(0, runtime.respawnTimer - dt);
  }

  if (!p.alive) {
    // Gently let eliminated bots settle
    p.vy = Math.min(400, p.vy + 750 * dt);
    p.y = Math.min(410, p.y + p.vy * dt);
    p.angle = Math.min(1.4, p.angle + dt * 2.5);
    return { ...p };
  }

  // Smooth wave flight pattern simulating pipe dodging
  const wave =
    Math.sin(elapsed * 2.1 + runtime.phase) * params.yAmp +
    Math.cos(elapsed * 0.9 + runtime.phase * 1.7) * (params.yAmp * 0.45);
  const desiredY = Math.max(70, Math.min(350, 200 + wave));
  const prevY = p.y;
  p.y += (desiredY - p.y) * Math.min(1, dt * 4.5);
  p.vy = Math.max(-450, Math.min(450, (p.y - prevY) / Math.max(0.016, dt)));
  p.angle = Math.max(-0.55, Math.min(0.8, p.vy / 520));

  // Score accumulation slightly paced with difficulty
  runtime.scoreAccum += runtime.flapRate * dt;
  if (runtime.scoreAccum >= 1) {
    const add = Math.floor(runtime.scoreAccum);
    runtime.scoreAccum -= add;
    p.score += add;
  }

  // Occasional power-up pickup for steal interaction
  if (!p.activePowerUp && Math.random() < params.powerChancePerSec * dt) {
    p.activePowerUp = POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)];
  }

  // Race mode bot progression (3 laps, auto turbo bursts, laser slow penalties, never eliminated)
  if (mode === 'race') {
    runtime.raceElapsed = (runtime.raceElapsed ?? 0) + dt;
    runtime.raceTurboTimer = Math.max(0, (runtime.raceTurboTimer ?? 0) - dt);
    runtime.raceSlowTimer = Math.max(0, (runtime.raceSlowTimer ?? 0) - dt);
    if (p.raceFinished) {
      return { ...p };
    }
    const baseSpeedFactor = diff === 'hard' ? 0.105 : diff === 'easy' ? 0.072 : 0.089;
    if (runtime.raceTurboTimer <= 0 && Math.random() < params.powerChancePerSec * dt * 1.4) {
      runtime.raceTurboTimer = 2.1;
      p.activePowerUp = 'turbo';
    } else if (runtime.raceTurboTimer <= 0 && p.activePowerUp === 'turbo') {
      p.activePowerUp = null;
    }
    // Simulated pipe bounce slow-down
    if (runtime.raceSlowTimer <= 0 && elapsed > 2.5 && Math.random() < runtime.crashRate * 0.75 * dt) {
      runtime.raceSlowTimer = 1.25;
    }
    const turboBoost = runtime.raceTurboTimer > 0 ? 1.45 : 1;
    const slowPenalty = runtime.raceSlowTimer > 0 ? 0.56 : 1;
    const nextProg = (p.raceProgress ?? 0) + baseSpeedFactor * turboBoost * slowPenalty * dt;
    if (nextProg >= 3) {
      p.raceProgress = 3;
      p.raceLap = 3;
      p.raceFinished = true;
      p.raceFinishMs = Math.round((runtime.raceElapsed ?? 0) * 1000);
    } else {
      p.raceProgress = nextProg;
      p.raceLap = Math.min(3, Math.floor(nextProg) + 1);
    }
    return { ...p };
  }

  // Arena bots stay alive against pipes; projectile hits handled in engine
  if (mode === 'arena') {
    return { ...p };
  }

  // Crash chance after initial warm-up (only once player has passed ~2 sec / score >= 1)
  const effectiveWarmup = elapsed > 3.5 || humanScore >= 1;
  if (effectiveWarmup && runtime.respawnTimer <= 0 && Math.random() < runtime.crashRate * dt) {
    if (p.activePowerUp === 'shield' || p.activePowerUp === 'snowball') {
      // Bot shield absorbs hit
      p.activePowerUp = null;
      runtime.respawnTimer = 1.6;
    } else if (mode === 'battle') {
      const curLives = p.lives ?? BATTLE_MAX_LIVES;
      const nextLives = Math.max(0, curLives - 1);
      p.lives = nextLives;
      if (nextLives <= 0) {
        p.alive = false;
      } else {
        // Keep score, respawn cleanly in mid air with invulnerability window
        p.y = 195;
        p.vy = -120;
        p.angle = -0.25;
        runtime.respawnTimer = 2.0;
      }
    } else {
      p.alive = false;
    }
  }

  return { ...p };
}

export function computeMultiplayerStandings(
  players: LanPlayerState[],
  mode: MultiplayerMode,
): { sorted: LanPlayerState[]; winner: LanPlayerState | null; reason: 'last_alive' | 'high_score' } {
  const sorted = [...players].sort((a, b) => {
    if (mode === 'race') {
      const aFin = a.raceFinished ? 1 : 0;
      const bFin = b.raceFinished ? 1 : 0;
      if (bFin !== aFin) return bFin - aFin;
      if (aFin && bFin) {
        return (a.raceFinishMs ?? Number.MAX_SAFE_INTEGER) - (b.raceFinishMs ?? Number.MAX_SAFE_INTEGER);
      }
      const progDiff = (b.raceProgress ?? 0) - (a.raceProgress ?? 0);
      if (Math.abs(progDiff) > 0.0001) return progDiff;
      return b.score - a.score;
    }
    if (mode === 'battle' || mode === 'arena') {
      const aAlive = a.alive && (a.lives ?? 1) > 0 ? 1 : 0;
      const bAlive = b.alive && (b.lives ?? 1) > 0 ? 1 : 0;
      if (bAlive !== aAlive) return bAlive - aAlive;
      if ((b.lives ?? 0) !== (a.lives ?? 0)) return (b.lives ?? 0) - (a.lives ?? 0);
      return b.score - a.score;
    }
    if (b.score !== a.score) return b.score - a.score;
    return (b.alive ? 1 : 0) - (a.alive ? 1 : 0);
  });
  const aliveCount = sorted.filter((p) => p.alive && ((mode !== 'battle' && mode !== 'arena') || (p.lives ?? 1) > 0)).length;
  const reason: 'last_alive' | 'high_score' =
    (mode === 'battle' || mode === 'arena') && aliveCount <= 1 ? 'last_alive' : 'high_score';
  return { sorted, winner: sorted[0] ?? null, reason };
}

export function simulateBotMinigameScore(
  minigame: PartyMinigameId,
  difficulty: BotDifficulty,
): number {
  const params = getDifficultyParams(difficulty);
  if (minigame === 'coin_rain') {
    const base = 10 + Math.random() * 14;
    return Math.max(2, Math.round(base * params.partyScoreFactor));
  }
  if (minigame === 'reflex_turbo') {
    const base = 8 + Math.random() * 12;
    return Math.max(2, Math.round(base * params.partyScoreFactor));
  }
  if (minigame === 'race') {
    const base = 10 + Math.random() * 14;
    return Math.max(3, Math.round(base * params.partyScoreFactor));
  }
  if (minigame === 'arena') {
    const base = 8 + Math.random() * 12;
    return Math.max(2, Math.round(base * params.partyScoreFactor));
  }
  // pipe_sprint (classic flight with accelerating pipes)
  const base = 8 + Math.random() * 10;
  return Math.max(2, Math.round(base * params.partyScoreFactor));
}

export interface PartyParticipant {
  id: string;
  alias: string;
  color: string;
  skinId: BirdSkinId;
  isBot: boolean;
  isHost?: boolean;
  difficulty: BotDifficulty;
  pos: number;
  coins: number;
  stars: number;
}

export type PartyPhase =
  | 'board'
  | 'minigame_intro'
  | 'minigame_play'
  | 'minigame_outcome'
  | 'minigame_results'
  | 'finished';

export interface PartyMiniResult {
  id: string;
  alias: string;
  score: number;
  bonus: number;
  isBot: boolean;
  color: string;
  skinId: BirdSkinId;
}

export interface PartySyncState {
  participants: PartyParticipant[];
  round: number;
  turnIndex: number;
  phase: PartyPhase;
  diceValue: number | null;
  lastEvent: string;
  activeMinigame: PartyMinigameId;
  miniResults: PartyMiniResult[];
  lastMove?: {
    actorId: string;
    from: number;
    to: number;
    steps: number[];
    roll: number;
    seq: number;
  } | null;
  seq: number;
}

export type PartyPacket =
  | { kind: 'state'; state: PartySyncState }
  | { kind: 'roll_req'; actorId: string }
  | { kind: 'mg_score'; playerId: string; score: number; won?: boolean }
  | { kind: 'next_req'; playerId: string };

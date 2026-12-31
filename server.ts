import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS_PER_ROOM = 8;
const STEAL_COOLDOWN_MS = 2500;
const HTTP_PLAYER_TTL_MS = 25_000;
const MAX_PLAYER_EVENTS = 80;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_SKINS = new Set([
  'classic',
  'crimson',
  'emerald',
  'sapphire',
  'gold',
  'santa',
  'reindeer',
  'snowman',
  'phoenix',
  'celestial',
  'cup',
  'mug',
  'chalice',
  'dice',
  'monarch',
  'reactor',
  'arachnid',
  'stormer',
  'bones',
  'dealer',
  'jester',
  'angry_red',
  'angry_yellow',
  'angry_black',
  'angry_blue',
]);
const VALID_MAPS = new Set([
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
]);
const VALID_POWERS = new Set(['shield', 'snowball', 'magnet', 'slowmo', 'laser', 'turbo']);
const PLAYER_COLORS = [
  '#38bdf8',
  '#fb7185',
  '#34d399',
  '#c084fc',
  '#fb923c',
  '#f472b6',
  '#a3e635',
  '#22d3ee',
];

type LanPowerType = 'shield' | 'snowball' | 'magnet' | 'slowmo' | 'laser' | 'turbo';
type LanGameMode = 'classic' | 'battle' | 'party' | 'race' | 'arena';
const VALID_GAME_MODES = new Set<string>(['classic', 'battle', 'party', 'race', 'arena']);
const BATTLE_MAX_LIVES = 3;
const ARENA_MAX_PLAYERS = 4;

interface QueuedEvent {
  seq: number;
  payload: Record<string, unknown>;
}

interface RoomPlayer {
  id: string;
  transport: 'ws' | 'http';
  ws: WebSocket | null;
  alias: string;
  skinId: string;
  color: string;
  isHost: boolean;
  y: number;
  vy: number;
  angle: number;
  score: number;
  alive: boolean;
  lives: number;
  team?: 'blue' | 'red';
  activePowerUp: LanPowerType | null;
  raceProgress?: number;
  raceLap?: number;
  raceFinished?: boolean;
  raceFinishMs?: number;
  lastUpdate: number;
  lastSeen: number;
  events: QueuedEvent[];
  nextSeq: number;
}

interface LanRoom {
  code: string;
  hostId: string;
  status: 'lobby' | 'playing';
  gameMode: LanGameMode;
  seed: number;
  mapId: string;
  raceLevelIndex: number | null;
  raceRandom: boolean;
  players: Map<string, RoomPlayer>;
  stealCooldowns: Map<string, number>;
  createdAt: number;
}

const rooms = new Map<string, LanRoom>();

function sanitizeAlias(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return cleaned || 'Player';
}

function sanitizeSkin(raw: unknown): string {
  return typeof raw === 'string' && VALID_SKINS.has(raw) ? raw : 'classic';
}

function sanitizePower(raw: unknown): LanPowerType | null {
  return typeof raw === 'string' && VALID_POWERS.has(raw) ? (raw as LanPowerType) : null;
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeMap(raw: unknown): string {
  return typeof raw === 'string' && VALID_MAPS.has(raw) ? raw : 'default';
}

function sanitizeGameMode(raw: unknown): LanGameMode {
  return typeof raw === 'string' && VALID_GAME_MODES.has(raw) ? (raw as LanGameMode) : 'classic';
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, ROOM_ALPHABET.length);
      code += ROOM_ALPHABET[idx];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function getLocalIpv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

function serializePlayer(p: RoomPlayer) {
  return {
    id: p.id,
    alias: p.alias,
    skinId: p.skinId,
    color: p.color,
    isHost: p.isHost,
    y: p.y,
    vy: p.vy,
    angle: p.angle,
    score: p.score,
    alive: p.alive,
    lives: p.lives,
    ...(p.team ? { team: p.team } : {}),
    activePowerUp: p.activePowerUp,
    ...(typeof p.raceProgress === 'number' ? { raceProgress: p.raceProgress } : {}),
    ...(typeof p.raceLap === 'number' ? { raceLap: p.raceLap } : {}),
    ...(typeof p.raceFinished === 'boolean' ? { raceFinished: p.raceFinished } : {}),
    ...(typeof p.raceFinishMs === 'number' ? { raceFinishMs: p.raceFinishMs } : {}),
  };
}

function serializeRoom(room: LanRoom) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    gameMode: room.gameMode,
    seed: room.seed,
    mapId: room.mapId,
    raceLevelIndex: room.raceLevelIndex,
    raceRandom: room.raceRandom,
    players: Array.from(room.players.values()).map(serializePlayer),
  };
}

function safeSend(ws: WebSocket | null, payload: unknown) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore send errors on closing sockets
  }
}

function deliverToPlayer(p: RoomPlayer, payload: Record<string, unknown>) {
  if (p.transport === 'ws' && p.ws) {
    safeSend(p.ws, payload);
    return;
  }
  p.nextSeq += 1;
  p.events.push({ seq: p.nextSeq, payload });
  if (p.events.length > MAX_PLAYER_EVENTS) {
    p.events.splice(0, p.events.length - MAX_PLAYER_EVENTS);
  }
}

function broadcastRoom(room: LanRoom, payload: Record<string, unknown>, excludeId?: string) {
  for (const p of room.players.values()) {
    if (excludeId && p.id === excludeId) continue;
    deliverToPlayer(p, payload);
  }
}

function pickColor(room: LanRoom): string {
  const used = new Set(Array.from(room.players.values()).map((p) => p.color));
  for (const c of PLAYER_COLORS) {
    if (!used.has(c)) return c;
  }
  return PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
}

function createRoomInternal(
  playerId: string,
  aliasRaw: unknown,
  skinRaw: unknown,
  transport: 'ws' | 'http',
  ws: WebSocket | null,
  mapRaw?: unknown,
  gameModeRaw?: unknown,
  raceLevelIndexRaw?: unknown,
  raceRandomRaw?: unknown,
): LanRoom {
  const code = generateRoomCode();
  const now = Date.now();
  const gameMode = sanitizeGameMode(gameModeRaw);
  const initialLives = gameMode === 'battle' || gameMode === 'arena' ? BATTLE_MAX_LIVES : 1;
  const raceLevelIndex =
    typeof raceLevelIndexRaw === 'number' && Number.isInteger(raceLevelIndexRaw) && raceLevelIndexRaw >= 0 && raceLevelIndexRaw < 50
      ? raceLevelIndexRaw
      : null;
  const raceRandom = typeof raceRandomRaw === 'boolean' ? raceRandomRaw : raceLevelIndex === null;
  const player: RoomPlayer = {
    id: playerId,
    transport,
    ws,
    alias: sanitizeAlias(aliasRaw),
    skinId: sanitizeSkin(skinRaw),
    color: PLAYER_COLORS[0],
    isHost: true,
    y: 200,
    vy: 0,
    angle: 0,
    score: 0,
    alive: true,
    lives: initialLives,
    ...(gameMode === 'arena' ? { team: 'blue' as const } : {}),
    activePowerUp: null,
    lastUpdate: now,
    lastSeen: now,
    events: [],
    nextSeq: 0,
  };
  const room: LanRoom = {
    code,
    hostId: playerId,
    status: 'lobby',
    gameMode,
    seed: crypto.randomInt(1, 2147483000),
    mapId: sanitizeMap(mapRaw),
    raceLevelIndex,
    raceRandom,
    players: new Map([[playerId, player]]),
    stealCooldowns: new Map(),
    createdAt: now,
  };
  rooms.set(code, room);
  return room;
}

function joinRoomInternal(
  roomCodeRaw: unknown,
  playerId: string,
  aliasRaw: unknown,
  skinRaw: unknown,
  transport: 'ws' | 'http',
  ws: WebSocket | null,
): { ok: true; room: LanRoom; player: RoomPlayer } | { ok: false; code: 'ROOM_NOT_FOUND' | 'ROOM_FULL' } {
  const code = sanitizeCode(roomCodeRaw);
  const room = rooms.get(code);
  if (!room) return { ok: false, code: 'ROOM_NOT_FOUND' };
  const maxCap = room.gameMode === 'arena' ? ARENA_MAX_PLAYERS : MAX_PLAYERS_PER_ROOM;
  if (room.players.size >= maxCap) return { ok: false, code: 'ROOM_FULL' };
  const now = Date.now();
  const team: 'blue' | 'red' | undefined =
    room.gameMode === 'arena' ? (room.players.size % 2 === 1 ? 'red' : 'blue') : undefined;
  const player: RoomPlayer = {
    id: playerId,
    transport,
    ws,
    alias: sanitizeAlias(aliasRaw),
    skinId: sanitizeSkin(skinRaw),
    color: pickColor(room),
    isHost: false,
    y: 200,
    vy: 0,
    angle: 0,
    score: 0,
    alive: room.status === 'lobby',
    lives: room.gameMode === 'battle' || room.gameMode === 'arena' ? BATTLE_MAX_LIVES : 1,
    ...(team ? { team } : {}),
    activePowerUp: null,
    lastUpdate: now,
    lastSeen: now,
    events: [],
    nextSeq: 0,
  };
  room.players.set(playerId, player);
  return { ok: true, room, player };
}

function removePlayerFromRoom(playerId: string, currentCode: string | null) {
  if (!currentCode) return;
  const room = rooms.get(currentCode);
  if (!room) return;
  const removed = room.players.get(playerId);
  if (!removed) return;
  room.players.delete(playerId);

  if (room.players.size === 0) {
    rooms.delete(currentCode);
    return;
  }

  if (room.hostId === playerId) {
    const nextHost = room.players.values().next().value;
    if (nextHost) {
      room.hostId = nextHost.id;
      nextHost.isHost = true;
    }
  }

  broadcastRoom(room, {
    type: 'room_update',
    room: serializeRoom(room),
  });
}

function startMatchInternal(room: LanRoom, requesterId: string): boolean {
  if (room.hostId !== requesterId) return false;
  room.status = 'playing';
  room.seed = crypto.randomInt(1, 2147483000);
  room.stealCooldowns.clear();
  const initialLives = room.gameMode === 'battle' || room.gameMode === 'arena' ? BATTLE_MAX_LIVES : 1;
  const ordered = Array.from(room.players.values()).sort((a, b) => Number(b.isHost) - Number(a.isHost));
  const half = Math.max(1, Math.ceil(ordered.length / 2));
  ordered.forEach((p, idx) => {
    p.alive = true;
    p.lives = initialLives;
    if (room.gameMode === 'arena') {
      p.team = idx < half ? 'blue' : 'red';
    }
    p.score = 0;
    p.y = 200;
    p.vy = 0;
    p.angle = 0;
    p.activePowerUp = null;
    p.raceProgress = 0;
    p.raceLap = 1;
    p.raceFinished = false;
    p.raceFinishMs = 0;
  });
  broadcastRoom(room, {
    type: 'match_started',
    seed: room.seed,
    room: serializeRoom(room),
  });
  return true;
}

function applyPlayerStateInternal(room: LanRoom, me: RoomPlayer, msg: Record<string, unknown>) {
  const now = Date.now();
  me.y = clampNum(msg.y, -40, 600, me.y);
  me.vy = clampNum(msg.vy, -900, 900, me.vy);
  me.angle = clampNum(msg.angle, -2, 2.5, me.angle);
  me.score = Math.floor(clampNum(msg.score, 0, 99999, me.score));
  me.alive = typeof msg.alive === 'boolean' ? msg.alive : me.alive;
  if (typeof msg.lives === 'number') {
    me.lives = Math.floor(clampNum(msg.lives, 0, BATTLE_MAX_LIVES, me.lives));
  }
  if (msg.team === 'blue' || msg.team === 'red') {
    me.team = msg.team;
  }
  if (typeof msg.raceProgress === 'number') {
    me.raceProgress = clampNum(msg.raceProgress, 0, 4, me.raceProgress ?? 0);
  }
  if (typeof msg.raceLap === 'number') {
    me.raceLap = Math.floor(clampNum(msg.raceLap, 1, 3, me.raceLap ?? 1));
  }
  if (typeof msg.raceFinished === 'boolean') me.raceFinished = msg.raceFinished;
  if (typeof msg.raceFinishMs === 'number') {
    me.raceFinishMs = Math.floor(clampNum(msg.raceFinishMs, 0, 600_000, me.raceFinishMs ?? 0));
  }
  me.activePowerUp = sanitizePower(msg.activePowerUp);
  if (typeof msg.skinId === 'string') me.skinId = sanitizeSkin(msg.skinId);
  me.lastUpdate = now;
  me.lastSeen = now;

  broadcastRoom(
    room,
    {
      type: 'player_state',
      player: serializePlayer(me),
    },
    me.id,
  );
}

function handleLaserAttackInternal(room: LanRoom, me: RoomPlayer, targetIdRaw: unknown): boolean {
  if (room.status !== 'playing' || room.gameMode !== 'race') return false;
  const targetId = typeof targetIdRaw === 'string' ? targetIdRaw : '';
  if (!targetId || targetId === me.id) return false;
  const target = room.players.get(targetId);
  if (!target) return false;
  broadcastRoom(room, {
    type: 'laser_hit',
    attackerId: me.id,
    attackerAlias: me.alias,
    targetId: target.id,
  });
  return true;
}

function handleStealInternal(room: LanRoom, me: RoomPlayer, targetIdRaw: unknown): boolean {
  if (room.status !== 'playing' || !me.alive) return false;
  const targetId = typeof targetIdRaw === 'string' ? targetIdRaw : '';
  if (!targetId || targetId === me.id) return false;
  const target = room.players.get(targetId);
  if (!target || !target.alive || !target.activePowerUp) return false;

  const now = Date.now();
  const key = pairKey(me.id, targetId);
  const blockedUntil = room.stealCooldowns.get(key) ?? 0;
  if (now < blockedUntil) return false;

  const stolen = target.activePowerUp;
  target.activePowerUp = null;
  me.activePowerUp = stolen;
  room.stealCooldowns.set(key, now + STEAL_COOLDOWN_MS);

  broadcastRoom(room, {
    type: 'steal_confirmed',
    thiefId: me.id,
    thiefAlias: me.alias,
    targetId: target.id,
    targetAlias: target.alias,
    powerType: stolen,
  });
  return true;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Allow cross-origin LAN/browser requests safely for /api/lan/*
  app.use('/api/lan', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/lan/info', (_req, res) => {
    res.json({
      ok: true,
      port: PORT,
      localIps: getLocalIpv4Addresses(),
      activeRooms: rooms.size,
      supportsHttpPoll: true,
      supportsWs: true,
    });
  });

  // ---- HTTP polling fallback endpoints (shared rooms with WebSocket players!) ----
  app.post('/api/lan/room', (req, res) => {
    const playerId = crypto.randomBytes(6).toString('hex');
    const body = (req.body || {}) as Record<string, unknown>;
    const room = createRoomInternal(
      playerId,
      body.alias,
      body.skinId,
      'http',
      null,
      body.mapId,
      body.gameMode,
      body.raceLevelIndex,
      body.raceRandom,
    );
    res.json({
      ok: true,
      type: 'room_joined',
      playerId,
      room: serializeRoom(room),
      seq: 0,
    });
  });

  app.post('/api/lan/join', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const playerId = crypto.randomBytes(6).toString('hex');
    const result = joinRoomInternal(body.code, playerId, body.alias, body.skinId, 'http', null);
    if (!result.ok) {
      res.status(result.code === 'ROOM_FULL' ? 409 : 404).json({
        ok: false,
        type: 'error',
        code: result.code,
      });
      return;
    }
    broadcastRoom(
      result.room,
      { type: 'room_update', room: serializeRoom(result.room) },
      playerId,
    );
    res.json({
      ok: true,
      type: 'room_joined',
      playerId,
      room: serializeRoom(result.room),
      seq: 0,
    });
  });

  app.post('/api/lan/action', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const code = sanitizeCode(body.code);
    const playerId = typeof body.playerId === 'string' ? body.playerId : '';
    const action = typeof body.type === 'string' ? body.type : '';
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ ok: false, type: 'error', code: 'ROOM_NOT_FOUND' });
      return;
    }
    const me = room.players.get(playerId);
    if (!me) {
      res.status(404).json({ ok: false, type: 'room_left' });
      return;
    }
    me.lastSeen = Date.now();

    if (action === 'leave_room') {
      removePlayerFromRoom(playerId, code);
      res.json({ ok: true, type: 'room_left' });
      return;
    }
    if (action === 'start_match') {
      const started = startMatchInternal(room, playerId);
      res.json({ ok: started, room: serializeRoom(room) });
      return;
    }
    if (action === 'state') {
      applyPlayerStateInternal(room, me, body);
      res.json({ ok: true });
      return;
    }
    if (action === 'steal_request') {
      const ok = handleStealInternal(room, me, body.targetId);
      res.json({ ok });
      return;
    }
    if (action === 'laser_attack') {
      const ok = handleLaserAttackInternal(room, me, body.targetId);
      res.json({ ok });
      return;
    }
    if (action === 'update_profile') {
      me.alias = sanitizeAlias(body.alias);
      me.skinId = sanitizeSkin(body.skinId);
      broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
      res.json({ ok: true, room: serializeRoom(room) });
      return;
    }
    res.status(400).json({ ok: false, code: 'UNKNOWN_ACTION' });
  });

  app.get('/api/lan/poll', (req, res) => {
    const code = sanitizeCode(req.query.code);
    const playerId = typeof req.query.playerId === 'string' ? req.query.playerId : '';
    const since = Number(req.query.since || 0) || 0;
    const room = rooms.get(code);
    if (!room) {
      res.json({ ok: false, events: [{ type: 'room_left' }], seq: since });
      return;
    }
    const me = room.players.get(playerId);
    if (!me) {
      res.json({ ok: false, events: [{ type: 'room_left' }], seq: since });
      return;
    }
    me.lastSeen = Date.now();
    const pending = me.events.filter((e) => e.seq > since);
    const latestSeq = me.nextSeq;
    // Also prune acknowledged events to keep memory bounded
    if (since > 0) {
      me.events = me.events.filter((e) => e.seq > since);
    }
    res.json({
      ok: true,
      seq: latestSeq,
      room: serializeRoom(room),
      events: pending.map((e) => e.payload),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws/lan',
    maxPayload: 4096,
  });

  wss.on('error', (err) => {
    console.error('WebSocket server error:', err.message);
  });

  // Track alive connections for proxy/NAT cleanup
  const aliveSockets = new WeakMap<WebSocket, boolean>();

  wss.on('connection', (ws) => {
    const playerId = crypto.randomBytes(6).toString('hex');
    let activeRoomCode: string | null = null;
    aliveSockets.set(ws, true);

    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });

    safeSend(ws, { type: 'welcome', playerId });

    ws.on('message', (data) => {
      aliveSockets.set(ws, true);
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString('utf8')) as Record<string, unknown>;
      } catch {
        safeSend(ws, { type: 'error', code: 'INVALID_JSON' });
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'ping') {
        safeSend(ws, { type: 'pong', t: msg.t });
        return;
      }

      if (type === 'create_room') {
        if (activeRoomCode) {
          removePlayerFromRoom(playerId, activeRoomCode);
          activeRoomCode = null;
        }
        const room = createRoomInternal(
          playerId,
          msg.alias,
          msg.skinId,
          'ws',
          ws,
          msg.mapId,
          msg.gameMode,
          msg.raceLevelIndex,
          msg.raceRandom,
        );
        activeRoomCode = room.code;
        safeSend(ws, { type: 'room_joined', playerId, room: serializeRoom(room) });
        return;
      }

      if (type === 'join_room') {
        if (activeRoomCode) {
          removePlayerFromRoom(playerId, activeRoomCode);
          activeRoomCode = null;
        }
        const result = joinRoomInternal(msg.code, playerId, msg.alias, msg.skinId, 'ws', ws);
        if (!result.ok) {
          safeSend(ws, { type: 'error', code: result.code });
          return;
        }
        activeRoomCode = result.room.code;
        safeSend(ws, { type: 'room_joined', playerId, room: serializeRoom(result.room) });
        broadcastRoom(
          result.room,
          { type: 'room_update', room: serializeRoom(result.room) },
          playerId,
        );
        return;
      }

      if (type === 'leave_room') {
        removePlayerFromRoom(playerId, activeRoomCode);
        activeRoomCode = null;
        safeSend(ws, { type: 'room_left' });
        return;
      }

      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      if (!room) {
        activeRoomCode = null;
        return;
      }
      const me = room.players.get(playerId);
      if (!me) return;
      me.lastSeen = Date.now();

      if (type === 'update_profile') {
        me.alias = sanitizeAlias(msg.alias);
        me.skinId = sanitizeSkin(msg.skinId);
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        return;
      }

      if (type === 'start_match') {
        startMatchInternal(room, playerId);
        return;
      }

      if (type === 'state') {
        applyPlayerStateInternal(room, me, msg);
        return;
      }

      if (type === 'steal_request') {
        handleStealInternal(room, me, msg.targetId);
        return;
      }

      if (type === 'laser_attack') {
        handleLaserAttackInternal(room, me, msg.targetId);
      }
    });

    ws.on('close', () => {
      removePlayerFromRoom(playerId, activeRoomCode);
      activeRoomCode = null;
    });

    ws.on('error', () => {
      removePlayerFromRoom(playerId, activeRoomCode);
      activeRoomCode = null;
    });
  });

  // Periodic WebSocket heartbeat + stale HTTP player / room cleanup
  const heartbeatTimer = setInterval(() => {
    for (const client of wss.clients) {
      if (aliveSockets.get(client) === false) {
        client.terminate();
        continue;
      }
      aliveSockets.set(client, false);
      try {
        client.ping();
      } catch {
        client.terminate();
      }
    }

    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      for (const p of Array.from(room.players.values())) {
        if (p.transport === 'http' && now - p.lastSeen > HTTP_PLAYER_TTL_MS) {
          removePlayerFromRoom(p.id, code);
        }
      }
      if (room.players.size === 0 || now - room.createdAt > 1000 * 60 * 60 * 6) {
        rooms.delete(code);
      }
    }
  }, 15_000);
  heartbeatTimer.unref?.();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // In preview environments behind a proxy, Vite 8's /@vite/client still
    // tries to open a WebSocket to port 24678 even when hmr/ws are false.
    // Neutralize only Vite's internal dev WebSocket calls while preserving
    // all exported helpers (updateStyle, removeStyle, createHotContext, etc.).
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(/await\s+wsTransport\.connect\(handlers\);/g, 'return;')
          .replace(/await\s+wsTransport\.disconnect\(\);/g, 'return;')
          .replace(/\bwsTransport\.send\(data\);/g, 'return;')
          .replace(
            /const\s+socket\s*=\s*new\s+WebSocket\(socketUrl,\s*["']vite-ping["']\);/g,
            'return false;',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
          return next();
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Pixel Wing server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

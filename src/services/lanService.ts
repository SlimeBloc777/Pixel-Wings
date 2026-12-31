import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { VALID_MAP_IDS, VALID_SKIN_IDS } from '../game/constants';
import { ARENA_MAX_LIVES, ARENA_MAX_PLAYERS, assignArenaTeams } from '../game/multiplayer';
import type {
  ArenaTeam,
  BirdSkinId,
  LanPlayerState,
  LanRoomSnapshot,
  LanStealEvent,
  LanTransportMode,
  MapId,
  MultiplayerMode,
  PowerUpType,
} from '../game/types';

export interface LanCallbacks {
  onRoomUpdate: (room: LanRoomSnapshot | null, selfId: string | null) => void;
  onMatchStarted: (seed: number, room: LanRoomSnapshot) => void;
  onPlayerState: (player: LanPlayerState) => void;
  onStealConfirmed: (event: LanStealEvent) => void;
  onLaserHit?: (event: { attackerId: string; attackerAlias: string; targetId: string }) => void;
  onError: (code: string) => void;
  onConnectionChange: (connected: boolean, mode: LanTransportMode) => void;
}

interface OutgoingState {
  y: number;
  vy: number;
  angle: number;
  score: number;
  alive: boolean;
  lives?: number;
  team?: ArenaTeam;
  activePowerUp: PowerUpType | null;
  skinId: BirdSkinId;
  raceProgress?: number;
  raceLap?: number;
  raceFinished?: boolean;
  raceFinishMs?: number;
}

interface AndroidLanBridge {
  isAndroidApp?: () => boolean;
  lanCreateRoom?: (alias: string, skinId: string) => void;
  lanCreateRoomWithOptions?: (
    alias: string,
    skinId: string,
    gameMode: string,
    raceLevelIndex: number,
    raceRandom: boolean,
  ) => void;
  lanJoinRoom?: (ip: string, code: string, alias: string, skinId: string) => void;
  lanLeaveRoom?: () => void;
  lanStartMatch?: () => void;
  lanSendState?: (json: string) => void;
  lanRequestSteal?: (targetId: string, powerType: string) => void;
  lanSendLaserAttack?: (targetId: string) => void;
}

const BC_PALETTE = ['#38bdf8', '#fb7185', '#34d399', '#c084fc', '#fb923c', '#f472b6', '#a3e635', '#22d3ee'];
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_POWERS = new Set<string>(['shield', 'snowball', 'magnet', 'slowmo', 'laser', 'turbo']);

function getAndroidBridge(): AndroidLanBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { PixelWingAndroid?: AndroidLanBridge }).PixelWingAndroid;
  if (b && typeof b.isAndroidApp === 'function' && b.isAndroidApp()) return b;
  return null;
}

function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

function pickUniqueColor(players: Iterable<LanPlayerState>): string {
  const used = new Set<string>();
  let count = 0;
  for (const p of players) {
    used.add(p.color);
    count += 1;
  }
  for (const c of BC_PALETTE) {
    if (!used.has(c)) return c;
  }
  return BC_PALETTE[count % BC_PALETTE.length];
}

function isVerifiedAuthUser(): { uid: string } | null {
  const u = auth.currentUser;
  if (!u || !u.emailVerified) return null;
  return { uid: u.uid };
}

function sanitizeSkin(raw: unknown): BirdSkinId {
  return VALID_SKIN_IDS.includes(raw as BirdSkinId) ? (raw as BirdSkinId) : 'classic';
}

function sanitizeMap(raw: unknown): MapId {
  return VALID_MAP_IDS.includes(raw as MapId) ? (raw as MapId) : 'default';
}

function sanitizePower(raw: unknown): PowerUpType | null {
  return typeof raw === 'string' && VALID_POWERS.has(raw) ? (raw as PowerUpType) : null;
}

function clampNum(v: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function isAbortLike(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function sanitizeAlias(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return cleaned || 'Player';
}

function sanitizeColor(raw: unknown): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : BC_PALETTE[0];
}

function mapFirestoreErrorCode(err: unknown): string {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; message?: unknown }) : null;
  const code = typeof obj?.code === 'string' ? obj.code.toLowerCase() : '';
  const msg = typeof obj?.message === 'string' ? obj.message.toLowerCase() : String(err ?? '').toLowerCase();
  if (code.includes('permission') || msg.includes('permission') || msg.includes('insufficient')) {
    return 'FS_PERMISSION';
  }
  if (code.includes('resource-exhausted') || msg.includes('quota')) {
    return 'FS_QUOTA';
  }
  if (code.includes('unauthenticated') || msg.includes('unauth')) {
    return 'AUTH_NEEDED';
  }
  if (
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    msg.includes('offline') ||
    msg.includes('network')
  ) {
    return 'FS_OFFLINE';
  }
  return 'CONNECT_ERROR';
}

export class PixelWingLanClient {
  private callbacks: LanCallbacks;
  private mode: LanTransportMode = 'none';
  private ws: WebSocket | null = null;
  private wsRetryAfter = 0;
  private httpPollTimer: number | null = null;
  private httpSeq = 0;
  private httpStateInFlight = false;
  private httpLastStateAt = 0;
  private pendingAckTimer: number | null = null;
  private pendingAbort = false;
  private attemptNonce = 0;

  // Firestore fallback state
  private fsUnsubs: Unsubscribe[] = [];
  private fsSeenEvents = new Set<string>();
  private fsLastSeed = 0;
  private fsLastStatus: 'lobby' | 'playing' = 'lobby';
  private fsLastStateAt = 0;
  private fsLastAlive = true;
  private fsLastPower: PowerUpType | null = null;
  private fsStateInFlight = false;
  private fsStealCooldowns = new Map<string, number>();
  private fsAlias = 'Player';
  private fsSkin: BirdSkinId = 'classic';
  private fsColor = BC_PALETTE[0];
  private fsIsHost = false;

  // BroadcastChannel local tab fallback state
  private bc: BroadcastChannel | null = null;
  private selfId: string | null = null;
  private room: LanRoomSnapshot | null = null;
  private bcStealCooldowns = new Map<string, number>();
  private bcPlayers = new Map<string, LanPlayerState>();
  private bcAlias = 'Player';
  private bcSkin: BirdSkinId = 'classic';
  private bcHostRoomCode: string | null = null;
  private destroyed = false;

  constructor(callbacks: LanCallbacks) {
    this.callbacks = callbacks;
    this.bindAndroidReceiver();
  }

  public getMode(): LanTransportMode {
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.lanCreateRoom === 'function') return 'android';
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
      return isVerifiedAuthUser() ? 'firestore' : 'broadcast';
    }
    if (this.mode === 'http' || this.mode === 'firestore' || this.mode === 'broadcast') {
      return this.mode;
    }
    return 'ws';
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public getRoom(): LanRoomSnapshot | null {
    return this.room;
  }

  public async fetchLocalIps(): Promise<string[]> {
    const mode = this.getMode();
    if (mode === 'android' || mode === 'broadcast' || mode === 'firestore') return [];
    const controller = new AbortController();
    const to = window.setTimeout(() => controller.abort(), 2000);
    try {
      const res = await fetch('/api/lan/info', { cache: 'no-store', signal: controller.signal });
      if (!res.ok) return [];
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return [];
      const data = (await res.json()) as { localIps?: string[] };
      return Array.isArray(data.localIps) ? data.localIps : [];
    } catch {
      return [];
    } finally {
      window.clearTimeout(to);
    }
  }

  private clearPendingAck() {
    if (this.pendingAckTimer !== null) {
      window.clearTimeout(this.pendingAckTimer);
      this.pendingAckTimer = null;
    }
  }

  public cancelPending() {
    this.pendingAbort = true;
    this.attemptNonce += 1;
    this.clearPendingAck();
    this.stopHttpPolling();
    this.clearFirestoreListeners();
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.room && !this.room.hostId) {
      this.room = null;
    }
  }

  private bindAndroidReceiver() {
    if (typeof window === 'undefined') return;
    (window as unknown as { __PIXEL_WING_LAN_EVENT__?: (raw: string) => void }).__PIXEL_WING_LAN_EVENT__ =
      (raw: string) => {
        if (this.destroyed) return;
        try {
          const msg = JSON.parse(raw) as Record<string, unknown>;
          this.handleServerMessage(msg);
        } catch {
          // ignore malformed bridge event
        }
      };
  }

  private setMode(next: LanTransportMode) {
    if (this.mode !== next) {
      this.mode = next;
      this.callbacks.onConnectionChange(next !== 'none', next);
    }
  }

  private ensureWs(): Promise<WebSocket> {
    if (Date.now() < this.wsRetryAfter) {
      return Promise.reject(new Error('WS_UNAVAILABLE'));
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      let timeout: number | null = null;
      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        if (timeout !== null) window.clearTimeout(timeout);
        this.wsRetryAfter = Date.now() + 30_000;
        reject(err);
      };
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${proto}//${window.location.host}/ws/lan`;
        const socket = new WebSocket(url);
        this.ws = socket;

        timeout = window.setTimeout(() => {
          try {
            socket.close();
          } catch {
            // ignore
          }
          fail(new Error('CONNECT_TIMEOUT'));
        }, 2500);

        socket.onopen = () => {
          if (settled) return;
          settled = true;
          if (timeout !== null) window.clearTimeout(timeout);
          this.setMode('ws');
          resolve(socket);
        };
        socket.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
            this.handleServerMessage(msg);
          } catch {
            // ignore
          }
        };
        socket.onerror = () => {
          fail(new Error('CONNECT_ERROR'));
        };
        socket.onclose = () => {
          this.ws = null;
          if (!settled) {
            fail(new Error('CONNECT_CLOSED'));
          } else if (!this.destroyed && this.mode === 'ws') {
            this.callbacks.onConnectionChange(false, 'ws');
          }
        };
      } catch (err) {
        fail(err instanceof Error ? err : new Error('CONNECT_ERROR'));
      }
    });
  }

  private waitForWsAck(nonce: number, onTimeout: () => void) {
    this.clearPendingAck();
    this.pendingAckTimer = window.setTimeout(() => {
      if (this.destroyed || this.pendingAbort || nonce !== this.attemptNonce) return;
      this.wsRetryAfter = Date.now() + 30_000;
      try {
        this.ws?.close();
      } catch {
        // ignore
      }
      this.ws = null;
      onTimeout();
    }, 3000);
  }

  private startHttpPolling() {
    this.stopHttpPolling();
    const tick = async () => {
      if (this.destroyed || this.mode !== 'http' || !this.room || !this.selfId) return;
      try {
        const url = `/api/lan/poll?code=${encodeURIComponent(this.room.code)}&playerId=${encodeURIComponent(this.selfId)}&since=${this.httpSeq}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const data = (await res.json()) as {
          ok?: boolean;
          seq?: number;
          room?: LanRoomSnapshot;
          events?: Record<string, unknown>[];
        };
        if (typeof data.seq === 'number' && data.seq >= this.httpSeq) {
          this.httpSeq = data.seq;
        }
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            this.handleServerMessage(ev);
          }
        }
      } catch {
        // transient network hiccup; keep polling
      } finally {
        if (!this.destroyed && this.mode === 'http' && this.room) {
          const interval = this.room.status === 'playing' ? 110 : 650;
          this.httpPollTimer = window.setTimeout(() => {
            void tick();
          }, interval);
        }
      }
    };
    this.httpPollTimer = window.setTimeout(() => {
      void tick();
    }, 120);
  }

  private stopHttpPolling() {
    if (this.httpPollTimer !== null) {
      window.clearTimeout(this.httpPollTimer);
      this.httpPollTimer = null;
    }
  }

  private async postJson(
    path: string,
    body: Record<string, unknown>,
  ): Promise<{ status: number; data: Record<string, unknown> }> {
    const controller = new AbortController();
    const to = window.setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: controller.signal,
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('NOT_JSON');
      }
      const data = (await res.json()) as Record<string, unknown>;
      return { status: res.status, data };
    } finally {
      window.clearTimeout(to);
    }
  }

  // ---- Firestore Cloud Room Fallback (verified accounts, cross-device) ----

  private clearFirestoreListeners() {
    for (const unsub of this.fsUnsubs) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    this.fsUnsubs = [];
    this.fsSeenEvents.clear();
  }

  private attachFirestoreListeners(roomCode: string, myUid: string) {
    this.clearFirestoreListeners();
    const roomRef = doc(db, 'lanRooms', roomCode);
    const playersQ = query(
      collection(db, 'lanRooms', roomCode, 'players'),
      where('roomCode', '==', roomCode),
      limit(25),
    );
    const eventsQ = query(
      collection(db, 'lanRooms', roomCode, 'events'),
      where('roomCode', '==', roomCode),
      limit(25),
    );

    const unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (this.destroyed || this.mode !== 'firestore') return;
        if (!snap.exists()) {
          this.clearFirestoreListeners();
          this.room = null;
          this.callbacks.onRoomUpdate(null, this.selfId);
          return;
        }
        const d = snap.data();
        const status: 'lobby' | 'playing' = d.status === 'playing' ? 'playing' : 'lobby';
        const seed = clampNum(d.seed, 1, 2147483647, 1);
        const hostId = String(d.hostId || '');
        const mapId = sanitizeMap(d.mapId);
        const gameMode: MultiplayerMode =
          d.gameMode === 'battle' || d.gameMode === 'race' || d.gameMode === 'arena'
            ? d.gameMode
            : 'classic';
        const nextRoom: LanRoomSnapshot = {
          code: roomCode,
          hostId,
          status,
          gameMode,
          seed,
          mapId,
          players: this.room?.players ?? [],
        };
        const matchJustStarted =
          status === 'playing' && (this.fsLastStatus !== 'playing' || seed !== this.fsLastSeed);
        this.fsLastStatus = status;
        this.fsLastSeed = seed;
        this.room = nextRoom;
        this.clearPendingAck();
        if (matchJustStarted) {
          this.callbacks.onMatchStarted(seed, nextRoom);
        } else {
          this.callbacks.onRoomUpdate(nextRoom, myUid);
        }
      },
      (err) => {
        console.warn('Firestore lanRoom snapshot error:', { roomCode, code: (err as { code?: string })?.code });
        if (!this.destroyed && this.mode === 'firestore') {
          this.clearPendingAck();
          this.callbacks.onError(mapFirestoreErrorCode(err));
        }
      },
    );

    const unsubPlayers = onSnapshot(
      playersQ,
      (snap) => {
        if (this.destroyed || this.mode !== 'firestore') return;
        const players: LanPlayerState[] = [];
        for (const d of snap.docs) {
          const data = d.data();
          const p: LanPlayerState = {
            id: String(data.uid || d.id),
            alias: String(data.alias || 'Player').slice(0, 16),
            skinId: sanitizeSkin(data.skinId),
            color: typeof data.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color)
              ? data.color
              : '#38bdf8',
            isHost: Boolean(data.isHost),
            y: clampNum(data.y, -40, 600, 200),
            vy: clampNum(data.vy, -900, 900, 0),
            angle: clampNum(data.angle, -2.5, 2.5, 0),
            score: Math.floor(clampNum(data.score, 0, 99999, 0)),
            alive: Boolean(data.alive),
            ...(typeof data.lives === 'number' && Number.isFinite(data.lives)
              ? { lives: Math.min(3, Math.max(0, Math.floor(data.lives))) }
              : {}),
            ...(data.team === 'blue' || data.team === 'red' ? { team: data.team } : {}),
            activePowerUp: sanitizePower(data.activePowerUp),
          };
          players.push(p);
          if (p.id !== myUid) {
            this.callbacks.onPlayerState(p);
          }
        }
        if (this.room) {
          this.room = { ...this.room, players };
          this.callbacks.onRoomUpdate(this.room, myUid);
        }
      },
      (err) => {
        const mapped = mapFirestoreErrorCode(err);
        console.warn('Firestore lanPlayers snapshot error:', { roomCode, errorCode: mapped });
        if (!this.destroyed && this.mode === 'firestore' && (mapped === 'FS_PERMISSION' || mapped === 'FS_QUOTA')) {
          this.callbacks.onError(mapped);
        }
      },
    );

    const unsubEvents = onSnapshot(
      eventsQ,
      (snap) => {
        if (this.destroyed || this.mode !== 'firestore') return;
        for (const change of snap.docChanges()) {
          if (change.type !== 'added') continue;
          const id = change.doc.id;
          if (this.fsSeenEvents.has(id)) continue;
          this.fsSeenEvents.add(id);
          const d = change.doc.data();
          if (d.type !== 'steal_confirmed') continue;
          const powerType = sanitizePower(d.powerType);
          if (!powerType) continue;
          this.callbacks.onStealConfirmed({
            thiefId: String(d.thiefId || ''),
            thiefAlias: String(d.thiefAlias || 'Player'),
            targetId: String(d.targetId || ''),
            targetAlias: String(d.targetAlias || 'Player'),
            powerType,
          });
        }
      },
      (err) => {
        const mapped = mapFirestoreErrorCode(err);
        console.warn('Firestore lanEvents snapshot error:', { roomCode, errorCode: mapped });
        if (!this.destroyed && this.mode === 'firestore' && (mapped === 'FS_PERMISSION' || mapped === 'FS_QUOTA')) {
          this.callbacks.onError(mapped);
        }
      },
    );

    this.fsUnsubs = [unsubRoom, unsubPlayers, unsubEvents];
  }

  private async createFirestoreRoom(
    cleanAlias: string,
    skinId: BirdSkinId,
    mapId: MapId,
    gameMode: MultiplayerMode = 'classic',
  ): Promise<'created' | 'handled_error' | 'unavailable'> {
    const authUser = isVerifiedAuthUser();
    if (!authUser) return 'unavailable';
    const safeAlias = sanitizeAlias(cleanAlias);
    const safeSkin = sanitizeSkin(skinId);
    const safeMap = sanitizeMap(mapId);
    const safeMode: MultiplayerMode =
      gameMode === 'battle' || gameMode === 'race' || gameMode === 'arena' ? gameMode : 'classic';
    let step = 'get_room';
    let code = generateRoomCode();
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const snap = await getDoc(doc(db, 'lanRooms', code));
        if (!snap.exists()) break;
        code = generateRoomCode();
      }
      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      step = 'create_room';
      await setDoc(doc(db, 'lanRooms', code), {
        code,
        hostId: authUser.uid,
        status: 'lobby',
        seed,
        mapId: safeMap,
        gameMode: safeMode,
        maxPlayers: safeMode === 'arena' ? ARENA_MAX_PLAYERS : 8,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const selfColor = BC_PALETTE[0];
      step = 'create_player';
      await setDoc(doc(db, 'lanRooms', code, 'players', authUser.uid), {
        uid: authUser.uid,
        roomCode: code,
        alias: safeAlias,
        skinId: safeSkin,
        color: selfColor,
        isHost: true,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: true,
        ...(safeMode === 'arena' ? { team: 'blue', lives: ARENA_MAX_LIVES } : {}),
        activePowerUp: null,
        updatedAt: serverTimestamp(),
      });
      if (this.pendingAbort || this.destroyed) {
        void deleteDoc(doc(db, 'lanRooms', code, 'players', authUser.uid)).catch(() => {});
        void deleteDoc(doc(db, 'lanRooms', code)).catch(() => {});
        return 'handled_error';
      }
      this.setMode('firestore');
      this.selfId = authUser.uid;
      this.fsAlias = safeAlias;
      this.fsSkin = safeSkin;
      this.fsColor = selfColor;
      this.fsIsHost = true;
      this.fsLastSeed = seed;
      this.fsLastStatus = 'lobby';
      const selfPlayer: LanPlayerState = {
        id: authUser.uid,
        alias: safeAlias,
        skinId: safeSkin,
        color: selfColor,
        isHost: true,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: true,
        ...(safeMode === 'arena' ? { team: 'blue' as ArenaTeam, lives: ARENA_MAX_LIVES } : {}),
        activePowerUp: null,
      };
      this.room = { code, hostId: authUser.uid, status: 'lobby', gameMode: safeMode, seed, mapId: safeMap, players: [selfPlayer] };
      this.clearPendingAck();
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      this.attachFirestoreListeners(code, authUser.uid);
      return 'created';
    } catch (err) {
      const mapped = mapFirestoreErrorCode(err);
      console.warn('Firestore create room failed:', { step, code, errorCode: mapped });
      this.clearPendingAck();
      this.callbacks.onError(mapped);
      return 'handled_error';
    }
  }

  private async joinFirestoreRoom(
    cleanCode: string,
    cleanAlias: string,
    skinId: BirdSkinId,
  ): Promise<'joined' | 'handled_error' | 'unavailable'> {
    const authUser = isVerifiedAuthUser();
    if (!authUser) return 'unavailable';
    if (cleanCode.length !== 6) {
      this.clearPendingAck();
      this.callbacks.onError('ROOM_NOT_FOUND');
      return 'handled_error';
    }
    try {
      const roomRef = doc(db, 'lanRooms', cleanCode);
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) {
        this.clearPendingAck();
        this.callbacks.onError('ROOM_NOT_FOUND');
        return 'handled_error';
      }
      const rd = roomSnap.data();
      const playersSnap = await getDocs(
        query(
          collection(db, 'lanRooms', cleanCode, 'players'),
          where('roomCode', '==', cleanCode),
          limit(25),
        ),
      );
      const existingPlayers: LanPlayerState[] = playersSnap.docs.map((d) => {
        const pd = d.data();
        return {
          id: String(pd.uid || d.id),
          alias: String(pd.alias || 'Player'),
          skinId: sanitizeSkin(pd.skinId),
          color: typeof pd.color === 'string' ? pd.color : '#38bdf8',
          isHost: Boolean(pd.isHost),
          y: clampNum(pd.y, -40, 600, 200),
          vy: clampNum(pd.vy, -900, 900, 0),
          angle: clampNum(pd.angle, -2.5, 2.5, 0),
          score: Math.floor(clampNum(pd.score, 0, 99999, 0)),
          alive: Boolean(pd.alive),
          ...(typeof pd.lives === 'number' && Number.isFinite(pd.lives)
            ? { lives: Math.min(3, Math.max(0, Math.floor(pd.lives))) }
            : {}),
          ...(pd.team === 'blue' || pd.team === 'red' ? { team: pd.team } : {}),
          activePowerUp: sanitizePower(pd.activePowerUp),
        };
      });
      const roomMode: MultiplayerMode =
        rd.gameMode === 'battle' || rd.gameMode === 'race' || rd.gameMode === 'arena'
          ? rd.gameMode
          : 'classic';
      const alreadyIn = existingPlayers.some((p) => p.id === authUser.uid);
      const maxCap = roomMode === 'arena' ? ARENA_MAX_PLAYERS : 8;
      if (!alreadyIn && existingPlayers.length >= maxCap) {
        this.clearPendingAck();
        this.callbacks.onError('ROOM_FULL');
        return 'handled_error';
      }
      const safeAlias = sanitizeAlias(cleanAlias);
      const safeSkin = sanitizeSkin(skinId);
      const isHost = String(rd.hostId || '') === authUser.uid;
      const color = sanitizeColor(pickUniqueColor(existingPlayers));
      const alive = rd.status !== 'playing';
      const joinTeam: ArenaTeam | undefined =
        roomMode === 'arena' ? (existingPlayers.length % 2 === 1 ? 'red' : 'blue') : undefined;
      await setDoc(doc(db, 'lanRooms', cleanCode, 'players', authUser.uid), {
        uid: authUser.uid,
        roomCode: cleanCode,
        alias: safeAlias,
        skinId: safeSkin,
        color,
        isHost,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive,
        ...(joinTeam ? { team: joinTeam, lives: ARENA_MAX_LIVES } : {}),
        activePowerUp: null,
        updatedAt: serverTimestamp(),
      });
      if (this.pendingAbort || this.destroyed) {
        void deleteDoc(doc(db, 'lanRooms', cleanCode, 'players', authUser.uid)).catch(() => {});
        return 'handled_error';
      }
      this.setMode('firestore');
      this.selfId = authUser.uid;
      this.fsAlias = safeAlias;
      this.fsSkin = safeSkin;
      this.fsColor = color;
      this.fsIsHost = isHost;
      this.fsLastStatus = rd.status === 'playing' ? 'playing' : 'lobby';
      this.fsLastSeed = clampNum(rd.seed, 1, 2147483647, 1);
      const me: LanPlayerState = {
        id: authUser.uid,
        alias: safeAlias,
        skinId: safeSkin,
        color,
        isHost,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive,
        ...(joinTeam ? { team: joinTeam, lives: ARENA_MAX_LIVES } : {}),
        activePowerUp: null,
      };
      this.room = {
        code: cleanCode,
        hostId: String(rd.hostId || ''),
        status: this.fsLastStatus,
        gameMode: roomMode,
        seed: this.fsLastSeed,
        mapId: sanitizeMap(rd.mapId),
        players: [...existingPlayers.filter((p) => p.id !== authUser.uid), me],
      };
      this.clearPendingAck();
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      this.attachFirestoreListeners(cleanCode, authUser.uid);
      return 'joined';
    } catch (err) {
      const mapped = mapFirestoreErrorCode(err);
      console.warn('Firestore join room failed:', { code: cleanCode, errorCode: mapped });
      this.clearPendingAck();
      this.callbacks.onError(mapped);
      return 'handled_error';
    }
  }

  // ---- BroadcastChannel fallback (same browser tabs only) ----

  private ensureBroadcast(): BroadcastChannel {
    if (this.bc) return this.bc;
    this.setMode('broadcast');
    this.selfId = this.selfId || `tab_${Math.random().toString(36).slice(2, 8)}`;
    const ch = new BroadcastChannel('pixel_wing_lan_v1');
    this.bc = ch;
    ch.onmessage = (ev) => {
      const msg = ev.data as Record<string, unknown>;
      if (!msg || typeof msg !== 'object') return;
      this.handleBroadcastMessage(msg);
    };
    return ch;
  }

  private handleServerMessage(msg: Record<string, unknown>) {
    const type = String(msg.type || '');
    if (type === 'welcome' && typeof msg.playerId === 'string') {
      this.selfId = msg.playerId;
      return;
    }
    if (type === 'room_joined' && msg.room) {
      this.clearPendingAck();
      if (typeof msg.playerId === 'string') this.selfId = msg.playerId;
      this.room = msg.room as LanRoomSnapshot;
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      return;
    }
    if (type === 'room_update' && msg.room) {
      this.clearPendingAck();
      this.room = msg.room as LanRoomSnapshot;
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      return;
    }
    if (type === 'room_left') {
      this.clearPendingAck();
      this.stopHttpPolling();
      this.room = null;
      this.callbacks.onRoomUpdate(null, this.selfId);
      return;
    }
    if (type === 'match_started' && typeof msg.seed === 'number' && msg.room) {
      this.room = msg.room as LanRoomSnapshot;
      this.callbacks.onMatchStarted(msg.seed, this.room);
      return;
    }
    if (type === 'player_state' && msg.player) {
      const p = msg.player as LanPlayerState;
      if (this.room) {
        const idx = this.room.players.findIndex((item) => item.id === p.id);
        if (idx >= 0) this.room.players[idx] = p;
      }
      this.callbacks.onPlayerState(p);
      return;
    }
    if (type === 'steal_confirmed') {
      this.callbacks.onStealConfirmed({
        thiefId: String(msg.thiefId || ''),
        thiefAlias: String(msg.thiefAlias || ''),
        targetId: String(msg.targetId || ''),
        targetAlias: String(msg.targetAlias || ''),
        powerType: msg.powerType as PowerUpType,
      });
      return;
    }
    if (type === 'laser_hit') {
      this.callbacks.onLaserHit?.({
        attackerId: String(msg.attackerId || ''),
        attackerAlias: String(msg.attackerAlias || ''),
        targetId: String(msg.targetId || ''),
      });
      return;
    }
    if (type === 'error') {
      this.clearPendingAck();
      this.callbacks.onError(String(msg.code || 'CONNECT_ERROR'));
    }
  }

  private handleBroadcastMessage(msg: Record<string, unknown>) {
    const type = String(msg.type || '');
    const code = String(msg.code || '');
    if (type === 'bc_join' && this.bcHostRoomCode && code === this.bcHostRoomCode) {
      const player = msg.player as LanPlayerState;
      if (!player || !player.id) return;
      const maxCap = this.room?.gameMode === 'arena' ? ARENA_MAX_PLAYERS : 8;
      if (this.bcPlayers.size >= maxCap && !this.bcPlayers.has(player.id)) {
        this.bc?.postMessage({ type: 'bc_error', code, playerId: player.id, error: 'ROOM_FULL' });
        return;
      }
      player.color = pickUniqueColor(this.bcPlayers.values());
      player.isHost = false;
      player.alive = this.room?.status === 'lobby';
      this.bcPlayers.set(player.id, player);
      const rawPlayers = Array.from(this.bcPlayers.values());
      const playersOut =
        this.room?.gameMode === 'arena' ? assignArenaTeams(rawPlayers) : rawPlayers;
      if (this.room?.gameMode === 'arena') {
        for (const p of playersOut) this.bcPlayers.set(p.id, p);
      }
      const room: LanRoomSnapshot = {
        code: this.bcHostRoomCode,
        hostId: this.selfId!,
        status: this.room?.status ?? 'lobby',
        gameMode: this.room?.gameMode ?? 'classic',
        seed: this.room?.seed ?? 12345,
        mapId: this.room?.mapId ?? 'default',
        players: playersOut,
      };
      this.room = room;
      this.callbacks.onRoomUpdate(room, this.selfId);
      this.bc?.postMessage({ type: 'bc_room', code, room });
      return;
    }
    if (type === 'bc_error' && msg.playerId === this.selfId) {
      this.clearPendingAck();
      this.room = null;
      this.callbacks.onError(String(msg.error || 'ROOM_NOT_FOUND'));
      return;
    }
    if (type === 'bc_room' && this.room && code === this.room.code) {
      this.clearPendingAck();
      const nextRoom = msg.room as LanRoomSnapshot;
      this.room = nextRoom;
      this.callbacks.onRoomUpdate(nextRoom, this.selfId);
      return;
    }
    if (type === 'bc_leave' && this.bcHostRoomCode && code === this.bcHostRoomCode) {
      const pid = String(msg.playerId || '');
      this.bcPlayers.delete(pid);
      if (this.room) {
        this.room = { ...this.room, players: Array.from(this.bcPlayers.values()) };
        this.callbacks.onRoomUpdate(this.room, this.selfId);
        this.bc?.postMessage({ type: 'bc_room', code, room: this.room });
      }
      return;
    }
    if (type === 'bc_start' && this.room && code === this.room.code) {
      this.room = msg.room as LanRoomSnapshot;
      this.callbacks.onMatchStarted(Number(msg.seed || 1), this.room);
      return;
    }
    if (type === 'bc_state' && this.room && code === this.room.code) {
      const p = msg.player as LanPlayerState;
      if (!p || p.id === this.selfId) return;
      if (this.bcHostRoomCode) this.bcPlayers.set(p.id, p);
      this.callbacks.onPlayerState(p);
      return;
    }
    if (type === 'bc_steal_req' && this.bcHostRoomCode && code === this.bcHostRoomCode) {
      if (!this.room || this.room.status !== 'playing') return;
      const thiefId = String(msg.thiefId || '');
      const targetId = String(msg.targetId || '');
      const thief = this.bcPlayers.get(thiefId);
      const target = this.bcPlayers.get(targetId);
      if (!thief || !target || !thief.alive || !target.alive || !target.activePowerUp) return;
      const key = thiefId < targetId ? `${thiefId}|${targetId}` : `${targetId}|${thiefId}`;
      const now = Date.now();
      if (now < (this.bcStealCooldowns.get(key) ?? 0)) return;
      const stolen = target.activePowerUp;
      target.activePowerUp = null;
      thief.activePowerUp = stolen;
      this.bcStealCooldowns.set(key, now + 2500);
      const ev: LanStealEvent = {
        thiefId,
        thiefAlias: thief.alias,
        targetId,
        targetAlias: target.alias,
        powerType: stolen,
      };
      this.callbacks.onStealConfirmed(ev);
      this.bc?.postMessage({ type: 'bc_steal_ok', code, event: ev });
      return;
    }
    if (type === 'bc_steal_ok' && this.room && code === this.room.code) {
      this.callbacks.onStealConfirmed(msg.event as LanStealEvent);
      return;
    }
    if (type === 'bc_laser_hit' && this.room && code === this.room.code) {
      this.callbacks.onLaserHit?.({
        attackerId: String(msg.attackerId || ''),
        attackerAlias: String(msg.attackerAlias || ''),
        targetId: String(msg.targetId || ''),
      });
    }
  }

  private createBroadcastRoom(
    cleanAlias: string,
    skinId: BirdSkinId,
    mapId: MapId,
    gameMode: MultiplayerMode = 'classic',
    raceLevelIndex: number | null = null,
    raceRandom = true,
  ) {
    this.clearPendingAck();
    const ch = this.ensureBroadcast();
    this.bcAlias = cleanAlias;
    this.bcSkin = skinId;
    const code = generateRoomCode();
    this.bcHostRoomCode = code;
    const self: LanPlayerState = {
      id: this.selfId!,
      alias: cleanAlias,
      skinId,
      color: '#38bdf8',
      isHost: true,
      y: 200,
      vy: 0,
      angle: 0,
      score: 0,
      alive: true,
      lives: gameMode === 'battle' || gameMode === 'arena' ? 3 : 1,
      ...(gameMode === 'arena' ? { team: 'blue' as ArenaTeam } : {}),
      activePowerUp: null,
      ...(gameMode === 'race' ? { raceProgress: 0, raceLap: 1, raceFinished: false, raceFinishMs: 0 } : {}),
    };
    this.bcPlayers = new Map([[self.id, self]]);
    this.room = {
      code,
      hostId: self.id,
      status: 'lobby',
      gameMode,
      seed: 1,
      mapId,
      raceLevelIndex,
      raceRandom,
      players: [self],
    };
    this.callbacks.onRoomUpdate(this.room, this.selfId);
    ch.postMessage({ type: 'bc_room', code, room: this.room });
  }

  private joinBroadcastRoom(
    cleanCode: string,
    cleanAlias: string,
    skinId: BirdSkinId,
    nonce: number,
    fallbackErrorCode: string,
  ) {
    const ch = this.ensureBroadcast();
    this.bcAlias = cleanAlias;
    this.bcSkin = skinId;
    this.bcHostRoomCode = null;
    const self: LanPlayerState = {
      id: this.selfId!,
      alias: cleanAlias,
      skinId,
      color: '#fb7185',
      isHost: false,
      y: 200,
      vy: 0,
      angle: 0,
      score: 0,
      alive: true,
      activePowerUp: null,
    };
    this.room = { code: cleanCode, hostId: '', status: 'lobby', seed: 1, players: [self] };
    ch.postMessage({ type: 'bc_join', code: cleanCode, player: self });

    // Never hang indefinitely waiting for a local tab host that may not exist
    this.clearPendingAck();
    this.pendingAckTimer = window.setTimeout(() => {
      if (this.destroyed || this.pendingAbort || nonce !== this.attemptNonce) return;
      if (this.room && !this.room.hostId) {
        this.room = null;
        this.callbacks.onError(fallbackErrorCode);
      }
    }, 2200);
  }

  private async tryHttpAndFallbacksCreate(
    cleanAlias: string,
    skinId: BirdSkinId,
    mapId: MapId,
    gameMode: MultiplayerMode,
    nonce: number,
    raceLevelIndex: number | null,
    raceRandom: boolean,
  ) {
    if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;

    // 2) Try HTTP polling fallback (works even when WebSocket upgrades are blocked)
    try {
      const { status, data } = await this.postJson('/api/lan/room', {
        alias: cleanAlias,
        skinId,
        mapId,
        gameMode,
        raceLevelIndex,
        raceRandom,
      });
      if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;
      if (status >= 200 && status < 300 && data.room && typeof data.playerId === 'string') {
        this.setMode('http');
        this.selfId = data.playerId;
        this.httpSeq = Number(data.seq || 0);
        this.room = {
          ...(data.room as LanRoomSnapshot),
          mapId,
          gameMode,
          raceLevelIndex,
          raceRandom,
        };
        this.clearPendingAck();
        this.callbacks.onRoomUpdate(this.room, this.selfId);
        this.startHttpPolling();
        return;
      }
    } catch (err) {
      if (isAbortLike(err) && this.pendingAbort) return;
    }

    if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;

    // 3) Try Firestore cross-device room fallback (signed-in verified accounts)
    const cloudResult = await this.createFirestoreRoom(cleanAlias, skinId, mapId, gameMode);
    if (cloudResult !== 'unavailable' || this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) {
      return;
    }

    // 4) Local same-browser tab fallback (only when not signed in with a verified account)
    this.createBroadcastRoom(cleanAlias, skinId, mapId, gameMode, raceLevelIndex, raceRandom);
  }

  private async tryHttpAndFallbacksJoin(
    cleanCode: string,
    cleanAlias: string,
    skinId: BirdSkinId,
    nonce: number,
  ) {
    if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;

    // 2) Try HTTP polling fallback
    try {
      const { status, data } = await this.postJson('/api/lan/join', {
        code: cleanCode,
        alias: cleanAlias,
        skinId,
      });
      if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;
      if (status >= 200 && status < 300 && data.room && typeof data.playerId === 'string') {
        this.setMode('http');
        this.selfId = data.playerId;
        this.httpSeq = Number(data.seq || 0);
        this.room = data.room as LanRoomSnapshot;
        this.clearPendingAck();
        this.callbacks.onRoomUpdate(this.room, this.selfId);
        this.startHttpPolling();
        return;
      }
      if (data.type === 'error' && typeof data.code === 'string') {
        this.setMode('http');
        this.clearPendingAck();
        this.callbacks.onError(data.code);
        return;
      }
    } catch (err) {
      if (isAbortLike(err) && this.pendingAbort) return;
    }

    if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;

    // 3) Try Firestore cross-device room fallback (verified accounts)
    const fsResult = await this.joinFirestoreRoom(cleanCode, cleanAlias, skinId);
    if (fsResult !== 'unavailable' || this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) {
      return;
    }

    // 4) Check local same-browser tab host with strict timeout
    const fallbackErr = isVerifiedAuthUser() ? 'ROOM_NOT_FOUND' : 'AUTH_NEEDED';
    this.joinBroadcastRoom(cleanCode, cleanAlias, skinId, nonce, fallbackErr);
  }

  public async createRoom(
    alias: string,
    skinId: BirdSkinId,
    mapId: MapId = 'default',
    gameMode: MultiplayerMode = 'classic',
    raceLevelIndex: number | null = null,
    raceRandom = true,
  ): Promise<void> {
    this.pendingAbort = false;
    const nonce = ++this.attemptNonce;
    this.clearPendingAck();
    const cleanAlias = alias.trim().slice(0, 16) || 'Player';
    const targetMode = this.getMode();

    if (targetMode === 'android') {
      this.setMode('android');
      const bridge = getAndroidBridge();
      if (typeof bridge?.lanCreateRoomWithOptions === 'function') {
        bridge.lanCreateRoomWithOptions(
          cleanAlias,
          skinId,
          gameMode,
          raceLevelIndex === null ? -1 : raceLevelIndex,
          raceRandom,
        );
      } else {
        bridge?.lanCreateRoom?.(cleanAlias, skinId);
      }
      this.waitForWsAck(nonce, () => {
        this.callbacks.onError('TIMEOUT');
      });
      return;
    }
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
      const cloudRes = await this.createFirestoreRoom(cleanAlias, skinId, mapId, gameMode);
      if (cloudRes !== 'unavailable') return;
      this.createBroadcastRoom(cleanAlias, skinId, mapId, gameMode, raceLevelIndex, raceRandom);
      return;
    }

    // 1) Try WebSocket first (fastest real-time) with ack watchdog
    if (Date.now() >= this.wsRetryAfter) {
      try {
        const ws = await this.ensureWs();
        if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;
        ws.send(
          JSON.stringify({
            type: 'create_room',
            alias: cleanAlias,
            skinId,
            mapId,
            gameMode,
            raceLevelIndex,
            raceRandom,
          }),
        );
        this.waitForWsAck(nonce, () => {
          void this.tryHttpAndFallbacksCreate(
            cleanAlias,
            skinId,
            mapId,
            gameMode,
            nonce,
            raceLevelIndex,
            raceRandom,
          );
        });
        return;
      } catch {
        // Fall through to HTTP -> Firestore -> BroadcastChannel
      }
    }

    await this.tryHttpAndFallbacksCreate(
      cleanAlias,
      skinId,
      mapId,
      gameMode,
      nonce,
      raceLevelIndex,
      raceRandom,
    );
  }

  public async joinRoom(
    code: string,
    alias: string,
    skinId: BirdSkinId,
    hostIp?: string,
  ): Promise<void> {
    this.pendingAbort = false;
    const nonce = ++this.attemptNonce;
    this.clearPendingAck();
    const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const cleanAlias = alias.trim().slice(0, 16) || 'Player';
    const targetMode = this.getMode();

    if (targetMode === 'android') {
      this.setMode('android');
      getAndroidBridge()?.lanJoinRoom?.((hostIp || '').trim(), cleanCode, cleanAlias, skinId);
      this.waitForWsAck(nonce, () => {
        this.callbacks.onError('TIMEOUT');
      });
      return;
    }
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
      const fsRes = await this.joinFirestoreRoom(cleanCode, cleanAlias, skinId);
      if (fsRes !== 'unavailable') return;
      this.joinBroadcastRoom(
        cleanCode,
        cleanAlias,
        skinId,
        nonce,
        isVerifiedAuthUser() ? 'ROOM_NOT_FOUND' : 'AUTH_NEEDED',
      );
      return;
    }

    // 1) Try WebSocket first with ack watchdog
    if (Date.now() >= this.wsRetryAfter) {
      try {
        const ws = await this.ensureWs();
        if (this.pendingAbort || this.destroyed || nonce !== this.attemptNonce) return;
        ws.send(JSON.stringify({ type: 'join_room', code: cleanCode, alias: cleanAlias, skinId }));
        this.waitForWsAck(nonce, () => {
          void this.tryHttpAndFallbacksJoin(cleanCode, cleanAlias, skinId, nonce);
        });
        return;
      } catch {
        // Fall through to HTTP -> Firestore -> BroadcastChannel
      }
    }

    await this.tryHttpAndFallbacksJoin(cleanCode, cleanAlias, skinId, nonce);
  }

  public leaveRoom(emitCallback = true) {
    this.pendingAbort = true;
    this.attemptNonce += 1;
    this.clearPendingAck();
    this.stopHttpPolling();
    const prevRoom = this.room;
    const prevSelf = this.selfId;

    if (this.mode === 'android') {
      getAndroidBridge()?.lanLeaveRoom?.();
    } else if (this.mode === 'firestore' && prevRoom && prevSelf) {
      this.clearFirestoreListeners();
      const shouldDeleteRoom = this.fsIsHost && prevRoom.players.length <= 1;
      this.fsIsHost = false;
      this.mode = 'none';
      void deleteDoc(doc(db, 'lanRooms', prevRoom.code, 'players', prevSelf))
        .catch(() => {})
        .finally(() => {
          if (shouldDeleteRoom) {
            void deleteDoc(doc(db, 'lanRooms', prevRoom.code)).catch(() => {});
          }
        });
    } else if (this.mode === 'broadcast' && this.bc && prevRoom) {
      this.bc.postMessage({ type: 'bc_leave', code: prevRoom.code, playerId: prevSelf });
      this.bcHostRoomCode = null;
      this.bcPlayers.clear();
    } else if (this.mode === 'http' && prevRoom && prevSelf) {
      void this.postJson('/api/lan/action', {
        type: 'leave_room',
        code: prevRoom.code,
        playerId: prevSelf,
      }).catch(() => {});
    } else if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    }

    this.room = null;
    if (emitCallback && !this.destroyed) {
      this.callbacks.onRoomUpdate(null, this.selfId);
    }
  }

  public startMatch() {
    if (!this.room) return;
    if (this.mode === 'android') {
      getAndroidBridge()?.lanStartMatch?.();
      return;
    }
    if (this.mode === 'firestore' && this.selfId && this.room.hostId === this.selfId) {
      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      void updateDoc(doc(db, 'lanRooms', this.room.code), {
        status: 'playing',
        seed,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        console.warn('Firestore startMatch failed:', { code: this.room?.code, errorCode: mapFirestoreErrorCode(err) });
        this.callbacks.onError(mapFirestoreErrorCode(err));
      });
      return;
    }
    if (this.mode === 'broadcast' && this.bc && this.bcHostRoomCode) {
      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      for (const p of this.bcPlayers.values()) {
        p.alive = true;
        p.lives = this.room.gameMode === 'battle' || this.room.gameMode === 'arena' ? 3 : 1;
        p.score = 0;
        p.activePowerUp = null;
      }
      const nextPlayers =
        this.room.gameMode === 'arena'
          ? assignArenaTeams(Array.from(this.bcPlayers.values()))
          : Array.from(this.bcPlayers.values());
      this.room = {
        ...this.room,
        status: 'playing',
        seed,
        players: nextPlayers,
      };
      this.bc.postMessage({ type: 'bc_start', code: this.room.code, seed, room: this.room });
      this.callbacks.onMatchStarted(seed, this.room);
      return;
    }
    if (this.mode === 'http' && this.selfId) {
      void this.postJson('/api/lan/action', {
        type: 'start_match',
        code: this.room.code,
        playerId: this.selfId,
      }).catch(() => {});
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'start_match' }));
    }
  }

  public sendState(state: OutgoingState) {
    if (!this.room) return;
    if (this.mode === 'android') {
      getAndroidBridge()?.lanSendState?.(JSON.stringify(state));
      return;
    }
    if (this.mode === 'firestore' && this.selfId) {
      const now = Date.now();
      const urgent =
        state.alive !== this.fsLastAlive || state.activePowerUp !== this.fsLastPower;
      if (!urgent && (this.fsStateInFlight || now - this.fsLastStateAt < 220)) return;
      this.fsLastAlive = state.alive;
      this.fsLastPower = state.activePowerUp;
      this.fsLastStateAt = now;
      this.fsStateInFlight = true;
      const patch: Record<string, unknown> = {
        alias: sanitizeAlias(this.fsAlias),
        skinId: sanitizeSkin(state.skinId || this.fsSkin),
        color: sanitizeColor(this.fsColor),
        y: clampNum(state.y, -40, 600, 200),
        vy: clampNum(state.vy, -900, 900, 0),
        angle: clampNum(state.angle, -2.5, 2.5, 0),
        score: Math.floor(clampNum(state.score, 0, 99999, 0)),
        alive: Boolean(state.alive),
        activePowerUp: sanitizePower(state.activePowerUp),
        updatedAt: serverTimestamp(),
      };
      if (typeof state.lives === 'number' && Number.isFinite(state.lives)) {
        patch.lives = Math.min(3, Math.max(0, Math.floor(state.lives)));
      }
      if (state.team === 'blue' || state.team === 'red') {
        patch.team = state.team;
      }
      void updateDoc(doc(db, 'lanRooms', this.room.code, 'players', this.selfId), patch)
        .catch((err) => {
          console.warn('Firestore sendState failed:', { errorCode: mapFirestoreErrorCode(err) });
        })
        .finally(() => {
          this.fsStateInFlight = false;
        });
      return;
    }
    if (this.mode === 'broadcast' && this.bc && this.selfId) {
      const existing = this.bcPlayers.get(this.selfId);
      const self: LanPlayerState = {
        id: this.selfId,
        alias: this.bcAlias,
        skinId: state.skinId || this.bcSkin,
        color: existing?.color || (this.bcHostRoomCode ? '#38bdf8' : '#fb7185'),
        isHost: Boolean(this.bcHostRoomCode),
        y: state.y,
        vy: state.vy,
        angle: state.angle,
        score: state.score,
        alive: state.alive,
        lives: state.lives,
        ...(state.team ? { team: state.team } : existing?.team ? { team: existing.team } : {}),
        activePowerUp: state.activePowerUp,
        ...(typeof state.raceProgress === 'number' ? { raceProgress: state.raceProgress } : {}),
        ...(typeof state.raceLap === 'number' ? { raceLap: state.raceLap } : {}),
        ...(typeof state.raceFinished === 'boolean' ? { raceFinished: state.raceFinished } : {}),
        ...(typeof state.raceFinishMs === 'number' ? { raceFinishMs: state.raceFinishMs } : {}),
      };
      if (this.bcHostRoomCode) this.bcPlayers.set(this.selfId, self);
      this.bc.postMessage({ type: 'bc_state', code: this.room.code, player: self });
      return;
    }
    if (this.mode === 'http' && this.selfId) {
      const now = Date.now();
      if (this.httpStateInFlight || now - this.httpLastStateAt < 80) return;
      this.httpStateInFlight = true;
      this.httpLastStateAt = now;
      void this.postJson('/api/lan/action', {
        type: 'state',
        code: this.room.code,
        playerId: this.selfId,
        ...state,
      })
        .catch(() => {})
        .finally(() => {
          this.httpStateInFlight = false;
        });
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'state', ...state }));
    }
  }

  public requestSteal(targetId: string, powerType: PowerUpType) {
    if (!this.room) return;
    if (this.mode === 'android') {
      getAndroidBridge()?.lanRequestSteal?.(targetId, powerType);
      return;
    }
    if (this.mode === 'firestore' && this.selfId) {
      if (this.room.status !== 'playing' || targetId === this.selfId) return;
      const target = this.room.players.find((p) => p.id === targetId);
      const me = this.room.players.find((p) => p.id === this.selfId);
      if (!target || !me || !target.alive || !me.alive || !target.activePowerUp) return;
      const key = this.selfId < targetId ? `${this.selfId}|${targetId}` : `${targetId}|${this.selfId}`;
      const now = Date.now();
      if (now < (this.fsStealCooldowns.get(key) ?? 0)) return;
      this.fsStealCooldowns.set(key, now + 2500);
      void addDoc(collection(db, 'lanRooms', this.room.code, 'events'), {
        roomCode: this.room.code,
        type: 'steal_confirmed',
        thiefId: this.selfId,
        thiefAlias: sanitizeAlias(me.alias),
        targetId: target.id,
        targetAlias: sanitizeAlias(target.alias),
        powerType: sanitizePower(powerType) ?? target.activePowerUp,
        createdAt: serverTimestamp(),
      }).catch((err) => {
        console.warn('Firestore steal event failed:', { errorCode: mapFirestoreErrorCode(err) });
      });
      return;
    }
    if (this.mode === 'broadcast' && this.bc && this.selfId) {
      if (this.bcHostRoomCode) {
        this.handleBroadcastMessage({
          type: 'bc_steal_req',
          code: this.room.code,
          thiefId: this.selfId,
          targetId,
        });
      } else {
        this.bc.postMessage({
          type: 'bc_steal_req',
          code: this.room.code,
          thiefId: this.selfId,
          targetId,
        });
      }
      return;
    }
    if (this.mode === 'http' && this.selfId) {
      void this.postJson('/api/lan/action', {
        type: 'steal_request',
        code: this.room.code,
        playerId: this.selfId,
        targetId,
        powerType,
      }).catch(() => {});
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'steal_request', targetId, powerType }));
    }
  }

  public sendLaserAttack(targetId: string) {
    if (!this.room || !this.selfId || !targetId || targetId === this.selfId) return;
    if (this.mode === 'android') {
      getAndroidBridge()?.lanSendLaserAttack?.(targetId);
      return;
    }
    if (this.mode === 'broadcast' && this.bc) {
      const me = this.bcPlayers.get(this.selfId);
      this.bc.postMessage({
        type: 'bc_laser_hit',
        code: this.room.code,
        attackerId: this.selfId,
        attackerAlias: me?.alias ?? this.bcAlias,
        targetId,
      });
      return;
    }
    if (this.mode === 'http') {
      void this.postJson('/api/lan/action', {
        type: 'laser_attack',
        code: this.room.code,
        playerId: this.selfId,
        targetId,
      }).catch(() => {});
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'laser_attack', targetId }));
    }
  }

  public destroy() {
    this.destroyed = true;
    this.leaveRoom(false);
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
  }
}

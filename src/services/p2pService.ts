import {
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
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { VALID_MAP_IDS, VALID_SKIN_IDS } from '../game/constants';
import { BATTLE_MAX_LIVES } from '../game/multiplayer';
import type {
  BirdSkinId,
  LanPlayerState,
  LanRoomSnapshot,
  LanStealEvent,
  MapId,
  MultiplayerMode,
  PowerUpType,
} from '../game/types';

export interface P2PCallbacks {
  onRoomUpdate: (room: LanRoomSnapshot | null, selfId: string | null) => void;
  onMatchStarted: (seed: number, room: LanRoomSnapshot) => void;
  onPlayerState: (player: LanPlayerState) => void;
  onStealConfirmed: (event: LanStealEvent) => void;
  onLaserHit?: (event: { attackerId: string; attackerAlias: string; targetId: string }) => void;
  onError: (code: string) => void;
  onStatusChange: (status: 'idle' | 'connecting' | 'connected' | 'error') => void;
}

interface OutgoingP2PState {
  y: number;
  vy: number;
  angle: number;
  score: number;
  alive: boolean;
  lives?: number;
  activePowerUp: PowerUpType | null;
  skinId: BirdSkinId;
  raceProgress?: number;
  raceLap?: number;
  raceFinished?: boolean;
  raceFinishMs?: number;
}

const P2P_COLORS = [
  '#38bdf8',
  '#fb7185',
  '#34d399',
  '#c084fc',
  '#fb923c',
  '#f472b6',
  '#a3e635',
  '#22d3ee',
];
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_POWERS = new Set<string>(['shield', 'snowball', 'magnet', 'slowmo', 'laser', 'turbo']);
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];
const STEAL_COOLDOWN_MS = 2500;

function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

function sanitizeAlias(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || 'Player';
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

function sanitizeColor(raw: unknown): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : P2P_COLORS[0];
}

function pickUniqueColor(players: Iterable<LanPlayerState>): string {
  const used = new Set<string>();
  let count = 0;
  for (const p of players) {
    used.add(p.color);
    count += 1;
  }
  for (const c of P2P_COLORS) {
    if (!used.has(c)) return c;
  }
  return P2P_COLORS[count % P2P_COLORS.length];
}

function mapFsError(err: unknown): string {
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; message?: unknown }) : null;
  const code = typeof obj?.code === 'string' ? obj.code.toLowerCase() : '';
  const msg = typeof obj?.message === 'string' ? obj.message.toLowerCase() : String(err ?? '').toLowerCase();
  if (code.includes('permission') || msg.includes('permission')) return 'FS_PERMISSION';
  if (code.includes('resource-exhausted') || msg.includes('quota')) return 'FS_QUOTA';
  if (code.includes('unauthenticated')) return 'AUTH_NEEDED';
  if (code.includes('unavailable') || msg.includes('offline')) return 'FS_OFFLINE';
  return 'P2P_FAILED';
}

/**
 * Experimental WebRTC P2P multiplayer transport (maintenance/beta).
 * Uses Firestore strictly for initial room discovery + ephemeral SDP/ICE signaling.
 * Once RTCDataChannel opens, all live flight state & events travel directly P2P.
 */
export class PixelWingP2PClient {
  private callbacks: P2PCallbacks;
  private selfId: string | null = null;
  private isHost = false;
  private room: LanRoomSnapshot | null = null;
  private hostId: string | null = null;
  private alias = 'Player';
  private skinId: BirdSkinId = 'classic';
  private gameMode: MultiplayerMode = 'classic';
  private destroyed = false;

  // Star topology: host holds 1 peer connection per guest; guest holds 1 peer connection to host
  private peers = new Map<string, RTCPeerConnection>();
  private channels = new Map<string, RTCDataChannel>();
  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private stealCooldowns = new Map<string, number>();

  private unsubs: Unsubscribe[] = [];
  private seenSignals = new Set<string>();
  private createdSignalIds: { roomCode: string; id: string }[] = [];
  private connectTimer: number | null = null;
  private lastSendAt = 0;

  constructor(callbacks: P2PCallbacks) {
    this.callbacks = callbacks;
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public getRoom(): LanRoomSnapshot | null {
    return this.room;
  }

  private isVerifiedUser(): { uid: string } | null {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return null;
    return { uid: u.uid };
  }

  private clearListeners() {
    for (const u of this.unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
    this.unsubs = [];
    this.seenSignals.clear();
  }

  private clearConnectTimer() {
    if (this.connectTimer !== null) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private closeAllPeers() {
    for (const ch of this.channels.values()) {
      try {
        ch.close();
      } catch {
        // ignore
      }
    }
    this.channels.clear();
    for (const pc of this.peers.values()) {
      try {
        pc.close();
      } catch {
        // ignore
      }
    }
    this.peers.clear();
    this.pendingIce.clear();
  }

  private async cleanupSignals() {
    const batch = this.createdSignalIds.splice(0, this.createdSignalIds.length);
    for (const item of batch) {
      try {
        await deleteDoc(doc(db, 'lanRooms', item.roomCode, 'signals', item.id));
      } catch {
        // ignore cleanup failures
      }
    }
  }

  private async writeSignal(
    roomCode: string,
    toId: string,
    signalType: 'offer' | 'answer' | 'ice',
    data: unknown,
  ) {
    if (!this.selfId) return;
    const payload = JSON.stringify(data);
    if (payload.length > 8192 || payload.length < 2) return;
    const id = `sig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await setDoc(doc(db, 'lanRooms', roomCode, 'signals', id), {
        roomCode,
        fromId: this.selfId,
        toId,
        signalType,
        payload,
        createdAt: serverTimestamp(),
      });
      this.createdSignalIds.push({ roomCode, id });
    } catch (err) {
      console.warn('P2P signal write failed:', mapFsError(err));
    }
  }

  private sendJson(ch: RTCDataChannel | undefined, msg: Record<string, unknown>) {
    if (!ch || ch.readyState !== 'open') return;
    try {
      ch.send(JSON.stringify(msg));
    } catch {
      // ignore transient closed channel
    }
  }

  private broadcastP2P(msg: Record<string, unknown>, excludeId?: string) {
    for (const [peerId, ch] of this.channels.entries()) {
      if (excludeId && peerId === excludeId) continue;
      this.sendJson(ch, msg);
    }
  }

  private attachChannelHandlers(peerId: string, ch: RTCDataChannel) {
    this.channels.set(peerId, ch);

    ch.onopen = () => {
      this.clearConnectTimer();
      this.callbacks.onStatusChange('connected');
      if (!this.isHost && this.selfId) {
        // Introduce ourselves to the host once the data channel is open
        this.sendJson(ch, {
          type: 'p2p_hello',
          player: {
            id: this.selfId,
            alias: this.alias,
            skinId: this.skinId,
            color: P2P_COLORS[1],
            isHost: false,
            y: 200,
            vy: 0,
            angle: 0,
            score: 0,
            alive: this.room?.status !== 'playing',
            lives: this.gameMode === 'battle' ? BATTLE_MAX_LIVES : 1,
            activePowerUp: null,
          } satisfies LanPlayerState,
        });
      }
    };

    ch.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        this.handleP2PMessage(peerId, msg);
      } catch {
        // ignore malformed packet
      }
    };

    ch.onclose = () => {
      this.channels.delete(peerId);
      const pc = this.peers.get(peerId);
      if (pc) {
        try {
          pc.close();
        } catch {
          // ignore
        }
        this.peers.delete(peerId);
      }
      if (this.isHost && this.room) {
        const remaining = this.room.players.filter((p) => p.id !== peerId);
        this.room = { ...this.room, players: remaining };
        this.callbacks.onRoomUpdate(this.room, this.selfId);
        this.broadcastP2P({ type: 'p2p_room', room: this.room });
      }
    };
  }

  private handleP2PMessage(fromPeerId: string, msg: Record<string, unknown>) {
    const type = String(msg.type || '');
    if (type === 'p2p_hello' && this.isHost && this.room && msg.player) {
      const incoming = msg.player as LanPlayerState;
      if (this.room.players.length >= 8 && !this.room.players.some((p) => p.id === fromPeerId)) {
        return;
      }
      const player: LanPlayerState = {
        id: fromPeerId,
        alias: sanitizeAlias(incoming.alias),
        skinId: sanitizeSkin(incoming.skinId),
        color: sanitizeColor(pickUniqueColor(this.room.players)),
        isHost: false,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: this.room.status !== 'playing',
        lives: this.gameMode === 'battle' ? BATTLE_MAX_LIVES : 1,
        activePowerUp: null,
      };
      const others = this.room.players.filter((p) => p.id !== fromPeerId);
      this.room = { ...this.room, gameMode: this.gameMode, players: [...others, player] };
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      this.broadcastP2P({ type: 'p2p_room', room: this.room });
      return;
    }

    if (type === 'p2p_room' && !this.isHost && msg.room) {
      const incomingRoom = msg.room as LanRoomSnapshot;
      this.gameMode = incomingRoom.gameMode ?? 'classic';
      this.room = incomingRoom;
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      return;
    }

    if (type === 'p2p_start' && !this.isHost && msg.room && typeof msg.seed === 'number') {
      const incomingRoom = msg.room as LanRoomSnapshot;
      this.gameMode = incomingRoom.gameMode ?? 'classic';
      this.room = incomingRoom;
      this.callbacks.onMatchStarted(msg.seed, this.room);
      return;
    }

    if (type === 'p2p_state' && msg.player && this.room) {
      const p = msg.player as LanPlayerState;
      if (p.id === this.selfId) return;
      const idx = this.room.players.findIndex((item) => item.id === p.id);
      const nextPlayers = [...this.room.players];
      if (idx >= 0) nextPlayers[idx] = p;
      else nextPlayers.push(p);
      this.room = { ...this.room, players: nextPlayers };
      this.callbacks.onPlayerState(p);
      if (this.isHost) {
        this.broadcastP2P({ type: 'p2p_state', player: p }, fromPeerId);
      }
      return;
    }

    if (type === 'p2p_steal_req' && this.isHost && this.room) {
      const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
      this.resolveStealAsHost(fromPeerId, targetId);
      return;
    }

    if (type === 'p2p_steal_ok' && msg.event) {
      this.callbacks.onStealConfirmed(msg.event as LanStealEvent);
      return;
    }

    if (type === 'p2p_laser_hit' && typeof msg.targetId === 'string') {
      this.callbacks.onLaserHit?.({
        attackerId: String(msg.attackerId || fromPeerId),
        attackerAlias: String(msg.attackerAlias || 'Player'),
        targetId: msg.targetId,
      });
      if (this.isHost) {
        this.broadcastP2P(msg, fromPeerId);
      }
    }
  }

  private resolveStealAsHost(thiefId: string, targetId: string) {
    if (!this.room || this.room.status !== 'playing' || !targetId || targetId === thiefId) return;
    const thief = this.room.players.find((p) => p.id === thiefId);
    const target = this.room.players.find((p) => p.id === targetId);
    if (!thief || !target || !thief.alive || !target.alive || !target.activePowerUp) return;

    const key = thiefId < targetId ? `${thiefId}|${targetId}` : `${targetId}|${thiefId}`;
    const now = Date.now();
    if (now < (this.stealCooldowns.get(key) ?? 0)) return;
    this.stealCooldowns.set(key, now + STEAL_COOLDOWN_MS);

    const stolen = target.activePowerUp;
    target.activePowerUp = null;
    thief.activePowerUp = stolen;
    const ev: LanStealEvent = {
      thiefId,
      thiefAlias: thief.alias,
      targetId,
      targetAlias: target.alias,
      powerType: stolen,
    };
    this.callbacks.onStealConfirmed(ev);
    this.broadcastP2P({ type: 'p2p_steal_ok', event: ev });
  }

  private createPeerConnection(roomCode: string, remoteId: string): RTCPeerConnection {
    const existing = this.peers.get(remoteId);
    if (existing) {
      try {
        existing.close();
      } catch {
        // ignore
      }
    }
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.peers.set(remoteId, pc);

    pc.onicecandidate = (ev) => {
      if (ev.candidate && !this.destroyed) {
        void this.writeSignal(roomCode, remoteId, 'ice', ev.candidate.toJSON());
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        this.callbacks.onStatusChange('error');
        this.callbacks.onError('P2P_FAILED');
      }
    };

    pc.ondatachannel = (ev) => {
      this.attachChannelHandlers(remoteId, ev.channel);
    };

    return pc;
  }

  private async flushPendingIce(remoteId: string, pc: RTCPeerConnection) {
    const queued = this.pendingIce.get(remoteId);
    if (!queued || queued.length === 0) return;
    this.pendingIce.delete(remoteId);
    for (const c of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // ignore stale ICE candidate
      }
    }
  }

  private attachSignalListener(roomCode: string, myUid: string) {
    const signalsQ = query(
      collection(db, 'lanRooms', roomCode, 'signals'),
      where('roomCode', '==', roomCode),
      where('toId', '==', myUid),
      limit(30),
    );
    const unsub = onSnapshot(
      signalsQ,
      (snap) => {
        if (this.destroyed) return;
        for (const change of snap.docChanges()) {
          if (change.type !== 'added') continue;
          const sigId = change.doc.id;
          if (this.seenSignals.has(sigId)) continue;
          this.seenSignals.add(sigId);
          const d = change.doc.data();
          const fromId = String(d.fromId || '');
          const signalType = String(d.signalType || '');
          const rawPayload = String(d.payload || '');
          if (!fromId || fromId === myUid || !rawPayload) continue;

          // Consume and delete ephemeral signal doc to stay tidy & quota-friendly
          void deleteDoc(change.doc.ref).catch(() => {});

          void this.handleIncomingSignal(roomCode, fromId, signalType, rawPayload);
        }
      },
      (err) => {
        if (!this.destroyed) {
          this.callbacks.onError(mapFsError(err));
        }
      },
    );
    this.unsubs.push(unsub);
  }

  private async handleIncomingSignal(
    roomCode: string,
    fromId: string,
    signalType: string,
    rawPayload: string,
  ) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawPayload);
    } catch {
      return;
    }

    try {
      if (signalType === 'offer' && this.isHost) {
        const pc = this.createPeerConnection(roomCode, fromId);
        await pc.setRemoteDescription(new RTCSessionDescription(parsed as RTCSessionDescriptionInit));
        await this.flushPendingIce(fromId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await this.writeSignal(roomCode, fromId, 'answer', answer);
      } else if (signalType === 'answer' && !this.isHost) {
        const pc = this.peers.get(fromId);
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(parsed as RTCSessionDescriptionInit));
        await this.flushPendingIce(fromId, pc);
      } else if (signalType === 'ice') {
        const candidate = parsed as RTCIceCandidateInit;
        const pc = this.peers.get(fromId);
        if (!pc || !pc.remoteDescription) {
          const list = this.pendingIce.get(fromId) ?? [];
          list.push(candidate);
          this.pendingIce.set(fromId, list);
        } else {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      }
    } catch (err) {
      console.warn('P2P handshake error:', err);
      this.callbacks.onError('P2P_FAILED');
    }
  }

  public async createRoom(
    alias: string,
    skinId: BirdSkinId,
    mapId: MapId = 'default',
    gameMode: MultiplayerMode = 'classic',
    raceLevelIndex: number | null = null,
    raceRandom = true,
  ): Promise<boolean> {
    const authUser = this.isVerifiedUser();
    if (!authUser) {
      this.callbacks.onError('AUTH_NEEDED');
      return false;
    }
    this.leaveRoom(false);
    this.callbacks.onStatusChange('connecting');
    this.selfId = authUser.uid;
    this.isHost = true;
    this.hostId = authUser.uid;
    this.alias = sanitizeAlias(alias);
    this.skinId = sanitizeSkin(skinId);
    this.gameMode = gameMode === 'battle' || gameMode === 'race' ? gameMode : 'classic';
    const safeMap = sanitizeMap(mapId);

    let code = generateRoomCode();
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const snap = await getDoc(doc(db, 'lanRooms', code));
        if (!snap.exists()) break;
        code = generateRoomCode();
      }
      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      await setDoc(doc(db, 'lanRooms', code), {
        code,
        hostId: authUser.uid,
        status: 'lobby',
        seed,
        mapId: safeMap,
        maxPlayers: 8,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'lanRooms', code, 'players', authUser.uid), {
        uid: authUser.uid,
        roomCode: code,
        alias: this.alias,
        skinId: this.skinId,
        color: P2P_COLORS[0],
        isHost: true,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: true,
        activePowerUp: null,
        updatedAt: serverTimestamp(),
      });

      const selfPlayer: LanPlayerState = {
        id: authUser.uid,
        alias: this.alias,
        skinId: this.skinId,
        color: P2P_COLORS[0],
        isHost: true,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: true,
        lives: this.gameMode === 'battle' ? BATTLE_MAX_LIVES : 1,
        activePowerUp: null,
      };
      this.room = {
        code,
        hostId: authUser.uid,
        status: 'lobby',
        gameMode: this.gameMode,
        seed,
        mapId: safeMap,
        raceLevelIndex,
        raceRandom,
        players: [selfPlayer],
      };
      this.attachSignalListener(code, authUser.uid);
      this.callbacks.onStatusChange('connected');
      this.callbacks.onRoomUpdate(this.room, this.selfId);
      return true;
    } catch (err) {
      this.callbacks.onStatusChange('error');
      this.callbacks.onError(mapFsError(err));
      return false;
    }
  }

  public async joinRoom(codeRaw: string, alias: string, skinId: BirdSkinId): Promise<boolean> {
    const authUser = this.isVerifiedUser();
    if (!authUser) {
      this.callbacks.onError('AUTH_NEEDED');
      return false;
    }
    const code = codeRaw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code.length !== 6) {
      this.callbacks.onError('ROOM_NOT_FOUND');
      return false;
    }
    this.leaveRoom(false);
    this.callbacks.onStatusChange('connecting');
    this.selfId = authUser.uid;
    this.isHost = false;
    this.alias = sanitizeAlias(alias);
    this.skinId = sanitizeSkin(skinId);

    try {
      const roomSnap = await getDoc(doc(db, 'lanRooms', code));
      if (!roomSnap.exists()) {
        this.callbacks.onStatusChange('error');
        this.callbacks.onError('ROOM_NOT_FOUND');
        return false;
      }
      const rd = roomSnap.data();
      const hostId = String(rd.hostId || '');
      if (!hostId || hostId === authUser.uid) {
        this.callbacks.onStatusChange('error');
        this.callbacks.onError('ROOM_NOT_FOUND');
        return false;
      }
      const playersSnap = await getDocs(
        query(collection(db, 'lanRooms', code, 'players'), where('roomCode', '==', code), limit(16)),
      );
      if (playersSnap.size >= 8) {
        this.callbacks.onStatusChange('error');
        this.callbacks.onError('ROOM_FULL');
        return false;
      }
      // Register self doc once (required by signals security rule)
      await setDoc(doc(db, 'lanRooms', code, 'players', authUser.uid), {
        uid: authUser.uid,
        roomCode: code,
        alias: this.alias,
        skinId: this.skinId,
        color: P2P_COLORS[1],
        isHost: false,
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: rd.status !== 'playing',
        activePowerUp: null,
        updatedAt: serverTimestamp(),
      });

      this.hostId = hostId;
      this.room = {
        code,
        hostId,
        status: rd.status === 'playing' ? 'playing' : 'lobby',
        seed: Number(rd.seed || 1),
        mapId: sanitizeMap(rd.mapId),
        players: [],
      };
      this.attachSignalListener(code, authUser.uid);

      const pc = this.createPeerConnection(code, hostId);
      const dc = pc.createDataChannel('pw', { ordered: true });
      this.attachChannelHandlers(hostId, dc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.writeSignal(code, hostId, 'offer', offer);

      this.clearConnectTimer();
      this.connectTimer = window.setTimeout(() => {
        if (!this.destroyed && this.channels.size === 0) {
          this.callbacks.onStatusChange('error');
          this.callbacks.onError('P2P_TIMEOUT');
        }
      }, 12_000);
      return true;
    } catch (err) {
      this.callbacks.onStatusChange('error');
      this.callbacks.onError(mapFsError(err));
      return false;
    }
  }

  public startMatch() {
    if (!this.isHost || !this.room) return;
    const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
    const livesInit = this.gameMode === 'battle' ? BATTLE_MAX_LIVES : 1;
    const players = this.room.players.map((p) => ({
      ...p,
      alive: true,
      score: 0,
      lives: livesInit,
      activePowerUp: null,
      y: 200,
      vy: 0,
      angle: 0,
    }));
    this.stealCooldowns.clear();
    this.room = { ...this.room, status: 'playing', seed, gameMode: this.gameMode, players };
    this.broadcastP2P({ type: 'p2p_start', seed, room: this.room });
    this.callbacks.onMatchStarted(seed, this.room);
  }

  public sendState(state: OutgoingP2PState) {
    if (!this.room || !this.selfId) return;
    const now = Date.now();
    // Throttle flight state slightly while keeping alive/power changes instant
    const existing = this.room.players.find((p) => p.id === this.selfId);
    const urgent =
      !existing ||
      existing.alive !== state.alive ||
      existing.lives !== state.lives ||
      existing.activePowerUp !== state.activePowerUp;
    if (!urgent && now - this.lastSendAt < 55) return;
    this.lastSendAt = now;

    const me: LanPlayerState = {
      id: this.selfId,
      alias: this.alias,
      skinId: state.skinId || this.skinId,
      color: existing?.color || (this.isHost ? P2P_COLORS[0] : P2P_COLORS[1]),
      isHost: this.isHost,
      y: state.y,
      vy: state.vy,
      angle: state.angle,
      score: state.score,
      alive: state.alive,
      lives: state.lives,
      activePowerUp: sanitizePower(state.activePowerUp),
      ...(typeof state.raceProgress === 'number' ? { raceProgress: state.raceProgress } : {}),
      ...(typeof state.raceLap === 'number' ? { raceLap: state.raceLap } : {}),
      ...(typeof state.raceFinished === 'boolean' ? { raceFinished: state.raceFinished } : {}),
      ...(typeof state.raceFinishMs === 'number' ? { raceFinishMs: state.raceFinishMs } : {}),
    };
    const nextPlayers = this.room.players.map((p) => (p.id === this.selfId ? me : p));
    if (!existing) nextPlayers.push(me);
    this.room = { ...this.room, players: nextPlayers };

    this.broadcastP2P({ type: 'p2p_state', player: me });
  }

  public requestSteal(targetId: string, _powerType: PowerUpType) {
    if (!this.room || !this.selfId) return;
    if (this.isHost) {
      this.resolveStealAsHost(this.selfId, targetId);
      return;
    }
    if (this.hostId) {
      this.sendJson(this.channels.get(this.hostId), {
        type: 'p2p_steal_req',
        targetId,
      });
    }
  }

  public sendLaserAttack(targetId: string) {
    if (!this.room || !this.selfId || !targetId || targetId === this.selfId) return;
    const msg = {
      type: 'p2p_laser_hit',
      attackerId: this.selfId,
      attackerAlias: this.alias,
      targetId,
    };
    if (this.isHost) {
      this.broadcastP2P(msg);
      return;
    }
    if (this.hostId) {
      this.sendJson(this.channels.get(this.hostId), msg);
    }
  }

  public leaveRoom(emitCallback = true) {
    this.clearConnectTimer();
    this.clearListeners();
    this.closeAllPeers();
    const prevRoom = this.room;
    const prevSelf = this.selfId;
    const wasHost = this.isHost;
    this.room = null;
    this.hostId = null;
    this.isHost = false;

    void this.cleanupSignals();
    if (prevRoom && prevSelf) {
      void deleteDoc(doc(db, 'lanRooms', prevRoom.code, 'players', prevSelf))
        .catch(() => {})
        .finally(() => {
          if (wasHost) {
            void deleteDoc(doc(db, 'lanRooms', prevRoom.code)).catch(() => {});
          }
        });
    }
    this.callbacks.onStatusChange('idle');
    if (emitCallback && !this.destroyed) {
      this.callbacks.onRoomUpdate(null, this.selfId);
    }
  }

  public destroy() {
    this.destroyed = true;
    this.leaveRoom(false);
  }
}

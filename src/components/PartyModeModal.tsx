import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Compass,
  Crown,
  Dices,
  Gamepad2,
  Layers,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { arcadeAudio } from '../game/audio';
import { BIRD_SKIN_MAP } from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import {
  PARTY_BOARD_SIZE,
  PARTY_BOARD_TILES,
  PARTY_MINIGAMES,
  PARTY_TOTAL_ROUNDS,
  createBotPlayers,
  simulateBotMinigameScore,
  type PartyMiniResult,
  type PartyMinigameId,
  type PartyPacket,
  type PartyParticipant,
  type PartyPhase,
  type PartySyncState,
} from '../game/multiplayer';
import { drawBirdSprite } from '../game/sprites';
import type {
  BirdSkinId,
  BotDifficulty,
  LanRoomSnapshot,
  PartyBoardRenderMode,
} from '../game/types';
import { PartyBoard2D } from './PartyBoard2D';
import { PartyBoard3D, type PartyBoardMoveAnim } from './PartyBoard3D';
import { PixelBirdPreview } from './PixelBirdPreview';

export interface PartyOnlineConfig {
  room: LanRoomSnapshot;
  selfId: string;
  isHost: boolean;
  incomingPacket: { packet: PartyPacket; fromPeerId: string; seq: number } | null;
  onSendPacket: (packet: PartyPacket) => void;
}

interface PartyModeModalProps {
  t: TranslationStrings;
  playerAlias: string;
  playerSkin: BirdSkinId;
  botCount: number;
  botDifficulty: BotDifficulty;
  boardRenderMode: PartyBoardRenderMode;
  onChangeBoardRenderMode: (mode: PartyBoardRenderMode) => void;
  online?: PartyOnlineConfig | null;
  fullscreen?: boolean;
  onAwardCoins: (coins: number) => void;
  onLaunchMinigame?: (variant: PartyMinigameId) => void;
  externalMinigameResult?: { variant: PartyMinigameId; score: number; won?: boolean; seq: number } | null;
  onClose: () => void;
}

function shuffledPartyMinigames(avoidFirst?: PartyMinigameId | null): PartyMinigameId[] {
  const pool = [...PARTY_MINIGAMES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (avoidFirst && pool.length > 1 && pool[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
    [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
  }
  return pool;
}

function detectIsTv(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as { __PIXEL_WING_IS_TV__?: boolean }).__PIXEL_WING_IS_TV__);
}

function buildParticipants(
  playerAlias: string,
  playerSkin: BirdSkinId,
  botCount: number,
  botDifficulty: BotDifficulty,
  online?: PartyOnlineConfig | null,
): PartyParticipant[] {
  if (online && online.room.players.length > 0) {
    return online.room.players.map((p) => ({
      id: p.id,
      alias: p.alias,
      color: p.color,
      skinId: p.skinId,
      isBot: Boolean(p.isBot),
      isHost: Boolean(p.isHost),
      difficulty: p.botDifficulty ?? botDifficulty,
      pos: 0,
      coins: 15,
      stars: 0,
    }));
  }
  const safeBots = Math.max(1, Math.min(7, botCount || 3));
  const human: PartyParticipant = {
    id: 'human',
    alias: playerAlias.trim() || 'Player',
    color: '#fbbf24',
    skinId: playerSkin,
    isBot: false,
    isHost: true,
    difficulty: botDifficulty,
    pos: 0,
    coins: 15,
    stars: 0,
  };
  const bots = createBotPlayers(safeBots, botDifficulty, 'party', [
    {
      id: human.id,
      alias: human.alias,
      skinId: human.skinId,
      color: human.color,
      isHost: true,
      y: 200,
      vy: 0,
      angle: 0,
      score: 0,
      alive: true,
      activePowerUp: null,
    },
  ]);
  return [
    human,
    ...bots.map((b) => ({
      id: b.id,
      alias: b.alias,
      color: b.color,
      skinId: b.skinId,
      isBot: true,
      isHost: false,
      difficulty: botDifficulty,
      pos: 0,
      coins: 15,
      stars: 0,
    })),
  ];
}

function ClassicFlightMinigame({
  variant,
  playerSkin,
  t,
  onDone,
}: {
  variant: PartyMinigameId;
  playerSkin: BirdSkinId;
  t: TranslationStrings;
  onDone: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const flapRef = useRef<(() => void) | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 360;
    const H = 224;
    const GROUND_Y = H - 22;
    const BIRD_X = 82;
    const PIPE_W = 38;
    const GRAVITY = 880;
    const FLAP_VY = -268;
    const DURATION = 15.0;

    let birdY = H * 0.44;
    let birdVy = 0;
    let birdAngle = 0;
    let wingTimer = 0;
    let invuln = 0;
    let elapsed = 0;
    let curScore = 0;
    let finished = false;
    let rafId = 0;
    let lastTs = performance.now();
    let groundScroll = 0;

    type MiniPipe = {
      x: number;
      gapY: number;
      gapH: number;
      passed: boolean;
    };
    type MiniCoin = {
      x: number;
      y: number;
      collected: boolean;
      phase: number;
    };
    type MiniFloat = {
      x: number;
      y: number;
      text: string;
      color: string;
      life: number;
    };

    const pipes: MiniPipe[] = [];
    const coins: MiniCoin[] = [];
    const floats: MiniFloat[] = [];

    const gapForVariant = () =>
      variant === 'coin_rain' ? 92 : variant === 'reflex_turbo' ? 66 : 80;

    const spacingForVariant = () =>
      variant === 'pipe_sprint' ? 148 : variant === 'coin_rain' ? 168 : 158;

    const baseSpeedForVariant = () =>
      variant === 'pipe_sprint' ? 145 : variant === 'reflex_turbo' ? 116 : 122;

    const spawnPipeAt = (xPos: number) => {
      const gapH = gapForVariant();
      const margin = 28 + gapH / 2;
      const gapY = margin + Math.random() * Math.max(24, GROUND_Y - margin * 2);
      pipes.push({ x: xPos, gapY, gapH, passed: false });
      if (variant === 'coin_rain') {
        // Curved arc of golden coins leading through the gap
        for (let i = -1; i <= 1; i++) {
          coins.push({
            x: xPos + PIPE_W / 2 + i * 24,
            y: Math.max(22, Math.min(GROUND_Y - 22, gapY + Math.abs(i) * 10 - 6)),
            collected: false,
            phase: i * 0.7,
          });
        }
      }
    };

    spawnPipeAt(W + 30);
    spawnPipeAt(W + 30 + spacingForVariant());

    const doFlap = () => {
      if (finished) return;
      birdVy = FLAP_VY;
      wingTimer = 0.28;
      arcadeAudio.flap();
    };
    flapRef.current = doFlap;

    const addFloat = (x: number, y: number, text: string, color: string) => {
      floats.push({ x, y, text, color, life: 0.75 });
    };

    const skin = BIRD_SKIN_MAP[playerSkin] ?? BIRD_SKIN_MAP.classic;

    const bgTop =
      variant === 'coin_rain'
        ? '#38bdf8'
        : variant === 'pipe_sprint'
          ? '#1e293b'
          : '#0f2940';
    const bgBottom =
      variant === 'coin_rain'
        ? '#0ea5e9'
        : variant === 'pipe_sprint'
          ? '#7c2d12'
          : '#164e63';
    const pipeFill =
      variant === 'reflex_turbo'
        ? '#0f766e'
        : variant === 'pipe_sprint'
          ? '#ea580c'
          : '#22c55e';
    const pipeHi =
      variant === 'reflex_turbo'
        ? '#5eead4'
        : variant === 'pipe_sprint'
          ? '#fdba74'
          : '#86efac';

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        doFlap();
      }
    };
    window.addEventListener('keydown', onKey);

    let lastHudTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      elapsed += dt;
      const remain = Math.max(0, DURATION - elapsed);

      const speedBoost = variant === 'pipe_sprint' ? Math.min(95, elapsed * 6.5) : 0;
      const speed = baseSpeedForVariant() + speedBoost;
      groundScroll = (groundScroll + speed * dt) % 24;

      if (invuln > 0) invuln = Math.max(0, invuln - dt);
      if (wingTimer > 0) wingTimer = Math.max(0, wingTimer - dt);

      // Classic gravity & tilt physics
      birdVy = Math.min(460, birdVy + GRAVITY * dt);
      birdY += birdVy * dt;
      const targetAngle =
        birdVy < 0 ? Math.max(-0.46, birdVy / 680) : Math.min(1.25, birdVy / 350);
      birdAngle += (targetAngle - birdAngle) * (1 - Math.exp(-11 * dt));

      if (birdY < 14) {
        birdY = 14;
        birdVy = 0;
      }
      if (birdY > GROUND_Y - 11) {
        birdY = GROUND_Y - 11;
        birdVy = FLAP_VY * 0.85;
        if (invuln <= 0) {
          invuln = 0.75;
          arcadeAudio.hit();
        }
      }

      // Spawn / advance pipes
      const lastP = pipes[pipes.length - 1];
      if (!lastP || lastP.x < W - spacingForVariant() + PIPE_W) {
        spawnPipeAt(W + 24);
      }

      for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= speed * dt;

        if (!p.passed && p.x + PIPE_W < BIRD_X) {
          p.passed = true;
          let add = 1;
          if (variant === 'pipe_sprint') {
            add = 2;
            addFloat(BIRD_X + 6, birdY - 18, '+2', '#fed7aa');
            arcadeAudio.score();
          } else if (variant === 'reflex_turbo') {
            const distCenter = Math.abs(birdY - p.gapY);
            if (distCenter <= 13) {
              add = 3;
              addFloat(BIRD_X + 10, birdY - 22, t.partyCenterBonus, '#fde047');
              arcadeAudio.coin(3);
            } else {
              add = 1;
              addFloat(BIRD_X + 6, birdY - 18, '+1', '#5eead4');
              arcadeAudio.score();
            }
          } else {
            add = 1;
            addFloat(BIRD_X + 6, birdY - 18, '+1', '#ffffff');
            arcadeAudio.score();
          }
          curScore += add;
          setScore(curScore);
        }

        if (invuln <= 0) {
          const hitX = BIRD_X + 10 > p.x + 2 && BIRD_X - 10 < p.x + PIPE_W - 2;
          if (hitX) {
            const topB = p.gapY - p.gapH / 2;
            const botT = p.gapY + p.gapH / 2;
            if (birdY - 8 < topB || birdY + 8 > botT) {
              // Gentle knock-back to stay inside the minigame with brief invulnerability
              invuln = 0.85;
              birdY = Math.max(topB + 12, Math.min(botT - 12, p.gapY));
              birdVy = -140;
              arcadeAudio.hit();
              addFloat(BIRD_X, birdY - 22, '!', '#fda4af');
            }
          }
        }

        if (p.x + PIPE_W < -20) {
          pipes.splice(i, 1);
        }
      }

      // Coins (Vuelo de monedas)
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.x -= speed * dt;
        c.phase += dt * 7;
        const cy = c.y + Math.sin(c.phase) * 3;
        if (!c.collected && Math.hypot(c.x - BIRD_X, cy - birdY) < 20) {
          c.collected = true;
          curScore += 2;
          setScore(curScore);
          arcadeAudio.coin(1);
          addFloat(c.x, cy - 10, '+2', '#fde047');
        }
        if (c.collected || c.x < -16) coins.splice(i, 1);
      }

      // Floating texts
      for (let i = floats.length - 1; i >= 0; i--) {
        floats[i].y -= 28 * dt;
        floats[i].life -= dt;
        if (floats[i].life <= 0) floats.splice(i, 1);
      }

      // Render sky
      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(1, bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Subtle clouds/speed lines
      if (variant === 'pipe_sprint') {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let i = 0; i < 6; i++) {
          const lx = W - (((elapsed * (190 + i * 24) + i * 73) % (W + 60)) - 20);
          ctx.fillRect(lx, 24 + i * 28, 30, 2);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let i = 0; i < 4; i++) {
          const cx = W - (((elapsed * (18 + i * 4) + i * 110) % (W + 80)) - 30);
          ctx.fillRect(cx, 22 + i * 22, 42, 12);
          ctx.fillRect(cx + 8, 16 + i * 22, 26, 6);
        }
      }

      // Pipes + optional golden precision center ring
      for (const p of pipes) {
        const topH = Math.max(0, p.gapY - p.gapH / 2);
        const botY = Math.min(GROUND_Y, p.gapY + p.gapH / 2);
        // Top pipe
        ctx.fillStyle = pipeFill;
        ctx.fillRect(p.x, 0, PIPE_W, topH);
        ctx.fillStyle = pipeHi;
        ctx.fillRect(p.x + 4, 0, 6, topH);
        ctx.fillStyle = '#0b1220';
        ctx.strokeStyle = '#0b1220';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, -2, PIPE_W, topH + 2);
        ctx.fillStyle = pipeFill;
        ctx.fillRect(p.x - 3, topH - 12, PIPE_W + 6, 12);
        ctx.strokeRect(p.x - 3, topH - 12, PIPE_W + 6, 12);
        // Bottom pipe
        ctx.fillStyle = pipeFill;
        ctx.fillRect(p.x, botY, PIPE_W, GROUND_Y - botY);
        ctx.fillStyle = pipeHi;
        ctx.fillRect(p.x + 4, botY, 6, GROUND_Y - botY);
        ctx.strokeRect(p.x, botY, PIPE_W, GROUND_Y - botY + 2);
        ctx.fillStyle = pipeFill;
        ctx.fillRect(p.x - 3, botY, PIPE_W + 6, 12);
        ctx.strokeRect(p.x - 3, botY, PIPE_W + 6, 12);

        if (variant === 'reflex_turbo' && !p.passed) {
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(p.x + PIPE_W / 2, p.gapY, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // Coins
      for (const c of coins) {
        const cy = c.y + Math.sin(c.phase) * 3;
        const rx = 5 + Math.abs(Math.cos(c.phase)) * 2.5;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(c.x, cy, rx, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Ground strip
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(0, GROUND_Y, W, 6);
      ctx.fillStyle = '#84cc16';
      for (let gx = -groundScroll; gx < W + 24; gx += 24) {
        ctx.fillRect(gx, GROUND_Y, 12, 4);
      }

      // Bird sprite (real Pixel Wing sprite!)
      const blink = invuln > 0 && Math.floor(elapsed * 18) % 2 === 0;
      if (!blink) {
        const frame =
          wingTimer > 0 ? Math.floor(elapsed * 16) % 3 : Math.floor(elapsed * 7) % 3;
        ctx.save();
        ctx.translate(Math.round(BIRD_X), Math.round(birdY));
        ctx.rotate(birdAngle);
        drawBirdSprite(ctx, frame, skin, 1.8);
        ctx.restore();
      }

      // Floating texts
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      for (const ft of floats) {
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.75));
        ctx.fillStyle = '#0b1220';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      if (now - lastHudTick >= 100 || remain <= 0) {
        lastHudTick = now;
        setTimeLeft(remain);
      }

      if (remain <= 0) {
        finished = true;
        onDoneRef.current(curScore);
        return;
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      flapRef.current = null;
    };
  }, [variant, playerSkin, t.partyCenterBonus]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-mono-tabular">
        <span className="text-amber-300 font-bold">{score} pts</span>
        <span className="text-sky-200">{timeLeft.toFixed(1)}s</span>
      </div>
      <div
        role="button"
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          flapRef.current?.();
        }}
        className="w-full rounded-xl border border-[#2f4566] overflow-hidden cursor-pointer select-none touch-none bg-[#0b1220]"
      >
        <canvas
          ref={canvasRef}
          width={360}
          height={224}
          className="w-full h-56 block pixel-art"
        />
      </div>
      <p className="text-[11px] text-center text-slate-400">{t.partyTapToJump}</p>
    </div>
  );
}

export function PartyModeModal({
  t,
  playerAlias,
  playerSkin,
  botCount,
  botDifficulty,
  boardRenderMode,
  onChangeBoardRenderMode,
  online = null,
  fullscreen = false,
  onAwardCoins,
  onLaunchMinigame,
  externalMinigameResult,
  onClose,
}: PartyModeModalProps) {
  const isOnline = Boolean(online);
  const isOnlineHost = Boolean(online?.isHost);
  const isAuthority = !isOnline || isOnlineHost;
  const selfId = online ? online.selfId : 'human';
  const isTv = useMemo(() => detectIsTv(), []);

  const [participants, setParticipants] = useState<PartyParticipant[]>(() =>
    buildParticipants(playerAlias, playerSkin, botCount, botDifficulty, online),
  );
  const [round, setRound] = useState(1);
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState<PartyPhase>('board');
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [moving, setMoving] = useState(false);
  const [lastEvent, setLastEvent] = useState<string>('');
  const [activeMinigame, setActiveMinigame] = useState<PartyMinigameId>('coin_rain');
  const [miniResults, setMiniResults] = useState<PartyMiniResult[]>([]);
  const [rewardedCoins, setRewardedCoins] = useState(0);
  const [moveAnim, setMoveAnim] = useState<PartyBoardMoveAnim | null>(null);
  const [resetCamSeq, setResetCamSeq] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [outcomeReady, setOutcomeReady] = useState(false);
  const [waitingScores, setWaitingScores] = useState(false);

  const rewardSentRef = useRef(false);
  const lastExtSeqRef = useRef(externalMinigameResult?.seq ?? 0);
  const lastPacketSeqRef = useRef(0);
  const syncSeqRef = useRef(0);
  const moveSeqRef = useRef(0);
  const shuffleBagRef = useRef<PartyMinigameId[]>(shuffledPartyMinigames());
  const lastMinigameRef = useRef<PartyMinigameId | null>(null);
  const collectedScoresRef = useRef<Map<string, { score: number; won?: boolean }>>(new Map());
  const stateRef = useRef({
    participants,
    round,
    turnIndex,
    phase,
    diceValue,
    lastEvent,
    activeMinigame,
    miniResults,
  });
  stateRef.current = {
    participants,
    round,
    turnIndex,
    phase,
    diceValue,
    lastEvent,
    activeMinigame,
    miniResults,
  };

  const effectiveRenderMode: PartyBoardRenderMode =
    webglFailed ? '2d' : boardRenderMode;

  const currentTurn = participants[turnIndex] ?? participants[0];
  const isMyTurn = Boolean(currentTurn && currentTurn.id === selfId && !currentTurn.isBot);

  const sortedStandings = useMemo(() => {
    return [...participants].sort(
      (a, b) => b.stars - a.stars || b.coins - a.coins || b.pos - a.pos,
    );
  }, [participants]);

  // Brief anti-accidental-tap guard when entering the win/loss outcome screen
  useEffect(() => {
    if (phase !== 'minigame_outcome') {
      setOutcomeReady(false);
      return;
    }
    const timer = window.setTimeout(() => setOutcomeReady(true), 450);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const broadcastState = useCallback(
    (next: Omit<PartySyncState, 'seq'>) => {
      if (!online || !online.isHost) return;
      syncSeqRef.current += 1;
      online.onSendPacket({
        kind: 'state',
        state: { ...next, seq: syncSeqRef.current },
      });
    },
    [online],
  );

  // If online host sees new players join before round 1 starts, sync participant list cleanly
  useEffect(() => {
    if (!isOnlineHost || !online) return;
    if (round !== 1 || phase !== 'board' || diceValue !== null || moving || rolling) return;
    const roomIds = online.room.players.map((p) => p.id).join(',');
    const curHumans = participants.filter((p) => !p.isBot).map((p) => p.id).join(',');
    if (roomIds !== curHumans && online.room.players.length > 0) {
      const bots = participants.filter((p) => p.isBot);
      const humans = online.room.players.map((p) => ({
        id: p.id,
        alias: p.alias,
        color: p.color,
        skinId: p.skinId,
        isBot: false,
        isHost: Boolean(p.isHost),
        difficulty: botDifficulty,
        pos: 0,
        coins: 15,
        stars: 0,
      }));
      const merged = [...humans, ...bots].slice(0, 8);
      setParticipants(merged);
      broadcastState({
        participants: merged,
        round,
        turnIndex: 0,
        phase: 'board',
        diceValue: null,
        lastEvent,
        activeMinigame,
        miniResults,
        lastMove: null,
      });
    }
  }, [online, isOnlineHost, round, phase, diceValue, moving, rolling, participants, botDifficulty, lastEvent, activeMinigame, miniResults, broadcastState]);

  const applyResolvedMinigame = useCallback(
    (scoreMap: Map<string, { score: number; won?: boolean }>) => {
      const st = stateRef.current;
      const results: PartyMiniResult[] = st.participants
        .map((p) => {
          const entry = scoreMap.get(p.id);
          const rawScore = p.isBot
            ? simulateBotMinigameScore(st.activeMinigame, p.difficulty)
            : entry
              ? entry.won
                ? Math.max(entry.score, 12)
                : entry.score
              : 0;
          return {
            id: p.id,
            alias: p.alias,
            isBot: p.isBot,
            color: p.color,
            skinId: p.skinId,
            score: rawScore,
            bonus: 0,
          };
        })
        .sort((a, b) => b.score - a.score);

      results.forEach((r, idx) => {
        r.bonus = idx === 0 ? 18 : idx === 1 ? 10 : idx === 2 ? 6 : 3;
      });

      const nextParticipants = st.participants.map((p) => {
        const rankIdx = results.findIndex((r) => r.id === p.id);
        const hit = results[rankIdx];
        if (!hit) return p;
        return {
          ...p,
          coins: p.coins + hit.bonus,
          stars: rankIdx === 0 ? p.stars + 1 : p.stars,
        };
      });

      setMiniResults(results);
      setParticipants(nextParticipants);
      setWaitingScores(false);
      setPhase('minigame_outcome');
      broadcastState({
        participants: nextParticipants,
        round: st.round,
        turnIndex: st.turnIndex,
        phase: 'minigame_outcome',
        diceValue: st.diceValue,
        lastEvent: st.lastEvent,
        activeMinigame: st.activeMinigame,
        miniResults: results,
        lastMove: null,
      });
    },
    [broadcastState],
  );

  const executeRollAsAuthority = useCallback(
    (actorIndex: number) => {
      const st = stateRef.current;
      if (rolling || moving || st.phase !== 'board') return;
      const actor = st.participants[actorIndex];
      if (!actor) return;

      setRolling(true);
      const roll = Math.floor(Math.random() * 6) + 1;
      arcadeAudio.click();

      window.setTimeout(() => {
        setRolling(false);
        setDiceValue(roll);
        setMoving(true);

        const copy = st.participants.map((p) => ({ ...p }));
        const target = copy[actorIndex];
        const fromPos = target.pos;
        const steps: number[] = [];
        for (let s = 1; s <= roll; s++) {
          steps.push((fromPos + s) % PARTY_BOARD_SIZE);
        }

        let nextPos = fromPos + roll;
        let detail = `+${roll}`;
        let triggeredMini = false;

        if (nextPos >= PARTY_BOARD_SIZE) {
          nextPos %= PARTY_BOARD_SIZE;
          target.coins += 10;
          detail = `${roll} (+10c)`;
        }
        let tile = PARTY_BOARD_TILES[nextPos];
        if (tile.type === 'boost') {
          for (let b = 1; b <= tile.value; b++) {
            steps.push((nextPos + b) % PARTY_BOARD_SIZE);
          }
          nextPos = (nextPos + tile.value) % PARTY_BOARD_SIZE;
          detail = `→ ${nextPos + 1} (+2)`;
          tile = PARTY_BOARD_TILES[nextPos];
        } else if (tile.type === 'back') {
          nextPos = (nextPos - tile.value + PARTY_BOARD_SIZE) % PARTY_BOARD_SIZE;
          steps.push(nextPos);
          detail = `→ ${nextPos + 1} (-1)`;
          tile = PARTY_BOARD_TILES[nextPos];
        }
        target.pos = nextPos;
        if (tile.type === 'coins') {
          target.coins += tile.value;
          detail = `+${tile.value}c`;
          if (!target.isBot) arcadeAudio.coin(1);
        } else if (tile.type === 'trap') {
          target.coins = Math.max(0, target.coins - tile.value);
          detail = `-${tile.value}c`;
          if (!target.isBot) arcadeAudio.hit();
        } else if (tile.type === 'star') {
          target.stars += tile.value;
          detail = `+${tile.value} ★`;
          if (!target.isBot) arcadeAudio.newRecord();
        } else if (tile.type === 'minigame') {
          detail = 'MG!';
          triggeredMini = !target.isBot;
        }

        const eventMsg = t.partyEventMsg(target.alias, detail);
        moveSeqRef.current += 1;
        const movePayload = {
          actorId: target.id,
          from: fromPos,
          to: nextPos,
          steps,
          roll,
          seq: moveSeqRef.current,
        };

        setParticipants(copy);
        setLastEvent(eventMsg);
        setMoveAnim({ actorId: target.id, steps, seq: movePayload.seq });
        broadcastState({
          participants: copy,
          round: st.round,
          turnIndex: st.turnIndex,
          phase: 'board',
          diceValue: roll,
          lastEvent: eventMsg,
          activeMinigame: st.activeMinigame,
          miniResults: st.miniResults,
          lastMove: movePayload,
        });

        // Wait for step-by-step hop animation to finish before advancing turn
        const hopMs = Math.max(420, Math.min(1800, steps.length * 230 + 180));
        window.setTimeout(() => {
          setMoving(false);
          const launchMini = triggeredMini || actorIndex + 1 >= copy.length;
          if (launchMini) {
            if (shuffleBagRef.current.length === 0) {
              shuffleBagRef.current = shuffledPartyMinigames(lastMinigameRef.current);
            }
            const mg = shuffleBagRef.current.shift() ?? PARTY_MINIGAMES[0];
            lastMinigameRef.current = mg;
            collectedScoresRef.current.clear();
            setActiveMinigame(mg);
            setPhase('minigame_intro');
            broadcastState({
              participants: copy,
              round: st.round,
              turnIndex: actorIndex,
              phase: 'minigame_intro',
              diceValue: roll,
              lastEvent: eventMsg,
              activeMinigame: mg,
              miniResults: st.miniResults,
              lastMove: null,
            });
          } else {
            const nextTurn = actorIndex + 1;
            setTurnIndex(nextTurn);
            broadcastState({
              participants: copy,
              round: st.round,
              turnIndex: nextTurn,
              phase: 'board',
              diceValue: roll,
              lastEvent: eventMsg,
              activeMinigame: st.activeMinigame,
              miniResults: st.miniResults,
              lastMove: null,
            });
          }
        }, hopMs);
      }, 420);
    },
    [rolling, moving, t, broadcastState],
  );

  const handleRollClick = useCallback(() => {
    if (!isMyTurn || rolling || moving || phase !== 'board') return;
    if (isAuthority) {
      executeRollAsAuthority(turnIndex);
    } else if (online) {
      arcadeAudio.click();
      setRolling(true);
      online.onSendPacket({ kind: 'roll_req', actorId: selfId });
      window.setTimeout(() => setRolling(false), 1800);
    }
  }, [isMyTurn, rolling, moving, phase, isAuthority, executeRollAsAuthority, turnIndex, online, selfId]);

  const handleAddFillBots = useCallback(() => {
    if (!isOnlineHost) return;
    const cur = stateRef.current.participants;
    const need = Math.max(0, Math.min(4 - cur.length, 7));
    if (need <= 0) return;
    arcadeAudio.click();
    const botPlayers = createBotPlayers(
      need,
      botDifficulty,
      'party',
      cur.map((p) => ({
        id: p.id,
        alias: p.alias,
        skinId: p.skinId,
        color: p.color,
        isHost: Boolean(p.isHost),
        y: 200,
        vy: 0,
        angle: 0,
        score: 0,
        alive: true,
        activePowerUp: null,
      })),
    );
    const merged: PartyParticipant[] = [
      ...cur,
      ...botPlayers.map((b) => ({
        id: b.id,
        alias: b.alias,
        color: b.color,
        skinId: b.skinId,
        isBot: true,
        isHost: false,
        difficulty: botDifficulty,
        pos: 0,
        coins: 15,
        stars: 0,
      })),
    ];
    setParticipants(merged);
    broadcastState({
      participants: merged,
      round,
      turnIndex,
      phase,
      diceValue,
      lastEvent,
      activeMinigame,
      miniResults,
      lastMove: null,
    });
  }, [isOnlineHost, botDifficulty, round, turnIndex, phase, diceValue, lastEvent, activeMinigame, miniResults, broadcastState]);

  // Handle incoming Online P2P packets
  useEffect(() => {
    const incoming = online?.incomingPacket;
    if (!incoming || incoming.seq <= lastPacketSeqRef.current) return;
    lastPacketSeqRef.current = incoming.seq;
    const { packet } = incoming;

    if (packet.kind === 'state' && !isOnlineHost) {
      const s = packet.state;
      setParticipants(s.participants);
      setRound(s.round);
      setTurnIndex(s.turnIndex);
      setDiceValue(s.diceValue);
      setLastEvent(s.lastEvent);
      setActiveMinigame(s.activeMinigame);
      setMiniResults(s.miniResults);
      setRolling(false);
      if (s.lastMove) {
        setMoving(true);
        setMoveAnim({ actorId: s.lastMove.actorId, steps: s.lastMove.steps, seq: s.lastMove.seq });
        const hopMs = Math.max(420, Math.min(1800, s.lastMove.steps.length * 230 + 180));
        window.setTimeout(() => setMoving(false), hopMs);
      }
      if (s.phase === 'minigame_outcome' || s.phase === 'minigame_results') {
        setWaitingScores(false);
      }
      setPhase(s.phase);
      return;
    }

    if (isOnlineHost && packet.kind === 'roll_req') {
      const st = stateRef.current;
      const curActor = st.participants[st.turnIndex];
      if (curActor && curActor.id === packet.actorId && st.phase === 'board') {
        executeRollAsAuthority(st.turnIndex);
      }
      return;
    }

    if (isOnlineHost && packet.kind === 'mg_score') {
      collectedScoresRef.current.set(packet.playerId, { score: packet.score, won: packet.won });
      const humans = stateRef.current.participants.filter((p) => !p.isBot);
      if (collectedScoresRef.current.size >= humans.length) {
        applyResolvedMinigame(collectedScoresRef.current);
      }
      return;
    }
  }, [online?.incomingPacket, isOnlineHost, executeRollAsAuthority, applyResolvedMinigame]);

  // Auto-roll bot turns cleanly (authority only)
  useEffect(() => {
    if (!isAuthority || phase !== 'board' || rolling || moving || !currentTurn?.isBot) return;
    const timer = window.setTimeout(() => {
      executeRollAsAuthority(turnIndex);
    }, 560);
    return () => window.clearTimeout(timer);
  }, [isAuthority, phase, rolling, moving, currentTurn, turnIndex, executeRollAsAuthority]);

  const handleMinigameFinish = useCallback(
    (humanScore: number, won?: boolean) => {
      if (isAuthority) {
        collectedScoresRef.current.set(selfId, { score: humanScore, won });
        const humans = stateRef.current.participants.filter((p) => !p.isBot);
        if (humans.length <= 1 || collectedScoresRef.current.size >= humans.length) {
          applyResolvedMinigame(collectedScoresRef.current);
        } else {
          setWaitingScores(true);
        }
      } else if (online) {
        setWaitingScores(true);
        online.onSendPacket({
          kind: 'mg_score',
          playerId: selfId,
          score: humanScore,
          won,
        });
      }
    },
    [isAuthority, selfId, applyResolvedMinigame, online],
  );

  useEffect(() => {
    if (!externalMinigameResult || externalMinigameResult.seq <= lastExtSeqRef.current) return;
    lastExtSeqRef.current = externalMinigameResult.seq;
    handleMinigameFinish(externalMinigameResult.score, externalMinigameResult.won);
  }, [externalMinigameResult, handleMinigameFinish]);

  // Safety timeout so host doesn't stay stuck forever if a remote peer disconnects during a minigame
  useEffect(() => {
    if (!waitingScores || !isOnlineHost) return;
    const timer = window.setTimeout(() => {
      applyResolvedMinigame(collectedScoresRef.current);
    }, 28000);
    return () => window.clearTimeout(timer);
  }, [waitingScores, isOnlineHost, applyResolvedMinigame]);

  const handleContinueFromOutcome = () => {
    if (!outcomeReady) return;
    arcadeAudio.click();
    setPhase('minigame_results');
  };

  const handleNextAfterMinigame = () => {
    arcadeAudio.click();
    if (round >= PARTY_TOTAL_ROUNDS) {
      if (!rewardSentRef.current) {
        rewardSentRef.current = true;
        const myRank = sortedStandings.findIndex((p) => p.id === selfId);
        const me = participants.find((p) => p.id === selfId);
        const prize =
          (myRank === 0 ? 35 : myRank === 1 ? 22 : myRank === 2 ? 14 : 8) +
          Math.floor((me?.coins ?? 0) * 0.25);
        setRewardedCoins(prize);
        onAwardCoins(prize);
      }
      setPhase('finished');
      if (isOnlineHost) {
        broadcastState({
          participants,
          round,
          turnIndex,
          phase: 'finished',
          diceValue,
          lastEvent,
          activeMinigame,
          miniResults,
          lastMove: null,
        });
      }
    } else if (isAuthority) {
      const nextRound = round + 1;
      setRound(nextRound);
      setTurnIndex(0);
      setDiceValue(null);
      setPhase('board');
      broadcastState({
        participants,
        round: nextRound,
        turnIndex: 0,
        phase: 'board',
        diceValue: null,
        lastEvent,
        activeMinigame,
        miniResults: [],
        lastMove: null,
      });
    } else {
      // Guest waits smoothly for host state update if still on results
      setPhase('board');
    }
  };

  const restartParty = () => {
    arcadeAudio.click();
    rewardSentRef.current = false;
    collectedScoresRef.current.clear();
    shuffleBagRef.current = shuffledPartyMinigames(lastMinigameRef.current);
    setRewardedCoins(0);
    setWaitingScores(false);
    const fresh = buildParticipants(playerAlias, playerSkin, botCount, botDifficulty, online);
    setParticipants(fresh);
    setRound(1);
    setTurnIndex(0);
    setDiceValue(null);
    setLastEvent('');
    setMoveAnim(null);
    setPhase('board');
    if (isOnlineHost) {
      broadcastState({
        participants: fresh,
        round: 1,
        turnIndex: 0,
        phase: 'board',
        diceValue: null,
        lastEvent: '',
        activeMinigame,
        miniResults: [],
        lastMove: null,
      });
    }
  };

  const myMiniIdx = miniResults.findIndex((r) => r.id === selfId);
  const myMini = myMiniIdx >= 0 ? miniResults[myMiniIdx] : null;
  const didWinMini = myMiniIdx === 0;

  const miniMeta = {
    coin_rain: { title: t.partyMinigameCoinRain, desc: t.partyMinigameCoinRainDesc },
    reflex_turbo: { title: t.partyMinigameReflex, desc: t.partyMinigameReflexDesc },
    pipe_sprint: { title: t.partyMinigamePipeSprint, desc: t.partyMinigamePipeSprintDesc },
    race: { title: t.partyMinigameRace, desc: t.partyMinigameRaceDesc },
    arena: { title: t.partyMinigameArena, desc: t.partyMinigameArenaDesc },
  }[activeMinigame];

  return (
    <div
      className={
        fullscreen
          ? 'h-full w-full flex flex-col gap-2 overflow-hidden'
          : 'space-y-2.5 flex flex-col max-h-[86dvh] overflow-y-auto pr-0.5'
      }
    >
      {/* Compact Header with 3D / 2D Toggle & TV Lite indicator */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#263854] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="w-4 h-4 text-purple-300 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-100 truncate">{t.partyTitle}</h2>
          <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 shrink-0">
            {t.partyRound(round, PARTY_TOTAL_ROUNDS)}
          </span>
          {isTv && effectiveRenderMode === '3d' && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 shrink-0">
              <Tv className="w-2.5 h-2.5" />
              {t.partyBoardTvLite}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              arcadeAudio.click();
              const next: PartyBoardRenderMode = effectiveRenderMode === '3d' ? '2d' : '3d';
              setWebglFailed(false);
              onChangeBoardRenderMode(next);
            }}
            className="h-7 px-2 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-[10px] font-semibold text-sky-200 inline-flex items-center gap-1 whitespace-nowrap"
            title={t.partyBoardLabel}
          >
            <Layers className="w-3 h-3" />
            {effectiveRenderMode === '3d' ? '3D' : '2D'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {phase === 'board' && (
        <div className={fullscreen ? 'flex-1 min-h-0 flex flex-col gap-2 overflow-hidden' : 'space-y-2.5'}>
          {effectiveRenderMode === '3d' ? (
            <div className={fullscreen ? 'relative flex-1 min-h-[180px] w-full' : 'relative h-[265px] sm:h-[315px] w-full'}>
              <PartyBoard3D
                participants={participants}
                activeActorId={currentTurn?.id ?? null}
                diceValue={diceValue}
                rolling={rolling}
                tvLite={isTv}
                moveAnim={moveAnim}
                resetCamSeq={resetCamSeq}
                onWebglUnavailable={() => setWebglFailed(true)}
              />
              {/* Floating camera recenter button */}
              <button
                type="button"
                onClick={() => setResetCamSeq((n) => n + 1)}
                className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-[#0b1220]/90 hover:bg-[#17253b] border border-[#2f4566] text-[10px] font-medium text-slate-200 inline-flex items-center gap-1"
              >
                <Compass className="w-3 h-3 text-sky-300" />
                {t.partyCenterCam}
              </button>
              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#0b1220]/85 text-[9px] text-slate-300 pointer-events-none">
                {t.partyDiceHint}
              </span>
            </div>
          ) : (
            <div className={fullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : ''}>
              <PartyBoard2D
                t={t}
                participants={participants}
                activeActorId={currentTurn?.id ?? null}
                diceValue={diceValue}
                rolling={rolling}
                moving={moving}
                canRoll={isMyTurn}
                lastEvent={lastEvent}
                fullscreen={fullscreen}
                onRoll={handleRollClick}
              />
            </div>
          )}

          {/* Unified Compact Bottom Turn & Dice Dock */}
          {effectiveRenderMode === '3d' && (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#0b1220] border border-[#263854] rounded-xl px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                {currentTurn && (
                  <span
                    className="w-7 h-6 rounded-md border flex items-center justify-center shrink-0"
                    style={{ borderColor: currentTurn.color, backgroundColor: `${currentTurn.color}26` }}
                  >
                    <PixelBirdPreview skinId={currentTurn.skinId} scale={1} className="w-5 h-4" />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-sky-100 truncate">
                    {t.partyTurnLabel(currentTurn?.alias ?? '')}
                  </div>
                  <div className="text-[10px] text-emerald-300 truncate">
                    {moving ? t.partyMoving : lastEvent || (isOnlineHost && participants.length < 4 ? t.partyOnlineHostNote : ' ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isOnlineHost && round === 1 && participants.length < 4 && fullscreen && (
                  <button
                    type="button"
                    onClick={handleAddFillBots}
                    className="px-2.5 py-2 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-[10px] font-medium text-sky-200 whitespace-nowrap"
                  >
                    {t.partyFillBotsBtn} ({participants.length}/4)
                  </button>
                )}
                <span className="w-9 h-9 rounded-lg border-2 border-amber-400 bg-amber-100 text-slate-950 font-arcade text-base flex items-center justify-center tabular-nums">
                  {rolling ? '?' : diceValue ?? '–'}
                </span>
                {isMyTurn ? (
                  <button
                    type="button"
                    disabled={rolling || moving}
                    onClick={handleRollClick}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    {rolling ? t.partyRolling : t.partyRollDice}
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {currentTurn?.isBot ? `${t.mpBotTag}…` : '…'}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Optional online host bot-fill button when fewer than 4 players */}
          {isOnlineHost && round === 1 && participants.length < 4 && !(fullscreen && effectiveRenderMode === '3d') && (
            <button
              type="button"
              onClick={handleAddFillBots}
              className="shrink-0 w-full py-1.5 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-[11px] font-medium text-sky-200"
            >
              {t.partyFillBotsBtn} ({participants.length}/4)
            </button>
          )}

          {/* Compact Standings Strip */}
          <div
            className={
              fullscreen
                ? 'shrink-0 flex flex-wrap gap-1.5 justify-center'
                : 'grid grid-cols-2 gap-1.5'
            }
          >
            {sortedStandings.slice(0, 8).map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                  fullscreen ? 'min-w-[125px] max-w-[180px]' : ''
                } ${
                  p.id === currentTurn?.id
                    ? 'bg-sky-500/15 border-sky-400/50'
                    : 'bg-[#0b1220]/70 border-[#263854]'
                }`}
              >
                <span className="text-[10px] text-slate-400 font-mono-tabular w-3">{idx + 1}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className={`truncate flex-1 ${p.id === selfId ? 'text-amber-200 font-semibold' : 'text-slate-200'}`}>
                  {p.alias}
                </span>
                <span className="inline-flex items-center gap-0.5 text-yellow-300 font-mono-tabular text-[10px]">
                  <Star className="w-2.5 h-2.5 fill-yellow-300" />
                  {p.stars}
                </span>
                <span className="inline-flex items-center gap-0.5 text-amber-300 font-mono-tabular text-[10px]">
                  <Coins className="w-2.5 h-2.5" />
                  {p.coins}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase !== 'board' && (
        <div className={fullscreen ? 'flex-1 min-h-0 flex items-center justify-center overflow-y-auto' : 'contents'}>
          <div className={fullscreen ? 'w-full max-w-md space-y-3' : 'contents'}>
            {phase === 'minigame_intro' && (
              <div className="bg-[#0b1220] border border-purple-400/40 rounded-xl p-5 text-center space-y-3">
                <div className="font-arcade text-sm text-purple-200">{miniMeta.title}</div>
                <p className="text-xs text-slate-300">{miniMeta.desc}</p>
                <button
                  type="button"
                  onClick={() => {
                    arcadeAudio.click();
                    if (onLaunchMinigame) {
                      setPhase('minigame_play');
                      onLaunchMinigame(activeMinigame);
                    } else {
                      setPhase('minigame_play');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs tracking-wider inline-flex items-center justify-center gap-2 arcade-btn-shadow"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t.partyStartMinigame}
                </button>
              </div>
            )}

            {waitingScores && phase !== 'minigame_outcome' && phase !== 'minigame_results' && (
              <div className="bg-[#0b1220] border border-sky-400/40 rounded-xl p-6 text-center space-y-2">
                <Dices className="w-7 h-7 text-sky-300 mx-auto" />
                <div className="text-xs font-semibold text-sky-100">{t.partyWaitingResults}</div>
              </div>
            )}

            {phase === 'minigame_play' && !onLaunchMinigame && !waitingScores && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-purple-200 text-center">{miniMeta.title}</div>
                <ClassicFlightMinigame
                  variant={activeMinigame}
                  playerSkin={playerSkin}
                  t={t}
                  onDone={(score) => handleMinigameFinish(score)}
                />
              </div>
            )}

            {/* Explicit Win / Loss Outcome Screen (prevents accidental taps returning straight to board) */}
            {phase === 'minigame_outcome' && (
              <div
                className={`rounded-2xl border-2 p-5 text-center space-y-3 ${
                  didWinMini
                    ? 'bg-gradient-to-b from-emerald-950/90 to-[#0b1220] border-amber-400/80'
                    : 'bg-gradient-to-b from-rose-950/75 to-[#0b1220] border-rose-400/60'
                }`}
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0b1220] border border-slate-700 mx-auto">
                  {didWinMini ? (
                    <Trophy className="w-8 h-8 text-amber-300" />
                  ) : (
                    <Gamepad2 className="w-8 h-8 text-rose-300" />
                  )}
                </div>
                <div
                  className={`font-arcade text-lg tracking-wider ${
                    didWinMini ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {didWinMini ? t.partyOutcomeWin : t.partyOutcomeLose}
                </div>
                <div className="text-xs font-semibold text-slate-200">
                  {miniMeta.title} · {t.partyOutcomeRank(myMiniIdx >= 0 ? myMiniIdx + 1 : miniResults.length, miniResults.length)}
                </div>
                {myMini && (
                  <div className="flex items-center justify-center gap-4 text-xs font-mono-tabular pt-1">
                    <span className="text-slate-200">{myMini.score} pts</span>
                    <span className="text-emerald-300 font-semibold">
                      +{myMini.bonus}c{didWinMini ? ' ★' : ''}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  disabled={!outcomeReady}
                  onClick={handleContinueFromOutcome}
                  className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs tracking-wider arcade-btn-shadow disabled:opacity-50"
                >
                  {t.partyContinueBtn}
                </button>
              </div>
            )}

            {phase === 'minigame_results' && (
              <div className="space-y-3">
                <div className="text-center text-xs font-semibold text-amber-300">{miniMeta.title}</div>
                <div className="divide-y divide-[#1d2d45] bg-[#0b1220] border border-[#263854] rounded-xl px-3">
                  {miniResults.map((r, idx) => (
                    <div key={r.id} className="py-2 flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-slate-400 w-4">#{idx + 1}</span>
                      <PixelBirdPreview skinId={r.skinId} scale={1} className="w-6 h-4 shrink-0" />
                      <span className={`flex-1 truncate ${r.id === selfId ? 'text-amber-200 font-bold' : 'text-slate-200'}`}>
                        {r.alias}
                      </span>
                      <span className="font-mono-tabular text-slate-300">{r.score} pts</span>
                      <span className="font-mono-tabular text-emerald-300 font-semibold">
                        +{r.bonus}c{idx === 0 ? ' ★' : ''}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleNextAfterMinigame}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs tracking-wider arcade-btn-shadow"
                >
                  {round >= PARTY_TOTAL_ROUNDS ? t.partyFinishTitle : t.partyNextRound}
                </button>
              </div>
            )}

            {phase === 'finished' && (
              <div className="space-y-3">
                <div className="bg-[#0b1220] border border-amber-400/40 rounded-xl p-4 text-center space-y-1.5">
                  <Trophy className="w-7 h-7 text-amber-300 mx-auto" />
                  <div className="font-arcade text-sm text-amber-200">{t.partyFinishTitle}</div>
                  {sortedStandings[0] && (
                    <div className="text-xs text-slate-200">
                      {t.mpWinnerLabel}: <strong className="text-amber-300">{sortedStandings[0].alias}</strong>
                    </div>
                  )}
                  <div className="text-xs font-semibold text-emerald-300">
                    {t.partyRewardCoins(rewardedCoins)}
                  </div>
                </div>

                <div className="divide-y divide-[#1d2d45] bg-[#0b1220] border border-[#263854] rounded-xl px-3">
                  {sortedStandings.map((p, idx) => (
                    <div key={p.id} className="py-2 flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-slate-400 w-4">
                        {idx === 0 ? <Crown className="w-3.5 h-3.5 text-amber-400" /> : `#${idx + 1}`}
                      </span>
                      <PixelBirdPreview skinId={p.skinId} scale={1} className="w-6 h-4 shrink-0" />
                      <span className={`flex-1 truncate ${p.id === selfId ? 'text-amber-200 font-bold' : 'text-slate-200'}`}>
                        {p.alias}
                      </span>
                      <span className="font-mono-tabular text-yellow-300">{p.stars}★</span>
                      <span className="font-mono-tabular text-amber-300">{p.coins}c</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={restartParty}
                    className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.partyPlayAgain}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 rounded-xl bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-100 font-semibold text-xs"
                  >
                    {t.home}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

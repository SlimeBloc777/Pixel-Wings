import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Crown,
  Dices,
  Gamepad2,
  Play,
  RotateCcw,
  Star,
  Trophy,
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
  type PartyMinigameId,
} from '../game/multiplayer';
import { drawBirdSprite } from '../game/sprites';
import type { BirdSkinId, BotDifficulty } from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface PartyParticipant {
  id: string;
  alias: string;
  color: string;
  skinId: BirdSkinId;
  isBot: boolean;
  difficulty: BotDifficulty;
  pos: number;
  coins: number;
  stars: number;
}

interface PartyModeModalProps {
  t: TranslationStrings;
  playerAlias: string;
  playerSkin: BirdSkinId;
  botCount: number;
  botDifficulty: BotDifficulty;
  onAwardCoins: (coins: number) => void;
  onLaunchMinigame?: (variant: PartyMinigameId) => void;
  externalMinigameResult?: { variant: PartyMinigameId; score: number; won?: boolean; seq: number } | null;
  onClose: () => void;
}

type PartyPhase = 'board' | 'minigame_intro' | 'minigame_play' | 'minigame_results' | 'finished';

// 16 perimeter positions on a 5x5 grid (top row -> right col -> bottom row -> left col)
const PERIMETER_COORDS: { row: number; col: number }[] = [
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { row: 0, col: 2 },
  { row: 0, col: 3 },
  { row: 0, col: 4 },
  { row: 1, col: 4 },
  { row: 2, col: 4 },
  { row: 3, col: 4 },
  { row: 4, col: 4 },
  { row: 4, col: 3 },
  { row: 4, col: 2 },
  { row: 4, col: 1 },
  { row: 4, col: 0 },
  { row: 3, col: 0 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
];

function buildParticipants(
  playerAlias: string,
  playerSkin: BirdSkinId,
  botCount: number,
  botDifficulty: BotDifficulty,
): PartyParticipant[] {
  const safeBots = Math.max(1, Math.min(7, botCount || 3));
  const human: PartyParticipant = {
    id: 'human',
    alias: playerAlias.trim() || 'Player',
    color: '#fbbf24',
    skinId: playerSkin,
    isBot: false,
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
  onAwardCoins,
  onLaunchMinigame,
  externalMinigameResult,
  onClose,
}: PartyModeModalProps) {
  const [participants, setParticipants] = useState<PartyParticipant[]>(() =>
    buildParticipants(playerAlias, playerSkin, botCount, botDifficulty),
  );
  const [round, setRound] = useState(1);
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState<PartyPhase>('board');
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [lastEvent, setLastEvent] = useState<string>('');
  const [activeMinigame, setActiveMinigame] = useState<PartyMinigameId>('coin_rain');
  const [miniResults, setMiniResults] = useState<{ id: string; alias: string; score: number; bonus: number; isBot: boolean; color: string }[]>([]);
  const [rewardedCoins, setRewardedCoins] = useState(0);
  const rewardSentRef = useRef(false);
  const lastExtSeqRef = useRef(externalMinigameResult?.seq ?? 0);

  const currentTurn = participants[turnIndex] ?? participants[0];

  const sortedStandings = useMemo(() => {
    return [...participants].sort(
      (a, b) => b.stars - a.stars || b.coins - a.coins || b.pos - a.pos,
    );
  }, [participants]);

  const tileLabel = (type: string) => {
    switch (type) {
      case 'start':
        return t.partyTileStart;
      case 'coins':
        return t.partyTileCoins;
      case 'trap':
        return t.partyTileTrap;
      case 'boost':
        return t.partyTileBoost;
      case 'back':
        return t.partyTileBack;
      case 'star':
        return t.partyTileStar;
      case 'minigame':
        return t.partyTileMini;
      default:
        return t.partyTileNormal;
    }
  };

  const tileStyle = (type: string) => {
    switch (type) {
      case 'start':
        return 'bg-sky-500/25 border-sky-400/60 text-sky-200';
      case 'coins':
        return 'bg-amber-400/20 border-amber-300/60 text-amber-200';
      case 'trap':
        return 'bg-rose-500/20 border-rose-400/60 text-rose-200';
      case 'boost':
        return 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200';
      case 'back':
        return 'bg-orange-500/20 border-orange-400/60 text-orange-200';
      case 'star':
        return 'bg-yellow-400/25 border-yellow-300/70 text-yellow-100';
      case 'minigame':
        return 'bg-purple-500/25 border-purple-400/70 text-purple-200';
      default:
        return 'bg-[#121e33] border-[#263854] text-slate-400';
    }
  };

  const advanceTurnOrMinigame = useCallback(
    (triggeredMini: boolean) => {
      if (triggeredMini) {
        const mg = PARTY_MINIGAMES[(round - 1 + Math.floor(Math.random() * PARTY_MINIGAMES.length)) % PARTY_MINIGAMES.length];
        setActiveMinigame(mg);
        setPhase('minigame_intro');
        return;
      }
      if (turnIndex + 1 >= participants.length) {
        const mg = PARTY_MINIGAMES[(round - 1) % PARTY_MINIGAMES.length];
        setActiveMinigame(mg);
        setPhase('minigame_intro');
      } else {
        setTurnIndex((i) => i + 1);
      }
    },
    [turnIndex, participants.length, round],
  );

  const performRoll = useCallback(
    (actorIndex: number) => {
      if (rolling || phase !== 'board') return;
      setRolling(true);
      const roll = Math.floor(Math.random() * 6) + 1;
      arcadeAudio.click();
      window.setTimeout(() => {
        setDiceValue(roll);
        setRolling(false);
        let triggeredMini = false;
        let actorName = '';
        let detail = `+${roll}`;

        setParticipants((prev) => {
          const copy = prev.map((p) => ({ ...p }));
          const actor = copy[actorIndex];
          if (!actor) return prev;
          actorName = actor.alias;
          let nextPos = actor.pos + roll;
          if (nextPos >= PARTY_BOARD_SIZE) {
            nextPos %= PARTY_BOARD_SIZE;
            actor.coins += 10;
            detail = `${roll} (+10c)`;
          }
          let tile = PARTY_BOARD_TILES[nextPos];
          if (tile.type === 'boost') {
            nextPos = (nextPos + tile.value) % PARTY_BOARD_SIZE;
            detail = `→ ${nextPos + 1} (+2)`;
            tile = PARTY_BOARD_TILES[nextPos];
          } else if (tile.type === 'back') {
            nextPos = (nextPos - tile.value + PARTY_BOARD_SIZE) % PARTY_BOARD_SIZE;
            detail = `→ ${nextPos + 1} (-1)`;
            tile = PARTY_BOARD_TILES[nextPos];
          }
          actor.pos = nextPos;
          if (tile.type === 'coins') {
            actor.coins += tile.value;
            detail = `+${tile.value}c`;
            if (!actor.isBot) arcadeAudio.coin(1);
          } else if (tile.type === 'trap') {
            actor.coins = Math.max(0, actor.coins - tile.value);
            detail = `-${tile.value}c`;
            if (!actor.isBot) arcadeAudio.hit();
          } else if (tile.type === 'star') {
            actor.stars += tile.value;
            detail = `+${tile.value} ★`;
            if (!actor.isBot) arcadeAudio.newRecord();
          } else if (tile.type === 'minigame') {
            detail = 'MG!';
            triggeredMini = !actor.isBot;
          }
          return copy;
        });

        window.setTimeout(() => {
          setLastEvent(t.partyEventMsg(actorName, detail));
          advanceTurnOrMinigame(triggeredMini);
        }, 40);
      }, 360);
    },
    [rolling, phase, advanceTurnOrMinigame, t],
  );

  // Auto-roll bot turns cleanly
  useEffect(() => {
    if (phase !== 'board' || rolling || !currentTurn?.isBot) return;
    const timer = window.setTimeout(() => {
      performRoll(turnIndex);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [phase, rolling, currentTurn, turnIndex, performRoll]);

  const handleMinigameFinish = useCallback(
    (humanScore: number) => {
      const results = participants
        .map((p) => ({
          id: p.id,
          alias: p.alias,
          isBot: p.isBot,
          color: p.color,
          score: p.isBot ? simulateBotMinigameScore(activeMinigame, p.difficulty) : humanScore,
          bonus: 0,
        }))
        .sort((a, b) => b.score - a.score);

      results.forEach((r, idx) => {
        r.bonus = idx === 0 ? 18 : idx === 1 ? 10 : idx === 2 ? 6 : 3;
      });

      setMiniResults(results);
      setParticipants((prev) =>
        prev.map((p) => {
          const hit = results.find((r) => r.id === p.id);
          if (!hit) return p;
          const rankIdx = results.findIndex((r) => r.id === p.id);
          return {
            ...p,
            coins: p.coins + hit.bonus,
            stars: rankIdx === 0 ? p.stars + 1 : p.stars,
          };
        }),
      );
      setPhase('minigame_results');
    },
    [participants, activeMinigame],
  );

  useEffect(() => {
    if (!externalMinigameResult || externalMinigameResult.seq <= lastExtSeqRef.current) return;
    lastExtSeqRef.current = externalMinigameResult.seq;
    const boosted = externalMinigameResult.won
      ? Math.max(externalMinigameResult.score, 12)
      : externalMinigameResult.score;
    handleMinigameFinish(boosted);
  }, [externalMinigameResult, handleMinigameFinish]);

  const handleNextAfterMinigame = () => {
    arcadeAudio.click();
    if (round >= PARTY_TOTAL_ROUNDS) {
      if (!rewardSentRef.current) {
        rewardSentRef.current = true;
        const humanRank = sortedStandings.findIndex((p) => !p.isBot);
        const human = participants.find((p) => !p.isBot);
        const prize =
          (humanRank === 0 ? 35 : humanRank === 1 ? 22 : humanRank === 2 ? 14 : 8) +
          Math.floor((human?.coins ?? 0) * 0.25);
        setRewardedCoins(prize);
        onAwardCoins(prize);
      }
      setPhase('finished');
    } else {
      setRound((r) => r + 1);
      setTurnIndex(0);
      setDiceValue(null);
      setPhase('board');
    }
  };

  const restartParty = () => {
    arcadeAudio.click();
    rewardSentRef.current = false;
    setRewardedCoins(0);
    setParticipants(buildParticipants(playerAlias, playerSkin, botCount, botDifficulty));
    setRound(1);
    setTurnIndex(0);
    setDiceValue(null);
    setLastEvent('');
    setPhase('board');
  };

  const miniMeta = {
    coin_rain: { title: t.partyMinigameCoinRain, desc: t.partyMinigameCoinRainDesc },
    reflex_turbo: { title: t.partyMinigameReflex, desc: t.partyMinigameReflexDesc },
    pipe_sprint: { title: t.partyMinigamePipeSprint, desc: t.partyMinigamePipeSprintDesc },
    race: { title: t.partyMinigameRace, desc: t.partyMinigameRaceDesc },
    arena: { title: t.partyMinigameArena, desc: t.partyMinigameArenaDesc },
  }[activeMinigame];

  return (
    <div className="space-y-3 overflow-y-auto pr-0.5 max-h-[82dvh]">
      <div className="flex items-center justify-between pb-2.5 border-b border-[#263854]">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="w-4 h-4 text-purple-300 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-100 truncate">{t.partyTitle}</h2>
          <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 shrink-0">
            {t.partyRound(round, PARTY_TOTAL_ROUNDS)}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {phase === 'board' && (
        <div className="space-y-3">
          {/* 16-tile perimeter 5x5 board */}
          <div className="grid grid-cols-5 gap-1.5 bg-[#0b1220] p-2 rounded-xl border border-[#263854]">
            {Array.from({ length: 25 }).map((_, gridIdx) => {
              const row = Math.floor(gridIdx / 5);
              const col = gridIdx % 5;
              const tileIdx = PERIMETER_COORDS.findIndex((c) => c.row === row && c.col === col);
              if (tileIdx === -1) {
                if (row === 2 && col === 2) {
                  return (
                    <div
                      key={gridIdx}
                      className="col-span-3 row-span-3 hidden"
                    />
                  );
                }
                if (row === 1 && col === 1) {
                  return (
                    <div
                      key={gridIdx}
                      className="col-span-3 row-span-3 flex flex-col items-center justify-center gap-1.5 rounded-lg bg-[#101c30] border border-[#223452] p-2 text-center"
                    >
                      <div className="text-[10px] font-medium text-sky-200 truncate max-w-full">
                        {t.partyTurnLabel(currentTurn?.alias ?? '')}
                      </div>
                      <div className="font-arcade text-xl text-amber-300 tabular-nums leading-none">
                        {rolling ? '…' : diceValue ?? '–'}
                      </div>
                      {!currentTurn?.isBot ? (
                        <button
                          type="button"
                          disabled={rolling}
                          onClick={() => performRoll(turnIndex)}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-[11px] inline-flex items-center gap-1 disabled:opacity-60"
                        >
                          <Dices className="w-3.5 h-3.5" />
                          {rolling ? t.partyRolling : t.partyRollDice}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400">{t.mpBotTag}…</span>
                      )}
                      {lastEvent && (
                        <div className="text-[10px] text-emerald-300 truncate max-w-full">
                          {lastEvent}
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              }
              const tile = PARTY_BOARD_TILES[tileIdx];
              const occupants = participants.filter((p) => p.pos === tileIdx);
              return (
                <div
                  key={gridIdx}
                  className={`relative aspect-square rounded-lg border flex flex-col items-center justify-center p-0.5 ${tileStyle(tile.type)}`}
                >
                  <span className="text-[9px] font-mono-tabular font-bold leading-none">
                    {tileLabel(tile.type)}
                  </span>
                  <span className="text-[7px] opacity-60 leading-none mt-0.5">{tileIdx + 1}</span>
                  {occupants.length > 0 && (
                    <div className="absolute -top-1 -right-1 flex flex-wrap gap-0.5 max-w-[30px] justify-end">
                      {occupants.map((o) => (
                        <span
                          key={o.id}
                          title={o.alias}
                          className="w-2.5 h-2.5 rounded-full border border-slate-950 shadow-sm"
                          style={{ backgroundColor: o.color }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Standings */}
          <div className="grid grid-cols-2 gap-1.5">
            {sortedStandings.slice(0, 8).map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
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
                <span className={`truncate flex-1 ${p.isBot ? 'text-slate-200' : 'text-amber-200 font-semibold'}`}>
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

      {phase === 'minigame_play' && !onLaunchMinigame && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-purple-200 text-center">{miniMeta.title}</div>
          <ClassicFlightMinigame
            variant={activeMinigame}
            playerSkin={playerSkin}
            t={t}
            onDone={handleMinigameFinish}
          />
        </div>
      )}

      {phase === 'minigame_results' && (
        <div className="space-y-3">
          <div className="text-center text-xs font-semibold text-amber-300">{miniMeta.title}</div>
          <div className="divide-y divide-[#1d2d45] bg-[#0b1220] border border-[#263854] rounded-xl px-3">
            {miniResults.map((r, idx) => (
              <div key={r.id} className="py-2 flex items-center gap-2 text-xs">
                <span className="font-mono-tabular text-slate-400 w-4">#{idx + 1}</span>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                <span className={`flex-1 truncate ${r.isBot ? 'text-slate-200' : 'text-amber-200 font-bold'}`}>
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
                <span className={`flex-1 truncate ${p.isBot ? 'text-slate-200' : 'text-amber-200 font-bold'}`}>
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
  );
}

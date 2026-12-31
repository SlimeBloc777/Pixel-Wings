import {
  Clock,
  Coins,
  Crosshair,
  Flag,
  Heart,
  Magnet,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Snowflake,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getAdventureLevel } from '../game/adventure';
import { POWERUP_META } from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import type { HudSnapshot, ViewMode } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  t: TranslationStrings;
  muted: boolean;
  viewMode: ViewMode;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleViewMode: () => void;
}

export function GameHud({
  hud,
  t,
  muted,
  viewMode,
  onTogglePause,
  onToggleMute,
  onToggleViewMode,
}: GameHudProps) {
  const showPlayHud =
    hud.gameState === 'READY' || hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';
  const {
    shield,
    shieldCharges,
    shieldKind,
    magnetTime,
    magnetDuration,
    slowmoTime,
    slowmoDuration,
    turboTime = 0,
    turboDuration = 2.4,
    laserSlowTime = 0,
  } = hud.activePowerUps;

  const hasAnyPowerUp =
    shield || shieldCharges > 0 || magnetTime > 0 || slowmoTime > 0 || turboTime > 0 || laserSlowTime > 0;
  const adv = hud.adventureProgress;
  const race = hud.race;
  const boss = hud.boss;
  const arena = hud.arena;
  const partyMg = hud.partyMinigame;
  const advLevelDef = adv ? getAdventureLevel(adv.levelIndex) : null;
  const advProgress = adv
    ? Math.max(0, Math.min(1, adv.distance / Math.max(1, adv.targetDistance)))
    : 0;
  const advGoalMet = adv
    ? adv.goalType === 'distance' || adv.goalCurrent >= adv.goalTarget
    : false;
  const advStarsPreview = adv ? (adv.star3Met ? 3 : adv.star2Met ? 2 : 1) : 0;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-3 sm:p-4">
      {/* Top row inside game canvas */}
      <div className="flex items-start justify-between gap-2">
        {/* Coins & level (gameplay only) */}
        {showPlayHud ? (
          <div className="flex flex-col gap-1 bg-[#0b1220]/70 backdrop-blur-[2px] border border-white/10 rounded-lg px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 text-amber-300 font-mono-tabular text-xs font-bold leading-none">
              <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{hud.coins}</span>
              {hud.coinStreak >= 3 && (
                <span className="text-[10px] text-amber-200/90">×{hud.coinStreak}</span>
              )}
            </div>
            <div className="text-[10px] text-slate-200/85 leading-none whitespace-nowrap">
              {adv && advLevelDef
                ? `${t.advWorldShort(adv.world)}-${adv.stage} · ${t.mapNames[advLevelDef.mapId]}`
                : `${t.level} ${hud.speedLevel} · ${t.phases[hud.timePhase]}`}
            </div>
            {(hud.battle || arena) && (
              <div
                className="flex items-center gap-0.5 pt-0.5"
                aria-label={t.mpBattleLives(arena ? arena.lives : hud.battle!.lives)}
              >
                {Array.from({ length: arena ? arena.maxLives : hud.battle!.maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < (arena ? arena.lives : hud.battle!.lives)
                        ? 'text-rose-400 fill-rose-500'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div />
        )}

        {/* Center crisp pixel score or Adventure A->B bar during play */}
        {hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED' ? (
          adv ? (
            <div className="flex-1 max-w-[230px] mx-1 bg-[#0b1220]/78 backdrop-blur-[2px] border border-cyan-300/25 rounded-lg px-2.5 py-1.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular leading-none">
                <span className="inline-flex items-center gap-1 text-cyan-200 font-semibold whitespace-nowrap">
                  <Flag className="w-3 h-3 shrink-0" aria-hidden="true" />
                  A→B {Math.round(advProgress * 100)}%
                </span>
                <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-3 h-3 ${
                        advStarsPreview >= n ? 'text-amber-300 fill-amber-300' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    advGoalMet ? 'bg-emerald-400' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.max(2, Math.min(100, Math.round(advProgress * 100)))}%` }}
                />
              </div>
              {adv.goalType !== 'distance' && (
                <div className="flex items-center justify-between text-[10px] leading-none">
                  <span className={advGoalMet ? 'text-emerald-300 font-semibold' : 'text-slate-200'}>
                    {t.advGoalShort(adv.goalType, adv.goalCurrent, adv.goalTarget)}
                  </span>
                  <span className="text-slate-400 font-mono-tabular">
                    {hud.score}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div
              className="font-arcade text-2xl sm:text-3xl text-white text-pixel-shadow tracking-wider tabular-nums select-none pt-0.5"
              aria-label={`${t.scoreAria} ${hud.score}`}
            >
              {hud.score}
            </div>
          )
        ) : (
          <div />
        )}

        {/* Right essential gameplay controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleViewMode();
            }}
            aria-label={viewMode === 'wide' ? t.toClassicAria : t.toWideAria}
            title={viewMode === 'wide' ? t.classic : t.widescreen}
            className="h-10 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0b1220]/75 hover:bg-[#0b1220]/95 border border-white/15 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            {viewMode === 'wide' ? (
              <>
                <Minimize2 className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{t.classic}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{t.widescreen}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={muted ? t.unmuteAria : t.muteAria}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#0b1220]/75 hover:bg-[#0b1220]/95 border border-white/15 text-slate-100 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {(hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePause();
              }}
              aria-label={hud.gameState === 'PAUSED' ? t.resumeAria : t.pauseAria}
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#0b1220]/75 hover:bg-[#0b1220]/95 border border-white/15 text-slate-100 transition-colors"
            >
              {hud.gameState === 'PAUSED' ? (
                <Play className="w-4 h-4" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Active Power-ups bar */}
      {showPlayHud && hasAnyPowerUp && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
          {(shield || shieldCharges > 0) && (
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium bg-[#0b1220]/80 ${
                shieldKind === 'snow' || shieldKind === 'stacked'
                  ? 'text-cyan-100'
                  : 'text-sky-100'
              }`}
              style={{
                borderColor:
                  shieldKind === 'snow' || shieldKind === 'stacked'
                    ? POWERUP_META.snowball.border
                    : POWERUP_META.shield.border,
              }}
            >
              {shieldKind === 'snow' ? (
                <Snowflake className="w-3.5 h-3.5 text-cyan-200 shrink-0" aria-hidden="true" />
              ) : (
                <Shield
                  className={`w-3.5 h-3.5 shrink-0 ${
                    shieldKind === 'stacked' ? 'text-cyan-200' : 'text-sky-300'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>
                {shieldKind === 'stacked'
                  ? t.shieldStack(Math.max(2, shieldCharges))
                  : shieldKind === 'snow'
                    ? t.snow
                    : t.shield}
              </span>
            </div>
          )}

          {magnetTime > 0 && (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium text-purple-100 bg-[#0b1220]/80"
              style={{ borderColor: POWERUP_META.magnet.border }}
            >
              <Magnet className="w-3.5 h-3.5 text-purple-300 shrink-0" aria-hidden="true" />
              <span>{t.magnet}</span>
              <span className="w-10 h-1.5 rounded-full bg-purple-950 overflow-hidden">
                <span
                  className="block h-full bg-purple-400 transition-[width] duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (magnetTime / magnetDuration) * 100))}%` }}
                />
              </span>
            </div>
          )}

          {slowmoTime > 0 && (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium text-emerald-100 bg-[#0b1220]/80"
              style={{ borderColor: POWERUP_META.slowmo.border }}
            >
              <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
              <span>{t.slowmo}</span>
              <span className="w-10 h-1.5 rounded-full bg-emerald-950 overflow-hidden">
                <span
                  className="block h-full bg-emerald-400 transition-[width] duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (slowmoTime / slowmoDuration) * 100))}%` }}
                />
              </span>
            </div>
          )}

          {turboTime > 0 && (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium text-orange-100 bg-[#0b1220]/80"
              style={{ borderColor: POWERUP_META.turbo.border }}
            >
              <Zap className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />
              <span>{t.itemTurbo}</span>
              <span className="w-10 h-1.5 rounded-full bg-orange-950 overflow-hidden">
                <span
                  className="block h-full bg-orange-400 transition-[width] duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (turboTime / turboDuration) * 100))}%` }}
                />
              </span>
            </div>
          )}

          {laserSlowTime > 0 && (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium text-cyan-100 bg-[#0b1220]/85 animate-pulse"
              style={{ borderColor: POWERUP_META.laser.border }}
            >
              <Crosshair className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
              <span>{t.floatLaserHit}</span>
            </div>
          )}
        </div>
      )}

      {/* Race Mode HUD bar (large podium badge + live A <-> B track with birds) */}
      {showPlayHud && race && (() => {
        const badgeStyle =
          race.position === 1
            ? 'bg-amber-400 text-slate-950 border-amber-200'
            : race.position === 2
              ? 'bg-slate-200 text-slate-950 border-white'
              : race.position === 3
                ? 'bg-orange-400 text-slate-950 border-orange-200'
                : 'bg-cyan-500/25 text-cyan-100 border-cyan-300/60';
        const markers = race.markers ?? [];
        const sortedMarkers = [...markers].sort((a, b) => Number(a.isSelf) - Number(b.isSelf));
        return (
          <div className="flex items-center justify-center gap-2 pt-0.5 px-2">
            {/* Big high-contrast position badge */}
            <div
              className={`min-w-[56px] px-2.5 py-1.5 rounded-xl border-2 shadow-md flex flex-col items-center justify-center leading-none shrink-0 ${badgeStyle}`}
              aria-label={t.raceFinishLabel(race.position, race.totalPlayers)}
            >
              <span className="font-arcade text-base sm:text-lg tabular-nums">
                #{race.position}
              </span>
              <span className="text-[9px] font-mono-tabular font-bold opacity-80 mt-0.5">
                /{race.totalPlayers}
              </span>
            </div>

            {/* Lap, direction cue & live A-B mini bar with birds */}
            <div className="flex flex-col gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0b1220]/86 border border-sky-400/45 min-w-[196px] sm:min-w-[236px]">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular leading-none">
                <span className="text-sky-100 font-semibold whitespace-nowrap">
                  {t.mpRaceLapLabel(race.lap, race.totalLaps)}
                  {race.levelLabel ? ` · ${race.levelLabel}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-cyan-200 whitespace-nowrap">
                  {race.turning ? (
                    <>
                      <RotateCcw className="w-3 h-3 animate-spin" aria-hidden="true" />
                      {t.mpRaceTurnCue}
                    </>
                  ) : race.direction === 'AtoB' ? (
                    'A → B'
                  ) : (
                    'B → A'
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-arcade leading-none ${
                    race.direction === 'BtoA' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  A
                </span>
                <div className="relative flex-1 h-3 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-slate-800/95 border border-white/15" />
                  <div
                    className={`absolute left-0 h-1.5 rounded-full transition-[width] duration-100 ${
                      race.direction === 'AtoB' ? 'bg-sky-400/70' : 'bg-indigo-400/70'
                    }`}
                    style={{
                      width: `${Math.round(
                        (race.direction === 'AtoB' ? race.legProgress : 1 - race.legProgress) * 100,
                      )}%`,
                    }}
                  />
                  {sortedMarkers.map((m) => (
                    <span
                      key={m.id}
                      title={m.isSelf ? 'Tú' : undefined}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left] duration-100 ${
                        m.isSelf
                          ? 'w-3.5 h-3.5 bg-amber-300 border-2 border-slate-950 ring-2 ring-amber-200/90 z-10'
                          : 'w-2.5 h-2.5 border border-slate-950/90'
                      }`}
                      style={{
                        left: `${Math.max(4, Math.min(96, Math.round(m.progress * 100)))}%`,
                        backgroundColor: m.isSelf ? '#facc15' : m.color,
                        opacity: m.isSelf || m.sameLap ? 1 : 0.42,
                      }}
                    />
                  ))}
                </div>
                <span
                  className={`text-[10px] font-arcade leading-none ${
                    race.direction === 'AtoB' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  B
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Boss & Boss Rush HUD bar */}
      {showPlayHud && boss && (
        <div className="flex flex-col items-center gap-1 pt-0.5">
          <div className="flex items-center gap-2.5 px-2.5 py-1 rounded-lg bg-[#0b1220]/85 border border-rose-400/50 text-[11px] font-mono-tabular text-slate-100">
            <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
              <Skull className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[120px]">
                {t.bossNames[boss.world] || `${t.bossBadge} ${boss.world}`}
              </span>
            </span>
            <div className="w-20 h-2 rounded-full bg-rose-950 border border-rose-400/35 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100))}%` }}
              />
            </div>
            <span className="text-[10px] text-rose-200 font-bold">
              {boss.hp}/{boss.maxHp}
            </span>
            <span aria-hidden="true" className="text-slate-600">|</span>
            <div className="flex items-center gap-0.5" aria-label={`${boss.playerHearts}/${boss.playerMaxHearts}`}>
              {Array.from({ length: boss.playerMaxHearts }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    idx < boss.playerHearts ? 'text-rose-400 fill-rose-400' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
          {boss.isBossRush && (
            <div className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-mono-tabular text-amber-200">
              {boss.transitioning
                ? t.bossRushTransition(Math.min(10, boss.world + 1))
                : `${t.bossRushTitle} · ${boss.world}/10`}
            </div>
          )}
        </div>
      )}
      {/* Arena 2v2 Team HUD bar */}
      {showPlayHud && arena && (
        <div className="flex items-center justify-center pt-0.5">
          <div className="flex items-center gap-2.5 px-3 py-1 rounded-xl bg-[#0b1220]/86 border border-indigo-400/45 text-[11px] font-mono-tabular">
            <span className={`font-bold ${arena.team === 'blue' ? 'text-sky-300 underline' : 'text-sky-200/80'}`}>
              {t.arenaTeamBlue} {arena.blueAlive}/{arena.blueTotal}
            </span>
            <span className="text-slate-500 font-arcade text-[9px]">VS</span>
            <span className={`font-bold ${arena.team === 'red' ? 'text-rose-300 underline' : 'text-rose-200/80'}`}>
              {t.arenaTeamRed} {arena.redAlive}/{arena.redTotal}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-300 font-semibold">
              {t.arenaHitsLabel(arena.hitsLanded)}
            </span>
          </div>
        </div>
      )}

      {/* Party Minigame HUD bar */}
      {showPlayHud && partyMg && (
        <div className="flex items-center justify-center pt-0.5">
          <div className="flex items-center gap-3 px-3 py-1 rounded-xl bg-[#0b1220]/86 border border-purple-400/50 text-xs font-mono-tabular">
            <span className="text-purple-200 font-semibold">
              {partyMg.variant === 'coin_rain'
                ? t.partyMinigameCoinRain
                : partyMg.variant === 'reflex_turbo'
                  ? t.partyMinigameReflex
                  : partyMg.variant === 'pipe_sprint'
                    ? t.partyMinigamePipeSprint
                    : partyMg.variant === 'race'
                      ? t.partyMinigameRace
                      : t.partyMinigameArena}
            </span>
            <span className="text-amber-300 font-bold">{partyMg.score} pts</span>
            <span className="text-sky-200 font-bold">{partyMg.timeLeft.toFixed(1)}s</span>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Flag,
  Lock,
  MapPin,
  Play,
  Skull,
  Star,
  Swords,
  X,
} from 'lucide-react';
import {
  ADVENTURE_LEVELS,
  ADVENTURE_MAP_UNLOCKS,
  ADVENTURE_SKIN_REWARDS,
  ADVENTURE_STAGES_PER_WORLD,
  ADVENTURE_TOTAL_LEVELS,
  ADVENTURE_WORLD_COUNT,
  ADVENTURE_WORLD_MAPS,
  getBossStars,
  getDefeatedBossCount,
  getLevelStars,
  getTotalAdventureStars,
  getWorldStars,
  isBossRushUnlocked,
  isBossUnlocked,
  isLevelUnlocked,
  isWorldCompleted,
} from '../game/adventure';
import { getBossDef } from '../game/bosses';
import { GAME_MAPS } from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import type { AdventureSaveState } from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface AdventureModalProps {
  t: TranslationStrings;
  adventure: AdventureSaveState;
  initialWorld?: number;
  onStartLevel: (levelIndex: number) => void;
  onStartBoss: (world: number) => void;
  onStartBossRush: () => void;
  onClose: () => void;
}

export function AdventureModal({
  t,
  adventure,
  initialWorld,
  onStartLevel,
  onStartBoss,
  onStartBossRush,
  onClose,
}: AdventureModalProps) {
  const defaultWorld = Math.max(
    1,
    Math.min(ADVENTURE_WORLD_COUNT, initialWorld ?? adventure.highestWorld ?? 1),
  );
  const [selectedWorld, setSelectedWorld] = useState<number>(defaultWorld);

  const totalStars = getTotalAdventureStars(adventure);
  const maxStars = ADVENTURE_TOTAL_LEVELS * 3;
  const worldUnlocked = selectedWorld <= adventure.highestWorld;
  const worldMapId = ADVENTURE_WORLD_MAPS[selectedWorld - 1] || 'default';
  const worldMapDef = GAME_MAPS.find((m) => m.id === worldMapId) || GAME_MAPS[0];
  const worldSkinReward = ADVENTURE_SKIN_REWARDS[selectedWorld];
  const worldMapUnlock = ADVENTURE_MAP_UNLOCKS[selectedWorld];
  const worldStars = getWorldStars(adventure, selectedWorld);
  const worldDone = isWorldCompleted(adventure, selectedWorld);
  const bossUnlocked = isBossUnlocked(adventure, selectedWorld);
  const bossStars = getBossStars(adventure, selectedWorld);
  const bossDef = getBossDef(selectedWorld);
  const defeatedBossCount = getDefeatedBossCount(adventure);
  const rushUnlocked = isBossRushUnlocked(adventure);
  const rushBest = adventure.bossRushBest ?? 0;

  const worldLevels = ADVENTURE_LEVELS.slice(
    (selectedWorld - 1) * ADVENTURE_STAGES_PER_WORLD,
    selectedWorld * ADVENTURE_STAGES_PER_WORLD,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.advTitle}
      className="flex flex-col gap-3 max-h-[82dvh] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#263854]">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 leading-tight truncate">
              {t.advTitle}
            </h2>
            <p className="text-[11px] text-slate-400 font-mono-tabular leading-tight">
              {t.advStarsProgress(totalStars, maxStars)} · {t.advWorldLabel(selectedWorld)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* World selector strip (1..10) */}
      <div
        className="grid grid-cols-5 gap-1.5"
        role="tablist"
        aria-label={t.advTitle}
      >
        {Array.from({ length: ADVENTURE_WORLD_COUNT }, (_, idx) => {
          const w = idx + 1;
          const mapId = ADVENTURE_WORLD_MAPS[idx] || 'default';
          const def = GAME_MAPS.find((m) => m.id === mapId) || GAME_MAPS[0];
          const wUnlocked = w <= adventure.highestWorld;
          const wStars = getWorldStars(adventure, w);
          const wDone = isWorldCompleted(adventure, w);
          const isSelected = w === selectedWorld;
          return (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-adv-world={w}
              onClick={() => setSelectedWorld(w)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg border min-h-[46px] transition-colors ${
                isSelected
                  ? 'border-amber-400 bg-amber-400/15 text-amber-100'
                  : wUnlocked
                    ? 'border-[#263854] bg-[#0e1726] hover:border-slate-400 text-slate-200'
                    : 'border-[#1c2b42] bg-[#0b1220] text-slate-500 opacity-70'
              }`}
            >
              <span
                className="absolute inset-x-1 top-1 h-1 rounded-full opacity-80"
                style={{
                  background: `linear-gradient(90deg, ${def.skyPreviewTop}, ${def.skyPreviewBottom})`,
                }}
                aria-hidden="true"
              />
              <span className="font-mono-tabular text-[11px] font-bold mt-1 leading-none">
                {t.advWorldShort(w)}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[9px] font-mono-tabular leading-none text-slate-300">
                {!wUnlocked ? (
                  <Lock className="w-2.5 h-2.5 text-slate-500" aria-hidden="true" />
                ) : wDone ? (
                  <>
                    <Check className="w-2.5 h-2.5 text-emerald-400" aria-hidden="true" />
                    {wStars}
                  </>
                ) : (
                  <>
                    <Star className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                    {wStars}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* World banner */}
      <div
        className="rounded-xl border border-[#263854] px-3 py-2.5 flex items-center justify-between gap-3"
        style={{
          background: `linear-gradient(135deg, ${worldMapDef.skyPreviewTop}55, #0b1220 82%)`,
        }}
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white truncate">
              {t.advWorldLabel(selectedWorld)} · {t.mapNames[worldMapId]}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 font-mono-tabular">
            {t.advWorldStars(worldStars, 15)}
            {worldUnlocked ? '' : ` · ${t.advLockedWorld(selectedWorld - 1)}`}
          </div>
        </div>

        {(worldSkinReward || worldMapUnlock) && (
          <div className="flex items-center gap-2 shrink-0">
            {worldSkinReward && (
              <div
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 border ${
                  worldDone
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#0b1220]/75 border-white/15 text-amber-200'
                }`}
                title={t.skinNames[worldSkinReward]}
              >
                <PixelBirdPreview skinId={worldSkinReward} scale={1} animate={worldDone} />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {t.skinNames[worldSkinReward]}
                </span>
              </div>
            )}
            {worldMapUnlock && (
              <div
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 border text-[10px] font-medium whitespace-nowrap ${
                  worldDone
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#0b1220]/75 border-cyan-300/35 text-cyan-200'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                {t.mapNames[worldMapUnlock]}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Separate Boss Rush button (unlocked once >= 1 boss defeated) */}
      <button
        type="button"
        disabled={!rushUnlocked}
        onClick={onStartBossRush}
        className={`w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
          rushUnlocked
            ? 'bg-gradient-to-r from-rose-600/25 via-amber-500/20 to-rose-600/25 hover:from-rose-600/35 hover:to-rose-600/35 border-rose-400/55 text-rose-100'
            : 'bg-[#0b1220]/70 border-[#1f2f4a] text-slate-500 cursor-not-allowed opacity-75'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {rushUnlocked ? (
            <Swords className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight truncate">{t.bossRushTitle}</div>
            <div className="text-[10px] font-mono-tabular leading-tight truncate opacity-85">
              {rushUnlocked ? t.bossRushBest(rushBest) : t.bossRushLocked}
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono-tabular font-bold shrink-0 px-2 py-0.5 rounded bg-black/30 border border-white/10">
          {defeatedBossCount}/10
        </span>
      </button>

      {/* Levels list (5 stages + Level 6 Boss per world) */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {worldLevels.map((lvl) => {
          const unlocked = isLevelUnlocked(adventure, lvl.index);
          const stars = getLevelStars(adventure, lvl.index);
          const isFinale = lvl.stage === 5;
          const distMeters = Math.round(lvl.targetDistance / 10);

          return (
            <button
              key={lvl.index}
              type="button"
              disabled={!unlocked}
              onClick={() => onStartLevel(lvl.index)}
              className={`w-full min-h-[58px] rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors ${
                unlocked
                  ? isFinale
                    ? 'bg-[#17253b] hover:bg-[#1f3250] border-amber-400/45 text-slate-100'
                    : 'bg-[#142033] hover:bg-[#1b2c46] border-[#263854] text-slate-100'
                  : 'bg-[#0c1422] border-[#1a273c] text-slate-500 opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold shrink-0 ${
                    !unlocked
                      ? 'bg-[#111c2d] text-slate-500'
                      : stars > 0
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : isFinale
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                          : 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'
                  }`}
                >
                  {unlocked ? `${lvl.world}-${lvl.stage}` : <Lock className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold leading-tight truncate flex items-center gap-1.5">
                    <span>
                      {isFinale ? t.advStageFinale : t.advGoalLabel(lvl.goalType, lvl.goalTarget)}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono-tabular flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-0.5">
                      <Flag className="w-2.5 h-2.5" aria-hidden="true" />
                      {distMeters}m
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-300/90">
                      <Coins className="w-2.5 h-2.5" aria-hidden="true" />
                      +{lvl.rewardCoins}
                    </span>
                    {lvl.movingPipes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-cyan-300/90">{t.advMovingTag}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-0.5" aria-label={`${stars}/3`}>
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        stars >= n ? 'text-amber-300 fill-amber-300' : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
                {unlocked && <Play className="w-3.5 h-3.5 text-amber-300 fill-current shrink-0" />}
              </div>
            </button>
          );
        })}

        {/* Stage 6: Zone Boss (immediately unlocked if Stage 5 already cleared!) */}
        <button
          type="button"
          disabled={!bossUnlocked}
          onClick={() => onStartBoss(selectedWorld)}
          className={`w-full min-h-[60px] rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors ${
            bossUnlocked
              ? 'bg-gradient-to-r from-[#26162c] to-[#1d1d34] hover:from-[#331b3a] hover:to-[#282447] border-rose-400/55 text-rose-50'
              : 'bg-[#0c1422] border-[#1a273c] text-slate-500 opacity-65 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold shrink-0 ${
                bossUnlocked
                  ? bossStars > 0
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                  : 'bg-[#111c2d] text-slate-500'
              }`}
            >
              {bossUnlocked ? <Skull className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold leading-tight truncate flex items-center gap-1.5">
                <span>
                  {selectedWorld}-6 · {t.bossNames[selectedWorld] || t.bossBadge}
                </span>
              </div>
              <div className="text-[10px] font-mono-tabular flex items-center gap-1.5 flex-wrap opacity-85">
                <span className="text-rose-300">{t.bossBadge}</span>
                <span aria-hidden="true">·</span>
                <span>HP {bossDef.maxHp}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 text-amber-300">
                  <Coins className="w-2.5 h-2.5" aria-hidden="true" />+{bossDef.rewardCoins}
                </span>
              </div>
              {!bossUnlocked && (
                <div className="text-[10px] text-slate-500 truncate">{t.bossLockedDesc}</div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-0.5" aria-label={`${bossStars}/3`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${
                    bossStars >= n ? 'text-amber-300 fill-amber-300' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            {bossUnlocked && <Play className="w-3.5 h-3.5 text-rose-300 fill-current shrink-0" />}
          </div>
        </button>
      </div>

      {/* Controller hint */}
      <div className="text-[10px] text-center text-slate-400 pt-1 border-t border-[#1c2b42]">
        {t.gamepadHint}
      </div>
    </div>
  );
}

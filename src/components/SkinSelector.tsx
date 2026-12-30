import { useState } from 'react';
import { Check, Coins, Lock, MapPin, Palette, X } from 'lucide-react';
import {
  BIRD_SKINS,
  GAME_MAPS,
  QUEST_CELESTIAL_STREAK_GOAL,
  QUEST_PHOENIX_GOAL,
} from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import type { ResolvedModMap, ResolvedModSkin } from '../game/mods';
import type { BirdSkin, BirdSkinId, MapId } from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface SkinSelectorProps {
  t: TranslationStrings;
  selectedSkin: BirdSkinId;
  unlockedSkins: BirdSkinId[];
  selectedMap: MapId;
  unlockedMaps: MapId[];
  totalCoins: number;
  christmasActive: boolean;
  bossRushBest?: number;
  bossesDefeated?: number;
  questsCompleted?: number;
  questBestStreak?: number;
  raceWins?: number;
  onSelectSkin: (skinId: BirdSkinId) => void;
  onSelectMap: (mapId: MapId) => void;
  modSkins?: ResolvedModSkin[];
  activeModSkinKey?: string | null;
  onSelectModSkin?: (key: string | null) => void;
  modMaps?: ResolvedModMap[];
  activeModMapKey?: string | null;
  onSelectModMap?: (key: string | null) => void;
}

function MapMiniScene({ mapId }: { mapId: MapId }) {
  const def = GAME_MAPS.find((m) => m.id === mapId) || GAME_MAPS[0];
  return (
    <svg
      viewBox="0 0 96 48"
      className="w-full h-12 rounded-md overflow-hidden block"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${mapId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={def.skyPreviewTop} />
          <stop offset="100%" stopColor={def.skyPreviewBottom} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="96" height="40" fill={`url(#sky-${mapId})`} />

      {mapId === 'default' && (
        <>
          <rect x="10" y="8" width="16" height="5" fill="rgba(255,255,255,0.9)" />
          <rect x="14" y="5" width="8" height="4" fill="rgba(255,255,255,0.9)" />
          <rect x="6" y="20" width="12" height="20" fill={def.horizonColor} />
          <rect x="20" y="14" width="10" height="26" fill={def.horizonColor} />
          <rect x="34" y="22" width="14" height="18" fill={def.horizonColor} />
          <rect x="0" y="32" width="96" height="8" fill={def.accentColor} />
          <rect x="64" y="0" width="12" height="16" fill={def.pipeBase} />
          <rect x="62" y="13" width="16" height="4" fill={def.pipeLight} />
          <rect x="64" y="29" width="12" height="11" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'city' && (
        <>
          <rect x="4" y="8" width="16" height="32" fill="#1e293b" />
          <rect x="22" y="2" width="18" height="38" fill="#0f172a" />
          <rect x="42" y="12" width="16" height="28" fill="#1e293b" />
          <rect x="76" y="6" width="18" height="34" fill="#0f172a" />
          <rect x="8" y="12" width="3" height="3" fill="#fde047" />
          <rect x="13" y="18" width="3" height="3" fill="#fde047" />
          <rect x="26" y="8" width="3" height="3" fill="#fde047" />
          <rect x="32" y="14" width="3" height="3" fill="#fde047" />
          <rect x="26" y="22" width="3" height="3" fill="#fde047" />
          <rect x="46" y="18" width="3" height="3" fill="#fde047" />
          <rect x="80" y="12" width="3" height="3" fill="#fde047" />
          <rect x="86" y="20" width="3" height="3" fill="#fde047" />
          <rect x="62" y="24" width="12" height="16" fill={def.pipeBase} />
          <rect x="60" y="24" width="16" height="3" fill="#facc15" />
        </>
      )}

      {mapId === 'forest' && (
        <>
          <polygon points="18,0 28,0 10,40 2,40" fill="rgba(254,249,195,0.2)" />
          <rect x="8" y="16" width="6" height="24" fill="#451a03" />
          <rect x="2" y="10" width="18" height="12" fill="#15803d" />
          <rect x="5" y="5" width="12" height="6" fill="#22c55e" />
          <rect x="30" y="20" width="6" height="20" fill="#451a03" />
          <rect x="22" y="14" width="22" height="12" fill="#166534" />
          <rect x="26" y="9" width="14" height="6" fill="#4ade80" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#22c55e" />
          <rect x="64" y="28" width="12" height="12" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'desert' && (
        <>
          <circle cx="20" cy="11" r="6" fill="#fef08a" />
          <rect x="0" y="28" width="44" height="12" fill="#d97706" />
          <rect x="8" y="22" width="26" height="8" fill="#d97706" />
          <rect x="38" y="30" width="58" height="10" fill="#b45309" />
          <rect x="46" y="16" width="4" height="18" fill="#15803d" />
          <rect x="42" y="20" width="4" height="3" fill="#15803d" />
          <rect x="42" y="17" width="3" height="5" fill="#15803d" />
          <rect x="50" y="22" width="4" height="3" fill="#15803d" />
          <rect x="64" y="0" width="12" height="16" fill={def.pipeBase} />
          <rect x="62" y="13" width="16" height="4" fill="#fde68a" />
          <rect x="64" y="28" width="12" height="12" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'snow' && (
        <>
          <polygon points="0,40 18,12 36,40" fill="#64748b" />
          <polygon points="10,24 18,12 26,24" fill="#f8fafc" />
          <polygon points="24,40 44,16 62,40" fill="#94a3b8" />
          <polygon points="36,26 44,16 52,26" fill="#ffffff" />
          <rect x="12" y="6" width="2" height="2" fill="#ffffff" />
          <rect x="32" y="10" width="2" height="2" fill="#ffffff" />
          <rect x="52" y="8" width="2" height="2" fill="#ffffff" />
          <rect x="84" y="14" width="2" height="2" fill="#ffffff" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#ffffff" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'volcano' && (
        <>
          <polygon points="6,40 24,10 42,40" fill="#3f1d1d" />
          <polygon points="20,17 24,10 28,17" fill="#fb923c" />
          <rect x="22" y="17" width="3" height="16" fill="#f97316" />
          <rect x="48" y="6" width="2" height="2" fill="#fde047" />
          <rect x="14" y="12" width="2" height="2" fill="#fb923c" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#ea580c" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'ocean' && (
        <>
          <polygon points="10,0 24,0 14,40 2,40" fill="rgba(186,230,253,0.22)" />
          <polygon points="36,0 48,0 38,40 28,40" fill="rgba(186,230,253,0.16)" />
          <rect x="12" y="22" width="5" height="18" fill="#0f766e" />
          <rect x="22" y="18" width="4" height="22" fill="#f43f5e" />
          <circle cx="44" cy="14" r="2.5" fill="rgba(224,242,254,0.8)" />
          <circle cx="52" cy="8" r="2" fill="rgba(224,242,254,0.75)" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#7dd3fc" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'factory' && (
        <>
          <rect x="6" y="12" width="18" height="28" fill="#334155" />
          <rect x="10" y="6" width="5" height="8" fill="#475569" />
          <circle cx="34" cy="24" r="9" fill="#92400e" />
          <circle cx="34" cy="24" r="4" fill="#451a03" />
          <rect x="46" y="16" width="10" height="24" fill="#1f2937" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#f59e0b" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'sky' && (
        <>
          <rect x="8" y="22" width="28" height="10" fill="#f8fafc" />
          <rect x="14" y="16" width="16" height="8" fill="#ffffff" />
          <rect x="34" y="12" width="22" height="7" fill="rgba(255,255,255,0.9)" />
          <rect x="0" y="30" width="96" height="10" fill="#e0f2fe" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#facc15" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      {mapId === 'castle' && (
        <>
          <rect x="4" y="14" width="16" height="26" fill="#312e81" />
          <rect x="4" y="10" width="4" height="5" fill="#312e81" />
          <rect x="10" y="10" width="4" height="5" fill="#312e81" />
          <rect x="16" y="10" width="4" height="5" fill="#312e81" />
          <rect x="10" y="20" width="4" height="6" fill="#fde047" />
          <rect x="34" y="18" width="18" height="22" fill="#1e1b4b" />
          <rect x="64" y="0" width="12" height="15" fill={def.pipeBase} />
          <rect x="62" y="12" width="16" height="4" fill="#94a3b8" />
          <rect x="64" y="27" width="12" height="13" fill={def.pipeBase} />
        </>
      )}

      <rect x="0" y="38" width="96" height="3" fill={def.groundTop} />
      <rect x="0" y="41" width="96" height="7" fill={def.groundBody} />
    </svg>
  );
}

export function SkinSelector({
  t,
  selectedSkin,
  unlockedSkins,
  selectedMap,
  unlockedMaps,
  totalCoins,
  christmasActive,
  bossRushBest = 0,
  bossesDefeated = 0,
  questsCompleted = 0,
  questBestStreak = 0,
  raceWins = 0,
  onSelectSkin,
  onSelectMap,
  modSkins = [],
  activeModSkinKey = null,
  onSelectModSkin,
  modMaps = [],
  activeModMapKey = null,
  onSelectModMap,
}: SkinSelectorProps) {
  const [tab, setTab] = useState<'skins' | 'maps'>('skins');
  const [inspectedSkinId, setInspectedSkinId] = useState<BirdSkinId | null>(null);

  const isSkinUnlocked = (skin: BirdSkin): boolean => {
    const isAnyExclusive = Boolean(skin.exclusiveSource);
    return (
      unlockedSkins.includes(skin.id) ||
      (!isAnyExclusive &&
        (skin.seasonal ? christmasActive && totalCoins >= skin.cost : totalCoins >= skin.cost))
    );
  };

  const visibleSkins = BIRD_SKINS.filter(
    (skin) => !skin.seasonal || christmasActive || unlockedSkins.includes(skin.id),
  );

  const inspectedSkin =
    inspectedSkinId !== null
      ? (BIRD_SKINS.find((s) => s.id === inspectedSkinId && !isSkinUnlocked(s)) ?? null)
      : null;

  const getSkinUnlockInfo = (skin: BirdSkin) => {
    const skinName = t.skinNames[skin.id] || skin.name;
    let tag = t.skinUnlockTagCoins;
    let detail = t.skinLockedTitle(skinName, skin.cost);
    let progressCurrent: number | null = null;
    let progressGoal: number | null = null;
    let progressLabel: string | null = null;

    if (skin.exclusiveSource === 'adventure' && skin.unlockWorld) {
      tag = t.skinUnlockTagAdventure;
      detail = t.skinAdvLockedTitle(skinName, skin.unlockWorld);
    } else if (skin.exclusiveSource === 'boss_rush' && skin.unlockAchievement) {
      tag = t.skinUnlockTagBossRush;
      detail = t.achNames[skin.unlockAchievement].desc;
      progressCurrent = Math.min(10, Math.max(0, bossRushBest));
      progressGoal = 10;
      progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
    } else if (skin.exclusiveSource === 'achievement' && skin.unlockAchievement) {
      tag = t.skinUnlockTagAchievement;
      detail = t.achNames[skin.unlockAchievement].desc;
      if (skin.unlockAchievement === 'bosses_5') {
        progressCurrent = Math.min(5, Math.max(0, bossesDefeated));
        progressGoal = 5;
        progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
      } else if (skin.unlockAchievement === 'bosses_10') {
        progressCurrent = Math.min(10, Math.max(0, bossesDefeated));
        progressGoal = 10;
        progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
      } else if (skin.unlockAchievement === 'race_win_1') {
        progressCurrent = Math.min(1, Math.max(0, raceWins));
        progressGoal = 1;
        progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
      }
    } else if (skin.exclusiveSource === 'quests' && skin.id === 'phoenix') {
      tag = t.skinUnlockTagQuests;
      detail = t.questsSkinGoalQuests(QUEST_PHOENIX_GOAL);
      progressCurrent = Math.min(QUEST_PHOENIX_GOAL, Math.max(0, questsCompleted));
      progressGoal = QUEST_PHOENIX_GOAL;
      progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
    } else if (skin.exclusiveSource === 'quests' && skin.id === 'celestial') {
      tag = t.skinUnlockTagQuests;
      detail = t.questsSkinGoalStreak(QUEST_CELESTIAL_STREAK_GOAL);
      progressCurrent = Math.min(QUEST_CELESTIAL_STREAK_GOAL, Math.max(0, questBestStreak));
      progressGoal = QUEST_CELESTIAL_STREAK_GOAL;
      progressLabel = t.skinUnlockProgress(progressCurrent, progressGoal);
    } else {
      tag = skin.seasonal ? t.skinUnlockTagSeasonal : t.skinUnlockTagCoins;
      detail = skin.seasonal
        ? `${t.skinLockedTitle(skinName, skin.cost)}. ${t.skinUnlockSeasonalNote}`
        : t.skinUnlockCoinsRemaining(totalCoins, skin.cost);
      progressCurrent = Math.min(skin.cost, Math.max(0, totalCoins));
      progressGoal = skin.cost > 0 ? skin.cost : null;
      progressLabel = t.skinUnlockCoinsRemaining(totalCoins, skin.cost);
    }

    const pct =
      progressCurrent !== null && progressGoal && progressGoal > 0
        ? Math.min(100, Math.round((progressCurrent / progressGoal) * 100))
        : null;

    return { skinName, tag, detail, progressLabel, pct };
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={t.skinsModalTitle}
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b1220] border border-[#263854]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'skins'}
            onClick={() => setTab('skins')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'skins'
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            {t.shopTabSkins}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'maps'}
            onClick={() => {
              setInspectedSkinId(null);
              setTab('maps');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'maps'
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {t.shopTabMaps}
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-xs text-amber-300 font-mono-tabular shrink-0">
          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
          {totalCoins}
        </span>
      </div>

      {tab === 'skins' ? (
        <div className="space-y-2.5">
          <h2 className="text-xs font-medium text-slate-400">{t.skinSectionTitle}</h2>

          {inspectedSkin && (() => {
            const info = getSkinUnlockInfo(inspectedSkin);
            return (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl bg-[#0e1b2e] border border-cyan-400/45 p-3 flex items-start gap-3 animate-arcade-pop"
              >
                <div className="w-12 h-12 rounded-lg bg-[#0b1220] border border-[#263854] flex items-center justify-center shrink-0">
                  <PixelBirdPreview skinId={inspectedSkin.id} scale={2.2} animate />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {info.skinName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-400/30 rounded px-1.5 py-0.5 leading-none">
                          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                          {info.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        {t.skinUnlockHowTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedSkinId(null)}
                      aria-label={t.closeAria}
                      className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-[#17253b] transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-snug">{info.detail}</p>
                  {info.pct !== null && info.progressLabel && (
                    <div className="pt-0.5 space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-[#0b1220] overflow-hidden border border-[#263854]">
                        <div
                          className="h-full bg-cyan-400 transition-all"
                          style={{ width: `${info.pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-tabular text-cyan-200/90 leading-none">
                        {info.progressLabel}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-4 gap-2">
            {visibleSkins.map((skin) => {
              const isAdventureExclusive = skin.exclusiveSource === 'adventure';
              const isBossRushExclusive = skin.exclusiveSource === 'boss_rush';
              const isAchievementExclusive = skin.exclusiveSource === 'achievement';
              const isUnlocked = isSkinUnlocked(skin);
              const isSelected = !activeModSkinKey && selectedSkin === skin.id;
              const isInspected = inspectedSkin?.id === skin.id;
              const skinName = t.skinNames[skin.id] || skin.name;
              const lockShort =
                isAdventureExclusive && skin.unlockWorld
                  ? t.advWorldShort(skin.unlockWorld)
                  : isBossRushExclusive
                    ? 'BR 10'
                    : skin.unlockAchievement === 'bosses_5'
                      ? '5 J'
                      : skin.unlockAchievement === 'bosses_10'
                        ? '10 J'
                        : skin.unlockAchievement === 'race_win_1'
                          ? '1.º'
                          : skin.id === 'phoenix'
                            ? '12 M'
                            : skin.id === 'celestial'
                              ? '7 D'
                              : String(skin.cost);
              const lockTitle =
                isAdventureExclusive && skin.unlockWorld
                  ? t.skinAdvLockedTitle(skinName, skin.unlockWorld)
                  : (isBossRushExclusive || isAchievementExclusive) && skin.unlockAchievement
                    ? t.skinAchLockedTitle(skinName, t.achNames[skin.unlockAchievement].desc)
                    : skin.id === 'phoenix'
                      ? `${skinName} — ${t.questsSkinGoalQuests(QUEST_PHOENIX_GOAL)}`
                      : skin.id === 'celestial'
                        ? `${skinName} — ${t.questsSkinGoalStreak(QUEST_CELESTIAL_STREAK_GOAL)}`
                        : t.skinLockedTitle(skinName, skin.cost);

              return (
                <button
                  key={skin.id}
                  type="button"
                  aria-pressed={!isUnlocked ? isInspected : isSelected}
                  onClick={() => {
                    if (isUnlocked) {
                      setInspectedSkinId(null);
                      onSelectSkin(skin.id);
                    } else {
                      setInspectedSkinId((prev) => (prev === skin.id ? null : skin.id));
                    }
                  }}
                  title={isUnlocked ? t.skinUnlockedTitle(skinName) : lockTitle}
                  className={`group relative flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border transition-colors min-h-[76px] cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                      : isInspected
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                        : isUnlocked
                          ? 'bg-[#17253b] border-[#263854] hover:border-slate-400 text-slate-300'
                          : 'bg-[#0e1726] border-[#1c2b42] hover:border-cyan-400/60 text-slate-500 opacity-85'
                  }`}
                >
                  <div className="h-9 flex items-center justify-center">
                    <PixelBirdPreview
                      skinId={skin.id}
                      scale={2}
                      animate={isSelected}
                      className={!isUnlocked ? 'grayscale opacity-50' : ''}
                    />
                  </div>
                  {isUnlocked ? (
                    <span className="text-[11px] font-medium truncate max-w-full leading-none">
                      {skinName}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular leading-none text-slate-400">
                      <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      {lockShort}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {modSkins.length > 0 && onSelectModSkin && (
            <div className="pt-2 border-t border-[#263854] space-y-2">
              <div className="text-[11px] font-medium text-sky-300">
                {t.modsLocalSectionTitle}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {modSkins.map((ms) => {
                  const isModSelected = activeModSkinKey === ms.key;
                  return (
                    <button
                      key={ms.key}
                      type="button"
                      aria-pressed={isModSelected}
                      onClick={() => {
                        setInspectedSkinId(null);
                        onSelectModSkin(isModSelected ? null : ms.key);
                      }}
                      title={`${ms.name} (${ms.modName})`}
                      className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border transition-colors min-h-[76px] ${
                        isModSelected
                          ? 'bg-sky-400/15 border-sky-400 text-sky-100'
                          : 'bg-[#17253b] border-[#263854] hover:border-sky-400/60 text-slate-300'
                      }`}
                    >
                      <div className="h-9 flex items-center justify-center">
                        <PixelBirdPreview
                          skinId="classic"
                          skinOverride={ms}
                          scale={2}
                          animate={isModSelected}
                        />
                      </div>
                      <span className="text-[11px] font-medium truncate max-w-full leading-none">
                        {ms.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <h2 className="text-xs font-medium text-slate-400">{t.mapSectionTitle}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GAME_MAPS.map((map) => {
              const isAdventureOnly = typeof map.unlockWorld === 'number';
              const isUnlocked =
                unlockedMaps.includes(map.id) || (!isAdventureOnly && totalCoins >= map.cost);
              const isSelected = !activeModMapKey && selectedMap === map.id;
              const mapName = t.mapNames[map.id] || map.name;
              const mapLockShort =
                isAdventureOnly && map.unlockWorld
                  ? t.advWorldShort(map.unlockWorld)
                  : String(map.cost);

              return (
                <button
                  key={map.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onSelectMap(map.id)}
                  title={
                    isUnlocked
                      ? t.mapUnlockedTitle(mapName)
                      : isAdventureOnly && map.unlockWorld
                        ? t.mapAdvLockedTitle(mapName, map.unlockWorld)
                        : t.mapLockedTitle(mapName, map.cost)
                  }
                  className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left transition-colors ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                      : isUnlocked
                        ? 'bg-[#17253b] border-[#263854] hover:border-slate-400 text-slate-200'
                        : 'bg-[#0e1726] border-[#1c2b42] text-slate-500 opacity-80 cursor-not-allowed'
                  }`}
                >
                  <div className={!isUnlocked ? 'grayscale opacity-50' : ''}>
                    <MapMiniScene mapId={map.id} />
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <span className="text-xs font-medium truncate">{mapName}</span>
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-label={t.mapEquippedTag} />
                    ) : !isUnlocked ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular text-slate-400 shrink-0">
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                        {mapLockShort}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {modMaps.length > 0 && onSelectModMap && (
            <div className="pt-2 border-t border-[#263854] space-y-2">
              <div className="text-[11px] font-medium text-sky-300">
                {t.modsLocalSectionTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {modMaps.map((mm) => {
                  const isModSelected = activeModMapKey === mm.key;
                  return (
                    <button
                      key={mm.key}
                      type="button"
                      onClick={() => onSelectModMap(isModSelected ? null : mm.key)}
                      title={`${mm.name} (${mm.modName})`}
                      className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left transition-colors ${
                        isModSelected
                          ? 'bg-sky-400/15 border-sky-400 text-sky-100'
                          : 'bg-[#17253b] border-[#263854] hover:border-sky-400/60 text-slate-200'
                      }`}
                    >
                      <div
                        className="w-full h-12 rounded-md border border-slate-800"
                        style={{
                          background: `linear-gradient(to bottom, ${mm.skyPreviewTop} 0%, ${mm.skyPreviewBottom} 76%, ${mm.groundTop} 76%, ${mm.groundBody} 88%)`,
                        }}
                        aria-hidden="true"
                      />
                      <div className="flex items-center justify-between gap-1 px-0.5">
                        <span className="text-xs font-medium truncate">{mm.name}</span>
                        {isModSelected && (
                          <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-label={t.mapEquippedTag} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

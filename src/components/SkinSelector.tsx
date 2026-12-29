import { useState } from 'react';
import { Check, Coins, Lock, MapPin, Palette } from 'lucide-react';
import { BIRD_SKINS, GAME_MAPS } from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import type { BirdSkinId, MapId } from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface SkinSelectorProps {
  t: TranslationStrings;
  selectedSkin: BirdSkinId;
  unlockedSkins: BirdSkinId[];
  selectedMap: MapId;
  unlockedMaps: MapId[];
  totalCoins: number;
  christmasActive: boolean;
  onSelectSkin: (skinId: BirdSkinId) => void;
  onSelectMap: (mapId: MapId) => void;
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
  onSelectSkin,
  onSelectMap,
}: SkinSelectorProps) {
  const [tab, setTab] = useState<'skins' | 'maps'>('skins');

  const visibleSkins = BIRD_SKINS.filter(
    (skin) => !skin.seasonal || christmasActive || unlockedSkins.includes(skin.id),
  );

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
            onClick={() => setTab('maps')}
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
          <div className="grid grid-cols-4 gap-2">
            {visibleSkins.map((skin) => {
              const isQuestExclusive = skin.exclusiveSource === 'quests';
              const isAdventureExclusive = skin.exclusiveSource === 'adventure';
              const isUnlocked =
                unlockedSkins.includes(skin.id) ||
                (!isQuestExclusive &&
                  !isAdventureExclusive &&
                  (skin.seasonal
                    ? christmasActive && totalCoins >= skin.cost
                    : totalCoins >= skin.cost));
              const isSelected = selectedSkin === skin.id;
              const skinName = t.skinNames[skin.id] || skin.name;
              const lockShort =
                isAdventureExclusive && skin.unlockWorld
                  ? t.advWorldShort(skin.unlockWorld)
                  : skin.id === 'phoenix'
                    ? '12 M'
                    : skin.id === 'celestial'
                      ? '7 D'
                      : String(skin.cost);
              const lockTitle =
                isAdventureExclusive && skin.unlockWorld
                  ? t.skinAdvLockedTitle(skinName, skin.unlockWorld)
                  : skin.id === 'phoenix'
                    ? `${skinName} — ${t.questsSkinGoalQuests(12)}`
                    : skin.id === 'celestial'
                      ? `${skinName} — ${t.questsSkinGoalStreak(7)}`
                      : t.skinLockedTitle(skinName, skin.cost);

              return (
                <button
                  key={skin.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onSelectSkin(skin.id)}
                  title={isUnlocked ? t.skinUnlockedTitle(skinName) : lockTitle}
                  className={`group relative flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border transition-colors min-h-[76px] ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                      : isUnlocked
                        ? 'bg-[#17253b] border-[#263854] hover:border-slate-400 text-slate-300'
                        : 'bg-[#0e1726] border-[#1c2b42] text-slate-500 opacity-75 cursor-not-allowed'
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
        </div>
      ) : (
        <div className="space-y-2.5">
          <h2 className="text-xs font-medium text-slate-400">{t.mapSectionTitle}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GAME_MAPS.map((map) => {
              const isAdventureOnly = typeof map.unlockWorld === 'number';
              const isUnlocked =
                unlockedMaps.includes(map.id) || (!isAdventureOnly && totalCoins >= map.cost);
              const isSelected = selectedMap === map.id;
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
        </div>
      )}
    </div>
  );
}

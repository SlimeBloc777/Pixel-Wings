import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { TranslationStrings } from '../game/i18n';
import {
  CLASSIC_BASE_SKIN_COLORS,
  DEFAULT_BASE_MAP_COLORS,
  DEFAULT_PHYSICS_MULTIPLIERS,
  MAX_MAPS_PER_MOD,
  MAX_MOD_JSON_BYTES,
  MAX_SKINS_PER_MOD,
  PHYSICS_BOUNDS,
  adjustHexBrightness,
  createDefaultModBirdFromClassic,
  createDefaultModMap,
  createEmptyModDraft,
  getUtf8ByteLength,
  slugifyModId,
  validateAndParseModJson,
  type ModBirdSkin,
  type ModMapTheme,
  type ModPack,
  type ModPhysicsTweaks,
  type ModValidationErrorCode,
} from '../game/mods';
import { PixelBirdPreview } from './PixelBirdPreview';

type CreatorTab = 'general' | 'birds' | 'maps' | 'physics';

const BIRD_COLOR_KEYS: Array<keyof Omit<ModBirdSkin, 'id' | 'name'>> = [
  'body',
  'bodyDark',
  'bodyLight',
  'belly',
  'wing',
  'beak',
  'beakDark',
  'outline',
];

const MAP_COLOR_KEYS: Array<keyof Omit<ModMapTheme, 'id' | 'name'>> = [
  'skyPreviewTop',
  'skyPreviewBottom',
  'horizonColor',
  'accentColor',
  'groundTop',
  'groundBody',
  'pipeBase',
  'pipeLight',
];

const PHYSICS_KEYS: Array<keyof Required<ModPhysicsTweaks>> = [
  'gravityScale',
  'flapScale',
  'speedScale',
  'gapScale',
  'maxFallScale',
];

interface ModCreatorModalProps {
  t: TranslationStrings;
  onBack: () => void;
  onInstall: (mod: ModPack) => void;
  onShareJson?: (filename: string, json: string) => boolean;
  onActionSound?: () => void;
}

export function ModCreatorModal({
  t,
  onBack,
  onInstall,
  onShareJson,
  onActionSound,
}: ModCreatorModalProps) {
  const [tab, setTab] = useState<CreatorTab>('general');
  const [draft, setDraft] = useState<ModPack>(() => createEmptyModDraft());
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);
  const [selectedBirdIdx, setSelectedBirdIdx] = useState(0);
  const [selectedMapIdx, setSelectedMapIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const safeBirdIdx = Math.min(selectedBirdIdx, Math.max(0, draft.skins.length - 1));
  const safeMapIdx = Math.min(selectedMapIdx, Math.max(0, draft.maps.length - 1));
  const activeBird: ModBirdSkin | undefined = draft.skins[safeBirdIdx];
  const activeMap: ModMapTheme | undefined = draft.maps[safeMapIdx];

  const physicsValues: Required<ModPhysicsTweaks> = useMemo(
    () => ({
      gravityScale: draft.physics?.gravityScale ?? 1,
      flapScale: draft.physics?.flapScale ?? 1,
      speedScale: draft.physics?.speedScale ?? 1,
      gapScale: draft.physics?.gapScale ?? 1,
      maxFallScale: draft.physics?.maxFallScale ?? 1,
    }),
    [draft.physics],
  );

  const hasNonDefaultPhysics = PHYSICS_KEYS.some((k) => physicsValues[k] !== 1);

  const clearFeedback = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const formatModError = (code: ModValidationErrorCode, detail?: string): string => {
    const base = t.modErrorByCode[code] ?? t.modErrorByCode.invalid_json;
    return detail ? `${base} (${detail})` : base;
  };

  const buildValidatedExport = (): { mod: ModPack; json: string; filename: string } | null => {
    clearFeedback();
    const cleanedPhysics: ModPhysicsTweaks | undefined = hasNonDefaultPhysics
      ? {
          gravityScale: physicsValues.gravityScale,
          flapScale: physicsValues.flapScale,
          speedScale: physicsValues.speedScale,
          gapScale: physicsValues.gapScale,
          maxFallScale: physicsValues.maxFallScale,
        }
      : undefined;

    const candidate: ModPack = {
      id: slugifyModId(draft.id || draft.name, 'mi_mod'),
      name: draft.name.trim(),
      version: draft.version.trim() || '1.0.0',
      author: draft.author.trim() || 'Creador',
      ...(draft.description?.trim() ? { description: draft.description.trim() } : {}),
      enabled: true,
      skins: draft.skins.map((s, idx) => ({
        ...s,
        id: slugifyModId(s.id || s.name, `ave_${idx + 1}`),
        name: s.name.trim() || `Ave ${idx + 1}`,
      })),
      maps: draft.maps.map((m, idx) => ({
        ...m,
        id: slugifyModId(m.id || m.name, `mapa_${idx + 1}`),
        name: m.name.trim() || `Mapa ${idx + 1}`,
      })),
      ...(cleanedPhysics ? { physics: cleanedPhysics } : {}),
    };

    const rawJson = JSON.stringify(candidate, null, 2);
    if (getUtf8ByteLength(rawJson) > MAX_MOD_JSON_BYTES) {
      setErrorMsg(t.modCreatorTooLargeMsg);
      return null;
    }

    const parsed = validateAndParseModJson(rawJson);
    if (!parsed.ok) {
      setErrorMsg(formatModError(parsed.errorCode, parsed.detail));
      return null;
    }

    const finalJson = JSON.stringify(parsed.mod, null, 2);
    return {
      mod: parsed.mod,
      json: finalJson,
      filename: `${parsed.mod.id}.json`,
    };
  };

  const handleInstall = () => {
    const built = buildValidatedExport();
    if (!built) return;
    onActionSound?.();
    onInstall(built.mod);
  };

  const handleDownload = () => {
    const built = buildValidatedExport();
    if (!built) return;
    onActionSound?.();
    try {
      const blob = new Blob([built.json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = built.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSuccessMsg(t.modCreatorExportedMsg);
    } catch {
      if (onShareJson?.(built.filename, built.json)) {
        setSuccessMsg(t.modCreatorSharedMsg);
      } else {
        setErrorMsg(t.modErrorByCode.invalid_json);
      }
    }
  };

  const handleShare = async () => {
    const built = buildValidatedExport();
    if (!built) return;
    onActionSound?.();
    if (onShareJson && onShareJson(built.filename, built.json)) {
      setSuccessMsg(t.modCreatorSharedMsg);
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: built.filename,
          text: built.json,
        });
        setSuccessMsg(t.modCreatorSharedMsg);
        return;
      }
    } catch {
      // Fallback to clipboard copy if share sheet dismissed or unsupported
    }
    try {
      await navigator.clipboard.writeText(built.json);
      setCopied(true);
      setSuccessMsg(t.modsCopied);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg(t.modErrorByCode.invalid_json);
    }
  };

  const handleCopy = async () => {
    const built = buildValidatedExport();
    if (!built) return;
    onActionSound?.();
    try {
      await navigator.clipboard.writeText(built.json);
      setCopied(true);
      setSuccessMsg(t.modsCopied);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg(t.modErrorByCode.invalid_json);
    }
  };

  const updateBird = (idx: number, patch: Partial<ModBirdSkin>) => {
    clearFeedback();
    setDraft((prev) => ({
      ...prev,
      skins: prev.skins.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddBird = () => {
    if (draft.skins.length >= MAX_SKINS_PER_MOD) return;
    clearFeedback();
    const nextIdx = draft.skins.length;
    setDraft((prev) => ({
      ...prev,
      skins: [...prev.skins, createDefaultModBirdFromClassic(nextIdx + 1)],
    }));
    setSelectedBirdIdx(nextIdx);
  };

  const handleDuplicateBird = () => {
    if (!activeBird || draft.skins.length >= MAX_SKINS_PER_MOD) return;
    clearFeedback();
    const nextNum = draft.skins.length + 1;
    const copy: ModBirdSkin = {
      ...activeBird,
      id: slugifyModId(`${activeBird.id}_${nextNum}`, `ave_${nextNum}`),
      name: `${activeBird.name.slice(0, 15)} ${nextNum}`,
    };
    const nextIdx = draft.skins.length;
    setDraft((prev) => ({ ...prev, skins: [...prev.skins, copy] }));
    setSelectedBirdIdx(nextIdx);
  };

  const handleDeleteBird = (idx: number) => {
    clearFeedback();
    setDraft((prev) => ({
      ...prev,
      skins: prev.skins.filter((_, i) => i !== idx),
    }));
    setSelectedBirdIdx((prev) => Math.max(0, Math.min(prev, draft.skins.length - 2)));
  };

  const handleAutoShadeBird = () => {
    if (!activeBird) return;
    updateBird(safeBirdIdx, {
      bodyDark: adjustHexBrightness(activeBird.body, 0.72),
      bodyLight: adjustHexBrightness(activeBird.body, 1.24),
      beakDark: adjustHexBrightness(activeBird.beak, 0.74),
    });
  };

  const handleResetBirdClassic = () => {
    if (!activeBird) return;
    updateBird(safeBirdIdx, { ...CLASSIC_BASE_SKIN_COLORS });
  };

  const updateMap = (idx: number, patch: Partial<ModMapTheme>) => {
    clearFeedback();
    setDraft((prev) => ({
      ...prev,
      maps: prev.maps.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const handleAddMap = () => {
    if (draft.maps.length >= MAX_MAPS_PER_MOD) return;
    clearFeedback();
    const nextIdx = draft.maps.length;
    setDraft((prev) => ({
      ...prev,
      maps: [...prev.maps, createDefaultModMap(nextIdx + 1)],
    }));
    setSelectedMapIdx(nextIdx);
  };

  const handleDeleteMap = (idx: number) => {
    clearFeedback();
    setDraft((prev) => ({
      ...prev,
      maps: prev.maps.filter((_, i) => i !== idx),
    }));
    setSelectedMapIdx((prev) => Math.max(0, Math.min(prev, draft.maps.length - 2)));
  };

  const handleResetMapDefault = () => {
    if (!activeMap) return;
    updateMap(safeMapIdx, { ...DEFAULT_BASE_MAP_COLORS });
  };

  const updatePhysics = (key: keyof Required<ModPhysicsTweaks>, value: number) => {
    clearFeedback();
    const rounded = Math.round(value * 100) / 100;
    setDraft((prev) => ({
      ...prev,
      physics: {
        ...DEFAULT_PHYSICS_MULTIPLIERS,
        ...(prev.physics ?? {}),
        [key]: rounded,
      },
    }));
  };

  const tabs: Array<{ id: CreatorTab; label: string; count?: number }> = [
    { id: 'general', label: t.modCreatorTabGeneral },
    { id: 'birds', label: t.modCreatorTabBirds, count: draft.skins.length },
    { id: 'maps', label: t.modCreatorTabMaps, count: draft.maps.length },
    { id: 'physics', label: t.modCreatorTabPhysics },
  ];

  return (
    <div className="flex flex-col gap-3 max-h-[82dvh] overflow-y-auto pr-0.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#263854]">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[36px] px-2.5 rounded-lg bg-[#0b1220] hover:bg-[#17253b] border border-[#263854] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.modCreatorBack}</span>
        </button>
        <h2 className="text-sm font-semibold text-amber-200 truncate">{t.modCreatorTitle}</h2>
        <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">APK</span>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-[#0b1220] p-1 rounded-lg border border-[#263854]">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[34px] px-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-[#17253b]'
              }`}
            >
              {item.label}
              {item.count !== undefined ? ` (${item.count})` : ''}
            </button>
          );
        })}
      </div>

      {/* GENERAL TAB */}
      {tab === 'general' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 col-span-2">
              <span className="text-[11px] text-slate-300">{t.modCreatorNameLabel}</span>
              <input
                type="text"
                maxLength={32}
                value={draft.name}
                onChange={(e) => {
                  const val = e.target.value;
                  clearFeedback();
                  setDraft((prev) => ({
                    ...prev,
                    name: val,
                    id: idManuallyEdited ? prev.id : slugifyModId(val, 'mi_mod'),
                  }));
                }}
                className="w-full h-9 rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none px-2.5 text-xs text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-300">{t.modCreatorIdLabel}</span>
              <input
                type="text"
                maxLength={32}
                value={draft.id}
                onChange={(e) => {
                  setIdManuallyEdited(true);
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, id: slugifyModId(e.target.value, prev.id) }));
                }}
                className="w-full h-9 rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none px-2.5 text-xs font-mono text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-300">{t.modCreatorVersionLabel}</span>
              <input
                type="text"
                maxLength={16}
                value={draft.version}
                onChange={(e) => {
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, version: e.target.value }));
                }}
                className="w-full h-9 rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none px-2.5 text-xs font-mono text-slate-100"
              />
            </label>
            <label className="space-y-1 col-span-2">
              <span className="text-[11px] text-slate-300">{t.modCreatorAuthorLabel}</span>
              <input
                type="text"
                maxLength={24}
                value={draft.author}
                onChange={(e) => {
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, author: e.target.value }));
                }}
                className="w-full h-9 rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none px-2.5 text-xs text-slate-100"
              />
            </label>
            <label className="space-y-1 col-span-2">
              <span className="text-[11px] text-slate-300">{t.modCreatorDescLabel}</span>
              <textarea
                rows={2}
                maxLength={120}
                value={draft.description ?? ''}
                onChange={(e) => {
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, description: e.target.value }));
                }}
                className="w-full rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none px-2.5 py-2 text-xs text-slate-100 resize-none"
              />
            </label>
          </div>
        </div>
      )}

      {/* BIRDS TAB */}
      {tab === 'birds' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {draft.skins.map((s, idx) => (
              <button
                key={`${s.id}_${idx}`}
                type="button"
                onClick={() => setSelectedBirdIdx(idx)}
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors truncate max-w-[120px] ${
                  idx === safeBirdIdx
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#0b1220] border-[#263854] text-slate-300 hover:text-white'
                }`}
              >
                {s.name || `Ave ${idx + 1}`}
              </button>
            ))}
            <button
              type="button"
              disabled={draft.skins.length >= MAX_SKINS_PER_MOD}
              onClick={handleAddBird}
              className="min-h-[32px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.modCreatorAddBird}</span>
            </button>
          </div>

          {!activeBird ? (
            <p className="text-xs text-slate-400 py-4 text-center">{t.modCreatorEmptyBirds}</p>
          ) : (
            <div className="space-y-3">
              {/* Live Bird Preview */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#0b1220] border border-[#263854] p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[72px] h-[64px] rounded-lg bg-gradient-to-b from-[#4dc1cb]/40 to-[#a7ebf0]/20 border border-[#263854] flex items-center justify-center shrink-0">
                    <PixelBirdPreview
                      skinId="classic"
                      skinOverride={{
                        ...activeBird,
                        id: 'classic',
                        cost: 0,
                      }}
                      scale={3}
                      animate
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] text-slate-400">{t.modCreatorPreviewLabel}</div>
                    <input
                      type="text"
                      maxLength={20}
                      value={activeBird.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateBird(safeBirdIdx, {
                          name: val,
                          id: slugifyModId(val, activeBird.id),
                        });
                      }}
                      className="w-full h-8 rounded-lg bg-[#17253b] border border-[#263854] focus:border-amber-400 focus:outline-none px-2 text-xs font-semibold text-slate-100"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={draft.skins.length >= MAX_SKINS_PER_MOD}
                    onClick={handleDuplicateBird}
                    title={t.modCreatorDuplicate}
                    aria-label={t.modCreatorDuplicate}
                    className="w-8 h-8 rounded-lg bg-[#17253b] hover:bg-[#203350] disabled:opacity-40 border border-[#263854] inline-flex items-center justify-center text-slate-200 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBird(safeBirdIdx)}
                    aria-label={t.modsDeleteAria(activeBird.name)}
                    className="w-8 h-8 rounded-lg bg-[#17253b] hover:bg-rose-500/20 border border-[#263854] inline-flex items-center justify-center text-slate-300 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Helper buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAutoShadeBird}
                  className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] text-sky-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.modCreatorAutoShade}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetBirdClassic}
                  className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-[#0b1220] hover:bg-[#17253b] border border-[#263854] text-slate-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.modCreatorResetClassic}</span>
                </button>
              </div>

              {/* Bird Color Grid */}
              <div className="grid grid-cols-2 gap-2">
                {BIRD_COLOR_KEYS.map((field) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#0b1220] border border-[#263854] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-200 truncate">
                        {t.modCreatorBirdColorLabels[field]}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 uppercase">
                        {activeBird[field]}
                      </div>
                    </div>
                    <input
                      type="color"
                      value={activeBird[field]}
                      onChange={(e) => updateBird(safeBirdIdx, { [field]: e.target.value })}
                      className="w-8 h-8 rounded border border-[#263854] bg-transparent cursor-pointer shrink-0 p-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MAPS TAB */}
      {tab === 'maps' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {draft.maps.map((m, idx) => (
              <button
                key={`${m.id}_${idx}`}
                type="button"
                onClick={() => setSelectedMapIdx(idx)}
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors truncate max-w-[120px] ${
                  idx === safeMapIdx
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#0b1220] border-[#263854] text-slate-300 hover:text-white'
                }`}
              >
                {m.name || `Mapa ${idx + 1}`}
              </button>
            ))}
            <button
              type="button"
              disabled={draft.maps.length >= MAX_MAPS_PER_MOD}
              onClick={handleAddMap}
              className="min-h-[32px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.modCreatorAddMap}</span>
            </button>
          </div>

          {!activeMap ? (
            <p className="text-xs text-slate-400 py-4 text-center">{t.modCreatorEmptyMaps}</p>
          ) : (
            <div className="space-y-3">
              {/* Live Mini Map Preview */}
              <div className="rounded-xl bg-[#0b1220] border border-[#263854] overflow-hidden">
                <div
                  className="relative h-28 w-full overflow-hidden"
                  style={{
                    background: `linear-gradient(to bottom, ${activeMap.skyPreviewTop}, ${activeMap.skyPreviewBottom})`,
                  }}
                >
                  {/* Horizon strip */}
                  <div
                    className="absolute bottom-7 left-0 right-0 h-5 opacity-80"
                    style={{ backgroundColor: activeMap.horizonColor }}
                  />
                  {/* Accent sun / hill stripe */}
                  <div
                    className="absolute top-3 left-5 w-7 h-7 rounded-full opacity-80"
                    style={{ backgroundColor: activeMap.accentColor }}
                  />
                  {/* Preview pipe */}
                  <div
                    className="absolute right-8 bottom-7 w-9 h-16 border-x-2 border-t-2 border-slate-900/50"
                    style={{ backgroundColor: activeMap.pipeBase }}
                  >
                    <div
                      className="h-full w-2.5 opacity-85"
                      style={{ backgroundColor: activeMap.pipeLight }}
                    />
                    <div
                      className="absolute -top-3 -left-1 -right-1 h-3 border-2 border-slate-900/50"
                      style={{ backgroundColor: activeMap.pipeBase }}
                    />
                  </div>
                  {/* Bird preview inside map */}
                  <div className="absolute left-12 top-8">
                    <PixelBirdPreview
                      skinId="classic"
                      skinOverride={
                        activeBird
                          ? { ...activeBird, id: 'classic', cost: 0 }
                          : undefined
                      }
                      scale={2}
                      animate
                    />
                  </div>
                  {/* Ground */}
                  <div
                    className="absolute bottom-5 left-0 right-0 h-2"
                    style={{ backgroundColor: activeMap.groundTop }}
                  />
                  <div
                    className="absolute bottom-0 left-0 right-0 h-5"
                    style={{ backgroundColor: activeMap.groundBody }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5">
                  <input
                    type="text"
                    maxLength={20}
                    value={activeMap.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateMap(safeMapIdx, {
                        name: val,
                        id: slugifyModId(val, activeMap.id),
                      });
                    }}
                    className="flex-1 h-8 rounded-lg bg-[#17253b] border border-[#263854] focus:border-amber-400 focus:outline-none px-2 text-xs font-semibold text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleResetMapDefault}
                    title={t.modCreatorResetDefault}
                    aria-label={t.modCreatorResetDefault}
                    className="w-8 h-8 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] inline-flex items-center justify-center text-slate-200 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMap(safeMapIdx)}
                    aria-label={t.modsDeleteAria(activeMap.name)}
                    className="w-8 h-8 rounded-lg bg-[#17253b] hover:bg-rose-500/20 border border-[#263854] inline-flex items-center justify-center text-slate-300 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Map Color Grid */}
              <div className="grid grid-cols-2 gap-2">
                {MAP_COLOR_KEYS.map((field) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#0b1220] border border-[#263854] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-200 truncate">
                        {t.modCreatorMapColorLabels[field]}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 uppercase">
                        {activeMap[field]}
                      </div>
                    </div>
                    <input
                      type="color"
                      value={activeMap[field]}
                      onChange={(e) => updateMap(safeMapIdx, { [field]: e.target.value })}
                      className="w-8 h-8 rounded border border-[#263854] bg-transparent cursor-pointer shrink-0 p-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PHYSICS TAB */}
      {tab === 'physics' && (
        <div className="space-y-3">
          {hasNonDefaultPhysics && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-400/10 border border-amber-400/40 px-3 py-2 text-xs text-amber-200 leading-snug">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.modCreatorPhysicsNote}</span>
            </div>
          )}

          <div className="space-y-2.5">
            {PHYSICS_KEYS.map((key) => {
              const bounds = PHYSICS_BOUNDS[key];
              const val = physicsValues[key];
              return (
                <div
                  key={key}
                  className="rounded-lg bg-[#0b1220] border border-[#263854] px-3 py-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">
                      {t.modCreatorPhysicsLabels[key]}
                    </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        val !== 1 ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {val.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={bounds.min}
                    max={bounds.max}
                    step={0.05}
                    value={val}
                    onChange={(e) => updatePhysics(key, Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>{bounds.min}x</span>
                    <span>1.00x</span>
                    <span>{bounds.max}x</span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              clearFeedback();
              setDraft((prev) => ({
                ...prev,
                physics: { ...DEFAULT_PHYSICS_MULTIPLIERS },
              }));
            }}
            className="w-full min-h-[36px] rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.modCreatorResetPhysics}</span>
          </button>
        </div>
      )}

      {/* Feedback */}
      {errorMsg && (
        <p
          role="alert"
          className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/35 rounded-lg px-3 py-2 leading-snug"
        >
          {errorMsg}
        </p>
      )}
      {successMsg && (
        <p
          role="status"
          className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-400/35 rounded-lg px-3 py-2 leading-snug"
        >
          {successMsg}
        </p>
      )}

      {/* Bottom Action Bar */}
      <div className="pt-2 border-t border-[#263854] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleInstall}
          className="min-h-[40px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.modCreatorInstallLocal}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="min-h-[40px] px-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.modCreatorShareNative}</span>
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="min-h-[38px] px-3 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.modCreatorExportJson}</span>
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[38px] px-3 rounded-lg bg-[#0b1220] hover:bg-[#17253b] border border-[#263854] text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{copied ? t.modsCopied : t.modCreatorCopyJson}</span>
        </button>
      </div>
    </div>
  );
}

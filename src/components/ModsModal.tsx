import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  Plus,
  Puzzle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../game/i18n';
import {
  createSampleModTemplateJson,
  hasActivePhysicsMods,
  hasPhysicsTweaks,
  type ModPack,
  type ModStoreState,
  type ModValidationErrorCode,
} from '../game/mods';
import { ModCreatorModal } from './ModCreatorModal';
import { PixelBirdPreview } from './PixelBirdPreview';

interface ModsModalProps {
  t: TranslationStrings;
  modStore: ModStoreState;
  onInstallMod: (mod: ModPack) => void;
  onToggleMod: (modId: string) => void;
  onDeleteMod: (modId: string) => void;
  onParseMod: (
    rawJson: string,
  ) => { ok: true; mod: ModPack } | { ok: false; errorCode: ModValidationErrorCode; detail?: string };
  onCopySuccess?: () => void;
  canCreateMods?: boolean;
  onShareModJson?: (filename: string, json: string) => boolean;
  onClose: () => void;
}

export function ModsModal({
  t,
  modStore,
  onInstallMod,
  onToggleMod,
  onDeleteMod,
  onParseMod,
  onCopySuccess,
  canCreateMods = false,
  onShareModJson,
  onClose,
}: ModsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const physicsActive = hasActivePhysicsMods(modStore);

  const formatModError = (code: ModValidationErrorCode, detail?: string): string => {
    const base = t.modErrorByCode[code] ?? t.modErrorByCode.invalid_json;
    return detail ? `${base} (${detail})` : base;
  };

  const handleInstallRaw = (raw: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const parsed = onParseMod(raw);
    if (!parsed.ok) {
      setErrorMsg(formatModError(parsed.errorCode, parsed.detail));
      return;
    }
    onInstallMod(parsed.mod);
    setPasteText('');
    setPasteOpen(false);
    setSuccessMsg(t.modInstalledMsg(parsed.mod.name));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 256 * 1024) {
      setErrorMsg(formatModError('invalid_json', 'max 256KB'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleInstallRaw(content);
    };
    reader.onerror = () => {
      setErrorMsg(formatModError('invalid_json'));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    try {
      const blob = new Blob([createSampleModTemplateJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pixel-wing-mod-template.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setPasteOpen(true);
      setPasteText(createSampleModTemplateJson());
    }
  };

  const handleCopyTemplate = async () => {
    const json = createSampleModTemplateJson();
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      onCopySuccess?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setPasteOpen(true);
      setPasteText(json);
    }
  };

  const formatPhysicsSummary = (mod: ModPack): string => {
    if (!mod.physics) return '';
    const parts: string[] = [];
    if (mod.physics.gravityScale !== undefined && mod.physics.gravityScale !== 1) {
      parts.push(`g:${mod.physics.gravityScale}x`);
    }
    if (mod.physics.flapScale !== undefined && mod.physics.flapScale !== 1) {
      parts.push(`flap:${mod.physics.flapScale}x`);
    }
    if (mod.physics.speedScale !== undefined && mod.physics.speedScale !== 1) {
      parts.push(`vel:${mod.physics.speedScale}x`);
    }
    if (mod.physics.gapScale !== undefined && mod.physics.gapScale !== 1) {
      parts.push(`gap:${mod.physics.gapScale}x`);
    }
    if (mod.physics.maxFallScale !== undefined && mod.physics.maxFallScale !== 1) {
      parts.push(`fall:${mod.physics.maxFallScale}x`);
    }
    return parts.join(' · ');
  };

  if (creatorOpen && canCreateMods) {
    return (
      <ModCreatorModal
        t={t}
        onBack={() => setCreatorOpen(false)}
        onShareJson={onShareModJson}
        onActionSound={onCopySuccess}
        onInstall={(mod) => {
          onInstallMod(mod);
          setCreatorOpen(false);
          setErrorMsg(null);
          setSuccessMsg(t.modInstalledMsg(mod.name));
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 max-h-[78dvh] overflow-y-auto pr-0.5">
      <div className="flex items-center justify-between pb-2.5 border-b border-[#263854]">
        <div className="flex items-center gap-2 min-w-0">
          <Puzzle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100 truncate">{t.modsTitle}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">{t.modsSubtitle}</p>

      {canCreateMods && (
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setSuccessMsg(null);
            setCreatorOpen(true);
          }}
          className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.modsCreateBtn}</span>
        </button>
      )}

      {physicsActive && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg bg-amber-400/10 border border-amber-400/40 px-3 py-2 text-xs text-amber-200 leading-snug"
        >
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.modsRankingPausedNote}</span>
        </div>
      )}

      {/* Import & template actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[40px] px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.modsImportFile}</span>
        </button>
        <button
          type="button"
          onClick={() => setPasteOpen((prev) => !prev)}
          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <FileJson className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
          <span>{t.modsPasteJson}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#0b1220] hover:bg-[#17253b] border border-[#263854] text-sky-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.modsDownloadTemplate}</span>
        </button>
        <button
          type="button"
          onClick={handleCopyTemplate}
          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0b1220] hover:bg-[#17253b] border border-[#263854] text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{copied ? t.modsCopied : t.modsCopyTemplate}</span>
        </button>
      </div>

      {pasteOpen && (
        <div className="space-y-2 pt-1">
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='{ "id": "mi_mod", "name": "Mi Mod", ... }'
            rows={6}
            className="w-full rounded-lg bg-[#0b1220] border border-[#263854] focus:border-amber-400 focus:outline-none p-2.5 text-xs font-mono text-slate-100 resize-y"
          />
          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={() => handleInstallRaw(pasteText)}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 text-xs font-semibold transition-colors"
          >
            {t.modsInstallBtn}
          </button>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/35 rounded-lg px-3 py-2 leading-snug">
          {errorMsg}
        </p>
      )}
      {successMsg && (
        <p role="status" className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-400/35 rounded-lg px-3 py-2 leading-snug">
          {successMsg}
        </p>
      )}

      {/* Installed list */}
      <div className="pt-2 border-t border-[#263854] space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-medium text-slate-200">{t.modsInstalledTitle}</span>
          <span className="font-mono-tabular">{modStore.mods.length}</span>
        </div>

        {modStore.mods.length === 0 ? (
          <div className="py-5 text-center space-y-1">
            <p className="text-xs font-medium text-slate-300">{t.modsEmptyTitle}</p>
            <p className="text-[11px] text-slate-400 leading-relaxed">{t.modsEmptyHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1d2d45]">
            {modStore.mods.map((mod) => {
              const physText = formatPhysicsSummary(mod);
              return (
                <div key={mod.id} className="py-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{mod.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        <span>{mod.author}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">v{mod.version}</span>
                        {mod.skins.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{t.modsSkinsCount(mod.skins.length)}</span>
                          </>
                        )}
                        {mod.maps.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{t.modsMapsCount(mod.maps.length)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleMod(mod.id)}
                        aria-pressed={mod.enabled}
                        className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          mod.enabled
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                            : 'bg-[#0b1220] border-[#263854] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {mod.enabled ? t.on : t.off}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMod(mod.id)}
                        aria-label={t.modsDeleteAria(mod.name)}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {mod.description && (
                    <p className="text-[11px] text-slate-300 leading-snug">{mod.description}</p>
                  )}

                  {hasPhysicsTweaks(mod) && physText && (
                    <p className="text-[11px] font-mono-tabular text-amber-200/90">{physText}</p>
                  )}

                  {(mod.skins.length > 0 || mod.maps.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {mod.skins.slice(0, 4).map((s) => (
                        <div
                          key={s.id}
                          className="inline-flex items-center gap-1.5 text-[11px] text-slate-300"
                          title={s.name}
                        >
                          <PixelBirdPreview
                            skinId="classic"
                            skinOverride={{
                              ...s,
                              id: 'classic',
                              cost: 0,
                            }}
                            scale={1}
                          />
                          <span className="truncate max-w-[84px]">{s.name}</span>
                        </div>
                      ))}
                      {mod.maps.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          className="inline-flex items-center gap-1.5 text-[11px] text-slate-300"
                          title={m.name}
                        >
                          <span
                            className="w-5 h-3.5 rounded-sm border border-slate-700 inline-block shrink-0"
                            style={{
                              background: `linear-gradient(to bottom, ${m.skyPreviewTop}, ${m.skyPreviewBottom} 70%, ${m.groundTop} 70%)`,
                            }}
                            aria-hidden="true"
                          />
                          <span className="truncate max-w-[84px]">{m.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import { useRef, useState, type ChangeEvent } from 'react';
import {
  Bug,
  Cloud,
  Download,
  Gauge,
  Globe,
  Monitor,
  Puzzle,
  RefreshCw,
  Sparkles,
  Upload,
  Vibrate,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationStrings } from '../game/i18n';
import type {
  BackdropMode,
  FpsCap,
  GraphicsSettings,
  LanguageId,
  ParticlesMode,
  ResolutionMode,
} from '../game/types';

interface SettingsModalProps {
  t: TranslationStrings;
  language: LanguageId;
  graphics: GraphicsSettings;
  showHaptics?: boolean;
  modsCount?: number;
  onOpenMods?: () => void;
  reportBugUrl?: string;
  onOpenExternalUrl?: (url: string) => void;
  onChangeLanguage: (lang: LanguageId) => void;
  onChangeGraphics: (patch: Partial<GraphicsSettings>) => void;
  onClose: () => void;
  cloudSyncStatus?: 'synced' | 'pending' | 'error' | 'local';
  cloudSyncError?: string | null;
  cloudSyncBusy?: boolean;
  onSyncNow?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => { ok: boolean; message: string };
}

const FPS_OPTIONS: FpsCap[] = ['auto', 60, 90, 120, 144];

export function SettingsModal({
  t,
  language,
  graphics,
  showHaptics = false,
  modsCount = 0,
  onOpenMods,
  reportBugUrl,
  onOpenExternalUrl,
  onChangeLanguage,
  onChangeGraphics,
  onClose,
  cloudSyncStatus = 'local',
  cloudSyncError = null,
  cloudSyncBusy = false,
  onSyncNow,
  onExportBackup,
  onImportBackup,
}: SettingsModalProps) {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleBackupFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackup) return;
    if (file.size > 256 * 1024) {
      setBackupFeedback({ ok: false, text: t.dataImportErr });
      return;
    }
    try {
      const text = await file.text();
      const res = onImportBackup(text);
      setBackupFeedback({ ok: res.ok, text: res.message });
    } catch {
      setBackupFeedback({ ok: false, text: t.dataImportErr });
    }
  };

  const syncLabel =
    cloudSyncStatus === 'synced'
      ? t.dataStatusSynced
      : cloudSyncStatus === 'error'
        ? t.dataStatusError
        : cloudSyncStatus === 'pending'
          ? t.dataStatusPending
          : t.dataStatusLocal;

  const syncTone =
    cloudSyncStatus === 'synced'
      ? 'text-emerald-300'
      : cloudSyncStatus === 'error'
        ? 'text-rose-300'
        : cloudSyncStatus === 'pending'
          ? 'text-amber-300'
          : 'text-slate-400';
  const pillClass = (active: boolean) =>
    `px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors text-center ${
      active
        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
        : 'bg-[#17253b] border-[#263854] text-slate-300 hover:border-slate-400'
    }`;

  return (
    <div className="space-y-4 overflow-y-auto pr-0.5">
      <div className="flex items-center justify-between pb-3 border-b border-[#263854]">
        <h2 className="text-sm font-semibold text-slate-100">{t.settingsTitle}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Language selector */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Globe className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
          <span>{t.languageLabel}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeLanguage(opt.id)}
              title={opt.label}
              className={pillClass(language === opt.id)}
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      {/* Resolution / sharpness */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Monitor className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
          <span>{t.resolutionLabel}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['low', 'medium', 'high'] as ResolutionMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeGraphics({ resolution: mode })}
              className={pillClass(graphics.resolution === mode)}
            >
              {mode === 'low' ? t.resLow : mode === 'medium' ? t.resMedium : t.resHigh}
            </button>
          ))}
        </div>
      </div>

      {/* Particles */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-purple-300" aria-hidden="true" />
          <span>{t.particlesLabel}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['off', 'low', 'full'] as ParticlesMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeGraphics({ particles: mode })}
              className={pillClass(graphics.particles === mode)}
            >
              {mode === 'off' ? t.partOff : mode === 'low' ? t.partLow : t.partFull}
            </button>
          ))}
        </div>
      </div>

      {/* Background detail */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-300">{t.backdropLabel}</div>
        <div className="grid grid-cols-2 gap-2">
          {(['low', 'full'] as BackdropMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeGraphics({ backdrop: mode })}
              className={pillClass(graphics.backdrop === mode)}
            >
              {mode === 'low' ? t.bgLow : t.bgFull}
            </button>
          ))}
        </div>
      </div>

      {/* Party board render mode (3D Voxel vs 2D Renewed) */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-300">{t.partyBoardLabel}</div>
        <div className="grid grid-cols-2 gap-2">
          {(['3d', '2d'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeGraphics({ partyBoardRender: mode })}
              className={pillClass((graphics.partyBoardRender ?? '3d') === mode)}
            >
              {mode === '3d' ? t.partyBoard3d : t.partyBoard2d}
            </button>
          ))}
        </div>
      </div>

      {/* Refresh rate / FPS cap */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Gauge className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
          <span>{t.fpsLabel}</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {FPS_OPTIONS.map((fps) => (
            <button
              key={String(fps)}
              type="button"
              onClick={() => onChangeGraphics({ fpsCap: fps })}
              className={pillClass(graphics.fpsCap === fps)}
            >
              {fps === 'auto' ? t.fpsAuto : fps}
            </button>
          ))}
        </div>
      </div>

      {/* Screen shake & flash */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#263854]">
        <span className="text-xs font-medium text-slate-300">{t.shakeLabel}</span>
        <div className="grid grid-cols-2 gap-1.5 w-32 shrink-0">
          <button
            type="button"
            onClick={() => onChangeGraphics({ screenShake: true })}
            className={pillClass(graphics.screenShake)}
          >
            {t.on}
          </button>
          <button
            type="button"
            onClick={() => onChangeGraphics({ screenShake: false })}
            className={pillClass(!graphics.screenShake)}
          >
            {t.off}
          </button>
        </div>
      </div>

      {/* Haptics (active on Android APK) */}
      {showHaptics && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Vibrate className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            {t.hapticsLabel}
          </span>
          <div className="grid grid-cols-2 gap-1.5 w-32 shrink-0">
            <button
              type="button"
              onClick={() => onChangeGraphics({ haptics: true })}
              className={pillClass(graphics.haptics)}
            >
              {t.on}
            </button>
            <button
              type="button"
              onClick={() => onChangeGraphics({ haptics: false })}
              className={pillClass(!graphics.haptics)}
            >
              {t.off}
            </button>
          </div>
        </div>
      )}

      {/* Data & Cloud backup management */}
      {(onExportBackup || onImportBackup || onSyncNow) && (
        <div className="pt-2 border-t border-[#263854] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Cloud className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span>{t.dataCloudTitle}</span>
            </span>
            <span className={`text-[11px] font-medium ${syncTone}`}>{syncLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {onExportBackup && (
              <button
                type="button"
                onClick={() => {
                  onExportBackup();
                  setBackupFeedback({ ok: true, text: t.dataExportOk });
                }}
                className="py-2 px-2 rounded-lg bg-[#17253b] hover:bg-[#1e304c] border border-[#263854] text-slate-200 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3 text-sky-300 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.dataExportBtn}</span>
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleBackupFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="py-2 px-2 rounded-lg bg-[#17253b] hover:bg-[#1e304c] border border-[#263854] text-slate-200 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1"
                >
                  <Upload className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dataImportBtn}</span>
                </button>
              </>
            )}
            {onSyncNow && (
              <button
                type="button"
                onClick={onSyncNow}
                disabled={cloudSyncBusy || cloudSyncStatus === 'local'}
                className="py-2 px-2 rounded-lg bg-[#17253b] hover:bg-[#1e304c] border border-[#263854] text-slate-200 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3 h-3 text-emerald-300 shrink-0 ${cloudSyncBusy ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="truncate">{t.dataSyncNowBtn}</span>
              </button>
            )}
          </div>
          {cloudSyncError && cloudSyncStatus !== 'local' && (
            <p className="text-[11px] leading-snug text-rose-300 break-words">{cloudSyncError}</p>
          )}
          {backupFeedback && (
            <p
              className={`text-[11px] leading-snug ${
                backupFeedback.ok ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {backupFeedback.text}
            </p>
          )}
        </div>
      )}

      {/* Local Mods */}
      {onOpenMods && (
        <div className="pt-2 border-t border-[#263854]">
          <button
            type="button"
            onClick={onOpenMods}
            className="w-full py-2.5 px-3 rounded-lg bg-[#17253b] hover:bg-[#1e304c] border border-[#263854] hover:border-amber-400/60 text-amber-200 text-xs font-medium transition-colors inline-flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <Puzzle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>{t.modsBtnLabel}</span>
            </span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              {modsCount}
            </span>
          </button>
        </div>
      )}

      {/* Report bug link */}
      {reportBugUrl && (
        <div className={onOpenMods ? 'pt-0' : 'pt-2 border-t border-[#263854]'}>
          <a
            href={reportBugUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (onOpenExternalUrl) {
                e.preventDefault();
                onOpenExternalUrl(reportBugUrl);
              }
            }}
            className="w-full py-2.5 px-3 rounded-lg bg-[#17253b] hover:bg-[#1e304c] border border-[#263854] hover:border-rose-400/60 text-rose-200 text-xs font-medium transition-colors inline-flex items-center justify-center gap-2"
          >
            <Bug className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
            <span>{t.reportBug}</span>
          </a>
        </div>
      )}
    </div>
  );
}


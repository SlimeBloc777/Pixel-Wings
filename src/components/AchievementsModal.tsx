import { useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Coins,
  Crown,
  Flag,
  Flame,
  Gamepad2,
  Lock,
  Magnet,
  Medal,
  Palette,
  Shield,
  Snowflake,
  Star,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, type AchievementDef, type AchievementEvalContext } from '../game/achievements';
import type { TranslationStrings } from '../game/i18n';
import type { AchievementId } from '../game/types';

interface AchievementsModalProps {
  t: TranslationStrings;
  unlockedIds: AchievementId[];
  evalContext: AchievementEvalContext;
  onClose: () => void;
}

function renderIcon(icon: AchievementDef['icon'], unlocked: boolean, seasonal?: 'christmas') {
  const cls = unlocked
    ? seasonal === 'christmas'
      ? 'w-4 h-4 text-cyan-200'
      : 'w-4 h-4 text-amber-300'
    : 'w-4 h-4 text-slate-500';
  switch (icon) {
    case 'trophy':
      return <Trophy className={cls} aria-hidden="true" />;
    case 'star':
      return <Star className={cls} aria-hidden="true" />;
    case 'medal':
      return <Medal className={cls} aria-hidden="true" />;
    case 'coins':
      return <Coins className={cls} aria-hidden="true" />;
    case 'flame':
      return <Flame className={cls} aria-hidden="true" />;
    case 'shield':
      return <Shield className={cls} aria-hidden="true" />;
    case 'magnet':
      return <Magnet className={cls} aria-hidden="true" />;
    case 'clock':
      return <Clock className={cls} aria-hidden="true" />;
    case 'gamepad':
      return <Gamepad2 className={cls} aria-hidden="true" />;
    case 'palette':
      return <Palette className={cls} aria-hidden="true" />;
    case 'crown':
      return <Crown className={cls} aria-hidden="true" />;
    case 'zap':
      return <Zap className={cls} aria-hidden="true" />;
    case 'snowflake':
      return <Snowflake className={cls} aria-hidden="true" />;
    case 'swords':
      return <Swords className={cls} aria-hidden="true" />;
    case 'flag':
      return <Flag className={cls} aria-hidden="true" />;
    default:
      return <Award className={cls} aria-hidden="true" />;
  }
}

export function AchievementsModal({
  t,
  unlockedIds,
  evalContext,
  onClose,
}: AchievementsModalProps) {
  const [filter, setFilter] = useState<'all' | 'general' | 'christmas'>('all');
  const unlockedSet = new Set<AchievementId>(unlockedIds);
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;
  const totalCount = ACHIEVEMENTS.length;
  const generalCount = ACHIEVEMENTS.filter((a) => a.category === 'general').length;
  const xmasCount = ACHIEVEMENTS.filter((a) => a.category === 'christmas').length;
  const pct = Math.round((unlockedCount / totalCount) * 100);

  const visible = ACHIEVEMENTS.filter((a) => {
    if (filter === 'general') return a.category === 'general';
    if (filter === 'christmas') return a.category === 'christmas';
    return true;
  });

  return (
    <div className="flex flex-col h-full min-h-0 max-h-[75dvh]">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#263854]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">{t.achievementsTitle}</h2>
          </div>
          <p className="text-xs text-slate-400 font-mono-tabular mt-0.5">
            {t.achUnlockedCount(unlockedCount, totalCount)} · {pct}%
          </p>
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

      {/* Subtle progress bar */}
      <div className="w-full h-1.5 bg-[#0b1220] rounded-full overflow-hidden mt-3">
        <div
          className="h-full bg-amber-400 transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Interactive filter tabs */}
      <div className="grid grid-cols-3 gap-1.5 mt-3 mb-2">
        {(
          [
            { id: 'all', label: `${t.achFilterAll} (${totalCount})` },
            { id: 'general', label: `${t.achFilterGeneral} (${generalCount})` },
            { id: 'christmas', label: `${t.achFilterChristmas} (${xmasCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? tab.id === 'christmas'
                  ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/50'
                  : 'bg-amber-400 text-slate-950 font-semibold border border-amber-300'
                : 'bg-[#17253b] text-slate-300 hover:bg-[#203350] border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Achievement rows */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 divide-y divide-[#1d2d45]">
        {visible.map((def) => {
          const isUnlocked = unlockedSet.has(def.id);
          const rawProg = Math.min(def.goal, Math.max(0, def.getProgress(evalContext)));
          const prog = isUnlocked ? def.goal : rawProg;
          const isSeasonalLocked =
            def.seasonal === 'christmas' && !isUnlocked && !evalContext.christmasActive;
          const copy = t.achNames[def.id];
          const barPct = Math.round((prog / def.goal) * 100);

          return (
            <div
              key={def.id}
              className={`py-2.5 flex items-center gap-3 ${
                def.isMaster
                  ? isUnlocked
                    ? 'bg-amber-400/10 px-2 rounded-lg border border-amber-400/50 my-1'
                    : 'bg-amber-500/5 px-2 rounded-lg border border-amber-500/20 my-1'
                  : isUnlocked
                    ? ''
                    : 'opacity-80'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                  isUnlocked
                    ? def.isMaster
                      ? 'bg-amber-400/30 border-amber-300'
                      : def.seasonal === 'christmas'
                        ? 'bg-cyan-500/15 border-cyan-400/50'
                        : 'bg-amber-400/15 border-amber-400/50'
                    : 'bg-[#0b1220] border-[#263854]'
                }`}
              >
                {renderIcon(def.icon, isUnlocked, def.seasonal)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold truncate ${
                      isUnlocked ? 'text-slate-100' : 'text-slate-300'
                    }`}
                  >
                    {copy.title}
                  </span>
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      {t.achUnlockedLabel}
                    </span>
                  ) : isSeasonalLocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-300/85 shrink-0">
                      <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      {t.achNextChristmas}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                      {prog} / {def.goal}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 truncate mt-0.5">{copy.desc}</p>

                {!isUnlocked && !isSeasonalLocked && (
                  <div className="w-full h-1 bg-[#0b1220] rounded-full overflow-hidden mt-1.5">
                    <div
                      className="h-full bg-sky-400/80 transition-[width] duration-200"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

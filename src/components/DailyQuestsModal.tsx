import { useEffect, useState } from 'react';
import { Check, Coins, Flame, Gift, Lock, Target, X } from 'lucide-react';
import {
  QUEST_BONUS_COINS,
  QUEST_CELESTIAL_STREAK_GOAL,
  QUEST_PHOENIX_GOAL,
} from '../game/constants';
import {
  DAILY_QUEST_BY_ID,
  areAllDailyQuestsComplete,
  formatMidnightCountdown,
  isQuestComplete,
} from '../game/dailyQuests';
import type { TranslationStrings } from '../game/i18n';
import type { BirdSkinId, DailyQuestId, DailyQuestState } from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface DailyQuestsModalProps {
  t: TranslationStrings;
  questState: DailyQuestState;
  unlockedSkins: BirdSkinId[];
  onClaimQuest: (questId: DailyQuestId) => void;
  onClaimBonus: () => void;
  onClose: () => void;
}

export function DailyQuestsModal({
  t,
  questState,
  unlockedSkins,
  onClaimQuest,
  onClaimBonus,
  onClose,
}: DailyQuestsModalProps) {
  const [countdown, setCountdown] = useState<string>(() => formatMidnightCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatMidnightCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const completedCount = questState.questIds.filter((id) => isQuestComplete(questState, id)).length;
  const allDone = areAllDailyQuestsComplete(questState);
  const streakVisual = Math.min(QUEST_CELESTIAL_STREAK_GOAL, questState.streak);
  const phoenixUnlocked =
    unlockedSkins.includes('phoenix') || questState.totalCompleted >= QUEST_PHOENIX_GOAL;
  const celestialUnlocked =
    unlockedSkins.includes('celestial') ||
    questState.bestStreak >= QUEST_CELESTIAL_STREAK_GOAL ||
    questState.streak >= QUEST_CELESTIAL_STREAK_GOAL;

  return (
    <div className="flex flex-col max-h-[80dvh] overflow-hidden">
      {/* Zone 1: Compact Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#263854]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100 truncate">{t.questsTitle}</h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono-tabular">
            {t.questsResetIn(countdown)} · {t.questsStreakLabel(streakVisual)}
          </p>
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

      <div className="overflow-y-auto pr-0.5 py-3 space-y-3.5">
        {/* Zone 2: 7-Day Streak Rail & Exclusive Skins */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-7 gap-1.5" aria-label={t.questsStreakLabel(streakVisual)}>
            {Array.from({ length: QUEST_CELESTIAL_STREAK_GOAL }, (_, idx) => {
              const day = idx + 1;
              const filled = streakVisual >= day;
              const isFinal = day === QUEST_CELESTIAL_STREAK_GOAL;
              return (
                <div
                  key={day}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg border text-[10px] font-mono-tabular transition-colors ${
                    filled
                      ? isFinal
                        ? 'bg-indigo-500/25 border-indigo-400 text-cyan-200 font-bold'
                        : 'bg-amber-400/20 border-amber-400/70 text-amber-200 font-bold'
                      : 'bg-[#0b1220] border-[#263854] text-slate-500'
                  }`}
                >
                  {filled ? (
                    <Flame className="w-3 h-3 mb-0.5" aria-hidden="true" />
                  ) : (
                    <span className="w-3 h-3 mb-0.5 inline-flex items-center justify-center text-[9px] text-slate-600">
                      ·
                    </span>
                  )}
                  <span>{t.questsDayShort(day)}</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Phoenix exclusive skin milestone */}
            <div
              className={`rounded-lg border px-2.5 py-2 flex items-center gap-2.5 ${
                phoenixUnlocked
                  ? 'bg-orange-500/12 border-orange-400/60'
                  : 'bg-[#0b1220] border-[#263854]'
              }`}
            >
              <div className="shrink-0">
                <PixelBirdPreview
                  skinId="phoenix"
                  scale={2}
                  animate={phoenixUnlocked}
                  className={!phoenixUnlocked ? 'grayscale opacity-55' : ''}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-100 truncate">
                    {t.skinNames.phoenix}
                  </span>
                  {phoenixUnlocked ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="h-1.5 rounded-full bg-[#1a2a42] overflow-hidden">
                  <div
                    className="h-full bg-orange-400 transition-transform origin-left"
                    style={{
                      transform: `scaleX(${Math.min(1, questState.totalCompleted / QUEST_PHOENIX_GOAL)})`,
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 font-mono-tabular truncate">
                  {phoenixUnlocked
                    ? t.questsSkinUnlocked
                    : `${Math.min(questState.totalCompleted, QUEST_PHOENIX_GOAL)}/${QUEST_PHOENIX_GOAL} · ${t.questsSkinGoalQuests(QUEST_PHOENIX_GOAL)}`}
                </div>
              </div>
            </div>

            {/* Celestial exclusive skin milestone */}
            <div
              className={`rounded-lg border px-2.5 py-2 flex items-center gap-2.5 ${
                celestialUnlocked
                  ? 'bg-indigo-500/15 border-cyan-400/60'
                  : 'bg-[#0b1220] border-[#263854]'
              }`}
            >
              <div className="shrink-0">
                <PixelBirdPreview
                  skinId="celestial"
                  scale={2}
                  animate={celestialUnlocked}
                  className={!celestialUnlocked ? 'grayscale opacity-55' : ''}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-100 truncate">
                    {t.skinNames.celestial}
                  </span>
                  {celestialUnlocked ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="h-1.5 rounded-full bg-[#1a2a42] overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-transform origin-left"
                    style={{
                      transform: `scaleX(${Math.min(
                        1,
                        Math.max(questState.streak, questState.bestStreak) / QUEST_CELESTIAL_STREAK_GOAL,
                      )})`,
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 font-mono-tabular truncate">
                  {celestialUnlocked
                    ? t.questsSkinUnlocked
                    : `${Math.min(
                        Math.max(questState.streak, questState.bestStreak),
                        QUEST_CELESTIAL_STREAK_GOAL,
                      )}/${QUEST_CELESTIAL_STREAK_GOAL} · ${t.questsSkinGoalStreak(QUEST_CELESTIAL_STREAK_GOAL)}`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Zone 3: 3 Daily Quest Rows */}
        <div className="space-y-2">
          {questState.questIds.map((id) => {
            const def = DAILY_QUEST_BY_ID[id];
            const copy = t.questNames[id];
            const prog = Math.min(def.goal, questState.progress[id] ?? 0);
            const done = prog >= def.goal;
            const claimed = questState.claimedIds.includes(id);
            const diffLabel =
              def.difficulty === 'easy'
                ? t.questsDiffEasy
                : def.difficulty === 'medium'
                  ? t.questsDiffMedium
                  : t.questsDiffHard;
            const ratio = Math.min(1, prog / def.goal);

            return (
              <div
                key={id}
                className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                  claimed
                    ? 'bg-[#0b1220]/70 border-[#1e2d44] opacity-75'
                    : done
                      ? 'bg-amber-400/10 border-amber-400/60'
                      : 'bg-[#0b1220] border-[#263854]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] leading-none">
                    <span className="font-semibold text-slate-100 truncate">{copy.title}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-400 shrink-0">{diffLabel}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">{copy.desc}</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <div className="flex-1 h-1.5 rounded-full bg-[#1a2a42] overflow-hidden">
                      <div
                        className={`h-full transition-transform origin-left ${
                          done ? 'bg-amber-400' : 'bg-sky-400'
                        }`}
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono-tabular text-slate-300 shrink-0">
                      {prog}/{def.goal}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {claimed ? (
                    <span className="inline-flex items-center justify-center gap-1 min-h-[40px] min-w-[82px] px-2.5 rounded-lg text-[11px] font-medium text-emerald-400">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.questsClaimed}
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(id)}
                      className="min-h-[40px] min-w-[82px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1 transition-colors arcade-btn-shadow"
                    >
                      <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                      +{def.rewardCoins}
                    </button>
                  ) : (
                    <div className="min-h-[40px] min-w-[82px] px-2 rounded-lg bg-[#17253b] border border-[#263854] text-amber-300/90 text-[11px] font-mono-tabular inline-flex flex-col items-center justify-center leading-tight">
                      <span className="inline-flex items-center gap-1">
                        <Coins className="w-3 h-3" aria-hidden="true" />
                        +{def.rewardCoins}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bonus Chest Footer */}
        <div
          className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
            questState.bonusClaimed
              ? 'bg-[#0b1220]/70 border-[#1e2d44] opacity-75'
              : allDone
                ? 'bg-emerald-500/12 border-emerald-400/60'
                : 'bg-[#0b1220] border-[#263854]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                allDone && !questState.bonusClaimed
                  ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-[#17253b] border-[#263854] text-amber-300'
              }`}
            >
              <Gift className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100 truncate">
                {t.questsBonusTitle}
              </div>
              <div className="text-[11px] text-slate-400 font-mono-tabular truncate">
                {allDone ? `+${QUEST_BONUS_COINS} ${t.coins}` : `${t.questsBonusHint} · ${t.questsBonusLocked(completedCount)}`}
              </div>
            </div>
          </div>

          {questState.bonusClaimed ? (
            <span className="inline-flex items-center justify-center gap-1 min-h-[40px] min-w-[82px] px-2.5 text-[11px] font-medium text-emerald-400 shrink-0">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {t.questsClaimed}
            </span>
          ) : allDone ? (
            <button
              type="button"
              onClick={onClaimBonus}
              className="min-h-[40px] min-w-[82px] px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1 transition-colors shrink-0"
            >
              {t.questsClaim}
            </button>
          ) : (
            <span className="inline-flex items-center justify-center gap-1 min-h-[40px] min-w-[82px] px-2.5 rounded-lg bg-[#17253b] border border-[#263854] text-amber-300/80 text-[11px] font-mono-tabular shrink-0">
              <Coins className="w-3 h-3" aria-hidden="true" />
              +{QUEST_BONUS_COINS}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

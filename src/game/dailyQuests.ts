import {
  QUEST_BONUS_COINS,
  QUEST_CELESTIAL_STREAK_GOAL,
  QUEST_PHOENIX_GOAL,
} from './constants';
import type {
  BirdSkinId,
  DailyQuestDef,
  DailyQuestId,
  DailyQuestMetric,
  DailyQuestState,
} from './types';

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  // Easy (+15 coins)
  { id: 'q_games_3', difficulty: 'easy', metric: 'games', goal: 3, rewardCoins: 15 },
  { id: 'q_pipes_10', difficulty: 'easy', metric: 'pipes', goal: 10, rewardCoins: 15 },
  { id: 'q_coins_10', difficulty: 'easy', metric: 'coins', goal: 10, rewardCoins: 15 },
  { id: 'q_score_8', difficulty: 'easy', metric: 'bestRunScore', goal: 8, rewardCoins: 15 },
  // Medium (+25 coins)
  { id: 'q_pipes_30', difficulty: 'medium', metric: 'pipes', goal: 30, rewardCoins: 25 },
  { id: 'q_coins_25', difficulty: 'medium', metric: 'coins', goal: 25, rewardCoins: 25 },
  { id: 'q_powerups_3', difficulty: 'medium', metric: 'powerups', goal: 3, rewardCoins: 25 },
  { id: 'q_score_18', difficulty: 'medium', metric: 'bestRunScore', goal: 18, rewardCoins: 25 },
  // Hard (+40 coins)
  { id: 'q_score_30', difficulty: 'hard', metric: 'bestRunScore', goal: 30, rewardCoins: 40 },
  { id: 'q_streak_5', difficulty: 'hard', metric: 'bestRunStreak', goal: 5, rewardCoins: 40 },
  { id: 'q_shields_2', difficulty: 'hard', metric: 'shieldsBroken', goal: 2, rewardCoins: 40 },
  { id: 'q_coins_50', difficulty: 'hard', metric: 'coins', goal: 50, rewardCoins: 40 },
];

export const DAILY_QUEST_BY_ID: Record<DailyQuestId, DailyQuestDef> = DAILY_QUEST_POOL.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<DailyQuestId, DailyQuestDef>,
);

export const VALID_QUEST_IDS: DailyQuestId[] = DAILY_QUEST_POOL.map((q) => q.id);

const EASY_POOL = DAILY_QUEST_POOL.filter((q) => q.difficulty === 'easy');
const MEDIUM_POOL = DAILY_QUEST_POOL.filter((q) => q.difficulty === 'medium');
const HARD_POOL = DAILY_QUEST_POOL.filter((q) => q.difficulty === 'hard');

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function formatMidnightCountdown(now: Date = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickDailyQuestIds(dateKey: string): [DailyQuestId, DailyQuestId, DailyQuestId] {
  const h1 = hashString(`${dateKey}:easy`);
  const h2 = hashString(`${dateKey}:medium`);
  const h3 = hashString(`${dateKey}:hard`);
  const e = EASY_POOL[h1 % EASY_POOL.length].id;
  const m = MEDIUM_POOL[h2 % MEDIUM_POOL.length].id;
  const h = HARD_POOL[h3 % HARD_POOL.length].id;
  return [e, m, h];
}

function clampInt(val: unknown, max = 999999): number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0
    ? Math.min(max, Math.floor(val))
    : 0;
}

export function createDefaultDailyQuests(dateKey: string = getLocalDateKey()): DailyQuestState {
  const questIds = pickDailyQuestIds(dateKey);
  return {
    dateKey,
    streak: 0,
    bestStreak: 0,
    lastCompletedDate: '',
    totalCompleted: 0,
    questIds: [...questIds],
    progress: {
      [questIds[0]]: 0,
      [questIds[1]]: 0,
      [questIds[2]]: 0,
    },
    claimedIds: [],
    bonusClaimed: false,
  };
}

export function sanitizeDailyQuests(
  raw: unknown,
  todayKey: string = getLocalDateKey(),
): DailyQuestState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultDailyQuests(todayKey);
  }
  const obj = raw as Partial<DailyQuestState>;
  const dateKey = isValidDateKey(obj.dateKey) ? obj.dateKey : todayKey;
  const lastCompletedDate =
    obj.lastCompletedDate === '' || isValidDateKey(obj.lastCompletedDate)
      ? (obj.lastCompletedDate ?? '')
      : '';
  const rawStreak = clampInt(obj.streak, 9999);
  const rawBestStreak = clampInt(obj.bestStreak, 9999);
  const totalCompleted = clampInt(obj.totalCompleted, 999999);

  const rawIds = Array.isArray(obj.questIds)
    ? Array.from(
        new Set<DailyQuestId>(
          obj.questIds.filter((id): id is DailyQuestId =>
            VALID_QUEST_IDS.includes(id as DailyQuestId),
          ),
        ),
      ).slice(0, 3)
    : [];
  const questIds: DailyQuestId[] =
    rawIds.length === 3 ? rawIds : [...pickDailyQuestIds(dateKey)];

  const progressMap: Record<string, number> = {};
  const rawProgress = (obj.progress && typeof obj.progress === 'object' ? obj.progress : {}) as Record<
    string,
    unknown
  >;
  for (const id of questIds) {
    const def = DAILY_QUEST_BY_ID[id];
    progressMap[id] = Math.min(def.goal, clampInt(rawProgress[id], 9999));
  }

  const claimedIds = Array.isArray(obj.claimedIds)
    ? Array.from(
        new Set<DailyQuestId>(
          obj.claimedIds.filter(
            (id): id is DailyQuestId =>
              questIds.includes(id as DailyQuestId) &&
              (progressMap[id] ?? 0) >= DAILY_QUEST_BY_ID[id].goal,
          ),
        ),
      ).slice(0, 3)
    : [];

  const sanitized: DailyQuestState = {
    dateKey,
    streak: rawStreak,
    bestStreak: Math.max(rawBestStreak, rawStreak),
    lastCompletedDate,
    totalCompleted,
    questIds,
    progress: progressMap,
    claimedIds,
    bonusClaimed: Boolean(obj.bonusClaimed),
  };

  return ensureDailyQuestsForToday(sanitized, todayKey);
}

export function ensureDailyQuestsForToday(
  state: DailyQuestState,
  todayKey: string = getLocalDateKey(),
): DailyQuestState {
  if (state.dateKey === todayKey) return state;
  const yesterday = getYesterdayKey(todayKey);
  const keepStreak =
    state.lastCompletedDate === todayKey || state.lastCompletedDate === yesterday;
  const nextIds = pickDailyQuestIds(todayKey);
  return {
    dateKey: todayKey,
    streak: keepStreak ? state.streak : 0,
    bestStreak: state.bestStreak,
    lastCompletedDate: state.lastCompletedDate,
    totalCompleted: state.totalCompleted,
    questIds: [...nextIds],
    progress: {
      [nextIds[0]]: 0,
      [nextIds[1]]: 0,
      [nextIds[2]]: 0,
    },
    claimedIds: [],
    bonusClaimed: false,
  };
}

export function isQuestComplete(state: DailyQuestState, questId: DailyQuestId): boolean {
  const def = DAILY_QUEST_BY_ID[questId];
  return (state.progress[questId] ?? 0) >= def.goal;
}

export function areAllDailyQuestsComplete(state: DailyQuestState): boolean {
  return state.questIds.length === 3 && state.questIds.every((id) => isQuestComplete(state, id));
}

export function countClaimableDailyRewards(state: DailyQuestState): number {
  let count = 0;
  for (const id of state.questIds) {
    if (isQuestComplete(state, id) && !state.claimedIds.includes(id)) {
      count++;
    }
  }
  if (areAllDailyQuestsComplete(state) && !state.bonusClaimed) {
    count++;
  }
  return count;
}

export function getUnlockedQuestSkins(state: DailyQuestState): BirdSkinId[] {
  const unlocked: BirdSkinId[] = [];
  if (state.totalCompleted >= QUEST_PHOENIX_GOAL) {
    unlocked.push('phoenix');
  }
  if (state.bestStreak >= QUEST_CELESTIAL_STREAK_GOAL || state.streak >= QUEST_CELESTIAL_STREAK_GOAL) {
    unlocked.push('celestial');
  }
  return unlocked;
}

export interface QuestProgressDelta {
  metric: DailyQuestMetric;
  amount: number;
  mode: 'add' | 'max';
}

export function applyQuestProgress(
  current: DailyQuestState,
  deltas: QuestProgressDelta[],
  todayKey: string = getLocalDateKey(),
): {
  nextState: DailyQuestState;
  changed: boolean;
  newlyCompletedIds: DailyQuestId[];
  streakAdvanced: boolean;
  newlyUnlockedSkins: BirdSkinId[];
} {
  const base = ensureDailyQuestsForToday(current, todayKey);
  const prevSkins = new Set<BirdSkinId>(getUnlockedQuestSkins(base));
  const nextProgress: Record<string, number> = { ...base.progress };
  const newlyCompletedIds: DailyQuestId[] = [];
  let changed = base.dateKey !== current.dateKey;

  for (const id of base.questIds) {
    const def = DAILY_QUEST_BY_ID[id];
    const prevVal = nextProgress[id] ?? 0;
    let nextVal = prevVal;
    for (const d of deltas) {
      if (d.metric !== def.metric || d.amount <= 0) continue;
      nextVal = d.mode === 'max' ? Math.max(nextVal, Math.floor(d.amount)) : nextVal + Math.floor(d.amount);
    }
    nextVal = Math.min(def.goal, nextVal);
    if (nextVal !== prevVal) {
      nextProgress[id] = nextVal;
      changed = true;
      if (prevVal < def.goal && nextVal >= def.goal) {
        newlyCompletedIds.push(id);
      }
    }
  }

  if (!changed) {
    return {
      nextState: base,
      changed: false,
      newlyCompletedIds: [],
      streakAdvanced: false,
      newlyUnlockedSkins: [],
    };
  }

  const nextTotalCompleted = base.totalCompleted + newlyCompletedIds.length;
  const allDone = base.questIds.every((id) => (nextProgress[id] ?? 0) >= DAILY_QUEST_BY_ID[id].goal);
  let nextStreak = base.streak;
  let nextBestStreak = base.bestStreak;
  let nextLastCompleted = base.lastCompletedDate;
  let streakAdvanced = false;

  if (allDone && base.lastCompletedDate !== todayKey) {
    const yesterday = getYesterdayKey(todayKey);
    nextStreak = base.lastCompletedDate === yesterday ? base.streak + 1 : 1;
    nextBestStreak = Math.max(base.bestStreak, nextStreak);
    nextLastCompleted = todayKey;
    streakAdvanced = true;
  }

  const nextState: DailyQuestState = {
    ...base,
    progress: nextProgress,
    totalCompleted: nextTotalCompleted,
    streak: nextStreak,
    bestStreak: nextBestStreak,
    lastCompletedDate: nextLastCompleted,
  };

  const nextSkins = getUnlockedQuestSkins(nextState);
  const newlyUnlockedSkins = nextSkins.filter((s) => !prevSkins.has(s));

  return {
    nextState,
    changed: true,
    newlyCompletedIds,
    streakAdvanced,
    newlyUnlockedSkins,
  };
}

export function claimQuestReward(
  current: DailyQuestState,
  questId: DailyQuestId,
  todayKey: string = getLocalDateKey(),
): { nextState: DailyQuestState; coinsEarned: number } {
  const base = ensureDailyQuestsForToday(current, todayKey);
  if (!base.questIds.includes(questId)) return { nextState: base, coinsEarned: 0 };
  if (base.claimedIds.includes(questId)) return { nextState: base, coinsEarned: 0 };
  if (!isQuestComplete(base, questId)) return { nextState: base, coinsEarned: 0 };

  const def = DAILY_QUEST_BY_ID[questId];
  return {
    nextState: {
      ...base,
      claimedIds: [...base.claimedIds, questId],
    },
    coinsEarned: def.rewardCoins,
  };
}

export function claimBonusChest(
  current: DailyQuestState,
  todayKey: string = getLocalDateKey(),
): { nextState: DailyQuestState; coinsEarned: number } {
  const base = ensureDailyQuestsForToday(current, todayKey);
  if (base.bonusClaimed || !areAllDailyQuestsComplete(base)) {
    return { nextState: base, coinsEarned: 0 };
  }
  return {
    nextState: {
      ...base,
      bonusClaimed: true,
    },
    coinsEarned: QUEST_BONUS_COINS,
  };
}

export function mergeDailyQuestStates(
  localRaw: DailyQuestState | undefined,
  cloudRaw: DailyQuestState | undefined,
  todayKey: string = getLocalDateKey(),
): DailyQuestState {
  const local = sanitizeDailyQuests(localRaw, todayKey);
  if (!cloudRaw) return local;
  const cloud = sanitizeDailyQuests(cloudRaw, todayKey);

  const totalCompleted = Math.max(local.totalCompleted, cloud.totalCompleted);
  const bestStreak = Math.max(local.bestStreak, cloud.bestStreak);

  let lastCompletedDate = local.lastCompletedDate;
  if (cloud.lastCompletedDate > lastCompletedDate) {
    lastCompletedDate = cloud.lastCompletedDate;
  }

  let streak = 0;
  if (local.lastCompletedDate === cloud.lastCompletedDate) {
    streak = Math.max(local.streak, cloud.streak);
  } else if (cloud.lastCompletedDate > local.lastCompletedDate) {
    streak = cloud.streak;
  } else {
    streak = local.streak;
  }

  const questIds = [...pickDailyQuestIds(todayKey)];
  const progress: Record<string, number> = {};
  for (const id of questIds) {
    const def = DAILY_QUEST_BY_ID[id];
    const lp = local.dateKey === todayKey ? (local.progress[id] ?? 0) : 0;
    const cp = cloud.dateKey === todayKey ? (cloud.progress[id] ?? 0) : 0;
    progress[id] = Math.min(def.goal, Math.max(lp, cp));
  }

  const claimedSet = new Set<DailyQuestId>();
  if (local.dateKey === todayKey) {
    for (const id of local.claimedIds) {
      if (questIds.includes(id)) claimedSet.add(id);
    }
  }
  if (cloud.dateKey === todayKey) {
    for (const id of cloud.claimedIds) {
      if (questIds.includes(id)) claimedSet.add(id);
    }
  }

  const bonusClaimed =
    (local.dateKey === todayKey && local.bonusClaimed) ||
    (cloud.dateKey === todayKey && cloud.bonusClaimed);

  return {
    dateKey: todayKey,
    streak,
    bestStreak: Math.max(bestStreak, streak),
    lastCompletedDate,
    totalCompleted,
    questIds,
    progress,
    claimedIds: Array.from(claimedSet).slice(0, 3),
    bonusClaimed,
  };
}

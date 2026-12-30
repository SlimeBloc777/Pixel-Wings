import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, type FirestoreDiagnostic } from '../firebase';
import {
  DISPLAY_NAME_MAX_LENGTH,
  LEADERBOARD_LIMIT,
  MAX_PLAUSIBLE_COINS,
  MAX_PLAUSIBLE_SCORE,
  VALID_MAP_IDS,
  VALID_SKIN_IDS,
  calculateMedal,
} from '../game/constants';
import {
  createDefaultAdventureState,
  getAdventureUnlockedMaps,
  getAdventureUnlockedSkins,
  mergeAdventureStates,
  sanitizeAdventureState,
} from '../game/adventure';
import { getUnlockedAchievementSkins } from '../game/achievements';
import {
  VALID_QUEST_IDS,
  getUnlockedQuestSkins,
  mergeDailyQuestStates,
  sanitizeDailyQuests,
} from '../game/dailyQuests';
import type {
  AdventureSaveState,
  BirdSkinId,
  DailyQuestState,
  LanguageId,
  LeaderboardEntry,
  LocalSaveData,
  MapId,
  UserProfile,
} from '../game/types';

function clampInt(val: number, max: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(max, Math.floor(val));
}

function redactFirestorePath(path: string): string {
  if (!path) return '';
  return path
    .replace(/^users\/[^/]+/, 'users/{uid}')
    .replace(/^leaderboard\/[^/]+/, 'leaderboard/{uid}');
}

function getFirestoreErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string' && code.length > 0) return code;
  }
  return '';
}

function isRetryableRepairError(err: unknown): boolean {
  const code = getFirestoreErrorCode(err).toLowerCase();
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    code.includes('permission') ||
    code.includes('invalid-argument') ||
    msg.includes('permission') ||
    msg.includes('insufficient')
  );
}

function formatDiagnosticSuffix(diag: FirestoreDiagnostic | undefined): string {
  if (!diag) return '';
  const parts: string[] = [];
  if (diag.code) parts.push(`code=${diag.code}`);
  if (diag.via) parts.push(`via=${diag.via}`);
  if (diag.issues && diag.issues.length > 0) parts.push(`issues=${diag.issues.join(',')}`);
  if (diag.fields && diag.fields.length > 0) parts.push(`fields=${diag.fields.join(',')}`);
  if (diag.flags) {
    const failedFlags = Object.entries(diag.flags)
      .filter(([, ok]) => !ok)
      .map(([k]) => `${k}=false`);
    if (failedFlags.length > 0) parts.push(`checks=${failedFlags.join(',')}`);
  }
  if (diag.meta) {
    const metaParts = Object.entries(diag.meta)
      .slice(0, 8)
      .map(([k, v]) => `${k}=${String(v)}`);
    if (metaParts.length > 0) parts.push(metaParts.join(','));
  }
  return parts.length > 0 ? ` [${parts.join('; ')}]` : '';
}

export function formatFirestoreSyncError(
  err: unknown,
  lang: LanguageId,
  fallback: string,
): string {
  const rawMsg = err instanceof Error ? err.message : String(err ?? '');
  let detail = rawMsg;
  let op = '';
  let path = '';
  let diag: FirestoreDiagnostic | undefined;
  try {
    const parsed = JSON.parse(rawMsg) as {
      error?: string;
      operationType?: string;
      path?: string;
      diagnostic?: FirestoreDiagnostic;
    };
    if (parsed && typeof parsed.error === 'string') {
      detail = parsed.error;
      op = typeof parsed.operationType === 'string' ? parsed.operationType : '';
      path = typeof parsed.path === 'string' ? redactFirestorePath(parsed.path) : '';
      diag = parsed.diagnostic;
    }
  } catch {
    // plain error message
  }
  const lower = detail.toLowerCase();
  const labels: Record<LanguageId, Record<string, string>> = {
    es: {
      perm: 'Permisos insuficientes en Firestore',
      offline: 'Sin conexión con Firestore',
      quota: 'Cuota diaria de Firestore agotada',
      unauth: 'Sesión no válida o expirada',
      precond: 'Estado incompatible en la base de datos',
    },
    en: {
      perm: 'Missing or insufficient Firestore permissions',
      offline: 'Firestore unavailable or offline',
      quota: 'Daily Firestore quota exceeded',
      unauth: 'Invalid or expired auth session',
      precond: 'Firestore precondition failed',
    },
    pt: {
      perm: 'Permissões insuficientes no Firestore',
      offline: 'Sem conexão com o Firestore',
      quota: 'Cota diária do Firestore esgotada',
      unauth: 'Sessão inválida ou expirada',
      precond: 'Pré-condição do Firestore falhou',
    },
    fr: {
      perm: 'Autorisations Firestore insuffisantes',
      offline: 'Firestore indisponible ou hors ligne',
      quota: 'Quota quotidien Firestore dépassé',
      unauth: 'Session invalide ou expirée',
      precond: 'Précondition Firestore échouée',
    },
  };
  const l = labels[lang] ?? labels.es;
  let summary = fallback;
  if (lower.includes('permission') || lower.includes('insufficient')) summary = l.perm;
  else if (lower.includes('quota')) summary = l.quota;
  else if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) summary = l.offline;
  else if (lower.includes('unauth')) summary = l.unauth;
  else if (lower.includes('precondition')) summary = l.precond;
  const ctx = [op, path].filter(Boolean).join(' ');
  const diagSuffix = formatDiagnosticSuffix(diag);
  return ctx
    ? `${summary} (${ctx})${diagSuffix}.`
    : detail
      ? `${summary}: ${detail.slice(0, 90)}${diagSuffix}`
      : fallback;
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'Jugador')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, DISPLAY_NAME_MAX_LENGTH);
  return cleaned.length > 0 ? cleaned : 'Jugador';
}

function sanitizeSkin(skin: string | undefined): BirdSkinId {
  return VALID_SKIN_IDS.includes(skin as BirdSkinId) ? (skin as BirdSkinId) : 'classic';
}

function sanitizeUnlockedSkins(skins: string[] | undefined): BirdSkinId[] {
  const filtered = (skins ?? []).filter((s): s is BirdSkinId =>
    VALID_SKIN_IDS.includes(s as BirdSkinId),
  );
  return Array.from(new Set<BirdSkinId>(['classic', ...filtered])).slice(0, 21);
}

function sanitizeMap(mapId: string | undefined): MapId {
  return VALID_MAP_IDS.includes(mapId as MapId) ? (mapId as MapId) : 'default';
}

function sanitizeUnlockedMaps(maps: string[] | undefined): MapId[] {
  const filtered = (maps ?? []).filter((m): m is MapId => VALID_MAP_IDS.includes(m as MapId));
  return Array.from(new Set<MapId>(['default', ...filtered])).slice(0, 10);
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('bestScore', 'desc'),
      orderBy(documentId(), 'asc'),
      limit(LEADERBOARD_LIMIT),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        displayName: sanitizeDisplayName(data.displayName),
        skinId: sanitizeSkin(data.skinId),
        bestScore: clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE),
        bestCoins: clampInt(Number(data.bestCoins ?? 0), MAX_PLAUSIBLE_COINS),
        totalCoins: clampInt(Number(data.totalCoins ?? 0), MAX_PLAUSIBLE_COINS),
        medal: calculateMedal(clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE)),
        isPublic: true,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid,
      email: String(data.email ?? ''),
      displayName: sanitizeDisplayName(data.displayName),
      unlockedSkins: sanitizeUnlockedSkins(data.unlockedSkins),
      selectedSkin: sanitizeSkin(data.selectedSkin),
      unlockedMaps: sanitizeUnlockedMaps(data.unlockedMaps),
      selectedMap: sanitizeMap(data.selectedMap),
      totalCoins: clampInt(Number(data.totalCoins ?? 0), MAX_PLAUSIBLE_COINS),
      bestScore: clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE),
      gamesPlayed: clampInt(Number(data.gamesPlayed ?? 0), 9999999),
      soundMuted: Boolean(data.soundMuted),
      dailyQuests: data.dailyQuests ? sanitizeDailyQuests(data.dailyQuests) : undefined,
      adventure: data.adventure ? sanitizeAdventureState(data.adventure) : undefined,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

function areDailyQuestsEqual(
  a: DailyQuestState | undefined,
  b: DailyQuestState | undefined,
): boolean {
  if (!a || !b) return false;
  if (
    a.dateKey !== b.dateKey ||
    a.streak !== b.streak ||
    a.bestStreak !== b.bestStreak ||
    a.lastCompletedDate !== b.lastCompletedDate ||
    a.totalCompleted !== b.totalCompleted ||
    a.bonusClaimed !== b.bonusClaimed ||
    a.questIds.length !== b.questIds.length ||
    a.claimedIds.length !== b.claimedIds.length
  ) {
    return false;
  }
  for (let i = 0; i < a.questIds.length; i++) {
    const id = a.questIds[i];
    if (id !== b.questIds[i]) return false;
    if ((a.progress[id] ?? 0) !== (b.progress[id] ?? 0)) return false;
  }
  const bClaimed = new Set(b.claimedIds);
  for (const cid of a.claimedIds) {
    if (!bClaimed.has(cid)) return false;
  }
  return true;
}

function areAdventuresEqual(
  a: AdventureSaveState | undefined,
  b: AdventureSaveState | undefined,
): boolean {
  if (!a || !b) return false;
  return (
    a.stars === b.stars &&
    a.highestWorld === b.highestWorld &&
    (a.bossStars ?? '0000000000') === (b.bossStars ?? '0000000000') &&
    (a.bossRushBest ?? 0) === (b.bossRushBest ?? 0)
  );
}

const ALLOWED_USER_PROFILE_KEYS = new Set([
  'uid',
  'email',
  'displayName',
  'unlockedSkins',
  'selectedSkin',
  'unlockedMaps',
  'selectedMap',
  'totalCoins',
  'bestScore',
  'gamesPlayed',
  'soundMuted',
  'dailyQuests',
  'adventure',
  'createdAt',
  'updatedAt',
]);

const DAILY_QUEST_ALLOWED_KEYS = new Set([
  'dateKey',
  'streak',
  'bestStreak',
  'lastCompletedDate',
  'totalCompleted',
  'questIds',
  'progress',
  'claimedIds',
  'bonusClaimed',
]);

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isFirestoreTimestamp(val: unknown): boolean {
  return (
    val !== null &&
    typeof val === 'object' &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  );
}

function isValidIntInRange(val: unknown, min: number, max: number): boolean {
  return typeof val === 'number' && Number.isInteger(val) && val >= min && val <= max;
}

function isValidDailyQuestsDoc(val: unknown): boolean {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const dq = val as Record<string, unknown>;
  const keys = Object.keys(dq);
  if (keys.length !== 9 || !keys.every((k) => DAILY_QUEST_ALLOWED_KEYS.has(k))) return false;
  if (typeof dq.dateKey !== 'string' || dq.dateKey.length !== 10 || !DATE_KEY_RE.test(dq.dateKey)) {
    return false;
  }
  if (!isValidIntInRange(dq.streak, 0, 9999)) return false;
  if (!isValidIntInRange(dq.bestStreak, 0, 9999)) return false;
  if (
    typeof dq.lastCompletedDate !== 'string' ||
    (dq.lastCompletedDate !== '' &&
      (dq.lastCompletedDate.length !== 10 || !DATE_KEY_RE.test(dq.lastCompletedDate)))
  ) {
    return false;
  }
  if (!isValidIntInRange(dq.totalCompleted, 0, 999999)) return false;
  if (!Array.isArray(dq.questIds) || dq.questIds.length !== 3) return false;
  const qIds = dq.questIds as unknown[];
  if (
    !qIds.every(
      (id) => typeof id === 'string' && VALID_QUEST_IDS.includes(id as typeof VALID_QUEST_IDS[number]),
    )
  ) {
    return false;
  }
  if (new Set(qIds).size !== 3) return false;
  if (!dq.progress || typeof dq.progress !== 'object' || Array.isArray(dq.progress)) return false;
  const progress = dq.progress as Record<string, unknown>;
  const pKeys = Object.keys(progress);
  if (pKeys.length > 3 || !pKeys.every((k) => qIds.includes(k))) return false;
  for (const id of qIds as string[]) {
    if (id in progress && !isValidIntInRange(progress[id], 0, 9999)) return false;
  }
  if (!Array.isArray(dq.claimedIds) || dq.claimedIds.length > 3) return false;
  if (!(dq.claimedIds as unknown[]).every((id) => qIds.includes(id))) return false;
  if (typeof dq.bonusClaimed !== 'boolean') return false;
  return true;
}

function isValidAdventureDoc(val: unknown): boolean {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const adv = val as Record<string, unknown>;
  const keys = Object.keys(adv);
  const allowed = new Set(['stars', 'highestWorld', 'bossStars', 'bossRushBest']);
  if (!('stars' in adv) || !('highestWorld' in adv) || !keys.every((k) => allowed.has(k))) {
    return false;
  }
  if (typeof adv.stars !== 'string' || adv.stars.length !== 50 || !/^[0-3]+$/.test(adv.stars)) {
    return false;
  }
  if (!isValidIntInRange(adv.highestWorld, 1, 10)) return false;
  if ('bossStars' in adv && (typeof adv.bossStars !== 'string' || adv.bossStars.length !== 10 || !/^[0-3]+$/.test(adv.bossStars))) {
    return false;
  }
  if ('bossRushBest' in adv && !isValidIntInRange(adv.bossRushBest, 0, 10)) {
    return false;
  }
  return true;
}

function getUserDocValidationIssues(
  raw: Record<string, unknown>,
  uid: string,
  email: string,
): string[] {
  const issues: string[] = [];
  for (const k of Object.keys(raw)) {
    if (!ALLOWED_USER_PROFILE_KEYS.has(k)) {
      issues.push(`extra_key:${k}`);
    }
  }
  if (raw.uid !== uid) issues.push('uid');
  if (typeof raw.email !== 'string' || raw.email.toLowerCase() !== email.toLowerCase()) issues.push('email');
  if (typeof raw.displayName !== 'string' || raw.displayName.length < 1 || raw.displayName.length > DISPLAY_NAME_MAX_LENGTH) {
    issues.push('displayName');
  }
  if (!Array.isArray(raw.unlockedSkins) || raw.unlockedSkins.length < 1 || raw.unlockedSkins.length > 21 || typeof raw.unlockedSkins[0] !== 'string' || !raw.unlockedSkins.every((s) => typeof s === 'string' && VALID_SKIN_IDS.includes(s as BirdSkinId))) {
    issues.push('unlockedSkins');
  }
  if (typeof raw.selectedSkin !== 'string' || !VALID_SKIN_IDS.includes(raw.selectedSkin as BirdSkinId) || (Array.isArray(raw.unlockedSkins) && !raw.unlockedSkins.includes(raw.selectedSkin))) {
    issues.push('selectedSkin');
  }
  if (raw.unlockedMaps !== undefined) {
    if (!Array.isArray(raw.unlockedMaps) || raw.unlockedMaps.length < 1 || raw.unlockedMaps.length > 10 || typeof raw.unlockedMaps[0] !== 'string' || !raw.unlockedMaps.every((m) => typeof m === 'string' && VALID_MAP_IDS.includes(m as MapId))) {
      issues.push('unlockedMaps');
    }
  }
  if (raw.selectedMap !== undefined) {
    if (typeof raw.selectedMap !== 'string' || !VALID_MAP_IDS.includes(raw.selectedMap as MapId) || (Array.isArray(raw.unlockedMaps) && !raw.unlockedMaps.includes(raw.selectedMap))) {
      issues.push('selectedMap');
    }
  }
  if (!isValidIntInRange(raw.totalCoins, 0, MAX_PLAUSIBLE_COINS)) issues.push('totalCoins');
  if (!isValidIntInRange(raw.bestScore, 0, MAX_PLAUSIBLE_SCORE)) issues.push('bestScore');
  if (!isValidIntInRange(raw.gamesPlayed, 0, 9999999)) issues.push('gamesPlayed');
  if (typeof raw.soundMuted !== 'boolean') issues.push('soundMuted');
  if (raw.dailyQuests !== undefined && !isValidDailyQuestsDoc(raw.dailyQuests)) issues.push('dailyQuests');
  if (raw.adventure !== undefined && !isValidAdventureDoc(raw.adventure)) issues.push('adventure');
  if (!isFirestoreTimestamp(raw.createdAt)) issues.push('createdAt');
  if (!isFirestoreTimestamp(raw.updatedAt)) issues.push('updatedAt');
  return issues;
}

async function resolveAuthEmailAndClaims(
  user: User,
  forceRefresh: boolean,
): Promise<{
  email: string;
  tokenEmail: string;
  tokenEmailVerified: boolean;
}> {
  const directEmail = (user.email ?? '').trim();
  const providerEmail = (user.providerData?.find((p) => Boolean(p?.email))?.email ?? '').trim();
  let tokenEmail = '';
  let tokenEmailVerified = Boolean(user.emailVerified);
  try {
    const tokenResult = await user.getIdTokenResult(forceRefresh);
    if (typeof tokenResult.claims?.email === 'string') {
      tokenEmail = tokenResult.claims.email.trim();
    }
    if (typeof tokenResult.claims?.email_verified === 'boolean') {
      tokenEmailVerified = tokenResult.claims.email_verified;
    }
  } catch {
    // Keep best available email/flags when token refresh is unavailable (e.g. offline).
  }
  return {
    email: tokenEmail || directEmail || providerEmail,
    tokenEmail,
    tokenEmailVerified,
  };
}

async function inspectExistingProfileSnapshot(
  userId: string,
  candidate: {
    totalCoins: number;
    bestScore: number;
    gamesPlayed: number;
    unlockedSkins: BirdSkinId[];
    selectedSkin: BirdSkinId;
    unlockedMaps: MapId[];
    selectedMap: MapId;
    dailyQuests?: DailyQuestState;
    adventure: AdventureSaveState;
  },
  existingRaw: Record<string, unknown> | null,
): Promise<{
  summary: string;
  lbCheck: string;
}> {
  // Single non-destructive read check on leaderboard/{uid} (zero write probes).
  let lbCheck = 'skipped';
  try {
    const lbSnap = await getDoc(doc(db, 'leaderboard', userId));
    lbCheck = lbSnap.exists() ? 'exists' : 'missing';
  } catch (err) {
    lbCheck = getFirestoreErrorCode(err) || 'error';
  }

  const existingSkinsRaw = Array.isArray(existingRaw?.unlockedSkins)
    ? (existingRaw!.unlockedSkins as unknown[]).map((s) => String(s))
    : null;
  const existingMapsRaw = Array.isArray(existingRaw?.unlockedMaps)
    ? (existingRaw!.unlockedMaps as unknown[]).map((m) => String(m))
    : null;
  const existingAdvObj =
    existingRaw?.adventure && typeof existingRaw.adventure === 'object' && !Array.isArray(existingRaw.adventure)
      ? (existingRaw.adventure as Record<string, unknown>)
      : null;
  const existingDqObj =
    existingRaw?.dailyQuests && typeof existingRaw.dailyQuests === 'object' && !Array.isArray(existingRaw.dailyQuests)
      ? (existingRaw.dailyQuests as Record<string, unknown>)
      : null;
  const existingDqQuestIds = Array.isArray(existingDqObj?.questIds)
    ? (existingDqObj!.questIds as unknown[]).map((q) => String(q))
    : null;
  const existingDqClaimedIds = Array.isArray(existingDqObj?.claimedIds)
    ? (existingDqObj!.claimedIds as unknown[]).map((q) => String(q))
    : null;
  const existingDqProgressObj =
    existingDqObj?.progress && typeof existingDqObj.progress === 'object' && !Array.isArray(existingDqObj.progress)
      ? (existingDqObj.progress as Record<string, unknown>)
      : null;

  const existingStars = typeof existingAdvObj?.stars === 'string' ? existingAdvObj.stars : null;
  const existingBossStars = typeof existingAdvObj?.bossStars === 'string' ? existingAdvObj.bossStars : null;
  const existingAdvNum = (k: string) =>
    existingAdvObj && k in existingAdvObj ? Number.isInteger(existingAdvObj[k]) : null;
  const existingDqNum = (k: string) =>
    existingDqObj && k in existingDqObj ? Number.isInteger(existingDqObj[k]) : null;

  const snapshot = {
    mode: 'read_only_snapshot',
    lbCheck,
    existingKeys: existingRaw ? Object.keys(existingRaw).sort() : null,
    existingSkinIds: existingSkinsRaw,
    candidateSkinIds: candidate.unlockedSkins,
    existingSelectedSkin: existingRaw?.selectedSkin ?? null,
    candidateSelectedSkin: candidate.selectedSkin,
    existingMapIds: existingMapsRaw,
    existingSelectedMap: existingRaw?.selectedMap ?? null,
    existingAdventure: existingAdvObj
      ? {
          keys: Object.keys(existingAdvObj).sort(),
          starsLen: existingStars ? existingStars.length : null,
          starsRegexOk: existingStars ? /^[0-3]+$/.test(existingStars) : null,
          highestWorldInt: existingAdvNum('highestWorld'),
          bossStarsLen: existingBossStars ? existingBossStars.length : null,
          bossStarsRegexOk: existingBossStars ? /^[0-3]+$/.test(existingBossStars) : null,
          bossRushBestInt: existingAdvNum('bossRushBest'),
        }
      : null,
    existingDailyQuests: existingDqObj
      ? {
          keys: Object.keys(existingDqObj).sort(),
          dateKeyOk:
            typeof existingDqObj.dateKey === 'string' && DATE_KEY_RE.test(existingDqObj.dateKey),
          lastCompletedDateOk:
            typeof existingDqObj.lastCompletedDate === 'string' &&
            (existingDqObj.lastCompletedDate === '' ||
              DATE_KEY_RE.test(existingDqObj.lastCompletedDate)),
          streakInt: existingDqNum('streak'),
          bestStreakInt: existingDqNum('bestStreak'),
          totalCompletedInt: existingDqNum('totalCompleted'),
          questIds: existingDqQuestIds,
          questIdsAllValid: existingDqQuestIds
            ? existingDqQuestIds.length === 3 &&
              new Set(existingDqQuestIds).size === 3 &&
              existingDqQuestIds.every((id) =>
                VALID_QUEST_IDS.includes(id as typeof VALID_QUEST_IDS[number]),
              )
            : false,
          progressKeys: existingDqProgressObj ? Object.keys(existingDqProgressObj) : null,
          progressAllInt: existingDqProgressObj
            ? Object.values(existingDqProgressObj).every((v) => isValidIntInRange(v, 0, 9999))
            : false,
          claimedIds: existingDqClaimedIds,
          bonusClaimedBool: typeof existingDqObj.bonusClaimed === 'boolean',
          validLocalCheck: isValidDailyQuestsDoc(existingDqObj),
        }
      : null,
    existingTypes: existingRaw
      ? {
          totalCoins: typeof existingRaw.totalCoins,
          totalCoinsInt: Number.isInteger(existingRaw.totalCoins),
          bestScore: typeof existingRaw.bestScore,
          bestScoreInt: Number.isInteger(existingRaw.bestScore),
          gamesPlayed: typeof existingRaw.gamesPlayed,
          gamesPlayedInt: Number.isInteger(existingRaw.gamesPlayed),
          soundMuted: typeof existingRaw.soundMuted,
          createdAtTs: isFirestoreTimestamp(existingRaw.createdAt),
          updatedAtTs: isFirestoreTimestamp(existingRaw.updatedAt),
        }
      : null,
  };
  console.warn('Firestore read-only profile snapshot:', JSON.stringify(snapshot));

  const dqValid = existingDqObj ? isValidDailyQuestsDoc(existingDqObj) : null;
  const advValid = existingAdvObj ? isValidAdventureDoc(existingAdvObj) : null;
  return {
    summary: `lb:${lbCheck},existingDqValid:${String(dqValid)},existingAdvValid:${String(advValid)}`,
    lbCheck,
  };
}

export async function syncUserOnSignIn(
  user: User,
  localData: LocalSaveData,
  forcedDisplayName?: string,
): Promise<{
  profile: UserProfile;
  entry: LeaderboardEntry | null;
  syncStatus: 'synced' | 'read_only';
  syncDiagnostic?: FirestoreDiagnostic;
}> {
  const userPath = `users/${user.uid}`;
  const lbPath = `leaderboard/${user.uid}`;
  const initialEmail = (
    user.email ||
    user.providerData?.find((p) => Boolean(p?.email))?.email ||
    ''
  ).trim();
  let email = initialEmail;
  const fallbackName = sanitizeDisplayName(
    forcedDisplayName || user.displayName || email.split('@')[0] || 'Jugador',
  );

  let existingProfile: UserProfile | null = null;
  let existingRaw: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      existingRaw = data;
      existingProfile = {
        uid: user.uid,
        email: String(data.email ?? email),
        displayName: sanitizeDisplayName((data.displayName as string | undefined) ?? fallbackName),
        unlockedSkins: sanitizeUnlockedSkins(data.unlockedSkins as string[] | undefined),
        selectedSkin: sanitizeSkin(data.selectedSkin as string | undefined),
        unlockedMaps: sanitizeUnlockedMaps(data.unlockedMaps as string[] | undefined),
        selectedMap: sanitizeMap(data.selectedMap as string | undefined),
        totalCoins: clampInt(Number(data.totalCoins ?? 0), MAX_PLAUSIBLE_COINS),
        bestScore: clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE),
        gamesPlayed: clampInt(Number(data.gamesPlayed ?? 0), 9999999),
        soundMuted: Boolean(data.soundMuted),
        dailyQuests: data.dailyQuests ? sanitizeDailyQuests(data.dailyQuests) : undefined,
        adventure: data.adventure ? sanitizeAdventureState(data.adventure) : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let profile: UserProfile;
  let syncStatus: 'synced' | 'read_only' = 'synced';
  let syncDiagnostic: FirestoreDiagnostic | undefined;
  if (!existingProfile || !existingRaw) {
    const claims = await resolveAuthEmailAndClaims(user, true);
    if (claims.email) {
      email = claims.email;
    }
    const effectiveName = sanitizeDisplayName(
      forcedDisplayName || user.displayName || email.split('@')[0] || 'Jugador',
    );
    const mergedCoins = clampInt(localData.totalCoins, MAX_PLAUSIBLE_COINS);
    const mergedBest = clampInt(localData.bestScore, MAX_PLAUSIBLE_SCORE);
    const mergedGames = clampInt(localData.gamesPlayed, 9999999);
    const initialQuests = sanitizeDailyQuests(localData.dailyQuests);
    const initialAdventure = sanitizeAdventureState(localData.adventure);
    const unlockedSkins = sanitizeUnlockedSkins([
      ...localData.unlockedSkins,
      ...getUnlockedQuestSkins(initialQuests),
      ...getAdventureUnlockedSkins(initialAdventure),
    ]);
    const selectedSkin = unlockedSkins.includes(localData.selectedSkin)
      ? localData.selectedSkin
      : 'classic';
    const initialUnlockedMaps = sanitizeUnlockedMaps([
      ...localData.unlockedMaps,
      ...getAdventureUnlockedMaps(initialAdventure),
    ]);
    const initialSelectedMap = initialUnlockedMaps.includes(localData.selectedMap)
      ? localData.selectedMap
      : 'default';

    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      email,
      displayName: effectiveName,
      unlockedSkins,
      selectedSkin,
      unlockedMaps: initialUnlockedMaps,
      selectedMap: initialSelectedMap,
      totalCoins: mergedCoins,
      bestScore: mergedBest,
      gamesPlayed: mergedGames,
      soundMuted: Boolean(localData.soundMuted),
      dailyQuests: initialQuests,
      adventure: initialAdventure,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const buildCreateDiagnostic = (
      via: string,
      err: unknown,
      payload: Record<string, unknown>,
      tokenEmail: string,
      tokenEmailVerified: boolean,
    ): FirestoreDiagnostic => {
      const targetEmail = typeof payload.email === 'string' ? payload.email : '';
      return {
        via,
        code: getFirestoreErrorCode(err) || undefined,
        fields: Object.keys(payload).slice(0, 16),
        flags: {
          uidMatch: payload.uid === user.uid,
          emailPresent: targetEmail.length > 0,
          emailValidLen: targetEmail.length >= 3 && targetEmail.length <= 254,
          emailMatch:
            !tokenEmail || targetEmail.toLowerCase() === tokenEmail.toLowerCase(),
          emailVerified: Boolean(user.emailVerified),
          tokenEmailVerified,
          skinOk: unlockedSkins.includes(selectedSkin),
          mapOk: initialUnlockedMaps.includes(initialSelectedMap),
          dqOk: isValidDailyQuestsDoc(payload.dailyQuests),
          advOk: isValidAdventureDoc(payload.adventure),
        },
      };
    };

    try {
      await setDoc(doc(db, 'users', user.uid), createPayload);
    } catch (error) {
      if (isRetryableRepairError(error)) {
        const refreshed = await resolveAuthEmailAndClaims(user, true);
        if (refreshed.email) {
          email = refreshed.email;
        }
        const compatAdventure = {
          stars: initialAdventure.stars,
          highestWorld: initialAdventure.highestWorld,
        };
        const compatPayload: Record<string, unknown> = {
          ...createPayload,
          email,
          displayName: sanitizeDisplayName(
            forcedDisplayName || user.displayName || email.split('@')[0] || 'Jugador',
          ),
          adventure: compatAdventure,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'users', user.uid), compatPayload);
        } catch (retryError) {
          const diag = buildCreateDiagnostic(
            'setDoc_create_retry',
            retryError,
            compatPayload,
            refreshed.tokenEmail,
            refreshed.tokenEmailVerified,
          );
          console.error('Firestore user create retry diagnostic:', JSON.stringify(diag));
          handleFirestoreError(retryError, OperationType.CREATE, userPath, diag);
        }
      } else {
        const diag = buildCreateDiagnostic(
          'setDoc_create',
          error,
          createPayload,
          claims.tokenEmail,
          claims.tokenEmailVerified,
        );
        console.error('Firestore user create diagnostic:', JSON.stringify(diag));
        handleFirestoreError(error, OperationType.CREATE, userPath, diag);
      }
    }

    profile = {
      uid: user.uid,
      email,
      displayName: effectiveName,
      unlockedSkins,
      selectedSkin,
      unlockedMaps: initialUnlockedMaps,
      selectedMap: initialSelectedMap,
      totalCoins: mergedCoins,
      bestScore: mergedBest,
      gamesPlayed: mergedGames,
      soundMuted: Boolean(localData.soundMuted),
      dailyQuests: initialQuests,
      adventure: initialAdventure,
    };
  } else {
    const rawBest = typeof existingRaw.bestScore === 'number' ? existingRaw.bestScore : -1;
    const rawCoins = typeof existingRaw.totalCoins === 'number' ? existingRaw.totalCoins : -1;
    const rawGames = typeof existingRaw.gamesPlayed === 'number' ? existingRaw.gamesPlayed : -1;
    const nextBest = Math.max(existingProfile.bestScore, clampInt(localData.bestScore, MAX_PLAUSIBLE_SCORE));
    const nextCoins = Math.max(existingProfile.totalCoins, clampInt(localData.totalCoins, MAX_PLAUSIBLE_COINS));
    const nextGames = Math.max(existingProfile.gamesPlayed, clampInt(localData.gamesPlayed, 9999999));
    const mergedQuests = mergeDailyQuestStates(localData.dailyQuests, existingProfile.dailyQuests);
    const mergedAdventure = mergeAdventureStates(localData.adventure, existingProfile.adventure);
    const mergedUnlockedSkins = sanitizeUnlockedSkins([
      ...existingProfile.unlockedSkins,
      ...localData.unlockedSkins,
      ...getUnlockedQuestSkins(mergedQuests),
      ...getAdventureUnlockedSkins(mergedAdventure),
      ...getUnlockedAchievementSkins([], mergedAdventure),
    ]);
    const mergedUnlockedMaps = sanitizeUnlockedMaps([
      ...(existingProfile.unlockedMaps ?? ['default']),
      ...localData.unlockedMaps,
      ...getAdventureUnlockedMaps(mergedAdventure),
    ]);
    const nextSelectedSkin = mergedUnlockedSkins.includes(existingProfile.selectedSkin)
      ? existingProfile.selectedSkin
      : 'classic';
    const nextSelectedMap = mergedUnlockedMaps.includes(existingProfile.selectedMap ?? 'default')
      ? (existingProfile.selectedMap ?? 'default')
      : 'default';
    const rawSkins = Array.isArray(existingRaw.unlockedSkins) ? existingRaw.unlockedSkins : [];
    const rawMaps = Array.isArray(existingRaw.unlockedMaps) ? existingRaw.unlockedMaps : [];
    const docIssues = getUserDocValidationIssues(existingRaw, user.uid, email);
    const rawQuestsInvalid =
      existingRaw.dailyQuests !== undefined &&
      (!isValidDailyQuestsDoc(existingRaw.dailyQuests) ||
        !existingProfile.dailyQuests ||
        !areDailyQuestsEqual(mergedQuests, existingProfile.dailyQuests));

    const rawAdvInvalid =
      existingRaw.adventure !== undefined &&
      (!isValidAdventureDoc(existingRaw.adventure) ||
        !existingProfile.adventure ||
        !areAdventuresEqual(mergedAdventure, existingProfile.adventure));

    const needsFullMigration = docIssues.length > 0;

    const updatePayload: Record<string, unknown> = {};

    if (nextBest > existingProfile.bestScore || !Number.isInteger(rawBest) || rawBest < 0) {
      updatePayload.bestScore = nextBest;
    }
    if (nextCoins > existingProfile.totalCoins || !Number.isInteger(rawCoins) || rawCoins < 0) {
      updatePayload.totalCoins = nextCoins;
    }
    if (nextGames > existingProfile.gamesPlayed || !Number.isInteger(rawGames) || rawGames < 0) {
      updatePayload.gamesPlayed = nextGames;
    }
    if (
      mergedUnlockedSkins.length > rawSkins.length ||
      rawSkins.length === 0 ||
      rawSkins[0] !== 'classic' ||
      rawSkins.some((s) => !VALID_SKIN_IDS.includes(s as BirdSkinId))
    ) {
      updatePayload.unlockedSkins = mergedUnlockedSkins;
    }
    if (existingRaw.selectedSkin !== nextSelectedSkin) {
      updatePayload.selectedSkin = nextSelectedSkin;
    }
    if (
      existingRaw.unlockedMaps === undefined ||
      mergedUnlockedMaps.length > rawMaps.length ||
      rawMaps.length === 0 ||
      rawMaps[0] !== 'default' ||
      rawMaps.some((m) => !VALID_MAP_IDS.includes(m as MapId))
    ) {
      updatePayload.unlockedMaps = mergedUnlockedMaps;
    }
    if (existingRaw.selectedMap !== nextSelectedMap) {
      updatePayload.selectedMap = nextSelectedMap;
    }
    if (existingRaw.dailyQuests === undefined || rawQuestsInvalid) {
      updatePayload.dailyQuests = mergedQuests;
    }
    if (existingRaw.adventure === undefined || rawAdvInvalid) {
      updatePayload.adventure = mergedAdventure;
    }
    if (
      typeof existingRaw.displayName !== 'string' ||
      existingRaw.displayName.length < 1 ||
      existingRaw.displayName.length > DISPLAY_NAME_MAX_LENGTH
    ) {
      updatePayload.displayName = existingProfile.displayName;
    }
    if (typeof existingRaw.soundMuted !== 'boolean') {
      updatePayload.soundMuted = existingProfile.soundMuted;
    }

    const buildMigratedDoc = (): Record<string, unknown> => ({
      uid: user.uid,
      email,
      displayName: existingProfile!.displayName,
      unlockedSkins: mergedUnlockedSkins,
      selectedSkin: nextSelectedSkin,
      unlockedMaps: mergedUnlockedMaps,
      selectedMap: nextSelectedMap,
      totalCoins: nextCoins,
      bestScore: nextBest,
      gamesPlayed: nextGames,
      soundMuted: existingProfile!.soundMuted,
      dailyQuests: mergedQuests,
      adventure: mergedAdventure,
      createdAt: isFirestoreTimestamp(existingRaw!.createdAt)
        ? existingRaw!.createdAt
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const buildDiagnostic = (
      via: string,
      err: unknown,
      fields: string[],
      tokenEmail = '',
      tokenEmailVerified = Boolean(user.emailVerified),
    ): FirestoreDiagnostic => {
      const badSkins = mergedUnlockedSkins.filter((s) => !VALID_SKIN_IDS.includes(s));
      const badMaps = mergedUnlockedMaps.filter((m) => !VALID_MAP_IDS.includes(m));
      const dqProgressKeys = Object.keys(mergedQuests.progress ?? {});
      const dqProgressOk =
        dqProgressKeys.length <= 3 &&
        dqProgressKeys.every(
          (k) =>
            mergedQuests.questIds.includes(k as typeof mergedQuests.questIds[number]) &&
            isValidIntInRange(
              mergedQuests.progress[k as keyof typeof mergedQuests.progress],
              0,
              9999,
            ),
        );
      const dqClaimedOk =
        mergedQuests.claimedIds.length <= 3 &&
        mergedQuests.claimedIds.every((id) => mergedQuests.questIds.includes(id));
      const effectiveEmail = (tokenEmail || email).toLowerCase();
      return {
        via,
        code: getFirestoreErrorCode(err) || undefined,
        issues: docIssues.slice(0, 12),
        fields: fields.slice(0, 15),
        flags: {
          uidMatch: existingRaw!.uid === user.uid,
          emailMatch:
            typeof existingRaw!.email === 'string' &&
            existingRaw!.email.toLowerCase() === effectiveEmail,
          tokenEmailMatch: !tokenEmail || tokenEmail.toLowerCase() === effectiveEmail,
          emailVerified: Boolean(user.emailVerified),
          tokenEmailVerified,
          hasCreatedAtTs: isFirestoreTimestamp(existingRaw!.createdAt),
          skinsCountOk: mergedUnlockedSkins.length >= 1 && mergedUnlockedSkins.length <= 21,
          skinsValidOk: badSkins.length === 0,
          skinOk: mergedUnlockedSkins.includes(nextSelectedSkin),
          mapsCountOk: mergedUnlockedMaps.length >= 1 && mergedUnlockedMaps.length <= 10,
          mapsValidOk: badMaps.length === 0,
          mapOk: mergedUnlockedMaps.includes(nextSelectedMap),
          nameLenOk:
            existingProfile!.displayName.length >= 1 &&
            existingProfile!.displayName.length <= DISPLAY_NAME_MAX_LENGTH,
          coinsIntOk: isValidIntInRange(nextCoins, 0, MAX_PLAUSIBLE_COINS),
          bestIntOk: isValidIntInRange(nextBest, 0, MAX_PLAUSIBLE_SCORE),
          gamesIntOk: isValidIntInRange(nextGames, 0, 9999999),
          dqOk: isValidDailyQuestsDoc(mergedQuests),
          dqProgressOk,
          dqClaimedOk,
          advOk: isValidAdventureDoc(mergedAdventure),
        },
        meta: {
          skinsLen: mergedUnlockedSkins.length,
          mapsLen: mergedUnlockedMaps.length,
          nameLen: existingProfile!.displayName.length,
          badSkinsCount: badSkins.length,
          hasExtraKeys: Object.keys(existingRaw!).some((k) => !ALLOWED_USER_PROFILE_KEYS.has(k)),
          tokenEmailVerified,
        },
      };
    };

    if (needsFullMigration) {
      const refreshed = await resolveAuthEmailAndClaims(user, true);
      if (refreshed.tokenEmail) {
        email = refreshed.tokenEmail.slice(0, 254);
      }
      const migratedDoc = buildMigratedDoc();
      try {
        await setDoc(doc(db, 'users', user.uid), migratedDoc);
      } catch (error) {
        const snapInfo = await inspectExistingProfileSnapshot(
          user.uid,
          {
            totalCoins: nextCoins,
            bestScore: nextBest,
            gamesPlayed: nextGames,
            unlockedSkins: mergedUnlockedSkins,
            selectedSkin: nextSelectedSkin,
            unlockedMaps: mergedUnlockedMaps,
            selectedMap: nextSelectedMap,
            dailyQuests: mergedQuests,
            adventure: mergedAdventure,
          },
          existingRaw,
        );
        const diag = buildDiagnostic(
          'setDoc_migration',
          error,
          Object.keys(migratedDoc),
          refreshed.tokenEmail,
          refreshed.tokenEmailVerified,
        );
        diag.meta = { ...(diag.meta ?? {}), snapshot: snapInfo.summary };
        console.warn('Firestore user migration read-only fallback:', JSON.stringify(diag));
        syncStatus = 'read_only';
        syncDiagnostic = diag;
      }
      profile = {
        ...existingProfile,
        email,
        bestScore: nextBest,
        totalCoins: nextCoins,
        gamesPlayed: nextGames,
        unlockedSkins: mergedUnlockedSkins,
        selectedSkin: nextSelectedSkin,
        unlockedMaps: mergedUnlockedMaps,
        selectedMap: nextSelectedMap,
        dailyQuests: mergedQuests,
        adventure: mergedAdventure,
      };
    } else if (Object.keys(updatePayload).length > 0) {
      updatePayload.updatedAt = serverTimestamp();
      try {
        await updateDoc(doc(db, 'users', user.uid), updatePayload);
      } catch (error) {
        if (isRetryableRepairError(error)) {
          const refreshed = await resolveAuthEmailAndClaims(user, true);
          if (refreshed.tokenEmail) {
            email = refreshed.tokenEmail.slice(0, 254);
          }
          const migratedDoc = buildMigratedDoc();
          try {
            await setDoc(doc(db, 'users', user.uid), migratedDoc);
          } catch (retryError) {
            const snapInfo = await inspectExistingProfileSnapshot(
              user.uid,
              {
                totalCoins: nextCoins,
                bestScore: nextBest,
                gamesPlayed: nextGames,
                unlockedSkins: mergedUnlockedSkins,
                selectedSkin: nextSelectedSkin,
                unlockedMaps: mergedUnlockedMaps,
                selectedMap: nextSelectedMap,
                dailyQuests: mergedQuests,
                adventure: mergedAdventure,
              },
              existingRaw,
            );
            const diag = buildDiagnostic(
              'setDoc_retry',
              retryError,
              Object.keys(updatePayload),
              refreshed.tokenEmail,
              refreshed.tokenEmailVerified,
            );
            diag.meta = { ...(diag.meta ?? {}), snapshot: snapInfo.summary };
            console.warn('Firestore user repair read-only fallback:', JSON.stringify(diag));
            syncStatus = 'read_only';
            syncDiagnostic = diag;
          }
        } else {
          const diag = buildDiagnostic('updateDoc', error, Object.keys(updatePayload));
          console.warn('Firestore user update read-only fallback:', JSON.stringify(diag));
          syncStatus = 'read_only';
          syncDiagnostic = diag;
        }
      }
      profile = {
        ...existingProfile,
        email,
        bestScore: nextBest,
        totalCoins: nextCoins,
        gamesPlayed: nextGames,
        unlockedSkins: mergedUnlockedSkins,
        selectedSkin: nextSelectedSkin,
        unlockedMaps: mergedUnlockedMaps,
        selectedMap: nextSelectedMap,
        dailyQuests: mergedQuests,
        adventure: mergedAdventure,
      };
    } else {
      profile = existingProfile;
    }
  }

  // Ensure leaderboard entry exists if user already has a score > 0
  let existingLb: LeaderboardEntry | null = null;
  try {
    const lbSnap = await getDoc(doc(db, 'leaderboard', user.uid));
    if (lbSnap.exists()) {
      const data = lbSnap.data();
      existingLb = {
        uid: user.uid,
        displayName: sanitizeDisplayName(data.displayName),
        skinId: sanitizeSkin(data.skinId),
        bestScore: clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE),
        bestCoins: clampInt(Number(data.bestCoins ?? 0), MAX_PLAUSIBLE_COINS),
        totalCoins: clampInt(Number(data.totalCoins ?? 0), MAX_PLAUSIBLE_COINS),
        medal: calculateMedal(clampInt(Number(data.bestScore ?? 0), MAX_PLAUSIBLE_SCORE)),
        isPublic: true,
      };
    }
  } catch (error) {
    console.warn('Leaderboard read skipped during sign-in:', lbPath, error);
  }

  if (syncStatus === 'synced' && !existingLb && profile.bestScore > 0) {
    const newEntry: LeaderboardEntry = {
      uid: user.uid,
      displayName: profile.displayName,
      skinId: profile.selectedSkin,
      bestScore: profile.bestScore,
      bestCoins: 0,
      totalCoins: profile.totalCoins,
      medal: calculateMedal(profile.bestScore),
      isPublic: true,
    };
    try {
      await setDoc(doc(db, 'leaderboard', user.uid), {
        ...newEntry,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingLb = newEntry;
    } catch (error) {
      console.warn('Leaderboard create skipped (read-only fallback):', lbPath, error);
      syncStatus = 'read_only';
    }
  } else if (
    syncStatus === 'synced' &&
    existingLb &&
    (profile.bestScore > existingLb.bestScore || profile.totalCoins > existingLb.totalCoins)
  ) {
    const nextBest = Math.max(existingLb.bestScore, profile.bestScore);
    const nextTotalCoins = Math.max(existingLb.totalCoins, profile.totalCoins);
    try {
      await updateDoc(doc(db, 'leaderboard', user.uid), {
        bestScore: nextBest,
        totalCoins: nextTotalCoins,
        medal: calculateMedal(nextBest),
        skinId: profile.selectedSkin,
        updatedAt: serverTimestamp(),
      });
      existingLb = {
        ...existingLb,
        bestScore: nextBest,
        totalCoins: nextTotalCoins,
        medal: calculateMedal(nextBest),
        skinId: profile.selectedSkin,
      };
    } catch (error) {
      console.warn('Leaderboard update skipped (read-only fallback):', lbPath, error);
      syncStatus = 'read_only';
    }
  }

  return { profile, entry: existingLb, syncStatus, syncDiagnostic };
}

async function updateUserProfileWithRepair(
  user: User,
  profile: UserProfile,
  payload: Record<string, unknown>,
  nextState: UserProfile,
  contextLabel: string,
): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    await updateDoc(userRef, payload);
    return nextState;
  } catch (error) {
    if (!isRetryableRepairError(error)) {
      const diag: FirestoreDiagnostic = {
        via: `${contextLabel}_update`,
        code: getFirestoreErrorCode(error) || undefined,
        fields: Object.keys(payload).slice(0, 15),
      };
      console.error(`Firestore ${contextLabel} diagnostic:`, JSON.stringify(diag));
      handleFirestoreError(error, OperationType.UPDATE, userPath, diag);
    }

    // Recovery path: refresh ID token claims, inspect existing document, and write a clean schema-valid profile.
    const refreshed = await resolveAuthEmailAndClaims(user, true);
    const email = (
      refreshed.tokenEmail ||
      refreshed.email ||
      profile.email ||
      `${user.uid}@pixelwing.local`
    ).slice(0, 254);

    let existingRaw: Record<string, unknown> | null = null;
    let docIssues: string[] = [];
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        existingRaw = snap.data() as Record<string, unknown>;
        docIssues = getUserDocValidationIssues(existingRaw, user.uid, email);
      }
    } catch {
      // Proceed with best merged state from client profile.
    }

    const existingAdv = existingRaw?.adventure
      ? sanitizeAdventureState(existingRaw.adventure)
      : undefined;
    const mergedAdventure = mergeAdventureStates(
      nextState.adventure ?? existingAdv ?? createDefaultAdventureState(),
      existingAdv,
    );
    const existingQuests = existingRaw?.dailyQuests
      ? sanitizeDailyQuests(existingRaw.dailyQuests)
      : undefined;
    const mergedQuests = nextState.dailyQuests
      ? mergeDailyQuestStates(nextState.dailyQuests, existingQuests)
      : existingQuests;
    const existingSkins = Array.isArray(existingRaw?.unlockedSkins)
      ? (existingRaw.unlockedSkins as string[])
      : [];
    const repairedUnlockedSkins = sanitizeUnlockedSkins([
      ...existingSkins,
      ...profile.unlockedSkins,
      ...nextState.unlockedSkins,
      ...getAdventureUnlockedSkins(mergedAdventure),
      ...getUnlockedAchievementSkins([], mergedAdventure),
      ...(mergedQuests ? getUnlockedQuestSkins(mergedQuests) : []),
    ]);
    const repairedSelectedSkin = repairedUnlockedSkins.includes(nextState.selectedSkin)
      ? nextState.selectedSkin
      : repairedUnlockedSkins.includes(profile.selectedSkin)
        ? profile.selectedSkin
        : 'classic';
    const existingMaps = Array.isArray(existingRaw?.unlockedMaps)
      ? (existingRaw.unlockedMaps as string[])
      : [];
    const repairedUnlockedMaps = sanitizeUnlockedMaps([
      ...existingMaps,
      ...(profile.unlockedMaps ?? ['default']),
      ...(nextState.unlockedMaps ?? ['default']),
      ...getAdventureUnlockedMaps(mergedAdventure),
    ]);
    const repairedSelectedMap = repairedUnlockedMaps.includes(nextState.selectedMap ?? 'default')
      ? (nextState.selectedMap ?? 'default')
      : 'default';

    const repairedCoins = clampInt(
      Math.max(
        nextState.totalCoins,
        typeof existingRaw?.totalCoins === 'number' ? existingRaw.totalCoins : 0,
      ),
      MAX_PLAUSIBLE_COINS,
    );
    const repairedBest = clampInt(
      Math.max(
        nextState.bestScore,
        typeof existingRaw?.bestScore === 'number' ? existingRaw.bestScore : 0,
      ),
      MAX_PLAUSIBLE_SCORE,
    );
    const repairedGames = clampInt(
      Math.max(
        nextState.gamesPlayed,
        typeof existingRaw?.gamesPlayed === 'number' ? existingRaw.gamesPlayed : 0,
      ),
      9999999,
    );
    const repairedDisplayName = sanitizeDisplayName(nextState.displayName || profile.displayName);
    const repairedMuted = Boolean(nextState.soundMuted);

    const buildRepairedDoc = (includeOptionalBossFields: boolean): Record<string, unknown> => {
      const advDoc: Record<string, unknown> = includeOptionalBossFields
        ? {
            stars: mergedAdventure.stars,
            highestWorld: mergedAdventure.highestWorld,
            bossStars: mergedAdventure.bossStars ?? '0000000000',
            bossRushBest: mergedAdventure.bossRushBest ?? 0,
          }
        : {
            stars: mergedAdventure.stars,
            highestWorld: mergedAdventure.highestWorld,
          };
      const docData: Record<string, unknown> = {
        uid: user.uid,
        email,
        displayName: repairedDisplayName,
        unlockedSkins: repairedUnlockedSkins,
        selectedSkin: repairedSelectedSkin,
        unlockedMaps: repairedUnlockedMaps,
        selectedMap: repairedSelectedMap,
        totalCoins: repairedCoins,
        bestScore: repairedBest,
        gamesPlayed: repairedGames,
        soundMuted: repairedMuted,
        adventure: advDoc,
        createdAt: isFirestoreTimestamp(existingRaw?.createdAt)
          ? existingRaw!.createdAt
          : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (mergedQuests && isValidDailyQuestsDoc(mergedQuests)) {
        docData.dailyQuests = mergedQuests;
      }
      return docData;
    };

    const repairedDoc = buildRepairedDoc(true);
    try {
      await setDoc(userRef, repairedDoc);
    } catch (repairError) {
      const snapInfo = await inspectExistingProfileSnapshot(
        user.uid,
        {
          totalCoins: repairedCoins,
          bestScore: repairedBest,
          gamesPlayed: repairedGames,
          unlockedSkins: repairedUnlockedSkins,
          selectedSkin: repairedSelectedSkin,
          unlockedMaps: repairedUnlockedMaps,
          selectedMap: repairedSelectedMap,
          dailyQuests: mergedQuests,
          adventure: mergedAdventure,
        },
        existingRaw,
      );
      const diag: FirestoreDiagnostic = {
        via: `${contextLabel}_repair_setDoc`,
        code: getFirestoreErrorCode(repairError) || undefined,
        issues: docIssues.slice(0, 12),
        fields: Object.keys(repairedDoc).slice(0, 15),
        flags: {
          uidMatch: existingRaw ? existingRaw.uid === user.uid : true,
          emailMatch: existingRaw
            ? typeof existingRaw.email === 'string' &&
              existingRaw.email.toLowerCase() === email.toLowerCase()
            : true,
          emailVerified: refreshed.tokenEmailVerified,
          hasCreatedAtTs: isFirestoreTimestamp(existingRaw?.createdAt),
          skinOk: repairedUnlockedSkins.includes(repairedSelectedSkin),
          mapOk: repairedUnlockedMaps.includes(repairedSelectedMap),
          dqOk: !repairedDoc.dailyQuests || isValidDailyQuestsDoc(repairedDoc.dailyQuests),
          advOk: isValidAdventureDoc(repairedDoc.adventure),
          skinsCountOk: repairedUnlockedSkins.length >= 1 && repairedUnlockedSkins.length <= 21,
        },
        meta: {
          skinsLen: repairedUnlockedSkins.length,
          mapsLen: repairedUnlockedMaps.length,
          tokenEmailVerified: refreshed.tokenEmailVerified,
          snapshot: snapInfo.summary,
        },
      };
      console.error(`Firestore ${contextLabel} repair diagnostic:`, JSON.stringify(diag));
      handleFirestoreError(repairError, OperationType.UPDATE, userPath, diag);
    }

    return {
      ...nextState,
      email,
      displayName: repairedDisplayName,
      unlockedSkins: repairedUnlockedSkins,
      selectedSkin: repairedSelectedSkin,
      unlockedMaps: repairedUnlockedMaps,
      selectedMap: repairedSelectedMap,
      totalCoins: repairedCoins,
      bestScore: repairedBest,
      gamesPlayed: repairedGames,
      soundMuted: repairedMuted,
      dailyQuests: mergedQuests,
      adventure: mergedAdventure,
    };
  }
}

export async function recordRunToCloud(
  user: User,
  profile: UserProfile,
  runScore: number,
  runCoins: number,
  options?: {
    dailyQuests?: DailyQuestState;
    unlockedSkins?: BirdSkinId[];
  },
): Promise<{ profile: UserProfile; updatedLeaderboard: boolean }> {
  const safeScore = clampInt(runScore, MAX_PLAUSIBLE_SCORE);
  const safeCoins = clampInt(runCoins, MAX_PLAUSIBLE_COINS);
  const baseBest = clampInt(profile.bestScore, MAX_PLAUSIBLE_SCORE);
  const baseCoins = clampInt(profile.totalCoins, MAX_PLAUSIBLE_COINS);
  const baseGames = clampInt(profile.gamesPlayed, 9999999);
  const nextBest = Math.max(baseBest, safeScore);
  const nextTotalCoins = clampInt(baseCoins + safeCoins, MAX_PLAUSIBLE_COINS);
  const nextGames = clampInt(baseGames + 1, 9999999);
  const nextQuests = options?.dailyQuests
    ? mergeDailyQuestStates(options.dailyQuests, profile.dailyQuests)
    : profile.dailyQuests;
  const safeBaseSkins = sanitizeUnlockedSkins(profile.unlockedSkins);
  const nextUnlocked = options?.unlockedSkins
    ? sanitizeUnlockedSkins([...safeBaseSkins, ...options.unlockedSkins])
    : safeBaseSkins;

  const payload: Record<string, unknown> = {
    bestScore: nextBest,
    totalCoins: nextTotalCoins,
    gamesPlayed: nextGames,
    updatedAt: serverTimestamp(),
  };
  if (nextQuests && isValidDailyQuestsDoc(nextQuests)) {
    payload.dailyQuests = nextQuests;
  }
  if (nextUnlocked.length > safeBaseSkins.length) {
    payload.unlockedSkins = nextUnlocked;
  }

  const candidateProfile: UserProfile = {
    ...profile,
    bestScore: nextBest,
    totalCoins: nextTotalCoins,
    gamesPlayed: nextGames,
    unlockedSkins: nextUnlocked,
    dailyQuests: nextQuests,
  };
  const nextProfile = await updateUserProfileWithRepair(
    user,
    profile,
    payload,
    candidateProfile,
    'recordRun',
  );

  let updatedLeaderboard = false;
  const lbPath = `leaderboard/${user.uid}`;
  try {
    const lbSnap = await getDoc(doc(db, 'leaderboard', user.uid));
    if (!lbSnap.exists()) {
      await setDoc(doc(db, 'leaderboard', user.uid), {
        uid: user.uid,
        displayName: sanitizeDisplayName(profile.displayName),
        skinId: profile.selectedSkin,
        bestScore: nextBest,
        bestCoins: safeCoins,
        totalCoins: nextTotalCoins,
        medal: calculateMedal(nextBest),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      updatedLeaderboard = true;
    } else {
      const existing = lbSnap.data();
      const prevBest = clampInt(Number(existing.bestScore ?? 0), MAX_PLAUSIBLE_SCORE);
      const prevBestCoins = clampInt(Number(existing.bestCoins ?? 0), MAX_PLAUSIBLE_COINS);
      const prevTotalCoins = clampInt(Number(existing.totalCoins ?? 0), MAX_PLAUSIBLE_COINS);

      const finalBest = Math.max(prevBest, nextBest);
      const finalBestCoins = Math.max(prevBestCoins, safeCoins);
      const finalTotalCoins = Math.max(prevTotalCoins, nextTotalCoins);

      if (
        finalBest > prevBest ||
        finalBestCoins > prevBestCoins ||
        finalTotalCoins > prevTotalCoins
      ) {
        await updateDoc(doc(db, 'leaderboard', user.uid), {
          bestScore: finalBest,
          bestCoins: finalBestCoins,
          totalCoins: finalTotalCoins,
          medal: calculateMedal(finalBest),
          skinId: sanitizeSkin(profile.selectedSkin),
          updatedAt: serverTimestamp(),
        });
        updatedLeaderboard = true;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }

  return { profile: nextProfile, updatedLeaderboard };
}

export async function updatePlayerPreferences(
  user: User,
  profile: UserProfile,
  changes: {
    displayName?: string;
    selectedSkin?: BirdSkinId;
    unlockedSkins?: BirdSkinId[];
    selectedMap?: MapId;
    unlockedMaps?: MapId[];
    soundMuted?: boolean;
  },
): Promise<UserProfile> {
  const nextDisplayName =
    changes.displayName !== undefined
      ? sanitizeDisplayName(changes.displayName)
      : profile.displayName;
  const nextUnlocked =
    changes.unlockedSkins !== undefined
      ? sanitizeUnlockedSkins(changes.unlockedSkins)
      : sanitizeUnlockedSkins(profile.unlockedSkins);
  const nextSkin =
    changes.selectedSkin !== undefined && nextUnlocked.includes(changes.selectedSkin)
      ? changes.selectedSkin
      : nextUnlocked.includes(profile.selectedSkin)
        ? profile.selectedSkin
        : 'classic';
  const nextUnlockedMaps =
    changes.unlockedMaps !== undefined
      ? sanitizeUnlockedMaps(changes.unlockedMaps)
      : sanitizeUnlockedMaps(profile.unlockedMaps);
  const nextMap =
    changes.selectedMap !== undefined && nextUnlockedMaps.includes(changes.selectedMap)
      ? changes.selectedMap
      : nextUnlockedMaps.includes(profile.selectedMap ?? 'default')
        ? (profile.selectedMap ?? 'default')
        : 'default';
  const nextMuted = changes.soundMuted !== undefined ? changes.soundMuted : profile.soundMuted;

  const payload: Record<string, unknown> = {
    displayName: nextDisplayName,
    unlockedSkins: nextUnlocked,
    selectedSkin: nextSkin,
    soundMuted: nextMuted,
    updatedAt: serverTimestamp(),
  };
  if (changes.unlockedMaps !== undefined || changes.selectedMap !== undefined) {
    payload.unlockedMaps = nextUnlockedMaps;
    payload.selectedMap = nextMap;
  }

  const candidateProfile: UserProfile = {
    ...profile,
    displayName: nextDisplayName,
    unlockedSkins: nextUnlocked,
    selectedSkin: nextSkin,
    unlockedMaps: nextUnlockedMaps,
    selectedMap: nextMap,
    soundMuted: nextMuted,
  };
  const updatedProfile = await updateUserProfileWithRepair(
    user,
    profile,
    payload,
    candidateProfile,
    'updatePrefs',
  );

  // Mirror display name and skin to public leaderboard if doc exists
  if (changes.displayName !== undefined || changes.selectedSkin !== undefined) {
    const lbPath = `leaderboard/${user.uid}`;
    try {
      const lbSnap = await getDoc(doc(db, 'leaderboard', user.uid));
      if (lbSnap.exists()) {
        await updateDoc(doc(db, 'leaderboard', user.uid), {
          displayName: updatedProfile.displayName,
          skinId: updatedProfile.selectedSkin,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, lbPath);
    }
  }

  return updatedProfile;
}

export async function syncQuestClaimToCloud(
  user: User,
  profile: UserProfile,
  nextDailyQuests: DailyQuestState,
  coinsEarned: number,
  unlockedSkins?: BirdSkinId[],
): Promise<UserProfile> {
  const safeDelta = clampInt(coinsEarned, MAX_PLAUSIBLE_COINS);
  const baseCoins = clampInt(profile.totalCoins, MAX_PLAUSIBLE_COINS);
  const nextTotalCoins = clampInt(baseCoins + safeDelta, MAX_PLAUSIBLE_COINS);
  const mergedQuests = mergeDailyQuestStates(nextDailyQuests, profile.dailyQuests);
  const safeBaseSkins = sanitizeUnlockedSkins(profile.unlockedSkins);
  const nextUnlocked = unlockedSkins
    ? sanitizeUnlockedSkins([...safeBaseSkins, ...unlockedSkins])
    : safeBaseSkins;

  const payload: Record<string, unknown> = {
    totalCoins: nextTotalCoins,
    updatedAt: serverTimestamp(),
  };
  if (isValidDailyQuestsDoc(mergedQuests)) {
    payload.dailyQuests = mergedQuests;
  }
  if (nextUnlocked.length > safeBaseSkins.length) {
    payload.unlockedSkins = nextUnlocked;
  }

  const candidateProfile: UserProfile = {
    ...profile,
    totalCoins: nextTotalCoins,
    unlockedSkins: nextUnlocked,
    dailyQuests: mergedQuests,
  };
  const updatedProfile = await updateUserProfileWithRepair(
    user,
    profile,
    payload,
    candidateProfile,
    'questClaim',
  );

  // Keep leaderboard totalCoins mirrored if doc exists
  if (safeDelta > 0) {
    const lbPath = `leaderboard/${user.uid}`;
    try {
      const lbSnap = await getDoc(doc(db, 'leaderboard', user.uid));
      if (lbSnap.exists()) {
        const existing = lbSnap.data();
        const prevTotal = clampInt(Number(existing.totalCoins ?? 0), MAX_PLAUSIBLE_COINS);
        const finalTotal = Math.max(prevTotal, updatedProfile.totalCoins);
        if (finalTotal > prevTotal) {
          await updateDoc(doc(db, 'leaderboard', user.uid), {
            totalCoins: finalTotal,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, lbPath);
    }
  }

  return updatedProfile;
}

export async function syncAdventureResultToCloud(
  user: User,
  profile: UserProfile,
  nextAdventure: AdventureSaveState,
  coinsEarned: number,
  unlockedSkins?: BirdSkinId[],
  unlockedMaps?: MapId[],
): Promise<UserProfile> {
  const safeDelta = clampInt(coinsEarned, MAX_PLAUSIBLE_COINS);
  const baseCoins = clampInt(profile.totalCoins, MAX_PLAUSIBLE_COINS);
  const nextTotalCoins = clampInt(baseCoins + safeDelta, MAX_PLAUSIBLE_COINS);
  const mergedAdventure = mergeAdventureStates(nextAdventure, profile.adventure);
  const safeBaseSkins = sanitizeUnlockedSkins(profile.unlockedSkins);
  const nextUnlockedSkins = unlockedSkins
    ? sanitizeUnlockedSkins([...safeBaseSkins, ...unlockedSkins])
    : safeBaseSkins;
  const safeBaseMaps = sanitizeUnlockedMaps(profile.unlockedMaps);
  const nextUnlockedMaps = unlockedMaps
    ? sanitizeUnlockedMaps([...safeBaseMaps, ...unlockedMaps])
    : safeBaseMaps;

  const payload: Record<string, unknown> = {
    totalCoins: nextTotalCoins,
    updatedAt: serverTimestamp(),
  };
  if (isValidAdventureDoc(mergedAdventure)) {
    payload.adventure = mergedAdventure;
  }
  if (nextUnlockedSkins.length > safeBaseSkins.length) {
    payload.unlockedSkins = nextUnlockedSkins;
  }
  if (nextUnlockedMaps.length > (profile.unlockedMaps?.length ?? 0)) {
    payload.unlockedMaps = nextUnlockedMaps;
  }

  const candidateProfile: UserProfile = {
    ...profile,
    totalCoins: nextTotalCoins,
    unlockedSkins: nextUnlockedSkins,
    unlockedMaps: nextUnlockedMaps,
    adventure: mergedAdventure,
  };
  return updateUserProfileWithRepair(
    user,
    profile,
    payload,
    candidateProfile,
    'adventureSync',
  );
}

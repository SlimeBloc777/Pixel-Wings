import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  Award,
  Clock,
  Coins,
  Compass,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Home,
  Magnet,
  MapPin,
  Palette,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Star,
  Swords,
  Target,
  Trophy,
  Wifi,
  X,
} from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { AdventureModal } from './components/AdventureModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { LanModal } from './components/LanModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { MedalBadge } from './components/MedalBadge';
import { ModsModal } from './components/ModsModal';
import { PartyModeModal, type PartyOnlineConfig } from './components/PartyModeModal';
import { SettingsModal } from './components/SettingsModal';
import { SkinSelector } from './components/SkinSelector';
import { ToastStack } from './components/ToastStack';
import { auth, googleProvider, testConnection } from './firebase';
import {
  ACHIEVEMENTS,
  evaluateNewAchievements,
  getUnlockedAchievementSkins,
} from './game/achievements';
import {
  ADVENTURE_TOTAL_LEVELS,
  ADVENTURE_UNLOCKED_ONLY_MAPS,
  ADVENTURE_WORLD_COUNT,
  getAdventureLevel,
  getAdventureUnlockedMaps,
  getAdventureUnlockedSkins,
  getDefeatedBossCount,
  getTotalAdventureStars,
  getUnlockedAdventureLevelIndices,
  mergeAdventureStates,
  recordAdventureClear,
  recordBossClear,
  recordBossRushBest,
} from './game/adventure';
import { getBossDef } from './game/bosses';
import { arcadeAudio } from './game/audio';
import {
  APP_VERSION,
  BIRD_SKINS,
  BUG_REPORT_URL,
  GAME_MAPS,
  isChristmasEventActive,
  MAGNET_DURATION,
  SLOWMO_DURATION,
  UPDATE_SPLASH_TEXT,
} from './game/constants';
import {
  applyQuestProgress,
  claimBonusChest,
  claimQuestReward,
  countClaimableDailyRewards,
  ensureDailyQuestsForToday,
  getLocalDateKey,
  getUnlockedQuestSkins,
  mergeDailyQuestStates,
  type QuestProgressDelta,
} from './game/dailyQuests';
import { PixelWingEngine } from './game/engine';
import {
  activateFocusedElement,
  clearGamepadFocus,
  moveSpatialFocus,
  startGamepadPolling,
  type ControllerAction,
} from './game/gamepad';
import { TRANSLATIONS } from './game/i18n';
import {
  ARENA_MAX_LIVES,
  ARENA_MAX_PLAYERS,
  BATTLE_MAX_LIVES,
  assignArenaTeams,
  computeMultiplayerStandings,
  createBotPlayers,
  initBotRuntimes,
  stepBotFlight,
  type BotRuntimeState,
  type PartyMinigameId,
  type PartyPacket,
} from './game/multiplayer';
import {
  getActiveModMap,
  getActiveModSkin,
  getEnabledModMaps,
  getEnabledModSkins,
  getEffectivePhysicsMultipliers,
  hasActivePhysicsMods,
  loadModStore,
  MAX_MODS,
  saveModStore,
  validateAndParseModJson,
  type ModPack,
  type ModStoreState,
} from './game/mods';
import {
  exportBackupJson,
  loadLocalSave,
  loadPendingCloudSync,
  parseAndMergeBackupJson,
  saveLocalSave,
  savePendingCloudSync,
} from './game/storage';
import type {
  AchievementId,
  AchievementStats,
  ArenaTeam,
  AuthStage,
  BirdSkinId,
  BotDifficulty,
  DailyQuestId,
  GameResult,
  GraphicsSettings,
  HudSnapshot,
  LanPlayerState,
  LanRoomSnapshot,
  LanTransportMode,
  LanguageId,
  LeaderboardEntry,
  LocalSaveData,
  MapId,
  MultiplayerMode,
  PowerUpType,
  ToastItem,
  UserProfile,
  ViewMode,
} from './game/types';
import { mapAuthError } from './services/authErrorMapper';
import { PixelWingLanClient } from './services/lanService';
import { PixelWingP2PClient, type P2PTransportKind } from './services/p2pService';
import {
  fetchGlobalLeaderboard,
  fetchUserProfile,
  recordRunToCloud,
  sanitizeDisplayName,
  syncAdventureResultToCloud,
  formatFirestoreSyncError,
  syncQuestClaimToCloud,
  syncUserOnSignIn,
  updatePlayerPreferences,
} from './services/leaderboardService';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  score: 0,
  pipesCleared: 0,
  coins: 0,
  coinStreak: 0,
  speedLevel: 1,
  timePhase: 'day',
  activePowerUps: {
    shield: false,
    shieldCharges: 0,
    shieldKind: 'none',
    magnetTime: 0,
    magnetDuration: MAGNET_DURATION,
    slowmoTime: 0,
    slowmoDuration: SLOWMO_DURATION,
  },
};

function getNewlyUnlockedSkins(
  current: BirdSkinId[],
  totalCoins: number,
  allowSeasonal: boolean,
  questUnlocked: BirdSkinId[] = [],
  adventureUnlocked: BirdSkinId[] = [],
  achievementUnlocked: BirdSkinId[] = [],
): BirdSkinId[] {
  const next = new Set<BirdSkinId>([
    'classic',
    ...current,
    ...questUnlocked,
    ...adventureUnlocked,
    ...achievementUnlocked,
  ]);
  for (const skin of BIRD_SKINS) {
    if (
      skin.exclusiveSource === 'quests' ||
      skin.exclusiveSource === 'adventure' ||
      skin.exclusiveSource === 'boss_rush' ||
      skin.exclusiveSource === 'achievement'
    ) {
      continue;
    }
    if (skin.seasonal && !allowSeasonal) continue;
    if (totalCoins >= skin.cost) next.add(skin.id);
  }
  return Array.from(next).slice(0, 21);
}

function getNewlyUnlockedMaps(
  current: MapId[],
  totalCoins: number,
  adventureUnlocked: MapId[] = [],
): MapId[] {
  const next = new Set<MapId>(['default', ...current, ...adventureUnlocked]);
  for (const map of GAME_MAPS) {
    if (ADVENTURE_UNLOCKED_ONLY_MAPS.has(map.id)) continue;
    if (totalCoins >= map.cost) next.add(map.id);
  }
  return Array.from(next).slice(0, 10);
}

const GITHUB_RELEASE_URL = 'https://github.com/SlimeBloc777/pixel-wing-game/releases';
const UPDATE_DISMISS_KEY = 'pixel_wing_dismissed_update_tag';

interface AndroidUpdatePayload {
  tag: string;
  version: string;
  htmlUrl: string;
  apkUrl?: string;
}

interface PixelWingAndroidBridge {
  isAndroidApp?: () => boolean;
  getAppVersion?: () => string;
  openExternalUrl?: (url: string) => void;
  setHapticsEnabled?: (enabled: boolean) => void;
  setTargetRefreshRate?: (fps: number) => void;
  checkForUpdates?: () => void;
  downloadAndInstallUpdate?: (apkUrl: string, tag: string) => boolean;
  shareModJson?: (filename: string, json: string) => boolean;
  haptic?: (kind: string) => void;
}

function getPixelWingAndroidBridge(): PixelWingAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { PixelWingAndroid?: PixelWingAndroidBridge }).PixelWingAndroid;
  if (bridge && typeof bridge.isAndroidApp === 'function' && bridge.isAndroidApp()) {
    return bridge;
  }
  return null;
}

function isSafeGithubReleaseUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return (
      host === 'github.com' ||
      host === 'objects.githubusercontent.com' ||
      host === 'github-releases.githubusercontent.com'
    );
  } catch {
    return false;
  }
}

function detectBugReportPlatform(): 'Android' | 'iOS/Safari' | 'Web' {
  if (getPixelWingAndroidBridge()) return 'Android';
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
    if (isIOS || isSafari) return 'iOS/Safari';
  }
  return 'Web';
}

function buildBugReportUrl(version: string, platform: string, lastActiveMode: string): string {
  const params = new URLSearchParams({
    title: `[Bug] Error en ${lastActiveMode} (v${version} - ${platform})`,
    body: [
      '### Descripción del error',
      'Describe qué ocurrió y cómo reproducirlo.',
      '',
      '### Información automática',
      `- **Versión:** ${version}`,
      `- **Plataforma:** ${platform}`,
      `- **Último modo/pantalla (lastActiveMode):** ${lastActiveMode}`,
    ].join('\n'),
  });
  return `${BUG_REPORT_URL}?${params.toString()}`;
}

function PixelWingApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelWingEngine | null>(null);
  const [isAndroidRuntime] = useState<boolean>(() => Boolean(getPixelWingAndroidBridge()));
  const [updateInfo, setUpdateInfo] = useState<AndroidUpdatePayload | null>(null);
  const [updateDismissedTag, setUpdateDismissedTag] = useState<string>(() => {
    try {
      return window.localStorage.getItem(UPDATE_DISMISS_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);

  const [christmasActive] = useState<boolean>(() => isChristmasEventActive());
  const [localSave, setLocalSave] = useState<LocalSaveData>(() => loadLocalSave());
  const [modStore, setModStore] = useState<ModStoreState>(() => loadModStore());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [syncMessageKey, setSyncMessageKey] = useState<
    | 'none'
    | 'saving'
    | 'published'
    | 'savedAccount'
    | 'localFallback'
    | 'signInPrompt'
    | 'modsLocalOnly'
  >('none');

  // Auth & Firestore state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authStage, setAuthStage] = useState<AuthStage>('guest');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [pendingCloudSync, setPendingCloudSync] = useState<boolean>(() => loadPendingCloudSync());
  const pendingCloudSyncRef = useRef(pendingCloudSync);
  useEffect(() => {
    pendingCloudSyncRef.current = pendingCloudSync;
    savePendingCloudSync(pendingCloudSync);
  }, [pendingCloudSync]);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbError, setLbError] = useState<string | null>(null);

  // Modals (accessible from TITLE_MENU, PAUSED & GAME_OVER)
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'leaderboard'
    | 'skins'
    | 'settings'
    | 'mods'
    | 'achievements'
    | 'lan'
    | 'quests'
    | 'adventure'
    | 'party'
  >('none');
  const [lastActiveMode, setLastActiveMode] = useState<string>('title');
  const [activeAdventureWorld, setActiveAdventureWorld] = useState<number>(1);
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());

  // Notifications & live record banner
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [newBestBanner, setNewBestBanner] = useState(false);
  const newBestTimerRef = useRef<number | null>(null);

  // Multijugador state (rooms + modes + bots + experimental Online P2P)
  const lanRef = useRef<PixelWingLanClient | null>(null);
  const p2pRef = useRef<PixelWingP2PClient | null>(null);
  const activeRoomSourceRef = useRef<'lan' | 'p2p' | null>(null);
  const [activeRoomSource, setActiveRoomSource] = useState<'lan' | 'p2p' | null>(null);
  const [mpChannel, setMpChannel] = useState<'local' | 'online_p2p'>('local');
  const [p2pStatus, setP2pStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [p2pTransport, setP2pTransport] = useState<P2PTransportKind>('idle');
  const [lanMode, setLanMode] = useState<LanTransportMode>('ws');
  const [lanRoom, setLanRoom] = useState<LanRoomSnapshot | null>(null);
  const [lanSelfId, setLanSelfId] = useState<string | null>(null);
  const [lanLocalIps, setLanLocalIps] = useState<string[]>([]);
  const [lanError, setLanError] = useState<string | null>(null);
  const [lanBusy, setLanBusy] = useState(false);
  const lanBusyTimerRef = useRef<number | null>(null);

  const [mpMode, setMpMode] = useState<MultiplayerMode>('classic');
  const [raceRandom, setRaceRandom] = useState<boolean>(true);
  const [raceLevelIndex, setRaceLevelIndex] = useState<number | null>(null);
  const [botCount, setBotCount] = useState<number>(3);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('normal');
  const [localBotMatchActive, setLocalBotMatchActive] = useState(false);
  const [localBotMode, setLocalBotMode] = useState<MultiplayerMode>('classic');
  const [localBotPlayers, setLocalBotPlayers] = useState<LanPlayerState[]>([]);
  const [localBotHumanAlias, setLocalBotHumanAlias] = useState<string>('Player');
  const localBotRuntimesRef = useRef<BotRuntimeState[]>([]);
  const localBotTimerRef = useRef<number | null>(null);
  const localBotElapsedRef = useRef<number>(0);

  const [partySessionOpen, setPartySessionOpen] = useState(false);
  const [activePartyRun, setActivePartyRun] = useState<PartyMinigameId | null>(null);
  const activePartyRunRef = useRef<PartyMinigameId | null>(null);
  const [partyExternalResult, setPartyExternalResult] = useState<{
    variant: PartyMinigameId;
    score: number;
    won?: boolean;
    seq: number;
  } | null>(null);
  const partyResultSeqRef = useRef(0);
  const [partyP2PPacket, setPartyP2PPacket] = useState<{
    packet: PartyPacket;
    fromPeerId: string;
    seq: number;
  } | null>(null);
  const partyP2PSeqRef = useRef(0);
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth > window.innerHeight && window.innerWidth >= 560
      : false,
  );

  useEffect(() => {
    const updateOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight && window.innerWidth >= 560);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  const localSaveRef = useRef(localSave);
  const authUserRef = useRef(authUser);
  const userProfileRef = useRef(userProfile);
  const lanRoomRef = useRef(lanRoom);
  const lanSelfIdRef = useRef(lanSelfId);
  const mpModeRef = useRef(mpMode);
  const raceRandomRef = useRef(raceRandom);
  const raceLevelIndexRef = useRef(raceLevelIndex);
  const localBotMatchActiveRef = useRef(localBotMatchActive);
  const localBotModeRef = useRef(localBotMode);
  const hudScoreRef = useRef(hud.score);
  const hudGameStateRef = useRef(hud.gameState);

  useEffect(() => {
    activePartyRunRef.current = activePartyRun;
  }, [activePartyRun]);

  useEffect(() => {
    localSaveRef.current = localSave;
  }, [localSave]);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    userProfileRef.current = userProfile;
  }, [userProfile]);

  useEffect(() => {
    lanRoomRef.current = lanRoom;
  }, [lanRoom]);

  useEffect(() => {
    lanSelfIdRef.current = lanSelfId;
  }, [lanSelfId]);

  useEffect(() => {
    mpModeRef.current = mpMode;
  }, [mpMode]);

  useEffect(() => {
    raceRandomRef.current = raceRandom;
  }, [raceRandom]);

  useEffect(() => {
    raceLevelIndexRef.current = raceLevelIndex;
  }, [raceLevelIndex]);

  useEffect(() => {
    localBotMatchActiveRef.current = localBotMatchActive;
  }, [localBotMatchActive]);

  useEffect(() => {
    localBotModeRef.current = localBotMode;
  }, [localBotMode]);

  const modStoreRef = useRef(modStore);
  useEffect(() => {
    modStoreRef.current = modStore;
    saveModStore(modStore);
  }, [modStore]);

  const activeModalRef = useRef(activeModal);
  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  // Android APK native hooks: Back button, pause-on-background, haptics/Hz sync, and GitHub release updates
  useEffect(() => {
    const w = window as unknown as {
      __PIXEL_WING_HANDLE_BACK__?: () => string;
      __PIXEL_WING_ON_PAUSE__?: () => void;
      __PIXEL_WING_ON_UPDATE__?: (json: string) => void;
      __PIXEL_WING_ON_UPDATE_STATUS__?: (msg: string) => void;
    };
    w.__PIXEL_WING_HANDLE_BACK__ = () => {
      if (activeModalRef.current !== 'none') {
        setActiveModal('none');
        return 'HANDLED';
      }
      const eng = engineRef.current;
      if (eng?.getState() === 'PLAYING') {
        eng.togglePause();
        return 'HANDLED';
      }
      if (eng?.getState() === 'READY') {
        eng.enterTitleMenu();
        return 'HANDLED';
      }
      return 'EXIT';
    };
    w.__PIXEL_WING_ON_PAUSE__ = () => {
      const eng = engineRef.current;
      if (eng?.getState() === 'PLAYING') {
        eng.togglePause();
      }
    };
    w.__PIXEL_WING_ON_UPDATE__ = (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AndroidUpdatePayload>;
        if (!parsed.tag || !parsed.version) return;
        const safeHtml = isSafeGithubReleaseUrl(parsed.htmlUrl)
          ? parsed.htmlUrl!
          : GITHUB_RELEASE_URL;
        const safeApk = isSafeGithubReleaseUrl(parsed.apkUrl) ? parsed.apkUrl : undefined;
        setUpdateInfo({
          tag: String(parsed.tag).slice(0, 48),
          version: String(parsed.version).slice(0, 32),
          htmlUrl: safeHtml,
          apkUrl: safeApk,
        });
      } catch {
        // Ignore malformed update payloads
      }
    };
    w.__PIXEL_WING_ON_UPDATE_STATUS__ = (msg: string) => {
      if (typeof msg === 'string' && msg.trim()) {
        setUpdateStatusMsg(msg.trim().slice(0, 140));
      }
    };

    const bridge = getPixelWingAndroidBridge();
    if (bridge) {
      try {
        bridge.setHapticsEnabled?.(localSaveRef.current.graphics.haptics !== false);
        const cap = localSaveRef.current.graphics.fpsCap;
        bridge.setTargetRefreshRate?.(cap === 'auto' ? 0 : Number(cap) || 0);
        bridge.checkForUpdates?.();
      } catch {
        // ignore native bridge failures
      }
    }
    return () => {
      delete w.__PIXEL_WING_HANDLE_BACK__;
      delete w.__PIXEL_WING_ON_PAUSE__;
      delete w.__PIXEL_WING_ON_UPDATE__;
      delete w.__PIXEL_WING_ON_UPDATE_STATUS__;
    };
  }, []);

  useEffect(() => {
    const bridge = getPixelWingAndroidBridge();
    if (!bridge) return;
    try {
      bridge.setHapticsEnabled?.(localSave.graphics.haptics !== false);
      bridge.setTargetRefreshRate?.(
        localSave.graphics.fpsCap === 'auto' ? 0 : Number(localSave.graphics.fpsCap) || 0,
      );
    } catch {
      // ignore
    }
  }, [localSave.graphics.haptics, localSave.graphics.fpsCap]);

  useEffect(() => {
    hudScoreRef.current = hud.score;
  }, [hud.score]);

  useEffect(() => {
    hudGameStateRef.current = hud.gameState;
  }, [hud.gameState]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const updateAchievementsAndSave = useCallback(
    (
      mutator: (prev: LocalSaveData) => {
        save: LocalSaveData;
        statsPatch?: Partial<AchievementStats>;
      },
    ) => {
      const prev = localSaveRef.current;
      const { save: draft } = mutator(prev);
      const profile = userProfileRef.current;
      const bestScore = Math.max(draft.bestScore, profile?.bestScore ?? 0);
      const totalCoins = Math.max(draft.totalCoins, profile?.totalCoins ?? 0);
      const gamesPlayed = Math.max(draft.gamesPlayed, profile?.gamesPlayed ?? 0);
      const questSkins = getUnlockedQuestSkins(draft.dailyQuests);
      const mergedAdv = mergeAdventureStates(draft.adventure, profile?.adventure);
      const advSkins = getAdventureUnlockedSkins(mergedAdv);
      const advMaps = getAdventureUnlockedMaps(mergedAdv);
      const achSkinsBefore = getUnlockedAchievementSkins(draft.unlockedAchievements, mergedAdv);
      const unlockedSkinsBefore = getNewlyUnlockedSkins(
        [...draft.unlockedSkins, ...(profile?.unlockedSkins ?? [])],
        totalCoins,
        christmasActive,
        questSkins,
        advSkins,
        achSkinsBefore,
      );
      const unlockedMaps = getNewlyUnlockedMaps(
        [...draft.unlockedMaps, ...(profile?.unlockedMaps ?? [])],
        totalCoins,
        advMaps,
      );
      const newly = evaluateNewAchievements(draft.unlockedAchievements, {
        bestScore,
        totalCoins,
        gamesPlayed,
        unlockedSkins: unlockedSkinsBefore,
        stats: draft.achievementStats,
        christmasActive,
        adventure: mergedAdv,
        unlockedAchievements: draft.unlockedAchievements,
      });
      const finalUnlocked: AchievementId[] =
        newly.length > 0
          ? Array.from(new Set<AchievementId>([...draft.unlockedAchievements, ...newly]))
          : draft.unlockedAchievements;
      const achSkinsAfter = getUnlockedAchievementSkins(finalUnlocked, mergedAdv);
      const unlockedSkins = getNewlyUnlockedSkins(
        unlockedSkinsBefore,
        totalCoins,
        christmasActive,
        questSkins,
        advSkins,
        achSkinsAfter,
      );
      const finalSave: LocalSaveData = {
        ...draft,
        unlockedSkins,
        unlockedMaps,
        unlockedAchievements: finalUnlocked,
      };
      localSaveRef.current = finalSave;
      setLocalSave(finalSave);
      saveLocalSave(finalSave);

      if (newly.length > 0) {
        const dict = TRANSLATIONS[finalSave.language];
        const unlockedMaster = newly.includes('all_achievements');
        if (unlockedMaster) {
          arcadeAudio.newRecord();
        } else {
          arcadeAudio.achievement();
        }
        for (const id of newly) {
          pushToast({
            kind: 'achievement',
            title: id === 'all_achievements' ? dict.achMasterToast : dict.achUnlockedToast,
            subtitle: dict.achNames[id].title,
          });
        }
      }
      return finalSave;
    },
    [christmasActive, pushToast],
  );

  const notifyQuestEvents = useCallback(
    (
      newlyCompletedIds: DailyQuestId[],
      newlyUnlockedSkins: BirdSkinId[],
      lang: LanguageId,
    ) => {
      if (newlyCompletedIds.length === 0 && newlyUnlockedSkins.length === 0) return;
      arcadeAudio.achievement();
      const dict = TRANSLATIONS[lang];
      for (const qId of newlyCompletedIds) {
        pushToast({
          kind: 'quest',
          title: dict.questsToastDone,
          subtitle: dict.questNames[qId].title,
        });
      }
      for (const skinId of newlyUnlockedSkins) {
        pushToast({
          kind: 'quest',
          title: dict.questsToastSkin(dict.skinNames[skinId]),
          subtitle: dict.questsSkinUnlocked,
        });
      }
    },
    [pushToast],
  );

  const effectiveDailyQuests = mergeDailyQuestStates(
    ensureDailyQuestsForToday(localSave.dailyQuests, todayKey),
    userProfile?.dailyQuests,
    todayKey,
  );
  const claimableQuestCount = countClaimableDailyRewards(effectiveDailyQuests);

  const effectiveAdventure = mergeAdventureStates(localSave.adventure, userProfile?.adventure);
  const totalAdventureStars = getTotalAdventureStars(effectiveAdventure);
  const unlockedRaceLevels = Array.from({ length: ADVENTURE_TOTAL_LEVELS }, (_, idx) => {
    const def = getAdventureLevel(idx);
    return { index: idx, world: def.world, stage: def.stage };
  });
  const effectiveBestScore = userProfile
    ? Math.max(userProfile.bestScore, localSave.bestScore)
    : localSave.bestScore;
  const effectiveTotalCoins = userProfile
    ? Math.max(userProfile.totalCoins, localSave.totalCoins)
    : localSave.totalCoins;
  const effectiveGamesPlayed = userProfile
    ? Math.max(userProfile.gamesPlayed, localSave.gamesPlayed)
    : localSave.gamesPlayed;
  const effectiveUnlockedSkins = getNewlyUnlockedSkins(
    [...localSave.unlockedSkins, ...(userProfile?.unlockedSkins ?? [])],
    effectiveTotalCoins,
    christmasActive,
    getUnlockedQuestSkins(effectiveDailyQuests),
    getAdventureUnlockedSkins(effectiveAdventure),
    getUnlockedAchievementSkins(localSave.unlockedAchievements, effectiveAdventure),
  );
  const effectiveSelectedSkin: BirdSkinId = effectiveUnlockedSkins.includes(localSave.selectedSkin)
    ? localSave.selectedSkin
    : 'classic';
  const effectiveUnlockedMaps = getNewlyUnlockedMaps(
    [...localSave.unlockedMaps, ...(userProfile?.unlockedMaps ?? [])],
    effectiveTotalCoins,
    getAdventureUnlockedMaps(effectiveAdventure),
  );
  const rawSelectedMap = localSave.selectedMap;
  const effectiveSelectedMap: MapId = effectiveUnlockedMaps.includes(rawSelectedMap)
    ? rawSelectedMap
    : 'default';
  const effectiveMuted = localSave.soundMuted;
  const viewMode: ViewMode = localSave.viewMode;
  const language: LanguageId = localSave.language;
  const graphics: GraphicsSettings = localSave.graphics;
  const t = TRANSLATIONS[language];

  const syncMessage =
    syncMessageKey === 'saving'
      ? t.syncSaving
      : syncMessageKey === 'published'
        ? t.syncPublished
        : syncMessageKey === 'savedAccount'
          ? t.syncSavedAccount
          : syncMessageKey === 'localFallback'
            ? t.syncLocalFallback
            : syncMessageKey === 'signInPrompt'
              ? t.syncSignInPrompt
              : syncMessageKey === 'modsLocalOnly'
                ? t.modsRankingPausedNote
                : '';

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    setLbError(null);
    try {
      const items = await fetchGlobalLeaderboard();
      setLeaderboard(items);

      const uid = authUserRef.current?.uid ?? null;
      if (uid) {
        const idx = items.findIndex((entry) => entry.uid === uid);
        const newRank = idx >= 0 ? idx + 1 : null;
        const prevRank = localSaveRef.current.lastKnownRank;
        if (newRank !== null && newRank !== prevRank) {
          const dict = TRANSLATIONS[localSaveRef.current.language];
          if (prevRank !== null && newRank < prevRank) {
            arcadeAudio.rankUp();
            pushToast({
              kind: 'rankUp',
              title: dict.rankUpToast(newRank, prevRank - newRank),
            });
          } else if (prevRank === null) {
            arcadeAudio.rankUp();
            pushToast({
              kind: 'rankUp',
              title: dict.rankEnteredToast(newRank),
            });
          }
          const updated: LocalSaveData = { ...localSaveRef.current, lastKnownRank: newRank };
          localSaveRef.current = updated;
          setLocalSave(updated);
          saveLocalSave(updated);
        }
      }
    } catch {
      setLbError(TRANSLATIONS[localSaveRef.current.language].lbError);
    } finally {
      setLbLoading(false);
    }
  }, [pushToast]);

  // Test connection + preload leaderboard
  useEffect(() => {
    testConnection().catch(() => {});
    loadLeaderboard();
  }, [loadLeaderboard]);

  // Countdown timer for email verification resend button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setTimeout(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [resendCooldown]);

  // Detect local midnight rollover cleanly even if the tab stays open
  useEffect(() => {
    const id = window.setInterval(() => {
      const k = getLocalDateKey();
      setTodayKey((prev) => (prev === k ? prev : k));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const applySyncedProfile = useCallback(
    (profile: UserProfile) => {
      setUserProfile(profile);
      setAuthStage('signed_in');
      arcadeAudio.setMuted(profile.soundMuted);
      setLocalSave((prev) => {
        const mergedQuests = mergeDailyQuestStates(prev.dailyQuests, profile.dailyQuests);
        const mergedAdv = mergeAdventureStates(prev.adventure, profile.adventure);
        const nextTotalCoins = Math.max(prev.totalCoins, profile.totalCoins);
        const nextUnlockedSkins = getNewlyUnlockedSkins(
          [...prev.unlockedSkins, ...profile.unlockedSkins],
          nextTotalCoins,
          christmasActive,
          getUnlockedQuestSkins(mergedQuests),
          getAdventureUnlockedSkins(mergedAdv),
          getUnlockedAchievementSkins(prev.unlockedAchievements, mergedAdv),
        );
        const nextUnlockedMaps = getNewlyUnlockedMaps(
          [...prev.unlockedMaps, ...(profile.unlockedMaps ?? [])],
          nextTotalCoins,
          getAdventureUnlockedMaps(mergedAdv),
        );
        // Preserve player's local skin/map choice if already unlocked (prevents stale read-only cloud reverting it).
        const keepLocalSkin =
          pendingCloudSyncRef.current || nextUnlockedSkins.includes(prev.selectedSkin);
        const keepLocalMap =
          pendingCloudSyncRef.current || nextUnlockedMaps.includes(prev.selectedMap);
        const updated: LocalSaveData = {
          ...prev,
          bestScore: Math.max(prev.bestScore, profile.bestScore),
          totalCoins: nextTotalCoins,
          gamesPlayed: Math.max(prev.gamesPlayed, profile.gamesPlayed),
          unlockedSkins: nextUnlockedSkins,
          selectedSkin: keepLocalSkin
            ? nextUnlockedSkins.includes(prev.selectedSkin)
              ? prev.selectedSkin
              : 'classic'
            : nextUnlockedSkins.includes(profile.selectedSkin)
              ? profile.selectedSkin
              : 'classic',
          unlockedMaps: nextUnlockedMaps,
          selectedMap: keepLocalMap
            ? nextUnlockedMaps.includes(prev.selectedMap)
              ? prev.selectedMap
              : 'default'
            : profile.selectedMap && nextUnlockedMaps.includes(profile.selectedMap)
              ? profile.selectedMap
              : prev.selectedMap,
          soundMuted: prev.soundMuted,
          dailyQuests: mergedQuests,
          adventure: mergedAdv,
        };
        localSaveRef.current = updated;
        saveLocalSave(updated);
        return updated;
      });
      loadLeaderboard();
    },
    [christmasActive, loadLeaderboard],
  );

  const syncInFlightRef = useRef<string | null>(null);
  const lastResolvedSyncRef = useRef<{ uid: string; at: number } | null>(null);

  const resolveSignedInUser = useCallback(
    async (user: User) => {
      const now = Date.now();
      if (syncInFlightRef.current === user.uid) return;
      if (
        lastResolvedSyncRef.current &&
        lastResolvedSyncRef.current.uid === user.uid &&
        now - lastResolvedSyncRef.current.at < 4000
      ) {
        return;
      }
      syncInFlightRef.current = user.uid;
      lastResolvedSyncRef.current = { uid: user.uid, at: now };
      try {
        const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
        if (!user.emailVerified) {
          setUserProfile(null);
          setAuthStage('verify_email');
          return;
        }
        if (isPasswordUser) {
          const existing = await fetchUserProfile(user.uid);
          if (!existing) {
            setUserProfile(null);
            setAuthStage('choose_name');
            return;
          }
        }
        const { profile, syncError } = await syncUserOnSignIn(user, localSaveRef.current);
        const lang = localSaveRef.current.language;
        setCloudSyncError(
          syncError ? formatFirestoreSyncError(syncError, lang, TRANSLATIONS[lang].authSyncError) : null,
        );
        setPendingCloudSync(Boolean(syncError));
        applySyncedProfile(profile);
        setAuthError(null);
      } finally {
        syncInFlightRef.current = null;
      }
    },
    [applySyncedProfile],
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        lastResolvedSyncRef.current = null;
        setUserProfile(null);
        setCloudSyncError(null);
        setAuthStage('guest');
        return;
      }
      try {
        await resolveSignedInUser(user);
      } catch (err) {
        console.error('Failed to sync profile:', err);
        const lang = localSaveRef.current.language;
        setAuthError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
      }
    });
    return () => unsub();
  }, [resolveSignedInUser]);

  // Listen for native Android Credential Manager Google Sign-In callback
  useEffect(() => {
    const w = window as unknown as {
      __PIXEL_WING_AUTH_EVENT__?: (raw: string) => void;
    };
    w.__PIXEL_WING_AUTH_EVENT__ = async (raw: string) => {
      const lang = localSaveRef.current.language;
      const tr = TRANSLATIONS[lang];
      try {
        const msg = JSON.parse(raw) as { ok?: boolean; idToken?: string; code?: string };
        if (!msg.ok || !msg.idToken) {
          if (msg.code === 'CANCELLED') {
            setAuthError(tr.authErrGoogleCancelled);
          } else if (msg.code === 'CONFIG_ERROR' || msg.code === 'NO_CREDENTIAL') {
            setAuthError(tr.authErrGoogleAndroidNotReady);
          } else {
            setAuthError(tr.authSignInError);
          }
          setAuthLoading(false);
          return;
        }
        const credential = GoogleAuthProvider.credential(msg.idToken);
        const credResult = await signInWithCredential(auth, credential);
        if (credResult.user) {
          await resolveSignedInUser(credResult.user);
        }
        arcadeAudio.click();
      } catch (err) {
        setAuthError(formatFirestoreSyncError(err, lang, tr.authSyncError));
      } finally {
        setAuthLoading(false);
      }
    };
    return () => {
      delete w.__PIXEL_WING_AUTH_EVENT__;
    };
  }, [resolveSignedInUser]);

  useEffect(() => {
    arcadeAudio.setMuted(effectiveMuted);
  }, [effectiveMuted]);

  const handleGameOver = useCallback(
    async (result: GameResult) => {
      if (result.partyMinigame || activePartyRunRef.current) {
        const mg = result.partyMinigame ?? {
          variant: activePartyRunRef.current!,
          score: result.score,
        };
        if (localBotTimerRef.current !== null) {
          window.clearInterval(localBotTimerRef.current);
          localBotTimerRef.current = null;
        }
        setLocalBotMatchActive(false);
        setLocalBotPlayers([]);
        localBotRuntimesRef.current = [];
        engineRef.current?.clearPartyMinigame();
        engineRef.current?.setMultiplayerMode('classic');
        engineRef.current?.syncRivalsList([], null);
        engineRef.current?.enterTitleMenu();
        setActivePartyRun(null);
        activePartyRunRef.current = null;
        partyResultSeqRef.current += 1;
        setPartyExternalResult({
          variant: mg.variant,
          score: mg.score,
          won: mg.won,
          seq: partyResultSeqRef.current,
        });
        setPartySessionOpen(true);
        setActiveModal('party');
        return;
      }
      if (result.boss) {
        const b = result.boss;
        const dict = TRANSLATIONS[localSaveRef.current.language];
        const bossDef = getBossDef(b.world);
        let bonusCoins = result.coins;
        let nextAdvState = mergeAdventureStates(
          localSaveRef.current.adventure,
          userProfileRef.current?.adventure,
        );
        let unlockedRushNow = false;

        if (b.isBossRush) {
          bonusCoins += b.bossesDefeated * 30 + (b.victory ? 120 : 0);
          nextAdvState = recordBossRushBest(nextAdvState, b.bossesDefeated);
        } else if (b.victory && b.starsEarned > 0) {
          const hadAnyBoss = (nextAdvState.bossStars ?? '').split('').some((ch) => ch !== '0');
          const rec = recordBossClear(nextAdvState, b.world, b.starsEarned);
          nextAdvState = rec.nextState;
          bonusCoins += rec.isFirstClear ? bossDef.rewardCoins : Math.round(bossDef.rewardCoins * 0.35);
          if (!hadAnyBoss) unlockedRushNow = true;
        }

        const enrichedBossResult: GameResult = {
          ...result,
          boss: {
            ...b,
            bonusCoins,
          },
        };
        setLastResult(enrichedBossResult);

        const updatedLocalSave = updateAchievementsAndSave((prevLocal) => {
          const nextCoinsLocal = prevLocal.totalCoins + bonusCoins;
          const nextGamesLocal = prevLocal.gamesPlayed + 1;
          const defeatedCount = getDefeatedBossCount(nextAdvState);
          const prevStats = prevLocal.achievementStats;
          return {
            save: {
              ...prevLocal,
              totalCoins: nextCoinsLocal,
              gamesPlayed: nextGamesLocal,
              adventure: nextAdvState,
              achievementStats: {
                ...prevStats,
                bossesDefeated: Math.max(prevStats.bossesDefeated, defeatedCount),
                bossRushBest: Math.max(prevStats.bossRushBest, nextAdvState.bossRushBest ?? 0),
              },
            },
          };
        });

        if (unlockedRushNow) {
          arcadeAudio.newRecord();
          pushToast({
            kind: 'adventure',
            title: dict.bossRushTitle,
            subtitle: dict.bossVictoryTitle,
          });
        }

        const user = authUserRef.current;
        const profile = userProfileRef.current;
        if (user && profile) {
          setSyncMessageKey('saving');
          try {
            const updatedProfile = await syncAdventureResultToCloud(
              user,
              profile,
              nextAdvState,
              bonusCoins,
              updatedLocalSave.unlockedSkins,
              updatedLocalSave.unlockedMaps,
            );
            setUserProfile(updatedProfile);
            setCloudSyncError(null);
            setPendingCloudSync(false);
            setSyncMessageKey('savedAccount');
          } catch (err) {
            console.error('Error syncing boss result:', err);
            const lang = localSaveRef.current.language;
            setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
            setPendingCloudSync(true);
            setSyncMessageKey('localFallback');
          }
        } else {
          setSyncMessageKey('signInPrompt');
        }
        return;
      }

      if (result.adventure) {
        const adv = result.adventure;
        const dict = TRANSLATIONS[localSaveRef.current.language];
        const lvl = getAdventureLevel(adv.levelIndex);
        let bonusCoins = result.coins;
        let nextAdvState = mergeAdventureStates(
          localSaveRef.current.adventure,
          userProfileRef.current?.adventure,
        );
        let unlockedSkin: BirdSkinId | null = null;
        let unlockedMap: MapId | null = null;

        if (adv.cleared && adv.starsEarned > 0) {
          const rec = recordAdventureClear(nextAdvState, adv.levelIndex, adv.starsEarned);
          nextAdvState = rec.nextState;
          unlockedSkin = rec.unlockedSkin;
          unlockedMap = rec.unlockedMap;
          bonusCoins += rec.isFirstClear ? lvl.rewardCoins : Math.round(lvl.rewardCoins * 0.25);
          if (rec.newlyEarnedThreeStars) bonusCoins += lvl.star3BonusCoins;
        }

        const enrichedResult: GameResult = {
          ...result,
          adventure: {
            ...adv,
            bonusCoins,
            unlockedSkin,
            unlockedMap,
          },
        };
        setLastResult(enrichedResult);

        const updatedLocalSave = updateAchievementsAndSave((prevLocal) => {
          const nextCoinsLocal = prevLocal.totalCoins + bonusCoins;
          const nextGamesLocal = prevLocal.gamesPlayed + 1;
          const nextUnlockedSkins = getNewlyUnlockedSkins(
            prevLocal.unlockedSkins,
            nextCoinsLocal,
            christmasActive,
            getUnlockedQuestSkins(prevLocal.dailyQuests),
            getAdventureUnlockedSkins(nextAdvState),
            getUnlockedAchievementSkins(prevLocal.unlockedAchievements, nextAdvState),
          );
          const nextUnlockedMaps = getNewlyUnlockedMaps(
            prevLocal.unlockedMaps,
            nextCoinsLocal,
            getAdventureUnlockedMaps(nextAdvState),
          );
          return {
            save: {
              ...prevLocal,
              totalCoins: nextCoinsLocal,
              gamesPlayed: nextGamesLocal,
              unlockedSkins: nextUnlockedSkins,
              unlockedMaps: nextUnlockedMaps,
              adventure: nextAdvState,
            },
          };
        });

        if (unlockedSkin) {
          arcadeAudio.newRecord();
          pushToast({
            kind: 'adventure',
            title: dict.advToastWorldSkin,
            subtitle: dict.advSkinUnlocked(dict.skinNames[unlockedSkin]),
          });
        }
        if (unlockedMap) {
          pushToast({
            kind: 'adventure',
            title: dict.advToastWorldMap,
            subtitle: dict.advMapUnlocked(dict.mapNames[unlockedMap]),
          });
        }

        const user = authUserRef.current;
        const profile = userProfileRef.current;
        if (user && profile) {
          setSyncMessageKey('saving');
          try {
            const updatedProfile = await syncAdventureResultToCloud(
              user,
              profile,
              nextAdvState,
              bonusCoins,
              updatedLocalSave.unlockedSkins,
              updatedLocalSave.unlockedMaps,
            );
            setUserProfile(updatedProfile);
            setCloudSyncError(null);
            setPendingCloudSync(false);
            setSyncMessageKey('savedAccount');
          } catch (err) {
            console.error('Error syncing adventure result:', err);
            const lang = localSaveRef.current.language;
            setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
            setPendingCloudSync(true);
            setSyncMessageKey('localFallback');
          }
        } else {
          setSyncMessageKey('signInPrompt');
        }
        return;
      }

      setLastResult(result);

      const nowKey = getLocalDateKey();
      setTodayKey(nowKey);
      let questEvents: {
        newlyCompletedIds: DailyQuestId[];
        newlyUnlockedSkins: BirdSkinId[];
        lang: LanguageId;
      } | null = null;
      let latestQuests = localSaveRef.current.dailyQuests;

      const physicsModsActive = hasActivePhysicsMods(modStoreRef.current);
      const isCompetitiveRun = Boolean(
        result.race || localBotMatchActiveRef.current || activeRoomSourceRef.current,
      );
      const skipCloudForPhysicsMod = physicsModsActive && !isCompetitiveRun;

      const updatedLocalSave = updateAchievementsAndSave((prevLocal) => {
        const nextBestLocal =
          result.race || skipCloudForPhysicsMod
            ? prevLocal.bestScore
            : Math.max(prevLocal.bestScore, result.score);
        const nextCoinsLocal = prevLocal.totalCoins + result.coins;
        const nextGamesLocal = prevLocal.gamesPlayed + 1;
        const runDeltas: QuestProgressDelta[] = [
          { metric: 'games', amount: 1, mode: 'add' },
          { metric: 'pipes', amount: result.pipesCleared, mode: 'add' },
          { metric: 'coins', amount: result.coins, mode: 'add' },
          { metric: 'bestRunScore', amount: result.score, mode: 'max' },
          { metric: 'bestRunStreak', amount: result.maxStreak, mode: 'max' },
        ];
        const qRes = applyQuestProgress(prevLocal.dailyQuests, runDeltas, nowKey);
        latestQuests = qRes.nextState;
        if (qRes.newlyCompletedIds.length > 0 || qRes.newlyUnlockedSkins.length > 0) {
          questEvents = {
            newlyCompletedIds: qRes.newlyCompletedIds,
            newlyUnlockedSkins: qRes.newlyUnlockedSkins,
            lang: prevLocal.language,
          };
        }
        const nextUnlockedLocal = getNewlyUnlockedSkins(
          prevLocal.unlockedSkins,
          nextCoinsLocal,
          christmasActive,
          getUnlockedQuestSkins(qRes.nextState),
          getAdventureUnlockedSkins(prevLocal.adventure),
          getUnlockedAchievementSkins(prevLocal.unlockedAchievements, prevLocal.adventure),
        );
        const prevStats = prevLocal.achievementStats;
        const brokeRecord = prevLocal.bestScore > 0 && result.score > prevLocal.bestScore;
        const wonRace = Boolean(result.race && result.race.finished && result.race.position === 1);
        const nextStats: AchievementStats = {
          ...prevStats,
          bestCoinsRun: Math.max(prevStats.bestCoinsRun, result.coins),
          bestStreak: Math.max(prevStats.bestStreak, result.maxStreak),
          recordsBroken: prevStats.recordsBroken + (brokeRecord ? 1 : 0),
          xmasGames: prevStats.xmasGames + (christmasActive ? 1 : 0),
          xmasBestScore: christmasActive
            ? Math.max(prevStats.xmasBestScore, result.score)
            : prevStats.xmasBestScore,
          raceGames: prevStats.raceGames + (result.race ? 1 : 0),
          raceWins: prevStats.raceWins + (wonRace ? 1 : 0),
        };
        engineRef.current?.setBestScore(nextBestLocal);
        return {
          save: {
            ...prevLocal,
            bestScore: nextBestLocal,
            totalCoins: nextCoinsLocal,
            gamesPlayed: nextGamesLocal,
            unlockedSkins: nextUnlockedLocal,
            achievementStats: nextStats,
            dailyQuests: qRes.nextState,
          },
        };
      });

      if (questEvents) {
        const ev = questEvents as {
          newlyCompletedIds: DailyQuestId[];
          newlyUnlockedSkins: BirdSkinId[];
          lang: LanguageId;
        };
        notifyQuestEvents(ev.newlyCompletedIds, ev.newlyUnlockedSkins, ev.lang);
      }

      if (skipCloudForPhysicsMod) {
        setSyncMessageKey('modsLocalOnly');
        return;
      }

      const user = authUserRef.current;
      const profile = userProfileRef.current;
      if (user && profile) {
        setSyncMessageKey('saving');
        try {
          const mergedUnlockedForCloud = getNewlyUnlockedSkins(
            [...profile.unlockedSkins, ...updatedLocalSave.unlockedSkins],
            Math.max(profile.totalCoins + result.coins, updatedLocalSave.totalCoins),
            christmasActive,
            getUnlockedQuestSkins(latestQuests),
            getAdventureUnlockedSkins(updatedLocalSave.adventure),
            getUnlockedAchievementSkins(
              updatedLocalSave.unlockedAchievements,
              updatedLocalSave.adventure,
            ),
          );
          const { profile: updatedProfile, updatedLeaderboard } = await recordRunToCloud(
            user,
            profile,
            result.score,
            result.coins,
            {
              dailyQuests: latestQuests,
              unlockedSkins: mergedUnlockedForCloud,
            },
          );
          setUserProfile(updatedProfile);
          setCloudSyncError(null);
          setPendingCloudSync(false);
          engineRef.current?.setBestScore(updatedProfile.bestScore);
          setSyncMessageKey(updatedLeaderboard ? 'published' : 'savedAccount');
          if (updatedLeaderboard) {
            loadLeaderboard();
          }
        } catch (err) {
          console.error('Error recording run:', err);
          const lang = localSaveRef.current.language;
          setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
          setPendingCloudSync(true);
          setSyncMessageKey('localFallback');
        }
      } else {
        setSyncMessageKey('signInPrompt');
      }
    },
    [loadLeaderboard, christmasActive, updateAchievementsAndSave, notifyQuestEvents, pushToast],
  );

  // Initialize LAN & experimental Online P2P multiplayer clients
  useEffect(() => {
    const clearBusyTimer = () => {
      if (lanBusyTimerRef.current !== null) {
        window.clearTimeout(lanBusyTimerRef.current);
        lanBusyTimerRef.current = null;
      }
    };

    const handleRoomUpdate = (
      source: 'lan' | 'p2p',
      room: LanRoomSnapshot | null,
      selfId: string | null,
    ) => {
      if (room) {
        activeRoomSourceRef.current = source;
        setActiveRoomSource(source);
        clearBusyTimer();
        setLanBusy(false);
        setLanError(null);
        setLanRoom({ ...room, players: [...room.players] });
        setLanSelfId(selfId);
        engineRef.current?.syncRivalsList(room.players, selfId);
      } else {
        if (activeRoomSourceRef.current && activeRoomSourceRef.current !== source) {
          return;
        }
        clearBusyTimer();
        setLanBusy(false);
        activeRoomSourceRef.current = null;
        setActiveRoomSource(null);
        setLanRoom(null);
        setLanSelfId(selfId);
        engineRef.current?.clearRivals();
        engineRef.current?.setMatchSeed(null);
      }
    };

    const handleMatchStarted = (source: 'lan' | 'p2p', seed: number, room: LanRoomSnapshot) => {
      activeRoomSourceRef.current = source;
      setActiveRoomSource(source);
      clearBusyTimer();
      if (localBotTimerRef.current !== null) {
        window.clearInterval(localBotTimerRef.current);
        localBotTimerRef.current = null;
      }
      setLocalBotMatchActive(false);
      setLocalBotPlayers([]);
      localBotRuntimesRef.current = [];
      setLanBusy(false);
      setLanError(null);
      const roomMode: MultiplayerMode = room.gameMode ?? 'classic';
      const roomPlayers =
        roomMode === 'arena' ? assignArenaTeams(room.players) : [...room.players];
      const nextRoom: LanRoomSnapshot = { ...room, players: roomPlayers };
      setMpMode(roomMode);
      setLanRoom(nextRoom);
      if (roomMode === 'party') {
        setPartyExternalResult(null);
        setActivePartyRun(null);
        activePartyRunRef.current = null;
        setPartyP2PPacket(null);
        setPartySessionOpen(true);
        setActiveModal('party');
        updateAchievementsAndSave((prev) => ({
          save: {
            ...prev,
            achievementStats: {
              ...prev.achievementStats,
              lanGames: prev.achievementStats.lanGames + 1,
            },
          },
        }));
        return;
      }
      setActiveModal('none');
      setLastResult(null);
      setSyncMessageKey('none');
      engineRef.current?.setMultiplayerMode(roomMode);
      engineRef.current?.setMatchSeed(seed);
      engineRef.current?.syncRivalsList(roomPlayers, lanSelfIdRef.current);
      if (roomMode === 'race') {
        const levelIdx =
          !room.raceRandom && typeof room.raceLevelIndex === 'number' && Number.isFinite(room.raceLevelIndex)
            ? Math.max(0, Math.min(ADVENTURE_TOTAL_LEVELS - 1, Math.floor(room.raceLevelIndex)))
            : Math.abs(Math.floor(seed)) % ADVENTURE_TOTAL_LEVELS;
        const levelDef = getAdventureLevel(levelIdx);
        const spawnIndex = Math.max(
          0,
          roomPlayers.findIndex((p) => p.id === lanSelfIdRef.current),
        );
        engineRef.current?.startRaceCourse(levelDef, spawnIndex, roomPlayers.length, seed);
      } else if (roomMode === 'arena') {
        const me = roomPlayers.find((p) => p.id === lanSelfIdRef.current);
        const myTeam: ArenaTeam = me?.team === 'red' ? 'red' : 'blue';
        engineRef.current?.startArenaMatch(myTeam, seed);
      } else {
        engineRef.current?.prepareGame();
      }
      updateAchievementsAndSave((prev) => ({
        save: {
          ...prev,
          achievementStats: {
            ...prev.achievementStats,
            lanGames: prev.achievementStats.lanGames + 1,
          },
        },
      }));
    };

    const handlePlayerState = (source: 'lan' | 'p2p', player: LanPlayerState) => {
      if (activeRoomSourceRef.current && activeRoomSourceRef.current !== source) return;
      if (player.id === lanSelfIdRef.current) return;
      engineRef.current?.upsertRival(player);
      setLanRoom((prev) => {
        if (!prev) return prev;
        const idx = prev.players.findIndex((p) => p.id === player.id);
        if (idx === -1) return { ...prev, players: [...prev.players, player] };
        const copy = [...prev.players];
        copy[idx] = player;
        return { ...prev, players: copy };
      });
    };

    const handleStealConfirmed = (
      source: 'lan' | 'p2p',
      ev: Parameters<NonNullable<ConstructorParameters<typeof PixelWingLanClient>[0]>['onStealConfirmed']>[0],
    ) => {
      if (activeRoomSourceRef.current && activeRoomSourceRef.current !== source) return;
      const selfId = lanSelfIdRef.current;
      const dict = TRANSLATIONS[localSaveRef.current.language];
      const powerLabel =
        ev.powerType === 'snowball'
          ? dict.snow
          : ev.powerType === 'shield'
            ? dict.shield
            : ev.powerType === 'magnet'
              ? dict.magnet
              : ev.powerType === 'laser'
                ? dict.itemLaser
                : ev.powerType === 'turbo'
                  ? dict.itemTurbo
                  : dict.slowmo;
      if (ev.thiefId === selfId) {
        engineRef.current?.grantStolenPowerUp(ev.powerType);
        pushToast({
          kind: 'steal',
          title: dict.floatStolen,
          subtitle: dict.lanStealToast(ev.targetAlias, powerLabel),
        });
        updateAchievementsAndSave((prev) => ({
          save: {
            ...prev,
            achievementStats: {
              ...prev.achievementStats,
              lanSteals: prev.achievementStats.lanSteals + 1,
            },
          },
        }));
      } else if (ev.targetId === selfId) {
        engineRef.current?.removeStolenPowerUp(ev.powerType);
        pushToast({
          kind: 'steal',
          title: dict.floatRobbed,
          subtitle: dict.lanRobbedToast(ev.thiefAlias, powerLabel),
        });
      }
    };

    const handleRoomError = (source: 'lan' | 'p2p', code: string) => {
      if (activeRoomSourceRef.current && activeRoomSourceRef.current !== source) return;
      clearBusyTimer();
      setLanBusy(false);
      const lang = localSaveRef.current.language;
      const dict = TRANSLATIONS[lang];
      const fsErrMessages: Record<LanguageId, Record<string, string>> = {
        es: {
          FS_PERMISSION: 'Permisos insuficientes en Firestore para la sala multijugador.',
          FS_QUOTA: 'Cuota diaria de Firestore agotada. Intenta mañana.',
          FS_OFFLINE: 'Sin conexión con Firestore. Revisa tu internet.',
        },
        en: {
          FS_PERMISSION: 'Missing or insufficient Firestore permissions for the multiplayer room.',
          FS_QUOTA: 'Daily Firestore quota exceeded. Try again tomorrow.',
          FS_OFFLINE: 'Cannot reach Firestore. Check your connection.',
        },
        pt: {
          FS_PERMISSION: 'Permissões insuficientes no Firestore para a sala multijugador.',
          FS_QUOTA: 'Cota diária do Firestore esgotada. Tente amanhã.',
          FS_OFFLINE: 'Sem conexão com o Firestore. Verifique sua internet.',
        },
        fr: {
          FS_PERMISSION: 'Autorisations Firestore insuffisantes pour le salon multijoueur.',
          FS_QUOTA: 'Quota quotidien Firestore dépassé. Réessayez demain.',
          FS_OFFLINE: 'Firestore inaccessible. Vérifiez votre connexion.',
        },
      };
      const fsMap = fsErrMessages[lang] ?? fsErrMessages.es;
      setLanError(
        fsMap[code] ??
          (code === 'P2P_FAILED'
            ? dict.mpOnlineErrorFailed
            : code === 'P2P_TIMEOUT'
              ? dict.mpOnlineErrorTimeout
              : code === 'ROOM_NOT_FOUND'
                ? dict.lanErrorNotFound
                : code === 'ROOM_FULL'
                  ? dict.lanErrorFull
                  : code === 'AUTH_NEEDED'
                    ? source === 'p2p'
                      ? dict.mpOnlineNeedAuth
                      : dict.lanErrorAuthNeeded
                    : code === 'TIMEOUT'
                      ? dict.lanErrorTimeout
                      : dict.lanErrorConnect),
      );
    };

    const client = new PixelWingLanClient({
      onRoomUpdate: (room, selfId) => handleRoomUpdate('lan', room, selfId),
      onMatchStarted: (seed, room) => handleMatchStarted('lan', seed, room),
      onPlayerState: (player) => handlePlayerState('lan', player),
      onStealConfirmed: (ev) => handleStealConfirmed('lan', ev),
      onLaserHit: (ev) => {
        if (activeRoomSourceRef.current && activeRoomSourceRef.current !== 'lan') return;
        if (ev.targetId === lanSelfIdRef.current) {
          engineRef.current?.applyLaserHitFromRival();
        }
      },
      onError: (code) => handleRoomError('lan', code),
      onConnectionChange: (_connected, mode) => {
        setLanMode(mode);
      },
    });

    const p2pClient = new PixelWingP2PClient({
      onRoomUpdate: (room, selfId) => handleRoomUpdate('p2p', room, selfId),
      onMatchStarted: (seed, room) => handleMatchStarted('p2p', seed, room),
      onPlayerState: (player) => handlePlayerState('p2p', player),
      onStealConfirmed: (ev) => handleStealConfirmed('p2p', ev),
      onLaserHit: (ev) => {
        if (activeRoomSourceRef.current && activeRoomSourceRef.current !== 'p2p') return;
        if (ev.targetId === lanSelfIdRef.current) {
          engineRef.current?.applyLaserHitFromRival();
        }
      },
      onPartyPacket: (packet, fromPeerId) => {
        if (activeRoomSourceRef.current && activeRoomSourceRef.current !== 'p2p') return;
        partyP2PSeqRef.current += 1;
        setPartyP2PPacket({ packet, fromPeerId, seq: partyP2PSeqRef.current });
      },
      onError: (code) => handleRoomError('p2p', code),
      onStatusChange: (status) => {
        setP2pStatus(status);
      },
      onTransportChange: (kind) => {
        setP2pTransport(kind);
      },
    });

    lanRef.current = client;
    p2pRef.current = p2pClient;
    setLanMode(client.getMode());
    void client.fetchLocalIps().then(setLanLocalIps);
    return () => {
      clearBusyTimer();
      client.destroy();
      p2pClient.destroy();
      lanRef.current = null;
      p2pRef.current = null;
    };
  }, [pushToast, updateAchievementsAndSave]);

  // Initialize Canvas game engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new PixelWingEngine(
      canvas,
      {
        onHudChange: (snapshot) => setHud(snapshot),
        onGameOver: (result) => {
          void handleGameOver(result);
        },
        onNewBest: () => {
          setNewBestBanner(true);
          if (newBestTimerRef.current) window.clearTimeout(newBestTimerRef.current);
          newBestTimerRef.current = window.setTimeout(() => setNewBestBanner(false), 2300);
          updateAchievementsAndSave((prev) => ({
            save: {
              ...prev,
              achievementStats: {
                ...prev.achievementStats,
                recordsBroken: Math.max(1, prev.achievementStats.recordsBroken + 1),
              },
            },
          }));
        },
        onShieldBreak: () => {
          let questEvents: {
            newlyCompletedIds: DailyQuestId[];
            newlyUnlockedSkins: BirdSkinId[];
            lang: LanguageId;
          } | null = null;
          updateAchievementsAndSave((prev) => {
            const qRes = applyQuestProgress(
              prev.dailyQuests,
              [{ metric: 'shieldsBroken', amount: 1, mode: 'add' }],
              getLocalDateKey(),
            );
            if (qRes.newlyCompletedIds.length > 0 || qRes.newlyUnlockedSkins.length > 0) {
              questEvents = {
                newlyCompletedIds: qRes.newlyCompletedIds,
                newlyUnlockedSkins: qRes.newlyUnlockedSkins,
                lang: prev.language,
              };
            }
            return {
              save: {
                ...prev,
                achievementStats: {
                  ...prev.achievementStats,
                  shieldsBroken: prev.achievementStats.shieldsBroken + 1,
                },
                dailyQuests: qRes.nextState,
              },
            };
          });
          if (questEvents) {
            const ev = questEvents as {
              newlyCompletedIds: DailyQuestId[];
              newlyUnlockedSkins: BirdSkinId[];
              lang: LanguageId;
            };
            notifyQuestEvents(ev.newlyCompletedIds, ev.newlyUnlockedSkins, ev.lang);
          }
        },
        onPowerUpCollect: (type: PowerUpType, shieldCharges: number) => {
          let questEvents: {
            newlyCompletedIds: DailyQuestId[];
            newlyUnlockedSkins: BirdSkinId[];
            lang: LanguageId;
          } | null = null;
          updateAchievementsAndSave((prev) => {
            const s = prev.achievementStats;
            const qRes = applyQuestProgress(
              prev.dailyQuests,
              [{ metric: 'powerups', amount: 1, mode: 'add' }],
              getLocalDateKey(),
            );
            if (qRes.newlyCompletedIds.length > 0 || qRes.newlyUnlockedSkins.length > 0) {
              questEvents = {
                newlyCompletedIds: qRes.newlyCompletedIds,
                newlyUnlockedSkins: qRes.newlyUnlockedSkins,
                lang: prev.language,
              };
            }
            return {
              save: {
                ...prev,
                achievementStats: {
                  ...s,
                  magnetsCollected: s.magnetsCollected + (type === 'magnet' ? 1 : 0),
                  slowmosCollected: s.slowmosCollected + (type === 'slowmo' ? 1 : 0),
                  snowballsCollected: s.snowballsCollected + (type === 'snowball' ? 1 : 0),
                  doubleSnowShields:
                    s.doubleSnowShields + (type === 'snowball' && shieldCharges >= 2 ? 1 : 0),
                  laserHits: s.laserHits + (type === 'laser' ? 1 : 0),
                  turboUses: s.turboUses + (type === 'turbo' ? 1 : 0),
                },
                dailyQuests: qRes.nextState,
              },
            };
          });
          if (questEvents) {
            const ev = questEvents as {
              newlyCompletedIds: DailyQuestId[];
              newlyUnlockedSkins: BirdSkinId[];
              lang: LanguageId;
            };
            notifyQuestEvents(ev.newlyCompletedIds, ev.newlyUnlockedSkins, ev.lang);
          }
        },
        onLocalStateTick: (snapshot) => {
          if (!lanRoomRef.current) return;
          const payload = {
            ...snapshot,
            skinId: userProfileRef.current?.selectedSkin ?? localSaveRef.current.selectedSkin,
          };
          if (activeRoomSourceRef.current === 'p2p') {
            p2pRef.current?.sendState(payload);
          } else {
            lanRef.current?.sendState(payload);
          }
        },
        onStealRequest: (targetId, powerType) => {
          if (activeRoomSourceRef.current === 'p2p') {
            p2pRef.current?.requestSteal(targetId, powerType);
          } else {
            lanRef.current?.requestSteal(targetId, powerType);
          }
        },
        onLaserFire: (targetId) => {
          if (localBotMatchActiveRef.current) {
            const rt = localBotRuntimesRef.current.find((b) => b.player.id === targetId);
            if (rt) rt.raceSlowTimer = 2.6;
          } else if (activeRoomSourceRef.current === 'p2p') {
            p2pRef.current?.sendLaserAttack(targetId);
          } else {
            lanRef.current?.sendLaserAttack(targetId);
          }
        },
        onArenaBotHit: (botId) => {
          if (!localBotMatchActiveRef.current && !activePartyRunRef.current) return;
          const rt = localBotRuntimesRef.current.find((b) => b.player.id === botId);
          if (!rt || !rt.player.alive) return;
          const curLives = rt.player.lives ?? ARENA_MAX_LIVES;
          const nextLives = Math.max(0, curLives - 1);
          rt.player.lives = nextLives;
          if (nextLives <= 0) {
            rt.player.alive = false;
          }
          const updatedBot = { ...rt.player };
          engineRef.current?.upsertRival(updatedBot);
          setLocalBotPlayers((prev) =>
            prev.map((p) => (p.id === botId ? updatedBot : p)),
          );
        },
      },
      localSaveRef.current.viewMode,
    );
    const measureAspect = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return rect.width / rect.height;
      }
      return window.innerWidth / Math.max(1, window.innerHeight);
    };

    engine.setSkin(effectiveSelectedSkin);
    engine.setMap(effectiveSelectedMap);
    engine.setModSkin(getActiveModSkin(modStoreRef.current));
    engine.setModMap(getActiveModMap(modStoreRef.current));
    engine.setModPhysics(getEffectivePhysicsMultipliers(modStoreRef.current));
    engine.setBestScore(effectiveBestScore);
    engine.setGraphics(localSaveRef.current.graphics);
    engine.setLanguage(localSaveRef.current.language);
    engine.setViewportAspect(measureAspect());
    engineRef.current = engine;
    engine.start();

    let aspectRaf = 0;
    const syncAspect = () => {
      if (aspectRaf) return;
      aspectRaf = window.requestAnimationFrame(() => {
        aspectRaf = 0;
        engine.setViewportAspect(measureAspect());
      });
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncAspect) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', syncAspect);
    window.addEventListener('orientationchange', syncAspect);
    window.visualViewport?.addEventListener('resize', syncAspect);

    return () => {
      if (aspectRaf) window.cancelAnimationFrame(aspectRaf);
      ro?.disconnect();
      window.removeEventListener('resize', syncAspect);
      window.removeEventListener('orientationchange', syncAspect);
      window.visualViewport?.removeEventListener('resize', syncAspect);
      if (newBestTimerRef.current) window.clearTimeout(newBestTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
    // Run once on mount; skin, viewMode, graphics, language and bestScore are synced via separate effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleGameOver, updateAchievementsAndSave]);

  useEffect(() => {
    engineRef.current?.setSkin(effectiveSelectedSkin);
  }, [effectiveSelectedSkin]);

  useEffect(() => {
    engineRef.current?.setMap(effectiveSelectedMap);
  }, [effectiveSelectedMap]);

  useEffect(() => {
    engineRef.current?.setModSkin(getActiveModSkin(modStore));
    engineRef.current?.setModMap(getActiveModMap(modStore));
    engineRef.current?.setModPhysics(getEffectivePhysicsMultipliers(modStore));
  }, [modStore]);

  useEffect(() => {
    engineRef.current?.setBestScore(effectiveBestScore);
  }, [effectiveBestScore]);

  useEffect(() => {
    engineRef.current?.setViewMode(viewMode);
    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    const aspect =
      rect && rect.width > 0 && rect.height > 0
        ? rect.width / rect.height
        : window.innerWidth / Math.max(1, window.innerHeight);
    engineRef.current?.setViewportAspect(aspect);
  }, [viewMode]);

  useEffect(() => {
    engineRef.current?.setGraphics(graphics);
  }, [graphics]);

  useEffect(() => {
    engineRef.current?.setLanguage(language);
  }, [language]);

  // Universal Gamepad + Android TV D-Pad + Keyboard spatial navigation
  const gameStateRef = useRef(hud.gameState);
  useEffect(() => {
    gameStateRef.current = hud.gameState;
    clearGamepadFocus();
  }, [hud.gameState]);
  useEffect(() => {
    clearGamepadFocus();
  }, [activeModal]);

  const handleControllerAction = useCallback((action: ControllerAction) => {
    const modal = activeModalRef.current;
    const gState = gameStateRef.current;
    const inActiveFlight = modal === 'none' && (gState === 'PLAYING' || gState === 'READY');

    if (inActiveFlight) {
      if (action === 'confirm' || action === 'up') {
        engineRef.current?.handlePrimaryAction();
      } else if (action === 'pause' || action === 'back') {
        engineRef.current?.togglePause();
      }
      return;
    }

    if (action === 'back') {
      if (modal !== 'none') {
        setActiveModal('none');
      } else if (gState === 'PAUSED') {
        engineRef.current?.togglePause();
      }
      return;
    }

    if (action === 'pause') {
      if (modal === 'none' && gState === 'PAUSED') {
        engineRef.current?.togglePause();
      }
      return;
    }

    if (action === 'prevTab' || action === 'nextTab') {
      if (modal === 'adventure') {
        setActiveAdventureWorld((w) =>
          Math.max(1, Math.min(ADVENTURE_WORLD_COUNT, w + (action === 'nextTab' ? 1 : -1))),
        );
        const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-adv-world]'));
        const curIdx = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
        if (curIdx >= 0) {
          const nextBtn = tabs[Math.max(0, Math.min(tabs.length - 1, curIdx + (action === 'nextTab' ? 1 : -1)))];
          nextBtn?.click();
        }
      } else {
        const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] [role="tab"]'));
        if (tabs.length >= 2) {
          const curIdx = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
          const nextIdx = (curIdx + (action === 'nextTab' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[nextIdx]?.click();
        }
      }
      return;
    }

    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      moveSpatialFocus(action);
      return;
    }

    if (action === 'confirm') {
      activateFocusedElement();
    }
  }, []);

  useEffect(() => {
    const stopGamepad = startGamepadPolling(handleControllerAction);
    const w = window as unknown as {
      __PIXEL_WING_TV_KEY__?: (action: string) => boolean;
    };
    w.__PIXEL_WING_TV_KEY__ = (action: string) => {
      if (
        action === 'up' ||
        action === 'down' ||
        action === 'left' ||
        action === 'right' ||
        action === 'confirm' ||
        action === 'back' ||
        action === 'pause' ||
        action === 'prevTab' ||
        action === 'nextTab'
      ) {
        handleControllerAction(action);
        return true;
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isTyping) return;

      if (e.code === 'Escape') {
        handleControllerAction('back');
        return;
      }

      if (e.code === 'KeyP' && activeModalRef.current === 'none') {
        engineRef.current?.togglePause();
        return;
      }

      const inFlight =
        activeModalRef.current === 'none' &&
        (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'READY');

      if (e.code === 'Space' || e.code === 'KeyW') {
        if (activeModalRef.current !== 'none') return;
        e.preventDefault();
        engineRef.current?.handlePrimaryAction();
        return;
      }

      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (inFlight && e.code === 'ArrowUp') {
          engineRef.current?.handlePrimaryAction();
          return;
        }
        const dir =
          e.code === 'ArrowUp'
            ? 'up'
            : e.code === 'ArrowDown'
              ? 'down'
              : e.code === 'ArrowLeft'
                ? 'left'
                : 'right';
        handleControllerAction(dir);
        return;
      }

      if (e.code === 'Enter') {
        const isButtonFocused = document.activeElement?.tagName === 'BUTTON';
        if (inFlight && !isButtonFocused) {
          e.preventDefault();
          engineRef.current?.handlePrimaryAction();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      stopGamepad();
      delete w.__PIXEL_WING_TV_KEY__;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleControllerAction]);

  const handleToggleViewMode = () => {
    arcadeAudio.click();
    const nextMode: ViewMode = viewMode === 'wide' ? 'classic' : 'wide';
    const updatedLocal: LocalSaveData = { ...localSave, viewMode: nextMode };
    setLocalSave(updatedLocal);
    saveLocalSave(updatedLocal);
  };

  const handleChangeLanguage = (nextLang: LanguageId) => {
    arcadeAudio.click();
    const updatedLocal: LocalSaveData = { ...localSave, language: nextLang };
    setLocalSave(updatedLocal);
    saveLocalSave(updatedLocal);
  };

  const handleChangeGraphics = (patch: Partial<GraphicsSettings>) => {
    arcadeAudio.click();
    const updatedLocal: LocalSaveData = {
      ...localSave,
      graphics: { ...localSave.graphics, ...patch },
    };
    setLocalSave(updatedLocal);
    saveLocalSave(updatedLocal);
  };

  const clearAuthMessages = () => {
    setAuthError(null);
    setAuthNotice(null);
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    clearAuthMessages();
    const androidBridge = (
      window as unknown as {
        PixelWingAndroid?: {
          isAndroidApp?: () => boolean;
          signInWithGoogle?: (serverClientId: string) => void;
        };
      }
    ).PixelWingAndroid;
    if (
      androidBridge &&
      typeof androidBridge.isAndroidApp === 'function' &&
      androidBridge.isAndroidApp() &&
      typeof androidBridge.signInWithGoogle === 'function'
    ) {
      androidBridge.signInWithGoogle('');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      arcadeAudio.click();
    } catch (err) {
      console.error('Sign in failed:', err);
      setAuthError(mapAuthError(err, t, t.authSignInError));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string): Promise<boolean> => {
    clearAuthMessages();
    if (!email || !email.includes('@')) {
      setAuthError(t.authErrInvalidEmail);
      return false;
    }
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      arcadeAudio.click();
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err, t));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (
    email: string,
    password: string,
    confirmPassword: string,
  ): Promise<boolean> => {
    clearAuthMessages();
    if (!email || !email.includes('@')) {
      setAuthError(t.authErrInvalidEmail);
      return false;
    }
    if (password.length < 6) {
      setAuthError(t.authErrWeakPassword);
      return false;
    }
    if (password !== confirmPassword) {
      setAuthError(t.authErrPasswordMismatch);
      return false;
    }
    setAuthLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(cred.user);
      setResendCooldown(30);
      setAuthStage('verify_email');
      arcadeAudio.click();
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err, t));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (email: string): Promise<boolean> => {
    clearAuthMessages();
    if (!email || !email.includes('@')) {
      setAuthError(t.authErrInvalidEmail);
      return false;
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthNotice(t.authResetSent);
      arcadeAudio.click();
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err, t));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    if (!auth.currentUser) return;
    clearAuthMessages();
    setAuthLoading(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      if (!refreshed.emailVerified) {
        setAuthNotice(t.authVerifyStillPending);
        return;
      }
      setAuthUser(refreshed);
      await resolveSignedInUser(refreshed);
      arcadeAudio.click();
    } catch (err) {
      setAuthError(mapAuthError(err, t));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser || resendCooldown > 0) return;
    clearAuthMessages();
    setAuthLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setResendCooldown(30);
      setAuthNotice(t.authVerifyResent);
      arcadeAudio.click();
    } catch (err) {
      setAuthError(mapAuthError(err, t));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteDisplayName = async (rawName: string) => {
    if (!auth.currentUser) return;
    clearAuthMessages();
    const cleaned = rawName.trim();
    if (!cleaned || cleaned.length > 24) {
      setAuthError(t.authErrNeedName);
      return;
    }
    setAuthLoading(true);
    try {
      const safeName = sanitizeDisplayName(cleaned);
      await updateProfile(auth.currentUser, { displayName: safeName });
      const { profile, syncError } = await syncUserOnSignIn(
        auth.currentUser,
        localSaveRef.current,
        safeName,
      );
      const lang = localSaveRef.current.language;
      setCloudSyncError(
        syncError ? formatFirestoreSyncError(syncError, lang, TRANSLATIONS[lang].authSyncError) : null,
      );
      setPendingCloudSync(Boolean(syncError));
      applySyncedProfile(profile);
      arcadeAudio.click();
    } catch (err) {
      setAuthError(mapAuthError(err, t, t.authSyncError));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRetryCloudSync = useCallback(async () => {
    const user = authUserRef.current ?? auth.currentUser;
    if (!user || cloudSyncBusy) return;
    setCloudSyncBusy(true);
    try {
      const { profile, syncError } = await syncUserOnSignIn(user, localSaveRef.current);
      const lang = localSaveRef.current.language;
      setCloudSyncError(
        syncError ? formatFirestoreSyncError(syncError, lang, TRANSLATIONS[lang].authSyncError) : null,
      );
      setPendingCloudSync(Boolean(syncError));
      applySyncedProfile(profile);
      setAuthError(null);
      arcadeAudio.click();
    } catch (err) {
      console.warn('Retry cloud sync failed:', err);
      const lang = localSaveRef.current.language;
      setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
      setPendingCloudSync(true);
    } finally {
      setCloudSyncBusy(false);
    }
  }, [applySyncedProfile, cloudSyncBusy]);

  // Auto-retry pending cloud sync when browser regains network connectivity.
  useEffect(() => {
    const onOnline = () => {
      if (pendingCloudSyncRef.current && authUserRef.current) {
        void handleRetryCloudSync();
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [handleRetryCloudSync]);

  const handleExportBackup = () => {
    arcadeAudio.click();
    const json = exportBackupJson(localSaveRef.current);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixel-wing-backup-v1.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (rawJson: string): { ok: boolean; message: string } => {
    const res = parseAndMergeBackupJson(rawJson, localSaveRef.current);
    if (!res.ok) {
      return { ok: false, message: t.dataImportErr };
    }
    arcadeAudio.click();
    localSaveRef.current = res.merged;
    setLocalSave(res.merged);
    saveLocalSave(res.merged);
    setPendingCloudSync(true);
    if (authUserRef.current) {
      void handleRetryCloudSync();
    }
    return { ok: true, message: t.dataImportOk };
  };

  const handleSignOut = async () => {
    clearAuthMessages();
    setCloudSyncError(null);
    setPendingCloudSync(false);
    try {
      const androidBridge = (
        window as unknown as { PixelWingAndroid?: { signOutGoogle?: () => void } }
      ).PixelWingAndroid;
      androidBridge?.signOutGoogle?.();
      await signOut(auth);
      setUserProfile(null);
      setAuthStage('guest');
      arcadeAudio.click();
    } catch {
      setAuthError(t.authSignOutError);
    }
  };

  const handleUpdateDisplayName = async (newName: string) => {
    const user = authUserRef.current;
    const profile = userProfileRef.current;
    if (!user || !profile) return;
    try {
      const updated = await updatePlayerPreferences(user, profile, {
        displayName: newName,
      });
      setUserProfile(updated);
      setCloudSyncError(null);
      setPendingCloudSync(false);
      arcadeAudio.click();
      await loadLeaderboard();
    } catch (err) {
      const lang = localSaveRef.current.language;
      setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
      setPendingCloudSync(true);
      throw err;
    }
  };

  const handleSelectSkin = async (skinId: BirdSkinId) => {
    const skin = BIRD_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    const isExclusive = Boolean(skin.exclusiveSource);
    const unlocked =
      effectiveUnlockedSkins.includes(skinId) ||
      (!isExclusive &&
        (skin.seasonal
          ? christmasActive && effectiveTotalCoins >= skin.cost
          : effectiveTotalCoins >= skin.cost));
    if (!unlocked) return;

    arcadeAudio.click();
    setModStore((prev) => (prev.activeModSkinKey ? { ...prev, activeModSkinKey: null } : prev));
    const nextUnlocked = getNewlyUnlockedSkins(
      effectiveUnlockedSkins,
      effectiveTotalCoins,
      christmasActive,
      getUnlockedQuestSkins(effectiveDailyQuests),
      getAdventureUnlockedSkins(effectiveAdventure),
      getUnlockedAchievementSkins(localSave.unlockedAchievements, effectiveAdventure),
    );
    updateAchievementsAndSave((prev) => ({
      save: {
        ...prev,
        selectedSkin: skinId,
        unlockedSkins: nextUnlocked,
      },
    }));
    // Optimistically reflect choice in memory so stale cloud profile never locks skin switching.
    setUserProfile((prev) =>
      prev ? { ...prev, selectedSkin: skinId, unlockedSkins: nextUnlocked } : prev,
    );
    engineRef.current?.setModSkin(null);
    engineRef.current?.setSkin(skinId);

    const user = authUserRef.current;
    const currentProfile = userProfileRef.current;
    if (user && currentProfile) {
      try {
        const updatedProfile = await updatePlayerPreferences(user, currentProfile, {
          selectedSkin: skinId,
          unlockedSkins: nextUnlocked,
        });
        setUserProfile(updatedProfile);
        setPendingCloudSync(false);
        setCloudSyncError(null);
        loadLeaderboard();
      } catch (err) {
        console.warn('Skin preference saved locally (cloud sync pending):', err);
        const lang = localSaveRef.current.language;
        setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
        setPendingCloudSync(true);
      }
    }
  };

  const handleClaimQuest = async (questId: DailyQuestId) => {
    const nowKey = getLocalDateKey();
    setTodayKey(nowKey);
    const currentMerged = mergeDailyQuestStates(
      localSaveRef.current.dailyQuests,
      userProfileRef.current?.dailyQuests,
      nowKey,
    );
    const { nextState, coinsEarned } = claimQuestReward(currentMerged, questId, nowKey);
    if (coinsEarned <= 0) return;

    arcadeAudio.coin(5);
    const dict = TRANSLATIONS[localSaveRef.current.language];
    pushToast({
      kind: 'quest',
      title: dict.questsToastClaimed(coinsEarned),
      subtitle: dict.questNames[questId].title,
    });

    const updatedSave = updateAchievementsAndSave((prev) => ({
      save: {
        ...prev,
        totalCoins: prev.totalCoins + coinsEarned,
        dailyQuests: nextState,
      },
    }));

    const user = authUserRef.current;
    const profile = userProfileRef.current;
    if (user && profile) {
      try {
        const updatedProfile = await syncQuestClaimToCloud(
          user,
          profile,
          nextState,
          coinsEarned,
          updatedSave.unlockedSkins,
        );
        setUserProfile(updatedProfile);
        setCloudSyncError(null);
        setPendingCloudSync(false);
      } catch (err) {
        console.error('Error syncing quest claim:', err);
        const lang = localSaveRef.current.language;
        setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
        setPendingCloudSync(true);
      }
    }
  };

  const handleClaimBonusChest = async () => {
    const nowKey = getLocalDateKey();
    setTodayKey(nowKey);
    const currentMerged = mergeDailyQuestStates(
      localSaveRef.current.dailyQuests,
      userProfileRef.current?.dailyQuests,
      nowKey,
    );
    const { nextState, coinsEarned } = claimBonusChest(currentMerged, nowKey);
    if (coinsEarned <= 0) return;

    arcadeAudio.newRecord();
    const dict = TRANSLATIONS[localSaveRef.current.language];
    pushToast({
      kind: 'quest',
      title: dict.questsBonusTitle,
      subtitle: dict.questsToastClaimed(coinsEarned),
    });

    const updatedSave = updateAchievementsAndSave((prev) => ({
      save: {
        ...prev,
        totalCoins: prev.totalCoins + coinsEarned,
        dailyQuests: nextState,
      },
    }));

    const user = authUserRef.current;
    const profile = userProfileRef.current;
    if (user && profile) {
      try {
        const updatedProfile = await syncQuestClaimToCloud(
          user,
          profile,
          nextState,
          coinsEarned,
          updatedSave.unlockedSkins,
        );
        setUserProfile(updatedProfile);
        setCloudSyncError(null);
        setPendingCloudSync(false);
      } catch (err) {
        console.error('Error syncing bonus chest claim:', err);
        const lang = localSaveRef.current.language;
        setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
        setPendingCloudSync(true);
      }
    }
  };

  const handleSelectMap = async (mapId: MapId) => {
    const map = GAME_MAPS.find((m) => m.id === mapId);
    if (!map) return;
    const isAdvOnly = ADVENTURE_UNLOCKED_ONLY_MAPS.has(mapId);
    if (!effectiveUnlockedMaps.includes(mapId) && (isAdvOnly || effectiveTotalCoins < map.cost)) return;

    arcadeAudio.click();
    setModStore((prev) => (prev.activeModMapKey ? { ...prev, activeModMapKey: null } : prev));
    const nextUnlockedMaps = getNewlyUnlockedMaps(
      effectiveUnlockedMaps,
      effectiveTotalCoins,
      getAdventureUnlockedMaps(effectiveAdventure),
    );
    updateAchievementsAndSave((prev) => ({
      save: {
        ...prev,
        selectedMap: mapId,
        unlockedMaps: nextUnlockedMaps,
      },
    }));
    setUserProfile((prev) =>
      prev ? { ...prev, selectedMap: mapId, unlockedMaps: nextUnlockedMaps } : prev,
    );
    engineRef.current?.setModMap(null);
    engineRef.current?.setMap(mapId);

    const user = authUserRef.current;
    const currentProfile = userProfileRef.current;
    if (user && currentProfile) {
      try {
        const updatedProfile = await updatePlayerPreferences(user, currentProfile, {
          selectedMap: mapId,
          unlockedMaps: nextUnlockedMaps,
        });
        setUserProfile(updatedProfile);
        setPendingCloudSync(false);
        setCloudSyncError(null);
      } catch (err) {
        console.warn('Map preference saved locally (cloud sync pending):', err);
        const lang = localSaveRef.current.language;
        setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
        setPendingCloudSync(true);
      }
    }
  };

  const handleInstallMod = (mod: ModPack) => {
    arcadeAudio.click();
    setModStore((prev) => {
      const existingIdx = prev.mods.findIndex((m) => m.id === mod.id);
      if (existingIdx >= 0) {
        const nextMods = [...prev.mods];
        nextMods[existingIdx] = mod;
        return { ...prev, mods: nextMods };
      }
      if (prev.mods.length >= MAX_MODS) return prev;
      return { ...prev, mods: [...prev.mods, mod] };
    });
  };

  const handleToggleMod = (modId: string) => {
    arcadeAudio.click();
    setModStore((prev) => {
      const nextMods = prev.mods.map((m) =>
        m.id === modId ? { ...m, enabled: !m.enabled } : m,
      );
      const toggled = nextMods.find((m) => m.id === modId);
      const prefix = `${modId}::`;
      return {
        mods: nextMods,
        activeModSkinKey:
          toggled && !toggled.enabled && prev.activeModSkinKey?.startsWith(prefix)
            ? null
            : prev.activeModSkinKey,
        activeModMapKey:
          toggled && !toggled.enabled && prev.activeModMapKey?.startsWith(prefix)
            ? null
            : prev.activeModMapKey,
      };
    });
  };

  const handleDeleteMod = (modId: string) => {
    arcadeAudio.click();
    setModStore((prev) => {
      const prefix = `${modId}::`;
      return {
        mods: prev.mods.filter((m) => m.id !== modId),
        activeModSkinKey: prev.activeModSkinKey?.startsWith(prefix) ? null : prev.activeModSkinKey,
        activeModMapKey: prev.activeModMapKey?.startsWith(prefix) ? null : prev.activeModMapKey,
      };
    });
  };

  const handleSelectModSkin = (key: string | null) => {
    arcadeAudio.click();
    setModStore((prev) => ({ ...prev, activeModSkinKey: key }));
  };

  const handleSelectModMap = (key: string | null) => {
    arcadeAudio.click();
    setModStore((prev) => ({ ...prev, activeModMapKey: key }));
  };

  const handleToggleMute = async () => {
    const nextMuted = !effectiveMuted;
    arcadeAudio.setMuted(nextMuted);
    if (!nextMuted) arcadeAudio.click();
    const updatedLocal = { ...localSave, soundMuted: nextMuted };
    setLocalSave(updatedLocal);
    saveLocalSave(updatedLocal);

    const user = authUserRef.current;
    const currentProfile = userProfileRef.current;
    if (user && currentProfile) {
      try {
        const updatedProfile = await updatePlayerPreferences(user, currentProfile, {
          soundMuted: nextMuted,
        });
        setUserProfile(updatedProfile);
        setCloudSyncError(null);
        setPendingCloudSync(false);
      } catch (err) {
        console.error('Error updating sound preference:', err);
        const lang = localSaveRef.current.language;
        setCloudSyncError(formatFirestoreSyncError(err, lang, TRANSLATIONS[lang].authSyncError));
        setPendingCloudSync(true);
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (activeModal !== 'none') return;
    if (hud.gameState === 'PLAYING' || hud.gameState === 'READY') {
      engineRef.current?.handlePrimaryAction();
    }
  };

  const stopLocalBotMatch = useCallback((clearEngine = true) => {
    if (localBotTimerRef.current !== null) {
      window.clearInterval(localBotTimerRef.current);
      localBotTimerRef.current = null;
    }
    localBotRuntimesRef.current = [];
    localBotElapsedRef.current = 0;
    setLocalBotMatchActive(false);
    setLocalBotPlayers([]);
    if (clearEngine) {
      engineRef.current?.clearRivals();
      engineRef.current?.setMultiplayerMode('classic');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (localBotTimerRef.current !== null) {
        window.clearInterval(localBotTimerRef.current);
        localBotTimerRef.current = null;
      }
    };
  }, []);

  const startLocalBotMatch = useCallback(
    (alias: string, modeToPlay: MultiplayerMode, count: number, difficulty: BotDifficulty) => {
      arcadeAudio.unlock();
      arcadeAudio.click();
      if (localBotTimerRef.current !== null) {
        window.clearInterval(localBotTimerRef.current);
        localBotTimerRef.current = null;
      }
      const cleanAlias = alias.trim().slice(0, 16) || 'Player';
      const updated: LocalSaveData = { ...localSaveRef.current, lanAlias: cleanAlias };
      localSaveRef.current = updated;
      setLocalSave(updated);
      saveLocalSave(updated);

      const safeMode: MultiplayerMode =
        modeToPlay === 'battle' || modeToPlay === 'race' || modeToPlay === 'arena'
          ? modeToPlay
          : 'classic';
      const safeBotCount =
        safeMode === 'arena'
          ? Math.max(1, Math.min(ARENA_MAX_PLAYERS - 1, count))
          : count;
      const bots = createBotPlayers(safeBotCount, difficulty, safeMode, [
        {
          id: 'local_human',
          alias: cleanAlias,
          skinId: effectiveSelectedSkin,
          color: '#38bdf8',
          isHost: true,
          y: 200,
          vy: 0,
          angle: 0,
          score: 0,
          alive: true,
          team: 'blue',
          activePowerUp: null,
        },
      ]);
      const runtimes = initBotRuntimes(bots, difficulty);
      localBotRuntimesRef.current = runtimes;
      localBotElapsedRef.current = 0;
      setLocalBotHumanAlias(cleanAlias);
      setLocalBotMode(safeMode);
      setLocalBotPlayers(bots);
      setLocalBotMatchActive(true);
      setActiveModal('none');
      setLastResult(null);
      setSyncMessageKey('none');

      engineRef.current?.clearAdventureLevel();
      engineRef.current?.setMatchSeed(null);
      engineRef.current?.setMap(effectiveSelectedMap);
      engineRef.current?.setMultiplayerMode(safeMode);
      engineRef.current?.syncRivalsList(bots, 'local_human');
      if (safeMode === 'race') {
        const chosenIdx =
          !raceRandomRef.current &&
          raceLevelIndexRef.current !== null &&
          raceLevelIndexRef.current >= 0 &&
          raceLevelIndexRef.current < ADVENTURE_TOTAL_LEVELS
            ? raceLevelIndexRef.current
            : Math.floor(Math.random() * ADVENTURE_TOTAL_LEVELS);
        engineRef.current?.startRaceCourse(getAdventureLevel(chosenIdx), 0, bots.length + 1);
      } else if (safeMode === 'arena') {
        engineRef.current?.startArenaMatch('blue');
      } else {
        engineRef.current?.prepareGame();
      }

      const dtSec = 0.08;
      localBotTimerRef.current = window.setInterval(() => {
        if (!localBotMatchActiveRef.current) return;
        if (hudGameStateRef.current !== 'PLAYING') return;
        localBotElapsedRef.current += dtSec;
        const nextStates: LanPlayerState[] = [];
        for (const rt of localBotRuntimesRef.current) {
          const st = stepBotFlight(
            rt,
            localBotModeRef.current,
            dtSec,
            localBotElapsedRef.current,
            hudScoreRef.current,
          );
          nextStates.push(st);
          engineRef.current?.upsertRival(st);
        }
        setLocalBotPlayers(nextStates);
      }, 80);
    },
    [effectiveSelectedMap, effectiveSelectedSkin],
  );

  const handleStartWithBots = (alias: string) => {
    startLocalBotMatch(alias, mpMode, botCount, botDifficulty);
  };

  const handleStartParty = (alias: string) => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    const cleanAlias = alias.trim().slice(0, 16) || 'Player';
    const updated: LocalSaveData = { ...localSaveRef.current, lanAlias: cleanAlias };
    localSaveRef.current = updated;
    setLocalSave(updated);
    saveLocalSave(updated);
    if (activeRoomSourceRef.current === 'p2p' && lanRoomRef.current?.gameMode === 'party') {
      p2pRef.current?.leaveRoom();
      activeRoomSourceRef.current = null;
      setActiveRoomSource(null);
    }
    setPartyP2PPacket(null);
    setLocalBotHumanAlias(cleanAlias);
    setPartyExternalResult(null);
    setActivePartyRun(null);
    setPartySessionOpen(true);
    setActiveModal('party');
  };

  const handleLaunchPartyMinigame = useCallback(
    (variant: PartyMinigameId) => {
      if (localBotTimerRef.current !== null) {
        window.clearInterval(localBotTimerRef.current);
        localBotTimerRef.current = null;
      }
      setActivePartyRun(variant);
      activePartyRunRef.current = variant;
      setActiveModal('none');
      setLastResult(null);
      setSyncMessageKey('none');
      engineRef.current?.clearAdventureLevel();
      engineRef.current?.setMatchSeed(null);
      engineRef.current?.setMap(effectiveSelectedMap);

      if (variant === 'race' || variant === 'arena') {
        const safeCount = variant === 'arena' ? 3 : Math.max(1, Math.min(3, botCount || 3));
        const modeTag: MultiplayerMode = variant === 'arena' ? 'arena' : 'race';
        const bots = createBotPlayers(safeCount, botDifficulty, modeTag, [
          {
            id: 'local_human',
            alias: localBotHumanAlias || 'Player',
            skinId: effectiveSelectedSkin,
            color: '#38bdf8',
            isHost: true,
            y: 200,
            vy: 0,
            angle: 0,
            score: 0,
            alive: true,
            team: 'blue',
            activePowerUp: null,
          },
        ]);
        localBotRuntimesRef.current = initBotRuntimes(bots, botDifficulty);
        localBotElapsedRef.current = 0;
        setLocalBotMode(modeTag);
        setLocalBotPlayers(bots);
        setLocalBotMatchActive(true);
        localBotMatchActiveRef.current = true;
        engineRef.current?.syncRivalsList(bots, 'local_human');
        engineRef.current?.startPartyMinigame(variant, { team: 'blue' });
        const dtSec = 0.08;
        localBotTimerRef.current = window.setInterval(() => {
          if (!activePartyRunRef.current) return;
          if (hudGameStateRef.current !== 'PLAYING') return;
          localBotElapsedRef.current += dtSec;
          const nextStates: LanPlayerState[] = [];
          for (const rt of localBotRuntimesRef.current) {
            const st = stepBotFlight(
              rt,
              modeTag,
              dtSec,
              localBotElapsedRef.current,
              hudScoreRef.current,
            );
            nextStates.push(st);
            engineRef.current?.upsertRival(st);
          }
          setLocalBotPlayers(nextStates);
        }, 80);
      } else {
        setLocalBotMatchActive(false);
        localBotMatchActiveRef.current = false;
        setLocalBotPlayers([]);
        localBotRuntimesRef.current = [];
        engineRef.current?.syncRivalsList([], null);
        engineRef.current?.startPartyMinigame(variant);
      }
    },
    [botCount, botDifficulty, effectiveSelectedMap, effectiveSelectedSkin, localBotHumanAlias],
  );

  const handleCloseParty = useCallback(() => {
    if (localBotTimerRef.current !== null) {
      window.clearInterval(localBotTimerRef.current);
      localBotTimerRef.current = null;
    }
    setLocalBotMatchActive(false);
    localBotMatchActiveRef.current = false;
    setLocalBotPlayers([]);
    localBotRuntimesRef.current = [];
    setActivePartyRun(null);
    activePartyRunRef.current = null;
    if (activeRoomSourceRef.current === 'p2p' && lanRoomRef.current?.gameMode === 'party') {
      p2pRef.current?.leaveRoom();
      activeRoomSourceRef.current = null;
      setActiveRoomSource(null);
    }
    setPartyP2PPacket(null);
    setPartySessionOpen(false);
    setActiveModal('none');
    engineRef.current?.clearPartyMinigame();
    engineRef.current?.setMultiplayerMode('classic');
    engineRef.current?.syncRivalsList([], null);
    engineRef.current?.enterTitleMenu();
  }, []);

  const handleAwardPartyCoins = useCallback(
    (coins: number) => {
      if (coins <= 0) return;
      updateAchievementsAndSave((prev) => ({
        save: {
          ...prev,
          totalCoins: prev.totalCoins + coins,
          achievementStats: {
            ...prev.achievementStats,
            partyGames: prev.achievementStats.partyGames + 1,
          },
        },
      }));
    },
    [updateAchievementsAndSave],
  );

  const handleStartPlay = () => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    stopLocalBotMatch(true);
    setActiveModal('none');
    setLastResult(null);
    setSyncMessageKey('none');
    engineRef.current?.clearAdventureLevel();
    engineRef.current?.setMap(effectiveSelectedMap);
    engineRef.current?.prepareGame();
  };

  const handleStartAdventureLevel = (levelIndex: number) => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    stopLocalBotMatch(true);
    const def = getAdventureLevel(levelIndex);
    setActiveAdventureWorld(def.world);
    setActiveModal('none');
    setLastResult(null);
    setSyncMessageKey('none');
    engineRef.current?.setMatchSeed(null);
    engineRef.current?.startAdventureLevel(def);
  };

  const handleStartBoss = (world: number) => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    stopLocalBotMatch(true);
    setActiveAdventureWorld(world);
    setActiveModal('none');
    setLastResult(null);
    setSyncMessageKey('none');
    engineRef.current?.setMatchSeed(null);
    engineRef.current?.startBossBattle(world, false);
  };

  const handleStartBossRush = () => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    stopLocalBotMatch(true);
    setActiveModal('none');
    setLastResult(null);
    setSyncMessageKey('none');
    engineRef.current?.setMatchSeed(null);
    engineRef.current?.startBossBattle(1, true);
  };

  const handleRestartNow = () => {
    arcadeAudio.unlock();
    arcadeAudio.click();
    setActiveModal('none');
    const prevAdv = lastResult?.adventure;
    const prevBoss = lastResult?.boss;
    setLastResult(null);
    setSyncMessageKey('none');
    if (localBotMatchActiveRef.current) {
      startLocalBotMatch(localBotHumanAlias, localBotMode, botCount, botDifficulty);
      return;
    }
    if (prevBoss || engineRef.current?.isBossMode()) {
      if (prevBoss?.isBossRush) {
        engineRef.current?.startBossBattle(1, true);
      } else {
        const w = prevBoss?.world ?? hud.boss?.world ?? activeAdventureWorld;
        engineRef.current?.startBossBattle(w, false);
      }
      return;
    }
    if (prevAdv || engineRef.current?.isAdventureMode()) {
      const targetIdx = prevAdv ? prevAdv.levelIndex : hud.adventureProgress?.levelIndex ?? 0;
      engineRef.current?.startAdventureLevel(getAdventureLevel(targetIdx));
      return;
    }
    engineRef.current?.setMap(effectiveSelectedMap);
    engineRef.current?.prepareGame();
  };

  const handleReturnTitle = () => {
    arcadeAudio.click();
    stopLocalBotMatch(true);
    setActivePartyRun(null);
    activePartyRunRef.current = null;
    setPartySessionOpen(false);
    setActiveModal('none');
    setLastResult(null);
    setSyncMessageKey('none');
    engineRef.current?.clearPartyMinigame();
    engineRef.current?.clearAdventureLevel();
    engineRef.current?.setMap(effectiveSelectedMap);
    engineRef.current?.enterTitleMenu();
  };

  const openAdventureModal = () => {
    arcadeAudio.click();
    const targetWorld = lastResult?.adventure
      ? lastResult.adventure.world
      : Math.max(1, Math.min(ADVENTURE_WORLD_COUNT, effectiveAdventure.highestWorld));
    setActiveAdventureWorld(targetWorld);
    setActiveModal('adventure');
  };

  const openLeaderboardModal = () => {
    arcadeAudio.click();
    loadLeaderboard();
    setActiveModal('leaderboard');
  };

  const openSkinsModal = () => {
    arcadeAudio.click();
    setActiveModal('skins');
  };

  const resolveCurrentModeLabel = (): string => {
    if (activeModal !== 'none' && activeModal !== 'settings') {
      return activeModal;
    }
    if (hud.boss) {
      return hud.boss.isBossRush ? 'boss_rush' : `boss_world_${hud.boss.world}`;
    }
    if (hud.adventureProgress) {
      return `adventure_w${hud.adventureProgress.world}_s${hud.adventureProgress.stage}`;
    }
    if (hud.race) {
      return activeRoomSource === 'p2p' ? 'online_race' : 'lan_race';
    }
    if (hud.battle) {
      return activeRoomSource === 'p2p' ? 'online_battle' : 'lan_battle';
    }
    if (lanRoom?.status === 'playing' || localBotMatchActive) {
      const mode = localBotMatchActive ? localBotMode : (lanRoom?.gameMode ?? mpMode);
      const prefix = activeRoomSource === 'p2p' ? 'online' : localBotMatchActive ? 'bots' : 'lan';
      return `${prefix}_${mode}`;
    }
    if (hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED' || hud.gameState === 'GAME_OVER') {
      return `classic_${hud.gameState.toLowerCase()}`;
    }
    return 'title';
  };

  const openSettingsModal = () => {
    setLastActiveMode(resolveCurrentModeLabel());
    arcadeAudio.click();
    setActiveModal('settings');
  };

  const openAchievementsModal = () => {
    arcadeAudio.click();
    setActiveModal('achievements');
  };

  const openQuestsModal = () => {
    arcadeAudio.click();
    setTodayKey(getLocalDateKey());
    setActiveModal('quests');
  };

  const openLanModal = () => {
    arcadeAudio.click();
    setLanError(null);
    void lanRef.current?.fetchLocalIps().then(setLanLocalIps);
    setActiveModal('lan');
  };

  const startLanBusyWatchdog = (timeoutMs = 9000, isP2P = false) => {
    if (lanBusyTimerRef.current !== null) window.clearTimeout(lanBusyTimerRef.current);
    setLanBusy(true);
    lanBusyTimerRef.current = window.setTimeout(() => {
      lanBusyTimerRef.current = null;
      if (isP2P) {
        p2pRef.current?.leaveRoom();
      } else {
        lanRef.current?.cancelPending();
      }
      setLanBusy(false);
      const dict = TRANSLATIONS[localSaveRef.current.language];
      setLanError(isP2P ? dict.mpOnlineErrorTimeout : dict.lanErrorTimeout);
    }, timeoutMs);
  };

  const handleLanCancel = () => {
    if (lanBusyTimerRef.current !== null) {
      window.clearTimeout(lanBusyTimerRef.current);
      lanBusyTimerRef.current = null;
    }
    if (activeRoomSourceRef.current === 'p2p') {
      p2pRef.current?.leaveRoom();
    } else {
      lanRef.current?.cancelPending();
    }
    setLanBusy(false);
    setLanError(null);
  };

  const persistAlias = (alias: string) => {
    const updated: LocalSaveData = { ...localSaveRef.current, lanAlias: alias };
    localSaveRef.current = updated;
    setLocalSave(updated);
    saveLocalSave(updated);
  };

  const handleLanCreate = (alias: string) => {
    if (activeRoomSourceRef.current === 'p2p') {
      p2pRef.current?.leaveRoom(false);
    }
    activeRoomSourceRef.current = 'lan';
    setActiveRoomSource('lan');
    startLanBusyWatchdog(9000, false);
    setLanError(null);
    persistAlias(alias);
    void lanRef.current
      ?.createRoom(
        alias,
        effectiveSelectedSkin,
        effectiveSelectedMap,
        mpModeRef.current,
        raceLevelIndexRef.current,
        raceRandomRef.current,
      )
      .catch(() => {
        if (lanBusyTimerRef.current !== null) {
          window.clearTimeout(lanBusyTimerRef.current);
          lanBusyTimerRef.current = null;
        }
        setLanBusy(false);
        setLanError(TRANSLATIONS[localSaveRef.current.language].lanErrorConnect);
      });
  };

  const handleLanJoin = (code: string, alias: string, ip?: string) => {
    if (activeRoomSourceRef.current === 'p2p') {
      p2pRef.current?.leaveRoom(false);
    }
    activeRoomSourceRef.current = 'lan';
    setActiveRoomSource('lan');
    startLanBusyWatchdog(9000, false);
    setLanError(null);
    persistAlias(alias);
    void lanRef.current?.joinRoom(code, alias, effectiveSelectedSkin, ip).catch(() => {
      if (lanBusyTimerRef.current !== null) {
        window.clearTimeout(lanBusyTimerRef.current);
        lanBusyTimerRef.current = null;
      }
      setLanBusy(false);
      setLanError(TRANSLATIONS[localSaveRef.current.language].lanErrorConnect);
    });
  };

  const handleP2PCreate = (alias: string) => {
    if (activeRoomSourceRef.current === 'lan') {
      lanRef.current?.leaveRoom();
    }
    activeRoomSourceRef.current = 'p2p';
    setActiveRoomSource('p2p');
    startLanBusyWatchdog(14000, true);
    setLanError(null);
    persistAlias(alias);
    const modeForRoom: MultiplayerMode = mpModeRef.current;
    void p2pRef.current
      ?.createRoom(
        alias,
        effectiveSelectedSkin,
        effectiveSelectedMap,
        modeForRoom,
        raceLevelIndexRef.current,
        raceRandomRef.current,
      )
      .catch(() => {
        if (lanBusyTimerRef.current !== null) {
          window.clearTimeout(lanBusyTimerRef.current);
          lanBusyTimerRef.current = null;
        }
        setLanBusy(false);
        setLanError(TRANSLATIONS[localSaveRef.current.language].mpOnlineErrorFailed);
      });
  };

  const handleP2PJoin = (code: string, alias: string) => {
    if (activeRoomSourceRef.current === 'lan') {
      lanRef.current?.leaveRoom();
    }
    activeRoomSourceRef.current = 'p2p';
    setActiveRoomSource('p2p');
    startLanBusyWatchdog(14000, true);
    setLanError(null);
    persistAlias(alias);
    void p2pRef.current?.joinRoom(code, alias, effectiveSelectedSkin).catch(() => {
      if (lanBusyTimerRef.current !== null) {
        window.clearTimeout(lanBusyTimerRef.current);
        lanBusyTimerRef.current = null;
      }
      setLanBusy(false);
      setLanError(TRANSLATIONS[localSaveRef.current.language].mpOnlineErrorFailed);
    });
  };

  const handleLanStart = () => {
    arcadeAudio.click();
    if (activeRoomSourceRef.current === 'p2p') {
      p2pRef.current?.startMatch();
    } else {
      lanRef.current?.startMatch();
    }
  };

  const handleLanLeave = () => {
    arcadeAudio.click();
    if (activeRoomSourceRef.current === 'p2p') {
      p2pRef.current?.leaveRoom();
    } else {
      lanRef.current?.leaveRoom();
    }
    activeRoomSourceRef.current = null;
    setActiveRoomSource(null);
    engineRef.current?.clearRivals();
    engineRef.current?.setMatchSeed(null);
    engineRef.current?.setMultiplayerMode('classic');
  };

  const handleSendPartyPacket = useCallback((packet: PartyPacket) => {
    p2pRef.current?.sendPartyPacket(packet);
  }, []);

  const partyOnlineConfig = useMemo<PartyOnlineConfig | null>(() => {
    if (activeRoomSource !== 'p2p' || !lanRoom || lanRoom.gameMode !== 'party' || !lanSelfId) {
      return null;
    }
    return {
      room: lanRoom,
      selfId: lanSelfId,
      isHost: lanRoom.hostId === lanSelfId,
      incomingPacket: partyP2PPacket,
      onSendPacket: handleSendPartyPacket,
    };
  }, [activeRoomSource, lanRoom, lanSelfId, partyP2PPacket, handleSendPartyPacket]);

  const isWide = viewMode === 'wide';
  const frameSizeClass = isWide
    ? 'w-screen h-dvh rounded-none border-0'
    : 'aspect-[2/3] w-full max-w-[min(calc(100vw-1rem),calc((100dvh-1rem)*2/3))] rounded-2xl border-2 border-[#263854] arcade-shadow';

  return (
    <div
      className={`h-dvh w-screen overflow-hidden bg-[#0b1220] text-slate-100 flex items-center justify-center ${
        isWide ? 'p-0' : 'p-2'
      }`}
    >
      {/* Pure Gameplay Stage */}
      <div
        onPointerDown={handleCanvasPointerDown}
        className={`relative ${frameSizeClass} overflow-hidden select-none touch-none bg-[#4ec0ca] cursor-pointer`}
      >
        <canvas ref={canvasRef} className="w-full h-full block pixel-art" />

        {/* Minimal Gameplay-Only HUD */}
        <GameHud
          hud={hud}
          t={t}
          muted={effectiveMuted}
          viewMode={viewMode}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={handleToggleMute}
          onToggleViewMode={handleToggleViewMode}
        />

        {/* Corner Notifications (Achievements, Rank Up, LAN Steal) */}
        <ToastStack toasts={toasts} />

        {/* Live In-Game New Record Banner */}
        {newBestBanner && hud.gameState === 'PLAYING' && (
          <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center px-4">
            <div className="font-arcade text-xs sm:text-sm text-amber-300 text-pixel-shadow animate-arcade-pop tracking-wider">
              {t.floatNewBest}
            </div>
          </div>
        )}

        {/* TITLE_MENU Overlay */}
        {hud.gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 flex flex-col items-center justify-between py-10 sm:py-14 px-5 bg-gradient-to-b from-[#0b1220]/30 via-transparent to-[#0b1220]/55 animate-arcade-pop">
            <div className="text-center mt-4 space-y-2.5">
              <h1 className="font-arcade text-2xl sm:text-4xl text-amber-300 text-pixel-shadow leading-tight tracking-wide">
                {viewMode === 'wide' ? (
                  'PIXEL WING'
                ) : (
                  <>
                    PIXEL
                    <br />
                    WING
                  </>
                )}
              </h1>
              <div className="flex justify-center pt-0.5">
                <span className="inline-block font-arcade text-[10px] sm:text-xs text-yellow-300 text-pixel-shadow animate-splash-pulse tracking-tight select-none pointer-events-none">
                  {UPDATE_SPLASH_TEXT}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {t.subtitle}
              </p>
            </div>

            <div className="w-full max-w-[360px] flex flex-col items-center gap-2.5 mb-1">
              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStartPlay}
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs sm:text-sm tracking-wider transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  {t.play}
                </button>
                <button
                  type="button"
                  onClick={openAdventureModal}
                  className="w-full min-h-[48px] py-3 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-arcade text-[10px] sm:text-xs tracking-wide transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-1.5"
                >
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.advBtn}</span>
                  <span className="font-mono-tabular text-[10px] font-bold opacity-85">
                    {totalAdventureStars}★
                  </span>
                </button>
              </div>

              <div className="w-full grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={openLeaderboardModal}
                  className="py-2.5 px-2 rounded-lg bg-[#0b1220]/82 hover:bg-[#111c2d] border border-white/15 text-slate-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  {t.ranking}
                </button>
                <button
                  type="button"
                  onClick={openAchievementsModal}
                  className="py-2.5 px-2 rounded-lg bg-[#0b1220]/82 hover:bg-[#111c2d] border border-white/15 text-slate-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{t.achievementsBtn}</span>
                  <span className="text-[10px] font-mono-tabular text-amber-300/90">
                    {localSave.unlockedAchievements.length}/{ACHIEVEMENTS.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openLanModal}
                  className={`py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    lanRoom
                      ? 'bg-sky-500/25 border-sky-400/60 text-sky-100 hover:bg-sky-500/35'
                      : 'bg-[#0b1220]/82 hover:bg-[#111c2d] border-white/15 text-slate-100'
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                  {lanRoom ? `${t.lanBtn} · ${lanRoom.players.length}` : t.lanBtn}
                </button>
              </div>

              <div className="w-full grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={openQuestsModal}
                  className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    claimableQuestCount > 0
                      ? 'bg-amber-400/20 border-amber-400/70 text-amber-100 hover:bg-amber-400/30'
                      : 'bg-[#0b1220]/82 hover:bg-[#111c2d] border-white/15 text-slate-100'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{t.questsBtn}</span>
                  {claimableQuestCount > 0 && (
                    <span className="font-mono-tabular text-[10px] font-bold text-amber-200">
                      · {claimableQuestCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={openSkinsModal}
                  className="py-2 px-2 rounded-lg bg-[#0b1220]/82 hover:bg-[#111c2d] border border-white/15 text-slate-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                  {t.skins}
                </button>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="py-2 px-2 rounded-lg bg-[#0b1220]/82 hover:bg-[#111c2d] border border-white/15 text-slate-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Settings className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                  {t.settings}
                </button>
              </div>

              <div className="w-full bg-[#0b1220]/75 border border-white/10 rounded-xl px-3.5 py-2 text-center space-y-1.5">
                <p className="text-[11px] font-medium text-slate-200">{t.controlsHint}</p>
                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3 h-3 text-sky-300" aria-hidden="true" />
                    {t.shield}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Magnet className="w-3 h-3 text-purple-300" aria-hidden="true" />
                    {t.magnet}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-emerald-300" aria-hidden="true" />
                    {t.slowmo}
                  </span>
                </div>
              </div>
            </div>

            {/* Web / HTML only: "On Github" link in bottom-left corner */}
            {!isAndroidRuntime && (
              <a
                href={GITHUB_RELEASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => arcadeAudio.click()}
                className="fixed sm:absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0b1220]/88 hover:bg-[#17253b] border border-white/20 text-slate-100 text-xs font-medium tracking-wide transition-colors shadow-md whitespace-nowrap"
                style={{
                  marginBottom: 'var(--safe-bottom, 0px)',
                  marginLeft: 'var(--safe-left, 0px)',
                }}
                aria-label="On Github"
              >
                <svg
                  className="w-4 h-4 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
                <span>On Github</span>
              </a>
            )}

            {/* Android APK only: GitHub Release update prompt */}
            {isAndroidRuntime && updateInfo && updateDismissedTag !== updateInfo.tag && (
              <div className="fixed inset-x-3 bottom-3 z-40 max-w-sm mx-auto bg-[#111c2d] border border-amber-400/60 rounded-xl p-3.5 shadow-xl space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-arcade text-amber-300">
                      {language === 'en'
                        ? 'Update Available'
                        : language === 'pt'
                          ? 'Atualização Disponível'
                          : language === 'fr'
                            ? 'Mise à jour disponible'
                            : 'Nueva actualización'}
                    </div>
                    <p className="text-xs text-slate-200">
                      {language === 'en'
                        ? `Version ${updateInfo.version} is out on GitHub.`
                        : language === 'pt'
                          ? `Versão ${updateInfo.version} disponível no GitHub.`
                          : language === 'fr'
                            ? `La version ${updateInfo.version} est disponible sur GitHub.`
                            : `La versión ${updateInfo.version} ya está disponible en GitHub.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUpdateDismissedTag(updateInfo.tag);
                      try {
                        window.localStorage.setItem(UPDATE_DISMISS_KEY, updateInfo.tag);
                      } catch {
                        // ignore
                      }
                    }}
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                    aria-label="Cerrar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {updateStatusMsg && (
                  <p className="text-[11px] text-cyan-200 leading-snug">{updateStatusMsg}</p>
                )}

                <div className="flex items-center gap-2">
                  {updateInfo.apkUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        arcadeAudio.click();
                        const bridge = getPixelWingAndroidBridge();
                        const ok = bridge?.downloadAndInstallUpdate?.(
                          updateInfo.apkUrl!,
                          updateInfo.tag,
                        );
                        if (!ok) {
                          bridge?.openExternalUrl?.(updateInfo.htmlUrl);
                        }
                      }}
                      className="flex-1 min-h-[40px] py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      {language === 'en' ? 'Download APK' : 'Descargar APK'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      arcadeAudio.click();
                      getPixelWingAndroidBridge()?.openExternalUrl?.(updateInfo.htmlUrl);
                    }}
                    className="flex-1 min-h-[40px] py-2 px-3 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#263854] text-sky-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    GitHub
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* READY Overlay */}
        {hud.gameState === 'READY' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-20 px-6">
            <div className="text-center space-y-2">
              <p className="font-arcade text-xl sm:text-2xl text-white text-pixel-shadow">
                {t.readyTitle}
              </p>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {t.readyHint}
              </p>
            </div>
            <div className="bg-[#0b1220]/70 border border-white/15 rounded-lg px-3.5 py-2 text-xs text-slate-100 font-mono-tabular">
              {t.bestMark}: {effectiveBestScore}
            </div>
          </div>
        )}

        {/* PAUSED Overlay */}
        {hud.gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0b1220]/70 backdrop-blur-[2px] flex items-center justify-center p-5 animate-arcade-pop">
            <div className="w-full max-w-[270px] bg-[#111c2d] border border-[#263854] rounded-xl p-5 text-center space-y-4 arcade-shadow">
              <h2 className="font-arcade text-base text-amber-300">{t.pausedTitle}</h2>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t.resume}
                </button>
                <button
                  type="button"
                  onClick={handleRestartNow}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#17253b] hover:bg-[#203350] text-slate-100 font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.restart}
                </button>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#17253b] hover:bg-[#203350] text-emerald-300 font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  {t.settings}
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="w-full py-2 px-4 rounded-lg text-slate-300 hover:text-white text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  {t.home}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME_OVER Overlay */}
        {hud.gameState === 'GAME_OVER' && lastResult && (
          <div className="absolute inset-0 bg-[#0b1220]/72 backdrop-blur-[2px] flex items-center justify-center p-5 animate-arcade-pop">
            <div className="w-full max-w-[340px] bg-[#111c2d] border border-[#263854] rounded-xl p-5 space-y-4 arcade-shadow">
              {lastResult.boss ? (
                <>
                  <div className="text-center space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-rose-300">
                      {lastResult.boss.isBossRush ? (
                        <>
                          <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {t.bossRushTitle} · {lastResult.boss.bossesDefeated}/10
                          </span>
                        </>
                      ) : (
                        <>
                          <Skull className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {t.advWorldLabel(lastResult.boss.world)} · {t.bossNames[lastResult.boss.world]}
                          </span>
                        </>
                      )}
                    </div>
                    <h2
                      className={`font-arcade text-base ${
                        lastResult.boss.victory ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {lastResult.boss.victory ? t.bossVictoryTitle : t.bossDefeatTitle}
                    </h2>
                  </div>

                  <div className="flex flex-col items-center gap-2.5 py-3 border-y border-[#263854]">
                    {lastResult.boss.isBossRush ? (
                      <div className="font-arcade text-2xl text-amber-300 tabular-nums">
                        {lastResult.boss.bossesDefeated}/10
                      </div>
                    ) : (
                      <div className="flex items-center gap-2" aria-label={`${lastResult.boss.starsEarned}/3`}>
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-8 h-8 ${
                              lastResult.boss!.starsEarned >= n
                                ? 'text-amber-300 fill-amber-300'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-300">
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.advRewardBonus(lastResult.boss.bonusCoins ?? lastResult.coins)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-rose-300">
                        <Heart className="w-3.5 h-3.5 fill-rose-400" aria-hidden="true" />
                        {lastResult.boss.heartsLeft}/3
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-center text-slate-400 leading-snug">{syncMessage}</p>

                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleRestartNow}
                        className={`min-h-[42px] py-2.5 px-3 rounded-lg font-arcade text-[10px] tracking-wide transition-colors inline-flex items-center justify-center gap-1.5 ${
                          lastResult.boss.victory
                            ? 'bg-[#17253b] hover:bg-[#203350] text-slate-100 border border-[#263854]'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950 arcade-btn-shadow'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t.retry}
                      </button>
                      <button
                        type="button"
                        onClick={openAdventureModal}
                        className="min-h-[42px] py-2.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        {t.advLevelsBtn}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleReturnTitle}
                      className="min-h-[38px] py-2 px-3 rounded-lg text-slate-300 hover:text-white text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Home className="w-3.5 h-3.5" />
                      {t.home}
                    </button>
                  </div>
                </>
              ) : lastResult.adventure ? (
                <>
                  <div className="text-center space-y-1">
                    <div className="text-[11px] font-mono-tabular text-cyan-300">
                      {t.advWorldLabel(lastResult.adventure.world)} · {lastResult.adventure.world}-{lastResult.adventure.stage} · {t.mapNames[getAdventureLevel(lastResult.adventure.levelIndex).mapId]}
                    </div>
                    <h2
                      className={`font-arcade text-base ${
                        lastResult.adventure.cleared ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {lastResult.adventure.cleared ? t.advVictoryTitle : t.advFailedTitle}
                    </h2>
                  </div>

                  <div className="flex flex-col items-center gap-2.5 py-3 border-y border-[#263854]">
                    <div className="flex items-center gap-2" aria-label={`${lastResult.adventure.starsEarned}/3`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-8 h-8 ${
                            lastResult.adventure!.starsEarned >= n
                              ? 'text-amber-300 fill-amber-300'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-300">
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.advRewardBonus(lastResult.adventure.bonusCoins ?? lastResult.coins)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.points} {lastResult.score}</span>
                    </div>
                    {(lastResult.adventure.unlockedSkin || lastResult.adventure.unlockedMap) && (
                      <div className="flex flex-col items-center gap-1 pt-1">
                        {lastResult.adventure.unlockedSkin && (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                            <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" aria-hidden="true" />
                            {t.advSkinUnlocked(t.skinNames[lastResult.adventure.unlockedSkin])}
                          </div>
                        )}
                        {lastResult.adventure.unlockedMap && (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                            <MapPin className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                            {t.advMapUnlocked(t.mapNames[lastResult.adventure.unlockedMap])}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-center text-slate-400 leading-snug">{syncMessage}</p>

                  <div className="flex flex-col gap-2">
                    {lastResult.adventure.cleared &&
                    lastResult.adventure.levelIndex + 1 < ADVENTURE_TOTAL_LEVELS ? (
                      <button
                        type="button"
                        onClick={() => handleStartAdventureLevel(lastResult.adventure!.levelIndex + 1)}
                        className="w-full min-h-[44px] py-3 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-arcade text-xs tracking-wider transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {t.advNextLevel}
                      </button>
                    ) : null}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleRestartNow}
                        className={`min-h-[42px] py-2.5 px-3 rounded-lg font-arcade text-[10px] tracking-wide transition-colors inline-flex items-center justify-center gap-1.5 ${
                          lastResult.adventure.cleared
                            ? 'bg-[#17253b] hover:bg-[#203350] text-slate-100 border border-[#263854]'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950 arcade-btn-shadow'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t.retry}
                      </button>
                      <button
                        type="button"
                        onClick={openAdventureModal}
                        className="min-h-[42px] py-2.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        {t.advLevelsBtn}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleReturnTitle}
                      className="min-h-[38px] py-2 px-3 rounded-lg text-slate-300 hover:text-white text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Home className="w-3.5 h-3.5" />
                      {t.home}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-center space-y-1">
                    <h2 className="font-arcade text-base text-rose-400">{t.gameOverTitle}</h2>
                    {lastResult.isNewBest && (
                      <p className="text-xs font-semibold text-amber-300">{t.newBest}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3 border-y border-[#263854]">
                    <div className="flex flex-col items-center gap-1.5 min-w-[78px]">
                      <MedalBadge medal={lastResult.medal} size="lg" />
                      <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap">
                        {t.medals[lastResult.medal]}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2 text-right">
                      <div>
                        <div className="text-[11px] text-slate-400">{t.points}</div>
                        <div className="font-arcade text-xl text-white tabular-nums">
                          {lastResult.score}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-3 text-xs text-slate-300 font-mono-tabular">
                        <span>
                          {t.record} {effectiveBestScore}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                          {lastResult.coins}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-center text-slate-400 leading-snug">{syncMessage}</p>

                  {(lanRoom || localBotMatchActive) && (() => {
                    const effectiveMode: MultiplayerMode = lanRoom
                      ? (lanRoom.gameMode ?? mpMode)
                      : localBotMode;
                    const humanEntry: LanPlayerState = {
                      id: lanRoom ? (lanSelfId ?? 'local_human') : 'local_human',
                      alias: userProfile?.displayName || localBotHumanAlias || localSave.lanAlias || 'Player',
                      skinId: effectiveSelectedSkin,
                      color: '#facc15',
                      isHost: true,
                      y: 200,
                      vy: 0,
                      angle: 0,
                      score: lastResult.score,
                      alive: effectiveMode === 'race' ? true : false,
                      lives: lastResult.arena?.livesLeft ?? lastResult.battle?.livesLeft ?? 0,
                      ...(lastResult.arena ? { team: lastResult.arena.team } : {}),
                      raceLap: lastResult.race?.lap,
                      raceFinished: lastResult.race?.finished,
                      raceFinishMs: lastResult.race?.finishMs,
                      raceProgress: lastResult.race
                        ? lastResult.race.finished
                          ? lastResult.race.totalLaps
                          : Math.max(0, lastResult.race.lap - 0.5)
                        : undefined,
                      activePowerUp: null,
                    };
                    const participants: LanPlayerState[] = lanRoom
                      ? lanRoom.players.map((p) =>
                          p.id === lanSelfId
                            ? {
                                ...p,
                                score: Math.max(p.score, lastResult.score),
                                lives: lastResult.arena?.livesLeft ?? lastResult.battle?.livesLeft ?? p.lives,
                                team: lastResult.arena?.team ?? p.team,
                                raceLap: lastResult.race?.lap ?? p.raceLap,
                                raceFinished: lastResult.race?.finished ?? p.raceFinished,
                                raceFinishMs: lastResult.race?.finishMs ?? p.raceFinishMs,
                              }
                            : p,
                        )
                      : [humanEntry, ...localBotPlayers];
                    const { sorted, winner, reason } = computeMultiplayerStandings(
                      participants,
                      effectiveMode,
                    );
                    const myId = lanRoom ? lanSelfId : 'local_human';
                    const modeTag =
                      effectiveMode === 'battle'
                        ? t.mpModeBattle
                        : effectiveMode === 'arena'
                          ? t.mpModeArena
                          : effectiveMode === 'race'
                            ? t.mpModeRace
                            : effectiveMode === 'party'
                              ? t.mpModeParty
                              : t.mpModeClassic;
                    return (
                      <div className="bg-[#0b1220] border border-[#263854] rounded-lg px-3 py-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-sky-300">
                          <span className="inline-flex items-center gap-1 truncate">
                            {effectiveMode === 'race' && <Flag className="w-3 h-3 shrink-0" />}
                            {t.lanResultsTitle} · {modeTag}
                            {lanRoom ? ` · ${lanRoom.code}` : ''}
                          </span>
                          {effectiveMode === 'battle' && (
                            <span className="text-rose-300 shrink-0">
                              {reason === 'last_alive' ? t.mpWinnerLastAlive : t.mpWinnerHighScore}
                            </span>
                          )}
                          {effectiveMode === 'arena' && lastResult.arena && (
                            <span
                              className={`shrink-0 ${
                                lastResult.arena.victory ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {lastResult.arena.victory ? t.arenaVictory : t.arenaDefeat}
                            </span>
                          )}
                          {effectiveMode === 'race' && lastResult.race && (
                            <span className="text-amber-300 shrink-0">
                              {t.raceFinishLabel(lastResult.race.position, lastResult.race.totalPlayers)}
                            </span>
                          )}
                        </div>
                        {effectiveMode === 'arena' && lastResult.arena ? (
                          <div className="text-[11px] font-semibold text-amber-300">
                            {lastResult.arena.winnerTeam === 'blue' ? t.arenaTeamBlue : t.arenaTeamRed}{' '}
                            · {t.arenaHitsLabel(lastResult.arena.hitsLanded)}
                          </div>
                        ) : winner && (
                          <div className="text-[11px] font-semibold text-amber-300">
                            {t.mpWinnerLabel}: {winner.alias}
                            {effectiveMode === 'race'
                              ? winner.raceFinished
                                ? ` · ${((winner.raceFinishMs ?? 0) / 1000).toFixed(1)}s`
                                : ` · L${Math.min(3, winner.raceLap ?? 1)}/3`
                              : ` (${winner.score})`}
                          </div>
                        )}
                        <div className="space-y-0.5 max-h-28 overflow-y-auto pr-0.5">
                          {sorted.slice(0, 8).map((p, idx) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between text-[11px] font-mono-tabular"
                            >
                              <span
                                className={`truncate ${
                                  p.id === myId ? 'text-amber-200 font-bold' : 'text-slate-300'
                                }`}
                              >
                                #{idx + 1} {p.alias}
                                {effectiveMode === 'arena' && (p.team === 'blue' || p.team === 'red')
                                  ? ` [${p.team === 'blue' ? t.arenaTeamBlue : t.arenaTeamRed}]`
                                  : ''}
                                {p.isBot ? ` · ${t.mpBotTag}` : ''}
                              </span>
                              <span className="text-slate-200 shrink-0 ml-2">
                                {effectiveMode === 'race'
                                  ? p.raceFinished
                                    ? `${((p.raceFinishMs ?? 0) / 1000).toFixed(1)}s`
                                    : `L${Math.min(3, p.raceLap ?? 1)}/3`
                                  : effectiveMode === 'battle' || effectiveMode === 'arena'
                                    ? `${p.score} · ${p.lives ?? 0}/${BATTLE_MAX_LIVES}♥`
                                    : `${p.score} · ${p.alive ? t.lanAliveTag : t.lanOutTag}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (lanRoom && lanSelfId && lanRoom.hostId === lanSelfId) {
                          handleLanStart();
                        } else {
                          handleRestartNow();
                        }
                      }}
                      className="w-full py-3 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs tracking-wider transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {lanRoom && lanSelfId && lanRoom.hostId === lanSelfId
                        ? t.lanRematch
                        : t.playAgain}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={openQuestsModal}
                        className={`w-full min-h-[40px] py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 ${
                          claimableQuestCount > 0
                            ? 'bg-amber-400/20 border-amber-400/70 text-amber-100 hover:bg-amber-400/30'
                            : 'bg-[#17253b] hover:bg-[#203350] border-[#263854] text-amber-200'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>{t.questsBtn}</span>
                        {claimableQuestCount > 0 && (
                          <span className="font-mono-tabular text-[11px] font-bold text-amber-200">
                            · {claimableQuestCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={openAdventureModal}
                        className="w-full min-h-[40px] py-2 px-2.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                        <span>{t.advBtn}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={handleReturnTitle}
                        className="py-2 px-1.5 rounded-lg bg-[#17253b] hover:bg-[#203350] text-slate-200 text-[11px] font-medium transition-colors"
                      >
                        {t.home}
                      </button>
                      <button
                        type="button"
                        onClick={openLeaderboardModal}
                        className="py-2 px-1.5 rounded-lg bg-[#17253b] hover:bg-[#203350] text-amber-300 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1"
                      >
                        <Trophy className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.ranking}</span>
                      </button>
                      <button
                        type="button"
                        onClick={openSkinsModal}
                        className="py-2 px-1.5 rounded-lg bg-[#17253b] hover:bg-[#203350] text-sky-300 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1"
                      >
                        <Palette className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.skins}</span>
                      </button>
                      <button
                        type="button"
                        onClick={openSettingsModal}
                        className="py-2 px-1.5 rounded-lg bg-[#17253b] hover:bg-[#203350] text-emerald-300 text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1"
                      >
                        <Settings className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.settings}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Persistent Party Mode Modal (stays mounted while main-canvas minigames run) */}
      {partySessionOpen && (() => {
        const isPartyFullscreen = viewMode === 'wide' || isLandscape;
        return (
          <div
            className={
              activeModal === 'party' && !activePartyRun
                ? isPartyFullscreen
                  ? 'fixed inset-0 z-50 bg-[#0b1220] flex'
                  : 'fixed inset-0 z-50 bg-[#0b1220]/90 flex items-center justify-center p-3 sm:p-4'
                : 'hidden'
            }
            onClick={isPartyFullscreen ? undefined : handleCloseParty}
          >
            <div
              role="dialog"
              aria-modal="true"
              className={
                isPartyFullscreen
                  ? 'w-screen h-dvh bg-[#111c2d] p-2.5 sm:p-3 flex flex-col overflow-hidden'
                  : 'w-full max-w-lg max-h-[90dvh] bg-[#111c2d] border border-[#263854] rounded-2xl p-4 sm:p-5 flex flex-col overflow-hidden arcade-shadow animate-arcade-pop'
              }
              onClick={(e) => e.stopPropagation()}
            >
              <PartyModeModal
                t={t}
                playerAlias={userProfile?.displayName || localBotHumanAlias || localSave.lanAlias || 'Player'}
                playerSkin={effectiveSelectedSkin}
                botCount={botCount}
                botDifficulty={botDifficulty}
                boardRenderMode={localSave.graphics.partyBoardRender ?? '3d'}
                onChangeBoardRenderMode={(mode) => handleChangeGraphics({ partyBoardRender: mode })}
                online={partyOnlineConfig}
                fullscreen={isPartyFullscreen}
                onAwardCoins={handleAwardPartyCoins}
                onLaunchMinigame={handleLaunchPartyMinigame}
                externalMinigameResult={partyExternalResult}
                onClose={handleCloseParty}
              />
            </div>
          </div>
        );
      })()}

      {/* Modal: Ranking Global & Cuenta / Aspectos / Ajustes */}
      {activeModal !== 'none' && activeModal !== 'party' && (
        <div
          className="fixed inset-0 z-50 bg-[#0b1220]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveModal('none')}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md max-h-[85dvh] bg-[#111c2d] border border-[#263854] rounded-2xl p-5 flex flex-col overflow-hidden arcade-shadow animate-arcade-pop"
            onClick={(e) => e.stopPropagation()}
          >
            {activeModal === 'leaderboard' ? (
              <LeaderboardPanel
                t={t}
                entries={leaderboard}
                loading={lbLoading}
                error={lbError}
                currentUid={authUser?.uid ?? null}
                currentEmail={authUser?.email ?? null}
                userProfile={userProfile}
                localBestScore={effectiveBestScore}
                authStage={authStage}
                authLoading={authLoading || !authReady}
                authError={authError}
                authNotice={authNotice}
                resendCooldown={resendCooldown}
                onRefresh={loadLeaderboard}
                onSignInGoogle={handleSignIn}
                onEmailLogin={handleEmailLogin}
                onEmailRegister={handleEmailRegister}
                onPasswordReset={handlePasswordReset}
                onCheckEmailVerified={handleCheckEmailVerified}
                onResendVerification={handleResendVerification}
                onCompleteDisplayName={handleCompleteDisplayName}
                onClearAuthMessages={clearAuthMessages}
                onSignOut={handleSignOut}
                onUpdateDisplayName={handleUpdateDisplayName}
                onCloseMobile={() => setActiveModal('none')}
                cloudSyncError={cloudSyncError}
                cloudSyncBusy={cloudSyncBusy}
                onRetryCloudSync={handleRetryCloudSync}
              />
            ) : activeModal === 'adventure' ? (
              <AdventureModal
                t={t}
                adventure={effectiveAdventure}
                initialWorld={activeAdventureWorld}
                onStartLevel={handleStartAdventureLevel}
                onStartBoss={handleStartBoss}
                onStartBossRush={handleStartBossRush}
                onClose={() => setActiveModal('none')}
              />
            ) : activeModal === 'quests' ? (
              <DailyQuestsModal
                t={t}
                questState={effectiveDailyQuests}
                unlockedSkins={effectiveUnlockedSkins}
                onClaimQuest={handleClaimQuest}
                onClaimBonus={handleClaimBonusChest}
                onClose={() => setActiveModal('none')}
              />
            ) : activeModal === 'achievements' ? (
              <AchievementsModal
                t={t}
                unlockedIds={localSave.unlockedAchievements}
                evalContext={{
                  bestScore: effectiveBestScore,
                  totalCoins: effectiveTotalCoins,
                  gamesPlayed: effectiveGamesPlayed,
                  unlockedSkins: effectiveUnlockedSkins,
                  stats: localSave.achievementStats,
                  christmasActive,
                  adventure: effectiveAdventure,
                  unlockedAchievements: localSave.unlockedAchievements,
                }}
                onClose={() => setActiveModal('none')}
              />
            ) : activeModal === 'lan' ? (
              <LanModal
                t={t}
                mode={
                  activeRoomSource === 'p2p' || (!lanRoom && mpChannel === 'online_p2p')
                    ? 'p2p'
                    : lanMode
                }
                room={lanRoom}
                selfId={lanSelfId}
                initialAlias={userProfile?.displayName || localSave.lanAlias || 'Player'}
                localIps={lanLocalIps}
                error={lanError}
                busy={lanBusy}
                mpMode={mpMode}
                botCount={botCount}
                botDifficulty={botDifficulty}
                mpChannel={mpChannel}
                isVerifiedSignedIn={Boolean(authUser?.emailVerified)}
                p2pStatus={p2pStatus}
                p2pTransport={p2pTransport}
                unlockedRaceLevels={unlockedRaceLevels}
                raceRandom={raceRandom}
                raceLevelIndex={raceLevelIndex}
                onChangeRaceRandom={setRaceRandom}
                onChangeRaceLevelIndex={setRaceLevelIndex}
                onChangeMpChannel={(ch) => {
                  setLanError(null);
                  setMpChannel(ch);
                }}
                onChangeMpMode={setMpMode}
                onChangeBotCount={setBotCount}
                onChangeBotDifficulty={setBotDifficulty}
                onStartWithBots={handleStartWithBots}
                onStartParty={handleStartParty}
                onCreateRoom={handleLanCreate}
                onJoinRoom={handleLanJoin}
                onCreateP2PRoom={handleP2PCreate}
                onJoinP2PRoom={handleP2PJoin}
                onCancel={handleLanCancel}
                onStartMatch={handleLanStart}
                onLeaveRoom={handleLanLeave}
                onClose={() => {
                  if (lanBusy) handleLanCancel();
                  setActiveModal('none');
                }}
              />
            ) : activeModal === 'settings' ? (
              <SettingsModal
                t={t}
                language={language}
                graphics={graphics}
                showHaptics={false}
                modsCount={modStore.mods.length}
                onOpenMods={() => setActiveModal('mods')}
                reportBugUrl={buildBugReportUrl(
                  getPixelWingAndroidBridge()?.getAppVersion?.() || APP_VERSION,
                  detectBugReportPlatform(),
                  lastActiveMode,
                )}
                onOpenExternalUrl={
                  isAndroidRuntime
                    ? (url) => getPixelWingAndroidBridge()?.openExternalUrl?.(url)
                    : undefined
                }
                onChangeLanguage={handleChangeLanguage}
                onChangeGraphics={handleChangeGraphics}
                onClose={() => setActiveModal('none')}
                cloudSyncStatus={
                  !authUser
                    ? 'local'
                    : cloudSyncError
                      ? 'error'
                      : pendingCloudSync
                        ? 'pending'
                        : 'synced'
                }
                cloudSyncError={cloudSyncError}
                cloudSyncBusy={cloudSyncBusy}
                onSyncNow={handleRetryCloudSync}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            ) : activeModal === 'mods' ? (
              <ModsModal
                t={t}
                modStore={modStore}
                onInstallMod={handleInstallMod}
                onToggleMod={handleToggleMod}
                onDeleteMod={handleDeleteMod}
                onParseMod={validateAndParseModJson}
                onCopySuccess={() => arcadeAudio.click()}
                canCreateMods={isAndroidRuntime}
                onShareModJson={(filename, json) =>
                  Boolean(getPixelWingAndroidBridge()?.shareModJson?.(filename, json))
                }
                onClose={() => setActiveModal('settings')}
              />
            ) : (
              <div className="space-y-4 overflow-y-auto pr-0.5">
                <div className="flex items-center justify-between pb-3 border-b border-[#263854]">
                  <h2 className="text-sm font-semibold text-slate-100">{t.skinsModalTitle}</h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal('none')}
                    aria-label={t.closeAria}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2a42] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3 pb-3 border-b border-[#263854]">
                  <div>
                    <div className="text-xs text-slate-400 mb-0.5">{t.record}</div>
                    <div className="font-mono-tabular text-base font-bold text-white">
                      {effectiveBestScore}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-0.5">{t.coins}</div>
                    <div className="font-mono-tabular text-base font-bold text-amber-300">
                      {effectiveTotalCoins}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-0.5">{t.games}</div>
                    <div className="font-mono-tabular text-base font-bold text-slate-200">
                      {effectiveGamesPlayed}
                    </div>
                  </div>
                </div>
                <SkinSelector
                  t={t}
                  selectedSkin={effectiveSelectedSkin}
                  unlockedSkins={effectiveUnlockedSkins}
                  selectedMap={effectiveSelectedMap}
                  unlockedMaps={effectiveUnlockedMaps}
                  totalCoins={effectiveTotalCoins}
                  christmasActive={christmasActive}
                  bossRushBest={effectiveAdventure.bossRushBest ?? 0}
                  bossesDefeated={getDefeatedBossCount(effectiveAdventure)}
                  questsCompleted={effectiveDailyQuests.totalCompleted}
                  questBestStreak={effectiveDailyQuests.bestStreak}
                  raceWins={localSave.achievementStats.raceWins}
                  onSelectSkin={handleSelectSkin}
                  onSelectMap={handleSelectMap}
                  modSkins={getEnabledModSkins(modStore)}
                  activeModSkinKey={modStore.activeModSkinKey}
                  onSelectModSkin={handleSelectModSkin}
                  modMaps={getEnabledModMaps(modStore)}
                  activeModMapKey={modStore.activeModMapKey}
                  onSelectModMap={handleSelectModMap}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PixelWingApp />
    </ErrorBoundary>
  );
}

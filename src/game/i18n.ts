import type {
  AchievementId,
  AdventureGoalType,
  BirdSkinId,
  DailyQuestId,
  LanguageId,
  MapId,
  MedalId,
  TimePhaseId,
} from './types';
import type { BossAttackKind } from './bosses';

export const LANGUAGE_OPTIONS: { id: LanguageId; short: string; label: string }[] = [
  { id: 'es', short: 'ES', label: 'Español' },
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'pt', short: 'PT', label: 'Português' },
  { id: 'fr', short: 'FR', label: 'Français' },
];

export function isValidLanguage(value: unknown): value is LanguageId {
  return value === 'es' || value === 'en' || value === 'pt' || value === 'fr';
}

export function detectDeviceLanguage(): LanguageId {
  if (typeof navigator === 'undefined') return 'es';
  const raw = (navigator.language || (navigator.languages && navigator.languages[0]) || 'es')
    .toLowerCase()
    .slice(0, 2);
  if (raw === 'en' || raw === 'pt' || raw === 'fr' || raw === 'es') return raw;
  return 'es';
}

export interface TranslationStrings {
  subtitle: string;
  play: string;
  ranking: string;
  skins: string;
  settings: string;
  controlsHint: string;
  readyTitle: string;
  readyHint: string;
  bestMark: string;
  pausedTitle: string;
  resume: string;
  restart: string;
  home: string;
  gameOverTitle: string;
  newBest: string;
  points: string;
  record: string;
  playAgain: string;
  coins: string;
  games: string;
  level: string;
  classic: string;
  widescreen: string;
  toClassicAria: string;
  toWideAria: string;
  muteAria: string;
  unmuteAria: string;
  pauseAria: string;
  resumeAria: string;
  closeAria: string;
  scoreAria: string;
  shield: string;
  snow: string;
  shieldStack: (n: number) => string;
  magnet: string;
  slowmo: string;
  phases: Record<TimePhaseId, string>;
  medals: Record<MedalId, string>;
  skinNames: Record<BirdSkinId, string>;
  skinsModalTitle: string;
  skinSectionTitle: string;
  skinUnlockedTitle: (name: string) => string;
  skinLockedTitle: (name: string, cost: number) => string;
  shopTabSkins: string;
  shopTabMaps: string;
  mapSectionTitle: string;
  mapNames: Record<MapId, string>;
  mapUnlockedTitle: (name: string) => string;
  mapLockedTitle: (name: string, cost: number) => string;
  mapEquippedTag: string;
  leaderboardTitle: string;
  refreshAria: string;
  guestMode: string;
  localBest: (n: number) => string;
  signInGoogle: string;
  signingIn: string;
  signOut: string;
  editAliasAria: string;
  saveAliasAria: string;
  cancelAria: string;
  aliasPlaceholder: string;
  rankPos: (pos: number) => string;
  youTag: string;
  retry: string;
  lbEmptyTitle: string;
  lbEmptyHint: string;
  lbError: string;
  authSignInError: string;
  authSignOutError: string;
  authSyncError: string;
  cloudReadOnlyNotice: string;
  cloudRetrySync: string;
  syncSaving: string;
  syncPublished: string;
  syncSavedAccount: string;
  syncLocalFallback: string;
  syncSignInPrompt: string;
  settingsTitle: string;
  languageLabel: string;
  resolutionLabel: string;
  resLow: string;
  resMedium: string;
  resHigh: string;
  particlesLabel: string;
  partOff: string;
  partLow: string;
  partFull: string;
  backdropLabel: string;
  bgLow: string;
  bgFull: string;
  fpsLabel: string;
  fpsAuto: string;
  shakeLabel: string;
  hapticsLabel: string;
  reportBug: string;
  modsBtnLabel: string;
  modsTitle: string;
  modsSubtitle: string;
  modsImportFile: string;
  modsPasteJson: string;
  modsDownloadTemplate: string;
  modsCopyTemplate: string;
  modsCopied: string;
  modsInstallBtn: string;
  modsInstalledTitle: string;
  modsEmptyTitle: string;
  modsEmptyHint: string;
  modsRankingPausedNote: string;
  modsLocalSectionTitle: string;
  modsSkinsCount: (n: number) => string;
  modsMapsCount: (n: number) => string;
  modsDeleteAria: (name: string) => string;
  modInstalledMsg: (name: string) => string;
  modErrorByCode: Record<
    | 'invalid_json'
    | 'invalid_object'
    | 'invalid_id'
    | 'invalid_name'
    | 'invalid_skin'
    | 'invalid_map'
    | 'invalid_hex'
    | 'empty_mod'
    | 'max_mods',
    string
  >;
  modsCreateBtn: string;
  modCreatorTitle: string;
  modCreatorBack: string;
  modCreatorTabGeneral: string;
  modCreatorTabBirds: string;
  modCreatorTabMaps: string;
  modCreatorTabPhysics: string;
  modCreatorNameLabel: string;
  modCreatorIdLabel: string;
  modCreatorVersionLabel: string;
  modCreatorAuthorLabel: string;
  modCreatorDescLabel: string;
  modCreatorAddBird: string;
  modCreatorDuplicate: string;
  modCreatorAutoShade: string;
  modCreatorResetClassic: string;
  modCreatorAddMap: string;
  modCreatorResetDefault: string;
  modCreatorPreviewLabel: string;
  modCreatorPhysicsNote: string;
  modCreatorResetPhysics: string;
  modCreatorEmptyBirds: string;
  modCreatorEmptyMaps: string;
  modCreatorInstallLocal: string;
  modCreatorExportJson: string;
  modCreatorShareNative: string;
  modCreatorCopyJson: string;
  modCreatorSharedMsg: string;
  modCreatorExportedMsg: string;
  modCreatorTooLargeMsg: string;
  modCreatorBirdColorLabels: Record<
    'body' | 'bodyDark' | 'bodyLight' | 'belly' | 'wing' | 'beak' | 'beakDark' | 'outline',
    string
  >;
  modCreatorMapColorLabels: Record<
    | 'skyPreviewTop'
    | 'skyPreviewBottom'
    | 'horizonColor'
    | 'accentColor'
    | 'groundTop'
    | 'groundBody'
    | 'pipeBase'
    | 'pipeLight',
    string
  >;
  modCreatorPhysicsLabels: Record<
    'gravityScale' | 'flapScale' | 'speedScale' | 'gapScale' | 'maxFallScale',
    string
  >;
  on: string;
  off: string;
  floatStreak: (n: number) => string;
  floatOneLeft: string;
  floatSnowBreak: string;
  floatShieldBreak: string;
  floatSnowShield: string;
  floatShieldStack: string;
  floatMax: string;
  floatNewBest: string;
  floatStolen: string;
  floatRobbed: string;
  achievementsBtn: string;
  achievementsTitle: string;
  achFilterAll: string;
  achFilterGeneral: string;
  achFilterChristmas: string;
  achUnlockedCount: (done: number, total: number) => string;
  achUnlockedToast: string;
  achMasterToast: string;
  achNextChristmas: string;
  achUnlockedLabel: string;
  achNames: Record<AchievementId, { title: string; desc: string }>;
  rankUpToast: (rank: number, delta: number) => string;
  rankEnteredToast: (rank: number) => string;
  lanBtn: string;
  lanTitle: string;
  lanCreateRoom: string;
  lanJoinRoom: string;
  lanLeaveRoom: string;
  lanStartMatch: string;
  lanRematch: string;
  lanWaitingHost: string;
  lanAliasLabel: string;
  lanCodeLabel: string;
  lanCodePlaceholder: string;
  lanIpLabel: string;
  lanIpPlaceholder: string;
  lanRoomLabel: string;
  lanPlayersLabel: (n: number) => string;
  lanHostTag: string;
  lanModeWs: string;
  lanModeHttp: string;
  lanModeFirestore: string;
  lanModeBroadcast: string;
  lanModeAndroid: string;
  lanModeP2p: string;
  lanStealHint: string;
  lanResultsTitle: string;
  lanAliveTag: string;
  lanOutTag: string;
  lanErrorNotFound: string;
  lanErrorFull: string;
  lanErrorConnect: string;
  lanErrorNeedCode: string;
  lanErrorNeedIp: string;
  lanErrorTimeout: string;
  lanErrorAuthNeeded: string;
  lanConnecting: string;
  lanCancelBtn: string;
  lanStealToast: (target: string, power: string) => string;
  lanRobbedToast: (thief: string, power: string) => string;
  mpModeLabel: string;
  mpModeClassic: string;
  mpModeBattle: string;
  mpModeParty: string;
  mpModeClassicDesc: string;
  mpModeBattleDesc: string;
  mpModePartyDesc: string;
  mpBotsLabel: (n: number) => string;
  mpBotDiffLabel: string;
  mpDiffEasy: string;
  mpDiffNormal: string;
  mpDiffHard: string;
  mpPlayWithBots: string;
  mpPlayParty: string;
  mpBotTag: string;
  mpBattleLives: (n: number) => string;
  mpBattleRespawn: (n: number) => string;
  mpModeRace: string;
  mpModeRaceDesc: string;
  mpModeArena: string;
  mpModeArenaDesc: string;
  arenaTeamBlue: string;
  arenaTeamRed: string;
  arenaVictory: string;
  arenaDefeat: string;
  arenaHitsLabel: (n: number) => string;
  mpRaceTrackLabel: string;
  mpRaceTrackRandom: string;
  mpRaceLapLabel: (lap: number, total: number) => string;
  mpRaceTurnCue: string;
  raceTurnCue: string;
  raceFinishLabel: (pos: number, total: number) => string;
  itemLaser: string;
  itemTurbo: string;
  floatLaserHit: string;
  floatBounce: string;
  bossBadge: string;
  bossLockedDesc: string;
  bossRushTitle: string;
  bossRushLocked: string;
  bossRushBest: (n: number) => string;
  bossRushTransition: (world: number) => string;
  bossRushHeartUp: string;
  bossVictoryTitle: string;
  bossDefeatTitle: string;
  bossNames: Record<number, string>;
  bossAttackNames: Record<BossAttackKind, string>;
  mpWinnerLastAlive: string;
  mpWinnerHighScore: string;
  mpWinnerLabel: string;
  mpRoomSection: string;
  mpTabLocal: string;
  mpTabOnline: string;
  mpMaintenanceBadge: string;
  mpOnlineMaintenanceDesc: string;
  mpOnlineNeedAuth: string;
  mpOnlineCreateBtn: string;
  mpOnlineJoinBtn: string;
  mpOnlineConnecting: string;
  mpOnlineDirectReady: string;
  mpOnlineTurnReady: string;
  mpOnlineRelayReady: string;
  dataCloudTitle: string;
  dataExportBtn: string;
  dataImportBtn: string;
  dataSyncNowBtn: string;
  dataStatusSynced: string;
  dataStatusPending: string;
  dataStatusError: string;
  dataStatusLocal: string;
  dataExportOk: string;
  dataImportOk: string;
  dataImportErr: string;
  mpOnlineErrorFailed: string;
  mpOnlineErrorTimeout: string;
  partyTitle: string;
  partyRound: (cur: number, total: number) => string;
  partyRollDice: string;
  partyRolling: string;
  partyTurnLabel: (name: string) => string;
  partyStartMinigame: string;
  partyMinigameCoinRain: string;
  partyMinigameReflex: string;
  partyMinigamePipeSprint: string;
  partyMinigameCoinRainDesc: string;
  partyMinigameReflexDesc: string;
  partyMinigamePipeSprintDesc: string;
  partyMinigameRace: string;
  partyMinigameRaceDesc: string;
  partyMinigameArena: string;
  partyMinigameArenaDesc: string;
  partyWaitGreen: string;
  partyTapNow: string;
  partyTooEarly: string;
  partyNextRound: string;
  partyFinishTitle: string;
  partyRewardCoins: (n: number) => string;
  partyTileStart: string;
  partyTileCoins: string;
  partyTileTrap: string;
  partyTileBoost: string;
  partyTileBack: string;
  partyTileStar: string;
  partyTileMini: string;
  partyTileNormal: string;
  partyEventMsg: (name: string, detail: string) => string;
  partyTapToJump: string;
  partyCenterBonus: string;
  partyLeft: string;
  partyRight: string;
  partyPlayAgain: string;
  partyBoardLabel: string;
  partyBoard3d: string;
  partyBoard2d: string;
  partyBoardTvLite: string;
  partyCenterCam: string;
  partyWaitingTurn: (name: string) => string;
  partyWaitingResults: string;
  partyOutcomeWin: string;
  partyOutcomeLose: string;
  partyOutcomeRank: (rank: number, total: number) => string;
  partyContinueBtn: string;
  partyOnlineHostNote: string;
  partyFillBotsBtn: string;
  partyMoving: string;
  partyDiceHint: string;
  authOrEmail: string;
  authBackToOptions: string;
  authTabLogin: string;
  authTabRegister: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authConfirmPasswordLabel: string;
  authLoginBtn: string;
  authRegisterBtn: string;
  authForgotPassword: string;
  authResetTitle: string;
  authResetHint: string;
  authResetBtn: string;
  authResetSent: string;
  authVerifyTitle: string;
  authVerifyHint: (email: string) => string;
  authVerifyCheckBtn: string;
  authVerifyResendBtn: string;
  authVerifyResendWait: (sec: number) => string;
  authVerifyResent: string;
  authVerifyStillPending: string;
  authChooseNameTitle: string;
  authChooseNameHint: string;
  authChooseNameBtn: string;
  authErrInvalidEmail: string;
  authErrWeakPassword: string;
  authErrPasswordMismatch: string;
  authErrEmailInUse: string;
  authErrInvalidCreds: string;
  authErrTooManyRequests: string;
  authErrEmailDisabled: string;
  authErrNeedName: string;
  authErrGoogleAndroidNotReady: string;
  authErrGoogleCancelled: string;
  authErrPopupBlocked: string;
  authErrGeneric: string;
  questsBtn: string;
  questsTitle: string;
  questsResetIn: (time: string) => string;
  questsStreakLabel: (days: number) => string;
  questsDayShort: (day: number) => string;
  questsClaim: string;
  questsClaimed: string;
  questsInProgress: string;
  questsBonusTitle: string;
  questsBonusHint: string;
  questsBonusLocked: (done: number) => string;
  questsSkinExclusive: string;
  questsSkinGoalQuests: (goal: number) => string;
  questsSkinGoalStreak: (goal: number) => string;
  questsSkinUnlocked: string;
  questsToastDone: string;
  questsToastClaimed: (coins: number) => string;
  questsToastSkin: (name: string) => string;
  questsDiffEasy: string;
  questsDiffMedium: string;
  questsDiffHard: string;
  questNames: Record<DailyQuestId, { title: string; desc: string }>;
  advBtn: string;
  advTitle: string;
  advWorldLabel: (world: number) => string;
  advWorldShort: (world: number) => string;
  advStarsProgress: (done: number, max: number) => string;
  advWorldStars: (done: number, max: number) => string;
  advLockedWorld: (prevWorld: number) => string;
  advStageFinale: string;
  advMovingTag: string;
  advGoalLabel: (type: AdventureGoalType, target: number) => string;
  advGoalShort: (type: AdventureGoalType, cur: number, target: number) => string;
  advVictoryTitle: string;
  advFailedTitle: string;
  advNextLevel: string;
  advLevelsBtn: string;
  advRewardBonus: (coins: number) => string;
  advSkinUnlocked: (name: string) => string;
  advMapUnlocked: (name: string) => string;
  advToastWorldSkin: string;
  advToastWorldMap: string;
  skinAdvLockedTitle: (name: string, world: number) => string;
  skinAchLockedTitle: (name: string, req: string) => string;
  skinUnlockHowTitle: string;
  skinUnlockCoinsRemaining: (have: number, cost: number) => string;
  skinUnlockSeasonalNote: string;
  skinUnlockProgress: (current: number, goal: number) => string;
  skinUnlockTagCoins: string;
  skinUnlockTagQuests: string;
  skinUnlockTagAdventure: string;
  skinUnlockTagBossRush: string;
  skinUnlockTagAchievement: string;
  skinUnlockTagSeasonal: string;
  mapAdvLockedTitle: (name: string, world: number) => string;
  gamepadHint: string;
}

export const TRANSLATIONS: Record<LanguageId, TranslationStrings> = {
  es: {
    subtitle: 'Monedas · Power-ups · Dificultad progresiva',
    play: 'JUGAR',
    ranking: 'Ranking',
    skins: 'Aspectos',
    settings: 'Ajustes',
    controlsHint: 'Espacio, clic o toque para volar',
    readyTitle: '¡LISTO!',
    readyHint: 'Toca o pulsa Espacio para despegar',
    bestMark: 'Mejor marca',
    pausedTitle: 'PAUSA',
    resume: 'Reanudar',
    restart: 'Reiniciar',
    home: 'Inicio',
    gameOverTitle: 'FIN DE PARTIDA',
    newBest: '¡Nuevo récord personal!',
    points: 'Puntos',
    record: 'Récord',
    playAgain: 'Jugar de nuevo',
    coins: 'Monedas',
    games: 'Partidas',
    level: 'Nivel',
    classic: 'Clásico',
    widescreen: 'Widescreen',
    toClassicAria: 'Cambiar a modo clásico',
    toWideAria: 'Cambiar a modo widescreen',
    muteAria: 'Silenciar sonido',
    unmuteAria: 'Activar sonido',
    pauseAria: 'Pausar partida',
    resumeAria: 'Reanudar partida',
    closeAria: 'Cerrar',
    scoreAria: 'Puntuación',
    shield: 'Escudo',
    snow: 'Nieve',
    shieldStack: (n) => `Escudo ×${n}`,
    magnet: 'Imán',
    slowmo: 'Lento',
    phases: { day: 'Día', sunset: 'Atardecer', night: 'Noche' },
    medals: {
      none: 'Sin medalla',
      bronze: 'Bronce',
      silver: 'Plata',
      gold: 'Oro',
      platinum: 'Platino',
    },
    skinNames: {
      classic: 'Clásico',
      crimson: 'Carmesí',
      emerald: 'Esmeralda',
      sapphire: 'Zafiro',
      gold: 'Dorado',
      santa: 'Papá Noel',
      reindeer: 'Reno',
      snowman: 'Muñeco',
      phoenix: 'Fénix',
      celestial: 'Celestial',
      cup: 'Cup',
      mug: 'Mug',
      chalice: 'Chalice',
      dice: 'Dice',
      monarch: 'Monarca Verde',
      reactor: 'Ala Reactor',
      arachnid: 'Tejedor Carmesí',
      stormer: 'Heraldo Trueno',
      bones: 'Juez Azul',
      dealer: 'Vendedor Neón',
      angry_red: 'Cardenal Furioso',
      angry_yellow: 'Rayo Amarillo',
      angry_black: 'Bomba Negra',
      angry_blue: 'Azulejo Trío',
      jester: 'Bufón del Caos',
    },
    skinsModalTitle: 'Aspectos y estadísticas',
    skinSectionTitle: 'Aspecto del ave',
    skinUnlockedTitle: (name) => `${name} (desbloqueado)`,
    skinLockedTitle: (name, cost) => `${name} — requiere ${cost} monedas`,
    shopTabSkins: 'Aspectos',
    shopTabMaps: 'Lugares',
    mapSectionTitle: 'Elige tu lugar',
    mapNames: {
      default: 'Clásico',
      city: 'Ciudad',
      forest: 'Bosque',
      desert: 'Desierto',
      snow: 'Nieve',
      volcano: 'Volcán',
      ocean: 'Océano',
      factory: 'Fábrica',
      sky: 'Cielo',
      castle: 'Castillo Retro',
    },
    mapUnlockedTitle: (name) => `Equipar lugar ${name}`,
    mapLockedTitle: (name, cost) => `${name} — requiere ${cost} monedas`,
    mapEquippedTag: 'Activo',
    leaderboardTitle: 'Ranking global',
    refreshAria: 'Actualizar ranking',
    guestMode: 'Modo invitado',
    localBest: (n) => `Récord local: ${n}`,
    signInGoogle: 'Entrar con Google',
    signingIn: 'Entrando…',
    signOut: 'Salir',
    editAliasAria: 'Editar alias',
    saveAliasAria: 'Guardar alias',
    cancelAria: 'Cancelar',
    aliasPlaceholder: 'Tu alias',
    rankPos: (pos) => `Puesto #${pos}`,
    youTag: '(tú)',
    retry: 'Reintentar',
    lbEmptyTitle: 'Aún no hay puntuaciones publicadas',
    lbEmptyHint: 'Inicia sesión con Google y termina una partida para estrenar el ranking global.',
    lbError: 'No se pudo cargar el ranking global en este momento.',
    authSignInError: 'No se pudo iniciar sesión con Google. Intenta de nuevo.',
    authSignOutError: 'No se pudo cerrar la sesión.',
    authSyncError: 'Sesión iniciada, pero no se pudo sincronizar el perfil en línea.',
    cloudReadOnlyNotice: 'Nube en solo lectura por ahora; tu progreso se guarda en este dispositivo.',
    cloudRetrySync: 'Reintentar',
    syncSaving: 'Guardando en ranking global…',
    syncPublished: 'Publicado en el ranking global',
    syncSavedAccount: 'Partida guardada en tu cuenta',
    syncLocalFallback: 'Guardado localmente (error de conexión)',
    syncSignInPrompt: 'Inicia sesión desde Ranking para publicar tu récord',
    settingsTitle: 'Ajustes',
    languageLabel: 'Idioma',
    resolutionLabel: 'Resolución',
    resLow: 'Baja',
    resMedium: 'Media',
    resHigh: 'Alta',
    particlesLabel: 'Partículas',
    partOff: 'No',
    partLow: 'Bajas',
    partFull: 'Completas',
    backdropLabel: 'Detalle de fondo',
    bgLow: 'Bajo',
    bgFull: 'Completo',
    fpsLabel: 'Tasa de refresco (FPS)',
    fpsAuto: 'Auto',
    shakeLabel: 'Sacudida y destellos',
    hapticsLabel: 'Vibración háptica',
    reportBug: 'Reportar error',
    modsBtnLabel: 'Mods (JSON local)',
    modsTitle: 'Mods locales',
    modsSubtitle: 'Importa paquetes JSON para añadir skins, colores de mapas y ajustes de física locales.',
    modsImportFile: 'Importar JSON',
    modsPasteJson: 'Pegar JSON',
    modsDownloadTemplate: 'Plantilla JSON',
    modsCopyTemplate: 'Copiar',
    modsCopied: 'Copiado',
    modsInstallBtn: 'Validar e instalar',
    modsInstalledTitle: 'Mods instalados',
    modsEmptyTitle: 'Aún no tienes mods',
    modsEmptyHint: 'Descarga la plantilla JSON de ejemplo, edítala e impórtala aquí.',
    modsRankingPausedNote: 'Hay un mod de física activo: el envío al ranking global está pausado hasta desactivarlo.',
    modsLocalSectionTitle: 'Mods locales',
    modsSkinsCount: (n) => `${n} ${n === 1 ? 'skin' : 'skins'}`,
    modsMapsCount: (n) => `${n} ${n === 1 ? 'mapa' : 'mapas'}`,
    modsDeleteAria: (name) => `Eliminar mod ${name}`,
    modInstalledMsg: (name) => `Mod "${name}" instalado.`,
    modErrorByCode: {
      invalid_json: 'El archivo no contiene JSON válido.',
      invalid_object: 'El mod debe ser un objeto JSON.',
      invalid_id: 'El ID del mod solo admite letras, números, guiones y guion bajo.',
      invalid_name: 'Falta un nombre válido para el mod.',
      invalid_skin: 'Una skin del mod tiene formato inválido.',
      invalid_map: 'Un mapa del mod tiene formato inválido.',
      invalid_hex: 'Color hexadecimal inválido (usa #RRGGBB).',
      empty_mod: 'El mod debe incluir al menos una skin, un mapa o ajustes de física.',
      max_mods: 'Límite máximo de 20 mods alcanzado.',
    },
    modsCreateBtn: 'Crear mod',
    modCreatorTitle: 'Creador de mods',
    modCreatorBack: 'Volver',
    modCreatorTabGeneral: 'General',
    modCreatorTabBirds: 'Aves',
    modCreatorTabMaps: 'Mapas',
    modCreatorTabPhysics: 'Físicas',
    modCreatorNameLabel: 'Nombre del mod',
    modCreatorIdLabel: 'ID (archivo)',
    modCreatorVersionLabel: 'Versión',
    modCreatorAuthorLabel: 'Autor',
    modCreatorDescLabel: 'Descripción',
    modCreatorAddBird: 'Añadir ave',
    modCreatorDuplicate: 'Duplicar',
    modCreatorAutoShade: 'Auto-sombras',
    modCreatorResetClassic: 'Base clásica',
    modCreatorAddMap: 'Añadir mapa',
    modCreatorResetDefault: 'Base clásica',
    modCreatorPreviewLabel: 'Vista previa',
    modCreatorPhysicsNote: 'Si modificas la física, el ranking global se pausará mientras el mod esté activo.',
    modCreatorResetPhysics: 'Restablecer a 1.0x',
    modCreatorEmptyBirds: 'Aún no hay aves personalizadas. Añade una basada en la skin clásica.',
    modCreatorEmptyMaps: 'Aún no hay mapas personalizados. Añade uno para editar cielo, suelo y tubos.',
    modCreatorInstallLocal: 'Instalar',
    modCreatorExportJson: 'Descargar JSON',
    modCreatorShareNative: 'Compartir',
    modCreatorCopyJson: 'Copiar JSON',
    modCreatorSharedMsg: 'JSON listo para compartir.',
    modCreatorExportedMsg: 'Archivo JSON exportado.',
    modCreatorTooLargeMsg: 'El mod supera el tamaño máximo permitido (256 KB).',
    modCreatorBirdColorLabels: {
      body: 'Cuerpo',
      bodyDark: 'Sombra',
      bodyLight: 'Brillo',
      belly: 'Pecho',
      wing: 'Ala',
      beak: 'Pico',
      beakDark: 'Pico sombra',
      outline: 'Borde',
    },
    modCreatorMapColorLabels: {
      skyPreviewTop: 'Cielo arriba',
      skyPreviewBottom: 'Cielo abajo',
      horizonColor: 'Horizonte',
      accentColor: 'Acento',
      groundTop: 'Suelo borde',
      groundBody: 'Suelo base',
      pipeBase: 'Tubo base',
      pipeLight: 'Tubo luz',
    },
    modCreatorPhysicsLabels: {
      gravityScale: 'Gravedad',
      flapScale: 'Salto',
      speedScale: 'Velocidad',
      gapScale: 'Hueco tubos',
      maxFallScale: 'Caída máx.',
    },
    on: 'Sí',
    off: 'No',
    floatStreak: (n) => `+${n} RACHA!`,
    floatOneLeft: 'QUEDA 1!',
    floatSnowBreak: 'NIEVE!',
    floatShieldBreak: 'ESCUDO!',
    floatSnowShield: 'ESCUDO NIEVE',
    floatShieldStack: 'ESCUDO ×2!',
    floatMax: 'MÁXIMO',
    floatNewBest: '¡NUEVO RÉCORD!',
    floatStolen: '¡ROBADO!',
    floatRobbed: '¡ROBO!',
    achievementsBtn: 'Logros',
    achievementsTitle: 'Logros',
    achFilterAll: 'Todos',
    achFilterGeneral: 'Generales',
    achFilterChristmas: 'Navidad',
    achUnlockedCount: (done, total) => `${done} / ${total} desbloqueados`,
    achUnlockedToast: 'Logro desbloqueado',
    achMasterToast: '¡TODOS LOS LOGROS COMPLETADOS!',
    achNextChristmas: 'Próxima Navidad',
    achUnlockedLabel: 'Completado',
    achNames: {
      first_flight: { title: 'Primer vuelo', desc: 'Llega a 5 puntos' },
      airborne: { title: 'En el aire', desc: 'Llega a 15 puntos' },
      medal_bronze: { title: 'Medalla de Bronce', desc: 'Consigue 10 puntos' },
      medal_silver: { title: 'Plata brillante', desc: 'Consigue 25 puntos' },
      medal_gold: { title: 'Alas de Oro', desc: 'Consigue 50 puntos' },
      medal_platinum: { title: 'Leyenda Platino', desc: 'Consigue 85 puntos' },
      coin_run_10: { title: 'Bolsillos llenos', desc: '10 monedas en una partida' },
      streak_5: { title: 'Racha dorada', desc: 'Alcanza racha ×5' },
      coins_100: { title: 'Ahorrista', desc: '100 monedas totales' },
      coins_300: { title: 'Magnate alado', desc: '300 monedas totales' },
      shields_broken_3: { title: 'Intocable', desc: 'Rompe 3 escudos acumulados' },
      magnets_5: { title: 'Maestro del imán', desc: 'Recoge 5 imanes' },
      slowmos_5: { title: 'Cámara lenta', desc: 'Usa 5 relojes lentos' },
      games_15: { title: 'Persistente', desc: 'Juega 15 partidas' },
      skins_4: { title: 'Coleccionista', desc: 'Desbloquea 4 aspectos' },
      record_breaker: { title: 'Rompe récords', desc: 'Supera tu récord anterior' },
      lan_steal_1: { title: 'Manos rápidas', desc: 'Roba 1 poder en LAN' },
      lan_bandit: { title: 'Carterista del cielo', desc: 'Roba 5 poderes o juega 3 LAN' },
      xmas_first_snow: { title: 'Primera nevada', desc: 'Juega en Navidad' },
      xmas_snowball: { title: 'Escudo helado', desc: 'Recoge una bola de nieve' },
      xmas_double_shield: { title: 'Doble armadura', desc: 'Consigue escudo doble ×2' },
      xmas_skin_1: { title: 'Espíritu festivo', desc: '1 aspecto navideño' },
      xmas_skin_3: { title: 'Colección polar', desc: 'Los 3 aspectos navideños' },
      xmas_score_25: { title: 'Vuelo invernal', desc: 'Supera 25 pts en Navidad' },
      boss_first: { title: 'Cazador de jefes', desc: 'Derrota tu primer jefe de Aventura' },
      bosses_5: { title: 'Matagigantes', desc: 'Derrota 5 jefes distintos de Aventura' },
      bosses_10: { title: 'Azote de los reinos', desc: 'Derrota a los 10 jefes de Aventura' },
      boss_rush_run: { title: 'Racha imparable', desc: 'Supera 3 jefes seguidos en Boss Rush' },
      boss_rush_clear: { title: 'Monarca Supremo', desc: 'Completa todo el Boss Rush (10/10)' },
      laser_hits_10: { title: 'Puntería láser', desc: 'Conecta 10 disparos láser' },
      turbo_uses_5: { title: 'Velocidad luz', desc: 'Activa 5 Turbos' },
      race_played_3: { title: 'Corredor nato', desc: 'Completa 3 carreras multijugador' },
      race_win_1: { title: 'Primero en la meta', desc: 'Gana una carrera en 1.er lugar' },
      party_games_3: { title: 'Alma de la fiesta', desc: 'Juega 3 minijuegos de Party Mode' },
      all_achievements: { title: 'Leyenda de Pixel Wing', desc: 'Consigue todos los logros generales' },
    },
    rankUpToast: (rank, delta) => `¡Subiste al #${rank}! (+${delta})`,
    rankEnteredToast: (rank) => `¡Entraste al Top 25 en #${rank}!`,
    lanBtn: 'Multijugador',
    lanTitle: 'Multijugador',
    lanCreateRoom: 'Crear sala',
    lanJoinRoom: 'Unirse a sala',
    lanLeaveRoom: 'Salir de sala',
    lanStartMatch: 'Empezar',
    lanRematch: 'Revancha',
    lanWaitingHost: 'Esperando al anfitrión…',
    lanAliasLabel: 'Alias',
    lanCodeLabel: 'Código',
    lanCodePlaceholder: 'Ej. P7K4',
    lanIpLabel: 'IP del anfitrión (Wi-Fi)',
    lanIpPlaceholder: 'Ej. 192.168.1.25',
    lanRoomLabel: 'Sala',
    lanPlayersLabel: (n) => `Jugadores (${n}/8)`,
    lanHostTag: 'Anfitrión',
    lanModeWs: 'Red local Wi-Fi (WebSocket)',
    lanModeHttp: 'Red local / Web (HTTP)',
    lanModeFirestore: 'Nube multi-dispositivo (Firestore)',
    lanModeBroadcast: 'Local entre pestañas',
    lanModeAndroid: 'Wi-Fi directo (TCP)',
    lanModeP2p: 'Online P2P (WebRTC)',
    lanStealHint: 'Toca a un rival con poder activo para robárselo.',
    lanResultsTitle: 'Posiciones',
    lanAliveTag: 'Volando',
    lanOutTag: 'Fuera',
    lanErrorNotFound: 'No se encontró esa sala.',
    lanErrorFull: 'La sala está llena.',
    lanErrorConnect: 'No se pudo conectar a la sala.',
    lanErrorNeedCode: 'Introduce el código de sala.',
    lanErrorNeedIp: 'Introduce la IP del anfitrión.',
    lanErrorTimeout: 'Tiempo agotado. Verifica el código o tu conexión.',
    lanErrorAuthNeeded: 'Inicia sesión verificada en Ranking para salas entre dispositivos en modo web.',
    lanConnecting: 'Conectando…',
    lanCancelBtn: 'Cancelar',
    lanStealToast: (target, power) => `Robaste ${power} a ${target}`,
    lanRobbedToast: (thief, power) => `${thief} te robó ${power}`,
    mpModeLabel: 'Modo de juego',
    mpModeClassic: 'Clásico',
    mpModeBattle: 'Batalla (3♥)',
    mpModeParty: 'Party (16)',
    mpModeClassicDesc: 'Carrera por el mayor puntaje y robo de poderes.',
    mpModeBattleDesc: '3 vidas por jugador. Al morir conservas tu puntaje y sigues sumando.',
    mpModePartyDesc: 'Tablero de 16 casillas con dados y 5 minijuegos (incluye Carrera y Arena).',
    mpBotsLabel: (n) => `Bots: ${n}/7`,
    mpBotDiffLabel: 'Dificultad de bots',
    mpDiffEasy: 'Fácil',
    mpDiffNormal: 'Normal',
    mpDiffHard: 'Difícil',
    mpPlayWithBots: 'Jugar con bots',
    mpPlayParty: 'Iniciar Party',
    mpBotTag: 'BOT',
    mpBattleLives: (n) => `${n} vidas`,
    mpBattleRespawn: (n) => `-1 ♥ (${n})`,
    mpModeRace: 'Carrera',
    mpModeRaceDesc: '3 vueltas ida y vuelta (A-B-A) con varios caminos, Turbo y Rayo láser.',
    mpModeArena: 'Arena 2v2',
    mpModeArenaDesc: 'Máx. 4 jugadores en 2 equipos cara a cara. Disparo automático, 2 caminos de tubos y 3 vidas.',
    arenaTeamBlue: 'Azul',
    arenaTeamRed: 'Rojo',
    arenaVictory: '¡Victoria del equipo!',
    arenaDefeat: 'Derrota del equipo',
    arenaHitsLabel: (n) => `${n} impactos`,
    mpRaceTrackLabel: 'Pista (Aventura)',
    mpRaceTrackRandom: 'Aleatoria',
    mpRaceLapLabel: (lap, total) => `Vuelta ${lap}/${total}`,
    mpRaceTurnCue: '¡Giro lento!',
    raceTurnCue: '¡GIRO!',
    raceFinishLabel: (pos, total) => `#${pos} / ${total}`,
    itemLaser: 'Rayo láser',
    itemTurbo: 'Turbo',
    floatLaserHit: '¡FRENADO!',
    floatBounce: '¡REBOTE!',
    bossBadge: 'JEFE',
    bossLockedDesc: 'Supera el nivel 5 de esta zona para desbloquear.',
    bossRushTitle: 'Boss Rush',
    bossRushLocked: 'Derrota a 1 jefe para desbloquear',
    bossRushBest: (n) => `Mejor: ${n}/10`,
    bossRushTransition: (w) => `Siguiente zona · Mundo ${w}`,
    bossRushHeartUp: '+1 ♥',
    bossVictoryTitle: '¡Jefe derrotado!',
    bossDefeatTitle: '¡Derrotado!',
    bossNames: {
      1: 'Búho del Campo',
      2: 'Dron Metrópoli',
      3: 'Ent Ancestral',
      4: 'Escorpión Solar',
      5: 'Gólem Glacial',
      6: 'Wyrm de Lava',
      7: 'Kraken Abisal',
      8: 'Autómata Vapor',
      9: 'Serafín Astral',
      10: 'Rey Gárgola',
    },
    bossAttackNames: {
      volley: 'RÁFAGA',
      lanes_beam: 'LÁSER DOBLE',
      wave_orbs: 'ORBES ONDA',
      burst_spread: 'ABANICO',
      sweeping_laser: 'BARRIDO LÁSER',
      spiral_ring: 'ESPIRAL',
      cross_barrage: 'CRUCE DOBLE',
    },
    mpWinnerLastAlive: 'Último en pie',
    mpWinnerHighScore: 'Mayor puntaje',
    mpWinnerLabel: 'Ganador',
    mpRoomSection: 'Salas en línea / Wi-Fi',
    mpTabLocal: 'Local / Bots',
    mpTabOnline: 'Online P2P',
    mpMaintenanceBadge: '',
    mpOnlineMaintenanceDesc: 'Conexión directa P2P WebRTC para jugar desde cualquier red con código de sala.',
    mpOnlineNeedAuth: 'Inicia sesión con una cuenta verificada en Ranking para crear o unirte a salas Online P2P.',
    mpOnlineCreateBtn: 'Crear sala P2P',
    mpOnlineJoinBtn: 'Unirse P2P',
    mpOnlineConnecting: 'Negociando conexión directa P2P…',
    mpOnlineDirectReady: 'Canal P2P activo: datos directos entre jugadores.',
    mpOnlineTurnReady: 'Canal P2P activo vía TURN (compatible Safari/móvil).',
    mpOnlineRelayReady: 'Relé en la nube activo (fallback automático Safari ↔ Android).',
    dataCloudTitle: 'Datos y nube',
    dataExportBtn: 'Exportar JSON',
    dataImportBtn: 'Importar JSON',
    dataSyncNowBtn: 'Sincronizar',
    dataStatusSynced: 'Sincronizado',
    dataStatusPending: 'Pendiente',
    dataStatusError: 'Error al guardar',
    dataStatusLocal: 'Solo local',
    dataExportOk: 'Respaldo descargado.',
    dataImportOk: 'Respaldo fusionado correctamente.',
    dataImportErr: 'Archivo de respaldo no válido (máx. 256 KB).',
    mpOnlineErrorFailed: 'No se pudo establecer la conexión directa P2P.',
    mpOnlineErrorTimeout: 'Tiempo de espera P2P agotado. Intenta crear la sala de nuevo.',
    partyTitle: 'Modo Party',
    partyRound: (cur, total) => `Ronda ${cur}/${total}`,
    partyRollDice: 'Tirar dado',
    partyRolling: 'Girando…',
    partyTurnLabel: (name) => `Turno de ${name}`,
    partyStartMinigame: 'Jugar minijuego',
    partyMinigameCoinRain: 'Vuelo de Monedas',
    partyMinigameReflex: 'Brecha Precisa',
    partyMinigamePipeSprint: 'Sprint de Tubos',
    partyMinigameCoinRainDesc: 'Vuelo clásico con arcos de monedas y tubos amplios (15 s).',
    partyMinigameReflexDesc: 'Cruza el centro brillante de cada tubo estrecho (+3 bonus, 15 s).',
    partyMinigamePipeSprintDesc: 'Tubos clásicos cada vez más rápidos: suma +2 por cada tubo (15 s).',
    partyMinigameRace: 'Carrera Express',
    partyMinigameRaceDesc: 'Carrera rápida de 1 vuelta contra bots en el escenario principal (Turbo y láser hacia adelante).',
    partyMinigameArena: 'Arena Party',
    partyMinigameArenaDesc: 'Duelo 2v2 en el escenario principal con disparo automático y 3 vidas (35 s).',
    partyWaitGreen: 'Espera al verde…',
    partyTapNow: '¡AHORA!',
    partyTooEarly: '¡Demasiado pronto!',
    partyNextRound: 'Siguiente ronda',
    partyFinishTitle: 'Podio Party',
    partyRewardCoins: (n) => `+${n} monedas ganadas`,
    partyTileStart: 'INI',
    partyTileCoins: '+$',
    partyTileTrap: '-$',
    partyTileBoost: '+2',
    partyTileBack: '-1',
    partyTileStar: '★',
    partyTileMini: 'MG',
    partyTileNormal: '·',
    partyEventMsg: (name, detail) => `${name}: ${detail}`,
    partyTapToJump: 'Toca / Espacio para aletear',
    partyCenterBonus: '¡CENTRO +3!',
    partyLeft: 'Izq',
    partyRight: 'Der',
    partyPlayAgain: 'Jugar otra vez',
    partyBoardLabel: 'Tablero Party',
    partyBoard3d: '3D Voxel',
    partyBoard2d: '2D Renovado',
    partyBoardTvLite: 'TV Ligero',
    partyCenterCam: 'Centrar',
    partyWaitingTurn: (name) => `Esperando a ${name}…`,
    partyWaitingResults: 'Esperando puntajes de la sala…',
    partyOutcomeWin: '¡VICTORIA!',
    partyOutcomeLose: 'DERROTA',
    partyOutcomeRank: (rank, total) => `Puesto #${rank} de ${total}`,
    partyContinueBtn: 'Continuar',
    partyOnlineHostNote: 'Partida en línea: el anfitrión coordina turnos y dados.',
    partyFillBotsBtn: 'Rellenar con bots',
    partyMoving: 'Avanzando…',
    partyDiceHint: 'Arrastra para girar · D-Pad en TV',
    authOrEmail: 'Entrar con correo',
    authBackToOptions: 'Volver',
    authTabLogin: 'Entrar',
    authTabRegister: 'Crear cuenta',
    authEmailLabel: 'Correo electrónico',
    authEmailPlaceholder: 'tu@correo.com',
    authPasswordLabel: 'Contraseña',
    authConfirmPasswordLabel: 'Confirmar contraseña',
    authLoginBtn: 'Iniciar sesión',
    authRegisterBtn: 'Registrarme',
    authForgotPassword: '¿Olvidaste tu contraseña?',
    authResetTitle: 'Recuperar contraseña',
    authResetHint: 'Te enviaremos un enlace para restablecer tu clave.',
    authResetBtn: 'Enviar enlace',
    authResetSent: 'Revisa tu correo: te enviamos el enlace para cambiar la contraseña.',
    authVerifyTitle: 'Verifica tu correo',
    authVerifyHint: (email) => `Enviamos un enlace de verificación a ${email}. Ábrelo y luego pulsa comprobar.`,
    authVerifyCheckBtn: 'Ya verifiqué mi correo',
    authVerifyResendBtn: 'Reenviar correo',
    authVerifyResendWait: (sec) => `Reenviar (${sec}s)`,
    authVerifyResent: 'Correo de verificación reenviado.',
    authVerifyStillPending: 'Todavía no aparece verificado. Abre el enlace de tu bandeja o spam.',
    authChooseNameTitle: 'Elige tu nombre',
    authChooseNameHint: 'Este será tu nombre público en el ranking global (1 a 24 caracteres).',
    authChooseNameBtn: 'Guardar y entrar',
    authErrInvalidEmail: 'Introduce un correo electrónico válido.',
    authErrWeakPassword: 'La contraseña debe tener al menos 6 caracteres.',
    authErrPasswordMismatch: 'Las contraseñas no coinciden.',
    authErrEmailInUse: 'Ese correo ya está registrado. Inicia sesión.',
    authErrInvalidCreds: 'Correo o contraseña incorrectos.',
    authErrTooManyRequests: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
    authErrEmailDisabled: 'El acceso por correo aún no está habilitado en Firebase Console.',
    authErrNeedName: 'Escribe un nombre válido (1 a 24 caracteres).',
    authErrGoogleAndroidNotReady: 'Google en APK requiere registrar el SHA-1 en Firebase Console. Mientras tanto puedes entrar con correo.',
    authErrGoogleCancelled: 'Inicio de sesión con Google cancelado.',
    authErrPopupBlocked:
      'El navegador bloqueó la ventana de Google (común en Safari/iOS). Permite ventanas emergentes o entra con correo y contraseña.',
    authErrGeneric: 'No se pudo completar la acción. Inténtalo de nuevo.',
    questsBtn: 'Misiones',
    questsTitle: 'Misiones diarias',
    questsResetIn: (time) => `Reinicio en ${time}`,
    questsStreakLabel: (days) => `Racha ${days}/7`,
    questsDayShort: (day) => `D${day}`,
    questsClaim: 'Reclamar',
    questsClaimed: 'Reclamado',
    questsInProgress: 'En curso',
    questsBonusTitle: 'Cofre bonus diario',
    questsBonusHint: 'Completa las 3 misiones de hoy',
    questsBonusLocked: (done) => `${done}/3 misiones`,
    questsSkinExclusive: 'Exclusivo de misiones',
    questsSkinGoalQuests: (goal) => `${goal} misiones`,
    questsSkinGoalStreak: (goal) => `Racha ${goal} días`,
    questsSkinUnlocked: 'Desbloqueado',
    questsToastDone: '¡Misión completada!',
    questsToastClaimed: (coins) => `+${coins} monedas reclamadas`,
    questsToastSkin: (name) => `Skin exclusiva: ${name}`,
    questsDiffEasy: 'Fácil',
    questsDiffMedium: 'Media',
    questsDiffHard: 'Reto',
    questNames: {
      q_games_3: { title: 'Calentamiento', desc: 'Juega 3 partidas' },
      q_pipes_10: { title: 'Buen ritmo', desc: 'Pasa 10 tuberías' },
      q_coins_10: { title: 'Caza monedas', desc: 'Recoge 10 monedas' },
      q_score_8: { title: 'Despegue', desc: 'Alcanza 8 pts en una partida' },
      q_pipes_30: { title: 'Piloto hábil', desc: 'Pasa 30 tuberías' },
      q_coins_25: { title: 'Bolsa llena', desc: 'Recoge 25 monedas' },
      q_powerups_3: { title: 'Con poderes', desc: 'Usa 3 power-ups' },
      q_score_18: { title: 'Altura media', desc: 'Alcanza 18 pts en una partida' },
      q_score_30: { title: 'As del cielo', desc: 'Alcanza 30 pts en una partida' },
      q_streak_5: { title: 'Racha dorada', desc: 'Logra racha de 5 monedas' },
      q_shields_2: { title: 'Blindado', desc: 'Rompe 2 escudos sobrevividos' },
      q_coins_50: { title: 'Tesoro diario', desc: 'Recoge 50 monedas' },
    },
    advBtn: 'Aventura',
    advTitle: 'Modo aventura',
    advWorldLabel: (w) => `Mundo ${w}`,
    advWorldShort: (w) => `M${w}`,
    advStarsProgress: (d, m) => `${d}/${m} estrellas`,
    advWorldStars: (d, m) => `${d}/${m} ★ en este mundo`,
    advLockedWorld: (prev) => `Completa M${prev}`,
    advStageFinale: 'Final del mundo (A→B)',
    advMovingTag: 'Móviles',
    advGoalLabel: (type, target) =>
      type === 'coins'
        ? `Recoge ${target} monedas y llega a B`
        : type === 'pipes'
          ? `Supera ${target} tuberías y llega a B`
          : type === 'powerups'
            ? `Usa ${target} power-ups y llega a B`
            : 'Llega de A a B',
    advGoalShort: (type, cur, target) =>
      type === 'coins'
        ? `Monedas ${cur}/${target}`
        : type === 'pipes'
          ? `Tuberías ${cur}/${target}`
          : type === 'powerups'
            ? `Poderes ${cur}/${target}`
            : `Meta ${cur}/${target}`,
    advVictoryTitle: '¡NIVEL COMPLETADO!',
    advFailedTitle: 'INTENTA DE NUEVO',
    advNextLevel: 'Siguiente nivel',
    advLevelsBtn: 'Niveles',
    advRewardBonus: (c) => `+${c} monedas`,
    advSkinUnlocked: (name) => `Skin desbloqueada: ${name}`,
    advMapUnlocked: (name) => `Lugar desbloqueado: ${name}`,
    advToastWorldSkin: '¡Nueva skin 1930s!',
    advToastWorldMap: '¡Nuevo lugar desbloqueado!',
    skinAdvLockedTitle: (name, w) => `${name} — completa Mundo ${w} en Aventura`,
    skinAchLockedTitle: (name, req) => `${name} — ${req}`,
    skinUnlockHowTitle: 'Cómo desbloquear',
    skinUnlockCoinsRemaining: (have, cost) =>
      `${have} / ${cost} monedas (faltan ${Math.max(0, cost - have)})`,
    skinUnlockSeasonalNote: 'Disponible durante el evento de Navidad.',
    skinUnlockProgress: (current, goal) => `Progreso: ${current}/${goal}`,
    skinUnlockTagCoins: 'Monedas',
    skinUnlockTagQuests: 'Misiones',
    skinUnlockTagAdventure: 'Aventura',
    skinUnlockTagBossRush: 'Boss Rush',
    skinUnlockTagAchievement: 'Logro',
    skinUnlockTagSeasonal: 'Navidad',
    mapAdvLockedTitle: (name, w) => `${name} — completa Mundo ${w} en Aventura`,
    gamepadHint: 'Mando / TV: D-Pad mover · A elegir · B volver · LB/RB mundos',
  },
  en: {
    subtitle: 'Coins · Power-ups · Progressive difficulty',
    play: 'PLAY',
    ranking: 'Ranking',
    skins: 'Skins',
    settings: 'Settings',
    controlsHint: 'Space, click or tap to fly',
    readyTitle: 'READY!',
    readyHint: 'Tap or press Space to take off',
    bestMark: 'Best score',
    pausedTitle: 'PAUSED',
    resume: 'Resume',
    restart: 'Restart',
    home: 'Home',
    gameOverTitle: 'GAME OVER',
    newBest: 'New personal best!',
    points: 'Score',
    record: 'Best',
    playAgain: 'Play again',
    coins: 'Coins',
    games: 'Runs',
    level: 'Level',
    classic: 'Classic',
    widescreen: 'Widescreen',
    toClassicAria: 'Switch to classic mode',
    toWideAria: 'Switch to widescreen mode',
    muteAria: 'Mute audio',
    unmuteAria: 'Unmute audio',
    pauseAria: 'Pause game',
    resumeAria: 'Resume game',
    closeAria: 'Close',
    scoreAria: 'Score',
    shield: 'Shield',
    snow: 'Snow',
    shieldStack: (n) => `Shield ×${n}`,
    magnet: 'Magnet',
    slowmo: 'Slow',
    phases: { day: 'Day', sunset: 'Sunset', night: 'Night' },
    medals: {
      none: 'No medal',
      bronze: 'Bronze',
      silver: 'Silver',
      gold: 'Gold',
      platinum: 'Platinum',
    },
    skinNames: {
      classic: 'Classic',
      crimson: 'Crimson',
      emerald: 'Emerald',
      sapphire: 'Sapphire',
      gold: 'Gold',
      santa: 'Santa',
      reindeer: 'Reindeer',
      snowman: 'Snowman',
      phoenix: 'Phoenix',
      celestial: 'Celestial',
      cup: 'Cup',
      mug: 'Mug',
      chalice: 'Chalice',
      dice: 'Dice',
      monarch: 'Verdant Monarch',
      reactor: 'Arc Wing',
      arachnid: 'Crimson Weaver',
      stormer: 'Thunder Herald',
      bones: 'Blue Judge',
      dealer: 'Neon Dealer',
      angry_red: 'Furious Cardinal',
      angry_yellow: 'Yellow Bolt',
      angry_black: 'Black Bomb',
      angry_blue: 'Blue Trio',
      jester: 'Chaos Jester',
    },
    skinsModalTitle: 'Skins & stats',
    skinSectionTitle: 'Bird skin',
    skinUnlockedTitle: (name) => `${name} (unlocked)`,
    skinLockedTitle: (name, cost) => `${name} — requires ${cost} coins`,
    shopTabSkins: 'Skins',
    shopTabMaps: 'Places',
    mapSectionTitle: 'Choose a place',
    mapNames: {
      default: 'Classic',
      city: 'City',
      forest: 'Forest',
      desert: 'Desert',
      snow: 'Snow',
      volcano: 'Volcano',
      ocean: 'Ocean',
      factory: 'Factory',
      sky: 'Sky',
      castle: 'Retro Castle',
    },
    mapUnlockedTitle: (name) => `Equip ${name} place`,
    mapLockedTitle: (name, cost) => `${name} — requires ${cost} coins`,
    mapEquippedTag: 'Active',
    leaderboardTitle: 'Global ranking',
    refreshAria: 'Refresh ranking',
    guestMode: 'Guest mode',
    localBest: (n) => `Local best: ${n}`,
    signInGoogle: 'Sign in with Google',
    signingIn: 'Signing in…',
    signOut: 'Sign out',
    editAliasAria: 'Edit alias',
    saveAliasAria: 'Save alias',
    cancelAria: 'Cancel',
    aliasPlaceholder: 'Your alias',
    rankPos: (pos) => `Rank #${pos}`,
    youTag: '(you)',
    retry: 'Retry',
    lbEmptyTitle: 'No scores published yet',
    lbEmptyHint: 'Sign in with Google and finish a run to start the global ranking.',
    lbError: 'Could not load global ranking right now.',
    authSignInError: 'Could not sign in with Google. Try again.',
    authSignOutError: 'Could not sign out.',
    authSyncError: 'Signed in, but could not sync online profile.',
    cloudReadOnlyNotice: 'Cloud sync is read-only right now; your progress is saved locally.',
    cloudRetrySync: 'Retry',
    syncSaving: 'Saving to global ranking…',
    syncPublished: 'Published to global ranking',
    syncSavedAccount: 'Run saved to your account',
    syncLocalFallback: 'Saved locally (connection error)',
    syncSignInPrompt: 'Sign in from Ranking to publish your record',
    settingsTitle: 'Settings',
    languageLabel: 'Language',
    resolutionLabel: 'Resolution',
    resLow: 'Low',
    resMedium: 'Medium',
    resHigh: 'High',
    particlesLabel: 'Particles',
    partOff: 'Off',
    partLow: 'Low',
    partFull: 'Full',
    backdropLabel: 'Background detail',
    bgLow: 'Low',
    bgFull: 'Full',
    fpsLabel: 'Refresh rate (FPS)',
    fpsAuto: 'Auto',
    shakeLabel: 'Screen shake & flash',
    hapticsLabel: 'Haptic feedback',
    reportBug: 'Report bug',
    modsBtnLabel: 'Mods (Local JSON)',
    modsTitle: 'Local Mods',
    modsSubtitle: 'Import JSON packs to add custom bird skins, map themes, and local physics tweaks.',
    modsImportFile: 'Import JSON',
    modsPasteJson: 'Paste JSON',
    modsDownloadTemplate: 'JSON Template',
    modsCopyTemplate: 'Copy',
    modsCopied: 'Copied',
    modsInstallBtn: 'Validate & install',
    modsInstalledTitle: 'Installed mods',
    modsEmptyTitle: 'No mods installed yet',
    modsEmptyHint: 'Download the starter JSON template, tweak it, and import it here.',
    modsRankingPausedNote: 'A physics mod is active: global leaderboard upload is paused until disabled.',
    modsLocalSectionTitle: 'Local mods',
    modsSkinsCount: (n) => `${n} ${n === 1 ? 'skin' : 'skins'}`,
    modsMapsCount: (n) => `${n} ${n === 1 ? 'map' : 'maps'}`,
    modsDeleteAria: (name) => `Delete mod ${name}`,
    modInstalledMsg: (name) => `Mod "${name}" installed.`,
    modErrorByCode: {
      invalid_json: 'File is not valid JSON.',
      invalid_object: 'Mod must be a JSON object.',
      invalid_id: 'Mod ID may only use letters, numbers, dashes, and underscores.',
      invalid_name: 'Mod is missing a valid name.',
      invalid_skin: 'A mod skin entry is invalid.',
      invalid_map: 'A mod map entry is invalid.',
      invalid_hex: 'Invalid hex color (use #RRGGBB).',
      empty_mod: 'Mod must include at least one skin, map, or physics tweak.',
      max_mods: 'Maximum of 20 mods reached.',
    },
    modsCreateBtn: 'Create mod',
    modCreatorTitle: 'Mod Creator',
    modCreatorBack: 'Back',
    modCreatorTabGeneral: 'General',
    modCreatorTabBirds: 'Birds',
    modCreatorTabMaps: 'Maps',
    modCreatorTabPhysics: 'Physics',
    modCreatorNameLabel: 'Mod name',
    modCreatorIdLabel: 'ID (filename)',
    modCreatorVersionLabel: 'Version',
    modCreatorAuthorLabel: 'Author',
    modCreatorDescLabel: 'Description',
    modCreatorAddBird: 'Add bird',
    modCreatorDuplicate: 'Duplicate',
    modCreatorAutoShade: 'Auto-shade',
    modCreatorResetClassic: 'Classic base',
    modCreatorAddMap: 'Add map',
    modCreatorResetDefault: 'Classic base',
    modCreatorPreviewLabel: 'Preview',
    modCreatorPhysicsNote: 'Tweaking physics pauses global leaderboard submission while this mod is active.',
    modCreatorResetPhysics: 'Reset to 1.0x',
    modCreatorEmptyBirds: 'No custom birds yet. Add one starting from the classic default skin.',
    modCreatorEmptyMaps: 'No custom maps yet. Add one to customize sky, ground, and pipes.',
    modCreatorInstallLocal: 'Install',
    modCreatorExportJson: 'Download JSON',
    modCreatorShareNative: 'Share',
    modCreatorCopyJson: 'Copy JSON',
    modCreatorSharedMsg: 'JSON ready to share.',
    modCreatorExportedMsg: 'JSON file exported.',
    modCreatorTooLargeMsg: 'Mod exceeds the maximum allowed size (256 KB).',
    modCreatorBirdColorLabels: {
      body: 'Body',
      bodyDark: 'Shadow',
      bodyLight: 'Highlight',
      belly: 'Belly',
      wing: 'Wing',
      beak: 'Beak',
      beakDark: 'Beak shade',
      outline: 'Outline',
    },
    modCreatorMapColorLabels: {
      skyPreviewTop: 'Sky top',
      skyPreviewBottom: 'Sky bottom',
      horizonColor: 'Horizon',
      accentColor: 'Accent',
      groundTop: 'Ground top',
      groundBody: 'Ground base',
      pipeBase: 'Pipe base',
      pipeLight: 'Pipe light',
    },
    modCreatorPhysicsLabels: {
      gravityScale: 'Gravity',
      flapScale: 'Flap',
      speedScale: 'Speed',
      gapScale: 'Pipe gap',
      maxFallScale: 'Max fall',
    },
    on: 'On',
    off: 'Off',
    floatStreak: (n) => `+${n} STREAK!`,
    floatOneLeft: '1 LEFT!',
    floatSnowBreak: 'SNOW!',
    floatShieldBreak: 'SHIELD!',
    floatSnowShield: 'SNOW SHIELD',
    floatShieldStack: 'SHIELD ×2!',
    floatMax: 'MAX',
    floatNewBest: 'NEW RECORD!',
    floatStolen: 'STOLEN!',
    floatRobbed: 'ROBBED!',
    achievementsBtn: 'Badges',
    achievementsTitle: 'Achievements',
    achFilterAll: 'All',
    achFilterGeneral: 'General',
    achFilterChristmas: 'Christmas',
    achUnlockedCount: (done, total) => `${done} / ${total} unlocked`,
    achUnlockedToast: 'Achievement unlocked',
    achMasterToast: 'ALL ACHIEVEMENTS COMPLETED!',
    achNextChristmas: 'Next Christmas',
    achUnlockedLabel: 'Unlocked',
    achNames: {
      first_flight: { title: 'First flight', desc: 'Reach 5 points' },
      airborne: { title: 'Airborne', desc: 'Reach 15 points' },
      medal_bronze: { title: 'Bronze Medal', desc: 'Score 10 points' },
      medal_silver: { title: 'Bright Silver', desc: 'Score 25 points' },
      medal_gold: { title: 'Golden Wings', desc: 'Score 50 points' },
      medal_platinum: { title: 'Platinum Legend', desc: 'Score 85 points' },
      coin_run_10: { title: 'Full pockets', desc: '10 coins in one run' },
      streak_5: { title: 'Golden streak', desc: 'Reach ×5 streak' },
      coins_100: { title: 'Saver', desc: '100 total coins' },
      coins_300: { title: 'Winged tycoon', desc: '300 total coins' },
      shields_broken_3: { title: 'Untouchable', desc: 'Break 3 shields total' },
      magnets_5: { title: 'Magnet master', desc: 'Collect 5 magnets' },
      slowmos_5: { title: 'Slow motion', desc: 'Use 5 slow-mo clocks' },
      games_15: { title: 'Persistent', desc: 'Play 15 games' },
      skins_4: { title: 'Collector', desc: 'Unlock 4 skins' },
      record_breaker: { title: 'Record breaker', desc: 'Beat your previous best' },
      lan_steal_1: { title: 'Quick hands', desc: 'Steal 1 power in LAN' },
      lan_bandit: { title: 'Sky bandit', desc: 'Steal 5 powers or play 3 LAN' },
      xmas_first_snow: { title: 'First snow', desc: 'Play during Christmas' },
      xmas_snowball: { title: 'Icy shield', desc: 'Collect a snowball' },
      xmas_double_shield: { title: 'Double armor', desc: 'Get double ×2 shield' },
      xmas_skin_1: { title: 'Festive spirit', desc: '1 Christmas skin' },
      xmas_skin_3: { title: 'Polar collection', desc: 'All 3 Christmas skins' },
      xmas_score_25: { title: 'Winter flight', desc: 'Score over 25 in Christmas' },
      boss_first: { title: 'Boss hunter', desc: 'Defeat your first Adventure boss' },
      bosses_5: { title: 'Giant slayer', desc: 'Defeat 5 different Adventure bosses' },
      bosses_10: { title: 'Realm bane', desc: 'Defeat all 10 Adventure bosses' },
      boss_rush_run: { title: 'Unstoppable streak', desc: 'Clear 3 bosses in a row in Boss Rush' },
      boss_rush_clear: { title: 'Supreme Monarch', desc: 'Complete all of Boss Rush (10/10)' },
      laser_hits_10: { title: 'Laser focus', desc: 'Land 10 laser shots' },
      turbo_uses_5: { title: 'Light speed', desc: 'Activate 5 Turbos' },
      race_played_3: { title: 'Born racer', desc: 'Complete 3 multiplayer races' },
      race_win_1: { title: 'First across', desc: 'Win a race in 1st place' },
      party_games_3: { title: 'Life of the party', desc: 'Play 3 Party Mode minigames' },
      all_achievements: { title: 'Pixel Wing Legend', desc: 'Unlock all general achievements' },
    },
    rankUpToast: (rank, delta) => `Climbed to #${rank}! (+${delta})`,
    rankEnteredToast: (rank) => `Entered Top 25 at #${rank}!`,
    lanBtn: 'Multiplayer',
    lanTitle: 'Multiplayer',
    lanCreateRoom: 'Create room',
    lanJoinRoom: 'Join room',
    lanLeaveRoom: 'Leave room',
    lanStartMatch: 'Start',
    lanRematch: 'Rematch',
    lanWaitingHost: 'Waiting for host…',
    lanAliasLabel: 'Alias',
    lanCodeLabel: 'Code',
    lanCodePlaceholder: 'e.g. P7K4',
    lanIpLabel: 'Host IP (Wi-Fi)',
    lanIpPlaceholder: 'e.g. 192.168.1.25',
    lanRoomLabel: 'Room',
    lanPlayersLabel: (n) => `Players (${n}/8)`,
    lanHostTag: 'Host',
    lanModeWs: 'Local Wi-Fi (WebSocket)',
    lanModeHttp: 'Local / Web (HTTP)',
    lanModeFirestore: 'Cloud cross-device (Firestore)',
    lanModeBroadcast: 'Local browser tabs',
    lanModeAndroid: 'Direct Wi-Fi (TCP)',
    lanModeP2p: 'Online P2P (WebRTC)',
    lanStealHint: 'Touch a rival with an active power to steal it.',
    lanResultsTitle: 'Standings',
    lanAliveTag: 'Flying',
    lanOutTag: 'Out',
    lanErrorNotFound: 'Room not found.',
    lanErrorFull: 'Room is full.',
    lanErrorConnect: 'Could not connect to room.',
    lanErrorNeedCode: 'Enter the room code.',
    lanErrorNeedIp: 'Enter the host IP address.',
    lanErrorTimeout: 'Connection timed out. Check the code or your connection.',
    lanErrorAuthNeeded: 'Sign in with a verified account in Ranking for cross-device web rooms.',
    lanConnecting: 'Connecting…',
    lanCancelBtn: 'Cancel',
    lanStealToast: (target, power) => `Stole ${power} from ${target}`,
    lanRobbedToast: (thief, power) => `${thief} stole your ${power}`,
    mpModeLabel: 'Game mode',
    mpModeClassic: 'Classic',
    mpModeBattle: 'Battle (3♥)',
    mpModeParty: 'Party (16)',
    mpModeClassicDesc: 'Race for the highest score and steal power-ups.',
    mpModeBattleDesc: '3 lives each. Keep your score on death and keep climbing.',
    mpModePartyDesc: '16-tile board with dice rolls and 5 minigames (incl. Race & Arena).',
    mpBotsLabel: (n) => `Bots: ${n}/7`,
    mpBotDiffLabel: 'Bot difficulty',
    mpDiffEasy: 'Easy',
    mpDiffNormal: 'Normal',
    mpDiffHard: 'Hard',
    mpPlayWithBots: 'Play with bots',
    mpPlayParty: 'Start Party',
    mpBotTag: 'BOT',
    mpBattleLives: (n) => `${n} lives`,
    mpBattleRespawn: (n) => `-1 ♥ (${n})`,
    mpModeRace: 'Race',
    mpModeRaceDesc: '3 back-and-forth laps (A-B-A) with multi-gap pipes, Turbo and Laser.',
    mpModeArena: 'Arena 2v2',
    mpModeArenaDesc: 'Up to 4 players split into 2 side-by-side teams. Auto-fire, 2-lane pipes, 3 lives.',
    arenaTeamBlue: 'Blue',
    arenaTeamRed: 'Red',
    arenaVictory: 'Team Victory!',
    arenaDefeat: 'Team Defeat',
    arenaHitsLabel: (n) => `${n} hits`,
    mpRaceTrackLabel: 'Track (Adventure)',
    mpRaceTrackRandom: 'Random',
    mpRaceLapLabel: (lap, total) => `Lap ${lap}/${total}`,
    mpRaceTurnCue: 'Turning around!',
    raceTurnCue: 'TURN!',
    raceFinishLabel: (pos, total) => `#${pos} / ${total}`,
    itemLaser: 'Laser Beam',
    itemTurbo: 'Turbo',
    floatLaserHit: 'SLOWED!',
    floatBounce: 'BOUNCE!',
    bossBadge: 'BOSS',
    bossLockedDesc: 'Clear stage 5 of this world to unlock.',
    bossRushTitle: 'Boss Rush',
    bossRushLocked: 'Defeat 1 boss to unlock',
    bossRushBest: (n) => `Best: ${n}/10`,
    bossRushTransition: (w) => `Next zone · World ${w}`,
    bossRushHeartUp: '+1 ♥',
    bossVictoryTitle: 'Boss Defeated!',
    bossDefeatTitle: 'Defeated!',
    bossNames: {
      1: 'Meadow Owl',
      2: 'Metro Drone',
      3: 'Ancient Ent',
      4: 'Sun Scorpion',
      5: 'Glacial Golem',
      6: 'Lava Wyrm',
      7: 'Abyss Kraken',
      8: 'Steam Automaton',
      9: 'Astral Seraph',
      10: 'Gargoyle King',
    },
    bossAttackNames: {
      volley: 'VOLLEY',
      lanes_beam: 'TWIN BEAM',
      wave_orbs: 'WAVE ORBS',
      burst_spread: 'SPREAD',
      sweeping_laser: 'LASER SWEEP',
      spiral_ring: 'SPIRAL',
      cross_barrage: 'CROSSFIRE',
    },
    mpWinnerLastAlive: 'Last standing',
    mpWinnerHighScore: 'Highest score',
    mpWinnerLabel: 'Winner',
    mpRoomSection: 'Online / Wi-Fi rooms',
    mpTabLocal: 'Local / Bots',
    mpTabOnline: 'Online P2P',
    mpMaintenanceBadge: '',
    mpOnlineMaintenanceDesc: 'Direct WebRTC P2P connection to play from any network with a room code.',
    mpOnlineNeedAuth: 'Sign in with a verified account in Ranking to create or join Online P2P rooms.',
    mpOnlineCreateBtn: 'Create P2P room',
    mpOnlineJoinBtn: 'Join P2P',
    mpOnlineConnecting: 'Negotiating direct P2P link…',
    mpOnlineDirectReady: 'P2P channel active: direct peer-to-peer data.',
    mpOnlineTurnReady: 'P2P channel active via TURN (Safari/mobile friendly).',
    mpOnlineRelayReady: 'Cloud relay active (auto fallback Safari ↔ Android).',
    dataCloudTitle: 'Data & cloud',
    dataExportBtn: 'Export JSON',
    dataImportBtn: 'Import JSON',
    dataSyncNowBtn: 'Sync now',
    dataStatusSynced: 'Synced',
    dataStatusPending: 'Pending',
    dataStatusError: 'Save error',
    dataStatusLocal: 'Local only',
    dataExportOk: 'Backup downloaded.',
    dataImportOk: 'Backup merged successfully.',
    dataImportErr: 'Invalid backup file (max 256 KB).',
    mpOnlineErrorFailed: 'Could not establish direct P2P connection.',
    mpOnlineErrorTimeout: 'P2P connection timed out. Try creating the room again.',
    partyTitle: 'Party Mode',
    partyRound: (cur, total) => `Round ${cur}/${total}`,
    partyRollDice: 'Roll dice',
    partyRolling: 'Rolling…',
    partyTurnLabel: (name) => `${name}'s turn`,
    partyStartMinigame: 'Play minigame',
    partyMinigameCoinRain: 'Coin Flight',
    partyMinigameReflex: 'Precision Gap',
    partyMinigamePipeSprint: 'Pipe Sprint',
    partyMinigameCoinRainDesc: 'Classic flight with coin arcs and wide pipes (15s).',
    partyMinigameReflexDesc: 'Fly through the glowing center of tight gaps (+3 bonus, 15s).',
    partyMinigamePipeSprintDesc: 'Accelerating classic pipes: +2 per cleared pipe (15s).',
    partyMinigameRace: 'Express Race',
    partyMinigameRaceDesc: 'Fast 1-lap sprint against bots on the main stage (Turbo & forward laser).',
    partyMinigameArena: 'Party Arena',
    partyMinigameArenaDesc: '2v2 side-by-side duel on the main stage with auto-fire and 3 lives (35s).',
    partyWaitGreen: 'Wait for green…',
    partyTapNow: 'NOW!',
    partyTooEarly: 'Too early!',
    partyNextRound: 'Next round',
    partyFinishTitle: 'Party Podium',
    partyRewardCoins: (n) => `+${n} coins earned`,
    partyTileStart: 'GO',
    partyTileCoins: '+$',
    partyTileTrap: '-$',
    partyTileBoost: '+2',
    partyTileBack: '-1',
    partyTileStar: '★',
    partyTileMini: 'MG',
    partyTileNormal: '·',
    partyEventMsg: (name, detail) => `${name}: ${detail}`,
    partyTapToJump: 'Tap / Space to flap',
    partyCenterBonus: 'CENTER +3!',
    partyLeft: 'Left',
    partyRight: 'Right',
    partyPlayAgain: 'Play again',
    partyBoardLabel: 'Party Board',
    partyBoard3d: '3D Voxel',
    partyBoard2d: '2D Renewed',
    partyBoardTvLite: 'TV Lite',
    partyCenterCam: 'Center',
    partyWaitingTurn: (name) => `Waiting for ${name}…`,
    partyWaitingResults: 'Waiting for room scores…',
    partyOutcomeWin: 'VICTORY!',
    partyOutcomeLose: 'DEFEAT',
    partyOutcomeRank: (rank, total) => `Rank #${rank} of ${total}`,
    partyContinueBtn: 'Continue',
    partyOnlineHostNote: 'Online match: host coordinates turns and dice rolls.',
    partyFillBotsBtn: 'Fill with bots',
    partyMoving: 'Moving…',
    partyDiceHint: 'Drag to orbit · D-Pad on TV',
    authOrEmail: 'Sign in with email',
    authBackToOptions: 'Back',
    authTabLogin: 'Sign in',
    authTabRegister: 'Create account',
    authEmailLabel: 'Email',
    authEmailPlaceholder: 'you@email.com',
    authPasswordLabel: 'Password',
    authConfirmPasswordLabel: 'Confirm password',
    authLoginBtn: 'Sign in',
    authRegisterBtn: 'Sign up',
    authForgotPassword: 'Forgot your password?',
    authResetTitle: 'Reset password',
    authResetHint: 'We will send you a link to reset your password.',
    authResetBtn: 'Send link',
    authResetSent: 'Check your email: we sent a password reset link.',
    authVerifyTitle: 'Verify your email',
    authVerifyHint: (email) => `We sent a verification link to ${email}. Open it and then tap verify.`,
    authVerifyCheckBtn: 'I verified my email',
    authVerifyResendBtn: 'Resend email',
    authVerifyResendWait: (sec) => `Resend (${sec}s)`,
    authVerifyResent: 'Verification email sent again.',
    authVerifyStillPending: 'Still unverified. Open the link in your inbox or spam folder.',
    authChooseNameTitle: 'Choose your name',
    authChooseNameHint: 'This will be your public name on the global ranking (1–24 chars).',
    authChooseNameBtn: 'Save and continue',
    authErrInvalidEmail: 'Please enter a valid email address.',
    authErrWeakPassword: 'Password must be at least 6 characters.',
    authErrPasswordMismatch: 'Passwords do not match.',
    authErrEmailInUse: 'That email is already registered. Please sign in.',
    authErrInvalidCreds: 'Invalid email or password.',
    authErrTooManyRequests: 'Too many attempts. Please wait and try again.',
    authErrEmailDisabled: 'Email sign-in is not yet enabled in Firebase Console.',
    authErrNeedName: 'Enter a valid name (1 to 24 characters).',
    authErrGoogleAndroidNotReady: 'Google in the APK needs the SHA-1 registered in Firebase Console. You can use email sign-in in the meantime.',
    authErrGoogleCancelled: 'Google sign-in cancelled.',
    authErrPopupBlocked:
      'Your browser blocked the Google popup (common on Safari/iOS). Allow popups or sign in with email and password.',
    authErrGeneric: 'Could not complete the request. Try again.',
    questsBtn: 'Quests',
    questsTitle: 'Daily quests',
    questsResetIn: (time) => `Resets in ${time}`,
    questsStreakLabel: (days) => `Streak ${days}/7`,
    questsDayShort: (day) => `D${day}`,
    questsClaim: 'Claim',
    questsClaimed: 'Claimed',
    questsInProgress: 'Active',
    questsBonusTitle: 'Daily bonus chest',
    questsBonusHint: 'Finish all 3 quests today',
    questsBonusLocked: (done) => `${done}/3 quests`,
    questsSkinExclusive: 'Quest exclusive',
    questsSkinGoalQuests: (goal) => `${goal} quests`,
    questsSkinGoalStreak: (goal) => `${goal}-day streak`,
    questsSkinUnlocked: 'Unlocked',
    questsToastDone: 'Quest completed!',
    questsToastClaimed: (coins) => `+${coins} coins claimed`,
    questsToastSkin: (name) => `Exclusive skin: ${name}`,
    questsDiffEasy: 'Easy',
    questsDiffMedium: 'Medium',
    questsDiffHard: 'Challenge',
    questNames: {
      q_games_3: { title: 'Warm-up', desc: 'Play 3 runs' },
      q_pipes_10: { title: 'Smooth flow', desc: 'Clear 10 pipes' },
      q_coins_10: { title: 'Coin hunter', desc: 'Collect 10 coins' },
      q_score_8: { title: 'Takeoff', desc: 'Score 8 in one run' },
      q_pipes_30: { title: 'Skilled flyer', desc: 'Clear 30 pipes' },
      q_coins_25: { title: 'Heavy pouch', desc: 'Collect 25 coins' },
      q_powerups_3: { title: 'Powered up', desc: 'Collect 3 power-ups' },
      q_score_18: { title: 'Cruising', desc: 'Score 18 in one run' },
      q_score_30: { title: 'Sky ace', desc: 'Score 30 in one run' },
      q_streak_5: { title: 'Golden streak', desc: 'Hit a ×5 coin streak' },
      q_shields_2: { title: 'Shield breaker', desc: 'Survive 2 shield breaks' },
      q_coins_50: { title: 'Daily hoard', desc: 'Collect 50 coins' },
    },
    advBtn: 'Adventure',
    advTitle: 'Adventure mode',
    advWorldLabel: (w) => `World ${w}`,
    advWorldShort: (w) => `W${w}`,
    advStarsProgress: (d, m) => `${d}/${m} stars`,
    advWorldStars: (d, m) => `${d}/${m} ★ in this world`,
    advLockedWorld: (prev) => `Clear W${prev}`,
    advStageFinale: 'World finale (A→B)',
    advMovingTag: 'Moving',
    advGoalLabel: (type, target) =>
      type === 'coins'
        ? `Collect ${target} coins and reach B`
        : type === 'pipes'
          ? `Clear ${target} pipes and reach B`
          : type === 'powerups'
            ? `Use ${target} power-ups and reach B`
            : 'Fly from A to B',
    advGoalShort: (type, cur, target) =>
      type === 'coins'
        ? `Coins ${cur}/${target}`
        : type === 'pipes'
          ? `Pipes ${cur}/${target}`
          : type === 'powerups'
            ? `Powers ${cur}/${target}`
            : `Goal ${cur}/${target}`,
    advVictoryTitle: 'STAGE CLEAR!',
    advFailedTitle: 'TRY AGAIN',
    advNextLevel: 'Next stage',
    advLevelsBtn: 'Stages',
    advRewardBonus: (c) => `+${c} coins`,
    advSkinUnlocked: (name) => `Skin unlocked: ${name}`,
    advMapUnlocked: (name) => `Place unlocked: ${name}`,
    advToastWorldSkin: 'New 1930s skin!',
    advToastWorldMap: 'New place unlocked!',
    skinAdvLockedTitle: (name, w) => `${name} — clear World ${w} in Adventure`,
    skinAchLockedTitle: (name, req) => `${name} — ${req}`,
    skinUnlockHowTitle: 'How to unlock',
    skinUnlockCoinsRemaining: (have, cost) =>
      `${have} / ${cost} coins (${Math.max(0, cost - have)} left)`,
    skinUnlockSeasonalNote: 'Available during the Christmas event.',
    skinUnlockProgress: (current, goal) => `Progress: ${current}/${goal}`,
    skinUnlockTagCoins: 'Coins',
    skinUnlockTagQuests: 'Quests',
    skinUnlockTagAdventure: 'Adventure',
    skinUnlockTagBossRush: 'Boss Rush',
    skinUnlockTagAchievement: 'Achievement',
    skinUnlockTagSeasonal: 'Christmas',
    mapAdvLockedTitle: (name, w) => `${name} — clear World ${w} in Adventure`,
    gamepadHint: 'Controller / TV: D-Pad move · A select · B back · LB/RB worlds',
  },
  pt: {
    subtitle: 'Moedas · Power-ups · Dificuldade progressiva',
    play: 'JOGAR',
    ranking: 'Ranking',
    skins: 'Visuais',
    settings: 'Ajustes',
    controlsHint: 'Espaço, clique ou toque para voar',
    readyTitle: 'PRONTO!',
    readyHint: 'Toque ou pressione Espaço para decolar',
    bestMark: 'Melhor marca',
    pausedTitle: 'PAUSA',
    resume: 'Continuar',
    restart: 'Reiniciar',
    home: 'Início',
    gameOverTitle: 'FIM DE JOGO',
    newBest: 'Novo recorde pessoal!',
    points: 'Pontos',
    record: 'Recorde',
    playAgain: 'Jogar novamente',
    coins: 'Moedas',
    games: 'Partidas',
    level: 'Nível',
    classic: 'Clássico',
    widescreen: 'Widescreen',
    toClassicAria: 'Mudar para modo clássico',
    toWideAria: 'Mudar para modo widescreen',
    muteAria: 'Silenciar áudio',
    unmuteAria: 'Ativar áudio',
    pauseAria: 'Pausar jogo',
    resumeAria: 'Continuar jogo',
    closeAria: 'Fechar',
    scoreAria: 'Pontuação',
    shield: 'Escudo',
    snow: 'Neve',
    shieldStack: (n) => `Escudo ×${n}`,
    magnet: 'Ímã',
    slowmo: 'Lento',
    phases: { day: 'Dia', sunset: 'Pôr do sol', night: 'Noite' },
    medals: {
      none: 'Sem medalha',
      bronze: 'Bronze',
      silver: 'Prata',
      gold: 'Ouro',
      platinum: 'Platina',
    },
    skinNames: {
      classic: 'Clássico',
      crimson: 'Carmesim',
      emerald: 'Esmeralda',
      sapphire: 'Safira',
      gold: 'Dourado',
      santa: 'Papai Noel',
      reindeer: 'Rena',
      snowman: 'Boneco',
      phoenix: 'Fênix',
      celestial: 'Celestial',
      cup: 'Cup',
      mug: 'Mug',
      chalice: 'Chalice',
      dice: 'Dice',
      monarch: 'Monarca Verde',
      reactor: 'Asa Reator',
      arachnid: 'Tecelão Carmesim',
      stormer: 'Arauto Trovão',
      bones: 'Juiz Azul',
      dealer: 'Vendedor Neon',
      angry_red: 'Cardeal Furioso',
      angry_yellow: 'Raio Amarelo',
      angry_black: 'Bomba Negra',
      angry_blue: 'Azulejo Trio',
      jester: 'Bobo do Caos',
    },
    skinsModalTitle: 'Visuais e estatísticas',
    skinSectionTitle: 'Visual do pássaro',
    skinUnlockedTitle: (name) => `${name} (desbloqueado)`,
    skinLockedTitle: (name, cost) => `${name} — requer ${cost} moedas`,
    shopTabSkins: 'Visuais',
    shopTabMaps: 'Lugares',
    mapSectionTitle: 'Escolha um lugar',
    mapNames: {
      default: 'Clássico',
      city: 'Cidade',
      forest: 'Floresta',
      desert: 'Deserto',
      snow: 'Neve',
      volcano: 'Vulcão',
      ocean: 'Oceano',
      factory: 'Fábrica',
      sky: 'Céu',
      castle: 'Castelo Retrô',
    },
    mapUnlockedTitle: (name) => `Equipar lugar ${name}`,
    mapLockedTitle: (name, cost) => `${name} — requer ${cost} moedas`,
    mapEquippedTag: 'Ativo',
    leaderboardTitle: 'Ranking global',
    refreshAria: 'Atualizar ranking',
    guestMode: 'Modo convidado',
    localBest: (n) => `Recorde local: ${n}`,
    signInGoogle: 'Entrar com Google',
    signingIn: 'Entrando…',
    signOut: 'Sair',
    editAliasAria: 'Editar apelido',
    saveAliasAria: 'Salvar apelido',
    cancelAria: 'Cancelar',
    aliasPlaceholder: 'Seu apelido',
    rankPos: (pos) => `Posição #${pos}`,
    youTag: '(você)',
    retry: 'Tentar novamente',
    lbEmptyTitle: 'Ainda não há pontuações publicadas',
    lbEmptyHint: 'Entre com Google e conclua uma partida para estrear o ranking global.',
    lbError: 'Não foi possível carregar o ranking global agora.',
    authSignInError: 'Não foi possível entrar com Google. Tente novamente.',
    authSignOutError: 'Não foi possível sair da conta.',
    authSyncError: 'Conectado, mas não foi possível sincronizar o perfil online.',
    cloudReadOnlyNotice: 'Nuvem em somente leitura agora; seu progresso está salvo localmente.',
    cloudRetrySync: 'Tentar de novo',
    syncSaving: 'Salvando no ranking global…',
    syncPublished: 'Publicado no ranking global',
    syncSavedAccount: 'Partida salva na sua conta',
    syncLocalFallback: 'Salvo localmente (erro de conexão)',
    syncSignInPrompt: 'Entre pelo Ranking para publicar seu recorde',
    settingsTitle: 'Ajustes',
    languageLabel: 'Idioma',
    resolutionLabel: 'Resolução',
    resLow: 'Baixa',
    resMedium: 'Média',
    resHigh: 'Alta',
    particlesLabel: 'Partículas',
    partOff: 'Não',
    partLow: 'Baixas',
    partFull: 'Completas',
    backdropLabel: 'Detalhe do fundo',
    bgLow: 'Baixo',
    bgFull: 'Completo',
    fpsLabel: 'Taxa de atualização (FPS)',
    fpsAuto: 'Auto',
    shakeLabel: 'Tremor e brilho',
    hapticsLabel: 'Vibração tátil',
    reportBug: 'Reportar erro',
    modsBtnLabel: 'Mods (JSON local)',
    modsTitle: 'Mods locais',
    modsSubtitle: 'Importe pacotes JSON para adicionar skins, cores de mapas e ajustes locais de física.',
    modsImportFile: 'Importar JSON',
    modsPasteJson: 'Colar JSON',
    modsDownloadTemplate: 'Modelo JSON',
    modsCopyTemplate: 'Copiar',
    modsCopied: 'Copiado',
    modsInstallBtn: 'Validar e instalar',
    modsInstalledTitle: 'Mods instalados',
    modsEmptyTitle: 'Nenhum mod instalado',
    modsEmptyHint: 'Baixe o modelo JSON inicial, edite e importe aqui.',
    modsRankingPausedNote: 'Um mod de física está ativo: o envio ao ranking global está pausado.',
    modsLocalSectionTitle: 'Mods locais',
    modsSkinsCount: (n) => `${n} ${n === 1 ? 'skin' : 'skins'}`,
    modsMapsCount: (n) => `${n} ${n === 1 ? 'mapa' : 'mapas'}`,
    modsDeleteAria: (name) => `Excluir mod ${name}`,
    modInstalledMsg: (name) => `Mod "${name}" instalado.`,
    modErrorByCode: {
      invalid_json: 'O arquivo não contém JSON válido.',
      invalid_object: 'O mod deve ser um objeto JSON.',
      invalid_id: 'O ID só aceita letras, números, hífens e sublinhados.',
      invalid_name: 'Falta um nome válido para o mod.',
      invalid_skin: 'Uma skin do mod está inválida.',
      invalid_map: 'Um mapa do mod está inválido.',
      invalid_hex: 'Cor hexadecimal inválida (use #RRGGBB).',
      empty_mod: 'O mod deve incluir uma skin, mapa ou ajuste de física.',
      max_mods: 'Limite máximo de 20 mods atingido.',
    },
    modsCreateBtn: 'Criar mod',
    modCreatorTitle: 'Criador de mods',
    modCreatorBack: 'Voltar',
    modCreatorTabGeneral: 'Geral',
    modCreatorTabBirds: 'Aves',
    modCreatorTabMaps: 'Mapas',
    modCreatorTabPhysics: 'Física',
    modCreatorNameLabel: 'Nome do mod',
    modCreatorIdLabel: 'ID (arquivo)',
    modCreatorVersionLabel: 'Versão',
    modCreatorAuthorLabel: 'Autor',
    modCreatorDescLabel: 'Descrição',
    modCreatorAddBird: 'Adicionar ave',
    modCreatorDuplicate: 'Duplicar',
    modCreatorAutoShade: 'Auto-sombra',
    modCreatorResetClassic: 'Base clássica',
    modCreatorAddMap: 'Adicionar mapa',
    modCreatorResetDefault: 'Base clássica',
    modCreatorPreviewLabel: 'Prévia',
    modCreatorPhysicsNote: 'Alterar a física pausa o envio ao ranking global enquanto o mod estiver ativo.',
    modCreatorResetPhysics: 'Restaurar 1.0x',
    modCreatorEmptyBirds: 'Nenhuma ave personalizada. Adicione uma baseada na skin clássica.',
    modCreatorEmptyMaps: 'Nenhum mapa personalizado. Adicione um para editar céu, chão e canos.',
    modCreatorInstallLocal: 'Instalar',
    modCreatorExportJson: 'Baixar JSON',
    modCreatorShareNative: 'Compartilhar',
    modCreatorCopyJson: 'Copiar JSON',
    modCreatorSharedMsg: 'JSON pronto para compartilhar.',
    modCreatorExportedMsg: 'Arquivo JSON exportado.',
    modCreatorTooLargeMsg: 'O mod ultrapassa o tamanho máximo permitido (256 KB).',
    modCreatorBirdColorLabels: {
      body: 'Corpo',
      bodyDark: 'Sombra',
      bodyLight: 'Brilho',
      belly: 'Peito',
      wing: 'Asa',
      beak: 'Bico',
      beakDark: 'Bico sombra',
      outline: 'Contorno',
    },
    modCreatorMapColorLabels: {
      skyPreviewTop: 'Céu topo',
      skyPreviewBottom: 'Céu base',
      horizonColor: 'Horizonte',
      accentColor: 'Destaque',
      groundTop: 'Chão topo',
      groundBody: 'Chão base',
      pipeBase: 'Cano base',
      pipeLight: 'Cano luz',
    },
    modCreatorPhysicsLabels: {
      gravityScale: 'Gravidade',
      flapScale: 'Pulo',
      speedScale: 'Velocidade',
      gapScale: 'Vão canos',
      maxFallScale: 'Queda máx.',
    },
    on: 'Sim',
    off: 'Não',
    floatStreak: (n) => `+${n} SEQ.!`,
    floatOneLeft: 'RESTA 1!',
    floatSnowBreak: 'NEVE!',
    floatShieldBreak: 'ESCUDO!',
    floatSnowShield: 'ESCUDO NEVE',
    floatShieldStack: 'ESCUDO ×2!',
    floatMax: 'MÁXIMO',
    floatNewBest: 'NOVO RECORDE!',
    floatStolen: 'ROUBADO!',
    floatRobbed: 'ROUBO!',
    achievementsBtn: 'Conquistas',
    achievementsTitle: 'Conquistas',
    achFilterAll: 'Todas',
    achFilterGeneral: 'Gerais',
    achFilterChristmas: 'Natal',
    achUnlockedCount: (done, total) => `${done} / ${total} desbloqueadas`,
    achUnlockedToast: 'Conquista desbloqueada',
    achMasterToast: 'TODAS AS CONQUISTAS CONCLUÍDAS!',
    achNextChristmas: 'Próximo Natal',
    achUnlockedLabel: 'Concluída',
    achNames: {
      first_flight: { title: 'Primeiro voo', desc: 'Chegue a 5 pontos' },
      airborne: { title: 'No ar', desc: 'Chegue a 15 pontos' },
      medal_bronze: { title: 'Medalha de Bronze', desc: 'Faça 10 pontos' },
      medal_silver: { title: 'Prata brilhante', desc: 'Faça 25 pontos' },
      medal_gold: { title: 'Asas de Ouro', desc: 'Faça 50 pontos' },
      medal_platinum: { title: 'Lenda Platina', desc: 'Faça 85 pontos' },
      coin_run_10: { title: 'Bolsos cheios', desc: '10 moedas numa partida' },
      streak_5: { title: 'Sequência dourada', desc: 'Alcance seq. ×5' },
      coins_100: { title: 'Poupador', desc: '100 moedas no total' },
      coins_300: { title: 'Magnata alado', desc: '300 moedas no total' },
      shields_broken_3: { title: 'Intocável', desc: 'Quebre 3 escudos no total' },
      magnets_5: { title: 'Mestre do ímã', desc: 'Pegue 5 ímãs' },
      slowmos_5: { title: 'Câmera lenta', desc: 'Use 5 relógios lentos' },
      games_15: { title: 'Persistente', desc: 'Jogue 15 partidas' },
      skins_4: { title: 'Colecionador', desc: 'Desbloqueie 4 visuais' },
      record_breaker: { title: 'Quebra-recordes', desc: 'Supere seu recorde anterior' },
      lan_steal_1: { title: 'Mãos rápidas', desc: 'Roube 1 poder em LAN' },
      lan_bandit: { title: 'Bandido do céu', desc: 'Roube 5 poderes ou jogue 3 LAN' },
      xmas_first_snow: { title: 'Primeira nevasca', desc: 'Jogue no Natal' },
      xmas_snowball: { title: 'Escudo gelado', desc: 'Pegue uma bola de neve' },
      xmas_double_shield: { title: 'Armadura dupla', desc: 'Escudo duplo ×2' },
      xmas_skin_1: { title: 'Espírito festivo', desc: '1 visual natalino' },
      xmas_skin_3: { title: 'Coleção polar', desc: 'Os 3 visuais natalinos' },
      xmas_score_25: { title: 'Voo de inverno', desc: 'Passe de 25 pts no Natal' },
      boss_first: { title: 'Caçador de chefes', desc: 'Derrote seu primeiro chefe da Aventura' },
      bosses_5: { title: 'Mata-gigantes', desc: 'Derrote 5 chefes diferentes da Aventura' },
      bosses_10: { title: 'Flagelo dos reinos', desc: 'Derrote os 10 chefes da Aventura' },
      boss_rush_run: { title: 'Sequência imparável', desc: 'Vença 3 chefes seguidos no Boss Rush' },
      boss_rush_clear: { title: 'Monarca Supremo', desc: 'Complete todo o Boss Rush (10/10)' },
      laser_hits_10: { title: 'Mira laser', desc: 'Acerte 10 disparos laser' },
      turbo_uses_5: { title: 'Velocidade luz', desc: 'Ative 5 Turbos' },
      race_played_3: { title: 'Corredor nato', desc: 'Complete 3 corridas multijogador' },
      race_win_1: { title: 'Primeiro na linha', desc: 'Vença uma corrida em 1º lugar' },
      party_games_3: { title: 'Alma da festa', desc: 'Jogue 3 minijogos no Party Mode' },
      all_achievements: { title: 'Lenda de Pixel Wing', desc: 'Conquiste todas as conquistas gerais' },
    },
    rankUpToast: (rank, delta) => `Subiu para #${rank}! (+${delta})`,
    rankEnteredToast: (rank) => `Entrou no Top 25 em #${rank}!`,
    lanBtn: 'Multijogador',
    lanTitle: 'Multijogador',
    lanCreateRoom: 'Criar sala',
    lanJoinRoom: 'Entrar na sala',
    lanLeaveRoom: 'Sair da sala',
    lanStartMatch: 'Começar',
    lanRematch: 'Revanche',
    lanWaitingHost: 'Aguardando anfitrião…',
    lanAliasLabel: 'Apelido',
    lanCodeLabel: 'Código',
    lanCodePlaceholder: 'Ex. P7K4',
    lanIpLabel: 'IP do anfitrião (Wi-Fi)',
    lanIpPlaceholder: 'Ex. 192.168.1.25',
    lanRoomLabel: 'Sala',
    lanPlayersLabel: (n) => `Jogadores (${n}/8)`,
    lanHostTag: 'Anfitrião',
    lanModeWs: 'Rede local Wi-Fi (WebSocket)',
    lanModeHttp: 'Rede local / Web (HTTP)',
    lanModeFirestore: 'Nuvem entre dispositivos (Firestore)',
    lanModeBroadcast: 'Local entre abas',
    lanModeAndroid: 'Wi-Fi direto (TCP)',
    lanModeP2p: 'Online P2P (WebRTC · Manutenção)',
    lanStealHint: 'Toque em um rival com poder ativo para roubá-lo.',
    lanResultsTitle: 'Classificação',
    lanAliveTag: 'Voando',
    lanOutTag: 'Fora',
    lanErrorNotFound: 'Sala não encontrada.',
    lanErrorFull: 'A sala está cheia.',
    lanErrorConnect: 'Não foi possível conectar à sala.',
    lanErrorNeedCode: 'Informe o código da sala.',
    lanErrorNeedIp: 'Informe o IP do anfitrião.',
    lanErrorTimeout: 'Tempo esgotado. Verifique o código ou a conexão.',
    lanErrorAuthNeeded: 'Entre com uma conta verificada no Ranking para salas entre dispositivos na web.',
    lanConnecting: 'Conectando…',
    lanCancelBtn: 'Cancelar',
    lanStealToast: (target, power) => `Roubou ${power} de ${target}`,
    lanRobbedToast: (thief, power) => `${thief} roubou ${power}`,
    mpModeLabel: 'Modo de jogo',
    mpModeClassic: 'Clássico',
    mpModeBattle: 'Batalha (3♥)',
    mpModeParty: 'Party (16)',
    mpModeClassicDesc: 'Corrida pela maior pontuação e roubo de poderes.',
    mpModeBattleDesc: '3 vidas cada. Mantém seus pontos ao morrer e segue somando.',
    mpModePartyDesc: 'Tabuleiro de 16 casas com dados e 5 minijogos (inclui Corrida e Arena).',
    mpBotsLabel: (n) => `Bots: ${n}/7`,
    mpBotDiffLabel: 'Dificuldade dos bots',
    mpDiffEasy: 'Fácil',
    mpDiffNormal: 'Normal',
    mpDiffHard: 'Difícil',
    mpPlayWithBots: 'Jogar com bots',
    mpPlayParty: 'Iniciar Party',
    mpBotTag: 'BOT',
    mpBattleLives: (n) => `${n} vidas`,
    mpBattleRespawn: (n) => `-1 ♥ (${n})`,
    mpModeRace: 'Corrida',
    mpModeRaceDesc: '3 voltas ida e volta (A-B-A) com vários caminhos, Turbo e Laser.',
    mpModeArena: 'Arena 2v2',
    mpModeArenaDesc: 'Máx. 4 jogadores em 2 equipes frente a frente. Tiro automático, 2 caminhos e 3 vidas.',
    arenaTeamBlue: 'Azul',
    arenaTeamRed: 'Vermelho',
    arenaVictory: 'Vitória da equipe!',
    arenaDefeat: 'Derrota da equipe',
    arenaHitsLabel: (n) => `${n} acertos`,
    mpRaceTrackLabel: 'Pista (Aventura)',
    mpRaceTrackRandom: 'Aleatória',
    mpRaceLapLabel: (lap, total) => `Volta ${lap}/${total}`,
    mpRaceTurnCue: 'Virando!',
    raceTurnCue: 'VIRA!',
    raceFinishLabel: (pos, total) => `#${pos} / ${total}`,
    itemLaser: 'Raio laser',
    itemTurbo: 'Turbo',
    floatLaserHit: 'LENTO!',
    floatBounce: 'QUICA!',
    bossBadge: 'CHEFE',
    bossLockedDesc: 'Conclua a fase 5 deste mundo para desbloquear.',
    bossRushTitle: 'Boss Rush',
    bossRushLocked: 'Derrote 1 chefe para desbloquear',
    bossRushBest: (n) => `Recorde: ${n}/10`,
    bossRushTransition: (w) => `Próxima zona · Mundo ${w}`,
    bossRushHeartUp: '+1 ♥',
    bossVictoryTitle: 'Chefe derrotado!',
    bossDefeatTitle: 'Derrotado!',
    bossNames: {
      1: 'Coruja do Campo',
      2: 'Drone Metrópole',
      3: 'Ent Ancestral',
      4: 'Escorpião Solar',
      5: 'Golem Glacial',
      6: 'Wyrm de Lava',
      7: 'Kraken Abissal',
      8: 'Autômato Vapor',
      9: 'Serafim Astral',
      10: 'Rei Gárgula',
    },
    bossAttackNames: {
      volley: 'RAJADA',
      lanes_beam: 'RAIO DUPLO',
      wave_orbs: 'ORBES ONDA',
      burst_spread: 'LEQUE',
      sweeping_laser: 'VARREDURA',
      spiral_ring: 'ESPIRAL',
      cross_barrage: 'FOGO CRUZ.',
    },
    mpWinnerLastAlive: 'Último vivo',
    mpWinnerHighScore: 'Maior pontuação',
    mpWinnerLabel: 'Vencedor',
    mpRoomSection: 'Salas online / Wi-Fi',
    mpTabLocal: 'Local / Bots',
    mpTabOnline: 'Online P2P',
    mpMaintenanceBadge: '',
    mpOnlineMaintenanceDesc: 'Conexão direta P2P WebRTC para jogar de qualquer rede com código de sala.',
    mpOnlineNeedAuth: 'Entre com uma conta verificada no Ranking para criar ou entrar em salas Online P2P.',
    mpOnlineCreateBtn: 'Criar sala P2P',
    mpOnlineJoinBtn: 'Entrar P2P',
    mpOnlineConnecting: 'Negociando conexão direta P2P…',
    mpOnlineDirectReady: 'Canal P2P ativo: dados diretos entre jogadores.',
    mpOnlineTurnReady: 'Canal P2P ativo via TURN (Safari/móvel).',
    mpOnlineRelayReady: 'Relé na nuvem ativo (fallback Safari ↔ Android).',
    dataCloudTitle: 'Dados e nuvem',
    dataExportBtn: 'Exportar JSON',
    dataImportBtn: 'Importar JSON',
    dataSyncNowBtn: 'Sincronizar',
    dataStatusSynced: 'Sincronizado',
    dataStatusPending: 'Pendente',
    dataStatusError: 'Erro ao salvar',
    dataStatusLocal: 'Somente local',
    dataExportOk: 'Backup baixado.',
    dataImportOk: 'Backup mesclado com sucesso.',
    dataImportErr: 'Arquivo de backup inválido (máx. 256 KB).',
    mpOnlineErrorFailed: 'Não foi possível estabelecer a conexão direta P2P.',
    mpOnlineErrorTimeout: 'Tempo esgotado no P2P. Tente criar a sala novamente.',
    partyTitle: 'Modo Party',
    partyRound: (cur, total) => `Rodada ${cur}/${total}`,
    partyRollDice: 'Rolar dado',
    partyRolling: 'Girando…',
    partyTurnLabel: (name) => `Vez de ${name}`,
    partyStartMinigame: 'Jogar minijogo',
    partyMinigameCoinRain: 'Voo de Moedas',
    partyMinigameReflex: 'Brecha Precisa',
    partyMinigamePipeSprint: 'Sprint de Canos',
    partyMinigameCoinRainDesc: 'Voo clássico com arcos de moedas e canos largos (15 s).',
    partyMinigameReflexDesc: 'Passe pelo centro brilhante de canos estreitos (+3 bônus, 15 s).',
    partyMinigamePipeSprintDesc: 'Canos clássicos mais rápidos: +2 por cada cano (15 s).',
    partyMinigameRace: 'Corrida Expressa',
    partyMinigameRaceDesc: 'Corrida rápida de 1 volta contra bots no palco principal (Turbo e laser à frente).',
    partyMinigameArena: 'Arena Party',
    partyMinigameArenaDesc: 'Duelo 2v2 no palco principal com tiro automático e 3 vidas (35 s).',
    partyWaitGreen: 'Espere o verde…',
    partyTapNow: 'AGORA!',
    partyTooEarly: 'Cedo demais!',
    partyNextRound: 'Próxima rodada',
    partyFinishTitle: 'Pódio Party',
    partyRewardCoins: (n) => `+${n} moedas ganhas`,
    partyTileStart: 'INI',
    partyTileCoins: '+$',
    partyTileTrap: '-$',
    partyTileBoost: '+2',
    partyTileBack: '-1',
    partyTileStar: '★',
    partyTileMini: 'MG',
    partyTileNormal: '·',
    partyEventMsg: (name, detail) => `${name}: ${detail}`,
    partyTapToJump: 'Toque / Espaço para bater asas',
    partyCenterBonus: 'CENTRO +3!',
    partyLeft: 'Esq',
    partyRight: 'Dir',
    partyPlayAgain: 'Jogar novamente',
    partyBoardLabel: 'Tabuleiro Party',
    partyBoard3d: '3D Voxel',
    partyBoard2d: '2D Renovado',
    partyBoardTvLite: 'TV Leve',
    partyCenterCam: 'Centralizar',
    partyWaitingTurn: (name) => `Aguardando ${name}…`,
    partyWaitingResults: 'Aguardando pontuações da sala…',
    partyOutcomeWin: 'VITÓRIA!',
    partyOutcomeLose: 'DERROTA',
    partyOutcomeRank: (rank, total) => `Posição #${rank} de ${total}`,
    partyContinueBtn: 'Continuar',
    partyOnlineHostNote: 'Partida online: o anfitrião coordena turnos e dados.',
    partyFillBotsBtn: 'Preencher com bots',
    partyMoving: 'Avançando…',
    partyDiceHint: 'Arraste para girar · D-Pad na TV',
    authOrEmail: 'Entrar com e-mail',
    authBackToOptions: 'Voltar',
    authTabLogin: 'Entrar',
    authTabRegister: 'Criar conta',
    authEmailLabel: 'E-mail',
    authEmailPlaceholder: 'voce@email.com',
    authPasswordLabel: 'Senha',
    authConfirmPasswordLabel: 'Confirmar senha',
    authLoginBtn: 'Entrar',
    authRegisterBtn: 'Registrar',
    authForgotPassword: 'Esqueceu a senha?',
    authResetTitle: 'Recuperar senha',
    authResetHint: 'Enviaremos um link para redefinir sua senha.',
    authResetBtn: 'Enviar link',
    authResetSent: 'Verifique seu e-mail: enviamos o link de redefinição.',
    authVerifyTitle: 'Verifique seu e-mail',
    authVerifyHint: (email) => `Enviamos um link para ${email}. Abra-o e depois clique em verificar.`,
    authVerifyCheckBtn: 'Já verifiquei meu e-mail',
    authVerifyResendBtn: 'Reenviar e-mail',
    authVerifyResendWait: (sec) => `Reenviar (${sec}s)`,
    authVerifyResent: 'E-mail de verificação reenviado.',
    authVerifyStillPending: 'Ainda não verificado. Abra o link na caixa de entrada ou spam.',
    authChooseNameTitle: 'Escolha seu nome',
    authChooseNameHint: 'Este será seu nome público no ranking global (1 a 24 caracteres).',
    authChooseNameBtn: 'Salvar e entrar',
    authErrInvalidEmail: 'Informe um e-mail válido.',
    authErrWeakPassword: 'A senha precisa ter ao menos 6 caracteres.',
    authErrPasswordMismatch: 'As senhas não coincidem.',
    authErrEmailInUse: 'Esse e-mail já está cadastrado. Faça login.',
    authErrInvalidCreds: 'E-mail ou senha incorretos.',
    authErrTooManyRequests: 'Muitas tentativas. Aguarde um momento.',
    authErrEmailDisabled: 'Login por e-mail ainda não ativado no Firebase Console.',
    authErrNeedName: 'Digite um nome válido (1 a 24 caracteres).',
    authErrGoogleAndroidNotReady: 'Google no APK precisa do SHA-1 no Firebase Console. Use e-mail enquanto isso.',
    authErrGoogleCancelled: 'Login com Google cancelado.',
    authErrPopupBlocked:
      'O navegador bloqueou o popup do Google (comum no Safari/iOS). Permita popups ou entre com e-mail e senha.',
    authErrGeneric: 'Não foi possível concluir a ação. Tente novamente.',
    questsBtn: 'Missões',
    questsTitle: 'Missões diárias',
    questsResetIn: (time) => `Reinicia em ${time}`,
    questsStreakLabel: (days) => `Sequência ${days}/7`,
    questsDayShort: (day) => `D${day}`,
    questsClaim: 'Resgatar',
    questsClaimed: 'Resgatado',
    questsInProgress: 'Em curso',
    questsBonusTitle: 'Baú bônus diário',
    questsBonusHint: 'Conclua as 3 missões de hoje',
    questsBonusLocked: (done) => `${done}/3 missões`,
    questsSkinExclusive: 'Exclusivo de missões',
    questsSkinGoalQuests: (goal) => `${goal} missões`,
    questsSkinGoalStreak: (goal) => `Seq. ${goal} dias`,
    questsSkinUnlocked: 'Desbloqueado',
    questsToastDone: 'Missão concluída!',
    questsToastClaimed: (coins) => `+${coins} moedas resgatadas`,
    questsToastSkin: (name) => `Skin exclusiva: ${name}`,
    questsDiffEasy: 'Fácil',
    questsDiffMedium: 'Média',
    questsDiffHard: 'Desafio',
    questNames: {
      q_games_3: { title: 'Aquecimento', desc: 'Jogue 3 partidas' },
      q_pipes_10: { title: 'Bom ritmo', desc: 'Passe por 10 canos' },
      q_coins_10: { title: 'Caça-moedas', desc: 'Colete 10 moedas' },
      q_score_8: { title: 'Decolagem', desc: 'Faça 8 pts em uma partida' },
      q_pipes_30: { title: 'Piloto hábil', desc: 'Passe por 30 canos' },
      q_coins_25: { title: 'Bolso cheio', desc: 'Colete 25 moedas' },
      q_powerups_3: { title: 'Com poderes', desc: 'Use 3 power-ups' },
      q_score_18: { title: 'Alto voo', desc: 'Faça 18 pts em uma partida' },
      q_score_30: { title: 'Ás do céu', desc: 'Faça 30 pts em uma partida' },
      q_streak_5: { title: 'Seq. dourada', desc: 'Alcance seq. de 5 moedas' },
      q_shields_2: { title: 'Blindado', desc: 'Quebre 2 escudos sobrevivendo' },
      q_coins_50: { title: 'Tesouro do dia', desc: 'Colete 50 moedas' },
    },
    advBtn: 'Aventura',
    advTitle: 'Modo aventura',
    advWorldLabel: (w) => `Mundo ${w}`,
    advWorldShort: (w) => `M${w}`,
    advStarsProgress: (d, m) => `${d}/${m} estrelas`,
    advWorldStars: (d, m) => `${d}/${m} ★ neste mundo`,
    advLockedWorld: (prev) => `Conclua M${prev}`,
    advStageFinale: 'Final do mundo (A→B)',
    advMovingTag: 'Móveis',
    advGoalLabel: (type, target) =>
      type === 'coins'
        ? `Colete ${target} moedas e chegue a B`
        : type === 'pipes'
          ? `Passe ${target} canos e chegue a B`
          : type === 'powerups'
            ? `Use ${target} poderes e chegue a B`
            : 'Voe de A até B',
    advGoalShort: (type, cur, target) =>
      type === 'coins'
        ? `Moedas ${cur}/${target}`
        : type === 'pipes'
          ? `Canos ${cur}/${target}`
          : type === 'powerups'
            ? `Poderes ${cur}/${target}`
            : `Meta ${cur}/${target}`,
    advVictoryTitle: 'FASE CONCLUÍDA!',
    advFailedTitle: 'TENTE NOVAMENTE',
    advNextLevel: 'Próxima fase',
    advLevelsBtn: 'Fases',
    advRewardBonus: (c) => `+${c} moedas`,
    advSkinUnlocked: (name) => `Visual desbloqueado: ${name}`,
    advMapUnlocked: (name) => `Lugar desbloqueado: ${name}`,
    advToastWorldSkin: 'Novo visual 1930s!',
    advToastWorldMap: 'Novo lugar desbloqueado!',
    skinAdvLockedTitle: (name, w) => `${name} — conclua o Mundo ${w} na Aventura`,
    skinAchLockedTitle: (name, req) => `${name} — ${req}`,
    skinUnlockHowTitle: 'Como desbloquear',
    skinUnlockCoinsRemaining: (have, cost) =>
      `${have} / ${cost} moedas (faltam ${Math.max(0, cost - have)})`,
    skinUnlockSeasonalNote: 'Disponível durante o evento de Natal.',
    skinUnlockProgress: (current, goal) => `Progresso: ${current}/${goal}`,
    skinUnlockTagCoins: 'Moedas',
    skinUnlockTagQuests: 'Missões',
    skinUnlockTagAdventure: 'Aventura',
    skinUnlockTagBossRush: 'Boss Rush',
    skinUnlockTagAchievement: 'Conquista',
    skinUnlockTagSeasonal: 'Natal',
    mapAdvLockedTitle: (name, w) => `${name} — conclua o Mundo ${w} na Aventura`,
    gamepadHint: 'Controle / TV: D-Pad mover · A escolher · B voltar · LB/RB mundos',
  },
  fr: {
    subtitle: 'Pièces · Bonus · Difficulté progressive',
    play: 'JOUER',
    ranking: 'Classement',
    skins: 'Apparences',
    settings: 'Réglages',
    controlsHint: 'Espace, clic ou touche pour voler',
    readyTitle: 'PRÊT !',
    readyHint: 'Touchez ou appuyez sur Espace pour décoller',
    bestMark: 'Meilleur score',
    pausedTitle: 'PAUSE',
    resume: 'Reprendre',
    restart: 'Recommencer',
    home: 'Accueil',
    gameOverTitle: 'FIN DE PARTIE',
    newBest: 'Nouveau record personnel !',
    points: 'Score',
    record: 'Record',
    playAgain: 'Rejouer',
    coins: 'Pièces',
    games: 'Parties',
    level: 'Niveau',
    classic: 'Classique',
    widescreen: 'Écran large',
    toClassicAria: 'Passer en mode classique',
    toWideAria: 'Passer en mode écran large',
    muteAria: 'Couper le son',
    unmuteAria: 'Activer le son',
    pauseAria: 'Mettre en pause',
    resumeAria: 'Reprendre la partie',
    closeAria: 'Fermer',
    scoreAria: 'Score',
    shield: 'Bouclier',
    snow: 'Neige',
    shieldStack: (n) => `Bouclier ×${n}`,
    magnet: 'Aimant',
    slowmo: 'Lent',
    phases: { day: 'Jour', sunset: 'Crépuscule', night: 'Nuit' },
    medals: {
      none: 'Sans médaille',
      bronze: 'Bronze',
      silver: 'Argent',
      gold: 'Or',
      platinum: 'Platine',
    },
    skinNames: {
      classic: 'Classique',
      crimson: 'Carmin',
      emerald: 'Émeraude',
      sapphire: 'Saphir',
      gold: 'Doré',
      santa: 'Père Noël',
      reindeer: 'Renne',
      snowman: 'Bonhomme',
      phoenix: 'Phénix',
      celestial: 'Céleste',
      cup: 'Cup',
      mug: 'Mug',
      chalice: 'Chalice',
      dice: 'Dice',
      monarch: 'Monarque Vert',
      reactor: 'Aile Réacteur',
      arachnid: 'Tisseur Cramoisi',
      stormer: 'Héraut Tonnerre',
      bones: 'Juge Bleu',
      dealer: 'Vendeur Néon',
      angry_red: 'Cardinal Furieux',
      angry_yellow: 'Éclair Jaune',
      angry_black: 'Bombe Noire',
      angry_blue: 'Trio Azur',
      jester: 'Bouffon du Chaos',
    },
    skinsModalTitle: 'Apparences et stats',
    skinSectionTitle: 'Apparence de l’oiseau',
    skinUnlockedTitle: (name) => `${name} (débloqué)`,
    skinLockedTitle: (name, cost) => `${name} — ${cost} pièces requises`,
    shopTabSkins: 'Styles',
    shopTabMaps: 'Lieux',
    mapSectionTitle: 'Choisis un lieu',
    mapNames: {
      default: 'Classique',
      city: 'Ville',
      forest: 'Forêt',
      desert: 'Désert',
      snow: 'Neige',
      volcano: 'Volcan',
      ocean: 'Océan',
      factory: 'Usine',
      sky: 'Ciel',
      castle: 'Château Rétro',
    },
    mapUnlockedTitle: (name) => `Équiper le lieu ${name}`,
    mapLockedTitle: (name, cost) => `${name} — ${cost} pièces requises`,
    mapEquippedTag: 'Actif',
    leaderboardTitle: 'Classement mondial',
    refreshAria: 'Actualiser le classement',
    guestMode: 'Mode invité',
    localBest: (n) => `Record local : ${n}`,
    signInGoogle: 'Connexion Google',
    signingIn: 'Connexion…',
    signOut: 'Déconnexion',
    editAliasAria: 'Modifier le pseudo',
    saveAliasAria: 'Enregistrer le pseudo',
    cancelAria: 'Annuler',
    aliasPlaceholder: 'Votre pseudo',
    rankPos: (pos) => `Rang #${pos}`,
    youTag: '(vous)',
    retry: 'Réessayer',
    lbEmptyTitle: 'Aucun score publié',
    lbEmptyHint: 'Connectez-vous avec Google et terminez une partie pour lancer le classement.',
    lbError: 'Impossible de charger le classement mondial pour le moment.',
    authSignInError: 'Connexion Google impossible. Réessayez.',
    authSignOutError: 'Déconnexion impossible.',
    authSyncError: 'Connecté, mais impossible de synchroniser le profil en ligne.',
    cloudReadOnlyNotice: 'Cloud en lecture seule pour le moment ; progression sauvée en local.',
    cloudRetrySync: 'Réessayer',
    syncSaving: 'Enregistrement au classement…',
    syncPublished: 'Publié dans le classement mondial',
    syncSavedAccount: 'Partie enregistrée sur votre compte',
    syncLocalFallback: 'Enregistré localement (erreur réseau)',
    syncSignInPrompt: 'Connectez-vous via Classement pour publier votre record',
    settingsTitle: 'Réglages',
    languageLabel: 'Langue',
    resolutionLabel: 'Résolution',
    resLow: 'Basse',
    resMedium: 'Moyenne',
    resHigh: 'Haute',
    particlesLabel: 'Particules',
    partOff: 'Non',
    partLow: 'Basses',
    partFull: 'Complètes',
    backdropLabel: 'Détail du décor',
    bgLow: 'Bas',
    bgFull: 'Complet',
    fpsLabel: 'Taux de rafraîchissement (FPS)',
    fpsAuto: 'Auto',
    shakeLabel: 'Secousses et flash',
    hapticsLabel: 'Vibrations haptiques',
    reportBug: 'Signaler un bug',
    modsBtnLabel: 'Mods (JSON local)',
    modsTitle: 'Mods locaux',
    modsSubtitle: 'Importez des packs JSON pour ajouter des skins, thèmes de carte et réglages physiques locaux.',
    modsImportFile: 'Importer JSON',
    modsPasteJson: 'Coller JSON',
    modsDownloadTemplate: 'Modèle JSON',
    modsCopyTemplate: 'Copier',
    modsCopied: 'Copié',
    modsInstallBtn: 'Valider et installer',
    modsInstalledTitle: 'Mods installés',
    modsEmptyTitle: 'Aucun mod installé',
    modsEmptyHint: 'Téléchargez le modèle JSON de départ, modifiez-le puis importez-le ici.',
    modsRankingPausedNote: 'Un mod physique est actif : l’envoi au classement global est suspendu.',
    modsLocalSectionTitle: 'Mods locaux',
    modsSkinsCount: (n) => `${n} ${n === 1 ? 'skin' : 'skins'}`,
    modsMapsCount: (n) => `${n} ${n === 1 ? 'carte' : 'cartes'}`,
    modsDeleteAria: (name) => `Supprimer le mod ${name}`,
    modInstalledMsg: (name) => `Mod « ${name} » installé.`,
    modErrorByCode: {
      invalid_json: 'Le fichier n’est pas un JSON valide.',
      invalid_object: 'Le mod doit être un objet JSON.',
      invalid_id: 'L’ID n’accepte que des lettres, chiffres, tirets et underscores.',
      invalid_name: 'Nom de mod manquant ou invalide.',
      invalid_skin: 'Un skin du mod est invalide.',
      invalid_map: 'Une carte du mod est invalide.',
      invalid_hex: 'Couleur hexadécimale invalide (#RRGGBB).',
      empty_mod: 'Le mod doit inclure au moins un skin, une carte ou un réglage physique.',
      max_mods: 'Limite maximale de 20 mods atteinte.',
    },
    modsCreateBtn: 'Créer un mod',
    modCreatorTitle: 'Créateur de mods',
    modCreatorBack: 'Retour',
    modCreatorTabGeneral: 'Général',
    modCreatorTabBirds: 'Oiseaux',
    modCreatorTabMaps: 'Cartes',
    modCreatorTabPhysics: 'Physique',
    modCreatorNameLabel: 'Nom du mod',
    modCreatorIdLabel: 'ID (fichier)',
    modCreatorVersionLabel: 'Version',
    modCreatorAuthorLabel: 'Auteur',
    modCreatorDescLabel: 'Description',
    modCreatorAddBird: 'Ajouter oiseau',
    modCreatorDuplicate: 'Dupliquer',
    modCreatorAutoShade: 'Ombres auto',
    modCreatorResetClassic: 'Base classique',
    modCreatorAddMap: 'Ajouter carte',
    modCreatorResetDefault: 'Base classique',
    modCreatorPreviewLabel: 'Aperçu',
    modCreatorPhysicsNote: 'Modifier la physique suspend l’envoi au classement global tant que le mod est actif.',
    modCreatorResetPhysics: 'Réinitialiser à 1.0x',
    modCreatorEmptyBirds: 'Aucun oiseau personnalisé. Ajoutez-en un basé sur le skin classique.',
    modCreatorEmptyMaps: 'Aucune carte personnalisée. Ajoutez-en une pour modifier le ciel, le sol et les tuyaux.',
    modCreatorInstallLocal: 'Installer',
    modCreatorExportJson: 'Télécharger JSON',
    modCreatorShareNative: 'Partager',
    modCreatorCopyJson: 'Copier JSON',
    modCreatorSharedMsg: 'JSON prêt à partager.',
    modCreatorExportedMsg: 'Fichier JSON exporté.',
    modCreatorTooLargeMsg: 'Le mod dépasse la taille maximale autorisée (256 Ko).',
    modCreatorBirdColorLabels: {
      body: 'Corps',
      bodyDark: 'Ombre',
      bodyLight: 'Reflet',
      belly: 'Ventre',
      wing: 'Aile',
      beak: 'Bec',
      beakDark: 'Ombre bec',
      outline: 'Contour',
    },
    modCreatorMapColorLabels: {
      skyPreviewTop: 'Ciel haut',
      skyPreviewBottom: 'Ciel bas',
      horizonColor: 'Horizon',
      accentColor: 'Accent',
      groundTop: 'Sol bord',
      groundBody: 'Sol base',
      pipeBase: 'Tuyau base',
      pipeLight: 'Tuyau lumière',
    },
    modCreatorPhysicsLabels: {
      gravityScale: 'Gravité',
      flapScale: 'Saut',
      speedScale: 'Vitesse',
      gapScale: 'Écart tuyaux',
      maxFallScale: 'Chute max.',
    },
    on: 'Oui',
    off: 'Non',
    floatStreak: (n) => `+${n} SÉRIE !`,
    floatOneLeft: 'RESTE 1 !',
    floatSnowBreak: 'NEIGE !',
    floatShieldBreak: 'BOUCLIER !',
    floatSnowShield: 'BOUCLIER NEIGE',
    floatShieldStack: 'BOUCLIER ×2 !',
    floatMax: 'MAX',
    floatNewBest: 'NOUVEAU RECORD !',
    floatStolen: 'VOLÉ !',
    floatRobbed: 'VOL !',
    achievementsBtn: 'Succès',
    achievementsTitle: 'Succès',
    achFilterAll: 'Tous',
    achFilterGeneral: 'Généraux',
    achFilterChristmas: 'Noël',
    achUnlockedCount: (done, total) => `${done} / ${total} débloqués`,
    achUnlockedToast: 'Succès débloqué',
    achMasterToast: 'TOUS LES SUCCÈS DÉBLOQUÉS !',
    achNextChristmas: 'Noël prochain',
    achUnlockedLabel: 'Débloqué',
    achNames: {
      first_flight: { title: 'Premier vol', desc: 'Atteindre 5 points' },
      airborne: { title: 'Dans les airs', desc: 'Atteindre 15 points' },
      medal_bronze: { title: 'Médaille de Bronze', desc: 'Faire 10 points' },
      medal_silver: { title: 'Argent brillant', desc: 'Faire 25 points' },
      medal_gold: { title: 'Ailes d’Or', desc: 'Faire 50 points' },
      medal_platinum: { title: 'Légende Platine', desc: 'Faire 85 points' },
      coin_run_10: { title: 'Poches pleines', desc: '10 pièces en une partie' },
      streak_5: { title: 'Série dorée', desc: 'Atteindre série ×5' },
      coins_100: { title: 'Épargnant', desc: '100 pièces au total' },
      coins_300: { title: 'Magnat ailé', desc: '300 pièces au total' },
      shields_broken_3: { title: 'Intouchable', desc: 'Briser 3 boucliers' },
      magnets_5: { title: 'Maître de l’aimant', desc: 'Prendre 5 aimants' },
      slowmos_5: { title: 'Ralenti', desc: 'Utiliser 5 horloges' },
      games_15: { title: 'Persévérant', desc: 'Jouer 15 parties' },
      skins_4: { title: 'Collectionneur', desc: 'Débloquer 4 apparences' },
      record_breaker: { title: 'Briseur de record', desc: 'Battre son ancien record' },
      lan_steal_1: { title: 'Mains rapides', desc: 'Voler 1 pouvoir en LAN' },
      lan_bandit: { title: 'Bandit du ciel', desc: 'Voler 5 pouvoirs ou 3 LAN' },
      xmas_first_snow: { title: 'Première neige', desc: 'Jouer à Noël' },
      xmas_snowball: { title: 'Bouclier glacé', desc: 'Prendre une boule de neige' },
      xmas_double_shield: { title: 'Double armure', desc: 'Bouclier double ×2' },
      xmas_skin_1: { title: 'Esprit festif', desc: '1 apparence de Noël' },
      xmas_skin_3: { title: 'Collection polaire', desc: 'Les 3 apparences de Noël' },
      xmas_score_25: { title: 'Vol hivernal', desc: 'Dépasser 25 pts à Noël' },
      boss_first: { title: 'Chasseur de boss', desc: 'Bats ton premier boss d’Aventure' },
      bosses_5: { title: 'Tueur de géants', desc: 'Bats 5 boss différents d’Aventure' },
      bosses_10: { title: 'Fléau des royaumes', desc: 'Bats les 10 boss d’Aventure' },
      boss_rush_run: { title: 'Série imparable', desc: 'Passe 3 boss de suite en Boss Rush' },
      boss_rush_clear: { title: 'Monarque Suprême', desc: 'Termine tout le Boss Rush (10/10)' },
      laser_hits_10: { title: 'Tir laser', desc: 'Touche 10 fois au laser' },
      turbo_uses_5: { title: 'Vitesse lumière', desc: 'Active 5 Turbos' },
      race_played_3: { title: 'Pilote né', desc: 'Termine 3 courses multijoueur' },
      race_win_1: { title: 'Premier à la ligne', desc: 'Gagne une course à la 1re place' },
      party_games_3: { title: 'Âme de la fête', desc: 'Joue à 3 mini-jeux Party Mode' },
      all_achievements: { title: 'Légende Pixel Wing', desc: 'Débloque tous les succès généraux' },
    },
    rankUpToast: (rank, delta) => `Passé #${rank} ! (+${delta})`,
    rankEnteredToast: (rank) => `Entré dans le Top 25 (#${rank}) !`,
    lanBtn: 'Multijoueur',
    lanTitle: 'Multijoueur',
    lanCreateRoom: 'Créer un salon',
    lanJoinRoom: 'Rejoindre',
    lanLeaveRoom: 'Quitter le salon',
    lanStartMatch: 'Démarrer',
    lanRematch: 'Revanche',
    lanWaitingHost: 'En attente de l’hôte…',
    lanAliasLabel: 'Pseudo',
    lanCodeLabel: 'Code',
    lanCodePlaceholder: 'Ex. P7K4',
    lanIpLabel: 'IP de l’hôte (Wi-Fi)',
    lanIpPlaceholder: 'Ex. 192.168.1.25',
    lanRoomLabel: 'Salon',
    lanPlayersLabel: (n) => `Joueurs (${n}/8)`,
    lanHostTag: 'Hôte',
    lanModeWs: 'Wi-Fi local (WebSocket)',
    lanModeHttp: 'Réseau local / Web (HTTP)',
    lanModeFirestore: 'Cloud multi-appareils (Firestore)',
    lanModeBroadcast: 'Local entre onglets',
    lanModeAndroid: 'Wi-Fi direct (TCP)',
    lanModeP2p: 'En ligne P2P (WebRTC)',
    lanStealHint: 'Touchez un rival avec un pouvoir actif pour le voler.',
    lanResultsTitle: 'Classement',
    lanAliveTag: 'En vol',
    lanOutTag: 'Hors jeu',
    lanErrorNotFound: 'Salon introuvable.',
    lanErrorFull: 'Salon complet.',
    lanErrorConnect: 'Connexion au salon impossible.',
    lanErrorNeedCode: 'Entrez le code du salon.',
    lanErrorNeedIp: 'Entrez l’IP de l’hôte.',
    lanErrorTimeout: 'Délai dépassé. Vérifie le code ou ta connexion.',
    lanErrorAuthNeeded: 'Connecte-toi avec un compte vérifié dans Classement pour les salons multi-appareils.',
    lanConnecting: 'Connexion…',
    lanCancelBtn: 'Annuler',
    lanStealToast: (target, power) => `Volé ${power} à ${target}`,
    lanRobbedToast: (thief, power) => `${thief} a volé ${power}`,
    mpModeLabel: 'Mode de jeu',
    mpModeClassic: 'Classique',
    mpModeBattle: 'Bataille (3♥)',
    mpModeParty: 'Party (16)',
    mpModeClassicDesc: 'Course au meilleur score et vol de pouvoirs.',
    mpModeBattleDesc: '3 vies chacun. Garde ton score en tombant et continue.',
    mpModePartyDesc: 'Plateau de 16 cases avec dés et 5 mini-jeux (incl. Course et Arène).',
    mpBotsLabel: (n) => `Bots : ${n}/7`,
    mpBotDiffLabel: 'Difficulté des bots',
    mpDiffEasy: 'Facile',
    mpDiffNormal: 'Normal',
    mpDiffHard: 'Difficile',
    mpPlayWithBots: 'Jouer avec bots',
    mpPlayParty: 'Lancer Party',
    mpBotTag: 'BOT',
    mpBattleLives: (n) => `${n} vies`,
    mpBattleRespawn: (n) => `-1 ♥ (${n})`,
    mpModeRace: 'Course',
    mpModeRaceDesc: '3 tours aller-retour (A-B-A) multi-voies avec Turbo et Laser.',
    mpModeArena: 'Arène 2v2',
    mpModeArenaDesc: 'Max 4 joueurs en 2 équipes face à face. Tir auto, 2 voies de tuyaux, 3 vies.',
    arenaTeamBlue: 'Bleu',
    arenaTeamRed: 'Rouge',
    arenaVictory: "Victoire d'équipe !",
    arenaDefeat: "Défaite d'équipe",
    arenaHitsLabel: (n) => `${n} coups`,
    mpRaceTrackLabel: 'Circuit (Aventure)',
    mpRaceTrackRandom: 'Aléatoire',
    mpRaceLapLabel: (lap, total) => `Tour ${lap}/${total}`,
    mpRaceTurnCue: 'Demi-tour lent !',
    raceTurnCue: 'TOURNE !',
    raceFinishLabel: (pos, total) => `#${pos} / ${total}`,
    itemLaser: 'Rayon laser',
    itemTurbo: 'Turbo',
    floatLaserHit: 'RALENTI !',
    floatBounce: 'REBOND !',
    bossBadge: 'BOSS',
    bossLockedDesc: 'Termine le niveau 5 de ce monde pour débloquer.',
    bossRushTitle: 'Boss Rush',
    bossRushLocked: 'Bats 1 boss pour débloquer',
    bossRushBest: (n) => `Record : ${n}/10`,
    bossRushTransition: (w) => `Zone suivante · Monde ${w}`,
    bossRushHeartUp: '+1 ♥',
    bossVictoryTitle: 'Boss vaincu !',
    bossDefeatTitle: 'Vaincu !',
    bossNames: {
      1: 'Hibou des Champs',
      2: 'Drone Métropole',
      3: 'Ent Ancien',
      4: 'Scorpion Solaire',
      5: 'Golem Glacial',
      6: 'Wyrm de Lave',
      7: 'Kraken Abyssal',
      8: 'Automate Vapeur',
      9: 'Séraphin Astral',
      10: 'Roi Gargouille',
    },
    bossAttackNames: {
      volley: 'SALVE',
      lanes_beam: 'DOUBLE LASER',
      wave_orbs: 'ORBES ONDE',
      burst_spread: 'ÉVENTAIL',
      sweeping_laser: 'BALAYAGE',
      spiral_ring: 'SPIRALE',
      cross_barrage: 'TIR CROISÉ',
    },
    mpWinnerLastAlive: 'Dernier survivant',
    mpWinnerHighScore: 'Meilleur score',
    mpWinnerLabel: 'Vainqueur',
    mpRoomSection: 'Salons en ligne / Wi-Fi',
    mpTabLocal: 'Local / Bots',
    mpTabOnline: 'En ligne P2P',
    mpMaintenanceBadge: '',
    mpOnlineMaintenanceDesc: 'Connexion directe P2P WebRTC pour jouer depuis n’importe quel réseau avec un code.',
    mpOnlineNeedAuth: 'Connecte-toi avec un compte vérifié dans Classement pour créer ou rejoindre des salons En ligne P2P.',
    mpOnlineCreateBtn: 'Créer salon P2P',
    mpOnlineJoinBtn: 'Rejoindre P2P',
    mpOnlineConnecting: 'Négociation de la connexion P2P directe…',
    mpOnlineDirectReady: 'Canal P2P actif : données directes entre joueurs.',
    mpOnlineTurnReady: 'Canal P2P actif via TURN (Safari/mobile).',
    mpOnlineRelayReady: 'Relais cloud actif (bascule auto Safari ↔ Android).',
    dataCloudTitle: 'Données et cloud',
    dataExportBtn: 'Exporter JSON',
    dataImportBtn: 'Importer JSON',
    dataSyncNowBtn: 'Synchroniser',
    dataStatusSynced: 'Synchronisé',
    dataStatusPending: 'En attente',
    dataStatusError: 'Erreur de sauvegarde',
    dataStatusLocal: 'Local uniquement',
    dataExportOk: 'Sauvegarde téléchargée.',
    dataImportOk: 'Sauvegarde fusionnée avec succès.',
    dataImportErr: 'Fichier de sauvegarde invalide (max 256 Ko).',
    mpOnlineErrorFailed: 'Impossible d’établir la connexion P2P directe.',
    mpOnlineErrorTimeout: 'Délai P2P dépassé. Réessaie de créer le salon.',
    partyTitle: 'Mode Party',
    partyRound: (cur, total) => `Manche ${cur}/${total}`,
    partyRollDice: 'Lancer le dé',
    partyRolling: 'Lancement…',
    partyTurnLabel: (name) => `Tour de ${name}`,
    partyStartMinigame: 'Jouer le mini-jeu',
    partyMinigameCoinRain: 'Vol aux Pièces',
    partyMinigameReflex: 'Brèche Précise',
    partyMinigamePipeSprint: 'Sprint de Tuyaux',
    partyMinigameCoinRainDesc: 'Vol classique avec arcs de pièces et tuyaux larges (15 s).',
    partyMinigameReflexDesc: 'Passe par le centre doré de tuyaux étroits (+3 bonus, 15 s).',
    partyMinigamePipeSprintDesc: 'Tuyaux classiques accélérés : +2 par tuyau (15 s).',
    partyMinigameRace: 'Course Express',
    partyMinigameRaceDesc: 'Sprint rapide de 1 tour contre des bots sur la scène principale (Turbo et laser avant).',
    partyMinigameArena: 'Arène Party',
    partyMinigameArenaDesc: 'Duel 2v2 sur la scène principale avec tir auto et 3 vies (35 s).',
    partyWaitGreen: 'Attends le vert…',
    partyTapNow: 'MAINTENANT !',
    partyTooEarly: 'Trop tôt !',
    partyNextRound: 'Manche suivante',
    partyFinishTitle: 'Podium Party',
    partyRewardCoins: (n) => `+${n} pièces gagnées`,
    partyTileStart: 'GO',
    partyTileCoins: '+$',
    partyTileTrap: '-$',
    partyTileBoost: '+2',
    partyTileBack: '-1',
    partyTileStar: '★',
    partyTileMini: 'MG',
    partyTileNormal: '·',
    partyEventMsg: (name, detail) => `${name} : ${detail}`,
    partyTapToJump: 'Touche / Espace pour battre des ailes',
    partyCenterBonus: 'CENTRE +3 !',
    partyLeft: 'Gauche',
    partyRight: 'Droite',
    partyPlayAgain: 'Rejouer',
    partyBoardLabel: 'Plateau Party',
    partyBoard3d: '3D Voxel',
    partyBoard2d: '2D Rénové',
    partyBoardTvLite: 'TV Léger',
    partyCenterCam: 'Centrer',
    partyWaitingTurn: (name) => `En attente de ${name}…`,
    partyWaitingResults: 'En attente des scores…',
    partyOutcomeWin: 'VICTOIRE !',
    partyOutcomeLose: 'DÉFAITE',
    partyOutcomeRank: (rank, total) => `Rang #${rank} sur ${total}`,
    partyContinueBtn: 'Continuer',
    partyOnlineHostNote: 'Partie en ligne : l’hôte gère les tours et les dés.',
    partyFillBotsBtn: 'Compléter (bots)',
    partyMoving: 'Déplacement…',
    partyDiceHint: 'Glisser pour pivoter · D-Pad TV',
    authOrEmail: 'Connexion par e-mail',
    authBackToOptions: 'Retour',
    authTabLogin: 'Connexion',
    authTabRegister: 'Créer un compte',
    authEmailLabel: 'E-mail',
    authEmailPlaceholder: 'vous@email.com',
    authPasswordLabel: 'Mot de passe',
    authConfirmPasswordLabel: 'Confirmer le mot de passe',
    authLoginBtn: 'Se connecter',
    authRegisterBtn: 'S’inscrire',
    authForgotPassword: 'Mot de passe oublié ?',
    authResetTitle: 'Réinitialiser le mot de passe',
    authResetHint: 'Nous vous enverrons un lien pour réinitialiser votre mot de passe.',
    authResetBtn: 'Envoyer le lien',
    authResetSent: 'Vérifiez vos e-mails : le lien a été envoyé.',
    authVerifyTitle: 'Vérifiez votre e-mail',
    authVerifyHint: (email) => `Un lien a été envoyé à ${email}. Ouvrez-le puis appuyez sur vérifier.`,
    authVerifyCheckBtn: 'J’ai vérifié mon e-mail',
    authVerifyResendBtn: 'Renvoyer l’e-mail',
    authVerifyResendWait: (sec) => `Renvoyer (${sec}s)`,
    authVerifyResent: 'E-mail de vérification renvoyé.',
    authVerifyStillPending: 'Pas encore vérifié. Ouvrez le lien dans vos e-mails ou spams.',
    authChooseNameTitle: 'Choisissez votre nom',
    authChooseNameHint: 'Ce sera votre nom public dans le classement (1 à 24 caractères).',
    authChooseNameBtn: 'Enregistrer et continuer',
    authErrInvalidEmail: 'Entrez une adresse e-mail valide.',
    authErrWeakPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
    authErrPasswordMismatch: 'Les mots de passe ne correspondent pas.',
    authErrEmailInUse: 'Cet e-mail est déjà enregistré. Connectez-vous.',
    authErrInvalidCreds: 'E-mail ou mot de passe incorrect.',
    authErrTooManyRequests: 'Trop de tentatives. Patientez un instant.',
    authErrEmailDisabled: 'La connexion par e-mail n’est pas activée dans Firebase Console.',
    authErrNeedName: 'Entrez un nom valide (1 à 24 caractères).',
    authErrGoogleAndroidNotReady: 'Google sur APK nécessite le SHA-1 dans Firebase Console. Utilisez l’e-mail en attendant.',
    authErrGoogleCancelled: 'Connexion Google annulée.',
    authErrPopupBlocked:
      'Le navigateur a bloqué la fenêtre Google (fréquent sur Safari/iOS). Autorisez les pop-ups ou utilisez e-mail et mot de passe.',
    authErrGeneric: 'Impossible de terminer l’action. Réessayez.',
    questsBtn: 'Missions',
    questsTitle: 'Missions du jour',
    questsResetIn: (time) => `Réinit. dans ${time}`,
    questsStreakLabel: (days) => `Série ${days}/7`,
    questsDayShort: (day) => `J${day}`,
    questsClaim: 'Récupérer',
    questsClaimed: 'Récupéré',
    questsInProgress: 'En cours',
    questsBonusTitle: 'Coffre bonus du jour',
    questsBonusHint: 'Termine les 3 missions du jour',
    questsBonusLocked: (done) => `${done}/3 missions`,
    questsSkinExclusive: 'Exclusif missions',
    questsSkinGoalQuests: (goal) => `${goal} missions`,
    questsSkinGoalStreak: (goal) => `Série ${goal} jours`,
    questsSkinUnlocked: 'Débloqué',
    questsToastDone: 'Mission réussie !',
    questsToastClaimed: (coins) => `+${coins} pièces récupérées`,
    questsToastSkin: (name) => `Style exclusif : ${name}`,
    questsDiffEasy: 'Facile',
    questsDiffMedium: 'Moyen',
    questsDiffHard: 'Défi',
    questNames: {
      q_games_3: { title: 'Échauffement', desc: 'Joue 3 parties' },
      q_pipes_10: { title: 'Bon rythme', desc: 'Passe 10 tuyaux' },
      q_coins_10: { title: 'Chasse aux pièces', desc: 'Récupère 10 pièces' },
      q_score_8: { title: 'Décollage', desc: 'Fais 8 pts en une partie' },
      q_pipes_30: { title: 'Pilote habile', desc: 'Passe 30 tuyaux' },
      q_coins_25: { title: 'Poche pleine', desc: 'Récupère 25 pièces' },
      q_powerups_3: { title: 'Bonus actifs', desc: 'Utilise 3 bonus' },
      q_score_18: { title: 'Haute altitude', desc: 'Fais 18 pts en une partie' },
      q_score_30: { title: 'As du ciel', desc: 'Fais 30 pts en une partie' },
      q_streak_5: { title: 'Série dorée', desc: 'Atteins série de 5 pièces' },
      q_shields_2: { title: 'Blindé', desc: 'Brise 2 boucliers' },
      q_coins_50: { title: 'Trésor du jour', desc: 'Récupère 50 pièces' },
    },
    advBtn: 'Aventure',
    advTitle: 'Mode aventure',
    advWorldLabel: (w) => `Monde ${w}`,
    advWorldShort: (w) => `M${w}`,
    advStarsProgress: (d, m) => `${d}/${m} étoiles`,
    advWorldStars: (d, m) => `${d}/${m} ★ dans ce monde`,
    advLockedWorld: (prev) => `Termine M${prev}`,
    advStageFinale: 'Finale du monde (A→B)',
    advMovingTag: 'Mobiles',
    advGoalLabel: (type, target) =>
      type === 'coins'
        ? `Collecte ${target} pièces jusqu’à B`
        : type === 'pipes'
          ? `Passe ${target} tuyaux jusqu’à B`
          : type === 'powerups'
            ? `Utilise ${target} bonus jusqu’à B`
            : 'Vole de A à B',
    advGoalShort: (type, cur, target) =>
      type === 'coins'
        ? `Pièces ${cur}/${target}`
        : type === 'pipes'
          ? `Tuyaux ${cur}/${target}`
          : type === 'powerups'
            ? `Bonus ${cur}/${target}`
            : `But ${cur}/${target}`,
    advVictoryTitle: 'NIVEAU RÉUSSI !',
    advFailedTitle: 'RÉESSAYER',
    advNextLevel: 'Niveau suivant',
    advLevelsBtn: 'Niveaux',
    advRewardBonus: (c) => `+${c} pièces`,
    advSkinUnlocked: (name) => `Apparence débloquée : ${name}`,
    advMapUnlocked: (name) => `Lieu débloqué : ${name}`,
    advToastWorldSkin: 'Nouveau style 1930s !',
    advToastWorldMap: 'Nouveau lieu débloqué !',
    skinAdvLockedTitle: (name, w) => `${name} — termine le Monde ${w} en Aventure`,
    skinAchLockedTitle: (name, req) => `${name} — ${req}`,
    skinUnlockHowTitle: 'Comment débloquer',
    skinUnlockCoinsRemaining: (have, cost) =>
      `${have} / ${cost} pièces (il manque ${Math.max(0, cost - have)})`,
    skinUnlockSeasonalNote: 'Disponible pendant l’événement de Noël.',
    skinUnlockProgress: (current, goal) => `Progression : ${current}/${goal}`,
    skinUnlockTagCoins: 'Pièces',
    skinUnlockTagQuests: 'Missions',
    skinUnlockTagAdventure: 'Aventure',
    skinUnlockTagBossRush: 'Boss Rush',
    skinUnlockTagAchievement: 'Succès',
    skinUnlockTagSeasonal: 'Noël',
    mapAdvLockedTitle: (name, w) => `${name} — termine le Monde ${w} en Aventure`,
    gamepadHint: 'Manette / TV : D-Pad déplacer · A choisir · B retour · LB/RB mondes',
  },
};

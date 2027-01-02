import { useEffect, useState } from 'react';
import {
  Bot,
  Crown,
  Dices,
  Flag,
  Globe,
  Heart,
  LogOut,
  Play,
  Plus,
  Shield,
  Swords,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../game/i18n';
import { ARENA_MAX_PLAYERS, BATTLE_MAX_LIVES, MAX_MULTIPLAYER_BOTS } from '../game/multiplayer';
import type {
  BotDifficulty,
  LanRoomSnapshot,
  LanTransportMode,
  MultiplayerMode,
} from '../game/types';
import { PixelBirdPreview } from './PixelBirdPreview';

interface LanModalProps {
  t: TranslationStrings;
  mode: LanTransportMode;
  room: LanRoomSnapshot | null;
  selfId: string | null;
  initialAlias: string;
  localIps: string[];
  error: string | null;
  busy: boolean;
  mpMode: MultiplayerMode;
  botCount: number;
  botDifficulty: BotDifficulty;
  mpChannel: 'local' | 'online_p2p';
  isVerifiedSignedIn: boolean;
  p2pStatus: 'idle' | 'connecting' | 'connected' | 'error';
  p2pTransport?: 'idle' | 'connecting' | 'direct' | 'turn' | 'relay';
  unlockedRaceLevels: { index: number; world: number; stage: number }[];
  raceRandom: boolean;
  raceLevelIndex: number | null;
  onChangeRaceRandom: (val: boolean) => void;
  onChangeRaceLevelIndex: (idx: number | null) => void;
  onChangeMpChannel: (channel: 'local' | 'online_p2p') => void;
  onChangeMpMode: (mode: MultiplayerMode) => void;
  onChangeBotCount: (count: number) => void;
  onChangeBotDifficulty: (difficulty: BotDifficulty) => void;
  onStartWithBots: (alias: string) => void;
  onStartParty: (alias: string) => void;
  onCreateRoom: (alias: string) => void;
  onJoinRoom: (code: string, alias: string, ip?: string) => void;
  onCreateP2PRoom: (alias: string) => void;
  onJoinP2PRoom: (code: string, alias: string) => void;
  onCancel?: () => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export function LanModal({
  t,
  mode,
  room,
  selfId,
  initialAlias,
  localIps,
  error,
  busy,
  mpMode,
  botCount,
  botDifficulty,
  mpChannel,
  isVerifiedSignedIn,
  p2pStatus,
  p2pTransport = 'idle',
  unlockedRaceLevels,
  raceRandom,
  raceLevelIndex,
  onChangeRaceRandom,
  onChangeRaceLevelIndex,
  onChangeMpChannel,
  onChangeMpMode,
  onChangeBotCount,
  onChangeBotDifficulty,
  onStartWithBots,
  onStartParty,
  onCreateRoom,
  onJoinRoom,
  onCreateP2PRoom,
  onJoinP2PRoom,
  onCancel,
  onStartMatch,
  onLeaveRoom,
  onClose,
}: LanModalProps) {
  const [alias, setAlias] = useState(initialAlias || 'Player');
  const [code, setCode] = useState('');
  const [hostIp, setHostIp] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (initialAlias && !alias) setAlias(initialAlias);
  }, [initialAlias, alias]);

  const isHost = Boolean(room && selfId && room.hostId === selfId);
  const modeLabel =
    mode === 'p2p'
      ? t.lanModeP2p
      : mode === 'android'
        ? t.lanModeAndroid
        : mode === 'firestore'
          ? t.lanModeFirestore
          : mode === 'broadcast'
            ? t.lanModeBroadcast
            : mode === 'http'
              ? t.lanModeHttp
              : t.lanModeWs;

  const activeRoomMode: MultiplayerMode = room?.gameMode ?? mpMode;
  const maxBotsForMode = mpMode === 'arena' ? ARENA_MAX_PLAYERS - 1 : MAX_MULTIPLAYER_BOTS;
  const clampedBotCount = Math.min(maxBotsForMode, botCount);
  const sortedPlayers = room
    ? [...room.players].sort((a, b) => {
        if (activeRoomMode === 'battle' || activeRoomMode === 'arena') {
          const aAlive = a.alive && (a.lives ?? 1) > 0 ? 1 : 0;
          const bAlive = b.alive && (b.lives ?? 1) > 0 ? 1 : 0;
          if (bAlive !== aAlive) return bAlive - aAlive;
        }
        return b.score - a.score || (b.alive ? 1 : 0) - (a.alive ? 1 : 0);
      })
    : [];

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanedCode = code.trim().toUpperCase();
    if (mpChannel === 'online_p2p') {
      if (!cleanedCode) {
        setLocalError(t.lanErrorNeedCode);
        return;
      }
      onJoinP2PRoom(cleanedCode, alias.trim() || 'Player');
      return;
    }
    if (mode === 'android' && !hostIp.trim()) {
      setLocalError(t.lanErrorNeedIp);
      return;
    }
    if (!cleanedCode) {
      setLocalError(t.lanErrorNeedCode);
      return;
    }
    onJoinRoom(cleanedCode, alias.trim() || 'Player', hostIp.trim());
  };

  const mpModeOptions: {
    id: MultiplayerMode;
    label: string;
    desc: string;
    icon: React.ReactNode;
    activeClass: string;
  }[] = [
    {
      id: 'classic',
      label: t.mpModeClassic,
      desc: t.mpModeClassicDesc,
      icon: <Wifi className="w-3.5 h-3.5" aria-hidden="true" />,
      activeClass: 'border-sky-400/70 bg-sky-500/20 text-sky-100',
    },
    {
      id: 'battle',
      label: t.mpModeBattle,
      desc: t.mpModeBattleDesc,
      icon: <Swords className="w-3.5 h-3.5" aria-hidden="true" />,
      activeClass: 'border-rose-400/70 bg-rose-500/20 text-rose-100',
    },
    {
      id: 'party',
      label: t.mpModeParty,
      desc: t.mpModePartyDesc,
      icon: <Dices className="w-3.5 h-3.5" aria-hidden="true" />,
      activeClass: 'border-amber-400/70 bg-amber-500/20 text-amber-100',
    },
    {
      id: 'race',
      label: t.mpModeRace,
      desc: t.mpModeRaceDesc,
      icon: <Flag className="w-3.5 h-3.5" aria-hidden="true" />,
      activeClass: 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100',
    },
    {
      id: 'arena',
      label: t.mpModeArena,
      desc: t.mpModeArenaDesc,
      icon: <Shield className="w-3.5 h-3.5" aria-hidden="true" />,
      activeClass: 'border-indigo-400/70 bg-indigo-500/20 text-indigo-100',
    },
  ];

  const selectedModeInfo = mpModeOptions.find((m) => m.id === mpMode) ?? mpModeOptions[0];
  const diffOptions: { id: BotDifficulty; label: string }[] = [
    { id: 'easy', label: t.mpDiffEasy },
    { id: 'normal', label: t.mpDiffNormal },
    { id: 'hard', label: t.mpDiffHard },
  ];

  const safeAlias = alias.trim() || 'Player';
  const roomModeBadge =
    activeRoomMode === 'battle'
      ? t.mpModeBattle
      : activeRoomMode === 'arena'
        ? t.mpModeArena
        : activeRoomMode === 'party'
          ? t.mpModeParty
          : activeRoomMode === 'race'
            ? t.mpModeRace
            : t.mpModeClassic;

  return (
    <div className="space-y-4 overflow-y-auto pr-0.5 max-h-[75dvh]">
      <div className="flex items-center justify-between pb-3 border-b border-[#263854]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">{t.lanTitle}</h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{modeLabel}</p>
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

      {(error || localError) && (
        <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-lg px-3 py-2">
          {localError || error}
        </div>
      )}

      {!room ? (
        <div className="space-y-4">
          {/* Channel switcher: Local / Bots vs Online P2P (Maintenance) */}
          <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label={t.lanTitle}>
            <button
              type="button"
              role="tab"
              aria-selected={mpChannel === 'local'}
              onClick={() => {
                setLocalError(null);
                onChangeMpChannel('local');
              }}
              className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                mpChannel === 'local'
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                  : 'bg-[#0b1220]/70 border-[#263854] text-slate-300 hover:bg-[#17253b]'
              }`}
            >
              <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.mpTabLocal}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mpChannel === 'online_p2p'}
              onClick={() => {
                setLocalError(null);
                onChangeMpChannel('online_p2p');
              }}
              className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 min-w-0 ${
                mpChannel === 'online_p2p'
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                  : 'bg-[#0b1220]/70 border-[#263854] text-slate-300 hover:bg-[#17253b]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.mpTabOnline}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lan-alias" className="text-xs font-medium text-slate-300">
              {t.lanAliasLabel}
            </label>
            <input
              id="lan-alias"
              type="text"
              maxLength={16}
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          {mpChannel === 'online_p2p' ? (
            <div className="space-y-3">
              {!isVerifiedSignedIn && (
                <div className="bg-rose-500/10 border border-rose-400/35 rounded-xl px-3 py-2 text-[11px] text-rose-200 leading-snug">
                  {t.mpOnlineNeedAuth}
                </div>
              )}

              {/* Classic / Battle / Party / Race / Arena selector for Online P2P */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-300">{t.mpModeLabel}</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {mpModeOptions.map((opt) => {
                    const selected = mpMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeMpMode(opt.id)}
                        className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
                          selected
                            ? opt.activeClass
                            : 'bg-[#0b1220]/70 border-[#263854] text-slate-300 hover:bg-[#17253b]'
                        }`}
                      >
                        {opt.icon}
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                {mpMode === 'party' && (
                  <p className="text-[11px] text-amber-200/90 leading-snug">{t.partyOnlineHostNote}</p>
                )}
                {mpMode === 'arena' && (
                  <p className="text-[11px] text-indigo-200/90 leading-snug">{t.mpModeArenaDesc}</p>
                )}
                {mpMode === 'race' && (
                  <div className="pt-1 flex items-center gap-2">
                    <label htmlFor="p2p-race-track" className="text-[11px] text-slate-400 shrink-0">
                      {t.mpRaceTrackLabel}
                    </label>
                    <select
                      id="p2p-race-track"
                      value={raceRandom || raceLevelIndex === null ? 'random' : String(raceLevelIndex)}
                      onChange={(e) => {
                        if (e.target.value === 'random') {
                          onChangeRaceRandom(true);
                          onChangeRaceLevelIndex(null);
                        } else {
                          onChangeRaceRandom(false);
                          onChangeRaceLevelIndex(Number(e.target.value));
                        }
                      }}
                      className="flex-1 bg-[#0b1220] border border-[#2f4566] rounded-lg px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="random">{t.mpRaceTrackRandom}</option>
                      {unlockedRaceLevels.map((lvl) => (
                        <option key={lvl.index} value={lvl.index}>
                          {t.advWorldShort(lvl.world)}-{lvl.stage}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy || !isVerifiedSignedIn}
                  onClick={() => {
                    setLocalError(null);
                    onCreateP2PRoom(safeAlias);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {busy ? t.lanConnecting : t.mpOnlineCreateBtn}
                </button>
                {busy && onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-3 py-2 rounded-xl bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    {t.lanCancelBtn}
                  </button>
                )}
              </div>

              <form onSubmit={handleJoin} className="space-y-2">
                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <label htmlFor="p2p-code" className="text-xs font-medium text-slate-300">
                      {t.lanCodeLabel}
                    </label>
                    <input
                      id="p2p-code"
                      type="text"
                      maxLength={6}
                      placeholder={t.lanCodePlaceholder}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-sm font-mono-tabular uppercase tracking-widest text-slate-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !isVerifiedSignedIn}
                    className="h-[38px] px-4 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-amber-400/40 text-amber-200 font-semibold text-xs transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t.mpOnlineJoinBtn}
                  </button>
                </div>
              </form>

              {p2pStatus === 'connecting' && (
                <p className="text-[11px] text-amber-300">{t.mpOnlineConnecting}</p>
              )}
              {p2pStatus === 'connected' && (
                <p className="text-[11px] text-emerald-300">
                  {p2pTransport === 'relay'
                    ? t.mpOnlineRelayReady
                    : p2pTransport === 'turn'
                      ? t.mpOnlineTurnReady
                      : t.mpOnlineDirectReady}
                </p>
              )}
            </div>
          ) : (
            <>
              {/* Mode selector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-300">{t.mpModeLabel}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" role="tablist" aria-label={t.mpModeLabel}>
                  {mpModeOptions.map((opt) => {
                    const selected = mpMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChangeMpMode(opt.id)}
                        className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold transition-colors inline-flex flex-col items-center justify-center gap-1 ${
                          selected
                            ? opt.activeClass
                            : 'bg-[#0b1220]/70 border-[#263854] text-slate-300 hover:bg-[#17253b]'
                        }`}
                      >
                        {opt.icon}
                        <span className="truncate max-w-full">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{selectedModeInfo.desc}</p>
                {mpMode === 'race' && (
                  <div className="bg-[#0b1220]/65 border border-cyan-400/35 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <label htmlFor="local-race-track" className="text-xs text-cyan-100 font-medium shrink-0">
                      {t.mpRaceTrackLabel}
                    </label>
                    <select
                      id="local-race-track"
                      value={raceRandom || raceLevelIndex === null ? 'random' : String(raceLevelIndex)}
                      onChange={(e) => {
                        if (e.target.value === 'random') {
                          onChangeRaceRandom(true);
                          onChangeRaceLevelIndex(null);
                        } else {
                          onChangeRaceRandom(false);
                          onChangeRaceLevelIndex(Number(e.target.value));
                        }
                      }}
                      className="flex-1 max-w-[160px] bg-[#111c2d] border border-[#2f4566] rounded-lg px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="random">{t.mpRaceTrackRandom}</option>
                      {unlockedRaceLevels.map((lvl) => (
                        <option key={lvl.index} value={lvl.index}>
                          {t.advWorldShort(lvl.world)}-{lvl.stage}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Bot configuration */}
              <div className="bg-[#0b1220]/65 border border-[#263854] rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                    <Bot className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                    <span>{t.mpBotsLabel(clampedBotCount)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="-"
                      onClick={() => onChangeBotCount(Math.max(0, clampedBotCount - 1))}
                      className="w-6 h-6 rounded-md bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-100 text-xs font-bold inline-flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-xs font-mono-tabular font-bold text-cyan-200">
                      {clampedBotCount}
                    </span>
                    <button
                      type="button"
                      aria-label="+"
                      onClick={() => onChangeBotCount(Math.min(maxBotsForMode, clampedBotCount + 1))}
                      className="w-6 h-6 rounded-md bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-100 text-xs font-bold inline-flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={maxBotsForMode}
                  step={1}
                  value={clampedBotCount}
                  aria-label={t.mpBotsLabel(clampedBotCount)}
                  onChange={(e) => onChangeBotCount(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />

                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">{t.mpBotDiffLabel}</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {diffOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeBotDifficulty(opt.id)}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium transition-colors ${
                          botDifficulty === opt.id
                            ? opt.id === 'hard'
                              ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                              : opt.id === 'easy'
                                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                                : 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                            : 'bg-[#111c2d] border-[#263854] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    if (mpMode === 'party') {
                      onStartParty(safeAlias);
                    } else {
                      onStartWithBots(safeAlias);
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-[11px] tracking-wide transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
                >
                  {mpMode === 'party' ? (
                    <>
                      <Dices className="w-4 h-4 shrink-0" />
                      {t.mpPlayParty}
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      {t.mpPlayWithBots}
                    </>
                  )}
                </button>
              </div>

              {/* Room create/join section */}
              {mpMode !== 'party' && (
                <div className="space-y-3 pt-3 border-t border-[#263854]">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Wifi className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>{t.mpRoomSection}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setLocalError(null);
                        onCreateRoom(safeAlias);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#17253b] hover:bg-[#203350] border border-sky-400/40 text-sky-100 font-semibold text-xs transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {busy ? t.lanConnecting : t.lanCreateRoom}
                    </button>
                    {busy && onCancel && (
                      <button
                        type="button"
                        onClick={onCancel}
                        className="px-3 py-2 rounded-xl bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        {t.lanCancelBtn}
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleJoin} className="space-y-2">
                    {mode === 'android' && (
                      <div className="space-y-1">
                        <label htmlFor="lan-ip" className="text-xs font-medium text-slate-300">
                          {t.lanIpLabel}
                        </label>
                        <input
                          id="lan-ip"
                          type="text"
                          inputMode="decimal"
                          placeholder={t.lanIpPlaceholder}
                          value={hostIp}
                          onChange={(e) => setHostIp(e.target.value)}
                          className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                        />
                      </div>
                    )}

                    <div className="flex gap-2 items-end">
                      <div className="flex-1 space-y-1">
                        <label htmlFor="lan-code" className="text-xs font-medium text-slate-300">
                          {t.lanCodeLabel}
                        </label>
                        <input
                          id="lan-code"
                          type="text"
                          maxLength={6}
                          placeholder={t.lanCodePlaceholder}
                          value={code}
                          onChange={(e) => setCode(e.target.value.toUpperCase())}
                          className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-sm font-mono-tabular uppercase tracking-widest text-slate-100 focus:outline-none focus:border-sky-400"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="h-[38px] px-4 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-sky-400/40 text-sky-200 font-semibold text-xs transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        {t.lanJoinRoom}
                      </button>
                    </div>
                  </form>

                  <p className="text-[11px] text-slate-400 leading-relaxed">{t.lanStealHint}</p>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-[#0b1220] border border-[#263854] rounded-xl px-4 py-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>{t.lanRoomLabel}</span>
                <span className="text-[10px] font-semibold text-sky-300">· {roomModeBadge}</span>
              </div>
              <div className="font-arcade text-lg text-amber-300 tracking-widest tabular-nums">
                {room.code}
              </div>
              {(room.hostIp || localIps.length > 0) && (
                <div className="text-[11px] font-mono-tabular text-sky-300 mt-0.5">
                  IP: {room.hostIp || localIps[0]}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-rose-200 hover:bg-rose-500/10 inline-flex items-center gap-1 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.lanLeaveRoom}
            </button>
          </div>

          {mode === 'p2p' && (
            <div className="flex items-center gap-2 bg-sky-500/10 border border-sky-400/35 rounded-lg px-2.5 py-1.5 text-[11px] text-sky-200">
              <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {t.mpTabOnline}
                {p2pStatus === 'connected'
                  ? ` — ${
                      p2pTransport === 'relay'
                        ? t.mpOnlineRelayReady
                        : p2pTransport === 'turn'
                          ? t.mpOnlineTurnReady
                          : t.mpOnlineDirectReady
                    }`
                  : p2pStatus === 'connecting'
                    ? ` — ${t.mpOnlineConnecting}`
                    : ''}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.lanPlayersLabel(room.players.length)}</span>
            </div>
            <div className="divide-y divide-[#1d2d45] bg-[#0b1220]/60 border border-[#263854] rounded-xl px-3">
              {sortedPlayers.map((p) => {
                const isMe = p.id === selfId;
                const livesCount = p.lives ?? (activeRoomMode === 'battle' ? BATTLE_MAX_LIVES : 1);
                return (
                  <div key={p.id} className="py-2 flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                      aria-hidden="true"
                    />
                    <PixelBirdPreview skinId={p.skinId} scale={1} className="w-6 h-4" />
                    <div className="min-w-0 flex-1 flex items-center gap-1.5">
                      <span
                        className={`text-xs truncate ${
                          isMe ? 'font-bold text-amber-200' : 'font-medium text-slate-100'
                        }`}
                      >
                        {p.alias}
                      </span>
                      {p.isHost && (
                        <Crown className="w-3 h-3 text-amber-400 shrink-0" aria-label={t.lanHostTag} />
                      )}
                      {p.isBot && (
                        <span className="text-[9px] font-semibold text-cyan-300 shrink-0">
                          {t.mpBotTag}
                        </span>
                      )}
                      {activeRoomMode === 'arena' && (p.team === 'blue' || p.team === 'red') && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            p.team === 'blue'
                              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                              : 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                          }`}
                        >
                          {p.team === 'blue' ? t.arenaTeamBlue : t.arenaTeamRed}
                        </span>
                      )}
                      {isMe && (
                        <span className="text-[10px] text-amber-300/90 shrink-0">{t.youTag}</span>
                      )}
                    </div>
                    {(activeRoomMode === 'battle' || activeRoomMode === 'arena') && (
                      <div className="flex items-center gap-0.5 shrink-0" aria-label={t.mpBattleLives(livesCount)}>
                        {Array.from({ length: BATTLE_MAX_LIVES }).map((_, i) => (
                          <Heart
                            key={i}
                            className={`w-3 h-3 ${
                              i < livesCount ? 'text-rose-400 fill-rose-400' : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    {activeRoomMode === 'race' && (
                      <span className="text-[10px] font-mono-tabular font-semibold text-cyan-300 shrink-0">
                        L{Math.min(3, p.raceLap ?? 1)}/3
                      </span>
                    )}
                    <span className="text-xs font-mono-tabular font-semibold text-slate-200 shrink-0">
                      {p.score}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-snug">{t.lanStealHint}</p>

          {isHost ? (
            <button
              type="button"
              onClick={onStartMatch}
              className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs tracking-wider transition-colors arcade-btn-shadow inline-flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {room.status === 'playing' ? t.lanRematch : t.lanStartMatch}
            </button>
          ) : (
            <div className="text-center text-xs text-slate-300 py-2">
              {t.lanWaitingHost}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


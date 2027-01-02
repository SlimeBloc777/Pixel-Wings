import { Coins, Dices, FastForward, Flag, Gamepad2, Rewind, Skull, Star } from 'lucide-react';
import type { TranslationStrings } from '../game/i18n';
import { PARTY_BOARD_TILES, type PartyParticipant } from '../game/multiplayer';
import { PixelBirdPreview } from './PixelBirdPreview';

interface PartyBoard2DProps {
  t: TranslationStrings;
  participants: PartyParticipant[];
  activeActorId: string | null;
  diceValue: number | null;
  rolling: boolean;
  moving: boolean;
  canRoll: boolean;
  lastEvent: string;
  fullscreen?: boolean;
  onRoll: () => void;
}

// 16 perimeter positions on a 5x5 grid (clockwise from top-left)
const PERIMETER_COORDS: { row: number; col: number }[] = [
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { row: 0, col: 2 },
  { row: 0, col: 3 },
  { row: 0, col: 4 },
  { row: 1, col: 4 },
  { row: 2, col: 4 },
  { row: 3, col: 4 },
  { row: 4, col: 4 },
  { row: 4, col: 3 },
  { row: 4, col: 2 },
  { row: 4, col: 1 },
  { row: 4, col: 0 },
  { row: 3, col: 0 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
];

export function PartyBoard2D({
  t,
  participants,
  activeActorId,
  diceValue,
  rolling,
  moving,
  canRoll,
  lastEvent,
  fullscreen = false,
  onRoll,
}: PartyBoard2DProps) {
  const activeActor = participants.find((p) => p.id === activeActorId) ?? participants[0];

  const tileMeta = (type: string) => {
    switch (type) {
      case 'start':
        return {
          cls: 'bg-gradient-to-b from-sky-500/40 to-sky-700/40 border-sky-300/70 text-sky-100',
          icon: <Flag className="w-3.5 h-3.5 text-sky-200" />,
          label: t.partyTileStart,
        };
      case 'coins':
        return {
          cls: 'bg-gradient-to-b from-amber-400/35 to-amber-600/35 border-amber-300/70 text-amber-100',
          icon: <Coins className="w-3.5 h-3.5 text-amber-200" />,
          label: t.partyTileCoins,
        };
      case 'trap':
        return {
          cls: 'bg-gradient-to-b from-rose-500/35 to-rose-700/35 border-rose-300/70 text-rose-100',
          icon: <Skull className="w-3.5 h-3.5 text-rose-200" />,
          label: t.partyTileTrap,
        };
      case 'boost':
        return {
          cls: 'bg-gradient-to-b from-emerald-400/35 to-emerald-700/35 border-emerald-300/70 text-emerald-100',
          icon: <FastForward className="w-3.5 h-3.5 text-emerald-200" />,
          label: t.partyTileBoost,
        };
      case 'back':
        return {
          cls: 'bg-gradient-to-b from-orange-400/35 to-orange-700/35 border-orange-300/70 text-orange-100',
          icon: <Rewind className="w-3.5 h-3.5 text-orange-200" />,
          label: t.partyTileBack,
        };
      case 'star':
        return {
          cls: 'bg-gradient-to-b from-yellow-300/45 to-amber-600/45 border-yellow-200/80 text-yellow-100',
          icon: <Star className="w-3.5 h-3.5 text-yellow-200 fill-yellow-300" />,
          label: t.partyTileStar,
        };
      case 'minigame':
        return {
          cls: 'bg-gradient-to-b from-purple-500/40 to-fuchsia-700/40 border-purple-300/75 text-purple-100',
          icon: <Gamepad2 className="w-3.5 h-3.5 text-purple-200" />,
          label: t.partyTileMini,
        };
      default:
        return {
          cls: 'bg-gradient-to-b from-[#1a2b46] to-[#111e33] border-[#2e4466] text-slate-300',
          icon: null,
          label: '',
        };
    }
  };

  return (
    <div
      className={`relative bg-[#0d2238] border-2 border-[#2a4a6e] rounded-2xl p-2.5 shadow-inner overflow-hidden ${
        fullscreen ? 'w-full h-full flex items-center justify-center' : ''
      }`}
    >
      {/* Subtle island grass border glow */}
      <div
        className={`relative grid grid-cols-5 gap-1.5 z-10 ${
          fullscreen ? 'h-full max-h-full max-w-full aspect-square' : 'w-full'
        }`}
      >
        {Array.from({ length: 25 }).map((_, gridIdx) => {
          const row = Math.floor(gridIdx / 5);
          const col = gridIdx % 5;
          const tileIdx = PERIMETER_COORDS.findIndex((c) => c.row === row && c.col === col);
          if (tileIdx === -1) {
            if (row === 1 && col === 1) {
              return (
                <div
                  key={gridIdx}
                  className="col-span-3 row-span-3 flex flex-col items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#10263e] to-[#0a1829] border border-[#2e4f73] p-2 text-center shadow-inner"
                >
                  {activeActor && (
                    <div className="flex items-center gap-1.5 max-w-full">
                      <span
                        className="inline-flex items-center justify-center w-6 h-5 rounded-md border border-slate-950/70 shrink-0"
                        style={{ backgroundColor: `${activeActor.color}33`, borderColor: activeActor.color }}
                      >
                        <PixelBirdPreview skinId={activeActor.skinId} scale={1} className="w-5 h-4" />
                      </span>
                      <span className="text-[11px] font-semibold text-sky-100 truncate">
                        {t.partyTurnLabel(activeActor.alias)}
                      </span>
                    </div>
                  )}

                  <div
                    className={`w-12 h-12 rounded-xl border-2 border-amber-400 bg-amber-100 text-slate-950 font-arcade text-xl flex items-center justify-center shadow-md tabular-nums ${
                      rolling ? 'animate-spin' : ''
                    }`}
                  >
                    {rolling ? '?' : diceValue ?? '–'}
                  </div>

                  {canRoll ? (
                    <button
                      type="button"
                      disabled={rolling || moving}
                      onClick={onRoll}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 shadow disabled:opacity-50"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      {rolling ? t.partyRolling : moving ? t.partyMoving : t.partyRollDice}
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-300 truncate max-w-full">
                      {moving
                        ? t.partyMoving
                        : activeActor?.isBot
                          ? `${t.mpBotTag}…`
                          : t.partyWaitingTurn(activeActor?.alias ?? '')}
                    </span>
                  )}

                  {lastEvent && (
                    <div className="text-[10px] font-medium text-emerald-300 truncate max-w-full">
                      {lastEvent}
                    </div>
                  )}
                </div>
              );
            }
            return null;
          }

          const tile = PARTY_BOARD_TILES[tileIdx];
          const meta = tileMeta(tile.type);
          const occupants = participants.filter((p) => p.pos === tileIdx);
          const isTurnTile = Boolean(activeActor && activeActor.pos === tileIdx);

          return (
            <div
              key={gridIdx}
              className={`relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-0.5 transition-transform ${meta.cls} ${
                isTurnTile ? 'ring-2 ring-amber-300 scale-[1.03]' : ''
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[7px] font-mono-tabular opacity-75">
                {tileIdx + 1}
              </span>
              {meta.icon}
              {meta.label && (
                <span className="text-[8px] font-bold leading-none mt-0.5 tracking-tight">
                  {meta.label}
                </span>
              )}
              {occupants.length > 0 && (
                <div className="absolute -bottom-1 inset-x-0 flex justify-center -space-x-1.5 pointer-events-none">
                  {occupants.slice(0, 4).map((o) => (
                    <div
                      key={o.id}
                      title={o.alias}
                      className="w-6 h-5 rounded-md border border-slate-950 shadow-sm flex items-center justify-center"
                      style={{ backgroundColor: o.color }}
                    >
                      <PixelBirdPreview skinId={o.skinId} scale={1} className="w-4 h-3" />
                    </div>
                  ))}
                  {occupants.length > 4 && (
                    <span className="px-1 rounded bg-slate-950/90 text-[7px] text-white font-bold flex items-center">
                      +{occupants.length - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

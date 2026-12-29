import { Award, Compass, Target, TrendingUp, Zap } from 'lucide-react';
import type { ToastItem } from '../game/types';

interface ToastStackProps {
  toasts: ToastItem[];
}

export function ToastStack({ toasts }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-3 top-16 sm:right-4 sm:top-20 z-40 flex flex-col gap-2 max-w-[260px]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const borderCls =
          toast.kind === 'rankUp'
            ? 'border-emerald-400/60'
            : toast.kind === 'steal'
              ? 'border-sky-400/60'
              : toast.kind === 'adventure'
                ? 'border-cyan-300/70'
                : toast.kind === 'quest'
                  ? 'border-amber-300/70'
                  : 'border-amber-400/60';
        const icon =
          toast.kind === 'rankUp' ? (
            <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
          ) : toast.kind === 'steal' ? (
            <Zap className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
          ) : toast.kind === 'adventure' ? (
            <Compass className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
          ) : toast.kind === 'quest' ? (
            <Target className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          ) : (
            <Award className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          );

        return (
          <div
            key={toast.id}
            className={`bg-[#0b1220]/92 backdrop-blur-sm border ${borderCls} rounded-xl px-3 py-2 shadow-lg flex items-center gap-2.5 animate-arcade-pop`}
          >
            {icon}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100 leading-tight truncate">
                {toast.title}
              </div>
              {toast.subtitle && (
                <div className="text-[11px] text-slate-300 leading-tight truncate mt-0.5">
                  {toast.subtitle}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

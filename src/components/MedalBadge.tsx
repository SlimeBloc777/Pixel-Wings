import { MEDAL_META } from '../game/constants';
import type { MedalId } from '../game/types';

interface MedalBadgeProps {
  medal: MedalId;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function MedalBadge({ medal, size = 'md', showLabel = false }: MedalBadgeProps) {
  const meta = MEDAL_META[medal];
  const dim = size === 'sm' ? 20 : size === 'lg' ? 48 : 30;

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 16 16"
        className="pixel-art shrink-0"
        aria-label={meta.label}
      >
        <rect x="4" y="1" width="8" height="14" fill="#0f172a" />
        <rect x="2" y="3" width="12" height="10" fill="#0f172a" />
        <rect x="1" y="4" width="14" height="8" fill="#0f172a" />
        <rect x="4" y="2" width="8" height="12" fill={meta.primary} />
        <rect x="2" y="4" width="12" height="8" fill={meta.primary} />
        <rect x="3" y="3" width="10" height="10" fill={meta.primary} />
        <rect x="5" y="4" width="6" height="2" fill={meta.border} />
        <rect x="4" y="5" width="2" height="4" fill={meta.border} />
        <rect x="5" y="10" width="6" height="2" fill={meta.secondary} />
        <rect x="10" y="6" width="2" height="4" fill={meta.secondary} />
        {medal !== 'none' && (
          <>
            <rect x="7" y="5" width="2" height="6" fill={meta.border} opacity="0.85" />
            <rect x="6" y="7" width="4" height="2" fill={meta.border} opacity="0.85" />
          </>
        )}
      </svg>
      {showLabel && (
        <span className="text-xs font-medium text-slate-200 whitespace-nowrap">{meta.label}</span>
      )}
    </span>
  );
}

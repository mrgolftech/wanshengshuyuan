import { ArrowDown, ArrowUp, Flame, Minus, RotateCcw, Sparkles } from 'lucide-react';
import type { MonthEntry } from '../types';

interface RankDeltaBadgeProps {
  entry: MonthEntry;
  compact?: boolean;
}

export function RankDeltaBadge({ entry, compact = false }: RankDeltaBadgeProps) {
  if (entry.rankDelta === 'new') {
    if (entry.isReentry) {
      return (
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
          style={{
            backgroundColor: 'var(--brand-green-soft)',
            color: 'var(--brand-green)',
          }}
          title={`累计第 ${entry.totalAppearancesUpTo} 次上榜（重返榜单）`}
        >
          <RotateCcw className="h-3 w-3 shrink-0" />
          <span>回榜</span>
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide"
        style={{
          backgroundColor: 'var(--accent-vermilion-soft)',
          color: 'var(--accent-vermilion)',
        }}
        title="首次登上万圣月榜"
      >
        <Sparkles className="h-3 w-3 shrink-0" />
        <span>NEW</span>
      </span>
    );
  }

  if (entry.rankDelta === 'up') {
    return (
      <span
        className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        style={{
          backgroundColor: 'var(--brand-green-soft)',
          color: 'var(--brand-green)',
        }}
        title={`较上期上升 ${entry.deltaValue} 位（上期第 ${entry.prevRank} 名）`}
      >
        <ArrowUp className="h-3 w-3 shrink-0" />
        <span>{entry.deltaValue}</span>
      </span>
    );
  }

  if (entry.rankDelta === 'down') {
    return (
      <span
        className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-secondary)',
        }}
        title={`较上期下降 ${entry.deltaValue} 位（上期第 ${entry.prevRank} 名）`}
      >
        <ArrowDown className="h-3 w-3 shrink-0" />
        <span>{entry.deltaValue}</span>
      </span>
    );
  }

  if (entry.streak >= 2) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        style={{
          backgroundColor: 'var(--accent-gold-soft)',
          color: 'var(--accent-gold)',
        }}
        title={`连续 ${entry.streak} 期保持在榜，位次持平`}
      >
        <Flame className="h-3 w-3 shrink-0" />
        <span>{compact ? `连${entry.streak}` : `蝉联 ${entry.streak} 期`}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        color: 'var(--text-secondary)',
      }}
      title="名次较上期持平"
    >
      <Minus className="h-3 w-3 shrink-0" />
      <span>持平</span>
    </span>
  );
}

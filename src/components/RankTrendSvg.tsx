import { allMonths, formatMonthDot } from '../data';
import type { BookOccurrence } from '../types';

interface RankTrendSvgProps {
  occurrences: BookOccurrence[];
  height?: number;
  interactive?: boolean;
  onSelectMonth?: (ym: string) => void;
}

export function RankTrendSvg({
  occurrences,
  height = 148,
  interactive = false,
  onSelectMonth,
}: RankTrendSvgProps) {
  const width = 560;
  const padL = interactive ? 34 : 10;
  const padR = interactive ? 14 : 8;
  const padT = interactive ? 18 : 10;
  const padB = interactive ? 26 : 10;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const occMap = new Map(occurrences.map((o) => [o.month, o.rank]));
  const xFor = (idx: number) =>
    padL + (allMonths.length > 1 ? (idx / (allMonths.length - 1)) * plotW : 0);
  const yFor = (rank: number) => padT + ((rank - 1) / 19) * plotH;

  const segments: { x: number; y: number; month: string; rank: number }[][] = [];
  let current: { x: number; y: number; month: string; rank: number }[] = [];

  allMonths.forEach((ym, idx) => {
    const rank = occMap.get(ym);
    if (rank !== undefined) {
      current.push({ x: xFor(idx), y: yFor(rank), month: ym, rank });
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  });
  if (current.length > 0) segments.push(current);

  const allPoints = segments.flat();
  const guideRanks = interactive ? [1, 5, 10, 15, 20] : [1, 10, 20];
  const xTicks =
    interactive && allMonths.length > 0
      ? Array.from(
          new Set([
            0,
            Math.round((allMonths.length - 1) / 3),
            Math.round(((allMonths.length - 1) * 2) / 3),
            allMonths.length - 1,
          ])
        ).map((idx) => ({ idx, label: formatMonthDot(allMonths[idx]) }))
      : [];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block overflow-visible"
      role="img"
      aria-label="历次上榜名次走势图"
    >
      {guideRanks.map((r) => (
        <g key={r}>
          <line
            x1={padL}
            y1={yFor(r)}
            x2={width - padR}
            y2={yFor(r)}
            stroke="var(--border-hairline)"
            strokeWidth={r === 1 ? 1.2 : 0.8}
            strokeDasharray={r === 1 ? undefined : '3 3'}
          />
          {interactive && (
            <text
              x={padL - 8}
              y={yFor(r) + 3.5}
              textAnchor="end"
              fontSize="10"
              fill="var(--text-secondary)"
              className="tabular-nums"
            >
              #{r}
            </text>
          )}
        </g>
      ))}

      {xTicks.map((t) => (
        <text
          key={t.idx}
          x={xFor(t.idx)}
          y={height - 6}
          textAnchor={t.idx === 0 ? 'start' : t.idx === allMonths.length - 1 ? 'end' : 'middle'}
          fontSize="10"
          fill="var(--text-secondary)"
          className="tabular-nums"
        >
          {t.label}
        </text>
      ))}

      {segments.map((seg, i) =>
        seg.length > 1 ? (
          <polyline
            key={i}
            fill="none"
            stroke="var(--brand-green)"
            strokeWidth={interactive ? 2.2 : 2}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
          />
        ) : null
      )}

      {allPoints.map((p) => {
        const isTop3 = p.rank <= 3;
        return (
          <g
            key={p.month}
            className={interactive && onSelectMonth ? 'cursor-pointer' : undefined}
            onClick={() => interactive && onSelectMonth?.(p.month)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={interactive ? (isTop3 ? 4.2 : 3.2) : isTop3 ? 3 : 2.3}
              fill={p.rank === 1 ? 'var(--accent-vermilion)' : isTop3 ? 'var(--accent-gold)' : 'var(--brand-green)'}
              stroke="var(--bg-surface)"
              strokeWidth="1.5"
            >
              <title>{p.month + ' 第 ' + p.rank + ' 名'}</title>
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

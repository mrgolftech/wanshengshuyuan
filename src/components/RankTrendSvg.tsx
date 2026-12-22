import { formatMonthDot } from '../data';
import type { BookOccurrence } from '../types';

interface Props {
  occurrences: BookOccurrence[];
  allMonths: string[];
  height?: number;
  interactive?: boolean;
  onSelectMonth?: (ym: string) => void;
}

export function RankTrendSvg({ occurrences, allMonths, height = 148, interactive = false, onSelectMonth }: Props) {
  const width = 560;
  const [padL, padR, padT, padB] = interactive ? [34, 14, 18, 26] : [10, 8, 10, 10];
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const occMap = new Map(occurrences.map((o) => [o.month, o.rank]));
  const xFor = (i: number) => padL + (allMonths.length > 1 ? (i / (allMonths.length - 1)) * plotW : 0);
  const yFor = (r: number) => padT + ((r - 1) / 19) * plotH;

  const segments: { x: number; y: number; month: string; rank: number }[][] = [];
  let cur: { x: number; y: number; month: string; rank: number }[] = [];
  allMonths.forEach((m, i) => {
    const r = occMap.get(m);
    if (r !== undefined) cur.push({ x: xFor(i), y: yFor(r), month: m, rank: r });
    else if (cur.length) { segments.push(cur); cur = []; }
  });
  if (cur.length) segments.push(cur);

  const guides = interactive ? [1, 5, 10, 15, 20] : [1, 10, 20];
  const last = allMonths.length - 1;
  const xTicks = interactive && allMonths.length
    ? [...new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last])].map((i) => ({ i, label: formatMonthDot(allMonths[i]) }))
    : [];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block overflow-visible" role="img" aria-label="历次上榜名次走势图">
      {guides.map((r) => (
        <g key={r}>
          <line x1={padL} y1={yFor(r)} x2={width - padR} y2={yFor(r)} stroke="var(--border-hairline)" strokeWidth={r === 1 ? 1.2 : 0.8} strokeDasharray={r === 1 ? undefined : '3 3'} />
          {interactive && <text x={padL - 8} y={yFor(r) + 3.5} textAnchor="end" fontSize="10" fill="var(--text-secondary)" className="tabular-nums">#{r}</text>}
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={t.i} x={xFor(t.i)} y={height - 6} textAnchor={t.i === 0 ? 'start' : t.i === last ? 'end' : 'middle'} fontSize="10" fill="var(--text-secondary)" className="tabular-nums">
          {t.label}
        </text>
      ))}
      {segments.map((seg, i) => seg.length > 1 && (
        <polyline key={i} fill="none" stroke="var(--brand-green)" strokeWidth={interactive ? 2.2 : 2} strokeLinecap="round" strokeLinejoin="round" points={seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />
      ))}
      {segments.flat().map((p) => (
        <g key={p.month} className={interactive && onSelectMonth ? 'cursor-pointer' : undefined} onClick={() => interactive && onSelectMonth?.(p.month)}>
          <circle
            cx={p.x} cy={p.y}
            r={interactive ? (p.rank <= 3 ? 4.2 : 3.2) : p.rank <= 3 ? 3 : 2.3}
            fill={p.rank === 1 ? 'var(--accent-vermilion)' : p.rank <= 3 ? 'var(--accent-gold)' : 'var(--brand-green)'}
            stroke="var(--bg-surface)" strokeWidth="1.5"
          >
            <title>{`${p.month} 第 ${p.rank} 名`}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}

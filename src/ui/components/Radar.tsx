import { DOMAINS, IKIKAWARI_THRESHOLDS, type DomainId } from '../../core';

/** 7領域のレーダーチャート。リングはいきかわりの段階 */
export function Radar({ values, size = 220, color = '#ff8a3d', showLabels = true, rings = IKIKAWARI_THRESHOLDS }: { values: Record<DomainId, number>; size?: number; color?: string; showLabels?: boolean; rings?: number[] }) {
  const max = Math.max(rings[rings.length - 1] ?? 0, ...DOMAINS.map((d) => values[d.id]), 1);
  const c = 120;
  const R = 78;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / DOMAINS.length - Math.PI / 2;
    const rr = (Math.min(v, max) / max) * R;
    return [c + rr * Math.cos(a), c + rr * Math.sin(a)];
  };
  const poly = (v: (i: number) => number) => DOMAINS.map((_, i) => pt(i, v(i)).map((n) => n.toFixed(1)).join(',')).join(' ');
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} className="radar" role="img" aria-label="7つの ばしょの そだちかた">
      {rings.map((r) => (
        <polygon key={r} points={poly(() => r)} fill="none" stroke="var(--line)" strokeWidth="1.5" />
      ))}
      {DOMAINS.map((_, i) => {
        const [x, y] = pt(i, max);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" strokeWidth="1" />;
      })}
      <polygon points={poly((i) => values[DOMAINS[i].id])} fill={color} fillOpacity="0.3" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
      {DOMAINS.map((d, i) => {
        const [x, y] = pt(i, values[d.id]);
        return <circle key={d.id} cx={x} cy={y} r="3.5" fill={d.color} />;
      })}
      {showLabels &&
        DOMAINS.map((d, i) => {
          const a = (Math.PI * 2 * i) / DOMAINS.length - Math.PI / 2;
          const x = c + (R + 22) * Math.cos(a);
          const y = c + (R + 22) * Math.sin(a);
          return (
            <g key={d.id}>
              <text x={x} y={y - 4} textAnchor="middle" fontSize="16">
                {d.emoji}
              </text>
              <text x={x} y={y + 12} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink-soft)">
                {values[d.id]}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

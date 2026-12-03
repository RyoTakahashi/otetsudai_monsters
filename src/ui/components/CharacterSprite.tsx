import { DOMAINS, findAction, getCharacter, getDomain, seasonOf, toDateKey, type BodyShape, type Companion, type Season } from '../../core';

// ★ 仮デザイン ★
// 本体（形＋領域の色）と、いきかわりで増える「しるし」（領域ごとに決まった位置）を重ねて描く。
// コンセプトの「本体＋しるしパーツ」構造に合わせてあり、本デザインでは各パーツを画像に差し替える想定。

interface Props {
  characterId: string;
  companion?: Companion;
  size?: number;
  silhouette?: boolean;
  animate?: boolean;
  /** いきかわり演出用：段階を上書き */
  stagesOverride?: Companion['stages'];
  /** きせつのすがた（省略時は今日の季節。null で付けない） */
  season?: Season | null;
}

// きせつのすがた（D3）。仮：頭の右上に季節の小物を重ねる。本デザインでは体の形ごとの小物画像に差し替える
const SEASON_ITEM: Record<Season, string> = { spring: '🌸', summer: '🌻', autumn: '🍁', winter: '❄️' };

// しるしを載せる位置（領域の並び順に対応。コンセプト：デザイン原則3）
const SLOTS: [number, number][] = [
  [-0.78, -0.62],
  [0, -1.02],
  [0.78, -0.62],
  [1.0, 0.18],
  [0.62, 0.82],
  [-0.62, 0.82],
  [-1.0, 0.18],
];

export function CharacterSprite({ characterId, companion, size = 120, silhouette = false, animate = false, stagesOverride, season }: Props) {
  const ch = getCharacter(characterId);
  const dom = getDomain(ch.domain);
  const body = mix(dom.color, '#ffffff', 0.62);
  const stroke = dom.color;
  const stages = stagesOverride ?? companion?.stages;
  const r = 52;
  const cx = 100;
  const cy = 112;
  const seasonNow = season === undefined ? seasonOf(toDateKey(new Date())) : season;
  const pending = !silhouette && !stagesOverride && (companion?.pendingIkikawari.length ?? 0) > 0;

  return (
    <svg
      className={`sprite ${animate ? 'bounce' : ''} ${silhouette ? 'silhouette' : ''}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={silhouette ? 'まだ であっていない なかま' : ch.name}
    >
      <ellipse cx="100" cy="184" rx="48" ry="7" fill="#000" opacity="0.08" />
      <Body shape={ch.shape} cx={cx} cy={cy} r={r} fill={body} stroke={stroke} />
      <ellipse cx={cx} cy={cy + r * 0.42} rx={r * 0.5} ry={r * 0.3} fill="#fff" opacity="0.5" />
      <Face cx={cx} cy={cy - 4} r={r} />
      {!silhouette &&
        stages &&
        DOMAINS.map((d, i) => {
          const st = stages[d.id];
          if (!st) return null;
          const [sx, sy] = SLOTS[i];
          const rr = 7 + st * 3;
          // その段階で一番多く記録した行動の形で生える（なければ領域のしるし）
          const mark = companion?.marks.find((m) => m.domain === d.id && m.stage === st);
          const emoji = (mark?.actionId && findAction(mark.actionId)?.emoji) || d.emoji;
          return (
            <g key={d.id} transform={`translate(${cx + sx * r} ${cy + sy * r})`}>
              <circle r={rr} fill="#fff" stroke={d.color} strokeWidth={2 + st} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={rr * 1.15}>
                {emoji}
              </text>
            </g>
          );
        })}
      {!silhouette && seasonNow && (
        <text x={cx + r * 0.62} y={cy - r * 0.92} textAnchor="middle" dominantBaseline="central" fontSize="26" className="season-item">
          {SEASON_ITEM[seasonNow]}
        </text>
      )}
      {pending && (
        <text x={cx - r * 0.95} y={cy - r * 1.05} textAnchor="middle" dominantBaseline="central" fontSize="24" aria-label="もうすぐ いきかわり">
          ✨
        </text>
      )}
    </svg>
  );
}

function Body({ shape, cx, cy, r, fill, stroke }: { shape: BodyShape; cx: number; cy: number; r: number; fill: string; stroke: string }) {
  const common = { fill, stroke, strokeWidth: 4, strokeLinejoin: 'round' as const };
  switch (shape) {
    case 'drop':
      return <path {...common} d={`M${cx} ${cy - r * 1.3} C ${cx + r * 0.5} ${cy - r * 0.7} ${cx + r} ${cy - r * 0.2} ${cx + r} ${cy + r * 0.2} A ${r} ${r * 0.8} 0 0 1 ${cx - r} ${cy + r * 0.2} C ${cx - r} ${cy - r * 0.2} ${cx - r * 0.5} ${cy - r * 0.7} ${cx} ${cy - r * 1.3} Z`} />;
    case 'tall':
      return <rect {...common} x={cx - r * 0.78} y={cy - r * 1.15} width={r * 1.56} height={r * 2.1} rx={r * 0.72} />;
    case 'wide':
      return <ellipse {...common} cx={cx} cy={cy + r * 0.1} rx={r * 1.15} ry={r * 0.85} />;
    case 'star':
      return <path {...common} d={softStar(cx, cy, r * 1.08, r * 0.82, 5)} />;
    case 'sprout':
      return (
        <g>
          <path d={`M${cx} ${cy - r + 2} Q ${cx - 2} ${cy - r - 14} ${cx} ${cy - r - 22}`} stroke="#4e8f2c" strokeWidth="4" fill="none" />
          <ellipse cx={cx - 12} cy={cy - r - 24} rx="13" ry="7" fill="#7cc142" transform={`rotate(-25 ${cx - 12} ${cy - r - 24})`} />
          <ellipse cx={cx + 12} cy={cy - r - 24} rx="13" ry="7" fill="#8fd14f" transform={`rotate(25 ${cx + 12} ${cy - r - 24})`} />
          <circle {...common} cx={cx} cy={cy} r={r} />
        </g>
      );
    default:
      return <circle {...common} cx={cx} cy={cy} r={r} />;
  }
}

function Face({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const ex = r * 0.34;
  const er = r * 0.1;
  return (
    <g>
      <ellipse cx={cx - ex} cy={cy} rx={er} ry={er * 1.3} fill="#3a2e2a" />
      <ellipse cx={cx + ex} cy={cy} rx={er} ry={er * 1.3} fill="#3a2e2a" />
      <circle cx={cx - ex + er * 0.35} cy={cy - er * 0.5} r={er * 0.4} fill="#fff" />
      <circle cx={cx + ex + er * 0.35} cy={cy - er * 0.5} r={er * 0.4} fill="#fff" />
      <ellipse cx={cx - ex * 1.6} cy={cy + r * 0.2} rx={r * 0.13} ry={r * 0.08} fill="#ff7a9a" opacity="0.5" />
      <ellipse cx={cx + ex * 1.6} cy={cy + r * 0.2} rx={r * 0.13} ry={r * 0.08} fill="#ff7a9a" opacity="0.5" />
      <path d={`M ${cx - r * 0.13} ${cy + r * 0.18} Q ${cx} ${cy + r * 0.34} ${cx + r * 0.13} ${cy + r * 0.18}`} fill="none" stroke="#3a2e2a" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function softStar(cx: number, cy: number, outer: number, inner: number, n: number): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    d += i === 0 ? `M ${mx.toFixed(1)} ${my.toFixed(1)} ` : '';
    const n2 = pts[(i + 1) % pts.length];
    const m2 = pts[(i + 2) % pts.length];
    d += `Q ${n2[0].toFixed(1)} ${n2[1].toFixed(1)} ${((n2[0] + m2[0]) / 2).toFixed(1)} ${((n2[1] + m2[1]) / 2).toFixed(1)} `;
  }
  return d + 'Z';
}

function mix(hex: string, with_: string, t: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(with_.slice(1), 16);
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

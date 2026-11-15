import { getSpecies, type SpeciesDef } from '../../core';
import type { Mood } from '../../core';

// ★ 仮デザイン ★
// 本デザインが決まったら SpeciesDef.artUrl に画像を設定すれば差し替わる。
// それまでは系統・段階・分岐の特徴を図形で描き分けた placeholder を表示する。

interface Props {
  speciesId: string;
  size?: number;
  mood?: Mood;
  silhouette?: boolean;
  /** たまごのヒビ表現用（0〜1） */
  hatchProgress?: number;
  animate?: boolean;
}

export function MonsterSprite({ speciesId, size = 160, mood = 'normal', silhouette = false, hatchProgress = 0, animate = false }: Props) {
  const sp = getSpecies(speciesId);
  const cls = `sprite ${animate ? (sp.stage === 'egg' ? 'wobble' : mood === 'lonely' ? 'sway' : 'bounce') : ''} ${silhouette ? 'silhouette' : ''}`;

  if (sp.artUrl && !silhouette) {
    return <img className={cls} src={sp.artUrl} width={size} height={size} alt={sp.name} />;
  }
  return (
    <svg className={cls} viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={silhouette ? '？？？' : sp.name}>
      <ellipse cx="100" cy="186" rx="52" ry="8" fill="#000" opacity="0.08" />
      {sp.stage === 'egg' ? <Egg sp={sp} crack={hatchProgress} /> : <Creature sp={sp} mood={mood} />}
    </svg>
  );
}

function Egg({ sp, crack }: { sp: SpeciesDef; crack: number }) {
  const { body, accent } = sp.palette;
  return (
    <g>
      <path d="M100 30 C 145 30 162 100 158 128 C 154 162 130 182 100 182 C 70 182 46 162 42 128 C 38 100 55 30 100 30 Z" fill={body} stroke={accent} strokeWidth="3" />
      {sp.lineId === 'moko' && (
        <g fill={accent} opacity="0.7">
          <circle cx="78" cy="90" r="10" />
          <circle cx="120" cy="72" r="7" />
          <circle cx="125" cy="130" r="12" />
          <circle cx="80" cy="145" r="6" />
        </g>
      )}
      {sp.lineId === 'picho' && (
        <path d="M44 118 Q 64 104 82 118 T 120 118 T 158 118" fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" opacity="0.8" />
      )}
      {sp.lineId === 'tane' && (
        <g>
          <path d="M100 32 Q 96 18 100 10" stroke="#5a9e35" strokeWidth="4" fill="none" />
          <ellipse cx="112" cy="14" rx="12" ry="6" fill="#7cc142" transform="rotate(-20 112 14)" />
          <g fill={accent} opacity="0.6">
            <circle cx="85" cy="100" r="5" />
            <circle cx="115" cy="120" r="5" />
            <circle cx="95" cy="150" r="5" />
          </g>
        </g>
      )}
      {crack > 0.3 && <path d="M70 100 L 82 92 L 90 104 L 100 94" fill="none" stroke="#7a5c3e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      {crack > 0.7 && <path d="M100 94 L 110 106 L 120 96 L 130 104" fill="none" stroke="#7a5c3e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      <ellipse cx="78" cy="62" rx="9" ry="14" fill="#fff" opacity="0.6" transform="rotate(20 78 62)" />
    </g>
  );
}

function Creature({ sp, mood }: { sp: SpeciesDef; mood: Mood }) {
  const { body, accent } = sp.palette;
  const r = sp.stage === 'baby' ? 46 : sp.stage === 'child' ? 58 : 68;
  const cy = 180 - r - 4;
  const faceY = cy - r * 0.05;

  return (
    <g>
      {/* 背景の特徴（おとなの分岐） */}
      {sp.branch === 'balance' && (
        <g fill="none" strokeWidth="9" opacity="0.75" strokeLinecap="round">
          {['#ff6b6b', '#ffb347', '#ffe66d', '#6bd66b', '#5fb6ff', '#a77bff'].map((c, i) => (
            <path key={c} d={`M ${100 - r - 22 + i * 9} ${cy + 10} A ${r + 22 - i * 9} ${r + 22 - i * 9} 0 0 1 ${100 + r + 22 - i * 9} ${cy + 10}`} stroke={c} />
          ))}
        </g>
      )}
      {sp.branch === 'courage' && (
        <polygon points={starburst(100, cy, r + 22, r + 2, 14)} fill={accent} opacity="0.9" />
      )}

      {/* 耳・頭の飾り（系統） */}
      {sp.lineId === 'moko' &&
        (sp.branch === 'kindness' ? (
          <>
            <Heart x={100 - r * 0.62} y={cy - r * 0.85} s={r * 0.0062} fill={accent} />
            <Heart x={100 + r * 0.62} y={cy - r * 0.85} s={r * 0.0062} fill={accent} />
          </>
        ) : (
          <>
            <circle cx={100 - r * 0.62} cy={cy - r * 0.72} r={r * 0.3} fill={body} stroke={accent} strokeWidth="3" />
            <circle cx={100 + r * 0.62} cy={cy - r * 0.72} r={r * 0.3} fill={body} stroke={accent} strokeWidth="3" />
          </>
        ))}
      {sp.lineId === 'tane' && <Sprout x={100} y={cy - r + 4} scale={sp.stage === 'baby' ? 0.8 : sp.stage === 'child' ? 1.1 : 1.4} adult={sp.stage === 'adult'} accent={accent} branch={sp.branch} />}

      {/* 腕・足（こども以上） */}
      {sp.stage !== 'baby' && (
        <g fill={body} stroke={accent} strokeWidth="3">
          <ellipse cx={100 - r * 0.95} cy={cy + r * 0.2} rx={r * 0.18} ry={r * 0.28} transform={`rotate(25 ${100 - r * 0.95} ${cy + r * 0.2})`} />
          <ellipse cx={100 + r * 0.95} cy={cy + r * 0.2} rx={r * 0.18} ry={r * 0.28} transform={`rotate(-25 ${100 + r * 0.95} ${cy + r * 0.2})`} />
          <ellipse cx={100 - r * 0.42} cy={cy + r * 0.92} rx={r * 0.24} ry={r * 0.14} />
          <ellipse cx={100 + r * 0.42} cy={cy + r * 0.92} rx={r * 0.24} ry={r * 0.14} />
        </g>
      )}

      {/* 体 */}
      {sp.lineId === 'picho' ? (
        <path
          d={`M100 ${cy - r * 1.35} C ${100 + r * 0.45} ${cy - r * 0.8} ${100 + r} ${cy - r * 0.3} ${100 + r} ${cy + r * 0.15} A ${r} ${r * 0.85} 0 0 1 ${100 - r} ${cy + r * 0.15} C ${100 - r} ${cy - r * 0.3} ${100 - r * 0.45} ${cy - r * 0.8} 100 ${cy - r * 1.35} Z`}
          fill={body}
          stroke={accent}
          strokeWidth="3"
        />
      ) : sp.lineId === 'moko' ? (
        <g fill={body} stroke={accent} strokeWidth="3">
          <path d={fluffy(100, cy, r, sp.stage === 'baby' ? 10 : 14)} />
        </g>
      ) : (
        <ellipse cx="100" cy={cy} rx={r} ry={r * 0.95} fill={body} stroke={accent} strokeWidth="3" />
      )}

      {/* おなか */}
      <ellipse cx="100" cy={cy + r * 0.4} rx={r * 0.55} ry={r * 0.38} fill="#fff" opacity="0.45" />
      {sp.branch === 'kindness' && <Heart x={100} y={cy + r * 0.42} s={r * 0.0068} fill={accent} />}
      {sp.branch === 'courage' && <polygon points={starburst(100, cy - r * 0.55, r * 0.14, r * 0.06, 5)} fill="#fff6c2" stroke={accent} strokeWidth="2" />}
      {sp.branch === 'nature' && sp.lineId !== 'tane' && <Leaves x={100} y={cy - r * 0.9} s={r / 60} />}
      {sp.branch === 'balance' && (
        <g fill="#fff" opacity="0.9">
          <polygon points={starburst(100 - r * 0.9, cy - r * 0.8, 8, 3, 4)} />
          <polygon points={starburst(100 + r * 0.95, cy - r * 0.5, 6, 2, 4)} />
        </g>
      )}
      {sp.lineId === 'picho' && <ellipse cx={100 - r * 0.45} cy={cy - r * 0.35} rx={r * 0.1} ry={r * 0.2} fill="#fff" opacity="0.7" transform={`rotate(25 ${100 - r * 0.45} ${cy - r * 0.35})`} />}

      <Face cx={100} cy={faceY} r={r} mood={mood} />
    </g>
  );
}

function Face({ cx, cy, r, mood }: { cx: number; cy: number; r: number; mood: Mood }) {
  const ex = r * 0.36;
  const er = r * 0.11;
  return (
    <g>
      {mood === 'lonely' ? (
        <g stroke="#3a2e2a" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d={`M ${cx - ex - er} ${cy} q ${er} ${er * 0.8} ${er * 2} 0`} />
          <path d={`M ${cx + ex - er} ${cy} q ${er} ${er * 0.8} ${er * 2} 0`} />
        </g>
      ) : (
        <g>
          <ellipse cx={cx - ex} cy={cy} rx={er} ry={er * 1.25} fill="#3a2e2a" />
          <ellipse cx={cx + ex} cy={cy} rx={er} ry={er * 1.25} fill="#3a2e2a" />
          <circle cx={cx - ex + er * 0.35} cy={cy - er * 0.45} r={er * 0.38} fill="#fff" />
          <circle cx={cx + ex + er * 0.35} cy={cy - er * 0.45} r={er * 0.38} fill="#fff" />
        </g>
      )}
      <ellipse cx={cx - ex * 1.55} cy={cy + r * 0.2} rx={r * 0.13} ry={r * 0.08} fill="#ff7a9a" opacity="0.5" />
      <ellipse cx={cx + ex * 1.55} cy={cy + r * 0.2} rx={r * 0.13} ry={r * 0.08} fill="#ff7a9a" opacity="0.5" />
      {mood === 'happy' ? (
        <path d={`M ${cx - r * 0.16} ${cy + r * 0.16} Q ${cx} ${cy + r * 0.42} ${cx + r * 0.16} ${cy + r * 0.16} Z`} fill="#c2405a" stroke="#3a2e2a" strokeWidth="2.5" strokeLinejoin="round" />
      ) : mood === 'lonely' ? (
        <path d={`M ${cx - r * 0.1} ${cy + r * 0.3} Q ${cx} ${cy + r * 0.22} ${cx + r * 0.1} ${cy + r * 0.3}`} fill="none" stroke="#3a2e2a" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d={`M ${cx - r * 0.12} ${cy + r * 0.2} Q ${cx} ${cy + r * 0.32} ${cx + r * 0.12} ${cy + r * 0.2}`} fill="none" stroke="#3a2e2a" strokeWidth="3" strokeLinecap="round" />
      )}
    </g>
  );
}

function Heart({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s}) translate(-50 -45)`}
      d="M50 88 C 20 65 0 48 0 26 C 0 10 12 0 26 0 C 38 0 46 8 50 16 C 54 8 62 0 74 0 C 88 0 100 10 100 26 C 100 48 80 65 50 88 Z"
      fill={fill}
    />
  );
}

function Leaves({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-14" cy="0" rx="16" ry="7" fill="#4caf50" transform="rotate(-30 -14 0)" />
      <ellipse cx="14" cy="0" rx="16" ry="7" fill="#66bb6a" transform="rotate(30 14 0)" />
      <circle cx="0" cy="-4" r="7" fill="#ffd54f" stroke="#fff" strokeWidth="3" />
    </g>
  );
}

function Sprout({ x, y, scale, adult, accent, branch }: { x: number; y: number; scale: number; adult: boolean; accent: string; branch?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 4 Q -2 -12 0 -20" stroke="#4e8f2c" strokeWidth="4" fill="none" />
      <ellipse cx="-12" cy="-22" rx="13" ry="7" fill="#7cc142" transform="rotate(-25 -12 -22)" />
      <ellipse cx="12" cy="-22" rx="13" ry="7" fill="#8fd14f" transform="rotate(25 12 -22)" />
      {adult && (
        <g transform="translate(0 -30)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-9" rx="6" ry="9" fill={branch === 'nature' ? '#2e7d32' : accent} transform={`rotate(${a})`} />
          ))}
          <circle r="5" fill="#fff3b0" />
        </g>
      )}
    </g>
  );
}

function starburst(cx: number, cy: number, outer: number, inner: number, points: number): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** もこもこした輪郭 */
function fluffy(cx: number, cy: number, r: number, bumps: number): string {
  let d = '';
  for (let i = 0; i <= bumps; i++) {
    const a = (Math.PI * 2 * i) / bumps;
    const x = cx + r * Math.cos(a);
    const y = cy + r * 0.95 * Math.sin(a);
    if (i === 0) d += `M ${x.toFixed(1)} ${y.toFixed(1)} `;
    else {
      const am = (Math.PI * 2 * (i - 0.5)) / bumps;
      const qx = cx + r * 1.12 * Math.cos(am);
      const qy = cy + r * 1.07 * Math.sin(am);
      d += `Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} `;
    }
  }
  return d + 'Z';
}

import type { ReactNode } from 'react';
import { SCENERY_LEVELS, getAction, sceneryLevel, type FamilyFlag } from '../../core';

// E1 景色が変わる（軽量版）：家族の旗の数で、ホームの景色が段階的に豊かになる。点滅なし。
// ★ 仮の絵 ★ 本デザインでは段階ごとの背景画像に差し替える。

export function Scenery({ flags, progress, tall = false, children }: { flags: FamilyFlag[]; progress?: { ratio: number; emoji: string } | null; tall?: boolean; children?: ReactNode }) {
  const level = sceneryLevel(flags.length);
  const next = SCENERY_LEVELS[level];
  const recent = flags.slice(-5);
  return (
    <div className={`scenery ${tall ? 'tall' : ''}`} aria-label={`けしき ${level}だんめ`}>
      <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" role="img">
        <rect width="360" height="120" className="sky" />
        {level >= 4 && (
          <g className="birds" fill="none" strokeWidth="2" strokeLinecap="round">
            <path d="M60 28 q6 -6 12 0 q6 -6 12 0" />
            <path d="M96 18 q5 -5 10 0 q5 -5 10 0" />
          </g>
        )}
        <circle cx="318" cy="30" r="16" className="sun" />
        <path d="M0 92 Q 90 58 180 84 T 360 78 V120 H0 Z" className="hill" />
        {level >= 4 && <path d="M0 108 C 80 96, 140 118, 220 104 S 330 98, 360 106 V 114 C 320 108, 250 118, 200 114 S 60 112, 0 118 Z" className="river" />}
        {level >= 1 &&
          [30, 74, 128, 200, 246, 300, 340].map((x, i) => (
            <path key={i} d={`M${x} ${96 - (i % 3) * 3} l3 -8 l3 8 l3 -7 l2 7`} className="grass" fill="none" strokeWidth="2" />
          ))}
        {level >= 2 &&
          [52, 160, 226, 284].map((x, i) => (
            <g key={i} transform={`translate(${x} ${90 - (i % 2) * 4})`}>
              <line x1="0" y1="0" x2="0" y2="8" className="stem" strokeWidth="2" />
              <circle r="4" className={`flower f${i % 3}`} />
            </g>
          ))}
        {level >= 3 &&
          [96, 268].map((x, i) => (
            <g key={i} transform={`translate(${x} ${76 + i * 4})`}>
              <rect x="-3" y="0" width="6" height="16" className="trunk" />
              <circle cy="-6" r="13" className="leaves" />
            </g>
          ))}
        {recent.map((f, i) => (
          <g key={f.weekKey} transform={`translate(${150 + i * 26} ${82 - (i % 2) * 3})`}>
            <line x1="0" y1="0" x2="0" y2="-26" className="pole" strokeWidth="2" />
            <path d="M0 -26 L 18 -21 L 0 -15 Z" className="flag" />
            <text x="7" y="-19" fontSize="7" textAnchor="middle" dominantBaseline="central">
              {getAction(f.actionId).emoji}
            </text>
          </g>
        ))}
        {progress && !recent.length && (
          <g transform="translate(176 84)">
            <line x1="0" y1="0" x2="0" y2="-26" className="pole" strokeWidth="2" />
            <path d={`M0 ${-6 - 20 * progress.ratio} l 16 5 l -16 6 Z`} className="flag pending" />
          </g>
        )}
      </svg>
      {children && <div className="scenery-stage">{children}</div>}
      <span className="scenery-caption">
        🚩 {flags.length}
        {next !== undefined && <small>　あと {next - flags.length}本で けしきが かわる</small>}
      </span>
    </div>
  );
}

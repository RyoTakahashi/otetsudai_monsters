import { bondsOf, getCharacter, getDomain, type Child } from '../../core';
import { CharacterSprite } from './CharacterSprite';

// E3 つながりの輪：一緒に記録した組を線で結ぶ。点滅なし・順位なし。
export function BondRing({ child, size = 300 }: { child: Child; size?: number }) {
  const b = bondsOf(child);
  const members = child.companions.map((c) => c.characterId);
  const n = members.length;
  const c = size / 2;
  const R = size / 2 - 34;
  const pos = new Map(members.map((id, i) => [id, [c + R * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), c + R * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)] as const]));
  const max = Math.max(1, ...b.pairs.map((p) => p.count));
  return (
    <div className="bond-ring">
      <div className="bond-canvas" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle cx={c} cy={c} r={R} className="ring-guide" fill="none" />
          {b.pairs.map((p) => {
            const [x1, y1] = pos.get(p.a)!;
            const [x2, y2] = pos.get(p.b)!;
            return <line key={p.a + p.b} x1={x1} y1={y1} x2={x2} y2={y2} className={`bond-line ${p.special ? 'special' : ''}`} strokeWidth={2 + (6 * p.count) / max} strokeLinecap="round" />;
          })}
        </svg>
        {members.map((id) => {
          const [x, y] = pos.get(id)!;
          return (
            <div key={id} className="ring-node" style={{ left: x - 26, top: y - 26, borderColor: getDomain(getCharacter(id).domain).color }}>
              <CharacterSprite characterId={id} companion={child.companions.find((m) => m.characterId === id)} size={52} season={null} />
            </div>
          );
        })}
      </div>
      <div className="bond-stats">
        <span>🔗 つながり <strong>{b.lines}</strong></span>
        <span>🌈 いろいろ <strong>{b.diversity}</strong>しゅるい</span>
        <span>💞 なかよしペア <strong>{b.specialPairs.length}</strong></span>
      </div>
    </div>
  );
}

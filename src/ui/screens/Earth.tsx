import { TipCard } from '../components/TipCard';
import { getAllTasks, familyEcoCount, type Child, type GameState } from '../../core';

// 家族みんなのエコ行動で「ちきゅう」が元気になっていく
const EARTH_LEVELS = [
  { need: 0, label: 'ちきゅうが ちょっと つかれてるみたい…', scene: '🏭🌫️🌍🌫️🏭' },
  { need: 5, label: 'すこし げんきに なってきた', scene: '🌍🌱' },
  { need: 15, label: 'みどりが ふえてきた！', scene: '🌳🌍🌷' },
  { need: 35, label: 'どうぶつたちが もどってきた！', scene: '🐦🌳🌍🌻🦋' },
  { need: 70, label: 'うみも きれいに なった！', scene: '🐠🐢🌍🌳🌈' },
  { need: 120, label: 'ピカピカの ちきゅう！', scene: '✨🌈🌳🌍🐳🌻✨' },
];

export function Earth({ state, child }: { state: GameState; child: Child }) {
  const eco = familyEcoCount(state);
  let lvIdx = 0;
  EARTH_LEVELS.forEach((l, i) => {
    if (eco >= l.need) lvIdx = i;
  });
  const lv = EARTH_LEVELS[lvIdx];
  const next = EARTH_LEVELS[lvIdx + 1];
  const tipTasks = getAllTasks(state).filter((t) => t.tip);
  const got = new Set(child.tipTaskIds);

  return (
    <div className="earth">
      <div className="page-head">
        <h2>🌍 ちきゅう</h2>
      </div>
      <section className={`earth-card lv${lvIdx}`}>
        <div className="earth-scene">{lv.scene}</div>
        <p className="earth-label">{lv.label}</p>
        <p className="earth-count">
          かぞく みんなで <strong>{eco}</strong> かい エコした！
        </p>
        {next && (
          <>
            <div className="bar" style={{ height: 12 }}>
              <div className="bar-fill" style={{ width: `${((eco - lv.need) / (next.need - lv.need)) * 100}%`, background: '#3bb273' }} />
            </div>
            <p className="small">つぎの ちきゅうまで あと {next.need - eco} かい</p>
          </>
        )}
      </section>

      <div className="page-head">
        <h2>📗 まめちしきカード</h2>
        <span className="count">
          {got.size}/{tipTasks.length}
        </span>
      </div>
      <p className="small">カードの「🔄 おうちのひと向け」で、大人向けの解説と 親子の会話のきっかけが見られます。</p>
      <div className="tips">
        {tipTasks.map((t) => (
          <TipCard key={t.id} task={t} locked={!got.has(t.id)} />
        ))}
      </div>
    </div>
  );
}

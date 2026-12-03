import { useState } from 'react';
import { DOMAINS, ENCOUNTER_POINTS, SUMIKA_CELLS, SUMIKA_COLS, SUMIKA_ITEMS, characterForAction, findCompanion, getCharacter, getDomain, placeKakera, removeSumikaItem, sumikaSummary, travelers, type Child } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';

// ③ すみか育成（C3 箱庭おせわ・A3 おむかえの旅）
// かけらを置くとすみかが豊かになり、その領域の仲間が遊びに来る。旅の途中の仲間は、道が整うと1歩近づく。
// 時間の区切りは G2（1日の上限・おやすみ）で保護者が管理する。

export function Sumika({ child, act }: { child: Child; act: Act }) {
  const [cell, setCell] = useState<number | null>(null);
  const sum = sumikaSummary(child);
  const trav = travelers(child);
  const byCell = new Map(child.sumika.map((i) => [i.cell, i]));
  const have = DOMAINS.filter((d) => child.kakera[d.id] > 0);
  // 遊びに来た仲間は、自分の領域の素材のそばにいる（場所は置いた順で決まる）
  const visitorCells = new Map<number, string>();
  for (const id of sum.visitors) {
    const d = getCharacter(id).domain;
    const spot = child.sumika.find((i) => i.domain === d && !visitorCells.has(i.cell));
    if (spot) visitorCells.set(spot.cell, id);
  }
  const target = cell !== null ? byCell.get(cell) : undefined;

  return (
    <div className="sumika">
      <div className="page-head">
        <h2>
          🏞 すみか <SpeakButton text="すみか。かけらを おくと、なかまが あそびに くるよ" />
        </h2>
        <span className="count">
          {sum.items}/{SUMIKA_CELLS}
        </span>
      </div>
      <p className="small">かけらを おくと、なかまが あそびに くるよ（🌈 {sum.diversity}しゅるい ・ 🐾 {sum.visitors.length}ひき）</p>

      <div className="sumika-grid" style={{ gridTemplateColumns: `repeat(${SUMIKA_COLS}, 1fr)` }}>
        {Array.from({ length: SUMIKA_CELLS }, (_, k) => {
          const item = byCell.get(k);
          const visitor = visitorCells.get(k);
          return (
            <button key={k} className={`sumika-cell ${item ? 'filled' : ''}`} style={item ? { ['--dc' as string]: getDomain(item.domain).color } : undefined} onClick={() => setCell(k)} aria-label={item ? SUMIKA_ITEMS[item.domain].name : 'あいている ところ'}>
              {item && <span className="sumika-item">{SUMIKA_ITEMS[item.domain].emoji}</span>}
              {visitor && (
                <span className="sumika-visitor">
                  <CharacterSprite characterId={visitor} companion={findCompanion(child, visitor)} size={40} animate />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <section className="kakera-bag">
        <h3>もっている かけら</h3>
        <div className="kakera-row">
          {DOMAINS.map((d) => (
            <span key={d.id} className={`kakera-chip ${child.kakera[d.id] ? '' : 'empty'}`} style={{ borderColor: d.color }}>
              {d.emoji} ×{child.kakera[d.id]}
            </span>
          ))}
        </div>
      </section>

      <section className="omukae">
        <h3>
          おむかえの たび <SpeakButton text="とおくから なかまが あるいて くるよ。やってみると ちかづくよ。おなじ いろの かけらを おくと、みちが できて いっぽ ちかづくよ" />
        </h3>
        {trav.length === 0 ? (
          <p className="empty">いまは だれも あるいて きていないよ。「やってみる」で あしあとを みつけよう</p>
        ) : (
          trav.slice(0, 5).map((t) => {
            const ch = characterForAction(t.action.id);
            const d = getDomain(t.action.domain);
            return (
              <div key={t.action.id} className="traveler">
                <div className="road" aria-label={`あと ${ENCOUNTER_POINTS - t.progress}`}>
                  {Array.from({ length: ENCOUNTER_POINTS }, (_, k) => (
                    <span key={k} className={k < t.progress ? 'on' : ''} />
                  ))}
                  <span className="road-home">🏞</span>
                </div>
                <div className="traveler-sprite" style={{ ['--p' as string]: t.progress / ENCOUNTER_POINTS }}>
                  <CharacterSprite characterId={ch.id} size={48} silhouette />
                </div>
                <p className="small">
                  {t.action.emoji} {t.action.subcategory}
                  {!t.boosted && (
                    <>
                      {' '}・ {d.emoji}の かけらで みちが できるよ
                    </>
                  )}
                </p>
              </div>
            );
          })
        )}
      </section>

      {cell !== null && (
        <Modal onClose={() => setCell(null)}>
          <div className="celebrate">
            {target ? (
              <>
                <div className="burst">{SUMIKA_ITEMS[target.domain].emoji}</div>
                <h2>{SUMIKA_ITEMS[target.domain].name}</h2>
                <button
                  className="btn"
                  onClick={() => {
                    act((s) => removeSumikaItem(s, child.id, cell));
                    setCell(null);
                  }}
                >
                  かたづける（かけらに もどす）
                </button>
              </>
            ) : (
              <>
                <h2>
                  なにを おく？ <SpeakButton text="なにを おく？" />
                </h2>
                {have.length === 0 ? (
                  <p className="small">かけらは「きょうの ひとつ」や いきかわり、クイズで あつまるよ</p>
                ) : (
                  <div className="kakera-row">
                    {have.map((d) => (
                      <button
                        key={d.id}
                        className="kakera-btn"
                        style={{ borderColor: d.color }}
                        onClick={() => {
                          act((s, now) => placeKakera(s, child.id, d.id, cell, now));
                          setCell(null);
                        }}
                      >
                        <span>{SUMIKA_ITEMS[d.id].emoji}</span>
                        <small>×{child.kakera[d.id]}</small>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <button className="btn ghost" onClick={() => setCell(null)}>
              とじる
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

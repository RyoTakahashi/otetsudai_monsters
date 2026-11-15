import { useState } from 'react';
import { ELEMENTS, LINES, SPECIES, getSpecies, type Child } from '../../core';
import { MonsterSprite } from '../components/MonsterSprite';
import { Modal } from '../components/common';

const STAGE_LABEL = { egg: 'たまご', baby: 'ベビー', child: 'こども', adult: 'おとな' } as const;

export function Zukan({ child }: { child: Child }) {
  const [detail, setDetail] = useState<string | null>(null);
  const seen = new Set(child.seenSpeciesIds);
  const total = SPECIES.length;

  return (
    <div className="zukan">
      <div className="page-head">
        <h2>📖 ずかん</h2>
        <span className="count">
          {seen.size}/{total} ひき
        </span>
      </div>
      {LINES.map((line) => (
        <section key={line.id} className="zukan-line">
          <h3>{line.name}の なかま</h3>
          <div className="zukan-grid">
            {SPECIES.filter((s) => s.lineId === line.id).map((s) => {
              const known = seen.has(s.id);
              return (
                <button key={s.id} className={`zukan-cell ${known ? '' : 'unknown'}`} onClick={() => known && setDetail(s.id)}>
                  <MonsterSprite speciesId={s.id} size={64} silhouette={!known} />
                  <span>{known ? s.name : '？？？'}</span>
                  {s.branch && (
                    <span className="branch-tag">{s.branch === 'balance' ? '🌈' : ELEMENTS[s.branch].emoji}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {child.graduated.length > 0 && (
        <section className="zukan-line">
          <h3>🌈 たびだった なかま</h3>
          <div className="zukan-grid">
            {child.graduated.map((g, i) => (
              <div key={i} className="zukan-cell">
                <MonsterSprite speciesId={g.speciesId} size={64} mood="happy" />
                <span>{getSpecies(g.speciesId).name}</span>
                <span className="small">Lv.{g.level}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {detail && (
        <Modal onClose={() => setDetail(null)}>
          {(() => {
            const s = getSpecies(detail);
            return (
              <div className="celebrate">
                <MonsterSprite speciesId={s.id} size={180} mood="happy" animate />
                <p className="species-name">{s.name}</p>
                <p className="small">
                  {STAGE_LABEL[s.stage]}
                  {s.branch && ` ・ ${s.branch === 'balance' ? '🌈 バランス' : `${ELEMENTS[s.branch].emoji} ${ELEMENTS[s.branch].name}`}`}
                </p>
                <p>{s.description}</p>
                <button className="btn primary" onClick={() => setDetail(null)}>
                  とじる
                </button>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ACTIONS, DOMAINS, actionStatus, canQuiz, quizTitle, characterForAction, findCompanion, getAction, visibleActions, type Child, type GameState } from '../../core';
import type { Act } from '../useGame';
import { RecordFlow } from '../components/RecordFlow';
import { CharacterSprite } from '../components/CharacterSprite';
import { ZukanCard } from '../components/ZukanCard';
import { Modal, SpeakButton } from '../components/common';
import { Quiz } from './Quiz';
import { kuchiguse, playCry } from '../sound';

export function Zukan({ state, child, today, act, onRecorded }: { state: GameState; child: Child; today: string; act: Act; onRecorded: (actionId: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const visible = new Set(visibleActions(child).map((a) => a.id));
  const metCount = child.companions.length;
  const [quiz, setQuiz] = useState(false);
  const [doing, setDoing] = useState<string | null>(null);
  const title = quizTitle(child);

  return (
    <div className="zukan">
      <div className="page-head">
        <h2>
          📖 ずかん <SpeakButton text="ずかん。きになる ところを みてみよう" />
        </h2>
        <span className="count">
          {metCount}/{ACTIONS.length}
        </span>
      </div>
      {canQuiz(child) && (
        <section className="quiz-card">
          <button className="btn primary" onClick={() => setQuiz(true)}>
            ❓ おやこ クイズを だす
          </button>
          <span className="small">{title ? `🎓 ${title}（${child.quiz.rounds}かい）` : 'おうちのひとに もんだいを だそう'}</span>
        </section>
      )}
      {quiz && <Quiz child={child} today={today} act={act} onClose={() => setQuiz(false)} />}
      {DOMAINS.map((d) => (
        <section key={d.id} className="zukan-line" style={{ borderTopColor: d.color }}>
          <h3 style={{ color: d.color }}>
            {d.emoji} {d.kidName}
          </h3>
          <div className="zukan-grid">
            {ACTIONS.filter((a) => a.domain === d.id).map((a) => {
              const ch = characterForAction(a.id);
              const comp = findCompanion(child, ch.id);
              return (
                <button key={a.id} className={`zukan-cell ${comp ? '' : 'unknown'}`} onClick={() => setOpen(a.id)}>
                  <CharacterSprite characterId={ch.id} companion={comp} size={60} silhouette={!comp} />
                  <span>{comp ? ch.name : a.subcategory}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {doing && <RecordFlow state={state} child={child} today={today} act={act} start={{ actionId: doing }} onClose={() => setDoing(null)} onRecorded={onRecorded} />}
      {open && (
        <Modal onClose={() => setOpen(null)}>
          {(() => {
            const a = getAction(open);
            const ch = characterForAction(a.id);
            const comp = findCompanion(child, ch.id);
            return (
              <div className="celebrate">
                <CharacterSprite characterId={ch.id} companion={comp} size={130} silhouette={!comp} animate={!!comp} />
                <p className="species-name">{comp ? ch.name : '？？？'}</p>
                {comp && <p className="small">{ch.description}</p>}
                {comp && (
                  <button className="kuchiguse" onClick={() => playCry(ch.id)}>
                    🎵 「{kuchiguse(ch.name)}」
                  </button>
                )}
                <ZukanCard action={a} />
                {visible.has(a.id) ? (
                  actionStatus(state, child.id, a.id, today) === 'available' ? (
                    <button
                      className="big-cta"
                      onClick={() => {
                        setOpen(null);
                        setDoing(a.id);
                      }}
                    >
                      <span className="cta-hand">✋</span>
                      <span>やってみる！</span>
                    </button>
                  ) : (
                    <p className="species-name">{actionStatus(state, child.id, a.id, today) === 'done' ? '✅ できた！' : '⏳ かくにん まち'}</p>
                  )
                ) : (
                  <p className="small">{a.ageMin}さいに なったら できるよ</p>
                )}
                <button className="btn ghost" onClick={() => setOpen(null)}>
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

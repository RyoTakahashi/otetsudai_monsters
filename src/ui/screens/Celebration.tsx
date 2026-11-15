import { useEffect, useMemo, useState } from 'react';
import { ELEMENTS, ELEMENT_IDS, getSpecies, type ElementId, type GameEvent, type GameState } from '../../core';
import { getTask } from '../../core';
import { MonsterSprite } from '../components/MonsterSprite';
import { Modal } from '../components/common';

type Step =
  | { kind: 'reward'; xp: number; elements: Partial<Record<ElementId, number>>; count: number; level?: number }
  | { kind: 'rejected'; taskIds: string[] }
  | { kind: 'transform'; from: string; to: string; hatch: boolean }
  | { kind: 'tip'; taskId: string };

function buildSteps(events: GameEvent[]): Step[] {
  const steps: Step[] = [];
  const reward: Extract<Step, { kind: 'reward' }> = { kind: 'reward', xp: 0, elements: {}, count: 0 };
  const rejected: string[] = [];
  const transforms: Step[] = [];
  const tips: Step[] = [];
  let lastSpecies: string | undefined;
  for (const e of events) {
    if (e.type === 'reward') {
      reward.xp += e.xp;
      reward.count += 1;
      reward.elements[e.element] = (reward.elements[e.element] ?? 0) + 1;
    } else if (e.type === 'levelUp') reward.level = e.level;
    else if (e.type === 'rejected') rejected.push(e.taskId);
    else if (e.type === 'hatch') {
      transforms.push({ kind: 'transform', from: lastSpecies ?? e.speciesId.replace(/_baby$/, '_egg'), to: e.speciesId, hatch: true });
      lastSpecies = e.speciesId;
    } else if (e.type === 'evolve') {
      transforms.push({ kind: 'transform', from: e.fromSpeciesId, to: e.toSpeciesId, hatch: false });
      lastSpecies = e.toSpeciesId;
    } else if (e.type === 'tip') tips.push({ kind: 'tip', taskId: e.taskId });
  }
  if (reward.count) steps.push(reward);
  if (rejected.length) steps.push({ kind: 'rejected', taskIds: rejected });
  return [...steps, ...transforms, ...tips];
}

export function Celebration({ state, events, onDone }: { state: GameState; events: GameEvent[]; onDone: () => void }) {
  const steps = useMemo(() => buildSteps(events), [events]);
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const step = steps[i];
  useEffect(() => {
    if (!step) onDone();
  }, [step, onDone]);
  if (!step) return null;
  const next = () => {
    setRevealed(false);
    if (i + 1 >= steps.length) onDone();
    else setI(i + 1);
  };

  return (
    <Modal>
      {step.kind === 'reward' && (
        <div className="celebrate">
          <div className="burst">🎉</div>
          <h2>{state.settings.requireApproval ? 'おうちのひとが みとめてくれたよ！' : 'やったね！'}</h2>
          <p className="xp-gain">+{step.xp} けいけんち</p>
          <div className="elem-gain">
            {ELEMENT_IDS.filter((e) => step.elements[e]).map((e) => (
              <span key={e} style={{ color: ELEMENTS[e].color }}>
                {ELEMENTS[e].emoji} {ELEMENTS[e].name} ×{step.elements[e]}
              </span>
            ))}
          </div>
          {step.level && <p className="levelup">レベル {step.level} に なった！</p>}
          <button className="btn primary big" onClick={next}>
            つぎへ
          </button>
        </div>
      )}
      {step.kind === 'rejected' && (
        <div className="celebrate">
          <div className="burst">💪</div>
          <h2>もういちど ちょうせん してみよう</h2>
          <ul className="plain">
            {step.taskIds.map((id, k) => {
              const t = getTask(state, id);
              return <li key={k}>{t ? `${t.emoji} ${t.title}` : ''}</li>;
            })}
          </ul>
          <p className="small">きみなら できる！</p>
          <button className="btn primary big" onClick={next}>
            わかった
          </button>
        </div>
      )}
      {step.kind === 'transform' && (
        <div className={`celebrate transform ${revealed ? 'revealed' : ''}`}>
          <h2>{revealed ? (step.hatch ? 'うまれた！' : 'しんかした！') : step.hatch ? 'あれ…？ たまごの ようすが…' : 'おや…？ ようすが…！'}</h2>
          <div className="transform-stage" onClick={() => setRevealed(true)}>
            <div className="glow" />
            {revealed ? (
              <MonsterSprite speciesId={step.to} size={200} mood="happy" animate />
            ) : (
              <div className="shaking">
                <MonsterSprite speciesId={step.from} size={200} hatchProgress={1} />
              </div>
            )}
          </div>
          {revealed ? (
            <>
              <p className="species-name">{getSpecies(step.to).name}</p>
              <p className="small">{getSpecies(step.to).description}</p>
              <button className="btn primary big" onClick={next}>
                やったー！
              </button>
            </>
          ) : (
            <button className="btn primary big pulse" onClick={() => setRevealed(true)}>
              タップ！
            </button>
          )}
        </div>
      )}
      {step.kind === 'tip' && (
        <div className="celebrate">
          <div className="burst">📗</div>
          <h2>まめちしきカード ゲット！</h2>
          {(() => {
            const t = getTask(state, step.taskId);
            return t ? (
              <div className="tip-card">
                <div className="tip-title">
                  {t.emoji} {t.title}
                </div>
                <p>{t.tip}</p>
              </div>
            ) : null;
          })()}
          <button className="btn primary big" onClick={next}>
            なるほど！
          </button>
        </div>
      )}
    </Modal>
  );
}

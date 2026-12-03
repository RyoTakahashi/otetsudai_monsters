import { useState } from 'react';
import { TROUBLE_DRAMA, approveCompletion, familyProgress, getCharacter, findCompanion, getAction, visibleActions, weekSummary, actionStatus, type Child, type DomainId, type GameState } from '../../core';
import { Scenery } from '../components/Scenery';
import { Mitemite, hasHighlights } from './Mitemite';
import type { Act } from '../useGame';
import { RecordFlow } from '../components/RecordFlow';
import { playCry } from '../sound';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';
import { PinPad } from '../components/PinPad';

export interface ParentAuth {
  isRecent: () => boolean;
  mark: () => void;
}

const DOW = ['げつ', 'か', 'すい', 'もく', 'きん', 'ど', 'にち'];

export function Home({ state, child, today, act, onOpenCompanion, onRecorded, onGoodnight }: { state: GameState; child: Child; today: string; act: Act; onOpenCompanion: (id: string) => void; onRecorded: (actionId: string) => void; onGoodnight: () => void }) {
  const [flow, setFlow] = useState<null | { domain?: DomainId; actionId?: string }>(null);
  const [poked, setPoked] = useState<string | null>(null);
  const [mitemite, setMitemite] = useState(false);
  const week = weekSummary(state, child.id, today);
  const actions = visibleActions(child);
  const fam = familyProgress(state, today);
  const promiseAction = fam ? getAction(fam.promise.actionId) : null;
  const promiseOpen = !!promiseAction && actions.some((a) => a.id === promiseAction.id) && actionStatus(state, child.id, promiseAction.id, today) === 'available';
  const tr = child.trouble && child.trouble.date === today && findCompanion(child, child.trouble.characterId) ? child.trouble : null;
  const trAction = tr ? getAction(tr.actionId) : null;
  const trOpen = !!tr && !tr.solved && actionStatus(state, child.id, tr.actionId, today) === 'available';
  const todayCount = week.days.find((d) => d.date === today)?.count ?? 0;

  // さわると はねて、鳴く（なかまとの ふれあい）
  const poke = (id: string) => {
    setPoked(id);
    playCry(id);
    setTimeout(() => setPoked((p) => (p === id ? null : p)), 700);
  };

  return (
    <div className="home">
      <Scenery tall flags={state.family.flags} progress={fam ? { ratio: Math.min(1, fam.points / fam.target), emoji: getAction(fam.promise.actionId).emoji } : null}>
        <div className="plaza">
          {child.party.map((id, i) => {
            const comp = findCompanion(child, id);
            const talking = tr && tr.characterId === id;
            return (
              <div key={id} className={`plaza-member pos-${i}`}>
                {talking && trAction && (
                  <button className={`bubble ${tr.solved ? 'thanks' : ''}`} onClick={() => trOpen && setFlow({ actionId: tr.actionId })}>
                    {tr.solved ? '😊 ありがとう！' : (
                      <>
                        💭 {trAction.emoji} <strong>たすけて</strong>
                      </>
                    )}
                  </button>
                )}
                <button className={`plaza-sprite ${poked === id ? 'poked' : ''}`} onClick={() => poke(id)} onDoubleClick={() => onOpenCompanion(id)} aria-label={getCharacter(id).name}>
                  <CharacterSprite characterId={id} companion={comp} size={i === 0 ? 104 : 88} animate />
                  {poked === id && <span className="poke-heart">♥</span>}
                </button>
                <button className="plaza-name" onClick={() => onOpenCompanion(id)}>
                  {getCharacter(id).name}
                </button>
              </div>
            );
          })}
        </div>
      </Scenery>

      {tr && !tr.solved && trAction && (
        <p className="trouble-line">
          💭 {TROUBLE_DRAMA[trAction.domain].trouble} <SpeakButton text={`${getCharacter(tr.characterId).name}。${TROUBLE_DRAMA[trAction.domain].trouble}。${(trAction.choiceLabels ?? trAction.choices)[0] ?? trAction.subcategory}で たすけて くれる？`} />
        </p>
      )}

      <button className="big-cta" onClick={() => setFlow({})}>
        <span className="cta-hand">✋</span>
        <span>やってみる！</span>
      </button>

      <div className="home-strip">
        <div className="strip-card">
          <div className="strip-head">
            <span>きょう</span>
            <strong className="strip-num">{todayCount}</strong>
          </div>
          <div className="week-dots" aria-label={`こんしゅう ${week.total}こ`}>
            {week.days.map((d, k) => (
              <span key={d.date} className={`wd ${d.count ? 'on' : ''} ${d.date === today ? 'today' : ''}`}>
                {d.count ? '⭐' : DOW[k].slice(0, 1)}
              </span>
            ))}
          </div>
        </div>
        <button className="strip-card promise-mini" disabled={!promiseOpen} onClick={() => promiseAction && setFlow({ actionId: promiseAction.id })}>
          <div className="strip-head">
            <span>🚩 やくそく</span>
            {fam?.flagged && <strong className="flag-done">たった！</strong>}
          </div>
          {fam && promiseAction ? (
            <>
              <span className="pm-row">
                <span className="pm-emoji">{promiseAction.emoji}</span>
                <span className="promise-meter">
                  <span style={{ width: `${Math.min(100, (fam.points / fam.target) * 100)}%` }} />
                </span>
              </span>
              <span className="small">{promiseAction.subcategory}</span>
            </>
          ) : (
            <span className="small">おうちのひとと きめよう</span>
          )}
        </button>
      </div>

      <div className="home-actions">
        {hasHighlights(child, today) && (
          <button className="btn mitemite-btn" onClick={() => setMitemite(true)}>
            📺 みてみて
          </button>
        )}
        <button className="btn ghost goodnight-btn" onClick={onGoodnight}>
          🌙 おやすみ
        </button>
      </div>
      {mitemite && <Mitemite child={child} today={today} onClose={() => setMitemite(false)} />}
      {flow && <RecordFlow state={state} child={child} today={today} act={act} start={flow} onClose={() => setFlow(null)} onRecorded={onRecorded} />}
    </div>
  );
}

/** 承認ありの設定のとき：「できた！」直後に、その場で おうちのひとが OK する */
export function ApproveNowModal({ state, child, today, actionId, act, parentAuth, onClose }: { state: GameState; child: Child; today: string; actionId: string; act: Act; parentAuth: ParentAuth; onClose: () => void }) {
  const [step, setStep] = useState<'ask' | 'pin' | 'confirm'>('ask');
  const action = getAction(actionId);
  const pending = state.completions.filter((c) => c.childId === child.id && c.status === 'pending');
  const target = pending.find((c) => c.actionId === actionId && c.date === today);
  const others = pending.filter((c) => c.id !== target?.id);
  if (!target) return null;

  const approve = (all: boolean) => {
    const ids = all ? pending.map((c) => c.id) : [target.id];
    act((s, now) => ids.reduce((acc, id) => approveCompletion(acc, id, now), s));
    onClose();
  };
  const label = (action.choiceLabels ?? action.choices)[target.choiceIndex] ?? action.subcategory;

  return (
    <Modal onClose={onClose}>
      <div className="celebrate">
        <div className="burst">{action.emoji}</div>
        {step === 'ask' ? (
          <>
            <h2>
              おうちのひとに みせよう！ <SpeakButton text="おうちのひとに みせよう！" />
            </h2>
            <p className="approve-now-task">{label}</p>
            <button className="btn primary big" onClick={() => setStep(parentAuth.isRecent() ? 'confirm' : 'pin')}>
              おうちのひとが OK する
            </button>
            <button className="btn ghost" onClick={onClose}>
              あとで みてもらう
            </button>
          </>
        ) : step === 'pin' ? (
          <PinPad
            state={state}
            act={act}
            onSuccess={() => {
              parentAuth.mark();
              setStep('confirm');
            }}
            onCancel={onClose}
            cancelLabel="あとで"
          />
        ) : (
          <div className="approve-now-actions">
            <p className="approve-now-task">{label}</p>
            <button className="btn primary big" onClick={() => approve(false)}>
              OK！ よくできました
            </button>
            {others.length > 0 && (
              <button className="btn ghost" onClick={() => approve(true)}>
                まってる ほかの {others.length}けんも まとめて OK
              </button>
            )}
            <p className="small">差し戻す場合は「おうちのひと」メニューの かくにん から</p>
          </div>
        )}
      </div>
    </Modal>
  );
}

import { useState } from 'react';
import { DOMAINS, TROUBLE_DRAMA, approveCompletion, familyProgress, getCharacter, findCompanion, getAction, getDomain, visibleActions, weekSummary, actionStatus, type Child, type DomainId, type GameState } from '../../core';
import { Scenery } from '../components/Scenery';
import { Mitemite, hasHighlights } from './Mitemite';
import type { Act } from '../useGame';
import { ActionPanel } from '../components/ActionPanel';
import { CharacterSprite } from '../components/CharacterSprite';
import { Hearts, Modal, SpeakButton } from '../components/common';
import { PinPad } from '../components/PinPad';

export interface ParentAuth {
  isRecent: () => boolean;
  mark: () => void;
}

const DOW = ['げつ', 'か', 'すい', 'もく', 'きん', 'ど', 'にち'];

export function Home({ state, child, today, act, onOpenCompanion, onRecorded, onGoodnight }: { state: GameState; child: Child; today: string; act: Act; onOpenCompanion: (id: string) => void; onRecorded: (actionId: string) => void; onGoodnight: () => void }) {
  const [domain, setDomain] = useState<DomainId | null>(null);
  /** こまりごとの「たすける」：その行動だけを出す */
  const [only, setOnly] = useState<string | null>(null);
  const week = weekSummary(state, child.id, today);
  const actions = visibleActions(child);
  const fam = familyProgress(state, today);
  const [mitemite, setMitemite] = useState(false);
  const promiseAction = fam ? getAction(fam.promise.actionId) : null;
  const promiseVisible = !!promiseAction && actions.some((a) => a.id === promiseAction.id);

  return (
    <div className="home">
      <Scenery flags={state.family.flags} progress={fam ? { ratio: Math.min(1, fam.points / fam.target), emoji: getAction(fam.promise.actionId).emoji } : null} />

      {child.trouble && child.trouble.date === today && findCompanion(child, child.trouble.characterId) && (() => {
        const tr = child.trouble;
        const a = getAction(tr.actionId);
        const ch = getCharacter(tr.characterId);
        const drama = TROUBLE_DRAMA[a.domain];
        const label = (a.choiceLabels ?? a.choices)[0] ?? a.subcategory;
        const line = tr.solved ? drama.thanks : `${drama.trouble}。「${label}」で たすけて くれる？`;
        return (
          <section className={`trouble-card ${tr.solved ? 'solved' : ''}`}>
            <CharacterSprite characterId={ch.id} companion={findCompanion(child, ch.id)} size={64} animate />
            <div className="trouble-main">
              <h2>
                {tr.solved ? '😊 ありがとう！' : '💭 きょうの こまりごと'} <SpeakButton text={`${ch.name}。${line}`} />
              </h2>
              <p className="small">{line}</p>
              {!tr.solved && (
                <button className="btn tiny primary" onClick={() => (setOnly(a.id), setDomain(a.domain))}>
                  {a.emoji} たすける
                </button>
              )}
            </div>
          </section>
        );
      })()}

      <section className="promise-card">
        <div className="party-head">
          <h2>
            🚩 かぞくの やくそく{' '}
            <SpeakButton text={promiseAction ? `こんしゅうの やくそくは ${promiseAction.subcategory}。かぞく みんなで やると はたが たつよ` : 'おうちのひとと こんしゅうの やくそくを きめよう'} />
          </h2>
          {fam?.flagged && <span className="flag-done">はたが たった！</span>}
        </div>
        {fam && promiseAction ? (
          <button className="promise-body" disabled={!promiseVisible} onClick={() => setDomain(promiseAction.domain)}>
            <span className="promise-emoji">{promiseAction.emoji}</span>
            <span className="promise-main">
              <strong>{promiseAction.subcategory}</strong>
              <span className="promise-meter" aria-label={`${fam.points} / ${fam.target}`}>
                <span style={{ width: `${Math.min(100, (fam.points / fam.target) * 100)}%` }} />
              </span>
              <span className="small">
                かぞく みんなで {Math.min(fam.points, fam.target)} / {fam.target}
                {(fam.byChild[child.id] ?? 0) > 0 && `（${child.name}は ${fam.byChild[child.id]}）`}
              </span>
            </span>
          </button>
        ) : (
          <p className="small">おうちのひとと こんしゅうの やくそくを ひとつ きめよう（「おうちのひと」→ やくそく）</p>
        )}
      </section>

      <section className="party-card">
        <div className="party-head">
          <h2>いっしょの なかま</h2>
          <span className="small">{child.companions.length}ひき であった</span>
        </div>
        <div className="party-row">
          {child.party.map((id) => {
            const comp = findCompanion(child, id);
            return (
              <button key={id} className="party-member" onClick={() => onOpenCompanion(id)}>
                <CharacterSprite characterId={id} companion={comp} size={96} animate />
                <Hearts affection={comp?.affection ?? 0} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="week-card">
        <div className="party-head">
          <h2>
            こんしゅう できたこと <SpeakButton text={`こんしゅうは ${week.total}こ できたよ`} />
          </h2>
          <span className="week-total">{week.total}</span>
        </div>
        <div className="week-stamps">
          {week.days.map((d, k) => (
            <div key={d.date} className={`stamp ${d.count ? 'on' : ''} ${d.date === today ? 'today' : ''}`}>
              <span className="stamp-mark">{d.count ? (d.count > 3 ? '🌟' : '⭐') : ''}</span>
              <span className="stamp-day">{DOW[k]}</span>
            </div>
          ))}
        </div>
        {week.total > 0 && (
          <div className="week-domains">
            {DOMAINS.filter((d) => week.byDomain[d.id]).map((d) => (
              <span key={d.id} style={{ color: d.color }}>
                {d.emoji}×{week.byDomain[d.id]}
              </span>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2>
          なにを やってみる？ <SpeakButton text="なにを やってみる？" />
        </h2>
        <div className="domain-grid">
          {DOMAINS.map((d) => {
            const list = actions.filter((a) => a.domain === d.id);
            const open = list.filter((a) => actionStatus(state, child.id, a.id, today) === 'available').length;
            if (!list.length) return null;
            return (
              <button key={d.id} className="domain-tile" style={{ ['--dc' as string]: d.color }} onClick={() => setDomain(d.id)}>
                <span className="domain-emoji">{d.emoji}</span>
                <span className="domain-name">{d.kidName}</span>
                <span className="domain-count">{open}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="home-actions">
        {hasHighlights(child, today) && (
          <button className="btn mitemite-btn" onClick={() => setMitemite(true)}>
            📺 みてみて
          </button>
        )}
        <button className="btn ghost goodnight-btn" onClick={onGoodnight}>
          🌙 おやすみ する
        </button>
      </div>
      {mitemite && <Mitemite child={child} today={today} onClose={() => setMitemite(false)} />}

      {domain && (
        <Modal onClose={() => (setDomain(null), setOnly(null))}>
          <div className="sheet">
            <div className="sheet-head" style={{ color: getDomain(domain).color }}>
              <h2>
                {getDomain(domain).emoji} {getDomain(domain).kidName}
              </h2>
              <button className="btn small ghost" onClick={() => (setDomain(null), setOnly(null))}>
                とじる
              </button>
            </div>
            {actions
              .filter((a) => a.domain === domain && (!only || a.id === only))
              .map((a) => (
                <ActionPanel
                  key={a.id}
                  state={state}
                  child={child}
                  action={a}
                  today={today}
                  act={act}
                  onRecorded={(id) => {
                    setDomain(null);
                    setOnly(null);
                    onRecorded(id);
                  }}
                />
              ))}
          </div>
        </Modal>
      )}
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

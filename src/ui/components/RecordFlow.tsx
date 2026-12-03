import { useEffect, useRef, useState } from 'react';
import { DOMAINS, ENCOUNTER_POINTS, actionStatus, cancelCompletion, characterForAction, findCompanion, getAction, getDomain, recordAction, visibleActions, type Child, type DomainId, type GameState } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from './CharacterSprite';
import { SpeakButton } from './common';
import { playMotif } from '../sound';

// 記録の流れ：えらぶ（領域 → 行動の絵カード → どれをやった？）→ ぎゅっと おす（スタンプ）。
// 文字を読まなくても進めるよう、大きな絵と音声で。押しっぱなしで記録するので、まちがいタップでは記録されない。

type Step = { kind: 'domain' } | { kind: 'action'; domain: DomainId } | { kind: 'choice'; actionId: string } | { kind: 'stamp'; actionId: string; choice: number };

const HOLD_MS = 700;

function vibrate(ms: number | number[]) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* 非対応 */
  }
}

export function RecordFlow({ state, child, today, act, start, onClose, onRecorded }: { state: GameState; child: Child; today: string; act: Act; start?: { domain?: DomainId; actionId?: string }; onClose: () => void; onRecorded: (actionId: string) => void }) {
  const first = (): Step => {
    if (start?.actionId) {
      const a = getAction(start.actionId);
      return (a.choiceLabels ?? a.choices).length > 1 ? { kind: 'choice', actionId: a.id } : { kind: 'stamp', actionId: a.id, choice: 0 };
    }
    return start?.domain ? { kind: 'action', domain: start.domain } : { kind: 'domain' };
  };
  const [step, setStep] = useState<Step>(first);
  const actions = visibleActions(child);
  const back = () => {
    if (step.kind === 'domain' || start?.actionId) return onClose();
    if (step.kind === 'action') return start?.domain ? onClose() : setStep({ kind: 'domain' });
    const a = getAction(step.actionId);
    if (step.kind === 'stamp' && (a.choiceLabels ?? a.choices).length > 1) return setStep({ kind: 'choice', actionId: a.id });
    setStep({ kind: 'action', domain: a.domain });
  };
  const pickAction = (id: string) => {
    const a = getAction(id);
    setStep((a.choiceLabels ?? a.choices).length > 1 ? { kind: 'choice', actionId: id } : { kind: 'stamp', actionId: id, choice: 0 });
  };

  return (
    <div className="flow" role="dialog" aria-modal="true">
      <div className="flow-top">
        <button className="flow-back" onClick={back} aria-label="もどる">
          ←
        </button>
        <div className="flow-dots" aria-hidden>
          {['domain', 'action', 'stamp'].map((k, i) => {
            const cur = step.kind === 'choice' ? 1 : ['domain', 'action', 'stamp'].indexOf(step.kind);
            return <span key={k} className={i <= cur ? 'on' : ''} />;
          })}
        </div>
        <button className="flow-close" onClick={onClose} aria-label="とじる">
          ✕
        </button>
      </div>

      {step.kind === 'domain' && (
        <div className="flow-body">
          <h2 className="flow-title">
            なにを やる？ <SpeakButton text="なにを やる？" />
          </h2>
          <div className="flow-domains">
            {DOMAINS.map((d) => {
              const list = actions.filter((a) => a.domain === d.id);
              if (!list.length) return null;
              const open = list.filter((a) => actionStatus(state, child.id, a.id, today) === 'available').length;
              return (
                <button
                  key={d.id}
                  className="flow-domain"
                  style={{ ['--dc' as string]: d.color }}
                  onClick={() => {
                    playMotif(d.id);
                    setStep({ kind: 'action', domain: d.id });
                  }}
                >
                  <span className="fd-emoji">{d.emoji}</span>
                  <span className="fd-name">{d.kidName}</span>
                  {open > 0 && <span className="fd-count">{open}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step.kind === 'action' && (
        <div className="flow-body">
          <h2 className="flow-title" style={{ color: getDomain(step.domain).color }}>
            {getDomain(step.domain).emoji} {getDomain(step.domain).kidName} <SpeakButton text={`${getDomain(step.domain).kidName}。どれを やる？`} />
          </h2>
          <div className="flow-cards">
            {actions
              .filter((a) => a.domain === step.domain)
              .map((a) => {
                const st = actionStatus(state, child.id, a.id, today);
                const ch = characterForAction(a.id);
                const met = findCompanion(child, ch.id);
                const progress = Math.min(child.encounterProgress[a.id] ?? 0, ENCOUNTER_POINTS);
                const pending = state.completions.find((c) => c.childId === child.id && c.actionId === a.id && c.status === 'pending');
                return (
                  <div key={a.id} className={`flow-card ${st}`} style={{ ['--dc' as string]: getDomain(a.domain).color }}>
                    <button className="fc-main" disabled={st !== 'available'} onClick={() => pickAction(a.id)}>
                      <span className="fc-emoji">{a.emoji}</span>
                      <span className="fc-name">{a.subcategory}</span>
                      <span className="fc-meet">
                        {met ? (
                          <CharacterSprite characterId={ch.id} companion={met} size={30} season={null} />
                        ) : (
                          Array.from({ length: ENCOUNTER_POINTS }, (_, k) => (
                            <span key={k} className={k < progress ? 'on' : ''}>
                              🐾
                            </span>
                          ))
                        )}
                      </span>
                      {st === 'done' && <span className="fc-stamp">できた</span>}
                      {st === 'pending' && <span className="fc-stamp wait">まってる</span>}
                    </button>
                    {pending && (
                      <button className="btn tiny ghost" onClick={() => act((s) => cancelCompletion(s, pending.id))}>
                        とりけす
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {step.kind === 'choice' &&
        (() => {
          const a = getAction(step.actionId);
          const labels = a.choiceLabels ?? a.choices;
          return (
            <div className="flow-body">
              <div className="flow-hero-emoji">{a.emoji}</div>
              <h2 className="flow-title">
                どれを やった？ <SpeakButton text={`どれを やった？ ${labels.join('、')}`} />
              </h2>
              <div className="flow-choices">
                {labels.map((label, k) => (
                  <button key={k} className="flow-choice" onClick={() => setStep({ kind: 'stamp', actionId: a.id, choice: k })}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

      {step.kind === 'stamp' && (
        <StampStep
          child={child}
          actionId={step.actionId}
          choice={step.choice}
          onDone={() => {
            // スタンプの演出が終わってから記録する（記録すると、つづきの演出が始まるため）
            const ok = act((s, now) => recordAction(s, child.id, step.actionId, step.choice, now));
            onClose();
            if (ok) onRecorded(step.actionId);
          }}
        />
      )}
    </div>
  );
}

/** ぎゅっと おす：押しっぱなしでリングが満ち、離さずに満ちたらスタンプが押される */
function StampStep({ child, actionId, choice, onDone }: { child: Child; actionId: string; choice: number; onDone: () => void }) {
  const a = getAction(actionId);
  const d = getDomain(a.domain);
  const label = (a.choiceLabels ?? a.choices)[choice] ?? a.subcategory;
  const [phase, setPhase] = useState<'ready' | 'holding' | 'stamped'>('ready');
  const [fill, setFill] = useState(0);
  const raf = useRef<number | null>(null);
  const startAt = useRef(0);

  const stop = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (phase !== 'stamped') return;
    const t = setTimeout(onDone, 1300);
    return () => clearTimeout(t);
  }, [phase, onDone]);

  const begin = () => {
    if (phase !== 'ready') return;
    setPhase('holding');
    vibrate(10);
    startAt.current = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - startAt.current) / HOLD_MS);
      setFill(p);
      if (p >= 1) {
        stop();
        vibrate([30, 40, 60]);
        playMotif(a.domain);
        setPhase('stamped');
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const cancel = () => {
    if (phase !== 'holding') return;
    stop();
    setFill(0);
    setPhase('ready');
  };

  const R = 92;
  const C = 2 * Math.PI * R;
  return (
    <div className={`flow-body stamp-step ${phase}`}>
      <h2 className="flow-title">
        {phase === 'stamped' ? 'できた！' : 'できたら ぎゅっと おしてね'} <SpeakButton text={phase === 'stamped' ? 'できた！' : `${label}。できたら ぎゅっと おしてね`} />
      </h2>
      <p className="stamp-label">{label}</p>
      <div className="stamp-wrap">
        <svg className="stamp-ring" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r={R} className="ring-bg" />
          <circle cx="100" cy="100" r={R} className="ring-fill" style={{ stroke: d.color, strokeDasharray: C, strokeDashoffset: C * (1 - fill) }} />
        </svg>
        <button
          className="stamp-btn"
          style={{ ['--dc' as string]: d.color }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            begin();
          }}
          onPointerUp={cancel}
          onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && begin()}
          onKeyUp={cancel}
          aria-label="ぎゅっと おす"
        >
          <span className="stamp-emoji">{a.emoji}</span>
          {phase !== 'stamped' && <span className="stamp-hint">ぎゅっ</span>}
        </button>
        {phase === 'stamped' && (
          <span className="stamp-mark" style={{ color: d.color, borderColor: d.color }}>
            できた
          </span>
        )}
      </div>
      <div className={`stamp-party ${phase === 'stamped' ? 'cheer' : ''}`}>
        {child.party.map((id) => (
          <div key={id} className="stamp-member">
            <CharacterSprite characterId={id} companion={findCompanion(child, id)} size={64} />
            {phase === 'stamped' && (
              <span className="plus" style={{ color: d.color }}>
                +{a.weight}
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="small">{phase === 'stamped' ? 'なかまが そだつよ！' : 'なかまが みてるよ'}</p>
    </div>
  );
}

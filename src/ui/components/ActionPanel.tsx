import { ENCOUNTER_POINTS, FREQUENCY_LABEL, actionStatus, cancelCompletion, characterForAction, findCompanion, recordAction, type ActionDef, type Child, type GameState } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from './CharacterSprite';
import { SpeakButton } from './common';
import { playMotif } from '../sound';

/** 1つの小分類の「やってみる」。choices が複数あれば、どれか1つを選んで記録 */
export function ActionPanel({ state, child, action, today, act, onRecorded }: { state: GameState; child: Child; action: ActionDef; today: string; act: Act; onRecorded: (actionId: string) => void }) {
  const status = actionStatus(state, child.id, action.id, today);
  const ch = characterForAction(action.id);
  const met = findCompanion(child, ch.id);
  const progress = Math.min(child.encounterProgress[action.id] ?? 0, ENCOUNTER_POINTS);
  const labels = action.choiceLabels ?? action.choices;
  const pending = state.completions.find((c) => c.childId === child.id && c.actionId === action.id && c.status === 'pending');

  return (
    <div className={`action-panel ${status}`}>
      <div className="action-head">
        <span className="action-emoji">{action.emoji}</span>
        <div className="action-title">
          <strong>{action.subcategory}</strong>
          <span className="badges">
            <span className="badge-freq">{FREQUENCY_LABEL[action.frequency]}</span>
            {action.withParent && <span className="badge-parent">👪 おうちのひとと</span>}
            <button type="button" className="motif-btn" aria-label="あいずの うた" onClick={() => playMotif(action.domain)}>
              🎵
            </button>
          </span>
        </div>
        <div className="action-encounter" title={met ? ch.name : 'まだ であっていない'}>
          {met ? (
            <CharacterSprite characterId={ch.id} companion={met} size={44} />
          ) : (
            <span className="mini-prints">
              {Array.from({ length: ENCOUNTER_POINTS }, (_, k) => (
                <span key={k} className={k < progress ? 'on' : ''}>
                  🐾
                </span>
              ))}
            </span>
          )}
        </div>
      </div>
      {status === 'done' ? (
        <div className="action-done">✅ {action.frequency === 'once' ? 'できた！' : action.frequency === 'daily' || action.frequency === 'occasion' ? 'きょうは できた！' : action.frequency === 'weekly' ? 'こんしゅうは できた！' : 'こんげつは できた！'}</div>
      ) : status === 'pending' ? (
        <div className="action-done">
          ⏳ おうちのひとの かくにん まち
          {pending && (
            <button className="btn tiny ghost" onClick={() => act((s) => cancelCompletion(s, pending.id))}>
              とりけす
            </button>
          )}
        </div>
      ) : (
        <div className="choices">
          {labels.map((label, k) => (
            <div key={k} className="choice">
              <SpeakButton text={label} />
              <button
                className="btn choice-btn"
                onClick={() => {
                  if (act((s, now) => recordAction(s, child.id, action.id, k, now))) onRecorded(action.id);
                }}
              >
                {label}
                <span className="choice-cta">できた！</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

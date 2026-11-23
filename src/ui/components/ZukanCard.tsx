import { useState } from 'react';
import { FREQUENCY_LABEL, getExpertCategory, type ActionDef } from '../../core';
import { SdgChips } from './SdgChips';
import { SpeakButton } from './common';

/** 図鑑カード：表＝子ども向け、裏＝おうちのひと向け（一口メモ・会話のきっかけ・出典・SDGs） */
export function ZukanCard({ action }: { action: ActionDef }) {
  const [back, setBack] = useState(false);
  return (
    <div className={`tip-card ${back ? 'back' : ''}`}>
      <div className="tip-head">
        <div className="tip-title">
          {action.emoji} {action.theme}
        </div>
        <button type="button" className="flip-btn" onClick={() => setBack(!back)} aria-pressed={back}>
          {back ? '🔄 こどもむけ' : '🔄 おうちのひと向け'}
        </button>
      </div>
      {!back ? (
        <p>
          {action.card.kid} <SpeakButton text={action.card.kid} />
        </p>
      ) : (
        <div className="tip-back">
          {action.draft && <span className="draft-tag">下書き・要確認</span>}
          <p className="parent-note">{action.card.parent}</p>
          {action.safety && <p className="safety">⚠️ {action.safety}</p>}
          {action.card.talk && (
            <div className="talk">
              <span className="talk-label">💬 はなしてみよう</span>
              <span>「{action.card.talk}」</span>
            </div>
          )}
          <dl className="meta">
            <dt>やってみる</dt>
            <dd>
              {action.habit}（{FREQUENCY_LABEL[action.frequency]}・{action.ageMin}〜{action.ageMax}歳）
            </dd>
            <dt>くらしへの効果（目安）</dt>
            <dd>{action.lifeReturn}</dd>
            <dt>専門的な分類</dt>
            <dd>
              {action.expertCode} {getExpertCategory(action.expertCode)?.name}
            </dd>
            {action.card.sources.length > 0 && (
              <>
                <dt>出典</dt>
                <dd>
                  <ul className="sources">
                    {action.card.sources.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </dd>
              </>
            )}
          </dl>
          {action.sdgs.length > 0 && <SdgChips ids={action.sdgs} withName />}
        </div>
      )}
    </div>
  );
}

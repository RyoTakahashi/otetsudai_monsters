import { useState } from 'react';
import type { TaskDef } from '../../core';
import { SdgChips } from './SdgChips';

/** まめちしきカード。表=子ども向け、裏=おうちのひと向け（解説・会話のきっかけ・SDGs） */
export function TipCard({ task, locked = false }: { task: TaskDef; locked?: boolean }) {
  const [flipped, setFlipped] = useState(false);
  if (locked) {
    return (
      <div className="tip-card locked">
        <div className="tip-title">
          {task.emoji} {task.title}
        </div>
        <p>？ この タスクを やると もらえるよ</p>
      </div>
    );
  }
  const hasBack = !!(task.parentNote || task.talkPrompt);
  return (
    <div className={`tip-card ${flipped ? 'back' : ''}`}>
      <div className="tip-head">
        <div className="tip-title">
          {task.emoji} {task.title}
        </div>
        {hasBack && (
          <button type="button" className="flip-btn" onClick={() => setFlipped(!flipped)} aria-pressed={flipped}>
            {flipped ? '🔄 こどもむけ' : '🔄 おうちのひと向け'}
          </button>
        )}
      </div>
      {!flipped ? (
        <p>{task.tip}</p>
      ) : (
        <div className="tip-back">
          {task.parentNote && <p className="parent-note">{task.parentNote}</p>}
          {task.talkPrompt && (
            <div className="talk">
              <span className="talk-label">💬 はなしてみよう</span>
              <span>「{task.talkPrompt}」</span>
            </div>
          )}
          {task.sdgs && task.sdgs.length > 0 && <SdgChips ids={task.sdgs} withName />}
        </div>
      )}
    </div>
  );
}

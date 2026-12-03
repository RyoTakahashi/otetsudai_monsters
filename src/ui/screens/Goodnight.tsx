import { useState } from 'react';
import { EXTENSION_MINUTES, findCompanion, isOverLimit, wakeUp, weekSummary, type Child, type GameState } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';
import { PinPad } from '../components/PinPad';

// G2 おやすみ演出：1日の終わりは穏やかに（キャラが眠る・ありがとう）。保護者の時間設定とも連動する。

function SleepingParty({ child, size }: { child: Child; size: number }) {
  return (
    <div className="party-mini sleeping">
      {child.party.map((id) => (
        <div key={id} className="sleeper">
          <CharacterSprite characterId={id} companion={findCompanion(child, id)} size={size} />
          <span className="zzz" aria-hidden>
            💤
          </span>
        </div>
      ))}
    </div>
  );
}

/** おやすみの儀式。limit のときは時間の上限で始まったもの */
export function GoodnightModal({ state, child, today, reason, onSleep, onCancel }: { state: GameState; child: Child; today: string; reason: 'button' | 'limit'; onSleep: () => void; onCancel?: () => void }) {
  const count = weekSummary(state, child.id, today).days.find((d) => d.date === today)?.count ?? 0;
  const msg = reason === 'limit' ? 'きょうは ここまで。なかまも ねむく なってきたよ。おやすみ' : 'きょうも ありがとう。おやすみ';
  return (
    <Modal>
      <div className="celebrate goodnight">
        <h2>
          🌙 {reason === 'limit' ? 'きょうは ここまで' : 'おやすみの じかん'} <SpeakButton text={msg} />
        </h2>
        <SleepingParty child={child} size={96} />
        <p className="species-name">きょうも ありがとう</p>
        {count > 0 && <p className="small">きょうは {count}こ できたね。あしたの あさ、また あおうね</p>}
        <button className="btn primary big" onClick={onSleep}>
          おやすみなさい
        </button>
        {onCancel && (
          <button className="btn ghost" onClick={onCancel}>
            まだ あそぶ
          </button>
        )}
      </div>
    </Modal>
  );
}

/** おやすみ中の画面。上限を越えているときは、保護者の暗証番号で延長できる */
export function SleepScreen({ state, child, today, act }: { state: GameState; child: Child; today: string; act: Act }) {
  const [pin, setPin] = useState(false);
  const over = isOverLimit(state, child, today);
  if (pin) {
    return (
      <div className="pin-gate">
        <h2>🔒 {EXTENSION_MINUTES}ふん えんちょう</h2>
        <PinPad
          state={state}
          act={act}
          onSuccess={() => {
            act((s, now) => wakeUp(s, child.id, now, true));
            setPin(false);
          }}
          onCancel={() => setPin(false)}
        />
      </div>
    );
  }
  return (
    <div className="sleep-screen">
      <h2>
        🌙 おやすみ ちゅう <SpeakButton text="なかまは ねているよ。また あした あそぼう" />
      </h2>
      <SleepingParty child={child} size={88} />
      <p className="species-name">また あした あそぼう</p>
      <p className="small">あしたの あさ、なかまが「きょうの ひとつ」を もってくるよ</p>
      {over ? (
        <button className="btn ghost" onClick={() => setPin(true)}>
          おうちのひと：{EXTENSION_MINUTES}ふん えんちょう
        </button>
      ) : (
        <button className="btn ghost" onClick={() => act((s, now) => wakeUp(s, child.id, now, false))}>
          やっぱり あそぶ
        </button>
      )}
    </div>
  );
}

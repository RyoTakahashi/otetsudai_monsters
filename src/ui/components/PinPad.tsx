import { useState } from 'react';
import { updateSettings, type GameState } from '../../core';
import type { Act } from '../useGame';

/** 4桁PIN入力。PIN未設定なら設定（2回入力）してから成功扱いにする */
export function PinPad({ state, act, onSuccess, onCancel, cancelLabel = 'もどる' }: { state: GameState; act: Act; onSuccess: () => void; onCancel: () => void; cancelLabel?: string }) {
  const isSetup = !state.settings.parentPin;
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState<string | null>(null);
  const [error, setError] = useState('');

  const press = (d: string) => {
    setError('');
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length < 4) return;
    setTimeout(() => {
      if (!isSetup) {
        if (next === state.settings.parentPin) onSuccess();
        else {
          setError('ちがいます');
          setPin('');
        }
      } else if (confirmPin === null) {
        setConfirmPin(next);
        setPin('');
      } else if (confirmPin === next) {
        act((s) => updateSettings(s, { parentPin: next }));
        onSuccess();
      } else {
        setError('一致しません。もう一度');
        setConfirmPin(null);
        setPin('');
      }
    }, 120);
  };

  return (
    <div className="pin-pad">
      <p className="small">{isSetup ? (confirmPin === null ? '保護者用の4けたの暗証番号を決めてください' : '確認のため もう一度入力してください') : 'おうちのひとが 暗証番号を入力してください'}</p>
      <div className="pin-dots">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      <p className="error">{error}</p>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button type="button" onClick={onCancel} className="kp-sub">
          {cancelLabel}
        </button>
        <button type="button" onClick={() => press('0')}>
          0
        </button>
        <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="kp-sub" aria-label="1文字けす">
          ⌫
        </button>
      </div>
    </div>
  );
}

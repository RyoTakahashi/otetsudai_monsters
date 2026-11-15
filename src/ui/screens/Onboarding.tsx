import { useState } from 'react';
import { EggPicker } from '../components/common';

export function Onboarding({ onDone }: { onDone: (name: string, lineId: string) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [line, setLine] = useState('moko');

  if (step === 0) {
    return (
      <div className="onboarding">
        <div className="logo">🥚✨</div>
        <h1>おてつだいモンスター</h1>
        <p className="lead">
          まいにちの「できた！」で
          <br />
          モンスターが そだつよ
        </p>
        <ul className="howto">
          <li>⭐ じぶんで できたら「ゆうき」</li>
          <li>💗 おてつだいで「やさしさ」</li>
          <li>🌱 エコな ことで「しぜん」</li>
        </ul>
        <p className="small">そだてかたで しんかの すがたが かわるよ！</p>
        <button className="btn primary big" onClick={() => setStep(1)}>
          はじめる
        </button>
      </div>
    );
  }

  return (
    <div className="onboarding">
      <h2>なまえを おしえてね</h2>
      <input className="input big" value={name} maxLength={12} placeholder="なまえ" onChange={(e) => setName(e.target.value)} />
      <h2>たまごを えらぼう</h2>
      <EggPicker value={line} onChange={setLine} />
      <button className="btn primary big" disabled={!name.trim()} onClick={() => onDone(name, line)}>
        このたまごに する！
      </button>
    </div>
  );
}

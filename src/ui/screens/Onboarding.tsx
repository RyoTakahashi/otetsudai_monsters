import { useState } from 'react';
import type { DomainId } from '../../core';
import { AgePicker, DomainPicker } from '../components/common';
import { speak } from '../speech';

export function Onboarding({ onDone }: { onDone: (name: string, age: number, domain: DomainId) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState(4);
  const [domain, setDomain] = useState<DomainId | null>(null);

  if (step === 0) {
    return (
      <div className="onboarding">
        <div className="logo">🌱🐾✨</div>
        <h1>おてつだいモンスター</h1>
        <p className="lead">
          くらしの なかで「やってみる」と
          <br />
          なかまに であえるよ
        </p>
        <p className="small">さいしょは おうちのひとと いっしょに はじめてね</p>
        <button className="btn primary big" onClick={() => setStep(1)}>
          はじめる
        </button>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="onboarding">
        <p className="small">おうちのひとへ：お子さんの なまえと ねんれいを いれてください</p>
        <h2>なまえ</h2>
        <input id="child-name" className="input big" value={name} maxLength={12} placeholder="なまえ" onChange={(e) => setName(e.target.value)} />
        <h2>なんさい？</h2>
        <AgePicker value={age} onChange={setAge} />
        <p className="small">ねんれいに あった「やってみる」が でてきます</p>
        <button className="btn primary big" disabled={!name.trim()} onClick={() => { setStep(2); speak('きになる ばしょを えらぼう'); }}>
          つぎへ
        </button>
      </div>
    );
  }

  return (
    <div className="onboarding">
      <h2>きになる ばしょを えらぼう</h2>
      <p className="small">えらんだ ばしょの なかまが さいしょに きてくれるよ</p>
      <DomainPicker value={domain} onChange={setDomain} />
      <button className="btn primary big" disabled={!domain} onClick={() => domain && onDone(name, age, domain)}>
        これに する！
      </button>
    </div>
  );
}

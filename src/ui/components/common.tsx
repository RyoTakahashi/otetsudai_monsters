import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { DOMAINS, NAKAYOSHI_NAMES, affectionLevel, type DomainId } from '../../core';
import { canSpeak, speak } from '../speech';

export function Bar({ value, max, color, height = 12 }: { value: number; max: number; color: string; height?: number }) {
  const pct = max <= 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div className="bar" style={{ height }}>
      <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function DomainPicker({ value, onChange }: { value: DomainId | null; onChange: (d: DomainId) => void }) {
  return (
    <div className="domain-grid">
      {DOMAINS.map((d) => (
        <button
          key={d.id}
          type="button"
          className={`domain-tile ${value === d.id ? 'selected' : ''}`}
          style={{ ['--dc' as string]: d.color }}
          onClick={() => {
            speak(d.kidName);
            onChange(d.id);
          }}
        >
          <span className="domain-emoji">{d.emoji}</span>
          <span className="domain-name">{d.kidName}</span>
        </button>
      ))}
    </div>
  );
}

export const AGES = [3, 4, 5, 6, 7];

export function AgePicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="age-picker">
      {AGES.map((n) => (
        <button key={n} type="button" className={value === n ? 'selected' : ''} onClick={() => onChange(n)}>
          {n === 7 ? '7〜' : n}
          <small>さい</small>
        </button>
      ))}
    </div>
  );
}

export function SpeakButton({ text, label = 'よみあげ' }: { text: string; label?: string }) {
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      className="speak-btn"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
    >
      🔊
    </button>
  );
}

export function Hearts({ affection, withName = false }: { affection: number; withName?: boolean }) {
  const n = affectionLevel(affection);
  return (
    <span className="hearts" aria-label={`なかよし ${NAKAYOSHI_NAMES[n]}`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'on' : ''}>
          ♥
        </span>
      ))}
      {withName && <span className="hearts-name">{NAKAYOSHI_NAMES[n]}</span>}
    </span>
  );
}

/** 2回押しで確定するボタン（confirm() はネイティブ/埋め込み環境で使えないことがあるため） */
export function ConfirmButton({ label, confirmLabel = 'もう一度押すと確定', onConfirm, className = 'btn tiny danger' }: { label: string; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      className={`${className} ${armed ? 'armed' : ''}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

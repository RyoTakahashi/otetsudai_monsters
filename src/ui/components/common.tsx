import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { LINES, findSpecies } from '../../core';
import { MonsterSprite } from './MonsterSprite';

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

export function EggPicker({ value, onChange }: { value: string; onChange: (lineId: string) => void }) {
  return (
    <div className="egg-picker">
      {LINES.map((l) => (
        <button key={l.id} type="button" className={`egg-option ${value === l.id ? 'selected' : ''}`} onClick={() => onChange(l.id)}>
          <MonsterSprite speciesId={findSpecies(l.id, 'egg').id} size={84} animate={value === l.id} />
          <span className="egg-desc">{l.eggDescription}</span>
        </button>
      ))}
    </div>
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

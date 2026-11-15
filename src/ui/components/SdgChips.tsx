import { getSdg } from '../../core';

export function SdgChips({ ids, withName = false }: { ids: number[]; withName?: boolean }) {
  return (
    <span className={`sdg-chips ${withName ? 'named' : ''}`}>
      {ids.map((id) => {
        const s = getSdg(id);
        if (!s) return null;
        return (
          <span key={id} className="sdg-chip" style={{ background: s.color }} title={`SDGs 目標${id}：${s.name}`}>
            {id}
            {withName && <span className="sdg-name">{s.name}</span>}
          </span>
        );
      })}
    </span>
  );
}

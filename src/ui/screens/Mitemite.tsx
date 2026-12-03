import { useEffect, useState } from 'react';
import { NAKAYOSHI_NAMES, findAction, findCompanion, getAction, getCharacter, getDomain, weekHighlights, type Child, type HistoryEntry } from '../../core';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';

// F1 みてみて：今週の見せ場を 30 秒ほどで振り返る。子どもが「見て！」と親に見せる用。
const SLIDE_MS = 4500;
const MAX_SLIDES = 6;

function describe(h: HistoryEntry, child: Child): { ids: string[]; title: string; line: string } {
  const e = h.event;
  switch (e.type) {
    case 'encounter':
      return { ids: [e.characterId], title: 'であい', line: `${getCharacter(e.characterId).name}に であったよ` };
    case 'ikikawari': {
      const a = e.actionId ? findAction(e.actionId) : undefined;
      return { ids: [e.characterId], title: 'いきかわり', line: `${getCharacter(e.characterId).name}が いきかわったよ${a ? `（${a.emoji} ${a.subcategory}）` : ''}` };
    }
    case 'nakayoshi':
      return { ids: [e.characterId], title: 'なかよし', line: `${getCharacter(e.characterId).name}と「${NAKAYOSHI_NAMES[e.level]}」に なったよ` };
    case 'flag':
      return { ids: child.party, title: 'かぞくの はた', line: `${getAction(e.actionId).emoji} やくそくを まもって はたが たったよ` };
    case 'pair':
      return { ids: e.characterIds, title: 'なかよしペア', line: `${e.characterIds.map((id) => getCharacter(id).name).join('と ')}が なかよしペアに なったよ` };
    default:
      return { ids: [], title: '', line: '' };
  }
}

export function hasHighlights(child: Child, today: string): boolean {
  return weekHighlights(child, today).length > 0;
}

export function Mitemite({ child, today, onClose }: { child: Child; today: string; onClose: () => void }) {
  const all = weekHighlights(child, today);
  // 多いときは新しいものを優先して MAX_SLIDES 件まで（約30秒）
  const slides = all.slice(-MAX_SLIDES);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const end = i >= slides.length;
  useEffect(() => {
    if (!playing || end) return;
    const t = setTimeout(() => setI((x) => x + 1), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, playing, end]);

  return (
    <Modal onClose={onClose}>
      <div className="celebrate mitemite">
        <button className="skip-btn" onClick={onClose}>
          とじる ✕
        </button>
        {end ? (
          <>
            <h2>
              📺 こんしゅうの みてみて <SpeakButton text="おうちのひとに おはなし してみよう" />
            </h2>
            <div className="party-mini">
              {child.party.map((id) => (
                <CharacterSprite key={id} characterId={id} companion={findCompanion(child, id)} size={80} animate />
              ))}
            </div>
            <p className="species-name">おうちのひとに おはなし してみよう</p>
            <p className="small">おうちのかたへ：「どの なかまが すき？」「どうして いきかわったの？」と聞いてみてください。</p>
            <div className="row">
              <button className="btn" onClick={() => (setI(0), setPlaying(true))}>
                もういちど
              </button>
              <button className="btn primary" onClick={onClose}>
                おしまい
              </button>
            </div>
          </>
        ) : (
          (() => {
            const d = describe(slides[i], child);
            const dom = d.ids[0] ? getDomain(getCharacter(d.ids[0]).domain) : null;
            return (
              <>
                <p className="mitemite-count">
                  {i + 1} / {slides.length}
                </p>
                <h2>
                  {d.title} <SpeakButton text={d.line} />
                </h2>
                <div className="party-mini" key={i}>
                  {d.ids.map((id) => (
                    <div key={id} className="pose">
                      <CharacterSprite characterId={id} companion={findCompanion(child, id)} size={d.ids.length > 1 ? 96 : 150} animate />
                    </div>
                  ))}
                </div>
                <p className="species-name" style={dom ? { color: dom.color } : undefined}>
                  {d.line}
                </p>
                <div className="mitemite-bar" aria-hidden>
                  {slides.map((_, k) => (
                    <span key={k} className={k <= i ? 'on' : ''} />
                  ))}
                </div>
                <div className="row">
                  <button className="btn ghost" onClick={() => setPlaying((p) => !p)}>
                    {playing ? '⏸ とめる' : '▶ すすむ'}
                  </button>
                  <button className="btn primary" onClick={() => setI(i + 1)}>
                    つぎ
                  </button>
                </div>
              </>
            );
          })()
        )}
      </div>
    </Modal>
  );
}

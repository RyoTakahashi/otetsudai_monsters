import { useEffect, useMemo, useState } from 'react';
import { DOMAINS, GIFTS, findCompanion, getAction, getCharacter, getDomain, giveGift, type Child, type DomainId, type GameEvent, type GiftId } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';

type Step =
  | { kind: 'record'; actionIds: string[]; points: Partial<Record<DomainId, number>>; partyIds: string[] }
  | { kind: 'clue'; actionId: string; progress: number; needed: number }
  | { kind: 'encounter'; characterId: string; joinedParty: boolean }
  | { kind: 'ikikawari'; characterId: string; domain: DomainId; stage: number }
  | { kind: 'rejected'; actionIds: string[] };

function buildSteps(events: GameEvent[]): Step[] {
  const rec: Extract<Step, { kind: 'record' }> = { kind: 'record', actionIds: [], points: {}, partyIds: [] };
  const rejected: string[] = [];
  const rest: Step[] = [];
  for (const e of events) {
    if (e.type === 'record') {
      const d = getAction(e.actionId).domain;
      rec.actionIds.push(e.actionId);
      rec.points[d] = (rec.points[d] ?? 0) + e.points;
      rec.partyIds = e.partyIds;
    } else if (e.type === 'rejected') rejected.push(e.actionId);
    else if (e.type === 'clue') rest.push({ kind: 'clue', actionId: e.actionId, progress: e.progress, needed: e.needed });
    else if (e.type === 'encounter') rest.push({ kind: 'encounter', characterId: e.characterId, joinedParty: e.joinedParty });
    else rest.push({ kind: 'ikikawari', characterId: e.characterId, domain: e.domain, stage: e.stage });
  }
  // 同じ行動の手がかりは最後のものだけ
  const clues = new Map<string, Step>();
  for (const s of rest) if (s.kind === 'clue') clues.set(s.actionId, s);
  const ordered = rest.filter((s) => s.kind !== 'clue' || clues.get(s.actionId) === s);
  return [...(rec.actionIds.length ? [rec] : []), ...(rejected.length ? [{ kind: 'rejected' as const, actionIds: rejected }] : []), ...ordered];
}

export function Celebration({ child, events, act, onDone }: { child: Child; events: GameEvent[]; act: Act; onDone: () => void }) {
  const steps = useMemo(() => buildSteps(events), [events]);
  const [i, setI] = useState(0);
  const step = steps[i];
  useEffect(() => {
    if (!step) onDone();
  }, [step, onDone]);
  if (!step) return null;
  const next = () => (i + 1 >= steps.length ? onDone() : setI(i + 1));

  return (
    <Modal>
      <div className="celebrate" key={i}>
        {step.kind === 'record' && <RecordStep step={step} child={child} onNext={next} />}
        {step.kind === 'rejected' && (
          <>
            <div className="burst">💪</div>
            <h2>もういちど やってみよう</h2>
            <ul className="plain">
              {step.actionIds.map((id, k) => (
                <li key={k}>
                  {getAction(id).emoji} {getAction(id).subcategory}
                </li>
              ))}
            </ul>
            <button className="btn primary big" onClick={next}>
              わかった
            </button>
          </>
        )}
        {step.kind === 'clue' && <ClueStep step={step} onNext={next} />}
        {step.kind === 'encounter' && <EncounterStep step={step} child={child} act={act} onNext={next} />}
        {step.kind === 'ikikawari' && <IkikawariStep step={step} child={child} onNext={next} />}
      </div>
    </Modal>
  );
}

function RecordStep({ step, child, onNext }: { step: Extract<Step, { kind: 'record' }>; child: Child; onNext: () => void }) {
  const msg = 'やったね！ なかまが そだったよ';
  return (
    <>
      <div className="burst">🎉</div>
      <h2>
        やったね！ <SpeakButton text={msg} />
      </h2>
      <div className="row center-row">
        {step.actionIds.map((id, k) => (
          <span key={k} className="big-emoji">
            {getAction(id).emoji}
          </span>
        ))}
      </div>
      <div className="party-mini">
        {step.partyIds.map((id) => (
          <CharacterSprite key={id} characterId={id} companion={findCompanion(child, id)} size={78} animate />
        ))}
      </div>
      <div className="elem-gain">
        {DOMAINS.filter((d) => step.points[d.id]).map((d) => (
          <span key={d.id} style={{ color: d.color }}>
            {d.emoji} +{step.points[d.id]}
          </span>
        ))}
      </div>
      <button className="btn primary big" onClick={onNext}>
        つぎへ
      </button>
    </>
  );
}

function ClueStep({ step, onNext }: { step: Extract<Step, { kind: 'clue' }>; onNext: () => void }) {
  const ch = getCharacter(`c_${step.actionId}`);
  const msg = 'あれ？ なにかの あしあとが ある…';
  return (
    <>
      <h2>
        あれ？ なにかの けはい… <SpeakButton text={msg} />
      </h2>
      <div className="clue-stage">
        <CharacterSprite characterId={ch.id} size={120} silhouette />
      </div>
      <div className="footprints" aria-label={`あと ${step.needed - step.progress}`}>
        {Array.from({ length: step.needed }, (_, k) => (
          <span key={k} className={k < step.progress ? 'on' : ''}>
            🐾
          </span>
        ))}
      </div>
      <p className="small">
        {getAction(step.actionId).emoji} を つづけると であえるかも
      </p>
      <button className="btn primary big" onClick={onNext}>
        たのしみ！
      </button>
    </>
  );
}

function EncounterStep({ step, child, act, onNext }: { step: Extract<Step, { kind: 'encounter' }>; child: Child; act: Act; onNext: () => void }) {
  const [phase, setPhase] = useState<'appear' | 'gift' | 'joined'>('appear');
  const [gift, setGift] = useState<GiftId | null>(null);
  const ch = getCharacter(step.characterId);
  const dom = getDomain(ch.domain);
  // 好物を必ず含む3つ（並び順は種類ごとに固定）
  const options = useMemo(() => {
    const others = GIFTS.filter((g) => g.id !== ch.favorite);
    const seed = ch.id.charCodeAt(ch.id.length - 1);
    const picks = [GIFTS.find((g) => g.id === ch.favorite)!, others[seed % others.length], others[(seed + 2) % others.length]];
    return picks.sort((a, b) => ((a.id.charCodeAt(0) + seed) % 7) - ((b.id.charCodeAt(0) + seed) % 7));
  }, [ch]);

  if (phase === 'appear') {
    return (
      <>
        <h2>
          {dom.emoji} だれか きたよ！ <SpeakButton text="だれか きたよ！" />
        </h2>
        <div className="transform-stage" onClick={() => setPhase('gift')}>
          <div className="glow" />
          <CharacterSprite characterId={ch.id} size={180} animate />
        </div>
        <p className="species-name">{ch.name}</p>
        <p className="small">{ch.description}</p>
        <button className="btn primary big" onClick={() => setPhase('gift')}>
          おむかえ する
        </button>
      </>
    );
  }
  if (phase === 'gift') {
    return (
      <>
        <h2>
          なにを あげる？ <SpeakButton text="なにを あげる？" />
        </h2>
        <CharacterSprite characterId={ch.id} size={130} animate />
        <div className="gift-row">
          {options.map((g) => (
            <button
              key={g.id}
              className="gift-btn"
              onClick={() => {
                act((s) => giveGift(s, child.id, ch.id, g.id));
                setGift(g.id);
                setPhase('joined');
              }}
            >
              <span>{g.emoji}</span>
              <small>{g.name}</small>
            </button>
          ))}
        </div>
      </>
    );
  }
  const fav = gift === ch.favorite;
  return (
    <>
      <div className="burst">{fav ? '💖' : '😊'}</div>
      <h2>{fav ? 'だいすきな ものだった！' : 'よろこんでる！'}</h2>
      <CharacterSprite characterId={ch.id} size={150} animate />
      <p className="species-name">{ch.name}が なかまに なった！</p>
      <p className="small">{step.joinedParty ? 'パーティに はいったよ' : '「なかま」で まっているよ'}</p>
      <button className="btn primary big" onClick={onNext}>
        よろしくね！
      </button>
    </>
  );
}

function IkikawariStep({ step, child, onNext }: { step: Extract<Step, { kind: 'ikikawari' }>; child: Child; onNext: () => void }) {
  const [done, setDone] = useState(false);
  const comp = findCompanion(child, step.characterId);
  const ch = getCharacter(step.characterId);
  const dom = getDomain(step.domain);
  if (!comp) return null;
  const before = { ...comp.stages, [step.domain]: step.stage - 1 };
  const after = { ...comp.stages, [step.domain]: step.stage };
  const msg = 'ぬけて、はえて、いきかわる！';
  return (
    <>
      <h2>
        {done ? `${ch.name}が いきかわった！` : `${ch.name}の ようすが…`} <SpeakButton text={msg} />
      </h2>
      <div className={`transform-stage ${done ? 'revealed' : ''}`} onClick={() => setDone(true)}>
        <div className="glow" />
        {done ? (
          <CharacterSprite characterId={ch.id} companion={comp} stagesOverride={after} size={180} animate />
        ) : (
          <div className="shaking">
            <CharacterSprite characterId={ch.id} companion={comp} stagesOverride={before} size={180} />
          </div>
        )}
      </div>
      {done ? (
        <>
          <p className="ikikawari-text">ぬけて、はえて、いきかわる</p>
          <p className="small">
            {dom.emoji} {dom.kidName}の しるしが ふえたよ。ぬけた かけらは すみかの たからものに なったよ。
          </p>
          <button className="btn primary big" onClick={onNext}>
            すてき！
          </button>
        </>
      ) : (
        <button className="btn primary big pulse" onClick={() => setDone(true)}>
          タップ！
        </button>
      )}
    </>
  );
}

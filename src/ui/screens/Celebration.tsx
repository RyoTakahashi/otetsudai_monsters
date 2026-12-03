import { useEffect, useMemo, useState } from 'react';
import { COMPACT_MAX_AGE, ENCOUNTER_POINTS, TROUBLE_DRAMA, DOMAINS, GIFTS, NAKAYOSHI_NAMES, SHORT_AFTER, findCompanion, getAction, getCharacter, getDomain, giveGift, type Child, type DomainId, type GameEvent, type GiftId, type Season } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';
import { playChorus, playCry, playMotif } from '../sound';

type Step =
  | { kind: 'record'; actionIds: string[]; points: Partial<Record<DomainId, number>>; partyIds: string[] }
  | { kind: 'clue'; actionId: string; progress: number; needed: number }
  | { kind: 'encounter'; characterId: string; joinedParty: boolean }
  | { kind: 'ikikawari'; characterId: string; domain: DomainId; stage: number; actionId?: string }
  | { kind: 'soon'; characterIds: string[] }
  | { kind: 'nakayoshi'; characterId: string; level: number }
  | { kind: 'daily'; characterId: string; domain: DomainId; season: Season }
  | { kind: 'flag'; actionId: string }
  | { kind: 'trouble'; characterId: string; actionId: string }
  | { kind: 'omukae'; actionId: string; progress: number; needed: number }
  | { kind: 'pair'; characterIds: [string, string] }
  | { kind: 'rejected'; actionIds: string[] };

export const SEASON_LABEL: Record<Season, { name: string; emoji: string }> = {
  spring: { name: 'はる', emoji: '🌸' },
  summer: { name: 'なつ', emoji: '🌻' },
  autumn: { name: 'あき', emoji: '🍁' },
  winter: { name: 'ふゆ', emoji: '⛄' },
};

function buildSteps(events: GameEvent[]): Step[] {
  const rec: Extract<Step, { kind: 'record' }> = { kind: 'record', actionIds: [], points: {}, partyIds: [] };
  const rejected: string[] = [];
  const rest: Step[] = [];
  const first: Step[] = [];
  const soon: string[] = [];
  for (const e of events) {
    if (e.type === 'record') {
      const d = getAction(e.actionId).domain;
      rec.actionIds.push(e.actionId);
      rec.points[d] = (rec.points[d] ?? 0) + e.points;
      rec.partyIds = e.partyIds;
    } else if (e.type === 'rejected') rejected.push(e.actionId);
    else if (e.type === 'clue') rest.push({ kind: 'clue', actionId: e.actionId, progress: e.progress, needed: e.needed });
    else if (e.type === 'encounter') rest.push({ kind: 'encounter', characterId: e.characterId, joinedParty: e.joinedParty });
    else if (e.type === 'daily') first.push({ kind: 'daily', characterId: e.characterId, domain: e.domain, season: e.season });
    else if (e.type === 'ikikawari') first.push({ kind: 'ikikawari', characterId: e.characterId, domain: e.domain, stage: e.stage, actionId: e.actionId });
    else if (e.type === 'ikikawariSoon') soon.push(e.characterId);
    else if (e.type === 'flag') rest.push({ kind: 'flag', actionId: e.actionId });
    else if (e.type === 'trouble') rest.unshift({ kind: 'trouble', characterId: e.characterId, actionId: e.actionId });
    else if (e.type === 'omukae') rest.push({ kind: 'omukae', actionId: e.actionId, progress: e.progress, needed: e.needed });
    else if (e.type === 'pair') rest.push({ kind: 'pair', characterIds: e.characterIds });
    else rest.push({ kind: 'nakayoshi', characterId: e.characterId, level: e.level });
  }
  if (soon.length) rest.push({ kind: 'soon', characterIds: [...new Set(soon)] });
  // 同じ行動の手がかりは最後のものだけ
  const clues = new Map<string, Step>();
  for (const s of rest) if (s.kind === 'clue') clues.set(s.actionId, s);
  const ordered = rest.filter((s) => s.kind !== 'clue' || clues.get(s.actionId) === s);
  return [...first, ...(rec.actionIds.length ? [rec] : []), ...(rejected.length ? [{ kind: 'rejected' as const, actionIds: rejected }] : []), ...ordered];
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
  // 3回目からは短縮版。小さい子は説明の文を減らす
  // 鳴き声・うた（設定で OFF にできる）
  useEffect(() => {
    if (!step) return;
    if (step.kind === 'record') {
      const d = Object.keys(step.points)[0] as DomainId | undefined;
      if (d) playMotif(d);
    } else if (step.kind === 'daily' || step.kind === 'nakayoshi' || step.kind === 'trouble') playCry(step.characterId);
    else if (step.kind === 'encounter') playCry(step.characterId, 0.2);
    else if (step.kind === 'flag') playChorus(child.party);
    else if (step.kind === 'pair') playChorus(step.characterIds);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const short = (type: string) => (child.eventSeen[type] ?? 0) >= SHORT_AFTER;
  const compact = child.age <= COMPACT_MAX_AGE;

  return (
    <Modal>
      <div className={`celebrate ${compact ? 'compact' : ''}`} key={i}>
        {/* 同じ演出のくり返しに備えて、いつでも飛ばせる（出会いのおくりものは飛ばさない） */}
        {step.kind !== 'encounter' && (
          <button className="skip-btn" onClick={next} aria-label="とばす">
            とばす ⏭
          </button>
        )}
        {step.kind === 'daily' && <DailyStep step={step} child={child} onNext={next} />}
        {step.kind === 'soon' && <SoonStep step={step} child={child} onNext={next} />}
        {step.kind === 'nakayoshi' && <NakayoshiStep step={step} child={child} onNext={next} />}
        {step.kind === 'trouble' && <TroubleStep step={step} child={child} onNext={next} />}
        {step.kind === 'omukae' && <OmukaeStep step={step} onNext={next} />}
        {step.kind === 'flag' && <FlagStep step={step} child={child} onNext={next} />}
        {step.kind === 'pair' && <PairStep step={step} child={child} onNext={next} />}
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
        {step.kind === 'ikikawari' && <IkikawariStep step={step} child={child} short={short('ikikawari')} onNext={next} />}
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

type IkiPhase = 'before' | 'fall' | 'after';

/** いきかわりの共通テンプレート：ぬける → かけらが まう → はえる → ポーズ */
function IkikawariStep({ step, child, short, onNext }: { step: Extract<Step, { kind: 'ikikawari' }>; child: Child; short: boolean; onNext: () => void }) {
  const [phase, setPhase] = useState<IkiPhase>(short ? 'after' : 'before');
  useEffect(() => {
    if (phase !== 'fall') return;
    const t = setTimeout(() => setPhase('after'), 1400);
    return () => clearTimeout(t);
  }, [phase]);
  const comp = findCompanion(child, step.characterId);
  const ch = getCharacter(step.characterId);
  const dom = getDomain(step.domain);
  if (!comp) return null;
  const before = { ...comp.stages, [step.domain]: step.stage - 1 };
  const after = { ...comp.stages, [step.domain]: step.stage };
  const grown = step.actionId ? getAction(step.actionId) : null;
  const msg = 'ぬけて、はえて、いきかわる！';
  return (
    <>
      <h2>
        {phase === 'after' ? `${ch.name}が いきかわった！` : phase === 'fall' ? 'ぬけて…' : `${ch.name}の ようすが…`} <SpeakButton text={msg} />
      </h2>
      <div className={`transform-stage ${phase === 'after' ? 'revealed' : ''}`} onClick={() => phase === 'before' && setPhase('fall')}>
        <div className="glow" />
        {phase === 'after' ? (
          <div className="pose">
            <CharacterSprite characterId={ch.id} companion={comp} stagesOverride={after} size={180} animate />
          </div>
        ) : (
          <div className={phase === 'before' ? 'shaking' : ''}>
            <CharacterSprite characterId={ch.id} companion={comp} stagesOverride={before} size={180} />
          </div>
        )}
        {phase === 'fall' && (
          <div className="kakera-fall" aria-hidden>
            {[0, 1, 2, 3, 4].map((k) => (
              <span key={k} style={{ ['--k' as string]: k }}>
                {dom.emoji}
              </span>
            ))}
          </div>
        )}
      </div>
      {phase === 'after' ? (
        <>
          <p className="ikikawari-text">ぬけて、はえて、いきかわる</p>
          {grown && (
            <p className="grown-from">
              {grown.emoji} {grown.subcategory}を がんばったから、この しるしが はえたよ
            </p>
          )}
          <p className="small">
            {dom.emoji} {dom.kidName}の しるしが ふえたよ。ぬけた かけらは すみかの たからものに なったよ。
          </p>
          <button className="btn primary big" onClick={onNext}>
            すてき！
          </button>
        </>
      ) : phase === 'before' ? (
        <button className="btn primary big pulse" onClick={() => setPhase('fall')}>
          タップ！
        </button>
      ) : (
        <button className="btn ghost" onClick={() => setPhase('after')}>
          つぎへ
        </button>
      )}
    </>
  );
}

/** G1 きょうのひとつ：パーティの先頭が、かけらを持ってくる */
function DailyStep({ step, child, onNext }: { step: Extract<Step, { kind: 'daily' }>; child: Child; onNext: () => void }) {
  const ch = getCharacter(step.characterId);
  const dom = getDomain(step.domain);
  const season = SEASON_LABEL[step.season];
  const msg = `おはよう！ ${ch.name}が ${dom.kidName}の かけらを もってきたよ`;
  return (
    <>
      <h2>
        {season.emoji} おはよう！ <SpeakButton text={msg} />
      </h2>
      <div className="daily-stage">
        <CharacterSprite characterId={ch.id} companion={findCompanion(child, ch.id)} size={150} animate />
        <span className="daily-gift" style={{ borderColor: dom.color }}>
          {dom.emoji}
        </span>
      </div>
      <p className="species-name">{ch.name}が かけらを もってきたよ</p>
      <p className="small">
        きょうは {season.name}の すがた。{dom.kidName}の かけら ×{child.kakera[step.domain]}
      </p>
      <button className="btn primary big" onClick={onNext}>
        ありがとう！
      </button>
    </>
  );
}

/** いきかわりの予告（予告 → ため → 解放 の「予告」） */
function SoonStep({ step, child, onNext }: { step: Extract<Step, { kind: 'soon' }>; child: Child; onNext: () => void }) {
  const msg = 'もうすぐ いきかわり！ あしたの あさを おたのしみに';
  return (
    <>
      <h2>
        ✨ もうすぐ いきかわり！ <SpeakButton text={msg} />
      </h2>
      <div className="party-mini">
        {step.characterIds.map((id) => (
          <div key={id} className="soon-sprite">
            <CharacterSprite characterId={id} companion={findCompanion(child, id)} size={96} animate />
          </div>
        ))}
      </div>
      <p className="species-name">あしたの あさを おたのしみに</p>
      <p className="small">ねている あいだに、からだの いちぶが はえかわる じゅんびを するよ</p>
      <button className="btn primary big" onClick={onNext}>
        たのしみ！
      </button>
    </>
  );
}

/** C1 なかよしの節目：きづく → ちかづく → ぎゅっ */
function NakayoshiStep({ step, child, onNext }: { step: Extract<Step, { kind: 'nakayoshi' }>; child: Child; onNext: () => void }) {
  const ch = getCharacter(step.characterId);
  const name = NAKAYOSHI_NAMES[step.level];
  const lines = ['', `${ch.name}が こっちに きづいたよ`, `${ch.name}が ちかくに きたよ`, `${ch.name}と ぎゅっ！`];
  return (
    <>
      <h2>
        💞 なかよし「{name}」 <SpeakButton text={lines[step.level]} />
      </h2>
      <div className={`nakayoshi-stage level-${step.level}`}>
        <CharacterSprite characterId={ch.id} companion={findCompanion(child, ch.id)} size={140} animate />
      </div>
      <p className="species-name">{lines[step.level]}</p>
      <div className="nakayoshi-steps">
        {NAKAYOSHI_NAMES.slice(1).map((n, k) => (
          <span key={n} className={k < step.level ? 'on' : ''}>
            {n}
          </span>
        ))}
      </div>
      <button className="btn primary big" onClick={onNext}>
        うれしい！
      </button>
    </>
  );
}

/** F3 かぞくの旗が立った */
function FlagStep({ step, child, onNext }: { step: Extract<Step, { kind: 'flag' }>; child: Child; onNext: () => void }) {
  const a = getAction(step.actionId);
  const msg = 'かぞくの やくそくを まもったよ。はたが たった！ けしきも かわっていくよ';
  return (
    <>
      <h2>
        🚩 かぞくの はたが たった！ <SpeakButton text={msg} />
      </h2>
      <div className="flag-stage">
        <span className="flag-big">🚩</span>
        <span className="flag-action">{a.emoji}</span>
      </div>
      <div className="party-mini">
        {child.party.map((id) => (
          <CharacterSprite key={id} characterId={id} companion={findCompanion(child, id)} size={80} animate />
        ))}
      </div>
      <p className="species-name">みんなで「{a.subcategory}」できたね</p>
      <p className="small">ホームの けしきに はたが ふえたよ</p>
      <button className="btn primary big" onClick={onNext}>
        やったー！
      </button>
    </>
  );
}

/** E3 なかよしペア：一緒にたくさん記録した2体 */
function PairStep({ step, child, onNext }: { step: Extract<Step, { kind: 'pair' }>; child: Child; onNext: () => void }) {
  const [a, b] = step.characterIds.map((id) => getCharacter(id));
  const msg = `${a.name}と ${b.name}が なかよしペアに なったよ`;
  return (
    <>
      <h2>
        💞 なかよしペア！ <SpeakButton text={msg} />
      </h2>
      <div className="pair-stage">
        <CharacterSprite characterId={a.id} companion={findCompanion(child, a.id)} size={110} animate />
        <span className="pair-link">🔗</span>
        <CharacterSprite characterId={b.id} companion={findCompanion(child, b.id)} size={110} animate />
      </div>
      <p className="species-name">{msg}</p>
      <p className="small">いっしょに でかけると、たすけあえるように なったよ</p>
      <button className="btn primary big" onClick={onNext}>
        すてき！
      </button>
    </>
  );
}

/** B1 こまりごと解決：ありがとう */
function TroubleStep({ step, child, onNext }: { step: Extract<Step, { kind: 'trouble' }>; child: Child; onNext: () => void }) {
  const ch = getCharacter(step.characterId);
  const a = getAction(step.actionId);
  const line = TROUBLE_DRAMA[a.domain].thanks;
  return (
    <>
      <h2>
        😊 こまりごと かいけつ！ <SpeakButton text={`${ch.name}。${line}`} />
      </h2>
      <div className="nakayoshi-stage level-3">
        <CharacterSprite characterId={ch.id} companion={findCompanion(child, ch.id)} size={140} animate />
      </div>
      <p className="species-name">{line}</p>
      <p className="small">
        {a.emoji} {a.subcategory}で {ch.name}を たすけたよ
      </p>
      <button className="btn primary big" onClick={onNext}>
        どういたしまして！
      </button>
    </>
  );
}

/** A3 おむかえの旅：すみかの素材で道ができて、1歩近づいた */
function OmukaeStep({ step, onNext }: { step: Extract<Step, { kind: 'omukae' }>; onNext: () => void }) {
  const ch = getCharacter(`c_${step.actionId}`);
  const msg = 'みちが できて、だれかが ちかづいて きたよ';
  return (
    <>
      <h2>
        🛤 みちが できた！ <SpeakButton text={msg} />
      </h2>
      <div className="clue-stage">
        <CharacterSprite characterId={ch.id} size={110} silhouette />
      </div>
      <div className="footprints">
        {Array.from({ length: step.needed || ENCOUNTER_POINTS }, (_, k) => (
          <span key={k} className={k < step.progress ? 'on' : ''}>
            🐾
          </span>
        ))}
      </div>
      <p className="small">
        あと すこし。{getAction(step.actionId).emoji} を やってみると であえるよ
      </p>
      <button className="btn primary big" onClick={onNext}>
        たのしみ！
      </button>
    </>
  );
}

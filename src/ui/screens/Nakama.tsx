import { useState } from 'react';
import { DOMAINS, GIFTS, KAKERA_PER_DAY, canTryGift, giftHints, tryGift, PARTY_MAX, bondKey, bondsOf, canCareToday, findAction, giveKakera, kakeraFedToday, careFor, findCompanion, getAction, getCharacter, getDomain, setParty, type Child } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Radar } from '../components/Radar';
import { BondRing } from '../components/BondRing';
import { Hearts, Modal, SpeakButton } from '../components/common';

export function Nakama({ child, today, act, openId, onOpen, tutorial, onTutorialDone }: { child: Child; today: string; act: Act; openId: string | null; onOpen: (id: string | null) => void; tutorial: boolean; onTutorialDone: () => void }) {
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const bench = child.companions.filter((c) => !child.party.includes(c.characterId));

  const addToParty = (id: string) => {
    if (child.party.length < PARTY_MAX) act((s) => setParty(s, child.id, [...child.party, id]));
    else setSwapFor(id);
  };

  return (
    <div className="nakama">
      <div className="page-head">
        <h2>
          🐾 なかま <SpeakButton text="なかま" />
        </h2>
        <span className="count">{child.companions.length}ひき</span>
      </div>

      <section className={`party-card ${tutorial ? 'tutorial-focus' : ''}`}>
        <div className="party-head">
          <h3>いっしょに でかける なかま（{PARTY_MAX}ひき まで）</h3>
        </div>
        <p className="small">やってみると、この なかまたちが そだつよ</p>
        <div className="party-row">
          {child.party.map((id) => (
            <button key={id} className={`party-member ${swapFor ? 'swap-target' : ''}`} onClick={() => (swapFor ? (act((s) => setParty(s, child.id, child.party.map((p) => (p === id ? swapFor : p)))), setSwapFor(null)) : onOpen(id))}>
              <CharacterSprite characterId={id} companion={findCompanion(child, id)} size={88} animate />
              <span className="member-name">{getCharacter(id).name}</span>
            </button>
          ))}
          {Array.from({ length: PARTY_MAX - child.party.length }, (_, k) => (
            <div key={k} className="party-empty">
              ？
            </div>
          ))}
        </div>
        {swapFor && (
          <div className="swap-hint">
            <p>
              <strong>{getCharacter(swapFor).name}</strong>と こうたい する なかまを タップしてね
            </p>
            <button className="btn small ghost" onClick={() => setSwapFor(null)}>
              やめる
            </button>
          </div>
        )}
      </section>

      <section className="bench">
        <h3>まっている なかま</h3>
        {bench.length === 0 && <p className="empty">「やってみる」で あたらしい なかまに であおう</p>}
        <div className="bench-grid">
          {bench.map((c) => (
            <div key={c.characterId} className="bench-cell">
              <button className="bench-sprite" onClick={() => onOpen(c.characterId)}>
                <CharacterSprite characterId={c.characterId} companion={c} size={72} />
                <span className="member-name">{getCharacter(c.characterId).name}</span>
                <Hearts affection={c.affection} />
              </button>
              <div className="bench-actions">
                <button className="btn tiny" disabled={!canCareToday(c, today)} onClick={() => act((s, now) => careFor(s, child.id, c.characterId, now))}>
                  {canCareToday(c, today) ? '🍓 おせわ' : '😊 まんぞく'}
                </button>
                <button className={`btn tiny primary ${tutorial ? 'pulse' : ''}`} onClick={() => addToParty(c.characterId)}>
                  いっしょに いく
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {child.companions.length >= 2 && (
        <section className="ring-card">
          <h3>
            つながりの わ <SpeakButton text="いっしょに でかけた なかまどうしが、せんで つながるよ" />
          </h3>
          <p className="small">いっしょに でかけて やってみると、せんで つながるよ</p>
          <BondRing child={child} />
        </section>
      )}

      {tutorial && (
        <Modal>
          <div className="celebrate">
            <div className="burst">🎒</div>
            <h2>
              なかまが 4ひきに なったよ！ <SpeakButton text="なかまが 4ひきに なったよ。いっしょに でかけられるのは 3びき まで。まっている なかまの いっしょに いく を おすと こうたい できるよ" />
            </h2>
            <div className="tutorial-steps">
              <p>① いっしょに でかけられるのは <strong>3びき</strong> まで</p>
              <p>② やってみると、いっしょの なかまが そだつよ</p>
              <p>③ まっている なかまの「<strong>いっしょに いく</strong>」で こうたい できるよ</p>
              <p>④ まっている なかまも「おせわ」で なかよく なれるよ</p>
            </div>
            <button className="btn primary big" onClick={onTutorialDone}>
              やってみる！
            </button>
          </div>
        </Modal>
      )}

      {openId && <CompanionModal child={child} characterId={openId} today={today} act={act} onClose={() => onOpen(null)} onAddToParty={addToParty} />}
    </div>
  );
}

export function CompanionModal({ child, characterId, today, act, onClose, onAddToParty }: { child: Child; characterId: string; today: string; act: Act; onClose: () => void; onAddToParty?: (id: string) => void }) {
  const comp = findCompanion(child, characterId);
  const ch = getCharacter(characterId);
  if (!comp) return null;
  const inParty = child.party.includes(characterId);
  const dom = getDomain(ch.domain);
  return (
    <Modal onClose={onClose}>
      <div className="celebrate">
        <CharacterSprite characterId={characterId} companion={comp} size={160} animate />
        <p className="species-name">
          {ch.name} <SpeakButton text={`${ch.name}。${ch.description}`} />
        </p>
        <p className="small">
          {dom.emoji} {getAction(ch.actionId).subcategory} の なかま ・ <Hearts affection={comp.affection} withName />
        </p>
        {comp.pendingIkikawari.length > 0 && <p className="soon-note">✨ あしたの あさ、いきかわるよ</p>}
        <p>{ch.description}</p>
        <Radar values={comp.stats} color={dom.color} size={220} />
        <div className="stage-chips">
          {DOMAINS.filter((d) => comp.stages[d.id] > 0).map((d) => (
            <span key={d.id} className="stage-chip" style={{ borderColor: d.color }}>
              {(() => {
                const m = comp.marks.find((x) => x.domain === d.id && x.stage === comp.stages[d.id]);
                return (m?.actionId && findAction(m.actionId)?.emoji) || d.emoji;
              })()}{' '}
              {d.kidName} {comp.stages[d.id]}
            </span>
          ))}
        </div>
        <FavoriteSearch child={child} characterId={characterId} today={today} act={act} />
        <KakeraGive child={child} characterId={characterId} today={today} act={act} />
        {(() => {
          const partners = bondsOf(child).pairs.filter((p) => p.a === characterId || p.b === characterId);
          if (!partners.length) return null;
          return (
            <div className="partners">
              {partners.map((p) => {
                const other = p.a === characterId ? p.b : p.a;
                return (
                  <span key={bondKey(p.a, p.b)} className={`partner ${p.special ? 'special' : ''}`}>
                    {p.special ? '💞' : '🔗'} {getCharacter(other).name} ×{p.count}
                  </span>
                );
              })}
            </div>
          );
        })()}
        <div className="row">
          <button className="btn" disabled={!canCareToday(comp, today)} onClick={() => act((s, now) => careFor(s, child.id, characterId, now))}>
            {canCareToday(comp, today) ? '🍓 おせわ する' : '😊 きょうは まんぞく'}
          </button>
          {!inParty && onAddToParty && (
            <button
              className="btn primary"
              onClick={() => {
                onAddToParty(characterId);
                onClose();
              }}
            >
              いっしょに いく
            </button>
          )}
          {inParty && child.party.length > 1 && (
            <button
              className="btn ghost"
              onClick={() => {
                act((s) => setParty(s, child.id, child.party.filter((p) => p !== characterId)));
                onClose();
              }}
            >
              おやすみ させる
            </button>
          )}
        </div>
        <button className="btn ghost" onClick={onClose}>
          とじる
        </button>
      </div>
    </Modal>
  );
}

/** D2 かけらのめぐり：たまったかけらを仲間に渡す（1日 KAKERA_PER_DAY 個まで） */
function KakeraGive({ child, characterId, today, act }: { child: Child; characterId: string; today: string; act: Act }) {
  const comp = findCompanion(child, characterId);
  const have = DOMAINS.filter((d) => child.kakera[d.id] > 0);
  if (!comp) return null;
  const fed = kakeraFedToday(comp, today);
  const full = fed >= KAKERA_PER_DAY;
  return (
    <div className="kakera-give">
      <p className="small">
        かけらを あげる（きょう {fed} / {KAKERA_PER_DAY}）{full && ' ・ おなか いっぱい 😊'}
      </p>
      {have.length === 0 ? (
        <p className="small">かけらは「きょうの ひとつ」や いきかわりで あつまるよ</p>
      ) : (
        <div className="kakera-row">
          {have.map((d) => (
            <button key={d.id} className="kakera-btn" style={{ borderColor: d.color }} disabled={full} onClick={() => act((s, now) => giveKakera(s, child.id, characterId, d.id, now))}>
              <span>{d.emoji}</span>
              <small>×{child.kakera[d.id]}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** C2 すきなもの さがし：1日1回ためして、ヒントで しぼりこむ */
function FavoriteSearch({ child, characterId, today, act }: { child: Child; characterId: string; today: string; act: Act }) {
  const comp = findCompanion(child, characterId);
  if (!comp) return null;
  const ch = getCharacter(characterId);
  if (comp.favorite.found) {
    const g = GIFTS.find((x) => x.id === ch.favorite)!;
    return (
      <p className="fav-found">
        💖 すきなもの：{g.emoji} {g.name}
      </p>
    );
  }
  const hints = giftHints(child, characterId);
  const can = canTryGift(child, characterId, today);
  return (
    <div className="fav-search">
      <p className="small">
        すきなもの さがし（1にち 1かい）<SpeakButton text={hints.length ? `ヒント。${hints.join('。')}` : 'なにが すきかな？ ためして みよう'} />
      </p>
      {hints.map((h) => (
        <p key={h} className="fav-hint">
          💡 {h}
        </p>
      ))}
      <div className="kakera-row">
        {GIFTS.map((g) => {
          const tried = comp.favorite.tried.includes(g.id);
          return (
            <button key={g.id} className={`gift-btn small ${tried ? 'tried' : ''}`} disabled={!can || tried} onClick={() => act((s, now) => tryGift(s, child.id, characterId, g.id, now))}>
              <span>{g.emoji}</span>
              <small>{tried ? 'ちがった' : g.name}</small>
            </button>
          );
        })}
      </div>
      {!can && <p className="small">また あした ためして みよう</p>}
    </div>
  );
}

import { useState } from 'react';
import {
  ACTIONS,
  DOMAINS,
  FREQUENCY_LABEL,
  MISSING_EXTRAS,
  addChild,
  approveCompletion,
  footprint,
  getAction,
  getCharacter,
  getSdg,
  pendingCompletions,
  rejectCompletion,
  removeChild,
  sdgSummary,
  setActionHidden,
  updateChildProfile,
  updateSettings,
  weekSummary,
  canBePromise,
  familyProgress,
  familyTarget,
  setFamilyPromise,
  EXTENSION_MINUTES,
  playedSeconds,
  toDateKey,
  type DomainId,
  type GameState,
} from '../../core';
import type { Act } from '../useGame';
import { AgePicker, ConfirmButton, DomainPicker } from '../components/common';
import { CharacterSprite } from '../components/CharacterSprite';
import { PinPad } from '../components/PinPad';
import { Radar } from '../components/Radar';
import { SdgChips } from '../components/SdgChips';

type Tab = 'approve' | 'report' | 'promise' | 'actions' | 'family' | 'settings';

export function Parent({ state, today, act, onReset, onLock }: { state: GameState; today: string; act: Act; onReset: () => void; onLock: () => void }) {
  const pending = pendingCompletions(state);
  const [tab, setTab] = useState<Tab>(pending.length ? 'approve' : 'report');
  const tabs: [Tab, string][] = [
    ['report', 'きろく'],
    ['approve', `かくにん${pending.length ? `(${pending.length})` : ''}`],
    ['promise', 'やくそく'],
    ['actions', 'アクション'],
    ['family', 'こども'],
    ['settings', 'せってい'],
  ];
  return (
    <div className="parent">
      <div className="page-head">
        <h2>🔒 おうちのひと</h2>
        <button className="btn small ghost" onClick={onLock}>
          とじる
        </button>
      </div>
      <div className="seg">
        {tabs.map(([id, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'approve' && <Approvals state={state} act={act} />}
      {tab === 'report' && <Report state={state} today={today} />}
      {tab === 'promise' && <PromisePanel state={state} today={today} act={act} />}
      {tab === 'actions' && <ActionSettings state={state} act={act} />}
      {tab === 'family' && <Family state={state} act={act} />}
      {tab === 'settings' && <SettingsPanel state={state} act={act} onReset={onReset} />}
    </div>
  );
}

function Approvals({ state, act }: { state: GameState; act: Act }) {
  const pending = pendingCompletions(state);
  if (!state.settings.requireApproval && pending.length === 0) {
    return <p className="empty">いまは自己申告（かくにん なし）の設定です。「せってい」で保護者の確認ありに変えられます。</p>;
  }
  if (pending.length === 0) return <p className="empty">かくにん まちは ありません</p>;
  return (
    <div className="panel">
      <button className="btn primary" onClick={() => act((s, now) => pending.reduce((acc, c) => approveCompletion(acc, c.id, now), s))}>
        すべて OK（{pending.length}けん）
      </button>
      {pending.map((c) => {
        const a = getAction(c.actionId);
        const child = state.children.find((x) => x.id === c.childId);
        return (
          <div key={c.id} className="approve-item">
            <div>
              <div className="approve-title">
                {a.emoji} {(a.choiceLabels ?? a.choices)[c.choiceIndex]}
              </div>
              <div className="small">
                {child?.name} ・ {a.subcategory} ・ {c.date.slice(5).replace('-', '/')}
              </div>
            </div>
            <div className="row">
              <button className="btn small ghost" onClick={() => act((s, now) => rejectCompletion(s, c.id, now))}>
                もういちど
              </button>
              <button className="btn small primary" onClick={() => act((s, now) => approveCompletion(s, c.id, now))}>
                OK！
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Report({ state, today }: { state: GameState; today: string }) {
  return (
    <div className="panel">
      {state.children.map((c) => {
        const week = weekSummary(state, c.id, today);
        const fp = footprint(state, c.id);
        const max = Math.max(1, ...week.days.map((d) => d.count));
        const sdgs = sdgSummary(state, c.id);
        const sdgMax = Math.max(1, ...sdgs.map((r) => r.count));
        return (
          <div key={c.id} className="report-card">
            <div className="report-head">
              <strong>{c.name}</strong>
              <span className="small">
                {c.age}歳 ・ なかま {c.companions.length}/{ACTIONS.length}
              </span>
            </div>
            <div className="report-sub">今週できたこと：{week.total}回</div>
            <div className="week-chart">
              {week.days.map((d) => (
                <div key={d.date} className="week-col">
                  <div className="week-bar-wrap">
                    <div className="week-bar" style={{ height: `${(d.count / max) * 100}%` }} />
                  </div>
                  <span className="week-num">{d.count}</span>
                  <span className="week-day">{['日', '月', '火', '水', '木', '金', '土'][new Date(d.date + 'T00:00').getDay()]}</span>
                </div>
              ))}
            </div>
            <div className="report-cats">
              {DOMAINS.filter((d) => week.byDomain[d.id]).map((d) => (
                <span key={d.id} style={{ color: d.color }}>
                  {d.emoji} {d.name} {week.byDomain[d.id]}
                </span>
              ))}
            </div>
            <div className="report-sub">これまでの足あと（7領域）</div>
            <div className="center-row">
              <Radar values={fp} size={240} rings={[Math.max(5, ...Object.values(fp))]} />
            </div>
            <p className="small">ポイントは行動の頻度で重み付け（毎日1・できたとき2・週1回3・月1回/1回きり5）。他の子との比較ではなく、関心の向きの記録としてご覧ください。</p>
            {sdgs.length > 0 && (
              <div className="sdg-report">
                <div className="report-sub">SDGsとのつながり</div>
                {sdgs.map((r) => {
                  const sdg = getSdg(r.id)!;
                  return (
                    <div key={r.id} className="sdg-row">
                      <span className="sdg-chip" style={{ background: sdg.color }}>
                        {r.id}
                      </span>
                      <span className="sdg-row-name">{sdg.name}</span>
                      <span className="sdg-row-bar">
                        <span style={{ width: `${(r.count / sdgMax) * 100}%`, background: sdg.color }} />
                      </span>
                      <span className="sdg-row-count">{r.count}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {c.companions.length > 0 && (
              <div className="report-companions">
                {c.companions.map((comp) => (
                  <span key={comp.characterId} title={getCharacter(comp.characterId).name}>
                    <CharacterSprite characterId={comp.characterId} companion={comp} size={44} />
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ActionSettings({ state, act }: { state: GameState; act: Act }) {
  const [childId, setChildId] = useState(state.children[0]?.id);
  const child = state.children.find((c) => c.id === childId);
  if (!child) return null;
  return (
    <div className="panel">
      {state.children.length > 1 && (
        <div className="seg small-seg">
          {state.children.map((c) => (
            <button key={c.id} className={c.id === childId ? 'active' : ''} onClick={() => setChildId(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      )}
      <p className="small">
        {child.name}さん（{child.age}歳）に表示する「やってみる」を選びます。年齢に合わないものは自動で非表示です。内容はスプレッドシート（アクションリスト）が元データです。
      </p>
      {MISSING_EXTRAS.length > 0 && <p className="safety">カード文言が未作成のアクション：{MISSING_EXTRAS.join(', ')}</p>}
      {DOMAINS.map((d) => (
        <div key={d.id} className="task-toggle-group">
          <h3 style={{ color: d.color }}>
            {d.emoji} {d.name}
          </h3>
          {ACTIONS.filter((a) => a.domain === d.id).map((a) => {
            const ageOk = child.age >= a.ageMin;
            return (
              <label key={a.id} className={`toggle-row ${ageOk ? '' : 'disabled'}`}>
                <input type="checkbox" disabled={!ageOk} checked={ageOk && !child.hiddenActionIds.includes(a.id)} onChange={(e) => act((s) => setActionHidden(s, child.id, a.id, !e.target.checked))} />
                <span>
                  <span className="small">{a.id}</span> {a.emoji} {a.subcategory}
                  <br />
                  <span className="small">
                    {a.habit}・{FREQUENCY_LABEL[a.frequency]}・{a.ageMin}〜{a.ageMax}歳{a.withParent ? '・👪親と' : ''}
                    {a.appOnly ? '・アプリ独自' : ''}
                  </span>
                  <SdgChips ids={a.sdgs} />
                </span>
              </label>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Family({ state, act }: { state: GameState; act: Act }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState(4);
  const [domain, setDomain] = useState<DomainId | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string; age: number } | null>(null);
  return (
    <div className="panel">
      {state.children.map((c) => (
        <div key={c.id} className="form-card">
          {editing?.id === c.id ? (
            <>
              <input id={`edit-name-${c.id}`} className="input" value={editing.name} maxLength={12} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              <AgePicker value={editing.age} onChange={(n) => setEditing({ ...editing, age: n })} />
              <div className="row">
                <button className="btn small primary" onClick={() => act((s) => updateChildProfile(s, c.id, { name: editing.name, age: editing.age })) && setEditing(null)}>
                  保存
                </button>
                <button className="btn small ghost" onClick={() => setEditing(null)}>
                  やめる
                </button>
              </div>
            </>
          ) : (
            <div className="family-row">
              <strong>
                {c.name}（{c.age}歳）
              </strong>
              <div className="row">
                <button className="btn tiny ghost" onClick={() => setEditing({ id: c.id, name: c.name, age: c.age })}>
                  変更
                </button>
                {state.children.length > 1 && <ConfirmButton label="削除" confirmLabel="データを消す" onConfirm={() => act((s) => removeChild(s, c.id))} />}
              </div>
            </div>
          )}
        </div>
      ))}
      <div className="form-card">
        <h3>＋ こどもを ついか</h3>
        <input id="new-child-name" className="input" placeholder="なまえ" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} />
        <AgePicker value={age} onChange={setAge} />
        <p className="small">さいしょの なかまの ばしょ</p>
        <DomainPicker value={domain} onChange={setDomain} />
        <button
          className="btn primary"
          disabled={!name.trim() || !domain}
          onClick={() => {
            if (domain && act((s, now) => addChild(s, name, age, domain, now))) {
              setName('');
              setDomain(null);
            }
          }}
        >
          ついか する
        </button>
      </div>
    </div>
  );
}

function SettingsPanel({ state, act, onReset }: { state: GameState; act: Act; onReset: () => void }) {
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div className="panel">
      <label className="toggle-row">
        <input type="checkbox" checked={state.settings.requireApproval} onChange={(e) => act((s) => updateSettings(s, { requireApproval: e.target.checked }))} />
        <span>
          <strong>保護者の確認を必要にする</strong>
          <br />
          <span className="small">OFF（初期設定）：自己申告ですぐ反映。ON：「できた！」の後に保護者が暗証番号でOKすると反映（その場でOK／あとでまとめてOK）。</span>
        </span>
      </label>
      <div className="form-card">
        <h3>演出の強さ</h3>
        <div className="seg" role="radiogroup" aria-label="演出の強さ">
          {(
            [
              ['auto', '端末に合わせる'],
              ['on', 'おだやか'],
              ['off', 'ふつう'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} role="radio" aria-checked={state.settings.reduceMotion === v} className={state.settings.reduceMotion === v ? 'active' : ''} onClick={() => act((s) => updateSettings(s, { reduceMotion: v }))}>
              {label}
            </button>
          ))}
        </div>
        <p className="small">「おだやか」は揺れ・拡大・きらめきの動きを止めます。点滅する演出は使っていません。演出はどれも「とばす」で飛ばせ、同じ演出の3回目からは短くなります。</p>
      </div>
      <label className="toggle-row">
        <input type="checkbox" checked={state.settings.sound} onChange={(e) => act((s) => updateSettings(s, { sound: e.target.checked }))} />
        <span>
          <strong>鳴き声・うた</strong>
          <br />
          <span className="small">仲間の鳴き声や、行動の合図のうたを鳴らします（仮の合成音。音量は小さめ）。読み上げ（🔊）はこの設定に関係なく使えます。</span>
        </span>
      </label>
      <div className="form-card">
        <h3>1日に あそべる じかん（こどもごと）</h3>
        <select id="daily-limit" className="input" value={state.settings.dailyLimitMinutes ?? 0} onChange={(e) => act((s) => updateSettings(s, { dailyLimitMinutes: Number(e.target.value) || undefined }))}>
          {[0, 10, 15, 20, 30, 45, 60].map((m) => (
            <option key={m} value={m}>
              {m ? `${m}分` : '上限なし'}
            </option>
          ))}
        </select>
        <p className="small">上限になると、なかまが眠る「おやすみ」の演出で終わります。その日のうちに続けるときは、暗証番号で{EXTENSION_MINUTES}分ずつ延長できます。</p>
        <ul className="plain small">
          {state.children.map((c) => (
            <li key={c.id}>
              {c.name}：きょう {Math.floor(playedSeconds(c, toDateKey(new Date())) / 60)}分
            </li>
          ))}
        </ul>
      </div>
      <div className="form-card">
        <h3>暗証番号の変更</h3>
        <div className="row">
          <input id="new-pin" className="input" inputMode="numeric" maxLength={4} placeholder="あたらしい4けた" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
          <button
            className="btn primary"
            disabled={pin.length !== 4}
            onClick={() => {
              if (act((s) => updateSettings(s, { parentPin: pin }))) {
                setPin('');
                setMsg('暗証番号を変更しました');
              }
            }}
          >
            変更
          </button>
        </div>
        {msg && <p className="small">{msg}</p>}
      </div>
      <div className="form-card">
        <h3>データ</h3>
        <ConfirmButton className="btn danger" label="すべて リセット" confirmLabel="本当に全データを消す" onConfirm={onReset} />
      </div>
    </div>
  );
}

export function PinGate({ state, act, onUnlock, onCancel }: { state: GameState; act: Act; onUnlock: () => void; onCancel: () => void }) {
  return (
    <div className="pin-gate">
      <h2>🔒 おうちのひと メニュー</h2>
      <PinPad state={state} act={act} onSuccess={onUnlock} onCancel={onCancel} />
    </div>
  );
}

/** F3 かぞくのやくそく：週に1つ、家族みんなで取り組む行動を保護者が決める */
function PromisePanel({ state, today, act }: { state: GameState; today: string; act: Act }) {
  const fam = familyProgress(state, today);
  const candidates = ACTIONS.filter((a) => canBePromise(a.id));
  const minAge = Math.min(...state.children.map((c) => c.age));
  return (
    <div className="panel">
      <div className="form-card">
        <h3>今週のやくそく</h3>
        {fam ? (
          <>
            <p>
              {getAction(fam.promise.actionId).emoji} <strong>{getAction(fam.promise.actionId).subcategory}</strong>（{getAction(fam.promise.actionId).habit}）
            </p>
            <p className="small">
              家族の合計 {fam.points} / {fam.target}
              {fam.flagged ? ' ・ 🚩 旗が立ちました' : ''}
            </p>
            <ul className="plain small">
              {state.children.map((c) => (
                <li key={c.id}>
                  {c.name}：{fam.byChild[c.id] ?? 0}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="small">まだ決まっていません。週のはじめに、お子さんと話して1つ選んでください。</p>
        )}
        <p className="small">
          目標は行動の重みの合計で {familyTarget(state.children.length)}（ひとりなら6、こどもが1人増えるごとに+3）。家族の誰の記録でも数えます。週に何度もできる「まいにち」「できたとき」の行動から選べます。旗が立った週は変更できません。
        </p>
      </div>
      <div className="form-card">
        <h3>{fam && !fam.flagged ? 'やくそくを変える' : 'やくそくを決める'}</h3>
        {!fam?.flagged && (
          <div className="promise-list">
            {DOMAINS.map((d) => {
              const list = candidates.filter((a) => a.domain === d.id);
              if (!list.length) return null;
              return (
                <div key={d.id}>
                  <p className="small" style={{ color: d.color }}>
                    {d.emoji} {d.name}
                  </p>
                  <div className="row wrap">
                    {list.map((a) => (
                      <button key={a.id} className={`btn tiny ${fam?.promise.actionId === a.id ? 'primary' : ''}`} onClick={() => act((s, now) => setFamilyPromise(s, a.id, now))}>
                        {a.emoji} {a.subcategory}
                        {a.ageMin > minAge ? `（${a.ageMin}歳〜）` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {state.family.flags.length > 0 && (
        <div className="form-card">
          <h3>これまでの旗（{state.family.flags.length}本）</h3>
          <ul className="plain small">
            {[...state.family.flags].reverse().map((f) => (
              <li key={f.weekKey}>
                {f.weekKey.slice(5).replace('-', '/')}の週：{getAction(f.actionId).emoji} {getAction(f.actionId).subcategory}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

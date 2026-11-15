import { useState } from 'react';
import {
  CATEGORIES,
  addChild,
  addCustomTask,
  approveCompletion,
  categoryDef,
  getAllTasks,
  getChild,
  getSpecies,
  getTask,
  levelFromXp,
  pendingCompletions,
  recentSummary,
  rejectCompletion,
  removeChild,
  removeCustomTask,
  renameChild,
  setTaskActive,
  updateSettings,
  type Difficulty,
  type GameState,
  type TaskCategory,
} from '../../core';
import type { Act } from '../useGame';
import { ConfirmButton, EggPicker } from '../components/common';
import { MonsterSprite } from '../components/MonsterSprite';

type Tab = 'approve' | 'report' | 'tasks' | 'family' | 'settings';

export function Parent({ state, today, act, onReset, onLock }: { state: GameState; today: string; act: Act; onReset: () => void; onLock: () => void }) {
  const pending = pendingCompletions(state);
  const [tab, setTab] = useState<Tab>(pending.length ? 'approve' : 'report');

  const tabs: [Tab, string][] = [
    ['approve', `かくにん${pending.length ? `(${pending.length})` : ''}`],
    ['report', 'きろく'],
    ['tasks', 'タスク'],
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
      {tab === 'tasks' && <TaskSettings state={state} act={act} />}
      {tab === 'family' && <Family state={state} act={act} />}
      {tab === 'settings' && <SettingsPanel state={state} act={act} onReset={onReset} />}
    </div>
  );
}

function Approvals({ state, act }: { state: GameState; act: Act }) {
  const pending = pendingCompletions(state);
  if (!state.settings.requireApproval && pending.length === 0) {
    return <p className="empty">かくにん なしで すぐに せいちょう する せっていです（せってい で かえられます）</p>;
  }
  if (pending.length === 0) return <p className="empty">かくにん まちは ありません 🎉</p>;
  return (
    <div className="panel">
      <button className="btn primary" onClick={() => act((s, now) => pending.reduce((acc, c) => approveCompletion(acc, c.id, now), s))}>
        すべて OK（{pending.length}けん）
      </button>
      {pending.map((c) => {
        const t = getTask(state, c.taskId);
        const child = state.children.find((x) => x.id === c.childId);
        return (
          <div key={c.id} className="approve-item">
            <div>
              <div className="approve-title">
                {t?.emoji} {t?.title}
              </div>
              <div className="small">
                {child?.name} ・ {c.date.slice(5).replace('-', '/')} {new Date(c.createdAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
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
      <p className="small">「もういちど」を おすと、こどもに やさしい メッセージで やりなおしを うながします。</p>
    </div>
  );
}

function Report({ state, today }: { state: GameState; today: string }) {
  return (
    <div className="panel">
      {state.children.map((c) => {
        const sum = recentSummary(state, c.id, today, 7);
        const max = Math.max(1, ...sum.perDay.map((d) => d.count));
        return (
          <div key={c.id} className="report-card">
            <div className="report-head">
              <MonsterSprite speciesId={c.monster.speciesId} size={56} mood="happy" />
              <div>
                <strong>{c.name}</strong>
                <div className="small">
                  {getSpecies(c.monster.speciesId).name} Lv.{levelFromXp(c.monster.xp)} ・ 🔥{c.stats.streak}日（最長 {c.stats.longestStreak}日）
                </div>
              </div>
            </div>
            <div className="week-chart">
              {sum.perDay.map((d) => (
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
              {CATEGORIES.map((cat) => {
                const def = categoryDef(cat);
                return (
                  <span key={cat} style={{ color: def.color }}>
                    {def.emoji} {def.categoryName} {sum[cat]}
                  </span>
                );
              })}
            </div>
            <div className="small">この7日間で {sum.total} 回 ／ 累計 {c.stats.totalCompleted} 回</div>
          </div>
        );
      })}
    </div>
  );
}

function TaskSettings({ state, act }: { state: GameState; act: Act }) {
  const [childId, setChildId] = useState(state.children[0]?.id);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('⭐');
  const [category, setCategory] = useState<TaskCategory>('self');
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  if (!childId) return null;
  const child = getChild(state, childId);
  const tasks = getAllTasks(state);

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
      <p className="small">{child.name}さんの「きょうの タスク」に だす ものを えらびます。年齢や できることに あわせて 調整してください。</p>
      {CATEGORIES.map((cat) => {
        const def = categoryDef(cat);
        return (
          <div key={cat} className="task-toggle-group">
            <h3 style={{ color: def.color }}>
              {def.emoji} {def.categoryName}（{def.name}）
            </h3>
            {tasks
              .filter((t) => t.category === cat)
              .map((t) => (
                <label key={t.id} className="toggle-row">
                  <input type="checkbox" checked={child.activeTaskIds.includes(t.id)} onChange={(e) => act((s) => setTaskActive(s, childId, t.id, e.target.checked))} />
                  <span>
                    {t.emoji} {t.title} <span className="stars">{'★'.repeat(t.difficulty)}</span>
                    {t.tip && <span className="tag">まめちしき</span>}
                  </span>
                  {t.custom && <ConfirmButton label="削除" confirmLabel="本当に削除" onConfirm={() => act((s) => removeCustomTask(s, t.id))} />}
                </label>
              ))}
          </div>
        );
      })}

      <div className="form-card">
        <h3>＋ オリジナルタスクを つくる</h3>
        <div className="row">
          <input className="input emoji-input" value={emoji} maxLength={2} onChange={(e) => setEmoji(e.target.value)} />
          <input className="input" placeholder="例：ピアノの れんしゅうを しよう" value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="row">
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryDef(c).emoji} {categoryDef(c).categoryName}
              </option>
            ))}
          </select>
          <select className="input" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value) as Difficulty)}>
            <option value={1}>★ かんたん</option>
            <option value={2}>★★ ふつう</option>
            <option value={3}>★★★ むずかしい</option>
          </select>
        </div>
        <button
          className="btn primary"
          disabled={!title.trim()}
          onClick={() => {
            if (act((s) => addCustomTask(s, { title, emoji: emoji || '⭐', category, difficulty }, [childId]))) setTitle('');
          }}
        >
          {child.name}さんに ついか
        </button>
      </div>
    </div>
  );
}

function Family({ state, act }: { state: GameState; act: Act }) {
  const [name, setName] = useState('');
  const [line, setLine] = useState('moko');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  return (
    <div className="panel">
      {state.children.map((c) => (
        <div key={c.id} className="family-row">
          <MonsterSprite speciesId={c.monster.speciesId} size={48} />
          {editing?.id === c.id ? (
            <input className="input" value={editing.name} maxLength={12} autoFocus onChange={(e) => setEditing({ id: c.id, name: e.target.value })} />
          ) : (
            <strong>{c.name}</strong>
          )}
          <div className="row">
            {editing?.id === c.id ? (
              <button
                className="btn tiny primary"
                onClick={() => {
                  if (act((s) => renameChild(s, c.id, editing.name))) setEditing(null);
                }}
              >
                保存
              </button>
            ) : (
              <button className="btn tiny ghost" onClick={() => setEditing({ id: c.id, name: c.name })}>
                なまえ変更
              </button>
            )}
            {state.children.length > 1 && <ConfirmButton label="削除" confirmLabel="データを消す" onConfirm={() => act((s) => removeChild(s, c.id))} />}
          </div>
        </div>
      ))}
      <div className="form-card">
        <h3>＋ こどもを ついか</h3>
        <input className="input" placeholder="なまえ" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} />
        <EggPicker value={line} onChange={setLine} />
        <button
          className="btn primary"
          disabled={!name.trim()}
          onClick={() => {
            if (act((s, now) => addChild(s, name, line, now))) setName('');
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
          <strong>おうちのひとの かくにんを ひつようにする</strong>
          <br />
          <span className="small">ON：こどもが「できた！」→ 保護者がOKしたら成長。OFF：すぐに成長（自己申告）。</span>
        </span>
      </label>
      <div className="form-card">
        <h3>暗証番号の変更</h3>
        <div className="row">
          <input className="input" inputMode="numeric" maxLength={4} placeholder="あたらしい4けた" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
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
  const isSetup = !state.settings.parentPin;
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState<string | null>(null);
  const [error, setError] = useState('');

  const press = (d: string) => {
    setError('');
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length < 4) return;
    setTimeout(() => {
      if (!isSetup) {
        if (next === state.settings.parentPin) onUnlock();
        else {
          setError('ちがいます');
          setPin('');
        }
      } else if (confirmPin === null) {
        setConfirmPin(next);
        setPin('');
      } else if (confirmPin === next) {
        act((s) => updateSettings(s, { parentPin: next }));
        onUnlock();
      } else {
        setError('一致しません。もう一度');
        setConfirmPin(null);
        setPin('');
      }
    }, 120);
  };

  return (
    <div className="pin-gate">
      <h2>🔒 おうちのひと メニュー</h2>
      <p className="small">{isSetup ? (confirmPin === null ? '保護者用の4けたの暗証番号を決めてください' : 'もう一度入力してください') : '暗証番号を入力してください'}</p>
      <div className="pin-dots">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      <p className="error">{error}</p>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onClick={onCancel} className="kp-sub">
          もどる
        </button>
        <button onClick={() => press('0')}>0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} className="kp-sub">
          ⌫
        </button>
      </div>
    </div>
  );
}

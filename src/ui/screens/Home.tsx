import { useState } from 'react';
import {
  CATEGORIES,
  ELEMENTS,
  ELEMENT_IDS,
  GRADUATE_LEVEL,
  STAGE_LEVELS,
  canGraduate,
  cancelCompletion,
  categoryDef,
  getAllTasks,
  getMood,
  getSpecies,
  graduate,
  levelProgress,
  submitTask,
  todayStatus,
  totalXpForLevel,
  type Child,
  type GameState,
  type Mood,
} from '../../core';
import type { Act } from '../useGame';
import { MonsterSprite } from '../components/MonsterSprite';
import { Bar, EggPicker, Modal } from '../components/common';

const LINES_BY_MOOD: Record<Mood, string[]> = {
  happy: ['きょうも がんばってるね！', 'いっしょだと たのしいな♪', 'もっと できるかな？'],
  normal: ['きょうは なにする？', 'おはよう！ いっしょに がんばろう', 'できたら おしえてね'],
  lonely: ['さみしかったよ…', 'また いっしょに がんばろう？', 'まってたよ…！'],
};

export function Home({ state, child, today, act }: { state: GameState; child: Child; today: string; act: Act }) {
  const [graduating, setGraduating] = useState(false);
  const m = child.monster;
  const sp = getSpecies(m.speciesId);
  const prog = levelProgress(m.xp);
  const mood = getMood(child, today);
  const line = LINES_BY_MOOD[mood][(today.charCodeAt(9) + child.stats.totalCompleted) % 3];
  const status = todayStatus(state, child.id, today);
  const tasks = getAllTasks(state).filter((t) => child.activeTaskIds.includes(t.id));
  const doneCount = tasks.filter((t) => status.get(t.id) === 'approved').length;
  const pendingCount = tasks.filter((t) => status.get(t.id) === 'pending').length;
  const totalEl = ELEMENT_IDS.reduce((s, e) => s + m.elements[e], 0);

  const nextHint =
    sp.stage === 'egg'
      ? `Lv${STAGE_LEVELS.baby} で うまれるよ`
      : sp.stage === 'baby'
        ? `Lv${STAGE_LEVELS.child} で しんか するかも…？`
        : sp.stage === 'child'
          ? `Lv${STAGE_LEVELS.adult} で しんか！ そだてかたで すがたが かわるよ`
          : prog.level < GRADUATE_LEVEL
            ? `Lv${GRADUATE_LEVEL} で たびだちの とき`
            : 'たびだちの じゅんびが できたよ';

  const pendingIdFor = (taskId: string) =>
    state.completions.find((c) => c.childId === child.id && c.date === today && c.taskId === taskId && c.status === 'pending')?.id;

  return (
    <div className="home">
      <section className={`monster-card mood-${mood}`}>
        <div className="streak">
          🔥 {child.stats.streak}にち れんぞく
        </div>
        <div className="speech">{line}</div>
        <MonsterSprite
          speciesId={m.speciesId}
          size={190}
          mood={mood}
          animate
          hatchProgress={sp.stage === 'egg' ? m.xp / totalXpForLevel(STAGE_LEVELS.baby) : 0}
        />
        <div className="monster-name">
          {sp.name} <span className="lv">Lv.{prog.level}</span>
        </div>
        <div className="xp-row">
          <Bar value={prog.current} max={prog.needed || 1} color="linear-gradient(90deg,#ffb347,#ff7a45)" height={14} />
          <span className="xp-text">{prog.isMax ? 'MAX' : `あと ${prog.needed - prog.current}`}</span>
        </div>
        <div className="elements">
          {ELEMENT_IDS.map((e) => (
            <div key={e} className="element-row">
              <span className="el-label">
                {ELEMENTS[e].emoji} {ELEMENTS[e].name}
              </span>
              <Bar value={m.elements[e]} max={Math.max(totalEl, 1)} color={ELEMENTS[e].color} height={8} />
              <span className="el-num">{m.elements[e]}</span>
            </div>
          ))}
        </div>
        <p className="hint">{nextHint}</p>
        {canGraduate(child) && (
          <button className="btn primary" onClick={() => setGraduating(true)}>
            🌈 たびだちの とき
          </button>
        )}
      </section>

      <section className="tasks">
        <div className="tasks-head">
          <h2>きょうの タスク</h2>
          <span className="count">
            {doneCount}/{tasks.length} できた{pendingCount > 0 && ` ・ ${pendingCount} まってる`}
          </span>
        </div>
        {tasks.length === 0 && <p className="empty">おうちのひとに タスクを えらんで もらおう</p>}
        {CATEGORIES.map((cat) => {
          const list = tasks.filter((t) => t.category === cat);
          if (!list.length) return null;
          const def = categoryDef(cat);
          return (
            <div key={cat} className="task-group">
              <h3 style={{ color: def.color }}>
                {def.emoji} {def.categoryName}
              </h3>
              {list.map((t) => {
                const st = status.get(t.id);
                return (
                  <div key={t.id} className={`task ${st ?? 'todo'}`} style={{ borderColor: def.color }}>
                    <span className="task-emoji">{t.emoji}</span>
                    <span className="task-title">
                      {t.title}
                      <span className="stars">{'★'.repeat(t.difficulty)}</span>
                    </span>
                    {st === 'approved' ? (
                      <span className="done-mark">✅</span>
                    ) : st === 'pending' ? (
                      <button
                        className="btn small ghost"
                        onClick={() => {
                          const id = pendingIdFor(t.id);
                          if (id) act((s) => cancelCompletion(s, id));
                        }}
                        title="とりけす"
                      >
                        まってるよ⏳
                      </button>
                    ) : (
                      <button className="btn small primary" style={{ background: def.color }} onClick={() => act((s, now) => submitTask(s, child.id, t.id, now))}>
                        できた！
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
        {pendingCount > 0 && <p className="small center">⏳ は おうちのひとに みてもらうと せいちょう するよ</p>}
      </section>

      {graduating && (
        <GraduateModal
          child={child}
          onCancel={() => setGraduating(false)}
          onConfirm={(lineId) => {
            act((s, now) => graduate(s, child.id, lineId, now));
            setGraduating(false);
          }}
        />
      )}
    </div>
  );
}

function GraduateModal({ child, onCancel, onConfirm }: { child: Child; onCancel: () => void; onConfirm: (lineId: string) => void }) {
  const [line, setLine] = useState(child.monster.lineId);
  const sp = getSpecies(child.monster.speciesId);
  return (
    <Modal onClose={onCancel}>
      <div className="celebrate">
        <MonsterSprite speciesId={sp.id} size={140} mood="happy" animate />
        <h2>{sp.name}が たびだちたいみたい</h2>
        <p className="small">
          たびだった なかまは ずかんに のこるよ。
          <br />
          かわりに あたらしい たまごが やってくる！
        </p>
        <h3>つぎの たまごを えらぼう</h3>
        <EggPicker value={line} onChange={setLine} />
        <div className="row">
          <button className="btn ghost" onClick={onCancel}>
            まだ いっしょに いる
          </button>
          <button className="btn primary" onClick={() => onConfirm(line)}>
            いってらっしゃい！
          </button>
        </div>
      </div>
    </Modal>
  );
}

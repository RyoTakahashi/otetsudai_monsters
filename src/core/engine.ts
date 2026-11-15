import { CATEGORY_TO_ELEMENT } from './elements';
import { daysBetween, toDateKey } from './date';
import {
  GRADUATE_LEVEL,
  STAGE_ORDER,
  decideBranch,
  elementPoints,
  levelFromXp,
  stageForLevel,
  taskXp,
} from './progression';
import { findSpecies, getSpecies } from './species';
import { DEFAULT_TASKS, STARTER_TASK_IDS } from './tasks';
import type {
  Child,
  Completion,
  CompletionStatus,
  GameEvent,
  GameState,
  MonsterInstance,
  Settings,
  TaskDef,
} from './types';

// ===== ゲームエンジン =====
// すべて純粋関数：(state, 入力, now) => 新しい state
// UI は返ってきた state を保存・描画するだけ。

export const STATE_VERSION = 1;

export class GameError extends Error {}

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${idCounter.toString(36)}`;
}

export function createInitialState(): GameState {
  return {
    version: STATE_VERSION,
    children: [],
    customTasks: [],
    completions: [],
    settings: { requireApproval: true },
  };
}

// ---------- 参照系 ----------

export function getAllTasks(state: GameState): TaskDef[] {
  return [...DEFAULT_TASKS, ...state.customTasks];
}

export function getTask(state: GameState, taskId: string): TaskDef | undefined {
  return getAllTasks(state).find((t) => t.id === taskId);
}

export function getChild(state: GameState, childId: string): Child {
  const c = state.children.find((x) => x.id === childId);
  if (!c) throw new GameError('child not found');
  return c;
}

export function monsterLevel(m: MonsterInstance): number {
  return levelFromXp(m.xp);
}

/** その日の各タスクの状態。却下だけの場合は未実施扱い（やり直せる）。 */
export function todayStatus(state: GameState, childId: string, date: string): Map<string, CompletionStatus> {
  const rank: Record<CompletionStatus, number> = { approved: 3, pending: 2, rejected: 1 };
  const map = new Map<string, CompletionStatus>();
  for (const c of state.completions) {
    if (c.childId !== childId || c.date !== date) continue;
    const prev = map.get(c.taskId);
    if (!prev || rank[c.status] > rank[prev]) map.set(c.taskId, c.status);
  }
  return map;
}

export function pendingCompletions(state: GameState): Completion[] {
  return state.completions.filter((c) => c.status === 'pending');
}

export function canGraduate(child: Child): boolean {
  const sp = getSpecies(child.monster.speciesId);
  return sp.stage === 'adult' && monsterLevel(child.monster) >= GRADUATE_LEVEL;
}

export type Mood = 'happy' | 'normal' | 'lonely';

/** 気分。罰は与えず「さみしそう」程度にとどめる（子ども向けのやさしい設計）。 */
export function getMood(child: Child, today: string): Mood {
  const last = child.stats.lastActiveDate;
  if (!last) return 'normal';
  const d = daysBetween(last, today);
  if (d <= 0) return 'happy';
  if (d === 1) return 'normal';
  return 'lonely';
}

/** 家族みんなのエコ回数 */
export function familyEcoCount(state: GameState): number {
  return state.children.reduce((s, c) => s + c.stats.byCategory.eco, 0);
}

// ---------- 更新系 ----------

function updateChild(state: GameState, childId: string, fn: (c: Child) => Child): GameState {
  let found = false;
  const children = state.children.map((c) => {
    if (c.id !== childId) return c;
    found = true;
    return fn(c);
  });
  if (!found) throw new GameError('child not found');
  return { ...state, children };
}

function newMonster(lineId: string, now: Date): MonsterInstance {
  return {
    uid: makeId('mon'),
    lineId,
    speciesId: findSpecies(lineId, 'egg').id,
    xp: 0,
    elements: { courage: 0, kindness: 0, nature: 0 },
    bornAt: now.toISOString(),
  };
}

export function addChild(state: GameState, name: string, lineId: string, now: Date): GameState {
  const trimmed = name.trim();
  if (!trimmed) throw new GameError('なまえを いれてね');
  const monster = newMonster(lineId, now);
  const child: Child = {
    id: makeId('child'),
    name: trimmed,
    createdAt: now.toISOString(),
    activeTaskIds: [...STARTER_TASK_IDS],
    monster,
    seenSpeciesIds: [monster.speciesId],
    graduated: [],
    tipTaskIds: [],
    stats: {
      totalCompleted: 0,
      byCategory: { self: 0, help: 0, eco: 0 },
      streak: 0,
      longestStreak: 0,
    },
    unseenEvents: [],
  };
  return { ...state, children: [...state.children, child] };
}

export function removeChild(state: GameState, childId: string): GameState {
  return {
    ...state,
    children: state.children.filter((c) => c.id !== childId),
    completions: state.completions.filter((c) => c.childId !== childId),
  };
}

export function renameChild(state: GameState, childId: string, name: string): GameState {
  const trimmed = name.trim();
  if (!trimmed) throw new GameError('なまえを いれてね');
  return updateChild(state, childId, (c) => ({ ...c, name: trimmed }));
}

/** 子どもが「できた！」を押す */
export function submitTask(state: GameState, childId: string, taskId: string, now: Date): GameState {
  const child = getChild(state, childId);
  if (!child.activeTaskIds.includes(taskId)) throw new GameError('このタスクは いまは できません');
  if (!getTask(state, taskId)) throw new GameError('タスクが みつかりません');
  const date = toDateKey(now);
  const status = todayStatus(state, childId, date).get(taskId);
  if (status === 'pending' || status === 'approved') throw new GameError('きょうは もう やったよ');

  const completion: Completion = {
    id: makeId('cmp'),
    childId,
    taskId,
    date,
    status: 'pending',
    createdAt: now.toISOString(),
  };
  const next = { ...state, completions: [...state.completions, completion] };
  return state.settings.requireApproval ? next : approveCompletion(next, completion.id, now);
}

/** 子どもが「やっぱりまだ」で取り消す（承認待ちのみ） */
export function cancelCompletion(state: GameState, completionId: string): GameState {
  const c = state.completions.find((x) => x.id === completionId);
  if (!c || c.status !== 'pending') throw new GameError('とりけせません');
  return { ...state, completions: state.completions.filter((x) => x.id !== completionId) };
}

/** 保護者が承認 → 報酬付与・成長・進化 */
export function approveCompletion(state: GameState, completionId: string, now: Date): GameState {
  const completion = state.completions.find((x) => x.id === completionId);
  if (!completion || completion.status !== 'pending') throw new GameError('しょうにんできません');
  const task = getTask(state, completion.taskId);
  if (!task) throw new GameError('タスクが みつかりません');

  const element = CATEGORY_TO_ELEMENT[task.category];
  let reward: Completion['reward'];

  const next = updateChild(state, completion.childId, (child) => {
    const stats = updateStreak(child.stats, completion.date);
    stats.totalCompleted += 1;
    stats.byCategory = { ...stats.byCategory, [task.category]: stats.byCategory[task.category] + 1 };

    const xp = taskXp(task.difficulty, stats.streak);
    const pts = elementPoints(task.difficulty);
    reward = { xp, element, elementPoints: pts };

    const events: GameEvent[] = [{ type: 'reward', taskId: task.id, xp, element }];
    const grown = growMonster(
      { ...child.monster, elements: { ...child.monster.elements, [element]: child.monster.elements[element] + pts } },
      xp,
      events,
    );

    let tipTaskIds = child.tipTaskIds;
    if (task.tip && !tipTaskIds.includes(task.id)) {
      tipTaskIds = [...tipTaskIds, task.id];
      events.push({ type: 'tip', taskId: task.id });
    }

    const seen = new Set(child.seenSpeciesIds);
    seen.add(grown.speciesId);

    return {
      ...child,
      stats,
      monster: grown,
      tipTaskIds,
      seenSpeciesIds: [...seen],
      unseenEvents: [...child.unseenEvents, ...events],
    };
  });

  return {
    ...next,
    completions: next.completions.map((c) =>
      c.id === completionId ? { ...c, status: 'approved' as const, resolvedAt: now.toISOString(), reward } : c,
    ),
  };
}

/** 保護者が「もういちど」→ やり直せる */
export function rejectCompletion(state: GameState, completionId: string, now: Date): GameState {
  const completion = state.completions.find((x) => x.id === completionId);
  if (!completion || completion.status !== 'pending') throw new GameError('きゃっかできません');
  const next = updateChild(state, completion.childId, (c) => ({
    ...c,
    unseenEvents: [...c.unseenEvents, { type: 'rejected', taskId: completion.taskId }],
  }));
  return {
    ...next,
    completions: next.completions.map((c) =>
      c.id === completionId ? { ...c, status: 'rejected' as const, resolvedAt: now.toISOString() } : c,
    ),
  };
}

function updateStreak(prev: Child['stats'], date: string): Child['stats'] {
  const stats = { ...prev };
  const last = stats.lastActiveDate;
  if (!last) {
    stats.streak = 1;
    stats.lastActiveDate = date;
  } else {
    const d = daysBetween(last, date);
    if (d === 1) stats.streak += 1;
    else if (d > 1) stats.streak = 1;
    // d <= 0（同じ日 or 過去日の承認）は据え置き
    if (d > 0) stats.lastActiveDate = date;
  }
  stats.longestStreak = Math.max(stats.longestStreak, stats.streak);
  return stats;
}

/** XPを加算し、段階をまたいだら孵化/進化イベントを発行 */
function growMonster(m: MonsterInstance, xp: number, events: GameEvent[]): MonsterInstance {
  const beforeLevel = levelFromXp(m.xp);
  const afterXp = m.xp + xp;
  const afterLevel = levelFromXp(afterXp);
  if (afterLevel > beforeLevel) events.push({ type: 'levelUp', level: afterLevel });

  let speciesId = m.speciesId;
  const currentStage = getSpecies(speciesId).stage;
  const targetStage = stageForLevel(afterLevel);
  const from = STAGE_ORDER.indexOf(currentStage);
  const to = STAGE_ORDER.indexOf(targetStage);
  for (let i = from + 1; i <= to; i++) {
    const stage = STAGE_ORDER[i];
    const nextSp = findSpecies(m.lineId, stage, stage === 'adult' ? decideBranch(m.elements) : undefined);
    events.push(
      stage === 'baby'
        ? { type: 'hatch', speciesId: nextSp.id }
        : { type: 'evolve', fromSpeciesId: speciesId, toSpeciesId: nextSp.id },
    );
    speciesId = nextSp.id;
  }
  return { ...m, xp: afterXp, speciesId };
}

/** おとなになったモンスターを旅立たせ、新しいたまごを迎える */
export function graduate(state: GameState, childId: string, newLineId: string, now: Date): GameState {
  return updateChild(state, childId, (child) => {
    if (!canGraduate(child)) throw new GameError('まだ たびだちは できないよ');
    const monster = newMonster(newLineId, now);
    const seen = new Set(child.seenSpeciesIds);
    seen.add(monster.speciesId);
    return {
      ...child,
      graduated: [
        ...child.graduated,
        { speciesId: child.monster.speciesId, level: monsterLevel(child.monster), graduatedAt: now.toISOString() },
      ],
      monster,
      seenSpeciesIds: [...seen],
    };
  });
}

export function consumeEvents(state: GameState, childId: string): GameState {
  return updateChild(state, childId, (c) => (c.unseenEvents.length ? { ...c, unseenEvents: [] } : c));
}

export function setTaskActive(state: GameState, childId: string, taskId: string, active: boolean): GameState {
  return updateChild(state, childId, (c) => {
    const has = c.activeTaskIds.includes(taskId);
    if (active === has) return c;
    return {
      ...c,
      activeTaskIds: active ? [...c.activeTaskIds, taskId] : c.activeTaskIds.filter((id) => id !== taskId),
    };
  });
}

export function addCustomTask(
  state: GameState,
  def: Omit<TaskDef, 'id' | 'custom'>,
  activateForChildIds: string[] = [],
): GameState {
  if (!def.title.trim()) throw new GameError('タスクのなまえを いれてください');
  const task: TaskDef = { ...def, title: def.title.trim(), id: makeId('task'), custom: true };
  let next: GameState = { ...state, customTasks: [...state.customTasks, task] };
  for (const id of activateForChildIds) next = setTaskActive(next, id, task.id, true);
  return next;
}

export function removeCustomTask(state: GameState, taskId: string): GameState {
  return {
    ...state,
    customTasks: state.customTasks.filter((t) => t.id !== taskId),
    children: state.children.map((c) => ({ ...c, activeTaskIds: c.activeTaskIds.filter((id) => id !== taskId) })),
    // 承認待ちは消す（履歴=承認済みは残す）
    completions: state.completions.filter((c) => !(c.taskId === taskId && c.status === 'pending')),
  };
}

export function updateSettings(state: GameState, patch: Partial<Settings>): GameState {
  return { ...state, settings: { ...state.settings, ...patch } };
}

/** 過去 n 日分の承認済み件数（保護者向けサマリー） */
export function recentSummary(state: GameState, childId: string, today: string, days = 7) {
  const result = { self: 0, help: 0, eco: 0, total: 0, perDay: [] as { date: string; count: number }[] };
  const counts = new Map<string, number>();
  for (const c of state.completions) {
    if (c.childId !== childId || c.status !== 'approved') continue;
    const d = daysBetween(c.date, today);
    if (d < 0 || d >= days) continue;
    const task = getTask(state, c.taskId);
    if (task) result[task.category] += 1;
    result.total += 1;
    counts.set(c.date, (counts.get(c.date) ?? 0) + 1);
  }
  for (let i = days - 1; i >= 0; i--) {
    const [y, m, d] = today.split('-').map(Number);
    const date = toDateKey(new Date(y, m - 1, d - i));
    result.perDay.push({ date, count: counts.get(date) ?? 0 });
  }
  return result;
}

/** 承認済みの行動が、どの SDGs 目標に何回つながったか（保護者向け） */
export function sdgSummary(state: GameState, childId: string): { id: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const c of state.completions) {
    if (c.childId !== childId || c.status !== 'approved') continue;
    for (const id of getTask(state, c.taskId)?.sdgs ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id - b.id);
}

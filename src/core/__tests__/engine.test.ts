import { describe, expect, it } from 'vitest';
import {
  addChild,
  addCustomTask,
  approveCompletion,
  canGraduate,
  createInitialState,
  decideBranch,
  deserialize,
  getMood,
  getSpecies,
  graduate,
  levelFromXp,
  rejectCompletion,
  serialize,
  setTaskActive,
  submitTask,
  todayStatus,
  totalXpForLevel,
  updateSettings,
  type GameState,
} from '../index';

const day = (n: number) => new Date(2026, 0, 1 + n, 18, 0, 0);

function setup(requireApproval = true) {
  let s = createInitialState();
  s = updateSettings(s, { requireApproval });
  s = addChild(s, 'たろう', 'moko', day(0));
  return { s, childId: s.children[0].id };
}

function doTask(s: GameState, childId: string, taskId: string, now: Date) {
  s = submitTask(s, childId, taskId, now);
  const pending = s.completions.find((c) => c.status === 'pending' && c.taskId === taskId);
  return pending ? approveCompletion(s, pending.id, now) : s;
}

describe('progression', () => {
  it('level curve', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(19)).toBe(1);
    expect(levelFromXp(20)).toBe(2);
    expect(totalXpForLevel(3)).toBe(50);
    expect(levelFromXp(totalXpForLevel(15))).toBe(15);
  });

  it('branch decision', () => {
    expect(decideBranch({ courage: 10, kindness: 2, nature: 3 })).toBe('courage');
    expect(decideBranch({ courage: 1, kindness: 2, nature: 9 })).toBe('nature');
    expect(decideBranch({ courage: 10, kindness: 10, nature: 10 })).toBe('balance');
    expect(decideBranch({ courage: 10, kindness: 10, nature: 0 })).toBe('courage');
  });
});

describe('task flow', () => {
  it('requires approval before reward', () => {
    let { s, childId } = setup(true);
    s = submitTask(s, childId, 'brush_teeth', day(0));
    expect(s.children[0].monster.xp).toBe(0);
    expect(todayStatus(s, childId, '2026-01-01').get('brush_teeth')).toBe('pending');
    s = approveCompletion(s, s.completions[0].id, day(0));
    expect(s.children[0].monster.xp).toBe(10);
    expect(s.children[0].monster.elements.courage).toBe(1);
    expect(s.children[0].stats.streak).toBe(1);
    expect(todayStatus(s, childId, '2026-01-01').get('brush_teeth')).toBe('approved');
  });

  it('cannot do the same task twice a day, but can after rejection', () => {
    let { s, childId } = setup(true);
    s = submitTask(s, childId, 'brush_teeth', day(0));
    expect(() => submitTask(s, childId, 'brush_teeth', day(0))).toThrow();
    s = rejectCompletion(s, s.completions[0].id, day(0));
    expect(s.children[0].unseenEvents.some((e) => e.type === 'rejected')).toBe(true);
    s = submitTask(s, childId, 'brush_teeth', day(0));
    expect(s.completions).toHaveLength(2);
    // 翌日はまたできる
    s = approveCompletion(s, s.completions[1].id, day(0));
    expect(() => submitTask(s, childId, 'brush_teeth', day(1))).not.toThrow();
  });

  it('auto approves when approval is off', () => {
    let { s, childId } = setup(false);
    s = submitTask(s, childId, 'finish_meal', day(0));
    expect(s.completions[0].status).toBe('approved');
    expect(s.children[0].monster.elements.nature).toBe(2);
    expect(s.children[0].tipTaskIds).toContain('finish_meal');
  });

  it('rejects inactive tasks', () => {
    let { s, childId } = setup(false);
    expect(() => submitTask(s, childId, 'bath_clean', day(0))).toThrow();
    s = setTaskActive(s, childId, 'bath_clean', true);
    expect(() => submitTask(s, childId, 'bath_clean', day(0))).not.toThrow();
  });

  it('custom tasks', () => {
    let { s, childId } = setup(false);
    s = addCustomTask(s, { title: 'ピアノの れんしゅう', emoji: '🎹', category: 'self', difficulty: 3 }, [childId]);
    const id = s.customTasks[0].id;
    s = submitTask(s, childId, id, day(0));
    expect(s.children[0].monster.xp).toBe(30);
  });
});

describe('streak & mood', () => {
  it('streak counts consecutive days and resets', () => {
    let { s, childId } = setup(false);
    s = doTask(s, childId, 'brush_teeth', day(0));
    s = doTask(s, childId, 'shoes', day(0));
    s = doTask(s, childId, 'brush_teeth', day(1));
    s = doTask(s, childId, 'brush_teeth', day(2));
    expect(s.children[0].stats.streak).toBe(3);
    // streak 3 → 1.1倍
    s = doTask(s, childId, 'shoes', day(2));
    expect(s.completions.at(-1)!.reward!.xp).toBe(11);
    s = doTask(s, childId, 'brush_teeth', day(5));
    expect(s.children[0].stats.streak).toBe(1);
    expect(s.children[0].stats.longestStreak).toBe(3);
  });

  it('mood', () => {
    let { s, childId } = setup(false);
    expect(getMood(s.children[0], '2026-01-01')).toBe('normal');
    s = doTask(s, childId, 'brush_teeth', day(0));
    expect(getMood(s.children[0], '2026-01-01')).toBe('happy');
    expect(getMood(s.children[0], '2026-01-02')).toBe('normal');
    expect(getMood(s.children[0], '2026-01-04')).toBe('lonely');
  });
});

describe('evolution', () => {
  it('hatches, evolves and branches by dominant element; then graduates', () => {
    let { s, childId } = setup(false);
    const ecoTasks = ['lights_off', 'finish_meal', 'save_water', 'sort_trash', 'my_bag', 'reuse_paper', 'clothes_temp', 'pick_litter'];
    for (const t of ecoTasks) s = setTaskActive(s, childId, t, true);

    let d = 0;
    while (getSpecies(s.children[0].monster.speciesId).stage !== 'adult') {
      for (const t of ecoTasks) s = doTask(s, childId, t, day(d));
      s = doTask(s, childId, 'brush_teeth', day(d));
      d++;
      if (d > 60) throw new Error('never evolved');
    }
    const c = s.children[0];
    expect(c.monster.speciesId).toBe('moko_nature');
    const types = c.unseenEvents.map((e) => e.type);
    expect(types).toContain('hatch');
    expect(types.filter((t) => t === 'evolve')).toHaveLength(2);
    expect(c.seenSpeciesIds).toEqual(expect.arrayContaining(['moko_egg', 'moko_baby', 'moko_child', 'moko_nature']));

    expect(canGraduate(c)).toBe(false);
    expect(() => graduate(s, childId, 'picho', day(d))).toThrow();
    while (!canGraduate(s.children[0])) {
      for (const t of ecoTasks) s = doTask(s, childId, t, day(d));
      d++;
    }
    s = graduate(s, childId, 'picho', day(d));
    expect(s.children[0].monster.speciesId).toBe('picho_egg');
    expect(s.children[0].monster.xp).toBe(0);
    expect(s.children[0].graduated[0].speciesId).toBe('moko_nature');
  });
});

describe('storage', () => {
  it('round trips and survives garbage', () => {
    const { s } = setup();
    expect(deserialize(serialize(s))).toEqual(s);
    expect(deserialize('not json').children).toEqual([]);
    expect(deserialize(null).children).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_TASKS, SDGS, addChild, createInitialState, sdgSummary, submitTask, updateSettings } from '../index';

describe('content data', () => {
  it('task ids are unique', () => {
    expect(new Set(DEFAULT_TASKS.map((t) => t.id)).size).toBe(DEFAULT_TASKS.length);
  });
  it('every tip card has a parent side', () => {
    for (const t of DEFAULT_TASKS.filter((x) => x.tip)) {
      expect(t.parentNote, t.id).toBeTruthy();
      expect(t.talkPrompt, t.id).toBeTruthy();
    }
  });
  it('SDG ids are valid', () => {
    expect(SDGS).toHaveLength(17);
    for (const t of DEFAULT_TASKS) for (const id of t.sdgs ?? []) expect(id).toBeGreaterThanOrEqual(1), expect(id).toBeLessThanOrEqual(17);
  });
});

describe('sdgSummary', () => {
  it('counts only approved completions', () => {
    let s = updateSettings(createInitialState(), { requireApproval: false });
    s = addChild(s, 'a', 'moko', new Date(2026, 0, 1));
    const id = s.children[0].id;
    s = submitTask(s, id, 'lights_off', new Date(2026, 0, 1)); // 7, 13
    s = submitTask(s, id, 'save_water', new Date(2026, 0, 1)); // 6
    s = submitTask(s, id, 'lights_off', new Date(2026, 0, 2));
    s = updateSettings(s, { requireApproval: true });
    s = submitTask(s, id, 'save_water', new Date(2026, 0, 2)); // pending → 数えない
    expect(sdgSummary(s, id)).toEqual([
      { id: 7, count: 2 },
      { id: 13, count: 2 },
      { id: 6, count: 1 },
    ]);
  });
});

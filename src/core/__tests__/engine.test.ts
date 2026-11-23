import { describe, expect, it } from 'vitest';
import {
  ACTIONS,
  ENCOUNTER_POINTS,
  IKIKAWARI_THRESHOLDS,
  actionStatus,
  addChild,
  approveCompletion,
  careFor,
  characterForAction,
  createInitialState,
  deserialize,
  footprint,
  getAction,
  giveGift,
  periodKey,
  recordAction,
  rejectCompletion,
  serialize,
  setActionHidden,
  setParty,
  starterCharacterId,
  updateSettings,
  weekSummary,
  type GameState,
} from '../index';

// 2026-01-05 は月曜日
const day = (n: number) => new Date(2026, 0, 5 + n, 18, 0, 0);

function setup(age = 5) {
  let s = createInitialState();
  s = addChild(s, 'はな', age, 'water_energy', day(0));
  return { s, id: s.children[0].id };
}
const child = (s: GameState) => s.children[0];

describe('content', () => {
  it('38 sheet actions + app-only, every action has a character and weight', () => {
    expect(ACTIONS.filter((a) => !a.appOnly)).toHaveLength(38);
    expect(ACTIONS.find((a) => a.id === 'X01')?.domain).toBe('family');
    for (const a of ACTIONS) {
      expect(a.weight).toBeGreaterThan(0);
      expect(characterForAction(a.id).name).toBeTruthy();
    }
  });
  it('numbers in parent notes always come with a source', () => {
    for (const a of ACTIONS) if (/\d/.test(a.card.parent)) expect(a.card.sources.length, a.id).toBeGreaterThan(0);
  });
  it('period keys', () => {
    expect(periodKey('daily', '2026-01-07')).toBe('2026-01-07');
    expect(periodKey('weekly', '2026-01-11')).toBe('w2026-01-05');
    expect(periodKey('monthly', '2026-01-31')).toBe('m2026-01');
    expect(periodKey('once', '2026-01-31')).toBe('once');
  });
});

describe('start', () => {
  it('starts with one companion in the party, self-report by default', () => {
    const { s } = setup();
    expect(child(s).companions).toHaveLength(1);
    expect(child(s).party).toEqual([starterCharacterId('water_energy', 5)]);
    expect(child(s).unseenEvents[0]).toMatchObject({ type: 'encounter', joinedParty: true });
    expect(s.settings.requireApproval).toBe(false);
  });
});

describe('recording', () => {
  it('self-report applies immediately; party member stat grows by weight', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    s = recordAction(s, id, 'A02', 0, day(0));
    const comp = child(s).companions.find((c) => c.characterId === starter)!;
    expect(comp.stats.eat).toBe(3);
    expect(comp.affection).toBe(1);
  });

  it('each frequency can be recorded once per period', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A06', 0, day(0));
    expect(() => recordAction(s, id, 'A06', 0, day(0))).toThrow();
    expect(() => recordAction(s, id, 'A06', 0, day(1))).not.toThrow();

    s = recordAction(s, id, 'A02', 0, day(0));
    expect(() => recordAction(s, id, 'A02', 0, day(6))).toThrow();
    expect(() => recordAction(s, id, 'A02', 0, day(7))).not.toThrow();

    s = recordAction(s, id, 'A09', 0, day(0));
    expect(actionStatus(s, id, 'A09', '2027-01-01')).toBe('done');
  });

  it('age filter and hidden actions', () => {
    let { s, id } = setup(3);
    expect(() => recordAction(s, id, 'A10', 0, day(0))).toThrow();
    s = setActionHidden(s, id, 'A06', true);
    expect(() => recordAction(s, id, 'A06', 0, day(0))).toThrow();
  });

  it('approval mode: pending until approved; rejection lets the child retry', () => {
    let { s, id } = setup();
    s = updateSettings(s, { requireApproval: true });
    s = recordAction(s, id, 'A07', 0, day(0));
    expect(actionStatus(s, id, 'A07', '2026-01-05')).toBe('pending');
    expect(child(s).companions[0].stats.water_energy).toBe(0);
    s = rejectCompletion(s, s.completions[0].id, day(0));
    expect(actionStatus(s, id, 'A07', '2026-01-05')).toBe('available');
    s = recordAction(s, id, 'A07', 0, day(0));
    s = approveCompletion(s, s.completions[1].id, day(0));
    expect(child(s).companions[0].stats.water_energy).toBe(1);
  });
});

describe('encounter & party', () => {
  it('meets after enough points; auto-joins until party is full', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A32', 0, day(0));
    s = recordAction(s, id, 'A32', 0, day(1));
    expect(child(s).encounterProgress.A32).toBe(2);
    expect(child(s).unseenEvents.some((e) => e.type === 'clue')).toBe(true);
    s = recordAction(s, id, 'A32', 0, day(2));
    expect(child(s).party).toContain('c_A32');
    expect(getAction('A17').weight).toBeGreaterThanOrEqual(ENCOUNTER_POINTS);
    s = recordAction(s, id, 'A17', 0, day(2));
    expect(child(s).party).toHaveLength(3);
    s = recordAction(s, id, 'A02', 0, day(2));
    expect(child(s).companions).toHaveLength(4);
    expect(child(s).party).toHaveLength(3);
    expect(child(s).unseenEvents.at(-1)).toMatchObject({ type: 'encounter', characterId: 'c_A02', joinedParty: false });
  });

  it('only party members grow; others grow affection through care', () => {
    let { s, id } = setup();
    for (const a of ['A17', 'A02', 'A24']) s = recordAction(s, id, a, 0, day(0));
    const outside = child(s).companions.find((c) => !child(s).party.includes(c.characterId))!;
    const before = outside.stats.eat;
    s = recordAction(s, id, 'A05', 0, day(0));
    expect(child(s).companions.find((c) => c.characterId === outside.characterId)!.stats.eat).toBe(before);

    s = careFor(s, id, outside.characterId, day(0));
    expect(child(s).companions.find((c) => c.characterId === outside.characterId)!.affection).toBe(2);
    expect(() => careFor(s, id, outside.characterId, day(0))).toThrow();
    expect(() => careFor(s, id, outside.characterId, day(1))).not.toThrow();
  });

  it('gift: any gift works, favorite gives more', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    const fav = getAction(starter.slice(2)).character.favorite;
    const other = fav === 'berry' ? 'leaf' : 'berry';
    s = giveGift(s, id, starter, other);
    expect(child(s).companions[0].affection).toBe(1);
    s = giveGift(s, id, starter, fav);
    expect(child(s).companions[0].affection).toBe(4);
  });

  it('setParty validates', () => {
    let { s, id } = setup();
    expect(() => setParty(s, id, [])).toThrow();
    expect(() => setParty(s, id, ['c_A01'])).toThrow();
    s = recordAction(s, id, 'A17', 0, day(0));
    s = setParty(s, id, ['c_A17']);
    expect(child(s).party).toEqual(['c_A17']);
  });
});

describe('ikikawari', () => {
  it('fires at each threshold for party members and drops kakera', () => {
    let { s, id } = setup();
    let d = 0;
    while (child(s).companions[0].stats.water_energy < IKIKAWARI_THRESHOLDS[2]) {
      s = recordAction(s, id, 'A06', 0, day(d));
      s = recordAction(s, id, 'A07', 0, day(d));
      d++;
    }
    const events = child(s).unseenEvents.filter((e) => e.type === 'ikikawari');
    const starterStages = events.flatMap((e) => (e.type === 'ikikawari' && e.characterId === child(s).party[0] ? [e.stage] : []));
    expect(starterStages).toEqual([1, 2, 3]);
    expect(child(s).companions[0].stages.water_energy).toBe(3);
    expect(child(s).kakera.water_energy).toBe(events.length);
  });
});

describe('summaries', () => {
  it('this week and footprint', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A06', 0, day(0));
    s = recordAction(s, id, 'A02', 0, day(1));
    s = recordAction(s, id, 'A06', 0, day(7));
    const w = weekSummary(s, id, '2026-01-08');
    expect(w.total).toBe(2);
    expect(w.byDomain.water_energy).toBe(1);
    expect(w.days[0]).toEqual({ date: '2026-01-05', count: 1 });
    expect(footprint(s, id)).toMatchObject({ water_energy: 2, eat: 3 });
  });

  it('storage round trip; v1 data is discarded', () => {
    const { s } = setup();
    expect(deserialize(serialize(s))).toEqual(s);
    expect(deserialize(JSON.stringify({ version: 1, children: [{}], completions: [], settings: {} })).children).toEqual([]);
  });
});

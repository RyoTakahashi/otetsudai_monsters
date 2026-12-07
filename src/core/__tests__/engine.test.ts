import { describe, expect, it } from 'vitest';
import {
  ACTIONS,
  ENCOUNTER_POINTS,
  IKIKAWARI_THRESHOLDS,
  actionStatus,
  addChild,
  approveCompletion,
  addPlayTime,
  placeKakera,
  removeSumikaItem,
  travelers,
  tryGift,
  giftHints,
  quizFor,
  finishQuiz,
  quizTitle,
  TROUBLE_DRAMA,
  bondsOf,
  familyProgress,
  giveKakera,
  setFamilyPromise,
  weekHighlights,
  PAIR_BOND,
  KAKERA_PER_DAY,
  careFor,
  characterForAction,
  claimDaily,
  consumeEvents,
  goodnight,
  isAsleep,
  isOverLimit,
  seasonOf,
  wakeUp,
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
    expect(ACTIONS.filter((a) => !a.appOnly && a.category === 'sustainability')).toHaveLength(38);
    expect(ACTIONS.filter((a) => a.category === 'help' && !a.appOnly)).toHaveLength(6);
    expect(ACTIONS.filter((a) => a.category === 'kindness')).toHaveLength(6);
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
  it('is announced when a threshold is crossed and released at the next day\'s daily return', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    const comp = () => child(s).companions.find((c) => c.characterId === starter)!;
    let d = 0;
    while (comp().stats.water_energy < IKIKAWARI_THRESHOLDS[0]) {
      s = recordAction(s, id, 'A06', 0, day(d));
      s = recordAction(s, id, 'A07', 0, day(d));
      d++;
    }
    const soonDay = d - 1;
    expect(child(s).unseenEvents.some((e) => e.type === 'ikikawariSoon' && e.stage === 1)).toBe(true);
    expect(comp().stages.water_energy).toBe(0);
    expect(comp().pendingIkikawari).toHaveLength(1);

    // 同じ日には解放されない
    s = consumeEvents(s, id);
    s = claimDaily(s, id, day(soonDay));
    expect(comp().stages.water_energy).toBe(0);
    s = consumeEvents(s, id);

    // 翌日の きょうのひとつ で解放。かけらが落ちる
    const before = child(s).kakera.water_energy;
    s = claimDaily(s, id, day(soonDay + 1));
    expect(comp().stages.water_energy).toBe(1);
    expect(comp().pendingIkikawari).toHaveLength(0);
    expect(child(s).unseenEvents.map((e) => e.type)).toEqual(['daily', 'ikikawari']);
    expect(child(s).kakera.water_energy).toBe(before + 2); // きょうのひとつ＋ぬけたかけら
  });

  it('the new mark follows the action recorded most during the stage', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    // A06 を多めに、A07 は1回だけ
    let d = 0;
    s = recordAction(s, id, 'A07', 0, day(d));
    while (child(s).companions[0].stats.water_energy < IKIKAWARI_THRESHOLDS[0]) s = recordAction(s, id, 'A06', 0, day(d++));
    s = claimDaily(s, id, day(d + 1));
    const mark = child(s).companions.find((c) => c.characterId === starter)!.marks.at(-1)!;
    expect(mark).toMatchObject({ domain: 'water_energy', stage: 1, actionId: 'A06' });
    expect(child(s).companions[0].stageTally.water_energy).toEqual({});
  });
});

describe('daily return & goodnight', () => {
  it('daily return once per day, not on the day of registration', () => {
    let { s, id } = setup();
    s = consumeEvents(s, id);
    s = claimDaily(s, id, day(0));
    expect(child(s).unseenEvents).toHaveLength(0);
    s = claimDaily(s, id, day(1));
    expect(child(s).unseenEvents[0]).toMatchObject({ type: 'daily', characterId: child(s).party[0], season: 'winter' });
    const k = child(s).kakera;
    s = claimDaily(s, id, day(1));
    expect(child(s).kakera).toEqual(k);
  });

  it('play time limit, goodnight and parent extension', () => {
    let { s, id } = setup();
    expect(isOverLimit(s, child(s), '2026-01-05')).toBe(false);
    s = updateSettings(s, { dailyLimitMinutes: 10 });
    s = addPlayTime(s, id, 9 * 60, day(0));
    expect(isOverLimit(s, child(s), '2026-01-05')).toBe(false);
    s = addPlayTime(s, id, 60, day(0));
    expect(isOverLimit(s, child(s), '2026-01-05')).toBe(true);
    s = goodnight(s, id, day(0));
    expect(isAsleep(child(s), '2026-01-05')).toBe(true);
    expect(() => wakeUp(s, id, day(0), false)).toThrow();
    s = wakeUp(s, id, day(0), true);
    expect(isAsleep(child(s), '2026-01-05')).toBe(false);
    expect(isOverLimit(s, child(s), '2026-01-05')).toBe(false);
    // つぎの日は眠っていない・時間もリセット
    expect(isAsleep(child(s), '2026-01-06')).toBe(false);
    expect(isOverLimit(s, child(s), '2026-01-06')).toBe(false);
  });

  it('nakayoshi stage-up is announced once per level', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    s = consumeEvents(s, id);
    for (let d = 0; d < 3; d++) s = careFor(s, id, starter, day(d));
    const ups = child(s).unseenEvents.filter((e) => e.type === 'nakayoshi');
    expect(ups).toEqual([{ type: 'nakayoshi', characterId: starter, level: 1 }]);
  });

  it('seasons', () => {
    expect(seasonOf('2026-03-01')).toBe('spring');
    expect(seasonOf('2026-08-31')).toBe('summer');
    expect(seasonOf('2026-11-30')).toBe('autumn');
    expect(seasonOf('2026-12-01')).toBe('winter');
  });
});

describe('family promise (F3)', () => {
  it('only repeatable actions; flag when the family reaches the target; every child sees it', () => {
    let { s, id } = setup();
    s = addChild(s, 'そら', 4, 'eat', day(0));
    const id2 = s.children[1].id;
    expect(() => setFamilyPromise(s, 'A02', day(0))).toThrow(); // 週1は選べない
    s = setFamilyPromise(s, 'A06', day(0));
    const p = familyProgress(s, '2026-01-05')!;
    expect(p.target).toBe(9); // 6 + 3×(2人-1)
    for (let d = 0; d < 4; d++) s = recordAction(s, id, 'A06', 0, day(d));
    for (let d = 0; d < 4; d++) s = recordAction(s, id2, 'A06', 0, day(d));
    expect(familyProgress(s, '2026-01-08')!.points).toBe(8);
    expect(familyProgress(s, '2026-01-08')!.flagged).toBe(false);
    s = recordAction(s, id2, 'A06', 0, day(4));
    expect(familyProgress(s, '2026-01-09')!.flagged).toBe(true);
    for (const c of s.children) expect(c.unseenEvents.filter((e) => e.type === 'flag')).toHaveLength(1);
    // 同じ週はもう旗が増えない・やくそくも変えられない
    s = recordAction(s, id, 'A06', 0, day(4));
    expect(s.family.flags).toHaveLength(1);
    expect(() => setFamilyPromise(s, 'A07', day(4))).toThrow();
    // 翌週は新しいやくそく
    expect(familyProgress(s, '2026-01-12')).toBeNull();
  });
});

describe('bonds (E3) and kakera (D2)', () => {
  it('counts pairs recorded together and announces a special pair once', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A17', 0, day(0)); // 2体目
    for (let d = 1; d <= PAIR_BOND; d++) s = recordAction(s, id, 'A06', 0, day(d));
    const b = bondsOf(child(s));
    expect(b.lines).toBe(1);
    expect(b.pairs[0].count).toBe(PAIR_BOND);
    expect(b.specialPairs).toHaveLength(1);
    expect(child(s).unseenEvents.filter((e) => e.type === 'pair')).toHaveLength(1);
    expect(b.diversity).toBe(2);
  });

  it('giving kakera grows the domain, up to a daily limit', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    s = { ...s, children: [{ ...child(s), kakera: { ...child(s).kakera, nature: 5 } }] };
    for (let k = 0; k < KAKERA_PER_DAY; k++) s = giveKakera(s, id, starter, 'nature', day(0));
    const comp = child(s).companions[0];
    expect(comp.stats.nature).toBe(KAKERA_PER_DAY);
    expect(comp.affection).toBe(KAKERA_PER_DAY);
    expect(child(s).kakera.nature).toBe(5 - KAKERA_PER_DAY);
    expect(() => giveKakera(s, id, starter, 'nature', day(0))).toThrow();
    expect(() => giveKakera(s, id, starter, 'nature', day(1))).not.toThrow();
    expect(() => giveKakera(s, id, starter, 'eat', day(1))).toThrow(); // かけらがない
  });

  it('highlights keep this week\'s big moments in order', () => {
    let { s, id } = setup();
    s = consumeEvents(s, id, day(0)); // 最初の出会い
    s = recordAction(s, id, 'A17', 0, day(1));
    s = consumeEvents(s, id, day(1));
    const h = weekHighlights(child(s), '2026-01-07');
    expect(h.map((x) => x.event.type)).toEqual(['encounter', 'encounter']);
    expect(weekHighlights(child(s), '2026-01-12')).toHaveLength(0);
  });
});

describe('phase 3', () => {
  const withKakera = (s: GameState, d: keyof GameState['children'][0]['kakera'], n: number): GameState => ({ ...s, children: [{ ...child(s), kakera: { ...child(s).kakera, [d]: n } }] });

  it('sumika: placing kakera brings a traveler one step closer, once per action, and can complete an encounter', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A32', 0, day(0));
    s = recordAction(s, id, 'A32', 0, day(1)); // 2/3
    const dom = getAction('A32').domain;
    expect(travelers(child(s))[0]).toMatchObject({ progress: 2, boosted: false });
    s = withKakera(s, dom, 2);
    s = placeKakera(s, id, dom, 0, day(1));
    expect(child(s).party).toContain('c_A32');
    expect(child(s).kakera[dom]).toBe(1);
    expect(() => placeKakera(s, id, dom, 0, day(1))).toThrow(); // 同じマス
    s = removeSumikaItem(s, id, 0);
    expect(child(s).kakera[dom]).toBe(2);
  });

  it('sumika boost alone cannot meet a character (real action comes first)', () => {
    let { s, id } = setup();
    s = recordAction(s, id, 'A32', 0, day(0)); // 1/3
    const dom = getAction('A32').domain;
    s = withKakera(s, dom, 3);
    s = placeKakera(s, id, dom, 0, day(0));
    s = placeKakera(s, id, dom, 1, day(0));
    expect(child(s).encounterProgress.A32).toBe(2);
    expect(child(s).unseenEvents.at(-1)).toMatchObject({ type: 'omukae', progress: 2 });
  });

  it('favorite search: one try a day, hints in order, found on hit', () => {
    let { s, id } = setup();
    const starter = child(s).party[0];
    const fav = getAction(starter.slice(2)).character.favorite;
    const others = (['berry', 'leaf', 'water', 'sun', 'seed'] as const).filter((g) => g !== fav);
    s = tryGift(s, id, starter, others[0], day(0));
    expect(() => tryGift(s, id, starter, others[1], day(0))).toThrow();
    expect(giftHints(child(s), starter)).toHaveLength(1);
    s = tryGift(s, id, starter, fav, day(1));
    expect(child(s).companions[0].favorite.found).toBe(true);
    expect(() => tryGift(s, id, starter, fav, day(2))).toThrow();
  });

  it('quiz: deterministic questions from met companions, reward once a day, titles', () => {
    let { s, id } = setup(5);
    expect(quizFor(child(s), '2026-01-05')).toHaveLength(0); // 1体だけ
    s = recordAction(s, id, 'A17', 0, day(0));
    const q1 = quizFor(child(s), '2026-01-05');
    expect(q1).toHaveLength(3);
    expect(quizFor(child(s), '2026-01-05')).toEqual(q1);
    for (const q of q1) expect(q.choices).toContain(q.answer as never);
    s = finishQuiz(s, id, 'eat', day(0));
    s = finishQuiz(s, id, 'eat', day(0));
    expect(child(s).kakera.eat).toBe(1);
    expect(quizTitle(child(s))).toBe('はじめての せんせい');
    const { s: s3 } = setup(3);
    expect(quizFor(child(s3), '2026-01-05')).toHaveLength(0); // 4歳以下は出さない
  });

  it('daily trouble: chosen at the daily return, solved by doing that action', () => {
    let { s, id } = setup();
    s = consumeEvents(s, id);
    s = claimDaily(s, id, day(1));
    const tr = child(s).trouble!;
    expect(tr).toMatchObject({ date: '2026-01-06', solved: false });
    expect(TROUBLE_DRAMA[getAction(tr.actionId).domain].thanks).toBeTruthy();
    const before = child(s).companions[0].affection;
    s = recordAction(s, id, tr.actionId, 0, day(1));
    expect(child(s).trouble!.solved).toBe(true);
    expect(child(s).unseenEvents.some((e) => e.type === 'trouble')).toBe(true);
    expect(child(s).companions[0].affection).toBeGreaterThan(before + 1);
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

  it('v2 data is migrated: existing stages become marks', () => {
    const { s } = setup();
    const c0 = child(s);
    const v2 = {
      version: 2,
      completions: [],
      settings: { requireApproval: true },
      children: [
        {
          ...c0,
          playLog: undefined,
          eventSeen: undefined,
          companions: [{ characterId: c0.party[0], metAt: c0.createdAt, affection: 16, stats: { ...c0.companions[0].stats, water_energy: 21 }, stages: { ...c0.companions[0].stages, water_energy: 2 } }],
        },
      ],
    };
    const m = deserialize(JSON.stringify(v2));
    expect(m.version).toBe(5);
    expect(m.children[0].sumika).toEqual([]);
    expect(m.children[0].companions[0].favorite).toEqual({ found: false, tried: [] });
    expect(m.family).toEqual({ promises: [], flags: [] });
    expect(m.children[0].bonds).toEqual({});
    expect(m.settings).toMatchObject({ requireApproval: true, reduceMotion: 'auto' });
    expect(m.children[0].playLog).toEqual({});
    expect(m.children[0].companions[0].marks.map((x) => x.stage)).toEqual([1, 2]);
    expect(m.children[0].companions[0].nakayoshiShown).toBe(2);
  });
});

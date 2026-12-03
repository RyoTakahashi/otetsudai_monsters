import { ACTIONS, CHARACTERS, DOMAIN_IDS, characterForAction, emptyDomainRecord, findAction, getAction, getCharacter } from './content';
import { addDays, daysBetween, seasonOf, toDateKey, weekStart } from './date';
import { AFFECTION, ENCOUNTER_POINTS, EXTENSION_MINUTES, PARTY_MAX, PLAYLOG_DAYS, affectionLevel, stageForStat } from './rules';
import type { ActionDef, Child, Companion, Completion, DomainId, Frequency, GameEvent, GameState, GiftId, Settings } from './types';

// ===== ゲームエンジン =====
// すべて純粋関数：(state, 入力, now) => 新しい state。UI は保存と描画だけを担当する。

export const STATE_VERSION = 3;

export class GameError extends Error {}

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${idCounter.toString(36)}`;
}

export function createInitialState(): GameState {
  return { version: STATE_VERSION, children: [], completions: [], settings: { requireApproval: false, reduceMotion: 'auto' } };
}

// ---------- 参照 ----------

export function getChild(state: GameState, childId: string): Child {
  const c = state.children.find((x) => x.id === childId);
  if (!c) throw new GameError('child not found');
  return c;
}

/** 年齢に合い、保護者が非表示にしていないアクション */
export function visibleActions(child: Child): ActionDef[] {
  return ACTIONS.filter((a) => child.age >= a.ageMin && !child.hiddenActionIds.includes(a.id));
}

export function periodKey(frequency: Frequency, date: string): string {
  switch (frequency) {
    case 'daily':
    case 'occasion':
      return date;
    case 'weekly':
      return `w${weekStart(date)}`;
    case 'monthly':
      return `m${date.slice(0, 7)}`;
    case 'once':
      return 'once';
  }
}

export type ActionStatus = 'available' | 'pending' | 'done';

/** 今の期間（日/週/月/1回）での状態 */
export function actionStatus(state: GameState, childId: string, actionId: string, today: string): ActionStatus {
  const key = periodKey(getAction(actionId).frequency, today);
  let status: ActionStatus = 'available';
  for (const c of state.completions) {
    if (c.childId !== childId || c.actionId !== actionId || c.periodKey !== key) continue;
    if (c.status === 'approved') return 'done';
    if (c.status === 'pending') status = 'pending';
  }
  return status;
}

export function pendingCompletions(state: GameState): Completion[] {
  return state.completions.filter((c) => c.status === 'pending');
}

export function findCompanion(child: Child, characterId: string): Companion | undefined {
  return child.companions.find((c) => c.characterId === characterId);
}

export function canCareToday(companion: Companion, today: string): boolean {
  return companion.lastCaredDate !== today;
}

// ---------- 更新 ----------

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

function newCompanion(characterId: string, now: Date): Companion {
  return {
    characterId,
    metAt: now.toISOString(),
    affection: 0,
    nakayoshiShown: 0,
    stats: emptyDomainRecord(),
    stages: emptyDomainRecord(),
    pendingIkikawari: [],
    stageTally: {},
    marks: [],
  };
}

/** なかよしの段階が上がっていたら演出イベントを出す */
function checkNakayoshi(comp: Companion, events: GameEvent[]): Companion {
  const level = affectionLevel(comp.affection);
  if (level <= comp.nakayoshiShown) return comp;
  events.push({ type: 'nakayoshi', characterId: comp.characterId, level });
  return { ...comp, nakayoshiShown: level };
}

/** 段階のあいだに一番多く記録した行動（同数なら id の小さい方。ランダムにしない） */
export function dominantAction(tally: Record<string, number> | undefined): string | undefined {
  if (!tally) return undefined;
  let best: string | undefined;
  for (const [id, n] of Object.entries(tally)) {
    if (best === undefined || n > tally[best] || (n === tally[best] && id < best)) best = id;
  }
  return best;
}

/** 仲間を迎える。パーティに空きがあれば自動で入る */
function meet(child: Child, characterId: string, now: Date, events: GameEvent[]): Child {
  if (findCompanion(child, characterId)) return child;
  const joinedParty = child.party.length < PARTY_MAX;
  events.push({ type: 'encounter', characterId, joinedParty });
  return {
    ...child,
    companions: [...child.companions, newCompanion(characterId, now)],
    party: joinedParty ? [...child.party, characterId] : child.party,
  };
}

/** 最初の1体：選んだ領域の、年齢に合う毎日の行動のキャラ */
export function starterCharacterId(domain: DomainId, age: number): string {
  const candidates = ACTIONS.filter((a) => a.domain === domain && age >= a.ageMin);
  const pick = candidates.find((a) => a.frequency === 'daily') ?? candidates[0] ?? ACTIONS.find((a) => a.domain === domain)!;
  return characterForAction(pick.id).id;
}

export function addChild(state: GameState, name: string, age: number, starterDomain: DomainId, now: Date): GameState {
  const trimmed = name.trim();
  if (!trimmed) throw new GameError('なまえを いれてね');
  const events: GameEvent[] = [];
  let child: Child = {
    id: makeId('child'),
    name: trimmed,
    age,
    createdAt: now.toISOString(),
    companions: [],
    party: [],
    encounterProgress: {},
    kakera: emptyDomainRecord(),
    hiddenActionIds: [],
    tutorialsSeen: [],
    unseenEvents: [],
    // 登録した日はもう「きょうのひとつ」を受け取ったことにする（つぎは明日の朝）
    lastDailyDate: toDateKey(now),
    playLog: {},
    eventSeen: {},
  };
  child = meet(child, starterCharacterId(starterDomain, age), now, events);
  child.unseenEvents = events;
  return { ...state, children: [...state.children, child] };
}

/** 行動を記録する（自己申告。承認ありの設定なら「確認まち」になる） */
export function recordAction(state: GameState, childId: string, actionId: string, choiceIndex: number, now: Date): GameState {
  const child = getChild(state, childId);
  const action = findAction(actionId);
  if (!action) throw new GameError('アクションが みつかりません');
  if (!visibleActions(child).some((a) => a.id === actionId)) throw new GameError('いまは えらべない アクションです');
  const date = toDateKey(now);
  const status = actionStatus(state, childId, actionId, date);
  if (status !== 'available') throw new GameError(action.frequency === 'once' ? 'これは もう できたよ' : 'もう きろく したよ');

  const completion: Completion = {
    id: makeId('cmp'),
    childId,
    actionId,
    choiceIndex: Math.max(0, Math.min(choiceIndex, action.choices.length - 1)),
    date,
    periodKey: periodKey(action.frequency, date),
    status: 'pending',
    createdAt: now.toISOString(),
  };
  const next = { ...state, completions: [...state.completions, completion] };
  return state.settings.requireApproval ? next : approveCompletion(next, completion.id, now);
}

export function cancelCompletion(state: GameState, completionId: string): GameState {
  const c = state.completions.find((x) => x.id === completionId);
  if (!c || c.status !== 'pending') throw new GameError('とりけせません');
  return { ...state, completions: state.completions.filter((x) => x.id !== completionId) };
}

/** 記録の確定：パーティのステータス・なかよし度 → いきかわり → 出会い */
export function approveCompletion(state: GameState, completionId: string, now: Date): GameState {
  const completion = state.completions.find((x) => x.id === completionId);
  if (!completion || completion.status !== 'pending') throw new GameError('しょうにんできません');
  const action = getAction(completion.actionId);
  const points = action.weight;

  const next = updateChild(state, completion.childId, (child) => {
    const events: GameEvent[] = [{ type: 'record', actionId: action.id, points, partyIds: [...child.party] }];
    const today = toDateKey(now);
    const d = action.domain;

    // 1) パーティのキャラだけが育つ。しきい値を越えたら予告し、つぎの日の「きょうのひとつ」で いきかわる
    const companions = child.companions.map((comp) => {
      if (!child.party.includes(comp.characterId)) return comp;
      const value = comp.stats[d] + points;
      const reached = stageForStat(value);
      const known = comp.stages[d] + comp.pendingIkikawari.filter((p) => p.domain === d).length;
      const pendingIkikawari = [...comp.pendingIkikawari];
      for (let st = known + 1; st <= reached; st++) {
        pendingIkikawari.push({ domain: d, stage: st, since: today });
        events.push({ type: 'ikikawariSoon', characterId: comp.characterId, domain: d, stage: st });
      }
      const tally = { ...(comp.stageTally[d] ?? {}) };
      tally[action.id] = (tally[action.id] ?? 0) + 1;
      return checkNakayoshi(
        {
          ...comp,
          affection: comp.affection + AFFECTION.perRecord,
          stats: { ...comp.stats, [d]: value },
          pendingIkikawari,
          stageTally: { ...comp.stageTally, [d]: tally },
        },
        events,
      );
    });

    let updated: Child = { ...child, companions };

    // 2) この小分類のキャラとの出会い
    const charId = characterForAction(action.id).id;
    if (!findCompanion(updated, charId)) {
      const progress = (updated.encounterProgress[action.id] ?? 0) + points;
      updated = { ...updated, encounterProgress: { ...updated.encounterProgress, [action.id]: progress } };
      if (progress >= ENCOUNTER_POINTS) updated = meet(updated, charId, now, events);
      else events.push({ type: 'clue', actionId: action.id, progress, needed: ENCOUNTER_POINTS });
    }

    return { ...updated, unseenEvents: [...updated.unseenEvents, ...events] };
  });

  return {
    ...next,
    completions: next.completions.map((c) => (c.id === completionId ? { ...c, status: 'approved' as const, resolvedAt: now.toISOString() } : c)),
  };
}

export function rejectCompletion(state: GameState, completionId: string, now: Date): GameState {
  const completion = state.completions.find((x) => x.id === completionId);
  if (!completion || completion.status !== 'pending') throw new GameError('きゃっかできません');
  const next = updateChild(state, completion.childId, (c) => ({
    ...c,
    unseenEvents: [...c.unseenEvents, { type: 'rejected', actionId: completion.actionId }],
  }));
  return {
    ...next,
    completions: next.completions.map((c) => (c.id === completionId ? { ...c, status: 'rejected' as const, resolvedAt: now.toISOString() } : c)),
  };
}

function updateCompanion(state: GameState, childId: string, characterId: string, fn: (c: Companion) => Companion): GameState {
  return updateChild(state, childId, (child) => {
    if (!findCompanion(child, characterId)) throw new GameError('まだ であっていないよ');
    return { ...child, companions: child.companions.map((c) => (c.characterId === characterId ? fn(c) : c)) };
  });
}

/** 出会ったときのおくりもの（どれを選んでも仲間になる。好物だと少し多めに仲よくなる） */
export function giveGift(state: GameState, childId: string, characterId: string, gift: GiftId): GameState {
  const favorite = getCharacter(characterId).favorite === gift;
  return updateCompanion(state, childId, characterId, (c) => ({
    ...c,
    affection: c.affection + (favorite ? AFFECTION.giftFavorite : AFFECTION.giftOther),
  }));
}

/** おせわ：パーティ外でもなかよし度が上がる（1体につき1日1回） */
export function careFor(state: GameState, childId: string, characterId: string, now: Date): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (child) => {
    const comp = findCompanion(child, characterId);
    if (!comp) throw new GameError('まだ であっていないよ');
    if (!canCareToday(comp, today)) throw new GameError('きょうは もう おせわ したよ');
    const events: GameEvent[] = [];
    const cared = checkNakayoshi({ ...comp, affection: comp.affection + AFFECTION.care, lastCaredDate: today }, events);
    return {
      ...child,
      companions: child.companions.map((c) => (c.characterId === characterId ? cared : c)),
      unseenEvents: [...child.unseenEvents, ...events],
    };
  });
}

export function setParty(state: GameState, childId: string, characterIds: string[]): GameState {
  return updateChild(state, childId, (child) => {
    const unique = [...new Set(characterIds)];
    if (unique.length < 1) throw new GameError('1ぴきは えらんでね');
    if (unique.length > PARTY_MAX) throw new GameError(`パーティは ${PARTY_MAX}ひき までだよ`);
    if (!unique.every((id) => findCompanion(child, id))) throw new GameError('まだ であっていない なかまが いるよ');
    return { ...child, party: unique };
  });
}

export function markTutorialSeen(state: GameState, childId: string, key: string): GameState {
  return updateChild(state, childId, (c) => (c.tutorialsSeen.includes(key) ? c : { ...c, tutorialsSeen: [...c.tutorialsSeen, key] }));
}

/** 演出を見終えた。種類ごとの再生回数を数える（短縮版の判定に使う） */
export function consumeEvents(state: GameState, childId: string): GameState {
  return updateChild(state, childId, (c) => {
    if (!c.unseenEvents.length) return c;
    const eventSeen = { ...c.eventSeen };
    for (const type of new Set(c.unseenEvents.map((e) => e.type))) eventSeen[type] = (eventSeen[type] ?? 0) + 1;
    return { ...c, unseenEvents: [], eventSeen };
  });
}

// ---------- まいにち（G1 きょうのひとつ／G2 おやすみ） ----------

export function canClaimDaily(child: Child, today: string): boolean {
  return child.lastDailyDate !== today && child.party.length > 0 && !isAsleep(child, today);
}

/**
 * きょうのひとつ：その日はじめて開いたとき、パーティの先頭がかけらを1つ持ってくる。
 * 前の日までに予告していたいきかわりも、ここで解放する（予告→ため→解放）。
 */
export function claimDaily(state: GameState, childId: string, now: Date): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (child) => {
    if (!canClaimDaily(child, today)) return child;
    const leaderId = child.party[0];
    const leader = getCharacter(leaderId);
    const events: GameEvent[] = [{ type: 'daily', characterId: leaderId, domain: leader.domain, season: seasonOf(today) }];
    let kakera = { ...child.kakera, [leader.domain]: child.kakera[leader.domain] + 1 };

    const companions = child.companions.map((comp) => {
      const ready = comp.pendingIkikawari.filter((p) => p.since < today).sort((a, b) => a.stage - b.stage);
      if (!ready.length) return comp;
      let stages = comp.stages;
      let stageTally = comp.stageTally;
      const marks = [...comp.marks];
      for (const p of ready) {
        const actionId = dominantAction(stageTally[p.domain]);
        stages = { ...stages, [p.domain]: Math.max(stages[p.domain], p.stage) };
        stageTally = { ...stageTally, [p.domain]: {} };
        marks.push({ domain: p.domain, stage: p.stage, actionId, at: now.toISOString() });
        // ぬけたかけらは、すみかの たからものに
        kakera = { ...kakera, [p.domain]: kakera[p.domain] + 1 };
        events.push({ type: 'ikikawari', characterId: comp.characterId, domain: p.domain, stage: p.stage, actionId });
      }
      return { ...comp, stages, stageTally, marks, pendingIkikawari: comp.pendingIkikawari.filter((p) => !ready.includes(p)) };
    });

    return { ...child, companions, kakera, lastDailyDate: today, unseenEvents: [...child.unseenEvents, ...events] };
  });
}

export function playedSeconds(child: Child, today: string): number {
  return child.playLog[today] ?? 0;
}

/** その日に遊べる秒数（上限なしなら Infinity） */
export function playLimitSeconds(state: GameState, child: Child, today: string): number {
  const limit = state.settings.dailyLimitMinutes;
  if (!limit) return Infinity;
  const extra = child.extension?.date === today ? child.extension.minutes : 0;
  return (limit + extra) * 60;
}

export function isOverLimit(state: GameState, child: Child, today: string): boolean {
  return playedSeconds(child, today) >= playLimitSeconds(state, child, today);
}

export function isAsleep(child: Child, today: string): boolean {
  return child.sleptDate === today;
}

/** 遊んだ時間を足す（直近の日だけ残す） */
export function addPlayTime(state: GameState, childId: string, seconds: number, now: Date): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (c) => {
    const playLog: Record<string, number> = {};
    for (const [date, sec] of Object.entries(c.playLog)) if (daysBetween(date, today) < PLAYLOG_DAYS) playLog[date] = sec;
    playLog[today] = (playLog[today] ?? 0) + Math.max(0, Math.round(seconds));
    return { ...c, playLog };
  });
}

/** おやすみ：その日はおしまい（つぎに開くのは明日の きょうのひとつ） */
export function goodnight(state: GameState, childId: string, now: Date): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (c) => ({ ...c, sleptDate: today }));
}

/** おやすみから起きる。上限を越えているときは保護者の延長（暗証番号のあと）でだけ呼ぶ */
export function wakeUp(state: GameState, childId: string, now: Date, extend: boolean): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (c) => {
    if (!extend && isOverLimit(state, c, today)) throw new GameError('きょうは もう おしまい。また あした あそぼう');
    const extension = extend ? { date: today, minutes: (c.extension?.date === today ? c.extension.minutes : 0) + EXTENSION_MINUTES } : c.extension;
    return { ...c, sleptDate: undefined, extension };
  });
}

export function setActionHidden(state: GameState, childId: string, actionId: string, hidden: boolean): GameState {
  return updateChild(state, childId, (c) => {
    const has = c.hiddenActionIds.includes(actionId);
    if (hidden === has) return c;
    return { ...c, hiddenActionIds: hidden ? [...c.hiddenActionIds, actionId] : c.hiddenActionIds.filter((id) => id !== actionId) };
  });
}

export function updateChildProfile(state: GameState, childId: string, patch: { name?: string; age?: number }): GameState {
  if (patch.name !== undefined && !patch.name.trim()) throw new GameError('なまえを いれてね');
  return updateChild(state, childId, (c) => ({ ...c, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}), ...(patch.age !== undefined ? { age: patch.age } : {}) }));
}

export function removeChild(state: GameState, childId: string): GameState {
  return { ...state, children: state.children.filter((c) => c.id !== childId), completions: state.completions.filter((c) => c.childId !== childId) };
}

export function updateSettings(state: GameState, patch: Partial<Settings>): GameState {
  return { ...state, settings: { ...state.settings, ...patch } };
}

// ---------- 集計（保護者向け・今週できたこと） ----------

function approvedFor(state: GameState, childId: string) {
  return state.completions.filter((c) => c.childId === childId && c.status === 'approved');
}

/** 今週（月曜はじまり）できたこと */
export function weekSummary(state: GameState, childId: string, today: string) {
  const start = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const byDomain = emptyDomainRecord();
  const perDay = new Map(days.map((d) => [d, 0]));
  const actionIds: string[] = [];
  for (const c of approvedFor(state, childId)) {
    if (!perDay.has(c.date)) continue;
    perDay.set(c.date, perDay.get(c.date)! + 1);
    byDomain[getAction(c.actionId).domain] += 1;
    actionIds.push(c.actionId);
  }
  return { start, days: days.map((d) => ({ date: d, count: perDay.get(d)! })), byDomain, total: actionIds.length, actionIds };
}

/** これまでの足あと（領域ごとのポイント合計）。子ども単位のレーダー用 */
export function footprint(state: GameState, childId: string): Record<DomainId, number> {
  const r = emptyDomainRecord();
  for (const c of approvedFor(state, childId)) {
    const a = getAction(c.actionId);
    r[a.domain] += a.weight;
  }
  return r;
}

export function sdgSummary(state: GameState, childId: string): { id: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const c of approvedFor(state, childId)) for (const id of getAction(c.actionId).sdgs) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id - b.id);
}

export function totalStat(c: Companion): number {
  return DOMAIN_IDS.reduce((s, d) => s + c.stats[d], 0);
}

export { CHARACTERS };

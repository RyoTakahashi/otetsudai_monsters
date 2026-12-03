import { ACTIONS, DOMAINS, characterForAction, getAction, getCharacter } from './content';
import { GIFT_HINTS, QUIZ_TITLES } from './data/drama';
import { toDateKey } from './date';
import { GameError, checkNakayoshi, findCompanion, getChild, meet, updateChild, visibleActions } from './engine';
import { AFFECTION, ENCOUNTER_POINTS, QUIZ_MIN_AGE, QUIZ_QUESTIONS, SUMIKA_BOOST, SUMIKA_CELLS } from './rules';
import type { ActionDef, Child, DomainId, GameEvent, GameState, GiftId } from './types';

// ===== 第3段階：すみか（③ C3/A3）・すきなもの さがし（C2）・おやこクイズ（F2） =====
// engine.ts と同じく純粋関数。

// ---------- ③ すみか ----------

/** おむかえの旅（A3）：出会いまで進んでいる途中の行動（遠くから歩いてくる仲間） */
export function travelers(child: Child): { action: ActionDef; progress: number; boosted: boolean }[] {
  return visibleActions(child)
    .filter((a) => (child.encounterProgress[a.id] ?? 0) > 0 && !findCompanion(child, characterForAction(a.id).id))
    .map((a) => ({ action: a, progress: child.encounterProgress[a.id], boosted: child.sumikaBoosted.includes(a.id) }))
    .sort((x, y) => y.progress - x.progress || (x.action.id < y.action.id ? -1 : 1));
}

/**
 * すみかにかけらを置く。同じ領域で旅の途中の仲間がいれば、道が整って1歩近づく（1つの行動につき1回まで）。
 * 実際の行動が主役なので、すみかだけで出会えることはない（最後の1歩だけ近づけられる）。
 */
export function placeKakera(state: GameState, childId: string, domain: DomainId, cell: number, now: Date): GameState {
  return updateChild(state, childId, (child) => {
    if (cell < 0 || cell >= SUMIKA_CELLS || !Number.isInteger(cell)) throw new GameError('そこには おけないよ');
    if (child.sumika.some((i) => i.cell === cell)) throw new GameError('そこには もう おいてあるよ');
    if (child.kakera[domain] < 1) throw new GameError('かけらが ないよ');
    const events: GameEvent[] = [];
    let next: Child = {
      ...child,
      kakera: { ...child.kakera, [domain]: child.kakera[domain] - 1 },
      sumika: [...child.sumika, { domain, cell, at: now.toISOString() }],
    };
    const t = travelers(next).find((x) => x.action.domain === domain && !x.boosted);
    if (t) {
      const progress = t.progress + SUMIKA_BOOST;
      next = { ...next, encounterProgress: { ...next.encounterProgress, [t.action.id]: progress }, sumikaBoosted: [...next.sumikaBoosted, t.action.id] };
      if (progress >= ENCOUNTER_POINTS) next = meet(next, characterForAction(t.action.id).id, now, events);
      else events.push({ type: 'omukae', actionId: t.action.id, progress, needed: ENCOUNTER_POINTS });
    }
    return { ...next, unseenEvents: [...next.unseenEvents, ...events] };
  });
}

/** すみかから片づける（かけらは手元に戻る。なくならない） */
export function removeSumikaItem(state: GameState, childId: string, cell: number): GameState {
  return updateChild(state, childId, (child) => {
    const item = child.sumika.find((i) => i.cell === cell);
    if (!item) return child;
    return { ...child, sumika: child.sumika.filter((i) => i !== item), kakera: { ...child.kakera, [item.domain]: child.kakera[item.domain] + 1 } };
  });
}

/** すみかのにぎわい：置いたものの数と領域の多様さ */
export function sumikaSummary(child: Child) {
  const domains = new Set(child.sumika.map((i) => i.domain));
  // すみかに自分の領域のものがある仲間が遊びに来る
  const visitors = child.companions.filter((c) => domains.has(getCharacter(c.characterId).domain)).map((c) => c.characterId);
  return { items: child.sumika.length, diversity: domains.size, visitors };
}

// ---------- C2 すきなもの さがし ----------

export function canTryGift(child: Child, characterId: string, today: string): boolean {
  const c = findCompanion(child, characterId);
  return !!c && !c.favorite.found && c.favorite.lastTriedDate !== today;
}

/** 1体1日1回、すきなものを試す。好物なら見つかる。違えば少し仲よくなり、ヒントが1つ増える */
export function tryGift(state: GameState, childId: string, characterId: string, gift: GiftId, now: Date): GameState {
  const today = toDateKey(now);
  return updateChild(state, childId, (child) => {
    const comp = findCompanion(child, characterId);
    if (!comp) throw new GameError('まだ であっていないよ');
    if (comp.favorite.found) throw new GameError('もう すきなものを しっているよ');
    if (comp.favorite.lastTriedDate === today) throw new GameError('きょうは もう ためしたよ。また あしたね');
    const hit = getCharacter(characterId).favorite === gift;
    const events: GameEvent[] = [];
    const tried = comp.favorite.tried.includes(gift) ? comp.favorite.tried : [...comp.favorite.tried, gift];
    const next = checkNakayoshi(
      { ...comp, affection: comp.affection + (hit ? AFFECTION.giftFavorite : AFFECTION.giftOther), favorite: { found: hit, tried, lastTriedDate: today } },
      events,
    );
    return { ...child, companions: child.companions.map((c) => (c.characterId === characterId ? next : c)), unseenEvents: [...child.unseenEvents, ...events] };
  });
}

/** これまでに分かったヒント（はずれた回数ぶん、順に） */
export function giftHints(child: Child, characterId: string): string[] {
  const c = findCompanion(child, characterId);
  if (!c) return [];
  const fav = getCharacter(characterId).favorite;
  const misses = c.favorite.tried.filter((g) => g !== fav).length;
  return GIFT_HINTS[fav].slice(0, Math.min(misses, GIFT_HINTS[fav].length));
}


// ---------- F2 おやこクイズ ----------

export type QuizQuestion =
  | { kind: 'whichAction'; characterId: string; choices: string[]; answer: string }
  | { kind: 'whichCharacter'; actionId: string; choices: string[]; answer: string }
  | { kind: 'whichDomain'; characterId: string; choices: DomainId[]; answer: DomainId };

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 日付と子どもで決まる並べ替え（ランダムではなく、同じ日なら同じ問題） */
function seeded<T>(items: T[], seed: string): T[] {
  return [...items].sort((a, b) => hash(seed + JSON.stringify(a)) - hash(seed + JSON.stringify(b)));
}

export function canQuiz(child: Child): boolean {
  return child.age >= QUIZ_MIN_AGE && child.companions.length >= 2;
}

/** 出会った仲間から、子どもが親に出す問題を作る（コンテンツ追加なしで作れる3種類） */
export function quizFor(child: Child, today: string, round = 0): QuizQuestion[] {
  if (!canQuiz(child)) return [];
  const seed = `${child.id}:${today}:${round}`;
  const met = seeded(child.companions.map((c) => c.characterId), seed);
  const metActions = met.map((id) => getCharacter(id).actionId);
  const pool = ACTIONS.map((a) => a.id);
  const out: QuizQuestion[] = [];
  for (let i = 0; i < QUIZ_QUESTIONS; i++) {
    const id = met[i % met.length];
    const ch = getCharacter(id);
    const kind = (['whichAction', 'whichCharacter', 'whichDomain'] as const)[(hash(seed) + i) % 3];
    if (kind === 'whichAction') {
      const wrong = seeded(pool.filter((a) => a !== ch.actionId && getAction(a).subcategory !== getAction(ch.actionId).subcategory), seed + i).slice(0, 2);
      out.push({ kind, characterId: id, choices: seeded([ch.actionId, ...wrong], seed + 'c' + i), answer: ch.actionId });
    } else if (kind === 'whichCharacter') {
      const others = metActions.filter((a) => a !== ch.actionId);
      const wrong = seeded(others.length >= 2 ? others : [...others, ...pool.filter((a) => a !== ch.actionId)], seed + i)
        .slice(0, 2)
        .map((a) => characterForAction(a).id);
      out.push({ kind, actionId: ch.actionId, choices: seeded([id, ...wrong], seed + 'c' + i), answer: id });
    } else {
      const wrong = seeded(DOMAINS.map((d) => d.id).filter((d) => d !== ch.domain), seed + i).slice(0, 2);
      out.push({ kind, characterId: id, choices: seeded([ch.domain, ...wrong], seed + 'c' + i), answer: ch.domain });
    }
  }
  return out;
}

/** クイズを出し終えた。1日1回目はかけらを1つ（出題した仲間の領域）。称号は出題回数で決まる */
export function finishQuiz(state: GameState, childId: string, rewardDomain: DomainId, now: Date): GameState {
  const today = toDateKey(now);
  getChild(state, childId);
  return updateChild(state, childId, (c) => {
    const reward = c.quiz.lastRewardDate !== today;
    return {
      ...c,
      quiz: { rounds: c.quiz.rounds + 1, lastRewardDate: reward ? today : c.quiz.lastRewardDate },
      kakera: reward ? { ...c.kakera, [rewardDomain]: c.kakera[rewardDomain] + 1 } : c.kakera,
    };
  });
}

export function quizTitle(child: Child): string | null {
  const t = QUIZ_TITLES.filter((x) => child.quiz.rounds >= x.rounds).at(-1);
  return t?.name ?? null;
}

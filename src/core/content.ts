import { ACTION_EXTRAS, APP_ONLY_ACTIONS } from './data/extras';
import { EXPERT_CATEGORIES, SHEET_ACTIONS } from './data/sheet.generated';
import { FREQUENCY_WEIGHT } from './rules';
import type { ActionDef, ActionExtras, CharacterDef, DomainId, GiftId, SheetAction } from './types';

export interface DomainDef {
  id: DomainId;
  /** シート上の名前 */
  name: string;
  /** 子ども向けの呼び方 */
  kidName: string;
  emoji: string;
  color: string;
  /** 色だけに頼らないための模様（コンセプト：デザイン原則8） */
  pattern: 'dots' | 'waves' | 'stripes' | 'leaves' | 'steps' | 'shield' | 'hearts';
}

export const DOMAINS: DomainDef[] = [
  { id: 'eat', name: 'たべる', kidName: 'たべる', emoji: '🍙', color: '#ef8a2c', pattern: 'dots' },
  { id: 'water_energy', name: 'みず・でんき', kidName: 'みず・でんき', emoji: '💧', color: '#2f8fd6', pattern: 'waves' },
  { id: 'things', name: 'ごみ・モノ', kidName: 'ごみ・モノ', emoji: '♻️', color: '#8a68cf', pattern: 'stripes' },
  { id: 'nature', name: 'いきもの・しぜん', kidName: 'いきもの', emoji: '🌳', color: '#2fa463', pattern: 'leaves' },
  { id: 'outing', name: 'でかける', kidName: 'でかける', emoji: '👟', color: '#e0607e', pattern: 'steps' },
  { id: 'protect', name: 'まもる・そなえる', kidName: 'まもる', emoji: '🛡️', color: '#d5523f', pattern: 'shield' },
  { id: 'family', name: '家族・まち', kidName: 'かぞく・まち', emoji: '🏠', color: '#c99a12', pattern: 'hearts' },
];

export const DOMAIN_IDS = DOMAINS.map((d) => d.id);

export function getDomain(id: DomainId): DomainDef {
  return DOMAINS.find((d) => d.id === id)!;
}

export function emptyDomainRecord(): Record<DomainId, number> {
  return { eat: 0, water_energy: 0, things: 0, nature: 0, outing: 0, protect: 0, family: 0 };
}

export const GIFTS: { id: GiftId; emoji: string; name: string }[] = [
  { id: 'berry', emoji: '🍓', name: 'きのみ' },
  { id: 'leaf', emoji: '🍃', name: 'はっぱ' },
  { id: 'water', emoji: '💧', name: 'おみず' },
  { id: 'sun', emoji: '☀️', name: 'ひなたぼっこ' },
  { id: 'seed', emoji: '🌰', name: 'たね' },
];

/** 専門分類コード → SDGs（コンセプト方針：SDGsは馴染みのための参考表示） */
export const EXPERT_TO_SDGS: Record<string, number[]> = {
  E1: [7, 13],
  E2: [13, 11],
  E3: [6, 14],
  E4: [6, 14],
  E5: [15, 14],
  E6: [12],
  F1: [2, 12],
  S1: [3],
  S2: [8, 10],
  S3: [11, 17],
  S4: [12],
  G1: [16],
  X1: [4],
  X2: [4],
};

export function sdgsFromExpert(primary: string, secondary: string[]): number[] {
  const set = new Set<number>();
  for (const code of [primary, ...secondary]) for (const n of EXPERT_TO_SDGS[code] ?? []) set.add(n);
  return [...set].sort((a, b) => a - b);
}

/** extras が未作成の行（シートに新しく追加された行など）でも動くようにする既定値 */
function fallbackExtras(a: SheetAction): ActionExtras {
  return {
    emoji: '❔',
    draft: true,
    card: { kid: a.theme, parent: '（カードの文言は未作成です）', talk: '', sources: [] },
    character: { name: `？${a.subcategory}`, description: '（未作成）', shape: 'round', favorite: 'berry' },
  };
}

function build(a: SheetAction, appOnly: boolean): ActionDef {
  const ex = ACTION_EXTRAS[a.id] ?? fallbackExtras(a);
  return {
    ...a,
    ...ex,
    withParent: ex.withParent ?? a.withParent,
    sdgs: ex.sdgs ?? sdgsFromExpert(a.expertCode, a.expertSecondary),
    weight: FREQUENCY_WEIGHT[a.frequency],
    appOnly: appOnly || undefined,
  };
}

export const ACTIONS: ActionDef[] = [...SHEET_ACTIONS.map((a) => build(a, false)), ...APP_ONLY_ACTIONS.map((a) => build(a, true))];

export const MISSING_EXTRAS = SHEET_ACTIONS.filter((a) => !ACTION_EXTRAS[a.id]).map((a) => a.id);

const actionById = new Map(ACTIONS.map((a) => [a.id, a]));
export function getAction(id: string): ActionDef {
  const a = actionById.get(id);
  if (!a) throw new Error(`unknown action ${id}`);
  return a;
}
export function findAction(id: string): ActionDef | undefined {
  return actionById.get(id);
}

/** 1小分類 = 1キャラ */
export const CHARACTERS: CharacterDef[] = ACTIONS.map((a) => ({
  id: `c_${a.id}`,
  actionId: a.id,
  domain: a.domain,
  name: a.character.name,
  description: a.character.description,
  shape: a.character.shape,
  favorite: a.character.favorite,
}));

const charById = new Map(CHARACTERS.map((c) => [c.id, c]));
export function getCharacter(id: string): CharacterDef {
  const c = charById.get(id);
  if (!c) throw new Error(`unknown character ${id}`);
  return c;
}
export function characterForAction(actionId: string): CharacterDef {
  return getCharacter(`c_${actionId}`);
}

export { EXPERT_CATEGORIES };
export function getExpertCategory(code: string) {
  return EXPERT_CATEGORIES.find((e) => e.code === code);
}

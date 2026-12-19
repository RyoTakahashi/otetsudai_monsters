// ゲームの中身（シート＋extras）を Unity 用の JSON に書き出す。
// 使い方: npm run export:unity  → unity/Assets/Resources/content.json
// シートを更新したら: python3 scripts/import_actions.py → npm run export:unity
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ACTIONS, CHARACTERS, DOMAINS, GIFTS } from '../src/core/content';

// ファミリー骨格（scripts/import_actions.py が書き出す）。主役は今のキャラに役割・ステータスなどを足し、ほかは新しい仲間として加える
type FamilyChar = {
  id: string; actionId: string; domain: string; role: string; name: string; description: string; shape: string;
  stat: number; stat2: number; condition: string; hint: string; helped: string;
};
const familyPath = 'src/core/data/families.generated.json';
const families: FamilyChar[] = existsSync(familyPath) ? JSON.parse(readFileSync(familyPath, 'utf-8')) : [];
const familyById = new Map(families.map((f) => [f.id, f]));
const LEAD_DEFAULT = { role: 'lead', stat: 3, stat2: 4, condition: 'steps:3', hint: '', helped: '' };

const characters = [
  ...CHARACTERS.map(({ id, actionId, domain, name, description, shape, favorite }) => {
    const f = familyById.get(id);
    return {
      id, actionId, domain, name, description, shape, favorite,
      ...(f ? { role: 'lead', stat: f.stat, stat2: f.stat2, condition: f.condition, hint: f.hint, helped: '' } : LEAD_DEFAULT),
    };
  }),
  ...families.filter((f) => f.role !== 'lead').map((f) => ({ ...f, favorite: '' })),
];
const leadStat = new Map(characters.filter((c) => c.role === 'lead').map((c) => [c.actionId, c.stat]));

const out = {
  version: 1,
  domains: DOMAINS.map(({ id, kidName, emoji, color }) => ({ id, kidName, emoji, color })),
  actions: ACTIONS.map((a) => ({
    id: a.id,
    domain: a.domain,
    category: a.category,
    subcategory: a.subcategory,
    emoji: a.emoji,
    choices: a.choiceLabels ?? a.choices,
    frequency: a.frequency,
    weight: a.weight,
    ageMin: a.ageMin,
    ageMax: a.ageMax,
    withParent: a.withParent,
    kid: a.card.kid,
    talk: a.card.talk,
    stat: leadStat.get(a.id) ?? 3,
  })),
  characters,
  gifts: GIFTS,
};
const path = process.argv[2] ?? 'unity/Assets/Resources/content.json';
writeFileSync(path, JSON.stringify(out, null, 1) + '\n');
console.log(`${out.actions.length} actions, ${out.characters.length} characters → ${path}`);

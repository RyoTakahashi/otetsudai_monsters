// ゲームの中身（シート＋extras）を Unity 用の JSON に書き出す。
// 使い方: npm run export:unity  → unity/Assets/Resources/content.json
// シートを更新したら: python3 scripts/import_actions.py → npm run export:unity
import { writeFileSync } from 'node:fs';
import { ACTIONS, CHARACTERS, DOMAINS, GIFTS } from '../src/core/content';

// シート「ファミリー骨格」の仲間（なかよし・こまりごと など）は、いまのゲームでは使わないので書き出さない
const characters = CHARACTERS.map(({ id, actionId, domain, name, description, shape, favorite }) => ({ id, actionId, domain, name, description, shape, favorite }));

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
  })),
  characters,
  gifts: GIFTS,
};
const path = process.argv[2] ?? 'unity/Assets/Resources/content.json';
writeFileSync(path, JSON.stringify(out, null, 1) + '\n');
console.log(`${out.actions.length} actions, ${out.characters.length} characters → ${path}`);

#!/usr/bin/env python3
"""
アクションリスト（xlsx）→ src/core/data/sheet.generated.ts を生成する。

使い方:
  python3 scripts/import_actions.py [content/sustainability_action_list.xlsx]

スプレッドシートが正本。シートを更新したら xlsx を content/ に置き直してこのスクリプトを実行する。
シートにない情報（カード文言・出典・SDGs・キャラ名など）は src/core/data/extras.ts で管理する。
"""
import json
import zlib
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'content' / 'sustainability_action_list.xlsx'
OUT = ROOT / 'src' / 'core' / 'data' / 'sheet.generated.ts'
FAMILIES_OUT = ROOT / 'src' / 'core' / 'data' / 'families.generated.json'

DOMAINS = {
    'たべる': 'eat',
    'みず・でんき': 'water_energy',
    'ごみ・モノ': 'things',
    'いきもの・しぜん': 'nature',
    'でかける': 'outing',
    'まもる・そなえる': 'protect',
    '家族・まち': 'family',
}

# 所要時間の目安 → 頻度
FREQUENCY = {
    '毎日': 'daily', '毎食': 'daily', '1分': 'daily', '随時': 'daily',
    '外出時': 'occasion', '買い物時': 'occasion', '雨の日': 'occasion',
    '週1': 'weekly',
    '月1': 'monthly', '年数回': 'monthly',
    '1回': 'once',
}

HEADERS = {
    'id': 'ID',
    'domain': 'ゲーム上の領域',
    'subcategory': '小分類（モンスターと出会う単位）',
    'theme': '図鑑で学ぶ（子ども向けの言葉）',
    'habit': '実生活の習慣',
    'gameReturn': 'ゲーム内リターン',
    'lifeReturn': '実生活のリターン（目安）',
    'expertCode': '主たる専門分類（コード）',
    'expertSecondary': '副次の専門分類（コード・複数可）',
    'concepts': '関連する枠組み・概念',
    'age': '対象年齢の目安',
    'time': '所要時間の目安',
}

# 区分（任意の列。無い・空なら サステナ）
CATEGORY_HEADER = '区分'
CATEGORIES = {'サステナ': 'sustainability', 'お手伝い': 'help', 'やさしさ': 'kindness'}


def fail(msg):
    sys.exit(f'ERROR: {msg}')


def main():
    wb = openpyxl.load_workbook(SRC, data_only=True)
    ws = wb['アクション一覧']
    rows = list(ws.iter_rows(values_only=True))
    header = [str(h).strip() if h else '' for h in rows[0]]
    col = {}
    for key, name in HEADERS.items():
        if name not in header:
            fail(f'列「{name}」が見つかりません')
        col[key] = header.index(name)
    cat_col = header.index(CATEGORY_HEADER) if CATEGORY_HEADER in header else None

    actions = []
    for r in rows[1:]:
        if not r[col['id']]:
            continue
        g = lambda k: ('' if r[col[k]] is None else str(r[col[k]]).strip())
        aid = g('id')
        domain = g('domain')
        if domain not in DOMAINS:
            fail(f'{aid}: 未知の領域「{domain}」（scripts/import_actions.py の DOMAINS に追加してください）')
        time = g('time')
        if time not in FREQUENCY:
            fail(f'{aid}: 未知の所要時間「{time}」（scripts/import_actions.py の FREQUENCY に追加してください）')
        m = re.fullmatch(r'(\d+)\s*-\s*(\d+)', g('age'))
        if not m:
            fail(f'{aid}: 対象年齢「{g("age")}」が「3-6」形式ではありません')
        habit = g('habit')
        cat = (str(r[cat_col]).strip() if cat_col is not None and r[cat_col] else '') or 'サステナ'
        if cat not in CATEGORIES:
            fail(f'{aid}: 未知の区分「{cat}」（サステナ／お手伝い／やさしさ）')
        actions.append({
            'id': aid,
            'domain': DOMAINS[domain],
            'category': CATEGORIES[cat],
            'subcategory': g('subcategory'),
            'theme': g('theme'),
            'habit': habit,
            'choices': [c.strip() for c in re.split(r'[／/]', habit) if c.strip()],
            'gameReturn': g('gameReturn'),
            'lifeReturn': g('lifeReturn'),
            'expertCode': g('expertCode'),
            'expertSecondary': [c.strip() for c in re.split(r'[,、，]', g('expertSecondary')) if c.strip()],
            'concepts': g('concepts'),
            'ageMin': int(m.group(1)),
            'ageMax': int(m.group(2)),
            'timeLabel': time,
            'frequency': FREQUENCY[time],
            'withParent': bool(re.search(r'親と|大人と|親子|家族で|一緒に', habit)),
        })

    ids = [a['id'] for a in actions]
    if len(ids) != len(set(ids)):
        fail('ID が重複しています')

    ws = wb['専門分類マスタ']
    expert = []
    for r in list(ws.iter_rows(values_only=True))[1:]:
        if r[0] and re.fullmatch(r'[A-Z]\d+', str(r[0]).strip()):
            expert.append({'code': str(r[0]).strip(), 'name': str(r[1] or '').strip(), 'axis': str(r[2] or '').strip()})

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        '// このファイルは scripts/import_actions.py が自動生成します。直接編集しないでください。\n'
        f'// 元データ: {SRC.name}\n'
        "import type { SheetAction, ExpertCategory } from '../types';\n\n"
        f'export const SHEET_ACTIONS: SheetAction[] = {json.dumps(actions, ensure_ascii=False, indent=2)};\n\n'
        f'export const EXPERT_CATEGORIES: ExpertCategory[] = {json.dumps(expert, ensure_ascii=False, indent=2)};\n',
        encoding='utf-8',
    )
    print(f'{len(actions)} actions, {len(expert)} expert categories → {OUT.relative_to(ROOT)}')
    import_families(wb, {a['id'] for a in actions})


# ---------- ファミリー骨格（任意のシート） ----------

FAMILY_SHEET = 'ファミリー骨格'
ROLES = {'主役': 'lead', 'なかよし': 'friend', 'こまりごと': 'trouble', 'つなぎ': 'link', 'ひみつ': 'secret'}
ROLE_SUFFIX = {'lead': '', 'friend': '_2', 'trouble': '_3', 'link': '_4'}
STATS = ['たりる', 'めぐる', 'まもる', 'つながる', 'たのしむ', 'たしかめる']
CODE_KEYS = {'steps', 'nakayoshi', 'resident', 'season', 'did', 'sameday', 'count', 'days', 'domaincount', 'manual'}
SHAPES = ['round', 'drop', 'sprout', 'tall', 'wide', 'star']


def import_families(wb, action_ids):
    if FAMILY_SHEET not in wb.sheetnames:
        FAMILIES_OUT.write_text('[]\n', encoding='utf-8')
        print(f'シート「{FAMILY_SHEET}」がないので、ファミリーは空')
        return
    rows = list(wb[FAMILY_SHEET].iter_rows(values_only=True))
    header = [str(h).strip() if h else '' for h in rows[0]]
    need = ['キャラID（仮）', '小分類ID', 'ゲーム上の領域', '役割', '仮の名前', 'ひとこと（見た目・性格）', '主ステータス', '副ステータス',
            '図鑑の予告（影絵の一言）', 'こまりごと：助けたあと（逆転の力）', '条件コード（プログラム用）']
    for n in need:
        if n not in header:
            fail(f'{FAMILY_SHEET}: 列「{n}」が見つかりません')
    c = {n: header.index(n) for n in need}
    out = []
    for r in rows[1:]:
        g = lambda n: ('' if r[c[n]] is None else str(r[c[n]]).strip())
        if not g('キャラID（仮）'):
            continue
        rid = g('キャラID（仮）')
        role = ROLES.get(g('役割'))
        if not role:
            fail(f'{rid}: 未知の役割「{g("役割")}」')
        aid = g('小分類ID')
        if role == 'secret':
            cid = 'c_' + rid
            dom_label = re.split(r'[／（]', g('ゲーム上の領域'))[0]
        else:
            if aid not in action_ids:
                fail(f'{rid}: 小分類ID「{aid}」がアクション一覧にありません')
            cid = 'c_' + aid + ROLE_SUFFIX[role]
            dom_label = g('ゲーム上の領域')
        if dom_label not in DOMAINS:
            fail(f'{rid}: 未知の領域「{dom_label}」')
        for k in ('主ステータス', '副ステータス'):
            if g(k) not in STATS:
                fail(f'{rid}: {k}「{g(k)}」は {"・".join(STATS)} のどれか')
        code = g('条件コード（プログラム用）')
        for part in filter(None, code.split(';')):
            key = part.split(':')[0]
            if key not in CODE_KEYS:
                fail(f'{rid}: 条件コード「{part}」の「{key}」がわかりません（ステータスのシートの書き方を参照）')
        out.append({
            'id': cid,
            'actionId': aid if role != 'secret' else '',
            'domain': DOMAINS[dom_label],
            'role': role,
            'name': g('仮の名前'),
            'description': g('ひとこと（見た目・性格）'),
            'shape': SHAPES[zlib.crc32(cid.encode()) % len(SHAPES)],
            'stat': STATS.index(g('主ステータス')),
            'stat2': STATS.index(g('副ステータス')),
            'condition': code,
            'hint': g('図鑑の予告（影絵の一言）'),
            'helped': g('こまりごと：助けたあと（逆転の力）'),
        })
    ids = [x['id'] for x in out]
    if len(ids) != len(set(ids)):
        fail(f'{FAMILY_SHEET}: キャラが重複しています')
    names = [x['name'] for x in out]
    dup = sorted({n for n in names if names.count(n) > 1})
    if dup:
        fail(f'{FAMILY_SHEET}: 名前が重複しています: {"、".join(dup)}')
    FAMILIES_OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(out)} family characters → {FAMILIES_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()

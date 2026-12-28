// 絵本「いきものさがし」。書き方は gohan.js と同じ。
//
// 伝えたいこと：ちいさな いきものにも だいじな しごとがあって、みんな つながっている。
// だから、そっと みて、そっと もどそうね。
// さがす・かふんを はこぶ・おちばを つちに する・つちを ふかふかに する、を子どもが自分の手でやる。
import { at, field, person, sun, mimizu, mitsukeru, hachi, dango, tentou, chou, hana, ichigo, ochiba, kusa, ishi, maruta, ari, mushimegane, LINE } from '../art.js';

const count = (st) => Object.keys(st.got).length;
const once = (a, id) => { if (a.st.got[id]) return false; a.st.got[id] = true; a.st.last = id; return true; };
const hop = (id, word, x, y, snd = 'pon') => (a) => { a.act(id, 'jump', 700); a.snd(snd); a.float(x, y, word); };

const park = (y = 430) => field(-900, 1400, '#bfe6f5') + `<path d="M-1500 ${y - 90}q300 -110 620 -10t640 -20t620 0t620 -10t700 20v400h-3200z" fill="#a9d89a"/>` + field(y, 1500, '#8fcf7c') + field(y - 2, 7, LINE);
/** 地面を よこから みた ところ */
const under = (y) => field(-900, 1400, '#bfe6f5') + `<path d="M-1500 ${y - 70}q400 -70 800 0t800 -10t800 10t800 -10v200h-3200z" fill="#a9d89a"/>` + field(y, 1500, '#a77a50') + field(y, 40, '#7cc06a') + field(y - 2, 7, LINE);

// さがす場面：[なまえ, 絵, かくれる草の位置, 見つけたときの ひとこと]
const HIDE = [
  ['ミツバチ', () => hachi('joy'), 370, 300, 0.8], ['ちょうちょ', () => chou(), 640, 250, 1], ['てんとうむし', () => tentou(), 865, 420, 0.95],
  ['ダンゴムシ', () => dango(), 400, 610, 1], ['ミミズ', () => mimizu('joy'), 760, 650, 0.85],
];
const FLOWERS = [345, 515, 685, 855];
const LEAVES = [[350, 560], [560, 545], [790, 570], [450, 690], [700, 700]];
const LUMPS = [[340, 530], [500, 600], [660, 530], [820, 600], [400, 690], [600, 700], [780, 705]];
const RING = [['hana', 600, 165], ['hachi', 850, 390], ['dango', 600, 625], ['mimizu', 350, 390]];

export default {
  id: 'ikimono',
  title: 'いきものさがし',
  aim: 'ちいさな いきものの おはなし',
  cover: () => `<g transform="translate(-200 -100) scale(.667)">${park(480)}${at(420, 600, 1.1, hana('#f590ae', 130))}${at(790, 590, 1, hana('#fff', 110))}${at(590, 590, 1.5, mitsukeru('joy'))}${at(385, 345, 0.8, hachi('joy'))}</g>`,
  friends: ['mitsukeru', 'hachi'],
  names: { mitsukeru: 'ミツケル', hachi: 'ミツバチ' },
  lines: { mitsukeru: 'つぎは どんな いきものに あえるかな', hachi: 'はなから はなへ、きょうも いそがしいよ' },
  arrive: 'ミツケルと ミツバチが きた！',
  stage: 'hanabatake',
  highlights: [[3, 6.5], [4, 6.5], [5, 5.5], [7, 6], [8, 5]],
  spreads: [
    {
      cover: true, say: 'いきものさがし',
      draw: () => park(480) + `<text x="600" y="170" text-anchor="middle" class="title" style="font-size:92px">いきものさがし</text>` + at(330, 640, 1.2, hana('#f590ae', 130), 'hana') + at(870, 650, 1.1, hana('#fff', 130), 'hana2') + at(600, 650, 1.7, mitsukeru('smile'), 'mitsu') + at(335, 330, 0.7, hachi('smile'), 'hachi', 'float'),
      taps: {
        mitsu: hop('mitsu', 'よんで よんで！', 600, 720),
        hana: (a) => { a.act('hana', 'sway', 900); a.snd('fuu'); }, hana2: (a) => { a.act('hana2', 'sway', 900); a.snd('fuu'); },
        hachi: (a) => { a.act('hachi', 'boing'); a.snd('bun'); a.float(335, 270, 'ぶーん'); },
      },
    },
    {
      say: 'こうえんへ おさんぽ。あれ？ なにか うごいたよ',
      init: () => ({ n: 0 }),
      draw: () => park(450) + at(860, 150, 0.85, sun(), 'sun') + at(430, 640, 1.25, person({ shirt: '#f7a541' }), 'ko') + at(740, 620, 1.9, kusa(), 'kusa') + at(300, 700, 0.95, hana('#f590ae', 100), 'hana') + at(890, 715, 0.95, hana('#fff', 90), 'hana2'),
      enter: (a) => a.later(700, () => a.act('kusa', 'shiver', 900)),
      taps: {
        kusa: (a) => { a.act('kusa', 'shiver', 900); a.snd('fuu'); a.float(740, 420, 'がさ がさ'); },
        ko: hop('ko', 'なにかな？', 430, 270),
        sun: (a) => { a.act('sun', 'boing'); a.snd('kira'); a.float(850, 310, 'ぽか ぽか'); },
        hana: (a) => { a.act('hana', 'sway', 900); a.snd('fuu'); }, hana2: (a) => { a.act('hana2', 'sway', 900); a.snd('fuu'); },
      },
    },
    {
      say: 'こんにちは！ ミツケルだよ。ちいさな いきものを いっしょに さがそう！',
      draw: (st) => park(450) + (st.out ? at(600, 610, 1.9, mitsukeru('joy'), 'mitsu', 'grow') : '') + at(600, 690, 2.4, kusa(), 'kusa') + at(330, 690, 1, hana('#f590ae', 100), 'hana') + at(880, 690, 1, hana('#fff', 100), 'hana2'),
      enter: (a) => a.later(500, () => a.page.out(a)),
      out(a) { if (a.st.out) return; a.st.out = true; a.redraw(); a.snd('kira'); a.spark(600, 330, 12); },
      taps: {
        mitsu: hop('mitsu', 'めが いいんだ！', 600, 150),
        kusa: (a) => { a.page.out(a); a.act('kusa', 'shiver', 900); a.snd('fuu'); },
        hana: (a) => { a.act('hana', 'sway', 900); a.snd('fuu'); }, hana2: (a) => { a.act('hana2', 'sway', 900); a.snd('fuu'); },
      },
    },
    {
      // アクション：むしめがねを うごかして さがす。草を さわるだけでも みつかる
      lens: true,
      say: 'むしめがねで、くさや はなの かげを のぞいてみて',
      init: () => ({ got: {}, lens: [600, 470] }),
      spots: HIDE.map(([, , x, y]) => [x, y]),
      draw: (st) => park(330) + field(560, 1500, '#a77a50') + field(558, 7, LINE) + field(565, 26, '#7cc06a') +
        [[300, 540, '#f590ae'], [500, 545, '#fff'], [960, 545, '#f590ae'], [720, 540, '#fdd15c']].map(([x, y, c]) => at(x, y, 0.95, hana(c, 110, '#f7a541'))).join('') +
        HIDE.map(([, art, x, y, s], i) => (st.got['z' + i] ? at(x, y, s * 1.15, art(), 'z' + i, st.last === 'z' + i ? 'grow' : '') : at(x, y + 34, 1.05, kusa(i > 2 ? '#8a6a45' : '#5fae5c'), 'z' + i))).join('') +
        `<g class="lens" transform="translate(${st.lens[0]} ${st.lens[1]})" pointer-events="none">${mushimegane()}</g>`,
      any(a, id) {
        if (id[0] !== 'z') return;
        const [name, , x, y] = HIDE[+id[1]];
        if (!once(a, id)) { a.act(id, 'jump', 700); a.snd('pon'); a.float(x, y - 80, name); return; }
        if (a.st.demo) a.st.lens = [x, y];
        a.redraw(); a.snd('kira'); a.spark(x, y, 8); a.float(x, y - 80, name + '！');
        if (count(a.st) === HIDE.length) a.later(900, () => { a.snd('fan'); a.float(600, 130, 'ぜんぶ みつけた！'); a.spark(600, 400, 18); });
      },
      demo: [0, 1, 2, 3, 4].map((i) => [0.6 + i * 1, 'z' + i]),
    },
    {
      say: 'ミツバチは、はなの こなを はこぶよ。すると、おいしい みが なるんだ',
      init: () => ({ got: {}, bee: [600, 230], line: [] }),
      draw: (st) => park(430) + at(880, 140, 0.7, sun()) + FLOWERS.map((x, i) => at(x, 690, 1.35, st.got['f' + i] === 2 ? ichigo(130) : hana('#fff', 130), 'f' + i, st.last === 'f' + i ? 'grow' : '')).join('') + at(st.bee[0], st.bee[1], 1, hachi('joy'), 'hachi', 'buzz'),
      any(a, id) {
        if (id[0] !== 'f') return;
        if (a.st.got[id]) { a.act(id, 'sway', 900); a.snd('fuu'); return; }
        a.st.got[id] = 1; a.st.line.push(+id[1]);
        if (!a.st.busy) a.page.go(a);
      },
      go(a) {
        const i = a.st.line.shift();
        if (i === undefined) { a.st.busy = false; return; }
        a.st.busy = true; a.snd('bun');
        a.fly('hachi', a.st.bee, [FLOWERS[i], 440], 520, () => {
          a.st.bee = [FLOWERS[i], 440]; a.st.got['f' + i] = 2; a.st.last = 'f' + i;
          a.redraw(); a.snd('pon'); a.spark(FLOWERS[i], 520, 6);
          const all = [0, 1, 2, 3].every((k) => a.st.got['f' + k] === 2);
          a.float(FLOWERS[i], 330, all ? 'いちごが いっぱい！' : 'いちごに なった！');
          if (all) a.later(300, () => { a.snd('fan'); a.spark(600, 480, 16); });
          a.later(160, () => a.page.go(a));
        });
      },
      taps: { hachi: (a) => { a.act('hachi', 'boing'); a.snd('bun'); a.float(a.st.bee[0], a.st.bee[1] - 100, 'そっと みててね'); } },
      demo: [0, 1, 2, 3].map((i) => [0.5 + i * 1.1, 'f' + i]),
    },
    {
      sweep: true,
      say: 'ダンゴムシは、おちばを たべて つちに かえして くれるよ',
      init: () => ({ got: {} }),
      draw: (st) => park(400) + field(470, 1500, '#a77a50') + field(468, 7, LINE) + at(320, 440, 0.95, mitsukeru(count(st) === 5 ? 'joy' : 'smile'), 'mitsu') +
        LEAVES.map(([x, y], i) => at(x, y, 1.15, ochiba(st.got['l' + i] || 0, ['#e59a4a', '#e8c14d', '#d9694c'][i % 3]), 'l' + i, st.last === 'l' + i ? 'grow' : '')).join('') +
        [[455, 580], [680, 600], [890, 690]].map(([x, y], i) => at(x, y, 0.95, dango(!!st['m' + i]), 'd' + i)).join(''),
      any(a, id) {
        const i = +id[1];
        if (id[0] === 'd') { a.st['m' + i] = !a.st['m' + i]; a.redraw(); a.act(id, 'boing'); a.snd('pon'); a.float([455, 680, 890][i], [480, 500, 590][i], a.st['m' + i] ? 'ころん！' : 'ひょこ'); return; }
        if (id[0] !== 'l' || a.st.got[id]) return;
        const me = a.page;
        a.st.got[id] = 1; a.st.last = id; a.redraw(); a.snd('paku'); a.float(LEAVES[i][0], LEAVES[i][1] - 80, 'もぐ もぐ');
        a.later(800, () => {
          if (a.page !== me) return;
          a.st.got[id] = 2; a.st.last = id; a.redraw(); a.snd('pon');
          if (count(a.st) === 5 && Object.values(a.st.got).every((v) => v === 2)) { a.snd('fan'); a.float(600, 330, 'いい つちに なった！'); a.spark(600, 560, 14); }
        });
      },
      taps: { mitsu: hop('mitsu', 'おそうじ やさん だね', 420, 200) },
      demo: [0, 1, 2, 3, 4].map((i) => [0.5 + i * 0.65, 'l' + i]),
    },
    {
      sweep: true,
      say: 'ミミズは つちを もぐって ふかふかに。すると、また はなが さくよ',
      init: () => ({ got: {} }),
      draw: (st) => under(400) + [345, 515, 685, 855].map((x, i) => (count(st) >= 7 ? at(x, 405, 1, hana(['#f590ae', '#fff', '#fdd15c', '#f590ae'][i], 130, '#f7a541'), 'h' + i, st.bloom ? '' : 'grow') : count(st) > i + 1 ? at(x, 405, 0.6, hana('#8ccb6e', 50, '#8ccb6e'), 'h' + i) : '')).join('') +
        LUMPS.map(([x, y], i) => (st.got['t' + i]
          ? `<g transform="translate(${x} ${y})"><path d="M-74 10q36 -40 74 0t74 0" fill="none" stroke="#7a5535" stroke-width="42" stroke-linecap="round"/><path d="M-50 4h0M4 8h0M52 6h0" stroke="#c79a6b" stroke-width="12" stroke-linecap="round"/></g>`
          : at(x, y, 1, `<path d="M-60 30c-14 -44 10 -66 50 -64c44 -6 78 16 66 62c-30 14 -84 14 -116 2z" fill="#7a5a45" stroke="${LINE}" stroke-width="7"/><path d="M-26 -8l18 12M14 -14l10 18" stroke="#5a4031" stroke-width="7" stroke-linecap="round"/>`, 't' + i))).join('') +
        (st.last ? (([x, y]) => at(x, y + 26, 0.72, mimizu('joy'), 'mimi', 'grow'))(LUMPS[+st.last[1]]) : at(600, 625, 0.8, mimizu('smile'), 'mimi')),
      any(a, id) {
        if (id[0] === 'h') { a.act(id, 'sway', 900); a.snd('fuu'); return; }
        if (id[0] !== 't' || !once(a, id)) return;
        const [x, y] = LUMPS[+id[1]];
        a.redraw(); a.snd('pon'); a.float(x, y - 110, 'もぐ もぐ');
        if (count(a.st) === 7) { a.st.bloom = true; a.later(300, () => { a.snd('fan'); a.float(600, 170, 'さいた！'); a.spark(600, 300, 16); }); }
      },
      taps: { mimi: (a) => { a.act('mimi', 'boing'); a.snd('pon'); } },
    },
    {
      say: 'ちいさくても、みんな だいじな おしごと。ぐるっと つながって いるんだね',
      init: () => ({ got: {} }),
      draw: (st) => field(-900, 2600, '#d9f0c9') + `<circle cx="600" cy="390" r="245" fill="#eef9e2" stroke="#fff" stroke-width="34"/>` +
        RING.map(([id], i) => st.got[id] ? `<path d="M600 145a245 245 0 0 1 245 245" transform="rotate(${i * 90} 600 390)" fill="none" stroke="#fdc94a" stroke-width="22" stroke-linecap="round"/><path d="M-20 -22l34 22l-34 22" transform="rotate(${i * 90} 600 390) translate(773 217) rotate(45)" fill="none" stroke="#ef8a3c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>` : '').join('') +
        at(600, 465, 1, mitsukeru(count(st) === 4 ? 'joy' : 'smile'), 'mitsu') +
        RING.map(([id, x, y]) => at(x, y, 1, `<circle r="92" fill="#fff" stroke="${LINE}" stroke-width="8"/>` + { hana: at(0, 74, 0.86, hana('#f590ae', 100)), hachi: at(6, 12, 0.88, hachi('joy')), dango: at(0, 30, 1, dango()), mimizu: at(0, 56, 0.86, mimizu('joy')) }[id], id)).join(''),
      any(a, id) {
        const i = RING.findIndex(([k]) => k === id);
        if (i < 0) return;
        if (once(a, id)) a.redraw();
        a.act(id, 'boing'); a.snd('kira');
        a.float(RING[i][1], RING[i][2] + (i === 2 ? -108 : 140), ['みつを どうぞ', 'みを つくるよ', 'おちばを つちに', 'つちを ふかふかに'][i]);
        if (count(a.st) === 4 && !a.st.done) { a.st.done = true; a.later(1200, () => { a.snd('fan'); a.spark(600, 390, 20); a.act('mitsu', 'jump', 700); a.float(600, 300, 'つながった！'); }); }
      },
      taps: { mitsu: hop('mitsu', 'みんな すごい！', 600, 300) },
      demo: RING.map(([id], i) => [0.5 + i * 0.95, id]),
    },
    {
      say: 'いしの したは、みんなの おうち。そっと みたら、そっと もどそうね',
      init: () => ({ up: {}, back: {} }),
      draw: (st) => park(400) + field(520, 1500, '#a77a50') + field(518, 7, LINE) + at(600, 480, 1.05, mitsukeru(count({ got: st.back }) === 2 ? 'joy' : 'smile'), 'mitsu') +
        `<ellipse cx="370" cy="664" rx="130" ry="38" fill="#7e5b3b"/><ellipse cx="810" cy="684" rx="150" ry="42" fill="#d2a878"/>` +
        (st.up.s0 ? at(330, 672, 0.8, dango()) + at(420, 680, 0.6, dango()) : '') + (st.up.s1 ? at(760, 684, 0.9, ari()) + at(830, 692, 0.9, ari()) + at(890, 678, 0.9, ari()) : '') +
        `<g transform="translate(${st.up.s0 ? 330 : 370} ${st.up.s0 ? 580 : 680}) rotate(${st.up.s0 ? -24 : 0})">${at(0, 0, 1.15, ishi(), 's0')}</g><g transform="translate(${st.up.s1 ? 840 : 810} ${st.up.s1 ? 590 : 700}) rotate(${st.up.s1 ? 16 : 0})">${at(0, 0, 1.05, maruta(), 's1')}</g>`,
      any(a, id) {
        if (id[0] !== 's') return;
        const x = id === 's0' ? 370 : 810, up = (a.st.up[id] = !a.st.up[id]);
        if (!up) a.st.back[id] = true;
        a.redraw(); a.act(id, 'boing'); a.snd(up ? 'fuu' : 'pon');
        a.float(600, 215, up ? (id === 's0' ? 'ダンゴムシの おうち！' : 'アリの おうち！') : 'そっと もどしたよ');
        if (!up && a.st.back.s0 && a.st.back.s1 && !a.st.done) { a.st.done = true; a.later(1700, () => { a.snd('fan'); a.float(600, 215, 'ありがとう！'); a.voice('ありがとう！'); a.spark(600, 420, 16); }); }
      },
      taps: { mitsu: hop('mitsu', 'おじゃまします', 600, 250) },
      demo: [[0.6, 's0'], [2.2, 's0']],
    },
    {
      end: true, say: 'また あおうね！ ミツケルと ミツバチが なかまに なったよ',
      draw: () => field(-900, 2600, '#cdeaf7') + `<g fill="#e6f6fc">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; const p = (r, d) => `${600 + Math.cos(a + d) * r} ${430 + Math.sin(a + d) * r}`; return `<path d="M600 430L${p(1900, -0.12)}L${p(1900, 0.12)}z"/>`; }).join('')}</g>` +
        at(440, 660, 1.9, mitsukeru('joy'), 'mitsu') + at(840, 320, 1.3, hachi('joy'), 'hachi', 'float'),
      enter: (a) => { a.snd('fan'); a.spark(600, 300, 18); },
      taps: { mitsu: hop('mitsu', 'ミツケル', 440, 240), hachi: (a) => { a.act('hachi', 'boing'); a.snd('bun'); a.float(830, 480, 'ミツバチ'); } },
    },
  ],
  look: 'つぎの おさんぽで、ちいさな いきものに あえるかな？',
  talk: 'ダンゴムシは、なにを して くれるんだっけ？',
  ask: { who: 'mitsukeru', line: 'きょう、おそとで いきものを みつけた？ とりさんでも いいよ', label: 'いきもの、みつけた！', yes: 'みつけた！' },
};

// 絵本「ごはんのたび」。見開きを上から順に並べたもの。
//   say    ナレーション（ごはんちゃんが話す、ひらがなの短い文）
//   draw   絵（st は この見開きの状態）
//   taps   さわったとき（a は app.js の道具：音・きらきら・動き）。id が無いときは any
//   demo   「みてみて」で自動でさわる順（秒, id）
//
// 伝えたいこと：ごはんは げんきの もと。食卓に届くまでに たくさんの人が がんばっている。だから のこさず たべようね。
// 農家さんの仕事は 子どもが自分の手でやる（うえる・ぬく・かる）。大変さは ことばでなく手でわかるように。
// 途中でやめても、さわらなくても 先へめくれる。
import { at, field, bowl, wan, soup, chopsticks, okome, nouka, person, weed, taba, fukuro, machine, truck, shop, power, sun, cloud, ine, kid, grain, cat, table, LINE } from '../art.js';

const HOME = [[355, 500], [405, 462], [420, 530], [470, 490], [480, 550], [535, 462], [545, 525], [595, 498]];
const PAD = [[345, 570], [515, 570], [685, 570], [855, 570], [345, 700], [515, 700], [685, 700], [855, 700]];
const WEEDS = [[430, 600], [600, 640], [770, 600], [430, 725], [770, 725]];
const REAP = [[330, 610], [465, 610], [600, 610], [735, 610], [870, 610]];

/** 田んぼの けしき。c は 水や土の色 */
const paddy = (c, hill = '#a9d89a') => field(-900, 1400, '#bfe6f5') + `<path d="M-1500 330q300 -110 620 -10t640 -20t620 0t620 -10t700 20v400h-3200z" fill="${hill}"/>` + field(440, 1500, c) + field(430, 26, '#7cc06a') + field(428, 7, LINE);
/** ぜんぶ さわったら 1回だけ */
const count = (st) => Object.keys(st.got).length;
const once = (a, id) => { if (a.st.got[id]) return false; a.st.got[id] = true; a.st.last = id; return true; };

export default {
  id: 'gohan',
  title: 'ごはんのたび',
  aim: 'ごはんを つくる ひとの おはなし',
  // 本だなの表紙（400×300）
  cover: () => `<g transform="translate(-200 -40) scale(.667)">${table(400)}${at(600, 400, 0.95, okome('joy'))}${at(600, 460, 1.2, bowl(1))}</g>`,
  friends: ['okome', 'nouka'],
  names: { okome: 'ごはんちゃん', nouka: 'のうかさん' },
  lines: { okome: 'ごはんを たべて げんき いっぱい！', nouka: 'おこめを たいせつに そだてて いるよ' },
  stage: 'tanbo',
  arrive: 'ごはんちゃんと のうかさんが きた！',
  highlights: [[3, 5], [4, 6], [6, 5.5], [9, 6], [10, 6.5]],
  spreads: [
    {
      cover: true, say: 'ごはんのたび',
      draw: () => table(470) + `<text x="600" y="170" text-anchor="middle" class="title">ごはんのたび</text>` +
        at(600, 420, 1.05, `<g class="peek">${okome('joy')}</g>`, 'okome') + at(600, 520, 1.35, bowl(1), 'bowl'),
      taps: {
        bowl: (a) => { a.act('okome', 'up', 1800); a.act('bowl', 'boing'); a.snd('pon'); a.float(600, 640, 'よんで よんで！'); },
        okome: (a) => a.tap('bowl'),
      },
    },
    {
      say: 'きょうの ごはんは ほっかほか。いただきます！',
      draw: () => table(430) + at(470, 520, 1, bowl(1), 'bowl') + at(745, 540, 1, soup(), 'soup') + at(880, 690, 1, chopsticks(), 'hashi') + at(325, 432, 0.95, cat(), 'cat'),
      taps: {
        bowl: (a) => { a.act('bowl', 'steamy', 2600); a.snd('fuu'); a.float(470, 300, 'ほか ほか'); },
        soup: (a) => { a.act('soup', 'steamy', 2600); a.snd('fuu'); a.float(745, 400, 'いい におい'); },
        hashi: (a) => { a.act('hashi', 'click', 900); a.snd('kachi'); a.float(860, 380, 'カチ カチ'); },
        cat: (a) => { a.act('cat', 'boing'); a.snd('nya'); a.float(325, 280, 'にゃあ'); },
      },
    },
    {
      say: 'こんにちは！ わたし、ごはんちゃん。ごはんは げんきの もとなんだよ',
      draw: (st) => table(470) + (st.out ? at(600, 445, 1.75, okome('joy'), 'okome', 'grow') : '') + at(600, 560, 1.45, bowl(1), 'bowl'),
      enter: (a) => a.later(500, () => a.page.out(a)),
      out(a) { if (a.st.out) return; a.st.out = true; a.redraw(); a.snd('kira'); a.spark(600, 280, 12); },
      taps: {
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(600, 80, 'ごはんちゃんだよ！'); },
        bowl: (a) => { a.page.out(a); a.act('bowl', 'steamy', 2600); a.snd('fuu'); },
      },
    },
    {
      say: 'たべると、はしる ちから、かんがえる ちから、ぽかぽかの からだに なるよ',
      init: () => ({ got: {} }),
      draw: (st) => field(-900, 1500, '#fff1cb') + `<circle cx="600" cy="420" r="330" fill="#ffe3a3"/>` + field(640, 1500, '#a9d89a') + field(638, 7, LINE) +
        at(600, 690, 1.25, person({ shirt: '#f7a541', mood: count(st) ? 'joy' : 'smile' }), 'ko') + at(850, 700, 0.95, okome('joy'), 'okome') +
        [['run', 345, 330], ['think', 600, 140], ['warm', 855, 330]].map(([k, x, y]) => at(x, y, st.got[k] ? 1.12 : 1, power(k), k)).join(''),
      taps: {
        run: (a) => a.page.go(a, 'run', 'dash', 'はしる ちから！', 345, 490),
        think: (a) => a.page.go(a, 'think', 'boing', 'かんがえる ちから！', 600, 285),
        warm: (a) => a.page.go(a, 'warm', 'jump', 'ぽかぽか！', 855, 490),
        ko: (a) => { a.act('ko', 'jump', 700); a.snd('pon'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(850, 470, 'げんき いっぱい！'); },
      },
      go(a, id, move, word, x, y) {
        if (once(a, id)) a.redraw();
        a.act(id, 'boing'); a.act('ko', move, 900); a.snd('kira'); a.float(x, y, word);
        if (count(a.st) === 3 && !a.st.done) { a.st.done = true; a.later(900, () => { a.snd('fan'); a.spark(600, 450, 16); }); }
      },
      demo: [[0.5, 'run'], [1.7, 'think'], [2.9, 'warm']],
    },
    {
      sweep: true,
      say: 'おこめは たんぼで うまれるの。はる、のうかさんが なえを うえるよ',
      init: () => ({ got: {} }),
      draw: (st) => paddy('#8ecbe2') + at(880, 170, 0.8, sun()) + at(330, 470, 0.95, nouka(count(st) === 8 ? 'joy' : 'smile'), 'nouka') + at(820, 462, 0.62, okome('joy'), 'okome') +
        PAD.map(([x, y], i) => `<g transform="translate(${x} ${y})"><ellipse rx="58" ry="19" fill="#7a5c40" opacity="${st.got['p' + i] ? 0.35 : 0.6}"/></g>` + at(x, y, 1.5, `<rect x="-52" y="-62" width="104" height="82" fill="transparent"/>` + (st.got['p' + i] ? ine(0) : `<ellipse rx="30" ry="9" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 9"/>`), 'p' + i, st.last === 'p' + i ? 'grow' : '')).join(''),
      any(a, id) {
        if (id[0] !== 'p') return;
        if (!once(a, id)) { a.act(id, 'sway', 900); return; }
        a.redraw(); a.act('nouka', 'work', 500); a.snd('pon');
        const i = +id.slice(1);
        if (count(a.st) === 8) { a.later(300, () => { a.snd('fan'); a.float(600, 300, 'ぜんぶ うえた！'); a.spark(600, 560, 14); }); }
        else a.float(PAD[i][0], PAD[i][1] - 110, 'よいしょ');
      },
      taps: {
        nouka: (a) => { a.act('nouka', 'work', 500); a.snd('pon'); a.float(400, 170, 'ひとつずつ、ていねいに'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(820, 320, 'おてつだい して！'); },
      },
      demo: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [0.5 + i * 0.5, 'p' + i]),
    },
    {
      sweep: true,
      say: 'なつ。あつい ひも、くさを ぬいて まもって くれるんだ',
      init: () => ({ got: {} }),
      draw: (st) => paddy('#8ecbe2', '#8fcf83') + at(860, 160, 1.05, sun(), 'sun') + at(330, 470, 0.95, nouka(count(st) === 5 ? 'joy' : 'smile', count(st) < 5), 'nouka') +
        [[345, 590], [515, 590], [685, 590], [855, 590], [345, 715], [515, 715], [600, 740], [685, 715], [855, 715]].map(([x, y], i) => at(x, y, 0.85, ine(2), 'ine' + i)).join('') +
        WEEDS.map(([x, y], i) => st.got['w' + i] ? '' : at(x, y, 1.1, weed(), 'w' + i)).join(''),
      any(a, id) {
        if (id.startsWith('ine')) { a.act(id, 'sway', 900); a.snd('fuu'); return; }
        if (id[0] !== 'w' || !once(a, id)) return;
        const i = +id.slice(1);
        a.act(id, 'pull', 450); a.act('nouka', 'work', 500); a.snd('paku');
        a.float(WEEDS[i][0], WEEDS[i][1] - 120, 'すぽん！');
        if (count(a.st) === 5) a.later(700, () => { a.snd('fan'); a.float(600, 300, 'きれいに なった！'); a.spark(600, 560, 14); });
        a.later(430, () => a.redraw());
      },
      taps: {
        sun: (a) => { a.act('sun', 'boing'); a.snd('kira'); a.float(840, 320, 'かん かん'); },
        nouka: (a) => { a.act('nouka', 'work', 500); a.snd('fuu'); a.float(370, 170, 'ふう、あついなあ'); },
      },
      demo: [0, 1, 2, 3, 4].map((i) => [0.6 + i * 0.7, 'w' + i]),
    },
    {
      sweep: true,
      say: 'あき。きんいろに みのったら、いねかりだよ',
      init: () => ({ got: {} }),
      draw: (st) => paddy('#96694a', '#e3bd6a') + at(860, 150, 0.8, cloud()) + at(330, 468, 0.95, nouka(count(st) ? 'joy' : 'smile'), 'nouka') + at(820, 462, 0.62, okome('joy'), 'okome') +
        REAP.map(([x, y], i) => st.got['r' + i] ? at(x, y + 90, 1.15, taba(), 'r' + i, st.last === 'r' + i ? 'grow' : '') : at(x, y + 90, 1.15, `<rect x="-56" y="-215" width="112" height="225" fill="transparent"/>${ine(3)}`, 'r' + i)).join(''),
      any(a, id) {
        if (id[0] !== 'r') return;
        if (!once(a, id)) { a.act(id, 'sway', 900); return; }
        a.redraw(); a.act('nouka', 'work', 500); a.snd('kachi');
        const i = +id.slice(1);
        if (count(a.st) === 5) a.later(300, () => { a.snd('fan'); a.float(600, 300, 'たくさん とれた！'); a.spark(600, 560, 16); });
        else a.float(REAP[i][0], 450, 'ザクッ');
      },
      taps: {
        nouka: (a) => { a.act('nouka', 'jump', 700); a.snd('pon'); a.float(400, 170, 'おおきく なったなあ'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(820, 320, 'やったあ！'); },
      },
      demo: [0, 1, 2, 3, 4].map((i) => [0.6 + i * 0.7, 'r' + i]),
    },
    {
      say: 'かたい かわを とって、まっしろな おこめに するよ',
      init: () => ({ n: 0 }),
      draw: (st) => field(-900, 1500, '#dcebf0') + field(600, 1500, '#c9b79c') + field(598, 8, LINE) + at(330, 690, 1.05, person({ hat: 'white', shirt: '#fffdf3', mood: st.n === 3 ? 'joy' : 'smile' }), 'hito') +
        at(580, 680, 1.15, machine(), 'kikai') + at(860, 700, 1.1, fukuro(st.n / 3), 'fukuro') + (st.n === 3 ? at(860, 520, 0.75, okome('joy'), 'okome', 'grow') : ''),
      taps: {
        kikai: (a) => {
          const more = a.st.n < 3;
          if (more) { a.st.n++; a.redraw(); }
          a.act('kikai', 'rumble', 900); a.snd('kachi'); a.float(580, 250, 'ガタ ゴト');
          if (more && a.st.n === 3) a.later(600, () => { a.snd('fan'); a.float(800, 330, 'まっしろ！'); a.spark(860, 480, 12); });
        },
        fukuro: (a) => a.tap('kikai'),
        hito: (a) => { a.act('hito', 'work', 500); a.snd('pon'); a.float(360, 370, 'きれいに するよ'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); },
      },
      demo: [[0.5, 'kikai'], [1.6, 'kikai'], [2.7, 'kikai']],
    },
    {
      say: 'トラックで はこんで、おみせに ならぶよ',
      init: () => ({ n: 0 }),
      draw: (st) => field(-900, 1500, '#bfe6f5') + `<path d="M-1500 420q300 -110 620 -10t640 -20t620 0t620 -10t700 20v400h-3200z" fill="#a9d89a"/>` + field(520, 1500, '#a9d89a') + field(570, 1500, '#8f8a8c') + field(568, 7, LINE) +
        `<path d="M-1400 690h4000" stroke="#fff" stroke-width="12" stroke-dasharray="70 50"/>` + at(790, 560, 1.05, shop(st.n), 'mise') + at(400, 640, 1, truck(), 'truck'),
      taps: {
        truck: (a) => { if (a.st.go) return; a.st.go = true; a.act('truck', 'drive', 1900); a.snd('truck'); a.float(400, 420, 'ブッブー'); a.later(1000, () => { if (a.st.n < 3) a.st.n++; a.snd('pon'); a.float(790, 200, 'どうぞ！'); }); a.later(1900, () => { a.st.go = false; a.redraw(); if (a.st.n === 3) a.act('mise', 'boing'); }); },
        mise: (a) => { a.act('mise', 'boing'); a.snd('kira'); a.float(790, 200, 'いらっしゃい！'); },
      },
      demo: [[0.5, 'truck']],
    },
    {
      say: 'この ごはんは、みんなが がんばって とどけて くれたんだよ',
      init: () => ({ got: {} }),
      draw: (st) => table(480) + [
        ['h0', 325, { hat: 'straw', shirt: '#7cc06a', towel: true }], ['h1', 508, { hat: 'white', shirt: '#fffdf3' }], ['h2', 692, { hat: 'cap', shirt: '#7cb7dd' }], ['h3', 875, { shirt: '#ef8f7a', apron: true }],
      ].map(([id, x, p]) => at(x, 500, 1.05, person({ ...p, mood: st.got[id] ? 'joy' : 'smile' }), id)).join('') + field(480, 1400, '#e2a868') + field(480, 12, LINE) + field(690, 7, '#cf9150') + at(600, 600, 0.95, bowl(1), 'bowl') + at(860, 715, 0.8, okome('joy'), 'okome'),
      any(a, id) {
        if (id[0] !== 'h') return;
        const i = +id[1];
        if (once(a, id)) a.redraw();
        a.act(id, 'jump', 700); a.snd('kira');
        a.float([325, 508, 692, 875][i], [150, 90, 150, 90][i], ['たいせつに そだてたよ', 'きれいに したよ', 'おとどけ したよ', 'おいしく たいたよ'][i]);
        if (count(a.st) === 4 && !a.st.done) { a.st.done = true; a.later(1200, () => { a.snd('fan'); a.spark(600, 420, 18); a.float(600, 440, 'ありがとう！'); a.voice('ありがとう！'); }); }
      },
      taps: {
        bowl: (a) => { a.act('bowl', 'steamy', 2600); a.snd('fuu'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(860, 540, 'みんな すごいね'); },
      },
      demo: [[0.5, 'h0'], [1.6, 'h1'], [2.7, 'h2'], [3.8, 'h3']],
    },
    {
      action: true,
      say: '「ありがとう」の きもちで、のこさず たべようね！',
      init: () => ({ grains: HOME.map(([x, y]) => ({ x, y, eaten: false })) }),
      draw: (st) => table(400) + at(310, 412, 0.7, okome('joy'), 'okome') + at(475, 500, 1, wan(), 'wan') + at(810, 330, 1, kid(), 'kid') +
        st.grains.map((g, i) => g.eaten ? '' : at(g.x, g.y, 1.15, grain(), 'g' + i, 'grain')).join('') + `<g class="tool" style="display:none">${chopsticks()}</g>`,
      taps: {
        kid: (a) => { a.act('kid', 'munch', 700); a.snd('pon'); a.float(810, 160, 'あーん'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(330, 240, 'めしあがれ！'); },
      },
      mouth: [810, 386],
      clean: (a) => { a.act('wan', 'boing'); a.act('okome', 'jump', 700); a.float(475, 520, 'ぴっかぴか！'); a.spark(475, 480, 14); },
      demo: [0, 3, 6, 1, 4, 7, 2, 5].map((i, k) => [0.4 + k * 0.5, 'g' + i]),
    },
    {
      end: true, say: 'ごちそうさまでした！ ごはんちゃんと のうかさんが なかまに なったよ',
      draw: () => field(-900, 2600, '#ffe3a3') + `<g fill="#fff1cb">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; const p = (r, d) => `${600 + Math.cos(a + d) * r} ${430 + Math.sin(a + d) * r}`; return `<path d="M600 430L${p(1900, -0.12)}L${p(1900, 0.12)}z"/>`; }).join('')}</g>` +
        at(430, 660, 1.8, okome('joy'), 'okome') + at(765, 660, 1.6, nouka('joy'), 'nouka'),
      enter: (a) => { a.snd('fan'); a.spark(600, 300, 18); },
      taps: {
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(430, 240, 'ごはんちゃん'); },
        nouka: (a) => { a.act('nouka', 'jump', 700); a.snd('pon'); a.float(765, 200, 'のうかさん'); },
      },
    },
  ],
  // 本を閉じたあとの ひとこと。記録はしない
  look: 'つぎの ごはん、おちゃわんを ぴかぴかに できるかな？',
  // みてみて のあと、親子で話すひとこと
  talk: 'ごはんは、だれが がんばって つくって くれたかな？',
  // やってみよう（任意）：島で ごはんちゃんが 1日1回だけ頼む
  ask: { who: 'okome', line: 'きょうの ごはん、のこさず たべて ぴかぴかに できた？', label: 'ごちそうさま', yes: 'できたよ！' },
};

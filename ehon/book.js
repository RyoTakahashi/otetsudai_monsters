// 絵本「ごはんのたび」。見開きを上から順に並べたもの。
//   say    ナレーション（ひらがなの短い文）
//   draw   絵（st は この見開きの状態）
//   taps   さわったとき（a は app.js の道具：音・きらきら・動き）
//   demo   「みてみて」で自動でさわる順（秒, id）
// 正解も失敗もない。どの見開きも、何もさわらずに めくれる。
import { at, field, bowl, soup, chopsticks, plate, okome, nokosare, mimizu, sun, cloud, ine, kid, grain, butterfly, cat, table, LINE } from './art.js';

const HOME = [[330, 505], [395, 455], [455, 512], [520, 450], [560, 520], [425, 550], [500, 565], [605, 470]];

const field3 = () => field(-900, 1400, '#bfe6f5') + `<path d="M-1500 430q300 -110 620 -10t640 -20t620 0t620 -10t700 20v400h-3200z" fill="#a9d89a"/>` + field(500, 1400, '#9a7550') + field(500, 40, '#b58a60') + field(498, 7, LINE);

export default {
  id: 'gohan',
  title: 'ごはんのたび',
  friends: ['okome', 'nokosare'],
  spreads: [
    {
      cover: true, say: 'ごはんのたび',
      draw: () => table(470) + `<text x="600" y="170" text-anchor="middle" class="title">ごはんのたび</text>` +
        at(600, 420, 1.05, `<g class="peek">${okome('joy')}</g>`, 'okome') + at(600, 520, 1.35, bowl(1), 'bowl'),
      taps: {
        bowl: (a) => { a.act('okome', 'up', 1800); a.act('bowl', 'boing'); a.snd('pon'); a.voice('いただきます！'); a.float(600, 640, 'いただきます！'); },
        okome: (a) => a.tap('bowl'),
      },
    },
    {
      say: 'きょうも ごはんの じかん',
      draw: () => table(430) + at(470, 520, 1, bowl(1), 'bowl') + at(745, 540, 1, soup(), 'soup') + at(880, 690, 1, chopsticks(), 'hashi') + at(325, 432, 0.95, cat(), 'cat'),
      taps: {
        bowl: (a) => { a.act('bowl', 'steamy', 2600); a.snd('fuu'); a.float(470, 300, 'ほか ほか'); },
        soup: (a) => { a.act('soup', 'steamy', 2600); a.snd('fuu'); a.float(745, 400, 'ふわあ'); },
        hashi: (a) => { a.act('hashi', 'click', 900); a.snd('kachi'); a.float(860, 380, 'カチ カチ'); },
        cat: (a) => { a.act('cat', 'boing'); a.snd('nya'); a.float(300, 280, 'にゃあ'); },
      },
      demo: [[0.6, 'bowl'], [2.2, 'hashi']],
    },
    {
      say: 'ぼくは おこめ。たんぼから きたよ',
      draw: (st) => table(500) + `<g transform="translate(720 90)"><g class="h" data-h="window"><rect x="-6" y="-6" width="232" height="302" rx="18" fill="#fff" stroke="${LINE}" stroke-width="9"/><rect x="14" y="14" width="192" height="262" rx="8" fill="${st.open ? '#bfe6f5' : '#5c6fa8'}"/>
        ${st.open ? `<path d="M14 150q60 -40 110 -10t82 0v136h-192z" fill="#a9d89a"/><path d="M14 190h192v86h-192z" fill="#7cc06a"/>${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `<path d="M${36 + c * 38} ${216 + r * 24}q-3 -10 -8 -16M${36 + c * 38} ${216 + r * 24}q3 -10 8 -16" stroke="#4c9a4a" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')).join('')}<circle cx="164" cy="58" r="24" fill="#fdd15c"/>` : `<circle cx="150" cy="70" r="24" fill="#fff3c4"/><path d="M50 60h0M90 110h0M60 170h0M160 160h0" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`}
        <path d="M110 14v262M14 145h192" stroke="#fff" stroke-width="10"/></g></g>` +
        at(430, 640, 1.75, okome('smile'), 'okome') + (st.open ? at(640, 200, 0.9, butterfly(), 'chou', 'flutter') : ''),
      taps: {
        window: (a) => { a.st.open = !a.st.open; a.redraw(); a.snd(a.st.open ? 'kira' : 'pon'); a.act('window', 'boing'); if (a.st.open) a.float(830, 60, 'たんぼだ！'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(430, 250, 'こんにちは！'); a.voice('こんにちは'); },
        chou: (a) => { a.act('chou', 'loop', 1600); a.snd('kira'); },
      },
      demo: [[0.8, 'okome'], [2.2, 'window']],
    },
    {
      say: 'おひさまと あめと つちが ぼくを そだてたんだ',
      init: () => ({ stage: 0, got: {} }),
      draw: (st) => field3() + at(385, 150, 1, cloud(), 'rain') + at(840, 150, 1, sun(), 'sun') +
        `<g transform="translate(600 640)"><g class="h" data-h="soil"><rect x="-330" y="-70" width="660" height="170" rx="60" fill="#7e5b3b"/><path d="M-250 -20h30M-120 40h34M20 -10h30M150 44h36M240 -14h26" stroke="#a57b52" stroke-width="12" stroke-linecap="round"/>${at(0, 26, 0.9, `<g class="blink"><circle cx="-22" r="8" fill="#fff3dc"/><circle cx="22" r="8" fill="#fff3dc"/></g><path d="M-10 16q10 10 20 0" fill="none" stroke="#fff3dc" stroke-width="6" stroke-linecap="round"/>`)}</g></g>` +
        [330, 465, 600, 735, 870].map((x, i) => at(x, 560 + (i % 2) * 14, 1.05, ine(st.stage), 'ine' + i, 'grow')).join('') +
        (st.stage === 3 ? at(600, 560, 0.72, okome('joy'), 'okome', 'grow') : ''),
      taps: {
        rain: (a) => a.page.feed(a, 'rain', 'ame', 'ざあ ざあ', 385),
        sun: (a) => a.page.feed(a, 'sun', 'kira', 'ぽか ぽか', 840),
        soil: (a) => a.page.feed(a, 'soil', 'pon', 'ふか ふか', 600),
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); },
        ine0: (a) => a.page.rustle(a, 0), ine1: (a) => a.page.rustle(a, 1), ine2: (a) => a.page.rustle(a, 2), ine3: (a) => a.page.rustle(a, 3), ine4: (a) => a.page.rustle(a, 4),
      },
      rustle(a, i) { a.act('ine' + i, 'sway', 900); a.snd('fuu'); },
      feed(a, id, snd, word, x) {
        const fresh = !a.st.got[id];
        a.st.got[id] = true;
        a.st.stage = Object.keys(a.st.got).length;
        if (fresh) a.redraw();
        a.act(id, id === 'rain' ? 'raining' : 'boing', 1600);
        a.snd(snd);
        a.float(x, id === 'soil' ? 700 : 300, word);
        if (fresh && a.st.stage === 3) { a.later(500, () => { a.snd('fan'); a.spark(600, 380, 12); a.float(600, 300, 'そだった！'); }); }
      },
      demo: [[0.6, 'rain'], [2, 'sun'], [3.4, 'soil']],
    },
    {
      say: 'あれ？ おさらの はしに だれか いるよ',
      draw: () => table(380) + at(600, 560, 2, plate(180), 'plate') + at(800, 560, 1.15, nokosare('sad'), 'noko') + at(400, 590, 1.15, okome('smile'), 'okome'),
      taps: {
        noko: (a) => { a.act('noko', 'shiver', 900); a.snd('shon'); a.float(800, 380, 'しょんぼり…'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(400, 330, 'だいじょうぶ？'); },
        plate: (a) => { a.act('plate', 'boing'); a.snd('kachi'); a.spark(600, 640, 5); },
      },
      demo: [[1, 'noko'], [2.6, 'okome']],
    },
    {
      action: true,
      say: 'いっしょに ぺろり しよう！ すきな ぶんだけで いいよ',
      init: () => ({ grains: HOME.map(([x, y]) => ({ x, y, eaten: false })) }),
      draw: (st) => table(400) + at(470, 520, 2.05, plate(135)) + at(810, 330, 1, kid(), 'kid') +
        st.grains.map((g, i) => g.eaten ? '' : at(g.x, g.y, 1.15, grain(), 'g' + i, 'grain')).join('') + `<g class="tool" style="display:none">${chopsticks()}</g>`,
      taps: { kid: (a) => { a.act('kid', 'munch', 700); a.snd('pon'); a.float(810, 160, 'あーん'); } },
      mouth: [810, 386],
      demo: [[0.8, 'g3'], [1.6, 'g0'], [2.4, 'g6'], [3.2, 'g5']],
    },
    {
      say: 'ありがとう！',
      draw: () => field(-900, 2600, '#fbc9a5') + `<g fill="#fdd9bb"><circle cx="600" cy="400" r="560"/></g><circle cx="600" cy="400" r="380" fill="#feead2"/>` + at(600, 560, 2.1, nokosare('joy', true), 'noko', 'float') + at(330, 640, 1.05, okome('joy'), 'okome'),
      enter: (a) => a.later(300, () => a.tap('noko')),
      taps: {
        noko: (a) => { a.act('noko', 'jump', 800); a.snd('kira'); a.spark(600, 400, 16); a.voice('ありがとう'); },
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(330, 400, 'よかったね'); },
      },
      demo: [[2.2, 'okome']],
    },
    {
      say: 'たべきれない ぶんは つちに かえって、また めが でるよ',
      init: (all) => ({ up: {}, seeds: Math.max(3, Math.min(5, all.left ?? 3)) }),
      draw: (st) => field(-900, 1300, '#bfe6f5') + `<path d="M-1500 330q400 -70 800 0t800 -10t800 10t800 -10v200h-3200z" fill="#a9d89a"/>` + field(380, 1500, '#8c6743') + field(380, 46, '#7cc06a') + field(378, 7, LINE) +
        `<path d="M260 520h34M360 660h40M520 600h30M700 690h36M820 540h34M900 650h30M450 700h26" stroke="#b08a60" stroke-width="13" stroke-linecap="round"/>` +
        [...Array(st.seeds)].map((_, i) => { const x = 330 + i * (420 / (st.seeds - 1)); return `<g transform="translate(${x} 0)"><g class="h" data-h="s${i}"><rect x="-48" y="250" width="96" height="260" fill="transparent"/>${st.up[i] ? at(0, 392, 1.1, ine(st.up[i] - 1), '', 'grow') : ''}<g transform="translate(0 470)">${grain()}</g>${st.up[i] ? `<path d="M0 446v-52" stroke="#fffdf3" stroke-width="8" stroke-linecap="round"/>` : ''}</g></g>`; }).join('') +
        `<ellipse cx="850" cy="640" rx="88" ry="66" fill="#5f432b"/>` + `<g clip-path="url(#hole)">${at(850, 690, 1.15, `<g class="peek2${st.mimi ? ' up' : ''}">${mimizu('smile')}</g>`)}</g><clipPath id="hole"><path d="M750 400h200v240a88 66 0 0 1 -200 0z"/></clipPath><g class="h" data-h="mimi"><rect x="745" y="540" width="210" height="190" fill="transparent"/></g>`,
      taps: {
        mimi: (a) => { a.st.mimi = !a.st.mimi; a.q('.peek2').classList.toggle('up', a.st.mimi); a.snd('pon'); if (a.st.mimi) a.float(850, 555, 'もぐ もぐ'); },
        s0: (a) => a.page.sprout(a, 0), s1: (a) => a.page.sprout(a, 1), s2: (a) => a.page.sprout(a, 2), s3: (a) => a.page.sprout(a, 3), s4: (a) => a.page.sprout(a, 4),
      },
      sprout(a, i) {
        a.st.up[i] = Math.min(3, (a.st.up[i] || 0) + 1);
        a.redraw();
        a.snd(a.st.up[i] === 3 ? 'kira' : 'pon');
        a.float(330 + i * (420 / (a.st.seeds - 1)), 250, a.st.up[i] === 1 ? 'めが でた！' : 'のびた！');
      },
      demo: [[0.6, 's0'], [1.4, 's1'], [2.2, 's2'], [3.2, 'mimi']],
    },
    {
      end: true, say: 'おこめと のこされが なかまに なったよ',
      draw: () => field(-900, 2600, '#ffe3a3') + `<g fill="#fff1cb">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; const p = (r, d) => `${600 + Math.cos(a + d) * r} ${430 + Math.sin(a + d) * r}`; return `<path d="M600 430L${p(1900, -0.12)}L${p(1900, 0.12)}z"/>`; }).join('')}</g>` +
        at(440, 640, 1.8, okome('joy'), 'okome') + at(770, 640, 1.55, nokosare('joy', true), 'noko'),
      enter: (a) => { a.snd('fan'); a.spark(600, 300, 18); },
      taps: {
        okome: (a) => { a.act('okome', 'jump', 700); a.snd('pon'); a.float(440, 240, 'おこめ'); },
        noko: (a) => { a.act('noko', 'jump', 700); a.snd('pon'); a.float(770, 380, 'のこされ'); },
      },
    },
  ],
  // 外へのいざない（探しもの）：本を閉じたあとに完結する。記録はしない
  look: 'たべるとき、おこめを 1つぶ じっと みてみよう',
  // やってみよう（任意）：島で おこめが 1日1回だけ頼む
  ask: { who: 'okome', line: 'きょうの ごはん、じぶんで きめた ぶんを「ごちそうさま」まで やってみる？', label: 'ごちそうさま' },
};

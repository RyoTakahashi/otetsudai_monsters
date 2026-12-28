// 全体の流れ：島 → ほんを よむ → なかまが来る → （任意）なかまの「やってみよう」→ もらった家具を置く
import book from './book.js';
import { at, bowl, okome, table } from './art.js';
import { snd, speak, hush, setOn, isOn } from './sound.js';

const $ = (id) => document.getElementById(id);
const NAMES = { okome: 'ごはんちゃん', nouka: 'のうかさん' };
const KEY = 'ehon-v1';

// ---------- 保存（この端末の中だけ） ----------
const fresh = () => ({ read: {}, friends: [], bond: {}, asked: '', gifts: 0, bag: {}, placed: [], days: 0, sound: true });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 保存できない端末でも遊べる */ }
S.friends = S.friends.map((id) => (id === 'nokosare' ? 'nouka' : id)); // 最初の試作の記録を引きつぐ
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 同上 */ } };
const today = () => { const d = new Date(); d.setDate(d.getDate() + S.days); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
setOn(S.sound);

// ---------- 島 ----------
let goods = [], isle = null;
const G = (k) => goods.find((g) => g.key === k);
// もらえる順（くじ引きはしない。いつも次にもらえるものが分かる）。ひとまわりしたら最初から
let GIFTS = [];
function giftOrder() {
  const first = ['flower:0', 'chair:0', 'fence:2', 'lamp:1', 'mushroom:0', 'bench:3', 'swing:1', 'tulip:2', 'fountain:1', 'bush:0', 'tent:2', 'step:0', 'seesaw:0'];
  return [...first, ...goods.map((g) => g.key).filter((k) => !first.includes(k)).sort((a, b) => a.split(':')[1] - b.split(':')[1])];
}
const nextGift = () => { const k = GIFTS[S.gifts % GIFTS.length], g = G(k); return { k, n: g.small ? 3 : 1, name: g.name }; };
const give = (k, n) => { S.bag[k] = (S.bag[k] || 0) + n; };
const canAsk = () => S.friends.includes(book.ask.who) && S.asked !== today();
const refresh = () => isle?.setMark(book.ask.who, canAsk());

let toastT;
function toast(text, ms = 2400) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, ms); }

// ---------- 札 ----------
let onSheetClose = null;
function sheet(html, close) { $('card').innerHTML = html; $('sheet').hidden = false; $('card').scrollTop = 0; onSheetClose = close || null; }
function closeSheet() { $('sheet').hidden = true; hush(); const f = onSheetClose; onSheetClose = null; f?.(); }
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) closeSheet(); });
/** 札の中のボタン：data-do の名前で動く */
const DO = { close: closeSheet };
$('card').addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; snd('pon'); const [f, x] = b.dataset.do.split('|'); DO[f]?.(x); });

function shelf() {
  sheet(`<h2>どの ほんに する？</h2><div class="books">
    <button data-do="read"><svg viewBox="300 60 600 450" preserveAspectRatio="xMidYMid slice">${table(400)}${at(600, 400, 0.95, okome('joy'))}${at(600, 460, 1.2, bowl(1))}</svg>ごはんのたび<small>${S.read.gohan ? 'なんどでも よめるよ' : book.aim}</small></button>
    <button disabled><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><path fill="#a9d89a" d="M0 0h400v300H0z"/><path fill="#7cc06a" d="M0 190q100 -60 200 0t200 0v110H0z"/><circle cx="200" cy="140" r="62" fill="#fff" stroke="#6a4a3c" stroke-width="8"/><path d="M244 186l58 62" stroke="#6a4a3c" stroke-width="18" stroke-linecap="round"/></svg>いきものさがし<small>つくっているよ</small></button>
  </div><div class="row"><button class="soft" data-do="close">とじる</button></div>`);
}
DO.read = () => { closeSheet(); openBook(); };

function meetFriend(id) {
  isle?.hearts(id);
  snd('kira');
  const n = S.bond[id] || 0, meter = `<div class="meter" role="img" aria-label="なかよし ${Math.min(5, n)}">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  if (id === book.ask.who && canAsk()) {
    const g = nextGift();
    speak(book.ask.line);
    sheet(`<div class="side"><img alt="" src="${isle.shot(id)}"><div><h2>${NAMES[id]}</h2><p>${book.ask.line}</p><span class="prize"><img alt="" src="${isle.shot(g.k)}">${g.name}${g.n > 1 ? ' ×' + g.n : ''}</span></div></div>
      <div class="row"><button class="soft" data-do="close">またこんど</button><button class="big" data-do="try">できたよ！</button></div>`);
  } else {
    const line = id === 'okome' ? (S.asked === today() ? 'きょうは ありがとう！ また あそぼうね' : 'ごはんを たべて げんき いっぱい！') : 'おこめを たいせつに そだてて いるよ';
    speak(line);
    sheet(`<div class="side"><img alt="" src="${isle.shot(id)}"><div><h2>${NAMES[id]}</h2><p>${line}</p>${meter}</div></div><div class="row"><button data-do="again">ほんを もういちど</button><button class="soft" data-do="close">またね</button></div>`);
  }
}
DO.again = DO.read;

DO.try = () => {
  sheet(`<h2>ぎゅっと おしてね</h2><p>${book.ask.label}</p><button id="stamp">ぎゅっ</button><div class="row"><button class="soft" data-do="close">もどる</button></div>`);
  const b = $('stamp');
  let timer;
  const down = (e) => { e.preventDefault(); if (timer) return; b.classList.add('hold'); snd('pon'); timer = setTimeout(done, 1100); };
  const up = () => { clearTimeout(timer); timer = 0; b.classList.remove('hold'); };
  function done() {
    ['pointerdown', 'keydown'].forEach((n) => b.removeEventListener(n, down));
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup'].forEach((n) => b.removeEventListener(n, up));
    b.classList.add('done'); b.textContent = 'できた！'; snd('stamp');
    if (canAsk()) thanks();
  }
  ['pointerdown', 'keydown'].forEach((n) => b.addEventListener(n, down));
  ['pointerup', 'pointerleave', 'pointercancel', 'keyup'].forEach((n) => b.addEventListener(n, up));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
};
function thanks() {
  const g = nextGift(), who = book.ask.who;
  give(g.k, g.n);
  S.gifts++; S.asked = today(); S.bond[who] = (S.bond[who] || 0) + 1;
  save(); refresh();
  setTimeout(() => {
    snd('fan'); isle.hearts(who); speak('ありがとう！');
    sheet(`<div class="side"><img alt="" src="${isle.shot(g.k)}"><div><h2>ありがとう！</h2><p>${g.name}${g.n > 1 ? 'を ' + g.n + 'こ' : ''} もらったよ</p></div></div><div class="row"><button class="soft" data-do="close">あとで</button><button class="big" data-do="place|${g.k}">おいてみる！</button></div>`);
  }, 700);
}

// ---------- かばん・おく ----------
function bag() {
  const keys = Object.keys(S.bag).filter((k) => S.bag[k] > 0 && G(k));
  sheet(`<h2>かばん</h2>${keys.length ? `<div class="bag">${keys.map((k) => `<button data-do="place|${k}"><img alt="" src="${isle.shot(k)}">${G(k).name}${S.bag[k] > 1 ? `<b>${S.bag[k]}</b>` : ''}</button>`).join('')}</div>` : `<p>${S.friends.length ? 'ごはんちゃんに あうと、しまに おくものが もらえるよ' : 'ほんを よむと、なかまが くるよ'}</p>`}<div class="row"><button class="soft" data-do="close">とじる</button></div>`);
}
function placing(v) { $('hud').hidden = v; $('placebar').hidden = !v; }
DO.place = (k) => { closeSheet(); isle.beginPlace(k); placing(true); toast('おきたい ところを さわってね', 3000); };
DO.move = (i) => { closeSheet(); isle.beginPlace(S.placed[i].k, +i); placing(true); };
DO.away = (i) => { const p = S.placed.splice(+i, 1)[0]; give(p.k, 1); save(); isle.setPlaced(S.placed); closeSheet(); toast('かばんに しまったよ'); };
$('p-turn').onclick = () => { snd('pon'); isle.turn(); };
$('p-stop').onclick = () => { snd('pon'); isle.endPlace(); placing(false); };
$('p-ok').onclick = () => {
  const g = isle.ghost();
  if (!g) return;
  if (!g.ok) { snd('shon'); toast('そこには おけないよ'); return; }
  isle.endPlace();
  const p = { k: g.k, x: g.x, z: g.z, r: g.r };
  let i = g.index;
  if (i >= 0) S.placed[i] = p; else { i = S.placed.push(p) - 1; S.bag[g.k]--; if (!S.bag[g.k]) delete S.bag[g.k]; }
  save(); isle.setPlaced(S.placed); isle.pop(i); snd('stamp');
  if (g.index < 0 && S.bag[g.k]) { isle.beginPlace(g.k, -1, { x: g.x + 1, z: g.z, r: g.r }); toast(`あと ${S.bag[g.k]}こ あるよ`); return; }
  isle.gather(g.x, g.z);
  placing(false);
};

// ---------- 絵本 ----------
const svg = $('page');
let n = 0, all = {}, st = {}, spread = null, touched = 0, timers = [], hintT, miteOn = false, token = 0, finished = false;
const later = (ms, f) => { const id = setTimeout(f, ms); timers.push(id); };
const q = (s) => svg.querySelector(s), el = (id) => q(`[data-h="${id}"]`);
const NS = 'http://www.w3.org/2000/svg';

function float(x, y, text) {
  const t = document.createElementNS(NS, 'text');
  const [min, , w] = svg.getAttribute('viewBox').split(' ').map(Number), half = text.length * 27;
  t.setAttribute('x', Math.max(min + half, Math.min(min + w - half, x))); t.setAttribute('y', y); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'word');
  t.textContent = text;
  svg.append(t);
  setTimeout(() => t.remove(), 1700);
}
function spark(x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    const g = document.createElementNS(NS, 'g'), a = i / count * 6.283 + 0.3, r = 130 + (i % 3) * 60;
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = `<path class="star" style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px" d="M0 -20q3 17 20 20q-17 3 -20 20q-3 -17 -20 -20q17 -3 20 -20z" fill="${['#f9b93a', '#fff', '#f590ae'][i % 3]}"/>`;
    svg.append(g);
    setTimeout(() => g.remove(), 1350);
  }
}
const a = {
  get st() { return st; }, get page() { return spread; }, q, snd, float, spark, later,
  act(id, cls, ms = 700) { const e = el(id); if (!e) return; e.classList.remove(cls); void e.getBoundingClientRect(); e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); },
  voice: (t) => speak(t),
  redraw: draw,
  tap(id) { if (id[0] === 'g' && spread.action) flyIn(+id.slice(1)); else if (spread.taps?.[id]) spread.taps[id](a); else spread.any?.(a, id); },
};
function fit() { const b = $('pic').getBoundingClientRect(); svg.setAttribute('viewBox', b.width / b.height < 1.2 ? '225 0 750 750' : '0 0 1200 750'); }
addEventListener('resize', () => { if (!$('reader').hidden) fit(); });
function draw() { svg.innerHTML = spread.draw(st); }

function show(i, dir = 1) {
  timers.forEach(clearTimeout); timers = []; clearInterval(hintT); token++;
  n = i; spread = book.spreads[n]; st = spread.init ? spread.init(all) : {}; touched = Date.now(); carry = []; held = false;
  fit(); draw();
  svg.classList.remove('flip', 'back'); void svg.getBoundingClientRect(); svg.classList.add(dir > 0 ? 'flip' : 'back');
  snd('page');
  $('say').textContent = spread.say;
  later(350, () => speak(spread.say));
  $('r-prev').disabled = n === 0 || miteOn;
  $('r-next').disabled = miteOn;
  $('r-next').textContent = spread.action ? 'ごちそうさま' : '▶';
  $('r-next').classList.toggle('word', !!spread.action);
  $('talk').classList.toggle('end', !!spread.end);
  $('after').hidden = !spread.end;
  if (spread.end) finished = true;
  if (spread.end) $('after').innerHTML = `<p><small>ほんを とじたら…</small>${book.look}</p><div><button class="soft" id="e-again">もういちど</button><button class="blue" id="e-mite">みてみて</button><button class="big" id="e-isle">しまへ いく</button></div>`;
  later(500, () => spread.enter?.(a));
  // しばらく さわらないと、さわれるものが ちょっと動いて教える
  hintT = setInterval(() => { if (miteOn || Date.now() - touched < 4500) return; const h = [...svg.querySelectorAll('.h')], e = h[Math.random() * h.length | 0]; if (e) { e.classList.add('hint'); setTimeout(() => e.classList.remove('hint'), 800); } }, 2200);
}
function openBook() { all = {}; finished = false; $('reader').hidden = false; isle?.pause(true); show(0); }
function closeBook() {
  timers.forEach(clearTimeout); clearInterval(hintT); hush(); miteOn = false; token++; $('mite').hidden = true;
  $('reader').hidden = true; isle?.pause(false);
}
function next() { if (n < book.spreads.length - 1) { if (spread.action) all.left = st.grains.filter((g) => !g.eaten).length; show(n + 1); } }
$('r-next').onclick = next;
$('r-prev').onclick = () => { if (n) show(n - 1, -1); };
$('r-close').onclick = () => { closeBook(); if (finished) arrived(); };
$('say').onclick = () => speak(spread.say);
$('after').addEventListener('click', (e) => { const id = e.target.id; if (id === 'e-again') { all = {}; show(0, -1); } if (id === 'e-mite') mite(); if (id === 'e-isle') { closeBook(); arrived(); } });
addEventListener('keydown', (e) => { if ($('reader').hidden || miteOn || !$('sheet').hidden) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') $('r-prev').click(); if (e.key === 'Escape') $('r-close').click(); });
function soundLabel() { $('r-sound').textContent = isOn() ? 'おと' : 'なし'; $('r-sound').setAttribute('aria-pressed', isOn()); }
$('r-sound').onclick = () => { setOn(!isOn()); S.sound = isOn(); save(); soundLabel(); snd('pon'); };
soundLabel();

/** 読み終わって島へ：なかまと、絵本の舞台（たんぼ）が島に来る */
function arrived() {
  const first = !S.read.gohan;
  S.read.gohan = (S.read.gohan || 0) + 1;
  book.friends.forEach((id) => { if (!S.friends.includes(id)) S.friends.push(id); });
  save();
  if (!isle) return;
  if (first) { isle.showTanbo(); S.friends.forEach((id) => isle.addFriend(id, true)); isle.peek(-4.5, -2.6, 3); snd('fan'); toast(book.arrive, 4500); setTimeout(() => S.friends.forEach((id) => isle.hearts(id)), 3900); }
  refresh();
}

// さわる・はこぶ
const pt = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
const setPos = (e, x, y, s) => e?.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
let carry = [], held = false, moved = 0, startAt = null;
svg.addEventListener('pointerdown', (e) => {
  if (miteOn) return;
  touched = Date.now();
  const id = e.target.closest?.('[data-h]')?.dataset.h;
  if (spread.action) { held = true; moved = 0; startAt = pt(e); try { svg.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } drag(e); if (id === 'kid') a.tap('kid'); return; }
  startAt = pt(e);
  lastId = id; sweeping = !!spread.sweep;
  if (id) a.tap(id);
});
// ゆびを すべらせても、つぎつぎ さわれる（うえる・ぬく・かる）
let sweeping = false, lastId = null;
svg.addEventListener('pointermove', (e) => {
  if (!sweeping || miteOn) return;
  const id = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#page [data-h]')?.dataset.h;
  if (id && id !== lastId && /\d$/.test(id)) { touched = Date.now(); a.tap(id); }
  lastId = id;
});
['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { sweeping = false; }));
svg.addEventListener('pointermove', (e) => { if (held) drag(e); });
const letGo = (e) => {
  if (!held) return;
  held = false;
  const tool = q('.tool');
  if (tool) tool.style.display = 'none';
  el('kid')?.classList.remove('open');
  // ちょんと さわっただけなら、つぶが自分で口へ飛んでいく（小さい子でもできる）
  const c = carry; carry = [];
  if (e.type === 'pointerup' && moved < 14) c.forEach(flyIn);
};
svg.addEventListener('pointerup', letGo);
svg.addEventListener('pointercancel', letGo);
function drag(e) {
  const [x, y] = pt(e), tool = q('.tool');
  moved = Math.max(moved, Math.hypot(x - startAt[0], y - startAt[1]));
  tool.style.display = ''; tool.setAttribute('transform', `translate(${x} ${y - 8}) rotate(12)`);
  st.grains.forEach((g, i) => { if (!g.eaten && !g.fly && !carry.includes(i) && carry.length < 3 && Math.hypot(g.x - x, g.y - y) < 58) { carry.push(i); snd('pon'); el('kid')?.classList.add('open'); } });
  carry.forEach((i, k) => { const g = st.grains[i]; g.x = x + (k - (carry.length - 1) / 2) * 26; g.y = y + 6 - (k % 2) * 12; setPos(el('g' + i).parentNode, g.x, g.y, 1.15); });
  if (carry.length && Math.hypot(x - spread.mouth[0], y - spread.mouth[1]) < 125) { const c = carry; carry = []; c.forEach(eat); el('kid')?.classList.remove('open'); }
}
function eat(i) {
  const g = st.grains[i];
  if (!g || g.eaten) return;
  g.eaten = true;
  el('g' + i)?.parentNode.remove();
  a.act('kid', 'munch', 700); snd('paku');
  const left = st.grains.filter((x) => !x.eaten).length;
  float(spread.mouth[0], 170, !left ? 'ぺろり！' : left < 4 ? `あと ${left}つぶ！` : 'ぱくっ');
  if (!left) { snd('fan'); later(500, () => spread.clean?.(a)); }
}
function flyIn(i) {
  const g = st.grains[i], e = el('g' + i)?.parentNode, s = [g.x, g.y], me = token, t0 = performance.now();
  if (!e || g.eaten || g.fly) return;
  g.fly = true;
  (function step(now) {
    if (me !== token) return;
    const k = Math.min(1, Math.max(0, (now - t0) / 450));
    setPos(e, s[0] + (spread.mouth[0] - s[0]) * k, s[1] + (spread.mouth[1] - s[1]) * k - Math.sin(k * Math.PI) * 120, 1.15 - k * 0.4);
    if (k < 1) requestAnimationFrame(step); else eat(i);
  })(t0);
}
// 左右にはらっても めくれる
let sw = null;
$('talk').addEventListener('pointerdown', (e) => { sw = e.clientX; });
$('talk').addEventListener('pointerup', (e) => { if (sw === null || miteOn || spread.end) return; const d = e.clientX - sw; sw = null; if (d < -60) next(); if (d > 60) $('r-prev').click(); });

/** みてみて：見せ場を30秒ほどで自動再生。おわったら親子で話すひとこと */
async function mite() {
  miteOn = true; all = {};
  $('mite').hidden = false;
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  for (const [i, sec] of book.highlights) {
    if (!miteOn) return;
    show(i);
    const me = token;
    for (const [t, id] of spread.demo || []) later(t * 1000 + 500, () => { if (me === token) a.tap(id); });
    await wait(sec);
    if (me !== token) return; // 途中でとじた
  }
  miteOn = false; $('mite').hidden = true;
  show(book.spreads.length - 1);
  const line = book.talk;
  sheet(`<h2>おはなし してみよう</h2><p>${line}</p><div class="row"><button class="big" data-do="close">うん！</button></div>`);
  later(1200, () => speak(line));
}

// ---------- おうちの方へ ----------
function parents() {
  sheet(`<h2>おうちの方へ</h2><div class="notes">
    <h3>この絵本で伝えたいこと</h3><p>ごはんは体と頭の元気のもとです。そのごはんが食卓に届くまでに、たくさんの人が働いています。それを知って、ありがとうの気持ちで残さず食べよう、というお話です。失敗はなく、さわらずにめくっても最後まで読めます。</p>
    <h3>ごはんのこと</h3><p>お米の主な栄養は炭水化物で、体と脳を動かすエネルギーになります。はじめに少なめによそい、足りなければおかわりにすると、「残さず食べられた」を味わいやすくなります。アレルギーや体調のすぐれない日は、無理に食べさせないでください。</p>
    <h3>やってみよう</h3><p>島のごはんちゃんが1日1回だけ声をかけます。しなくても、物語も島も変わりません。できたかどうかは自己申告です。</p>
    <h3>記録</h3><p>遊んだ記録は、この端末のブラウザの中だけに保存されます。広告・課金はありません。</p>
    <h3>試作の確認用</h3><p>「つぎの日にする」で、やってみようをもう一度ためせます。</p></div>
    <div class="row"><button class="soft" data-do="reset">はじめから</button><button class="blue" data-do="tomorrow">つぎの日にする</button><button data-do="close">とじる</button></div>`);
}
DO.tomorrow = () => { S.days++; save(); refresh(); closeSheet(); toast('つぎの日に なったよ'); };
DO.reset = () => { $('card').innerHTML = `<h2>はじめから にしますか？</h2><p>なかまと、置いたものが消えます。</p><div class="row"><button data-do="close">やめる</button><button class="soft" data-do="wipe">消して はじめから</button></div>`; };
DO.wipe = () => { S = fresh(); save(); location.reload(); };

$('b-book').onclick = () => { snd('pon'); shelf(); };
$('b-bag').onclick = () => { snd('pon'); if (isle) bag(); };
$('b-parent').onclick = parents;

try {
  goods = await (await fetch('data/goods.json')).json();
  GIFTS = giftOrder();
  const { createIsland } = await import('./island.js');
  isle = createIsland($('sea'), $('marks'), goods, {
    tap: () => snd('pon'), book: shelf, friend: meetFriend,
    thing: (i) => { const p = S.placed[i]; sheet(`<div class="side"><img alt="" src="${isle.shot(p.k)}"><div><h2>${G(p.k).name}</h2><div class="row"><button class="big" data-do="move|${i}">うごかす</button><button data-do="away|${i}">しまう</button><button class="soft" data-do="close">とじる</button></div></div></div>`); },
  });
  S.placed = S.placed.filter((p) => G(p.k));
  isle.setPlaced(S.placed);
  S.friends.forEach((id) => isle.addFriend(id));
  if (S.read.gohan) isle.showTanbo();
  refresh();
  $('wait').remove();
  if (!S.read.gohan) toast('ほんを さわってみてね', 4000);
} catch (e) {
  console.error(e);
  $('wait').textContent = 'この端末では しまが だせませんでした。ほんは よめます。';
  $('b-bag').hidden = true;
}

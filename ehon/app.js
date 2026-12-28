// 全体の流れ：島 → ほんを よむ → なかまが来る → （任意）なかまの「やってみよう」→ もらった家具を置く
import gohan from './books/gohan.js';
import ikimono from './books/ikimono.js';
import { snd, speak, hush, setOn, isOn } from './sound.js';

const $ = (id) => document.getElementById(id);
// 本を増やすときは、books/ に1ファイル足して ここに並べる
const BOOKS = [gohan, ikimono];
let book = BOOKS[0];
const home = (id) => BOOKS.find((b) => b.friends.includes(id)); // その なかまが 出てくる本
const KEY = 'ehon-v1';

// ---------- 保存（この端末の中だけ） ----------
const fresh = () => ({ read: {}, friends: [], bond: {}, asked: {}, gifts: 0, bag: {}, placed: [], days: 0, sound: true });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 保存できない端末でも遊べる */ }
S.friends = S.friends.map((id) => (id === 'nokosare' ? 'nouka' : id)); // 最初の試作の記録を引きつぐ
if (typeof S.asked === 'string') S.asked = { okome: S.asked };
S.friends = S.friends.filter(home);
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
/** やってみようは、頼む なかまごとに 1日1回 */
const canAsk = (id) => S.friends.includes(id) && home(id).ask.who === id && S.asked[id] !== today();
const refresh = () => S.friends.forEach((id) => isle?.setMark(id, canAsk(id)));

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
    ${BOOKS.map((b) => `<button data-do="read|${b.id}"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${b.cover()}</svg>${b.title}<small>${S.read[b.id] ? 'なんどでも よめるよ' : b.aim}</small></button>`).join('')}
  </div><div class="row"><button class="soft" data-do="close">とじる</button></div>`);
}
DO.read = (id) => { closeSheet(); book = BOOKS.find((b) => b.id === id); openBook(); };

function meetFriend(id) {
  isle?.hearts(id);
  snd('kira');
  const n = S.bond[id] || 0, meter = `<div class="meter" role="img" aria-label="なかよし ${Math.min(5, n)}">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  const { ask, names, lines } = home(id);
  if (canAsk(id)) {
    const g = nextGift();
    speak(ask.line);
    sheet(`<div class="side"><img alt="" src="${isle.shot(id)}"><div><h2>${names[id]}</h2><p>${ask.line}</p><span class="prize"><img alt="" src="${isle.shot(g.k)}">${g.name}${g.n > 1 ? ' ×' + g.n : ''}</span></div></div>
      <div class="row"><button class="soft" data-do="close">またこんど</button><button class="big" data-do="try|${id}">${ask.yes}</button></div>`);
  } else {
    const line = S.asked[id] === today() ? 'きょうは ありがとう！ また あそぼうね' : lines[id];
    speak(line);
    sheet(`<div class="side"><img alt="" src="${isle.shot(id)}"><div><h2>${names[id]}</h2><p>${line}</p>${meter}</div></div><div class="row"><button data-do="read|${home(id).id}">ほんを もういちど</button><button class="soft" data-do="close">またね</button></div>`);
  }
}

DO.try = (who) => {
  sheet(`<h2>ぎゅっと おしてね</h2><p>${home(who).ask.label}</p><button id="stamp">ぎゅっ</button><div class="row"><button class="soft" data-do="close">もどる</button></div>`);
  const b = $('stamp');
  let timer;
  const down = (e) => { e.preventDefault(); if (timer) return; b.classList.add('hold'); snd('pon'); timer = setTimeout(done, 1100); };
  const up = () => { clearTimeout(timer); timer = 0; b.classList.remove('hold'); };
  function done() {
    ['pointerdown', 'keydown'].forEach((n) => b.removeEventListener(n, down));
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup'].forEach((n) => b.removeEventListener(n, up));
    b.classList.add('done'); b.textContent = 'できた！'; snd('stamp');
    if (canAsk(who)) thanks(who);
  }
  ['pointerdown', 'keydown'].forEach((n) => b.addEventListener(n, down));
  ['pointerup', 'pointerleave', 'pointercancel', 'keyup'].forEach((n) => b.addEventListener(n, up));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
};
function thanks(who) {
  const g = nextGift();
  give(g.k, g.n);
  S.gifts++; S.asked[who] = today(); S.bond[who] = (S.bond[who] || 0) + 1;
  save(); refresh();
  setTimeout(() => {
    snd('fan'); isle.hearts(who); speak('ありがとう！');
    sheet(`<div class="side"><img alt="" src="${isle.shot(g.k)}"><div><h2>ありがとう！</h2><p>${g.name}${g.n > 1 ? 'を ' + g.n + 'こ' : ''} もらったよ</p></div></div><div class="row"><button class="soft" data-do="close">あとで</button><button class="big" data-do="place|${g.k}">おいてみる！</button></div>`);
  }, 700);
}

// ---------- かばん・おく ----------
function bag() {
  const keys = Object.keys(S.bag).filter((k) => S.bag[k] > 0 && G(k));
  sheet(`<h2>かばん</h2>${keys.length ? `<div class="bag">${keys.map((k) => `<button data-do="place|${k}"><img alt="" src="${isle.shot(k)}">${G(k).name}${S.bag[k] > 1 ? `<b>${S.bag[k]}</b>` : ''}</button>`).join('')}</div>` : `<p>${S.friends.length ? '「！」の なかまに あうと、しまに おくものが もらえるよ' : 'ほんを よむと、なかまが くるよ'}</p>`}<div class="row"><button class="soft" data-do="close">とじる</button></div>`);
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
  /** from から to へ とんでいく */
  fly(id, from, to, ms, then) {
    const me = token, t0 = performance.now();
    (function step(now) {
      if (me !== token) return;
      const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k * k * (3 - 2 * k);
      setPos(el(id)?.parentNode, from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - Math.sin(k * Math.PI) * 70, 1);
      if (k < 1) requestAnimationFrame(step); else then();
    })(t0);
  },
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
  const first = !S.read[book.id], come = book.friends.filter((id) => !S.friends.includes(id));
  S.read[book.id] = (S.read[book.id] || 0) + 1;
  S.friends.push(...come);
  save();
  if (!isle) return;
  if (first) { isle.showStage(book.stage); tidy(); come.forEach((id, i) => isle.addFriend(id, i ? 1.3 : -1.3)); isle.peek(book.stage, 3); snd('fan'); toast(book.arrive, 4500); setTimeout(() => come.forEach((id) => isle.hearts(id)), 3900); }
  refresh();
}

/** 新しい舞台と 重なった家具は、かばんに しまう */
function tidy() {
  const hit = S.placed.filter((p) => isle.covered(p));
  if (!hit.length) return;
  hit.forEach((p) => give(p.k, 1));
  S.placed = S.placed.filter((p) => !hit.includes(p));
  save(); isle.setPlaced(S.placed);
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
  if (spread.lens) { peering = true; try { svg.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } peer(e); return; }
  startAt = pt(e);
  lastId = id; sweeping = !!spread.sweep;
  if (id) a.tap(id);
});
// むしめがね：ゆびに ついてきて、ちかづくと みつかる
let peering = false;
function peer(e) {
  const p = pt(e);
  touched = Date.now();
  st.lens = p;
  q('.lens')?.setAttribute('transform', `translate(${p[0]} ${p[1]})`);
  spread.spots.forEach(([x, y], i) => { const near = Math.hypot(x - p[0], y - p[1]) < 88; if (near && (!st.got['z' + i] || e.type === 'pointerdown')) a.tap('z' + i); });
}
svg.addEventListener('pointermove', (e) => { if (peering && spread.lens && !miteOn) peer(e); });
['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { peering = false; }));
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
    st.demo = true;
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
    <h3>この絵本について</h3><p>失敗はなく、さわらずにめくっても最後まで読めます。</p>
    <h3>「ごはんのたび」で伝えたいこと</h3><p>ごはんは体と頭の元気のもとです。そのごはんが食卓に届くまでに、たくさんの人が働いています。それを知って、ありがとうの気持ちで残さず食べよう、というお話です。</p>
    <p>お米の主な栄養は炭水化物で、体と脳を動かすエネルギーになります。はじめに少なめによそい、足りなければおかわりにすると、「残さず食べられた」を味わいやすくなります。アレルギーや体調のすぐれない日は、無理に食べさせないでください。</p>
    <h3>「いきものさがし」で伝えたいこと</h3><p>小さな生き物にも大事な仕事があり、みんなつながっています。だから、そっと見て、そっと元に戻そう、というお話です。</p>
    <p>外で探すときは、大人がいっしょに見守ってください。ハチや毛虫、知らない生き物にはさわらず、見るだけにします。土や生き物にさわったら手を洗います。冬は虫が少ないので、鳥や木の芽を探すのもおすすめです。</p>
    <h3>やってみよう</h3><p>島のごはんちゃんとミツケルが、それぞれ1日1回だけ声をかけます。しなくても、物語も島も変わりません。できたかどうかは自己申告です。</p>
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
  BOOKS.forEach((b) => { if (S.read[b.id]) isle.showStage(b.stage); });
  tidy();
  refresh();
  $('wait').remove();
  if (!S.friends.length) toast('ほんを さわってみてね', 4000);
} catch (e) {
  console.error(e);
  $('wait').textContent = 'この端末では しまが だせませんでした。ほんは よめます。';
  $('b-bag').hidden = true;
}

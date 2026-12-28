// 絵本の絵。太めの線・単純な形・少ない色で、手書きの絵に差し替えやすいよう、部品ごとに分けてある。
// 画面は 1200×750。たて持ちでは まん中の 750×750（x=225〜975）だけが見えるので、だいじなものは x=250〜950 に置く。
export const LINE = '#6a4a3c';
const ol = (w = 7) => `stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** 置く。id があれば さわれる（data-h）。動きは内側の g につける */
export const at = (x, y, s, inner, id = '', cls = '') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g class="${id ? 'h ' : ''}${cls}"${id ? ` data-h="${id}"` : ''}>${inner}</g></g>`;

/** 画面の外まで続く色面（横長の画面でも切れない） */
export const field = (y, h, c) => `<rect x="-1500" y="${y}" width="4200" height="${h}" fill="${c}"/>`;

const face = (mood, y = 0, w = 22) => {
  const eye = mood === 'sad'
    ? `<path d="M${-w - 9} ${y - 4}q9 9 18 0M${w - 9} ${y - 4}q9 9 18 0" fill="none" ${ol(6)}/><path d="M${-w - 14} ${y - 26}l20 -7M${w + 14} ${y - 26}l-20 -7" fill="none" ${ol(5)}/>`
    : mood === 'joy'
      ? `<path d="M${-w - 10} ${y + 3}q10 -15 20 0M${w - 10} ${y + 3}q10 -15 20 0" fill="none" ${ol(6)}/>`
      : `<g class="blink"><circle cx="${-w}" cy="${y}" r="7.5" fill="${LINE}"/><circle cx="${w}" cy="${y}" r="7.5" fill="${LINE}"/><circle cx="${-w + 2.5}" cy="${y - 3}" r="2.4" fill="#fff"/><circle cx="${w + 2.5}" cy="${y - 3}" r="2.4" fill="#fff"/></g>`;
  const mouth = mood === 'sad' ? `<path d="M-9 ${y + 26}q9 -9 18 0" fill="none" ${ol(5)}/>`
    : mood === 'joy' ? `<path d="M-14 ${y + 14}q14 26 28 0z" fill="#e8685f" ${ol(5)}/>`
      : `<path d="M-10 ${y + 15}q10 11 20 0" fill="none" ${ol(5)}/>`;
  return `<ellipse cx="${-w - 17}" cy="${y + 15}" rx="11" ry="7" fill="#f7a9a0" opacity=".8"/><ellipse cx="${w + 17}" cy="${y + 15}" rx="11" ry="7" fill="#f7a9a0" opacity=".8"/>${eye}${mouth}`;
};

/** ごはんちゃん：足もとが (0,0)。高さ約 190。頭の葉が はえかわる部位 */
export const okome = (mood = 'smile') => `
  <path d="M-34 -8q-6 12 -20 9M34 -8q6 12 20 9" fill="none" ${ol(9)}/>
  <path d="M0 -168q-10 -34 -44 -30q4 32 44 30q4 -40 40 -46q6 36 -40 46" fill="#8ccb6e" ${ol()}/>
  <path d="M0 -172c42 0 62 46 62 92c0 50 -26 80 -62 80s-62 -30 -62 -80c0 -46 20 -92 62 -92z" fill="#fffdf3" ${ol(8)}/>
  <path d="M42 -128c12 26 14 70 -4 102" fill="none" stroke="#ecdfc4" stroke-width="13" stroke-linecap="round"/>
  <path class="armL" d="M-58 -66q-24 4 -30 22" fill="none" ${ol(9)}/><path class="armR" d="M58 -66q24 4 30 22" fill="none" ${ol(9)}/>
  ${face(mood, -88)}`;

/** ごはんちゃわん。(0,0) がまん中。湯気は .steam */
export const bowl = (full = 1, c = '#7cb7dd') => `
  <g class="steam" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"><path d="M-60 -120q-22 -26 0 -52t0 -52"/><path d="M0 -140q-22 -26 0 -52t0 -52"/><path d="M60 -120q-22 -26 0 -52t0 -52"/></g>
  ${full ? `<path d="M-146 -34c-6 -58 50 -62 62 -72c26 -30 60 -20 78 -14c34 -14 66 0 78 18c40 0 76 24 74 68z" fill="#fffdf3" ${ol(8)}/><path d="M-90 -66l14 -10M-34 -92l16 -4M30 -84l14 8M80 -60l12 10M-10 -58l16 2" stroke="#e6d8ba" stroke-width="8" stroke-linecap="round"/>` : ''}
  <path d="M-168 -40h336c-4 76 -52 128 -104 142h-128c-52 -14 -100 -66 -104 -142z" fill="${c}" ${ol(9)}/>
  <path d="M-160 -4h320" stroke="#fff" stroke-width="12" opacity=".75"/><path d="M-62 104h124v18h-124z" fill="${c}" ${ol(8)}/>
  <path d="M112 12c-10 34 -26 54 -48 68" fill="none" stroke="#fff" stroke-width="10" opacity=".45" stroke-linecap="round"/>`;

export const soup = () => `
  <g class="steam" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"><path d="M-26 -58q-18 -20 0 -40t0 -40"/><path d="M26 -58q-18 -20 0 -40t0 -40"/></g>
  <path d="M-104 -30h208c-6 58 -40 92 -72 100h-64c-32 -8 -66 -42 -72 -100z" fill="#b5493f" ${ol(8)}/><ellipse cy="-30" rx="104" ry="24" fill="#d9a05b" ${ol(8)}/>
  <rect x="-44" y="-44" width="30" height="20" rx="5" fill="#fffdf3" ${ol(4)}/><rect x="14" y="-36" width="28" height="18" rx="5" fill="#fffdf3" ${ol(4)}/><path d="M-6 -20q10 -8 20 0M46 -42q8 -5 14 0" stroke="#5fae5c" stroke-width="7" fill="none" stroke-linecap="round"/>`;

/** おはし。(0,0) が先 */
export const chopsticks = () => `<g class="ha"><path d="M-6 0L-60 -270" ${ol(24)}/><path d="M-6 0L-60 -270" stroke="#e8685f" stroke-width="12" stroke-linecap="round"/><path d="M-50 -220l-10 -50" stroke="#fbd46a" stroke-width="12" stroke-linecap="round"/></g>
  <g class="hb"><path d="M6 0L10 -276" ${ol(24)}/><path d="M6 0L10 -276" stroke="#e8685f" stroke-width="12" stroke-linecap="round"/><path d="M9 -226l1 -50" stroke="#fbd46a" stroke-width="12" stroke-linecap="round"/></g>`;

export const sun = () => `<g class="rays" stroke="#f6b23c" stroke-width="13" stroke-linecap="round">${[...Array(10)].map((_, i) => { const a = i * Math.PI / 5; return `<path d="M${Math.cos(a) * 86} ${Math.sin(a) * 86}L${Math.cos(a) * 112} ${Math.sin(a) * 112}"/>`; }).join('')}</g><circle r="70" fill="#fdd15c" ${ol(8)}/>${face('smile', -4)}`;

export const cloud = () => `<g class="rain" stroke="#5fa8dc" stroke-width="10" stroke-linecap="round">${[-70, -28, 14, 56].map((x, i) => `<path style="animation-delay:${i * 0.13}s" d="M${x} 62l-8 30"/>`).join('')}</g><path d="M-96 44c-46 0 -46 -62 -4 -66c0 -46 62 -60 84 -24c30 -26 84 -4 80 36c44 2 44 54 2 54z" fill="#fff" ${ol(8)}/><g transform="translate(-14 4) scale(.9)">${face('smile')}</g>`;

/** 稲。(0,0) が根もと。stage 0 芽 → 3 穂 */
export const ine = (stage) => {
  const stem = (h, c) => `<path d="M0 0q-6 ${-h / 2} 0 ${-h}" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/>`;
  if (stage === 0) return `${stem(34, '#6db35c')}<path d="M0 -30q-24 -4 -28 -26q26 -2 28 26q2 -28 28 -30q0 26 -28 30" fill="#8ccb6e" ${ol(5)}/>`;
  const h = [0, 90, 150, 190][stage], c = stage === 3 ? '#b9a53c' : '#6db35c';
  const leaf = [[-1, 0.25], [1, 0.4], [-1, 0.6]].slice(0, stage + 1).map(([d, k]) => `<path d="M0 ${-h * k}q${d * 26} ${-h * 0.36} ${d * 52} ${-h * 0.26}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`).join('');
  const ear = stage < 3 ? '' : `<path d="M0 ${-h}q14 -40 52 -14" fill="none" stroke="${c}" stroke-width="8"/>${[[8, -20], [24, -30], [42, -26], [54, -10], [60, 8]].map(([x, y]) => `<ellipse cx="${x}" cy="${-h + y}" rx="11" ry="15" fill="#f4c84e" ${ol(4)}/>`).join('')}`;
  return leaf + stem(h, c) + ear;
};

/** たべる子。(0,0) が顔のまん中。口は .mouth */
export const kid = () => `<path d="M-150 210c10 -76 80 -96 150 -96s140 20 150 96v1200h-300z" fill="#f7a94d" ${ol(9)}/>
  <circle cx="-124" cy="4" r="26" fill="#f8d2b0" ${ol(8)}/><circle cx="124" cy="4" r="26" fill="#f8d2b0" ${ol(8)}/><circle r="128" fill="#fbdcbf" ${ol(9)}/>
  <path d="M-128 2c-14 -100 60 -150 130 -146c84 -2 142 60 126 146c-20 -50 -44 -70 -60 -84c-40 34 -140 40 -196 84z" fill="#5a3d33" ${ol(8)}/>
  <circle cx="-46" cy="6" r="11" fill="${LINE}"/><circle cx="46" cy="6" r="11" fill="${LINE}"/><circle cx="-42" cy="2" r="3.5" fill="#fff"/><circle cx="50" cy="2" r="3.5" fill="#fff"/>
  <ellipse cx="-78" cy="38" rx="20" ry="13" fill="#f7a9a0"/><ellipse cx="78" cy="38" rx="20" ry="13" fill="#f7a9a0"/>
  <g class="mouth"><ellipse cy="56" rx="30" ry="27" fill="#c9473f" ${ol(7)}/><path d="M-18 70q18 -16 36 0" fill="#f59a94"/></g>`;

export const grain = () => `<circle r="44" fill="transparent"/><ellipse rx="17" ry="25" transform="rotate(32)" fill="#fffdf3" ${ol(5)}/><path d="M2 -10q8 8 4 18" stroke="#e6d8ba" stroke-width="5" fill="none" stroke-linecap="round"/>`;

export const cat = () => `<path d="M-70 0c-14 -70 6 -108 70 -108s84 38 70 108z" fill="#f3b765" ${ol(8)}/><path d="M-56 -88l-6 -48l42 26M56 -88l6 -48l-42 26" fill="#f3b765" ${ol(8)}/><path d="M66 -10q52 0 40 -54" fill="none" ${ol(24)}/><path class="tail" d="M66 -10q52 0 40 -54" fill="none" stroke="#f3b765" stroke-width="11" stroke-linecap="round"/><path d="M-10 -104v16M10 -104v16" stroke="#d98f3a" stroke-width="7" stroke-linecap="round"/><g transform="translate(0 -56)">${face('smile')}</g>`;

export const table = (y = 480) => field(-900, 900 + y, '#fdeccb') + `<g fill="#fbe0ae">${[...Array(24)].map((_, i) => `<circle cx="${-1100 + i * 145}" cy="${70 + (i % 2) * 130}" r="24"/><circle cx="${-1040 + i * 145}" cy="${330 - (i % 2) * 40}" r="15"/>`).join('')}</g>` + field(y, 1400, '#e2a868') + field(y, 12, LINE) + field(y + 70, 7, '#cf9150') + field(y + 170, 7, '#cf9150') + field(y + 300, 7, '#cf9150');


/** はたらく人・子ども。足もとが (0,0)、高さ約 270。hat: straw / cap / white / none */
export const person = ({ hat = 'none', shirt = '#7cb7dd', pants = '#5b7fb5', mood = 'smile', apron = false, towel = false, sweat = false } = {}) => `
  <path d="M-22 -50v44M22 -50v44" fill="none" stroke="${LINE}" stroke-width="42" stroke-linecap="round"/><path d="M-22 -50v44M22 -50v44" fill="none" stroke="${pants}" stroke-width="27" stroke-linecap="round"/>
  <path class="armL" d="M-46 -112q-34 14 -36 50" fill="none" stroke="${LINE}" stroke-width="35" stroke-linecap="round"/><path class="armL" d="M-46 -112q-34 14 -36 50" fill="none" stroke="${shirt}" stroke-width="21" stroke-linecap="round"/>
  <path class="armR" d="M46 -112q34 14 36 50" fill="none" stroke="${LINE}" stroke-width="35" stroke-linecap="round"/><path class="armR" d="M46 -112q34 14 36 50" fill="none" stroke="${shirt}" stroke-width="21" stroke-linecap="round"/>
  <path d="M-52 -40c-4 -60 0 -92 52 -92s56 32 52 92z" fill="${shirt}" ${ol()}/>${apron ? `<path d="M-32 -110h64v74h-64z" fill="#fffdf3" ${ol(5)}/>` : ''}
  <circle cy="-184" r="66" fill="#fbdcbf" ${ol(8)}/>
  ${hat === 'none' ? `<path d="M-66 -182c-8 -58 34 -78 66 -76c40 -2 74 26 66 76c-12 -26 -24 -34 -34 -42c-24 18 -70 18 -98 42z" fill="#5a3d33" ${ol()}/>` : ''}
  ${hat === 'straw' ? `<path d="M-46 -222q46 -78 92 0z" fill="#f4d58a" ${ol()}/><ellipse cy="-220" rx="104" ry="20" fill="#f4d58a" ${ol()}/><path d="M-44 -234q44 14 88 0" fill="none" stroke="#e8685f" stroke-width="10"/>` : ''}
  ${hat === 'cap' ? `<path d="M-60 -210q4 -58 60 -56q56 -2 60 56z" fill="${pants}" ${ol()}/><path d="M-4 -210h92q-6 16 -40 14z" fill="${pants}" ${ol()}/>` : ''}
  ${hat === 'white' ? `<path d="M-64 -204q-14 -58 64 -62q78 4 64 62z" fill="#fff" ${ol()}/>` : ''}
  <g transform="translate(0 -178)">${face(mood)}</g>
  ${towel ? `<path d="M-44 -128q44 26 88 0" fill="none" stroke="${LINE}" stroke-width="27" stroke-linecap="round"/><path d="M-44 -128q44 26 88 0" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/>` : ''}
  ${sweat ? `<path d="M74 -196q-17 26 0 30q17 -4 0 -30zM-78 -170q-14 22 0 26q14 -4 0 -26z" fill="#7cc4ec" ${ol(4)}/>` : ''}`;
export const nouka = (mood = 'smile', sweat = false) => person({ hat: 'straw', shirt: '#7cc06a', mood, towel: true, sweat });

/** 田んぼの草。ひっこぬける */
export const weed = () => `<rect x="-55" y="-105" width="110" height="125" fill="transparent"/><path d="M0 0q-8 -50 -44 -66M0 0q-4 -60 -10 -92M0 0q8 -56 40 -78M0 0q16 -30 50 -32M0 0q-18 -26 -50 -26" fill="none" ${ol(20)}/><path d="M0 0q-8 -50 -44 -66M0 0q-4 -60 -10 -92M0 0q8 -56 40 -78M0 0q16 -30 50 -32M0 0q-18 -26 -50 -26" fill="none" stroke="#3f8f5e" stroke-width="10" stroke-linecap="round"/><circle cx="-10" cy="-92" r="13" fill="#f590ae" ${ol(5)}/>`;

/** かりとって たばねた いね */
export const taba = () => `<path d="M-14 0q14 -40 -34 -96M0 0v-104M14 0q-14 -40 34 -96" fill="none" stroke="#b9a53c" stroke-width="13" stroke-linecap="round"/>${[[-54, -98], [-36, -114], [-10, -118], [14, -118], [38, -112], [54, -96]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="18" fill="#f4c84e" ${ol(4)}/>`).join('')}<path d="M-18 -40h36" stroke="#e8685f" stroke-width="13" stroke-linecap="round"/>`;

/** おこめの ふくろ。k = 0〜1 で なかみ */
export const fukuro = (k = 1, c = '#fffdf3') => `<path d="M-78 0c-14 -60 -10 -120 4 -160h148c14 40 18 100 4 160z" fill="#efdcb4" ${ol(8)}/><path d="M-60 -14c-6 -50 -4 -80 0 ${-20 - 100 * k}q60 ${-34 * k} 120 0c4 40 6 70 0 ${120 * k + 6 - 100 * k}z" fill="${c}" opacity="${k ? 1 : 0}"/><path d="M-74 -160h148" ${ol(16)}/>`;

/** 精米機。上から茶色いおこめ、右の口から白いおこめ */
export const machine = () => `<path d="M-120 -330h240l-60 90h-120z" fill="#d9e2e8" ${ol(8)}/><path d="M-96 -330q96 -58 192 0z" fill="#cf9f5a" ${ol(8)}/><rect x="-130" y="-240" width="260" height="240" rx="26" fill="#7cb7dd" ${ol(9)}/><rect x="-104" y="-214" width="208" height="70" rx="16" fill="#fff" opacity=".5"/>
  <g class="gear"><circle cy="-92" r="52" fill="#fdd15c" ${ol(8)}/><path d="M0 -136v88M-44 -92h88" ${ol(8)}/></g><path d="M126 -120h70v44h-70z" fill="#d9e2e8" ${ol(8)}/>`;

export const truck = () => `<rect x="-190" y="-150" width="230" height="130" rx="14" fill="#fffdf3" ${ol(9)}/><g transform="translate(-75 -84) scale(1.2)"><ellipse rx="17" ry="25" transform="rotate(32)" fill="#fdd15c" ${ol(5)}/></g><path d="M40 -118h70q40 10 52 60v38h-122z" fill="#ef6b52" ${ol(9)}/><path d="M62 -98h40q22 8 30 40h-70z" fill="#cdeaf7" ${ol(6)}/><path d="M-196 -20h364" ${ol(12)}/><circle cx="-115" cy="-8" r="34" fill="#5b4a48" ${ol(8)}/><circle cx="96" cy="-8" r="34" fill="#5b4a48" ${ol(8)}/><circle cx="-115" cy="-8" r="12" fill="#fff"/><circle cx="96" cy="-8" r="12" fill="#fff"/>`;

export const shop = (n = 0) => `<rect x="-150" y="-230" width="300" height="230" fill="#fff3dc" ${ol(9)}/><rect x="-124" y="-140" width="248" height="118" rx="8" fill="#e2b678" ${ol(7)}/>${[0, 1, 2].slice(0, n).map((i) => at(-76 + i * 76, -28, 0.42, fukuro())).join('')}${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${-168 + i * 56} -240h56v44a28 28 0 0 1 -56 0z" fill="${i % 2 ? '#fff' : '#ef6b52'}" ${ol(6)}/>`).join('')}<rect x="-96" y="-308" width="192" height="62" rx="14" fill="#fdd15c" ${ol(8)}/><text y="-262" text-anchor="middle" style="font:900 40px 'Zen Maru Gothic',sans-serif;fill:${LINE}">おみせ</text>`;

/** げんきの もと：run はしる / think かんがえる / warm ぽかぽか */
export const power = (k) => `<circle r="88" fill="#fff" ${ol(8)}/>` + {
  run: `<path d="M-52 -34l34 -6q14 26 48 30q30 4 28 34h-108z" fill="#ef6b52" ${ol()}/><path d="M-54 26h116" ${ol(13)}/><path d="M-4 -22l-14 14M14 -12l-12 14" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  think: `<path d="M-22 26c0 -20 -26 -26 -26 -52a48 48 0 0 1 96 0c0 26 -26 32 -26 52z" fill="#fdd15c" ${ol()}/><path d="M-20 42h40M-12 56h24" ${ol(9)}/><path d="M-14 -14l14 14l14 -14" fill="none" ${ol(6)}/>`,
  warm: `<path d="M0 54C-86 0 -46 -56 0 -20C46 -56 86 0 0 54z" fill="#ee7c98" ${ol()}/><path d="M-26 -4q6 -14 18 -12" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`,
}[k];

/** うえから見た おちゃわん。(0,0) が ごはんの面のまん中 */
export const wan = () => `<path d="M-190 0c6 120 80 176 130 190h120c50 -14 124 -70 130 -190z" fill="#7cb7dd" ${ol(9)}/><ellipse rx="190" ry="92" fill="#a9d4ee" ${ol(9)}/><ellipse rx="164" ry="74" fill="#f4fbff"/><path d="M-150 60q150 74 300 0" fill="none" stroke="#fff" stroke-width="12" opacity=".7"/>`;

// ---- いきものさがし ----

/** ミツケル：大きな目で ちいさな いきものを みつける。足もとが (0,0)、高さ約 200。頭の葉が はえかわる部位 */
export const mitsukeru = (mood = 'smile') => `
  <path d="M-32 -8q-4 12 -20 9M32 -8q4 12 20 9" fill="none" ${ol(9)}/>
  <path d="M0 -150q-4 -34 -34 -46q-10 34 34 46q-6 -44 14 -62q22 26 -14 62" fill="#8ccb6e" ${ol()}/>
  <path d="M0 -154c56 0 82 36 82 78c0 46 -32 72 -82 72s-82 -26 -82 -72c0 -42 26 -78 82 -78z" fill="#7fc9bd" ${ol(8)}/><path d="M0 -58c30 0 46 14 46 30c0 14 -18 22 -46 22s-46 -8 -46 -22c0 -16 16 -30 46 -30z" fill="#d8f1e6"/>
  <path class="armL" d="M-78 -62q-24 6 -30 26" fill="none" ${ol(9)}/><path class="armR" d="M78 -62q22 -2 32 -22" fill="none" ${ol(9)}/>
  <path d="M112 -86l10 -24" ${ol(13)}/><circle cx="134" cy="-138" r="30" fill="#e6f7ff" fill-opacity=".8" ${ol(9)}/><path d="M118 -148q6 -10 16 -11" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <circle cx="-31" cy="-100" r="31" fill="#fff" ${ol()}/><circle cx="31" cy="-100" r="31" fill="#fff" ${ol()}/>
  ${mood === 'joy' ? `<path d="M-46 -94q15 -22 30 0M16 -94q15 -22 30 0" fill="none" ${ol(7)}/><path d="M-14 -58q14 24 28 0z" fill="#e8685f" ${ol(5)}/>`
    : `<g class="blink"><circle cx="-27" cy="-98" r="15" fill="${LINE}"/><circle cx="27" cy="-98" r="15" fill="${LINE}"/><circle cx="-22" cy="-104" r="5" fill="#fff"/><circle cx="32" cy="-104" r="5" fill="#fff"/></g><path d="M-10 -56q10 10 20 0" fill="none" ${ol(5)}/>`}
  <ellipse cx="-62" cy="-66" rx="11" ry="7" fill="#f7a9a0"/><ellipse cx="62" cy="-66" rx="11" ry="7" fill="#f7a9a0"/>`;

/** ミツバチ。(0,0) が からだの まん中。はり は かかない */
export const hachi = (mood = 'smile') => `<circle r="80" fill="transparent"/><g class="flap"><ellipse cx="-20" cy="-52" rx="24" ry="38" transform="rotate(-24 -20 -52)" fill="#e6f7ff" ${ol(6)}/><ellipse cx="26" cy="-52" rx="24" ry="38" transform="rotate(24 26 -52)" fill="#e6f7ff" ${ol(6)}/></g>
  <path d="M0 -44c46 0 70 20 70 46s-28 46 -70 46s-70 -20 -70 -46s24 -46 70 -46z" fill="#fdd15c" ${ol()}/><path d="M34 -34q12 34 0 72M54 -22q8 22 0 46" fill="none" stroke="${LINE}" stroke-width="13" stroke-linecap="round"/>
  <path d="M-34 -40q-6 -24 -22 -26M-14 -44q0 -22 12 -28" fill="none" ${ol(6)}/><g transform="translate(-20 -2) scale(.82)">${face(mood)}</g>`;

/** ダンゴムシ。(0,0) が足もと。maru で まるまる */
export const dango = (maru = false) => maru
  ? `<circle cy="-36" r="37" fill="#8b95ab" ${ol()}/><path d="M-30 -56q30 16 60 0M-36 -36q36 18 72 0M-28 -14q28 14 56 0" fill="none" stroke="#6f7992" stroke-width="7" stroke-linecap="round"/>`
  : `<path d="M-34 0v8M-12 2v8M10 2v8M32 0v8" ${ol(7)}/><path d="M-62 0c0 -48 30 -62 62 -62s62 14 62 62z" fill="#8b95ab" ${ol()}/><path d="M-4 -60q-8 30 0 56M20 -56q-6 28 2 52M42 -42q-4 20 2 38" fill="none" stroke="#6f7992" stroke-width="7" stroke-linecap="round"/><path d="M-54 -34q-14 -12 -14 -24M-44 -46q-6 -12 -2 -24" fill="none" ${ol(5)}/><g transform="translate(-34 -26) scale(.55)">${face('smile')}</g>`;

export const tentou = () => `<circle r="60" fill="transparent"/><path d="M-28 24v10M0 28v10M28 24v10" ${ol(7)}/><circle cx="-38" cy="6" r="24" fill="${LINE}"/><path d="M-44 22c0 -46 22 -58 48 -58s48 16 48 58z" fill="#ef6b52" ${ol()}/><path d="M6 -34v54" ${ol(5)}/><g fill="${LINE}"><circle cx="-14" cy="-8" r="8"/><circle cx="26" cy="-12" r="8"/><circle cx="34" cy="10" r="7"/><circle cx="-10" cy="12" r="6"/></g><circle cx="-46" cy="2" r="5" fill="#fff"/>`;

export const chou = () => `<circle r="66" fill="transparent"/><g class="flap"><path d="M0 0c-20 -46 -64 -40 -54 -6c-22 26 30 44 54 6z" fill="#f590ae" ${ol(6)}/><path d="M0 0c20 -46 64 -40 54 -6c22 26 -30 44 -54 6z" fill="#fbc4d3" ${ol(6)}/></g><path d="M0 -18v36M-2 -22q-6 -14 -14 -16M2 -22q6 -14 14 -16" fill="none" ${ol(7)}/>`;

/** 花。(0,0) が根もと */
export const hana = (c = '#fff', h = 120, core = '#fdd15c') => `<rect x="-50" y="${-h - 50}" width="100" height="${h + 56}" fill="transparent"/><path d="M0 0v${-h}" fill="none" stroke="#5fae5c" stroke-width="11" stroke-linecap="round"/><path d="M0 -20q-40 -4 -46 -36q38 0 46 36q4 -36 44 -40q-2 34 -44 40" fill="#7cc06a" ${ol(5)}/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="0" cy="${-h - 28}" rx="19" ry="24" transform="rotate(${i * 72} 0 ${-h})" fill="${c}" ${ol(5)}/>`).join('')}<circle cy="${-h}" r="16" fill="${core}" ${ol(5)}/>`;

export const ichigo = (h = 120) => `<rect x="-50" y="${-h - 50}" width="100" height="${h + 56}" fill="transparent"/><path d="M0 0v${-h}" fill="none" stroke="#5fae5c" stroke-width="11" stroke-linecap="round"/><path d="M0 -20q-40 -4 -46 -36q38 0 46 36q4 -36 44 -40q-2 34 -44 40" fill="#7cc06a" ${ol(5)}/><path d="M0 ${-h + 46}c-26 -10 -46 -36 -40 -62c6 -22 74 -22 80 0c6 26 -14 52 -40 62z" fill="#ef5b52" ${ol()}/><path d="M-18 ${-h - 6}v6M4 ${-h + 2}v6M20 ${-h - 8}v6M-8 ${-h + 18}v6M14 ${-h + 18}v5" stroke="#ffe08a" stroke-width="6" stroke-linecap="round"/><path d="M-32 ${-h - 28}q14 12 32 4q18 8 32 -4q-12 -14 -32 -12q-20 -2 -32 12z" fill="#7cc06a" ${ol(5)}/>`;

/** 落ち葉。n: 0 まるごと / 1 かじった / 2 つちに なった */
export const ochiba = (n = 0, c = '#e59a4a') => n === 2
  ? `<path d="M-56 6q10 -40 56 -40t56 40z" fill="#6b4a32" ${ol(6)}/><path d="M-22 -8h12M8 -16h14M24 -2h10" stroke="#a57b52" stroke-width="7" stroke-linecap="round"/>`
  : `<rect x="-70" y="-60" width="140" height="80" fill="transparent"/><path d="M-62 -6q22 -54 78 -46q38 4 46 24q-22 38 -70 36q-34 0 -54 -14z" fill="${c}" ${ol(6)}/><path d="M-78 2q60 -34 116 -34M-24 -18l-6 -18M4 -26l8 20" fill="none" stroke="#b8703a" stroke-width="6" stroke-linecap="round"/>${n ? `<circle cx="42" cy="-46" r="20" fill="#a77a50"/><circle cx="-18" cy="6" r="16" fill="#a77a50"/><circle cx="10" cy="-52" r="12" fill="#a77a50"/>` : ''}`;

export const kusa = (c = '#5fae5c') => `<rect x="-62" y="-80" width="124" height="90" fill="transparent"/><path d="M-50 4q-10 -40 -26 -52q32 0 40 26q-2 -34 -6 -56q26 14 32 48q2 -40 20 -58q10 28 4 56q14 -26 40 -30q-18 20 -20 66z" fill="${c}" ${ol(6)}/>`;

export const ishi = (w = 1) => `<g transform="scale(${w} 1)"><path d="M-110 0c-10 -60 30 -104 96 -100c70 -4 130 40 122 100z" fill="#b7b4b8" ${ol(8)}/><path d="M-66 -58q16 -20 42 -22M30 -28h30M-40 -22h20" fill="none" stroke="#908d94" stroke-width="8" stroke-linecap="round"/></g>`;

export const maruta = () => `<rect x="-130" y="-84" width="250" height="84" rx="30" fill="#a8784f" ${ol(8)}/><path d="M-70 -58h70M-20 -30h84" stroke="#84592f" stroke-width="8" stroke-linecap="round"/><ellipse cx="112" cy="-42" rx="28" ry="42" fill="#efd3a3" ${ol(8)}/><ellipse cx="112" cy="-42" rx="12" ry="20" fill="none" stroke="#c79a5e" stroke-width="6"/><path d="M-120 -84q30 -20 60 0q26 -16 50 0" fill="#7cc06a" ${ol(6)}/>`;

export const ari = () => `<path d="M-20 0l-6 16M0 0v16M20 0l6 16" ${ol(5)}/><circle cx="-26" cy="-4" r="14" fill="${LINE}"/><circle r="10" fill="${LINE}"/><ellipse cx="26" cy="-4" rx="18" ry="14" fill="${LINE}"/><circle cx="-30" cy="-7" r="4" fill="#fff"/><path d="M-34 -16l-10 -12" ${ol(4)}/>`;

/** むしめがね。(0,0) がレンズのまん中 */
export const mushimegane = () => `<path d="M62 62l78 84" ${ol(36)}/><path d="M68 68l70 76" stroke="#ef6b52" stroke-width="20" stroke-linecap="round"/><circle r="92" fill="#fff" fill-opacity=".28" ${ol(24)}/><circle r="92" fill="none" stroke="#fdd15c" stroke-width="11"/><path d="M-56 -30q14 -28 42 -34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`;

/** ミミズ：穴から顔を出す。(0,0) が穴 */
export const mimizu = (mood = 'smile') => `
  <path d="M-32 30v-92c0 -46 64 -46 64 0v92z" fill="#f2a0a4" ${ol(8)}/>
  <path d="M-32 -16h64M-32 6h64" stroke="#df8088" stroke-width="6"/>
  <g transform="translate(0 -58) scale(.72)">${face(mood)}</g>`;

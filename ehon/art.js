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

/** おこめ：足もとが (0,0)。高さ約 190。頭の葉が はえかわる部位 */
export const okome = (mood = 'smile') => `
  <path d="M-34 -8q-6 12 -20 9M34 -8q6 12 20 9" fill="none" ${ol(9)}/>
  <path d="M0 -168q-10 -34 -44 -30q4 32 44 30q4 -40 40 -46q6 36 -40 46" fill="#8ccb6e" ${ol()}/>
  <path d="M0 -172c42 0 62 46 62 92c0 50 -26 80 -62 80s-62 -30 -62 -80c0 -46 20 -92 62 -92z" fill="#fffdf3" ${ol(8)}/>
  <path d="M42 -128c12 26 14 70 -4 102" fill="none" stroke="#ecdfc4" stroke-width="13" stroke-linecap="round"/>
  <path class="armL" d="M-58 -66q-24 4 -30 22" fill="none" ${ol(9)}/><path class="armR" d="M58 -66q24 4 30 22" fill="none" ${ol(9)}/>
  ${face(mood, -88)}`;

/** のこされ：おさらの はしに のこった ごはんつぶの かたまり */
export const nokosare = (mood = 'sad', glow = false) => `
  ${glow ? '<circle cy="-52" r="128" fill="#ffe9a0" opacity=".55"/><circle cy="-52" r="96" fill="#fff3c4" opacity=".8"/>' : ''}
  <path d="M-8 -104q-12 -${mood === 'sad' ? 6 : 34} -32 -${mood === 'sad' ? 2 : 28}M4 -104q8 -${mood === 'sad' ? 12 : 40} 28 -${mood === 'sad' ? 0 : 34}" fill="none" ${ol(8)}/>
  <path d="M-78 -8c-22 -18 -14 -50 8 -56c-2 -28 28 -46 50 -36c16 -18 52 -12 58 10c28 -4 46 26 34 46c16 16 4 40 -18 40h-112c-8 0 -14 -1 -20 -4z" fill="${glow ? '#fffbe6' : '#f6ead2'}" ${ol(8)}/>
  <path d="M-52 -78q8 -8 18 -4M46 -76q10 0 14 10M-62 -28q4 10 14 11M52 -20q12 -2 14 -12" fill="none" stroke="#dcc9a4" stroke-width="6" stroke-linecap="round"/>
  ${face(mood, -54, 20)}`;

/** ミミズ：穴から顔を出す。(0,0) が穴 */
export const mimizu = (mood = 'smile') => `
  <path d="M-32 30v-92c0 -46 64 -46 64 0v92z" fill="#f2a0a4" ${ol(8)}/>
  <path d="M-32 -16h64M-32 6h64" stroke="#df8088" stroke-width="6"/>
  <g transform="translate(0 -58) scale(.72)">${face(mood)}</g>`;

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

export const plate = (rx = 170) => `<ellipse cy="10" rx="${rx}" ry="${rx * 0.34}" fill="#d9c7ab"/><ellipse rx="${rx}" ry="${rx * 0.32}" fill="#fffdf6" ${ol(8)}/><ellipse rx="${rx * 0.72}" ry="${rx * 0.2}" fill="none" stroke="#a9d0e6" stroke-width="8"/>`;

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

export const butterfly = () => `<circle r="60" fill="transparent"/><g class="flap"><path d="M0 0c-20 -46 -64 -40 -54 -6c-22 26 30 44 54 6z" fill="#f7a94d" ${ol(6)}/><path d="M0 0c20 -46 64 -40 54 -6c22 26 -30 44 -54 6z" fill="#fbd46a" ${ol(6)}/></g><path d="M0 -18v36" ${ol(9)}/>`;

export const cat = () => `<path d="M-70 0c-14 -70 6 -108 70 -108s84 38 70 108z" fill="#f3b765" ${ol(8)}/><path d="M-56 -88l-6 -48l42 26M56 -88l6 -48l-42 26" fill="#f3b765" ${ol(8)}/><path d="M66 -10q52 0 40 -54" fill="none" ${ol(24)}/><path class="tail" d="M66 -10q52 0 40 -54" fill="none" stroke="#f3b765" stroke-width="11" stroke-linecap="round"/><path d="M-10 -104v16M10 -104v16" stroke="#d98f3a" stroke-width="7" stroke-linecap="round"/><g transform="translate(0 -56)">${face('smile')}</g>`;

export const table = (y = 480) => field(-900, 900 + y, '#fdeccb') + `<g fill="#fbe0ae">${[...Array(24)].map((_, i) => `<circle cx="${-1100 + i * 145}" cy="${70 + (i % 2) * 130}" r="24"/><circle cx="${-1040 + i * 145}" cy="${330 - (i % 2) * 40}" r="15"/>`).join('')}</g>` + field(y, 1400, '#e2a868') + field(y, 12, LINE) + field(y + 70, 7, '#cf9150') + field(y + 170, 7, '#cf9150') + field(y + 300, 7, '#cf9150');

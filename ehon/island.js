// 島（3D）。家具・小物の形は Unity 版と同じデータ（data/goods.json）を使う。
import * as T from 'three';

const R = 12; // 歩ける広さ
const softGeo = (e, flat) => {
  const g = new T.SphereGeometry(0.5, 20, 14), p = g.attributes.position;
  const f = (x) => Math.sign(x) * Math.abs(x) ** e;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2;
    if (e) {
      const r = Math.hypot(x, z) || 1e-9, n = Math.hypot(r, y), c = x / r, s = z / r;
      const a = f(r / n);
      x = a * f(c); z = a * f(s); y = f(y / n);
    }
    y /= 2;
    if (flat) { const low = -0.5 + 0.3 * flat; if (y < low) y += (low - y) * 0.85; }
    p.setXYZ(i, x / 2, y, z / 2);
  }
  g.computeVertexNormals();
  return g;
};
const GEO = [softGeo(0.22), softGeo(), softGeo(0, 0.3), new T.CylinderGeometry(0.5, 0.5, 1, 20), new T.ConeGeometry(0.5, 1, 20), new T.TorusGeometry(0.42, 0.09, 8, 20)];
const VC = new T.MeshLambertMaterial({ vertexColors: true });

/** 部品の並びを1つのメッシュにまとめる（スマホでも軽い）。もとのデータは左手系なので z を裏返す */
function bake(parts) {
  const pos = [], nor = [], col = [], idx = [], m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
  const e = new T.Euler(), q = new T.Quaternion(), d = Math.PI / 180;
  for (const [s, x, y, z, sx, sy, sz, rx, ry, rz, color] of parts) {
    q.setFromEuler(e.set(rx * d, ry * d, rz * d, 'YXZ'));
    q.set(-q.x, -q.y, q.z, q.w);
    m.compose(new T.Vector3(x, y, -z), q, new T.Vector3(sx, sy, sz));
    n3.getNormalMatrix(m);
    c.set(color);
    const g = GEO[s], base = pos.length / 3;
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
    for (const i of g.index.array) idx.push(base + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const mesh = new T.Mesh(g, VC);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const B = 1, SOFT = 2, CYL = 3;
const faceParts = (y, z, w, mood) => [
  [B, -w, y, z, 0.075, mood === 'sad' ? 0.05 : 0.1, 0.05, 0, 0, 0, '#4a332b'], [B, w, y, z, 0.075, mood === 'sad' ? 0.05 : 0.1, 0.05, 0, 0, 0, '#4a332b'],
  [B, -w - 0.09, y - 0.09, z + 0.02, 0.1, 0.06, 0.04, 0, 0, 0, '#f7a9a0'], [B, w + 0.09, y - 0.09, z + 0.02, 0.1, 0.06, 0.04, 0, 0, 0, '#f7a9a0'],
  [B, 0, y - 0.09, z - 0.005, 0.09, 0.045, 0.04, 0, 0, 0, '#e8685f']];
const FRIENDS = {
  okome: () => [[SOFT, 0, 0.6, 0, 0.72, 1.15, 0.66, 0, 0, 0, '#fffaf0'], [B, -0.17, 1.25, 0, 0.34, 0.15, 0.1, 0, 0, -32, '#8ccb6e'], [B, 0.17, 1.29, 0, 0.34, 0.15, 0.1, 0, 0, 34, '#8ccb6e'],
    [B, -0.38, 0.5, -0.05, 0.13, 0.27, 0.14, 0, 0, -30, '#fffaf0'], [B, 0.38, 0.5, -0.05, 0.13, 0.27, 0.14, 0, 0, 30, '#fffaf0'], [B, -0.17, 0.06, -0.05, 0.22, 0.14, 0.28, 0, 0, 0, '#f3e4c6'], [B, 0.17, 0.06, -0.05, 0.22, 0.14, 0.28, 0, 0, 0, '#f3e4c6'], ...faceParts(0.74, -0.32, 0.14)],
  nouka: () => [...KID.filter((p) => !['#5a3d33'].includes(p[10])).map((p) => (p[10] === '#f7a541' ? [...p.slice(0, 10), '#7cc06a'] : p)), [CYL, 0, 1.5, 0, 1.35, 0.07, 1.3, 0, 0, 0, '#f4d58a'], [SOFT, 0, 1.68, 0, 0.72, 0.46, 0.7, 0, 0, 0, '#f4d58a'], [CYL, 0, 1.58, 0, 0.75, 0.1, 0.73, 0, 0, 0, '#e8685f'], [B, 0, 0.86, 0, 0.66, 0.16, 0.6, 0, 0, 0, '#ffffff']],
};
Object.assign(FRIENDS, {
  mitsukeru: () => [[B, 0, 0.58, 0, 1.0, 1.0, 0.86, 0, 0, 0, '#7fc9bd'], [B, 0, 0.34, -0.1, 0.62, 0.5, 0.74, 0, 0, 0, '#d8f1e6'], ...[-0.2, 0.2].flatMap((x) => [[B, x, 0.76, -0.33, 0.38, 0.38, 0.22, 0, 0, 0, '#ffffff'], [B, x * 0.9, 0.76, -0.43, 0.19, 0.2, 0.08, 0, 0, 0, '#4a332b'], [B, x * 0.9 + 0.04, 0.8, -0.47, 0.06, 0.06, 0.04, 0, 0, 0, '#ffffff'], [B, x * 2, 0.55, -0.33, 0.12, 0.07, 0.06, 0, 0, 0, '#f7a9a0'], [B, x, 0.06, -0.06, 0.24, 0.14, 0.3, 0, 0, 0, '#5fae9f']]),
    [B, 0, 0.5, -0.43, 0.1, 0.05, 0.05, 0, 0, 0, '#e8685f'], [B, -0.1, 1.2, 0, 0.14, 0.34, 0.08, 0, 0, 26, '#8ccb6e'], [B, 0.12, 1.22, 0, 0.14, 0.38, 0.08, 0, 0, -24, '#8ccb6e'], [B, -0.5, 0.5, -0.05, 0.14, 0.28, 0.15, 0, 0, -36, '#7fc9bd'], [B, 0.52, 0.56, -0.08, 0.14, 0.28, 0.15, 0, 0, 60, '#7fc9bd'],
    [CYL, 0.66, 0.72, -0.12, 0.06, 0.3, 0.06, 0, 0, 0, '#ef6b52'], [CYL, 0.66, 1.0, -0.12, 0.38, 0.06, 0.38, 90, 0, 0, '#fdd15c'], [CYL, 0.66, 1.0, -0.12, 0.28, 0.08, 0.28, 90, 0, 0, '#dff4fb']],
  hachi: () => [[B, 0, 0.42, 0.1, 0.66, 0.62, 0.92, 0, 0, 0, '#fdd15c'], [B, 0, 0.42, 0.2, 0.685, 0.645, 0.15, 0, 0, 0, '#6a4a3c'], [B, 0, 0.42, 0.43, 0.54, 0.51, 0.13, 0, 0, 0, '#6a4a3c'], [B, -0.3, 0.86, 0.14, 0.36, 0.07, 0.46, 0, 0, -32, '#e6f7ff'], [B, 0.3, 0.86, 0.14, 0.36, 0.07, 0.46, 0, 0, 32, '#e6f7ff'], [CYL, -0.11, 0.78, -0.2, 0.04, 0.24, 0.04, -24, 0, 12, '#6a4a3c'], [CYL, 0.11, 0.78, -0.2, 0.04, 0.24, 0.04, -24, 0, -12, '#6a4a3c'], ...faceParts(0.48, -0.31, 0.14)],
});
const HOMES = { okome: [-3.2, 0.2], nouka: [-3.4, -1.7], mitsukeru: [3.2, 0.2], hachi: [3.6, -1.7] };
const TALL = { okome: 1.75, nouka: 2.1, mitsukeru: 1.75, hachi: 2.0 };
const KID = [[CYL, -0.14, 0.17, 0, 0.17, 0.34, 0.17, 0, 0, 0, '#5b7fb5'], [CYL, 0.14, 0.17, 0, 0.17, 0.34, 0.17, 0, 0, 0, '#5b7fb5'], [B, -0.14, 0.06, -0.05, 0.22, 0.14, 0.3, 0, 0, 0, '#e85d5d'], [B, 0.14, 0.06, -0.05, 0.22, 0.14, 0.3, 0, 0, 0, '#e85d5d'],
  [SOFT, 0, 0.58, 0, 0.62, 0.62, 0.5, 0, 0, 0, '#f7a541'], [B, -0.36, 0.58, 0, 0.17, 0.42, 0.17, 0, 0, -24, '#f7a541'], [B, 0.36, 0.58, 0, 0.17, 0.42, 0.17, 0, 0, 24, '#f7a541'], [B, 0, 1.2, 0, 0.86, 0.82, 0.8, 0, 0, 0, '#fbdcbf'], [B, 0, 1.34, 0.08, 0.95, 0.76, 0.84, 0, 0, 0, '#5a3d33'], [B, 0, 1.47, -0.26, 0.7, 0.3, 0.34, 0, 0, 0, '#5a3d33'], ...faceParts(1.15, -0.41, 0.16)];

const tree = (s) => [[CYL, 0, 0.7 * s, 0, 0.34 * s, 1.5 * s, 0.34 * s, 0, 0, 0, '#a8784f'], [B, 0, 1.9 * s, 0, 1.8 * s, 1.6 * s, 1.8 * s, 0, 0, 0, '#5fae5c'], [B, 0.35 * s, 2.45 * s, 0.1, 1.2 * s, 1.1 * s, 1.2 * s, 0, 0, 0, '#86c76c'], [B, -0.5 * s, 2.1 * s, -0.4 * s, 0.17, 0.17, 0.17, 0, 0, 0, '#e8685f'], [B, 0.4 * s, 1.75 * s, -0.8 * s, 0.17, 0.17, 0.17, 0, 0, 0, '#e8685f']];
const BOOK = [[3, 0, 0.3, 0, 1.3, 0.6, 1.3, 0, 0, 0, '#a8784f'], [0, -0.85, 0.95, 0, 1.7, 0.16, 2.1, -24, 0, -7, '#ef6b52'], [0, 0.85, 0.95, 0, 1.7, 0.16, 2.1, -24, 0, 7, '#ef6b52'], [0, -0.8, 1.07, 0, 1.5, 0.14, 1.9, -24, 0, -7, '#fffaf0'], [0, 0.8, 1.07, 0, 1.5, 0.14, 1.9, -24, 0, 7, '#fffaf0'],
  [B, -0.8, 1.18, 0, 0.62, 0.06, 0.62, -24, 0, 0, '#fdd15c'], ...[0.45, 0.1, -0.25].map((z) => [0, 0.8, 1.17 + z * 0.42, z, 0.95, 0.03, 0.1, -24, 0, 7, '#e6cfa6'])];
const TANBO = [[0, 0, 0.08, 0, 5, 0.26, 3.6, 0, 0, 0, '#9a7550'], [0, 0, 0.17, 0, 4.5, 0.12, 3.1, 0, 0, 0, '#8ed0e6'],
  ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((x) => [-1, 0, 1].flatMap((z) => [[CYL, x, 0.55, z, 0.07, 0.8, 0.07, 0, 0, 0, '#b9a53c'], [B, x - 0.14, 0.6, z, 0.1, 0.6, 0.06, 0, 0, 20, '#a9b04a'], [B, x + 0.12, 1.0, z, 0.2, 0.34, 0.18, 0, 0, -35, '#f4c84e'], [B, x + 0.26, 0.84, z, 0.16, 0.26, 0.15, 0, 0, -10, '#f7d56a']]))];

const flower = (x, z, c, h = 0.5) => [[CYL, x, h / 2 + 0.1, z, 0.07, h, 0.07, 0, 0, 0, '#5fae5c'], ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566; return [B, x + Math.sin(a) * 0.15, h + 0.12 + Math.cos(a) * 0.11, z - Math.cos(a) * 0.1, 0.2, 0.2, 0.12, -40, 0, 0, c]; }), [B, x, h + 0.14, z - 0.06, 0.15, 0.15, 0.13, 0, 0, 0, '#f7a541']];
const HANABATAKE = [[B, 0, 0.02, 0, 5.2, 0.24, 3.8, 0, 0, 0, '#86c76c'], ...[[-2, -0.9, '#f590ae'], [-1.1, -1.2, '#ffffff'], [-0.2, -0.8, '#fdd15c'], [-1.7, 0.2, '#ffffff'], [-0.7, 0.3, '#f590ae'], [-1.9, 1.1, '#fdd15c'], [-0.9, 1.3, '#ffffff'], [0.2, 1.2, '#f590ae'], [2, 0.9, '#fdd15c'], [0.4, 0.1, '#ffffff']].flatMap(([x, z, c], i) => flower(x, z, c, 0.45 + (i % 3) * 0.1)),
  [B, 1.5, 0.22, -0.7, 1.3, 0.75, 0.95, 0, 0, 0, '#b7b4b8'], [B, 0.95, 0.16, -1.2, 0.6, 0.42, 0.5, 0, 0, 0, '#c9c6ca'], [CYL, 1.35, 0.3, 0.75, 0.36, 1.1, 0.36, 0, 0, 90, '#a8784f'], [CYL, 0.79, 0.3, 0.75, 0.28, 0.04, 0.28, 0, 0, 90, '#efd3a3']];

export function createIsland(canvas, marks, goods, on) {
  const byKey = Object.fromEntries(goods.map((g) => [g.key, g]));
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 200);
  const hemi = new T.HemisphereLight('#ffffff', '#d8cba8', 2.1), sun = new T.DirectionalLight('#fff3dc', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.002;
  scene.add(hemi, sun, sun.target);

  /** 本当の時刻で空の色が変わる */
  function sky() {
    const h = new Date().getHours();
    const [c, a, b, s] = h >= 6 && h < 16 ? ['#a5dcf2', 2.1, 2.2, '#fff3dc'] : h >= 16 && h < 19 ? ['#f9c39b', 1.7, 1.9, '#ffc48f'] : ['#4d5a92', 1.5, 0.9, '#b9c6ff'];
    scene.background = new T.Color(c);
    scene.fog = new T.Fog(c, 30, 75);
    hemi.intensity = a; sun.intensity = b; sun.color.set(s);
  }
  sky();

  const wob = (a) => 1 + 0.03 * Math.sin(3 * a) + 0.02 * Math.sin(5 * a + 1);
  function disc(r, y, color, seg = 72) {
    const sh = new T.Shape([...Array(seg)].map((_, i) => { const a = i / seg * Math.PI * 2; return new T.Vector2(Math.cos(a) * r * wob(a), Math.sin(a) * r * wob(a)); }));
    const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshLambertMaterial({ color }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.receiveShadow = true;
    scene.add(m);
  }
  disc(120, -0.3, '#6cc3e8'); disc(16.4, -0.26, '#c9ecf7'); disc(15.6, -0.12, '#f7e2b2'); disc(13.4, 0, '#a5d884');
  [[-3, 4, 1.6], [5, 3, 2], [3, -7, 1.7], [-8, 5, 1.5], [8, -3, 1.8], [-4, -8, 1.4]].forEach(([x, z, r]) => { const m = new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshLambertMaterial({ color: '#97cd77' })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; scene.add(m); });

  const fixed = [];
  const put = (parts, x, z, r, ry = 0) => { const m = bake(parts); m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m); if (r) fixed.push([x, z, r]); return m; };
  [[-11.3, -3.2, 1], [-9, -8, 1.2], [-4.6, -11, 1], [0.5, -12, 1.25], [5.5, -10.6, 1], [9.4, -7.2, 1.15], [11.6, -2, 0.95], [11.3, 4, 1.05], [-11.6, 3, 1.1]].forEach(([x, z, s], i) => put(tree(s), x, z, 0.9, i));
  const book = put(BOOK, 0, -3.5, 1.9);
  // 絵本の舞台。その本を読むと あらわれる
  const stages = {
    tanbo: { m: put(TANBO, -6, -4.2, 0), look: [-4.5, -2.6], block: [[-7.3, -4.2, 1.9], [-4.8, -4.2, 1.9]] },
    hanabatake: { m: put(HANABATAKE, 6, -4.2, 0), look: [4.5, -2.6], block: [[4.8, -4.2, 1.9], [7.3, -4.2, 1.9]] },
  };
  Object.values(stages).forEach((s) => { s.m.visible = false; });
  const blocks = () => Object.values(stages).flatMap((s) => (s.m.visible ? s.block : []));

  const player = bake(KID);
  player.position.set(0, 0, 1.5);
  scene.add(player);
  let goal = null, arrive = null;

  // ---- 置いたもの ----
  function build(key) {
    const g = byKey[key], root = new T.Group();
    root.add(bake(g.parts.filter((p) => !p[12])));
    const mv = g.parts.filter((p) => p[12]);
    if (mv.length) {
      const piv = new T.Group(), m = bake(mv);
      piv.position.y = g.sway[0]; m.position.y = -g.sway[0];
      piv.add(m); root.add(piv);
      root.userData.sway = { piv, a: g.sway[1] * Math.PI / 180, s: g.sway[2], x: g.sway[3] };
    }
    return root;
  }
  let placed = [], views = [];
  const drop = (o) => { scene.remove(o); o.traverse((m) => m.geometry?.dispose()); };
  function setPlaced(list) {
    views.forEach(drop);
    placed = list;
    views = list.map((p) => { const v = build(p.k); v.position.set(p.x, 0, p.z); v.rotation.y = p.r; scene.add(v); return v; });
  }
  const pops = new Map();
  const pop = (o) => pops.set(o, 0);

  // ---- なかま ----
  const friends = {};
  function addFriend(id, near) {
    if (friends[id]) return;
    const m = bake(FRIENDS[id]()), home = HOMES[id];
    m.position.set(...(near ? [player.position.x + near, 0, player.position.z + 0.7] : [home[0], 0, home[1]]));
    scene.add(m);
    const mark = document.createElement('div');
    mark.className = 'mark'; mark.textContent = '！'; mark.hidden = true;
    marks.append(mark);
    friends[id] = { id, m, home, goal: null, rest: near ? 5 : 1 + Math.random() * 2, mark, h: TALL[id], air: id === 'hachi' ? 0.55 : 0 };
    pop(m);
  }

  const solids = () => [...fixed, ...blocks(), ...placed.filter((p) => !byKey[p.k].small).map((p) => [p.x, p.z, byKey[p.k].radius])];
  /** 歩く。つかえたら ふちにそって よける */
  function walk(o, to, speed, dt, stop) {
    const dx = to[0] - o.position.x, dz = to[1] - o.position.z, d = Math.hypot(dx, dz);
    if (d < stop) return true;
    const ux = dx / d, uz = dz / d, st = Math.min(d, speed * dt);
    let x = o.position.x + ux * st, z = o.position.z + uz * st;
    for (const [cx, cz, cr] of solids()) {
      const ox = x - cx, oz = z - cz, l = Math.hypot(ox, oz), r = cr + 0.35;
      if (l >= r) continue;
      if (Math.hypot(to[0] - cx, to[1] - cz) < r && d < r + 0.6) return true;
      const nx = l ? ox / l : 1, nz = l ? oz / l : 0, side = nx * uz - nz * ux >= 0 ? 1 : -1;
      x = cx + nx * r - nz * side * st; z = cz + nz * r + nx * side * st;
    }
    const far = Math.hypot(x, z);
    if (far > R) { x *= R / far; z *= R / far; if (Math.hypot(...to) > R) return true; }
    o.position.x = x; o.position.z = z;
    turnTo(o, Math.atan2(ux, uz), dt * 10);
    return false;
  }
  const turnTo = (o, a, k) => { let d = (a - o.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; o.rotation.y += d * Math.min(1, k); };

  // ---- さわる ----
  const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0), tmp = new T.Vector3();
  const ground = (e) => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return ray.ray.intersectPlane(floor, tmp) ? [tmp.x, tmp.z] : null; };
  const screen = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * canvas.clientWidth, (1 - tmp.y) / 2 * canvas.clientHeight]; };
  let ghost = null, dragging = false, paused = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (paused) return;
    if (ghost) { dragging = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } moveGhost(ground(e)); return; }
    const near = (p, r) => Math.hypot(e.clientX - p[0], e.clientY - p[1]) < r, unit = screen(1, 0, player.position.z)[0] - screen(0, 0, player.position.z)[0];
    const gap = (x) => { const s = screen(x.m.position.x, 0.6 + x.air, x.m.position.z); return Math.hypot(e.clientX - s[0], e.clientY - s[1]); };
    const f = Object.values(friends).filter((x) => gap(x) < Math.max(34, unit * 0.9)).sort((a, b) => gap(a) - gap(b))[0];
    if (f) { pop(f.m); on.tap(); f.goal = null; f.rest = 8; goal = () => [f.m.position.x, f.m.position.z]; goal.stop = 1.7; arrive = () => { turnTo(f.m, Math.atan2(player.position.x - f.m.position.x, player.position.z - f.m.position.z), 1); on.friend(f.id); }; return; }
    if (near(screen(0, 1, -3.5), Math.max(50, unit * 1.7))) { pop(book); on.tap(); goal = () => [0, -0.9]; goal.stop = 0.3; arrive = on.book; return; }
    let best = -1, bd = 1;
    placed.forEach((p, i) => { const g = byKey[p.k], s = screen(p.x, g.small ? 0.25 : 0.6, p.z), d = Math.hypot(e.clientX - s[0], e.clientY - s[1]) / Math.max(24, unit * (g.small ? 0.35 : g.radius)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { pop(views[best]); on.tap(); on.thing(best); return; }
    const p = ground(e);
    if (p) { goal = () => p; goal.stop = 0.12; arrive = null; ring.position.set(p[0], 0.03, p[1]); ring.visible = true; }
  });
  canvas.addEventListener('pointermove', (e) => { if (ghost && dragging) moveGhost(ground(e)); });
  const release = () => { if (ghost && dragging) focus.set(ghost.x, 0, ghost.z); dragging = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  const ring = new T.Mesh(new T.RingGeometry(0.28, 0.42, 28), new T.MeshBasicMaterial({ color: '#ffe066' }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);

  // ---- おく ----
  const spot = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.75 }));
  spot.rotation.x = -Math.PI / 2; spot.position.y = 0.03; spot.visible = false; scene.add(spot);
  const snap = (v) => Math.round(v * 2) / 2;
  function free(x, z) {
    const r = byKey[ghost.k].radius;
    if (Math.hypot(x, z) + r > R) return false;
    if ([...fixed, ...blocks(), [player.position.x, player.position.z, 0.4]].some(([a, b, c]) => Math.hypot(x - a, z - b) < r + c)) return false;
    return !placed.some((p, i) => i !== ghost.index && Math.hypot(x - p.x, z - p.z) < r + byKey[p.k].radius - 0.001);
  }
  function moveGhost(p) {
    if (!p) return;
    const l = Math.max(1, Math.hypot(...p) / (R - 0.5));
    ghost.x = snap(p[0] / l); ghost.z = snap(p[1] / l);
    ghost.v.position.set(ghost.x, 0, ghost.z);
    ghost.v.rotation.y = ghost.r;
    spot.position.x = ghost.x; spot.position.z = ghost.z;
    ghost.ok = free(ghost.x, ghost.z);
    spot.material.color.set(ghost.ok ? '#ffe066' : '#f0705c');
  }
  const focus = new T.Vector3();
  function beginPlace(k, index = -1, from) {
    const p = placed[index];
    goal = arrive = null; ring.visible = false;
    ghost = { k, index, r: p?.r ?? from?.r ?? 0, v: build(k) };
    scene.add(ghost.v);
    if (p) views[index].visible = false;
    spot.visible = true;
    spot.scale.setScalar(byKey[k].radius * 1.15);
    let [x, z] = p ? [p.x, p.z] : from ? [from.x, from.z] : [player.position.x, player.position.z + 2];
    if (!p) { let bd = 1e9, b = [x, z]; for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) { const q = [snap(x) + i / 2, snap(z) + j / 2], d = i * i + j * j; if (d < bd && free(...q)) { bd = d; b = q; } } [x, z] = b; }
    moveGhost([x, z]);
    focus.set(ghost.x, 0, ghost.z);
  }
  function endPlace() {
    if (!ghost) return;
    if (ghost.index >= 0) views[ghost.index].visible = true;
    drop(ghost.v);
    ghost = null; spot.visible = false;
  }

  // ---- 絵（けいじ・かばん用） ----
  const shots = {};
  function shot(key) {
    if (shots[key]) return shots[key];
    const s = new T.Scene(), o = FRIENDS[key] ? bake(FRIENDS[key]()) : build(key), size = 256;
    s.add(new T.HemisphereLight('#fff', '#d8cba8', 2.3), Object.assign(new T.DirectionalLight('#fff3dc', 2)), o);
    s.children[1].position.set(-4, 7, 6);
    const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2;
    const k = new T.PerspectiveCamera(25, 1, 0.1, 60);
    k.position.copy(c).add(new T.Vector3(FRIENDS[key] ? -0.2 : -0.45, FRIENDS[key] ? 0.15 : 0.5, 1).setLength(r / Math.sin(12.5 * Math.PI / 180)));
    k.lookAt(c);
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4, colorSpace: T.SRGBColorSpace });
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(s, k);
    const px = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    renderer.setRenderTarget(null);
    rt.dispose(); drop(o);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const x = cv.getContext('2d'), im = x.createImageData(size, size);
    for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    x.putImageData(im, 0, 0);
    return (shots[key] = cv.toDataURL());
  }

  // ---- 毎フレーム ----
  const look = new T.Vector3(0, 0, 0.5);
  let w = 0, h = 0, last = performance.now(), t = 0, nextSky = 60;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (paused || document.hidden) return;
    t += dt;
    if (t > nextSky) { sky(); nextSky = t + 60; }
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    let walking = false;
    if (goal && !ghost) {
      const before = player.position.clone();
      if (walk(player, goal(), 4.2, dt, goal.stop)) { const f = arrive; goal = arrive = null; ring.visible = false; f?.(); }
      else {
        walking = true;
        stuck = player.position.distanceTo(before) < dt ? stuck + dt : 0;
        if (stuck > 0.8) { stuck = 0; const f = arrive; goal = arrive = null; ring.visible = false; f?.(); }
      }
    }
    player.position.y = walking ? Math.abs(Math.sin(t * 11)) * 0.13 : 0;
    player.rotation.z = walking ? Math.sin(t * 11) * 0.06 : 0;
    for (const f of Object.values(friends)) {
      if (f.goal) { if (walk(f.m, f.goal, 1.5, dt, 0.15) || (f.time -= dt) < 0) { f.goal = null; f.rest = 1.5 + Math.random() * 3; if (Math.random() < 0.6) pop(f.m); } f.m.position.y = Math.abs(Math.sin(t * 8)) * 0.1; }
      else {
        f.m.position.y = 0;
        if ((f.rest -= dt) < 0) {
          const big = placed.filter((p) => !byKey[p.k].small), p = Math.random() < 0.4 && big[big.length * Math.random() | 0], a = Math.random() * 6.28;
          f.goal = p ? [p.x + Math.cos(a) * (byKey[p.k].radius + 0.8), p.z + Math.sin(a) * (byKey[p.k].radius + 0.8)] : [f.home[0] + Math.cos(a) * 2.6, f.home[1] + Math.sin(a) * 2.2];
          // おねがいがある間は、画面から出ないよう 主人公のそばにいる
          if (!f.mark.hidden) f.goal = [player.position.x + Math.cos(a) * 1.7, player.position.z + 0.4 + Math.abs(Math.sin(a)) * 1.3];
          f.time = 7;
        }
      }
      if (f.air) f.m.position.y = f.air + Math.sin(t * 3) * 0.12;
      if (!f.mark.hidden) { const s = screen(f.m.position.x, f.h + Math.sin(t * 4) * 0.06, f.m.position.z); f.mark.style.transform = `translate(${s[0]}px,${s[1]}px)`; }
    }
    for (const v of ghost ? [...views, ghost.v] : views) { const s = v.userData.sway; if (s) s.piv.rotation[s.x ? 'x' : 'z'] = Math.sin(t * s.s) * s.a; }
    for (const [o, k] of pops) { const n = k + dt / 0.5, a = n >= 1 ? 0 : Math.sin(n * Math.PI * 3) * (1 - n) * 0.2; o.scale.set(1 - a, 1 + a, 1 - a); if (n >= 1) pops.delete(o); else pops.set(o, n); }
    const to = ghost ? focus : t < peekEnd ? peekAt : player.position;
    look.x += (to.x - look.x) * Math.min(1, dt * 4); look.z += (to.z - 0.6 - look.z) * Math.min(1, dt * 4);
    const far = cam.aspect < 1 ? 21 : 16.5;
    cam.position.set(look.x, far * 0.62, look.z + far * 0.79);
    cam.lookAt(look.x, 0.5, look.z);
    sun.target.position.copy(look); sun.position.set(look.x - 8, 17, look.z + 9);
    renderer.render(scene, cam);
  }
  let stuck = 0, peekEnd = 0;
  const peekAt = new T.Vector3();
  requestAnimationFrame(frame);

  return {
    shot, addFriend, setPlaced, beginPlace, endPlace, pop: (i) => pop(views[i]),
    pause: (v) => { paused = v; },
    /** 少しの間だけ、カメラを そこへ向ける */
    peek: (stage, sec) => { const [x, z] = stages[stage].look; peekAt.set(x, 0, z); peekEnd = t + sec; },
    showStage: (id) => { const { m } = stages[id]; if (!m.visible) { m.visible = true; pop(m); } },
    covered: (p) => blocks().some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r + byKey[p.k].radius - 0.3),
    setMark: (id, v) => { if (friends[id]) friends[id].mark.hidden = !v; },
    turn: () => { ghost.r = (ghost.r - Math.PI / 4) % (Math.PI * 2); moveGhost([ghost.x, ghost.z]); pop(ghost.v); },
    ghost: () => ghost && { k: ghost.k, index: ghost.index, x: ghost.x, z: ghost.z, r: ghost.r, ok: ghost.ok },
    /** 置いたものを見に来る */
    gather: (x, z) => Object.values(friends).forEach((f, i) => { f.goal = [x + [-1.5, 1.5, -0.8, 0.8][i % 4], z + (i < 2 ? 0.7 : 1.7)]; f.time = 7; }),
    hearts: (id) => { const f = friends[id]; if (!f) return; pop(f.m); const s = screen(f.m.position.x, f.h, f.m.position.z); for (let i = 0; i < 5; i++) { const e = document.createElement('div'); e.className = 'heart'; e.style.cssText = `left:${s[0] - 13 + (i - 2) * 24}px;top:${s[1] - 10}px;animation-delay:${i * 0.1}s;background:#ee7c98;clip-path:path("M13 24C-6 11 3 0 13 7C23 0 32 11 13 24Z")`; marks.append(e); setTimeout(() => e.remove(), 1900); } },
  };
}

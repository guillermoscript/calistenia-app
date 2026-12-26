// Bakes the MakeHuman base mesh (CC0) into assets/mh-body.json for the mannequin:
//   node mh/build-body.mjs [--muscle 0.8] [--lean 0.35] [--height 1.8]
// - body shape: 50/50 male/female ("gender-neutral"), young, muscular and lean
// - joints: MakeHuman's skeleton joints (means of vertex sets), in metres
// - skin weights: MakeHuman's 163-bone weights summed onto our 18 segment bones
// Everything here is MakeHuman *asset* data (base mesh, targets, skeleton,
// weights), all released under CC0 — see assets/makehuman/LICENSE.ASSETS.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const dir = new URL('../assets/makehuman/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const { values: a } = parseArgs({ options: {
  muscle: { type: 'string', default: '1' }, lean: { type: 'string', default: '0' }, height: { type: 'string', default: '1.8' },
  male: { type: 'string', default: '0.62' }, subdiv: { type: 'string', default: '1' },
} });
const MUSCLE = +a.muscle, LEAN = +a.lean, HEIGHT = +a.height, MALE = +a.male, SUBDIV = +a.subdiv;

// ---- base mesh
const V = [], faces = [], groupVerts = {};
let group = '';
for (const line of read('base.obj').split('\n')) {
  if (line.startsWith('v ')) { const [, x, y, z] = line.split(/\s+/); V.push([+x, +y, +z]); }
  else if (line.startsWith('g ')) group = line.slice(2).trim();
  else if (line.startsWith('f ')) {
    const f = line.split(/\s+/).slice(1).filter(Boolean).map(t => parseInt(t) - 1);
    if (group === 'body') faces.push(f);
    else (groupVerts[group] ??= new Set()); f.forEach(i => groupVerts[group]?.add(i));
  }
}

// ---- shape targets: gender 0.5, young, muscle/weight macro
function applyTarget(file, w) {
  if (!w) return;
  for (const line of read(file).split('\n')) {
    if (!line || line[0] === '#') continue;
    const [i, dx, dy, dz] = line.trim().split(/\s+/).map(Number);
    V[i][0] += w * dx; V[i][1] += w * dy; V[i][2] += w * dz;
  }
}
for (const [g, w] of [['male', MALE], ['female', 1 - MALE]]) {
  applyTarget(`caucasian-${g}-young.target`, w);
  // LEAN > 0 blends toward min weight, < 0 toward max weight (bulkier)
  applyTarget(`universal-${g}-young-maxmuscle-averageweight.target`, w * MUSCLE * (1 - Math.abs(LEAN)));
  applyTarget(`universal-${g}-young-maxmuscle-${LEAN >= 0 ? 'min' : 'max'}weight.target`, w * MUSCLE * Math.abs(LEAN));
}

// ---- joints
const skel = JSON.parse(read('default.mhskel'));
const jointRaw = name => {
  const ids = skel.joints[name];
  const p = [0, 0, 0];
  for (const i of ids) for (let c = 0; c < 3; c++) p[c] += V[i][c] / ids.length;
  return p;
};
const head = b => jointRaw(skel.bones[b].head), tail = b => jointRaw(skel.bones[b].tail);

// ---- units: metres, feet on the floor, centred, requested height
const used = new Set(faces.flat());
let minY = 1e9, maxY = -1e9;
for (const i of used) { minY = Math.min(minY, V[i][1]); maxY = Math.max(maxY, V[i][1]); }
const s = HEIGHT / (maxY - minY);
const ankleZ = (head('foot.L')[2] + head('foot.R')[2]) / 2;
const T = p => [p[0] * s, (p[1] - minY) * s, (p[2] - ankleZ) * s];

// which MakeHuman side is the figure's left (+X, figure faces +Z)?
const L = head('upperleg01.L')[0] > 0 ? 'L' : 'R', R = L === 'L' ? 'R' : 'L';
const mhSide = S => (S === 'L' ? L : R);

// ---- our 18 segments from MakeHuman joints
const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2);
const J = {};
const hip = mid(head('upperleg01.L'), head('upperleg01.R'));
J.pelvis = [hip, head('spine03')];
J.torso = [head('spine03'), head('neck01')];
J.neck = [head('neck01'), head('head')];
J.head = [head('head'), tail('head')];
for (const S of ['L', 'R']) {
  const m = mhSide(S);
  J[`upperArm.${S}`] = [head(`upperarm01.${m}`), head(`lowerarm01.${m}`)];
  J[`forearm.${S}`] = [head(`lowerarm01.${m}`), head(`wrist.${m}`)];
  J[`hand.${S}`] = [head(`wrist.${m}`), tail(`finger3-3.${m}`)];
  J[`thigh.${S}`] = [head(`upperleg01.${m}`), head(`lowerleg01.${m}`)];
  J[`shin.${S}`] = [head(`lowerleg01.${m}`), head(`foot.${m}`)];
  J[`foot.${S}`] = [head(`foot.${m}`), head(`toe3-1.${m}`)];
  J[`toes.${S}`] = [head(`toe3-1.${m}`), tail(`toe3-3.${m}`)];
}
// extra rig: clavicle/scapula (sternoclavicular joint → shoulder joint) and
// the finger joints (per finger: 3 joint heads + tip), for gripping a bar
const extra = {};
for (const S of ['L', 'R']) {
  const m = mhSide(S);
  extra[`clav.${S}`] = [head(`clavicle.${m}`), head(`upperarm01.${m}`)];
  for (let f = 1; f <= 5; f++) extra[`finger${f}.${S}`] = [head(`finger${f}-1.${m}`), head(`finger${f}-2.${m}`), head(`finger${f}-3.${m}`), tail(`finger${f}-3.${m}`)];
}
// palm normal (hand "front"): across the knuckles × along the hand, pointing to the thumb's side of the palm
const sub = (p, q) => p.map((v, i) => v - q[i]);
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const palm = {};
for (const S of ['L', 'R']) {
  const m = mhSide(S);
  const across = sub(head(`finger2-1.${m}`), head(`finger5-1.${m}`));
  const along = sub(head(`finger3-1.${m}`), head(`wrist.${m}`));
  let n = cross(across, along);
  const c = mid(head(`wrist.${m}`), head(`finger3-1.${m}`));
  if (dot(n, sub(tail(`finger1-3.${m}`), c)) < 0) n = n.map(x => -x);
  const l = Math.hypot(...n);
  palm[S] = n.map(x => x / l);
}
const centroid = ids => { const p = [0, 0, 0]; for (const i of ids) for (let c = 0; c < 3; c++) p[c] += V[i][c] / ids.size; return p; };
const eyes = ['l', 'r'].map(e => T(centroid(groupVerts[`joint-${e}-eye`])));

// ---- skin weights → segments
const SEG = {
  root: 'pelvis', 'pelvis.L': 'pelvis', 'pelvis.R': 'pelvis', spine05: 'pelvis', spine04: 'pelvis',
  spine03: 'torso', spine02: 'torso', spine01: 'torso', neck01: 'neck', neck02: 'neck', neck03: 'neck', head: 'head',
};
function segOf(bone) {
  if (SEG[bone]) return SEG[bone];
  const m = bone.match(/\.(L|R)$/);
  if (m) {
    const S = m[1] === L ? 'L' : 'R';
    const b = bone.slice(0, -2);
    if (/^breast/.test(b)) return 'torso';
    if (/^clavicle/.test(b)) return `clav.${S}`;
    if (/^shoulder01/.test(b)) return `shoulderMid.${S}`; // → the clavicle/arm half-rotation helper
    const f = b.match(/^finger(\d)-(\d)/);
    if (f) return `finger${f[1]}${f[2]}.${S}`;
    if (/^upperarm/.test(b)) return `upperArm.${S}`;
    if (/^lowerarm02/.test(b)) return `forearmTwist.${S}`; // distal forearm follows the wrist's twist
    if (/^lowerarm/.test(b)) return `forearm.${S}`;
    if (/^(wrist|metacarpal)/.test(b)) return `hand.${S}`;
    if (/^upperleg/.test(b)) return `thigh.${S}`;
    if (/^lowerleg/.test(b)) return `shin.${S}`;
    if (/^foot/.test(b)) return `foot.${S}`;
    if (/^toe/.test(b)) return `toes.${S}`;
  }
  const p = skel.bones[bone]?.parent;
  return p ? segOf(p) : 'pelvis'; // facial rig etc. → up the chain (head)
}
const FINGER_BONES = S => [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(k => `finger${f}${k}.${S}`));
const BONES = [...Object.keys(J), 'forearmTwist.L', 'forearmTwist.R', 'clav.L', 'clav.R', 'shoulderMid.L', 'shoulderMid.R', ...FINGER_BONES('L'), ...FINGER_BONES('R')];
const W = new Map(); // vertex → { seg: weight }
const mhw = JSON.parse(read('default_weights.mhw'));
for (const [bone, list] of Object.entries(mhw.weights)) {
  const sg = segOf(bone);
  for (const [i, w] of list) {
    if (!used.has(i)) continue;
    const m = W.get(i) ?? {}; m[sg] = (m[sg] ?? 0) + w; W.set(i, m);
  }
}

// ---- Catmull-Clark: smoother silhouette + finer highlight edges. New
// points get averaged skin weights; original vertices keep theirs.
let P = [...used].sort((x, y) => x - y);
const idx = new Map(P.map((v, i) => [v, i]));
let pts = P.map(i => T(V[i]));
let wts = P.map(i => W.get(i) ?? { pelvis: 1 });
let polys = faces.map(f => f.map(i => idx.get(i)));
const avgW = list => { const o = {}; for (const w of list) for (const [k, x] of Object.entries(w)) o[k] = (o[k] ?? 0) + x / list.length; return o; };
for (let level = 0; level < SUBDIV; level++) {
  const np = pts.length;
  const facePt = polys.map(f => f.reduce((a, i) => a.map((v, c) => v + pts[i][c] / f.length), [0, 0, 0]));
  const edges = new Map(); // "a:b" → { faces: [], id }
  const key = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);
  polys.forEach((f, fi) => f.forEach((a, k) => {
    const b = f[(k + 1) % f.length], e = edges.get(key(a, b)) ?? { a, b, faces: [] };
    e.faces.push(fi); edges.set(key(a, b), e);
  }));
  const newPts = pts.map(p => [...p]), newW = [...wts];
  // vertex update
  const vFaces = pts.map(() => []), vEdges = pts.map(() => []);
  polys.forEach((f, fi) => f.forEach(i => vFaces[i].push(fi)));
  for (const e of edges.values()) { vEdges[e.a].push(e); vEdges[e.b].push(e); }
  for (let i = 0; i < np; i++) {
    const boundary = vEdges[i].filter(e => e.faces.length < 2);
    if (boundary.length) {
      const nbrs = boundary.map(e => (e.a === i ? e.b : e.a));
      newPts[i] = pts[i].map((v, c) => 0.75 * v + 0.125 * (pts[nbrs[0]][c] + pts[nbrs[1] ?? nbrs[0]][c]));
      continue;
    }
    const n = vFaces[i].length;
    const F = vFaces[i].reduce((a, fi) => a.map((v, c) => v + facePt[fi][c] / n), [0, 0, 0]);
    const R = vEdges[i].reduce((a, e) => a.map((v, c) => v + (pts[e.a][c] + pts[e.b][c]) / 2 / vEdges[i].length), [0, 0, 0]);
    newPts[i] = pts[i].map((v, c) => (F[c] + 2 * R[c] + (n - 3) * v) / n);
  }
  const fIds = facePt.map((p, fi) => { newPts.push(p); newW.push(avgW(polys[fi].map(i => wts[i]))); return newPts.length - 1; });
  for (const e of edges.values()) {
    const m = e.faces.length === 2
      ? pts[e.a].map((v, c) => (v + pts[e.b][c] + facePt[e.faces[0]][c] + facePt[e.faces[1]][c]) / 4)
      : pts[e.a].map((v, c) => (v + pts[e.b][c]) / 2);
    newPts.push(m); newW.push(avgW([wts[e.a], wts[e.b]])); e.id = newPts.length - 1;
  }
  const out = [];
  polys.forEach((f, fi) => f.forEach((v, k) => {
    const prev = f[(k + f.length - 1) % f.length], next = f[(k + 1) % f.length];
    out.push([v, edges.get(key(v, next)).id, fIds[fi], edges.get(key(prev, v)).id]);
  }));
  pts = newPts; wts = newW; polys = out;
}

// ---- compact output: body vertices only, quads, top-4 weights
const positions = [], skinIndex = [], skinWeight = [];
pts.forEach((p, i) => {
  positions.push(...p.map(v => +v.toFixed(5)));
  const w = Object.entries(wts[i]).sort((x, y) => y[1] - x[1]).slice(0, 4);
  const sum = w.reduce((t, x) => t + x[1], 0);
  for (let k = 0; k < 4; k++) {
    skinIndex.push(w[k] ? BONES.indexOf(w[k][0]) : 0);
    skinWeight.push(w[k] ? +(w[k][1] / sum).toFixed(4) : 0);
  }
});
const quads = polys;
const round = p => p.map(v => +v.toFixed(5));
const out = {
  source: 'MakeHuman base mesh + targets + default skeleton/weights (CC0)',
  build: { muscle: MUSCLE, lean: LEAN, height: HEIGHT, male: MALE, subdiv: SUBDIV },
  bones: BONES,
  joints: Object.fromEntries(Object.entries(J).map(([k, [f, t]]) => [k, [round(T(f)), round(T(t))]])),
  extra: Object.fromEntries(Object.entries(extra).map(([k, ps]) => [k, ps.map(p => round(T(p)))])),
  palm, eyes: eyes.map(round),
  positions, quads, skinIndex, skinWeight,
};
writeFileSync(new URL('../assets/mh-body.json', import.meta.url), JSON.stringify(out));
console.log(`mh-body.json: ${positions.length / 3} verts, ${quads.length} faces, height ${HEIGHT} m, MH left = ${L}`);
for (const [k, [f, t]] of Object.entries(out.joints)) console.log(k.padEnd(11), f.map(v => v.toFixed(3)).join(','), '→', t.map(v => v.toFixed(3)).join(','), 'len', Math.hypot(...sub(t, f)).toFixed(3));
console.log('palm', palm, 'eyes', out.eyes);

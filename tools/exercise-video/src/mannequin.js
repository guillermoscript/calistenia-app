// Gender-neutral training mannequin: one continuous skinned surface.
//
// Two bodies share the same rig, poses and highlight system:
//  - 'mh' (default): the MakeHuman base mesh (CC0), baked by mh/build-body.mjs
//    with a neutral, muscular shape and MakeHuman's own skin weights mapped
//    onto our segments. Its proportions override DIM so every pose fits it.
//  - 'sdf': the procedural body — anatomy.js primitives meshed by sdf.js,
//    skin weights from the nearest primitive's bone, blended across joints.
// In both, muscle highlight masks come from anatomy.js muscle primitives.
// setPose() drives one bone per segment (+ joint/twist helpers);
// setHighlights() tints the skin through per-vertex colour + glow.

import * as THREE from 'three';
import { DIM, setDims } from './dims.js';
import { segmentMatrix, segmentBasis } from './frames.js';
import { standingPose } from './poses.js';
import { buildAnatomy, BONES, JOINTS } from './anatomy.js';
import { createField, meshSdf, sdPrim } from './sdf.js';
import { mhRestPose, mhDims, buildMhGeometry, computeNormals } from './mh-body.js';

export { DIM };

export const MUSCLE_GROUPS = {
  pecs:        { es: 'Pectoral',           en: 'Chest' },
  delts_front: { es: 'Deltoides anterior', en: 'Front delts' },
  delts_side:  { es: 'Deltoides lateral',  en: 'Side delts' },
  delts_rear:  { es: 'Deltoides posterior',en: 'Rear delts' },
  biceps:      { es: 'Bíceps',             en: 'Biceps' },
  triceps:     { es: 'Tríceps',            en: 'Triceps' },
  forearms:    { es: 'Antebrazos',         en: 'Forearms' },
  abs:         { es: 'Abdomen',            en: 'Abs' },
  obliques:    { es: 'Oblicuos',           en: 'Obliques' },
  serratus:    { es: 'Serrato',            en: 'Serratus' },
  lats:        { es: 'Dorsales',           en: 'Lats' },
  traps:       { es: 'Trapecio superior',  en: 'Upper traps' },
  mid_back:    { es: 'Trapecio medio e inferior', en: 'Mid & lower traps' },
  lower_back:  { es: 'Lumbares',           en: 'Lower back' },
  glutes:      { es: 'Glúteos',            en: 'Glutes' },
  quads:       { es: 'Cuádriceps',         en: 'Quads' },
  hamstrings:  { es: 'Isquiotibiales',     en: 'Hamstrings' },
  adductors:   { es: 'Aductores',          en: 'Adductors' },
  calves:      { es: 'Gemelos',            en: 'Calves' },
  tibialis:    { es: 'Tibial',             en: 'Shins' },
  neck:        { es: 'Cuello',             en: 'Neck' },
};

export const PALETTE = { skin: 0x9a948d, lime: 0xbaff00, red: 0xff4a3d };

const GROUP_IDS = Object.keys(MUSCLE_GROUPS);
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Rig: one bone per segment (+ a clavicle/scapula per side, so shoulders can
// shrug and depress), a twist bone per forearm (MakeHuman's lowerarm02 region
// follows half of the wrist's twist), three bones per finger (grip), then one
// helper per joint.
const SEGS = [...BONES, 'clav.L', 'clav.R'];
const FINGERS = S => [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(k => `finger${f}${k}.${S}`));
const RIG = [...SEGS, 'forearmTwist.L', 'forearmTwist.R', ...FINGERS('L'), ...FINGERS('R')];
const boneIndex = Object.fromEntries(RIG.map((b, i) => [b, i]));
// clavicle joints: only the MakeHuman body is weighted to them
const RIG_JOINTS = [...JOINTS, ...['L', 'R'].flatMap(S => [['torso', `clav.${S}`, 0.05, { extra: true }], [`clav.${S}`, `upperArm.${S}`, 0.075, { extra: true }]])];
// full grip around a ~3 cm bar: curl per joint (rad) — thumb, then index → little finger
const GRIP = [[0.35, 0.6, 0.7], [1.2, 1.35, 0.85], [1.25, 1.4, 0.85], [1.25, 1.4, 0.9], [1.3, 1.4, 0.9]];

/** Loads a body and builds the mannequin. body: 'mh' (default) | 'sdf'. */
export async function loadMannequin({ body = 'mh', ...opts } = {}) {
  if (body !== 'mh') return createMannequin(opts);
  const res = await fetch(new URL('../assets/mh-body.json', import.meta.url));
  return createMannequin({ ...opts, mh: await res.json() });
}

export function createMannequin({ resolution = 0.0035, mh = null, relief = 0.8 } = {}) {
  const t0 = performance.now();
  let rest, anatomyRest;
  if (mh) {
    setDims(mhDims(mh));
    ({ rest, anatomyRest } = mhRestPose(mh));
  } else {
    rest = anatomyRest = standingPose().pose;
  }
  const { prims, frames: aFrames } = buildAnatomy(anatomyRest);
  const frames = Object.fromEntries(Object.entries(rest).map(([k, p]) => [k, segmentBasis(p.from, p.to, p.front)]));
  const field = createField(prims.filter(p => !p.ghost));

  const joints = RIG_JOINTS.map(([parent, child, R, o = {}], j) => ({
    parent: boneIndex[parent], child: boneIndex[child], mid: RIG.length + j, R, J: frames[child].o, axis: frames[child].Y,
    front: frames[child].Z, back: o.back ?? 0, extra: !!o.extra,
  }));
  const pairJoint = new Map(joints.map(j => [`${j.parent}:${j.child}`, j]));
  const groupIdx = Object.fromEntries(GROUP_IDS.map((g, i) => [g, i]));

  // ---- geometry + skin weights
  const body = mh
    ? buildMhGeometry(mh, {
      pairJoint,
      // MakeHuman's shoulder01 region rides the clavicle→arm half-rotation helper
      boneIndex: { ...boneIndex, ...Object.fromEntries(['L', 'R'].map(S => [`shoulderMid.${S}`, pairJoint.get(`${boneIndex[`clav.${S}`]}:${boneIndex[`upperArm.${S}`]}`).mid])) },
    })
    : buildSdfBody({ field, prims, joints: joints.filter(j => !j.extra), pairJoint, resolution });
  const { positions, normals, ao, indices, skinIndex, skinWeight } = body;
  const n = positions.length / 3;

  // ---- muscle weights: how much each muscle belly shapes this bit of skin.
  // Measured against the anatomy's own body surface, so it works for any mesh
  // that roughly matches it (soft falloff ~2 cm past the belly's edge).
  const mg = new Int8Array(n * 2).fill(-1), mw = new Float32Array(n * 2);
  const gw = new Float32Array(GROUP_IDS.length);
  const muscles = prims.filter(p => p.group);
  for (let i = 0; i < n; i++) {
    const x = positions[3 * i], y = positions[3 * i + 1], z = positions[3 * i + 2];
    gw.fill(0);
    let dBody = null;
    for (const p of muscles) {
      const dx = x - p.bc[0], dy = y - p.bc[1], dz = z - p.bc[2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - p.bR > 0.08) continue;
      dBody ??= mh ? field.evalAt(x, y, z, 0.1) : 0;
      const dm = sdPrim(p, x, y, z) - dBody;
      const w = 1 - smoothstep(-0.014, 0.02, dm);
      const g = groupIdx[p.group];
      if (w > gw[g]) gw[g] = w;
    }
    let g0 = -1, g1 = -1;
    for (let g = 0; g < gw.length; g++) {
      if (gw[g] <= 0.02) continue;
      if (g0 < 0 || gw[g] > gw[g0]) { g1 = g0; g0 = g; } else if (g1 < 0 || gw[g] > gw[g1]) g1 = g;
    }
    if (g0 >= 0) { mg[2 * i] = g0; mw[2 * i] = gw[g0]; }
    if (g1 >= 0) { mg[2 * i + 1] = g1; mw[2 * i + 1] = gw[g1]; }
  }

  // ---- relief (MakeHuman body): its surface is smooth, so we transfer a share
  // of how much the anatomy's muscle bellies thicken the body at each spot —
  // bulges over the bellies, separations between them
  if (mh && relief > 0) {
    const baseField = createField(prims.filter(p => !p.ghost && !p.group));
    let disp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = positions[3 * i], y = positions[3 * i + 1], z = positions[3 * i + 2];
      disp[i] = relief * Math.min(0.03, Math.max(0, baseField.evalAt(x, y, z, 0.08) - field.evalAt(x, y, z, 0.08)));
    }
    // smooth it over the surface: soft bellies, no stair-steps at their edges
    const nb = Array.from({ length: n }, () => []);
    for (let t = 0; t < indices.length; t += 3) {
      const a = indices[t], b = indices[t + 1], c = indices[t + 2];
      nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b);
    }
    for (let pass = 0; pass < 6; pass++) {
      const next = new Float32Array(n);
      for (let i = 0; i < n; i++) { let s = disp[i]; for (const j of nb[i]) s += disp[j]; next[i] = s / (nb[i].length + 1); }
      disp = next;
    }
    for (let i = 0; i < n; i++) {
      const d = disp[i];
      positions[3 * i] += normals[3 * i] * d; positions[3 * i + 1] += normals[3 * i + 1] * d; positions[3 * i + 2] += normals[3 * i + 2] * d;
    }
    computeNormals(positions, indices, normals);
  }

  // ---- mesh
  const skin = new THREE.Color(PALETTE.skin);
  const baseCol = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = ao[i];
    baseCol[3 * i] = skin.r * a; baseCol[3 * i + 1] = skin.g * a; baseCol[3 * i + 2] = skin.b * a;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  const colorAttr = new THREE.BufferAttribute(baseCol, 3);
  const glowAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  colorAttr.setUsage(THREE.DynamicDrawUsage); glowAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('color', colorAttr);
  geo.setAttribute('aGlow', glowAttr);
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0 });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aGlow;\nvarying vec3 vGlow;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };

  const root = new THREE.Group();
  root.name = 'mannequin';
  const bones = RIG.map(name => { const b = new THREE.Bone(); b.name = name; return b; });
  // helpers carry a deformation (not a frame), so their inverse is identity
  const helpers = RIG_JOINTS.map(([parent, child]) => { const b = new THREE.Bone(); b.name = `${parent}>${child}`; return b; });
  root.add(...bones, ...helpers);
  const restMat = SEGS.map(name => segmentMatrix(rest[name].from, rest[name].to, rest[name].front));
  const restInv = [...restMat.map(m => m.clone().invert()), ...[...RIG.slice(SEGS.length), ...helpers].map(() => new THREE.Matrix4())];
  const restQInv = restMat.map(m => new THREE.Quaternion().setFromRotationMatrix(m).invert());
  const skeleton = new THREE.Skeleton([...bones, ...helpers], restInv);
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  mesh.bind(skeleton, new THREE.Matrix4());

  // ---- API
  const _m = new THREE.Matrix4(), _s = new THREE.Vector3();
  const _qp = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _qt = new THREE.Quaternion();
  const _one = new THREE.Quaternion();
  const twist = ['L', 'R'].map(S => ({
    bone: bones[boneIndex[`forearmTwist.${S}`]], fa: boneIndex[`forearm.${S}`], hand: boneIndex[`hand.${S}`],
    J: frames[`forearm.${S}`].o, axis: frames[`forearm.${S}`].Y,
  }));
  const deformQ = (i, out) => out.multiplyQuaternions(bones[i].quaternion, restQInv[i]);
  const deformM = (i, out) => out.compose(bones[i].position, bones[i].quaternion, _unit).multiply(restInv[i]);
  const _unit = new THREE.Vector3(1, 1, 1), _dm = new THREE.Matrix4(), _rm = new THREE.Matrix4(), _tm = new THREE.Matrix4();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _f = new THREE.Vector3();
  // fingers (MakeHuman only): pivots and curl axes in the rest pose
  const fingerRig = mh ? ['L', 'R'].map(S => ({
    S, hand: boneIndex[`hand.${S}`],
    fingers: [1, 2, 3, 4, 5].map(f => {
      const [p1, p2, p3, tip] = mh.extra[`finger${f}.${S}`].map(p => new THREE.Vector3(...p));
      const d = tip.clone().sub(p1).normalize();
      // curl toward the palm: axis = along × palm normal
      const axis = d.clone().cross(frames[`hand.${S}`].Z).normalize();
      return { pivots: [p1, p2, p3], axis, bones: [1, 2, 3].map(k => boneIndex[`finger${f}${k}.${S}`]) };
    }),
  })) : [];
  function setPose(pose) {
    SEGS.forEach((name, i) => {
      let p = pose[name];
      if (!p && name.startsWith('clav')) {
        // not posed: the clavicle rides the torso and aims at the shoulder joint
        const S = name.slice(-1), up = pose[`upperArm.${S}`];
        if (!pose.torso || !up) return;
        deformM(boneIndex.torso, _dm);
        p = { from: _a.copy(rest[name].from).applyMatrix4(_dm), to: up.from, front: _f.copy(rest[name].front).transformDirection(_dm) };
      }
      if (!p) return;
      segmentMatrix(p.from, p.to, p.front, _m).decompose(bones[i].position, bones[i].quaternion, _s);
    });
    // joint helpers: halfway between the parent's and child's deformations, pivoting on the joint
    joints.forEach((j, n) => {
      deformQ(j.parent, _qp); deformQ(j.child, _qc);
      const h = helpers[n];
      h.quaternion.slerpQuaternions(_qp, _qc, 0.5);
      h.position.copy(j.J).applyQuaternion(h.quaternion).negate().add(bones[j.child].position);
    });
    // forearm twist: the forearm's deformation + half the hand's twist about the forearm axis
    for (const t of twist) {
      deformQ(t.fa, _qp); deformQ(t.hand, _qc);
      _qr.copy(_qp).invert().multiply(_qc); // hand relative to forearm (rest-space)
      const d = _qr.x * t.axis.x + _qr.y * t.axis.y + _qr.z * t.axis.z;
      _qt.set(t.axis.x * d, t.axis.y * d, t.axis.z * d, _qr.w);
      if (_qt.lengthSq() < 1e-8) _qt.identity(); else _qt.normalize();
      _qt.slerpQuaternions(_one, _qt, 0.5);
      t.bone.quaternion.multiplyQuaternions(_qp, _qt);
      t.bone.position.copy(t.J).applyQuaternion(t.bone.quaternion).negate().add(bones[t.fa].position);
    }
    // fingers: the hand's deformation, then each joint's curl about its rest pivot
    for (const h of fingerRig) {
      const g = pose.grip?.[h.S] ?? 0;
      h.fingers.forEach((f, fi) => {
        deformM(h.hand, _dm);
        f.bones.forEach((bi, k) => {
          const a = g * GRIP[fi][k];
          _rm.makeTranslation(f.pivots[k].x, f.pivots[k].y, f.pivots[k].z)
            .multiply(_tm.makeRotationAxis(f.axis, a))
            .multiply(_tm.makeTranslation(-f.pivots[k].x, -f.pivots[k].y, -f.pivots[k].z));
          _dm.multiply(_rm);
          _dm.decompose(bones[bi].position, bones[bi].quaternion, _s);
        });
      });
    }
    root.updateMatrixWorld(true);
  }

  const hlColor = GROUP_IDS.map(() => new THREE.Color());
  const hlAmt = new Float32Array(GROUP_IDS.length), hlGlow = new Float32Array(GROUP_IDS.length);
  const muscleVerts = [];
  for (let i = 0; i < n; i++) if (mg[2 * i] >= 0) muscleVerts.push(i);

  /** highlights: { [group]: { color, amount 0..1, glow? } } — unlisted groups go neutral. */
  function setHighlights(highlights = {}) {
    GROUP_IDS.forEach((g, i) => {
      const h = highlights[g];
      hlAmt[i] = h ? Math.max(0, h.amount) : 0;
      hlGlow[i] = h ? (h.glow ?? 0.2) : 0;
      if (h) hlColor[i].set(h.color);
    });
    const col = colorAttr.array, glow = glowAttr.array;
    for (const i of muscleVerts) {
      let r = skin.r, gC = skin.g, b = skin.b, er = 0, eg = 0, eb = 0;
      for (let s = 0; s < 2; s++) {
        const g = mg[2 * i + s];
        if (g < 0 || hlAmt[g] <= 0) continue;
        const k = Math.min(1, hlAmt[g] * mw[2 * i + s] * 0.85);
        const c = hlColor[g];
        r += (c.r - r) * k; gC += (c.g - gC) * k; b += (c.b - b) * k;
        const e = hlGlow[g] * hlAmt[g] * mw[2 * i + s];
        er += c.r * e; eg += c.g * e; eb += c.b * e;
      }
      const a = ao[i];
      col[3 * i] = r * a; col[3 * i + 1] = gC * a; col[3 * i + 2] = b * a;
      glow[3 * i] = er; glow[3 * i + 1] = eg; glow[3 * i + 2] = eb;
    }
    colorAttr.needsUpdate = true; glowAttr.needsUpdate = true;
  }

  setPose(rest);
  console.log(`[mannequin] ${mh ? 'makehuman' : 'sdf'} body: ${n} verts, ${indices.length / 3} tris, ${prims.length} anatomy primitives, ${(performance.now() - t0).toFixed(0)} ms`);
  return { root, body: mesh, bones, rest, setPose, setHighlights };
}

// ---------------------------------------------------------------- procedural body
function buildSdfBody({ field, prims, joints, pairJoint, resolution }) {
  const mesh = meshSdf(field, { min: [-0.56, -0.02, -0.2], max: [0.56, 1.88, 0.26] }, resolution);
  const n = mesh.count;
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const v = new THREE.Vector3(), rel = new THREE.Vector3();
  const dBone = new Float32Array(RIG.length);
  const SIGMA = 0.025; // soft ownership band where two bones' shapes meet

  for (let i = 0; i < n; i++) {
    const x = mesh.positions[3 * i], y = mesh.positions[3 * i + 1], z = mesh.positions[3 * i + 2];
    v.set(x, y, z);
    dBone.fill(1e9);
    for (const p of prims) {
      const dx = x - p.bc[0], dy = y - p.bc[1], dz = z - p.bc[2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - p.bR > 0.06) continue;
      const d = sdPrim(p, x, y, z);
      const b = boneIndex[p.bone];
      if (!p.ghost && d < dBone[b]) dBone[b] = d;
    }

    // owner = closest bone's shape; a second bone whose shape is almost as
    // close (e.g. glute vs hamstring) shares the vertex, so no seam can tear
    let bone = 0, second = -1;
    for (let b = 1; b < RIG.length; b++) if (dBone[b] < dBone[bone]) bone = b;
    for (let b = 0; b < RIG.length; b++) if (b !== bone && (second < 0 || dBone[b] < dBone[second])) second = b;
    const share = second >= 0 ? 0.5 * Math.max(0, 1 - (dBone[second] - dBone[bone]) / SIGMA) ** 2 : 0;
    const pair = second >= 0 ? pairJoint.get(`${bone}:${second}`) ?? pairJoint.get(`${second}:${bone}`) : null;

    // joint to blend across: the owner/second pair if they meet, else the owner's nearest joint
    // effective band: `back` joints widen and shift it behind the joint
    const band = j => {
      rel.subVectors(v, j.J);
      const d = rel.length();
      const c = rel.dot(j.front) / (d || 1);
      const behind = j.back ? Math.max(0, -c) : 0, ahead = j.back ? Math.max(0, c) : 0;
      // in front the band tightens so the hip crease folds instead of stretching
      return { d, R: j.R * (1 + behind * j.back / 0.08) * (1 - 0.45 * ahead), s: rel.dot(j.axis) - j.back * behind };
    };
    let jBest = null, jb = null;
    if (pair && share > 0) { jBest = pair; jb = band(pair); }
    else for (const j of joints) {
      if (j.parent !== bone && j.child !== bone) continue;
      const b = band(j);
      if (b.d < 2 * b.R && (!jb || b.d < jb.d)) { jb = b; jBest = j; }
    }
    skinIndex[4 * i] = bone; skinWeight[4 * i] = 1;
    if (jBest) {
      const f = 1 - smoothstep(jb.R, 2 * jb.R, jb.d);
      const wc = smoothstep(-jb.R, jb.R, jb.s);
      const ownChild = bone === jBest.child ? 1 - (jBest === pair ? share : 0) : (jBest === pair ? share : 0);
      const wChild = ownChild * (1 - f) + wc * f;
      // parent → helper (half rotation) → child: each blend spans half the
      // joint angle, so deep flexion (knees, hips in a squat) keeps its volume
      const t = wChild <= 0.5 ? 2 * wChild : 2 * wChild - 1;
      const [a, b] = wChild <= 0.5 ? [jBest.parent, jBest.mid] : [jBest.mid, jBest.child];
      skinIndex[4 * i] = b; skinWeight[4 * i] = t;
      skinIndex[4 * i + 1] = a; skinWeight[4 * i + 1] = 1 - t;
    }
  }

  return { positions: mesh.positions, normals: mesh.normals, ao: mesh.ao, indices: mesh.indices, skinIndex, skinWeight };
}

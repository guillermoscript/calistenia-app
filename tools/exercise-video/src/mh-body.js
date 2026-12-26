// MakeHuman body (assets/mh-body.json, baked by mh/build-body.mjs from CC0
// MakeHuman assets): proportions for DIM, the rest pose as our segments, and
// render geometry with skin weights mapped onto our rig.

import * as THREE from 'three';

const V3 = a => new THREE.Vector3(...a);
const ang = (from, to) => Math.atan2(to[2] - from[2], to[1] - from[1]); // forward tilt from vertical

/** DIM overrides so every pose generator fits this body. */
export function mhDims({ joints: J, extra }) {
  const len = k => V3(J[k][1]).distanceTo(V3(J[k][0]));
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const neckBase = J.torso[1], sh = J['upperArm.L'][0];
  const tT = ang(...J.torso), tN = ang(...J.neck), tH = ang(...J.head);
  return {
    shin: len('shin.L'), thigh: len('thigh.L'), pelvis: len('pelvis'), torso: len('torso'),
    neck: len('neck'), head: len('head'), upperArm: len('upperArm.L'), forearm: len('forearm.L'),
    hand: len('hand.L'), foot: len('foot.L'),
    hipHalf: J['thigh.L'][0][0], hipY: J.pelvis[0][1],
    shoulderHalf: sh[0], shoulderDrop: neckBase[1] - sh[1], shoulderFwd: sh[2] - neckBase[2],
    kneeX: J['shin.L'][0][0], ankleX: J['foot.L'][0][0], ankleY: J['foot.L'][0][1],
    footOff: sub(J['foot.L'][1], J['foot.L'][0]), toeOff: sub(J['toes.L'][1], J['toes.L'][0]),
    neckTilt: tN - tT, headTilt: tH - tN,
    scOff: sub(extra['clav.L'][0], neckBase),
  };
}

/**
 * rest: the mesh's own pose as our segments (skinning).
 * anatomyRest: the same, with a virtual waist so anatomy.js (authored for a
 * 0.34 m torso) lands its muscles in the right places (highlight masks).
 */
export function mhRestPose({ joints: J, extra, palm }) {
  const rest = {};
  const up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(0, 0, 1);
  const seg = (k, front) => { rest[k] = { from: V3(J[k][0]), to: V3(J[k][1]), front }; };
  for (const k of ['pelvis', 'torso', 'neck', 'head']) seg(k, fwd.clone());
  for (const S of ['L', 'R']) {
    // elbow crease: the inside of the arm's bend (forward for a straight arm)
    const u = V3(J[`upperArm.${S}`][1]).sub(V3(J[`upperArm.${S}`][0])).normalize();
    const f = V3(J[`forearm.${S}`][1]).sub(V3(J[`forearm.${S}`][0])).normalize();
    const crease = f.clone().sub(u);
    if (crease.length() < 0.05) crease.copy(fwd); else crease.normalize();
    rest[`clav.${S}`] = { from: V3(extra[`clav.${S}`][0]), to: V3(extra[`clav.${S}`][1]), front: fwd.clone() };
    seg(`upperArm.${S}`, crease.clone());
    seg(`forearm.${S}`, crease.clone());
    seg(`hand.${S}`, V3(palm[S]));
    seg(`thigh.${S}`, fwd.clone());
    seg(`shin.${S}`, fwd.clone());
    seg(`foot.${S}`, up.clone());
    seg(`toes.${S}`, up.clone());
  }
  const anatomyRest = { ...rest };
  const neckBase = rest.torso.to, dir = neckBase.clone().sub(rest.pelvis.from).normalize();
  const waist = neckBase.clone().addScaledVector(dir, -0.34);
  anatomyRest.pelvis = { ...rest.pelvis, to: waist };
  anatomyRest.torso = { ...rest.torso, from: waist };
  return { rest, anatomyRest };
}

/** Triangles, normals, cavity shading and rig weights for the MakeHuman mesh. */
export function buildMhGeometry(mh, { boneIndex, pairJoint }) {
  const pos = [...mh.positions];
  const tris = [];
  for (const q of mh.quads) {
    tris.push(q[0], q[1], q[2]);
    if (q.length === 4) tris.push(q[0], q[2], q[3]);
  }
  const map = mh.bones.map(b => boneIndex[b]);
  const sIdx = [], sW = [];
  const n0 = pos.length / 3;
  for (let i = 0; i < n0; i++) {
    const inf = [];
    for (let k = 0; k < 4; k++) if (mh.skinWeight[4 * i + k] > 0) inf.push([map[mh.skinIndex[4 * i + k]], mh.skinWeight[4 * i + k]]);
    // when the two strongest bones meet at a joint, route the blend through the
    // joint's helper (half rotation): keeps volume in deep knee/hip/elbow bends
    if (inf.length >= 2) {
      const [a, b] = inf;
      const j = pairJoint.get(`${a[0]}:${b[0]}`) ?? pairJoint.get(`${b[0]}:${a[0]}`);
      if (j) {
        const total = a[1] + b[1];
        const wChild = (a[0] === j.child ? a[1] : b[1]) / total;
        const t = wChild <= 0.5 ? 2 * wChild : 2 * wChild - 1;
        const [p, c] = wChild <= 0.5 ? [j.parent, j.mid] : [j.mid, j.child];
        inf[0] = [c, t * total]; inf[1] = [p, (1 - t) * total];
      }
    }
    for (let k = 0; k < 4; k++) { sIdx.push(inf[k]?.[0] ?? 0); sW.push(inf[k]?.[1] ?? 0); }
  }

  // eyes: plain spheres in the sockets, riding the head
  const head = boneIndex.head;
  for (const c of mh.eyes) {
    const g = new THREE.SphereGeometry(0.0118, 18, 12);
    const base = pos.length / 3;
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i] + c[0], p[i + 1] + c[1], p[i + 2] + c[2] - 0.001); sIdx.push(head, 0, 0, 0); sW.push(1, 0, 0, 0); }
    for (const i of g.index.array) tris.push(base + i);
  }

  const positions = new Float32Array(pos);
  const n = positions.length / 3;
  const indices = new Uint32Array(tris);
  const normals = computeNormals(positions, indices);
  // winding → outward normals (the top of the head must face up)
  let top = 0;
  for (let i = 0; i < n; i++) if (positions[3 * i + 1] > positions[3 * top + 1]) top = i;
  if (normals[3 * top + 1] < 0) {
    for (let i = 0; i < normals.length; i++) normals[i] = -normals[i];
    for (let t = 0; t < indices.length; t += 3) { const x = indices[t + 1]; indices[t + 1] = indices[t + 2]; indices[t + 2] = x; }
  }

  // cavity: neighbours above the tangent plane = a crease → darken a little
  const nb = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
    nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b);
  }
  let cav = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (const j of nb[i]) {
      const d = [positions[3 * j] - positions[3 * i], positions[3 * j + 1] - positions[3 * i + 1], positions[3 * j + 2] - positions[3 * i + 2]];
      const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
      s += (d[0] * normals[3 * i] + d[1] * normals[3 * i + 1] + d[2] * normals[3 * i + 2]) / l2;
    }
    cav[i] = s / (nb[i].size || 1);
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = cav[i]; for (const j of nb[i]) s += cav[j]; next[i] = s / (nb[i].size + 1); }
    cav = next;
  }
  const ao = new Float32Array(n);
  for (let i = 0; i < n; i++) ao[i] = Math.max(0.5, Math.min(1, 1 - Math.max(0, cav[i]) * 0.02));

  return { positions, normals, ao, indices, skinIndex: new Uint16Array(sIdx), skinWeight: new Float32Array(sW) };
}

/** Area-weighted vertex normals. */
export function computeNormals(positions, indices, normals = new Float32Array(positions.length)) {
  normals.fill(0);
  const n = positions.length / 3;
  for (let t = 0; t < indices.length; t += 3) {
    const a = 3 * indices[t], b = 3 * indices[t + 1], c = 3 * indices[t + 2];
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { normals[i] += fx; normals[i + 1] += fy; normals[i + 2] += fz; }
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(normals[3 * i], normals[3 * i + 1], normals[3 * i + 2]) || 1;
    normals[3 * i] /= l; normals[3 * i + 1] /= l; normals[3 * i + 2] /= l;
  }
  return normals;
}

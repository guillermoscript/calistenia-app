// Signed-distance body modelling + surface-nets meshing.
//
// The body is a smooth union of primitives (round cones and oriented
// ellipsoids). Muscles are primitives too, blended with a small radius so they
// shape the skin instead of sitting on top of it. meshSdf() polygonises the
// field once (sparse grid, projected vertices, SDF normals, baked AO).

// ---------------------------------------------------------------- primitives

/** Round cone (capsule with different end radii) from a to b. */
export function cone(a, b, r1, r2, opts = {}) {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2];
  const rr = r1 - r2;
  const len = Math.sqrt(l2);
  return {
    kind: 0, a, ba, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2,
    bc: [a[0] + ba[0] / 2, a[1] + ba[1] / 2, a[2] + ba[2] / 2], bR: len / 2 + Math.max(r1, r2),
    ...opts,
  };
}

/** Ellipsoid centred at c with orthonormal axes X,Y,Z and radii r=[rx,ry,rz]. */
export function ellipsoid(c, X, Y, Z, r, opts = {}) {
  return { kind: 1, c, X, Y, Z, r, bc: c, bR: Math.max(r[0], r[1], r[2]), ...opts };
}

function sdCone(p, x, y, z) {
  const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2];
  const { ba, l2, rr, a2, il2 } = p;
  const yy = px * ba[0] + py * ba[1] + pz * ba[2];
  const zz = yy - l2;
  const qx = px * l2 - ba[0] * yy, qy = py * l2 - ba[1] * yy, qz = pz * l2 - ba[2] * yy;
  const x2 = qx * qx + qy * qy + qz * qz;
  const y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - p.r2;
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - p.r1;
  return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - p.r1;
}

function sdEll(p, x, y, z) {
  const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2];
  const lx = (dx * p.X[0] + dy * p.X[1] + dz * p.X[2]) / p.r[0];
  const ly = (dx * p.Y[0] + dy * p.Y[1] + dz * p.Y[2]) / p.r[1];
  const lz = (dx * p.Z[0] + dy * p.Z[1] + dz * p.Z[2]) / p.r[2];
  const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz);
  const k1 = Math.sqrt((lx / p.r[0]) ** 2 + (ly / p.r[1]) ** 2 + (lz / p.r[2]) ** 2);
  return k1 === 0 ? -Math.min(...p.r) : (k0 * (k0 - 1)) / k1;
}

/**
 * Chain of parts joined with a hard min (e.g. a finger's phalanges): no blend
 * bulge at the joints. The chain as a whole blends into the body with its `k`.
 */
export function chain(parts, opts = {}) {
  const lo = [0, 1, 2].map(i => Math.min(...parts.map(p => p.bc[i] - p.bR)));
  const hi = [0, 1, 2].map(i => Math.max(...parts.map(p => p.bc[i] + p.bR)));
  const bc = lo.map((l, i) => (l + hi[i]) / 2);
  return { kind: 2, parts, bc, bR: Math.hypot(...hi.map((h, i) => h - bc[i])), ...opts };
}

export function sdPrim(p, x, y, z) {
  if (p.kind === 0) return sdCone(p, x, y, z);
  if (p.kind === 1) return sdEll(p, x, y, z);
  let d = 1e9;
  for (const q of p.parts) d = Math.min(d, sdPrim(q, x, y, z));
  return d;
}

function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/**
 * Field over a list of primitives. Each primitive's `k` is the blend radius
 * used when it joins the union. Primitives whose bounding sphere is further
 * than `cull` from the point are skipped (exact wherever |d| < cull - kMax).
 */
export function createField(prims) {
  const kMax = Math.max(...prims.map(p => p.k));
  function evalAt(x, y, z, cull = 0.06) {
    let d = 1e9;
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i];
      const dx = x - p.bc[0], dy = y - p.bc[1], dz = z - p.bc[2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - p.bR > cull + kMax) continue;
      d = smin(d, sdPrim(p, x, y, z), p.k);
    }
    return d;
  }
  // Candidate list for a region: evaluating many points against a short list
  // is far cheaper than re-culling all primitives per point.
  function near(x, y, z, r) {
    const out = [];
    for (const p of prims) {
      if (Math.hypot(x - p.bc[0], y - p.bc[1], z - p.bc[2]) - p.bR <= r + kMax) out.push(p);
    }
    return out;
  }
  function evalList(list, x, y, z) {
    let d = 1e9;
    for (let i = 0; i < list.length; i++) d = smin(d, sdPrim(list[i], x, y, z), list[i].k);
    return d;
  }
  return { prims, kMax, evalAt, near, evalList };
}

// ---------------------------------------------------------------- meshing

// cube corner offsets and the 12 edges between them
const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/**
 * Surface nets over a sparse grid: only blocks near the surface store values,
 * so memory scales with surface area and fine resolutions stay cheap.
 * bounds: { min:[x,y,z], max:[x,y,z] }, h: cell size.
 */
export function meshSdf(field, { min, max }, h) {
  const cx = Math.ceil((max[0] - min[0]) / h), cy = Math.ceil((max[1] - min[1]) / h), cz = Math.ceil((max[2] - min[2]) / h);
  const B = 8, P = B + 1, band = 2.5 * h;
  const bx = Math.ceil(cx / B), by = Math.ceil(cy / B), bz = Math.ceil(cz / B);
  const blockR = (Math.sqrt(3) * B * h) / 2;
  // generous margin: ellipsoid distances are only approximate away from the surface
  const margin = blockR + band + 0.035;
  const blocks = new Map();

  // 1) classify coarse blocks, 2) sample the ones that straddle the surface
  for (let kb = 0; kb < bz; kb++) for (let jb = 0; jb < by; jb++) for (let ib = 0; ib < bx; ib++) {
    const d = field.evalAt(min[0] + (ib + 0.5) * B * h, min[1] + (jb + 0.5) * B * h, min[2] + (kb + 0.5) * B * h, margin + 0.01);
    if (Math.abs(d) > margin) continue;
    const vals = new Float32Array(P * P * P);
    const list = field.near(min[0] + (ib + 0.5) * B * h, min[1] + (jb + 0.5) * B * h, min[2] + (kb + 0.5) * B * h, blockR + band + 0.01);
    for (let c = 0; c < P; c++) for (let b = 0; b < P; b++) for (let a = 0; a < P; a++) {
      vals[a + P * (b + P * c)] = field.evalList(list, min[0] + (ib * B + a) * h, min[1] + (jb * B + b) * h, min[2] + (kb * B + c) * h);
    }
    blocks.set(ib + bx * (jb + by * kb), { ib, jb, kb, vals, verts: new Int32Array(B * B * B).fill(-1) });
  }
  const cellVertex = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0) return -1;
    const blk = blocks.get(((i / B) | 0) + bx * (((j / B) | 0) + by * ((k / B) | 0)));
    return blk ? blk.verts[(i % B) + B * ((j % B) + B * (k % B))] : -1;
  };

  // 3) one vertex per sign-changing cell
  const pos = [];
  const v = new Float32Array(8);
  const cellList = [];
  for (const blk of blocks.values()) {
    const { vals } = blk;
    for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const i = blk.ib * B + a, j = blk.jb * B + b, k = blk.kb * B + c;
      if (i >= cx || j >= cy || k >= cz) continue;
      let mask = 0;
      for (let q = 0; q < 8; q++) {
        const o = CORNERS[q];
        v[q] = vals[a + o[0] + P * (b + o[1] + P * (c + o[2]))];
        if (v[q] < 0) mask |= 1 << q;
      }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [e0, e1] of EDGES) {
        if ((v[e0] < 0) === (v[e1] < 0)) continue;
        const t = v[e0] / (v[e0] - v[e1]);
        const A = CORNERS[e0], Bc = CORNERS[e1];
        sx += A[0] + (Bc[0] - A[0]) * t; sy += A[1] + (Bc[1] - A[1]) * t; sz += A[2] + (Bc[2] - A[2]) * t;
        n++;
      }
      blk.verts[a + B * (b + B * c)] = pos.length / 3;
      pos.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h);
      // keep the corner-0 value and the three +axis neighbours for the quad pass
      cellList.push(i, j, k, v[0], v[1], v[2], v[4]);
    }
  }

  // 4) one quad per sign-changing grid edge (4 cells around it)
  const idx = [];
  for (let q = 0; q < cellList.length; q += 7) {
    const i = cellList[q], j = cellList[q + 1], k = cellList[q + 2];
    const v0 = cellList[q + 3];
    const edges = [
      [cellList[q + 4], [[i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]]],
      [cellList[q + 5], [[i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]]],
      [cellList[q + 6], [[i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]]],
    ];
    for (const [v1, cells] of edges) {
      if ((v0 < 0) === (v1 < 0)) continue;
      const [a, b, c, d] = cells.map(([x, y, z]) => cellVertex(x, y, z));
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      idx.push(a, b, c, a, c, d);
    }
  }

  // 5) project onto the surface, SDF normals, baked ambient occlusion
  const count = pos.length / 3;
  const positions = new Float32Array(pos);
  const normals = new Float32Array(count * 3);
  const ao = new Float32Array(count);
  const e = 0.0008;
  let list = null;
  const grad = (x, y, z, out) => {
    // tetrahedral central differences
    const a = field.evalList(list, x + e, y - e, z - e), b = field.evalList(list, x - e, y - e, z + e);
    const c = field.evalList(list, x - e, y + e, z - e), d = field.evalList(list, x + e, y + e, z + e);
    out[0] = a - b - c + d; out[1] = -a - b + c + d; out[2] = -a + b - c + d;
    const l = Math.hypot(out[0], out[1], out[2]) || 1;
    out[0] /= l; out[1] /= l; out[2] /= l;
  };
  const g = [0, 0, 0];
  for (let n = 0; n < count; n++) {
    let x = positions[3 * n], y = positions[3 * n + 1], z = positions[3 * n + 2];
    list = field.near(x, y, z, 0.06); // covers projection, normals and AO rays
    for (let it = 0; it < 2; it++) {
      const d = field.evalList(list, x, y, z);
      grad(x, y, z, g);
      x -= d * g[0]; y -= d * g[1]; z -= d * g[2];
    }
    positions[3 * n] = x; positions[3 * n + 1] = y; positions[3 * n + 2] = z;
    grad(x, y, z, g);
    normals[3 * n] = g[0]; normals[3 * n + 1] = g[1]; normals[3 * n + 2] = g[2];
    // fine cavity term first (muscle separations, creases), then broad occlusion
    let occ = 0, w = 1;
    for (let s = 1; s <= 3; s++) {
      const t = 0.0025 * s;
      const d = field.evalList(list, x + g[0] * t, y + g[1] * t, z + g[2] * t);
      occ += 1.6 * Math.max(0, t - d);
    }
    for (let s = 1; s <= 5; s++) {
      const t = 0.009 * s;
      const d = field.evalList(list, x + g[0] * t, y + g[1] * t, z + g[2] * t);
      occ += w * Math.max(0, t - d);
      w *= 0.62;
    }
    ao[n] = Math.max(0.35, 1 - occ * 16);
  }

  // 6) orient triangles along the field gradient
  const indices = new Uint32Array(idx);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t], b = indices[t + 1], c = indices[t + 2];
    const ux = positions[3 * b] - positions[3 * a], uy = positions[3 * b + 1] - positions[3 * a + 1], uz = positions[3 * b + 2] - positions[3 * a + 2];
    const vx = positions[3 * c] - positions[3 * a], vy = positions[3 * c + 1] - positions[3 * a + 1], vz = positions[3 * c + 2] - positions[3 * a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const nxs = normals[3 * a] + normals[3 * b] + normals[3 * c];
    const nys = normals[3 * a + 1] + normals[3 * b + 1] + normals[3 * c + 1];
    const nzs = normals[3 * a + 2] + normals[3 * b + 2] + normals[3 * c + 2];
    if (fx * nxs + fy * nys + fz * nzs < 0) { indices[t + 1] = c; indices[t + 2] = b; }
  }

  return { positions, normals, ao, indices, count };
}

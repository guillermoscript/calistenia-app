// Anatomy of the base model, authored in the rest (standing) pose.
//
// Everything is placed in segment-local coordinates  (lat, along, front):
//   lat   > 0 → away from the body midline (lateral) — mirrored per side
//   along     → distance from the segment's joint toward its distal joint
//   front > 0 → anatomical front
// so numbers read like an anatomy chart and stay symmetric.
//
// Base forms (bones/fat/skin volume) blend with a soft radius; muscles blend
// with a tighter one so they read as contours of the same skin. `ghost`
// primitives don't shape the body — they only mark a highlight region.

import * as THREE from 'three';
import { segmentBasis } from './frames.js';
import { cone, ellipsoid, chain } from './sdf.js';

// BUILD scales how much muscles stand out (1 = lean, ~1.3 = athletic, 1.6 = very muscular).
export const BUILD = 1.5;

const K_BASE = 0.04, K_TRUNK = 0.075, K_MUSCLE = 0.014, K_DETAIL = 0.012;

export const BONES = [
  'pelvis', 'torso', 'neck', 'head',
  'upperArm.L', 'forearm.L', 'hand.L', 'upperArm.R', 'forearm.R', 'hand.R',
  'thigh.L', 'shin.L', 'foot.L', 'toes.L', 'thigh.R', 'shin.R', 'foot.R', 'toes.R',
];

// [parent, child, blend radius, opts]. The joint sits at the child's origin.
// opts.back: behind the joint the blend band widens and shifts toward the child
// (hip: glutes → hamstrings share a flexion gradient instead of folding).
export const JOINTS = [
  ['pelvis', 'torso', 0.11], ['torso', 'neck', 0.045], ['neck', 'head', 0.04],
  ['torso', 'upperArm.L', 0.075], ['upperArm.L', 'forearm.L', 0.05], ['forearm.L', 'hand.L', 0.03],
  ['torso', 'upperArm.R', 0.075], ['upperArm.R', 'forearm.R', 0.05], ['forearm.R', 'hand.R', 0.03],
  ['pelvis', 'thigh.L', 0.08, { back: 0.08 }], ['thigh.L', 'shin.L', 0.06], ['shin.L', 'foot.L', 0.05], ['foot.L', 'toes.L', 0.018],
  ['pelvis', 'thigh.R', 0.08, { back: 0.08 }], ['thigh.R', 'shin.R', 0.06], ['shin.R', 'foot.R', 0.05], ['foot.R', 'toes.R', 0.018],
];

/** Build the primitive list from the rest pose (output of standingPose()). */
export function buildAnatomy(restPose) {
  const prims = [];
  const frames = {};
  for (const [name, p] of Object.entries(restPose)) frames[name] = segmentBasis(p.from, p.to, p.front);

  // Segment-local helper. `side` sets which way is lateral (L = +X world, R = −X).
  function seg(name, side = null) {
    const f = frames[name];
    const latW = new THREE.Vector3(side === 'R' ? -1 : 1, 0, 0);
    const ls = side ? Math.sign(f.X.dot(latW)) || 1 : 1;
    const pt = (lat, along, front) =>
      f.o.clone().addScaledVector(f.X, lat * ls).addScaledVector(f.Y, along).addScaledVector(f.Z, front);
    const dir = (lat, along, front) =>
      new THREE.Vector3().addScaledVector(f.X, lat * ls).addScaledVector(f.Y, along).addScaledVector(f.Z, front).normalize();
    return { name, pt, dir, f, ls };
  }
  const arr = v => [v.x, v.y, v.z];

  function capsule(s, a, b, r1, r2, o = {}) {
    prims.push(cone(arr(s.pt(...a)), arr(s.pt(...b)), r1, r2, { bone: s.name, k: K_BASE, ...o }));
  }
  // Ellipsoid: centre, long axis direction, "out" (surface normal) direction,
  // radii = [width, half-length along axis, depth along out].
  function ell(s, c, axis, out, r, o = {}) {
    const Y = s.dir(...axis);
    const Zr = s.dir(...out);
    const Z = Zr.addScaledVector(Y, -Zr.dot(Y)).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z);
    prims.push(ellipsoid(arr(s.pt(...c)), arr(X), arr(Y), arr(Z), r, { bone: s.name, k: K_BASE, ...o }));
  }
  // Muscles are authored as [width, half-length, protrusion]. A very flat
  // ellipsoid has a poor distance estimate (dotted seams along its rim), so we
  // use a rounder one and sink it: same outer surface, soft cap-shaped bulge.
  function muscle(s, group, c, axis, out, [w, len, prot], o = {}) {
    prot *= BUILD;
    w *= 1 + (BUILD - 1) * 0.3;
    const depth = Math.max(prot, 0.8 * Math.min(w, len));
    const n = s.dir(...out);
    const cw = s.pt(...c).addScaledVector(n, -(depth - prot));
    const f = s.f, ls = s.ls;
    const rel = cw.clone().sub(f.o);
    const local = [rel.dot(f.X) * ls, rel.dot(f.Y), rel.dot(f.Z)];
    ell(s, local, axis, out, [w, len, depth], { group, k: K_MUSCLE, ...o });
  }
  const UP = [0, 1, 0], FRONT = [0, 0, 1], BACK = [0, 0, -1];

  // World-space helpers in rest-pose coordinates of the LEFT side (x > 0),
  // mirrored for R. Used for the feet, where an anatomy-chart layout on the
  // floor plane is easier to read than the tilted foot frame.
  const mir = (S, [x, y, z]) => [S === 'L' ? x : -x, y, z];
  const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
  function capsuleW(bone, S, a, b, r1, r2, o = {}) {
    prims.push(cone(mir(S, a), mir(S, b), r1, r2, { bone, k: K_BASE, ...o }));
  }
  function ellW(bone, S, c, axis, out, r, o = {}) {
    const Y = new THREE.Vector3(...unit(mir(S, axis)));
    const Z = new THREE.Vector3(...unit(mir(S, out))).projectOnPlane(Y).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z);
    prims.push(ellipsoid(mir(S, c), arr(X), arr(Y), arr(Z), r, { bone, k: K_BASE, ...o }));
  }

  // ================================================================ midline
  const pelvis = seg('pelvis'), torso = seg('torso'), neck = seg('neck'), head = seg('head');

  ell(pelvis, [0, 0.0, -0.012], UP, FRONT, [0.124, 0.1, 0.09], { k: K_TRUNK });
  ell(pelvis, [0, 0.14, -0.016], UP, FRONT, [0.118, 0.1, 0.068], { k: K_TRUNK });
  ell(torso, [0, 0.02, -0.008], UP, FRONT, [0.122, 0.11, 0.076], { k: K_TRUNK });
  ell(torso, [0, 0.19, -0.005], UP, FRONT, [0.134, 0.18, 0.097], { k: K_TRUNK });
  ell(torso, [0, 0.275, -0.01], UP, FRONT, [0.152, 0.085, 0.088], { k: K_TRUNK });
  capsule(neck, [0, -0.03, -0.008], [0, 0.1, 0.004], 0.058, 0.05);

  // head: neutral, featureless mannequin — skull, jaw, soft brow, nose, ears
  ell(head, [0, 0.122, -0.008], UP, FRONT, [0.078, 0.102, 0.093], { k: 0.03 });
  ell(head, [0, 0.066, 0.026], [0, 1, 0.15], FRONT, [0.058, 0.063, 0.063], { k: 0.03 });
  ell(head, [0, 0.106, 0.092], [0, 1, 0.3], FRONT, [0.011, 0.021, 0.01], { k: 0.024 }); // nose
  ell(head, [0, 0.143, 0.072], [1, 0, 0], [0, 0.3, 1], [0.013, 0.042, 0.012], { k: 0.03 }); // brow ridge
  ell(head, [0, 0.032, 0.07], [0, 1, 0.2], FRONT, [0.02, 0.017, 0.014], { k: 0.022 }); // chin

  // ================================================================ per side
  for (const S of ['L', 'R']) {
    const pv = seg('pelvis', S), to = seg('torso', S), nk = seg('neck', S), hd = seg('head', S);
    const ua = seg(`upperArm.${S}`, S), fa = seg(`forearm.${S}`, S), hn = seg(`hand.${S}`, S);
    const th = seg(`thigh.${S}`, S), sh = seg(`shin.${S}`, S);
    const FOOT = `foot.${S}`, TOES = `toes.${S}`;

    ell(hd, [0.082, 0.11, -0.01], UP, [1, 0, -0.2], [0.02, 0.027, 0.011], { k: K_DETAIL }); // ear
    ell(hd, [0.042, 0.096, 0.06], UP, [0.6, 0, 1], [0.017, 0.015, 0.012], { k: 0.028 }); // cheekbone

    // shoulder girdle (clavicle/acromion) and scapula plate
    capsule(to, [0.02, 0.335, -0.012], [0.165, 0.315, -0.008], 0.042, 0.038);
    ell(to, [0.085, 0.235, -0.068], UP, [0.3, 0, -1], [0.055, 0.075, 0.02]);

    // ---- torso muscles
    muscle(to, 'pecs', [0.068, 0.225, 0.082], [1, 0.22, 0], [0.25, 0, 1], [0.052, 0.074, 0.026]);
    muscle(to, 'pecs', [0.085, 0.272, 0.07], [1, -0.3, 0], [0.3, 0.45, 1], [0.028, 0.066, 0.013]);
    muscle(to, 'pecs', [0.135, 0.255, 0.05], [1, 0.3, -0.3], [0.3, 0.2, 1], [0.024, 0.04, 0.01]);
    for (const [y, fr, len] of [[0.205, 0.086, 0.03], [0.14, 0.08, 0.028], [0.075, 0.077, 0.028]]) {
      muscle(to, 'abs', [0.027, y, fr - 0.004], UP, [0.15, 0, 1], [0.025, len, 0.014]);
    }
    muscle(pv, 'abs', [0.025, 0.16, 0.06], UP, [0.1, 0, 1], [0.023, 0.045, 0.008], { k: 0.024 });
    // flank above the iliac crest
    muscle(pv, 'obliques', [0.096, 0.15, 0.018], [0.15, 1, 0.1], [1, 0, 0.35], [0.03, 0.05, 0.012], { k: 0.024 });
    muscle(to, 'obliques', [0.098, 0.07, 0.03], [-0.3, 1, 0.25], [1, 0, 0.55], [0.048, 0.09, 0.008], { k: 0.03 });
    for (const y of [0.165, 0.195, 0.225]) {
      muscle(to, 'serratus', [0.114, y, 0.05], [0.1, 0.45, -1], [1, 0, 0.55], [0.014, 0.028, 0.004], { ghost: true });
    }
    // lats fan from the armpit (teres major / upper lat) down to the lower back
    muscle(to, 'lats', [0.098, 0.165, -0.06], [0.45, 1, 0.1], [0.55, 0, -1], [0.05, 0.13, 0.022]);
    muscle(to, 'lats', [0.125, 0.245, -0.05], [1, 0.55, 0], [0.45, 0, -1], [0.028, 0.05, 0.014]);
    muscle(to, 'lats', [0.062, 0.075, -0.074], [0.55, 1, 0], [0.3, 0, -1], [0.042, 0.075, 0.008], { k: 0.022 });
    muscle(to, 'traps', [0.078, 0.338, -0.028], [1, -0.28, 0], [0, 1, -0.6], [0.028, 0.075, 0.02]);
    // mid/lower traps + rhomboids: pull the shoulder blades down and back
    muscle(to, 'mid_back', [0.045, 0.24, -0.085], [0.35, 1, 0], BACK, [0.036, 0.11, 0.014]);
    muscle(to, 'mid_back', [0.04, 0.15, -0.084], [0.45, 1, 0], BACK, [0.026, 0.07, 0.008], { k: 0.02 });
    muscle(to, 'lower_back', [0.03, 0.04, -0.078], [0, 1, -0.1], [0.2, 0, -1], [0.022, 0.15, 0.018]);
    muscle(nk, 'neck', [0.03, 0.05, 0.022], [0.3, 1, -0.45], [0.5, 0, 1], [0.012, 0.07, 0.011]);

    // ---- hips
    muscle(pv, 'glutes', [0.07, -0.02, -0.066], [-0.3, 1, 0], [0.45, 0, -1], [0.066, 0.088, 0.03]);
    muscle(pv, 'glutes', [0.108, 0.07, -0.026], UP, [1, 0, -0.5], [0.036, 0.045, 0.012]);

    // ---- arm
    capsule(ua, [0, -0.01, 0], [0, 0.29, 0], 0.049, 0.036);
    muscle(ua, 'delts_front', [0.018, 0.052, 0.028], [0, 1, 0.1], [0.45, 0, 1], [0.028, 0.078, 0.024]);
    muscle(ua, 'delts_side', [0.042, 0.05, 0.0], UP, [1, 0.15, 0], [0.034, 0.082, 0.028]);
    muscle(ua, 'delts_rear', [0.018, 0.052, -0.028], [0, 1, -0.1], [0.45, 0, -1], [0.027, 0.074, 0.022]);
    muscle(ua, 'biceps', [0.0, 0.165, 0.028], UP, FRONT, [0.024, 0.085, 0.022]);
    muscle(ua, 'biceps', [0.024, 0.205, 0.01], UP, [1, 0, 0.4], [0.016, 0.05, 0.013]); // brachialis
    muscle(ua, 'triceps', [-0.008, 0.135, -0.03], UP, [-0.3, 0, -1], [0.024, 0.1, 0.022]);
    muscle(ua, 'triceps', [0.022, 0.11, -0.022], UP, [0.8, 0, -0.8], [0.02, 0.075, 0.018]);

    capsule(fa, [0, 0.0, 0], [0, 0.2, 0], 0.039, 0.022);
    // radius + ulna: the distal forearm and wrist are wide and flat, not round
    capsule(fa, [0.012, 0.1, 0], [0.013, 0.262, 0.001], 0.017, 0.0145, { k: 0.03 });
    capsule(fa, [-0.012, 0.1, 0], [-0.011, 0.258, -0.001], 0.016, 0.0135, { k: 0.03 });
    ell(fa, [0, 0.0, -0.022], UP, BACK, [0.018, 0.024, 0.016], { k: K_DETAIL }); // olecranon
    muscle(fa, 'forearms', [0.022, 0.065, 0.012], UP, [1, 0, 0.5], [0.019, 0.07, 0.017]);
    muscle(fa, 'forearms', [-0.012, 0.075, 0.018], UP, [-0.3, 0, 1], [0.022, 0.075, 0.015]);
    muscle(fa, 'forearms', [0.008, 0.08, -0.018], UP, [0.3, 0, -1], [0.02, 0.075, 0.014]);

    // hand (local: along = wrist→fingers, front = palm). Pronated rest pose,
    // so the thumb is on the medial side.
    const ts = -1; // medial in `lat` terms
    ell(hn, [0, 0.028, 0.002], UP, FRONT, [0.031, 0.03, 0.013], { k: 0.018 }); // heel of the palm
    ell(hn, [0, 0.06, 0.0], UP, FRONT, [0.041, 0.028, 0.011], { k: 0.018 }); // metacarpals
    ell(hn, [ts * 0.021, 0.036, 0.008], [ts * 0.35, 1, 0], [ts * 0.5, 0, 1], [0.015, 0.026, 0.011], { k: 0.014 }); // thenar pad
    ell(hn, [-ts * 0.026, 0.047, 0.005], UP, [-ts * 0.4, 0, 1], [0.01, 0.03, 0.009], { k: 0.012 }); // hypothenar pad
    // fingers: knuckle + three phalanges each, fanning slightly, relaxed curl toward the palm
    const FINGERS = [ // lat, [proximal, middle, distal] lengths, base radius
      [0.0295, [0.036, 0.023, 0.018], 0.009],
      [0.0098, [0.041, 0.025, 0.019], 0.0093],
      [-0.0098, [0.038, 0.024, 0.018], 0.0089],
      [-0.0285, [0.029, 0.018, 0.016], 0.008],
    ];
    const CURL = [0.05, 0.09, 0.07];
    // web between the finger bases: fills sub-cell gaps that would mesh as slivers
    ell(hn, [0, 0.096, 0.001], UP, FRONT, [0.037, 0.013, 0.0075], { k: 0.006 });
    for (const [x0, lens, r0] of FINGERS) {
      const lat = ts * x0;
      ell(hn, [lat, 0.086, -0.004], UP, BACK, [0.0078, 0.008, 0.0055], { k: 0.006 }); // knuckle
      // phalanges as one hard-min chain (no bulge at the joints); the finger
      // then blends softly into the palm and its neighbours
      const parts = [];
      let p = [lat, 0.086, 0.0], ang = 0, r = r0;
      for (let q = 0; q < 3; q++) {
        ang += CURL[q];
        const d = [lat * 1.1 * lens[q], Math.cos(ang) * lens[q], Math.sin(ang) * lens[q]];
        const e = [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
        parts.push(cone(arr(hn.pt(...p)), arr(hn.pt(...e)), r, r * 0.9));
        p = e; r *= 0.9;
      }
      prims.push(chain(parts, { bone: hn.name, k: 0.0022 }));
    }
    // thumb: metacarpal + two phalanges, set off to the side and toward the palm
    const T = [[ts * 0.02, 0.02, 0.006], [ts * 0.044, 0.056, 0.017], [ts * 0.055, 0.084, 0.024], [ts * 0.061, 0.106, 0.028]];
    const TR = [0.0125, 0.0108, 0.0098, 0.0086];
    prims.push(chain([0, 1, 2].map(q => cone(arr(hn.pt(...T[q])), arr(hn.pt(...T[q + 1])), TR[q], TR[q + 1])), { bone: hn.name, k: 0.01 }));

    // ---- leg
    capsule(th, [0, 0.0, 0], [0, 0.42, -0.004], 0.078, 0.046);
    ell(th, [0.012, 0.075, 0], UP, [1, 0, 0], [0.044, 0.09, 0.052]); // hip / trochanter
    // knee: two femoral condyles + a flat patella, not one ball. The quads run
    // all the way down into it, so there is no "waist" above the kneecap.
    ell(th, [0.021, 0.43, -0.008], UP, [1, 0, 0], [0.024, 0.036, 0.032], { k: 0.03 }); // lateral condyle
    ell(th, [-0.022, 0.425, -0.006], UP, [-1, 0, 0], [0.027, 0.038, 0.034], { k: 0.03 }); // medial condyle
    ell(th, [0, 0.428, 0.032], UP, FRONT, [0.021, 0.026, 0.013], { k: 0.022 }); // patella
    capsule(th, [0, 0.33, 0.036], [0, 0.405, 0.036], 0.02, 0.017, { k: 0.03 }); // quadriceps tendon
    muscle(th, 'quads', [0.0, 0.215, 0.05], [0.06, 1, 0], FRONT, [0.034, 0.17, 0.024]); // rectus femoris
    muscle(th, 'quads', [0.046, 0.23, 0.012], [-0.05, 1, 0], [1, 0, 0.3], [0.038, 0.17, 0.024]); // vastus lateralis
    muscle(th, 'quads', [-0.035, 0.35, 0.02], [0.35, 1, 0], [-1, 0, 0.8], [0.032, 0.072, 0.013], { k: 0.02 }); // vastus medialis (teardrop)
    muscle(th, 'adductors', [-0.046, 0.13, 0.0], [0.3, 1, 0], [-1, 0, 0.1], [0.036, 0.115, 0.02]);
    muscle(th, 'hamstrings', [0.024, 0.23, -0.043], UP, [0.3, 0, -1], [0.028, 0.16, 0.026]);
    muscle(th, 'hamstrings', [-0.022, 0.23, -0.043], UP, [-0.3, 0, -1], [0.028, 0.16, 0.026]);

    // shin: tibia sits in front (a flat bony front edge), the calf behind
    capsule(sh, [0, 0.02, 0.002], [0, 0.43, 0.002], 0.04, 0.024);
    ell(sh, [0, 0.03, 0.0], UP, FRONT, [0.043, 0.034, 0.034], { k: 0.035 }); // tibial plateau
    capsule(sh, [0, 0.0, 0.029], [0, 0.058, 0.03], 0.013, 0.012, { k: 0.026 }); // patellar tendon
    ell(sh, [0, 0.068, 0.028], UP, FRONT, [0.013, 0.02, 0.009], { k: 0.024 }); // tibial tuberosity
    ell(sh, [0.025, 0.425, 0], UP, [1, 0, 0], [0.011, 0.015, 0.009], { k: 0.014 }); // ankle bones
    ell(sh, [-0.023, 0.412, 0], UP, [-1, 0, 0], [0.011, 0.015, 0.009], { k: 0.014 });
    muscle(sh, 'calves', [-0.02, 0.125, -0.032], UP, [-0.45, 0, -1], [0.03, 0.092, 0.027]); // gastrocnemius, medial
    muscle(sh, 'calves', [0.02, 0.11, -0.03], UP, [0.45, 0, -1], [0.027, 0.08, 0.023]); // gastrocnemius, lateral
    muscle(sh, 'calves', [0.0, 0.225, -0.028], UP, BACK, [0.032, 0.085, 0.016]); // soleus
    muscle(sh, 'calves', [0.036, 0.21, -0.008], UP, [1, 0, -0.3], [0.014, 0.09, 0.009]); // soleus, lateral edge
    muscle(sh, 'tibialis', [0.024, 0.15, 0.02], UP, [0.7, 0, 1], [0.02, 0.105, 0.011]);

    // foot, laid out on the floor plane. Bones: foot (heel→ball), toes (past the ball).
    // Achilles tendon: upper part rides the shin, lower part the heel, so
    // dorsiflexion (deep squat) bends it instead of denting the ankle
    ell(sh, [0, 0.3, -0.036], UP, BACK, [0.017, 0.09, 0.011], { k: 0.024 });
    ellW(FOOT, S, [0.1, 0.115, -0.05], [0, 1, -0.1], [0, 0, -1], [0.016, 0.045, 0.011], { k: 0.024 });
    ellW(FOOT, S, [0.1, 0.035, -0.038], [0, 0.25, 1], [0, -1, 0], [0.026, 0.036, 0.031], { k: 0.03 }); // heel
    capsuleW(FOOT, S, [0.1, 0.098, -0.004], [0.101, 0.058, 0.03], 0.03, 0.027, { k: 0.03 }); // ankle / talus
    ellW(FOOT, S, [0.104, 0.038, 0.055], [0.03, -0.2, 1], [0, 1, 0.25], [0.036, 0.066, 0.024], { k: 0.03 }); // arch & instep
    capsuleW(FOOT, S, [0.123, 0.019, -0.02], [0.129, 0.017, 0.095], 0.014, 0.014, { k: 0.025 }); // outer sole
    capsuleW(FOOT, S, [0.086, 0.019, 0.118], [0.131, 0.017, 0.099], 0.0185, 0.0155, { k: 0.02 }); // ball
    // toes: big toe + four, each tapering, sitting just ahead of the ball
    capsuleW(TOES, S, [0.085, 0.02, 0.126], [0.083, 0.016, 0.168], 0.0125, 0.0112, { k: 0.007 });
    for (const [x, z0, len, r] of [[0.101, 0.128, 0.034, 0.0085], [0.113, 0.124, 0.029, 0.008], [0.123, 0.117, 0.025, 0.0075], [0.131, 0.107, 0.021, 0.007]]) {
      capsuleW(TOES, S, [x, 0.017, z0], [x + 0.002, 0.012, z0 + len], r, r * 0.9, { k: 0.005 });
    }
  }

  return { prims, frames };
}

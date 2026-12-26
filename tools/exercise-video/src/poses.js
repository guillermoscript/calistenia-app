// Pose generators. Each returns { pose, meta }: `pose` feeds
// mannequin.setPose(), `meta` exposes key points for guides/overlays.
//
// Push-up world frame: head toward +X, floor is Y=0, the figure's RIGHT side
// faces +Z (so a camera on +Z sees the right side).

import * as THREE from 'three';
import { DIM } from './dims.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (from, to, front) => ({ from, to, front });

// ---------------------------------------------------------------- standing

export function standingPose() {
  const pose = {};
  const hip = V(0, DIM.hipY, 0);
  const waist = hip.clone().add(V(0, DIM.pelvis, 0));
  const neckBase = waist.clone().add(V(0, DIM.torso, 0));
  const tilt = a => V(0, Math.cos(a), Math.sin(a)), tiltFront = a => V(0, -Math.sin(a), Math.cos(a));
  const neckTop = neckBase.clone().addScaledVector(tilt(DIM.neckTilt), DIM.neck);
  const fwd = V(0, 0, 1);
  const headA = DIM.neckTilt + DIM.headTilt;

  pose.pelvis = seg(hip, waist, fwd);
  pose.torso = seg(waist, neckBase, fwd);
  pose.neck = seg(neckBase, neckTop, tiltFront(DIM.neckTilt));
  pose.head = seg(neckTop, neckTop.clone().addScaledVector(tilt(headA), DIM.head), tiltFront(headA));

  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1; // figure faces +Z, so its left is +X
    const sh = V(x * DIM.shoulderHalf, neckBase.y - DIM.shoulderDrop, DIM.shoulderFwd);
    // Arms ~25° out, elbow crease forward, palms facing back (pronated): this
    // is the skinning rest pose, chosen close to plank/push-up hand placement.
    const d1 = V(x * 0.46, -1, 0).normalize();
    const el = sh.clone().addScaledVector(d1, DIM.upperArm);
    const d2 = V(x * 0.4, -1, 0.07).normalize();
    const wr = el.clone().addScaledVector(d2, DIM.forearm);
    const d3 = V(x * 0.36, -1, 0.03).normalize();
    pose[`clav.${s}`] = seg(neckBase.clone().add(V(x * DIM.scOff[0], DIM.scOff[1], DIM.scOff[2])), sh.clone(), fwd);
    pose[`upperArm.${s}`] = seg(sh, el, fwd);
    pose[`forearm.${s}`] = seg(el, wr, fwd);
    pose[`hand.${s}`] = seg(wr, wr.clone().addScaledVector(d3, DIM.hand), V(-x * 0.25, 0, -1));

    const hp = V(x * DIM.hipHalf, hip.y, 0);
    const kn = V(x * DIM.kneeX, hip.y - DIM.thigh, 0.01);
    const an = V(x * DIM.ankleX, kn.y - DIM.shin, 0);
    pose[`thigh.${s}`] = seg(hp, kn, fwd);
    pose[`shin.${s}`] = seg(kn, an, fwd);
    // foot: ankle → ball of the foot; toes: ball → tip (bends at the MTP joint)
    const [fx, fy, fz] = DIM.footOff, [tx, ty, tz] = DIM.toeOff;
    const ball = an.clone().add(V(x * fx, fy, fz));
    pose[`foot.${s}`] = seg(an, ball, V(0, 1, 0));
    pose[`toes.${s}`] = seg(ball, ball.clone().add(V(x * tx, ty, tz)), V(0, 1, 0));
  }
  return { pose, meta: {} };
}

// ---------------------------------------------------------------- push-up

// ankle height up on the toes, and shoulder height with the arms almost locked,
// follow the body's proportions (DIM can change when a different body loads)
let ANKLE, H_TOP, LENS, REF_TOP;
const H_BOTTOM = 0.19; // chest ~5 cm off the floor
function pushupSetup() {
  ANKLE = [0, 0.022 + Math.hypot(...DIM.footOff) * 0.97];
  H_TOP = 0.036 + (DIM.upperArm + DIM.forearm) * 0.97;
  LENS = [DIM.shin, DIM.thigh, DIM.pelvis, DIM.torso];
  REF_TOP = solveTheta(H_TOP, [0, 0, 0, 0]);
}

function chain(theta, d) {
  const pts = [ANKLE];
  const ang = [];
  let [x, y] = ANKLE;
  for (let i = 0; i < 4; i++) {
    const a = theta + d[i];
    ang.push(a);
    x += LENS[i] * Math.cos(a); y += LENS[i] * Math.sin(a);
    pts.push([x, y]);
  }
  // shoulder centre sits a little below the neck base along the torso axis
  const a3 = ang[3];
  // (+ the shoulder's forward offset, toward the floor = anterior)
  const sc = [x - DIM.shoulderDrop * Math.cos(a3) + DIM.shoulderFwd * Math.sin(a3), y - DIM.shoulderDrop * Math.sin(a3) - DIM.shoulderFwd * Math.cos(a3)];
  return { pts, ang, sc };
}

function solveTheta(H, d) {
  let lo = -0.4, hi = 1.3;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (chain(mid, d).sc[1] < H) lo = mid; else hi = mid;
  }
  return chain((lo + hi) / 2, d);
}


function solveElbow(S, W, pole, L1, L2) {
  const dv = W.clone().sub(S);
  const len = dv.length();
  const dir = dv.divideScalar(len);
  const d = Math.min(len, L1 + L2 - 1e-4);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return S.clone().addScaledVector(dir, a).addScaledVector(perp, h);
}

const dirOf = a => V(Math.cos(a), Math.sin(a), 0);
const frontOf = a => V(Math.sin(a), -Math.cos(a), 0); // perpendicular, toward the floor

/**
 * params:
 *  depth 0..1  (0 = top, 1 = chest near the floor)
 *  sag   0..1  hips sagging (lumbar hyperextension)
 *  pike  0..1  hips piked up
 *  flare 0..1  elbows flared to ~90°
 *  head  0..1  head dropped / neck flexed
 */
export function pushupPose({ depth = 0, sag = 0, pike = 0, flare = 0, head = 0 } = {}) {
  pushupSetup(); // REF_TOP: reference top position with perfect form, hands are planted relative to it
  const d = [0, 0, 0, 0];
  const sagK = [-0.13, -0.13, 0.22, 0.3];
  const pikeK = [0.36, 0.36, -0.18, -0.48];
  for (let i = 0; i < 4; i++) d[i] = sag * sagK[i] + pike * pikeK[i];

  const H = H_TOP + (H_BOTTOM - H_TOP) * depth;
  const { pts, ang, sc } = solveTheta(H, d);
  const P = (p, z = 0) => V(p[0], p[1], z);

  const pose = {};
  const hip = P(pts[2]), waist = P(pts[3]), neckBase = P(pts[4]);
  pose.pelvis = seg(hip, waist, frontOf(ang[2]));
  pose.torso = seg(waist, neckBase, frontOf(ang[3]));

  const neckA = ang[3] - DIM.neckTilt - head * 0.85;
  const headA = neckA - DIM.headTilt - head * 0.35;
  const neckTop = neckBase.clone().addScaledVector(dirOf(neckA), DIM.neck);
  pose.neck = seg(neckBase, neckTop, frontOf(neckA));
  pose.head = seg(neckTop, neckTop.clone().addScaledVector(dirOf(headA), DIM.head), frontOf(headA));

  const hx = REF_TOP.sc[0] + 0.07 + flare * 0.06;
  const hz = 0.23 + flare * 0.09;
  const meta = { hip, waist, neckBase, shoulder: P(sc), ankle: P(ANKLE), theta: ang[3] };

  for (const s of ['L', 'R']) {
    const zs = s === 'R' ? 1 : -1; // right side is +Z

    const S = P(sc, zs * DIM.shoulderHalf);
    const palm = V(hx, 0.028, zs * hz);
    const W = palm.clone().add(V(-0.075, 0.03, 0));
    const F = palm.clone().add(V(0.095, -0.012, 0));
    const pole = V(-0.75, 0.5, zs * 0.45).lerp(V(-0.1, 0.45, zs * 1.0), flare).normalize();
    const E = solveElbow(S, W, pole, DIM.upperArm, DIM.forearm);
    const crease = pole.clone().negate(); // elbow crease faces away from the elbow point
    pose[`upperArm.${s}`] = seg(S, E, crease);
    pose[`forearm.${s}`] = seg(E, W, crease);
    pose[`hand.${s}`] = seg(W, F, V(0, -1, 0));
    meta[`elbow.${s}`] = E;
    meta[`shoulder.${s}`] = S;

    const hp = hip.clone().setZ(zs * DIM.hipHalf);
    const kn = P(pts[1], zs * 0.095);
    const an = P(ANKLE, zs * 0.095);
    // up on the balls of the feet, toes bent flat on the floor pointing forward
    const ball = an.clone().add(V(0.034, -0.143, zs * 0.004).multiplyScalar(Math.hypot(...DIM.footOff) / 0.147));
    pose[`thigh.${s}`] = seg(hp, kn, frontOf(ang[1]));
    pose[`shin.${s}`] = seg(kn, an.clone(), frontOf(ang[0]));
    pose[`foot.${s}`] = seg(an, ball, dirOf(ang[0]));
    pose[`toes.${s}`] = seg(ball, ball.clone().add(V(0.054, -0.006, 0)), V(0, 1, 0));
  }

  // lowest point of the chest surface (for the depth guide)
  meta.chest = neckBase.clone().addScaledVector(dirOf(ang[3]), -0.11).addScaledVector(frontOf(ang[3]), 0.125);
  return { pose, meta };
}


// ---------------------------------------------------------------- squat
//
// Squat world frame: the figure faces +Z (like the standing pose), floor Y=0,
// its left is +X. Feet flat, a bit wider than the hips, toes turned out.

const SQ = {
  ankleX: 0.15,       // stance half-width at the ankles
  toeOut: 0.3,        // rad, feet turned out ~17°
  hipBottom: 0.45,    // hip-joint height at full depth (hip crease below the knee)
  shinMax: 0.62,      // rad, forward shin angle at full depth
};

/**
 * params:
 *  depth  0..1  (0 = standing, 1 = hips below parallel)
 *  valgus 0..1  knees caving in
 *  heels  0..1  heels lifting off the floor
 *  lean   0..1  chest dropping, hips shooting back (torso too horizontal)
 *  round  0..1  lower back rounding at the bottom ("butt wink")
 */
export function squatPose({ depth = 0, valgus = 0, heels = 0, lean = 0, round = 0 } = {}) {
  depth = Math.min(1, Math.max(0, depth));
  const pose = {};
  const Lt = DIM.thigh, Ls = DIM.shin, trunk = DIM.pelvis + DIM.torso;

  // ---- feet: rotate about the ball of the foot when the heels come up
  const heelA = heels * 0.45 * Math.min(1, depth * 1.6); // heels come up on the way down
  const feet = {};
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const yaw = x * SQ.toeOut;
    const turn = v => v.clone().applyAxisAngle(V(0, 1, 0), yaw);
    const [fx, fy, fz] = DIM.footOff, [tx, ty, tz] = DIM.toeOff;
    const off = turn(V(x * fx, fy, fz));
    const anFlat = V(x * SQ.ankleX, DIM.ankleY, -0.02);
    const ball = anFlat.clone().add(off);
    const side = turn(V(1, 0, 0)); // heel lift pivots about the foot's lateral axis
    const an = anFlat.clone().sub(ball).applyAxisAngle(side, heelA).add(ball);
    feet[s] = { x, an, ball, dir: turn(V(0, 0, 1)), toe: ball.clone().add(turn(V(x * tx, ty, tz))) };
    pose[`foot.${s}`] = seg(an, ball, V(0, 1, 0));
    pose[`toes.${s}`] = seg(ball, feet[s].toe, V(0, 1, 0));
  }
  const A = feet.L.an; // sagittal reference (both ankles share y/z)

  // ---- sagittal solve: shin angle → knee, hip height → hip z, balance → torso lean
  const e = Math.pow(depth, 0.85);
  const shin = SQ.shinMax * e * (1 - 0.3 * lean) + heels * 0.25 * e;
  const Kz = A.z + Ls * Math.sin(shin) * 0.94, Ky = A.y + Ls * Math.cos(shin);
  const topY = A.y + Math.sqrt((Lt + Ls - 0.004) ** 2 - (SQ.ankleX - DIM.hipHalf) ** 2);
  const hipY = topY + (SQ.hipBottom + (A.y - DIM.ankleY) * 0.6 - topY) * depth;
  const dyT = Math.min(Lt, Math.abs(hipY - Ky));
  const hipZ = Kz - Math.sqrt(Lt * Lt - dyT * dyT) * 0.96;

  // arms reach forward for balance, a little higher as you go down
  const armA = 1.25 + 0.3 * e; // rad from hanging
  // centre of mass over mid-foot → torso lean
  const footMid = A.z + 0.05 - heels * 0.05;
  const comAt = th => {
    const up = V(0, Math.cos(th), Math.sin(th));
    const trunkC = hipZ + up.z * trunk * 0.55;
    const armC = hipZ + up.z * (trunk - 0.05) + Math.sin(armA) * 0.3;
    return (0.09 * (A.z + Kz) / 2 + 0.2 * (Kz + hipZ) / 2 + 0.52 * trunkC + 0.1 * armC) / 0.91;
  };
  let lo = 0, hi = 1.3;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (comAt(m) < footMid) lo = m; else hi = m; }
  const lean0 = (lo + hi) / 2;
  const theta = lean0 + lean * 0.22 * e;
  const wink = round * Math.max(0, (depth - 0.55) / 0.45);
  const thP = theta - 0.42 * wink; // pelvis tucks under
  const thT = theta + 0.4 * wink; // lumbar flexes, chest drops

  const dirA = a => V(0, Math.cos(a), Math.sin(a));
  const frontA = a => V(0, -Math.sin(a), Math.cos(a));
  const hip = V(0, hipY, hipZ);
  const waist = hip.clone().addScaledVector(dirA(thP), DIM.pelvis);
  const neckBase = waist.clone().addScaledVector(dirA(thT), DIM.torso);
  pose.pelvis = seg(hip, waist, frontA(thP));
  pose.torso = seg(waist, neckBase, frontA(thT));
  // head: gaze stays forward/slightly down, so the neck extends a little against the lean
  const thN = thT * 0.55 + wink * 0.35 + DIM.neckTilt, thH = thT * 0.3 + wink * 0.4 + DIM.neckTilt + DIM.headTilt;
  const neckTop = neckBase.clone().addScaledVector(dirA(thN), DIM.neck);
  pose.neck = seg(neckBase, neckTop, frontA(thN));
  pose.head = seg(neckTop, neckTop.clone().addScaledVector(dirA(thH), DIM.head), frontA(thH));

  const meta = { hip, waist, neckBase, theta: thT, feet };
  for (const s of ['L', 'R']) {
    const { x, an, dir } = feet[s];
    // ---- leg: two-bone IK, knee tracks over the toes (or caves inward)
    const hp = hip.clone().add(V(x * DIM.hipHalf, 0, 0));
    // valgus: the knee's aim swings ~20° toward the midline (knee moves ~10 cm in at depth)
    const pole = dir.clone().applyAxisAngle(V(0, 1, 0), -x * 0.25 * valgus).add(V(0, 0.05, 0)).normalize();
    const kn = solveElbow(hp, an, pole, Lt, Ls);
    // anterior = the side the knee points to: its offset from the hip–ankle line
    // (falls back to the pole when the leg is straight)
    const axis = an.clone().sub(hp).normalize();
    const off = kn.clone().sub(hp); off.addScaledVector(axis, -off.dot(axis));
    const legFront = off.addScaledVector(pole, 0.01).normalize();
    pose[`thigh.${s}`] = seg(hp, kn, legFront);
    pose[`shin.${s}`] = seg(kn, an, legFront);
    meta[`knee.${s}`] = kn; meta[`ankle.${s}`] = an; meta[`hip.${s}`] = hp;

    // ---- arm: straight forward, palms down, slight elbow bend
    const up = dirA(thT);
    const sh = neckBase.clone().addScaledVector(up, -DIM.shoulderDrop).addScaledVector(frontA(thT), DIM.shoulderFwd).add(V(x * DIM.shoulderHalf, 0, 0));
    const arm = (a, spread) => V(x * spread, -Math.cos(a), Math.sin(a)).normalize();
    const armFront = a => V(0, Math.sin(a), Math.cos(a));
    const el = sh.clone().addScaledVector(arm(armA, 0.1), DIM.upperArm);
    const wr = el.clone().addScaledVector(arm(armA + 0.12, 0.02), DIM.forearm);
    const a3 = armA + 0.08;
    pose[`upperArm.${s}`] = seg(sh, el, armFront(armA));
    pose[`forearm.${s}`] = seg(el, wr, armFront(armA + 0.12));
    pose[`hand.${s}`] = seg(wr, wr.clone().addScaledVector(arm(a3, -0.02), DIM.hand), V(-x * 0.25, -Math.sin(a3), -Math.cos(a3)));
  }
  return { pose, meta };
}


// ---------------------------------------------------------------- pull-up
//
// Pull-up world frame: the figure faces +Z, its left is +X; the bar runs
// along X at z = 0, its height set so the feet hang ~12 cm off the floor.
// Overhand grip a bit wider than the shoulders; the hands roll on the bar
// with the forearms. Scapula (clavicle bone): elevation lifts the shoulder
// joint toward the ear, retraction pulls it back.

export const BAR = { y: 2.3, r: 0.016, grip: 0.33 };
const rotX = (v, a) => v.clone().applyAxisAngle(V(1, 0, 0), a);
const bump = (x, c, w) => Math.max(0, 1 - ((x - c) / w) ** 2) ** 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let barKey = null;

/**
 * params:
 *  h        0..1  pull height (0 = dead hang, 1 = chin over the bar)
 *  f        rep phase 0..1 (drives the swing), optional
 *  shrug    0..1  shoulders stay shrugged to the ears (no scapular depression)
 *  swing    0..1  kipping: legs drive, the body swings
 *  partial  0..1  half reps: never hangs straight, never gets the chin over
 *  crane    0..1  chin reaching: the neck juts up instead of the chest rising
 */
export function pullupPose(params = {}) {
  const key = `${DIM.upperArm}:${DIM.shin}:${DIM.torso}`;
  if (barKey !== key) { // bar height from this body: dead hang, feet ~12 cm up
    barKey = key; BAR.y = 0;
    const low = pullupPose({ h: 0 }).meta.lowest;
    BAR.y = 0.12 - low;
  }
  return buildPullup(params);
}

function buildPullup({ h = 0, f = 0, shrug = 0, swing = 0, partial = 0, crane = 0 }) {
  h = Math.min(1, Math.max(0, h));
  // ---- phases: set the shoulders first (scapular pull), then the elbows drive down
  const scapK = sstep(0, 0.16, h) * (1 - shrug);
  let p = sstep(0.1, 1, h);
  p = p + (0.28 + 0.42 * p - p) * partial; // half reps: stays between bent arms and chin below the bar
  const elev = 0.42 - 0.4 * scapK - 0.1 * scapK * p + shrug * (0.08 + 0.06 * p) + partial * 0.08; // rad
  const retract = scapK * (0.05 + 0.18 * p) - shrug * 0.16 * p;
  const kip = swing * bump(f, 0.3, 0.22), arch = swing * (bump(f, 0.95, 0.14) + bump(f, -0.05, 0.14));

  // ---- trunk and legs, built with the neck base at the origin
  const craneK = crane * sstep(0.45, 1, h);
  const lean = 0.04 + 0.32 * p * (1 - 0.5 * shrug) - arch * 0.25 + kip * 0.1 + craneK * 0.1; // torso tilts back
  const thT = -lean, thP = -lean - 0.06 * p + arch * 0.25;
  const dirA = a => V(0, Math.cos(a), Math.sin(a)), frontA = a => V(0, -Math.sin(a), Math.cos(a));
  const pose = {};
  const neckBase = V(0, 0, 0);
  const waist = neckBase.clone().addScaledVector(dirA(thT), -DIM.torso);
  const hip = waist.clone().addScaledVector(dirA(thP), -DIM.pelvis);
  pose.torso = seg(waist, neckBase, frontA(thT));
  pose.pelvis = seg(hip, waist, frontA(thP));

  // head: neutral, eyes up toward the bar near the top; crane = chin pokes forward/up
  const thN = thT + DIM.neckTilt + 0.1 * p + craneK * 0.6;
  const thH = thT + DIM.neckTilt + DIM.headTilt - 0.18 * p - craneK * 0.85;
  const neckTop = neckBase.clone().addScaledVector(dirA(thN), DIM.neck);
  pose.neck = seg(neckBase, neckTop, frontA(thN));
  pose.head = seg(neckTop, neckTop.clone().addScaledVector(dirA(thH), DIM.head), frontA(thH));

  // legs: together, slightly in front (hollow body), toes pointed; kip = knees up, arch = legs back
  const hipFlex = 0.16 + 0.06 * p + kip * 1.05 - arch * 0.42;
  const kneeFlex = 0.06 + kip * 1.1 + arch * 0.35;
  const aT = thP + hipFlex; // thigh angle from straight down (+ = forward)
  const legD = a => V(0, -Math.cos(a), Math.sin(a)), legF = a => V(0, Math.sin(a), Math.cos(a));
  const legs = {};
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const hp = hip.clone().add(V(x * DIM.hipHalf, 0, 0));
    const kn = hp.clone().addScaledVector(legD(aT), DIM.thigh).setX(x * 0.085);
    const aS = aT - kneeFlex;
    const an = kn.clone().addScaledVector(legD(aS), DIM.shin).setX(x * 0.07);
    const point = 0.75; // plantarflexion, relaxed hang
    const [fx, fy, fz] = DIM.footOff, [tx, ty, tz] = DIM.toeOff;
    const ball = an.clone().add(rotX(V(x * fx, fy, fz), -aS + point));
    const toe = ball.clone().add(rotX(V(x * tx, ty, tz), -aS + point + 0.2));
    pose[`thigh.${s}`] = seg(hp, kn, legF(aT));
    pose[`shin.${s}`] = seg(kn, an, legF(aS));
    pose[`foot.${s}`] = seg(an, ball, rotX(V(0, 1, 0), -aS + point));
    pose[`toes.${s}`] = seg(ball, toe, rotX(V(0, 1, 0), -aS + point + 0.2));
    legs[s] = { hp, kn, an, ball, toe };
  }

  // shoulders: the clavicle swings about the sternoclavicular joint.
  // Torso-local (lat, up, front) with lat = the figure's left (+X at rest).
  const T = segmentFrame(pose.torso);
  const toW = (o, [a, b, c]) => o.clone().addScaledVector(T.X, a).addScaledVector(T.Y, b).addScaledVector(T.Z, c);
  const sh = {};
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const c = V(DIM.shoulderHalf - DIM.scOff[0], -DIM.shoulderDrop - DIM.scOff[1], DIM.shoulderFwd - DIM.scOff[2]);
    c.applyAxisAngle(V(0, 0, 1), elev); // up toward the ear
    c.applyAxisAngle(V(0, 1, 0), retract); // back toward the spine
    const sc = toW(neckBase, [x * DIM.scOff[0], DIM.scOff[1], DIM.scOff[2]]);
    sh[s] = { sc, S: toW(sc, [x * c.x, c.y, c.z]) };
  }

  // ---- place the body: centre of mass under the bar, height from the pull
  const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);
  const headC = mid(neckTop, pose.head.to);
  const parts = [[0.08, headC], [0.43, mid(waist, neckBase).lerp(hip, 0.2)],
    [0.1, mid(legs.L.hp, legs.L.kn)], [0.1, mid(legs.R.hp, legs.R.kn)], [0.06, mid(legs.L.kn, legs.L.an)], [0.06, mid(legs.R.kn, legs.R.an)]];
  let mz = 0, m = 0;
  for (const [w, q] of parts) { mz += w * q.z; m += w; }
  mz += 0.1 * 0.5 * (sh.L.S.z + sh.R.S.z) / 2; // arms: halfway between shoulder and bar
  let dz = -mz / (m + 0.05);
  // near the top the throat must stay behind the bar: lean away from it
  const throat = neckBase.clone().addScaledVector(dirA(thN), 0.05).addScaledVector(frontA(thN), 0.055);
  dz = Math.min(dz, dz + (-(BAR.r + 0.03) - (throat.z + dz)) * sstep(0.3, 0.8, p));

  const L1 = DIM.upperArm, L2 = DIM.forearm;
  const grip = x => V(x * BAR.grip, BAR.y, 0);
  // hand on the bar: the bar sits in the palm just below the knuckles
  const handFrame = (C, fa) => {
    const y = fa.clone().setX(fa.x * 0.5).normalize();
    const z = V(1, 0, 0).cross(y).normalize();
    return { y, z, W: C.clone().addScaledVector(y, -0.084).addScaledVector(z, -0.04) };
  };
  const reachAt = dy => Math.max(...['L', 'R'].map(s => {
    const x = s === 'L' ? 1 : -1, S = sh[s].S.clone().add(V(0, dy, dz)), C = grip(x);
    return S.distanceTo(handFrame(C, C.clone().sub(S).normalize()).W);
  }));
  // lowest body height with the arms straight
  let lo = BAR.y - 2, hi = BAR.y;
  for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (reachAt(md) > (L1 + L2) * 0.996) lo = md; else hi = md; }
  const yHang = hi;
  const yTop = BAR.y - 0.035 - craneK * 0.075; // chin just over the bar (crane: the body stops short)
  const dy = yHang + (yTop - yHang) * p;
  const off = V(0, dy, dz);
  for (const k of Object.keys(pose)) { pose[k].from = pose[k].from.clone().add(off); pose[k].to = pose[k].to.clone().add(off); }
  for (const s of ['L', 'R']) { sh[s].S.add(off); sh[s].sc.add(off); for (const q of Object.values(legs[s])) q.add(off); }

  // ---- arms: two-bone IK
  const meta = { hip: hip.clone().add(off), waist: waist.clone().add(off), neckBase: neckBase.clone().add(off), neckTop: neckTop.clone().add(off),
    head: headC.clone().add(off), bar: BAR, p, elev, lean };
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1, S = sh[s].S, C = grip(x);
    // elbows drive down and a bit back (close to the rest pose's crease, so
    // the humerus barely twists and the back of the armpit keeps its shape)
    const pole = V(x * 0.78, -0.5, -0.4).normalize();
    let fa = C.clone().sub(S).normalize(), E, hf;
    for (let it = 0; it < 4; it++) {
      hf = handFrame(C, fa);
      E = solveElbow(S, hf.W, pole, L1, L2);
      fa = hf.W.clone().sub(E).normalize();
    }
    const crease = pole.clone().negate();
    pose[`clav.${s}`] = seg(sh[s].sc, S, V(0, 0, 1).applyAxisAngle(V(1, 0, 0), thT));
    pose[`upperArm.${s}`] = seg(S, E, crease);
    pose[`forearm.${s}`] = seg(E, hf.W, crease);
    pose[`hand.${s}`] = seg(hf.W, hf.W.clone().addScaledVector(hf.y, DIM.hand), hf.z);
    meta[`shoulder.${s}`] = S; meta[`elbow.${s}`] = E; meta[`wrist.${s}`] = hf.W;
    meta[`knee.${s}`] = legs[s].kn; meta[`ankle.${s}`] = legs[s].an;
  }
  pose.grip = { L: 1, R: 1 };

  // ---- kipping: the whole body swings about the bar
  const psi = swing * 0.32 * Math.cos(2 * Math.PI * (f - 0.08)) * (0.4 + 0.6 * (1 - p));
  if (psi) {
    const pivot = V(0, BAR.y, 0), rot = v => v.sub(pivot).applyAxisAngle(V(1, 0, 0), -psi).add(pivot);
    for (const k of Object.keys(pose)) {
      if (k === 'grip') continue;
      rot(pose[k].from); rot(pose[k].to); pose[k].front = pose[k].front.clone().applyAxisAngle(V(1, 0, 0), -psi);
    }
    for (const q of Object.values(meta)) if (q?.isVector3) rot(q);
  }
  let lowest = 1e9;
  for (const s of ['L', 'R']) lowest = Math.min(lowest, pose[`toes.${s}`].to.y, pose[`foot.${s}`].to.y);
  meta.lowest = lowest; meta.psi = psi;
  return { pose, meta };
}

function segmentFrame({ from, to, front }) {
  const Y = to.clone().sub(from).normalize();
  const Z = front.clone().addScaledVector(Y, -front.dot(Y)).normalize();
  return { X: new THREE.Vector3().crossVectors(Y, Z), Y, Z };
}

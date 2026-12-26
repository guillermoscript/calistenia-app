// "Pull-ups: 4 common mistakes + correct form" — spec for the video engine.
// The figure faces +Z and hangs from a bar along X; camera az 0 = front view,
// π/2 = its left side, π = behind (where the back muscles show).

import * as THREE from 'three';
import { pullupPose, BAR } from './poses.js';
import { createDashedLine, createRing } from './stage.js';
import { createExerciseVideo, RED, LIME, smooth, clamp01 } from './video.js';

const COPY = {
  es: {
    brand: 'CALISTENIA',
    avoid: 'EVÍTALO', good: 'ASÍ SÍ',
    works: 'Trabajan', stabilize: 'Estabilizan',
    intro: { kicker: 'TÉCNICA', title: 'DOMINADAS', accent: 'SIN ERRORES', tip: '4 errores comunes y cómo corregirlos' },
    shrug: { kicker: 'ERROR 1 / 4', title: 'HOMBROS', accent: 'ENCOGIDOS', tip: 'Tiras con los hombros pegados a las orejas: la espalda apenas trabaja y el hombro sufre. Bájalos antes de tirar.' },
    swing: { kicker: 'ERROR 2 / 4', title: 'BALANCEO', accent: 'E IMPULSO', tip: 'Las piernas hacen el trabajo y la zona lumbar se arquea. Cuerpo firme, piernas juntas, sin balancearte.' },
    half: { kicker: 'ERROR 3 / 4', title: 'MEDIO', accent: 'RECORRIDO', tip: 'Ni estiras abajo ni pasas la barbilla: la mitad del trabajo. Brazos rectos abajo, barbilla sobre la barra arriba.' },
    crane: { kicker: 'ERROR 4 / 4', title: 'CUELLO', accent: 'ESTIRADO', tip: 'Estirar la barbilla para pasar la barra carga el cuello. Lleva el pecho hacia la barra, con el cuello neutro.' },
    correct: {
      kicker: 'FORMA CORRECTA', title: 'DOMINADA', accent: 'PERFECTA',
      checks: ['Empieza colgado, brazos rectos', 'Hombros abajo, lejos de las orejas', 'Codos hacia las costillas', 'Barbilla sobre la barra y baja controlado'],
    },
    outro: { title: 'ENTRENA CON', accent: 'TÉCNICA.', tip: 'Programas guiados paso a paso' },
  },
  en: {
    brand: 'CALISTENIA',
    avoid: 'AVOID IT', good: 'DO THIS',
    works: 'Working', stabilize: 'Stabilizing',
    intro: { kicker: 'TECHNIQUE', title: 'PULL-UPS', accent: 'DONE RIGHT', tip: '4 common mistakes and how to fix them' },
    shrug: { kicker: 'MISTAKE 1 / 4', title: 'SHRUGGED', accent: 'SHOULDERS', tip: 'Pulling with your shoulders up by your ears: your back barely works and your shoulders take the strain. Pull them down first.' },
    swing: { kicker: 'MISTAKE 2 / 4', title: 'SWINGING', accent: 'FOR MOMENTUM', tip: 'Your legs do the work and your lower back arches. Stay tight, legs together, no swing.' },
    half: { kicker: 'MISTAKE 3 / 4', title: 'HALF', accent: 'REPS', tip: 'No full hang, no chin over the bar: half the work. Arms straight at the bottom, chin over the bar at the top.' },
    crane: { kicker: 'MISTAKE 4 / 4', title: 'CHIN', accent: 'REACHING', tip: 'Craning your chin over the bar strains your neck. Bring your chest up to the bar, neck neutral.' },
    correct: {
      kicker: 'CORRECT FORM', title: 'THE PERFECT', accent: 'PULL-UP',
      checks: ['Start from a dead hang, arms straight', 'Shoulders down, away from your ears', 'Drive your elbows to your ribs', 'Chin over the bar, lower with control'],
    },
    outro: { title: 'TRAIN WITH', accent: 'TECHNIQUE.', tip: 'Step-by-step guided programs' },
  },
};

// ---- rep timing (depth = pull height h): set the shoulders, pull, hold the
// top, lower slowly, dead hang. Swinging reps are quick and drop fast.
function repCurve(f, scene) {
  if (scene.id === 'swing') {
    if (f < 0.12) return 0.1 * smooth(f / 0.12);
    if (f < 0.38) return 0.1 + 0.9 * smooth((f - 0.12) / 0.26);
    if (f < 0.46) return 1;
    return 1 - smooth((f - 0.46) / 0.3);
  }
  if (f < 0.12) return 0.16 * smooth(f / 0.12);
  if (f < 0.42) return 0.16 + 0.84 * smooth((f - 0.12) / 0.3);
  if (f < 0.52) return 1;
  if (f < 0.92) return 1 - smooth((f - 0.52) / 0.4);
  return 0;
}
// which check is being performed at rep phase f (correct-form scene)
const checkAt = f => (f < 0 || f >= 0.92 ? 0 : f < 0.13 ? 1 : f < 0.42 ? 2 : 3);

// ---- phase-driven muscle activation in the correct-form scene
const act = (base, peak) => ({ f, depth }) => {
  const pulling = f < 0 ? 0 : f < 0.12 ? 0.35 : f < 0.52 ? 1 : f < 0.92 ? 0.75 : 0.15; // concentric > eccentric > hang
  const k = base + (peak - base) * pulling * (0.55 + 0.45 * depth);
  return { color: LIME, amount: k, glow: 0.08 + 0.32 * k * pulling };
};
const scapFirst = ({ f }) => { // mid/lower traps fire first: they pull the shoulder blades down
  const k = f < 0 ? 0.25 : f < 0.14 ? 0.35 + 0.65 * smooth(f / 0.1) : f < 0.52 ? 0.85 : f < 0.92 ? 0.6 : 0.25;
  return { color: LIME, amount: k, glow: 0.06 + 0.3 * k };
};
const grip = () => ({ color: LIME, amount: 0.42, glow: 0.05 });

const SCENES = [
  { id: 'intro', dur: 3.6, reps: 0, p: {}, cam: { az: 0.55, az2: 0.3, el: 0.06, dist: 6.3, ty: 0.05 }, hl: {} },
  { id: 'shrug', dur: 6.0, reps: 2, p: { shrug: 1 }, cam: { az: 3.4, az2: 3.0, el: 0.1, dist: 5.0, ty: 0.38 },
    hl: { traps: 'bad', lats: 'bad-soft' }, guides: { ringShoulders: 1, idealShoulders: 1 } },
  { id: 'swing', dur: 6.0, reps: 2, p: { swing: 1 }, cam: { az: 1.62, az2: 1.5, el: 0.04, dist: 6.3 },
    hl: { lower_back: 'bad', abs: 'bad-soft' }, guides: { plumb: 1, ringHip: 1 } },
  { id: 'half', dur: 5.6, reps: 3, p: { partial: 1 }, cam: { az: 0.85, az2: 0.7, el: 0.08, dist: 5.4, ty: 0.38 },
    hl: { lats: 'bad-soft', biceps: 'bad-soft' }, guides: { chinLine: 1, ringElbows: 1 } },
  { id: 'crane', dur: 5.6, reps: 2, p: { crane: 1 }, cam: { az: 1.25, az2: 1.1, el: 0.05, dist: 4.2, ty: 0.55 },
    hl: { neck: 'bad', traps: 'bad-soft' }, guides: { ringNeck: 1, chestGap: 1 } },
  { id: 'correct', dur: 14, reps: 3, p: {}, cam: { az: 2.75, az2: 1.75, el: 0.07, dist: 6.0, ty: 0.3 },
    hl: { lats: act(0.3, 1), mid_back: scapFirst, biceps: act(0.15, 0.9), delts_rear: act(0.1, 0.7), forearms: grip, abs: grip } },
  { id: 'outro', dur: 3.6, reps: 0, p: {}, cam: { az: 2.2, az2: 2.0, el: 0.08, dist: 6.3 }, hl: {} },
];

// ---- the bar: cantilevered from two uprights behind the figure, so neither
// the side nor the back view has a post in front of the body
function createRig(scene) {
  const steel = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 0.55, roughness: 0.32 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.3, roughness: 0.55 });
  const g = new THREE.Group();
  const cyl = (r, a, b, mat) => {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 24), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true; m.receiveShadow = true;
    g.add(m); return m;
  };
  const X = 0.66, Zb = -0.62, y = BAR.y;
  cyl(BAR.r, new THREE.Vector3(-X - 0.03, y, 0), new THREE.Vector3(X + 0.03, y, 0), steel);
  for (const x of [-X, X]) {
    cyl(0.026, new THREE.Vector3(x, 0, Zb), new THREE.Vector3(x, y + 0.06, Zb), frame);
    cyl(0.02, new THREE.Vector3(x, y, Zb), new THREE.Vector3(x, y, 0.02), frame);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.5), frame);
    foot.position.set(x, 0.01, Zb + 0.05); foot.receiveShadow = true; g.add(foot);
  }
  scene.add(g);
  return g;
}

function createGuides(scene, stage) {
  pullupPose({ h: 0 }); // sets the bar height for this body
  createRig(scene);
  // the key light's shadow box must reach up to the bar
  if (stage) {
    const cam = stage.key.shadow.camera;
    cam.top = 3; cam.bottom = -2.2; cam.updateProjectionMatrix();
  }
  const ringSh = [createRing(RED, 0.07), createRing(RED, 0.07)];
  const idealSh = [createRing(LIME, 0.05), createRing(LIME, 0.05)];
  const plumb = createDashedLine(LIME, { dashes: 22 });
  const ringHip = createRing(RED, 0.11);
  const chinLine = createDashedLine(LIME, { dashes: 14, radius: 0.008 });
  const ringEl = [createRing(RED, 0.065), createRing(RED, 0.065)];
  const ringNeck = createRing(RED, 0.085);
  const chestGap = createDashedLine(LIME, { dashes: 8 });
  scene.add(...ringSh.map(r => r.mesh), ...idealSh.map(r => r.mesh), plumb.group, ringHip.mesh, chinLine.group,
    ...ringEl.map(r => r.mesh), ringNeck.mesh, chestGap.group);
  const face = (ring, pos, camera, o) => { ring.mesh.position.copy(pos); ring.mesh.lookAt(camera.position); ring.setOpacity(o); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  return ({ meta, params, depth, f, guides: g, k, camera }) => {
    // shrug: where the shoulders are vs. where they should be (same body height, blades down)
    const ideal = (g.idealShoulders ?? 0) > 0 ? pullupPose({ ...params, h: Math.max(depth, 0.16), f, shrug: 0 }).meta : null;
    ['L', 'R'].forEach((s, i) => {
      face(ringSh[i], meta[`shoulder.${s}`].clone().add(V(0, 0.03, 0)), camera, (g.ringShoulders ?? 0) * k);
      if (ideal) {
        const at = ideal[`shoulder.${s}`].clone().sub(ideal.neckBase).add(meta.neckBase).add(V(0, 0.03, 0));
        face(idealSh[i], at, camera, (g.idealShoulders ?? 0) * k);
      } else idealSh[i].setOpacity(0);
      // half reps: the elbows never straighten at the bottom
      face(ringEl[i], meta[`elbow.${s}`], camera, (g.ringElbows ?? 0) * k * clamp01(1 - depth * 1.6));
    });
    // swinging: a plumb line under the bar; the body should hang on it
    plumb.set(V(0.36, BAR.y - 0.05, 0), V(0.36, 0.25, 0));
    plumb.setOpacity((g.plumb ?? 0) * k);
    face(ringHip, meta.hip.clone().add(V(0, 0.02, 0)), camera, (g.ringHip ?? 0) * k);
    // half reps: the chin has to clear the bar
    chinLine.set(V(-0.5, BAR.y + 0.045, 0.03), V(0.5, BAR.y + 0.045, 0.03));
    chinLine.setOpacity((g.chinLine ?? 0) * k);
    // chin reaching: the neck juts; the chest should come to the bar instead
    face(ringNeck, meta.neckTop.clone().add(V(0, 0.01, 0.06)), camera, (g.ringNeck ?? 0) * k * smooth((depth - 0.5) / 0.3));
    const chest = meta.neckBase.clone().add(V(0.12, -0.08, 0.1));
    chestGap.set(chest, V(0.12, BAR.y, 0.0));
    chestGap.setOpacity((g.chestGap ?? 0) * k * smooth((depth - 0.6) / 0.3));
  };
}

export function createPullupVideo({ stage, man, overlay, lang = 'es' }) {
  return createExerciseVideo({
    stage, man, overlay, lang,
    spec: {
      copy: COPY, scenes: SCENES, params: ['shrug', 'swing', 'partial', 'crane'],
      primary: ['lats', 'mid_back', 'biceps'], secondary: ['delts_rear', 'forearms', 'abs'],
      target: [0, 1.45, 0],
      pose: (p, depth, f) => pullupPose({ h: depth, f: Math.max(0, f), ...p }),
      repCurve, checkAt,
      idle: u => 0.02 + 0.015 * Math.sin(u * 2.2), // hanging, breathing
      createGuides: scene => createGuides(scene, stage),
    },
  });
}

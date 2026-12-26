// "Push-ups: 5 common mistakes + correct form" — spec for the video engine.

import * as THREE from 'three';
import { pushupPose } from './poses.js';
import { createDashedLine, createRing } from './stage.js';
import { createExerciseVideo, RED, LIME } from './video.js';

const COPY = {
  es: {
    brand: 'CALISTENIA',
    avoid: 'EVÍTALO', good: 'ASÍ SÍ',
    works: 'Trabajan', stabilize: 'Estabilizan',
    intro: { kicker: 'TÉCNICA', title: 'FLEXIONES', accent: 'SIN ERRORES', tip: '5 errores comunes y cómo corregirlos' },
    sag: { kicker: 'ERROR 1 / 5', title: 'CADERA', accent: 'HUNDIDA', tip: 'La zona lumbar se carga. Aprieta abdomen y glúteos: una sola línea de talones a cabeza.' },
    pike: { kicker: 'ERROR 2 / 5', title: 'CADERA', accent: 'ELEVADA', tip: 'Le quitas trabajo al pecho y cargas los hombros. Baja la cadera hasta alinearla.' },
    flare: { kicker: 'ERROR 3 / 5', title: 'CODOS', accent: 'ABIERTOS', tip: 'Codos a 90° estresan el hombro. Llévalos a unos 45° del torso.' },
    half: { kicker: 'ERROR 4 / 5', title: 'MEDIA', accent: 'REPETICIÓN', tip: 'Sin rango completo no hay progreso. Baja hasta que el pecho casi toque el suelo.' },
    head: { kicker: 'ERROR 5 / 5', title: 'CABEZA', accent: 'CAÍDA', tip: 'El cuello se descuelga. Mira al suelo, un poco por delante de tus manos.' },
    correct: {
      kicker: 'FORMA CORRECTA', title: 'FLEXIÓN', accent: 'PERFECTA',
      checks: ['Cuerpo recto de talones a cabeza', 'Codos a ~45° del torso', 'Pecho casi al suelo', 'Cuello neutro'],
    },
    outro: { title: 'ENTRENA CON', accent: 'TÉCNICA.', tip: 'Programas guiados paso a paso' },
  },
  en: {
    brand: 'CALISTENIA',
    avoid: 'AVOID IT', good: 'DO THIS',
    works: 'Working', stabilize: 'Stabilizing',
    intro: { kicker: 'TECHNIQUE', title: 'PUSH-UPS', accent: 'DONE RIGHT', tip: '5 common mistakes and how to fix them' },
    sag: { kicker: 'MISTAKE 1 / 5', title: 'SAGGING', accent: 'HIPS', tip: 'Your lower back takes the load. Brace abs and glutes: one straight line from heels to head.' },
    pike: { kicker: 'MISTAKE 2 / 5', title: 'PIKED', accent: 'HIPS', tip: 'It takes work off your chest and loads the shoulders. Lower your hips into line.' },
    flare: { kicker: 'MISTAKE 3 / 5', title: 'FLARED', accent: 'ELBOWS', tip: 'Elbows at 90° stress the shoulder. Keep them around 45° from your torso.' },
    half: { kicker: 'MISTAKE 4 / 5', title: 'HALF', accent: 'REPS', tip: 'No full range, no progress. Lower until your chest almost touches the floor.' },
    head: { kicker: 'MISTAKE 5 / 5', title: 'DROPPED', accent: 'HEAD', tip: 'Your neck hangs. Look at the floor slightly ahead of your hands.' },
    correct: {
      kicker: 'CORRECT FORM', title: 'THE PERFECT', accent: 'PUSH-UP',
      checks: ['Straight line, heels to head', 'Elbows ~45° from torso', 'Chest almost to the floor', 'Neutral neck'],
    },
    outro: { title: 'TRAIN WITH', accent: 'TECHNIQUE.', tip: 'Step-by-step guided programs' },
  },
};

// cam: az = angle around Y from the +Z (side) view toward the head (+X); el = elevation.
const SCENES = [
  { id: 'intro', dur: 3.6, reps: 0, p: {}, cam: { az: 1.25, az2: 0.75, el: 0.3, dist: 5.0 }, hl: {} },
  { id: 'sag', dur: 5.6, reps: 2, p: { sag: 1 }, cam: { az: 0.3, az2: 0.18, el: 0.16, dist: 5.6 },
    hl: { lower_back: 'bad', abs: 'bad-soft' }, guides: { line: 1, ringHip: 1 } },
  { id: 'pike', dur: 5.6, reps: 2, p: { pike: 1 }, cam: { az: -0.28, az2: -0.16, el: 0.14, dist: 5.6 },
    hl: { delts_front: 'bad', delts_side: 'bad-soft' }, guides: { line: 1, ringHip: 1 } },
  { id: 'flare', dur: 6.0, reps: 2, p: { flare: 1 }, cam: { az: 1.62, az2: 1.4, el: 0.55, dist: 4.3, tx: 0.1 },
    hl: { delts_front: 'bad', delts_side: 'bad' }, guides: { ringElbows: 1 } },
  { id: 'half', dur: 5.0, reps: 3, range: 0.4, tempo: 0.8, p: {}, cam: { az: 0.55, az2: 0.45, el: 0.07, dist: 5.0 },
    hl: { pecs: 'bad-soft' }, guides: { depth: 1 } },
  { id: 'head', dur: 5.6, reps: 2, p: { head: 1 }, cam: { az: 1.05, az2: 0.85, el: 0.1, dist: 4.2, tx: 0.2 },
    hl: { neck: 'bad', traps: 'bad-soft' }, guides: { ringHead: 1 } },
  { id: 'correct', dur: 12.5, reps: 3, p: {}, cam: { az: 0.2, az2: 1.35, el: 0.24, dist: 5.3 },
    hl: { pecs: 'work', delts_front: 'work', triceps: 'work', abs: 'stab', obliques: 'stab', glutes: 'stab', quads: 'stab', serratus: 'stab' },
    guides: { line: 1 } },
  { id: 'outro', dur: 3.6, reps: 0, p: {}, cam: { az: 0.9, az2: 1.1, el: 0.3, dist: 5.8 }, hl: {} },
];

function createGuides(scene) {
  const line = createDashedLine(LIME, { dashes: 22 });
  const depthLine = createDashedLine(LIME, { dashes: 14, radius: 0.01 });
  const ringHip = createRing(RED, 0.08);
  const ringHead = createRing(RED, 0.15);
  const ringElbowL = createRing(RED, 0.07), ringElbowR = createRing(RED, 0.07);
  scene.add(line.group, depthLine.group, ringHip.mesh, ringHead.mesh, ringElbowL.mesh, ringElbowR.mesh);

  return ({ pose, meta, guides: g, k: gk, camera }) => {
    const side = new THREE.Vector3(0, 0, 0.26);
    line.set(meta.ankle.clone().add(side), meta.shoulder.clone().add(side));
    line.setOpacity((g.line ?? 0) * gk);

    const hipMark = meta.hip.clone().add(new THREE.Vector3(0, 0, 0.2));
    ringHip.mesh.position.copy(hipMark); ringHip.mesh.lookAt(camera.position);
    ringHip.setOpacity((g.ringHip ?? 0) * gk);

    const headPos = pose.head.from.clone().lerp(pose.head.to, 0.45);
    ringHead.mesh.position.copy(headPos); ringHead.mesh.lookAt(camera.position);
    ringHead.setOpacity((g.ringHead ?? 0) * gk);

    for (const [ring, key] of [[ringElbowL, 'elbow.L'], [ringElbowR, 'elbow.R']]) {
      ring.mesh.position.copy(meta[key]); ring.mesh.lookAt(camera.position);
      ring.setOpacity((g.ringElbows ?? 0) * gk);
    }

    const dy = 0.035;
    depthLine.set(new THREE.Vector3(meta.chest.x, dy, -0.42), new THREE.Vector3(meta.chest.x, dy, 0.42));
    depthLine.setOpacity((g.depth ?? 0) * gk);
  };
}

export function createPushupVideo({ stage, man, overlay, lang = 'es' }) {
  return createExerciseVideo({
    stage, man, overlay, lang,
    spec: {
      copy: COPY, scenes: SCENES, params: ['sag', 'pike', 'flare', 'head'],
      primary: ['pecs', 'delts_front', 'triceps'], secondary: ['abs', 'glutes', 'quads'],
      target: [0.78, 0.3, 0],
      pose: (p, depth) => pushupPose({ depth, ...p }),
      createGuides,
    },
  });
}

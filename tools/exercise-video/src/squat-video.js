// "Squats: 5 common mistakes + correct form" — spec for the video engine.
// The figure faces +Z; camera az 0 = front view, π/2 = its left side.

import * as THREE from 'three';
import { squatPose } from './poses.js';
import { segmentBasis } from './frames.js';
import { createDashedLine, createRing } from './stage.js';
import { createExerciseVideo, RED, LIME } from './video.js';

const COPY = {
  es: {
    brand: 'CALISTENIA',
    avoid: 'EVÍTALO', good: 'ASÍ SÍ',
    works: 'Trabajan', stabilize: 'Estabilizan',
    intro: { kicker: 'TÉCNICA', title: 'SENTADILLAS', accent: 'SIN ERRORES', tip: '5 errores comunes y cómo corregirlos' },
    valgus: { kicker: 'ERROR 1 / 5', title: 'RODILLAS', accent: 'HACIA DENTRO', tip: 'Tus rodillas sufren. Empújalas hacia fuera, en la línea de las puntas de los pies.' },
    heels: { kicker: 'ERROR 2 / 5', title: 'TALONES', accent: 'LEVANTADOS', tip: 'Pierdes estabilidad y cargas las rodillas. Reparte el peso en todo el pie, talones apoyados.' },
    lean: { kicker: 'ERROR 3 / 5', title: 'PECHO', accent: 'CAÍDO', tip: 'La zona lumbar carga el peso. Pecho arriba: el torso, más o menos paralelo a las tibias.' },
    round: { kicker: 'ERROR 4 / 5', title: 'ESPALDA', accent: 'REDONDEADA', tip: 'Al fondo, la pelvis se mete y la lumbar se dobla. Baja solo hasta donde mantengas la espalda neutra.' },
    half: { kicker: 'ERROR 5 / 5', title: 'MEDIA', accent: 'SENTADILLA', tip: 'Sin profundidad, poco glúteo. Baja hasta que la cadera pase la altura de las rodillas.' },
    correct: {
      kicker: 'FORMA CORRECTA', title: 'SENTADILLA', accent: 'PERFECTA',
      checks: ['Rodillas en la línea de los pies', 'Talones siempre apoyados', 'Pecho arriba, espalda neutra', 'Cadera por debajo de las rodillas'],
    },
    outro: { title: 'ENTRENA CON', accent: 'TÉCNICA.', tip: 'Programas guiados paso a paso' },
  },
  en: {
    brand: 'CALISTENIA',
    avoid: 'AVOID IT', good: 'DO THIS',
    works: 'Working', stabilize: 'Stabilizing',
    intro: { kicker: 'TECHNIQUE', title: 'SQUATS', accent: 'DONE RIGHT', tip: '5 common mistakes and how to fix them' },
    valgus: { kicker: 'MISTAKE 1 / 5', title: 'KNEES', accent: 'CAVING IN', tip: 'It strains your knees. Push them out, in line with your toes.' },
    heels: { kicker: 'MISTAKE 2 / 5', title: 'HEELS', accent: 'LIFTING', tip: 'You lose balance and load the knees. Keep your weight over the whole foot, heels down.' },
    lean: { kicker: 'MISTAKE 3 / 5', title: 'CHEST', accent: 'DROPPING', tip: 'Your lower back takes the load. Chest up: torso roughly parallel to your shins.' },
    round: { kicker: 'MISTAKE 4 / 5', title: 'ROUNDED', accent: 'LOWER BACK', tip: 'At the bottom your pelvis tucks and your lower back bends. Only go as deep as you can keep a neutral spine.' },
    half: { kicker: 'MISTAKE 5 / 5', title: 'HALF', accent: 'SQUATS', tip: 'No depth, little glute work. Go down until your hips drop below your knees.' },
    correct: {
      kicker: 'CORRECT FORM', title: 'THE PERFECT', accent: 'SQUAT',
      checks: ['Knees in line with your toes', 'Heels stay down', 'Chest up, neutral back', 'Hips below your knees'],
    },
    outro: { title: 'TRAIN WITH', accent: 'TECHNIQUE.', tip: 'Step-by-step guided programs' },
  },
};

// A standing figure in 9:16 has to fit between the title and the tip, so the
// camera stays fairly far back; ty nudges the frame per scene.
const SCENES = [
  { id: 'intro', dur: 3.6, reps: 0, p: {}, cam: { az: 0.95, az2: 0.55, el: 0.14, dist: 5.3 }, hl: {} },
  { id: 'valgus', dur: 5.6, reps: 2, p: { valgus: 1 }, cam: { az: 0.14, az2: -0.06, el: 0.1, dist: 4.9 },
    hl: { adductors: 'bad-soft' }, guides: { ringKnees: 1, kneeTrack: 1 } },
  { id: 'heels', dur: 5.6, reps: 2, p: { heels: 1 }, cam: { az: 1.42, az2: 1.28, el: 0.08, dist: 4.9 },
    hl: { calves: 'bad-soft', quads: 'bad-soft' }, guides: { ringHeels: 1 } },
  { id: 'lean', dur: 5.6, reps: 2, p: { lean: 1 }, cam: { az: 1.62, az2: 1.5, el: 0.1, dist: 4.9 },
    hl: { lower_back: 'bad' }, guides: { torsoLine: 1 } },
  { id: 'round', dur: 5.6, reps: 2, p: { round: 1 }, cam: { az: 2.15, az2: 1.95, el: 0.16, dist: 4.9 },
    hl: { lower_back: 'bad', glutes: 'bad-soft' }, guides: { ringLumbar: 1 } },
  { id: 'half', dur: 5.0, reps: 3, range: 0.45, p: {}, cam: { az: 1.2, az2: 1.05, el: 0.06, dist: 4.9 },
    hl: { glutes: 'bad-soft' }, guides: { depth: 1 } },
  { id: 'correct', dur: 12.5, reps: 3, p: {}, cam: { az: 0.45, az2: 1.45, el: 0.1, dist: 5.6, ty: -0.42 },
    hl: { quads: 'work', glutes: 'work', adductors: 'work', hamstrings: 'stab', abs: 'stab', lower_back: 'stab', calves: 'stab' } },
  { id: 'outro', dur: 3.6, reps: 0, p: {}, cam: { az: 0.75, az2: 0.95, el: 0.14, dist: 5.6 }, hl: {} },
];

function createGuides(scene) {
  const ringKneeL = createRing(RED, 0.075), ringKneeR = createRing(RED, 0.075);
  const trackL = createDashedLine(LIME, { dashes: 12 }), trackR = createDashedLine(LIME, { dashes: 12 });
  const ringHeelL = createRing(RED, 0.06), ringHeelR = createRing(RED, 0.06);
  const torsoLine = createDashedLine(LIME, { dashes: 14 });
  const ringLumbar = createRing(RED, 0.1);
  const depthLine = createDashedLine(LIME, { dashes: 16, radius: 0.008 });
  scene.add(ringKneeL.mesh, ringKneeR.mesh, trackL.group, trackR.group, ringHeelL.mesh, ringHeelR.mesh,
    torsoLine.group, ringLumbar.mesh, depthLine.group);
  const face = (ring, pos, camera, o) => { ring.mesh.position.copy(pos); ring.mesh.lookAt(camera.position); ring.setOpacity(o); };

  return ({ pose, meta, params, depth, guides: g, k, camera }) => {
    // knees: where they are vs. where they should track (over the toes)
    const ideal = (g.kneeTrack ?? 0) > 0 ? squatPose({ ...params, depth, valgus: 0 }).meta : null;
    for (const [ring, line, s] of [[ringKneeL, trackL, 'L'], [ringKneeR, trackR, 'R']]) {
      face(ring, meta[`knee.${s}`], camera, (g.ringKnees ?? 0) * k);
      if (ideal) {
        const an = meta[`ankle.${s}`], kn = ideal[`knee.${s}`];
        line.set(an, an.clone().lerp(kn, 1.25));
      }
      line.setOpacity((g.kneeTrack ?? 0) * k * Math.min(1, depth * 3));
    }
    // heels: the back of the heel bone, in the foot's frame
    for (const [ring, s] of [[ringHeelL, 'L'], [ringHeelR, 'R']]) {
      const f = pose[`foot.${s}`], b = segmentBasis(f.from, f.to, f.front);
      face(ring, b.o.clone().addScaledVector(b.Y, 0.01).addScaledVector(b.Z, -0.08), camera, (g.ringHeels ?? 0) * k);
    }
    // ideal torso angle: parallel to the shins, drawn from the hip on the camera side
    const sh = pose['shin.L'], shinDir = sh.from.clone().sub(sh.to).normalize();
    const side = new THREE.Vector3(0.28, 0, 0);
    torsoLine.set(meta.hip.clone().add(side), meta.hip.clone().add(side).addScaledVector(shinDir, 0.62));
    torsoLine.setOpacity((g.torsoLine ?? 0) * k * Math.min(1, depth * 2.5));
    // lumbar curve: behind the waist
    const pv = segmentBasis(pose.pelvis.from, pose.pelvis.to, pose.pelvis.front);
    face(ringLumbar, meta.waist.clone().addScaledVector(pv.Z, -0.11), camera, (g.ringLumbar ?? 0) * k);
    // depth target: top of the knee, the hip crease should drop below it
    const ky = Math.max(meta['knee.L'].y, meta['knee.R'].y) + 0.03;
    depthLine.set(new THREE.Vector3(0.3, ky, meta.hip.z - 0.28), new THREE.Vector3(0.3, ky, meta['knee.L'].z + 0.14));
    depthLine.setOpacity((g.depth ?? 0) * k);
  };
}

export function createSquatVideo({ stage, man, overlay, lang = 'es' }) {
  return createExerciseVideo({
    stage, man, overlay, lang,
    spec: {
      copy: COPY, scenes: SCENES, params: ['valgus', 'heels', 'lean', 'round'],
      primary: ['quads', 'glutes', 'adductors'], secondary: ['hamstrings', 'abs', 'lower_back'],
      target: [0, 0.98, 0.05],
      pose: (p, depth) => squatPose({ depth, ...p }),
      createGuides,
    },
  });
}

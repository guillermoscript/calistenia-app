import { OrbitControls } from './vendor/OrbitControls.js';
import { createStage } from './stage.js';
import { loadMannequin, MUSCLE_GROUPS, PALETTE } from './mannequin.js';
import { standingPose, pushupPose, squatPose, pullupPose } from './poses.js';
import { createPushupVideo } from './pushup-video.js';
import { createSquatVideo } from './squat-video.js';
import { createPullupVideo } from './pullup-video.js';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') ?? 'pushup';
const lang = q.get('lang') ?? 'es';
const rendering = q.has('render');
if (rendering) document.body.classList.add('render');

const frame = document.getElementById('frame');
const canvas = document.getElementById('c');
const overlay = document.getElementById('overlay');

await document.fonts.ready;

const body = q.get('body') ?? 'mh'; // 'mh' (MakeHuman) | 'sdf' (procedural)
const relief = q.has('relief') ? Number(q.get('relief')) : undefined; // mm-scale muscle relief on the MakeHuman body
if (mode === 'model') await initModel();
else await initVideo({ squat: createSquatVideo, pullup: createPullupVideo }[mode] ?? createPushupVideo);

// ------------------------------------------------------------------ base model viewer
async function initModel() {
  overlay.hidden = true;
  const fit = () => { frame.style.width = innerWidth + 'px'; frame.style.height = innerHeight + 'px'; };
  fit();
  const stage = createStage(canvas, { width: innerWidth, height: innerHeight, pixelRatio: Math.min(devicePixelRatio, 2) });
  const man = await loadMannequin({ body, relief });
  stage.scene.add(man.root);
  stage.camera.fov = 30; stage.camera.updateProjectionMatrix();

  const controls = new OrbitControls(stage.camera, canvas);
  controls.enableDamping = true;
  controls.autoRotate = !q.has('still');
  controls.autoRotateSpeed = 1.2;

  const POSES = {
    standing: { pose: () => standingPose(), target: [0, 0.95, 0], cam: [2.2, 1.4, 4.4] },
    rest: { pose: () => ({ pose: man.rest }), target: [0, 0.95, 0], cam: [2.2, 1.4, 4.4] },
    'pushup-top': { pose: () => pushupPose({ depth: 0 }), target: [0.75, 0.35, 0], cam: [2.2, 1.3, 3.4] },
    'pushup-bottom': { pose: () => pushupPose({ depth: 1 }), target: [0.75, 0.25, 0], cam: [2.2, 1.2, 3.4] },
    'squat-half': { pose: () => squatPose({ depth: 0.5 }), target: [0, 0.75, 0], cam: [3.0, 1.2, 3.4] },
    'squat-bottom': { pose: () => squatPose({ depth: 1 }), target: [0, 0.6, 0], cam: [3.0, 1.1, 3.4] },
    ...Object.fromEntries([0, 0.15, 0.5, 1].map(h => [`pullup-${h}`, { pose: () => pullupPose({ h }), target: [0, 1.6, 0], cam: [2.6, 1.8, 3.4] }])),
    'pullup-shrug': { pose: () => pullupPose({ h: 0.8, shrug: 1 }), target: [0, 1.6, 0], cam: [2.6, 1.8, 3.4] },
    'pullup-crane': { pose: () => pullupPose({ h: 1, crane: 1 }), target: [0, 1.6, 0], cam: [2.6, 1.8, 3.4] },
    // the squat mistakes, at the bottom
    ...Object.fromEntries(['valgus', 'heels', 'lean', 'round'].map(m => [`squat-${m}`,
      { pose: () => squatPose({ depth: 1, [m]: 1 }), target: [0, 0.6, 0], cam: [3.0, 1.1, 3.4] }])),
  };
  const active = new Set((q.get('hl') ?? '').split(',').filter(Boolean));

  function setPose(name) {
    const P = POSES[name];
    man.setPose(P.pose().pose);
    controls.target.set(...P.target);
    stage.camera.position.set(...P.cam);
    stage.key.target.position.set(P.target[0], 0, 0);
    // ?cam=x,y,z&target=x,y,z to frame a specific view
    if (q.has('cam')) stage.camera.position.set(...q.get('cam').split(',').map(Number));
    if (q.has('target')) controls.target.set(...q.get('target').split(',').map(Number));
  }
  function applyHl() {
    const h = {};
    for (const g of active) h[g] = { color: PALETTE.lime, amount: 1, glow: 0.35 };
    man.setHighlights(h);
  }

  const panel = document.getElementById('panel');
  panel.hidden = rendering;
  panel.innerHTML = `<h2>Base model</h2>
    <select id="pose">${Object.keys(POSES).map(p => `<option>${p}</option>`).join('')}</select>
    ${Object.entries(MUSCLE_GROUPS).map(([id, n]) => `<label><input type="checkbox" value="${id}" ${active.has(id) ? 'checked' : ''}>${n[lang] ?? n.es}</label>`).join('')}`;
  panel.addEventListener('change', e => {
    if (e.target.id === 'pose') return setPose(e.target.value);
    e.target.checked ? active.add(e.target.value) : active.delete(e.target.value);
    applyHl();
  });

  const initial = q.get('pose') ?? 'standing';
  panel.querySelector('#pose').value = initial;
  setPose(initial);
  applyHl();

  addEventListener('resize', () => { fit(); stage.resize(innerWidth, innerHeight); });
  stage.renderer.setAnimationLoop(() => { controls.update(); stage.renderer.render(stage.scene, stage.camera); });
  // dev hook for multi-view snapshots: __view({ pose, cam, target, hl })
  window.__view = ({ pose, cam, target, hl } = {}) => {
    if (pose) setPose(pose);
    if (cam) stage.camera.position.set(...cam);
    if (target) controls.target.set(...target);
    if (hl) { active.clear(); hl.forEach(g => active.add(g)); applyHl(); }
    controls.autoRotate = false; controls.enableDamping = false; controls.update();
    stage.renderer.render(stage.scene, stage.camera);
  };
  window.__ready = true;
}

// ------------------------------------------------------------------ exercise videos (?mode=pushup|squat)
async function initVideo(createVideo) {
  const W = Number(q.get('w')) || 1080;
  const H = Number(q.get('h')) || 1920;
  frame.style.width = W + 'px';
  frame.style.height = H + 'px';

  const stage = createStage(canvas, { width: W, height: H, pixelRatio: 1 });
  stage.camera.fov = 36; stage.camera.aspect = W / H; stage.camera.updateProjectionMatrix();
  const man = await loadMannequin({ body, relief });
  stage.scene.add(man.root);
  const video = createVideo({ stage, man, overlay, lang });

  // offline renderer hooks
  window.__duration = video.duration;
  window.__renderAt = t => video.renderAt(t);
  // dev: re-render the current frame from another camera
  window.__look = (pos, at) => { stage.camera.position.set(...pos); stage.camera.lookAt(...at); stage.renderer.render(stage.scene, stage.camera); };
  window.__ready = true;

  if (rendering) { video.renderAt(Number(q.get('t')) || 0); return; }

  const fit = () => {
    const s = Math.min(innerWidth / W, (innerHeight - 70) / H);
    frame.style.transform = `translate(${(innerWidth - W * s) / 2}px, 0) scale(${s})`;
  };
  fit(); addEventListener('resize', fit);

  const controls = document.getElementById('controls');
  controls.hidden = false;
  const play = document.getElementById('play'), scrub = document.getElementById('scrub');
  const time = document.getElementById('time'), jump = document.getElementById('jump');
  jump.innerHTML = video.scenes.map(s => `<option value="${s.start}">${s.id}</option>`).join('');

  let t = Number(q.get('t')) || 0, playing = !q.has('paused'), last = performance.now();
  play.textContent = playing ? 'Pause' : 'Play';
  play.onclick = () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; };
  scrub.oninput = () => { t = (scrub.value / 1000) * video.duration; };
  jump.onchange = () => { t = Number(jump.value); };
  addEventListener('keydown', e => { if (e.code === 'Space') play.click(); });

  stage.renderer.setAnimationLoop(now => {
    const dt = (now - last) / 1000; last = now;
    if (playing) t = (t + dt) % video.duration;
    video.renderAt(t);
    scrub.value = String(Math.round((t / video.duration) * 1000));
    time.textContent = `${t.toFixed(1)} / ${video.duration.toFixed(1)}s`;
  });
}

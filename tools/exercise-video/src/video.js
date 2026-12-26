// Shared engine for "N common mistakes + correct form" exercise videos.
// A spec (pushup-video.js, squat-video.js) supplies copy, scenes, a pose
// function and its 3D guides; this file owns the deterministic timeline:
// renderAt(t) fully defines the frame from t (seconds), so the offline
// renderer can step frame by frame and the preview can scrub freely.

import * as THREE from 'three';
import { PALETTE, MUSCLE_GROUPS } from './mannequin.js';

export const RED = PALETTE.red, LIME = PALETTE.lime;

export const clamp01 = x => Math.min(1, Math.max(0, x));
export const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const lerp = (a, b, k) => a + (b - a) * k;
const LEAD = 0.75, TAIL = 0.35;

// depth 0..1 within one rep: controlled descent, short pause, drive up
function repDepth(f) {
  if (f < 0.44) return smooth(f / 0.44);
  if (f < 0.54) return 1;
  return 1 - smooth((f - 0.54) / 0.46);
}

/**
 * spec: {
 *   copy: { es, en },            // per-scene kicker/title/accent/tip, checks, outro
 *   scenes: [{ id, dur, reps, range?, p, cam: {az, az2?, el, dist, tx?, ty?}, hl, guides? }],
 *   params: ['sag', ...],        // pose params blended between scenes
 *   primary, secondary,          // muscle chips in the correct-form scene
 *   target: [x, y, z],           // camera orbit centre
 *   pose(params, depth, phase) → { pose, meta },   // phase: 0..1 within the rep, -1 outside
 *   repCurve?(phase, scene) → depth,   // default: descent, pause, drive up
 *   idle?(u) → depth,                  // scenes without reps
 *   checkAt?(phase) → index,           // correct scene: which check is happening now
 *   hl values: 'bad' | 'bad-soft' | 'work' | 'stab' | ({ depth, f, u }) → { color, amount, glow }
 *   createGuides(scene) → update({ pose, meta, params, depth, guides, k, camera }),
 * }
 * Camera: az = angle around Y from +Z, el = elevation.
 */
export function createExerciseVideo({ stage, man, overlay, lang = 'es', spec }) {
  const T = spec.copy[lang] ?? spec.copy.es;
  const SCENES = spec.scenes.map(s => ({ ...s }));
  let t0 = 0;
  for (const s of SCENES) { s.start = t0; t0 += s.dur; }
  const DURATION = t0;

  const { scene, camera } = stage;
  const target = new THREE.Vector3(...spec.target);
  const updateGuides = spec.createGuides(scene);

  const sceneAt = t => SCENES.find(s => t < s.start + s.dur) ?? SCENES[SCENES.length - 1];

  // rep phase 0..1 within the current rep, or -1 outside the reps
  function phaseIn(s, u) {
    if (!s.reps) return -1;
    const f = (u - LEAD) / (s.dur - LEAD - TAIL);
    return f <= 0 || f >= 1 ? -1 : (f * s.reps) % 1;
  }
  function depthIn(s, u) {
    if (!s.reps) return spec.idle ? spec.idle(u) : 0.015 * Math.sin(u * 2.2); // subtle breathing in the hold
    const f = phaseIn(s, u);
    if (f < 0) return 0;
    return (spec.repCurve ?? repDepth)(f, s) * (s.range ?? 1);
  }
  function paramsIn(i, u) {
    const s = SCENES[i], prev = SCENES[i - 1];
    const k = prev ? smooth(u / 0.6) : 1;
    const out = {};
    for (const key of spec.params) out[key] = lerp(prev?.p[key] ?? 0, s.p[key] ?? 0, k);
    return out;
  }
  function camIn(s, u) {
    const c = s.cam, k = smooth(u / s.dur);
    return { az: lerp(c.az, c.az2 ?? c.az, k), el: c.el, dist: c.dist, tx: c.tx ?? 0, ty: c.ty ?? 0 };
  }

  // ---- overlay DOM
  const $ = id => overlay.querySelector(`#${id}`);
  const el = {
    head: $('head'), kicker: $('kicker'), title: $('title'), foot: $('foot'), verdict: $('verdict'),
    tip: $('tip'), checks: $('checks'), muscles: $('muscles'), progress: $('progress'), end: $('endcard'),
    brand: $('brand'), dim: $('dim'),
  };
  el.brand.textContent = T.brand;
  const steps = SCENES.filter(s => s.id !== 'intro' && s.id !== 'outro');
  el.progress.innerHTML = steps.map(s => `<i class="${s.id === 'correct' ? 'good' : 'bad'}"><b></b></i>`).join('');
  const progressBars = [...el.progress.querySelectorAll('b')];
  const name = g => MUSCLE_GROUPS[g][lang] ?? MUSCLE_GROUPS[g].es;

  let shownId = null;
  function fillText(s) {
    if (shownId === s.id) return;
    shownId = s.id;
    const c = T[s.id];
    const isBad = !['intro', 'correct', 'outro'].includes(s.id);
    overlay.dataset.scene = s.id;
    overlay.dataset.tone = s.id === 'correct' ? 'good' : isBad ? 'bad' : 'neutral';
    el.kicker.textContent = c.kicker ?? '';
    el.title.innerHTML = `${c.title}<span>${c.accent}</span>`;
    el.tip.textContent = s.id === 'correct' || s.id === 'outro' ? '' : c.tip ?? '';
    el.verdict.innerHTML = isBad
      ? `<span class="icon">✕</span><span>${T.avoid}</span>`
      : s.id === 'correct' ? `<span class="icon">✓</span><span>${T.good}</span>` : '';
    el.checks.innerHTML = s.id === 'correct'
      ? c.checks.map(x => `<li><span class="box">✓</span>${x}</li>`).join('') : '';
    el.muscles.innerHTML = s.id === 'correct'
      ? `<div class="row"><em>${T.works}</em>${spec.primary.map(g => `<b class="p">${name(g)}</b>`).join('')}</div>
         <div class="row"><em>${T.stabilize}</em>${spec.secondary.map(g => `<b>${name(g)}</b>`).join('')}</div>`
      : '';
    el.end.innerHTML = s.id === 'outro'
      ? `<div class="logo">${T.brand}</div><div class="big">${c.title}<span>${c.accent}</span></div><div class="sub">${c.tip}</div>` : '';
  }

  // with spec.checkAt, each check appears when the first rep reaches its step
  const checkCache = new Map();
  function checkTimes(s) {
    if (!spec.checkAt || s.id !== 'correct') return null;
    if (!checkCache.has(s)) {
      const n = T.correct.checks.length, at = Array(n).fill(null);
      for (let u = 0; u < s.dur; u += 0.02) { const i = spec.checkAt(phaseIn(s, u)); if (at[i] == null) at[i] = Math.max(0.6 + 0.35 * i, u); }
      checkCache.set(s, at.map((v, i) => v ?? 1.2 + i * 2.1));
    }
    return checkCache.get(s);
  }

  function animateText(s, u) {
    const inK = easeOut((u - 0.15) / 0.5);
    const outK = s.id === 'outro' ? 1 : 1 - smooth((u - (s.dur - 0.3)) / 0.3);
    const vis = Math.min(inK, outK);
    el.head.style.opacity = s.id !== 'outro' ? vis : 0;
    el.head.style.transform = `translateY(${(1 - inK) * 40}px)`;

    const footIn = easeOut((u - 0.45) / 0.5);
    el.foot.style.opacity = Math.min(footIn, outK);
    el.foot.style.transform = `translateY(${(1 - footIn) * 50}px)`;

    const at = checkTimes(s);
    [...el.checks.children].forEach((li, i) => {
      const k = easeOut((u - (at ? at[i] : 1.2 + i * 2.1)) / 0.45);
      li.style.opacity = 0.25 + 0.75 * k;
      li.style.transform = `translateX(${(1 - k) * 24}px)`;
      li.classList.toggle('on', k > 0.5);
    });
    // the step being performed right now (spec.checkAt: rep phase → check index)
    const now = s.id === 'correct' && spec.checkAt ? spec.checkAt(phaseIn(s, u)) : -1;
    [...el.checks.children].forEach((li, i) => li.classList.toggle('now', i === now && li.classList.contains('on')));
    const mk = easeOut((u - 9.6) / 0.6);
    el.muscles.style.opacity = mk;
    el.muscles.style.transform = `translateY(${(1 - mk) * 20}px)`;

    const ek = easeOut((u - 0.3) / 0.8);
    el.end.style.opacity = s.id === 'outro' ? ek : 0;
    el.dim.style.opacity = s.id === 'outro' ? ek * 0.82 : 0;
    el.end.style.transform = `scale(${0.94 + 0.06 * ek})`;

    const idx = steps.indexOf(s);
    progressBars.forEach((b, i) => {
      const k = i < idx ? 1 : i === idx ? clamp01(u / s.dur) : 0;
      b.style.transform = `scaleX(${k})`;
    });
    el.progress.style.opacity = s.id === 'intro' || s.id === 'outro' ? 0 : 1;
  }

  function highlights(s, u, depth, f) {
    const inK = smooth((u - 0.5) / 0.6) * (1 - smooth((u - (s.dur - 0.35)) / 0.35));
    const blink = 0.72 + 0.28 * Math.sin(u * Math.PI * 3);
    const out = {};
    for (const [g, kind] of Object.entries(s.hl)) {
      // a function: phase-driven activation → { color, amount, glow }
      if (typeof kind === 'function') { const r = kind({ depth, f, u, inK }); if (r) out[g] = { ...r, amount: r.amount * inK }; }
      else if (kind === 'bad') out[g] = { color: RED, amount: inK * blink, glow: 0.3 };
      else if (kind === 'bad-soft') out[g] = { color: RED, amount: inK * 0.45 * blink, glow: 0.15 };
      else if (kind === 'work') out[g] = { color: LIME, amount: inK * (0.55 + 0.45 * depth), glow: 0.12 + 0.3 * depth };
      else if (kind === 'stab') out[g] = { color: LIME, amount: inK * 0.38, glow: 0.05 };
    }
    return out;
  }

  const _tgt = new THREE.Vector3();
  function placeCamera(c) {
    const tgt = _tgt.copy(target).add(new THREE.Vector3(c.tx, c.ty, 0));
    camera.position.set(
      tgt.x + c.dist * Math.sin(c.az) * Math.cos(c.el),
      tgt.y + c.dist * Math.sin(c.el),
      tgt.z + c.dist * Math.cos(c.az) * Math.cos(c.el),
    );
    camera.lookAt(tgt);
  }

  function renderAt(t) {
    t = Math.min(Math.max(t, 0), DURATION - 1e-4);
    const s = sceneAt(t);
    const i = SCENES.indexOf(s);
    const u = t - s.start;

    const depth = depthIn(s, u);
    const f = phaseIn(s, u);
    const params = paramsIn(i, u);
    const { pose, meta } = spec.pose(params, depth, f);
    man.setPose(pose);
    man.setHighlights(highlights(s, u, depth, f));

    // camera: blend from the previous scene's final framing
    let c = camIn(s, u);
    const prev = SCENES[i - 1];
    if (prev) {
      const pc = camIn(prev, prev.dur);
      const k = smooth(u / 1.1);
      c = { az: lerp(pc.az, c.az, k), el: lerp(pc.el, c.el, k), dist: lerp(pc.dist, c.dist, k), tx: lerp(pc.tx, c.tx, k), ty: lerp(pc.ty, c.ty, k) };
    }
    placeCamera(c);

    const k = smooth((u - 0.6) / 0.5) * (1 - smooth((u - (s.dur - 0.35)) / 0.35));
    updateGuides({ pose, meta, params, depth, f, guides: s.guides ?? {}, k, camera });

    fillText(s);
    animateText(s, u);
    stage.renderer.render(scene, camera);
  }

  return { duration: DURATION, renderAt, scenes: SCENES };
}

# Exercise video (three.js)

Gender-neutral mannequin with anatomical muscle groups that can be highlighted,
plus a deterministic timeline rendered to MP4. Two interchangeable bodies share
the rig, poses and highlights:

- **MakeHuman** (default, `?body=mh`): the MakeHuman base mesh with a neutral,
  athletic shape and MakeHuman's own skin weights. All MakeHuman assets used here
  (base mesh, targets, skeleton, weights) are CC0 — see
  `assets/makehuman/LICENSE.ASSETS.md`. Rebake with
  `node mh/build-body.mjs [--muscle 1] [--lean 0] [--male 0.62] [--subdiv 1]`
  (`--lean=-0.3` = bulkier). `?relief=0.8` sets how much of the anatomy's muscle
  shapes is pressed into its smooth surface.
- **Procedural** (`?body=sdf`): our SDF-sculpted, more stylized body.

- `node server.mjs` → preview at `index.html?mode=pushup`, `?mode=squat` or `?mode=pullup` (scrub/jump
  scenes) and `index.html?mode=model` (base model viewer: orbit, poses incl. each squat
  mistake, toggle muscle groups).
- `node render.mjs [--exercise squat] [--body sdf] [--lang en] [--fps 60] [--w 1920 --h 1080]` →
  `out/<exercise>-<lang>[-sdf].mp4` (needs ffmpeg; uses the Playwright install from `apps/web`).
- Dev helpers: `node views.mjs <prefix> views.json` (several model views in one load),
  `node frames.mjs squat <prefix> 2 5.4 …` (video stills at given seconds),
  `node closeups.mjs pullup <prefix> shots.json` (video stills from custom cameras, no overlay).

## Structure
- `src/anatomy.js` — the base model's anatomy in the standing rest pose: base forms
  (trunk, limbs, knees with condyles/patella/tendon, head, hands with fingers) and the
  muscle bellies as SDF primitives, authored per segment as `(lateral, along, front)`;
  feet are laid out in floor-plane coordinates. `BUILD` (top of the file) sets how
  muscular the figure is; `JOINTS` sets each joint's skin-blend radius. Tune shapes here.
- `src/mh-body.js` + `mh/build-body.mjs` + `assets/` — the MakeHuman body: baking,
  proportions (`DIM` overrides so poses fit it), rest pose, weights, eyes, cavity shading.
- `src/sdf.js` — smooth-union field + surface-nets mesher (SDF normals, baked AO with a
  fine cavity term that darkens muscle separations).
- `src/mannequin.js` — `loadMannequin({ body })`: builds either body (MakeHuman ~0.2 s,
  SDF ~5 s), computes muscle weights from the anatomy's muscle primitives, and returns a `SkinnedMesh` with `setPose()` /
  `setHighlights({ group: { color, amount, glow } })`. Skinning: one bone per segment, a forearm
  twist bone, a clavicle bone per side (not posed → it rides the torso and aims at the shoulder),
  three bones per finger, and a helper bone per joint at half the rotation (keeps volume in deep knee/hip flexion);
  bones whose shapes touch share vertices, and the hip blends over a long band behind the
  joint so the glutes stretch into the hamstrings in a squat.
- `src/poses.js` — `standingPose()` (also the skinning rest pose),
  `pushupPose({ depth, sag, pike, flare, head })`,
  `squatPose({ depth, valgus, heels, lean, round })` and
  `pullupPose({ h, f, shrug, swing, partial, crane })` (bar height fitted to the body;
  scapula elevation/retraction via the clavicle bones; hands roll on the bar; `pose.grip`
  curls the fingers — MakeHuman body only). A new exercise = a new pose function
  returning joint points + anatomically consistent "front" vectors (for a limb, the side
  the joint points to — never parallel to the segment).
- `src/video.js` — shared "mistakes + correct form" engine: timeline, reps, camera
  blends, overlay text, highlights.
- `src/pushup-video.js`, `src/squat-video.js`, `src/pullup-video.js` — per-exercise specs: copy (es/en), scenes,
  camera, highlights and 3D guides.
- `src/stage.js` — renderer, lights, floor, dashed-line/ring guides.

// Renderer, lights, floor and small 3D guide helpers shared by every scene.

import * as THREE from 'three';

export function createStage(canvas, { width, height, pixelRatio = 1 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const bg = new THREE.Color(0x0c0a09);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 7, 15);

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 50);

  scene.add(new THREE.HemisphereLight(0xdfe6f0, 0x1a1714, 1.1));

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(1.8, 4.5, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -2; key.shadow.camera.right = 2;
  key.shadow.camera.top = 2; key.shadow.camera.bottom = -2;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 10;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  key.target.position.set(0.7, 0, 0);
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xe4f2dc, 1.0); // soft, barely-tinted rim
  rim.position.set(-2.5, 2.2, -3);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0x9fb4ff, 0.45);
  fill.position.set(-1, 1, 3.5);
  scene.add(fill);

  // floor: dark, with a soft radial falloff and a faint grid
  const floorTex = makeFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(6, 96),
    new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.95, map: floorTex, transparent: true }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.7, 0, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return { renderer, scene, camera, key, floor, resize };
}

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 1024);
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 1024 / 24) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A dashed 3D line made of small capsules, glowing (unlit) so it reads on dark bg.
export function createDashedLine(color, { dashes = 18, radius = 0.007 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false, fog: false });
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 10);
  const parts = [];
  for (let i = 0; i < dashes; i++) {
    const m = new THREE.Mesh(geo, mat);
    group.add(m); parts.push(m);
  }
  const _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function set(a, b) {
    _d.subVectors(b, a);
    const len = _d.length();
    _d.normalize();
    const step = len / dashes;
    parts.forEach((m, i) => {
      m.position.copy(a).addScaledVector(_d, step * (i + 0.5));
      m.scale.set(1, step * 0.55, 1);
      m.quaternion.setFromUnitVectors(_up, _d);
    });
  }
  function setOpacity(o) { mat.opacity = o; group.visible = o > 0.001; }
  return { group, set, setOpacity, material: mat };
}

// A small glowing ring marker (e.g. to flag the hips).
export function createRing(color, radius = 0.06) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 12, 64), mat);
  return { mesh: m, setOpacity(o) { mat.opacity = o; m.visible = o > 0.001; } };
}

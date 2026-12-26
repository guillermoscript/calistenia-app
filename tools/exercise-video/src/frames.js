// A segment frame is built from its joint (`from`), its distal joint (`to`)
// and an anatomical "front" hint: +Y = from→to, +Z = front (orthogonalised),
// +X = Y × Z. Rest and posed frames use the same rule, so bone deltas are
// consistent as long as pose generators give anatomically consistent fronts.
import * as THREE from 'three';

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

export function segmentBasis(from, to, front, out = {}) {
  _y.subVectors(to, from).normalize();
  _z.copy(front).addScaledVector(_y, -front.dot(_y));
  if (_z.lengthSq() < 1e-8) _z.set(0, 0, 1).addScaledVector(_y, -_y.z);
  _z.normalize();
  _x.crossVectors(_y, _z);
  out.o = (out.o ?? new THREE.Vector3()).copy(from);
  out.X = (out.X ?? new THREE.Vector3()).copy(_x);
  out.Y = (out.Y ?? new THREE.Vector3()).copy(_y);
  out.Z = (out.Z ?? new THREE.Vector3()).copy(_z);
  return out;
}

export function segmentMatrix(from, to, front, m = new THREE.Matrix4()) {
  const b = segmentBasis(from, to, front);
  m.makeBasis(b.X, b.Y, b.Z);
  m.setPosition(b.o);
  return m;
}

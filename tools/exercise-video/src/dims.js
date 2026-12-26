// Body proportions (metres) shared by the rig, the anatomy and the pose solvers.
// These defaults describe the procedural (SDF) body; a loaded body (MakeHuman)
// overrides them with setDims() before any pose is generated.
export const DIM = {
  shin: 0.43, thigh: 0.45, pelvis: 0.19, torso: 0.34, neck: 0.09, head: 0.23,
  upperArm: 0.29, forearm: 0.26, hand: 0.17, foot: 0.13,
  hipHalf: 0.09, shoulderHalf: 0.185, shoulderDrop: 0.035, shoulderFwd: 0,
  hipY: 0.985, kneeX: 0.095, ankleX: 0.1, ankleY: 0.105,
  footOff: [0.005, -0.085, 0.12], // ankle → ball of the foot, standing, left side
  toeOff: [0.003, -0.004, 0.055], // ball → toe tip
  neckTilt: 0, headTilt: 0,       // neutral forward tilt: neck vs torso, head vs neck (rad)
};

export function setDims(d) { Object.assign(DIM, d); }

import * as THREE from 'three';
import { addMesh, addOutline, ellipsoid, material, seededRandom } from '../lib/geometry';

export interface MonkeyModel {
  root: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  eyes: THREE.Group;
}

function furTuft(parent: THREE.Object3D, position: THREE.Vector3, direction: THREE.Vector3, size: number, fur: THREE.Material) {
  const tuft = addMesh(parent, new THREE.ConeGeometry(size * 0.32, size, 7), fur, position.toArray());
  tuft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  tuft.castShadow = true;
  return tuft;
}

function createEye(parent: THREE.Object3D, x: number, eyeWhite: THREE.Material, iris: THREE.Material, pupil: THREE.Material) {
  const eye = new THREE.Group();
  eye.position.set(x, 0.24, 0.82);
  parent.add(eye);
  ellipsoid(eye, eyeWhite, [0, 0, 0], [0.16, 0.18, 0.09], 0.02, 24);
  ellipsoid(eye, iris, [0.015, -0.005, 0.075], [0.09, 0.105, 0.035], 0, 20);
  ellipsoid(eye, pupil, [0.02, -0.005, 0.105], [0.045, 0.065, 0.018], 0, 16);
  ellipsoid(eye, new THREE.MeshBasicMaterial({ color: 0xffffff }), [-0.005, 0.04, 0.12], [0.025, 0.03, 0.01], 0, 12);
  return eye;
}

function createArm(
  parent: THREE.Object3D,
  side: -1 | 1,
  fur: THREE.Material,
  skin: THREE.Material,
) {
  const pivot = new THREE.Group();
  pivot.name = side < 0 ? 'left-arm-pivot' : 'right-arm-pivot';
  pivot.position.set(side * 0.98, 2.02, 0.12);
  parent.add(pivot);
  const upper = ellipsoid(pivot, fur, [side * 0.16, -0.42, 0.12], [0.31, 0.68, 0.3], 0.025, 28);
  upper.rotation.z = side * -0.2;
  const forearm = ellipsoid(pivot, fur, [side * 0.27, -1.0, 0.38], [0.25, 0.55, 0.24], 0.025, 28);
  forearm.rotation.x = -0.42;
  forearm.rotation.z = side * 0.12;
  ellipsoid(pivot, skin, [side * 0.3, -1.38, 0.62], [0.26, 0.18, 0.28], 0.02, 24);
  for (let i = 0; i < 4; i++) {
    const finger = ellipsoid(pivot, skin, [side * (0.16 + i * 0.09), -1.48, 0.77], [0.055, 0.13, 0.06], 0.01, 14);
    finger.rotation.x = -0.35;
  }
  return pivot;
}

function createBowl(parent: THREE.Object3D) {
  const bowl = new THREE.Group();
  bowl.name = 'fruit-bowl';
  bowl.position.set(0, 0.42, 1.62);
  parent.add(bowl);

  const paper = material(0xc9a06b, 0.88);
  const paperInner = material(0xe3c28f, 0.9);
  const rimMaterial = material(0xb9844f, 0.82);
  addMesh(bowl, new THREE.CylinderGeometry(0.72, 0.55, 0.48, 48, 1, true), paper, [0, 0.24, 0]);
  addMesh(bowl, new THREE.CircleGeometry(0.55, 48), paperInner, [0, 0.01, 0]).rotation.x = -Math.PI / 2;
  const rim = addMesh(bowl, new THREE.TorusGeometry(0.72, 0.045, 10, 56), rimMaterial, [0, 0.48, 0]);
  rim.rotation.x = Math.PI / 2;
  addOutline(rim, 0.02);

  const mango = material(0xf6b83f, 0.62);
  const mangoLight = material(0xffd166, 0.58);
  const dragon = material(0xe94f87, 0.55);
  const dragonWhite = material(0xfff2e8, 0.65);
  const grapeGreen = material(0x9fc65b, 0.52);
  const seed = material(0x2c2030, 0.7);

  const mangoPieces: [number, number, number, number][] = [
    [-0.34, 0.52, 0.18, 0.2], [-0.12, 0.58, 0.28, 0.22], [0.13, 0.55, 0.25, 0.21],
    [0.34, 0.5, 0.1, 0.18], [-0.25, 0.48, -0.12, 0.19], [0.06, 0.5, -0.14, 0.2],
  ];
  mangoPieces.forEach(([x, y, z, size], index) => {
    const piece = addMesh(bowl, new THREE.BoxGeometry(size * 1.5, size * 1.25, size * 1.35, 2, 2, 2), index % 2 ? mangoLight : mango, [x, y, z]);
    piece.rotation.set(index * 0.22, index * 0.47, index * 0.18);
    addOutline(piece, 0.025);
  });

  for (let i = 0; i < 3; i++) {
    const slice = new THREE.Group();
    slice.position.set(-0.38 + i * 0.17, 0.66 - i * 0.03, -0.2 + i * 0.08);
    slice.rotation.set(0.2, i * 0.4, -0.25 + i * 0.18);
    bowl.add(slice);
    addMesh(slice, new THREE.CylinderGeometry(0.17, 0.17, 0.055, 28), dragon, [0, 0, 0]);
    addMesh(slice, new THREE.CylinderGeometry(0.135, 0.135, 0.06, 28), dragonWhite, [0, 0.005, 0]);
    for (let s = 0; s < 9; s++) {
      const angle = (s / 9) * Math.PI * 2;
      ellipsoid(slice, seed, [Math.cos(angle) * 0.085, 0.038, Math.sin(angle) * 0.085], [0.012, 0.008, 0.012], 0, 8);
    }
  }

  const grapes: [number, number, number][] = [
    [0.3, 0.58, -0.18], [0.43, 0.55, -0.08], [0.35, 0.68, -0.06], [0.48, 0.65, -0.2],
    [0.26, 0.68, -0.24], [0.42, 0.73, -0.12], [0.33, 0.76, -0.16],
  ];
  grapes.forEach(([x, y, z], index) => {
    ellipsoid(bowl, index % 3 ? grapeGreen : material(0x7aa84b, 0.55), [x, y, z], [0.09, 0.1, 0.09], 0.015, 16);
  });
  return bowl;
}

export function createMonkeyModel(): MonkeyModel {
  const root = new THREE.Group();
  root.name = 'monkey-model';
  root.position.set(0, 0.02, 0);
  root.rotation.y = -0.04;

  const fur = material(0x6f5545, 0.96);
  const furDark = material(0x4d3b34, 0.98);
  const furLight = material(0x9a7b62, 0.95);
  const belly = material(0xc9ae8b, 0.98);
  const face = material(0xc98f80, 0.9);
  const muzzle = material(0xddb09b, 0.92);
  const skin = material(0x8e6658, 0.94);
  const eyeWhite = material(0xf7efe2, 0.35);
  const iris = material(0x5a3828, 0.3);
  const pupil = material(0x171219, 0.22);

  const body = ellipsoid(root, fur, [0, 1.55, 0], [1.22, 1.42, 0.92], 0.025, 52);
  body.name = 'body';
  ellipsoid(root, belly, [0, 1.48, 0.76], [0.83, 1.02, 0.24], 0, 40);

  const headPivot = new THREE.Group();
  headPivot.name = 'head-pivot';
  headPivot.position.set(0, 2.92, 0.04);
  root.add(headPivot);
  ellipsoid(headPivot, fur, [0, 0.05, 0], [0.9, 0.84, 0.74], 0.025, 48);
  ellipsoid(headPivot, face, [0, -0.02, 0.61], [0.66, 0.62, 0.2], 0.018, 40);
  ellipsoid(headPivot, muzzle, [0, -0.25, 0.77], [0.44, 0.3, 0.16], 0.015, 32);

  for (const side of [-1, 1] as const) {
    ellipsoid(headPivot, furDark, [side * 0.83, 0.02, 0.03], [0.23, 0.29, 0.16], 0.02, 24);
    ellipsoid(headPivot, face, [side * 0.84, 0.02, 0.12], [0.14, 0.19, 0.07], 0, 20);
  }

  const eyes = new THREE.Group();
  eyes.name = 'eyes';
  headPivot.add(eyes);
  createEye(eyes, -0.25, eyeWhite, iris, pupil);
  createEye(eyes, 0.25, eyeWhite, iris, pupil);

  for (const side of [-1, 1] as const) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.1, 0.34, 0.79),
      new THREE.Vector3(side * 0.25, 0.39, 0.8),
      new THREE.Vector3(side * 0.4, 0.33, 0.75),
    ]);
    addMesh(eyes, new THREE.TubeGeometry(browCurve, 16, 0.035, 8, false), furDark);
  }

  ellipsoid(headPivot, skin, [0, -0.13, 0.94], [0.14, 0.1, 0.08], 0.015, 20);
  ellipsoid(headPivot, pupil, [-0.045, -0.12, 1.01], [0.025, 0.018, 0.01], 0, 10);
  ellipsoid(headPivot, pupil, [0.045, -0.12, 1.01], [0.025, 0.018, 0.01], 0, 10);
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, -0.36, 0.9),
    new THREE.Vector3(0, -0.41, 0.94),
    new THREE.Vector3(0.2, -0.36, 0.9),
  ]);
  addMesh(headPivot, new THREE.TubeGeometry(mouthCurve, 20, 0.018, 8, false), furDark);

  const leftArmPivot = createArm(root, -1, fur, skin);
  const rightArmPivot = createArm(root, 1, fur, skin);
  rightArmPivot.rotation.x = -0.12;

  for (const side of [-1, 1] as const) {
    const thigh = ellipsoid(root, fur, [side * 0.66, 0.48, 0.08], [0.43, 0.5, 0.45], 0.025, 28);
    thigh.rotation.z = side * 0.16;
    ellipsoid(root, skin, [side * 0.72, 0.16, 0.42], [0.36, 0.16, 0.5], 0.02, 28);
    for (let i = 0; i < 4; i++) {
      ellipsoid(root, skin, [side * (0.52 + i * 0.13), 0.13, 0.79], [0.07, 0.07, 0.16], 0.01, 14);
    }
  }

  const random = seededRandom(73);
  for (let i = 0; i < 46; i++) {
    const angle = random() * Math.PI * 2;
    const y = random() * 1.9 - 0.55;
    const radial = Math.sqrt(Math.max(0.1, 1 - Math.min(0.96, (y / 1.42) ** 2)));
    const position = new THREE.Vector3(Math.cos(angle) * radial * 1.23, y + 1.55, Math.sin(angle) * radial * 0.93);
    if (position.z > 0.55 && Math.abs(position.x) < 0.82) continue;
    const direction = new THREE.Vector3(position.x / 1.23, (position.y - 1.55) / 1.42, position.z / 0.93).normalize();
    furTuft(root, position, direction, 0.16 + random() * 0.13, i % 3 ? fur : furLight);
  }
  for (let i = 0; i < 20; i++) {
    const angle = random() * Math.PI * 2;
    const position = new THREE.Vector3(Math.cos(angle) * 0.88, 0.1 + Math.sin(angle) * 0.78, -0.02);
    const direction = new THREE.Vector3(position.x, position.y - 0.05, -0.1).normalize();
    furTuft(headPivot, position, direction, 0.14 + random() * 0.1, i % 4 ? fur : furLight);
  }

  createBowl(root);
  root.userData.animationReady = true;
  root.userData.sockets = ['head', 'left-arm', 'right-arm', 'eyes', 'fruit-bowl'];
  return { root, headPivot, leftArmPivot, rightArmPivot, eyes };
}

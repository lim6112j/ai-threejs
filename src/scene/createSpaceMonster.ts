import * as THREE from 'three';
import { addMesh, addOutline, ellipsoid, material, palette, seededRandom, taperedTube } from '../lib/geometry';

export interface SpaceMonster {
  root: THREE.Group;
  tentacles: THREE.Group[];
  eyePivot: THREE.Group;
  ufoBeam?: THREE.Mesh;
}

function createHorn(parent: THREE.Object3D, side: -1 | 1, skin: THREE.Material, cream: THREE.Material, stripe: THREE.Material) {
  const horn = new THREE.Group();
  horn.name = side < 0 ? 'horn-left' : 'horn-right';
  horn.position.set(side * 0.74, 3.12, -0.02);
  horn.rotation.z = side * -0.34;
  horn.rotation.x = -0.13;
  horn.scale.setScalar(1.08);
  parent.add(horn);

  const points = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.1, 0.36, 0),
    new THREE.Vector3(side * 0.24, 0.72, -0.03),
    new THREE.Vector3(side * 0.31, 1.02, -0.08),
  ];
  const curve = new THREE.CatmullRomCurve3(points);
  const segments = 7;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const start = curve.getPointAt(t0);
    const end = curve.getPointAt(t1);
    const direction = end.clone().sub(start);
    const r0 = THREE.MathUtils.lerp(0.22, 0.012, t0);
    const r1 = THREE.MathUtils.lerp(0.22, 0.012, t1);
    const segment = addMesh(
      horn,
      new THREE.CylinderGeometry(r1, r0, direction.length() + 0.012, 20),
      i % 2 === 0 ? cream : stripe,
      start.clone().add(end).multiplyScalar(0.5).toArray(),
    );
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    if (i === 0) addOutline(segment, 0.035);
  }
  ellipsoid(horn, skin, [0, 0.02, 0], [0.25, 0.13, 0.25], 0.02, 24);
  return horn;
}

function createTentacle(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  index: number,
  skin: THREE.Material,
  spot: THREE.Material,
  sucker: THREE.Material,
) {
  const pivot = new THREE.Group();
  pivot.name = `tentacle-pivot-${index + 1}`;
  pivot.position.copy(points[0]);
  parent.add(pivot);
  const localPoints = points.map((point) => point.clone().sub(points[0]));
  const curve = new THREE.CatmullRomCurve3(localPoints);
  const tentacle = addMesh(pivot, taperedTube(curve, 54, 12, 0.27, 0.055), skin);
  addOutline(tentacle, 0.035);

  for (let i = 1; i <= 7; i++) {
    const t = 0.12 + i * 0.095;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const front = new THREE.Vector3(0, 0, 1);
    const across = new THREE.Vector3().crossVectors(tangent, front).normalize();
    if (across.lengthSq() < 0.1) across.set(1, 0, 0);
    const underside = new THREE.Vector3().crossVectors(across, tangent).normalize();
    const radius = THREE.MathUtils.lerp(0.27, 0.055, Math.pow(t, 0.8));
    for (const row of [-1, 1]) {
      const suckerPosition = point.clone()
        .addScaledVector(across, row * radius * 0.62)
        .addScaledVector(underside, radius * 0.72);
      const cup = addMesh(
        pivot,
        new THREE.TorusGeometry(radius * 0.28, radius * 0.09, 8, 16),
        sucker,
        suckerPosition.toArray(),
      );
      cup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), underside);
    }
  }

  const tip = curve.getPointAt(1);
  ellipsoid(pivot, skin, tip.toArray(), [0.065, 0.065, 0.065], 0.02, 16);
  for (const t of [0.23, 0.48, 0.7]) {
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const normal = new THREE.Vector3(0, 0, 1).cross(tangent).normalize();
    const mark = ellipsoid(pivot, spot, point.clone().addScaledVector(normal, 0.19).toArray(), [0.09, 0.12, 0.035], 0, 16);
    mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  }
  return pivot;
}

export function createSpaceMonster(): SpaceMonster {
  const root = new THREE.Group();
  root.name = 'space-monster';
  root.position.set(-1.05, 0.08, 0.25);
  root.rotation.y = 0.08;

  const skin = material(palette.skin, 0.78);
  const skinLight = material(palette.skinLight, 0.8);
  const spot = material(palette.spot, 0.84);
  const cream = material(0xf3dfb5, 0.7);
  const stripe = material(0x735b91, 0.76);
  const tooth = material(palette.tooth, 0.5);
  const mouthMaterial = material(palette.mouth, 0.95);
  const tongueMaterial = material(palette.tongue, 0.68);
  const eyeWhite = material(palette.eye, 0.25);
  const pupilMaterial = material(palette.pupil, 0.2);
  const suckerMaterial = material(0xd8c8ef, 0.7);

  const body = ellipsoid(root, skin, [0, 2.02, 0], [1.4, 1.6, 1.12], 0.025, 56);
  body.name = 'body';

  // Soft belly patch gives the face a readable focal plane.
  ellipsoid(root, skinLight, [0.03, 1.57, 0.91], [1.08, 1.08, 0.25], 0, 40);

  // Mouth: a recessed dark volume inside a raised lip ring.
  const mouth = new THREE.Group();
  mouth.name = 'mouth';
  mouth.position.set(0.02, 1.67, 1.04);
  mouth.rotation.x = -0.06;
  root.add(mouth);
  ellipsoid(mouth, mouthMaterial, [0, -0.03, 0], [0.91, 0.98, 0.19], 0, 44);
  const lip = addMesh(mouth, new THREE.TorusGeometry(0.87, 0.095, 14, 64), skinLight, [0, 0, 0.08], [1, 1.14, 1]);
  addOutline(lip, 0.03);
  ellipsoid(mouth, tongueMaterial, [0, -0.58, 0.15], [0.52, 0.3, 0.11], 0, 28);

  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.225;
    const arch = Math.abs(i - 3) * 0.035;
    const upper = addMesh(mouth, new THREE.ConeGeometry(0.105, 0.33 + (i % 2) * 0.06, 12), tooth, [x, 0.72 - arch, 0.2]);
    upper.rotation.z = Math.PI + x * -0.13;
    addOutline(upper, 0.025);
    if (i > 0 && i < 6) {
      const lower = addMesh(mouth, new THREE.ConeGeometry(0.09, 0.25, 12), tooth, [x * 0.92, -0.78 + arch, 0.2]);
      lower.rotation.z = x * 0.1;
    }
  }

  const eyePivot = new THREE.Group();
  eyePivot.name = 'eye-pivot';
  eyePivot.position.set(0.36, 2.78, 0.95);
  eyePivot.rotation.y = 0.08;
  root.add(eyePivot);
  ellipsoid(eyePivot, eyeWhite, [0, 0, 0], [0.59, 0.69, 0.32], 0.035, 44);
  ellipsoid(eyePivot, pupilMaterial, [0.075, -0.025, 0.285], [0.255, 0.34, 0.105], 0.015, 32);
  ellipsoid(eyePivot, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.005, 0.095, 0.38], [0.085, 0.105, 0.025], 0, 20);

  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.33, 0.54, 0.1),
    new THREE.Vector3(0.03, 0.73, 0.13),
    new THREE.Vector3(0.42, 0.57, 0.07),
  ]);
  const brow = addMesh(eyePivot, new THREE.TubeGeometry(browCurve, 24, 0.075, 10, false), skin);
  addOutline(brow, 0.035);

  createHorn(root, -1, skin, cream, stripe);
  createHorn(root, 1, skin, cream, stripe);

  // Spots follow the ellipsoid surface rather than floating on a flat plane.
  const random = seededRandom(41);
  for (let i = 0; i < 25; i++) {
    const theta = random() * Math.PI * 2;
    const y = random() * 1.55 - 0.72;
    const radial = Math.sqrt(Math.max(0.05, 1 - Math.min(0.98, (y / 1.6) ** 2)));
    const x = Math.cos(theta) * radial * 1.405;
    const z = Math.sin(theta) * radial * 1.125;
    if (z > 0.45 && y < 0.55 && y > -1.25) continue;
    if (x > -0.15 && x < 0.95 && y > 0.62) continue;
    const normal = new THREE.Vector3(x / (1.4 ** 2), y / (1.6 ** 2), z / (1.12 ** 2)).normalize();
    const size = 0.075 + random() * 0.095;
    const mark = ellipsoid(root, spot, [x, y + 2.02, z], [size, size * (0.8 + random() * 0.55), 0.028], 0, 18);
    mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  }

  const tentaclePaths = [
    [new THREE.Vector3(-1.05, 1.12, 0.25), new THREE.Vector3(-1.8, 0.72, 0.48), new THREE.Vector3(-2.55, 0.35, 0.95), new THREE.Vector3(-3.1, 0.35, 1.5), new THREE.Vector3(-3.38, 0.72, 1.35)],
    [new THREE.Vector3(-0.65, 0.95, 0.65), new THREE.Vector3(-1.15, 0.38, 1.15), new THREE.Vector3(-1.5, 0.2, 1.95), new THREE.Vector3(-2.25, 0.3, 2.12), new THREE.Vector3(-2.55, 0.62, 1.78)],
    [new THREE.Vector3(0.62, 0.97, 0.62), new THREE.Vector3(1.05, 0.4, 1.2), new THREE.Vector3(1.28, 0.2, 2.05), new THREE.Vector3(0.78, 0.22, 2.48), new THREE.Vector3(0.42, 0.5, 2.24)],
    [new THREE.Vector3(1.08, 1.17, 0.15), new THREE.Vector3(1.85, 0.68, 0.52), new THREE.Vector3(2.52, 0.3, 1.08), new THREE.Vector3(2.98, 0.3, 1.52), new THREE.Vector3(3.12, 0.65, 1.27)],
    [new THREE.Vector3(-0.95, 1.05, -0.48), new THREE.Vector3(-1.65, 0.46, -0.9), new THREE.Vector3(-2.38, 0.22, -0.72), new THREE.Vector3(-2.82, 0.28, -0.12), new THREE.Vector3(-2.66, 0.62, 0.12)],
    [new THREE.Vector3(0.88, 1.02, -0.5), new THREE.Vector3(1.58, 0.44, -0.98), new THREE.Vector3(2.25, 0.22, -0.76), new THREE.Vector3(2.7, 0.3, -0.18), new THREE.Vector3(2.48, 0.64, 0.04)],
  ];
  const tentacles = tentaclePaths.map((path, index) => createTentacle(root, path, index, skin, spot, suckerMaterial));

  root.userData.animationReady = true;
  root.userData.sockets = ['eye', 'mouth', 'horn-left', 'horn-right', 'tentacle-1', 'tentacle-2', 'tentacle-3', 'tentacle-4', 'tentacle-5', 'tentacle-6'];
  return { root, tentacles, eyePivot };
}

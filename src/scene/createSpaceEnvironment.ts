import * as THREE from 'three';
import { addMesh, addOutline, ellipsoid, makeStarShape, material, palette, seededRandom } from '../lib/geometry';

export interface SpaceEnvironment {
  root: THREE.Group;
  ufo: THREE.Group;
  planets: THREE.Group[];
  stars: THREE.Mesh[];
}

function createCrater(parent: THREE.Object3D, x: number, z: number, radius: number) {
  const group = new THREE.Group();
  group.position.set(x, 0.025, z);
  parent.add(group);
  const dark = addMesh(
    group,
    new THREE.CircleGeometry(radius * 0.78, 36),
    new THREE.MeshStandardMaterial({ color: palette.moonDark, roughness: 1 }),
    [0, 0.002, 0],
  );
  dark.rotation.x = -Math.PI / 2;
  const rim = addMesh(
    group,
    new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 10, 40),
    material(0xa4a6c4, 0.96),
    [0, 0.025, 0],
    [1, 1, 0.6],
  );
  rim.rotation.x = -Math.PI / 2;
  const inner = addMesh(
    group,
    new THREE.TorusGeometry(radius * 0.55, radius * 0.055, 8, 32),
    material(0x6e7295, 1),
    [0, 0.012, 0],
  );
  inner.rotation.x = -Math.PI / 2;
}

function createPlanet(color: number, radius: number, ringed = false) {
  const group = new THREE.Group();
  const bodyMaterial = material(color, 0.82);
  ellipsoid(group, bodyMaterial, [0, 0, 0], [radius, radius, radius], 0.018, 36);
  const bandMaterial = material(new THREE.Color(color).offsetHSL(0.02, -0.05, 0.1).getHex(), 0.9);
  for (let i = -1; i <= 1; i++) {
    const band = addMesh(group, new THREE.TorusGeometry(radius * 0.97, radius * 0.045, 8, 48), bandMaterial, [0, i * radius * 0.35, 0], [1, 1, 0.98]);
    band.rotation.x = Math.PI / 2;
  }
  if (ringed) {
    const ring = addMesh(
      group,
      new THREE.RingGeometry(radius * 1.35, radius * 1.95, 80),
      new THREE.MeshStandardMaterial({ color: 0xe5c99d, roughness: 0.8, side: THREE.DoubleSide }),
    );
    ring.rotation.x = Math.PI / 2.45;
    ring.rotation.y = 0.18;
    addOutline(ring, 0.012);
    const ringLine = addMesh(
      group,
      new THREE.RingGeometry(radius * 1.62, radius * 1.68, 80),
      new THREE.MeshStandardMaterial({ color: 0x9d83a8, roughness: 0.9, side: THREE.DoubleSide }),
    );
    ringLine.rotation.copy(ring.rotation);
  }
  return group;
}

function createUfo() {
  const group = new THREE.Group();
  group.name = 'ufo';
  const metal = material(0xb9c7df, 0.32, 0.62);
  const darkMetal = material(0x59617e, 0.4, 0.5);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x81d8dd,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
    clearcoat: 1,
  });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffdc83 });

  ellipsoid(group, metal, [0, 0, 0], [0.72, 0.16, 0.72], 0.025, 36);
  ellipsoid(group, glass, [0, 0.18, 0], [0.39, 0.31, 0.39], 0.02, 32);
  addMesh(group, new THREE.TorusGeometry(0.61, 0.055, 10, 48), darkMetal, [0, -0.03, 0]).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    ellipsoid(group, glow, [Math.cos(angle) * 0.56, -0.1, Math.sin(angle) * 0.56], [0.055, 0.045, 0.055], 0, 14);
  }
  for (const [x, z] of [[-0.42, -0.3], [0.42, -0.3], [0, 0.48]]) {
    const leg = addMesh(group, new THREE.CylinderGeometry(0.025, 0.035, 0.46, 10), darkMetal, [x, -0.35, z]);
    leg.rotation.z = x * -0.18;
    ellipsoid(group, metal, [x * 1.05, -0.59, z * 1.05], [0.12, 0.045, 0.12], 0.015, 18);
  }
  return group;
}

export function createSpaceEnvironment(): SpaceEnvironment {
  const root = new THREE.Group();
  root.name = 'lunar-environment';

  const terrainGeometry = new THREE.CircleGeometry(7.6, 120);
  terrainGeometry.rotateX(-Math.PI / 2);
  const position = terrainGeometry.attributes.position;
  const random = seededRandom(117);
  for (let i = 1; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const edgeFade = Math.max(0, 1 - Math.hypot(x, z) / 7.6);
    const height = (Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.045 + (random() - 0.5) * 0.055) * edgeFade;
    position.setY(i, height - 0.06);
  }
  terrainGeometry.computeVertexNormals();
  const terrain = addMesh(root, terrainGeometry, new THREE.MeshStandardMaterial({ color: palette.moon, roughness: 1, flatShading: true }));
  terrain.receiveShadow = true;

  const craterData: [number, number, number][] = [
    [-4.8, 1.8, 0.78], [-3.9, -2.4, 0.58], [0.5, 3.55, 0.9], [2.65, 2.9, 0.5],
    [4.5, 0.8, 0.75], [2.8, -3.3, 0.48], [-1.8, -4.4, 0.65], [5.6, -1.9, 0.4],
  ];
  craterData.forEach(([x, z, radius]) => createCrater(root, x, z, radius));

  for (let i = 0; i < 26; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 3.6 + random() * 3.5;
    const size = 0.06 + random() * 0.16;
    const rock = addMesh(
      root,
      new THREE.DodecahedronGeometry(size, 0),
      material(i % 2 ? 0x737797 : 0xa2a4bf, 1),
      [Math.cos(angle) * distance, size * 0.22, Math.sin(angle) * distance],
      [1.4, 0.6, 1],
    );
    rock.rotation.set(random() * 2, random() * 2, random() * 2);
  }

  const planets: THREE.Group[] = [];
  const ringedPlanet = createPlanet(0xd7a36f, 0.72, true);
  ringedPlanet.position.set(4.2, 4.05, -3.9);
  ringedPlanet.rotation.z = -0.18;
  root.add(ringedPlanet);
  planets.push(ringedPlanet);

  const bluePlanet = createPlanet(0x7d9bc7, 0.4);
  bluePlanet.position.set(-4.8, 4.2, -2.8);
  root.add(bluePlanet);
  planets.push(bluePlanet);

  const peachPlanet = createPlanet(0xd89687, 0.29);
  peachPlanet.position.set(-1.7, 5.15, -4.7);
  root.add(peachPlanet);
  planets.push(peachPlanet);

  const tinyPlanet = createPlanet(0x9b87bd, 0.16);
  tinyPlanet.position.set(5.4, 2.7, -1.8);
  root.add(tinyPlanet);
  planets.push(tinyPlanet);

  const ufo = createUfo();
  ufo.position.set(3.15, 1.45, -1.1);
  ufo.rotation.y = -0.35;
  ufo.scale.setScalar(0.9);
  root.add(ufo);

  const beam = addMesh(
    ufo,
    new THREE.ConeGeometry(0.58, 1.1, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe5a3, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }),
    [0, -1.02, 0],
  );
  beam.name = 'tractor-beam';

  const stars: THREE.Mesh[] = [];
  const starMaterial = new THREE.MeshBasicMaterial({ color: 0xffe8b5, side: THREE.DoubleSide });
  const starPositions: [number, number, number, number][] = [
    [-5.7, 5.8, -4, 0.16], [-3.5, 6.6, -5, 0.12], [-0.7, 6.9, -5.5, 0.1],
    [1.1, 5.8, -4.8, 0.14], [3.1, 6.5, -5.2, 0.11], [5.9, 5.2, -3.7, 0.17],
    [-6.2, 3.4, -3.3, 0.1], [6.2, 3.8, -3.1, 0.1], [-4.2, 2.9, -3.9, 0.08],
    [2.1, 4.7, -5.1, 0.08], [0.1, 4.8, -5.4, 0.07], [5.2, 6.2, -5.8, 0.08],
  ];
  starPositions.forEach(([x, y, z, size]) => {
    const star = addMesh(root, new THREE.ShapeGeometry(makeStarShape(size, size * 0.42)), starMaterial, [x, y, z]);
    star.castShadow = false;
    stars.push(star);
  });

  return { root, ufo, planets, stars };
}

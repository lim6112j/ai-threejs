import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addMesh, ellipsoid, material, seededRandom } from '../lib/geometry';

export interface MonkeyEnvironment {
  root: THREE.Group;
  foliage: THREE.Group[];
}

function createLeaf(parent: THREE.Object3D, position: THREE.Vector3, scale: THREE.Vector3, rotation: THREE.Euler, leafMaterial: THREE.Material) {
  const leaf = addMesh(parent, new THREE.SphereGeometry(1, 18, 12), leafMaterial, position.toArray(), scale.toArray());
  leaf.rotation.copy(rotation);
  return leaf;
}

function createPlant(x: number, z: number, size: number, leaves: THREE.Material[], stemMaterial: THREE.Material) {
  const plant = new THREE.Group();
  plant.position.set(x, 0, z);
  const stem = addMesh(plant, new THREE.CylinderGeometry(0.018 * size, 0.025 * size, 0.7 * size, 8), stemMaterial, [0, 0.35 * size, 0]);
  stem.rotation.z = 0.08;
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const height = (0.18 + (i % 3) * 0.16) * size;
    const leaf = createLeaf(
      plant,
      new THREE.Vector3(Math.cos(angle) * 0.18 * size, height, Math.sin(angle) * 0.18 * size),
      new THREE.Vector3(0.12 * size, 0.025 * size, 0.055 * size),
      new THREE.Euler(Math.sin(angle) * 0.4, -angle, Math.cos(angle) * 0.45),
      leaves[i % leaves.length],
    );
    leaf.castShadow = true;
  }
  return plant;
}

export function createMonkeyEnvironment(): MonkeyEnvironment {
  const root = new THREE.Group();
  root.name = 'monkey-environment';
  const random = seededRandom(203);

  const earth = material(0x5f6650, 1);
  const stoneMaterials = [0x999b91, 0x8b8e86, 0xa7a79b, 0x92958c].map((color) => material(color, 0.98));
  const stoneEdge = material(0x6f726b, 1);
  const metal = material(0x9ba4aa, 0.38, 0.72);
  const metalDark = material(0x5f686d, 0.5, 0.6);
  const leafMaterials = [0x3f6b45, 0x557c4e, 0x6d8b56, 0x345a3d].map((color) => material(color, 0.92));
  const stemMaterial = material(0x49613c, 0.95);

  const ground = addMesh(root, new THREE.PlaneGeometry(30, 30), earth, [0, -0.12, 0]);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  // Irregular stone path under and around the monkey.
  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 5; column++) {
      const width = 1.35 + random() * 0.25;
      const depth = 1.05 + random() * 0.2;
      const slab = addMesh(
        root,
        new RoundedBoxGeometry(width, 0.14, depth, 2, 0.06),
        stoneMaterials[(row + column) % stoneMaterials.length],
        [(column - 2) * 1.48 + (row % 2) * 0.18, -0.045 + random() * 0.012, (row - 2) * 1.18],
      );
      slab.rotation.y = (random() - 0.5) * 0.035;
      slab.receiveShadow = true;
    }
  }

  // Dark joints make the paving read as separate stones.
  for (let i = 0; i < 18; i++) {
    const crack = addMesh(
      root,
      new THREE.BoxGeometry(0.015, 0.006, 0.18 + random() * 0.3),
      stoneEdge,
      [(random() - 0.5) * 7.2, 0.035, (random() - 0.5) * 7.4],
    );
    crack.rotation.y = random() * Math.PI;
  }

  const guardrail = new THREE.Group();
  guardrail.name = 'guardrail';
  guardrail.position.set(0, 0, -1.75);
  guardrail.rotation.y = -0.08;
  root.add(guardrail);
  addMesh(guardrail, new RoundedBoxGeometry(9.4, 0.24, 0.2, 3, 0.06), metal, [0, 1.48, 0]);
  addMesh(guardrail, new RoundedBoxGeometry(9.4, 0.1, 0.12, 2, 0.03), metalDark, [0, 1.19, 0.02]);
  addMesh(guardrail, new RoundedBoxGeometry(9.1, 0.025, 0.205, 2, 0.01), material(0xd4dadd, 0.25, 0.8), [0, 1.57, 0]);
  for (const x of [-4.1, -1.4, 1.4, 4.1]) {
    addMesh(guardrail, new RoundedBoxGeometry(0.16, 1.55, 0.18, 2, 0.035), metalDark, [x, 0.72, 0]);
    addMesh(guardrail, new RoundedBoxGeometry(0.34, 0.08, 0.34, 2, 0.025), metal, [x, 0.02, 0]);
  }

  const foliage: THREE.Group[] = [];
  // Background shrub masses.
  for (let i = 0; i < 22; i++) {
    const x = (random() - 0.5) * 13;
    const z = -3.4 - random() * 3.2;
    const size = 0.45 + random() * 0.85;
    const bush = ellipsoid(
      root,
      leafMaterials[i % leafMaterials.length],
      [x, size * 0.45 - 0.05, z],
      [size * 1.2, size * 0.7, size],
      0,
      20,
    );
    bush.castShadow = true;
  }

  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? -1 : 1;
    const plant = createPlant(side * (2.4 + random() * 3.6), -0.8 - random() * 3.5, 0.7 + random() * 0.9, leafMaterials, stemMaterial);
    root.add(plant);
    foliage.push(plant);
  }

  // Small clover-like plant beside the bowl, matching the reference foreground.
  const foregroundPlant = new THREE.Group();
  foregroundPlant.position.set(1.35, 0.04, 1.72);
  root.add(foregroundPlant);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = createLeaf(
      foregroundPlant,
      new THREE.Vector3(Math.cos(angle) * 0.09, 0.025, Math.sin(angle) * 0.09),
      new THREE.Vector3(0.1, 0.018, 0.055),
      new THREE.Euler(0, -angle, 0),
      leafMaterials[2],
    );
    leaf.castShadow = true;
  }
  ellipsoid(foregroundPlant, leafMaterials[1], [0, 0.04, 0], [0.05, 0.035, 0.05], 0, 12);

  // Scattered leaves and pebbles.
  for (let i = 0; i < 28; i++) {
    const x = (random() - 0.5) * 10;
    const z = (random() - 0.5) * 8;
    if (Math.abs(x) < 1.7 && z > -0.8 && z < 2.5) continue;
    createLeaf(
      root,
      new THREE.Vector3(x, 0.045, z),
      new THREE.Vector3(0.09 + random() * 0.08, 0.015, 0.045),
      new THREE.Euler(0, random() * Math.PI, 0),
      leafMaterials[i % leafMaterials.length],
    );
  }
  for (let i = 0; i < 16; i++) {
    const pebble = addMesh(
      root,
      new THREE.DodecahedronGeometry(0.04 + random() * 0.06, 0),
      stoneMaterials[i % stoneMaterials.length],
      [(random() - 0.5) * 9, 0.04, (random() - 0.5) * 7],
      [1.3, 0.55, 1],
    );
    pebble.rotation.y = random() * Math.PI;
  }

  return { root, foliage };
}

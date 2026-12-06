import * as THREE from 'three';

export const palette = {
  ink: 0x211b35,
  skin: 0x9b8bd4,
  skinLight: 0xb6a8e8,
  spot: 0x665394,
  mouth: 0x2a1739,
  tongue: 0xe9799b,
  tooth: 0xfff6dc,
  eye: 0xfffdf4,
  pupil: 0x241d35,
  moon: 0x8e91b5,
  moonDark: 0x555977,
  metal: 0xb8c5df,
  accent: 0xffcc73,
};

export function material(color: number, roughness = 0.72, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  meshMaterial: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
) {
  const mesh = new THREE.Mesh(geometry, meshMaterial);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addOutline(mesh: THREE.Mesh, thickness = 0.025) {
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: palette.ink, side: THREE.BackSide }),
  );
  outline.scale.setScalar(1 + thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

export function ellipsoid(
  parent: THREE.Object3D,
  meshMaterial: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number],
  outline = 0.025,
  segments = 40,
) {
  const mesh = addMesh(parent, new THREE.SphereGeometry(1, segments, Math.round(segments * 0.7)), meshMaterial, position, scale);
  if (outline) addOutline(mesh, outline);
  return mesh;
}

export function taperedTube(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  startRadius: number,
  endRadius: number,
) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, point);
    const radius = THREE.MathUtils.lerp(startRadius, endRadius, Math.pow(t, 0.8));
    for (let j = 0; j <= radialSegments; j++) {
      const angle = (j / radialSegments) * Math.PI * 2;
      normal.copy(frames.normals[i]).multiplyScalar(Math.cos(angle));
      normal.addScaledVector(frames.binormals[i], Math.sin(angle)).normalize();
      positions.push(point.x + radius * normal.x, point.y + radius * normal.y, point.z + radius * normal.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = a + radialSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function makeStarShape(outerRadius: number, innerRadius: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

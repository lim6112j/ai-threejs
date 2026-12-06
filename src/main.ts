import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSpaceMonster } from './scene/createSpaceMonster';
import { createSpaceEnvironment } from './scene/createSpaceEnvironment';
import { createMonkeyModel } from './scene/createMonkey';
import { createMonkeyEnvironment } from './scene/createMonkeyEnvironment';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const loading = document.querySelector<HTMLDivElement>('#loading');
const errorPanel = document.querySelector<HTMLDivElement>('#error');
if (!canvas || !loading || !errorPanel) throw new Error('Viewer elements are missing.');

const referenceDialog = document.querySelector<HTMLDialogElement>('#reference-dialog');
const referenceButton = document.querySelector<HTMLButtonElement>('#toggle-reference');
const closeReferenceButton = document.querySelector<HTMLButtonElement>('#close-reference');
const referenceImage = document.querySelector<HTMLImageElement>('#reference-image');
const referenceTitle = document.querySelector<HTMLHeadingElement>('#reference-title');
const referenceCaption = document.querySelector<HTMLParagraphElement>('#reference-caption');
const referenceCount = document.querySelector<HTMLSpanElement>('#reference-count');
const referenceThumbnails = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-reference-index]'));
const references = [
  {
    src: '/reference/space-monster.jpg',
    alt: 'Original black-and-white illustration of a one-eyed space monster with horns, tentacles, planets, and a UFO on the moon',
    title: 'The original linework.',
    caption: 'One view was the starting point. Everything in the 3D scene is reconstructed procedurally from geometry.',
  },
  {
    src: '/reference/monkey-fruit-bowl.jpg',
    alt: 'Round-bodied monkey sitting beside a bowl of mango, dragon fruit, and grapes on a stone path',
    title: 'A second point of view.',
    caption: 'A second reconstruction study: soft fur, a rounded silhouette, and a colorful fruit bowl.',
  },
];
let activeReference = 0;

function showReference(index: number) {
  const reference = references[index];
  if (!reference || !referenceImage || !referenceTitle || !referenceCaption || !referenceCount) return;
  activeReference = index;
  referenceImage.src = reference.src;
  referenceImage.alt = reference.alt;
  referenceTitle.textContent = reference.title;
  referenceCaption.textContent = reference.caption;
  referenceCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(references.length).padStart(2, '0')}`;
  referenceThumbnails.forEach((thumbnail, thumbnailIndex) => {
    const active = thumbnailIndex === index;
    thumbnail.classList.toggle('is-active', active);
    thumbnail.setAttribute('aria-pressed', String(active));
  });
}

referenceThumbnails.forEach((thumbnail) => {
  thumbnail.addEventListener('click', () => showReference(Number(thumbnail.dataset.referenceIndex)));
});
referenceDialog?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    showReference((activeReference + direction + references.length) % references.length);
  }
});
referenceButton?.addEventListener('click', () => referenceDialog?.showModal());
closeReferenceButton?.addEventListener('click', () => referenceDialog?.close());
referenceDialog?.addEventListener('click', (event) => {
  if (event.target === referenceDialog) referenceDialog.close();
});
showReference(0);

try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b102b, 0.018);

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
  const cameraPresets = {
    monster: {
      position: new THREE.Vector3(6.3, 4.7, 12.4),
      target: new THREE.Vector3(-1.35, 2.15, 0),
    },
    monkey: {
      position: new THREE.Vector3(4.8, 3.65, 10.8),
      target: new THREE.Vector3(-0.72, 1.78, 0.35),
    },
  };
  type ModelKey = keyof typeof cameraPresets;
  let activeModel: ModelKey = 'monster';
  let defaultCamera = cameraPresets.monster.position.clone();
  let defaultTarget = cameraPresets.monster.target.clone();
  camera.position.copy(defaultCamera);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 6;
  controls.maxDistance = 21;
  controls.minPolarAngle = Math.PI * 0.19;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.enablePan = false;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xbbb7ff, 0x33314e, 2.2));
  const keyLight = new THREE.DirectionalLight(0xffeed7, 4.2);
  keyLight.position.set(-3.5, 8, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -5;
  keyLight.shadow.normalBias = 0.035;
  keyLight.shadow.bias = -0.0002;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9b8cff, 3.1);
  rimLight.position.set(5, 4, -5);
  scene.add(rimLight);
  const fillLight = new THREE.PointLight(0x7bc7e8, 16, 15, 2);
  fillLight.position.set(-5, 2.5, 3);
  scene.add(fillLight);

  const monster = createSpaceMonster();
  const environment = createSpaceEnvironment();
  const monkey = createMonkeyModel();
  const monkeyEnvironment = createMonkeyEnvironment();
  monkey.root.visible = false;
  monkeyEnvironment.root.visible = false;
  scene.add(environment.root, monster.root, monkeyEnvironment.root, monkey.root);

  const clock = new THREE.Clock();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduceMotion.matches;
  let wireframe = false;
  let resetProgress = 1;
  let resetStartPosition = camera.position.clone();
  let resetStartTarget = controls.target.clone();

  const motionButton = document.querySelector<HTMLButtonElement>('#toggle-motion');
  const wireframeButton = document.querySelector<HTMLButtonElement>('#toggle-wireframe');
  const resetButton = document.querySelector<HTMLButtonElement>('#reset-view');
  const modelButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-model]'));
  const heroEyebrow = document.querySelector<HTMLParagraphElement>('#hero-eyebrow');
  const heroTitle = document.querySelector<HTMLHeadingElement>('#hero-title');
  const heroDescription = document.querySelector<HTMLParagraphElement>('#hero-description');
  const specimenId = document.querySelector<HTMLElement>('#specimen-id');
  const specimenHabitat = document.querySelector<HTMLElement>('#specimen-habitat');
  const specimenDisposition = document.querySelector<HTMLElement>('#specimen-disposition');
  const modelCopy = {
    monster: {
      eyebrow: 'FROM A LINE TO A WORLD',
      title: 'One eye.<br /><em>Infinite space.</em>',
      description: 'A curious little cosmic creature, rebuilt entirely with code. No models. No textures. Just geometry and imagination.',
      specimen: 'OC–01',
      habitat: 'LUNA MINOR',
      disposition: 'MOSTLY FRIENDLY',
      canvasLabel: 'Interactive 3D scene of a one-eyed space monster on the moon',
    },
    monkey: {
      eyebrow: 'A QUIET MOMENT IN THE WILD',
      title: 'Small bowl.<br /><em>Big appetite.</em>',
      description: 'A round-bodied macaque and a colorful fruit break, reconstructed from soft forms, tiny details, and a single photograph.',
      specimen: 'MC–02',
      habitat: 'STONE PATH',
      disposition: 'SNACK FOCUSED',
      canvasLabel: 'Interactive 3D scene of a monkey sitting beside a bowl of fruit',
    },
  };

  function switchModel(model: ModelKey, immediate = false) {
    if (!immediate && model === activeModel) return;
    activeModel = model;
    const isMonster = model === 'monster';
    monster.root.visible = isMonster;
    environment.root.visible = isMonster;
    monkey.root.visible = !isMonster;
    monkeyEnvironment.root.visible = !isMonster;

    modelButtons.forEach((button) => {
      const active = button.dataset.model === model;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const copy = modelCopy[model];
    if (heroEyebrow) heroEyebrow.textContent = copy.eyebrow;
    if (heroTitle) heroTitle.innerHTML = copy.title;
    if (heroDescription) heroDescription.textContent = copy.description;
    if (specimenId) specimenId.textContent = copy.specimen;
    if (specimenHabitat) specimenHabitat.textContent = copy.habitat;
    if (specimenDisposition) specimenDisposition.textContent = copy.disposition;
    canvas?.setAttribute('aria-label', copy.canvasLabel);
    document.body.dataset.model = model;

    keyLight.color.set(isMonster ? 0xffeed7 : 0xffe2c2);
    keyLight.intensity = isMonster ? 4.2 : 3.7;
    rimLight.color.set(isMonster ? 0x9b8cff : 0xb7d3a2);
    fillLight.color.set(isMonster ? 0x7bc7e8 : 0xffd39a);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.set(isMonster ? 0x0b102b : 0x182019);
    }
    renderer.toneMappingExposure = isMonster ? 1.18 : 1.08;

    defaultCamera.copy(cameraPresets[model].position);
    defaultTarget.copy(cameraPresets[model].target);
    if (immediate) {
      camera.position.copy(defaultCamera);
      controls.target.copy(defaultTarget);
      controls.update();
      resetProgress = 1;
    } else {
      resetStartPosition = camera.position.clone();
      resetStartTarget = controls.target.clone();
      resetProgress = 0;
    }
  }

  modelButtons.forEach((button) => {
    button.addEventListener('click', () => switchModel(button.dataset.model as ModelKey));
  });
  switchModel('monster', true);

  function syncMotionButton() {
    if (!motionButton) return;
    motionButton.textContent = paused ? '▶' : 'Ⅱ';
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.title = paused ? 'Play animation' : 'Pause animation';
    motionButton.setAttribute('aria-label', motionButton.title);
  }

  motionButton?.addEventListener('click', () => {
    paused = !paused;
    syncMotionButton();
  });
  syncMotionButton();

  wireframeButton?.addEventListener('click', () => {
    wireframe = !wireframe;
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((meshMaterial) => {
        if ('wireframe' in meshMaterial) (meshMaterial as THREE.MeshBasicMaterial).wireframe = wireframe;
      });
    });
    wireframeButton.setAttribute('aria-pressed', String(wireframe));
    wireframeButton.title = wireframe ? 'Show solid materials' : 'Toggle wireframe';
  });

  resetButton?.addEventListener('click', () => {
    resetStartPosition = camera.position.clone();
    resetStartTarget = controls.target.clone();
    resetProgress = 0;
  });

  controls.addEventListener('start', () => { resetProgress = 1; });

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.fov = width < 700 ? 49 : 38;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }
  window.addEventListener('resize', resize);
  resize();

  function animate() {
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (resetProgress < 1) {
      resetProgress = Math.min(1, resetProgress + delta * 1.7);
      const eased = 1 - Math.pow(1 - resetProgress, 3);
      camera.position.lerpVectors(resetStartPosition, defaultCamera, eased);
      controls.target.lerpVectors(resetStartTarget, defaultTarget, eased);
    }

    if (!paused) {
      if (activeModel === 'monster') {
        monster.root.scale.y = 1 + Math.sin(elapsed * 1.45) * 0.012;
        monster.eyePivot.rotation.z = Math.sin(elapsed * 0.8) * 0.025;
        const blinkPhase = elapsed % 5.6;
        const blink = blinkPhase > 5.35 ? Math.max(0.08, Math.abs((blinkPhase - 5.475) / 0.125)) : 1;
        monster.eyePivot.scale.y = blink;
        monster.tentacles.forEach((tentacle, index) => {
          tentacle.rotation.z = Math.sin(elapsed * 0.9 + index * 1.2) * 0.035;
          tentacle.rotation.x = Math.cos(elapsed * 0.7 + index) * 0.025;
        });
        environment.ufo.position.y = 1.45 + Math.sin(elapsed * 1.5) * 0.09;
        environment.ufo.rotation.y = -0.35 + Math.sin(elapsed * 0.55) * 0.18;
        environment.planets.forEach((planet, index) => { planet.rotation.y += delta * (0.035 + index * 0.012); });
      } else {
        monkey.root.scale.y = 1 + Math.sin(elapsed * 1.55) * 0.01;
        monkey.headPivot.rotation.y = Math.sin(elapsed * 0.55) * 0.075;
        monkey.headPivot.rotation.z = Math.sin(elapsed * 0.72) * 0.018;
        monkey.leftArmPivot.rotation.x = Math.sin(elapsed * 0.85) * 0.025;
        monkey.rightArmPivot.rotation.x = -0.12 + Math.cos(elapsed * 0.8) * 0.03;
        const blinkPhase = elapsed % 6.2;
        const blink = blinkPhase > 5.95 ? Math.max(0.08, Math.abs((blinkPhase - 6.075) / 0.125)) : 1;
        monkey.eyes.scale.y = blink;
        monkeyEnvironment.foliage.forEach((plant, index) => {
          plant.rotation.z = Math.sin(elapsed * 0.75 + index * 0.8) * 0.025;
        });
      }
    }

    if (activeModel === 'monster') {
      environment.stars.forEach((star) => star.quaternion.copy(camera.quaternion));
    }
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  renderer.render(scene, camera);
  loading.classList.add('hidden');
  requestAnimationFrame(animate);
} catch (error) {
  console.error(error);
  loading.classList.add('hidden');
  errorPanel.hidden = false;
  errorPanel.textContent = 'This scene needs WebGL. Please try a current browser with hardware acceleration enabled.';
}

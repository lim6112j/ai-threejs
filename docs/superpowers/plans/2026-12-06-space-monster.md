# Space Monster Implementation Plan

**Goal:** Rebuild the supplied one-eyed space-monster illustration as a procedural, interactive Three.js scene.

**Architecture:** A Vite + TypeScript app with reusable geometry factories. `createSpaceMonster.ts` owns the character hierarchy and animation pivots; `createEnvironment.ts` owns terrain and celestial props; `main.ts` owns rendering, lighting, controls, and UI. All geometry and surface markings are generated in code. Hidden sides are inferred, not measured from the single reference.

**Tech Stack:** Three.js, TypeScript, Vite, native CSS.

## Constraints

- One reference view; reconstruction is stylized and approximate on hidden surfaces.
- Preserve identity features: single large eye, two striped horns, spotted head/body, wide toothed mouth, six curling tentacles with suckers, lunar surface/craters, ringed planets, stars, UFO.
- No image textures or external art assets.
- Responsive, keyboard-accessible controls and reduced-motion support.

## Tasks

- [ ] Scaffold app and shared geometry/material helpers.
- [ ] Build monster with body, eye, mouth, teeth, horns, spots, tentacle chain pivots.
- [ ] Build cratered moon surface, planets, stars, and UFO.
- [ ] Add orbit viewer, subtle idle motion, reset, pause, and wireframe controls.
- [ ] Run typecheck/build; capture and visually inspect desktop/mobile screenshots.

## Review Focus

- Mouth must read as an open cavity, not a dark decal on a sphere.
- Tentacles must connect continuously to the body and terminate above/on the terrain.
- Eye and teeth must remain legible from the default three-quarter camera.
- Celestial props must not obscure the monster at the default framing.
- Wireframe and pause controls must leave the scene usable.

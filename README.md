# Little Orbit — Procedural 3D Studies

Two reference-image reconstructions built with Three.js and TypeScript. Every visible element is generated from geometry: the one-eyed space monster, lunar diorama, round-bodied monkey, fruit bowl, stone path, guardrail, and foliage. No model files or image textures are used in the 3D scenes.

## Run

```bash
npm install
npm run dev
```

Open the URL printed by Vite.

## Controls

- Drag to orbit; scroll or pinch to zoom.
- **Model switcher** changes between the space monster and fruit-bowl monkey scenes.
- **Reset view** returns to the composed camera.
- **Pause/play** toggles idle animation.
- **Wireframe** inspects the procedural geometry.
- **View references** opens the supplied illustration library in an accessible modal; switch images with the thumbnails or arrow keys, and close with the button, backdrop, or Escape.

Reduced-motion preferences pause the idle animation automatically.

## Structure

- `src/scene/createSpaceMonster.ts` — space-monster hierarchy and animation pivots.
- `src/scene/createSpaceEnvironment.ts` — moon, craters, celestial props, and UFO.
- `src/scene/createMonkey.ts` — monkey hierarchy, face, fur details, limbs, and fruit bowl.
- `src/scene/createMonkeyEnvironment.ts` — stone path, guardrail, foliage, and ground details.
- `src/lib/geometry.ts` — shared geometry, material, outline, and deterministic random helpers.
- `src/main.ts` — renderer, lights, camera, controls, and animation loop.
- `scripts/capture.mjs` — optional Playwright screenshot/console check.

## Validate

```bash
npm run build
node scripts/capture.mjs
```

The capture script expects the dev server at `http://127.0.0.1:4173`. Override with `SCENE_URL` and `SCREENSHOT_PATH` if needed.

## Fidelity note

This is a stylized procedural interpretation of single reference views. Hidden rear surfaces and occluded details are inferred rather than measured.

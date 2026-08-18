# Midnight Classics

Midnight Classics is a premium, single-page React + Three.js automotive experience built around the supplied **1924 Ford Model T** GLB. The real asset is always the primary car; the procedural fallback exists only for a missing/failed asset or an explicit development fallback. The source model is credited in `src/experience/car/modelMeshMap.ts` and [docs/MODEL_MAPPING.md](docs/MODEL_MAPPING.md).

## Stack

- React 19 + TypeScript
- Vite
- Three.js, React Three Fiber, and Drei
- Zustand for low-frequency shared experience/configurator state
- CSS architecture with responsive layout, reduced-motion support, and no UI framework

The project does not add a router or GSAP because the experience is one scroll-driven page and the scene/cinematic interpolation is handled by R3F's render loop and CSS transitions.

## Run locally

```bash
npm install
npm run dev
```

Production verification:

```bash
npm run audit:model
npm run typecheck
npm run lint
npm run build
npm run preview
```

There is no automated test script in `package.json`; runtime interaction is verified in the browser in addition to the commands above.

## Asset handoff

Place the final optimized model at:

```text
public/models/classic-car.glb
```

The repository already contains the supplied GLB at that path. It is a 16.9 MB Sketchfab conversion with generic `Object_2`–`Object_17` names and a baked `baked_data` material. Keep the asset licensed for the intended use before publishing.

Optional sound files are loaded dynamically and may be omitted without breaking Vite:

```text
public/audio/engine-start.mp3
public/audio/engine-idle.mp3
public/audio/horn.mp3
public/audio/garage-ambience.mp3
```

Audio is optional; the repository currently includes only `public/audio/.gitkeep`. See [AUDIO_ASSETS.md](AUDIO_ASSETS.md) and [docs/AUDIO.md](docs/AUDIO.md). No generated or unlicensed audio is bundled.

## Architecture

```text
src/
  app/                 Page composition and top-level orchestration
  audio/               Lazy, interaction-gated audio controller
  camera/              Typed camera presets and OrbitControls rig
  car/                 GLB/fallback car, hinges, materials, lights, wheel accents
  components/ui/       Header, story sections, configurator, feature controls
  config/              Car content, paint/interior options, aliases, presets
  environment/         Studio lights, floor, contact shadow
  experience/          Canvas entry point and loading telemetry
  hooks/               Responsive, quality, asset, reduced-motion, scroll logic
  store/               Zustand configurator and experience state
  styles/              Global visual system and responsive layout
  utils/               WebGL capability check
docs/                  Artist and engineering handoff guides
```

The main application keeps DOM composition separate from the Canvas. High-frequency camera, door, and light interpolation stays in `useFrame`; React/Zustand only handles user intent and stable UI state. Raw Three.js objects are not stored in Zustand.

## How the model pipeline works

`useOptionalModel` performs a non-blocking `HEAD` check before invoking `useGLTF`. A missing or invalid GLB renders the fallback rather than crashing the React tree. When the supplied GLB exists, `useGLTF.preload` warms the cache and `RealClassicCar` clones the scene/materials. Mesh mapping is centralized in `src/experience/car/modelMeshMap.ts`; only visually confirmed mappings are active. Use `?debugCar=1` in development to inspect every renderable and isolate candidates before changing the map.

The current mapping is component-aware: it extracts the four doors, four upholstery pieces, the two circular `Object_5` headlight lenses, and splits the paired rear-wheel primitives into four corner meshes. `Object_7`/`Object_8` are the physical front wheels, `Object_16 → glass`, `Object_17 → steeringWheel`, and the small logo/trim objects are kept in the chrome group. The supplied GLB faces -X, recorded once in `CAR_MODEL_ORIENTATION`. `LegacyMergedModelAdapter` contains these source-specific operations. `SemanticModelAdapter` instead resolves authored `Body`, `Door_Left`, `Wheel_FL`, `Headlight_Left`, and related names/materials directly, so interaction code does not depend on which format loaded.

Paint, interior, wheel, headlight, and door controls are enabled from confirmed parts only. The full source audit is in [docs/MODEL_AUDIT.md](docs/MODEL_AUDIT.md); the semantic map is in [docs/MODEL_MAPPING.md](docs/MODEL_MAPPING.md). The exact Blender/source handoff is [MODEL_PREPARATION.md](MODEL_PREPARATION.md).

Recommended artist naming and pivot guidance is in [docs/MODEL_GUIDE.md](docs/MODEL_GUIDE.md). Engineering configuration details are in [docs/CAR_CONFIGURATION.md](docs/CAR_CONFIGURATION.md), and the confirmed audit is in [docs/MODEL_MAPPING.md](docs/MODEL_MAPPING.md).

## Interaction behavior

- Drag on the vehicle to orbit; wheel zoom is bounded and polar angles prevent flipping through the floor.
- Section intersections map the story to hero, front, side, detail, interior, and rear camera intent.
- A camera preset transition temporarily pauses OrbitControls, then returns control to the user.
- Paint controls update the confirmed GLB exterior immediately while preserving the baked maps and UVs; the fallback and any confirmed interior mapping use the same configuration values.
- Headlights animate the real extracted lamp materials, a compact local glow, twin physically attenuated spotlights, and a restrained forward beam. Output fades instead of teleporting.
- Door animation uses extracted, confirmed door components plus `THREE.Group` hinge transforms when the legacy GLB is supplied. The GLB root maps `(x, y, z)` to `(x, z, -y)`, so the reparented hinges use converted Y-up positions/axes. Semantic doors rotate around their authored pivots; the fallback also uses edge-mounted hinges.
- Engine, ambience, and horn audio are interaction-gated. Asset checks reject Vite/host HTML fallbacks, idle and ambience fade, repeated horn presses restart cleanly, autoplay rejection is silent, and engine state is `off → starting → running`.
- The supplied model merges the two physical rear wheel sides into `Object_13`/`Object_14`; the runtime splits them by their audited local-Y regions before the wheel style is applied. Front wheels are already separate `Object_7`/`Object_8` assemblies. A small geometry overlay adds reliable four-corner whitewall bands and hub/trim differentiation without unsafe component guesses.
- Hero, front, side, rear, detail, and cabin cameras are available in the configurator. Position, target, and FOV all interpolate; taking OrbitControls resumes free orbit.
- Door and lamp hotspots appear only in relevant story chapters. Equivalent persistent DOM controls remain keyboard-accessible.
- The header sun/moon control persists the selected light/dark studio theme and transitions both DOM colors and Three.js lights/floor/reflections.

## Performance and deployment

Quality is selected from viewport, reduced-motion preference, and a light hardware heuristic. It caps device pixel ratio, reduces shadow/contact-shadow work on lower tiers, and keeps the central 3D scene available on mobile. See [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

The current GLB is 16,915,980 bytes, about 430,894 triangles, and contains three 4096² PNGs. Those textures decode to a much larger GPU-memory footprint than their compressed file sizes imply. No decoder dependency is included because the current file uses neither Meshopt/Draco nor KTX2; the production optimization handoff is documented rather than pretending the source asset was safely recompressed here.

The output is a static Vite app and can be deployed to Vercel, Netlify, Cloudflare Pages, or any static host:

```text
Build command: npm run build
Output directory: dist
```

For a WordPress integration, host the built experience at a dedicated subdomain or path such as `experience.example.com` and link to it from WordPress. No WordPress runtime or server is required by this repository.

## Troubleshooting

- **The fallback car appears:** confirm `public/models/classic-car.glb` exists and is a valid GLB; inspect the browser console for loader errors.
- **A control is disabled:** the matching semantic mapping is intentionally empty or was not found. Inspect with `?debugCar=1` and update `MODEL_MESH_MAP` only after visual confirmation.
- **No sound:** place the MP3 in `public/audio`, then click the relevant control; browsers require a user gesture.
- **Black screen:** the app shows a WebGL message when support is unavailable. Enable hardware acceleration or use a WebGL-capable browser.
- **Door motion is wrong on a GLB:** author each door's origin at its hinge and apply transforms before export. See the model guide.
- **Large bundle or slow mobile performance:** profile draw calls/textures first, then follow the quality and compression checklist in `docs/PERFORMANCE.md`.

## Completion status

| Area | Status | Note |
| --- | --- | --- |
| Legacy door coordinate/pivot fix | **DONE** | Converted hinges, Y-axis rotation, ±60° damped motion |
| Headlight interaction and illumination | **DONE** | Extracted lenses, emissive fade, glow, spotlights, forward beam |
| Paint, wheel presets, cameras, responsive/accessibility polish | **DONE** | Current-asset-safe implementation |
| Missing audio handling | **DONE** | Runtime is hardened; audio content is not bundled |
| Semantic model adapter | **DONE** | Direct-name/material path is ready |
| Properly separated production GLB | **REQUIRES BLENDER / SOURCE MODEL** | Follow `MODEL_PREPARATION.md` |
| Licensed sound files | **REQUIRES EXTERNAL AUDIO ASSET** | Follow `AUDIO_ASSETS.md` |
| Meshopt/KTX2 production asset | **PARTIALLY DONE** | Runtime remains compatible; compression requires an approved replacement asset |

Known limitations: the checked-in source still has one shared baked material, generic nodes, merged rear wheel assemblies, 430k triangles, and 4K embedded textures. The runtime adapter isolates only visually audited parts; it intentionally does not add further speculative geometry extraction.

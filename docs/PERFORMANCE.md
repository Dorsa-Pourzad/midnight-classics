# Performance notes

The car is the hero, so performance decisions protect the asset and the camera interaction before adding decorative effects.

## Model pipeline

Current audited baseline (`npm run audit:model`): 16,915,980 bytes, 430,894 triangles, 16 source primitives, one shared material, and three embedded 4096² PNGs. The compressed PNG payload is small relative to the roughly 192 MiB uncompressed RGBA texture footprint those three maps can occupy before mip overhead. Runtime extraction runs once per cloned model, never in `useFrame`; generated geometry/material resources are explicitly owned and disposed without disposing the cached GLB's shared source geometry.

- Prefer GLB over loose GLTF/texture requests.
- Use Draco or Meshopt geometry compression after validating decode time on target mobile devices.
- Remove hidden geometry, duplicate materials, and unused animation tracks.
- Keep the hero asset within the triangle budget justified by actual close-ups.
- Use KTX2/Basis textures with mipmaps and a tested fallback for browsers that cannot decode them.
- Resize textures based on screen-space importance; do not ship 4K maps for a part never seen at close range.

The current demo uses a procedural fallback and does not include a decoder dependency. Add `DRACOLoader`, `MeshoptDecoder`, and `KTX2Loader` only when the final asset actually uses those formats; configure them once in the GLTF loader boundary rather than per component.

Recommended production sequence after source-model approval: remove hidden/duplicate geometry, target roughly 80k–180k justified triangles, resize secondary maps to 1K and hero maps to 2K, encode textures as KTX2/Basis with mipmaps, then apply Meshopt. A 4–8 MB delivery is a useful goal, not a reason to damage close-up quality. Keep the uncompressed approved GLB as the visual reference and compare every camera preset before shipping the optimized file.

## Runtime quality tiers

`useQuality` selects:

- **High:** DPR capped at 1.8, soft shadows, contact shadows.
- **Medium:** DPR capped at 1.45, reduced shadow map, contact shadows.
- **Low:** DPR capped at 1.15, no shadow map/contact shadows, reduced antialiasing.

Mobile keeps the 3D scene and orbit controls but removes the most expensive shadow work. `prefers-reduced-motion` also selects the low tier and shortens camera transitions.

## Shadows and reflections

- Only the main key light casts shadows.
- Contact shadows are enabled only on medium/high tiers.
- Use environment-based reflections for production paint/chrome rather than many realtime reflection probes.
- Keep the studio floor rough enough to avoid mirror-like noise.
- Add post-processing only after profiling; the current implementation intentionally avoids a heavy effect stack.

## Profiling checklist

1. Use Chrome DevTools Performance and record an orbit + scroll transition.
2. Check frame time, WebGL draw calls, texture memory, and shader compilation spikes.
3. Inspect the Three.js renderer info and confirm there is one R3F render loop.
4. Test a cold load on an iPhone-class device and a mid-range laptop.
5. Check React Profiler: camera/door/light animation should not cause React state updates every frame.
6. Verify loader and image requests use the browser cache after the first view.

If performance drops, reduce texture resolution and draw calls before reducing the model's perceived quality. Merge static trim meshes when material boundaries allow it, but keep interactive parts separate.

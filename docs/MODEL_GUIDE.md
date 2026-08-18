# Model authoring guide

The frontend is resilient to varied export names, but clean hierarchy and pivots are what make a car feel like a configurator instead of a static viewer.

## Recommended hierarchy

Use meaningful, stable object names. The current aliases include these preferred names:

```text
Car
├── Body
├── Door_Left
├── Door_Right
├── Wheel_FL / Wheel_FR / Wheel_RL / Wheel_RR
├── Interior (Seats / Dashboard / SteeringWheel)
├── Headlight_Left / Headlight_Right
├── Glass
└── Chrome
```

`Car_Body` should contain the paintable exterior surfaces. Keep glass and chrome separate so their physically different materials do not inherit the exterior paint selection. Interior meshes should be grouped or named with `Interior`, `Seats`, `Leather`, `Dashboard`, or `Trim` so the mapping layer can find them.

## Doors and pivots

Each door should be a separate object with its local origin placed exactly on the hinge axis. Apply scale and rotation before export, keep the door's forward/up axes consistent, and avoid baking the door into the body mesh. The semantic contract is -X forward, +Y up, left on -Z, and right on +Z; the two doors open about +60°/-60° around Y. The runtime uses the authored origin and does not guess a world-space offset.

If an existing model has doors merged into the body or no usable hinge origin, leave the door feature disabled and document that limitation rather than applying an arbitrary transform.

## Geometry and transforms

- Center the vehicle around a predictable root object.
- Apply object scale/rotation and preserve a clean root transform.
- Keep the car facing -X in the scene unless `CAR_MODEL_ORIENTATION` and the camera presets are intentionally updated together.
- Use bevels selectively for highlight-catching edges.
- Remove hidden underside geometry and duplicate interior shells where they are not visible.
- Start with a sensible target of roughly 80k–180k triangles for the hero asset; profile before increasing it.

## Materials, UVs, and textures

- Export PBR materials with correct color space/roughness values.
- Use clearcoat only for painted surfaces that need a controlled automotive highlight.
- Keep body paint, leather, glass, rubber, and chrome as separate material families.
- Provide non-overlapping UVs for textured materials and consistent texel density.
- Use 2K textures for critical close-up surfaces where necessary; use 512–1K for secondary details.
- Prefer KTX2/Basis textures and mipmaps for production delivery.

## GLB export checklist

1. Delete unused cameras, lights, collections, and materials.
2. Apply transforms, validate normals, and remove non-manifold artifacts.
3. Verify all expected mesh names and door origins in Blender.
4. Export GLB with PBR materials and embedded textures for the first integration pass.
5. Test the file at `public/models/classic-car.glb` and inspect development console warnings.
6. Run the compression pipeline described in [PERFORMANCE.md](PERFORMANCE.md) after visual approval.

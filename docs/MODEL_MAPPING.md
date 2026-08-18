# GLB model mapping

The primary runtime asset is `public/models/classic-car.glb`. It is the supplied Sketchfab conversion of **1924 Ford Model T 3d model with interior** by `shubhankar.arch.3d`, licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). The source page is recorded in `src/experience/car/modelMeshMap.ts`.

`createModelAdapter` keeps this mapping inside `LegacyMergedModelAdapter`. A future prepared asset is routed to `SemanticModelAdapter`, which directly resolves `Body`, `Door_Left`, `Door_Right`, four named wheels, named headlamps, and semantic materials without running bounds/component extraction.

## How to inspect the supplied asset

Run the dev server, then open:

```text
http://127.0.0.1:5173/?debugCar=1
```

The development-only inspector traverses every renderable object (`Mesh`, `SkinnedMesh`, `Line`, `LineSegments`, or `Points`), prints a `console.table`, and exposes a DOM panel with exact object names, renderable type, material/geometry names, world position, bounds, dimensions, and vertex counts. Select a row to highlight one object; use `ISOLATE` to hide every other object and `SHOW ALL` to restore visibility. The panel is absent from production builds and requires both Vite development mode and `debugCar=1`.

For source-component auditing before semantic extraction, add
`&rawModelComponents=1`. That development-only mode preserves the untouched GLB
primitives, suppresses runtime overlays, and lowers the component report floor
to 100 triangles. `scripts/audit-glb-components.mjs` prints the same ranked
component bounds directly from the GLB for reproducible comparison.

## Audited physical axes

The current GLB faces **-X**; its rear is **+X**. The root conversion
`(x, y, z) → (x, z, -y)` does not flip X. This was re-established from the
steering-wheel/seat relationship, front-edge door hinges, independent -X axle
assemblies, radiator geometry, and direct component isolation. `CAR_MODEL_ORIENTATION`
stores the single forward vector used by anchors and the complete light rig.

## Confirmed semantic mappings

The runtime mapping is now component-aware. It starts from the source's generic
`Object_N` names, extracts the visually audited disconnected components, and
then uses the generated semantic names below:

| Semantic key | GLB object | Evidence | Runtime use |
| --- | --- | --- | --- |
| `body` | `Object_9`, residual `Object_10` | Exterior hood, fender, and body-side surfaces in isolation | Paint tint while preserving baked maps |
| `leftDoor` / `rightDoor` | Four disconnected components inside `Object_10` | Matching side-panel bounds and isolated door geometry | Extracted into `Door_Left_*` / `Door_Right_*`, then attached to converted Y-axis hinges |
| `frontLeftWheel` / `frontRightWheel` | `Object_7` / `Object_8` | Independent wheels on the physical -X steering axle | Direct wheel style targets |
| `rearLeftWheel` / `rearRightWheel` | `Object_13` + `Object_14`, split by local Y sign | Two complete +X rear wheel sides were merged into each primitive | Extracted into four named spoke/tire meshes; wheel styles target them independently |
| `interior` / `seats` | One component from `Object_9` and three from `Object_11` | Upholstery pieces isolated in the component inspector | Extracted into `Seat_*` meshes and recolored with interior swatches |
| `headlights` | `Object_5#0` / `Object_5#1` | Filled circular discs on the -X face, concentric with the `Object_11` bezel rings | Extracted into `Headlight_Left` / `Headlight_Right`; only these independent materials receive emissive animation |
| `glass` | `Object_16` | Two separate rectangular canopy/window panes | Kept separate from paint/interior tint |
| `steeringWheel` | `Object_17` | Separate four-spoke steering wheel | Included in interior material targeting |
| `chrome` | `Object_2`, `Object_3`, `Object_4`, `Object_12`, `Object_15` | Thin trim, Ford script/logo pieces, and small bar/ornament surfaces | Kept out of body paint; available for future chrome treatment |

The door component extraction is deliberately explicit rather than heuristic. The source mesh is indexed, so the runtime finds the four components whose local bounds match the entries in `DOOR_COMPONENTS`, removes those triangles from the original `Object_10` geometry, and creates four named meshes. The resulting pairs are `Door_Left_Outer` + `Door_Left_Inner` and `Door_Right_Outer` + `Door_Right_Inner`.

The same explicit extraction is used for seats and the two filled lamp lenses. Rear wheels use a
region split because every triangle in `Object_13` and `Object_14` belongs to either
the positive or negative local-Y wheel side. Local positive Y is the configured
left side (world negative Z after the source root conversion); local negative Y is
the configured right side.

The rejected `Object_10` candidates are at +X and isolate as tall curved rear-body
surfaces. They are not lamp glass. The real lenses use these source bounds:

| Runtime name | Source bounds min | Source bounds max |
| --- | --- | --- |
| `Headlight_Left` | `(-1.152216, 0.373051, 0.687436)` | `(-1.152216, 0.547157, 0.868125)` |
| `Headlight_Right` | `(-1.152217, -0.390315, 0.687436)` | `(-1.152217, -0.216208, 0.868125)` |

## Inspector inventory

All entries below use the `baked_data` material. Dimensions are the current world-space report at the tuned model transform (`scale: 1.55`, floor offset `-0.03`).

In development, the runtime extraction adds four door meshes, four seat meshes,
two headlight meshes, and four rear-wheel meshes. The paired source wheel
primitives are removed after splitting, so the loaded Model T reports 28 useful
renderables after mapping.

| Object | Type | Vertices | Dimensions (X × Y × Z) | Audit note |
| --- | --- | ---: | --- | --- |
| `Object_2` | `LineSegments` | 18 | `0.020 × 0.005 × 1.340` | Thin line primitive; not a semantic mapping |
| `Object_3` | `Mesh` | 9,135 | `0.008 × 0.553 × 0.433` | Ford script/logo detail; chrome mapping |
| `Object_4` | `Mesh` | 6,033 | `0.019 × 0.057 × 0.274` | Ford script/logo detail; chrome mapping |
| `Object_5` | `Mesh` | 9,368 | `4.196 × 2.064 × 2.075` | Merged multi-part shell; two circular lens discs extracted |
| `Object_6` | `Mesh` | 3,898 | `3.283 × 0.439 × 1.937` | Chassis/frame geometry |
| `Object_7` | `Mesh` | 16,136 | `0.998 × 0.995 × 0.268` | Physical front wheel, configured left |
| `Object_8` | `Mesh` | 16,144 | `0.997 × 0.995 × 0.268` | Physical front wheel, configured right |
| `Object_9` | `Mesh` | 65,532 | `4.814 × 1.971 × 2.402` | Merged body/cabin geometry |
| `Object_10` | `Mesh` | 65,532 | `4.619 × 1.682 × 2.398` | Merged body/platform geometry |
| `Object_11` | `Mesh` | 65,532 | `4.539 × 2.366 × 2.070` | Merged canopy/cabin; four seat components extracted |
| `Object_12` | `Mesh` | 3,055 | `0.922 × 0.373 × 0.524` | Small trim/bar geometry; chrome mapping |
| `Object_13` | `Mesh` | 7,076 | `0.768 × 0.768 × 2.067` | Paired physical rear spoke geometry; split into two sides |
| `Object_14` | `Mesh` | 19,359 | `0.995 × 0.995 × 2.035` | Paired physical rear tire geometry; split into two sides |
| `Object_15` | `Mesh` | 9,560 | `0.008 × 0.553 × 0.433` | Duplicate Ford script/logo detail; chrome mapping |
| `Object_16` | `Mesh` | 8,944 | `2.780 × 0.704 × 1.743` | Confirmed glass/window pair |
| `Object_17` | `Mesh` | 2,152 | `0.381 × 0.484 × 0.601` | Confirmed steering wheel |

## Intentionally unmapped

`dashboard` and `taillights` remain empty because the source conversion does not
expose a visually unambiguous standalone dashboard or rear-light component. No
current site control depends on either array. The residual `Object_5` shell and
`Object_6` frame remain outside paint/interior mappings so swatches cannot recolor
structural or uncertain surfaces.

No taillight geometry or red/emissive rear source is synthesized. Headlight light
objects are created only at the two audited -X lens anchors.

The supplied GLB remains the primary car. Paint, interior, wheel, headlight, and
door controls are enabled from the mappings above; the procedural `FallbackCar`
is used only when the GLB is missing, fails to load, or is explicitly replaced
during development.

## Transform and material contract

`CAR_MODEL_CONFIG` in `src/experience/car/modelMeshMap.ts` centralizes the asset URL, scale, root position/rotation, and ground offset. The current tuned scale is `1.55`; the floor offset is `-0.03` after inspecting the source bounds. The model is cloned before render and each material is cloned per instance. The baked `baked_data` material maps, UVs, alpha mode, metalness map, and roughness map are preserved. Confirmed paint meshes keep those maps and use a small shader tint layer so a very dark baked base-color texture still responds visibly to the swatches; the maps are never replaced. Door meshes are cloned with their source attributes and material intact.

`CAR_MODEL_ORIENTATION.forward = (-1, 0, 0)` is the audited physical direction.
Headlight anchors select the lens support point in that direction plus the documented
`0.02` surface clearance. Spot targets, point lights, glow circles, halos, and open
beam cones all derive from the same vector; no element contains an independent +X/-X
guess. Front/rear/detail camera presets are mirrored accordingly so their labels now
match the physical car.

Door support is implemented as a `THREE.Group` hinge abstraction using `Object3D.attach`. The source component hinge values were `(-1.17, 0.43, 0.53)` and `(-1.17, -0.36, 0.53)` in the pre-conversion frame. The parent receiving the meshes is above the root conversion `(x, y, z) → (x, z, -y)`, so the final hinge positions are `(-1.17, 0.53, -0.43)` and `(-1.17, 0.53, 0.36)`, both around Y. `MathUtils.damp` drives opposite ±1.05 radian targets and snaps only within a tiny closing epsilon.

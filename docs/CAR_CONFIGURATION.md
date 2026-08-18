# Car configuration guide

Car-specific information is concentrated in `src/config/carConfig.ts`, `src/experience/car/modelMeshMap.ts`, and the `src/car` boundary. `createModelAdapter` selects either the audited legacy extraction path or the direct semantic path, so adding a clean vehicle should primarily mean changing configuration and supplying a compatible GLB.

## Add a vehicle

1. Place the licensed model at `public/models/classic-car.glb`, or update `CAR_MODEL_CONFIG.url` for a different static path.
2. Update `CAR_DETAILS` with editorial copy for the vehicle.
3. Prefer the semantic hierarchy in `MODEL_PREPARATION.md`. Add legacy component extraction rules only for an audited merged asset that cannot be corrected at source.
4. Set `CAR_MODEL_CONFIG` scale, position, rotation, and `groundOffset` after inspecting the new asset's scale and origin.
5. Review the camera presets for the new wheelbase/roof height.
6. Load the page in development and resolve any optional mapping warnings.

## Material mapping

The real model is cloned before use and its materials are cloned before any color changes. Confirmed exterior mappings receive the selected automotive paint treatment; the baked maps remain intact and a small tint layer keeps the dark source texture responsive. Confirmed interior mappings receive the selected leather/trim color. No shared GLTF material is mutated. Unconfirmed groups stay untouched.

To add another exterior color, add an entry to `EXTERIOR_COLORS` with a typed `ExteriorColorId`. To add an interior, add an entry to `INTERIOR_COLORS`. The configurator automatically renders the configuration-driven values.

## Wheels and doors

Wheel selection is available when all four corner groups resolve. The supplied
Model T stores both physical rear wheel sides in `Object_13` and `Object_14`; the runtime
uses `REAR_WHEEL_REGIONS` to classify each triangle by local-Y sign and creates
independent spoke/tire meshes before applying the selected `WHEEL_STYLES` treatment.
`Object_7` and `Object_8` are already complete front wheel assemblies.

The supplied Model T has no door node names, so `DOOR_COMPONENTS` explicitly extracts the four visually confirmed disconnected side-panel components from `Object_10` into `Door_Left_*` and `Door_Right_*`. The source root converts `(x, y, z)` to `(x, z, -y)`. Because the meshes are reparented above that conversion, `DOOR_HINGES` uses converted positions and Y axes: left `(-1.17, 0.53, -0.43)`, right `(-1.17, 0.53, 0.36)`, opening about ±60°. A semantic `Door_Left`/`Door_Right` rotates around its authored origin instead.

## Headlights

`HEADLIGHT_COMPONENTS` extracts the two visually confirmed circular lens discs from `Object_5`; the rejected `Object_10` pieces sit at the +X rear. `CAR_MODEL_ORIENTATION` records the audited -X forward vector. `RealClassicCar` derives support-point anchors from that vector and feeds the same direction to every part of the animated rig. Each independently cloned lens material uses a restrained emissive fade, compact additive glow, local point light, forward/downward spotlight, and low-opacity beam. `taillights` stays empty and the real GLB receives no synthetic rear light.

## Camera presets

Camera intent is configured in `CAMERA_PRESETS` and responsive overrides in `MOBILE_CAMERA_OVERRIDES`. Each preset has a position, target, and FOV. Scroll chapters map to camera modes through `CHAPTER_CAMERA`. Avoid placing camera mutations in UI event handlers; UI only requests a mode.

## Extending the state

Add stable identifiers to `src/types.ts`, then add the user-facing choice to the relevant Zustand store/configuration map. Keep render-heavy transient values in refs inside the 3D component. Do not put Three.js objects in the global store.

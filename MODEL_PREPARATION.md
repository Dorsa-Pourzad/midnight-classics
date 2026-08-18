# Production GLB preparation

Status: **REQUIRES BLENDER / SOURCE MODEL**. The checked-in GLB is not modified by this document. The application supports it through `LegacyMergedModelAdapter`, while a replacement following this contract is loaded through `SemanticModelAdapter` without connected-component extraction.

## Required hierarchy and names

Use this hierarchy (extra organizational collections are fine, but keep these exported object names stable):

```text
Car
├── Body
├── Doors
│   ├── Door_Left
│   └── Door_Right
├── Wheels
│   ├── Wheel_FL
│   ├── Wheel_FR
│   ├── Wheel_RL
│   └── Wheel_RR
├── Interior
│   ├── Seats
│   ├── Dashboard
│   └── SteeringWheel
├── Lights
│   ├── Headlight_Left
│   └── Headlight_Right
├── Glass
└── Chrome
```

The adapter also recognizes `Car_Body`, `Door_L`, `Door_R`, `Headlight_L`, and `Headlight_R`, but the long names above are preferred. Keep the final car facing **-X**, up on **+Y** after glTF export, with `Door_Left` on **-Z** and `Door_Right` on **+Z**. Blender is Z-up; the official glTF exporter performs the Z-up to Y-up conversion.

## Geometry separation

1. Duplicate the source file before editing and keep an untouched reference collection.
2. Separate the paintable body from chrome, glass, rubber, lamps, upholstery, dashboard, and underbody geometry. `Body` must contain only surfaces that should receive exterior paint.
3. Separate each complete door—including outer skin, inner card, handles that move with it, window frame, and attached glass—into `Door_Left` and `Door_Right`. Do not leave duplicate door faces in `Body`.
4. Separate all four wheel assemblies. Prefer named child pieces `Tire`, `Rim`, `Hubcap`, and `Whitewall`. If geometry variants are authored, group them as `Wheel_Classic`, `Wheel_Whitewall`, and `Wheel_Touring`.
5. Separate each physical headlight lens from the body. A housing may remain a sibling, but `Headlight_Left` and `Headlight_Right` should identify the emissive lens geometry and sit at the true lamp centers.
6. Keep seats/leather, dashboard, steering wheel, glass, chrome, and rubber as separate objects or material slots. Remove hidden duplicate shells only after checking all configured camera views.

## Door pivots — critical

Door origins must sit directly on the real hinge axis before export. Do not place the origin at the mesh center.

For each door in Blender:

1. In Edit Mode, select vertices along the upper/lower hinge line and place the 3D Cursor on that line.
2. Return to Object Mode and use **Object → Set Origin → Origin to 3D Cursor**.
3. Apply rotation and scale with **Ctrl+A → Rotation & Scale** while preserving the origin on the hinge.
4. Confirm the local/world vertical hinge axis becomes glTF `y` after export.
5. Test from the closed pose: `Door_Left` opens outward with about **+60° around Y** and `Door_Right` with about **-60° around Y** under this project's -X/-Z/+Z convention.
6. Re-close both doors and verify there is no translation, gap, duplicated surface, or changed rest rotation.

The runtime semantic adapter rotates the authored door nodes around their own origins. It does not guess or repair a bad semantic pivot.

## Materials

Use stable material names where practical:

| Material | Intended setup |
| --- | --- |
| `CarPaint` | PBR base color, roughness about 0.22–0.34, restrained metalness, clearcoat about 0.7–0.9 |
| `Leather` | Non-metal, roughness about 0.55–0.75; optional normal map |
| `Chrome` | Metalness 1, tuned roughness; no baked body color |
| `Rubber` | Near-black, non-metal, high roughness |
| `Glass` | Separate transparent/transmissive material; correct normals and thickness |
| `Lamp` | Normal lens while off; emissive texture/factor that can be raised at runtime |

Do not bake paint, chrome, glass, leather, and rubber into one shared atlas if those regions must remain independently configurable. Use 2K maps for hero surfaces unless a 4K map proves visibly necessary; 512–1K is normally enough for secondary trim.

## Export settings

1. Delete unused cameras, lights, animation tracks, collections, and materials.
2. Apply transforms, recalculate normals, and validate non-manifold/duplicate geometry.
3. Export with Blender's **glTF 2.0** exporter as **GLB**.
4. Enable **Selected Objects** (or a dedicated export collection), **Apply Modifiers**, UVs, normals, tangents when normal maps need them, and materials.
5. Keep **+Y Up** conversion enabled; do not add a second corrective root rotation in Blender or React.
6. Export the uncompressed integration GLB first and verify names, pivots, materials, scale, and all controls.
7. Only after visual approval, apply Meshopt geometry compression and KTX2/Basis textures. Add a runtime decoder only when the delivered file actually uses it.
8. Replace `public/models/classic-car.glb`, run `npm run audit:model`, then run the validation commands in the README.

## Acceptance checklist

- All six camera presets frame the car correctly and OrbitControls still works afterward.
- Both doors complete ten open/close cycles without drift and return to an exact closed alignment.
- Paint never affects glass, chrome, tires, lamps, or interior.
- All four wheel presets/parts are independent and the whitewall is a band, not a white tire.
- Headlight lenses illuminate while housings remain physically plausible; both beams point -X and slightly downward.
- The optimized asset retains mipmaps and visible close-up quality, with no missing texture or decoder errors.

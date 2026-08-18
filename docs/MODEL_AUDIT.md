# Complete source model audit

This is the source-level audit for `public/models/classic-car.glb`, used to make
the runtime mapping reproducible instead of relying on guessed `Object_N` names.

## Asset identity

| Field | Value |
| --- | --- |
| Title | 1924 Ford Model T 3d model with interior |
| Author | shubhankar.arch.3d |
| License | CC BY 4.0 |
| Source | [Sketchfab model](https://sketchfab.com/3d-models/1924-ford-model-t-3d-model-with-interior-895fd0fbc7cc42aab8f3300a85420b91) |
| Exporter | Sketchfab-15.25.0 |
| Format | glTF 2.0 binary (GLB) |
| File size | 16,915,980 bytes (about 16.9 MB) |

## Structure and resources

- One scene: `Sketchfab_Scene`.
- The root `Sketchfab_model` contains the coordinate conversion `(x, y, z) → (x, z, -y)`. It leaves X unchanged. A fresh geometry audit establishes **physical front = -X** and **rear = +X**; the frontend applies `scale: 1.55` and `groundOffset: -0.03` in `CAR_MODEL_CONFIG`.
- Sixteen source renderables: `Object_2` through `Object_17`.
- `Object_2` is an 18-vertex `LineSegments` primitive. `Object_3`–`Object_17`
  are triangle meshes with one primitive each.
- No animations, skins, cameras, or authored semantic node names are present.
- One material: `baked_data`, alpha mode `MASK`, double-sided, with
  `KHR_materials_emissive_strength` at strength 10.
- Three embedded 4096 × 4096 images: baked base color (1,555,441 bytes), baked
  metallic/roughness (312,394 bytes), and baked emissive (23,509 bytes).
- The material has base-color and metallic/roughness textures, an emissive
  factor of `[1, 1, 1]`, and no normal or occlusion texture.
- Raw accessor totals are 307,474 vertices and 430,894 triangles across 16 primitives. There are no Meshopt, Draco, or KTX2 extensions.

## Runtime extraction contract

| Source geometry | Runtime names | Rule |
| --- | --- | --- |
| `Object_10` | `Door_Left_Outer`, `Door_Left_Inner`, `Door_Right_Outer`, `Door_Right_Inner` | Indexed connected components matched by audited local bounds |
| `Object_9` | `Seat_Main` | Indexed connected component matched by audited local bounds |
| `Object_11` | `Seat_Left_Cushion`, `Seat_Left_Back`, `Seat_Right_Cushion` | Indexed connected components matched by audited local bounds |
| `Object_5` | `Headlight_Left`, `Headlight_Right` | Filled circular -X-facing lens components matched by audited local bounds |
| `Object_13` | `Wheel_Rear_Left_Spoke`, `Wheel_Rear_Right_Spoke` | Triangle centroid local-Y sign: positive/negative |
| `Object_14` | `Wheel_Rear_Left_Tire`, `Wheel_Rear_Right_Tire` | Triangle centroid local-Y sign: positive/negative |

The extraction copies every source vertex attribute (`position`, `normal`, and
`uv`) and clones the source material. After rear-wheel splitting, the two paired
source primitives are removed so they cannot render twice. The source body and
canopy residuals remain intact; only the confirmed seat, door, and lamp triangles
are removed from their merged source meshes.

## Physical orientation evidence

- The steering wheel (`Object_17`, source X `-0.230…0.016`) is ahead of the seat center (seat source X roughly `-0.106…0.544`) toward **-X**.
- The front door hinges are on the -X edges of the door panels, matching the same forward direction.
- The independently authored wheel assemblies `Object_7` / `Object_8` sit on the -X axle and are the physical front/steering wheels. The paired `Object_13` / `Object_14` geometry sits on the +X axle and is the physical rear pair.
- The radiator/Ford-script geometry lies at the -X end; the small `Object_4` detail lies at the +X rear.
- The former headlight candidates in `Object_10` have centers near source X `+1.315`; isolation shows tall curved rear-body panels, not circular lamp lenses.
- The real lenses are the two filled discs `Object_5#0` and `Object_5#1` at source X `-1.152`, centered on the two `Object_11` circular bezel rings. Each lens is approximately `0 × 0.174 × 0.181` source units and 128 triangles.

## Site capability contract

- Exterior swatches target `Object_9`, residual `Object_10`, and the extracted
  door panels. The baked maps stay in place; a shader tint makes the swatches
  visible against the dark source texture.
- Interior swatches target the four extracted upholstery pieces plus the
  four-spoke steering wheel.
- Wheel styles target the two independent front assemblies and four independently named rear meshes. Whitewall visibly changes the tire regions; chrome and touring
  change spoke/assembly tint and material scalars.
- The light button targets only the two extracted `Object_5` lens discs. Anchors are derived from the explicit audited forward vector `(-1, 0, 0)`, and every spotlight/glow/halo/beam element uses that same vector. The door button animates the four extracted panels around explicit post-conversion Y-axis hinge groups.
- Every extracted lens owns a separate cloned material; emissive animation cannot affect the residual `Object_5`, body, bezel, or rear geometry. Off-state initialization clears the source material's baked emissive strength while preserving its base maps and reflections.
- Glass stays isolated in `Object_16`; chrome details stay outside body paint.
- `dashboard` and `taillights` remain empty because no unambiguous standalone
  source component was confirmed for those two semantic groups.
- No rear light, red emissive mesh, or synthetic taillight is created for the supplied GLB.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modelPath = resolve(process.argv[2] ?? 'public/models/classic-car.glb');
const bytes = readFileSync(modelPath);

if (bytes.toString('utf8', 0, 4) !== 'glTF') {
  throw new Error(`${modelPath} is not a binary glTF file.`);
}

const jsonLength = bytes.readUInt32LE(12);
const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
const binaryStart = 20 + jsonLength + 8;
const accessors = json.accessors ?? [];

const meshRows = (json.meshes ?? []).flatMap((mesh, meshIndex) => (
  mesh.primitives.map((primitive, primitiveIndex) => {
    const position = accessors[primitive.attributes?.POSITION];
    const indices = accessors[primitive.indices];
    const mode = primitive.mode ?? 4;
    const indexCount = indices?.count ?? position?.count ?? 0;
    return {
      node: json.nodes?.find((node) => node.mesh === meshIndex)?.name ?? '(unattached)',
      mesh: mesh.name ?? `Mesh_${meshIndex}`,
      primitive: primitiveIndex,
      mode,
      vertices: position?.count ?? 0,
      triangles: mode === 4 ? indexCount / 3 : 0,
      material: json.materials?.[primitive.material]?.name ?? '(none)',
      min: position?.min,
      max: position?.max,
    };
  })
));

const images = (json.images ?? []).map((image, index) => {
  const view = json.bufferViews?.[image.bufferView];
  const start = binaryStart + (view?.byteOffset ?? 0);
  const isPng = image.mimeType === 'image/png';
  return {
    index,
    mimeType: image.mimeType ?? '(external)',
    bytes: view?.byteLength ?? 0,
    width: isPng ? bytes.readUInt32BE(start + 16) : null,
    height: isPng ? bytes.readUInt32BE(start + 20) : null,
  };
});

const totals = meshRows.reduce(
  (result, row) => ({
    vertices: result.vertices + row.vertices,
    triangles: result.triangles + row.triangles,
  }),
  { vertices: 0, triangles: 0 },
);

console.log(JSON.stringify({
  path: modelPath,
  fileBytes: bytes.length,
  generator: json.asset?.generator,
  scene: json.scenes?.[json.scene ?? 0]?.name,
  root: json.nodes?.[json.scenes?.[json.scene ?? 0]?.nodes?.[0] ?? -1],
  extensionsUsed: json.extensionsUsed ?? [],
  counts: {
    nodes: json.nodes?.length ?? 0,
    meshes: json.meshes?.length ?? 0,
    primitives: meshRows.length,
    materials: json.materials?.length ?? 0,
    images: images.length,
    animations: json.animations?.length ?? 0,
    skins: json.skins?.length ?? 0,
    ...totals,
  },
  images,
  meshes: meshRows,
}, null, 2));

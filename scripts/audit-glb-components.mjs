import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modelPath = resolve(process.argv[2] ?? 'public/models/classic-car.glb');
const nodeName = process.argv[3] ?? 'Object_10';
const minimumTriangles = Number(process.argv[4] ?? 100);
const bytes = readFileSync(modelPath);

if (bytes.toString('utf8', 0, 4) !== 'glTF') {
  throw new Error(`${modelPath} is not a binary glTF file.`);
}

const jsonLength = bytes.readUInt32LE(12);
const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
const binaryHeader = 20 + jsonLength;
const binaryStart = binaryHeader + 8;
const targetNode = json.nodes?.find((node) => node.name === nodeName);
const mesh = targetNode?.mesh === undefined ? null : json.meshes?.[targetNode.mesh];

if (!targetNode || !mesh) {
  throw new Error(`Node ${nodeName} with an attached mesh was not found.`);
}

const componentSizes = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
};

const typeSizes = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
};

function readComponent(offset, componentType) {
  if (componentType === 5120) return bytes.readInt8(offset);
  if (componentType === 5121) return bytes.readUInt8(offset);
  if (componentType === 5122) return bytes.readInt16LE(offset);
  if (componentType === 5123) return bytes.readUInt16LE(offset);
  if (componentType === 5125) return bytes.readUInt32LE(offset);
  if (componentType === 5126) return bytes.readFloatLE(offset);
  throw new Error(`Unsupported accessor component type: ${componentType}`);
}

function accessorReader(accessorIndex) {
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView];
  if (!accessor || !view || accessor.sparse) {
    throw new Error(`Accessor ${accessorIndex} is missing, sparse, or has no buffer view.`);
  }
  const componentSize = componentSizes[accessor.componentType];
  const itemSize = typeSizes[accessor.type];
  if (!componentSize || !itemSize) throw new Error(`Unsupported accessor ${accessorIndex}.`);
  const stride = view.byteStride ?? componentSize * itemSize;
  const start = binaryStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  return {
    count: accessor.count,
    itemSize,
    get(index, component = 0) {
      return readComponent(start + index * stride + component * componentSize, accessor.componentType);
    },
  };
}

function rounded(values) {
  return values.map((value) => Number(value.toFixed(6)));
}

const reports = mesh.primitives.flatMap((primitive, primitiveIndex) => {
  if ((primitive.mode ?? 4) !== 4 || primitive.indices === undefined || primitive.attributes?.POSITION === undefined) {
    return [];
  }
  const positions = accessorReader(primitive.attributes.POSITION);
  const indices = accessorReader(primitive.indices);
  const parent = Array.from({ length: positions.count }, (_, index) => index);
  const find = (index) => {
    let root = index;
    while (parent[root] !== root) root = parent[root];
    while (parent[index] !== index) {
      const next = parent[index];
      parent[index] = root;
      index = next;
    }
    return root;
  };
  const union = (left, right) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot;
  };

  for (let offset = 0; offset + 2 < indices.count; offset += 3) {
    const a = indices.get(offset);
    const b = indices.get(offset + 1);
    const c = indices.get(offset + 2);
    union(a, b);
    union(b, c);
  }

  const components = new Map();
  for (let offset = 0; offset + 2 < indices.count; offset += 3) {
    const triangle = [indices.get(offset), indices.get(offset + 1), indices.get(offset + 2)];
    const root = find(triangle[0]);
    const component = components.get(root) ?? {
      triangles: 0,
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };
    component.triangles += 1;
    triangle.forEach((vertex) => {
      for (let axis = 0; axis < 3; axis += 1) {
        const value = positions.get(vertex, axis);
        component.min[axis] = Math.min(component.min[axis], value);
        component.max[axis] = Math.max(component.max[axis], value);
      }
    });
    components.set(root, component);
  }

  return [...components.values()]
    .sort((left, right) => right.triangles - left.triangles)
    .map((component, rank) => {
      const center = component.min.map((value, axis) => (value + component.max[axis]) * 0.5);
      const dimensions = component.min.map((value, axis) => component.max[axis] - value);
      return {
        id: `${nodeName}#${rank}`,
        primitive: primitiveIndex,
        triangles: component.triangles,
        min: rounded(component.min),
        max: rounded(component.max),
        center: rounded(center),
        dimensions: rounded(dimensions),
      };
    })
    .filter((component) => component.triangles >= minimumTriangles);
});

console.log(JSON.stringify({
  path: modelPath,
  node: nodeName,
  minimumTriangles,
  componentCount: reports.length,
  components: reports,
}, null, 2));

import { BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, Object3D } from 'three';
import type { Material } from 'three';
import type { MeshComponentMapping, MeshRegionMapping } from '../experience/car/modelMeshMap';
import type { WheelStyleId } from '../types';

type ControlledMaterial = Material & {
  color?: Color;
  emissive?: Color;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  envMapIntensity?: number;
  map?: unknown;
  metalnessMap?: unknown;
  roughnessMap?: unknown;
};

const warnedMissingMeshes = new Set<string>();

export function normalizedName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function nameMatches(name: string, aliases: readonly string[]): boolean {
  const normalized = normalizedName(name);
  return aliases.some((alias) => {
    const candidate = normalizedName(alias);
    return normalized === candidate || normalized.includes(candidate) || candidate.includes(normalized);
  });
}

export function findNamedObjects(root: Object3D, aliases: readonly string[]): Object3D[] {
  const matches: Object3D[] = [];
  root.traverse((object) => {
    if (nameMatches(object.name, aliases)) matches.push(object);
  });
  return matches;
}

export function findMappedObjects(root: Object3D, names: readonly string[]): Object3D[] {
  if (names.length === 0) return [];
  const expected = new Set(names.map(normalizedName));
  const matches: Object3D[] = [];
  root.traverse((object) => {
    if (expected.has(normalizedName(object.name))) matches.push(object);
  });
  return matches;
}

export function isMesh(object: Object3D): object is Mesh {
  return object instanceof Mesh || object.type === 'SkinnedMesh';
}

export function cloneMeshMaterials(root: Object3D): void {
  root.traverse((object) => {
    if (!isMesh(object)) return;
    if (Array.isArray(object.material)) {
      object.material = object.material.map((material) => material.clone());
    } else {
      object.material = object.material.clone();
    }
    object.userData.midnightOwnsMaterial = true;
    object.castShadow = true;
    object.receiveShadow = true;
  });
}

export interface MeshTriangleComponent {
  triangleIndices: number[];
  min: [number, number, number];
  max: [number, number, number];
}

export function findTriangleComponents(geometry: BufferGeometry): MeshTriangleComponent[] {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  if (!(position instanceof BufferAttribute) || !index) return [];

  const parent = Array.from({ length: position.count }, (_, vertexIndex) => vertexIndex);
  const find = (vertexIndex: number): number => {
    let root = vertexIndex;
    while (parent[root] !== root) root = parent[root];
    while (parent[vertexIndex] !== vertexIndex) {
      const next = parent[vertexIndex];
      parent[vertexIndex] = root;
      vertexIndex = next;
    }
    return root;
  };
  const union = (left: number, right: number) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot;
  };

  for (let offset = 0; offset + 2 < index.count; offset += 3) {
    const a = index.getX(offset);
    const b = index.getX(offset + 1);
    const c = index.getX(offset + 2);
    union(a, b);
    union(b, c);
  }

  const components = new Map<number, MeshTriangleComponent>();
  for (let offset = 0; offset + 2 < index.count; offset += 3) {
    const root = find(index.getX(offset));
    const component = components.get(root) ?? {
      triangleIndices: [],
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };
    component.triangleIndices.push(offset / 3);
    for (let triangleVertex = 0; triangleVertex < 3; triangleVertex += 1) {
      const vertex = index.getX(offset + triangleVertex);
      for (let axis = 0; axis < 3; axis += 1) {
        const value = position.getComponent(vertex, axis);
        component.min[axis] = Math.min(component.min[axis], value);
        component.max[axis] = Math.max(component.max[axis], value);
      }
    }
    components.set(root, component);
  }
  return [...components.values()];
}

function boundsMatch(component: MeshTriangleComponent, mapping: MeshComponentMapping): boolean {
  const axes = ['x', 'y', 'z'] as const;
  return axes.every((axis, index) => (
    Math.abs(component.min[index] - mapping.min[axis]) <= mapping.tolerance
    && Math.abs(component.max[index] - mapping.max[axis]) <= mapping.tolerance
  ));
}

export function geometryForTriangles(source: BufferGeometry, triangleIndices: readonly number[]): BufferGeometry {
  const index = source.getIndex();
  const geometry = new BufferGeometry();
  if (!index) return geometry;
  const sourceAttributes = Object.keys(source.attributes)
    .map((name) => [name, source.getAttribute(name)] as const)
    .filter((entry): entry is readonly [string, BufferAttribute] => entry[1] instanceof BufferAttribute);

  sourceAttributes.forEach(([name, attribute]) => {
    const output = new Float32Array(triangleIndices.length * 3 * attribute.itemSize);
    triangleIndices.forEach((triangleIndex, outputTriangle) => {
      for (let triangleVertex = 0; triangleVertex < 3; triangleVertex += 1) {
        const sourceVertex = index.getX(triangleIndex * 3 + triangleVertex);
        for (let component = 0; component < attribute.itemSize; component += 1) {
          output[(outputTriangle * 3 + triangleVertex) * attribute.itemSize + component] = attribute.getComponent(sourceVertex, component);
        }
      }
    });
    geometry.setAttribute(name, new BufferAttribute(output, attribute.itemSize, attribute.normalized));
  });
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function cloneMaterial(material: Material | Material[]): Material | Material[] {
  return Array.isArray(material) ? material.map((item) => item.clone()) : material.clone();
}

/**
 * Extracts named semantic parts from an indexed, merged GLB mesh. This is used
 * only for the four confirmed Model T door components; arbitrary bounds are
 * never inferred at runtime.
 */
export function extractMappedMeshComponents(root: Object3D, mappings: readonly MeshComponentMapping[]): Object3D[] {
  const bySource = new Map<string, MeshComponentMapping[]>();
  mappings.forEach((mapping) => {
    const current = bySource.get(mapping.source) ?? [];
    current.push(mapping);
    bySource.set(mapping.source, current);
  });

  const created: Object3D[] = [];
  bySource.forEach((sourceMappings) => {
    const source = findMappedObjects(root, [sourceMappings[0].source]).find(isMesh);
    if (!source || !(source.geometry instanceof BufferGeometry)) return;
    const components = findTriangleComponents(source.geometry);
    const matched = sourceMappings.map((mapping) => ({ mapping, component: components.find((component) => boundsMatch(component, mapping)) }));
    if (matched.some((entry) => !entry.component)) return;

    const selected = new Set(matched.flatMap((entry) => entry.component?.triangleIndices ?? []));
    const allTriangles = Array.from({ length: (source.geometry.getIndex()?.count ?? 0) / 3 }, (_, index) => index);
    const remainder = allTriangles.filter((triangleIndex) => !selected.has(triangleIndex));
    const originalGeometry = source.geometry;
    source.geometry = geometryForTriangles(originalGeometry, remainder);
    source.userData.midnightOwnsGeometry = true;
    matched.forEach(({ mapping, component }) => {
      if (!component || !source.parent) return;
      const part = new Mesh(geometryForTriangles(originalGeometry, component.triangleIndices), cloneMaterial(source.material));
      part.name = mapping.name;
      part.position.copy(source.position);
      part.quaternion.copy(source.quaternion);
      part.scale.copy(source.scale);
      part.castShadow = source.castShadow;
      part.receiveShadow = source.receiveShadow;
      part.userData.midnightSourceName = source.name;
      part.userData.midnightOwnsGeometry = true;
      part.userData.midnightOwnsMaterial = true;
      source.parent.add(part);
      created.push(part);
    });
  });
  return created;
}

/**
 * Development-only helper for inspecting a ranked connected component from a
 * merged mesh. The rank is based on triangle count, descending, which makes it
 * stable enough for visual audit while keeping semantic production mappings
 * explicit in modelMeshMap.ts.
 */
export function extractMeshComponentByRank(root: Object3D, sourceName: string, rank: number): Mesh | null {
  const source = findMappedObjects(root, [sourceName]).find(isMesh);
  if (!source || !(source.geometry instanceof BufferGeometry)) return null;
  const components = findTriangleComponents(source.geometry).sort((left, right) => right.triangleIndices.length - left.triangleIndices.length);
  const component = components[rank];
  if (!component || !source.parent) return null;
  const part = new Mesh(geometryForTriangles(source.geometry, component.triangleIndices), cloneMaterial(source.material));
  part.name = `DebugComponent_${sourceName}_${rank}`;
  part.position.copy(source.position);
  part.quaternion.copy(source.quaternion);
  part.scale.copy(source.scale);
  part.castShadow = source.castShadow;
  part.receiveShadow = source.receiveShadow;
  part.userData.midnightSourceName = source.name;
  source.parent.add(part);
  return part;
}

/**
 * Splits a merged primitive into deterministic spatial regions. The Model T
 * rear spoke/tire primitives contain one complete disconnected wheel on each
 * side; their local Y sign is the audited left/right boundary.
 */
export function extractMappedMeshRegions(root: Object3D, mappings: readonly MeshRegionMapping[]): Object3D[] {
  const bySource = new Map<string, MeshRegionMapping[]>();
  mappings.forEach((mapping) => {
    const current = bySource.get(mapping.source) ?? [];
    current.push(mapping);
    bySource.set(mapping.source, current);
  });

  const created: Object3D[] = [];
  bySource.forEach((sourceMappings, sourceName) => {
    const source = findMappedObjects(root, [sourceName]).find(isMesh);
    if (!source || !(source.geometry instanceof BufferGeometry)) return;
    const index = source.geometry.getIndex();
    const position = source.geometry.getAttribute('position');
    if (!index || !(position instanceof BufferAttribute) || index.count < 3) return;

    const axisIndex = (axis: MeshRegionMapping['axis']) => axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const triangles = new Map<string, number[]>();
    sourceMappings.forEach((mapping) => triangles.set(mapping.name, []));
    for (let offset = 0; offset + 2 < index.count; offset += 3) {
      let centroid = 0;
      const mappingAxis = axisIndex(sourceMappings[0].axis);
      for (let triangleVertex = 0; triangleVertex < 3; triangleVertex += 1) {
        centroid += position.getComponent(index.getX(offset + triangleVertex), mappingAxis) / 3;
      }
      sourceMappings.forEach((mapping) => {
        const coordinate = centroid - mapping.threshold;
        const matches = mapping.side === 'positive' ? coordinate >= 0 : coordinate < 0;
        if (matches) triangles.get(mapping.name)?.push(offset / 3);
      });
    }

    const originalGeometry = source.geometry;
    const selected = new Set([...triangles.values()].flat());
    const allTriangles = Array.from({ length: index.count / 3 }, (_, triangleIndex) => triangleIndex);
    const remainder = allTriangles.filter((triangleIndex) => !selected.has(triangleIndex));
    source.geometry = geometryForTriangles(originalGeometry, remainder);
    source.userData.midnightOwnsGeometry = true;
    sourceMappings.forEach((mapping) => {
      const triangleIndices = triangles.get(mapping.name) ?? [];
      if (triangleIndices.length === 0 || !source.parent) return;
      const part = new Mesh(geometryForTriangles(originalGeometry, triangleIndices), cloneMaterial(source.material));
      part.name = mapping.name;
      part.position.copy(source.position);
      part.quaternion.copy(source.quaternion);
      part.scale.copy(source.scale);
      part.castShadow = source.castShadow;
      part.receiveShadow = source.receiveShadow;
      part.userData.midnightSourceName = source.name;
      part.userData.midnightOwnsGeometry = true;
      part.userData.midnightOwnsMaterial = true;
      source.parent.add(part);
      created.push(part);
    });
    if (remainder.length === 0 && source.parent) {
      source.parent.remove(source);
      source.geometry.dispose();
      const sourceMaterials = Array.isArray(source.material) ? source.material : [source.material];
      sourceMaterials.forEach((material) => material.dispose());
    }
  });
  return created;
}

export function eachMaterial(object: Object3D, callback: (material: Material) => void): void {
  if (!isMesh(object)) return;
  if (Array.isArray(object.material)) {
    object.material.forEach(callback);
  } else {
    callback(object.material);
  }
}

export function applyPaint(object: Object3D, hex: string): void {
  eachMaterial(object, (material) => {
    const controlled = material as ControlledMaterial;
    const hasBakedMap = Boolean(controlled.map);
    controlled.color?.set(hasBakedMap ? '#ffffff' : hex);
    if (hasBakedMap) installTextureTint(material, hex, 0.84);
    if (controlled.metalness !== undefined) controlled.metalness = controlled.metalnessMap ? 0.72 : 0.56;
    if (controlled.roughness !== undefined) controlled.roughness = controlled.roughnessMap ? 0.58 : 0.26;
    if (controlled.clearcoat !== undefined) controlled.clearcoat = 0.82;
    if (controlled.clearcoatRoughness !== undefined) controlled.clearcoatRoughness = 0.14;
    if (controlled.envMapIntensity !== undefined) controlled.envMapIntensity = 1.15;
    material.needsUpdate = true;
  });
}

/**
 * The supplied GLB uses a very dark baked base-color map. A plain
 * MeshStandardMaterial.color assignment is therefore technically applied but
 * almost invisible because Three.js multiplies the tint by that map. This
 * small shader addition keeps the original map/UVs and blends a configurable
 * paint tint over its baked detail so the exterior swatches remain visible.
 */
function installTextureTint(material: Material, hex: string, strength: number): void {
  const state = material.userData as {
    midnightTintColor?: Color;
    midnightTintStrength?: number;
    midnightTintShader?: { uniforms: Record<string, { value: unknown }> };
    midnightTintInstalled?: boolean;
  };
  state.midnightTintColor ??= new Color();
  state.midnightTintColor.set(hex);
  state.midnightTintStrength = strength;

  const shader = state.midnightTintShader;
  if (shader?.uniforms.midnightTintColor) {
    (shader.uniforms.midnightTintColor.value as Color).set(hex);
    shader.uniforms.midnightTintStrength.value = strength;
    return;
  }
  if (state.midnightTintInstalled) return;

  const originalOnBeforeCompile = material.onBeforeCompile.bind(material);
  const originalCacheKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (compiledShader, renderer) => {
    originalOnBeforeCompile(compiledShader, renderer);
    compiledShader.uniforms.midnightTintColor = { value: state.midnightTintColor };
    compiledShader.uniforms.midnightTintStrength = { value: state.midnightTintStrength };
    compiledShader.fragmentShader = compiledShader.fragmentShader.replace(
      'void main() {',
      'uniform vec3 midnightTintColor;\nuniform float midnightTintStrength;\nvoid main() {'
    );
    compiledShader.fragmentShader = compiledShader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float midnightBakedLuma = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.012);
      vec3 midnightDetail = clamp(diffuseColor.rgb / midnightBakedLuma, vec3(0.72), vec3(1.28));
      float midnightTone = mix(0.42, 1.45, smoothstep(0.01, 0.72, midnightBakedLuma));
      vec3 midnightTinted = max(midnightTintColor, vec3(0.005)) * midnightTone;
      midnightTinted *= mix(vec3(1.0), midnightDetail, 0.28);
      diffuseColor.rgb = mix(diffuseColor.rgb, midnightTinted, midnightTintStrength);`
    );
    state.midnightTintShader = compiledShader;
  };
  material.customProgramCacheKey = () => `${originalCacheKey()}|midnight-texture-tint-v2`;
  state.midnightTintInstalled = true;
  material.needsUpdate = true;
}

export function applyInterior(object: Object3D, hex: string): void {
  eachMaterial(object, (material) => {
    const controlled = material as ControlledMaterial;
    const hasBakedMap = Boolean(controlled.map);
    controlled.color?.set(hasBakedMap ? '#ffffff' : hex);
    if (hasBakedMap) installTextureTint(material, hex, 0.68);
    if (controlled.roughness !== undefined) controlled.roughness = controlled.roughnessMap ? 0.92 : 0.64;
    if (controlled.metalness !== undefined) controlled.metalness = controlled.metalnessMap ? 0.22 : 0.06;
    if (controlled.clearcoat !== undefined) controlled.clearcoat = 0.12;
    if (controlled.clearcoatRoughness !== undefined) controlled.clearcoatRoughness = 0.46;
    material.needsUpdate = true;
  });
}

/**
 * Turns the audited headlight meshes into actual light sources as well as
 * positioning the external beam rig. The original GLB keeps the lamp glass
 * in a shared baked material, so changing only scene lights leaves the lens
 * visually dark; this state damps the lens to zero when off and to a
 * controlled warm emissive value when on.
 */
const HEADLIGHT_EMISSIVE_ON = new Color('#fff0bd');
const HEADLIGHT_EMISSIVE_OFF = new Color('#000000');

/** Prevents the source material's baked emissive strength from flashing while the lamps are off. */
export function initializeHeadlightMaterials(objects: readonly Object3D[]): void {
  objects.forEach((object) => {
    eachMaterial(object, (material) => {
      const controlled = material as ControlledMaterial;
      if (!controlled.emissive) return;
      controlled.emissive.copy(HEADLIGHT_EMISSIVE_OFF);
      controlled.emissiveIntensity = 0;
      material.needsUpdate = true;
    });
  });
}

export function animateHeadlightMaterials(objects: readonly Object3D[], enabled: boolean, delta: number): void {
  objects.forEach((object) => {
    eachMaterial(object, (material) => {
      const controlled = material as ControlledMaterial;

      if (controlled.emissive) {
        controlled.emissive.lerp(enabled ? HEADLIGHT_EMISSIVE_ON : HEADLIGHT_EMISSIVE_OFF, 1 - Math.exp(-delta * 8));
        controlled.emissiveIntensity = MathUtils.damp(
          controlled.emissiveIntensity ?? 0,
          enabled ? 2.8 : 0,
          6.5,
          delta,
        );
      }
    });
  });
}

const WHEEL_STYLE_COLORS: Record<WheelStyleId, { spoke: string; tire: string; assembly: string }> = {
  'classic-chrome': { spoke: '#c9c7bf', tire: '#171819', assembly: '#77736b' },
  'vintage-whitewall': { spoke: '#9c7d55', tire: '#181817', assembly: '#675b4d' },
  'dark-touring': { spoke: '#2c3033', tire: '#111314', assembly: '#202326' },
};

export function applyWheelStyle(object: Object3D, style: WheelStyleId): void {
  const colors = WHEEL_STYLE_COLORS[style];
  const name = object.name.toLowerCase();
  if (name.includes('whitewall')) object.visible = style === 'vintage-whitewall';
  const color = name.includes('spoke') ? colors.spoke : name.includes('tire') ? colors.tire : colors.assembly;
  eachMaterial(object, (material) => {
    const controlled = material as ControlledMaterial;
    const isTire = name.includes('tire');
    const isSpoke = name.includes('spoke') || name.includes('rim') || name.includes('hub');
    const hasBakedMap = Boolean(controlled.map);
    controlled.color?.set(hasBakedMap ? '#ffffff' : color);
    if (hasBakedMap) {
      const tintStrength = style === 'dark-touring' ? (isTire ? 0.82 : 0.94) : style === 'vintage-whitewall' ? 0.8 : 0.72;
      installTextureTint(material, color, tintStrength);
    }
    if (controlled.metalness !== undefined) {
      controlled.metalness = isTire ? 0.04 : style === 'dark-touring' ? 0.48 : isSpoke ? 0.9 : 0.68;
    }
    if (controlled.roughness !== undefined) {
      controlled.roughness = isTire ? 0.94 : style === 'dark-touring' ? 0.5 : isSpoke ? 0.28 : 0.58;
    }
    if (controlled.envMapIntensity !== undefined) controlled.envMapIntensity = style === 'dark-touring' ? 0.72 : 1.05;
    material.needsUpdate = true;
  });
}

export function warnMissingMesh(label: string, aliases: readonly string[]): void {
  if (!import.meta.env.DEV || warnedMissingMeshes.has(label)) return;
  warnedMissingMeshes.add(label);
  const detail = aliases.length > 0 ? `Tried: ${aliases.join(', ')}` : 'No confirmed mapping is configured.';
  console.warn(`[Midnight Classics] Optional ${label} mesh not found. ${detail}`);
}

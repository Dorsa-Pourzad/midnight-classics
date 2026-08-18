import { Box3, Mesh, Object3D, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { findTriangleComponents, isMesh } from '../../car/meshUtils';
import type { MeshComponentReport, MeshReport } from '../debug/useCarDebugStore';

function toVec3(vector: Vector3) {
  return { x: vector.x, y: vector.y, z: vector.z };
}

export type RenderableObject = Object3D & { geometry?: BufferGeometry; material: Material | Material[] };

export function isRenderableObject(object: Object3D): object is RenderableObject {
  return object instanceof Mesh || object.type === 'SkinnedMesh' || object.type === 'Line' || object.type === 'LineSegments' || object.type === 'Points';
}

export function collectMeshReports(root: Object3D): MeshReport[] {
  root.updateMatrixWorld(true);
  const reports: MeshReport[] = [];
  root.traverse((object) => {
    if (!isRenderableObject(object)) return;
    const bounds = new Box3().setFromObject(object);
    const dimensions = new Vector3();
    const position = new Vector3();
    bounds.getSize(dimensions);
    object.getWorldPosition(position);
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    reports.push({
      name: object.name || '(unnamed renderable)',
      objectType: object.type,
      geometryName: object.geometry?.name || '(unnamed geometry)',
      materialName: material?.name || '(unnamed material)',
      worldPosition: toVec3(position),
      boundsMin: toVec3(bounds.min),
      boundsMax: toVec3(bounds.max),
      dimensions: toVec3(dimensions),
      vertexCount: object.geometry?.attributes?.position?.count ?? 0,
    });
  });
  return reports.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

export function collectMeshComponentReports(root: Object3D, minimumTriangles = 400): MeshComponentReport[] {
  root.updateMatrixWorld(true);
  const reports: MeshComponentReport[] = [];
  root.traverse((object) => {
    if (!isMesh(object) || !object.geometry?.isBufferGeometry) return;
    const components = findTriangleComponents(object.geometry)
      .sort((left, right) => right.triangleIndices.length - left.triangleIndices.length);
    components.forEach((component, rank) => {
      if (component.triangleIndices.length < minimumTriangles) return;
      const bounds = new Box3(
        new Vector3(...component.min),
        new Vector3(...component.max),
      ).applyMatrix4(object.matrixWorld);
      const dimensions = new Vector3();
      bounds.getSize(dimensions);
      reports.push({
        id: `${object.name}#${rank}`,
        source: object.name,
        rank,
        triangleCount: component.triangleIndices.length,
        vertexCount: component.triangleIndices.length * 3,
        boundsMin: toVec3(bounds.min),
        boundsMax: toVec3(bounds.max),
        dimensions: toVec3(dimensions),
      });
    });
  });
  return reports.sort((a, b) => a.source.localeCompare(b.source, undefined, { numeric: true }) || a.rank - b.rank);
}

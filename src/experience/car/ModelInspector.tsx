import { useEffect } from 'react';
import { Color, Material, Object3D } from 'three';
import { extractMeshComponentByRank } from '../../car/meshUtils';
import { useCarDebugStore } from '../debug/useCarDebugStore';
import { collectMeshComponentReports, collectMeshReports, isRenderableObject, type RenderableObject } from './meshInspectorUtils';

function cloneMaterial(material: Material): Material {
  const clone = material.clone();
  const withColor = clone as Material & {
    color?: Color;
    emissive?: Color;
    emissiveIntensity?: number;
    wireframe?: boolean;
    map?: unknown;
    metalnessMap?: unknown;
    roughnessMap?: unknown;
  };
  // Debug highlight must remain legible even when the source is a dark baked
  // texture. This only affects the temporary cloned material.
  if ('map' in withColor) withColor.map = null;
  if ('metalnessMap' in withColor) withColor.metalnessMap = null;
  if ('roughnessMap' in withColor) withColor.roughnessMap = null;
  withColor.color?.set('#d7b77b');
  withColor.emissive?.set('#d7b77b');
  if (withColor.emissiveIntensity !== undefined) withColor.emissiveIntensity = 0.8;
  if (withColor.wireframe !== undefined) withColor.wireframe = true;
  return clone;
}

/** Development-only visual tooling. It restores all visibility/material changes on cleanup. */
export function ModelInspector({ root, minimumComponentTriangles = 400 }: { root: Object3D; minimumComponentTriangles?: number }) {
  const selectedMesh = useCarDebugStore((state) => state.selectedMesh);
  const isolatedMesh = useCarDebugStore((state) => state.isolatedMesh);
  const selectedComponent = useCarDebugStore((state) => state.selectedComponent);
  const isolatedComponent = useCarDebugStore((state) => state.isolatedComponent);
  const setReports = useCarDebugStore((state) => state.setMeshReports);
  const setComponentReports = useCarDebugStore((state) => state.setComponentReports);

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const reports = collectMeshReports(root);
    const componentReports = collectMeshComponentReports(root, minimumComponentTriangles);
    setReports(reports);
    setComponentReports(componentReports);
    // eslint-disable-next-line no-console
    console.table(reports.map(({ name, objectType, geometryName, materialName, dimensions, vertexCount }) => ({
      name,
      type: objectType,
      geometry: geometryName,
      material: materialName,
      dimensions: `${dimensions.x.toFixed(3)} × ${dimensions.y.toFixed(3)} × ${dimensions.z.toFixed(3)}`,
      vertices: vertexCount,
    })));
    return undefined;
  }, [minimumComponentTriangles, root, setComponentReports, setReports]);

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const originalMaterials = new Map<RenderableObject, Material | Material[]>();
    const originalVisibility = new Map<Object3D, boolean>();
    let componentMesh: RenderableObject | null = null;
    root.traverse((object) => {
      if (!isRenderableObject(object)) return;
      originalVisibility.set(object, object.visible);
      if (isolatedMesh && object.name !== isolatedMesh) object.visible = false;
      if (selectedMesh && object.name === selectedMesh) {
        originalMaterials.set(object, object.material);
        object.material = Array.isArray(object.material) ? object.material.map(cloneMaterial) : cloneMaterial(object.material);
      }
    });
    if (isolatedComponent) {
      const separator = isolatedComponent.lastIndexOf('#');
      const source = separator >= 0 ? isolatedComponent.slice(0, separator) : '';
      const rank = separator >= 0 ? Number(isolatedComponent.slice(separator + 1)) : NaN;
      if (source && Number.isInteger(rank)) {
        componentMesh = extractMeshComponentByRank(root, source, rank);
        if (componentMesh) {
          originalVisibility.forEach((_, mesh) => { mesh.visible = false; });
          componentMesh.material = Array.isArray(componentMesh.material)
            ? componentMesh.material.map(cloneMaterial)
            : cloneMaterial(componentMesh.material);
          componentMesh.visible = true;
        }
      }
    } else if (isolatedMesh) {
      originalVisibility.forEach((_, object) => {
        object.visible = object.name === isolatedMesh;
      });
    }
    return () => {
      originalMaterials.forEach((material, mesh) => {
        const current = mesh.material;
        mesh.material = material;
        if (Array.isArray(current)) current.forEach((item) => item.dispose());
        else current.dispose();
      });
      originalVisibility.forEach((visible, mesh) => {
        mesh.visible = visible;
      });
      if (componentMesh) {
        const material = componentMesh.material;
        componentMesh.parent?.remove(componentMesh);
        componentMesh.geometry?.dispose();
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material.dispose();
      }
    };
  }, [isolatedComponent, isolatedMesh, root, selectedComponent, selectedMesh]);

  return null;
}

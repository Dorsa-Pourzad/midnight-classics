import { Group, MathUtils, Object3D } from 'three';
import type { DoorHingeConfig } from '../experience/car/modelMeshMap';
import { findMappedObjects } from './meshUtils';

export interface RuntimeDoorHinge {
  pivot: Object3D;
  config: DoorHingeConfig;
  closedAngle: number;
  ownsPivot: boolean;
}

/**
 * Creates a real hinge group and attaches mapped door meshes while preserving
 * their world matrices. The mesh origin is never used as a guessed hinge.
 */
export function attachDoorHinge(root: Object3D, config: DoorHingeConfig, name: string): RuntimeDoorHinge | null {
  const meshes = findMappedObjects(root, config.meshes);
  if (meshes.length === 0) return null;
  root.updateMatrixWorld(true);
  const group = new Group();
  group.name = name;
  group.position.set(config.hingePosition.x, config.hingePosition.y, config.hingePosition.z);
  root.add(group);
  meshes.forEach((mesh) => group.attach(mesh));
  return { pivot: group, config, closedAngle: 0, ownsPivot: true };
}

/** Uses a semantic GLB door's authored origin as its physical hinge pivot. */
export function useAuthoredDoorHinge(door: Object3D, config: DoorHingeConfig): RuntimeDoorHinge {
  return {
    pivot: door,
    config,
    closedAngle: door.rotation[config.axis],
    ownsPivot: false,
  };
}

export function disposeDoorHinge(root: Object3D, hinge: RuntimeDoorHinge): void {
  hinge.pivot.rotation[hinge.config.axis] = hinge.closedAngle;
  if (!hinge.ownsPivot) return;
  root.updateMatrixWorld(true);
  const children = [...hinge.pivot.children];
  children.forEach((child) => root.attach(child));
  root.remove(hinge.pivot);
}

export function animateDoorHinge(hinge: RuntimeDoorHinge, open: boolean, delta: number): void {
  const target = hinge.closedAngle + (open ? hinge.config.openAngle * hinge.config.openDirection : 0);
  const current = hinge.pivot.rotation[hinge.config.axis];
  const next = MathUtils.damp(current, target, 5.2, delta);
  hinge.pivot.rotation[hinge.config.axis] = Math.abs(next - target) < 0.0001 ? target : next;
}

import { Box3, Object3D, Vector3 } from 'three';
import type { Material } from 'three';
import type { WheelStyleId } from '../../types';
import {
  attachDoorHinge,
  useAuthoredDoorHinge,
  type RuntimeDoorHinge,
} from '../../car/DoorHinge';
import {
  cloneMeshMaterials,
  extractMappedMeshComponents,
  extractMappedMeshRegions,
  findMappedObjects,
  isMesh,
} from '../../car/meshUtils';
import {
  CAR_MODEL_ORIENTATION,
  DOOR_COMPONENTS,
  DOOR_HINGES,
  HEADLIGHT_COMPONENTS,
  INTERIOR_COMPONENTS,
  MODEL_MESH_MAP,
  REAR_WHEEL_REGIONS,
  type DoorHingeConfig,
} from './modelMeshMap';

export type CarModelFormat = 'legacy-merged' | 'semantic';

export interface WheelAnchor {
  position: [number, number, number];
  radius: number;
  side: 'left' | 'right';
}

export interface CarHotspotAnchors {
  door: [number, number, number] | null;
  headlights: [number, number, number] | null;
}

export interface CarModelParts {
  body: Object3D[];
  leftDoor: Object3D[];
  rightDoor: Object3D[];
  interior: Object3D[];
  wheelGroups: Object3D[][];
  wheelVariants: Partial<Record<WheelStyleId, Object3D[]>>;
  headlights: Object3D[];
  glass: Object3D[];
  chrome: Object3D[];
}

export interface DoorHingeOverrides {
  left?: DoorHingeConfig;
  right?: DoorHingeConfig;
}

export interface ModelAdapter {
  readonly format: CarModelFormat;
  readonly root: Object3D;
  readonly parts: CarModelParts;
  readonly headlightAnchors: [number, number, number][];
  readonly headlightDirection: [number, number, number];
  readonly wheelAnchors: WheelAnchor[];
  readonly hotspots: CarHotspotAnchors;
  createDoorHinges(overrides?: DoorHingeOverrides): RuntimeDoorHinge[];
  dispose(): void;
}

interface ModelAdapterOptions {
  /** Development-only: preserve the untouched merged primitives for visual component auditing. */
  rawComponents?: boolean;
}

const SEMANTIC_NAMES = {
  body: ['Body', 'Car_Body'],
  leftDoor: ['Door_Left', 'Door_L'],
  rightDoor: ['Door_Right', 'Door_R'],
  wheelGroups: [
    ['Wheel_FL'],
    ['Wheel_FR'],
    ['Wheel_RL'],
    ['Wheel_RR'],
  ],
  interior: ['Interior', 'Seats', 'Dashboard', 'SteeringWheel'],
  headlights: ['Headlight_Left', 'Headlight_Right', 'Headlight_L', 'Headlight_R'],
  glass: ['Glass'],
  chrome: ['Chrome'],
  wheelVariants: {
    'classic-chrome': ['Wheel_Classic'],
    'vintage-whitewall': ['Wheel_Whitewall'],
    'dark-touring': ['Wheel_Touring'],
  },
} as const;

const SEMANTIC_MATERIALS = {
  body: ['CarPaint'],
  interior: ['Leather'],
  glass: ['Glass'],
  chrome: ['Chrome'],
} as const;

const SEMANTIC_DOORS = {
  left: {
    meshes: [...SEMANTIC_NAMES.leftDoor],
    hingePosition: { x: 0, y: 0, z: 0 },
    axis: 'y',
    openAngle: 1.05,
    openDirection: 1,
  },
  right: {
    meshes: [...SEMANTIC_NAMES.rightDoor],
    hingePosition: { x: 0, y: 0, z: 0 },
    axis: 'y',
    openAngle: 1.05,
    openDirection: -1,
  },
} satisfies Record<'left' | 'right', DoorHingeConfig>;

function cloneModelRoot(source: Object3D): Object3D {
  const root = source.clone(true);
  cloneMeshMaterials(root);
  root.traverse((object) => {
    object.userData.midnightSourceName = object.name;
  });
  return root;
}

function materialNames(material: Material | Material[]): string[] {
  return (Array.isArray(material) ? material : [material]).map((item) => item.name);
}

function collectRenderables(node: Object3D | null | undefined): Object3D[] {
  if (!node) return [];
  const results: Object3D[] = [];
  node.traverse((object) => {
    if (isMesh(object)) results.push(object);
  });
  return results;
}

function uniqueObjects(objects: readonly Object3D[]): Object3D[] {
  return [...new Map(objects.map((object) => [object.uuid, object])).values()];
}

function findSemanticNodes(root: Object3D, names: readonly string[]): Object3D[] {
  return uniqueObjects(names.map((name) => root.getObjectByName(name)).filter((object): object is Object3D => Boolean(object)));
}

function findSemanticRenderables(
  root: Object3D,
  objectNames: readonly string[],
  expectedMaterials: readonly string[] = [],
): Object3D[] {
  const matches = findSemanticNodes(root, objectNames).flatMap(collectRenderables);
  if (expectedMaterials.length > 0) {
    const materials = new Set(expectedMaterials);
    root.traverse((object) => {
      if (!isMesh(object)) return;
      if (materialNames(object.material).some((name) => materials.has(name))) matches.push(object);
    });
  }
  return uniqueObjects(matches);
}

function boundsInRoot(root: Object3D, objects: readonly Object3D[]): Box3 | null {
  if (objects.length === 0) return null;
  root.updateMatrixWorld(true);
  const worldBounds = new Box3();
  objects.forEach((object) => worldBounds.expandByObject(object, true));
  if (worldBounds.isEmpty()) return null;

  const localBounds = new Box3();
  const { min, max } = worldBounds;
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        localBounds.expandByPoint(root.worldToLocal(new Vector3(x, y, z)));
      }
    }
  }
  return localBounds;
}

function centerTuple(bounds: Box3): [number, number, number] {
  const center = bounds.getCenter(new Vector3());
  return [center.x, center.y, center.z];
}

function getHeadlightAnchors(
  root: Object3D,
  headlights: readonly Object3D[],
  forwardTuple: readonly [number, number, number],
): [number, number, number][] {
  const forward = new Vector3(...forwardTuple).normalize();
  return headlights.flatMap((headlight) => {
    const bounds = boundsInRoot(root, [headlight]);
    if (!bounds) return [];
    const center = bounds.getCenter(new Vector3());
    const halfSize = bounds.getSize(new Vector3()).multiplyScalar(0.5);
    const distanceToFrontSurface = Math.abs(forward.x) * halfSize.x
      + Math.abs(forward.y) * halfSize.y
      + Math.abs(forward.z) * halfSize.z;
    const anchor = center.addScaledVector(
      forward,
      distanceToFrontSurface + CAR_MODEL_ORIENTATION.headlightSurfaceOffset,
    );
    return [[anchor.x, anchor.y, anchor.z] as [number, number, number]];
  });
}

function getWheelAnchors(root: Object3D, wheelGroups: readonly Object3D[][]): WheelAnchor[] {
  return wheelGroups.flatMap((objects) => {
    const bounds = boundsInRoot(root, objects);
    if (!bounds) return [];
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const side = center.z < 0 ? 'left' : 'right';
    const outsideZ = side === 'left' ? bounds.min.z - 0.008 : bounds.max.z + 0.008;
    return [{
      position: [center.x, center.y, outsideZ] as [number, number, number],
      radius: Math.min(size.x, size.y) * 0.5,
      side,
    }];
  });
}

function getHotspots(
  root: Object3D,
  rightDoor: readonly Object3D[],
  headlightAnchors: readonly [number, number, number][],
  headlightDirection: readonly [number, number, number],
): CarHotspotAnchors {
  const doorBounds = boundsInRoot(root, rightDoor);
  const door = doorBounds ? centerTuple(doorBounds) : null;
  if (door && doorBounds) {
    door[1] = Math.min(doorBounds.max.y - 0.08, door[1] + 0.1);
    door[2] = doorBounds.max.z + 0.04;
  }
  const headlights = headlightAnchors.length > 0
    ? headlightAnchors.reduce<[number, number, number]>(
      (total, position) => [total[0] + position[0], total[1] + position[1], total[2] + position[2]],
      [0, 0, 0],
    ).map((value) => value / headlightAnchors.length) as [number, number, number]
    : null;
  if (headlights) {
    headlights[0] += headlightDirection[0] * 0.05;
    headlights[1] += headlightDirection[1] * 0.05;
    headlights[2] += headlightDirection[2] * 0.05;
    headlights[1] += 0.18;
  }
  return { door, headlights };
}

function disposeOwnedResources(root: Object3D): void {
  root.traverse((object) => {
    if (!isMesh(object)) return;
    if (object.userData.midnightOwnsGeometry) object.geometry.dispose();
    if (!object.userData.midnightOwnsMaterial) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => material.dispose());
  });
}

abstract class BaseModelAdapter implements ModelAdapter {
  abstract readonly format: CarModelFormat;

  readonly root: Object3D;

  readonly headlightDirection: [number, number, number] = [
    CAR_MODEL_ORIENTATION.forward.x,
    CAR_MODEL_ORIENTATION.forward.y,
    CAR_MODEL_ORIENTATION.forward.z,
  ];

  abstract readonly parts: CarModelParts;

  abstract readonly headlightAnchors: [number, number, number][];

  abstract readonly wheelAnchors: WheelAnchor[];

  abstract readonly hotspots: CarHotspotAnchors;

  constructor(source: Object3D) {
    this.root = cloneModelRoot(source);
  }

  abstract createDoorHinges(overrides?: DoorHingeOverrides): RuntimeDoorHinge[];

  dispose(): void {
    disposeOwnedResources(this.root);
  }
}

export class LegacyMergedModelAdapter extends BaseModelAdapter {
  readonly format = 'legacy-merged' as const;

  readonly parts: CarModelParts;

  readonly headlightAnchors: [number, number, number][];

  readonly wheelAnchors: WheelAnchor[];

  readonly hotspots: CarHotspotAnchors;

  constructor(source: Object3D, options: ModelAdapterOptions = {}) {
    super(source);
    if (!options.rawComponents) {
      extractMappedMeshComponents(this.root, [
        ...DOOR_COMPONENTS.left,
        ...DOOR_COMPONENTS.right,
        ...INTERIOR_COMPONENTS,
        ...HEADLIGHT_COMPONENTS,
      ]);
      extractMappedMeshRegions(this.root, REAR_WHEEL_REGIONS);
    }

    const wheelGroups = [
      MODEL_MESH_MAP.frontLeftWheel,
      MODEL_MESH_MAP.frontRightWheel,
      MODEL_MESH_MAP.rearLeftWheel,
      MODEL_MESH_MAP.rearRightWheel,
    ].map((names) => findMappedObjects(this.root, names));
    this.parts = {
      body: findMappedObjects(this.root, MODEL_MESH_MAP.body),
      leftDoor: findMappedObjects(this.root, MODEL_MESH_MAP.leftDoor),
      rightDoor: findMappedObjects(this.root, MODEL_MESH_MAP.rightDoor),
      interior: findMappedObjects(this.root, MODEL_MESH_MAP.interior),
      wheelGroups,
      wheelVariants: {},
      headlights: findMappedObjects(this.root, MODEL_MESH_MAP.headlights),
      glass: findMappedObjects(this.root, MODEL_MESH_MAP.glass),
      chrome: findMappedObjects(this.root, MODEL_MESH_MAP.chrome),
    };
    this.headlightAnchors = getHeadlightAnchors(this.root, this.parts.headlights, this.headlightDirection);
    this.wheelAnchors = getWheelAnchors(this.root, wheelGroups);
    this.hotspots = getHotspots(this.root, this.parts.rightDoor, this.headlightAnchors, this.headlightDirection);
  }

  createDoorHinges(overrides: DoorHingeOverrides = {}): RuntimeDoorHinge[] {
    const hinges = [
      attachDoorHinge(this.root, overrides.left ?? DOOR_HINGES.left, 'DoorHinge_Left'),
      attachDoorHinge(this.root, overrides.right ?? DOOR_HINGES.right, 'DoorHinge_Right'),
    ];
    return hinges.filter((hinge): hinge is RuntimeDoorHinge => Boolean(hinge));
  }
}

export class SemanticModelAdapter extends BaseModelAdapter {
  readonly format = 'semantic' as const;

  readonly parts: CarModelParts;

  readonly headlightAnchors: [number, number, number][];

  readonly wheelAnchors: WheelAnchor[];

  readonly hotspots: CarHotspotAnchors;

  private readonly leftDoorNode: Object3D | null;

  private readonly rightDoorNode: Object3D | null;

  constructor(source: Object3D) {
    super(source);
    this.leftDoorNode = findSemanticNodes(this.root, SEMANTIC_NAMES.leftDoor)[0] ?? null;
    this.rightDoorNode = findSemanticNodes(this.root, SEMANTIC_NAMES.rightDoor)[0] ?? null;
    const wheelGroups = SEMANTIC_NAMES.wheelGroups.map((names) => findSemanticRenderables(this.root, names));
    const wheelVariants: Partial<Record<WheelStyleId, Object3D[]>> = {};
    (Object.entries(SEMANTIC_NAMES.wheelVariants) as [WheelStyleId, readonly string[]][]).forEach(([style, names]) => {
      const renderables = findSemanticRenderables(this.root, names);
      if (renderables.length > 0) wheelVariants[style] = renderables;
    });
    this.parts = {
      body: findSemanticRenderables(this.root, SEMANTIC_NAMES.body, SEMANTIC_MATERIALS.body),
      leftDoor: collectRenderables(this.leftDoorNode),
      rightDoor: collectRenderables(this.rightDoorNode),
      interior: findSemanticRenderables(this.root, SEMANTIC_NAMES.interior, SEMANTIC_MATERIALS.interior),
      wheelGroups,
      wheelVariants,
      headlights: findSemanticRenderables(this.root, SEMANTIC_NAMES.headlights),
      glass: findSemanticRenderables(this.root, SEMANTIC_NAMES.glass, SEMANTIC_MATERIALS.glass),
      chrome: findSemanticRenderables(this.root, SEMANTIC_NAMES.chrome, SEMANTIC_MATERIALS.chrome),
    };
    this.headlightAnchors = getHeadlightAnchors(this.root, this.parts.headlights, this.headlightDirection);
    this.wheelAnchors = getWheelAnchors(this.root, wheelGroups);
    this.hotspots = getHotspots(this.root, this.parts.rightDoor, this.headlightAnchors, this.headlightDirection);
  }

  createDoorHinges(): RuntimeDoorHinge[] {
    const hinges: RuntimeDoorHinge[] = [];
    if (this.leftDoorNode) hinges.push(useAuthoredDoorHinge(this.leftDoorNode, SEMANTIC_DOORS.left));
    if (this.rightDoorNode) hinges.push(useAuthoredDoorHinge(this.rightDoorNode, SEMANTIC_DOORS.right));
    return hinges;
  }
}

function isSemanticModel(source: Object3D): boolean {
  const hasDoorPair = SEMANTIC_NAMES.leftDoor.some((name) => source.getObjectByName(name))
    && SEMANTIC_NAMES.rightDoor.some((name) => source.getObjectByName(name));
  const hasSemanticBody = SEMANTIC_NAMES.body.some((name) => source.getObjectByName(name));
  const semanticMaterial = findSemanticRenderables(source, [], SEMANTIC_MATERIALS.body).length > 0;
  return Boolean(hasDoorPair || hasSemanticBody || semanticMaterial);
}

export function createModelAdapter(source: Object3D, options: ModelAdapterOptions = {}): ModelAdapter {
  return isSemanticModel(source)
    ? new SemanticModelAdapter(source)
    : new LegacyMergedModelAdapter(source, options);
}

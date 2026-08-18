import type { CarTransform, Vec3 } from '../../types';

export interface CarMeshMap {
  body: string[];
  leftDoor: string[];
  rightDoor: string[];
  frontLeftWheel: string[];
  frontRightWheel: string[];
  rearLeftWheel: string[];
  rearRightWheel: string[];
  interior: string[];
  seats: string[];
  dashboard: string[];
  steeringWheel: string[];
  headlights: string[];
  taillights: string[];
  glass: string[];
  chrome: string[];
}

export interface DoorHingeConfig {
  meshes: string[];
  hingePosition: Vec3;
  axis: 'x' | 'y' | 'z';
  openAngle: number;
  openDirection: 1 | -1;
}

export interface MeshComponentMapping {
  source: string;
  name: string;
  min: Vec3;
  max: Vec3;
  tolerance: number;
}

export interface MeshRegionMapping {
  source: string;
  name: string;
  axis: 'x' | 'y' | 'z';
  side: 'negative' | 'positive';
  threshold: number;
}

export interface CarModelConfig extends CarTransform {
  url: string;
  groundOffset: number;
}

export const CAR_MODEL_CONFIG: CarModelConfig = {
  url: '/models/classic-car.glb',
  // The source asset is roughly 3.1 units long. This scale gives the real model
  // the same physical presence as the camera composition without changing its mesh.
  scale: 1.55,
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  groundOffset: -0.03,
};

/**
 * Audited root-local axes for the supplied GLB. The Sketchfab root conversion
 * keeps X unchanged, and geometry evidence (steering wheel ahead of the seat,
 * front door hinges, independent steering-wheel assemblies, and radiator
 * details) establishes -X as the physical front and +X as the rear.
 */
export const CAR_MODEL_ORIENTATION = {
  forward: { x: -1, y: 0, z: 0 } as Vec3,
  headlightSurfaceOffset: 0.02,
} as const;

/**
 * The supplied conversion has generic Object_N names, so only inspector-confirmed
 * IDs belong here. The runtime first extracts the explicitly audited pieces
 * below, then applies these semantic names to the resulting clone. This keeps
 * the UI attached to real geometry even though the source conversion uses
 * generic Object_N names and merges many components into one primitive.
 */
export const MODEL_MESH_MAP: CarMeshMap = {
  body: ['Object_9', 'Object_10', 'Door_Left_Outer', 'Door_Left_Inner', 'Door_Right_Outer', 'Door_Right_Inner'],
  leftDoor: ['Door_Left_Outer', 'Door_Left_Inner'],
  rightDoor: ['Door_Right_Outer', 'Door_Right_Inner'],
  frontLeftWheel: ['Object_7'],
  frontRightWheel: ['Object_8'],
  rearLeftWheel: ['Wheel_Rear_Left_Spoke', 'Wheel_Rear_Left_Tire'],
  rearRightWheel: ['Wheel_Rear_Right_Spoke', 'Wheel_Rear_Right_Tire'],
  interior: ['Seat_Main', 'Seat_Left_Cushion', 'Seat_Left_Back', 'Seat_Right_Cushion', 'Object_17'],
  seats: ['Seat_Main', 'Seat_Left_Cushion', 'Seat_Left_Back', 'Seat_Right_Cushion'],
  dashboard: [],
  // Confirmed in ?debugCar=1 isolation: separate four-spoke steering wheel.
  steeringWheel: ['Object_17'],
  headlights: ['Headlight_Left', 'Headlight_Right'],
  taillights: [],
  // Confirmed in ?debugCar=1 isolation: paired rectangular canopy/window panes.
  glass: ['Object_16'],
  chrome: ['Object_2', 'Object_3', 'Object_4', 'Object_12', 'Object_15'],
};

/**
 * Object_10 is a merged mesh, but its indexed geometry contains two pairs of
 * matching disconnected side-panel components. Their bounds were confirmed in
 * the debug inspector and are extracted into real meshes before the hinge
 * groups are attached. This avoids rotating the complete body/platform mesh.
 */
export const DOOR_COMPONENTS: { left: MeshComponentMapping[]; right: MeshComponentMapping[] } = {
  left: [
    {
      source: 'Object_10',
      name: 'Door_Left_Outer',
      min: { x: -1.164, y: 0.338, z: 0.532 },
      max: { x: -0.401, y: 0.516, z: 1.064 },
      tolerance: 0.025,
    },
    {
      source: 'Object_10',
      name: 'Door_Left_Inner',
      min: { x: -1.162, y: 0.328, z: 0.533 },
      max: { x: -0.397, y: 0.507, z: 1.054 },
      tolerance: 0.025,
    },
  ],
  right: [
    {
      source: 'Object_10',
      name: 'Door_Right_Outer',
      min: { x: -1.164, y: -0.359, z: 0.532 },
      max: { x: -0.401, y: -0.181, z: 1.059 },
      tolerance: 0.025,
    },
    {
      source: 'Object_10',
      name: 'Door_Right_Inner',
      min: { x: -1.162, y: -0.350, z: 0.533 },
      max: { x: -0.397, y: -0.171, z: 1.054 },
      tolerance: 0.025,
    },
  ],
};

/**
 * The four upholstery components were confirmed one-by-one in the component
 * inspector. They are removed from the merged source meshes before body paint
 * is applied, so an interior swatch never recolors the canopy or fenders.
 */
export const INTERIOR_COMPONENTS: MeshComponentMapping[] = [
  {
    source: 'Object_9',
    name: 'Seat_Main',
    min: { x: -0.106109, y: -0.536084, z: 0.70574 },
    max: { x: 0.544137, y: -0.362869, z: 1.161889 },
    tolerance: 0.016,
  },
  {
    source: 'Object_11',
    name: 'Seat_Left_Cushion',
    min: { x: -0.106109, y: 0.518392, z: 0.704654 },
    max: { x: 0.544137, y: 0.692927, z: 1.161889 },
    tolerance: 0.016,
  },
  {
    source: 'Object_11',
    name: 'Seat_Left_Back',
    min: { x: -0.10456, y: 0.484632, z: 0.751548 },
    max: { x: 0.479881, y: 0.639574, z: 1.114719 },
    tolerance: 0.016,
  },
  {
    source: 'Object_11',
    name: 'Seat_Right_Cushion',
    min: { x: -0.10456, y: -0.473622, z: 0.751548 },
    max: { x: 0.479881, y: -0.327789, z: 1.114719 },
    tolerance: 0.016,
  },
];

/**
 * These two filled circular discs are the actual headlamp lenses. They sit on
 * the -X face of the paired lamp assemblies and were isolated independently
 * from the surrounding Object_11 bezel rings. The former Object_10 mapping at
 * +X selected rear body panels and must never be used as a light source.
 */
export const HEADLIGHT_COMPONENTS: MeshComponentMapping[] = [
  {
    source: 'Object_5',
    name: 'Headlight_Left',
    min: { x: -1.152216, y: 0.373051, z: 0.687436 },
    max: { x: -1.152216, y: 0.547157, z: 0.868125 },
    tolerance: 0.004,
  },
  {
    source: 'Object_5',
    name: 'Headlight_Right',
    min: { x: -1.152217, y: -0.390315, z: 0.687436 },
    max: { x: -1.152217, y: -0.216208, z: 0.868125 },
    tolerance: 0.004,
  },
];

/** Object_13/14 contain both physical rear-wheel sides in one primitive. */
export const REAR_WHEEL_REGIONS: MeshRegionMapping[] = [
  { source: 'Object_13', name: 'Wheel_Rear_Left_Spoke', axis: 'y', side: 'positive', threshold: 0 },
  { source: 'Object_13', name: 'Wheel_Rear_Right_Spoke', axis: 'y', side: 'negative', threshold: 0 },
  { source: 'Object_14', name: 'Wheel_Rear_Left_Tire', axis: 'y', side: 'positive', threshold: 0 },
  { source: 'Object_14', name: 'Wheel_Rear_Right_Tire', axis: 'y', side: 'negative', threshold: 0 },
];

export const DOOR_HINGES: { left: DoorHingeConfig; right: DoorHingeConfig } = {
  // Object_10's component bounds live below the Sketchfab root conversion
  // (x, y, z) -> (x, z, -y). The hinge groups are attached to the scene root,
  // so their positions and vertical axes must use the converted coordinates.
  left: {
    meshes: MODEL_MESH_MAP.leftDoor,
    hingePosition: { x: -1.17, y: 0.53, z: -0.43 },
    axis: 'y',
    openAngle: 1.05,
    openDirection: 1,
  },
  right: {
    meshes: MODEL_MESH_MAP.rightDoor,
    hingePosition: { x: -1.17, y: 0.53, z: 0.36 },
    axis: 'y',
    openAngle: 1.05,
    openDirection: -1,
  },
};

export const MODEL_CREDITS = {
  author: 'shubhankar.arch.3d',
  license: 'CC BY 4.0',
  source: 'https://sketchfab.com/3d-models/1924-ford-model-t-3d-model-with-interior-895fd0fbc7cc42aab8f3300a85420b91',
  title: '1924 Ford Model T 3d model with interior',
} as const;

export const ALL_MESH_GROUPS = Object.keys(MODEL_MESH_MAP) as (keyof CarMeshMap)[];

import { create } from 'zustand';
import type { Vec3 } from '../../types';

export interface MeshReport {
  name: string;
  objectType: string;
  geometryName: string;
  materialName: string;
  worldPosition: Vec3;
  boundsMin: Vec3;
  boundsMax: Vec3;
  dimensions: Vec3;
  vertexCount: number;
}

export interface MeshComponentReport {
  id: string;
  source: string;
  rank: number;
  triangleCount: number;
  vertexCount: number;
  boundsMin: Vec3;
  boundsMax: Vec3;
  dimensions: Vec3;
}

export interface CameraTelemetry {
  position: Vec3;
  target: Vec3;
  fov: number;
}

export interface HingeDraft {
  x: number;
  y: number;
  z: number;
  openAngle: number;
}

export interface LightTuning {
  key: number;
  fill: number;
  rim: number;
  top: number;
  front: number;
}

interface CarDebugState {
  meshReports: MeshReport[];
  componentReports: MeshComponentReport[];
  selectedMesh: string | null;
  isolatedMesh: string | null;
  selectedComponent: string | null;
  isolatedComponent: string | null;
  camera: CameraTelemetry;
  cameraTuning: CameraTelemetry;
  cameraOverride: boolean;
  lightIntensities: LightTuning;
  lightOverride: boolean;
  modelScale: number;
  modelPosition: Vec3;
  modelRotation: Vec3;
  floorOffset: number;
  leftHinge: HingeDraft;
  rightHinge: HingeDraft;
  setMeshReports: (reports: MeshReport[]) => void;
  setComponentReports: (reports: MeshComponentReport[]) => void;
  setSelectedMesh: (name: string | null) => void;
  setIsolatedMesh: (name: string | null) => void;
  setSelectedComponent: (id: string | null) => void;
  setIsolatedComponent: (id: string | null) => void;
  setCamera: (camera: CameraTelemetry) => void;
  setCameraTuning: (camera: CameraTelemetry) => void;
  resetCameraTuning: () => void;
  setLightIntensities: (intensities: Partial<LightTuning>) => void;
  setModelScale: (scale: number) => void;
  setModelPosition: (position: Vec3) => void;
  setModelRotation: (rotation: Vec3) => void;
  setFloorOffset: (offset: number) => void;
  setLeftHinge: (hinge: Partial<HingeDraft>) => void;
  setRightHinge: (hinge: Partial<HingeDraft>) => void;
}

const initialCamera: CameraTelemetry = {
  position: { x: 0, y: 0, z: 0 },
  target: { x: 0, y: 0, z: 0 },
  fov: 34,
};

const initialLightIntensities: LightTuning = {
  key: 4.7,
  fill: 1.5,
  rim: 5.4,
  top: 4.8,
  front: 2.1,
};

export const useCarDebugStore = create<CarDebugState>((set) => ({
  meshReports: [],
  componentReports: [],
  selectedMesh: null,
  isolatedMesh: null,
  selectedComponent: null,
  isolatedComponent: null,
  camera: initialCamera,
  cameraTuning: initialCamera,
  cameraOverride: false,
  lightIntensities: initialLightIntensities,
  lightOverride: false,
  modelScale: 1.55,
  modelPosition: { x: 0, y: 0, z: 0 },
  modelRotation: { x: 0, y: 0, z: 0 },
  floorOffset: -0.03,
  leftHinge: { x: -1.17, y: 0.53, z: -0.43, openAngle: 1.05 },
  rightHinge: { x: -1.17, y: 0.53, z: 0.36, openAngle: 1.05 },
  setMeshReports: (meshReports) => set({ meshReports }),
  setComponentReports: (componentReports) => set({ componentReports }),
  setSelectedMesh: (selectedMesh) => set({ selectedMesh }),
  setIsolatedMesh: (isolatedMesh) => set({ isolatedMesh }),
  setSelectedComponent: (selectedComponent) => set({ selectedComponent }),
  setIsolatedComponent: (isolatedComponent) => set({ isolatedComponent }),
  setCamera: (camera) => set((state) => ({ camera, cameraTuning: state.cameraOverride ? state.cameraTuning : camera })),
  setCameraTuning: (cameraTuning) => set({ cameraTuning, cameraOverride: true }),
  resetCameraTuning: () => set({ cameraOverride: false }),
  setLightIntensities: (intensities) => set((state) => ({ lightIntensities: { ...state.lightIntensities, ...intensities }, lightOverride: true })),
  setModelScale: (modelScale) => set({ modelScale }),
  setModelPosition: (modelPosition) => set({ modelPosition }),
  setModelRotation: (modelRotation) => set({ modelRotation }),
  setFloorOffset: (floorOffset) => set({ floorOffset }),
  setLeftHinge: (hinge) => set((state) => ({ leftHinge: { ...state.leftHinge, ...hinge } })),
  setRightHinge: (hinge) => set((state) => ({ rightHinge: { ...state.rightHinge, ...hinge } })),
}));

export function isCarDebugEnabled(): boolean {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).get('debugCar') === '1';
}

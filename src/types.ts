export type CameraMode =
  | 'hero'
  | 'front'
  | 'side'
  | 'rear'
  | 'detail'
  | 'interior'
  | 'free';

export type QualityLevel = 'high' | 'medium' | 'low';

export type Theme = 'dark' | 'light';

export type EngineState = 'off' | 'starting' | 'running';

export type ExteriorColorId =
  | 'midnight-black'
  | 'burgundy'
  | 'british-racing-green'
  | 'champagne'
  | 'ivory'
  | 'deep-navy';

export type InteriorColorId = 'tan-leather' | 'dark-brown' | 'burgundy' | 'black';

export type WheelStyleId = 'classic-chrome' | 'vintage-whitewall' | 'dark-touring';

export type ChapterId =
  | 'hero'
  | 'machine'
  | 'exterior'
  | 'details'
  | 'interior'
  | 'experience'
  | 'legacy'
  | 'final';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraPreset {
  position: Vec3;
  target: Vec3;
  fov: number;
}

export interface CarCapability {
  body: boolean;
  interior: boolean;
  wheels: boolean;
  headlights: boolean;
  doors: boolean;
}

export interface CarTransform {
  scale: number;
  position: Vec3;
  rotation: Vec3;
}

export type ModelAvailability = 'checking' | 'available' | 'missing';

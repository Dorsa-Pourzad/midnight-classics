import type {
  CameraMode,
  CameraPreset,
  CarCapability,
  ChapterId,
  ExteriorColorId,
  InteriorColorId,
  WheelStyleId,
} from '../types';

export const CAR_DETAILS = {
  name: '1924 Ford Model T',
  manufacturer: 'Ford Motor Company',
  year: '1924',
  engine: '2.9L Inline-four',
  power: '20 HP',
  transmission: '2-Speed planetary',
  origin: 'Detroit, Michigan',
  description:
    'A preserved 1924 Ford Model T, presented as a quiet study in proportion, craft, and the early language of the automobile. Its open cabin and hand-built details reward a closer look.',
} as const;

export const EXTERIOR_COLORS: Record<
  ExteriorColorId,
  { id: ExteriorColorId; name: string; hex: string; swatch: string }
> = {
  'midnight-black': { id: 'midnight-black', name: 'Midnight Black', hex: '#111111', swatch: '#171717' },
  burgundy: { id: 'burgundy', name: 'Burgundy', hex: '#5A1418', swatch: '#6b1a21' },
  'british-racing-green': {
    id: 'british-racing-green',
    name: 'British Racing Green',
    hex: '#173A2A',
    swatch: '#1d4935',
  },
  champagne: { id: 'champagne', name: 'Champagne', hex: '#C5A572', swatch: '#c8ab7f' },
  ivory: { id: 'ivory', name: 'Ivory', hex: '#D8D1C4', swatch: '#ddd7cb' },
  'deep-navy': { id: 'deep-navy', name: 'Deep Navy', hex: '#17263B', swatch: '#223653' },
};

export const INTERIOR_COLORS: Record<
  InteriorColorId,
  { id: InteriorColorId; name: string; hex: string; swatch: string }
> = {
  'tan-leather': { id: 'tan-leather', name: 'Tan Leather', hex: '#9c7654', swatch: '#a57e59' },
  'dark-brown': { id: 'dark-brown', name: 'Dark Brown', hex: '#3c2119', swatch: '#4d2b20' },
  burgundy: { id: 'burgundy', name: 'Burgundy', hex: '#5A1418', swatch: '#6b1a21' },
  black: { id: 'black', name: 'Black', hex: '#171717', swatch: '#1c1c1c' },
};

export const WHEEL_STYLES: Record<
  WheelStyleId,
  { id: WheelStyleId; name: string; shortName: string }
> = {
  'classic-chrome': { id: 'classic-chrome', name: 'Classic Chrome', shortName: 'Chrome' },
  'vintage-whitewall': { id: 'vintage-whitewall', name: 'Vintage Whitewall', shortName: 'Whitewall' },
  'dark-touring': { id: 'dark-touring', name: 'Dark Touring', shortName: 'Touring' },
};

export const DEFAULT_CAPABILITIES: CarCapability = {
  body: false,
  interior: false,
  wheels: false,
  headlights: false,
  doors: false,
};

const camera = (position: CameraPreset['position'], target: CameraPreset['target'], fov = 34): CameraPreset => ({
  position,
  target,
  fov,
});

export const CAMERA_PRESETS: Record<Exclude<CameraMode, 'free'>, CameraPreset> = {
  // The audited GLB faces -X. Exterior presets are mirrored across X so the
  // labels and chapter compositions reference the physical front/rear.
  hero: camera({ x: -4.55, y: 2.65, z: 5.65 }, { x: 0, y: 0.72, z: 0 }, 36),
  front: camera({ x: -5.25, y: 1.95, z: 1.65 }, { x: -1.35, y: 0.78, z: 0 }, 32),
  side: camera({ x: 0.45, y: 2.18, z: 5.85 }, { x: 0, y: 0.72, z: 0 }, 34),
  rear: camera({ x: 5.15, y: 2.18, z: 1.72 }, { x: 1.25, y: 0.78, z: 0 }, 34),
  detail: camera({ x: -2.7, y: 1.46, z: 2.15 }, { x: -1.85, y: 0.82, z: 0 }, 30),
  interior: camera({ x: 0.32, y: 1.25, z: 1.62 }, { x: -0.38, y: 0.94, z: 0 }, 42),
};

export const MOBILE_CAMERA_OVERRIDES: Partial<Record<Exclude<CameraMode, 'free'>, CameraPreset>> = {
  hero: camera({ x: -5.35, y: 3.1, z: 6.8 }, { x: 0, y: 0.72, z: 0 }, 40),
  front: camera({ x: -6.25, y: 2.4, z: 2.15 }, { x: -1.25, y: 0.78, z: 0 }, 36),
  side: camera({ x: 0.55, y: 2.7, z: 7.65 }, { x: 0, y: 0.72, z: 0 }, 39),
  detail: camera({ x: -3.25, y: 1.9, z: 2.8 }, { x: -1.78, y: 0.82, z: 0 }, 34),
  interior: camera({ x: 0.38, y: 1.55, z: 2.05 }, { x: -0.32, y: 0.94, z: 0 }, 45),
};

export const CHAPTER_CAMERA: Record<ChapterId, CameraMode> = {
  hero: 'hero',
  machine: 'front',
  exterior: 'side',
  details: 'detail',
  interior: 'interior',
  experience: 'hero',
  legacy: 'rear',
  final: 'hero',
};

export const SOUND_ASSETS = {
  engineStart: '/audio/engine-start.mp3',
  engineIdle: '/audio/engine-idle.mp3',
  horn: '/audio/horn.mp3',
  ambience: '/audio/garage-ambience.mp3',
} as const;

import { create } from 'zustand';
import { DEFAULT_CAPABILITIES } from '../config/carConfig';
import type { CameraMode, CarCapability, ChapterId, ModelAvailability, QualityLevel, Theme } from '../types';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem('midnight-classics-theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Storage may be unavailable in a privacy-restricted browser.
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

interface ExperienceState {
  activeSection: ChapterId;
  cameraMode: CameraMode;
  cinematicActive: boolean;
  introComplete: boolean;
  sceneReady: boolean;
  assetProgress: number;
  modelAvailability: ModelAvailability;
  qualityLevel: QualityLevel;
  theme: Theme;
  capabilities: CarCapability;
  setActiveSection: (section: ChapterId) => void;
  setCameraMode: (mode: CameraMode) => void;
  setCinematicActive: (active: boolean) => void;
  setIntroComplete: (complete: boolean) => void;
  setSceneReady: (ready: boolean) => void;
  setAssetProgress: (progress: number) => void;
  setModelAvailability: (availability: ModelAvailability) => void;
  setQualityLevel: (level: QualityLevel) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setCapabilities: (capabilities: Partial<CarCapability>) => void;
}

export const useExperienceStore = create<ExperienceState>((set) => ({
  activeSection: 'hero',
  cameraMode: 'hero',
  cinematicActive: false,
  introComplete: false,
  sceneReady: false,
  assetProgress: 0,
  modelAvailability: 'checking',
  qualityLevel: 'high',
  theme: getInitialTheme(),
  capabilities: DEFAULT_CAPABILITIES,
  setActiveSection: (activeSection) => set({ activeSection }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setCinematicActive: (cinematicActive) => set({ cinematicActive }),
  setIntroComplete: (introComplete) => set({ introComplete }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setAssetProgress: (assetProgress) => set({ assetProgress }),
  setModelAvailability: (modelAvailability) => set({ modelAvailability }),
  setQualityLevel: (qualityLevel) => set({ qualityLevel }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
  setCapabilities: (capabilities) => set((state) => ({ capabilities: { ...state.capabilities, ...capabilities } })),
}));

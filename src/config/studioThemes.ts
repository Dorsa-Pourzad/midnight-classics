import type { Theme } from '../types';

export interface StudioThemeConfig {
  pageBackground: string;
  pageBackgroundSecondary: string;
  floor: string;
  fog: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  key: { color: string; intensity: number; position: [number, number, number] };
  fill: { color: string; intensity: number; position: [number, number, number] };
  rim: { color: string; intensity: number; position: [number, number, number] };
  top: { color: string; intensity: number; position: [number, number, number] };
  front: { color: string; intensity: number; position: [number, number, number] };
  environmentIntensity: number;
  contactShadowOpacity: number;
}

export const STUDIO_THEMES: Record<Theme, StudioThemeConfig> = {
  dark: {
    pageBackground: '#171819',
    pageBackgroundSecondary: '#202223',
    floor: '#252728',
    fog: '#171819',
    textPrimary: '#f1eee7',
    textSecondary: '#aaa79f',
    accent: '#a68155',
    key: { color: '#fff8ea', intensity: 4.7, position: [4.4, 6.8, 5.8] },
    fill: { color: '#9db1c4', intensity: 1.5, position: [-4.6, 3.4, 4.5] },
    rim: { color: '#d0a36f', intensity: 5.4, position: [-4.5, 3.2, -5.5] },
    top: { color: '#fff5dc', intensity: 4.8, position: [0, 8.5, 0] },
    front: { color: '#d6c2a0', intensity: 2.1, position: [4.4, 2.2, 7.8] },
    environmentIntensity: 0.72,
    contactShadowOpacity: 0.42,
  },
  light: {
    pageBackground: '#e7e3dc',
    pageBackgroundSecondary: '#ded9d0',
    floor: '#d0cbc2',
    fog: '#e7e3dc',
    textPrimary: '#1d1d1b',
    textSecondary: '#68645e',
    accent: '#90704b',
    key: { color: '#fffaf1', intensity: 4.1, position: [4.6, 7.2, 5.4] },
    fill: { color: '#aebdca', intensity: 1.8, position: [-4.5, 3.5, 4.5] },
    rim: { color: '#c49b6f', intensity: 3.1, position: [-4.5, 3.2, -5.2] },
    top: { color: '#fffdf8', intensity: 3.8, position: [0, 8.8, 0] },
    front: { color: '#ead8bc', intensity: 1.6, position: [4.3, 2.4, 7.5] },
    environmentIntensity: 0.96,
    contactShadowOpacity: 0.3,
  },
};

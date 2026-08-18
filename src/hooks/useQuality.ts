import { useEffect, useMemo } from 'react';
import { useReducedMotion } from './useReducedMotion';
import { useResponsive } from './useResponsive';
import { useExperienceStore } from '../store/useExperienceStore';
import type { QualityLevel } from '../types';

export interface QualitySettings {
  level: QualityLevel;
  dpr: [number, number];
  shadows: boolean;
  contactShadows: boolean;
}

export function useQuality(): QualitySettings {
  const { isMobile, isTablet } = useResponsive();
  const reducedMotion = useReducedMotion();
  const setQualityLevel = useExperienceStore((state) => state.setQualityLevel);

  const level: QualityLevel = useMemo(() => {
    if (reducedMotion || isMobile) return 'low';
    if (isTablet || (typeof navigator !== 'undefined' && navigator.hardwareConcurrency <= 4)) return 'medium';
    return 'high';
  }, [isMobile, isTablet, reducedMotion]);

  useEffect(() => setQualityLevel(level), [level, setQualityLevel]);

  return useMemo(() => {
    if (level === 'low') {
      return { level, dpr: [1, 1.15], shadows: false, contactShadows: false };
    }
    if (level === 'medium') {
      return { level, dpr: [1, 1.45], shadows: true, contactShadows: true };
    }
    return { level, dpr: [1, 1.8], shadows: true, contactShadows: true };
  }, [level]);
}

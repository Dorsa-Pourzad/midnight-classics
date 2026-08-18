import { useEffect, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import { CAR_MODEL_CONFIG } from '../experience/car/modelMeshMap';
import { useExperienceStore } from '../store/useExperienceStore';
import type { ModelAvailability } from '../types';

export interface OptionalModelState {
  url: string;
  availability: ModelAvailability;
}

function isFallbackForced(): boolean {
  return import.meta.env.DEV
    && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('fallbackCar') === '1';
}

export function useOptionalModel(): OptionalModelState {
  const [availability, setAvailability] = useState<ModelAvailability>(() => (isFallbackForced() ? 'missing' : 'checking'));
  const setStoreAvailability = useExperienceStore((state) => state.setModelAvailability);

  useEffect(() => {
    let cancelled = false;

    if (isFallbackForced()) {
      setAvailability('missing');
      setStoreAvailability('missing');
      return () => {
        cancelled = true;
      };
    }

    const checkAsset = async () => {
      try {
        const response = await fetch(CAR_MODEL_CONFIG.url, { method: 'HEAD', cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        // Vite's SPA fallback can answer a missing public asset with index.html and a 200.
        // Treat HTML as missing so Drei never attempts to parse the app shell as GLB JSON.
        const next = response.ok && !contentType.includes('text/html') ? 'available' : 'missing';
        if (cancelled) return;
        setAvailability(next);
        setStoreAvailability(next);
      } catch {
        if (cancelled) return;
        setAvailability('missing');
        setStoreAvailability('missing');
      }
    };

    void checkAsset();
    return () => {
      cancelled = true;
    };
  }, [setStoreAvailability]);

  useEffect(() => {
    if (availability === 'available') {
      useGLTF.preload(CAR_MODEL_CONFIG.url);
    }
  }, [availability]);

  return { url: CAR_MODEL_CONFIG.url, availability };
}

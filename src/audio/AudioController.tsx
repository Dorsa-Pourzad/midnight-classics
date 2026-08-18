import { useEffect } from 'react';
import { useCarAudio } from './useCarAudio';
import { carAudioController } from './audioManager';

export function AudioController() {
  useCarAudio();

  useEffect(() => {
    carAudioController.prepare();
    const activate = () => carAudioController.handleUserGesture();
    window.addEventListener('pointerdown', activate, { passive: true });
    window.addEventListener('keydown', activate);
    return () => {
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
    };
  }, []);

  return null;
}

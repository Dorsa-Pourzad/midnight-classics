import { useCallback, useEffect } from 'react';
import { useConfiguratorStore } from '../store/useConfiguratorStore';
import { carAudioController, type AudioCue } from './audioManager';

export function useCarAudio() {
  const soundEnabled = useConfiguratorStore((state) => state.soundEnabled);

  useEffect(() => {
    carAudioController.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const play = useCallback((cue: AudioCue) => carAudioController.play(cue), []);
  const toggleEngine = useCallback(() => carAudioController.toggleEngine(), []);
  const toggleSound = useCallback(() => {
    const nextEnabled = !useConfiguratorStore.getState().soundEnabled;
    useConfiguratorStore.getState().toggleSound();
    carAudioController.setEnabled(nextEnabled);
    if (nextEnabled) carAudioController.handleUserGesture();
  }, []);
  return { play, toggleEngine, toggleSound };
}

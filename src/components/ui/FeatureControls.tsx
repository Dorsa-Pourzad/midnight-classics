import { useCarAudio } from '../../audio/useCarAudio';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { useExperienceStore } from '../../store/useExperienceStore';
import { Icon } from './Icon';
import type { CameraMode } from '../../types';

interface FeatureAction {
  id: string;
  label: string;
  icon: 'light' | 'door' | 'engine' | 'horn' | 'view';
  disabled?: boolean;
  active?: boolean;
  busy?: boolean;
  onClick: () => void;
}

export function FeatureControls() {
  const { play, toggleEngine } = useCarAudio();
  const headlightsOn = useConfiguratorStore((state) => state.headlightsOn);
  const doorsOpen = useConfiguratorStore((state) => state.doorsOpen);
  const engineState = useConfiguratorStore((state) => state.engineState);
  const soundEnabled = useConfiguratorStore((state) => state.soundEnabled);
  const toggleHeadlights = useConfiguratorStore((state) => state.toggleHeadlights);
  const toggleDoors = useConfiguratorStore((state) => state.toggleDoors);
  const capabilities = useExperienceStore((state) => state.capabilities);
  const activeSection = useExperienceStore((state) => state.activeSection);
  const cameraMode = useExperienceStore((state) => state.cameraMode);
  const setCameraMode = useExperienceStore((state) => state.setCameraMode);
  const placeOnRight = activeSection !== 'exterior' && activeSection !== 'interior';

  const setView = (mode: CameraMode) => {
    setCameraMode(mode);
  };

  const actions: FeatureAction[] = [
    { id: 'lights', label: headlightsOn ? 'Lights on' : 'Lights', icon: 'light', active: headlightsOn, disabled: !capabilities.headlights, onClick: toggleHeadlights },
    { id: 'doors', label: doorsOpen ? 'Close doors' : 'Doors', icon: 'door', active: doorsOpen, disabled: !capabilities.doors, onClick: toggleDoors },
    {
      id: 'engine',
      label: engineState === 'starting' ? 'Starting…' : engineState === 'running' ? 'Stop engine' : 'Engine',
      icon: 'engine',
      active: engineState !== 'off',
      busy: engineState === 'starting',
      disabled: !soundEnabled,
      onClick: () => void toggleEngine(),
    },
    { id: 'horn', label: 'Horn', icon: 'horn', disabled: !soundEnabled, onClick: () => void play('horn') },
    { id: 'interior', label: 'Interior', icon: 'view', active: cameraMode === 'interior', onClick: () => setView('interior') },
    { id: 'exterior', label: 'Exterior', icon: 'view', active: cameraMode !== 'interior', onClick: () => setView('hero') },
  ];

  return (
    <div
      className={`feature-controls feature-controls--${placeOnRight ? 'right' : 'left'}`}
      role="group"
      aria-label="Experience controls"
    >
      <span className="feature-controls__title">Experience</span>
      <div className="feature-controls__rail">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={`feature-control ${action.active ? 'feature-control--active' : ''}`}
            onClick={action.onClick}
            disabled={action.disabled}
            aria-label={action.label}
            aria-pressed={action.active === undefined ? undefined : action.active}
            aria-busy={action.busy}
          >
            <Icon name={action.icon} />
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

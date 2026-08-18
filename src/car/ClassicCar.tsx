import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useConfiguratorStore } from '../store/useConfiguratorStore';
import { useExperienceStore } from '../store/useExperienceStore';
import type { OptionalModelState } from '../hooks/useOptionalModel';
import { FallbackCar } from './FallbackCar';
import { RealClassicCar } from './RealClassicCar';

interface ClassicCarProps {
  model: OptionalModelState;
}

interface ModelBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface ModelBoundaryState {
  hasError: boolean;
}

class ModelBoundary extends Component<ModelBoundaryProps, ModelBoundaryState> {
  state: ModelBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModelBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.warn('[Midnight Classics] GLB could not be rendered; using the development car fallback.', error.message, info.componentStack);
    }
    useExperienceStore.getState().setModelAvailability('missing');
    useExperienceStore.getState().setAssetProgress(100);
    useExperienceStore.getState().setSceneReady(true);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export function ClassicCar({ model }: ClassicCarProps) {
  const exterior = useConfiguratorStore((state) => state.selectedExterior);
  const interior = useConfiguratorStore((state) => state.selectedInterior);
  const wheels = useConfiguratorStore((state) => state.selectedWheels);
  const headlightsOn = useConfiguratorStore((state) => state.headlightsOn);
  const doorsOpen = useConfiguratorStore((state) => state.doorsOpen);
  const fallback = (
    <FallbackCar
      exterior={exterior}
      interior={interior}
      wheels={wheels}
      headlightsOn={headlightsOn}
      doorsOpen={doorsOpen}
    />
  );

  if (model.availability === 'checking') return null;
  if (model.availability === 'missing') return fallback;

  return (
    <ModelBoundary fallback={fallback}>
      <RealClassicCar url={model.url} />
    </ModelBoundary>
  );
}

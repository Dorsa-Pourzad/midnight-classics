import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import { ClassicCar } from '../car/ClassicCar';
import { CameraRig } from '../camera/CameraRig';
import { StudioEnvironment } from '../environment/StudioEnvironment';
import { useOptionalModel, type OptionalModelState } from '../hooks/useOptionalModel';
import { useQuality } from '../hooks/useQuality';
import { useExperienceStore } from '../store/useExperienceStore';

function SceneTelemetry({ model }: { model: OptionalModelState }) {
  const { progress, active } = useProgress();
  const setProgress = useExperienceStore((state) => state.setAssetProgress);
  const setReady = useExperienceStore((state) => state.setSceneReady);

  useEffect(() => {
    const nextProgress = model.availability === 'missing' ? 100 : model.availability === 'checking' ? 8 : Math.round(progress);
    setProgress(nextProgress);
    if (model.availability === 'missing' || (model.availability === 'available' && !active && progress >= 99)) {
      setReady(true);
    }
  }, [active, model.availability, progress, setProgress, setReady]);

  return null;
}

function Scene({ model }: { model: OptionalModelState }) {
  return (
    <>
      <SceneTelemetry model={model} />
      <StudioEnvironment />
      <CameraRig />
      <Suspense fallback={null}>
        <ClassicCar model={model} />
      </Suspense>
    </>
  );
}

export function Experience() {
  const model = useOptionalModel();
  const quality = useQuality();

  return (
    <div className="experience-canvas" aria-hidden="true">
      <Canvas
        camera={{ position: [7.8, 3.8, 8.7], fov: 34, near: 0.1, far: 100 }}
        dpr={quality.dpr}
        shadows={quality.shadows}
        gl={{ antialias: quality.level !== 'low', alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#090a0a', 1);
        }}
      >
        <Scene model={model} />
      </Canvas>
    </div>
  );
}

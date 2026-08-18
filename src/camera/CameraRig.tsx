import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector3 } from 'three';
import { CAMERA_PRESETS, MOBILE_CAMERA_OVERRIDES } from '../config/carConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useResponsive } from '../hooks/useResponsive';
import { useExperienceStore } from '../store/useExperienceStore';
import { isCarDebugEnabled, useCarDebugStore } from '../experience/debug/useCarDebugStore';

function toVector3(value: { x: number; y: number; z: number }): Vector3 {
  return new Vector3(value.x, value.y, value.z);
}

export function CameraRig() {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const cameraMode = useExperienceStore((state) => state.cameraMode);
  const cinematicActive = useExperienceStore((state) => state.cinematicActive);
  const setCameraMode = useExperienceStore((state) => state.setCameraMode);
  const setCinematicActive = useExperienceStore((state) => state.setCinematicActive);
  const reducedMotion = useReducedMotion();
  const { isMobile } = useResponsive();
  const debugEnabled = isCarDebugEnabled();
  const setDebugCamera = useCarDebugStore((state) => state.setCamera);
  const cameraTuning = useCarDebugStore((state) => state.cameraTuning);
  const cameraOverride = useCarDebugStore((state) => state.cameraOverride);
  const preset = useMemo(() => {
    if (cameraMode === 'free') return null;
    const base = CAMERA_PRESETS[cameraMode];
    return isMobile ? MOBILE_CAMERA_OVERRIDES[cameraMode] ?? base : base;
  }, [cameraMode, isMobile]);
  const destination = useMemo(() => (preset ? toVector3(preset.position) : null), [preset]);
  const lookAt = useMemo(() => (preset ? toVector3(preset.target) : null), [preset]);

  useEffect(() => {
    if (cameraMode === 'free') {
      setCinematicActive(false);
      return undefined;
    }
    setCinematicActive(!reducedMotion);
    const timeout = window.setTimeout(() => setCinematicActive(false), reducedMotion ? 40 : 1350);
    return () => window.clearTimeout(timeout);
  }, [cameraMode, reducedMotion, setCinematicActive]);

  useFrame((state, delta) => {
    if (!controls.current) return;
    const tunedDestination = debugEnabled && cameraOverride ? toVector3(cameraTuning.position) : destination;
    const tunedLookAt = debugEnabled && cameraOverride ? toVector3(cameraTuning.target) : lookAt;
    const tunedFov = debugEnabled && cameraOverride ? cameraTuning.fov : preset?.fov ?? 34;
    if (tunedDestination && tunedLookAt) {
      const easing = reducedMotion ? 1 : 1 - Math.exp(-delta * 2.8);
      camera.position.lerp(tunedDestination, easing);
      controls.current.target.lerp(tunedLookAt, easing);
      if ('fov' in camera) camera.fov = MathUtils.damp(camera.fov, tunedFov, 3, delta);
      camera.updateProjectionMatrix();
    }
    controls.current.enabled = !cinematicActive && !(debugEnabled && cameraOverride);
    controls.current.update();
    if (debugEnabled && state.clock.elapsedTime % 0.25 < delta) {
      setDebugCamera({
        position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        target: { x: controls.current.target.x, y: controls.current.target.y, z: controls.current.target.z },
        fov: 'fov' in camera ? camera.fov : 0,
      });
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      minDistance={2.15}
      maxDistance={9.2}
      minPolarAngle={Math.PI * 0.22}
      maxPolarAngle={Math.PI * 0.47}
      target={[0, 0.72, 0]}
      onStart={() => {
        setCameraMode('free');
        setCinematicActive(false);
      }}
      onEnd={() => setCinematicActive(false)}
    />
  );
}

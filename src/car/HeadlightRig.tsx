import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  DoubleSide,
  MathUtils,
  MeshBasicMaterial,
  PointLight,
  Quaternion,
  SpotLight,
  Vector3,
} from 'three';
import type { Object3D } from 'three';
import { animateHeadlightMaterials, initializeHeadlightMaterials } from './meshUtils';

interface HeadlightRigProps {
  positions: [number, number, number][];
  direction: [number, number, number];
  enabled: boolean;
  lensObjects?: Object3D[];
  color?: string;
  distance?: number;
  intensity?: number;
}

export function HeadlightRig({
  positions,
  direction,
  enabled,
  lensObjects = [],
  color = '#fff0bd',
  distance = 11,
  intensity = 680,
}: HeadlightRigProps) {
  const spotLights = useRef<SpotLight[]>([]);
  const localLights = useRef<PointLight[]>([]);
  const glowMaterials = useRef<MeshBasicMaterial[]>([]);
  const haloMaterials = useRef<MeshBasicMaterial[]>([]);
  const beamMaterials = useRef<MeshBasicMaterial[]>([]);

  useLayoutEffect(() => {
    initializeHeadlightMaterials(lensObjects);
  }, [lensObjects]);

  useFrame((_, delta) => {
    const spotTarget = enabled ? intensity : 0;
    const localTarget = enabled ? 18 : 0;
    const glowTarget = enabled ? 0.64 : 0;
    const haloTarget = enabled ? 0.16 : 0;
    const beamTarget = enabled ? 0.022 : 0;
    spotLights.current.forEach((light) => {
      light.intensity = MathUtils.damp(light.intensity, spotTarget, 5.5, delta);
    });
    localLights.current.forEach((light) => {
      light.intensity = MathUtils.damp(light.intensity, localTarget, 6.5, delta);
    });
    glowMaterials.current.forEach((material) => {
      material.opacity = MathUtils.damp(material.opacity, glowTarget, 7, delta);
    });
    haloMaterials.current.forEach((material) => {
      material.opacity = MathUtils.damp(material.opacity, haloTarget, 6.2, delta);
    });
    beamMaterials.current.forEach((material) => {
      material.opacity = MathUtils.damp(material.opacity, beamTarget, 4.8, delta);
    });
    animateHeadlightMaterials(lensObjects, enabled, delta);
  });

  return (
    <group name="HeadlightRig">
      {positions.slice(0, 2).map((position, index) => (
        <HeadlightUnit
          key={`${position.join('-')}-${index}`}
          index={index}
          position={position}
          direction={direction}
          color={color}
          distance={distance}
          registerSpot={(light) => { spotLights.current[index] = light; }}
          registerLocal={(light) => { localLights.current[index] = light; }}
          registerGlow={(material) => { glowMaterials.current[index] = material; }}
          registerHalo={(material) => { haloMaterials.current[index] = material; }}
          registerBeam={(material) => { beamMaterials.current[index] = material; }}
        />
      ))}
    </group>
  );
}

interface HeadlightUnitProps {
  index: number;
  position: [number, number, number];
  direction: [number, number, number];
  color: string;
  distance: number;
  registerSpot: (light: SpotLight) => void;
  registerLocal: (light: PointLight) => void;
  registerGlow: (material: MeshBasicMaterial) => void;
  registerHalo: (material: MeshBasicMaterial) => void;
  registerBeam: (material: MeshBasicMaterial) => void;
}

function HeadlightUnit({
  index,
  position,
  direction,
  color,
  distance,
  registerSpot,
  registerLocal,
  registerGlow,
  registerHalo,
  registerBeam,
}: HeadlightUnitProps) {
  const spot = useRef<SpotLight>(null);
  const orientation = useMemo(() => {
    const forward = new Vector3(...direction).normalize();
    const target = forward.clone().multiplyScalar(5.8).add(new Vector3(0, -0.26, 0));
    const circleQuaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), forward);
    // ConeGeometry points toward local +Y at its tip, so its open/outward axis
    // is local -Y. Align that axis with the audited physical-forward vector.
    const beamQuaternion = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), forward);
    const toTuple = (vector: Vector3): [number, number, number] => [vector.x, vector.y, vector.z];
    return {
      target,
      pointPosition: toTuple(forward.clone().multiplyScalar(0.025)),
      glowPosition: toTuple(forward.clone().multiplyScalar(0.012)),
      haloPosition: toTuple(forward.clone().multiplyScalar(0.008)),
      beamPosition: toTuple(forward.clone().multiplyScalar(2.4).add(new Vector3(0, -0.13, 0))),
      circleQuaternion,
      beamQuaternion,
    };
  }, [direction]);

  useEffect(() => {
    const light = spot.current;
    const parent = light?.parent;
    if (!light || !parent) return undefined;
    light.target.position.copy(orientation.target);
    parent.add(light.target);
    light.target.updateMatrixWorld();
    return () => {
      parent.remove(light.target);
    };
  }, [orientation.target]);

  return (
    <group name={`HeadlightUnit_${index}`} position={position}>
      <spotLight
        ref={(light) => {
          spot.current = light;
          if (light) registerSpot(light);
        }}
        color={color}
        intensity={0}
        distance={distance}
        angle={0.27}
        penumbra={0.72}
        decay={2}
      />
      <pointLight
        ref={(light) => { if (light) registerLocal(light); }}
        position={orientation.pointPosition}
        color={color}
        intensity={0}
        distance={1.15}
        decay={2}
      />
      <mesh position={orientation.glowPosition} quaternion={orientation.circleQuaternion} renderOrder={4}>
        <circleGeometry args={[0.085, 24]} />
        <meshBasicMaterial
          ref={(material) => { if (material) registerGlow(material); }}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={orientation.haloPosition} quaternion={orientation.circleQuaternion} renderOrder={3}>
        <circleGeometry args={[0.14, 28]} />
        <meshBasicMaterial
          ref={(material) => { if (material) registerHalo(material); }}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={orientation.beamPosition} quaternion={orientation.beamQuaternion} renderOrder={1}>
        <coneGeometry args={[0.7, 4.8, 20, 1, true]} />
        <meshBasicMaterial
          ref={(material) => { if (material) registerBeam(material); }}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

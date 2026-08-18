import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  MathUtils,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import type { WheelStyleId } from '../types';
import type { WheelAnchor } from '../experience/car/modelAdapter';

export function WheelAccents({ anchors, style }: { anchors: WheelAnchor[]; style: WheelStyleId }) {
  return (
    <group name="LegacyWheelAccents">
      {anchors.map((anchor, index) => (
        <WheelAccent key={`${anchor.position.join('-')}-${index}`} anchor={anchor} style={style} />
      ))}
    </group>
  );
}

function WheelAccent({ anchor, style }: { anchor: WheelAnchor; style: WheelStyleId }) {
  const whitewall = useRef<MeshStandardMaterial>(null);
  const trim = useRef<MeshPhysicalMaterial>(null);
  const hub = useRef<MeshPhysicalMaterial>(null);
  const targets = useMemo(() => {
    if (style === 'vintage-whitewall') {
      return { trim: new Color('#aa936b'), hub: new Color('#8f795b'), metalness: 0.72, roughness: 0.34 };
    }
    if (style === 'dark-touring') {
      return { trim: new Color('#303438'), hub: new Color('#171a1d'), metalness: 0.48, roughness: 0.48 };
    }
    return { trim: new Color('#d5d2c8'), hub: new Color('#bcbab3'), metalness: 0.94, roughness: 0.18 };
  }, [style]);

  useFrame((_, delta) => {
    const easing = 1 - Math.exp(-delta * 7);
    if (whitewall.current) {
      whitewall.current.opacity = MathUtils.damp(
        whitewall.current.opacity,
        style === 'vintage-whitewall' ? 0.94 : 0,
        7,
        delta,
      );
    }
    if (trim.current) {
      trim.current.color.lerp(targets.trim, easing);
      trim.current.opacity = MathUtils.damp(trim.current.opacity, style === 'dark-touring' ? 0.28 : 0.82, 7, delta);
      trim.current.metalness = MathUtils.damp(trim.current.metalness, targets.metalness, 7, delta);
      trim.current.roughness = MathUtils.damp(trim.current.roughness, targets.roughness, 7, delta);
    }
    if (hub.current) {
      hub.current.color.lerp(targets.hub, easing);
      hub.current.metalness = MathUtils.damp(hub.current.metalness, targets.metalness, 7, delta);
      hub.current.roughness = MathUtils.damp(hub.current.roughness, targets.roughness, 7, delta);
    }
  });

  const outwardOffset = anchor.side === 'left' ? -0.003 : 0.003;
  return (
    <group position={anchor.position}>
      <mesh position={[0, 0, outwardOffset]} renderOrder={2}>
        <ringGeometry args={[anchor.radius * 0.61, anchor.radius * 0.79, 48]} />
        <meshStandardMaterial
          ref={whitewall}
          color="#ded8c9"
          roughness={0.72}
          metalness={0.02}
          transparent
          opacity={0}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, outwardOffset * 1.5]} renderOrder={3}>
        <ringGeometry args={[anchor.radius * 0.39, anchor.radius * 0.47, 40]} />
        <meshPhysicalMaterial
          ref={trim}
          color={targets.trim}
          metalness={targets.metalness}
          roughness={targets.roughness}
          clearcoat={0.35}
          transparent
          opacity={0.82}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, outwardOffset * 2]} renderOrder={4}>
        <circleGeometry args={[anchor.radius * 0.2, 32]} />
        <meshPhysicalMaterial
          ref={hub}
          color={targets.hub}
          metalness={targets.metalness}
          roughness={targets.roughness}
          clearcoat={0.42}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

import { useFrame } from '@react-three/fiber';
import { RoundedBox, useCursor } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';
import { MathUtils, type Group } from 'three';
import { EXTERIOR_COLORS, INTERIOR_COLORS } from '../config/carConfig';
import type { ExteriorColorId, InteriorColorId, WheelStyleId } from '../types';
import { HeadlightRig } from './HeadlightRig';
import { useExperienceStore } from '../store/useExperienceStore';

interface FallbackCarProps {
  exterior: ExteriorColorId;
  interior: InteriorColorId;
  wheels: WheelStyleId;
  headlightsOn: boolean;
  doorsOpen: boolean;
}

const wheelPositions: [number, number, number][] = [
  [2.1, 0.72, 1.18],
  [2.1, 0.72, -1.18],
  [-2.15, 0.72, 1.18],
  [-2.15, 0.72, -1.18],
];

function Wheel({ position, style }: { position: [number, number, number]; style: WheelStyleId }) {
  const hubColor = style === 'dark-touring' ? '#202326' : '#b0a18a';
  const wallColor = style === 'vintage-whitewall' ? '#d4d0c5' : '#1a1b1c';
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.3, 32]} />
        <meshStandardMaterial color="#090a0a" roughness={0.72} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.17, 0]} castShadow>
        <torusGeometry args={[0.48, 0.075, 10, 32]} />
        <meshStandardMaterial color={wallColor} roughness={0.48} metalness={style === 'vintage-whitewall' ? 0.05 : 0.65} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.08, 24]} />
        <meshPhysicalMaterial color={hubColor} metalness={0.9} roughness={0.22} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 0.245, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.1, 16]} />
        <meshStandardMaterial color="#d0b886" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

function Door({ side, open, interiorHex, exteriorHex }: { side: 1 | -1; open: boolean; interiorHex: string; exteriorHex: string }) {
  const pivot = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useFrame((_, delta) => {
    if (!pivot.current) return;
    const target = open ? side * -1 : 0;
    pivot.current.rotation.y = MathUtils.damp(pivot.current.rotation.y, target, 5.2, delta);
  });

  return (
    <group
      ref={pivot}
      position={[-0.975, 1.28, side * 1.09]}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      aria-label="Car door"
    >
      <group position={[0.875, 0, 0]}>
        <RoundedBox args={[1.75, 0.74, 0.1]} radius={0.08} smoothness={3} castShadow>
          <meshPhysicalMaterial color={exteriorHex} metalness={0.78} roughness={0.25} clearcoat={0.6} />
        </RoundedBox>
        <mesh position={[0.22, -0.03, side * 0.064]}>
          <boxGeometry args={[0.55, 0.05, 0.035]} />
          <meshStandardMaterial color={interiorHex} roughness={0.58} />
        </mesh>
        <mesh position={[0.36, 0.16, side * 0.09]}>
          <boxGeometry args={[0.24, 0.04, 0.04]} />
          <meshStandardMaterial color="#c8a66d" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export function FallbackCar({ exterior, interior, wheels, headlightsOn, doorsOpen }: FallbackCarProps) {
  const setCapabilities = useExperienceStore((state) => state.setCapabilities);
  const exteriorHex = EXTERIOR_COLORS[exterior].hex;
  const interiorHex = INTERIOR_COLORS[interior].hex;
  const [hoveredBody, setHoveredBody] = useState(false);
  useCursor(hoveredBody);

  useEffect(() => {
    setCapabilities({ body: true, interior: true, wheels: true, headlights: true, doors: true });
  }, [setCapabilities]);

  return (
    <group
      scale={0.82}
      position={[0, -0.01, 0]}
      rotation={[0, Math.PI, 0]}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHoveredBody(true);
      }}
      onPointerOut={() => setHoveredBody(false)}
    >
      <RoundedBox args={[6.5, 1.02, 2.22]} radius={0.26} smoothness={5} position={[0, 1.06, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={exteriorHex} metalness={0.8} roughness={0.25} clearcoat={0.68} clearcoatRoughness={0.16} />
      </RoundedBox>
      <RoundedBox args={[6.78, 0.32, 2.08]} radius={0.1} smoothness={3} position={[0, 0.68, 0]} castShadow>
        <meshStandardMaterial color="#101112" metalness={0.72} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[2.2, 0.34, 2.11]} radius={0.08} smoothness={3} position={[2.03, 1.68, 0]} castShadow>
        <meshPhysicalMaterial color={exteriorHex} metalness={0.8} roughness={0.24} clearcoat={0.62} />
      </RoundedBox>
      <RoundedBox args={[1.32, 0.42, 2.08]} radius={0.08} smoothness={3} position={[-2.35, 1.54, 0]} castShadow>
        <meshPhysicalMaterial color={exteriorHex} metalness={0.8} roughness={0.24} clearcoat={0.62} />
      </RoundedBox>

      <RoundedBox args={[2.7, 0.88, 1.84]} radius={0.24} smoothness={5} position={[-0.36, 1.83, 0]} castShadow>
        <meshPhysicalMaterial color="#0f1518" metalness={0.22} roughness={0.18} clearcoat={0.75} transmission={0.02} />
      </RoundedBox>
      <mesh position={[-0.3, 1.82, 0]}>
        <boxGeometry args={[2.12, 0.42, 1.95]} />
        <meshPhysicalMaterial color="#1d262a" metalness={0.18} roughness={0.22} transparent opacity={0.65} />
      </mesh>
      <mesh position={[-0.95, 1.45, 0]}>
        <boxGeometry args={[0.82, 0.64, 0.82]} />
        <meshStandardMaterial color={interiorHex} roughness={0.62} />
      </mesh>
      <mesh position={[0.3, 1.45, 0]}>
        <boxGeometry args={[0.82, 0.64, 0.82]} />
        <meshStandardMaterial color={interiorHex} roughness={0.62} />
      </mesh>

      <mesh position={[3.37, 1.08, 0]} castShadow>
        <boxGeometry args={[0.12, 0.52, 1.74]} />
        <meshStandardMaterial color="#7c7d7c" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.54, -0.18, 0.18, 0.54].map((offset) => (
        <mesh key={offset} position={[3.44, 1.12, offset]}>
          <boxGeometry args={[0.08, 0.36, 0.055]} />
          <meshStandardMaterial color="#131516" metalness={0.6} roughness={0.24} />
        </mesh>
      ))}
      <mesh position={[3.48, 0.66, 0]}>
        <boxGeometry args={[0.08, 0.12, 1.52]} />
        <meshStandardMaterial color="#c2a16a" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[-3.37, 1.02, 0]}>
        <boxGeometry args={[0.08, 0.36, 1.65]} />
        <meshStandardMaterial color="#6f1719" emissive="#3b0507" emissiveIntensity={0.3} roughness={0.28} />
      </mesh>

      <HeadlightRig
        positions={[[3.48, 1.28, 0.72], [3.48, 1.28, -0.72]]}
        direction={[1, 0, 0]}
        enabled={headlightsOn}
      />

      <group position={[0, 0, 0]}>
        {wheelPositions.map((position) => (
          <Wheel key={position.join('-')} position={position} style={wheels} />
        ))}
      </group>
      <Door side={1} open={doorsOpen} interiorHex={interiorHex} exteriorHex={exteriorHex} />
      <Door side={-1} open={doorsOpen} interiorHex={interiorHex} exteriorHex={exteriorHex} />

      <mesh position={[0, 0.57, 0]}>
        <boxGeometry args={[5.7, 0.08, 1.76]} />
        <meshStandardMaterial color="#050606" metalness={0.7} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <boxGeometry args={[4.5, 0.04, 0.86]} />
        <meshStandardMaterial color="#c4a46f" metalness={0.72} roughness={0.22} />
      </mesh>
    </group>
  );
}

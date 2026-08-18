import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, DirectionalLight, Fog, MeshStandardMaterial, PointLight, SpotLight } from 'three';
import { STUDIO_THEMES } from '../config/studioThemes';
import { isCarDebugEnabled, useCarDebugStore } from '../experience/debug/useCarDebugStore';
import { useQuality } from '../hooks/useQuality';
import { useExperienceStore } from '../store/useExperienceStore';

function toColor(value: string): Color {
  return new Color(value);
}

export function StudioEnvironment() {
  const { scene } = useThree();
  const theme = useExperienceStore((state) => state.theme);
  const quality = useQuality();
  const themeConfig = STUDIO_THEMES[theme];
  const debugEnabled = isCarDebugEnabled();
  const lightIntensities = useCarDebugStore((state) => state.lightIntensities);
  const lightOverride = useCarDebugStore((state) => state.lightOverride);
  const targets = useMemo(() => ({
    background: toColor(themeConfig.pageBackground),
    fog: toColor(themeConfig.fog),
    floor: toColor(themeConfig.floor),
    key: toColor(themeConfig.key.color),
    fill: toColor(themeConfig.fill.color),
    rim: toColor(themeConfig.rim.color),
    top: toColor(themeConfig.top.color),
    front: toColor(themeConfig.front.color),
  }), [themeConfig]);
  const keyLight = useRef<DirectionalLight>(null);
  const fillLight = useRef<SpotLight>(null);
  const rimLight = useRef<PointLight>(null);
  const topLight = useRef<DirectionalLight>(null);
  const frontLight = useRef<SpotLight>(null);
  const floorMaterial = useRef<MeshStandardMaterial>(null);

  useEffect(() => {
    scene.background = new Color(themeConfig.pageBackground);
    scene.fog = new Fog(themeConfig.fog, 7, 21);
  }, [scene, themeConfig.fog, themeConfig.pageBackground]);

  useFrame((_, delta) => {
    const easing = Math.min(1, delta * 3.2);
    if (scene.background instanceof Color) scene.background.lerp(targets.background, easing);
    if (scene.fog) scene.fog.color.lerp(targets.fog, easing);
    if (floorMaterial.current) floorMaterial.current.color.lerp(targets.floor, easing);
    if (keyLight.current) {
      keyLight.current.color.lerp(targets.key, easing);
      const intensity = debugEnabled && lightOverride ? lightIntensities.key : themeConfig.key.intensity;
      keyLight.current.intensity += (intensity - keyLight.current.intensity) * easing;
    }
    if (fillLight.current) {
      fillLight.current.color.lerp(targets.fill, easing);
      const intensity = debugEnabled && lightOverride ? lightIntensities.fill : themeConfig.fill.intensity;
      fillLight.current.intensity += (intensity - fillLight.current.intensity) * easing;
    }
    if (rimLight.current) {
      rimLight.current.color.lerp(targets.rim, easing);
      const intensity = debugEnabled && lightOverride ? lightIntensities.rim : themeConfig.rim.intensity;
      rimLight.current.intensity += (intensity - rimLight.current.intensity) * easing;
    }
    if (topLight.current) {
      topLight.current.color.lerp(targets.top, easing);
      const intensity = debugEnabled && lightOverride ? lightIntensities.top : themeConfig.top.intensity;
      topLight.current.intensity += (intensity - topLight.current.intensity) * easing;
    }
    if (frontLight.current) {
      frontLight.current.color.lerp(targets.front, easing);
      const intensity = debugEnabled && lightOverride ? lightIntensities.front : themeConfig.front.intensity;
      frontLight.current.intensity += (intensity - frontLight.current.intensity) * easing;
    }
  });

  return (
    <>
      <ambientLight intensity={theme === 'dark' ? 0.2 : 0.42} color={theme === 'dark' ? '#b8c3cc' : '#fffaf0'} />
      <directionalLight
        ref={keyLight}
        castShadow={quality.shadows}
        position={themeConfig.key.position}
        intensity={themeConfig.key.intensity}
        color={themeConfig.key.color}
        shadow-mapSize-width={quality.level === 'high' ? 1536 : 1024}
        shadow-mapSize-height={quality.level === 'high' ? 1536 : 1024}
        shadow-bias={-0.00016}
      />
      <spotLight ref={fillLight} position={themeConfig.fill.position} intensity={themeConfig.fill.intensity} distance={18} angle={0.62} penumbra={0.95} color={themeConfig.fill.color} />
      <pointLight ref={rimLight} position={themeConfig.rim.position} intensity={themeConfig.rim.intensity} distance={16} decay={2} color={themeConfig.rim.color} />
      <directionalLight ref={topLight} position={themeConfig.top.position} intensity={themeConfig.top.intensity} color={themeConfig.top.color} />
      <spotLight ref={frontLight} position={themeConfig.front.position} intensity={themeConfig.front.intensity} distance={16} angle={0.42} penumbra={0.88} color={themeConfig.front.color} />

      <Environment key={theme} resolution={64} frames={1} background={false} environmentIntensity={themeConfig.environmentIntensity}>
        <Lightformer form="rect" intensity={themeConfig.environmentIntensity * 3} color={themeConfig.key.color} scale={[5.8, 1.2, 1]} position={[2.8, 5.6, 3.8]} rotation={[0, -0.38, 0]} />
        <Lightformer form="rect" intensity={themeConfig.environmentIntensity * 2.2} color={themeConfig.rim.color} scale={[3.5, 0.8, 1]} position={[-3.8, 3.2, -3.5]} rotation={[0, 0.8, 0]} />
        <Lightformer form="rect" intensity={themeConfig.environmentIntensity * 1.7} color={themeConfig.top.color} scale={[4.5, 0.55, 1]} position={[0, 6.5, 0]} rotation={[0, 0, 0]} />
      </Environment>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial ref={floorMaterial} color={themeConfig.floor} metalness={0.38} roughness={theme === 'dark' ? 0.32 : 0.5} envMapIntensity={themeConfig.environmentIntensity} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[2.35, 5.4, 96]} />
        <meshBasicMaterial color={themeConfig.accent} transparent opacity={theme === 'dark' ? 0.045 : 0.075} side={2} />
      </mesh>
      {quality.contactShadows && (
        <ContactShadows position={[0, 0.018, 0]} opacity={themeConfig.contactShadowOpacity} scale={7.6} blur={2.25} far={3.8} resolution={quality.level === 'high' ? 1024 : 512} color={theme === 'dark' ? '#080909' : '#665f55'} />
      )}
    </>
  );
}

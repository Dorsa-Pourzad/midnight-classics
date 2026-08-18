import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { EXTERIOR_COLORS, INTERIOR_COLORS } from '../config/carConfig';
import { CAR_MODEL_CONFIG, DOOR_HINGES, MODEL_MESH_MAP } from '../experience/car/modelMeshMap';
import { createModelAdapter, type ModelAdapter } from '../experience/car/modelAdapter';
import { ModelInspector } from '../experience/car/ModelInspector';
import { isCarDebugEnabled, useCarDebugStore } from '../experience/debug/useCarDebugStore';
import { useConfiguratorStore } from '../store/useConfiguratorStore';
import { useExperienceStore } from '../store/useExperienceStore';
import { animateDoorHinge, disposeDoorHinge, type RuntimeDoorHinge } from './DoorHinge';
import { HeadlightRig } from './HeadlightRig';
import { WheelAccents } from './WheelAccents';
import { CarHotspots } from './CarHotspots';
import { applyInterior, applyPaint, applyWheelStyle, warnMissingMesh } from './meshUtils';

interface RealClassicCarProps {
  url: string;
}

export function RealClassicCar({ url }: RealClassicCarProps) {
  const { scene } = useGLTF(url);
  const rawComponentAudit = import.meta.env.DEV
    && new URLSearchParams(window.location.search).get('rawModelComponents') === '1';
  const adapter = useMemo(() => createModelAdapter(scene, { rawComponents: rawComponentAudit }), [rawComponentAudit, scene]);
  const instance = adapter.root;
  const exterior = useConfiguratorStore((state) => state.selectedExterior);
  const interior = useConfiguratorStore((state) => state.selectedInterior);
  const wheels = useConfiguratorStore((state) => state.selectedWheels);
  const headlightsOn = useConfiguratorStore((state) => state.headlightsOn);
  const doorsOpen = useConfiguratorStore((state) => state.doorsOpen);
  const setCapabilities = useExperienceStore((state) => state.setCapabilities);
  const debugEnabled = isCarDebugEnabled();
  const debugScale = useCarDebugStore((state) => state.modelScale);
  const debugPosition = useCarDebugStore((state) => state.modelPosition);
  const debugRotation = useCarDebugStore((state) => state.modelRotation);
  const debugFloorOffset = useCarDebugStore((state) => state.floorOffset);
  const debugLeftHinge = useCarDebugStore((state) => state.leftHinge);
  const debugRightHinge = useCarDebugStore((state) => state.rightHinge);
  const doorHinges = useRef<RuntimeDoorHinge[]>([]);
  const disposalTimers = useRef<Map<ModelAdapter, number>>(new Map());

  const hingeOverrides = useMemo(() => {
    const leftConfig = debugEnabled ? {
      ...DOOR_HINGES.left,
      hingePosition: { x: debugLeftHinge.x, y: debugLeftHinge.y, z: debugLeftHinge.z },
      openAngle: debugLeftHinge.openAngle,
    } : DOOR_HINGES.left;
    const rightConfig = debugEnabled ? {
      ...DOOR_HINGES.right,
      hingePosition: { x: debugRightHinge.x, y: debugRightHinge.y, z: debugRightHinge.z },
      openAngle: debugRightHinge.openAngle,
    } : DOOR_HINGES.right;
    return { left: leftConfig, right: rightConfig };
  }, [debugEnabled, debugLeftHinge, debugRightHinge]);
  const headlightPositions = adapter.headlightAnchors;

  useLayoutEffect(() => {
    const hinges = adapter.createDoorHinges(hingeOverrides);
    doorHinges.current = hinges;
    return () => {
      hinges.forEach((hinge) => disposeDoorHinge(instance, hinge));
      if (doorHinges.current === hinges) doorHinges.current = [];
    };
  }, [adapter, hingeOverrides, instance]);

  useEffect(() => {
    const timers = disposalTimers.current;
    const pending = timers.get(adapter);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      timers.delete(adapter);
    }
    return () => {
      const timer = window.setTimeout(() => {
        adapter.dispose();
        timers.delete(adapter);
      }, 0);
      timers.set(adapter, timer);
    };
  }, [adapter]);

  useEffect(() => {
    const { parts } = adapter;
    const wheelsMapped = parts.wheelGroups.every((group) => group.length > 0)
      || Object.values(parts.wheelVariants).some((variant) => (variant?.length ?? 0) > 0);
    const doorsMapped = parts.leftDoor.length > 0 && parts.rightDoor.length > 0;
    setCapabilities({
      body: parts.body.length > 0,
      interior: parts.interior.length > 0,
      wheels: wheelsMapped,
      headlights: parts.headlights.length >= 2,
      doors: doorsMapped,
    });
    if (parts.body.length === 0) warnMissingMesh('body', MODEL_MESH_MAP.body);
    if (parts.interior.length === 0) warnMissingMesh('interior', MODEL_MESH_MAP.interior);
    if (!wheelsMapped) warnMissingMesh('wheels', [
      ...MODEL_MESH_MAP.frontLeftWheel,
      ...MODEL_MESH_MAP.frontRightWheel,
      ...MODEL_MESH_MAP.rearLeftWheel,
      ...MODEL_MESH_MAP.rearRightWheel,
    ]);
    if (parts.headlights.length < 2) warnMissingMesh('headlights', MODEL_MESH_MAP.headlights);
    if (!doorsMapped) warnMissingMesh('doors', [...MODEL_MESH_MAP.leftDoor, ...MODEL_MESH_MAP.rightDoor]);
  }, [adapter, setCapabilities]);

  useEffect(() => {
    const paintable = new Map([
      ...adapter.parts.body,
      ...adapter.parts.leftDoor,
      ...adapter.parts.rightDoor,
    ].map((object) => [object.uuid, object]));
    paintable.forEach((object) => applyPaint(object, EXTERIOR_COLORS[exterior].hex));
  }, [adapter, exterior]);

  useEffect(() => {
    adapter.parts.interior.forEach((object) => applyInterior(object, INTERIOR_COLORS[interior].hex));
  }, [adapter, interior]);

  useEffect(() => {
    Object.entries(adapter.parts.wheelVariants).forEach(([style, objects]) => {
      objects?.forEach((object) => {
        object.visible = style === wheels;
      });
    });
    adapter.parts.wheelGroups.flat().forEach((object) => applyWheelStyle(object, wheels));
    adapter.parts.wheelVariants[wheels]?.forEach((object) => applyWheelStyle(object, wheels));
  }, [adapter, wheels]);

  useFrame((_, delta) => {
    doorHinges.current.forEach((hinge) => animateDoorHinge(hinge, doorsOpen, delta));
  });

  const transform = debugEnabled ? {
    scale: debugScale,
    position: { ...debugPosition, y: debugPosition.y + debugFloorOffset },
    rotation: debugRotation,
  } : {
    scale: CAR_MODEL_CONFIG.scale,
    position: { ...CAR_MODEL_CONFIG.position, y: CAR_MODEL_CONFIG.position.y + CAR_MODEL_CONFIG.groundOffset },
    rotation: CAR_MODEL_CONFIG.rotation,
  };

  return (
    <group
      scale={transform.scale}
      position={[transform.position.x, transform.position.y, transform.position.z]}
      rotation={[transform.rotation.x, transform.rotation.y, transform.rotation.z]}
    >
      <primitive object={instance} />
      {headlightPositions.length > 0 && (
        <HeadlightRig
          positions={headlightPositions}
          direction={adapter.headlightDirection}
          enabled={headlightsOn}
          lensObjects={adapter.parts.headlights}
        />
      )}
      {!rawComponentAudit && adapter.format === 'legacy-merged' && <WheelAccents anchors={adapter.wheelAnchors} style={wheels} />}
      {!rawComponentAudit && <CarHotspots anchors={adapter.hotspots} />}
      {debugEnabled && <ModelInspector root={instance} minimumComponentTriangles={rawComponentAudit ? 100 : 400} />}
    </group>
  );
}

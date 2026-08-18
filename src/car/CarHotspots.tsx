import { Html } from '@react-three/drei';
import type { CarHotspotAnchors } from '../experience/car/modelAdapter';
import { useConfiguratorStore } from '../store/useConfiguratorStore';
import { useExperienceStore } from '../store/useExperienceStore';

export function CarHotspots({ anchors }: { anchors: CarHotspotAnchors }) {
  const activeSection = useExperienceStore((state) => state.activeSection);
  const doorsOpen = useConfiguratorStore((state) => state.doorsOpen);
  const headlightsOn = useConfiguratorStore((state) => state.headlightsOn);
  const toggleDoors = useConfiguratorStore((state) => state.toggleDoors);
  const toggleHeadlights = useConfiguratorStore((state) => state.toggleHeadlights);
  const showDoor = activeSection === 'experience';
  const showHeadlights = activeSection === 'details' || activeSection === 'experience';

  if (!showDoor && !showHeadlights) return null;

  return (
    <group name="CarHotspots">
      {showDoor && anchors.door && (
        <Hotspot
          position={anchors.door}
          label={doorsOpen ? 'Close doors' : 'Open doors'}
          active={doorsOpen}
          onClick={toggleDoors}
        />
      )}
      {showHeadlights && anchors.headlights && (
        <Hotspot
          position={anchors.headlights}
          label={headlightsOn ? 'Turn lamps off' : 'Turn lamps on'}
          active={headlightsOn}
          onClick={toggleHeadlights}
        />
      )}
    </group>
  );
}

function Hotspot({
  position,
  label,
  active,
  onClick,
}: {
  position: [number, number, number];
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Html position={position} center distanceFactor={1.8} zIndexRange={[7, 3]} style={{ pointerEvents: 'none' }}>
      <button
        type="button"
        className={`car-hotspot ${active ? 'car-hotspot--active' : ''}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
        aria-hidden="true"
        tabIndex={-1}
      >
        <span className="car-hotspot__dot" />
        <span className="car-hotspot__label">{label}</span>
      </button>
    </Html>
  );
}

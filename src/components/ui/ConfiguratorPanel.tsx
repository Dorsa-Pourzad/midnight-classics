import { useEffect, useState, type CSSProperties } from 'react';
import { EXTERIOR_COLORS, INTERIOR_COLORS, WHEEL_STYLES } from '../../config/carConfig';
import { useResponsive } from '../../hooks/useResponsive';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { useExperienceStore } from '../../store/useExperienceStore';
import type { CameraMode, ExteriorColorId, InteriorColorId, WheelStyleId } from '../../types';
import { Icon } from './Icon';

const CAMERA_VIEWS: { id: Exclude<CameraMode, 'free'>; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'detail', label: 'Detail' },
  { id: 'interior', label: 'Cabin' },
];

export function ConfiguratorPanel() {
  const { isMobile } = useResponsive();
  const [open, setOpen] = useState(() => !isMobile);
  const activeSection = useExperienceStore((state) => state.activeSection);
  const cameraMode = useExperienceStore((state) => state.cameraMode);
  const setCameraMode = useExperienceStore((state) => state.setCameraMode);
  const capabilities = useExperienceStore((state) => state.capabilities);
  const exterior = useConfiguratorStore((state) => state.selectedExterior);
  const interior = useConfiguratorStore((state) => state.selectedInterior);
  const wheels = useConfiguratorStore((state) => state.selectedWheels);
  const setExterior = useConfiguratorStore((state) => state.setExterior);
  const setInterior = useConfiguratorStore((state) => state.setInterior);
  const setWheels = useConfiguratorStore((state) => state.setWheels);
  useEffect(() => {
    if (activeSection === 'exterior' || activeSection === 'interior') {
      setOpen(true);
    } else if (activeSection === 'details' || activeSection === 'experience' || activeSection === 'legacy' || activeSection === 'final') {
      setOpen(false);
    }
  }, [activeSection]);

  useEffect(() => {
    if (isMobile && activeSection !== 'exterior' && activeSection !== 'interior') setOpen(false);
  }, [activeSection, isMobile]);

  return (
    <>
      {!open && (
        <button className="configurator-launch" type="button" onClick={() => setOpen(true)} aria-controls="car-configurator" aria-expanded={false}>
          Configure <Icon name="chevron" />
        </button>
      )}
      <aside
        id="car-configurator"
        className={`configurator ${open ? 'configurator--visible' : ''}`}
        aria-label="Car configurator"
        aria-hidden={!open}
        inert={!open}
      >
      <div className="configurator__header">
        <div>
          <span className="eyebrow">Configuration / 01</span>
          <h2>Choose your<br /><em>character.</em></h2>
        </div>
        <button className="icon-button" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Collapse configurator' : 'Open configurator'} aria-expanded={open}>
          <Icon name={open ? 'close' : 'chevron'} />
        </button>
      </div>

      {open && (
        <div className="configurator__body">
          <div className="control-group">
            <div className="control-group__label"><span>Exterior</span><strong>{capabilities.body ? EXTERIOR_COLORS[exterior].name : 'Model map required'}</strong></div>
            <div className="swatches" role="radiogroup" aria-label="Exterior paint">
              {Object.values(EXTERIOR_COLORS).map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className={`swatch ${exterior === color.id ? 'swatch--active' : ''}`}
                  style={{ '--swatch': color.swatch } as CSSProperties}
                  onClick={() => setExterior(color.id as ExteriorColorId)}
                  disabled={!capabilities.body}
                  aria-label={color.name}
                  role="radio"
                  aria-checked={exterior === color.id}
                />
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-group__label"><span>Interior</span><strong>{capabilities.interior ? INTERIOR_COLORS[interior].name : 'Model map required'}</strong></div>
            <div className="choice-row" role="radiogroup" aria-label="Interior material">
              {Object.values(INTERIOR_COLORS).map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className={`choice-chip ${interior === color.id ? 'choice-chip--active' : ''}`}
                  onClick={() => setInterior(color.id as InteriorColorId)}
                  disabled={!capabilities.interior}
                  role="radio"
                  aria-checked={interior === color.id}
                >
                  <i style={{ backgroundColor: color.swatch }} />{color.name.replace(' Leather', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-group__label"><span>Wheels</span><strong>{capabilities.wheels ? WHEEL_STYLES[wheels].name : 'Mapping required'}</strong></div>
            <div className="choice-row choice-row--wheels" role="radiogroup" aria-label="Wheel style">
              {Object.values(WHEEL_STYLES).map((style) => (
                <button
                  key={style.id}
                  type="button"
                  className={`choice-chip ${wheels === style.id ? 'choice-chip--active' : ''}`}
                  onClick={() => setWheels(style.id as WheelStyleId)}
                  disabled={!capabilities.wheels}
                  role="radio"
                  aria-checked={wheels === style.id}
                >
                  {style.shortName}
                </button>
              ))}
            </div>
            {!capabilities.wheels && <p className="control-note">Wheel swaps activate when separate GLB wheel meshes are mapped.</p>}
          </div>

          <div className="control-group">
            <div className="control-group__label"><span>View</span><strong>{cameraMode === 'free' ? 'Free orbit' : CAMERA_VIEWS.find((view) => view.id === cameraMode)?.label}</strong></div>
            <div className="camera-choices" role="radiogroup" aria-label="Camera view">
              {CAMERA_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  className={`camera-choice ${cameraMode === view.id ? 'camera-choice--active' : ''}`}
                  onClick={() => setCameraMode(view.id)}
                  role="radio"
                  aria-checked={cameraMode === view.id}
                >
                  {view.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      </aside>
    </>
  );
}

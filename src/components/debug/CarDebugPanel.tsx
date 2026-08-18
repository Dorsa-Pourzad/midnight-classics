import { useState } from 'react';
import { useCarDebugStore, isCarDebugEnabled } from '../../experience/debug/useCarDebugStore';
import { Icon } from '../ui/Icon';

function formatVector(vector: { x: number; y: number; z: number }): string {
  return `[${vector.x.toFixed(3)}, ${vector.y.toFixed(3)}, ${vector.z.toFixed(3)}]`;
}

function NumberControl({ label, value, step = 0.01, onChange }: { label: string; value: number; step?: number; onChange: (value: number) => void }) {
  return (
    <label className="debug-number-control">
      <span>{label}</span>
      <input type="number" value={value} step={step} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function HingeControls({ side }: { side: 'left' | 'right' }) {
  const hinge = useCarDebugStore((state) => state[side === 'left' ? 'leftHinge' : 'rightHinge']);
  const setHinge = useCarDebugStore((state) => side === 'left' ? state.setLeftHinge : state.setRightHinge);
  return (
    <div className="debug-tuning__group">
      <span className="debug-tuning__label">{side.toUpperCase()} DOOR HINGE</span>
      <div className="debug-number-grid">
        <NumberControl label="X" value={hinge.x} onChange={(x) => setHinge({ x })} />
        <NumberControl label="Y" value={hinge.y} onChange={(y) => setHinge({ y })} />
        <NumberControl label="Z" value={hinge.z} onChange={(z) => setHinge({ z })} />
        <NumberControl label="ANGLE" value={hinge.openAngle} step={0.05} onChange={(openAngle) => setHinge({ openAngle })} />
      </div>
    </div>
  );
}

export function CarDebugPanel() {
  const [showTuning, setShowTuning] = useState(false);
  const reports = useCarDebugStore((state) => state.meshReports);
  const componentReports = useCarDebugStore((state) => state.componentReports);
  const selectedMesh = useCarDebugStore((state) => state.selectedMesh);
  const isolatedMesh = useCarDebugStore((state) => state.isolatedMesh);
  const selectedComponent = useCarDebugStore((state) => state.selectedComponent);
  const setSelectedMesh = useCarDebugStore((state) => state.setSelectedMesh);
  const setIsolatedMesh = useCarDebugStore((state) => state.setIsolatedMesh);
  const setSelectedComponent = useCarDebugStore((state) => state.setSelectedComponent);
  const setIsolatedComponent = useCarDebugStore((state) => state.setIsolatedComponent);
  const camera = useCarDebugStore((state) => state.camera);
  const modelScale = useCarDebugStore((state) => state.modelScale);
  const modelPosition = useCarDebugStore((state) => state.modelPosition);
  const modelRotation = useCarDebugStore((state) => state.modelRotation);
  const floorOffset = useCarDebugStore((state) => state.floorOffset);
  const setModelScale = useCarDebugStore((state) => state.setModelScale);
  const setModelPosition = useCarDebugStore((state) => state.setModelPosition);
  const setModelRotation = useCarDebugStore((state) => state.setModelRotation);
  const setFloorOffset = useCarDebugStore((state) => state.setFloorOffset);
  const cameraTuning = useCarDebugStore((state) => state.cameraTuning);
  const cameraOverride = useCarDebugStore((state) => state.cameraOverride);
  const setCameraTuning = useCarDebugStore((state) => state.setCameraTuning);
  const resetCameraTuning = useCarDebugStore((state) => state.resetCameraTuning);
  const lightIntensities = useCarDebugStore((state) => state.lightIntensities);
  const setLightIntensities = useCarDebugStore((state) => state.setLightIntensities);

  if (!isCarDebugEnabled()) return null;

  const minimumComponentTriangles = import.meta.env.DEV
    && new URLSearchParams(window.location.search).get('rawModelComponents') === '1'
    ? 100
    : 400;

  const copyCameraPreset = async () => {
    await navigator.clipboard?.writeText(JSON.stringify({ position: camera.position, target: camera.target, fov: camera.fov }, null, 2));
  };

  return (
    <aside className="debug-panel" aria-label="Car development inspector">
      <div className="debug-panel__header">
        <div><span>DEV / ?debugCar=1</span><strong>Mesh inspector</strong></div>
      <button type="button" className="debug-panel__close" onClick={() => { setSelectedMesh(null); setSelectedComponent(null); }} aria-label="Clear selected mesh"><Icon name="close" /></button>
      </div>
      <div className="debug-panel__actions">
        <button type="button" onClick={() => { setIsolatedMesh(null); setIsolatedComponent(null); }}>SHOW ALL</button>
        <button type="button" disabled={!selectedMesh} onClick={() => setIsolatedMesh(isolatedMesh ? null : selectedMesh)}>ISOLATE</button>
        <button type="button" onClick={() => setShowTuning((value) => !value)}>{showTuning ? 'HIDE TUNING' : 'TUNING'}</button>
      </div>
      <div className="debug-panel__count">{reports.length} renderables detected</div>
      <div className="debug-panel__list">
        {reports.map((report) => (
          <button key={report.name} type="button" className={selectedMesh === report.name ? 'debug-mesh--selected' : ''} onClick={() => setSelectedMesh(report.name)} aria-pressed={selectedMesh === report.name}>
            <span>{report.name}</span><small>{formatVector(report.dimensions)}</small>
          </button>
        ))}
      </div>
      {componentReports.length > 0 && (
        <>
          <div className="debug-panel__count">{componentReports.length} merged components ≥ {minimumComponentTriangles} triangles</div>
          <div className="debug-panel__list">
            {componentReports.map((report) => (
              <button
                key={report.id}
                type="button"
                className={selectedComponent === report.id ? 'debug-mesh--selected' : ''}
                onClick={() => {
                  setSelectedMesh(null);
                  setIsolatedMesh(null);
                  setSelectedComponent(report.id);
                  setIsolatedComponent(report.id);
                }}
                aria-pressed={selectedComponent === report.id}
              >
                <span>{report.id}</span><small>{report.triangleCount.toLocaleString()} tri</small>
              </button>
            ))}
          </div>
        </>
      )}
      {selectedMesh && (
        <div className="debug-panel__details">
          <strong>{selectedMesh}</strong>
          {reports.filter((report) => report.name === selectedMesh).map((report) => (
            <div key={report.name}>
              <span>world position {formatVector(report.worldPosition)}</span>
              <span>dimensions {formatVector(report.dimensions)}</span>
              <span>min {formatVector(report.boundsMin)}</span>
              <span>max {formatVector(report.boundsMax)}</span>
              <span>{report.vertexCount.toLocaleString()} vertices / {report.objectType} / {report.materialName}</span>
            </div>
          ))}
        </div>
      )}
      {showTuning && (
        <div className="debug-tuning">
          <div className="debug-tuning__group"><span className="debug-tuning__label">MODEL</span><div className="debug-number-grid"><NumberControl label="SCALE" value={modelScale} step={0.05} onChange={setModelScale} /><NumberControl label="FLOOR" value={floorOffset} step={0.01} onChange={setFloorOffset} /></div></div>
          <div className="debug-tuning__group"><span className="debug-tuning__label">POSITION</span><div className="debug-number-grid"><NumberControl label="X" value={modelPosition.x} onChange={(x) => setModelPosition({ ...modelPosition, x })} /><NumberControl label="Y" value={modelPosition.y} onChange={(y) => setModelPosition({ ...modelPosition, y })} /><NumberControl label="Z" value={modelPosition.z} onChange={(z) => setModelPosition({ ...modelPosition, z })} /></div></div>
          <div className="debug-tuning__group"><span className="debug-tuning__label">ROTATION</span><div className="debug-number-grid"><NumberControl label="X" value={modelRotation.x} onChange={(x) => setModelRotation({ ...modelRotation, x })} /><NumberControl label="Y" value={modelRotation.y} onChange={(y) => setModelRotation({ ...modelRotation, y })} /><NumberControl label="Z" value={modelRotation.z} onChange={(z) => setModelRotation({ ...modelRotation, z })} /></div></div>
          <HingeControls side="left" />
          <HingeControls side="right" />
          <div className="debug-tuning__group">
            <span className="debug-tuning__label">LIGHT INTENSITIES</span>
            <div className="debug-number-grid debug-number-grid--lights">
              <NumberControl label="KEY" value={lightIntensities.key} step={0.1} onChange={(key) => setLightIntensities({ key })} />
              <NumberControl label="FILL" value={lightIntensities.fill} step={0.1} onChange={(fill) => setLightIntensities({ fill })} />
              <NumberControl label="RIM" value={lightIntensities.rim} step={0.1} onChange={(rim) => setLightIntensities({ rim })} />
              <NumberControl label="TOP" value={lightIntensities.top} step={0.1} onChange={(top) => setLightIntensities({ top })} />
              <NumberControl label="FRONT" value={lightIntensities.front} step={0.1} onChange={(front) => setLightIntensities({ front })} />
            </div>
          </div>
          <div className="debug-camera">
            <span className="debug-tuning__label">CAMERA {cameraOverride ? '/ OVERRIDE' : '/ TELEMETRY'}</span>
            <div className="debug-number-grid">
              <NumberControl label="PX" value={cameraTuning.position.x} step={0.05} onChange={(x) => setCameraTuning({ ...cameraTuning, position: { ...cameraTuning.position, x } })} />
              <NumberControl label="PY" value={cameraTuning.position.y} step={0.05} onChange={(y) => setCameraTuning({ ...cameraTuning, position: { ...cameraTuning.position, y } })} />
              <NumberControl label="PZ" value={cameraTuning.position.z} step={0.05} onChange={(z) => setCameraTuning({ ...cameraTuning, position: { ...cameraTuning.position, z } })} />
              <NumberControl label="FOV" value={cameraTuning.fov} step={1} onChange={(fov) => setCameraTuning({ ...cameraTuning, fov })} />
            </div>
            <div className="debug-number-grid">
              <NumberControl label="TX" value={cameraTuning.target.x} step={0.05} onChange={(x) => setCameraTuning({ ...cameraTuning, target: { ...cameraTuning.target, x } })} />
              <NumberControl label="TY" value={cameraTuning.target.y} step={0.05} onChange={(y) => setCameraTuning({ ...cameraTuning, target: { ...cameraTuning.target, y } })} />
              <NumberControl label="TZ" value={cameraTuning.target.z} step={0.05} onChange={(z) => setCameraTuning({ ...cameraTuning, target: { ...cameraTuning.target, z } })} />
            </div>
            <code>live pos {formatVector(camera.position)}<br />live target {formatVector(camera.target)}</code>
            <button type="button" onClick={() => setCameraTuning(camera)}>USE LIVE CAMERA</button>
            <button type="button" onClick={() => resetCameraTuning()}>FOLLOW PRESET</button>
            <button type="button" onClick={() => void copyCameraPreset()}>COPY CAMERA PRESET</button>
          </div>
        </div>
      )}
    </aside>
  );
}

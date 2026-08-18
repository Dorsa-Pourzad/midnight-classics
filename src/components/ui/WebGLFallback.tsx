import { CAR_DETAILS } from '../../config/carConfig';

export function WebGLFallback() {
  return (
    <main className="webgl-fallback">
      <div className="webgl-fallback__brand">MIDNIGHT CLASSICS</div>
      <div className="webgl-fallback__silhouette" aria-hidden="true">
        <span className="webgl-fallback__roof" />
        <span className="webgl-fallback__body" />
        <i className="webgl-fallback__wheel webgl-fallback__wheel--one" />
        <i className="webgl-fallback__wheel webgl-fallback__wheel--two" />
      </div>
      <p className="eyebrow">{CAR_DETAILS.name} / {CAR_DETAILS.year}</p>
      <h1>This interactive experience<br /><em>requires WebGL.</em></h1>
      <p className="webgl-fallback__copy">Your browser or graphics settings are preventing the studio from opening. Please enable hardware acceleration or return on a WebGL-capable device.</p>
    </main>
  );
}

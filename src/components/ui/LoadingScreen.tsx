import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useExperienceStore } from '../../store/useExperienceStore';

export function LoadingScreen() {
  const progress = useExperienceStore((state) => state.assetProgress);
  const ready = useExperienceStore((state) => state.sceneReady);
  const complete = useExperienceStore((state) => state.introComplete);
  const setComplete = useExperienceStore((state) => state.setIntroComplete);
  const modelAvailability = useExperienceStore((state) => state.modelAvailability);
  const reducedMotion = useReducedMotion();
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    if (!ready || complete) return undefined;
    setEntering(true);
    const delay = reducedMotion ? 160 : 980;
    const timeout = window.setTimeout(() => setComplete(true), delay);
    return () => window.clearTimeout(timeout);
  }, [complete, ready, reducedMotion, setComplete]);

  if (complete) return null;
  const displayProgress = Math.max(0, Math.min(100, progress));

  return (
    <div className={`loading-screen ${entering ? 'loading-screen--entering' : ''}`} role="status" aria-live="polite">
      <div className="loading-screen__topline">
        <span>MC / 024</span>
        <span>{modelAvailability === 'missing' ? 'Development chassis' : 'Asset pipeline'}</span>
      </div>
      <div className="loading-screen__center">
        <p className="eyebrow">Midnight Classics</p>
        <h1>Automotive history,<br /><em>reimagined.</em></h1>
        <div className="loading-meter" aria-label={`Loading ${displayProgress}%`}>
          <span style={{ transform: `scaleX(${displayProgress / 100})` }} />
        </div>
        <div className="loading-screen__status">
          <span>{modelAvailability === 'missing' ? 'Preparing the studio' : 'Loading the experience'}</span>
          <span>{displayProgress}%</span>
        </div>
      </div>
      <div className="loading-screen__footer">
        <span>Interactive 3D experience</span>
        {ready && <button type="button" onClick={() => setComplete(true)}>Skip intro</button>}
      </div>
    </div>
  );
}

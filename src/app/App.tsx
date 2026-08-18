import { AudioController } from '../audio/AudioController';
import { useEffect } from 'react';
import { CAR_DETAILS } from '../config/carConfig';
import { useScrollChapters } from '../hooks/useScrollChapters';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useExperienceStore } from '../store/useExperienceStore';
import { supportsWebGL } from '../utils/webgl';
import { ConfiguratorPanel } from '../components/ui/ConfiguratorPanel';
import { FeatureControls } from '../components/ui/FeatureControls';
import { Header } from '../components/ui/Header';
import { HeroOverlay } from '../components/ui/HeroOverlay';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { ScrollIndicator } from '../components/ui/ScrollIndicator';
import { StorySection } from '../components/ui/StorySection';
import { WebGLFallback } from '../components/ui/WebGLFallback';
import { Experience } from '../experience/Experience';
import { Icon } from '../components/ui/Icon';
import { CarDebugPanel } from '../components/debug/CarDebugPanel';

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="stat"><span>{label}</span><strong>{value}</strong></div>;
}

export function App() {
  const reducedMotion = useReducedMotion();
  const theme = useExperienceStore((state) => state.theme);
  const webglSupported = supportsWebGL();
  useScrollChapters();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('midnight-classics-theme', theme);
    } catch {
      // Theme still works when storage is unavailable.
    }
  }, [theme]);

  if (!webglSupported) return <WebGLFallback />;

  return (
    <div className={`app app--${theme} ${reducedMotion ? 'app--reduced-motion' : ''}`}>
      <Experience />
      <div className="scene-vignette" aria-hidden="true" />
      <Header />
      <LoadingScreen />
      <AudioController />

      <main className="story-content">
        <section id="hero" data-chapter="hero" className="hero-section">
          <HeroOverlay />
          <div className="hero-section__aside">
            <span>MM / 01</span>
            <span>A new classic<br />for the after-hours.</span>
          </div>
          <ScrollIndicator />
        </section>

        <StorySection id="machine" index="02" eyebrow="The machine" title={<>Built when design<br /><em>had a signature.</em></>}>
          <p>{CAR_DETAILS.description}</p>
          <div className="stats-grid">
            <Stat label="Year" value={CAR_DETAILS.year} />
            <Stat label="Engine" value={CAR_DETAILS.engine} />
            <Stat label="Power" value={CAR_DETAILS.power} />
            <Stat label="Origin" value="Detroit" />
          </div>
          <button className="text-link" type="button" onClick={() => document.getElementById('exterior')?.scrollIntoView({ behavior: 'smooth' })}>Configure the silhouette <Icon name="arrow" /></button>
        </StorySection>

        <StorySection id="exterior" index="03" eyebrow="Exterior / Paint studio" title={<>Choose<br /><em>your character.</em></>} align="right" className="story-section--exterior">
          <p>Six finishes, one unmistakable silhouette. Each shade changes the way the studio finds the bodywork.</p>
          <span className="section-caption">Select a finish in the floating studio panel.</span>
        </StorySection>

        <StorySection id="details" index="04" eyebrow="Details" title={<>Every line<br /><em>tells a story.</em></>}>
          <p>Hand-shaped chrome, a deep-set grille, and the quiet geometry of a long hood. The details are small. The impression is not.</p>
          <div className="annotation-list">
            <span><i>01</i> Jewellery grille</span>
            <span><i>02</i> Hand-finished chrome</span>
            <span><i>03</i> Glasshouse cabin</span>
          </div>
        </StorySection>

        <StorySection id="interior" index="05" eyebrow="Interior" title={<>Crafted from<br /><em>the inside out.</em></>} align="right" className="story-section--interior">
          <p>Soft leather, warm metal, and a cockpit made for the long way home. Step inside to see the cabin in a different light.</p>
          <button className="button button--outline" type="button" onClick={() => useExperienceStore.getState().setCameraMode('interior')}>Enter the cabin <Icon name="arrow" /></button>
        </StorySection>

        <StorySection id="experience" index="06" eyebrow="Experience" title={<>A machine<br /><em>with a pulse.</em></>}>
          <p>Take the wheel. Rotate the car, open the doors, switch on the lamps, and listen for the first turn of the key.</p>
          <div className="experience-hint"><span className="experience-hint__dot" /> Drag to orbit <span className="experience-hint__line" /> Scroll to move through the story</div>
        </StorySection>

        <StorySection id="legacy" index="07" eyebrow="Legacy" title={<>Some eras<br /><em>never leave.</em></>} align="center" className="story-section--legacy">
          <p>The golden age of the grand tourer was not defined by speed alone. It was an idea of proportion, presence, and the belief that a machine could carry a little of its maker’s soul.</p>
          <span className="legacy-quote">“A car should make the ordinary road feel like a destination.”</span>
        </StorySection>

        <section id="final" data-chapter="final" className="final-section">
          <p className="eyebrow"><span className="eyebrow__rule" />Midnight Classics / {CAR_DETAILS.year}</p>
          <h2>Some machines are driven.<br /><em>Others are remembered.</em></h2>
          <div className="final-section__actions">
            <button className="button button--gold" type="button" onClick={() => document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' })}>Return to the car <Icon name="arrow" /></button>
            <button className="text-link" type="button" onClick={() => document.getElementById('legacy')?.scrollIntoView({ behavior: 'smooth' })}>Discover the story <Icon name="arrow" /></button>
          </div>
          <footer className="site-footer"><span>Midnight Classics</span><span>Interactive 3D experience</span><span>MC / 024</span></footer>
        </section>
      </main>

      <ConfiguratorPanel />
      <FeatureControls />
      <CarDebugPanel />
    </div>
  );
}

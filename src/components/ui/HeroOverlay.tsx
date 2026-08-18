import { Icon } from './Icon';
import { CAR_DETAILS } from '../../config/carConfig';

function goTo(target: string) {
  document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
}

export function HeroOverlay() {
  return (
    <div className="hero-overlay">
      <div className="hero-overlay__kicker"><span className="rule" /> {CAR_DETAILS.year} / {CAR_DETAILS.name.toUpperCase()}</div>
      <h1>The art<br /><em>of motion.</em></h1>
      <p>A tribute to an era when automobiles were designed to be remembered.</p>
      <div className="hero-overlay__actions">
        <button className="button button--gold" type="button" onClick={() => goTo('machine')}>
          Explore the car <Icon name="arrow" />
        </button>
        <button className="button button--quiet" type="button" onClick={() => goTo('experience')}>
          Enter experience
        </button>
      </div>
    </div>
  );
}

import { Icon } from './Icon';

export function ScrollIndicator() {
  return (
    <button className="scroll-indicator" type="button" onClick={() => document.getElementById('machine')?.scrollIntoView({ behavior: 'smooth' })}>
      <span>Scroll to explore</span>
      <Icon name="chevron" />
    </button>
  );
}

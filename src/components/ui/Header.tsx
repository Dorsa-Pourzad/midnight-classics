import { useEffect, useState } from 'react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { useCarAudio } from '../../audio/useCarAudio';
import { useExperienceStore } from '../../store/useExperienceStore';
import { Icon } from './Icon';

const links = [
  { label: 'Story', target: 'machine' },
  { label: 'Customize', target: 'exterior' },
  { label: 'Details', target: 'details' },
  { label: 'Interior', target: 'interior' },
] as const;

function goTo(target: string) {
  document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const soundEnabled = useConfiguratorStore((state) => state.soundEnabled);
  const { toggleSound } = useCarAudio();
  const activeSection = useExperienceStore((state) => state.activeSection);
  const theme = useExperienceStore((state) => state.theme);
  const toggleTheme = useExperienceStore((state) => state.toggleTheme);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <header className={`site-header ${activeSection === 'legacy' ? 'site-header--light' : ''} ${menuOpen ? 'site-header--menu-open' : ''}`}>
      <button className="brand-lockup" type="button" onClick={() => goTo('hero')} aria-label="Return to Midnight Classics home">
        <span className="brand-lockup__mark">MC</span>
        <span>
          <strong>MIDNIGHT</strong>
          <small>CLASSICS</small>
        </span>
      </button>
      <nav id="primary-navigation" className={`site-nav ${menuOpen ? 'site-nav--open' : ''}`} aria-label="Primary navigation">
        {links.map((link) => (
          <button
            key={link.target}
            type="button"
            onClick={() => {
              goTo(link.target);
              setMenuOpen(false);
            }}
            aria-current={activeSection === link.target ? 'page' : undefined}
          >
            {link.label}
          </button>
        ))}
      </nav>
      <div className="site-header__actions">
        <button className="theme-button" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light studio' : 'Switch to dark studio'} aria-pressed={theme === 'light'}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
        <button className="sound-button" type="button" onClick={toggleSound} aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'} aria-pressed={soundEnabled}>
          <Icon name="sound" />
          <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
        </button>
        <button
          className="menu-button"
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          <Icon name={menuOpen ? 'close' : 'menu'} />
        </button>
      </div>
    </header>
  );
}

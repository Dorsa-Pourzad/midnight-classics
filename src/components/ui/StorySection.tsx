import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface StorySectionProps {
  id: string;
  index: string;
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}

export function StorySection({ id, index, eyebrow, title, children, className = '', align = 'left' }: StorySectionProps) {
  return (
    <section id={id} data-chapter={id} className={`story-section story-section--${align} ${className}`}>
      <div className="story-section__index">{index}<span>/</span>08</div>
      <div className="story-section__content">
        <p className="eyebrow"><span className="eyebrow__rule" />{eyebrow}</p>
        <h2>{title}</h2>
        <div className="story-section__body">{children}</div>
      </div>
      <span className="story-section__corner" aria-hidden="true"><Icon name="arrow" /></span>
    </section>
  );
}

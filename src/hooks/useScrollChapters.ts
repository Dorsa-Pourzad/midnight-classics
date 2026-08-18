import { useEffect } from 'react';
import { CHAPTER_CAMERA } from '../config/carConfig';
import { useExperienceStore } from '../store/useExperienceStore';
import type { ChapterId } from '../types';

const isChapterId = (value: string): value is ChapterId => value in CHAPTER_CAMERA;

export function useScrollChapters(): void {
  const setActiveSection = useExperienceStore((state) => state.setActiveSection);
  const setCameraMode = useExperienceStore((state) => state.setCameraMode);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const id = visible?.target.getAttribute('data-chapter') ?? '';
        if (!isChapterId(id)) return;
        setActiveSection(id);
        setCameraMode(CHAPTER_CAMERA[id]);
      },
      { threshold: [0.45, 0.65], rootMargin: '-14% 0px -14% 0px' },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [setActiveSection, setCameraMode]);
}

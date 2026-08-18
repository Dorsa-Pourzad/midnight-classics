import { useEffect, useState } from 'react';

interface ResponsiveState {
  width: number;
  isMobile: boolean;
  isTablet: boolean;
}

const getState = (): ResponsiveState => {
  const width = typeof window === 'undefined' ? 1440 : window.innerWidth;
  return {
    width,
    isMobile: width < 700,
    isTablet: width >= 700 && width < 1024,
  };
};

export function useResponsive(): ResponsiveState {
  const [state, setState] = useState<ResponsiveState>(getState);

  useEffect(() => {
    const onResize = () => setState(getState());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return state;
}

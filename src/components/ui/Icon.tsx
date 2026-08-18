import type { SVGProps } from 'react';

type IconName = 'arrow' | 'chevron' | 'close' | 'door' | 'engine' | 'horn' | 'light' | 'menu' | 'moon' | 'sound' | 'sun' | 'view';

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const shared = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...props };
  if (name === 'arrow') {
    return <svg {...shared}><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></svg>;
  }
  if (name === 'chevron') {
    return <svg {...shared}><path d="m6 9 6 6 6-6" /></svg>;
  }
  if (name === 'close') {
    return <svg {...shared}><path d="m6 6 12 12" /><path d="m18 6-12 12" /></svg>;
  }
  if (name === 'door') {
    return <svg {...shared}><path d="M5 19V6.5L8 4h8l3 2.5V19" /><path d="M5 19h14" /><path d="M8.5 9h.01" /><path d="M15.5 9h.01" /></svg>;
  }
  if (name === 'engine') {
    return <svg {...shared}><path d="M5 9h7l2 3h5v5H6z" /><path d="M8 9V6h3" /><path d="M17 12v-2h2" /><path d="M3 12v3" /></svg>;
  }
  if (name === 'horn') {
    return <svg {...shared}><path d="M5 14h5l7 4V6l-7 4H5z" /><path d="M19 10.5a3 3 0 0 1 0 3" /><path d="M21 8.5a6 6 0 0 1 0 7" /></svg>;
  }
  if (name === 'light') {
    return <svg {...shared}><circle cx="12" cy="12" r="3.5" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.42 1.42" /><path d="m17.65 17.65 1.42 1.42" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m4.93 19.07 1.42-1.42" /><path d="m17.65 6.35 1.42-1.42" /></svg>;
  }
  if (name === 'menu') {
    return <svg {...shared}><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>;
  }
  if (name === 'sun') {
    return <svg {...shared}><circle cx="12" cy="12" r="3.4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.42 1.42" /><path d="m17.65 17.65 1.42 1.42" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m4.93 19.07 1.42-1.42" /><path d="m17.65 6.35 1.42-1.42" /></svg>;
  }
  if (name === 'moon') {
    return <svg {...shared}><path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" /></svg>;
  }
  if (name === 'sound') {
    return <svg {...shared}><path d="M5 10v4h3l4 3V7l-4 3z" /><path d="M16 9.5a4 4 0 0 1 0 5" /><path d="M18.5 7a7.5 7.5 0 0 1 0 10" /></svg>;
  }
  return <svg {...shared}><circle cx="12" cy="12" r="8" /><path d="m10 9 4 3-4 3z" /></svg>;
}

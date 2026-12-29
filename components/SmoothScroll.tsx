'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/** Rolagem com inércia, para a cena 3D fluir. Desligada para quem pede menos movimento. */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1, anchors: { offset: 0 } });
    return () => lenis.destroy();
  }, []);

  return null;
}

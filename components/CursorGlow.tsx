'use client';

import { useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const SIZE = 560;
const spring = { stiffness: 120, damping: 22 };

export function CursorGlow() {
  const x = useMotionValue(-SIZE);
  const y = useMotionValue(-SIZE);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      x.set(e.clientX - SIZE / 2);
      y.set(e.clientY - SIZE / 2);
    };
    window.addEventListener('mousemove', move, { passive: true });
    return () => window.removeEventListener('mousemove', move);
  }, [x, y]);

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: useSpring(x, spring), y: useSpring(y, spring), width: SIZE, height: SIZE }}
      className="pointer-events-none fixed top-0 left-0 z-[1] hidden rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_10%,transparent),transparent_65%)] lg:block"
    />
  );
}

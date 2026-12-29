'use client';

import type { ReactNode, PointerEvent } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const spring = { stiffness: 160, damping: 18 };

/** Cartão que inclina em 3D na direção do cursor. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 11);
    rotateX.set((0.5 - (e.clientY - r.top) / r.height) * 9);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      onPointerMove={move}
      onPointerLeave={reset}
      style={{ rotateX: useSpring(rotateX, spring), rotateY: useSpring(rotateY, spring), transformPerspective: 1100 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

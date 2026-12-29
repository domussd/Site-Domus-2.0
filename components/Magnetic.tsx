'use client';

import type { ReactNode, PointerEvent } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const spring = { stiffness: 220, damping: 16 };

/** O botão é levemente puxado pelo cursor. */
export function Magnetic({ children }: { children: ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.28);
    y.set((e.clientY - r.top - r.height / 2) * 0.35);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span
      onPointerMove={move}
      onPointerLeave={reset}
      style={{ x: useSpring(x, spring), y: useSpring(y, spring) }}
      className="inline-block"
    >
      {children}
    </motion.span>
  );
}

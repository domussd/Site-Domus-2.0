'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useTranslations } from 'next-intl';

function Caption({ progress, range, children }: { progress: MotionValue<number>; range: [number, number]; children: string }) {
  const [a, b] = range;
  const opacity = useTransform(progress, [a, a + 0.06, b - 0.06, b], [0, 1, 1, 0]);
  const y = useTransform(progress, [a, b], [40, -40]);

  return (
    <motion.p
      style={{ opacity, y }}
      className="absolute inset-x-6 top-[48svh] lg:top-auto lg:bottom-[13svh] text-center font-display text-[clamp(1.6rem,3.4vw,3rem)] leading-tight text-balance text-fg"
    >
      {children}
    </motion.p>
  );
}

/** A logo se abre no espaço e as linhas D-O-M-U-S escrevem o nome. */
export function Reveal() {
  const t = useTranslations('reveal');
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  return (
    <section ref={ref} className="relative h-[460svh]">
      <i data-scene="exploded" className="absolute top-[21%] h-0" />
      <i data-scene="word" className="absolute top-[47%] h-0" />
      <i data-scene="word" className="absolute top-[62%] h-0" />
      <i data-scene="lens" className="absolute top-[86%] h-0" />
      <div className="sticky top-0 h-svh overflow-hidden">
        <Caption progress={scrollYProgress} range={[0.04, 0.32]}>{t('first')}</Caption>
        <Caption progress={scrollYProgress} range={[0.38, 0.72]}>{t('second')}</Caption>
        <Caption progress={scrollYProgress} range={[0.8, 1]}>{t('third')}</Caption>
      </div>
    </section>
  );
}

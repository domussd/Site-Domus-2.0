'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useTranslations } from 'next-intl';
import { SceneMark } from '@/components/scene/SceneMark';
import { Stats } from '@/components/Stats';
import { TerminalCard } from '@/components/TerminalCard';
import { Tilt } from '@/components/Tilt';

function Word({ progress, at, step, children }: { progress: MotionValue<number>; at: number; step: number; children: string }) {
  const opacity = useTransform(progress, [at, at + step * 3], [0.16, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

/** O texto acende palavra por palavra conforme a rolagem. */
function LitText({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] });
  const words = children.split(' ');

  return (
    <h2 ref={ref} className="max-w-[20ch] font-display text-[clamp(1.875rem,3.6vw,3.25rem)] leading-[1.18] text-fg lg:max-w-[17ch]">
      {words.map((word, i) => (
        <Word key={i} progress={scrollYProgress} at={(i / words.length) * 0.85} step={0.05}>{word}</Word>
      ))}
    </h2>
  );
}

export function About() {
  const t = useTranslations('about');
  const m = useTranslations('method');
  const items = m.raw('items') as { title: string; description: string }[];

  return (
    <>
      <section id="sobre-nos" className="relative flex min-h-[130svh] flex-col pt-[48svh] pb-20 lg:justify-center lg:py-32">
        <SceneMark name="house" />
        <div className="shell">
          <LitText>{t('title')}</LitText>
          <div className="mt-10 max-w-xl space-y-5 text-lg leading-relaxed text-muted">
            <p>{t('p1')}</p>
            <p>{t('p2')}</p>
          </div>
        </div>
      </section>

      <Stats />

      <section id="metodologia" className="section relative">
        <i data-scene="houseTurn" className="absolute top-0 h-svh" />
        <div className="shell grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="h-fit lg:sticky lg:top-28">
            <h2 className="title mb-10 text-accent">{m('title')}</h2>
            <Tilt><TerminalCard /></Tilt>
          </div>
          <dl className="flex flex-col gap-6 lg:pt-[30svh]">
            {items.map((item) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, x: 80, rotate: 2 }}
                whileInView={{ opacity: 1, x: 0, rotate: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ type: 'spring', stiffness: 90, damping: 16 }}
                className="glass relative overflow-hidden p-8 md:p-10"
              >
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1 origin-top bg-accent"
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.9, delay: 0.25 }}
                />
                <dt className="font-display text-2xl text-accent md:text-3xl">{item.title}</dt>
                <dd className="mt-4 text-lg leading-relaxed text-fg/90">{item.description}</dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';

function Counter({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true, margin: '-60px' });
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate(0, to, {
      duration: 1.8,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`; },
    });
    return () => controls.stop();
  }, [visible, reduced, to, suffix]);

  return <span ref={ref}>{to}{suffix}</span>;
}

export function Stats() {
  const t = useTranslations('stats');

  const stats = [
    { label: t('projects'), value: <Counter to={5} suffix="+" /> },
    { label: t('years'), value: <Counter to={3} suffix="+" /> },
  ];

  return (
    <dl className="shell flex gap-x-16 py-16 md:gap-x-28">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="mt-1 text-muted">{label}</dt>
          <dd className="font-display text-5xl leading-none text-accent tabular-nums md:text-6xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

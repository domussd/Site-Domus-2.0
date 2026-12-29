'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { useTranslations } from 'next-intl';

const METRICS = [
  { key: 'responseTime', value: '142ms', bar: 85 },
  { key: 'performance', value: '98/100', bar: 98 },
  { key: 'uptime', value: '99.9%', bar: 99 },
  { key: 'requestsPerMin', value: '1.2k', bar: 60 },
] as const;

export function TerminalCard() {
  const t = useTranslations('terminal');
  const steps = t.raw('steps') as string[];
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.3 });
  const [lines, setLines] = useState(1);
  const done = lines >= steps.length;

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setLines((n) => (n >= steps.length ? 1 : n + 1)), done ? 6500 : 480);
    return () => clearTimeout(timer);
  }, [lines, visible, done, steps.length]);

  return (
    <div ref={ref} aria-hidden="true" className="glass flex min-h-[25.5rem] flex-col p-6 font-mono text-sm">
      <div className="mb-5 flex items-center gap-2">
        {['bg-red-400', 'bg-yellow-400', 'bg-emerald-400'].map((c) => <span key={c} className={`size-2.5 rounded-full ${c}`} />)}
        <span className="ml-2 text-muted">deploy.sh</span>
      </div>
      {steps.slice(0, lines).map((step, i) => (
        <motion.p
          key={step}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`leading-7 ${i === 0 ? 'text-muted' : i === steps.length - 1 ? 'font-semibold text-accent' : 'text-emerald-300'}`}
        >
          {step}
        </motion.p>
      ))}
      {!done && <span className="mt-1 h-4 w-2 animate-blink bg-accent" />}
      {done && (
        <div className="mt-auto border-t border-line pt-4">
          <p className="mb-3 text-xs text-muted">{t('metricsLabel')}</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {METRICS.map((m, i) => (
              <div key={m.key} className="text-xs">
                <p className="flex justify-between gap-2 text-muted">
                  <span className="truncate">{t(`metrics.${m.key}`)}</span>
                  <span className="text-fg">{m.value}</span>
                </p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-fg/10">
                  <motion.div
                    className="h-full origin-left rounded-full bg-accent"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: m.bar / 100 }}
                    transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: 'easeOut' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

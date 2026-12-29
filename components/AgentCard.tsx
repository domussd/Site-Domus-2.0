'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { useTranslations } from 'next-intl';

/** Conversa de exemplo: o agente pensa e responde letra por letra. */
export function AgentCard() {
  const t = useTranslations('aiCard');
  const response = t('response');
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.4 });
  // -2: pergunta, -1: pensando, 0 em diante: letras já escritas
  const [step, setStep] = useState(-2);

  useEffect(() => {
    if (!visible) return;
    const delay = step === -2 ? 1200 : step === -1 ? 1400 : step >= response.length ? 5000 : 26;
    const timer = setTimeout(() => setStep((s) => (s >= response.length ? -2 : s + 1)), delay);
    return () => clearTimeout(timer);
  }, [step, visible, response.length]);

  return (
    <div ref={ref} aria-hidden="true" className="glass mt-8 max-w-md p-5">
      <p className="flex items-center gap-3 text-sm font-semibold text-fg">
        <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
        {t('agentName')}
      </p>
      <p className="mt-4 ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-4 py-2.5 text-bg">{t('prompt')}</p>
      <div className="mt-3 min-h-28 max-w-[92%] rounded-2xl rounded-bl-sm bg-fg/8 px-4 py-2.5 text-fg">
        {step === -1 ? (
          <span className="flex h-6 items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-2 rounded-full bg-accent"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.14 }}
              />
            ))}
          </span>
        ) : (
          response.slice(0, Math.max(0, step))
        )}
      </div>
    </div>
  );
}

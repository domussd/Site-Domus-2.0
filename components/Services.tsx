'use client';

import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { SceneMark } from '@/components/scene/SceneMark';
import { AgentCard } from '@/components/AgentCard';

type Service = { title: string; description: string; time: string };

/** A mesma estrutura se remonta em cada serviço; o texto troca de lado com ela. */
const SCENES = ['system', 'phone', 'browser', 'agent'] as const;

export function Services() {
  const t = useTranslations('services');
  const items = t.raw('items') as Service[];

  return (
    <section id="servicos" aria-label={t('title')}>
      {items.map((item, i) => (
        <article
          key={item.title}
          className="shell relative flex min-h-[125svh] items-start pt-[48svh] pb-[20svh] lg:items-center lg:py-0"
        >
          <SceneMark name={SCENES[i]} />
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ amount: 0.35 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
            className={`w-full lg:w-[42%] ${i % 2 ? 'lg:ml-auto' : ''}`}
          >
            <h2 className="title text-accent">{item.title}</h2>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-fg md:text-xl md:leading-relaxed">{item.description}</p>
            <p className="mt-6 text-muted">
              {t('timeLabel')}: <strong className="font-semibold text-fg">{item.time}</strong>
            </p>
            {SCENES[i] === 'agent' && <AgentCard />}
          </motion.div>
        </article>
      ))}
    </section>
  );
}

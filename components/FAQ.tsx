'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { SceneMark } from '@/components/scene/SceneMark';

export function FAQ() {
  const t = useTranslations('faq');
  const items = t.raw('items') as { question: string; answer: string }[];
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="relative flex min-h-[110svh] items-start pt-[46svh] pb-20 lg:items-center lg:py-32">
      <SceneMark name="sheep" />
      <div className="shell grid gap-12 lg:grid-cols-[5fr_7fr]">
        <h2 className="title text-accent lg:mb-[50svh]">{t('title')}</h2>
        <div className="flex flex-col gap-4">
          {items.map((item, i) => (
            <div key={item.question} className={`glass transition-colors duration-300 ${open === i ? '!border-accent' : 'hover:!border-accent/50'}`}>
              <h3>
                <button
                  type="button"
                  aria-expanded={open === i}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-6 px-6 py-5 text-left text-lg font-semibold text-fg md:text-xl"
                >
                  {item.question}
                  <motion.svg animate={{ rotate: open === i ? 135 : 0 }} viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-accent">
                    <path d="M10 2v16M2 10h16" stroke="currentColor" strokeWidth="1.75" />
                  </motion.svg>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    id={`faq-${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-[64ch] px-6 pb-6 leading-relaxed text-muted">{item.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform } from 'motion/react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';
import { projects, type Project } from '@/lib/projects';
import { Tilt } from '@/components/Tilt';

function ProjectCard({ project, onFocus }: { project: Project; onFocus: () => void }) {
  const t = useTranslations('portfolio');
  const text = (field: string) => t(`projects.${project.slug}.${field}`);

  return (
    <li className="w-full shrink-0 lg:w-[min(46rem,58vw)]">
      <Tilt className="group relative">
        <article className="glass overflow-hidden">
          <div className="relative aspect-[8/5] overflow-hidden bg-white lg:aspect-auto lg:h-[min(40svh,26rem)]">
            {/* A leve ampliação corta a borda preta das capturas de tela. */}
            <Image
              src={project.cover}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 736px"
              className="scale-[1.02] object-cover object-top transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.07]"
            />
          </div>
          <div className="p-6 md:p-8">
            <h3 className="font-display text-2xl leading-tight text-accent md:text-3xl">{text('title')}</h3>
            <p className="mt-1.5 text-sm text-muted">{project.client}, {text('sector')}</p>
            <p className="mt-3 leading-relaxed text-fg/90 lg:line-clamp-3">{text('description')}</p>
            <Link
              href={`/portfolio/${project.slug}`}
              aria-label={`${t('viewCase')}: ${text('title')}`}
              onFocus={onFocus}
              className="link mt-4 inline-block font-semibold text-accent after:absolute after:inset-0"
            >
              {t('viewCase')}
            </Link>
          </div>
        </article>
      </Tilt>
    </li>
  );
}

/** No computador, a rolagem vertical percorre os projetos na horizontal, dentro do corredor 3D. */
export function Portfolio() {
  const t = useTranslations('portfolio');
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [travel, setTravel] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0.04, 0.96], [0, -travel]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setTravel(innerWidth >= 1024 ? Math.max(0, el.scrollWidth - el.clientWidth) : 0);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);

  /** Quem navega pelo teclado precisa ver o cartão que recebeu o foco. */
  const reveal = (index: number) => {
    const el = section.current;
    if (!el || !travel || !document.activeElement?.matches(':focus-visible')) return;
    const p = 0.04 + (0.92 * index) / (projects.length - 1);
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + p * (el.offsetHeight - innerHeight) });
  };

  return (
    <section ref={section} id="casos-de-sucesso" className="relative lg:h-[420svh]">
      <i data-scene="tunnelIn" className="absolute top-[12%] h-0" />
      <i data-scene="tunnelOut" className="absolute top-[88%] h-0" />
      <div className="py-24 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:overflow-hidden lg:py-0 lg:pt-16">
        <div className="shell flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3">
          <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] leading-tight text-accent">{t('title')}</h2>
          <p className="text-lg text-muted">{t('description')}</p>
        </div>
        <motion.ul
          ref={track}
          style={{ x }}
          className="shell mt-6 flex flex-col gap-8 lg:mx-0 lg:max-w-none lg:flex-row lg:pl-[max(3rem,calc((100vw-82rem)/2+3rem))]"
        >
          {projects.map((project, i) => (
            <ProjectCard key={project.slug} project={project} onFocus={() => reveal(i)} />
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

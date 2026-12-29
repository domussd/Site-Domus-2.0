import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';
import { Magnetic } from '@/components/Magnetic';
import { Typewriter } from '@/components/Typewriter';

export function Hero() {
  const t = useTranslations('hero');

  return (
    <section data-scene="hero" className="shell relative flex min-h-svh items-end pt-[40svh] pb-24 lg:items-center lg:pt-24 lg:pb-16">
      <div className="lg:w-[52%]">
        <h1 className="rise font-display text-[clamp(2.25rem,4.7vw,4.5rem)] leading-[1.08] tracking-[-0.05em] text-accent [animation-delay:1.7s]">
          <span className="sr-only">{t('full')}</span>
          <span aria-hidden="true">
            {t('headline')}
            <span className="block min-h-[1.05em] text-fg">
              <Typewriter phrases={t.raw('typewriterPhrases') as string[]} />
            </span>
          </span>
        </h1>
        <p className="rise mt-4 max-w-[46ch] text-base leading-relaxed md:mt-6 text-muted [animation-delay:1.9s] md:text-xl md:leading-relaxed">
          {t('description')}
        </p>
        <div className="rise mt-8 flex flex-wrap gap-3 [animation-delay:2.1s]">
          <Magnetic><Link href="/#contato" className="btn btn-solid">{t('ctaPrimary')}</Link></Magnetic>
          <Magnetic><Link href="/#casos-de-sucesso" className="btn btn-line">{t('ctaSecondary')}</Link></Magnetic>
        </div>
      </div>
      <p className="rise absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-sm whitespace-nowrap text-muted [animation-delay:3.2s]">
        {t('scrollHint')}
        <span className="h-7 w-px animate-hint bg-accent" />
      </p>
    </section>
  );
}

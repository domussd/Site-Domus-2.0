import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Hero } from '@/components/Hero';
import { Reveal } from '@/components/Reveal';
import { Services } from '@/components/Services';
import { Portfolio } from '@/components/Portfolio';
import { About } from '@/components/About';
import { FAQ } from '@/components/FAQ';
import { CursorGlow } from '@/components/CursorGlow';
import { TechMarquee } from '@/components/TechMarquee';
import { SceneCanvas } from '@/components/scene/SceneCanvas';
import { Contact } from '@/components/Contact';
import { pageAlternates } from '@/lib/site';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { alternates: pageAlternates((await params).locale) };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { reveal, services, aiCard, portfolio, about, method, stats, terminal, faq } = await getMessages();

  return (
    <main id="conteudo" className="relative -mt-20">
      <SceneCanvas />
      <CursorGlow />
      <div className="relative z-[2] overflow-x-clip">
        <Hero />
        <NextIntlClientProvider messages={{ reveal, services, aiCard, portfolio, about, method, stats, terminal, faq }}>
          <Reveal />
          <Services />
          <TechMarquee />
          <Portfolio />
          <About />
          <FAQ />
        </NextIntlClientProvider>
        <Contact />
      </div>
    </main>
  );
}

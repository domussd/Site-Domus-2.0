import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { ScrollProgress } from '@/components/ScrollProgress';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { PHONE_E164, SITE_URL } from '@/lib/site';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });

  return {
    title: t('title'),
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description'),
      siteName: t('siteName'),
      locale: locale === 'pt-BR' ? 'pt_BR' : 'en_US',
      type: 'website',
    },
    twitter: { card: 'summary_large_image' },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as 'pt-BR' | 'en')) {
    notFound();
  }

  setRequestLocale(locale);
  const { header } = await getMessages();
  const t = await getTranslations({ locale, namespace: 'metadata' });

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'Domus Soluções Digitais',
    description: t('description'),
    url: SITE_URL,
    logo: `${SITE_URL}/logo-horizontal.png`,
    image: `${SITE_URL}/opengraph-image`,
    telephone: `+${PHONE_E164}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Pelotas',
      addressRegion: 'RS',
      addressCountry: 'BR',
    },
  };

  return (
    <html
      lang={locale === 'pt-BR' ? 'pt-BR' : 'en-US'}
      className={inter.variable}
    >
      <body className="min-h-screen font-sans antialiased selection:bg-accent selection:text-bg">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
        />
        {/* Só o cabeçalho é traduzido no navegador; o resto vem pronto do servidor. */}
        <NextIntlClientProvider messages={{ header }}>
          <SmoothScroll />
          <ScrollProgress />
          <Header />
          {children}
          <Footer />
        </NextIntlClientProvider>
        <WhatsAppButton />
      </body>
    </html>
  );
}

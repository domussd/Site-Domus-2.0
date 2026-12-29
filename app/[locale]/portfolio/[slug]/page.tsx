import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { projects, getProjectBySlug } from '@/lib/projects';
import { pageAlternates } from '@/lib/site';
import { ImageGallery } from '@/components/ImageGallery';
import { Link } from '@/lib/navigation';

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return {};

  const t = await getTranslations({ locale, namespace: 'portfolio.projects' });
  const m = await getTranslations({ locale, namespace: 'metadata' });
  const title = `${t(`${slug}.title`)} | ${m('siteName')}`;
  const description = t(`${slug}.description`);

  return {
    title,
    description,
    alternates: pageAlternates(locale, `/portfolio/${slug}`),
    openGraph: { title, description, siteName: m('siteName'), type: 'article', images: [project.cover] },
  };
}

export default async function PortfolioPage({ params }: Props) {
  const { locale, slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'portfolio.projects' });
  const p = await getTranslations({ locale, namespace: 'portfolioPage' });
  const title = t(`${slug}.title`);
  const deliverables = t.raw(`${slug}.techs`) as string[];

  const facts = [
    { label: p('client'), value: project.client },
    { label: p('sector'), value: t(`${slug}.sector`) },
    { label: p('scope'), value: deliverables.join(', ') },
  ];

  return (
    <main id="conteudo">
      <div className="shell pt-10 pb-24">
        <Link href="/#casos-de-sucesso" className="link text-muted hover:text-accent">{p('backLink')}</Link>
        <h1 className="title mt-10 max-w-[18ch] text-accent">{title}</h1>
        <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[7fr_5fr]">
          <p className="max-w-[60ch] text-xl leading-relaxed text-fg">{t(`${slug}.description`)}</p>
          <dl className="border-b border-line">
            {facts.map(({ label, value }) => (
              <div key={label} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-line py-3">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <h2 className="mt-20 mb-8 font-display text-3xl text-fg">{p('galleryTitle')}</h2>
        <ImageGallery
          images={project.images.map((src, i) => ({
            src,
            alt: p('image', { title, n: i + 1 }),
            enlarge: p('enlarge', { title, n: i + 1 }),
          }))}
          labels={{ close: p('close'), previous: p('previous'), next: p('next') }}
        />
      </div>

      <div className="bg-sand text-night">
        <div className="shell flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center">
          <p className="max-w-[20ch] font-display text-3xl leading-tight">{p('ctaText')}</p>
          <Link href="/#contato" className="btn bg-night text-sand hover:bg-panel">{p('ctaButton')}</Link>
        </div>
      </div>
    </main>
  );
}

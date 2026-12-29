import type { MetadataRoute } from 'next';
import { projects } from '@/lib/projects';
import { routing } from '@/i18n/routing';
import { localizedUrl, pageAlternates } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', ...projects.map((p) => `/portfolio/${p.slug}`), '/termos'];
  return paths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: localizedUrl(locale, path),
      alternates: { languages: pageAlternates(locale, path).languages },
    }))
  );
}

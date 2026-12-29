'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/navigation';

const LANGUAGES = [
  { locale: 'pt-BR', flag: '/flag-br.svg', short: 'BR', name: 'Português' },
  { locale: 'en', flag: '/flag-us.svg', short: 'US', name: 'English' },
] as const;

export function LanguageSwitcher() {
  const current = useLocale();
  const pathname = usePathname();
  const t = useTranslations('header');

  return (
    <div role="group" aria-label={t('language')} className="flex">
      {LANGUAGES.map(({ locale, flag, short, name }) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          hrefLang={locale}
          aria-label={`${name} (${short})`}
          aria-current={current === locale ? 'true' : undefined}
          className={`flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold hover:text-accent ${
            current === locale ? 'text-accent underline underline-offset-8' : 'text-muted'
          }`}
        >
          <Image src={flag} alt="" width={20} height={14} />
          {short}
        </Link>
      ))}
    </div>
  );
}

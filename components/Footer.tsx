import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';

export function Footer() {
  const t = useTranslations('footer');
  const h = useTranslations('header');

  const links = [
    { href: '/#servicos', label: h('nav.services') },
    { href: '/#casos-de-sucesso', label: h('nav.cases') },
    { href: '/#sobre-nos', label: h('nav.about') },
    { href: '/#metodologia', label: h('nav.methodology') },
    { href: '/termos', label: t('terms') },
  ];

  return (
    <footer className="relative z-[2] bg-bg">
      <div className="shell pt-14 pb-28 md:pb-12">
      <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
        <p className="max-w-[24ch] text-xl leading-snug text-accent">{t('mission')}</p>
        <nav aria-label={t('navLabel')}>
          <ul className="flex flex-col gap-x-8 gap-y-1 text-muted sm:flex-row sm:flex-wrap">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="inline-block py-1.5 hover:text-accent">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div aria-hidden="true" className="mt-14 aspect-[5240/1140] w-40 bg-accent [mask:url(/logo-nome.png)_center/contain_no-repeat]" />
      <p className="mt-4 text-sm text-muted">
        © {new Date().getFullYear()} Domus Soluções Digitais. {t('copyright')}
      </p>
      </div>
    </footer>
  );
}

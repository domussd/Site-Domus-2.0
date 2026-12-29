'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

// Sempre com "/" antes do "#": o cabeçalho também aparece fora da página inicial.
const NAV_ITEMS = [
  { key: 'services', href: '/#servicos' },
  { key: 'cases', href: '/#casos-de-sucesso' },
  { key: 'about', href: '/#sobre-nos' },
  { key: 'methodology', href: '/#metodologia' },
] as const;

export function Header() {
  const t = useTranslations('header');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 bg-bg/60 backdrop-blur-md" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <a href="#conteudo" className="btn btn-solid absolute top-3 left-4 z-10 -translate-y-24 focus:translate-y-0">
        {t('skip')}
      </a>
      <div className="shell flex h-20 items-center justify-between gap-6">
        <Link href="/" onClick={close}>
          <span className="sr-only">Domus Soluções Digitais</span>
          {/* Máscara: a mesma arte oficial, na cor areia ou azul conforme o fundo. */}
          <span className="block aspect-[5263/1483] h-12 bg-accent [mask:url(/logo-horizontal-areia.png)_center/contain_no-repeat]" />
        </Link>

        <nav aria-label={t('menuLabel')} className="hidden gap-8 lg:flex">
          {NAV_ITEMS.map(({ key, href }) => (
            <Link key={key} href={href} className="py-3 text-fg underline-offset-8 hover:text-accent hover:underline">
              {t(`nav.${key}`)}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <LanguageSwitcher />
          <Link href="/#contato" className="btn btn-solid !min-h-11 !px-5 !py-2">{t('cta')}</Link>
        </div>

        <button
          type="button"
          className="-mr-2.5 grid size-11 place-items-center text-accent lg:hidden"
          aria-expanded={open}
          aria-controls="menu-celular"
          aria-label={t(open ? 'menuClose' : 'menuOpen')}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="size-7" /> : <Menu className="size-7" />}
        </button>
      </div>

      {open && (
        <div
          id="menu-celular"
          className="shell absolute inset-x-0 top-full flex h-[calc(100dvh-5rem)] flex-col overflow-y-auto bg-bg pb-8 lg:hidden"
        >
          <nav aria-label={t('menuLabel')} className="flex flex-col pt-4">
            {NAV_ITEMS.map(({ key, href }) => (
              <Link key={key} href={href} onClick={close} className="border-b border-line py-4 font-display text-2xl text-accent">
                {t(`nav.${key}`)}
              </Link>
            ))}
          </nav>
          <div className="mt-8 flex flex-col items-start gap-6">
            <Link href="/#contato" onClick={close} className="btn btn-solid w-full">{t('cta')}</Link>
            <LanguageSwitcher />
          </div>
        </div>
      )}
    </header>
  );
}

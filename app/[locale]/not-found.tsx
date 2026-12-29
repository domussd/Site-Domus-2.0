import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';

export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <main id="conteudo" className="shell section flex min-h-[70vh] flex-col items-start justify-center gap-6">
      <h1 className="title max-w-[16ch] text-accent">{t('title')}</h1>
      <p className="text-lg text-muted">{t('description')}</p>
      <Link href="/" className="btn btn-solid mt-4">{t('button')}</Link>
    </main>
  );
}

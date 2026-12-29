import { useTranslations } from 'next-intl';
import { SceneMark } from '@/components/scene/SceneMark';
import { Magnetic } from '@/components/Magnetic';
import { PHONE_DISPLAY, whatsappUrl } from '@/lib/site';

export function Contact() {
  const t = useTranslations('contact');
  const w = useTranslations('whatsapp');

  return (
    <section id="contato" data-theme-start className="text-fg">
      <div className="shell relative flex min-h-svh items-start pt-[44svh] pb-16 lg:items-center lg:py-24">
        <SceneMark name="finale" />
        <div className="lg:w-1/2">
          <h2 className="title">{t('title')}</h2>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed">{t('description')}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Magnetic>
              <a href={whatsappUrl(w('message'))} target="_blank" rel="noopener noreferrer" className="btn btn-solid">{t('whatsappCta')}</a>
            </Magnetic>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
            <div>
              <div>
                <p className="text-sm text-muted">{t('emailLabel')}</p>
                <a href="mailto:contato@grupo-domus.com" className="link text-lg font-semibold md:text-xl">
                  contato@grupo-domus.com
                </a>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted">{t('whatsappLabel')}</p>
              <a href={whatsappUrl(w('message'))} target="_blank" rel="noopener noreferrer" className="link text-lg font-semibold md:text-xl">
                {PHONE_DISPLAY}
              </a>
            </div>

            <div>
              <p className="text-sm text-muted">{t('locationLabel')}</p>
              <p className="text-lg font-semibold md:text-xl">{t('locationValue')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

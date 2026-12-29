export const SITE_URL = 'https://www.domussd.com';
export const PHONE_DISPLAY = '+55 (53) 99166-2468';
export const PHONE_E164 = '5553991662468';
export const whatsappUrl = (message: string) =>
  `https://wa.me/${PHONE_E164}?text=${encodeURIComponent(message)}`;

/** Endereço público de uma página em cada idioma (pt-BR não tem prefixo). */
export const localizedUrl = (locale: string, path = '') =>
  `${SITE_URL}${locale === 'pt-BR' ? '' : `/${locale}`}${path}`;

export const pageAlternates = (locale: string, path = '') => ({
  canonical: localizedUrl(locale, path),
  languages: {
    'pt-BR': localizedUrl('pt-BR', path),
    en: localizedUrl('en', path),
    'x-default': localizedUrl('pt-BR', path),
  },
});

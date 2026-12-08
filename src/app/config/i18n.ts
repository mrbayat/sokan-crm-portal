import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { env } from '@/app/config/env';
import enCommon from '@/locales/en.json';
import faCommon from '@/locales/fa.json';
import type { AppLocale } from '@/shared/utils/date';

export function syncDocumentLocale(locale: AppLocale): void {
  const isRtl = locale === 'fa';
  document.documentElement.lang = locale;
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
}

export function normalizeLocale(lng: string | undefined): AppLocale {
  return lng?.startsWith('en') ? 'en' : 'fa';
}

void i18n.use(initReactI18next).init({
  resources: {
    fa: { common: faCommon },
    en: { common: enCommon },
  },
  lng: env.VITE_DEFAULT_LOCALE,
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common'],
  interpolation: {
    escapeValue: false,
  },
});

syncDocumentLocale(normalizeLocale(i18n.language));

i18n.on('languageChanged', (lng) => {
  syncDocumentLocale(normalizeLocale(lng));
});

export { i18n };

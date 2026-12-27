export type SaLocaleCode = 'en-ZA' | 'af' | 'zu' | 'xh' | 've' | 'es' | 'ar';

export interface SaLocaleInfo {
  code: SaLocaleCode;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  currency: 'ZAR' | 'USD' | 'EUR';
}

export const SA_LOCALES: readonly SaLocaleInfo[] = [
  { code: 'en-ZA', nativeName: 'English (ZA)', dir: 'ltr', currency: 'ZAR' },
  { code: 'af', nativeName: 'Afrikaans', dir: 'ltr', currency: 'ZAR' },
  { code: 'zu', nativeName: 'isiZulu', dir: 'ltr', currency: 'ZAR' },
  { code: 'xh', nativeName: 'isiXhosa', dir: 'ltr', currency: 'ZAR' },
  { code: 've', nativeName: 'Tshivenda', dir: 'ltr', currency: 'ZAR' },
  { code: 'es', nativeName: 'Español', dir: 'ltr', currency: 'EUR' },
  { code: 'ar', nativeName: 'العربية', dir: 'rtl', currency: 'USD' },
] as const;

export function applySaLocale(code: SaLocaleCode): SaLocaleInfo {
  const info = SA_LOCALES.find((l) => l.code === code) ?? SA_LOCALES[0];
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = info.code;
    document.documentElement.dir = info.dir;
  }
  return info;
}

export function formatMoneyCents(
  cents: number,
  locale: SaLocaleCode = 'en-ZA',
  currency: 'ZAR' | 'USD' | 'EUR' = 'ZAR',
): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('Amount must be a safe integer in minor units (cents).');
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

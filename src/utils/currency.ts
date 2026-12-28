import { CurrencyOption } from '../types/models';

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)', locale: 'ja-JP' },
];

export const MAX_AMOUNT_PAISE = 999_999_999_99; // ₹99,99,99,999.99

export function getCurrencyLocale(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.locale ?? 'en-IN';
}

/**
 * Safely parse a user-entered monetary string (e.g. "250", "1,250.50") into integer minor units (paise).
 * Returns null if invalid, negative, zero (when allowZero=false), or exceeding MAX_AMOUNT_PAISE.
 */
export function parseAmountToPaise(raw: string, allowZero = false): number | null {
  const cleaned = raw.replace(/[,₹$€£¥\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;

  const [wholeStr, fracStr = ''] = cleaned.split('.');
  const whole = Number.parseInt(wholeStr, 10);
  const fracPadded = (fracStr + '00').slice(0, 2);
  const frac = Number.parseInt(fracPadded, 10);

  if (!Number.isFinite(whole) || !Number.isFinite(frac)) return null;
  const paise = whole * 100 + frac;
  if (!Number.isSafeInteger(paise)) return null;
  if (paise > MAX_AMOUNT_PAISE) return null;
  if (!allowZero && paise <= 0) return null;
  if (allowZero && paise < 0) return null;
  return paise;
}

/**
 * Format integer paise into a clean localized currency string.
 * Hides ".00" for whole rupee amounts unless showDecimals is true.
 */
export function formatPaise(
  paise: number,
  options?: {
    symbol?: string;
    locale?: string;
    showDecimals?: boolean;
    signed?: boolean;
    compact?: boolean;
  }
): string {
  const symbol = options?.symbol ?? '₹';
  const locale = options?.locale ?? 'en-IN';
  const absPaise = Math.abs(Math.round(paise));
  const value = absPaise / 100;
  const isWhole = absPaise % 100 === 0;
  const sign = paise < 0 ? '-' : options?.signed && paise > 0 ? '+' : '';

  if (options?.compact && value >= 100000 && locale === 'en-IN') {
    return `${sign}${symbol}${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  }
  if (options?.compact && value >= 1000) {
    const k = value / 1000;
    return `${sign}${symbol}${k.toFixed(k >= 10 || k % 1 === 0 ? 0 : 1)}k`;
  }

  const formatted = value.toLocaleString(locale, {
    minimumFractionDigits: options?.showDecimals ? 2 : isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  });

  return `${sign}${symbol}${formatted}`;
}

export function paiseToInputString(paise: number | null | undefined): string {
  if (paise == null || paise <= 0) return '';
  if (paise % 100 === 0) return String(paise / 100);
  return (paise / 100).toFixed(2);
}

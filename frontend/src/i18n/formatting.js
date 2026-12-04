import { getLanguageMeta } from './supportedLanguages';

function getIntlTag(langCode) {
  return getLanguageMeta(langCode).intlLocale || 'en-US';
}

export function formatLocalizedDate(value, langCode = 'en', options = { dateStyle: 'medium' }) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat(getIntlTag(langCode), options).format(date);
  } catch {
    return date.toLocaleDateString('en-US');
  }
}

export function formatLocalizedDateTime(value, langCode = 'en') {
  return formatLocalizedDate(value, langCode, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatLocalizedNumber(value, langCode = 'en', options = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '0');
  try {
    return new Intl.NumberFormat(getIntlTag(langCode), options).format(num);
  } catch {
    return String(num);
  }
}

export function formatLocalizedDecimal(value, langCode = 'en', fractionDigits = 1) {
  return formatLocalizedNumber(value, langCode, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  });
}

export function formatLocalizedPercent(value, langCode = 'en', isRatio = false) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0%';
  const ratio = isRatio ? num : num / 100;
  try {
    return new Intl.NumberFormat(getIntlTag(langCode), {
      style: 'percent',
      maximumFractionDigits: 1
    }).format(ratio);
  } catch {
    return `${Math.round(ratio * 100)}%`;
  }
}

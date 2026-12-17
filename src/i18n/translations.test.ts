import { describe, expect, it } from 'vitest';
import { HUBS } from '../data/hubs';
import { CORRIDOR_TABLE_ROWS } from '../data/routes';
import {
  SUPPORTED_LANGS,
  TRANSLATIONS,
  resolveInitialLang,
} from './translations';

function collectLeafPaths(value: unknown, prefix = ''): string[] {
  if (typeof value === 'string') {
    return [prefix];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) =>
      collectLeafPaths(item, `${prefix}[${idx}]`),
    );
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .flatMap((key) =>
        collectLeafPaths(
          (value as Record<string, unknown>)[key],
          prefix ? `${prefix}.${key}` : key,
        ),
      );
  }
  return [prefix];
}

function collectAllStrings(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectAllStrings(item));
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap((v) => collectAllStrings(v));
  }
  return [];
}

describe('i18n translations', () => {
  it('exposes exact supported languages list', () => {
    expect(SUPPORTED_LANGS).toEqual(['tk', 'ru', 'en']);
  });

  it('has 100% identical recursive key paths across tk, ru, and en', () => {
    const tkPaths = collectLeafPaths(TRANSLATIONS.tk);
    const ruPaths = collectLeafPaths(TRANSLATIONS.ru);
    const enPaths = collectLeafPaths(TRANSLATIONS.en);

    expect(tkPaths.length).toBeGreaterThan(50);
    expect(ruPaths).toEqual(tkPaths);
    expect(enPaths).toEqual(tkPaths);
  });

  it('contains zero empty or whitespace-only string values in any locale', () => {
    for (const lang of SUPPORTED_LANGS) {
      const strings = collectAllStrings(TRANSLATIONS[lang]);
      expect(strings.length).toBeGreaterThan(50);
      for (const str of strings) {
        expect(str.trim().length, `Empty string found in locale ${lang}`).toBeGreaterThan(0);
      }
    }
  });

  it('includes all required Turkmen diacritics (Ä, Ö, Ü, Ý, Ž, Ş, Ç, Ň) in tk locale', () => {
    const combinedTk = collectAllStrings(TRANSLATIONS.tk).join(' ').toLowerCase();
    const requiredDiacritics = ['ä', 'ö', 'ü', 'ý', 'ž', 'ş', 'ç', 'ň'];

    for (const ch of requiredDiacritics) {
      expect(
        combinedTk.includes(ch),
        `Missing Turkmen diacritic "${ch}" in TRANSLATIONS.tk`,
      ).toBe(true);
    }
  });

  it('contains zero Romanian S-comma characters (U+0218 / U+0219) anywhere in tk translations or data', () => {
    const allTkText = [
      ...collectAllStrings(TRANSLATIONS.tk),
      ...HUBS.map((h) => h.name.tk),
      ...CORRIDOR_TABLE_ROWS.map((r) => r.frequency.tk),
    ].join('\n');

    expect(allTkText.includes('\u0218')).toBe(false);
    expect(allTkText.includes('\u0219')).toBe(false);
    // Confirm proper Latin S with cedilla (U+015E / U+015F) is used
    expect(allTkText.includes('\u015f') || allTkText.includes('\u015e')).toBe(true);
  });

  it('resolves stored language safely and falls back to tk on invalid or missing values', () => {
    expect(resolveInitialLang('tk')).toBe('tk');
    expect(resolveInitialLang('ru')).toBe('ru');
    expect(resolveInitialLang('en')).toBe('en');
    expect(resolveInitialLang('de')).toBe('tk');
    expect(resolveInitialLang('')).toBe('tk');
    expect(resolveInitialLang(null)).toBe('tk');
    expect(resolveInitialLang(undefined)).toBe('tk');
  });
});

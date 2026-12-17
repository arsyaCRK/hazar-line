import { motion } from 'framer-motion';
import { useLanguage } from '../../i18n/LanguageContext';
import { useReducedMotion } from '../../lib/webgl';
import type { Lang } from '../../types/domain';

const LANG_OPTIONS: ReadonlyArray<{
  code: Lang;
  label: string;
  nativeName: string;
}> = [
  { code: 'tk', label: 'TK', nativeName: 'Türkmençe' },
  { code: 'ru', label: 'RU', nativeName: 'Русский' },
  { code: 'en', label: 'EN', nativeName: 'English' },
];

interface LanguageSwitcherProps {
  idPrefix?: string;
  className?: string;
}

export function LanguageSwitcher({
  idPrefix = 'header',
  className = '',
}: LanguageSwitcherProps) {
  const { lang, setLang, t } = useLanguage();
  const reducedMotion = useReducedMotion();

  return (
    <div
      role="group"
      aria-label={t.a11y.langSwitcherLabel}
      className={`inline-flex items-center rounded-lg border border-[rgba(159,179,217,0.22)] bg-[#0E1E44]/80 p-0.5 ${className}`}
    >
      {LANG_OPTIONS.map((option) => {
        const isActive = lang === option.code;
        return (
          <button
            key={option.code}
            type="button"
            lang={option.code}
            aria-label={option.nativeName}
            onClick={() => setLang(option.code)}
            aria-pressed={isActive}
            className={`relative z-10 cursor-pointer rounded-md px-2.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] transition-colors ${
              isActive
                ? 'text-[#F8FAFC]'
                : 'text-[#9FB3D9] hover:text-[#F8FAFC]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={reducedMotion ? undefined : `${idPrefix}-lang-pill`}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 -z-10 rounded-md bg-[#1E3A7A] ring-1 ring-[#FF6340]/50"
              />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

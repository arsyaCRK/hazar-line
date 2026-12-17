import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Lang, TranslationSchema } from '../types/domain';
import { TRANSLATIONS, resolveInitialLang } from './translations';

export const LANG_STORAGE_KEY = 'hazarline.lang';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TranslationSchema;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLang(): Lang {
  if (typeof window === 'undefined') {
    return 'tk';
  }
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return resolveInitialLang(raw);
  } catch {
    return 'tk';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  const setLang = useCallback((nextLang: Lang) => {
    setLangState(resolveInitialLang(nextLang));
  }, []);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors (private browsing / restricted storage)
    }

    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title = t.meta.title;

      let metaDesc = document.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
      );
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = t.meta.description;
    }
  }, [lang, t]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t }),
    [lang, setLang, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

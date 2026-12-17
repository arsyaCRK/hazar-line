import { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { BrandLogo } from '../ui/BrandLogo';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export function Header() {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#directions', label: t.nav.directions },
    { href: '#corridors', label: t.nav.corridors },
    { href: '#workflow', label: t.nav.workflow },
    { href: '#calculator', label: t.nav.calculator },
  ];

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-[rgba(159,179,217,0.18)] bg-[#0A1633]/85 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#FF6340] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#0A1633]"
      >
        {t.a11y.skipToContent}
      </a>

      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#hero"
          className="shrink-0 rounded-lg py-1 transition-opacity hover:opacity-90"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo />
        </a>

        {/* Desktop Nav */}
        <nav
          aria-label={t.a11y.mainNavLabel}
          className="hidden items-center gap-5 lg:flex xl:gap-8"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-[13px] font-medium text-[#9FB3D9] transition-colors hover:text-[#F8FAFC] xl:text-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop Right Controls */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <LanguageSwitcher idPrefix="header" />
          <a
            href="#calculator"
            className="group inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#FF6340] px-4 py-2.5 text-[13px] font-bold text-[#0A1633] transition-all hover:bg-[#E8502E] active:scale-[0.98] xl:px-5 xl:text-sm"
          >
            <span>{t.nav.cta}</span>
            <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
          </a>
        </div>

        {/* Mobile Right Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher idPrefix="header-mobile" />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[rgba(159,179,217,0.22)] bg-[#112452]/80 text-[#F8FAFC] transition-colors hover:bg-[#1E3A7A]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-x-0 top-[72px] bottom-0 z-40 bg-[#040917]/70 backdrop-blur-xs lg:hidden"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <div
            id="mobile-nav-drawer"
            className="fixed inset-x-0 top-[72px] z-50 border-b border-[rgba(159,179,217,0.22)] bg-[#0A1633] px-4 py-6 shadow-2xl sm:px-6 lg:hidden"
          >
            <nav
              aria-label={t.a11y.mainNavLabel}
              className="flex flex-col gap-1"
            >
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-4 py-3.5 font-display text-lg font-bold text-[#F8FAFC] transition-colors hover:bg-[#172E64]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="mt-5 border-t border-[rgba(159,179,217,0.18)] pt-5">
              <a
                href="#calculator"
                onClick={() => setMobileOpen(false)}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6340] px-5 py-3.5 text-sm font-bold text-[#0A1633] transition-all hover:bg-[#E8502E] active:scale-[0.98]"
              >
                <span>{t.nav.cta}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </>
      )}
    </header>
  );
}

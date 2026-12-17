import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { BrandLogo } from '../ui/BrandLogo';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export function Footer() {
  const { t } = useLanguage();

  const navLinks = [
    { href: '#directions', label: t.nav.directions },
    { href: '#corridors', label: t.nav.corridors },
    { href: '#workflow', label: t.nav.workflow },
    { href: '#calculator', label: t.nav.calculator },
  ];

  return (
    <footer
      id="contacts"
      className="border-t border-[rgba(159,179,217,0.18)] bg-[#0A1633] text-[#F8FAFC]"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <a href="#hero" className="inline-block rounded-lg">
              <BrandLogo />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9FB3D9]">
              {t.footer.descriptor}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[rgba(159,179,217,0.18)] bg-[#112452]/60 px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-[#9FB3D9]">
              <span className="h-2 w-2 rounded-full bg-[#FF6340]" />
              <span>CASPIAN HUB · 40.02°N 52.95°E</span>
            </div>
          </div>

          {/* Offices Column */}
          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FF6340]">
              {t.footer.officesTitle}
            </h2>
            <div className="mt-5 space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6BA3FF]" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">{t.footer.hqLabel}</p>
                  <p className="mt-1 leading-relaxed text-[#9FB3D9]">
                    {t.footer.hqAddress}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6340]" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">{t.footer.portLabel}</p>
                  <p className="mt-1 leading-relaxed text-[#9FB3D9]">
                    {t.footer.portAddress}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contacts Column */}
          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FF6340]">
              {t.footer.contactsTitle}
            </h2>
            <ul className="mt-5 space-y-3.5 text-sm text-[#9FB3D9]">
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#6BA3FF]" />
                <a
                  href="tel:+99312004820"
                  className="font-mono tabular-nums text-[#F8FAFC] transition-colors hover:text-[#FF6340]"
                >
                  +993 12 00-48-20
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#6BA3FF]" />
                <a
                  href="mailto:dispatch@hazarline.tm"
                  className="font-mono text-[#F8FAFC] transition-colors hover:text-[#FF6340]"
                >
                  dispatch@hazarline.tm
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Globe className="h-4 w-4 shrink-0 text-[#6BA3FF]" />
                <span className="font-mono text-[#9FB3D9]">hazarline.tm</span>
              </li>
              <li className="flex items-start gap-3 pt-1">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6340]" />
                <div>
                  <span className="block text-xs text-[#9FB3D9]">
                    {t.footer.dispatchHoursLabel}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#F8FAFC]">
                    {t.footer.dispatchHoursValue}
                  </span>
                </div>
              </li>
            </ul>
          </div>

          {/* Navigation & Language Column */}
          <div className="lg:col-span-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FF6340]">
              {t.footer.navigationTitle}
            </h2>
            <ul className="mt-5 space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-[#9FB3D9] transition-colors hover:text-[#F8FAFC]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <LanguageSwitcher idPrefix="footer" />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-[rgba(159,179,217,0.14)] pt-6 text-xs text-[#9FB3D9] sm:flex-row sm:items-center">
          <p className="font-mono">{t.footer.copyright}</p>
          <p className="text-[#9FB3D9]/80">{t.footer.demoNotice}</p>
        </div>
      </div>
    </footer>
  );
}

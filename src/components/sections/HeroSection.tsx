import { Suspense, lazy, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, Compass, MoveHorizontal } from 'lucide-react';
import { GLOBE_ROUTES } from '../../data/routes';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useLanguage } from '../../i18n/LanguageContext';
import { useReducedMotion } from '../../lib/webgl';
import type { GlobeLayer } from '../../types/domain';
import { GlobeFallbackSvg } from '../three/fallbacks/GlobeFallbackSvg';

const HeroGlobeScene = lazy(() => import('../three/HeroGlobeScene'));

const LAYER_ORDER: readonly GlobeLayer[] = [
  'all',
  'local',
  'international',
  'maritime',
];

export function HeroSection() {
  const { lang, t } = useLanguage();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const reducedMotion = useReducedMotion();
  const [activeLayer, setActiveLayer] = useState<GlobeLayer>('all');

  const activeRouteCount = useMemo(() => {
    if (activeLayer === 'all') return GLOBE_ROUTES.length;
    return GLOBE_ROUTES.filter((route) => route.mode === activeLayer).length;
  }, [activeLayer]);

  const layerLabels: Record<GlobeLayer, string> = {
    all: t.modes.all,
    local: t.modes.localShort,
    international: t.modes.internationalShort,
    maritime: t.modes.maritimeShort,
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden bg-[#0A1633] pt-[72px] text-[#F8FAFC]"
    >
      {/* Subtle architectural radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 48%, rgba(30, 58, 122, 0.52) 0%, rgba(15, 32, 75, 0.28) 38%, rgba(10, 22, 51, 0) 68%)',
        }}
      />

      {/* Desktop full-bleed 3D Globe (single mounted instance via media query) */}
      {isDesktop && (
        <div className="absolute inset-0 z-0">
          <Suspense
            fallback={
              <GlobeFallbackSvg
                activeLayer={activeLayer}
                lang={lang}
                className="h-full w-full"
              />
            }
          >
            <HeroGlobeScene
              activeLayer={activeLayer}
              lang={lang}
              className="h-full w-full"
            />
          </Suspense>
        </div>
      )}

      {/* Left-edge readability vignette on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[1] hidden w-[58%] bg-gradient-to-r from-[#0A1633] via-[#0A1633]/82 to-transparent lg:block"
      />

      {/* Content Container */}
      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="pointer-events-auto max-w-[620px]">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[rgba(159,179,217,0.22)] bg-[#112452]/75 px-3.5 py-1.5 backdrop-blur-xs">
            <span className="h-2 w-2 rounded-full bg-[#FF6340]" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9FB3D9]">
              {t.hero.eyebrow}
            </span>
          </div>

          {/* Monumental H1 */}
          <h1 className="mt-6 font-display text-[clamp(2.5rem,5.2vw,4.75rem)] font-extrabold leading-[1.04] tracking-[-0.025em] text-[#F8FAFC]">
            {t.hero.title}
          </h1>

          {/* Lead */}
          <p className="mt-5 max-w-[540px] text-base leading-relaxed text-[#9FB3D9] sm:text-lg">
            {t.hero.subtitle}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#calculator"
              className="group inline-flex items-center gap-2.5 rounded-xl bg-[#FF6340] px-6 py-3.5 text-sm font-bold text-[#0A1633] shadow-lg shadow-[#FF6340]/15 transition-all hover:bg-[#E8502E] active:scale-[0.98] sm:px-7 sm:py-4 sm:text-[15px]"
            >
              <span>{t.hero.ctaPrimary}</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </a>

            <a
              href="#directions"
              className="group inline-flex items-center gap-2 rounded-xl border border-[rgba(159,179,217,0.3)] bg-[#112452]/55 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] backdrop-blur-xs transition-all hover:border-[rgba(159,179,217,0.55)] hover:bg-[#172E64] active:scale-[0.98] sm:py-4 sm:text-[15px]"
            >
              <span>{t.hero.ctaSecondary}</span>
              <ArrowDownRight className="h-4 w-4 shrink-0 text-[#9FB3D9] transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-[#F8FAFC]" />
            </a>
          </div>

          {/* Globe Layer Switcher & HUD */}
          <div className="mt-10 rounded-2xl border border-[rgba(159,179,217,0.18)] bg-[#0E1E44]/80 p-4 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9FB3D9]">
                {t.hero.layerLabel}
              </span>
              <span className="hidden items-center gap-1.5 font-mono text-[11px] text-[#9FB3D9]/80 lg:inline-flex">
                <MoveHorizontal className="h-3.5 w-3.5 text-[#FF6340]" />
                {t.hero.hudDragHint}
              </span>
            </div>

            <div
              role="group"
              aria-label={t.hero.layerLabel}
              className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
            >
              {LAYER_ORDER.map((layer) => {
                const isActive = activeLayer === layer;
                return (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setActiveLayer(layer)}
                    aria-pressed={isActive}
                    className={`relative z-10 cursor-pointer rounded-lg px-3 py-2 text-center font-mono text-xs font-semibold tracking-[0.04em] transition-colors ${
                      isActive
                        ? 'text-[#0A1633]'
                        : 'text-[#9FB3D9] hover:bg-[#172E64]/70 hover:text-[#F8FAFC]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'hero-globe-layer'}
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 -z-10 rounded-lg bg-[#FF6340]"
                      />
                    )}
                    {layerLabels[layer]}
                  </button>
                );
              })}
            </div>

            {/* Active Layer HUD */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[rgba(159,179,217,0.14)] pt-3.5 sm:grid-cols-2">
              <div className="min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.hero.hudRoutesLabel}
                </span>
                <span className="mt-0.5 block font-mono text-lg font-bold tabular-nums text-[#F8FAFC]">
                  {String(activeRouteCount).padStart(2, '0')}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.hero.hudPrimaryHubLabel}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold leading-snug text-[#F8FAFC]">
                  <Compass className="h-3.5 w-3.5 shrink-0 text-[#FF6340]" />
                  <span className="break-words">{t.hero.hudPrimaryHubValue}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet 3D Globe container (non-blocking vertical scroll) */}
        {!isDesktop && (
          <div className="pointer-events-auto relative mt-8 h-[340px] w-full overflow-hidden rounded-2xl border border-[rgba(159,179,217,0.18)] bg-[#0C1B3D]/70 sm:h-[420px]">
            <Suspense
              fallback={
                <GlobeFallbackSvg
                  activeLayer={activeLayer}
                  lang={lang}
                  className="h-full w-full"
                />
              }
            >
              <HeroGlobeScene
                activeLayer={activeLayer}
                lang={lang}
                className="h-full w-full"
              />
            </Suspense>
          </div>
        )}
      </div>
    </section>
  );
}

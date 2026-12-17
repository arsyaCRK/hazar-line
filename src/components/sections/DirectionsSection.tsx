import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Box, Ship, Truck } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useLanguage } from '../../i18n/LanguageContext';
import { useReducedMotion } from '../../lib/webgl';
import type { CalculatorPreset, TransportMode } from '../../types/domain';
import { DirectionFallbackSvg } from '../three/fallbacks/DirectionFallbackSvg';

const DirectionsStageScene = lazy(() => import('../three/DirectionsStageScene'));

const MODE_ORDER: readonly TransportMode[] = [
  'local',
  'international',
  'maritime',
];

const MODE_ICONS: Record<TransportMode, typeof Truck> = {
  local: Truck,
  international: Box,
  maritime: Ship,
};

interface DirectionsSectionProps {
  onSelectCalculatorPreset: (preset: CalculatorPreset) => void;
}

export function DirectionsSection({
  onSelectCalculatorPreset,
}: DirectionsSectionProps) {
  const { lang, t } = useLanguage();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const reducedMotion = useReducedMotion();
  const [activeMode, setActiveMode] = useState<TransportMode>('local');

  const cardRefs = useRef<Record<TransportMode, HTMLDivElement | null>>({
    local: null,
    international: null,
    maritime: null,
  });

  // Desktop-only scroll-sync via IntersectionObserver
  useEffect(() => {
    if (!isDesktop || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const mode = entry.target.getAttribute('data-mode') as TransportMode | null;
            if (mode) {
              setActiveMode(mode);
            }
          }
        }
      },
      {
        rootMargin: '-35% 0px -35% 0px',
        threshold: 0.1,
      },
    );

    for (const mode of MODE_ORDER) {
      const el = cardRefs.current[mode];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [isDesktop]);

  const modeShortLabels: Record<TransportMode, string> = {
    local: t.modes.localShort,
    international: t.modes.internationalShort,
    maritime: t.modes.maritimeShort,
  };

  const activeItem = t.directions.items[activeMode];

  const handleCalculateClick = (mode: TransportMode) => {
    onSelectCalculatorPreset({ preferredMode: mode });
    const calcEl = document.getElementById('calculator');
    if (calcEl) {
      calcEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="directions"
      className="bg-[#F7F9FC] py-20 text-[#0A1633] lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C0391B]">
            {t.directions.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.875rem,3.2vw,3rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0A1633]">
            {t.directions.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#4A5D7E] sm:text-lg">
            {t.directions.subtitle}
          </p>
        </div>

        {/* Desktop (>= 1024px): Sticky 3D Stage Left + Scroll-Synced Cards Right */}
        {isDesktop ? (
          <div className="mt-14 grid grid-cols-12 items-start gap-8">
            {/* Left Sticky 3D Stage */}
            <div className="sticky top-[88px] col-span-6">
              <div className="relative flex h-[540px] flex-col overflow-hidden rounded-2xl border border-[rgba(159,179,217,0.22)] bg-[#0A1633] shadow-2xl shadow-[#0A1633]/15">
                {/* Technical HUD Top Bar */}
                <div className="relative z-10 flex items-center justify-between gap-4 border-b border-[rgba(159,179,217,0.16)] bg-[#0A1633]/85 px-5 py-3.5 backdrop-blur-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9FB3D9]">
                      {t.directions.stageHudLabel}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-[#F8FAFC]">
                      {activeItem.code} · {activeItem.title}
                    </span>
                  </div>

                  {/* Mode Tab Buttons */}
                  <div className="inline-flex items-center gap-1 rounded-lg border border-[rgba(159,179,217,0.18)] bg-[#112452]/80 p-1">
                    {MODE_ORDER.map((mode) => {
                      const isActive = activeMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setActiveMode(mode)}
                          aria-pressed={isActive}
                          className={`relative z-10 cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                            isActive
                              ? 'text-[#0A1633]'
                              : 'text-[#9FB3D9] hover:text-[#F8FAFC]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId={
                                reducedMotion ? undefined : 'directions-stage-tab'
                              }
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 420, damping: 32 }
                              }
                              className="absolute inset-0 -z-10 rounded-md bg-[#FF6340]"
                            />
                          )}
                          {modeShortLabels[mode]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Canvas */}
                <div className="relative flex-1">
                  <Suspense
                    fallback={
                      <DirectionFallbackSvg
                        activeMode={activeMode}
                        lang={lang}
                        className="h-full w-full"
                      />
                    }
                  >
                    <DirectionsStageScene
                      activeMode={activeMode}
                      lang={lang}
                      className="h-full w-full"
                    />
                  </Suspense>
                </div>
              </div>
            </div>

            {/* Right Editorial Cards */}
            <div className="col-span-6 space-y-6">
              {MODE_ORDER.map((mode) => {
                const item = t.directions.items[mode];
                const isActive = activeMode === mode;
                const Icon = MODE_ICONS[mode];

                return (
                  <div
                    key={mode}
                    ref={(el) => {
                      cardRefs.current[mode] = el;
                    }}
                    data-mode={mode}
                    onClick={() => setActiveMode(mode)}
                    className={`group relative min-h-[340px] cursor-pointer overflow-hidden rounded-2xl border bg-[#FFFFFF] p-8 transition-all ${
                      isActive
                        ? 'border-[#FF6340] shadow-xl shadow-[#0A1633]/8'
                        : 'border-[#DCE4F0] hover:border-[#9FB3D9]'
                    }`}
                  >
                    {/* Active Left Accent Bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-1 transition-colors ${
                        isActive ? 'bg-[#FF6340]' : 'bg-transparent'
                      }`}
                    />

                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C0391B]">
                        {item.code}
                      </span>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                          isActive
                            ? 'border-[#FF6340]/30 bg-[#FF6340]/10 text-[#C0391B]'
                            : 'border-[#DCE4F0] bg-[#F7F9FC] text-[#4A5D7E]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[clamp(1.25rem,1.8vw,1.625rem)] font-bold leading-[1.2] text-[#0A1633]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 font-mono text-xs font-medium text-[#4A5D7E]">
                      {item.subtitle}
                    </p>
                    <p className="mt-4 text-[15px] leading-relaxed text-[#4A5D7E]">
                      {item.description}
                    </p>

                    {/* 3 Technical Metrics */}
                    <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#DCE4F0] pt-5">
                      {item.metrics.map((metric) => (
                        <div key={metric.label}>
                          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[#4A5D7E]">
                            {metric.label}
                          </span>
                          <span className="mt-1 block font-mono text-sm font-bold tabular-nums text-[#0A1633]">
                            {metric.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCalculateClick(mode);
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 font-display text-sm font-bold text-[#0A1633] transition-colors hover:text-[#C0391B]"
                      >
                        <span>{t.directions.ctaCalculate}</span>
                        <ArrowRight className="h-4 w-4 text-[#C0391B] transition-transform group-hover:translate-x-1" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mobile / Tablet (< 1024px): Non-Sticky Compact 280px Stage + Segmented Tabs + Cards */
          <div className="mt-10 space-y-5">
            {/* Compact Non-Sticky 3D Stage */}
            <div className="relative h-[280px] w-full overflow-hidden rounded-2xl border border-[rgba(159,179,217,0.22)] bg-[#0A1633] shadow-lg">
              <div className="pointer-events-none absolute top-3 left-4 z-10 rounded-md bg-[#0A1633]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9] backdrop-blur-xs">
                {activeItem.code} · {activeItem.title}
              </div>
              <Suspense
                fallback={
                  <DirectionFallbackSvg
                    activeMode={activeMode}
                    lang={lang}
                    className="h-full w-full"
                  />
                }
              >
                <DirectionsStageScene
                  activeMode={activeMode}
                  lang={lang}
                  className="h-full w-full"
                />
              </Suspense>
            </div>

            {/* Segmented Mode Tabs */}
            <div
              role="group"
              aria-label={t.directions.stageHudLabel}
              className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#DCE4F0] bg-[#FFFFFF] p-1.5"
            >
              {MODE_ORDER.map((mode) => {
                const isActive = activeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setActiveMode(mode)}
                    aria-pressed={isActive}
                    className={`cursor-pointer rounded-lg px-2 py-2.5 text-center font-mono text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-[#0A1633] text-[#F8FAFC]'
                        : 'text-[#4A5D7E] hover:bg-[#F7F9FC] hover:text-[#0A1633]'
                    }`}
                  >
                    {modeShortLabels[mode]}
                  </button>
                );
              })}
            </div>

            {/* Cards Stack (Click-Only Switching) */}
            <div className="space-y-4">
              {MODE_ORDER.map((mode) => {
                const item = t.directions.items[mode];
                const isActive = activeMode === mode;
                const Icon = MODE_ICONS[mode];

                return (
                  <div
                    key={mode}
                    onClick={() => setActiveMode(mode)}
                    className={`relative cursor-pointer overflow-hidden rounded-2xl border bg-[#FFFFFF] p-6 transition-all ${
                      isActive
                        ? 'border-[#FF6340] shadow-md'
                        : 'border-[#DCE4F0]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1 ${
                        isActive ? 'bg-[#FF6340]' : 'bg-transparent'
                      }`}
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C0391B]">
                        {item.code}
                      </span>
                      <Icon className="h-5 w-5 text-[#4A5D7E]" />
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold text-[#0A1633]">
                      {item.title}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-[#4A5D7E]">
                      {item.subtitle}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5D7E]">
                      {item.description}
                    </p>

                    <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#DCE4F0] pt-4">
                      {item.metrics.map((metric) => (
                        <div key={metric.label}>
                          <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#4A5D7E]">
                            {metric.label}
                          </span>
                          <span className="mt-0.5 block font-mono text-xs font-bold tabular-nums text-[#0A1633]">
                            {metric.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCalculateClick(mode);
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 font-display text-sm font-bold text-[#C0391B]"
                      >
                        <span>{t.directions.ctaCalculate}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

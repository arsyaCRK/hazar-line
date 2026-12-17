import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calculator } from 'lucide-react';
import { HUB_MAP } from '../../data/hubs';
import { CORRIDOR_TABLE_ROWS } from '../../data/routes';
import { useLanguage } from '../../i18n/LanguageContext';
import { useReducedMotion } from '../../lib/webgl';
import type { CalculatorPreset, GlobeLayer, TransportMode } from '../../types/domain';

interface CorridorsSectionProps {
  onSelectCalculatorPreset: (preset: CalculatorPreset) => void;
}

const FILTER_ORDER: readonly GlobeLayer[] = [
  'all',
  'maritime',
  'international',
  'local',
];

const MODE_BADGE_STYLES: Record<TransportMode, string> = {
  maritime: 'border-[#FF6340]/40 bg-[#FF6340]/15 text-[#FFA088]',
  international: 'border-[#6BA3FF]/40 bg-[#6BA3FF]/15 text-[#9CC2FF]',
  local: 'border-[rgba(159,179,217,0.35)] bg-[#1E3A7A]/70 text-[#E2ECFF]',
};

export function CorridorsSection({
  onSelectCalculatorPreset,
}: CorridorsSectionProps) {
  const { lang, t } = useLanguage();
  const reducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<GlobeLayer>('all');

  const filteredRows = useMemo(() => {
    if (activeFilter === 'all') return CORRIDOR_TABLE_ROWS;
    return CORRIDOR_TABLE_ROWS.filter((row) => row.mode === activeFilter);
  }, [activeFilter]);

  const filterLabels: Record<GlobeLayer, string> = {
    all: t.modes.all,
    maritime: t.modes.maritimeShort,
    international: t.modes.internationalShort,
    local: t.modes.localShort,
  };

  const modeLabels: Record<TransportMode, string> = {
    local: t.modes.localShort,
    international: t.modes.internationalShort,
    maritime: t.modes.maritimeShort,
  };

  const handleRowToCalculator = (
    originId: CalculatorPreset['originId'],
    destinationId: CalculatorPreset['destinationId'],
    mode: TransportMode,
  ) => {
    onSelectCalculatorPreset({
      originId,
      destinationId,
      preferredMode: mode,
    });
    const calcEl = document.getElementById('calculator');
    if (calcEl) {
      calcEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="corridors"
      className="bg-gradient-to-b from-[#0A1633] via-[#0E1E46] to-[#172E64] py-20 text-[#F8FAFC] lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FF6340]">
            {t.corridors.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.875rem,3.2vw,3rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#F8FAFC]">
            {t.corridors.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9FB3D9] sm:text-lg">
            {t.corridors.subtitle}
          </p>
        </div>

        {/* 4 Monumental KPI Cards */}
        <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {t.corridors.kpis.map((kpi) => (
            <div
              key={kpi.value}
              className="rounded-2xl border border-[rgba(159,179,217,0.18)] bg-[#0A1633]/60 p-6 backdrop-blur-xs"
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#FF6340]" />
                <span className="h-px flex-1 bg-[rgba(159,179,217,0.16)]" />
              </div>
              <p className="mt-4 font-display text-[clamp(2.25rem,3.8vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-[#F8FAFC]">
                {kpi.value}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#9FB3D9] sm:text-sm">
                {kpi.label}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9FB3D9]">
            {t.corridors.filterLabel}
          </span>
          <div
            role="group"
            aria-label={t.a11y.corridorFilterLabel}
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[rgba(159,179,217,0.2)] bg-[#0A1633]/75 p-1"
          >
            {FILTER_ORDER.map((filter) => {
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  aria-pressed={isActive}
                  className={`relative z-10 cursor-pointer rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
                    isActive
                      ? 'text-[#0A1633]'
                      : 'text-[#9FB3D9] hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={reducedMotion ? undefined : 'corridors-filter-pill'}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 -z-10 rounded-lg bg-[#FF6340]"
                    />
                  )}
                  {filterLabels[filter]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="mt-6 hidden overflow-hidden rounded-2xl border border-[rgba(159,179,217,0.18)] bg-[#0A1633]/75 backdrop-blur-xs md:block">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[rgba(159,179,217,0.18)] font-mono text-[11px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  <th className="px-6 py-4 font-semibold">{t.corridors.columns.route}</th>
                  <th className="px-6 py-4 font-semibold">{t.corridors.columns.mode}</th>
                  <th className="px-6 py-4 font-semibold">{t.corridors.columns.transit}</th>
                  <th className="px-6 py-4 font-semibold">{t.corridors.columns.frequency}</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    {t.corridors.columns.action}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(159,179,217,0.12)] text-sm">
                {filteredRows.map((row) => {
                  const originName = HUB_MAP[row.originId].name[lang];
                  const destName = HUB_MAP[row.destinationId].name[lang];
                  const viaNames = row.viaHubIds.map((id) => HUB_MAP[id].name[lang]);

                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-[#172E64]/55"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 font-display font-bold text-[#F8FAFC]">
                          <span>{originName}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#FF6340]" />
                          <span>{destName}</span>
                        </div>
                        {viaNames.length > 0 && (
                          <p className="mt-1 font-mono text-[11px] text-[#9FB3D9]">
                            via {viaNames.join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${MODE_BADGE_STYLES[row.mode]}`}
                        >
                          {modeLabels[row.mode]}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold tabular-nums text-[#F8FAFC]">
                        {row.transitDaysMin}–{row.transitDaysMax} {t.corridors.daysUnit}
                      </td>
                      <td className="px-6 py-4 text-[#9FB3D9]">
                        {row.frequency[lang]}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleRowToCalculator(
                              row.originId,
                              row.destinationId,
                              row.mode,
                            )
                          }
                          className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[rgba(255,99,64,0.45)] bg-[#FF6340]/10 px-3.5 py-2 font-mono text-xs font-semibold text-[#F8FAFC] transition-all hover:bg-[#FF6340] hover:text-[#0A1633]"
                        >
                          <Calculator className="h-3.5 w-3.5" />
                          <span>{t.corridors.toCalculator}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Cards List (< md) */}
        <div className="mt-6 space-y-3 md:hidden">
          {filteredRows.map((row) => {
            const originName = HUB_MAP[row.originId].name[lang];
            const destName = HUB_MAP[row.destinationId].name[lang];
            const viaNames = row.viaHubIds.map((id) => HUB_MAP[id].name[lang]);

            return (
              <div
                key={row.id}
                className="rounded-2xl border border-[rgba(159,179,217,0.18)] bg-[#0A1633]/80 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 font-display text-base font-bold text-[#F8FAFC]">
                      <span>{originName}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#FF6340]" />
                      <span>{destName}</span>
                    </div>
                    {viaNames.length > 0 && (
                      <p className="mt-1 font-mono text-[11px] text-[#9FB3D9]">
                        via {viaNames.join(' · ')}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${MODE_BADGE_STYLES[row.mode]}`}
                  >
                    {modeLabels[row.mode]}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[rgba(159,179,217,0.12)] pt-3 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#9FB3D9]">
                      {t.corridors.columns.transit}
                    </span>
                    <span className="mt-0.5 block font-mono font-semibold tabular-nums text-[#F8FAFC]">
                      {row.transitDaysMin}–{row.transitDaysMax} {t.corridors.daysUnit}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#9FB3D9]">
                      {t.corridors.columns.frequency}
                    </span>
                    <span className="mt-0.5 block text-[#F8FAFC]">
                      {row.frequency[lang]}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleRowToCalculator(row.originId, row.destinationId, row.mode)
                  }
                  className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF6340] px-4 py-2.5 text-xs font-bold text-[#0A1633] transition-colors hover:bg-[#E8502E]"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  <span>{t.corridors.toCalculator}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

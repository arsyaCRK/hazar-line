import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Container,
  Info,
  Package,
  RotateCcw,
  Send,
} from 'lucide-react';
import { DESTINATION_HUBS, DOMESTIC_HUBS, HUB_MAP } from '../../data/hubs';
import { useLanguage } from '../../i18n/LanguageContext';
import { calculateRoute, getAvailableModes } from '../../lib/calculator';
import type {
  CalculatorPreset,
  CargoType,
  HubId,
  TransportMode,
} from '../../types/domain';

interface CalculatorSectionProps {
  preset?: CalculatorPreset;
  presetVersion?: number;
}

const MODE_OPTIONS: ReadonlyArray<TransportMode | 'auto'> = [
  'auto',
  'local',
  'international',
  'maritime',
];

const CARGO_OPTIONS: readonly CargoType[] = [
  'general',
  'container',
  'reefer',
  'oversized',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[+\d\s().-]+$/;

function isValidContact(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (EMAIL_RE.test(value)) return true;
  if (PHONE_CHARS_RE.test(value)) {
    const digits = value.match(/\d/g);
    return (digits?.length ?? 0) >= 7;
  }
  return false;
}

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

function generateRequestId(): string {
  const year = new Date().getFullYear();
  const num = 1000 + Math.floor(Math.random() * 9000);
  return `HL-${year}-${num}`;
}

export function CalculatorSection({
  preset,
  presetVersion = 0,
}: CalculatorSectionProps) {
  const { lang, t } = useLanguage();

  const [originId, setOriginId] = useState<HubId>('ashgabat');
  const [destinationId, setDestinationId] = useState<HubId>('istanbul');
  const [preferredMode, setPreferredMode] = useState<TransportMode | 'auto'>('auto');
  const [cargoType, setCargoType] = useState<CargoType>('container');
  const [weightTons, setWeightTons] = useState<number>(15);
  const [weightInput, setWeightInput] = useState<string>('15');

  // Inquiry form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [contact, setContact] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<{ name?: string; contact?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<{
    id: string;
    routeSummary: string;
  } | null>(null);

  const submitTimerRef = useRef<number | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  // Apply external presets from DirectionsSection or CorridorsSection
  useEffect(() => {
    if (!preset || presetVersion === 0) return;

    const nextOrigin: HubId = preset.originId ?? originId;
    let nextDest: HubId = preset.destinationId ?? destinationId;

    if (nextDest === nextOrigin) {
      const firstValid = DESTINATION_HUBS.find((h) => h.id !== nextOrigin);
      if (firstValid) nextDest = firstValid.id;
    }

    if (preset.preferredMode && preset.preferredMode !== 'auto') {
      const modesForPair = getAvailableModes(nextOrigin, nextDest);
      if (!modesForPair.includes(preset.preferredMode)) {
        if (preset.preferredMode === 'local') {
          nextDest = nextOrigin === 'turkmenbashy' ? 'ashgabat' : 'turkmenbashy';
        } else if (preset.preferredMode === 'international') {
          nextDest = 'tashkent';
        } else if (preset.preferredMode === 'maritime') {
          nextDest = 'istanbul';
        }
      }
    }

    setOriginId(nextOrigin);
    setDestinationId(nextDest);
    if (preset.preferredMode) {
      setPreferredMode(preset.preferredMode);
    }
    setSubmittedRequest(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetVersion]);

  const validDestinations = useMemo(
    () => DESTINATION_HUBS.filter((hub) => hub.id !== originId),
    [originId],
  );

  const availableModes = useMemo(
    () => getAvailableModes(originId, destinationId),
    [originId, destinationId],
  );

  const result = useMemo(
    () =>
      calculateRoute({
        originId,
        destinationId,
        preferredMode,
        cargoType,
        weightTons,
      }),
    [originId, destinationId, preferredMode, cargoType, weightTons],
  );

  const routeChainNames = useMemo(() => {
    const chainIds: HubId[] = [
      result.originId,
      ...result.viaHubIds,
      result.destinationId,
    ];
    return chainIds.map((id) => HUB_MAP[id].name[lang]);
  }, [result, lang]);

  const handleOriginChange = (nextOrigin: HubId) => {
    setOriginId(nextOrigin);
    if (nextOrigin === destinationId) {
      const fallback = DESTINATION_HUBS.find((h) => h.id !== nextOrigin);
      if (fallback) {
        setDestinationId(fallback.id);
      }
    }
    setSubmittedRequest(null);
  };

  const handleDestinationChange = (nextDest: HubId) => {
    setDestinationId(nextDest);
    const nextModes = getAvailableModes(originId, nextDest);
    if (preferredMode !== 'auto' && !nextModes.includes(preferredMode)) {
      setPreferredMode('auto');
    }
    setSubmittedRequest(null);
  };

  const handleWeightTextChange = (raw: string) => {
    setWeightInput(raw);
    const parsed = Number.parseFloat(raw.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(100, Math.max(0.5, parsed));
      setWeightTons(clamped);
    }
  };

  const handleWeightBlur = () => {
    const parsed = Number.parseFloat(weightInput.replace(',', '.'));
    const clamped = Number.isFinite(parsed)
      ? Math.round(Math.min(100, Math.max(0.5, parsed)) * 2) / 2
      : 0.5;
    setWeightTons(clamped);
    setWeightInput(String(clamped));
  };

  const handleWeightSliderChange = (value: number) => {
    setWeightTons(value);
    setWeightInput(String(value));
  };

  const handleOpenInquiry = () => {
    setIsFormOpen(true);
    setSubmittedRequest(null);
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: { name?: string; contact?: string } = {};

    if (name.trim().length < 2) {
      nextErrors.name = t.form.errors.nameRequired;
    }
    if (!isValidContact(contact)) {
      nextErrors.contact = t.form.errors.contactInvalid;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    const routeSummary = `${routeChainNames.join(' → ')} · ${t.modes[result.resolvedMode]} · ${weightTons} ${t.calculator.weightUnit} · ${formatUsd(result.priceUsdMin)} – ${formatUsd(result.priceUsdMax)}`;

    submitTimerRef.current = window.setTimeout(() => {
      setIsSubmitting(false);
      setSubmittedRequest({
        id: generateRequestId(),
        routeSummary,
      });
    }, 350);
  };

  const handleReset = () => {
    setSubmittedRequest(null);
    setIsFormOpen(false);
    setName('');
    setCompany('');
    setContact('');
    setComment('');
    setErrors({});
  };

  const modeButtonLabel = (mode: TransportMode | 'auto') => {
    if (mode === 'auto') return t.modes.auto;
    if (mode === 'local') return t.modes.localShort;
    if (mode === 'international') return t.modes.internationalShort;
    return t.modes.maritimeShort;
  };

  const hasUnavailableModes = availableModes.length < 3;

  return (
    <section
      id="calculator"
      className="bg-[#F7F9FC] py-20 text-[#0A1633] lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C0391B]">
            {t.calculator.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.875rem,3.2vw,3rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0A1633]">
            {t.calculator.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#4A5D7E] sm:text-lg">
            {t.calculator.subtitle}
          </p>
        </div>

        {/* Main Calculator Grid */}
        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Panel: Parameters Form (Light Surface) */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-[#FFFFFF] p-6 shadow-sm sm:p-8 lg:col-span-7">
            {/* Origin & Destination */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="calc-origin"
                  className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                >
                  {t.calculator.originLabel}
                </label>
                <select
                  id="calc-origin"
                  value={originId}
                  onChange={(e) => handleOriginChange(e.target.value as HubId)}
                  className="mt-2 w-full cursor-pointer rounded-xl border border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3.5 text-sm font-semibold text-[#0A1633] transition-colors hover:border-[#9FB3D9]"
                >
                  {DOMESTIC_HUBS.map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.name[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="calc-destination"
                  className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                >
                  {t.calculator.destinationLabel}
                </label>
                <select
                  id="calc-destination"
                  value={destinationId}
                  onChange={(e) =>
                    handleDestinationChange(e.target.value as HubId)
                  }
                  className="mt-2 w-full cursor-pointer rounded-xl border border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3.5 text-sm font-semibold text-[#0A1633] transition-colors hover:border-[#9FB3D9]"
                >
                  {validDestinations.map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode Selector */}
            <div className="mt-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]">
                  {t.calculator.modeLabel}
                </span>
                {preferredMode === 'auto' && (
                  <span className="font-mono text-[11px] text-[#C0391B]">
                    {t.calculator.modeAutoHint}
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MODE_OPTIONS.map((mode) => {
                  const isDisabled =
                    mode !== 'auto' && !availableModes.includes(mode);
                  const isSelected = preferredMode === mode;

                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={isDisabled}
                      aria-pressed={isSelected}
                      onClick={() => setPreferredMode(mode)}
                      className={`rounded-xl border px-3 py-3 text-center font-mono text-xs font-semibold transition-all ${
                        isDisabled
                          ? 'cursor-not-allowed border-[#DCE4F0] bg-[#F7F9FC] text-[#4A5D7E]/45 line-through'
                          : isSelected
                            ? 'cursor-pointer border-[#0A1633] bg-[#0A1633] text-[#F8FAFC] shadow-sm'
                            : 'cursor-pointer border-[#DCE4F0] bg-[#FFFFFF] text-[#0A1633] hover:border-[#0A1633]/40 hover:bg-[#F7F9FC]'
                      }`}
                    >
                      {modeButtonLabel(mode)}
                    </button>
                  );
                })}
              </div>

              {hasUnavailableModes && (
                <p className="mt-2.5 flex items-start gap-1.5 text-xs text-[#4A5D7E]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C0391B]" />
                  <span>{t.calculator.modeUnavailableHint}</span>
                </p>
              )}
            </div>

            {/* Cargo Type Selector */}
            <div className="mt-7">
              <span className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]">
                {t.calculator.cargoTypeLabel}
              </span>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CARGO_OPTIONS.map((type) => {
                  const isSelected = cargoType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setCargoType(type)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all ${
                        isSelected
                          ? 'border-[#FF6340] bg-[#FF6340]/8 text-[#0A1633]'
                          : 'border-[#DCE4F0] bg-[#FFFFFF] text-[#4A5D7E] hover:border-[#9FB3D9] hover:text-[#0A1633]'
                      }`}
                    >
                      <Package
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[#C0391B]' : 'text-[#9FB3D9]'
                        }`}
                      />
                      <span>{t.cargoTypes[type]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weight Input + Range Slider */}
            <div className="mt-7">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="calc-weight-input"
                  className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                >
                  {t.calculator.weightLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="calc-weight-input"
                    type="number"
                    min={0.5}
                    max={100}
                    step={0.5}
                    value={weightInput}
                    onChange={(e) => handleWeightTextChange(e.target.value)}
                    onBlur={handleWeightBlur}
                    className="w-24 rounded-lg border border-[#DCE4F0] bg-[#F7F9FC] px-3 py-1.5 text-right font-mono text-sm font-bold tabular-nums text-[#0A1633]"
                  />
                  <span className="font-mono text-xs font-semibold text-[#4A5D7E]">
                    {t.calculator.weightUnit}
                  </span>
                </div>
              </div>

              <input
                type="range"
                aria-label={t.calculator.weightLabel}
                min={0.5}
                max={100}
                step={0.5}
                value={weightTons}
                onChange={(e) =>
                  handleWeightSliderChange(Number.parseFloat(e.target.value))
                }
                className="mt-3.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#DCE4F0] accent-[#FF6340]"
              />
              <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-[#4A5D7E]">
                <span>0.5 {t.calculator.weightUnit}</span>
                <span>25 {t.calculator.weightUnit}</span>
                <span>50 {t.calculator.weightUnit}</span>
                <span>100 {t.calculator.weightUnit}</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Live Estimate Result (Dark Navy #0A1633) */}
          <div className="rounded-2xl border border-[rgba(159,179,217,0.2)] bg-[#0A1633] p-6 text-[#F8FAFC] shadow-2xl shadow-[#0A1633]/18 sm:p-8 lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(159,179,217,0.16)] pb-4">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FF6340]">
                {t.calculator.resultTitle}
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(159,179,217,0.22)] bg-[#112452] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F8FAFC]">
                <Container className="h-3.5 w-3.5 text-[#FF6340]" />
                {result.equipmentSuggestion}
              </span>
            </div>

            {/* Route Chain */}
            <div className="mt-5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9FB3D9]">
                {t.calculator.routeChainLabel}
              </span>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {routeChainNames.map((hubName, idx) => (
                  <span key={`${hubName}-${idx}`} className="inline-flex items-center gap-1.5">
                    <span
                      className={`rounded-md px-2.5 py-1 font-display text-xs font-bold ${
                        idx === 0 || idx === routeChainNames.length - 1
                          ? 'bg-[#1E3A7A] text-[#F8FAFC]'
                          : 'border border-[rgba(159,179,217,0.22)] bg-[#112452]/70 text-[#9FB3D9]'
                      }`}
                    >
                      {hubName}
                    </span>
                    {idx < routeChainNames.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#FF6340]" />
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Specs Grid */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[rgba(159,179,217,0.16)] py-5">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.calculator.resolvedModeLabel}
                </span>
                <span className="mt-1 block font-display text-sm font-bold text-[#F8FAFC]">
                  {t.modes[result.resolvedMode]}
                </span>
              </div>

              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.calculator.equipmentLabel}
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[#F8FAFC]">
                  {result.equipmentSuggestion}
                </span>
              </div>

              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.calculator.distanceLabel}
                </span>
                <span className="mt-1 block font-mono text-base font-bold tabular-nums text-[#F8FAFC]">
                  {result.distanceKm.toLocaleString('en-US')} {t.calculator.distanceUnit}
                </span>
              </div>

              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                  {t.calculator.transitLabel}
                </span>
                <span className="mt-1 block font-mono text-base font-bold tabular-nums text-[#FF6340]">
                  {result.transitDaysMin}–{result.transitDaysMax} {t.calculator.daysUnit}
                </span>
              </div>
            </div>

            {/* Estimated Freight Price */}
            <div className="mt-6">
              <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[#9FB3D9]">
                {t.calculator.estimateLabel}
              </span>
              <p className="mt-1.5 font-display text-[clamp(2rem,3.2vw,2.75rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-[#F8FAFC]">
                {formatUsd(result.priceUsdMin)} – {formatUsd(result.priceUsdMax)}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#9FB3D9]">
                {t.calculator.disclaimer}
              </p>
            </div>

            {/* Open Inquiry CTA */}
            {!isFormOpen && !submittedRequest && (
              <button
                type="button"
                onClick={handleOpenInquiry}
                className="group mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF6340] px-6 py-4 text-sm font-bold text-[#0A1633] transition-all hover:bg-[#E8502E] active:scale-[0.98]"
              >
                <span>{t.calculator.openInquiryCta}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Demo Inquiry Form / Success Card */}
        {(isFormOpen || submittedRequest) && (
          <div className="mt-8 rounded-2xl border border-[#DCE4F0] bg-[#FFFFFF] p-6 shadow-md sm:p-8">
            {submittedRequest ? (
              <div className="mx-auto max-w-2xl py-4 text-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#0A1633] px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#FF6340]">
                  <CheckCircle2 className="h-4 w-4" />
                  {t.form.success.badge}
                </span>

                <h3 className="mt-4 font-display text-2xl font-bold text-[#0A1633] sm:text-3xl">
                  {t.form.success.title}
                </h3>

                <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE4F0] bg-[#F7F9FC] p-5 text-left sm:grid-cols-2">
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5D7E]">
                      {t.form.success.requestIdLabel}
                    </span>
                    <span className="mt-1 block font-mono text-lg font-bold tabular-nums text-[#0A1633]">
                      {submittedRequest.id}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5D7E]">
                      {t.form.success.routeSummaryLabel}
                    </span>
                    <span className="mt-1 block text-sm font-semibold text-[#0A1633]">
                      {submittedRequest.routeSummary}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#4A5D7E]">
                  {t.form.success.demoNotice}
                </p>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0A1633] px-6 py-3.5 text-sm font-bold text-[#F8FAFC] transition-colors hover:bg-[#172E64]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.form.success.newCalculation}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="flex flex-col justify-between gap-2 border-b border-[#DCE4F0] pb-5 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0A1633] sm:text-2xl">
                      {t.form.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#4A5D7E]">{t.form.subtitle}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#C0391B]">
                    {routeChainNames[0]} → {routeChainNames[routeChainNames.length - 1]} ·{' '}
                    {formatUsd(result.priceUsdMin)}–{formatUsd(result.priceUsdMax)}
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Name */}
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                    >
                      {t.form.nameLabel} *
                    </label>
                    <input
                      ref={nameInputRef}
                      id="inquiry-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) {
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder={t.form.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      className={`mt-2 w-full rounded-xl border bg-[#F7F9FC] px-4 py-3 text-sm text-[#0A1633] placeholder:text-[#4A5D7E]/60 ${
                        errors.name ? 'border-[#C0391B]' : 'border-[#DCE4F0]'
                      }`}
                    />
                    {errors.name && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C0391B]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.name}</span>
                      </p>
                    )}
                  </div>

                  {/* Company */}
                  <div>
                    <label
                      htmlFor="inquiry-company"
                      className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                    >
                      {t.form.companyLabel}
                    </label>
                    <input
                      id="inquiry-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={t.form.companyPlaceholder}
                      className="mt-2 w-full rounded-xl border border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3 text-sm text-[#0A1633] placeholder:text-[#4A5D7E]/60"
                    />
                  </div>

                  {/* Phone or Email */}
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label
                      htmlFor="inquiry-contact"
                      className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                    >
                      {t.form.contactLabel} *
                    </label>
                    <input
                      id="inquiry-contact"
                      type="text"
                      required
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        if (errors.contact) {
                          setErrors((prev) => ({ ...prev, contact: undefined }));
                        }
                      }}
                      placeholder={t.form.contactPlaceholder}
                      aria-invalid={Boolean(errors.contact)}
                      className={`mt-2 w-full rounded-xl border bg-[#F7F9FC] px-4 py-3 text-sm text-[#0A1633] placeholder:text-[#4A5D7E]/60 ${
                        errors.contact ? 'border-[#C0391B]' : 'border-[#DCE4F0]'
                      }`}
                    />
                    {errors.contact && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C0391B]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.contact}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Comment */}
                <div className="mt-5">
                  <label
                    htmlFor="inquiry-comment"
                    className="block font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#4A5D7E]"
                  >
                    {t.form.commentLabel}
                  </label>
                  <textarea
                    id="inquiry-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t.form.commentPlaceholder}
                    className="mt-2 w-full rounded-xl border border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3 text-sm text-[#0A1633] placeholder:text-[#4A5D7E]/60"
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#FF6340] px-7 py-3.5 text-sm font-bold text-[#0A1633] transition-all hover:bg-[#E8502E] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
                  >
                    <Send className="h-4 w-4" />
                    <span>{isSubmitting ? t.form.submitting : t.form.submit}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { WorkflowDiagramSvg } from '../ui/WorkflowDiagramSvg';

type StepIndex = 0 | 1 | 2 | 3;

export function WorkflowSection() {
  const { t } = useLanguage();
  const [activeStep, setActiveStep] = useState<StepIndex>(0);

  const progressPercent = ((activeStep + 1) / 4) * 100;

  return (
    <section
      id="workflow"
      className="bg-[#FFFFFF] py-20 text-[#0A1633] lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C0391B]">
            {t.workflow.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.875rem,3.2vw,3rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0A1633]">
            {t.workflow.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#4A5D7E] sm:text-lg">
            {t.workflow.subtitle}
          </p>
        </div>

        {/* Visual Progress Bar */}
        <div className="mt-10">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F0]">
            <div
              className="h-full rounded-full bg-[#FF6340] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 2-Column Interactive Layout */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: 4 Interactive Steps */}
          <div
            role="group"
            aria-label={t.a11y.workflowStepsLabel}
            className="space-y-3 lg:col-span-6"
          >
            {t.workflow.steps.map((step, index) => {
              const stepIdx = index as StepIndex;
              const isActive = activeStep === stepIdx;
              const isCompleted = index < activeStep;

              return (
                <button
                  key={step.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveStep(stepIdx)}
                  className={`relative flex w-full cursor-pointer items-start gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all sm:p-6 ${
                    isActive
                      ? 'border-[#FF6340] bg-[#F7F9FC] shadow-lg shadow-[#0A1633]/6'
                      : 'border-[#DCE4F0] bg-[#FFFFFF] hover:border-[#9FB3D9] hover:bg-[#F7F9FC]/60'
                  }`}
                >
                  {/* Active Left Accent */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-0 left-0 w-1 transition-colors ${
                      isActive ? 'bg-[#FF6340]' : 'bg-transparent'
                    }`}
                  />

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums transition-colors ${
                      isActive
                        ? 'bg-[#0A1633] text-[#FF6340]'
                        : isCompleted
                          ? 'bg-[#172E64]/10 text-[#0A1633]'
                          : 'bg-[#F7F9FC] text-[#4A5D7E]'
                    }`}
                  >
                    {step.code}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C0391B]">
                        {step.tag}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0A1633] sm:text-xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A5D7E]">
                      {step.description}
                    </p>

                    {isActive && (
                      <div className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-[#DCE4F0] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-medium text-[#0A1633]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C0391B]" />
                        <span>{step.highlight}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Technical Vector Diagram */}
          <div className="lg:sticky lg:top-[88px] lg:col-span-6">
            <WorkflowDiagramSvg
              step={activeStep}
              className="aspect-[640/420] w-full shadow-2xl shadow-[#0A1633]/12"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

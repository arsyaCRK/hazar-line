import type { ReactNode } from 'react';

export type Lang = 'tk' | 'ru' | 'en';

export type TransportMode = 'local' | 'international' | 'maritime';

export type GlobeLayer = 'all' | TransportMode;

export type CargoType = 'general' | 'container' | 'reefer' | 'oversized';

export type HubId =
  | 'ashgabat'
  | 'turkmenbashy'
  | 'mary'
  | 'turkmenabat'
  | 'dashoguz'
  | 'balkanabat'
  | 'baku'
  | 'aktau'
  | 'astrakhan'
  | 'poti'
  | 'bandar_abbas'
  | 'tashkent'
  | 'almaty'
  | 'tehran'
  | 'tbilisi'
  | 'istanbul'
  | 'dubai'
  | 'rotterdam'
  | 'shanghai';

export interface Hub {
  id: HubId;
  name: Record<Lang, string>;
  lat: number;
  lon: number;
  isDomestic: boolean;
  isPrimary?: boolean;
  isTransitOnly?: boolean;
}

export interface RouteLeg {
  from: HubId;
  to: HubId;
  kind: 'sea' | 'land';
}

export interface GlobeRoute {
  id: string;
  mode: TransportMode;
  originId: HubId;
  destinationId: HubId;
  legs: RouteLeg[];
}

export interface CorridorLegSpec {
  viaHubIds: HubId[];
  legs: RouteLeg[];
  distanceKm: number;
  baseDaysMin: number;
  baseDaysMax: number;
}

export interface Corridor {
  destinationId: HubId;
  allowedModes: TransportMode[];
  maritimeCorridor?: CorridorLegSpec;
  internationalCorridor?: CorridorLegSpec;
}

export interface CorridorTableRow {
  id: string;
  originId: HubId;
  destinationId: HubId;
  mode: TransportMode;
  viaHubIds: HubId[];
  transitDaysMin: number;
  transitDaysMax: number;
  frequency: Record<Lang, string>;
}

export interface RouteCalculationInput {
  originId: HubId;
  destinationId: HubId;
  preferredMode: TransportMode | 'auto';
  cargoType: CargoType;
  weightTons: number;
}

export interface RouteCalculationResult {
  originId: HubId;
  destinationId: HubId;
  resolvedMode: TransportMode;
  availableModes: TransportMode[];
  viaHubIds: HubId[];
  distanceKm: number;
  transitDaysMin: number;
  transitDaysMax: number;
  priceUsdMin: number;
  priceUsdMax: number;
  equipmentSuggestion: string;
}

export interface CalculatorPreset {
  originId?: HubId;
  destinationId?: HubId;
  preferredMode?: TransportMode | 'auto';
}

export interface HeroGlobeSceneProps {
  activeLayer: GlobeLayer;
  lang: Lang;
  className?: string;
}

export interface DirectionsStageSceneProps {
  activeMode: TransportMode;
  lang: Lang;
  className?: string;
}

export interface SafeCanvasProps {
  active: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  invalidateKey?: string | number;
  fallback: ReactNode;
  camera?: {
    position: [number, number, number];
    fov: number;
  };
  className?: string;
  children: ReactNode;
}

export interface DirectionMetricItem {
  label: string;
  value: string;
}

export interface DirectionCardTranslation {
  code: string;
  title: string;
  subtitle: string;
  description: string;
  metrics: [DirectionMetricItem, DirectionMetricItem, DirectionMetricItem];
}

export interface KpiTranslation {
  value: string;
  label: string;
}

export interface WorkflowStepTranslation {
  code: string;
  tag: string;
  title: string;
  description: string;
  highlight: string;
}

export interface TranslationSchema {
  meta: {
    title: string;
    description: string;
  };
  nav: {
    directions: string;
    corridors: string;
    workflow: string;
    calculator: string;
    cta: string;
    openMenu: string;
    closeMenu: string;
  };
  modes: {
    all: string;
    auto: string;
    local: string;
    international: string;
    maritime: string;
    localShort: string;
    internationalShort: string;
    maritimeShort: string;
  };
  cargoTypes: {
    general: string;
    container: string;
    reefer: string;
    oversized: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    layerLabel: string;
    hudRoutesLabel: string;
    hudPrimaryHubLabel: string;
    hudPrimaryHubValue: string;
    hudDragHint: string;
  };
  directions: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stageHudLabel: string;
    ctaCalculate: string;
    items: Record<TransportMode, DirectionCardTranslation>;
  };
  corridors: {
    eyebrow: string;
    title: string;
    subtitle: string;
    kpis: [KpiTranslation, KpiTranslation, KpiTranslation, KpiTranslation];
    filterLabel: string;
    columns: {
      route: string;
      mode: string;
      transit: string;
      frequency: string;
      action: string;
    };
    daysUnit: string;
    toCalculator: string;
  };
  workflow: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: [
      WorkflowStepTranslation,
      WorkflowStepTranslation,
      WorkflowStepTranslation,
      WorkflowStepTranslation,
    ];
  };
  calculator: {
    eyebrow: string;
    title: string;
    subtitle: string;
    originLabel: string;
    destinationLabel: string;
    modeLabel: string;
    modeAutoHint: string;
    modeUnavailableHint: string;
    cargoTypeLabel: string;
    weightLabel: string;
    weightUnit: string;
    resultTitle: string;
    routeChainLabel: string;
    resolvedModeLabel: string;
    equipmentLabel: string;
    distanceLabel: string;
    distanceUnit: string;
    transitLabel: string;
    daysUnit: string;
    estimateLabel: string;
    disclaimer: string;
    openInquiryCta: string;
  };
  form: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    companyLabel: string;
    companyPlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    commentLabel: string;
    commentPlaceholder: string;
    submit: string;
    submitting: string;
    errors: {
      nameRequired: string;
      contactInvalid: string;
    };
    success: {
      badge: string;
      title: string;
      requestIdLabel: string;
      routeSummaryLabel: string;
      demoNotice: string;
      newCalculation: string;
    };
  };
  footer: {
    descriptor: string;
    officesTitle: string;
    hqLabel: string;
    hqAddress: string;
    portLabel: string;
    portAddress: string;
    contactsTitle: string;
    dispatchHoursLabel: string;
    dispatchHoursValue: string;
    navigationTitle: string;
    copyright: string;
    demoNotice: string;
  };
  a11y: {
    skipToContent: string;
    langSwitcherLabel: string;
    heroGlobeFallbackLabel: string;
    directionsStageFallbackLabel: string;
    mainNavLabel: string;
    corridorFilterLabel: string;
    workflowStepsLabel: string;
  };
}

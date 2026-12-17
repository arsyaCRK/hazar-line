import { HUB_MAP } from '../data/hubs';
import { EXTERNAL_CORRIDORS, getDomesticDistanceKm } from '../data/routes';
import type {
  CargoType,
  HubId,
  RouteCalculationInput,
  RouteCalculationResult,
  TransportMode,
} from '../types/domain';

const LOCAL_RATE_PER_TON_100KM = 6.5;
const LOCAL_MIN_USD = 280;

const INTL_RATE_PER_TON_100KM = 8.0;
const INTL_MIN_USD = 950;

const MARITIME_RATE_PER_TON_100KM = 4.2;
const MARITIME_MIN_USD = 1200;
const MARITIME_PORT_FEE_USD = 350;

const CARGO_MULTIPLIERS: Record<CargoType, number> = {
  general: 1.0,
  container: 1.08,
  reefer: 1.32,
  oversized: 1.45,
};

function clampWeight(weightTons: number): number {
  if (!Number.isFinite(weightTons)) {
    return 0.5;
  }
  return Math.min(100, Math.max(0.5, weightTons));
}

function getLocalDays(distanceKm: number): [number, number] {
  if (distanceKm <= 400) return [1, 1];
  if (distanceKm <= 700) return [1, 2];
  return [2, 3];
}

function getEquipmentSuggestion(
  cargoType: CargoType,
  mode: TransportMode,
  weightTons: number,
): string {
  switch (cargoType) {
    case 'reefer':
      return '40ft Reefer';
    case 'oversized':
      return 'Lowbed / OOG Flat-Rack';
    case 'container':
      return weightTons >= 12 ? '40ft HC' : '20ft DC';
    case 'general':
      return mode === 'maritime' ? '20ft DC' : '13.6m Tilt';
  }
}

export function getAvailableModes(
  originId: HubId,
  destinationId: HubId,
): TransportMode[] {
  if (originId === destinationId) {
    return [];
  }
  const origin = HUB_MAP[originId];
  const destination = HUB_MAP[destinationId];
  if (!origin || !destination) {
    return [];
  }
  if (origin.isDomestic && destination.isDomestic) {
    return ['local'];
  }
  const corridor = EXTERNAL_CORRIDORS[destinationId];
  if (!corridor) {
    return [];
  }
  return [...corridor.allowedModes];
}

function resolveAutoMode(availableModes: TransportMode[]): TransportMode {
  if (availableModes.includes('local')) {
    return 'local';
  }
  if (availableModes.includes('maritime')) {
    return 'maritime';
  }
  if (availableModes.includes('international')) {
    return 'international';
  }
  throw new Error('No transport modes available for the selected route');
}

export function calculateRoute(
  input: RouteCalculationInput,
): RouteCalculationResult {
  const { originId, destinationId, preferredMode, cargoType } = input;

  if (originId === destinationId) {
    throw new Error('Origin and destination hubs cannot be identical');
  }

  const origin = HUB_MAP[originId];
  const destination = HUB_MAP[destinationId];
  if (!origin || !destination) {
    throw new Error(`Unknown hub in route: ${originId} -> ${destinationId}`);
  }

  const weightTons = clampWeight(input.weightTons);
  const availableModes = getAvailableModes(originId, destinationId);
  if (availableModes.length === 0) {
    throw new Error(
      `No transport corridor available for ${originId} -> ${destinationId}`,
    );
  }

  const resolvedMode: TransportMode =
    preferredMode !== 'auto' && availableModes.includes(preferredMode)
      ? preferredMode
      : resolveAutoMode(availableModes);

  let distanceKm = 0;
  let transitDaysMin = 0;
  let transitDaysMax = 0;
  let baseCost = 0;
  let viaHubIds: HubId[] = [];

  if (resolvedMode === 'local') {
    distanceKm = getDomesticDistanceKm(originId, destinationId);
    const [dMin, dMax] = getLocalDays(distanceKm);
    transitDaysMin = dMin;
    transitDaysMax = dMax;
    baseCost = Math.max(
      LOCAL_MIN_USD,
      weightTons * (distanceKm / 100) * LOCAL_RATE_PER_TON_100KM,
    );
  } else {
    const corridor = EXTERNAL_CORRIDORS[destinationId];
    const spec =
      resolvedMode === 'maritime'
        ? corridor?.maritimeCorridor
        : corridor?.internationalCorridor;

    if (!spec) {
      throw new Error(
        `Missing ${resolvedMode} corridor specification for ${destinationId}`,
      );
    }

    const exitHubId: HubId =
      spec.legs[0]?.from ??
      (resolvedMode === 'maritime' ? 'turkmenbashy' : 'ashgabat');

    const needsPreCarriage = originId !== exitHubId;
    const preCarriageKm = needsPreCarriage
      ? getDomesticDistanceKm(originId, exitHubId)
      : 0;
    const preCarriageCost = needsPreCarriage
      ? Math.max(
          LOCAL_MIN_USD,
          weightTons * (preCarriageKm / 100) * LOCAL_RATE_PER_TON_100KM,
        )
      : 0;

    distanceKm = preCarriageKm + spec.distanceKm;
    transitDaysMin = spec.baseDaysMin + (needsPreCarriage ? 1 : 0);
    transitDaysMax = spec.baseDaysMax + (needsPreCarriage ? 1 : 0);
    viaHubIds = needsPreCarriage
      ? [exitHubId, ...spec.viaHubIds]
      : [...spec.viaHubIds];

    if (resolvedMode === 'maritime') {
      const mainLegCost = Math.max(
        MARITIME_MIN_USD,
        weightTons * (spec.distanceKm / 100) * MARITIME_RATE_PER_TON_100KM,
      );
      baseCost = mainLegCost + preCarriageCost + MARITIME_PORT_FEE_USD;
    } else {
      const mainLegCost = Math.max(
        INTL_MIN_USD,
        weightTons * (spec.distanceKm / 100) * INTL_RATE_PER_TON_100KM,
      );
      baseCost = mainLegCost + preCarriageCost;
    }
  }

  // Cargo type adjustments
  if (cargoType === 'reefer' && resolvedMode !== 'local') {
    transitDaysMin += 1;
    transitDaysMax += 1;
  } else if (cargoType === 'oversized') {
    transitDaysMin += 2;
    transitDaysMax += 2;
  }

  const rawPrice = baseCost * CARGO_MULTIPLIERS[cargoType];
  const priceUsdMin = Math.round((rawPrice * 0.92) / 50) * 50;
  const priceUsdMax = Math.round((rawPrice * 1.12) / 50) * 50;

  return {
    originId,
    destinationId,
    resolvedMode,
    availableModes,
    viaHubIds,
    distanceKm,
    transitDaysMin,
    transitDaysMax,
    priceUsdMin,
    priceUsdMax,
    equipmentSuggestion: getEquipmentSuggestion(
      cargoType,
      resolvedMode,
      weightTons,
    ),
  };
}

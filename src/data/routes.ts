import type {
  Corridor,
  CorridorTableRow,
  GlobeRoute,
  HubId,
} from '../types/domain';

export const DOMESTIC_DISTANCES_KM: Readonly<Record<string, number>> = {
  'ashgabat-turkmenbashy': 580,
  'ashgabat-mary': 350,
  'ashgabat-turkmenabat': 590,
  'ashgabat-dashoguz': 540,
  'ashgabat-balkanabat': 440,
  'turkmenbashy-balkanabat': 140,
  'turkmenbashy-mary': 930,
  'turkmenbashy-turkmenabat': 1170,
  'turkmenbashy-dashoguz': 1050,
  'mary-turkmenabat': 240,
  'mary-dashoguz': 880,
  'mary-balkanabat': 790,
  'turkmenabat-dashoguz': 640,
  'turkmenabat-balkanabat': 1030,
  'dashoguz-balkanabat': 920,
};

export function getDomesticDistanceKm(a: HubId, b: HubId): number {
  if (a === b) return 0;
  const direct = DOMESTIC_DISTANCES_KM[`${a}-${b}`];
  if (direct !== undefined) return direct;
  const reverse = DOMESTIC_DISTANCES_KM[`${b}-${a}`];
  if (reverse !== undefined) return reverse;
  throw new Error(`Domestic distance not defined for pair: ${a} -> ${b}`);
}

export const EXTERNAL_CORRIDORS: Readonly<Record<string, Corridor>> = {
  baku: {
    destinationId: 'baku',
    allowedModes: ['maritime'],
    maritimeCorridor: {
      viaHubIds: [],
      legs: [{ from: 'turkmenbashy', to: 'baku', kind: 'sea' }],
      distanceKm: 310,
      baseDaysMin: 1,
      baseDaysMax: 2,
    },
  },
  aktau: {
    destinationId: 'aktau',
    allowedModes: ['maritime'],
    maritimeCorridor: {
      viaHubIds: [],
      legs: [{ from: 'turkmenbashy', to: 'aktau', kind: 'sea' }],
      distanceKm: 460,
      baseDaysMin: 2,
      baseDaysMax: 3,
    },
  },
  astrakhan: {
    destinationId: 'astrakhan',
    allowedModes: ['maritime'],
    maritimeCorridor: {
      viaHubIds: [],
      legs: [{ from: 'turkmenbashy', to: 'astrakhan', kind: 'sea' }],
      distanceKm: 760,
      baseDaysMin: 3,
      baseDaysMax: 4,
    },
  },
  tashkent: {
    destinationId: 'tashkent',
    allowedModes: ['international'],
    internationalCorridor: {
      viaHubIds: [],
      legs: [{ from: 'ashgabat', to: 'tashkent', kind: 'land' }],
      distanceKm: 1280,
      baseDaysMin: 3,
      baseDaysMax: 5,
    },
  },
  almaty: {
    destinationId: 'almaty',
    allowedModes: ['international'],
    internationalCorridor: {
      viaHubIds: ['tashkent'],
      legs: [
        { from: 'ashgabat', to: 'tashkent', kind: 'land' },
        { from: 'tashkent', to: 'almaty', kind: 'land' },
      ],
      distanceKm: 2100,
      baseDaysMin: 5,
      baseDaysMax: 7,
    },
  },
  tehran: {
    destinationId: 'tehran',
    allowedModes: ['international'],
    internationalCorridor: {
      viaHubIds: [],
      legs: [{ from: 'ashgabat', to: 'tehran', kind: 'land' }],
      distanceKm: 1020,
      baseDaysMin: 3,
      baseDaysMax: 4,
    },
  },
  tbilisi: {
    destinationId: 'tbilisi',
    allowedModes: ['international', 'maritime'],
    maritimeCorridor: {
      viaHubIds: ['baku'],
      legs: [
        { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
        { from: 'baku', to: 'tbilisi', kind: 'land' },
      ],
      distanceKm: 1150,
      baseDaysMin: 4,
      baseDaysMax: 6,
    },
    internationalCorridor: {
      viaHubIds: ['baku'],
      legs: [
        { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
        { from: 'baku', to: 'tbilisi', kind: 'land' },
      ],
      distanceKm: 1150,
      baseDaysMin: 4,
      baseDaysMax: 6,
    },
  },
  istanbul: {
    destinationId: 'istanbul',
    allowedModes: ['maritime', 'international'],
    maritimeCorridor: {
      viaHubIds: ['baku', 'poti'],
      legs: [
        { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
        { from: 'baku', to: 'poti', kind: 'land' },
        { from: 'poti', to: 'istanbul', kind: 'sea' },
      ],
      distanceKm: 2450,
      baseDaysMin: 6,
      baseDaysMax: 9,
    },
    internationalCorridor: {
      viaHubIds: ['tehran'],
      legs: [
        { from: 'ashgabat', to: 'tehran', kind: 'land' },
        { from: 'tehran', to: 'istanbul', kind: 'land' },
      ],
      distanceKm: 3350,
      baseDaysMin: 8,
      baseDaysMax: 11,
    },
  },
  dubai: {
    destinationId: 'dubai',
    allowedModes: ['maritime', 'international'],
    maritimeCorridor: {
      viaHubIds: ['bandar_abbas'],
      legs: [
        { from: 'turkmenbashy', to: 'bandar_abbas', kind: 'land' },
        { from: 'bandar_abbas', to: 'dubai', kind: 'sea' },
      ],
      distanceKm: 2150,
      baseDaysMin: 6,
      baseDaysMax: 8,
    },
    internationalCorridor: {
      viaHubIds: ['bandar_abbas'],
      legs: [
        { from: 'ashgabat', to: 'bandar_abbas', kind: 'land' },
        { from: 'bandar_abbas', to: 'dubai', kind: 'sea' },
      ],
      distanceKm: 2350,
      baseDaysMin: 7,
      baseDaysMax: 10,
    },
  },
  rotterdam: {
    destinationId: 'rotterdam',
    allowedModes: ['maritime'],
    maritimeCorridor: {
      viaHubIds: ['baku', 'poti', 'istanbul'],
      legs: [
        { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
        { from: 'baku', to: 'poti', kind: 'land' },
        { from: 'poti', to: 'istanbul', kind: 'sea' },
        { from: 'istanbul', to: 'rotterdam', kind: 'sea' },
      ],
      distanceKm: 5400,
      baseDaysMin: 14,
      baseDaysMax: 18,
    },
  },
  shanghai: {
    destinationId: 'shanghai',
    allowedModes: ['maritime'],
    maritimeCorridor: {
      viaHubIds: ['bandar_abbas', 'dubai'],
      legs: [
        { from: 'turkmenbashy', to: 'bandar_abbas', kind: 'land' },
        { from: 'bandar_abbas', to: 'dubai', kind: 'sea' },
        { from: 'dubai', to: 'shanghai', kind: 'sea' },
      ],
      distanceKm: 7800,
      baseDaysMin: 18,
      baseDaysMax: 24,
    },
  },
};

export const GLOBE_ROUTES: readonly GlobeRoute[] = [
  // Local (5 routes, all land)
  {
    id: 'local-ashgabat-turkmenbashy',
    mode: 'local',
    originId: 'ashgabat',
    destinationId: 'turkmenbashy',
    legs: [{ from: 'ashgabat', to: 'turkmenbashy', kind: 'land' }],
  },
  {
    id: 'local-ashgabat-mary',
    mode: 'local',
    originId: 'ashgabat',
    destinationId: 'mary',
    legs: [{ from: 'ashgabat', to: 'mary', kind: 'land' }],
  },
  {
    id: 'local-ashgabat-turkmenabat',
    mode: 'local',
    originId: 'ashgabat',
    destinationId: 'turkmenabat',
    legs: [{ from: 'ashgabat', to: 'turkmenabat', kind: 'land' }],
  },
  {
    id: 'local-ashgabat-dashoguz',
    mode: 'local',
    originId: 'ashgabat',
    destinationId: 'dashoguz',
    legs: [{ from: 'ashgabat', to: 'dashoguz', kind: 'land' }],
  },
  {
    id: 'local-turkmenbashy-balkanabat',
    mode: 'local',
    originId: 'turkmenbashy',
    destinationId: 'balkanabat',
    legs: [{ from: 'turkmenbashy', to: 'balkanabat', kind: 'land' }],
  },

  // International (6 routes)
  {
    id: 'intl-ashgabat-tashkent',
    mode: 'international',
    originId: 'ashgabat',
    destinationId: 'tashkent',
    legs: [{ from: 'ashgabat', to: 'tashkent', kind: 'land' }],
  },
  {
    id: 'intl-ashgabat-almaty',
    mode: 'international',
    originId: 'ashgabat',
    destinationId: 'almaty',
    legs: [
      { from: 'ashgabat', to: 'tashkent', kind: 'land' },
      { from: 'tashkent', to: 'almaty', kind: 'land' },
    ],
  },
  {
    id: 'intl-ashgabat-tehran',
    mode: 'international',
    originId: 'ashgabat',
    destinationId: 'tehran',
    legs: [{ from: 'ashgabat', to: 'tehran', kind: 'land' }],
  },
  {
    id: 'intl-turkmenbashy-tbilisi',
    mode: 'international',
    originId: 'turkmenbashy',
    destinationId: 'tbilisi',
    legs: [
      { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
      { from: 'baku', to: 'tbilisi', kind: 'land' },
    ],
  },
  {
    id: 'intl-ashgabat-istanbul',
    mode: 'international',
    originId: 'ashgabat',
    destinationId: 'istanbul',
    legs: [
      { from: 'ashgabat', to: 'tehran', kind: 'land' },
      { from: 'tehran', to: 'istanbul', kind: 'land' },
    ],
  },
  {
    id: 'intl-ashgabat-dubai',
    mode: 'international',
    originId: 'ashgabat',
    destinationId: 'dubai',
    legs: [
      { from: 'ashgabat', to: 'bandar_abbas', kind: 'land' },
      { from: 'bandar_abbas', to: 'dubai', kind: 'sea' },
    ],
  },

  // Maritime (5 routes: 3 Caspian feeders + Middle Corridor to Europe + Southern/Asian corridor)
  {
    id: 'sea-turkmenbashy-baku',
    mode: 'maritime',
    originId: 'turkmenbashy',
    destinationId: 'baku',
    legs: [{ from: 'turkmenbashy', to: 'baku', kind: 'sea' }],
  },
  {
    id: 'sea-turkmenbashy-aktau',
    mode: 'maritime',
    originId: 'turkmenbashy',
    destinationId: 'aktau',
    legs: [{ from: 'turkmenbashy', to: 'aktau', kind: 'sea' }],
  },
  {
    id: 'sea-turkmenbashy-astrakhan',
    mode: 'maritime',
    originId: 'turkmenbashy',
    destinationId: 'astrakhan',
    legs: [{ from: 'turkmenbashy', to: 'astrakhan', kind: 'sea' }],
  },
  {
    id: 'sea-turkmenbashy-rotterdam',
    mode: 'maritime',
    originId: 'turkmenbashy',
    destinationId: 'rotterdam',
    legs: [
      { from: 'turkmenbashy', to: 'baku', kind: 'sea' },
      { from: 'baku', to: 'poti', kind: 'land' },
      { from: 'poti', to: 'istanbul', kind: 'sea' },
      { from: 'istanbul', to: 'rotterdam', kind: 'sea' },
    ],
  },
  {
    id: 'sea-turkmenbashy-shanghai',
    mode: 'maritime',
    originId: 'turkmenbashy',
    destinationId: 'shanghai',
    legs: [
      { from: 'turkmenbashy', to: 'bandar_abbas', kind: 'land' },
      { from: 'bandar_abbas', to: 'dubai', kind: 'sea' },
      { from: 'dubai', to: 'shanghai', kind: 'sea' },
    ],
  },
] as const;

export const CORRIDOR_TABLE_ROWS: readonly CorridorTableRow[] = [
  {
    id: 'row-turkmenbashy-baku',
    originId: 'turkmenbashy',
    destinationId: 'baku',
    mode: 'maritime',
    viaHubIds: [],
    transitDaysMin: 1,
    transitDaysMax: 2,
    frequency: {
      tk: 'Hepdede 4 gezek',
      ru: '4 раза в неделю',
      en: '4× weekly',
    },
  },
  {
    id: 'row-turkmenbashy-aktau',
    originId: 'turkmenbashy',
    destinationId: 'aktau',
    mode: 'maritime',
    viaHubIds: [],
    transitDaysMin: 2,
    transitDaysMax: 3,
    frequency: {
      tk: 'Hepdede 3 gezek',
      ru: '3 раза в неделю',
      en: '3× weekly',
    },
  },
  {
    id: 'row-ashgabat-istanbul-sea',
    originId: 'ashgabat',
    destinationId: 'istanbul',
    mode: 'maritime',
    viaHubIds: ['turkmenbashy', 'baku', 'poti'],
    transitDaysMin: 7,
    transitDaysMax: 10,
    frequency: {
      tk: 'Hepdede 2 gezek',
      ru: '2 раза в неделю',
      en: '2× weekly',
    },
  },
  {
    id: 'row-turkmenbashy-rotterdam',
    originId: 'turkmenbashy',
    destinationId: 'rotterdam',
    mode: 'maritime',
    viaHubIds: ['baku', 'poti', 'istanbul'],
    transitDaysMin: 14,
    transitDaysMax: 18,
    frequency: {
      tk: 'Hepdelik',
      ru: 'Еженедельно',
      en: 'Weekly',
    },
  },
  {
    id: 'row-turkmenbashy-shanghai',
    originId: 'turkmenbashy',
    destinationId: 'shanghai',
    mode: 'maritime',
    viaHubIds: ['bandar_abbas', 'dubai'],
    transitDaysMin: 18,
    transitDaysMax: 24,
    frequency: {
      tk: 'Hepdelik',
      ru: 'Еженедельно',
      en: 'Weekly',
    },
  },
  {
    id: 'row-ashgabat-tashkent',
    originId: 'ashgabat',
    destinationId: 'tashkent',
    mode: 'international',
    viaHubIds: [],
    transitDaysMin: 3,
    transitDaysMax: 5,
    frequency: {
      tk: 'Her gün',
      ru: 'Ежедневно',
      en: 'Daily',
    },
  },
  {
    id: 'row-ashgabat-almaty',
    originId: 'ashgabat',
    destinationId: 'almaty',
    mode: 'international',
    viaHubIds: ['tashkent'],
    transitDaysMin: 5,
    transitDaysMax: 7,
    frequency: {
      tk: 'Hepdede 4 gezek',
      ru: '4 раза в неделю',
      en: '4× weekly',
    },
  },
  {
    id: 'row-ashgabat-tehran',
    originId: 'ashgabat',
    destinationId: 'tehran',
    mode: 'international',
    viaHubIds: [],
    transitDaysMin: 3,
    transitDaysMax: 4,
    frequency: {
      tk: 'Her gün',
      ru: 'Ежедневно',
      en: 'Daily',
    },
  },
  {
    id: 'row-ashgabat-dubai',
    originId: 'ashgabat',
    destinationId: 'dubai',
    mode: 'international',
    viaHubIds: ['bandar_abbas'],
    transitDaysMin: 7,
    transitDaysMax: 10,
    frequency: {
      tk: 'Hepdede 2 gezek',
      ru: '2 раза в неделю',
      en: '2× weekly',
    },
  },
  {
    id: 'row-ashgabat-turkmenbashy',
    originId: 'ashgabat',
    destinationId: 'turkmenbashy',
    mode: 'local',
    viaHubIds: [],
    transitDaysMin: 1,
    transitDaysMax: 2,
    frequency: {
      tk: 'Her gün',
      ru: 'Ежедневно',
      en: 'Daily',
    },
  },
  {
    id: 'row-ashgabat-mary',
    originId: 'ashgabat',
    destinationId: 'mary',
    mode: 'local',
    viaHubIds: [],
    transitDaysMin: 1,
    transitDaysMax: 1,
    frequency: {
      tk: 'Her gün',
      ru: 'Ежедневно',
      en: 'Daily',
    },
  },
  {
    id: 'row-ashgabat-dashoguz',
    originId: 'ashgabat',
    destinationId: 'dashoguz',
    mode: 'local',
    viaHubIds: [],
    transitDaysMin: 1,
    transitDaysMax: 2,
    frequency: {
      tk: 'Her gün',
      ru: 'Ежедневно',
      en: 'Daily',
    },
  },
] as const;

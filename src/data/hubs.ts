import type { Hub, HubId } from '../types/domain';

export const HUBS: readonly Hub[] = [
  // Domestic Turkmenistan hubs
  {
    id: 'ashgabat',
    name: { tk: 'Aşgabat', ru: 'Ашхабад', en: 'Ashgabat' },
    lat: 37.9601,
    lon: 58.3261,
    isDomestic: true,
    isPrimary: true,
  },
  {
    id: 'turkmenbashy',
    name: { tk: 'Türkmenbaşy', ru: 'Туркменбаши', en: 'Turkmenbashi' },
    lat: 40.0221,
    lon: 52.9552,
    isDomestic: true,
    isPrimary: true,
  },
  {
    id: 'mary',
    name: { tk: 'Mary', ru: 'Мары', en: 'Mary' },
    lat: 37.5938,
    lon: 61.8303,
    isDomestic: true,
  },
  {
    id: 'turkmenabat',
    name: { tk: 'Türkmenabat', ru: 'Туркменабат', en: 'Turkmenabat' },
    lat: 39.0733,
    lon: 63.5786,
    isDomestic: true,
  },
  {
    id: 'dashoguz',
    name: { tk: 'Daşoguz', ru: 'Дашогуз', en: 'Dashoguz' },
    lat: 41.8363,
    lon: 59.9666,
    isDomestic: true,
  },
  {
    id: 'balkanabat',
    name: { tk: 'Balkanabat', ru: 'Балканабат', en: 'Balkanabat' },
    lat: 39.5108,
    lon: 54.3671,
    isDomestic: true,
  },

  // External & transit hubs
  {
    id: 'baku',
    name: { tk: 'Baku (Alat)', ru: 'Баку (Алят)', en: 'Baku (Alat)' },
    lat: 40.008,
    lon: 49.406,
    isDomestic: false,
  },
  {
    id: 'aktau',
    name: { tk: 'Aktau', ru: 'Актау', en: 'Aktau' },
    lat: 43.6532,
    lon: 51.1975,
    isDomestic: false,
  },
  {
    id: 'astrakhan',
    name: { tk: 'Astrahan (Olýa)', ru: 'Астрахань (Оля)', en: 'Astrakhan (Olya)' },
    lat: 45.792,
    lon: 47.535,
    isDomestic: false,
  },
  {
    id: 'poti',
    name: { tk: 'Poti', ru: 'Поти', en: 'Poti' },
    lat: 42.1462,
    lon: 41.6719,
    isDomestic: false,
    isTransitOnly: true,
  },
  {
    id: 'bandar_abbas',
    name: { tk: 'Bender-Abbas', ru: 'Бендер-Аббас', en: 'Bandar Abbas' },
    lat: 27.1832,
    lon: 56.2666,
    isDomestic: false,
    isTransitOnly: true,
  },
  {
    id: 'tashkent',
    name: { tk: 'Daşkent', ru: 'Ташкент', en: 'Tashkent' },
    lat: 41.2995,
    lon: 69.2401,
    isDomestic: false,
  },
  {
    id: 'almaty',
    name: { tk: 'Almaty', ru: 'Алматы', en: 'Almaty' },
    lat: 43.2389,
    lon: 76.8897,
    isDomestic: false,
  },
  {
    id: 'tehran',
    name: { tk: 'Tähran', ru: 'Тегеран', en: 'Tehran' },
    lat: 35.6892,
    lon: 51.389,
    isDomestic: false,
  },
  {
    id: 'tbilisi',
    name: { tk: 'Tbilisi', ru: 'Тбилиси', en: 'Tbilisi' },
    lat: 41.7151,
    lon: 44.8271,
    isDomestic: false,
  },
  {
    id: 'istanbul',
    name: { tk: 'Stambul', ru: 'Стамбул', en: 'Istanbul' },
    lat: 40.97,
    lon: 28.69,
    isDomestic: false,
  },
  {
    id: 'dubai',
    name: { tk: 'Dubaý (Jebel Ali)', ru: 'Дубай (Джебель-Али)', en: 'Dubai (Jebel Ali)' },
    lat: 24.9857,
    lon: 55.0273,
    isDomestic: false,
  },
  {
    id: 'rotterdam',
    name: { tk: 'Rotterdam', ru: 'Роттердам', en: 'Rotterdam' },
    lat: 51.9244,
    lon: 4.4777,
    isDomestic: false,
  },
  {
    id: 'shanghai',
    name: { tk: 'Şanhaý', ru: 'Шанхай', en: 'Shanghai' },
    lat: 31.2304,
    lon: 121.4737,
    isDomestic: false,
  },
] as const;

export const HUB_MAP: Record<HubId, Hub> = HUBS.reduce(
  (acc, hub) => {
    acc[hub.id] = hub;
    return acc;
  },
  {} as Record<HubId, Hub>,
);

export const DOMESTIC_HUBS: readonly Hub[] = HUBS.filter((hub) => hub.isDomestic);

export const DESTINATION_HUBS: readonly Hub[] = HUBS.filter(
  (hub) => !hub.isTransitOnly,
);

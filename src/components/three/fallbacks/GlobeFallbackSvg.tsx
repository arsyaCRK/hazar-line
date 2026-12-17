import { useMemo } from 'react';
import type { GlobeLayer, HubId, Lang } from '../../../types/domain';
import { HUB_MAP } from '../../../data/hubs';
import { GLOBE_ROUTES } from '../../../data/routes';

/*
 * Branded 2D schematic of the Caspian hub, used when WebGL is unavailable,
 * the GL context is lost, or while the 3D chunk is still loading.
 *
 * Projection: azimuthal (great-circle distance + bearing) centred on the
 * Caspian, with a power-law radial compression so the Caspian / Turkmenistan
 * stay large while Rotterdam and Shanghai still fit on the outer ring.
 */

const VB_W = 800;
const VB_H = 600;
const CX = 400;
const CY = 300;
const CENTER = { lat: 40.6, lon: 54.0 };
/** px per degree inside the undistorted core (Caspian + Turkmenistan). */
const CORE_SCALE = 17;
const CORE_DEG = 10;
/** Compression of the outer ring so Rotterdam / Shanghai still fit. */
const OUTER_SCALE = 7.2;
const OUTER_POWER = 0.7;
const DEG = Math.PI / 180;

function project(lat: number, lon: number): [number, number] {
  const p1 = CENTER.lat * DEG;
  const p2 = lat * DEG;
  const dl = (lon - CENTER.lon) * DEG;
  const cosC = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl);
  const c = Math.acos(Math.min(1, Math.max(-1, cosC))) / DEG; // degrees
  const bearing = Math.atan2(
    Math.sin(dl) * Math.cos(p2),
    Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl),
  );
  const r = radiusForDeg(c);
  return [CX + Math.sin(bearing) * r, CY - Math.cos(bearing) * r];
}

/** Azimuthal-equidistant core (true shapes) + power-compressed outer ring. */
function radiusForDeg(deg: number): number {
  if (deg <= CORE_DEG) return CORE_SCALE * deg;
  return CORE_SCALE * CORE_DEG + OUTER_SCALE * Math.pow(deg - CORE_DEG, OUTER_POWER);
}

/** Approximate Caspian Sea coastline (lat, lon), clockwise from the Volga delta. */
const CASPIAN_COAST: Array<[number, number]> = [
  [45.8, 47.6], [46.4, 48.9], [46.9, 50.3], [47.05, 51.6], [46.7, 53.0], [45.6, 53.1],
  [45.2, 52.4], [44.6, 51.3], [44.5, 50.3], [43.65, 51.2], [42.9, 52.1], [42.3, 52.6],
  [41.6, 52.8], [40.9, 52.9], [40.0, 53.0], [39.4, 53.1], [38.6, 53.7], [37.5, 53.95],
  [36.9, 54.0], [36.75, 52.6], [36.95, 50.6], [37.45, 49.3], [38.4, 48.9], [39.3, 49.35],
  [40.1, 49.6], [40.45, 50.3], [40.9, 49.4], [41.9, 48.6], [43.0, 47.5], [44.0, 47.35],
  [44.8, 46.8], [45.5, 47.0],
];

const PRIMARY: ReadonlySet<HubId> = new Set<HubId>(['turkmenbashy', 'ashgabat']);
const CASPIAN_CENTROID_XY = project(42.0, 50.6);

/** Label placement tweaks to avoid collisions in the dense Caspian cluster. */
const LABEL_SIDE: Partial<Record<HubId, 'left' | 'right' | 'top' | 'bottom'>> = {
  turkmenbashy: 'top',
  balkanabat: 'bottom',
  baku: 'left',
  aktau: 'right',
  astrakhan: 'left',
  ashgabat: 'bottom',
  mary: 'right',
  turkmenabat: 'right',
  dashoguz: 'top',
  tehran: 'left',
  tbilisi: 'top',
  poti: 'bottom',
  bandar_abbas: 'right',
  dubai: 'left',
  tashkent: 'top',
  almaty: 'top',
  istanbul: 'left',
  rotterdam: 'right',
  shanghai: 'left',
};

export interface GlobeFallbackSvgProps {
  activeLayer: GlobeLayer;
  lang: Lang;
  className?: string;
}

export function GlobeFallbackSvg({ activeLayer, lang, className }: GlobeFallbackSvgProps): JSX.Element {
  const { legs, hubs } = useMemo(() => {
    const seen = new Set<string>();
    const legList: Array<{
      key: string;
      d: string;
      kind: 'sea' | 'land';
      active: boolean;
    }> = [];
    const hubState = new Map<HubId, boolean>();

    for (const route of GLOBE_ROUTES) {
      const isActive = activeLayer === 'all' || route.mode === activeLayer;
      for (const leg of route.legs) {
        const key = `${leg.from}-${leg.to}-${leg.kind}-${isActive ? 1 : 0}`;
        hubState.set(leg.from, (hubState.get(leg.from) ?? false) || isActive);
        hubState.set(leg.to, (hubState.get(leg.to) ?? false) || isActive);
        if (seen.has(key)) continue;
        seen.add(key);
        const a = HUB_MAP[leg.from];
        const b = HUB_MAP[leg.to];
        if (!a || !b) continue;
        const [x1, y1] = project(a.lat, a.lon);
        const [x2, y2] = project(b.lat, b.lon);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const bend = Math.min(60, len * 0.18);
        // Bow arcs "upwards" (towards the north of the chart) for a globe-like feel.
        const nx = -dy / len;
        const ny = dx / len;
        // Caspian feeders bow towards the sea's centroid (stay over water);
        // everything else bows "north" for a globe-like feel.
        const [ccx, ccy] = CASPIAN_CENTROID_XY;
        const inCaspian =
          leg.kind === 'sea' &&
          Math.hypot(x1 - ccx, y1 - ccy) < 130 &&
          Math.hypot(x2 - ccx, y2 - ccy) < 130;
        const sign = inCaspian
          ? nx * (ccx - mx) + ny * (ccy - my) >= 0
            ? 1
            : -1
          : ny > 0
            ? -1
            : 1;
        const bendK = inCaspian ? 0.32 : 1;
        const qx = mx + nx * bend * bendK * sign;
        const qy = my + ny * bend * bendK * sign;
        legList.push({
          key,
          d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
          kind: leg.kind,
          active: isActive,
        });
      }
    }

    // Draw inactive first so active arcs sit on top.
    legList.sort((l1, l2) => Number(l1.active) - Number(l2.active));

    const hubList = Array.from(hubState.entries())
      .map(([id, active]) => {
        const hub = HUB_MAP[id];
        const [x, y] = project(hub.lat, hub.lon);
        return { id, x, y, active, name: hub.name[lang] };
      })
      .sort((h1, h2) => Number(h1.active) - Number(h2.active));

    return { legs: legList, hubs: hubList };
  }, [activeLayer, lang]);

  const coastPath = useMemo(
    () =>
      CASPIAN_COAST.map(([lat, lon], i) => {
        const [x, y] = project(lat, lon);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(' ') + ' Z',
    [],
  );

  const rings = [4, 10, 25, 45, 65];
  const spokes = Array.from({ length: 12 }, (_, i) => i * 30);
  const maxR = radiusForDeg(68);

  return (
    <div
      className={['pointer-events-none relative h-full w-full overflow-hidden bg-[#0A1633] lg:pl-[38%]', className]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="presentation"
      >
        <defs>
          <radialGradient id="hl-fb-bg" cx={CX / VB_W} cy={CY / VB_H} r="0.75">
            <stop offset="0" stopColor="#172E64" />
            <stop offset="0.55" stopColor="#0F2148" />
            <stop offset="1" stopColor="#0A1633" />
          </radialGradient>
          <radialGradient id="hl-fb-core" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FF6340" stopOpacity="0.22" />
            <stop offset="1" stopColor="#FF6340" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hl-fb-sea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1E3A7A" />
            <stop offset="1" stopColor="#14295A" />
          </linearGradient>
        </defs>

        <rect width={VB_W} height={VB_H} fill="url(#hl-fb-bg)" />

        {/* Radial meridian grid */}
        <g stroke="#9FB3D9" strokeOpacity="0.12" fill="none">
          {rings.map((deg) => (
            <circle key={deg} cx={CX} cy={CY} r={radiusForDeg(deg)} strokeDasharray={deg > 20 ? '2 6' : undefined} />
          ))}
          {spokes.map((a) => (
            <line
              key={a}
              x1={CX}
              y1={CY}
              x2={CX + Math.sin(a * DEG) * maxR}
              y2={CY - Math.cos(a * DEG) * maxR}
              strokeOpacity="0.07"
            />
          ))}
        </g>

        <circle cx={CX} cy={CY} r={radiusForDeg(9)} fill="url(#hl-fb-core)" />

        {/* Caspian silhouette */}
        <path d={coastPath} fill="url(#hl-fb-sea)" stroke="#6BA3FF" strokeOpacity="0.45" strokeWidth="1" />

        {/* Route legs */}
        <g fill="none" strokeLinecap="round">
          {legs.map((leg) => (
            <path
              key={leg.key}
              d={leg.d}
              stroke={leg.kind === 'sea' ? '#FF6340' : '#6BA3FF'}
              strokeWidth={leg.active ? (leg.kind === 'sea' ? 2 : 1.6) : 1}
              strokeDasharray={leg.kind === 'land' ? '5 5' : undefined}
              strokeOpacity={leg.active ? 0.95 : 0.12}
              style={{ transition: 'stroke-opacity 400ms ease' }}
            />
          ))}
        </g>

        {/* Hubs + labels */}
        <g>
          {hubs.map((h) => {
            const primary = PRIMARY.has(h.id);
            const side = LABEL_SIDE[h.id] ?? 'right';
            const lx = side === 'left' ? h.x - 10 : side === 'right' ? h.x + 10 : h.x;
            const ly = side === 'top' ? h.y - 11 : side === 'bottom' ? h.y + 18 : h.y + 4;
            const anchor = side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle';
            return (
              <g key={h.id} opacity={h.active ? 1 : 0.28} style={{ transition: 'opacity 400ms ease' }}>
                {primary && (
                  <circle
                    cx={h.x}
                    cy={h.y}
                    r={7}
                    fill="none"
                    stroke="#FF6340"
                    strokeWidth="1.5"
                    className="motion-safe:animate-ping"
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  />
                )}
                {!primary && (
                  <circle cx={h.x} cy={h.y} r={5} fill="none" stroke="#FF6340" strokeOpacity="0.8" strokeWidth="1" />
                )}
                <circle cx={h.x} cy={h.y} r={primary ? 4.5 : 2.6} fill={primary ? '#FF6340' : '#FFFFFF'} />
                {h.active && (
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={anchor}
                    fill={primary ? '#FFFFFF' : '#C9D6EE'}
                    fontSize={primary ? 13 : 11}
                    fontWeight={primary ? 700 : 500}
                    fontFamily="'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace"
                    style={{ letterSpacing: '0.04em', paintOrder: 'stroke' }}
                    stroke="#0A1633"
                    strokeWidth="3"
                    strokeOpacity="0.85"
                  >
                    {h.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

export default GlobeFallbackSvg;

import type { Lang, TransportMode } from '../../../types/domain';

export interface DirectionFallbackSvgProps {
  activeMode: TransportMode;
  lang: Lang;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Isometric helpers                                                   */
/* ------------------------------------------------------------------ */

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

type Vec3 = [number, number, number];

interface Projector {
  (p: Vec3): [number, number];
}

function makeProjector(scale: number, ox: number, oy: number): Projector {
  return ([x, y, z]) => [ox + (x - z) * COS30 * scale, oy + (x + z) * SIN30 * scale - y * scale];
}

function pts(project: Projector, list: Vec3[]): string {
  return list
    .map((p) => {
      const [sx, sy] = project(p);
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(' ');
}

interface IsoBoxProps {
  project: Projector;
  at: Vec3;
  size: Vec3;
  top: string;
  right: string;
  front: string;
  stroke?: string;
  strokeWidth?: number;
}

/** Axis-aligned box; renders the three faces visible from (+x, +y, +z). */
function IsoBox({ project, at, size, top, right, front, stroke = '#0A1633', strokeWidth = 0.8 }: IsoBoxProps) {
  const [x, y, z] = at;
  const [w, h, d] = size;
  const common = { stroke, strokeWidth, strokeLinejoin: 'round' as const };
  return (
    <g>
      <polygon
        points={pts(project, [
          [x, y + h, z],
          [x + w, y + h, z],
          [x + w, y + h, z + d],
          [x, y + h, z + d],
        ])}
        fill={top}
        {...common}
      />
      <polygon
        points={pts(project, [
          [x + w, y, z],
          [x + w, y + h, z],
          [x + w, y + h, z + d],
          [x + w, y, z + d],
        ])}
        fill={right}
        {...common}
      />
      <polygon
        points={pts(project, [
          [x, y, z + d],
          [x + w, y, z + d],
          [x + w, y + h, z + d],
          [x, y + h, z + d],
        ])}
        fill={front}
        {...common}
      />
    </g>
  );
}

/** Circle lying in an X/Y plane at depth z (wheel seen on the +Z side). */
function isoCircle(project: Projector, cx: number, cy: number, z: number, r: number, seg = 28): string {
  const list: Vec3[] = [];
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    list.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
  }
  return pts(project, list);
}

/** SVG matrix that lays text flat on a +Z-facing plane (x → iso X, y → down). */
function frontFaceMatrix(project: Projector, origin: Vec3, scale: number): string {
  const [ox, oy] = project(origin);
  return `matrix(${(COS30 * scale).toFixed(4)} ${(SIN30 * scale).toFixed(4)} 0 ${scale.toFixed(4)} ${ox.toFixed(1)} ${oy.toFixed(1)})`;
}

/** SVG matrix for a +X-facing plane (z → iso −Z direction on screen). */
function rightFaceMatrix(project: Projector, origin: Vec3, scale: number): string {
  const [ox, oy] = project(origin);
  return `matrix(${(-COS30 * scale).toFixed(4)} ${(SIN30 * scale).toFixed(4)} 0 ${scale.toFixed(4)} ${ox.toFixed(1)} ${oy.toFixed(1)})`;
}

/* ------------------------------------------------------------------ */
/* Palette & copy                                                      */
/* ------------------------------------------------------------------ */

const C = {
  deep: '#0A1633',
  mid: '#172E64',
  elevated: '#1E3A7A',
  light: '#E8EEF7',
  lightShade: '#C9D5E8',
  coral: '#FF6340',
  muted: '#9FB3D9',
  blue: '#3B66B8',
};

const CAPTIONS: Record<TransportMode, Record<Lang, string>> = {
  local: {
    tk: '01 / ÝERLI · FTL 13.6 m · 5 AXLE',
    ru: '01 / ЛОКАЛЬНЫЕ · FTL 13.6 м · 5 ОСЕЙ',
    en: '01 / LOCAL · FTL 13.6 m · 5 AXLE',
  },
  international: {
    tk: '02 / HALKARA · 40ft HC · 45G1',
    ru: '02 / МЕЖДУНАРОДНЫЕ · 40ft HC · 45G1',
    en: '02 / INTERNATIONAL · 40ft HC · 45G1',
  },
  maritime: {
    tk: '03 / DEŇIZ · TÜRKMENBAŞY FEEDER',
    ru: '03 / МОРСКИЕ · ФИДЕР TÜRKMENBAŞY',
    en: '03 / MARITIME · TÜRKMENBAŞY FEEDER',
  },
};

const MONO = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';
const DISPLAY = '"Manrope Variable", "Manrope", system-ui, sans-serif';

/* ------------------------------------------------------------------ */
/* Illustrations                                                       */
/* ------------------------------------------------------------------ */

function TruckIllustration() {
  const p = makeProjector(15, 236, 150);
  const W = 2.5;
  const wheels = [7.6, 5.0, -4.2, -5.4, -6.6];
  return (
    <g>
      {/* road */}
      <polygon points={pts(p, [[-11, 0, -2], [10, 0, -2], [10, 0, 5], [-11, 0, 5]])} fill={C.mid} opacity={0.55} />
      {[-10, -7, -4, -1, 2, 5, 8].map((x) => (
        <polygon key={x} points={pts(p, [[x, 0, 3.6], [x + 1.6, 0, 3.6], [x + 1.6, 0, 3.75], [x, 0, 3.75]])} fill={C.coral} />
      ))}
      <polyline points={pts(p, [[-11, 0, -1.6], [10, 0, -1.6]])} stroke={C.blue} strokeWidth={1.2} fill="none" />

      {/* chassis */}
      <IsoBox project={p} at={[-8, 0.6, 0.4]} size={[16.6, 0.4, W - 0.8]} top={C.deep} right={C.deep} front={C.mid} />
      {/* trailer */}
      <IsoBox project={p} at={[-8, 1.2, 0]} size={[13.6, 4.0, W]} top={C.light} right={C.lightShade} front={C.light} />
      <polygon points={pts(p, [[-8, 1.9, W], [5.6, 1.9, W], [5.6, 2.25, W], [-8, 2.25, W]])} fill={C.coral} />
      <g transform={frontFaceMatrix(p, [-6.6, 4.3, W], 15)}>
        <text x={0} y={0} fontFamily={DISPLAY} fontWeight={800} fontSize={1.05} fill={C.mid} letterSpacing={0.08}>
          HAZAR LINE
        </text>
      </g>
      {/* rear lights */}
      <polygon points={pts(p, [[-8, 1.3, W], [-8, 1.6, W], [-8, 1.6, W - 0.5], [-8, 1.3, W - 0.5]])} fill={C.coral} />
      {/* tractor cab */}
      <IsoBox project={p} at={[6.0, 1.0, 0]} size={[2.6, 3.4, W]} top={C.elevated} right={C.mid} front={C.mid} />
      <IsoBox project={p} at={[6.0, 4.4, 0.2]} size={[1.2, 0.5, W - 0.4]} top={C.elevated} right={C.mid} front={C.mid} />
      {/* windshield & side window */}
      <polygon points={pts(p, [[8.6, 2.6, 0.2], [8.6, 4.2, 0.2], [8.6, 4.2, W - 0.2], [8.6, 2.6, W - 0.2]])} fill={C.deep} stroke={C.muted} strokeWidth={0.5} />
      <polygon points={pts(p, [[6.9, 2.8, W], [8.2, 2.8, W], [8.2, 4.0, W], [6.9, 4.0, W]])} fill={C.deep} />
      {/* LED headlight strip */}
      <polygon points={pts(p, [[8.6, 1.9, 0.1], [8.6, 2.1, 0.1], [8.6, 2.1, W - 0.1], [8.6, 1.9, W - 0.1]])} fill={C.coral} />
      {/* fuel tank */}
      <IsoBox project={p} at={[6.2, 0.7, W - 0.1]} size={[1.4, 0.6, 0.4]} top={C.blue} right={C.elevated} front={C.elevated} />
      {/* wheels */}
      {wheels.map((x) => (
        <g key={x}>
          <polygon points={isoCircle(p, x, 0.75, W + 0.05, 0.75)} fill={C.deep} stroke={C.muted} strokeWidth={0.6} />
          <polygon points={isoCircle(p, x, 0.75, W + 0.06, 0.4)} fill="#5B73A1" />
        </g>
      ))}
    </g>
  );
}

function ContainerIllustration() {
  const p = makeProjector(16, 230, 150);
  const L = 12.2;
  const H = 2.9;
  const D = 2.44;
  const x0 = -6.1;
  const y0 = 1.0;
  const ribs = Array.from({ length: 34 }, (_, i) => x0 + 0.3 + i * 0.35);
  const bars = [0.35, 0.85, 1.6, 2.1];
  return (
    <g>
      {/* podium */}
      <IsoBox project={p} at={[-7.4, 0, -1.2]} size={[14.8, 0.3, 4.8]} top={C.mid} right={C.deep} front={C.deep} stroke={C.blue} />
      {[
        [-7.0, -0.8, 1, 1],
        [7.0, -0.8, -1, 1],
        [-7.0, 3.2, 1, -1],
        [7.0, 3.2, -1, -1],
      ].map(([x, z, sx, sz]) => (
        <polyline
          key={`${x}${z}`}
          points={pts(p, [
            [x + sx * 1.2, 0.3, z],
            [x, 0.3, z],
            [x, 0.3, z + sz * 1.2],
          ])}
          stroke={C.coral}
          strokeWidth={2}
          fill="none"
        />
      ))}
      {/* body */}
      <IsoBox project={p} at={[x0, y0, 0]} size={[L, H, D]} top={C.elevated} right={C.mid} front={C.mid} />
      {/* corrugation */}
      {ribs.map((x) => (
        <polyline key={x} points={pts(p, [[x, y0 + 0.2, D], [x, y0 + H - 0.2, D]])} stroke={C.deep} strokeOpacity={0.55} strokeWidth={0.7} />
      ))}
      {/* frame rails */}
      <polygon points={pts(p, [[x0, y0 + H - 0.18, D], [x0 + L, y0 + H - 0.18, D], [x0 + L, y0 + H, D], [x0, y0 + H, D]])} fill={C.deep} />
      <polygon points={pts(p, [[x0, y0, D], [x0 + L, y0, D], [x0 + L, y0 + 0.25, D], [x0, y0 + 0.25, D]])} fill={C.deep} />
      {/* door end: seam + 4 locking bars */}
      <polyline points={pts(p, [[x0 + L, y0 + 0.1, D / 2], [x0 + L, y0 + H - 0.1, D / 2]])} stroke={C.deep} strokeWidth={1.2} />
      {bars.map((z) => (
        <polyline key={z} points={pts(p, [[x0 + L, y0 + 0.2, z], [x0 + L, y0 + H - 0.2, z]])} stroke={C.muted} strokeWidth={1.4} />
      ))}
      {/* corner castings */}
      {(
        [
          [x0 + L - 0.3, y0 + H - 0.3, D - 0.3],
          [x0 + L - 0.3, y0, D - 0.3],
          [x0, y0 + H - 0.3, D - 0.3],
          [x0, y0, D - 0.3],
          [x0 + L - 0.3, y0 + H - 0.3, 0],
          [x0 + L - 0.3, y0, 0],
        ] as Vec3[]
      ).map((at) => (
        <IsoBox key={at.join()} project={p} at={at} size={[0.3, 0.3, 0.3]} top={C.deep} right={C.deep} front={C.deep} stroke={C.muted} strokeWidth={0.5} />
      ))}
      {/* livery */}
      <polygon points={pts(p, [[x0 + 0.8, y0 + 0.85, D], [x0 + L - 0.8, y0 + 0.85, D], [x0 + L - 0.8, y0 + 1.0, D], [x0 + 0.8, y0 + 1.0, D]])} fill={C.coral} />
      <g transform={frontFaceMatrix(p, [x0 + 0.8, y0 + H - 0.9, D], 16)}>
        <text x={0} y={0} fontFamily={DISPLAY} fontWeight={800} fontSize={0.78} fill="#FFFFFF" letterSpacing={0.06}>
          HAZAR LINE
        </text>
        <text x={7.0} y={-0.25} fontFamily={MONO} fontWeight={700} fontSize={0.42} fill="#FFFFFF">
          HLTU 408219 0
        </text>
        <text x={7.0} y={0.3} fontFamily={MONO} fontWeight={700} fontSize={0.38} fill={C.coral}>
          45G1
        </text>
        <text x={7.0} y={1.55} fontFamily={MONO} fontWeight={600} fontSize={0.26} fill={C.lightShade}>
          MAX GROSS 32,500 KG
        </text>
      </g>
      <g transform={rightFaceMatrix(p, [x0 + L, y0 + H - 0.5, D - 0.2], 16)}>
        <text x={0} y={0} fontFamily={MONO} fontWeight={700} fontSize={0.22} fill="#FFFFFF">
          HLTU 408219 0
        </text>
      </g>
    </g>
  );
}

function ShipIllustration() {
  const p = makeProjector(11.5, 236, 150);
  const deckY = 1.4;
  const keelY = -0.2;
  const B = 1.6; // half beam
  // plan outline (x, z) — stern transom to sharp bow
  const plan: [number, number][] = [
    [-10, -B * 0.85],
    [-10, B * 0.85],
    [-8, B],
    [5.5, B],
    [8.8, B * 0.5],
    [10.4, 0],
    [8.8, -B * 0.5],
    [5.5, -B],
    [-8, -B],
  ];
  const starboard = plan.slice(1, 6); // visible +Z side
  const hullSide: Vec3[] = [
    ...starboard.map(([x, z]) => [x, deckY, z] as Vec3),
    ...starboard
      .slice()
      .reverse()
      .map(([x, z]) => [x * 0.98, keelY, z * 0.9] as Vec3),
  ];
  const waterline: Vec3[] = starboard.map(([x, z]) => [x, 0.25, z * 0.99] as Vec3);

  const bays = [-5.4, -3.6, -1.8, 0, 1.8, 3.6];
  const tiers = [3, 2, 3, 3, 2, 2];
  const rowColors = [C.mid, C.coral, C.blue, C.light, C.mid, C.blue];

  const waves = [0, 1, 2, 3].map((i) => {
    const z = 2.4 + i * 1.1;
    const list: Vec3[] = [];
    for (let x = -13; x <= 13; x += 0.5) list.push([x, Math.sin(x * 0.9 + i) * 0.14 - 0.1, z]);
    return { z, d: pts(p, list), opacity: 0.7 - i * 0.15 };
  });

  return (
    <g>
      {/* sea */}
      <polygon points={pts(p, [[-14, 0, -4], [13, 0, -4], [13, 0, 6.5], [-14, 0, 6.5]])} fill={C.mid} opacity={0.5} />
      {/* hull */}
      <polygon points={pts(p, plan.map(([x, z]) => [x, deckY, z] as Vec3))} fill="#1C356E" stroke={C.deep} strokeWidth={0.8} />
      <polygon points={pts(p, hullSide)} fill="#0E1F47" stroke={C.deep} strokeWidth={0.8} />
      <polyline points={pts(p, waterline)} stroke={C.coral} strokeWidth={2.4} fill="none" strokeLinejoin="round" />
      {/* containers */}
      {bays.map((x, bi) =>
        Array.from({ length: tiers[bi] }).flatMap((_, t) =>
          [-1.05, -0.35, 0.35].map((z, ri) => {
            const col = rowColors[(bi + t + ri) % rowColors.length];
            return (
              <IsoBox
                key={`${x}-${t}-${z}`}
                project={p}
                at={[x, deckY + t * 0.62, z]}
                size={[1.7, 0.6, 0.68]}
                top={col}
                right={col}
                front={col}
                stroke={C.deep}
                strokeWidth={0.6}
              />
            );
          }),
        ),
      )}
      {/* superstructure */}
      <IsoBox project={p} at={[-8.6, deckY, -1.2]} size={[1.9, 1.4, 2.4]} top={C.light} right={C.lightShade} front={C.light} />
      <IsoBox project={p} at={[-8.5, deckY + 1.4, -1.1]} size={[1.7, 1.0, 2.2]} top={C.light} right={C.lightShade} front={C.light} />
      <IsoBox project={p} at={[-8.3, deckY + 2.4, -1.8]} size={[1.4, 0.7, 3.6]} top={C.light} right={C.lightShade} front={C.light} />
      <polygon points={pts(p, [[-6.9, deckY + 2.6, -1.7], [-6.9, deckY + 2.95, -1.7], [-6.9, deckY + 2.95, 1.7], [-6.9, deckY + 2.6, 1.7]])} fill={C.deep} />
      {/* radar mast */}
      <polyline points={pts(p, [[-7.6, deckY + 3.1, 0], [-7.6, deckY + 4.4, 0]])} stroke={C.muted} strokeWidth={1.2} />
      <polyline points={pts(p, [[-7.6, deckY + 4.2, -0.7], [-7.6, deckY + 4.2, 0.7]])} stroke={C.light} strokeWidth={1.6} />
      {/* funnel */}
      <IsoBox project={p} at={[-9.7, deckY, -0.5]} size={[0.9, 3.4, 1.0]} top={C.deep} right={C.lightShade} front={C.light} />
      <polygon points={pts(p, [[-9.7, deckY + 2.5, 0.5], [-8.8, deckY + 2.5, 0.5], [-8.8, deckY + 2.9, 0.5], [-9.7, deckY + 2.9, 0.5]])} fill={C.coral} />
      {/* waves */}
      {waves.map((w) => (
        <polyline key={w.z} points={w.d} stroke={C.muted} strokeOpacity={w.opacity} strokeWidth={1.1} fill="none" />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function DirectionFallbackSvg({ activeMode, lang, className }: DirectionFallbackSvgProps): JSX.Element {
  return (
    <svg
      viewBox="0 0 480 320"
      className={className}
      role="img"
      aria-label={CAPTIONS[activeMode][lang]}
      preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      <defs>
        <radialGradient id="hl-dir-bg" cx="50%" cy="45%" r="70%">
          <stop offset="0%" stopColor={C.elevated} />
          <stop offset="100%" stopColor={C.deep} />
        </radialGradient>
        <pattern id="hl-dir-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke={C.blue} strokeOpacity={0.14} strokeWidth={0.6} />
        </pattern>
      </defs>
      <rect width="480" height="320" fill="url(#hl-dir-bg)" />
      <rect width="480" height="320" fill="url(#hl-dir-grid)" />

      <g key={activeMode}>
        {activeMode === 'local' && <TruckIllustration />}
        {activeMode === 'international' && <ContainerIllustration />}
        {activeMode === 'maritime' && <ShipIllustration />}
      </g>

      {/* technical caption */}
      <g fontFamily={MONO}>
        <rect x={20} y={286} width={8} height={8} fill={C.coral} />
        <text x={36} y={294} fontSize={11} fontWeight={600} fill={C.muted} letterSpacing={1}>
          {CAPTIONS[activeMode][lang]}
        </text>
        <text x={460} y={294} fontSize={10} fill={C.blue} textAnchor="end">
          HAZAR LINE · ISO VIEW
        </text>
      </g>
    </svg>
  );
}

export default DirectionFallbackSvg;

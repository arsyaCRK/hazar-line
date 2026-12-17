import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface IsoContainerProps {
  reducedMotion: boolean;
}

/* 40ft High-Cube: 12.19 m × 2.89 m × 2.44 m → 4.0 × 0.96 × 0.82 scene units */
const L = 4.0;
const H = 0.96;
const W = 0.82;
const FRAME = 0.06;

const TEX_W = 512;
const TEX_H = 256;
/** Face aspect (4.0 / 0.96) vs canvas aspect (2:1) → pre-compress text horizontally. */
const SIDE_X_COMP = (TEX_W / TEX_H) / (L / H);
const END_X_COMP = (TEX_W / TEX_H) / (W / H);
const RIBS = 54;

const DISPLAY_FONT = '"Manrope Variable", "Manrope", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

async function loadBrandFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      // Pass the exact painted strings so every needed unicode-range subset
      // (incl. latin-ext for "Ş" U+015E) is fetched before drawing.
      document.fonts.load(`800 64px ${DISPLAY_FONT}`, 'HAZAR LINE'),
      document.fonts.load(`700 32px ${MONO_FONT}`, 'HLTU 408219 0 45G1'),
      document.fonts.load(
        `600 20px ${MONO_FONT}`,
        'CASPIAN MULTIMODAL · TÜRKMENBAŞY MAX GROSS 32,500 KG TARE 3,940 KG CU.CAP. 76.3 M³',
      ),
    ]);
  } catch {
    /* fall back to system fonts — label still renders */
  }
}

function createCanvas(w = TEX_W, h = TEX_H): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Vertical trapezoidal corrugation as a grayscale height profile. */
function corrugationProfile(x: number, ribs: number, width: number): number {
  const p = ((x / width) * ribs) % 1;
  // trapezoid: flat outer face, sloped flanks, flat inner face
  if (p < 0.2) return 1;
  if (p < 0.35) return 1 - (p - 0.2) / 0.15;
  if (p < 0.65) return 0;
  if (p < 0.8) return (p - 0.65) / 0.15;
  return 1;
}

function paintCorrugationMaps(ribs: number) {
  const bump = createCanvas();
  const rough = createCanvas();
  const bctx = bump.getContext('2d');
  const rctx = rough.getContext('2d');
  if (bctx && rctx) {
    for (let x = 0; x < TEX_W; x += 1) {
      const v = corrugationProfile(x + 0.5, ribs, TEX_W);
      const g = Math.round(40 + v * 200);
      bctx.fillStyle = `rgb(${g},${g},${g})`;
      bctx.fillRect(x, 0, 1, TEX_H);
      // flanks catch more grime → rougher
      const flank = v > 0.02 && v < 0.98 ? 1 : 0;
      const r = Math.round(120 + flank * 70 + (1 - v) * 20);
      rctx.fillStyle = `rgb(${r},${r},${r})`;
      rctx.fillRect(x, 0, 1, TEX_H);
    }
    // top & bottom rails are smooth
    bctx.fillStyle = 'rgb(240,240,240)';
    bctx.fillRect(0, 0, TEX_W, 8);
    bctx.fillRect(0, TEX_H - 10, TEX_W, 10);
  }
  return { bump, rough };
}

/** Base livery with baked corrugation shading — text is painted later, after fonts load. */
function paintLiveryBase(ctx: CanvasRenderingContext2D, ribs: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, TEX_H);
  grad.addColorStop(0, '#1E3A7A');
  grad.addColorStop(0.5, '#172E64');
  grad.addColorStop(1, '#122656');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  for (let x = 0; x < TEX_W; x += 1) {
    const v = corrugationProfile(x + 0.5, ribs, TEX_W);
    const flankL = v < 1 && v > 0 && ((x / TEX_W) * ribs) % 1 < 0.5;
    const shade = v === 1 ? 0.06 : v === 0 ? -0.04 : flankL ? -0.14 : 0.1;
    ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,20,${-shade})`;
    ctx.fillRect(x, 0, 1, TEX_H);
  }
}

function paintSideLabels(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.scale(SIDE_X_COMP, 1);
  const cw = TEX_W / SIDE_X_COMP;

  // coral route stripe
  ctx.fillStyle = '#FF6340';
  ctx.fillRect(cw * 0.06, TEX_H * 0.66, cw * 0.88, 9);
  ctx.fillRect(cw * 0.06 + cw * 0.88 - 60, TEX_H * 0.66 - 22, 9, 31);

  // brand mark: three bars + hub dot
  const mx = cw * 0.075;
  const my = TEX_H * 0.28;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(mx, my, 12, 64);
  ctx.fillRect(mx + 40, my, 12, 64);
  ctx.fillRect(mx, my + 26, 52, 12);
  ctx.fillStyle = '#FF6340';
  ctx.beginPath();
  ctx.arc(mx + 66, my + 8, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.font = `800 62px ${DISPLAY_FONT}`;
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
  ctx.fillText('HAZAR LINE', mx + 96, my + 34);

  ctx.font = `600 22px ${MONO_FONT}`;
  ctx.fillStyle = '#9FB3D9';
  ctx.fillText('CASPIAN MULTIMODAL · TÜRKMENBAŞY', mx + 100, my + 92);

  // ISO owner code + check digit in a box (right side)
  ctx.font = `700 30px ${MONO_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const rx = cw * 0.655;
  ctx.fillText('HLTU 408219', rx, TEX_H * 0.2);
  const w = ctx.measureText('HLTU 408219 ').width;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(rx + w - 4, TEX_H * 0.2 - 19, 30, 38);
  ctx.fillText('0', rx + w + 4, TEX_H * 0.2 + 1);
  ctx.font = `700 30px ${MONO_FONT}`;
  ctx.fillStyle = '#FF6340';
  ctx.fillText('45G1', rx, TEX_H * 0.36);

  // CSC data plate
  ctx.font = `600 17px ${MONO_FONT}`;
  ctx.fillStyle = '#D8E2F2';
  const lx = cw * 0.655;
  ctx.fillText('MAX GROSS 32,500 KG', lx, TEX_H * 0.8);
  ctx.fillText('TARE       3,940 KG', lx, TEX_H * 0.87);
  ctx.fillText('CU.CAP.    76.3 M³', lx, TEX_H * 0.94);
  ctx.restore();
}

function paintDoorTexture(ctx: CanvasRenderingContext2D, withLabels: boolean) {
  ctx.fillStyle = '#172E64';
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  // horizontal door pressings
  for (let i = 0; i < 6; i += 1) {
    const y = 18 + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(10, y, TEX_W - 20, 16);
    ctx.fillStyle = 'rgba(0,0,20,0.18)';
    ctx.fillRect(10, y + 16, TEX_W - 20, 4);
  }
  // door seam
  ctx.fillStyle = '#0A1633';
  ctx.fillRect(TEX_W / 2 - 3, 0, 6, TEX_H);
  if (!withLabels) return;
  ctx.save();
  ctx.scale(END_X_COMP, 1);
  const cw = TEX_W / END_X_COMP;
  ctx.textBaseline = 'middle';
  ctx.font = `700 22px ${MONO_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('HLTU 408219 0', cw * 0.56, TEX_H * 0.12);
  ctx.fillStyle = '#FF6340';
  ctx.fillText('45G1', cw * 0.56, TEX_H * 0.22);
  ctx.font = `800 26px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('HAZAR', cw * 0.08, TEX_H * 0.12);
  ctx.fillText('LINE', cw * 0.08, TEX_H * 0.24);
  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillStyle = '#D8E2F2';
  ctx.fillText('MAX GROSS 32,500 KG', cw * 0.56, TEX_H * 0.88);
  ctx.restore();
}

function toTexture(canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function IsoContainer({ reducedMotion }: IsoContainerProps) {
  const floatRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  const assets = useMemo(() => {
    const { bump, rough } = paintCorrugationMaps(RIBS);
    const endMaps = paintCorrugationMaps(14);
    const sideCanvas = createCanvas();
    const doorCanvas = createCanvas();
    const frontCanvas = createCanvas();
    const sctx = sideCanvas.getContext('2d');
    const dctx = doorCanvas.getContext('2d');
    const fctx = frontCanvas.getContext('2d');
    if (sctx) paintLiveryBase(sctx, RIBS);
    if (dctx) paintDoorTexture(dctx, false);
    if (fctx) paintLiveryBase(fctx, 14);

    const textures = {
      side: toTexture(sideCanvas, true),
      door: toTexture(doorCanvas, true),
      front: toTexture(frontCanvas, true),
      bump: toTexture(bump, false),
      rough: toTexture(rough, false),
      endBump: toTexture(endMaps.bump, false),
      endRough: toTexture(endMaps.rough, false),
    };

    const sideMat = new THREE.MeshStandardMaterial({
      map: textures.side,
      bumpMap: textures.bump,
      bumpScale: 2.2,
      roughnessMap: textures.rough,
      roughness: 0.85,
      metalness: 0.35,
    });
    const doorMat = new THREE.MeshStandardMaterial({ map: textures.door, roughness: 0.55, metalness: 0.5 });
    const frontMat = new THREE.MeshStandardMaterial({
      map: textures.front,
      bumpMap: textures.endBump,
      bumpScale: 2,
      roughnessMap: textures.endRough,
      roughness: 0.85,
      metalness: 0.35,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#1A336E', roughness: 0.6, metalness: 0.4 });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0A1633', roughness: 0.9 });

    const materials = {
      side: sideMat,
      door: doorMat,
      front: frontMat,
      roof: roofMat,
      floor: floorMat,
      frame: new THREE.MeshStandardMaterial({ color: '#0E1F47', metalness: 0.65, roughness: 0.35 }),
      casting: new THREE.MeshStandardMaterial({ color: '#0A1633', metalness: 0.7, roughness: 0.3 }),
      bar: new THREE.MeshStandardMaterial({ color: '#9FB3D9', metalness: 0.85, roughness: 0.22 }),
      podium: new THREE.MeshStandardMaterial({ color: '#0E1F47', metalness: 0.4, roughness: 0.55 }),
      podiumEdge: new THREE.MeshStandardMaterial({ color: '#26498F', metalness: 0.5, roughness: 0.4 }),
      coral: new THREE.MeshStandardMaterial({ color: '#FF6340', emissive: '#FF6340', emissiveIntensity: 0.65 }),
      shadow: new THREE.MeshBasicMaterial({ color: '#000814', transparent: true, opacity: 0.5, depthWrite: false }),
    };

    // Box face order: +X (doors), −X (front wall), +Y (roof), −Y (floor), +Z, −Z (sides)
    const bodyMaterials = [doorMat, frontMat, roofMat, floorMat, sideMat, sideMat];

    // soft radial contact shadow
    const shadowCanvas = createCanvas(128, 128);
    const shctx = shadowCanvas.getContext('2d');
    if (shctx) {
      const rg = shctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      shctx.fillStyle = rg;
      shctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = toTexture(shadowCanvas, false);
    materials.shadow.alphaMap = shadowTex;

    const geometries = {
      body: new THREE.BoxGeometry(L - FRAME * 0.5, H - FRAME * 0.5, W - FRAME * 0.5),
      box: new THREE.BoxGeometry(1, 1, 1),
      bar: new THREE.CylinderGeometry(0.011, 0.011, H - 0.14, 10),
      plane: new THREE.PlaneGeometry(1, 1),
    };

    return {
      canvases: { side: sideCanvas, door: doorCanvas },
      textures: { ...textures, shadow: shadowTex },
      materials,
      bodyMaterials,
      geometries,
    };
  }, []);

  // Paint typography only after the brand fonts are actually available.
  useEffect(() => {
    let cancelled = false;
    void loadBrandFonts().then(() => {
      if (cancelled) return;
      const sctx = assets.canvases.side.getContext('2d');
      const dctx = assets.canvases.door.getContext('2d');
      if (sctx) {
        paintLiveryBase(sctx, RIBS);
        paintSideLabels(sctx);
        assets.textures.side.needsUpdate = true;
      }
      if (dctx) {
        paintDoorTexture(dctx, true);
        assets.textures.door.needsUpdate = true;
      }
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [assets, invalidate]);

  useEffect(
    () => () => {
      Object.values(assets.textures).forEach((t) => t.dispose());
      Object.values(assets.materials).forEach((m) => m.dispose());
      Object.values(assets.geometries).forEach((g) => g.dispose());
    },
    [assets],
  );

  useFrame((_, delta) => {
    if (!reducedMotion) timeRef.current += Math.min(delta, 0.1);
    const t = timeRef.current;
    const grp = floatRef.current;
    if (!grp) return;
    if (reducedMotion) {
      grp.position.y = 0;
      grp.rotation.set(0, 0, 0);
    } else {
      grp.position.y = 0.08 * Math.sin(t * 1.2);
      grp.rotation.z = 0.012 * Math.sin(t * 0.9);
      grp.rotation.x = 0.01 * Math.sin(t * 1.1 + 1.3);
    }
  });

  const { materials: m, geometries: g } = assets;
  const hx = L / 2;
  const hy = H / 2;
  const hz = W / 2;

  // Frame members: 4 corner posts, 4 long rails, 4 end rails
  const posts: [number, number][] = [
    [hx, hz],
    [hx, -hz],
    [-hx, hz],
    [-hx, -hz],
  ];
  const castings: [number, number, number][] = [];
  posts.forEach(([x, z]) => {
    castings.push([x, hy, z], [x, -hy, z]);
  });
  const barZ = [-0.31, -0.11, 0.11, 0.31];

  const PODIUM_Y = -hy - 0.28;

  return (
    <group>
      <group ref={floatRef}>
        <group position={[0, 0, 0]}>
          {/* Corrugated body */}
          <mesh geometry={g.body} material={assets.bodyMaterials} />

          {/* Corner posts */}
          {posts.map(([x, z]) => (
            <mesh key={`p${x}${z}`} geometry={g.box} material={m.frame} position={[x, 0, z]} scale={[FRAME, H, FRAME]} />
          ))}
          {/* Top & bottom side rails */}
          {[hy, -hy].flatMap((y) =>
            [hz, -hz].map((z) => (
              <mesh
                key={`r${y}${z}`}
                geometry={g.box}
                material={m.frame}
                position={[0, y - Math.sign(y) * 0.02, z]}
                scale={[L, y < 0 ? 0.08 : 0.05, FRAME * 0.9]}
              />
            )),
          )}
          {/* End rails (headers & sills) */}
          {[hy, -hy].flatMap((y) =>
            [hx, -hx].map((x) => (
              <mesh
                key={`e${y}${x}`}
                geometry={g.box}
                material={m.frame}
                position={[x, y - Math.sign(y) * 0.03, 0]}
                scale={[FRAME * 0.9, 0.08, W]}
              />
            )),
          )}
          {/* Bottom cross members & forklift pockets */}
          {[-1.4, -0.7, 0, 0.7, 1.4].map((x) => (
            <mesh key={`c${x}`} geometry={g.box} material={m.casting} position={[x, -hy - 0.01, 0]} scale={[0.05, 0.03, W - 0.04]} />
          ))}
          {/* Corner castings (ISO 1161) */}
          {castings.map(([x, y, z]) => (
            <mesh
              key={`k${x}${y}${z}`}
              geometry={g.box}
              material={m.casting}
              position={[x, y - Math.sign(y) * 0.045, z]}
              scale={[0.1, 0.09, 0.1]}
            />
          ))}

          {/* Door end: 4 vertical locking bars with cam keepers and handles */}
          {barZ.map((z) => (
            <group key={`b${z}`} position={[hx + 0.022, 0, z]}>
              <mesh geometry={g.bar} material={m.bar} />
              <mesh geometry={g.box} material={m.bar} position={[0, hy - 0.08, 0]} scale={[0.03, 0.035, 0.04]} />
              <mesh geometry={g.box} material={m.bar} position={[0, -hy + 0.08, 0]} scale={[0.03, 0.035, 0.04]} />
              <mesh
                geometry={g.box}
                material={m.bar}
                position={[0.012, -0.06, z > 0 ? -0.04 : 0.04]}
                scale={[0.014, 0.018, 0.09]}
              />
            </group>
          ))}
          {/* Door hinges */}
          {[-0.3, 0, 0.3].map((y) =>
            [hz - 0.03, -hz + 0.03].map((z) => (
              <mesh
                key={`h${y}${z}`}
                geometry={g.box}
                material={m.casting}
                position={[hx + 0.012, y, z]}
                scale={[0.025, 0.05, 0.025]}
              />
            )),
          )}
        </group>
      </group>

      {/* Technical podium */}
      <mesh geometry={g.plane} material={m.shadow} rotation-x={-Math.PI / 2} position={[0, PODIUM_Y + 0.031, 0]} scale={[L * 1.15, W * 2.2, 1]} />
      <mesh geometry={g.box} material={m.podium} position={[0, PODIUM_Y, 0]} scale={[L + 0.7, 0.06, W + 0.7]} />
      <mesh geometry={g.box} material={m.podiumEdge} position={[0, PODIUM_Y - 0.06, 0]} scale={[L + 0.82, 0.06, W + 0.82]} />
      {/* Coral clearance brackets at the four corners */}
      {posts.map(([x, z]) => {
        const sx = Math.sign(x);
        const sz = Math.sign(z);
        const cx = x + sx * 0.14;
        const cz = z + sz * 0.14;
        return (
          <group key={`g${x}${z}`} position={[cx, PODIUM_Y + 0.036, cz]}>
            <mesh geometry={g.box} material={m.coral} position={[-sx * 0.13, 0, 0]} scale={[0.28, 0.012, 0.025]} />
            <mesh geometry={g.box} material={m.coral} position={[0, 0, -sz * 0.13]} scale={[0.025, 0.012, 0.28]} />
          </group>
        );
      })}
      {/* Centerline ticks */}
      {[-1, 1].map((s) => (
        <mesh key={`t${s}`} geometry={g.box} material={m.coral} position={[s * (hx + 0.26), PODIUM_Y + 0.036, 0]} scale={[0.1, 0.012, 0.018]} />
      ))}
    </group>
  );
}

export default IsoContainer;

# HAZAR LINE 3D Logistics Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy the static B2B logistics website **HAZAR LINE** (Caspian multimodal hub) with two procedural 60fps Three.js scenes (Hero Caspian-to-World Globe + Directions 3D Stage), deterministic freight calculator, full `TK / RU / EN` localization, and GitHub Pages CI/CD.

**Architecture:** React 18 + TypeScript + Vite SPA with hash-anchor navigation, Tailwind CSS v4 tokens, `framer-motion` UI transitions, and two independent `React.lazy`-loaded `@react-three/fiber` canvases paused outside viewport via `IntersectionObserver`. After Task 1 locks the project scaffold, build configs, and shared domain contracts in `src/types/domain.ts`, Tasks 2, 3, 4, and 5 execute strictly in parallel with zero file overlap, followed by Task 6 integration, verification, and deploy.

**Tech Stack:** React `^18.3.1`, TypeScript `^5.7.2`, Vite `^6.0.0`, Tailwind CSS `^4.0.0` (`@tailwindcss/vite`), Three.js `^0.170.0`, `@react-three/fiber` `^8.17.10`, `@react-three/drei` `^9.117.3`, `framer-motion` `^11.15.0`, `lucide-react` `^0.468.0`, `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`, Vitest `^2.1.8`.

**Spec:** [2026-12-17-hazar-line-3d-site-design.md](file:///Users/arslan.bazarbaev/StudioProjects/Cargo/docs/superpowers/specs/2026-12-17-hazar-line-3d-site-design.md)

## Global Constraints

- **Palette:** `--bg-navy-deep: #0A1633`, `--bg-navy-mid: #172E64`, `--bg-navy-elevated: #1E3A7A`, `--bg-light: #F7F9FC`, `--bg-surface: #FFFFFF`, `--accent-coral: #FF6340`, `--accent-coral-hover: #E8502E`, `--accent-coral-text: #D94422`, `--text-on-dark: #F8FAFC`, `--text-muted-dark: #9FB3D9`, `--text-on-light: #0A1633`, `--text-muted-light: #4A5D7E`, `--border-dark: rgba(159, 179, 217, 0.18)`, `--border-light: #DCE4F0`.
- **WCAG AA Contrast:** Coral CTA buttons (`#FF6340`) MUST use bold dark navy text `#0A1633` (~5.28:1). Accent eyebrow/label text on light backgrounds MUST use `#D94422` (~4.7:1). Visible `:focus-visible` ring: `2px solid #FF6340`, `outline-offset: 2px`. All `<canvas>` elements MUST have `aria-hidden="true"`.
- **Localization:** Default language is `tk` (`Türkmençe`), persisted in `localStorage` key `'hazarline.lang'` (`'tk' | 'ru' | 'en'`), updating `document.documentElement.lang`, `<title>`, and `<meta name="description">`.
- **Turkmen Orthography:** Must render `Ä ä Ö ö Ü ü Ý ý Ž ž Ş ş Ç ç Ň ň`. Letter `Ş`/`ş` MUST strictly be Latin S with cedilla (`U+015E` / `U+015F`), NEVER Romanian S with comma below (`U+0218` / `U+0219`).
- **Fonts:** Import default package entries `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` (loads `latin`, `latin-ext`, `cyrillic` via `unicode-range`; never import `/latin.css` alone).
- **3D Text & Textures:** Before drawing text onto `CanvasTexture`, MUST `await document.fonts.load(...)` and mark `texture.needsUpdate = true`. `@react-three/drei` `<Text>` and `troika-three-text` are FORBIDDEN.
- **Zero Stock Media & Zero External 3D Assets:** `0 KB` `.glb`/`.gltf`/HDRI/stock photos; all 3D models and workflow diagrams are procedural/SVG. No `EffectComposer` / `UnrealBloomPass`.
- **WebGL Performance & Mobile:** `dpr={[1, 1.5]}` desktop, `[1, 1.25]` mobile; pause outside viewport (`rootMargin: '150px 0px'`, `frameloop="never"`); `prefers-reduced-motion: reduce` switches to `frameloop="demand"` with `invalidate()` on viewport re-entry and layer/mode change; mobile (`< 768px` or `pointer: coarse`) uses `touch-action: pan-y` with no canvas drag/pointer-capture, globe `2000` points (vs `4500` desktop), sea `24×24` segments (vs `48×48` desktop).
- **Directions Responsive Breakpoint (`1024px`):** `< 1024px` renders non-sticky compact 3D stage (`height: 280px`) + segmented mode tabs (`Ýerli / Halkara / Deňiz`) without scroll-sync; `>= 1024px` renders 2-column sticky 3D stage (`top: 88px`) + `IntersectionObserver` scroll-sync (`rootMargin: '-35% 0px -35% 0px'`).
- **Anchor & Base Path:** Hash anchors only (`#hero`, `#directions`, `#corridors`, `#workflow`, `#calculator`, `#contacts`), every anchored section has `scroll-margin-top: 72px`. `vite.config.ts` sets `base: process.env.VITE_BASE_PATH ?? '/'`; all static asset references use relative paths or `import.meta.env.BASE_URL`.
- **Bundle Budgets (gzip):** Shell/UI chunk `<= 260 KB`, `three-vendor` chunk `<= 320 KB`, total site `<= 650 KB`.

## Review Focus

1. **Invalid calculator inputs (`originId === destinationId`, `weightTons` of `NaN` / `0` / `-5` / `999`, or unavailable `preferredMode`):** `calculateRoute` must throw on identical hubs, clamp/default non-finite or out-of-range weight to `[0.5, 100]`, and fall back to `auto` mode when an unavailable mode is passed; UI must prevent selecting identical origin/destination. *(Pinned in Task 2 `calculator.test.ts` & Task 5 `CalculatorSection.tsx`)*
2. **Corrupted or restricted `localStorage` for language (`'hazarline.lang'` set to `'de'`/`''` or throwing `SecurityError`):** Language resolver must validate against `'tk' | 'ru' | 'en'` inside `try/catch` and default safely to `'tk'`. *(Pinned in Task 2 `translations.test.ts` & `LanguageContext.tsx`)*
3. **WebGL unavailable or `webglcontextlost` without recovery (plus `never -> demand` transition under `prefers-reduced-motion`):** `SafeCanvas` must call `e.preventDefault()`, switch immediately to the 2D SVG fallback without crashing, and call `invalidate()` whenever becoming active or changing `invalidateKey` under `demand`. *(Pinned in Task 3 `SafeCanvas.tsx` & Task 6 browser verification)*
4. **Missing Turkmen glyphs or Romanian `Ș` (`U+0218`) / unawaited fonts in `CanvasTexture`:** `translations.test.ts` must reject `U+0218`/`U+0219` and verify Turkmen diacritics exist in `tk`; `IsoContainer.tsx` and `FreightTruck.tsx` must `await document.fonts.load(...)` before painting labels. *(Pinned in Task 2 `translations.test.ts` & Task 4 models)*
5. **Broken subpath assets on GitHub Pages (`/Cargo/`):** Building with `VITE_BASE_PATH="/Cargo/"` must emit `/Cargo/assets/...` and `/Cargo/favicon.svg` in `dist/index.html` with zero bare `/assets/` or `/favicon.svg` references. *(Pinned in Task 1 `vite.config.ts`/`index.html` & Task 6 build check)*

---

## Parallel Execution Map

```text
Task 1 (scaffold-dev)  ──┬──► Task 2 (data-i18n-dev)
                         ├──► Task 3 (three-globe-dev)
                         ├──► Task 4 (three-stage-dev)
                         └──► Task 5 (ui-sections-dev)
                                        │
                                        ▼
                         Task 6 (integration, verification & deploy)
```

---

### Task 1: Project Scaffold, Configs, Shared Domain Contracts & CI (`scaffold-dev`)

**Files:**
- Create: `.gitignore`
- Create: `package.json`, `package-lock.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `public/favicon.svg`
- Create: `src/index.css`
- Create: `src/main.tsx`
- Create: `src/types/domain.ts`
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: none.
- Produces: `src/types/domain.ts` exporting exact shared types:
  - `Lang = 'tk' | 'ru' | 'en'`
  - `TransportMode = 'local' | 'international' | 'maritime'`
  - `GlobeLayer = 'all' | TransportMode`
  - `CargoType = 'general' | 'container' | 'reefer' | 'oversized'`
  - `HubId = 'ashgabat' | 'turkmenbashy' | 'mary' | 'turkmenabat' | 'dashoguz' | 'balkanabat' | 'baku' | 'aktau' | 'astrakhan' | 'poti' | 'bandar_abbas' | 'tashkent' | 'almaty' | 'tehran' | 'tbilisi' | 'istanbul' | 'dubai' | 'rotterdam' | 'shanghai'`
  - `Hub { id: HubId; name: Record<Lang, string>; lat: number; lon: number; isDomestic: boolean; isPrimary?: boolean; isTransitOnly?: boolean }`
  - `RouteLeg { from: HubId; to: HubId; kind: 'sea' | 'land' }`
  - `GlobeRoute { id: string; mode: TransportMode; originId: HubId; destinationId: HubId; legs: RouteLeg[] }`
  - `CorridorLegSpec { viaHubIds: HubId[]; legs: RouteLeg[]; distanceKm: number; baseDaysMin: number; baseDaysMax: number }`
  - `Corridor { destinationId: HubId; allowedModes: TransportMode[]; maritimeCorridor?: CorridorLegSpec; internationalCorridor?: CorridorLegSpec }`
  - `CorridorTableRow { id: string; originId: HubId; destinationId: HubId; mode: TransportMode; viaHubIds: HubId[]; transitDaysMin: number; transitDaysMax: number; frequency: Record<Lang, string> }`
  - `RouteCalculationInput { originId: HubId; destinationId: HubId; preferredMode: TransportMode | 'auto'; cargoType: CargoType; weightTons: number }`
  - `RouteCalculationResult { originId: HubId; destinationId: HubId; resolvedMode: TransportMode; availableModes: TransportMode[]; viaHubIds: HubId[]; distanceKm: number; transitDaysMin: number; transitDaysMax: number; priceUsdMin: number; priceUsdMax: number; equipmentSuggestion: string }`
  - `HeroGlobeSceneProps { activeLayer: GlobeLayer; lang: Lang; className?: string }`
  - `DirectionsStageSceneProps { activeMode: TransportMode; lang: Lang; className?: string }`
  - `SafeCanvasProps { active: boolean; reducedMotion: boolean; isMobile: boolean; invalidateKey?: string | number; fallback: ReactNode; camera?: { position: [number, number, number]; fov: number }; className?: string; children: ReactNode }`

- [ ] **Step 1: Initialize git repository on `main` and commit spec + plan**
  Run: `git init -b main && git add docs/superpowers/ && git commit -m "docs: add HAZAR LINE 3D site spec and implementation plan"`
  Then create feature branch: `git checkout -b feat/hazar-line-site`.

- [ ] **Step 2: Create `.gitignore`, `package.json`, `tsconfig.json`, and `vite.config.ts`**
  - `.gitignore`: ignore `node_modules`, `dist`, `.DS_Store`, `*.local`.
  - `package.json`: `"type": "module"`, scripts `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"`, `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`. Dependencies: `react@^18.3.1`, `react-dom@^18.3.1`, `three@^0.170.0`, `@react-three/fiber@^8.17.10`, `@react-three/drei@^9.117.3`, `framer-motion@^11.15.0`, `lucide-react@^0.468.0`, `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`. DevDependencies: `vite@^6.0.0`, `@vitejs/plugin-react@^4.3.4`, `tailwindcss@^4.0.0`, `@tailwindcss/vite@^4.0.0`, `typescript@^5.7.2`, `@types/react@^18.3.18`, `@types/react-dom@^18.3.5`, `@types/three@^0.170.0`, `vitest@^2.1.8`.
  - `tsconfig.json`: `strict: true`, `noEmit: true`, `jsx: "react-jsx"`, `moduleResolution: "bundler"`, `target: "ES2022"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `types: ["vite/client"]`.
  - `vite.config.ts`: plugins `[react(), tailwindcss()]`, `base: process.env.VITE_BASE_PATH ?? '/'`, `build.rollupOptions.output.manualChunks` with `'three-vendor': ['three', '@react-three/fiber', '@react-three/drei']` and `'motion-vendor': ['framer-motion']`.

- [ ] **Step 3: Install dependencies cleanly (no `--legacy-peer-deps`)**
  Run: `npm install`
  Expected: exits 0, creates `package-lock.json` with zero peer dependency errors.

- [ ] **Step 4: Create `index.html`, `public/favicon.svg`, `src/index.css`, `src/main.tsx`, and `.github/workflows/deploy.yml`**
  - `index.html`: `<html lang="tk">`, `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`, Turkmen default `<title>HAZAR LINE — Hazar deňzi we dünýä boýunça multimodal ýük daşamalar</title>`, `<meta name="description" ...>`, `#root` mount, `<script type="module" src="/src/main.tsx"></script>`.
  - `public/favicon.svg`: geometric HAZAR LINE mark (dark `#0A1633` rounded square, stylized route "H" lines in `#F8FAFC` + `#FF6340` hub dot).
  - `src/index.css`: `@import "tailwindcss";`, `:root` CSS variables matching all 14 Global Constraints tokens, `@theme` font mappings (`--font-display: 'Manrope Variable', 'Manrope', sans-serif`, `--font-sans: 'Inter Variable', 'Inter', sans-serif`, `--font-mono: 'JetBrains Mono Variable', 'JetBrains Mono', monospace`), `html { scroll-behavior: smooth; }`, `@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }`, `section[id], footer[id] { scroll-margin-top: 72px; }`, `:focus-visible { outline: 2px solid #FF6340; outline-offset: 2px; }`, `.tabular-nums { font-variant-numeric: tabular-nums; }`.
  - `src/main.tsx`: default imports of `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`, `./index.css`, and mounts `<App />` in `<StrictMode>`.
  - `.github/workflows/deploy.yml`: exact workflow from Spec §8 (`push` to `main` + `workflow_dispatch`, `permissions: contents: read, pages: write, id-token: write`, `concurrency: pages`, Node 20, `npm ci`, `npm run typecheck`, `npm test`, `VITE_BASE_PATH="/${{ github.event.repository.name }}/" npm run build`, `configure-pages@v5`, `upload-pages-artifact@v3`, `deploy-pages@v4`).

- [ ] **Step 5: Create `src/types/domain.ts`**
  Export every type listed in this task's `Interfaces -> Produces` block with exact property names and types.

- [ ] **Step 6: Verify scaffold config and commit**
  Run: `npx tsc --noEmit src/types/domain.ts` (note: `App.tsx` is created in Task 5, so verify `domain.ts` syntax/types cleanly).
  Commit:
  ```bash
  git add .gitignore package.json package-lock.json tsconfig.json vite.config.ts index.html public/favicon.svg src/index.css src/main.tsx src/types/domain.ts .github/workflows/deploy.yml
  git commit -m "chore: scaffold Vite React Three.js project, domain contracts, and Pages CI"
  ```

---

### Task 2: Data, Geo Math, Calculator & TK/RU/EN i18n (`data-i18n-dev`)

**Files:**
- Create: `src/data/hubs.ts`
- Create: `src/data/routes.ts`
- Create: `src/data/earthMask.ts`
- Create: `src/lib/geo.ts`
- Create: `src/lib/geo.test.ts`
- Create: `src/lib/calculator.ts`
- Create: `src/lib/calculator.test.ts`
- Create: `src/i18n/translations.ts`
- Create: `src/i18n/translations.test.ts`
- Create: `src/i18n/LanguageContext.tsx`

**Interfaces:**
- Consumes: `src/types/domain.ts` (`Lang`, `TransportMode`, `CargoType`, `HubId`, `Hub`, `RouteLeg`, `GlobeRoute`, `Corridor`, `CorridorTableRow`, `RouteCalculationInput`, `RouteCalculationResult`).
- Produces:
  - `src/data/hubs.ts`: `HUBS: readonly Hub[]`, `HUB_MAP: Record<HubId, Hub>`, `DOMESTIC_HUBS: readonly Hub[]`, `DESTINATION_HUBS: readonly Hub[]` (all non-transit-only hubs: 6 domestic + 11 external destinations; excludes `poti` & `bandar_abbas` which have `isTransitOnly: true`).
  - `src/data/routes.ts`: `DOMESTIC_DISTANCES_KM: Readonly<Record<string, number>>`, `getDomesticDistanceKm(a: HubId, b: HubId): number`, `EXTERNAL_CORRIDORS: Readonly<Record<string, Corridor>>`, `GLOBE_ROUTES: readonly GlobeRoute[]`, `CORRIDOR_TABLE_ROWS: readonly CorridorTableRow[]`.
  - `src/data/earthMask.ts`: `isLand(lat: number, lon: number): boolean` (backed by compact 180×90 equirectangular land bitmask, ~2.5 KB).
  - `src/lib/geo.ts`: `latLonToVector3(lat: number, lon: number, radius?: number): THREE.Vector3` (default `radius = 2.2`), `createArcCurve(from: { lat: number; lon: number }, to: { lat: number; lon: number }, radius?: number): THREE.QuadraticBezierCurve3`, `generateFibonacciLandPoints(count: number, radius?: number): Float32Array`.
  - `src/lib/calculator.ts`: `getAvailableModes(originId: HubId, destinationId: HubId): TransportMode[]`, `calculateRoute(input: RouteCalculationInput): RouteCalculationResult`.
  - `src/i18n/translations.ts`: `TRANSLATIONS: Record<Lang, TranslationSchema>`, `TranslationSchema`, `SUPPORTED_LANGS: readonly Lang[]`, `resolveInitialLang(stored: string | null | undefined): Lang`.
  - `src/i18n/LanguageContext.tsx`: `LanguageProvider`, `useLanguage(): { lang: Lang; setLang: (lang: Lang) => void; t: TranslationSchema }`.

- [ ] **Step 1: Write failing tests in `src/lib/geo.test.ts`**
  ```ts
  // Assert exact spec formula:
  // latLonToVector3(0, 0, 2.2) -> length closeTo 2.2, y closeTo 0, x closeTo 2.2, z closeTo 0
  // latLonToVector3(90, 0, 2.2) -> (0, 2.2, 0)
  // latLonToVector3(40.0221, 52.9552, 2.2) -> length closeTo 2.2
  // createArcCurve midPoint (t=0.5) has length > 2.2 + 0.15
  // isLand(37.96, 58.33) (Ashgabat) === true; isLand(0, -140) (Pacific) === false
  ```

- [ ] **Step 2: Run `geo.test.ts` to verify failure**
  Run: `npx vitest run src/lib/geo.test.ts`
  Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/data/hubs.ts`, `src/data/earthMask.ts`, and `src/lib/geo.ts`**
  - `src/data/hubs.ts`: all 19 hubs with exact coordinates and `tk`/`ru`/`en` names from Spec §7 (`ashgabat` & `turkmenbashy` have `isPrimary: true`; `poti` & `bandar_abbas` have `isTransitOnly: true`).
  - `src/data/earthMask.ts`: 180×90 land mask covering Eurasia, Africa, Americas, Australia, Greenland (ensuring Caspian Sea water gap is recognizable and Ashgabat/Central Asia/Europe/Middle East are land). Export `isLand(lat, lon)`.
  - `src/lib/geo.ts`: implement exact Spec §6 `latLonToVector3` (`phi = (90 - lat) * DEG2RAD`, `theta = (lon + 180) * DEG2RAD`, `x = -R * sin(phi) * cos(theta)`, `y = R * cos(phi)`, `z = R * sin(phi) * sin(theta)`), `createArcCurve` (control point along midpoint normal at `R + 0.15 + distance * 0.28`), and `generateFibonacciLandPoints(count, radius)` filtering via `isLand`.

- [ ] **Step 4: Run `geo.test.ts` to verify pass**
  Run: `npx vitest run src/lib/geo.test.ts`
  Expected: PASS.

- [ ] **Step 5: Write failing tests in `src/lib/calculator.test.ts`**
  Include exact spec reference cases + Review Focus edge cases:
  ```ts
  // 1. Local: ashgabat -> turkmenbashy, 20t, general => resolvedMode 'local', distanceKm 580, transitDays 1..2, priceUsd 700..850, viaHubIds []
  // 2. Local minimum: ashgabat -> turkmenbashy, 2t, general => priceUsd 250..300
  // 3. Maritime + pre-carriage: ashgabat -> istanbul, 15t, container, auto => resolvedMode 'maritime', distanceKm 3030, transitDays 7..10, priceUsd 2450..2950, viaHubIds ['turkmenbashy', 'baku', 'poti']
  // 4. International + reefer: ashgabat -> tashkent, 18t, reefer, auto => resolvedMode 'international', distanceKm 1280, transitDays 4..6, priceUsd 2250..2700
  // 5. Oversized multiplier (+2 days, 1.45x): turkmenbashy -> baku, 10t, oversized, auto => resolvedMode 'maritime', transitDays 3..4
  // 6. Unavailable preferredMode fallback: ashgabat -> mary, preferredMode 'maritime' => resolvedMode 'local', availableModes ['local']
  // 7. Review Focus: originId === destinationId throws Error
  // 8. Review Focus: weightTons NaN / 0 / -5 clamped to 0.5; weightTons 999 clamped to 100
  ```

- [ ] **Step 6: Run `calculator.test.ts` to verify failure**
  Run: `npx vitest run src/lib/calculator.test.ts`
  Expected: FAIL.

- [ ] **Step 7: Implement `src/data/routes.ts` and `src/lib/calculator.ts`**
  - `src/data/routes.ts`:
    - Symmetric 6×6 `DOMESTIC_DISTANCES_KM` (including exact spec values: `ashgabat-turkmenbashy: 580`, `ashgabat-mary: 350`, `ashgabat-turkmenabat: 590`, `ashgabat-dashoguz: 540`, `turkmenbashy-balkanabat: 140`, plus realistic road distances for remaining domestic pairs).
    - `EXTERNAL_CORRIDORS`: all 11 external destinations (`baku`, `aktau`, `astrakhan`, `tashkent`, `almaty`, `tehran`, `tbilisi`, `istanbul`, `dubai`, `rotterdam`, `shanghai`) with exact distances, day ranges, `allowedModes`, `viaHubIds`, and `legs` (`sea`/`land`) from Spec §6 & §7.
    - `GLOBE_ROUTES`: all local (5), international (6), and maritime (5) routes with honest Caspian `sea`/`land` legs from Spec §6.
    - `CORRIDOR_TABLE_ROWS`: curated display rows for `#corridors` table across `local`, `international`, `maritime` with localized frequency strings.
  - `src/lib/calculator.ts`: pure function implementing exact Spec §7 rules:
    - Throw if `originId === destinationId`.
    - Clamp weight: `const w = Number.isFinite(input.weightTons) ? Math.min(100, Math.max(0.5, input.weightTons)) : 0.5`.
    - `auto` tie-break: both domestic → `local`; else if `availableModes.includes('maritime')` → `maritime`; else `international`.
    - Pre-carriage leg added when `originId` differs from corridor exit hub (`turkmenbashy` for maritime, `ashgabat` for international except `tbilisi` which exits via `turkmenbashy`): adds `preCarriageKm`, `+1` day, and prepends exit hub to `viaHubIds`.
    - Exact rates (`6.5`/`280`, `8.0`/`950`, `4.2`/`1200` + `350` port fee), cargo multipliers (`1.00`, `1.08`, `1.32` +1d for intl/maritime, `1.45` +2d), rounding `Math.round((rawPrice * 0.92) / 50) * 50` and `1.12`.
    - `equipmentSuggestion`: `'40ft Reefer'` for reefer, `'Lowbed / OOG Flat-Rack'` for oversized, `'40ft HC'` for container (`>= 12t` else `'20ft DC'`), `'13.6m Tilt'` for local/international general (`'20ft DC'` for maritime general).

- [ ] **Step 8: Run `calculator.test.ts` to verify pass**
  Run: `npx vitest run src/lib/calculator.test.ts`
  Expected: PASS (all 8+ tests green).

- [ ] **Step 9: Write failing tests in `src/i18n/translations.test.ts`**
  ```ts
  // 1. Recursive key equality across TRANSLATIONS.tk, TRANSLATIONS.ru, TRANSLATIONS.en (100% identical key paths)
  // 2. Zero empty or whitespace-only string values in any locale
  // 3. TK dictionary contains all Turkmen diacritics [Ä, Ö, Ü, Ý, Ž, Ş, Ç, Ň] (case-insensitive)
  // 4. Review Focus: Zero Romanian U+0218 (Ș) or U+0219 (ș) anywhere in TRANSLATIONS.tk
  // 5. Review Focus: resolveInitialLang('ru') === 'ru', resolveInitialLang('en') === 'en',
  //    resolveInitialLang('de') === 'tk', resolveInitialLang('') === 'tk', resolveInitialLang(null) === 'tk'
  ```

- [ ] **Step 10: Run `translations.test.ts` to verify failure**
  Run: `npx vitest run src/i18n/translations.test.ts`
  Expected: FAIL.

- [ ] **Step 11: Implement `src/i18n/translations.ts` and `src/i18n/LanguageContext.tsx`**
  - `src/i18n/translations.ts`: strongly typed `TranslationSchema` covering `meta`, `nav`, `hero`, `directions`, `corridors`, `workflow`, `calculator`, `form`, `footer`, `modes`, `cargoTypes`, `a11y`. Use exact copy from Spec §5 & §7 (`Ugurlar`, `Koridorlar`, `Iş tertibi`, `Hasaplaýjy`, `Hazar deňzinden dünýäniň ähli nokatlaryna`, `Ýük bahasyny hasapla`, `Ýerli daşamalar`, `Halkara daşamalar`, `Deňiz daşamalary`, `Ýüzlenme ibermek`, fictional addresses/contacts).
  - `src/i18n/LanguageContext.tsx`: initializes via `resolveInitialLang` inside `try/catch` around `window.localStorage.getItem('hazarline.lang')`; `useEffect` syncs `localStorage.setItem`, `document.documentElement.lang = lang`, `document.title = t.meta.title`, and `<meta name="description">`.

- [ ] **Step 12: Run all Task 2 tests and commit**
  Run: `npx vitest run src/lib/geo.test.ts src/lib/calculator.test.ts src/i18n/translations.test.ts`
  Expected: PASS.
  ```bash
  git add src/data/ src/lib/geo.ts src/lib/geo.test.ts src/lib/calculator.ts src/lib/calculator.test.ts src/i18n/
  git commit -m "feat: add hubs, routes, earth mask, geo math, freight calculator, and TK/RU/EN i18n"
  ```

---

### Task 3: WebGL Infrastructure & Hero 3D Globe Scene (`three-globe-dev`)

**Files:**
- Create: `src/lib/webgl.ts`
- Create: `src/hooks/useViewportActive.ts`
- Create: `src/hooks/useMediaQuery.ts`
- Create: `src/components/three/SafeCanvas.tsx`
- Create: `src/components/three/HeroGlobeScene.tsx`
- Create: `src/components/three/fallbacks/GlobeFallbackSvg.tsx`

**Interfaces:**
- Consumes:
  - `src/types/domain.ts`: `GlobeLayer`, `Lang`, `HeroGlobeSceneProps`, `SafeCanvasProps`.
  - `src/data/hubs.ts`: `HUBS`, `HUB_MAP`.
  - `src/data/routes.ts`: `GLOBE_ROUTES`.
  - `src/lib/geo.ts`: `latLonToVector3`, `createArcCurve`, `generateFibonacciLandPoints`.
- Produces:
  - `src/lib/webgl.ts`: `isWebGLAvailable(): boolean`, `useReducedMotion(): boolean`.
  - `src/hooks/useViewportActive.ts`: `useViewportActive(ref: RefObject<Element | null>, rootMargin?: string): boolean` (default `'150px 0px'`).
  - `src/hooks/useMediaQuery.ts`: `useMediaQuery(query: string): boolean`.
  - `src/components/three/SafeCanvas.tsx`: `export function SafeCanvas(props: SafeCanvasProps): JSX.Element`.
  - `src/components/three/HeroGlobeScene.tsx`: `export default function HeroGlobeScene(props: HeroGlobeSceneProps): JSX.Element` (default export for `React.lazy`).
  - `src/components/three/fallbacks/GlobeFallbackSvg.tsx`: `export function GlobeFallbackSvg(props: { activeLayer: GlobeLayer; lang: Lang; className?: string }): JSX.Element`.

- [ ] **Step 1: Implement `src/lib/webgl.ts`, `src/hooks/useViewportActive.ts`, and `src/hooks/useMediaQuery.ts`**
  - `isWebGLAvailable()`: cached check creating an offscreen `<canvas>` and testing `getContext('webgl2') || getContext('webgl')` inside `try/catch`; returns `false` in SSR or headless environments without WebGL.
  - `useReducedMotion()`: subscribes to `window.matchMedia('(prefers-reduced-motion: reduce)')` with cleanup.
  - `useViewportActive(ref, rootMargin = '150px 0px')`: `IntersectionObserver` returning boolean; defaults to `true` if `IntersectionObserver` is unavailable.
  - `useMediaQuery(query)`: subscribes to `window.matchMedia(query)` with cleanup.

- [ ] **Step 2: Implement `src/components/three/SafeCanvas.tsx`**
  - Renders `fallback` if `!isWebGLAvailable()` or `contextLost === true` or an internal React ErrorBoundary catches a WebGL render error.
  - Sets `<Canvas aria-hidden="true" frameloop={!active ? 'never' : reducedMotion ? 'demand' : 'always'} dpr={isMobile ? [1, 1.25] : [1, 1.5]} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} camera={camera} ...>`.
  - In `onCreated({ gl })`: attaches `webglcontextlost` (`e.preventDefault(); setContextLost(true)`) and `webglcontextrestored` (`setContextLost(false)`) listeners with cleanup on unmount.
  - Includes an inner `<DemandInvalidator active={active} reducedMotion={reducedMotion} invalidateKey={invalidateKey} />` component calling `useThree((s) => s.invalidate)()` whenever `active` becomes `true` or `invalidateKey` changes while `reducedMotion` is `true` (prevents blank frame on `never -> demand`).

- [ ] **Step 3: Implement `src/components/three/fallbacks/GlobeFallbackSvg.tsx`**
  - Branded 2D vector schematic of the Caspian hub (`#0A1633` / `#172E64` / `#FF6340`) showing radial meridian grid, Caspian coastline silhouette, `Türkmenbaşy` & `Aşgabat` pulsing coral rings, and layer-filtered route arcs (`sea` coral solid, `land` `#6BA3FF` dashed) with localized hub labels from `HUB_MAP[id].name[lang]`.

- [ ] **Step 4: Implement `src/components/three/HeroGlobeScene.tsx` (default export)**
  - Uses `useViewportActive`, `useReducedMotion`, `useMediaQuery('(max-width: 767px), (pointer: coarse)')`, and `SafeCanvas` with `<GlobeFallbackSvg />` fallback and `invalidateKey={`${activeLayer}-${lang}`}`.
  - Container applies `touch-action: pan-y` on mobile (no pointer capture); on desktop supports horizontal mouse drag (`e.pointerType === 'mouse'`) with inertia + subtle cursor tilt (`±0.12 rad`), wheel zoom disabled.
  - Globe (`R = 2.2`, desktop `position-x = 1.05`, mobile `0`):
    1. Core sphere `SphereGeometry(R * 0.992, 48, 48)` (`MeshBasicMaterial` `#0C1B3D`).
    2. Continent dot cloud (`THREE.Points`, `4500` desktop / `2000` mobile via `generateFibonacciLandPoints`, `#4A78CC`, size `0.032`).
    3. Fresnel atmosphere (`SphereGeometry(R * 1.12, 48, 48)`, `BackSide`, `AdditiveBlending`, `depthWrite: false`, `pow(0.68 - dot(normal, viewDir), 3.0)` `#2B5BC4` × `0.55`).
    4. Route arcs (`TubeGeometry` along `createArcCurve` for every leg in `GLOBE_ROUTES`): custom `ShaderMaterial` with base `#3B66B8` (0.35 opacity) + animated pulse (`#FF6340 → #FFA088` for `kind === 'sea'`, `#6BA3FF` dashed/pulse for `kind === 'land'`); inactive layers fade smoothly to `0.08` opacity; pulse freezes when `reducedMotion === true`.
    5. Hub markers: `turkmenbashy` & `ashgabat` coral `#FF6340` spheres + pulsing `RingGeometry`; destination hubs `#FFFFFF` spheres + coral ring. `<Html>` labels from `HUB_MAP[id].name[lang]` capped at ≤ 8 visible hubs for the active layer, visibility checked via front-hemisphere `dot(nodeNormal, cameraDir) > 0.15` (no `occlude` raycast).
    6. Smooth camera zoom & orientation lerp in `useFrame`: `ALL / INTERNATIONAL / MARITIME` → `z = 6.2` (desktop) / `7.0` (mobile) focused on `40°N, 55°E`, auto-rotate `0.06 rad/s`; `LOCAL` → `z = 3.9` (desktop) / `4.6` (mobile) focused on `39.0°N, 58.0°E`, auto-rotate `0.015 rad/s` (`0` when `reducedMotion`).
  - Disposes all procedural geometries and materials on unmount.

- [ ] **Step 5: Verify compilation and commit**
  Run: `npx tsc --noEmit src/lib/webgl.ts src/hooks/useViewportActive.ts src/hooks/useMediaQuery.ts src/components/three/SafeCanvas.tsx src/components/three/fallbacks/GlobeFallbackSvg.tsx` (full project `tsc --noEmit` runs in Task 6).
  ```bash
  git add src/lib/webgl.ts src/hooks/ src/components/three/SafeCanvas.tsx src/components/three/HeroGlobeScene.tsx src/components/three/fallbacks/GlobeFallbackSvg.tsx
  git commit -m "feat: add SafeCanvas WebGL wrapper and procedural Hero 3D Globe scene"
  ```

---

### Task 4: Directions 3D Stage & 3 Procedural Models (`three-stage-dev`)

**Files:**
- Create: `src/components/three/DirectionsStageScene.tsx`
- Create: `src/components/three/models/ContainerShip.tsx`
- Create: `src/components/three/models/IsoContainer.tsx`
- Create: `src/components/three/models/FreightTruck.tsx`
- Create: `src/components/three/fallbacks/DirectionFallbackSvg.tsx`

**Interfaces:**
- Consumes:
  - `src/types/domain.ts`: `TransportMode`, `Lang`, `DirectionsStageSceneProps`.
  - `src/components/three/SafeCanvas.tsx`: `SafeCanvas`.
  - `src/lib/webgl.ts`: `useReducedMotion`.
  - `src/hooks/useViewportActive.ts`: `useViewportActive`.
  - `src/hooks/useMediaQuery.ts`: `useMediaQuery`.
- Produces:
  - `src/components/three/DirectionsStageScene.tsx`: `export default function DirectionsStageScene(props: DirectionsStageSceneProps): JSX.Element` (default export for `React.lazy`).
  - `src/components/three/fallbacks/DirectionFallbackSvg.tsx`: `export function DirectionFallbackSvg(props: { activeMode: TransportMode; lang: Lang; className?: string }): JSX.Element`.

- [ ] **Step 1: Implement `src/components/three/models/ContainerShip.tsx`**
  - Props: `{ isMobile: boolean; reducedMotion: boolean }`.
  - Procedural hull (`ExtrudeGeometry`: bow wedge + midship + stern, `#0E1F47`, coral waterline `#FF6340`, deck `#1C356E`), tiered bridge superstructure (`#E8EEF7`, glazing `#0A1633`, radar mast, funnel with `#FF6340` band), `InstancedMesh` deck containers (up to 45 modules in 3–4 tiers, colors `#172E64`, `#26498F`, `#FF6340`, `#D8E2F2`).
  - Procedural sea `PlaneGeometry(14, 14, isMobile ? 24 : 48, isMobile ? 24 : 48)` with custom vertex shader (3 layered sine/Gerstner waves on `uTime`) and fragment shader (`#0A1633 → #172E64` gradient, pale wave crests, radial edge fade-out).
  - Gentle roll/pitch (`±0.035 rad`) synced to wave phase; static when `reducedMotion === true`. Dispose geometries/materials on unmount.

- [ ] **Step 2: Implement `src/components/three/models/IsoContainer.tsx`**
  - Props: `{ reducedMotion: boolean }`.
  - Exact 40ft HC proportions (`4.0 × 0.96 × 0.82`), frame beams & corner castings (`#0E1F47`, `metalness: 0.65`, `roughness: 0.35`), end doors with 4 metallic locking bars (`CylinderGeometry`, `#9FB3D9`), floating podium frame with coral corner brackets.
  - Procedural `CanvasTexture` (`512×256`): vertical corrugation `bumpMap`/`roughnessMap` + color map (`#172E64`) with `HAZAR LINE`, `HLTU 408219 0`, `45G1`, `MAX GROSS 32,500 KG`. MUST `await Promise.all([document.fonts.load('800 44px "Manrope Variable"'), document.fonts.load('600 22px "JetBrains Mono Variable"')])` before drawing and set `texture.needsUpdate = true` (re-draw once fonts resolve; never use drei `<Text>`).
  - Subtle vertical hover `y = 0.08 * sin(t)` when `!reducedMotion`. Dispose textures/geometries/materials on unmount.

- [ ] **Step 3: Implement `src/components/three/models/FreightTruck.tsx`**
  - Props: `{ reducedMotion: boolean }`.
  - Sculpted low-poly cab (`ExtrudeGeometry`, `#172E64`), dark panoramic windshield (`#0A1633`), emissive coral headlight strip (`#FF6340`), chassis/fuel tanks (`#2A4173`), 13.6m semi-trailer (`#E8EEF7`) with coral stripe and `HAZAR LINE` `CanvasTexture` (awaiting `document.fonts.load`), rear underrun bar & tail lights (`#FF6340`), 5 axles (`CylinderGeometry` tires `#080F24` + rims `#5B73A1`) rotating proportionally to road speed.
  - Highway strip shader with scrolling dashed markings (`#FF6340` / `#3B66B8`) and radial fade-out; frozen when `reducedMotion === true`. Dispose textures/geometries/materials on unmount.

- [ ] **Step 4: Implement `src/components/three/fallbacks/DirectionFallbackSvg.tsx`**
  - Crisp isometric technical SVG illustrations in `#0A1633 / #172E64 / #FF6340 / #E8EEF7` switching cleanly between `'local'` (freight truck), `'international'` (40ft HC ISO container `HLTU 408219 0`), and `'maritime'` (container ship on wave lines).

- [ ] **Step 5: Implement `src/components/three/DirectionsStageScene.tsx` (default export)**
  - Uses `useViewportActive`, `useReducedMotion`, `useMediaQuery('(max-width: 767px), (pointer: coarse)')`, and `SafeCanvas` with `<DirectionFallbackSvg />` fallback and `invalidateKey={`${activeMode}-${lang}`}`.
  - Shared lighting rig from Spec §6: `ambientLight` (`#8FB2E8`, `0.55`), key `directionalLight` (`#FFFFFF`, `1.8`, `[6, 8, 6]`), rim `directionalLight` (`#FF6340`, `0.9`, `[-6, 3, -5]`), `hemisphereLight` (`#3B66B8`, `#0A1633`, `0.6`), and fading technical grid at `y = -1.1`.
  - Mounts all 3 model groups simultaneously; `useFrame` smoothly damps `scale` (`0.82 ↔ 1.0`, `0` when hidden), `position.y` (`-0.35 ↔ 0`), and `rotation.y` (~`0.45s`), toggling `group.visible = scale > 0.02` so inactive models cost zero draw calls. Under `reducedMotion`, snaps immediately to target state.
  - Desktop mouse parallax (`±0.28 rad` Y, `±0.08 rad` X) within stage container; disabled on mobile (`touch-action: pan-y`).

- [ ] **Step 6: Commit Task 4**
  ```bash
  git add src/components/three/DirectionsStageScene.tsx src/components/three/models/ src/components/three/fallbacks/DirectionFallbackSvg.tsx
  git commit -m "feat: add Directions 3D stage and procedural Ship, ISO Container, and Truck models"
  ```

---

### Task 5: Madar UI Layout, Interactive Sections & App Assembly (`ui-sections-dev`)

**Files:**
- Create: `src/components/ui/BrandLogo.tsx`
- Create: `src/components/ui/LanguageSwitcher.tsx`
- Create: `src/components/ui/WorkflowDiagramSvg.tsx`
- Create: `src/components/layout/Header.tsx`
- Create: `src/components/layout/Footer.tsx`
- Create: `src/components/sections/HeroSection.tsx`
- Create: `src/components/sections/DirectionsSection.tsx`
- Create: `src/components/sections/CorridorsSection.tsx`
- Create: `src/components/sections/WorkflowSection.tsx`
- Create: `src/components/sections/CalculatorSection.tsx`
- Create: `src/App.tsx`

**Interfaces:**
- Consumes:
  - `src/types/domain.ts`: all shared types.
  - `src/data/hubs.ts`: `HUB_MAP`, `DOMESTIC_HUBS`, `DESTINATION_HUBS`.
  - `src/data/routes.ts`: `CORRIDOR_TABLE_ROWS`, `GLOBE_ROUTES`.
  - `src/lib/calculator.ts`: `calculateRoute`, `getAvailableModes`.
  - `src/i18n/LanguageContext.tsx`: `LanguageProvider`, `useLanguage`.
  - `src/hooks/useMediaQuery.ts`: `useMediaQuery`.
  - `src/lib/webgl.ts`: `useReducedMotion`.
  - `src/components/three/HeroGlobeScene.tsx` (via `React.lazy`), `src/components/three/fallbacks/GlobeFallbackSvg.tsx`.
  - `src/components/three/DirectionsStageScene.tsx` (via `React.lazy`), `src/components/three/fallbacks/DirectionFallbackSvg.tsx`.
- Produces: Complete assembled application in `src/App.tsx` using internal preset shape `CalculatorPreset = { originId?: HubId; destinationId?: HubId; preferredMode?: TransportMode | 'auto' }` passed via `onSelectCalculatorPreset(preset: CalculatorPreset): void`.

- [ ] **Step 1: Implement UI primitives (`BrandLogo.tsx`, `LanguageSwitcher.tsx`, `WorkflowDiagramSvg.tsx`)**
  - `BrandLogo.tsx`: geometric SVG mark (3 route bars forming "H" + `#FF6340` hub dot) + `HAZAR LINE` (`Manrope 800`, `tracking-[0.08em]`).
  - `LanguageSwitcher.tsx`: `TK | RU | EN` segmented control with `framer-motion` `layoutId` pill (disabled animation under `useReducedMotion`), `aria-pressed` per button, keyboard accessible.
  - `WorkflowDiagramSvg.tsx`: 4 crisp technical SVG diagrams (Door/Ashgabat Hub, Port/Türkmenbaşy Terminal, Sea/Corridor Transit, Door/Destination Delivery) in `#0A1633 / #172E64 / #FF6340`.

- [ ] **Step 2: Implement `Header.tsx` and `Footer.tsx`**
  - `Header.tsx`: fixed `h-[72px]` dark glass bar (`bg-[#0A1633]/85 backdrop-blur-md border-b border-[rgba(159,179,217,0.18)]`), left `BrandLogo` (`#hero`), center 4 nav links (`#directions`, `#corridors`, `#workflow`, `#calculator`), right `LanguageSwitcher` + coral CTA button (`bg-[#FF6340] hover:bg-[#E8502E] text-[#0A1633] font-bold`). Mobile drawer menu with Escape-to-close and accessible `aria-expanded`.
  - `Footer.tsx` (`id="contacts"`): dark `#0A1633`, BrandLogo + descriptor, Offices column (`Arçabil şaýoly 142, Aşgabat 744000, Türkmenistan`; `Türkmenbaşy Halkara Deňiz Porty, Terminal B-04, Balkan welaýaty`), Contacts column (`+993 12 00-48-20`, `dispatch@hazarline.tm`, `hazarline.tm`, `24/7`), Navigation + `LanguageSwitcher`, bottom bar `© 2026 HAZAR LINE` + demo contacts notice.

- [ ] **Step 3: Implement `HeroSection.tsx` and `DirectionsSection.tsx`**
  - `HeroSection.tsx` (`id="hero"`): dark `#0A1633`, `min-h-[100svh]`, eyebrow `CASPIAN MULTIMODAL HUB · 40.02°N 52.95°E`, fluid H1 (`clamp(2.5rem, 5.2vw, 4.75rem)`), 2-line lead, primary coral CTA (`#FF6340` with `#0A1633` text → `#calculator`) + secondary outline button (`#directions`), interactive globe layer switcher (`ALL / LOCAL / INTERNATIONAL / MARITIME`) with `layoutId` pill + compact HUD showing active route count & primary hub. Lazy-loads `HeroGlobeScene` inside `<Suspense fallback={<GlobeFallbackSvg ... />}>`.
  - `DirectionsSection.tsx` (`id="directions"`): light `#F7F9FC` section. Uses `useMediaQuery('(min-width: 1024px)')`:
    - `>= 1024px`: 2-column grid with left sticky dark `#0A1633` `rounded-2xl` 3D stage (`sticky top-[88px]`) + right 3 editorial cards (`01 / LOCAL`, `02 / INTL`, `03 / SEA`) with `IntersectionObserver` (`rootMargin: '-35% 0px -35% 0px'`) scroll-sync.
    - `< 1024px`: non-sticky compact `h-[280px]` 3D stage on top + segmented tabs (`Ýerli / Halkara / Deňiz`) + cards below (click-only switching, no sticky, no scroll-sync).
    - Each card has 3 technical metrics (`tabular-nums`) and a "Calculate this mode" CTA calling `onSelectCalculatorPreset({ preferredMode: mode })` and scrolling to `#calculator`. Lazy-loads `DirectionsStageScene` with `<DirectionFallbackSvg />` Suspense fallback.

- [ ] **Step 4: Implement `CorridorsSection.tsx` and `WorkflowSection.tsx`**
  - `CorridorsSection.tsx` (`id="corridors"`): dark gradient `#0A1633 → #172E64`, 4 monumental KPI stats (`14+`, `48h`, `98.4%`, `24/7` in `JetBrains Mono` / `Manrope 800` `tabular-nums`), filterable corridors matrix (`ALL / MARITIME / INTERNATIONAL / LOCAL`) from `CORRIDOR_TABLE_ROWS` with Route, Mode badge, Transit Days, Frequency, and "To Calculator" button calling `onSelectCalculatorPreset({ originId, destinationId, preferredMode: mode })`.
  - `WorkflowSection.tsx` (`id="workflow"`): light `#FFFFFF`/`#F7F9FC`, interactive 4-step Door–Port–Sea–Door tabs with visual progress bar and `<WorkflowDiagramSvg step={activeStep} />`.

- [ ] **Step 5: Implement `CalculatorSection.tsx` and `App.tsx`**
  - `CalculatorSection.tsx` (`id="calculator"`): light `#F7F9FC` with dark `#0A1633` live-result panel:
    - Left panel: `origin` select (`DOMESTIC_HUBS`), `destination` select (`DESTINATION_HUBS` filtered so `id !== originId`; changing `originId` to match `destinationId` auto-picks first valid destination), `mode` buttons (`auto`, `local`, `international`, `maritime` — unavailable modes marked `disabled` with explanatory hint), `cargoType` selector (`general`, `container`, `reefer`, `oversized`), `weightTons` numeric input + range slider (`0.5..100`, step `0.5`).
    - Right panel (`#0A1633`): live route chain with localized hub names (`origin → via... → destination`), resolved mode & equipment suggestion, transit days range, USD price range (`tabular-nums`) + non-offer disclaimer, and coral CTA "Submit Inquiry for This Route".
    - Demo inquiry form: Name (required, trimmed length ≥ 2), Company (optional), Phone or Email (required, regex validation for email or phone with ≥ 7 digits), Comment (optional). Inline validation errors on empty/invalid submit; valid submit simulates `350ms` processing, displays success card with generated `HL-2026-XXXX` ID, route summary, explicit static-demo notice, and "New Calculation" reset button.
  - `App.tsx`: wraps app in `<LanguageProvider>` (and `<MotionConfig reducedMotion="user">`), manages shared calculator preset state (`originId`, `destinationId`, `preferredMode`) passed to `DirectionsSection`, `CorridorsSection`, and `CalculatorSection`, and renders `Header` → `<main>` (`HeroSection`, `DirectionsSection`, `CorridorsSection`, `WorkflowSection`, `CalculatorSection`) → `Footer`.

- [ ] **Step 6: Commit Task 5**
  ```bash
  git add src/components/ui/ src/components/layout/ src/components/sections/ src/App.tsx
  git commit -m "feat: implement Madar-inspired layout, interactive sections, calculator UI, and App assembly"
  ```

---

### Task 6: Integration Verification, Cross-Vendor Review & GitHub Pages Build/Deploy

**Files:**
- Verify all files across Tasks 1–5 (fix any integration defects found).
- Verify: `dist/index.html`, `dist/assets/*`, `.github/workflows/deploy.yml`.

**Interfaces:**
- Consumes: Integrated `feat/hazar-line-site` branch containing Tasks 1–5.
- Produces: Verified production build, browser visual & functional sign-off, cross-vendor review sign-off, and GitHub Pages deployment.

- [ ] **Step 1: Run full typecheck and unit test suite**
  Run: `npm run typecheck && npm test`
  Expected: `tsc --noEmit` exits 0 with 0 errors; `vitest run` passes 100% of tests in `geo.test.ts`, `calculator.test.ts`, and `translations.test.ts`.

- [ ] **Step 2: Build with GitHub Pages subpath and verify paths & bundle budgets**
  Run: `VITE_BASE_PATH="/Cargo/" npm run build`
  Verify:
  - `dist/index.html` contains `/Cargo/assets/` and `/Cargo/favicon.svg`, and zero bare `"/assets/` or `"/favicon.svg` references.
  - Gzip sizes: shell/UI `<= 260 KB`, `three-vendor` `<= 320 KB`, total `<= 650 KB`.

- [ ] **Step 3: Run browser verification (Desktop `1440×900` & Mobile `390×844`)**
  Serve `dist/` (`npm run preview`) and verify:
  - 0 console errors, 0 `pageerror`, 0 HTTP 404s.
  - Default load is `TK` (`<html lang="tk">`); switching to `RU` and `EN` updates all sections and persists across reload; `document.fonts` confirms `Manrope Variable` and `Inter Variable` loaded; Turkmen glyphs `Ä, Ö, Ü, Ý, Ž, Ş, Ç, Ň` render cleanly without font fallback.
  - Hero 3D globe renders Caspian region & arcs; switching `ALL / LOCAL / INTERNATIONAL / MARITIME` updates arcs and zooms into Turkmenistan on `LOCAL`.
  - Directions 3D stage switches Ship / ISO Container / Truck via scroll & click on desktop (`1440×900`), and via compact non-sticky tabs (`280px`) on mobile (`390×844`) with unobstructed vertical touch scrolling.
  - `prefers-reduced-motion: reduce` freezes continuous motion and still updates frame on layer/mode switch.
  - WebGL-disabled environment renders 2D SVG fallbacks cleanly with zero crash.
  - Calculator live-updates price/days; empty form submit shows validation errors; valid submit shows `HL-2026-XXXX` success state.

- [ ] **Step 4: Cross-vendor code review & final cleanup**
  - Run an independent review of the diff against Global Constraints and Review Focus items 1–5; fix any findings and re-run `npm run typecheck && npm test && VITE_BASE_PATH="/Cargo/" npm run build`.

- [ ] **Step 5: Merge to `main` and deploy to GitHub Pages**
  - Merge `feat/hazar-line-site` into `main` (fast-forward or clean merge), push to GitHub, confirm GitHub Actions `deploy.yml` succeeds and live Pages URL loads cleanly with 0 404s.

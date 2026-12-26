# Universal React Native Base — branch base

This branch is the reusable application starter extracted from the current EveSense application on 26/12/2026. The complete product and its tests remain on main. The archive/base/pre-evesense tag is a reference for the original appearance, not the source of the current UI implementations.

## Start a new product

    git clone --branch base --single-branch git@github.com:Tunhoclaptrinh/App-CrossPlatform.git MyNewApp
    cd MyNewApp
    corepack pnpm install --frozen-lockfile
    pnpm start
    pnpm android

Keep the React Native project at the repository root. Rename display/bundle identifiers and configure your own endpoints before creating a product. This branch contains no configured EveSense account, webhook, workflow catalog or task domain. The unused llama.rn product dependency is excluded; generic media/device libraries remain. Local runtime configuration can be copied from .env.example when needed.

## Reusable layers

| Layer | Source |
|---|---|
| Application shell and module demos | App.tsx, src/navigation, src/screens/Home, Details, LayoutLab |
| Current shared UI | src/components/common — 48 component directories |
| Interactive component catalog | Details/components/StorybookShowcase — 33 preview entries |
| Shared tokens/materials | src/constants and src/themes/core |
| Original base appearance | src/themes/presets/default.ts |
| EveSense appearance preset | src/themes/presets/evesense.ts |
| Single persisted global state | src/hooks/useAppStore.ts |
| Derived theme | src/hooks/useThemeMode.ts |
| Generic device/media ports | src/services/device; media recording/image helpers under device/media |

Select “Base gốc” or “EveSense” in the Home preset picker. A preset changes appearance preferences, not product functionality or language/account state. Reset restores the selected preset; individual controls remain available in Theme Studio.

Original defaults are light + Apple Glass + Aurora + standard radius, sourced from archive/base/pre-evesense (089f2b7). EveSense defaults are dark + Liquid + minimal + smooth radius. Both use the same current components and token/resolver implementation.

## State and compatibility

Global state stays in one Zustand store with AsyncStorage persistence under @universal-base/store-v1. It is isolated from the product storage key. Cached user data does not authenticate a session. Hydration has loading/ready/error; a read failure does not write an empty replacement. Presets and their overrides persist together.

Existing imports from constants and the shared component API remain compatible. The default/EveSense presets contain appearance data only. Current device adapters retain their historical EveSenseDevice/EveSenseCapture/EveSenseCrypto native module names for binary compatibility; these names are implementation identifiers, not a dependency on product tasks or Gateway routes. Recording ports need per-product UI orchestration. Android/iOS capability gaps still require native testing.

## Validation

    npm run lint
    npx tsc --noEmit
    npm test -- --runInBand

Generic UI/device/service suites remain here. Product and mixed feature suites remain intact on main; they are outside this branch’s feature scope. Added theme tests verify preset selection/reset, hydration failure, persistence and domain boundaries. Passing Jest does not prove physical-device/iOS UAT.

## Documentation and changes

Read AGENTS.md, docs/CONVENTIONS.md, docs/BASE_REUSE.md and .agents/skills/react-native-base/SKILL.md before development. Preserve existing common APIs and controls. Update README, conventions and the skill whenever code changes. Do not commit personal configuration, secrets, generated builds, dependencies or private course archives.

main is the EveSense product; base is the reusable starter. Develop new products from base and promote common fixes deliberately; do not overwrite main with the domain-free base or duplicate common components per theme.

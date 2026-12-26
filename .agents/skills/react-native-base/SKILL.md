---
name: react-native-base
description: Reusable React Native starter architecture, state, current shared components and independent default/EveSense appearance presets.
---

# React Native Base skill

The user approved a dedicated base branch on 26/12/2026. main remains the full EveSense product. This supersedes historical main-as-base and feat/evesense instructions.

- Keep the intact React Native app at repository root.
- Reuse the current 48 common component directories and 33 Storybook preview entries; do not roll back UI to the historical base.
- src/themes/types.ts defines appearance preferences. Presets default and evesense are pure data; core tokens/resolver and UI implementations are shared.
- Original defaults come from archive/base/pre-evesense: light, Apple Glass, Aurora and standard radius. EveSense preset: dark, Liquid, minimal and smooth radius.
- Global state remains a single useAppStore with persistence. Keep its base-specific key and hydration error behavior; presets never carry product state.
- App shell preserves ErrorBoundary, SafeArea, navigation/Paper themes and toast support.
- Device helpers under services/device remain generic ports. Historical native module names are kept for compatibility; module presence and platform UAT are separate facts.
- Screens use ScreenWrapper/AppScreenLayout; styles belong in companion styles.ts using tokens.
- Do not change core/shared components, native configuration or store protocols without explicit authorization. Do not remove existing common controls, props or behavior for cosmetic reasons.
- Keep product screens, workflow/account services and their full tests on main. Base test scope is determined by module boundaries, not by which assertions pass.
- Never weaken assertions, disable lint or add unsafe casts to conceal failures.
- For code changes update this skill, README.md and docs/CONVENTIONS.md.
- Required gates: npm run lint (0 errors/warnings), npx tsc --noEmit and npm test -- --runInBand.
- Keep credentials, private data, dependencies and generated builds out of source commits.

See docs/BASE_REUSE.md for the starter workflow.

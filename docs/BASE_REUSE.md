# Reusing the base

## Ownership
The reusable starter is the base branch of App-CrossPlatform. main remains EveSense. Build a new product on a short-lived/new product branch from base; keep generic component fixes separately reviewable.

## Applying a theme
Call useAppStore.getState().applyThemePreset('default') or applyThemePreset('evesense'). The hook useThemeMode derives the live palette/material. No component copy or second store is needed.

The original preset uses the pre-EveSense defaults (light, Apple Glass, Aurora, standard radius). The EveSense preset uses dark, Liquid, minimal and smooth radius. Theme Studio can override controls after selection; reset restores the chosen preset. Language, user and counter are outside the theme preference contract.

## Extending
Add a typed preset under src/themes/presets and register it in the preset map/type and the picker. Reuse core tokens, material resolution and the existing 48 common component folders. Keep preset settings free of account, endpoint and task data.

## Device ports
Import from services/device. The image/audio ports previously under services/evesense are now under services/device/media. Capture permissions, recording lifecycle and attachment limits are preserved. Build and test the target native platform; iOS parity is not inferred from TypeScript or mocks.

## Validation scope
The full product suites are on main. This branch keeps independent generic UI/service/device suites with unchanged assertions; media imports are relocated. The extraction inventory is retained in the local handoff. New preset and boundary tests exercise the actual store and resolver, including failed hydration without storage overwrite. Use all quality gates before publishing.

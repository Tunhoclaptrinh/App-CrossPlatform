# Base conventions — 26/12/2026

## Branches and scope
- main preserves the full EveSense product; base is the reusable starter authorized by the owner.
- Base retains current shared components; the historical base tag supplies original theme defaults only.
- Product screens/services/types/workflow metadata stay on main. The generic starter has Home, Details, LayoutLab, Auth and SecuritySettings examples.
- Auth/security examples are demonstrations, not a configured production identity provider.

## Architecture
- Keep all cross-screen state in src/hooks/useAppStore.ts; do not create a theme store per preset.
- Theme types/presets/core are under src/themes. constants remains the compatibility token API.
- Default preset is light/apple-glass/aurora; EveSense preset is dark/liquid/minimal.
- Individual preferences and the selected preset persist under the base-specific storage key.
- Common UI never imports product tasks, accounts, workflow services or product navigation.
- App.tsx preserves ErrorBoundary, SafeAreaProvider, PaperProvider, ToastProvider and navigation theme synchronization.
- Screens compose ScreenWrapper or AppScreenLayout. Styles belong in companion styles.ts with shared design tokens.
- Native ports live under services/device; legacy native names are kept compatible and require separate platform validation.

## Preservation and validation
- No arbitrary removal of existing common props, icons or actions. Core changes need explicit task authorization.
- Do not weaken assertions, disable lint or add type escapes to make tests pass.
- Before committing code: npm run lint (0 errors/warnings), npx tsc --noEmit (0 errors), npm test -- --runInBand.
- Keep product tests on main; scope exclusions from base reflect the removed product domain, not passing/failing results.
- Update README.md, docs/CONVENTIONS.md and .agents/skills/react-native-base/SKILL.md with code changes.
- Keep personal data, credentials, private coursework and build/dependency output out of Git.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-11-02

### Added
- **Universal Automation Connections Architecture:**
  - Support for **Make.com**, **n8n**, **Zapier**, **Custom Webhooks**, and **Device (Local)**.
  - `ConnectionManager`: Integrated into `EveSenseSettingsScreen` with live ping test, branded platform badges, quick preset buttons (`+ Make.com`, `+ n8n`, `+ Zapier`), and edit/delete bottom sheet.
  - `dispatcher.ts`: Multimodal event dispatching engine (`testConnectionPing` and `dispatchTaskEvent`) supporting custom authentication headers (`Authorization`, `x-make-token`, `x-api-key`) with 8s/12s timeouts.
  - `QuickTaskEditorScreen`: Added "Đích tự động hóa" (Automation Destination) selector using `AppSelect` with live preview reflection.
  - `EveSenseHomeScreen`: Dynamic Confirmation Sheet now dynamically binds to configured connections and executes real HTTP dispatching with live status feedback.
  - Persistence & Fault Tolerance: `mutateStore` for atomic storage writes with rollback, and Zod `automationConnectionSchema` / `parseStoredConnections` with corrupted entry filtering.
  - Comprehensive Unit Tests: Added `__tests__/evesense-connections.test.ts` covering schema parsing, Zustand store actions, ping testing, task binding persistence, and webhook dispatching.

## [1.0.0] - 2026-11-02

### Added
- **Base UI Sync from `main`:**
  - Integrated `AppSwipeableRow` for list swipe actions with haptics and accessibility.
  - Added `colorContrast.ts` WCAG 2.2 color contrast utilities (`relativeLuminance`, `contrastRatio`, `readableOnColor`, `readableAccentColor`).
  - Added unit test suites `__tests__/color-contrast.test.ts`, `__tests__/swipeableRow.test.tsx`, `__tests__/android-runner.test.js`.
  - Added detailed release specification document at `docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md`.
- **EveSense Product Features:**
  - `EveSenseHomeScreen`: Smart Multimodal Viewport (Apple Liquid Glass), camera/mic capture trigger, profile carousel, quick task list with pin/unpin/move up/move down/run, and Dynamic Confirmation Sheet.
  - `TemplateLibraryScreen`: 3 official templates (Expense, Inventory, Calendar) with real-time interactive search expansion via `AppHeader`.
  - `TemplateDetailsScreen`: Structured breakdown of required inputs, destinations, requirements, costs, and install CTA.
  - `QuickTaskEditorScreen`: Form editor with Zod schema validation, Apple switches, live preview card, and unsaved changes protection (`usePreventRemove`).
  - `EveSenseSettingsScreen`: Theme mode switch (System/Light/Dark), Language switch (vi/en), haptics/reduce-motion controls, and Base UI shortcut.

### Changed
- **Pill Shape & Dynamic Island Unification:**
  - Updated `AppHeader.tsx` to default `islandRadius = borderRadius ?? BorderRadius.pill` (9999px) for `variant="floating-pill"`.
  - Updated `AppHeader/styles.ts` `dynamicIslandPill` to use `BorderRadius.pill` directly with Android `elevation: 2` (Light) and `elevation: 3` (Dark).
  - Updated `HeaderSearchRow.tsx` to default `islandRadius = BorderRadius.pill`.
  - Synchronized `AppSegmentedControl` so `variant="pill"` applies `BorderRadius.pill` to both outer track and active sliding thumb.
  - Enforced `BorderRadius.pill` on all primary action buttons (`AppButton`) across all 5 screens.
  - Symmetrically balanced `AppBottomNav` into 3 equal-width columns (33.333% each) with floating pill capsule geometry.
- **Light Mode High Contrast Tuning:**
  - Adjusted canvas background to clean slate `#F4F6F9` with minimal radial illumination.
  - Enhanced `AppCard variant="glass"` with hairline border `rgba(0,0,0,0.08)`, surface opacity `rgba(255,255,255,0.88)`, and Android `elevation: 1.5`.
  - Refined Viewfinder with translucent slate background and royal blue laser corner brackets.
  - Upgraded `textSecondary` contrast ratio to > 7.2:1 (`#475569`, WCAG AAA).

### Fixed
- Fixed header capsule radius not being fully rounded when rendered inside `AppScreenLayout`.
- Fixed segment thumb not applying pill radius when `variant="pill"` was set.
- Resolved documentation merge conflicts in `SKILL.md`, `README.md`, `CONVENTIONS.md`, and `DESIGN_SYSTEM_STANDARDS.md`.
- Fixed light mode low contrast across cards, viewfinder, and header surfaces.

---

*For detailed specifications, see [docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md](docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md).*


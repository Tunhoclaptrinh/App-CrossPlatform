---
name: react-native-base
description: Standard architectural patterns, unified state management, code conventions, and maintenance rules for this Universal React Native Base codebase.
---

# React Native Universal Base App Skill

This skill documents the conventions, directory structure, state protocols, and development workflows for this project. Any AI assistant or developer working on this codebase must follow these guidelines.

## 1. Project Directory Structure

- `src/assets/`: Static assets (images, custom icons, fonts). Export centrally via `src/assets/index.ts`.
- `src/constants/`:
  - `colors.ts`: Semantic color system (Light & Dark mode) and Palette (50–950).
  - `theme.ts`: Spacing (0–64), BorderRadius (none to pill), Typography, Shadows (cross-platform), Layout.
  - `appleTheme.ts`: Apple iOS 18 Cupertino System Colors (`AppleColors`) & Liquid Glass Tokens (`AppleGlassTokens`).
  - `config.ts`: AppConfig (version, build, API base URL, timeout, feature flags).
- `src/components/`:
  - `common/`: Reusable atomic UI. Each component is an isolated folder:
    - `AppText/`: `AppText.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppButton/`: `AppButton.tsx`, `styles.ts`, `types.ts`, `index.ts` (Agency-grade button: 7 variants, 3 sizes, left/right Lucide SVG icons, built-in tactile haptics).
    - `AppInput/`: `AppInput.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppCard/`: `AppCard.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppBadge/`: `AppBadge.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppLogo/`: `AppLogo.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppHeader/`: `AppHeader.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppSearchBar/`: `AppSearchBar.tsx`, `styles.ts`, `types.ts`, `constants.ts`, `index.ts`.
    - `AppCheckbox/`: `AppCheckbox.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppSwitch/`: `AppSwitch.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `ConfirmDialog/`: `ConfirmDialog.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `OfflineBanner/`: `OfflineBanner.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `OptimizedList/`: `OptimizedList.tsx`, `styles.ts`, `types.ts`, `constants.ts`, `index.ts`.
    - `ScreenWrapper/`: `ScreenWrapper.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `Skeleton/`: `Skeleton.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `EmptyState/`: `EmptyState.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `LoadingOverlay/`: `LoadingOverlay.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `ErrorBoundary/`: `ErrorBoundary.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `WidgetCard/`: `WidgetCard.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `GestureCard/`: `GestureCard.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `AppWebView/`: `AppWebView.tsx`, `styles.ts`, `types.ts`, `index.ts`.
    - `GlassCard/`: `GlassCard.tsx`, `styles.ts`, `types.ts`, `index.ts` (Apple Cupertino Liquid Glass UI).
  - `toast/`: In-app spring notification system (`ToastProvider.tsx`, `styles.ts`, `types.ts`, `index.ts`, `useToast`).
- `src/services/`:
  - `api/`: `apiClient.ts` for universal REST APIs & AI endpoints (`get`, `post`, `put`, `patch`, `delete`, `upload` multipart/form-data).
  - `realtime/`: `socketService.ts` for universal WebSocket connection, auto-reconnect, offline queue, and pub/sub.
  - `storage/`: `appStorage.ts` for AsyncStorage persistence, and `secureStorage.ts` for encrypted storage.
  - `database/`: `sqlite.ts` for ultra-fast C++ JSI relational database via `@op-engineering/op-sqlite`.
  - `file/`: `fileService.ts` for local document management (read, write, list, delete, JSON storage, and export via Native Share Sheet).
  - `biometrics/`: `biometricService.ts` for Fingerprint / Face ID authentication with interactive fallback.
  - `widget/`: `widgetBridgeService.ts` for exporting snapshot data to home screen widgets.
  - `update/`: `appUpdate.ts` for version tracking and update prompting.
- `src/types/`:
  - `api.ts`: Re-export API request & response types (`ApiResponse`, `ApiError`, `PaginatedResponse`, `AiChatRequest`, etc.).
  - `models.ts`: Core domain models (`User`, `MenuItem`).
  - `index.ts`: Re-export all type declarations.
- `src/hooks/`:
  - `useAppStore.ts`: **Unified Global Store (Zustand + AsyncStorage persistence)**:
    - Theme Mode (`themeMode`: `'system' | 'light' | 'dark'`, `setThemeMode`, `toggleTheme`)
    - Theme Style (`themeStyle`: `'default' | 'apple-glass'`, `setThemeStyle`, `toggleThemeStyle`)
    - Language (`language`, `setLanguage` -> auto syncs with `i18n`)
    - User session (`user`, `setUser`, `logout`)
    - Metrics (`counter`, `increment`, `reset`)
  - Gestures & Interaction:
    - `useSwipeGesture`: PanResponder 4-direction swipe detection.
    - `useDoubleTap`: Multi-tap gesture detection with threshold.
    - `useShakeDetection`: Hardware accelerometer shake detection with Haptic buzz & simulation.
  - Utilities & Performance:
    - `useNetworkStatus`: Internet connectivity detection with auto-recheck.
    - `useDebounce`: Delays state updates until typing/input stops.
    - `useThrottle`: Throttles high-frequency numeric/state updates.
    - `useThrottleCallback`: Throttles button actions to prevent duplicate spam clicks.
    - `useToggle`: Boolean state toggle.
    - `usePrevious`: Tracks previous render values.
  - Hardware & Device:
    - `useThemeMode`: Theme mode resolution.
    - `useKeyboard`: Keyboard visibility and height.
    - `useAppState`: App foreground/background lifecycle.
    - `useBackHandler`: Custom hardware back press handling.
    - `useDoubleBackExit`: Double-tap back exit guard for Android home screen.
  - Asynchronous:
    - `useAsync`: Handles loading, data, and error state for async promises.
  - In-App Toast:
    - `useToast`: Trigger in-app toast alerts from any component.
- `src/utils/`:
  - `id.ts`: `generateId` (UUID v4), `generateNanoId`, `generateShortCode`, `generateTimestampId`.
  - `crypto.ts`: `hashString` (SHA-256), `encryptString`, `decryptString` (symmetric cipher).
  - `image.ts`: `formatDataUri`, `validateImageSize`, `getImageExtension`, `generatePlaceholder`.
  - `file.ts`: `getMimeType`, `isImageFile`, `isDocumentFile`, `checkFileConstraints`.
  - `clipboard.ts`: `clipboardHelper.setString`, `clipboardHelper.getString`.
  - `browser.ts`: `browserHelper.openUrl`.
  - `haptics.ts`: Hardware tactile vibration feedback (`light`, `medium`, `heavy`, `success`, `error`, `cancel`) with Android runtime/manifest permission check guard (`android.permission.VIBRATE`) to avoid native Binder `SecurityException`.
  - `share.ts`: Native OS Share Sheet helper (`shareText`, `shareUrl`).
  - `permissions.ts`: Mobile runtime permissions helper (Camera, Photos, Notifications, Microphone, Location).
  - `helpers.ts`: Currency, date formatters.
  - `formatters.ts`: `removeVietnameseTones` (accent stripper for search), `timeAgo` (Vietnamese relative time), `truncate`, `formatFileSize`.
  - `validators.ts`: Regex-based fast validation (email, VN phone, password, url, numbers).
  - `schemas.ts`: Bilingual Zod schemas (`loginSchema`, `registerSchema`, `searchSchema`) and `validateWithZod(schema, data, t?)` UI error helper.
- `src/i18n/`: Multilingual system (vi, en) via `i18next` with structured namespaces (`common`, `validation`, `network`, `home`, `details`, `dialogs`, `splash`, `crypto`, `gestures`, `biometrics`, `widget`).
- `src/navigation/`: React Navigation v7 Native Stack (`AppNavigator`, `routes.ts`, `types.ts`, `linking.ts`).
- `src/screens/`: Feature screens (`Splash/`, `Home/`, `Details/`). Each screen has `Screen.tsx`, `styles.ts`, `index.ts`.

## 2. Mandatory Maintenance & Refactoring Rules

1. **Documentation Synchronization**:
   - Whenever you add, modify, or refactor code:
     - **MUST update** this file: `.agents/skills/react-native-base/SKILL.md`
     - **MUST update**: `docs/CONVENTIONS.md`
     - **MUST update**: `README.md`
2. **Component Isolation Protocol**:
   - Every reusable component must reside in its own folder under `src/components/common/ComponentName/` with separate `ComponentName.tsx`, `styles.ts`, `types.ts`, and `index.ts`.
3. **Crash Resilience & Error Boundary**:
   - `App.tsx` must always wrap the component tree with `<ErrorBoundary>` to catch unhandled JS render errors and prevent native app crashes.
4. **Unified Global State Protocol**:
   - All shared cross-screen state (Theme, Language, User, Tokens) must be managed centrally in `useAppStore`.
5. **Strictly No Inline Styles**:
   - Always create a companion `styles.ts` using `StyleSheet.create()`.
   - Use tokens from `@/constants` (`Spacing`, `BorderRadius`, `Colors`, `Typography`, `Shadows`).
6. **Quality Verification Rules**:
   - Always verify changes with:
     1. `npm run lint` (ESLint: must pass with 0 errors and 0 warnings)
     2. `npx tsc --noEmit` (TypeScript: must pass with 0 errors)
     3. `npm test` (Jest: all test suites must pass)

## 3. How to Use Common Features

### 3.1. Form Validation with Zod & Bilingual i18n
```typescript
import { validateWithZod, loginSchema } from '@/utils';
import { useTranslation } from 'react-i18next';

const { t } = useTranslation();

const handleLogin = () => {
  // Pass t translator to automatically translate error messages based on active language
  const result = validateWithZod(loginSchema, { email, password }, t);
  if (!result.success) {
    setFieldErrors(result.errors);
    return;
  }
};
```

### 3.2. ConfirmDialog Modal
```typescript
import { ConfirmDialog } from '@/components';

<ConfirmDialog
  visible={isOpen}
  title="Xóa bản ghi?"
  message="Hành động này không thể hoàn tác."
  destructive={true}
  confirmText="Xóa"
  onConfirm={handleDelete}
  onCancel={() => setIsOpen(false)}
/>
```

### 3.3. Requesting Device Permissions
```typescript
import { permissions } from '@/utils';

const handleScanQr = async () => {
  const hasPermission = await permissions.requestCamera();
  if (hasPermission) {
    // Open scanner
  }
};
```

### 3.4. High-Performance List
```typescript
import { OptimizedList } from '@/components';

<OptimizedList
  data={items}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => <ProductCard item={item} />}
  loading={isLoading}
  refreshing={isRefreshing}
  onRefresh={fetchLatestData}
/>
```

### 3.5. Device Vibration & Haptic Feedback
```typescript
import { haptics } from '@/utils';

// Trigger on button clicks, form toggles, or action completions
haptics.light();   // subtle tap
haptics.success(); // double light buzz for success
haptics.error();   // heavy buzz for validation failure
```

### 3.6. Local File I/O & Native Sharing
```typescript
import { fileService } from '@/services/file';

// Save and read files in SQLite JSI storage
await fileService.saveFile('report.txt', 'Content...');
const content = await fileService.readFile('report.txt');

// Save and read typed JSON
await fileService.saveJson('config.json', { theme: 'dark', version: 1 });
const config = await fileService.readJson<{ theme: string }>('config.json');

// Export or share file externally via OS Share Sheet
await fileService.exportFile('report.txt');
```

### 3.7. ID Generation & Data Encryption
```typescript
import { generateId, generateNanoId, cryptoHelper } from '@/utils';
import { secureStorage } from '@/services/storage';

// Generate UUID v4
const newId = generateId('order'); // order_3b241101-...

// Encrypt & Decrypt strings
const encrypted = cryptoHelper.encrypt('Secret_API_Key', 'my_key');
const decrypted = cryptoHelper.decrypt(encrypted, 'my_key');

// Transparent Encrypted Storage
await secureStorage.setItem('api_token', { token: 'xyz' });
const data = await secureStorage.getItem('api_token');
```

### 3.8. Smart Gestures (Touch & Device Motion Gestures: Swipe, Double Tap, Shake)
```typescript
import { useSwipeGesture, useDoubleTap, useShakeDetection } from '@/hooks';

// 1. 4-direction swipe responder (PanResponder)
const swipeHandlers = useSwipeGesture({
  onSwipeLeft: () => console.log('Swiped left'),
  onSwipeRight: () => console.log('Swiped right'),
});

// 2. Double tap gesture (<300ms)
const handleDoubleTap = useDoubleTap(() => {
  console.log('Double tapped!');
});

// 3. Device motion shake detection (with Cooldown & Haptic feedback)
const { shakeCount, lastShakeTime, simulateShake, resetShakeCount } = useShakeDetection({
  timeout: 1000,
  onShake: () => console.log('Phone shaken!'),
});
```

### 3.9. Biometric Authentication
```typescript
import { biometricService } from '@/services/biometrics';

const handleAuth = async () => {
  const result = await biometricService.authenticate({
    promptMessage: 'Xác thực vân tay hoặc Face ID',
  });
  if (result.success) {
    // Navigate to protected screen
  }
};
```

### 3.10. Widget Bridge Data Synchronization
```typescript
import { widgetBridgeService } from '@/services/widget';

// Synchronize app state snapshot for external home screen widget
await widgetBridgeService.syncWidgetData({
  activeCount: 15,
  headline: 'Universal Base App',
  status: 'online',
});
```

### 3.11. Apple Liquid Glass Cupertino Styling & Theme Toggle
```typescript
import { GlassCard } from '@/components';
import { AppleColors } from '@/constants/appleTheme';
import { useAppStore } from '@/hooks';

// Toggle between default Flat UI and Apple Liquid Glass UI
const { themeStyle, toggleThemeStyle } = useAppStore();

// Liquid Glass Card with specular highlight border and subtle glow
<GlassCard accentColor={AppleColors.systemBlue} glowEffect={true}>
  <AppText variant="subtitle">Frosted Glass Content</AppText>
</GlassCard>
```

### 3.12. Universal Real-Time WebSocket Communication
```typescript
import { socketService } from '@/services/realtime';

// Connect to WebSocket server with auto-reconnect & offline queue
socketService.connect('wss://echo.websocket.org');

// Subscribe to typed events
socketService.on('chat_message', (payload) => {
  console.log('Received message:', payload);
});

// Emit event (automatically queued if offline)
socketService.emit('send_chat', { text: 'Hello!' });

// Listen to connection state
const unsubscribe = socketService.onStateChange((state) => {
  console.log('Socket State:', state); // 'connected' | 'connecting' | 'disconnected'
});
```

### 3.13. Server-Compatible AES-256 Symmetric Encryption
```typescript
import { cryptoHelper } from '@/utils';

// Encrypt payload for backend (Node.js, Python, Java, Go)
const payload = cryptoHelper.encryptForServer('SensitiveData', 'SharedSecretKey');
console.log(payload.combined); // AESP256:iv:salt:ciphertext:tag

// Decrypt payload returned from backend
const decrypted = cryptoHelper.decryptFromServer(payload.combined, 'SharedSecretKey');
console.log(decrypted); // SensitiveData
```

### 3.14. Agency-Tier AppButton & Lucide SVG Icons Standard
```typescript
import { AppButton } from '@/components';
import { Save, Share2, Bell } from 'lucide-react-native';

// Standard Agency Button with Crisp SVG Icons (NO broken font square boxes [ ])
<AppButton
  title="Lưu Thay Đổi"
  variant="primary" // 'primary' | 'secondary' | 'outline' | 'tonal' | 'danger' | 'success' | 'ghost' | 'glass'
  size="md"         // 'sm' | 'md' | 'lg'
  leftIcon={<Save size={18} color="#FFFFFF" />}
  onPress={handleSave}
/>

<AppButton
  title="Chia Sẻ"
  variant="tonal"
  size="sm"
  leftIcon={<Share2 size={16} color={textColor} />}
  onPress={handleShare}
/>
```

### 3.15. Unified Global Theme Synchronization
- **Rule**: NEVER use React Native's `useColorScheme()` directly in individual components or screens. OS-level color scheme does not reflect in-app theme switches (Light/Dark/System) managed by `useAppStore`.
- **Standard**: Always import `useThemeMode()` from `@/hooks`. It resolves user preference from `useAppStore` with system fallback, ensuring 100% synchronized styling across all 20+ components without flickering or mismatched background colors.




### Jest with pnpm
- Keep `.pnpm/` traversable in `transformIgnorePatterns` so React Native and React Navigation sources are transformed under both npm and pnpm layouts.
- Atomic export tests must reflect the current public API: `GlassTile` and `AppleGlassCard` are the glass organisms; the removed `GlassCard` is not an export.

### StudyFlow / Practice 03 (October 2026)
- Entry: Splash → real Bottom Tabs (Overview, Courses, Timetable, Assignments, Profile), root Native Stack details plus StudyEditor and StudyDataTools. Routes pass IDs, not stale objects. Preserve legacy demo routes.
- Reuse the actual base UI: StudyPage composes ScreenWrapper/AppHeader/AppScrollView/ThemeStudioModal; StudyTabBar adapts AppBottomNav to tabPress (preventable) and tabLongPress. Mount the tab bar component via a renderer so hooks belong to the component. Study headers align left as requested, retaining other existing appearance options.
- Study horizontal content gutters use Spacing.base consistently across scroll/list screens. Use AppSegmentedControl for short course/status/language/session-kind choices; keep AppSelect for long or numerous options. Use short localized status filter labels; retain full status text on cards. Editor/profile save/cancel buttons stack vertically with fullWidth; multiline inputs use base card radii.
- StudyPage places AppHeader cleanly at the top of the viewport (non-overlay) and wraps content in ScreenWrapper, eliminating header text collisions and Android Skia font cache corruption. Content scrolls cleanly in its viewport above the floating bottom dock overlay. The bottom dock uses BottomTabBarHeightCallbackContext and StudyPage reads BottomTabBarHeightContext for content bottom padding. FlatList consumes StudyPage render-function insets and puts filters in ListHeaderComponent; never nest vertical scroll containers. AppScrollView indicators share these insets and iOS automatic content adjustment is disabled. StudySessionCard receives the centralized clock timestamp `now` from screens via `useStudyClock` rather than creating redundant per-card intervals.
- ONE AppleMeshBackground sits behind AppNavigator in Glass mode. StudyPage disables only its duplicate mesh, preserving transparent theme backgrounds. AppCard, controls, header and dock use shared tokens/appearance; no study-only background or settings manager.
- Types in src/types/study.ts; seed in src/data/study/ (5 active + 2 past courses, 8 sessions, 10 assignments); calculations in utils/study.ts, schemas/relations/backup in utils/studyData.ts. Dates are explicit; do not shift seed deadlines on launch.
- All personal CRUD, editable profile and term live in studyData/studentProfile/assignmentCompletion in useAppStore with existing AsyncStorage persistence. Seed only missing legacy data; an intentionally empty workspace stays empty. Drafts/filters are local. Serialize domain writes, await persistence, roll back only study fields on failure, propagate errors. Reject corrupt data without overwriting it; allow retry or confirmed backup recovery.
- Validate unique course codes, IDs/references, active-course schedule overlaps, start/end order, score 0–10 and weight sum 100%. Deleting a course cascades linked records; clearing grades retains weights. New courses receive an empty grade formula. Empty score is null, zero is a real score; zero-weight components do not block totals. Keep decimal weight percentages when reopening editors. Credit averages on scale 10 and GPA 4.0 scale exclude incomplete courses; scores are categorized into standard letter grades (A, B, C, D, F) with semantic badge colors (success, info, warning, error).
- Dynamic Status Badges & Buttons: Assignment cards display relative deadlines ("Hôm nay", "Còn 2 ngày", "Quá hạn 1 ngày") with contextual Lucide icons. Uncompleted items feature a prominent emerald success action button with tactile feedback, switching to an unobtrusive outline undo button when completed. Timetable session cards highlight lecture (info) vs practice (warning) and show live indicators for ongoing classes. Course cards distinguish active vs archived courses.
- Personal offline workflow: add/edit/remove courses/sessions/assignments, edit/clear grades, edit term/profile, switch between seed/empty workspace after confirmation. Guard unsaved editor navigation and disable writes while saving. Lists use FlatList without nested vertical scroll containers; screens use the ScreenWrapper composition and companion styles.
- Backup format studyflow-backup/version 1 contains profile/data/effective assignment completion, with bounded JSON, schema/reference validation, preview and explicit replacement confirmation. Share text with existing native shareHelper; restore by pasting JSON. No fake clipboard/file export. Preserve local theme/language on restore/reset.
- useStudyClock refreshes deadlines each minute/on foreground with cleanup. useState handles drafts/filters; useEffect syncs profile drafts outside edit mode. Only active courses recur in the editable current term; archived sessions remain reference data.
- UI strings are study.* in Vietnamese/English JSON; sample/user content remains its original language. Preserve pnpm/npm overrides: bottom-tabs 7.19.0, scoped elements 2.9.43, native 7.4.1.
- Guide: docs/practice-03-guide.md; evidence/release limits: docs/practice-03-verification.md. Keep reusable base changes separate from study feature commits, available independently on fix/base-runtime-and-tests.

### New Architecture LayoutAnimation
- React Native 0.87 enables LayoutAnimation without `UIManager.setLayoutAnimationEnabledExperimental`. Do not call that legacy no-op at module import: its development warning can obscure bottom navigation. Keep `LayoutAnimation.configureNext` where animations are requested.

### Reusable inputs and navigation integration
- `AppDateTimeInput` wraps the native datetimepicker with base buttons/sheets/theme; cancellation leaves values unchanged and selecting a date preserves time. Rebuild native apps after installing dependencies.
- `AppInput multiline` grows above the standard control height and aligns long text at the top.
- `AppBottomNav` items expose long press; hapticFeedback and reduced motion are honored. AppHeader size uses ControlSize/Spacing tokens.

### Navigation theme synchronization
- NavigationContainer must receive a memoized theme built from useThemeMode, including background/card/text/primary colors. Preserve React Navigation fonts/default fields; glass backgrounds stay transparent so base mesh surfaces remain visible.

### Multiline inputs and compact choices
- Multiline AppInput defaults to radiusTokens.card, preserving explicit radius overrides; pill controls must not turn textareas into ovals. Left-aligned AppHeader collapses empty leading space, preserving back/actions. AppSegmentedControl exposes tablist/tab selected/disabled accessibility and respects global hapticsEnabled.


### Release bundle dependency (November 2026)

Declare `@babel/plugin-transform-export-namespace-from` directly in devDependencies because babel.config.js loads it. Do not depend on pnpm exposing transitive Babel plugins. Android bundle workers are capped at two to keep release builds usable on development machines.

Hermes V1 release compilation with pnpm requires a direct `hermes-compiler` devDependency matching React Native (RN 0.87.1: `250829098.0.17`), because Gradle resolves it from the project node_modules root. Update this pin when upgrading RN.


### StudyFlow / Practice 04 — API, cache, outbox

- Keep RN CLI/TypeScript/base component exports and companion styles. Document exact assignment deviations in docs/practice-04-defense.md; do not silently claim Expo Go or JavaScript compliance.
- Services in src/api own HTTP/DTO only: no React/storage. client.ts has AbortController timeout 10s and typed network/timeout/http errors. Screens use AppDataContext/hooks, never fetch directly. Base UI/mesh/header/dock/theme remain shared.
- AppDataContext and SyncContext expose ONE useAppStore state. Persist studyRemote cache/outbox in the existing AsyncStorage envelope, with validation on hydrate and transient flags reset. Do not introduce parallel stores/storage listeners. Archive legacy study backup before first API adoption.
- Cache-first then revalidate; validate complete snapshot before replacement; project pending actions over reads. Persist optimistic domain change and outbox together, serialize mutations and sync. HTTP errors on foreground writes roll back; transport failures retain pending. Replay FIFO and stop on first failure, stable POST IDs avoid duplicate retries. Poll only while online, re-run on reconnect/foreground, clean timers/listeners.
- Compare server updatedAt against action.createdAt before PATCH/DELETE; server-newer wins with visible notice. Explain json-server GET/PATCH race and device-clock limits; no claim of server transaction safety.
- Real five tab stacks, routes constants, ID-only detail params, setOptions title. StudyPage owns cache-unavailable loading/error/retry and savedAt/pending/error/notice; FlatList owns refreshing/onRefresh. Preserve ScreenWrapper and shared base components, no duplicate backgrounds or inline styles.
- New assignments require nonempty title and future due date; existing overdue work remains editable. Grades use eight letter thresholds A/B+/B/C+/C/D+/D/F; incomplete scores excluded, failed completed courses count toward GPA denominator but not earned credits. DTO adapter preserves customizable weights.
- Mock server pinned json-server0.17.4 with delay800, loopback by default. Emulator10.0.2.2; USB phone uses localhost+adb reverse after config update. Release bundle required for airplane-mode restart demo; debug Metro availability is not cache correctness. Local-only Android cleartext allowlist, no global HTTP exception.
- Verification: npm run lint (0 warnings), npx tsc --noEmit, npm test; native evidence and gaps in docs/practice-04-verification.md. Changes to generic release tooling stay in separate base commits.


### Inline offline banner

OfflineBanner supports placement="inline" for navigation shells: it reserves safe-area space in normal layout and keeps bottom tabs usable while offline. Floating placement remains the default for existing callers. Position styles belong in the companion styles.ts.


### Kotlin / KSP and interactive development

Keep Android root `kotlinVersion` at `2.2.10` for the currently resolved toolchain. AsyncStorage3.1.1 selects KSP using this property; declaring2.2.0 while Gradle resolves Kotlin2.2.10 selects the older KSP2.2.0-2.0.2 and causes compatibility warnings. With2.2.10 it selects KSP2.2.10-2.0.2 ([upstream release](https://github.com/google/ksp/releases/tag/2.2.10-2.0.2)); do not patch node_modules or suppress the warning.

Use three terminals: `pnpm api` (mock backend), `pnpm start` (Metro; keep this terminal open, press r to reload), and `pnpm android:fast` (install/launch emulator build; this command normally exits). On a phone use `pnpm android:device`. Fast Refresh applies JS/TS edits automatically; rebuild for native dependencies/Gradle changes. A release APK uses its embedded bundle and has no Metro reload interface. Stop any existing Metro on8081 before starting another; a Metro launched in a background tool session cannot show its interactive controls in the shell that ran install. See [React Native device workflow](https://reactnative.dev/docs/0.87/running-on-device).


### Practice 04 review: controlled cards and compact screens

- StudyAssignmentCard/StudySessionCard render business data only through props (course/completion/pending/saving/callback or courseName). Store writes, course lookup and toast feedback belong to screen-layer AssignmentCard/SessionCard adapters; preserve base theme and translation hooks for appearance.
- StudyPage sync surface is a compact row: savedAt/pending text + accessible icon refresh button, with error/notice below; use shared AppCard/AppButton and companion styles, no extra theme. OfflineBanner uses inline small sizing, keeping the dock interactive.
- EditProfile is a dedicated three-field contact form with read-only academic summary, field validation, no-op save disabled, persistence-aware saving and usePreventRemove/ConfirmDialog for back/cancel/hardware back. GradeList is a dedicated FlatList with semester filter, memoized row, GPA/earned credits, empty recovery, refreshing/onRefresh.
- All four detail routes accept only id. Session note from API must survive adapter/schema/backup/editor and writes; new optional note remains backwards compatible with TH3 backups. Do not drop notes while updating room/time.
- Memoize AppDataContext value; run sync on reconnect/foreground and retry interval only when outbox is nonempty. Do not fetch every resource every15s when idle. Suppress seed badge counts until the first valid API snapshot.
- Keep README current at the top, record exact criteria/remaining formal deviations in docs/practice-04-audit.md, and separate observed emulator results from tests/video preparation. Kotlin/KSP warnings are fixed by toolchain alignment, not hidden.


### Base button contrast and touch targets

Filled AppButton labels/spinners now choose readable black/white for opaque hex backgrounds using sRGB relative luminance, retaining white when it meets4.5:1. This fixes low contrast on success emerald and bright dark-mode/accent fills without replacing the palette. Optional backgroundColor overrides participate; custom transparent backgrounds or explicit textStyle/icon colors still require caller review. Shared helpers: utils/colorContrast.ts; black/white tokens: Palette. See [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Tests cover both themes, all accent palettes and filled variants; this is not a claim of full-app WCAG conformance.

AppButton enforces44dp minimum height/width using ControlSize.md tokens, preserving small text/padding choices. AppButton exposes button role, title-based accessible label and disabled/busy state, while honoring explicit accessibility overrides. Pressable AppCard has button role and optional accessibilityLabel for callers. Keep these generic fixes separate from study feature commits; do not hardcode a study-only contrast palette.


Study tab revalidation follows focus via `useStudyRefreshOnFocus`: keep cached content visible, refresh on entry/return, unsubscribe on unmount. `refreshStudy` coalesces concurrent callers into one resource batch. Screens obtain manual refresh from AppDataContext rather than importing sync services. Reconnect/foreground sync and pending-only retries remain active independently.


### Pill header and readable glass navigation

App appearance now defaults/resets to the existing `floating-pill` header; stored theme preferences remain respected and the variant is still selectable in Theme Studio. The base floating-pill shape uses BorderRadius.pill unless the caller supplies a radius override. Header pill and frosted bottom dock share card-colored surfaces at F5 alpha (~96%) and borderStrong tokens, reducing text bleed-through while retaining the mesh background. Inactive nav labels use a stronger neutral in light mode; active labels use primaryDark in light mode / primary in dark mode, with a clearer selected fill/border. Explicit color/opacity/radius/contrast overrides remain supported. Do not set opacity on the whole navigation container, which would fade labels/icons too.


### Reviewed shared UI surfaces (2026-11-02)

Keep appearance in the existing store and Theme Studio. The floating-pill header uses a real pill radius by default; explicit radius/variant overrides and stored preferences still win. Floating/frosted docks and the pill header use card-colored F5 surfaces and stronger borders; labels remain fully opaque. Selected nav fill/border is clearer without replacing the mesh background.

Use `readableAccentColor` for small accent labels on tonal surfaces: retain primary when it meets4.5:1, otherwise try primaryDark and finally black/white. Filled buttons use `readableOnColor`, preserving explicit caller colors; minimum button target is44dp. Light info text uses cyan700. These checks cover known opaque palette pairs, not arbitrary translucent/custom surfaces or full-app accessibility conformance.

Glass card highlights must follow the same radius as the card, with pointerEvents="none" so the decorative layer never captures touches. OfflineBanner placement="inline" reserves layout space for navigation shells; existing floating placement remains the default. Preserve main's AppCard surface/gap/disabled/accessibility API, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar and AppSwipeableRow when backporting; do not replace these with older study-branch files.

Validation messages (AppInput/AppSelect/AppDateTimeInput) and destructive list labels use errorText rather than fill-red; selected AppSelect/outline segments use readableAccentColor. Keep caller overrides available.

Study UI review: overdue copy uses errorText; course/session/result labels use the shared readableAccentColor helper. Selected timetable day labels/dots use readableOnColor(primary). Preserve shared radius tokens and the existing mesh; details of the main comparison are in docs/base-review-2026-11-02.md.

---
name: react-native-base
description: Standard architectural patterns, unified state management, code conventions, and maintenance rules for this Universal React Native Base codebase.
---

# React Native Universal Base App Skill

### Google Gateway accounts

- Open the dedicated Gateway authentication screen from Account or device management. It offers Google OAuth and optional Firebase Gmail/password, shows a success toast and returns to the screen that opened it. Send passwords only to Firebase. The Gateway grants owner permissions when either provider verifies the configured owner Gmail. The Google browser callback offers a parameterless return link and the app completes the login on foreground. Keep the Gateway session in `useAppStore` memory only and bind it to the exact HTTPS Gateway base.
- The deployable Gateway uses `approval: 'google'` for every new invitation. Match the verified Gmail and bind the request to the Google subject on the server before granting access. Use a distinct device credential after approval. Keep device credentials already issued by legacy deployments, and keep the app's legacy invitation support for older servers. The Gateway permits a one-use dashboard handoff from an app session whose verified Gmail matches `GATEWAY_OWNER_EMAIL`, whether authenticated with Google or Firebase email/password. The handoff grants a browser-only admin session. Other users can enter the configured admin key on the dashboard.
- In the Account screen, place the web management link above the Workflow card and the small refresh action at the right of its heading. Show each workflow's status and right-aligned connect and remove icons. Confirm removal before deleting the matching local connection and its secrets. Keep the workflow in the Gateway list.
- Use the Settings pill header on the Gateway Account screen with the circular back action to the left of the title.
- Open the existing authentication form directly from Gateway Account using the configured account Gateway (`src/screens/Auth/accountGatewayConfig.ts`, kept in sync with `server/auth-gateway/.env` via `pnpm run auth-gateway:sync-url`; `/server/` and `/deploy/` remain decoupled and gitignored in `app/`). Load workflow lists using the primary session and the scoped sessions returned by its account directory. List only authorized workflows. The account Gateway URL is public deployment configuration, and users enter only their login details.
- Bind new connections to the active verified Gmail and issuer, and keep a Gateway pairing's approved device ID. Park account connections on sign-out and restore them on the same device when that Gmail signs in. Retain device vault credentials and task destination IDs. Resolve older pairings through the authenticated device list. Verify connection access just before outgoing requests.
- Sync only connection ID, name, provider and canonical paired Gateway dispatch URL. Keep sync changes in the persisted app store. On a new device, show synced descriptions separately from runnable connections until configured or paired.
- In Connections, load authorized workflows for each active Gateway session and group unpaired workflows under their Gateway. Show the explicit pairing action. Keep unpaired catalog rows outside the runnable connection store and deduplicate them against synced descriptions.
- Use the Gateway card settings icon for the connection editor. Prefill the canonical dispatch URL when there is no saved Gateway connection. Use the device management text link to open the matching signed-in Gateway even when no connection has been paired.
- In capture routing, exclude unpaired Gateway management roots from destination pickers and fallback routing. Preserve the paired default workflow even when it shares the root dispatch URL.
- Clear previously paused Gateway rows in the version 3 store migration. Remove the unused root for that Gateway only if no paired or account-bound workflows remain and the root has neither independent credentials nor a successful test.
- Center the existing EveSense app icon above the title in the dedicated authentication screen. Use high-contrast outlined fields across both tabs with spacing set in the Auth styles.
- Extend the dedicated authentication background to the screen edges and place an accessible back button directly in its safe-area content.
- Keep authentication tab labels on one line within the full tab width, including the complete localized sign-up label. Use a direct create-account button label.
- Register with Gmail and password confirmation, then send the verification email. Remember the last successful Gmail/password only on opt-in, scoped by Gateway in the Android device vault. Load it when the form opens, keep the password masked and remove the entry when the user turns off Remember me.
- Keep automated connection checks on save and pairing. Connection cards and editors have no manual test button.
- On the signed-out web dashboard, show **Đăng nhập**, a centered **Hoặc**, and **Tiếp tục với Google**. Pass only the canonical HTTPS Gateway base and optional workflow ID in the app link. Put the admin-key form behind **Thử cách khác**. The back action clears the key field and returns to the two sign-in options.

### On-device preprocessing, replies, devices — 2026-12-22

- On-device AI = rules first, small model as fallback, grounded output only, one deadline + cancel,
  never auto-send or change destination, never overwrite user-edited fields.
- Store language-neutral codes, translate at render (connection test result).
- Keep device state (`revokedAt`, test results) and `accountOwner` out of configuration backups.
- Open Gateway device management as a screen keyed by the selected local connection ID. Scope the device list to the selected workflow and use the owner's verified HTTPS session for list, invite and revoke. Open sign-in at the Gateway base and return to the device management screen. Match the full ID, confirm revocation and reload from the server. Browser navigation may include only a short-lived, single-use handoff in the URL fragment. Clear it before exchanging it for a separate browser session.
- Group saved workflows by canonical Gateway base, including the proxy prefix. Render device management once per Gateway card and let its screen select a saved workflow scope. Show each workflow name with details and delete actions. Limit read-only details to device information and the pairing date. Offer re-pairing from the row for revoked devices.
- The deployable Gateway maps each workflow to its own webhook and device registry. Keep the default workflow and its existing paths. Share Google authentication across workflow paths on the same Gateway. Expose workflow dispatch URLs without upstream secrets. Use the same pairing review for QR, pasted invites, and account-based joins.
- When pairing succeeds, complete a single unpaired connection with the same dispatch URL in place so queued captures and tasks retain their destination ID.
- Email-bound Gateway invites require verified Google Gmail and owner authorization before saving send credentials. Authorization may be granted in the invitation or through a later device review. Expulsion revokes devices and outstanding invitations for that account within the selected workflow. Keep the upstream webhook URL and key server-side.
- Build the dashboard link from the selected Gateway base, preserving the proxy prefix. Enter owner credentials on HTTPS only. HTTP preview must never accept credentials.
- Gateway management keeps the outlined invitation email field near the top and shows active device cards before history. Use the reported device kind or a name-based fallback, show the Gateway name and verified email, and confirm revocation by full device ID. Expel members from the current member section and remove all their cards and requests. Drop legacy email deny entries without restoring old credentials. Explain that verified email controls Gateway access, independently of Google Sheets permissions.
- Generate the invitation QR locally on the Gateway from the pairing URL. Reveal the invitation link on Share. Place the blue QR code action above the link and open its dedicated sheet only on tap. Route QR scans through the same verification and owner approval flow.
- Translate allowlisted Gateway email failure codes in the pairing sheet. Provider validation messages stay server-side because they can contain email addresses.
- Include paired Gateway device names and IDs in Settings search. Let device names wrap on cards.

### UI polish & QA round — 2026-12-22

- Capture chat keeps surface rounding and compose controls in local styles. Draft chip labels can wrap, and all controls retain accessible labels, stable test IDs, and their existing actions.
- Use the existing `JadeRabbit` artwork for the Home intro button and keep its existing hit target.
- Activity places each empty-state rabbit and its text directly on the screen surface. Keep the empty messages readable by assistive technology and use the normal messages for search misses and read errors.

- Advanced Settings module rows share one card and use the same SoftIcon circles as Home. Keep text wrapping and let neutral runtime badges grow and stack below descriptions on narrow screens or with large text.
- Connection card: use one settings action for editing and confirmed deletion. Put one paste-link action beside add below the list. Report test failures through a toast or a modal alert while keeping the test action available on the card.
- Destructive action next to a primary one: `variant="outline"` with `theme.errorText` border, text
  and icon (16 px, stroke 2.4). Never two solid red buttons side by side.
- Long read-only explanations (Security sheet): one-line `summaryKey` per fact (separate Android /
  iOS keys), tap to expand. Update summary and body together.
- Per-tab banners count what the tab lists (records / queued items); the 7-day send count is for the
  Sent tab only, in the same mascot banner used on the other Activity tabs. Show only the selected routing mode description, and keep its copy consistent with `dispatcher.ts`.
- `edge_local`: a task switch must not bind that task's connection — use `destinationForPickedTask`.
  On-device model: one deadline covers load + generation.
- Chat draft: template switch keeps content; late photo/scan results are checked against the capture
  key before attaching; saving a draft warns that files and recordings are not kept.
- Core changes pending team approval: `AppButton` label `numberOfLines={1}` (Android wrapped "Gửi thử"
  to "Gửi"); `AppBottomSheet` scroll area `flexShrink: 1` (large text could not reach the last buttons).
- Check every UI round in light/dark, vi/en, 360 dp and system font ×1.3; store before/after shots in
  `docs/eveSense/ho-so-du-an/bao-cao/<round>/`.

### Connection security & SRS criteria — 2026-11-29

- **Real crypto** (replaces the XOR "AESP256" helper, which is no longer used for
  transport): in-app Kotlin module `EveSenseCrypto` (SecureRandom, SHA-256,
  HMAC-SHA256, AES-256-GCM, PBKDF2, Android Keystore vault) → JS
  `src/services/security/` (`nativeCrypto` fails closed when the module is
  missing; Jest maps it to `test-utils/nodeCrypto.js` via `jest.setup.js`).
- **Signing (SRS §7.3)**: every request/ping/HITL callback carries
  `X-EveSense-Timestamp` (epoch s), `X-EveSense-Signature: v1=<hex>` over
  `timestamp + "." + exact body` (multipart: the metadata part) and
  `X-EveSense-Event-Id`. Each connection has a random 32-byte `signingSecret`.
- **Gateway E2EE** `evesense-aead-v1`: AES-256-GCM, key = SHA-256(secret), AAD =
  `protocol|eventId|timestamp|nonce`. Server (`server/src/modules/crypto`) opens
  it, rejects the legacy format, verifies signatures when
  `GATEWAY_SIGNING_SECRET` is set; no default keys/admin token anywhere.
- **Secrets in Keystore** (`connectionSecrets.ts`): store keeps `__vault__`
  markers; `resolveConnection` before sending; `useConnectionSecretMigration`
  (Home) moves old plain secrets and adds signing secrets once.
- **Outbox (FR-TXN-03/05/07)**: write-ahead enqueue (`syncing`) before fetch,
  removed on 2xx; network/408/429/5xx → `pending` + `nextAttemptAt` (5 s, 30 s,
  2 min, 10 min, 1 h, honours Retry-After; 5 attempts then `failed`); other 4xx →
  `failed`. Same `event_id` replaces, never duplicates. `runDueDeliveries` (FIFO,
  stale `syncing` recovery) driven by `useOutboxAutoSync` (foreground only).
  `dispatchHistory.record/clear` emit `onHistoryChanged`; Activity listens so a
  background resend updates the list without a manual reload.
  Timeout 10 s.
- **Connections UX**: auto signed ping after save (FR-PAI-02), 4-colour health
  dot (`connectionHealth`, FR-PAI-03), HTTPS policy (`classifyEndpoint`: public
  HTTP blocked, LAN HTTP confirmed, FR-PRV-03), clear history with confirm.
- **HITL (§7.4)**: `parseHitlRequest` (strict schema, same-host HTTPS/LAN
  callback, 15 s cap), `hitlStore` ("Chờ xác nhận" list in Activity),
  `sendHitlChoice` (signed; 2xx sent, 404/410 expired, else failed), `HitlSheet`.
- **QR pairing (§7.5)**: `parsePairingLink` (v, exp, URL, HTTPS, ≥32-byte
  secret), Google code scanner (`scanQr`, play-services-code-scanner) + manifest
  deep link `evesense://pair`, `PairingSheet` (destination + data shown, then
  connect + signed ping). A Gateway invite (`provider: gateway`, `invite_code`,
  `claim_url` on the webhook host, no secret) is traded via `claimGatewayInvite`
  for device id/token + Gateway keys; the connection then sends
  `x-evesense-token` and `x-evesense-device-id` on every request and ping.
  Gateway builds the link in `server/src/modules/devices/pairing-link.ts` and
  requires the admin token / a paired device in every environment.
- **Media**: Kotlin `compressToWebp` (< 300 KB, edge ≥ 1280, q ≥ 45, sha256) →
  `media` metadata; optional per-connection `payloadFormat: 'multipart'`
  (default JSON for the bundled workflows).
- **Backups (FR-ERR-03)**: export needs a ≥ 8-char password (PBKDF2-SHA256 210k →
  AES-256-GCM, `evesense.configuration.encrypted`); import decrypts, legacy
  JSON still accepted; restored secrets go into the vault.
- Tests: `security`, `queue-sync`, `connection-policy`, `hitl`,
  `pairing-media`, gateway/navigation updates; server `test/server.test.js`.

### Button hierarchy: link & outline — 2026-11-29

- Section-header actions ("Thêm", "Xem tất cả", "Gửi tất cả", "Thêm kết nối") use
  `EveSenseShared/TextLinkButton` (AppButton `ghost`, size sm, accent text +
  optional leading/trailing Lucide icon, no fill/border; keeps testIDs).
- Secondary actions inside a card ("Gửi thử", "Thêm kết nối mới") use
  `variant="outline"`; the Home dock "+" is an outlined circle. Tonal stays for
  the main action of a block (e.g. "Kiểm tra lại", "Đọc từ Gateway").

### Feature completion: resend queue, shake, TTS, on-device model — 2026-11-29

- **Resend / delete queued captures** (`src/services/evesense/queueSync.ts`):
  `pickResendConnection` (task connection → Make → any cloud, never device),
  `resendQueuedEvent` (Edge Local items go out as Hybrid; success = markSynced +
  clearSynced; failure = `recordFailure`, never re-queued thanks to
  `dispatchTaskEvent(..., { queueOnFailure: false })`), `resendAllQueued`
  (sequential). Home captures use ad-hoc tasks (id = event id); `taskFor` rebuilds
  them from the queued name/template. `offlineQueue.remove(id)` deletes one item.
  UI: `screens/Activity/components/LocalQueuePanel` (bar "N mục chưa gửi · Gửi tất
  cả" or "Thêm kết nối", action sheet per item, ConfirmDialog before delete,
  empty state inside the panel so result messages stay visible). Tests:
  `__tests__/queue-sync.test.ts`.
- **In-app Android module `EveSenseDevice`** (`android/app/src/main/java/com/reactnative/evesense/`,
  registered in `MainApplication`; legacy module via New Arch interop). Shake:
  accelerometer g-force over a threshold, 1.2 s cooldown, only while the app is
  in the foreground. TTS: system `TextToSpeech` (manifest `<queries>` TTS_SERVICE).
  JS wrapper `src/services/device/eveSenseDevice.ts`: `subscribeShake(sensitivity, cb)`
  (`SHAKE_THRESHOLDS` low 3.2 g / medium 2.6 g / high 2.0 g), `speak(text, persona,
  rate)` (`VOICE_TUNING` pitch/rate per persona) → 'ok' | 'languageFallback' |
  'unavailable'. Degrades to no-ops without the module (iOS, Jest). Home arms the
  shake listener only when the setting is on, Capture is focused and no sheet is
  open; it reads replies aloud when "Tự đọc phản hồi" is on. Choosing a voice in
  Shortcuts plays a sample. Tests: `__tests__/eve-sense-device.test.ts`.
- **On-device model** (`src/services/ai/onDevice/`): `modelFiles.ts` (real
  `ModelArtifactPort`, DocumentDir/models, cancellable `fetchManaged`),
  `localModel.ts` (`localModelInstaller` gated by a fresh `modelFitsDevice` +
  runtime check, `findInstalledModel` exact-size check, `generateLocalReply` via
  llama.rn → `{ text, language }`, 45 s timeout, `enable_thinking: false`). Tiny
  models get a one-line instruction plus one worked example that states no fact,
  and the reply is cut to its first sentence (`firstSentence`). `replyGuard.ts`:
  `noteLanguage` picks the note's language when clear, otherwise the app setting
  (a model that does not speak it gives no reply); `isGroundedReply` rejects any
  word that is neither in the note nor a plain confirmation, so the app shows
  only the "saved" message. Read-aloud follows the reply language. The panel
  judges a displayed measurement as of `measuredAt` (it may sit on screen for
  minutes); the installer always re-measures. Verified on the emulator:
  SmolLM2 135M download + SHA-256 OK, ~2.6 s replies, local-save reply read aloud. UI:
  `OnDeviceAiPanel/LocalModelSection` lists audited models with size/languages/
  licence, consent switch, progress + cancel, test reply and remove (confirm).
  Home adds the local reply after an on-device save. Tests:
  `__tests__/local-model.test.ts`, `on-device-ai-panel.test.tsx` (downloads need
  consent and never start on render).
- Still not implemented: wake word "Hey Eve", continuous voice conversation, iOS
  native module.

### Settings, Shortcuts & Advanced cleanup — 2026-11-29

- Shortcuts: each shortcut's "Tác vụ được gán" is one base `AppSelect` (size sm,
  sheet picker) instead of a rail of six chips; shake keeps its sensitivity
  segmented control. The simulated waveform and the voice persona icons use
  `theme.primary` only (no rainbow bars / per-voice hues).
- Advanced: connection presets (Make.com, n8n, Gateway, Zapier) are one `tonal`
  button style (no brand colours); workflow filters read "Make · n8n · Gateway";
  on-device AI memory shows three stat tiles (RAM / Khả dụng / Bộ nhớ trống) with
  the full sentence as the accessibility label. Warnings, reasons and runtime
  status stay visible (covered by `on-device-ai-panel.test.tsx`).
- Settings: no decorative profile hero (version lives in "Về EveSense"); the data
  row is titled "Dữ liệu trên máy" with the safety sentence as subtitle; the
  backup card uses `surface="theme" shadow="none"` like the other groups. Its
  sensitive-data notice stays as written.

### Activity & quick fixes — 2026-11-29

- Activity has no stats card: counts sit on the segment badges (Lần gửi =
  `dispatchHistory.read().length`, Hồ sơ = archive entries, Trên máy = offline
  queue). The old "Chờ gửi" stat counted on-device saves as waiting; gone. Header
  shows the title only.
- History rows are one iOS-style line: status icon · name + destination/time ·
  status badge (max 38%) · icon-only chevron (`history-details-<id>`, label =
  details-for, hint = show/hide). Filter chips use `AppScrollView` (no indicator)
  bleeding to the card edges, `ControlSize.sm` height.
- Template library "Gợi ý cho bạn" features the first template the user has not
  installed yet (falls back to the first), so it no longer repeats the first tile.
- Story bubble labels wrap to two lines instead of truncating.
- `TaskWidget` is no longer used by any screen (kept for now).

### One-screen Home, capture, history & chrome (Locket + Instagram) — 2026-11-28

- Home fits one screen (no scrolling on a normal phone; it still scrolls as a
  fallback if content overflows on a tiny screen). `contentContainer` has
  `flexGrow: 1`, `paddingBottom = useTabBarIndicatorInsets().bottom + Spacing.sm`
  and one 16 dp block rhythm; the capture area is `flex: 1` and centres its group,
  so leftover height splits evenly above and below. Order: header › story rail ›
  capture › dock.
- `CaptureHero` is frameless and stretches: viewfinder `flex: 1` (min 150, max
  300 so it never swallows tall screens) tinted
  by the profile colour, mode chip + destination chip overlaid at the top. The
  destination chip becomes the cloud-setup entry when nothing is connected
  (`destinationWarning`, amber CloudOff, text `evesense.home.noCloud`,
  `onDestinationPress` → AdvancedSettings, label `evesense.router.connect`) — it
  replaces the old full-width banner. The
  auto-detected profile line shows inside the viewfinder (`statusText`, live
  region). Below: one big shutter (`capture-task`) flanked by 52 dp circles for
  voice (`record-task`) and message (`write-task`). Every button sits in a
  `SHUTTER`-high slot so all three captions share one baseline. The review hint
  lives at the bottom of the viewfinder.
- Dock (two groups, each a caption label above a horizontal `AppScrollView`
  rail, no indicator):
  1. "Tác vụ của tôi": `TaskChip` pills (vivid template colour, icon + name; tap
     runs `run-task-<id>`, pencil `edit-task-<id>`), then a round "+" (add). With
     no tasks a tinted pill links to the template library.
  2. "Gần đây" (only when there are on-device captures): `RecentCaptures
     variant="strip"` 44 dp thumbnails (photo or template icon, status dot; age in
     the accessibility label) and "Xem tất cả" (`open-activity`).
  Never put a flex:1 `AppScrollView` inside a row — make the whole row the rail.
- `RecentCaptures` `variant="grid"` (default) keeps the 3-column square tiles.
  Covered by `__tests__/recent-captures.test.tsx`.
- Tab bar shows icon + label (22 px icons, active stroke 2.4).
- `AppScreenLayout` with `floatingHeader` renders a slim full-width frosted bar:
  `AppHeader` `variant="standard"` + `glass` (`LiquidGlassBackdrop` background,
  hairline bottom) and `ScreenWrapper headerScrim={false}` (new prop, default
  `true`). `LiquidGlassBackdrop` clips itself (`overflow: 'hidden'`) — Android's
  blur view draws outside its bounds otherwise.

### Theme defaults & liquid glass — 2026-11-28

- Default `themeMode` (store init and `resetThemeSettings`) is `'dark'`; users who
  already picked a mode keep their persisted choice.
- `Colors.light.background` is `#EDF0F5` (cool grey) so white cards separate. The
  `minimal` mesh in light mode uses that base plus glows tinted by `theme.primary`
  (20% top-right, 10% bottom-left) and a soft white bloom; dark mesh is unchanged.
- Floating header pill (`AppHeader` `dynamicIslandPill*`) and floating nav
  (`AppBottomNav` `floatingPill*` / `frostedGlass*`) are frosted glass by default,
  tuned like Telegram's bars: transparent fill + base `LiquidGlassBackdrop` (real
  `BlurView` on iOS **and** Android, blurAmount 32, neutral tint
  `rgba(247,248,250,0.86)` light / `rgba(17,21,32,0.84)` dark, no sheen) + one
  hairline rim (`rgba(15,23,42,0.08)` / `rgba(255,255,255,0.08)`). Colourful
  content underneath only shows as a faint hint, so chrome looks identical on
  every screen. Nav pills use `overflow: 'hidden'`. Variants can be previewed in
  Cài đặt › Về EveSense › Bộ UI Base & Storybook (Layout Lab).
- `EveSenseShared/GlassSheen` (`tone: 'vivid' | 'soft'`) adds a top sheen (10% /
  50% white) and a rim brighter on top. Render it right after a card's background
  inside an `overflow: 'hidden'`, `BorderRadius.lg` parent. Used by StatHero,
  CaptureHero, TaskWidget and TemplateTile (soft in light mode for pastel tiles).

### Floating header (nav-style) — 2026-11-28

Base `ScreenWrapper` (forwarded by `AppScreenLayout`) has an opt-in
`floatingHeader` prop (default `false`; Core change approved by the user). When
on, the header renders after the content in an absolute layer so it paints on
top (Android too), content gets top padding = measured header height + 8 and the
scroll indicator starts below it. Content scrolls visibly under and around the
header pill exactly like under the bottom nav — no clipping line, no opaque band;
only `StatusBarScrim` paints a near-opaque band (97% → 92%) behind the status bar
and fades out in the 8 dp gap above the pill, so scrolled text never collides
with the clock or icons. All EveSense screens
enable it. Every Activity segment draws its empty state inside `AppCard surface="theme"
shadow="none"`, matching the sent/archive panels. Covered by `__tests__/screen-wrapper-floating-header.test.tsx`.
The floating bottom nav sits in an absolute layer React Navigation cannot
measure, so the four tab screens pass `indicatorInsets` from
`useTabBarIndicatorInsets()` (`getNavHeight('md', true)` + max(bottom inset, 12)
+ 8) to stop the scroll indicator above the nav.

### Base scrollers — 2026-11-28

All product scrollers (story rail, gesture action rail, template/workflow chip
rails, capture-chat body, context chips, quick replies) use base `AppScrollView`; horizontal chip/story
rails stay scrollable but set `indicatorVisible={false}` and
`removeClippedSubviews={false}`. The capture sheet header is one compact row:
avatar · title with a single meta line (`destination · routing mode · intent`,
intent keeps `detected-intent` + live region and a Bot/Check icon) · round ⓘ
details toggle (`chat-routing-details`, tinted while expanded) · close. No
second chip row. Never put a flex:1 `AppScrollView` inside a row (it collapses
to zero width); quick replies show only in the empty state and the draft status caption
appears only under the latest bubble (each bubble keeps its `⋯` menu).
Capture has no greeting block; its header shows the tagline, a gradient brand
circle and a tinted routing capsule.

### Contrast & anti-slop rules — 2026-11-28

Vivid surfaces (widgets, StatHero, featured card) are single-hue and start from
`vividBase(color)`, which darkens until white text (and 92% white on 12% glass)
passes WCAG AA; coloured text on a tint uses `readableHue(color, background)`
(darkens on light, lightens on dark). `__tests__/evesense-contrast.test.ts` locks
this for every category and accent colour. No purple→pink blends, no tilted
icons, no uppercase eyebrows outside list-group titles, and radii come from
`BorderRadius` tokens (cards/tiles/bubbles `lg`, inner chips `md`, tail `xs`).

### Apple-style visual layer — 2026-11-28

Product-only helpers live in `src/screens/EveSenseShared/` (not Core):
`GradientSurface` (measured SVG mesh gradient; rgba stops are split into
`stopOpacity` because Android ignores alpha in `stopColor`), `GradientRing`,
`PressableScale` (spring squish, `containerStyle` for flex layout), `FadeInView`
(staggered entrance) and `StatHero` (gradient summary card with glass stats); all
motion is skipped when Reduce Motion is on. Home uses `CaptureHero`, `StoryBubble`
(selection via `accessibilityState.selected`) and `TaskWidget`; Templates use
`TemplateTile`/`FeaturedTemplateCard`; QuickTaskEditor shows a live `TaskChip`
preview — the same pill as the Home dock (no run/edit handlers = static preview,
no pencil); its reset button is `tonal` and delete is `danger` and the capture sheet is styled like a modern messenger: grab handle,
gradient avatar, one-line meta header, soft wallpaper behind iMessage-style bubbles
(tail corner); single-row composer bar (attach · input · mic · dictation · send) separated from
the message list, draft status shown as a caption under each bubble, the mic hint
lives in "Details", centred empty state with gradient avatar.
`CaptureHero`'s halo loop runs only while the Capture tab is focused. Every panel header (routing, connections, on-device AI, workflow
catalog, backup, delivery history, evidence archive, template detail sections) uses
a `CupertinoIconTile` + bold title; workflow items show a provider tile, a
`Provider · vX` meta line and a soft status-dot pill instead of stacked badges.
Category colours come from
`CATEGORY_COLORS` in `TemplateLibrary/presentation.ts`.

### UI/IA redesign — 2026-11-28

Navigation follows `docs/IA_REDESIGN_EVESENSE.md`: tabs are Capture · Activity ·
Templates · Settings. Capture keeps only the story-style profile rail (first bubble
`open-template-library`), the capture card, a connection nudge, quick tasks
(`run-task-*` row, `edit-task-*` icon) and three recent local events. Delivery
history, evidence archive and the on-device queue live in `Activity` behind a
segmented control. Settings is a grouped list (`open-gesture-settings`,
`open-advanced-settings`); routing mode, connections, on-device AI, the workflow
catalog and extensions live in `AdvancedSettings`. Voice-lab simulation stays in
GestureVoiceSettings under an "experimental" badge. Core `src/components/common`
and `src/constants` were not changed.

### On-device AI preflight — 2026-11-05

Settings reads volatile RAM/disk snapshots with existing FileAccess; no Core,
store, native or dependency changes. Android /proc errors/iOS unknown memory fail
closed; timeout and latest-request guards keep UI responsive. Initial language/
resource profiles are candidates, not benchmarks. Hardware eligibility cannot
enable installation without a tested runtime and pinned model artifacts. Current
runtime is not_integrated; builtin_rules remain active, no model download/Cloud
switch/preference writes. New native integration requires its own Rule0 approval.
Gates26suites/280tests plus lint/TypeScript clean; see app dossier
bao-cao/on-device-ai-2026-11-05/README.md and native proposal beside its tai-lieu.

### Evidence archive implementation — 2026-11-05

Owner approved exactly types/evesense.ts, constants/evesenseTemplates.ts,
utils/evesense.ts and hooks/useAppStore.ts. Four new presets stay opt-in/OFF.
Persist v2 migrates v0/v1 and keeps only a bounded metadata index; immutable
private files hold messages/media, with SHA-256, quota and transactional rollback.
Local commit precedes Cloud. Never replay attempted events after timeout; require
correlated event/policy and every requested Drive file ID before cloud_saved.
Edge/local save avoids Cloud, legacy queue and history; Drive-only retains metadata
without raw local messages/media. Backup remains configuration-only. Preserve
common/navigation/native/dependencies and existing capture/draft guards.
Gallery previews images/TXT and real captured messages/replies; PDF/audio are raw
storage only, video is deferred. Blueprint 06 is a manual expense setup sample;
other policies need configured workflows. Gates: 24 suites / 255 tests, lint and
TypeScript clean. See app dossier kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md
(use docs/eveSense/ho-so-du-an in app; prefix app/ in workspace).

### Unsent draft close protection — 2026-11-05

EveSenseHome requests explicit discard consent for unsent text/messages, images,
files, unfinished advanced input or active/pending capture. Keep editing and Back
from this notice preserve the draft and parked composer; viewer Back has priority.
Use an inline footer notice in the existing modal. Never cover stop-recording/
dictation controls with another modal. Explicit discard delegates to existing
onClose/media cleanup; an empty draft or completed receipt closes normally.
This is transient close protection, not persistent draft storage. No Core changes.
Gates: 22 suites / 221 tests, lint/TypeScript clean.
Evidence: docs/eveSense/ho-so-du-an/bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md.

### Photo and editable draft chat — 2026-11-04

Keep chat draft state in EveSenseHome's useDialogueDraft, with stable local
message IDs. Editing parks/restores unfinished composer text and replaces one
message in order; do not concatenate the edited copy again. Delete requires an
explicit local confirmation. Block final dispatch while editing/deleting/viewing
photos; capture/audio busy or completed requests cannot be edited. Never treat
draft actions as edits/deletions of delivered Cloud data.

CapturePhotoViewer is an overlay inside the existing modal, not a second native
modal. Hide background touch/accessibility, blur composer, and let Back close the
viewer first. Native onLoad/version guards remain the acceptance gate for bytes.
Cancelled camera/photo picker must retain photo and notes. Do not open the viewer
while capture/audio is busy: keep stop-recording controls visible. Home's square dark
frame launches the existing native camera; it is not a live embedded preview.
Design references, Android evidence and limits:
docs/eveSense/ho-so-du-an/bao-cao/ui-telegram-locket-2026-11-04/README.md.
Photo checkpoint gates: 22 suites / 217 tests, lint/TypeScript clean. No Core/native changes.

### EveSense dispatch journal — 2026-11-04

Home's feature-local DispatchHistoryPanel supports accent-insensitive metadata
search, five counted status filters and one expanded receipt. Reuse existing
AppInput/AppButton/AppBadge/AppCard; preserve shared components and store. Its
query/filter/page/selection are transient React state, with a 3-entry preview and
10-entry increments. Do not add network calls or replay to the read-only panel.
Only completed belongs in completion; accepted/queued remain unconfirmed.
Receipt explanations and selectable event IDs are bilingual. Keep 44dp controls,
horizontal filters and auto-height status badges in the companion styles file.
Home's labelled photo/record/write actions preserve all triggers. Start recording
on a completed press; press-out alone must not activate capture. The write action
focuses the composer on Modal.onShow. This feature modal uses a non-translucent
status bar to keep its header/composer visible with the Android keyboard; do not
propagate that change to common/native code. Short activity badges preserve long
explanations and HTTP/event IDs in details. See the UI review at
docs/eveSense/ho-so-du-an/bao-cao/ui-than-thien-2026-11-04/README.md.
Behavioral tests: dispatch-history-panel.test.tsx and evesense-navigation.test.tsx. Full gates: 22 suites / 217 tests,
lint/tsc clean. Android evidence and limits live in
docs/eveSense/ho-so-du-an/bao-cao/ui-nhat-ky-2026-11-04/README.md.

EveSense project dossier: use `docs/eveSense/ho-so-du-an/README.md` as the main index
for app documents, reports, editable diagrams/exports and presentation resources.
Put new project outputs in its tai-lieu/bao-cao/bieu-do/tai-nguyen groups with dated
baselines, provenance and review status. Keep original BRD/SRS paths linked from
the index, and keep skill source/vendor/private factory inputs outside the app.

The 2026-11-04-chi-tiet dossier adds five BPMN views and local filter probes with
findings. Keep AS-IS code views separate from undeployed blueprint views; mocked
Jest evidence, static probes, UAT and independent model evaluation are distinct.
Owner proposals/signoff forms remain pending until real decisions are supplied.

This skill documents the conventions, directory structure, state protocols, and development workflows for this project. Any AI assistant or developer working on this codebase must follow these guidelines.

## 0. Intact Mobile Repository & Decoupled Architecture

This repository (`App-CrossPlatform`) is the **primary, intact Git repository of the Mobile Application** (`Tunhoclaptrinh/App-CrossPlatform.git`). The mobile app code lives natively at the root level without any extra subfolder nesting:

```text
App-CrossPlatform/ (Git: Tunhoclaptrinh/App-CrossPlatform.git, feat/evesense)
├── android/              # Android Native Project (Strict HTTPS Network Security Config)
├── ios/                  # iOS Native Project (ITSAppUsesNonExemptEncryption = false)
├── src/                  # React Native Application Source (UI/UX, State, Dispatcher)
├── __tests__/            # 92 Jest Test Suites (100% Pass)
├── package.json          # Mobile App dependencies and scripts (start, android, ios, test, lint)
├── tsconfig.json         # TypeScript configuration
├── jest.config.js        # Jest testing configuration
├── metro.config.js       # Fast Metro Bundler configuration
├── docs/                 # Solution Documentation & User Guides
├── AGENTS.md             # AI Agent maintenance rules & Quality Gates
│
├── server/               # [DECOUPLED COMPANION] Enterprise Gateway (NestJS Container, .git riêng)
└── deploy/               # [DECOUPLED COMPANION] Docker Compose & n8n Self-Host Workflows
```

### Git Isolation & Clean Release Rule
- `server/` and `deploy/` are excluded via `.gitignore` in the Mobile App repository.
- Developers pushing `feat/evesense` will push ONLY the pure, pristine Mobile Application to GitHub without polluting the mobile codebase with backend or container assets.
- `server/` manages its own independent Git repository for backend microservices.

## 0.1. Codebase Protection & Anti-Drift Protocol (Chống Sửa Đổi Tùy Tiện Vùng Core)

Mọi AI Agent làm việc trên mã nguồn ứng dụng (`app/`) **BẮT BUỘC** phải tuân theo giao thức bảo vệ mã nguồn:
1. **Phạm Vi Cục Bộ (Local-First Principle):** Khi nhận được phản hồi chỉnh sửa giao diện hoặc tính năng, Agent **chỉ được phép sửa đổi trong phạm vi màn hình tương ứng** (`src/screens/<ScreenName>/`). Tuyệt đối không can thiệp lan sang các màn hình hoặc linh kiện khác.
2. **Khu Vực Bất Khả Xâm Phạm (Sacred Core):** Các thành phần cốt lõi sau đây **NGHIÊM CẤM TỰ Ý SỬA ĐỔI**:
   - `src/components/common/*` (`AppHeader`, `AppButton`, `AppScreenLayout`, `ScreenWrapper`, `AppCard`, `AppText`, `AppInput`, `AppBottomNav`, `AppSearchBar`...).
   - `src/navigation/*` (MainTabs, RootNavigator).
   - `src/hooks/useAppStore.ts` (Store toàn cục).
   - `src/constants/*` (Design tokens, Colors, Typography).
   - `android/` và `ios/` (Cấu hình native, Build Gradle, Manifest, Info.plist).
   - `package.json` (Dependencies).
3. **Quy Trình Xin Phép (Approval Gate):** Nếu phát hiện lỗi hoặc cần tối ưu tại vùng Core, Agent **BẮT BUỘC PHẢI DỪNG LẠI, HỎI Ý KIẾN VÀ ĐƯỢC NGƯỜI DÙNG PHÊ DUYỆT RÕ RÀNG TRƯỚC** khi chạm vào mã nguồn Core.
4. **Không Đơn Phương Xóa Bỏ Tính Năng:** Không được tự ý xóa các nút (như nút quay lại, nút tìm kiếm), icon, hoặc props với lý do "tối giản hóa".
5. **Nghiêm Cấm Ép Pass Test:** Không xóa assertion, không xóa file test, không dùng `as any` hay `// @ts-ignore` để che giấu lỗi.

## 1. Project Directory Structure (`src/`)

### Tri-Modal router implementation (2026-11-03)
- Verified: lint zero errors/warnings, TypeScript zero errors, Jest 15 suites / 134 tests pass. No native camera/STT integration or live Make validation is claimed.
- Keep `routingMode` in the existing unified store, with validated persistence and rollback. Keep Auto selection separate from the detected intent; manual selection locks the intent.
- Track behavior, verification and remaining native integration in `docs/eveSense/TRI_MODAL_IMPLEMENTATION.md`. Do not present simulated attachments, STT, cloud analysis or fabricated financial checks as real results.
- Home/Settings use feature-local styles and a radio mode picker. Edge must bypass network even if a remote connection exists; Cloud Auto bypasses local classification. REVIEW_REQUIRED leaves the draft editable.
- Offline queue writes are serialized and must not overwrite unreadable storage or silently discard old records. The queue is not encrypted and has no automatic replay worker. Blueprint 05 requires credentials, data structures, target selection, validation and server-side deduplication before live use.

- `src/assets/`: Static assets (images, custom icons, fonts). Export centrally via `src/assets/index.ts`.
- `src/constants/`:
  - `colors.ts`: Semantic color system (Light & Dark mode) and Palette (50–950). Standardizes all 6 AccentPalettes (`cyan`, `blue`, `emerald`, `violet`, `amber`, `rose`) to WCAG AA compliant primary shades ($\ge 4.7:1$ contrast ratio against `#FFFFFF`) so solid primary buttons always display crisp white text.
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
    - Voice Settings (`voiceSettings`: wake word, auto-read TTS, continuous Q&A, neural AI voice)
    - Gesture Settings & Sensor-to-Action Binding Matrix (`gestureSettings`: shakeToTrigger, shakeAction, shakeSensitivity, doubleTapViewfinder, doubleTapAction, holdToTalk, holdToTalkAction, spatialHaptics)
    - Multimodal Dialogue Thread (`assistantMessages`: interactive user & AI assistant Q&A history, file attachments, and Gemini AI advisory)
    - Multimodal Sensor Dispatcher (`dispatchTaskEvent`: packages `triggerSource` and `sensorContext` with motion, battery, location, and HMAC/E2EE encryption)
    - Make.com Automation Catalog (`deploy/make/workflows/`: 4 production Gemini AI blueprints with clean ping filtering)
    - Tri-Modal Master Intent Router (`docs/eveSense/KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md`: Cloud AI, Edge Local, and Adaptive Hybrid switching architecture)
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
- `src/navigation/`: React Navigation v7 Native Stack & 4-Tab MainTabs (`EveSenseHome` Capture, `Activity` delivery/records/on-device queue, `TemplateLibrary` Templates, `EveSenseSettings` Settings) with `AppBottomNav` and deep linking (`linking.ts`). `GestureVoiceSettings` (`settings/shortcuts`) and `AdvancedSettings` (`settings/advanced`) are root-stack screens opened from Settings.
- `src/screens/`: Feature screens (`Splash/`, `Home/`, `Details/`, `EveSenseHome/` with `MultimodalDialogueSheet`, `Activity/`, `AdvancedSettings/`, `GestureVoiceSettings/`). Each screen has `Screen.tsx`, `styles.ts`, `types.ts`, `index.ts`.

## 2. Mandatory Maintenance & Refactoring Rules

### Branch ownership
- `main` contains the shared React Native base. Develop EveSense on `feat/evesense`, and other products on their own branches.
- Commit product changes on their branch before returning to the base so uncommitted work does not follow a checkout. Keep product branding/domain/navigation out of `main`; promote reusable base improvements separately with review and the full quality gates.
- Product branches must continue following all base architecture, styling, i18n, documentation and verification rules below.

0. **Strict Prohibition on Arbitrary Core/Base Code Modification (Phải xin phép trước khi sửa Core/Base)**:
   - **TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ Ý SỬA ĐỔI** mã nguồn Base, kiến trúc nền tảng, hoặc các component core dùng chung (`src/components/common/`, `AppHeader`, `AppButton`, `ScreenWrapper`, store protocols...) khi chưa có sự cho phép rõ ràng từ người dùng.
   - Khi người dùng yêu cầu chỉnh sửa giao diện ở một tính năng/màn hình cụ thể, Agent phải xử lý cục bộ trên phạm vi màn hình đó.
   - Nếu phát hiện vấn đề cần cải tiến hoặc tối ưu ở tầng Core/Base, AI Agent **BẮT BUỘC PHẢI HỎI Ý KIẾN VÀ ĐƯỢC NGƯỜI DÙNG PHÊ DUYỆT RÕ RÀNG TRƯỚC** khi chạm vào mã nguồn Core.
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
  variant="primary" // 'primary' | 'secondary' | 'outline' | 'tonal' | 'danger' | 'ghost' | 'glass'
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

### New Architecture LayoutAnimation
- React Native 0.87 enables LayoutAnimation without `UIManager.setLayoutAnimationEnabledExperimental`. Do not call that legacy no-op at module import: its development warning can obscure bottom navigation. Keep `LayoutAnimation.configureNext` where animations are requested.

### Reusable inputs and navigation integration
- `AppDateTimeInput` wraps the native datetimepicker with base buttons/sheets/theme; cancellation leaves values unchanged and selecting a date preserves time. Rebuild native apps after installing dependencies.
- `AppInput multiline` grows above the standard control height and aligns long text at the top.
- `AppBottomNav` items expose long press; hapticFeedback and reduced motion are honored. AppHeader size uses ControlSize/Spacing tokens.

### Navigation theme synchronization
- NavigationContainer must receive a memoized theme built from useThemeMode, including background/card/text/primary colors. Preserve React Navigation fonts/default fields; glass backgrounds stay transparent so base mesh surfaces remain visible.

### Shared screen composition and base-first changes
- Reuse AppScreenLayout (ScreenWrapper + AppHeader + fixed footer), AppNavigationTabBar (React Navigation bottom-tabs adapter for AppBottomNav), AppCard, AppListItem/AppListGroup, AppDivider, EmptyState and existing form controls. Product screens supply domain data, translated labels and destinations instead of copying chrome or control styles.
- ScreenWrapper header/footer slots stay outside the scroll body; keyboard avoidance uses iOS padding / Android height. AppScreenLayout owns the top inset through AppHeader; bottomInset=false delegates bottom safe area to a tab navigator. Conditional null/boolean footer values reserve no empty action area. Both templates remain available through Templates exports.
- AppNavigationTabBar item keys are route names. Navigator state owns selection; tabPress cancellation and tabLongPress are preserved, keyboard hiding is enabled by default. Render the adapter as a React element through a stable tabBar callback. Route lists and branding belong to each product.
- AppScreenLayout, AppCard and AppListGroup support surface="solid" for opaque semantic surfaces while preserving the active accent and saved theme. Defaults keep theme inheritance. AppCard supports token gap, test IDs, disabled/accessibility props; disabled AppListItem actions retain button semantics and honor the global haptics setting.
- Shared changes belong in main or a dedicated base branch first, with README/CONVENTIONS/SKILL/design standards/Storybook/tests and all quality gates. Commit the base change, merge main into each product branch, then adopt its API. Keep product domain, state and routes out of the base commit; do not maintain app-specific copies of base components.
- StorybookShowcase includes a real independent tab navigator for these templates; components.test.tsx and base-app-shell.test.tsx cover exports, slots, accessible actions and navigation events.

### Multiline inputs and compact choices
- Multiline AppInput defaults to radiusTokens.card, preserving explicit radius overrides; pill controls must not turn textareas into ovals. Left-aligned AppHeader collapses empty leading space, preserving back/actions. AppSegmentedControl exposes tablist/tab selected/disabled accessibility and respects global hapticsEnabled.

### EveSense task configuration foundation
- App opens directly at `MainTabs` (React Navigation bottom-tabs v7): EveSenseHome, TemplateLibrary, EveSenseSettings. AppBottomNav reads navigator state and respects tabPress cancellation and long press. Render the tab bar as a React element through a callback so hooks run inside a component. Android Back returns to the first tab. Details/editor are root stack screens; save/delete uses popTo MainTabs + screen EveSenseHome. Keep nested linking typed and validate template IDs at runtime.
- EveSense uses ScreenWrapper and AppScreenLayout with surface="theme" to fully leverage the base Apple Liquid Glass aesthetic, refined dynamic AppleMeshBackground (defaulting to the subtle, airy 'minimal' palette with 5%–11% atmospheric opacities), and floating AppBottomNav with a sleek, self-contained lifted center FAB. Tab screens set bottomInset=false, and content uses contentBottomInset (paddingBottom: 120–140px) for comfortable scrolling over the floating dock. Icons employ clean flat pastel badges (0.08–0.14 opacity with BorderRadius.md) instead of heavy 3D embossing, perfectly matching the base demo aesthetic.
- Reuse AppCard, AppListItem/AppListGroup, AppDivider, flat pastel icon badges and EmptyState throughout the product, plus the base form/dialog controls. Promote shared improvements to main with independent gates, commit there and merge main before adopting new APIs in EveSense. Shared components/Storybook/tests must match main exactly; do not keep feature-specific forks.
- Settings controls theme/system/language/haptics/reduced motion via useAppStore. Ordering controls appear in Organize mode. Legacy Home/Splash/demo routes and the base showcase link in Settings are development-only. Product display name is EveSense.
- Domain: `src/types/evesense.ts`; versioned catalog: `src/constants/evesenseTemplates.ts`; validation: `src/utils/evesense.ts`. Master Guide: [HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md](file:///home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform/docs/eveSense/HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md).
- Universal Automation & Enterprise Gateway (`deploy/` & `server/`):
  - Supported providers: `'make' | 'n8n' | 'zapier' | 'custom' | 'device' | 'gateway'`.
  - Enterprise Gateway (`server/`): NestJS v10 + TypeScript service, running as non-root user in Docker, equipped with E2EE payload decryption, Anti-Replay protection (nonce + timestamp validation), multi-platform routing (n8n, Make, Dify, Generic Webhooks), and auto-generated Swagger OpenAPI 3.0 documentation.
  - End-to-End Encryption (E2EE): Encrypts multimodal task payloads using AES-256 + HMAC-SHA256 (`cryptoHelper.encryptForServer`), creating a Crypto Envelope (`evesense-e2ee-v1`) before transmission.
  - Deployment Orchestration (`deploy/`): Docker Compose stacks featuring full-stack Gateway + n8n (`docker-compose.yml`) or standalone Gateway (`docker-compose.gateway-only.yml`).
  - Store Compliance: Google Play network security config (`res/xml/network_security_config.xml`) enforcing HTTPS with local private LAN exceptions; Apple App Store export compliance (`ITSAppUsesNonExemptEncryption = false` in `Info.plist`) and complete hardware permission descriptions.
- Shared tasks live exclusively in `useAppStore.quickTasks`. Promise-returning save/pin/move/remove actions serialize mutations, await the Zustand persist write, roll back task state on failure, and report errors. Do not replace these with fire-and-forget writes or add a separate task store/storage listener.
- Persist version 1 migrates the base v0 state while preserving preferences. Task schemas validate hydration, including IDs/versions and required calendar review. Hydration status uses the original setter without writing storage after a read failure; task mutations are blocked until ready. Do not silently drop malformed or unsupported saved tasks.
- Store non-sensitive configuration only: no media, transcript, credentials, or claimed transport security. Local configuration IDs are not security tokens. Reorder within the same pinned group. Editor drafts remain local until committed; usePreventRemove protects unsaved edits and deletion requires confirmation.
- All EveSense screens use ScreenWrapper, companion token-based styles, useThemeMode and vi/en `evesense` strings. Behavioral coverage: `__tests__/evesense-store.test.ts`, `__tests__/evesense-navigation.test.tsx`.
- Android development requires a running Metro server: `pnpm start` in one terminal, `pnpm android` in another. JS/TS edits use Fast Refresh; native changes require rebuilding. Diagnose `Unable to load script` by checking Metro port 8081, device connectivity/ADB reverse, and the Dev Menu toggle (`Disable Fast Refresh` means enabled). Native Gradle `up-to-date` tasks do not indicate stale JS. Component edits and restoration have been verified to refresh automatically on the emulator.

### Android and Metro in one terminal
- Keep `android`, `android:fast`, and `android:device` routed through `scripts/android.js`. It starts Metro in the same terminal, waits for `/status`, then invokes `run-android --no-packager`; keep owned Metro alive after a successful launch.
- Reuse Metro only when its project-root header matches this workspace. Preserve CLI arguments, `--port` / `RCT_METRO_PORT`, help, and explicit `--no-packager`. Ctrl+C/failures stop owned CLI process trees, without stopping an existing external Metro.
- When reusing external Metro, keep the Android session alive by polling `/status` every 2 seconds after CLI installation exits. Report server failure, clear the monitor on cancellation/build errors, and leave external Metro running on Ctrl+C. Explain that its logs remain in the original terminal. Regression tests cover successful-build persistence, cancellation cleanup, server mismatch and failed builds.

### Reusable swipe action rows
- `src/components/common/AppSwipeableRow/` exports `AppSwipeableRow`, `SwipeAction` and props. Core is PanResponder + Animated, controlled open state, horizontal intent, clamped movement, spring settle/cancel and disabled guards. No full-swipe auto actions. Hidden trays are excluded from accessibility and touches.
- Product owns one open row ID, action confirmation, domain state/persistence and equivalent accessible actions/menu buttons. The base adapter respects useThemeMode theme/accent/radius/customCardRadius/reduceMotion plus system reduced motion.
- Storybook SwipeableRowPreview demonstrates translated archive/delete/reset; `__tests__/swipeableRow.test.tsx` verifies gesture intent, cancellation and explicit actions. LibraryApp selectively reuses the same core under its exam dependency limits.

### Reviewed Android build dependencies (2026-11-02)

Declare the Babel export-namespace plugin and RN-matched hermes-compiler directly for pnpm release bundles; cap Android bundle workers at two. Align root Kotlin2.2.10 with the resolved Gradle Kotlin/KSP toolchain. Keep main's existing scripts/android.js launcher and navigation versions: these fixes do not require downgrading dependencies or replacing the runner. Native dependencies require rebuilding the app.

### Reviewed shared UI surfaces (2026-11-02)

Keep appearance in the existing store and Theme Studio. The floating-pill header uses a real pill radius by default; explicit radius/variant overrides and stored preferences still win. Floating/frosted docks and the pill header use card-colored F5 surfaces and stronger borders; labels remain fully opaque. Selected nav fill/border is clearer without replacing the mesh background.

### Liquid Glass Optical Harmonization & Concentric Geometry (2026-11-03)
- **Optical Rim Refraction Standard**: Glass cards (`variant="glass"`) must NEVER use muddy dark borders (`rgba(0, 0, 0, 0.08)`). In Light Mode, borders are luminous white refractive strokes (`rgba(255, 255, 255, 0.80)`) harmonized with specular highlights (`rgba(255, 255, 255, 0.75)`) and solid luminous `#FFFFFF` backing (or `rgba(24, 27, 38, 0.85)` in Dark Mode). This completely eliminates splotchy mesh bleed-through.
- **Android Translucent Elevation Rule**: On Android, any glass or translucent card MUST have `elevation: 0` (even when `shadow` levels `sm | md | lg` are passed). Setting `elevation > 0` causes Android's native RenderNode to project an ambient shadow underneath the view that bleeds through the edges as an ugly 25px muddy gray rim.
- **Direct Card Layout Standard (No Nested Container Anti-Pattern)**: Do not wrap an `AppListItem` or nested card container inside `<AppCard padding="none">`. Use direct row layout (`AppCard padding="base"` with `templateCardRow`, `templateCardContent`) so that the surface is a single, uninterrupted, 100% color-uniform surface.
- **Concentric Corner Radius Rule**: Inner element radius must strictly follow $R_{\text{inner}} = R_{\text{outer}} - \text{padding}$. For cards with $R_{\text{outer}} = 16\text{px}$ and $14\text{px}$ balanced padding, inner icon badges use $R_{\text{inner}} = 12\text{px}$ (`BorderRadius.md`) with a 1px matching translucent border (`rgba(accent, 0.22)`).
- **Unified Touch Feedback**: Pass `onPress` directly to `AppCard` rather than nesting `<TouchableOpacity>` inside `AppListItem`. This ensures touch ripple and active opacity smoothly dim the entire 16px rounded surface as a single physical glass tile without clipping or subpixel boundary aliasing.
- **Centered Modal Dialog & Action Buttons Symmetry Standard**: Action Node and Assistant dialogues (such as `MultimodalDialogueSheet`) must be presented as **centered modal dialogs** (`justifyContent: 'center'`, `alignItems: 'center'`, `animationType="fade"`) with full 4-corner rounded geometry ($24\text{px}$, `BorderRadius.xl`), balanced `maxWidth: 440`, and symmetric vertical backdrop spacing. The modal header is streamlined into a single compact bar (~46px) unifying title, live audio wavebars, and security/destination metadata. The multimodal input bar and attachment previews are docked outside the chat ScrollView into a dedicated `interactionSection`, preventing layout collision with quick reply chips. Primary CTA buttons must strictly use crisp white text (`#FFFFFF`, `fontWeight: '700'`) and matching white vector icons on `theme.primary` surfaces. The pinned footer maintains 50/50 symmetric [Hủy] and [Xác nhận gửi đi] actions.
- **Settings Screen Base UI Standard**: Settings screen must expose Base UI power: 6-color accent palette selector (`AccentPalettes`), surface style toggle (`apple-glass` vs `default`), one-tap access to `ThemeStudioModal` (60+ live controls), and Apple squircle `CupertinoIconTile` list items highlighting Fabric/TurboModules New Architecture. Set `contentBottomInset: 180` to prevent floating dock occlusion.
- **Flat Vector Icon Standard (Zero OS Emoji Anti-Pattern)**: Mobile UI controls, segmented controls, quick reply chips, and action node trigger labels must NEVER use OS emojis (`🍏`, `📱`, `⚡`, `👆`, `🎙️`, `📸`, etc.). All icons must use flat SVG vector icons from `lucide-react-native` with consistent sizing (14-16px) and semantic tinting.
- **Concentric Segment Geometry Standard**: Segmented controls placed inside rectangular cards (16px outer radius) must use `variant="standard"` (concentric $R_{\text{track}} = 12\text{px}$, $R_{\text{thumb}} = 10\text{px}$) instead of `variant="pill"` ($R = 9999\text{px}$), eliminating geometric disharmony.
- **Button Color & Contrast Hierarchy**: Action dialogues must present a balanced visual hierarchy: Primary Action (Confirm) uses `variant="primary"` with `#FFFFFF` text and vector icon; Secondary Action (Cancel) uses `variant="outline"` with neutral border and `theme.text` color, eliminating chromatic confusion.
- **Global Flex Layout Forwarding in `AppButton`**: `AppButton` extracts layout styles (`flex`, `flexGrow`, `flexShrink`, `flexBasis`, `width`, `minWidth`, `margin`, `alignSelf`) and applies them to the root `<Animated.View>`, guaranteeing that `style={{ flex: 1 }}` seamlessly stretches buttons in flex rows.
- **Extension Framework & Offline-Resilient Standalone Architecture (Store Ready)**: Support modular 3-tier extension ecosystem (`trigger`, `processor`, `forwarder`) in `src/extensions/`. Provide on-device instant entity/receipt parsing (<30ms, regex-based, zero internet required) in `src/services/ai/localParser.ts`, local AsyncStorage offline dispatch queue in `src/services/evesense/offlineQueue.ts`, and strict ping-isolation router in Make.com scenarios to avoid empty spreadsheet rows. All screens follow strict WCAG AA contrast standards.

Use `readableAccentColor` for small accent labels on tonal surfaces: retain primary when it meets4.5:1, otherwise try primaryDark and finally black/white. Filled buttons use `readableOnColor`, preserving explicit caller colors; minimum button target is44dp. Light info text uses cyan700. These checks cover known opaque palette pairs, not arbitrary translucent/custom surfaces or full-app accessibility conformance.

Glass card highlights must follow the same radius as the card, with pointerEvents="none" so the decorative layer never captures touches. OfflineBanner placement="inline" reserves layout space for navigation shells; existing floating placement remains the default. Preserve main's AppCard surface/gap/disabled/accessibility API, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar and AppSwipeableRow when backporting; do not replace these with older study-branch files.

Validation messages (AppInput/AppSelect/AppDateTimeInput) and destructive list labels use errorText rather than fill-red; selected AppSelect/outline segments use readableAccentColor. Keep caller overrides available.

### Personal workspace launcher (2026-11-03)
- In the workspace containing app/ and server/, npm run dev starts Android + Metro + the Node Gateway; dev:app/server/metro run individual parts, dev:docker/services run the Compose stack. See docs/LOCAL_DEVELOPMENT.md. The standalone mobile repo retains its original npm run android command.
- Keep orchestration in workspace scripts/local-dev.cjs; do not edit shared mobile/native code or add global dependencies for local convenience. Use validated ports, health identity, optional .env.local, existing devices/AVDs, and ownership-aware process/container cleanup. Preserve external Metro/Gateway/containers and Docker volumes. Never report runtime success from syntax/unit checks alone.

### Rà giao diện thực tế trên Android (03/11/2026)

Đã truy cập emulator và build/cài app thành công. Sửa cục bộ modal dùng nền đặc theo sáng/tối khi theme glass, trạng thái disabled của nút thêm ghi chú, tint vùng ngắm, căn mô tả kết nối và tự cuộn chip nhận diện vào vùng nhìn thấy. Không sửa Core/Base. Chi tiết ảnh và kết quả kiểm tra tại `docs/eveSense/UI_REVIEW_2026-11-03.md` (tính từ root mobile repo). Kiểm chứng cuối lượt được cập nhật tại tài liệu đó.

Kết quả rà UI cuối lượt: Android emulator build/install và kiểm tra ảnh thực thành công; Light/Dark, modal có bàn phím, rộng 360dp và chữ 130%. Lint/TypeScript sạch, Jest 15 suites / 134 tests PASS. Đã khôi phục density 272, system font scale 0.85 và app Light Mode. Bằng chứng và phạm vi chưa kiểm tra trong `docs/eveSense/UI_REVIEW_2026-11-03.md`.

### Modal chat rộng hơn theo Telegram/Copilot (03/11/2026)

Giữ nút bo tròn có viền; modal gần toàn màn hình theo safe area, chat cuộn độc lập, header/ngữ cảnh gọn và composer đủ chiều ngang với hàng công cụ dưới. Hướng dẫn dài mở qua Chi tiết; phản hồi dài thuộc body chat. Chỉ sửa component tính năng. Tiến độ, nguồn tham khảo và xác minh tại `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` (tính từ root mobile repo).

Modal chat mới đã kiểm tra bằng ảnh emulator Light/Dark, 360dp/chữ 130% với bàn phím: giữ viền nút pill/circle, composer đủ chiều ngang, phản hồi và Chi tiết cuộn trong body. Lint/TypeScript sạch, Jest 15 suites / 136 tests PASS. Hai test mới giữ draft qua Chi tiết và giữ text/ảnh đến xác nhận. Xem `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` để biết nguồn tham khảo và giới hạn.

### Emulator configuration preservation (2026-11-03)

Before visual checks, record both in-app font/control/header settings and Android density/font scale; restore the exact user values afterward. Never use Reset Theme to switch appearance. Make credentials live in package/AVD storage, not Git or `.env.local`; do not clear/uninstall for build troubleshooting. External database recovery requires a private backup and a stopped app to avoid stale in-memory state overwriting restored values. Do not commit secrets or claim an unproven root cause. See `docs/eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md`: one prior Make connection recovered, small font/control/header persist across restart; historical loss cause remains undetermined.

### Personal webhook commit hygiene

Keep actual Make webhook identifiers out of versioned defaults/docs. ConnectionManager starts with the provider base URL; existing persisted connections remain authoritative. Workspace `.env.local` is a private reference, not an automatic app configuration importer. Redacting current files does not rewrite existing Git history.

### Configuration portability and delivery receipts (2026-11-03)

User explicitly approved useAppStore-only changes for restoreConfiguration validation/rollback and persistence of globalContrast/globalShadow/globalControlVariant. Backup schema is an allowlist; raw JSON contains connection secrets, requires consent and private storage, excludes user/session/media/chat/queue/voice/gesture data. Restore previews hostname/counts then confirms replacement through the existing mutation queue; preserve optional override clearing and strip stale ping results. Do not use raw storage writes or the legacy XOR helper for backup security. dispatchTrackedTask records metadata only, once per result; HTTP 2xx means accepted unless a SUCCESS/COMPLETED response matches eventId. Do not retry delivery for a journal write failure. See docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md.

Legacy Make aiReply remains readable with an explicit unconfirmed receipt; never turn it into completion without correlated eventId. Blueprint 01–04 response templates now echo eventId after business actions. Updating repository JSON does not deploy the live Make scenario.

Xác minh cuối lượt backup/delivery: app lint/TypeScript sạch, 17 suites / 165 tests PASS; Share sheet và restore snapshot qua UI Android đã kiểm tra, mở lại app giữ cấu hình/kích thước. Server test và blueprint validation PASS; không gửi Make thật. Bằng chứng và giới hạn trong `docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md` (từ root mobile repo).

### Device capability audit (2026-11-03)

Do not claim mic recording, camera capture, document/photo selection, wakeword, TTS or real accelerometer detection from existing UI/settings. These native integrations are absent; Android APK lacks RECORD_AUDIO. Voice lab now explicitly simulates, cancels timers on stop/unmount, respects reduced motion and never fabricates recognition/sensor success. Modal manual data-URI images must pass native onLoad before their bytes enter the draft or confirmation enables; onError preserves notes and blocks send; version guards reject stale image events. Native runtime audit confirmed 112-byte PNG preservation in Edge; no live Make request. 17 suites/167 tests pass but hardware remains unimplemented. See docs/eveSense/FUNCTIONAL_AUDIT_2026-11-03.md before reporting readiness.


## Native capture — 04/11/2026

Sáu dependency và quyền native đã được người dùng duyệt. Android đã build/cài và kiểm tra camera chụp ảnh thật, photo picker, PDF/TXT/M4A, ghi âm/dừng/nghe lại. Nút micro ghi M4A/AAC tối đa 60 giây; nút sóng âm chuyển lời nói thành chữ qua recognizer hệ điều hành. Edge chỉ chấp nhận model ngoại tuyến đã cài, không tự tải hoặc fallback mạng. iOS chưa được build/runtime trên Linux.

Tối đa 3 tệp, 2 MiB/tệp; provider không báo kích thước cần tải tệp về máy trước. JSON gửi webhook tối đa 5 MiB theo byte UTF-8, không gửi URI/cache path. Payload offline trên 16 KiB được lưu trong Documents riêng, index AsyncStorage bị giới hạn 1 MiB để tránh tràn SQLite CursorWindow. Hàng đợi là plaintext, không tự gửi lại. `recordingSession.ts` và hook cục bộ quản lý quyền/start/stop/background, dọn đúng file app sở hữu và tránh callback của bản nháp cũ can thiệp bản mới. Nút hoàn tất/đóng biên nhận đóng dialog mà không gửi lại tác vụ.

Kết quả byte, giới hạn STT/host microphone và ảnh UI: `docs/eveSense/NATIVE_MEDIA_VERIFICATION_2026-11-04.md` (đường dẫn tính từ root mobile repo). Ba gates cuối: lint/TypeScript sạch, 21 suites / 203 tests pass. Không thay common/navigation/store; toàn bộ cấu hình cá nhân được đối chiếu giống bản trước khi cài APK.

Launcher workspace dev mặc định thêm `--active-arch-only` để build đúng kiến trúc thiết bị đang kết nối, giảm tải khi thử native. Giữ nguyên lựa chọn `reactNativeArchitectures` rõ ràng hoặc APK `--binary-path`; không đổi cấu hình ABI/release của mobile repo. Script workspace là cấu hình local ngoài hai Git repo; hướng dẫn trong `docs/LOCAL_DEVELOPMENT.md`.


## Rà giao diện Cử chỉ — 04/11/2026

Đối chiếu Home, hộp thoại native và màn Cử chỉ trên emulator với cấu hình cỡ chữ nhỏ hiện có. Chỉnh cục bộ GestureVoiceSettings: chip tác vụ/độ nhạy có vùng chạm tối thiểu44dp, nhãn/trạng thái có thể xuống dòng, thẻ giọng có khoảng cách cho badge. Dùng Typography/Colors/ControlSize từ tokens, đưa toàn bộ motion/tone style vào styles.ts qua StyleSheet.create; không sửa common/store/navigation/native/dependencies. Giữ đủ nút mô phỏng, các lựa chọn giọng và ánh xạ cử chỉ.

Mô tả mới phân biệt ghi âm thật ở Tác vụ với mô phỏng tại màn Cử chỉ, không nói buông micro sẽ gửi ngay. Tiêu đề giọng nêu rõ chưa phát âm thanh; wakeword/TTS/accelerometer vẫn cần tích hợp như báo cáo native. Bằng chứng/QA mới nằm trong docs/eveSense/UI_POLISH_2026-11-04.md.


## Workspace Git và onboarding team — 04/11/2026

Mobile vẫn là repo độc lập trên `feat/evesense`; repo workspace cha ghim `app/` và `server/` bằng Git submodules. Khi có workspace, đọc `docs/TEAM_SETUP.md` tại workspace root và chạy `npm run setup`, sau đó `npm run dev` tại root. Nếu chỉ clone mobile, dùng hướng dẫn mobile hiện có. Commit/push repo con trước rồi mới cập nhật con trỏ repo cha; không commit trong detached HEAD. Credentials và dữ liệu app/AVD không được chuyển bằng Git.

Workspace và Gateway đã có remote GitHub: [EveSense-Workspace](https://github.com/Tunhoclaptrinh/EveSense-Workspace), [EveSense-Gateway](https://github.com/Tunhoclaptrinh/EveSense-Gateway). Hướng dẫn clone/setup cho team: [TEAM_SETUP.md](https://github.com/Tunhoclaptrinh/EveSense-Workspace/blob/main/docs/TEAM_SETUP.md). Git dùng SSH; không cần gh auth login để push khi SSH key đã hoạt động.


### Workflow catalog and deferred model artifacts — 2026-11-05

WorkflowCatalogPanel is feature-local to TemplateLibrary; styles use tokens in
styles.ts. Bundled manifests are generated from server/src/modules/workflows/catalog
by root pnpm workflows:sync; workflows:check verifies canonical blueprint hashes,
Gateway asset copies and app snapshot. Validate strict bounded schemas; metadata
cannot define executable/credential fields or mutate global routing/connections.
Keep Cloud setup_required until independently configured/UAT. GET catalog is public
reviewed metadata; manual reads never forward saved auth, cookies/device IDs or task
payloads. Retain current catalog on failure; remote state stays screen-local.
Sharing paths uses OS Share because existing Base clipboard is in-memory only.

Native dependency/runtime proposal is deferred by explicit user decision. No weights
or module integration. modelInstaller is an unwired port/guard factory with pinned
package revisions, consent, fresh checks, size/hash verification, partial/atomic
commit and scoped cancellation/removal; mock tests are not inference benchmarks.
Preserve current Core/store/native/dependencies; broader past archive approval does
not authorize this runtime. See the app dossier workflow-catalog-2026-11-05 report.


### Approved native runtime bridge — 2026-11-05

The owner explicitly approved the previously deferred native proposal: pin
llama.rn0.13.0-rc.9, update pnpm lock and necessary native autolink/build only.
Keep common/navigation/store/RN and OS permissions unchanged. The native runtime
probe lazily installs JSI and reads backend metadata, single-flight with a3s UI
deadline; it never creates a model context or downloads weights. Linked status
must remain distinct from hardware eligibility and inference readiness. The
installer remains unwired/canInstall=false, so no misleading download action.
Snapshot/foreground guards preserve screen lifecycle; fallback uses existing
parser. Follow the native-runtime-2026-11-05 dossier for verified build/runtime
scope, upstream checksum artifacts and pnpm postinstall recovery. iOS/physical
inference/release require separate evidence; never infer them from unit mocks.


### Recent activity refinement —2026-11-05

Keep dispatch-history behavior local to EveSenseHome/DispatchHistoryPanel. Sort a
copy and group visible results by device calendar day; show full year/time in
expanded details. Header search is on-demand and clears keywords when closed,
retaining status filter; reset scrolls the filter rail to All without animation.
Preserve loaded rows on read failure, stale-read guards,3/10paging and all7receipt
states. No resend/polling or storage protocol change. Row heading and explicit
Details button share one expanded ID. Header actions stack for large fonts/narrow
screens; all targets stay44dp and styles use companion StyleSheet/tokens.
Use React.ComponentRef<typeof ScrollView> for RN0.87 refs, not the old class type.
Android QA uses existing records only, restores exact preferences and compares all
storage hashes; never inject successful Cloud events for screenshots. Evidence is
in the ui-activity-refinement-2026-11-05 app dossier,30suites/313tests pass.


### Evidence archive panel refinement — 2026-11-05

Keep archive presentation in EveSenseHome/components/EvidenceArchivePanel;
ArchiveContents handles bounded conversation/media previews, presentation.ts
handles metadata search/status/size. Sort copies; preview3 entries, more10,
collapse. Search metadata only; never eagerly read every archive. Message
preview10/more10 must not truncate the full text sent to OS Share. Read/remove/
share/Drive errors are separate; single-flight and lifecycle/revision guards
prevent duplicate actions and stale reads. Deleting B preserves opened A.
Keep confirmation, original media, Drive metadata and existing privacy/quota
instructions. Pending Drive is not saved Drive or completed business work.
For keyboard visibility use the existing Home scrollRef, the native wrapper ref,
keyboardDidShow/onLayout and measured viewportTop + token spacing. Clean up
keyboard listeners; do not edit shared keyboard/Base/native behavior.
Styles stay in companion styles.ts. No store/schema/dependency changes.
Android evidence and mocked failure/paging coverage live in the app dossier
ui-archive-refinement-2026-11-05;31suites/324tests and workspace17 pass.

## Flat surface style (UI refactor, batch 1 — 2026-12-10)

`themeStyle` keeps two values. `default` (Settings label "Phẳng") is truly flat and is the style the UI refactor targets; `apple-glass` ("Kính mờ") keeps the previous look.

- `LiquidGlassBackdrop` paints an opaque `theme.card` fill when not glass, so header and bottom nav need no per-screen handling.
- `AppCard`, `AppButton`, `AppSegmentedControl` render their `glass` variant as outlined / outline / standard when flat. `AppHeader` search uses `filled`.
- `StatusBarScrim` takes `solid` and drops the gradient fade when flat.
- `Shadows.sm` is empty and `Shadows.md` is minimal: separate surfaces with border and background. Keep `lg`/`xl` for overlays.
- Bottom nav active tint is `theme.primaryDark` (readable on both light and dark).
- New screen code must not add blur, mesh or gradient chrome without checking `isGlassTheme`.

## Home appearance ("Giao diện của tôi", 2026-12-10)

- State: `useAppStore.homeAppearance` (`scene`, `mascot`, `showProfiles`, `showTasks`), changed with `setHomeAppearance(patch)`. Types and the storage parser live in `src/types/appearance.ts`; the store version is unchanged because missing values fall back to defaults. Reset with the theme settings and included (optional) in configuration backups.
- UI: `src/screens/EveSenseShared/appearance/` (`AppearanceSheet`, `SceneBackdrop`, `JadeRabbit`, scene palettes with light and dark variants). Opened from the palette button on Capture and from Settings.
- Accent, corner preset (including the pill preset), control size, surface style and light/dark reuse the existing theme settings; do not add parallel ones.
- Capture controls take their corners from `radiusTokens.control` and their size from `globalControlSize`.
- Scenery is decorative vector art: no pointer events, hidden from accessibility.

### Capture screen layout and banner (2026-12-10)

- Tab headers use the layout's default floating pill: do not pass `floatingHeader` on the four tab screens.
- `CaptureHero` is the scenery banner with link-style status (mode, destination; the destination always opens connection setup) above one pill dock (record, raised shutter, message).
- `BannerStage`: greeting, then tips every 4.5 s after 5 s idle. A `notice` (no destination, or undelivered captures) replaces greeting and tips. No rotation when unfocused, disabled, recording, a profile is picked, motion is reduced or `homeAppearance.tips` is off. Only advertise features that exist.
- Home uses one accent: profile bubbles and task chips take `theme.primary`. Picking a scene also sets the matching accent (`SCENE_ACCENTS`).
- Quick tasks are one swipeable rail with a pinned "Recent" link; thumbnails of recent captures are no longer shown on Home.
- With `AppScrollView` inside a row, size it with `flexGrow/flexBasis` through `containerStyle`; its own `flexGrow: 0` overrides `flex`.
- With `PressableScale`, layout of the touch target goes in `containerStyle`, not `style`.

### Hands-free and edge tray (2026-12-10)

- Swipe up from the record button (56 dp) locks hands-free; the banner tip and the edge tray also open it, so it does not depend on the gesture.
- `useHandsFree` restarts `createNativeDictation` after each utterance, pauses after 30 s of silence, on background or on recognizer errors. Nothing is ever sent by voice: "gửi"/"send" as a whole utterance opens the review sheet with `initialNote`.
- `EdgeTray` (Capture only) opens by tap, or by a drag starting clear of Android's edge back gesture; a drag from the very edge belongs to the system. Toggle: `homeAppearance.edgeHandle`.

### Android home screen widget (2026-12-10)

- `CaptureWidgetProvider` + `res/layout/widget_capture.xml` (RemoteViews, light and `-night` colors, `values-vi` strings). It shows no user data.
- Taps go to `WidgetActionActivity`, which is **not exported**: no deep link, so web pages and other apps cannot open the mic or camera this way. Keep it that way.
- JS reads the tap once through `consumeWidgetAction()`; `useWidgetActions` runs it on launch and resume. An open draft wins over a new shortcut. Nothing is sent without the review step.
- Adding it: banner tip or Settings → "Widget màn hình chính" (`pinCaptureWidget`, Android 8+), else a manual-instructions alert. iOS has no widget yet.

### Tab screens (2026-12-10)

- Activity, Library and Settings headers lead with a `SoftIcon`; row and tile icons use the same single accent (no per-category rainbow on these tabs).
- `SceneBanner` (EveSenseShared/appearance) is the shared scenery card: weekly sent count on Activity (local saves excluded), suggested template on Library. It follows the chosen scene and mascot.
- Settings order: personalisation and widget, capture, connections (+ add link), display, experience, data, about.

## Capture chat (2026-12-10)

`EveSenseHome/components/MultimodalDialogueSheet/` is a full-screen chat. It replaces the earlier centred-dialog rule for this sheet.

- `MultimodalDialogueSheet.tsx` holds state; `chat/` holds the views (`styles.ts`, `parts`, `EmptyState`, `DraftCard`, `MicButton`, `AttachPanel`, `SendPanel`, `OptionsPanel`, `FieldPanel`, `HistoryPanel`, `PhotoEditor`). Panels are drawn inside the one Modal, never as nested modals.
- One mic: tap dictates, hold records, slide left drops, slide up keeps recording hands-free (`useNativeCapture.releaseRecording`). Typing turns the mic into the add arrow. `/` lists templates.
- Draft card: type, amount, seller, category, location. Confirmed values travel in `payload.data.fields`, so the server contract is unchanged.
- Ways to send: now, at a time, on Wi-Fi, several destinations, device only, masked text (`maskSensitive`). Scheduled items use the foreground outbox (`nextAttemptAt`, `data.wifiOnly`, `data.connectionId`): they leave only while the app is open.
- `services/evesense/captureDrafts.ts` keeps drafts and the text of sent captures (40 entries, own AsyncStorage key, not part of configuration backup, no files or recordings).
- Android `EveSenseCapture` module (`services/device/captureTools.ts`): on-device OCR (bundled ML Kit Latin model), rotate/crop/cover/draw with EXIF dropped by re-encoding, coarse location on request, clipboard, calendar "new event" screen, unmetered-network check. Without the module the matching controls are hidden.
- Every new handler prop is optional; a missing handler hides its control.

- Solid `danger` and `success` buttons (`AppButton`) use rose-600 / emerald-700 so their label is white at AA contrast (approved Core change, 2026-12-10).
- Dates in the chat and the queue follow the app language (`vi-VN` / `en-US`), never the device default. A send that was timed or held for Wi-Fi and not yet attempted (`plannedSend`) reads as waiting: it is not a retry and does not count as unsent.
- Draft card extras: up to six named fields (`payload.data.fields.custom`), often-used amounts and category chips in the amount panel, and a split-reminder offer after an expense is sent. Location asks every enabled provider and says it is working while it waits.

## Chat with the flow picker (2026-12-24)

- With the GPT-4o mini router on (`chatOnly`), the sheet is a plain chat: no draft form, one destination line with a small Send. Empty required fields never block; the workflow asks back.
- A sure route is sent after `autoSendDelayMs` (3 s, `0` in tests) with an Undo link (`chat-auto-send`, `chat-undo-send`).
- A task picked by the router, or chosen from its question, holds for one capture; `startNew`/closing calls `onNewCapture(true)` so Home goes back to Auto. A task the user opened stays.
- While a workflow is asking, `isNewTopic` sends the typed reply to `intentWithCloud`: a greeting or off-topic question gets `replyWithCloud`'s reply and the workflow's question stays open; an action is read alone by `callRouter` (no task named, no earlier note) and starts a new capture only when it surely (0.8 or more) belongs to another task, otherwise it is the answer.
- Router failure (network, timeout, bad reply) shows a pick-the-flow question; the note is kept.
- `QueuedOfflineEvent.connectionId` records where a capture was going; `resendQueuedEvent` uses it before any default. It is not added to `payload.data`.
- Correcting the last send: the chat keeps `lastSent` (task, text, workflow reply) of the capture a workflow just recorded and passes it to the router as `previous`; a `correctsPrevious` decision always goes back to that task with no prefilled fields and sends `CaptureDraft.correction`. Home adds `data.correction` + `data.correctionOf` (event id of the recorded capture, kept across repeated corrections). Closing the chat clears `lastSent`.
- Router prompt and output: the prompt lives in `src/services/ai/cloudRouter/08-route/1-prompt/`, one numbered file per section (`1-role`, `2-actions/1-route|2-ask`, `3-corrections`, `4-rules`, `5-examples`, `6-human`); it answers only `route` or `ask`, plus `corrects_previous`, joined in a fixed order by `08-route/1-prompt/index.ts`. The answer is declared once with zod in `cloudRouter/08-route/3-schema.ts` (like a FastAPI response model): it yields `RouterResponse`, the strict JSON schema sent to OpenAI and `parseRouterResponse`. Add or drop a field there only; meaning rules stay in `08-route/4-validate.ts`. Changing prompt text means bumping `ROUTER_PROMPT_VERSION` and the hash in `__tests__/cloud-router-schema.test.ts`.
- Template metadata lives only in `src/services/evesense/templateFields.json`: `{ family?, money?, fields, routerFields? }` per template. `workflowForm.ts` exposes `templateDefinition`, `MONEY_TEMPLATES`, `TEMPLATES_BY_FAMILY`; the router's task kind, required money field and calendar fields and the on-device family matching read them. Never hard-code template id lists in code.
- The router is offered only the user's installed tasks (`routerTaskList`), never the built-in Home profiles; with no fitting task it asks.
- `src/services/ai/cloudRouter/` is split into folders numbered in the order a message goes through them: `01-app` (hook, key, key check), `02-input` (tasks, history), `03-graph` (StateGraph, routerGraph: every LLM call, nodes and edges), `04-rewrite` (1-prompt, 2-request, 3-schema, 4-read), `05-intent` (1-prompt, 2-request, 3-schema, 4-read), `06-greeting`, `07-off-topic` (1-prompt, 2-request, sharing `shared/replyStep.ts`), `08-route` (1-prompt/ with numbered sections 1-role … 6-human, 2-request, 3-schema, 4-validate), `shared` (openai, http with `postStructured`, template, jsonSchema, text). Only the graph calls the LLM (`rewriteWithCloud`, `callRouter` in routerGraph.ts, both via `postStructured`); step folders hold pure prompt/request/schema/read code. The map is `cloudRouter/README.md`; keep new files in the right step and numbered.
- All AI logic of the router lives in `src/services/ai/cloudRouter/`: prompt, rewrite, schema, http, client, validate, key, `02-input/tasks.ts` (task list and "when to use" text, was `cloudRouterTasks.ts`), the `useCloudRouter` hook; `02-input/history.ts` (`chatHistory`, reusing `turnMessages` / `cleanHistoryText` from `services/evesense/chatTurns.ts`). Screens keep only UI. Template forms (`workflowForm.ts`, `templateFields.json`) moved to `src/services/evesense/`.
- Prompts are chat templates (`cloudRouter/shared/template.ts`): a fixed `system` and a `human` with `{placeholders}` filled as JSON per call (`formatMessages`, `parseHuman`). The run is a graph (`cloudRouter/03-graph/`, in-house `StateGraph` with a LangGraph-like API because LangGraph JS needs Node-only packages): `START → rewrite? → intent → greeting | off_topic | route → END`, state `{ request, intent, rewrittenText, outcome }`; `routeWithCloud` / `runRouterGraph` invoke it. Both LLM calls (`rewriteWithCloud`, `callRouter`) live in `graph/routerGraph.ts` next to their nodes; `client.ts` only checks the key.
- Rewrite step (`cloudRouter/04-rewrite/`): when the chat has earlier messages (`chatHistory(turns, REWRITE_MAX_HISTORY)`, 15, remote turns only, masked), `routeWithCloud` first asks GPT-4o mini for a standalone version of the latest message, then the router reads `capture.text` and `capture.rewritten_text`. The rewrite is never evidence for a field. Rewrite failures route the original; a refused key or a cancel stops. Its prompt is pinned by `REWRITE_PROMPT_VERSION` and a hash in `__tests__/cloud-router-rewrite.test.ts`.
- User bubbles render through `bubbleText` (trailing space on Android so stacked Vietnamese marks are not cut off). Composer: Enter sends once, after the keyboard commits its word; the box stays editable while sending; it takes the focus when the chat opens and after a send.
- Chat UI: `Chip` is an outlined pill (`chip`, `HitSlop.xs`); the "…" under a message is `IconButton compact` (`footerButton`); "Picked … Change" is one row (`pickedRow`); the header subtitle is short (still allowed 2 lines for large text) and never repeats the title; the result card drops the "(HTTP 200)" line when the destination replied (`deliverySummary`).
- A task question is built from the real task names (`askTaskBetween`), not the model's wording.
- While a workflow asks back, small talk or an off-topic message (router `chat`) is not sent: it shows in `asides` with the AI reply and the question stays open.
- The composer sends on Enter (`submitBehavior="submit"`). Text typed while a router question is open answers it (`typed`); questions stay after their note (`afterNote`, `pastRouterAsks`).
- Finished turns keep their order via `exchangeOf(notes, asks, reply, picked)`.

## Sub-screens (2026-12-10)

Template details, Advanced, task editor, voice/gesture and security screens share one layout: `AppScreenLayout` with the default floating pill header, `SectionLabel` + grouped rows, primary actions in the footer dock. `EveSenseShared/Disclosure` collapses large technical blocks (on-device AI, workflow catalog, native icon notes) behind a single row; `RoutingModePicker` is a row of pill radios.

## Liquid surface style (2026-12-10)

`themeStyle` is `'liquid' | 'apple-glass' | 'default'`; Liquid is the default. Use `isGlassStyle()` / `isGlassTheme` for "any glass" checks and `isLiquid` for Liquid-only finishing. The material lives in `constants/liquid.ts` (`liquidSurface`, `LIQUID_CARD_RADIUS = 26`): an inner bright rim plus a wide accent-tinted `boxShadow`, never `elevation`. It is applied by `AppCard`, `AppListGroup`, the pill `AppHeader`, `AppBottomNav` and the `AppScreenLayout` footer, which becomes a floating dock. Fresh installs also default to the pill radius preset; stored `'apple-glass'` from before this change is moved to Liquid once (`surfaceRevision`).

`AppScreenLayout` keeps `Spacing.md` under the pill header, so content never touches it at rest or while scrolling.

Scrollable screens fade their top edge (`fadingEdgeLength` in `ScreenWrapper`, Android only) so content dissolves under the header.

The header pill floats over scrolling content by default (`headerFloating` in the store, "Thanh tiêu đề: Nổi / Cố định" in Settings); the fixed option keeps it above the content with a short 18 dp top fade.

Connection cards (`ConnectionManager`) follow the sub-screen style: `SectionLabel` heading, `SoftIcon` row with name and URL, pill badges, tonal actions.

Home quick-task rail (10/12/2026): the add button is the last item of the horizontal rail, "Gần đây" is a pill matching the task chips, and the rail uses `fadingEdgeLength` equal to its content padding so nothing is dimmed at rest. Local to `screens/EveSenseHome`.

Template library (10/12/2026): solid selected chip (local style on `AppChip`), compact tiles with the handler badge on the icon row, tighter section gap. `SceneBanner` draws a left-to-right veil behind its copy for contrast (affects every screen that uses it).

Practical templates (10/12/2026): 22 AI-backed templates are generated by `scripts/gen_templates.py` (workspace root) into `constants/practicalTemplates.ts`, `TemplateLibrary/practicalIcons.ts`, the locale files, the Gateway workflow catalogue and `server/deploy/n8n/workflows/`. Edit the table there, never the outputs, then run `pnpm run workflows:sync`. Setup: `server/deploy/n8n/AI_TEMPLATES.md`.

Template thumbnails and flow (10/12/2026): `TemplateThumb` draws input → template → handler from the category colour; `TemplateDetails` shows `TemplateFlow`, whose texts (`fields`, `check`, `rule`) are written by `scripts/gen_templates.py` from the same table that builds the n8n workflows.

AI results (10/12/2026): the generated workflows answer with `aiReply` (labelled lines of the extracted data); the capture sheet already shows and reads it. The Gateway forwards `status`, `eventId` and `aiReply`. The workflow AI step is limited to 8 s because the app waits 10 s.

Activity tabs (10/12/2026): `segmentColors` in `screens/Activity/styles.ts` restyles `AppSegmentedControl` through its props (soft accent tint thumb, white track); the shared component is unchanged.

History filters (10/12/2026): the selected filter in `DispatchHistoryPanel` is a soft accent tint, matching the Activity tabs.

History rows (10/12/2026): each record in `DispatchHistoryPanel` is a tinted tile, "show more" (a text button with a chevron) and the about icon share one footer row.

Screen rhythm (10/12/2026): every screen spreads `screenRhythm` (`screens/EveSenseShared`) into its content style so content lines up with the header edges. Activity search lives in the header; `DispatchHistoryPanel` takes `query`/`onClearQuery` and hides its own box then.

Floating header gap (10/12/2026): `FLOATING_HEADER_GAP` in `ScreenWrapper/styles.ts` is 12 (was 8), approved by the user; it applies to every screen with a floating header.

`AppHeader` `shadowLevel` (10/12/2026, approved): `'flat' | 'soft' | 'strong'` for the floating pill, default `'soft'`; screens pass it through `header={{ shadowLevel: 'strong' }}`.

Settings search (10/12/2026): the header search filters rows and connections, accent-insensitive (`screens/EveSenseSettings/settingsSearch.ts`). A new row needs its own entry in the `show` map.

Settings connections (10/12/2026): `ConnectionOverview` draws each destination as a card (platform monogram, name, platform and host only, test state) with a dashed add button; list groups on Settings drop their own bottom margin so the screen gap is even.

Choice bars (11/12/2026): screens spread `useSegmentedLook()` (`screens/EveSenseShared/segmented.ts`) onto `AppSegmentedControl` so every bar matches.

Settings (11/12/2026): theme, accent, surface and header live only in the "My look" sheet; Settings keeps the entries to it and to detailed customisation, plus language.

Advanced settings (11/12/2026): connection cards share `ProviderMark` and show the webhook host only; one add button; built-in modules sit behind a disclosure.

Appearance (11/12/2026): "My look" is its own screen (`screens/AppearanceSettings`, route `AppearanceSettings`, link `settings/appearance`), replacing the sheet. A banner photo is copied into app storage (`homeAppearance.bannerUri`, drawn by `HomeBackdrop`); it is not part of configuration backups.

Advanced (11/12/2026): header search filters routing, connections and tools; "test" on a connection card is a text link; AI, workflows and modules share one section.

Expanded blocks on Advanced (11/12/2026): no second heading under a disclosure row, secondary actions are text links, no box inside a box.

Task editor (11/12/2026): AI templates preselect an n8n or Gateway connection and warn when none is chosen (`QuickTaskEditor/aiDestination.ts`); webhook addresses show the host only. The app is named "EveSense" on both platforms.

Default destination by template (12/12/2026): a webhook pasted in the task editor becomes an n8n or Make connection by the template's `templateProviders` (one kind: that kind; both or unknown: a `make.com` host means Make, otherwise the editor asks "Make / n8n"); see `QuickTaskEditor/destinationByTemplate.ts`. On Home, a selected task with no own destination only binds to a connection of a kind its template ships for, never the first Make connection.

In-use tasks and connection usage (25/12/2026): the Templates tab gets a first "Đang dùng (n)" chip in its category rail once a task is saved, and opens on it; it shows `TemplateLibrary/components/InUseTasks` (narrowed by the library search) in place of the template grid, one card per saved task built on the same surface and `TemplateThumb` as its template's tile, ending with a "Thêm từ mẫu" tile that opens All; template tiles made into tasks carry an "Đang dùng (n)" pill that opens the chip; each card shows its template (the "Dùng khi nào" text stays in the editor), the connection it sends to (provider and host only, never the webhook path) and that connection's health from `connectionHealth` as an `AppBadge` on the picture. Cards are built from base components (`AppCard` glass, `AppBadge`, `AppListItem`, `AppButton`): tapping the card edits the task, and Test sits on the destination row. `services/evesense/taskUsage.ts` (`tasksUsing`, `taskDestination`, `taskUsages`) is the shared source; Settings connection cards use it to show "Dùng cho" chips or a "Chưa dùng" pill. A capture with no picked task never falls back to a connection bound to a saved task (that connection expects the task's data), and a new AI task preselects only a Gateway, never a single-workflow n8n webhook (`aiDestination.ts`). Photo templates block Send until a photo is attached, unless their `PRACTICAL_TEMPLATE_INFO` entry sets `textInstead: true` (currently only `split_bill`): then a typed note or filled fields count too, because the Make split-bill scenario reads only `note`. While the workflow asks back, a typed reply is checked by the router twice in parallel: with the question as context and the current task as `selectedTaskId` plus `offerSwitch: true`, and on its own with no task named (amid the conversation the rewrite folds the earlier note into it, and with a task named the model keeps it), where a pick of another task at confidence 0.8 or more also counts: content that clearly belongs to another task comes back as an offer to switch (the validator keeps it instead of forcing the selected task), so the reply starts a new capture there instead of being sent as the answer. Without `offerSwitch` a selected task is still always kept. Prompts in Vietnamese (26/12/2026): the router prompt (`ROUTER_PROMPT_VERSION` 2026-12-26.1) and the rewrite prompt (`REWRITE_PROMPT_VERSION` 2026-12-26.1) are written in Vietnamese, and so is the on-device router prompt in `src/services/ai/onDevice/preprocess.ts`; JSON keys, action names ("route", "ask", "chat", "none") and input labels (`capture.text`, `conversation`…) stay in English because the model must return or read them exactly. Editing either prompt still means bumping its version and its pinned hash.

Task editor preview (11/12/2026): a quiet card with the task button and one hint under a section heading; the destination appears only in its own field.

Launcher icon (11/12/2026): the moon-rabbit mascot head on a rose gradient, as an Android adaptive icon (`drawable/ic_launcher_{foreground,background,monochrome}.xml`), WebP fallbacks for Android 7, and the iOS AppIcon set.

### Completion pass (11/12/2026)
- Activity > Trên máy: tap an item to read, edit, copy, share, set a reminder, resend or delete; header search covers all three segments; editing an already-tried item sends it under a new `event_id`; upcoming reminders are listed with cancel.
- Android: share text, images, audio, PDF or CSV into EveSense (`useSharedContent`, native `EveSenseShare`); local reminders (`EveSenseReminders`, inexact AlarmManager, notification permission asked on first use). Neither exists on iOS yet.
- Chat accepts `shared` / `onSharedConsumed` (review only, never auto-send) and no longer raises the keyboard on open; "/" opens a command list (`MultimodalDialogueSheet/chat/`).
- Home: one-time intro (`introSeen` in `useAppStore`), distinct vibration for success / queued / error, and one more listening round after a hands-free capture is confirmed when continuous conversation is on.
- Gestures screen: real speech-to-text and shake tests, system-voice presets named by what they change, wake word shown as unsupported.
- Settings: read-only "Bảo mật & dữ liệu" sheet; its text (`evesense.security.*`) must change together with signing, encryption, vault, backup and HTTPS code. `SecuritySettings` stays a dev-only demo.
- Bottom sheets in app screens use `useSolidSheetStyle()` because the glass theme makes cards translucent.
- `AppBottomSheet` (core, approved change): its scroll view uses `keyboardShouldPersistTaps="handled"`, so a button in a sheet fires on the first tap while the keyboard is open.
- LAN Gateway (approved): `network_security_config.xml` permits cleartext app-wide (it cannot name IP ranges); public HTTP is refused by `classifyEndpoint` (`services/security/endpoint.ts`) on save, pairing, HITL, test, send and the Gateway workflow catalog (GET without credentials). It parses the address itself because React Native's `URL` misreads hosts. New calls to user-supplied addresses must use it.

### Layout tidy-up (11/12/2026)
- Settings: backup/restore opens from a row in "Dữ liệu" (`ConfigurationBackupPanel` takes `visible`/`onClose`); connections are one grouped card.
- Activity: the history list has no outer card, and its result count shows only while filtering or searching.
- `SceneBanner` is shorter (smaller mascot, two-line subtitle) on every screen that uses it.
- Chat empty state: shortcuts sit three to a row; the template library has no intro line under its suggestion.
- Gestures: the try-out card follows the theme. Template detail: the three figures share one strip.
- Home is two blocks: the scenery card and one capture panel (`CaptureHero` `footer`): the three capture buttons on a light primary tint, saved tasks as an evenly split flat row (`TaskChip flat`), and one line with the newest capture that opens Activity (`components/RecentRow`, outbox merged with the delivery journal).

### Chat with the AI (11/12/2026)
- The chat keeps its earlier turns until it is closed (`services/evesense/chatTurns.ts`, `chat/Thread.tsx`); nothing is stored.
- `history` (6 turns, 1000 characters each, always masked) goes only to the connection that already received those turns; it is also inside the first `geminiParts` text. Local routing and send-to-many to other destinations carry none.
- Ask-back: a reply `status: "REVIEW_REQUIRED"` with `aiReply` and `suggestions` (up to 4, 60 characters) appears as a question with tappable answers; one tap sends the same capture again with the answer added. The generated n8n workflows do this when the model returns `question` and `options`. This is separate from the §7.4 confirmation (`HitlSheet`), which needs a `callback_url`.
- While waiting, a bubble names the destination and says so if it takes long. Replies are not streamed.

### Taking a workflow to n8n or Make (11/12/2026)
- Template details and the workflow catalogue have "Sao chép JSON" and "Lưu file" (`services/evesense/workflows/blueprints.ts`, `EveSenseShared/BlueprintActions.tsx`). The app carries every workflow file, so no Gateway is needed. n8n accepts the JSON pasted onto the canvas; Make needs the file ("Import Blueprint").
- After changing any workflow file run `pnpm run workflows:sync` from the workspace root (`scripts/gen_templates.py` now does): it refreshes the Gateway copies, `catalog.snapshot.json` and `blueprints.snapshot.json`. `workflows:check` reports drift.
- Server tests run against `dist`: build first (`npm run build && npm test`).

### AI money book on Make (11/12/2026)
- `scripts/gen_make_money_book.py` builds the Make blueprint `07_so_tai_chinh_ai.json`, its guide and catalog entry `ai-money-book`: Make calls the AI (gemini-3.8-flash, then gemini-3.5-flash-lite, then openrouter/free) and `server/deploy/make/sheets/so_tai_chinh.gs` writes the user's private spreadsheet and any linked shared funds from whatever columns each tab has (adds rows, appends columns and tables on request, asks back when a value does not fit). Not yet run in a real Make or Google account.

### Simple receipt template for Make (11/12/2026)
- Catalog entry `receipt-drive-sheets` (`server/deploy/make/workflows/08_hoa_don_drive_sheets.json`, guide `09_HOA_DON_DON_GIAN_GUIDE.md`): webhook → Google Drive upload → Google Sheets row → reply, with no AI or Apps Script. Amount, vendor and category come from `data.fields` as the user entered them. A first import showed empty File Name and Data (wrong Drive mapper keys, since fixed); the fixed file has not been re-imported.

## Workflow templates: featured and imported (11/12/2026)
- The Template library shows "Mẫu quy trình": the import button and the user's imports; the bundled `ai-invoice-drive` scenario is only on its own `ai_invoice` template. It is also first on the expense template screen (`FEATURED_WORKFLOW_ID`).
- Imports (file picker or paste) go through `sanitizeBlueprint` before anything is stored: connections, webhooks, resource ids, e-mail addresses are removed; keys and secrets become `DAN_*` placeholders. Imported templates live in AsyncStorage (`@evesense_custom_templates_v1`, 20 at most), not in `useAppStore` or backups.
- Before cleaning, `sanitizeBlueprint` checks the minimum shape (`TEMPLATE_SHAPE_ERRORS`): an empty `flow`/`nodes` list gives `templateEmpty`; a Make step without `module` gives `makeMissingModule`; n8n needs a `connections` object (`n8nMissingConnections`) and a trigger node (type ending in `Trigger`, `.webhook` or `.start`; `respondToWebhook` does not count, `n8nMissingTrigger`). `WorkflowTemplates` shows `evesense.workflowTemplates.<code>`. Every bundled blueprint passes (`__tests__/blueprint-shape.test.ts`).
- `__tests__/gateway-workflow-integration.test.tsx` runs app -> fake Gateway -> fake workflow for `business_card` (n8n, photo), `meeting_minutes` (n8n, text) and `ai_invoice` (Make): destination by template kind, `data` holds every `templateFields.json` key, returned `fieldSchema` appears as `draft-field-workflow-<key>`, and 4xx/5xx keep the capture queued. `fetch` is faked; no real n8n/Make runs.
- A template with placeholders offers "Điền khóa": typed values go only into the copied text or saved file and are never stored.
- The cleaner works by key names and known key formats; a secret under an unusual name can pass, so check a file before sharing it.
- `ai-invoice-drive` is the Gemini scenario that ran in Make on 11/12/2026 with one synthetic receipt, with account values stripped; the stripped file itself has not been re-imported.
- `ai_invoice` is its own template (first in the library) and the only workflow on its screen; `ai-invoice-drive` no longer appears under the expense template.
- Template `shared_savings` + `shared-savings` workflow (`10_quy_tiet_kiem_ai.json`, Make modules only, no script): a transfer screenshot fills the next empty ledger row, deduplicated by transaction code. Asks who sent it (suggestions Tuấn/Kim) when unclear. Not yet imported or run in Make.

## Confirm before sending a photo (11/12/2026)
- A photo in the chat is read with the existing on-device ML Kit OCR (`captureDetection.ts`): transfer or receipt, amount, transaction code. The matching installed task is selected and `ConfirmCard` asks once; "Thêm chi tiết" opens the full draft. OCR values are shown only; the workflow reads the photo again.
- A reply starting with "CHƯA GHI" is labelled "Chưa ghi", not completed.
- Chat options (intent chips, remind, split, keep record, extra field) live in the "+" panel; starter tiles are behind "Xem gợi ý".
- The task editor accepts a pasted HTTPS webhook and creates the task's own Make connection on save.

### Compact draft card in chat (11/12/2026)
- `MultimodalDialogueSheet/chat/DraftCard.tsx` uses `chat/draftCardStyles.ts` (`theme.card`, `theme.border` hairline/1px neutral border, 24 dp radius, light shadow): header shows `"Bản nháp"` (preserving sent/waiting status titles) and the `"Loại"` value chip (`draft-field-type`) on the right.
- Only fields with values render as `>= 44` dp rows; empty editable fields render as compact `+ <Field>` chips retaining their `draft-field-*` testIDs.
- `DestinationPill` (`draft-destination`) is a single tappable lock line (`"Gửi đến {{destination}}"` / `"Chỉ lưu trên máy, không gửi đi"`), placed after auxiliary rows and above the 48 dp `"Gửi"` button (`confirm-capture`) and 48 dp circular `"⋯"` menu button (`send-menu`).


### Layered chat attachment modal — 2026-12-11
- Screen-local `chat/Panel` opts into `centered` for Attach, Send, Options and Field: 20 dp side margins, 28 dp corners, 85% maximum height, scrollable content and 44 dp header controls. History and Photo editor retain full-screen layouts.
- Attach keeps `main` / `voice` / `templates` / `other` in the chat so Android Back returns a child layer to main before closing. Reopening starts at main. Preserve every action/testID, disabled/capability guard, draft option and slash command; labels are bilingual and tint follows the active theme.
- Verification and private emulator screenshots: `docs/eveSense/CHAT_ATTACHMENT_MODAL_2026-12-11.md`. Core/Base is unchanged.


### Dynamic capture fields — 2026-12-11
- EveSenseHome parses bounded `fields` / n8n `data` and optional `fieldSchema` / `missing` from accepted, correlated workflow replies. Gateway forwards only declarative, bounded field data. No prose parsing or automatic send.
- Screen-local forms for 30 templates are generated from `scripts/gen_templates.py`'s table by `scripts/gen_capture_fields.py`; run with `--check` for drift. Do not edit protected constants.
- `services/evesense/workflowFields.ts` validates typed values and preserves explicit user edits. `CaptureFields.workflow` survives draft save/resume and queues; `data.fields` also exposes native typed keys. Existing amount/vendor/category controls and testIDs remain.
- Up to 64 workflow fields and 64 custom fields; custom forms open with their own value (new fields are blank). Required/invalid values block explicit form submission. A tapped ask-back suggestion may ask AI to fill still-missing values. Completed receipts remain read-only.
- Contract, checks and local emulator evidence: `docs/eveSense/DYNAMIC_CAPTURE_FIELDS_2026-12-11.md`. No Core/store/native/dependency changes or live deployment.

Dynamic-field validation: app lint/tsc clean, 65 suites/551 tests; Gateway 31 tests; workspace 19 tests, 33 workflow artifacts in sync. Bundled n8n code validates and applies confirmed values after extraction. Completed correlated receipts use the returned final values; draft ask-back keeps user edits. See the report for runtime/deployment limits.

### Centered discard dialog in chat (11/12/2026)
- `MultimodalDialogueSheet/chat/DiscardDialog.tsx` (`chat/discardDialogStyles.ts`) replaces the inline dock banner (`discard-draft-notice`) with a centered modal card (`maxWidth: 326`, 28 dp radius, 56 dp circular document icon, `rgba(43,27,42,0.4)` veil, opaque `Colors.light/dark.card`).
- Vertical 48 dp full-width actions (`save-capture-draft`, `keep-capture-draft`, `discard-capture-draft`): normal savable drafts show Save/Keep/Discard; `media.audioBusy` shows `"Đang ghi âm"` with Keep recording (primary) and Stop & discard; unsavable drafts hide Save, promote Keep editing to primary, and do not promise saving.
- Backdrop tap and Android Back always keep editing; `isTransmitting` disables all controls, and storage errors stay visible inside the dialog.


### Chat actions as links — 2026-12-11
- `MultimodalDialogueSheet` follows `CHAT_LINK_STYLE_PROMPT.md`, superseding earlier chat radii: cards/modals use 16 dp, primary buttons 12 dp, at most one filled primary per surface. Attach camera/photo/file actions are unfilled 72 dp icon/text targets.
- Secondary actions reuse `EveSenseShared/TextLinkButton`; warning discard text stays a ghost button for its error color. Touch targets remain >=44 dp. Single choices use plain text, with selected text bold/accent; selected/disabled/accessibility semantics stay intact.
- Draft type, empty-field actions and send overflow have no chip fill/border. Discard keeps Save as primary when savable, Keep as primary only in recording/unsavable states. ConfirmCard sender/task choices are text, and only its confirm CTA is filled. Local photo-editor/history/field/options/send controls follow the same rule.
- Changes stay in the dialogue folder plus the three app documents; the owner explicitly authorized the narrow appearance-assertion update in `__tests__/chat-sheet.test.tsx`. Private evidence: workspace `.local/chat-link-style-2026-12-11/`. No Core/store/native/dependency edits or commit/push.


### OCR amount ownership in photo captures — 2026-12-11
- `MultimodalDialogueSheet` copies a current unsent photo's OCR amount into `CaptureFields.amount` and matching template `amount`/`total` fields without marking them edited. Details, local records and dispatch use the same data. Completed workflow results remain authoritative.
- Track automatic ownership locally: replacing/removing a photo clears only its untouched amount. Explicit edits (including blank or the same number) survive late OCR and removal. Generation guards invalidate late results on photo change, close and dispatch.
- Confirmation task changes rebase compatible form values and keep the photo/capture rather than resetting fields. No Core/store/native/dependency changes. Regression tests: `__tests__/photo-amount.test.tsx`; emulator evidence stays local in workspace `.local/photo-amount-fix-2026-12-11/`.


### Installed-task chat titles — 2026-12-11
- `MultimodalDialogueSheet` matches the selected task against installed tasks by name, as photo confirmation already does. An installed task's name takes precedence over the generic profile label in both the chat header and draft type link, including custom names and photo-confirmation switches.
- Preserve archive titles and existing Auto/quick-capture fallbacks; profile selection, routing and payload stay unchanged. Regression cases extend `__tests__/photo-amount.test.tsx`, including photo/amount preservation when switching invoice → debt. No Core/native/dependency changes.

## Hoạt động: tab Trên máy và Hồ sơ

Hành động phụ là chữ liên kết, không có nút đặc. Hồ sơ: chạm dòng để mở, mũi tên chỉ hiện Đóng/Xóa mà không đọc tệp (hồ sơ hỏng vẫn xóa được). Thanh chuyển tab gạch chân chỉ đổi qua props ở `ActivityScreen`.

## Hoàn thiện trước đóng băng code

- Banner và nhãn nơi nhận ở trang chủ theo cấu hình kết nối chung, không theo tác vụ vừa đóng; nơi gửi trong chat không đổi.
- Bản nháp của mẫu có form riêng chỉ hiện Nơi bán/Danh mục khi form có trường đó hoặc đã có giá trị; lời hỏi chia tiền chỉ cho mẫu chi tiêu. Nhãn trong `templateFields.json` viết hoa chữ đầu.
- Chữ người dùng đọc nói "webhook của bạn (Make hoặc n8n)", không dùng "local", "Edge Local".
- Tab Lần gửi dùng bộ lọc chữ, liên kết và `HistoryIconButton`.

### Home, photo confirmation, Sent and Library — 2026-12-12 (round 3)

- Home keeps circular shortcuts as its primary row. The secondary `ĐÃ GHIM` rail contains pinned tasks only and is absent when empty. A pinned task matching a circular shortcut by template and name occupies that circle, retaining `run-task-<id>`; circular shortcuts have no pencil/edit action, as requested on 2026-12-12. Custom instances remain in the rail with their run/edit controls. Hidden profiles do not suppress their pinned tasks. Long chip names use one line with tail ellipsis; Recent and Add remain accessible.
- The chat photo frame uses a 1 dp border at 25% primary alpha, the existing light/dark solid surface and `Shadows.sm`. Crop/remove icons are neutral; confirmation retains its filled primary and text links.
- Activity's Sent segment owns clear/refresh in `AppHeader.rightActions`, with destructive confirmation before clearing the journal. `DispatchHistoryPanel.hideHeader` removes the duplicate title/count/actions only for this screen; the standalone panel retains its header. Sent replaces its banner with a weekly caption below the list. Archive/Device banners are unchanged. History and Library category filters are scrollable, unfilled text with an underline on the selected item.
- Library grid tiles omit the default gateway/automation badge, retaining the on-device badge, colored icons, two columns, import and featured banner. Template definitions are unchanged.
- Regression files: `home-pinned-tasks.test.tsx`, `photo-confirm-card.test.tsx`, `activity-sent-layout.test.tsx`, `library-filters.test.tsx`. Heavy checks use `flock /tmp/evesense-heavy.lock`, available RAM >=1500 MB and Jest `--maxWorkers=1`; do not start Metro/emulator for this round.

### AI tasks without a destination — 2026-12-12

- QuickTaskEditor shows an inline error caption for the practical AI templates plus `ai_invoice`/`shared_savings` when no remote destination or nonblank webhook is configured. Missing, removed, device-only and blank-URL connections require explicit Save anyway / Add a destination confirmation. Save anyway persists the draft; Add a destination keeps it and returns to the inputs. Valid destination/webhook saves directly; existing name/HTTPS/provider validation remains.
- Home forwards the dispatch result's `delivery` into chat feedback (two lines explicitly authorized by the owner). Chat uses successful `delivery: 'local'` for saved-on-device receipt labels. If the task has no usable remote destination, the delivery summary explains that nothing was sent; copy/listen use the same text. Later reply/journal/archive lines are retained. Without an actual local-delivery result the UI does not infer success. Explicit device mode with a configured remote destination does not claim it is missing.
- This change is presentation and editor confirmation only; dispatcher, queue, store protocol and Core stay unchanged. Regressions: `ai-missing-destination-editor.test.tsx` and `ai-missing-destination-chat.test.tsx`, including actual Hybrid local dispatch without network access.

- Round 5 E leftovers: record details (`EvidenceArchivePanel/ArchiveContents`) show the first 8 chars of the event id plus a "Copy" link that copies the full id; chat empty-state "again" chips lead with the task name (`evesense.router.intents.*`, omitted for `auto`); unused key `evesense.details.statVersion` removed; Template Library tiles show no generic "Automation" label (nothing to change). Tests: `evidence-archive-panel.test.tsx`, `chat-empty-state-again.test.tsx`. The chat "Sent" line does not live-update when Activity later completes (known limitation).

### Foreground speaker inside Hands-free — 2026-12-12

- `HandsFree/useSmartSpeaker` reuses foreground native dictation, receipt/intent parsing, local drafts, quick reminders and TTS. States are waiting/listening/understanding/speaking. It pauses recognition for every read-back, waits the existing speech-duration estimate and stops TTS before resuming recognition; generation guards invalidate late results. Two unclear/silent confirmation retries are allowed. Captures call the existing `onReview` only after voice confirmation or the explicit Review button; no dispatcher call is added. Reminders and stored-draft removal also require confirmation.
- The supported vocabulary adapts digit amounts with nghìn/ngàn/k/triệu, debt, journal, reminders (8 pm or the existing quick default), draft read/discard and Activity. Unsupported commands read two examples. A completed local action or a reopened reply gets an eight-second follow-up when continuous conversation is enabled; normal command listening retains the existing thirty-second silence limit.
- `microphoneLease.ts` is a transient token lock for native resources, not a second state/settings store. The owner explicitly approved Home/native-capture wiring: all Hands-free entries use a two-second window and one configured haptic; shake/double-tap/mic do not replace the active speaker. Recorder/dictation reserve the mic before permission and release after disposal. Returning from a permission activity reacquires only if free. Dictation keeps a bounded final-result window after onStop, so late Android text arrives before handoff; stale callbacks cannot affect the next owner.
- Confirmed capture metadata selects the installed expense/debt/journal task with its connection intact, or reuses Home's existing template selection when not installed. The speaker releases the mic before handing off. It opens the normal review, never submits by itself. Confirmed Activity opens the existing tab (newest first), with no new route or date filter.
- Default wake preference is OFF; Zustand's existing merge preserves saved values. Wake recognition is prefix-only, accent/case insensitive and foreground-only; whole send/cancel commands take precedence. The settings switch keeps its unsupported badge until real Vietnamese recognition is verified; tap-to-wake is the primary entry. Keep every existing Stop/Resume/Close/Review control, use text links for secondary actions and disable pulse/modal animation under Reduce Motion.
- Regressions: `smart-speaker.test.tsx`, `smart-speaker-sheet.test.tsx`, `speaker-home-integration.test.tsx`, `speaker-microphone-integration.test.tsx`, plus existing hands-free/settings/native-capture tests. Real microphone/TTS/wake-word behavior has not been checked. Private logs: workspace `.local/smart-speaker-2026-12-12/`.

Intent step (26/12/2026): when the chat has earlier messages `04-rewrite` runs first; then every message goes through `cloudRouter/05-intent`, a classifier with exactly three intents and no sub-kinds: `greeting` (the `06-greeting` LLM replies and asks what to note, with task chips), `off_topic` (the `07-off-topic` LLM answers the question, no chips) and `action` (`08-route` loads the task descriptions and picks the workflow). The route step still reads `previous_capture` and returns `corrects_previous` for a correction, which always goes to the previous capture's workflow. The route prompt answers only `route` or `ask`; there is no `chat` or `none` there any more. Each prompt is in Vietnamese and pinned by its version and hash in `__tests__/cloud-router-schema.test.ts`. Cases: `__tests__/fixtures/intent-cases.json`, live check `node scripts/eval-intent.mjs` (OpenAI only, never Make).


## Chốt học phần và nhánh base — 26/12/2026

Chủ dự án chọn giữ bản EveSense đầy đủ trên main và thêm nhánh base của App-CrossPlatform để tái sử dụng. Base lấy component hiện tại, tách domain sản phẩm khỏi shell/store/navigation và chia theme thành core dùng chung cùng hai preset: default (light/Apple Glass/Aurora theo tag archive/base/pre-evesense) và evesense (dark/Liquid/minimal). Hai preset dùng một store và cùng component, không sao chép UI theo theme. Xem hướng dẫn ở nhánh base; sửa shared code thành commit có phạm vi riêng trước khi đưa sang sản phẩm.

Bản chốt đồng bộ 36 workflow, gồm ba interaction workflow setup_required. Nguồn generator form được cập nhật để giữ metadata family/money/routerFields đã có ở app; 30 form nghiệp vụ và hai định nghĩa chỉ phục vụ router. Fixture setup giữ rõ ngoại lệ .env.local.example để không phụ thuộc ignore toàn cục của từng máy. Kiểm thử app bổ sung xác nhận ba workflow mới và vẫn giữ readiness chưa nghiệm thu.

Tài liệu cá nhân, cấu hình, bản sao và xưởng BA local được bảo toàn riêng; không đưa vào commit/push. Dọn local chỉ thực hiện sau khi kiểm tra bản GitHub và bộ khôi phục.

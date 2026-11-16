# React Native Universal Base App (Starter Template)

## Nhánh TH5 — Chat 1-1 Firebase

`feat/practice-05-firebase-chat` kế thừa base `c71efe3`: đăng ký/đăng nhập Firebase, danh bạ realtime, Home/unread, chat văn bản/vị trí, session restore, đăng xuất và thông báo mẫu. Android cài riêng dưới tên **Chat TH5** (`com.reactnative.practice05`).

- [Hướng dẫn tạo Firebase và chạy Android từng bước](docs/practice-05-firebase-setup.md)
- [Đối chiếu yêu cầu và bằng chứng kiểm chứng](docs/practice-05-verification.md)
- [Checklist nộp riêng TH5/TH6 và kịch bản quay](docs/practice-submission-checklist.md)
- Cấu hình cá nhân dán nhanh nằm trong `docs/local/` (Git ignore). Giao diện TH5 kế thừa Theme Studio/Lab, header nổi, dock kính, icon Lucide và composer gọn từ base.
- `npm run package:th5`: xuất source ZIP từ commit TH5, loại dependency/build/Pods/cấu hình riêng. Chưa thay thế bộ ảnh/video nộp bài.

### Ảnh và video kiểm chứng

**Video** (mở trực tiếp trên GitHub hoặc tải về):

| Video | Nội dung |
|---|---|
| [Hai thiết bị Android – Firebase cloud](docs/assets/practice-05/videos/th5-two-devices-firebase-cloud.mp4) | Bài nộp: AVD + Samsung A05s, chat hai chiều, tin vị trí, badge chưa đọc (86 giây) |
| [Điện thoại thật – giao diện chat cuối](docs/assets/practice-05/videos/chat-ui-final-phone.mp4) | Home có dải người gần đây → mở chat, "đang nhập…", thả cảm xúc, thu hồi (Samsung A05s) |
| [Emulator – giao diện chat cuối](docs/assets/practice-05/videos/chat-ui-final-emulator.mp4) | Cùng phiên, góc nhìn người gõ/gửi (AVD Small_Phone_20_9) |

**Ảnh chụp từ app Android (Firebase cloud):**

| Đăng ký | Danh bạ online | Home + chưa đọc | Chat văn bản + vị trí |
|:-:|:-:|:-:|:-:|
| <img src="docs/assets/practice-05/firebase-cloud/register.png" width="190"> | <img src="docs/assets/practice-05/firebase-cloud/contacts-online.png" width="190"> | <img src="docs/assets/practice-05/firebase-cloud/home-unread.png" width="190"> | <img src="docs/assets/practice-05/firebase-cloud/chat-text-location.png" width="190"> |

**Giao diện chat bản cuối (16/11/2026, Firebase cloud, 2 thiết bị thật):**

| Home + người gần đây | Người kia đang nhập | Nhấn giữ: cảm xúc |
|:-:|:-:|:-:|
| <img src="docs/assets/practice-05/chat-ui-final/01-home-recent-people.png" width="230"> | <img src="docs/assets/practice-05/chat-ui-final/02-peer-typing.png" width="230"> | <img src="docs/assets/practice-05/chat-ui-final/03-reaction-sheet.png" width="230"> |

| Nhấn giữ tin của mình: thu hồi | Tin đã thu hồi + cảm xúc | Emulator (người gửi) |
|:-:|:-:|:-:|
| <img src="docs/assets/practice-05/chat-ui-final/04-recall-sheet.png" width="230"> | <img src="docs/assets/practice-05/chat-ui-final/05-recalled-and-reaction.png" width="230"> | <img src="docs/assets/practice-05/chat-ui-final/06-emulator-chat.png" width="230"> |

Gồm: header avatar + "Đang hoạt động", tick ✓✓ đã xem, giờ nằm trong bong bóng, badge chưa đọc pill, thanh nhập capsule nổi, danh sách cuộn sát header/thanh nhập, thu hồi (khung nét đứt, đồng bộ realtime) và thả cảm xúc. Trong ảnh điện thoại, bong bóng tròn "Crystara" là overlay của chính điện thoại thử, không thuộc app.

## Nền tảng hội thoại dùng lại (TH5 → TH6)

Nhánh `base/pre-evesense` từ base `4687f80` có form xác thực, UI tin nhắn/composer/inbox/image viewer, adapter Firebase tùy chọn, presence/readStatus/typing, notification feed, picker/GPS thật, Cloudinary unsigned upload và clipboard hệ điều hành. Base chạy không cần cloud; demo UI tại **Home → Storybook → Bộ giao diện hội thoại dùng chung**.

- [API, cấu hình, giới hạn và bảng đối chiếu](docs/BASE_MESSAGING.md)
- [Đề TH5 nguyên văn](docs/assignments/practice-05-original.md)
- [Đề TH6 nguyên văn](docs/assignments/practice-06-original.md)
- `npm run test:firebase`: kiểm thử Rules bằng Database Emulator project demo; không deploy.

Cần rebuild native sau cài dependency (iOS: pod install/build trên macOS). TH5/TH6 có nhánh và bộ nộp riêng; module nền/demo không thay thế kiểm chứng chat nhiều thiết bị.

> Bộ khung ứng dụng di động đa nền tảng (React Native 0.87+ New Architecture & TypeScript) chuẩn công nghiệp, sẵn sàng cho mọi thể loại đồ án và dự án thực tế: **App Local Offline**, **App Kết nối Server REST API**, hoặc **App Trợ lý AI**.

---

## 🚀 Điểm Nổi Bật (Key Features)

* **Architecture:** Cấu trúc phân lớp chuẩn công nghiệp (`src/`), hỗ trợ Path Aliases (`@/*`).
* **Modular Component Architecture:** Mọi component đều được chuẩn hóa theo cấu trúc tách biệt rõ ràng:
  * `[Component].tsx`: Logic render giao diện thuần túy.
  * `styles.ts`: Định nghĩa kiểu dáng qua `StyleSheet.create()`, tuyệt đối không dùng inline styles.
  * `types.ts`: Toàn bộ TypeScript interfaces & props tách biệt.
  * `constants.ts`: Các hằng số, giá trị mặc định của component (nếu có).
  * `index.ts`: Re-export sạch sẽ, hỗ trợ import tiện lợi.
* **Crash Resilience & Error Boundary:** Tích hợp sẵn `ErrorBoundary` chống văng app khi gặp lỗi JavaScript runtime và `useDoubleBackExit` chống thoát nhầm trên Android.
* **Design System Toàn Cầu:** Bảng màu Semantic Palette (50–950), Thang Bo góc (`none` đến `pill`), Khoảng cách (`Spacing`), Kiểu chữ (`Typography`) và Đổ bóng Cross-platform (`Shadows`).
* **Bộ UI Components Chuẩn Hóa:**
  * `AppButton`: Nút bấm đa năng chuẩn Agency/Apple-tier: 7 biến thể (`primary`, `secondary`, `outline`, `tonal`, `danger`, `ghost`, `glass`), 3 kích thước (`sm`, `md`, `lg`), tích hợp icon SVG Lucide (tránh lỗi ô vuông `[ ]`), và tự động phản hồi rung xúc giác (Haptics).
  * `ConfirmDialog`: Hộp thoại xác nhận hành động theo Theme (Xác nhận xóa, Đăng xuất, Hủy thao tác).
  * `AppCheckbox`: Hộp tích chọn tùy chỉnh có hiệu ứng và nhãn.
  * `AppSwitch`: Nút gạt bật/tắt thiết lập (Ghi nhớ đăng nhập, Nhận thông báo).
  * `OfflineBanner`: Thanh thông báo ngoại tuyến tự động xuất hiện khi mất mạng kèm nút chạm để thử lại.
  * `AppSearchBar`: Thanh tìm kiếm thời gian thực, tích hợp sẵn debounce, nút xóa nhanh và nút bộ lọc.
  * `OptimizedList`: Danh sách hiệu năng cao tối ưu số node render, tích hợp sẵn EmptyState, Loading và Pull-to-refresh.
  * `ScreenWrapper`: Tự xử lý SafeArea chống tai thỏ, Dark Mode & ẩn bàn phím tự động.
  * `AppHeader`: Thanh tiêu đề tùy biến (Title, Subtitle, Back, Action buttons).
  * `AppLogo`: Logo vector đa sắc thái Gradient.
  * `AppInput`: Ô nhập chuẩn kèm Icon, ẩn/hiện mật khẩu, báo lỗi đỏ.
  * `AppCard`: Thẻ đa biến thể (`elevated`, `outlined`, `flat`) hỗ trợ chạm và bo góc tùy biến.
  * `AppBadge`: Huy hiệu trạng thái (`success`, `warning`, `error`, `info`, `neutral`).
  * `Skeleton` & `SkeletonCard`: Khung xương tải dữ liệu nhấp nháy 60 FPS Native Driver.
  * `EmptyState`: Màn hình thông báo danh sách trống thân thiện kèm nút hành động.
  * `LoadingOverlay`: Lớp phủ mờ xoay vòng khi đang xử lý giao dịch.
* **Chuẩn Hóa Icon Vector SVG 100% (`lucide-react-native`):**
  * Loại bỏ hoàn toàn icon font vector cũ (nguyên nhân gây ô vuông rỗng `[ ]` trên React Native New Architecture), thay thế bằng SVG render native mượt mà và sắc nét tuyệt đối.
* **Đồng Bộ Hóa Chế Độ Giao Diện Toàn Cầu (Synchronized Dark/Light Mode):**
  * 100% component đồng bộ qua `useThemeMode()`, đảm bảo khi chuyển đổi theme không bao giờ xảy ra tình trạng lệch màu hay chớp đen màn hình.
* **Hệ Thống API & Type Response Đầy Đủ:**
  * `apiClient`: Universal HTTP client hỗ trợ REST API và AI endpoints (`get`, `post`, `put`, `patch`, `delete`, `upload` multipart/form-data) cùng tệp mẫu cấu hình môi trường `.env.example`.
  * `ApiResponse<T>`, `ApiError`, `PaginatedResponse<T>`, `PaginationParams`, `RequestOptions`, `AiChatRequest`, `AiChatResponse`.
* **Thư Viện Validate & Schemas Chặt Chẽ:**
  * `zod`: Tích hợp schema xác thực form (`loginSchema`, `registerSchema`, `searchSchema`) đa ngôn ngữ kèm hàm `validateWithZod(schema, data, t?)` dịch thông báo lỗi trực tiếp theo ngôn ngữ đang chọn.
  * `validators`: Kiểm tra nhanh Email, Số điện thoại Việt Nam (03, 05, 07, 08, 09, +84), Độ mạnh mật khẩu, URL.
* **Cảm Biến Phản Hồi Rung (Haptics Vibration Feedback):**
  * `haptics`: Mô phỏng xúc giác chuẩn mực (`light`, `medium`, `heavy`, `success`, `error`, `cancel`) cho các tương tác bấm nút, gạt switch, chọn checkbox, mở dialog hoặc báo lỗi thao tác.
* **Xác Thực Sinh Trắc Học (Biometrics):**
  * `biometricService`: Nhận diện vân tay / Face ID an toàn, tương thích New Architecture kèm fallback xác thực trực quan.
* **Bảo Mật & Định Danh (Security & Crypto):**
  * `id`: Sinh UUID v4 (RFC4122), NanoID ngắn gọn, mã ShortCode OTP và Timestamp ID.
  * `cryptoHelper`: Băm SHA-256 và mã hóa/giải mã đối xứng an toàn cho thông tin nhạy cảm.
  * `secureStorage`: Lớp lưu trữ mã hóa tự động trên nền AsyncStorage.
* **Cử Chỉ Màn Hình & Chuyển Động Thông Minh (Smart Touch & Motion Gestures):**
  * `useSwipeGesture`: Nhận diện vuốt 4 hướng (Trái, Phải, Lên, Xuống) qua PanResponder.
  * `useDoubleTap`: Nhận diện chạm đúp dưới 300ms.
  * `useShakeDetection`: Nhận diện chuyển động lắc điện thoại qua cảm biến gia tốc, phản hồi rung mạnh (`haptics.heavy()`), cơ chế cooldown chống lặp và hàm `simulateShake()` cho máy ảo / test.
  * `haptics`: Phản hồi xúc giác rung chống crash an toàn tuyệt đối trên Android (bọc kiểm tra `android.permission.VIBRATE` qua `PermissionsAndroid.check`).
  * `GestureCard`: Thẻ tương tác phản hồi cử chỉ trực quan.
* **Cầu Nối Widget & In-App Webview:**
  * `widgetBridgeService`: Xuất snapshot dữ liệu app đồng bộ ra Android AppWidget / iOS WidgetKit.
  * `WidgetCard`: Component widget bảng điều khiển trong app.
  * `AppWebView`: Khung sườn trình duyệt web an toàn tích hợp.
* **Quản Lý & Xuất Nhập File Cục Bộ (Local File I/O & Native Sharing):**
  * `fileService`: Quản lý lưu trữ tệp văn bản và JSON chuẩn hóa bằng SQLite JSI, hỗ trợ đọc, ghi, liệt kê, xóa và chia sẻ/xuất file ra ngoài ứng dụng qua **Native OS Share Sheet** (`shareHelper`).
* **Quyền Thiết Bị (Device Permissions):**
  * `permissions`: Trợ thủ xin quyền thiết bị an toàn trên Android & iOS (Camera, Thư viện ảnh, Thông báo, Microphone, Vị trí).
* **Deep Linking Tích Hợp:**
  * `linking`: Cấu hình mở app từ liên kết URL (`reactnative://` hoặc `https://reactnativebase.app`).
* **Lộ Trình Mở Rộng Native (Expansion Roadmap):**
  * Hướng dẫn chi tiết cách gắn camera picker native, webview native, Android/iOS home screen widget tại `docs/EXPANSION_ROADMAP.md`.
* **⚡ Kiến Trúc Tối Ưu Hiệu Năng Cực Hạn (Extreme Performance Architecture):**
  * Hướng dẫn chi tiết tại [`docs/PERFORMANCE_OPTIMIZATION_GUIDE.md`](file:///g:/study_material/HK7/AppCrossplatform/ReactNative/docs/PERFORMANCE_OPTIMIZATION_GUIDE.md).
  * **Gradle & Android Native**: Cấp phát JVM 4GB Heap, đa tiến trình song song, Build Cache, R8 Bytecode Optimizer, thu nhỏ APK ~60%, strip sạch logs `android.util.Log` trong Release.
  * **Hermes & Metro**: Hermes AOT Bytecode Compilation + Metro Inline Requires (giảm 50% thời gian khởi động lạnh).
  * **React Runtime & GC Prevention**: 100% Component bọc `React.memo`, tách `createStyles` ra khỏi render scope, virtualized `OptimizedList`.
  * **GPU Motion 120 FPS**: 100% Animation chạy trên `useNativeDriver: true`, tích hợp chế độ `Reduce Motion` và `ComponentMotionInspector`.
* **Tối Ưu Hiệu Năng & Chống Spam Sự Kiện:**
  * `useNetworkStatus`: Giám sát trạng thái kết nối Internet và tự động kiểm tra lại khi mở app.
  * `useDebounce`: Hoãn cập nhật state cho đến khi dừng gõ.
  * `useThrottle`: Giới hạn tần suất xử lý giá trị (scroll offset).
  * `useThrottleCallback`: Chống người dùng spam click nhiều lần vào nút Thanh toán / Gửi đơn / Gọi API.
  * `removeVietnameseTones`: Chuẩn hóa tiếng Việt có dấu thành không dấu để tìm kiếm gõ không dấu vẫn ra chính xác.
  * `timeAgo`: Định dạng thời gian tương đối bằng tiếng Việt ("Vừa xong", "5 phút trước", "Hôm qua").
  * `formatFileSize`: Định dạng dung lượng tệp (B, KB, MB, GB).
* **Thông Báo Toàn Cục (In-App Toast):** `useToast()` trượt từ đỉnh màn hình bằng Spring Animation mượt mà.
* **Cơ Sở Dữ Liệu SQLite Siêu Tốc:** `@op-engineering/op-sqlite` chạy JSI C++ trực tiếp trên New Architecture.
* **Lưu Trữ Bền Vững:** `appStorage` trên nền `@react-native-async-storage/async-storage`.
* **Chuẩn Hóa Đa Ngôn Ngữ Song Ngữ (i18n):** `i18next` + `react-i18next` hỗ trợ chuyển đổi Tiếng Việt & Tiếng Anh tức thì, phân chia theo các namespaces rõ ràng (`common`, `validation`, `network`, `home`, `details`, `dialogs`, `splash`, `crypto`, `gestures`, `biometrics`, `widget`).
* **Phong Cách Thiết Kế Apple iOS 18 Cupertino & Liquid Glass:**
  * Thẻ kính mờ Liquid Glass (`GlassCard`) viền phản xạ ánh sáng (Specular Highlight) và hào quang tinh tế.
  * Bộ màu Apple System Colors (`AppleColors`) & Tokens Liquid Glass (`AppleGlassTokens`).
  * Cơ chế chuyển đổi giao diện mô-đun an toàn (`themeStyle: 'default' | 'apple-glass'`), không phá vỡ UI mặc định.
* **Kiến Trúc Kết Nối Thời Gian Thực Đa Nền Tảng (Universal Real-Time WebSocket):**
  * `socketService`: Tự động kết nối lại lũy thừa (Exponential Backoff), hàng đợi tin nhắn ngoại tuyến (Offline Queue), nhịp tim định kỳ (Heartbeat Ping/Pong 30s) và bộ lắng nghe sự kiện có định kiểu (Typed Pub/Sub).
  * Tài liệu so sánh chuyên sâu WebSocket vs. SSE vs. WebRTC tại `docs/REALTIME_GUIDE.md`.
* **Chuẩn Mã Hóa Tương Thích Server Backend (Server-Compatible AES-256):**
  * Định dạng payload tiêu chuẩn `AESP256:iv:salt:ciphertext:tag` hỗ trợ đầy đủ IV, Salt, Ciphertext và Auth Tag băm kiểm tra tính toàn vẹn.
  * Tương thích 100% với Node.js, Python, Java Spring Boot và Go. Hướng dẫn kèm mã nguồn backend hoàn chỉnh tại `docs/SERVER_ENCRYPTION_GUIDE.md`.
* **Quản Trị Phiên Bản & Cập Nhật:** `appUpdateService` so sánh phiên bản và nhắc nhở người dùng cập nhật qua Store.

---

## 🛠 Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Cài đặt thư viện:
```bash
pnpm install
```

### 2. Chạy máy ảo Android:

Bật máy ảo trong Android Studio, sau đó chạy một lệnh tại thư mục dự án:

```bash
pnpm android
# Hoặc: npm run android
```

Lệnh tự bật Metro trong cùng terminal, chờ server sẵn sàng rồi build/cài/mở app. Giữ terminal này mở khi dùng bản debug; nhấn `Ctrl+C` để dừng. `android:fast` (x86_64) và `android:device` (arm64-v8a) cũng dùng luồng này. Metro đang chạy cho đúng dự án sẽ được dùng lại và tiếp tục do terminal ban đầu quản lý; log Metro vẫn ở terminal đó. Lệnh Android giữ phiên hiện tại bằng cách theo dõi server cho đến khi bạn nhấn `Ctrl+C` hoặc Metro ngừng hoạt động, kể cả sau khi build thành công. Khi dùng lại Metro, `Ctrl+C` chỉ kết thúc phiên Android hiện tại.

Truyền tùy chọn CLI như `npm run android -- --port 8082` để đổi cổng, hoặc `npm run android -- --no-packager` để tự quản lý Metro. Lệnh từ chối dùng cổng của dự án/server khác. `npm start` vẫn có thể dùng riêng khi cần.

Nếu app debug mở ra trắng và log báo `Cannot connect to Metro`, chạy lại `npm run android`. Cũng có thể tự bật `npm start`, kết nối lại cổng và mở lại app (không cần xóa dữ liệu):

```bash
adb reverse tcp:8081 tcp:8081
adb shell am force-stop com.reactnative
adb shell am start -n com.reactnative/.MainActivity
```

### 3. Kiểm định chất lượng code (Pre-flight Quality Check):
```bash
pnpm lint          # Kiểm tra ESLint (0 errors, 0 warnings)
npx tsc --noEmit   # Kiểm tra kiểu dữ liệu TypeScript (0 errors)
pnpm test          # Chạy toàn bộ Unit Tests Jest (100% pass)
```

---

## 📁 Cấu Trúc Thư Mục Chuẩn

```text
src/
├── assets/             # Hình ảnh, icons, fonts
├── components/         # Reusable atomic UI & Toast
│   ├── common/         # Mỗi component là 1 thư mục gồm: .tsx, styles.ts, types.ts, index.ts
│   │   ├── AppBadge/
│   │   ├── AppButton/
│   │   ├── AppCard/
│   │   ├── AppCheckbox/
│   │   ├── AppHeader/
│   │   ├── AppInput/
│   │   ├── AppLogo/
│   │   ├── AppSearchBar/
│   │   ├── AppSwitch/
│   │   ├── AppText/
│   │   ├── ConfirmDialog/
│   │   ├── EmptyState/
│   │   ├── ErrorBoundary/
│   │   ├── LoadingOverlay/
│   │   ├── OfflineBanner/
│   │   ├── OptimizedList/
│   │   ├── ScreenWrapper/
│   │   ├── Skeleton/
│   │   ├── WidgetCard/
│   │   ├── GestureCard/
│   │   ├── AppWebView/
│   │   └── GlassCard/          # Apple Liquid Glass Cupertino card
│   └── toast/          # In-App spring toast provider & hook
├── constants/          # Colors, appleTheme (AppleColors & GlassTokens), Spacing, Typography, Shadows
├── hooks/              # useAppStore (ThemeStyle), useGestures (Swipe & Shake), useDebounce...
├── i18n/               # vi.json, en.json, cấu hình i18next
├── navigation/         # React Navigation v7 Native Stack & deep linking
├── screens/            # Splash, Home, Details (mỗi screen có styles.ts riêng)
├── services/           # ApiClient, realtime (WebSocket), SQLite, fileService, biometricService, storage
├── types/              # Định nghĩa types toàn cục (api.ts, models.ts, index.ts)
└── utils/              # id, crypto (AESP256), image, file, clipboard, browser, haptics, permissions, schemas
```

## Kiểm thử trên npm và pnpm

Cấu hình Jest hỗ trợ cả đường dẫn npm thông thường và `node_modules/.pnpm/`. Bộ kiểm thử Atomic Design dùng các glass organism hiện có: `GlassTile` và `AppleGlassCard` (thay cho `GlassCard` cũ). Chạy `npm test -- --runInBand` khi cần giới hạn worker.

## LayoutAnimation trên React Native 0.87

LayoutLab dùng LayoutAnimation trực tiếp trên New Architecture, không gọi API bật thử nghiệm cũ khi import. Điều này tránh cảnh báo development che vùng thao tác của ứng dụng.

## Bổ sung UI dùng chung

Base có `AppDateTimeInput` (native Android/iOS, đồng bộ theme), AppInput hỗ trợ nhập nhiều dòng và AppBottomNav hỗ trợ long press/giảm chuyển động/haptics. Sau khi cài dependency datetimepicker, build lại Android/iOS (iOS cần cập nhật Pods).

NavigationContainer cũng đồng bộ với màu/theme của ứng dụng, giữ nền trong suốt ở chế độ kính và không tạo theme mới khi dữ liệu nghiệp vụ thay đổi.

### Ô nhập dài, header căn trái và segmented control

AppInput nhiều dòng mặc định dùng bo góc card, kể cả preset pill; vẫn tôn trọng borderRadius truyền rõ ràng. AppHeader căn trái bỏ khoảng trống đầu nếu không có back/action. AppSegmentedControl cung cấp trạng thái chọn/vô hiệu hóa cho trợ năng và tôn trọng tùy chọn haptics toàn cục.


## Shared screen composition and product branches

Prefer the base UI before building product UI: AppScreenLayout/ScreenWrapper, AppHeader, AppNavigationTabBar/AppBottomNav, AppCard, AppListItem/AppListGroup, AppDivider, EmptyState and the existing form controls. Product screens own business data, translated labels and navigation destinations.

- AppScreenLayout composes ScreenWrapper + AppHeader, standard content spacing and a fixed footer. Conditional null/boolean footers reserve no space; Storybook demonstrates both variants. It owns the top safe area through AppHeader; set bottomInset=false when a tab bar handles the bottom inset. ScreenWrapper header/footer stay outside the scrolling body; keyboard avoidance uses padding on iOS and height on Android.
- AppNavigationTabBar connects AppBottomNav to React Navigation bottom-tabs v7. Item keys are route names; selection comes from navigator state, tabPress can be prevented, long press is emitted and the bar hides for the keyboard. Render it as a React element in a stable tabBar callback. Applications supply labels/icons and their own typed route lists.
- Use surface="solid" on AppScreenLayout, AppCard and AppListGroup for opaque semantic surfaces without resetting the saved glass theme or accent. The default surface="theme" preserves existing behavior. AppCard accepts token-based gap and forwards accessibility/test/disabled props. AppListItem preserves disabled button semantics and respects the global haptics preference.
- Storybook's shared layout preview uses a real independent tab navigator. Base component tests cover safe area composition, accessible disabled actions and navigation events.
- Develop generic improvements on main (or a dedicated base branch), update README/CONVENTIONS/SKILL/Storybook/tests, run lint + tsc + tests, then commit the base change. Merge main into product branches before using the new API. Keep branding, domain types/store data and product routes out of base commits. Synchronize shared changes through Git; do not maintain copied components in each app.


### Reusable swipe actions
`AppSwipeableRow` adds controlled swipe-left action trays with icon/label slots, spring motion, disabled states and hidden accessibility actions while closed. Storybook includes a translated archive/delete preview. It uses React Native PanResponder/Animated; no extra dependency. Destructive confirmation and persistence stay with the product. See `docs/CONVENTIONS.md`.


### Reviewed Android build dependencies (2026-11-02)

Declare the Babel export-namespace plugin and RN-matched hermes-compiler directly for pnpm release bundles; cap Android bundle workers at two. Align root Kotlin2.2.10 with the resolved Gradle Kotlin/KSP toolchain. Keep main's existing scripts/android.js launcher and navigation versions: these fixes do not require downgrading dependencies or replacing the runner. Native dependencies require rebuilding the app.


### Reviewed shared UI surfaces (2026-11-02)

Keep appearance in the existing store and Theme Studio. The floating-pill header uses a real pill radius by default; explicit radius/variant overrides and stored preferences still win. Floating/frosted docks and the pill header use card-colored F5 surfaces and stronger borders; labels remain fully opaque. Selected nav fill/border is clearer without replacing the mesh background.

Use `readableAccentColor` for small accent labels on tonal surfaces: retain primary when it meets4.5:1, otherwise try primaryDark and finally black/white. Filled buttons use `readableOnColor`, preserving explicit caller colors; minimum button target is44dp. Light info text uses cyan700. These checks cover known opaque palette pairs, not arbitrary translucent/custom surfaces or full-app accessibility conformance.

Glass card highlights must follow the same radius as the card, with pointerEvents="none" so the decorative layer never captures touches. OfflineBanner placement="inline" reserves layout space for navigation shells; existing floating placement remains the default. Preserve main's AppCard surface/gap/disabled/accessibility API, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar and AppSwipeableRow when backporting; do not replace these with older study-branch files.

Validation messages (AppInput/AppSelect/AppDateTimeInput) and destructive list labels use errorText rather than fill-red; selected AppSelect/outline segments use readableAccentColor. Keep caller overrides available.


## Messaging foundation follow-up

Auth sessions expose optional `User.profileComplete` for profile repair. Chat UI base: `AppTypingIndicator`, `AppChatHeaderTitle`, pill composer, tick seen status and pill unread badges in `AppInboxItem`; `AppAuthForm` accepts `pill`. AppAuthForm and AppMessageComposer accept optional `inputVariant` while retaining inherited defaults. Presence cleanup drains pending setup and refuses writes after identity changes. Rules tests use separate ports (9001/4401/4501) so they can run alongside a live emulator app. See [BASE_MESSAGING.md](docs/BASE_MESSAGING.md).

### Messaging UI polish (2026-11-16)

Shared composer supports `compact` with accessible Lucide camera/location/send actions and a growing draft; `AppInput.multilineDensity="compact"` is opt-in, preserving ordinary textareas. Inbox rows accept `previewIcon`; location bubbles use vector icons and coordinates. Messaging labels contain text only; emoji remain for reactions. Storybook MessagingPreview demonstrates the compact composer on the inherited theme. Keep spacing/color rules in companion styles and preserve Theme Studio preferences.

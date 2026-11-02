# StudyFlow — Thực hành 4: API & Offline Mode

Phiên bản nâng cấp TH3: REST API json-server, cache AsyncStorage, outbox bền vững, cập nhật lạc quan và tự đồng bộ có xử lý xung đột. Giữ hệ giao diện/theme của React Native Base.

**Chạy bằng ba terminal riêng:**

```bash
# Terminal 1 — API
pnpm api
# Terminal 2 — Metro: giữ mở, nhấn r để reload
pnpm start
# Terminal 3 — build/cài/mở app, hoàn tất rồi trả terminal là bình thường
pnpm android:fast
```

Metro đã chạy trên8081 thì dùng terminal Metro đó; không mở thêm server trùng cổng. Fast Refresh tự cập nhật JS/TS khi lưu; thay native/Gradle cần build lại. Bản release dùng cho demo offline/restart có bundle riêng và không có menu reload Metro.

[Đề đầy đủ](docs/practice-04-assignment.md) · [Đối chiếu từng tiêu chí và tự review](docs/practice-04-audit.md) · [Giải trình khác biệt](docs/practice-04-defense.md) · [Báo cáo nộp](docs/practice-04-submission.md) · [Kiểm chứng](docs/practice-04-verification.md) · [Kịch bản video](docs/practice-04-demo.md).

## Kế thừa Thực hành 3

Ứng dụng quản lý học tập dùng cá nhân trên một thiết bị, hoạt động offline: 5 Bottom Tabs, 4 màn hình chi tiết Native Stack, tìm kiếm môn, lịch tuần, bài tập, hồ sơ và kết quả. Thêm/sửa/xóa dữ liệu, chỉnh học kỳ và trọng số điểm; lưu bằng Zustand + AsyncStorage sẵn có, sao lưu JSON qua menu chia sẻ và khôi phục bằng cách dán nội dung có xem trước/xác nhận.

Giao diện sử dụng trực tiếp **AppHeader, AppBottomNav, AppCard, AppInput, AppSelect, AppDateTimeInput, AppScrollView, ConfirmDialog và ThemeStudioModal** của base. Nền **AppleMeshBackground** dùng chung xuyên suốt navigator; giữ tùy chọn sáng/tối/hệ thống, Glass/Flat, màu nhấn, nền mesh, bo góc, kích thước điều khiển/chữ, kiểu header, haptics và giảm chuyển động. Không có hệ theme hoặc store riêng cho StudyFlow. Header học tập căn trái, lề nội dung 16dp đồng nhất; bộ lọc ngắn, ngôn ngữ và loại buổi học dùng AppSegmentedControl. Thẻ bài tập hiển thị đếm ngược tương đối ("Hôm nay", "Còn 2 ngày", "Quá hạn 1 ngày") kèm icon và nút hoàn tất màu ngọc bích `success` nổi bật. Điểm số phân loại học lực A/B/C/D/F và tính GPA hệ 4. Lịch học phân biệt Lý thuyết/Thực hành và hiển thị buổi học đang diễn ra. Form dùng textarea bo góc card và nút lưu/hủy toàn chiều ngang. `StudyPage` neo cố định `AppHeader` ở trên đỉnh giúp tránh va chạm đè chữ và loại bỏ lỗi Skia font cache, đồng thời chừa khoảng đệm an toàn dưới đáy cho thanh tab điều hướng nổi.

Xem [hướng dẫn và kịch bản demo](docs/practice-03-guide.md), [phạm vi triển khai](docs/practice-03-plan.md), [kết quả kiểm chứng và giới hạn phát hành](docs/practice-03-verification.md). [Ảnh Tổng quan](docs/practice-03/screenshots/overview.png) · [Theme Studio](docs/practice-03/screenshots/theme-studio.png).

Mã nghiệp vụ: `src/screens/Study/`, `src/data/study/`, `src/types/study.ts`, `src/utils/study.ts`, `src/utils/studyData.ts`, `src/hooks/useStudyClock.ts`. `StudyPage` và các thẻ học tập chỉ ghép component base; `StudyTabBar` nối sự kiện React Navigation với AppBottomNav. Toàn bộ dữ liệu bền vững nằm tại `src/hooks/useAppStore.ts`; dữ liệu mẫu chỉ dùng khi khởi tạo hoặc khi người dùng yêu cầu nạp lại. Các màn hình demo base vẫn được giữ.

Chạy `pnpm start` và `pnpm android:fast` (build lại native sau khi cài thư viện chọn ngày/giờ). Bottom Tabs `7.19.0` dùng elements `2.9.43` qua overrides pnpm để tương thích native `7.4.1`. Nhánh `fix/base-runtime-and-tests` chứa riêng sửa lỗi và cải tiến component dùng chung, có thể đưa về `main` độc lập với StudyFlow.

---

# React Native Universal Base App (Starter Template)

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
  * `AppButton`: Nút bấm đa năng chuẩn Agency/Apple-tier: 8 biến thể (`primary`, `secondary`, `outline`, `tonal`, `danger`, `success`, `ghost`, `glass`), 3 kích thước (`sm`, `md`, `lg`), tích hợp icon SVG Lucide (tránh lỗi ô vuông `[ ]`), và tự động phản hồi rung xúc giác (Haptics).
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
```bash
# Bật máy ảo trong Android Studio trước, sau đó chạy:
pnpm android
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


### Release bundle dependency (November 2026)

Declare `@babel/plugin-transform-export-namespace-from` directly in devDependencies because babel.config.js loads it. Do not depend on pnpm exposing transitive Babel plugins. Android bundle workers are capped at two to keep release builds usable on development machines.

Hermes V1 release compilation with pnpm requires a direct `hermes-compiler` devDependency matching React Native (RN 0.87.1: `250829098.0.17`), because Gradle resolves it from the project node_modules root. Update this pin when upgrading RN.


## StudyFlow — Thực hành 4: API & Offline

Nhánh `feat/practice-04-api-offline` kế thừa `feat/practice-03-study-management` tại `4f1bffa`. Giữ React Native CLI/TypeScript và toàn bộ hệ thống giao diện của base; các khác biệt so với yêu cầu Expo/JavaScript được nêu rõ trong [giải trình](docs/practice-04-defense.md). Đây là mock backend phục vụ thực hành, chưa phải dịch vụ production có xác thực.

### Chạy trên Android Emulator

```bash
pnpm install --frozen-lockfile
pnpm api
# Terminal khác:
pnpm android:fast
```

API dùng json-server **0.17.4**, `db.json`, cổng 3000, độ trễ 800 ms; mặc định chỉ lắng nghe `127.0.0.1`. Android Emulator gọi máy host bằng `http://10.0.2.2:3000`, cấu hình tại `src/config.ts`; iOS Simulator dùng localhost. Với Android thật nối USB, đổi BASE_URL thành `http://127.0.0.1:3000` và chạy `adb reverse tcp:3000 tcp:3000`. Không dùng Expo Go cho codebase native này. iOS cần `pod install` và chưa được kiểm chứng trong môi trường Linux.

Để demo **tắt mạng rồi khởi động lại app**, cần bản đã đóng gói JavaScript; debug phụ thuộc Metro sẽ không đại diện cho kiểm thử này:

```bash
cd android
./gradlew :app:installRelease -PreactNativeArchitectures=x86_64 --max-workers=2
# Điện thoại thật: thay x86_64 bằng arm64-v8a
```

APK tại `android/app/build/outputs/apk/release/app-release.apk`. Bản release hiện ký bằng debug key kế thừa từ base để thực hành; cần signing key riêng trước khi phát hành. HTTP chỉ được mở cho các địa chỉ local trong network_security_config.xml. Không bật cleartext toàn cục để dùng một IP LAN mới; thêm đúng host hoặc dùng USB/localhost.

### Luồng dữ liệu và xung đột B5

```mermaid
flowchart LR
    Screen[Màn hình] --> Hook[Context / Hook]
    Hook --> Service[Service + API client]
    Hook --> Store[useAppStore]
    Store --> Cache[AsyncStorage cache / outbox]
    Service --> API[json-server]
    Cache --> Sync[Sync worker FIFO]
    Sync --> API
    API --> Store
```

`AppDataContext` và `SyncContext` là facade trên Zustand, không tạo state cạnh tranh. Hydrate cache trước, sau đó revalidate API; savedAt và trạng thái offline/pending hiện trên màn hình. Mỗi ghi được kiểm tra, cập nhật lạc quan và lưu cùng outbox trước khi gửi. HTTP thất bại khi online hoàn tác; lỗi mạng/timeout giữ pending. Một worker tuần tự tự chạy khi reconnect, foreground và mỗi 15 giây khi online, dừng tại action lỗi đầu tiên. POST giữ ID ổn định để retry không tạo trùng.

Trước PATCH, worker GET bản ghi rồi so `updatedAt` với thời gian action offline. Nếu server mới hơn, bỏ action cũ cùng bản ghi, tải bản server và thông báo xung đột. JSON Server chưa có conditional transaction/ETag, nên GET–PATCH vẫn có race nếu nhiều client ghi đồng thời; không coi đây là đồng bộ production nhiều người dùng. Dữ liệu học tập TH3 được lưu vào legacyBackup trước lần chuyển sang API; backup/restore hiện tại giữ theme của thiết bị.

### Tài liệu nộp và kiểm chứng

- [Đề gốc chuyển Markdown](docs/practice-04-assignment.md)
- [Giải trình lựa chọn và đối chiếu đề](docs/practice-04-defense.md)
- [Báo cáo có thể dùng khi nộp](docs/practice-04-submission.md)
- [Kịch bản demo 3–5 phút](docs/practice-04-demo.md)
- [Kết quả kiểm chứng và giới hạn](docs/practice-04-verification.md)

Chạy `npm run lint`, `npx tsc --noEmit`, `npm test -- --runInBand` trước khi nộp. Không đưa node_modules/APK/build artifacts vào Git; video demo nộp kèm riêng theo hướng dẫn giảng viên.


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

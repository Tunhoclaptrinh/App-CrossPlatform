# Quy Chuẩn Lập Trình & Bảo Trì (Code Conventions & Maintenance Rules)

Tài liệu này định nghĩa toàn bộ quy chuẩn lập trình, đặt tên file, cấu trúc mã nguồn, quản lý state tập trung, xử lý hiệu năng, validation và quy tắc bảo trì bắt buộc áp dụng cho dự án React Native này.

---

## 1. 🚨 Quy Tắc Bảo Trì & Refactor Bắt Buộc

Mỗi khi thêm mới tính năng, sửa đổi hoặc tái cấu trúc (refactor) mã nguồn:
1. **Bắt buộc cập nhật tài liệu:**
   * Cập nhật `README.md` (danh mục tính năng & hướng dẫn).
   * Cập nhật `docs/CONVENTIONS.md` (nếu có quy chuẩn mới).
   * Cập nhật `docs/DESIGN_SYSTEM_STANDARDS.md` (quy chuẩn kích thước & tokens base).
   * Cập nhật AI Agent Skill: `.agents/skills/react-native-base/SKILL.md`.
2. **Quy tắc bắt buộc khi chỉnh sửa Base Components:**
   * Mọi cập nhật prop, variant hoặc tạo mới Base Component **BẮT BUỘC** phải cập nhật đồng bộ vào `StorybookShowcase.tsx` (`src/screens/Details/components/StorybookShowcase.tsx`) và file unit test `__tests__/components.test.tsx`.
   * Tuân thủ triệt để bảng kích thước `ControlSize` (`sm`: 36px, `md`: 44px, `lg`: 52px). Cấm hardcode magic numbers.
3. **Bắt buộc qua 3 cổng kiểm định (Pre-flight Checklist):**
   * `npm run lint` -> **Phải đạt 0 errors, 0 warnings**.
   * `npx tsc --noEmit` -> **Phải đạt 0 errors (clean type check)**.
   * `npm test` -> **Toàn bộ test suites phải PASS 100%**.


---

## 2. Quy Chuẩn Tách Thư Mục Cho Component (1 Component - 1 Thư Mục Chuẩn Chỉ)

Mỗi component trong toàn bộ ứng dụng (kể cả trong `src/components/common/`, `src/components/toast/`, hay component con của màn hình `src/screens/<ScreenName>/components/`) **BẮT BUỘC** phải nằm trong một thư mục riêng mang tên component đó theo cấu trúc:

```text
ComponentName/
├── ComponentName.tsx    # Chỉ chứa logic render và state nội bộ của component
├── styles.ts            # Chỉ chứa StyleSheet.create() và style generators, CẤM inline styles hay inline StyleSheet
├── types.ts             # Chứa toàn bộ Props, Interfaces, Enums liên quan đến component
├── constants.ts         # (Tùy chọn) Chứa giá trị mặc định, thời gian animation...
└── index.ts             # Re-export sạch sẽ ComponentName, types và styles
```

### Quy tắc kế thừa hiệu ứng Kính Mờ (Liquid Glass Inheritance):
1. **Nền Mesh Background tập trung tại Base Template (`ScreenWrapper`)**: Toàn bộ ứng dụng dùng chung nền `ScreenWrapper`. Khi `themeStyle === 'apple-glass'`, `ScreenWrapper` tự động hiển thị `AppleMeshBackground` và đặt nền màn hình trong suốt (`transparent`). Tuyệt đối không chèn `AppleMeshBackground` thủ công ở từng màn hình đơn lẻ.
2. **Component Base tự động thích ứng Glass**: Các Base components (`AppCard`, `AppInput`, `AppSelect`, `AppSearchBar`, `ConfirmDialog`, `ThemeStudioModal`) tự động phát hiện `themeStyle === 'apple-glass'` qua store và chuyển đổi phong cách sang hiệu ứng kính mờ (semi-translucent background, specular highlight reflection border) mà không cần can thiệp code thủ công ở từng trang con.


---

## 3. Hệ Thống Type Cho API & Services (API Response Types)

Toàn bộ phản hồi từ server hoặc AI model phải được định kiểu chặt chẽ trong `src/services/api/types.ts` và export ra `src/types/`:

* `ApiResponse<T>`: Chuẩn phản hồi tổng quát gồm `data`, `error`, `status`, `ok`.
* `ApiError`: Chi tiết lỗi gồm `code`, `message`, `statusCode`, `details`.
* `PaginatedResponse<T>`: Phân trang gồm `items`, `total`, `page`, `pageSize`, `totalPages`, `hasMore`.
* `PaginationParams`: Tham số truy vấn `page`, `limit`, `search`, `sortBy`, `order`.
* `RequestOptions`: Cấu hình fetch bổ sung `timeout`, `headers`, `params`.
* `AiChatRequest` & `AiChatResponse`: Tham số gửi và nhận từ các mô hình AI ngôn ngữ lớn.
* **`apiClient` (`src/services/api/apiClient.ts`)**: Universal HTTP Client hỗ trợ đầy đủ `get`, `post`, `put`, `patch`, `delete` và `upload` (multipart/form-data cho tải tệp/ảnh), tự động gán Bearer token và xử lý timeout bằng `AbortController`.
* **Cấu hình môi trường (`.env.example`)**: Tệp mẫu khai báo các biến môi trường (`API_BASE_URL`, `WEBSOCKET_URL`, `CRYPTO_SHARED_SECRET`, `AI_API_KEY`...).

---

## 4. Quản Lý State Tập Trung (Unified Global Store)

* **Toàn bộ dữ liệu dùng chung giữa các màn hình BẮT BUỘC nằm trong `useAppStore` (`src/hooks/useAppStore.ts`)**:
  * **Chế độ giao diện (Theme):** `themeMode` ('system' | 'light' | 'dark'), `setThemeMode()`, `toggleTheme()`.
  * **Ngôn ngữ (Language):** `language` ('vi' | 'en'), `setLanguage()` (tự động đồng bộ với `i18n.changeLanguage()`).
  * **Phiên người dùng (User Session):** `user` (User | null), `setUser()`, `logout()`.
  * **Chỉ số / Metrics:** `counter`, `increment()`, `reset()`.
* **Cơ chế lưu trữ:** `useAppStore` sử dụng middleware `persist` của Zustand kết hợp với `AsyncStorage`, tự động nạp lại dữ liệu (rehydrate) khi mở lại app.

---

## 5. Khả Năng Chống Sập & Ngoại Tuyến (Crash & Offline Resilience)

* **`ErrorBoundary` (`src/components/common/ErrorBoundary/`)**: Bọc ngoài cùng toàn bộ cây component trong `App.tsx`. Khi có lỗi crash JavaScript runtime, thay vì sập app ra màn hình chính, hệ thống sẽ hiện giao diện thông báo lỗi lịch sự kèm nút "Thử Lại".
* **`useDoubleBackExit` (`src/hooks/useDoubleBackExit.ts`)**: Gắn tại `HomeScreen` để chặn người dùng vô tình bấm phím Back thoát app đột ngột (yêu cầu bấm 2 lần trong 2 giây).
* **`OfflineBanner` & `useNetworkStatus`**: Tự động phát hiện khi mất kết nối mạng và hiển thị cảnh báo mỏng, hỗ trợ chạm để thử kết nối lại.

---

## 6. Hộp Thoại & Điều Khiển Biểu Mẫu (Dialogs & Form Controls)

* **`ConfirmDialog` (`src/components/common/ConfirmDialog/`)**: Thay thế cho `Alert.alert` mặc định của hệ điều hành, hỗ trợ hành động phá hủy (nút đỏ), trạng thái chờ (loading spinner) và thiết kế hài hòa theo Theme.
* **`AppCheckbox` (`src/components/common/AppCheckbox/`)**: Hộp kiểm chọn tùy biến cho điều khoản sử dụng hoặc danh sách việc cần làm.
* **`AppSwitch` (`src/components/common/AppSwitch/`)**: Nút gạt bật/tắt thiết lập kèm nhãn và mô tả phụ.

---

## 7. Xác Thực Dữ Liệu Với Zod & Song Ngữ (Validation Protocol)

* **Bilingual Zod Schemas (`src/utils/schemas.ts`)**: Định nghĩa schema chặt chẽ cho toàn bộ biểu mẫu và API payload (`loginSchema`, `registerSchema`, `searchSchema`). Các thông điệp lỗi được liên kết trực tiếp với key đa ngôn ngữ (`validation.emailRequired`, `validation.passwordMin`...).
* **`validateWithZod(schema, data, t?)` Helper**: Parse dữ liệu và chuyển lỗi Zod thành dạng `Record<string, string>` ({ email: "Lỗi...", password: "..." }). Khi truyền hàm `t` từ `useTranslation()`, thông báo lỗi sẽ tự động dịch sang ngôn ngữ người dùng đang chọn (VI/EN).
* **Fast Regex Validators (`src/utils/validators.ts`)**: Cung cấp hàm kiểm tra nhanh không đồng bộ: `isValidEmail`, `isValidVietnamesePhone` (đầu 03, 05, 07, 08, 09 hoặc +84), `isValidPassword`, `isValidUrl`, `isNumberOnly`.

---

## 8. Chuẩn Hóa Đa Ngôn Ngữ Song Ngữ (Bilingual i18n Standardization)

* **Cấu trúc namespace chặt chẽ trong `src/i18n/locales/` (`vi.json` & `en.json`)**:
  * `common`: Các từ khóa thông dụng (`welcome`, `save`, `cancel`, `confirm`, `delete`, `retry`, `loading`, `empty`, `search`, `language`, `theme`, `dark`, `light`...).
  * `validation`: Toàn bộ thông báo kiểm tra dữ liệu đầu vào.
  * `network`: Trạng thái mất kết nối và thử lại.
  * `home`, `details`, `splash`: Nội dung hiển thị riêng theo từng màn hình.
  * `dialogs`: Tiêu đề và nội dung các hộp thoại xác nhận.
* **Quy tắc bất di bất dịch**: Tuyệt đối không hardcode văn bản hiển thị cho người dùng. Luôn gọi qua `t('namespace.key')`.

---

## 9. Cảm Biến Thiết Bị & Phản Hồi Rung (Haptics Vibration Feedback)

* **`haptics` (`src/utils/haptics.ts`)**: Tích hợp xúc giác rung phản hồi tự nhiên qua React Native `Vibration` API:
  * Cơ chế an toàn chủ động (Fault-tolerant): Tự động kiểm tra quyền `android.permission.VIBRATE` trên Android qua `PermissionsAndroid.check` trước khi gọi để ngăn ngừa crash `SecurityException` từ native Android Binder IPC.
  * `haptics.light()`: Rung nhẹ khi chạm nút, bật/tắt checkbox, switch, chuyển theme.
  * `haptics.medium()`: Rung vừa khi mở hộp thoại xác nhận, mở menu.
  * `haptics.heavy()`: Rung mạnh cho hành động quan trọng hoặc cảnh báo.
  * `haptics.success()`: Chuỗi xung nhịp đôi báo thành công.
  * `haptics.error()`: Chuỗi xung nhịp báo thao tác thất bại hoặc lỗi validate.
  * `haptics.cancel()`: Dừng rung ngay lập tức.

---

## 10. Quản Lý & Xuất Nhập File Cục Bộ (Local File I/O & Native Share)

* **`fileService` (`src/services/file/fileService.ts`)**: Quản lý lưu trữ tập tin cục bộ dựa trên C++ JSI SQLite (`app_files` table):
  * `saveFile(filename, content, mimeType)`: Lưu trữ văn bản, dữ liệu chuỗi hoặc base64.
  * `readFile(filename)`: Đọc nội dung file dạng string (trả về null nếu không tồn tại).
  * `saveJson<T>(filename, data)`: Lưu trữ Object dưới dạng file JSON chuẩn hóa.
  * `readJson<T>(filename)`: Đọc và tự động parse JSON thành Type an toàn.
  * `deleteFile(filename)`: Xóa file khỏi hệ thống lưu trữ.
  * `listFiles()`: Lấy danh sách toàn bộ file trong máy kèm kích thước và thời gian cập nhật.
  * `exportFile(filename)`: Xuất và chia sẻ file ra bên ngoài ứng dụng thông qua **Native OS Share Sheet** (`shareHelper.shareText`).

---

## 11. Tối Ưu Hiệu Năng & Tránh Spam Sự Kiện (Performance & UX)

* **`OptimizedList` (`src/components/common/OptimizedList/`)**:
  * FlatList bọc sẵn các cờ tối ưu: `removeClippedSubviews={true}`, `maxToRenderPerBatch={10}`, `windowSize={7}`, `initialNumToRender={10}`.
  * Tích hợp sẵn `ListEmptyComponent` (`EmptyState`), loading spinner, footer loading more và Pull-to-Refresh.
* **`AppSearchBar` (`src/components/common/AppSearchBar/`)**:
  * Tích hợp sẵn `useDebounce` (mặc định 350ms) để không bắn search query liên tục mỗi ký tự.
  * Tích hợp nút Xóa nhanh và nút Filter.
* **`removeVietnameseTones()` (`src/utils/formatters.ts`)**:
  * Chuẩn hóa chuỗi tiếng Việt có dấu thành không dấu để người dùng gõ "pho bo" vẫn tìm ra "Phở Bò".
* **`useThrottleCallback()` (`src/hooks/useThrottle.ts`)**:
  * Giới hạn tần suất bấm nút (ví dụ 1.5s/lần) để ngăn người dùng bấm liên tục nút "Đặt hàng", "Thanh toán", hoặc "Gửi form".

---

## 12. Quyền Thiết Bị & Deep Linking

* **`permissions` (`src/utils/permissions.ts`)**: Trợ thủ xin cấp quyền máy ảnh (`requestCamera`), thư viện ảnh (`requestPhotoLibrary`), thông báo (`requestNotifications`), microphone (`requestMicrophone`), và vị trí (`requestLocation`).
* **`linking` (`src/navigation/linking.ts`)**: Cấu hình mở màn hình từ URL scheme và universal link (`reactnative://` hoặc `https://...`).

---

## 13. Định Danh & Bảo Mật Dữ Liệu (ID Generation & Cryptography)

* **Tạo Khóa Định Danh (`src/utils/id.ts`)**:
  * `generateId(prefix?)`: Chuẩn RFC4122 UUID v4 cho unique keys và database primary keys.
  * `generateNanoId(size?)`: Chuỗi định danh ngắn gọn an toàn trên URL.
  * `generateShortCode(length?)`: Mã 6 ký tự viết hoa/số dành cho OTP, mã tra cứu.
  * `generateTimestampId(prefix?)`: Khóa định danh sắp xếp theo thứ tự thời gian.
* **Mã Hóa Đối Xứng & Băm Dữ Liệu (`src/utils/crypto.ts`)**:
  * `hashString(text)`: Tạo mã băm SHA-256 thuần TypeScript/JS.
  * `encryptString(text, key)` & `decryptString(cipher, key)`: Mã hóa bảo mật chuỗi nhạy cảm.
  * `secureStorage` (`src/services/storage/secureStorage.ts`): Tự động mã hóa trước khi ghi vào AsyncStorage và tự giải mã khi đọc ra.

---

## 14. Xác Thực Sinh Trắc Học (Biometric Authentication)

* **`biometricService` (`src/services/biometrics/`)**:
  * `isSensorAvailable()`: Tự động kiểm tra phần cứng cảm biến (Face ID / Fingerprint / Touch ID).
  * `authenticate(options)`: Mở hộp thoại quét sinh trắc học kèm phản hồi rung Haptic, hỗ trợ chuyển đổi mượt mà giữa môi trường giả lập (fallback confirmation) và thiết bị thật có native module.

---

## 15. Cử Chỉ Màn Hình & Chuyển Động Thông Minh (Smart Touch & Motion Gestures)

* Toàn bộ logic cử chỉ được gom gọn tập trung trong module `src/hooks/useGestures.ts`:
  * **`useSwipeGesture`**: Xây dựng trên nền `PanResponder` chuẩn New Architecture, nhận diện vuốt 4 hướng (Trái, Phải, Lên, Xuống) có ngưỡng cản `threshold` và phản hồi rung.
  * **`useDoubleTap`**: Nhận diện chạm 2 lần liên tiếp (dưới 300ms) để tương tác nhanh.
  * **`useShakeDetection`**: Lắng nghe cảm biến gia tốc lắc điện thoại, kích hoạt phản hồi xúc giác rung mạnh (`haptics.heavy()`), cơ chế Cooldown (mặc định 1000ms) chống lặp và hàm `simulateShake()` cho máy ảo / lập trình viên kiểm thử.
* **`GestureCard` (`src/components/common/GestureCard/`)**:
  * Component khung chứa cử chỉ trực quan chuẩn UI Mobile.

---

## 16. Cầu Nối Widget & In-App Webview (Widget Bridge & Webview)

* **`widgetBridgeService` (`src/services/widget/`)**:
  * `syncWidgetData()`: Đóng gói trạng thái ứng dụng (active count, status, headline) và xuất file `widget_snapshot.json` để Android `AppWidgetProvider` hoặc iOS `WidgetKit` đọc dữ liệu.
* **`AppWebView` (`src/components/common/AppWebView/`)**:
  * Khung sườn hiển thị web tích hợp sẵn thanh địa chỉ bảo mật, nút mở trình duyệt ngoài (`browserHelper.openUrl`) và sẵn sàng đón nhận `react-native-webview` khi kích hoạt native.

---

## 17. Phong Cách Thiết Kế Apple iOS 18 Cupertino & Liquid Glass (Apple Glass Theme)

* **Thiết kế mô-đun, có thể bật/tắt (Toggleable Theme Style)**:
  * Không làm phá vỡ cấu trúc CSS phẳng mặc định của ứng dụng.
  * Được điều khiển tập trung qua `useAppStore`: `themeStyle: 'default' | 'apple-glass'`, `toggleThemeStyle()`.
* **Design Tokens Chuẩn Apple (`src/constants/appleTheme.ts`)**:
  * `AppleColors`: Bảng màu hệ thống Apple (systemBlue, systemPurple, systemTeal, systemMint, systemOrange, glassLight, glassDark...).
  * `AppleGlassTokens`: Độ mờ Frosted Glass (`blurIntensity: 25`), viền phản xạ ánh sáng (Specular Highlight Border `glassBorderLight/Dark`), và độ cong liên tục (`borderRadius: 22` Apple Squircles).
* **Component `GlassCard` (`src/components/common/GlassCard/`)**:
  * Thẻ kính mờ chất lượng cao với viền phản quang và hiệu ứng hào quang góc (Subtle Corner Glow Accent).

---

## 18. Kiến Trúc Kết Nối Thời Gian Thực Đa Nền Tảng (Universal Real-Time)

* **Universal WebSocket Engine (`src/services/realtime/socketService.ts`)**:
  * **Tự động kết nối lại (Auto-reconnect with Exponential Backoff)**: Tự thử lại tối đa 5 lần với thời gian chờ lũy thừa (1s, 2s, 4s, 8s, 10s) khi mất mạng.
  * **Hàng đợi ngoại tuyến (Offline Message Queue)**: Tự động lưu tin nhắn khi mất kết nối và tự động gửi (flush) ngay khi kết nối lại thành công.
  * **Giám sát nhịp tim (Heartbeat Ping/Pong)**: Gửi gói tin ping định kỳ mỗi 30s để duy trì kết nối qua NAT / Firewall của nhà mạng.
  * **Bộ lắng nghe sự kiện có định kiểu (Typed Event Pub/Sub)**: `socketService.on(event, listener)`, `off(event, listener)`, `emit(event, data)`.
  * **Theo dõi trạng thái kết nối**: `socketService.onStateChange((state) => ...)`.
* **Tài liệu tham khảo chuyên sâu**: Chi tiết so sánh WebSocket vs. Server-Sent Events (SSE) vs. WebRTC nằm tại `docs/REALTIME_GUIDE.md`.

---

## 19. Chuẩn Mã Hóa Tương Thích Server Backend (Server Crypto Standard)

* **Định Dạng Payload Chuẩn `AESP256:iv:salt:ciphertext:tag` (`src/utils/crypto.ts`)**:
  * `cryptoHelper.encryptForServer(plainText, secretKey)`: Tạo payload chuẩn gồm IV 16 bytes, Salt 8 bytes ngẫu nhiên, Ciphertext Base64 và Auth Tag 16 ký tự băm kiểm tra tính toàn vẹn.
  * `cryptoHelper.decryptFromServer(payload, secretKey)`: Tự động xác thực Auth Tag trước khi giải mã. Nếu key sai hoặc dữ liệu bị sửa đổi, hàm trả về `null`.
* **Tương thích 100% với Backend**:
  * Sẵn sàng tích hợp ngay với Node.js, Python, Java Spring Boot và Go.
  * Chi tiết mã nguồn mẫu trên các ngôn ngữ backend nằm tại `docs/SERVER_ENCRYPTION_GUIDE.md`.

---

## 20. Nguyên Tắc Thiết Kế Giao Diện (Zero Inline Styles)

* **CẤM tuyệt đối viết Inline Styles** trong file JSX/TSX. Lỗi này bị kiểm soát nghiêm ngặt bởi ESLint rule `react-native/no-inline-styles`.
* Mỗi màn hình và mỗi component phải có file `styles.ts` riêng biệt và tạo qua `StyleSheet.create()`.
* Luôn sử dụng Design Tokens từ `@/constants`:
  * `Colors.light` / `Colors.dark`
  * `AppleColors` / `AppleGlassTokens`
  * `Spacing` (xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, huge: 64)
  * `BorderRadius` (none: 0, sm: 4, md: 8, lg: 12, xl: 16, xxl: 24, full: 999, pill: 9999)
  * `Typography` (header, title, subtitle, body, caption, overline)
  * `Shadows` (sm, md, lg)

---

## 21. Nguyên Tắc Đặt Tên (Naming Conventions)

| Đối tượng | Quy tắc | Ví dụ |
| :--- | :--- | :--- |
| **Thư mục Component** | PascalCase | `AppHeader/`, `OptimizedList/`, `GlassCard/` |
| **Component Files** | PascalCase | `AppHeader.tsx`, `OptimizedList.tsx`, `GlassCard.tsx` |
| **Hook Files** | camelCase, tiền tố `use` | `useAppStore.ts`, `useGestures.ts`, `useDebounce.ts` |
| **Service / Util Files** | camelCase | `apiClient.ts`, `socketService.ts`, `crypto.ts` |
| **Styles / Types Files** | camelCase | `styles.ts`, `types.ts`, `constants.ts` |
| **TypeScript Types/Interfaces** | PascalCase | `User`, `ServerEncryptedPayload`, `SocketMessage` |
| **Constants / Enums** | UPPER_SNAKE_CASE hoặc PascalCase | `AppleColors.systemBlue`, `STORAGE_KEYS.AUTH_TOKEN` |

---

## 22. Chuẩn Hóa Nút Bấm & Hệ Thống Icon SVG (AppButton & Lucide Icons)

* **Chuẩn hóa nút bấm qua `AppButton` (`src/components/common/AppButton/`)**:
  * **CẤM tuyệt đối sử dụng nút bấm từ thư viện `react-native-paper` (`<Button>`)**: Thư viện này sử dụng icon font vector truyền thống, trên kiến trúc mới (React Native 0.76+ New Architecture) sẽ bị lỗi mất font và hiển thị ô vuông rỗng `[ ]`.
  * Toàn bộ thao tác bấm trong ứng dụng phải dùng `AppButton`.
  * **8 Biến thể phong cách (Variants)**: `primary`, `secondary`, `outline`, `tonal`, `danger`, `success` (xanh ngọc Emerald dành cho hoàn thành/lưu), `ghost`, `glass`.
  * **3 Kích thước chuẩn (Sizes)**: `sm` (gọn gàng), `md` (chuẩn), `lg` (to nổi bật).
  * **Hỗ trợ Icon SVG**: Truyền trực tiếp qua `leftIcon` hoặc `rightIcon` sử dụng thư viện `lucide-react-native` (đảm bảo hiển thị sắc nét 100%, không phụ thuộc font linking native).
  * **Tích hợp xúc giác rung (Haptics)**: `AppButton` tự động kích hoạt phản hồi rung xúc giác nhẹ (`haptics.light()`) khi bấm, tạo cảm giác bấm chân thực như ứng dụng Apple gốc.

---

## 23. Đồng Bộ Hóa Toàn Diện Chế Độ Sáng/Tối (Theme Mode Synchronization)

* **CẤM gọi trực tiếp `useColorScheme()` từ `react-native` trong các components**:
  * `useColorScheme()` của hệ điều hành không nắm bắt được việc người dùng chủ động chuyển chế độ Sáng / Tối trong cài đặt app, dẫn đến xung đột màu sắc (giao diện nửa tối nửa sáng, nhấp nháy màn hình).
* **Bắt buộc dùng hook chuẩn `useThemeMode()` (`src/hooks/useThemeMode.ts`)**:
  * Hook này tự động lấy trạng thái từ Zustand Store `useAppStore` và kết hợp với chế độ hệ thống khi ở chế độ `'system'`.
  * Đảm bảo toàn bộ 20+ components và các màn hình chuyển đổi màu sắc đồng thời, mượt mà và chuẩn xác 100%.

---

## 24. Kiến Trúc Atomic Design (Atoms, Molecules, Organisms, Templates)

Toàn bộ hệ thống giao diện trong `src/components/` phân định rõ 4 tầng phân cấp:
1. **Atoms (Nguyên tử)**: `AppText`, `AppBadge`, `AppLogo`, `Skeleton`, `CupertinoIconTile`, `AppleMeshBackground`.
2. **Molecules (Phân tử)**: `AppButton`, `AppInput`, `AppSelect`, `AppSearchBar`, `AppSwitch`, `AppCheckbox`, `EmptyState`.
3. **Organisms (Sinh vật)**: `AppCard`, `GlassCard`, `AppleGlassCard`, `GlassTile`, `WidgetCard`, `GestureCard`, `AppHeader`, `ConfirmDialog`, `LoadingOverlay`, `OfflineBanner`, `OptimizedList`, `ThemeStudioModal`, `AppWebView`.
4. **Templates (Bố cục)**: `ScreenWrapper`.

---

## 25. Quy Chuẩn Tách File Style Độc Lập (Strict Style Separation)

* **CẤM viết inline `StyleSheet.create` bên trong file component `.tsx`**.
* Mọi component (kể cả showcase component trong màn hình) bắt buộc tách styles sang file riêng:
  * Component độc lập: `src/components/common/<ComponentName>/styles.ts`
  * Component con của màn hình: `src/screens/<ScreenName>/components/<ComponentName>/styles.ts`
* Luôn sử dụng hàm sinh style động nhận `(themeColors, radiusTokens, isDark)` để đảm bảo khả năng đáp ứng tức thì với các chế độ giao diện.

---

## 26. Chuẩn Nút Bấm & Bề Mặt Kính Mờ Apple Liquid Glass

* Nút bấm `AppButton` biến thể `variant="glass"` và các bề mặt `GlassCard`, `AppleGlassCard` bắt buộc tích hợp:
  * Bán trong suốt chống lóa: `rgba(255, 255, 255, 0.78)` (Light) và `rgba(255, 255, 255, 0.09)` (Dark).
  * Viền phản xạ Specular Highlight quang học (`height: 1.2px`) trên đỉnh cạnh vát.
  * Bóng đổ khuếch tán mềm (Ambient Occlusion).




## Kiểm thử với pnpm

- Jest phải cho phép đi qua `node_modules/.pnpm/` trước khi áp dụng danh sách package cần transform, để React Native preset chạy được với cả npm và pnpm.
- Kiểm tra Atomic Design theo public API hiện tại: `GlassTile`, `AppleGlassCard`; `GlassCard` cũ không còn được export.

## Module học tập — Bài thực hành 3

- Luồng học tập dùng header căn trái theo yêu cầu; không thay cấu hình căn tiêu đề của demo/base. Lề ngang dùng Spacing.base cho cả ScrollView/FlatList; hai hoặc ba lựa chọn ngắn dùng AppSegmentedControl, nhãn trạng thái rút gọn riêng, các danh sách môn/ngày dài vẫn dùng AppSelect. Nút lưu/hủy trong form xếp dọc, fullWidth; textarea dùng radius card của base.

- `StudyPage` ghép `ScreenWrapper`, `AppHeader`, `AppScrollView`, `ThemeStudioModal`; chuyển các tùy chọn header từ `useThemeMode` vào component gốc. `StudyTabBar` là adapter cho `AppBottomNav`, phát `tabPress` có preventDefault và `tabLongPress`; giữ Bottom Tab Navigator thật.
- `StudyPage` đặt `AppHeader` ở đỉnh khung nhìn (non-overlay) và bọc nội dung trong `ScreenWrapper`, triệt tiêu hoàn toàn hiện tượng chữ cuộn đè tiêu đề và tránh làm hỏng font cache OpenGL ES/Skia trên Android. Tab bar đáy vẫn là overlay nổi, StudyTabBar công bố chiều cao qua `BottomTabBarHeightCallbackContext`, StudyPage đọc `BottomTabBarHeightContext` để bù padding đáy cho contentContainerStyle. Chi tiết dùng safe area đáy khi không có tab; tab ẩn vì bàn phím công bố chiều cao 0. Thẻ `StudySessionCard` nhận timestamp `now` từ màn hình cha qua `useStudyClock`, không tạo timer ngầm trong từng card riêng lẻ.
- StudyPage hỗ trợ children dạng render function cho FlatList nhận contentContainerStyle/scrollIndicatorInsets. Đưa bộ lọc/tìm kiếm vào ListHeaderComponent để cuộn cùng nội dung; không lồng FlatList trong ScrollView hoặc giữ filter thành vùng cố định làm thu hẹp viewport. AppScrollView dùng cùng inset cho thumb của base; tắt tự cộng safe inset iOS để tránh khoảng trống gấp đôi.
- Render duy nhất một `AppleMeshBackground` tại `AppNavigator` khi dùng Glass. ScreenWrapper trong StudyPage tắt lớp mesh riêng để tránh trùng, vẫn dùng nền trong suốt từ theme. Không đặt nền đặc hoặc bảng màu riêng cho nghiệp vụ; AppCard và các controls tiếp tục nhận cấu hình base.
- Màn hình tại `src/screens/Study/<Screen>/`; component riêng nghiệp vụ chỉ ghép UI có sẵn. Chỉ thêm vào common những khả năng có thể dùng lại (ví dụ `AppDateTimeInput`), với đủ file component/styles/types/index. Styles động nhận theme và radius tokens, không viết inline.
- `src/data/study/` là seed; dữ liệu thực tế nằm ở `studyData` cùng `studentProfile`, `assignmentCompletion` trong `useAppStore`. Draft/bộ lọc/tuần là state cục bộ. Không tạo store, khóa storage hoặc storage listener song song.
- `src/utils/studyData.ts` kiểm tra schema, mã môn duy nhất, ID/quan hệ, thứ tự ngày giờ, trùng lịch giữa môn đang học, điểm 0–10 và tổng trọng số 100%. Xóa môn xóa cả lịch/bài tập/điểm liên quan; xóa điểm chỉ xóa giá trị, giữ công thức. Điểm trống khác điểm 0; thành phần trọng số 0 không chặn tổng kết.
- Các thao tác ghi nghiệp vụ được xếp hàng trong store, chờ AsyncStorage và chỉ thông báo thành công sau khi ghi được. Lỗi ghi hoàn tác phần dữ liệu học tập, không hoàn tác theme. Chặn chỉnh sửa trước hydrate hoặc khi dữ liệu không đọc/kiểm tra được; hỗ trợ thử đọc lại hoặc khôi phục backup đã xác nhận.
- Backup JSON có format/version, ngày tạo, hồ sơ và toàn bộ dữ liệu học tập với trạng thái bài tập hiệu lực. Kiểm tra cả schema và quan hệ, giới hạn nội dung, xem trước và xác nhận trước thay thế toàn bộ. Dùng `shareHelper` native cho văn bản, khôi phục bằng dán JSON; không dùng clipboard giả hoặc mô tả thành file export. Giữ cấu hình giao diện/ngôn ngữ trên máy khi restore/reset.
- Route chi tiết truyền ID, buổi học có thể thêm ngày YYYY-MM-DD đã kiểm tra theo thứ/học kỳ. Route StudyEditor truyền kind và ID/courseId. Các form editor chặn rời khi có bản nháp; khóa thao tác khi đang ghi.
- Học kỳ hiện tại chỉnh được; chỉ lịch của môn đang học xuất hiện trong khoảng ngày học kỳ. Lịch môn lưu trữ giữ để tham khảo. Khi đổi học kỳ, cập nhật nhãn môn đang học, giữ nhãn môn đã học. Hạn bài tập có timezone; đồng hồ cập nhật mỗi phút và khi foreground, có cleanup.
- Tìm kiếm dùng `removeVietnameseTones`. Điểm trung bình theo tín chỉ hệ 10 và quy đổi GPA hệ 4 chỉ tính môn đủ điểm có trọng số dương; phân loại học lực chuẩn theo thang điểm chữ (A, B, C, D, F) kèm màu sắc ngữ nghĩa (`success`, `info`, `warning`, `error`).
- Hệ thống trạng thái & nút tương tác: Thẻ bài tập hiển thị đếm ngược tương đối ("Hôm nay", "Còn 2 ngày", "Quá hạn 1 ngày") kèm icon Lucide; nút hoàn tất rực rỡ biến thể `success` xanh ngọc chuyển sang nút hoàn tác `outline` nhẹ nhàng khi xong. Lịch học phân biệt Lý thuyết (`info`) / Thực hành (`warning`) và phát hiện buổi học đang diễn ra (`ongoingNow`). Thẻ môn học phân biệt rõ môn đang học và môn lưu trữ. Chuỗi UI dùng `study.*` trong JSON Việt/Anh; tên và nội dung do người dùng nhập không tự dịch.
- Ghim Bottom Tabs 7.19.0 / elements 2.9.43 cho npm/pnpm; giữ hai lockfile và kiểm tra peer. Sửa lỗi/cải tiến dùng chung của base nằm ở commit và nhánh riêng, kèm đồng bộ cả ba tài liệu bắt buộc.

## LayoutAnimation trên New Architecture

React Native 0.87 không cần bật `UIManager.setLayoutAnimationEnabledExperimental`. Không gọi API no-op này khi import module vì cảnh báo development có thể che giao diện; tiếp tục dùng `LayoutAnimation.configureNext` cho các thao tác cần animation.

## Chọn ngày, nhập dài và tích hợp điều hướng

Dùng `AppDateTimeInput` cho ngày/giờ native, `AppInput multiline` cho ghi chú/nội dung dài. Tích hợp navigator qua API `AppBottomNav`, phát cả tabPress và tabLongPress, giữ trạng thái selected/disabled. Tôn trọng cấu hình giảm chuyển động và haptics. AppHeader size dùng ControlSize và Spacing.

## Theme của NavigationContainer

Đồng bộ NavigationContainer với `useThemeMode()` bằng theme được memoize; giữ nguyên fonts và các thuộc tính mặc định của React Navigation. Màu nền kính phải trong suốt để không che mesh của base.

### Ô nhập dài, header căn trái và segmented control

AppInput nhiều dòng mặc định dùng bo góc card, kể cả preset pill; vẫn tôn trọng borderRadius truyền rõ ràng. AppHeader căn trái bỏ khoảng trống đầu nếu không có back/action. AppSegmentedControl cung cấp trạng thái chọn/vô hiệu hóa cho trợ năng và tôn trọng tùy chọn haptics toàn cục.


### Release bundle dependency (November 2026)

Declare `@babel/plugin-transform-export-namespace-from` directly in devDependencies because babel.config.js loads it. Do not depend on pnpm exposing transitive Babel plugins. Android bundle workers are capped at two to keep release builds usable on development machines.

Hermes V1 release compilation with pnpm requires a direct `hermes-compiler` devDependency matching React Native (RN 0.87.1: `250829098.0.17`), because Gradle resolves it from the project node_modules root. Update this pin when upgrading RN.


## StudyFlow / Practice 04 — API, cache, outbox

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

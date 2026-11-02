# TÀI LIỆU BÀN GIAO NGỮ CẢNH DỰ ÁN (PROJECT HANDOVER CONTEXT)
## EveSense — Smart Task & Multimodal Sensing Mesh Node

> **Thời điểm lập:** 2026-11-02  
> **Phiên bản hiện tại:** v1.1.0 (Bản hoàn thiện kết nối Đa nền tảng Tự động hóa & Đồng bộ Base UI)  
> **Nhánh Git:** `feat/evesense` (Mã nguồn đã commit sạch, working tree clean)  
> **Thư mục dự án chuẩn:** `/home/tuant-ubuntu-hp/Projects/Study/ReactNative`

---

## 1. Hướng Dẫn Mở & Tiếp Tục Dự Án Ở Cuộc Hội Thoại Mới

Khi bắt đầu cuộc trò chuyện mới trong Antigravity:
1. **Đảm bảo mở đúng thư mục dự án:**
   - Trong giao diện Antigravity / IDE: Chọn **File -> Open Folder...** và trỏ đến:
     ```bash
     /home/tuant-ubuntu-hp/Projects/Study/ReactNative
     ```
2. **Mở phiên Chat mới:**
   - Nhấn tổ hợp phím `Ctrl + N` hoặc bấm nút **+ New Chat** trên thanh hội thoại.
3. **Dán câu lệnh kích hoạt (Quick Start Prompt):**
   > *"Chào bạn, tôi đang tiếp tục phát triển dự án EveSense tại thư mục `/home/tuant-ubuntu-hp/Projects/Study/ReactNative` trên nhánh `feat/evesense`. Hãy đọc tệp `HANDOVER_CONTEXT.md` và `docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md` để nắm toàn bộ kiến trúc, tiến độ và sẵn sàng cho các nhiệm vụ tiếp theo."*

---

## 2. Thông Tin Hạ Tầng & Môi Trường Kỹ Thuật

| Hạng mục | Chi tiết cấu hình |
|---|---|
| **Thư mục mã nguồn** | `/home/tuant-ubuntu-hp/Projects/Study/ReactNative` |
| **Framework & Engine** | React Native 0.87 (New Architecture enabled), TypeScript 5.x |
| **State Management** | Zustand v5 kết hợp `@react-native-async-storage/async-storage` (State Version 1) |
| **Giao diện & Design System** | Apple Dynamic Island + Liquid Glass + Pastel Minimalist (Base UI chuẩn `origin/main`) |
| **Độ chuẩn hóa UI** | 100% Header, Bottom Nav, Button, Segmented Control, Badge, Chip dùng `BorderRadius.pill` (9999px) |
| **Thiết bị thử nghiệm** | Android Emulator `emulator-5554` (Độ phân giải 540x1200, mật độ hiển thị 20:9) |
| **App ID / Package Name** | `com.reactnative` (Activity: `.MainActivity`) |
| **Metro Bundler** | Port 8081 (`pnpm exec react-native start --port 8081`) |
| **Trạng thái Quality Gates** | **100% ĐẠT** (11/11 Test Suites - 88/88 Jest Tests Pass, 0 TypeScript Error, 0 ESLint Warning) |

---

## 3. Tổng Hợp Các Công Việc Đã Hoàn Thành Trong Ngày

### 3.1. Kiến Trúc Kết Nối Tự Động Hóa Đa Nền Tảng (Universal Automation)
- **Hỗ trợ 5 kênh đích:**
  - `make` (Make.com / Integromat): Kết nối Webhook kịch bản tự động hóa đám mây.
  - `n8n` (n8n Workflow): Webhook tự chủ hạ tầng (Self-hosted hoặc Cloud n8n).
  - `zapier` (Zapier Webhooks): Tích hợp luồng Zap.
  - `custom` (Webhook tùy biến): Endpoint HTTP/HTTPS tự định nghĩa của người dùng.
  - `device` (Bộ xử lý cục bộ): Xử lý AI/Logic ngay trên thiết bị.
- **Dịch vụ Điều hướng & Bắn tín hiệu (`src/services/evesense/dispatcher.ts`):**
  - Hàm `testConnectionPing()`: Thử nghiệm kết nối trước khi lưu với timeout 8 giây, hỗ trợ custom authorization header (`Bearer`, `Basic`, `ApiKey`, v.v.).
  - Hàm `dispatchTaskEvent()`: Đóng gói và gửi payload đa phương thức thời gian thực (ảnh base64/URI, ghi âm giọng nói, văn bản, ngữ cảnh thiết bị, cảm biến vị trí, pin, mạng) với timeout 12 giây.
- **Quản lý Kết nối trong Store (`src/hooks/useAppStore.ts`):**
  - Thêm state `connections: AutomationConnection[]`.
  - Hàm atomic: `saveConnection`, `removeConnection`, `testConnection`.
  - Tự động fallback kết nối mặc định và phòng thủ chống lỗi dữ liệu JSON (`parseStoredConnections()`).
- **Giao diện Quản lý Kết nối (`src/screens/EveSenseSettings/components/ConnectionManager.tsx`):**
  - Mẫu chọn nhanh nhà cung cấp, tự động điền mẫu URL (`https://hook.eu1.make.com/...`, `https://n8n.example.com/...`, v.v.).
  - Nút kiểm tra kết nối trực tiếp (Ping test) với phản hồi thời gian thực trực quan.
  - Thêm mới, chỉnh sửa, xóa kết nối an toàn.
- **Biên tập Tác vụ Nhanh (`src/screens/QuickTaskEditor/QuickTaskEditorScreen.tsx`):**
  - Cho phép người dùng chọn đích truyền tải dữ liệu trực tiếp từ danh sách kết nối đã tạo.
  - Thẻ xem trước hiển thị thời gian thực đích đến và huy hiệu trạng thái sẵn sàng.
- **Màn hình chính & Bảng xác nhận (`src/screens/EveSenseHome/EveSenseHomeScreen.tsx`):**
  - Hiển thị pill badge nhà cung cấp tương ứng cho từng tác vụ (`[MAKE]`, `[N8N]`, `[ZAP]`, `[WEBHOOK]`).
  - Bảng Dynamic Confirmation Sheet thực thi lệnh HTTP POST thật tới webhook và hiển thị hoạt ảnh truyền dữ liệu trực quan.

### 3.2. Chuẩn Hóa Giao Diện Đẹp Đẽ, Chỉn Chu Theo Chuẩn Base UI
- **Đồng bộ Base `origin/main` mới nhất:** Hợp nhất `AppSwipeableRow`, hệ thống đo độ tương phản màu chuẩn WCAG 2.2 `colorContrast.ts`, sửa xung đột tài liệu.
- **Chuẩn hóa Bo Cong Viên Thuốc (Pills):**
  - `AppHeader`: Bán kính mặc định `BorderRadius.pill` (9999px), bổ sung Android elevation tạo chiều sâu Dynamic Island.
  - `AppBottomNav`: 3 cột cân xứng tuyệt đối (33.333% mỗi tab), bán kính bo cong 34px, trượt active pill mượt mà.
  - `AppSegmentedControl`: Sử dụng `variant="pill"` cho cả rãnh trượt và thumb điều khiển.
  - Nút bấm, Huy hiệu, Chip: 100% sử dụng `BorderRadius.pill`.
- **Tối ưu Tương phản Giao diện Sáng (Light Mode):**
  - Nền canvas `#F4F6F9`, gradient Apple Mesh pastel mờ dịu, viền hairline sắc nét và độ tương phản chữ đạt chuẩn WCAG AAA (> 7.2:1).

---

## 4. Cấu Trúc Mã Nguồn Trọng Yếu

```
src/
├── types/
│   └── evesense.ts             # Định nghĩa kiểu AutomationConnection, AutomationProvider, DispatchPayload
├── utils/
│   └── evesense.ts             # Zod schema xác thực dữ liệu kết nối & tác vụ
├── services/
│   └── evesense/
│       ├── dispatcher.ts       # Bộ máy điều hướng sự kiện và kiểm tra ping HTTP
│       └── index.ts            # Export tập trung các dịch vụ EveSense
├── hooks/
│   └── useAppStore.ts          # Zustand store quản lý State (Settings, Tasks, Connections, History)
├── screens/
│   ├── EveSenseHome/           # Màn hình chính điều khiển & kích hoạt tác vụ
│   ├── TemplateLibrary/        # Thư viện mẫu tác vụ thông minh đa phương thức
│   ├── TemplateDetails/        # Chi tiết mẫu và hướng dẫn triển khai
│   ├── QuickTaskEditor/        # Trình tạo/biên tập tác vụ nhanh và chọn kênh kết nối
│   └── EveSenseSettings/       # Quản lý cấu hình & kết nối Make / n8n / Zapier
└── components/
    └── common/                 # Hệ thống Base UI Component (AppHeader, AppButton, AppCard, AppBadge, v.v.)
```

---

## 5. Lịch Sử Commit Gần Nhất (Nhánh `feat/evesense`)

- `753a64b`: `chore(evesense): format dispatcher and index exports`
- `cddc2cc`: `docs: update visual verification gallery in release specs`
- `e249dc0`: `feat(ui): polish UI across all screens with base-standard pills, high-contrast light mode and clear status indicators`
- `fffeb73`: `feat(evesense): add universal automation connections (make, n8n, zapier, custom) and dispatching engine`
- `77cf093`: `docs: add release notes v1.0.0 and changelog for evesense`

---

## 6. Kế Hoạch Tiếp Theo Đề Xuất (Roadmap Cho Phiên Tiếp Theo)

1. **Hàng đợi ngoại tuyến & Tự động thử lại (Offline Queue & Retry Engine):** Khi mất kết nối internet, tác vụ được lưu vào hàng đợi cục bộ và tự động bắn lại khi có mạng trở lại.
2. **Kịch bản tự động hóa đa bước (Multi-step Action Runner):** Cho phép một tác vụ kích hoạt chuỗi liên hoàn (Ví dụ: Chụp ảnh -> Gửi Make.com -> Lưu bản sao vào thiết bị -> Phát âm thanh thông báo).
3. **Mở rộng cảm biến nền (Background Sensing Node):** Tích hợp geofencing hoặc cảm biến chuyển động để kích hoạt tác vụ tự động theo vị trí hoặc ngữ cảnh.

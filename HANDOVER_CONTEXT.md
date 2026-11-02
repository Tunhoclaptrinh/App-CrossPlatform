# TÀI LIỆU BÀN GIAO NGỮ CẢNH DỰ ÁN (PROJECT HANDOVER CONTEXT)
## EveSense — Smart Task & Multimodal Sensing Mesh Node

> **Thời điểm lập:** 2026-11-02  
> **Phiên bản hiện tại:** v1.2.0 (Kiến trúc Multi-Tier Decoupled Workspace, NestJS Gateway Container, E2EE Security, Git Decoupled & Store Readiness)  
> **Nhánh Git Mobile App:** `feat/evesense` (Kho `app/.git`, remote `Tunhoclaptrinh/App-CrossPlatform.git`, working tree clean)  
> **Kho lưu trữ Gateway:** `server/.git` (Độc lập, sẵn sàng kết nối remote backend)  
> **Thư mục dự án chuẩn:** `/home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform` (hoặc `/home/tuant-ubuntu-hp/Projects/Study/ReactNative`)

---

## 1. Hướng Dẫn Mở & Tiếp Tục Dự Án Ở Cuộc Hội Thoại Mới

Khi bắt đầu cuộc trò chuyện mới trong Antigravity:
1. **Đảm bảo mở đúng thư mục dự án:**
   - Trong giao diện Antigravity / IDE: Chọn **File -> Open Folder...** và trỏ đến:
     ```bash
     /home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform
     ```
2. **Mở phiên Chat mới:**
   - Nhấn tổ hợp phím `Ctrl + N` hoặc bấm nút **+ New Chat** trên thanh hội thoại.
3. **Dán câu lệnh kích hoạt (Quick Start Prompt):**
   > *"Chào bạn, tôi đang tiếp tục phát triển dự án EveSense tại thư mục `/home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform` trên nhánh `feat/evesense`. Hãy đọc tệp `HANDOVER_CONTEXT.md`, `docs/HUONG_DAN_CHAY_VA_TRIEN_KHAI_EVESENSE.md` và `docs/MO_TA_KIEN_TRUC_VA_TINH_NANG_EVESENSE.md` để nắm trọn vẹn toàn bộ kiến trúc 3 tầng, quy trình vận hành và sẵn sàng cho các nhiệm vụ tiếp theo."*

---

## 2. Thông Tin Hạ Tầng & Môi Trường Kỹ Thuật

| Hạng mục | Chi tiết cấu hình |
|---|---|
| **Thư mục mã nguồn** | `/home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform` |
| **Phân tầng Workspace** | `app/` (Mobile App), `server/` (NestJS Gateway), `deploy/` (Docker), `docs/` (Tài liệu) |
| **Git Isolation** | Mobile App lưu trong `app/.git` độc lập; Gateway lưu trong `server/.git` độc lập |
| **Framework & Engine** | React Native 0.87 (New Architecture enabled), TypeScript 5.x, NestJS 10.x |
| **Gateway Container** | NestJS v10 Fastify/Express + OpenAPI Swagger 3.0 (Cổng 3000) trên Docker Compose |
| **Workflow Engine** | n8n Self-hosted (Cổng 5678) trên mạng Docker bridge `evesense-net` |
| **Mã hóa & Bảo mật** | E2EE AES-256 + HMAC-SHA256, Anti-Replay protection (Nonce LRU 10m + Timestamp ±5m), Idempotency Filter |
| **Tuân thủ Store** | Google Play Network Security Config (chặn cleartext trừ LAN IP), Apple App Store Export Compliance (EAR = false) |
| **State Management** | Zustand v5 kết hợp `@react-native-async-storage/async-storage` (State Version 1) |
| **Giao diện & Design System** | Apple Dynamic Island + Liquid Glass + Pastel Minimalist (Base UI chuẩn `origin/main`) |
| **Độ chuẩn hóa UI** | 100% Header, Bottom Nav, Button, Segmented Control, Badge, Chip dùng `BorderRadius.pill` (9999px) |
| **Thiết bị thử nghiệm** | Android Emulator `emulator-5554` (Độ phân giải 540x1200, mật độ hiển thị 20:9) |
| **App ID / Package Name** | `com.reactnative` (Activity: `.MainActivity`) |
| **Metro Bundler** | Port 8081 (`pnpm start` hoặc `cd app && pnpm start`) |
| **Trạng thái Quality Gates** | **100% ĐẠT** (98/98 Tests Pass: 92 Mobile App + 6 Gateway Server, 0 TypeScript Error, 0 ESLint Warning) |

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

### 3.3. Trạm Enterprise Gateway Tự Lưu Trữ (NestJS), E2EE & Chuẩn Hóa Store Readiness (v1.2.0)
- **Hạ tầng Container (`deploy/` & `server/`):**
  - Xây dựng EveSense Enterprise Gateway bằng **NestJS v10 + TypeScript** (Dockerfile multi-stage, user non-root an toàn).
  - Tích hợp mạng Docker bridge `evesense-net` liên kết Gateway (Port 4000) và n8n (Port 5678).
  - Cung cấp thêm kịch bản chạy độc lập `deploy/docker-compose.gateway-only.yml` dành cho người dùng kết nối tới Make.com, Dify AI Agent hoặc Webhook ngoài.
  - Tự động sinh Swagger OpenAPI 3.0 Documentation tại `/api/docs`.
  - Tích hợp Web Admin Dashboard nhúng sẵn phong cách Apple Minimalist (theo dõi sức khỏe hệ thống, quản lý thiết bị, tạo mã mời QR pairing, xem nhật ký audit log).
  - Kịch bản n8n mẫu dựng sẵn: `deploy/n8n/workflows/evesense_starter_workflow.json`.
- **Bảo mật Hai Đầu E2EE Chuẩn Doanh Nghiệp:**
  - Gói tin mã hóa đối xứng AES-256 + HMAC-SHA256 chuẩn `evesense-e2ee-v1`.
  - Bộ lọc chống tấn công phát lại (Anti-Replay Attack) kiểm tra độ lệch Timestamp (< 5 phút) và Nonce LRU Cache.
  - Bộ đệm Idempotency chống trùng lặp sự kiện khi truyền tải qua mạng chập chờn.
- **Sẵn Sàng Đưa Lên Chợ Ứng Dụng (App Store & Google Play):**
  - Android: `network_security_config.xml` chặn cleartext HTTP ở bản release, chỉ mở ngoại lệ cho dải IP LAN nội bộ để kết nối trạm Gateway tự host.
  - iOS: Cấu hình `ITSAppUsesNonExemptEncryption = false` trong `Info.plist` (tuân thủ miễn trừ EAR của Bộ Thương mại Hoa Kỳ), bổ sung đầy đủ mô tả quyền Camera, Micro, Vị trí.
- **Độ phủ kiểm thử:** 12/12 Test Suites (92/92 Jest Unit Tests Pass 100%, 0 TypeScript Error, 0 ESLint Warning).

---

## 4. Cấu Trúc Mã Nguồn Trọng Yếu

```
App-CrossPlatform/
├── deploy/                     # Cấu hình Docker Compose triển khai Gateway + n8n
│   ├── docker-compose.yml      # Cụm Gateway + n8n cho self-hosters
│   ├── docker-compose.gateway-only.yml # Cụm Gateway độc lập (kết nối Make/Dify/Cloud)
│   ├── .env.example            # Mẫu biến môi trường bảo mật
│   └── n8n/workflows/          # Kịch bản n8n tự động hóa mẫu
├── server/                     # Mã nguồn EveSense Enterprise Gateway (NestJS v10 + TS)
│   ├── Dockerfile              # Multi-stage build nhẹ & an toàn
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   └── src/
│       ├── main.ts             # Bootstrap, Swagger OpenAPI (/api/docs), CORS, JSON 25MB
│       ├── app.module.ts
│       ├── modules/
│       │   ├── crypto/         # CryptoService (E2EE AES-256 + HMAC-SHA256)
│       │   ├── security/       # DeduplicationService (Anti-Replay & Idempotency)
│       │   ├── devices/        # DevicesService & DevicesController (Pairing)
│       │   ├── forwarders/     # ForwardersService (n8n, Make, Dify, Generic Webhook)
│       │   ├── dispatch/       # DispatchController (/v1/tasks/dispatch)
│       │   └── admin/          # AdminController & Web Admin Dashboard
│       └── public/             # Web Admin Dashboard phong cách Apple
├── src/                        # Ứng dụng di động cốt lõi (React Native 0.87)
│   ├── types/                  # AutomationConnection, AutomationProvider ('gateway'), DispatchPayload
│   ├── utils/                  # Schema Zod & cryptoHelper (AES-256 / SHA-256)
│   ├── services/evesense/      # Dispatcher với chế độ E2EE Crypto Envelope
│   ├── hooks/useAppStore.ts    # Quản lý State tập trung Zustand (Connections, Tasks, E2EE)
│   ├── screens/                # Giao diện EveSense (Home, Library, Settings, QuickTaskEditor)
│   └── components/common/      # Hệ thống Base UI Component (AppHeader, AppButton, AppCard, v.v.)
└── docs/                       # Tài liệu kiến trúc & Hướng dẫn DOCKER_GATEWAY_GUIDE.md
```
│       └── public/             # Web Admin Dashboard phong cách Apple
├── src/
│   ├── types/                  # AutomationConnection, AutomationProvider ('gateway'), DispatchPayload
│   ├── utils/                  # Schema Zod & cryptoHelper (AES-256 / SHA-256)
│   ├── services/evesense/      # Dispatcher với chế độ E2EE Crypto Envelope
│   ├── hooks/useAppStore.ts    # Quản lý State tập trung Zustand (Connections, Tasks, E2EE)
│   ├── screens/                # Giao diện EveSense (Home, Library, Settings, QuickTaskEditor)
│   └── components/common/      # Hệ thống Base UI Component (AppHeader, AppButton, AppCard, v.v.)
└── docs/                       # Tài liệu kiến trúc & Hướng dẫn DOCKER_GATEWAY_GUIDE.md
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

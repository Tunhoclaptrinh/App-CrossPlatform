# TÀI LIỆU BÀN GIAO NGỮ CẢNH DỰ ÁN (PROJECT HANDOVER CONTEXT)
## EveSense — Smart Task & Multimodal Sensing Mesh Node

> **Thời điểm cập nhật:** 2026-11-03 (Phiên bản v1.3.0 Master)  
> **Trạng thái Git:** Cả 2 nhánh `main` và `feat/evesense` đã được kiểm thử, hợp nhất và đẩy lên GitHub (`git@github.com:Tunhoclaptrinh/App-CrossPlatform.git`).  
> **Trạng thái Quality Gates:** **100% ĐẠT** (14/14 Jest Test Suites — 106/106 Unit Tests Pass, 0 TypeScript Error, 0 ESLint Warning).  
> **Thư mục làm việc chuẩn:** `/home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform` (Kho Git Mobile App: `app/`).

---

## 1. Hướng Dẫn Nhanh Cho AI Mới / Codex (Quick Start Handover)

Khi chuyển sang phiên làm việc mới với OpenAI Codex, Claude, hoặc bất kỳ trợ lý AI nào, dán đoạn prompt sau:

```markdown
Chào bạn, tôi đang tiếp tục phát triển dự án EveSense tại thư mục `app/` (TypeScript + React Native 0.87 New Architecture).
Mã nguồn nằm trên nhánh `feat/evesense` (đã đồng bộ với `main`).
Vui lòng đọc kỹ:
1. `app/HANDOVER_CONTEXT.md` (Toàn bộ bối cảnh và tiến độ mới nhất)
2. `app/.agents/rules/codebase-protection.md` (QUY TẮC SỐ 0: BẢO VỆ MÃ NGUỒN CORE/BASE)
3. `app/docs/CONVENTIONS.md` và `app/docs/eveSense/KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md`
4. TUYỆT ĐỐI TUÂN THỦ:
   - Rule 0: Không tự ý sửa đổi Core components (`src/components/common/`, `AppHeader`, `AppButton`, `ScreenWrapper`, store protocols...). Nếu cần sửa Core phải hỏi ý kiến người dùng trước.
   - Không dùng inline styles, 100% styles phải nằm trong `styles.ts` đồng hành dùng design tokens từ `@/constants`.
   - Quality Gates: Trước khi hoàn thành bất kỳ task nào phải chạy:
     * `npm run lint` -> 0 errors, 0 warnings
     * `npx tsc --noEmit` -> 0 errors
     * `npm test` -> 100% pass (14/14 suites, 106/106 tests)
```

---

## 2. Thông Tin Hạ Tầng & Công Nghệ Hiện Tại

| Hạng mục | Chi tiết cấu hình |
|---|---|
| **Workspace Cấu Trúc** | `app/` (Mobile App - Git chính), `server/` (NestJS Gateway), `deploy/` (Docker + Make Blueprints), `docs/` (Tài liệu) |
| **Framework & Ngôn ngữ** | React Native 0.87+ (New Architecture Fabric/TurboModules), TypeScript 5.x |
| **State Management** | Zustand v5 + `@react-native-async-storage/async-storage` (State Version 1, Hook `useAppStore.ts`) |
| **Design System** | Apple Liquid Glass + Dynamic Island + Pastel Minimalist (Design tokens `@/constants`: Colors, Spacing, BorderRadius, Typography) |
| **Giao diện Trang Chủ** | `EveSenseHomeScreen`: Viewfinder toàn màn hình (full-height), camera reticle corners, 4 profile switcher pills, thanh macro cử chỉ, bottom action dock (Chụp ảnh & Quét, Mic, Chat) |
| **Độ Chuẩn Hóa UI** | 100% nút, chip, badge, segmented control tuân thủ bo tròn `BorderRadius.pill` (9999px), icon Lucide vector phẳng |
| **Bảo mật & E2EE** | AES-256-GCM + HMAC-SHA256, Anti-Replay Nonce, Idempotency Token |
| **Tự động hóa** | 5 kênh kết nối: `make`, `n8n`, `zapier`, `gateway`, `device` |
| **Kiểm Thử** | Jest (14 suites, 106 tests passed 100%) |

---

## 3. Các Công Việc & Tính Năng Đã Hoàn Thành (Tính Đến 03/11/2026)

### 3.1. Thiết Lập Quy Tắc Bảo Vệ Core ("Rule 0")
- Tạo file `.agents/rules/codebase-protection.md` và đồng bộ vào `AGENTS.md`, `maintenance.md`, `CONVENTIONS.md`.
- Cấm tuyệt đối mọi AI Agent tự ý refactor hay sửa đổi các component dùng chung trong `src/components/common/`. Mọi chỉnh sửa phải xử lý cục bộ trên phạm vi màn hình tính năng (`src/screens/...`).

### 3.2. Thiết Kế Lại Giao Diện Trang Tác Vụ (`EveSenseHomeScreen`)
- Loại bỏ hoàn toàn khối danh sách mẫu ở đáy màn hình gây chật chội và trùng lặp với Tab 3 (Thư viện mẫu).
- Chuyển đổi thành **Full-Height Multimodal Sensing Canvas**:
  - Top Profile Chips: `Hóa đơn / chi tiêu`, `Ghi nhớ đồ`, `Thêm lịch hẹn`, `Báo cáo sự cố`.
  - Khung ngắm Reticle chuẩn Apple/Google với lời nhắc thông minh và badge trạng thái trực tiếp.
  - Macro thanh cảm biến: Hiển thị phím tắt chạm đúp mở đối thoại và lắc máy quét ngay.
  - Ergonomic Bottom Action Dock: Nút Chụp & Quét màu tương phản cao (WCAG AA), nút giữ Mic nói, nút mở Copilot Chat.
  - Tác vụ tùy biến của người dùng (`tasks.length > 0`) được hiển thị gọn gàng bên dưới thẻ Canvas, giữ vững khả năng kiểm thử điều hướng.

### 3.3. Tinh Chỉnh & Khắc Phục Các Điểm Lỗi UI
- **Header Thư viện mẫu (`TemplateLibrary`):** Thu gọn tiêu đề thành `Kho Kịch Bản Make.com` và badge `4 Luồng AI`, triệt tiêu dứt điểm lỗi tràn chữ.
- **Chi tiết mẫu (`TemplateDetails`):** Tích hợp Hero section thành 1 Card duy nhất, loại bỏ việc tách 4 dòng rườm rà.
- **Header Cài đặt:** Tinh chỉnh chip `Studio UI` vừa khít, loại bỏ viền trắng lưỡi liềm bị lộ ở góc phải.

### 3.4. Kiến Trúc Điều Hướng Đa Phương Thức Tam Tầng (Tri-Modal Master Intent Router)
- Soạn thảo tài liệu đặc tả kiến trúc: `docs/eveSense/KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md`.
- Hỗ trợ 3 chế độ chuyển đổi linh hoạt:
  1. **Mode 1 — Cloud-First AI (Make.com):** 1 Webhook trung tâm, Gemini 1.5 Flash nhận diện cả ảnh lẫn giọng nói và tự rẽ nhánh.
  2. **Mode 2 — Edge Local Only:** 100% Offline Vault, sử dụng `localParser.ts` bóc tách thực thể không phụ thuộc internet.
  3. **Mode 3 — Adaptive Hybrid (Master Mode ⭐):** Vừa chụp vừa nói -> Local Parser nhận diện từ khóa chuyển UI tức thì (<50ms). Chỉ chụp ảnh im lặng -> Cloud Gemini Vision soi ảnh tự động rẽ nhánh.
- Mở rộng năng lực Doanh nghiệp: Tự định nghĩa nghiệp vụ (`LOGISTICS_POD`, `SITE_AUDIT`, `MACHINE_CHECKLIST`), tự chạy Docker Gateway nội bộ, tự cắm Local VLM (Ollama/vLLM) bảo mật tuyệt đối sau tường lửa công ty.

---

## 4. Cấu Trúc Thư Mục & Các Tệp Trọng Yếu

```
App-CrossPlatform/
├── app/                                # ỨNG DỤNG DI ĐỘNG CHÍNH (REACT NATIVE)
│   ├── src/
│   │   ├── components/common/          # CORE/BASE COMPONENTS (TUYỆT ĐỐI KHÔNG TỰ Ý SỬA)
│   │   ├── screens/
│   │   │   ├── EveSenseHome/           # Trang Tác vụ (Viewfinder Canvas + Action Dock)
│   │   │   ├── TemplateLibrary/        # Tab Thư viện mẫu & Kho kịch bản Make.com
│   │   │   ├── TemplateDetails/        # Chi tiết mẫu tác vụ (Hero card tinh gọn)
│   │   │   ├── GestureVoiceSettings/   # Tab Cài đặt cử chỉ lắc máy & giọng nói AI
│   │   │   ├── EveSenseSettings/       # Tab Cài đặt kết nối & theme
│   │   │   └── QuickTaskEditor/        # Trình chỉnh sửa cấu hình tác vụ
│   │   ├── hooks/useAppStore.ts        # Zustand Global Store (Tasks, Connections, Gestures)
│   │   ├── services/
│   │   │   ├── ai/localParser.ts       # Bóc tách thực thể cục bộ On-Device
│   │   │   └── evesense/dispatcher.ts  # Dispatcher điều phối tín hiệu đa phương thức
│   │   └── navigation/                 # AppNavigator.tsx & MainTabs.tsx
│   └── __tests__/                      # 14 Test Suites chuẩn hóa
├── server/                             # MÃ NGUỒN DOCKER GATEWAY CONTAINER (NestJS v10)
├── deploy/make/workflows/              # KHO BLUEPRINT MAKE.COM IMPORT SẴN
│   ├── 01_gemini_smart_expense_copilot.json
│   ├── 02_gemini_vision_drive_catalog.json
│   ├── 03_field_incident_gemini_copilot.json
│   ├── 04_conversational_ai_chat.json
│   └── evesense_make_multimodal_router_blueprint.json
└── docs/                               # TÀI LIỆU HỆ THỐNG
    ├── CONVENTIONS.md                  # Quy chuẩn code conventions & UI guidelines
    ├── HUONG_DAN_CHAY_VA_TRIEN_KHAI_EVESENSE.md
    └── eveSense/
        └── KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md # Đặc tả Tri-Modal Router
```

---

## 5. Nhiệm Vụ Tiếp Theo Cần Triển Khai (Roadmap Cho Codex)

1. **Bổ sung Chế độ `✨ Tự động (Auto Detect)` trên `EveSenseHomeScreen`:**
   - Thêm chip `✨ Tự động` làm lựa chọn đầu tiên trong mảng `profiles` của `EveSenseHomeScreen.tsx`.
   - Khi ở mode này: Nếu có giọng nói hoặc văn bản, gọi `parseLocalExpense` / `localParser` để tự động highlight mode tương ứng; nếu không có giọng nói, gửi payload với `inferredIntent: 'auto'` để Webhook Cloud tự phân loại.
2. **Hoàn thiện Blueprint Master `05_gemini_universal_multimodal_router.json`:**
   - Đặt trong `deploy/make/workflows/`: Tiếp nhận gói tin ảnh + giọng nói, gọi Gemini 1.5 Flash tự rẽ nhánh sang Google Sheets, Calendar, Drive, Slack.
3. **Thêm tùy chọn Chuyển đổi 3 Chế Độ Điều Hướng trong `EveSenseSettingsScreen`:**
   - Cho phép người dùng chuyển đổi: `Hybrid Tự động (Khuyên dùng)`, `Chỉ dùng Make.com Cloud`, `Chỉ dùng Cục bộ Offline`.
4. **Giữ Vững Quality Gates:**
   - Mỗi lần hoàn thành task, luôn chạy `cd app && npm run lint && npx tsc --noEmit && npm test` để đảm bảo 0 lỗi.

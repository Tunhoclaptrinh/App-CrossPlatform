# TÀI LIỆU BÀN GIAO NGỮ CẢNH DỰ ÁN (PROJECT HANDOVER CONTEXT)
## EveSense — Smart Task & Multimodal Sensing Mesh Node

> **Thời điểm cập nhật:** 2026-11-05 (Bảo vệ bản nháp khi đóng chat; UI ảnh/sửa/xóa và native media giữ nguyên)
> **Chức năng thiết bị:** Đã nối recorder/player, STT, camera/photo/document picker. Android build pass; đã xác minh M4A/AAC60s/489144bytes và ảnh picker decode thật. Camera, picker PDF/TXT/M4A và lưu/đọc lại offline đã kiểm chứng; STT phụ thuộc recognizer/model và đầu vào host; wakeword/TTS/accelerometer vẫn chưa có listener thật. Xem `docs/eveSense/NATIVE_MEDIA_VERIFICATION_2026-11-04.md`; audit03/11 là trạng thái trước bản native.
> **Trạng thái Git:** Mobile ở `feat/evesense`; kiểm tra `git status`/`git log` trước khi commit hoặc đồng bộ. Các ghi chú đã push/merge ở các phần lịch sử không đại diện cho working tree hiện tại.
> **Trạng thái Quality Gates hiện tại:** **100% ĐẠT** (22/22 Jest Test Suites — 221/221 Unit Tests Pass, 0 TypeScript Error, 0 ESLint Warning).
> **Hồ sơ dự án:** [docs/eveSense/ho-so-du-an/README.md](docs/eveSense/ho-so-du-an/README.md) là chỉ mục chính tài liệu/báo cáo/biểu đồ/tài nguyên EveSense; có bản sao đầu ra BA độc lập với xưởng, trạng thái draft chưa owner duyệt.
> **Thư mục làm việc hiện tại:** `/home/tuant-ubuntu-hp/Projects/Study/ReactNative` (Mobile Git: `app/`; Server Git: `server/`; workspace root là repo điều phối dùng Git submodules cho hai repo con).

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

## 5. Roadmap bàn giao v1.3 (xem kết quả triển khai tại phần 6)

1. **Bổ sung Chế độ `✨ Tự động (Auto Detect)` trên `EveSenseHomeScreen`:**
   - Thêm chip `✨ Tự động` làm lựa chọn đầu tiên trong mảng `profiles` của `EveSenseHomeScreen.tsx`.
   - Khi ở mode này: Nếu có giọng nói hoặc văn bản, gọi `parseLocalExpense` / `localParser` để tự động highlight mode tương ứng; nếu không có giọng nói, gửi payload với `inferredIntent: 'auto'` để Webhook Cloud tự phân loại.
2. **Hoàn thiện Blueprint Master `05_gemini_universal_multimodal_router.json`:**
   - Đặt trong `deploy/make/workflows/`: Tiếp nhận gói tin ảnh + giọng nói, gọi Gemini 1.5 Flash tự rẽ nhánh sang Google Sheets, Calendar, Drive, Slack.
3. **Thêm tùy chọn Chuyển đổi 3 Chế Độ Điều Hướng trong `EveSenseSettingsScreen`:**
   - Cho phép người dùng chuyển đổi: `Hybrid Tự động (Khuyên dùng)`, `Chỉ dùng Make.com Cloud`, `Chỉ dùng Cục bộ Offline`.
4. **Giữ Vững Quality Gates:**
   - Mỗi lần hoàn thành task, luôn chạy `cd app && npm run lint && npx tsc --noEmit && npm test` để đảm bảo 0 lỗi.

## 6. Bổ sung từ lượt triển khai Codex ngày 03/11/2026

Đã triển khai Auto Detect mặc định, chip nhận diện ghi chú cục bộ, khóa thủ công, bộ chọn ba mode trên Settings và lưu bền trong `useAppStore`. Dispatcher gửi ảnh JPEG/PNG thật cùng transcript/intent/mode/eventId; Edge không gửi mạng, REVIEW_REQUIRED giữ draft chỉnh sửa. Home có thông tin đích nhận, lịch sử cục bộ gần nhất; hộp thoại đã bỏ phản hồi AI mô phỏng và nối đúng ghi chú/ảnh khi xác nhận. Thư viện mẫu bổ sung luồng 05.

Blueprint mới ở `deploy/make/workflows/05_gemini_universal_multimodal_router.json` và bản sao `server/deploy/make/workflows/`, kèm schema ví dụ, hướng dẫn cấu hình và script kiểm tra tĩnh. Dùng Flash model có thể cấu hình, không mặc định bảo đảm model 1.5 từ đặc tả cũ còn khả dụng.

**Giới hạn còn lại:** camera/photo picker/STT native chưa tích hợp; hiện dùng transcript nhập/dictation bàn phím và ảnh data URI. Hàng đợi AsyncStorage chưa mã hóa và chưa có worker tự đồng bộ. Blueprint chưa chạy Make thực và cần cấu hình credentials/schema/đích, kiểm tra dữ liệu nghiệp vụ cùng ledger chống trùng. Kiểm tra trực quan emulator và đối chiếu web bổ sung bị automatic approval review chặn do token xác thực bị thu hồi.

Chi tiết tiến độ, hành vi, kiểm thử và giới hạn: [TRI_MODAL_IMPLEMENTATION.md](docs/eveSense/TRI_MODAL_IMPLEMENTATION.md). Lượt này chưa commit/push; nhận xét hai nhánh đã đồng bộ ở đầu tài liệu là mốc bàn giao trước lượt thay đổi này.

## 7. Launcher workspace local một lệnh (03/11/2026)

Tại workspace gốc, `npm run dev` mở Android + Metro + Gateway Node, `dev:app/server/metro` chạy riêng; `dev:docker` thêm Gateway Docker/n8n và `dev:services` chỉ chạy stack Docker. Cấu hình cá nhân `.env.local` đã được tạo cho AVD `Small_Phone_20_9`, chỉ có cổng/AVD và được ignore; không ghi đè file cá nhân nếu có sẵn. Không đổi mobile dependencies, native hay `app/scripts/android.js`.

Sửa build context của Compose trong `server/deploy` thành `..` để trỏ đúng repo server; Nest CLI copy/watch assets của Admin Dashboard. Launcher dùng health identity, chờ readiness, giữ dịch vụ có sẵn và chỉ cleanup tài nguyên phiên tạo.

Đã xác minh launcher bằng 10 test hành vi, cú pháp Node, Compose config hợp lệ, Gateway build thành công và có `dist/public/index.html`; server test pass; app lint/tsc sạch, 15 suites / 134 tests pass. Chưa có runtime thành công: lệnh ADB/Docker/Gateway bị sandbox chặn, escalation bị automatic approval review từ chối thực thi do token bị thu hồi. Không báo app/server đang chạy. Hướng dẫn: [LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md).

## 8. Rà UI trên emulator thực tế (03/11/2026)

ADB/escalation đã hoạt động trong lượt tiếp theo. `npm run dev:app` build/cài/mở Android thành công, tái sử dụng Metro 8081 đúng project. Đã phát hiện và sửa xuyên chữ qua nền modal Liquid Glass, tint vùng ngắm, căn mô tả, vùng chạm/disabled của nút thêm ghi chú và tự cuộn chip. Rà Light/Dark cùng modal có bàn phím ở 360dp/chữ 130%; xem thêm phần đầu Thư viện/Cử chỉ. Khôi phục cài đặt hiển thị ban đầu sau kiểm tra. Không thay Core/Base, không gửi webhook thật.

Quality gates: lint 0 lỗi/cảnh báo, TypeScript 0 lỗi, 15 suites / 134 tests PASS. Ảnh và giới hạn kiểm chứng: [UI_REVIEW_2026-11-03.md](docs/eveSense/UI_REVIEW_2026-11-03.md). Thông tin trước đó về chưa mở được app là lịch sử của lượt bị sandbox/token chặn; trạng thái hiện tại đã mở app thành công. Gateway/Docker không được xác minh runtime trong lượt UI này.

## 9. Modal chat rộng theo yêu cầu Telegram/Copilot (03/11/2026)

Modal được nới gần toàn vùng khả dụng, max-width token 768dp và safe area; header/intent gọn, phần giải thích trong Chi tiết; composer đủ chiều ngang, công cụ hàng dưới, giữ nút bo tròn có viền. Tin phản hồi dài nằm trong body cuộn, không đẩy footer. Hai kiểm thử hành vi mới bảo vệ draft và payload text/ảnh. Đã kiểm tra emulator Light/Dark, 360dp/chữ 130% với bàn phím. Gates: 15 suites / 136 tests PASS, lint/tsc sạch. Chi tiết và ảnh: [CHAT_MODAL_REDESIGN_2026-11-03.md](docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md). Chỉ sửa component tính năng và i18n/tài liệu/test, không sửa Core.

### Khôi phục cấu hình local sau phản ánh mất dữ liệu (03/11/2026)

Đã khôi phục một kết nối Make từ cấu hình thật trong hội thoại Antigravity; không gọi webhook. Theo yêu cầu kích thước nhỏ nhất: font `small`, control/header `sm`; Android density272/font0.85 giữ nguyên. Kiểm tra đóng/mở app và Home xác nhận dữ liệu còn nguyên. Không sửa defaults/Core. Nguyên nhân mất dữ liệu trước đó chưa xác định; không kết luận do build/router. Bằng chứng, nguồn khôi phục và quy tắc bảo toàn dữ liệu: `docs/eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md`. Gates chạy lại: lint/tsc sạch, 15 suites / 136 tests PASS.

### Checkpoint commit — 03/11/2026

Bản hiện tại bỏ URL Make cá nhân khỏi ConnectionManager và hướng dẫn; connection trên Android và `.env.local` riêng được giữ nguyên. App và Server có Git riêng, workspace root không có Git. Launcher `scripts/local-dev.cjs` cùng root package/config là tài nguyên local ngoài hai repo và chưa được version hóa trong checkpoint này. Ưu tiên tiếp theo từ giới hạn đã quan sát: backup/restore cấu hình, trạng thái xử lý Cloud thực thay vì chỉ HTTP 200, camera/photo picker/STT native, hàng đợi mã hóa và đồng bộ chống trùng. Các thay đổi Core/native mới vẫn cần phê duyệt theo Rule 0.

## 10. Backup/restore và nhật ký gửi — 03/11/2026

Settings → Sao lưu & khôi phục: Share JSON sau consent riêng tư; paste/validate/preview/xác nhận trước restore. Bản sao chỉ gồm connections/tasks/routing/language/appearance, có credentials chưa mã hóa; không có auth session, media/chat, voice/gesture, offline queue/history. Store action đã được người dùng phê duyệt rõ ràng: dùng mutation queue/validation/rollback, giữ state khác và xóa ping status cũ. Đã bổ sung persist globalContrast/globalShadow/globalControlVariant. Không sửa common/navigation/native/dependencies.

Home → Nhật ký gửi: metadata tối đa 100 event, không lấy transcript/ảnh/URL/key. HTTP 2xx là accepted; completed cần status SUCCESS/COMPLETED và eventId khớp. Lỗi history không tự gửi lại. Câu trả lời AI từ scenario cũ vẫn hiện nhưng kèm nhãn chưa xác nhận; blueprint 01–04 đã echo eventId. Sửa repo không tự deploy scenario Make.

Gates: app lint/tsc sạch, 17 suites / 165 tests PASS; server test và validator JSON/blueprint PASS. Runtime Android đã thử Share sheet rồi hủy và restore snapshot thật từ UI; đóng/mở app giữ connections cùng kích thước nhỏ. Density272/font0.85/Light giữ nguyên. Metro được mở lại sau khi phiên trước đã dừng, không reinstall/reset. Không gửi thêm task/ping Make. Bản riêng ngoài Git tại `.evesense-backups/` workspace root (chưa mã hóa, 700/600). Chi tiết/ảnh tại `docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md`.

Chưa có camera/STT native, backup mã hóa trong app, hàng đợi mã hóa/replay worker hoặc polling trạng thái Cloud. Không dùng helper XOR cũ làm nền cho tuyên bố AES an toàn. Native/dependency/Core ngoài phạm vi store đã duyệt vẫn cần approval Rule 0. Trong lượt kiểm tra có thay đổi HEAD/staging từ phía workspace; giữ nguyên staging có sẵn, không tự reset/rebase/push.

## 11. Audit thực tế nút mic/đính kèm/camera — 03/11/2026

Đã thử mic Home/modal và appops/file audio; app không có recorder/STT, chỉ focus bàn phím. Kẹp giấy không mở Files/Photo Picker, chỉ dán JPEG/PNG data URI. Camera chỉ mở Copilot. Voice lab trước audit có waveform/timer và thông báo như nhận diện thật; đã sửa nhãn mô phỏng/cancel timer/preference rõ ràng. Không thêm native/dependency hoặc mở rộng quyền Core.

Đã test file URI/PDF bị từ chối, PNG thật112byte preview/lưu Edge đúng byte/note/intent/history; ảnh hỏng header-only từng được nhận nhầm, đã chặn bằng native decode gate trong modal. Chạm đúp mở tác vụ; sensor AVD bị disabled nên không tính shake hardware là pass. Dữ liệu thử được dọn riêng, mode Hybrid và toàn bộ cấu hình cũ giữ nguyên. Lượt này không gửi Make. Lint/tsc sạch,17 suites/167 tests PASS, không thay thế kiểm chứng hardware. Chi tiết case/ảnh/giới hạn: `docs/eveSense/FUNCTIONAL_AUDIT_2026-11-03.md`.


## Native media — 04/11/2026

Đã cài 6 package đúng phạm vi phê duyệt; Android build/install-r pass. Camera chụp JPEG thật25KB, photo picker decode; PDF599bytes/TXT63bytes/M4A489144bytes đọc và gửi đúng bytes. Ghi âm dừng tay khoảng3.3s/31KB, tự giới hạn60s/489KB, nghe lại; đóng draft dọn cache sở hữu. Edge lưu ảnh +3file vào archive riêng, index361bytes; khởi động lại Home đọc được nội dung. Đã xóa đúng event thử/fixture/archive theo ID, không reset app. Toàn bộ unified_store sau restore Hybrid giống bản sao trước cài APK (bao gồm Make và UI size).

Launcher workspace bật2camera emulated; Dev Settings của app đã lưu localhost:8081 để dùng adb reverse thay10.0.2.2 không kết nối được trên máy này. Micro laptop là tùy chọn `EVESENSE_HOST_AUDIO=1` trong .env.local riêng, chỉ bật sau người dùng phê duyệt; .env.local không vào Git. Wakeword/TTS/accelerometer vẫn là phần chưa tích hợp, demo được ghi rõ. iOS và side effects Make thật chưa xác minh. Xem báo cáo native và LOCAL_DEVELOPMENT; không dùng gates để thay bằng chứng hardware.


## Rà UI tiếp theo — 04/11/2026

Đã rà màn Cử chỉ trên emulator với font nhỏ hiện tại, chỉnh styles cục bộ: min44dp cho chip, Typography/Colors tokens, tách animated/tone style ra styles.ts, wrap/gap cho badge và header. Giữ nút tròn/viền cùng toàn bộ lựa chọn; không sửa common, store, navigation, native hoặc dependencies. Mô tả nói rõ ghi âm thật ở Tác vụ và lab Cử chỉ mô phỏng; bỏ lời khẳng định buông mic tự gửi. Xem docs/eveSense/UI_POLISH_2026-11-04.md và ảnh trong ui-review.

## Phát triển tính năng/UI Nhật ký gửi — 04/11/2026

Tác vụ → Nhật ký gửi có tìm kiếm không dấu theo metadata, 5 nhóm trạng thái đếm
riêng, một biên nhận mở với giải thích và mã sự kiện selectable. Giữ preview 3,
xem thêm 10/thu gọn, có loading/rỗng/không kết quả/đọc lại. Nút và badge wrap theo
màn hình; viền neutral dùng borderStrong trên nền solid. State cục bộ, không
thêm lưu trữ, mạng, replay hoặc sửa Core/Base/native/dependencies.

Lint/tsc sạch, 22 suites / 210 tests pass. Android đã thử accepted có sẵn, lọc hoàn
tất 0/bỏ lọc, gõ Make/xóa, Light/Dark, 360dp/system font 1.3 và đóng/mở app. Không gửi
Make; so sánh toàn bộ 2 key/value trong database trước/sau bằng hash giống nhau.
Đã trả Light/font small/control sm/header sm/VI, density272/font0.85. Metro chạy nền
2 worker sau khi phiên cũ nhận SIGTERM. Ảnh thật, giới hạn và checklist:
[báo cáo Nhật ký gửi](docs/eveSense/ho-so-du-an/bao-cao/ui-nhat-ky-2026-11-04/README.md).

## UI thân thiện hơn — 04/11/2026

Sau phản hồi của người dùng: Home có câu hỏi dễ hiểu, khung ngắm gọn và ba nút
Chụp ảnh/Ghi âm/Viết lời nhắn. Giữ profile/mode/cử chỉ; mic không mở từ touch
release bị hủy, chỉ mở từ `onPress`. Chat quick_chip focus ô nhập sau onShow.
Modal dùng statusBarTranslucent=false để giữ cả header và composer khi mở bàn
phím trên Android; không sửa native hoặc keyboard behavior của Base.

Hoạt động gần đây dùng icon semantic, badge ngắn, nơi nhận và thời gian gọn.
Tìm kiếm vẫn nhận nhãn cũ và mới; 5 filter cuộn ngang, HTTP/mã sự kiện/diễn giải
ở Chi tiết, hướng dẫn dài ở nút Về lịch sử hoạt động. Không bỏ dữ liệu hoặc
chức năng. Lint/tsc sạch, 22 suites / 212 tests pass; hai test mới bảo vệ disclosure
và thao tác mic hủy/record/write. Báo cáo và ảnh:
[UI thân thiện](docs/eveSense/ho-so-du-an/bao-cao/ui-than-thien-2026-11-04/README.md).

Android Light/Dark, 360dp/system font 1.3, header/composer/footer với bàn phím đã
kiểm chứng. Đã trả Light/VI/font small/control sm/header sm, density272/font0.85;
hash toàn bộ 2 key/value storage trước/sau khớp, không gửi Make. Workspace 17/17
pass. Ảnh trước/sau trong hồ sơ app; commit local, không push nhánh BA master.

## Ảnh và bản nháp theo tham khảo Telegram/Locket — 04/11/2026

Home dùng khung vuông tối, giữ nút bo tròn và đủ ba hành động Chụp ảnh/Ghi âm/
Viết lời nhắn. Chat có menu sửa/xóa từng lời nhắn chưa gửi; hook cục bộ
`useDialogueDraft` giữ đoạn đang gõ khi sửa/hủy, lưu đúng vị trí và xác nhận xóa.
Không sửa dữ liệu đã gửi hoặc thêm persistence. Nút gửi khóa khi đang sửa/xóa.

`CapturePhotoViewer` xem toàn ảnh với Chụp lại/Đổi ảnh trong modal hiện có;
ẩn chat phía sau khỏi touch/trợ năng, Back trở về bản nháp. Native decode/version
guards giữ nguyên; hủy camera/picker giữ ảnh/note. Không mở viewer khi audio bận
để nút dừng thu luôn truy cập được. Không sửa Core, store, navigation, native,
dependencies hoặc server. Viewer chưa hỗ trợ pinch zoom/live camera feed.

Năm test tích hợp mới nâng tổng lên **22 suites / 217 tests**, lint/tsc sạch;
workspace **17/17**. Android đã bấm sửa/hủy/lưu/xóa, camera Shutter/Done, xem ảnh,
Back và hủy chụp lại/đổi ảnh; Home Light/Dark và 360dp/font 1.3 đã rà. 8 ảnh thật
và hướng dẫn sử dụng trong [báo cáo](docs/eveSense/ho-so-du-an/bao-cao/ui-telegram-locket-2026-11-04/README.md).

Không gửi/ping Make hoặc reset/cài lại app. Hash toàn bộ 2 key/value AsyncStorage
trước/sau khớp; giữ Light/VI/font small/control sm/header sm, system font 0.85,
density 272. Chưa UAT iOS/thiết bị vật lý hoặc xác minh lại STT/Cloud đầu cuối
trong đợt UI này. Commit local, không push nhánh BA master.

## Bảo vệ bản nháp khi đóng chat — 05/11/2026

Đóng/Hủy/Back không bỏ ngay nội dung chưa gửi. Khi có message/composer, ảnh/tệp,
Data URI chưa hoàn tất hoặc capture đang mở, notice trong modal hiện có cho chọn
Tiếp tục sửa / Bỏ bản nháp. Giữ hoặc Back từ notice bảo toàn edit/parked composer
và tệp; viewer Back đóng ảnh trước. Nút dừng thu/nhập giọng nói vẫn truy cập được.
Chỉ đồng ý bỏ mới gọi onClose/cleanup; draft trống hoặc receipt đã lưu/gửi đóng
ngay. Không thêm persistence, store protocol, native module hoặc sửa Core.

Bốn test mới nâng tổng lên **22 suites / 221 tests**, lint/tsc sạch; workspace
**17/17**. Android đã bấm giữ/bỏ/Back, draft trống và chọn TXT thật qua document
picker; Light và Dark 360dp/font 1.3 đã rà. 4 ảnh và thứ tự việc còn lại tại
[báo cáo](docs/eveSense/ho-so-du-an/bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md).

Đã trả Light/VI/font small/control sm/header sm, system font 0.85/density 272;
hash toàn bộ 2 key/value AsyncStorage trước/sau khớp. Không gửi Make/reset/cài lại
app. Fixture TXT riêng đã xóa, không động tệp người dùng. Chưa lưu nháp qua app
bị tắt/restart, chưa UAT iOS/thiết bị thật/STT/Cloud trong đợt này. Commit local.

## Đề xuất kho hội thoại/minh chứng Local + Drive — 05/11/2026

Người dùng chọn lưu cả Drive và bộ nhớ ứng dụng. Đã chuẩn bị
[thiết kế/form/Core patch review](docs/eveSense/ho-so-du-an/tai-lieu/kho-minh-chung-2026-11-05/README.md)
cho 4 mẫu mới: expense_evidence, conversation_journal, document_archive,
field_report. Patch 4 file types/constants/schema/store **chưa áp dụng**, cần
duyệt Rule 0; runtime app vẫn là bản draft-close guard. Proposal TypeScript
in-memory 0 diagnostics, git apply --check đạt, chưa phải migration/UAT thật.

Repo Gateway có mẫu 06: opt-in policy → Gemini → Drive ảnh/request snapshot →
Sheets 10 cột kèm hai link → receipt eventId. Offline validator 18 modules và 6
tests/7 mutation cases đạt; chưa import/deploy Make, chưa có ledger thực. Legacy
app thiếu archive opt-in sẽ review/no-write. Snapshot chưa là toàn hội thoại;
local archive và video chưa triển khai. Video cần direct/resumable upload, không
nhét base64 qua webhook 5 MB. Chênh timeout app 12s/Gemini 40s cần xử lý receipt.

App lint/tsc sạch, 22 suites/221 tests; workspace 17/17, validator 05 vẫn đạt.
Không đổi app/src, Core, native, dependencies, AVD hoặc credentials/Make thật.
Chỉ commit local các artifact để review, không push nhánh BA master.

## Kho hội thoại/minh chứng đã triển khai — 05/11/2026

Mục proposal ngay trên là lịch sử trước duyệt. Người dùng đã cho phép đúng bốn
file Core types/templates/schema/store. App nay có bảy mẫu (bốn mới), archive
mặc định OFF, cấu hình Thiết bị/Drive/Cả hai; Chạy tác vụ đã cài với eventId mới
và kết nối riêng. Lưu hồ sơ local không gọi Cloud/queue/history. Gallery đọc ảnh,
TXT và hội thoại, chia sẻ văn bản/xóa bản local có xác nhận. Lời nhắn là lượt
capture hiện tại, reply AI có eventId khớp, không dựng lịch sử hoặc AI giả.

Store v2 migrate v0/v1, index nhỏ; private immutable revision/receipt + SHA-256,
quota200/256MiB, rollback file/index. Backup cấu hình giữ task options, loại index/
media/messages. Không tự replay sau mất receipt; chỉ cloud_saved khi event/policy
và đủ file IDs khớp. Không đổi common/navigation/native/dependencies. Video và
preview PDF/audio tách sau; raw PDF/audio lưu được theo giới hạn file hiện có.

Android đã lưu qua UI hai lời nhắn + JPEG23651bytes + TXT123bytes, mở lại sau
force-stop/start đọc đủ, SHA/size giữ nguyên. Store cũ/connections/history/UI
được so sánh độc lập với backup trước migration. Chi tiết ảnh/cleanup/gates ở
[báo cáo kho](docs/eveSense/ho-so-du-an/bao-cao/kho-minh-chung-2026-11-05/README.md)
và [hướng dẫn](docs/eveSense/ho-so-du-an/tai-lieu/kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md).

Gates app24suites/255tests, lint0warnings/tsc0; workspace17/17. Gateway06 bổ sung
opt-in messages/privacy flags, từ chối extra files:18modules,8tests/8mutationcases;
05 giữ22modules. Guide07 hướng dẫn policy còn lại, không phải scenario deployed.
Chưa import Make/Google/OCR UAT; cần credentials/folders/sheet RAW/ledger/receipt
async trước production. Không gửi hook người dùng trong đợt này. Commit local,
không push BA master; xưởng/private resources không bị thay đổi.


## On-device AI preflight — 05/11/2026

Cài đặt nay có mục AI trên thiết bị, đọc RAM tổng/MemAvailable và disk, candidate
model theo ngôn ngữ. Android AVD API34 hiện1,44GiB RAM, sample khả dụng0,27GiB;
app cảnh báo thiếu RAM, giữ parser. Không tải model/gọi Cloud/đổi mode. iOS chưa
có RAM probe thì unknown/fail-closed. Không sửa Core/common/navigation/native/
dependencies/store. Quyền archive bốn file không mở rộng sang runtime mới.

25 case mới, gates26suites/280tests, lint0warnings/tsc0, workspace17/17. Ảnh,
ngưỡng/giới hạn và proposal native đang xin duyệt:
[on-device preflight](docs/eveSense/ho-so-du-an/bao-cao/on-device-ai-2026-11-05/README.md).
Chưa chạy LLM/benchmark; keyword parser không được gọi là foundation model.
Các bản đọc riêng ở root `.local/` vẫn ignored, không thêm vào commit.


## Kho workflow mở rộng — 05/11/2026

Thư viện → Workflow nay đọc7 manifest phiên bản từ snapshot offline hoặc Gateway
khi bấm; tìm không dấu/lọc provider, setup, inputs/outputs và OS Share sheet đường
dẫn blueprint/guide. Cloud ghi setup_required; metadata không tự thực thi/cài scenario.
Gateway có catalog/manifest/blueprint SHA256 và plan metadata not_executed. Không gửi
credentials hoặc payload khi đọc danh mục. Runtime LLM native/dependencies **chưa
được người dùng cho phép**, không cài llama.rn hoặc tải weights; parser giữ nguyên.
Logic artifact pin/consent/guard/hash/cancel đã có11 tests mock, chưa nối UI/native.

[Báo cáo và ảnh Android](docs/eveSense/ho-so-du-an/bao-cao/workflow-catalog-2026-11-05/README.md),
[hành vi/việc tiếp theo](docs/eveSense/ho-so-du-an/tai-lieu/workflow-catalog-2026-11-05/README.md). Android đã thử HTTP local/Share/setup/filter và
lỗi giữ danh mục; xóa QA, dừng server, hash toàn bộ2key/value storage khớp baseline.
Không gọi Make/Gemini/Google thật, không đổi Core/common/store/native/dependencies.

Kiểm định đợt catalog: lint0warnings/tsc0; app29suites/301tests; workspace17tests; Gateway13tests; blueprint06 thêm8tests đều pass. Commit local, không push master.


## Native runtime đã được duyệt — 05/11/2026

Người dùng đã đổi lựa chọn trước và cho phép đúng proposal llama.rn0.13.0-rc.9,
pnpm-lock, autolink/build native. Đã pin package, thêm keep rule ProGuard và probe
JSI thật trong mục AI trên thiết bị; không sửa common/navigation/store/RN/quyền
mic/camera. Runtime linked không đồng nghĩa model đã cài hoặc máy đủ tài nguyên.
Không tự tải weights; chưa bật download UI/inference, canInstall vẫn false.

[Phạm vi, pnpm và việc tiếp](docs/eveSense/ho-so-du-an/tai-lieu/native-runtime-2026-11-05/README.md) · [Build/Android và giới hạn](docs/eveSense/ho-so-du-an/bao-cao/native-runtime-2026-11-05/README.md).
Các mục deferred ở đợt catalog là lịch sử trước khi người dùng đổi quyết định.

Xác minh sau duyệt: Android x86_64 build/install/JSI thật pass; lint0warnings/tsc0;30suites/309tests;workspace17tests. Hash toàn bộ2key/value giữ nguyên. Chưa tải/chạy model, iOS/release/thiết bị thật chưa xác minh.


## Hoạt động gần đây gọn và đồng bộ —05/11/2026

Panel Home nay gom theo ngày, nơi nhận/giờ chung dòng, tìm kiếm mở từ header và
chạm tên lượt để mở chi tiết. Giữ đủ5filter, xem thêm/thu gọn, HTTP/mã sự kiện và
phân biệt accepted/completed; bỏ lọc đưa All trở lại vùng nhìn thấy. Lỗi refresh
vẫn hiện dữ liệu cũ. Header thích ứng chữ lớn, không sửa Core/store/native/deps.

[Báo cáo, ảnh trước/sau và gallery](docs/eveSense/ho-so-du-an/bao-cao/ui-activity-refinement-2026-11-05/README.md). Lint0warnings/tsc0,30suites/313tests;
workspace17tests pass. Android Light/Dark/360dp/font1.3 và keyboard đã rà; trả đúng
Light/VI/small/control sm/header sm/272/0.85, hash toàn bộ2key/value giữ nguyên.
Không gọi Make, không ghi fixture vào thiết bị; commit local, không push master.


## Kho hội thoại & minh chứng gọn và rõ — 05/11/2026

Đợt feature-local tiếp sau Recent activity: tìm metadata, size B/KiB/MiB,
xem/đóng, phân trang lời nhắn, full Share text; lỗi đọc/xóa/Share/Drive riêng,
khóa thao tác/lifecycle/revision guards, giữ A khi xóa/lỗi đọc B. Empty CTA mở
thư viện. Search dùng scrollRef/viewportTop để nằm trên IME; không sửa Base.
Không đổi Core/store/schema/navigation/native/deps.

[Báo cáo, gallery 10 ảnh và giới hạn](docs/eveSense/ho-so-du-an/bao-cao/ui-archive-refinement-2026-11-05/README.md).
Android local QA: 2 tin + PNG/TXT chọn thật, lưu/restart/đọc/hash/Share/cancel-delete/
confirm-delete, Light/Dark/360dp/font1,3. Không camera/Cloud/model; Share đã đóng,
không chọn recipient. Đã dọn đúng tác vụ/hồ sơ/nguồn QA; PNG/TXT gốc giữ nguyên sau
archive delete. Sau cleanup toàn bộ2key/value hashes khớp baseline, UI nhỏ/Light/VI/
272/font0,85 được trả đúng. Lint0warnings/tsc0;31suites/324tests;workspace17 pass.
Commit local, không push master; bản đọc riêng ở root .local vẫn ignored.

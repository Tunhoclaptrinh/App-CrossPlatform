# EveSense — Đề xuất Kiến trúc Thông tin (IA) mới

> Trạng thái: **Đã triển khai bước 1–6** (bước 7 Onboarding chưa làm) · 28/11/2026 · Nhánh `feat/evesense`
> Cơ sở: ảnh chụp thực tế (`docs/local/screenshots/`) + Use Case UC-01 → UC-20 (`doc_BA/05`).

## 1. Nguyên tắc

1. **Một màn hình – một việc chính.** Mở app là ghi nhận được ngay trong ≤ 1 chạm.
2. **Ngôn ngữ người dùng, không phải kiến trúc hệ thống.** Ẩn các từ: webhook, gateway, Make, n8n, blueprint, Docker, Edge, Hybrid, E2EE, llama.rn… khỏi lớp chính. Chỉ xuất hiện trong *Cài đặt › Nâng cao*.
3. **Không hiển thị tính năng giả.** Thứ gì còn "mô phỏng" thì ẩn, hoặc gắn nhãn duy nhất **"Sắp có"** — không viết "chưa thu âm / chưa phát âm thanh".
4. **Không lặp.** Mỗi chức năng có đúng một nơi ở (hiện cử chỉ có 2 chỗ, thư viện mẫu có 2 lối vào và 2 danh sách).
5. **Trạng thái trống nhỏ gọn.** Không để 2–3 khối empty state chiếm cả màn hình.

## 2. Sơ đồ điều hướng mới

```text
App
├── (lần đầu) Onboarding ── Chọn gói ── Cá nhân │ Doanh nghiệp (nhập mã mời UC-01)
│
└── Tab bar (4 tab)
    ├── ① Ghi nhận        ← màn hình mặc định
    │     └─ Bảng xem lại & sửa nhanh (sheet)          UC-10
    ├── ② Hoạt động
    │     ├─ Bộ lọc: Tất cả · Đang chờ gửi · Đã gửi · Lỗi
    │     └─ Chi tiết một bản ghi (ảnh, âm thanh, trạng thái, gửi lại)   UC-13, UC-16
    ├── ③ Mẫu
    │     ├─ Mẫu của tôi (đã ghim)                      UC-11
    │     ├─ Khám phá mẫu (theo nhóm)
    │     └─ Chi tiết mẫu → Dùng mẫu / Tùy chỉnh
    └── ④ Cài đặt
          ├─ Tài khoản & gói                            UC-17, UC-01
          ├─ Chung: Giao diện · Ngôn ngữ · Rung · Giảm chuyển động
          ├─ Ghi nhận nhanh: Lắc máy · Chạm đúp · Phím micro   UC-05
          ├─ Nơi nhận dữ liệu: Google Sheets / Notion / Máy chủ công ty   UC-12, UC-20
          ├─ Bảo mật: Khóa sinh trắc                    UC-02
          ├─ Sao lưu & khôi phục                        UC-14
          └─ Nâng cao (thu gọn mặc định)
                ├─ Chế độ xử lý (Tự động / Chỉ đám mây / Chỉ trên máy)
                ├─ AI trên thiết bị
                ├─ Kết nối tự động hóa (Make, n8n, Zapier, Gateway)
                └─ Tiện ích mở rộng
```

Thay đổi so với hiện tại: tab **Cử chỉ bị bỏ** (gộp vào Cài đặt › Ghi nhận nhanh), tab **Hoạt động** mới (tách từ Home).

## 3. Wireframe từng màn hình

### ① Ghi nhận

```text
┌──────────────────────────────┐
│ EveSense          🔔  ◯ avatar│  ← bỏ nút "Thư viện mẫu"
├──────────────────────────────┤
│  Mẫu nhanh (ghim, cuộn ngang) │
│  [✨Tự động][🧾Chi tiêu][📦Đồ]│  ← chip không bị cắt chữ; "+" để thêm
│                              │
│  ┌────────────────────────┐  │
│  │   Bạn muốn lưu gì?     │  │
│  │   (khung ngắm/preview) │  │
│  └────────────────────────┘  │
│  [      📷  Chụp ảnh      ]  │
│  [ 🎙 Ghi âm ] [ 💬 Viết ]   │
│                              │
│  Gần đây                Xem ›│  ← tối đa 3 dòng; trống → 1 dòng chữ
│  • Hóa đơn 120k · Đã gửi     │
│  • Ghi nhớ: chìa khóa · Chờ  │
│ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │
│ ⚠ Đang ngoại tuyến · 2 chờ gửi│  ← banner chỉ hiện khi cần
└──────────────────────────────┘
```

Bỏ khỏi Home: thẻ "Kết nối webhook trung tâm", khối Kho minh chứng, nút "Thử lắc máy", gợi ý "Chạm đúp" (chuyển vào onboarding / Cài đặt).

### ② Hoạt động

```text
┌──────────────────────────────┐
│ Hoạt động              🔍    │
│ [Tất cả][Chờ gửi 2][Đã gửi][Lỗi]│
├──────────────────────────────┤
│ Hôm nay                      │
│ 🧾 Hóa đơn cà phê   45.000đ ✓│
│ 📦 Chìa khóa xe → ngăn kéo  ⏳│
│ Hôm qua                      │
│ 📷 Báo cáo hiện trường     ⚠ │  → chạm: chi tiết + "Gửi lại"
└──────────────────────────────┘
```

Gộp: `DispatchHistoryPanel` + `EvidenceArchivePanel` + "lịch sử cục bộ" thành **một danh sách thống nhất**.

### ③ Mẫu

```text
┌──────────────────────────────┐
│ Mẫu                    🔍    │
│ Mẫu của tôi                  │
│ [🧾 Chi tiêu ✓][📦 Ghi nhớ ✓] │
│ Khám phá                     │
│ [Chi tiêu][Công việc][Cá nhân]│
│ ┌──────────────────────────┐ │
│ │🧾 Hóa đơn có minh chứng  │ │
│ │ Chụp bill → tự tách tiền │ │
│ │ Dùng ngay    · Cần kết nối│ │  ← 1 nhãn trung tính, không màu cam
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Bỏ: khối "Kho workflow", tag `make / n8n / gateway / v1.0.0`, nút "Chia sẻ đường dẫn blueprint", nút "Đọc từ Gateway". Gộp các mẫu trùng tên (*Hóa đơn có / kèm minh chứng*, *Hồ sơ trên thiết bị* ×2).

### ④ Cài đặt

```text
┌──────────────────────────────┐
│ Cài đặt                      │
│ ┌ 👤 Nguyễn Văn A · Gói Cá nhân│
│ │   Còn 23 ngày        Gia hạn›│
│ Chung                        │
│  Giao diện       Sáng  ›     │
│  Ngôn ngữ        Tiếng Việt ›│
│ Ghi nhận nhanh               │
│  Lắc máy         Báo sự cố ›│
│  Chạm đúp        Ghi nhớ đồ ›│
│ Dữ liệu                      │
│  Nơi nhận dữ liệu  Sheets ✓ ›│
│  Sao lưu & khôi phục        ›│
│  Khóa sinh trắc        [on] │
│ Nâng cao                    ›│  ← mọi thứ kỹ thuật nằm ở đây
│ Phiên bản 1.0.0              │
└──────────────────────────────┘
```

Mỗi dòng dẫn tới màn hình con; trang chính không quá ~1,5 màn hình cuộn. Chọn tác vụ cho cử chỉ dùng **một danh sách chọn** thay vì lưới 6 chip lặp 3 lần.

## 4. Ánh xạ chức năng cũ → mới

| Hiện tại | Vị trí mới | Ghi chú |
|---|---|---|
| Home: khung ghi nhận + 3 nút | ① Ghi nhận | Giữ, làm gọn |
| Home: chip loại tác vụ | ① Ghi nhận – Mẫu nhanh | Chỉ hiện mẫu đã ghim |
| Home: "Kết nối webhook trung tâm" | ④ Nơi nhận dữ liệu | Chỉ nhắc bằng banner khi cần |
| Home: Hoạt động gần đây / Lịch sử cục bộ | ② Hoạt động | Gộp 1 danh sách |
| Home: Kho hội thoại & minh chứng | ② Hoạt động (bộ lọc/chi tiết) | |
| Home: "Thử lắc máy", gợi ý chạm đúp | Onboarding + ④ Ghi nhận nhanh | |
| Header: "Thư viện mẫu" | Bỏ | Đã có tab ③ |
| Tab Cử chỉ – phím tắt lắc/chạm/micro | ④ Ghi nhận nhanh | Danh sách chọn |
| Tab Cử chỉ – chọn giọng, wakeword, TTS, Q&A, Spatial Haptics | Ẩn → "Sắp có" | Đang là mô phỏng |
| Thư viện – 7 mẫu | ③ Khám phá | Gộp trùng |
| Thư viện – Kho workflow | ④ Nâng cao › Kết nối tự động hóa | |
| Cài đặt – Cách EveSense xử lý | ④ Nâng cao › Chế độ xử lý | Đổi tên dễ hiểu |
| Cài đặt – AI trên thiết bị | ④ Nâng cao | |
| Cài đặt – Sao lưu & khôi phục | ④ Dữ liệu | Rút gọn mô tả |
| Cài đặt – Hiển thị, Ngôn ngữ, Trải nghiệm | ④ Chung | |
| Cài đặt – Kết nối Make/n8n/Zapier/Gateway | ④ Nâng cao | |
| Cài đặt – Tiện ích mở rộng | ④ Nâng cao | Bỏ câu quảng cáo kỹ thuật |
| Nút "Studio UI" | Chỉ hiện ở chế độ dev (`__DEV__`) | |
| Chưa có | Onboarding, Tài khoản & gói, Khóa sinh trắc | UC-01, 02, 17 |

## 5. Lộ trình triển khai đề xuất

| Bước | Nội dung | Phạm vi code |
|---|---|---|
| 1 | Home gọn: bỏ thẻ webhook/kho, "Gần đây" 3 dòng, banner offline | `screens/EveSenseHome` |
| 2 | Tab Hoạt động mới, gộp 3 panel lịch sử | màn hình mới + `navigation` |
| 3 | Bỏ tab Cử chỉ, chuyển phím tắt vào Cài đặt; ẩn phần mô phỏng | `GestureVoiceSettings`, `EveSenseSettings`, `navigation` |
| 4 | Thư viện 1 danh sách, chuyển workflow vào Nâng cao | `TemplateLibrary` |
| 5 | Cài đặt dạng danh sách nhóm + màn hình con, mục Nâng cao | `EveSenseSettings` |
| 6 | Rà chữ: đổi thuật ngữ trong `i18n` (vi/en) | `src/i18n` |
| 7 | Onboarding + chọn gói (nếu cần cho bài tập) | màn hình mới |

Bước 1–6 chỉ sửa trong `src/screens/*`, `src/navigation`, `src/i18n` — **không đụng Core/Base** (`src/components/common`). Nếu thanh tab (`AppNavigationTabBar`) cần đổi hành vi, sẽ xin phép trước theo `AGENTS.md`.

## 6. Câu hỏi cần chốt

1. Bài tập lớn có cần thể hiện **cả 2 gói** (Cá nhân / Doanh nghiệp) trên UI không, hay tập trung Gói Cá nhân?
2. Các tính năng mô phỏng (wakeword, TTS, chọn giọng): **ẩn hẳn** hay **hiện "Sắp có"**?
3. Onboarding/đăng nhập có nằm trong phạm vi chấm điểm không?

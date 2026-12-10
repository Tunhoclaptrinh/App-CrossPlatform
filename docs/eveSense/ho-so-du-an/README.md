# Hồ sơ dự án EveSense

**Điểm vào chính cho tài liệu, báo cáo, biểu đồ và tài nguyên của app.**
Thư mục này thuộc repo mobile, dùng được khi chỉ clone app; không cần xưởng BA-Exam.

- [Xem bộ biểu đồ](tai-nguyen/preview-bieu-do-2026-11-04/index.html)
- [Nguồn chỉnh sửa được và PNG/SVG/PDF](bieu-do/2026-11-04/README.md)
- [Tài liệu và form BA](tai-lieu/README.md)
- [Báo cáo và ảnh preview](bao-cao/README.md)
- [Tài nguyên trình bày và nguồn tham khảo](tai-nguyen/README.md)

## Phát triển ứng dụng — 05/11/2026

- [AI trên thiết bị: kiểm tra RAM/disk và cảnh báo máy yếu](bao-cao/on-device-ai-2026-11-05/README.md) — chưa cài runtime LLM, có proposal riêng.

- [Kho hội thoại/minh chứng Local + Drive: triển khai và kiểm chứng](tai-lieu/kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md) — 4 mẫu opt-in, lưu bền ảnh/TXT/hội thoại; 24 suites / 255 tests.
- [Bảo vệ bản nháp khi đóng chat](bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md) — giữ chữ/ảnh/tệp, xác nhận bỏ; lint/tsc sạch, 22 suites / 221 tests pass.
- [Đợt tham khảo Telegram/Locket: ảnh lớn và sửa bản nháp](bao-cao/ui-telegram-locket-2026-11-04/README.md) — Android và giữ dữ liệu đã kiểm chứng; lint/tsc sạch, 22 suites / 217 tests pass; kèm 8 ảnh thật.
- [UI thân thiện hơn: Tác vụ và Hoạt động](bao-cao/ui-than-thien-2026-11-04/README.md) — Android Light/Dark/chữ lớn và chat với bàn phím đã rà; 22 suites / 212 tests pass.
- [Nhật ký gửi: tìm kiếm, lọc trạng thái và chi tiết biên nhận](bao-cao/ui-nhat-ky-2026-11-04/README.md) — Android đã rà; lint/tsc sạch, 22 suites / 210 tests pass; cấu hình và nhật ký cũ giữ nguyên.

## Đợt chi tiết mới nhất — 04/11/2026

- [5 view nghiệp vụ chi tiết: resolver, chi tiêu, đồ đạc, lịch hẹn, sự cố](bieu-do/2026-11-04-chi-tiet/README.md)
- [Gallery mới](tai-nguyen/preview-2026-11-04-chi-tiet/index.html) · [Ảnh chụp thật](bao-cao/ba-2026-11-04-chi-tiet/preview/overview.png)
- [Findings từ 34 probe filter local](bao-cao/ba-2026-11-04-chi-tiet/FINDINGS.md)
- [Đề xuất cho 8 câu hỏi nghiệp vụ](tai-lieu/ba-2026-11-04-chi-tiet/DECISIONS.md)
- [Ma trận UAT và chuẩn bị pilot độc lập](tai-lieu/ba-2026-11-04-chi-tiet/README.md)

Hiện có tổng **8 view, 16 nguồn .drawio thường/màu**, cùng PNG/SVG/PDF. Đợt mới
phân biệt resolver AS-IS và nhánh blueprint mẫu chưa deploy. 4 phản ví dụ filter
được ghi thành findings; chưa vá runtime/blueprint, chưa UAT đích hoặc chạy model eval.

```text
ho-so-du-an/
├── README.md
├── PROVENANCE.json          # nguồn snapshot và hash các file đã chuyển
├── tai-lieu/                # chỉ mục charter/BRD/SRS; hồ sơ và form BA
├── bao-cao/                 # báo cáo kiểm chứng, review và ảnh chụp
├── bieu-do/                 # .drawio + PNG/SVG/PDF theo ngày/đợt
└── tai-nguyen/              # preview HTML/CSS, ảnh minh họa và tham khảo
```

## Quy ước lưu tiếp

Đặt đầu ra **riêng của EveSense** vào đây và cập nhật README của nhóm tương ứng.
Mỗi đợt dùng `YYYY-MM-DD` hoặc mã phiên bản; giữ bản người dùng đã sửa, tạo đợt mới
khi cần thay baseline. Biểu đồ có nguồn chỉnh sửa, ảnh xuất, giải thích, nguồn/giả
định và trạng thái review. Form/reports ghi rõ ai kiểm tra, cái gì đã chạy và phần
còn thiếu; không biến draft thành owner approval hay điểm eval.

Các tài liệu cũ vẫn ở đường dẫn hiện có và được nối từ chỉ mục; nội dung gốc là
nguồn duy nhất để cập nhật, tránh hai bản SRS/BRD cạnh tranh. Bộ BA 04/11 là snapshot
theo code commit `e883c989…`, **chưa owner duyệt, chưa UAT hoặc benchmark nhiều model**.

Mã nguồn skill, scripts phát triển, vendor, bài tập và tài liệu chuẩn có giấy phép
riêng thuộc xưởng BA-Exam, không lưu vào hồ sơ app. Credentials, webhook cá nhân,
database, ghi âm thật và backup cấu hình không được đưa vào Git. Tài nguyên chạy
trong app tiếp tục đặt ở `src/assets/`; thư mục này phục vụ tài liệu dự án.

- [Kho workflow mở rộng và trạng thái model native — 05/11/2026](bao-cao/workflow-catalog-2026-11-05/README.md) — metadata/API, Android QA; native deferred.

- [Native runtime được duyệt: bridge thật và chặn tải/chạy trên máy yếu](tai-lieu/native-runtime-2026-11-05/README.md) — module integration, chưa có model.

- [Hoạt động gần đây gọn và đồng bộ —05/11/2026](bao-cao/ui-activity-refinement-2026-11-05/README.md) — nhóm ngày, tìm kiếm on-demand, Light/Dark/chữ lớn; dữ liệu giữ nguyên.

- [Kho hội thoại & minh chứng gọn và rõ — 05/11/2026](bao-cao/ui-archive-refinement-2026-11-05/README.md) — tìm metadata, preview, Share/xóa, Android QA và giữ dữ liệu.

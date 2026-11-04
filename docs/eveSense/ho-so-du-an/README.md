# Hồ sơ dự án EveSense

**Điểm vào chính cho tài liệu, báo cáo, biểu đồ và tài nguyên của app.**
Thư mục này thuộc repo mobile, dùng được khi chỉ clone app; không cần xưởng BA-Exam.

- [Xem bộ biểu đồ](tai-nguyen/preview-bieu-do-2026-11-04/index.html)
- [Nguồn chỉnh sửa được và PNG/SVG/PDF](bieu-do/2026-11-04/README.md)
- [Tài liệu và form BA](tai-lieu/README.md)
- [Báo cáo và ảnh preview](bao-cao/README.md)
- [Tài nguyên trình bày và nguồn tham khảo](tai-nguyen/README.md)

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

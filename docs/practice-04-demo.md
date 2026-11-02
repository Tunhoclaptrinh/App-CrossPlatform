# Kịch bản video 3–5 phút — Thực hành 4

Chuẩn bị APK release có bundle JS theo README; không dùng app debug phụ thuộc Metro cho bài thử khởi động lại khi máy bay. Chạy `pnpm api` trên máy, kiểm tra BASE_URL. Dùng dữ liệu thực hành, sao lưu dữ liệu cá nhân trước khi xóa cache/dữ liệu để quay bước 1. Ngày hạn nộp chọn tương lai so với ngày quay.

| Thời lượng | Thao tác | Lời dẫn / chứng cứ |
| --- | --- | --- |
| 0:00–0:30 | Mở app chưa có cache khi API chưa chạy; nhấn retry sau khi bật server | “Không dựng dữ liệu mẫu thay cho API lỗi; có thông báo và thử lại.” |
| 0:30–1:00 | Qua 5 tab, mở chi tiết môn, hiển thị API request trên terminal | “Năm tab có stack riêng; chi tiết nhận ID, dữ liệu lấy từ REST API.” |
| 1:00–1:30 | Tải đủ dữ liệu, bật máy bay, đóng hẳn/mở app | “Cache tồn tại sau khi khởi động lại; banner offline và savedAt rõ ràng.” |
| 1:30–2:20 | Đổi trạng thái 2 bài, thêm 1 bài tên và hạn tương lai | “Ba thao tác được lưu vào outbox, mỗi mục có nhãn chưa đồng bộ.” |
| 2:20–2:50 | Tắt máy bay; không nhấn đồng bộ thủ công | “Worker tự gửi FIFO; hiện Đã đồng bộ 3 thay đổi. db.json có trạng thái và bài mới.” |
| 2:50–3:30 | Offline sửa hồ sơ; sửa students[0] trên server và updatedAt mới hơn; reconnect | “Bản server mới hơn được ưu tiên, có thông báo xung đột.” |
| 3:30–4:00 | Tìm môn không tồn tại; bộ lọc kết quả; kéo làm mới | “Empty state, lọc học kỳ, GPA theo tín chỉ, refresh hoạt động.” |
| 4:00–4:20 | Mở tài liệu giải trình/README và kết quả test | “Giữ RN CLI/TypeScript của base; các khác biệt với Expo/JS đã công khai.” |

Ví dụ tạo xung đột trong **bản sao db thực hành**: sau khi sửa hồ sơ offline, đổi `students[0].fullName` trên server và đặt `students[0].updatedAt = new Date(Date.now() + 60_000).toISOString()`. Đợi json-server đọc file, rồi reconnect. Không để timestamp tương lai trong dữ liệu dùng thường ngày sau demo.

Kịch bản 7 kiểm tra bắt buộc được nhóm trong video: (1) API lỗi/retry khi chưa cache; (2) cache/offline/restart; (3) 2 cập nhật+1 thêm offline; (4) reconnect tự đồng bộ; (5) xung đột hồ sơ; (6) empty tìm kiếm/lọc; (7) pull-to-refresh.

Đây là kịch bản quay, **không phải tuyên bố video đã được quay/nộp**. Xem biên bản kiểm chứng để phân biệt thao tác đã chạy trên emulator với kiểm thử tự động.

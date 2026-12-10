# Ảnh kiểm chứng UI ảnh/bản nháp — 04/11/2026

Chụp EveSense đang chạy trên Android AVD, 720 × 1600; không phải mockup. Không
chép artwork của Telegram/Locket. [Báo cáo, nguồn tham khảo và kết quả](../../bao-cao/ui-telegram-locket-2026-11-04/README.md).

| Ảnh | Nội dung / cấu hình |
| --- | --- |
| [01](01-home-light.png) | Home Light, đầu trang; system font 0.85 / density 272 |
| [02](02-actions-dark.png) | Home Dark cuộn tới nút thu nhận và Hoạt động gần đây |
| [03](03-home-large.png) | Home Light 360dp / system font 1.3, chữ nút xuống dòng |
| [04](04-chat-edit.png) | Sửa lời nhắn với bàn phím; bản nháp cũ và ô sửa tách rõ |
| [05](05-delete-confirmation.png) | Xác nhận xóa một lời nhắn trong Dark |
| [06](06-photo-viewer.png) | Toàn ảnh JPEG từ camera AVD emulated, nút chụp lại/đổi ảnh |
| [07](07-after-delete.png) | Đã xóa lời nhắn chọn; ảnh và composer vẫn còn |
| [08](08-retake-cancel.png) | Trở lại bản nháp sau hủy native camera/photo picker |

App font `small`, control/header `sm`, VI. Các ảnh ngoài 03 dùng system font
0.85 và density 272. Đã trả Light/cấu hình gốc và kiểm tra hash storage trước/sau.
Ảnh 04–05/08 được chụp ở các bước QA khác nhau; thời gian/thứ tự file không phải
một chuỗi giao dịch đã gửi. Các lời nhắn là dữ liệu thử cục bộ; không gửi Make.

![Home Light](01-home-light.png)

![Xem toàn ảnh](06-photo-viewer.png)

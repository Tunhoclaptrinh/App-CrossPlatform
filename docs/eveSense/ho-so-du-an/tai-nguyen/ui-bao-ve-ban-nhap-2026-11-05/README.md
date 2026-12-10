# Ảnh bảo vệ bản nháp — 05/11/2026

Ảnh chụp app chạy trên `emulator-5554`, không phải mockup. 720 × 1600; app font
small, control/header sm, VI. Không gửi/ping Make. [Báo cáo và hướng dẫn](../../bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md).

| Ảnh | Cấu hình và ý nghĩa |
| --- | --- |
| [01 — Đóng draft](01-close-light.png) | Light, system font 0.85/density 272; lời nhắn và composer vẫn còn, nút giữ/bỏ rõ ràng |
| [02 — Chỉ có tệp](02-file-only.png) | TXT từ native document picker; chưa gõ chữ vẫn hỏi trước khi bỏ |
| [03 — Giữ tệp](03-file-kept.png) | Tiếp tục sửa trả lại cùng tệp, không gửi hoặc bỏ draft |
| [04 — Dark/chữ lớn](04-dark-large.png) | 360dp, system font 1.3/density 320; notice và hai nút đọc được, composer/micro vẫn hiện |

TXT là fixture QA tự tạo; chỉ fixture này được chọn và xóa khỏi Downloads sau
khi bỏ draft. Không lưu ảnh danh sách file riêng trong picker hoặc DB/credentials
trong bộ ảnh này. Cấu hình hệ thống được trả về sau QA.

![Xác nhận bỏ bản nháp Light](01-close-light.png)

![Dark ở chữ lớn](04-dark-large.png)

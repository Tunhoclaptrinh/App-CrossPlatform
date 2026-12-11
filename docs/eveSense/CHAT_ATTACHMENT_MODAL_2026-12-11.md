# Modal thêm nội dung trong chat — 11/12/2026

Nút ＋ mở modal giữa màn hình với ba ô Chụp ảnh/Ảnh/Tệp và các dòng Giọng nói, Quét chữ từ ảnh, Vị trí hiện tại, Dùng mẫu, Khác. Các lớp Giọng nói, Dùng mẫu và Khác giữ toàn bộ hành động cũ. Khi có nội dung, Khác đổi thành “Tùy chọn cho bản này”. Các điều kiện `hasCaptureTools()`, `onHandsFree`, disabled và mọi testID cũ được giữ nguyên.

`chat/Panel` có `centered` cho Attach/Send/Options/Field; History và Photo editor giữ full-screen. Khung cách mép 20 dp, bo 28 dp, cao tối đa 85%, có vùng cuộn, nút header tối thiểu 44 dp, nền mờ theo mô tả. Màu ô lấy từ theme; chữ mới có vi/en. State lớp Attach nằm tại `MultimodalDialogueSheet`: Back Android từ lớp con về chính, từ chính đóng; mở lại luôn về chính. Chạm nền/nút đóng đóng menu, giữ bản nháp.

## Kiểm định

- `npx tsc --noEmit`: PASS, 0 lỗi.
- `npm run lint`: PASS, 0 lỗi/cảnh báo ESLint.
- `npm test -- --maxWorkers=2`: PASS, **64 suites / 536 tests** trên cây làm việc tại thời điểm kiểm tra. Có cảnh báo React `act(...)` từ `settings-subscreens.test.tsx` không liên quan đến thay đổi modal. npm cũng báo các khóa cấu hình pnpm trong `.npmrc`; không phải cảnh báo ESLint.
- Test mới kiểm tra Back Android qua ba lớp, điều kiện hiển thị capture tools/rảnh tay, disabled, đủ `SLASH_COMMANDS`, chip loại ghi chép và tùy chọn khi có nội dung, đóng qua nền và giữ nội dung soạn. Test điều hướng cũ chỉ thêm bước mở lớp con, giữ các assertion.
- `git diff --check`: PASS.
- Chạy thêm `pnpm run workspace:test`: FAIL tại fixture setup workspace, thiếu `.env.local.example` trong bản clone tạm (`ENOENT`). Không sửa tooling/Git config ngoài phạm vi modal.

## Máy ảo và ảnh

Đã mở app debug bằng Metro hiện có trên `emulator-5554`, màn hình 720×1600, density override 272, Android font scale 0.85. Chế độ ban đầu: Sáng, rose, Liquid, header nổi, bo Viên thuốc; cỡ nút Vừa. Khi tiếp tục sau lúc người dùng xác nhận máy ảo rảnh, app đã ở chế độ Tối; đã chụp lớp chính rồi khôi phục Sáng qua giao diện. Không đổi accent, cỡ nút/chữ, header hay mật độ màn hình. Bản nháp đang mở được lưu bằng nút Lưu nháp và mở lại bằng Tiếp tục, giữ nguyên nội dung và số tiền; không gửi dữ liệu.

Ảnh gốc nằm tại workspace **`.local/chat-modal-2026-12-11/`**, đã được Git ignore vì nền chat chứa dữ liệu có sẵn:

- `main-light.png`: lớp chính sáng.
- `main-dark.png`: lớp chính tối khi có nội dung, dòng “Tùy chọn cho bản này”.
- `voice-light.png`: Giọng nói, đã chụp lại với nhãn “Nói thành chữ”.
- `templates-light.png`: Dùng mẫu.
- `other-light.png`: Khác khi chưa có nội dung.
- `back-to-main-light.png`: Android Back từ Giọng nói về lớp chính.
- `restored-appearance-light.png`, `restored-draft-light.png`: xác nhận đã về Sáng và mở lại bản nháp.
- `tsc.log`, `lint.log`, `tests.log`, `workspace-tests.log`: đầu ra kiểm định.

Đã quan sát bố cục thực tế và thử Back Android, nút quay lại header. Đã chụp đủ bốn lớp sáng và lớp chính tối. Chưa kiểm runtime iOS, mọi accent palette/font scale, vùng cuộn khi màn hình nhỏ, hoặc thao tác native camera/mic/OCR/vị trí trong lượt này. Không gửi Cloud/Make.

## Phạm vi và dữ liệu đang sửa

Không sửa Core/Base, dependencies, native hay store. Giữ thay đổi chưa commit có sẵn. Trong lúc kiểm tra có thay đổi đồng thời ở DraftCard, test, bản dịch và màn chat; chúng được giữ nguyên, không được tính là phần triển khai modal của lượt này. Không commit, push, reset, checkout hay stage.

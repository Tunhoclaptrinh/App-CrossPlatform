# Bảo vệ bản nháp khi đóng chat — 05/11/2026

Baseline app: `7291712`; workspace: `a73a5ba`. Bổ sung sau
[đợt UI ảnh và sửa/xóa lời nhắn](../ui-telegram-locket-2026-11-04/README.md).
Trạng thái: đã triển khai, quality gates và Android QA đạt; commit local.

## Vấn đề và hành vi mới

Trước đây, Đóng/Hủy/Back có thể đóng chat và bỏ nội dung chưa gửi ngay. Nay nếu
có lời nhắn, chữ đang gõ/sửa, ảnh, tệp, Data URI chưa nhập xong hoặc phiên capture
đang mở, chat hỏi **Bỏ bản nháp chưa gửi?**:

- **Tiếp tục sửa** giữ toàn bộ state hiện tại, kể cả đoạn đang gõ được giữ riêng
  khi sửa lời nhắn khác. Không tạo queue item hoặc gọi mạng.
- **Bỏ bản nháp** mới đóng chat, gọi cleanup capture/tệp cache hiện có. Bản gốc
  của tệp người dùng chọn và dữ liệu đã gửi không bị xóa.
- Back khi notice mở hủy lựa chọn bỏ. Nếu đang xem toàn ảnh, Back đóng viewer
  trước rồi mới quay lại notice. Không đóng draft trong các bước này.
- Bản nháp trống/whitespace hoặc biên nhận đã gửi/lưu thành công đóng ngay.
  HTTP accepted vẫn là chưa xác nhận hoàn tất nghiệp vụ tại đích.

Notice ở chân **modal hiện có**, không mở dialog chồng lên recorder. Composer,
nút micro/sóng âm và trạng thái capture vẫn hiện; nút dừng thu tiếp tục dùng
được khi đang ghi âm. Trong lúc hỏi bỏ, không có nút gửi; hai nút chân modal là
giữ/bỏ. Bỏ khi đang chờ quyền micro cũng hủy quyền sở hữu phiên, tránh thu sau
khi draft đã đóng. Phiên đang chuẩn bị vẫn tuân theo guard native hiện có.

Đây là bảo vệ **khi đóng chat**, chưa phải lưu nháp qua app bị tắt/restart. Nếu
chọn bỏ hoặc ứng dụng bị kết thúc, không hứa khôi phục state cục bộ.

## Phạm vi mã và thiết kế

- Chỉ thêm state/guard/notice tại `EveSenseHome/MultimodalDialogueSheet`.
- Styles đồng hành dùng token warning, typography, spacing và pill button;
  danger button dùng màu chữ tương phản do Base tính sẵn. Nhãn VI/EN.
- Không sửa common, store, constants, navigation, Android/iOS, dependency,
  lockfile, media service hoặc server. Không có storage listener mới.
- Không tự dừng/đọc file audio khi mới hỏi bỏ; người dùng còn quyền giữ hoặc
  dừng phiên. Chỉ lựa chọn bỏ rõ ràng mới gọi onClose/cleanup đã có.

## Kiểm thử tự động

Tại `app/`:

```bash
pnpm run lint --max-warnings=0
pnpm exec tsc --noEmit
pnpm test --runInBand
```

**0 lỗi/cảnh báo lint; 0 lỗi TypeScript; 22/22 suites — 221/221 tests pass.**
Tại workspace: `pnpm run workspace:test` — **17/17 pass**.

Bốn test tích hợp mới trong `evesense-navigation.test.tsx`:

1. Giữ draft đang sửa, phục hồi composer cũ, giữ ảnh/base64 và thứ tự payload;
   xem ảnh/Back không bỏ notice; biên nhận lưu thành công đóng ngay.
2. Back hủy notice, draft trống đóng ngay, bỏ rõ ràng mới reset lượt mới.
3. Draft chỉ có tệp cần đồng ý bỏ; giữ không cleanup, bỏ cleanup đúng owned path.
4. Data URI chưa hoàn tất vẫn được bảo vệ trước khi chấp nhận bytes.

Test recorder và permission pending được cập nhật theo luồng đồng ý bỏ: recorder
chưa bị dừng khi chỉ hỏi, nút dừng vẫn enabled; sau đồng ý mới dispose. Các test
này dùng port/queue giả lập và không chứng minh thu tiếng người thật.

## Bấm thử Android và ảnh minh chứng

`emulator-5554`, `com.reactnative`, ảnh gốc 720 × 1600. Đã xác minh:

| Tình huống | Kết quả |
| --- | --- |
| Lời nhắn + composer, bấm Đóng | [Notice có đủ giữ/bỏ](../../tai-nguyen/ui-bao-ve-ban-nhap-2026-11-05/01-close-light.png); cả hai phần nội dung vẫn còn |
| Tiếp tục sửa; mở notice rồi Back | Trả về đúng nội dung, chat vẫn mở |
| Đồng ý bỏ rồi mở chat trống | Lượt cũ được bỏ rõ ràng; draft trống đóng ngay |
| Native document picker | Chọn TXT fixture riêng trong Downloads; [chỉ có tệp vẫn hỏi bỏ](../../tai-nguyen/ui-bao-ve-ban-nhap-2026-11-05/02-file-only.png); [giữ vẫn còn đúng tên tệp](../../tai-nguyen/ui-bao-ve-ban-nhap-2026-11-05/03-file-kept.png) |
| Dark/chữ lớn | [360dp/system font 1.3](../../tai-nguyen/ui-bao-ve-ban-nhap-2026-11-05/04-dark-large.png): notice/nút xuống dòng hợp lý, composer và micro vẫn hiện; giữ trả đúng nội dung |

[Bộ ảnh kiểm chứng](../../tai-nguyen/ui-bao-ve-ban-nhap-2026-11-05/README.md).
TXT là dữ liệu QA tự tạo, chưa gửi đi; đã xóa đúng fixture trong Downloads sau
khi chọn bỏ. Không chụp danh sách tài liệu riêng trong system picker.

## Bảo toàn dữ liệu

Snapshot trước/sau QA lưu local trong thư mục backup được ignore, quyền riêng tư;
không đưa DB hoặc credentials vào Git. SQLite `quick_check` đạt; hash **toàn bộ
2 key/value AsyncStorage khớp** sau QA. Kết nối Make, lịch sử và cấu hình giữ
nguyên. Đã trả Light/VI/font small/control sm/header sm, system font 0.85, density
272 (physical 320). Bản nháp QA đã được bỏ rõ ràng, app còn chạy ở Home.
Không gửi/ping Make, clear data, uninstall hoặc cài lại APK.

## Việc tiếp theo

| Ưu tiên | Công việc | Điều kiện / bằng chứng cần có |
| --- | --- | --- |
| 1 | Xác minh STT tiếng Việt thật | Android thật hoặc engine/model vi-VN sẵn sàng; câu nói thật, transcript thực tế, từ chối quyền/ngoại tuyến |
| 2 | UAT workflow nghiệp vụ Make | Tài khoản/scenario đã cấu hình; payload thử có eventId, biên nhận tương quan và dữ liệu tại Sheets/Calendar/Drive/Slack; tránh gửi trùng |
| 3 | Rà iOS và TalkBack/VoiceOver | macOS/Xcode và thiết bị/AVD trợ năng; bàn phím, focus, picker, recorder, Back/escape |
| 4 | Lưu nháp qua restart; zoom ảnh | Thiết kế vòng đời/dọn tệp, bảo vệ nội dung nhạy cảm và duyệt phạm vi store nếu cần; viewer zoom cần gesture/layout tests |

Các mục này chưa được thực hiện trong đợt guard. Không suy diễn 221 tests thành
STT/Cloud hoặc app trên mọi thiết bị đã hoàn tất. Giới hạn native trước đó ở
[báo cáo native](../../../NATIVE_MEDIA_VERIFICATION_2026-11-04.md) vẫn áp dụng.

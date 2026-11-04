# Kiểm chứng kho hội thoại và minh chứng — 05/11/2026

Phạm vi: triển khai theo phê duyệt bốn file Core/protocol, thêm bốn preset và kho
Local + Drive. Không đổi common/navigation/native/dependencies; không gửi hook
Make người dùng, không reset/cài lại app. [Cách dùng và kiến trúc](../../tai-lieu/kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md).

## Android thực tế

Thiết bị `emulator-5554`, APK đang cài `com.reactnative`, Metro hiện hữu. Camera
AVD là cảnh tổng hợp; đây không phải kiểm chứng hóa đơn OCR hoặc ảnh thực tế.
Dữ liệu QA được tạo mới, tách khỏi cấu hình/kết nối/nhật ký người dùng.

| Thử nghiệm | Kết quả |
| --- | --- |
| Thư viện / editor | Bảy mẫu, bốn mẫu mới; archive mặc định OFF, bật và chọn Cả hai được lưu bền |
| Yêu cầu review | Preset mới luôn yêu cầu xem lại, hint không còn nhắc nhầm lịch hẹn |
| Nội dung | Một lời nhắn đã thêm + composer chưa bấm thêm được lưu thành hai message đúng thứ tự |
| Camera | Chụp bằng camera native, nhận JPEG 23.651 bytes và lưu vào private archive |
| Document picker | Chọn TXT QA 123 bytes, đọc UTF-8 đúng cả tiếng Việt |
| Local route + Both | Lưu hồ sơ không gọi Cloud; index cloud_pending, attempted=false, gallery ghi rõ local đã lưu / Drive chờ |
| Persistence | Force-stop/start app, mở lại gallery đọc cả hai message, ảnh và TXT |
| Bytes | SHA-256 và kích thước của cả hai file trước/sau restart khớp; TXT so byte với nguồn |
| Light / Dark | Nhãn/nút/trạng thái/preview hiển thị, đủ tương phản qua rà trực quan |
| 360dp / chữ lớn | Density320 trên màn720px, font_scale1.3; title và eventId xuống dòng, nút vẫn truy cập được |
| Xóa | Xác nhận Xóa bản local bằng UI, index về0, session folder QA không còn |
| Giữ dữ liệu | Tất cả field store cũ và key AsyncStorage khác khớp backup trước migration |
| Cleanup | Xóa riêng task QA, archive QA và TXT Downloads QA; giữ file người dùng và dữ liệu cũ |

Đã trả theme Light, VI, font small/control sm/header sm; system font_scale0.85,
density272 (physical320). Sau cleanup, khác biệt dự kiến chỉ là persist version2
và index kho mới rỗng. Backup DB/WAL quyền riêng tư nằm local ignored, không có
trong Git. Hash/cấu hình được so bằng script chỉ đọc; không ghi đè DB để restore.

Ảnh giao diện và bằng chứng byte:
[7 ảnh chụp trực tiếp](../../tai-nguyen/kho-minh-chung-2026-11-05/README.md) ·
[SHA/size sau restart](../../tai-nguyen/kho-minh-chung-2026-11-05/native-proof.json).
Không dùng ảnh keyboard có clipboard hoặc ảnh đang ở splash làm minh chứng.

## Kiểm thử tự động

- Lint với max-warnings0, TypeScript noEmit: sạch.
- App: **24 suites / 255 tests**. Các test cũ vẫn giữ assertion.
- Workspace: **17/17**.
- Gateway: 06 validator18modules, 8 tests/8mutationcases; 05 validator22modules.

Tests mới kiểm transaction/rollback, quota/free space/orphan, SHA corruption,
UTF-8, migrate v0/v1, backup không chứa media/index, privacy flags, event/policy/
file receipts, timeout và chống resend, editor/gallery/lưu/xóa qua navigation.
Lượt Jest mặc định chạy song song khi máy ảo đổi cấu hình có hai test chạm timeout
5s. Quality gate cuối chạy `pnpm test --runInBand` khi Android đã ổn định; không
nới timeout, bỏ assertion hoặc đổi test để che lỗi. Lệnh `pnpm test -- --runInBand`
không dùng ở đây vì pnpm hiện tại truyền dấu `--` thành pattern cho Jest.

```bash
cd app
pnpm run lint --max-warnings=0
pnpm exec tsc --noEmit
pnpm test --runInBand
# tại workspace
pnpm run workspace:test
# tại server/deploy/make
PYTHONDONTWRITEBYTECODE=1 python3 validate_evidence_router.py
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_evidence_router.py
PYTHONDONTWRITEBYTECODE=1 python3 validate_universal_router.py
```

## Giới hạn và bước tiếp

Cloud chưa được import/deploy/UAT với Google. Blueprint06 là mẫu hóa đơn một
ảnh + request snapshot + Sheets links. Nó từ chối extra files/policy khác;
guide07 mô tả cách cấu hình ba policy còn lại. Cần kết nối, folder/sheet thật,
ledger chống trùng và xử lý timeout/receipt bất đồng bộ trước production.
Không lấy HTTP200 hoặc fixtures SUCCESS làm bằng chứng lưu Google.

Không có worker tự sync hoặc query receipt trong đợt này. Gallery preview ảnh/
TXT/CSV; PDF/audio giữ raw nhưng chưa có trình preview/phát lại trong gallery.
Video/direct upload, UAT iOS/điện thoại thật/STT tiếng nói và xác nhận quy trình
Drive/Sheets thật là phần tiếp theo. Không ghi âm micro laptop trong QA này.
Commit app/Gateway trước, cập nhật gitlinks workspace sau; tất cả chỉ local,
không push nhánh BA master hoặc xưởng BA riêng.

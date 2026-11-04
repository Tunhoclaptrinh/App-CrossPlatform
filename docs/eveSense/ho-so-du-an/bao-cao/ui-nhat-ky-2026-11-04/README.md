# Nhật ký gửi — tính năng và giao diện, 04/11/2026

Trạng thái: hoàn thành phạm vi Nhật ký gửi, đã kiểm chứng Android và quality gates.

Phạm vi chỉ gồm component `EveSenseHome/components/DispatchHistoryPanel`, import
Home, chuỗi VI/EN và kiểm thử. Không đổi common components, store, navigation,
native, dependencies hoặc hợp đồng webhook.

## Hành vi mới

- Tìm không dấu theo tên tác vụ, nơi nhận, mã sự kiện, mã HTTP và nhãn trạng thái.
  Nhiều từ khóa kết hợp với bộ lọc đang chọn; mỗi từ đều phải khớp.
- Năm nhóm: tất cả; cần xem lại (review/error/unknown); chưa xác nhận
  (accepted/queued); hoàn tất (completed); trên máy (local).
- Mở chi tiết một biên nhận, đọc giải thích đúng trạng thái và chọn/sao chép mã
  sự kiện bằng menu văn bản của hệ điều hành. Không có thao tác gửi lại.
- Xem trước 3 lượt, tải thêm 10 lượt mỗi lần, thu gọn. Đọc lại chỉ đọc nhật ký
  trên máy; không gọi Cloud. Bộ lọc đếm trên toàn bộ nhật ký, trước từ khóa.
- Trạng thái tải, rỗng, không có kết quả và lỗi đọc có đường phục hồi.

## Kết quả kiểm chứng

| Kiểm tra | Kết quả |
| --- | --- |
| `pnpm run lint --max-warnings=0` | Pass, 0 lỗi/cảnh báo |
| `pnpm exec tsc --noEmit` | Pass, 0 lỗi |
| `pnpm test --runInBand` | Pass, 22 suites / 210 tests |
| Bộ lọc 7 trạng thái, tìm không dấu/NFD, nhiều từ khóa, HTTP/mã sự kiện | Jest pass |
| Mở/đóng một biên nhận, mã sự kiện selectable, không ghi/gửi lại | Jest pass |
| Phân trang 24 bản ghi, thu gọn, reset khi lọc | Jest pass |
| Lỗi đọc/đọc lại, callback sau unmount, rỗng, chuỗi English | Jest pass |
| Android: mở biên nhận accepted đã có | Pass; giải thích chưa xác nhận nghiệp vụ |
| Android: nhóm hoàn tất 0 → không kết quả → bỏ lọc | Pass; trở về 1/1 kết quả |
| Android: gõ `make`, bàn phím, xóa từ khóa | Pass; tìm đúng bản ghi cũ |
| Android: Light/Dark, màn 360dp/system font 1.3 | Đã quan sát và chụp ảnh; filter wrap, chi tiết cuộn được |
| Đóng/mở app, bảo toàn cấu hình và nhật ký | Hash của toàn bộ 2 key/value AsyncStorage trước/sau khớp |

Các ca phân trang, lỗi đọc và nhiều trạng thái dùng dữ liệu trong Jest, không
chèn bản ghi mẫu vào thiết bị. Android sử dụng đúng 1 lượt accepted đã tồn tại;
không gửi thêm task/ping lên Make. Chỉ đọc database ra backup riêng để đối chiếu,
không sửa database, không reinstall/reset app. Backup có secret chỉ nằm trong
`.evesense-backups/ui-history-2026-11-04/` đã ignore, không kèm báo cáo này.

Đã khôi phục đúng `themeMode=light`, `fontScale=small`, `globalControlSize=sm`,
`headerSize=sm`, `language=vi`, Android density272/system font0.85. Khi thử chữ
lớn chỉ đổi system font lên1.3 và density320 (720px/2 =360dp); preference cỡ chữ
small trong app được giữ nguyên.

Metro đã nhận SIGTERM trong phiên kiểm tra và được mở lại chạy nền với 2 worker;
không quy lỗi này cho app, không đổi native/dependencies hay xóa dữ liệu để sửa.

## Ảnh thật trên Android

- [Light: tìm kiếm và bộ lọc](../../tai-nguyen/ui-nhat-ky-2026-11-04/01-light.png)
- [Dark: chi tiết biên nhận](../../tai-nguyen/ui-nhat-ky-2026-11-04/02-dark.png)
- [Không có kết quả và bỏ lọc](../../tai-nguyen/ui-nhat-ky-2026-11-04/03-no-results.png)
- [Tìm kiếm với bàn phím](../../tai-nguyen/ui-nhat-ky-2026-11-04/04-keyboard.png)
- [Màn 360dp/chữ lớn: đọc mã sự kiện và cuộn hết nội dung](../../tai-nguyen/ui-nhat-ky-2026-11-04/05-large-text.png)
- [Light: chi tiết sau mở lại app](../../tai-nguyen/ui-nhat-ky-2026-11-04/06-light-details.png)

Ảnh ghi nhiều thời điểm trong cùng lượt rà. Viền Light được tăng từ `border` lên
`borderStrong` sau khi quan sát nền kính; hai ảnh Light cuối được chụp sau chỉnh.
Không có ảnh trước thay đổi đủ điều kiện đối chiếu, nên không trình bày bộ này
như phép đo before/after hoặc đánh giá thẩm mỹ của người dùng.

## Giới hạn và bước tiếp

iOS chưa chạy trong lượt này. Không kiểm chứng Make/Gemini xử lý tại đích hoặc
nâng trạng thái accepted thành completed từ giao diện. Nhật ký chỉ chứa metadata,
không khôi phục nội dung bản nháp, không có replay/polling Cloud. Runtime Android
của các trạng thái còn lại và danh sách 100 bản ghi chưa thử; hành vi đó được kiểm
tra bằng Jest với common components thật và storage/native mocks của test suite.
STT vi-VN, worker đồng bộ/chống trùng và mã hóa hàng đợi vẫn theo giới hạn native
đã ghi trong Handover; đợt này không thay đổi những phần đó.

# EveSense: ảnh và bản nháp chat — 04/11/2026

Baseline trước thay đổi: `72eeca5`. Đã triển khai và kiểm chứng Android cùng
quality gates; chưa thực hiện UAT trên iOS hoặc thiết bị vật lý.

## Tham khảo hiện tại

Đối chiếu nguồn công khai ngày 04/11/2026:

- [Telegram Android redesign, 09/02/2026](https://telegram.org/blog/crafting-android-design-and-more): điều hướng nhanh, bề mặt gọn, thao tác rõ. [Blog hiện tại](https://telegram.org/blog) và [bản cập nhật 25/08/2026](https://telegram.org/blog/welcome-messages-buttons-TG-13) được kiểm tra để phân biệt mốc thiết kế với bài mới nhất trên blog.
- [Locket trên App Store, do Locket Labs phát hành](https://apps.apple.com/us/app/locket-widget/id1600525061): ảnh là nội dung chính, thao tác chụp và xem ảnh trực tiếp.

Ứng dụng các nguyên tắc vào EveSense, giữ nhận diện/màu tùy chọn và luồng xác
nhận nghiệp vụ. Ảnh/video tham khảo tải vào `/tmp` để xem; tài nguyên versioned
trong đợt này là ảnh chụp EveSense. Không thêm account/social feed/widget mới.

## Phạm vi triển khai

1. Home có khung vuông tối, nội dung tương phản rõ và ba cách thu nhận có nhãn.
   Đây là màn mở camera native, không phải camera feed nhúng đang chạy.
2. Lời nhắn trong bản nháp có menu sửa/xóa. Hủy sửa giữ nguyên lời nhắn và đoạn
   đang gõ; lưu sửa đúng vị trí rồi phục hồi đoạn đang gõ. Xóa cần xác nhận.
3. Ảnh đính kèm có preview vuông, mở toàn ảnh trong trình xem riêng; nút chụp
   lại/đổi ảnh dùng picker đã tích hợp. Hủy chọn/chụp giữ ảnh cũ và toàn bộ note.

Chỉnh sửa chỉ tác động bản nháp hiện mở, không sửa/xóa lịch sử hoặc dữ liệu đã
gửi tại Make. Đang sửa thì chưa xác nhận gửi được; khi capture/audio bận, các
thao tác thay lời nhắn bị khóa. Bản nháp vẫn là state cục bộ, chưa lưu qua lần
đóng modal/khởi động app, không thêm storage protocol mới.

Trình xem ảnh nằm trong modal hiện có, Back đóng ảnh trước, nội dung chat phía
sau bị ẩn khỏi trợ năng/touch khi xem ảnh. Không thêm native module, dependency,
common component, navigation hoặc thay store.

## Cách sử dụng

- Bấm **Viết lời nhắn**, nhập rồi bấm mũi tên để thêm vào bản nháp. Chỉ nút
  **Xác nhận gửi** ở chân modal mới gửi tác vụ.
- Bấm dấu **…** cạnh lời nhắn hoặc giữ lời nhắn để mở sửa/xóa. Khi sửa, nút
  dấu tích lưu thay đổi; dấu X hủy sửa và trả lại đoạn đang gõ trước đó.
- Bấm ảnh để xem toàn ảnh. **Chụp lại** mở camera, **Đổi ảnh** mở Photos.
  Hủy trong camera/picker giữ ảnh cũ. Back/đóng viewer trở lại nội dung.
- Khi đang ghi âm/nhận dạng giọng nói/chọn ảnh, không mở viewer để che điều
  khiển thu âm. Sau khi gửi thành công, ảnh còn xem được nhưng không thay lại.

## Kết quả kiểm chứng

Chạy tại `app/` bằng pnpm:

```bash
pnpm run lint --max-warnings=0
pnpm exec tsc --noEmit
pnpm test --runInBand
```

**0 lỗi/cảnh báo lint, 0 lỗi TypeScript, 22/22 suites — 217/217 tests pass.**
Workspace: `pnpm run workspace:test` — **17/17 pass**. Không đổi dependency,
lockfile, native build, common component, navigation hoặc store.

Năm test tích hợp mới trong `evesense-navigation.test.tsx` bảo vệ thứ tự payload
khi sửa/hủy, xác nhận xóa, giữ bytes/note khi hủy chụp lại, viewer/back/lỗi ảnh,
khóa viewer/gửi khi recorder bận và reset khi mở bản nháp mới. Các test này dùng
native ports và queue giả lập; không phải bằng chứng Cloud hoặc micro vật lý.

Thử bấm trực tiếp trên `emulator-5554`, app `com.reactnative`, ảnh 720 × 1600:

| Tình huống | Kết quả / bằng chứng |
| --- | --- |
| Home Light/Dark; giữ nút bo tròn có nhãn | [Light](../../tai-nguyen/ui-telegram-locket-2026-11-04/01-home-light.png), [Dark tại vùng thao tác/hoạt động](../../tai-nguyen/ui-telegram-locket-2026-11-04/02-actions-dark.png) |
| Home 360dp, system font 1.3 | [Nhãn Viết lời nhắn xuống dòng, nút vẫn đọc được](../../tai-nguyen/ui-telegram-locket-2026-11-04/03-home-large.png); nội dung trang cuộn được |
| Sửa 65.000 → 75.000; hủy và lưu | [Banner sửa, nút gửi khóa và bàn phím](../../tai-nguyen/ui-telegram-locket-2026-11-04/04-chat-edit.png); hủy trả lời nhắn cũ, lưu đúng vị trí; cả hai trả đoạn đang gõ |
| Xóa bản nháp | [Xác nhận](../../tai-nguyen/ui-telegram-locket-2026-11-04/05-delete-confirmation.png); Giữ lại không xóa, [xóa chỉ bỏ lời nhắn chọn, giữ ảnh và composer](../../tai-nguyen/ui-telegram-locket-2026-11-04/07-after-delete.png) |
| Camera Shutter/Done và xem ảnh | Native camera trả JPEG; [viewer contain với hai nút gọn](../../tai-nguyen/ui-telegram-locket-2026-11-04/06-photo-viewer.png), không có điều khiển chat phía sau trong cây UI khi viewer mở |
| Back; hủy Chụp lại; hủy Đổi ảnh | Back đóng viewer trước; camera và Photo Picker mở thật; [ảnh cũ và đoạn đang gõ được giữ](../../tai-nguyen/ui-telegram-locket-2026-11-04/08-retake-cancel.png) |

Ảnh camera là cảnh **emulated của Android AVD**, không phải chụp bằng webcam
hoặc điện thoại thật. Không bấm gửi tác vụ/ping Make trong đợt này.

## Bảo toàn dữ liệu và bàn giao

Đã đọc snapshot AsyncStorage trước/sau vào thư mục backup local được ignore,
quyền riêng tư; SQLite `quick_check` đạt. Hash **toàn bộ 2 key/value khớp** sau
khi trả theme Light: kết nối Make, lịch sử và cấu hình không thay đổi. Giữ VI,
font `small`, control/header `sm`, system font `0.85`, density `272` (physical
`320`). Không clear data, uninstall hoặc cài lại APK. Không đưa snapshot/secret
vào hồ sơ Git.

Ảnh gốc EveSense và cấu hình từng ảnh nằm trong [bộ minh chứng](../../tai-nguyen/ui-telegram-locket-2026-11-04/README.md).
Đối chiếu [UI trước đợt này](../ui-than-thien-2026-11-04/README.md).

Giới hạn còn lại: viewer chưa có pinch zoom; Home chưa nhúng live camera; draft
chưa lưu qua đóng modal/restart; chưa rà iOS/TalkBack đầy đủ hoặc đo hiệu năng
trên điện thoại thật. Ghi âm/STT/Cloud không được xác nhận lại đầu cuối trong
đợt UI này; xem [báo cáo native](../../../NATIVE_MEDIA_VERIFICATION_2026-11-04.md).
Không suy diễn các gate/local checks thành chứng nhận mọi chức năng đã hoàn tất.

# Tác vụ dễ bắt đầu, hoạt động dễ đọc — 04/11/2026

Baseline: `fc2549d`. Đợt này đáp ứng phản hồi UI cần đẹp và thân thiện hơn.
Trạng thái: hoàn thành đợt UI, đã kiểm chứng Android và gates cuối.

## Thay đổi

- Trang Tác vụ dùng câu hỏi gần gũi, vùng ngắm gọn hơn và ba hành động có nhãn:
  Chụp ảnh, Ghi âm, Viết lời nhắn. Giữ nút pill/viền, đủ vùng chạm, gợi ý cử chỉ
  chuyển xuống dưới để ưu tiên thao tác chính. Không bỏ Auto/manual hoặc mode.
- Micro chỉ kích hoạt ở `onPress`, không kích hoạt ở `onPressOut` khi người dùng
  kéo ngón tay để cuộn. Viết lời nhắn focus ô nhập sau `Modal.onShow`.
  Modal tôn trọng vùng status bar (`statusBarTranslucent=false`), giữ cả header,
  ô nhập và footer trên bàn phím. Đây là prop cục bộ, không sửa native/Base.
- Nhật ký đổi nhãn thành Hoạt động gần đây. Tìm kiếm có nền riêng; bộ lọc cuộn
  ngang một hàng, toàn bộ 5 nhóm vẫn có thể chọn. Chỉ hiện số kết quả khi cần.
- Mỗi hoạt động có biểu tượng/màu trạng thái, tên, nơi nhận, giờ ngắn và badge.
  HTTP và giải thích/mã sự kiện ở Chi tiết. Hướng dẫn kỹ thuật dài vẫn có trong
  mục Về lịch sử hoạt động, mở được bằng nút có trạng thái trợ năng.
- Nhãn accepted là Đã tiếp nhận, khác Đã hoàn tất. Tìm kiếm vẫn nhận cả nhãn ngắn
  và nhãn giải thích cũ. Không thay đổi logic xác nhận nghiệp vụ hoặc gửi lại.

Chỉ sửa code trong EveSenseHome, i18n và test. Không sửa common components,
navigation, store, native hoặc dependencies. App dùng đúng cấu hình đã lưu.

## Xác minh

Lint/TypeScript sạch, **22 suites / 212 tests pass** trên bản cuối.
Hai kiểm thử mới bảo vệ hướng dẫn thu gọn và thao tác mic bị hủy; assertion HTTP
vẫn kiểm tra dữ liệu kỹ thuật đầy đủ khi mở Chi tiết. Các ca nhóm trạng thái,
tìm kiếm/phân trang/lỗi đọc/English được giữ nguyên với nhãn hiển thị mới.

Workspace: `pnpm run workspace:test` đạt **17/17**. Không thêm test chỉ để chụp
style; các ca mới kiểm tra disclosure, touch bị hủy và nguồn capture đúng.

| Android emulator | Kết quả |
| --- | --- |
| Chọn Viết lời nhắn | Modal mở đúng draft, bàn phím tự hiện |
| Header/ô nhập/Hủy/Gửi với bàn phím | Hiện đủ trong Light, Dark và màn360dp/font1.3 |
| Tên/badge/icon/Chi tiết hoạt động cũ | Hiển thị đúng accepted; HTTP không bị đổi thành completed |
| Bố cục Home và activity, Light/Dark | Đã chụp và rà với cỡ chữ nhỏ đang lưu |
| Màn360dp/system font1.3 | Nút Home xuống dòng khi cần, filter cuộn ngang, vùng chat cuộn |

Ở Dark/cỡ chữ gốc, tree UI ghi nhận nút Đóng y57–132, ô nhập y697–772,
Hủy/Gửi y904–978, nằm trên bàn phím y1035. Ở360dp/font1.3: Đóng y67–155,
ô nhập y554–642, Hủy/Gửi y848–936, bàn phím y1002. Đây là tọa độ pixel của
AVD720×1600, không phải kích thước dp hoặc kết luận cho mọi thiết bị.

Không gửi task/ping Make, không ghi âm thật hoặc tạo bản ghi lịch sử mẫu trong
lượt UI. Các kiểm thử native/dispatch trước đây vẫn có báo cáo riêng; đợt này
dùng APK hiện có với Metro, không rebuild/reinstall/reset ứng dụng.

## Ảnh trước/sau

- [Trước: Nhật ký gửi](../../tai-nguyen/ui-than-thien-2026-11-04/00-before.png)
- [Sau: Home sáng](../../tai-nguyen/ui-than-thien-2026-11-04/01-home-light.png) · [Hoạt động sáng](../../tai-nguyen/ui-than-thien-2026-11-04/02-activity-light.png)
- [Home tối](../../tai-nguyen/ui-than-thien-2026-11-04/03-home-dark.png) · [Hoạt động tối](../../tai-nguyen/ui-than-thien-2026-11-04/04-activity-dark.png)
- [Chat/bàn phím tối](../../tai-nguyen/ui-than-thien-2026-11-04/05-chat-keyboard-dark.png) · [Chat/bàn phím sáng](../../tai-nguyen/ui-than-thien-2026-11-04/09-chat-keyboard-light.png)
- [Home chữ lớn](../../tai-nguyen/ui-than-thien-2026-11-04/06-home-large.png) · [Hoạt động chữ lớn](../../tai-nguyen/ui-than-thien-2026-11-04/07-activity-large.png) · [Chat chữ lớn](../../tai-nguyen/ui-than-thien-2026-11-04/08-chat-large.png)

Ảnh trước/sau có vị trí cuộn và trạng thái mở Chi tiết khác nhau, không phải
phép đo hiệu suất hoặc bộ ảnh cùng viewport để chấm điểm. Đây là bằng chứng bố
cục/thao tác, không phải đánh giá thẩm mỹ đã có user phê duyệt.

## Bảo toàn dữ liệu và giới hạn

Đã trả Light, VI, font small/control sm/header sm; Android density272/font0.85.
Backup SQLite chỉ lưu riêng tại `.evesense-backups/ui-friendly-2026-11-04/` được
ignore, không đưa database, credentials hoặc dữ liệu chat vào Git. Xem phần đối
chiếu cuối lượt dưới đây.

Đối chiếu cuối: `PRAGMA quick_check=ok`; SHA-256 của toàn bộ 2 key/value
AsyncStorage trước/sau giống nhau. Không ghi trực tiếp database. Cấu hình Make,
nhật ký và mọi preference được giữ nguyên; system font0.85/density272 đã đọc
lại từ Android. Metro và app vẫn chạy sau khi đóng draft kiểm tra.

iOS/landscape chưa chạy. Các trạng thái ngoài accepted và phân trang dùng dữ
liệu Jest, chưa chạy100 bản ghi trên máy ảo. Với chữ lớn và bàn phím, vùng chat
còn ít chiều cao nhưng vẫn cuộn được; có thể đóng bàn phím để đọc toàn bộ.
Không tuyên bố đã chạy STT tiếng Việt, Make/Gemini hoặc benchmark thẩm mỹ từ
những ca UI này. Core/Base, store, navigation, native và dependencies giữ nguyên.

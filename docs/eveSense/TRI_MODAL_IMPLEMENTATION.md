# Tri-Modal Master Intent Router — Nhật ký triển khai

Ngày: 03/11/2026. Nhánh: `feat/evesense`.

## Phạm vi và tiến độ

- Đã triển khai và qua quality gates: Auto Detect trên Home, phân loại transcript cục bộ, ba chế độ định tuyến, payload ảnh/transcript và blueprint Make số 05.
- Phạm vi Core: chỉ bổ sung cấu hình `routingMode` cùng action, persist, validation và rollback trong `useAppStore.ts`, theo yêu cầu tiếp tục sau kế hoạch đã trình bày. Giữ nguyên component dùng chung, navigation, native và dependencies.
- Baseline đã kiểm tra: lint 0 lỗi/cảnh báo; TypeScript 0 lỗi; Jest 14 suites / 106 tests pass.

## Hợp đồng hành vi

- `hybrid_auto` mặc định: transcript có đúng một nhóm từ khóa rõ ràng được phân loại tại máy; ảnh im lặng/nội dung mơ hồ dùng `inferredIntent: auto` cho Cloud.
- `cloud_ai`: không gọi bộ phân loại cục bộ khi Auto; gửi dữ liệu tới webhook đã cấu hình.
- `edge_local`: không gửi mạng; lưu bản ghi cục bộ. Ảnh không có transcript chưa được nhận diện tại máy.
- Chọn profile thủ công là khóa ý định. Phản hồi nhận diện trong Auto không được biến thành khóa thủ công cho lượt sau.
- Điểm tin cậy regex là điểm heuristic, không phải xác suất đã được đo lường.
- Chỉ cấu hình chế độ được lưu trong global store; dữ liệu nhập giữ ở draft của màn hình.

## Phát hiện khi đối chiếu mã nguồn

Hộp thoại cũ dùng ảnh đính kèm và transcript mẫu; callback xác nhận chưa nhận draft. Dispatcher cũ chỉ gửi `hasImage` mà không gửi byte ảnh. Các phần này cần được nối bằng dữ liệu thực, không được hiển thị thông tin VAT/ngân sách/nhận diện giả như kết quả Gemini.

Camera, thư viện ảnh và speech-to-text native chưa được tích hợp trong dependencies hiện tại. Lượt này không tự ý thêm native/dependency: dùng ghi chú/transcript nhập hoặc đọc bằng bàn phím hệ điều hành và ảnh data URI thực. Ghi rõ giới hạn này trong UI và tài liệu; không tuyên bố đã có camera/STT hoạt động.

## Xác minh

Kết quả cuối lượt 03/11/2026:

| Kiểm tra | Kết quả |
| --- | --- |
| `cd app && npm run lint` | 0 lỗi, 0 cảnh báo |
| `cd app && npx tsc --noEmit` | 0 lỗi |
| `cd app && npm test -- --runInBand` | 15/15 suites, 134/134 tests PASS |
| Kiểm tra blueprint tĩnh | 22 ID module duy nhất, 4 nhánh ghi có filter, Ping riêng, nhánh REVIEW_REQUIRED, JSON mẫu hợp lệ |
| Hai bản blueprint/schema | Trùng byte giữa `deploy/make` và `server/deploy/make` |
| `git diff --check` | Sạch |

25 test router mới kiểm tra tiếng Việt/Anh, không dấu, phủ định/xung đột, manual override, Cloud bypass, Edge không mạng, ảnh bytes, ảnh im lặng, REVIEW_REQUIRED, lỗi mạng/lưu trữ, tuần tự hóa hàng đợi và migration/rollback chế độ. Ba test navigation mới kiểm tra Auto liên tiếp, khóa thủ công và Settings → Edge → lưu ghi chú đang nhập. 106 test cũ được giữ; test E2EE đổi fixture ảnh giả sang PNG thực và bổ sung assertion dữ liệu ảnh sau giải mã, không bỏ assertion.

Blueprint là mẫu cần gán webhook, credentials, schema và đích trong Make; chưa được chạy với tài khoản Make/Google/Slack thực. Script `python3 deploy/make/validate_universal_router.py` chỉ kiểm tra tĩnh, không chứng minh Make import/chạy thành công.

Chưa kiểm tra trực quan trên emulator: ADB không khởi động được trong sandbox; yêu cầu chạy ngoài sandbox bị automatic approval review từ chối thực thi vì token xác thực bị thu hồi. Lỗi tương tự chặn lượt đọc bổ sung tài liệu Google. Không phải đánh giá hành động nguy hiểm và không có thao tác ngoài sandbox nào được thực thi trong các lần bị chặn đó.

## Tiến độ phần giao diện và tích hợp

- Home giữ canvas, bốn profile thủ công, nút thu nhận, mic, chat, thử cử chỉ và cấu hình tác vụ đã lưu. Thêm Auto đầu tiên/mặc định; trạng thái suy luận độc lập với khóa thủ công. Hiệu ứng thay icon tôn trọng Reduce Motion. Các style mới nằm trong `styles.ts`, dùng token và màu sáng/tối.
- Header giữ nhãn `hubTitle` để bảo toàn trải nghiệm và kiểm thử đổi ngôn ngữ. Nhãn "Trực tiếp" cũ không còn được dùng để ám chỉ camera đang chạy; nút mở thư viện giữ nguyên.
- Hộp thoại nhận ghi chú đang nhập lẫn ghi chú đã thêm vào thread, có preview ảnh thực, kiểm tra JPEG/PNG và xác nhận đích nhận. Hết mô phỏng ảnh, transcript và lời khẳng định kiểm tra VAT/ngân sách. Micro hướng dẫn dictation của bàn phím; chưa có ghi âm native.
- Settings có ba lựa chọn radio, mô tả rõ dữ liệu đi đâu, trạng thái lưu/lỗi và lưu bền. Store cũ không có `routingMode` nhận mặc định Hybrid; giá trị lưu không hợp lệ báo lỗi hydration.
- Dispatcher gửi `eventId`, mode, intent, confidence, transcript và bytes ảnh vào webhook/Gateway hiện có; giữ fields tương thích cũ. Không tự điền pin/GPS không đo được. `REVIEW_REQUIRED` giữ draft cho người dùng chỉnh sửa thay vì báo hoàn tất.
- Edge luôn vào hàng đợi cục bộ, kể cả khi có kết nối Cloud. Hàng đợi tuần tự hóa ghi, giữ dữ liệu khi đọc lỗi và báo đầy ở 50 bản ghi, không cắt mất bản ghi cũ. Ba bản ghi gần nhất hiển thị tại Home. Chưa có worker tự đồng bộ hoặc màn hình quản trị toàn bộ hàng đợi.
- Hàng đợi hiện dùng AsyncStorage **chưa có mã hóa kho cục bộ**. Không gọi đó là vault mã hóa hoặc đồng bộ an toàn đã hoàn thành. Gateway vẫn dùng cơ chế crypto hiện có; lượt này không xác nhận hay nâng cấp thuật toán mật mã.
- Home hiện ưu tiên kết nối Make đầu tiên, sau đó kết nối remote đầu tiên; không tự chọn webhook theo nội dung ảnh. Doanh nghiệp có thể cấu hình Gateway/custom làm kết nối remote duy nhất. Bộ chọn kết nối trung tâm lưu bền và catalog nghiệp vụ doanh nghiệp động chưa thuộc lượt này.
- Kho mẫu có blueprint số 05 và đếm số workflow từ dữ liệu. File chuẩn ở `deploy/make/`, bản sao đồng bộ ở `server/deploy/make/`; có hướng dẫn cấu hình, schema ví dụ và script kiểm tra tĩnh.

## Khác biệt với bản đặc tả ban đầu

Blueprint dùng Flash model có thể cấu hình, mặc định `gemini-3.8-flash`, theo trang lifecycle của Google được đọc ngày 03/11/2026. Không bảo đảm `gemini-1.5-flash` của các mẫu cũ còn dùng được. Chi tiết nguồn và cấu hình trong `deploy/make/05_UNIVERSAL_ROUTER_SETUP.md`.

Mã mobile có event ID ổn định trong một lượt thu nhận và chặn gửi kép tại UI, nhưng **chưa bảo đảm exactly-once bên ngoài**. Make có thể tiếp tục xử lý sau timeout 12 giây của app; cần thêm Data Store/gateway ledger trước action thật. Không tự bật scenario hoặc gửi tới Sheets/Calendar/Slack của người dùng.

Các tỷ lệ chính xác và độ trễ mục tiêu trong tài liệu thiết kế chưa được benchmark bằng tập dữ liệu thực. Test regex xác nhận tình huống cụ thể, không chứng minh độ chính xác 98–99%.

## Rà giao diện bằng ảnh thực tế sau triển khai

Lượt tiếp theo đã build/cài/mở app thành công trên Android emulator, rà Light/Dark, modal với bàn phím ở 360dp/chữ 130%, sửa nền modal bị xuyên và các điểm căn chỉnh/độ rõ icon. Chi tiết, ảnh và giới hạn tại [UI_REVIEW_2026-11-03.md](UI_REVIEW_2026-11-03.md). Các ghi chú token/sandbox trước đó là lịch sử; lượt UI này đã truy cập emulator thành công. Gates vẫn 15 suites / 134 tests PASS, lint/tsc sạch.

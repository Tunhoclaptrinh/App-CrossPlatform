# Sao lưu cấu hình và nhật ký gửi — 03/11/2026

## Phạm vi

Sau checkpoint mobile `5f8f63c` / server `dcaade9f`, bổ sung hai luồng có thể dùng trong app: Settings → Sao lưu & khôi phục; Home → Nhật ký gửi. Không thêm package hoặc thay native/navigation/common components. Người dùng đã phê duyệt rõ ràng việc sửa riêng `useAppStore.ts` cho action restore có validation/rollback và persist ba tùy chọn giao diện còn thiếu.

## Sao lưu và khôi phục

- Định dạng JSON `evesense.configuration`, version 1, ngày xuất ISO; giới hạn 256 Ki ký tự, 50 kết nối, 200 tác vụ. Chỉ lấy allowlist cấu hình: connections/quickTasks/routing/language/appearance.
- Bản sao **chưa mã hóa**, chứa webhook URL, header token và khóa của connection. Trước Share sheet phải bật xác nhận dữ liệu riêng tư. Không dùng XOR của helper cũ để quảng bá bản sao là mã hóa an toàn. Không tự gửi bản sao tới server/webhook.
- Không bao gồm login/user/security settings, chat, transcript/ảnh, voice/gesture settings, hàng đợi offline hoặc nhật ký. Đây là backup cấu hình tác vụ/giao diện, không phải toàn bộ dữ liệu app. Không bao gồm font/density Android.
- Share sheet do hệ điều hành quản lý. Mở sheet hoặc nhận sharedAction chưa chứng minh đã lưu file lâu dài; người dùng cần lưu JSON vào nơi riêng. Có thể hủy mà không ghi lại dữ liệu riêng vào clipboard hoặc storage của app.
- Nhập bằng dán JSON; xem số kết nối/tác vụ, ngày xuất, kích thước giao diện và hostname đích, sau đó xác nhận thay cấu hình. Sửa nội dung sau preview buộc kiểm tra lại. Nội dung JSON không được persist và xóa khi đóng phần nhập hoặc rời Settings.
- Validation từ chối version lạ, dữ liệu hỏng/quá lớn, ID trùng, task tham chiếu connection không có, header xuống dòng, webhook không HTTP(S), khóa gateway bắt buộc bị thiếu. Store kiểm tra lại trước khi ghi; không tin preview từ UI. Không silently drop bản ghi hỏng.
- Restore chạy trong hàng đợi mutation hiện có của Zustand, cập nhật allowlist trong một lần persist. Lưu lỗi: rollback các trường cấu hình vừa thay; nếu storage tiếp tục lỗi, UI không báo khôi phục thành công. Không thay auth/session/chat/queue hoặc action functions. Không auto ping/run tác vụ sau import.
- Loại bỏ kết quả ping cũ khỏi backup để không báo kết nối còn tốt bằng trạng thái cũ. Các optional color/radius thiếu trong bản sao được đặt undefined khi restore để xóa override cũ.
- Sửa lỗi persist sẵn có: `globalContrast`, `globalShadow`, `globalControlVariant` trước đây chỉ ở RAM; giờ partialize cùng các lựa chọn hiển thị khác.

## Nhật ký gửi và ý nghĩa kết quả

- Gửi qua wrapper `dispatchTrackedTask` trên Home; gọi dispatcher đúng một lần. Sau phản hồi ghi tối đa 100 event gần nhất vào key riêng; cùng eventId cập nhật bản ghi hiện có. Đây là dữ liệu giao dịch cục bộ, không tạo store global/config mới.
- Chỉ lưu eventId, taskName cấu hình, destination name, ISO time, processingState, HTTP status. Không lưu nội dung AI/transcript/image/URL/headers/keys vào nhật ký này. Hàng đợi offline có chính sách khác, chưa mã hóa và không tự replay.
- HTTP 2xx với plain Accepted hoặc JSON không đủ thông tin: `accepted`, UI ghi **đích đã nhận, chưa xác nhận xử lý**. Vẫn hiển thị aiReply nếu scenario cũ có phản hồi, kèm rõ nhãn chưa xác nhận xử lý; không dùng nội dung AI làm bằng chứng hoàn tất.
- `SUCCESS`/`COMPLETED` với eventId khớp: `completed` — **đích báo đã xử lý**. Đây là lời xác nhận từ endpoint, chưa phải app tự kiểm chứng từng row/file bên Google.
- `REVIEW_REQUIRED`: cần bổ sung, giữ draft. `ERROR`/`FAILED` ngay cả HTTP 200: xử lý lỗi. eventId trả về khác: kết quả chưa xác định, không coi là hoàn tất.
- Ghi history lỗi sau khi HTTP thành công không đổi kết quả delivery sang thất bại, không tự gửi lại; UI báo chưa ghi được lịch sử. Không ghi đè nhật ký không đọc được.
- Nhật ký được ghi sau khi dispatcher trả về; crash trước lúc ghi có thể thiếu một bản ghi. Không có polling, callback Push hoặc quyền đọc execution log Make ở lượt này. Có thể đối chiếu eventId được hiển thị/selectable với Make execution.

## Tiến độ xác minh

Đã hoàn tất gates và rà emulator. Không gửi tác vụ thật hoặc ping ra Make trong lượt này.

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run lint` (app) | PASS, 0 lỗi/cảnh báo |
| `npx tsc --noEmit` (app) | PASS |
| `npm test -- --runInBand` (app) | 17 suites / 165 tests PASS |
| `npm test` (server) | PASS |
| Validator blueprint 05 + JSON/mapping 01–04 | PASS; chưa deploy vào tài khoản Make |

29 test bổ sung so với baseline 136: validation/round-trip/rollback, serialization và phân biệt nghiệp vụ/transport; UI consent/preview/xác nhận, không gửi mạng khi import và tương thích câu trả lời AI cũ. Không bỏ test/assertion cũ.

Android Emulator Small_Phone_20_9: Share sheet hệ thống đã mở và được hủy mà không chọn người nhận. Đã import chính snapshot hiện tại qua native input, kiểm tra preview và dialog chưa thay đổi storage, xác nhận restore thành công. Đóng hẳn/mở lại app: connections/tasks/font/control/header/routing giữ nguyên; contrast/shadow/control variant được persist. Giữ density 272, system font scale 0.85 và app Light Mode như trước khi kiểm tra. Dữ liệu nhập và credentials không xuất hiện trong ảnh versioned.

Đã tạo thêm một bản cấu hình JSON local trong `.evesense-backups/` tại workspace root; folder 700/file 600, ngoài cả app/server Git và được root `.gitignore` bỏ qua. Đây là bản sao chưa mã hóa, cần bảo quản riêng; các bản chẩn đoán tạm vẫn ở `/tmp` có quyền riêng. Không đưa credentials vào repo. Root workspace không có Git riêng nên quy tắc ignore này hiện là cấu hình local.

Lúc tiếp tục phiên, Metro đã dừng khiến app đứng ở màn hình tải bundle; đã khởi động lại bằng `npm run dev:metro` và nối ADB reverse 8081, không cài lại/reset app. Metro đang phục vụ workspace hiện tại. Chỉ kiểm tra runtime Light Mode/size thiết bị hiện tại ở lượt này; không khẳng định đã rà mọi kích thước/iOS.

Ảnh đã kiểm tra không chứa JSON/URL/token:
- [Panel sao lưu](ui-review/configuration-backup-light.png)
- [Khôi phục thành công](ui-review/configuration-restored-light.png)
- [Nhật ký gửi trên Home](ui-review/dispatch-history-light.png)

## Tương thích blueprint 01–04

Các mẫu phản hồi AI đã thêm `eventId: {{1.eventId}}`, không đổi module xử lý nghiệp vụ. Bản source server và workspace được đồng bộ. Scenario Make đang chạy không tự đổi: người dùng cần cập nhật mapping Response sau action nghiệp vụ hoặc import bản mẫu rồi gán lại credentials. Cho tới khi phản hồi có eventId phù hợp, app giữ trạng thái accepted và vẫn cho xem nội dung AI. Test UI bảo vệ hành vi tương thích này.

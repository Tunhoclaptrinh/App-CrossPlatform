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
- HTTP 2xx với plain Accepted hoặc JSON không đủ thông tin: `accepted`, UI ghi **đích đã nhận, chưa xác nhận xử lý**. Không hiển thị aiReply như bằng chứng hoàn tất.
- `SUCCESS`/`COMPLETED` với eventId khớp: `completed` — **đích báo đã xử lý**. Đây là lời xác nhận từ endpoint, chưa phải app tự kiểm chứng từng row/file bên Google.
- `REVIEW_REQUIRED`: cần bổ sung, giữ draft. `ERROR`/`FAILED` ngay cả HTTP 200: xử lý lỗi. eventId trả về khác: kết quả chưa xác định, không coi là hoàn tất.
- Ghi history lỗi sau khi HTTP thành công không đổi kết quả delivery sang thất bại, không tự gửi lại; UI báo chưa ghi được lịch sử. Không ghi đè nhật ký không đọc được.
- Nhật ký được ghi sau khi dispatcher trả về; crash trước lúc ghi có thể thiếu một bản ghi. Không có polling, callback Push hoặc quyền đọc execution log Make ở lượt này. Có thể đối chiếu eventId được hiển thị/selectable với Make execution.

## Tiến độ xác minh

Đã thêm test validation/round-trip/rollback, serialization và phản hồi business so với transport; thêm test UI về consent/preview/confirmation và invalidation sau sửa JSON. Đang chạy gates và rà emulator; kết quả cuối bổ sung sau khi hoàn thành. Không gửi tác vụ thật ra Make trong lượt triển khai này.

# Khôi phục cấu hình local — 03/11/2026

## Phản ánh và kết quả

Người dùng báo kết nối Make cũ và các tùy chọn font/kích thước trở về mặc định trên cùng máy. Đã khôi phục một kết nối `Make.com Webhook` từ bản ghi cấu hình trong hội thoại Antigravity **EveSense Project Context Restoration**, sau khi sao lưu dữ liệu hiện tại. Không chép URL, token hoặc nội dung database vào repository.

Theo mô tả của người dùng muốn kích thước nhỏ nhất, cấu hình sau khôi phục là:

| Tùy chọn | Giá trị |
| --- | --- |
| Font trong app | `small` — 90% |
| Control trong app | `sm` — 36dp với component hỗ trợ size này |
| Header trong app | `sm` |
| Font Android | `0.85`, giữ nguyên giá trị trước lượt chẩn đoán |
| Density Android | override `272`, physical `320`, giữ nguyên |

Đây là việc khôi phục dữ liệu trên thiết bị phát triển; không thay đổi defaults của ứng dụng hoặc source Core/Base. Các vùng chạm có kích thước tối thiểu riêng vẫn tuân theo component tương ứng.

## Bằng chứng và giới hạn kết luận

- Thiết bị: `emulator-5554`, AVD `Small_Phone_20_9`; package `com.reactnative`.
- Package ghi nhận cài lần đầu `2026-11-02 21:37:15`, cập nhật gần nhất `2026-11-03 15:47:00`. Mốc này phù hợp với cập nhật APK; không đủ để loại trừ mọi thao tác xóa dữ liệu trong quá khứ.
- Trước khôi phục: row `@app/unified_store`, version 1 trong database `AsyncStorage`, bảng `Storage`, chứa `connections: []`, `quickTasks: []`, `fontScale: standard`, `globalControlSize: md`, `headerSize: md`.
- Các phiên bản còn đọc được trong WAL cũng có kết nối rỗng và kích thước mặc định, kể cả bản chưa có trường `routingMode`. WAL không cung cấp thời điểm chính xác hoặc lịch sử đầy đủ để xác định thao tác gây mất dữ liệu.
- Hội thoại Antigravity có bản đọc database xác nhận một kết nối Make thật và kết quả ping thành công từ phiên trước. Dùng bản ghi cấu hình này làm nguồn khôi phục; không tái sử dụng kết quả ping cũ làm trạng thái kiểm tra hiện tại.
- Thay đổi router hiện tại giữ nguyên storage key/version và partialize các trường font/size. Jest mock AsyncStorage bằng `Map` trong process test, không nối đến emulator. Launcher hiện tại không chứa lệnh `pm clear` hoặc uninstall.
- **Chưa xác định được nguyên nhân gốc hoặc thời điểm dữ liệu bị thay thế.** Không kết luận build, router, đổi theme hay Make là nguyên nhân chỉ dựa trên trạng thái hiện tại.

## Quy trình đã thực hiện

1. Đọc database/WAL vào thư mục tạm chỉ chủ tài khoản truy cập được; không in URL hoặc khóa bí mật.
2. Dừng app hoàn toàn, sao lưu lại database cùng WAL/SHM để có bản ổn định trước khi sửa.
3. Đọc row hiện tại và giữ nguyên các trường còn lại. Khôi phục kết nối cũ nếu chưa tồn tại; đặt ba tùy chọn hiển thị nêu trên. Loại bỏ metadata ping cũ để tránh báo thành công sai.
4. Ghi đúng row trong một transaction SQLite khi app đã dừng, sau đó mở app để Zustand đọc lại. Không chỉnh database khi JS còn chạy vì state trong RAM có thể ghi đè thay đổi ngoài app.
5. Kiểm tra row sau khi app tải, đóng hẳn/mở lại lần nữa và kiểm tra màn hình Home đã hiện `Make.com Webhook`.

Không gửi webhook, không kích hoạt scenario Make, không tự tạo quick task hoặc gán lại tác vụ không có bản sao cũ. URL được khôi phục chưa được kiểm tra mạng lại ở lượt này. Bản sao chẩn đoán đặt trong `/tmp/evesense-storage-diagnosis`, có dữ liệu nhạy cảm và không phải cơ chế backup lâu dài.

## Quy tắc cho lần chạy sau

Cấu hình Make và theme nằm **trong dữ liệu Android của package trên từng AVD**, không nằm trong Git hoặc `.env.local`. Cùng máy tính nhưng khác AVD/package/Android user vẫn có dữ liệu riêng. Không dùng Wipe Data, `pm clear` hoặc uninstall để sửa lỗi build; cần sao lưu cấu hình trước thao tác có thể reset dữ liệu. Android hiện có `allowBackup=false`, nên không dựa vào Android tự khôi phục sau uninstall.

Trước khi thử giao diện, ghi nhận cả tùy chọn trong app lẫn font/density hệ thống; sau khi thử phải trả lại đúng giá trị người dùng. Không dùng Reset Theme để trở về Light Mode. Khôi phục database thủ công chỉ dành cho điều tra có backup và app đã dừng; thao tác thường ngày dùng Settings cùng các action hiện có.

## Kiểm chứng

- Đóng/mở app: vẫn còn một kết nối Make, `fontScale=small`, `globalControlSize=sm`, `headerSize=sm`; Home hiển thị đúng tên kết nối.
- `npm run lint`: PASS, 0 lỗi/cảnh báo.
- `npx tsc --noEmit`: PASS.
- `npm test -- --runInBand`: PASS, 15 suites / 136 tests.

## Kiểm tra kết nối thật sau khôi phục — 03/11/2026, 16:45 (Việt Nam)

Theo yêu cầu người dùng, đã đối chiếu URL Make đang lưu trong app với `EVESENSE_MAKE_WEBHOOK_URL` ở `.env.local`: trùng nhau. Bấm **Gửi thử** đúng một lần ở ConnectionManager trên emulator; dùng `testConnectionPing` hiện có, POST JSON `event: evesense.ping`. App ghi `lastTestedAt: 2026-11-03T09:45:10.494Z`, trạng thái `success`, thông báo `Kết nối thành công (HTTP 200 OK)`; màn hình hiển thị cùng kết quả.

Đây là kiểm tra từ chính Android app tới webhook, không phải kết quả HTTP cũ được khôi phục. Font/control/header vẫn `small/sm/sm`. Không gửi sự kiện tác vụ, ảnh hoặc bản ghi chi tiêu. HTTP 200 chưa chứng minh các module Gemini/Sheets/Drive/Calendar/Slack phía sau đã chạy thành công; không có quyền đọc execution log Make trong lượt này. Ping có thể kích hoạt scenario nhận webhook; việc chặn nhánh nghiệp vụ phụ thuộc filter đã cấu hình trên Make.

Kiểm tra bổ sung phát hiện URL hook đã có sẵn trong `HEAD` của `src/screens/EveSenseSettings/components/ConnectionManager.tsx`. Không chép URL vào tài liệu này. Bản `.env.local` được bỏ qua trong Git không tự xóa các URL đã có trong source/lịch sử; đã báo người dùng và chưa thay đổi source hoặc viết lại lịch sử Git trong lượt kiểm tra kết nối.

## Gửi một tác vụ thử thật — 03/11/2026

Theo yêu cầu người dùng, đã mở modal thu nhận trên Android và nhập ghi chú tổng hợp: sổ tay màu xanh đặt trên bàn, ghi rõ `DU LIEU THU NGHIEM`, mã `EVESENSE_TEST_20261103_094816`. Không đính kèm ảnh hoặc dữ liệu cá nhân. Đích hiển thị là `Make.com Webhook`, mode Hybrid/Tự động. Bấm **Xác nhận gửi** đúng một lần; không tự gửi lại. Thời điểm ghi nhận thao tác gửi UTC: `2026-11-03T09:48:48.082851+00:00`.

App gọi dispatcher hiện có với `event: evesense.task.triggered`; màn hình kết quả hiển thị **Đã gửi thành công tới Make.com Webhook (HTTP 200)** và nút **Đã hoàn tất**. Đây là sự kiện tác vụ thật, phân biệt với ping ở lượt trước. Không có phản hồi AI nghiệp vụ hiển thị trong kết quả; chưa có execution log Make hoặc kiểm chứng bản ghi Sheets/Drive để khẳng định các module phía sau đã xử lý xong. Lượt này không kiểm thử ảnh/Gemini Vision.

Ảnh và biên nhận thao tác để riêng tại `/tmp/evesense-task-test-result.png` và `/tmp/evesense-task-test.json`; tài liệu không chứa URL hook.

## Chuẩn bị commit — loại bỏ hook khỏi bản source hiện tại

Đã thay URL Make thật trong mẫu mặc định ConnectionManager và hai hướng dẫn bằng URL nền/placeholder. Thao tác chỉ sửa source/tài liệu, không đổi connection đang lưu trên Android hoặc bản riêng `.env.local`. Không viết lại lịch sử Git; URL từng được commit trước đây vẫn có thể còn trong history.

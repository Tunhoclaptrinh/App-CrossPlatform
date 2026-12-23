# EveSense Gateway

Gateway này chạy bằng Node.js 22+, dùng một webhook đích cố định cho mỗi tiến trình. Để quản lý hai webhook độc lập, chạy hai Gateway với địa chỉ công khai, khóa quản trị và thư mục dữ liệu riêng.

## Chạy

Xem giao diện trên máy tính bằng `node server/start.cjs --preview` rồi mở `http://127.0.0.1:4000/dashboard`. Với Android Emulator trên cùng máy, mở `http://10.0.2.2:4000/dashboard`. Bản xem trước chỉ tải giao diện và thông báo cấu hình.

Tạo `server/.env` trên máy chạy Gateway. Ví dụ:

```dotenv
PORT=4000
GATEWAY_NAME=So thu chi
GATEWAY_PUBLIC_URL=https://gateway.example.com
GATEWAY_ADMIN_TOKEN=REPLACE_WITH_GENERATED_TOKEN
DEFAULT_FORWARD_WEBHOOK=https://hook.example.com/replace
RESEND_API_KEY=re_replace
GATEWAY_EMAIL_FROM=EveSense <gateway@example.com>
# Tuỳ chọn nếu Make yêu cầu x-make-apikey
# MAKE_API_KEY=replace
# Tuỳ chọn khi Node trực tiếp phục vụ HTTPS
# GATEWAY_TLS_CERT=/path/to/fullchain.pem
# GATEWAY_TLS_KEY=/path/to/privkey.pem
```

Tạo khóa chủ nhóm bằng `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Dùng địa chỉ gửi thuộc miền đã xác minh trong Resend. Giữ tệp môi trường, URL Make và các khóa trên máy chủ. [API gửi email Resend](https://resend.com/docs/api-reference/emails/send-email)

Khi dùng `onboarding@resend.dev`, tạo lời mời cho chính email đăng ký Resend. Nếu cần gửi mã cho email của thành viên khác, xác minh tên miền và đổi `GATEWAY_EMAIL_FROM` sang địa chỉ thuộc miền đó, rồi khởi động lại Gateway. App hiển thị riêng lỗi giới hạn gửi thử và lỗi miền chưa xác minh. [Lỗi gửi thử của Resend](https://resend.com/docs/api-reference/errors)

```powershell
npm ci --prefix server
node --env-file=server/.env server/start.cjs
node --test server/gateway.test.cjs
```

Nếu dùng chứng chỉ trực tiếp, điện thoại cần tin cậy chứng chỉ và truy cập được cổng của Gateway. Nếu không khai báo hai tệp chứng chỉ, Node chỉ lắng nghe ở `127.0.0.1`. Cấu hình reverse proxy HTTPS trên cùng máy, chuyển tiếp đúng đường dẫn và header. Nếu `GATEWAY_PUBLIC_URL` chứa tiền tố, proxy cần giữ nguyên tiền tố khi chuyển tiếp. Dùng đúng một tiến trình cho mỗi `GATEWAY_DATA_DIR`. Mặc định dữ liệu ghép nối nằm ở `server/data/devices.json`.

Trang quản trị hoạt động ở `GATEWAY_PUBLIC_URL` + `/dashboard`. Trang web yêu cầu HTTPS để nhập khóa và dùng cùng API, danh sách và quyền với app. Dừng tiến trình xem trước trước khi chạy Gateway thật trên cùng cổng.

## Ghép hai máy và thu hồi

1. Trong app, chủ nhóm thêm kết nối loại Gateway với URL `https://gateway.example.com/v1/tasks/dispatch`. Sau khi lưu, mở **Quản lý thiết bị trên Gateway** và nhập khóa quản trị ở đó. Kết nối chỉ dùng để mở quản trị cho tới khi chính máy chủ nhóm cũng ghép bằng lời mời riêng.
2. Nhập email người nhận và tạo một lời mời cho từng máy. App và trang quản trị đều hiển thị mã QR của lời mời. Thành viên vào **Cài đặt → Kết nối → Quét QR**, hoặc mở hay dán link, rồi xác nhận tên máy và nhập mã gửi tới email được mời.
3. Chủ nhóm tải lại danh sách, kiểm tra **Yêu cầu chờ duyệt**, rồi chọn **Chấp nhận** hoặc **Từ chối**. Thành viên bấm **Kiểm tra phê duyệt** để hoàn tất. Nếu đã đóng màn hình, mở lại link và xác minh lại cùng email để tiếp tục yêu cầu cũ trong vòng 7 ngày. Muốn cấp quyền cho máy khác, tạo lời mời riêng.
4. Sau khi hai máy gửi được, thử **Thu hồi quyền gửi** với một máy. Thử **Trục xuất thành viên** với người có nhiều máy rồi kiểm tra tất cả máy và yêu cầu đã xác minh của họ biến mất khỏi danh sách. Người khác vẫn gửi được. Tạo lời mời mới cho cùng email và kiểm tra máy mới chỉ gửi được sau khi được duyệt.
5. Nếu thay kết nối cũ, dán lời mời từ chính thẻ đó để giữ tác vụ đã gán. Bản sao cấu hình cũng yêu cầu ghép lại.

## API

| Method và đường dẫn | Quyền | Kết quả |
| --- | --- | --- |
| `GET /health` | Công khai | Kiểm tra Gateway còn phản hồi |
| `GET /v1/admin/devices` | Chủ nhóm | `{devices: [{deviceId, deviceName, pairedAt, revokedAt?}]}` |
| `POST /v1/pair/invite` | Chủ nhóm | Nhận `{email, ttlSeconds}`, trả `{inviteCode, pairingUrl, qrDataUrl?, expiresAt}` |
| `POST /v1/admin/devices/revoke` | Chủ nhóm | Nhận `{deviceId}`, trả `{deviceId, revoked}` |
| `POST /v1/admin/devices/decision` | Chủ nhóm | Nhận `{deviceId, action: "approve" \| "deny"}` |
| `POST /v1/admin/members/remove-devices` | Chủ nhóm | Nhận `{email}`, trả `{removed}` |
| `POST /v1/pair/claim` | Lời mời hoặc yêu cầu đã xác minh | `sendCode` nhận `inviteCode`; `verify` nhận thêm `code, deviceName`; `status` dùng `deviceId, requestToken` để xem kết quả và nhận khóa sau khi duyệt |
| `POST /v1/tasks/dispatch` | Thiết bị còn quyền | Gửi JSON tới webhook cố định. Gửi thử chỉ kiểm tra Gateway |

API chủ nhóm dùng `Authorization: Bearer <GATEWAY_ADMIN_TOKEN>`. Thiết bị dùng `x-evesense-device-id` và `x-evesense-token`. Thu hồi chặn các lần gửi mới. Một yêu cầu đã chuyển tới Make trước khi thu hồi vẫn có thể hoàn tất. Nhật ký thiết bị giữ tên, mã ghép nối và thời điểm ghép/thu hồi. Tên do người dùng xác nhận, mã do Gateway cấp, và danh sách không đo trạng thái trực tuyến.

Gateway từ chối khóa ghép từ phiên bản cũ chưa có email đã xác minh. Khi nâng cấp, chủ nhóm tạo lời mời mới cho các máy được phép. Quyền thành viên gắn với email đã xác minh, không dựa vào tên máy. Nếu từng chia sẻ URL Make gốc, đổi URL hoặc khóa của Make trước khi dùng tính năng này.

Email xác định thành viên và quyền gửi qua EveSense. Các quyền xem và sửa Google Sheets do Google quản lý riêng. Trục xuất làm mất hiệu lực khóa của các máy bị xóa và lời mời đã gắn với chúng. Lời mời chưa xác minh vẫn dùng được trong hạn, và chủ nhóm có thể tạo link mới cho cùng email. API cũ `/v1/admin/members/block` vẫn nhận yêu cầu trục xuất từ app cũ. Phiên bản mới bỏ các dấu chặn email cũ khi nâng cấp.

Bản Gateway này hỗ trợ JSON qua HTTPS với khóa riêng từng thiết bị. Các kết nối cũ dùng gói AES-GCM hoặc multipart cần ghép lại với cấu hình JSON. Tính năng lưu hóa đơn và phản hồi còn phụ thuộc workflow Make đã cấu hình. Nếu webhook có ghi dữ liệu, dùng `eventId` để chống trùng khi có lần gửi lại sau timeout.

# Quản lý người và thiết bị dùng chung webhook

So sánh luồng cũ với luồng quản lý theo email. Xem [hướng dẫn triển khai](https://github.com/Tunhoclaptrinh/EveSense-Workspace/blob/feat/separate-node-gateway/gateway-node/README.md) để cấu hình HTTPS, Resend và webhook đích.

## 1. Luồng cũ

1. Chủ nhóm vào **Cài đặt → Kết nối → Quản lý thiết bị trên Gateway** và nhập khóa quản trị.
2. Chủ nhóm tạo link mời dùng một lần. Người nhận mở link hoặc dán vào EveSense, xác nhận tên máy rồi ghép nối.
3. Gateway cấp mã và khóa cho thiết bị ngay khi lời mời hợp lệ. Thiết bị có thể gửi qua Gateway. Danh sách quản trị hiển thị tên và mã thiết bị.
4. Chủ nhóm thu hồi theo mã thiết bị. Gateway từ chối khóa của thiết bị đó, kể cả sau khi khởi động lại. Thiết bị khác vẫn gửi được.

Hiện tại link hợp lệ cấp quyền ngay, chưa có bước chủ nhóm duyệt. Nếu được chuyển tiếp một link mới, người từng bị thu hồi có thể ghép lại và nhận mã thiết bị mới. Hệ thống đang nhận diện lần ghép nối, chưa gắn quyền với tài khoản thành viên.

Mỗi Gateway hiện chuyển tiếp tới một webhook đích do máy chủ cấu hình, ví dụ Make.com. Danh sách quyền áp dụng cho Gateway đó. Các kết nối dùng URL Make trực tiếp nằm ngoài luồng này.

## 2. Luồng đề xuất

| Bước | Người được mời | Chủ nhóm và Gateway |
| --- | --- | --- |
| 1. Tạo lời mời | Nhận link, mở hoặc dán vào EveSense. | Chủ nhóm tạo link có hạn. Sau khi chia sẻ, app quay về **Danh sách thiết bị**. |
| 2. Xin tham gia | Đăng nhập, xác nhận tên máy và bấm **Gửi yêu cầu**. App hiển thị **Đang chờ chủ nhóm duyệt**. | Gateway xác minh tài khoản, kiểm tra danh sách chặn và tạo một yêu cầu chờ duyệt. Chủ nhóm thấy tên tài khoản, tên máy, mã yêu cầu và thời điểm gửi ở mục **Chờ duyệt**. |
| 3. Duyệt | Nếu được chấp nhận, app nhận quyền, lưu kết nối và có thể gửi. Nếu bị từ chối, app hiển thị kết quả. Người nhận có thể đóng app rồi mở lại để kiểm tra. | Bấm **Chấp nhận** hoặc **Từ chối** trên đúng yêu cầu. Gateway cấp quyền gửi sau khi chấp nhận và lưu kết quả để hai máy xem lại. |
| 4. Gỡ một máy | Máy đã gỡ mất quyền gửi. Các máy khác của cùng tài khoản vẫn dùng được. | Bấm **Gỡ thiết bị** trên đúng mã máy. Nếu tài khoản vẫn là thành viên, việc đưa máy trở lại cần chủ nhóm duyệt một yêu cầu mới. |
| 5. Trục xuất | Mọi máy đã xác minh bằng email đó mất quyền trên webhook này. Thành viên có thể xác minh và xin duyệt lại bằng lời mời mới. | Bấm **Trục xuất thành viên**. Gateway xóa thiết bị và yêu cầu đã xác minh cùng các lời mời đã gắn với chúng. Chủ nhóm có thể mời lại email đó ngay. |

**Từ chối yêu cầu** kết thúc yêu cầu đó. **Trục xuất thành viên** thu hồi quyền trên mọi thiết bị đã xác minh bằng cùng email. Các yêu cầu mới vẫn cần được duyệt.

## 3. Gateway nhận diện thế nào

- **Thành viên.** Dùng email được Gateway xác minh để nhận diện người gửi khi cài lại app hoặc đổi điện thoại. Quyền truy cập Google Sheets do Google quản lý. Một email khác vẫn cần chủ nhóm duyệt.
- **Thiết bị.** Mỗi máy có mã và khóa riêng do Gateway cấp sau khi duyệt, gắn với tài khoản và Gateway tương ứng. Hiện tên máy, mã đầy đủ và dấu **Thiết bị này** để phân biệt các máy trùng tên. Khi khôi phục bản sao cấu hình trên một máy khác, máy đó xin quyền riêng.
- **Webhook.** Link chứa mã lời mời đến Gateway. URL Make và khóa truy cập Make nằm ở Gateway. Nếu từng chia sẻ URL Make trực tiếp, cần thay URL hoặc khóa cũ thì việc chặn qua Gateway mới có hiệu lực trên toàn bộ đường gửi.

## 4. Phạm vi sửa

- **App của chủ nhóm:** Màn quản lý hiển thị thiết bị được phép, yêu cầu chờ duyệt, thành viên hiện tại và lịch sử thu hồi thiết bị. Thành viên bị trục xuất biến mất khỏi các mục này. Sau khi chia sẻ lời mời, giữ chủ nhóm ở danh sách.
- **App của người được mời:** Từ màn xác nhận lời mời chuyển sang chờ duyệt. Lưu tham chiếu yêu cầu để mở lại sau khi đóng app. Nếu được duyệt, mới lưu kết nối gửi. Khi gửi yêu cầu lần nữa do timeout, app tiếp tục hiển thị cùng một yêu cầu.
- **Gateway:** Thêm trạng thái thành viên, yêu cầu và thiết bị. Kiểm tra quyền chủ nhóm khi duyệt, từ chối hoặc trục xuất. Kiểm tra quyền của cả tài khoản và thiết bị trước mỗi lần gửi. Lưu quyết định ngay cả sau khi khởi động lại.
- **Thiết bị đã ghép từ bản cũ:** Chúng đang dùng khóa chưa gắn với tài khoản. Khi bật quản lý theo thành viên cho một Gateway, cần ghép lại bằng tài khoản đã xác minh để việc trục xuất áp dụng cho mọi máy.

## 5. Kịch bản nghiệm thu

1. A là chủ nhóm, mời B. B gửi yêu cầu. A thấy đúng tên và máy của B. B chưa gửi được dữ liệu trong khi đang chờ.
2. A chấp nhận. B mở lại app, nhận quyền và gửi thành công qua webhook. Với một yêu cầu bị từ chối, kiểm tra Gateway từ chối gửi.
3. B có hai máy. A gỡ một máy theo đúng mã. Máy đã gỡ bị từ chối, máy còn lại vẫn gửi được.
4. A trục xuất B. Trên cả hai máy của B, thử gửi mới và thử lại từ hàng đợi bằng khóa cũ. Gateway phải từ chối. Sau đó A tạo lời mời mới cho cùng email, B xác minh lại và A duyệt máy mới. Thành viên khác vẫn gửi được trong thời gian đó.
5. Khởi động lại Gateway và kiểm lại bước 4. Kiểm tra thêm link hết hạn, link dùng lại, xác nhận lặp do timeout và trường hợp thành viên gọi API duyệt.

Phiên bản trong workspace xác minh thành viên bằng mã gửi tới email do chủ nhóm nhập. Chủ nhóm tiếp tục dùng khóa quản trị Gateway. Người nhận có thể mở lại lời mời còn hiệu lực để xác minh và xem trạng thái của yêu cầu. Sau khi trục xuất, link đã dùng không khôi phục được quyền cũ.

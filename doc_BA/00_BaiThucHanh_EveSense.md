**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**BÀI THỰC HÀNH**

Mô tả bài toán nghiệp vụ của dự án EveSense

| Mã tài liệu | ES-AUTO-BT-00 |
| --- | --- |
| Phiên bản | 1.3 |
| Ngày phát hành | 11/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

# 1. Bối cảnh và vấn đề nghiệp vụ

EveSense xuất phát là một **nút hành động miễn phí cho cá nhân**: chạm, chụp ảnh, nói hoặc gõ một câu, ứng dụng gửi thông tin vào đúng nơi người dùng đang lưu (Google Sheets, Notion, Make, n8n…), giữ lại khi mất mạng và báo kết quả. Sản phẩm có 3 gói: Miễn phí (cá nhân), Cao cấp (tính năng nâng cao cho cả cá nhân và doanh nghiệp) và Doanh nghiệp (B2B: nhóm thiết lập quy trình tự động cho doanh nghiệp). Gói Doanh nghiệp là hướng kinh doanh chính, vì doanh nghiệp có thiệt hại đo được bằng tiền và sẵn lòng trả cho người làm hộ, còn người dùng cá nhân ít trả phí. Vì vậy bài toán dưới đây tập trung vào doanh nghiệp.

Nhiều doanh nghiệp nhỏ có nhân viên làm việc ngoài văn phòng (thợ sửa chữa, kho, giao hàng, công trình). Thông tin từ hiện trường như việc đã làm, tiền đã thu, chi phí hay sự cố hiện được báo qua nhóm Zalo, rồi kế toán hoặc quản lý nhập lại vào bảng tính. Cách làm này tốn giờ công, dễ sai số tiền, sót ảnh, mất tin khi ở nơi sóng yếu, việc cần duyệt bị treo, và thông tin khách hàng nằm trong tài khoản chat cá nhân của nhân viên. Doanh nghiệp không có người kỹ thuật nên không tự làm được công cụ riêng.

Mức độ tốn thời gian và sai sót chưa được đo; nhóm sẽ phỏng vấn sơ bộ 5 – 10 người (Business Case, Phụ lục A) và đo ở tuần đầu thí điểm.

# 2. Mục tiêu và lợi ích (đo lường được)

| Mục tiêu | Lợi ích kinh doanh |
| --- | --- |
| Ghi nhận và gửi một việc (ảnh + ghi chú) trong ≤ 10 giây | Không phải nhập lại từ chat, có số liệu trong ngày |
| ≥ 99% lần gửi tới được nơi nhận trong 24 giờ, kể cả khi mất sóng; 0 bản ghi trùng | Không sót việc, không sai số liệu |
| ≥ 95% lần gửi hiển thị trạng thái cuối | Nhân viên biết việc đã được ghi, quản lý duyệt nhanh |
| Nhân viên bắt đầu dùng một việc mới trong ≤ 2 phút bằng mã QR | Doanh nghiệp thêm quy trình mới mà không cần người kỹ thuật |
| 100% lần gửi được xác thực; thu hồi được máy của nhân viên nghỉ việc | Giữ an toàn thông tin khách hàng |
| Người dùng cá nhân tạo một tác vụ từ mẫu trong ≤ 3 phút | Cá nhân dùng được ngay mà không cần biết kỹ thuật; là nguồn giới thiệu khách cho gói Doanh nghiệp |

# 3. Phạm vi và yêu cầu nghiệp vụ cấp cao

- Cho phép nhân viên ghi nhận bằng ảnh, giọng nói hoặc chữ chỉ với một chạm, xem lại rồi gửi vào bảng tính hoặc quy trình của công ty.
- Gửi tin cậy: lưu trên máy khi mất sóng, tự gửi lại, không tạo bản ghi trùng; hiển thị trạng thái và kết quả.
- Dùng AI có sẵn để đọc nội dung và chọn đúng việc cần ghi; thiếu thông tin thì hỏi lại; cho phép quản lý duyệt ngay trên điện thoại.
- Cho phép quản trị viên phát cấu hình cho nhân viên bằng mã QR và thu hồi thiết bị.
- Nhóm triển khai và duy trì hộ cho doanh nghiệp không có người kỹ thuật (gói Doanh nghiệp, B2B).
- Người dùng cá nhân dùng gói Miễn phí; ai cần tính năng nâng cao (lắc máy, hỏi lại, đọc phản hồi, AI trên máy, nhiều kết nối) dùng gói Cao cấp.
- Ngoài phạm vi: EveSense không thay phần mềm kế toán hay quản lý; dữ liệu chính nằm ở bảng tính hoặc hệ thống của doanh nghiệp.

# 4. Các bên liên quan

Chủ doanh nghiệp, quản lý và kế toán, người dùng cá nhân (gói Miễn phí, Cao cấp), nhân viên làm việc ngoài văn phòng, quản trị viên (của doanh nghiệp hoặc nhóm triển khai), nhóm dự án (BA/quản lý dự án, phát triển di động, phát triển Gateway/tích hợp), nền tảng tự động hóa và dịch vụ AI bên thứ ba, giảng viên hướng dẫn.

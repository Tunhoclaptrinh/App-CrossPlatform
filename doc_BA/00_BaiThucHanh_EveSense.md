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

EveSense xuất phát là một **nút hành động miễn phí cho cá nhân**: chạm, chụp ảnh, nói hoặc gõ một câu, ứng dụng gửi thông tin vào đúng nơi người dùng đang lưu (Google Sheets, Notion, Make, n8n…), giữ lại khi mất mạng và báo kết quả. Sản phẩm có 3 gói: Miễn phí (cá nhân), Cao cấp (đầy đủ tính năng phần mềm nâng cao gồm cả Gateway mã hóa riêng cho cá nhân và doanh nghiệp tự vận hành, có hỗ trợ kỹ thuật khi cần) và Doanh nghiệp (B2B: kèm dịch vụ nhóm trực tiếp thiết lập và duy trì quy trình tự động cho doanh nghiệp). Gói Doanh nghiệp là hướng kinh doanh chính, vì doanh nghiệp có thiệt hại vận hành rõ ràng và sẵn lòng trả phí cho đơn vị triển khai trọn gói, còn người dùng cá nhân ít trả phí. Vì vậy bài toán dưới đây tập trung vào doanh nghiệp.

Nhiều doanh nghiệp nhỏ có nhân viên làm việc ngoài văn phòng (kỹ thuật, sửa chữa, kho, giao nhận, công trình, kinh doanh). Thông tin thực tế phát sinh như báo cáo lỗi/sự cố, thông tin quan trọng từ đối tác/khách hàng, tiến độ công việc, biên bản bàn giao hay chứng từ thu chi hiện được báo qua nhóm Zalo, rồi người phụ trách ở văn phòng (quản lý, điều phối, kỹ thuật, CSKH, kế toán…) phải đọc lại và nhập tay vào bảng tính hoặc hệ thống. Cách làm này tốn giờ công, dễ sai sót hoặc bỏ lỡ thông tin quan trọng, thất lạc ảnh minh chứng, mất tin khi ở nơi sóng yếu, việc cần xác nhận/phê duyệt bị treo, và dữ liệu công việc nằm trong tài khoản chat cá nhân của nhân viên. Doanh nghiệp không có người kỹ thuật nên không tự dựng được công cụ riêng.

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

- Cho phép nhân viên ghi nhận bằng ảnh (mặc định tự nén nhẹ để gửi nhanh, hoặc giữ nguyên chất lượng ảnh gốc khi cần lưu làm tư liệu/minh chứng), giọng nói hoặc chữ chỉ với một chạm, xem lại rồi gửi vào bảng tính hoặc quy trình của công ty.
- Gửi tin cậy: lưu trên máy khi mất sóng, tự gửi lại, không tạo bản ghi trùng; hiển thị trạng thái và kết quả.
- Dùng AI có sẵn để đọc nội dung và chọn đúng việc cần ghi; thiếu thông tin thì hỏi lại; cho phép quản lý duyệt ngay trên điện thoại.
- Cho phép quản trị viên phát cấu hình cho nhân viên bằng mã QR và thu hồi thiết bị.
- Nhóm khảo sát, thiết lập quy trình tự động và duy trì trọn gói hộ doanh nghiệp không có người kỹ thuật (gói Doanh nghiệp, B2B – hướng kinh doanh chính).
- Người dùng cá nhân dùng gói Miễn phí; người dùng nâng cao hoặc đơn vị có người kỹ thuật tự vận hành dùng gói Cao cấp (mở đầy đủ tính năng nâng cao: hỏi lại hai chiều, đọc phản hồi, AI trên máy, nhiều kết nối, tự cài Gateway riêng và được hỗ trợ kỹ thuật khi cần, chỉ không bao gồm dịch vụ nhóm thiết lập quy trình tự động hộ).
- Ngoài phạm vi: EveSense không thay thế các phần mềm nghiệp vụ chuyên dụng (quản lý công việc, kỹ thuật, CRM, kho, kế toán…); dữ liệu chính nằm ở bảng tính hoặc hệ thống đích của người dùng và doanh nghiệp.

# 4. Các bên liên quan

Chủ doanh nghiệp, quản lý và bộ phận tiếp nhận/xử lý nghiệp vụ (điều phối vận hành, kỹ thuật, đối tác/CSKH, kho, kế toán…), người dùng cá nhân và nâng cao (gói Miễn phí, Cao cấp), nhân viên làm việc ngoài văn phòng, quản trị viên Gateway (tự vận hành hoặc nhóm triển khai), nhóm dự án (BA/quản lý dự án, phát triển di động, phát triển Gateway/tích hợp), nền tảng tự động hóa và dịch vụ AI bên thứ ba, giảng viên hướng dẫn.

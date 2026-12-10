# Phiếu làm rõ & review BA

Trạng thái: **chưa duyệt**. Điền bản sao; không ghi đè nguồn hoặc ký thay người khác.

| Mục | Người có thẩm quyền điền |
| --- | --- |
| Dự án / phiên bản / phạm vi | |
| Người sở hữu quy trình / ngày review | |
| Nhóm sử dụng và vấn đề cần giải quyết | |
| Kết quả có giá trị / baseline hiện tại | |
| Chỉ số mong muốn, cách đo, khoảng thời gian | |
| In scope / out of scope | |
| Nguồn chuẩn và quyền truy cập hợp lệ | |
| Dữ liệu được gửi Cloud, ai cấp quyền, lưu bao lâu | |
| Quy tắc xác nhận trước side effect | |
| Offline, retry và chống trùng mong muốn | |
| Nền tảng / ngôn ngữ / giới hạn vận hành cam kết | |

## Ghi nhận buổi làm rõ

| ID câu hỏi | Người trả lời / ngày | Trả lời | Nguồn hoặc biên bản | Requirement bị tác động |
| --- | --- | --- | --- | --- |
| | | | | |

## Quyết định review riêng của con người

| Requirement / version | Chấp nhận / sửa / từ chối | Lý do | Người quyết định / ngày | Bằng chứng |
| --- | --- | --- | --- | --- |
| | | | | |

Không có quyết định thì giữ pending. Sau khi người có thẩm quyền xác nhận, BA tạo
baseline mới có version và trace quyết định; helper rc.1 không tự nhập chữ ký.

## Phiếu UAT (tách khỏi review yêu cầu)

| Scenario / build / thiết bị | Dữ liệu thử được phép | Kết quả mong đợi | Thực tế | Pass/fail/blocked | Người chạy / evidence |
| --- | --- | --- | --- | --- | --- |
| | | | | not_run | | |

## Chuẩn bị đánh giá agent (chưa chạy)

| Case / input hash | Author profile | Critic profile | Judge profile | Human adjudicator | Quyền / budget |
| --- | --- | --- | --- | --- | --- |
| | chưa chọn | chưa chọn | chưa chọn | chưa gán | chưa duyệt |

Không biến phiếu này thành điểm số: cần pilot, reference, phân chia development/held-out,
thực thi độc lập, log chi phí/thời gian và adjudication thực trước khi kết luận hiệu quả.

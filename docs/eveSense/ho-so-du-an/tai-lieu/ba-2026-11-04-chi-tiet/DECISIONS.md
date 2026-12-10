# Đề xuất quyết định — chờ người có thẩm quyền review

Đây là đề xuất của tác giả dựa trên code/blueprint; chưa phải câu trả lời đã được
stakeholder xác nhận. Người quyết định, ngày, lý do và evidence để trống đến khi có thật.

| ID | Đề xuất làm cơ sở review | Căn cứ / điều còn thiếu | Quyết định owner |
| --- | --- | --- | --- |
| Q-01 | Chủ dự án giữ vai trò owner; đại diện người dùng và vận hành automation review từng luồng | Chưa có người cụ thể hoặc phỏng vấn; không tự gán tên/deadline | Chưa có |
| Q-02 | Đo tỷ lệ tác vụ đạt đúng đích, lỗi phân loại có tác động, thời gian sửa và số thao tác người dùng | Chưa có baseline/target; 0.94 và 0.9 là heuristic/threshold, không phải accuracy | Chưa có |
| Q-03 | Giữ màn xác nhận trước gửi; kiểm intent thủ công bằng rule deterministic ở phía nhận | Home có confirm; blueprint hiện dựa vào prompt để giữ inferredIntent | Chưa có |
| Q-04 | Chốt allowlist dữ liệu theo use case; dùng dữ liệu giả cho pilot; xác định retention/encryption riêng | Queue hiện plaintext; chưa có thời hạn lưu hoặc data owner approval | Chưa có |
| Q-05 | Giữ không tự replay cho đến khi có ledger chống trùng, retry policy và xử lý timeout đã kiểm chứng | Có eventId nhưng blueprint mẫu chưa có ledger; không coi ID là exactly-once | Chưa có |
| Q-06 | Chỉ định operator và môi trường sandbox cho STT Android thật/iOS/đích Make trước UAT | Lượt này chỉ local/mock/static, không có signoff phần cứng hoặc đích ngoài | Chưa có |
| Q-07 | Giữ phân biệt cấu hình Task với event snapshot; chốt xóa/retention trước đổi ERD thành physical schema | Queue giữ taskId/name/template khi enqueue; không có FK/cascade được chứng minh | Chưa có |
| Q-08 | Đợt này đã vẽ 5 view BPMN chi tiết; chỉ thêm Sequence/State/DFD khi có câu hỏi cụ thể cần trả lời | Không mặc định mọi dự án phải có mọi loại diagram; helper mới vẫn chỉ Use Case/ERD | Phạm vi đợt vẽ đã thực hiện; nghiệp vụ chưa duyệt |

## Phiếu quyết định để điền

| ID | Chấp nhận / sửa / từ chối | Người quyết định | Ngày | Lý do / evidence |
| --- | --- | --- | --- | --- |
| Q-01 | | | | |
| Q-02 | | | | |
| Q-03 | | | | |
| Q-04 | | | | |
| Q-05 | | | | |
| Q-06 | | | | |
| Q-07 | | | | |
| Q-08 | | | | |

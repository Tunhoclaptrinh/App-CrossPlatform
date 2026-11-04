# EveSense / Use Case — ghi nhận tác vụ

Bản nháp AS-IS ở mức mục tiêu. Cloud là tác nhân ngoài ứng dụng; không mô tả thứ tự xử lý.

Bản nháp, cần review nghiệp vụ. Normal/color chỉ khác màu. Chưa render bằng lệnh này.

## Nguồn

- S-01, S-03, S-05, S-06, S-08 (sources.json)

## Giả định / cần chốt

- Tác nhân là vai trò ứng viên, chưa phỏng vấn người dùng.
- Cloud chỉ tham gia khi mode và kết nối cho phép; association không có nghĩa luôn được gọi.
- Lưu local nằm trong Ghi nhận tác vụ; Use Case không thay BPMN nhánh xử lý.

## Truy vết phần tử

| ID | Ý nghĩa | Căn cứ |
| --- | --- | --- |
| B | EveSense Mobile | S-03 |
| USER | Người sử dụng | Vai trò đề xuất Q-01 |
| CLOUD | Dịch vụ webhook / Make / Gateway / khác | S-03 |
| UC_CONFIG | Cấu hình kết nối / và chế độ xử lý | S-05; S-09 |
| UC_RECORD | Ghi nhận tác vụ / đa phương thức | S-03; S-08 |
| UC_HISTORY | Xem tác vụ / đã lưu cục bộ | S-06; S-08 |
| UC_INTENT | Xác định ý định / theo mode / lựa chọn | S-01; S-02 |
| UC_REMOTE | Gửi tác vụ tới / automation từ xa | S-03 |
| A_CONFIG | USER → UC_CONFIG / association | Vai trò đề xuất Q-01 |
| A_RECORD | USER → UC_RECORD / association | Vai trò đề xuất Q-01 |
| A_HISTORY | USER → UC_HISTORY / association | Vai trò đề xuất Q-01 |
| A_CLOUD | CLOUD → UC_REMOTE / association | S-03 |
| I_INTENT | UC_RECORD → UC_INTENT / include | S-01; S-03: resolveIntent always called |
| E_REMOTE | UC_REMOTE → UC_RECORD / extend; condition=mode & kết nối cho phép Cloud; extension point=Phân phối tác vụ | S-03: local/cloud branch |

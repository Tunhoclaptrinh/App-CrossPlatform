# Lịch hẹn → Google Calendar — view nhánh blueprint mẫu

Nguồn MAKE-01, các module 11, 12, 13, 20/21.
Precondition: đã có JSON ParseJSON đúng miền dự kiến và intent=calendar.
Luồng gọi Gemini, lỗi parse và các intent khác nằm ngoài view; không coi view này
là toàn bộ kịch bản Make hay một quy trình production đã chạy.

Ba pool: Make là white box; dịch vụ đích và client là black box. FILTER đọc kết quả
để đánh giá predicates; ROUTE không tự validate/ghi dữ liệu. WRITE trừu tượng hóa một
lời gọi connector request/response; đi tiếp chỉ khi module đó hoàn thành. Phản hồi
connector không chứng minh quy trình nội bộ hay người vận hành phía đích đã hoàn tất.

| Điều kiện / dữ liệu | Phần tử | Kết thúc |
| --- | --- | --- |
| confidence >= 0.9; title/startTime/endTime exist | FILTER → ROUTE → WRITE → SUCCESS → END_SUCCESS | Message SUCCESS cùng eventId |
| Filter20 khớp: confidence thiếu/thấp hoặc trường bắt buộc thiếu | FILTER → ROUTE → REVIEW → END_REVIEW | REVIEW_REQUIRED; không WRITE |
| Không filter nào khớp / dữ liệu ngoài miền | ROUTE → END_UNMATCHED | Không response module được mô tả; không suy đoán auto-ack/status |

Các message flow chỉ qua pool, nét đứt và đầu rỗng. End SUCCESS/REVIEW là Message
End; nhánh unmatched là None End. Bản màu mọi end đỏ, không mã hóa thất bại bằng tên.
Hai predicates được kỳ vọng loại trừ trên dữ liệu đúng schema; engine Make có thể
đi nhiều route nếu filters bị sửa chồng nhau, diagram không phải executable BPMN.

Walkthrough: dữ liệu đủ/conf=.95 → một WRITE rồi SUCCESS; confidence .89 hoặc thiếu
trường → REVIEW không ghi; ngoài miền không thể suy từ hình rằng mọi request đều có
response. Các probe runtime tĩnh ở báo cáo chỉ kiểm filter. Khi connector/Gemini lỗi,
blueprint mẫu chưa thể hiện error handler, không thêm nhánh thành công giả.

Giới hạn nghiệp vụ: RFC3339/timezone/duration nằm trong prompt; filter chưa kiểm end > start hay lịch trùng.
Owner review và UAT đích còn pending. Tự vẽ lại: pool đích trên, Make bên trái, client
bên phải; vẽ FILTER/ROUTE, nhánh ghi và review, message request/response; giữ geometry
khi phối màu. Mở cả PNG để kiểm tra nhãn/marker và chạy audit mới sau khi chỉnh.

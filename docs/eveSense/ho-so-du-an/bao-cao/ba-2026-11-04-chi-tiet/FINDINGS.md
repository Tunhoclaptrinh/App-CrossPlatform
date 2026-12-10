# Findings từ blueprint mẫu và code — chưa là kết quả Make production

34 probe chạy local diễn giải một tập operator từ JSON filter với dữ liệu tổng hợp.
30 trường hợp khớp contract hiện có; 4 phản ví dụ chỉ ra 3 nhóm guard chưa được thể
hiện. Không gọi Gemini/Make, không ghi Sheets/Calendar/Drive/Slack. Đây không phải
Make runtime emulator; unsupported operator/coercion dừng thay vì đoán.

| ID | Quan sát có căn cứ | Phạm vi kết luận / đề xuất |
| --- | --- | --- |
| GAP-01 | Calendar filter 11 chỉ kiểm title/start/end tồn tại. Hai probe end trước start và chuỗi tomorrow/later vẫn khớp filter | Chứng minh filter riêng lẻ thiếu kiểm thời gian. Prompt có yêu cầu RFC3339/offset, provider có thể từ chối; chưa chứng minh Make thật tạo event sai. Đề xuất parse timestamp, timezone và end > start trước side effect |
| GAP-02 | Confidence=1.2 với expense đủ trường vẫn khớp filter 8; response schema chỉ ghi NUMBER | Đề xuất range check [0,1] nếu dùng score chuẩn hóa. Threshold 0.9 không phải số đo accuracy |
| GAP-03 | Payload inferredIntent=calendar nhưng JSON expense hợp lệ vẫn khớp filter 8 | Prompt yêu cầu giữ intent, nhưng filter chưa ràng buộc kết quả với yêu cầu. Không chứng minh Gemini đã vi phạm prompt; đề xuất deterministic intent binding |
| GAP-04 | Module14 upload image hoặc 1.note, không dùng toàn bộ raw attachments / transcript mới trích từ audio | Lưu file ghi âm/PDF và nội dung trích xuất cần chốt riêng; không quảng bá Drive mẫu là kho lưu mọi file |
| GAP-05 | Không có ledger/idempotency module trong 22 module mẫu; connector/error handler chưa được khai báo ở blueprint | eventId phục vụ correlation, không tự đảm bảo chống trùng. Tạo policy retry/ledger và error response trước UAT tương ứng |

GAP-01/02/03 có phản ví dụ filter trong filter-probes.json. GAP-04/05 là review tĩnh
mapping/module inventory, chưa phải test runtime. App/source/blueprint được giữ nguyên;
đây là đầu vào cho review và backlog kỹ thuật, không phải bản vá đã triển khai.

Nguồn chính: MAKE-01 module4/8/11/14/17/20; APP-03/04/05. Hành vi filter tham khảo
[Make filtering](https://help.make.com/filtering); phân biệt nhận webhook và xử lý
theo [Make webhooks](https://help.make.com/webhooks). Notation theo
[OMG BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2). Chỉ tham khảo nguồn chính thức,
không sao chép tiêu chuẩn/PDF có giấy phép vào app.

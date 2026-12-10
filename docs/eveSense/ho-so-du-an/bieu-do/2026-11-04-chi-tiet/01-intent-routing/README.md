# Resolver intent — view AS-IS

APP-01/02. Input là routingMode, selectedIntent và transcript đã có; không gọi API,
STT hay soi ảnh. Một pool Mobile, không lane khác vì view chỉ mô tả function.

| Điều kiện | Phần tử | Kết quả |
| --- | --- | --- |
| selectedIntent khác auto | MANUAL → KEEP → END_MANUAL | Giữ lựa chọn, score=1 |
| auto và Cloud-only | CLOUD → AUTO_CLOUD → END_CLOUD | auto/0, bỏ classifier local |
| Hybrid/Edge, đúng một nhóm, không phủ định | LOCAL → ONE → FOUND → END_FOUND | intent local/0.94 |
| Còn lại | ONE → UNKNOWN → END_AUTO | auto/0 |

Các gateway đọc tham số hoặc kết quả dò từ khóa có sẵn; không tự phê duyệt.
Walkthrough: manual inventory + câu hóa đơn vẫn inventory; Cloud auto + hóa đơn vẫn
auto; Hybrid hóa đơn đơn ý → expense; im lặng/phủ định/nhiều ý định → auto. Không có
AND join hay token song song. Confidence là heuristic, không accuracy. Home dùng
resolver trước dispatch; JSON inferredIntent hiện chưa tách nguồn manual/local.
Phân phối local/remote/queue xem bộ diagram tổng quan trước đó.

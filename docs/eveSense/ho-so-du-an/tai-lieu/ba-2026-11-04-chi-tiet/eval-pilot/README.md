# Gói chuẩn bị pilot độc lập — chưa chạy

Tác giả hiện tại đã dựng/rà ảnh và chạy kiểm tra local; không coi đó là đánh giá
độc lập nhiều model. Kit bo-ba-agent-eval vẫn initialized, không có API runner.

## Việc đã chuẩn bị

- Khóa sources.json theo commit và SHA-256; 5 diagram scopes có spec/trace/scenario.
- Input tác giả nằm trong author-task.md và sources.json; không đưa kết quả hiện tại,
  findings, score hay đáp án mẫu vào phiên author độc lập.
- Reviewer đọc output độc lập, requirements/source và rubric đã duyệt; judge khác
  author, che provider/model identity khi so sánh; con người phân xử bất đồng.
- Form run-record.json và score-sheet.csv giữ rỗng, không sinh kết quả/chi phí giả.

## Cần trước khi thực thi

Owner duyệt scope/data; reference được người có thẩm quyền review; chọn model ID,
interface, provider families và các vai trò độc lập; budget/time limits; rubric
calibration; cách giữ held-out. Chưa có các thông tin này, không tự dùng API key,
không gọi provider có tính phí hoặc hạ gate initialized để chạy.

Đề xuất pilot: 3 case (router, Calendar exceptions, correlation/retry) trên ít nhất
2 họ model; số lần lặp và budget chờ chốt. Đây là thiết kế thí nghiệm, không phải
thang điểm hay kết quả so sánh. UAT nghiệp vụ và đánh giá model là hai việc riêng.

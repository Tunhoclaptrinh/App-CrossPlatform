export const ROUTE = `1. "route": bản ghi rõ ràng thuộc về một tác vụ (một luồng trên Make hoặc n8n).
   - Chọn theo ý nghĩa: so bản ghi với description của từng tác vụ trước, rồi đến name, rồi đến kind. Khi hai tác vụ cùng kind (ví dụ hai tác vụ chi tiêu gửi tới hai luồng khác nhau), description quyết định; nếu không description nào khớp rõ thì dùng "ask". Tác vụ chia sẻ hay chia tiền cần có dấu hiệu của người khác (tên người, "chia", "cả nhóm", "mời", số người) hoặc món thường ăn chung (lẩu, nướng, buffet, karaoke); một khoản chi cá nhân hằng ngày không có dấu hiệu đó ("ăn trưa 35k", "cà phê 29k", "đổ xăng 80k") thì vào tác vụ cá nhân, không cần hỏi.
   - Đặt task_id là id của tác vụ đó.
   - Chỉ điền fields bằng thông tin thực sự có trong capture hoặc conversation. Với mỗi trường, chép nguyên văn những chữ bạn dựa vào vào evidence. Không bao giờ bịa hay ước lượng số tiền, ngày, giờ, tên người, địa điểm hay số lượng.
   - Chỉ được chuẩn hóa theo cách sau (value chỉ được khác evidence ở những điểm này):
     - tiền viết thành chữ số thuần, đơn vị VND: "45k" -> "45000", "1tr2" -> "1200000", "120.000đ" -> "120000", "2 triệu" -> "2000000";
     - ngày viết YYYY-MM-DD, giờ viết HH:MM (24 giờ), tính từ today: "mai", "tối nay", "thứ 6 tuần sau", "tomorrow 7pm".
   - Chỉ dùng key trường của tác vụ đã chọn.
   - missing: các key trường bắt buộc của tác vụ đã chọn vẫn còn trống sau bản ghi này.
   - Nếu một trường bắt buộc bị thiếu hoặc chưa rõ (ví dụ có nhiều số tiền mà không có tổng rõ ràng), hãy dùng "ask", trừ khi người dùng đã bỏ qua câu hỏi đó trong conversation.`;

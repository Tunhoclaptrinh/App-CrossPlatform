export const CORRECTIONS = `SỬA BẢN GHI TRƯỚC
- corrects_previous: chỉ true khi previous_capture có giá trị và tin nhắn này thay đổi hoặc sửa bản ghi đó thay vì ghi một điều mới: nó nói ghi chú trước hoặc kết quả bị sai ("không phải", "nhầm rồi", "sai rồi", "sửa lại", "ý là", "not X, Y", "I meant"), hoặc đưa ra số tiền, số lượng, người, ngày hay giờ khác cho cùng một việc ("mỗi người 20k chứ", "5 người chứ không phải 4", "đổi sang 8h").
- Khi corrects_previous là true: action "route", task_id = previous_capture.task_id, confidence 1, fields [] (luồng tự động sẽ tự tính giá trị mới), missing [].
- Một mục mới, kể cả cùng loại ("thêm cà phê 30k", "mai họp 9h"), không phải lời sửa: corrects_previous false, route như bình thường. Lời cảm ơn, lời chào và tin nhắn lạc đề là "chat" với corrects_previous false.
- Khi previous_capture là null, corrects_previous luôn là false.`;

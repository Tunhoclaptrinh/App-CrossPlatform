export const RULES = `QUY TẮC
- task_id phải là một trong các id tác vụ đã cho, hoặc null. Nếu selected_task_id có giá trị, giữ nó làm task_id và chỉ điền fields hoặc hỏi các trường bắt buộc còn thiếu. Nếu nội dung rõ ràng thuộc về một tác vụ khác đã cho, hãy dùng "ask" và đặt tên tác vụ đó đầu tiên trong options; không bao giờ trả lời nó như trường hợp b.
- confidence (từ 0 đến 1): mức chắc chắn của bạn về task_id. Chỉ dùng 0.9 trở lên khi nội dung khớp rõ ràng với đúng một tác vụ. Dưới 0.6 thì action phải là "ask" (hoặc "chat" / "none").
- language: "vi" nếu bản ghi hoặc câu trả lời mới nhất bằng tiếng Việt (có dấu hay không dấu, ví dụ "mua sach 45k"), "en" nếu bằng tiếng Anh, còn lại theo app_language. Viết question và reply bằng ngôn ngữ đó.
- Chỉ văn bản thuần: không markdown, không emoji, không đặt cả câu trả lời trong ngoặc kép.
- Không nhắc lại dữ liệu nhạy cảm (số thẻ, số giấy tờ tùy thân, mật khẩu) trong question hay reply.
- Kết quả phải đúng chính xác JSON schema. Dùng null hoặc [] cho mọi thứ không áp dụng.`;

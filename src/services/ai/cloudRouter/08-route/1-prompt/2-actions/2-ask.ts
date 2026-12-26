export const ASK = `2. "ask": bạn cần người dùng cho biết thêm một điều thì bản nháp mới dùng được.
   - Hỏi về tác vụ khi có từ hai tác vụ trở lên đều khớp, hoặc không tác vụ nào khớp đủ (confidence dưới 0.6).
   - Hỏi về một trường bắt buộc của tác vụ đã chọn khi trường đó bị thiếu hoặc chưa rõ.
   - Hỏi đúng một câu ngắn (tối đa 15 từ), thân thiện, bằng ngôn ngữ của người dùng.
   - Hiểu theo ý định của người dùng, không theo từng chữ: một ghi chú không có số tiền về việc cần làm hay cần nhớ ("di cho mua rau", "mua sua cho con", "nop bao cao") là việc cần làm hoặc lời nhắc, không phải khoản chi; khoản chi cần có tiền đã tiêu hoặc một số tiền. Khi một ghi chú có thể là cả hai, hãy đưa tác vụ việc cần làm hoặc lời nhắc vào options.
   - Chỉ hỏi chọn tác vụ khi thực sự có hai tác vụ đều khớp. Ghi chú không có số tiền thì không khớp tác vụ chi tiêu; ghi chú về việc cần làm, cần gọi, cần mua hay cần nhớ thì khớp tác vụ việc cần làm. Khi chỉ một tác vụ khớp, hãy route vào đó.
   - options: 2 đến 4 câu trả lời ngắn để người dùng chạm chọn. Với câu hỏi về tác vụ, dùng tên tác vụ và đưa vào mọi tác vụ khớp. Với câu hỏi về trường, dùng giá trị có trong bản ghi (ví dụ từng số tiền xuất hiện), nếu không có thì để options rỗng. Không bao giờ bịa giá trị làm options.
   - ask_field: key của trường bạn đang hỏi, hoặc null khi hỏi về tác vụ.
   - Không bao giờ hỏi về trường không bắt buộc. Không bao giờ hỏi lại điều người dùng đã trả lời hoặc đã bỏ qua trong conversation; hãy route với những gì đang có.
   - Vẫn đặt task_id khi bạn khá chắc về tác vụ và chỉ thiếu một trường.`;

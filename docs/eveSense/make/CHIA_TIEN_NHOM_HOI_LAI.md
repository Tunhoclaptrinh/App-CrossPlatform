# Make: Chia tiền nhóm có hỏi lại

File: `chia_tien_nhom_hoi_lai.json`. Scenario nhận ghi chú từ EveSense, nhờ GPT-4o mini (OpenAI) đọc ra tổng tiền, người trả và số người chia, rồi:

| Trường hợp | Make trả về app | App hiển thị |
|---|---|---|
| Thiếu tổng tiền, người trả hoặc số người | `REVIEW_REQUIRED` + `aiReply`, `suggestions`, `missing`, `fields`, `fieldSchema` | Câu hỏi lại, nút trả lời nhanh, form điền phần thiếu |
| Không rõ số tiền là tổng hay mỗi người ("hết 20k nhóm 5 người") | `REVIEW_REQUIRED`: "20.000đ là tổng cả nhóm hay của mỗi người?" | Câu hỏi lại + 2 nút "Tổng…" / "Mỗi người…" |
| Lời sửa khoản vừa ghi (`data.correction: true`, `data.correctionOf` = mã sự kiện cũ) | Tìm dòng có `Mã sự kiện` đó, ghi đè dòng, trả `SUCCESS` + `"corrected": true` | "Đã sửa: 100.000đ chia 5 người, mỗi người 20.000đ." |
| Đủ thông tin | Ghi một dòng vào sheet `Chia tiền`, trả `SUCCESS` | "Đã ghi 600.000đ chia 4 người, mỗi người 150.000đ." |
| OpenAI lỗi, kết quả sai mẫu, Sheet lỗi | `ERROR` + `aiReply` | Báo lỗi, giữ bản ghi để gửi lại |
| Gửi thử kết nối | `SUCCESS` | Gửi thử thành công |

Mọi câu trả lời cho ghi chú thật đều trả lại đúng `eventId` app gửi lên. Thiếu `eventId` thì app coi kết quả là không rõ.

## Cài đặt

1. Google Sheets: tạo bảng tính, thêm sheet tên `Chia tiền`, dòng 1 là tiêu đề: `Thời gian | Khoản | Tổng tiền | Người trả | Số người | Những ai | Mỗi người | Ghi chú | Mã sự kiện`.
2. Make → Create a new scenario → menu `...` → Import Blueprint → chọn `chia_tien_nhom_hoi_lai.json`.
3. Module **Nhận từ EveSense**: tạo webhook mới, chép địa chỉ.
4. Module **GPT-4o mini đọc ghi chú**: thay `DAN_KHOA_OPENAI_VAO_DAY` bằng key OpenAI của bạn (giữ chữ `Bearer ` phía trước). Dùng chung key với bộ chọn luồng trong app được.
5. Module **Ghi dòng vào sheet Chia tiền**, **Tìm dòng cần sửa (theo Mã sự kiện)** và **Sửa dòng đó**: kết nối tài khoản Google, chọn bảng tính ở bước 1 và sheet `Chia tiền`. Ở module tìm dòng, kiểm tra điều kiện là cột `I` (Mã sự kiện) bằng `{{1.data.correctionOf}}`.
6. Bật scenario (Scheduling: Immediately).
7. Trong app: Cài đặt → Nâng cao → Thêm kết nối → Make → dán địa chỉ webhook → Gửi thử.
8. Tab Mẫu → Chia tiền (hoặc Chi tiêu) → Thêm tác vụ → chọn kết nối vừa tạo. Ô "Dùng khi nào": `đi ăn chung, chia tiền với bạn bè`.

## Luồng hỏi lại

1. Gõ `ăn lẩu 600k` → Make trả `REVIEW_REQUIRED`: "Ai đã trả 600.000đ và chia cho mấy người?".
2. Chạm gợi ý hoặc điền form (Người trả, Số người chia) rồi xác nhận gửi.
3. App gửi lại, kèm lịch sử trò chuyện và `data.fields` đã xác nhận. GPT-4o mini chép nguyên giá trị người dùng đã điền, không sửa.
4. Đủ thông tin → ghi Sheet → `SUCCESS`.

## Sửa khoản vừa ghi

1. Gõ `đi chơi hết 20k nhóm 5 người` → Make đã ghi (hoặc hỏi "tổng hay mỗi người?").
2. Gõ tiếp `không phải, mỗi người 20k`. Bộ chọn luồng trong app nhận ra đây là lời sửa (nó được xem lượt vừa gửi), gửi lại đúng tác vụ cũ sau 3 giây (có "Hoàn tác"), kèm `data.correction: true`, `data.correctionOf` = mã sự kiện của khoản cũ và lịch sử chat.
3. GPT-4o mini trong Make lấy khoản cũ trong lịch sử, áp lời sửa: tổng 100.000đ, 5 người, mỗi người 20.000đ.
4. Make tìm dòng có `Mã sự kiện` cũ, ghi đè dòng đó (giữ nguyên mã cũ để sửa lần nữa vẫn tìm được), trả "Đã sửa: …".

Không tìm thấy dòng (dòng đã bị xoá, hoặc khoản cũ ghi ở bảng khác) thì Make dừng ở bước tìm và app nhận câu trả lời mặc định "Accepted".

Make không tự nhắn lên điện thoại; mọi câu hỏi lại đi trong câu trả lời của chính lần gọi webhook. Scenario cần chạy xong trong khoảng 25 giây.

## Giới hạn

- Chưa chạy thử trong tài khoản Make và Google thật. Test `__tests__/make-split-bill-blueprint.test.ts` chỉ kiểm cấu trúc, các nhánh và hợp đồng trả lời.
- Chỉ đọc chữ (ghi chú, lời nói đã chuyển thành chữ, lịch sử chat); ảnh không gửi sang OpenAI.
- Nếu Make báo module `Transform to JSON` hoặc filter cần chọn lại sau khi import, mở module đó và bấm OK để Make nạp lại cấu hình.
- Gửi lại sau khi đã `SUCCESS` sẽ thêm dòng mới; chưa có chống trùng theo `eventId`. Chỉ lời sửa (`data.correction`) mới ghi đè dòng cũ.
- `viec_can_lam_hoi_lai.json` có cùng nhánh sửa: tìm theo cột `G` (Mã sự kiện) của sheet `Việc cần làm`.
- Việc cần làm: nếu chỉ có ngày mà chưa có giờ (ví dụ "mai đi mua sữa"), AI để `when` là null và hỏi giờ. Router cũng hỏi lại khi `missing` chưa rỗng.

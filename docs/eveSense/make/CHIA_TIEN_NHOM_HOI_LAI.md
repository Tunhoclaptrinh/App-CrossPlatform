# Make: Chia tiền nhóm có hỏi lại

File: `chia_tien_nhom_hoi_lai.json`. Scenario nhận ghi chú từ EveSense, nhờ Gemini đọc ra tổng tiền, người trả và số người chia, rồi:

| Trường hợp | Make trả về app | App hiển thị |
|---|---|---|
| Thiếu tổng tiền, người trả hoặc số người | `REVIEW_REQUIRED` + `aiReply`, `suggestions`, `missing`, `fields`, `fieldSchema` | Câu hỏi lại, nút trả lời nhanh, form điền phần thiếu |
| Đủ thông tin | Ghi một dòng vào sheet `Chia tiền`, trả `SUCCESS` | "Đã ghi 600.000đ chia 4 người, mỗi người 150.000đ." |
| Gemini lỗi, kết quả sai mẫu, Sheet lỗi | `ERROR` + `aiReply` | Báo lỗi, giữ bản ghi để gửi lại |
| Gửi thử kết nối | `SUCCESS` | Gửi thử thành công |

Mọi câu trả lời cho ghi chú thật đều trả lại đúng `eventId` app gửi lên. Thiếu `eventId` thì app coi kết quả là không rõ.

## Cài đặt

1. Google Sheets: tạo bảng tính, thêm sheet tên `Chia tiền`, dòng 1 là tiêu đề: `Thời gian | Khoản | Tổng tiền | Người trả | Số người | Những ai | Mỗi người | Ghi chú | Mã sự kiện`.
2. Make → Create a new scenario → menu `...` → Import Blueprint → chọn `chia_tien_nhom_hoi_lai.json`.
3. Module **Nhận từ EveSense**: tạo webhook mới, chép địa chỉ.
4. Module **Gemini đọc ghi chú**: thay `DAN_KHOA_GEMINI_VAO_DAY` bằng khóa Gemini của bạn.
5. Module **Ghi dòng vào sheet Chia tiền**: kết nối tài khoản Google, chọn bảng tính ở bước 1.
6. Bật scenario (Scheduling: Immediately).
7. Trong app: Cài đặt → Nâng cao → Thêm kết nối → Make → dán địa chỉ webhook → Gửi thử.
8. Tab Mẫu → Chia tiền (hoặc Chi tiêu) → Thêm tác vụ → chọn kết nối vừa tạo. Ô "Dùng khi nào": `đi ăn chung, chia tiền với bạn bè`.

## Luồng hỏi lại

1. Gõ `ăn lẩu 600k` → Make trả `REVIEW_REQUIRED`: "Ai đã trả 600.000đ và chia cho mấy người?".
2. Chạm gợi ý hoặc điền form (Người trả, Số người chia) rồi xác nhận gửi.
3. App gửi lại, kèm lịch sử trò chuyện và `data.fields` đã xác nhận. Gemini chép nguyên giá trị người dùng đã điền, không sửa.
4. Đủ thông tin → ghi Sheet → `SUCCESS`.

Make không tự nhắn lên điện thoại; mọi câu hỏi lại đi trong câu trả lời của chính lần gọi webhook. Scenario cần chạy xong trong khoảng 25 giây.

## Giới hạn

- Chưa chạy thử trong tài khoản Make và Google thật. Test `__tests__/make-split-bill-blueprint.test.ts` chỉ kiểm cấu trúc, các nhánh và hợp đồng trả lời.
- Nếu Make báo module `Transform to JSON` hoặc filter cần chọn lại sau khi import, mở module đó và bấm OK để Make nạp lại cấu hình.
- Gửi lại sau khi đã `SUCCESS` sẽ thêm dòng mới; chưa có chống trùng theo `eventId`.

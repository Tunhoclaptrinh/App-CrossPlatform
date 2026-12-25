# Hướng dẫn và demo: chat có bộ chọn luồng — 24/12/2026

Chụp trên máy ảo Android (Pixel, 1080×2340), chế độ Cloud AI, bộ chọn luồng GPT-4o mini bật.
Ba luồng dùng để thử:

| Tác vụ trong app | Mô tả "Dùng khi nào" | Kết nối |
|---|---|---|
| So chi tieu | (mẫu Chi tiêu) | n8n trên máy Mac (`EveSense Demo Mac`) |
| Chia tien nhom | chia tiền với bạn bè | Make 1 — `chia_tien_nhom_hoi_lai.json` |
| Viec can lam | việc cần làm, lịch hẹn, nhắc việc có giờ giấc | Make 2 — `viec_can_lam_hoi_lai.json` |

## 1. Cài đặt một lần

1. **Key OpenAI:** Cài đặt → Nâng cao → Công cụ và mô-đun → Bộ chọn luồng AI → dán key → Lưu key → Kiểm tra key. Key chỉ nằm trong kho bảo mật của máy.
2. **Make:** với mỗi blueprint trong `docs/eveSense/make/`: Create scenario → `...` → Import Blueprint →
   - ô **Nhận từ EveSense**: chọn webhook (hoặc tạo mới, chép địa chỉ);
   - ô **GPT-4o mini đọc ghi chú**: header `Authorization` = `Bearer <key OpenAI>`;
   - ô **Ghi dòng vào sheet**: kết nối Google, chọn đúng bảng tính (Enter manually nếu không thấy trong danh sách) và đúng tab;
   - Save → bật **Active** → Scheduling **Immediately**.

   Thiếu một trong ba bước cuối thì webhook trả `410` (không có ai nghe) hoặc chỉ trả `Accepted` (không có câu trả lời).
3. **Trong app:** Cài đặt → Nâng cao → Thêm kết nối → Make → dán webhook → Gửi thử (phải ra "Kết nối thành công"). Tạo tác vụ từ mẫu, gán kết nối, viết một câu ở ô **Dùng khi nào**: router dựa vào câu này để phân biệt hai tác vụ cùng loại.

## 2. Các tình huống đã chạy (theo thứ tự)

| # | Bạn nhắn | App làm gì | Ảnh |
|---|---|---|---|
| 1 | (mở chat) | Màn trống: lời dẫn ngắn, "Làm lại như lần trước", **Gửi thẳng tới luồng** (chạm để chọn luồng trước khi nhắn). Tiêu đề ghi "AI chọn luồng", không ghi một nơi nhận mặc định. | ![](01-chat-trong.jpg) |
| 2 | `alo` | AI chào lại, gợi ý các luồng. Không gửi gì đi. | ![](02-chao-hoi.jpg) |
| 3 | `an trua 35k` | Chi tiêu cá nhân rõ ràng → chọn **So chi tieu**, hiện "Sắp gửi đến … · **Hoàn tác**" trong 3 giây. Lời chào vẫn nằm phía trên. | ![](03-chi-tieu-cho-3-giay.jpg) |
| 4 | (đợi) | Gửi n8n, hiện phản hồi "Đã ghi 35.000đ…". | ![](04-chi-tieu-da-ghi.jpg) |
| 5 | `an lau 500k` | Có thể là chi tiêu riêng hoặc chia tiền → AI **hỏi** "sổ chi tiêu hay chia tiền nhóm?". | ![](05-mo-ho-hoi-luong.jpg) |
| 6 | chạm **Chia tien nhom** | Gửi Make 1; Make thiếu người trả và số người → **hỏi lại**. | ![](06-make-hoi-lai.jpg) |
| 7 | `Nam tra, chia 4 nguoi` | Câu trả lời đi về Make 1 → ghi sheet "Chia tiền": 500.000đ chia 4, mỗi người 125.000đ. Câu hỏi chọn luồng và lựa chọn vẫn còn trong đoạn chat. | ![](07-tra-loi-make-da-ghi.jpg) |
| 8 | `mai 9h hop voi sep` | Chủ đề mới → AI chọn lại từ đầu → **Viec can lam** → Make 2 "Đã thêm vào Việc cần làm". | ![](08-chu-de-moi-viec.jpg) |
| 9 | `cafe 29k` khi **mất mạng** | AI không gọi được → báo rõ và cho chọn luồng; ghi chú không mất. | ![](09-mat-mang-chon-luong.jpg) |
| 10 | chạm luồng → Gửi | Không tới được nơi nhận → lưu hàng đợi trên máy, tự gửi lại khi có mạng, **đúng nơi nhận ban đầu**. | ![](10-mat-mang-xep-hang.jpg) |
| 11–13 | chữ 130% | Màn trống, câu hỏi chọn luồng, nhiều dòng: không nút nào bị che. (Ảnh 11 chụp trước khi rút gọn lời dẫn.) | ![](11-toi-chu-lon-trong.jpg) |
| 14–15 | tiếng Anh + giao diện tối | Chữ app đổi ngôn ngữ; `lunch with team 600k` → Chia tien nhom (có "team"). | ![](14-en-toi-trong.jpg) ![](15-en-toi-hoi-luong.jpg) |

Ảnh 15 chụp trước khi sửa blueprint: Make còn hỏi bằng tiếng Việt. Blueprint mới trả lời theo ngôn ngữ của ghi chú (cần import lại).

## 3. Quy tắc của luồng chat

- **Chào hỏi / hỏi kiến thức / nhờ viết code** → AI trả lời ngắn, nhắc app chỉ ghi chép; không gửi.
- **Rõ một luồng** → chọn và gửi sau 3 giây; gõ thêm, đổi luồng hoặc Hoàn tác thì dừng.
- **Mơ hồ** → hỏi kèm nút chọn; chọn xong mới gửi.
- **Workflow thiếu thông tin** → workflow hỏi lại; gõ trả lời như chat, câu trả lời về đúng workflow đó.
- **Đang bị hỏi mà gõ chuyện khác** → AI kiểm tra; khác luồng thì mở ghi chép mới, không gửi nhầm làm câu trả lời.
- **Sau khi gửi xong** → tin tiếp theo là ghi chép mới, chọn luồng lại; giá trị cũ không bị chép sang.
- **Lỗi** → mất mạng hay AI lỗi thì người dùng chọn luồng; nơi nhận lỗi thì giữ hàng đợi và gửi lại đúng nơi đó.

## 4. Lỗi tìm thấy và đã sửa trong đợt này

| Mức | Lỗi | Sửa |
|---|---|---|
| Cao | Mục trong hàng đợi không nhớ nơi nhận; gửi lại rơi vào "Make đầu tiên" (gửi sai đích, trả 410). | Mục hàng đợi lưu `connectionId`; gửi lại chỉ đi đúng đó. |
| Cao | Mất mạng: AI chọn luồng im lặng, ghi chú nằm đó không ai trả lời. | Báo rõ + nút chọn luồng. |
| Vừa | Chọn luồng qua câu hỏi của AI rồi nhắn chủ đề khác: vẫn bị khóa ở luồng cũ. | Lựa chọn đó chỉ áp cho một ghi chép. |
| Vừa | Sau khi gửi, câu hỏi chọn luồng biến mất khỏi đoạn chat. | Giữ lại, kể cả trong lượt cũ. |
| Vừa | Chào xong nhắn khoản chi: bị gộp vào lời chào. | Lời chào là một lượt riêng. |
| Vừa | AI tự chọn xong lại gọi OpenAI lần nữa ("Đang chọn luồng…" thừa). | Bỏ lượt gọi thừa. |
| Cao | Gõ tiếp ngay sau khi gửi xong: chữ đầu (hoặc cả câu) bị xóa khi Home quay về "Tự động". | Ghi chép mới do chat tự mở không bị đặt lại lần nữa. |
| Vừa | Chọn "So chi tieu" cho `an lau 500k` rồi AI vẫn hỏi "Tổng khoản này là bao nhiêu?". | Câu hỏi về số tiền mà ghi chú đã có đúng một số thì tự điền và gửi; trường đã có không bao giờ hỏi lại. |
| Vừa | AI hỏi "sổ hay chia tiền?", người dùng gõ câu trả lời thay vì chạm nút: câu hỏi biến mất khỏi đoạn chat. | Câu gõ lúc AI đang hỏi là câu trả lời; câu hỏi giữ đúng chỗ (cả khi AI hỏi tiếp câu khác và trong lượt đã xong). |
| Cao | Make đang hỏi "ai trả, mấy người?", người dùng nhắn câu lạc đề ("viết thuật toán…") hoặc "alo": câu đó bị gửi sang Make như câu trả lời, Make hỏi lại mãi. | Câu chào/lạc đề không gửi sang Make; AI trả lời ngay trong chat, câu hỏi của Make vẫn mở, câu trả lời thật sau đó vẫn vào Make (ảnh `16-lac-de-khi-make-hoi-lai.jpg`). |
| Vừa | "nho goi dien cho me" bị hỏi "lịch hẹn hay ghi chú?", nhắc tới luồng người dùng không có. | Câu hỏi chọn luồng luôn ghép từ tên luồng thật ("Lưu ghi chú này vào A hay B?"); prompt: chỉ một luồng hợp thì chọn luôn, ghi chú không có tiền không hợp luồng chi tiêu. |
| Thấp | Phải bấm nút gửi, Enter chỉ xuống dòng. | Enter là gửi (bàn phím máy tính và nút gửi của bàn phím ảo). |
| Thấp | Ở chat vẫn hiện "Đã điền … Bấm Gửi khi bạn sẵn sàng" dù app tự gửi. | Ẩn ở chế độ chat. |
| Thấp | `ăn trưa 35k` bị hỏi "sổ hay chia tiền". | Prompt `2026-12-24.1`: chi tiêu riêng thường ngày đi thẳng sổ cá nhân. |
| Thấp | Dòng "Đã chọn: X · X" lặp tên; lời dẫn bị cắt khi chữ lớn; tiêu đề hiện nơi nhận mặc định. | Gọn lại. |
| — | Chip "Ghi nhớ đồan lau 500k" | Không phải lỗi code: lần chạy thử trước gõ nhầm vào ô tên tác vụ. Đã xóa tác vụ thừa. |

## 5. Chưa làm / cần người dùng

- **Import lại cả hai blueprint Make** (bản mới: bỏ qua giá trị "null", không chép từ lịch sử, trả lời đúng ngôn ngữ). Make 2 cần chọn đúng bảng tính "Việc cần làm".
- App chưa có chỗ sửa/xóa tác vụ **không ghim**: chỉ tác vụ ghim mới có nút sửa ở Home.
- Kết nối "Make chia tien" (webhook cũ, trả 410) vẫn là nơi nhận mặc định của kiểu Hóa đơn ở Home; nên xóa hoặc thay.
- Chưa kiểm trên máy thật; độ mượt chuyển cảnh chưa đo.
- Ảnh/giọng nói trong chat chưa chạy lại trong đợt này.

## Tự kiểm lại toàn bộ luồng chat (24/12, chiều)

Chạy trên máy ảo, gửi thật tới Make/n8n. Ảnh `t*.jpg` cùng thư mục.

| # | Nhắn | Kết quả | Ảnh |
|---|------|---------|-----|
| 1 | `alo` | AI chào, gợi ý 3 luồng của bạn, không gửi gì | t1 |
| 2 | `dich giup t cau hello sang tieng nhat` | AI từ chối nhẹ, hỏi bạn muốn ghi gì | t2 |
| 3 | `an trua com tam 45k` | Tự chọn So chi tieu, tự gửi sau 3 giây, đích báo đã ghi | t3 |
| 4 | `an lau 600k` → gõ `chia tien nhom nha` | Hỏi sổ hay chia tiền; câu gõ là câu trả lời, câu hỏi giữ chỗ; Make hỏi ai trả | t4a, t4b |
| 5 | (Make đang hỏi) `hom nay troi dep nhi` | AI đáp trong chat, không gửi sang Make | t5 |
| 6 | `4 nguoi, Tuan tra` | Make ghi 600.000đ chia 4 người | t6 |
| 7 | (Make đang hỏi) `mai 9h hop voi sep` | Mở ghi chép mới, gửi vào Viec can lam | t7a, t7b |
| 8 | `nho goi dien cho me` | Trước: hỏi "lịch hẹn hay ghi chú?" (lỗi). Sau sửa: vào thẳng Viec can lam | t8a, t8b |
| 9 | `mua tap vo 22k` rồi bấm Hoàn tác | Không gửi; nháp còn nút Gửi | t9a |

Ghi nhận, chưa sửa: sau mọi khoản chi (cả khoản cá nhân) app vẫn hỏi "đặt nhắc chia tiền". Đây là tính năng có sẵn và có test giữ nguyên, nên để bạn quyết.

## Làm gọn giao diện chat (24/12, chiều)

Chỉ sửa trong màn chat (`MultimodalDialogueSheet`), dùng token có sẵn, không đụng Core.

| Trước | Sau |
|-------|-----|
| Dòng phụ dưới tiêu đề dài, xuống 2 dòng ("1 nội dung · AI chọn luồng · Cloud AI") | Một dòng, chỉ điều cần biết: "AI chọn luồng", "Đang chờ bạn trả lời", "Đã hoàn tất". Không lặp lại tên luồng đã có ở tiêu đề; chế độ xử lý xem ở Chi tiết |
| Nút trả lời (So chi tieu, Bỏ qua, Đặt nhắc…) trông như chữ thường | Viên bo tròn có viền nhạt, cùng một kiểu ở mọi chỗ (câu hỏi AI, gợi ý, nhắc chia tiền, luồng ở màn trống); vùng chạm vẫn đủ 44pt |
| "Đã chọn: X" và "Đổi" bị tách 2 dòng, lệch | Một hàng giữa: "Đã chọn: X **Đổi**" |
| Dấu "…" dưới mỗi tin nhắn cao 44pt, làm thưa đoạn chat | Nút nhỏ hơn, sát bong bóng, vùng chạm giữ nguyên nhờ hitSlop |
| Thẻ kết quả mở đầu bằng "Đích báo đã xử lý X (HTTP 200)" | Chỉ còn câu trả lời của luồng ("Đã ghi 600.000đ chia 4 người…"); nơi nhận và giờ đã nằm ở dòng trạng thái ngay trên |
| Nhãn "Nội dung lượt này" dưới tin cuối | "Đã xong" (không ghi "Đã gửi" vì có lượt chỉ lưu trên máy) |

Ảnh: `17-gon-u0-man-trong.jpg`, `17-gon-u1.jpg` (AI hỏi chọn luồng), `17-gon-u2.jpg` (đã chọn, Make hỏi lại), `17-gon-u3.jpg` (hoàn tất).

## Lỗi khi gõ bằng bàn phím (24/12, chiều)

| Lỗi | Nguyên nhân | Sửa |
|-----|-------------|-----|
| Tin "Đi ăn lẩu 600k" bị cắt chữ dòng dưới | Android đo một số chữ có dấu chồng ("ẩ") hẹp hơn lúc vẽ, chữ cuối bị đẩy xuống dòng mà bong bóng không đủ cao | Thêm một dấu cách cuối khi hiển thị trên Android (`bubbleText`), dấu cách được phép tràn dòng nên chữ cuối có đủ chỗ |
| Bấm Enter khi gõ Telex thì tin bị gửi 2 lần | Gboard báo Enter 2 lần (chốt chữ, rồi gửi) | Mỗi lần Enter chỉ gửi một lần, chờ bàn phím chốt chữ rồi mới gửi |
| Đang chờ luồng trả lời, chat tự đóng khi bấm Enter/phím cách | Ô nhập bị khoá lúc gửi, con trỏ bàn phím nhảy sang nút Đóng | Ô nhập không khoá lúc gửi (chỉ chặn gửi tiếp); mở chat là con trỏ nằm sẵn trong ô; sau Enter con trỏ quay lại ô |
| Lúc đang gửi vẫn hiện "Gửi đến … + nút xoay" | Hàng gửi tay không ẩn khi đang gửi | Ẩn hàng đó khi đang gửi; đã có bong bóng "Đang chờ … trả lời" |

Ảnh `18-ban-phim-tron-luong.jpg`: cả luồng chỉ dùng bàn phím (gõ, Enter, gõ câu trả lời, Enter), Make ghi 200.000đ chia 3 người.

## Sửa khoản vừa ghi (24/12, chiều)

Tình huống: người dùng gõ "đi chơi hết 20k nhóm 5 người", sau đó nhắn thêm "không phải, tổng 100k mỗi người bỏ 20k". Trước đây câu sau bị coi là một khoản mới.

- Bộ chọn luồng nhận lượt vừa ghi (`previous_capture`) và trả `corrects_previous`. Khi câu mới là lời sửa, app gửi `data.correction: true` kèm `data.correctionOf` (mã sự kiện của dòng cũ).
- Make tìm dòng có Mã sự kiện đó và ghi đè, không thêm dòng mới. Câu trả lời bắt đầu bằng "Đã sửa:".
- Khi số tiền không rõ là tổng hay của mỗi người, Make hỏi lại trước khi ghi.

Đã thử trên máy ảo: hỏi lại "tổng hay mỗi người", ghi 20.000đ, rồi sửa thành tổng 100.000đ, mỗi người 20.000đ.

![Sửa khoản vừa ghi](19-sua-luot-vua-ghi.jpg)

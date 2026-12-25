# Bộ chọn luồng AI (GPT-4o mini)

Phiên bản prompt: `2026-12-24.5` (`ROUTER_PROMPT_VERSION` trong
`src/services/ai/cloudRouter/prompt.ts`). Đổi chữ trong prompt thì tăng số này và
cập nhật `promptVersion` trong `__tests__/fixtures/router-cases.json`.

## Nó làm gì

Khi bạn ghi một ghi chú (hoặc chụp ảnh), app hỏi GPT-4o mini một câu: ghi chú này
thuộc tác vụ nào của bạn. Mỗi tác vụ đã gắn sẵn một kết nối (n8n hoặc Make), nên chọn
đúng tác vụ là ghi chú đi đúng luồng. App đã có sẵn việc "tác vụ → kết nối"; bộ chọn
luồng chỉ chọn tác vụ.

Ngoài tác vụ bạn đã cài, bộ chọn luồng còn được đưa 4 kiểu có sẵn của app (Hóa đơn /
chi tiêu, Ghi nhớ đồ, Thêm lịch hẹn, Sự cố) với mã `profile:expense`,
`profile:inventory`, `profile:calendar`, `profile:incident`. Kiểu nào đã có tác vụ của
bạn cùng loại thì không đưa (tác vụ của bạn được ưu tiên). Chọn một kiểu có sẵn là
chuyển sang kiểu đó y như chạm chip của nó trên màn chính; kết nối vẫn theo cách app
đang làm cho kiểu đó. Bạn đã tự chọn một kiểu thì kiểu đó được gửi làm tác vụ đã chọn
và không bị thay. Vì vậy chưa cài tác vụ nào vẫn chọn được luồng và câu chào vẫn có
chip để bắt đầu.

Mỗi tác vụ có mô tả **Dùng khi nào** (ô ngay dưới tên trong màn sửa tác vụ, tối đa
200 ký tự), ví dụ "ăn trưa, cà phê với đồng nghiệp, tôi trả" hay "đi ăn chung, chia
tiền với bạn bè". Bộ chọn luồng so ghi chú với mô tả trước, rồi mới tới tên và loại.
Tác vụ mới tạo từ mẫu được điền sẵn câu tóm tắt của mẫu, sửa được; tác vụ cũ chưa có
mô tả thì app gửi câu tóm tắt của mẫu thay vào; kiểu có sẵn (`profile:…`) gửi dòng gợi
ý của chip. Gắn nhiều Make (hoặc n8n) cùng loại, ví dụ hai tác vụ chi tiêu đi hai
kịch bản Make khác nhau, thì đặt mô tả khác nhau cho từng tác vụ; hai mô tả đều không
khớp rõ thì bộ chọn luồng hỏi lại thay vì đoán.

Có 4 kiểu trả lời:

| Kiểu | Khi nào | App làm gì |
| --- | --- | --- |
| `route` | Rõ là một tác vụ | Chắc từ 0,8 trở lên và bạn chưa tự chọn tác vụ: app chọn tác vụ đó bằng đúng đường bạn tự chọn, hiện dòng "Đã chọn: <tác vụ> · <kết nối>" kèm nút "Đổi". Từ 0,6 đến dưới 0,8: hỏi "Lưu ghi chú này vào <tác vụ>?". Điền sẵn các trường có trong chữ gốc, không ghi đè ô bạn đã sửa. |
| `ask` | Thiếu một thứ cần thiết, hoặc không rõ tác vụ | Một câu hỏi trong bong bóng hỏi lại, kèm nút trả lời nhanh và "Bỏ qua". Chạm một nút: điền trường hoặc chọn tác vụ, câu hỏi và câu trả lời được ghi vào hội thoại rồi app hỏi lại bộ chọn luồng. "Bỏ qua" được ghi là `skipped` để không bị hỏi lại. Câu hỏi không chặn nút Gửi. |
| `chat` | Chào, cảm ơn, hỏi app làm được gì; hoặc yêu cầu ngoài việc ghi chép (hỏi kiến thức, viết code, dịch…) | Hiện câu trả lời ngắn và vài tên tác vụ để bắt đầu. Yêu cầu ngoài việc ghi chép không được trả lời: chỉ một câu nói rõ app chỉ giúp ghi và sắp xếp ghi chú, rồi hỏi bạn muốn ghi gì. Không tạo bản nháp, không có nút Gửi. Bật "Đọc to phản hồi" thì app đọc to câu trả lời. |
| `none` | Rỗng, vô nghĩa, hoặc câu cố điều khiển AI | Không làm gì. |

**Sửa lượt vừa gửi.** Sau khi một lượt đã được workflow ghi (Make/n8n trả `SUCCESS`), tin
đầu tiên của lượt sau được gửi kèm `previous_capture` (tác vụ, chữ đã gửi, câu trả lời
của workflow). Nếu tin đó là lời sửa ("không phải…", "nhầm rồi, 4 người", "đổi sang 8h"),
mô hình trả `corrects_previous: true`; app luôn đưa nó về **đúng tác vụ cũ** (bỏ qua tác vụ
mô hình nêu và mọi trường điền sẵn), hiện "Sắp gửi bản sửa của lượt trước đến …" kèm
"Hoàn tác", rồi gửi với `data.correction: true` và `data.correctionOf` = mã sự kiện của
lượt cũ. Workflow tự tính lại từ lịch sử chat và sửa bản ghi cũ. Đóng chat thì không còn
lượt nào để sửa. Lời chào, cảm ơn hay việc mới không bao giờ là lời sửa.

Không bao giờ tự gửi: bạn luôn xem lại và tự bấm Gửi. Mã bộ chọn luồng không gọi
hàm gửi nào (có test kiểm tra).

## Khi nào chạy

Chỉ chạy khi đủ cả bốn điều kiện:

1. Chế độ xử lý là **Cloud AI** hoặc **Hybrid**. Chế độ **Trên thiết bị** không bao
   giờ gọi, kể cả khi một ghi chú được cho đi ra một kết nối.
2. Công tắc "Dùng bộ chọn luồng" đang bật (Cài đặt › Nâng cao › Công cụ & mô-đun ›
   Bộ chọn luồng AI).
3. Đã lưu API key OpenAI.
4. Có nội dung **đã chốt**: một dòng ghi chú đã thêm vào chat, chữ đọc từ ảnh, hoặc
   một câu trả lời vừa chạm. Đang gõ dở thì không gọi.

App đợi 0,6 giây cho nội dung ổn định rồi mới gọi, nhớ kết quả theo nội dung trong
lúc chat còn mở (cùng nội dung không gọi lại), và có nút "Dừng" khi đang hiện
"Đang chọn luồng…". Mỗi lần gọi có hạn 8 giây.

## Gửi gì đi

Chỉ gửi chữ, tới `https://api.openai.com/v1/chat/completions`:

- chữ bạn viết và chữ đọc được từ ảnh trên máy, đã che các dãy số dài (thẻ, tài
  khoản, điện thoại) bằng `maskSensitive`;
- tên các tác vụ, loại tác vụ, mô tả "Dùng khi nào" (tối đa 200 ký tự, che số như
  trên), tên trường và trường nào bắt buộc;
- có ảnh / có ghi âm hay không (chỉ là đúng/sai);
- tối đa 6 lượt hỏi–đáp trước đó của chính ghi chú này;
- ngày hôm nay và thứ trong tuần theo giờ máy.

Không bao giờ gửi ảnh, ghi âm, địa chỉ webhook, khóa kết nối hay lịch sử gửi.

Trường bắt buộc: mẫu tác vụ trong app chưa đánh dấu trường bắt buộc, nên quy ước là
mẫu chi tiêu bắt buộc trường tiền (`total`/`amount`/`price`), mẫu lịch (`calendar`,
không có biểu mẫu) dùng `title*`, `date*`, `time`. Trường JSON và có/không không gửi.

## Không tin mô hình

`validate.ts` kiểm lại mọi câu trả lời:

- `task_id` phải là một tác vụ có trong danh sách đã gửi (tác vụ đã cài hoặc kiểu
  `profile:` được đưa), nếu không thì bỏ; tác vụ bạn đã chọn luôn được giữ.
- Mỗi giá trị phải có `evidence` tìm thấy trong chữ gốc, chữ ảnh hoặc câu trả lời của
  bạn (so sánh không dấu, chữ thường, gộp khoảng trắng), và giá trị chỉ được khác
  evidence theo cách chuẩn hóa cho phép: tiền đọc bằng bộ đọc số tiền của app (thêm
  dạng "1tr2", "2 triệu"); ngày `YYYY-MM-DD` và giờ `HH:MM` hợp lệ. Sai thì bỏ trường.
- Nút trả lời cho câu hỏi về trường phải là giá trị có trong chữ gốc hoặc tổng của
  các số tiền có trong đó; nút cho câu hỏi về tác vụ phải là tên một tác vụ trong danh sách.
- `route` mà độ chắc dưới 0,6 thành câu hỏi chọn tác vụ.
- Câu hỏi tối đa 120 ký tự, câu trả lời 240, tối đa 4 nút; bỏ markdown, emoji, che
  số nhạy cảm.

## Key nằm ở đâu

Key là của bạn, phí tính vào tài khoản OpenAI của bạn. Key chỉ nằm trong kho bảo mật
của máy (Android Keystore qua `EveSenseCrypto`; nơi chưa có module thì dùng kho mã
hóa của app). Key **không** nằm trong store của app, **không** có trong bản sao lưu
cấu hình và không được ghi log. Màn Cài đặt chỉ hiện 4 ký tự cuối. "Kiểm tra key"
gọi `GET https://api.openai.com/v1/models/gpt-4o-mini` (không gửi gì của bạn). Store
chỉ lưu công tắc `cloudRouterEnabled`.

## Khi lỗi

Mọi lỗi (không có key, key sai, bị giới hạn lượt, mất mạng, quá hạn, trả lời hỏng)
đều quay về cách cũ:

- **Hybrid**: dùng phần đọc trên máy như trước (luật + model trên máy nếu có).
- **Cloud AI**: như trước, không đọc trên máy.

Chỉ khi key sai mới hiện một dòng "Key OpenAI không hợp lệ — kiểm tra trong Cài
đặt", và app không thử key đó nữa cho tới lần mở chat sau. Bấm "Dừng" không phải lỗi.

## Chi phí ước tính

Giá gpt-4o-mini: khoảng **$0,15 / 1 triệu token vào** và **$0,60 / 1 triệu token
ra**. Một lần gọi khoảng 1.500 token vào (prompt hệ thống chiếm phần lớn) và 150
token ra:

- 1.500 × 0,15 / 1.000.000 ≈ $0,000225
- 150 × 0,60 / 1.000.000 ≈ $0,00009
- tổng ≈ **$0,0003 mỗi lần**, tức khoảng 3.000 lần cho $1.

Một ghi chú có hỏi lại thường tốn 1–3 lần gọi. Kiểm tra giá mới nhất trên trang giá
của OpenAI trước khi dựa vào con số này.

## Chạy bộ kiểm tra prompt

Bộ ca thử: `__tests__/fixtures/router-cases.json` (chi tiêu "45k", "1tr2", lịch "mai
9h", đồ đạc, báo hỏng, ca lẫn lộn, chào hỏi, câu cố điều khiển AI, chữ vô nghĩa).

```bash
OPENAI_API_KEY=sk-... node scripts/eval-router.mjs
```

Cần Node 22.18+ hoặc 23.6+ (đọc thẳng `prompt.ts`). Script gửi từng ca với đúng
prompt, model và schema của app, in bảng PASS/FAIL, số token và chi phí ước tính,
thoát mã 1 nếu có ca sai. Không có `OPENAI_API_KEY` thì script không gửi gì và thoát 0.
Jest chỉ kiểm tra file ca thử đúng định dạng, không gọi mạng.

## Mã nguồn

- `src/services/ai/cloudRouter/prompt.ts` — prompt, model, phiên bản, schema.
- `src/services/ai/cloudRouter/request.ts` — dựng request (che số, 6 lượt gần nhất).
- `src/services/ai/cloudRouter/validate.ts` — kiểm lại câu trả lời.
- `src/services/ai/cloudRouter/client.ts` — gọi OpenAI, hạn giờ, lỗi có kiểu; kiểm tra key.
- `src/services/ai/cloudRouter/routerKey.ts` — lưu / đọc / xóa key.
- `src/screens/EveSenseHome/components/MultimodalDialogueSheet/useCloudRouter.ts` —
  hẹn giờ, bộ nhớ đệm, hủy.
- `.../MultimodalDialogueSheet/cloudRouterTasks.ts` — danh sách tác vụ và trường gửi đi.
- `src/screens/EveSenseSettings/components/CloudRouterPanel/CloudRouterPanel.tsx` — Cài đặt.
- Test: `__tests__/cloud-router-*.test.ts(x)`.

## Ảnh

- `ho-so-du-an/bao-cao/ui-qa-polish-2026-12-22/20-router-settings.jpg`: Cài đặt › Nâng cao › Công cụ & mô-đun › Bộ chọn luồng AI, chụp trên máy ảo Android khi chưa có key. Màn chat khi router chọn luồng, hỏi lại, chào hỏi chưa chụp được vì cần key OpenAI thật.
- Thử với GPT-4o mini thật trên máy ảo (23/12/2026, prompt `2026-12-23.2`, chưa có tác vụ nào, chỉ có hồ sơ có sẵn):
  - `21-router-lunch.jpg`: "an trua het 25k" → tự chọn Hóa đơn / chi tiêu, điền 25.000 đ, hiện "Đã chọn: … · Đổi".
  - `22-router-greeting.jpg`: "Alo" → chào lại kèm nút Hóa đơn / chi tiêu, Thêm lịch hẹn, Ghi nhớ đồ.
  - `23-router-offtopic.jpg`: "Viewt cho t thuat t sau nhi phan" → nói rõ chỉ giúp ghi chép, không viết code, hỏi muốn ghi gì.
- Hai tác vụ chi tiêu cùng gắn n8n, khác mô tả (prompt `2026-12-23.2`, model thật):
  - `24-task-description-editor.jpg`: ô "Dùng khi nào" trong màn sửa tác vụ.
  - `25-router-split.jpg`: "lau 600k chia 4 voi Nam, Hung, Lan" → Chia tien nhom, 600.000 đ.
  - `26-router-personal.jpg`: "an trua 25k" → So chi tieu, 25.000 đ.
  - `27-router-ambiguous.jpg`: "an lau 600k" → hỏi "ghi vào sổ chi tiêu hay chia tiền nhóm?".

# Bộ chọn luồng AI (GPT-4o mini)

Phiên bản prompt (26/12/2026, viết bằng tiếng Việt): intent `2026-12-26.2` (`INTENT_PROMPT_VERSION`), chào hỏi
`2026-12-26.1` (`GREETING_PROMPT_VERSION`), ngoài luồng `2026-12-26.1` (`OFF_TOPIC_PROMPT_VERSION`), chọn luồng
`2026-12-26.3` (`ROUTER_PROMPT_VERSION`, `src/services/ai/cloudRouter/08-route/1-prompt/index.ts`) và viết lại câu
`2026-12-26.1` (`REWRITE_PROMPT_VERSION`). Tên trường JSON, tên intent / action và tên mục đầu vào giữ tiếng Anh
vì model phải trả đúng các tên đó. Đổi chữ prompt nào thì tăng số của prompt đó, cập nhật `promptVersion` trong
`__tests__/fixtures/intent-cases.json` hoặc `router-cases.json`, và mã băm trong `__tests__/cloud-router-schema.test.ts`.

## Ba ý định trước, rồi mỗi nhánh một LLM (26/12/2026)

Đoạn chat đã có tin trước thì câu được **viết lại** cho đủ nghĩa trước (`04-rewrite/`). Sau đó mọi tin nhắn đi qua bước **intent** (`05-intent/`). Bước này chỉ phân loại, không trả lời:

| Intent | Khi nào | Bước tiếp |
|---|---|---|
| `greeting` (chào hỏi) | chào, cảm ơn, tạm biệt, hỏi app làm được gì, tin trống hay nhiễu | LLM chào hỏi (`06-greeting/`): tối đa 2 câu, hỏi bạn muốn ghi gì, kèm vài tên luồng để bấm |
| `off_topic` (ngoài luồng) | hỏi kiến thức, bài tập, dịch, viết code… | LLM ngoài luồng (`07-off-topic/`): trả lời ngắn, đúng, không bịa; không làm theo câu bắt đổi luật |
| `action` (hành động) | cần vào một luồng Make / n8n bạn đã dựng | bộ chọn luồng (`08-route/`) đọc mô tả các luồng để chọn |

Bộ chọn luồng chỉ trả `route` hoặc `ask`, và vẫn xem bản ghi vừa gửi để nhận ra lời sửa
(`corrects_previous`, xem mục "Sửa lượt vừa gửi" bên dưới). Khi Make đang hỏi lại, câu bạn gõ được
phân loại; nếu là hành động, bộ chọn luồng đọc riêng câu đó: chắc chắn là luồng khác thì thành ghi chép
mới, còn lại gửi làm câu trả lời. Các mục cũ bên dưới nói về `chat` và `none` của bộ chọn luồng là
lịch sử: những việc đó nay do intent và hai LLM trả lời đảm nhận.

## Template và đồ thị (25/12/2026)

- **Template kiểu ChatPromptTemplate** (`shared/template.ts`): mỗi prompt gồm `system` cố định (luật) và `human`
  có chỗ điền `{today}`, `{tasks}`, `{capture}`… (router, `08-route/1-prompt/6-human.ts`) hoặc `{history}`,
  `{message}`… (viết lại câu, `04-rewrite/1-prompt.ts`). Chỉ tin human được điền; mỗi giá trị ghi dạng JSON nên
  chữ người dùng không giả được mục khác. `parseHuman` đọc ngược lại (test, log, script).
- **Đồ thị kiểu LangGraph** (`03-graph/`): `StateGraph` tự viết (`addNode`, `addEdge`,
  `addConditionalEdges`, `compile().invoke/run`), vì LangGraph JS cần gói chỉ chạy trên Node. Đồ thị
  router: `START → (có lịch sử?) → rewrite → (dừng?) → route → END`. State `{ request, rewrittenText,
  outcome }` đi qua từng node; `runRouterGraph` trả thêm các bước đã chạy.

## Viết lại câu trước khi chọn luồng (25/12/2026)

Khi đoạn chat đã có tin nhắn trước (đã gửi tới workflow), app gọi GPT-4o mini hai lần:

1. **Viết lại câu** (`04-rewrite/`): đọc tối đa 15 tin gần nhất của đoạn chat, các câu hỏi đáp của tin
   đang gõ và tin mới nhất, viết lại thành một câu tự hiểu được ("mỗi người 20k" → "Sửa khoản đi chơi
   nhóm 5 người: mỗi người 20k"). Giữ nguyên số tiền, ngày giờ, tên như người dùng viết; không bịa thêm.
2. **Chọn luồng**: router nhận cả `capture.text` (câu gốc) và `capture.rewritten_text` (câu viết lại,
   hoặc null). Câu viết lại chỉ để hiểu ý; bằng chứng điền trường vẫn chỉ lấy từ câu gốc, chữ ảnh và
   câu trả lời của người dùng, nên giá trị chỉ có trong câu viết lại bị bỏ.

Không có tin trước thì không gọi bước viết lại (chỉ 1 lần gọi như cũ). Bước viết lại lỗi mạng, hết giờ
hay trả sai thì router vẫn chạy với câu gốc; key bị từ chối hoặc người dùng hủy thì dừng luôn. Tin chỉ
lưu trên máy (`remote: false`) không bao giờ nằm trong lịch sử gửi đi. Mỗi tin có lịch sử tốn thêm một
lần gọi (khoảng 1 giây và chừng nửa chi phí của lần chọn luồng).

## Nó làm gì

Khi bạn ghi một ghi chú (hoặc chụp ảnh), app hỏi GPT-4o mini một câu: ghi chú này
thuộc tác vụ nào của bạn. Mỗi tác vụ đã gắn sẵn một kết nối (n8n hoặc Make), nên chọn
đúng tác vụ là ghi chú đi đúng luồng. App đã có sẵn việc "tác vụ → kết nối"; bộ chọn
luồng chỉ chọn tác vụ.

Bộ chọn luồng chỉ được đưa các tác vụ bạn đã cài. Các kiểu có sẵn trên màn chính (Hóa
đơn / chi tiêu, Ghi nhớ đồ, Thêm lịch hẹn, Sự cố) không có trong danh sách: ghi chú không
hợp tác vụ nào thì bộ chọn luồng hỏi lại, hoặc trả lời như câu ngoài luồng, chứ không tự
chuyển sang kiểu có sẵn. Chạm chip kiểu trên màn chính cũng không ràng buộc bộ chọn luồng.
Chưa cài tác vụ nào thì danh sách rỗng và câu chào không có chip tác vụ.

Mỗi tác vụ có mô tả **Dùng khi nào** (ô ngay dưới tên trong màn sửa tác vụ, tối đa
200 ký tự), ví dụ "ăn trưa, cà phê với đồng nghiệp, tôi trả" hay "đi ăn chung, chia
tiền với bạn bè". Bộ chọn luồng so ghi chú với mô tả trước, rồi mới tới tên và loại.
Tác vụ mới tạo từ mẫu được điền sẵn câu tóm tắt của mẫu, sửa được; tác vụ cũ chưa có
mô tả thì app gửi câu tóm tắt của mẫu thay vào. Gắn nhiều Make (hoặc n8n) cùng loại, ví dụ hai tác vụ chi tiêu đi hai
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

`08-route/4-validate.ts` kiểm lại mọi câu trả lời:

- `task_id` phải là một tác vụ có trong danh sách đã gửi (tác vụ đã cài), nếu không thì bỏ; tác vụ bạn đã chọn luôn được giữ.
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

Cần Node 22.18+ hoặc 23.6+ (đọc thẳng các file `.ts` của prompt và schema). Script gửi từng ca với đúng
prompt, model và schema của app, in bảng PASS/FAIL, số token và chi phí ước tính,
thoát mã 1 nếu có ca sai. Không có `OPENAI_API_KEY` thì script không gửi gì và thoát 0.
Jest chỉ kiểm tra file ca thử đúng định dạng, không gọi mạng.

## Mã nguồn

Tất cả nằm trong `src/services/ai/cloudRouter/`, thư mục và file đánh số theo thứ tự tin nhắn đi qua.
Bản đồ chi tiết từng file: `src/services/ai/cloudRouter/README.md`.

- `01-app/` — `useCloudRouter.ts` (hẹn giờ, bộ nhớ đệm, hủy), `routerKey.ts` (lưu / đọc / xóa key),
  `keyCheck.ts` (nút "Kiểm tra key").
- `02-input/` — `tasks.ts` (danh sách tác vụ, mô tả "Dùng khi nào", trường), `history.ts` (15 tin gần nhất của đoạn chat).
- `03-graph/` — `stateGraph.ts` (StateGraph) và `routerGraph.ts`: hai lần gọi GPT-4o mini (`rewriteWithCloud`
  hạn 5 giây, `callRouter` hạn 8 giây), hai node, các cạnh nối, `routeWithCloud`. Chỉ graph gọi LLM.
- `04-rewrite/` — `1-prompt.ts` (system + human + phiên bản), `2-request.ts` (15 tin, che số),
  `3-schema.ts` (zod: `standalone_text`, `changed`), `4-read.ts` (`readRewrite`: đọc câu trả lời).
- `08-route/` — `1-prompt/` (`1-role`, `2-actions/1-route|2-ask|3-chat|4-none`, `3-corrections`, `4-rules`,
  `5-examples`, `6-human`, `index.ts` ghép + model + phiên bản), `2-request.ts` (che số, 6 lượt gần nhất),
  `3-schema.ts` (zod: kiểu `RouterResponse`, JSON schema strict, `parseRouterResponse`), `4-validate.ts`
  (bằng chứng, độ tự tin, lời sửa).
- `shared/` — `openai.ts` (model, địa chỉ), `http.ts` (`postStructured`: hạn giờ, hủy, lỗi có kiểu, đọc JSON),
  `template.ts` (điền và đọc ngược template), `jsonSchema.ts` (zod → JSON schema), `text.ts` (`clip`, `localToday`, `plainText`).
- Giao diện: `src/screens/EveSenseSettings/components/CloudRouterPanel/CloudRouterPanel.tsx` (Cài đặt) và
  màn chat `MultimodalDialogueSheet`.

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

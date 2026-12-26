# Quy Chuẩn Lập Trình & Bảo Trì (Code Conventions & Maintenance Rules)

Các góc bo và nút trong màn chat ghi nhận dùng style cục bộ. Nút trường bản nháp cho phép xuống dòng và giữ nhãn trợ năng cùng vùng chạm khi chữ lớn.

Gateway Auth (Node/CJS, đã tách khỏi `app/` sang `server/auth-gateway/` thuộc repo `EveSense-Gateway`; `/server/` và `/deploy/` bị ignore trong `app/.gitignore`) xác thực mã và khóa thiết bị trong registry của workflow trên mỗi lần gửi. Cấu hình qua `server/auth-gateway/.env` (mẫu `.env.example`), chạy bằng `npm start` (`--env-file-if-exists=.env`) hoặc `pnpm run auth-gateway:dev`. Một workflow có một webhook đích riêng. Phiên Google dùng chung trong cùng Gateway, quyền và khóa thiết bị giới hạn theo workflow. Bản sao cấu hình giữ kết nối và các tác vụ tham chiếu, bỏ thông tin xác thực ghép nối và `accountOwner` để mỗi máy được cấp mã riêng và không dính tài khoản cũ khi khôi phục.

Trang `/dashboard` giữ cùng tiền tố với API Gateway. Trang web và app dùng phiên Google của `GATEWAY_OWNER_EMAIL` để quản trị Gateway. Giữ bearer trong bộ nhớ của trang và chỉ giữ mã hoàn tất OAuth tạm thời trong `sessionStorage` khi trình duyệt chuyển trang. Bản xem trước HTTP chỉ phục vụ giao diện. Hiển thị dữ liệu thiết bị bằng nút văn bản hoặc thuộc tính văn bản của DOM.

Mã QR lời mời được tạo cục bộ trong Gateway từ link ghép nối và chỉ trả cùng phản hồi quản trị. Dùng tệp PNG dạng data URL để tránh đưa link mời vào URL ảnh hoặc gửi qua dịch vụ QR bên ngoài.

Trong app, nút Chia sẻ lời mời hiển thị link. Đặt dòng QR code ngay trên link, mở ảnh QR trong bảng riêng khi người dùng bấm và giữ nội dung chia sẻ khi đóng bảng.

Lời mời Gateway gắn một Gmail đã xác minh với một yêu cầu thiết bị trong workflow. Chỉ lưu kết nối gửi sau khi Gateway xác nhận chủ nhóm đã cấp sẵn quyền trong lời mời hoặc đã duyệt yêu cầu. Nếu có đúng một kết nối chưa ghép với cùng địa chỉ gửi, hoàn tất ghép trên kết nối đó để giữ đích của hàng đợi và tác vụ. Thu hồi theo mã máy và xóa toàn bộ thiết bị của tài khoản là hai thao tác riêng trong cùng workflow.

Trục xuất xóa bản ghi thiết bị và các lời mời đã gắn với chúng. Lời mời chưa xác minh giữ thời hạn ban đầu. Xóa dấu chặn email cũ khi nâng cấp mà không khôi phục khóa thiết bị trước đây. Email xác minh quyền gửi của EveSense, độc lập với quyền truy cập bảng tính.

Gateway trả mã lỗi ngắn cho các lỗi cấu hình gửi email đã biết. App dịch mã này trong màn ghép nối. Không chuyển phản hồi thô của nhà cung cấp email vì có thể chứa địa chỉ người nhận.

Thẻ Gateway dùng loại thiết bị được khai báo khi ghép nối, hoặc suy từ tên khi thiếu dữ liệu cũ. Hiện tên Gateway trong thẻ để định danh nơi gửi. Dùng toàn bộ mã máy trong hộp xác nhận thu hồi. Lịch sử và yêu cầu chờ duyệt nằm ngoài số thiết bị được cấp quyền.

Ô email mời nằm gần đầu màn quản lý Gateway. Dùng viền rõ, nhãn và gợi ý định dạng email ngay trong ô để dễ tìm trên nền sáng hoặc tối.

Quản lý thiết bị theo Gateway và đặc tả trong `doc_BA/07_API_Data_EveSense.md`. Phiên quản trị trong app dùng HTTPS, khóa người dùng nhập nằm trong bộ nhớ của màn hình và được xóa khi đóng. Dùng ID đầy đủ để nhận diện máy. Sau thu hồi, đọc lại danh sách từ Gateway. Chỉ chia sẻ link ghép nối do đúng Gateway trả về. Trang quản trị web mở ở `/dashboard` trên cùng máy chủ, không đính kèm khóa.

## Bộ chọn luồng GPT-4o mini — 22/12/2026

- Chỉ Cloud AI và Hybrid, không bao giờ "Trên thiết bị"; chỉ đọc nội dung đã chốt
  (dòng đã thêm, chữ ảnh, câu trả lời), không đọc chữ đang gõ. Chi tiết:
  `docs/eveSense/BO_CHON_LUONG_GPT4O_MINI.md`.
- `src/services/ai/cloudRouter/` chia thư mục đánh số theo thứ tự tin nhắn đi qua: `01-app`, `02-input`,
  `03-graph`, `04-rewrite`, `05-intent`, `06-greeting`, `07-off-topic`, `08-route`, `shared` (bản đồ ở `cloudRouter/README.md`). File mới đặt đúng bước
  và giữ số thứ tự.
- Ý định (26/12/2026): có lịch sử chat thì `04-rewrite` viết lại câu trước, rồi mọi tin đi qua `05-intent`, đúng 3 intent, không có loại con: `greeting`
  (chào hỏi, `06-greeting` trả lời), `off_topic` (ngoài luồng, `07-off-topic` trả lời), `action` (`08-route` nạp mô tả các luồng Make / n8n và chọn; lời sửa bản ghi trước cũng do
  `08-route` nhận ra qua `previous_capture`). Mỗi bước một prompt riêng, có phiên bản và mã băm ghim
  trong `__tests__/cloud-router-schema.test.ts`; không thêm lại `chat` hay `none` vào prompt chọn luồng.
- Prompt chọn luồng nằm ở `cloudRouter/08-route/1-prompt/`, mỗi mục một file đánh số (`1-role`, `2-actions/1-route|2-ask`,
  `3-corrections`, `4-rules`, `5-examples`, `6-human`), `index.ts` ghép theo thứ tự số; chỉ có `route` và `ask`. Đổi chữ thì tăng
  `ROUTER_PROMPT_VERSION` và mã băm trong `__tests__/cloud-router-schema.test.ts`.
- Câu trả lời của router khai báo một lần bằng zod ở `cloudRouter/08-route/3-schema.ts` (như response model của
  FastAPI): từ đó sinh kiểu `RouterResponse`, JSON schema strict gửi OpenAI và bước đọc câu trả lời.
  Thêm/bớt trường chỉ sửa ở đó; luật nghĩa (bằng chứng, độ tự tin, lời sửa) vẫn ở `08-route/4-validate.ts`.
- Mọi logic AI của bộ chọn luồng nằm trong `src/services/ai/cloudRouter/`: prompt, bước viết lại câu,
  schema, gọi OpenAI, kiểm tra câu trả lời, key, danh sách luồng (`02-input/tasks.ts`), lịch sử chat (`02-input/history.ts`, dùng chung `turnMessages` / `cleanHistoryText` của `services/evesense/chatTurns.ts`)
  và hook `useCloudRouter`. Màn hình chỉ giữ giao diện (`CloudRouterPanel`, màn chat).
- Prompt dùng template (`cloudRouter/shared/template.ts`): `system` cố định, dữ liệu mỗi lần gọi điền vào
  `{placeholder}` của tin human (dạng JSON), không bao giờ điền vào system. Luồng chạy bằng đồ thị
  `cloudRouter/03-graph/` (StateGraph tự viết, API giống LangGraph): thêm bước mới là thêm node và cạnh.
- Chỉ graph gọi LLM: `03-graph/routerGraph.ts` có `intentWithCloud`, `greetWithCloud`, `answerOffTopicWithCloud`,
  `rewriteWithCloud`, `callRouter` (đều gửi qua `shared/http.ts` `postStructured`), node và cạnh. Thư mục 04 → 08 chỉ chuẩn bị đồ: prompt,
  request, schema, đọc/kiểm tra câu trả lời (hàm thuần). Hằng số, `clip`, `localToday`,
  `plainText`, `toJsonSchema` dùng chung đặt ở `shared/`, bước 4 không import gì từ bước 5 ngoài kiểu.
- Bước viết lại câu (`cloudRouter/04-rewrite/`) chạy đầu tiên, trước intent, khi đoạn chat có tin trước (tối đa 15 tin,
  lấy bằng `chatHistory`). Câu viết lại chỉ để hiểu ý, không bao giờ là bằng chứng điền trường; đổi chữ
  prompt viết lại thì tăng `REWRITE_PROMPT_VERSION` và mã băm trong `__tests__/cloud-router-rewrite.test.ts`.
  Mọi câu trả lời qua `08-route/4-validate.ts`; chọn tác vụ đi qua `onPickTask` như người dùng tự
  chọn; điền trường bằng `mergeCaptureFields(..., false)`; không gọi hàm gửi.
- Key OpenAI chỉ trong vault (`routerKey.ts`), store chỉ giữ `cloudRouterEnabled`.
- Mỗi tác vụ có `description` ("Dùng khi nào", tối đa 200 ký tự) và router luôn nhận
  nó: mô tả của người dùng, không có thì tóm tắt mẫu (`routerTaskDescription` trong
  `cloudRouter/02-input/tasks.ts`). Router chỉ nhận tác vụ đã cài, không có kiểu có sẵn
  `profile:…`; không hợp tác vụ nào thì hỏi lại.

## Chat với bộ chọn luồng — 24/12/2026

- Khi bộ chọn luồng bật (`chatOnly`): không có form nháp, chỉ một dòng nơi nhận + nút
  Gửi nhỏ; trường bắt buộc trống không chặn gửi (workflow tự hỏi lại).
- Router chắc chắn (`route`, đủ tự tin) thì gửi sau `autoSendDelayMs` (mặc định 3 giây)
  kèm "Hoàn tác"; gõ thêm, đổi tác vụ hay Hoàn tác đều dừng. Test đặt `autoSendDelayMs={0}`.
- Lựa chọn của router, hoặc tác vụ người dùng chọn từ câu hỏi của router, chỉ áp cho
  một ghi chép; ghi chép sau (và khi đóng chat) quay về "Tự động". Tác vụ người dùng tự mở thì giữ.
- Workflow đang hỏi lại: `isNewTopic` gọi `intentWithCloud`. Chào hỏi / ngoài luồng thì `replyWithCloud`
  trả lời và câu hỏi của luồng vẫn mở. `action` thì `callRouter` đọc riêng câu đó (không nêu luồng hiện
  tại); chắc chắn ≥ 0.8 là luồng khác thì bắt đầu ghi chép mới, còn lại gửi làm câu trả lời.
- Router lỗi (mất mạng, quá giờ, trả sai) thì hiện câu hỏi chọn luồng; không bao giờ mất ghi chú.
- Mục trong hàng đợi lưu `connectionId` nơi nó được gửi tới; gửi lại chỉ đi đúng đó
  (`queueSync`), không tự chọn "Make đầu tiên". Không chèn id này vào `payload.data`.
- Sửa lượt vừa gửi: chat giữ `lastSent` (tác vụ, chữ, câu trả lời) của lượt workflow vừa ghi và đưa cho bộ chọn luồng (`previous`); bước chọn luồng trả `corrects_previous` thì quyết định `correctsPrevious` luôn đi về tác vụ cũ, không điền trường, gửi `CaptureDraft.correction`. Home gắn `data.correction` + `data.correctionOf` (mã sự kiện của lượt đã ghi, giữ nguyên qua các lần sửa). Đóng chat thì xoá `lastSent`.
- Bong bóng tin của người dùng hiển thị qua `bubbleText` (thêm dấu cách cuối trên Android để chữ có dấu chồng không bị cắt). Composer: Enter gửi một lần sau khi bàn phím chốt chữ; ô nhập không khoá khi đang gửi; con trỏ vào ô khi mở chat và quay lại sau khi gửi.
- Giao diện chat: `Chip` là viên bo tròn viền nhạt (`chip`, hitSlop `HitSlop.xs`); "…" dưới tin dùng `IconButton compact` (`footerButton`); dòng "Đã chọn … Đổi" một hàng (`pickedRow`); dòng phụ tiêu đề ngắn (vẫn cho 2 dòng khi chữ lớn), không lặp tên luồng; thẻ kết quả bỏ dòng "(HTTP 200)" khi có câu trả lời (`deliverySummary`).
- Câu hỏi chọn luồng ghép từ tên luồng thật (`askTaskBetween`), không dùng câu của model (model hay nhắc luồng không có).
- Khi workflow đang hỏi lại, câu chào/lạc đề (router trả `chat`) không gửi đi: hiện trong `asides`, câu hỏi vẫn mở. Câu trả lời của AI được viết từ riêng câu đó (gọi router lần hai, không kèm hội thoại).
- Ô nhập chat: Enter là gửi (`submitBehavior="submit"`); câu gõ lúc router đang hỏi là câu trả lời (`typed`), câu hỏi giữ chỗ theo `afterNote`.
- Lượt đã xong lưu theo đúng thứ tự (`exchangeOf`): ghi chú, câu hỏi chọn luồng và
  lựa chọn, câu hỏi của workflow, câu trả lời, phản hồi cuối.

## Tiền xử lý, phản hồi, thiết bị — 22/12/2026

- AI trên máy: luật trước, model sau; model chỉ được chọn trong tác vụ đã cài và
  chỉ giữ giá trị có trong chữ gốc (`preprocess.ts`). Mọi bước tiền xử lý dùng
  `mergeCaptureFields(..., false)`, có hạn giờ chung và AbortSignal; không tự gửi.
- Kết quả "Gửi thử" lưu mã (`lastTestCode`, `lastTestHttpStatus`), dịch lúc hiển
  thị bằng `connectionTestText`; không lưu câu đã dịch vào store.
- Trạng thái thiết bị (`revokedAt`, kết quả thử) không vào bản sao lưu.
- Phản hồi workflow lưu trong `dispatchHistory` (tối đa 2000 ký tự) qua
  `dispatchTrackedTask`; `feedbackEnabled=false` chỉ tắt hiển thị/đọc, vẫn lưu.

## Hoàn thiện UI & QA — 22/12/2026

- Bộ chọn chế độ xử lý hiển thị mô tả theo giá trị `routingMode` đang chọn trong store.
- Hình thỏ cho trạng thái trống của Lần gửi, Hồ sơ và Trên máy nằm trong thư mục assets của màn Hoạt động. Đặt hình và hướng dẫn trực tiếp trên nền màn hình. Màn truyền hình cho từng panel để thông báo tìm kiếm và lỗi đọc giữ cách hiển thị riêng.
- Trong danh sách mô-đun ở Nâng cao, dùng `SoftIcon` để đồng bộ với màn Ghi nhận. Nhãn môi trường dùng màu trung tính và tăng chiều cao theo chữ. Khi màn hẹp hoặc chữ lớn, đặt nhãn dưới mô tả.
- Thẻ kết nối lỗi: hiện đủ lỗi (tối đa 3 dòng) kèm câu hướng dẫn; trạng thái và nút
  "Gửi thử" xếp dọc khi lỗi để không bên nào bị ép.
- Form kết nối: ô Header và API Key xếp dọc. Nút phá hủy đứng cạnh nút chính dùng
  `variant="outline"` + viền/chữ/icon màu `theme.errorText`, không dùng nền đỏ đặc
  giống nút Lưu.
- Bảng giải thích dài (Bảo mật & dữ liệu): mỗi mục một câu tóm tắt, chạm để mở.
  Mỗi mục có `summaryKey` riêng cho Android/iOS; đổi nội dung thì đổi cả tóm tắt.
- Banner thống kê trên mỗi tab đếm đúng thứ tab đó liệt kê; không dùng số "đã gửi 7
  ngày" ngoài tab Lần gửi.
- Mô tả chế độ xử lý phải khớp `dispatcher.ts`; có test chặn câu cũ "ảnh và nội dung
  khó mới gửi".
- Chế độ Trên thiết bị: đổi tác vụ không được gắn kết nối của tác vụ đó
  (`destinationForPickedTask`). AI trên máy: một hạn chung cho nạp model và sinh.
- Bản nháp: đổi mẫu giữ nội dung; kết quả ảnh/quét về muộn kiểm cùng mã bản ghi trước
  khi gắn; lưu nháp báo rõ tệp/ghi âm không được giữ.
- Core (chờ duyệt): nhãn `AppButton` một dòng; vùng cuộn `AppBottomSheet` co theo
  chiều cao bảng để chữ lớn vẫn cuộn tới nút cuối.
- Mỗi đợt UI kiểm: sáng/tối, Việt/Anh, màn 360 dp, chữ hệ thống ×1,3. Ảnh trước/sau ở
  `docs/eveSense/ho-so-du-an/bao-cao/<đợt>/`.

## Bảo mật kết nối & tiêu chí SRS — 29/11/2026

- Mật mã thật qua module Kotlin `EveSenseCrypto` (AES-256-GCM, HMAC-SHA256, PBKDF2,
  SecureRandom, Android Keystore); bộ XOR "AESP256" cũ không còn dùng để gửi. Thiếu
  module thì từ chối gửi, không lặng lẽ hạ cấp. Jest dùng `test-utils/nodeCrypto.js`.
- Mọi request, ping và callback HITL được ký `X-EveSense-Signature: v1=…` theo SRS
  §7.3; mỗi kết nối có secret ký ngẫu nhiên 32 byte, hiển thị trong form để dán vào
  workflow. Gateway dùng `evesense-aead-v1` (AES-256-GCM); server không còn khóa hay
  token mặc định.
- Secret kết nối nằm trong Keystore; store chỉ giữ dấu `__vault__`.
- Hàng đợi ghi trước khi gửi, tự thử lại theo backoff (5 s → 1 giờ, tối đa 5 lần, tôn
  trọng Retry-After), 4xx khác thì chờ gửi tay; timeout 30 s chờ phản hồi (ping 10 s); chỉ chạy khi app mở.
  `dispatchHistory` phát `onHistoryChanged` sau mỗi lần ghi/xóa để Hoạt động tự làm
  mới khi một mục được gửi lại ngầm.
- Kết nối: tự gửi thử sau khi lưu, đèn 4 màu, HTTPS bắt buộc với địa chỉ công cộng
  (HTTP nội bộ phải xác nhận), xóa lịch sử có xác nhận.
- HITL theo SRS §7.4 (bảng chọn có đếm ngược, gửi lựa chọn có ký, mục "Chờ xác nhận").
- Ghép nối QR theo SRS §7.5 (trình quét Google hoặc link `evesense://pair`). Link mời của
  Gateway cùng định dạng `?d=`, không chứa secret: app đổi mã mời dùng một lần ở `claim_url`
  (`claimGatewayInvite`) lấy mã thiết bị, token và khóa Gateway. Gateway luôn đòi token quản trị
  và thiết bị đã ghép nối, kể cả ngoài production.
- Ảnh gửi lên dạng WebP < 300 KB kèm `media.sha256`; multipart là tùy chọn từng kết nối.
- Bản sao cấu hình mã hóa bằng mật khẩu (PBKDF2 + AES-256-GCM).

## Thứ bậc nút: link & viền — 29/11/2026

- Nút hành động ở đầu mục ("Thêm", "Xem tất cả", "Gửi tất cả", "Thêm kết nối") dùng
  `TextLinkButton` trong `EveSenseShared`: chữ màu nhấn, không nền, không viền.
- Nút phụ trong thẻ ("Gửi thử", "Thêm kết nối mới") dùng `outline`; nút "+" ở dock
  Trang chủ là vòng viền. `tonal` chỉ dành cho hành động chính của một khối.

## Hoàn thiện tính năng: gửi lại, lắc máy, đọc phản hồi, AI trên máy — 29/11/2026

- Gửi lại/xóa mục trên máy: `queueSync.ts` (chọn kết nối, gửi lại không tạo bản trùng
  nhờ `queueOnFailure: false`, gửi tất cả tuần tự); `offlineQueue.remove`. Giao diện
  `Activity/components/LocalQueuePanel`; xóa luôn hỏi xác nhận vì không hoàn tác.
- Module Android trong app `EveSenseDevice` (Kotlin, `android/.../evesense/`): lắc máy
  bằng gia tốc kế (chỉ khi app đang mở) và đọc giọng bằng TextToSpeech của hệ thống.
  JS dùng qua `src/services/device` (`subscribeShake`, `speak`); thiếu module thì
  tự bỏ qua. Thay đổi native/manifest đã được người dùng duyệt.
- AI trên máy: tải model có đồng ý, kiểm tra SHA-256, hủy được, xóa có xác nhận;
  sau khi lưu trên máy Eve trả lời ngắn bằng model đã cài, không gửi dữ liệu đi. Model
  nhỏ dùng chỉ dẫn một dòng + một ví dụ không chứa dữ kiện, cắt lấy câu đầu. Trả lời
  theo ngôn ngữ của ghi chú, không rõ (vd không dấu) thì theo cài đặt ứng dụng; model
  không hỗ trợ ngôn ngữ đó thì không trả lời. `replyGuard.ts` loại câu trả lời có từ
  không nằm trong ghi chú và không phải từ xác nhận, khi đó chỉ hiện thông báo đã lưu.
  TTS đọc đúng ngôn ngữ trả lời.
- Chưa có: từ khóa "Hey Eve", hội thoại liên tục bằng giọng, module native cho iOS.

## Dọn Cài đặt, Phím tắt & Nâng cao — 29/11/2026

- Phím tắt: mỗi phím tắt chọn tác vụ bằng một `AppSelect` thay cho hàng 6 chip; sóng
  âm mô phỏng và biểu tượng giọng đọc chỉ dùng màu nhấn.
- Nâng cao: nút thêm kết nối (Make.com, n8n, Gateway, Zapier) cùng kiểu `tonal`, bỏ
  màu thương hiệu; bộ lọc kho workflow viết "Make · n8n · Gateway"; RAM/bộ nhớ của AI
  trên thiết bị hiện 3 ô số (câu đầy đủ là nhãn trợ năng). Cảnh báo vẫn luôn hiện.
- Cài đặt: bỏ thẻ trang trí đầu trang; mục dữ liệu có tiêu đề "Dữ liệu trên máy";
  thẻ sao lưu cùng kiểu bề mặt với các nhóm khác, giữ nguyên thông báo bảo mật.

## Hoạt động & sửa nhanh — 29/11/2026

- Hoạt động bỏ thẻ thống kê; số lượng hiện trên huy hiệu của từng phân đoạn (Lần gửi,
  Hồ sơ, Trên máy). Bỏ số "Chờ gửi" vì nó đếm cả mục đã lưu xong trên máy. Header chỉ
  còn tiêu đề.
- Mỗi dòng lịch sử gửi là một hàng: icon trạng thái · tên + nơi gửi/giờ · huy hiệu ·
  nút mũi tên mở chi tiết (giữ `history-details-*`). Chip bộ lọc dùng `AppScrollView`
  không thanh cuộn, chạy sát mép thẻ, cao `ControlSize.sm`.
- "Gợi ý cho bạn" ở Thư viện mẫu chọn mẫu đầu tiên người dùng chưa cài.
- Tên mẫu ở thanh story được xuống hai dòng thay vì bị cắt.

## Header khung chat gọn một hàng — 28/11/2026

- Header khung chat chỉ còn một hàng: ảnh đại diện · tiêu đề kèm một dòng thông tin
  (`nơi lưu · chế độ xử lý · ý định`, giữ `detected-intent` và biểu tượng Bot/Check)
  · nút tròn ⓘ "Chi tiết" (`chat-routing-details`, đổi màu khi mở) · nút đóng. Bỏ hàng
  chip thứ hai.

## Trang chủ một màn hình, ghi nhận & khung giao diện (Locket + Instagram) — 28/11/2026

- Trang chủ vừa khít một màn hình, không cần cuộn (vẫn cuộn được nếu máy quá nhỏ):
  header › thanh mẫu › phần chụp (co giãn, khung ngắm tối đa 300 dp, khoảng dư chia
  đều trên/dưới) › dock. Nhịp khoảng cách 16 dp giữa các khối, 8 dp trong khối.
- `CaptureHero` không khung thẻ, khung ngắm co giãn; chip nơi lưu thay cho banner
  "Chưa có nơi nhận trên đám mây": khi chưa kết nối chip ghi "Chưa kết nối đám mây"
  với icon cảnh báo vàng, chạm để mở kết nối. Dòng "đã nhận diện" và dòng nhắc xem
  lại nằm trong khung ngắm. Nút chụp lớn ở giữa, Ghi âm / Viết lời nhắn hai bên; ba
  nút cùng ô cao bằng nút chụp nên nhãn thẳng hàng (giữ nguyên testID).
- Dock hai nhóm, mỗi nhóm có nhãn nhỏ phía trên và một hàng cuộn ngang: "Tác vụ của tôi" dạng viên thuốc màu (`TaskChip`: chạm
  để chạy, bút chì để sửa, giữ `run-task-*`/`edit-task-*`) + nút "+"; "Gần đây" là
  dải ảnh nhỏ (`RecentCaptures variant="strip"`) + "Xem tất cả".
- Không đặt `AppScrollView` `flex: 1` bên trong một hàng ngang (bị co về 0) — cho cả
  hàng làm thanh cuộn.
- Thanh tab có icon và tên tab; màn có `floatingHeader` dùng header mỏng kính mờ toàn chiều
  ngang (`AppHeader` `standard` + `glass`, `ScreenWrapper headerScrim={false}`).

## Chế độ mặc định & hiệu ứng kính lỏng — 28/11/2026

- `themeMode` mặc định là `'dark'` (cả khởi tạo store và `resetThemeSettings`);
  người đã chọn chế độ vẫn giữ lựa chọn đã lưu. Thay đổi Core đã được duyệt.
- Nền sáng `Colors.light.background` = `#EDF0F5` (xám lạnh) để thẻ trắng tách khỏi
  nền. Mesh `minimal` khi sáng dùng nền đó cùng quầng sáng theo màu nhấn
  (`theme.primary`), nên trang luôn cùng một tông màu. Mesh tối giữ nguyên.
- Header nổi và thanh điều hướng nổi mặc định là kính mờ kiểu Telegram: nền trong
  suốt + `LiquidGlassBackdrop` của base (blur thật bằng `BlurView` trên cả iOS và
  Android, lớp phủ trung tính 86% khi sáng / 84% khi tối, không ánh sáng) và một viền
  mảnh. Màu nội dung phía sau chỉ còn gợi nhẹ nên thanh điều khiển đồng nhất ở mọi
  màn. Xem thử các biến thể trong Cài đặt › Về EveSense › Bộ UI Base & Storybook.
- `GlassSheen` trong `EveSenseShared` (`tone: 'vivid' | 'soft'`) tạo lớp ánh kính
  phía trên và viền sáng; đặt ngay sau nền của thẻ, trong khung `overflow: 'hidden'`
  bo `BorderRadius.lg`. Dùng ở StatHero, CaptureHero, TaskWidget, TemplateTile.

## Header nổi kiểu thanh điều hướng — 28/11/2026

- Base `ScreenWrapper`/`AppScreenLayout` có prop tùy chọn `floatingHeader` (mặc định
  tắt; thay đổi Core đã được người dùng phê duyệt). Bật lên thì nội dung cuộn hiện rõ
  bên dưới và quanh header giống hệt thanh điều hướng dưới — không có đường cắt, không
  có dải che; riêng vùng thanh trạng thái có dải gần đặc (97% → 92%, mờ dần trong khe
  8 dp phía trên header) để chữ cuộn lên không chồng lên giờ và biểu tượng. Mọi màn
  EveSense bật.
- Trạng thái rỗng của mọi phân đoạn trong Hoạt động nằm trong `AppCard surface="theme"
  shadow="none"` cho đồng bộ với Lần gửi và Hồ sơ.
- Các màn trong tab truyền `indicatorInsets={useTabBarIndicatorInsets()}` để thanh cuộn
  dừng phía trên thanh điều hướng nổi (tính theo `getNavHeight` của base + vùng an toàn).

## Thanh cuộn base — 28/11/2026

- Không dùng `ScrollView` của React Native trực tiếp trong màn sản phẩm; dùng
  `AppScrollView` của base (kể cả thanh ngang và vùng chat). Hàng chip/story cuộn
  ngang vẫn cuộn được nhưng đặt `indicatorVisible={false}` (không hiện thanh cuộn) và
  `removeClippedSubviews={false}` (hàng ngắn có gradient SVG, không cần tối ưu cắt view). Hàng chỉ vài chip cố định
  (như chip ngữ cảnh của khung chat) dùng `View` hàng ngang thường, không dùng
  `AppScrollView` (đặt `flex: 1` trong hàng ngang sẽ bị co về bề rộng 0).
- Khung chat: gợi ý nhanh chỉ hiện khi chưa có tin nhắn; chữ trạng thái "Bản nháp"
  chỉ hiện dưới tin nhắn cuối cùng.

## Tương phản & chống "AI slop" — 28/11/2026

- Mọi bề mặt màu đậm có chữ trắng phải dựng từ `vividBase(color)`; chữ màu trên nền
  tô nhạt dùng `readableHue(color, nền)`. Test `evesense-contrast.test.ts` kiểm tra
  WCAG AA (≥ 4.5:1) cho mọi màu nhóm mẫu và mọi màu nhấn, cả Sáng lẫn Tối.
- Một bề mặt = một sắc độ (theo màu nhấn hoặc màu nhóm). Không trộn tím–hồng, không
  xoay icon, không lặp số liệu giữa các màn, không lặp chữ (ẩn phụ đề khi trùng tiêu đề).
- Bo góc chỉ dùng token `BorderRadius` (thẻ/ô/bong bóng `lg`, chip trong `md`).

## Lớp hiệu ứng kiểu Apple — 28/11/2026

Các thành phần hình ảnh dành riêng cho EveSense nằm ở `src/screens/EveSenseShared/`
(không phải Core): `GradientSurface`, `GradientRing`, `PressableScale`, `FadeInView`,
`StatHero` và tiện ích màu `withAlpha`/`tint`. Quy tắc: không dùng `rgba()` trực tiếp
làm `stopColor` của SVG (Android bỏ qua alpha — `GradientSurface` tự tách thành
`stopOpacity`); mọi animation phải tắt khi bật Giảm chuyển động; màu theo nhóm mẫu
lấy từ `CATEGORY_COLORS`; trạng thái chọn của nút tròn truyền qua
`accessibilityState`. Màn hình sửa tác vụ hiển thị bản xem trước `TaskChip` đúng như viên
thuốc sẽ hiện ở dock tab Ghi nhận; nút khôi phục dùng `tonal`, nút xóa dùng `danger`. Tiêu đề mỗi khối/panel dùng `CupertinoIconTile` (size sm/md) + chữ đậm; trạng thái
dùng pill nhạt có chấm màu thay vì nhiều badge xếp chồng. Animation lặp vô hạn chỉ chạy khi màn hình đang focus (`useIsFocused`) để tiết kiệm pin
và để UI có thể về trạng thái idle. Không chạy Prettier toàn file cho file đang có định dạng
riêng — chỉ sửa đúng đoạn cần thiết.

## Kiến trúc thông tin mới — 28/11/2026

Theo `docs/IA_REDESIGN_EVESENSE.md`. Tab Ghi nhận chỉ giữ thanh mẫu dạng story, thẻ
ghi nhận, nhắc kết nối, danh sách tác vụ nhanh và tối đa 3 mục gần đây; lịch sử gửi,
kho hồ sơ và hàng đợi trên máy ở tab Hoạt động. Cài đặt là danh sách nhóm kiểu
Telegram; mọi thứ kỹ thuật (chế độ xử lý, kết nối, AI trên máy, kho workflow, tiện
ích) nằm ở màn hình Nâng cao. Tính năng giọng nói còn mô phỏng phải gắn nhãn
"Thử nghiệm". Không chèn thuật ngữ kỹ thuật (webhook, gateway, blueprint, Docker)
vào các tab chính.

## Kiểm tra AI trên thiết bị — 05/11/2026

OnDeviceAiPanel ở Settings dùng snapshot read-only trong component, không tạo
persist/global store khác. DeviceProbe đọc Android /proc/meminfo + FileAccess.df,
không có RAM iOS thì unknown/fail-closed. Probe timeout3s, chặn dữ liệu sai/cũ,
recheck/foreground mới đọc lại. Không tải model, đổi routing hoặc gửi Cloud.
Candidate ngôn ngữ/RAM/disk là ngân sách an toàn ban đầu, chưa phải benchmark.
`hardwareEligible` không đủ để mở installer; runtime hiện not_integrated nên
canInstall=false. Không gọi keyword parser là LLM; text model không nhận ảnh/
audio. Thêm engine/dependency/native cần duyệt Rule0 riêng, không kế thừa quyền
bốn file Core của archive. [Báo cáo](eveSense/ho-so-du-an/bao-cao/on-device-ai-2026-11-05/README.md).


## Kho hội thoại/minh chứng — 05/11/2026

Người dùng đã duyệt đúng 4 file types/templates/schema/store. Store persist v2
migrate v0/v1, chỉ giữ index metadata; binary/messages nằm trong private Documents.
Không đổi common/navigation/native/dependencies. 4 preset mới mặc định archive OFF;
config cũ không phát sinh lưu/gửi mới. Backup cấu hình giữ tùy chọn archive của task,
không xuất index, hội thoại hoặc tệp. Xem
[triển khai và kiểm chứng](eveSense/ho-so-du-an/tai-lieu/kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md).

Archive service dùng immutable revision + receipt riêng, SHA-256 media và serialized
index commit/rollback. Kiểm quota cả orphan/trash, 200 hồ sơ/256 MiB; không tự xóa.
Lưu local trước Cloud; attempted event không được tự gửi lại sau timeout/mất receipt.
Chỉ cloud_saved khi event/policy và đủ file IDs khớp; HTTP 200 riêng lẻ chưa đủ.
Local-only/Edge không gọi Cloud để lưu hồ sơ; Drive-only cần kết nối Cloud. Lựa chọn
Chỉ lưu hồ sơ trên máy bỏ qua business dispatch/queue/history. Không tự đồng bộ lại.

UI/style mới nằm trong màn tính năng, styles.ts/StyleSheet và tokens. TemplateLibrary
rail ngang flexGrow 0 để không kéo giãn khi lọc ít thẻ. Không dùng hint Calendar cho
preset archive. Gallery đọc ảnh/TXT và hội thoại; PDF/audio giữ raw, chưa có preview.
Chỉ lưu khi xác nhận, không lưu nháp đã bỏ, không tự ghi âm/video. Privacy flags của
archive không thay đổi nội dung cần gửi cho tác vụ nghiệp vụ. Các workflow Cloud cần
cấu hình/UAT riêng; blueprint 06 chỉ xử lý hóa đơn + ảnh/snapshot/Sheets.

## Bảo vệ bản nháp khi đóng — 05/11/2026

`MultimodalDialogueSheet` kiểm tra nội dung chưa gửi trước khi đóng: message,
composer, ảnh/tệp, Data URI chưa hoàn tất và phiên capture. Notice/nút Tiếp tục
sửa/Bỏ bản nháp ở chân modal hiện có; không thêm Modal hoặc che điều khiển dừng
thu/nhập giọng nói. Giữ lại không reset draft; Back ưu tiên đóng viewer, hủy notice,
đóng menu, hủy edit rồi mới yêu cầu đóng draft. Gửi bị khóa trong bước xác nhận.
Discard rõ ràng mới gọi onClose để cleanup native hiện có; draft trống hoặc
receipt thành công đóng ngay. Không lưu qua restart/đóng app hoặc đổi store.
[Hướng dẫn và kiểm chứng](eveSense/ho-so-du-an/bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md).

## Chat dạng bản nháp và ảnh — 04/11/2026

`useDialogueDraft` chỉ giữ state cục bộ của modal; ID message ổn định trong phiên,
không dùng làm eventId giao thức và không ghi AsyncStorage. Khi sửa message,
giữ composer đang gõ riêng rồi phục hồi sau lưu/hủy; payload note thay đúng vị
trí, không nhân đôi bản cũ. Chưa được gửi khi đang sửa hoặc xác nhận xóa. Xóa chỉ
sau lựa chọn rõ ràng, không sửa nhật ký hoặc xóa tại dịch vụ đích.

Preview ảnh vẫn phải qua native onLoad và guard version. Viewer hiển thị contain
trong modal hiện có, ẩn nội dung phía sau khỏi touch/trợ năng và blur input; Back
đóng viewer trước. Hủy camera/photos giữ ảnh cũ. Không mở viewer khi capture/audio
bận, để điều khiển dừng thu không bị che. Sau xác nhận gửi, thao tác chỉnh sửa bị
khóa; viewer còn xem được dưới dạng chỉ đọc.
Home dùng frame vuông tối; đó là launcher cho camera native, không phải feed
camera đang chạy. Không thay store/common/navigation/native/dependencies.
[Nguồn thiết kế và kiểm chứng](eveSense/ho-so-du-an/bao-cao/ui-telegram-locket-2026-11-04/README.md).

## Nhật ký gửi có tìm kiếm và lọc — 04/11/2026

`EveSenseHome/components/DispatchHistoryPanel` chỉ đọc metadata hiện có, không
ghi store, sửa queue hoặc gọi mạng khi tìm/lọc/xem chi tiết/đọc lại. Tìm kiếm
chuẩn hóa NFC và bỏ dấu bằng helper sẵn có, kết hợp mọi từ khóa với bộ lọc.
Nhóm completed chỉ nhận `completed`; accepted/queued thuộc chưa xác nhận,
review/error/unknown thuộc cần xem lại. Nhãn VI/EN và giải thích từng trạng thái
không được suy diễn kết quả nghiệp vụ từ HTTP 2xx.

State từ khóa/bộ lọc/biên nhận mở/phân trang nằm trong component; không lưu bền
hoặc thêm storage listener. Giữ thứ tự từ journal, xem trước 3/tăng thêm 10, hủy cập nhật
async sau blur/unmount. Tái sử dụng AppInput/AppButton/AppBadge/AppCard; style
cục bộ với token, tối thiểu 44dp cho nút và badge tự tăng chiều cao khi chữ xuống dòng.
Xem [báo cáo triển khai](eveSense/ho-so-du-an/bao-cao/ui-nhat-ky-2026-11-04/README.md).

Đợt UI thân thiện tiếp theo: nhãn hiển thị là Hoạt động gần đây, badge dùng
`shortStates`; tìm kiếm vẫn nhận cả `states` cũ. Filter cuộn ngang một hàng;
HTTP và diễn giải dài nằm trong Chi tiết/Về lịch sử hoạt động. Không ẩn dữ liệu
khỏi khả năng tra cứu. Home đặt ba hành động có nhãn riêng; mic chỉ kích hoạt
ở `onPress`, không chạy từ `onPressOut` khi hủy chạm hoặc cuộn.

Copilot focus ô nhập từ `Modal.onShow` khi nguồn là `quick_chip`. Riêng modal
này dùng `statusBarTranslucent=false` để tránh dịch khung chat trên Android khi
bàn phím mở; giữ KeyboardAvoidingView và safe area hiện có. Đây là xử lý cục bộ,
không đổi ScreenWrapper, native hoặc mẫu keyboard avoidance của Base. Xem
[ảnh và kiểm chứng](eveSense/ho-so-du-an/bao-cao/ui-than-thien-2026-11-04/README.md).

## Hồ sơ dự án EveSense

Đầu ra tài liệu/BA riêng của app đặt tại `docs/eveSense/ho-so-du-an/`: `tai-lieu/`,
`bao-cao/`, `bieu-do/`, `tai-nguyen/`. Cập nhật chỉ mục khi thêm đầu ra, ghi version,
nguồn/hash, giả định và trạng thái review. Giữ tài liệu gốc hiện có làm nguồn duy
nhất, dùng link trong chỉ mục. Không đưa mã xưởng/skill/vendor, tiêu chuẩn có giấy
phép riêng, credentials hoặc dữ liệu người dùng vào hồ sơ Git. Biểu đồ đã sửa phải
export/rà ảnh mới. Asset chạy trong app vẫn thuộc `src/assets/`.

Đợt `2026-11-04-chi-tiet` phân biệt view AS-IS từ code và view blueprint mẫu chưa
deploy. Báo cáo filter probe phải ghi rõ diễn giải local/typed inputs, counterexample
và giới hạn, không ghi là Make runtime test. UAT matrix tách local evidence có mocks
khỏi thực thi thật; quyết định đề xuất không tự trở thành approved baseline.

## 0. Quy Tắc Bất Khả Xâm Phạm: Không Tự Ý Sửa Đổi Code Base & Component Core (Phải Xin Phép Trước)

- **TUYỆT ĐỐI KHÔNG TỰ Ý SỬA ĐỔI, XÓA BỎ HOẶC THAY ĐỔI HÀNH VI** của các Component Core (`src/components/common/`: `AppHeader`, `AppButton`, `AppScreenLayout`, `ScreenWrapper`, `AppCard`, `AppText`, `AppInput`, `AppBottomNav`, `AppSearchBar`...), các hooks nền tảng hoặc cấu trúc Base khi chưa được người dùng cho phép rõ ràng.
- Khi người dùng phản hồi hoặc yêu cầu chỉnh sửa UI ở màn hình cụ thể, AI Agent **phải ưu tiên xử lý cục bộ** tại màn hình (`src/screens/<ScreenName>/...`) và file `styles.ts` tương ứng. Tuyệt đối không tự suy diễn rồi can thiệp làm thay đổi code Core dùng chung toàn app.
- Nếu thấy có vấn đề hoặc giải pháp tối ưu cần can thiệp tầng Core/Base, AI Agent **BẮT BUỘC PHẢI HỎI Ý KIẾN VÀ ĐƯỢC NGƯỜI DÙNG PHÊ DUYỆT RÕ RÀNG TRƯỚC** rồi mới được phép tiến hành.
- **Không tự ý bỏ tính năng/nút:** Tuyệt đối không xóa bỏ nút bấm, icon, prop đang chạy với lý do "tối giản hóa".
- Chi tiết xem tại: `.agents/rules/codebase-protection.md`.

## Kiến trúc Kho Lưu Trữ Nguyên Vẹn & Phân Tách Hạ Tầng (Intact Mobile Repo & Decoupled Architecture)

Dự án duy trì kho lưu trữ `App-CrossPlatform` là **mã nguồn nguyên vẹn của Ứng dụng Di động (Mobile App React Native 0.87, TypeScript)**:
- **Mobile App (`/`)**: Toàn bộ mã nguồn React Native (`src/`, `android/`, `ios/`, `__tests__/`, `package.json`) nằm trực tiếp tại thư mục gốc của repository `Tunhoclaptrinh/App-CrossPlatform.git` (nhánh `feat/evesense`), không lồng folder phụ, đảm bảo 100% chuẩn quy cách React Native CLI.
- **Hạ tầng Tự host Đồng hành (`server/` & `deploy/`)**: Trạm Enterprise Gateway (NestJS) và cấu hình Docker Compose được quản lý độc lập, được loại trừ qua `.gitignore` của app di động để khi phát hành mobile release không bị pha tạp mã nguồn backend.
- **Tài liệu (`docs/`)**: Lưu trữ toàn bộ sổ tay vận hành, kiến trúc bảo mật E2EE và quy chuẩn chất lượng.

## Phân nhánh base và sản phẩm

- `main` là React Native base dùng chung. Bắt đầu công việc phát triển sản phẩm trên nhánh riêng; EveSense dùng `feat/evesense`.
- Lưu các thay đổi sản phẩm thành commit trên nhánh tương ứng trước khi chuyển về base để working tree sạch. Không đưa toàn bộ tính năng/branding/domain EveSense vào `main`; các cải tiến base dùng lại được cần tách phạm vi, review và chạy đủ quality gates.
- Mọi nhánh sản phẩm vẫn tuân thủ các quy tắc base: `useAppStore`, `ScreenWrapper`, styles/token, i18n, đồng bộ README/CONVENTIONS/SKILL và kiểm tra lint/TypeScript/test.

## EveSense: cấu hình tác vụ và lưu bền

- Domain ở `src/types/evesense.ts`, catalog ở `src/constants/evesenseTemplates.ts`, schema/validation ở `src/utils/evesense.ts`. Template có phiên bản; mỗi lần cài tạo một `QuickTask` độc lập. ID cấu hình cục bộ không được tái sử dụng làm secret hay token giao thức.
- `useAppStore` là nơi duy nhất quản lý state và actions dùng chung. Store persist v1 giữ cấu hình không nhạy cảm; migrate từ v0 bảo toàn theme/ngôn ngữ/counter. Hydration lỗi hoặc schema tác vụ không tương thích phải báo lỗi và chặn chỉnh sửa; không âm thầm xóa dữ liệu hỏng.
- Actions `saveQuickTask`, `setQuickTaskPinned`, `moveQuickTask`, `removeQuickTask` trả Promise sau khi middleware persist ghi thành công. Mutation tác vụ được xếp tuần tự; ghi lỗi khôi phục mảng cấu hình trước đó và trả lỗi cho UI. Hydration status cập nhật bằng setter gốc, không ghi đè storage khi đọc thất bại.
- Thứ tự là vị trí trong `quickTasks`; thao tác lên/xuống chỉ đổi trong nhóm có cùng trạng thái ghim. Editor giữ draft cục bộ và chỉ commit qua action. `usePreventRemove` bảo vệ thay đổi chưa lưu; xóa cấu hình cần xác nhận và không được mô tả là xóa dữ liệu bên ngoài.
- Các màn hình EveSense dùng `ScreenWrapper`, styles ở file đi kèm, design tokens, `useThemeMode` và namespace `evesense` vi/en.
- Kiến trúc Tự động hóa & Trạm Gateway (`deploy/` & `server/`):
  - Hỗ trợ 6 kênh kết nối: `make`, `n8n`, `zapier`, `custom`, `device`, và `gateway` (Enterprise NestJS Gateway).
  - Không giới hạn nền tảng: Gateway có thể điều phối tới n8n, Make.com, Dify AI Agent, hoặc Webhook riêng.
  - Bảo mật hai đầu E2EE: Khi gửi tới Gateway với cờ `encryptionEnabled`, dữ liệu được đóng gói thành Crypto Envelope chuẩn `evesense-e2ee-v1` (AES-256 + HMAC-SHA256, Anti-Replay nonce và timestamp kiểm tra độ lệch 5 phút).
  - Tuân thủ phát hành Store: HTTP chỉ dùng trong mạng LAN private (app tự chặn HTTP công cộng bằng `classifyEndpoint`), Apple App Store miễn trừ EAR xuất khẩu mật mã (`ITSAppUsesNonExemptEncryption = false`). Cấm hardcode API secret trong client bundle.
  - Chuẩn Payload & Phân Luồng Tự Động Hóa (Make.com / n8n / Zapier):
    - Gói tin Kiểm tra Kết nối (`evesense.ping`, ~157 bytes): Chỉ chứa metadata kiểm tra đường truyền (`event`, `provider`, `timestamp`, `source`, `message`).
    - Gói tin Tác vụ Đa phương thức (`evesense.task.triggered`, ~420–450 bytes): Chứa đầy đủ ngữ cảnh (`taskName`, `templateId`, `triggerSource`, `sensorContext`, `note`, `data`, `hasImage`).
    - Quy chuẩn kịch bản Tự động hóa: Trong Make.com hoặc n8n, luôn đặt một bộ lọc (Filter) kiểm tra `event = evesense.task.triggered` trước nhánh ghi dữ liệu vào Google Sheets hoặc Notion để các lượt Ping kiểm tra không tạo dòng trống.
  - Quy chuẩn Màu Tương Phản WCAG AA cho Nút Bấm Primary:
    - Toàn bộ 6 bảng màu (`cyan`, `blue`, `emerald`, `violet`, `amber`, `rose`) ở cả chế độ Sáng và Tối được chuẩn hóa màu Primary đạt độ tương phản $\ge 4.7:1$ so với nền trắng (`#FFFFFF`). Đảm bảo text và icon trên các nút bấm Primary (`Chụp ảnh quét`, `Xác nhận gửi đi`, `Áp dụng Icon`) luôn hiển thị sắc nét màu trắng tinh tế, tuyệt đối không bị chuyển sang màu đen.
- Root stack mở `MainTabs` ngay gồm 4 tab: `EveSenseHome` (Ghi nhận), `Activity` (Hoạt động: lần gửi · hồ sơ · trên máy), `TemplateLibrary` (Mẫu), `EveSenseSettings` (Cài đặt), dùng React Navigation bottom-tabs v7 và `AppBottomNav`. AppBottomNav nhận trạng thái thật từ navigator, phát tabPress/tabLongPress; Android Back về tab Ghi nhận. TemplateDetails, QuickTaskEditor, `GestureVoiceSettings` (`settings/shortcuts`) và `AdvancedSettings` (`settings/advanced`) nằm trên root stack; lưu/xóa tác vụ xong popTo MainTabs với screen EveSenseHome. ID từ deep link vẫn kiểm tra lúc chạy.
  - Tối ưu Trải nghiệm Tìm kiếm & Thẻ Mẫu:
    - Trong Dynamic Island capsule (`AppHeader`), ẩn nút tròn quay lại `<` khi đang tìm kiếm để nhường không gian tối đa cho ô nhập liệu và nút "Hủy", tránh chật chội.
    - Thẻ Kịch Bản Make.com trong Thư viện: Tích hợp chạm để tự động sao chép đường dẫn kịch bản vào clipboard kèm haptic feedback và thông báo Toast.
    - Màn hình Chi tiết Mẫu: Phân cấp tiêu đề rõ ràng, trực quan hóa các trường thu nhận bằng biểu tượng (Camera, FileText) và huy hiệu trạng thái (Bắt buộc / Tùy chọn). Nút cài đặt mẫu ở chân trang đạt chuẩn tương phản cao WCAG AA.
- Dùng ScreenWrapper và AppScreenLayout với surface="theme" để thừa hưởng trọn vẹn bộ Base UI Apple Liquid Glass, phông nền cực quang AppleMeshBackground và thanh điều hướng nổi AppBottomNav kèm nút FAB trung tâm (Multimodal Sensing Trigger). Tab screens đặt bottomInset=false và dùng contentBottomInset để cuộn thoải mái không bị che bởi dock. `eveSenseStyles.ts` định nghĩa khoảng cách và bố cục nội dung dựa trên design tokens của base.
- AppCard, AppListItem/AppListGroup, AppDivider, CupertinoIconTile và EmptyState tái sử dụng UI base cho thẻ, danh sách, nhóm, phân cách, icon và trạng thái rỗng. Form dùng AppInput/AppSwitch/AppSegmentedControl/ConfirmDialog. Cải tiến base phải được commit trên main, chạy gates độc lập và merge main trước khi dùng API mới ở EveSense.
- Các nút đổi giao diện/ngôn ngữ nằm trong Cài đặt và gọi useAppStore; không tạo kho state riêng. Sắp xếp là trạng thái cục bộ của hub. Home/Splash và các route demo chỉ đăng ký trong development; link Bộ UI của base nằm trong Cài đặt. Test điều hướng dùng AppNavigator thật; test store giữ cơ chế lưu bền và phục hồi lỗi.
- Vòng lặp development Android: giữ `pnpm start` chạy ở một terminal, dùng `pnpm android` ở terminal khác. Fast Refresh xử lý thay đổi JS/TS; thay đổi native vẫn cần build lại. Khi app báo `Unable to load script`, kiểm tra Metro 8081, kết nối ADB reverse và trạng thái Fast Refresh trước khi kết luận lỗi build/cache. Đã kiểm chứng cập nhật component tự động trên emulator với Metro đang chạy.

Tài liệu này định nghĩa toàn bộ quy chuẩn lập trình, đặt tên file, cấu trúc mã nguồn, quản lý state tập trung, xử lý hiệu năng, validation và quy tắc bảo trì bắt buộc áp dụng cho dự án React Native này.

## Android development command

`npm run android` / `pnpm android` và các biến thể `android:fast`, `android:device` dùng `scripts/android.js`: tự bật Metro trong cùng terminal, đợi `/status` sẵn sàng rồi gọi CLI với `--no-packager`. Giữ Metro chạy sau khi cài app thành công; `Ctrl+C` dừng các tiến trình do lệnh tạo. Chỉ dùng lại Metro có header project root khớp dự án, không dừng Metro của terminal khác. Chuyển tiếp tùy chọn CLI, hỗ trợ `--port` / `RCT_METRO_PORT`, `--help` và `--no-packager` khi tự quản lý server.

Khi dùng lại Metro, giữ phiên Android sau khi CLI cài app kết thúc bằng cách kiểm tra `/status` mỗi 2 giây; thoát với lỗi nếu Metro dừng hoặc không còn phục vụ đúng dự án. Log Metro vẫn thuộc terminal gốc. Dọn timer khi thoát/lỗi; `Ctrl+C` kết thúc phiên theo dõi mà không dừng Metro bên ngoài. Kiểm thử hồi quy phải xác nhận phiên còn hoạt động sau build, dọn timer khi hủy/build lỗi và phát hiện server ngừng hoạt động.

---

## 1. 🚨 Quy Tắc Bảo Trì & Refactor Bắt Buộc

0. **Quy Tắc Bất Khả Xâm Phạm — Cấm Tự Ý Sửa Đổi Code Base / Component Core (Phải Xin Phép):**
   * **TUYỆT ĐỐI KHÔNG TỰ Ý SỬA ĐỔI, XÓA BỎ HOẶC BIẾN ĐỔI HÀNH VI** của bất kỳ Component Core (`src/components/common/*`: `AppHeader`, `AppButton`, `AppScreenLayout`, `ScreenWrapper`, `AppBottomNav`, `AppSearchBar`...), các hooks nền tảng hoặc kiến trúc Base khi chưa được người dùng cho phép rõ ràng.
   * Khi người dùng yêu cầu chỉnh sửa UI ở màn hình cụ thể, AI Agent **phải xử lý cục bộ** tại màn hình và file `styles.ts` đó.
   * Nếu thấy có vấn đề hoặc giải pháp tối ưu cần can thiệp tầng Core/Base, AI Agent **BẮT BUỘC PHẢI HỎI Ý KIẾN VÀ ĐƯỢC NGƯỜI DÙNG PHÊ DUYỆT RÕ RÀNG TRƯỚC** rồi mới được phép tiến hành.

1. **Bắt buộc cập nhật tài liệu:**
   * Cập nhật `README.md` (danh mục tính năng & hướng dẫn).
   * Cập nhật `docs/CONVENTIONS.md` (nếu có quy chuẩn mới).
   * Cập nhật `docs/DESIGN_SYSTEM_STANDARDS.md` (quy chuẩn kích thước & tokens base).
   * Cập nhật AI Agent Skill: `.agents/skills/react-native-base/SKILL.md`.
2. **Quy tắc bắt buộc khi chỉnh sửa Base Components:**
   * Mọi cập nhật prop, variant hoặc tạo mới Base Component **BẮT BUỘC** phải cập nhật đồng bộ vào `StorybookShowcase.tsx` (`src/screens/Details/components/StorybookShowcase.tsx`) và file unit test `__tests__/components.test.tsx`.
   * Tuân thủ triệt để bảng kích thước `ControlSize` (`sm`: 36px, `md`: 44px, `lg`: 52px). Cấm hardcode magic numbers.
3. **Bắt buộc qua 3 cổng kiểm định (Pre-flight Checklist):**
   * `npm run lint` -> **Phải đạt 0 errors, 0 warnings**.
   * `npx tsc --noEmit` -> **Phải đạt 0 errors (clean type check)**.
   * `npm test` -> **Toàn bộ test suites phải PASS 100%**.


---

## 2. Quy Chuẩn Tách Thư Mục Cho Component (1 Component - 1 Thư Mục Chuẩn Chỉ)

Mỗi component trong toàn bộ ứng dụng (kể cả trong `src/components/common/`, `src/components/toast/`, hay component con của màn hình `src/screens/<ScreenName>/components/`) **BẮT BUỘC** phải nằm trong một thư mục riêng mang tên component đó theo cấu trúc:

```text
ComponentName/
├── ComponentName.tsx    # Chỉ chứa logic render và state nội bộ của component
├── styles.ts            # Chỉ chứa StyleSheet.create() và style generators, CẤM inline styles hay inline StyleSheet
├── types.ts             # Chứa toàn bộ Props, Interfaces, Enums liên quan đến component
├── constants.ts         # (Tùy chọn) Chứa giá trị mặc định, thời gian animation...
└── index.ts             # Re-export sạch sẽ ComponentName, types và styles
```

### Quy tắc kế thừa hiệu ứng Kính Mờ (Liquid Glass Inheritance):
1. **Nền Mesh Background tập trung tại Base Template (`ScreenWrapper`)**: Toàn bộ ứng dụng dùng chung nền `ScreenWrapper`. Khi `themeStyle === 'apple-glass'`, `ScreenWrapper` tự động hiển thị `AppleMeshBackground` và đặt nền màn hình trong suốt (`transparent`). Tuyệt đối không chèn `AppleMeshBackground` thủ công ở từng màn hình đơn lẻ.
2. **Component Base tự động thích ứng Glass**: Các Base components (`AppCard`, `AppInput`, `AppSelect`, `AppSearchBar`, `ConfirmDialog`, `ThemeStudioModal`) tự động phát hiện `themeStyle === 'apple-glass'` qua store và chuyển đổi phong cách sang hiệu ứng kính mờ (semi-translucent background, specular highlight reflection border) mà không cần can thiệp code thủ công ở từng trang con.


---

## 3. Hệ Thống Type Cho API & Services (API Response Types)

Toàn bộ phản hồi từ server hoặc AI model phải được định kiểu chặt chẽ trong `src/services/api/types.ts` và export ra `src/types/`:

* `ApiResponse<T>`: Chuẩn phản hồi tổng quát gồm `data`, `error`, `status`, `ok`.
* `ApiError`: Chi tiết lỗi gồm `code`, `message`, `statusCode`, `details`.
* `PaginatedResponse<T>`: Phân trang gồm `items`, `total`, `page`, `pageSize`, `totalPages`, `hasMore`.
* `PaginationParams`: Tham số truy vấn `page`, `limit`, `search`, `sortBy`, `order`.
* `RequestOptions`: Cấu hình fetch bổ sung `timeout`, `headers`, `params`.
* `AiChatRequest` & `AiChatResponse`: Tham số gửi và nhận từ các mô hình AI ngôn ngữ lớn.
* **`apiClient` (`src/services/api/apiClient.ts`)**: Universal HTTP Client hỗ trợ đầy đủ `get`, `post`, `put`, `patch`, `delete` và `upload` (multipart/form-data cho tải tệp/ảnh), tự động gán Bearer token và xử lý timeout bằng `AbortController`.
* **Cấu hình môi trường (`.env.example`)**: Tệp mẫu khai báo các biến môi trường (`API_BASE_URL`, `WEBSOCKET_URL`, `CRYPTO_SHARED_SECRET`, `AI_API_KEY`...).

---

## 4. Quản Lý State Tập Trung (Unified Global Store)

* **Toàn bộ dữ liệu dùng chung giữa các màn hình BẮT BUỘC nằm trong `useAppStore` (`src/hooks/useAppStore.ts`)**:
  * **Chế độ giao diện (Theme):** `themeMode` ('system' | 'light' | 'dark'), `setThemeMode()`, `toggleTheme()`.
  * **Ngôn ngữ (Language):** `language` ('vi' | 'en'), `setLanguage()` (tự động đồng bộ với `i18n.changeLanguage()`).
  * **Phiên người dùng (User Session):** `user` (User | null), `setUser()`, `logout()`.
  * **Chỉ số / Metrics:** `counter`, `increment()`, `reset()`.
* **Cơ chế lưu trữ:** `useAppStore` sử dụng middleware `persist` của Zustand kết hợp với `AsyncStorage`, tự động nạp lại dữ liệu (rehydrate) khi mở lại app.
* **Cài đặt Giọng nói & Cử chỉ Không gian (Voice & Gesture Protocols):**
  * `voiceSettings`: Quản lý kích hoạt giọng nói rảnh tay (`wakeWordEnabled`, wake word `"Hey Eve"`), tự động đọc phản hồi (`autoTtsEnabled`), chế độ hỏi đáp liên tục đa chiều (`continuousChatEnabled`), và giọng đọc AI Neural (`voicePersona`: `'eve-female'` | `'eve-male'` | `'eve-synth'`).
  * `gestureSettings`: Quản lý cảm biến gia tốc và ma trận gán cử chỉ thành Action Node: Lắc máy (`shakeToTrigger`, `shakeAction`: `'task_field' | 'task_expense' | 'task_inventory' | 'voice_assistant' | 'quick_capture' | 'none'`, `shakeSensitivity`: `'low' | 'medium' | 'high'`), chạm đúp khung ngắm (`doubleTapViewfinder`, `doubleTapAction`), nhấn giữ để đàm thoại (`holdToTalk`, `holdToTalkAction`), và phản hồi xúc giác không gian (`spatialHaptics`).
  * `dispatchTaskEvent`: Đóng gói ngữ cảnh cảm biến (`sensorContext`: `motion`, `batteryLevel`, `location`) và nguồn kích hoạt (`triggerSource`: `'manual_fab' | 'shake_gesture' | 'double_tap' | 'push_to_talk' | 'voice_wake' | 'quick_chip'`) vào payload gửi tới Webhook hoặc trạm Gateway E2EE.
  * `assistantMessages`: Lưu trữ lịch sử chuỗi tương tác hỏi đáp đa phương thức hai chiều giữa người dùng và Trợ lý AI (`AssistantMessage[]`).
* **Quy chuẩn Animation Sóng Âm & Hiệu Năng 60 FPS (Native Driver Protocol):**
  * Mọi hiệu ứng visualizer sóng âm động (Voice Waveform) **BẮT BUỘC** sử dụng `transform: [{ scaleY }]` kèm `useNativeDriver: true`. Tuyệt đối không animate trực tiếp thuộc tính `height` với `useNativeDriver: false` trên JS thread để giữ luồng giao diện hoàn toàn idle và 60 FPS mượt mà.
  * Mọi màn hình cài đặt cảm biến phải có công cụ kiểm thử trực tiếp (Thử Micro & Sóng âm, Thử lắc máy mô phỏng gia tốc kế).

---

## 5. Khả Năng Chống Sập & Ngoại Tuyến (Crash & Offline Resilience)

* **`ErrorBoundary` (`src/components/common/ErrorBoundary/`)**: Bọc ngoài cùng toàn bộ cây component trong `App.tsx`. Khi có lỗi crash JavaScript runtime, thay vì sập app ra màn hình chính, hệ thống sẽ hiện giao diện thông báo lỗi lịch sự kèm nút "Thử Lại".
* **`useDoubleBackExit` (`src/hooks/useDoubleBackExit.ts`)**: Hook tùy chọn cho luồng cần chặn thoát nhầm. `HomeScreen` hiện là showcase nằm dưới hub EveSense, dùng Back thông thường; không gắn handler thoát app vào màn hình con hoặc handler còn hoạt động khi màn hình mất focus.
* **`OfflineBanner` & `useNetworkStatus`**: Tự động phát hiện khi mất kết nối mạng và hiển thị cảnh báo mỏng, hỗ trợ chạm để thử kết nối lại.

---

## 6. Hộp Thoại & Điều Khiển Biểu Mẫu (Dialogs & Form Controls)

* **`ConfirmDialog` (`src/components/common/ConfirmDialog/`)**: Thay thế cho `Alert.alert` mặc định của hệ điều hành, hỗ trợ hành động phá hủy (nút đỏ), trạng thái chờ (loading spinner) và thiết kế hài hòa theo Theme.
* **`AppCheckbox` (`src/components/common/AppCheckbox/`)**: Hộp kiểm chọn tùy biến cho điều khoản sử dụng hoặc danh sách việc cần làm.
* **`AppSwitch` (`src/components/common/AppSwitch/`)**: Nút gạt bật/tắt thiết lập kèm nhãn và mô tả phụ.

---

## 7. Xác Thực Dữ Liệu Với Zod & Song Ngữ (Validation Protocol)

* **Bilingual Zod Schemas (`src/utils/schemas.ts`)**: Định nghĩa schema chặt chẽ cho toàn bộ biểu mẫu và API payload (`loginSchema`, `registerSchema`, `searchSchema`). Các thông điệp lỗi được liên kết trực tiếp với key đa ngôn ngữ (`validation.emailRequired`, `validation.passwordMin`...).
* **`validateWithZod(schema, data, t?)` Helper**: Parse dữ liệu và chuyển lỗi Zod thành dạng `Record<string, string>` ({ email: "Lỗi...", password: "..." }). Khi truyền hàm `t` từ `useTranslation()`, thông báo lỗi sẽ tự động dịch sang ngôn ngữ người dùng đang chọn (VI/EN).
* **Fast Regex Validators (`src/utils/validators.ts`)**: Cung cấp hàm kiểm tra nhanh không đồng bộ: `isValidEmail`, `isValidVietnamesePhone` (đầu 03, 05, 07, 08, 09 hoặc +84), `isValidPassword`, `isValidUrl`, `isNumberOnly`.

---

## 8. Chuẩn Hóa Đa Ngôn Ngữ Song Ngữ (Bilingual i18n Standardization)

* **Cấu trúc namespace chặt chẽ trong `src/i18n/locales/` (`vi.json` & `en.json`)**:
  * `common`: Các từ khóa thông dụng (`welcome`, `save`, `cancel`, `confirm`, `delete`, `retry`, `loading`, `empty`, `search`, `language`, `theme`, `dark`, `light`...).
  * `validation`: Toàn bộ thông báo kiểm tra dữ liệu đầu vào.
  * `network`: Trạng thái mất kết nối và thử lại.
  * `home`, `details`, `splash`: Nội dung hiển thị riêng theo từng màn hình.
  * `dialogs`: Tiêu đề và nội dung các hộp thoại xác nhận.
* **Quy tắc bất di bất dịch**: Tuyệt đối không hardcode văn bản hiển thị cho người dùng. Luôn gọi qua `t('namespace.key')`.

---

## 9. Cảm Biến Thiết Bị & Phản Hồi Rung (Haptics Vibration Feedback)

* **`haptics` (`src/utils/haptics.ts`)**: Tích hợp xúc giác rung phản hồi tự nhiên qua React Native `Vibration` API:
  * Cơ chế an toàn chủ động (Fault-tolerant): Tự động kiểm tra quyền `android.permission.VIBRATE` trên Android qua `PermissionsAndroid.check` trước khi gọi để ngăn ngừa crash `SecurityException` từ native Android Binder IPC.
  * `haptics.light()`: Rung nhẹ khi chạm nút, bật/tắt checkbox, switch, chuyển theme.
  * `haptics.medium()`: Rung vừa khi mở hộp thoại xác nhận, mở menu.
  * `haptics.heavy()`: Rung mạnh cho hành động quan trọng hoặc cảnh báo.
  * `haptics.success()`: Chuỗi xung nhịp đôi báo thành công.
  * `haptics.error()`: Chuỗi xung nhịp báo thao tác thất bại hoặc lỗi validate.
  * `haptics.cancel()`: Dừng rung ngay lập tức.

---

## 10. Quản Lý & Xuất Nhập File Cục Bộ (Local File I/O & Native Share)

* **`fileService` (`src/services/file/fileService.ts`)**: Quản lý lưu trữ tập tin cục bộ dựa trên C++ JSI SQLite (`app_files` table):
  * `saveFile(filename, content, mimeType)`: Lưu trữ văn bản, dữ liệu chuỗi hoặc base64.
  * `readFile(filename)`: Đọc nội dung file dạng string (trả về null nếu không tồn tại).
  * `saveJson<T>(filename, data)`: Lưu trữ Object dưới dạng file JSON chuẩn hóa.
  * `readJson<T>(filename)`: Đọc và tự động parse JSON thành Type an toàn.
  * `deleteFile(filename)`: Xóa file khỏi hệ thống lưu trữ.
  * `listFiles()`: Lấy danh sách toàn bộ file trong máy kèm kích thước và thời gian cập nhật.
  * `exportFile(filename)`: Xuất và chia sẻ file ra bên ngoài ứng dụng thông qua **Native OS Share Sheet** (`shareHelper.shareText`).

---

## 11. Tối Ưu Hiệu Năng & Tránh Spam Sự Kiện (Performance & UX)

* **`OptimizedList` (`src/components/common/OptimizedList/`)**:
  * FlatList bọc sẵn các cờ tối ưu: `removeClippedSubviews={true}`, `maxToRenderPerBatch={10}`, `windowSize={7}`, `initialNumToRender={10}`.
  * Tích hợp sẵn `ListEmptyComponent` (`EmptyState`), loading spinner, footer loading more và Pull-to-Refresh.
* **`AppSearchBar` (`src/components/common/AppSearchBar/`)**:
  * Tích hợp sẵn `useDebounce` (mặc định 350ms) để không bắn search query liên tục mỗi ký tự.
  * Tích hợp nút Xóa nhanh và nút Filter.
* **`removeVietnameseTones()` (`src/utils/formatters.ts`)**:
  * Chuẩn hóa chuỗi tiếng Việt có dấu thành không dấu để người dùng gõ "pho bo" vẫn tìm ra "Phở Bò".
* **`useThrottleCallback()` (`src/hooks/useThrottle.ts`)**:
  * Giới hạn tần suất bấm nút (ví dụ 1.5s/lần) để ngăn người dùng bấm liên tục nút "Đặt hàng", "Thanh toán", hoặc "Gửi form".

---

## 12. Quyền Thiết Bị & Deep Linking

* **`permissions` (`src/utils/permissions.ts`)**: Trợ thủ xin cấp quyền máy ảnh (`requestCamera`), thư viện ảnh (`requestPhotoLibrary`), thông báo (`requestNotifications`), microphone (`requestMicrophone`), và vị trí (`requestLocation`).
* **`linking` (`src/navigation/linking.ts`)**: Cấu hình mở màn hình từ URL scheme và universal link (`reactnative://` hoặc `https://...`).

---

## 13. Định Danh & Bảo Mật Dữ Liệu (ID Generation & Cryptography)

* **Tạo Khóa Định Danh (`src/utils/id.ts`)**:
  * `generateId(prefix?)`: Chuẩn RFC4122 UUID v4 cho unique keys và database primary keys.
  * `generateNanoId(size?)`: Chuỗi định danh ngắn gọn an toàn trên URL.
  * `generateShortCode(length?)`: Mã 6 ký tự viết hoa/số dành cho OTP, mã tra cứu.
  * `generateTimestampId(prefix?)`: Khóa định danh sắp xếp theo thứ tự thời gian.
* **Mã Hóa Đối Xứng & Băm Dữ Liệu (`src/utils/crypto.ts`)**:
  * `hashString(text)`: Tạo mã băm SHA-256 thuần TypeScript/JS.
  * `encryptString(text, key)` & `decryptString(cipher, key)`: Mã hóa bảo mật chuỗi nhạy cảm.
  * `secureStorage` (`src/services/storage/secureStorage.ts`): Tự động mã hóa trước khi ghi vào AsyncStorage và tự giải mã khi đọc ra.

---

## 14. Xác Thực Sinh Trắc Học (Biometric Authentication)

* **`biometricService` (`src/services/biometrics/`)**:
  * `isSensorAvailable()`: Tự động kiểm tra phần cứng cảm biến (Face ID / Fingerprint / Touch ID).
  * `authenticate(options)`: Mở hộp thoại quét sinh trắc học kèm phản hồi rung Haptic, hỗ trợ chuyển đổi mượt mà giữa môi trường giả lập (fallback confirmation) và thiết bị thật có native module.

---

## 15. Cử Chỉ Màn Hình & Chuyển Động Thông Minh (Smart Touch & Motion Gestures)

* Toàn bộ logic cử chỉ được gom gọn tập trung trong module `src/hooks/useGestures.ts`:
  * **`useSwipeGesture`**: Xây dựng trên nền `PanResponder` chuẩn New Architecture, nhận diện vuốt 4 hướng (Trái, Phải, Lên, Xuống) có ngưỡng cản `threshold` và phản hồi rung.
  * **`useDoubleTap`**: Nhận diện chạm 2 lần liên tiếp (dưới 300ms) để tương tác nhanh.
  * **`useShakeDetection`**: Lắng nghe cảm biến gia tốc lắc điện thoại, kích hoạt phản hồi xúc giác rung mạnh (`haptics.heavy()`), cơ chế Cooldown (mặc định 1000ms) chống lặp và hàm `simulateShake()` cho máy ảo / lập trình viên kiểm thử.
* **`GestureCard` (`src/components/common/GestureCard/`)**:
  * Component khung chứa cử chỉ trực quan chuẩn UI Mobile.

---

## 16. Cầu Nối Widget & In-App Webview (Widget Bridge & Webview)

* **`widgetBridgeService` (`src/services/widget/`)**:
  * `syncWidgetData()`: Đóng gói trạng thái ứng dụng (active count, status, headline) và xuất file `widget_snapshot.json` để Android `AppWidgetProvider` hoặc iOS `WidgetKit` đọc dữ liệu.
* **`AppWebView` (`src/components/common/AppWebView/`)**:
  * Khung sườn hiển thị web tích hợp sẵn thanh địa chỉ bảo mật, nút mở trình duyệt ngoài (`browserHelper.openUrl`) và sẵn sàng đón nhận `react-native-webview` khi kích hoạt native.

---

## 17. Phong Cách Thiết Kế Apple iOS 18 Cupertino & Liquid Glass (Apple Glass Theme)

* **Thiết kế mô-đun, có thể bật/tắt (Toggleable Theme Style)**:
  * Không làm phá vỡ cấu trúc CSS phẳng mặc định của ứng dụng.
  * Được điều khiển tập trung qua `useAppStore`: `themeStyle: 'default' | 'apple-glass'`, `toggleThemeStyle()`.
* **Design Tokens Chuẩn Apple (`src/constants/appleTheme.ts`)**:
  * `AppleColors`: Bảng màu hệ thống Apple (systemBlue, systemPurple, systemTeal, systemMint, systemOrange, glassLight, glassDark...).
  * `AppleGlassTokens`: Độ mờ Frosted Glass (`blurIntensity: 25`), viền phản xạ ánh sáng (Specular Highlight Border `glassBorderLight/Dark`), và độ cong liên tục (`borderRadius: 22` Apple Squircles).
* **Component `GlassCard` (`src/components/common/GlassCard/`)**:
  * Thẻ kính mờ chất lượng cao với viền phản quang và hiệu ứng hào quang góc (Subtle Corner Glow Accent).

---

## 18. Kiến Trúc Kết Nối Thời Gian Thực Đa Nền Tảng (Universal Real-Time)

* **Universal WebSocket Engine (`src/services/realtime/socketService.ts`)**:
  * **Tự động kết nối lại (Auto-reconnect with Exponential Backoff)**: Tự thử lại tối đa 5 lần với thời gian chờ lũy thừa (1s, 2s, 4s, 8s, 10s) khi mất mạng.
  * **Hàng đợi ngoại tuyến (Offline Message Queue)**: Tự động lưu tin nhắn khi mất kết nối và tự động gửi (flush) ngay khi kết nối lại thành công.
  * **Giám sát nhịp tim (Heartbeat Ping/Pong)**: Gửi gói tin ping định kỳ mỗi 30s để duy trì kết nối qua NAT / Firewall của nhà mạng.
  * **Bộ lắng nghe sự kiện có định kiểu (Typed Event Pub/Sub)**: `socketService.on(event, listener)`, `off(event, listener)`, `emit(event, data)`.
  * **Theo dõi trạng thái kết nối**: `socketService.onStateChange((state) => ...)`.
* **Tài liệu tham khảo chuyên sâu**: Chi tiết so sánh WebSocket vs. Server-Sent Events (SSE) vs. WebRTC nằm tại `docs/REALTIME_GUIDE.md`.

---

## 19. Chuẩn Mã Hóa Tương Thích Server Backend (Server Crypto Standard)

* **Định Dạng Payload Chuẩn `AESP256:iv:salt:ciphertext:tag` (`src/utils/crypto.ts`)**:
  * `cryptoHelper.encryptForServer(plainText, secretKey)`: Tạo payload chuẩn gồm IV 16 bytes, Salt 8 bytes ngẫu nhiên, Ciphertext Base64 và Auth Tag 16 ký tự băm kiểm tra tính toàn vẹn.
  * `cryptoHelper.decryptFromServer(payload, secretKey)`: Tự động xác thực Auth Tag trước khi giải mã. Nếu key sai hoặc dữ liệu bị sửa đổi, hàm trả về `null`.
* **Tương thích 100% với Backend**:
  * Sẵn sàng tích hợp ngay với Node.js, Python, Java Spring Boot và Go.
  * Chi tiết mã nguồn mẫu trên các ngôn ngữ backend nằm tại `docs/SERVER_ENCRYPTION_GUIDE.md`.

---

## 20. Nguyên Tắc Thiết Kế Giao Diện (Zero Inline Styles)

* **CẤM tuyệt đối viết Inline Styles** trong file JSX/TSX. Lỗi này bị kiểm soát nghiêm ngặt bởi ESLint rule `react-native/no-inline-styles`.
* Mỗi màn hình và mỗi component phải có file `styles.ts` riêng biệt và tạo qua `StyleSheet.create()`.
* Luôn sử dụng Design Tokens từ `@/constants`:
  * `Colors.light` / `Colors.dark`
  * `AppleColors` / `AppleGlassTokens`
  * `Spacing` (xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, huge: 64)
  * `BorderRadius` (none: 0, sm: 4, md: 8, lg: 12, xl: 16, xxl: 24, full: 999, pill: 9999)
  * `Typography` (header, title, subtitle, body, caption, overline)
  * `Shadows` (sm, md, lg)

---

## 21. Nguyên Tắc Đặt Tên (Naming Conventions)

| Đối tượng | Quy tắc | Ví dụ |
| :--- | :--- | :--- |
| **Thư mục Component** | PascalCase | `AppHeader/`, `OptimizedList/`, `GlassCard/` |
| **Component Files** | PascalCase | `AppHeader.tsx`, `OptimizedList.tsx`, `GlassCard.tsx` |
| **Hook Files** | camelCase, tiền tố `use` | `useAppStore.ts`, `useGestures.ts`, `useDebounce.ts` |
| **Service / Util Files** | camelCase | `apiClient.ts`, `socketService.ts`, `crypto.ts` |
| **Styles / Types Files** | camelCase | `styles.ts`, `types.ts`, `constants.ts` |
| **TypeScript Types/Interfaces** | PascalCase | `User`, `ServerEncryptedPayload`, `SocketMessage` |
| **Constants / Enums** | UPPER_SNAKE_CASE hoặc PascalCase | `AppleColors.systemBlue`, `STORAGE_KEYS.AUTH_TOKEN` |

---

## 22. Chuẩn Hóa Nút Bấm & Hệ Thống Icon SVG (AppButton & Lucide Icons)

* **Chuẩn hóa nút bấm qua `AppButton` (`src/components/common/AppButton/`)**:
  * **CẤM tuyệt đối sử dụng nút bấm từ thư viện `react-native-paper` (`<Button>`)**: Thư viện này sử dụng icon font vector truyền thống, trên kiến trúc mới (React Native 0.76+ New Architecture) sẽ bị lỗi mất font và hiển thị ô vuông rỗng `[ ]`.
  * Toàn bộ thao tác bấm trong ứng dụng phải dùng `AppButton`.
  * **7 Biến thể phong cách (Variants)**: `primary`, `secondary`, `outline`, `tonal`, `danger`, `ghost`, `glass`.
  * **3 Kích thước chuẩn (Sizes)**: `sm` (gọn gàng), `md` (chuẩn), `lg` (to nổi bật).
  * **Hỗ trợ Icon SVG**: Truyền trực tiếp qua `leftIcon` hoặc `rightIcon` sử dụng thư viện `lucide-react-native` (đảm bảo hiển thị sắc nét 100%, không phụ thuộc font linking native).
  * **Tích hợp xúc giác rung (Haptics)**: `AppButton` tự động kích hoạt phản hồi rung xúc giác nhẹ (`haptics.light()`) khi bấm, tạo cảm giác bấm chân thực như ứng dụng Apple gốc.

---

## 23. Đồng Bộ Hóa Toàn Diện Chế Độ Sáng/Tối (Theme Mode Synchronization)

* **CẤM gọi trực tiếp `useColorScheme()` từ `react-native` trong các components**:
  * `useColorScheme()` của hệ điều hành không nắm bắt được việc người dùng chủ động chuyển chế độ Sáng / Tối trong cài đặt app, dẫn đến xung đột màu sắc (giao diện nửa tối nửa sáng, nhấp nháy màn hình).
* **Bắt buộc dùng hook chuẩn `useThemeMode()` (`src/hooks/useThemeMode.ts`)**:
  * Hook này tự động lấy trạng thái từ Zustand Store `useAppStore` và kết hợp với chế độ hệ thống khi ở chế độ `'system'`.
  * Đảm bảo toàn bộ 20+ components và các màn hình chuyển đổi màu sắc đồng thời, mượt mà và chuẩn xác 100%.

---

## 24. Kiến Trúc Atomic Design (Atoms, Molecules, Organisms, Templates)

Toàn bộ hệ thống giao diện trong `src/components/` phân định rõ 4 tầng phân cấp:
1. **Atoms (Nguyên tử)**: `AppText`, `AppBadge`, `AppLogo`, `Skeleton`, `CupertinoIconTile`, `AppleMeshBackground`.
2. **Molecules (Phân tử)**: `AppButton`, `AppInput`, `AppSelect`, `AppSearchBar`, `AppSwitch`, `AppCheckbox`, `EmptyState`.
3. **Organisms (Sinh vật)**: `AppCard`, `GlassCard`, `AppleGlassCard`, `GlassTile`, `WidgetCard`, `GestureCard`, `AppHeader`, `ConfirmDialog`, `LoadingOverlay`, `OfflineBanner`, `OptimizedList`, `ThemeStudioModal`, `AppWebView`.
4. **Templates (Bố cục)**: `ScreenWrapper`.

---

## 25. Quy Chuẩn Tách File Style Độc Lập (Strict Style Separation)

* **CẤM viết inline `StyleSheet.create` bên trong file component `.tsx`**.
* Mọi component (kể cả showcase component trong màn hình) bắt buộc tách styles sang file riêng:
  * Component độc lập: `src/components/common/<ComponentName>/styles.ts`
  * Component con của màn hình: `src/screens/<ScreenName>/components/<ComponentName>/styles.ts`
* Luôn sử dụng hàm sinh style động nhận `(themeColors, radiusTokens, isDark)` để đảm bảo khả năng đáp ứng tức thì với các chế độ giao diện.

---

## 26. Chuẩn Nút Bấm & Bề Mặt Kính Mờ Apple Liquid Glass

* Nút bấm `AppButton` biến thể `variant="glass"` và các bề mặt `GlassCard`, `AppleGlassCard` bắt buộc tích hợp:
  * Bán trong suốt chống lóa: `rgba(255, 255, 255, 0.78)` (Light) và `rgba(255, 255, 255, 0.09)` (Dark).
  * Viền phản xạ Specular Highlight quang học (`height: 1.2px`) trên đỉnh cạnh vát.
  * Bóng đổ khuếch tán mềm (Ambient Occlusion).




## Kiểm thử với pnpm

- Jest phải cho phép đi qua `node_modules/.pnpm/` trước khi áp dụng danh sách package cần transform, để React Native preset chạy được với cả npm và pnpm.
- Kiểm tra Atomic Design theo public API hiện tại: `GlassTile`, `AppleGlassCard`; `GlassCard` cũ không còn được export.

## LayoutAnimation trên New Architecture

React Native 0.87 không cần bật `UIManager.setLayoutAnimationEnabledExperimental`. Không gọi API no-op này khi import module vì cảnh báo development có thể che giao diện; tiếp tục dùng `LayoutAnimation.configureNext` cho các thao tác cần animation.

## Chọn ngày, nhập dài và tích hợp điều hướng

Dùng `AppDateTimeInput` cho ngày/giờ native, `AppInput multiline` cho ghi chú/nội dung dài. Tích hợp navigator qua API `AppBottomNav`, phát cả tabPress và tabLongPress, giữ trạng thái selected/disabled. Tôn trọng cấu hình giảm chuyển động và haptics. AppHeader size dùng ControlSize và Spacing.

## Theme của NavigationContainer

Đồng bộ NavigationContainer với `useThemeMode()` bằng theme được memoize; giữ nguyên fonts và các thuộc tính mặc định của React Navigation. Màu nền kính phải trong suốt để không che mesh của base.

### Ô nhập dài, header căn trái và segmented control

AppInput nhiều dòng mặc định dùng bo góc card, kể cả preset pill; vẫn tôn trọng borderRadius truyền rõ ràng. AppHeader căn trái bỏ khoảng trống đầu nếu không có back/action. AppSegmentedControl cung cấp trạng thái chọn/vô hiệu hóa cho trợ năng và tôn trọng tùy chọn haptics toàn cục.


## Shared screen composition and product branches

Prefer the base UI before building product UI: AppScreenLayout/ScreenWrapper, AppHeader, AppNavigationTabBar/AppBottomNav, AppCard, AppListItem/AppListGroup, AppDivider, EmptyState and the existing form controls. Product screens own business data, translated labels and navigation destinations.

- AppScreenLayout composes ScreenWrapper + AppHeader, standard content spacing and a fixed footer. Conditional null/boolean footers reserve no space; Storybook demonstrates both variants. It owns the top safe area through AppHeader; set bottomInset=false when a tab bar handles the bottom inset. ScreenWrapper header/footer stay outside the scrolling body; keyboard avoidance uses padding on iOS and height on Android.
- AppNavigationTabBar connects AppBottomNav to React Navigation bottom-tabs v7. Item keys are route names; selection comes from navigator state, tabPress can be prevented, long press is emitted and the bar hides for the keyboard. Render it as a React element in a stable tabBar callback. Applications supply labels/icons and their own typed route lists.
- Use surface="solid" on AppScreenLayout, AppCard and AppListGroup for opaque semantic surfaces without resetting the saved glass theme or accent. The default surface="theme" preserves existing behavior. AppCard accepts token-based gap and forwards accessibility/test/disabled props. AppListItem preserves disabled button semantics and respects the global haptics preference.
- Storybook's shared layout preview uses a real independent tab navigator. Base component tests cover safe area composition, accessible disabled actions and navigation events.
- Develop generic improvements on main (or a dedicated base branch), update README/CONVENTIONS/SKILL/Storybook/tests, run lint + tsc + tests, then commit the base change. Merge main into product branches before using the new API. Keep branding, domain types/store data and product routes out of base commits. Synchronize shared changes through Git; do not maintain copied components in each app.

## EveSense Design Guidelines & Floating Dock Bottom Inset Standards

- **Minimal Ambient Canvas:** Khi thiết kế màn hình trải nghiệm cao cấp (EveSense/iOS 18), ưu tiên sử dụng `AppleMeshBackground` biến thể `'minimal'` với độ mờ radial quang học từ 5% đến 11% trên nền dịu nhẹ `#FAFBFD` (hoặc `#0B0F19` trong Dark Mode), tránh các mảng màu neon chói gắt gây rối mắt người dùng.
- **Hệ thống Flat Pastel Badge:** Biểu tượng danh mục tính năng (Hóa đơn, Lưu trữ đồ vật, Lịch hẹn, Sự cố...) sử dụng Icon vector Lucide phẳng đặt trên nền container pastel có độ trong suốt dịu `rgba(..., 0.08 - 0.14)`, bo góc chuẩn `BorderRadius.md` (12px), loại bỏ hoàn toàn dập nổi 3D hoặc bóng đổ cộm.
- **Khoảng đệm cuộn an toàn cho Floating Dock:** Khi sử dụng thanh điều hướng đáy dạng viên thuốc nổi (`floating-pill` / `frosted-glass`), mọi màn hình cuộn phải cấu hình `contentContainerStyle` có `paddingBottom: 120px - 140px` (hoặc `Spacing.massive * 2 + Spacing.lg`) để đảm bảo các thành phần cuối danh sách và các nút thao tác không bị thanh dock che khuất.
- **Đa ngôn ngữ hóa triệt để (100% i18n):** Mọi nhãn chuỗi, prompt hướng dẫn OCR, trạng thái cảm biến, và thông báo modal xác thực phải được định nghĩa đầy đủ trong cả `src/i18n/locales/vi.json` và `src/i18n/locales/en.json`.

## Swipe actions on list cards
Use `AppSwipeableRow` from the common barrel with controlled `open` and `onOpenChange`. Keep one open row ID in the list and close it on vertical scrolling, navigation, filters or busy state. Actions accept translated labels, icon slots, disabled/destructive flags and callbacks. Full swipes only reveal; deletion must still require explicit confirmation. Provide equivalent accessible card actions or a labelled menu button. Reuse PanResponder horizontal intent checks so vertical scrolling/taps remain native. The component uses global theme/accent/radius and both system and saved reduced-motion preferences.

- **Tài Liệu Vận Hành & Đấu Nối Master Guide:** Chi tiết toàn diện về phân tích kiến trúc 3 tầng, hướng dẫn đấu nối Make.com / n8n / Docker Gateway, payload JSON schema, và lộ trình phát triển được lưu tại [HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md](file:///home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform/docs/eveSense/HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md).

### Kho Kịch Bản Tự Động Hóa & Trợ Lý Ảo Gemini AI Copilot (2026-11-03)

- **Trợ Lý Ảo Đàm Thoại 2 Chiều & Đính Kèm File (`MultimodalDialogueSheet`):**
  - Mở rộng khung đối thoại trợ lý ảo với nút đính kèm file/ảnh (biểu tượng kẹp ghim `Paperclip`) kèm thanh xem trước định dạng viên thuốc (attachment preview pill) hiển thị tên tệp và kích cỡ.
  - Hỗ trợ đối thoại hỏi đáp ngữ cảnh tự nhiên (kiểm tra tính hợp lệ hóa đơn, đối soát thuế VAT, kiểm tra hạn mức ngân sách tháng, kiểm tra định mức xe công vụ).
  - Khi gửi tác vụ, trường `hasImage`, `imageUri`, `fileName` được đóng gói trong payload để chuyển tiếp sang hệ thống tự động hóa.
- **Quy Chuẩn Lọc Bỏ Gói Tin Ping Tự Động (Clean Ping Filter Rule):**
  - Mọi kịch bản kết nối Make.com hoặc webhook bên ngoài bắt buộc phải có Bộ lọc (`Filter: taskName Exists` hoặc `event != "evesense.ping"`). Các lệnh bấm "Gửi thử" (Test Ping) từ ứng dụng sẽ lập tức nhận phản hồi `HTTP 200 OK` mà không ghi các dòng trống `%` vào Google Sheets hay cơ sở dữ liệu.
- **Kho Blueprint Mẫu Chuẩn Cho Make.com (`deploy/make/workflows/`):**
  - `01_gemini_smart_expense_copilot.json`: Bóc tách hóa đơn, lọc sạch Ping, đối soát VAT 8% và ghi vào Google Sheets kèm lời khuyên tài chính từ Gemini 1.5 Flash.
  - `02_gemini_vision_drive_catalog.json`: Nhận ảnh đính kèm từ điện thoại, upload Google Drive, Gemini Vision phân tích thị giác và ghi bảng tính.
  - `03_field_incident_gemini_copilot.json`: Lắc máy báo sự cố hiện trường, Gemini AI phân tích rủi ro và bắn Gmail khẩn cấp kèm checklist an toàn.
  - `04_conversational_ai_chat.json`: Trợ lý đối thoại 2 chiều hỏi đáp trực tiếp qua Webhook với lịch sử ngữ cảnh.
  - Toàn bộ danh mục 4 blueprint này được đồng bộ và hiển thị trực quan trong màn hình **Thư viện mẫu (`TemplateLibraryScreen`)**.

### Reviewed Android build dependencies (2026-11-02)

Declare the Babel export-namespace plugin and RN-matched hermes-compiler directly for pnpm release bundles; cap Android bundle workers at two. Align root Kotlin2.2.10 with the resolved Gradle Kotlin/KSP toolchain. Keep main's existing scripts/android.js launcher and navigation versions: these fixes do not require downgrading dependencies or replacing the runner. Native dependencies require rebuilding the app.

### Quy Chuẩn Quang Học Liquid Glass & Bán Kính Đồng Tâm (2026-11-03)

- **Viền Kính Quang Học (Optical Refractive Rim):** Bề mặt kính `variant="glass"` tuyệt đối KHÔNG sử dụng nét kẻ tối màu than/đen (`rgba(0, 0, 0, 0.08)`). Ở Light Mode, viền kính bắt buộc là viền trắng phản quang `rgba(255, 255, 255, 0.80)` kết hợp với specular highlight trên đỉnh `rgba(255, 255, 255, 0.75)` và nền sứ quang học `#FFFFFF` (hoặc `rgba(24, 27, 38, 0.85)` ở Dark Mode). Mọi nét viền và mặt lưng phải tạo thành một khối thấu kính tinh khiết đồng nhất, triệt tiêu hoàn toàn hiện tượng lệch màu và đường xám đục bao quanh lòng card trắng.
- **Triệt tiêu Hiện tượng Android Elevation Bleed (Android Translucent Elevation Rule):** Trên Android, bất kỳ View nào mang hiệu ứng `variant="glass"` hoặc nền bán trong suốt đều phải đặt `elevation: 0` tuyệt đối (kể cả khi bật các cấp độ `shadow="sm" | "md" | "lg"`). Nếu đặt `elevation > 0`, RenderNode nguyên bản của Android sẽ kết xuất ambient shadow ngay bên dưới chu vi của View, khiến bóng đen xuyên thấu qua lớp kính tạo thành một vành xám đục bẩn (25px dirty gray shadow band) viền quanh mép thẻ.
- **Loại Bỏ Anti-pattern Container Lồng Nhau (Direct Card Layout Standard):** Tuyệt đối không lồng `AppListItem` hay các container phân cấp bên trong `<AppCard padding="none">`. Phải dàn layout phẳng trực tiếp bên trong thẻ (`AppCard padding="base"`) với `templateCardRow`, `templateCardContent` để toàn bộ diện tích bề mặt thẻ là một khối màu đồng nhất 100%, không sinh ra hai hình chữ nhật lọt thỏm lệch màu.
- **Công Thức Bán Kính Đồng Tâm (Concentric Corner Rule):** Mọi phần tử lồng bên trong góc card phải tuân thủ công thức $R_{\text{inner}} = R_{\text{outer}} - \text{padding}$. Thẻ có $R_{\text{outer}} = 16\text{px}$ và padding đều $14\text{px}$ thì khối icon lòng trong có $R_{\text{inner}} = 12\text{px}$ (`BorderRadius.md`), kèm viền vi sợi $1\text{px}$ màu pastel tương ứng.
- **Hợp Nhất Lớp Cảm Ứng (Unified Surface Touch):** Truyền `onPress` trực tiếp vào `AppCard` để hiệu ứng chạm và phản hồi xúc giác diễn ra trên toàn bộ bề mặt bo tròn $16\text{px}$, không lồng thêm `TouchableOpacity` bên trong `AppListItem`.
- **Cân Bằng Đối Xứng Cụm Nút Hành Động & Modal Trung Tâm (Centered Modal Dialog & Action Buttons 50/50 Standard):** 
  - Hộp thoại xác nhận Action Node / Trợ lý ảo (`MultimodalDialogueSheet`) được trình bày dưới dạng **Modal đặt chính giữa màn hình** (`justifyContent: 'center'`, `alignItems: 'center'`, `animationType="fade"`) với bán kính bo tròn 4 góc $24\text{px}$ (`BorderRadius.xl`), chiều rộng cân đối `maxWidth: 440`, tạo khoảng thở thanh thoát cân bằng cả trên và dưới so với thanh điều hướng nổi.
  - **Hợp Nhất Header Tinh Gọn (Streamlined Unified Header):** Hợp nhất tiêu đề, avatar AI, cột sóng âm thanh động (`waveBarsGroup`), kênh liên kết và chứng chỉ bảo mật (E2EE/TLS) vào một thanh header siêu gọn (~46px). Triệt tiêu việc xếp chồng 2 khối header cồng kềnh trước đây, tiết kiệm hơn 50px chiều dọc để ưu tiên không gian hiển thị tối đa cho đoạn chat đối thoại ở giữa.
  - **Tách Biệt Khu Vực Nhập Liệu & Triệt Tiêu Đè Lên Chat (Docked Interaction Section & Zero Overlap):** Khối nhập liệu (`interactionSection`) bao gồm nút đính kèm, micro và ô nhập văn bản được đưa ra ngoài ScrollView chat và ghim cố định ngay phía trên chân trang. Khung chat đối thoại (`modalBody`) sở hữu toàn bộ không gian cuộn độc lập, loại bỏ hoàn toàn giới hạn cứng `maxHeight: 260`, triệt tiêu triệt để tình trạng các thẻ gợi ý (quick reply chips) bị đè lấn hoặc va chạm với thanh nhập liệu.
  - **Chuẩn Màu Nút Primary Chữ Trắng Tinh Khiết (Crisp White Primary Button Text):** Nút hành động chính "Xác nhận gửi đi" bắt buộc sử dụng màu chữ trắng tinh khiết `#FFFFFF` (`confirmBtnText: { color: '#FFFFFF', fontWeight: '700' }`) đi cùng icon trắng đồng bộ trên nền màu chủ đạo `theme.primary`, tuyệt đối không để chữ bị chuyển sang màu đen gây tối và mất thẩm mỹ.
  - Chân trang (pinned footer) dành riêng trọn vẹn cho cụm nút đôi đối xứng 50/50: Nút "Hủy" bên trái (`variant="outline"`) và "Xác nhận gửi đi" bên phải (`variant="primary"`) với `paddingVertical` cân xứng.
- **Chuẩn Hóa Màn Hình Cài Đặt Theo Base UI (Settings Screen Base UI Standard):**
  - Màn hình cài đặt phải tích hợp đầy đủ công năng từ Base UI: bộ chọn 6 màu sắc chủ đạo (`AccentPalettes`), chuyển đổi phong cách bề mặt `apple-glass` vs `default`, nút mở nhanh `ThemeStudioModal`, và danh sách thông tin hệ thống chuẩn hóa bằng `AppListGroup` + `CupertinoIconTile` (hiển thị kiến trúc Fabric & TurboModules). Đáy cuộn trang phải thiết lập `contentBottomInset: 180` để không bị che bởi floating bottom nav.
- **Tiêu Chuẩn Icon Vector Phẳng (Triệt Tiêu Emoji Hệ Điều Hành):**
  - Mọi thành phần điều khiển, segmented control, nút bấm preset và nhãn kích hoạt cảm biến tuyệt đối KHÔNG sử dụng emoji hệ điều hành (`🍏`, `📱`, `⚡`, `👆`, `🎙️`, `📸`...). Bắt buộc sử dụng icon vector phẳng từ `lucide-react-native` (kích thước chuẩn 14-16px, strokeWidth 2-2.5) với màu sắc semantic hài hòa.
- **Quy Chuẩn Bán Kính Bo Góc Segment Đồng Tâm (Concentric Segment Control):**
  - Các khối Segmented Control nằm trong thẻ card $16\text{px}$ phải sử dụng `variant="standard"` (bán kính ray ngoài $12\text{px}$, con trượt trượt $10\text{px}$), triệt tiêu hoàn toàn dạng viên thuốc kéo dài 9999px gây xung đột hình học với khung thẻ bo vuông/squircle.
- **Phân Cấp Màu Sắc Nút Thao Tác (Button Contrast & Hierarchy):**
  - Trong các cụm nút hành động đôi: Nút Xác Nhận (Confirm) giữ vai trò Primary CTA nổi bật (nền `colors.primary`, chữ và icon `#FFFFFF`); Nút Hủy (Cancel) giữ vai trò Secondary trung tính (`variant="outline"`, viền mảnh hairline, màu chữ và icon theo `theme.text`), tránh hiện tượng hai nút cùng tranh chấp màu rực rỡ gây nhiễu thị giác.
- **Truyền Thuộc Tính Flex Toàn Cục Trong `AppButton` (Global Layout Forwarding):**
  - `AppButton` tự động trích xuất các thuộc tính dàn trang (`flex`, `flexGrow`, `flexShrink`, `flexBasis`, `width`, `minWidth`, `margin`, `alignSelf`) từ `style` và truyền vào `<Animated.View>` gốc, đảm bảo các nút bấm khai báo `style={{ flex: 1 }}` luôn giãn đều 50/50 tự nhiên trong hàng flex.
- **Kiến Trúc Module Mở Rộng & Sẵn Sàng Chợ Ứng Dụng (Extensible Modular Architecture & App Store Ready):**
  - **Hệ Thống Tiện Ích Mở Rộng (Extension Framework - `src/extensions/`):** Phân chia module theo 3 lớp: `trigger` (kích hoạt phần cứng/cảm biến), `processor` (xử lý dữ liệu/AI cục bộ hoặc cloud), `forwarder` (kết nối webhook, Make.com, n8n, self-hosted Docker container). Hỗ trợ đầy đủ cờ `standaloneSupported` và `selfHostSupported`.
  - **Bóc Tách Thực Thể & Hóa Đơn Cục Bộ On-Device (`src/services/ai/localParser.ts`):** Nhận diện tức thì số tiền (VND định dạng chuẩn, `175.000đ`, `175k`, `2.500.000`), ngày lập, mã số thuế (MST) và danh mục nhà cung cấp (Highlands, Phúc Long, Petrolimex, Grab...) trong <30ms, không phụ thuộc kết nối mạng.
  - **Hàng Đợi Ngoại Tuyến & Hầm Dữ Liệu An Toàn (`src/services/evesense/offlineQueue.ts`):** Khi ở chế độ Độc lập (Standalone) hoặc khi mất mạng, toàn bộ dữ liệu tự động lưu trữ mã hóa vào hầm AsyncStorage cục bộ và đồng bộ lại khi kết nối phục hồi, chống mất mát dữ liệu tuyệt đối.
  - **Phân Tuyến Ping Kiểm Tra Tuyệt Đối (Ping Separation & Clean Sheets):** Các kịch bản tự động hóa Make.com bắt buộc chia Router thành 2 nhánh: Nhánh Tác Vụ Thật (có điều kiện `taskName` tồn tại) xử lý AI và ghi Google Sheets; Nhánh Ping Kiểm Tra phản hồi ngay HTTP 200 `PING_OK`, tuyệt đối không ghi dòng rác (chỉ có `%` và timestamp) vào bảng tính.
  - **Tối Ưu Khối Hero Chi Tiết Mẫu (Streamlined Template Hero Card):** Gom toàn bộ cụm Icon, Tiêu đề (`variant="h2"`) và các Badge phiên bản/kênh điều phối vào một hàng ngang cân đối (`templateHeroTopRow`), mô tả tóm tắt đặt ngay phía dưới, triệt tiêu hoàn toàn hiện tượng phân tách 4 hàng lắt nhắt gây lãng phí không gian dọc.
  - **Chuẩn Chip Nút Phụ Trên Header (Floating Pill Header Action Chip):** Nút hành động phụ trên Header dạng viên thuốc (như `Studio UI`) phải sử dụng dạng Chip siêu gọn (`headerStudioChip`, height ~28px, paddingHorizontal: 10px, margin phải 4px) với màu nền bán trong suốt `${theme.primary}14`, triệt tiêu hoàn toàn việc dùng `AppButton` size lớn gây tràn viền đè lấn lên vỏ viên thuốc.
  - **Kiến Trúc Điều Hướng Đa Phương Thức Tam Tầng (Tri-Modal Master Intent Router Architecture):**
    - Chi tiết đặc tả tại `docs/eveSense/KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md`.
    - Hỗ trợ 3 chế độ linh hoạt có thể chuyển đổi:
      1. `Cloud-First AI Router`: Gửi toàn bộ ảnh và giọng nói lên 1 Webhook Make.com duy nhất, sử dụng Gemini 1.5 Flash làm Agentic Router tự động rẽ nhánh (Google Sheets, Calendar, Drive, Slack).
      2. `Edge / Local-First`: Sử dụng Speech-to-Text và `localParser.ts` phân loại và lưu trữ vào Offline Vault an toàn không phụ thuộc mạng.
      3. `Hybrid Adaptive (Master ⭐)`: Tự động kết hợp cả hai — Voice NLP nhận diện tức thì trên máy (<50ms) chuyển mode trực quan trên UI; Ảnh tĩnh gửi lên Cloud Gemini Router để rẽ nhánh thông minh. Hỗ trợ khóa thủ công (Manual Override Lock) khi cần thao tác hàng loạt.

### Reviewed shared UI surfaces (2026-11-02)

Keep appearance in the existing store and Theme Studio. The floating-pill header uses a real pill radius by default; explicit radius/variant overrides and stored preferences still win. Floating/frosted docks and the pill header use card-colored F5 surfaces and stronger borders; labels remain fully opaque. Selected nav fill/border is clearer without replacing the mesh background.

Use `readableAccentColor` for small accent labels on tonal surfaces: retain primary when it meets4.5:1, otherwise try primaryDark and finally black/white. Filled buttons use `readableOnColor`, preserving explicit caller colors; minimum button target is44dp. Light info text uses cyan700. These checks cover known opaque palette pairs, not arbitrary translucent/custom surfaces or full-app accessibility conformance.

Glass card highlights must follow the same radius as the card, with pointerEvents="none" so the decorative layer never captures touches. OfflineBanner placement="inline" reserves layout space for navigation shells; existing floating placement remains the default. Preserve main's AppCard surface/gap/disabled/accessibility API, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar and AppSwipeableRow when backporting; do not replace these with older study-branch files.

Validation messages (AppInput/AppSelect/AppDateTimeInput) and destructive list labels use errorText rather than fill-red; selected AppSelect/outline segments use readableAccentColor. Keep caller overrides available.
## Tri-Modal router implementation (03/11/2026)

`routingMode` thuộc unified store, mặc định `hybrid_auto`, lưu bền bằng action có kiểm tra hydration và rollback. UI phân biệt Auto với manual override; chip suy luận không khóa tác vụ tiếp theo. Xem [nhật ký triển khai](eveSense/TRI_MODAL_IMPLEMENTATION.md) để theo dõi tiến độ và giới hạn thực tế.

Edge Local luôn bỏ qua webhook; Cloud Auto không chạy parser local. Draft nhập, đính kèm thật và phản hồi REVIEW_REQUIRED phải được giữ đúng qua bước xác nhận. Không dùng dữ liệu cảm biến, ảnh, transcript hoặc kết quả AI mô phỏng như kết quả thực. Hàng đợi phải báo lỗi lưu/đọc và không cắt mất bản ghi cũ khi đầy; không mô tả AsyncStorage là kho mã hóa hay khẳng định đã có tự đồng bộ.

Xác minh router ngày 03/11/2026: lint 0 lỗi/cảnh báo, TypeScript 0 lỗi, Jest 15 suites / 134 tests PASS. Chi tiết và giới hạn kiểm tra thiết bị/Make trong nhật ký router.

## Workspace local orchestration (03/11/2026)

Launcher riêng `scripts/local-dev.cjs` ở workspace điều phối app/Gateway/Docker bằng Node built-ins. Giữ launcher Android của base và dependencies của app nguyên vẹn. Chờ health đúng EveSense trước khi mở app, chỉ tái sử dụng Metro đúng project, dừng các tiến trình/container do phiên tạo và giữ volume/dịch vụ có sẵn. Cấu hình cá nhân ở `.env.local` được bỏ qua trong Git; không ghi secret vào hướng dẫn. Chi tiết tại [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md).

### Rà giao diện thực tế trên Android (03/11/2026)

Đã truy cập emulator và build/cài app thành công. Sửa cục bộ modal dùng nền đặc theo sáng/tối khi theme glass, trạng thái disabled của nút thêm ghi chú, tint vùng ngắm, căn mô tả kết nối và tự cuộn chip nhận diện vào vùng nhìn thấy. Không sửa Core/Base. Chi tiết ảnh và kết quả kiểm tra tại `docs/eveSense/UI_REVIEW_2026-11-03.md` (tính từ root mobile repo). Kiểm chứng cuối lượt được cập nhật tại tài liệu đó.

Kết quả rà UI cuối lượt: Android emulator build/install và kiểm tra ảnh thực thành công; Light/Dark, modal có bàn phím, rộng 360dp và chữ 130%. Lint/TypeScript sạch, Jest 15 suites / 134 tests PASS. Đã khôi phục density 272, system font scale 0.85 và app Light Mode. Bằng chứng và phạm vi chưa kiểm tra trong `docs/eveSense/UI_REVIEW_2026-11-03.md`.

### Modal chat rộng hơn theo Telegram/Copilot (03/11/2026)

Giữ nút bo tròn có viền; modal gần toàn màn hình theo safe area, chat cuộn độc lập, header/ngữ cảnh gọn và composer đủ chiều ngang với hàng công cụ dưới. Hướng dẫn dài mở qua Chi tiết; phản hồi dài thuộc body chat. Chỉ sửa component tính năng. Tiến độ, nguồn tham khảo và xác minh tại `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` (tính từ root mobile repo).

Modal chat mới đã kiểm tra bằng ảnh emulator Light/Dark, 360dp/chữ 130% với bàn phím: giữ viền nút pill/circle, composer đủ chiều ngang, phản hồi và Chi tiết cuộn trong body. Lint/TypeScript sạch, Jest 15 suites / 136 tests PASS. Hai test mới giữ draft qua Chi tiết và giữ text/ảnh đến xác nhận. Xem `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` để biết nguồn tham khảo và giới hạn.

### Bảo toàn cấu hình trên emulator (03/11/2026)

Khi rà UI, ghi nhận và khôi phục cả `fontScale`, `globalControlSize`, `headerSize` trong app cùng font/density Android; không dùng Reset Theme thay cho đổi Light/Dark. Dữ liệu Make thuộc package/AVD, không được tái tạo từ Git hoặc `.env.local`. Không dùng clear/uninstall để sửa build. Điều tra hoặc khôi phục storage phải có backup, tránh lộ credentials và dừng app trước khi ghi database bên ngoài Zustand. Xem `eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md` để phân biệt bằng chứng, thao tác khôi phục và nguyên nhân chưa xác định.

### Cấu hình cá nhân trong commit

Không nhúng URL Make thật vào mẫu mặc định hoặc tài liệu versioned. ConnectionManager dùng URL nền `https://hook.eu1.make.com/`; URL thật do người dùng nhập trong Settings. Tệp `.env.local` tham chiếu của workspace được ignore và không tự import vào AsyncStorage. Thay URL mẫu trong source không đổi kết nối đã lưu trên thiết bị. Loại bỏ URL khỏi bản hiện tại không xóa URL đã có trong lịch sử Git.

### Configuration backup and delivery receipts

Backup chỉ dùng allowlist `configurationSchema`, format/version rõ ràng, không xuất login/media/chat/queue. JSON chứa thông tin kết nối chưa mã hóa: cần consent trước Share, preview hostname/counts trước import và xác nhận thay thế. Restore chỉ qua action store đã được phê duyệt, cùng mutation queue/validation/rollback; không ghi trực tiếp AsyncStorage từ màn hình. Ba preference contrast/shadow/control variant phải được persist. HTTP 2xx chỉ là accepted; completed đòi status nghiệp vụ cùng eventId khớp. Lỗi ghi lịch sử không được gây gửi lặp. Nhật ký metadata tối đa 100, không chứa nội dung thu nhận hoặc credentials.

Phản hồi AI từ scenario cũ vẫn được hiển thị kèm trạng thái accepted/chưa xác nhận nghiệp vụ nếu thiếu eventId. Các mẫu 01–04 echo eventId sau action thật; chỉnh blueprint trong repo không tự cập nhật scenario Make. Chỉ status nghiệp vụ cùng eventId khớp mới được gắn completed.

Xác minh cuối lượt backup/delivery: app lint/TypeScript sạch, 17 suites / 165 tests PASS; Share sheet và restore snapshot qua UI Android đã kiểm tra, mở lại app giữ cấu hình/kích thước. Server test và blueprint validation PASS; không gửi Make thật. Bằng chứng và giới hạn trong `docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md` (từ root mobile repo).

### Phân biệt UI mô phỏng và chức năng thiết bị thật

Không gọi waveform Animated/timer là thu âm, nhận diện lệnh, phát hiện sensor hoặc engine realtime. Các lựa chọn giọng/wakeword/TTS chưa có engine phải ghi rõ preference/mô phỏng; stop/unmount hủy timer demo. Với ảnh thu nhận, parser header/size không đủ xác nhận tệp đọc được: chỉ bật gửi và đưa byte vào draft khi Native Image onLoad; onError giữ note/chặn gửi, callback preview cũ phải bị vô hiệu hóa. Không bỏ nút để che feature chưa tích hợp. QA phải báo hardware chưa triển khai và Cloud chưa xác minh tách khỏi lint/tsc/Jest.


## Native capture — 04/11/2026

Sáu dependency và quyền native đã được người dùng duyệt. Android đã build/cài và kiểm tra camera chụp ảnh thật, photo picker, PDF/TXT/M4A, ghi âm/dừng/nghe lại. Nút micro ghi M4A/AAC tối đa 60 giây; nút sóng âm chuyển lời nói thành chữ qua recognizer hệ điều hành. Edge chỉ chấp nhận model ngoại tuyến đã cài, không tự tải hoặc fallback mạng. iOS chưa được build/runtime trên Linux.

Tối đa 3 tệp, 2 MiB/tệp; provider không báo kích thước cần tải tệp về máy trước. JSON gửi webhook tối đa 5 MiB theo byte UTF-8, không gửi URI/cache path. Payload offline trên 16 KiB được lưu trong Documents riêng, index AsyncStorage bị giới hạn 1 MiB để tránh tràn SQLite CursorWindow. Hàng đợi vẫn là plaintext; mục lỗi mạng/408/429/5xx được tự gửi lại theo backoff khi app mở (cùng `event_id`, không trùng). `recordingSession.ts` và hook cục bộ quản lý quyền/start/stop/background, dọn đúng file app sở hữu và tránh callback của bản nháp cũ can thiệp bản mới. Nút hoàn tất/đóng biên nhận đóng dialog mà không gửi lại tác vụ.

Kết quả byte, giới hạn STT/host microphone và ảnh UI: `docs/eveSense/NATIVE_MEDIA_VERIFICATION_2026-11-04.md` (đường dẫn tính từ root mobile repo). Ba gates cuối: lint/TypeScript sạch, 21 suites / 203 tests pass. Không thay common/navigation/store; toàn bộ cấu hình cá nhân được đối chiếu giống bản trước khi cài APK.

Launcher workspace dev mặc định thêm `--active-arch-only` để build đúng kiến trúc thiết bị đang kết nối, giảm tải khi thử native. Giữ nguyên lựa chọn `reactNativeArchitectures` rõ ràng hoặc APK `--binary-path`; không đổi cấu hình ABI/release của mobile repo. Script workspace là cấu hình local ngoài hai Git repo; hướng dẫn trong `docs/LOCAL_DEVELOPMENT.md`.


## Rà giao diện Cử chỉ — 04/11/2026

Đối chiếu Home, hộp thoại native và màn Cử chỉ trên emulator với cấu hình cỡ chữ nhỏ hiện có. Chỉnh cục bộ GestureVoiceSettings: chip tác vụ/độ nhạy có vùng chạm tối thiểu44dp, nhãn/trạng thái có thể xuống dòng, thẻ giọng có khoảng cách cho badge. Dùng Typography/Colors/ControlSize từ tokens, đưa toàn bộ motion/tone style vào styles.ts qua StyleSheet.create; không sửa common/store/navigation/native/dependencies. Giữ đủ nút mô phỏng, các lựa chọn giọng và ánh xạ cử chỉ.

Mô tả mới phân biệt ghi âm thật ở Tác vụ với mô phỏng tại màn Cử chỉ, không nói buông micro sẽ gửi ngay. Tiêu đề giọng nêu rõ chưa phát âm thanh; wakeword/TTS/accelerometer vẫn cần tích hợp như báo cáo native. Bằng chứng/QA mới nằm trong docs/eveSense/UI_POLISH_2026-11-04.md.


## Workspace Git và onboarding team — 04/11/2026

Mobile vẫn là repo độc lập trên `feat/evesense`; repo workspace cha ghim `app/` và `server/` bằng Git submodules. Khi có workspace, đọc `docs/TEAM_SETUP.md` tại workspace root và chạy `npm run setup`, sau đó `npm run dev` tại root. Nếu chỉ clone mobile, dùng hướng dẫn mobile hiện có. Commit/push repo con trước rồi mới cập nhật con trỏ repo cha; không commit trong detached HEAD. Credentials và dữ liệu app/AVD không được chuyển bằng Git.

Workspace và Gateway đã có remote GitHub: [EveSense-Workspace](https://github.com/Tunhoclaptrinh/EveSense-Workspace), [EveSense-Gateway](https://github.com/Tunhoclaptrinh/EveSense-Gateway). Hướng dẫn clone/setup cho team: [TEAM_SETUP.md](https://github.com/Tunhoclaptrinh/EveSense-Workspace/blob/main/docs/TEAM_SETUP.md). Git dùng SSH; không cần gh auth login để push khi SSH key đã hoạt động.


### Workflow catalog and deferred model artifacts — 2026-11-05

WorkflowCatalogPanel is feature-local to TemplateLibrary; styles use tokens in
styles.ts. Bundled manifests are generated from server/src/modules/workflows/catalog
by root pnpm workflows:sync; workflows:check verifies canonical blueprint hashes,
Gateway asset copies and app snapshot. Validate strict bounded schemas; metadata
cannot define executable/credential fields or mutate global routing/connections.
Keep Cloud setup_required until independently configured/UAT. GET catalog is public
reviewed metadata; manual reads never forward saved auth, cookies/device IDs or task
payloads. Retain current catalog on failure; remote state stays screen-local.
Sharing paths uses OS Share because existing Base clipboard is in-memory only.

Native dependency/runtime proposal is deferred by explicit user decision. No weights
or module integration. modelInstaller is an unwired port/guard factory with pinned
package revisions, consent, fresh checks, size/hash verification, partial/atomic
commit and scoped cancellation/removal; mock tests are not inference benchmarks.
Preserve current Core/store/native/dependencies; broader past archive approval does
not authorize this runtime. See the app dossier workflow-catalog-2026-11-05 report.


### Approved native runtime bridge — 2026-11-05

The owner explicitly approved the previously deferred native proposal: pin
llama.rn0.13.0-rc.9, update pnpm lock and necessary native autolink/build only.
Keep common/navigation/store/RN and OS permissions unchanged. The native runtime
probe lazily installs JSI and reads backend metadata, single-flight with a3s UI
deadline; it never creates a model context or downloads weights. Linked status
must remain distinct from hardware eligibility and inference readiness. The
installer remains unwired/canInstall=false, so no misleading download action.
Snapshot/foreground guards preserve screen lifecycle; fallback uses existing
parser. Follow the native-runtime-2026-11-05 dossier for verified build/runtime
scope, upstream checksum artifacts and pnpm postinstall recovery. iOS/physical
inference/release require separate evidence; never infer them from unit mocks.


### Recent activity refinement —2026-11-05

Keep dispatch-history behavior local to EveSenseHome/DispatchHistoryPanel. Sort a
copy and group visible results by device calendar day; show full year/time in
expanded details. Header search is on-demand and clears keywords when closed,
retaining status filter; reset scrolls the filter rail to All without animation.
Preserve loaded rows on read failure, stale-read guards,3/10paging and all7receipt
states. No resend/polling or storage protocol change. Row heading and explicit
Details button share one expanded ID. Header actions stack for large fonts/narrow
screens; all targets stay44dp and styles use companion StyleSheet/tokens.
Use React.ComponentRef<typeof ScrollView> for RN0.87 refs, not the old class type.
Android QA uses existing records only, restores exact preferences and compares all
storage hashes; never inject successful Cloud events for screenshots. Evidence is
in the ui-activity-refinement-2026-11-05 app dossier,30suites/313tests pass.


### Evidence archive panel refinement — 2026-11-05

Keep archive presentation in EveSenseHome/components/EvidenceArchivePanel;
ArchiveContents handles bounded conversation/media previews, presentation.ts
handles metadata search/status/size. Sort copies; preview3 entries, more10,
collapse. Search metadata only; never eagerly read every archive. Message
preview10/more10 must not truncate the full text sent to OS Share. Read/remove/
share/Drive errors are separate; single-flight and lifecycle/revision guards
prevent duplicate actions and stale reads. Deleting B preserves opened A.
Keep confirmation, original media, Drive metadata and existing privacy/quota
instructions. Pending Drive is not saved Drive or completed business work.
For keyboard visibility use the existing Home scrollRef, the native wrapper ref,
keyboardDidShow/onLayout and measured viewportTop + token spacing. Clean up
keyboard listeners; do not edit shared keyboard/Base/native behavior.
Styles stay in companion styles.ts. No store/schema/dependency changes.
Android evidence and mocked failure/paging coverage live in the app dossier
ui-archive-refinement-2026-11-05;31suites/324tests and workspace17 pass.

## Flat surface style (UI refactor, batch 1 — 2026-12-10)

`themeStyle` keeps two values. `default` (Settings label "Phẳng") is truly flat and is the style the UI refactor targets; `apple-glass` ("Kính mờ") keeps the previous look.

- `LiquidGlassBackdrop` paints an opaque `theme.card` fill when not glass, so header and bottom nav need no per-screen handling.
- `AppCard`, `AppButton`, `AppSegmentedControl` render their `glass` variant as outlined / outline / standard when flat. `AppHeader` search uses `filled`.
- `StatusBarScrim` takes `solid` and drops the gradient fade when flat.
- `Shadows.sm` is empty and `Shadows.md` is minimal: separate surfaces with border and background. Keep `lg`/`xl` for overlays.
- Bottom nav active tint is `theme.primaryDark` (readable on both light and dark).
- New screen code must not add blur, mesh or gradient chrome without checking `isGlassTheme`.

## Home appearance ("Giao diện của tôi", 2026-12-10)

- Nút mở lại phần giới thiệu ở góc trên trái màn Ghi nhận dùng linh vật `JadeRabbit` và giữ vùng chạm của nút trên thanh tiêu đề.
- State: `useAppStore.homeAppearance` (`scene`, `mascot`, `showProfiles`, `showTasks`), changed with `setHomeAppearance(patch)`. Types and the storage parser live in `src/types/appearance.ts`; the store version is unchanged because missing values fall back to defaults. Reset with the theme settings and included (optional) in configuration backups.
- UI: `src/screens/EveSenseShared/appearance/` (`AppearanceSheet`, `SceneBackdrop`, `JadeRabbit`, scene palettes with light and dark variants). Opened from the palette button on Capture and from Settings.
- Accent, corner preset (including the pill preset), control size, surface style and light/dark reuse the existing theme settings; do not add parallel ones.
- Capture controls take their corners from `radiusTokens.control` and their size from `globalControlSize`.
- Scenery is decorative vector art: no pointer events, hidden from accessibility.

### Capture screen layout and banner (2026-12-10)

- Tab headers use the layout's default floating pill: do not pass `floatingHeader` on the four tab screens.
- `CaptureHero` is the scenery banner with link-style status (mode, destination; the destination always opens connection setup) above one pill dock (record, raised shutter, message).
- `BannerStage`: greeting, then tips every 4.5 s after 5 s idle. A `notice` (no destination, or undelivered captures) replaces greeting and tips. No rotation when unfocused, disabled, recording, a profile is picked, motion is reduced or `homeAppearance.tips` is off. Only advertise features that exist.
- Home uses one accent: profile bubbles and task chips take `theme.primary`. Picking a scene also sets the matching accent (`SCENE_ACCENTS`).
- Quick tasks are one swipeable rail with a pinned "Recent" link; thumbnails of recent captures are no longer shown on Home.
- With `AppScrollView` inside a row, size it with `flexGrow/flexBasis` through `containerStyle`; its own `flexGrow: 0` overrides `flex`.
- With `PressableScale`, layout of the touch target goes in `containerStyle`, not `style`.

### Hands-free and edge tray (2026-12-10)

- Swipe up from the record button (56 dp) locks hands-free; the banner tip and the edge tray also open it, so it does not depend on the gesture.
- `useHandsFree` restarts `createNativeDictation` after each utterance, pauses after 30 s of silence, on background or on recognizer errors. Nothing is ever sent by voice: "gửi"/"send" as a whole utterance opens the review sheet with `initialNote`.
- `EdgeTray` (Capture only) opens by tap, or by a drag starting clear of Android's edge back gesture; a drag from the very edge belongs to the system. Toggle: `homeAppearance.edgeHandle`.

### Android home screen widget (2026-12-10)

- `CaptureWidgetProvider` + `res/layout/widget_capture.xml` (RemoteViews, light and `-night` colors, `values-vi` strings). It shows no user data.
- Taps go to `WidgetActionActivity`, which is **not exported**: no deep link, so web pages and other apps cannot open the mic or camera this way. Keep it that way.
- JS reads the tap once through `consumeWidgetAction()`; `useWidgetActions` runs it on launch and resume. An open draft wins over a new shortcut. Nothing is sent without the review step.
- Adding it: banner tip or Settings → "Widget màn hình chính" (`pinCaptureWidget`, Android 8+), else a manual-instructions alert. iOS has no widget yet.

### Tab screens (2026-12-10)

- Activity, Library and Settings headers lead with a `SoftIcon`; row and tile icons use the same single accent (no per-category rainbow on these tabs).
- `SceneBanner` (EveSenseShared/appearance) is the shared scenery card. Activity shows the 7-day send count in Lần gửi (local saves excluded), the record count in Hồ sơ and the queue count in Trên máy. Library shows a suggested template. Each banner follows the chosen scene and mascot.
- Settings order: personalisation and widget, capture, connections (+ add link), display, experience, data, about.

## Capture chat (2026-12-10)

`EveSenseHome/components/MultimodalDialogueSheet/` is a full-screen chat. It replaces the earlier centred-dialog rule for this sheet.

- `MultimodalDialogueSheet.tsx` holds state; `chat/` holds the views (`styles.ts`, `parts`, `EmptyState`, `DraftCard`, `MicButton`, `AttachPanel`, `SendPanel`, `OptionsPanel`, `FieldPanel`, `HistoryPanel`, `PhotoEditor`). Panels are drawn inside the one Modal, never as nested modals.
- One mic: tap dictates, hold records, slide left drops, slide up keeps recording hands-free (`useNativeCapture.releaseRecording`). Typing turns the mic into the add arrow. `/` lists templates.
- Draft card: type, amount, seller, category, location. Confirmed values travel in `payload.data.fields`, so the server contract is unchanged.
- Ways to send: now, at a time, on Wi-Fi, several destinations, device only, masked text (`maskSensitive`). Scheduled items use the foreground outbox (`nextAttemptAt`, `data.wifiOnly`, `data.connectionId`): they leave only while the app is open.
- `services/evesense/captureDrafts.ts` keeps drafts and the text of sent captures (40 entries, own AsyncStorage key, not part of configuration backup, no files or recordings).
- Android `EveSenseCapture` module (`services/device/captureTools.ts`): on-device OCR (bundled ML Kit Latin model), rotate/crop/cover/draw with EXIF dropped by re-encoding, coarse location on request, clipboard, calendar "new event" screen, unmetered-network check. Without the module the matching controls are hidden.
- Every new handler prop is optional; a missing handler hides its control.

- Solid `danger` and `success` buttons (`AppButton`) use rose-600 / emerald-700 so their label is white at AA contrast (approved Core change, 2026-12-10).
- Dates in the chat and the queue follow the app language (`vi-VN` / `en-US`), never the device default. A send that was timed or held for Wi-Fi and not yet attempted (`plannedSend`) reads as waiting: it is not a retry and does not count as unsent.
- Draft card extras: up to six named fields (`payload.data.fields.custom`), often-used amounts and category chips in the amount panel, and a split-reminder offer after an expense is sent. Location asks every enabled provider and says it is working while it waits.

## Sub-screens (2026-12-10)

Template details, Advanced, task editor, voice/gesture and security screens share one layout: `AppScreenLayout` with the default floating pill header, `SectionLabel` + grouped rows, primary actions in the footer dock. `EveSenseShared/Disclosure` collapses large technical blocks (on-device AI, workflow catalog, native icon notes) behind a single row; `RoutingModePicker` is a row of pill radios.

## Liquid surface style (2026-12-10)

`themeStyle` is `'liquid' | 'apple-glass' | 'default'`; Liquid is the default. Use `isGlassStyle()` / `isGlassTheme` for "any glass" checks and `isLiquid` for Liquid-only finishing. The material lives in `constants/liquid.ts` (`liquidSurface`, `LIQUID_CARD_RADIUS = 26`): an inner bright rim plus a wide accent-tinted `boxShadow`, never `elevation`. It is applied by `AppCard`, `AppListGroup`, the pill `AppHeader`, `AppBottomNav` and the `AppScreenLayout` footer, which becomes a floating dock. Fresh installs also default to the pill radius preset; stored `'apple-glass'` from before this change is moved to Liquid once (`surfaceRevision`).

`AppScreenLayout` keeps `Spacing.md` under the pill header, so content never touches it at rest or while scrolling.

Scrollable screens fade their top edge (`fadingEdgeLength` in `ScreenWrapper`, Android only) so content dissolves under the header.

The header pill floats over scrolling content by default (`headerFloating` in the store, "Thanh tiêu đề: Nổi / Cố định" in Settings); the fixed option keeps it above the content with a short 18 dp top fade.

Connection cards (`ConnectionManager`) follow the sub-screen style: `SectionLabel` heading, `SoftIcon` row with name and URL, pill badges, tonal actions.

Home quick-task rail (10/12/2026): the add button is the last item of the horizontal rail, "Gần đây" is a pill matching the task chips, and the rail uses `fadingEdgeLength` equal to its content padding so nothing is dimmed at rest. Local to `screens/EveSenseHome`.

Template library (10/12/2026): solid selected chip (local style on `AppChip`), compact tiles with the handler badge on the icon row, tighter section gap. `SceneBanner` draws a left-to-right veil behind its copy for contrast (affects every screen that uses it).

Practical templates (10/12/2026): 22 AI-backed templates are generated by `scripts/gen_templates.py` (workspace root) into `constants/practicalTemplates.ts`, `TemplateLibrary/practicalIcons.ts`, the locale files, the Gateway workflow catalogue and `server/deploy/n8n/workflows/`. Edit the table there, never the outputs, then run `pnpm run workflows:sync`. Setup: `server/deploy/n8n/AI_TEMPLATES.md`.

Template thumbnails and flow (10/12/2026): `TemplateThumb` draws input → template → handler from the category colour; `TemplateDetails` shows `TemplateFlow`, whose texts (`fields`, `check`, `rule`) are written by `scripts/gen_templates.py` from the same table that builds the n8n workflows.

AI results (11/12/2026): the generated workflows answer with `aiReply` (labelled lines of the extracted data); the capture sheet shows and reads it. The Gateway forwards `status`, `eventId`, `aiReply` and `suggestions`. Time limits: AI step 25 s, Gateway forward 28 s, app 30 s per capture (the ping keeps the 10 s of FR-TXN-09).

Activity tabs (10/12/2026): `segmentColors` in `screens/Activity/styles.ts` restyles `AppSegmentedControl` through its props (soft accent tint thumb, white track); the shared component is unchanged.

History filters (10/12/2026): the selected filter in `DispatchHistoryPanel` is a soft accent tint, matching the Activity tabs.

History rows (10/12/2026): each record in `DispatchHistoryPanel` is a tinted tile, "show more" (a text button with a chevron) and the about icon share one footer row.

Screen rhythm (10/12/2026): every screen spreads `screenRhythm` (`screens/EveSenseShared`) into its content style so content lines up with the header edges. Activity search lives in the header; `DispatchHistoryPanel` takes `query`/`onClearQuery` and hides its own box then.

Floating header gap (10/12/2026): `FLOATING_HEADER_GAP` in `ScreenWrapper/styles.ts` is 12 (was 8), approved by the user; it applies to every screen with a floating header.

`AppHeader` `shadowLevel` (10/12/2026, approved): `'flat' | 'soft' | 'strong'` for the floating pill, default `'soft'`; screens pass it through `header={{ shadowLevel: 'strong' }}`.

Settings search (10/12/2026): the header search filters rows and connections, accent-insensitive (`screens/EveSenseSettings/settingsSearch.ts`). A new row needs its own entry in the `show` map.

Settings connections (10/12/2026): `ConnectionOverview` draws each destination as a card (platform monogram, name, platform and host only, test state) with a dashed add button; list groups on Settings drop their own bottom margin so the screen gap is even.

Choice bars (11/12/2026): screens spread `useSegmentedLook()` (`screens/EveSenseShared/segmented.ts`) onto `AppSegmentedControl` so every bar matches.

Settings (11/12/2026): theme, accent, surface and header live only in the "My look" sheet; Settings keeps the entries to it and to detailed customisation, plus language.

Advanced settings (11/12/2026): connection cards share `ProviderMark` and show the webhook host only; one add button; built-in modules sit behind a disclosure.

Appearance (11/12/2026): "My look" is its own screen (`screens/AppearanceSettings`, route `AppearanceSettings`, link `settings/appearance`), replacing the sheet. A banner photo is copied into app storage (`homeAppearance.bannerUri`, drawn by `HomeBackdrop`); it is not part of configuration backups.

Advanced (11/12/2026): header search filters routing, connections and tools; "test" on a connection card is a text link; AI, workflows and modules share one section.

Expanded blocks on Advanced (11/12/2026): no second heading under a disclosure row, secondary actions are text links, no box inside a box.

Task editor (11/12/2026): AI templates preselect an n8n or Gateway connection and warn when none is chosen (`QuickTaskEditor/aiDestination.ts`); webhook addresses show the host only. The app is named "EveSense" on both platforms.

Default destination by template (12/12/2026): a webhook pasted in the task editor becomes an n8n or Make connection by the template's `templateProviders` (one kind: that kind; both or unknown: a `make.com` host means Make, otherwise the editor asks "Make / n8n"); see `QuickTaskEditor/destinationByTemplate.ts`. On Home, a selected task with no own destination only binds to a connection of a kind its template ships for, never the first Make connection.

In-use tasks and connection usage (25/12/2026): the Templates tab gets a first "Đang dùng (n)" chip in its category rail once a task is saved, and opens on it; it shows `TemplateLibrary/components/InUseTasks` (narrowed by the library search) in place of the template grid, one card per saved task built on the same surface and `TemplateThumb` as its template's tile, ending with a "Thêm từ mẫu" tile that opens All; template tiles made into tasks carry an "Đang dùng (n)" pill that opens the chip; each card shows its template (the "Dùng khi nào" text stays in the editor), the connection it sends to (provider and host only, never the webhook path) and that connection's health from `connectionHealth` as an `AppBadge` on the picture. Cards are built from base components (`AppCard` glass, `AppBadge`, `AppListItem`, `AppButton`): tapping the card edits the task, and Test sits on the destination row. `services/evesense/taskUsage.ts` (`tasksUsing`, `taskDestination`, `taskUsages`) is the shared source; Settings connection cards use it to show "Dùng cho" chips or a "Chưa dùng" pill. A capture with no picked task never falls back to a connection bound to a saved task (that connection expects the task's data), and a new AI task preselects only a Gateway, never a single-workflow n8n webhook (`aiDestination.ts`). Photo templates block Send until a photo is attached, unless their `PRACTICAL_TEMPLATE_INFO` entry sets `textInstead: true` (currently only `split_bill`): then a typed note or filled fields count too, because the Make split-bill scenario reads only `note`. While the workflow asks back, a typed reply is checked by the router twice in parallel: with the question as context and the current task as `selectedTaskId` plus `offerSwitch: true`, and on its own with no task named (amid the conversation the rewrite folds the earlier note into it, and with a task named the model keeps it), where a pick of another task at confidence 0.8 or more also counts: content that clearly belongs to another task comes back as an offer to switch (the validator keeps it instead of forcing the selected task), so the reply starts a new capture there instead of being sent as the answer. Without `offerSwitch` a selected task is still always kept. Prompts in Vietnamese (26/12/2026): the router prompt (`ROUTER_PROMPT_VERSION` 2026-12-26.1) and the rewrite prompt (`REWRITE_PROMPT_VERSION` 2026-12-26.1) are written in Vietnamese, and so is the on-device router prompt in `src/services/ai/onDevice/preprocess.ts`; JSON keys, action names ("route", "ask", "chat", "none") and input labels (`capture.text`, `conversation`…) stay in English because the model must return or read them exactly. Editing either prompt still means bumping its version and its pinned hash.

Task editor preview (11/12/2026): a quiet card with the task button and one hint under a section heading; the destination appears only in its own field.

Launcher icon (11/12/2026): the moon-rabbit mascot head on a rose gradient, as an Android adaptive icon (`drawable/ic_launcher_{foreground,background,monochrome}.xml`), WebP fallbacks for Android 7, and the iOS AppIcon set.

### Completion pass (11/12/2026)
- Activity > Trên máy: tap an item to read, edit, copy, share, set a reminder, resend or delete; header search covers all three segments; editing an already-tried item sends it under a new `event_id`; upcoming reminders are listed with cancel.
- Android: share text, images, audio, PDF or CSV into EveSense (`useSharedContent`, native `EveSenseShare`); local reminders (`EveSenseReminders`, inexact AlarmManager, notification permission asked on first use). Neither exists on iOS yet.
- Chat accepts `shared` / `onSharedConsumed` (review only, never auto-send) and no longer raises the keyboard on open; "/" opens a command list (`MultimodalDialogueSheet/chat/`).
- Home: one-time intro (`introSeen` in `useAppStore`), distinct vibration for success / queued / error, and one more listening round after a hands-free capture is confirmed when continuous conversation is on.
- Gestures screen: real speech-to-text and shake tests, system-voice presets named by what they change, wake word shown as unsupported.
- Settings: read-only "Bảo mật & dữ liệu" sheet; its text (`evesense.security.*`) must change together with signing, encryption, vault, backup and HTTPS code. `SecuritySettings` stays a dev-only demo.
- Bottom sheets in app screens use `useSolidSheetStyle()` because the glass theme makes cards translucent.
- `AppBottomSheet` (core, approved change): its scroll view uses `keyboardShouldPersistTaps="handled"`, so a button in a sheet fires on the first tap while the keyboard is open.
- LAN Gateway (approved): `network_security_config.xml` permits cleartext app-wide (it cannot name IP ranges); public HTTP is refused by `classifyEndpoint` (`services/security/endpoint.ts`) on save, pairing, HITL, test, send and the Gateway workflow catalog (GET without credentials). It parses the address itself because React Native's `URL` misreads hosts. New calls to user-supplied addresses must use it.

### Layout tidy-up (11/12/2026)
- Settings: backup/restore opens from a row in "Dữ liệu" (`ConfigurationBackupPanel` takes `visible`/`onClose`); connections are one grouped card.
- Activity: the history list has no outer card, and its result count shows only while filtering or searching.
- `SceneBanner` is shorter (smaller mascot, two-line subtitle) on every screen that uses it.
- Chat empty state: shortcuts sit three to a row; the template library has no intro line under its suggestion.
- Gestures: the try-out card follows the theme. Template detail: the three figures share one strip.
- Home is two blocks: the scenery card and one capture panel (`CaptureHero` `footer`): the three capture buttons on a light primary tint, saved tasks as an evenly split flat row (`TaskChip flat`), and one line with the newest capture that opens Activity (`components/RecentRow`, outbox merged with the delivery journal).

### Chat with the AI (11/12/2026)
- The chat keeps its earlier turns until it is closed (`services/evesense/chatTurns.ts`, `chat/Thread.tsx`); nothing is stored.
- `history` (6 turns, 1000 characters each, always masked) goes only to the connection that already received those turns; it is also inside the first `geminiParts` text. Local routing and send-to-many to other destinations carry none.
- Ask-back: a reply `status: "REVIEW_REQUIRED"` with `aiReply` and `suggestions` (up to 4, 60 characters) appears as a question with tappable answers; one tap sends the same capture again with the answer added. The generated n8n workflows do this when the model returns `question` and `options`. This is separate from the §7.4 confirmation (`HitlSheet`), which needs a `callback_url`.
- While waiting, a bubble names the destination and says so if it takes long. Replies are not streamed.

### Taking a workflow to n8n or Make (11/12/2026)
- Template details and the workflow catalogue have "Sao chép JSON" and "Lưu file" (`services/evesense/workflows/blueprints.ts`, `EveSenseShared/BlueprintActions.tsx`). The app carries every workflow file, so no Gateway is needed. n8n accepts the JSON pasted onto the canvas; Make needs the file ("Import Blueprint").
- After changing any workflow file run `pnpm run workflows:sync` from the workspace root (`scripts/gen_templates.py` now does): it refreshes the Gateway copies, `catalog.snapshot.json` and `blueprints.snapshot.json`. `workflows:check` reports drift.
- Server tests run against `dist`: build first (`npm run build && npm test`).

### AI money book on Make (11/12/2026)
- `scripts/gen_make_money_book.py` builds the Make blueprint `07_so_tai_chinh_ai.json`, its guide and catalog entry `ai-money-book`: Make calls the AI (gemini-3.8-flash, then gemini-3.5-flash-lite, then openrouter/free) and `server/deploy/make/sheets/so_tai_chinh.gs` writes the user's private spreadsheet and any linked shared funds from whatever columns each tab has (adds rows, appends columns and tables on request, asks back when a value does not fit). Not yet run in a real Make or Google account.

### Simple receipt template for Make (11/12/2026)
- Catalog entry `receipt-drive-sheets` (`server/deploy/make/workflows/08_hoa_don_drive_sheets.json`, guide `09_HOA_DON_DON_GIAN_GUIDE.md`): webhook → Google Drive upload → Google Sheets row → reply, with no AI or Apps Script. Amount, vendor and category come from `data.fields` as the user entered them. A first import showed empty File Name and Data (wrong Drive mapper keys, since fixed); the fixed file has not been re-imported.

## Workflow templates: featured and imported (11/12/2026)
- The Template library shows "Mẫu quy trình": the import button and the user's imports; the bundled `ai-invoice-drive` scenario is only on its own `ai_invoice` template. It is also first on the expense template screen (`FEATURED_WORKFLOW_ID`).
- Imports (file picker or paste) go through `sanitizeBlueprint` before anything is stored: connections, webhooks, resource ids, e-mail addresses are removed; keys and secrets become `DAN_*` placeholders. Imported templates live in AsyncStorage (`@evesense_custom_templates_v1`, 20 at most), not in `useAppStore` or backups.
- Before cleaning, `sanitizeBlueprint` checks the minimum shape (`TEMPLATE_SHAPE_ERRORS`): an empty `flow`/`nodes` list gives `templateEmpty`; a Make step without `module` gives `makeMissingModule`; n8n needs a `connections` object (`n8nMissingConnections`) and a trigger node (type ending in `Trigger`, `.webhook` or `.start`; `respondToWebhook` does not count, `n8nMissingTrigger`). `WorkflowTemplates` shows `evesense.workflowTemplates.<code>`. Every bundled blueprint passes (`__tests__/blueprint-shape.test.ts`).
- `__tests__/gateway-workflow-integration.test.tsx` runs app -> fake Gateway -> fake workflow for `business_card` (n8n, photo), `meeting_minutes` (n8n, text) and `ai_invoice` (Make): destination by template kind, `data` holds every `templateFields.json` key, returned `fieldSchema` appears as `draft-field-workflow-<key>`, and 4xx/5xx keep the capture queued. `fetch` is faked; no real n8n/Make runs.
- A template with placeholders offers "Điền khóa": typed values go only into the copied text or saved file and are never stored.
- The cleaner works by key names and known key formats; a secret under an unusual name can pass, so check a file before sharing it.
- `ai-invoice-drive` is the Gemini scenario that ran in Make on 11/12/2026 with one synthetic receipt, with account values stripped; the stripped file itself has not been re-imported.
- `ai_invoice` is its own template (first in the library) and the only workflow on its screen; `ai-invoice-drive` no longer appears under the expense template.
- Template `shared_savings` + `shared-savings` workflow (`10_quy_tiet_kiem_ai.json`, Make modules only, no script): a transfer screenshot fills the next empty ledger row, deduplicated by transaction code. Asks who sent it (suggestions Tuấn/Kim) when unclear. Not yet imported or run in Make.

## Confirm before sending a photo (11/12/2026)
- A photo in the chat is read with the existing on-device ML Kit OCR (`captureDetection.ts`): transfer or receipt, amount, transaction code. The matching installed task is selected and `ConfirmCard` asks once; "Thêm chi tiết" opens the full draft. OCR values are shown only; the workflow reads the photo again.
- A reply starting with "CHƯA GHI" is labelled "Chưa ghi", not completed.
- Chat options (intent chips, remind, split, keep record, extra field) live in the "+" panel; starter tiles are behind "Xem gợi ý".
- The task editor accepts a pasted HTTPS webhook and creates the task's own Make connection on save.

### Compact draft card in chat (11/12/2026)
- `MultimodalDialogueSheet/chat/DraftCard.tsx` uses `chat/draftCardStyles.ts` (`theme.card`, `theme.border` 1px neutral border, 24 dp radius, light shadow): header shows `"Bản nháp"` (preserving sent/waiting status titles) and the `"Loại"` value chip (`draft-field-type`) on the right.
- Only fields with values render as `>= 44` dp rows; empty editable fields render as compact `+ <Field>` chips retaining their `draft-field-*` testIDs.
- `DestinationPill` (`draft-destination`) is a single tappable lock line (`"Gửi đến {{destination}}"` / `"Chỉ lưu trên máy, không gửi đi"`), placed after auxiliary rows and above the 48 dp `"Gửi"` button (`confirm-capture`) and 48 dp circular `"⋯"` menu button (`send-menu`).


## Modal thêm nội dung trong chat — 11/12/2026

`MultimodalDialogueSheet/chat/Panel` có tùy chọn `centered` cho Attach, Send, Options và Field; giữ History/Photo editor toàn màn hình. Modal cách mép 20 dp, bo 28 dp, cao tối đa 85%, nội dung cuộn và nút header 44 dp. Màu ô hành động lấy từ theme; style nằm trong `chat/styles.ts`. State lớp Attach nằm tại màn hình chat: Back Android về lớp chính trước khi đóng, mở lại luôn ở lớp chính. Giữ mọi testID, hành động và điều kiện disabled/capability; nhãn mới có cả vi/en. Xem [kết quả kiểm chứng](eveSense/CHAT_ATTACHMENT_MODAL_2026-12-11.md).


## Trường động trong bản nháp — 11/12/2026

Form của EveSenseHome lấy các trường từ cấu hình mẫu hoặc phản hồi workflow (`fields`/`data`, `fieldSchema`, `missing`). Dữ liệu có kiểu được kiểm tra ở `services/evesense/workflowFields.ts`; giá trị người dùng đã sửa không bị phản hồi AI sau ghi đè. Chỉ dựng điều khiển khai báo, không thực thi mã hay suy diễn form từ `aiReply`. Giữ các điều kiện ảnh/tệp bắt buộc, xác nhận gửi và biên nhận chỉ đọc. `CaptureFields.workflow` là metadata cục bộ; payload `data.fields` chứa thêm các khóa giá trị đúng kiểu cho workflow, đồng thời giữ trường cũ/custom.

Mẫu khai báo ở `src/services/evesense/templateFields.json` (đọc qua `services/evesense/workflowForm.ts`), mỗi mẫu là `{ family?, money?, fields, routerFields? }`: `family` là nhóm (expense, inventory, calendar, incident), `money` là key của ô tiền (ô đó bắt buộc với router, mẫu có `money` được tính là chi tiêu), `fields` là form, `routerFields` là các ô router được điền khi mẫu không có form (lịch hẹn). Router (`cloudRouter/02-input/tasks.ts`) và bộ tách trên máy (`onDevice/preprocess.ts`) chỉ đọc từ đây; thêm mẫu mới thì khai báo ở file này, không viết danh sách mẫu trong code. Giới hạn 64 trường workflow, 64 trường riêng, 4000 ký tự/giá trị và cấu trúc sâu tối đa 5 lớp. Chi tiết: [hợp đồng và kiểm chứng](eveSense/DYNAMIC_CAPTURE_FIELDS_2026-12-11.md).

## Hộp thoại đóng bản nháp trong chat — 11/12/2026

- `MultimodalDialogueSheet/chat/DiscardDialog.tsx` và `chat/discardDialogStyles.ts` thay khối cảnh báo trên thanh nhập bằng modal giữa màn hình (`discard-draft-notice`), nền mờ `rgba(43,27,42,0.4)`, thẻ tối đa 326 dp, bo 28 dp, nền đặc `Colors.light/dark.card`, biểu tượng tài liệu tròn 56 dp và các nút dọc rộng hết thẻ cao 48 dp.
- Hỗ trợ 3 trạng thái: nháp lưu được (Lưu nháp / Tiếp tục sửa / Bỏ bản nháp), đang ghi âm (`media.audioBusy`: Tiếp tục ghi / Dừng và bỏ) và nháp không lưu được (ẩn Lưu nháp, Tiếp tục sửa làm nút chính, mô tả không hứa lưu). Chạm nền mờ hoặc Back Android đều quay lại sửa; giữ `disabled` khi `isTransmitting` và hiện lỗi lưu ngay trong hộp thoại.


## Hành động dạng liên kết trong chat — 11/12/2026

Theo `CHAT_LINK_STYLE_PROMPT.md`, quy tắc mới thay kích thước bo góc của các prompt chat cũ: thẻ/modal 16 dp, nút chính 12 dp, tối đa một nút đặc mỗi bề mặt. Hành động phụ dùng `TextLinkButton` không nền/viền, vùng chạm >=44 dp; chữ cảnh báo bỏ nháp dùng ghost màu lỗi. Lựa chọn giữ `selected`/`disabled` và trợ năng nhưng chỉ nhấn bằng chữ đậm/màu chủ đạo. Ba hành động ảnh trong modal cao 72 dp, chỉ có icon/chữ. Chỉ thay hình thức trong thư mục `MultimodalDialogueSheet/`, giữ các guard ghi âm/lưu nháp/trường động và mọi testID. Ảnh/log kiểm chứng giữ local tại `.local/chat-link-style-2026-12-11/` của workspace.


## Số tiền OCR thuộc về bản nháp ảnh — 11/12/2026

`MultimodalDialogueSheet` đưa số tiền OCR vào `fields.amount` và các trường mẫu tương đương `amount`/`total`, không bật `edited`. Theo dõi nguồn tự điền ở phạm vi màn hình: bỏ/đổi ảnh chỉ xóa số của ảnh cũ còn nguyên; số người dùng sửa, xác nhận lại hoặc xóa trống được giữ. Kết quả OCR về muộn sau đổi ảnh/đóng/gửi bị bỏ qua. Đổi tác vụ từ thẻ xác nhận giữ ảnh và các giá trị tương thích trong form mới. Kết quả workflow `completed` vẫn cập nhật giá trị cuối. Không đổi Core/store/native hay định dạng lưu trữ. Test hồi quy: `__tests__/photo-amount.test.tsx`.


## Tên tác vụ đã cài trong chat — 11/12/2026

`MultimodalDialogueSheet` so tác vụ đang chọn với danh sách đã cài theo `name`, cùng quy tắc với thẻ xác nhận ảnh. Nếu khớp, tiêu đề và dòng Loại trong bản nháp cùng dùng tên tác vụ (kể cả tên riêng); không dùng profile auto để suy ra rằng tác vụ chưa được chọn. Giữ ưu tiên tên khi archive bật và các fallback Tự động/ghi nhanh hiện có. Đây chỉ là nhãn hiển thị, không đổi profile, nơi gửi hoặc payload.

## Hoạt động: tab Trên máy và Hồ sơ

Hành động phụ là chữ liên kết, không có nút đặc. Hồ sơ: chạm dòng để mở, mũi tên chỉ hiện Đóng/Xóa mà không đọc tệp (hồ sơ hỏng vẫn xóa được). Thanh chuyển tab gạch chân chỉ đổi qua props ở `ActivityScreen`.

## Hoàn thiện trước đóng băng code

- Banner và nhãn nơi nhận ở trang chủ theo cấu hình kết nối chung, không theo tác vụ vừa đóng; nơi gửi trong chat không đổi.
- Bản nháp của mẫu có form riêng chỉ hiện Nơi bán/Danh mục khi form có trường đó hoặc đã có giá trị; lời hỏi chia tiền chỉ cho mẫu chi tiêu. Nhãn trong `templateFields.json` viết hoa chữ đầu.
- Chữ người dùng đọc nói "webhook của bạn (Make hoặc n8n)", không dùng "local", "Edge Local".
- Tab Lần gửi dùng bộ lọc chữ, liên kết và `HistoryIconButton`.

## Trang chủ, xác nhận ảnh, Lần gửi và thư viện — 12/12/2026, đợt 3

- Trang chủ giữ vòng tròn làm hàng chính; hàng `ĐÃ GHIM` chỉ chứa tác vụ ghim, ẩn khi rỗng. Tác vụ ghim khớp cả mẫu và tên với vòng tròn được đặt tại vòng tròn đó, giữ nút chạy và testID `run-task-*`; theo yêu cầu ngày 12/12/2026, vòng tròn bỏ biểu tượng bút và thao tác sửa. Tác vụ tên riêng vẫn ở hàng ghim với nút chạy/sửa. Khi ẩn hàng vòng tròn, tác vụ ghim vẫn hiện bên dưới. Tên chip một dòng có dấu ba chấm; Gần đây và Thêm vẫn truy cập được.
- Khung ảnh trong chat dùng viền 1 dp màu nhấn alpha 25%, nền đặc theo sáng/tối và `Shadows.sm`; icon cắt/bỏ ảnh trung tính. Giữ nút xác nhận đặc và hai liên kết Đổi tác vụ/Thêm chi tiết.
- Tab Lần gửi đưa xóa/làm mới vào `AppHeader.rightActions`; xóa vẫn hỏi xác nhận. `DispatchHistoryPanel.hideHeader` chỉ ẩn phần đầu lặp khi dùng tại Activity, giữ mặc định cho panel độc lập. Tổng kết tuần là chú thích dưới danh sách; banner ở Hồ sơ/Trên máy giữ nguyên. Bộ lọc Lần gửi và thư viện là chữ cuộn ngang, mục chọn có gạch chân, không nền/viên thuốc.
- Thẻ thư viện bỏ nhãn Tự động hóa mặc định, giữ nhãn Trên thiết bị, icon màu, hai cột, Nhập mẫu và banner gợi ý. Không đổi dữ liệu mẫu.
- Test mới: `home-pinned-tasks`, `photo-confirm-card`, `activity-sent-layout`, `library-filters`. Lệnh nặng qua `flock /tmp/evesense-heavy.lock`, RAM khả dụng tối thiểu 1500 MB, Jest một worker; máy ảo/Metro và kiểm giao diện do người dùng thực hiện.

## Mẫu AI chưa có đích — 12/12/2026

QuickTaskEditor hiện chú thích lỗi nhỏ cạnh phần Đích/Webhook cho các mẫu AI thực dụng, `ai_invoice` và `shared_savings` khi thiếu kết nối từ xa hoặc URL trống. Kết nối đã xóa, đích Trên thiết bị và kết nối URL trống cũng được coi là chưa có nơi gửi. Lưu vẫn bấm được nhưng phải xác nhận Vẫn lưu / Thêm nơi gửi; lựa chọn thứ hai giữ bản nháp và cuộn về ô cấu hình. Đích/webhook hợp lệ lưu thẳng, giữ kiểm tra tên, HTTPS và nhà cung cấp.

Không suy luận kết quả từ chuỗi thông báo. Home truyền `result.delivery` vào feedback (hai dòng được người dùng duyệt); chat chỉ dùng kết quả thành công `delivery: local` để hiện biên nhận lưu trên máy. Nếu không có đích từ xa, dòng tổng kết nói rõ “Đã lưu trên máy, chưa gửi đi vì tác vụ chưa có nơi gửi”; giữ các dòng phản hồi/cảnh báo phụ và đồng bộ nút sao chép/đọc. Kết quả gửi từ xa/chờ gửi/lỗi giữ nguyên. Chủ động lưu trên máy khi đã cấu hình đích không bị báo là thiếu đích. Không đổi dispatcher, định dạng lưu trữ hay Core. Test mới: `ai-missing-destination-editor.test.tsx`, `ai-missing-destination-chat.test.tsx`.

Dọn sót vòng 5 (mục E): chi tiết hồ sơ chỉ hiện 8 ký tự đầu của mã sự kiện kèm liên kết "Sao chép mã" (sao chép đủ mã); chip "Làm lại như lần trước" ở chat trống mở đầu bằng tên tác vụ (bỏ khi chưa phân loại); xóa khóa thừa `evesense.details.statVersion`. Dòng "Đã gửi" trong chat chưa tự đổi sang "Đã hoàn tất" khi Hoạt động hoàn tất sau đó. Test: `evidence-archive-panel`, `chat-empty-state-again`.

## Loa trong Rảnh tay — 12/12/2026

`HandsFree/useSmartSpeaker` bổ sung vòng đọc lại rồi xác nhận trên bộ nghe hiện có, với bốn trạng thái Chờ/Đang nghe/Đang hiểu/Đang đọc. Mic dừng trước TTS, đợi thời lượng ước tính hiện có rồi dừng TTS trước khi nghe tiếp; callback cũ bị chặn theo generation. Lệnh gửi/đồng ý/hủy là cả câu, ưu tiên trước từ khóa; từ khóa chỉ nhận ở đầu câu khi Chờ và màn mở. Không gọi dispatcher trực tiếp: ghi chi tiêu, nợ và nhật ký chuyển về callback xem lại. Nhắc và xóa bản nháp lưu máy cần xác nhận riêng; tối đa hai lần hỏi lại. Dùng parser, kho nháp và bộ đặt nhắc hiện có. Số tiền hỗ trợ dạng chữ số và đơn vị, chưa có bộ hiểu số viết bằng chữ.

`microphoneLease` chỉ là khóa tài nguyên tạm theo token; cài đặt toàn cục vẫn ở `useAppStore`. Người dùng đã duyệt ghép `EveSenseHomeScreen.tsx` và `MultimodalDialogueSheet/useNativeCapture.ts`. Mọi lối mở Rảnh tay dùng cửa sổ 2 giây và rung ngắn một lần theo cài đặt; lắc/chạm đúp/mic không mở chat khác khi Rảnh tay đang mở. Recorder/dictation giữ token từ trước bước xin quyền đến khi dọn xong; sau hộp quyền chỉ lấy lại mic nếu còn trống. Dictation chờ kết quả chữ cuối Android trước khi nhả, callback cũ không được tác động chủ mới. Không ngắt âm thầm lượt đang làm.

Metadata đã xác nhận chọn tác vụ đã cài đúng mẫu, giữ nguyên đích; chưa cài thì tái dùng `selectTemplate` hiện có. Nhả mic trước khi mở màn xem lại, vẫn cần người dùng bấm gửi ở đó. Lệnh Hoạt động mở tab hiện có, mới nhất ở trên, không thêm route/lọc ngày. Không đổi điều hướng, service dispatch hoặc Core.

Mặc định từ khóa tắt; cấu hình cũ giữ nguyên qua merge hiện có. Chưa kiểm nhận dạng tiếng Việt trên máy thật nên giữ nhãn chưa hỗ trợ, dùng chạm vòng tròn làm chính. Tất cả nút Dừng/Nghe tiếp/Thoát/Xem lại còn đủ; hành động phụ là liên kết, hoạt ảnh tuân Giảm chuyển động. Test mới: `smart-speaker`, `smart-speaker-sheet`, `speaker-home-integration`, `speaker-microphone-integration`; log local ở workspace `.local/smart-speaker-2026-12-12/`.
## Google Gateway account

- Keep Gateway account sessions in the unified app store without AsyncStorage persistence. Match the session to the exact Gateway HTTPS base (including the proxy prefix) before sending a bearer token.
- The production account screen signs in with Google OAuth or Firebase email/password. Submit passwords directly to Firebase over HTTPS. Exchange the Firebase ID token for a Gateway session only after a project-scoped Firebase account lookup confirms the Gmail is verified. Prefix Firebase account identifiers to preserve existing Google and device IDs. Assign owner permissions on the Gateway when either provider verifies the configured owner Gmail. Device management opens a dedicated screen by local connection ID, reuses sign-in at the canonical Gateway base, and resumes device management on return.
- Use a single settings action on each connection card for editing and confirmed local removal. Put the shared paste-link action beside add below the list. Notify users when a connection test fails and keep historical failures off the cards.
- Group saved Gateway workflows by canonical Gateway base. Put one device management action on the group card and choose the device registry within the management screen. Each workflow row opens read-only device details and offers confirmed local removal. Keep re-pairing on the row for revoked devices.
- Keep the sign-in and registration forms on the dedicated Gateway authentication route. Pass the normalized Gateway base from the Account screen, show a success toast, and return to Account to display workflows. The Google callback opens the app with a parameterless link. Keep the finish handle in memory and resume on foreground. Nested pairing and admin forms keep their existing inline sign-in context.
- Use the existing EveSense app icon and high-contrast outlined `AppInput` fields on both authentication tabs. Scope the layout and appearance to `src/screens/Auth`.
- The dedicated Gateway authentication screen uses a full-bleed background and a standalone, accessible back button inside the safe area.
- Give authentication tab labels the full width of their controls and fit them on one line. The registration action uses the localized **Create account** label.
- Place the web management link above the Account screen's Workflow card and the refresh action beside the heading. Put device actions to the right of each workflow row. Confirm local removal and reuse connection deletion and secret cleanup. Keep the Gateway workflow listed so the device can reconnect.
- The Gateway Account screen uses the themed Settings pill header with the accessible back action to the left of the title.
- Use the public account Gateway configured in `src/screens/Auth/accountGatewayConfig.ts` (keep it in sync with `server/auth-gateway/.env` via `pnpm run auth-gateway:sync-url` from the workspace root; default placeholder is `https://gateway.example.com`, never commit ephemeral tunnel URLs). The issuer exchanges short-lived, single-use grants with configured Gateway peers over HTTPS. Each peer checks its configured issuer and grants access using its own owner and workflow memberships. Keep peer sessions in memory and revoke them along with the primary session on app sign-out.
- Assign new connections to the active verified Gmail and issuer. Move account-owned connections out of the active list during sign-out while preserving their IDs and device vault entries. Match older pairings by the account's device list and exact dispatch URL. Restore local connections on sign-in to the same account and keep a capture bound to its original destination.
- Sync connection IDs, names, provider types and canonical paired Gateway dispatch URLs to the account Gateway. Keep webhook credentials and device tokens on the device. Synced descriptions on new devices are visible but stay outside the runnable list until the user configures or pairs them.
- Connections also displays authorized Gateway workflows that have never been paired on this device. Group them under the Gateway with an explicit pairing action and omit duplicate synced rows.
- The Gateway card settings icon opens the existing connection editor. For cards without saved Gateway settings, prefill the dispatch URL and create the connection only on Save. The separate device management link resolves against the matching signed-in Gateway session even when no connection has been paired.
- Capture destination pickers and routing exclude unpaired Gateway management roots. Use pairing metadata to keep the default workflow selectable at the same dispatch URL.
- Gateway registration uses Gmail, password and confirmation, with Firebase email verification. Remember me writes only after verified sign-in, using the Android Keystore-backed vault for the latest credentials per Gateway. Keep passwords out of the app store and configuration backups. Delete the saved entry when the option is turned off.
- Connection cards and editors omit manual test actions. Saving and pairing still run the existing connection check.
- Remove a saved Gateway root only when its exact Gateway base has no remaining paired or account-bound workflow and the root has no independent authentication or successful test. Version 3 of the persisted store applies this cleanup to old signed-out workflows and clears their vault secrets after persisting the migration.
- Open the web dashboard from an app session with a one-use handoff in the URL fragment. The Gateway compares the Gmail verified by Google or Firebase on that session with `GATEWAY_OWNER_EMAIL`. Clear the fragment before exchange. Enter the optional Gateway admin key on the HTTPS dashboard and submit it in a same-origin POST. Dashboard sessions from the handoff or key are scoped to admin APIs and stay in browser memory.
- Separate **Đăng nhập** and **Tiếp tục với Google** with a centered **Hoặc** on the signed-out dashboard. The app sign-in link accepts only a canonical HTTPS Gateway base and an optional valid workflow ID. On success the app uses the existing dashboard handoff. Open the admin-key form from **Thử cách khác** and clear the key when returning to the sign-in options.
- Exchange the Google OAuth code and read verified Gmail from Google on the Gateway. Use the account identifier on device claims. Require owner approval before issuing credentials for each device. The deployable Gateway issues Google invitations and keeps previously issued device credentials valid. The app can still pair with older servers using their existing invitation protocol.

Intent step (26/12/2026): the cloud router rewrites the message when the chat has history, then classifies it (`cloudRouter/05-intent`) into exactly three intents: greeting (`06-greeting` replies and asks what to note), off-topic (`07-off-topic` answers the question) and action (`08-route` loads the task descriptions and picks one of the user's Make / n8n workflows; a correction of the last send goes back to that workflow). The route prompt only answers `route` or `ask`. All prompts are in Vietnamese with pinned versions and hashes; intent cases are in `__tests__/fixtures/intent-cases.json` and `node scripts/eval-intent.mjs` checks them against OpenAI without calling Make.


## Chốt học phần và nhánh base — 26/12/2026

Chủ dự án chọn giữ bản EveSense đầy đủ trên main và thêm nhánh base của App-CrossPlatform để tái sử dụng. Base lấy component hiện tại, tách domain sản phẩm khỏi shell/store/navigation và chia theme thành core dùng chung cùng hai preset: default (light/Apple Glass/Aurora theo tag archive/base/pre-evesense) và evesense (dark/Liquid/minimal). Hai preset dùng một store và cùng component, không sao chép UI theo theme. Xem hướng dẫn ở nhánh base; sửa shared code thành commit có phạm vi riêng trước khi đưa sang sản phẩm.

Bản chốt đồng bộ 36 workflow, gồm ba interaction workflow setup_required. Nguồn generator form được cập nhật để giữ metadata family/money/routerFields đã có ở app; 30 form nghiệp vụ và hai định nghĩa chỉ phục vụ router. Fixture setup giữ rõ ngoại lệ .env.local.example để không phụ thuộc ignore toàn cục của từng máy. Kiểm thử app bổ sung xác nhận ba workflow mới và vẫn giữ readiness chưa nghiệm thu.

Tài liệu cá nhân, cấu hình, bản sao và xưởng BA local được bảo toàn riêng; không đưa vào commit/push. Dọn local chỉ thực hiện sau khi kiểm tra bản GitHub và bộ khôi phục.

# Đề xuất: AI trên máy (on-device) cho EveSense

Ngày: 2026-12-22 · Phạm vi: chỉ đọc code, chưa sửa `src/`. Kiểm thử ghim hành vi hiện tại: `__tests__/qa-on-device-ai.test.ts`.

Tóm tắt nhanh:

- Hôm nay trên máy **có**: đọc chữ trong ảnh (OCR, chỉ Android, ML Kit), phân loại ý định bằng từ khóa, tách số tiền/cửa hàng từ ghi chú bằng quy tắc (regex), và một mô hình nhỏ (llama.rn, SmolLM2 135M / Qwen3 0.6B) **chỉ dùng để viết một câu "Đã lưu ghi chú"** sau khi lưu trên máy.
- Hôm nay trên máy **chưa có**: mô hình AI tách trường (số tiền, ngày, cửa hàng...) từ ảnh hoặc ghi chú. Mô hình local không điền trường nào.
- Không có thư mục `android/app/src/main/assets` và không có file `ggml-hexagon` trong repo. Runtime chỉ đến từ gói `llama.rn` (`package.json:41`, giữ lớp ở `android/app/proguard-rules.pro:35`).
- Mô tả chế độ Hybrid trong cài đặt **nói sai** so với code (mục 2).

---

## 1. Luồng hiện tại

### 1.1 Các bước chung (mọi chế độ)

| Bước | Chạy ở đâu | Code |
|---|---|---|
| Chọn chế độ thực tế cho lần gửi này | Máy | `captureRoutingMode` – `src/screens/EveSenseHome/captureDestination.ts:20-27`, dùng ở `EveSenseHomeScreen.tsx:187` |
| Chọn kết nối (Make, n8n, Gateway...) | Máy | `resolveCaptureConnection` – `captureDestination.ts:35-58` |
| Có ảnh: OCR đọc chữ trong ảnh để đoán loại ảnh và số tiền | Máy (Android, ML Kit `text-recognition:16.0.1` gói sẵn, chạy offline) | `MultimodalDialogueSheet.tsx:377-406` → `recognizeText` `src/services/device/captureTools.ts:40-44` → `EveSenseCaptureModule.kt:49-55`; diễn giải chữ: `readPhotoText` `src/services/evesense/captureDetection.ts:15-32` |
| Người dùng bấm "Quét chữ": chữ đọc được **nối vào ô nhập** | Máy | `MultimodalDialogueSheet.tsx:239-247`, `chat/PhotoEditor.tsx:174` |
| Ghi chú loại chi tiêu: tách số tiền/cửa hàng bằng quy tắc để hiện trên thẻ | Máy (trừ Cloud AI) | `MultimodalDialogueSheet.tsx:288-291` → `parseReceiptText` `src/services/ai/localParser.ts:79` |
| Kiểm tra trước khi gửi (trường sai, thiếu dữ liệu, rỗng) | Máy | `captureProblem` – `captureSend.ts:82-99`, gọi ở `EveSenseHomeScreen.tsx:365` |
| Gửi | Chỉ khi người dùng bấm gửi | `handleConfirmTransmission` – `EveSenseHomeScreen.tsx:362-458` |

Lưu ý: OCR ảnh chạy **ở cả 3 chế độ**, kể cả Cloud AI, vì nó không phụ thuộc `routingMode` (`MultimodalDialogueSheet.tsx:379`). Trên iOS không có module native nên OCR không chạy (`captureTools.ts:33-34`).

OCR chỉ là gợi ý: nó điền số tiền vào trường "amount" nếu trường đó còn trống và người dùng chưa sửa (`MultimodalDialogueSheet.tsx:390-400`), và tự đổi sang tác vụ hợp với loại ảnh (`:402-403`). Ảnh gốc vẫn được gửi lên đám mây để đọc lại nếu có gửi.

### 1.2 Hybrid (`hybrid_auto`, mặc định – `src/hooks/useAppStore.ts:253`)

1. Phân loại ý định bằng từ khóa trên máy (`intentRouter.ts:9-21` → `localParser.ts:10`), trừ khi người dùng đã chọn loại thủ công.
2. **Có kết nối thật** (không phải `device`): gửi **toàn bộ** nội dung lên webhook – ghi chú, ảnh (nén WebP), file, lịch sử chat – `dispatcher.ts:331-460`. Không có bước nào quyết định "cái này dễ, giữ lại trên máy". Ghi chú chỉ có chữ cũng được gửi.
3. **Không có kết nối** (hoặc kết nối loại `device`): lưu vào hàng đợi trên máy với `localOnly: true`, kèm kết quả tách bằng quy tắc nếu là chi tiêu – `dispatcher.ts:287-329`. Sau đó nếu có mô hình local thì nó viết một câu xác nhận (`EveSenseHomeScreen.tsx:399-404`).
4. Mất mạng / lỗi khi đã có kết nối: xếp hàng gửi lại (`dispatcher.ts` nhánh lỗi; gửi tự động ở `queueSync.ts:150-194`).

### 1.3 Cloud AI (`cloud_ai`)

1. Không chạy bộ phân loại từ khóa (`intentRouter.ts:17-19`) và không tách số tiền bằng quy tắc (`dispatcher.ts:362, 380`; `MultimodalDialogueSheet.tsx:289`).
2. OCR ảnh vẫn chạy trên máy để gợi ý (xem 1.1) – chữ đó không được gửi riêng, ảnh được gửi.
3. Có kết nối: gửi toàn bộ như Hybrid.
4. Không có kết nối: **báo lỗi, không lưu gì** (`dispatcher.ts:293-298`). Mô tả "Mất mạng thì xếp hàng" chỉ đúng khi đã có kết nối mà mạng lỗi.

### 1.4 Trên thiết bị (`edge_local`)

1. Phân loại từ khóa + tách số tiền bằng quy tắc trên máy (`dispatcher.ts:299-300`).
2. Không chọn kết nối (`captureDestination.ts:48`), không gọi mạng, lưu `localOnly: true` (`dispatcher.ts:288-329`).
3. Bộ gửi tự động bỏ qua các mục `localOnly` (`queueSync.ts:135-137`). Chỉ khi người dùng tự bấm gửi lại, mục đó mới đi và được chuyển sang `hybrid_auto` (`queueSync.ts:99-100`).
4. Nếu mô hình local đã cài: viết một câu xác nhận (`localModel.ts:129-170`), có bộ lọc chặn câu bịa thông tin (`replyGuard.ts:56-70`). Không gọi mạng.
5. Ngoại lệ có chủ ý: chọn một đích cụ thể trong chat thì lần gửi đó thành `hybrid_auto` (`captureDestination.ts:25`, `captureSend.ts:176`).

### 1.5 Mô hình local hiện làm gì

- Cài: chỉ khi người dùng đồng ý, hiện dung lượng/nguồn/giấy phép, kiểm SHA-256, huỷ được (`LocalModelSection.tsx:35-89`, `modelInstaller.ts`). Kiểm máy đủ RAM/ổ đĩa trước khi tải và trước khi lưu file (`localModel.ts:17-25`, ngưỡng ở `compatibility.ts:25-44`).
- Dùng: **chỉ một câu xác nhận** sau khi lưu trên máy, giới hạn 45 giây cho bước sinh chữ (`localModel.ts:131`). Không tách trường, không đọc ảnh.

---

## 2. Mô tả Hybrid hiện tại có đúng không

Chữ đang hiện (badge "Đề xuất" nằm riêng ở `router.recommended`):

- vi (`src/i18n/locales/vi.json:794`): "Đọc chữ ghi chú ngay trên máy; ảnh và nội dung khó mới gửi lên đám mây. Chưa có kết nối thì lưu trên máy."
- en (`src/i18n/locales/en.json:795`): "Reads note text on your phone; only photos and hard cases go to the cloud. With no connection, everything stays on the phone."

Sai ở đâu:

1. **"ảnh và nội dung khó mới gửi" / "only photos and hard cases" – sai.** Khi có kết nối, Hybrid gửi tất cả, kể cả ghi chú chỉ có chữ (`dispatcher.ts:287-292`: chỉ giữ lại khi không có kết nối; ghim bởi test "hybrid with a connection sends a text-only note..."). Code không có khái niệm "nội dung khó".
2. **"Đọc chữ ghi chú ngay trên máy" – gây hiểu lầm.** Việc làm trên máy là đoán loại tác vụ bằng từ khóa và tách số tiền bằng quy tắc; ghi chú vẫn được gửi đi nguyên văn. Còn đọc chữ trong ảnh (OCR) thì chạy ở mọi chế độ, không riêng Hybrid, và chỉ trên Android.
3. "Chưa có kết nối thì lưu trên máy" – **đúng** (`dispatcher.ts:288-292`, `captureDestination.ts:69-73`).

Câu đề xuất (không sửa file locale trong đợt này):

- vi: "Đoán loại việc và số tiền ngay trên máy, rồi gửi cả ghi chú lẫn ảnh tới kết nối của bạn để đọc kỹ. Chưa có kết nối thì chỉ lưu trên máy."
- en: "Guesses the task type and amount on your phone, then sends the note and photo to your connection for a full read. With no connection, it only saves on the phone."

Phụ: mô tả Cloud AI "Mất mạng thì xếp hàng, gửi lại sau" nên thêm ý "cần có kết nối; chưa có kết nối thì không gửi được" cho khớp `dispatcher.ts:293-298`.

---

## 3. Đề xuất phạm vi tích hợp AI local

### 3.1 Giai đoạn

**MVP (làm trước, rủi ro thấp)**

- Mô hình local **tách trường từ chữ** (ghi chú + chữ OCR đã có), không đọc ảnh trực tiếp. Dùng lại Qwen3 0.6B (có tiếng Việt). SmolLM2 chỉ tiếng Anh nên không dùng cho tách trường tiếng Việt.
- Chỉ chạy ở chế độ **Trên thiết bị**, và ở **Hybrid khi không có kết nối**. Không chạy ở Cloud AI.
- Kết quả chỉ **gợi ý vào ô trường**, đi qua cơ chế gộp đã có (`mergeCaptureFields` `src/services/evesense/workflowFields.ts:130-143` – đã giữ ô người dùng sửa). Không bao giờ tự gửi.
- Quy tắc (regex) vẫn chạy trước và luôn là phương án dự phòng; mô hình chỉ điền ô quy tắc để trống.
- Kiểm chứng kiểu `replyGuard`: giá trị mô hình trả về phải xuất hiện trong chữ nguồn (số tiền, tên cửa hàng), nếu không thì bỏ.

**Sau MVP**

- Hybrid có kết nối: chạy local trước để hiện gợi ý nhanh, vẫn gửi như cũ; hoặc tùy chọn "chỉ gửi khi local không chắc" (cần đổi mô tả lại lần nữa).
- Mô hình đọc ảnh (VLM) hoặc tăng tốc phần cứng (GPU/NPU, ví dụ backend Hexagon) – cần đo trên máy thật trước.
- OCR trên iOS (Vision framework).

### 3.2 Trường cần tách

| Mẫu | Trường MVP | Ghi chú |
|---|---|---|
| Chi tiêu / hoá đơn (`expense`, `ai_invoice`, `expense_evidence`) | amount, vendor, date, category | Khớp `standardFieldKey` (`workflowFields.ts:101-103`) và `ParsedReceiptEntity` (`localParser.ts:32-43`) |
| Chuyển khoản (`shared_savings`) | amount, mã giao dịch | Đã có quy tắc ở `captureDetection.ts:15-32` |
| Lịch hẹn (`calendar`) | tiêu đề, ngày, giờ, địa điểm | Mới |
| Đồ vật (`inventory`) | tên đồ, vị trí | Mới |
| Sự cố (`field_report`) | mô tả ngắn, vị trí, mức độ | Sau MVP |

### 3.3 Trạng thái mô hình

| Trạng thái | Khi nào | Người dùng thấy |
|---|---|---|
| Chưa cài | `findInstalledModel` trả `undefined` | "Chưa cài mô hình trên máy · đang dùng quy tắc có sẵn" + nút mở Cài đặt |
| Đang tải | đang chạy `localModelInstaller.install` | Thanh tiến độ + nút Huỷ (đã có ở `LocalModelSection`) |
| Sẵn sàng | file đúng kích thước, runtime `ready` | Badge "Sẵn sàng" |
| Lỗi | `modelCorrupt`, `modelDownloadFailed`, runtime `unavailable`, máy không đủ | Lý do cụ thể + "đang dùng quy tắc có sẵn" |

Cần một hàm trạng thái chung (ví dụ `localModelStatus()` trong `src/services/ai/onDevice/localModel.ts`) để Home và Cài đặt cùng đọc, thay vì mỗi nơi tự gọi `findInstalledModel`.

### 3.4 Giới hạn thời gian và huỷ

- Một giới hạn **bao trọn** cả bước nạp mô hình lẫn bước sinh chữ. Hiện giới hạn 45 s chỉ bắt đầu sau `initLlama` (xem Lỗi 1 bên dưới).
- Đề xuất: tách trường tối đa 15 s; quá thì dừng, giữ kết quả quy tắc, báo "Máy xử lý lâu, đã dùng kết quả cơ bản".
- Có `AbortSignal`: người dùng bấm Huỷ, đóng sheet, đổi ảnh hoặc sửa ghi chú → gọi `stopCompletion` và bỏ kết quả cũ (dùng lại kiểu đếm phiên bản `photoReadVersion` ở `MultimodalDialogueSheet.tsx:381-387`).
- Không giữ nút Gửi ở trạng thái bận trong lúc mô hình chạy. Hiện câu xác nhận local được chờ trong `handleConfirmTransmission` nên nút bận tới 45 s (`EveSenseHomeScreen.tsx:400-403, 442-443`).

### 3.5 Máy yếu

- Dùng ngưỡng đã có (`compatibility.ts:25-44`, `modelFitsDevice`); máy không đạt thì không cho cài và không chạy, dùng quy tắc.
- Đo lại RAM trống ngay trước mỗi lần chạy; thấp hơn ngưỡng thì bỏ qua lần đó.
- Nếu 2 lần liên tiếp quá thời gian, tự tắt tách trường bằng mô hình cho tới khi người dùng bật lại, và báo rõ.

### 3.6 Offline

- Mọi thứ của MVP chạy không cần mạng (ML Kit gói sẵn, mô hình đã tải về).
- Chỉ việc **tải mô hình** cần mạng; nên gợi ý tải qua Wi-Fi (đã có `isUnmeteredNetwork`, `captureTools.ts:70-72`).
- Ở chế độ Trên thiết bị, tuyệt đối không gọi mạng – giữ test hiện có.

---

## 4. Thiết kế giao diện xem/sửa kết quả

### 4.1 Trạng thái

| Trạng thái | Hiện gì | Hành động |
|---|---|---|
| Đang xử lý | Dòng "Đang đọc trên máy…" cạnh các ô, ô vẫn sửa được | Huỷ |
| Thiếu thông tin | Ô bắt buộc trống được đánh dấu, ví dụ "Chưa thấy số tiền" | Người dùng nhập; nút Gửi vẫn theo `captureProblem` |
| Kết quả để sửa | Ô có giá trị gợi ý, nhãn nhỏ "Gợi ý trên máy" cho tới khi người dùng chạm vào | Sửa / Bỏ gợi ý |
| Lỗi | "Không đọc được trên máy · đã dùng kết quả cơ bản" | Thử lại; mở Cài đặt mô hình |

### 4.2 Quy tắc bắt buộc

1. **Không ghi đè ô người dùng đã sửa.** Mọi gợi ý đi qua `mergeCaptureFields(..., authoritative = false)`; ô có `edited: true` giữ nguyên. Số tiền: giữ điều kiện như `MultimodalDialogueSheet.tsx:393-394` (`amountEdited`, `textAmount`).
2. **Kết quả cũ bị bỏ** nếu ảnh/ghi chú đã đổi trong lúc chạy.
3. **Không bao giờ tự gửi.** Gợi ý chỉ đổi ô; gửi chỉ qua `handleConfirmTransmission` khi người dùng bấm.
4. **Không tự đổi chế độ/đích.** Gợi ý không được gọi `onPickTask` nếu điều đó làm đổi kết nối khi đang ở chế độ Trên thiết bị (xem Lỗi 2).

### 4.3 File/thành phần sẽ đổi

- `src/services/ai/onDevice/localModel.ts` – thêm `extractLocalFields(text, templateId, signal)`, `localModelStatus()`, giới hạn thời gian bao cả `initLlama`.
- `src/services/ai/onDevice/replyGuard.ts` – thêm kiểm chứng giá trị trường có trong chữ nguồn.
- `src/services/ai/localParser.ts` – giữ làm dự phòng, trả kết quả dạng `WorkflowField[]`.
- `src/screens/EveSenseHome/components/MultimodalDialogueSheet/MultimodalDialogueSheet.tsx` – gọi tách trường sau OCR/khi ghi chú ổn định, gộp qua `mergeCaptureFields`.
- `src/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/ConfirmCard.tsx` – hiện trạng thái đang xử lý/gợi ý/lỗi.
- `src/screens/EveSenseHome/EveSenseHomeScreen.tsx` – không chờ câu xác nhận local trong lúc giữ nút bận.
- `src/screens/EveSenseSettings/components/OnDeviceAiPanel/LocalModelSection.tsx`, `OnDeviceAiPanel.tsx` – bật/tắt "Tách trường bằng mô hình", hiện 4 trạng thái.
- `src/i18n/locales/vi.json`, `en.json` – sửa mô tả Hybrid (mục 2) và thêm chuỗi mới.

---

## 5. Kế hoạch kiểm thử cho QA

### 5.1 Dữ liệu mẫu

| # | Đầu vào | Mong đợi |
|---|---|---|
| S1 | Ghi chú "hoa don ca phe 45.000 d" | Loại chi tiêu, số tiền 45000 |
| S2 | Ảnh hoá đơn Highlands, tổng 65.000 | OCR thấy "receipt", số tiền 65000 |
| S3 | Ảnh chụp màn hình chuyển khoản có "Mã GD: FT123456" | Loại chuyển khoản, mã FT123456 |
| S4 | Ảnh không có chữ (cái cây) | "Không thấy chữ trong ảnh", không điền ô nào |
| S5 | Ghi chú tiếng Anh "Paid 12 USD for lunch at Subway" | Mô hình tiếng Anh được dùng; không bịa số tiền VND |
| S6 | Ghi chú có số lạ "Gửi 3 cái hộp" | Không coi 3 là số tiền |

### 5.2 Kịch bản

| ID | Kịch bản | Cách làm | Mong đợi |
|---|---|---|---|
| T1 | Offline, chế độ Trên thiết bị | Bật chế độ máy bay, gửi S1, S2 | Lưu trên máy, không có request nào (kiểm bằng proxy/log), Hoạt động hiện "Đã lưu tại máy" |
| T2 | Offline, Hybrid có kết nối | Bật chế độ máy bay, gửi S1 | Xếp hàng, gửi lại khi có mạng |
| T3 | Cloud AI không có kết nối | Xoá hết kết nối, gửi S1 | Báo cần kết nối, không lưu gì |
| T4 | Hybrid có kết nối, ghi chú chỉ có chữ | Gửi S1 | **Hôm nay**: có gửi lên webhook (khác mô tả cũ) |
| T5 | Mô hình chưa cài | Gỡ mô hình, gửi S1 ở Trên thiết bị | Vẫn lưu, dùng kết quả quy tắc, thông báo "Đã lưu trên máy" thường |
| T6 | Máy yếu | Máy RAM < 3 GB | Không cho cài Qwen3; không chạy mô hình; quy tắc vẫn chạy |
| T7 | Quá thời gian | Máy chậm hoặc build debug có giới hạn ngắn | Hết giờ thì dừng, nút Gửi không bị kẹt, có thông báo |
| T8 | Huỷ giữa chừng | Bắt đầu tách trường, đóng sheet / đổi ảnh / bấm Huỷ | Không có giá trị cũ nhảy vào ô sau đó |
| T9 | Giữ ô người dùng sửa | Gửi ảnh S2, sửa số tiền thành 70000 trước khi OCR/mô hình xong | Ô vẫn là 70000 |
| T10 | Không tự gửi | Đính kèm S2 và chờ 60 s không bấm gì | Không có request, không có mục mới trong Hoạt động |
| T11 | Trên thiết bị + OCR tự đổi tác vụ | Ở Trên thiết bị, có tác vụ "Hoá đơn AI" gắn kết nối Make; chụp S2 rồi gửi | Phải vẫn lưu trên máy. **Hôm nay nghi lỗi** (Lỗi 2) |
| T12 | Gửi lại thủ công mục lưu trên máy | Có kết nối, vào Hoạt động bấm Gửi lại mục `localOnly` | Chỉ đi khi người dùng bấm; bộ gửi tự động không động vào |

### 5.3 Kiểm thử tự động đã thêm

`__tests__/qa-on-device-ai.test.ts` (9 test, đều qua):

- Trên thiết bị: không request dù có kết nối; mục `localOnly`; bộ gửi tự động không lấy.
- Hybrid không kết nối: lưu trên máy. Hybrid có kết nối: ghi chú chỉ có chữ vẫn bị gửi.
- Cloud AI không kết nối: không request, không lưu.
- Bộ phân loại từ khóa không chạy ở Cloud AI.
- Chỉ đích chọn thủ công mới cho mục Trên thiết bị đi ra ngoài.
- Câu trả lời của mô hình local: không request; câu bịa thông tin bị bỏ.
- `BUG:` nạp mô hình không nằm trong giới hạn thời gian.

---

## Lỗi tìm thấy

1. **Giới hạn thời gian không bao bước nạp mô hình.** `src/services/ai/onDevice/localModel.ts:142` gọi `ensureContext` (→ `initLlama`) trước khi hẹn giờ ở `:154-159`, nên nạp mô hình chậm hoặc treo làm `generateLocalReply` chờ mãi; vì `EveSenseHomeScreen.tsx:400-403` chờ hàm này trước `finally` ở `:441-443`, nút Gửi bị kẹt ở trạng thái đang gửi. Tái hiện: test "BUG: loading the model is not covered by the reply time limit".
2. **(Đọc code, chưa chạy trên máy) OCR có thể kéo một lần gửi ra khỏi chế độ Trên thiết bị.** Khi OCR nhận ra hoá đơn/chuyển khoản, `MultimodalDialogueSheet.tsx:402-403` gọi `onPickTask` → `EveSenseHomeScreen.tsx:540-543` đặt `destinationId = task.connectionId`; `captureRoutingMode` (`captureDestination.ts:25`) khi đó đổi `edge_local` thành `hybrid_auto`, nên lần bấm Gửi tiếp theo đi lên webhook. Tái hiện: kịch bản T11.
3. **Mô tả Hybrid sai** (mục 2): code gửi tất cả khi có kết nối, không chỉ ảnh và "nội dung khó".

---

## 7. Đã làm (22/12/2026)

**Yêu cầu bổ sung:** tiền xử lý (pre-routing) ngay trên máy trước khi gửi. Đây là bước *trước* router; bộ định tuyến FR-52 vẫn chạy trên cloud như cũ. Bước trên máy chỉ gợi ý giá trị và hỏi lại, không tự gửi, không đổi đích gửi, không ghi đè ô người dùng đã sửa.

**Dịch vụ** `src/services/ai/onDevice/preprocess.ts` — `preprocessCapture(input, ctx)` trả về `{ intent, taskId?, confidence, fields, missing, question?, suggestions?, source: 'rules' | 'model', timedOut?, cancelled? }`.

- Quy tắc trước: từ khoá loại ghi chú (`detectLocalIntent`, thêm `detectIntentCandidates` trong `localParser.ts`), `parseReceiptText`, chữ đọc từ ảnh (`readPhotoText`), và bộ đọc số tiền/ngày mới (`extractFields.ts`: không coi năm, số điện thoại, "3 cái hộp" là tiền).
- Mô hình chỉ chạy khi cần: loại ghi chú không rõ (từ khoá của hai loại trở lên) hoặc ô tiền của mẫu còn trống, **và** đã cài Qwen3 0.6B (SmolLM2 135M không dùng cho việc này). Lời nhắc yêu cầu JSON, có `response_format` json_schema; tác vụ chỉ được chọn trong các tác vụ người dùng đã cài; mọi giá trị phải tìm thấy trong ghi chú/ảnh (`isGroundedValue`), nếu không thì bỏ. Một giới hạn 15 s cho cả nạp mô hình lẫn sinh chữ (`completeWithLocalModel` trong `localModel.ts`), có huỷ bằng `AbortSignal`; hết giờ, huỷ hay lỗi thì dùng kết quả quy tắc.
- Câu hỏi lại tạo trên máy theo mẫu vi/en (`evesense.preprocess.ask.*`): "thiếu số tiền" (gợi ý = các số tiền có trong chữ, nếu không có thì số tiền hay dùng), "số nào là tổng" khi có nhiều số, "ghi chú này thuộc loại nào" (gợi ý = tên tác vụ của người dùng, lựa chọn của mô hình đứng đầu nhưng không tự áp dụng). Luôn có "Bỏ qua".

**Màn chat** (`MultimodalDialogueSheet.tsx`, `chat/LocalQuestion.tsx`):

- Sau khi gõ hoặc đọc ảnh xong (chờ 0,7 s), chạy tiền xử lý và điền sẵn các ô còn trống bằng `mergeCaptureFields(..., false)`; ô người dùng đã sửa giữ nguyên; ô do bước này điền được cập nhật khi chữ đổi.
- Khi mô hình đang chạy hiện "Đang phân tích trên máy…" kèm nút Dừng; chưa cài mô hình thì không hiện gì (quy tắc vẫn chạy).
- Bấm Gửi ở chế độ Trên thiết bị (hoặc Hybrid chưa có kết nối) mà còn thiếu: hiện câu hỏi trong luồng chat thay vì gửi. Chọn một gợi ý chỉ điền ô / chọn tác vụ, không gửi; mỗi câu hỏi chỉ hỏi một lần, lần Gửi sau đi bình thường. Ảnh chưa đọc xong thì không chặn vì thiếu tiền.
- Hybrid có kết nối: không chặn, chỉ điền sẵn. Cloud AI: không đọc gì trên máy (giữ quy tắc cũ).

**Kiểm thử:** `__tests__/preprocess-service.test.ts` (giá trị bịa bị loại, hết giờ quay về quy tắc, huỷ, hỏi loại bằng tên tác vụ, hỏi tiền bằng các số trong chữ, không ghi đè ô đã sửa, không gọi mạng, chưa cài mô hình thì chỉ quy tắc) và `__tests__/preprocess-sheet.test.tsx` (hỏi thay vì gửi, trả lời điền ô, bỏ qua, Hybrid có kết nối không chặn, điền sẵn, trạng thái phân tích và nút Dừng, Cloud AI không đọc).

**Chưa kiểm trên máy thật:** chất lượng JSON của Qwen3 0.6B với `response_format` và thời gian chạy thực tế.

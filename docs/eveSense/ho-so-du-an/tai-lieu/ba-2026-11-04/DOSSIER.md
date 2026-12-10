# EveSense — bộ biểu đồ BA đầu tiên

**Bản nháp — chờ chủ quy trình review.** UAT chưa chạy; không phải kết quả eval model.

Use Case + ERD khái niệm + BPMN kết quả dispatch. Biểu đồ là chính; sổ yêu cầu chỉ hỗ trợ truy vết.

## 01 / Bối cảnh & phạm vi

Làm rõ người dùng có thể làm gì, dữ liệu liên hệ ra sao và kết quả xử lý nào thực sự được xác nhận.

Giả thuyết giá trị: Giảm hiểu nhầm đã nhận = đã hoàn tất; chưa có baseline hoặc số đo giá trị.

Trong phạm vi: Mục tiêu và ranh giới Mobile/webhook; Dữ liệu cấu hình/queue/payload ở mức khái niệm; Kết quả dispatch trên client

Ngoài phạm vi: Schema SQL và full UML conformance; Thực thi Make hoặc UAT phần cứng mới; Benchmark nhiều model / human signoff

Thuật ngữ: accepted: webhook đã nhận; completed: Cloud báo hoàn tất có correlation; queued: chưa gửi; không tự replay; ERD: khái niệm tại thời điểm tạo event

## 02 / Quy trình quan sát được — cần review

![Use Case — actor, mục tiêu, ranh giới — bản màu, draft chưa duyệt](images/process-1.png)

![ERD — cấu hình, queue và payload — bản màu, draft chưa duyệt](images/process-2.png)

![BPMN — kết quả xử lý trên client — bản màu, draft chưa duyệt](images/process-3.png)

## 03 / Bằng chứng AS-IS & giả thuyết

| id | kind | statement | sources |
| --- | --- | --- | --- |
| C-01 | observed | Manual intent khóa lựa chọn; Cloud-only không chạy bộ phân loại local. | S-01 |
| C-02 | observed | Hybrid/Edge dùng từ khóa transcript; phủ định, mơ hồ hoặc không có từ khóa trả auto; 0.94 là heuristic. | S-02 |
| C-03 | observed | Edge không gửi mạng; Cloud-only yêu cầu kết nối remote; Hybrid có thể lưu local. | S-03; S-09 |
| C-04 | observed | 2xx thường là accepted. completed cần status SUCCESS/COMPLETED và eventId khớp; review/error/mismatch không là hoàn tất. | S-04 |
| C-05 | observed | Ngoại lệ mạng có thể vào queue; write fail báo chưa lưu. Queue không có worker tự gửi lại. | S-03; S-06; S-08 |
| C-06 | observed | Giới hạn 3file, 2MiB/file, serialized webhook 5MiB. | S-07; S-10 |
| C-07 | observed | Báo cáo Android ghi file/picker thật; chưa xác nhận spoken STT vi-VN, iOS và đích Make production. | S-08 |
| C-08 | unknown | Owner, giá trị mong muốn, retention, xác nhận trước side effect và baseline chưa được phỏng vấn.  |  |

## 04 / Yêu cầu TO-BE đề xuất

| id | kind | statement | basis | priority | owner | status |
| --- | --- | --- | --- | --- | --- | --- |
| FR-01 | FR | Giữ lựa chọn intent thủ công; Cloud-only bỏ local classifier. | C-01 | undecided | chưa gán | proposed |
| FR-02 | FR | Với Auto, dùng heuristic local trong Hybrid/Edge; giữ auto khi không đủ căn cứ. | C-02 | undecided | chưa gán | proposed |
| FR-03 | FR | Edge xử lý local; Cloud thiếu kết nối báo cần cấu hình. | C-03 | undecided | chưa gán | proposed |
| FR-04 | FR | Phân biệt accepted, completed, review/error/mismatch và chưa gửi. | C-04; C-05 | undecided | chưa gán | proposed |
| FR-05 | FR | Báo trung thực khi enqueue hoặc ghi archive thất bại; không tự gửi lại. | C-05 | undecided | chưa gán | proposed |
| NFR-01 | NFR | Áp giới hạn file và payload trước gửi; mục tiêu nghiệp vụ của giới hạn còn cần owner duyệt. | C-06 | undecided | chưa gán | proposed |
| BR-01 | BR | Không cam kết spoken STT/iOS/đích Make hoàn tất trước khi có UAT phù hợp. | C-07 | undecided | chưa gán | proposed |
| BR-02 | BR | Chốt owner, quyền dữ liệu và confirmation policy trước baseline nghiệp vụ. | C-08 | undecided | chưa gán | proposed |

## 05 / Acceptance & truy vết — chưa chạy

| id | requirement | given | when | then | process_elements | execution |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01 | Đã chọn expense bằng tay | Đổi transcript sang lịch hẹn | Intent vẫn expense. | UC_INTENT | not_run |
| AC-02 | FR-01 | Cloud-only với transcript hóa đơn | Resolve intent | Intent auto, không chạy heuristic local. | UC_INTENT | not_run |
| AC-03 | FR-02 | Hybrid Auto, transcript chỉ có hóa đơn | Resolve intent | Intent expense; confidence được ghi là heuristic. | UC_INTENT | not_run |
| AC-04 | FR-02 | Hybrid Auto, nhiều ý định hoặc im lặng | Resolve intent | Giữ auto; không khẳng định đã hiểu ảnh local. | UC_INTENT | not_run |
| AC-05 | FR-03 | Edge và kết nối webhook sẵn | Chạy tác vụ | Không gọi mạng; chỉ báo local sau lưu thành công. | DISPATCH; LOCAL | not_run |
| AC-06 | FR-03 | Cloud-only thiếu kết nối | Chạy tác vụ | Báo cần kết nối; không báo đã xử lý local. | DISPATCH; FAIL | not_run |
| AC-07 | FR-04 | HTTP 200 không có business status | Phân loại phản hồi | accepted, không completed. | ACCEPT | not_run |
| AC-08 | FR-04 | SUCCESS kèm eventId khớp | Phân loại phản hồi | Cloud reported completed; không thay UAT đích. | DONE | not_run |
| AC-09 | FR-04 | REVIEW_REQUIRED hoặc eventId sai | Phân loại phản hồi | Chưa xác nhận hoàn tất; nội dung còn chỉnh được. | FAIL | not_run |
| AC-10 | FR-05 | Network exception và queue write thành công / thất bại | Chạy tác vụ | Phân biệt queued với chưa lưu được; không tự replay. | QUEUE; FAIL | not_run |
| AC-11 | NFR-01 | Tệp thứ4, tệp >2MiB hoặc body >5MiB | Thêm / gửi dữ liệu | Báo vượt giới hạn, không gửi gói quá cỡ. | DISPATCH; FAIL | not_run |
| AC-12 | BR-01 | Có file ghi âm nhưng chưa có spoken transcript kiểm chứng | Review cam kết | Ghi âm và STT được đánh giá riêng; vi-VN/iOS/Make còn pending. |  | not_run |
| AC-13 | BR-02 | Thiếu owner/quyền dữ liệu/confirmation policy | Review baseline | Giữ draft/pending, điền phiếu, không tự ký. |  | not_run |

## 06 / Câu hỏi cần quyết định

| id | question | owner | status | decision |
| --- | --- | --- | --- | --- |
| Q-01 | Ai là owner quy trình và ai đại diện người dùng? Ưu tiên use case nào? | chưa gán | open | chưa gán |
| Q-02 | Mục tiêu giá trị/baseline/cách đo nào cần chốt? Không lấy heuristic 0.94 làm accuracy. | chưa gán | open | chưa gán |
| Q-03 | Side effect nào bắt buộc xác nhận trước gửi? Khi Auto mơ hồ phải hỏi lại thế nào? | chưa gán | open | chưa gán |
| Q-04 | Cho phép gửi loại dữ liệu nào tới provider? Retention, xóa dữ liệu và mã hóa queue cần mức nào? | chưa gán | open | chưa gán |
| Q-05 | Có cần replay tự động/chống trùng không? Quy tắc eventId và retry khi timeout là gì? | chưa gán | open | chưa gán |
| Q-06 | Ai chạy UAT vi-VN trên Android thật, iOS và từng đích Sheets/Calendar/Drive/Slack? | chưa gán | open | chưa gán |
| Q-07 | ERD snapshot có phản ánh đúng khái niệm nghiệp vụ? Task bị xóa thì lịch sử giữ bao lâu? | chưa gán | open | chưa gán |
| Q-08 | Loại sơ đồ tiếp theo cần ưu tiên: Sequence, Activity, DFD hay State? Chưa có helper cho các loại này. | chưa gán | open | chưa gán |

## 07 / Rủi ro & cách kiểm chứng

| id | description | mitigation | owner |
| --- | --- | --- | --- |
| R-01 | Hiểu nhầm HTTP ack là nghiệp vụ hoàn tất. | Phân biệt trạng thái; UAT đích riêng. | chưa gán |
| R-02 | ERD bị hiểu thành FK/schema vật lý. | Ghi rõ snapshot và khái niệm, review cardinality. | chưa gán |
| R-03 | Thiết kế cũ bị coi là hiện trạng đo được. | Ưu tiên code/evidence có hash, ghi chronology/conflict. | chưa gán |
| R-04 | Dữ liệu nhạy cảm lọt vào artifact hoặc package. | Chỉ input allowlist; không values credentials; package chỉ synthetic. | chưa gán |

## 08 / Vai trò ứng viên — chưa phỏng vấn

| id | role | owner |
| --- | --- | --- |
| ST-01 | Người dùng mobile (ứng viên) | chưa gán |
| ST-02 | Chủ quy trình / BA lead (chưa gán) | chưa gán |
| ST-03 | Người vận hành automation (ứng viên) | chưa gán |
| ST-04 | Người quản lý dữ liệu / maintainer (ứng viên) | chưa gán |

## 09 / Nguồn & dấu vết

| id | path | locator | sha256 | commit |
| --- | --- | --- | --- | --- |
| S-01 | app/src/services/evesense/intentRouter.ts | resolveIntent | 8c4e8eb7680033618b362bfe89bc2e1d5491f3b149b68a97a737885591094145 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-02 | app/src/services/ai/localParser.ts | detectLocalIntent; confidence heuristic | 22fbab27e791403f3bd0b7da41fb8cdc5a998dc4af5c1e39a3d549951b1e3b86 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-03 | app/src/services/evesense/dispatcher.ts | dispatchTaskEvent; local, remote, queued and error returns | 85c423d6ebb5c7bf96d99d27e14261b2ee6e8243e8c3806a5dd521bec8477ded | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-04 | app/src/services/evesense/deliveryStatus.ts | classifyCloudResponse | 87ba27daa864ded5be9a654a89ab465bf03a2c174c94c59d1796729fc2aa3b27 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-05 | app/src/types/evesense.ts | AutomationConnection; QuickTaskSettings; QuickTask | bb11e9a264c334101b3e800655690b52a389d02a8182fa851eead6a7ac3fcae6 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-06 | app/src/services/evesense/offlineQueue.ts | QueuedOfflineEvent; enqueue; persistent payload | 1ee86e71b6595e059b1e7611fc44f721f40ccda29907e409ebca74e79ce387de | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-07 | app/src/services/evesense/fileAttachments.ts | serializeFileAttachments; 3 files; 2 MiB | 9b194084b1fe9f67a844ba594c92045c503f1df3b6de4994f448b5fdc339ca76 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-08 | app/docs/eveSense/NATIVE_MEDIA_VERIFICATION_2026-11-04.md | Android results; STT and platform limits | 01e85c2fe01ac8124c9733500ea697931e32df595e149381ab130870171eff09 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-09 | app/__tests__/tri-modal-router.test.ts | Existing test specifications; not UAT execution | 2d90c71afa6175053041b084e7d74466611f4e257ab4403a9da08afdcde5a0a8 | e883c98924f94e546a32e203dd256df85d31b2d9 |
| S-10 | app/src/services/evesense/payloadLimits.ts | MAX_WEBHOOK_BYTES | fb66f1b07b127b371832fba5c72289e5c596b77bf51c324b7af3b169f45d05bd | e883c98924f94e546a32e203dd256df85d31b2d9 |

## 10 / Mâu thuẫn & giới hạn

- Handover có đoạn lịch sử trước native integration; dùng S-08 cho hiện trạng media, không xóa lịch sử.
- Các mục tiêu latency/accuracy ở tài liệu cũ chưa phải số đo; không đưa thành KPI đạt.
- Đây là bản tác giả duy nhất; chưa phỏng vấn, chưa human adjudication hoặc multi-model eval.
- Acceptance ở đây là đặc tả chưa chạy; unit tests app là lớp kiểm chứng riêng.
- Không truy cập .env, database hoặc production webhook.
- UML/ERD checker chỉ kiểm tra tập ràng buộc đã công khai; cần review ý nghĩa thủ công.

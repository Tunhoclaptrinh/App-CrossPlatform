# Ma trận hành vi QA — EveSense (vòng polish 22/12/2026)

Cách đọc: mỗi dòng là một **hành vi người dùng gặp**, không phải số lượng test. Cột "Test hiện có" ghi `file::tên test`. Trạng thái:

- **Đủ**: đã có test kiểm đúng hành vi đó.
- **Thiếu**: chưa có test, hoặc test có nhưng không chạm đúng tình huống.
- **Chỉ kiểm được trên máy thật**: Jest không chứng minh được (âm thanh thật, hộp thoại quyền thật, độ mượt).

Hai file test mới của vòng này:

- `__tests__/qa-capture-draft.test.tsx`: bản nháp, ảnh/tệp về muộn, nút Gửi ở mức tấm chat.
- `__tests__/qa-send-handsfree.test.tsx`: gửi ở mức màn Home (bấm liên tục, lỗi, thử lại) và tranh chấp micro giữa rảnh tay và đọc chính tả.

**Cập nhật cuối vòng:** L1–L5 đã được sửa trong cùng nhánh. Các test từng có tên `BUG:` đã đổi tên và nay kiểm hành vi đúng; tên trong bảng dưới là tên lúc phát hiện. Cột trạng thái "Đã sửa" nghĩa là có test hồi quy.

---

## 1. Bản nháp trong tấm chat

| Hành vi | Test hiện có | Trạng thái | Ghi chú |
|---|---|---|---|
| Đóng khi có nội dung chưa gửi thì hỏi trước (Lưu / Giữ / Bỏ) | `evesense-navigation.test.tsx::keeping an unsent draft preserves edited and parked text, photo bytes and the final payload`; `chat-sheet.test.tsx::discard dialog shows centered save prompt…` | Đủ | Gồm cả chữ đang sửa, chữ đang để dành và ảnh. |
| Đóng khi trống thì đóng luôn, không hỏi | `evesense-navigation.test.tsx::Back cancels the discard choice and an empty draft closes without a prompt` | Đủ | |
| Nút Back Android: đóng từng lớp (ảnh → bảng → hộp hỏi → menu → đang sửa → đóng) | `chat-sheet.test.tsx::attachment layers return to the main menu on Android Back before closing`; `evesense-navigation.test.tsx::Back cancels the discard choice…`; `qa-capture-draft.test.tsx::Android Back during a recording asks first instead of closing` | Đủ | |
| Bản nháp chỉ có tệp vẫn được hỏi trước khi bỏ, chọn Giữ thì tệp còn | `evesense-navigation.test.tsx::a file-only draft requires discard consent and keeps the owned attachment on cancellation` | Đủ | |
| Lưu nháp thất bại thì báo lỗi, không đóng | `chat-sheet.test.tsx::discard dialog … handles backdrop, save errors and unsavable drafts` | Đủ | |
| Lưu nháp rồi mở lại: mở ra trống, phải chọn "tiếp tục" trong Lịch sử | `qa-capture-draft.test.tsx::saving from the close prompt keeps the text and photo…`; `chat-sheet.test.tsx::workflow values persist through saving and resuming a draft…` | Đủ | Đây là thiết kế: mỗi lần mở là một bản ghi mới. |
| Lưu nháp có kèm tệp / ghi âm | `qa-capture-draft.test.tsx::BUG: saving a draft that holds a file drops the file without saying so` | **Đã sửa** | Xem lỗi L3. |
| Đổi mẫu (template) khi đang viết | `qa-capture-draft.test.tsx::BUG: switching the template while writing wipes typed messages and the composer`; `…::BUG: a recording or file survives the template switch…` | **Đã sửa** | Xem lỗi L1. Trước vòng này không test nào giữ nội dung qua lần đổi mẫu. |
| Đổi sang tác vụ khác (id khác): bản nháp mới, tệp cũ bị xoá khỏi bộ đệm | `qa-capture-draft.test.tsx::picking another task (new id) starts a clean draft and deletes the old owned files`; `native-capture-actions.test.tsx::cleans up owned files when the draft changes` | Đủ | |
| Chọn nhiệm vụ khác trên thẻ xác nhận ảnh vẫn giữ ảnh | `photo-confirm-card.test.tsx`, `photo-amount.test.tsx` | Đủ | Đường riêng (`keepPhoto`), không bị lỗi L1. |
| Rời sang rảnh tay từ chat thì lưu nháp trước | `chat-sheet.test.tsx::voice actions and optional capture tools remain reachable…` (chỉ kiểm có gọi); `qa-capture-draft.test.tsx::BUG: leaving for hands-free goes ahead even when saving the draft failed` | **Đã sửa** | Xem lỗi L4. |

## 2. Máy ảnh / micro / tệp

| Hành vi | Test hiện có | Trạng thái | Ghi chú |
|---|---|---|---|
| Cấp quyền micro lần đầu rồi quay lại app thì ghi âm tiếp đúng bản nháp | `native-capture-lifecycle.test.tsx::first microphone grant resumes the same foreground draft…`; `native-capture-edge-cases.test.tsx::starts recording once the app returns to the foreground` | Đủ | |
| Từ chối quyền micro / máy ảnh | `native-capture-edge-cases.test.tsx::shows a denied microphone permission and frees the reservation`; `native-capture-actions.test.tsx::reports a denied permission`; `qa-capture-draft.test.tsx::a cancelled or denied camera keeps the typed draft and allows another try` | Đủ | |
| Huỷ trình chọn ảnh / tệp | `native-capture-actions.test.tsx::does nothing when the photo picker is cancelled`, `…::stays quiet when the user cancels` | Đủ | |
| App xuống nền giữa lúc ghi âm / đọc chính tả / phát | `native-capture-lifecycle.test.tsx::a real background transition stops active capture…`; `native-capture-actions.test.tsx::stops when the app goes to the background` (2 chỗ) | Đủ | |
| Tệp / ghi âm về sau khi đã đóng tấm chat thì bỏ, không gắn | `native-capture-actions.test.tsx::drops a document that arrives after the draft closed`; `native-capture-edge-cases.test.tsx::deletes a clip that finishes after the draft closed…` | Đủ | |
| Ảnh máy ảnh về sau khi đóng (không có bước nén lại) | `qa-capture-draft.test.tsx::a camera result that arrives after the sheet closed is dropped (no re-encoding)` | Đủ (mới) | |
| Ảnh đang được nén lại (xoá vị trí GPS) khi đổi tác vụ / đóng rồi mở lại | `qa-capture-draft.test.tsx::BUG: a photo still being re-encoded when the task changes…`; `…::BUG: … when the sheet closes shows up in the next capture` | **Đã sửa** | Xem lỗi L2. Chỉ xảy ra trên máy có `captureTools` (tuỳ chọn "Xoá thông tin vị trí" bật mặc định). |
| Chữ đọc từ ảnh (Quét) về sau khi đã đổi tác vụ | `qa-capture-draft.test.tsx::BUG: text read from a photo (scan) after the task changed…` | **Đã sửa** | Cùng gốc với L2. |
| Đã có 3 tệp thì không cho thêm | `native-capture-actions.test.tsx::stops at three files`, `…::refuses to record past three files` | Đủ | |
| Quyền của app khác đang giữ micro | `speaker-microphone-integration.test.tsx::recording and dictation both refuse an existing speaker lease…` | Đủ | |

## 3. Gửi

| Hành vi | Test hiện có | Trạng thái | Ghi chú |
|---|---|---|---|
| Thiếu trường bắt buộc / thiếu ảnh / tệp theo mẫu | `home-capture-send.test.ts::asks for what the template needs first`; `chat-sheet.test.tsx::a suggested answer can ask AI to fill a missing field…`; `qa-capture-draft.test.tsx::missing required input keeps Send off and says what is missing`; `evesense-navigation.test.tsx::expense evidence requires an actual decoded image…` | Đủ | |
| Thiếu nơi gửi (mẫu AI không có webhook) | `ai-missing-destination-chat.test.tsx`, `ai-missing-destination-editor.test.tsx`, `dialogue-send-state.test.ts::explains an AI capture that could only be saved on the phone…` | Đủ | |
| Mất mạng: vào hộp chờ, Home cảnh báo, thử lại từ Hoạt động | `flow-retry-and-schedule.test.tsx::the send lands in the outbox, Home warns, and a retry from Activity clears it`; `queue-sync.test.ts` | Đủ | |
| Hết thời gian chờ (timeout) | `archive-dispatch.test.ts::timeout keeps attempted status…`; `branches-evesense-services-2.test.ts::a timeout after the outbox write reports the timeout and keeps the copy`; `api-client.test.ts::maps an AbortError to a 408 timeout`; `qa-send-handsfree.test.tsx::a send that throws (timeout, storage) unlocks Send…` | Đủ | |
| Gửi lỗi → giữ nội dung → thử lại là **cùng** bản ghi (cùng mã sự kiện) | `qa-send-handsfree.test.tsx::a failed send keeps the text and the retry goes out as the same capture (same event id)`; `qa-capture-draft.test.tsx::after a failed send the content stays and Send works again` | Đủ (mới) | |
| Bấm Gửi liên tục khi đang gửi → chỉ gửi 1 lần | `qa-send-handsfree.test.tsx::rapid taps on Send while the first send is in flight send the capture once`; `…::Send now and Save on the phone tapped together still make one send` | Đủ (mới) | Chặn ở `sendingRef` của màn Home. Tấm chat tự nó **không** chặn (`qa-capture-draft.test.tsx::the sheet itself does not hold back a second tap…`), nên ai dùng lại tấm chat ở màn khác phải tự chặn. |
| Gửi lại cùng nội dung như một bản ghi mới → hỏi một lần | `evesense-navigation.test.tsx::the same content sent again as a new capture asks once…`; `duplicate-guard.test.ts` | Đủ | |
| Đang gửi thì không đóng được, kết quả không rơi vào tấm đã đóng | `qa-send-handsfree.test.tsx::closing is refused while a send is in flight…`; `qa-capture-draft.test.tsx::while sending, Send, close and Back are all held` | Đủ (mới) | |
| Hẹn giờ / chờ Wi-Fi | `flow-retry-and-schedule.test.tsx::scheduling a send for later…`, `…::holding a send for Wi-Fi…` | Đủ | |

## 4. Tác vụ, Hoạt động, Lưu trữ, Sao lưu

| Hành vi | Test hiện có | Trạng thái | Ghi chú |
|---|---|---|---|
| Tạo tác vụ từ mẫu, cài 2 lần, sửa đúng bản | `evesense-navigation.test.tsx::installs a template twice through navigation and edits only the selected instance` | Đủ | |
| Bấm Lưu 2 lần không tạo 2 tác vụ | `evesense-navigation.test.tsx::two save taps in the same render do not install a task twice`; `branches-archive-and-editor.test.tsx::a second save while one is running is ignored…` | Đủ | |
| Rời trình sửa khi có thay đổi thì hỏi | `evesense-navigation.test.tsx::back navigation asks before discarding edits…`; `branches-archive-and-editor.test.tsx::leaving with changes asks first…` | Đủ | |
| Xoá tác vụ: hỏi, huỷ được, xoá lỗi thì báo | `evesense-navigation.test.tsx::deletion requires confirmation, can be canceled, and persists after confirmation`; `branches-archive-and-editor.test.tsx::a failed delete is reported` | Đủ | |
| Hoạt động: tìm kiếm + lọc trạng thái / nơi gửi | `dispatch-history-panel.test.tsx::combines accent-insensitive search with status filters…`, `…::search opens on demand and closing it clears keywords…`; `activity-screen-gaps.test.tsx` (nhóm "search in the header") | Đủ | |
| Lưu trữ: xem, chia sẻ (bấm liên tục chỉ mở 1 lần), xoá | `evidence-archive-panel.test.tsx::rapid share taps start one sheet…`, `…::removing B requires confirmation…`, `…::delete failure preserves the record…` | Đủ | |
| Sao lưu cấu hình (không chứa dữ liệu chụp, cần đồng ý) | `configuration-backup.test.ts::exports only configuration…`; `evesense-navigation.test.tsx::backup sharing requires explicit private-data consent…` | Đủ | |
| Khôi phục: xem trước, xác nhận, ghi lỗi thì quay lại như cũ | `configuration-backup.test.ts::rolls all restored settings back after a write failure…`; `evesense-navigation.test.tsx::backup restore previews configuration…`, `…::editing an import after inspection removes the restore action…` | Đủ | |

Không viết thêm test cho nhóm 4: phần này đã phủ tốt.

## 5. Rảnh tay / loa (ưu tiên cao nhất)

| Hành vi | Test hiện có | Trạng thái | Ghi chú |
|---|---|---|---|
| Mở micro, nghe, đọc lại, chỉ "gửi" mới mở màn xem lại | `smart-speaker.test.tsx::tap wakes, expense is read back, only a later send opens the existing review flow`; `speaker-home-integration.test.tsx::confirmed … opens the installed task…` | Đủ | |
| TTS không mở micro đè lên giọng đọc | `smart-speaker.test.tsx::wake word alone during command listening is ignored and TTS cannot wake/confirm itself`; `branches-hands-free.test.tsx::speech that resolves after a pause never reopens the microphone` | Đủ (logic) / Máy thật (thời lượng) | App **ước lượng** thời gian đọc, không có sự kiện "đọc xong". Phải nghe thử trên máy. |
| Dừng / Tiếp tục / Đóng | `smart-speaker-sheet.test.tsx::the circle wakes, Stop/Resume and examples retain their controls, Android Back closes`; `smart-speaker.test.tsx::close/background stops sessions…`; `qa-send-handsfree.test.tsx::pausing hands-free while it reads back stops the voice and does not reopen the microphone later` | Đủ | |
| Chuyển sang xem lại: micro được trả, chữ nghe được vào ô soạn, callback muộn không ghi vào nháp | `speaker-home-integration.test.tsx::confirmed …`; `qa-send-handsfree.test.tsx::a hands-free review hands the microphone back so chat dictation starts at once` | Đủ (mới phần callback muộn + đọc chính tả ngay sau) | |
| Chat đang **ghi âm** → mở rảnh tay bị từ chối, chat giữ nguyên | `speaker-home-integration.test.tsx::opening from chat while a recording permission request is pending keeps that chat and its owner` | Đủ | |
| Chat đang **đọc chính tả** → mọi lối vào rảnh tay bị từ chối, chữ vẫn vào đúng nháp, micro được trả khi dừng | `qa-send-handsfree.test.tsx::while the chat is dictating, no hands-free entry can open or take the microphone` | Đủ (mới) | |
| Rảnh tay đang giữ micro → lắc / chạm đúp / nút ghi âm không mở chat | `speaker-home-integration.test.tsx::edge/widget open one speaker, and shake/double tap/mic cannot replace it…` | Đủ | |
| Thứ tự trả micro khi quyền và nền xen nhau | `speaker-microphone-integration.test.tsx` (7 test) | Đủ | |
| Nút rảnh tay trong chat khi đang đọc chính tả (mở qua tiêu đề) | — | **Đã sửa** | L5: tiêu đề và nút rảnh tay bị khoá khi đang đọc chính tả; có test trong `qa-send-handsfree.test.tsx`. |

---

## Lỗi phát hiện

> Cách xử lý từng lỗi (cuối vòng 22/12/2026):
>
> - **L1** đổi mẫu giữ nguyên tin nhắn, ô soạn, ảnh, tệp; trường đã gõ được chuyển sang ô tương ứng của mẫu mới, ô không có chỗ thì thành trường tự đặt tên. Không mất gì âm thầm.
> - **L2** kết quả ảnh/quét về muộn chỉ được gắn nếu vẫn đúng bản ghi (cùng mã bản ghi và tấm chat còn mở); đổi mẫu giữ cùng mã nên ảnh vẫn về đúng chỗ.
> - **L3** chọn cảnh báo thay vì lưu tệp: bản nháp lưu chung một khoá AsyncStorage, nhét tệp 2 MB vào dễ vượt giới hạn dòng của Android và làm hỏng cả danh sách nháp. Hộp hỏi khi đóng và lối sang rảnh tay giờ nói rõ "Tệp và ghi âm không được lưu trong bản nháp". Lưu tệp thật cần kho riêng cho từng nháp — đề xuất cho vòng sau.
> - **L4** chỉ sang rảnh tay sau khi lưu nháp xong; lưu lỗi thì chat ở lại và báo lỗi.
> - **L5** khoá tiêu đề và nút rảnh tay khi micro đang dùng.
>
> Ngoài ma trận này, vòng polish còn sửa (xem `ho-so-du-an/bao-cao/ui-qa-polish-2026-12-22/README.md`): chế độ **Trên thiết bị** bị kéo ra webhook khi đổi tác vụ (P0, gửi sai), và giới hạn 45 giây của AI trên máy không tính thời gian nạp model (P1, kẹt nút Gửi).

### L1 — Đổi mẫu khi đang viết làm mất hết nội dung (P0, mất dữ liệu)

- Vị trí: `src/screens/EveSenseHome/components/MultimodalDialogueSheet/MultimodalDialogueSheet.tsx:340-375` (hiệu ứng đặt lại chạy khi `selectedTask?.templateId` đổi); phía cha `src/screens/EveSenseHome/EveSenseHomeScreen.tsx:525-537` ghi rõ "keeping its content".
- Bước tái hiện: mở chat → gõ "Hộp ốc vít tầng 2" → bấm thêm vào bong bóng → gõ thêm "Còn 15 cái" → chọn mẫu khác (gõ `/` rồi chọn, hoặc Đính kèm → Mẫu, hoặc giữ một tin → "Đưa vào lịch").
- Mong đợi: nội dung vẫn còn, chỉ đổi loại bản ghi.
- Thực tế: mọi tin nhắn, ô soạn, ảnh, trường đã điền bị xoá không hỏi. Tệp và ghi âm thì **vẫn còn** (vì chỉ đặt lại theo id tác vụ), nên màn hình còn tệp mà mất chữ. Mở từ rảnh tay thì ô soạn bị đặt lại về câu nghe được, mất phần đã sửa.
- Test: `qa-capture-draft.test.tsx::BUG: switching the template while writing…`, `…::BUG: a recording or file survives the template switch…`.
- Mức: **P0**.

### L2 — Ảnh / chữ quét về muộn gắn vào bản nháp sai (P0, gắn nhầm nháp)

- Vị trí: `MultimodalDialogueSheet.tsx:253-271` (sau `reencode(...)` gọi thẳng `accept` mà không kiểm bản nháp còn là bản cũ) và `MultimodalDialogueSheet.tsx:239-247` (`scanImage` cũng vậy).
- Bước tái hiện (máy có `captureTools`, tuỳ chọn xoá vị trí bật): mở tác vụ A → chụp ảnh → trong lúc ảnh đang được nén lại (ảnh lớn, máy chậm) thì đóng chat và mở tác vụ B (hoặc đổi tác vụ trên thẻ xác nhận).
- Mong đợi: ảnh của A bị bỏ.
- Thực tế: ảnh xuất hiện trong bản nháp của B. Tương tự, chữ "Quét" của ảnh A được nối vào ô soạn của B.
- Test: `qa-capture-draft.test.tsx::BUG: a photo still being re-encoded when the task changes…`, `…::BUG: … when the sheet closes shows up in the next capture`, `…::BUG: text read from a photo (scan) after the task changed…`.
- Mức: **P0** (dữ liệu nhạy cảm như hoá đơn có thể bị gửi theo tác vụ khác).

### L3 — "Lưu nháp" bỏ mất tệp và ghi âm mà không báo (P0 với ghi âm, P1 với tệp)

- Vị trí: `MultimodalDialogueSheet.tsx:529-537` (`saveDraft` chỉ lưu chữ, trường, ảnh); `src/services/evesense/captureDrafts.ts:20-31` (`SavedCapture` không có chỗ cho tệp); `MultimodalDialogueSheet.tsx:1404` (`canSave` không tính tệp).
- Bước tái hiện: gõ một dòng → đính kèm một tệp hoặc ghi âm một đoạn → Đóng → "Lưu nháp" → mở lại từ Lịch sử.
- Mong đợi: tệp / ghi âm còn, hoặc ít nhất được báo "tệp không được lưu".
- Thực tế: chỉ còn chữ. Bản sao tệp trong bộ đệm bị xoá ngay khi đóng. Ghi âm chỉ có trong bộ đệm app nên mất hẳn.
- Test: `qa-capture-draft.test.tsx::BUG: saving a draft that holds a file drops the file without saying so`.

### L4 — Chuyển sang rảnh tay khi lưu nháp hỏng vẫn đóng chat (P0, mất dữ liệu)

- Vị trí: `MultimodalDialogueSheet.tsx:673-676` — `saveDraft().catch(() => undefined)` rồi gọi `onHandsFree()` ngay, không chờ kết quả.
- Bước tái hiện: bộ nhớ đầy / AsyncStorage lỗi → có nội dung chưa gửi → Đính kèm → Giọng nói → Rảnh tay.
- Mong đợi: ở lại chat và báo không lưu được.
- Thực tế: chat đóng, rảnh tay mở, nội dung mất, không có thông báo. Đường này cũng bỏ tệp như L3.
- Test: `qa-capture-draft.test.tsx::BUG: leaving for hands-free goes ahead even when saving the draft failed`.

### L5 — Nút Rảnh tay trong chat khi đang đọc chính tả: không phản hồi, sinh bản nháp thừa (P2)

- Vị trí: `MultimodalDialogueSheet.tsx:870` (tiêu đề vẫn mở bảng Đính kèm khi đang đọc chính tả), `:1239` (nút rảnh tay chỉ tắt khi `busy`), `:673-676`.
- Bước tái hiện: bật đọc chính tả trong chat → bấm tiêu đề chat → Giọng nói → Rảnh tay.
- Mong đợi: nút bị mờ, hoặc báo "micro đang bận".
- Thực tế: không có gì xảy ra (màn Home từ chối đúng, micro an toàn) nhưng một bản nháp đã được lưu vào Lịch sử, bấm nhiều lần là nhiều bản.
- Test: chưa có (chỉ đọc mã). Phần "từ chối mở rảnh tay" đã có test trong `qa-send-handsfree.test.tsx`.

Không tìm thấy lỗi gửi lặp: `sendingRef` ở màn Home chặn đúng cả khi bấm 3 lần liền và khi bấm "Gửi ngay" + "Lưu trên máy" cùng lúc.

---

## Cần kiểm trên thiết bị thật

1. **TTS không đè micro**: app đoán thời gian đọc (`estimateSpeechMs`). Với giọng chậm, câu nhiều số, tai nghe Bluetooth, cần nghe xem micro có mở khi còn đang đọc không (chữ của chính app lọt vào bản nháp).
2. **Hộp thoại quyền thật trên Android 13–15**: lần đầu cấp micro / máy ảnh, "Chỉ lần này", "Không hỏi lại". Kiểm app quay lại đúng bản nháp (test chỉ giả lập `AppState`).
3. **Kết quả cuối của Android sau khi dừng đọc chính tả** (chờ 1,2 giây): có máy trả chữ muộn hơn. Kiểm chữ cuối không mất và không rơi sang rảnh tay.
4. **Lỗi L2 trên máy chậm**: chụp ảnh 12 MP, đóng chat ngay, mở tác vụ khác — xem ảnh có hiện sai chỗ không.
5. **Xuống nền giữa lúc ghi âm / chụp**: bấm Home, nhận cuộc gọi, khoá màn hình; mở lại xem tấm chat, micro, tệp tạm.
6. **Độ mượt**: mở / đóng tấm chat, cuộn hội thoại dài, vòng sáng rảnh tay khi tắt "Giảm chuyển động", bàn phím đẩy ô soạn.
7. **Mạng thật**: Wi-Fi yếu, chuyển 4G ↔ Wi-Fi giữa lúc gửi, máy chủ trả chậm hơn thời gian chờ — kiểm không có bản ghi đôi trên máy chủ.
8. **Âm lượng / tai nghe**: rảnh tay khi đang phát nhạc, khi có cuộc gọi đến.

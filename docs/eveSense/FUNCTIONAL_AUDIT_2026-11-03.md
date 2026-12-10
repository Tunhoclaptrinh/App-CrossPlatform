# Kiểm thử chức năng thực tế EveSense — 03/11/2026

## Kết luận về mức sẵn sàng

**Chưa thể coi ghi âm, camera hoặc đính kèm file trên thiết bị là đã hoạt động.** Các màn hình/nút và các tùy chọn lưu cấu hình đã có, nhưng recorder/STT, camera/photo picker/document picker, wakeword/TTS chưa được nối. Jest pass không đồng nghĩa các chức năng phần cứng đã hoạt động.

Audit theo yêu cầu người dùng “bấm ghi âm có thu được chưa, bấm đính kèm có đính kèm chưa”. Kiểm tra trên Android Emulator `Small_Phone_20_9`, package `com.reactnative`, density272/font0.85/font-control-header small. Đối chiếu code, permission của APK đang cài, AppOps, file trong sandbox và thao tác UI thật. Không sử dụng mocks để kết luận recording/picker đã chạy.

## Ma trận kiểm thử

| Chức năng | Kết quả thực tế | Đánh giá |
| --- | --- | --- |
| Giữ mic ở Home | Mở Copilot/bàn phím và gợi ý dictation; không có thao tác RECORD_AUDIO hoặc file audio mới | **Chưa có ghi âm/STT của EveSense** |
| Mic trong modal | Focus ô chữ, hướng dẫn dùng mic của bàn phím | Chỉ hỗ trợ nhập chữ qua IME; chưa có recorder |
| Micro ở màn Cử chỉ | Code trước audit chạy Animated waveform và timer3s, không nghe âm thanh; có thông báo giả định nhận diện | Đã sửa thành **mô phỏng rõ ràng**, stop hủy timer |
| “Hey Eve”, TTS, chọn giọng, hội thoại liên tục | Chỉ lưu preference/show toast; không có engine nghe/đọc âm thanh | **Chưa triển khai**; không coi bật switch là engine đang chạy |
| Nút biểu tượng camera/Thu nhận | Mở modal nhập, MainActivity vẫn foreground, không gọi camera hệ thống | **Chưa có camera** |
| Kẹp giấy | Mở textarea `data:image/jpeg;base64,…`; không mở DocumentsUI/Photo Picker | **Chưa chọn được file/ảnh từ máy** |
| File URI/PDF | `file:///…/audit.pdf` và `data:application/pdf` bị từ chối, note còn nguyên | Đúng phạm vi hiện tại chỉ JPEG/PNG data URI; không phải hỗ trợ file tùy ý |
| Ảnh PNG hợp lệ nhập thủ công | Fixture48×32,112byte hiện preview; lưu Edge giữ đúng toàn bộ byte, MIME và note | **PASS trong đường nhập data URI thủ công** |
| Ảnh PNG bị cắt chỉ có header | Parser trước audit nhận header, UI báo đã thêm dù không đọc được ảnh | **Đã sửa UI**: chờ Native Image onLoad; onError chặn gửi, giữ note |
| Nhập chữ và Auto intent | Ghi chú `Ghi nho do…` chuyển ngữ cảnh sang ghi nhớ đồ trên máy thật | **PASS cho case đã thử**, không đo độ chính xác toàn bộ ngôn ngữ |
| Mũi tên trong composer | Thêm bubble/note nội bộ, queue vẫn0 cho đến xác nhận | Đúng hành vi thêm ghi chú; **chưa phải gửi câu hỏi AI liên tục** |
| Xác nhận lưu Edge | Payload thực có PNG112byte khớp fixture, note nguyên vẹn, intent inventory, localOnly true; journal local | **PASS**, không gửi Make |
| Chạm đúp viewfinder | Hai tap thực mở modal tác vụ được gán | **PASS mở tác vụ**; chưa xác nhận gửi tự động |
| Lắc bằng sensor thật | Không có subscription accelerometer trong feature; console AVD báo sensor acceleration disabled | **Chưa nối native; không thể tính runtime sensor là pass** |
| Nút “Thử lắc” ở lab | Trước audit chỉ toast nhưng diễn đạt như phát hiện sensor/chạy action | Đã đổi nhãn/thông báo thành mô phỏng, giữ nút và cấu hình |
| Chuyển Edge ↔ Hybrid | Mode được lưu/đọc đúng, trả về Hybrid sau test | **PASS**, cấu hình trước/sau khớp |
| Backup/restore/Share sheet | Đã kiểm tra UI/native chooser/restore/relaunch ở lượt trước, có biên bản riêng | Xem `BACKUP_AND_DELIVERY_2026-11-03.md` |
| Gemini → Sheets/Drive/Calendar/Slack | Trước đây chỉ xác nhận webhook HTTP200; chưa có execution log/kiểm chứng tác vụ đầu cuối | **Chưa xác minh nghiệp vụ đầu cuối** |

## Bằng chứng và giới hạn

- Manifest Android/APK hiện không khai báo `android.permission.RECORD_AUDIO`. AppOps trước/sau thao tác mic: **No operations**; không có file WAV/M4A/AAC/MP3/AMR/OGG mới trong sandbox app. Có mô tả quyền micro phía iOS không chứng minh đã có recorder.
- Máy ảo có LatinIME và Google VoiceInputMethodService. Dictation của bàn phím là chức năng hệ điều hành/bộ gõ, không phải EveSense ghi âm. Chưa thử lời nói thật/độ chính xác ASR trên điện thoại vật lý.
- Camera permission có khai báo nhưng chưa cấp; nút không yêu cầu/call camera. Không thử cấp quyền thủ công để che việc chưa có integration.
- `GestureVoiceSettings` trước audit hiển thị “Đang phân tích âm thanh”, “Độ trễ<250ms”, “Đang nghe…” dù không có recorder. Timer đặt thông báo nhận diện mà không cần âm thanh. Không lấy ảnh waveform làm chứng cứ có thu âm.
- Không inject được acceleration vì AVD báo `KO: 'acceleration' sensor is disabled.` Không thay cấu hình AVD/native để ép phép thử qua. Bằng chứng source chỉ có nút software trigger/preference, chưa có listener hardware.
- Phép thử ảnh dùng fixture tổng hợp, không dùng ảnh/tài liệu cá nhân. PNG lỗi chỉ còn signature; Native Image thực tế onError, ảnh đầy đủ thực tế onLoad. Pure data-URI parser chỉ kiểm tra header/size; server vẫn phải kiểm tra mọi byte đầu vào của API.
- Luồng ảnh không thử chọn JPG/PDF từ Files, camera, file lớn5MB hoặc iOS vì chưa có picker/native path. Không khẳng định các luồng này pass.
- Không tạo ping/tác vụ ra Make ở lượt audit này. Không lấy fetch mock làm bằng chứng Make/Gemini/Google đã chạy.

## Sửa lỗi cục bộ từ audit

1. Màn Cử chỉ dùng thông báo/nhãn mô phỏng, bỏ lời khẳng định live audio/độ trễ chưa được đo. Các switch/voice preset vẫn được giữ, diễn đạt là preference chưa có engine. Nút stop hủy timer kết quả; clear timer khi unmount và khi toast mới thay toast cũ. Waveform tôn trọng Reduce Motion. Không bỏ nút hoặc logic cấu hình.
2. Ảnh trong modal có pending/ready/error. Chỉ đưa byte ảnh vào draft khi Native Image onLoad và cho xác nhận khi decode thành công. Native onError giữ note, báo lỗi, khóa xác nhận. Mỗi preview có version/key; callback ảnh cũ sau remove/đóng không làm ảnh mới hợp lệ.
3. Settings không hiển thị bật preference wakeword như engine đang nghe. Thêm vi/en cho thông báo mới. Không sửa common/Base, store, navigation, native hoặc dependency trong lượt audit.

## Bảo toàn dữ liệu

Có snapshot riêng trước audit trong `/tmp/evesense-functional-audit` (folder700, dữ liệu cấu hình riêng file600), không đưa vào Git. Đã trả routing về Hybrid qua UI. Queue/history chỉ xóa đúng event thử do audit tạo, khi app đã dừng và SQL có điều kiện so giá trị; không xóa/trả đè toàn bộ dữ liệu cũ. Sau dọn: toàn bộ configuration persisted khớp bản trước audit; font/control/header/theme giữ nguyên. Draft thử cuối cùng được đóng mà không gửi.

## Quality gates

App lint:0 lỗi/cảnh báo; TypeScript:0 lỗi; Jest:17 suites/167 tests PASS. Hai regression mới kiểm tra ảnh decode lỗi không mất note/không gửi và stop simulation không phát kết quả timer cũ. Test cũ về ảnh được bổ sung điều kiện chờ native load event, không bỏ assertion payload bytes.

**Các gate này kiểm tra logic với môi trường Jest; chúng không thay thế chứng nhận recorder, camera, picker hoặc workflow Cloud thực.**

## Ảnh kiểm chứng sau sửa

- [Mic lab ghi rõ mô phỏng, stop đã hủy timer](ui-review/functional-voice-simulation.png).
- [PNG hỏng bị native decoder từ chối, giữ note, nút gửi khóa](ui-review/functional-corrupt-image-rejected.png).
- [PNG hợp lệ đã decode thật, nút xác nhận bật](ui-review/functional-valid-image-decoded.png); không bấm gửi Make.

Ảnh versioned chỉ có fixture và ghi chú thử, không chứa URL webhook/token hoặc ảnh/tài liệu cá nhân. Trạng thái cuối trên thiết bị đã đối chiếu lần nữa: configuration, queue và history trùng baseline; không có file audio, không phát sinh RECORD_AUDIO operation.

### Tự tái hiện đường nhập ảnh thủ công

Mở Thu nhận → kẹp giấy → dán chuỗi dưới đây → Dùng ảnh này. Chờ native preview hiển thị **Đã thêm ảnh** và nút xác nhận bật. Đây là fixture tổng hợp 48×32/112byte, không phải chức năng chọn file hệ thống:

```text
data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAAAN0lEQVR4nO3OQQ0AMAgEMLzgGXUTMxccjyYV0Op5p1R8ICQkJJQeCAkJCaUHQkJCQumBkJDQsg+men6IIKggXgAAAABJRU5ErkJggg==
```

Chuỗi ảnh bị cắt `data:image/png;base64,iVBORw0KGgoAAAAA` phải hiện **Ảnh chưa đọc được** và khóa nút xác nhận, kể cả khi có ghi chú hợp lệ. Gỡ ảnh lỗi phải giữ nguyên ghi chú.

### Giới hạn tooling khi chạy audit

Một số lần ADB gõ base64 bằng keyevent đã kích hoạt reload debug khi gặp R-R nhanh. Đã đối chiếu log Running ReactNative lặp trong cùng PID và source `DoubleTapReloadRecognizer` (200ms); các lượt bị ngắt không được tính pass. Phép thử cuối tách phím R trên400ms, xác minh đầy đủ chuỗi native trước khi dùng ảnh; Native Image onLoad và nút xác nhận đã được kiểm tra thật. Không sửa native/base để vô hiệu phím tắt. Thử runner UiAutomator cũ bị thiếu framework annotation và các lần debug-connection không thành công cũng không được tính là test pass.

## Phần cần triển khai tiếp

Các mục native còn thiếu là công việc phát triển thực sự, không phải lỗi có thể xử lý bằng đổi màu/nút: recorder tạo audio file (nếu cần voice note), STT nhập lời nói, photo/document picker, camera, permission/cancel/error trên Android/iOS, cùng hợp đồng payload tương ứng. Wakeword/TTS/sensor listener và workflow Make đầu cuối cần kiểm thử riêng. Bổ sung các mục này sẽ cần sửa native/dependencies và phải được người dùng phê duyệt riêng theo Rule0; quyền sửa store cho backup trước đó không bao gồm chúng.

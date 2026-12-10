# Kiểm chứng native media — 04/11/2026

## Kết quả Android

| Luồng | Kết quả thực tế |
| --- | --- |
| Build/cài | Debug x86_64 BUILD SUCCESSFUL, install-r Success, app Fabric mở được |
| Camera | Chụp/duyệt bằng Camera Android, app nhận JPEG khoảng25KB và decode preview |
| Photos | System photo picker chọn ảnh thật, preview PNG thành công |
| Ghi âm | Xin quyền/từ chối giữ ghi chú; cấp quyền lần đầu ghi được. Dừng tay tạo M4A/AAC khoảng3.3s/31KB; tự dừng60.0s/489144bytes |
| Nghe lại/gỡ | Bộ phát native khởi động; đóng draft xóa file cache ghi âm thuộc app |
| Documents | Chọn M4A489144bytes, PDF599bytes, TXT63bytes; card/gỡ/nghe hiện đúng |
| Giới hạn | Tệp2097153bytes bị từ chối trước đọc; tệp thứ4 bị chặn; giữ đủ3file và ghi chú trước đó |
| Edge save/restart | Lưu ảnh +3file thành công. Index361bytes, payload trong Documents riêng. Hash3file khớp fixture gốc; không có URI/cache path trong payload. Home đọc lại marker sau restart |
| Cấu hình | Toàn bộ unified_store sau trả Hybrid giống bản trước khi cài APK: Make, tasks, fontScale small, control/header sm… Systemfont0.85/density272 giữ qua cold boot |
| Dọn audit | Xóa đúng event thử và journal cùngeventId bằng SQL transaction có điều kiện giá trị cũ; xóa archive/fixture do lượt này tạo. Không xóa/reset app data |

M4A được kiểm tra ftyp/moov/mdat, codec mp4a và duration từmvhd. Bằng chứng này xác nhận file/container/duration; không tự xác nhận tiếng người trong file. Audio/test database/credentials giữ riêng tại `/tmp/evesense-native-verification/`, không commit.

## STT và đầu vào micro

Adapter gọi recognizer thật của hệ điều hành, mỗi draft sở hữu instance riêng; không dùng transcript mẫu. Hybrid đã mở và kết thúc phiên nhận. Chưa xác minh được một câu nói thật thành transcript. Edge trên AVD hiện thiếu model vi-VN sẵn sàng và báo rõ; kiểm tra model đã cài trước startListening để không kích hoạt tải ngầm.

AVD cũ có hw.audioInput=no. Người dùng đã duyệt dùng micro laptop; console `avd hostmicon` trảOK và .env.local riêng đã bật EVESENSE_HOST_AUDIO=1 cho những lần launcher tự boot sau. Quyền micro Android vẫn được hỏi khi ghi. Kết quả thử đầu vào host được ghi tiếp dưới đây; không coi trạng thái đang nghe là đã nhận văn bản.

## Các lỗi đã xử lý

- Hộp thoại cấp quyền Android làm app tạm background: chờ foreground rồi tiếp tục đúng draft; đóng draft trong lúc chờ không ghi ngầm. Callback lỗi từ draft cũ không được dừng recorder mới.
- AVD tắt cả camera trước/sau gây chính app Camera Android crash ArrayIndexOutOfBounds; EveSense còn PID. Launcher local bật camera emulated và bỏ hardware snapshot cũ, không wipe userdata. Camera service hiện có2devices.
- Metro host mặc định10.0.2.2 không tới được server trên máy này. Đã lưu localhost:8081 trong RN Dev Settings, khởi động lại app và dùng adb reverse. Cấu hình này tồn tại qua install-r/cold boot.
- UIAutomator chờ idle khi timer0.25s khiến một lượt không bắt được trạng thái đang ghi; file thực vẫn ghi và tự dừng60s. UI timer hiện chỉ cập nhật giây; stop tay đã kiểm tra độc lập.
- Nút hoàn tất/đóng biên nhận trước đó bị disabled sau success: hiện đóng được, không submit lại.

## Hợp đồng dữ liệu và giới hạn

Tối đa3file, 2MiB/file; chặn provider không báo size trước sao chép. Hỗ trợ PDF, TXT, CSV, MP4/M4A, MP3, WAV, AAC và chuẩn hóa một số MIME alias. MIME/header/size validation không thay thế kiểm tra nội dung phía server.

JSON webhook cuối tối đa5MiB tính byte UTF-8, kể cả các trường tương thích lặp bytes. [Giới hạn Make](https://apps.make.com/gateway). Payload offline>16KiB dùng archive persistent; index tối đa1MiB, tối đa50event, không ghi đè dữ liệu cũ khi đầy. Archive/index lỗi giữ draft và báo chưa lưu. Dọn file lỗi chỉ trong namespace app sở hữu. Queue hiện plaintext và không auto retry.

Blueprint05 nhận geminiParts ảnh/PDF/audio/text và prompt đã cập nhật; validator22module/four gated branches pass. Chưa import/chạy audio/PDF hoặc Sheets/Calendar/Drive/Slack thật trong tài khoản Make. Drive mẫu vẫn lưu ảnh hoặc note trích xuất, không tự lưu tất cả rawfile.

## Gates và phạm vi còn lại

- npm run lint:0errors/0warnings; npx tsc --noEmit:0errors.
- npm test -- --runInBand:21/21suites, 203/203tests pass. Một lượt chạy cùng build/boot từng timeout5s ở navigation; lượt cuối chạy sau build/boot đã pass, không tăng timeout hoặc bỏ assertion.
- Server npm test và blueprint validator pass; launcher local tests pass.
- Không sửa common/navigation/store/design tokens. Chỉ package/lock, Manifest và Info.plist trong phạm vi native đã duyệt.
- iOS chưa build/runtime trên Linux; wakeword/TTS/accelerometer chưa là listener thật. Chưa xác nhận spoken STT thành công hoặc nghiệp vụ Make production.

## Ảnh đã rà

- [Camera đính kèm](ui-review/2026-11-04-native-camera.png)
- [Ba tệp và giới hạn](ui-review/2026-11-04-native-files.png)
- [Đọc lại offline sau restart](ui-review/2026-11-04-native-offline.png)


## Lượt thử micro laptop sau phê duyệt

Đã sao lưu config AVD riêng rồi bật hw.audioInput=yes, dùng EVESENSE_HOST_AUDIO=1 trong .env.local; launcher thực tế boot với -allow-host-audio và hai camera emulated. Dùng APK đã build qua --binary-path nên không build lại; app mở bằng localhost đã lưu, font0.85/density272 không đổi.

Bản ghi host được giải mã bằng Android MediaExtractor/MediaCodec qua công cụ tạm:139264mẫu PCM16,137044mẫu khác0. Bản ghi cũ cũng có mẫu khác0, vì vậy không dùng so sánh biên độ để khẳng định đổi nguồn từ im lặng hoặc đã thu đúng câu người nói. Chỉ xác nhận pipeline ghi/giải mã có dữ liệu âm thanh; không commit bản ghi thật. Công cụ và file đối chứng trên thiết bị đã được xóa, đóng draft dọn cache.

Lượt STT với host input chưa trả transcript. Đã sửa và kiểm tra trực tiếp thông báo “Chưa nhận được lời nói…” thay vì kết thúc im lặng; chờ final result thêm1giây sau mic stop để không bỏ kết quả đến muộn. Có test silent session và late final result. Gates cuối203tests pass, không có transcript giả. Nhận tiếng nói thật/độ chính xác vi-VN trên AVD này vẫn chưa được xác nhận; nên kiểm thử thêm với engine/model vi-VN sẵn sàng hoặc thiết bị Android thật.

# Triển khai native media — phạm vi đã được duyệt Rule0

Người dùng yêu cầu hoàn thiện chức năng thật và cho phép tự commit khi cần. Checkpoint audit:17 suites/167 tests, camera/recorder/picker chưa có. Bản đề xuất cấu hình cụ thể: `/tmp/evesense-native-integration-proposal.patch`, đã áp dụng sau phê duyệt rõ ràng ngày 04/11/2026.

## Phạm vi Core xin duyệt

- `package.json`, `pnpm-lock.yaml`: thêm các package chính xác dưới đây và dependency native bắt buộc của chúng. Giữ nguyên RN, React, TS, cấu hình New Architecture. Không downgrade framework hoặc thay common components.
- Android Manifest: RECORD_AUDIO và query Speech Recognition. CAMERA đã khai báo, sẽ yêu cầu quyền runtime đúng lúc người dùng chọn chụp. Không quyền đọc toàn bộ storage hoặc tự ghi âm nền.
- iOS Info.plist: mô tả Photos/Speech Recognition (đã có Camera/Microphone). Native autolinking/build files/Pod lock chỉ điều chỉnh nếu cần cho chính nhóm thư viện này; Linux không thể kiểm thử iOS runtime.
- Không sửa common components/navigation/base design tokens. Store không mở rộng ngoài action backup đã duyệt nếu không có nhu cầu mới được trình bày riêng.

## Package đề xuất

| Package | Phiên bản registry đã đọc | Mục đích |
| --- | --- | --- |
| react-native-image-picker | 8.3.0 | Camera và photo picker |
| @react-native-documents/picker | 12.0.3 | System document picker/local copy |
| react-native-file-access | 4.0.4 | Đọc byte và dọn file cache do app tạo |
| react-native-nitro-sound | 0.2.20 | Tạo audio file, dừng, nghe lại |
| react-native-nitro-modules | 0.37.1 | Runtime Nitro dùng chung |
| react-native-nitro-speech | 0.4.9 | STT dựa trên recognizer hệ điều hành |

Peer NitroSound>=0.36.5 phù hợp NitroModules0.37.1; Node hiện tại22.23.4 phù hợp yêu cầu22.21+. Metadata còn có Slider transitive; sẽ kiểm tra entrypoint/autolink trước khi dùng, không tự thêm UI framework.

## Luồng sẽ triển khai

1. Kẹp giấy mở lựa chọn Camera/Ảnh/Tệp; giữ đường nhập data URI như tùy chọn nâng cao. Tệp phải có byte thật, MIME/name/size, hủy picker không mất draft.
2. Ghi âm có quyền runtime, start/stop thực, timer/duration, audio file nghe lại/gỡ. Chuyển lời nói thành chữ là chức năng riêng, không gọi STT là lưu audio file. Không bật micro ngầm hoặc dùng waveform giả làm input.
3. Khi đóng/chuyển màn hình/app inactive, dừng audio session, hủy listener và dọn đúng cache được app sở hữu nếu không còn dùng. Không xóa file người dùng chọn ở ngoài sandbox.
4. Payload gửi bytes và metadata phù hợp cho ảnh/PDF/audio; giới hạn kích thước trước đọc và trước gửi, giữ eventId/REVIEW_REQUIRED, không auto retry. Giữ Make hook ngoài Git.
5. Test permission denied/cancel/start-stop/race/media errors, build Android, dùng picker và xác minh audio file/bytes trên emulator. STT cần recognizer/locale thực; không giả lập transcript để báo đã test spoken recognition. Các phần native không khả dụng phải báo rõ.
6. Cập nhật docs theo kết quả, tự commit local từng checkpoint đã pass gates; không push nếu chưa được yêu cầu.

## Nguồn chính

- Image picker: https://github.com/react-native-image-picker/react-native-image-picker
- Document picker: https://react-native-documents.github.io/docs/install
- Filesystem: https://github.com/alpha0010/react-native-file-access
- Recorder/player: https://github.com/hyochan/react-native-nitro-sound
- STT: https://github.com/NotGeorgeMessier/nitro-speech

Người dùng đã duyệt đúng phạm vi native/dependency ngày 04/11/2026. Sáu package đã cài và lockfile cập nhật; build/runtime đang kiểm chứng. Kết quả thực tế được ghi tiếp trong nhật ký native, không suy diễn từ việc cài package.

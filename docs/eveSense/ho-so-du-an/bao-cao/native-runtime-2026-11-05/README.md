# Native runtime Android — kiểm chứng05/11/2026

Người dùng đã đổi quyết định trước và **duyệt đúng proposal runtime**. Bản app pin
llama.rn0.13.0-rc.9, pnpm-lock và keep rule ProGuard; Android build/cài đè thành công,
JSI thực đã linked. Không sửa common/navigation/store/RN hoặc quyền mic/camera.

## Kết quả thật

| Hạng mục | Kết quả |
| --- | --- |
| Android debug x86_64, New Architecture | BUILD SUCCESSFUL,23m42s lần đầu |
| Cài APK | adb install -r Success; không uninstall/clear-data |
| JSI/native | UI báo linked sau installJsi/getBackendDevicesInfo thật |
| Kiểm tra lại | Native/RAM refresh được, parser tiếp tục hoạt động |
| Máy thiếu RAM |1,44GiB tổng, khoảng0,36–0,38GiB khả dụng; cảnh báo/chặn giữ nguyên |
| Weights/inference | Không tải, không kèm GGUF trong APK, không tạo context model |
| Dữ liệu | Toàn bộ2key/value storage SHA256 khớp trước/sau APK |
| Chế độ/giao diện | Giữ Hybrid/Light/VI/font small/control sm/header sm; density272/font0.85 |

[Ảnh runtime linked](01-jsi-linked.png), [chi tiết model](02-model-details.png),
[text UI thật đã lọc](native-ui-proof.json), [kết quả máy đọc được](verification.json).
Ảnh không chứa hook/token. Database/hash backup ở folder ignored quyền0700/0600,
không đưa database/key/value riêng vào báo cáo. Sau kiểm tra đã mở lại app.

APK debug chỉ x86_64 là95457213bytes, SHA256
`b6079853c83c967dc5c5e5faaee1395f679416adc399ec4d8644ad40beb900ba`;
có4thư viện rnllama/jni cho ABI này. Đây không là số đo APK release hoặc arm64.
Không commit APK/binary/artifact weights. iOS autolink metadata/podspec được nhận,
nhưng chưa chạy CocoaPods/Xcode/build/runtime trên Linux.

## Quality gates

- `pnpm run lint --max-warnings=0`:0errors/0warnings.
- `pnpm exec tsc --noEmit`:0errors.
- `pnpm test --runInBand`:30suites/309tests pass.
- Workspace:17tests pass. Không sửa Gateway/scenario Make trong đợt native.

Lượt Jest chạy cùng source build ban đầu bị timeout5s do tranh RAM/CPU, đã dừng
riêng lượt đó. Sau build, chạy lại tuần tự pass trong34,412s; không tăng timeout,
không xóa/nới assertion. Lượt UI automation trước APK chưa có bằng chứng hoàn tất,
không tính là test native; ảnh/kết quả ở đây đến từ APK mới đã cài.

## Lưu ý tái lập và giới hạn

Phiên bản package có rnllamaBuildFromSource=true (Barbet/completion-loop) dù README
upstream mô tả prebuilt mặc định. Đã giữ cấu hình đúng phiên bản, không ép false/
patch vendor để né build. Lần đầu compile hơn700object và link LTO khá nặng; dùng
max-workers1/heap1024MiB qua CLI, chạy checks tuần tự. Build có cảnh báo deprecated
upstream C++/Gradle; lint app vẫn0warnings. Native archives official đã kiểm SHA256
riêng, không coi checksum prebuilt là checksum của output source build.

**Runtime linked không là model đã dùng được.** canInstall vẫn false: installer
chưa nối adapter/UI, inference wrapper CPU/cancel/release/structured output chưa
có. Máy ảo hiện tại không đủ budget nên không thử tải/chạy. Chưa benchmark LLM,
chưa UAT arm64/thiết bị thật, iOS, release/R8 hoặc store. Không gọi Make/Gemini/
Drive/Sheets trong đợt này, không tự đổi Cloud hoặc mode.

[Phạm vi, hướng dẫn pnpm và tiêu chí bước tiếp](../../tai-lieu/native-runtime-2026-11-05/README.md).
Nguồn: [release upstream](https://github.com/mybigday/llama.rn/releases/tag/v0.13.0-rc.9).

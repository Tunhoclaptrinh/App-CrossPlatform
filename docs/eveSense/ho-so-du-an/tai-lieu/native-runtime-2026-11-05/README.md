# Runtime native: phạm vi được duyệt và bước tiếp

Ngày05/11/2026. Người dùng đã thay lựa chọn trước và duyệt rõ ràng đúng proposal
runtime. Việc này cho phép package llama.rn0.13.0-rc.9, pnpm-lock và cấu hình native
cần thiết; không mở rộng quyền sang common/navigation/store hoặc thay RN.

## Bản tích hợp này làm gì

- Dependency được pin đúng prerelease đã duyệt; không nâng package khác.
- ProGuard giữ com.rnllama; Android/iOS autolink theo metadata package. Không thêm
  permission mic/camera, không bật GPU/NPU, không đổi ABI/SDK/RN của dự án.
- runtimeProbe gọi installJsi/getBackendDevicesInfo thật, có timeout3s, single-flight
  khi nhiều lượt refresh và retry sau lỗi. Không tạo model context hoặc gọi mạng.
- Cài đặt → AI trên thiết bị giữ parser; riêng bridge báo linked/unavailable. Kiểm
  RAM/disk/ngôn ngữ vẫn fail-closed. Runtime linked không nghĩa là model đã cài,
  hiệu năng đạt, hoặc được phép bỏ kiểm tra tài nguyên.
- Không bật download UI/inference. canInstall vẫn false ngay cả thiết bị đủ RAM:
  lifecycle artifact đang là factory chưa có adapter/UI tải hay đường gọi model.

## Tái lập với pnpm

Trong app: `pnpm install --frozen-lockfile`. Dependency có postinstall tải binary
runtime theo GitHub release và SHA256 trong manifest upstream. **Không phải weights**.
Nếu policy pnpm bỏ scripts hoặc thiếu jniLibs/xcframework, sau review package chạy:

```bash
node node_modules/llama.rn/install/download-native-artifacts.js
```

Lần triển khai này dùng pnpm install --ignore-scripts rồi chạy riêng đúng downloader
đã đọc. Không sửa script/manifest trong node_modules. Artifact có marker checksum,
không commit binary. Trên Linux có thể tải iOS xcframework nhưng không thay cho
pod install/build/runtime trên macOS. Team build iOS cần bước CocoaPods hiện có.

Lưu ý đúng phiên bản0.13.0-rc.9: README upstream mô tả prebuilt mặc định, nhưng
`android/gradle.properties` trong package đặt rnllamaBuildFromSource=true để đồng
bộ Barbet/completion-loop mới. Bản tích hợp giữ mặc định này, không ép false để
né build. Lần build đầu biên dịch nhiều C++ và có thể nặng; không chạy full Jest
đồng thời trên máy RAM thấp. Native artifacts đã kiểm hash không là bằng chứng
rằng mọi nhánh có thể dùng prebuilt an toàn.

Android debug đã dùng kiến trúc máy ảo x86_64 và max-workers1/heap1024MiB qua CLI;
không sửa cấu hình release/ABI để tối ưu máy local. Kết quả build/install/native và
ảnh được ghi riêng trong báo cáo; không dùng Jest làm bằng chứng native liên kết.
Không uninstall/clear app; backup private và đối chiếu storage trước/sau cài APK.

## Điều kiện trước bước suy luận

1. Chọn thiết bị đủ RAM/disk theo language; máy ảo hiện tại1,44GiB RAM bị chặn.
2. Nối adapter file với installer đã test: explicit consent, progress/cancel,
   kiểm bytes/SHA/revision, atomic commit, remove đúng artifact app sở hữu.
3. Native inference wrapper CPU-first: n_gpu_layers0, context/batch/threads giới
   hạn, một phiên, cancel khi background/unmount, release sau dùng/lỗi. Chưa có
   wrapper/UI này trong bản liên kết module.
4. Thử phân loại text theo enum/schema, không cho model tự ghi Drive/Sheets. Đo
   output/latency/memory/thermal trên thiết bị thật trước khi gọi là dùng được.
5. Không tải model khi chỉ mở Cài đặt; không đổi mode hoặc fallback Cloud ngầm.
   Nếu cần global preference/đổi store phải có proposal Rule0 riêng.

## Ưu tiên sản phẩm sau runtime

Trước tiên UAT hóa đơn → Drive → Sheets bằng scenario thử, có eventId, receipt và
chống trùng khi timeout. Tiếp theo thiết kế ledger trạng thái bền ở Gateway rồi
cải thiện UX tiến trình/chờ/xem minh chứng. Video/direct resumable upload, iOS/
physical device và phát hành store vẫn là các đợt riêng. Không gọi catalog plan
là engine chạy, không gọi HTTP2xx là nghiệp vụ hoàn tất.

Nguồn: [release đúng phiên bản](https://github.com/mybigday/llama.rn/releases/tag/v0.13.0-rc.9),
[upstream installation](https://github.com/mybigday/llama.rn#installation).

# Runtime on-device — proposal đã được duyệt

**Quyết định mới nhất 05/11/2026:** người dùng xác nhận lần chọn trước là chưa cho phép, sau đó đã phê duyệt rõ ràng **đúng phạm vi proposal runtime**. Đã áp dụng dependency/lock/ProGuard, build/cài Android và kiểm chứng JSI thật thành công. Không tự tải model. Các mục “chưa áp dụng” bên dưới là lịch sử của proposal trước duyệt; trạng thái cuối ở báo cáo runtime mới.

Ngày 05/11/2026. Phần kiểm tra RAM/disk/ngôn ngữ đã viết riêng, không sửa Core.
Máy hiện tại chỉ khoảng1,44 GiB RAM, dưới ngưỡng thử nghiệm của app; không tải
model để ép chạy. Đây là proposal cho bước tích hợp bộ chạy khi được duyệt.

## Patch để review

[native-runtime.patch](native-runtime.patch) thay đúng hai file hiện hữu:

- `app/package.json`: thêm `llama.rn: 0.13.0-rc.9`.
- `app/android/app/proguard-rules.pro`: keep rule theo hướng dẫn upstream.

`git apply --check` đạt trên baseline. Chưa áp dụng patch, cài package hoặc sửa
lock/native. Phiên bản này là **pre-release**, chọn làm candidate thử nghiệm
vì nhánh0.13 có fix RN0.87 ở rc.2; không gọi là bản production đã kiểm chứng.
[Upstream releases](https://github.com/mybigday/llama.rn/releases),
[README](https://github.com/mybigday/llama.rn#installation).

Sau duyệt, phạm vi build phát sinh gồm `app/pnpm-lock.yaml` do pnpm resolve,
autolink và binary native package tải từ upstream, Pod lock/build metadata nếu
thực hiện iOS trên macOS. Không sửa common/navigation/useAppStore, phiên bản RN,
SDK/minSDK hoặc thêm quyền mic/camera mới. Nếu các file ngoài phạm vi này cần
thay đổi thì phải báo lại với patch rõ ràng.

Chưa tạo lockfile giả: lượt đọc registry trực tiếp từ shell không hoàn tất;
đã dừng thao tác, không có package nào được cài. Bản lock chính xác phải do pnpm
resolve sau khi kết nối registry hoạt động và phạm vi dependency được duyệt.
Postinstall upstream tải native artifacts; cần kiểm SHA/integrity và không đưa
model hoặc credentials vào Git. Trên máy yếu vẫn chặn load model sau tích hợp.

## Hành vi sẽ nối sau duyệt

1. Kiểm tra runtime và ABI thực, RAM/disk đo mới; GPU/NPU không mặc định bật.
2. Model manifest pin repo/revision/file/size/SHA256/license/capabilities. Qwen3
   0.6B text là candidate đa ngôn ngữ, SmolLM2 135M chủ yếu English; không chọn
   gói English để mặc nhiên chạy tiếng Việt. Chưa có artifact được cho phép tải.
3. Đề xuất gói trước; người dùng xác nhận mới tải, có progress/cancel/hash và
   atomic rename. Không tự tải hoặc đổi Cloud trong background.
4. CPU-first, context/batch/thread giới hạn, một phiên mỗi lúc; cancel khi rời
   tác vụ, giải phóng sau dùng/lỗi; có smoke benchmark trước khi cho dùng tiếp.
5. Chạy thử phân loại chữ vào enum/schema, không cho model tự thực thi lệnh ghi
   Drive/Sheets. Chỉ gọi được chức năng phù hợp capability của model.
6. Tệp local là artifact; nếu cần thêm preference global phải có proposal store
   riêng theo Rule0. Bước duyệt dependency này không cấp quyền sửa store.

Điều kiện hoàn thành bước runtime: pnpm resolve/build được, native module load,
thiết bị đủ ngưỡng chạy model thật và có output/time/memory được đo; máy hiện tại
thiếu RAM thì vẫn fallback/cảnh báo. Không dùng mock output làm bằng chứng suy luận.

Cập nhật cuối đợt catalog: registry/metadata upstream đã đọc được và candidate
package được kiểm tra riêng trong /tmp. Không cài vào app; package.json/pnpm-lock
và native vẫn nguyên vẹn. Model manifest pin và installer mock-port là chuẩn bị
logic riêng, không đổi quyết định deferred hoặc bật tải/chạy cho người dùng.

[Báo cáo sau duyệt](../../bao-cao/native-runtime-2026-11-05/README.md):30suites/309tests, native linked, storage giữ nguyên; chưa tải/chạy model.

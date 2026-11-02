# Biên bản kiểm chứng — Thực hành 4

Ngày kiểm chứng: **02/11/2026**. Nhánh: `feat/practice-04-api-offline`, kế thừa TH3 tại `4f1bffa`. Chứng cứ này mô tả kiểm tra đã chạy, không thay video cần nộp theo đề.

## 1. Kiểm tra tự động

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run lint` | ESLint: 0 lỗi, 0 cảnh báo |
| `npx tsc --noEmit` | 0 lỗi TypeScript |
| `npm test -- --runInBand` | 8 suites, **92/92 tests đạt** |
| `git diff --check` | Đạt |
| db.json | 5 students, 7 courses, 8 sessions, 10 assignments, 7 grades; quan hệ courseId hợp lệ |
| Android installDebug x86_64 | Đã build/cài thành công, NetInfo autolinked |
| Android installRelease x86_64 | **BUILD SUCCESSFUL**, APK chứa JS bundle, cài thành công |

Bộ cũ có 81 tests; bổ sung 11 tests tích hợp client/store/sync bằng fetch giả lập trong `__tests__/study-sync.test.ts`: khởi động không cache khi server lỗi và cache sau restart; persist/replay FIFO 2 trạng thái+1 bài mới; conflict server-newer; retry POST mất phản hồi không trùng; rollback HTTP/giữ pending khi mất mạng; lỗi đầu queue chặn các action sau và refresh giữ optimistic edits; HTTP/network/timeout10s; đủ 8 ngưỡng GPA và không cộng tín chỉ môn F. Màn hình/điều hướng/CRUD/backup/theme tiếp tục có kiểm thử hồi quy.

npm có thông báo về các thiết lập `.npmrc` dành cho pnpm; đây không phải cảnh báo ESLint. Gradle/Metro/dependency native còn phát cảnh báo upstream về API Gradle cũ, C++ và private export; không tắt lint/build gates để bỏ qua lỗi. Không tuyên bố toàn bộ dependency upstream không có cảnh báo.

## 2. Kiểm chứng Android thực tế

Môi trường: Android Emulator 14, x86_64, 720×1600, APK release. API json-server0.17.4 chạy loopback với delay800 trên **bản sao** `/tmp/study04-db.json`; không đưa dữ liệu phát sinh kiểm thử vào db.json của repo. Điều khiển UI qua ADB/UIAutomator, bật/tắt máy bay và force-stop/relaunch thật. Script được điều chỉnh theo nhãn/vị trí UI và tiếp tục từ bước đang chạy; không coi script điều khiển này là bộ E2E ổn định đưa vào CI.

| Kịch bản của đề | Kết quả / mức chứng cứ |
| --- | --- |
| Chưa cache, API tắt → error/retry | Kiểm thử tích hợp bằng fetch giả lập đạt; **chưa chạy fresh-install case này trên emulator**, để tránh xóa dữ liệu ứng dụng đang có |
| Đã tải online → máy bay → mở lại | Đạt trên emulator: cache vẫn hiện, banner offline và savedAt có mặt |
| Offline: 2 cập nhật trạng thái + 1 thêm bài | Đạt trên emulator: tổng pending3; bài mới có tên NativeOffline04 và hạn tương lai |
| Restart khi vẫn offline | Đạt: pending3 còn nguyên sau force-stop/relaunch |
| Reconnect → tự đồng bộ | Đạt, không nhấn sync: hiện “Đã đồng bộ 3 thay đổi”; đối chiếu JSON server có bài mới và 5 bài done (3 cũ+2 mới) |
| Offline sửa hồ sơ, server mới hơn → reconnect | Đạt: server dùng tên ServerNewer và updatedAt mới hơn; app nhận tên server, báo xung đột |
| Tìm kiếm không khớp | Đạt trên emulator: hiện “Không tìm thấy môn học” |
| Pull-to-refresh | Đã thao tác trên danh sách Android; kiểm thử hồi quy xác nhận refreshing/onRefresh; không kiểm chứng mọi danh sách trên mọi thiết bị |

Trong kiểm thử, banner offline cũ che dock; đã sửa base để hỗ trợ `placement="inline"` và build/chạy lại. Việc debug không tải Metro khi bật máy bay được xử lý bằng kiểm thử APK release có bundle, không giả lập dữ liệu để che lỗi.

## 3. Ảnh chụp thật từ emulator

Các ảnh dùng dữ liệu kiểm thử; tên ServerNewer là giá trị phục vụ kiểm tra xung đột.

| Chứng cứ | Ảnh |
| --- | --- |
| Cache sau restart, máy bay | [Mở ảnh](assets/practice-04/cache-after-restart.png) |
| Outbox3 qua restart | [Mở ảnh](assets/practice-04/pending-after-restart.png) |
| Tự đồng bộ3 | [Mở ảnh](assets/practice-04/synced.png) |
| Server-newer conflict | [Mở ảnh](assets/practice-04/profile-conflict.png) |
| Tìm kiếm rỗng | [Mở ảnh](assets/practice-04/empty-search.png) |

## 4. Sửa base tách riêng

- `c89af31`: khai báo Babel namespace transform, giới hạn worker đóng gói Android.
- `a8a06dc`: khai báo hermes-compiler đúng phiên bản RN để pnpm/Gradle build release.
- `db03999`: OfflineBanner hỗ trợ inline, tránh che bottom navigation.

Có thể cherry-pick các commit sửa base riêng khi cập nhật main; không cần mang feature API/offline đi cùng. Mỗi commit có cập nhật README, conventions và skill theo quy định repo.

## 5. Giới hạn và việc cần làm trước khi nộp

- Không cam kết điểm số; khác biệt Expo/JavaScript/cấu trúc/component purity được công khai trong [giải trình](practice-04-defense.md).
- Chưa kiểm thử iOS, điện thoại vật lý và các tổ hợp cỡ chữ/theme trên nhiều kích thước. Giữ theme/language cũ, nhưng một số thông báo mới của sync/API hiện dùng tiếng Việt; chưa hoàn thiện bản địa hóa toàn bộ thông báo này.
- Chưa có xác thực, HTTPS backend production, ETag/transaction hoặc đồng bộ đa thiết bị; mock API chỉ phù hợp thực hành. Conflict dùng giờ client nên cần giờ thiết bị đúng.
- Release demo ký debug key, APK kiểm chứng chỉ có ABI x86_64; build arm64-v8a để dùng điện thoại thật.
- Video3–5 phút **chưa được quay/nộp**. Điền thông tin báo cáo, đẩy đúng nhánh lên GitHub và quay video theo [kịch bản](practice-04-demo.md), gồm fresh-install error/retry còn cần demo thực tế.


## 6. Review bổ sung sau phản hồi về giao diện và Kotlin/KSP

- Build với Kotlin2.2.10 đã log rõ `[AsyncStorage] Using ksp version: 2.2.10-2.0.2`; không còn cảnh báo KSP quá cũ. Commit base riêng: `7dedde6`.
- Tự thao tác APK trên emulator: qua Tổng quan/Môn/Bài tập, mở form liên hệ3trường, sửa nháp rồi back/hủy, xác nhận tiếp tục sửa/bỏ thay đổi; hoạt động đúng. Mở GradeList riêng và kiểm tra Theme Studio chọn Tối rồi trả Sáng. Đổi system night mode không đổi theme khi ứng dụng đã chọn Sáng, nên không dùng ảnh system-mode làm bằng chứng Dark Mode.
- [Tổng quan gọn hơn](assets/practice-04/review-overview.png), [form hồ sơ](assets/practice-04/review-edit-profile.png), [cảnh báo nháp](assets/practice-04/review-unsaved-profile.png), [bảng điểm sáng](assets/practice-04/review-grades-light.png), [bảng điểm tối](assets/practice-04/review-grades-dark.png).
- Thêm tests cho guard form hồ sơ, lọc/empty recovery GradeList và bảo toàn session.note/chặn assignment sai trước enqueue. Tổng hiện tại92/92tests,8suites; lint/TypeScript đều đạt.
- Ảnh là các lần kiểm tra trong quá trình review; văn bản chú thích GPA tiếp tục được làm rõ sau ảnh bảng điểm đầu tiên. Không dùng ảnh để tuyên bố toàn bộ preset đã đạt accessibility certification.

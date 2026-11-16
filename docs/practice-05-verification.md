# TH5 — triển khai và kiểm chứng

## Nguồn và nhánh

- [Đề gốc, giữ nguyên văn](assignments/practice-05-original.md)
- Nhánh: `feat/practice-05-firebase-chat`, tạo từ base `c71efe3`.
- [Cấu hình Firebase/Android từng bước](practice-05-firebase-setup.md).
- Kế thừa common components và các factory trong [nền tảng dùng chung](BASE_MESSAGING.md), không lấy sản phẩm học tập hoặc sản phẩm khác.

## Phần triển khai

| Yêu cầu | Nơi triển khai |
|---|---|
| Đăng ký/đăng nhập, validate, lỗi | `src/screens/Chat/AuthScreen.tsx`, AppAuthForm, authService |
| Session restore và guard, profile repair | `src/features/practiceChat/Practice05App.tsx`, useFirebaseSession |
| Danh bạ không có bản thân, tìm kiếm, online/offline | ContactsScreen, useChatData, presenceService |
| Chat văn bản và vị trí, thời gian/trái phải | ConversationScreen, AppMessageBubble/Composer, mediaService |
| Home, preview, thời gian, unread | InboxScreen, canonical message subscription, userChats |
| Cleanup focus/foreground/account | ConversationScreen, useChatData, runtime, authService |
| Thông báo mẫu | NoticesScreen, chỉ dữ liệu mẫu ở TH5 |
| Đăng xuất, giao diện/ngôn ngữ | SettingsScreen, ThemeStudioModal, unified store |
| Rules | database.rules.json, integration/firebase-rules.test.cjs |

`App.tsx` là composition root của riêng nhánh bài. Navigation của base vẫn giữ nguyên file, nhưng không chạy luồng showcase khi mở TH5. Android package `com.reactnative.practice05`/nhãn Chat TH5 cài song song, giữ dữ liệu app cũ. Cấu hình Firebase nằm trong `useAppStore` persistence; feed/presence/inbox và trạng thái loading/error chỉ sống trong phiên. Client name ổn định theo project/mode để Firebase Auth restore được qua restart; đổi ngôn ngữ không khởi tạo lại client.

Hủy listener cũ và loại callback chậm khi đổi UID. Không tự gửi lại khi chưa rõ trạng thái write. Draft văn bản chỉ xóa sau server xác nhận. List realtime thay thế cửa sổ hiện tại để loại optimistic write bị server từ chối; pagination giữ lịch sử và vị trí scroll, cursor có thời gian + key.

## Kết quả kiểm chứng cục bộ

Máy kiểm tra: AVD **Small_Phone_20_9**, 2 CPU, RAM 1024 MB, 720×1600, density override 272, system font scale 0.85. Các giá trị có sẵn được giữ nguyên. Firebase Auth/Database Emulator chạy localhost với project demo; không phải project Firebase cloud của người dùng.

- Android debug build/install đạt; standalone release APK cho arm64-v8a và x86_64 cũng build đạt sau bản sửa cuối. APK dùng debug keystore hiện có để kiểm thử, tại build/submissions/TH5-arm64-x86_64.apk.
- Đã đăng ký Alice Demo qua form Android và vào Home.
- Client SDK Bob Demo trên cùng Emulator đã đăng ký/công bố hồ sơ và online; Danh bạ Android hiển thị Bob, không hiển thị Alice.
- Lint 0 errors/0 warnings, TypeScript 0 errors, Jest **15 suites / 87 tests đạt**. Rules Emulator riêng **13/13 tests đạt**. Có một lần Jest timeout khi chạy đồng thời native release build; chạy lại sau build đạt đầy đủ, không bỏ assertion hoặc tăng timeout.
- Gửi/nhận hai chiều Android ↔ client SDK Bob đạt; 4 messages được xác nhận qua listener server.
- GPS native trả vị trí mô phỏng sẵn của AVD 37.422, -122.084; gửi thành tin location, Home hiện đúng preview. Đây là vị trí của emulator, không phải vị trí thật của người dùng.
- Home unread tăng lên 1 khi nhận ngoài chat, về 0 sau mở chat.
- Force-stop/mở lại app giữ cấu hình và phiên Alice, quay lại Home; Cài đặt đăng xuất về Login. Sai mật khẩu hiển thị lỗi tiếng Việt.
- Kiểm tra UI phát hiện thông báo từ chối quyền vị trí bị xóa khi focus trở lại: đã sửa, test hồi quy đạt, không gửi tọa độ giả.
- Kiểm tra logout phát hiện presence setup còn pending: đã sửa cả service base lẫn runtime product; chạy lại logout không có cảnh báo presence mới trong log app. Offline logout có timeout cleanup và đóng transport, test chứng minh vẫn hoàn tất khi server không ack.
- Giữ nguyên density override 272 và system font scale 0.85 sau kiểm tra.

## Còn cần cho bản nộp

- Người dùng đang tạo Firebase project thật và cần cung cấp config client; chưa có kiểm chứng cloud.
- Chưa có bộ rules giảng viên nhắc trong TH5 hoặc màn hình Thông báo Bài 4 tương ứng trong base. Màn Thông báo hiện là mẫu mới theo UI base, được ghi rõ.
- Cần ảnh Console Data và video 1–2 phút quay hai thiết bị Android/iOS thật hoặc hai emulator. Một Android + client SDK chỉ phục vụ kiểm thử, không thay video hai thiết bị.
- Chưa tạo tag nộp TH5. Sau khi chốt mới tạo TH6 từ đúng commit TH5, không tạo lại từ main.

## Ảnh kiểm chứng — Firebase Emulator cục bộ

Các ảnh dưới đây không phải bằng chứng Firebase cloud và không thay video hai thiết bị.

| Ca kiểm tra | Ảnh |
|---|---|
| Form Đăng ký | [register](assets/practice-05/local-emulator/register.png) |
| Danh bạ online, không có bản thân | [contacts](assets/practice-05/local-emulator/contacts-online.png) |
| Chat văn bản hai chiều + vị trí native | [chat](assets/practice-05/local-emulator/chat-location.png) |
| Home có unread | [unread](assets/practice-05/local-emulator/home-unread.png) |
| Mở chat rồi về Home, unread về 0 | [read](assets/practice-05/local-emulator/home-read.png) |
| Giữ phiên sau khởi động lại | [restore](assets/practice-05/local-emulator/session-restored.png) |
| Firebase trả lỗi mật khẩu sai | [login error](assets/practice-05/local-emulator/login-error.png) |
| Hồ sơ và chế độ cục bộ | [settings](assets/practice-05/local-emulator/settings.png) |

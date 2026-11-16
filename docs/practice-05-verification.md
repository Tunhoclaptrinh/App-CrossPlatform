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

- Firebase client config đã được cung cấp và người dùng đã Publish Rules. Kiểm chứng service cloud đã đạt; xem phần bên dưới. Ảnh Console và video vẫn là hạng mục riêng.
- Chưa có bộ rules giảng viên nhắc trong TH5 hoặc màn hình Thông báo Bài 4 tương ứng trong base. Màn Thông báo hiện là mẫu mới theo UI base, được ghi rõ.
- Đã có video hai app Android trên cloud và ảnh màn hình mới (xem cuối trang). Còn ảnh Console Data do người dùng chụp trong phiên Firebase Console của mình.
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

## Firebase cloud và UI mới — 16/11/2026

- Dùng chính `createChatService` với hai Firebase Auth client thật: đăng nhập/đăng ký Email/Password, công bố hai hồ sơ, tạo cuộc trò chuyện, listener B nhận ngay tin A, B trả lời, unread tăng và markRead về 0 đều đạt.
- Ghi trạng thái typing của tài khoản khác bị `PERMISSION_DENIED` đúng dự kiến. Lần thử trước Publish Rules bị từ chối profile; chạy lại sau Publish đạt. Không dùng Admin SDK để vượt Rules.
- Cấu hình, tài khoản và báo cáo chi tiết được giữ ở `docs/local/` (Git ignore), không có trong source ZIP.
- Common UI được cải tiến trên base commit `089f2b7` rồi merge sang TH5: composer compact, icon Lucide, preview icon và location card. TH5 dùng header theo cấu hình Theme Studio, mesh/cards/dock kế thừa theme.
- Lint sạch, TypeScript sạch, Jest **15 suites / 88 tests đạt**; APK standalone arm64 + x86_64 build thành công.

Kết quả SDK cloud không thay thế video hai thiết bị hoặc ảnh Firebase Console. Xem [checklist nộp bài](practice-submission-checklist.md) trước khi chốt bộ nộp.

### Kiểm thử hai app Android trên Firebase cloud

- APK standalone đã cài trên AVD Small_Phone_20_9 và Samsung Galaxy A05s (USB), dùng hai tài khoản riêng. Không dùng client SDK thay cho thiết bị thứ hai trong video.
- Đã gửi/nhận hai chiều giữa hai app, peer online cập nhật realtime. Tin đến khi ở Home tăng badge; mở chat rồi về Home đưa badge về 0 (có ảnh trước/sau trên điện thoại).
- Native geolocation của AVD gửi location 37.422/-122.084 (tọa độ mô phỏng AVD); bấm tin mở Maps. Không thu thập GPS thật trên điện thoại.
- Đã xem Home light/dark qua Theme Studio và khôi phục light; density 272/font_scale 0.85 của AVD vẫn giữ nguyên.
- Bộ ảnh mới ở `build/submissions/screenshots/TH5/`. Video `build/submissions/TH5-two-devices.mp4` là hai màn hình quay đồng thời ghép cạnh nhau, dài **86,13 giây**, H.264 1152×1328/24fps, không thu âm; đã giải mã kiểm tra toàn bộ file và xem mẫu đầu/cuối. Video cho thấy chat hai chiều, tin vị trí và badge tăng; ảnh phone-home-read bổ sung bằng chứng badge về 0.
- Bộ Rules Emulator **13/13 đạt** sau kiểm tra cloud.

Ảnh Firebase Console vẫn cần người dùng tự chụp trong phiên Console của mình: Realtime Database → Data → mở messages của cuộc trò chuyện vừa thử. Bộ nộp vẫn là candidate đến khi bổ sung ảnh này và đối chiếu Rules/màn Thông báo Bài 4 nếu giảng viên cung cấp riêng.

### Ảnh cloud từ app Android

| Yêu cầu | Ảnh |
|---|---|
| Đăng ký bốn trường | [Đăng ký](assets/practice-05/firebase-cloud/register.png) |
| Home có unread | [Home](assets/practice-05/firebase-cloud/home-unread.png) |
| Danh bạ online | [Danh bạ](assets/practice-05/firebase-cloud/contacts-online.png) |
| Chat hai chiều và vị trí AVD | [Chat](assets/practice-05/firebase-cloud/chat-text-location.png) |

- Bổ sung: đăng ký tài khoản C qua form Android với đủ họ tên/email/mật khẩu/nhập lại đã thành công trên Firebase cloud và vào Home. Tài khoản này được giữ để dùng kiểm thử nhóm TH6. Logout A về Login làm Danh bạ điện thoại chuyển A sang offline (có ảnh phone-contact-offline).

## Cập nhật giao diện chat — 16/11/2026

Debug build trên Samsung Galaxy A05s (USB) và AVD Small_Phone_20_9, cùng project Firebase cloud, hai tài khoản riêng (A trên AVD, B trên điện thoại).

Đã thấy trên hai thiết bị (ảnh/video ở [README](../README.md), file ở `docs/assets/practice-05/chat-ui-final/` và `videos/`):

- Header chat có avatar + chấm xanh/"Đang hoạt động"; người gõ → bên kia hiện "đang nhập…" (header và bong bóng 3 chấm), mất ngay khi gửi.
- Gửi/nhận realtime hai chiều; tick ✓✓ trên tin đã xem; bong bóng khít với giờ/tick nằm trong bong bóng; danh sách cuộn sát header và thanh nhập capsule.
- Nhấn giữ tin: bảng 5 cảm xúc (+ "Thu hồi" cho tin của mình). Thả cảm xúc hiện chip trên cả hai máy và còn sau khi mở lại app. Thu hồi hiện khung nét đứt "Tin nhắn đã được thu hồi" ở cả hai máy ngay lập tức.
- Home có dải người gần đây (chấm online, badge chưa đọc), bấm mở chat; badge chưa đọc dạng pill.
- Lỗi phát hiện khi kiểm tra và đã sửa: tin cuối bị cắt ở đáy danh sách (máy thật), chữ "Vị trí" bị cắt, typing còn hiện sau khi gửi, giờ dính sát chữ trong bong bóng, chip cảm xúc lơ lửng xa bong bóng.
- Lưu ý: một cảm xúc (😂) thả lần đầu biến mất sau đó mà mình không tái hiện được; thử lại bằng 👍 thì còn nguyên sau khi mở lại app. Chưa xác định nguyên nhân.
- Lint, tsc, Jest 90/90 đạt. Chưa chạy lại Rules Emulator 13/13 trong đợt này (không đổi Rules).

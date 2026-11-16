# Nền tảng hội thoại, xác thực, media và thông báo

## Quyết định và phạm vi

Người dùng yêu cầu làm phần dùng chung **trên base trước**, rồi TH5/TH6 kế thừa. Nhánh `base/pre-evesense` xuất phát từ `4687f80`, trước merge sản phẩm. Chưa tạo nhánh bài tập, thay điều hướng thành app chat, tạo tài khoản/project cloud hay nộp bài.

- [TH5 nguyên văn](assignments/practice-05-original.md)
- [TH6 nguyên văn](assignments/practice-06-original.md)
- [Thứ tự và nhánh](assignments/README.md)

Đề gốc không sửa theo tiến độ. TH5 nhắc rules được cung cấp và màn hình Thông báo của Bài 4; người dùng chưa cung cấp hai tài nguyên này. Rules của module không được nhận là rules của giảng viên.

## Các phần có thể dùng lại

| API | Chức năng |
|---|---|
| `AppAuthForm` | Đăng nhập/đăng ký, validate tên/email/mật khẩu ≥6 ký tự/xác nhận; caller xử lý async, lỗi và điều hướng |
| `AppMessageBubble` | Văn bản/ảnh/vị trí, căn hai phía, sender, thời gian + tick ✓/✓✓ (`status`: sent/seen) trong bubble, đuôi bubble kiểu Telegram, cảm xúc, thu hồi, uploading/retry |
| `AppMessageComposer` | Draft qua props; chặn khoảng trắng/busy, callback ảnh/vị trí; compact = capsule nổi chứa nút tròn (ảnh, vị trí, gửi) + input trong suốt, dùng với `AppScreenLayout footerVariant="floating"`; caller chỉ xóa draft sau thành công |
| `AppInboxItem` | Avatar + chấm xanh online, preview, thời gian; chưa đọc = tiêu đề đậm, giờ màu primary, badge số dạng pill (99+); `typing` thay preview bằng dấu chấm động + "đang nhập…" |
| `AppTypingIndicator` | 3 chấm động kiểu Telegram (bubble hoặc bare); tĩnh khi bật reduce motion |
| `AppRecentContacts` | Dải người gần đây kiểu Messenger: avatar lớn, chấm online, badge chưa đọc, tên ngắn; caller truyền `items`/`onPress` |
| `AppChatHeaderTitle` | Avatar + tên + dòng trạng thái (chấm xanh Đang hoạt động / Ngoại tuyến / đang nhập…) cho header hội thoại |
| `AppImageViewer` | Modal toàn màn hình với ScreenWrapper/SafeArea, nút đóng |
| `createFirebaseClient` | Khởi tạo tường minh, Auth persistence AsyncStorage, tùy chọn emulator, dispose |
| `createAuthService` | Đăng ký/đăng nhập/đăng xuất, sửa hồ sơ, listener phiên + hồ sơ |
| `createPresenceService` | Kết nối theo session, onDisconnect trước online, lastSeen máy chủ |
| `createChatService` | Direct ID ổn định, group, fanout, phân trang, readStatus, typing, recall/reaction, notifications |
| `mediaService` | Camera/picker resize ≤1024px, quyền/lỗi/hủy; vị trí thiết bị thật |
| `createCloudinaryService` | Unsigned multipart upload, abort/timeout, trả URL HTTPS; không có API secret |
| `clipboardHelper` | Clipboard hệ điều hành thay helper RAM trước đây |
| `services/messaging` | Validate nội dung/ID, gộp lịch sử theo ID, preview theo loại và thu hồi |

UI chỉ nhận props/callback, không gọi Firebase. **Home → Storybook → Bộ giao diện hội thoại dùng chung** có demo UI cục bộ, không tự đăng nhập hoặc gửi tin thật. Các nhãn sản phẩm trong ví dụ showcase đã đổi sang Base App.

## Cấu hình riêng cho mỗi ứng dụng

```ts
import { createFirebaseClient, createAuthService, createChatService } from '@/services/firebase';

// Khởi tạo đúng một lần ở composition root của ứng dụng sử dụng module.
const client = createFirebaseClient({
  name: 'my-chat-app',
  config: {
    apiKey: 'FIREBASE_WEB_API_KEY', appId: 'FIREBASE_APP_ID',
    projectId: 'FIREBASE_PROJECT_ID', databaseURL: 'https://YOUR_DATABASE_URL',
  },
});
const auth = createAuthService(client);
const chat = createChatService(client);
```

Bật Email/Password và Realtime Database của project riêng. Dùng Firebase JS SDK, không dùng Expo hoặc native Firebase SDK. Base không tạo client trong module import/barrel chung và vẫn chạy khi chưa cấu hình cloud. Không đưa service-account key vào app. Repo không tự đọc `.env` qua Metro; truyền cấu hình rõ ràng ở composition root.

Firebase 13.3.0 có `getReactNativePersistence` ở runtime RN nhưng declaration chung bỏ export này. `src/types/firebase-auth.d.ts` bổ sung đúng chữ ký API công khai, không import private path hoặc dùng any/ts-ignore. Bộ SDK được tải theo lockfile.

Nếu chạy emulator: Android thường dùng host `10.0.2.2`, iOS simulator dùng `127.0.0.1`; truyền `emulator: { host, authPort: 9099, databasePort: 9000 }`. Bộ kiểm thử repo chỉ khởi động Database Emulator, không Auth Emulator. Bản nộp phải trỏ Firebase thật theo yêu cầu lớp.

## State và lifecycle

Import cloud hook qua đường dẫn riêng:

```ts
import { useFirebaseSession } from '@/hooks/useFirebaseSession';
import { useFirebaseNotifications } from '@/hooks/useFirebaseNotifications';
import { useConversationActivity } from '@/hooks/useConversationActivity';
```

Mount session hook một lần ở auth boundary, truyền client ổn định. UI chỉ mở luồng riêng tư khi `sessionStatus === 'authenticated'`; user cache không chứng minh xác thực. Session status/feed notifications ở `useAppStore`, không có store khác. Chỉ user/preferences persist; realtime status/feed không persist. Firebase Auth tự quản lý token, không lưu raw User/token vào store.

Notification hook bind đúng UID vào store và trả số chưa đọc; account change/unmount hủy listener và bỏ callback cũ. Mở notification: caller gọi `markNotificationsRead([id])` rồi điều hướng bằng `convId`. Đánh dấu tất cả bằng ID chưa đọc từ feed. Feed lớn cần phân trang/batch bổ sung.

Activity hook dùng focus **và** foreground, trả callback nhận text để báo đang gõ. Cleanup được xếp hàng khi chuyển chat nhanh. Typing tắt sau 3 giây, khi gửi thành công và khi đóng activity. Typing hiện theo UID: một tài khoản gõ cùng chat trên nhiều thiết bị có thể bị thiết bị khác tắt trạng thái. Presence/activeChats đã tách theo session.

`presence.start(onError)` trả async cleanup: await trước signOut/dispose. Hủy listener màn hình trước đăng xuất. `useAppStore.logout()` chỉ reset local, muốn đăng xuất Firebase phải gọi `auth.signOut()`.

Auth account và Database profile không có transaction chung. Nếu đăng ký Auth thành công nhưng ghi profile lỗi, API báo lỗi; caller cần cho phép `completeProfile()` cho tài khoản đang đăng nhập, không tạo lại account. Product screen chịu trách nhiệm luồng sửa lỗi.

## Schema và Security Rules

```text
users/{uid}:                       { name, avatarUrl? }
presence/{uid}:                    { connections: {sessionId: true}, lastSeen }
conversations/{convId}:            { type, name, members, memberIds, createdBy, createdAt }
messages/{convId}/{messageId}:     { senderId, type, text?|imageUrl?|lat?|lng?, createdAt, recalled, reactions? }
userChats/{uid}/{convId}:          { lastMessage: messageId, lastSenderId, updatedAt, unread }
readStatus/{convId}/{uid}:         server timestamp
typing/{convId}/{uid}:             true (xóa khi hết gõ)
activeChats/{convId}/{uid}/{sid}:  true
notifications/{uid}/{id}:          { type, convId, messageId?, fromUid, text, createdAt, read }
```

`memberIds` bổ sung để Rules kiểm chứng tối thiểu 2 người direct/3 người group vì RTDB Rules không có numChildren(). Mọi member phải có hồ sơ, có trong danh sách; mọi ID danh sách phải ở map quyền. Service loại trùng, giới hạn 50 người; UI đếm bằng map. Schema base giữ metadata/thành viên bất biến; quản trị nhóm nâng cao cần API/Rules riêng.

Home lưu ID tin cuối tại `lastMessage`, subscribe nội dung chuẩn qua `subscribeMessage()` và dùng `messagePreview()` với nhãn dịch. Thu hồi tự phản ánh lên Home, tránh ghi đè bản preview của tin mới đến. Đây là lựa chọn schema triển khai; cấu trúc trong đề là gợi ý.

Gửi tin dùng đúng một `update()` cho message, lastMessage/lastSenderId/updatedAt, `increment(1)` người nhận, clear typing và notification nếu người nhận không active. Tạo nhóm cũng ghi conversation, inbox thành viên và lời mời trong một update nguyên tử. Không đọc unread để cộng. Notification ID dựa vào message/group/reaction actor. Reaction ghi cảm xúc rồi transaction tạo notification nếu chưa có; lỗi bước thứ hai được báo cho caller, retry không reset read. Actor chỉ đọc được event riêng mình tạo, không đọc feed người nhận.

Rules mặc định từ chối, giới hạn theo thành viên, khóa nội dung sau tạo; chỉ sender thu hồi, chỉ UID sở hữu ghi typing/reaction/readStatus. Kiểm tra hồ sơ, tọa độ, HTTPS, loại tin; không cấp quyền ghi rộng ở messages cha. Dùng cùng schema module và chạy test khi thay đổi.

Caller chỉ `markRead()` khi chat focus/foreground và đã hiển thị dữ liệu; gọi lại khi có snapshot mới trong lúc vẫn mở để hội tụ về 0 khi nhận đồng thời. Snapshot activeChats có khoảng đua khi người nhận vừa mở/đóng chat. Chưa có backend đảm bảo thứ tự mọi tình huống mạng hoặc push khi app bị dừng. Firebase JS SDK không có outbox bền vững qua khởi động lại như native Database SDK; không nhận là gửi offline bền vững/retry idempotent mọi trường hợp.

## Media và native

```ts
import { mediaService, createCloudinaryService } from '@/services/media';
const image = await mediaService.pickImage('library'); // camera hoặc null khi hủy
const upload = createCloudinaryService({ cloudName: 'YOUR_CLOUD', unsignedPreset: 'YOUR_UNSIGNED_PRESET' });
if (image) {
  const imageUrl = await upload.uploadImage(image); // tùy chọn signal/timeoutMs
  await chat.sendMessage(convId, { type: 'image', imageUrl });
}
```

Preset phải bật unsigned và giới hạn ảnh tại Cloudinary Console. Chỉ gửi file + preset; không có signing secret. Resize trước upload, kiểm tra lại kích thước. Caller giữ local draft cho uploading/failed/retry; không lưu file URI/base64 vào Database. Chỉ retry upload khi chưa gửi tin; không tự lặp send khi trạng thái giao dịch chưa rõ.

Vị trí mới dùng native provider, không trả tọa độ giả. Helper `utils/location.ts` cũ còn giữ tương thích và không dùng để chứng minh GPS TH5/TH6. Android đã có camera/fine/coarse location; thư viện dùng Photo Picker URI, không xin quyền toàn bộ thư viện. Info.plist có mô tả quyền ảnh/camera/vị trí. Cần rebuild native sau cài dependencies; iOS cần pod install/build trên macOS.

## Kiểm tra

```bash
pnpm install --frozen-lockfile
npm run lint
npx tsc --noEmit
npm test -- --runInBand
npm run test:firebase
```

Test Rules dùng `demo-base-messaging`, localhost, Java 21+, lần đầu tải emulator; không đăng nhập hay deploy cloud. Integration nằm riêng với Jest. pnpm policy bỏ postinstall tự lấy config Firebase và protobuf; cho phép RE2 build phục vụ CLI.

## Đối chiếu yêu cầu còn lại trên nhánh bài

| Yêu cầu | Nền đã có | Cần làm cho bài |
|---|---|---|
| TH5 Auth | Form, service, session hook | Screen, auth navigation, lỗi dịch, profile repair, project thật |
| TH5 Danh bạ | Profile/presence listeners, row | Search screen, chọn người, ghép online |
| TH5 Chat | Service, bubble/composer, GPS | Screen, keyboard, tự cuộn, listener theo focus, gửi vị trí |
| TH5 Home | Feed userChats, unread, canonical preview | Resolve tên/avatar/tin cuối, list, markRead khi hiển thị |
| TH5 Thông báo | Inbox component | Tạo dữ liệu mẫu, đối chiếu mẫu Bài 4 chưa được cung cấp |
| TH6 Trạng thái | Activity/readStatus/presence | Header typing/lastSeen, trạng thái tin cuối và giờ xem |
| TH6 Tương tác | Recall/reaction API, bubble, clipboard | Menu nhấn giữ, chọn emoji, xử lý lỗi |
| TH6 Ảnh | Picker/resize/upload/viewer/loading-retry props | Source picker, draft/retry UI, Cloudinary thật |
| TH6 Nhóm | Group API, inbox, notification | Screen checkbox, header online, sender names |
| TH6 Thông báo | Feed, hook/store, read API | Tab/badge, mở chat, nút đọc tất cả |
| TH6 Phân trang | 20 tin + cursor thời gian/ID, loaded-range listener | Giữ vị trí scroll khi prepend, kiểm tra >40 tin |
| TH6 Rules/báo cáo | Rules + Emulator test | Đối chiếu schema cuối, ảnh Console/denied, báo cáo một trang |
| Phần C | Khả năng mở rộng | Chưa có quản trị nhóm/reply/profile screen/Notifee/search |
| Bộ nộp cả hai | Đề gốc, API và hướng dẫn | ZIP từng tag, ảnh thật và video nhiều thiết bị; chưa thực hiện |

## Kết quả xác minh cuối lượt

Ngày 16/11/2026: lint **0 errors/0 warnings**, TypeScript **0 errors**, Jest **12 suites / 81 tests đạt**; Database Emulator **13/13 tests đạt**. Có kiểm tra callback profile cũ sau đổi tài khoản, hydration không thay phiên đang xác thực, mở direct từ tài khoản thứ hai, tạo nhóm/inbox/lời mời nguyên tử và hai fanout đồng thời không mất unread.

Android `:app:assembleDebug -PreactNativeArchitectures=x86_64 --max-workers=2` đạt; APK tại `android/app/build/outputs/apk/debug/app-debug.apk`. Chỉ build, không cài lên thiết bị hoặc xóa dữ liệu người dùng. Có cảnh báo deprecation từ Gradle/native dependencies, không có lỗi build.

Smoke bundle `scripts/verify-messaging-entry.js` qua Metro Android đạt, xác nhận export `getReactNativePersistence` từ runtime React Native. Lệnh để chạy lại:

```bash
npx react-native bundle --platform android --dev false --entry-file scripts/verify-messaging-entry.js --bundle-output /tmp/base-messaging.android.jsbundle --assets-dest /tmp/base-messaging-assets --max-workers 2
```

Metro có một cảnh báo exports của ReactNativeFeatureFlags từ dependency virtualized-lists, đã fallback thành công; chưa sửa dependency ngoài phạm vi. Chưa kiểm chứng Firebase/Cloudinary project thật, camera/GPS trên thiết bị hoặc build iOS/macOS. Chưa có ảnh/video nộp bài; các giới hạn này không được coi là đã pass nhờ unit test hay APK build.

## Tài liệu API đã đối chiếu

- [Firebase Auth RN persistence](https://firebase.google.com/docs/reference/js/auth#getreactnativepersistence)
- [Firebase atomic update/increment](https://firebase.google.com/docs/database/web/read-and-write)
- [Firebase presence/onDisconnect](https://firebase.google.com/docs/database/web/offline-capabilities)
- [Firebase list queries](https://firebase.google.com/docs/database/web/lists-of-data)
- [Firebase Rules API](https://firebase.google.com/docs/reference/security/database)
- [Image Picker](https://github.com/react-native-image-picker/react-native-image-picker)
- [Native Geolocation](https://github.com/michalchudziak/react-native-geolocation)
- [Cloudinary unsigned upload](https://cloudinary.com/documentation/react_native_image_and_video_upload)


## Foundation follow-up (2026-11-16)

User.profileComplete reflects Database profile existence for repair flows. AppAuthForm/Composer support optional inputVariant to make controls clear on solid surfaces while preserving inherited defaults. Presence stop waits for pending setup and checks identity before cleanup writes; onDisconnect handles a connection already retired after offline logout. Rules integration now runs with firebase.test.json on Database 9001/Hub 4401/logging 4501 and demo-base-messaging-rules so live development emulators on 9000/9099 are unaffected.

Follow-up verification: lint zero errors/warnings, TypeScript clean, Jest 12 suites / 82 tests, isolated Database Emulator 13 tests pass. No product screens are part of this base commit.

### Messaging UI polish (2026-11-16)

Shared composer supports `compact` with accessible Lucide camera/location/send actions and a growing draft; `AppInput.multilineDensity="compact"` is opt-in, preserving ordinary textareas. Inbox rows accept `previewIcon`; location bubbles use vector icons and coordinates. Messaging labels contain text only; emoji remain for reactions. Storybook MessagingPreview demonstrates the compact composer on the inherited theme. Keep spacing/color rules in companion styles and preserve Theme Studio preferences.

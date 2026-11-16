# TH5 — tạo Firebase và chạy Android từng bước

## 1. Mở máy ảo cấu hình thấp đã có

Android Studio → Device Manager → chọn **Small Phone (20 9)** → ▶. AVD hiện có là `Small_Phone_20_9` (2 CPU, RAM 1024 MB). Hoặc chạy:

```bash
~/Android/Sdk/emulator/emulator -avd Small_Phone_20_9
```

Không dùng Wipe Data/Factory Reset. Cấu hình ghi nhận trước kiểm thử: physical density 320, override density 272, system font_scale 0.85; giữ nguyên các giá trị này.

App TH5 có applicationId **com.reactnative.practice05**, tên **Chat TH5**, cài song song với Base App. Không xóa hay ghi đè dữ liệu app cũ.

## 2. Tạo project Firebase

1. Mở [Firebase Console](https://console.firebase.google.com/), đăng nhập Google.
2. Chọn **Create a project** (có thể hiển thị “Get started with a Firebase project”).
3. Nhập tên, ví dụ `practice-chat`. Ghi lại Project ID do Firebase tạo.
4. Có thể tắt Google Analytics cho bài này. Hoàn tất tạo project và chọn Continue.

## 3. Bật đăng nhập Email/Password

1. Trong project, mở **Build → Authentication**.
2. Chọn **Get started** nếu lần đầu.
3. Mở tab **Sign-in method** → **Email/Password**.
4. Bật tùy chọn **Email/Password**, không cần bật Email link.
5. Chọn Save. Tài khoản thử sẽ được tạo qua màn hình Đăng ký của app, không dùng dữ liệu giả để thay cho đăng ký thật.

## 4. Tạo Realtime Database

1. Mở **Build → Realtime Database** → **Create Database**. Chọn đúng Realtime Database, không chọn Cloud Firestore.
2. Chọn khu vực phù hợp (ví dụ Singapore nếu được cung cấp). Giữ đúng URL theo khu vực đã chọn.
3. Chọn **Start in locked mode**, rồi Enable/Create.
4. Trong tab Data, sao chép URL hiển thị ở đầu cây dữ liệu. Ví dụ cấu trúc:

```text
https://YOUR_DATABASE_ID.asia-southeast1.firebasedatabase.app
```

Một số project dùng `https://YOUR_DATABASE_ID.firebaseio.com`. Không tự đoán hoặc tự sửa URL.

## 5. Đăng ký app Web để lấy cấu hình JS SDK

1. Bấm bánh răng cạnh Project Overview → **Project settings → General**.
2. Tại Your apps, bấm **Web `</>`**.
3. Đặt nickname, ví dụ `chat-th5`. Không cần chọn Firebase Hosting.
4. Chọn Register app. Ở phần SDK setup and configuration, xem đối tượng `firebaseConfig`.
5. Lấy `apiKey`, `appId`, `projectId`. Nếu chưa có `databaseURL` trong đối tượng, thêm URL đã lấy ở bước 4.

App React Native CLI dùng **Firebase JavaScript SDK** theo đề, nên cấu hình lấy từ app Web là phù hợp. Không cần google-services.json để dùng adapter JS SDK này.

## 6. Áp dụng Security Rules

1. Mở [database.rules.json](../database.rules.json) trong VS Code.
2. Sao chép toàn bộ nội dung JSON.
3. Mở Firebase Console → Realtime Database → tab **Rules**.
4. Thay nội dung editor bằng JSON vừa sao chép.
5. Chọn **Publish** và kiểm tra Console báo thành công.

Không chuyển `.read`/`.write` ở root thành true để xử lý lỗi. Rules này đi cùng schema của repo. Đề TH5 nhắc một bộ rules được giảng viên cung cấp nhưng hội thoại chưa có tệp đó; nếu nhận được cần đối chiếu trước khi nộp.

## 7. Nhập cấu hình vào app

Mở Chat TH5. Ở màn hình Kết nối ứng dụng, dán đối tượng:

```js
const firebaseConfig = {
  apiKey: "YOUR_WEB_API_KEY",
  appId: "YOUR_APP_ID",
  projectId: "YOUR_PROJECT_ID",
  databaseURL: "https://YOUR_DATABASE_URL"
};
```

Có thể dán cả cấu hình do Console tạo (các trường công khai khác sẽ được bỏ qua). Chọn **Kết nối Firebase**. Cấu hình được lưu trong store hiện có của app, không ghi vào Git. API key client không phải service-account key; không đưa file Admin SDK/private key vào repo hoặc ô cấu hình.

Trên hai thiết bị, nhập cùng cấu hình project. Nếu thay project, đăng xuất rồi chọn Thay đổi kết nối Firebase ở màn hình Đăng nhập.

## 8. Chạy app

```bash
pnpm install --frozen-lockfile
npm run android -- --device emulator-5554
```

Nếu CLI yêu cầu ID khác, xem `adb devices -l`. Launcher của base khởi động hoặc dùng lại Metro của đúng workspace. Bản TH5 đã thay applicationId; nếu dùng CLI run-android trực tiếp, thêm `--appId com.reactnative.practice05` để mở đúng app. Dùng cùng cờ với npm run android nếu launcher chưa tự nhận ID từ Gradle.

## 9. Kiểm tra hai tài khoản và dữ liệu thật

1. Máy A đăng ký người A: họ tên, email, mật khẩu ≥6 ký tự, xác nhận đúng.
2. Máy B đăng ký người B với email khác.
3. Máy A mở Danh bạ: thấy B, không thấy A. Máy B làm ngược lại.
4. Chọn B từ A, gửi tin văn bản. B nhận ngay.
5. B về Home hoặc Danh bạ; A gửi tiếp. Home B tăng unread; mở chat B thì về 0.
6. B tắt app/ngắt mạng; A quan sát online chuyển offline sau khi Firebase phát hiện mất kết nối. Không giả định onDisconnect chạy tức thì khi hệ điều hành kill process.
7. Trong chat, bấm Vị trí, cấp quyền và kiểm tra tọa độ nhận được. Emulator có thể cần đặt vị trí trong Extended Controls → Location; đây là vị trí mô phỏng thiết bị, không phải GPS thật ngoài đời.
8. Trong Console → Data, kiểm tra `users`, `presence`, `conversations`, `messages`, `userChats`.
9. Đăng xuất trong Cài đặt: về Đăng nhập, nút Back không mở lại dữ liệu riêng tư.

## 10. Kiểm thử cục bộ khi chưa có Firebase project

```bash
npx firebase emulators:start --only auth,database --project demo-base-messaging
```

Sau đó chọn **Dùng Firebase Emulator** trong bản debug. Android emulator truy cập máy phát triển qua `10.0.2.2`; các cổng là Auth 9099 và Database 9000. Đây là Firebase Emulator thực hiện Auth/Database thật tại máy phát triển, không phải dữ liệu UI giả. Dữ liệu emulator không thay cho ảnh Firebase Console hoặc video dùng project thật khi nộp.

## 11. Lỗi thường gặp

| Lỗi | Kiểm tra |
|---|---|
| invalid-credential | Email/mật khẩu, đang trỏ đúng project chưa |
| operation-not-allowed | Đã bật Email/Password và Save chưa |
| PERMISSION_DENIED | Đã Publish Rules đúng Database chưa, đã đăng nhập và có hồ sơ chưa |
| Tài khoản có nhưng chưa có danh bạ | Hoàn thiện hồ sơ trong app; Auth account và Database profile là hai thao tác riêng |
| Kết nối chờ quá lâu | databaseURL đúng khu vực, thiết bị có mạng, chế độ cloud/emulator có khớp không |
| Vị trí lỗi | Cấp quyền, bật vị trí Android, đặt location cho emulator |
| App cũ vẫn hiện | Mở đúng **Chat TH5** / package com.reactnative.practice05 |

Nguồn đối chiếu chính thức: [Firebase project/Web setup](https://firebase.google.com/docs/web/setup), [Email/Password](https://firebase.google.com/docs/auth/web/password-auth), [Realtime Database setup](https://firebase.google.com/docs/database/web/start).

# Chạy EveSense local: chạy riêng hoặc chạy tất cả

Cập nhật 03/11/2026. Các lệnh này là tiện ích riêng của **workspace chứa `app/`, `server/`, `package.json` và `scripts/`**, không cài package toàn cục và không sửa launcher Android của mobile base.

## Một lệnh nên dùng hằng ngày

Mở terminal ở `/home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform` rồi chạy:

```bash
npm run dev
```

Lệnh này mở **Gateway Node/NestJS ở cổng 4000**, chờ health check đúng EveSense, dùng Android đang online hoặc mở AVD đầu tiên, rồi chạy **Metro 8081 + build/cài/mở app Android**. Giữ terminal này mở trong khi phát triển. JS/TS của app dùng Fast Refresh; Gateway chạy chế độ watch.

Nếu terminal đang ở nơi khác, vẫn chỉ cần một lệnh:

```bash
npm --prefix /home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform run dev
```

AVD được phát hiện trên máy khi kiểm tra: `Small_Phone_20_9`. Launcher đọc SDK từ `ANDROID_HOME`, `ANDROID_SDK_ROOT` hoặc `app/android/local.properties`; không hardcode đường dẫn tài khoản vào mã nguồn.

## Chọn chạy đơn hoặc chạy tất

| Lệnh tại workspace | Thành phần được mở |
| --- | --- |
| `npm run dev` hoặc `npm run dev:all` | Android + Metro + Gateway Node, không cần Docker |
| `npm run dev:app` | Android + Metro; phù hợp Edge Offline hoặc gọi Make trực tiếp |
| `npm run dev:server` | Gateway Node/NestJS có watch, Admin Dashboard và Swagger |
| `npm run dev:metro` | Chỉ Metro; không build app, không mở máy ảo |
| `npm run dev:docker` | Android + Metro + Gateway Docker + n8n |
| `npm run dev:services` | Chỉ Gateway Docker + n8n |
| `npm run dev:doctor` | Kiểm tra Java, dependencies, ADB, AVD, Docker và Compose |
| `npm run dev:services:stop` | Dừng stack Docker mang project name `evesense-local`, giữ volumes |
| `npm run dev:test` | Kiểm thử launcher workspace |

**“Tất cả” ở chế độ Docker** là stack có trong repo: mobile, Metro, Gateway và n8n. Make.com, Gemini, Google Sheets/Calendar/Drive và Slack là dịch vụ bên ngoài; launcher không tạo tài khoản, tự bật scenario hay gửi dữ liệu đến đó.

## Chuẩn bị một lần

Cần Node >= 22.11, JDK 17, Android SDK phù hợp với project và một AVD hoặc điện thoại bật USB debugging. Không phải cài lại các công cụ này mỗi lần chạy.

Nếu đã có `app/node_modules` và `server/node_modules`, bỏ qua bước cài dependencies. Nếu clone mới:

```bash
cd app && pnpm install
```

```bash
cd server && npm install
```

Hai lệnh trên chạy từ workspace trong hai lượt riêng. Có thể thay bằng `pnpm --dir app install` và `npm --prefix server install` để terminal luôn ở workspace. Root không cần `npm install` vì launcher chỉ dùng Node built-ins.

Muốn dùng `dev:docker`/`dev:services`, Docker daemon phải chạy và tài khoản hiện tại có quyền sử dụng Docker; lần đầu có thể cần tải image và build Gateway. `dev:app`, `dev:server` và `dev:metro` không cần Docker. `dev:doctor` kiểm tra tất cả nên vẫn báo Docker chưa đạt nếu bạn chỉ phát triển app; không đồng nghĩa app không chạy được.

Trên macOS, các lệnh cũ `npm run app:ios` hoặc `cd app && npm run ios` vẫn dùng được sau khi chuẩn bị Xcode/CocoaPods. Launcher “chạy tất” hiện dành cho Android, không tự chạy iOS trên Ubuntu.

## Cấu hình riêng của máy

Đã tạo `.env.local` riêng cho máy hiện tại với cổng 4000/5678/8081 và AVD `Small_Phone_20_9` (nếu đã có file thì giữ nguyên). Khi chuyển sang máy khác, tùy chọn sao chép `.env.local.example` thành `.env.local` ở **workspace root**, chỉ khi chưa có file cấu hình cá nhân. `.env.local` được bỏ qua trong Git; không lưu secret vào file mẫu.

```dotenv
GATEWAY_PORT=4000
N8N_PORT=5678
RCT_METRO_PORT=8081
EVESENSE_AVD=Small_Phone_20_9
```

Biến môi trường đang có ưu tiên hơn `.env.local`; cờ dòng lệnh ưu tiên hơn các giá trị đó. Khi không đặt cổng ở hai nơi này, launcher cũng đọc giá trị cổng trong `server/deploy/.env` nếu file tồn tại. Credentials có thể đặt trong `.env.local`; launcher không in giá trị các khóa.

Một vài biến thể vẫn là một lệnh:

```bash
npm run dev -- --avd Small_Phone_20_9
npm run dev:app -- --no-emulator
npm run dev -- --gateway-port 4100 --port 8082
npm run dev:docker -- --n8n-port 5680
```

`--avd` chỉ chọn máy ảo khi chưa có Android online. `--no-emulator` yêu cầu thiết bị đang online, không tự mở AVD. Khi nhiều thiết bị cùng online, dùng `npm run dev:app -- --device <tên-thiết-bị>` theo React Native CLI. Các cờ Android còn lại như `--mode`, `--extra-params`, `--port` được chuyển tiếp cho launcher gốc.

## Địa chỉ local và cấu hình trong app

| Dịch vụ | Địa chỉ mặc định |
| --- | --- |
| Admin Dashboard | `http://localhost:4000` |
| Swagger | `http://localhost:4000/api/docs` |
| Health check | `http://localhost:4000/health` |
| n8n khi chạy chế độ Docker | `http://localhost:5678` |
| Metro | `http://127.0.0.1:8081/status` |

Ở `dev`/`dev:docker`, launcher tạo `adb reverse` cho cổng Gateway trên các Android đang online. Trong app → Cài đặt → thêm kết nối Gateway:

```text
http://127.0.0.1:4000/v1/tasks/dispatch
```

Android Emulator cũng có thể dùng `http://10.0.2.2:4000/v1/tasks/dispatch`. Điện thoại thật không dùng `10.0.2.2`; dùng địa chỉ qua `adb reverse` khi cắm USB, hoặc địa chỉ LAN của máy tính khi kết nối Wi-Fi. Nếu đổi cổng, sửa URL tương ứng.

Cấu hình kết nối app là thao tác ban đầu riêng; launcher không ghi đè Zustand hoặc tự thay webhook người dùng đã lưu. Edge Local không gọi Gateway; chuyển Hybrid/Cloud khi muốn kiểm tra đường gửi mạng. Kết nối Gateway bật E2EE cần khóa trùng với cấu hình server. Node development giữ cơ chế development hiện có; Docker production giữ quy tắc xác thực của server. Không dùng các cấu hình development làm triển khai production.

n8n lần đầu cần tạo tài khoản, import workflow và bật workflow theo ý bạn. Gateway chạy không đồng nghĩa các workflow downstream đã hoạt động.

## Dừng, mở lại và giữ dữ liệu

- Nhấn **Ctrl+C trong terminal đã chạy lệnh**. Launcher dừng Gateway, emulator, Metro hoặc container do phiên đó mở.
- Android launcher gốc tự dọn Metro/CLI do nó sở hữu. Gateway/Metro/container/emulator đã chạy trước phiên được dùng lại và không bị dừng bởi Ctrl+C của phiên mới.
- Dịch vụ đã có sẵn có thể ghi log tại terminal cũ. Không chiếm hoặc giết tiến trình khác khi cổng bị dùng sai project.
- Chế độ Docker dùng project `evesense-local`. Các container mang tên cố định từ Compose cũ có thể xung đột nếu bạn đang chạy stack ở project khác; kiểm tra `docker ps` và chọn một cách chạy, không dùng hai stack Gateway cùng cổng.
- Ctrl+C không xóa Docker volume, app đã cài hoặc dữ liệu người dùng. Muốn dừng stack local từ terminal khác dùng `npm run dev:services:stop`; lệnh này dừng cả stack local đã chọn, không xóa volume.

## Xử lý nhanh

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| `ADB ... Operation not permitted` trong phiên agent | Quyền sandbox; cần phiên công cụ được cấp quyền, hoặc chạy lệnh trực tiếp trong terminal máy bạn |
| Android `unauthorized` | Mở khóa điện thoại và chấp nhận hộp thoại USB debugging |
| Không có AVD | Tạo AVD trong Android Studio, kiểm tra `emulator -list-avds` |
| Metro đúng cổng nhưng khác project | Dùng cổng khác qua `--port 8082`, không dừng server của project khác |
| Docker permission denied | Kiểm tra Docker daemon/quyền truy cập Docker của tài khoản; app/Node Gateway vẫn có thể chạy không dùng Docker |
| Cổng 4000 bị dùng bởi dịch vụ khác | Dùng `--gateway-port 4100` và cập nhật URL trong app |
| App không có JS bundle | Giữ Metro chạy; kiểm tra `/status`, ADB và Fast Refresh trước khi rebuild |
| Dashboard Node bị 404 | Chạy launcher mới; Nest CLI đã được cấu hình copy/watch `src/public` vào `dist/public` |

## Trạng thái kiểm chứng trong phiên Codex

- Kiểm tra cú pháp launcher và 10 test hành vi (cổng/arguments, tái sử dụng dịch vụ, chặn cổng sai, chờ health, thoát lỗi, dọn tiến trình sở hữu, giữ container cũ).
- Hai file Docker Compose parse hợp lệ; sửa build context từ `../server` sai sang `..`, trỏ đúng repo `server`.
- App: lint 0 lỗi/cảnh báo, TypeScript 0 lỗi, Jest 15/15 suites — 134/134 tests PASS. Gateway build và test PASS; đã xác nhận `dist/public/index.html` được copy.
- **Cập nhật lượt rà UI tiếp theo:** `npm run dev:app` đã build/cài/mở app thành công trên emulator-5554, tái sử dụng Metro 8081 đúng workspace. Đã rà giao diện bằng ảnh thực tế. Gateway/Docker chưa được xác minh runtime ở lượt này; lỗi sandbox/token trước đó là lịch sử và không còn áp dụng cho lần mở app đã thành công.

## Giữ cấu hình Make và kích thước đã chọn

Make URL, font/control/header là dữ liệu trong package Android của từng AVD; `.env.local` chỉ cấu hình launcher. Giữ nguyên AVD và package khi chạy lại; tránh Wipe Data, clear data hoặc uninstall để sửa lỗi build. Trước khi rà giao diện, ghi lại các tùy chọn trong app cùng font/density Android. Trường hợp cấu hình cũ bị mất đã được điều tra và khôi phục tại [LOCAL_DATA_RECOVERY_2026-11-03.md](eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md); nguyên nhân ban đầu chưa được xác định.


## Native camera trên máy ảo — 04/11/2026

Launcher workspace `npm run dev:app`/`npm run dev` khi tự boot AVD sẽ truyền `-camera-back emulated -camera-front emulated -no-snapshot-load -no-snapshot-save`. Không dùng webcam host và không wipe userdata. AVD Small_Phone_20_9 cũ cấu hình cả hai camera=none khiến chính app Camera Android crash; bật camera mô phỏng là điều kiện kiểm thử chụp ảnh. Thiết bị đang online vẫn được dùng lại; muốn áp dụng flag mới thì đóng AVD đó rồi chạy lại lệnh. Cỡ chữ/density và dữ liệu app nằm trong userdata, không bị reset khi cold boot.

Ghi âm cần cấp Microphone khi bấm; chuyển lời nói thành chữ còn cần RecognitionService và model ngôn ngữ. Ở Edge, thiếu model cài sẵn sẽ báo rõ, không tự tải model. Không coi camera/speech trên máy ảo là thiết bị thật nếu AVD đã tắt phần cứng đó.

### Nếu Metro chạy nhưng app vẫn báo Unable to load script

Đã gặp trên AVD37.2: RN mặc định tìm `10.0.2.2:8081` nhưng địa chỉ này không kết nối được, trong khi host Metro trả bundleHTTP200. Đặt một lần trong React Native Dev Menu (Ctrl+M hoặc `adb shell input keyevent 82`) → Settings → Debug server host & port for device → `localhost:8081`, rồi khởi động lại app để xóa host đã cache. Chạy `adb reverse tcp:8081 tcp:8081`. Đây là cấu hình debug riêng của app, không phải Make webhook; được giữ khi install-r và cold boot. Với cổng Metro khác, cập nhật cổng tương ứng. Sau bước thiết lập này, tiếp tục dùng lệnh workspace `npm run dev:app` hoặc `npm run dev`.

### Micro laptop cho AVD

`EVESENSE_HOST_AUDIO=1` trong workspace `.env.local` cho phép launcher truyền `-allow-host-audio` khi tự boot emulator; mặc định0 và không dùng webcam host. Với máy ảo đang chạy, `adb -s emulator-5554 emu avd hostmicon` bật input, `hostmicoff` tắt. Người dùng đã duyệt bật trên máy local này. Không upload/commit bản ghi thật hoặc .env.local. Có file M4A không đồng nghĩa đã thu được lời nói nếu input host đang tắt; STT còn phụ thuộc engine/model ngôn ngữ.

Dev launcher tự thêm `--active-arch-only` khi bạn không chỉ định kiến trúc hoặc APK có sẵn. Vì vậy `npm run dev`/`npm run dev:app` mặc định chỉ build ABI cần cho thiết bị đang online; build release vẫn theo cấu hình Android gốc. Khi chỉ cần mở lại APK native đã build, có thể chạy một lệnh: `npm run dev:app -- --binary-path android/app/build/outputs/apk/debug/app-debug.apk`. Cần build lại nếu đổi dependency/native.

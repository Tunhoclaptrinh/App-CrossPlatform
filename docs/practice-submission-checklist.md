# Checklist nộp TH5 và TH6

Đối chiếu với [TH5 nguyên văn](assignments/practice-05-original.md) và [TH6 nguyên văn](assignments/practice-06-original.md). Hạn ghi trong đề: **TH6 17:00, TH5 17:15 ngày 16/11/2026**. Nếu nộp lần lượt TH5 rồi TH6, cần hoàn tất cả hai trước 17:00.

## Thiết bị

Ưu tiên một AVD nhẹ + điện thoại Android cắm USB, mỗi máy dùng một tài khoản riêng trên cùng Firebase project. Một thiết bị không đủ video TH5. TH6 cho phép hai máy và đổi tài khoản để chứng minh ba thành viên; không cần mở ba máy ảo.

Điện thoại: bật Tùy chọn nhà phát triển → Gỡ lỗi USB → cắm cáp truyền dữ liệu → chấp nhận khóa RSA. `adb devices -l` phải hiện `device`. APK standalone dùng Internet của điện thoại, không phụ thuộc Metro. Khi cài bản mới, dùng `adb -s SERIAL install -r build/submissions/TH5-arm64-x86_64.apk`; không clear data hoặc gỡ app để cập nhật.

## TH5

- [ ] Source ZIP, không có node_modules, android/build, ios/Pods; README cấu hình và database.rules.json.
- [ ] Ảnh màn hình Đăng ký, đủ bốn trường.
- [ ] Ảnh Home có badge chưa đọc.
- [ ] Ảnh Danh bạ hiển thị người khác đang online, không có bản thân.
- [ ] Ảnh Chat có tin thường hai chiều, thời gian và tin vị trí.
- [ ] Ảnh **Firebase Console → Realtime Database → Data**, mở nhánh messages của cuộc trò chuyện vừa thử.
- [ ] Video **1–2 phút**, nhìn thấy hai máy thật hoặc máy ảo chat realtime.

Kịch bản quay: (1) hai tài khoản đăng nhập, mở Danh bạ để thấy online; (2) A gửi B, B trả lời, tin hiện ngay; (3) B về Home, A gửi thêm, badge B tăng; (4) B mở chat, về Home để thấy badge hết; (5) gửi vị trí sau cấp quyền; (6) có thể kết thúc bằng đăng xuất về Login. Vị trí AVD là tọa độ mô phỏng của AVD, không phải GPS thật của người dùng.

`npm run package:th5` xuất source từ commit TH5 sạch. Cấu hình thật, tài khoản thử và hướng dẫn cá nhân trong **docs/local/** được Git ignore và không đi vào ZIP. File cấu hình mẫu dùng placeholder được giữ trong tài liệu công khai. Chỉ đánh dấu nộp xong khi đã có đủ ảnh/video, không dùng kết quả client SDK thay video hai thiết bị.

## TH6 — bộ nộp riêng, kế thừa TH5

- [ ] Nhánh riêng tạo từ commit TH5 đã chốt; giữ được bản TH5 để nộp độc lập.
- [ ] Source, database.rules.json, README hướng dẫn Firebase và Cloudinary unsigned preset; không có API secret.
- [ ] Ảnh Chat đang soạn tin và Đã xem (kèm giờ xem).
- [ ] Ảnh tin thu hồi và cảm xúc.
- [ ] Ảnh tin ảnh; kiểm tra loading/lỗi/Thử lại và xem ảnh toàn màn hình.
- [ ] Ảnh Tạo nhóm với tên và chọn ít nhất hai người ngoài bản thân.
- [ ] Ảnh chat nhóm có tên người gửi.
- [ ] Ảnh Thông báo dữ liệu thật và badge chưa đọc.
- [ ] Ảnh Firebase Console Data mở conversations và userChats; ảnh tab Rules.
- [ ] Video **2–3 phút**: nhóm realtime, typing/seen, thu hồi, ảnh, unread và badge thông báo tăng/giảm. Ba máy hoặc hai máy đổi tài khoản.
- [ ] Báo cáo một trang: giải thích quyền thành viên, sender-only recall, owner-only typing/reaction, multi-path update/increment; kèm ảnh PERMISSION_DENIED hoặc Rules Playground từ chối thao tác không được phép.
- [ ] Kiểm tra trang đầu 20 tin, kéo thêm 20 không nhảy; cleanup listener, onDisconnect, tắt typing sau ba giây/gửi/rời màn hình.

Nâng cao trong phần C là điểm cộng; không đánh dấu hoàn thành chỉ vì base đã có service. Cần kiểm chứng từng luồng màn hình TH6 thực tế.

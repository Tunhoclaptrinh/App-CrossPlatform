# Bản lưu nguyên văn thông báo TH6

> Nguồn: nội dung người dùng cung cấp trong hội thoại ngày 16/11/2026. Phần bên dưới là đề gốc, không phải mô tả tính năng đã triển khai.

---

Bài tập mới: BÀI THỰC HÀNH 6: CHAT NHÓM, GỬI ẢNH, TRẠNG THÁI ĐÃ XEM VÀ THÔNG BÁO (RIPT1412-20261-01) - hạn nộp đến 17:00 16/11/2026

Trần Quang Đại

16/11/2026 13:27

  

Bài tập mới: **BÀI THỰC HÀNH 6: CHAT NHÓM, GỬI ẢNH, TRẠNG THÁI ĐÃ XEM VÀ THÔNG BÁO (RIPT1412-20261-01)**

Yêu cầu: Phát triển tiếp ứng dụng chat của Bài thực hành 5 (React Native CLI + Firebase). Bổ sung các tính năng thường có ở ứng dụng nhắn tin thực tế: chat nhóm, gửi ảnh, trạng thái "đang soạn tin" và "đã xem", thu hồi tin nhắn. Màn hình Thông báo chuyển từ dữ liệu mẫu sang dữ liệu thật.

PHẦN A – BẮT BUỘC (8 điểm)

1\. Trạng thái trong cuộc trò chuyện (1,5đ)  
• Khi người kia đang gõ, thanh tiêu đề hiển thị "đang soạn tin…". Trạng thái tự tắt sau 3 giây không gõ, khi gửi tin hoặc khi rời màn hình.  
• Tin cuối cùng của mình hiển thị "Đã gửi" hoặc "Đã xem" (kèm thời gian xem), cập nhật theo thời gian thực.  
• Khi người kia offline, tiêu đề hiển thị "Hoạt động X phút trước" thay vì chỉ ghi "offline".  
• Dùng onDisconnect() để trạng thái đang gõ và online không bị kẹt khi app bị tắt đột ngột.

2\. Thu hồi và tương tác với tin nhắn (1,5đ)  
• Nhấn giữ một tin để mở menu gồm: Sao chép, Thu hồi (chỉ với tin của mình) và thả cảm xúc (👍 ❤️ 😂 😮 😢).  
• Tin đã thu hồi hiển thị "Tin nhắn đã được thu hồi" ở mọi máy. Không xóa node mà đánh dấu recalled: true.  
• Nếu tin cuối của cuộc trò chuyện bị thu hồi, dòng tin cuối ở màn hình Home cũng phải cập nhật theo.  
• Cảm xúc hiển thị dưới bong bóng tin, kèm số lượng nếu nhiều người cùng thả.

3\. Gửi ảnh (2đ)  
• Thêm nút 📷 với hai lựa chọn: chụp ảnh hoặc chọn từ thư viện (dùng react-native-image-picker). Xin quyền camera; nếu bị từ chối thì hiển thị thông báo.  
• Thu nhỏ ảnh (cạnh dài ≤ 1024px) trước khi tải lên, rồi tải lên Cloudinary bằng unsigned upload preset. Chỉ lưu URL ảnh vào Realtime Database.  
• Trong lúc tải lên, hiển thị bong bóng tạm có vòng loading. Nếu tải lên lỗi thì có nút "Thử lại".  
• Nhấn vào ảnh để xem toàn màn hình.  
• Ở màn hình Home, tin cuối là ảnh thì hiển thị "📷 Hình ảnh", tin cuối là vị trí thì hiển thị "📍 Vị trí".

4\. Chat nhóm (2đ)  
• Thêm màn hình Tạo nhóm gồm ô tên nhóm và danh sách chọn thành viên từ Danh bạ (có checkbox, tối thiểu 2 người ngoài bản thân).  
• Trong nhóm, tin của người khác hiển thị tên người gửi phía trên bong bóng. Tiêu đề hiển thị tên nhóm và số thành viên đang online.  
• Màn hình Home hiển thị cả cuộc trò chuyện 1-1 và nhóm, sắp xếp theo tin mới nhất. Mỗi thành viên có số tin chưa đọc riêng.  
• Nhóm hỗ trợ đầy đủ tin thường, tin vị trí và tin ảnh.

5\. Màn hình Thông báo dùng dữ liệu thật (1đ)  
• Ghi một thông báo vào notifications/{uid} trong các trường hợp sau:  
  – có tin mới mà người dùng không ở trong cuộc trò chuyện đó;  
  – được thêm vào nhóm;  
  – có người thả cảm xúc vào tin của mình.  
• Tab Thông báo có badge hiển thị số thông báo chưa đọc. Nhấn vào thông báo thì mở đúng cuộc trò chuyện và đánh dấu đã đọc.  
• Có nút "Đánh dấu tất cả đã đọc".

PHẦN B – YÊU CẦU KỸ THUẬT (bắt buộc, tính vào điểm các phần trên)  
• Ghi tin nhắn, lastMessage và số chưa đọc của các thành viên trong MỘT lệnh update() nhiều đường dẫn (multi-path update). Tăng số chưa đọc bằng increment(1), không đọc giá trị cũ rồi cộng thêm.  
• Tự viết luật bảo mật (Security Rules) cho dữ liệu mới, đảm bảo:  
  – Chỉ thành viên mới đọc và ghi được tin nhắn của cuộc trò chuyện.  
  – Chỉ người gửi mới được thu hồi tin của mình.  
  – Mỗi người chỉ ghi được trạng thái đang gõ và cảm xúc của chính mình.  
• Tải tin nhắn theo trang: lần đầu lấy 20 tin mới nhất (limitToLast(20)). Kéo lên đầu danh sách thì tải thêm 20 tin cũ hơn mà danh sách không bị nhảy.  
• Gom code Firebase và Cloudinary vào thư mục src/services/ (ví dụ chatService.js, groupService.js, uploadService.js, notificationService.js).  
• Hủy mọi listener trong cleanup của useEffect.  
• Không đưa API secret của Cloudinary vào mã nguồn (chỉ dùng unsigned preset).

Cấu trúc dữ liệu gợi ý:  
conversations/{convId}:      { type: "direct" | "group", name, members: {uid: true}, createdBy, createdAt }  
messages/{convId}/{msgId}:   { senderId, type: "text" | "image" | "location", text, imageUrl, lat, lng,  
                               createdAt, recalled, reactions: {uid: "❤️"} }  
userChats/{uid}/{convId}:    { lastMessage, lastSenderId, updatedAt, unread }  
readStatus/{convId}/{uid}:   thời điểm đọc cuối  
typing/{convId}/{uid}:       true  
notifications/{uid}/{id}:    { type, convId, fromUid, text, createdAt, read }

PHẦN C – NÂNG CAO (cộng tối đa 2 điểm)  
• Quản trị nhóm: đổi tên nhóm, thêm hoặc xóa thành viên, rời nhóm (hiển thị tin hệ thống "A đã rời nhóm").  
• Trả lời một tin cụ thể (reply/quote); nhấn vào phần trích dẫn thì cuộn tới tin gốc.  
• Hồ sơ cá nhân: đổi họ tên và ảnh đại diện; ảnh mới cập nhật ở Danh bạ, Home và Chat.  
• Hiện thông báo cục bộ bằng @notifee/react-native khi app chạy nền.  
• Tìm kiếm nội dung tin nhắn trong một cuộc trò chuyện.

SẢN PHẨM CẦN NỘP  
1\. Mã nguồn dự án (không kèm node\_modules, android/build, ios/Pods), kèm:  
   – file database.rules.json;  
   – file README.md hướng dẫn cấu hình Firebase và Cloudinary.  
2\. Ảnh chụp các màn hình:  
   – Chat có "đang soạn tin…" và "Đã xem";  
   – tin đã thu hồi và tin có cảm xúc;  
   – tin ảnh;  
   – màn hình Tạo nhóm;  
   – chat nhóm có tên người gửi;  
   – màn hình Thông báo có badge.  
3\. Ảnh chụp Firebase Console: tab Data (nhánh conversations, userChats) và tab Rules.  
4\. Video 2–3 phút quay 3 thiết bị hoặc máy ảo (hoặc 2 máy và đổi tài khoản), thể hiện được:  
   – chat nhóm hiện tin ngay lập tức;  
   – trạng thái "đang soạn tin" và "Đã xem";  
   – thu hồi tin;  
   – gửi ảnh;  
   – số tin chưa đọc và badge Thông báo tăng hoặc giảm đúng.  
5\. Báo cáo ngắn (1 trang): giải thích các luật bảo mật đã viết và chứng minh bằng một thao tác bị từ chối (ảnh chụp lỗi PERMISSION\_DENIED hoặc kết quả Rules Playground).

Tệp đính kèm:

Thời hạn nộp bài đến: **17:00 16/11/2026**

Xem chi tiết

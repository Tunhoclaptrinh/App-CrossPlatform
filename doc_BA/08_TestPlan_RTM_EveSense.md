**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**KẾ HOẠCH KIỂM THỬ VÀ MA TRẬN TRUY VẾT**

Phạm vi, môi trường, kịch bản nghiệm thu. **Các kịch bản UAT chưa được chạy chính thức.**

| Mã tài liệu | ES-AUTO-TP-01 |
| --- | --- |
| Phiên bản | 1.0 |
| Ngày phát hành | 10/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

## 1. Phạm vi và mức kiểm thử

| Mức | Công cụ | Kết quả gần nhất (10/12/2026, máy phát triển) |
| :-- | :-- | :-- |
| Tĩnh | `npm run lint`, `npx tsc --noEmit` (trong `app/`) | Sạch |
| Tự động app | `npm test` (Jest) | 455/455 đạt, 46 bộ |
| Tự động Gateway | `npm test` (trong `server/`) | 27/27 đạt (mã Gateway chưa commit) |
| UAT thủ công | Android | Mới xem giao diện trên emulator; chưa chạy bộ UAT, chưa máy thật |

Ngoài phạm vi: iOS, tải lớn, kiểm thử xâm nhập độc lập.

Máy bận (đang chạy emulator) có thể làm vài test Jest quá giờ; chạy `npm test -- --maxWorkers=2`.

## 2. Môi trường
Emulator Android 720×1600 và ít nhất **một máy thật**; Gateway chạy cục bộ; một webhook thử (có thể trả HITL, 429, 500); chế độ máy bay.

## 3. Ma trận truy vết

Mã BR, FR, UC theo [BRD](02_BRD_EveSense.md), [FRS](04_FRS_EveSense.md), [Use case](05_UseCase_UserStory_EveSense.md).

| BR | FR | UC | Test tự động (`app/__tests__`) | UAT |
| :-- | :-- | :-- | :-- | :-- |
| BR-01 | FR-01, 02 | UC-01 | evesense-store, evesense-navigation | UAT-01 |
| BR-02, 04 | FR-03, 04, 06 | UC-02 | evesense-connections | UAT-05 |
| BR-03 | FR-05 | UC-03 | pairing-media | UAT-06 |
| BR-05, 26 | FR-08 – 10, 37, 38, 41 | UC-04 | capture-chat, native-media, recording-session, hands-free | UAT-02, 03, 04, 19 |
| BR-06, 07 | FR-07, 11, 36, 39 | UC-04 | capture-chat | UAT-01, 04, 20 |
| BR-08 | FR-12, 13, 43 | UC-05 | evesense-gestures, widget-actions | UAT-13 |
| BR-09, 10 | FR-14 – 16 | UC-06 | queue-sync | UAT-07, 08 |
| BR-11 | FR-17, 18 | UC-07 | dispatch-history | UAT-07, 08 |
| BR-12 | FR-19 | UC-14 | tri-modal-router | UAT-11 |
| BR-13 | FR-20 | UC-04 | dispatch-history | UAT-09 |
| BR-14 | FR-21 | UC-08 | hitl | UAT-10 |
| BR-15, 16 | FR-22, 23 | UC-09 | – | Chưa có kịch bản |
| BR-17 – 19 | FR-24 – 26 | UC-02, 04 | security, connection-policy | UAT-05, 16 |
| BR-20 | FR-27 | UC-10 | configuration-backup | UAT-15 |
| BR-21 – 23 | FR-28 – 33 | UC-11, 12 | evesense-gateway; `server/test/server.test.js` | UAT-14, 23, 24 |
| BR-24, 25 | FR-34, 35 | UC-13 | – | Chức năng chưa làm |
| BR-27 | FR-40 | UC-04 | capture-chat | UAT-21, 22 |
| BR-28 | FR-42 | UC-04 | evidence-archive, archive-dispatch | UAT-12 |

UAT-17 (xóa dữ liệu) và UAT-18 (giao diện) kiểm yêu cầu phi chức năng.

## 4. Kịch bản UAT

P1 = bắt buộc đạt trước bàn giao.

| ID | Mức | Bước chính | Kết quả mong đợi | Kết quả / người chạy |
| :-- | :-- | :-- | :-- | :-- |
| UAT-01 | P1 | Mẫu → chọn Hóa đơn → đặt tên → lưu → ghim → đóng app, mở lại | Tác vụ còn, đúng thứ tự | |
| UAT-02 | P1 | Chụp ảnh, cắt, che một vùng, Quét chữ | Ảnh dùng bản đã sửa; chữ vào ô nhập | |
| UAT-03 | P1 | Giữ mic ghi âm; chạm mic nói thành chữ; đính kèm PDF > 2 MB | Ghi âm thành tệp; chữ đúng ngôn ngữ; tệp quá lớn bị từ chối | |
| UAT-04 | P1 | Nhập dở rồi đóng; mở lại; bỏ nháp | Nháp còn; bỏ phải xác nhận | |
| UAT-05 | P1 | Thêm kết nối webhook, Gửi thử, gửi một bản ghi | Đèn xanh; đích nhận đúng `eventId`, chữ ký đúng | |
| UAT-06 | P1 | Quét QR hợp lệ; quét QR hết hạn; QR bất kỳ | Hợp lệ: nối được; còn lại báo lỗi, không lưu | |
| UAT-07 | P1 | Bật máy bay, gửi 3 bản ghi, tắt máy bay, mở app | Cả 3 tới đích, mỗi `eventId` một lần | |
| UAT-08 | P1 | Gửi khi đích trả 500 rồi 400; tắt hẳn app giữa chừng | 500 tự thử lại; 400 giữ lại gửi tay; không mất | |
| UAT-09 | P1 | Đích trả `REVIEW_REQUIRED`, `ERROR`, `eventId` sai | App không báo thành công | |
| UAT-10 | P2 | Đích trả `confirm`; chọn; để quá 15 s | Callback có ký; quá giờ vào "Chờ xác nhận" | |
| UAT-11 | P1 | Chế độ Trên thiết bị, gửi bản ghi | Không có request mạng; nằm ở "Trên máy" | |
| UAT-12 | P2 | Bật lưu hồ sơ (máy), tạo, xem, chia sẻ, xóa | Đúng nội dung; xóa sạch | |
| UAT-13 | P2 | Lắc, chạm đôi, widget, rảnh tay | Đúng hành động; rảnh tay không tự gửi | |
| UAT-14 | P1 | Tạo mã mời → ghép → gửi mã hóa → thu hồi → gửi lại | Gửi được; sau thu hồi bị 401 | |
| UAT-15 | P2 | Sao lưu, xóa dữ liệu app, khôi phục; thử sai mật khẩu | Cấu hình trở lại; sai mật khẩu không đổi gì | |
| UAT-16 | P1 | Nhập `http://` công cộng; `http://` LAN | Công cộng bị chặn; LAN hỏi xác nhận | |
| UAT-17 | P2 | Xóa lần lượt hàng đợi, hồ sơ, kết nối, tác vụ | Không còn trong app | |
| UAT-18 | P2 | Đổi sáng/tối, vi/en, 3 kiểu bề mặt, header nổi/cố định, chữ lớn | Không vỡ bố cục, chữ đọc được | |
| UAT-19 | P1 | Mic: chạm, giữ-thả, vuốt lên, vuốt trái | Đúng 4 hành vi ở FDD mục 2.4 | |
| UAT-20 | P2 | Gõ `/chi`, `/lich`; thêm 7 trường tự đặt | Mở đúng mẫu; không thêm được trường thứ 7 | |
| UAT-21 | P1 | Nhập số tài khoản và số tiền, chọn gửi bản đã che | Số tài khoản còn 3 số cuối; số tiền giữ nguyên | |
| UAT-22 | P2 | Hẹn giờ, chờ Wi-Fi, gửi nhiều nơi | Đúng trạng thái ở "Trên máy"; gửi khi app mở | |
| UAT-23 | P1 | Ghép thiết bị, thu hồi, khởi động lại Gateway, gửi lại | Vẫn bị 401; thiết bị khác gửi bình thường | |
| UAT-24 | P1 | Tắt quy trình nội bộ rồi gửi từ điện thoại | Bản ghi còn trong "Trên máy" và tự gửi lại. | |

## 5. Tiêu chí vào / ra
- **Vào:** lint, tsc, test tự động sạch; build cài được.
- **Ra:** toàn bộ P1 đạt trên máy thật; lỗi P2 còn lại được ghi nhận.

## 6. Mẫu ghi lỗi
`ID · UAT · máy/Android · bước tái hiện · mong đợi · thực tế · ảnh · mức · người nhận`

**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**FDD**

Thiết kế chức năng theo màn hình (Functional Design Document) — EveSense

| Mã tài liệu | ES-AUTO-FDD-01 |
| --- | --- |
| Phiên bản | 1.0 |
| Ngày phát hành | 10/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

Căn cứ: [SRS](03_SRS_EveSense.md), [FRS](04_FRS_EveSense.md) và giao diện đang chạy trên Android. Mỗi mục nêu thành phần, hành vi, trạng thái đặc biệt của một màn hình.

## 0. Sơ đồ điều hướng

```mermaid
flowchart TD
  Tabs --> H[Ghi nhận]
  Tabs --> A[Hoạt động]
  Tabs --> L[Mẫu]
  Tabs --> S[Cài đặt]
  H --> C[Trò chuyện ghi nhận]
  H --> HF[Rảnh tay]
  L --> TD[Chi tiết mẫu] --> QE[Chỉnh tác vụ]
  H --> QE
  S --> G[Cử chỉ & giọng nói]
  S --> N[Nâng cao]
  S --> AP[Giao diện của tôi]
  N --> P[Ghép nối / sửa kết nối]
```

**Quy ước chung:** header dạng viên thuốc (nổi mặc định, đổi được sang cố định); thanh tab nổi; hành động phá hủy có hộp xác nhận; mọi chuỗi vi/en; màn hình hỗ trợ sáng/tối.

## 1. Ghi nhận (Home) — `screens/EveSenseHome`

**Mục đích:** bắt đầu một việc trong một chạm.

| Thành phần | Hành vi |
| :-- | :-- |
| Header | Nút "Giao diện của tôi"; nhãn chế độ điều phối (Hybrid/Cloud/Trên máy) chạm để mở Nâng cao |
| Hàng mẫu tròn | "Thêm mẫu" ghim bên trái; "Tự động" (phân loại ý định); mỗi mẫu/tác vụ một vòng tròn |
| Khung chụp | Nhãn "Tự nhận diện", đích hiện tại; chụp, giữ mic, chạm đôi |
| Banner | Ưu tiên cảnh báo: chưa có nơi nhận → bản chưa gửi → mẹo sử dụng |
| Tác vụ nhanh, gần đây | Chạy tác vụ đã ghim; xem bản ghi gần đây |
| Tay nắm mép phải | Mở khay nhanh (tắt được) |

**Hành vi chính**
1. Chọn tác vụ → mở thu nhận theo input bắt buộc của mẫu.
2. Chế độ "Tự động": phân loại ý định từ nội dung (chi tiêu, kiểm kê, lịch, sự cố); người dùng đổi được.
3. Không có kết nối: lưu trên máy, báo rõ.

**Liên quan:** FR-02, FR-07 – FR-11, FR-19.

## 2. Trò chuyện ghi nhận — `components/MultimodalDialogueSheet`

**Mục đích:** soạn một bản ghi nhiều thành phần rồi quyết định gửi đi đâu, gửi lúc nào. Mỗi mục dưới đây là một trạng thái của màn hình.

**Bố cục:** đầu trang (đóng, tên, lịch sử, tùy chọn) · vùng nội dung · thanh nhập (nút `+`, ô chữ, mic hoặc gửi) · bảng phụ trượt từ dưới lên, mỗi lúc chỉ một bảng.

### 2.1 Màn trống
| Thành phần | Hành vi |
| :-- | :-- |
| Tiêu đề "Mình ghi gì đây?" | Nội dung căn giữa |
| 6 ô gợi ý | Chụp hóa đơn, Nói nhanh, Nhớ chỗ cất, Đặt lịch, Quét chữ, Báo sự cố |
| Làm lại như lần trước | Điền sẵn theo ghi chép gần nhất |
| Câu mẫu | Chạm để đưa vào ô nhập |
| Bản nháp dở | "Tiếp tục" khôi phục chữ, trường, ảnh |

### 2.2 Đang soạn (bản nháp)
- Thẻ **"BẢN NHÁP · CHƯA GỬI"**: các dòng Loại, Số tiền, Nơi bán, Danh mục, Chia khoản và trường tự đặt (tối đa 6). Chạm một dòng để sửa.
- Ô chữ tối đa 4.000 ký tự.
- Đang gõ chữ thì nút mic đổi thành nút thêm vào ghi chép; thanh xác nhận có nút gửi và nút mở bảng "Cách gửi".
- Phát hiện dãy số dài (thẻ, tài khoản, điện thoại): gợi ý **gửi bản đã che** (giữ 3 số cuối; số tiền không bị che).
- Có khoản chia: hỏi đặt nhắc chia tiền; người dùng chọn.

### 2.3 Bảng "Thêm nội dung" (`+`)
Máy ảnh · Thư viện · Tài liệu · Ghi âm · Thành chữ · Rảnh tay · Quét chữ · Vị trí · Nâng cao (dán dữ liệu ảnh), kèm danh sách mẫu. Mục không dùng được thì mờ. Tệp: tối đa 3, mỗi tệp 2 MB.

### 2.4 Ghi âm và nói thành chữ
| Thao tác trên mic | Kết quả |
| :-- | :-- |
| Chạm | Nói thành chữ (chạm lại để dừng) |
| Giữ ≥ 300 ms rồi thả | Ghi âm thành tệp đính kèm |
| Giữ, vuốt lên ≥ 56 dp | Khóa ghi âm, không cần giữ |
| Giữ, vuốt trái ≥ 70 dp | Bỏ đoạn ghi |

Thiếu quyền micro hoặc thiếu gói nhận diện ngoại tuyến: hiện lỗi, giữ nguyên bản nháp.

### 2.5 Lệnh gạch chéo
Gõ `/` hiện gợi ý: `/chi` hóa đơn có minh chứng · `/cat` ghi nhớ đồ · `/lich` lịch hẹn · `/nhatky` nhật ký hội thoại · `/hoso` lưu hồ sơ · `/suco` báo cáo hiện trường.

### 2.6 Bảng sửa trường
Sửa giá trị một trường; số tiền chỉ nhận chữ số, định dạng `1.500.000 đ`; gợi ý số tiền hay dùng (tối đa 3); chia khoản làm tròn lên 1.000 đ; thêm/bỏ trường tự đặt.

### 2.7 Sửa ảnh
Xoay · Cắt · Che · Vẽ · Bỏ sửa · Quét chữ · Dùng ảnh này. Lỗi xử lý: giữ ảnh gốc. Không thấy chữ: thông báo, không đổi ô nhập.

### 2.8 Menu trên tin nhắn
Sao chép · Nghe đọc · Ghim vào bản nháp · Chuyển thành lịch hẹn · Nhắc tôi · Tách thành ghi chép khác · Sửa · Xóa (xác nhận).

### 2.9 Bảng "Cách gửi"
| Lựa chọn | Hành vi |
| :-- | :-- |
| Gửi ngay | Gửi tới nơi nhận hiện tại |
| Hẹn giờ | Sau 1 giờ / 20:00 / 08:00 sáng mai |
| Khi có Wi-Fi | Giữ trong hàng đợi tới khi mạng không tính phí |
| Gửi nhiều nơi | Chọn nhiều kết nối rồi xác nhận số nơi |
| Chỉ lưu trên máy | Không tạo request |
| Gửi bản đã che | Che dãy số dài trước khi gửi |

Hẹn giờ và Wi-Fi chỉ chạy khi ứng dụng đang mở; giao diện ghi rõ.

### 2.10 Bảng "Tùy chọn"
Nơi nhận (kết nối hoặc chỉ trên máy) · Cách xử lý (Hybrid / Cloud / Trên máy) · Đọc to phản hồi và giọng đọc · Bỏ thông tin máy ảnh · Lưu hồ sơ.

### 2.11 Lịch sử
Tìm theo nội dung; lọc Tất cả / Nháp / Đã gửi / Đã ghim; ghim, mở lại.

### 2.12 Sau khi gửi
Thẻ "ĐÃ XÁC NHẬN"; thông báo theo kết quả thật (đã gửi, hoàn tất, chờ gửi lại, lỗi); "Xem trong Hoạt động"; "Ghi chép mới"; gõ tiếp để ghi chép kế.

### 2.13 Chế độ tối
Cùng bố cục, dùng màu theo theme; không có chức năng riêng.

### 2.14 Quy tắc chung
- Đang gửi thì không đóng được màn.
- Đóng khi còn chữ, ảnh, tệp hoặc đang ghi âm: hỏi giữ hay bỏ.
- Nút back Android đóng lần lượt: trình xem ảnh → bảng phụ → hộp xác nhận → menu tin nhắn → chế độ sửa → màn chat.

**Liên quan:** FR-11, FR-36 – FR-42; test `capture-chat`, `native-media`, `recording-session`.

## 3. Rảnh tay — `components/HandsFree`
Trạng thái: chuẩn bị mic → đang nghe ↔ tạm dừng. Nút: dừng, nghe tiếp, xem lại và gửi, thoát. Văn bản được gom vào bản nháp; **không tự gửi**. Chế độ ngoại tuyến thiếu gói ngôn ngữ thì báo lỗi. FR-38.

## 4. Hoạt động — `screens/Activity`

| Khối | Hành vi |
| :-- | :-- |
| Thẻ tổng quan | Lượt gửi 7 ngày; số hồ sơ, đang chờ, tác vụ |
| Chờ xác nhận | Yêu cầu HITL còn hạn; chạm để trả lời |
| Phân đoạn | **Lần gửi** (nhóm theo ngày, tìm, lọc, biên nhận), **Hồ sơ** (kho minh chứng), **Trên máy** (hàng đợi) |
| Mục trên máy | Gửi lên cloud, gửi tất cả, xóa (xác nhận); hiện hẹn giờ, chờ Wi-Fi, lỗi HTTP, số lần lỗi |

**Trạng thái rỗng/lỗi:** không có mục chờ; không đọc được dữ liệu → nút thử lại, không ghi đè dữ liệu cũ.

**Liên quan:** FR-17, FR-18, FR-21, FR-42.

## 5. Mẫu — `screens/TemplateLibrary`, `TemplateDetails`

- Tìm kiếm mở trên header; chip nhóm: Tất cả, Chi tiêu, Kiểm kê, Lịch hẹn, Lưu hồ sơ.
- Thẻ "Gợi ý cho bạn": mẫu chưa cài đầu tiên.
- Lưới hai cột: tên, mô tả, nơi xử lý (Tự động hóa / Trên thiết bị).
- Chi tiết: banner, 3 ô số liệu (phiên bản, số input, chế độ), input cần thu, đầu ra, đích, chi phí; nút "Tùy chỉnh mẫu này".

| Mẫu | Input bắt buộc | Xử lý | Xem lại |
| :-- | :-- | :-- | :-- |
| Hóa đơn / chi tiêu | Ảnh | Gateway/webhook | Mặc định bật |
| Ghi nhớ đồ | Ảnh, mô tả đồ | Gateway/webhook | Mặc định bật |
| Thêm lịch hẹn | Form lịch | Trình soạn lịch trên máy | Bắt buộc |
| Hóa đơn có minh chứng | Ảnh | Webhook + kho | Bắt buộc |
| Nhật ký hội thoại | Hội thoại | Kho (máy/cloud) | Cấu hình |
| Lưu hồ sơ tài liệu | Tệp | Kho (máy/cloud) | Cấu hình |
| Báo cáo hiện trường | Ảnh, mô tả | Kho + webhook | Cấu hình |

## 6. Chỉnh tác vụ — `screens/QuickTaskEditor`

| Khối | Trường |
| :-- | :-- |
| Xem trước | Tên và mô tả hành vi bằng câu |
| Cấu hình | Tên (bắt buộc), ghim, kết nối nhận |
| Khi chạy | Xem lại trước khi thực hiện, thêm ghi chú, phản hồi rung |
| Lưu hồ sơ (mẫu kho) | Bật, nơi lưu, giữ hội thoại, giữ ảnh |
| Khác | Khôi phục cấu hình mẫu, xóa cấu hình |

Kiểm tra: tên rỗng/toàn khoảng trắng → lỗi tại trường; lỗi ghi bộ nhớ → báo, giữ nội dung đang sửa. FR-02.

## 7. Cài đặt — `screens/EveSenseSettings`

Nhóm: Giao diện của tôi; Widget màn hình chính; Cử chỉ & phím tắt; Nâng cao; Kết nối (danh sách rút gọn, thêm kết nối); Hiển thị (sáng/tối, kiểu bề mặt Liquid/Kính mờ/Phẳng, thanh tiêu đề Nổi/Cố định, ngôn ngữ); Trải nghiệm (rung, giảm chuyển động); Sao lưu & khôi phục; Về EveSense.

**Sao lưu:** phải bật "Tôi hiểu bản sao có thông tin kết nối riêng tư" + mật khẩu ≥ 8 ký tự mới chia sẻ được. Khôi phục: dán nội dung → mật khẩu → Kiểm tra (đếm kết nối, tác vụ) → xác nhận thay. FR-27.

## 8. Giao diện của tôi — `EveSenseShared/appearance`
Cảnh nền (Đào nguyên, Ngọc bích, Đêm trăng, Tắt), thỏ ngọc, màu nhấn, bo góc (Gọn/Apple/Viên thuốc), cỡ nút, sáng/tối, khối hiện trên màn chính, tay nắm mép, header, về mặc định. NBR-04.

## 9. Cử chỉ & giọng nói — `screens/GestureVoiceSettings`
Gán hành động cho lắc máy (độ nhạy thấp/vừa/cao), chạm đôi, giữ mic; chọn giọng đọc và tốc độ (chạm để nghe thử); nút mô phỏng (không thu âm); ô "Hey Eve" **chưa có chức năng**. FR-12, FR-13, FR-22.

## 10. Nâng cao — `screens/AdvancedSettings`

| Khối | Nội dung |
| :-- | :-- |
| Cách xử lý | Hybrid / Cloud AI / Trên thiết bị, kèm giải thích |
| Kết nối & tự động hóa | Quét QR, thêm; thẻ: tên, URL, nhãn loại và E2EE, trạng thái, Gửi thử, sửa |
| AI trên thiết bị | Đo RAM/đĩa, chặn máy yếu, tải/xóa model (chưa có model chính thức) |
| Kho workflow | Danh mục đi kèm hoặc đọc từ Gateway; sao chép blueprint và hướng dẫn |
| Tiện ích mở rộng | Danh sách tiện ích và nơi chạy (máy/hybrid/cloud) |

**Form kết nối:** loại, tên, URL, header xác thực, secret ký, multipart, bật E2EE + khóa. Kiểm tra: tên bắt buộc; URL http/https; HTTP công cộng bị chặn; HTTP nội bộ hỏi xác nhận; lưu xong tự gửi thử. FR-03, FR-04, FR-26.

## 11. Ghép nối QR — `PairingSheet`

Sơ đồ: [FRS mục 3.3](04_FRS_EveSense.md), `draw.io/FRS_BPMN_Ghep_noi_QR_Co_mau.drawio`.

Quét → hiện "Gửi tới" (host) và "Dữ liệu sẽ gửi" → "Kết nối" (hoặc "Kết nối (HTTP nội bộ)") → Gateway: đổi mã mời lấy token và khóa → gửi thử → xong. Lỗi: không phải mã EveSense, sai định dạng, hết hạn, URL sai, secret ngắn, Gateway từ chối. Không lưu gì khi lỗi.

## 12. Xác nhận HITL — `components/HitlSheet`

Sơ đồ: [FRS mục 3.7](04_FRS_EveSense.md), `draw.io/FRS_BPMN_Hoi_lai_Co_mau.drawio`.

Tiêu đề, tóm tắt, nút theo `options`, Hủy, đếm ngược (≤ 15 s). Kết quả: đã gửi / hết hạn / chưa gửi được (thử lại). FR-21.

## 13. Widget Android
Bốn lối tắt: chụp, ghi âm, lời nhắn, chi tiêu. Mở app đúng chức năng; không thu dữ liệu từ widget khi app chưa hiện. FR-43.

## 14. Gateway — trang quản trị
`/` trang web: tạo mã mời (link ghép nối), xem thiết bị và nhật ký; tên thiết bị và mã tác vụ được hiển thị dạng chữ, không chạy như mã. Thu hồi thiết bị hiện chỉ qua API `POST /v1/admin/devices/revoke`. Mọi thao tác cần token quản trị. FR-28 – FR-33.

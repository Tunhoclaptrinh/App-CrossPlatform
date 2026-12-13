**DỰ ÁN EVESENSE**

Dự án: Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense

**FRS**

Đặc tả Yêu cầu Chức năng (Functional Requirements Specification) — EveSense (Gói Cá nhân & Gói Doanh nghiệp)

| Mã tài liệu | ES-AUTO-FRS-01 |
| --- | --- |
| Phiên bản | 1.1 |
| Ngày phát hành | 20/11/2026 |
| Trạng thái | Dự thảo hoàn thiện – chờ phê duyệt |
| Người soạn thảo | Chuyên viên Phân tích nghiệp vụ (BA) – Nhóm dự án EveSense |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 16/11/2026 | BA | Khởi tạo khung đặc tả các chức năng cốt lõi |
| 1.0 | 20/11/2026 | BA | Hoàn thiện đặc tả chi tiết bảng biểu, màn hình, thông báo, tiêu chí chấp nhận theo đúng chuẩn mẫu |
| 1.1 | 20/11/2026 | BA | Chuẩn hóa đặc tả chức năng theo 2 gói sản phẩm: Gói Cá nhân (thuê bao theo thời gian: chi tiêu, tiếp nhận thông tin quan trọng) và Gói Doanh nghiệp (kết nối máy chủ văn phòng Gateway, tự động hóa báo cáo hiện trường) |

**Danh sách rà soát và phê duyệt**

| Họ tên / Vai trò | Trách nhiệm | Chữ ký | Ngày |
| --- | --- | --- | --- |
| Giám đốc Vận hành (Nhà tài trợ dự án) | Phê duyệt |  |  |
| Đại diện Các phòng ban nghiệp vụ | Rà soát |  |  |
| Trưởng bộ phận Phát triển Sản phẩm & Kinh doanh B2C | Rà soát |  |  |
| Quản lý dự án / Trưởng nhóm kỹ thuật | Rà soát |  |  |
| Chuyên viên BA | Soạn thảo |  |  |

**MỤC LỤC**

# 1. Giới thiệu

## 1.1 Mục đích

Tài liệu FRS đặc tả hành vi chi tiết của từng chức năng trong SRS ES-AUTO-SRS-01 v1.1: dữ liệu đầu vào, các bước xử lý, kết quả đầu ra, quy tắc nghiệp vụ, giao diện màn hình, câu chữ thông báo hệ thống và tiêu chí chấp nhận nghiệm thu. Người đọc chính: lập trình viên di động, lập trình viên backend, kiểm thử viên (QA/QC), chuyên viên thiết kế UI/UX và đại diện nghiệm thu nghiệp vụ.

## 1.2 Quy ước

- Mỗi đặc tả chức năng có mã FR truy vết tương ứng về BR (trong BRD), UC (Use case) và US (User story).
- Quy tắc nghiệp vụ BRL-xx được định nghĩa trong BRD mục 8; yêu cầu phi chức năng NFR-xx trong SRS mục 3.3–3.5.
- Tiêu chí chấp nhận được viết theo chuẩn Cho trước – Khi – Thì (Given – When – Then).
- Các tham số động trong câu thông báo hệ thống được đặt trong dấu ngoặc nhọn `{}`; mọi giá trị tiền tệ định dạng 1.000 đ.

## 1.3 Danh sách chức năng được đặc tả

| Mục | Mã FR | Tên chức năng chính của ứng dụng | Áp dụng |
| --- | --- | --- | --- |
| 3.1 | FR-05, FR-08 | Quét ảnh thông minh, tự nắn viền và nén nhẹ dung lượng | Cả 2 gói |
| 3.2 | FR-06 | Thu âm giọng nói tiếng Việt và chuyển thành văn bản | Cả 2 gói |
| 3.3 | FR-07, FR-19 | Nhận diện cử chỉ lắc máy và phát lệnh báo cáo khẩn cấp | Cả 2 gói |
| 3.4 | FR-13, FR-14, FR-15 | Màn hình xem lại nhanh, bóc tách thông tin và chạm sửa trực tiếp | Cả 2 gói |
| 3.5 | FR-09, FR-21, FR-22 | Vận hành ngoại tuyến (Offline-First) và tự động đồng bộ ngầm | Cả 2 gói |
| 3.6 | FR-17, FR-18, FR-20 | Thư viện mẫu tác vụ thu thập nhanh và tùy biến nút bấm | Cả 2 gói |
| 3.7 | FR-10, FR-12 | Mã hóa bảo mật dữ liệu đầu cuối AES-256 và chữ ký HMAC | Cả 2 gói |
| 3.8 | FR-25, FR-28, FR-29 | Cổng máy chủ tiếp nhận 24/7, kiểm tra an toàn và chống gửi lặp | Gói Doanh nghiệp |
| 3.9 | FR-11, FR-26 | Tự động phân luồng và điền dữ liệu vào bảng tính / phần mềm | Cả 2 gói |
| 3.10 | FR-03, FR-30 | Quản trị thiết bị tập trung, kết nối mã mời và khóa máy từ xa | Gói Doanh nghiệp |
| 3.11 | FR-21 | Nhật ký lịch sử và Báo cáo hiệu năng gửi tin | Cả 2 gói |
| 3.12 | FR-31 | Quản lý tài khoản & Gói thuê bao cá nhân theo thời gian (Subscription) | Gói Cá nhân |
| 3.13 | FR-32 | Trợ lý ghi chép chi tiêu thông minh bằng giọng nói & ảnh hóa đơn (Expense Tracker) | Gói Cá nhân |
| 3.14 | FR-33, FR-34 | Trợ lý tiếp nhận thông tin quan trọng đa phương thức (Important Information Capture) | Gói Cá nhân |
| 3.15 | FR-35 | Tự động đồng bộ vào Google Sheets / Notion cá nhân | Gói Cá nhân |

# 2. Quy tắc chung

## 2.1 Vòng đời dữ liệu / gói tin

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/04_FRS_EveSense_diagram_05.drawio](drawio/04_FRS_EveSense_diagram_05.drawio)

```mermaid
stateDiagram-v2
    [*] --> Thu_nhận_dữ_liệu: Quét ảnh / Nói / Lắc máy
    Thu_nhận_dữ_liệu --> Xử_lý_tại_chỗ: Nắn viền, nén < 300KB, AI chuyển chữ
    Xử_lý_tại_chỗ --> Xem_lại_tóm_tắt: Bảng trượt 2 giây (chạm sửa nhanh)
    
    Xem_lại_tóm_tắt --> Hoàn_thành: Gói Cá nhân (Ghi thẳng Google Drive / Sheets cá nhân)
    Xem_lại_tóm_tắt --> Đóng_gói_và_Mã_hóa: Gói Doanh nghiệp (Bấm Gửi)
    Xem_lại_tóm_tắt --> Hủy_bỏ: Người dùng bấm Hủy
    Hủy_bỏ --> [*]
    
    Đóng_gói_và_Mã_hóa --> Lưu_tạm_ngoại_tuyến: Mất sóng 4G/Wifi hiện trường
    Lưu_tạm_ngoại_tuyến --> Gateway_tiếp_nhận: Có mạng trở lại (Tự động gửi bù ngầm)
    Lưu_tạm_ngoại_tuyến --> Hủy_bỏ: Xóa gói tin / Hết hạn
    
    Đóng_gói_và_Mã_hóa --> Gateway_tiếp_nhận: Truyền HTTPS an toàn (Khóa AES-256 + Ký SHA)
    Gateway_tiếp_nhận --> Phân_luồng_nghiệp_vụ: Hợp lệ (Độ trễ < 5 phút, chống lặp Nonce)
    Gateway_tiếp_nhận --> Lưu_tạm_ngoại_tuyến: Máy chủ gián đoạn / Timeout
    
    Phân_luồng_nghiệp_vụ --> Hoàn_thành: Ghi nhận thành công vào ERP / Sheets các phòng ban
    Hoàn_thành --> [*]: Điện thoại báo thành công & rung haptic
```

*Hình 1 – Sơ đồ trạng thái vòng đời dữ liệu từ lúc bấm nút đến khi hoàn tất*

| Từ trạng thái | Đến trạng thái | Tác nhân thực hiện | Điều kiện chuyển trạng thái |
| --- | --- | --- | --- |
| Sẵn sàng | Thu nhận dữ liệu | Người dùng | Chạm nút Chụp ảnh / Micro hoặc Lắc máy |
| Thu nhận dữ liệu | Xử lý tại chỗ | Hệ thống di động | Tự động nắn thẳng ảnh, nén file hoặc chuyển giọng nói thành chữ |
| Xử lý tại chỗ | Xem lại tóm tắt | Hệ thống di động | Bật bảng trượt Bottom Sheet tóm tắt dữ liệu trong 2 giây |
| Xem lại tóm tắt | Hoàn thành | Người dùng | Gói Cá nhân: Bấm gửi, ghi trực tiếp vào Google Drive / Sheets cá nhân |
| Xem lại tóm tắt | Đóng gói & Mã hóa | Người dùng | Gói Doanh nghiệp: Bấm xác nhận gửi |
| Xem lại tóm tắt | Hủy bỏ | Người dùng | Bấm nút [Hủy bỏ], xóa sạch dữ liệu nhạy cảm tạm thời |
| Đóng gói & Mã hóa | Lưu tạm ngoại tuyến | Hệ thống di động | Thiết bị mất sóng 4G/Wifi khi làm việc tại hiện trường |
| Đóng gói & Mã hóa | Gateway tiếp nhận | Mạng / Cổng API | Truyền tải gói tin mã hóa AES-256 an toàn qua HTTPS |
| Lưu tạm ngoại tuyến | Gateway tiếp nhận | Hệ thống di động | Thiết bị phát hiện có sóng Wifi / 4G trở lại (tự động gửi bù ngầm) |
| Gateway tiếp nhận | Lưu tạm ngoại tuyến | Gateway máy chủ | Máy chủ văn phòng tạm thời gián đoạn hoặc timeout mạng |
| Gateway tiếp nhận | Phân luồng nghiệp vụ | Gateway máy chủ | Gói tin hợp lệ (độ trễ < 5 phút, xác thực Token & chống lặp Nonce) |
| Phân luồng nghiệp vụ | Hoàn thành | Hệ thống di động | Ghi nhận thành công vào ERP / Sheets các phòng ban, điện thoại rung nhẹ phản hồi |

## 2.2 Ma trận phân quyền

| Nhóm chức năng hệ thống | Người dùng cá nhân | Nhân viên hiện trường | Các phòng ban nghiệp vụ | Quản trị viên IT |
| :--- | :---: | :---: | :---: | :---: |
| Quét ảnh nắn viền & Thu âm giọng nói | Có | Có | Có | Có |
| Kích hoạt cử chỉ lắc máy | Có | Có | Có | Có |
| Tùy chỉnh tên và ghim nút tác vụ | Có | Có | Có | Có |
| Gửi dữ liệu vào Google Sheets riêng | Có | Không | Không | Không |
| Gửi dữ liệu mã hóa về máy chủ công ty | Không | Có | Có | Có |
| Nhập mã mời để kết nối điện thoại | Không | Có | Không | Không |
| Tạo mã mời mới và khóa máy từ xa | Không | Không | Không | Có |
| Xem lịch sử chi tiết và tốc độ gửi | Có | Có | Có | Có |

# 3. Đặc tả chi tiết chức năng

---

## 3.1 FR-05, FR-08: Quét ảnh thông minh, tự nắn viền và nén nhẹ dung lượng

| Mô tả & mục đích | Cho phép người dùng chụp ảnh tài liệu hoặc đối tượng ngoài thực tế, máy tự động phát hiện 4 góc, nắn thẳng góc nghiêng và tự nén file dưới 300KB để truyền siêu tốc. |
| --- | --- |
| Tác nhân & quyền hạn | Nhân viên hiện trường, Người dùng cá nhân |
| Truy vết | BR-01 (BRD); UC-03; US-05, US-06 |
| Điều kiện tiên quyết | Ứng dụng đã được người dùng cấp quyền truy cập Máy ảnh (Camera). |
| Kích hoạt | Người dùng mở app hoặc chọn nút tác vụ Quét ảnh. |
| Hậu điều kiện | Ảnh được chụp, nắn thẳng, nén nhẹ < 300KB và hiển thị trên màn hình xem lại tóm tắt. |

### Luồng chính
1. Người dùng mở ứng dụng: Màn hình camera bật sáng ngay lập tức (dưới 0,3 giây).
2. Người dùng hướng camera về phía tài liệu hoặc đối tượng cần ghi nhận.
3. Ứng dụng tự động phát hiện 4 góc cạnh bằng khung chữ nhật viền xanh lá cây.
4. Người dùng bấm nút tròn to chính giữa màn hình `[Chụp]`.
5. Ứng dụng chụp ảnh, tự căn chỉnh thẳng góc nghiêng, tăng cường độ tương phản làm rõ chữ viết và số liệu.
6. Hệ thống tự động nén nhẹ file ảnh từ 5MB–10MB xuống dưới 300KB.
7. Máy rung nhẹ 1 nhịp và chuyển tiếp sang màn hình xem lại tóm tắt.

### Luồng thay thế
- A1 – Chụp thiếu sáng: Người dùng bấm nút biểu tượng Đèn pin để bật flash trợ sáng.

### Luồng ngoại lệ
- E1 – Chưa cấp quyền Camera: Màn hình hiển thị thông báo lỗi `ERR_CAM_01` kèm nút dẫn tới Cài đặt máy.

### Quy tắc nghiệp vụ
- Tuân thủ BRL-01: File ảnh gửi đi bắt buộc có dung lượng dưới 300 Kilobyte.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Khung ngắm chụp | Toàn màn hình (Camera Viewfinder) | Có | Tự động phát hiện 4 góc mép tài liệu |
| Nút chụp | Nút tròn đường kính 72px | Có | Màu trắng viền xanh, phản hồi rung khi bấm |
| Nút đèn flash | Biểu tượng Đèn pin (Icon Button) | Không | Mặc định tắt (Off), chạm để bật trợ sáng |
| Khung viền góc | Lớp phủ đồ họa (Overlay) | Có | 4 góc màu xanh lá cây ôm sát mép giấy |

### Thông báo hệ thống

| Mã | Nội dung hiển thị | Điều kiện |
| --- | --- | --- |
| ERR_CAM_01 | Ứng dụng cần quyền sử dụng Máy ảnh để quét tài liệu. Vui lòng mở Cài đặt để cho phép. | E1 – Chưa cấp quyền camera |
| ERR_MEM_01 | Bộ nhớ thiết bị đã đầy. Vui lòng giải phóng dung lượng để tiếp tục chụp ảnh. | E2 – Hết bộ nhớ lưu trữ |

### Tiêu chí chấp nhận
- Cho trước người dùng đang ở màn hình camera, Khi bấm nút chụp, Thì ảnh được nắn thẳng và nén dưới 300KB trong vòng dưới 0,3 giây.

---

## 3.2 FR-06: Thu âm giọng nói tiếng Việt và chuyển thành văn bản

| Mô tả & mục đích | Cho phép người dùng nhấn giữ nút micro và nói tiếng Việt tự nhiên, hệ thống tự động bóc tách thành văn bản chuẩn xác có dấu trong vòng 1 giây. |
| --- | --- |
| Tác nhân & quyền hạn | Nhân viên hiện trường, Người dùng cá nhân |
| Truy vết | BR-02 (BRD); UC-04; US-07, US-16 |
| Điều kiện tiên quyết | Ứng dụng đã được cấp quyền truy cập Micro. |
| Kích hoạt | Người dùng nhấn và giữ nút Micro tròn màu tím trên màn hình. |
| Hậu điều kiện | Lời nói được chuyển thành câu chữ tiếng Việt có dấu đầy đủ và điền vào ô ghi chú. |

### Luồng chính
1. Người dùng nhấn và giữ nút Micro tròn màu tím ở góc màn hình.
2. Nút micro hiển thị hiệu ứng sóng âm nhấp nháy báo hiệu đang ghi âm.
3. Người dùng đọc câu khẩu lệnh tiếng Việt tự nhiên (ví dụ: *"Kệ hàng B2, còn 45 hộp bánh quy"*).
4. Người dùng thả nút Micro để dừng (hoặc ngừng nói quá 2 giây máy tự nhận diện dừng).
5. Máy rung nhẹ 2 nhịp và chuyển đổi giọng nói thành văn bản tiếng Việt có dấu chuẩn xác trong vòng 1 giây.
6. Dòng văn bản được điền vào ô ghi chú trên màn hình xem lại.

### Luồng thay thế
- A1 – Nhập bàn phím: Người dùng có thể chạm tay vào ô văn bản để gõ bổ sung bằng bàn phím ảo.

### Luồng ngoại lệ
- E1 – Nói quá ngắn: Thời gian nói dưới 1 giây, máy phát thông báo `WARN_VOICE_01` yêu cầu nói lại.
- E2 – Chưa cấp quyền Micro: Hiển thị thông báo yêu cầu cấp quyền truy cập Micro.

### Quy tắc nghiệp vụ
- Tự động nhận diện chuẩn xác các con số và danh từ riêng.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Nút Micro | Nút tròn đường kính 56px | Có | Màu tím nổi bật, hỗ trợ nhấn giữ |
| Hiệu ứng sóng âm | Đồ họa nhấp nháy (Pulse Animation) | Có | Xuất hiện liên tục trong suốt thời gian ghi âm |
| Ô kết quả văn bản | Ô nhập văn bản đa dòng (Text Area) | Có | Tự động co giãn theo độ dài câu nói |

### Thông báo hệ thống

| Mã | Nội dung hiển thị | Điều kiện |
| --- | --- | --- |
| WARN_VOICE_01 | Thời gian nói quá ngắn. Vui lòng nhấn giữ và nói lại. | E1 – Ghi âm < 1 giây |
| ERR_MIC_01 | Ứng dụng cần quyền sử dụng Micro. Vui lòng mở Cài đặt để cho phép. | E2 – Chưa cấp quyền Micro |

### Tiêu chí chấp nhận
- Cho trước micro đang bật, Khi người dùng nói câu tiếng Việt có dấu, Thì văn bản được chuyển đổi chính xác và hiển thị trong vòng 1 giây.

---

## 3.3 FR-07, FR-19: Nhận diện cử chỉ lắc máy và phát lệnh báo cáo khẩn cấp

| Mô tả & mục đích | Cho phép người dùng lắc mạnh điện thoại 2 cái liên tiếp để gửi báo cáo khẩn cấp kèm vị trí GPS mà không cần chạm vào màn hình cảm ứng. |
| --- | --- |
| Tác nhân & quyền hạn | Kỹ thuật viên, Nhân viên hiện trường |
| Truy vết | BR-03 (BRD); UC-05; US-08, US-19 |
| Điều kiện tiên quyết | Cảm biến chuyển động (Accelerometer) đang hoạt động và app đang mở. |
| Kích hoạt | Người dùng lắc mạnh điện thoại 2 cái liên tiếp. |
| Hậu điều kiện | Gói tin khẩn cấp được mã hóa và phát thẳng về máy chủ tiếp nhận văn phòng. |

### Luồng chính
1. Người dùng cầm chắc điện thoại và lắc mạnh 2 cái liên tiếp theo phương ngang hoặc dọc.
2. Cảm biến gia tốc phát hiện lực lắc vượt ngưỡng kích hoạt quy định.
3. Điện thoại rung dồn dập 3 hồi dài và viền màn hình nháy đỏ cảnh báo.
4. Hệ thống tự động thu thập tọa độ vị trí hiện tại và đóng gói tác vụ khẩn cấp.
5. Gói tin được phát thẳng về máy chủ tiếp nhận tại văn phòng chỉ sau 1 giây.

### Luồng ngoại lệ
- E1 – Rung lắc nhẹ do đi bộ: Cảm biến tự động lọc bỏ dao động nhỏ, không kích hoạt tác vụ nhầm.

### Quy tắc nghiệp vụ
- Phải đạt lực lắc dứt khoát 2 nhịp liên tục trong vòng 1,2 giây mới kích hoạt lệnh.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Viền cảnh báo đỏ | Đồ họa nhấp nháy toàn màn hình | Có | Viền màu đỏ rộng 4px nháy sáng 3 hồi |
| Nhãn trạng thái | Dòng chữ thông báo nổi bật | Có | Nội dung: "ĐANG GỬI BÁO CÁO KHẨN CẤP..." |

### Thông báo hệ thống

| Mã | Nội dung hiển thị | Điều kiện |
| --- | --- | --- |
| ALERT_MOTION_01 | ĐÃ GỬI BÁO CÁO KHẨN CẤP THÀNH CÔNG! | Kích hoạt và gửi thành công |

### Tiêu chí chấp nhận
- Cho trước điện thoại đang mở app, Khi lắc mạnh 2 cái liên tiếp, Thì gói tin khẩn cấp được phát đi và máy rung 3 hồi cảnh báo.

---

## 3.4 FR-13, FR-14, FR-15: Màn hình xem lại nhanh, bóc tách thông tin và chạm sửa trực tiếp

| Mô tả & mục đích | Hiển thị bảng trượt tóm tắt thông tin bóc tách (ảnh, số liệu, chữ viết) trong 2 giây, cho phép người dùng liếc nhìn đối chiếu và chạm sửa nhanh trước khi gửi. |
| --- | --- |
| Tác nhân & quyền hạn | Mọi người dùng |
| Truy vết | BR-04 (BRD); UC-10; US-13, US-14, US-15 |
| Điều kiện tiên quyết | Vừa chụp ảnh hoặc thu âm giọng nói xong. |
| Kích hoạt | Hệ thống tự động mở sau khi bóc tách dữ liệu hoàn tất. |
| Hậu điều kiện | Dữ liệu được xác nhận chính xác và sẵn sàng phát đi qua mạng. |

### Luồng chính
1. Sau khi chụp ảnh hoặc thu âm, bảng trượt xem lại (Bottom Sheet) hiển thị êm ái từ dưới màn hình lên.
2. Màn hình hiển thị: Ảnh thu nhỏ, các trường thông tin bóc tách (con số, chữ viết, ngày tháng) và nút `[Gửi ngay]`.
3. Người dùng liếc nhìn đối chiếu thông tin trong vòng 2 giây.
4. Người dùng bấm nút `[Gửi ngay]`: Gói tin được mã hóa và phát đi.

### Luồng thay thế (Chạm sửa trực tiếp)
- A1 – Sửa số liệu: Người dùng chạm ngón tay vào ô số liệu hoặc câu chữ: Bàn phím số/chữ bật lên ngay lập tức để người dùng sửa đổi, sau đó bấm `[Xong]`.

### Quy tắc nghiệp vụ
- Tự động đóng bảng xem lại và phát lệnh gửi nếu người dùng cài đặt chế độ tự động gửi siêu tốc.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Ảnh thu nhỏ (Thumbnail) | Khung hình chữ nhật 80×80 px | Có | Hiển thị ảnh nắn viền vừa chụp |
| Ô số liệu bóc tách | Ô nhập số (Number Input) | Có | Định dạng phân cách hàng nghìn (1.000 đ) |
| Ô ghi chú nội dung | Ô nhập chữ (Text Input) | Không | Văn bản dịch từ giọng nói hoặc gõ tay |
| Nút [Gửi ngay] | Nút bấm lớn chiều rộng 100% | Có | Màu xanh lá cây, chiều cao 52px |

### Thông báo hệ thống

| Mã | Nội dung hiển thị | Điều kiện |
| --- | --- | --- |
| MSG_SEND_01 | Đang gửi dữ liệu về văn phòng... | Khi bấm [Gửi ngay] |

### Tiêu chí chấp nhận
- Cho trước bảng xem lại đang hiện, Khi chạm vào ô số liệu, Thì bàn phím hiện lên và cho phép sửa đổi tức thì dưới 1 giây.

---

## 3.5 FR-09, FR-21, FR-22: Vận hành ngoại tuyến (Offline-First) và tự động đồng bộ ngầm

| Mô tả & mục đích | Đảm bảo tính liên tục của công việc; khi mất sóng mạng ứng dụng tự động lưu vào bộ nhớ đệm an toàn và tự âm thầm gửi bù ngầm khi có sóng trở lại. |
| --- | --- |
| Tác nhân & quyền hạn | Hệ thống di động EveSense (Tự động) |
| Truy vết | BR-05 (BRD); UC-13; US-09, US-22 |
| Điều kiện tiên quyết | Phát lệnh gửi khi thiết bị đang ở khu vực mất sóng mạng. |
| Kích hoạt | Bấm nút [Gửi ngay] trong trạng thái ngoại tuyến. |
| Hậu điều kiện | Gói tin lưu an toàn trong máy và tự động đồng bộ ngầm khi có mạng. |

### Luồng chính
1. Khi người dùng bấm gửi dữ liệu tại khu vực mất sóng Wifi/4G.
2. Ứng dụng phát hiện trạng thái ngoại tuyến, tự động đóng gói dữ liệu và cất vào hàng chờ an toàn trong bộ nhớ máy.
3. Màn hình hiển thị thông báo ngắn: *"Đã lưu an toàn trong máy, sẽ tự gửi khi có mạng"*.
4. Ứng dụng tự động kiểm tra kết nối mạng ngầm mỗi 30 giây.
5. Ngay khi có tín hiệu mạng trở lại, ứng dụng tự âm thầm gửi bù toàn bộ gói tin tồn đọng theo đúng thứ tự thời gian.
6. Sau khi gửi bù thành công, nhật ký lịch sử tự động cập nhật dấu tích màu xanh báo hoàn tất.

### Quy tắc nghiệp vụ
- Tuân thủ BRL-02: Tuyệt đối không báo lỗi hủy dữ liệu khi mất mạng; bắt buộc lưu trữ cục bộ và gửi bù ngầm.

### Thông báo hệ thống

| Mã | Nội dung hiển thị | Điều kiện |
| --- | --- | --- |
| INFO_OFFLINE_01 | Mất kết nối mạng. Dữ liệu đã được lưu an toàn trong máy. | Khi gửi trong lúc mất sóng |
| INFO_SYNC_01 | Đã tự động gửi bù thành công {count} gói tin tồn đọng. | Khi mạng phục hồi và gửi bù xong |

### Tiêu chí chấp nhận
- Cho trước thiết bị đang mất sóng hoàn toàn, Khi bấm gửi, Thì dữ liệu được lưu an toàn trong máy và tự động phát đi khi có mạng trở lại.

---

## 3.6 FR-17, FR-18, FR-20: Thư viện mẫu tác vụ thu thập nhanh và tùy biến nút bấm

| Mô tả & mục đích | Cung cấp sẵn các mẫu nút tác vụ theo từng phương thức đầu vào, cho phép người dùng tự đổi tên theo nhu cầu công việc và ghim nút ưu tiên lên đầu. |
| --- | --- |
| Tác nhân & quyền hạn | Mọi người dùng |
| Truy vết | BR-06 (BRD); UC-11; US-17, US-18, US-20 |
| Điều kiện tiên quyết | Ứng dụng đang ở màn hình chính. |
| Kích hoạt | Người dùng chạm giữ vào nút tác vụ bất kỳ. |
| Hậu điều kiện | Tên nút và thứ tự hiển thị được lưu bền vững vào bộ nhớ máy. |

### Luồng chính
1. Màn hình chính hiển thị lưới các nút tác vụ thu thập nhanh theo phương thức: Quét ảnh, Thu âm giọng nói, Báo cáo khẩn cấp, Ghi chú số liệu.
2. Người dùng chạm giữ vào nút tác vụ bất kỳ: Menu tùy chỉnh hiện lên.
3. Người dùng chọn `[Đổi tên]` để đổi tên nút theo nhu cầu công việc thực tế, hoặc chọn biểu tượng Đinh ghim để đưa lên vị trí số 1.
4. Bấm `[Lưu]`: Toàn bộ cấu hình được lưu bền vững vào máy.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Thẻ tác vụ | Nút bấm dạng thẻ (Card Button) | Có | Kích thước 150×100 px, hiển thị icon và tên |
| Biểu tượng Đinh ghim | Nút ghim nhỏ góc phải thẻ | Không | Chạm để đưa thẻ lên vị trí số 1 |
| Ô sửa tên tác vụ | Ô nhập chữ (Text Input) | Có | Chiều dài từ 2 đến 30 ký tự |

### Tiêu chí chấp nhận
- Cho trước người dùng đã ghim nút lên đầu, Khi đóng app và mở lại, Thì thứ tự nút bấm vẫn được giữ nguyên vẹn.

---

## 3.7 FR-10, FR-12: Mã hóa bảo mật dữ liệu đầu cuối AES-256 và chữ ký HMAC

| Mô tả & mục đích | Khóa mã hóa toàn bộ dữ liệu gói tin bằng chuẩn AES-256 và gắn chữ ký số HMAC-SHA256 trước khi truyền qua mạng Internet. |
| --- | --- |
| Tác nhân & quyền hạn | Nhân viên hiện trường |
| Truy vết | BR-07, BR-08 (BRD); UC-07; US-10, US-12 |
| Điều kiện tiên quyết | Gói tin đã được xác nhận gửi từ màn hình xem lại. |
| Kích hoạt | Bấm nút [Gửi ngay] khi thiết bị đang có mạng. |
| Hậu điều kiện | Gói tin mã hóa an toàn được phát đi qua giao thức HTTPS. |

### Luồng chính
1. Trước khi rời khỏi điện thoại, dữ liệu (ảnh, văn bản, thông tin vị trí) được mã hóa bằng chuẩn AES-256.
2. Gói tin được gắn mã chữ ký số xác thực HMAC-SHA256 tính toán từ khóa bí mật của doanh nghiệp.
3. Gói tin được gắn mã ngẫu nhiên Nonce và thời gian gửi (Timestamp).
4. Gói tin phát đi an toàn qua giao thức mạng HTTPS về máy chủ tiếp nhận tại văn phòng.

### Quy tắc nghiệp vụ
- Tuân thủ BRL-04 và BRL-05: 100% gói tin phải có chữ ký hợp lệ; người ngoài chặn bắt gói tin chỉ thấy chuỗi mã hóa vô nghĩa.

### Tiêu chí chấp nhận
- Cho trước gói tin đang gửi qua mạng, Khi kiểm tra nội dung gói tin, Thì toàn bộ hình ảnh và dữ liệu đều ở trạng thái mã hóa an toàn.

---

## 3.8 FR-25, FR-28, FR-29: Cổng máy chủ tiếp nhận 24/7, kiểm tra an toàn và chống gửi lặp

| Mô tả & mục đích | Máy chủ văn phòng tiếp nhận gói tin liên tục 24/7, kiểm tra độ trễ < 5 phút, chặn gửi lặp qua mã Nonce, giải mã an toàn và phản hồi về điện thoại. |
| --- | --- |
| Tác nhân & quyền hạn | Cổng tiếp nhận văn phòng (Tự động) |
| Truy vết | BR-09, BR-11 (BRD); UC-08; US-25, US-28, US-29 |
| Điều kiện tiên quyết | Máy chủ văn phòng đang hoạt động và nhận được gói tin qua mạng. |
| Kích hoạt | Gói tin gửi đến cổng tiếp nhận văn phòng. |
| Hậu điều kiện | Dữ liệu được mở khóa sạch sẽ và chuyển tiếp sang luồng điền bảng tính. |

### Luồng chính
1. Máy chủ văn phòng tiếp nhận gói tin gửi về từ thiết bị di động.
2. **Kiểm tra độ trễ thời gian:** So sánh giờ gửi của gói tin với giờ máy chủ. Nếu lệch quá 5 phút (trừ gói tin lưu ngoại tuyến), máy chủ từ chối tiếp nhận.
3. **Kiểm tra chống gửi lặp:** Kiểm tra mã số Nonce duy nhất. Nếu mã số này đã từng được nhận trong vòng 5 phút vừa qua, máy chủ bỏ qua để tránh trùng lặp dữ liệu.
4. **Mở khóa dữ liệu:** Dùng khóa mật để giải mã gói tin sạch sẽ.
5. Máy chủ phản hồi mã thành công về cho điện thoại.

### Quy tắc nghiệp vụ
- Tuân thủ BRL-03: Triệt tiêu hoàn toàn rủi ro trùng lặp dữ liệu khi người dùng bấm gửi nhiều lần.

### Tiêu chí chấp nhận
- Cho trước máy chủ đang nhận gói tin, Khi gói tin có mã Nonce đã tồn tại trong 5 phút, Thì máy chủ từ chối xử lý và không ghi trùng vào sổ sách.

---

## 3.9 FR-11, FR-26: Tự động phân luồng và chuyển dữ liệu vào kho dữ liệu chung của công ty (ERP / Database / Bảng tính)

| Mô tả & mục đích | Sau khi mở khóa dữ liệu thành công, máy chủ tự động phân luồng và chuyển các trường thông tin vào kho dữ liệu chung của công ty (ERP, Database, CRM hoặc bảng tính) trong ≤ 3 giây. |
| --- | --- |
| Tác nhân & quyền hạn | Cổng tiếp nhận văn phòng (Tự động) |
| Truy vết | BR-12 (BRD); UC-09; US-26 |
| Điều kiện tiên quyết | Gói tin đã được kiểm tra và giải mã thành công. |
| Kích hoạt | Hệ thống hoàn tất giải mã dữ liệu sạch. |
| Hậu điều kiện | Dữ liệu mới xuất hiện chính xác trong kho dữ liệu chung của công ty (ERP, CRM, Database hoặc file bảng tính). |

### Luồng chính
1. Sau khi mở khóa dữ liệu thành công, máy chủ tự động phân loại theo mẫu tác vụ.
2. Trích xuất các trường thông tin: Ngày giờ, Họ tên nhân viên, Loại tác vụ, Số liệu, Ghi chú và Link ảnh.
3. Tự động ghi nhận dữ liệu vào kho dữ liệu chung của công ty (ERP / CRM / Database / Bảng tính doanh nghiệp) chỉ trong vòng dưới 3 giây.

### Tiêu chí chấp nhận
- Cho trước gói tin đã được máy chủ giải mã, Khi xử lý xong, Thì một dòng dữ liệu mới xuất hiện chính xác trên file bảng tính của công ty trong ≤ 3 giây.

---

## 3.10 FR-03, FR-30: Quản trị thiết bị tập trung, kết nối mã mời và khóa máy từ xa

| Mô tả & mục đích | Cho phép ghép nối thiết bị mới cực kỳ dễ dàng qua mã mời 8 ký tự và hỗ trợ bấm nút khóa máy từ xa tức thì nếu nhân viên làm mất điện thoại. |
| --- | --- |
| Tác nhân & quyền hạn | Quản trị viên IT |
| Truy vết | BR-13, BR-14 (BRD); UC-01, UC-15; US-03, US-30 |
| Điều kiện tiên quyết | Quản trị viên đăng nhập trang web quản trị trên máy tính văn phòng. |
| Kích hoạt | Quản trị viên bấm tạo mã mời mới hoặc bấm nút Khóa thiết bị. |
| Hậu điều kiện | Thiết bị mới được kết nối an toàn hoặc thiết bị bị mất lập tức bị tước quyền. |

### Luồng chính
1. Quản trị viên IT mở trang web quản trị máy chủ, bấm `[Tạo mã mời mới]`.
2. Hệ thống sinh mã mời ngẫu nhiên 8 ký tự (ví dụ: `INV-8899`) có hiệu lực trong 24 giờ.
3. Nhân viên mở app trên điện thoại, gõ mã `INV-8899` và bấm `[Kết nối]`: Máy tự ghép nối an toàn với máy chủ công ty.

### Luồng khóa máy khẩn cấp
1. Khi nhân viên báo mất điện thoại: Quản trị viên mở trang web quản trị trên máy tính.
2. Tìm tên thiết bị của nhân viên và bấm nút đỏ `[Khóa thiết bị]`.
3. Máy chủ lập tức tước quyền truy cập, từ chối toàn bộ gói tin từ thiết bị đó ngay tức thì.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Ô nhập mã mời | Ô nhập chữ/số (Text Input) | Có | 8 ký tự, tự động viết hoa (ví dụ: INV-8899) |
| Bảng danh sách thiết bị | Bảng dữ liệu web (Data Table) | Có | Hiển thị: Tên nhân viên, Mã máy, Lần gửi cuối, Trạng thái |
| Nút [Khóa thiết bị] | Nút bấm cảnh báo đỏ | Có | Yêu cầu xác nhận lần 2 trước khi khóa |

### Tiêu chí chấp nhận
- Cho trước thiết bị đã bị khóa trên web, Khi bấm gửi dữ liệu từ thiết bị đó, Thì máy chủ lập tức từ chối và ứng dụng báo bị khóa quyền.

---

## 3.11 FR-21: Nhật ký lịch sử và Báo cáo hiệu năng gửi tin

| Mô tả & mục đích | Cho phép người dùng xem lại danh sách các lần gửi trước đây: Xem ảnh thu nhỏ, thời gian gửi, số liệu và tốc độ phản hồi tính bằng mili-giây. |
| --- | --- |
| Tác nhân & quyền hạn | Mọi người dùng |
| Truy vết | BR-05 (BRD); UC-16; US-21 |
| Điều kiện tiên quyết | Ứng dụng đã có ít nhất một lần thực hiện gửi dữ liệu. |
| Kích hoạt | Người dùng mở màn hình Lịch sử trên ứng dụng di động. |
| Hậu điều kiện | Danh sách lịch sử hiển thị đầy đủ, chính xác và có thể lọc theo trạng thái. |

### Luồng chính
1. Người dùng mở màn hình Lịch sử trên ứng dụng di động.
2. Hệ thống hiển thị danh sách các lần gửi gần nhất: Ảnh thu nhỏ, thời gian gửi, loại tác vụ, số liệu và tốc độ phản hồi (mili-giây).
3. Người dùng chạm vào một dòng bản ghi để xem chi tiết thông tin và trạng thái xác nhận từ máy chủ.

### Luồng thay thế
- A1 – Lọc trạng thái: Người dùng chạm nút Lọc để xem các gói tin gửi thành công hoặc các gói tin đang chờ gửi bù khi mất sóng.

### Quy tắc nghiệp vụ
- Lưu trữ tối đa 1.000 bản ghi lịch sử gần nhất trong bộ nhớ an toàn của thiết bị.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Danh sách thẻ lịch sử | Danh sách cuộn dọc (Scroll List) | Có | Hiển thị tối đa 1.000 bản ghi gần nhất |
| Dấu trạng thái | Biểu tượng (Icon Badge) | Có | Màu xanh (Thành công) / Màu cam (Chờ gửi bù) |
| Ô lọc bản ghi | Hộp chọn (Dropdown / Filter) | Không | Tùy chọn: Tất cả / Thành công / Đang chờ |

### Tiêu chí chấp nhận
- Cho trước người dùng mở màn hình Lịch sử, Khi chạm vào bản ghi, Thì thông tin chi tiết và ảnh thu nhỏ hiển thị tức thì trong ≤ 0,5 giây.

---

## 3.12 FR-31: Quản lý tài khoản & Gói thuê bao cá nhân theo thời gian (Subscription)

| Mô tả & mục đích | Cho phép người dùng cá nhân đăng ký, đăng nhập tài khoản độc lập và quản lý gói bản quyền thuê bao theo thời gian (Trial 14 ngày, Gói 1 Tháng, Gói 1 Quý, Gói 1 Năm), theo dõi số ngày còn lại và thực hiện gia hạn. |
| --- | --- |
| Tác nhân & quyền hạn | Người dùng cá nhân (Personal Pro User) |
| Truy vết | BR-18 (BRD); UC-17; US-31 |
| Điều kiện tiên quyết | Thiết bị có kết nối mạng Internet để xác thực hạn dùng. |
| Kích hoạt | Người dùng mở ứng dụng lần đầu hoặc chạm vào mục "Tài khoản & Gói thuê bao" trong Cài đặt. |
| Hậu điều kiện | Trạng thái gói thuê bao và thời hạn sử dụng được cập nhật chính xác trên máy. |

### Luồng chính
1. Người dùng mở mục "Gói thuê bao" trên ứng dụng di động.
2. Hệ thống hiển thị thông tin tài khoản: Tên gói hiện tại (vd: "Personal Pro - Gói 1 Năm"), ngày hết hạn (vd: `31/12/2027`) và số ngày còn lại.
3. Người dùng chọn gia hạn hoặc nâng cấp gói (Gói Tháng: 49.000 đ/tháng; Gói Năm: 499.000 đ/năm).
4. Hệ thống gọi cổng thanh toán StoreKit (Apple) hoặc Google Play Billing (hoặc quét mã VietQR tự động xác nhận).
5. Sau khi thanh toán thành công, hệ thống cộng thêm thời hạn sử dụng tương ứng, hiển thị huy hiệu "Pro Member" và mở khóa không giới hạn lượt bóc tách AI.

### Luồng thay thế & ngoại lệ
- A1 – Người dùng mới: Tự động kích hoạt gói "Dùng thử miễn phí 14 ngày" (Free Trial) với đầy đủ 100% tính năng cao cấp không cần nhập thẻ ngân hàng.
- E1 – Hết hạn thuê bao: Hệ thống hiển thị thông báo "Gói thuê bao của bạn đã hết hạn", chuyển tài khoản về chế độ Miễn phí (Free - giới hạn 3 lượt AI/ngày), không xóa bất kỳ dữ liệu chi tiêu hay thông tin quan trọng cũ nào của người dùng.

### Quy tắc nghiệp vụ
- BRL-09: Khi hết hạn thuê bao, bảo toàn nguyên vẹn 100% dữ liệu đã lưu; người dùng vẫn được mở xem và xuất dữ liệu bình thường.
- BRL-12: Một tài khoản thuê bao trả phí được phép đăng nhập và sử dụng đồng thời trên tối đa 2 thiết bị di động.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Thẻ thông tin gói | Thẻ trực quan (Subscription Card) | Có | Hiển thị: Tên gói, Huy hiệu Pro, Ngày hết hạn `{dd/mm/yyyy}`, Số ngày còn lại |
| Nút chọn gói | Nhóm nút bấm (Package Selector) | Có | [Gói 1 Tháng - 49.000 đ] / [Gói 1 Năm - 499.000 đ (Tiết kiệm 15%)] |
| Nút [Nâng cấp / Gia hạn] | Nút bấm chính (Primary Button) | Có | Kích hoạt giao diện thanh toán an toàn |

### Tiêu chí chấp nhận
- Cho trước tài khoản Pro còn hạn dùng, Khi mở ứng dụng, Thì hệ thống mở khóa toàn bộ tính năng và hiển thị số ngày còn lại chính xác.
- Cho trước gói thuê bao vừa hết hạn, Khi người dùng mở app, Thì hệ thống hiển thị thông báo nhắc gia hạn nhẹ nhàng và cho phép tiếp tục tra cứu dữ liệu cũ.

---

## 3.13 FR-32: Trợ lý ghi chép chi tiêu thông minh bằng giọng nói & ảnh hóa đơn (Expense Tracker)

| Mô tả & mục đích | Cho phép người dùng ghi chép chi tiêu cá nhân trong ≤ 3 giây thông qua: Nói tự nhiên tiếng Việt ("Ăn trưa 45k", "Đổ xăng 70 nghìn"), Chụp ảnh hóa đơn mua sắm (AI OCR tự tách tổng tiền, nhà cung cấp) hoặc gõ nhanh vài từ khóa; tự động phân loại danh mục và lưu vào Sổ chi tiêu. |
| --- | --- |
| Tác nhân & quyền hạn | Người dùng cá nhân (Personal Pro User) |
| Truy vết | BR-19 (BRD); UC-18; US-32, US-33 |
| Điều kiện tiên quyết | Đã cấp quyền Micro (cho giọng nói) hoặc Camera (cho chụp hóa đơn). |
| Kích hoạt | Chạm nút Micro ghi âm chi tiêu hoặc nút Chụp hóa đơn trên màn hình chính. |
| Hậu điều kiện | Khoản chi tiêu được bóc tách chuẩn xác và ghi nhận vào Sổ chi tiêu cá nhân. |

### Luồng chính
1. Người dùng bấm giữ nút Micro và nói: *"Ăn trưa bún chả 45 nghìn"* (hoặc chụp ảnh hóa đơn siêu thị/nhà hàng).
2. Hệ thống bóc tách AI tức thì trong ≤ 1 giây:
   - Số tiền: `45.000 đ`
   - Danh mục: `Ăn uống` (Icon bát phở/thìa dĩa)
   - Thời gian: `Hôm nay, 12:15`
   - Ghi chú: `Bún chả`
3. Màn hình xem lại trượt lên trong 2 giây hiển thị thẻ chi tiêu rõ ràng kèm nút [Lưu ngay].
4. Người dùng bấm [Lưu ngay] (hoặc không thao tác sau 2 giây máy tự lưu); một tiếng chuông "ting" nhẹ phát ra báo hiệu hoàn tất.
5. Khoản chi tiêu xuất hiện ngay trên Bảng tổng hợp chi tiêu ngày/tháng và cập nhật biểu đồ trực quan.

### Luồng thay thế & ngoại lệ
- A1 – Chụp ảnh hóa đơn (Receipt OCR): Người dùng hướng camera chụp bill siêu thị, hệ thống tự động tìm số tiền thanh toán cuối cùng (Tổng cộng / Total) và tên siêu thị để điền vào phiếu chi.
- A2 – Gõ text nhanh: Người dùng gõ cú pháp ngắn `cf 35k` hoặc `xang 70k`, máy tự động dịch thành 35.000 đ (Cafe - Ăn uống) và 70.000 đ (Xăng xe - Di chuyển).
- A3 – Sửa danh mục: Người dùng chạm vào danh mục để đổi sang nhóm khác (Ăn uống, Đi lại, Mua sắm, Nhà cửa, Hóa đơn, Giải trí, Sức khỏe).
- E1 – Không nghe rõ số tiền: Hệ thống hiển thị câu nhắc *"Bạn chi tiêu bao nhiêu tiền?"* kèm bàn phím số để nhập nhanh số tiền trong 1 chạm.

### Quy tắc nghiệp vụ
- BRL-10: Mọi khoản chi bắt buộc có Số tiền (VND) và Danh mục (mặc định 'Chi tiêu khác' nếu AI không nhận diện được).
- Dữ liệu chi tiêu được mã hóa và lưu trữ độc lập trên thiết bị, tuyệt đối không gửi lên máy chủ doanh nghiệp.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Nút Micro chi tiêu | Nút tròn to nổi bật (FAB Voice) | Có | Nhấn giữ để nói; thả tay để hoàn tất |
| Nút Quét hóa đơn | Nút biểu tượng Camera Receipt | Có | Mở camera nắn viền tự động chụp bill |
| Ô số tiền bóc tách | Ô hiển thị số to (VND) | Có | Định dạng phân cách hàng nghìn (vd: `45.000 đ`) |
| Huy hiệu danh mục | Thẻ chọn danh mục (Category Tag) | Có | Có màu sắc và biểu tượng riêng biệt |
| Bảng tổng hợp chi tiêu | Biểu đồ cột/tròn trực quan | Không | Tổng chi tiêu hôm nay, tuần này và tháng này |

### Tiêu chí chấp nhận
- Cho trước người dùng nói *"Cà phê sáng 30 nghìn"*, Khi thả tay khỏi micro, Thì hệ thống điền đúng 30.000 đ, danh mục Ăn uống trong ≤ 1 giây.
- Cho trước ảnh chụp hóa đơn rõ nét, Khi chụp xong, Thì hệ thống bóc tách đúng tổng số tiền thanh toán với độ chính xác ≥ 90%.

---

## 3.14 FR-33, FR-34: Trợ lý tiếp nhận thông tin quan trọng đa phương thức (Important Information Capture)

| Mô tả & mục đích | Cho phép người dùng tiếp nhận tức thì thông tin quan trọng từ cuộc gọi, cuộc gặp, tài liệu, câu trích dẫn sách hoặc việc cần nhớ thông qua: Giọng nói (Voice memo chuyển text), Ảnh chụp chứng từ/trang sách/biển hiệu (OCR trích xuất chữ) và Ghi chú văn bản Markdown; gắn nhãn hashtag để tra cứu siêu tốc. |
| --- | --- |
| Tác nhân & quyền hạn | Người dùng cá nhân (Personal Pro User) |
| Truy vết | BR-20, BR-21 (BRD); UC-19; US-34, US-35 |
| Điều kiện tiên quyết | Ứng dụng đã được cấp quyền Micro và Camera. |
| Kích hoạt | Chạm nút "Tiếp nhận thông tin" (Nói / Chụp ảnh / Gõ text) trên màn hình chính. |
| Hậu điều kiện | Thông tin hoặc ghi chú được bóc tách văn bản, lưu vào Kho thông tin quan trọng kèm thẻ hashtag. |

### Luồng chính
1. Người dùng tiếp nhận thông tin quan trọng qua cuộc gọi, buổi gặp hoặc nhìn thấy đoạn tài liệu/sách hay.
2. Người dùng mở EveSense và bấm nút [Chụp tài liệu] (hoặc bấm [Ghi âm thông tin]).
3. Xử lý thông minh:
   - Nếu là giọng nói: Hệ thống chuyển đổi toàn bộ câu nói tiếng Việt thành đoạn văn bản hoàn chỉnh có dấu, tự động ngắt câu và in đậm các từ khóa chính.
   - Nếu là ảnh chụp sách/biển hiệu: Hệ thống quét ảnh (OCR), trích xuất toàn bộ khối chữ tiếng Việt trong trang sách thành văn bản gõ máy chuẩn xác.
4. Hệ thống gợi ý gắn thẻ hashtag tự động (ví dụ: `#thong-tin-quan-trong`, `#khach-hang`, `#sach-hay`, `#cong-viec`).
5. Người dùng xem lại trong 2 giây và chạm nút [Lưu vào Kho thông tin]. Ghi chú được lưu trữ an toàn kèm ảnh gốc thu nhỏ và file ghi âm gốc (nếu có).

### Luồng thay thế & ngoại lệ
- A1 – Ghi chú văn bản nhanh (Quick Markdown): Người dùng gõ nhanh các đầu việc cần làm (To-Do List) hoặc ghi chú dạng gạch đầu dòng với cú pháp Markdown đơn giản.
- A2 – Tìm kiếm theo hashtag: Người dùng bấm vào thẻ `#sach-hay` hoặc `#thong-tin-quan-trong`, hệ thống lọc ra ngay toàn bộ các thông tin đã lưu trong chưa đầy 0,3 giây.

### Quy tắc nghiệp vụ
- Tối ưu dung lượng: File âm thanh ghi âm lời nói được nén định dạng AAC nhẹ (< 100KB cho 1 phút nói); file ảnh chụp trang sách được nén < 300KB.
- Tự động sao lưu vào kho an toàn trên máy (Local Vault) và đồng bộ lên Google Sheets/Notion cá nhân nếu đã kích hoạt.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu điều khiển | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Khung nội dung thông tin | Khung soạn thảo văn bản phong phú | Có | Hỗ trợ hiển thị chữ bóc tách từ ảnh/giọng nói |
| Thanh gắn nhãn hashtag | Thanh cuộn ngang thẻ tag (Tag Chips) | Không | Gợi ý: `#thong-tin-quan-trong`, `#khach-hang`, `#sach-hay`, `#cong-viec` |
| Ảnh/File âm thanh đính kèm | Khung thu nhỏ xem trước (Media Preview) | Không | Cho phép nghe lại file âm thanh hoặc phóng to ảnh |
| Thanh tìm kiếm tức thì | Ô tìm kiếm văn bản (Search Bar) | Không | Tìm theo từ khóa trong nội dung hoặc theo hashtag |

### Tiêu chí chấp nhận
- Cho trước camera hướng vào một trang sách/tài liệu tiếng Việt, Khi bấm chụp, Thì hệ thống bóc tách đúng đoạn văn bản tiếng Việt có dấu trong ≤ 1,5 giây.
- Cho trước người dùng nói 1 đoạn thông tin 30 giây, Khi kết thúc, Thì văn bản bóc tách hiển thị đầy đủ, ngắt dòng mạch lạc và có thể gắn hashtag lưu ngay.

---

## 3.15 FR-35: Tự động đồng bộ vào Google Sheets / Notion cá nhân

| Mô tả & mục đích | Cho phép người dùng cá nhân tự kết nối ứng dụng với file Google Sheets riêng hoặc workspace Notion của mình để tự động đồng bộ mọi khoản chi tiêu và thông tin quan trọng thu thập được theo bảng mẫu đẹp mắt. |
| --- | --- |
| Tác nhân & quyền hạn | Người dùng cá nhân (Personal Pro User) |
| Truy vết | BR-22 (BRD); UC-20; US-36 |
| Điều kiện tiên quyết | Người dùng có tài khoản Google hoặc Notion. |
| Kích hoạt | Người dùng chọn "Đồng bộ Google Sheets / Notion" trong màn hình Cài đặt cá nhân. |
| Hậu điều kiện | Một bảng tính Google Sheets mẫu (có biểu đồ thu chi và sổ thông tin quan trọng) được tạo và tự động cập nhật mỗi khi có dữ liệu mới. |

### Luồng chính
1. Người dùng mở mục "Kết nối dữ liệu cá nhân" và chọn [Đồng bộ Google Sheets].
2. Hệ thống mở cửa sổ đăng nhập Google an toàn (OAuth 2.0). Người dùng cấp quyền ghi vào file Sheets riêng.
3. Hệ thống tự động tạo một file Google Sheets mẫu mang tên `EveSense_Personal_Dashboard`:
   - Sheet 1: `So_Thu_Chi` (Cột: Ngày giờ, Số tiền, Danh mục, Ghi chú, Ảnh hóa đơn) kèm công thức tính tổng và biểu đồ chi tiêu tự động.
   - Sheet 2: `Kho_Thong_Tin_Quan_Trong` (Cột: Ngày tạo, Tiêu đề, Nội dung bóc tách, Hashtag, Link ảnh đính kèm).
4. Mỗi khi người dùng bấm Lưu một khoản chi tiêu hoặc một thông tin quan trọng trên điện thoại, hệ thống tự động đẩy thêm 1 dòng dữ liệu vào đúng sheet tương ứng trong ≤ 2 giây.

### Tiêu chí chấp nhận
- Cho trước liên kết Google Sheets cá nhân đã kết nối thành công, Khi bấm lưu 1 khoản chi tiêu, Thì dòng dữ liệu xuất hiện chính xác trên file Google Sheets cá nhân trong ≤ 2 giây.

---

# 4. Các chức năng khác (đặc tả rút gọn)

| Mã FR | Tên chức năng | Mô tả tóm tắt hành vi hệ thống | Áp dụng |
| --- | --- | --- | --- |
| FR-01 | Đăng ký thông tin người dùng | Nhập họ tên và phòng ban khi mở app lần đầu để tự động ký danh vào các báo cáo gửi đi. | Doanh nghiệp |
| FR-02 | Mở khóa sinh trắc học | Hỗ trợ mở app nhanh bằng cảm biến vân tay hoặc nhận diện khuôn mặt (Touch ID / Face ID). | Chung |
| FR-04 | Tự khóa sau 5 lần nhập sai mã PIN | Tự động khóa cứng ứng dụng trong 15 phút nếu người dùng cố tình nhập sai mã PIN 5 lần liên tiếp. | Chung |
| FR-16 | Giọng nói phản hồi trạng thái | Loa điện thoại phát một câu tiếng Việt ngắn rõ ràng (ví dụ: *"Đã lưu chi tiêu!"*, *"Đã gửi thành công!"*). | Chung |
| FR-23 | Bảo toàn cài đặt khi nâng cấp | Cập nhật ứng dụng lên phiên bản mới không làm mất danh mục nút bấm, dữ liệu chi tiêu hay thông tin quan trọng cũ. | Chung |
| FR-24 | Xuất/nạp file sao lưu cài đặt | Xuất toàn bộ cấu hình ra file nhỏ cất giữ; khi đổi máy mới chỉ cần nạp file vào là dùng được ngay. | Chung |
| FR-27 | Khởi chạy máy chủ bằng 1 dòng lệnh | Bộ phần mềm máy chủ được đóng gói trọn gói dạng Docker, kỹ sư IT chỉ cần gõ đúng 1 dòng lệnh là chạy ngay. | Doanh nghiệp |
| FR-36 | Chuyển đổi linh hoạt chế độ làm việc | Cho phép người dùng chuyển đổi mượt mà giữa Giao diện Doanh nghiệp (Enterprise Mode) và Giao diện Cá nhân (Personal Pro Mode). | Chung |

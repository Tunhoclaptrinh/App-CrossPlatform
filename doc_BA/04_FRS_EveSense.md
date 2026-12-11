**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**FRS**

Đặc tả Yêu cầu Chức năng (Functional Requirements Specification) — EveSense (Gói Miễn phí, Cao cấp, Doanh nghiệp)

| Mã tài liệu | ES-AUTO-FRS-01 |
| --- | --- |
| Phiên bản | 3.1 |
| Ngày phát hành | 11/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 15/11/2026 | BA | Khởi tạo đặc tả chức năng |
| 1.0 | 20/11/2026 | BA | Đặc tả chi tiết luồng, màn hình, thông báo, tiêu chí chấp nhận |
| 1.1 | 20/11/2026 | BA | Tách 2 gói Cá nhân và Doanh nghiệp |
| 2.0 | 01/12/2026 | BA | Viết lại theo SRS v2.0 (FR-01 đến FR-35). Bỏ quét nắn viền, OCR, sổ chi tiêu, kho thông tin, hashtag, thuê bao qua cửa hàng ứng dụng, mã PIN và sinh trắc học. Thêm đặc tả kết nối, ghép nối QR, hàng đợi tự gửi lại, hỏi lại, Gateway và gói. Câu thông báo lấy theo chuỗi giao diện tiếng Việt của bản dựng. |
| 2.1 | 10/12/2026 | BA | Thêm mục 3.11 (FR-36 – FR-43) cho màn trò chuyện ghi nhận, cách gửi, lưu hồ sơ và widget theo bản dựng ngày 10/12/2026. Thêm 3 sơ đồ BPMN mức chức năng (mục 3.3, 3.5, 3.7). Chi tiết từng màn hình chuyển sang tài liệu 06_FDD. Cập nhật mục 3.9 theo mã gia cố Gateway ngày 10/12/2026. |
| 3.0 | 11/12/2026 | BA | Đồng bộ với SRS v3.0: thêm mục 3.12 đặc tả FR-44 – FR-52 (nhận chia sẻ, chọn nơi nhận, trò chuyện nhiều lượt, câu hỏi bổ sung của AI, hội thoại liên tục, xuất và nhập mẫu quy trình, nhắc việc, bộ định tuyến AI); thời gian chờ một lần gửi ghi nhận 30 giây, gửi thử 10 giây; thêm quyền nhập mẫu và vai trò nhóm triển khai vào ma trận phân quyền. |
| 3.1 | 11/12/2026 | BA | Theo góp ý của nhóm: giữ 3 gói – Miễn phí (cá nhân, nút hành động, là sản phẩm gốc), Cao cấp (tính năng nâng cao cho cả cá nhân và doanh nghiệp), Doanh nghiệp (B2B: thiết lập quy trình tự động, hướng kinh doanh chính); đổi tên gói Cơ bản thành Miễn phí; bổ sung lại mô tả khái quát sản phẩm theo bản v2.x. Nội dung nghiệp vụ và tính năng giữ nguyên. |
| 3.1 | 12/12/2026 | BA | FR-12, FR-13 chuyển sang gói Miễn phí (bảng tổng quan, ma trận phân quyền, mục 3.8, FR-34/35). Vẽ lại sơ đồ ghép nối QR (chọn Kết nối hoặc Hủy, phân loại link, từ chối mã mời) và sơ đồ hỏi lại (Hủy giữ ở Chờ xác nhận). |

**Danh sách rà soát và phê duyệt**

| Vai trò | Trách nhiệm | Chữ ký | Ngày |
| --- | --- | --- | --- |
| Chủ sản phẩm (Product Owner) | Phê duyệt |  |  |
| Thành viên 1 – BA / Quản lý dự án | Soạn thảo |  |  |
| Thành viên 2 – Phát triển ứng dụng di động | Rà soát |  |  |
| Thành viên 3 – Phát triển Gateway / tích hợp | Rà soát |  |  |
| Giảng viên hướng dẫn | Rà soát |  |  |

**MỤC LỤC**

# 1. Giới thiệu

## 1.1 Mục đích

FRS đặc tả hành vi chi tiết của các chức năng trong SRS ES-AUTO-SRS-01 v3.1: đầu vào, các bước xử lý, đầu ra, quy tắc, màn hình, câu thông báo và tiêu chí chấp nhận. Người đọc: người phát triển ứng dụng di động và Gateway, người kiểm thử, người nghiệm thu.

## 1.2 Quy ước

- Mỗi đặc tả có mã FR truy vết về BR (BRD v3.1), UC và US (ES-AUTO-UC-01 v3.1).
- Quy tắc nghiệp vụ BRL-xx định nghĩa ở BRD mục 8; yêu cầu phi chức năng NFR-xx ở SRS mục 3.4–3.6.
- Tiêu chí chấp nhận viết theo dạng Cho trước – Khi – Thì.
- Tham số trong câu thông báo đặt trong `{}`.
- Cột "Gói" ghi gói thấp nhất có chức năng: Miễn phí (nút hành động cho cá nhân), Cao cấp (tính năng nâng cao cho cá nhân và doanh nghiệp), Doanh nghiệp (B2B, thiết lập quy trình tự động). Gói cao hơn có đủ chức năng của gói thấp hơn.

## 1.3 Danh sách chức năng được đặc tả

| Mục | Mã FR | Chức năng | Gói |
| --- | --- | --- | --- |
| 3.1 | FR-01, FR-02 | Mẫu tác vụ và tác vụ nhanh | Miễn phí |
| 3.2 | FR-03, FR-04, FR-26 | Kết nối, kiểm tra kết nối, chính sách địa chỉ | Miễn phí |
| 3.3 | FR-05 | Ghép nối bằng mã QR | Miễn phí |
| 3.4 | FR-07 – FR-11 | Ghi nhận và xem lại | Miễn phí |
| 3.5 | FR-14 – FR-16, FR-24 | Gửi có chữ ký, hàng đợi và tự gửi lại | Miễn phí |
| 3.6 | FR-17, FR-18 | Mục chờ và lịch sử hoạt động | Miễn phí |
| 3.7 | FR-20, FR-21 | Phản hồi và hỏi lại | Miễn phí / Cao cấp |
| 3.8 | FR-12, FR-13 | Kích hoạt bằng lắc máy và phím tắt | Miễn phí |
| 3.9 | FR-28 – FR-32 | Gateway mã hóa riêng và quản lý thiết bị | Cao cấp |
| 3.10 | FR-34, FR-35 | Gói và mã kích hoạt | Tất cả |
| 3.11 | FR-36 – FR-43 | Trò chuyện ghi nhận, cách gửi, lưu hồ sơ, widget | Miễn phí / Cao cấp |
| 3.12 | FR-44 – FR-52 | Nhận chia sẻ, nơi nhận, trò chuyện với AI, mẫu quy trình, nhắc việc, bộ định tuyến AI | Miễn phí / Doanh nghiệp |
| 4 | FR-06, FR-19, FR-22, FR-23, FR-25, FR-27, FR-33 | Các chức năng khác (rút gọn) | Theo bảng |

# 2. Quy tắc chung

## 2.1 Vòng đời một lần gửi

Sơ đồ trạng thái ở SRS mục 3.3. Bảng chuyển trạng thái:

| Từ | Đến | Tác nhân | Điều kiện |
| --- | --- | --- | --- |
| Bản nháp | Đang gửi | Người dùng | Bấm xác nhận gửi; ứng dụng ghi vào hàng đợi trước khi gọi mạng |
| Bản nháp | Lưu trên máy | Người dùng | Chọn lưu không gửi (chế độ lưu trên thiết bị) |
| Bản nháp | Đã hủy | Người dùng | Bỏ bản nháp sau khi xác nhận |
| Đang gửi | Đã tiếp nhận | Đích | Trả mã 2xx |
| Đang gửi | Chờ gửi lại | Ứng dụng | Lỗi mạng, hết thời gian chờ (30 giây với lần gửi ghi nhận), 408, 429, 5xx, còn lượt thử |
| Đang gửi | Lỗi cần xử lý | Ứng dụng | 4xx khác 408/429, hoặc đã hết 5 lượt tự thử |
| Chờ gửi lại | Đang gửi | Ứng dụng / Người dùng | Đến giờ tự gửi khi ứng dụng đang mở, hoặc người dùng bấm gửi lại |
| Lỗi cần xử lý | Đang gửi / Đã xóa | Người dùng | Bấm gửi lại / xóa sau khi xác nhận |
| Đã tiếp nhận | Hoàn tất | Đích | Phản hồi chứa đúng mã sự kiện và trạng thái hoàn tất |
| Đã tiếp nhận | Cần xác nhận | Đích | Phản hồi là yêu cầu hỏi lại hợp lệ |
| Cần xác nhận | Đã gửi lựa chọn / Hết hạn | Người dùng / Đích | Người dùng chọn và callback trả 2xx / hết hạn hoặc callback trả 404, 410 |

## 2.2 Ma trận phân quyền

| Chức năng | Người dùng Miễn phí | Người dùng Cao cấp | Nhân viên (Doanh nghiệp) | Quản trị viên doanh nghiệp |
| --- | --- | --- | --- | --- |
| Tạo và sửa tác vụ nhanh | Có | Có | Theo cấu hình được phát | Có (khi tạo cấu hình phát) |
| Thêm kết nối | 1 kết nối | Nhiều | Qua mã QR | Có |
| Ghi nhận, xem lại, gửi | Có | Có | Có | Có |
| Mục chờ, lịch sử | Có | Có | Có | Có |
| Lắc máy, phím tắt | Có | Có | Có | Có |
| Hỏi lại, đọc phản hồi, AI trên máy | Không | Có | Có | Có |
| Sao lưu cấu hình mã hóa | Không | Có | Có | Có |
| Trang quản trị Gateway, thu hồi thiết bị | Không | Có (trên Gateway tự cài) | Không | Có |
| Nhập mẫu quy trình, Điền khóa | Có | Có | Không (nhận mẫu qua mã QR) | Có |

Với doanh nghiệp không có người kỹ thuật, nhóm triển khai giữ quyền của cột "Quản trị viên doanh nghiệp" theo thỏa thuận dịch vụ (BRD BR-34).

# 3. Đặc tả chi tiết chức năng

---

## 3.1 FR-01, FR-02: Mẫu tác vụ và tác vụ nhanh

| Mô tả & mục đích | Người dùng chọn một mẫu (ví dụ Hóa đơn, Ghi nhớ đồ, Thêm lịch) và tạo tác vụ nhanh của mình: đặt tên, biểu tượng, cách thu nhận, đích gửi, rồi ghim lên màn hình chính. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-01, BR-07; UC-01; US-01, US-02 |
| Điều kiện tiên quyết | Ứng dụng đã cài. Nếu muốn gửi lên đích: có ít nhất một kết nối (có thể thêm sau). |
| Kích hoạt | Chạm "Thêm mẫu" trên màn hình chính, hoặc mở thư viện mẫu. |
| Hậu điều kiện | Tác vụ được lưu và hiện trên dải tác vụ của màn hình chính nếu được ghim. |

### Luồng chính
1. Người dùng mở thư viện mẫu; hệ thống liệt kê mẫu kèm mô tả nội dung thu nhận và đích phù hợp.
2. Người dùng chọn một mẫu; hệ thống mở trình tạo tác vụ với giá trị mặc định của mẫu.
3. Người dùng sửa tên, biểu tượng, cách thu nhận, bật/tắt xem lại trước khi gửi, chọn kết nối.
4. Người dùng bấm Lưu; hệ thống kiểm tra trường bắt buộc và lưu tác vụ.
5. Hệ thống quay về màn hình chính; tác vụ mới hiện trên dải tác vụ.

### Luồng thay thế
- A1 – Sửa tác vụ: người dùng chạm biểu tượng bút trên tác vụ, sửa và lưu.
- A2 – Chưa có kết nối: hệ thống cho lưu tác vụ; khi gửi sẽ đề nghị thêm kết nối hoặc lưu trên máy.

### Luồng ngoại lệ
- E1 – Tên trống: hệ thống không cho lưu, đánh dấu trường Tên.

### Quy tắc nghiệp vụ
- Mẫu chỉ là điểm bắt đầu; xử lý nghiệp vụ do quy trình đích quyết định (BRD mục 6.4).
- Gói Miễn phí chỉ chọn được kết nối duy nhất đang có (BRL-09, FR-34).

### Đặc tả màn hình & trường dữ liệu

| Trường | Kiểu | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Tên tác vụ | Ô nhập | Có | 1–60 ký tự; mặc định là tên mẫu |
| Biểu tượng | Bộ chọn | Có | Mặc định theo mẫu |
| Cách thu nhận | Lựa chọn | Có | Ảnh / Giọng nói / Chữ, theo mẫu |
| Xem lại trước khi gửi | Công tắc | Có | Mặc định bật |
| Kết nối đích | Bộ chọn | Không | Mặc định: kết nối mặc định |
| Ghim lên màn hình chính | Công tắc | Không | Mặc định bật |

### Tiêu chí chấp nhận
- Cho trước người dùng mới cài ứng dụng, Khi chọn một mẫu và bấm Lưu với giá trị mặc định, Thì tác vụ hiện trên màn hình chính và toàn bộ thao tác hoàn thành trong 3 phút (NFR-08).
- Cho trước một tác vụ đã ghim, Khi người dùng chạm vào nó trên màn hình chính, Thì màn hình thu nhận của tác vụ mở ra (tối đa 2 lần chạm tính từ màn hình chính, FR-07).

---

## 3.2 FR-03, FR-04, FR-26: Kết nối, kiểm tra kết nối và chính sách địa chỉ

| Mô tả & mục đích | Người dùng khai báo nơi nhận dữ liệu (webhook Make, n8n, Zapier, URL riêng, hoặc Gateway), ứng dụng sinh khóa ký, cất bí mật vào Keystore, gửi thử và cho biết kết nối có hoạt động không. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-02, BR-18, BR-19; UC-02; US-03, US-04 |
| Điều kiện tiên quyết | Người dùng có URL đích. |
| Kích hoạt | Cài đặt → Kết nối → Thêm kết nối. |
| Hậu điều kiện | Kết nối được lưu, bí mật nằm trong Keystore, có kết quả gửi thử và đèn trạng thái. |

### Luồng chính
1. Người dùng nhập tên, chọn nhà cung cấp, dán URL, nhập header xác thực nếu có.
2. Hệ thống phân loại URL (FR-26): HTTPS → tiếp tục; HTTP nội bộ → hỏi xác nhận; HTTP công cộng hoặc sai định dạng → báo lỗi, không lưu.
3. Hệ thống sinh khóa ký ngẫu nhiên 32 byte nếu người dùng không nhập.
4. Người dùng bấm Lưu; hệ thống cất header xác thực và khóa ký vào Keystore, cấu hình chỉ giữ dấu tham chiếu.
5. Hệ thống tự gửi request ping có chữ ký (`event_type: ping`) và hiển thị kết quả.
6. Đèn trạng thái của kết nối chuyển sang màu tương ứng.

### Luồng thay thế
- A1 – Gửi thử lại: người dùng bấm "Gửi thử" bất kỳ lúc nào.
- A2 – Định dạng multipart: người dùng bật gửi ảnh dạng multipart; chữ ký tính trên phần metadata.

### Luồng ngoại lệ
- E1 – Ping lỗi: hệ thống vẫn lưu kết nối, hiển thị lỗi và đèn đỏ.

### Quy tắc nghiệp vụ
- BRL-06: chữ ký tính trên thời điểm gửi và đúng nội dung gửi.
- Khóa ký và giá trị header xác thực không bao giờ hiển thị lại đầy đủ hay ghi vào nhật ký.

### Đặc tả màn hình & trường dữ liệu

| Trường | Kiểu | Bắt buộc | Ràng buộc / Mặc định |
| --- | --- | --- | --- |
| Tên kết nối | Ô nhập | Có | 1–100 ký tự |
| Nhà cung cấp | Lựa chọn | Có | Make / n8n / Zapier / Gateway / Khác |
| URL | Ô nhập | Có | Theo FR-26 |
| Header xác thực (tên, giá trị) | Ô nhập | Không | Giá trị lưu trong Keystore |
| Khóa ký | Ô nhập ẩn | Có | Tự sinh 32 byte base64url nếu trống |
| Gửi ảnh dạng multipart | Công tắc | Không | Mặc định tắt (JSON) |

| Đèn trạng thái | Điều kiện |
| --- | --- |
| Xanh – ổn | Lần gửi gần nhất tới kết nối thành công |
| Vàng – có mục chờ | Còn mục chờ gửi lại tới kết nối |
| Đỏ – lỗi | Lần gửi gần nhất lỗi và không còn tự gửi |
| Xám – chưa kiểm tra | Chưa có lần gửi nào |

### Thông báo hệ thống

| Mã | Nội dung | Điều kiện |
| --- | --- | --- |
| MSG_LAN_HTTP | Kết nối HTTP không mã hóa? Địa chỉ này nằm trong mạng nội bộ nhưng dùng HTTP, nên dữ liệu đi trên mạng không được mã hóa đường truyền. Chỉ tiếp tục nếu bạn tin cậy mạng này. | URL HTTP nội bộ |
| ERR_HTTP_PUBLIC | Địa chỉ công cộng phải dùng HTTPS. | URL HTTP công cộng |
| MSG_PING_OK | Đã kết nối và gửi thử thành công. | Ping trả 2xx |

### Tiêu chí chấp nhận
- Cho trước URL `http://` tới địa chỉ công cộng, Khi bấm Lưu, Thì kết nối không được lưu và hiển thị ERR_HTTP_PUBLIC.
- Cho trước kết nối vừa lưu, Khi đọc bộ nhớ cấu hình của ứng dụng, Thì không thấy giá trị khóa ký hay header xác thực dạng văn bản thường.
- Cho trước đích kiểm chữ ký bằng đúng khóa, Khi ứng dụng gửi ping, Thì đích xác thực được chữ ký.

---

## 3.3 FR-05: Ghép nối bằng mã QR

| Mô tả & mục đích | Người dùng quét mã QR (hoặc mở liên kết) do người dựng quy trình hay quản trị viên cung cấp để thêm kết nối mà không phải gõ URL và khóa. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-03; UC-03; US-05 |
| Điều kiện tiên quyết | Thiết bị có Google Play Services (để quét) hoặc người dùng mở liên kết `evesense://pair`. |
| Kích hoạt | Bấm "Quét QR" trong Cài đặt → Kết nối, hoặc mở liên kết ghép nối. |
| Hậu điều kiện | Kết nối mới được lưu sau xác nhận và đã gửi ping. |

> Bản draw.io chỉnh sửa được: [FRS_BPMN_Ghep_noi_QR_Co_mau.drawio](draw.io/FRS_BPMN_Ghep_noi_QR_Co_mau.drawio) · [bản đơn sắc](draw.io/FRS_BPMN_Ghep_noi_QR.drawio).

![Sơ đồ BPMN – Ghép nối Gateway bằng QR](images/FRS_BPMN_Ghep_noi_QR_Co_mau.png)

*Hình 1 – Sơ đồ BPMN – Ghép nối Gateway bằng QR*

### Luồng chính
1. Hệ thống mở trình quét QR; người dùng quét mã.
2. Hệ thống giải mã liên kết `evesense://pair?d=<base64url(JSON)>` và kiểm tra: `v = 1`, chưa hết hạn (`exp`), URL hợp lệ theo FR-26, khóa ký ≥ 32 byte.
3. Hệ thống hiển thị bảng ghép nối: tên, máy chủ đích, dữ liệu sẽ gửi, cảnh báo nếu là HTTP nội bộ.
4. Người dùng bấm "Kết nối".
5. Hệ thống cất khóa vào Keystore, lưu kết nối, gửi ping và hiển thị kết quả.

### Luồng thay thế
- A1 – Mở bằng liên kết: ứng dụng nhận liên kết khi được mở hoặc đang chạy và đi tiếp từ bước 2.
- A2 – Người dùng bấm Hủy ở bước 4: không lưu gì.

### Luồng ngoại lệ
- E1 – Mã không hợp lệ: hiển thị lỗi tương ứng, không lưu gì.
- E2 – Máy không có trình quét: hiển thị hướng dẫn quét bằng ứng dụng Camera.

### Quy tắc nghiệp vụ
- BRL-08: chỉ lưu sau khi người dùng xem đích và xác nhận.

### Thông báo hệ thống

| Mã | Nội dung | Điều kiện |
| --- | --- | --- |
| notPairingLink | Mã QR này không phải mã ghép nối EveSense. | Không đúng tiền tố liên kết |
| invalidPayload | Mã QR không hợp lệ. Không có gì được lưu. | Không giải mã được |
| unsupportedVersion | Mã QR thuộc phiên bản app chưa hỗ trợ. Không có gì được lưu. | `v` khác 1 |
| expired | Mã QR đã hết hạn. Hãy tạo mã mới. | Quá `exp` |
| invalidUrl | Địa chỉ webhook trong mã QR không hợp lệ. | URL sai |
| httpPublic | Mã QR trỏ tới địa chỉ công cộng không dùng HTTPS nên bị từ chối. | HTTP công cộng |
| invalidSecret | Secret trong mã QR quá ngắn (cần ≥ 32 byte). | Khóa ngắn |
| connected | Đã kết nối và gửi thử thành công. | Ping 2xx |

### Tiêu chí chấp nhận
- Cho trước mã QR hợp lệ trỏ tới HTTPS, Khi quét và bấm Kết nối, Thì kết nối được lưu và ping có chữ ký bằng khóa trong mã, toàn bộ trong 2 phút (BO-04).
- Cho trước mã QR đã hết hạn, Khi quét, Thì hiển thị "Mã QR đã hết hạn. Hãy tạo mã mới." và danh sách kết nối không đổi.

---

## 3.4 FR-07 – FR-11: Ghi nhận và xem lại

| Mô tả & mục đích | Người dùng mở tác vụ, chụp ảnh, nói hoặc viết, xem lại rồi xác nhận gửi. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-05, BR-06, BR-07; UC-04; US-06 – US-09 |
| Điều kiện tiên quyết | Đã cấp quyền camera hoặc micro nếu dùng. |
| Kích hoạt | Chạm một tác vụ hoặc một nút Ghi âm / Chụp ảnh / Viết lời nhắn trên màn hình chính. |
| Hậu điều kiện | Nội dung đã được xác nhận và chuyển sang gửi (mục 3.5), hoặc lưu trên máy, hoặc bỏ. |

### Luồng chính
1. Người dùng chạm tác vụ; hệ thống mở màn trò chuyện ghi nhận (mục 3.11) theo cấu hình tác vụ, hiển thị đích gửi.
2. Người dùng chụp ảnh, nói, hoặc nhập chữ. Ảnh được nén WebP dưới 300 KB và tính SHA-256; giọng nói được chuyển thành chữ và điền vào ô ghi chú.
3. Hệ thống hiển thị phần xem lại: ảnh thu nhỏ, nội dung chữ, đích.
4. Người dùng sửa nếu cần và bấm "Xác nhận gửi".
5. Hệ thống chuyển nội dung sang luồng gửi (mục 3.5).

### Luồng thay thế
- A1 – Tác vụ tắt xem lại: bỏ bước 3–4, gửi ngay sau khi thu nhận.
- A2 – Thu nhận lại: người dùng chụp hoặc nói lại trước khi gửi.

### Luồng ngoại lệ
- E1 – Chưa cấp quyền camera/micro: hiển thị yêu cầu quyền kèm nút mở Cài đặt.
- E2 – Đóng bảng khi có nội dung chưa gửi: hỏi "Bỏ bản nháp chưa gửi?" với hai lựa chọn Tiếp tục sửa / Bỏ bản nháp.

### Quy tắc nghiệp vụ
- BRL-05: ảnh dưới 300 KB, kèm SHA-256.
- BRL-11: gợi ý của AI chỉ điền vào bản nháp, người dùng luôn thấy trước khi gửi.

### Đặc tả màn hình & trường dữ liệu

| Trường / Điều khiển | Kiểu | Bắt buộc | Ràng buộc |
| --- | --- | --- | --- |
| Đích gửi | Nhãn | Có | Tên kết nối, hoặc "Lưu trên thiết bị" |
| Ảnh | Ảnh thu nhỏ | Theo tác vụ | Tối đa theo cấu hình tác vụ |
| Nội dung / ghi chú | Ô nhập nhiều dòng | Theo tác vụ | Nhận chữ từ giọng nói |
| Nút Ghi âm | Nút biểu tượng | Không | Giữ để nói hoặc chạm để bắt đầu/dừng |
| Hủy / Xác nhận gửi | Nút | Có | Xác nhận gửi bị vô hiệu khi chưa có nội dung |

### Tiêu chí chấp nhận
- Cho trước tác vụ ảnh + ghi chú có xem lại, Khi người dùng chụp, gõ một dòng và bấm Xác nhận gửi, Thì thời gian từ lúc chạm tác vụ đến lúc gửi không quá 10 giây (BO-01).
- Cho trước ảnh gốc 8 MB, Khi chụp xong, Thì ảnh gửi đi dưới 300 KB và có giá trị SHA-256 khớp nội dung ảnh.

---

## 3.5 FR-14 – FR-16, FR-24: Gửi có chữ ký, hàng đợi và tự gửi lại

| Mô tả & mục đích | Bảo đảm mỗi lần gửi đã xác nhận không bị mất và không bị trùng, kể cả khi mất mạng hoặc ứng dụng bị đóng. |
| --- | --- |
| Tác nhân | Ứng dụng (tự động); người dùng (gửi lại thủ công) |
| Truy vết | BR-09, BR-10, BR-17; UC-04, UC-06; US-10 – US-12 |
| Điều kiện tiên quyết | Nội dung đã xác nhận gửi; có kết nối đích. |
| Kích hoạt | Người dùng xác nhận gửi; hoặc đến giờ tự gửi lại khi ứng dụng đang mở. |
| Hậu điều kiện | Đích trả 2xx và mục được xóa khỏi hàng đợi; hoặc mục ở trạng thái Chờ gửi lại / Lỗi cần xử lý. |

> Bản draw.io chỉnh sửa được: [FRS_BPMN_Gui_ban_ghi_Co_mau.drawio](draw.io/FRS_BPMN_Gui_ban_ghi_Co_mau.drawio) · [bản đơn sắc](draw.io/FRS_BPMN_Gui_ban_ghi.drawio).

![Sơ đồ BPMN – Ghi nhận và gửi một bản ghi](images/FRS_BPMN_Gui_ban_ghi_Co_mau.png)

*Hình 2 – Sơ đồ BPMN – Ghi nhận và gửi một bản ghi*

### Luồng chính
1. Hệ thống gán mã sự kiện (nếu chưa có) và ghi mục vào hàng đợi với trạng thái "đang gửi".
2. Hệ thống tạo nội dung gửi: JSON gồm `event_id`, `event_type: capture`, tác vụ, ghi chú, metadata ảnh; với Gateway thì bọc trong phong bì AES-256-GCM.
3. Hệ thống tính chữ ký trên `timestamp + "." + nội dung` và gắn ba header `X-EveSense-*` (FR-24).
4. Hệ thống gửi POST, chờ phản hồi tối đa 30 giây (gửi thử kết nối: 10 giây) theo NFR-03.
5. Đích trả 2xx: hệ thống xóa mục khỏi hàng đợi, ghi lịch sử, xử lý phản hồi (mục 3.7).

### Luồng thay thế
- A1 – Lỗi tạm thời (lỗi mạng, hết giờ, 408, 429, 5xx): mục chuyển sang "chờ gửi lại" với thời điểm thử tiếp theo giãn cách 5 giây, 30 giây, 2 phút, 10 phút, 1 giờ; nếu đích gửi `Retry-After` thì dùng giá trị lớn hơn.
- A2 – Đến giờ thử tiếp khi ứng dụng đang mở: hệ thống gửi lại theo thứ tự cũ trước, cùng mã sự kiện.
- A3 – Mở lại ứng dụng sau khi bị đóng giữa chừng: mục kẹt ở "đang gửi" được chuyển về "chờ gửi lại".

### Luồng ngoại lệ
- E1 – 4xx khác 408/429, hoặc hết 5 lượt tự thử: mục chuyển sang "lỗi cần xử lý", chờ người dùng.
- E2 – Không ghi được vào hàng đợi: hệ thống không gửi và báo lỗi, để không có lần gửi nào nằm ngoài hàng đợi.

### Quy tắc nghiệp vụ
- BRL-02: gửi lại luôn dùng cùng mã sự kiện.
- BRL-04: chỉ tự gửi lại với lỗi tạm thời, tối đa 5 lần.
- Tự gửi lại chỉ chạy khi ứng dụng đang mở (hạn chế chạy nền của hệ điều hành).

### Thông báo hệ thống

| Mã | Nội dung | Điều kiện |
| --- | --- | --- |
| MSG_QUEUED | Máy chủ {provider} trả về HTTP {status}. Đã giữ trong hàng đợi và sẽ tự gửi lại. | A1 |
| MSG_AUTO_RETRY | Tự gửi lại lúc {time} (lần {attempt}/{max}) | Hiển thị ở mục chờ |
| MSG_FAILED_HTTP | Lỗi HTTP {status} · cần gửi lại thủ công | E1 |

### Tiêu chí chấp nhận
- Cho trước đích trả 503 kèm `Retry-After: 5`, Khi người dùng gửi rồi đích hoạt động lại, Thì ứng dụng tự gửi lại với cùng mã sự kiện và đích chỉ ghi một bản ghi.
- Cho trước đích trả 400, Khi người dùng gửi, Thì mục chuyển sang "lỗi cần xử lý" và không tự gửi lại.
- Cho trước đích kiểm chữ ký, Khi nhận request, Thì `HMAC_SHA256(khóa, timestamp + "." + body)` khớp header chữ ký và timestamp lệch dưới 5 giây so với giờ gửi.

---

## 3.6 FR-17, FR-18: Mục chờ và lịch sử hoạt động

| Mô tả & mục đích | Người dùng thấy lần gửi nào đã tới đâu, gửi lại hoặc xóa mục còn trên máy. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-11; UC-07; US-13, US-14 |
| Điều kiện tiên quyết | Có ít nhất một lần gửi hoặc mục lưu trên máy. |
| Kích hoạt | Mở tab Hoạt động. |
| Hậu điều kiện | Danh sách hiển thị đúng trạng thái hiện tại. |

### Luồng chính
1. Hệ thống hiển thị ba phần: Lần gửi (lịch sử), Hồ sơ, Trên máy (mục chờ và mục lưu trên máy), kèm số lượng.
2. Ở Lần gửi, người dùng lọc theo trạng thái (Tất cả, Cần xem lại, Chưa xác nhận, Hoàn tất) hoặc tìm kiếm.
3. Ở Trên máy, mỗi mục hiển thị tên tác vụ, thời điểm, trạng thái, số lần thử, giờ tự gửi tiếp.
4. Người dùng chọn một mục và bấm "Gửi lại lên cloud" hoặc "Xóa khỏi máy".
5. Khi hàng đợi hoặc lịch sử thay đổi (kể cả do tự gửi lại), danh sách tự làm mới.

### Luồng ngoại lệ
- E1 – Xóa: hệ thống hỏi "Xóa mục này?" và báo "Mục sẽ bị xóa vĩnh viễn khỏi máy và không thể khôi phục."
- E2 – Chưa có kết nối khi gửi lại: hiển thị "Chưa có kết nối cloud để gửi."

### Quy tắc nghiệp vụ
- BRL-01: xóa lịch sử trên ứng dụng không xóa bản ghi ở đích.
- Lịch sử chỉ lưu metadata (mã sự kiện, tác vụ, đích, thời điểm, trạng thái, mã HTTP), không lưu nội dung hay thông tin xác thực; tối đa 100 mục.

### Tiêu chí chấp nhận
- Cho trước một mục đang chờ gửi lại, Khi ứng dụng tự gửi thành công, Thì phần Lần gửi chuyển mục đó sang "Đã hoàn tất" hoặc "Đã tiếp nhận" mà người dùng không phải làm mới.
- Cho trước người dùng xóa toàn bộ lịch sử sau khi xác nhận, Khi mở lại tab, Thì danh sách trống và mục chờ trên máy không bị ảnh hưởng.

---

## 3.7 FR-20, FR-21: Phản hồi và hỏi lại

| Mô tả & mục đích | Hiển thị kết quả quy trình trả về; khi quy trình cần người dùng quyết định, hỏi lại ngay trên điện thoại và gửi lựa chọn về quy trình. |
| --- | --- |
| Tác nhân | Người dùng; quy trình đích |
| Truy vết | BR-13, BR-14; UC-04, UC-08; US-15, US-16 |
| Điều kiện tiên quyết | Đích trả 2xx kèm nội dung phản hồi. Hỏi lại: gói Cao cấp trở lên. |
| Kích hoạt | Ứng dụng nhận phản hồi của một lần gửi. |
| Hậu điều kiện | Trạng thái lần gửi được cập nhật; với hỏi lại: lựa chọn đã gửi, hoặc yêu cầu nằm ở "Chờ xác nhận", hoặc hết hạn. |

> Bản draw.io chỉnh sửa được: [FRS_BPMN_Hoi_lai_Co_mau.drawio](draw.io/FRS_BPMN_Hoi_lai_Co_mau.drawio) · [bản đơn sắc](draw.io/FRS_BPMN_Hoi_lai.drawio).

![Sơ đồ BPMN – Hỏi lại người dùng](images/FRS_BPMN_Hoi_lai_Co_mau.png)

*Hình 3 – Sơ đồ BPMN – Hỏi lại người dùng*

### Luồng chính (hỏi lại)
1. Đích trả JSON có `action: "confirm"`, `title`, `summary` (≤ 3 dòng), `options` (2–5 lựa chọn), `callback_url`, `timeout_seconds`.
2. Hệ thống kiểm tra lược đồ và địa chỉ callback (cùng máy chủ với kết nối; HTTPS, hoặc HTTP chỉ khi kết nối là HTTP nội bộ).
3. Hệ thống hiển thị bảng hỏi lại: tiêu đề, tên tác vụ, các dòng tóm tắt, nút lựa chọn, dòng đếm ngược, nút Hủy.
4. Người dùng chọn một lựa chọn.
5. Hệ thống gửi POST có chữ ký tới `callback_url` với `event_id`, `event_type: choice`, `option_id`, `chosen_at`; callback 2xx → "Đã gửi lựa chọn."

### Luồng thay thế
- A1 – Phản hồi thường (không hỏi lại): hiển thị lời phản hồi và trạng thái Đã tiếp nhận / Hoàn tất.
- A2 – Người dùng đóng bảng hoặc hết đếm ngược trên màn hình: yêu cầu chuyển vào mục "Chờ xác nhận" ở tab Hoạt động để trả lời sau.

### Luồng ngoại lệ
- E1 – Phản hồi sai lược đồ hoặc callback khác máy chủ: bỏ qua yêu cầu hỏi lại, coi lần gửi là đã tiếp nhận.
- E2 – Callback trả 404 hoặc 410: "Yêu cầu đã hết hạn ở phía workflow."
- E3 – Callback lỗi khác: "Chưa gửi được lựa chọn. Bạn có thể thử lại."

### Quy tắc nghiệp vụ
- BRL-07: ứng dụng không tự chọn thay người dùng.
- Bản v1.0: thời gian chờ trên màn hình tối đa 15 giây.

### Thông báo hệ thống

| Mã | Nội dung | Điều kiện |
| --- | --- | --- |
| hitl.countdown | Tự đóng sau {seconds} giây; bạn có thể trả lời sau ở Hoạt động. | Bảng đang mở |
| hitl.outcome.sent | Đã gửi lựa chọn. | Callback 2xx |
| hitl.outcome.expired | Yêu cầu đã hết hạn ở phía workflow. | 404 / 410 |
| hitl.outcome.failed | Chưa gửi được lựa chọn. Bạn có thể thử lại. | Lỗi khác |

### Tiêu chí chấp nhận
- Cho trước đích trả yêu cầu hỏi lại hợp lệ, Khi người dùng chọn "Tiếp khách", Thì callback nhận `option_id` tương ứng với chữ ký hợp lệ và cùng mã sự kiện của lần gửi.
- Cho trước `callback_url` khác máy chủ với kết nối, Khi nhận phản hồi, Thì không hiển thị bảng hỏi lại.

---

## 3.8 FR-12, FR-13: Kích hoạt bằng lắc máy và phím tắt

| Mô tả & mục đích | Người dùng mở tác vụ đã gán mà không cần tìm trên màn hình, ví dụ khi đang bận tay. |
| --- | --- |
| Tác nhân | Mọi người dùng (từ gói Miễn phí) |
| Truy vết | BR-08; UC-05; US-17, US-18 |
| Điều kiện tiên quyết | Đã gán tác vụ cho cử chỉ lắc hoặc phím tắt; ứng dụng đang mở ở màn hình chính, không có bảng nào đang mở. |
| Kích hoạt | Lắc máy, hoặc dùng phím tắt. |
| Hậu điều kiện | Bảng thu nhận của tác vụ đã gán được mở. |

### Luồng chính
1. Người dùng gán tác vụ và chọn độ nhạy (thấp, vừa, cao) trong Cài đặt → Cử chỉ & giọng nói.
2. Người dùng lắc máy.
3. Hệ thống nhận sự kiện từ cảm biến gia tốc, áp dụng khoảng nghỉ 1,2 giây chống kích hoạt lặp, mở tác vụ đã gán.

### Luồng ngoại lệ
- E1 – Máy không có cảm biến gia tốc: không lắng nghe cử chỉ lắc; tác vụ vẫn mở được bằng chạm hoặc phím tắt.

### Tiêu chí chấp nhận
- Cho trước tác vụ đã gán cho cử chỉ lắc, Khi người dùng lắc máy ở màn hình chính, Thì đúng tác vụ đó mở ra một lần, không mở trùng.

---

## 3.9 FR-28 – FR-32: Gateway và quản lý thiết bị

| Mô tả & mục đích | Doanh nghiệp tự chạy Gateway để nhận dữ liệu mã hóa từ thiết bị, kiểm tra và chuyển vào quy trình nội bộ; quản trị viên quản lý thiết bị. |
| --- | --- |
| Tác nhân | Gateway; quản trị viên doanh nghiệp |
| Truy vết | BR-21, BR-22; UC-11, UC-12; US-23 – US-26 |
| Điều kiện tiên quyết | Gateway chạy bằng Docker Compose với khóa mã hóa, khóa ký (tùy chọn), token quản trị, URL quy trình nội bộ trong biến môi trường. |
| Kích hoạt | Thiết bị gửi request; hoặc quản trị viên mở trang quản trị. |
| Hậu điều kiện | Request hợp lệ được chuyển tiếp; request không hợp lệ bị từ chối với lý do. |

### Luồng chính (tiếp nhận)
1. Gateway nhận POST chứa phong bì `evesense-aead-v1`.
2. Gateway xác thực mã thiết bị và token; thiết bị đã thu hồi bị từ chối.
3. Nếu có cấu hình khóa ký: kiểm chữ ký bằng khóa riêng của thiết bị (kết nối tạo tay bằng token quản trị dùng khóa gốc), so sánh thời gian hằng số.
4. Gateway mở phong bì AES-256-GCM với dữ liệu xác thực `protocol|eventId|timestamp|nonce`.
5. Gateway từ chối request có `destinationWebhook`, lệch thời gian quá 5 phút hoặc dùng lại nonce.
6. Mã sự kiện đã chuyển tiếp thành công thì trả kết quả "đã xử lý", không chuyển tiếp lần nữa.
7. Gateway chuyển dữ liệu tới quy trình nội bộ cấu hình trên máy chủ, ghi nhật ký và trả kết quả về thiết bị.

### Luồng quản trị
1. Quản trị viên mở trang quản trị, nhập token quản trị cho phiên.
2. Trang hiển thị danh sách thiết bị: tên, trạng thái, thời điểm ghép nối, lần gửi gần nhất.
3. Quản trị viên thu hồi qua API `POST /v1/admin/devices/revoke` (trang quản trị chưa có nút); Gateway từ chối mọi request sau đó từ thiết bị này (BRL-10). Trạng thái thu hồi còn nguyên sau khi khởi động lại.

### Luồng ngoại lệ
- E1 – Sai token, thiết bị bị thu hồi hoặc sai chữ ký: 401. Lệch thời gian, nonce lặp hoặc có `destinationWebhook`: 400.
- E2 – Định dạng cũ hoặc giải mã thất bại: từ chối, không chuyển tiếp.
- E3 – Thiếu khóa mã hóa: 503, ghi nhật ký cấu hình thiếu.
- E4 – Trùng mã sự kiện đã chuyển tiếp: trả "đã xử lý", không chuyển tiếp lần thứ hai.
- E5 – Chuyển tiếp thất bại: Gateway trả 502 và không đánh dấu đã xử lý; điện thoại giữ bản ghi và tự gửi lại.
- E6 – Tệp trạng thái hỏng: Gateway dừng khi khởi động.

### Tiêu chí chấp nhận
- Cho trước request có chữ ký sai, Khi gửi tới Gateway, Thì nhận 401 và quy trình nội bộ không nhận được gì.
- Cho trước cùng một phong bì gửi hai lần, Khi Gateway xử lý, Thì quy trình nội bộ chỉ nhận một lần.
- Cho trước thiết bị vừa bị thu hồi, Khi Gateway khởi động lại và thiết bị gửi request, Thì Gateway vẫn từ chối.
- Cho trước request dùng khóa của thiết bị khác, Khi gửi tới Gateway, Thì bị từ chối.
- Cho trước quy trình nội bộ đang lỗi, Khi thiết bị gửi, Thì bản ghi vẫn nằm trong hàng đợi trên điện thoại.
- Cho trước Gateway khởi chạy không có token quản trị, Khi gọi API quản trị, Thì bị từ chối (FR-31, FR-32).

---

## 3.10 FR-34, FR-35: Gói và mã kích hoạt

| Mô tả & mục đích | Mở tính năng theo gói Miễn phí, Cao cấp, Doanh nghiệp; kích hoạt gói bằng mã. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-24, BR-25; UC-13; US-27, US-28 |
| Điều kiện tiên quyết | Người dùng có mã kích hoạt (gói trả phí). |
| Kích hoạt | Cài đặt → Gói → Nhập mã kích hoạt. |
| Hậu điều kiện | Gói và ngày hết hạn được lưu; tính năng tương ứng được mở. |

### Luồng chính
1. Người dùng nhập mã kích hoạt.
2. Hệ thống kiểm tra mã và lưu gói, ngày hết hạn.
3. Hệ thống mở các tính năng của gói theo SRS mục 2.2.

### Luồng thay thế
- A1 – Gói hết hạn: khóa tính năng của gói, giữ nguyên cấu hình và lịch sử; kết nối vượt giới hạn gói Miễn phí vẫn hiển thị nhưng chỉ kết nối mặc định được dùng để gửi.

### Luồng ngoại lệ
- E1 – Mã sai hoặc đã dùng: báo lỗi, không đổi gói hiện tại.

### Quy tắc nghiệp vụ
- BRL-09.
- Cách sinh và kiểm tra mã kích hoạt cần chốt khi thiết kế [ĐX].

### Tiêu chí chấp nhận
- Cho trước gói Cao cấp vừa hết hạn, Khi mở ứng dụng, Thì mọi tác vụ, kết nối và lịch sử còn nguyên, hỏi lại, đọc phản hồi và AI trên máy bị khóa, và chạm vào tác vụ vẫn hoạt động.

---

## 3.11 FR-36 – FR-43: Trò chuyện ghi nhận, cách gửi, lưu hồ sơ và widget

| Mô tả & mục đích | Người dùng soạn một bản ghi gồm nhiều thành phần trong một màn hội thoại, rồi quyết định gửi đi đâu và lúc nào. |
| --- | --- |
| Tác nhân | Mọi người dùng |
| Truy vết | BR-06, BR-07, BR-08, BR-26, BR-27, BR-28; UC-04, UC-05; US-32 – US-36 |
| Thiết kế màn hình | [06_FDD mục 2](06_FDD_EveSense.md) |

| Mã FR | Chức năng | Hành vi và ràng buộc |
| --- | --- | --- |
| FR-36 | Trường có cấu trúc theo mẫu | Thẻ bản nháp hiển thị các trường có cấu trúc tương ứng với mẫu tác vụ đang chọn (ví dụ mẫu Ghi lỗi: Tên/Mã lỗi, Mức độ, Khu vực; mẫu Đối tác: Tên đối tác, Nội dung chính, Hạn xử lý; mẫu Thu chi: Loại, Số tiền, Danh mục, Chia khoản…) và cho phép thêm tối đa 6 trường tự đặt. |
| FR-37 | Đính kèm và xử lý ảnh | Máy ảnh, thư viện, tài liệu, vị trí, quét chữ từ ảnh; xoay, cắt, che, vẽ trên ảnh. Tối đa 3 tệp, mỗi tệp 2 MB. Lỗi xử lý ảnh thì giữ ảnh gốc. |
| FR-38 | Giọng nói và rảnh tay | Chạm mic: nói thành chữ. Giữ 300 ms: ghi âm; vuốt lên: khóa; vuốt trái: bỏ. Chế độ rảnh tay gom lời nói vào bản nháp và không tự gửi. |
| FR-39 | Bắt đầu nhanh | Màn trống có 6 gợi ý, làm lại như lần trước, tiếp tục bản nháp dở; gõ `/` chọn mẫu (`/chi`, `/cat`, `/lich`, `/nhatky`, `/hoso`, `/suco`). |
| FR-40 | Chọn cách gửi | Gửi ngay; hẹn giờ (sau 1 giờ, 20:00, 08:00 hôm sau); khi có Wi-Fi; gửi nhiều nơi; chỉ lưu trên máy; gửi bản đã che dãy số dài (giữ 3 số cuối, không che số tiền). Hẹn giờ và Wi-Fi chỉ chạy khi ứng dụng đang mở. |
| FR-41 | Lịch sử soạn và thao tác tin nhắn | Tìm và lọc Nháp / Đã gửi / Đã ghim. Trên tin nhắn: sao chép, nghe đọc, ghim vào bản nháp, chuyển thành lịch hẹn, nhắc, tách ghi chép, sửa, xóa có xác nhận. |
| FR-42 | Lưu hồ sơ minh chứng | Tác vụ bật lưu hồ sơ thì giữ hội thoại, ảnh, tệp trên máy hoặc gửi kèm lên đích; xem, chia sẻ, xóa. Giới hạn 256 MB trên máy. Đây là bản minh chứng, không thay kho dữ liệu của hệ thống đích (BRL-01). |
| FR-43 | Widget màn hình chính | Lối tắt mở nhanh chụp ảnh, ghi âm, viết lời nhắn hoặc tác vụ đã ghim; chỉ bắt đầu thu nhận sau khi ứng dụng đã hiển thị trên màn hình. |

### Luồng ngoại lệ
- E1 – Thiếu quyền micro hoặc gói nhận diện ngoại tuyến: báo lỗi, giữ nguyên bản nháp.
- E2 – Đang gửi: không cho đóng màn.
- E3 – Đóng khi còn nội dung chưa gửi: hỏi giữ hay bỏ.

### Tiêu chí chấp nhận
- Cho trước bản nháp đã nhập, Khi đóng màn và chọn giữ rồi mở lại, Thì chữ, trường và ảnh còn nguyên.
- Cho trước nội dung có số tài khoản và số tiền, Khi chọn gửi bản đã che, Thì số tài khoản chỉ còn 3 số cuối, số tiền giữ nguyên.
- Cho trước bản ghi hẹn giờ, Khi ứng dụng đang mở và đến giờ, Thì bản ghi được gửi đúng một lần.

---

## 3.12 FR-44 – FR-52: Nhận chia sẻ, trò chuyện với AI, mẫu quy trình và bộ định tuyến

| Mô tả & mục đích | Cho nhân viên đưa nội dung vào nhanh từ nhiều nguồn, trò chuyện với quy trình AI để bổ sung thông tin còn thiếu, và cho nhóm triển khai phát quy trình mẫu an toàn. |
| --- | --- |
| Tác nhân | Người dùng; nhóm triển khai / quản trị viên (FR-50, FR-52); quy trình mẫu (FR-52) |
| Truy vết | BR-27, BR-29 – BR-33; UC-01, UC-04, UC-07; US-37 – US-44 |
| Điều kiện tiên quyết | Có ít nhất một kết nối (trừ FR-44, FR-50, FR-51). |
| Hậu điều kiện | Nội dung vào bản nháp hoặc được gửi tới đúng nơi nhận; mẫu nhập vào không chứa bí mật. |

| Mã FR | Chức năng | Hành vi và ràng buộc |
| --- | --- | --- |
| FR-44 | Nhận nội dung chia sẻ | Android: người dùng chọn Chia sẻ → EveSense; ứng dụng mở màn trò chuyện với bản nháp chứa chữ và tệp, hiện "Đã đưa nội dung chia sẻ vào bản nháp. Xem lại rồi hãy gửi." Không tự gửi. Chữ tối đa 4.000 ký tự (phần thừa bị cắt); tối đa 1 ảnh và 3 tệp, mỗi tệp ≤ 2 MB; phần bị bỏ qua được báo kèm lý do. |
| FR-45 | Chọn nơi nhận | Tùy chọn → Nơi nhận: chọn một kết nối hoặc "Chỉ lưu trên máy" cho lần gửi này; mặc định là kết nối của tác vụ; lựa chọn không sửa cấu hình tác vụ. |
| FR-46 | Trò chuyện nhiều lượt | Lần gửi kèm mảng lịch sử tối đa 6 lượt gần nhất đã gửi tới cùng kết nối; mỗi lượt cắt còn 1.000 ký tự; dãy 9 – 19 chữ số được che, giữ 3 số cuối. Không gửi lịch sử khi chỉ lưu trên máy hoặc khi gửi tới kết nối khác. |
| FR-47 | Câu hỏi bổ sung của AI | Phản hồi có `status: REVIEW_REQUIRED`: hiển thị `aiReply` thành tin nhắn của AI kèm tối đa 4 gợi ý, mỗi gợi ý ≤ 60 ký tự (phần thừa bị bỏ). Chạm gợi ý hoặc gõ câu trả lời thì gửi lại tới cùng kết nối như một lượt mới (FR-46 áp dụng). Khác với hỏi lại có `callback_url` (FR-21). |
| FR-48 | Hội thoại liên tục | Tùy chọn trong chế độ rảnh tay. Sau lần gửi thành công: đọc phản hồi (FR-22), rồi mở micro nghe thêm một lượt; mỗi lượt vẫn cần xác nhận gửi; im lặng 30 giây thì tắt micro. |
| FR-49 | Xuất quy trình mẫu | Ở chi tiết mẫu có quy trình kèm theo, mục "Quy trình có sẵn": Sao chép JSON (dán vào n8n) hoặc Lưu file .json vào Tải xuống (nhập vào Make bằng Import Blueprint). |
| FR-50 | Nhập mẫu | "Nhập mẫu": chọn file hoặc dán JSON của Make hoặc n8n; tối đa khoảng 200 KB mỗi mẫu và 20 mẫu. Trước khi lưu, ứng dụng gỡ khóa, bí mật, địa chỉ webhook, tài khoản, mã thư mục / bảng tính và email, thay bằng chỗ trống có tên. "Điền khóa" điền giá trị người dùng nhập vào bản sao chép hoặc file xuất ra; ứng dụng không lưu giá trị đó. |
| FR-51 | Nhắc việc | Ở mục trên máy, "Nhắc tôi" gợi ý thời điểm từ cụm chữ trong nội dung (ví dụ "tối mai 7h" → 19:00 ngày mai), người dùng đổi được. Nhắc bằng thông báo cục bộ (Android); danh sách "Đang nhắc" hiện các lời nhắc sắp tới; không gửi lên máy chủ. |
| FR-52 | Bộ định tuyến AI (quy trình mẫu) | Chạy trong quy trình mẫu trên n8n hoặc Make, không chạy trong ứng dụng. Nhận nội dung (chữ, ảnh, lịch sử FR-46); gọi model AI có function calling với danh sách chức năng = danh sách việc của doanh nghiệp, mỗi chức năng có tham số bắt buộc. Kết quả: (a) chọn được chức năng, đủ tham số → chạy nhánh, trả trạng thái hoàn tất kèm `aiReply`; (b) chọn được chức năng, thiếu tham số → không ghi, trả `REVIEW_REQUIRED` với câu hỏi và gợi ý; (c) chào hỏi hoặc ngoài phạm vi → không ghi, trả `aiReply` ngắn kèm gợi ý việc có thể làm. Danh sách việc do nhóm triển khai cấu hình cho từng doanh nghiệp. |

### Luồng chính (bộ định tuyến, FR-52)
1. Nhân viên gửi "xong nhà chị Lan, thay tụ" kèm ảnh.
2. Quy trình mẫu kiểm tra chữ ký (FR-24), rồi gọi model AI với danh sách chức năng của doanh nghiệp.
3. Model chọn chức năng "báo xong ca"; thiếu tham số bắt buộc "số tiền thu".
4. Quy trình trả `REVIEW_REQUIRED` với câu hỏi "Đã thu bao nhiêu tiền?" và gợi ý "1.200.000 đ", "Chưa thu".
5. Ứng dụng hiển thị câu hỏi và gợi ý (FR-47); nhân viên chạm "1.200.000 đ".
6. Ứng dụng gửi lại tới cùng kết nối kèm lịch sử (FR-46); model đủ tham số, quy trình ghi một dòng vào sổ ca và trả "Đã ghi ca nhà chị Lan, thu 1.200.000 đ."

### Luồng thay thế
- A1 – Nội dung là lời chào hoặc ngoài công việc ("chào em", "hôm nay trời nóng quá"): quy trình không ghi gì, trả câu trả lời ngắn kèm gợi ý việc có thể làm.
- A2 – Nội dung khớp nhiều việc: model chọn một; nếu không chắc thì trả `REVIEW_REQUIRED` hỏi nhân viên chọn việc.

### Luồng ngoại lệ
- E1 – File nhập mẫu vượt khoảng 200 KB, không phải JSON của Make / n8n, hoặc đã đủ 20 mẫu: báo lỗi, không lưu.
- E2 – Nội dung chia sẻ không hợp lệ: cắt chữ, bỏ tệp thừa hoặc quá lớn, báo lý do.
- E3 – Model AI lỗi hoặc quá 30 giây: lần gửi chuyển sang chờ gửi lại theo mục 3.5; quy trình không ghi dữ liệu dở dang.
- E4 – Thiếu quyền thông báo khi đặt nhắc: yêu cầu quyền, không lưu lời nhắc nếu bị từ chối.

### Quy tắc nghiệp vụ
- BRL-12: bộ định tuyến chỉ ghi khi khớp một việc đã cấu hình và đủ tham số bắt buộc; chào hỏi, ngoài lề không bao giờ ghi.
- BRL-13: mẫu nhập vào không giữ bí mật; chi phí model AI do doanh nghiệp trả bằng khóa của mình.
- BRL-11: kết quả AI chỉ là gợi ý; nhân viên vẫn xem lại trước khi gửi.

### Tiêu chí chấp nhận
- Cho trước chữ 5.000 ký tự và 5 tệp chia sẻ từ ứng dụng khác, Khi chọn EveSense, Thì bản nháp có 4.000 ký tự, 1 ảnh, tối đa 3 tệp, có thông báo phần bị bỏ, và chưa gửi gì.
- Cho trước 3 lượt đã gửi tới kết nối A có số tài khoản 12 chữ số, Khi gửi lượt thứ 4 tới A, Thì lần gửi kèm 3 lượt với số tài khoản chỉ còn 3 số cuối; Khi gửi tới kết nối B, Thì không kèm lịch sử.
- Cho trước phản hồi `REVIEW_REQUIRED` có 6 gợi ý, Khi hiển thị, Thì chỉ có 4 gợi ý, mỗi gợi ý ≤ 60 ký tự.
- Cho trước file n8n 150 KB chứa khóa API và email, Khi Nhập mẫu, Thì mẫu mới có trong thư viện và dữ liệu lưu không còn khóa, email.
- Cho trước bộ định tuyến đã cấu hình 3 việc, Khi gửi "chào em", Thì nhận câu trả lời ngắn và sổ ca không có dòng mới.
- Cho trước việc "báo xong ca" bắt buộc số tiền, Khi gửi nội dung không có số tiền, Thì nhận câu hỏi bổ sung và sổ ca chỉ có dòng mới sau khi đã trả lời.

---

# 4. Các chức năng khác (đặc tả rút gọn)

| Mã FR | Chức năng | Hành vi | Gói |
| --- | --- | --- | --- |
| FR-06 | Nhiều kết nối | Lưu nhiều kết nối; mỗi tác vụ chọn một kết nối; tác vụ không chọn dùng kết nối mặc định. | Cao cấp |
| FR-19 | Lưu trên máy | Chế độ lưu trên thiết bị: lần ghi nhận được lưu ở mục Trên máy, không gọi mạng; người dùng gửi lên đích sau. | Miễn phí |
| FR-22 | Đọc phản hồi | Đọc phản hồi bằng dịch vụ đọc văn bản của hệ điều hành, theo ngôn ngữ của phản hồi; báo nếu máy thiếu giọng đọc ngôn ngữ đó. | Cao cấp |
| FR-23 | AI trên máy | Kiểm tra RAM và bộ nhớ; tải mô hình khi người dùng đồng ý và kiểm SHA-256; sinh phản hồi một câu; xóa mô hình được. | Cao cấp |
| FR-25 | Khóa trong Keystore | Bí mật kết nối lưu trong Keystore; cấu hình chỉ giữ dấu tham chiếu; lần đầu mở bản mới chuyển bí mật dạng văn bản thường vào Keystore và sinh khóa ký cho kết nối chưa có. | Miễn phí |
| FR-27 | Sao lưu mã hóa | Xuất file cấu hình mã hóa bằng mật khẩu ≥ 8 ký tự (PBKDF2-SHA256, AES-256-GCM); nhập sai mật khẩu báo "Sai mật khẩu hoặc bản sao đã bị sửa. Dữ liệu hiện tại chưa thay đổi." | Cao cấp |
| FR-33 | Phát cấu hình bằng QR | Gateway tạo link `evesense://pair?d=` chứa `provider: gateway`, `webhook_url`, `claim_url`, `invite_code` dùng một lần và `exp`, không chứa khóa. Ứng dụng gửi mã mời tới `claim_url` để nhận mã thiết bị, token, khóa mã hóa và khóa ký, rồi lưu kết nối Gateway. Còn thiếu: vẽ mã QR trên trang quản trị và phát kèm mẫu tác vụ. | Doanh nghiệp |

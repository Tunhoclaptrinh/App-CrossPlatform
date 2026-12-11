**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**SRS**

Đặc tả Yêu cầu Phần mềm (Software Requirements Specification) — EveSense (Gói Miễn phí, Cao cấp, Doanh nghiệp)

| Mã tài liệu | ES-AUTO-SRS-01 |
| --- | --- |
| Phiên bản | 3.1 |
| Ngày phát hành | 11/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 15/11/2026 | BA | Khởi tạo theo cấu trúc IEEE 830 / ISO/IEC/IEEE 29148 |
| 1.0 | 20/11/2026 | BA | Yêu cầu chức năng, phi chức năng, mô hình dữ liệu, ma trận truy vết |
| 1.1 | 20/11/2026 | BA | Tách 2 gói Cá nhân và Doanh nghiệp |
| 2.0 | 01/12/2026 | BA | Viết lại theo BRD v2.0: hệ thống là nút hành động, dữ liệu nghiệp vụ ở hệ thống đích. Đánh số lại FR-01 đến FR-35 theo BR mới, gắn gói. Bỏ sổ chi tiêu, kho thông tin, hashtag, chuyển chế độ, mở khóa sinh trắc học, mã PIN, OCR qua API và bảng tính tự điền cột. Đặc tả chi tiết use case chuyển hẳn sang tài liệu ES-AUTO-UC-01 để không trùng lặp. Thêm hiện trạng bản dựng vào ma trận truy vết. |
| 2.1 | 10/12/2026 | BA | Thêm FR-36 – FR-43 theo BR-26 – BR-28 và cập nhật giao diện, ma trận truy vết theo bản dựng ngày 10/12/2026. Cập nhật FR-29 – FR-32, mô hình dữ liệu Gateway và ma trận truy vết theo mã gia cố ngày 10/12/2026. |
| 3.0 | 11/12/2026 | BA | Đồng bộ với Business Case v3.0 và BRD v3.0: thêm FR-44 – FR-52 theo BR-27, BR-29 – BR-33 (nhận chia sẻ, chọn nơi nhận, trò chuyện nhiều lượt, câu hỏi bổ sung của AI, hội thoại liên tục, xuất và nhập mẫu quy trình, nhắc việc, bộ định tuyến AI); NFR-03 tách thời gian chờ gửi thử 10 giây và gửi ghi nhận 30 giây; thêm nhóm triển khai vào đặc điểm người dùng; cập nhật ma trận truy vết theo bản dựng ngày 11/12/2026. |
| 3.1 | 11/12/2026 | BA | Theo góp ý của nhóm: giữ 3 gói – Miễn phí (cá nhân, nút hành động, là sản phẩm gốc), Cao cấp (tính năng nâng cao cho cả cá nhân và doanh nghiệp), Doanh nghiệp (B2B: thiết lập quy trình tự động, hướng kinh doanh chính); đổi tên gói Cơ bản thành Miễn phí; bổ sung lại mô tả khái quát sản phẩm theo bản v2.x. Nội dung nghiệp vụ và tính năng giữ nguyên. |
| 3.1 | 12/12/2026 | BA | FR-12, FR-13 chuyển sang gói Miễn phí. Cập nhật sơ đồ ngữ cảnh, khối chức năng, nhóm thông tin theo tên gói Miễn phí và vai trò Người vận hành / Quản trị viên Gateway (từ gói Cao cấp). |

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

Tài liệu đặc tả những gì EveSense phải làm (yêu cầu chức năng) và phải đạt (hiệu năng, độ tin cậy, bảo mật, ràng buộc), làm căn cứ kỹ thuật chung của nhóm khi thiết kế, phát triển, kiểm thử và nghiệm thu. Người đọc: chủ sản phẩm, BA, người phát triển ứng dụng di động, người phát triển Gateway, người kiểm thử.

## 1.2 Phạm vi sản phẩm

EveSense gồm hai phần mềm:

1. **Ứng dụng di động EveSense** (Android trước, iOS sau): nút hành động (action node) để kích hoạt tác vụ, thu nhận ảnh, giọng nói, chữ, gửi có chữ ký tới quy trình đích, theo dõi trạng thái, hiển thị phản hồi và hỏi lại khi quy trình cần người dùng quyết định.
2. **EveSense Gateway** (gói Doanh nghiệp, doanh nghiệp tự cài): nhận dữ liệu mã hóa đầu cuối từ thiết bị, kiểm tra chữ ký và chống phát lại, chuyển tiếp vào quy trình nội bộ; quản lý thiết bị.

EveSense không lưu dữ liệu nghiệp vụ chính; dữ liệu đó thuộc hệ thống đích (BRD BRL-01). Tính năng được phân theo 3 gói Miễn phí, Cao cấp, Doanh nghiệp (BRD mục 4.1): gói Miễn phí là nút hành động cho cá nhân (sản phẩm gốc); gói Cao cấp thêm tính năng nâng cao cho cả cá nhân và doanh nghiệp; gói Doanh nghiệp (B2B, hướng kinh doanh chính) thêm Gateway, quản lý thiết bị và dịch vụ thiết lập quy trình tự động. Phạm vi chi tiết theo BRD ES-AUTO-BRD-01 v3.1, mục 4.

Ngoài hai phần mềm trên, nhóm cung cấp **quy trình mẫu** cho Make và n8n, trong đó có **bộ định tuyến AI** (FR-52). Quy trình mẫu chạy trên nền tảng tự động hóa, không chạy trong ứng dụng; SRS chỉ đặc tả hợp đồng dữ liệu giữa ứng dụng và quy trình mẫu. Dịch vụ triển khai và duy trì (BRD BR-34) là dịch vụ con người, không phải yêu cầu phần mềm.

## 1.3 Thuật ngữ và viết tắt

| Thuật ngữ | Giải thích |
| --- | --- |
| FR / NFR | Yêu cầu chức năng / phi chức năng |
| Mẫu tác vụ (Template) | Cấu hình sẵn cho một kịch bản: cần thu nhận gì, gửi đi đâu, phản hồi thế nào |
| Tác vụ nhanh (Quick Task) | Tác vụ người dùng tạo từ mẫu, đặt trên màn hình chính |
| Kết nối (Connection) | Đích gửi: URL webhook hoặc Gateway, kèm khóa ký và thông tin xác thực |
| Quy trình đích (Workflow) | Quy trình tự động hóa nhận dữ liệu (Make, n8n, Zapier, webhook riêng, quy trình nội bộ sau Gateway) |
| Hệ thống đích | Nơi lưu bản ghi nghiệp vụ chính |
| Mã sự kiện (event_id) | Mã duy nhất của một lần ghi nhận, giữ nguyên khi gửi lại |
| Hàng đợi (Outbox) | Danh sách lần gửi chưa được đích xác nhận, lưu bền trên máy |
| Hỏi lại (HITL) | Human-in-the-loop: quy trình yêu cầu người dùng xác nhận hoặc chọn |
| HMAC-SHA256 | Chữ ký request, tính trên `timestamp + "." + nội dung gửi` |
| AES-256-GCM | Mã hóa có xác thực dùng giữa ứng dụng và Gateway (giao thức `evesense-aead-v1`) |
| Keystore | Kho khóa bảo mật của Android |
| p95 | 95% số lần đo không vượt giá trị nêu |
| Bộ định tuyến AI | Bước đầu của quy trình mẫu: dùng function calling của model AI có sẵn để chọn một nhánh việc, trả lời ngắn khi chào hỏi hoặc ngoài lề, hỏi lại khi thiếu tham số |
| REVIEW_REQUIRED | Trạng thái quy trình trả về khi cần người dùng bổ sung thông tin, kèm câu hỏi (`aiReply`) và gợi ý trả lời |
| Nhóm triển khai | Nhóm dự án khi dựng, cài đặt và duy trì EveSense cho doanh nghiệp không có người kỹ thuật |

## 1.4 Tài liệu tham chiếu

- Business Case ES-AUTO-BC-01 v3.1
- BRD ES-AUTO-BRD-01 v3.1
- FRS ES-AUTO-FRS-01 v3.1 (đặc tả chi tiết chức năng)
- Use case & User story ES-AUTO-UC-01 v3.1 (đặc tả chi tiết use case)
- IEEE Std 830-1998; ISO/IEC/IEEE 29148:2018
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân

## 1.5 Tổng quan tài liệu

Mục 2 mô tả tổng quan; mục 3 đặc tả yêu cầu giao diện, chức năng, vòng đời một lần gửi, phi chức năng; mục 4 gồm mô hình dữ liệu khái niệm và ma trận truy vết BR → FR → UC kèm hiện trạng bản dựng.

# 2. Mô tả tổng quan

## 2.1 Bối cảnh sản phẩm

EveSense nằm giữa người dùng và quy trình mà họ hoặc doanh nghiệp đã có. Ứng dụng không xử lý nghiệp vụ; nó bảo đảm thông tin được thu nhận đúng, gửi tới đúng đích một cách tin cậy và an toàn, và mang phản hồi về cho người dùng.

### 2.1.1 Sơ đồ ngữ cảnh hệ thống (C4 Context)

![](images/SRS_01_Ngu_canh.png)

*Hình 1 – Sơ đồ ngữ cảnh hệ thống EveSense*

### 2.1.2 Các khối chức năng

![](images/SRS_02_Khoi_chuc_nang.png)

*Hình 2 – Các khối chức năng và đường đi của dữ liệu*

## 2.2 Chức năng chính

| Nhóm | Chức năng chính | Gói |
| --- | --- | --- |
| Tác vụ và kết nối | Mẫu tác vụ, tác vụ nhanh, kết nối webhook, kiểm tra kết nối, đèn trạng thái, ghép nối bằng QR | Miễn phí (nhiều kết nối: Cao cấp) |
| Kích hoạt và thu nhận | Mở tác vụ từ màn hình chính; chụp ảnh, nói, nhập chữ; xem lại trước khi gửi | Miễn phí (gồm lắc máy, phím tắt, widget) |
| Gửi và theo dõi | Ghi trước vào hàng đợi, mã sự kiện, tự gửi lại, mục chờ, lịch sử, lưu trên máy | Miễn phí |
| Phản hồi và hỏi lại | Phân loại phản hồi; hỏi lại; câu hỏi bổ sung của AI; trò chuyện nhiều lượt; đọc phản hồi; AI trên máy | Miễn phí (hỏi lại, đọc, AI: Cao cấp) |
| Mẫu quy trình | Xuất quy trình mẫu, nhập mẫu Make/n8n có gỡ bí mật; bộ định tuyến AI trong quy trình mẫu | Miễn phí (bộ định tuyến: qua dịch vụ triển khai) |
| Bảo mật | Ký request, Keystore, chính sách HTTPS, sao lưu mã hóa | Miễn phí (sao lưu mã hóa: Cao cấp) |
| Gateway và quản trị thiết bị | Gateway mã hóa riêng, quản lý & thu hồi thiết bị, phát cấu hình bằng QR/liên kết | Cao cấp (gói Doanh nghiệp được nhóm cài đặt & dựng quy trình hộ) |
| Gói | Mở/khóa tính năng theo gói, mã kích hoạt | Tất cả |

## 2.3 Đặc điểm người dùng

| Nhóm người dùng | Mô tả | Kỹ năng CNTT | Tần suất |
| --- | --- | --- | --- |
| Người dùng cá nhân | Dùng mẫu tác vụ có sẵn, gửi vào nơi mình đang lưu thông tin | Phổ thông | Vài lần mỗi ngày |
| Người dùng nâng cao / người dựng quy trình | Tự dựng quy trình trên Make, n8n, Zapier; cần nhiều kết nối, hỏi lại, kích hoạt nhanh | Khá | Hằng ngày |
| Nhân viên làm việc ngoài văn phòng | Dùng tác vụ do quản trị viên phát; thường ở nơi sóng yếu | Phổ thông | Nhiều lần mỗi ngày |
| Quản trị viên doanh nghiệp | Cài Gateway, phát mã QR, quản lý thiết bị | Khá | Khi triển khai hoặc có sự cố |
| Nhóm triển khai | Thay quản trị viên ở doanh nghiệp không có người kỹ thuật: dựng quy trình mẫu và bộ định tuyến AI, nhập mẫu, phát mã QR, theo dõi lỗi | Khá | Khi triển khai và hằng tháng |

## 2.4 Ràng buộc

- Giao diện tiếng Việt và tiếng Anh; giao diện sáng và tối; thời gian lưu theo UTC, hiển thị theo giờ thiết bị.
- Mọi request ứng dụng gửi đi phải có chữ ký HMAC-SHA256 khi kết nối có khóa ký; dữ liệu gửi tới Gateway phải mã hóa AES-256-GCM.
- Ảnh gửi đi dưới 300 KB.
- Ứng dụng không gọi dịch vụ AI tính phí theo lượt; AI chạy trên máy là tùy chọn. Model AI của bộ định tuyến chạy trong quy trình mẫu, dùng khóa của doanh nghiệp.
- Nguồn lực: nhóm 3 người, khoảng 16 tuần (Business Case mục 6).

## 2.5 Giả định và phụ thuộc

- Điện thoại Android 10 trở lên có camera, micro, cảm biến gia tốc và Google Play Services.
- Người dùng có hoặc dùng mẫu quy trình nhóm cung cấp để có một quy trình đích [CX].
- Nhận dạng giọng nói và đọc văn bản dùng dịch vụ của hệ điều hành; quét QR dùng Google code scanner.
- Doanh nghiệp dùng gói Doanh nghiệp tự cung cấp máy chủ chạy Gateway (Docker), hoặc dùng máy chủ do nhóm triển khai vận hành.
- Model AI dùng cho bộ định tuyến hỗ trợ function calling (ví dụ Gemini) [CX].

# 3. Yêu cầu cụ thể

## 3.1 Yêu cầu giao diện ngoài

### 3.1.1 Giao diện người dùng

- **Ứng dụng di động:** bốn tab Ghi nhận, Hoạt động, Mẫu, Cài đặt; màn Ghi nhận có hàng tác vụ, khung chụp và tác vụ nhanh; việc soạn và gửi diễn ra trong màn trò chuyện ghi nhận (06_FDD mục 2); tab Hoạt động hiển thị lần gửi, mục chờ, mục cần xác nhận; tab Cài đặt chứa kết nối, kích hoạt nâng cao, AI trên máy, sao lưu. Vùng chạm tối thiểu 44×44 pt; thao tác được bằng một tay.
- **Trang quản trị Gateway:** danh sách thiết bị, trạng thái, nhật ký tác vụ (nút thu hồi chưa có, thu hồi qua API); yêu cầu token quản trị cho mỗi phiên.

### 3.1.2 Giao diện phần cứng

- Camera (chụp ảnh và quét QR), micro, cảm biến gia tốc (lắc máy), loa (đọc phản hồi).

### 3.1.3 Giao diện phần mềm

| Hệ thống ngoài | Mục đích | Phương thức |
| --- | --- | --- |
| Make, n8n, Zapier, webhook riêng | Nhận dữ liệu tác vụ, trả phản hồi hoặc yêu cầu hỏi lại | HTTPS POST, JSON hoặc multipart; header chữ ký |
| EveSense Gateway | Nhận phong bì mã hóa từ thiết bị doanh nghiệp | HTTPS POST, JSON `evesense-aead-v1` |
| Quy trình nội bộ sau Gateway | Nhận dữ liệu đã giải mã | Webhook do quản trị viên cấu hình |
| Nhận dạng giọng nói, đọc văn bản của hệ điều hành | Chuyển giọng nói thành chữ; đọc phản hồi | API nền tảng |
| Google code scanner | Quét mã QR ghép nối | Google Play Services |
| Mô hình AI mã nguồn mở (GGUF) | Gợi ý, phản hồi ngắn trên máy | Thư viện chạy mô hình trên thiết bị |

### 3.1.4 Giao diện truyền thông

- HTTPS cho mọi địa chỉ Internet công cộng; HTTP chỉ được phép với địa chỉ mạng nội bộ sau khi người dùng xác nhận.
- Header của request ứng dụng: `X-EveSense-Event-Id`, `X-EveSense-Timestamp` (giây epoch), `X-EveSense-Signature: v1=<hex>`.
- Ghép nối: liên kết `evesense://pair?d=<base64url(JSON)>`, mã hóa trong mã QR.

## 3.2 Yêu cầu chức năng

Mỗi yêu cầu có mã FR, truy vết về BR trong BRD v3.1. Ưu tiên MoSCoW theo gói ghi ở cột "Gói". Đặc tả chi tiết từng chức năng ở FRS; đặc tả use case ở tài liệu ES-AUTO-UC-01 mục 5 (chi tiết) và mục 6 (rút gọn).

| Mã | Yêu cầu chức năng | Nguồn (BR) | Gói | Ưu tiên |
| --- | --- | --- | --- | --- |
| **3.2.1 Tác vụ và kết nối** | | | | |
| FR-01 | Hệ thống phải cung cấp thư viện mẫu tác vụ, mỗi mẫu nêu nội dung cần thu nhận, loại đích phù hợp và phản hồi có thể có. | BR-01 | Miễn phí | M |
| FR-02 | Người dùng phải tạo, sửa, xóa tác vụ nhanh từ mẫu: tên, biểu tượng, cách thu nhận, bật/tắt xem lại, kết nối đích, ghim lên màn hình chính. | BR-01, BR-07 | Miễn phí | M |
| FR-03 | Người dùng phải thêm, sửa, xóa kết nối: tên, nhà cung cấp, URL, header xác thực, khóa ký (tự sinh 32 byte ngẫu nhiên), định dạng gửi (JSON hoặc multipart). | BR-02 | Miễn phí | M |
| FR-04 | Hệ thống phải gửi thử một request ping có chữ ký khi người dùng yêu cầu và tự động sau khi lưu kết nối; hiển thị trạng thái kết nối bằng 4 mức: ổn, có mục chờ, lỗi, chưa kiểm tra. | BR-02 | Miễn phí | M |
| FR-05 | Hệ thống phải đọc liên kết ghép nối từ mã QR hoặc từ liên kết mở ứng dụng; kiểm tra phiên bản, hạn dùng, URL, độ dài khóa; hiển thị tên, máy chủ đích, dữ liệu sẽ gửi; chỉ lưu sau khi người dùng xác nhận, rồi gửi ping. | BR-03 | Miễn phí | M |
| FR-06 | Hệ thống nên cho lưu nhiều kết nối và chọn kết nối riêng cho từng tác vụ; tác vụ không chọn dùng kết nối mặc định. | BR-04 | Cao cấp | S |
| **3.2.2 Kích hoạt và thu nhận** | | | | |
| FR-07 | Hệ thống phải cho mở một tác vụ từ màn hình chính với tối đa 2 lần chạm. | BR-07 | Miễn phí | M |
| FR-08 | Hệ thống phải chụp hoặc chọn ảnh; ở chế độ chụp gửi nhanh mặc định tự nén về WebP dưới 300 KB và tính mã băm SHA-256 (trường hợp cần giữ nguyên chất lượng ảnh gốc làm tài nguyên thì đính kèm dạng tệp gốc theo FR-37). | BR-05 | Miễn phí | M |
| FR-09 | Hệ thống phải ghi âm và chuyển giọng nói thành chữ bằng dịch vụ của hệ điều hành; người dùng sửa được văn bản trước khi gửi. | BR-05 | Miễn phí | M |
| FR-10 | Hệ thống phải cho nhập chữ làm nội dung hoặc ghi chú kèm ảnh. | BR-05 | Miễn phí | M |
| FR-11 | Hệ thống phải hiển thị màn hình xem lại gồm nội dung, đích gửi và các nút sửa, thu nhận lại, hủy, xác nhận gửi; hỏi lại trước khi bỏ bản nháp chưa gửi. | BR-06 | Miễn phí | M |
| FR-12 | Hệ thống nên mở tác vụ đã gán khi người dùng lắc máy, với 3 mức độ nhạy và khoảng nghỉ chống kích hoạt lặp. | BR-08 | Miễn phí | S |
| FR-13 | Hệ thống nên cho mở thẳng một tác vụ từ phím tắt. | BR-08 | Miễn phí | S |
| **3.2.3 Gửi và theo dõi** | | | | |
| FR-14 | Hệ thống phải ghi lần gửi vào hàng đợi với trạng thái "đang gửi" trước khi gọi mạng, và chỉ xóa khỏi hàng đợi khi đích trả mã thành công (2xx). | BR-09 | Miễn phí | M |
| FR-15 | Hệ thống phải sinh một mã sự kiện cho mỗi lần ghi nhận và dùng lại đúng mã đó ở mọi lần gửi lại. | BR-10 | Miễn phí | M |
| FR-16 | Hệ thống phải tự gửi lại các lần gửi lỗi tạm thời (lỗi mạng, 408, 429, 5xx) theo giãn cách 5 giây, 30 giây, 2 phút, 10 phút, 1 giờ, tối đa 5 lần, tôn trọng `Retry-After`; theo thứ tự cũ trước; khôi phục mục kẹt ở "đang gửi" khi mở lại ứng dụng. | BR-10 | Miễn phí | M |
| FR-17 | Hệ thống phải liệt kê mục chờ với trạng thái, số lần thử, lỗi gần nhất, thời điểm tự gửi tiếp; cho gửi lại thủ công và xóa có xác nhận. | BR-11 | Miễn phí | M |
| FR-18 | Hệ thống phải lưu lịch sử gửi (mã sự kiện, tác vụ, đích, thời điểm, trạng thái, mã HTTP), cho lọc, tìm kiếm, xóa có xác nhận, và tự làm mới khi có thay đổi. | BR-11 | Miễn phí | M |
| FR-19 | Hệ thống nên cho lưu nội dung trên máy mà không gửi, và gửi lên đích sau khi người dùng chọn. | BR-12 | Miễn phí | S |
| **3.2.4 Phản hồi và hỏi lại** | | | | |
| FR-20 | Hệ thống phải phân loại phản hồi của đích thành: đã tiếp nhận, hoàn tất (khi đích trả lại đúng mã sự kiện), cần xem lại, lỗi; và hiển thị lời phản hồi nếu có. | BR-13 | Miễn phí | M |
| FR-21 | Hệ thống nên nhận yêu cầu hỏi lại theo lược đồ quy định, hiển thị bảng lựa chọn có đếm ngược, gửi lựa chọn có chữ ký tới địa chỉ callback; khi người dùng đóng bảng, giữ yêu cầu trong mục "Chờ xác nhận" tới khi hết hạn. | BR-14 | Cao cấp | S |
| FR-22 | Hệ thống có thể đọc phản hồi bằng giọng nói theo ngôn ngữ của phản hồi, với giọng và tốc độ người dùng chọn. | BR-15 | Cao cấp | C |
| FR-23 | Hệ thống có thể kiểm tra cấu hình máy, tải mô hình AI khi người dùng đồng ý (kiểm SHA-256 sau khi tải), sinh phản hồi ngắn trên máy, và xóa mô hình. | BR-16 | Cao cấp | C |
| **3.2.5 Bảo mật** | | | | |
| FR-24 | Hệ thống phải gắn `X-EveSense-Event-Id`, `X-EveSense-Timestamp`, `X-EveSense-Signature` vào mọi request tới kết nối có khóa ký; chữ ký tính trên đúng nội dung gửi đi (với multipart: phần metadata). | BR-17 | Miễn phí | M |
| FR-25 | Hệ thống phải lưu khóa ký, giá trị header xác thực và khóa mã hóa trong Keystore; cấu hình lưu thường chỉ giữ dấu tham chiếu; khóa dạng văn bản thường từ phiên bản cũ được chuyển vào Keystore một lần. | BR-18 | Miễn phí | M |
| FR-26 | Hệ thống phải phân loại địa chỉ đích: HTTPS được phép; HTTP tới địa chỉ mạng nội bộ cần người dùng xác nhận; HTTP tới địa chỉ công cộng bị chặn; địa chỉ sai định dạng bị từ chối. | BR-19 | Miễn phí | M |
| FR-27 | Hệ thống nên xuất và nhập cấu hình mã hóa bằng mật khẩu (tối thiểu 8 ký tự; PBKDF2-SHA256 và AES-256-GCM); báo sai mật khẩu mà không làm thay đổi cấu hình hiện có. | BR-20 | Cao cấp | S |
| **3.2.6 Gateway mã hóa riêng và quản trị thiết bị** | | | | |
| FR-28 | Gateway phải mở phong bì `evesense-aead-v1` (AES-256-GCM; dữ liệu xác thực gồm giao thức, mã sự kiện, thời điểm, nonce) và từ chối định dạng cũ. | BR-21 | Cao cấp | M |
| FR-29 | Gateway phải kiểm chữ ký khi được cấu hình khóa ký, từ chối request lệch thời gian quá 5 phút hoặc dùng lại nonce; không chuyển tiếp lần nữa mã sự kiện đã chuyển tiếp thành công. | BR-21 | Cao cấp | M |
| FR-30 | Gateway phải chuyển tiếp dữ liệu đã giải mã chỉ tới quy trình đích nội bộ cấu hình trên máy chủ (từ chối request có `destinationWebhook`) và trả kết quả về thiết bị; khi chuyển tiếp thất bại phải trả 502 để thiết bị gửi lại. | BR-21 | Cao cấp | M |
| FR-31 | Gateway phải chạy được bằng Docker Compose; không có khóa hay token quản trị mặc định; thiếu cấu hình bắt buộc thì từ chối khởi động hoặc trả lỗi rõ. | BR-21 | Cao cấp | M |
| FR-32 | Gateway phải có trang quản trị liệt kê thiết bị và chức năng/API quản trị cho phép thu hồi một thiết bị, mọi thao tác đều yêu cầu token quản trị. Thiết bị ghép bằng link nhận khóa mã hóa và khóa ký riêng; danh sách thiết bị, trạng thái thu hồi, nonce và nhật ký được lưu bền. | BR-22 | Cao cấp | M |
| FR-33 | Gateway nên tạo mã QR/liên kết ghép nối có hạn dùng chứa kết nối và mẫu tác vụ để người dùng quét nhanh. | BR-23 | Cao cấp | S |
| **3.2.7 Gói** | | | | |
| FR-34 | Hệ thống phải mở hoặc khóa tính năng theo gói hiện hành; khi gói hết hạn, giữ nguyên cấu hình và lịch sử, tác vụ dùng tính năng bị khóa vẫn mở được bằng chạm. | BR-24 | Tất cả | M |
| FR-35 | Hệ thống nên cho nhập mã kích hoạt gói và hiển thị gói, ngày hết hạn. | BR-25 | Tất cả | S |
| **3.2.8 Soạn, cách gửi, hồ sơ** | | | | |
| FR-36 | Hệ thống nên cho phép xem và sửa nội dung dưới dạng các trường có cấu trúc theo mẫu tác vụ đang chọn (ví dụ: mức độ lỗi, tên đối tác, hạng mục, số liệu…) cùng các trường tự đặt. | BR-06 | Miễn phí | S |
| FR-37 | Hệ thống nên cho đính kèm tệp (bao gồm ảnh giữ nguyên chất lượng gốc làm tài nguyên, tối đa 2 MB/tệp), vị trí, quét chữ từ ảnh và chỉnh sửa/che thông tin trên ảnh trước khi gửi. | BR-26 | Miễn phí | S |
| FR-38 | Hệ thống nên hỗ trợ ghi âm bằng cử chỉ giữ và chế độ rảnh tay không tự gửi. | BR-26 | Miễn phí | S |
| FR-39 | Hệ thống nên có gợi ý bắt đầu và lệnh `/` để chọn mẫu. | BR-07 | Miễn phí | C |
| FR-40 | Hệ thống nên cho chọn cách gửi: ngay, hẹn giờ, khi có Wi-Fi, nhiều nơi, bản đã che. | BR-27 | Miễn phí | S |
| FR-41 | Hệ thống nên giữ bản nháp dở, lịch sử soạn và cho thao tác trên từng tin nhắn. | BR-26 | Miễn phí | S |
| FR-42 | Hệ thống có thể lưu hồ sơ minh chứng của một lần ghi nhận. | BR-28 | Cao cấp | C |
| FR-43 | Hệ thống nên có widget màn hình chính mở thẳng chức năng thu nhận. | BR-08 | Miễn phí | C |
| **3.2.9 Trò chuyện, mẫu quy trình và bộ định tuyến** | | | | |
| FR-44 | Hệ thống nên nhận chữ, ảnh, tệp chia sẻ từ ứng dụng khác (Android) vào bản nháp của màn trò chuyện; không tự gửi; chữ tối đa 4.000 ký tự, tối đa 1 ảnh và 3 tệp, mỗi tệp ≤ 2 MB; báo lý do với phần bị bỏ qua. | BR-29 | Miễn phí | S |
| FR-45 | Hệ thống nên cho chọn nơi nhận cho từng lần gửi (một kết nối hoặc "Chỉ lưu trên máy"); mặc định là kết nối của tác vụ. | BR-27 | Miễn phí | S |
| FR-46 | Hệ thống nên gửi kèm tối đa 6 lượt trò chuyện trước đó đã gửi tới cùng kết nối; mỗi lượt cắt còn 1.000 ký tự; dãy 9 – 19 chữ số được che chỉ còn 3 số cuối; không gửi lịch sử ở chế độ lưu trên máy hoặc khi đổi kết nối. | BR-30 | Miễn phí | S |
| FR-47 | Khi phản hồi có `status: REVIEW_REQUIRED`, hệ thống nên hiển thị câu hỏi (`aiReply`) trong khung trò chuyện kèm tối đa 4 gợi ý (mỗi gợi ý ≤ 60 ký tự); câu trả lời được gửi lại tới cùng kết nối như một lượt mới. | BR-30, BR-33 | Miễn phí | S |
| FR-48 | Hệ thống có thể bật "Hội thoại liên tục" cho chế độ rảnh tay: sau khi gửi thành công thì đọc phản hồi và mở micro nghe thêm một lượt; mỗi lượt vẫn cần xác nhận gửi; im lặng 30 giây thì tắt micro. | BR-30 | Miễn phí | C |
| FR-49 | Hệ thống nên cho lấy quy trình mẫu đi kèm một mẫu tác vụ: Sao chép JSON (dán vào n8n) hoặc Lưu file .json (nhập vào Make). | BR-31 | Miễn phí | S |
| FR-50 | Hệ thống nên cho nhập mẫu từ file .json của Make hoặc n8n (chọn file hoặc dán), tối đa khoảng 200 KB mỗi file và 20 mẫu; trước khi lưu phải gỡ khóa, bí mật, địa chỉ webhook, tài khoản, mã thư mục/bảng tính và email. "Điền khóa" chỉ điền vào bản sao hoặc file xuất ra, không lưu trong ứng dụng. | BR-31 | Miễn phí | S |
| FR-51 | Hệ thống có thể đặt nhắc cho một mục lưu trên máy bằng thông báo cục bộ (Android); gợi ý thời điểm từ cụm chữ trong nội dung (ví dụ "tối mai 7h" → 19:00 ngày mai); không gửi lời nhắc lên máy chủ. | BR-32 | Miễn phí | C |
| FR-52 | Quy trình mẫu nên có bộ định tuyến AI: nhận nội dung từ ứng dụng, dùng function calling để chọn đúng một nhánh trong danh sách việc của doanh nghiệp; với chào hỏi hoặc nội dung ngoài phạm vi thì trả `aiReply` ngắn và không ghi dữ liệu; thiếu tham số bắt buộc thì trả `REVIEW_REQUIRED` kèm câu hỏi và gợi ý; đủ tham số mới chạy nhánh. Không tự huấn luyện model. | BR-33 | Doanh nghiệp (quy trình mẫu) | S |

## 3.3 Vòng đời một lần gửi

![](images/SRS_03_Vong_doi_lan_gui.png)

*Hình 3 – Vòng đời một lần gửi*

| Trạng thái | Ý nghĩa hiển thị cho người dùng |
| --- | --- |
| Lưu trên máy | Nội dung đã ghi bền trên máy, chưa gửi đi |
| Đang gửi | Đã ghi vào hàng đợi, đang gọi tới đích |
| Chờ gửi lại | Lỗi tạm thời; hiển thị giờ tự gửi tiếp |
| Lỗi cần xử lý | Không tự gửi nữa; người dùng gửi lại hoặc xóa |
| Đã tiếp nhận | Đích trả mã thành công; nghiệp vụ có thể chưa xong |
| Hoàn tất | Đích xác nhận xử lý xong đúng mã sự kiện |
| Cần xác nhận | Đích yêu cầu người dùng chọn |

## 3.4 Yêu cầu hiệu năng

| Mã | Yêu cầu | Cách kiểm chứng |
| --- | --- | --- |
| NFR-01 | Mở một tác vụ (từ lúc chạm tới lúc sẵn sàng thu nhận) dưới 1 giây p95 trên máy Android tầm trung. | Đo trên thiết bị thử |
| NFR-02 | Ảnh sau nén dưới 300 KB; thời gian nén dưới 2 giây p95. | Kiểm thử đơn vị và đo trên thiết bị |
| NFR-03 | Gửi thử kết nối chờ tối đa 10 giây; một lần gửi ghi nhận chờ phản hồi tối đa 30 giây (quy trình AI đọc ảnh cần lâu hơn); quá thời gian thì chuyển sang chờ gửi lại. | Kiểm thử với đích giả chậm |
| NFR-04 | Gateway kiểm tra và giải mã một request dưới 100 ms p95 (không tính thời gian của quy trình nội bộ). | Kiểm thử tải Gateway |

## 3.5 Ràng buộc thiết kế

- Ứng dụng xây dựng bằng React Native (New Architecture, TypeScript); mã gốc Android (Kotlin) cho mã hóa, Keystore, cảm biến, đọc văn bản, quét QR, nén ảnh.
- Trạng thái toàn cục quản lý tập trung; hàng đợi và lịch sử lưu bền trên máy.
- Gateway xây dựng bằng NestJS, chạy bằng Docker Compose.
- Mã hóa dùng thư viện của nền tảng (Android `javax.crypto`, Node `crypto`); không tự viết thuật toán.

## 3.6 Thuộc tính chất lượng

| Mã | Thuộc tính | Yêu cầu |
| --- | --- | --- |
| NFR-05 | Độ tin cậy | Không mất lần gửi đã xác nhận, kể cả khi mất mạng hoặc ứng dụng bị đóng; không tạo bản ghi trùng ở đích có chống trùng theo mã sự kiện. |
| NFR-06 | Bảo mật | Ký HMAC-SHA256; AES-256-GCM với Gateway; khóa trong Keystore; so sánh chữ ký và token bằng thời gian hằng số ở Gateway; không có bí mật mặc định trong mã nguồn. |
| NFR-07 | Quyền riêng tư | Tuân thủ Nghị định 13/2023/NĐ-CP; không gửi dữ liệu tới dịch vụ AI bên ngoài nếu người dùng chưa bật; lịch sử trên máy không chứa nội dung ghi nhận hay thông tin xác thực. |
| NFR-08 | Dễ sử dụng | Người dùng mới tạo tác vụ đầu tiên từ mẫu trong 3 phút; ghép nối bằng QR trong 2 phút. |
| NFR-09 | Tương thích | Android 10 trở lên trong giai đoạn này; iOS sau thí điểm. |
| NFR-10 | Tài nguyên | Mô hình AI chỉ tải khi người dùng đồng ý và máy đủ cấu hình; xóa được để giải phóng bộ nhớ. |
| NFR-11 | Khả năng bảo trì | Có kiểm thử tự động cho ký, mã hóa, hàng đợi, hỏi lại, ghép nối; lint và kiểm tra kiểu không lỗi trước khi bàn giao. |

# 4. Phụ lục

## 4.1 Mô hình dữ liệu mức khái niệm

![](images/SRS_04_ERD.png)

*Hình 4 – Các nhóm thông tin của EveSense (không gồm dữ liệu nghiệp vụ ở hệ thống đích)*

| Thực thể | Thuộc tính chính | Nơi lưu |
| --- | --- | --- |
| MAU_TAC_VU | template_id, tên, phiên bản, nội dung thu nhận, loại đích phù hợp | Đóng gói trong ứng dụng |
| TAC_VU_NHANH | task_id, template_id, tên, biểu tượng, cách thu nhận, xem lại (có/không), connection_id, ghim | Bộ nhớ ứng dụng |
| KET_NOI | connection_id, tên, nhà cung cấp, URL, header xác thực (dấu tham chiếu), khóa ký (dấu tham chiếu), định dạng gửi | Bộ nhớ ứng dụng; bí mật trong Keystore |
| LAN_GHI_NHAN | event_id, task_id, thời điểm, ghi chú, ảnh (đường dẫn, kích thước, sha256), chế độ định tuyến | Tạm trên máy tới khi gửi xong |
| MUC_HANG_DOI | event_id, trạng thái, số lần tự thử, thời điểm thử tiếp, mã HTTP gần nhất, lỗi gần nhất | Bộ nhớ ứng dụng |
| NHAT_KY_GUI | event_id, tên tác vụ, đích, thời điểm, trạng thái xử lý, mã HTTP | Bộ nhớ ứng dụng, tối đa 100 mục |
| YEU_CAU_HOI_LAI | event_id, connection_id, tiêu đề, tóm tắt, lựa chọn, callback_url, hạn, trạng thái, lựa chọn đã gửi | Bộ nhớ ứng dụng, tối đa 50 mục |
| GOI_SU_DUNG | gói, ngày kích hoạt, ngày hết hạn, mã kích hoạt | Bộ nhớ ứng dụng |
| THIET_BI | device_id, tên, SHA-256 của token, trạng thái (hoạt động/thu hồi), thời điểm ghép nối, lần gửi gần nhất | Gateway, tệp `devices.json` |
| GATEWAY | khóa mã hóa và khóa ký gốc, token quản trị (biến môi trường); mã mời, nonce, nhật ký tác vụ | Máy chủ của doanh nghiệp; `GATEWAY_DATA_DIR` |

## 4.2 Ma trận truy vết BR → FR → UC và hiện trạng bản dựng

Hiện trạng tính tới bản dựng ngày 11/12/2026: **Có** – đã chạy trên emulator Android; **Một phần** – có một phần như ghi chú; **Chưa** – chưa làm.

| BR | FR | UC | Hiện trạng | Ghi chú |
| --- | --- | --- | --- | --- |
| BR-01 | FR-01, FR-02 | UC-01 | Có | |
| BR-02 | FR-03, FR-04 | UC-02 | Có | |
| BR-03 | FR-05 | UC-03 | Có | Ghép nối với webhook và với link mời dùng một lần của Gateway |
| BR-04 | FR-06 | UC-02 | Có | Chưa giới hạn theo gói |
| BR-05 | FR-08, FR-09, FR-10 | UC-04 | Có | |
| BR-06 | FR-11, FR-36 | UC-04 | Có | |
| BR-07 | FR-02, FR-07, FR-39 | UC-04 | Có | |
| BR-08 | FR-12, FR-13, FR-43 | UC-05 | Một phần | Lắc máy: có. Phím tắt: có màn hình cấu hình trong ứng dụng, chưa có phím tắt của hệ điều hành |
| BR-09 | FR-14 | UC-06 | Có | |
| BR-10 | FR-15, FR-16 | UC-06 | Có | Tự gửi lại khi ứng dụng mở; không chạy ngầm khi ứng dụng đóng |
| BR-11 | FR-17, FR-18 | UC-07 | Có | |
| BR-12 | FR-19 | UC-14 | Có | Chế độ lưu trên thiết bị |
| BR-13 | FR-20 | UC-04 | Có | |
| BR-14 | FR-21 | UC-08 | Có | Bản v1.0 chỉ chờ trên màn hình tối đa 15 giây; trả lời muộn qua mục "Chờ xác nhận" |
| BR-15 | FR-22 | UC-09 | Có | |
| BR-16 | FR-23 | UC-09 | Có | |
| BR-17 | FR-24 | UC-04 | Có | |
| BR-18 | FR-25 | UC-02 | Có | |
| BR-19 | FR-26 | UC-02 | Có | |
| BR-20 | FR-27 | UC-10 | Có | |
| BR-21 | FR-28, FR-29, FR-30, FR-31 | UC-11 | Có | Chuyển tiếp thất bại trả 502 để thiết bị giữ hàng đợi và tự gửi lại |
| BR-22 | FR-32 | UC-12 | Có | Khóa riêng theo từng thiết bị và lưu bền; thu hồi thiết bị đã hoạt động qua API quản trị (nút bấm trên giao diện web bổ sung ở Sprint 3) |
| BR-23 | FR-33 | UC-12 | Một phần | Gateway tạo link mời `?d=` dùng một lần, ứng dụng đổi mã lấy token và khóa; trang quản trị hiển thị link, chưa vẽ mã QR; chưa phát mẫu tác vụ |
| BR-24 | FR-34 | UC-13 | Chưa | |
| BR-25 | FR-35 | UC-13 | Chưa | |
| BR-26 | FR-37, FR-38, FR-41 | UC-04 | Có | Có kiểm thử tự động; chưa chạy UAT |
| BR-27 | FR-40, FR-45 | UC-04, UC-14 | Có | Chọn nơi nhận cho từng lần gửi; hẹn giờ và chờ Wi-Fi kích hoạt khi ứng dụng hoạt động (chưa chạy UAT) |
| BR-28 | FR-42 | UC-04 | Có | Chưa giới hạn theo gói |
| BR-29 | FR-44 | UC-04 | Có | Chỉ Android |
| BR-30 | FR-46, FR-47, FR-48 | UC-04 | Có | Chưa chạy UAT |
| BR-31 | FR-49, FR-50 | UC-01 | Có | Đã hỗ trợ xuất/nhập mẫu quy trình JSON và tự động gỡ khóa bí mật, email trước khi lưu |
| BR-32 | FR-51 | UC-07 | Có | Thông báo cục bộ, chỉ Android |
| BR-33 | FR-52 | UC-04 | Một phần | Thư viện mẫu có quy trình bộ định tuyến dùng Gemini; danh sách việc, nhánh chào hỏi và ngoài lề cấu hình riêng cho từng doanh nghiệp khi triển khai, chưa thử với doanh nghiệp thật |
| BR-34 | – | – | Chưa | Dịch vụ con người, đo giờ công khi thí điểm |

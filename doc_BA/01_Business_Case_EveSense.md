**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**BUSINESS CASE**

Đề xuất xây dựng EveSense và thử nghiệm mô hình 3 gói: Cơ bản, Cao cấp, Doanh nghiệp

| Mã tài liệu | ES-AUTO-BC-01 |
| --- | --- |
| Phiên bản | 2.0 |
| Ngày phát hành | 01/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 10/11/2026 | BA | Khởi tạo khung tài liệu |
| 0.5 | 15/11/2026 | BA | Bổ sung phân tích phương án, chi phí – lợi ích |
| 1.0 | 20/11/2026 | BA | Bản trình phê duyệt đầu tiên |
| 1.1 | 20/11/2026 | BA | Tách 2 gói Cá nhân và Doanh nghiệp |
| 2.0 | 01/12/2026 | BA | Định vị lại sản phẩm thành nút hành động di động: dữ liệu nghiệp vụ nằm ở hệ thống đích, app không phải sổ chi tiêu hay kho ghi chú. Thay 2 gói bằng 3 gói Cơ bản / Cao cấp / Doanh nghiệp. Bỏ quy trình doanh nghiệp vẽ lại từ đầu, thay bằng cách cắm vào quy trình sẵn có. Chuyển các số liệu chưa có nguồn thành giả định cần đo khi thí điểm. Chi phí và lộ trình theo quy mô nhóm 3 người. |

**Danh sách rà soát và phê duyệt**

| Vai trò | Trách nhiệm | Chữ ký | Ngày |
| --- | --- | --- | --- |
| Chủ sản phẩm (Product Owner) | Phê duyệt |  |  |
| Thành viên 1 – BA / Quản lý dự án | Soạn thảo |  |  |
| Thành viên 2 – Phát triển ứng dụng di động | Rà soát |  |  |
| Thành viên 3 – Phát triển Gateway / tích hợp | Rà soát |  |  |
| Giảng viên hướng dẫn | Rà soát |  |  |

**Cách đọc nhãn trong tài liệu**

- **[XN]** – đã được chủ sản phẩm xác nhận.
- **[ĐX]** – đề xuất của nhóm, cần xem xét khi chốt phạm vi.
- **[CX]** – giả thuyết, cần kiểm chứng bằng thí điểm hoặc khảo sát.

**MỤC LỤC**

# 1. Tóm tắt điều hành

Nhiều cá nhân và đội nhóm đã có sẵn nơi xử lý và lưu dữ liệu: Google Sheets, Notion, phần mềm nội bộ, hoặc các quy trình tự động hóa trên Make, n8n, Zapier. Khâu còn thiếu là **đưa thông tin từ thực tế vào đúng quy trình đó ngay lúc nó phát sinh**, rồi nhận lại kết quả. Hiện nay khâu này thường làm qua tin nhắn chat, biểu mẫu chung hoặc ghi nhớ rồi nhập lại sau.

**EveSense là một nút hành động trên điện thoại [XN].** Người dùng chọn một mẫu tác vụ, kích hoạt bằng thao tác quen thuộc (chạm, lắc máy, phím tắt), chụp ảnh, nói hoặc nhập nội dung. EveSense gửi nội dung đó tới quy trình đã kết nối, theo dõi trạng thái và hiển thị phản hồi. Khi quy trình cần người dùng xác nhận hay chọn, EveSense hỏi lại ngay trên điện thoại.

EveSense **không** thay thế hệ thống xử lý. Sổ chi tiêu, kho đồ, lịch, phần mềm kế toán hay ERP vẫn là nơi lưu dữ liệu nghiệp vụ chính [XN]. Nhờ vậy cùng một ứng dụng phục vụ được nhiều kịch bản khác nhau; mỗi kịch bản chỉ là một mẫu tác vụ (template) mới.

Mô hình kinh doanh đề xuất gồm 3 gói [ĐX]:

- **Cơ bản (miễn phí):** mẫu tác vụ, chụp/nói/nhập, gửi tới một kết nối do người dùng tự cấu hình, hàng đợi khi mất mạng, lịch sử hoạt động.
- **Cao cấp:** dành cho người dùng có nhu cầu nâng cao: nhiều kết nối, kích hoạt bằng lắc máy và phím tắt, hỏi lại hai chiều, đọc phản hồi bằng giọng nói, AI chạy trên máy, sao lưu cấu hình mã hóa.
- **Doanh nghiệp:** Gateway do doanh nghiệp tự cài đặt, mã hóa đầu cuối, ghép nối thiết bị bằng mã QR, phát cấu hình cho nhân viên, quản lý và thu hồi thiết bị.

| Hạng mục | Nội dung tóm tắt |
| --- | --- |
| Vấn đề | Khoảng cách giữa sự kiện thực tế và quy trình xử lý: nhiều bước thủ công, không có xác nhận hay phản hồi, dễ thất lạc khi mất mạng, thông tin công việc đi qua ứng dụng chat cá nhân. |
| Giải pháp đề xuất | Phương án 3 – Xây dựng EveSense như một nút hành động, cắm vào quy trình sẵn có của người dùng thay vì thay thế quy trình. |
| Mô hình kinh doanh | 3 gói Cơ bản / Cao cấp / Doanh nghiệp [ĐX]. Nhu cầu trả phí là giả thuyết [CX], kiểm chứng trong thí điểm. |
| Nguồn lực | Nhóm 3 thành viên, khoảng 16 tuần, ước tính 600–720 giờ công (mục 6). |
| Chi phí vận hành | Thấp: không bắt buộc máy chủ trung tâm vì người dùng tự kết nối quy trình của mình; AI chạy trên máy nên không tốn phí gọi API; Gateway do doanh nghiệp tự vận hành. |
| Cách chứng minh giá trị | Thí điểm 3–4 tuần với 10–15 người dùng cá nhân và 1 nhóm làm việc ngoài văn phòng 3–5 người; đo các chỉ số ở mục 3. |
| Khuyến nghị | Phê duyệt xây dựng bản MVP theo Phương án 3 và chạy thí điểm. Quyết định thương mại hóa các gói trả phí sau khi có số liệu thí điểm. |

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

### 2.1.1 Người dùng cá nhân và người dùng nâng cao

Người dùng đã có nơi lưu và xử lý thông tin của mình: bảng tính chi tiêu, trang Notion, lịch, hoặc quy trình tự động hóa tự dựng. Khi có việc cần ghi lại (một hóa đơn, nơi cất một món đồ, một cuộc hẹn), họ phải mở đúng ứng dụng, tìm đúng trang rồi nhập tay. Ứng dụng ghi chú nhanh thì không nối được với quy trình của họ. Công cụ tự động hóa trên điện thoại (Phím tắt iOS, Tasker) làm được nhưng quá khó với người không rành kỹ thuật.

### 2.1.2 Đội nhóm và doanh nghiệp có người làm việc ngoài văn phòng

Doanh nghiệp đã có hệ thống tiếp nhận (phần mềm nội bộ, bảng tính chung, hệ thống phiếu việc) và đôi khi đã có quy trình tự động hóa. Thông tin từ hiện trường (chứng từ, ảnh sự cố, số liệu kiểm đếm) lại thường đến qua chat hoặc cuộc gọi, rồi có người nhập lại. Khi cần hỏi lại người ở hiện trường, việc trao đổi lại quay về chat. Người gửi không biết thông tin của mình đã được xử lý hay chưa.

Mức độ tốn thời gian và sai sót của các cách làm này **chưa được đo** trong dự án. Nhóm sẽ đo hiện trạng ở tuần đầu thí điểm (mục 3) thay vì dùng con số giả định.

## 2.2 Vấn đề và tác động

| # | Vấn đề | Nguyên nhân gốc | Tác động |
| --- | --- | --- | --- |
| P1 | Đưa thông tin từ thực tế vào quy trình mất nhiều bước | Không có điểm kích hoạt nhanh nối thẳng vào quy trình; phải qua chat, biểu mẫu chung hoặc nhập lại | Chậm, dễ bỏ qua việc ghi nhận, phải nhập lại nhiều lần |
| P2 | Quy trình không hỏi lại được người đang ở hiện trường | Quy trình tự động chỉ chạy một chiều; xác nhận và lựa chọn phải trao đổi ngoài hệ thống | Việc bị treo chờ trả lời, quyết định không được ghi lại cùng sự kiện |
| P3 | Không biết thông tin đã tới đâu, dễ thất lạc khi mất mạng | Gửi lỗi không được giữ lại hay gửi lại; không có trạng thái tiếp nhận | Mất dữ liệu, gửi trùng do gửi lại bằng tay |
| P4 | Rủi ro lộ thông tin công việc | Thông tin đi qua ứng dụng chat cá nhân; địa chỉ webhook và khóa bí mật lưu dạng văn bản thường | Lộ dữ liệu nội bộ, người ngoài có thể gửi dữ liệu giả vào quy trình |
| P5 | Mỗi quy trình mới lại cần một ứng dụng hay biểu mẫu mới | Công cụ ghi nhận gắn chặt với một nghiệp vụ cụ thể | Người dùng phải học lại; doanh nghiệp tốn công làm ứng dụng riêng |

# 3. Mục tiêu và lợi ích

## 3.1 Mục tiêu nghiệp vụ (SMART)

Hiện trạng của các chỉ số được đo trong tuần đầu thí điểm bằng cách làm hiện tại của người tham gia. Mục tiêu đo vào cuối thí điểm.

| Mã | Mục tiêu | Chỉ số đo (KPI) | Mục tiêu đề xuất | Thời hạn |
| --- | --- | --- | --- | --- |
| BO-01 | Rút ngắn thời gian đưa thông tin vào quy trình | Thời gian thao tác từ lúc mở tác vụ đến lúc bấm gửi, với tác vụ ảnh + ghi chú có bước xem lại | ≤ 10 giây, và nhanh hơn cách làm hiện tại của người tham gia | Cuối thí điểm |
| BO-02 | Không mất và không trùng dữ liệu | Tỷ lệ lần gửi được đích xác nhận tiếp nhận trong 24 giờ, kể cả khi mất mạng; số bản ghi trùng do gửi lại | ≥ 99%; 0 bản ghi trùng | Cuối thí điểm |
| BO-03 | Người gửi biết kết quả | Tỷ lệ tác vụ hiển thị được trạng thái cuối (đã tiếp nhận, hoàn tất, lỗi, cần xác nhận) | ≥ 95% | Cuối thí điểm |
| BO-04 | Nối quy trình mới nhanh | Thời gian ghép nối một kết nối mới bằng mã QR; thời gian tạo tác vụ từ mẫu có sẵn | ≤ 2 phút; ≤ 3 phút | Cuối thí điểm |
| BO-05 | Gửi dữ liệu an toàn | Tỷ lệ request có chữ ký; tỷ lệ khóa bí mật lưu trong kho bảo mật của hệ điều hành; số khóa mặc định trong mã nguồn | 100%; 100%; 0 | Từ bản MVP |
| BO-06 | Kiểm chứng nhu cầu với gói trả phí [CX] | Tỷ lệ người thí điểm dùng ít nhất một tính năng Cao cấp mỗi tuần; số nhóm/doanh nghiệp muốn dùng tiếp sau thí điểm | ≥ 30%; ≥ 1 | Cuối thí điểm |

## 3.2 Lợi ích kinh doanh

| Đối tượng | Lợi ích | Loại lợi ích |
| --- | --- | --- |
| Người dùng cá nhân | Ghi nhận vào đúng nơi mình đang dùng chỉ bằng vài thao tác; không phải đổi sang một ứng dụng quản lý mới | Hữu hình (thời gian) |
| Người dùng nâng cao | Dùng lại quy trình đã dựng, thêm kích hoạt nhanh, hỏi lại hai chiều và AI trên máy mà không phải tự viết ứng dụng | Hữu hình (công sức) |
| Doanh nghiệp | Thông tin hiện trường vào thẳng quy trình sẵn có; giữ nguyên quy trình duyệt nội bộ; dữ liệu đi qua Gateway của chính doanh nghiệp | Hữu hình (bớt nhập lại) + Vô hình (an toàn thông tin) |
| Người dựng quy trình | Có một đầu vào di động chuẩn (chữ ký, mã sự kiện chống trùng, hỏi lại) thay vì tự làm biểu mẫu cho từng việc | Hữu hình (công sức tích hợp) |
| Nhóm dự án | Một nền tảng dùng cho nhiều kịch bản; mở rộng bằng mẫu tác vụ thay vì viết thêm ứng dụng | Vô hình (khả năng mở rộng) |

# 4. Phân tích các phương án

| Tiêu chí | PA0 – Giữ nguyên | PA1 – Biểu mẫu chung (Google Forms, AppSheet…) | PA2 – Ứng dụng chuyên biệt cho từng việc, hoặc tự động hóa bằng Phím tắt/Tasker | PA3 – EveSense: nút hành động nối vào quy trình sẵn có |
| --- | --- | --- | --- | --- |
| Mô tả | Chat, gọi điện, nhập lại sau | Mỗi việc một biểu mẫu, dữ liệu vào bảng tính | Mỗi việc một ứng dụng riêng; hoặc tự dựng kịch bản trên điện thoại | Một ứng dụng, nhiều mẫu tác vụ, gửi tới quy trình người dùng đã có |
| Kích hoạt nhanh | Không | Phải mở biểu mẫu | Ứng dụng riêng: có; Phím tắt/Tasker: có nhưng khó cấu hình | Có (chạm, lắc, phím tắt) |
| Nối vào quy trình đang dùng | Không | Chủ yếu vào bảng tính của nền tảng | Ứng dụng riêng: thường không; Phím tắt/Tasker: có | Có (webhook tới Make, n8n, Zapier, URL riêng hoặc Gateway) |
| Phản hồi và hỏi lại | Qua chat | Không | Hạn chế | Có (trạng thái, phản hồi, hỏi lại) |
| Khi mất mạng | Tùy ứng dụng chat | Tùy nền tảng | Tùy ứng dụng | Lưu trên máy, tự gửi lại, không trùng |
| Dễ dùng với người phổ thông | Dễ | Dễ | Ứng dụng riêng: dễ; Phím tắt/Tasker: khó | Dễ với mẫu có sẵn; nâng cao khi cần |
| Bảo mật | Thấp | Theo nền tảng | Tùy | Ký request, khóa trong kho bảo mật, Gateway tự host |
| Chi phí | Không tốn tiền, tốn công | Thấp | Nhiều ứng dụng, nhiều thuê bao | Công phát triển của nhóm; vận hành thấp |
| Đánh giá | Không giải quyết vấn đề | Tốt cho thu thập có cấu trúc, yếu ở kích hoạt nhanh và phản hồi | Phân mảnh hoặc quá khó | **Đề xuất** |

Lý do chọn PA3: EveSense không cạnh tranh với nơi xử lý dữ liệu mà bổ sung khâu đầu vào cho chúng. PA1 vẫn có thể dùng song song: EveSense gửi được vào cùng bảng tính hay quy trình mà biểu mẫu đang dùng.

# 5. Phạm vi giải pháp đề xuất

## 5.1 Trong phạm vi (In-scope)

**Ứng dụng di động EveSense** (Android trước, iOS sau khi kiểm thử [ĐX]):

- **Mẫu tác vụ và tác vụ nhanh:** chọn mẫu, đặt tên, biểu tượng, cách kích hoạt và kết nối đích.
- **Kích hoạt và thu nhận:** chạm từ màn hình chính; chụp ảnh (nén dưới 300 KB), nói (chuyển thành chữ), nhập chữ; xem lại và sửa trước khi gửi.
- **Gửi tin cậy:** lưu bền trên máy trước khi gửi, hàng đợi khi mất mạng, tự gửi lại theo giãn cách tăng dần, mỗi lần ghi nhận một mã sự kiện để đích chống trùng.
- **Theo dõi:** trạng thái từng lần gửi, lịch sử hoạt động, gửi lại hoặc xóa mục đang chờ.
- **Phản hồi:** hiển thị phản hồi của quy trình; hỏi lại khi quy trình yêu cầu xác nhận hay lựa chọn.
- **Kết nối và bảo mật:** kết nối webhook tự cấu hình, ghép nối bằng mã QR, kiểm tra kết nối, ký mọi request, khóa bí mật lưu trong kho bảo mật của hệ điều hành, chặn HTTP trên Internet công cộng.

**Gateway tự host** (cho gói Doanh nghiệp): nhận dữ liệu đã mã hóa từ thiết bị, kiểm tra chữ ký và chống phát lại, rồi chuyển tiếp vào quy trình nội bộ của doanh nghiệp; trang quản trị thiết bị.

**Phân bổ tính năng theo gói [ĐX]:**

| Năng lực | Cơ bản | Cao cấp | Doanh nghiệp |
| --- | --- | --- | --- |
| Mẫu tác vụ, chụp/nói/nhập, xem lại trước khi gửi | Có | Có | Có |
| Số kết nối đích | 1 | Nhiều, định tuyến theo tác vụ | Theo cấu hình của quản trị viên |
| Hàng đợi, tự gửi lại, lịch sử hoạt động | Có | Có | Có |
| Ký request, khóa trong kho bảo mật | Có | Có | Có |
| Ghép nối bằng mã QR | Có | Có | Có, kèm phát cấu hình cho nhiều nhân viên |
| Kích hoạt bằng lắc máy, phím tắt | – | Có | Có |
| Hỏi lại hai chiều, đọc phản hồi bằng giọng nói | – | Có | Có |
| AI chạy trên máy (gợi ý, phản hồi khi không có mạng) | – | Có | Có |
| Sao lưu cấu hình mã hóa bằng mật khẩu | – | Có | Có |
| Gateway tự host, mã hóa đầu cuối, chống phát lại | – | – | Có |
| Quản lý và thu hồi thiết bị | – | – | Có |

## 5.2 Ngoài phạm vi (Out-of-scope)

- EveSense không là sổ chi tiêu, kho ghi chú hay phần mềm quản lý; không là nơi lưu dữ liệu nghiệp vụ chính [XN].
- Không thay thế ERP, phần mềm kho, kế toán hay quy trình duyệt nội bộ của doanh nghiệp.
- Không cung cấp dịch vụ chạy quy trình tự động thay người dùng trong giai đoạn này; người dùng dùng quy trình của mình hoặc mẫu quy trình nhóm cung cấp.
- Không tích hợp thanh toán trong ứng dụng (App Store, Google Play Billing) ở giai đoạn này; gói được kích hoạt bằng mã kích hoạt [ĐX].
- Không có cảm biến chạy liên tục ở nền; mọi thu nhận do người dùng chủ động kích hoạt [XN].

# 6. Phân tích chi phí – lợi ích

## 6.1 Nguồn lực và giả định

| Giả định | Giá trị | Ghi chú |
| --- | --- | --- |
| Nhân sự | 3 thành viên: BA/Quản lý dự án, Phát triển di động, Gateway/tích hợp | Mỗi người kiêm kiểm thử phần của mình |
| Thời gian | Khoảng 16 tuần (12/2026 – 03/2027) | Xem mục 8 |
| Công sức | 12–15 giờ/người/tuần, tổng khoảng 600–720 giờ | Ước tính, cập nhật theo thực tế từng giai đoạn |
| AI | Chạy trên máy; nhận dạng giọng nói và đọc phản hồi dùng sẵn của hệ điều hành | Không tốn phí gọi API theo lượt |
| Hạ tầng thử nghiệm | 1 máy chủ ảo nhỏ để chạy Gateway và quy trình mẫu | Doanh nghiệp tự vận hành Gateway của mình khi triển khai thật |

## 6.2 Chi phí

| Khoản mục | Loại | Ước tính | Ghi chú |
| --- | --- | --- | --- |
| Công sức nhóm | Một lần | 600–720 giờ | Nếu quy đổi tham khảo theo 50.000 đ/giờ: khoảng 30–36 triệu đồng |
| Tài khoản nhà phát triển Google Play | Một lần | 25 USD | Theo mức phí hiện hành của Google |
| Máy chủ ảo cho Gateway và quy trình mẫu | Hằng tháng | Khoảng 5–10 USD | Giả định; chỉ dùng cho thử nghiệm và trình diễn |
| Tên miền và chứng chỉ HTTPS | Hằng năm | Thấp | Chứng chỉ có thể dùng loại miễn phí |

## 6.3 Mô hình doanh thu [ĐX]

Mức giá dưới đây là **giả định để tính thử**, sẽ điều chỉnh theo kết quả thí điểm.

| Gói | Cách thu | Giả định giá | Vì sao người dùng trả |
| --- | --- | --- | --- |
| Cơ bản | Miễn phí | 0 | Thu hút người dùng, tạo nhu cầu nâng cấp |
| Cao cấp | Thuê bao theo tháng hoặc năm | 39.000–59.000 đ/tháng | Nhiều kết nối, kích hoạt nhanh, hỏi lại hai chiều, AI trên máy |
| Doanh nghiệp | Theo số thiết bị mỗi tháng, kèm phí triển khai nếu cần | 30.000–50.000 đ/thiết bị/tháng | Gateway riêng, mã hóa đầu cuối, quản lý thiết bị, phát cấu hình |

## 6.4 Kịch bản minh họa

Bảng sau chỉ để hình dung quy mô cần đạt; không phải dự báo.

| Kịch bản | Giả định sau 12 tháng | Doanh thu/tháng (ước tính) | Nhận xét |
| --- | --- | --- | --- |
| Thận trọng | 30 người dùng Cao cấp × 49.000 đ | ≈ 1,5 triệu đ | Đủ trả chi phí vận hành; chưa bù công sức nhóm |
| Cơ sở | 100 Cao cấp × 49.000 đ + 1 doanh nghiệp 20 thiết bị × 40.000 đ | ≈ 5,7 triệu đ | Bù được công sức quy đổi (≈ 30–36 triệu đ) sau khoảng 5–7 tháng |
| Tích cực | 300 Cao cấp × 49.000 đ + 3 doanh nghiệp × 20 thiết bị × 40.000 đ | ≈ 17,1 triệu đ | Có cơ sở đầu tư tiếp iOS và thanh toán trong ứng dụng |

## 6.5 Giả định quyết định và cách kiểm chứng

| Giả định | Nhãn | Cách kiểm chứng trong thí điểm |
| --- | --- | --- |
| Người dùng đã có, hoặc chịu dùng, một quy trình đích (bảng tính, Notion, quy trình tự động hóa) | [CX] | Đếm số người kết nối được đích trong 3 ngày đầu; ghi lại lý do khi không kết nối được |
| Mẫu tác vụ và hướng dẫn đủ để người không rành kỹ thuật tự kết nối | [CX] | Đo thời gian ghép nối (BO-04) và số lần phải hỗ trợ |
| Người dùng nâng cao sẵn sàng trả phí cho gói Cao cấp | [CX] | BO-06 và phỏng vấn cuối thí điểm |
| Doanh nghiệp chấp nhận tự cài Gateway | [CX] | Phỏng vấn nhóm thí điểm về hạ tầng sẵn có và người phụ trách |

# 7. Rủi ro và biện pháp giảm thiểu

| Mã | Rủi ro | Khả năng | Mức độ | Biện pháp |
| --- | --- | --- | --- | --- |
| R1 | Người dùng phổ thông chưa có quy trình đích nào | Cao | Cao | Cung cấp mẫu quy trình sẵn cho các tác vụ phổ biến; cho phép lưu trên máy khi chưa kết nối |
| R2 | Dịch vụ tự động hóa bên ngoài lỗi, đổi giới hạn hoặc trả chậm | Trung bình | Trung bình | Kiểm tra kết nối, đèn trạng thái, hàng đợi và tự gửi lại; báo lỗi rõ cho người dùng |
| R3 | Hệ điều hành hạn chế chạy nền nên việc gửi lại bị chậm | Cao | Thấp | Gửi lại khi người dùng mở app và theo lịch giãn cách; hiển thị rõ mục đang chờ |
| R4 | AI trên máy chậm hoặc sai trên máy cấu hình thấp | Trung bình | Thấp | AI chỉ đưa gợi ý; luôn có bước xem lại; kiểm tra cấu hình máy trước khi tải mô hình |
| R5 | Nhu cầu trả phí chưa đủ | Trung bình | Cao | Thí điểm trước khi đầu tư thanh toán; điều chỉnh ranh giới gói theo số liệu sử dụng |
| R6 | Phạm vi lớn so với nhóm 3 người | Cao | Trung bình | Ưu tiên MoSCoW; Android trước; hoãn iOS và thanh toán trong ứng dụng |
| R7 | Lộ khóa bí mật hoặc địa chỉ webhook | Thấp | Cao | Khóa trong kho bảo mật của hệ điều hành, ký mọi request, chặn HTTP công cộng, sao lưu cấu hình có mật khẩu |
| R8 | Nhầm trách nhiệm khi quy trình đích do bên khác vận hành | Trung bình | Trung bình | Ghi rõ ranh giới trách nhiệm (BRD mục 6.2); tuân thủ Nghị định 13/2023/NĐ-CP về dữ liệu cá nhân |

# 8. Lộ trình triển khai dự kiến

| Giai đoạn | Thời gian | Kết quả bàn giao |
| --- | --- | --- |
| 1. Chốt tài liệu và phạm vi | 01/12 – 15/12/2026 | Bộ tài liệu BA v2.0 thống nhất định vị nút hành động và 3 gói |
| 2. Hoàn thiện MVP gói Cơ bản | 16/12/2026 – 15/01/2027 | Mẫu tác vụ, thu nhận, gửi tin cậy, lịch sử, ký request, ghép nối QR |
| 3. Tính năng Cao cấp và Doanh nghiệp | 16/01 – 15/02/2027 | Lắc máy, phím tắt, hỏi lại, AI trên máy, sao lưu mã hóa; Gateway, quản lý thiết bị, kích hoạt gói bằng mã |
| 4. Thí điểm | 16/02 – 15/03/2027 | 10–15 người dùng cá nhân và 1 nhóm hiện trường 3–5 người; đo BO-01 đến BO-06 |
| 5. Đánh giá và quyết định | 16/03 – 31/03/2027 | Báo cáo thí điểm; quyết định tiếp tục, điều chỉnh gói hoặc dừng |

# 9. Giả định, ràng buộc và phụ thuộc

**Giả định:** người dùng có điện thoại Android 10 trở lên với camera và micro hoạt động; người tham gia thí điểm có ít nhất một nơi nhận dữ liệu (bảng tính, Notion, quy trình tự động hóa) hoặc dùng mẫu quy trình nhóm cung cấp.

**Ràng buộc:** nhóm 3 người, khoảng 16 tuần; không dùng dịch vụ AI tính phí theo lượt; tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.

**Phụ thuộc:** nền tảng tự động hóa của bên thứ ba (Make, n8n, Zapier) hoặc webhook riêng của người dùng; trình quét mã QR của Google Play Services; nhận dạng giọng nói và đọc văn bản của hệ điều hành; mô hình AI mã nguồn mở chạy trên máy.

# 10. Khuyến nghị và đề nghị phê duyệt

Nhóm đề nghị Chủ sản phẩm phê duyệt:

1. Định vị EveSense là **nút hành động di động cắm vào quy trình sẵn có**, với dữ liệu nghiệp vụ nằm ở hệ thống đích.
2. Xây dựng MVP theo Phương án 3 trong khoảng 16 tuần với nguồn lực ở mục 6.
3. Chạy thí điểm và dùng kết quả để quyết định thương mại hóa. Điều kiện đề xuất để tiếp tục các gói trả phí: đạt BO-02 (không mất, không trùng dữ liệu) và BO-06 (có tín hiệu trả phí).

Các bước tiếp theo:

1. Rà soát BRD v2.0, rồi cập nhật SRS, FRS và Use Case theo cùng định vị.
2. Chốt ranh giới tính năng giữa các gói (mục 5.1).
3. Tìm người tham gia thí điểm và chuẩn bị mẫu quy trình cho các tác vụ phổ biến.

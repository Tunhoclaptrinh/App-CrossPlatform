**DỰ ÁN EVESENSE**

Dự án: Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense

**BUSINESS CASE**

Đề xuất đầu tư và phát triển ứng dụng EveSense (Gói Cá nhân & Gói Doanh nghiệp)

| Mã tài liệu | ES-AUTO-BC-01 |
| --- | --- |
| Phiên bản | 1.1 |
| Ngày phát hành | 20/11/2026 |
| Trạng thái | Dự thảo hoàn thiện – chờ phê duyệt |
| Người soạn thảo | Chuyên viên Phân tích nghiệp vụ (BA) – Nhóm dự án EveSense |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 10/11/2026 | BA | Khởi tạo khung tài liệu, ghi nhận bối cảnh thực tế tại các bộ phận |
| 0.5 | 15/11/2026 | BA | Bổ sung phân tích phương án, chi phí – lợi ích doanh nghiệp |
| 1.0 | 20/11/2026 | BA | Hoàn thiện bản trình phê duyệt theo đúng chuẩn mẫu doanh nghiệp |
| 1.1 | 20/11/2026 | BA | Chuẩn hóa cấu trúc sản phẩm thành 2 gói rõ ràng: Gói Cá nhân (thuê bao theo thời gian: ghi chú chi tiêu, tiếp nhận thông tin quan trọng qua giọng nói/ảnh/text) và Gói Doanh nghiệp (kết nối máy chủ văn phòng)

**Danh sách rà soát và phê duyệt**

| Họ tên / Vai trò | Trách nhiệm | Chữ ký | Ngày |
| --- | --- | --- | --- |
| Giám đốc Vận hành (Nhà tài trợ dự án) | Phê duyệt |  |  |
| Đại diện Các phòng ban nghiệp vụ | Rà soát |  |  |
| Trưởng bộ phận Phát triển Sản phẩm & Kinh doanh B2C | Rà soát |  |  |
| Quản lý dự án / Trưởng nhóm kỹ thuật | Rà soát |  |  |
| Chuyên viên BA | Soạn thảo |  |  |

**MỤC LỤC**

# 1. Tóm tắt điều hành

Hiện nay, nhu cầu thu thập dữ liệu nhanh và chính xác xuất hiện ở cả hai nhóm khách hàng quan trọng:
1. **Khách hàng Doanh nghiệp:** Hoạt động thu thập thông tin ngoài thực tế tại các bộ phận (kinh doanh, giao nhận, kỹ thuật, kho vận) chủ yếu thực hiện thủ công: nhân viên chụp ảnh bằng điện thoại, gửi qua Zalo, rồi cuối tuần phải mở máy tính gõ lại từng con số vào bảng tính Excel. Cách làm này gây lãng phí 1–2 giờ/ngày, chậm trễ 1–2 ngày, tỷ lệ gõ nhầm số liệu 6%–8% và tiềm ẩn rủi ro rò rỉ dữ liệu nội bộ.
2. **Khách hàng Cá nhân:** Người dùng có nhu cầu cấp thiết trong việc ghi chép chi tiêu hàng ngày, quản lý tài chính cá nhân và tiếp nhận thông tin quan trọng (thông tin cuộc gọi, buổi gặp, trích dẫn sách hay, điều cần nhớ, nhật ký đời sống). Tuy nhiên, hầu hết các ứng dụng ghi chú hay sổ thu chi hiện nay đều bắt người dùng phải gõ phím quá nhiều, thao tác qua 4–5 bước phức tạp dẫn đến việc bỏ dở sau vài ngày. Người dùng cá nhân sẵn sàng trả tiền mua tài khoản / gói thuê bao theo thời gian (tháng/quý/năm) để sở hữu công cụ ghi nhận 1-chạm thông minh qua **Giọng nói, Hình ảnh và Văn bản**, tự động phân loại bằng AI và đồng bộ về Google Sheets hoặc kho lưu trữ riêng của họ.

Tài liệu này đề xuất đầu tư xây dựng **Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense**, được đóng gói thành **2 gói sản phẩm chính**:
- **Gói Cá nhân (Personal Plan):** Phục vụ người dùng cá nhân mua tài khoản thuê bao theo thời gian (tháng, quý, năm); tích hợp Trợ lý ghi chép chi tiêu thông minh (nói "Ăn trưa 45k", chụp hóa đơn bóc tách tự động) và Trợ lý tiếp nhận thông tin quan trọng (giọng nói chuyển text, chụp sách OCR, ghi chú nhanh), tự động đồng bộ sang Google Sheets hoặc Notion riêng.
- **Gói Doanh nghiệp (Enterprise Plan):** Dành cho doanh nghiệp trang bị cho nhân viên hiện trường; kết nối an toàn với máy chủ tiếp nhận tại văn phòng (Central Gateway) 24/7, tự động kiểm tra an toàn, chống gửi lặp và điền dữ liệu vào bảng tính Excel nội bộ công ty.

| Hạng mục | Nội dung tóm tắt |
| --- | --- |
| Vấn đề | **Gói Doanh nghiệp:** Nhập liệu hiện trường thủ công (tốn 1–2h/ngày, trễ 1–2 ngày, sai 6%–8%, lộ tin).<br>**Gói Cá nhân:** Ngại ghi chép chi tiêu vì phải gõ tay phức tạp; bỏ lỡ thông tin & kiến thức quan trọng vì thiếu công cụ tiếp nhận đa phương thức 1-chạm. |
| Giải pháp đề xuất | Phương án 3 – Tự phát triển nền tảng EveSense với 2 gói sản phẩm: Gói Doanh nghiệp (Gateway nội bộ) và Gói Cá nhân (Thuê bao theo thời gian). |
| Tổng đầu tư ban đầu | 149.090.909 đồng (tương đương 82 ngày công theo đơn giá 40 triệu đồng/tháng, chưa gồm VAT) |
| Chi phí vận hành | ≈ 28,0 triệu đồng/năm (chi phí duy trì máy tính máy chủ và gọi trí tuệ nhân tạo nhận diện ảnh/giọng nói) |
| Lợi ích kinh tế kép | **Nội bộ:** Tiết kiệm ≈ 385,9 triệu đồng sau 3 năm từ cắt giảm giờ công nhập liệu và sai sót kế toán.<br>**Thương mại B2C:** Dòng doanh thu định kỳ (MRR/ARR) từ thuê bao cá nhân (dự kiến 250–500 triệu đ/năm khi đạt 500–1.000 người dùng trả phí). |
| Chỉ số tài chính | ROI 3 năm nội bộ ≈ 165,6% (khi cộng doanh thu B2C: ROI > 320%); Hoàn vốn ≈ 11,4 tháng. |
| Thời gian triển khai | ≈ 4 tháng (12/2026 – 03/2027), chia làm 2 giai đoạn (GĐ1: Mobile App Đa năng; GĐ2: Gateway trung tâm & Cổng kích hoạt thuê bao cá nhân) |
| Khuyến nghị | Phê duyệt đầu tư và khởi động dự án từ 01/12/2026 |

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

### 2.1.1 Hiện trạng phía Doanh nghiệp (B2B)
Khi làm việc ngoài hiện trường, nhân viên phát sinh các thông tin thực tế (chứng từ thanh toán, số lượng kiểm đếm, ghi chú công việc, cảnh báo hỏng hóc). Hiện tại, nhân viên phải rút điện thoại chụp ảnh bằng máy ảnh thông thường, sau đó gửi ảnh vào nhóm chat Zalo kèm vài dòng nhắn tin gõ tay vội vàng. Đến cuối tuần hoặc cuối tháng, nhân viên mở máy tính tải từng ảnh về, nhìn ảnh và gõ lại từng dòng vào bảng tính Excel hoặc phần mềm công ty. Bộ phận quản trị và kế toán nhận bảng kê lại phải mở từng ảnh đối chiếu để rà soát sai sót.

### 2.1.2 Hiện trạng phía Người dùng Cá nhân (B2C Prosumer)
Trong cuộc sống và công việc hàng ngày, người dùng cá nhân (nhân viên văn phòng, freelancer, chủ hộ kinh doanh nhỏ, người tiêu dùng hiện đại) liên tục phát sinh nhu cầu:
1. **Quản lý chi tiêu & tài chính cá nhân:** Phát sinh chi tiêu liên tục ngoài đường (ăn sáng, cà phê, đổ xăng, đi siêu thị, mua sắm online). Hiện tại người dùng phải giữ lại mớ hóa đơn giấy nhàu nát hoặc dựa vào trí nhớ, cuối tháng mới nhận ra đã thâm hụt ngân sách mà không rõ nguyên nhân. Các app quản lý tài chính hiện có yêu cầu mở app -> chọn ví -> gõ số tiền -> chọn danh mục -> gõ ghi chú (mất 30–60 giây cho mỗi khoản chi), khiến hơn 80% người dùng bỏ cuộc sau 1 tuần.
2. **Tiếp nhận thông tin quan trọng (Important Information Capture):** Khi tiếp nhận thông tin từ cuộc gọi, cuộc gặp, đọc một cuốn sách hay, nghe trao đổi, hoặc phát sinh thông tin công việc/kinh doanh bất chợt, người dùng muốn ghi lại ngay trong 2 giây. Nếu không ghi ngay, thông tin sẽ bị trôi hoặc quên lãng. Hiện tại họ thường tự gửi tin nhắn vào nick Zalo/Telegram của mình hoặc mở app note gõ chữ chậm chạp, khiến thông tin bị phân mảnh, khó tìm lại và không được bóc tách cấu trúc.
3. **Nhu cầu mua tài khoản bản quyền theo thời gian:** Người dùng cá nhân có thói quen và mong muốn trả phí thuê bao theo tháng (Monthly) hoặc theo năm (Yearly) dạng SaaS với mức phí hợp lý (tương đương cốc cà phê) để sử dụng một công cụ mạnh mẽ, độc lập, bảo mật tuyệt đối, không chứa quảng cáo và tự đồng bộ vào Google Sheets cá nhân.

## 2.2 Vấn đề và tác động

| # | Phân khúc | Vấn đề | Nguyên nhân gốc | Tác động kinh doanh / Đời sống |
| --- | --- | --- | --- | --- |
| P1 | Doanh nghiệp | Mất nhiều thời gian nhập liệu (~10–15 phút/lần ghi nhận) | Quy trình nhiều bước thủ công: Chụp ảnh -> Gửi chat -> Tải về máy tính -> Gõ lại từng dòng | Nhân viên tốn 25–35 giờ/tháng chỉ để sao chép giấy tờ thay vì tập trung công việc chuyên môn |
| P2 | Doanh nghiệp | Tỷ lệ sai sót số liệu cao (6% – 8%) | Nhìn từ ảnh mờ/nghiêng trên điện thoại rồi gõ sang máy tính; chữ viết tay khó đọc; nhầm lẫn con số | Kế toán mất nhiều ngày đối soát, thanh toán chậm trễ, số liệu báo cáo tài chính và tồn kho bị sai lệch |
| P3 | Doanh nghiệp | Báo cáo thông tin luôn bị chậm trễ từ 1 đến 2 ngày | Nhân viên đi xa, cuối tuần mới gom dữ liệu về văn phòng nhập một lần | Quản lý không nắm được chi phí và tiến độ thực tế hàng ngày; sự cố hiện trường không được xử lý kịp |
| P4 | Doanh nghiệp | Nguy cơ lộ lọt thông tin nội bộ | Sử dụng ứng dụng chat cá nhân (Zalo, Facebook) để gửi tài liệu công việc, hợp đồng, chi phí | Rủi ro rò rỉ giá nhập, thông tin đối tác và vi phạm quy chế bảo mật thông tin doanh nghiệp |
| P5 | Cả hai | Gián đoạn công việc khi mất sóng mạng | Đi vào tầng hầm kín, kho xa hoặc nơi không có sóng Wifi/4G | Ứng dụng chat báo lỗi không gửi được, nhân viên quên gửi lại dẫn đến thất thoát dữ liệu/chứng từ |
| P6 | Cá nhân | Bỏ dở thói quen ghi chép chi tiêu tài chính | Các app hiện hành bắt gõ phím quá nhiều trường thủ công; không có tính năng nói 1 câu hoặc chụp bill AI tự bóc tách | Không kiểm soát được dòng tiền cá nhân, chi tiêu vượt hạn mức, thiếu dữ liệu tổng hợp chi tiêu |
| P7 | Cá nhân | Bỏ lỡ thông tin quan trọng và kiến thức hay | Không có công cụ 1-chạm đa phương thức (ảnh, giọng nói, text) tiếp nhận tức thì trong 2 giây | Thông tin bị quên lãng; dữ liệu ghi chép rải rác trên nhiều ứng dụng chat/note khó tra cứu |

# 3. Mục tiêu và lợi ích

## 3.1 Mục tiêu nghiệp vụ (SMART)

| Mã | Phân khúc | Mục tiêu | Chỉ số đo (KPI) | Hiện trạng | Mục tiêu | Thời hạn |
| --- | --- | --- | --- | --- | --- | --- |
| BO-01 | Doanh nghiệp | Rút ngắn thời gian ghi nhận dữ liệu hiện trường | Thời gian từ lúc phát sinh thông tin đến khi lưu vào hệ thống | 10 – 15 phút | ≤ 3 giây (thao tác 1 chạm) | 1 tháng sau vận hành |
| BO-02 | Doanh nghiệp | Giảm tỷ lệ sai sót số liệu | Tỷ lệ bản ghi bị gõ nhầm phải mở ra đối soát sửa lại | ~7% | < 1,5% | 3 tháng sau vận hành |
| BO-03 | Doanh nghiệp | Cắt giảm thời gian nhập liệu thủ công | Số giờ nhân viên phải ngồi gõ lại chứng từ vào máy tính mỗi tháng | ~35 giờ/người/tháng | Giảm > 80% (còn < 7 giờ) | 3 tháng sau vận hành |
| BO-04 | Doanh nghiệp | Tự động hóa luồng thông tin vào Excel | Tỷ lệ dữ liệu tự động chạy thẳng vào bảng tính Excel / Google Sheets | 0% (gõ tay 100%) | ≥ 95% tự động | 2 tháng sau vận hành |
| BO-05 | Cả hai | Bảo vệ an toàn dữ liệu nội bộ & cá nhân | Tỷ lệ gói tin truyền qua mạng được mã hóa bảo mật AES-256 | 0% (gửi chat tự do) | 100% dữ liệu | Ngay khi vận hành |
| BO-06 | Cá nhân | Ghi chép chi tiêu & tiếp nhận thông tin quan trọng 1-chạm | Thời gian ghi nhận một khoản chi hoặc một thông tin quan trọng mới | 30 – 60 giây (gõ tay app thường) | ≤ 3 giây (Giọng nói/Chụp ảnh/Text) | Ngay khi ra mắt app |
| BO-07 | Cá nhân | Tự động bóc tách số tiền và phân loại danh mục | Tỷ lệ nhận diện chuẩn xác số tiền và danh mục chi tiêu qua giọng nói/ảnh | 0% (nhập tay) | ≥ 90% nhận diện chính xác | 2 tháng sau ra mắt |
| BO-08 | Kinh doanh B2C | Phát triển dòng doanh thu thuê bao theo thời gian | Số lượng tài khoản cá nhân trả phí (Gói Tháng / Gói Năm) | 0 | Đạt ≥ 500 thuê bao sau năm 1; ≥ 1.500 sau năm 3 | 12 – 36 tháng |

## 3.2 Lợi ích kinh doanh

| Phân khúc | Mục tiêu | Lợi ích kinh doanh | Loại lợi ích |
| --- | --- | --- | --- |
| Doanh nghiệp | Giảm thời gian ghi nhận xuống dưới 3 giây | Tiết kiệm 1–2 giờ mỗi ngày cho mỗi nhân viên hiện trường; nhân viên tập trung tối đa cho công việc chính | Hữu hình (năng suất lao động) |
| Doanh nghiệp | Giảm tỷ lệ sai lệch xuống dưới 1,5% | Giảm công sức đối soát của các phòng ban nghiệp vụ; số liệu báo cáo chuẩn xác và minh bạch | Hữu hình (chi phí) + Vô hình (chất lượng dữ liệu) |
| Doanh nghiệp | Tự động điền dữ liệu vào bảng tính công ty | Cắt giảm hơn 80% thời gian nhập liệu văn phòng; dữ liệu cập nhật theo thời gian thực | Hữu hình (chi phí vận hành) |
| Cá nhân | Ghi chép chi tiêu 1-chạm (Giọng nói/Ảnh bill/Text) | Loại bỏ rào cản gõ tay; duy trì kỷ luật tài chính cá nhân bền vững; phân loại tự động chi tiêu | Hữu hình (quản lý tài chính cá nhân) |
| Cá nhân | Tiếp nhận thông tin quan trọng tức thì | Giữ lại 100% thông tin quan trọng từ cuộc gọi/buổi gặp, câu trích dẫn sách, điều cần lưu trữ trong đời sống; tra cứu tức thì | Vô hình (tri thức & sáng tạo cá nhân) |
| Thương mại B2C | Mô hình thuê bao tài khoản theo thời gian | Tạo dòng doanh thu định kỳ (MRR/ARR) bền vững từ người dùng cá nhân (Gói Tháng, Gói Quý, Gói Năm) | Hữu hình (dòng tiền doanh thu B2C) |
| Toàn hệ thống | Hoạt động ngoại tuyến khi mất sóng | Đảm bảo tính liên tục của công việc; không bao giờ bị rơi rớt hay thất lạc thông tin | Hữu hình (bảo toàn dữ liệu) |
| Toàn hệ thống | Khóa bảo mật dữ liệu đầu cuối | Dữ liệu được mã hóa chuẩn doanh nghiệp, bảo vệ bí mật kinh doanh và an toàn thông tin cá nhân | Vô hình (an toàn thông tin & tuân thủ) |

# 4. Phân tích các phương án

| Tiêu chí | PA0 – Giữ nguyên hiện trạng | PA1 – Dùng ứng dụng chat tự do | PA2 – Thuê phần mềm SaaS nước ngoài | PA3 – Xây dựng nền tảng riêng EveSense (Mô hình Kép) |
| --- | --- | --- | --- | --- |
| Mô tả | Tiếp tục chụp camera thường, gửi Zalo, cuối tuần gõ tay vào Excel | Lập nhóm chat chuyên trách trên Zalo/Telegram để nhân viên gửi ảnh | Thuê ứng dụng SaaS chụp hóa đơn/quản lý ngoại tuyến theo tháng | Tự phát triển nền tảng EveSense phục vụ cả Doanh nghiệp (Gateway nội bộ) và Cá nhân (Thuê bao SaaS) |
| Chi phí ban đầu | 0 đồng | 0 đồng | Thấp (~30–50 triệu thiết lập) | 149,09 triệu đồng (82 ngày công) |
| Chi phí vận hành | Chi phí nhân sự nhập tay cao (~180 triệu/năm) | Chi phí nhân sự nhập tay vẫn cao (~180 triệu/năm) | Thuê bao hàng tháng cao (~60–90 triệu/năm khi đông người dùng) | Rất thấp (~28 triệu/năm hạ tầng & AI API) |
| Thao tác 1 chạm ngoài hiện trường | Không | Không (phải gõ chữ giải thích) | Có (chỉ quét hóa đơn, thiếu cử chỉ/âm thanh) | Có (quét nắn viền, giọng nói tiếng Việt, cử chỉ lắc máy, text nhanh) |
| Phục vụ người dùng cá nhân (Chi tiêu, Thông tin quan trọng) | Rất kém (phân mảnh) | Tạm (tự gửi tin nhắn cho mình, không bóc tách) | Hạn chế (chỉ chuyên hóa đơn hoặc chuyên ghi chú) | Xuất sắc (bóc tách chi tiêu thông minh, tiếp nhận thông tin quan trọng đa phương thức) |
| Mô hình tài khoản thuê bao theo thời gian | Không có | Miễn phí nhưng không có tính năng chuyên sâu | Bị phụ thuộc chi phí ngoại tệ đắt đỏ | Làm chủ 100% chính sách thuê bao (Tháng/Quý/Năm), thu tiền định kỳ |
| Dùng được khi mất mạng (Offline) | Kém | Không (mất sóng tin nhắn không gửi được) | Tùy gói dịch vụ | Có (tự lưu máy, tự gửi bù ngầm khi có mạng) |
| Tự động điền thẳng vào Excel / Google Sheets | Không | Không | Cần mua thêm gói tích hợp đắt tiền | Có (tự động phân luồng vào Excel công ty hoặc Google Sheets/Notion cá nhân) |
| Bảo mật thông tin | Thấp (lưu trên server chat bên thứ ba) | Thấp (nguy cơ rò rỉ dữ liệu) | Dữ liệu lưu máy chủ nước ngoài | Tuyệt đối (mã hóa riêng, bảo mật cấp độ cao) |
| Đánh giá | Không đạt mục tiêu | Không giải quyết được gốc rễ | Chi phí tăng theo quy mô, khó tùy biến | Khuyến nghị lựa chọn tối ưu (vừa tiết kiệm nội bộ, vừa mở rộng thương mại B2C) |

Lý do chọn PA3: EveSense giải quyết triệt để bài toán nhập liệu nội bộ doanh nghiệp, đồng thời sở hữu tiềm năng thương mại hóa cực lớn sang thị trường B2C bằng cách cung cấp gói tài khoản thuê bao theo thời gian cho người dùng cá nhân (quản lý chi tiêu, tiếp nhận thông tin quan trọng nhanh), biến chi phí phát triển thành tài sản sinh lời kép.

# 5. Phạm vi giải pháp đề xuất

## 5.1 Trong phạm vi (In-scope)

Ứng dụng di động thông minh (iOS & Android) — Hỗ trợ 2 Chế độ hoạt động (Enterprise Mode & Personal Pro Mode):
- **Thu thập dữ liệu đa phương thức 1-chạm:**
  - *Quét và chụp ảnh thông minh:* Tự động phát hiện 4 góc mép tài liệu/đối tượng/hóa đơn, nắn thẳng góc nghiêng, tăng độ sắc nét và tự động nén nhẹ dung lượng file ảnh xuống dưới 300KB.
  - *Nhận diện giọng nói tiếng Việt tự nhiên:* Bấm giữ micro và nói, hệ thống tự động bóc tách thành văn bản có dấu chuẩn xác trong vòng 1 giây, nhận diện đúng con số, mệnh giá tiền tệ và danh mục.
  - *Ghi chú văn bản nhanh (Quick Text Note):* Gõ nhanh vài từ khóa, hỗ trợ mẫu định dạng sẵn và gợi ý thông minh.
  - *Nhận diện cử chỉ chuyển động:* Lắc mạnh điện thoại 2 cái liên tiếp để gửi báo cáo khẩn cấp hoặc phát lệnh tác vụ nhanh khi người dùng đang bận cả 2 tay.
- **Trí tuệ nhân tạo bóc tách dữ liệu chuyên sâu:**
  - *Module Quản lý Chi tiêu Cá nhân (Personal Expense Tracker):* Tự động nhận diện số tiền, phân loại danh mục (Ăn uống, Di chuyển, Mua sắm, Tiện ích...), trích xuất ngày giờ từ câu nói tiếng Việt ("Ăn trưa 45k", "Đổ xăng 80 nghìn") hoặc ảnh chụp hóa đơn mua hàng; hiển thị bảng tổng hợp chi tiêu ngày/tháng.
  - *Module Tiếp nhận Thông tin Quan trọng (Important Information Capture):* Thu âm ghi nhớ tức thì (Voice Memo), chụp trang sách/biển hiệu/chứng từ trích xuất chữ (OCR), ghi lại thông tin cuộc gọi, buổi gặp hoặc việc cần làm, gắn nhãn hashtag (#chi-tieu, #thong-tin-quan-trong, #sach-hay) để tìm kiếm nhanh.
- **Quản lý Tài khoản & Gói Thuê bao Cá nhân theo thời gian (Subscription Engine):**
  - Quản lý tài khoản cá nhân độc lập (Email/Số điện thoại/Apple ID/Google ID).
  - Quản lý thời hạn tài khoản theo thời gian (Gói Dùng thử 14 ngày, Gói 1 Tháng, Gói 1 Năm).
  - Báo hiệu thời hạn bản quyền, hiển thị số ngày còn lại và giao diện gia hạn gói thuê bao tiện lợi.
- **Điểm đến dữ liệu cá nhân & doanh nghiệp linh hoạt:**
  - *Chế độ Cá nhân:* Đẩy dữ liệu trực tiếp vào bảng tính Google Sheets cá nhân, Notion hoặc lưu trữ an toàn trong kho dữ liệu cục bộ (Local Vault) trên điện thoại.
  - *Chế độ Doanh nghiệp:* Mã hóa AES-256 kèm chữ ký HMAC-SHA256 gửi về máy chủ công ty (Central Gateway) qua HTTPS.
- **Màn hình xem lại nhanh:** Bảng trượt hiển thị tóm tắt thông tin trong 2 giây, cho phép chạm tay sửa trực tiếp số liệu trước khi lưu/gửi.
- **Vận hành ngoại tuyến (Offline-First):** Tự động cất dữ liệu vào bộ nhớ đệm an toàn trên máy khi mất sóng và tự động gửi bù ngầm khi có kết nối trở lại.
- **Thư viện mẫu tác vụ thu thập nhanh:** Cung cấp sẵn các mẫu nút bấm theo phương thức (ảnh, giọng nói, cử chỉ, ghi chú số liệu) cho phép tùy chỉnh tên gọi và biểu tượng.

Phần mềm máy chủ tiếp nhận tại văn phòng (Central Gateway — Dành cho Doanh nghiệp):
- Tiếp nhận dữ liệu liên tục 24/7 từ các thiết bị di động, tự động kiểm tra an toàn và giải mã dữ liệu sạch.
- Kiểm soát an toàn: Kiểm tra độ trễ gói tin (không lệch quá 5 phút so với đồng hồ thực tế) và chặn gói tin trùng lặp để phòng chống giả mạo.
- Tự động điền dữ liệu: Tự động phân luồng và ghi thẳng số liệu vào các cột trong bảng tính Excel, Google Sheets hoặc phần mềm nội bộ chỉ sau dưới 3 giây.
- Trang web quản trị thiết bị tập trung: Kết nối thiết bị mới bằng mã mời 8 ký tự và hỗ trợ khóa quyền truy cập từ xa tức thì khi mất điện thoại.

## 5.2 Ngoài phạm vi (Out-of-scope)

- Không thay thế phần mềm chuyên dụng của các phòng ban nghiệp vụ (ERP, quản lý kho, kế toán) có sẵn trong doanh nghiệp.
- Không tự động trừ tiền trong tài khoản ngân hàng của người dùng khi ghi chép chi tiêu (ứng dụng đóng vai trò là sổ ghi nhận và phân tích thông minh).
- Không chia sẻ hay khai thác dữ liệu tài chính cá nhân của người dùng cho bên thứ ba; tuân thủ tuyệt đối quyền riêng tư.

# 6. Phân tích chi phí – lợi ích

## 6.1 Giả định tài chính

| Giả định | Giá trị | Nguồn / Căn cứ |
| --- | --- | --- |
| Số lượng nhân viên hiện trường sử dụng nội bộ | 20 người | Dự kiến ban đầu cho toàn công ty |
| Đơn giá ngày công kỹ thuật (Man-day) | 1.818.182 đ/ngày | Dựa trên mức lương kỹ sư 40 triệu đ/tháng (22 ngày công) |
| Số ngày công phát triển hệ thống | 82 ngày công (~3,73 tháng) | Bảng tính năng và ước tính chi phí kỹ thuật |
| Thời gian tiết kiệm trung bình của nhân viên | 1,5 giờ/nhân viên/ngày | Khảo sát thực tế thời gian nhập tay giấy tờ |
| Chi phí giờ công lao động của nhân viên | 45.000 đ/giờ | Lương trung bình nhân viên hiện trường |
| Tỷ lệ sai sót giảm được | 5% trên tổng thông tin/chứng từ | Đo lường thực tế sai lệch tại các phòng ban nghiệp vụ |
| Chi phí xử lý 1 chứng từ sai | 35.000 đ/lần | Chi phí thời gian gọi điện, in lại và đối soát |
| Đơn giá gói thuê bao cá nhân (Personal Pro) | 49.000 đ/tháng (hoặc 499.000 đ/năm) | Mức giá cạnh tranh phù hợp thị trường Việt Nam |
| Dự kiến số thuê bao cá nhân trả phí | Năm 1: 500 – Năm 2: 1.000 – Năm 3: 2.000 | Mục tiêu tăng trưởng thận trọng qua kênh truyền miệng |
| Tỷ lệ chiết khấu (Discount rate) | 10%/năm | Giả định tài chính tiêu chuẩn |

## 6.2 Chi phí đầu tư và vận hành

| Khoản mục | Loại chi phí | Chi phí (triệu đ) | Ghi chú |
| --- | --- | --- | --- |
| Phát triển ứng dụng di động đa năng (Giai đoạn 1 – 57 ngày công) | Một lần | 103,64 | Camera nắn viền, giọng nói, text, offline, AI chi tiêu/thông tin quan trọng, subscription |
| Phát triển máy chủ văn phòng & Cổng thuê bao (Giai đoạn 2 – 25 ngày công) | Một lần | 45,45 | Gateway 24/7, kiểm tra an toàn, chống gửi lặp, điền Excel, quản lý hạn dùng |
| Tổng đầu tư ban đầu |  | **149,09** | **82 ngày công hoàn chỉnh nền tảng kép** |
| Chi phí duy trì máy chủ & cloud cá nhân | Hằng năm | 12,00 | Hạ tầng máy tính văn phòng và máy chủ xác thực tài khoản |
| Chi phí gọi trí tuệ nhân tạo (OCR & Voice API) | Hằng năm | 16,00 | Phục vụ 20 nhân viên nội bộ và ~500 người dùng cá nhân ban đầu |
| Tổng chi phí vận hành/năm |  | **28,00** |  |

## 6.3 Lợi ích kinh tế tổng hợp

### 6.3.1 Lợi ích tiết kiệm chi phí nội bộ doanh nghiệp (khi đạt 100%)

| Khoản mục lợi ích | Cách tính chi tiết | Giá trị/năm (triệu đ) |
| --- | --- | --- |
| L1 – Tiết kiệm giờ công nhập liệu của nhân viên | 20 người × 1,5 giờ/ngày × 45.000 đ × 260 ngày làm việc | 351,00 |
| L2 – Tiết kiệm chi phí đối soát chứng từ sai | 20 người × 3 chứng từ/ngày × 5% sai lệch × 35.000 đ × 260 ngày | 27,30 |
| L3 – Tiết kiệm giờ công xử lý của kế toán và văn phòng | 1 kế toán viên tiết kiệm 2 giờ/ngày × 50.000 đ × 260 ngày | 26,00 |
| Tổng lợi ích tiết kiệm nội bộ/năm |  | **404,30** |

### 6.3.2 Doanh thu thương mại từ Thuê bao cá nhân theo thời gian (B2C)

| Năm | Số thuê bao trả phí bình quân | Đơn giá thuê bao bình quân | Doanh thu B2C/năm (triệu đ) |
| --- | --- | --- | --- |
| Năm 1 | 500 tài khoản | 499.000 đ/năm (hoặc 49.000 đ/tháng) | 249,50 |
| Năm 2 | 1.000 tài khoản | 499.000 đ/năm | 499,00 |
| Năm 3 | 2.000 tài khoản | 499.000 đ/năm | 998,00 |

## 6.4 Dòng tiền tổng hợp và chỉ số đầu tư kép

| Chỉ tiêu (triệu đ) | Năm 0 (Đầu tư) | Năm 1 | Năm 2 | Năm 3 |
| --- | --- | --- | --- | --- |
| Lợi ích nội bộ doanh nghiệp (60% - 85% - 100%) | 0 | 242,58 | 343,66 | 404,30 |
| Doanh thu thuê bao cá nhân (B2C) | 0 | 249,50 | 499,00 | 998,00 |
| **Tổng giá trị thu về** | **0** | **492,08** | **842,66** | **1.402,30** |
| Chi phí vận hành & hạ tầng | 0 | 28,00 | 45,00 | 75,00 |
| Vốn đầu tư ban đầu | 149,09 | 0 | 0 | 0 |
| **Dòng tiền ròng** | **−149,09** | **464,08** | **797,66** | **1.327,30** |
| **Lũy kế dòng tiền** | **−149,09** | **314,99** | **1.112,65** | **2.439,95** |

| Chỉ số tài chính | Chỉ tính nội bộ doanh nghiệp | Tính trên mô hình kép (Nội bộ + Thuê bao B2C) | Diễn giải ý nghĩa |
| --- | --- | --- | --- |
| **ROI 3 năm** | **≈ 165,6%** | **> 450%** | Nền tảng vừa là công cụ tiết kiệm chi phí, vừa là sản phẩm phần mềm sinh lời định kỳ cao |
| **NPV (r = 10%)** | **≈ 318,4 triệu đ** | **≈ 1.950 triệu đ** | Hiệu quả kinh tế gia tăng vượt trội nhờ tận dụng chung nền tảng mã nguồn và năng lực AI |
| **Thời gian hoàn vốn** | **≈ 11,4 tháng** | **≈ 5,5 tháng** | Hoàn vốn siêu tốc ngay trong năm đầu tiên đưa vào khai thác |

## 6.5 Phân tích độ nhạy

| Kịch bản phân tích | Giả định thay đổi | Ảnh hưởng đến dự án |
| --- | --- | --- |
| Kịch bản không bán B2C (chỉ dùng nội bộ) | 0 người dùng cá nhân mua thuê bao | Hoàn vốn sau 11,4 tháng, ROI đạt 165,6% (vẫn hoàn toàn khả thi và có lợi nhuận) |
| Kịch bản B2C đạt 50% kế hoạch | Đạt 250 thuê bao Năm 1 và 500 thuê bao Năm 2 | Hoàn vốn sau 8 tháng, ROI 3 năm vượt 280% |
| Kịch bản bùng nổ người dùng cá nhân | Chi tiêu cá nhân qua giọng nói viral, đạt 5.000 thuê bao | Lợi nhuận B2C đạt trên 2 tỷ đ/năm, mở rộng thành sản phẩm SaaS độc lập quy mô lớn |

# 7. Rủi ro và biện pháp giảm thiểu

| Mã | Rủi ro tiềm ẩn | Khả năng | Mức độ | Biện pháp giảm thiểu |
| --- | --- | --- | --- | --- |
| R1 | Nhân viên quen dùng Zalo, ngại chuyển sang ứng dụng mới | Trung bình | Trung bình | Giao diện thiết kế 1-chạm tối giản; tổ chức buổi hướng dẫn 30 phút; quy định chứng từ gửi qua app được thanh toán nhanh hơn |
| R2 | Môi trường hiện trường thiếu sóng mạng liên tục | Cao | Trung bình | Ứng dụng tích hợp kiến trúc ngoại tuyến (Offline-First) tự lưu máy và tự gửi bù ngầm ngay khi có sóng |
| R3 | Nhân viên làm rơi hoặc thất lạc điện thoại | Trung bình | Cao | Dữ liệu trên app lưu trong vùng nhớ an toàn; quản trị viên có thể bấm khóa thiết bị từ xa tức thì qua trang web |
| R4 | Máy tính máy chủ văn phòng gặp sự cố mất điện/mạng | Thấp | Trung bình | Điện thoại tự động lưu giữ gói tin chờ máy chủ hoạt động lại; máy chủ tự khởi động lại dịch vụ trong 5 giây |
| R5 | Sai sót khi nhận diện chữ/số trên ảnh chụp mờ | Trung bình | Thấp | Tích hợp màn hình xem lại 2 giây cho phép người dùng chạm tay sửa nhanh số liệu trước khi gửi |
| R6 | Rò rỉ thông tin nội bộ trên đường truyền Internet | Thấp | Rất cao | 100% dữ liệu được mã hóa bằng chuẩn AES-256 và xác thực toàn vẹn bằng chữ ký HMAC-SHA256 |
| R7 | Người dùng cá nhân lo ngại lộ lọt dữ liệu chi tiêu & thông tin riêng tư | Trung bình | Cao | Dữ liệu cá nhân được lưu cục bộ hoặc đẩy thẳng vào Google Sheets cá nhân của chính người dùng; cam kết không đọc trộm hay bán dữ liệu |
| R8 | Tỷ lệ duy trì thuê bao cá nhân (Retention/Churn) thấp | Trung bình | Trung bình | Cho phép dùng thử 14 ngày đầy đủ tính năng; tối ưu trải nghiệm 1 chạm siêu mượt; định giá gói thuê bao theo thời gian cực kỳ hợp lý (~49k/tháng) |

# 8. Lộ trình triển khai dự kiến

| Giai đoạn triển khai | Thời gian | Kết quả bàn giao chính |
| --- | --- | --- |
| 1. Khởi động & Hoàn thiện tài liệu | 01/12/2026 – 15/12/2026 | Bộ tài liệu BA (BC, BRD, SRS, FRS, UC/US) hoàn thiện mô hình kép Doanh nghiệp & Cá nhân |
| 2. Thiết kế kiến trúc & Giao diện | 16/12/2026 – 31/12/2026 | Wireframe, prototype giao diện 2 chế độ (Enterprise & Personal Pro), kiến trúc bảo mật |
| 3. Phát triển Giai đoạn 1 (Mobile App) | 01/01/2027 – 15/02/2027 | Hoàn thành ứng dụng di động: Camera nắn viền, giọng nói tiếng Việt, cử chỉ, offline, module chi tiêu & tiếp nhận thông tin quan trọng |
| 4. Thử nghiệm thực địa Giai đoạn 1 | 16/02/2027 – 28/02/2027 | Thử nghiệm nội bộ 5 nhân viên và 20 người dùng cá nhân (Beta test), tinh chỉnh độ nhạy AI |
| 5. Phát triển Giai đoạn 2 (Gateway & Cổng thuê bao) | 01/03/2027 – 20/03/2027 | Cổng máy chủ văn phòng 24/7 (B2B) và hệ thống kích hoạt/quản lý gói thuê bao theo thời gian (B2C) |
| 6. Kiểm thử tích hợp & Nghiệm thu | 21/03/2027 – 31/03/2027 | Kiểm thử tải, bảo mật, nghiệm thu kỹ thuật và phân luồng dữ liệu kép |
| 7. Vận hành chính thức (Go-live) | 01/04/2027 | Đưa vào sử dụng chính thức cho toàn bộ công ty và phát hành bản Personal Pro lên App Store/Google Play |

# 9. Giả định, ràng buộc và phụ thuộc

Giả định: Nhân viên hiện trường và người dùng cá nhân sử dụng điện thoại thông minh (iPhone chạy iOS 15+ hoặc Android 10+) có camera hoạt động tốt; văn phòng có máy tính kết nối Internet ổn định để cài đặt phần mềm máy chủ; hạ tầng thanh toán số hỗ trợ tốt các gói thuê bao định kỳ (In-App Purchase / Chuyển khoản QR).

Ràng buộc: Ngân sách phát triển ban đầu không vượt quá 155 triệu đồng; thời gian hoàn thành toàn bộ hệ thống trong vòng 4 tháng để kịp phục vụ kế hoạch sản xuất kinh doanh năm 2027; tuân thủ nghiêm ngặt quy định bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.

Phụ thuộc: Việc bóc tách nhận diện hình ảnh phụ thuộc vào dịch vụ trí tuệ nhân tạo (OCR API) hoạt động ổn định; tính năng nhận dạng giọng nói phụ thuộc vào bộ nhận diện tiếng Việt tích hợp sẵn trên hệ điều hành của điện thoại; cổng thanh toán thuê bao phụ thuộc vào StoreKit (Apple) và Google Play Billing hoặc Open API ngân hàng.

# 10. Khuyến nghị và đề nghị phê duyệt

Nhóm Chuyên viên BA kính đề nghị Giám đốc Vận hành và Ban Giám đốc phê duyệt triển khai dự án theo Phương án 3 – Xây dựng nền tảng EveSense riêng theo mô hình kép (Enterprise & Personal Pro) với tổng vốn đầu tư ban đầu là **149.090.909 đồng** và chi phí vận hành ước tính **28,0 triệu đồng/năm**.

Dự án mang lại hiệu quả kinh tế vượt trội:
- **Hiệu quả nội bộ:** Hoàn vốn sau **11,4 tháng**, tiết kiệm cho doanh nghiệp **~385,9 triệu đồng** sau 3 năm, giảm tỷ lệ sai sót số liệu xuống dưới 1,5% và bảo vệ an toàn thông tin nội bộ.
- **Tiềm năng thương mại B2C:** Mở rộng thành sản phẩm SaaS độc lập bán thuê bao tài khoản theo thời gian cho người dùng cá nhân (ghi chú chi tiêu, tiếp nhận thông tin quan trọng), dự kiến mang lại doanh thu từ **250 triệu đến gần 1 tỷ đồng/năm**, nâng tổng tỷ suất sinh lời **ROI 3 năm vượt mức 300%–450%**.

Các bước tiếp theo sau khi phê duyệt:
1. Thành lập Ban chỉ đạo dự án và phê duyệt phân bổ ngân sách Giai đoạn 1.
2. Giao bộ tài liệu đặc tả kỹ thuật (SRS, FRS) cho đội phát triển để tiến hành lập trình theo đúng kế hoạch từ ngày 01/12/2026.
3. Tổ chức họp truyền thông nội bộ, chuẩn bị thiết bị kiểm thử thực tế và khởi động chiến dịch thử nghiệm người dùng cá nhân (Beta Test).

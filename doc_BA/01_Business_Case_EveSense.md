**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**BUSINESS CASE**

Đề xuất xây dựng EveSense – nút hành động di động cho cá nhân, mở rộng thành gói Doanh nghiệp thiết lập quy trình tự động (B2B)

| Mã tài liệu | ES-AUTO-BC-01 |
| --- | --- |
| Phiên bản | 3.1 |
| Ngày phát hành | 11/12/2026 |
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
| 2.0 | 01/12/2026 | BA | Định vị lại sản phẩm thành nút hành động di động: dữ liệu nghiệp vụ nằm ở hệ thống đích, app không phải sổ chi tiêu hay kho ghi chú. Thay 2 gói bằng 3 gói Miễn phí / Cao cấp / Doanh nghiệp. Bỏ quy trình doanh nghiệp vẽ lại từ đầu, thay bằng cách cắm vào quy trình sẵn có. Chuyển các số liệu chưa có nguồn thành giả định cần đo khi thí điểm. Chi phí và lộ trình theo quy mô nhóm 3 người. |
| 2.1 | 11/12/2026 | BA | Bổ sung mẫu tác vụ AI chạy trên đám mây qua n8n/Gateway của người dùng (chi phí máy chủ và model AI do người dùng trả). Thêm so sánh với PA4 (trợ lý AI đa năng) và PA5 (tự dựng chatbot + quy trình tự động hóa). Thêm rủi ro R9, R10. Cập nhật giả định AI, ràng buộc và phụ thuộc cho khớp bản dựng ngày 11/12/2026. |
| 2.2 | 11/12/2026 | BA | Thêm mục 2.3 về bằng chứng hiện có và kế hoạch phỏng vấn sơ bộ (Phụ lục A). Bổ sung phạm vi theo bản dựng ngày 11/12/2026: trò chuyện AI nhiều lượt, nhận nội dung chia sẻ, nhắc việc trên máy, luồng mẫu cho cả n8n và Make. Thêm so sánh các cách thu tiền (mục 6.3), tiêu chí tiếp tục – điều chỉnh – dừng sau thí điểm (mục 6.6), giả định và rủi ro R11, R12. |
| 2.3 | 11/12/2026 | BA | Viết lại phần mô hình kinh doanh: thêm Business Model Canvas (6.3) và khách hàng mục tiêu ưu tiên (6.4); gói Doanh nghiệp đổi sang phí nền theo doanh nghiệp cộng phí theo thiết bị vượt mức, kèm phí triển khai; đối chiếu giá với AppSheet và SafetyCulture; tính lại kịch bản và thời gian hòa vốn (6.6). Đánh số lại: giả định thành 6.7, tiêu chí quyết định thành 6.8. |
| 3.0 | 11/12/2026 | BA | Chuẩn hóa theo mẫu Business Case của giảng viên (10 mục; mục 6 gồm giả định tài chính, chi phí, lợi ích định lượng, dòng tiền – NPV – hoàn vốn, phân tích độ nhạy). Chốt định vị: EveSense là ứng dụng ghi nhận ở hiện trường, nhóm triển khai và duy trì hộ cho doanh nghiệp nhỏ không có người kỹ thuật. Thêm ví dụ khách hàng, bộ định tuyến AI chọn quy trình, so sánh với tự dựng bot và trợ lý AI kết nối MCP. Lược bỏ chi tiết kỹ thuật (đã có ở SRS, FRS); chuyển Business Model Canvas và câu hỏi phỏng vấn xuống phụ lục. |
| 3.1 | 11/12/2026 | BA | Theo góp ý của nhóm: giữ 3 gói – Miễn phí (cá nhân, nút hành động, là sản phẩm gốc), Cao cấp (tính năng nâng cao cho cả cá nhân và doanh nghiệp), Doanh nghiệp (B2B: thiết lập quy trình tự động, hướng kinh doanh chính); đổi tên gói Cơ bản thành Miễn phí; bổ sung lại mô tả khái quát sản phẩm theo bản v2.x; nêu lý do giữ gói Miễn phí, ranh giới gói Cao cấp – Doanh nghiệp, giá giả định gói Cao cấp (chưa tính vào dòng tiền), rủi ro R11 – R12, câu phỏng vấn 9; sửa khuyến nghị mục 10 theo định vị mới; thêm hướng mở rộng sau thí điểm cho cá nhân (gói mẫu, mẫu nói ý tưởng ra video, credit AI, kênh video ngắn), rủi ro R13 – R16, câu phỏng vấn 10, giai đoạn 6 của lộ trình. Nội dung nghiệp vụ, tính năng và số liệu tài chính giữ nguyên. |
| 3.1 | 12/12/2026 | BA | Chuyển kích hoạt bằng lắc máy, phím tắt (UC-05) sang gói Miễn phí: sửa mô tả gói Miễn phí, Cao cấp, Bảng 5.1 và câu khảo sát 9. |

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
- **[CX]** – giả thuyết, cần kiểm chứng bằng phỏng vấn hoặc thí điểm.

**MỤC LỤC**

# 1. Tóm tắt điều hành

**EveSense là một nút hành động trên điện thoại (Mobile Action Node) [XN].** Sản phẩm xuất phát là ứng dụng miễn phí cho cá nhân: người dùng chọn một mẫu tác vụ, kích hoạt bằng thao tác quen thuộc (chạm, lắc máy, phím tắt), chụp ảnh, nói hoặc nhập nội dung. EveSense gửi nội dung đó tới quy trình đã kết nối (Google Sheets, Notion, Make, n8n…), giữ lại khi mất mạng, theo dõi trạng thái, hiển thị phản hồi và hỏi lại khi quy trình cần người dùng quyết định. EveSense không thay thế hệ thống xử lý; mỗi kịch bản (ghi chi tiêu, ghi nhớ đồ, báo sự cố, thêm lịch…) chỉ là một mẫu tác vụ [XN].

Bài toán tương tự nhưng lớn hơn nằm ở **doanh nghiệp nhỏ có nhân viên làm việc ngoài văn phòng**: thợ sửa chữa, nhân viên kho, giao hàng, công trình. Thông tin từ hiện trường (việc đã làm, tiền đã thu, chi phí, sự cố) hiện được báo qua nhóm Zalo rồi có người nhập lại vào bảng tính. Cách làm này chậm, dễ sót, dễ sai số tiền và khó kiểm soát khi nhân viên nghỉ việc. Cùng cơ chế nút hành động giải quyết được bài toán này: nhân viên chạm một nút, chụp ảnh hoặc nói một câu, thông tin vào đúng bảng tính hoặc quy trình của công ty. Một bộ định tuyến AI đọc nội dung và chọn đúng việc cần ghi; câu chào hỏi hay ngoài công việc chỉ được trả lời ngắn, không ghi; thiếu thông tin thì hỏi lại, đủ mới ghi.

Sản phẩm có 3 gói [ĐX]; gói cao hơn có đủ năng lực của gói thấp hơn:

- **Miễn phí (cá nhân) – sản phẩm gốc:** nút hành động cơ bản – mẫu tác vụ, mở nhanh bằng chạm, widget, lắc máy hoặc phím tắt, chụp/nói/nhập, gửi tới một kết nối tự cấu hình, hàng đợi khi mất mạng, lịch sử, nhắc việc. Nhóm gần như không tốn chi phí nuôi gói này: dữ liệu đi thẳng từ điện thoại tới quy trình do người dùng tự kết nối, nhóm không chạy máy chủ cho gói Miễn phí. Gói này giúp người dùng biết đến và tin EveSense; người đã quen dùng có thể đưa EveSense vào nơi làm việc, trở thành khách của gói Doanh nghiệp [CX].
- **Cao cấp (cá nhân và doanh nghiệp tự vận hành):** tính năng nâng cao – nhiều kết nối, hỏi lại hai chiều, đọc phản hồi bằng giọng nói, AI chạy trên máy, sao lưu cấu hình mã hóa, hồ sơ minh chứng. Mua theo **từng người dùng**, kích hoạt bằng mã; người dùng tự cài, tự cấu hình. Hợp với người dùng nâng cao và doanh nghiệp có người kỹ thuật muốn tự làm. Giá giả định 49.000 đ/người/tháng [ĐX]; là doanh thu phụ, chưa tính vào dòng tiền [CX].
- **Doanh nghiệp (B2B) – hướng kinh doanh chính:** tính theo **từng công ty**. Mọi máy nhân viên có đủ tính năng Cao cấp, cộng thêm phần chỉ gói này có: quản trị viên quản lý thiết bị (Gateway, phát mã QR, thu hồi máy nhân viên nghỉ việc) và nhóm **thiết lập quy trình tự động cho doanh nghiệp** – khảo sát việc nhân viên hay báo, dựng quy trình và bộ định tuyến AI, duy trì hằng tháng. Thu phí triển khai 4 triệu đồng và phí duy trì 700.000 đ/tháng cho tối đa 10 máy [ĐX].

**Vì sao gói Doanh nghiệp là hướng kinh doanh chính:** người dùng cá nhân cần sản phẩm nhưng ít sẵn lòng trả phí. Doanh nghiệp nhỏ có thiệt hại đo được bằng tiền (giờ công nhập lại, sai số tiền, mất ảnh bảo hành) và không tự làm được kỹ thuật, nên sẵn lòng trả cho người làm hộ [CX]. Vì vậy dòng tiền ở mục 6 chỉ tính gói Doanh nghiệp.

Khách hàng ưu tiên của gói Doanh nghiệp là **doanh nghiệp nhỏ không có người làm kỹ thuật [ĐX]**. Với họ, nhóm **triển khai và duy trì hộ**: dựng quy trình, cài ứng dụng cho nhân viên, theo dõi và sửa khi có thay đổi.

| Hạng mục | Nội dung tóm tắt |
| --- | --- |
| Vấn đề | Thông tin hiện trường đến qua chat, phải nhập lại, dễ sót và sai; không dùng được khi mất sóng; dữ liệu công việc nằm trong tài khoản chat cá nhân. |
| Giải pháp đề xuất | PA3 – EveSense: nút hành động (gói Miễn phí, Cao cấp) và gói Doanh nghiệp kèm dịch vụ thiết lập quy trình, duy trì (mục 4). |
| Mô hình kinh doanh | 3 gói [ĐX]: Miễn phí (cá nhân, không thu tiền); Cao cấp (theo từng người, giả định 49.000 đ/tháng, doanh thu phụ, chưa tính vào dòng tiền); Doanh nghiệp (theo công ty: 4 triệu triển khai + 700.000 đ/tháng, doanh thu chính). |
| Khách hàng ưu tiên | Gói Doanh nghiệp: doanh nghiệp nhỏ 5 – 30 người làm việc ngoài văn phòng, không có người kỹ thuật. Người dùng cá nhân dùng gói Miễn phí và Cao cấp. |
| Tổng đầu tư ban đầu | ≈ 37 triệu đồng, chủ yếu là công sức nhóm, đã gồm 10% dự phòng (mục 6.2). |
| Chi phí vận hành | ≈ 11 – 48 triệu đồng/năm tùy số khách hàng, gồm máy chủ và công hỗ trợ (mục 6.4). |
| Thời gian hoàn vốn | ≈ 13 tháng ở kịch bản cơ sở; ≈ 22 tháng ở kịch bản thận trọng (mục 6.4, 6.5). Số liệu là giả định [CX]. |
| Khuyến nghị | Phê duyệt hoàn thiện MVP và thí điểm với 1 – 2 doanh nghiệp; quyết định tiếp tục, điều chỉnh hay dừng theo tiêu chí đặt trước ở mục 10. |

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

Doanh nghiệp nhỏ thường đã có nơi lưu dữ liệu: Excel, Google Sheets hoặc một phần mềm quản lý đơn giản. Nhân viên ở hiện trường báo việc qua nhóm Zalo bằng tin nhắn và ảnh. Cuối ngày, kế toán hoặc quản lý đọc lại tin nhắn và nhập tay. Khi cần duyệt một khoản chi, nhân viên phải gọi điện hoặc chờ trả lời trong nhóm chat. Doanh nghiệp không có người kỹ thuật nên không tự làm được công cụ riêng.

**Ví dụ điển hình (giả định để minh họa):** một công ty lắp đặt và bảo trì điều hòa ở Hà Nội có 8 thợ. Thợ làm xong ca thì nhắn nhóm Zalo kiểu "xong nhà chị Lan, thay tụ 350k, thu 1tr2". Kế toán mất khoảng 1 – 1,5 giờ mỗi ngày để nhập lại vào Excel. Ảnh trước và sau khi sửa trôi trong nhóm chat nên khi khách khiếu nại bảo hành thì khó tìm. Thợ làm ở tầng hầm hay mất sóng, tin nhắn không đi rồi bị quên. Thợ nghỉ việc vẫn giữ nhóm chat có số điện thoại và địa chỉ khách.

Người dùng cá nhân là đối tượng ban đầu của EveSense. Họ đã có nơi lưu thông tin (Google Sheets, Notion, lịch) nhưng đưa một thông tin mới vào đó phải mở đúng ứng dụng và nhập tay (ghi chi tiêu, chia tiền nhóm, ghi nhớ đồ). Họ dùng gói Miễn phí và Cao cấp. Vì phần lớn không tự dựng được quy trình và ít sẵn lòng trả phí, họ không phải nguồn doanh thu chính.

Mức độ tốn thời gian và sai sót ở trên **chưa được đo** trong dự án; nhóm chưa có dữ liệu từ khách hàng thật. Nhóm sẽ phỏng vấn sơ bộ 5 – 10 người theo Phụ lục A và đo hiện trạng ở tuần đầu thí điểm.

## 2.2 Vấn đề và tác động

| # | Vấn đề | Nguyên nhân gốc | Tác động kinh doanh |
| --- | --- | --- | --- |
| P1 | Phải nhập lại thông tin từ chat vào bảng tính | Không có công cụ ghi nhận nối thẳng vào nơi lưu dữ liệu | Tốn giờ công, chậm có số liệu |
| P2 | Sai lệch hoặc bỏ sót thông tin quan trọng (lỗi kỹ thuật, yêu cầu đối tác, số liệu), thiếu ảnh minh chứng | Thông tin viết tự do, trôi lẫn trong tin nhắn chat | Xử lý sự cố chậm, thất thoát hoặc khó đối chiếu bảo hành/nghiệp vụ |
| P3 | Mất thông tin khi ở nơi sóng yếu | Tin nhắn gửi lỗi không được giữ lại | Quên báo, thiếu dữ liệu |
| P4 | Việc cần duyệt bị treo | Phải gọi điện hoặc chờ trả lời trong nhóm chat | Thợ chờ, khách chờ |
| P5 | Dữ liệu công việc nằm trong tài khoản chat cá nhân | Dùng nhóm chat làm kênh báo việc | Lộ thông tin khách hàng khi nhân viên nghỉ |

# 3. Mục tiêu và lợi ích

## 3.1 Mục tiêu nghiệp vụ (SMART)

Hiện trạng đo ở tuần đầu thí điểm; mục tiêu đo ở cuối thí điểm.

| Mã | Mục tiêu | Chỉ số đo | Mục tiêu đề xuất | Thời hạn |
| --- | --- | --- | --- | --- |
| BO-01 | Ghi nhận nhanh tại chỗ | Thời gian từ lúc mở tác vụ đến lúc gửi (ảnh + ghi chú) | ≤ 10 giây | Cuối thí điểm |
| BO-02 | Không mất, không trùng dữ liệu | Tỷ lệ lần gửi tới được nơi nhận trong 24 giờ, kể cả khi mất sóng; số bản ghi trùng | ≥ 99%; 0 bản ghi trùng | Cuối thí điểm |
| BO-03 | Người gửi biết kết quả | Tỷ lệ lần gửi hiển thị được trạng thái cuối | ≥ 95% | Cuối thí điểm |
| BO-04 | Thêm việc mới nhanh | Thời gian để nhân viên bắt đầu dùng một việc mới (quét mã QR hoặc tạo từ mẫu) | ≤ 2 phút; ≤ 3 phút | Cuối thí điểm |
| BO-05 | Gửi dữ liệu an toàn | Tỷ lệ lần gửi được xác thực; số khóa bí mật để lộ trong mã nguồn | 100%; 0 | Từ bản MVP |
| BO-06 | Kiểm chứng nhu cầu trả phí [CX] | Số doanh nghiệp thí điểm muốn dùng tiếp và chịu trả phí | ≥ 1 | Cuối thí điểm |

Chỉ số theo dõi thêm cho gói Miễn phí và Cao cấp [ĐX] (không dùng để quyết định ở mục 10): số người dùng Miễn phí hoạt động mỗi tháng; tỷ lệ chuyển từ Miễn phí sang Cao cấp; số doanh nghiệp tiềm năng biết đến EveSense qua người dùng Miễn phí; lượt tải ứng dụng đến từ video ngắn.

## 3.2 Lợi ích kinh doanh

| Mục tiêu | Lợi ích kinh doanh | Loại lợi ích |
| --- | --- | --- |
| Không phải nhập lại từ chat | Bớt giờ công nhập liệu cho bộ phận văn phòng/quản lý, có dữ liệu chuẩn ngay trong ngày | Hữu hình (chi phí) |
| Dữ liệu đúng mẫu, có ảnh/tệp minh chứng kèm theo | Giảm sai sót thông tin (mã lỗi, nội dung đối tác, số liệu), có bằng chứng đối chiếu | Hữu hình (giảm sai sót & thất thoát) |
| Không mất dữ liệu khi mất sóng | Không sót việc, không phải báo lại | Hữu hình (thời gian) |
| Duyệt nhanh ngay trên điện thoại | Thợ không phải chờ, khách được phục vụ nhanh | Vô hình (hài lòng) |
| Thu hồi máy nhân viên nghỉ việc | Giữ thông tin khách hàng trong công ty | Vô hình (an toàn thông tin) |
| Nhóm triển khai và duy trì hộ | Doanh nghiệp không cần tuyển người kỹ thuật | Hữu hình (chi phí nhân sự) |

# 4. Phân tích các phương án

| Tiêu chí | PA0 – Giữ nguyên (nhóm Zalo, nhập lại) | PA1 – Biểu mẫu / ứng dụng không cần code (Google Forms, AppSheet) | PA2 – Tự dựng bot Telegram/Zalo + n8n | PA3 – EveSense + triển khai, duy trì hộ | PA4 – Trợ lý AI kết nối MCP (ví dụ Claude) |
| --- | --- | --- | --- | --- | --- |
| Ghi nhận nhanh | Nhanh nhưng lộn xộn | Phải điền biểu mẫu | Nhanh | Nhanh: 1 chạm, nói, chụp | Phải mở ứng dụng, gõ hoặc nói |
| Dữ liệu đúng mẫu | Không | Có | Tùy người dựng | Có; thiếu thì hỏi lại | AI có thể hiểu sai, ghi nhầm |
| Khi mất sóng | Tin nhắn có thể không đi | Hạn chế | Không giữ lại, dễ gửi trùng | Lưu trên máy, tự gửi lại, không trùng | Không dùng được |
| Quản lý máy nhân viên | Không | Có ở gói trả phí | Không | Có: phát mã QR, thu hồi | Bản miễn phí không có |
| Doanh nghiệp không có người kỹ thuật dùng được | Có | Phải tự thiết kế ứng dụng | Không | Có, nhờ triển khai hộ | Phải có người dựng máy chủ MCP |
| Chi phí cho đội 10 người | 0 đ, tốn giờ nhập lại | ≈ 50 USD/tháng (AppSheet Starter) | ≈ 0 đ nếu tự làm được | ≈ 700.000 đ/tháng + 4 triệu triển khai | ≈ 0 đ với bản miễn phí, có giới hạn lượt dùng |
| Đánh giá | Không giải quyết vấn đề | Tốt cho biểu mẫu, chậm ở hiện trường | Hợp với nhóm có người kỹ thuật | **Đề xuất** | Hợp với văn phòng; yếu ở hiện trường |

Lý do chọn PA3: khách hàng ưu tiên là doanh nghiệp không có người kỹ thuật, làm việc ở hiện trường. PA2 và PA4 rẻ hơn nhưng cần người tự dựng và không giữ được dữ liệu khi mất sóng; PA1 chậm khi ghi nhận và thu phí theo đầu người. PA4 có thể dùng song song: EveSense lo khâu ghi nhận ở hiện trường, trợ lý AI ở văn phòng đọc dữ liệu để phân tích.

# 5. Phạm vi giải pháp đề xuất

## 5.1 Trong phạm vi (In-scope)

**Ứng dụng EveSense** (Android trước, iOS sau thí điểm [ĐX]):

- Tạo việc từ mẫu có sẵn; mở nhanh bằng chạm, widget, lắc máy hoặc phím tắt.
- Ghi nhận bằng ảnh, giọng nói, chữ, hoặc nội dung chia sẻ từ ứng dụng khác; xem lại trước khi gửi.
- Gửi tin cậy: lưu trên máy trước, tự gửi lại khi có sóng, không tạo bản ghi trùng.
- Theo dõi trạng thái, lịch sử, nhắc việc trên máy; hỏi lại và duyệt ngay trên điện thoại.
- Thư viện mẫu kèm quy trình cho n8n và Make; nhập mẫu riêng của doanh nghiệp, ứng dụng tự gỡ khóa và thông tin riêng trước khi lưu.

**Bộ định tuyến AI:** đọc nội dung nhân viên gửi và chọn đúng việc trong danh sách việc của công ty (cơ chế function calling của model AI có sẵn như Gemini). Nhánh chào hỏi và câu ngoài công việc chỉ trả lời ngắn, không ghi dữ liệu. Thiếu thông tin bắt buộc thì hỏi lại, đủ mới ghi. Nhóm không tự phát triển model AI.

**Gateway cho doanh nghiệp:** nhận dữ liệu đã mã hóa từ máy nhân viên, chuyển vào quy trình nội bộ; quản lý và thu hồi thiết bị.

**Dịch vụ triển khai và duy trì [ĐX]:** khảo sát 2 – 5 việc nhân viên hay báo; dựng quy trình và danh sách việc cho bộ định tuyến; phát mã QR cho nhân viên; theo dõi lỗi, sửa khi quy trình thay đổi, thêm hoặc thu hồi nhân viên.

**Phân bổ theo gói [ĐX]:**

| Năng lực | Miễn phí (cá nhân) | Cao cấp (cá nhân và doanh nghiệp) | Doanh nghiệp (B2B) |
| --- | --- | --- | --- |
| Ghi nhận, mở nhanh (chạm, widget, lắc máy, phím tắt), xem lại, gửi tin cậy, lịch sử, nhắc việc | Có | Có | Có |
| Số nơi nhận | 1 | Nhiều | Theo cấu hình của quản trị viên |
| Hỏi lại, đọc phản hồi, AI trên máy | – | Có | Có |
| Gateway mã hóa riêng, phát mã QR ghép nối, quản lý & thu hồi thiết bị | – | Có (tự cài đặt) | Có (nhóm cài đặt & quản lý hộ) |
| Bộ định tuyến AI và quy trình | Tự lấy mẫu, tự cấu hình | Tự lấy mẫu, tự cấu hình | Nhóm dựng theo việc của doanh nghiệp |
| Tính phí | Không thu | Theo từng người dùng (giả định 49.000 đ/tháng) | Theo công ty: 4 triệu triển khai + 700.000 đ/tháng, tối đa 10 máy |
| Thiết lập quy trình tự động cho doanh nghiệp & duy trì định kỳ | – | – (hỗ trợ kỹ thuật khi cần) | Có (trọn gói: phí triển khai + phí duy trì) |

Gói cao hơn có đủ năng lực của gói thấp hơn. Ranh giới giữa Cao cấp và Doanh nghiệp: Cao cấp mở tính năng cho **một người** tự dùng, tự cấu hình; Doanh nghiệp dành cho **cả công ty**, có quản trị viên quản lý máy nhân viên và có nhóm dựng, duy trì quy trình hộ. Doanh nghiệp có người kỹ thuật vẫn có thể mua Cao cấp cho từng người và tự vận hành. Doanh thu chính đến từ gói Doanh nghiệp; thuê bao Cao cấp là doanh thu phụ, chưa tính trong mục 6 vì giá và nhu cầu chưa kiểm chứng [CX].

**Hướng mở rộng cho người dùng cá nhân sau thí điểm [ĐX]** (không thuộc MVP, không tính vào mục 6):

- **Gói mẫu theo chủ đề:** mẫu cơ bản (3 – 5 mẫu) vẫn miễn phí; gói mẫu nâng cao theo chủ đề (tài chính cá nhân, học tập, nhóm bạn, bán hàng online) bán một lần khoảng 29.000 – 99.000 đ/gói hoặc tặng kèm gói Cao cấp [CX]. Mỗi mẫu gồm mẫu tác vụ trên ứng dụng và quy trình làm sẵn.
- **Ví dụ mẫu cho người làm nội dung – "nói ý tưởng, ra video ngắn":** người dùng nói hoặc gõ ý tưởng; quy trình dùng AI viết kịch bản rồi hỏi lại trên điện thoại để duyệt trước khi tạo video (tránh tốn tiền AI vô ích); tạo giọng đọc, hình ảnh, ghép video và gửi link kết quả về ứng dụng. Video mất vài phút để tạo nên kết quả được gửi về sau; cần kiểm tra bản dựng đã hỗ trợ nhận kết quả gửi về muộn chưa.
- **Credit AI – nạp tiền, dùng luôn:** người dùng cá nhân không phải tự lấy khóa AI. Nhóm giữ khóa AI trên máy chủ (mở rộng từ Gateway), người dùng nạp credit và mỗi lần dùng mẫu có AI bị trừ credit trước khi chạy. Giá credit bằng chi phí AI × 1,5 – 2 [CX]. Tùy chọn **dùng khóa AI riêng** vẫn giữ cho người rành kỹ thuật và cho doanh nghiệp (doanh nghiệp trả tiền AI theo hóa đơn như mục 6.1).
- **Video ngắn làm kênh tiếp thị:** mỗi video giới thiệu một mẫu (ghi chi tiêu bằng giọng nói, chia tiền đi chơi, thợ báo việc bằng một chạm, nói ý tưởng ra video), cuối video dẫn tới bản Miễn phí; video về doanh nghiệp dẫn tới gói Doanh nghiệp.

## 5.2 Ngoài phạm vi (Out-of-scope)

- EveSense không thay phần mềm kế toán, kho hay quản lý; dữ liệu chính nằm ở bảng tính hoặc hệ thống của doanh nghiệp [XN].
- Nhóm không tự phát triển model AI; dùng model có sẵn và thay được.
- Hỏi đáp tài liệu nội bộ của doanh nghiệp bằng AI: để giai đoạn sau thí điểm [ĐX].
- Thanh toán trong ứng dụng qua cửa hàng ứng dụng; gói được kích hoạt bằng mã [ĐX]. Ví credit AI và bán gói mẫu để sau thí điểm (mục 5.1).
- Không có cảm biến chạy ngầm; mọi ghi nhận do người dùng chủ động [XN].

# 6. Phân tích chi phí – lợi ích

## 6.1 Giả định tài chính

| Giả định | Giá trị | Nguồn |
| --- | --- | --- |
| Công sức xây dựng | 600 – 720 giờ, quy đổi 50.000 đ/giờ, lấy giữa là 33 triệu đồng | Ước tính của nhóm 3 người trong 16 tuần |
| Phí triển khai Trọn gói | 4.000.000 đ/doanh nghiệp (tối đa 3 việc, cài cho nhân viên) | Giả định BA – kiểm chứng bằng phỏng vấn |
| Phí duy trì Trọn gói | 700.000 đ/tháng, tối đa 10 máy | Giả định BA – kiểm chứng bằng phỏng vấn |
| Thuê bao Cao cấp | 49.000 đ/người/tháng; không tính vào dòng tiền | Giả định BA – kiểm chứng bằng câu 9 Phụ lục A |
| Công triển khai | 8 giờ/doanh nghiệp | Giả định |
| Công hỗ trợ | 2 giờ/doanh nghiệp/tháng | Giả định |
| Máy chủ quy trình | 250.000 đ/tháng cho mỗi 10 doanh nghiệp | Giả định (máy chủ ảo nhỏ) |
| Tiền model AI | Doanh nghiệp trả theo hóa đơn thực tế, không tính vào doanh thu và chi phí của nhóm | Chính sách đề xuất |
| Số doanh nghiệp mới | Năm 1: 5; năm 2: 10; năm 3: 15 (kịch bản cơ sở) | Giả định – kiểm chứng sau thí điểm |
| Doanh nghiệp mới trong năm | Tính trung bình dùng nửa năm | Giả định |
| Tỷ lệ chiết khấu | 10%/năm | Giả định |

## 6.2 Chi phí

| Khoản mục | Loại | Chi phí (triệu đ) | Ghi chú |
| --- | --- | --- | --- |
| Công sức xây dựng MVP | Một lần | 33,0 | Mục 6.1 |
| Tài khoản nhà phát triển Google Play | Một lần | 0,65 | 25 USD |
| Dự phòng (10%) | Một lần | 3,37 |  |
| **Tổng đầu tư ban đầu** |  | **37,0** |  |
| Máy chủ thử nghiệm, tên miền | Hằng năm | 3,0 |  |
| Tài khoản nhà phát triển Apple | Hằng năm từ năm 2 | 2,5 | 99 USD, khi làm bản iOS |
| Máy chủ quy trình cho khách | Hằng năm | 3,0 / 10 doanh nghiệp | Tăng theo số khách |
| Công triển khai và hỗ trợ | Theo khách | 0,4/lần triển khai; 1,2/doanh nghiệp/năm | Bù bằng phí triển khai và duy trì |

Gói Miễn phí và Cao cấp không làm tăng chi phí máy chủ của nhóm: dữ liệu đi thẳng từ điện thoại tới quy trình của người dùng; hỗ trợ chỉ qua mẫu và hướng dẫn tự phục vụ. Credit AI sau thí điểm sẽ phát sinh chi phí máy chủ, tiền AI ứng trước và phí thanh toán; các khoản này được tính khi lập kế hoạch cho giai đoạn đó.

## 6.3 Lợi ích định lượng

**Với doanh nghiệp khách hàng** (ví dụ công ty điều hòa ở mục 2.1, giả định):

| Lợi ích | Cách tính | Giá trị/tháng |
| --- | --- | --- |
| Bớt giờ nhập lại của kế toán | 1,5 giờ/ngày × 20 ngày × 40.000 đ/giờ | ≈ 1.200.000 đ |
| Chi phí Trọn gói | Phí duy trì | 700.000 đ |
| Tiền model AI | Ước tính, cần đo khi thí điểm | ≈ 100.000 đ |
| **Lợi ích ròng** | Chưa tính lợi ích bảo hành, tiền thu khớp | **≈ 400.000 đ** |

Doanh nghiệp hoàn vốn phí triển khai 4 triệu đồng sau khoảng 10 tháng chỉ tính riêng tiền công nhập liệu.

**Với nhóm dự án** (kịch bản cơ sở):

| Lợi ích | Cách tính | Năm 1 | Năm 2 | Năm 3 |
| --- | --- | --- | --- | --- |
| Phí duy trì | Số doanh nghiệp trung bình × 12 × 0,7 | 21,0 | 84,0 | 189,0 |
| Phí triển khai | Số doanh nghiệp mới × 4 | 20,0 | 40,0 | 60,0 |
| **Tổng (triệu đ)** |  | **41,0** | **124,0** | **249,0** |

Thuê bao Cao cấp chưa được tính, coi như phần có thêm nếu có. Ví dụ: nếu có 50 người dùng Cao cấp, doanh thu thêm khoảng 50 × 49.000 đ × 12 ≈ 29,4 triệu đ/năm [CX]. Doanh thu từ gói mẫu và credit AI (sau thí điểm) cũng chưa tính.

## 6.4 Dòng tiền và chỉ số đầu tư

| Chỉ tiêu (triệu đ) | Năm 0 (đầu tư) | Năm 1 | Năm 2 | Năm 3 |
| --- | --- | --- | --- | --- |
| Lợi ích | 0 | 41,0 | 124,0 | 249,0 |
| Chi phí | 37,0 | 11,0 | 27,5 | 47,5 |
| Dòng tiền ròng | −37,0 | 30,0 | 96,5 | 201,5 |
| Lũy kế | −37,0 | −7,0 | 89,5 | 291,0 |

| Chỉ số | Kết quả | Diễn giải |
| --- | --- | --- |
| NPV (r = 10%) | ≈ 221 triệu đ | NPV > 0 nếu giả định đúng |
| Thời gian hoàn vốn | ≈ 1,07 năm (≈ 13 tháng) | 1 + 7,0 / 96,5 |

Kết quả phụ thuộc mạnh vào số doanh nghiệp trả phí, là giả định chưa kiểm chứng [CX]. Công sức nhóm được quy đổi ở mức 50.000 đ/giờ; nếu tính theo giá thị trường, chi phí cao hơn và thời gian hoàn vốn dài hơn.

## 6.5 Phân tích độ nhạy

| Kịch bản | Giả định thay đổi | NPV 3 năm | Hoàn vốn |
| --- | --- | --- | --- |
| Thận trọng | Số doanh nghiệp mới 2 / 4 / 6 | ≈ 56 triệu đ | ≈ 1,8 năm |
| Cơ sở | 5 / 10 / 15 | ≈ 221 triệu đ | ≈ 1,1 năm |
| Tích cực | 8 / 15 / 22 | ≈ 363 triệu đ | ≈ 0,7 năm |
| Giảm giá duy trì | Phí duy trì 500.000 đ/tháng, số khách như cơ sở | ≈ 156 triệu đ | ≈ 1,2 năm |
| Không có khách trả phí | 0 doanh nghiệp | −37 triệu đ | Không hoàn vốn → dừng theo mục 10 |

# 7. Rủi ro và biện pháp giảm thiểu

| Mã | Rủi ro | Khả năng | Ảnh hưởng | Biện pháp giảm thiểu |
| --- | --- | --- | --- | --- |
| R1 | Doanh nghiệp không chịu trả phí triển khai và duy trì | Trung bình | Cao | Phỏng vấn trước (Phụ lục A); thí điểm miễn phí 2 tuần để chứng minh lợi ích; điều chỉnh giá |
| R2 | Nhân viên giữ thói quen báo qua Zalo | Cao | Cao | Ghi nhận 1 chạm, nhận chia sẻ từ Zalo vào EveSense; đo tỷ lệ dùng thật trong thí điểm |
| R3 | Đối thủ dùng trợ lý AI + MCP hoặc tự dựng bot cung cấp dịch vụ tương tự | Cao | Cao | Tập trung đội hiện trường và vài ngành có mẫu sẵn; kết hợp trợ lý AI ở văn phòng thay vì cạnh tranh |
| R4 | Khó mở rộng vì mỗi khách tốn công triển khai | Cao | Trung bình | Chuẩn hóa bộ mẫu theo ngành; chỉ thay danh sách việc và quy trình cho mỗi khách |
| R5 | AI chọn sai việc hoặc trích xuất sai thông tin quan trọng (mã lỗi, đối tác, số liệu) | Trung bình | Cao | Chỉ chọn trong danh sách việc đã cấu hình; thiếu trường bắt buộc thì hỏi lại; các tác vụ quan trọng bắt buộc người gửi xem lại/xác nhận; lưu nhật ký |
| R6 | Trách nhiệm với dữ liệu khách khi nhóm chạy máy chủ hộ | Trung bình | Cao | Hợp đồng xử lý dữ liệu theo Nghị định 13/2023/NĐ-CP; mã hóa, sao lưu, giới hạn quyền truy cập |
| R7 | Dịch vụ AI đổi giá hoặc điều khoản | Trung bình | Trung bình | Dùng model thay được; luôn có mẫu không cần AI |
| R8 | Phạm vi lớn so với nhóm 3 người | Cao | Trung bình | Ưu tiên MoSCoW; Android trước; hỏi đáp tài liệu và iOS để sau |
| R9 | Hệ điều hành hạn chế chạy nền làm gửi lại chậm | Cao | Thấp | Gửi lại khi mở ứng dụng; hiển thị rõ mục đang chờ |
| R10 | Lộ khóa bí mật hoặc địa chỉ nhận dữ liệu | Thấp | Cao | Khóa lưu trong kho bảo mật của điện thoại; mẫu nhập vào tự gỡ khóa; mọi lần gửi được xác thực |
| R11 | Gói Miễn phí tốn công hỗ trợ mà không tạo doanh thu | Trung bình | Thấp | Chỉ hỗ trợ qua mẫu và hướng dẫn tự phục vụ; nhóm không chạy máy chủ cho gói Miễn phí; ưu tiên công sức cho gói Doanh nghiệp |
| R12 | Doanh nghiệp mua Cao cấp cho từng người thay vì gói Doanh nghiệp | Trung bình | Trung bình | Quản lý thiết bị, phát mã QR, thu hồi máy và dịch vụ dựng, duy trì quy trình chỉ có ở gói Doanh nghiệp; nếu nhiều doanh nghiệp chọn tự vận hành thì coi đó là doanh thu Cao cấp và điều chỉnh giá sau thí điểm |
| R13 | Credit AI: nhóm ứng tiền AI trước, bị lạm dụng hoặc tính giá sai thì lỗ | Trung bình | Trung bình | Trừ credit trước khi chạy; giới hạn lượt mỗi ngày; giá theo chi phí thật × hệ số; theo dõi chi phí AI hằng ngày |
| R14 | Phí và chính sách thanh toán của cửa hàng ứng dụng (thường khoảng 15 – 30% với hàng số) | Cao | Trung bình | Kiểm tra chính sách Google Play cho thị trường Việt Nam trước khi làm; tính phí vào giá credit và gói mẫu |
| R15 | Mẫu bị chia sẻ lại sau khi mua | Cao | Thấp | Mẫu chạy kèm ứng dụng; cập nhật mẫu thường xuyên; giá trị chính nằm ở trải nghiệm trên ứng dụng |
| R16 | Nội dung do AI tạo (video, giọng, hình) vi phạm bản quyền hoặc không phù hợp | Trung bình | Trung bình | Chỉ dùng nhạc, hình, giọng có quyền sử dụng; điều khoản ghi rõ người dùng chịu trách nhiệm nội dung; bước duyệt kịch bản trước khi tạo |

# 8. Lộ trình triển khai dự kiến

| Giai đoạn | Thời gian | Kết quả chính |
| --- | --- | --- |
| 1. Chốt tài liệu, phỏng vấn sơ bộ | 01/12 – 15/12/2026 | Bộ tài liệu BA thống nhất định vị; phỏng vấn 5 – 10 người (Phụ lục A) |
| 2. Hoàn thiện MVP | 16/12/2026 – 15/01/2027 | Ghi nhận, gửi tin cậy, hỏi lại, bộ định tuyến AI, mẫu quy trình |
| 3. Gói Doanh nghiệp | 16/01 – 15/02/2027 | Gateway, phát mã QR, thu hồi thiết bị, kích hoạt gói bằng mã; bộ mẫu cho 1 ngành |
| 4. Thí điểm | 16/02 – 15/03/2027 | 1 – 2 doanh nghiệp, 3 – 10 nhân viên; đo BO-01 đến BO-06 |
| 5. Đánh giá và quyết định | 16/03 – 31/03/2027 | Báo cáo thí điểm; quyết định theo mục 10 |
| 6. Mở rộng cho cá nhân [ĐX] | Từ 04/2027, nếu quyết định tiếp tục | Gói mẫu theo chủ đề, mẫu nói ý tưởng ra video, credit AI, video ngắn giới thiệu mẫu |

# 9. Giả định, ràng buộc và phụ thuộc

Giả định: nhân viên dùng điện thoại Android 10 trở lên có camera và micro; doanh nghiệp có nơi lưu dữ liệu (Excel, Google Sheets) hoặc chấp nhận dùng bảng tính do nhóm tạo. Các giả định cần kiểm chứng:

| Giả định | Nhãn | Cách kiểm chứng |
| --- | --- | --- |
| Doanh nghiệp nhỏ thấy việc nhập lại từ chat là vấn đề đáng trả tiền | [CX] | Câu 1 – 3 ở Phụ lục A |
| Doanh nghiệp chấp nhận 4 triệu triển khai và 700.000 đ/tháng | [CX] | Câu 8 ở Phụ lục A; số doanh nghiệp nhận báo giá sau thí điểm |
| Nhân viên chịu đổi từ báo qua Zalo sang EveSense | [CX] | Tỷ lệ việc báo qua EveSense so với qua chat ở tuần 3 – 4 thí điểm |
| Bộ định tuyến AI chọn đúng việc với câu nói thật của nhân viên | [CX] | Thử với ít nhất 20 câu thật mỗi doanh nghiệp; tỷ lệ chọn đúng ≥ 90% |
| Công triển khai ≤ 8 giờ, hỗ trợ ≤ 2 giờ/tháng mỗi doanh nghiệp | [CX] | Ghi giờ thực tế khi thí điểm |
| Người dùng cá nhân chịu trả 49.000 đ/tháng cho gói Cao cấp | [CX] | Câu 9 ở Phụ lục A; tỷ lệ chuyển từ Miễn phí sang Cao cấp sau khi phát hành |
| Người dùng cá nhân chịu nạp credit để dùng mẫu có AI (ví dụ tạo video) | [CX] | Câu 10 ở Phụ lục A; tỷ lệ người dùng nạp credit sau khi mở |

Ràng buộc: nhóm 3 người, khoảng 16 tuần; tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân; tiền model AI do doanh nghiệp trả.

Phụ thuộc: nền tảng tự động hóa n8n hoặc Make; Google Sheets hoặc hệ thống lưu dữ liệu của doanh nghiệp; dịch vụ model AI (ví dụ Gemini); nhận dạng giọng nói và trình quét mã QR của điện thoại.

# 10. Khuyến nghị và đề nghị phê duyệt

Nhóm đề nghị Chủ sản phẩm phê duyệt:

1. Định vị EveSense là **nút hành động di động** có 3 gói (Miễn phí, Cao cấp, Doanh nghiệp); hướng kinh doanh chính là **gói Doanh nghiệp (B2B)** cho doanh nghiệp nhỏ không có người kỹ thuật, nhóm thiết lập quy trình và duy trì hộ; gói Miễn phí và Cao cấp phát hành song song cho người dùng cá nhân.
2. Hoàn thiện MVP theo PA3 với nguồn lực ở mục 6 và thí điểm với 1 – 2 doanh nghiệp.
3. Quyết định sau thí điểm theo tiêu chí đặt trước:

| Kết quả cuối thí điểm | Quyết định |
| --- | --- |
| Đạt BO-02; ≥ 60% nhân viên vẫn dùng EveSense ở tuần cuối; ≥ 1 doanh nghiệp chịu trả phí | **Tiếp tục:** mở rộng bộ mẫu theo ngành, tìm thêm khách |
| Nhân viên dùng nhưng doanh nghiệp không chịu trả phí | **Điều chỉnh:** đổi giá, chỉ thu phí triển khai, hoặc phát hành mã nguồn mở |
| < 30% nhân viên còn dùng sau tuần đầu, hoặc không đạt BO-02 | **Dừng** phát triển tính năng mới; viết báo cáo bài học kinh nghiệm |

Các bước tiếp theo sau phê duyệt:

1. Phỏng vấn 5 – 10 người theo Phụ lục A; cập nhật mục 2.1 bằng kết quả thật.
2. Rà soát BRD, SRS, FRS và Use Case cho khớp định vị và bản dựng mới nhất.
3. Tìm 1 – 2 doanh nghiệp thí điểm và chuẩn bị bộ mẫu cho ngành của họ.

# Phụ lục A. Bộ câu hỏi phỏng vấn sơ bộ

Đối tượng: 5 – 10 người, gồm chủ hoặc quản lý doanh nghiệp nhỏ có nhân viên làm việc ngoài văn phòng (sửa chữa, kho, giao hàng, công trình) và nhân viên hiện trường. Khoảng 15 phút mỗi người. Không ghi thông tin cá nhân ngoài vai trò công việc. Câu 9 – 10 hỏi thêm 3 – 5 người dùng cá nhân hoặc người làm nội dung đang dùng bảng tính, Notion hoặc công cụ tự động hóa.

| # | Câu hỏi | Kiểm chứng điều gì |
| --- | --- | --- |
| 1 | Nhân viên ở ngoài thường báo về những việc gì? Báo bằng cách nào? | Hiện trạng, vấn đề P1 |
| 2 | Ai nhập lại thông tin đó vào sổ sách? Mất bao lâu mỗi ngày? | Lợi ích ở mục 6.3 |
| 3 | Có lần nào sai số tiền, thiếu ảnh, quên báo hoặc báo trùng không? Hậu quả ra sao? | Vấn đề P2, P3 |
| 4 | Khi nhân viên cần duyệt một khoản chi, việc đó diễn ra thế nào? | Vấn đề P4 |
| 5 | Khi nhân viên nghỉ việc, thông tin khách hàng trong nhóm chat được xử lý thế nào? | Vấn đề P5 |
| 6 | Công ty có ai làm được công cụ tự động hóa không? Đã từng thuê ai làm chưa? | Khách hàng ưu tiên, PA2, PA4 |
| 7 | (Cho xem bản trình diễn) Nhân viên có dùng thay cho Zalo không? Điều gì khiến họ không dùng? | Rủi ro R2 |
| 8 | Nếu có người dựng sẵn và lo duy trì, công ty chịu trả khoảng bao nhiêu? | Giá ở mục 6.1, rủi ro R1 |
| 9 | (Người dùng cá nhân) Bạn hay ghi gì vào bảng tính, Notion, lịch? Bạn có trả 49.000 đ/tháng để có hỏi lại, đọc phản hồi, nhiều kết nối không? | Giá gói Cao cấp ở mục 6.1 |
| 10 | (Người dùng cá nhân, người làm nội dung) Bạn có nạp tiền để dùng ngay mẫu tạo video hoặc trợ lý AI mà không phải tự lấy khóa AI không? Khoảng bao nhiêu mỗi tháng? | Credit AI và gói mẫu ở mục 5.1 |

Mẫu ghi kết quả cho mỗi người: vai trò; ngành; số nhân viên hiện trường; cách làm hiện tại; thời gian nhập lại; vấn đề gặp phải (P1 – P5); phản ứng với bản trình diễn; mức sẵn lòng trả phí; trích dẫn đáng chú ý.

# Phụ lục B. Mô hình kinh doanh (Business Model Canvas)

| Thành phần | Nội dung |
| --- | --- |
| Phân khúc khách hàng | Chính (gói Doanh nghiệp, B2B): doanh nghiệp nhỏ 5 – 30 người làm việc ngoài văn phòng, không có người kỹ thuật. Phụ: người dùng cá nhân (gói Miễn phí, Cao cấp); doanh nghiệp có người kỹ thuật tự vận hành (gói Cao cấp); sau thí điểm: người làm nội dung, bán hàng online (gói mẫu, credit AI). |
| Giá trị đề xuất | Cá nhân: một nút đưa thông tin vào đúng nơi mình đang dùng, miễn phí. Doanh nghiệp: ghi nhận nhanh như nhắn tin, dữ liệu gọn như biểu mẫu, đi thẳng vào bảng tính; không mất khi mất sóng; có người lo triển khai và duy trì. |
| Kênh | Doanh nghiệp: gặp trực tiếp, demo 15 phút, thí điểm miễn phí 2 tuần; giới thiệu từ khách cũ; cộng đồng chủ doanh nghiệp nhỏ; người dùng Miễn phí giới thiệu vào nơi làm việc. Cá nhân: cửa hàng ứng dụng, cộng đồng người dùng Make, n8n, video ngắn giới thiệu mẫu (TikTok, YouTube, Facebook). |
| Quan hệ khách hàng | Hỗ trợ riêng cho từng doanh nghiệp; cá nhân tự phục vụ bằng mẫu và hướng dẫn. |
| Dòng doanh thu | Chính: phí triển khai một lần (4 triệu đ) và phí duy trì hằng tháng (700.000 đ) của gói Doanh nghiệp. Phụ: thuê bao Cao cấp (giả định 49.000 đ/người/tháng). Sau thí điểm: bán gói mẫu, credit AI. Gói Miễn phí không thu tiền, không có quảng cáo. |
| Nguồn lực chính | Ứng dụng, Gateway, bộ định tuyến AI, thư viện mẫu theo ngành; 3 thành viên. |
| Hoạt động chính | Phát triển ứng dụng; dựng mẫu theo ngành; triển khai, hỗ trợ khách. |
| Đối tác chính | n8n, Make; Google Sheets; nhà cung cấp model AI; người dựng quy trình tự do làm đối tác triển khai. |
| Cơ cấu chi phí | Công sức nhóm; máy chủ quy trình cho khách Doanh nghiệp; công triển khai và hỗ trợ theo từng khách. Gói Miễn phí, Cao cấp gần như không tốn chi phí máy chủ. Sau thí điểm: tiền AI ứng trước cho credit, phí cửa hàng ứng dụng. |

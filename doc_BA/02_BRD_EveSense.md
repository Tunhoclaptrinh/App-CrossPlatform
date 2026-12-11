**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**BRD**

Tài liệu Yêu cầu Nghiệp vụ (Business Requirements Document) — EveSense (Gói Miễn phí, Cao cấp, Doanh nghiệp)

| Mã tài liệu | ES-AUTO-BRD-01 |
| --- | --- |
| Phiên bản | 3.1 |
| Ngày phát hành | 11/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 10/11/2026 | BA | Khởi tạo tài liệu từ Business Case |
| 0.8 | 16/11/2026 | BA | Bổ sung quy trình AS-IS/TO-BE, yêu cầu và quy tắc nghiệp vụ |
| 1.0 | 20/11/2026 | BA | Bản trình duyệt đầu tiên |
| 1.1 | 20/11/2026 | BA | Tách 2 gói Cá nhân và Doanh nghiệp |
| 2.0 | 01/12/2026 | BA | Viết lại theo Business Case v2.0: EveSense là nút hành động, dữ liệu nghiệp vụ nằm ở hệ thống đích. Quy trình TO-BE thành một luồng chung và một luồng triển khai cho doanh nghiệp; các kịch bản cụ thể chỉ còn là ví dụ mẫu tác vụ. Yêu cầu được đánh số lại và gắn gói. Bỏ sổ chi tiêu, kho thông tin, gắn hashtag và chuyển đổi chế độ khỏi phạm vi. |
| 2.1 | 10/12/2026 | BA | Thêm BR-26 – BR-28 (soạn nhiều thành phần, chọn cách gửi, lưu hồ sơ minh chứng), năng lực S17 – S19 và hai rủi ro của Gateway. Gói của các mục mới là đề xuất [ĐX]. Cập nhật quy tắc và rủi ro Gateway theo mã gia cố ngày 10/12/2026. |
| 3.0 | 11/12/2026 | BA | Đồng bộ với Business Case v3.0: khách hàng ưu tiên là doanh nghiệp nhỏ không có người kỹ thuật, nhóm triển khai và duy trì hộ; thêm bộ định tuyến AI. Viết lại mục 1 – 5 bằng ngôn ngữ nghiệp vụ; thay sơ đồ xem nhanh bằng sơ đồ BPMN; thêm năng lực S20 – S24, BR-29 – BR-34, BRL-12 – BRL-13, bên liên quan nhóm triển khai; thời gian chờ một lần gửi ghi nhận là 30 giây; thuật ngữ kỹ thuật chuyển về SRS. |
| 3.1 | 11/12/2026 | BA | Theo góp ý của nhóm: giữ 3 gói – Miễn phí (cá nhân, nút hành động, là sản phẩm gốc), Cao cấp (tính năng nâng cao cho cả cá nhân và doanh nghiệp), Doanh nghiệp (B2B: thiết lập quy trình tự động, hướng kinh doanh chính); đổi tên gói Cơ bản thành Miễn phí; bổ sung lại mô tả khái quát sản phẩm theo bản v2.x; ghi credit AI và gói mẫu là hướng sau thí điểm. Nội dung nghiệp vụ và tính năng giữ nguyên. |
| 3.1 | 12/12/2026 | BA | Chuyển lắc máy, phím tắt sang gói Miễn phí (S9 đổi tên thành Kích hoạt nhanh, BR-08). Mục 6: thêm hình bộ định tuyến AI và câu hỏi bổ sung; gộp trang 1 và 2 của TO-BE Doanh nghiệp thành một hình (thêm kiểm tra link, hủy, từ chối mã mời, quá thời gian chờ); hình trang 3 thêm bước kiểm mã sự kiện đã xử lý và lý do từ chối. |

**Danh sách rà soát và phê duyệt**

| Vai trò | Trách nhiệm | Chữ ký | Ngày |
| --- | --- | --- | --- |
| Chủ sản phẩm (Product Owner) | Phê duyệt |  |  |
| Thành viên 1 – BA / Quản lý dự án | Soạn thảo |  |  |
| Thành viên 2 – Phát triển ứng dụng di động | Rà soát |  |  |
| Thành viên 3 – Phát triển Gateway / tích hợp | Rà soát |  |  |
| Giảng viên hướng dẫn | Rà soát |  |  |

Nhãn **[XN]**, **[ĐX]**, **[CX]** dùng như trong Business Case: đã xác nhận, đề xuất, cần kiểm chứng.

**MỤC LỤC**

# 1. Tóm tắt điều hành

**EveSense là một nút hành động trên điện thoại (Mobile Action Node) [XN].** Sản phẩm xuất phát là ứng dụng miễn phí cho cá nhân: người dùng chọn một mẫu tác vụ, kích hoạt bằng thao tác quen thuộc (chạm, lắc máy, phím tắt), chụp ảnh, nói hoặc nhập nội dung. EveSense gửi nội dung đó tới quy trình đã kết nối (Google Sheets, Notion, Make, n8n…), giữ lại khi mất mạng, theo dõi trạng thái, hiển thị phản hồi và hỏi lại khi quy trình cần người dùng quyết định. EveSense không thay thế hệ thống xử lý; mỗi kịch bản (ghi chi tiêu, ghi nhớ đồ, báo sự cố, thêm lịch…) chỉ là một mẫu tác vụ [XN].

Cùng cơ chế đó giải quyết được bài toán của **doanh nghiệp nhỏ có nhân viên làm việc ngoài văn phòng**: nhân viên chạm một nút, chụp ảnh hoặc nói một câu, thông tin vào đúng bảng tính hoặc quy trình của công ty. Một bộ định tuyến AI đọc nội dung và chọn đúng việc cần ghi; câu chào hỏi hay ngoài công việc chỉ được trả lời ngắn, không ghi; thiếu thông tin thì hỏi lại, đủ mới ghi.

Sản phẩm có 3 gói [ĐX]; gói cao hơn có đủ năng lực của gói thấp hơn:

- **Miễn phí (cá nhân) – sản phẩm gốc:** nút hành động cơ bản – mẫu tác vụ, mở nhanh bằng chạm, widget, lắc máy hoặc phím tắt, chụp/nói/nhập, gửi tới một kết nối tự cấu hình, hàng đợi khi mất mạng, lịch sử, nhắc việc. Nhóm gần như không tốn chi phí nuôi gói này: dữ liệu đi thẳng từ điện thoại tới quy trình do người dùng tự kết nối, nhóm không chạy máy chủ cho gói Miễn phí. Gói này giúp người dùng biết đến và tin EveSense; người đã quen dùng có thể đưa EveSense vào nơi làm việc, trở thành khách của gói Doanh nghiệp [CX].
- **Cao cấp (cá nhân nâng cao và doanh nghiệp tự vận hành):** mở đầy đủ toàn bộ tính năng phần mềm – nhiều kết nối, hộp thoại hỏi lại hai chiều, đọc phản hồi bằng giọng nói, AI chạy trên máy, sao lưu cấu hình mã hóa, hồ sơ minh chứng, cùng quyền sử dụng **Gateway mã hóa riêng** (tự cài đặt, phát mã QR ghép nối, quản lý và thu hồi thiết bị). Mua theo **từng người dùng**, kích hoạt bằng mã; người dùng tự cài đặt, tự cấu hình quy trình (có kênh hỗ trợ kỹ thuật riêng khi cần giải đáp, chỉ không bao gồm dịch vụ nhóm thiết lập quy trình tự động hộ). Giá giả định 49.000 đ/người/tháng [ĐX]; là doanh thu phụ, chưa tính vào dòng tiền [CX].
- **Doanh nghiệp (B2B) – hướng kinh doanh chính:** tính theo **từng công ty**. Mọi máy nhân viên có đầy đủ tính năng phần mềm và Gateway như gói Cao cấp, cộng thêm phần khác biệt cốt lõi chỉ gói này có là dịch vụ **nhóm thiết lập quy trình tự động cho doanh nghiệp** – khảo sát các đầu việc thực tế, dựng quy trình tự động và bộ định tuyến AI riêng theo nghiệp vụ công ty, cài đặt/vận hành Gateway, phát mã QR cho đội ngũ và duy trì hằng tháng. Thu phí triển khai 4 triệu đồng và phí duy trì 700.000 đ/tháng cho tối đa 10 máy [ĐX].

**Vì sao gói Doanh nghiệp là hướng kinh doanh chính:** người dùng cá nhân cần sản phẩm nhưng ít sẵn lòng trả phí. Doanh nghiệp nhỏ có thiệt hại vận hành thực tế (giờ công nhập lại, sót lỗi kỹ thuật hoặc thông tin đối tác, sai lệch số liệu, mất ảnh minh chứng) và không tự làm được kỹ thuật, nên sẵn lòng trả phí cho người thiết lập và duy trì trọn gói [CX]. Chi tiết ở Business Case mục 1 và 5.1.

Dữ liệu nghiệp vụ chính nằm ở bảng tính hoặc hệ thống của người dùng, không nằm trong EveSense [XN]. Tài liệu này xác định yêu cầu nghiệp vụ làm căn cứ cho SRS, FRS, thiết kế và nghiệm thu. Tài liệu tham chiếu: Business Case ES-AUTO-BC-01 v3.1.

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

Chi tiết và ví dụ công ty điều hòa ở Business Case mục 2.1. Tóm tắt:

- **Người dùng cá nhân và người dùng nâng cao** (đối tượng ban đầu, gói Miễn phí và Cao cấp) đã có nơi lưu thông tin (bảng tính, Notion, lịch, quy trình tự dựng). Đưa một thông tin mới vào đó phải mở đúng ứng dụng và nhập tay; công cụ tự động hóa trên điện thoại thì khó dùng.

**Doanh nghiệp nhỏ** (gói Doanh nghiệp, hướng kinh doanh chính):

- Doanh nghiệp nhỏ đã có nơi lưu dữ liệu (Excel, Google Sheets, phần mềm quản lý đơn giản).
- Nhân viên ở ngoài văn phòng báo cáo sự cố/lỗi kỹ thuật, thông tin quan trọng từ đối tác/khách hàng, tiến độ công việc hoặc chứng từ qua nhóm Zalo bằng tin nhắn và ảnh; cuối ngày quản lý hoặc bộ phận nghiệp vụ phụ trách phải đọc lại và nhập tay.
- Việc cần duyệt phải gọi điện hoặc chờ trả lời trong nhóm chat; người gửi không biết thông tin đã được xử lý chưa.
- Doanh nghiệp không có người kỹ thuật nên không tự dựng được công cụ riêng.

## 2.2 Phát biểu vấn đề

| Phát biểu vấn đề | Người dùng cá nhân và nâng cao (Miễn phí, Cao cấp) | Doanh nghiệp nhỏ (gói Doanh nghiệp) |
| --- | --- | --- |
| **Vấn đề** | Đưa thông tin vào nơi mình đang dùng mất nhiều bước; không có nút kích hoạt nhanh nối thẳng vào quy trình | Thông tin hiện trường đi vòng qua chat rồi được nhập lại; dễ sót, dễ sai, mất khi sóng yếu; việc cần duyệt bị treo |
| **Ảnh hưởng đến** | Người ghi nhận, người tự dựng quy trình | Nhân viên hiện trường/kinh doanh, bộ phận tiếp nhận & xử lý nghiệp vụ, quản lý và chủ doanh nghiệp |
| **Tác động** | Bỏ qua việc ghi nhận, dữ liệu rải rác | Tốn giờ công nhập lại, sai sót hoặc bỏ lỡ thông tin quan trọng (lỗi kỹ thuật, yêu cầu đối tác, số liệu), thiếu minh chứng đối chiếu, lộ dữ liệu công việc khi nhân viên nghỉ việc |
| **Giải pháp thành công sẽ** | Kích hoạt một mẫu tác vụ trong vài thao tác, gửi tới đúng quy trình, nhận phản hồi | Nhân viên ghi nhận trong vài giây, dữ liệu vào thẳng nơi lưu của công ty, hỏi lại khi thiếu; doanh nghiệp không cần tự làm kỹ thuật |

# 3. Mục tiêu nghiệp vụ và chỉ số thành công

Dùng nguyên các mục tiêu BO-01 đến BO-06 của Business Case mục 3.1. Hiện trạng đo trong tuần đầu thí điểm; mục tiêu đo cuối thí điểm.

| Mã | Mục tiêu | Mục tiêu đề xuất |
| --- | --- | --- |
| BO-01 | Ghi nhận nhanh tại chỗ | ≤ 10 giây từ lúc mở tác vụ đến lúc gửi (ảnh + ghi chú, có xem lại) |
| BO-02 | Không mất, không trùng dữ liệu | ≥ 99% lần gửi tới được nơi nhận trong 24 giờ, kể cả khi mất sóng; 0 bản ghi trùng |
| BO-03 | Người gửi biết kết quả | ≥ 95% lần gửi hiển thị được trạng thái cuối |
| BO-04 | Thêm việc mới nhanh | Quét mã QR ≤ 2 phút; tạo từ mẫu ≤ 3 phút |
| BO-05 | Gửi dữ liệu an toàn | 100% lần gửi được xác thực; 0 khóa bí mật để lộ trong mã nguồn |
| BO-06 | Kiểm chứng nhu cầu trả phí [CX] | ≥ 1 doanh nghiệp thí điểm muốn dùng tiếp và chịu trả phí |

# 4. Phạm vi dự án

## 4.1 Trong phạm vi

Cột "Gói" ghi gói thấp nhất có năng lực đó; gói cao hơn có đủ năng lực của gói thấp hơn. Phân bổ theo gói là đề xuất [ĐX].

| # | Năng lực | Mô tả | Gói |
| --- | --- | --- | --- |
| S1 | Mẫu tác vụ và tác vụ nhanh | Tạo tác vụ từ mẫu; đặt tên, biểu tượng, cách thu nhận và kết nối đích | Miễn phí |
| S2 | Thu nhận đa phương thức | Chụp ảnh (mặc định tự nén < 300 KB để gửi nhanh, hoặc giữ nguyên ảnh gốc làm tài nguyên đính kèm), nói (chuyển thành chữ), nhập chữ | Miễn phí |
| S3 | Xem lại trước khi gửi | Hiển thị nội dung sắp gửi, cho sửa hoặc hủy | Miễn phí |
| S4 | Kết nối đích | Nối tới quy trình trên Make, n8n, Zapier hoặc địa chỉ riêng; gửi thử; đèn trạng thái. Miễn phí: 1 kết nối; Cao cấp: nhiều kết nối, chọn theo tác vụ | Miễn phí |
| S5 | Ghép nối bằng mã QR | Quét mã để có sẵn kết nối, không phải gõ; hiển thị đích và dữ liệu sẽ gửi trước khi lưu | Miễn phí |
| S6 | Gửi tin cậy | Lưu trên máy trước khi gửi; giữ lại khi mất mạng; tự gửi lại; nơi nhận không ghi trùng | Miễn phí |
| S7 | Trạng thái và lịch sử | Trạng thái từng lần gửi; lịch sử hoạt động; gửi lại hoặc xóa mục đang chờ; lưu trên máy mà không gửi | Miễn phí |
| S8 | Bảo mật nền | Mọi lần gửi có chữ ký; khóa bí mật cất trong kho bảo mật của điện thoại; chặn địa chỉ Internet không mã hóa | Miễn phí |
| S9 | Kích hoạt nhanh | Lắc máy, phím tắt mở thẳng một tác vụ | Miễn phí |
| S10 | Hộp thoại hỏi lại quyết định & đọc giọng nói | Bảng hỏi lại hai chiều có nút lựa chọn xác nhận/phê duyệt gửi về callback riêng của quy trình (khác trò chuyện văn bản ở S21); đọc phản hồi bằng giọng nói | Cao cấp |
| S11 | AI chạy trên máy | Gợi ý và phản hồi ngắn khi không có mạng; tải mô hình khi người dùng đồng ý; không gửi dữ liệu ra ngoài | Cao cấp |
| S12 | Sao lưu cấu hình | Xuất và nhập cấu hình (tác vụ, kết nối) dạng mã hóa bằng mật khẩu | Cao cấp |
| S13 | Gateway mã hóa riêng | Cổng tự cài đặt (cho người dùng Cao cấp hoặc doanh nghiệp): nhận dữ liệu mã hóa, kiểm tra thiết bị, chặn dữ liệu giả hoặc gửi lặp, chuyển vào quy trình riêng/nội bộ | Cao cấp |
| S14 | Phát cấu hình bằng mã QR | Người vận hành Gateway tạo mã QR/liên kết chứa kết nối và mẫu tác vụ để ghép nối nhanh thiết bị | Cao cấp |
| S15 | Quản lý thiết bị | Xem danh sách thiết bị đã ghép nối vào Gateway; thu hồi quyền gửi ngay lập tức khi cần | Cao cấp |
| S16 | Kích hoạt gói | Mở tính năng theo gói bằng mã kích hoạt; hết hạn không mất cấu hình và lịch sử | Tất cả |
| S17 | Soạn nhiều thành phần | Một màn hội thoại gom ảnh, tệp, giọng nói, chữ, vị trí và trường có cấu trúc; giữ bản nháp dở | Miễn phí |
| S18 | Chọn cách gửi | Hẹn giờ, chờ Wi-Fi, gửi nhiều nơi, che dãy số dài | Miễn phí |
| S19 | Hồ sơ minh chứng | Giữ bản minh chứng của lần ghi nhận để xem và chia sẻ lại | Cao cấp |
| S20 | Nhận nội dung chia sẻ | Chia sẻ chữ, ảnh, tệp từ ứng dụng khác vào bản nháp EveSense; không tự gửi | Miễn phí |
| S21 | Trò chuyện bổ sung thông tin với AI | AI nhớ các câu trước trong hội thoại, nhắn hỏi bổ sung khi thiếu trường thông tin, nghe tiếp khi rảnh tay; chọn nơi nhận cho từng lần gửi | Miễn phí |
| S22 | Thư viện quy trình mẫu | Lấy quy trình mẫu cho Make, n8n; nhập mẫu riêng của doanh nghiệp, tự gỡ khóa và tài khoản trước khi lưu | Miễn phí |
| S23 | Bộ định tuyến AI | Bước đầu của quy trình mẫu: chọn đúng việc theo nội dung; chào hỏi, ngoài lề chỉ trả lời; thiếu thông tin thì hỏi lại | Doanh nghiệp (qua dịch vụ triển khai) |
| S24 | Dịch vụ thiết lập quy trình tự động & duy trì [ĐX] | Chỉ có ở gói Doanh nghiệp: khảo sát 2 – 5 việc thực tế, dựng quy trình tự động & bộ định tuyến AI riêng, cài Gateway/phát QR, theo dõi và sửa đổi định kỳ (gói Cao cấp có kênh hỗ trợ kỹ thuật khi người dùng tự làm) | Doanh nghiệp (Trọn gói) |

## 4.2 Ngoài phạm vi

- Sổ chi tiêu, kho ghi chú, gắn nhãn và tìm kiếm nội dung nghiệp vụ: thuộc hệ thống đích [XN].
- Thay thế các hệ thống nghiệp vụ chuyên dụng (quản lý công việc, kỹ thuật, CRM, ERP, kho, kế toán…) hay quy trình phê duyệt nội bộ.
- Nền tảng chạy quy trình tự động bán cho mọi người dùng (hosted workflow). Nhóm chỉ vận hành máy chủ quy trình cho doanh nghiệp dùng dịch vụ triển khai.
- Nhóm không tự phát triển model AI; dùng model có sẵn (ví dụ Gemini) và thay được.
- Hỏi đáp tài liệu nội bộ của doanh nghiệp bằng AI: giai đoạn sau thí điểm [ĐX].
- Thanh toán trong ứng dụng (App Store, Google Play Billing) trong giai đoạn này [ĐX].
- Credit AI (nạp tiền dùng luôn, nhóm giữ khóa AI) và bán gói mẫu theo chủ đề cho người dùng cá nhân: hướng mở rộng sau thí điểm (Business Case mục 5.1) [ĐX].
- Thu nhận tự động chạy liên tục ở nền; mọi thu nhận do người dùng chủ động kích hoạt [XN].
- Phát hành iOS trước khi hoàn tất thí điểm trên Android [ĐX].
- Đo doanh thu từ người dùng cá nhân trong thí điểm: thí điểm tập trung vào gói Doanh nghiệp; gói Miễn phí và Cao cấp phát hành song song.

# 5. Các bên liên quan

| Bên liên quan | Vai trò | Mối quan tâm / Kỳ vọng | Mức ảnh hưởng |
| --- | --- | --- | --- |
| Chủ sản phẩm | Quyết định định hướng, phạm vi và ranh giới gói | Sản phẩm đúng định vị, kiểm chứng được nhu cầu | Cao |
| Chủ doanh nghiệp nhỏ (khách hàng) | Người quyết định mua và trả phí triển khai, duy trì | Bớt giờ nhập lại, bớt thất thoát, chi phí rõ ràng, không phải tự làm kỹ thuật | Cao |
| Bộ phận tiếp nhận nghiệp vụ / Quản lý phụ trách | Tiếp nhận, xử lý dữ liệu từ quy trình (báo cáo lỗi/sự cố, thông tin quan trọng từ đối tác, tiến độ, chứng từ…) và xác nhận/phê duyệt yêu cầu phát sinh | Dữ liệu đúng cấu trúc mẫu, đủ ảnh/tệp minh chứng, cập nhật ngay trong ngày mà không phải nhập lại | Cao |
| Nhóm dự án (3 thành viên), kiêm nhóm triển khai | Xây dựng sản phẩm; dựng quy trình và bộ định tuyến AI cho từng doanh nghiệp; duy trì sau triển khai | Yêu cầu rõ, phạm vi vừa sức, công triển khai mỗi khách không quá lớn | Cao |
| Người dùng cá nhân | Đối tượng ban đầu; dùng gói Miễn phí với mẫu tác vụ có sẵn | Dễ bắt đầu, ít thao tác, dữ liệu về đúng nơi mình dùng | Trung bình |
| Người dùng nâng cao / đơn vị tự vận hành | Dùng gói Cao cấp; tự dựng quy trình trên Make, n8n, Zapier và có thể tự cài Gateway riêng (kèm hỗ trợ kỹ thuật khi cần) | Đầy đủ tính năng phần mềm, dữ liệu đúng định dạng, mã hóa an toàn, không trùng, quản lý được nhiều kết nối và thiết bị | Trung bình |
| Nhân viên làm việc ngoài văn phòng | Người dùng hằng ngày trong gói Doanh nghiệp | Mở tác vụ nhanh, mất mạng vẫn ghi được, biết thông tin đã được nhận | Cao |
| Người vận hành / Quản trị viên Gateway | Cài đặt Gateway, phát mã QR, quản lý/thu hồi thiết bị (do người dùng Cao cấp tự làm, IT doanh nghiệp làm, hoặc nhóm triển khai đảm nhận ở gói Doanh nghiệp) | Cài đặt rõ ràng bằng Docker, không có khóa mặc định, thu hồi thiết bị có hiệu lực ngay | Trung bình |
| Nền tảng tự động hóa và nhà cung cấp AI | Nơi chạy quy trình đích (Make, n8n) và model AI của bộ định tuyến | Dữ liệu đúng định dạng, không gửi trùng; chi phí AI do doanh nghiệp trả | Thấp (bên ngoài) |

# 6. Quy trình nghiệp vụ

Sơ đồ dưới đây là bản BPMN của nhóm (file chỉnh sửa được ở thư mục `draw.io/` của dự án).

## 6.1 Quy trình hiện tại (AS-IS)

![](images/BPMN_AS_IS_Co_mau.png)

*Hình 1 – AS-IS: thông tin đi vòng qua chat/biểu mẫu và được nhập lại*

## 6.2 Quy trình đề xuất – luồng cốt lõi của một lần ghi nhận (TO-BE)

![](images/BPMN_TO_BE_Cot_loi_Co_mau.png)

*Hình 2 – TO-BE: luồng cốt lõi của một lần ghi nhận*

**Vai trò của bộ định tuyến AI trong luồng TO-BE:** ở bước quy trình xử lý, nếu doanh nghiệp dùng dịch vụ triển khai, bước đầu tiên của quy trình là bộ định tuyến AI. Nó đọc nội dung và chọn một trong ba hướng:

| Trường hợp | Bộ định tuyến làm gì | Có ghi dữ liệu không |
| --- | --- | --- |
| Đúng một việc trong danh sách, đủ thông tin | Chạy nhánh của việc đó (ví dụ ghi một dòng vào sổ ca) và trả kết quả | Có |
| Đúng một việc nhưng thiếu thông tin bắt buộc | Hỏi lại nhân viên kèm gợi ý trả lời; nhân viên trả lời ngay trong ứng dụng, đủ thì mới ghi | Chỉ khi đã đủ |
| Chào hỏi hoặc ngoài công việc | Trả lời ngắn, gợi ý việc có thể làm | Không |

![](images/BPMN_TO_BE_Bo_dinh_tuyen_AI_Co_mau.png)

*Hình 3 – TO-BE: bộ định tuyến AI và câu hỏi bổ sung khi thiếu hoặc chưa chắc thông tin*

**Ranh giới trách nhiệm [XN]:**

| Thành phần | Chịu trách nhiệm | Không hứa |
| --- | --- | --- |
| EveSense | Cấu hình tác vụ; thu nhận theo quyền được cấp; lưu trên máy nội dung đã xác nhận; gửi có chữ ký; hiển thị trạng thái, phản hồi và câu hỏi bổ sung; nhận quyết định của người dùng | Kết quả AI luôn đúng; quy trình đích luôn chạy |
| Bộ định tuyến AI (trong quy trình mẫu) | Chọn việc theo danh sách đã cấu hình; không ghi khi chào hỏi, ngoài lề; hỏi lại khi thiếu thông tin | Luôn hiểu đúng mọi câu nói tự do |
| Nhóm triển khai | Dựng và sửa quy trình, danh sách việc; phát mã QR; theo dõi lỗi | Dữ liệu của doanh nghiệp sau khi đã ghi vào hệ thống của họ |
| Mẫu tác vụ / mẫu quy trình | Định dạng dữ liệu; hướng dẫn kết nối; cách xử lý lỗi của một kịch bản | Chỉ nhập một mẫu là đã có tài khoản và dịch vụ |
| Quy trình đích | Kiểm tra dữ liệu nhận được; xử lý; chống trùng theo mã sự kiện; hỏi lại nếu cần; trả kết quả | Trả mã thành công nghĩa là mọi hệ thống phía sau đã ghi xong |
| Hệ thống đích | Lưu và cung cấp bản ghi nghiệp vụ chính | Xóa lịch sử trên app sẽ xóa bản ghi ở đích |

## 6.3 Quy trình đề xuất – triển khai cho doanh nghiệp (TO-BE Doanh nghiệp)

Doanh nghiệp giữ nguyên quy trình duyệt nội bộ. EveSense chỉ thay bước "đưa thông tin vào". Với doanh nghiệp không có người kỹ thuật, vai "quản trị viên" trong sơ đồ do nhóm triển khai đảm nhận: khảo sát việc hay báo, dựng quy trình và bộ định tuyến, phát mã QR, sau đó duy trì hằng tháng.

![](images/BPMN_TO_BE_DN_Ghep_noi_Co_mau.png)

*Hình 4 – TO-BE Doanh nghiệp (phần 1): phát link mời và ghép nối thiết bị*

![](images/BPMN_TO_BE_Doanh_nghiep_3_Co_mau.png)

*Hình 5 – TO-BE Doanh nghiệp (phần 2): Gateway tiếp nhận bản ghi và thu hồi thiết bị*

## 6.4 Ví dụ mẫu tác vụ

Các ví dụ dưới đây minh họa cách một kịch bản trở thành mẫu tác vụ. Nội dung xử lý (phân loại, ghi sổ, duyệt) do quy trình đích quyết định, không phải yêu cầu của EveSense.

| Mẫu tác vụ | Thu nhận | Đích ví dụ | Phản hồi có thể có |
| --- | --- | --- | --- |
| Ghi nhận thông tin đối tác / khách hàng | Giọng nói hoặc chữ + ảnh danh thiếp/tài liệu | CRM, Notion hoặc bảng theo dõi đối tác | Đã lưu hồ sơ đối tác; hỏi lại hạn phản hồi nếu thiếu |
| Báo lỗi kỹ thuật / sự cố hiện trường | Ảnh (nén nhanh hoặc ảnh gốc chi tiết) + mô tả giọng nói | Hệ thống quản lý lỗi/phiếu việc (Jira, Trello, nội bộ qua Gateway) | Đã tạo mã lỗi; hỏi lại mức độ nghiêm trọng |
| Chứng từ / thu chi / ghi nhớ cá nhân | Ảnh + ghi chú ngắn | Bảng tính quản lý, Notion, kho tài liệu | Đã ghi nhận; hỏi lại danh mục nếu cần |
| Báo xong ca (ví dụ công ty điều hòa) | Giọng nói "xong nhà chị Lan, thay tụ 350k, thu 1tr2" + ảnh | Sổ ca trên Google Sheets, qua bộ định tuyến AI | Đã ghi; thiếu số tiền thì hỏi lại |
| Thêm lịch | Chữ hoặc giọng nói | Lịch của người dùng | Hỏi lại xác nhận ngày giờ |

# 7. Yêu cầu nghiệp vụ

Mức ưu tiên MoSCoW: M – bắt buộc cho bản phát hành của gói đó, S – nên có, C – có thể có. Cột "Gói" ghi gói thấp nhất áp dụng.

| Mã | Yêu cầu nghiệp vụ | Mục tiêu liên quan | Gói | Ưu tiên |
| --- | --- | --- | --- | --- |
| **Nhóm 1 – Thiết lập tác vụ và kết nối** | | | | |
| BR-01 | Người dùng phải tạo được tác vụ từ mẫu có sẵn và tùy chỉnh tên, biểu tượng, cách thu nhận, kết nối đích. | BO-04 | Miễn phí | M |
| BR-02 | Người dùng phải thêm được kết nối tới quy trình, kiểm tra kết nối và thấy trạng thái kết nối. | BO-03, BO-04 | Miễn phí | M |
| BR-03 | Người dùng phải ghép nối được kết nối bằng mã QR; ứng dụng phải hiển thị đích và dữ liệu sẽ gửi trước khi lưu. | BO-04, BO-05 | Miễn phí | M |
| BR-04 | Người dùng nên dùng được nhiều kết nối và chọn kết nối riêng cho từng tác vụ. | BO-04 | Cao cấp | S |
| **Nhóm 2 – Kích hoạt và thu nhận** | | | | |
| BR-05 | Ứng dụng phải thu nhận được ảnh, giọng nói (chuyển thành chữ) và chữ theo cấu hình của tác vụ. | BO-01 | Miễn phí | M |
| BR-06 | Ứng dụng phải cho người dùng xem lại, sửa hoặc hủy nội dung trước khi gửi. | BO-01, BO-02 | Miễn phí | M |
| BR-07 | Người dùng phải mở được một tác vụ từ màn hình chính với tối đa 2 lần chạm. | BO-01 | Miễn phí | M |
| BR-08 | Người dùng nên kích hoạt được tác vụ bằng lắc máy hoặc phím tắt. | BO-01 | Miễn phí | S |
| BR-26 | Người dùng nên soạn được một bản ghi gồm nhiều thành phần (ảnh, tệp, giọng nói, chữ, vị trí) và giữ được bản nháp dở. | BO-01 | Miễn phí | S |
| **Nhóm 3 – Gửi và theo dõi** | | | | |
| BR-09 | Ứng dụng phải lưu bền nội dung đã xác nhận trước khi gửi, không làm mất nội dung khi mất mạng hoặc khi ứng dụng bị đóng. | BO-02 | Miễn phí | M |
| BR-10 | Ứng dụng phải tự gửi lại khi lỗi tạm thời và không tạo bản ghi trùng ở đích. | BO-02 | Miễn phí | M |
| BR-11 | Ứng dụng phải hiển thị trạng thái từng lần gửi và lịch sử hoạt động; cho gửi lại hoặc xóa mục đang chờ. | BO-03 | Miễn phí | M |
| BR-12 | Ứng dụng nên cho lưu nội dung trên máy mà không gửi. | BO-02 | Miễn phí | S |
| BR-27 | Người dùng nên chọn được cách gửi (ngay, hẹn giờ, khi có Wi-Fi, nhiều nơi) và che được thông tin nhạy cảm trước khi gửi. | BO-02, BO-05 | Miễn phí | S |
| BR-28 | Người dùng có thể giữ hồ sơ minh chứng của một lần ghi nhận. Hồ sơ không thay dữ liệu ở hệ thống đích (BRL-01). | BO-03 | Cao cấp | C |
| **Nhóm 4 – Phản hồi và hỏi lại** | | | | |
| BR-13 | Ứng dụng phải hiển thị phản hồi mà quy trình đích trả về. | BO-03 | Miễn phí | M |
| BR-14 | Ứng dụng nên hỏi lại người dùng khi quy trình yêu cầu xác nhận hoặc lựa chọn, rồi gửi quyết định về quy trình. | BO-03 | Cao cấp | S |
| BR-15 | Ứng dụng có thể đọc phản hồi bằng giọng nói. | BO-03 | Cao cấp | C |
| BR-16 | Ứng dụng có thể dùng AI chạy trên máy để gợi ý và phản hồi ngắn khi không có mạng. | BO-01 | Cao cấp | C |
| **Nhóm 5 – Bảo mật** | | | | |
| BR-17 | Mọi lần gửi của ứng dụng phải có chữ ký để đích xác thực nguồn và phát hiện sửa đổi. | BO-05 | Miễn phí | M |
| BR-18 | Khóa bí mật của kết nối phải lưu trong kho bảo mật của hệ điều hành, không lưu dạng văn bản thường. | BO-05 | Miễn phí | M |
| BR-19 | Ứng dụng phải chặn kết nối không mã hóa tới địa chỉ Internet công cộng và hỏi xác nhận với địa chỉ trong mạng nội bộ. | BO-05 | Miễn phí | M |
| BR-20 | Người dùng nên xuất và nhập được cấu hình dạng mã hóa bằng mật khẩu. | BO-05 | Cao cấp | S |
| **Nhóm 6 – Gateway mã hóa riêng và quản trị thiết bị** | | | | |
| BR-21 | Gateway phải giải mã dữ liệu đã mã hóa, kiểm tra chữ ký, từ chối dữ liệu quá hạn hoặc gửi lặp lại, và chuyển tiếp vào quy trình riêng/nội bộ. | BO-02, BO-05 | Cao cấp | M |
| BR-22 | Người vận hành/quản trị Gateway phải xem được danh sách thiết bị kết nối và thu hồi quyền của một thiết bị ngay khi cần. | BO-05 | Cao cấp | M |
| BR-23 | Người vận hành/quản trị Gateway nên phát được kết nối và mẫu tác vụ cho các thiết bị bằng mã QR hoặc liên kết ghép nối. | BO-04 | Cao cấp | S |
| **Nhóm 7 – Gói** | | | | |
| BR-24 | Ứng dụng phải mở hoặc khóa tính năng theo gói đang dùng; khi gói hết hạn không được mất cấu hình hay lịch sử. | BO-06 | Tất cả | M |
| BR-25 | Người dùng nên kích hoạt được gói bằng mã kích hoạt. | BO-06 | Tất cả | S |
| **Nhóm 8 – Trò chuyện, mẫu quy trình và triển khai** | | | | |
| BR-29 | Ứng dụng nên nhận chữ, ảnh, tệp chia sẻ từ ứng dụng khác vào bản nháp và không tự gửi. | BO-01 | Miễn phí | S |
| BR-30 | Người dùng nên trò chuyện được với quy trình AI: AI nhớ các câu trước, hỏi bổ sung khi thiếu thông tin, nghe tiếp khi dùng rảnh tay; người dùng chọn được nơi nhận cho từng lần gửi. | BO-01, BO-03 | Miễn phí | S |
| BR-31 | Người dùng nên lấy được quy trình mẫu cho Make, n8n và nhập được mẫu riêng; ứng dụng phải gỡ khóa, tài khoản, email trước khi lưu mẫu nhập vào. | BO-04, BO-05 | Miễn phí | S |
| BR-32 | Người dùng có thể đặt nhắc việc cho một mục đã lưu trên máy. | BO-03 | Miễn phí | C |
| BR-33 | Quy trình mẫu do nhóm triển khai nên có bộ định tuyến AI chọn đúng việc theo nội dung; không ghi dữ liệu với câu chào hỏi, ngoài công việc; hỏi lại khi thiếu thông tin bắt buộc. | BO-01, BO-02 | Doanh nghiệp | S |
| BR-34 | Nhóm dự án phải cung cấp dịch vụ thiết lập quy trình tự động và duy trì trọn gói cho khách gói Doanh nghiệp (khảo sát, dựng quy trình & bộ định tuyến AI, phát mã QR, theo dõi và sửa đổi), đồng thời có kênh hỗ trợ kỹ thuật cho người dùng gói Cao cấp khi cần. | BO-04, BO-06 | Doanh nghiệp | M |

# 8. Quy tắc nghiệp vụ

| Mã | Quy tắc | Áp dụng cho |
| --- | --- | --- |
| BRL-01 | EveSense không là nơi lưu dữ liệu nghiệp vụ chính. Xóa lịch sử trên ứng dụng không xóa bản ghi ở đích, và ngược lại. | BR-11 |
| BRL-02 | Mỗi lần ghi nhận có một mã sự kiện duy nhất. Gửi lại luôn dùng cùng mã; quy trình đích dùng mã này để chống trùng. | BR-09, BR-10 |
| BRL-03 | Chỉ báo "đã lưu trên máy" sau khi ghi bền thành công; "đã tiếp nhận" khi đích trả mã thành công; "hoàn tất" khi quy trình xác nhận đúng mã sự kiện. | BR-11, BR-13 |
| BRL-04 | Chỉ tự gửi lại với lỗi tạm thời (mất mạng, hết thời gian chờ, nơi nhận quá tải hoặc lỗi máy chủ); tối đa 5 lần, giãn cách tăng dần, tôn trọng thời gian chờ do đích yêu cầu. Lỗi khác chờ người dùng xử lý. | BR-10 |
| BRL-05 | Ở chế độ chụp gửi nhanh mặc định, ảnh được nén dưới 300 KB kèm mã kiểm tra SHA-256; khi người dùng cần giữ nguyên chất lượng ảnh gốc làm tài nguyên/minh chứng chi tiết, ứng dụng cho phép gửi dưới dạng tệp đính kèm gốc theo giới hạn dung lượng của kết nối (tối đa 2 MB/tệp hoặc chờ Wi-Fi). | BR-05, BR-26 |
| BRL-06 | Chữ ký tính trên thời điểm gửi và đúng nội dung gửi đi. Gateway từ chối dữ liệu lệch thời gian quá 5 phút hoặc bị gửi lặp lại; mã sự kiện đã chuyển tiếp thành công thì không chuyển tiếp lần nữa. | BR-17, BR-21 |
| BRL-07 | Yêu cầu hỏi lại chỉ hợp lệ khi đúng định dạng, có thời hạn, và địa chỉ gửi quyết định cùng máy chủ với kết nối. Ứng dụng không tự chọn thay người dùng; quá hạn thì bỏ yêu cầu. | BR-14 |
| BRL-08 | Mã QR ghép nối có thể có hạn dùng. Ứng dụng chỉ lưu kết nối sau khi người dùng xem đích và xác nhận. | BR-03, BR-23 |
| BRL-09 | Khi gói hết hạn, tính năng của gói đó bị khóa nhưng cấu hình và lịch sử giữ nguyên; tác vụ dùng tính năng bị khóa vẫn mở được bằng cách cơ bản (chạm). | BR-24 |
| BRL-10 | Khi một thiết bị bị thu hồi, Gateway từ chối mọi dữ liệu từ thiết bị đó ngay lập tức. | BR-22 |
| BRL-11 | Kết quả AI chỉ là gợi ý; người dùng luôn được xem lại trước khi gửi. Dữ liệu không được gửi tới dịch vụ AI bên ngoài nếu người dùng chưa bật. | BR-16 |
| BRL-12 | Bộ định tuyến AI chỉ được ghi dữ liệu khi nội dung khớp một việc trong danh sách đã cấu hình và đủ thông tin bắt buộc. Câu chào hỏi, ngoài công việc không bao giờ ghi. Danh sách việc do nhóm triển khai và doanh nghiệp thống nhất. | BR-33 |
| BRL-13 | Mẫu quy trình nhập vào ứng dụng không được giữ khóa, mật khẩu, tài khoản hay email; khóa chỉ được điền vào bản sao người dùng tự chép ra. Doanh nghiệp tự trả chi phí AI của mình. | BR-31, BR-33 |

# 9. Yêu cầu phi chức năng cấp cao

| Mã | Loại | Yêu cầu |
| --- | --- | --- |
| NBR-01 | Hiệu năng | Mở một tác vụ dưới 1 giây trên máy Android tầm trung; gửi thử kết nối chờ tối đa 10 giây; một lần gửi ghi nhận chờ phản hồi tối đa 30 giây (quy trình AI đọc ảnh cần lâu hơn) rồi chuyển sang hàng đợi. |
| NBR-02 | Tin cậy | Không mất tác vụ đã được người dùng xác nhận gửi, kể cả khi mất mạng hay ứng dụng bị đóng; khôi phục hàng đợi khi mở lại. |
| NBR-03 | Bảo mật | Mọi lần gửi có chữ ký; dữ liệu giữa ứng dụng và Gateway được mã hóa; khóa bí mật trong kho bảo mật của điện thoại; tuân thủ Nghị định 13/2023/NĐ-CP (chi tiết thuật toán ở SRS NFR-06). |
| NBR-04 | Dễ sử dụng | Người dùng mới tạo được tác vụ đầu tiên từ mẫu trong 3 phút; thao tác được bằng một tay; tiếng Việt và tiếng Anh; giao diện sáng và tối. |
| NBR-05 | Tương thích | Android 10 trở lên trong giai đoạn này; iOS sau thí điểm. |
| NBR-06 | Tài nguyên | AI trên máy là tùy chọn, chỉ tải mô hình khi người dùng đồng ý và máy đủ cấu hình. |

# 10. Giả định, ràng buộc, phụ thuộc và rủi ro

## 10.1 Giả định

Người dùng có điện thoại Android 10 trở lên với camera và micro hoạt động. Người dùng có, hoặc dùng mẫu quy trình nhóm cung cấp để có, ít nhất một nơi nhận dữ liệu [CX]. Doanh nghiệp dùng gói Doanh nghiệp có người phụ trách cài và vận hành Gateway, hoặc thuê nhóm triển khai làm việc đó [CX]. Doanh nghiệp đồng ý tự trả chi phí model AI của bộ định tuyến [CX].

## 10.2 Ràng buộc

Nhóm 3 người trong khoảng 16 tuần (Business Case mục 6, 8). Nhóm không trả chi phí AI tính theo lượt cho khách; model AI của bộ định tuyến dùng khóa của doanh nghiệp. Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.

## 10.3 Phụ thuộc

Nền tảng tự động hóa bên thứ ba (Make, n8n, Zapier) hoặc địa chỉ nhận dữ liệu riêng của người dùng. Trình quét mã QR của Google Play Services. Nhận dạng giọng nói và đọc văn bản của hệ điều hành. Mô hình AI mã nguồn mở chạy trên máy. Model AI có hỗ trợ chọn chức năng (function calling) cho bộ định tuyến, ví dụ Gemini.

## 10.4 Rủi ro

Danh sách đầy đủ ở Business Case mục 7. Các rủi ro ảnh hưởng trực tiếp tới yêu cầu:

| Rủi ro | Biện pháp |
| --- | --- |
| Người dùng chưa có quy trình đích | Mẫu quy trình có sẵn cho tác vụ phổ biến; lưu trên máy khi chưa kết nối (BR-12) |
| Dịch vụ bên ngoài lỗi hoặc chậm | Kiểm tra kết nối, hàng đợi, tự gửi lại không trùng (BR-02, BR-10) |
| Hệ điều hành hạn chế chạy nền | Gửi lại khi mở ứng dụng; hiển thị rõ mục đang chờ (BR-11) |
| Nhu cầu trả phí chưa đủ | Thí điểm và đo BO-06 trước khi đầu tư thanh toán trong ứng dụng |
| Kết nối tạo tay bằng mã quản trị dùng khóa gốc của Gateway | Chỉ giao cho quản trị viên; nhân viên ghép nối bằng liên kết hoặc QR để nhận khóa riêng (BR-22, BR-23) |
| Bộ định tuyến AI chọn nhầm việc | Danh sách việc ngắn, mô tả rõ; thiếu thông tin thì hỏi lại; nhân viên xem lại trước khi gửi (BR-33, BRL-12) |
| Công triển khai, duy trì vượt dự tính khi nhiều khách | Dùng chung bộ mẫu theo ngành; giới hạn số việc mỗi gói; đo giờ công thực tế khi thí điểm (BR-34) |

# 11. Thuật ngữ

| Thuật ngữ | Giải thích |
| --- | --- |
| Nút hành động (Action Node) | Điểm trên điện thoại để kích hoạt một việc, thu nhận nội dung, gửi tới quy trình và nhận lại kết quả |
| Mẫu tác vụ (Template) | Cấu hình sẵn cho một kịch bản: cần thu nhận gì, gửi đi đâu, phản hồi thế nào |
| Tác vụ nhanh | Một tác vụ người dùng tạo từ mẫu và đặt trên màn hình chính |
| Kết nối | Địa chỉ nơi nhận dữ liệu (quy trình hoặc Gateway) kèm khóa ký và cách xác thực |
| Quy trình đích (Workflow) | Quy trình tự động hóa của người dùng hoặc doanh nghiệp, nhận dữ liệu và xử lý |
| Hệ thống đích | Nơi lưu bản ghi nghiệp vụ chính (bảng tính, Notion, lịch, phần mềm nội bộ) |
| Hỏi lại (Human-in-the-loop) | Quy trình yêu cầu người dùng xác nhận hoặc chọn trước khi tiếp tục |
| Mã sự kiện (event_id) | Mã duy nhất của một lần ghi nhận, dùng để chống trùng khi gửi lại |
| Hàng đợi (Outbox) | Nơi lưu bền các lần gửi chưa được đích xác nhận, để tự gửi lại |
| Gateway | Phần mềm cổng bảo mật tự cài đặt (mở từ gói Cao cấp trở lên), nhận dữ liệu mã hóa từ thiết bị và chuyển tiếp an toàn vào quy trình riêng hoặc nội bộ doanh nghiệp |
| Chữ ký | Dấu kiểm tra gắn vào mỗi lần gửi để nơi nhận biết đúng nguồn và không bị sửa (thuật toán ở SRS) |
| Bộ định tuyến AI | Bước đầu của quy trình mẫu, đọc nội dung và chọn đúng việc cần làm; dùng cơ chế chọn chức năng (function calling) của model AI có sẵn |
| Nhóm triển khai | Nhóm dự án khi dựng, cài đặt và duy trì EveSense cho doanh nghiệp không có người kỹ thuật |
| Kho bảo mật của hệ điều hành (Keystore) | Vùng lưu khóa do Android quản lý, ứng dụng khác không đọc được |
| MoSCoW | Cách xếp ưu tiên: Must, Should, Could |
| KPI | Chỉ số đo lường hiệu quả |

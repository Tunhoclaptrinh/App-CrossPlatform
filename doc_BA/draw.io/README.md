# Sơ đồ draw.io của bộ tài liệu BA EveSense v2.0

Các sơ đồ vẽ lại theo định vị mới: EveSense là nút hành động trên điện thoại, dữ liệu nghiệp vụ nằm ở hệ thống đích (Business Case và BRD v2.0). Bản cũ (v1.1) còn trong lịch sử Git, commit `ee66a09`.

## Danh sách file

Mỗi file BPMN có hai bản cùng mô hình và bố cục, chỉ khác màu: bản thường (đơn sắc) và bản `_Co_mau`. Ảnh xem nhanh ở [../images](../images).

| File | Nội dung | Tài liệu dùng | Ảnh |
| --- | --- | --- | --- |
| [BPMN_AS_IS.drawio](BPMN_AS_IS.drawio) | Hiện trạng: đưa thông tin vào quy trình qua chat / biểu mẫu | BRD 6.1 | [thường](../images/BPMN_AS_IS.png), [màu](../images/BPMN_AS_IS_Co_mau.png) |
| [BPMN_TO_BE_Cot_loi.drawio](BPMN_TO_BE_Cot_loi.drawio) | Luồng cốt lõi của nút hành động | BRD 6.2 | [thường](../images/BPMN_TO_BE_Cot_loi.png), [màu](../images/BPMN_TO_BE_Cot_loi_Co_mau.png) |
| [BPMN_TO_BE_Doanh_nghiep.drawio](BPMN_TO_BE_Doanh_nghiep.drawio) | 3 trang: phát link mời; ghép nối thiết bị; Gateway tiếp nhận và thu hồi thiết bị. Trang 1 và 2 giữ để tham khảo, đã được thay bằng `BPMN_TO_BE_DN_Ghep_noi` | BRD 6.3, Hình 6.5 (trang 3) | [1](../images/BPMN_TO_BE_Doanh_nghiep_1.png), [2](../images/BPMN_TO_BE_Doanh_nghiep_2.png), [3](../images/BPMN_TO_BE_Doanh_nghiep_3.png) (bản màu thêm `_Co_mau`) |
| [BPMN_TO_BE_Bo_dinh_tuyen_AI.drawio](BPMN_TO_BE_Bo_dinh_tuyen_AI.drawio) | Bộ định tuyến AI và câu hỏi bổ sung (REVIEW_REQUIRED): đủ thông tin thì ghi, thiếu hoặc chưa chắc thì hỏi lại trong khung trò chuyện, chào hỏi thì chỉ trả lời (FR-46, FR-47, FR-52) | BRD 6.2, Hình 6.3 | [thường](../images/BPMN_TO_BE_Bo_dinh_tuyen_AI.png), [màu](../images/BPMN_TO_BE_Bo_dinh_tuyen_AI_Co_mau.png) |
| [BPMN_TO_BE_DN_Ghep_noi.drawio](BPMN_TO_BE_DN_Ghep_noi.drawio) | Gộp trang 1 và 2 của TO-BE Doanh nghiệp: quản trị viên phát link mời, nhân viên kiểm tra link, xác nhận hoặc hủy, đổi mã mời, hết thời gian chờ | BRD 6.3, Hình 6.4 (trang ngang; thay trang 1 và 2 cũ) | [thường](../images/BPMN_TO_BE_DN_Ghep_noi.png), [màu](../images/BPMN_TO_BE_DN_Ghep_noi_Co_mau.png) |
| [SRS_So_do_he_thong.drawio](SRS_So_do_he_thong.drawio) | 4 trang: ngữ cảnh hệ thống; khối chức năng; vòng đời một lần gửi; mô hình dữ liệu khái niệm | SRS 2.1.1, 2.1.2, 3.3, 4.1 | [1](../images/SRS_01_Ngu_canh.png), [2](../images/SRS_02_Khoi_chuc_nang.png), [3](../images/SRS_03_Vong_doi_lan_gui.png), [4](../images/SRS_04_ERD.png) |
| [UC_So_do_use_case.drawio](UC_So_do_use_case.drawio) | Sơ đồ use case tổng quát (bố cục v3.1, UC-05 thuộc gói Miễn phí) | Use Case mục 3, Hình 3.1 | [ảnh](../images/UC_Tong_quat.png) |
| [FRS_BPMN_Gui_ban_ghi_Co_mau.drawio](FRS_BPMN_Gui_ban_ghi_Co_mau.drawio) ([đơn sắc](FRS_BPMN_Gui_ban_ghi.drawio)) | Ghi nhận và gửi một bản ghi, phân nhánh theo kết quả HTTP | FRS 3.5 | [màu](../images/FRS_BPMN_Gui_ban_ghi_Co_mau.png) |
| [FRS_BPMN_Hoi_lai_Co_mau.drawio](FRS_BPMN_Hoi_lai_Co_mau.drawio) ([đơn sắc](FRS_BPMN_Hoi_lai.drawio)) | Hỏi lại người dùng | FRS 3.7 | [màu](../images/FRS_BPMN_Hoi_lai_Co_mau.png) |
| [FRS_BPMN_Ghep_noi_QR_Co_mau.drawio](FRS_BPMN_Ghep_noi_QR_Co_mau.drawio) ([đơn sắc](FRS_BPMN_Ghep_noi_QR.drawio)) | Ghép nối Gateway bằng QR, phía ứng dụng và Gateway | FRS 3.3 | [màu](../images/FRS_BPMN_Ghep_noi_QR_Co_mau.png) |

Bốn trang SRS và sơ đồ use case không phải BPMN (ngữ cảnh, khối, máy trạng thái, ERD, use case), nên chỉ kiểm tra bằng ảnh.

## Yêu cầu → phần tử → kịch bản (BPMN)

| Yêu cầu | Sơ đồ | Phần tử | Kịch bản đã đi qua |
| --- | --- | --- | --- |
| BR-05, BR-06, BR-07: kích hoạt, thu nhận, xem lại | TO-BE cốt lõi | S, U1, U2, U3 (lane Người dùng) | Thu nhận rồi xác nhận gửi; bỏ bản nháp nằm ngoài sơ đồ (xem SRS 3.3) |
| BR-09, BR-10: lưu bền, mã sự kiện, tự gửi lại | TO-BE cốt lõi | A1, GM, A2, G1, G3, TM, E_FAIL | 2xx → tiếp nhận; lỗi tạm thời còn lượt → chờ giờ rồi gửi lại cùng mã; hết lượt hoặc 4xx → lỗi cần xử lý |
| BR-13: phản hồi và trạng thái | TO-BE cốt lõi | G2, A3, E_OK | Không có yêu cầu hỏi lại → hiển thị trạng thái và phản hồi |
| BR-14: hỏi lại | TO-BE cốt lõi | G2, U4, BT, A4, A5, E_CHOICE, E_WAIT | Người dùng chọn kịp → gửi lựa chọn; hết thời gian chờ trên màn hình (timer ngắt) → vào mục "Chờ xác nhận" |
| BR-17: request có chữ ký | TO-BE cốt lõi | M1 (A2 → quy trình đích) | Pool quy trình đích là hộp đen, không mô tả bên trong |
| BR-03, BR-23: ghép nối bằng link mời | TO-BE doanh nghiệp, trang 1 và 2 | T_A2, T_G1, T_A3, S_N, T_N1, T_N2, S_G, G_G, T_G3, T_G4, IC, G_N | Mã hợp lệ → cấp token và khóa, app lưu kết nối; mã sai, đã dùng hoặc hết hạn → từ chối, app không lưu gì |
| BR-21: Gateway chỉ chuyển request hợp lệ | TO-BE doanh nghiệp, trang 3 | S_P, T_P1, G_P, T_P2, GM, E_P | Hợp lệ → chuyển vào quy trình nội bộ; không hợp lệ → trả lỗi cho thiết bị, quy trình nội bộ không nhận gì |
| BR-22: thu hồi thiết bị | TO-BE doanh nghiệp, trang 3 | S_R, T_R, T_P6, E_P6 | Quản trị viên thu hồi → Gateway đánh dấu thiết bị bị chặn |
| Hiện trạng để so sánh | AS-IS | S1…E3, M1…M3 | Gửi chat → người xử lý đọc và nhập lại; thiếu thông tin thì hỏi lại qua chat; người gửi không biết kết quả |

Ba sơ đồ `FRS_BPMN_*` (10/12/2026) là mức chức năng, chi tiết hơn các sơ đồ TO-BE của BRD. Chúng đã qua `audit_drawio.py` (0 lỗi) và xem lại bằng ảnh; chưa có người ngoài nhóm rà soát.

## Quyết định vẽ

- **Participant:** người dùng với EveSense và quy trình đích là hai participant khác nhau. Quy trình đích, quy trình nội bộ và nhân viên (ở trang 1) là hộp đen, vì BRD ghi rõ EveSense không mô tả bên trong chúng. Ở trang 1 và 3, quản trị viên và Gateway là hai lane của pool "Doanh nghiệp" (cùng một tổ chức); ở trang 2 chúng là hai pool riêng vì quản trị viên chỉ gửi link, không tham gia bước đổi mã.
- **Cổng XOR chỉ đọc kết quả của một tác vụ trước đó:** 2xx, lỗi tạm thời, mã mời hợp lệ… đều do tác vụ ngay trước tạo ra.
- **Hỏi lại hết thời gian:** dùng timer ngắt gắn trên tác vụ "Chọn phương án" (BT), vì khi hết giờ người dùng không còn chọn trên màn hình nữa; luồng sau đó là đưa vào "Chờ xác nhận".
- **Tự gửi lại:** sự kiện timer trung gian (TM) sau cổng, quay về cổng hợp (GM) trước tác vụ gửi, nên mỗi lần gửi lại đều đi qua cùng tác vụ.
- **Thông điệp:** nét đứt, vòng tròn ở đầu gửi, mũi tên rỗng ở đầu nhận; không có thông điệp giữa hai phần tử của cùng một pool. Ở trang 1 và 3, thông điệp từ lane quản trị đi xuống pool khác cắt ngang lane Gateway của cùng pool, điều BPMN cho phép; các đường này được đặt ở cột trống để không đè lên phần tử nào.
- **Màu:** chỉ khác `fillColor`, `strokeColor`, `fontColor`… giữa hai bản; mọi kết thúc đều đỏ kể cả kết thúc thành công, theo quy ước trong skill.

## Giả định và điểm chưa chắc

- Số lượt và giãn cách gửi lại (5 lượt; 5 giây, 30 giây, 2 phút, 10 phút, 1 giờ) lấy theo bản dựng hiện tại; BRD BRL-04 là nơi chốt chính thức.
- Bước "Chờ xác nhận" sau hết thời gian chờ hiển thị là hành vi của bản dựng v1.0; trả lời bất đồng bộ đầy đủ là việc của bản sau.
- Trang 2 giả định link mời chỉ dùng một lần và có hạn; Gateway cấp khóa riêng cho từng thiết bị ghép bằng link (mã ngày 10/12/2026). Trang 3 chưa vẽ nhánh chuyển tiếp thất bại.
- Chưa có người đại diện doanh nghiệp rà soát quy trình thực tế; sơ đồ phản ánh tài liệu BA, chưa phải xác nhận của stakeholder.
- Gói và mã kích hoạt (BR-24, BR-25) chưa có trong bản dựng nên chưa vẽ quy trình riêng.

## Kiểm tra đã chạy

Môi trường: skill `bpmn-drawio` 1.0.0-rc.2; draw.io commit `17b367b91dbab91804f852645788d7ffb46dcb79` (viewer sha256 `15777571…2147d8`); Chrome 158; render ở chế độ `--text-mode plain`.

| Lớp | Kết quả |
| --- | --- |
| Cấu trúc BPMN (3 file thường, 5 trang) | `audit_drawio.py --strict-layout --require-supported`: 0 lỗi, 0 phần tử không hỗ trợ, 0 cảnh báo bố cục |
| Palette (3 file thường: monochrome; 3 file màu: bizagi-inspired) | 0 lỗi; bản màu so với bản thường bằng `--compare`: chỉ khác màu |
| Ảnh và bố cục | Đã đọc từng ảnh sau khi sửa: nhãn không đè lên đường, không có đường đi xuyên hình khác; các lỗi nhãn đè lên đường và đường thông điệp bị nghiêng phát hiện khi xem ảnh đã được sửa rồi chạy lại kiểm tra |
| Trang không phải BPMN (SRS 4 trang, use case) | Chỉ kiểm tra bằng ảnh; công cụ kiểm tra BPMN không áp dụng |

Hai sơ đồ thêm ngày 12/12/2026 (`BPMN_TO_BE_Bo_dinh_tuyen_AI`, `BPMN_TO_BE_DN_Ghep_noi`) được sinh bằng script Python riêng, theo đúng style của các file trên, và chỉ kiểm tra bằng ảnh (viewer draw.io + Chrome headless). Chưa chạy `audit_drawio.py` vì skill `bpmn-drawio` không có trên máy lúc vẽ.

Cùng ngày đã sửa 5 chỗ sơ đồ mâu thuẫn với phần chữ của tài liệu v3.1 (sửa trên cả bản thường và bản màu, ảnh trong `../images` đã xuất lại, kiểm tra bằng ảnh như trên):

1. Gateway có từ gói Cao cấp: SRS trang 1, 2, 4 và sơ đồ use case không còn ghi "gói Doanh nghiệp" / "doanh nghiệp tự host"; tác nhân quản trị đổi thành "Người vận hành / Quản trị viên Gateway".
2. "gói Cơ bản" đổi thành "gói Miễn phí" (SRS trang 1, ERD, chú thích màu).
3. `FRS_BPMN_Ghep_noi_QR`: thêm cổng "Kết nối?" có nhánh Hủy (FRS A2), cổng "Loại link?" tách QR có sẵn khóa (FR-05) và QR mã mời của Gateway (FR-33); phía Gateway gộp kết quả thành một thông điệp "token, khóa hoặc lỗi" nên nhánh từ chối không còn bị bỏ lửng.
4. `FRS_BPMN_Hoi_lai`: Hủy / đóng bảng đưa yêu cầu vào "Chờ xác nhận" (FRS A2, UC A1), không kết thúc ở "Đã hủy".
5. `BPMN_TO_BE_Doanh_nghiep` trang 3: thêm cổng "Mã sự kiện đã xử lý?"; đã xử lý thì Gateway trả lại kết quả cũ (2xx), không báo lỗi (FRS 3.9).

`UC_So_do_use_case.drawio` đã được vẽ lại theo nội dung v3.1 của tài liệu Use Case (danh sách UC, tác nhân, các quan hệ «include», «extend», phụ thuộc với Gateway). Ảnh v3.1 cũ không có file nguồn trong repo. Bản mới đổi UC-05 sang gói Miễn phí, nối với Người dùng, và không có đường nối cắt nhau.

Ngày 12/12/2026 cũng đã:
- Bỏ số trang "(1/3)", "(2/3)", "(3/3)" trong tiêu đề `BPMN_TO_BE_Doanh_nghiep`, vì BRD giờ chỉ dùng trang 3, và xuất lại 6 ảnh.
- Thay ảnh trong docx: BRD Hình 6.3 – 6.5, SRS Hình 2.1, 2.2, 4.1, FRS sơ đồ ghép nối QR và hỏi lại, Use Case Hình 3.1. Mỗi khung ảnh giữ chiều rộng cũ, chiều cao theo tỉ lệ ảnh mới. Riêng BRD Hình 6.4 đặt trên một trang ngang, số trang vẫn liên tục.

Các kiểm tra trên là bằng chứng về ký hiệu, màu và bố cục, không chứng minh nghiệp vụ đúng. Điểm cần người thật rà soát: các giả định ở mục trên.

## Vẽ lại hoặc sửa

Các file được sinh bằng script Python dùng `scripts/bpmn_builder.py` của skill (`.agents/skills/bpmn-drawio`); script nằm ngoài kho này. Sửa trực tiếp trong draw.io vẫn dùng được: mỗi hình giữ nguyên ID và loại BPMN. Nếu sửa bản thường, hãy sửa bản màu theo cùng cách hoặc sinh lại bằng `colorize_drawio.py` rồi chạy lại `audit_drawio.py`.

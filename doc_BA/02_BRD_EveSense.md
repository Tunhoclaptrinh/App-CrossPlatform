**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**BRD**

Tài liệu Yêu cầu Nghiệp vụ (Business Requirements Document) — EveSense (Gói Cơ bản, Cao cấp, Doanh nghiệp)

| Mã tài liệu | ES-AUTO-BRD-01 |
| --- | --- |
| Phiên bản | 2.1 |
| Ngày phát hành | 10/12/2026 |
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

EveSense là **nút hành động trên điện thoại** (Android trước, iOS sau). Người dùng kích hoạt một tác vụ, chụp ảnh, nói hoặc nhập nội dung. EveSense gửi nội dung đó tới quy trình người dùng đã kết nối (Make, n8n, Zapier, webhook riêng, hoặc Gateway của doanh nghiệp), theo dõi trạng thái, hiển thị phản hồi và hỏi lại khi quy trình cần người dùng quyết định.

Dữ liệu nghiệp vụ chính nằm ở hệ thống đích, không nằm trong EveSense [XN]. Mỗi kịch bản (ghi hóa đơn, ghi nhớ đồ, báo sự cố, thêm lịch…) là một mẫu tác vụ chạy trên cùng một ứng dụng.

Sản phẩm có 3 gói [ĐX]:

- **Cơ bản:** những gì cần để một tác vụ chạy tin cậy tới một đích.
- **Cao cấp:** cho nhu cầu nâng cao của người dùng cá nhân và người dựng quy trình.
- **Doanh nghiệp:** cho đội nhóm cần Gateway riêng, mã hóa đầu cuối và quản lý thiết bị.

Tài liệu này xác định yêu cầu nghiệp vụ làm căn cứ cho SRS, FRS, thiết kế và nghiệm thu.

Tài liệu tham chiếu: Business Case ES-AUTO-BC-01 v2.0.

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

Chi tiết ở Business Case mục 2.1. Tóm tắt:

- **Người dùng cá nhân và người dùng nâng cao** đã có nơi lưu thông tin (bảng tính, Notion, lịch, quy trình tự dựng). Đưa một thông tin mới vào đó phải mở đúng ứng dụng và nhập tay; công cụ tự động hóa trên điện thoại thì khó dùng.
- **Đội nhóm và doanh nghiệp** đã có hệ thống tiếp nhận và quy trình duyệt. Thông tin từ hiện trường vẫn đến qua chat hoặc cuộc gọi rồi được nhập lại; hỏi lại người gửi cũng qua chat; người gửi không biết thông tin đã được xử lý chưa.

## 2.2 Phát biểu vấn đề

| Phát biểu vấn đề | Người dùng cá nhân và nâng cao | Đội nhóm và doanh nghiệp |
| --- | --- | --- |
| **Vấn đề** | Đưa thông tin vào nơi mình đang dùng mất nhiều bước; không có nút kích hoạt nhanh nối thẳng vào quy trình | Thông tin hiện trường đi vòng qua chat và nhập lại; quy trình không hỏi lại được người gửi |
| **Ảnh hưởng đến** | Người ghi nhận, người tự dựng quy trình | Nhân viên làm việc ngoài văn phòng, người xử lý ở văn phòng, quản trị viên hệ thống |
| **Tác động** | Bỏ qua việc ghi nhận, dữ liệu rải rác | Chậm xử lý, nhập lại, thất lạc khi mất mạng, thông tin công việc đi qua ứng dụng chat cá nhân |
| **Giải pháp thành công sẽ** | Cho kích hoạt một mẫu tác vụ trong vài thao tác, gửi tới đúng quy trình, nhận phản hồi | Cắm vào quy trình sẵn có mà không đổi cách duyệt nội bộ; gửi an toàn qua Gateway riêng; quản lý được thiết bị |

# 3. Mục tiêu nghiệp vụ và chỉ số thành công

Dùng nguyên các mục tiêu BO-01 đến BO-06 của Business Case mục 3.1. Hiện trạng đo trong tuần đầu thí điểm; mục tiêu đo cuối thí điểm.

| Mã | Mục tiêu | Mục tiêu đề xuất |
| --- | --- | --- |
| BO-01 | Rút ngắn thời gian đưa thông tin vào quy trình | ≤ 10 giây từ lúc mở tác vụ đến lúc gửi (ảnh + ghi chú, có xem lại) |
| BO-02 | Không mất và không trùng dữ liệu | ≥ 99% lần gửi được đích xác nhận trong 24 giờ; 0 bản ghi trùng |
| BO-03 | Người gửi biết kết quả | ≥ 95% tác vụ có trạng thái cuối |
| BO-04 | Nối quy trình mới nhanh | Ghép nối bằng QR ≤ 2 phút; tạo tác vụ từ mẫu ≤ 3 phút |
| BO-05 | Gửi dữ liệu an toàn | 100% request có chữ ký; 100% khóa bí mật trong kho bảo mật; 0 khóa mặc định |
| BO-06 | Kiểm chứng nhu cầu với gói trả phí [CX] | ≥ 30% người thí điểm dùng tính năng Cao cấp hằng tuần; ≥ 1 nhóm muốn dùng tiếp |

# 4. Phạm vi dự án

## 4.1 Trong phạm vi

Cột "Gói" ghi gói thấp nhất có năng lực đó; gói cao hơn có đủ năng lực của gói thấp hơn. Phân bổ theo gói là đề xuất [ĐX].

| # | Năng lực | Mô tả | Gói |
| --- | --- | --- | --- |
| S1 | Mẫu tác vụ và tác vụ nhanh | Tạo tác vụ từ mẫu; đặt tên, biểu tượng, cách thu nhận và kết nối đích | Cơ bản |
| S2 | Thu nhận đa phương thức | Chụp ảnh (nén dưới 300 KB, kèm mã băm để đích kiểm tra), nói (chuyển thành chữ), nhập chữ | Cơ bản |
| S3 | Xem lại trước khi gửi | Hiển thị nội dung sắp gửi, cho sửa hoặc hủy | Cơ bản |
| S4 | Kết nối đích | Webhook tự cấu hình (Make, n8n, Zapier, URL riêng); kiểm tra kết nối; đèn trạng thái. Cơ bản: 1 kết nối; Cao cấp: nhiều kết nối, chọn theo tác vụ | Cơ bản |
| S5 | Ghép nối bằng mã QR | Quét mã chứa địa chỉ đích và khóa ký; hiển thị đích và dữ liệu sẽ gửi trước khi lưu | Cơ bản |
| S6 | Gửi tin cậy | Lưu bền trên máy trước khi gửi; hàng đợi khi mất mạng; tự gửi lại theo giãn cách tăng dần; mã sự kiện chống trùng | Cơ bản |
| S7 | Trạng thái và lịch sử | Trạng thái từng lần gửi; lịch sử hoạt động; gửi lại hoặc xóa mục đang chờ; lưu trên máy mà không gửi | Cơ bản |
| S8 | Bảo mật nền | Ký mọi request; khóa bí mật trong kho bảo mật của hệ điều hành; chặn HTTP trên Internet công cộng | Cơ bản |
| S9 | Kích hoạt nâng cao | Lắc máy, phím tắt mở thẳng một tác vụ | Cao cấp |
| S10 | Phản hồi và hỏi lại | Hiển thị phản hồi của quy trình; hỏi lại khi quy trình cần xác nhận hay lựa chọn; đọc phản hồi bằng giọng nói | Cao cấp |
| S11 | AI chạy trên máy | Gợi ý và phản hồi ngắn khi không có mạng; tải mô hình khi người dùng đồng ý; không gửi dữ liệu ra ngoài | Cao cấp |
| S12 | Sao lưu cấu hình | Xuất và nhập cấu hình (tác vụ, kết nối) dạng mã hóa bằng mật khẩu | Cao cấp |
| S13 | Gateway tự host | Nhận dữ liệu mã hóa AES-256-GCM, kiểm tra chữ ký, chống phát lại, chuyển tiếp vào quy trình nội bộ | Doanh nghiệp |
| S14 | Phát cấu hình cho đội | Quản trị viên tạo mã QR chứa kết nối và mẫu tác vụ để nhân viên quét | Doanh nghiệp |
| S15 | Quản lý thiết bị | Danh sách thiết bị đã ghép nối; thu hồi quyền ngay khi cần | Doanh nghiệp |
| S16 | Kích hoạt gói | Mở tính năng theo gói bằng mã kích hoạt; hết hạn không mất cấu hình và lịch sử | Tất cả |
| S17 | Soạn nhiều thành phần | Một màn hội thoại gom ảnh, tệp, giọng nói, chữ, vị trí và trường có cấu trúc; giữ bản nháp dở | Cơ bản |
| S18 | Chọn cách gửi | Hẹn giờ, chờ Wi-Fi, gửi nhiều nơi, che dãy số dài | Cơ bản |
| S19 | Hồ sơ minh chứng | Giữ bản minh chứng của lần ghi nhận để xem và chia sẻ lại | Cao cấp |

## 4.2 Ngoài phạm vi

- Sổ chi tiêu, kho ghi chú, gắn nhãn và tìm kiếm nội dung nghiệp vụ: thuộc hệ thống đích [XN].
- Thay thế ERP, phần mềm kho, kế toán hay quy trình duyệt nội bộ.
- Dịch vụ chạy quy trình tự động thay người dùng (hosted workflow) trong giai đoạn này.
- Thanh toán trong ứng dụng (App Store, Google Play Billing) trong giai đoạn này [ĐX].
- Thu nhận tự động chạy liên tục ở nền; mọi thu nhận do người dùng chủ động kích hoạt [XN].
- Phát hành iOS trước khi hoàn tất thí điểm trên Android [ĐX].

# 5. Các bên liên quan

| Bên liên quan | Vai trò | Mối quan tâm / Kỳ vọng | Mức ảnh hưởng |
| --- | --- | --- | --- |
| Chủ sản phẩm | Quyết định định hướng, phạm vi và ranh giới gói | Sản phẩm đúng định vị, kiểm chứng được nhu cầu | Cao |
| Nhóm dự án (3 thành viên) | BA/Quản lý dự án; Phát triển di động; Gateway/tích hợp | Yêu cầu rõ, phạm vi vừa sức, tiêu chí nghiệm thu đo được | Cao |
| Người dùng cá nhân | Dùng gói Cơ bản với mẫu tác vụ có sẵn | Dễ bắt đầu, ít thao tác, dữ liệu về đúng nơi mình dùng | Cao |
| Người dùng nâng cao / người dựng quy trình | Dùng gói Cao cấp; tự dựng quy trình trên Make, n8n, Zapier | Đầu vào chuẩn (chữ ký, mã sự kiện, hỏi lại), nhiều kết nối, kích hoạt nhanh | Cao |
| Nhân viên làm việc ngoài văn phòng | Người dùng hằng ngày trong gói Doanh nghiệp | Mở tác vụ nhanh, mất mạng vẫn ghi được, biết thông tin đã được nhận | Cao |
| Quản trị viên / IT doanh nghiệp | Cài Gateway, phát cấu hình, quản lý thiết bị | Cài đặt rõ ràng, không có khóa mặc định, thu hồi thiết bị được ngay | Trung bình |
| Nền tảng tự động hóa bên thứ ba | Nơi chạy quy trình đích | Request đúng định dạng, không gửi trùng | Thấp (bên ngoài) |

# 6. Quy trình nghiệp vụ

> Sơ đồ BPMN chỉnh sửa được (bản thường và bản màu) nằm ở thư mục `draw.io/`, ảnh xem nhanh ở `images/`; giải thích yêu cầu, kịch bản và kiểm tra ở [draw.io/README.md](draw.io/README.md).
> - 6.1 AS-IS: [BPMN_AS_IS.drawio](draw.io/BPMN_AS_IS.drawio) · [ảnh](images/BPMN_AS_IS.png)
> - 6.2 TO-BE cốt lõi: [BPMN_TO_BE_Cot_loi.drawio](draw.io/BPMN_TO_BE_Cot_loi.drawio) · [ảnh](images/BPMN_TO_BE_Cot_loi.png)
> - 6.3 TO-BE doanh nghiệp (3 trang): [BPMN_TO_BE_Doanh_nghiep.drawio](draw.io/BPMN_TO_BE_Doanh_nghiep.drawio) · ảnh [1](images/BPMN_TO_BE_Doanh_nghiep_1.png), [2](images/BPMN_TO_BE_Doanh_nghiep_2.png), [3](images/BPMN_TO_BE_Doanh_nghiep_3.png)
> - Các sơ đồ mermaid bên dưới là bản xem nhanh trong văn bản; bản BPMN đầy đủ (pool, lane, luồng thông điệp) là các file trên.

## 6.1 Quy trình hiện tại (AS-IS)

```mermaid
flowchart LR
    A["1. Phát sinh thông tin<br>(hóa đơn, sự cố, việc cần nhớ)"] --> B["2. Mở ứng dụng chat<br>hoặc biểu mẫu chung"]
    B --> C["3. Gõ mô tả, đính kèm ảnh, gửi"]
    C --> D["4. Người xử lý đọc lại<br>và nhập vào hệ thống"]
    D --> E{"5. Thiếu thông tin?"}
    E -- "Có" --> F["6. Hỏi lại qua chat / điện thoại"]
    F --> D
    E -- "Không" --> G["7. Lưu vào hệ thống đích"]
    G -.-> H["Người gửi không biết kết quả"]

    classDef redBox fill:#fee2e2,stroke:#ef4444,stroke-width:2px,color:#991b1b;
    class B,D,F,H redBox;
```

*Hình 1 – AS-IS: thông tin đi vòng qua chat/biểu mẫu và được nhập lại (ô đỏ: điểm nghẽn)*

## 6.2 Quy trình đề xuất – luồng cốt lõi của nút hành động (TO-BE)

```mermaid
flowchart LR
    A["1. Phát sinh thông tin"] --> B["2. Kích hoạt tác vụ<br>(chạm / lắc / phím tắt)"]
    B --> C["3. Thu nhận theo mẫu<br>(ảnh / giọng nói / chữ)"]
    C --> D["4. Xem lại, sửa nếu cần"]
    D --> E["5. Lưu bền trên máy<br>kèm mã sự kiện"]
    E --> F{"6. Gửi được?"}
    F -- "Được" --> G["7. Gửi có chữ ký<br>tới kết nối đích"]
    F -- "Mất mạng / lỗi tạm thời" --> H["Hàng đợi, tự gửi lại<br>cùng mã sự kiện"]
    H --> G
    G --> I["8. Quy trình của người dùng<br>xử lý, ghi vào hệ thống đích"]
    I --> J{"9. Cần người dùng<br>quyết định?"}
    J -- "Có" --> K["10. EveSense hỏi lại,<br>người dùng chọn"]
    K --> I
    J -- "Không" --> L["11. Hiển thị trạng thái<br>và phản hồi"]

    classDef app fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef wf fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d;
    class B,C,D,E,G,H,K,L app;
    class I wf;
```

*Hình 2 – TO-BE: ô xanh dương do EveSense đảm nhiệm, ô xanh lá do quy trình của người dùng đảm nhiệm*

**Ranh giới trách nhiệm [XN]:**

| Thành phần | Chịu trách nhiệm | Không hứa |
| --- | --- | --- |
| EveSense | Cấu hình tác vụ; thu nhận theo quyền được cấp; lưu bền tác vụ đã chấp nhận; gửi có chữ ký; hiển thị trạng thái và phản hồi; nhận quyết định của người dùng | Kết quả AI luôn đúng; quy trình đích luôn chạy |
| Mẫu tác vụ / mẫu quy trình | Định dạng dữ liệu; hướng dẫn kết nối; cách xử lý lỗi của một kịch bản | Chỉ nhập một mẫu là đã có tài khoản và dịch vụ |
| Quy trình đích | Kiểm tra request; xử lý; chống trùng theo mã sự kiện; hỏi lại nếu cần; trả kết quả | Trả mã thành công nghĩa là mọi hệ thống phía sau đã ghi xong |
| Hệ thống đích | Lưu và cung cấp bản ghi nghiệp vụ chính | Xóa lịch sử trên app sẽ xóa bản ghi ở đích |

## 6.3 Quy trình đề xuất – triển khai cho doanh nghiệp (TO-BE Doanh nghiệp)

Doanh nghiệp giữ nguyên quy trình duyệt nội bộ. EveSense chỉ thay bước "đưa thông tin vào".

```mermaid
flowchart LR
    A["1. Quản trị viên chọn<br>quy trình nội bộ sẵn có"] --> B["2. (Tùy chọn) Cài Gateway<br>tự host"]
    B --> C["3. Tạo mẫu tác vụ<br>và kết nối"]
    C --> D["4. Phát mã QR<br>cho nhân viên"]
    D --> E["5. Nhân viên quét QR,<br>xem đích, xác nhận"]
    E --> F["6. Nhân viên dùng tác vụ<br>theo luồng 6.2"]
    F --> G["7. Quy trình nội bộ xử lý<br>như hiện tại"]
    A -.-> H["Quản trị viên theo dõi<br>và thu hồi thiết bị khi cần"]
    H -.-> F

    classDef admin fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;
    classDef app fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef wf fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d;
    class A,B,C,D,H admin;
    class E,F app;
    class G wf;
```

*Hình 3 – TO-BE Doanh nghiệp: cắm vào quy trình sẵn có*

## 6.4 Ví dụ mẫu tác vụ

Các ví dụ dưới đây minh họa cách một kịch bản trở thành mẫu tác vụ. Nội dung xử lý (phân loại, ghi sổ, duyệt) do quy trình đích quyết định, không phải yêu cầu của EveSense.

| Mẫu tác vụ | Thu nhận | Đích ví dụ | Phản hồi có thể có |
| --- | --- | --- | --- |
| Hóa đơn / chi tiêu | Ảnh hóa đơn + ghi chú | Bảng tính chi tiêu, phần mềm kế toán | Đã ghi; hỏi lại danh mục chi |
| Ghi nhớ đồ | Ảnh + nơi cất | Notion, bảng tính | Đã lưu, kèm liên kết |
| Báo sự cố hiện trường | Ảnh + mô tả bằng giọng nói | Hệ thống phiếu việc nội bộ qua Gateway | Đã tạo phiếu; hỏi lại mức độ ưu tiên |
| Thêm lịch | Chữ hoặc giọng nói | Lịch của người dùng | Hỏi lại xác nhận ngày giờ |

# 7. Yêu cầu nghiệp vụ

Mức ưu tiên MoSCoW: M – bắt buộc cho bản phát hành của gói đó, S – nên có, C – có thể có. Cột "Gói" ghi gói thấp nhất áp dụng.

| Mã | Yêu cầu nghiệp vụ | Mục tiêu liên quan | Gói | Ưu tiên |
| --- | --- | --- | --- | --- |
| **Nhóm 1 – Thiết lập tác vụ và kết nối** | | | | |
| BR-01 | Người dùng phải tạo được tác vụ từ mẫu có sẵn và tùy chỉnh tên, biểu tượng, cách thu nhận, kết nối đích. | BO-04 | Cơ bản | M |
| BR-02 | Người dùng phải thêm được kết nối webhook, kiểm tra kết nối và thấy trạng thái kết nối. | BO-03, BO-04 | Cơ bản | M |
| BR-03 | Người dùng phải ghép nối được kết nối bằng mã QR; ứng dụng phải hiển thị đích và dữ liệu sẽ gửi trước khi lưu. | BO-04, BO-05 | Cơ bản | M |
| BR-04 | Người dùng nên dùng được nhiều kết nối và chọn kết nối riêng cho từng tác vụ. | BO-04 | Cao cấp | S |
| **Nhóm 2 – Kích hoạt và thu nhận** | | | | |
| BR-05 | Ứng dụng phải thu nhận được ảnh, giọng nói (chuyển thành chữ) và chữ theo cấu hình của tác vụ. | BO-01 | Cơ bản | M |
| BR-06 | Ứng dụng phải cho người dùng xem lại, sửa hoặc hủy nội dung trước khi gửi. | BO-01, BO-02 | Cơ bản | M |
| BR-07 | Người dùng phải mở được một tác vụ từ màn hình chính với tối đa 2 lần chạm. | BO-01 | Cơ bản | M |
| BR-08 | Người dùng nên kích hoạt được tác vụ bằng lắc máy hoặc phím tắt. | BO-01 | Cao cấp | S |
| BR-26 | Người dùng nên soạn được một bản ghi gồm nhiều thành phần (ảnh, tệp, giọng nói, chữ, vị trí) và giữ được bản nháp dở. | BO-01 | Cơ bản | S |
| **Nhóm 3 – Gửi và theo dõi** | | | | |
| BR-09 | Ứng dụng phải lưu bền nội dung đã xác nhận trước khi gửi, không làm mất nội dung khi mất mạng hoặc khi ứng dụng bị đóng. | BO-02 | Cơ bản | M |
| BR-10 | Ứng dụng phải tự gửi lại khi lỗi tạm thời và không tạo bản ghi trùng ở đích. | BO-02 | Cơ bản | M |
| BR-11 | Ứng dụng phải hiển thị trạng thái từng lần gửi và lịch sử hoạt động; cho gửi lại hoặc xóa mục đang chờ. | BO-03 | Cơ bản | M |
| BR-12 | Ứng dụng nên cho lưu nội dung trên máy mà không gửi. | BO-02 | Cơ bản | S |
| BR-27 | Người dùng nên chọn được cách gửi (ngay, hẹn giờ, khi có Wi-Fi, nhiều nơi) và che được thông tin nhạy cảm trước khi gửi. | BO-02, BO-05 | Cơ bản | S |
| BR-28 | Người dùng có thể giữ hồ sơ minh chứng của một lần ghi nhận. Hồ sơ không thay dữ liệu ở hệ thống đích (BRL-01). | BO-03 | Cao cấp | C |
| **Nhóm 4 – Phản hồi và hỏi lại** | | | | |
| BR-13 | Ứng dụng phải hiển thị phản hồi mà quy trình đích trả về. | BO-03 | Cơ bản | M |
| BR-14 | Ứng dụng nên hỏi lại người dùng khi quy trình yêu cầu xác nhận hoặc lựa chọn, rồi gửi quyết định về quy trình. | BO-03 | Cao cấp | S |
| BR-15 | Ứng dụng có thể đọc phản hồi bằng giọng nói. | BO-03 | Cao cấp | C |
| BR-16 | Ứng dụng có thể dùng AI chạy trên máy để gợi ý và phản hồi ngắn khi không có mạng. | BO-01 | Cao cấp | C |
| **Nhóm 5 – Bảo mật** | | | | |
| BR-17 | Mọi request ứng dụng gửi đi phải có chữ ký để đích xác thực nguồn và phát hiện sửa đổi. | BO-05 | Cơ bản | M |
| BR-18 | Khóa bí mật của kết nối phải lưu trong kho bảo mật của hệ điều hành, không lưu dạng văn bản thường. | BO-05 | Cơ bản | M |
| BR-19 | Ứng dụng phải chặn kết nối HTTP tới địa chỉ Internet công cộng và yêu cầu xác nhận với HTTP trong mạng nội bộ. | BO-05 | Cơ bản | M |
| BR-20 | Người dùng nên xuất và nhập được cấu hình dạng mã hóa bằng mật khẩu. | BO-05 | Cao cấp | S |
| **Nhóm 6 – Doanh nghiệp** | | | | |
| BR-21 | Gateway phải giải mã dữ liệu mã hóa đầu cuối, kiểm tra chữ ký, từ chối request quá hạn hoặc phát lại, và chuyển tiếp vào quy trình nội bộ. | BO-02, BO-05 | Doanh nghiệp | M |
| BR-22 | Quản trị viên phải xem được danh sách thiết bị và thu hồi quyền của một thiết bị. | BO-05 | Doanh nghiệp | M |
| BR-23 | Quản trị viên nên phát được kết nối và mẫu tác vụ cho nhiều nhân viên bằng mã QR. | BO-04 | Doanh nghiệp | S |
| **Nhóm 7 – Gói** | | | | |
| BR-24 | Ứng dụng phải mở hoặc khóa tính năng theo gói đang dùng; khi gói hết hạn không được mất cấu hình hay lịch sử. | BO-06 | Tất cả | M |
| BR-25 | Người dùng nên kích hoạt được gói bằng mã kích hoạt. | BO-06 | Tất cả | S |

# 8. Quy tắc nghiệp vụ

| Mã | Quy tắc | Áp dụng cho |
| --- | --- | --- |
| BRL-01 | EveSense không là nơi lưu dữ liệu nghiệp vụ chính. Xóa lịch sử trên ứng dụng không xóa bản ghi ở đích, và ngược lại. | BR-11 |
| BRL-02 | Mỗi lần ghi nhận có một mã sự kiện duy nhất. Gửi lại luôn dùng cùng mã; quy trình đích dùng mã này để chống trùng. | BR-09, BR-10 |
| BRL-03 | Chỉ báo "đã lưu trên máy" sau khi ghi bền thành công; "đã tiếp nhận" khi đích trả mã thành công; "hoàn tất" khi quy trình xác nhận đúng mã sự kiện. | BR-11, BR-13 |
| BRL-04 | Chỉ tự gửi lại với lỗi mạng, hết thời gian chờ, quá tải (429) hoặc lỗi máy chủ (5xx); tối đa 5 lần, giãn cách tăng dần, tôn trọng thời gian chờ do đích yêu cầu. Lỗi khác chờ người dùng xử lý. | BR-10 |
| BRL-05 | Ảnh được nén dưới 300 KB trước khi gửi, kèm mã băm SHA-256 để đích kiểm tra toàn vẹn. | BR-05 |
| BRL-06 | Chữ ký tính trên thời điểm gửi và đúng nội dung gửi đi. Gateway từ chối request lệch thời gian quá 5 phút hoặc dùng lại nonce; mã sự kiện đã chuyển tiếp thành công thì không chuyển tiếp lần nữa. | BR-17, BR-21 |
| BRL-07 | Yêu cầu hỏi lại chỉ hợp lệ khi đúng định dạng, có thời hạn, và địa chỉ gửi quyết định cùng máy chủ với kết nối. Ứng dụng không tự chọn thay người dùng; quá hạn thì bỏ yêu cầu. | BR-14 |
| BRL-08 | Mã QR ghép nối có thể có hạn dùng. Ứng dụng chỉ lưu kết nối sau khi người dùng xem đích và xác nhận. | BR-03, BR-23 |
| BRL-09 | Khi gói hết hạn, tính năng của gói đó bị khóa nhưng cấu hình và lịch sử giữ nguyên; tác vụ dùng tính năng bị khóa vẫn mở được bằng cách cơ bản (chạm). | BR-24 |
| BRL-10 | Khi một thiết bị bị thu hồi, Gateway từ chối mọi request từ thiết bị đó ngay lập tức. | BR-22 |
| BRL-11 | Kết quả AI chỉ là gợi ý; người dùng luôn được xem lại trước khi gửi. Dữ liệu không được gửi tới dịch vụ AI bên ngoài nếu người dùng chưa bật. | BR-16 |

# 9. Yêu cầu phi chức năng cấp cao

| Mã | Loại | Yêu cầu |
| --- | --- | --- |
| NBR-01 | Hiệu năng | Mở một tác vụ dưới 1 giây trên máy Android tầm trung; mỗi lần gửi có thời gian chờ tối đa 10 giây trước khi chuyển sang hàng đợi. |
| NBR-02 | Tin cậy | Không mất tác vụ đã được người dùng xác nhận gửi, kể cả khi mất mạng hay ứng dụng bị đóng; khôi phục hàng đợi khi mở lại. |
| NBR-03 | Bảo mật | Ký HMAC-SHA256 mọi request; mã hóa AES-256-GCM giữa ứng dụng và Gateway; khóa bí mật trong kho bảo mật của hệ điều hành; tuân thủ Nghị định 13/2023/NĐ-CP. |
| NBR-04 | Dễ sử dụng | Người dùng mới tạo được tác vụ đầu tiên từ mẫu trong 3 phút; thao tác được bằng một tay; tiếng Việt và tiếng Anh; giao diện sáng và tối. |
| NBR-05 | Tương thích | Android 10 trở lên trong giai đoạn này; iOS sau thí điểm. |
| NBR-06 | Tài nguyên | AI trên máy là tùy chọn, chỉ tải mô hình khi người dùng đồng ý và máy đủ cấu hình. |

# 10. Giả định, ràng buộc, phụ thuộc và rủi ro

## 10.1 Giả định

Người dùng có điện thoại Android 10 trở lên với camera và micro hoạt động. Người dùng có, hoặc dùng mẫu quy trình nhóm cung cấp để có, ít nhất một nơi nhận dữ liệu [CX]. Doanh nghiệp dùng gói Doanh nghiệp có người phụ trách cài và vận hành Gateway [CX].

## 10.2 Ràng buộc

Nhóm 3 người trong khoảng 16 tuần (Business Case mục 6, 8). Không dùng dịch vụ AI tính phí theo lượt. Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.

## 10.3 Phụ thuộc

Nền tảng tự động hóa bên thứ ba (Make, n8n, Zapier) hoặc webhook riêng của người dùng. Trình quét mã QR của Google Play Services. Nhận dạng giọng nói và đọc văn bản của hệ điều hành. Mô hình AI mã nguồn mở chạy trên máy.

## 10.4 Rủi ro

Danh sách đầy đủ ở Business Case mục 7. Các rủi ro ảnh hưởng trực tiếp tới yêu cầu:

| Rủi ro | Biện pháp |
| --- | --- |
| Người dùng chưa có quy trình đích | Mẫu quy trình có sẵn cho tác vụ phổ biến; lưu trên máy khi chưa kết nối (BR-12) |
| Dịch vụ bên ngoài lỗi hoặc chậm | Kiểm tra kết nối, hàng đợi, tự gửi lại không trùng (BR-02, BR-10) |
| Hệ điều hành hạn chế chạy nền | Gửi lại khi mở ứng dụng; hiển thị rõ mục đang chờ (BR-11) |
| Nhu cầu trả phí chưa đủ | Thí điểm và đo BO-06 trước khi đầu tư thanh toán trong ứng dụng |
| Kết nối tạo tay bằng token quản trị dùng khóa gốc của Gateway | Chỉ giao cho quản trị viên; nhân viên ghép nối bằng link/QR để nhận khóa riêng (BR-22, BR-23) |

# 11. Thuật ngữ

| Thuật ngữ | Giải thích |
| --- | --- |
| Nút hành động (Action Node) | Điểm trên điện thoại để kích hoạt một việc, thu nhận nội dung, gửi tới quy trình và nhận lại kết quả |
| Mẫu tác vụ (Template) | Cấu hình sẵn cho một kịch bản: cần thu nhận gì, gửi đi đâu, phản hồi thế nào |
| Tác vụ nhanh | Một tác vụ người dùng tạo từ mẫu và đặt trên màn hình chính |
| Kết nối | Địa chỉ đích (webhook hoặc Gateway) kèm khóa ký và cách xác thực |
| Quy trình đích (Workflow) | Quy trình tự động hóa của người dùng hoặc doanh nghiệp, nhận dữ liệu và xử lý |
| Hệ thống đích | Nơi lưu bản ghi nghiệp vụ chính (bảng tính, Notion, lịch, phần mềm nội bộ) |
| Hỏi lại (Human-in-the-loop) | Quy trình yêu cầu người dùng xác nhận hoặc chọn trước khi tiếp tục |
| Mã sự kiện (event_id) | Mã duy nhất của một lần ghi nhận, dùng để chống trùng khi gửi lại |
| Hàng đợi (Outbox) | Nơi lưu bền các lần gửi chưa được đích xác nhận, để tự gửi lại |
| Gateway | Phần mềm doanh nghiệp tự cài, nhận dữ liệu mã hóa từ thiết bị và chuyển vào quy trình nội bộ |
| HMAC-SHA256 | Chữ ký gắn vào request để đích xác thực nguồn và phát hiện sửa đổi |
| AES-256-GCM | Chuẩn mã hóa dùng giữa ứng dụng và Gateway, vừa giữ bí mật vừa phát hiện sửa đổi |
| Kho bảo mật của hệ điều hành (Keystore) | Vùng lưu khóa do Android quản lý, ứng dụng khác không đọc được |
| MoSCoW | Cách xếp ưu tiên: Must, Should, Could |
| KPI | Chỉ số đo lường hiệu quả |

**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**USE CASE & USER STORY**

Đặc tả Use Case và Danh sách User Story — EveSense (Gói Cơ bản, Cao cấp, Doanh nghiệp)

| Mã tài liệu | ES-AUTO-UC-01 |
| --- | --- |
| Phiên bản | 2.2 |
| Ngày phát hành | 11/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 16/11/2026 | BA | Xác định tác nhân, danh sách use case và khung backlog |
| 1.0 | 20/11/2026 | BA | Đặc tả use case chi tiết, user story và kế hoạch sprint |
| 1.1 | 20/11/2026 | BA | Tách 2 gói Cá nhân và Doanh nghiệp |
| 2.0 | 01/12/2026 | BA | Viết lại theo BRD/SRS/FRS v2.0: 14 use case xoay quanh nút hành động, 31 user story trong 7 epic, gắn gói và hiện trạng bản dựng. Kế hoạch sprint theo lộ trình Business Case v2.0 và nhóm 3 người, chỉ còn phần chưa làm cùng việc chuẩn bị thí điểm. |
| 2.1 | 10/12/2026 | BA | UC-04 bổ sung luồng thay thế cho màn trò chuyện và cách gửi; thêm US-32 – US-36 (EP-02), tổng 36 story. Story point của phần mới là ước lượng đề xuất. Cập nhật UC-11, UC-12 theo mã gia cố Gateway ngày 10/12/2026. |
| 2.2 | 11/12/2026 | BA | Chuẩn hóa theo mẫu TechCoffee: thêm yêu cầu đặc biệt cho UC-03, UC-06, UC-08, UC-11, UC-12; ghi rõ UC-13 chưa có trong bản dựng và nơi đặt mã Gateway; nêu nguyên tắc INVEST cho backlog; thêm cột user story vào kế hoạch phát hành; thêm Định nghĩa hoàn thành (DoD). |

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

Tài liệu mô tả yêu cầu của EveSense dưới hai góc nhìn:

- **Use case:** tương tác giữa tác nhân và hệ thống theo từng kịch bản (luồng chính, thay thế, ngoại lệ); làm cơ sở thiết kế màn hình và ca kiểm thử.
- **User story:** nhu cầu dạng *"Là [ai], tôi muốn [gì] để [lợi ích gì]"* kèm tiêu chí chấp nhận; là Product Backlog của nhóm.

Use case và user story truy vết về BR (BRD ES-AUTO-BRD-01 v2.0) và FR (SRS ES-AUTO-SRS-01 v2.0, FRS ES-AUTO-FRS-01 v2.0). Các use case mô tả hành vi của EveSense; việc xử lý nghiệp vụ (ghi sổ, phân loại, duyệt) thuộc quy trình đích và không được đặc tả ở đây.

# 2. Tác nhân

| Tác nhân | Loại | Vai trò | Gói |
| --- | --- | --- | --- |
| Người dùng | Chính, con người | Tạo tác vụ, ghi nhận, gửi, theo dõi. Gồm người dùng cá nhân, người dùng nâng cao và nhân viên của doanh nghiệp | Mọi gói |
| Người dùng Cao cấp | Chính, con người (kế thừa Người dùng) | Dùng thêm lắc máy, phím tắt, hỏi lại, đọc phản hồi, AI trên máy, sao lưu mã hóa | Cao cấp, Doanh nghiệp |
| Quản trị viên doanh nghiệp | Chính, con người | Cài Gateway, phát cấu hình, quản lý thiết bị | Doanh nghiệp |
| Quy trình đích | Phụ, hệ thống ngoài | Make, n8n, Zapier, webhook riêng hoặc quy trình nội bộ sau Gateway; nhận dữ liệu, trả phản hồi, gửi yêu cầu hỏi lại | Mọi gói |
| EveSense Gateway | Phụ, hệ thống của doanh nghiệp | Nhận phong bì mã hóa, kiểm tra, chuyển tiếp | Doanh nghiệp |
| Dịch vụ hệ điều hành | Phụ, hệ thống ngoài | Nhận dạng giọng nói, đọc văn bản, quét QR, Keystore | Mọi gói |
| Bộ hẹn giờ của ứng dụng | Phụ, thời gian | Kích hoạt tự gửi lại khi đến giờ | Mọi gói |

# 3. Sơ đồ use case tổng quát

> Bản draw.io chỉnh sửa được: [UC_So_do_use_case.drawio](draw.io/UC_So_do_use_case.drawio) · [ảnh](images/UC_Tong_quat.png).

```mermaid
flowchart LR
    U(["👤 Người dùng"])
    P(["👤 Người dùng Cao cấp"])
    A(["👤 Quản trị viên<br>doanh nghiệp"])
    W[["Quy trình đích"]]
    G[["EveSense Gateway"]]

    subgraph SYS["Ứng dụng EveSense"]
        UC01(["UC-01 Tạo tác vụ từ mẫu"])
        UC02(["UC-02 Thêm và kiểm tra kết nối"])
        UC03(["UC-03 Ghép nối bằng mã QR"])
        UC04(["UC-04 Ghi nhận và gửi"])
        UC06(["UC-06 Tự gửi lại"])
        UC07(["UC-07 Xem mục chờ và lịch sử"])
        UC14(["UC-14 Lưu trên máy, gửi sau"])
        UC13(["UC-13 Kích hoạt gói<br>(chưa làm)"])
        UC05(["UC-05 Kích hoạt bằng lắc máy / phím tắt"])
        UC08(["UC-08 Trả lời yêu cầu hỏi lại"])
        UC09(["UC-09 Nghe phản hồi, dùng AI trên máy"])
        UC10(["UC-10 Sao lưu và khôi phục cấu hình"])
    end

    subgraph GWS["Gateway"]
        UC11(["UC-11 Tiếp nhận và chuyển tiếp"])
        UC12(["UC-12 Quản trị thiết bị, phát cấu hình"])
    end

    U --- UC01 & UC02 & UC03 & UC04 & UC07 & UC14 & UC13
    P --- UC05 & UC08 & UC09 & UC10
    P -. "kế thừa" .-> U
    A --- UC12
    UC04 -. "«include»" .-> UC06
    UC05 -. "«extend»" .-> UC04
    UC04 --- W
    UC08 --- W
    UC04 --- G
    G --- UC11
    UC11 --- W
    UC12 -. "tạo mã cho" .-> UC03

    classDef actor fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef ext fill:#f1f5f9,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef uc fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#1e3a8a;
    classDef pro fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f;
    classDef ent fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d;
    class U,P,A actor;
    class W,G ext;
    class UC01,UC02,UC03,UC04,UC06,UC07,UC13,UC14 uc;
    class UC05,UC08,UC09,UC10 pro;
    class UC11,UC12 ent;
```

*Hình 1 – Sơ đồ use case tổng quát (xanh dương: gói Cơ bản; vàng: Cao cấp; xanh lá: Doanh nghiệp). UC-13 thuộc phạm vi nhưng chưa có trong bản dựng.*

# 4. Danh sách use case

| Mã | Tên use case | Tác nhân chính | Mục tiêu | FR | Gói | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| UC-01 | Tạo tác vụ từ mẫu | Người dùng | Có tác vụ nhanh trên màn hình chính | FR-01, FR-02, FR-07 | Cơ bản | Cao |
| UC-02 | Thêm và kiểm tra kết nối | Người dùng | Có đích gửi hoạt động, bí mật an toàn | FR-03, FR-04, FR-06, FR-25, FR-26 | Cơ bản | Cao |
| UC-03 | Ghép nối bằng mã QR | Người dùng | Thêm kết nối không phải gõ URL, khóa | FR-05 | Cơ bản | Cao |
| UC-04 | Ghi nhận và gửi | Người dùng | Đưa thông tin vào quy trình, nhận phản hồi | FR-07 – FR-11, FR-14, FR-15, FR-20, FR-24, FR-36 – FR-42 | Cơ bản | Cao |
| UC-05 | Kích hoạt bằng lắc máy / phím tắt | Người dùng Cao cấp | Mở tác vụ khi bận tay | FR-12, FR-13, FR-43 | Cao cấp | Vừa |
| UC-06 | Tự gửi lại | Bộ hẹn giờ của ứng dụng | Không mất, không trùng khi lỗi tạm thời | FR-14 – FR-16 | Cơ bản | Cao |
| UC-07 | Xem mục chờ và lịch sử | Người dùng | Biết lần gửi đã tới đâu; gửi lại, xóa | FR-17, FR-18 | Cơ bản | Cao |
| UC-08 | Trả lời yêu cầu hỏi lại | Người dùng Cao cấp | Quyết định ngay trên điện thoại | FR-21 | Cao cấp | Vừa |
| UC-09 | Nghe phản hồi, dùng AI trên máy | Người dùng Cao cấp | Nhận phản hồi không cần nhìn; gợi ý khi không có mạng | FR-22, FR-23 | Cao cấp | Thấp |
| UC-10 | Sao lưu và khôi phục cấu hình | Người dùng Cao cấp | Chuyển máy không phải cấu hình lại | FR-27 | Cao cấp | Vừa |
| UC-11 | Gateway tiếp nhận và chuyển tiếp | EveSense Gateway | Chỉ request hợp lệ vào quy trình nội bộ | FR-28 – FR-31 | Doanh nghiệp | Cao |
| UC-12 | Quản trị thiết bị, phát cấu hình | Quản trị viên doanh nghiệp | Kiểm soát thiết bị; triển khai nhanh cho đội | FR-32, FR-33 | Doanh nghiệp | Cao |
| UC-13 | Kích hoạt gói | Người dùng | Mở tính năng theo gói | FR-34, FR-35 | Tất cả | Vừa |
| UC-14 | Lưu trên máy, gửi sau | Người dùng | Ghi nhận khi chưa có hoặc chưa muốn gửi tới đích | FR-19 | Cơ bản | Vừa |

Ghi chú hiện trạng: UC-01 – UC-10 và UC-14 nằm trong ứng dụng EveSense (repo App-CrossPlatform). UC-11, UC-12 nằm ở repo EveSense-Gateway riêng. UC-13 chưa được làm (US-27, US-28 ở trạng thái Chưa) và được xếp vào Sprint 3 – 4.

# 5. Đặc tả use case chi tiết

---

## 5.1 UC-03: Ghép nối bằng mã QR

| Tác nhân chính | Người dùng |
| --- | --- |
| Tác nhân phụ | Dịch vụ hệ điều hành (quét QR, Keystore); Quy trình đích (nhận ping) |
| Mô tả | Người dùng quét mã QR do người dựng quy trình hoặc quản trị viên tạo để thêm kết nối. |
| Mức ưu tiên / Tần suất | Cao / Khi thêm đích mới |
| Truy vết | BR-03; FR-05; US-05 |
| Tiền điều kiện | Thiết bị có trình quét QR, hoặc người dùng có liên kết `evesense://pair`. |
| Kích hoạt | Bấm "Quét QR" trong Cài đặt → Kết nối, hoặc mở liên kết ghép nối. |
| Hậu điều kiện thành công | Kết nối được lưu, khóa ký nằm trong Keystore, ping có chữ ký đã gửi. |
| Hậu điều kiện thất bại | Không có gì được lưu. |
| Quan hệ | Quản trị viên tạo mã ở UC-12. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm "Quét QR" | Mở trình quét |
| 2 | Quét mã | Giải mã liên kết; kiểm tra phiên bản, hạn dùng, URL, độ dài khóa |
| 3 | – | Hiển thị bảng ghép nối: tên, máy chủ đích, dữ liệu sẽ gửi |
| 4 | Bấm "Kết nối" | Cất khóa vào Keystore, lưu kết nối, gửi ping có chữ ký |
| 5 | – | Hiển thị "Đã kết nối và gửi thử thành công." |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 1 | Mở bằng liên kết: ứng dụng nhận liên kết và đi tiếp từ bước 2. |
| A2 | 3 | Đích là HTTP nội bộ: bảng hiển thị cảnh báo; nút đổi thành "Kết nối (HTTP nội bộ)". |
| A3 | 4 | Người dùng bấm Hủy: không lưu gì. |
| E1 | 2 | Mã sai, hết hạn, URL công cộng không HTTPS, khóa ngắn: hiển thị lỗi tương ứng (FRS mục 3.3), không lưu gì. |
| E2 | 4 | Ping lỗi: kết nối vẫn được lưu, hiển thị lỗi; đèn trạng thái đỏ. |

Yêu cầu đặc biệt: từ lúc quét tới khi kết nối được lưu và ping đã gửi không quá 2 phút (US-05); khóa ký không bao giờ hiển thị trên màn hình hay lưu ngoài Keystore (FR-25).

---

## 5.2 UC-04: Ghi nhận và gửi

| Tác nhân chính | Người dùng |
| --- | --- |
| Tác nhân phụ | Quy trình đích hoặc EveSense Gateway; dịch vụ hệ điều hành (nhận dạng giọng nói) |
| Mô tả | Người dùng mở một tác vụ, chụp/nói/viết, xem lại và gửi; ứng dụng gửi có chữ ký, hiển thị kết quả. |
| Mức ưu tiên / Tần suất | Cao / Nhiều lần mỗi ngày |
| Truy vết | BR-05, BR-06, BR-07, BR-09, BR-13, BR-17, BR-26 – BR-28; FR-07 – FR-11, FR-14, FR-15, FR-20, FR-24, FR-36 – FR-42; US-06 – US-10, US-12, US-15, US-32 – US-36 |
| Tiền điều kiện | Có tác vụ (UC-01) và kết nối (UC-02/UC-03), hoặc chọn lưu trên máy (UC-14). |
| Kích hoạt | Chạm một tác vụ hoặc nút Ghi âm / Chụp ảnh / Viết lời nhắn. |
| Hậu điều kiện thành công | Đích trả 2xx; lần gửi có trong lịch sử với trạng thái Đã tiếp nhận hoặc Hoàn tất. |
| Hậu điều kiện thất bại | Lần gửi nằm trong hàng đợi (Chờ gửi lại hoặc Lỗi cần xử lý); không mất nội dung. |
| Quan hệ | «include» UC-06; được «extend» bởi UC-05; có thể dẫn tới UC-08. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Chạm tác vụ | Mở bảng thu nhận, hiển thị đích gửi |
| 2 | Chụp ảnh, nói hoặc viết | Nén ảnh dưới 300 KB, tính SHA-256; chuyển giọng nói thành chữ |
| 3 | Xem lại, sửa nếu cần, bấm "Xác nhận gửi" | Ghi lần gửi vào hàng đợi với mã sự kiện |
| 4 | – | Ký và gửi tới kết nối (bọc phong bì mã hóa nếu là Gateway) |
| 5 | – | Đích trả 2xx: xóa khỏi hàng đợi, ghi lịch sử, hiển thị phản hồi và trạng thái |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 3 | Tác vụ tắt xem lại: gửi ngay sau bước 2. |
| A2 | 5 | Phản hồi là yêu cầu hỏi lại hợp lệ: chuyển sang UC-08. |
| A3 | 5 | Lỗi tạm thời: hiển thị "Máy chủ {provider} trả về HTTP {status}. Đã giữ trong hàng đợi và sẽ tự gửi lại."; UC-06 tiếp quản. |
| A4 | 2 | Người dùng dùng nút `+`, lệnh `/` hoặc rảnh tay để thêm tệp, vị trí, chữ quét từ ảnh, hoặc chọn mẫu. |
| A5 | 3 | Mở "Cách gửi": hẹn giờ hoặc chờ Wi-Fi (giữ trong hàng đợi), gửi nhiều nơi, chỉ lưu trên máy, hoặc gửi bản đã che. |
| E1 | 1 | Chưa cấp quyền camera/micro: yêu cầu quyền, có nút mở Cài đặt. |
| E2 | 3 | Người dùng đóng bảng khi chưa gửi: hỏi "Bỏ bản nháp chưa gửi?". |
| E3 | 5 | 4xx khác 408/429: lần gửi chuyển sang Lỗi cần xử lý. |

Yêu cầu đặc biệt: từ bước 1 tới bước 3 không quá 10 giây với tác vụ ảnh + ghi chú (BO-01); thời gian chờ mỗi request 10 giây (NFR-03).

---

## 5.3 UC-06: Tự gửi lại

| Tác nhân chính | Bộ hẹn giờ của ứng dụng |
| --- | --- |
| Tác nhân phụ | Quy trình đích hoặc EveSense Gateway |
| Mô tả | Ứng dụng tự gửi lại các lần gửi lỗi tạm thời theo giãn cách tăng dần, cùng mã sự kiện. |
| Mức ưu tiên / Tần suất | Cao / Khi có mục chờ và ứng dụng đang mở |
| Truy vết | BR-09, BR-10; FR-14 – FR-16; US-10, US-11 |
| Tiền điều kiện | Có mục "chờ gửi lại" đã đến giờ; ứng dụng đang mở. |
| Kích hoạt | Đến giờ thử tiếp; hoặc ứng dụng được mở lại. |
| Hậu điều kiện thành công | Mục được gửi thành công và xóa khỏi hàng đợi; lịch sử cập nhật. |
| Hậu điều kiện thất bại | Mục được hẹn giờ thử tiếp, hoặc chuyển Lỗi cần xử lý khi hết lượt. |
| Quan hệ | Được «include» bởi UC-04. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Ứng dụng được mở / đến giờ | Khôi phục mục kẹt ở "đang gửi"; lấy các mục đến giờ theo thứ tự cũ trước |
| 2 | – | Đánh dấu "đang gửi", gửi lại với cùng mã sự kiện và chữ ký mới |
| 3 | – | Đích trả 2xx: xóa mục, ghi lịch sử; danh sách Hoạt động tự làm mới |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 3 | Lỗi tạm thời, còn lượt: hẹn giờ thử tiếp (5 giây, 30 giây, 2 phút, 10 phút, 1 giờ; tôn trọng `Retry-After`). |
| A2 | 1 | Không còn kết nối nào: hẹn lại sau 1 giờ. |
| E1 | 3 | Hết 5 lượt hoặc 4xx khác: chuyển Lỗi cần xử lý, chờ người dùng (UC-07). |

Yêu cầu đặc biệt: mọi lần gửi lại giữ nguyên `X-EveSense-Event-Id` để đích không ghi trùng (US-11); nội dung đã nằm trong hàng đợi trước khi gửi nên tắt ứng dụng giữa chừng không làm mất dữ liệu (US-10).

---

## 5.4 UC-08: Trả lời yêu cầu hỏi lại

| Tác nhân chính | Người dùng Cao cấp |
| --- | --- |
| Tác nhân phụ | Quy trình đích |
| Mô tả | Quy trình cần người dùng xác nhận hoặc chọn; ứng dụng hiển thị lựa chọn và gửi quyết định về quy trình. |
| Mức ưu tiên / Tần suất | Vừa / Tùy quy trình |
| Truy vết | BR-14; FR-21; US-16 |
| Tiền điều kiện | Lần gửi vừa nhận phản hồi `action: confirm` hợp lệ; hoặc có mục trong "Chờ xác nhận". |
| Kích hoạt | Ứng dụng nhận yêu cầu hỏi lại; hoặc người dùng chạm mục trong "Chờ xác nhận". |
| Hậu điều kiện thành công | Callback trả 2xx; yêu cầu chuyển "Đã gửi lựa chọn". |
| Hậu điều kiện thất bại | Yêu cầu ở "Chờ xác nhận" (để trả lời sau hoặc thử lại), hoặc "Hết hạn". |
| Quan hệ | Bắt đầu từ bước 5 của UC-04. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | – | Hiển thị bảng hỏi lại: tiêu đề, tóm tắt, các lựa chọn, đếm ngược |
| 2 | Chọn một lựa chọn | Gửi POST có chữ ký tới `callback_url` với mã sự kiện và lựa chọn |
| 3 | – | Callback 2xx: hiển thị "Đã gửi lựa chọn." và đóng bảng |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 1 | Người dùng bấm Hủy hoặc hết đếm ngược: yêu cầu chuyển vào "Chờ xác nhận" ở Hoạt động. |
| A2 | 1 | Mở từ "Chờ xác nhận": hiển thị lại bảng với thời gian còn lại. |
| E1 | 3 | Callback 404/410: "Yêu cầu đã hết hạn ở phía workflow." |
| E2 | 3 | Lỗi khác: "Chưa gửi được lựa chọn. Bạn có thể thử lại."; yêu cầu giữ ở "Chờ xác nhận". |

Yêu cầu đặc biệt: yêu cầu hỏi lại chỉ hợp lệ khi có 2 – 5 lựa chọn và `callback_url` cùng máy chủ với kết nối (HTTPS, hoặc HTTP nội bộ khi kết nối cũng là HTTP nội bộ); đếm ngược tối đa 15 giây; lựa chọn gửi về được ký như một lần gửi thường.

---

## 5.5 UC-11: Gateway tiếp nhận và chuyển tiếp

| Tác nhân chính | EveSense Gateway |
| --- | --- |
| Tác nhân phụ | Thiết bị gửi; quy trình nội bộ |
| Mô tả | Gateway kiểm tra và giải mã request từ thiết bị, chỉ chuyển tiếp request hợp lệ. |
| Mức ưu tiên / Tần suất | Cao / Mỗi request từ thiết bị doanh nghiệp |
| Truy vết | BR-21; FR-28 – FR-31; US-23, US-24, US-26 |
| Tiền điều kiện | Gateway chạy với khóa mã hóa, URL quy trình nội bộ; có hoặc không có khóa ký. |
| Kích hoạt | Gateway nhận POST từ thiết bị. |
| Hậu điều kiện thành công | Quy trình nội bộ nhận dữ liệu đã giải mã đúng một lần; thiết bị nhận kết quả. |
| Hậu điều kiện thất bại | Request bị từ chối với lý do; quy trình nội bộ không nhận gì. |
| Quan hệ | Phía máy chủ của UC-04 khi kết nối là Gateway. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Thiết bị gửi phong bì `evesense-aead-v1` | Xác thực thiết bị và token; kiểm chữ ký bằng khóa riêng của thiết bị (nếu cấu hình) |
| 2 | – | Mở phong bì AES-256-GCM |
| 3 | – | Kiểm tra thời gian lệch ≤ 5 phút, nonce chưa dùng, mã sự kiện chưa chuyển tiếp thành công |
| 4 | – | Chuyển tiếp tới quy trình nội bộ, trả kết quả cho thiết bị |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| E1 | 1 | Sai token hoặc chữ ký: 401. |
| E2 | 2 | Định dạng cũ hoặc giải mã thất bại: từ chối. |
| E3 | 2 | Thiếu khóa mã hóa trong cấu hình: 503. |
| E4 | 3 | Mã sự kiện đã chuyển tiếp: trả "đã xử lý", không chuyển tiếp lần hai. |
| E5 | 1 | Thiết bị đã bị thu hồi: 401. |
| E6 | 4 | Quy trình nội bộ lỗi: Gateway trả 502; thiết bị giữ bản ghi và tự gửi lại (UC-06). |

Yêu cầu đặc biệt: mã nguồn và cấu hình mẫu không chứa khóa hay token mặc định (US-26); Gateway chạy bằng Docker Compose.

---

## 5.6 UC-12: Quản trị thiết bị, phát cấu hình

| Tác nhân chính | Quản trị viên doanh nghiệp |
| --- | --- |
| Tác nhân phụ | EveSense Gateway |
| Mô tả | Quản trị viên xem và thu hồi thiết bị, tạo mã QR để nhân viên ghép nối với kết nối và mẫu tác vụ của doanh nghiệp. |
| Mức ưu tiên / Tần suất | Cao / Khi triển khai, khi có nhân viên mới hoặc mất máy |
| Truy vết | BR-22, BR-23; FR-32, FR-33; US-25, US-29 |
| Tiền điều kiện | Gateway đang chạy; quản trị viên có token quản trị. |
| Kích hoạt | Mở trang quản trị Gateway. |
| Hậu điều kiện thành công | Thiết bị được thu hồi, hoặc mã QR được tạo. |
| Hậu điều kiện thất bại | Không có thay đổi. |
| Quan hệ | Mã QR tạo ra được dùng ở UC-03. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Mở trang quản trị, nhập token | Kiểm token (so sánh thời gian hằng số), hiển thị danh sách thiết bị |
| 2 | Chọn "Tạo mã ghép nối", chọn mẫu tác vụ và hạn dùng | Tạo liên kết `evesense://pair?d=…` và mã QR |
| 3 | Đưa mã cho nhân viên | – |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 1 | Thu hồi thiết bị: gọi API thu hồi (trang quản trị chưa có nút); Gateway từ chối mọi request sau đó từ thiết bị này. |
| E1 | 1 | Token sai: từ chối, không hiển thị danh sách. |

Yêu cầu đặc biệt: mọi API quản trị đều yêu cầu token ở mọi môi trường (US-25); liên kết ghép nối dùng một lần và không chứa khóa.

Ghi chú hiện trạng: Gateway tạo link `evesense://pair?d=…` dùng một lần, không chứa khóa; ứng dụng đổi mã mời lấy token và khóa (đã chạy trên emulator). Trang quản trị chưa vẽ mã QR và chưa cho chọn mẫu tác vụ (US-29).

# 6. Đặc tả use case rút gọn

| Mã | Tên use case | Luồng chính tóm tắt |
| --- | --- | --- |
| UC-01 | Tạo tác vụ từ mẫu | Mở thư viện mẫu → chọn mẫu → sửa tên, biểu tượng, cách thu nhận, kết nối → Lưu → tác vụ hiện trên màn hình chính. |
| UC-02 | Thêm và kiểm tra kết nối | Nhập tên, nhà cung cấp, URL, header → hệ thống kiểm tra địa chỉ (chặn HTTP công cộng, hỏi với HTTP nội bộ) → sinh khóa ký → cất bí mật vào Keystore → tự gửi ping → đèn trạng thái. |
| UC-05 | Kích hoạt bằng lắc máy / phím tắt | Gán tác vụ và độ nhạy trong Cài đặt → lắc máy ở màn hình chính → tác vụ đã gán mở ra (một lần, có khoảng nghỉ chống lặp). |
| UC-07 | Xem mục chờ và lịch sử | Mở Hoạt động → xem Lần gửi (lọc, tìm) và Trên máy (trạng thái, số lần thử, giờ tự gửi) → gửi lại hoặc xóa có xác nhận. |
| UC-09 | Nghe phản hồi, dùng AI trên máy | Bật đọc phản hồi và chọn giọng → phản hồi được đọc theo ngôn ngữ của nó. Bật AI trên máy → kiểm tra cấu hình → đồng ý tải mô hình → phản hồi ngắn khi lưu trên máy. |
| UC-10 | Sao lưu và khôi phục cấu hình | Xuất → đặt mật khẩu ≥ 8 ký tự → lưu file mã hóa. Nhập → chọn file, nhập mật khẩu → khôi phục; sai mật khẩu thì cấu hình hiện tại không đổi. |
| UC-13 | Kích hoạt gói | Cài đặt → Gói → nhập mã → hệ thống lưu gói, ngày hết hạn, mở tính năng; hết hạn thì khóa tính năng, giữ dữ liệu. |
| UC-14 | Lưu trên máy, gửi sau | Chọn chế độ lưu trên thiết bị → ghi nhận được lưu ở Trên máy, không gọi mạng → sau đó chọn mục và gửi lên đích. |

# 7. User story

## 7.1 Danh sách Epic

| Epic | Tên | Mục tiêu nghiệp vụ | Số story | Story point | Gói |
| --- | --- | --- | --- | --- | --- |
| EP-01 | Tác vụ và kết nối | BO-04, BO-05 | 6 | 21 | Cơ bản |
| EP-02 | Ghi nhận | BO-01 | 9 | 34 | Cơ bản |
| EP-03 | Gửi tin cậy | BO-02, BO-05 | 4 | 19 | Cơ bản |
| EP-04 | Theo dõi và phản hồi | BO-03 | 4 | 17 | Cơ bản / Cao cấp |
| EP-05 | Tính năng Cao cấp | BO-01, BO-06 | 6 | 26 | Cao cấp |
| EP-06 | Doanh nghiệp | BO-02, BO-05 | 5 | 24 | Doanh nghiệp |
| EP-07 | Gói | BO-06 | 2 | 8 | Tất cả |
| **Tổng** | | | **36** | **149** | |

## 7.2 Product Backlog

Ưu tiên MoSCoW (M: bắt buộc, S: nên có, C: có thì tốt); ước lượng story point theo dãy Fibonacci. Mỗi story tuân thủ nguyên tắc INVEST: độc lập, thương lượng được, có giá trị, ước lượng được, đủ nhỏ để xong trong một sprint, và có tiêu chí chấp nhận kiểm thử được theo mẫu Cho trước – Khi – Thì. Cột "Hiện trạng" theo bản dựng ngày 01/12/2026, riêng US-32 – US-36 theo bản dựng ngày 10/12/2026: Có / Một phần / Chưa.

| Mã | User story | Tiêu chí chấp nhận (Cho trước – Khi – Thì) | Ưu tiên | SP | UC / FR | Hiện trạng |
| --- | --- | --- | --- | --- | --- | --- |
| **EP-01 – Tác vụ và kết nối** | | | | | | |
| US-01 | Là người dùng mới, tôi muốn tạo tác vụ từ một mẫu có sẵn để bắt đầu dùng mà không phải tự cấu hình từ đầu. | Cho trước ứng dụng vừa cài, Khi chọn một mẫu và bấm Lưu với giá trị mặc định, Thì tác vụ hiện trên màn hình chính, toàn bộ trong 3 phút. | M | 3 | UC-01 / FR-01, FR-02 | Có |
| US-02 | Là người dùng, tôi muốn sửa và ghim tác vụ để những việc hay làm nằm ngay màn hình chính. | Cho trước một tác vụ, Khi bấm bút để sửa tên và ghim, Thì tác vụ hiển thị tên mới trên dải tác vụ và mở được trong tối đa 2 lần chạm. | M | 2 | UC-01 / FR-02, FR-07 | Có |
| US-03 | Là người dùng nâng cao, tôi muốn thêm webhook của quy trình mình đã dựng và gửi thử để biết kết nối hoạt động. | Cho trước URL HTTPS hợp lệ, Khi bấm Lưu, Thì ứng dụng tự gửi ping có chữ ký và đèn trạng thái chuyển xanh khi đích trả 2xx. | M | 5 | UC-02 / FR-03, FR-04 | Có |
| US-04 | Là người dùng, tôi muốn ứng dụng chặn địa chỉ không an toàn để dữ liệu không đi qua Internet không mã hóa. | Cho trước URL `http://` tới địa chỉ công cộng, Khi bấm Lưu, Thì kết nối không được lưu; với HTTP nội bộ, ứng dụng hỏi xác nhận trước. | M | 3 | UC-02 / FR-26 | Có |
| US-05 | Là người dùng, tôi muốn quét mã QR để thêm kết nối mà không phải gõ URL và khóa. | Cho trước mã QR hợp lệ, Khi quét và bấm Kết nối, Thì kết nối được lưu, ping có chữ ký được gửi, toàn bộ trong 2 phút; mã hết hạn thì không lưu gì. | M | 5 | UC-03 / FR-05 | Có |
| US-31 | Là người dùng, tôi muốn khóa và token của kết nối được cất trong kho bảo mật để người khác không đọc được từ bộ nhớ ứng dụng. | Cho trước kết nối có header xác thực, Khi đọc bộ nhớ cấu hình của ứng dụng, Thì chỉ thấy dấu tham chiếu, không thấy giá trị thật; kết nối cũ được chuyển vào Keystore khi mở bản mới. | M | 3 | UC-02 / FR-25 | Có |
| **EP-02 – Ghi nhận** | | | | | | |
| US-06 | Là người dùng, tôi muốn chụp ảnh và để ứng dụng tự nén để gửi nhanh cả khi sóng yếu. | Cho trước ảnh gốc vài MB, Khi chụp xong, Thì ảnh gửi đi dưới 300 KB kèm SHA-256 khớp nội dung. | M | 5 | UC-04 / FR-08 | Có |
| US-07 | Là người dùng, tôi muốn nói thay vì gõ để ghi nhận khi đang di chuyển. | Cho trước quyền micro đã cấp, Khi nói một câu tiếng Việt, Thì văn bản hiện trong ô ghi chú và sửa được trước khi gửi. | M | 3 | UC-04 / FR-09 | Có |
| US-08 | Là người dùng, tôi muốn viết một ghi chú ngắn kèm ảnh để quy trình có thêm ngữ cảnh. | Cho trước bảng thu nhận đang mở, Khi nhập chữ và gửi, Thì nội dung chữ có trong request gửi tới đích. | M | 2 | UC-04 / FR-10 | Có |
| US-09 | Là người dùng, tôi muốn xem lại trước khi gửi và được hỏi trước khi bỏ bản nháp để không gửi nhầm hay mất nội dung. | Cho trước bản nháp có nội dung, Khi đóng bảng, Thì ứng dụng hỏi "Bỏ bản nháp chưa gửi?" với Tiếp tục sửa / Bỏ bản nháp. | M | 3 | UC-04 / FR-11 | Có |
| US-32 | Là người dùng, tôi muốn sửa số tiền, nơi bán, danh mục thành từng trường để quy trình nhận dữ liệu có cấu trúc. | Cho trước bản nháp chi tiêu, Khi sửa số tiền và thêm trường tự đặt, Thì request chứa đúng giá trị; không thêm được trường thứ 7. | S | 3 | UC-04 / FR-36 | Có |
| US-33 | Là người dùng, tôi muốn thêm tệp, vị trí và chữ quét từ ảnh, che phần riêng tư trên ảnh trước khi gửi. | Cho trước một ảnh, Khi che một vùng rồi dùng ảnh, Thì ảnh gửi đi là ảnh đã che; tệp quá 2 MB bị từ chối. | S | 5 | UC-04 / FR-37 | Có |
| US-34 | Là người đang bận tay, tôi muốn giữ mic để ghi âm hoặc dùng rảnh tay mà không sợ bị gửi tự động. | Cho trước chế độ rảnh tay, Khi nói xong và thoát, Thì lời nói nằm trong bản nháp và chưa có request nào. | S | 5 | UC-04 / FR-38 | Có |
| US-35 | Là người dùng, tôi muốn hẹn giờ, chờ Wi-Fi hoặc gửi nhiều nơi để chủ động về thời điểm và đích. | Cho trước bản ghi hẹn sau 1 giờ, Khi ứng dụng đang mở và đến giờ, Thì gửi đúng một lần. | S | 5 | UC-04 / FR-40 | Có |
| US-36 | Là người dùng, tôi muốn bản nháp dở được giữ lại và tìm lại được bản đã gửi. | Cho trước bản nháp đã giữ, Khi mở lại và chọn Tiếp tục, Thì chữ, trường và ảnh còn nguyên. | S | 3 | UC-04 / FR-41 | Có |
| **EP-03 – Gửi tin cậy** | | | | | | |
| US-10 | Là nhân viên làm việc ở nơi sóng yếu, tôi muốn nội dung đã gửi được giữ lại khi mất mạng để không phải ghi lại. | Cho trước thiết bị mất mạng, Khi bấm gửi rồi đóng ứng dụng, Thì mở lại vẫn thấy mục trong Trên máy với trạng thái chờ gửi lại. | M | 5 | UC-06 / FR-14 | Có |
| US-11 | Là người dựng quy trình, tôi muốn ứng dụng tự gửi lại với cùng mã sự kiện để quy trình của tôi không ghi trùng. | Cho trước đích trả 503 rồi hoạt động lại, Khi ứng dụng tự gửi lại, Thì đích nhận cùng `X-EveSense-Event-Id` ở mọi lần và chỉ ghi một bản ghi. | M | 8 | UC-06 / FR-15, FR-16 | Có |
| US-12 | Là người dựng quy trình, tôi muốn mọi request có chữ ký để quy trình chỉ nhận dữ liệu từ ứng dụng của tôi. | Cho trước khóa ký của kết nối, Khi đích tính HMAC-SHA256 trên `timestamp.body`, Thì kết quả khớp header `X-EveSense-Signature`. | M | 3 | UC-04 / FR-24 | Có |
| US-30 | Là người dùng chưa có quy trình đích, tôi muốn lưu ghi nhận trên máy để gửi sau khi đã kết nối. | Cho trước chế độ lưu trên thiết bị, Khi gửi, Thì không có request mạng và mục xuất hiện ở Trên máy; sau đó gửi lên đích được. | S | 3 | UC-14 / FR-19 | Có |
| **EP-04 – Theo dõi và phản hồi** | | | | | | |
| US-13 | Là người dùng, tôi muốn xem các mục còn trên máy và gửi lại hoặc xóa để chủ động xử lý lần gửi lỗi. | Cho trước mục lỗi cần xử lý, Khi bấm "Gửi lại lên cloud", Thì mục được gửi với cùng mã sự kiện; khi xóa, ứng dụng hỏi xác nhận trước. | M | 3 | UC-07 / FR-17 | Có |
| US-14 | Là người dùng, tôi muốn lịch sử tự cập nhật khi ứng dụng gửi lại ngầm để biết ngay việc đã xong. | Cho trước một mục đang chờ gửi lại và tab Hoạt động đang mở, Khi ứng dụng tự gửi thành công, Thì lịch sử chuyển trạng thái mà không cần làm mới. | M | 3 | UC-07 / FR-18 | Có |
| US-15 | Là người dùng, tôi muốn thấy phản hồi và trạng thái của quy trình để biết thông tin đã được xử lý tới đâu. | Cho trước đích trả lại đúng mã sự kiện với trạng thái hoàn tất, Khi nhận phản hồi, Thì lần gửi hiển thị "Đã hoàn tất"; trả 2xx không kèm mã thì hiển thị "Đã tiếp nhận". | M | 3 | UC-04 / FR-20 | Có |
| US-16 | Là người dùng Cao cấp, tôi muốn trả lời câu hỏi của quy trình ngay trên điện thoại để việc không bị treo chờ chat. | Cho trước yêu cầu hỏi lại hợp lệ, Khi chọn một lựa chọn, Thì callback nhận lựa chọn có chữ ký; nếu đóng bảng, yêu cầu nằm ở "Chờ xác nhận". | S | 8 | UC-08 / FR-21 | Có |
| **EP-05 – Tính năng Cao cấp** | | | | | | |
| US-17 | Là người dùng Cao cấp, tôi muốn lắc máy để mở tác vụ khi đang bận tay. | Cho trước tác vụ đã gán cho cử chỉ lắc, Khi lắc máy ở màn hình chính, Thì đúng tác vụ đó mở ra một lần. | S | 3 | UC-05 / FR-12 | Có |
| US-18 | Là người dùng Cao cấp, tôi muốn mở tác vụ từ phím tắt của hệ điều hành để không phải mở ứng dụng rồi tìm. | Cho trước tác vụ đã gán phím tắt, Khi chọn phím tắt từ biểu tượng ứng dụng, Thì bảng thu nhận của tác vụ mở thẳng. | S | 5 | UC-05 / FR-13 | Một phần |
| US-19 | Là người dùng Cao cấp, tôi muốn nghe phản hồi để không phải nhìn màn hình. | Cho trước đọc phản hồi đang bật, Khi nhận phản hồi tiếng Anh, Thì phản hồi được đọc bằng giọng tiếng Anh. | C | 2 | UC-09 / FR-22 | Có |
| US-20 | Là người dùng Cao cấp, tôi muốn AI chạy trên máy để có phản hồi ngắn cả khi không có mạng mà dữ liệu không rời máy. | Cho trước máy đủ cấu hình và người dùng đồng ý tải, Khi lưu một ghi nhận trên máy, Thì nhận phản hồi một câu và không có request tới dịch vụ AI bên ngoài. | C | 8 | UC-09 / FR-23 | Có |
| US-21 | Là người dùng Cao cấp, tôi muốn dùng nhiều kết nối để mỗi tác vụ gửi tới đúng quy trình riêng. | Cho trước hai kết nối, Khi gán tác vụ A cho kết nối 1 và tác vụ B cho kết nối 2, Thì mỗi tác vụ gửi tới đúng kết nối của nó. | S | 3 | UC-02 / FR-06 | Có (chưa giới hạn theo gói) |
| US-22 | Là người dùng Cao cấp, tôi muốn sao lưu cấu hình có mật khẩu để đổi máy không phải cấu hình lại. | Cho trước file sao lưu, Khi nhập sai mật khẩu, Thì báo "Sai mật khẩu hoặc bản sao đã bị sửa. Dữ liệu hiện tại chưa thay đổi."; đúng mật khẩu thì khôi phục tác vụ và kết nối. | S | 5 | UC-10 / FR-27 | Có |
| **EP-06 – Doanh nghiệp** | | | | | | |
| US-23 | Là quản trị viên, tôi muốn Gateway từ chối request giả, sửa đổi hoặc phát lại để quy trình nội bộ chỉ nhận dữ liệu thật. | Cho trước request sai chữ ký hoặc gửi lại một phong bì đã nhận, Khi tới Gateway, Thì bị từ chối và quy trình nội bộ không nhận gì. | M | 8 | UC-11 / FR-28, FR-29 | Có |
| US-24 | Là quản trị viên, tôi muốn Gateway chuyển dữ liệu vào quy trình nội bộ sẵn có để không phải đổi cách xử lý hiện tại. | Cho trước URL quy trình nội bộ trong cấu hình, Khi thiết bị gửi request hợp lệ, Thì quy trình nhận dữ liệu đã giải mã đúng một lần. | M | 5 | UC-11 / FR-30 | Có |
| US-25 | Là quản trị viên, tôi muốn thu hồi thiết bị bị mất và mọi thao tác quản trị đều cần token để người ngoài không điều khiển được Gateway. | Cho trước thiết bị vừa bị thu hồi, Khi nó gửi request, Thì bị từ chối; Khi gọi API quản trị không có token ở bất kỳ môi trường nào, Thì bị từ chối. | M | 3 | UC-12 / FR-32 | Có |
| US-26 | Là quản trị viên, tôi muốn chạy Gateway bằng Docker Compose mà không có khóa mặc định để triển khai nhanh và an toàn. | Cho trước file `.env` thiếu khóa, Khi khởi chạy và gửi request, Thì Gateway trả lỗi rõ; mã nguồn không chứa khóa hay token mặc định. | M | 3 | UC-11 / FR-31 | Có |
| US-29 | Là quản trị viên, tôi muốn tạo mã QR chứa kết nối và mẫu tác vụ để nhân viên quét là dùng được ngay. | Cho trước mã QR do Gateway tạo, Khi nhân viên quét bằng EveSense, Thì kết nối và tác vụ của doanh nghiệp được thêm sau khi nhân viên xác nhận. | S | 5 | UC-12 / FR-33 | Một phần |
| **EP-07 – Gói** | | | | | | |
| US-27 | Là người dùng, tôi muốn nhập mã kích hoạt để mở tính năng của gói đã mua. | Cho trước mã hợp lệ cho gói Cao cấp, Khi nhập, Thì ứng dụng hiển thị gói và ngày hết hạn, tính năng Cao cấp được mở; mã sai thì gói không đổi. | S | 5 | UC-13 / FR-35 | Chưa |
| US-28 | Là người dùng, tôi muốn khi gói hết hạn vẫn giữ được dữ liệu để có thể gia hạn hoặc dùng tiếp gói Cơ bản. | Cho trước gói Cao cấp hết hạn, Khi mở ứng dụng, Thì tác vụ, kết nối, lịch sử còn nguyên; tính năng Cao cấp bị khóa; chạm vào tác vụ vẫn hoạt động. | M | 3 | UC-13 / FR-34 | Chưa |

## 7.3 Kế hoạch phát hành

Theo lộ trình Business Case v2.0 mục 8. Phần lớn backlog đã có trong bản dựng; các sprint tập trung vào phần còn thiếu, kiểm thử trên máy thật và chuẩn bị thí điểm. Mỗi sprint 2 tuần, nhóm 3 người.

| Sprint | Thời gian | Mục tiêu và hạng mục | User story | SP còn lại |
| --- | --- | --- | --- | --- |
| Sprint 1 | 16/12 – 31/12/2026 | Kiểm thử hồi quy gói Cơ bản trên máy Android thật (EP-01 – EP-04); sửa lỗi; mẫu quy trình cho các tác vụ phổ biến (Make/n8n) để người thí điểm kết nối được | Kiểm thử lại EP-01 – EP-04 | – |
| Sprint 2 | 01/01 – 15/01/2027 | Kiểm thử hồi quy tính năng Cao cấp (EP-05); hướng dẫn kết nối; công cụ ghi số liệu cho BO-01 – BO-04 | Kiểm thử lại EP-05 | – |
| Sprint 3 | 16/01 – 31/01/2027 | US-29 (vẽ mã QR trên trang quản trị, phát kèm mẫu tác vụ), US-27 (mã kích hoạt) | US-29, US-27 | 10 |
| Sprint 4 | 01/02 – 15/02/2027 | US-28 (hết hạn gói), US-18 (phím tắt hệ điều hành); đóng băng tính năng, chuẩn bị thí điểm | US-28, US-18 | 8 |
| Thí điểm | 16/02 – 15/03/2027 | 10–15 người dùng cá nhân và 1 nhóm hiện trường 3–5 người; đo BO-01 – BO-06 | – | – |
| Đánh giá | 16/03 – 31/03/2027 | Báo cáo thí điểm; quyết định về các gói trả phí | – | – |
| **Tổng** | | **36 story, 149 SP; còn lại 18 SP** | | **18** |

## 7.4 Định nghĩa hoàn thành (Definition of Done)

Một user story chỉ được tính là hoàn thành khi đạt đủ các điều kiện sau. Tiêu chí chấp nhận là riêng từng story; DoD là chung cho mọi story.

1. Mọi tiêu chí chấp nhận (Cho trước – Khi – Thì) của story đã được kiểm tra đạt.
2. Mã nguồn đã được một thành viên khác review và gộp vào nhánh `main`.
3. Kiểm thử tự động (Jest) chạy đạt; phần logic mới có kiểm thử đi kèm.
4. Chạy được trên máy ảo Android và ít nhất một máy Android thật.
5. Không còn lỗi mức nghiêm trọng liên quan tới story.
6. Chuỗi hiển thị có đủ tiếng Việt và tiếng Anh.
7. Tài liệu liên quan (FRS, Test Plan, file này) đã cập nhật cột "Hiện trạng" và truy vết.

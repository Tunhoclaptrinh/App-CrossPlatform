**DỰ ÁN EVESENSE**

Dự án: Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense

**USE CASE & USER STORY**

Đặc tả Use Case và Danh sách User Story — EveSense (Gói Cá nhân & Gói Doanh nghiệp)

| Mã tài liệu | ES-AUTO-UC-01 |
| --- | --- |
| Phiên bản | 1.1 |
| Ngày phát hành | 20/11/2026 |
| Trạng thái | Dự thảo hoàn thiện – chờ phê duyệt |
| Người soạn thảo | Chuyên viên Phân tích nghiệp vụ (BA) – Nhóm dự án EveSense |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 16/11/2026 | BA | Xác định tác nhân, danh sách use case và khung backlog |
| 1.0 | 20/11/2026 | BA | Hoàn thiện đặc tả use case chi tiết theo bảng biểu chuẩn, 30 user stories và kế hoạch sprint |
| 1.1 | 20/11/2026 | BA | Chuẩn hóa use case và user story theo 2 gói sản phẩm: Gói Cá nhân (thuê bao theo thời gian: chi tiêu, ý tưởng) và Gói Doanh nghiệp (kết nối máy chủ văn phòng, tự động hóa báo cáo hiện trường) |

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

Tài liệu mô tả các yêu cầu của hệ thống EveSense dưới hai góc nhìn bổ sung cho nhau:
- **Use case (Kịch bản sử dụng):** Mô tả tương tác trực tiếp giữa các tác nhân (người dùng, hệ thống ngoài) với hệ thống theo từng kịch bản cụ thể (luồng sự kiện chính, luồng thay thế và luồng ngoại lệ); làm cơ sở để thiết kế giao diện và xây dựng ca kiểm thử (test case).
- **User story (Câu chuyện người dùng):** Mô tả nhu cầu dưới dạng chuẩn mực *"Là [ai đó], tôi muốn [làm điều gì] để [đạt được lợi ích gì]"* kèm theo tiêu chí chấp nhận nghiệm thu rõ ràng; đóng vai trò là Product Backlog cho đội ngũ phát triển phần mềm theo mô hình Agile/Scrum.

Mọi use case và user story đều truy vết trực tiếp về yêu cầu nghiệp vụ BR (trong BRD ES-AUTO-BRD-01 v1.1) và yêu cầu chức năng FR (trong SRS ES-AUTO-SRS-01 v1.1 / FRS ES-AUTO-FRS-01 v1.1).

# 2. Tác nhân

| Tác nhân | Loại tác nhân | Mô tả vai trò trong hệ thống | Áp dụng |
| --- | --- | --- | --- |
| Người dùng Cá nhân | Chính, con người | Người mua tài khoản thuê bao theo thời gian để ghi chép chi tiêu, tiếp nhận thông tin quan trọng qua giọng nói, ảnh, text | Gói Cá nhân |
| Nhân viên hiện trường | Chính, con người | Nhân viên kinh doanh, kỹ thuật viên, thủ kho: quét ảnh, thu âm giọng nói, lắc máy khẩn cấp gửi về công ty | Gói Doanh nghiệp |
| Các phòng ban nghiệp vụ | Chính, con người | Tiếp nhận dữ liệu tự động, rà soát bảng tính Excel và phê duyệt báo cáo | Gói Doanh nghiệp |
| Quản trị viên IT | Chính, con người | Cài đặt và vận hành máy chủ văn phòng, tạo mã mời kết nối và khóa thiết bị từ xa | Gói Doanh nghiệp |
| Cổng tiếp nhận văn phòng | Phụ, hệ thống nội bộ | Máy chủ tiếp nhận gói tin 24/7, kiểm tra an toàn, giải mã và phân luồng dữ liệu | Gói Doanh nghiệp |
| Cổng thuê bao & bản quyền | Phụ, hệ thống ngoài | Quản lý hạn dùng thuê bao theo thời gian (Apple/Google StoreKit & cổng thanh toán) | Gói Cá nhân |
| Google Sheets / Notion API | Phụ, hệ thống ngoài | Hệ thống lưu trữ đích tiếp nhận dữ liệu tự động | Cả 2 gói |

# 3. Sơ đồ use case tổng quát

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/05_UseCase_UserStory_EveSense_diagram_06.drawio](drawio/05_UseCase_UserStory_EveSense_diagram_06.drawio)

```mermaid
flowchart LR
    %% ==================== TÁC NHÂN CHÍNH (BÊN TRÁI) ====================
    subgraph PRIMARY_ACTORS["TÁC NHÂN KHỞI XƯỚNG (PRIMARY ACTORS)"]
        act_local["Người dùng Cá nhân<br/>(Gói Cá nhân)"]
        act_mobile["«abstract»<br/>Người dùng Di động<br/>(Mobile User)"]
        act_ent["Nhân viên Hiện trường<br/>(Gói Doanh nghiệp)"]
    end

    %% Quan hệ Kế thừa Actor (Generalization)
    act_local --|> act_mobile
    act_ent --|> act_mobile

    %% ==================== RANH GIỚI HỆ THỐNG EVESENSE ====================
    subgraph SYSTEM["HỆ THỐNG EVESENSE (GÓI CÁ NHÂN & GÓI DOANH NGHIỆP)"]

        %% Phân hệ dùng chung
        subgraph CORE["[PHÂN HỆ CHUNG] THU THẬP ĐA PHƯƠNG THỨC 1-CHẠM"]
            UC02(["UC-02: Mở khóa bằng sinh trắc học"])
            UC03(["UC-03: Quét ảnh & bóc tách OCR"])
            UC04(["UC-04: Thu âm giọng nói tiếng Việt"])
            UC10(["UC-10: Xem lại & chỉnh sửa tức thì"])
            UC11(["UC-11: Tùy biến mẫu nút tác vụ"])
        end

        %% Gói Cá nhân
        subgraph PERSONAL["GÓI CÁ NHÂN (PERSONAL PLAN) — CHI TIÊU & TIẾP NHẬN THÔNG TIN QUAN TRỌNG"]
            UC17(["UC-17: Quản lý thuê bao theo thời gian"])
            UC18(["UC-18: Ghi chép chi tiêu thông minh"])
            UC19(["UC-19: Tiếp nhận thông tin quan trọng"])
            UC20(["UC-20: Tự động đồng bộ Sheets/Notion"])
        end

        %% Gói Doanh nghiệp
        subgraph ENTERPRISE["GÓI DOANH NGHIỆP (ENTERPRISE PLAN) — HIỆN TRƯỜNG & VĂN PHÒNG"]
            UC01(["UC-01: Nhập mã mời kết nối máy chủ"])
            UC05(["UC-05: Lắc máy phát lệnh khẩn cấp"])
            UC07(["UC-07: Khóa an toàn & mã hóa AES-256"])
            UC08(["UC-08: Máy chủ kiểm tra an toàn & chống lặp"])
            UC09(["UC-09: Tự động chuyển vào kho dữ liệu chung công ty"])
            UC13(["UC-13: Vận hành ngoại tuyến (Offline Sync)"])
            UC15(["UC-15: Quản trị mã mời & khóa máy từ xa"])
            UC16(["UC-16: Xem nhật ký lịch sử gửi tin"])
        end

    end

    %% ==================== TÁC NHÂN PHỤ / HỆ THỐNG HỖ TRỢ (BÊN PHẢI) ====================
    subgraph SECONDARY_ACTORS["TÁC NHÂN HỖ TRỢ & HỆ THỐNG ĐÍCH"]
        act_cloud["«system»<br/>Google Sheets / Notion<br/>(Lưu trữ Cloud cá nhân)"]
        act_billing["«system»<br/>Cổng Thuê bao & Bản quyền<br/>(StoreKit / VietQR)"]
        act_gateway["«system»<br/>Central Gateway 24/7<br/>(Máy chủ văn phòng)"]
        act_accountant["Các phòng ban nghiệp vụ<br/>(Nhận dữ liệu Excel/ERP)"]
        act_admin["Quản trị viên IT<br/>(Vận hành & bảo mật)"]
    end

    %% ==================== LIÊN KẾT TÁC NHÂN (ASSOCIATIONS) ====================
    act_mobile --- UC02 & UC03 & UC04 & UC11 & UC12 & UC14
    act_local --- UC17 & UC18 & UC19 & UC20
    act_ent --- UC01 & UC07 & UC16

    UC17 --- act_billing
    UC20 --- act_cloud
    UC08 & UC09 --- act_gateway
    UC09 --- act_accountant
    UC15 --- act_admin

    %% ==================== QUAN HỆ «include» VÀ «extend» ====================
    UC03 -. "«include»" .-> UC10
    UC04 -. "«include»" .-> UC10
    UC18 -. "«include»" .-> UC10
    UC19 -. "«include»" .-> UC10

    UC07 -. "«include»" .-> UC08
    UC08 -. "«include»" .-> UC09

    UC05 -. "«extend»" .-> UC07
    UC13 -. "«extend»" .-> UC07
UC06 -. "«extend»" .-> UC13

    %% ==================== STYLING ====================
    classDef mobileActor fill:#f1f5f9,stroke:#475569,stroke-width:2px,color:#0f172a;
    classDef localActor fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef entActor fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef cloudActor fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;
    classDef billingActor fill:#f3e8ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef sysActor fill:#fee2e2,stroke:#ef4444,stroke-width:2px,color:#991b1b;
    classDef reviewUC fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;

    class act_mobile mobileActor;
    class act_local localActor;
    class act_ent entActor;
    class act_cloud cloudActor;
    class act_billing billingActor;
    class act_gateway,act_admin,act_accountant sysActor;
    class UC10 reviewUC;
```

*Hình 1 – Sơ đồ Use case tổng quát của hệ thống EveSense (Doanh nghiệp & Cá nhân)*

# 4. Danh sách use case

| Mã | Tên use case | Tác nhân chính | Mục tiêu đạt được | FR | Ưu tiên |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Nhập mã mời kết nối điện thoại | Nhân viên hiện trường | Kết nối máy an toàn với công ty chỉ bằng mã 8 ký tự | FR-03 | Cao |
| UC-02 | Mở khóa sinh trắc học | Mọi người dùng | Mở app nhanh dưới 1 giây bằng vân tay/khuôn mặt | FR-02, 04 | Cao |
| UC-03 | Quét ảnh nắn viền thông minh | Mọi người dùng | Chụp tài liệu/đối tượng/hóa đơn, tự nắn thẳng và nén < 300KB | FR-05, 08 | Cao |
| UC-04 | Thu âm tiếng Việt chuyển thành chữ | Mọi người dùng | Nói tiếng Việt tự nhiên máy tự dịch thành văn bản có dấu | FR-06, 16 | Cao |
| UC-05 | Lắc máy phát lệnh khẩn cấp | Nhân viên hiện trường | Lắc máy 2 cái để phát lệnh báo cáo khi bận tay | FR-07, 19 | Cao |
| UC-06 | Tự nhận biết trạng thái kết nối | Hệ thống tự động | Nhận biết mạng mạnh/yếu/mất sóng để tối ưu xử lý | FR-09 | Cao |
| UC-07 | Khóa an toàn dữ liệu trước khi gửi | Nhân viên hiện trường | Mã hóa dữ liệu bằng chuẩn AES-256 và ký số HMAC | FR-10, 12 | Cao |
| UC-08 | Máy chủ kiểm tra an toàn & mở khóa | Cổng tiếp nhận | Kiểm tra lệch giờ < 5 phút, chặn gửi lặp và giải mã | FR-25, 28, 29 | Cao |
| UC-09 | Tự động điền dữ liệu vào bảng tính | Cổng tiếp nhận | Tự động ghi số liệu vào các cột Excel công ty | FR-11, 26 | Cao |
| UC-10 | Xem lại nhanh và chạm sửa trực tiếp | Mọi người dùng | Bảng trượt xem lại 2 giây và chạm sửa nhanh số liệu | FR-13, 14, 15 | Cao |
| UC-11 | Tùy biến mẫu tác vụ thu thập nhanh | Mọi người dùng | Tùy chỉnh tên nút, biểu tượng và ghim nút ưu tiên lên đầu | FR-17, 18, 20 | Cao |
| UC-12 | Cài đặt đường dẫn nhận dữ liệu | Người dùng / Kỹ sư | Dán link Google Sheets hoặc máy chủ công ty để kiểm tra | FR-11, 12 | Vừa |
| UC-13 | Vận hành ngoại tuyến & gửi bù ngầm | Hệ thống tự động | Mất mạng tự lưu máy, có sóng tự âm thầm gửi bù | FR-21, 22 | Cao |
| UC-14 | Sao lưu và phục hồi cài đặt | Mọi người dùng | Xuất/nạp file cấu hình nhỏ khi đổi điện thoại mới | FR-23, 24 | Vừa |
| UC-15 | Quản trị mã mời và khóa máy từ xa | Quản trị viên IT | Tạo mã mời cho nhân viên và khóa máy khi bị mất | FR-30 | Cao |
| UC-16 | Xem nhật ký lịch sử các lần gửi | Mọi người dùng | Mở danh sách xem lại ảnh đã chụp và trạng thái gửi | FR-21 | Vừa |
| UC-17 | Quản lý thuê bao cá nhân theo thời gian | Người dùng cá nhân | Theo dõi hạn dùng, nâng cấp gói Tháng/Năm, gia hạn tự động | FR-31 | Cao |
| UC-18 | Ghi chép chi tiêu bằng giọng nói & ảnh | Người dùng cá nhân | Nói 1 câu hoặc chụp bill, AI tự bóc tách số tiền và danh mục | FR-32 | Cao |
| UC-19 | Bắt trọn ý tưởng & điều hay ho | Người dùng cá nhân | Thu âm ý tưởng, chụp sách OCR, ghi Markdown và gắn hashtag | FR-33, 34 | Cao |
| UC-20 | Tự động đồng bộ Sheets/Notion cá nhân | Người dùng cá nhân | Đẩy dữ liệu chi tiêu và ý tưởng vào Google Sheets/Notion riêng | FR-35 | Cao |

# 5. Đặc tả use case chi tiết

---

## 5.1 UC-03: Quét ảnh tài liệu và đối tượng thông minh

| Tác nhân chính | Nhân viên hiện trường / Mọi người dùng |
| --- | --- |
| Tác nhân phụ | Dịch vụ AI OCR |
| Mô tả | Người dùng hướng camera vào tài liệu hoặc đối tượng, ứng dụng tự động phát hiện 4 góc, nắn thẳng ảnh và nén file dưới 300KB. |
| Mức ưu tiên / Tần suất | Cao / ~50–100 lần/ngày/nhân viên |
| Truy vết | BR-01; FR-05, FR-08; US-05, US-06 |
| Tiền điều kiện | Ứng dụng đã được cấp quyền truy cập Máy ảnh (Camera). |
| Kích hoạt | Người dùng mở app hoặc chọn nút tác vụ Quét ảnh. |
| Hậu điều kiện thành công | Ảnh được nắn thẳng, nén nhẹ dưới 300KB và hiển thị trên màn hình xem lại tóm tắt (UC-10). |
| Hậu điều kiện thất bại | Không chụp được ảnh; camera giữ nguyên trạng thái chờ. |
| Quan hệ | «include» UC-10 Xem lại trước khi bấm gửi. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Mở ứng dụng hoặc chạm nút Quét ảnh | Khởi động camera toàn màn hình trong ≤ 0,3 giây, hiển thị khung ngắm xanh |
| 2 | Hướng camera vào tài liệu / đối tượng | Tự động phát hiện 4 góc cạnh, khử độ nghiêng và tối ưu độ nét |
| 3 | Bấm nút tròn to [Chụp] | Chụp ảnh, nắn phẳng góc nghiêng, tự nén dung lượng file xuống < 300KB |
| 4 | – | Phát 1 nhịp rung nhẹ, tự động chuyển sang màn hình xem lại tóm tắt (UC-10) |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Môi trường thiếu sáng: Người dùng chạm nút Đèn pin để bật flash trợ sáng. |
| E1 | 1 | Chưa cấp quyền Camera: Hiển thị thông báo lỗi `ERR_CAM_01` kèm nút dẫn tới Cài đặt máy. |
| E2 | 3 | Lỗi bộ nhớ lưu trữ: Hiển thị cảnh báo bộ nhớ đầy, không thể lưu ảnh tạm. |

Yêu cầu đặc biệt: Tốc độ mở camera và xử lý nắn thẳng ảnh hoàn thành trong ≤ 0,3 giây (NFR-01); kích thước file ảnh luôn dưới 300KB (NFR-02).

---

## 5.2 UC-04: Thu âm tiếng Việt tự nhiên và chuyển thành văn bản

| Tác nhân chính | Nhân viên hiện trường / Mọi người dùng |
| --- | --- |
| Tác nhân phụ | Bộ nhận diện giọng nói hệ điều hành (Apple Speech / Google Voice) |
| Mô tả | Người dùng nhấn giữ nút micro và nói tiếng Việt tự nhiên, hệ thống tự động bóc tách thành văn bản chuẩn xác có dấu. |
| Mức ưu tiên / Tần suất | Cao / ~30–50 lần/ngày/nhân viên |
| Truy vết | BR-02; FR-06, FR-16; US-07, US-16 |
| Tiền điều kiện | Ứng dụng đã được cấp quyền truy cập Micro. |
| Kích hoạt | Người dùng nhấn và giữ nút Micro trên màn hình. |
| Hậu điều kiện thành công | Câu nói tiếng Việt được chuyển thành văn bản có dấu và điền vào ô ghi chú. |
| Hậu điều kiện thất bại | Không nhận dạng được giọng nói; ô ghi chú để trống. |
| Quan hệ | «include» UC-10 Xem lại trước khi bấm gửi. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Nhấn và giữ nút Micro tròn màu tím | Kích hoạt bộ thu âm, hiển thị hiệu ứng sóng âm nhấp nháy màu tím |
| 2 | Đọc câu khẩu lệnh tiếng Việt tự nhiên | Thu âm luồng âm thanh theo thời gian thực |
| 3 | Thả nút Micro (hoặc ngừng nói quá 2 giây) | Dừng thu âm, rung nhẹ 2 nhịp, chuyển âm thanh sang bộ nhận dạng giọng nói |
| 4 | – | Dịch thành văn bản tiếng Việt có dấu đầy đủ trong ≤ 1 giây, điền vào ô ghi chú (UC-10) |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Người dùng chạm tay vào ô ghi chú để gõ thêm chữ bằng bàn phím ảo. |
| E1 | 3 | Thời gian nói quá ngắn (< 1 giây): Hiển thị thông báo `WARN_VOICE_01`, yêu cầu bấm giữ nói lại. |
| E2 | 1 | Chưa cấp quyền Micro: Hiển thị thông báo yêu cầu mở Cài đặt máy để cho phép. |

Yêu cầu đặc biệt: Nhận dạng chuẩn xác tiếng Việt giọng 3 miền Bắc – Trung – Nam; nhận diện chính xác các con số và danh từ riêng.

---

## 5.3 UC-05: Lắc điện thoại gửi báo cáo khẩn cấp

| Tác nhân chính | Kỹ thuật viên / Nhân viên hiện trường |
| --- | --- |
| Tác nhân phụ | Cảm biến gia tốc thiết bị (Accelerometer) |
| Mô tả | Người dùng cầm chắc điện thoại lắc mạnh 2 cái liên tiếp để kích hoạt lệnh gửi báo cáo sự cố tức thì khi đang bận cả 2 tay. |
| Mức ưu tiên / Tần suất | Trung bình / Khi phát sinh sự cố |
| Truy vết | BR-03; FR-07, FR-19; US-08, US-19 |
| Tiền điều kiện | Thiết bị đã bật cảm biến chuyển động và ứng dụng đang chạy. |
| Kích hoạt | Người dùng lắc mạnh điện thoại 2 cái liên tiếp. |
| Hậu điều kiện thành công | Gói tin khẩn cấp kèm tọa độ GPS được phát thẳng về máy chủ công ty. |
| Hậu điều kiện thất bại | Cử chỉ không hợp lệ; không có tác vụ nào được kích hoạt. |
| Quan hệ | «include» UC-07 Khóa an toàn dữ liệu trước khi gửi. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Lắc mạnh điện thoại 2 cái dứt khoát | Cảm biến gia tốc ghi nhận lực chuyển động vượt ngưỡng cài đặt |
| 2 | – | Điện thoại phát 3 hồi rung mạnh, màn hình nháy viền đỏ cảnh báo |
| 3 | – | Thu thập tọa độ GPS hiện tại và thời gian thực, đóng gói tác vụ khẩn cấp |
| 4 | – | Tự động mã hóa AES-256 và phát thẳng về máy chủ tiếp nhận văn phòng chỉ trong 1 giây |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Máy đang mất sóng: Tự động lưu vào hàng chờ an toàn (UC-13), có sóng tự phát ngay. |
| E1 | 1 | Dao động nhẹ do đi bộ hoặc đi xe máy: Bộ lọc cảm biến tự động bỏ qua, không kích hoạt nhầm. |

Yêu cầu đặc biệt: Lực lắc phải dứt khoát 2 nhịp liên tục trong vòng 1,2 giây để tránh kích hoạt ngoài ý muốn khi để trong túi quần.

---

## 5.4 UC-10: Xem lại nhanh và chỉnh sửa trực tiếp số liệu

| Tác nhân chính | Nhân viên hiện trường / Mọi người dùng |
| --- | --- |
| Tác nhân phụ | – |
| Mô tả | Bảng trượt hiển thị tóm tắt thông tin bóc tách (ảnh, số liệu, chữ viết), cho phép người dùng liếc nhìn đối chiếu và chạm sửa nhanh trước khi gửi. |
| Mức ưu tiên / Tần suất | Cao / Sau mỗi lần chụp ảnh hoặc ghi âm |
| Truy vết | BR-04; FR-13, FR-14, FR-15; US-13, US-14, US-15 |
| Tiền điều kiện | Vừa hoàn thành thu thập dữ liệu từ UC-03 hoặc UC-04. |
| Kích hoạt | Hệ thống tự động mở sau khi hoàn tất bóc tách dữ liệu. |
| Hậu điều kiện thành công | Dữ liệu được xác nhận chính xác và sẵn sàng phát đi. |
| Hậu điều kiện thất bại | Người dùng bấm Hủy; dữ liệu tạm bị xóa, quay về màn hình chính. |
| Quan hệ | Mở rộng cho UC-03, UC-04; kích hoạt UC-07 hoặc UC-13. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | – | Hiển thị bảng trượt Bottom Sheet từ dưới lên: Ảnh thu nhỏ, số liệu, ghi chú và nút [Gửi ngay] |
| 2 | Liếc nhìn kiểm tra thông tin trong 2 giây | Giữ nguyên trạng thái chờ thao tác |
| 3 | Bấm nút [Gửi ngay] | Xác nhận dữ liệu hợp lệ, đóng bảng trượt và chuyển tiếp sang luồng gửi (UC-07) |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Phát hiện số liệu sai: Chạm tay trực tiếp vào ô số liệu, bàn phím hiện lên để sửa trong 1 giây. |
| A2 | 2 | Cần chụp lại: Bấm nút [Chụp lại], hệ thống xóa ảnh cũ và mở lại camera. |
| E1 | 3 | Bấm nút [Hủy bỏ]: Hệ thống đóng bảng xem lại và xóa dữ liệu tạm thời. |

Yêu cầu đặc biệt: Bảng xem lại hiển thị êm ái, chạm vào ô số liệu bàn phím phải hiện tức thì không giật lag.

---

## 5.5 UC-13: Vận hành ngoại tuyến và tự động đồng bộ ngầm khi có mạng

| Tác nhân chính | Hệ thống di động EveSense (Tự động) |
| --- | --- |
| Tác nhân phụ | Mạng viễn thông / Cổng tiếp nhận |
| Mô tả | Khi người dùng phát lệnh gửi tại vùng mất sóng mạng, ứng dụng tự động lưu vào hàng chờ an toàn và tự âm thầm gửi bù khi có sóng trở lại. |
| Mức ưu tiên / Tần suất | Cao / Mỗi khi thiết bị rơi vào vùng mất sóng |
| Truy vết | BR-05; FR-09, FR-21, FR-22; US-09, US-22 |
| Tiền điều kiện | Người dùng bấm nút [Gửi ngay] nhưng thiết bị đang mất kết nối Internet. |
| Kích hoạt | Lệnh gửi phát ra trong trạng thái không có sóng mạng. |
| Hậu điều kiện thành công | Dữ liệu được lưu an toàn trong máy và tự động gửi bù ngầm thành công khi có mạng. |
| Hậu điều kiện thất bại | – |
| Quan hệ | Mở rộng cho UC-07 khi gặp lỗi mất mạng. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm [Gửi ngay] khi mất sóng mạng | Phát hiện trạng thái ngoại tuyến, tự động đóng gói dữ liệu an toàn |
| 2 | – | Cất gói tin vào hàng chờ cục bộ trong bộ nhớ an toàn của máy |
| 3 | – | Hiển thị thông báo: "Đã lưu an toàn trong máy, sẽ tự gửi khi có mạng", rung nhẹ 1 nhịp |
| 4 | – | Dịch vụ ngầm tự động thăm dò kết nối mạng mỗi 30 giây |
| 5 | Đi vào khu vực có sóng Wifi / 4G | Phát hiện mạng phục hồi, tự âm thầm gửi bù lần lượt các gói tin tồn đọng theo đúng thứ tự |
| 6 | – | Nhận phản hồi thành công từ máy chủ, cập nhật dấu tích xanh trong nhật ký lịch sử |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Người dùng tắt nguồn điện thoại: Khi mở máy lại, dịch vụ ngầm tự động kích hoạt lại hàng chờ. |
| E1 | 5 | Mạng chập chờn gửi bị lỗi: Hệ thống giữ nguyên gói tin trong hàng chờ và thử lại sau 1 phút. |

Yêu cầu đặc biệt: Tuyệt đối không làm mất dữ liệu; đảm bảo thứ tự thời gian của các gói tin khi gửi bù ngầm.

---

## 5.6 UC-07: Khóa an toàn dữ liệu trước khi gửi

| Tác nhân chính | Nhân viên hiện trường |
| --- | --- |
| Tác nhân phụ | Bộ mã hóa thiết bị |
| Mô tả | Trước khi truyền qua mạng Internet, toàn bộ dữ liệu được mã hóa bằng chuẩn AES-256 và gắn chữ ký số HMAC-SHA256. |
| Mức ưu tiên / Tần suất | Cao / 100% gói tin gửi qua mạng |
| Truy vết | BR-07, BR-08; FR-10, FR-12; US-10, US-12 |
| Tiền điều kiện | Gói tin đã được xác nhận gửi từ UC-10. |
| Kích hoạt | Bấm nút [Gửi ngay] khi thiết bị đang có kết nối Internet. |
| Hậu điều kiện thành công | Gói tin mã hóa an toàn được phát đi qua giao thức HTTPS. |
| Hậu điều kiện thất bại | Lỗi mã hóa; gói tin bị giữ lại trên máy để thử lại. |
| Quan hệ | «include» UC-08 Máy chủ kiểm tra an toàn và mở khóa. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm [Gửi ngay] | Thu thập thông tin bối cảnh (mức pin, tọa độ vị trí nếu có) |
| 2 | – | Mã hóa toàn bộ dữ liệu và ảnh bằng chuẩn AES-256 từ khóa mật doanh nghiệp |
| 3 | – | Gắn mã số ngẫu nhiên 1 lần (Nonce), thời gian gửi (Timestamp) và ký chữ ký số HMAC-SHA256 |
| 4 | – | Phát gói tin an toàn qua giao thức mạng HTTPS về máy chủ tiếp nhận tại văn phòng |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Mất mạng đột ngột: Chuyển gói tin sang UC-13 để lưu hàng chờ ngoại tuyến. |
| E1 | 2 | Khóa mật không hợp lệ: Hiển thị cảnh báo và yêu cầu ghép nối lại với máy chủ. |

---

## 5.7 UC-08: Máy chủ kiểm tra an toàn, chống gửi lặp và mở khóa

| Tác nhân chính | Cổng tiếp nhận văn phòng (Tự động) |
| --- | --- |
| Tác nhân phụ | Cơ sở dữ liệu bộ đệm |
| Mô tả | Máy chủ văn phòng đón nhận gói tin, kiểm tra độ trễ < 5 phút, chặn gửi lặp qua mã Nonce, giải mã an toàn và phản hồi về điện thoại. |
| Mức ưu tiên / Tần suất | Cao / 24/7 theo từng gói tin |
| Truy vết | BR-09, BR-11; FR-25, FR-28, FR-29; US-25, US-28, US-29 |
| Tiền điều kiện | Máy chủ văn phòng đang hoạt động và nhận được gói tin qua mạng HTTPS. |
| Kích hoạt | Gói tin gửi đến cổng tiếp nhận văn phòng. |
| Hậu điều kiện thành công | Dữ liệu được mở khóa sạch sẽ và chuyển tiếp sang UC-09 để chuyển vào kho dữ liệu chung công ty. |
| Hậu điều kiện thất bại | Gói tin bị từ chối; không ghi dữ liệu vào sổ sách. |
| Quan hệ | Kích hoạt UC-09 Tự động chuyển dữ liệu vào kho dữ liệu chung công ty. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Gói tin truyền đến máy chủ | Tiếp nhận gói tin an toàn tại cổng kết nối trung tâm 24/7 |
| 2 | – | Kiểm tra độ trễ: So sánh giờ gửi với giờ thực tế, đảm bảo không lệch quá 5 phút |
| 3 | – | Kiểm tra chống gửi lặp: Đối chiếu mã Nonce, đảm bảo chưa từng nhận trong 5 phút vừa qua |
| 4 | – | Mở khóa an toàn: Sử dụng khóa bí mật giải mã ảnh và các trường dữ liệu |
| 5 | – | Phản hồi mã xác nhận thành công về cho điện thoại di động |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| E1 | 2 | Giờ gửi lệch quá 5 phút (trừ gói tin ngoại tuyến): Từ chối gói tin, ghi log cảnh báo an ninh. |
| E2 | 3 | Mã Nonce đã tồn tại: Nhận diện gói tin gửi lặp, bỏ qua không xử lý để tránh ghi trùng số liệu. |
| E3 | 4 | Sai chữ ký số HMAC: Hủy bỏ gói tin ngay lập tức để phòng chống dữ liệu bị can thiệp. |

---

## 5.8 UC-09: Tự động chuyển dữ liệu vào kho dữ liệu chung của công ty (ERP / Database / Bảng tính)

| Tác nhân chính | Cổng tiếp nhận văn phòng (Tự động) |
| --- | --- |
| Tác nhân phụ | Google Sheets API / Excel Server |
| Mô tả | Sau khi mở khóa dữ liệu thành công, máy chủ tự động phân luồng và điền các trường thông tin vào đúng cột trong file bảng tính của công ty. |
| Mức ưu tiên / Tần suất | Cao / Dưới 3 giây sau mỗi lần gửi |
| Truy vết | BR-12; FR-11, FR-26; US-26 |
| Tiền điều kiện | Gói tin đã được kiểm tra và giải mã thành công từ UC-08. |
| Kích hoạt | Hệ thống hoàn tất giải mã dữ liệu sạch. |
| Hậu điều kiện thành công | Một dòng dữ liệu mới xuất hiện chính xác trên file Excel / Google Sheets của công ty. |
| Hậu điều kiện thất bại | Dữ liệu được cất tạm vào cơ sở dữ liệu nội bộ để thử lại. |
| Quan hệ | Nối tiếp sau UC-08. |

### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | – | Phân tích cấu trúc dữ liệu và trích xuất: Ngày giờ, Nhân viên, Loại tác vụ, Số liệu, Ghi chú, Ảnh |
| 2 | – | Mở kết nối an toàn tới file bảng tính Excel / Google Sheets đích |
| 3 | – | Ghi một dòng bản ghi mới vào bảng tính chỉ trong vòng ≤ 3 giây |
| 4 | – | Lưu lịch sử giao dịch vào cơ sở dữ liệu máy chủ văn phòng |

### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| E1 | 2 | File bảng tính đang bị khóa hoặc mất kết nối: Lưu tạm vào hàng chờ máy chủ và tự động thử lại sau 1 phút. |

# 6. Đặc tả use case rút gọn

| Mã | Tên use case | Luồng chính tóm tắt |
| --- | --- | --- |
| UC-01 | Nhập mã mời kết nối điện thoại | Nhập mã 8 ký tự (INV-XXXX) do quản trị cấp để điện thoại tự động ghép nối an toàn với máy chủ. |
| UC-02 | Mở khóa sinh trắc học | Chạm vân tay hoặc quét Face ID để mở ứng dụng nhanh trong chưa đầy 1 giây. |
| UC-06 | Tự tối ưu luồng gửi theo mạng | Mạng mạnh gửi ngay, mạng yếu tự nén nhẹ ảnh, mất sóng tự chuyển vào hàng chờ an toàn. |
| UC-11 | Tùy biến mẫu tác vụ nhanh | Bấm đổi tên nút theo thói quen và chạm biểu tượng Đinh ghim để đưa lên vị trí số 1. |
| UC-12 | Cài đặt đường dẫn nhận tin | Dán link Google Sheets cá nhân và bấm nút "Kiểm tra thử" xem kết nối đã thông chưa. |
| UC-14 | Sao lưu cài đặt ra file | Xuất toàn bộ cấu hình ra một file nhỏ cất giữ; khi đổi máy mới chỉ cần nạp lại là dùng ngay. |
| UC-15 | Quản trị mã mời & khóa máy | Quản trị viên mở web tạo mã mời mới và bấm nút khóa máy từ xa nếu nhân viên làm rơi điện thoại. |
| UC-16 | Xem nhật ký lịch sử gửi tin | Mở màn hình Lịch sử xem lại toàn bộ ảnh đã chụp, ngày giờ và số liệu đã gửi thành công. |
| UC-17 | Quản lý thuê bao cá nhân | Người dùng mở mục Tài khoản xem thời hạn bản quyền, chọn gói Tháng (49k) hoặc Năm (499k) và thanh toán tự động gia hạn. |
| UC-18 | Ghi chép chi tiêu bằng giọng nói & ảnh | Nói "Ăn trưa 45k" hoặc chụp hóa đơn, AI tự bóc tách số tiền và danh mục, xem lại 2s rồi lưu sổ thu chi. |
| UC-19 | Tiếp nhận thông tin quan trọng | Thu âm thông tin cuộc gọi/buổi gặp hoặc chụp tài liệu/sách trích xuất chữ OCR, gõ text nhanh, gắn thẻ hashtag `#thong-tin-quan-trong`, `#sach-hay` để tìm kiếm tức thì. |
| UC-20 | Tự động đồng bộ Sheets/Notion cá nhân | Kết nối tài khoản Google một lần, hệ thống tự động ghi mọi khoản chi tiêu và thông tin quan trọng vào file Google Sheets cá nhân có sẵn biểu đồ. |

# 7. User story

## 7.1 Danh sách Epic

| Epic | Tên phân hệ chức năng | Mục tiêu nghiệp vụ | Số story | Ngày công (MD) | Story point |
| --- | --- | --- | --- | --- | --- |
| EP-01 | Đăng ký & Bảo mật thiết bị | BO-05 | 4 | 12 | 16 |
| EP-02 | Thu thập dữ liệu hiện trường (Camera, Voice, Motion) | BO-01 | 5 | 17 | 24 |
| EP-03 | Mã hóa & Truyền thông an toàn | BO-05 | 3 | 10 | 14 |
| EP-04 | Xem lại & Trí tuệ nhân tạo hỗ trợ | BO-02 | 4 | 11 | 15 |
| EP-05 | Thư viện mẫu tác vụ thu thập nhanh | BO-01 | 4 | 7 | 10 |
| EP-06 | Vận hành ngoại tuyến & Sao lưu dữ liệu | BO-01, BO-05 | 4 | 10 | 14 |
| EP-07 | Máy chủ văn phòng & Tự động hóa tích hợp | BO-03, BO-04 | 6 | 21 | 29 |
| EP-08 | Quản lý Thuê bao & Tiện ích Cá nhân (Personal Pro) | BO-06, BO-07, BO-08 | 6 | 12 | 22 |
| **Tổng** | **Toàn bộ nền tảng kép EveSense** | **Đạt 100% KPI (B2B + B2C)** | **36** | **94 MD** | **144** |

## 7.2 Product Backlog

Ưu tiên theo MoSCoW (M – Bắt buộc, S – Nên có, C – Có thể); ước lượng theo dãy Fibonacci (story point). Mỗi story tuân thủ nguyên tắc INVEST và có tiêu chí chấp nhận kiểm thử được:

| Mã | User story (Tôi muốn làm gì?) | Tiêu chí chấp nhận (Given – When – Then) | Ưu tiên | SP | UC / FR |
| --- | --- | --- | --- | --- | --- |
| **EP-01 – Đăng ký & Bảo mật thiết bị** | | | | | |
| US-01 | Là nhân viên, tôi muốn nhập họ tên và phòng ban khi mở app lần đầu để tự động ký danh vào các báo cáo gửi đi. | Cho trước app mở lần đầu, Khi nhập tên và phòng ban rồi bấm Lưu, Thì thông tin được lưu vĩnh viễn trên máy. | M | 3 | UC-01 / FR-01 |
| US-02 | Là người dùng, tôi muốn mở app bằng vân tay hoặc khuôn mặt để vào app cực nhanh trong 1 giây mà vẫn an toàn. | Cho trước app đã bật sinh trắc học, Khi chạm vân tay/quét khuôn mặt, Thì app mở vào màn hình chính trong ≤ 1 giây. | S | 3 | UC-02 / FR-02 |
| US-03 | Là nhân viên, tôi muốn kết nối điện thoại với công ty bằng mã mời ngắn 8 ký tự để không phải cài đặt thông số mạng rắc rối. | Cho trước mã mời hợp lệ (INV-XXXX), Khi nhập mã và bấm Kết nối, Thì điện thoại tự ghép nối an toàn với máy chủ. | M | 5 | UC-01 / FR-03 |
| US-04 | Là người quản trị, tôi muốn app tự khóa nếu nhập sai mã PIN 5 lần để chống kẻ xấu cố tình mò mật khẩu. | Cho trước app đang khóa PIN, Khi nhập sai 5 lần liên tiếp, Thì app tự khóa cứng tạm thời trong 15 phút. | M | 5 | UC-02 / FR-04 |
| **EP-02 – Thu thập dữ liệu hiện trường** | | | | | |
| US-05 | Là nhân viên, tôi muốn mở app là thấy camera chụp ảnh ngay chỉ với 1 chạm để thao tác nhanh ngoài hiện trường. | Cho trước app vừa mở, Khi bấm nút chụp, Thì ảnh được chụp xong ngay trong dưới 0,3 giây. | M | 5 | UC-03 / FR-05 |
| US-06 | Là người dùng, tôi muốn ảnh chụp tự động nắn thẳng và nén nhẹ dưới 300KB để gửi siêu tốc kể cả khi sóng mạng yếu. | Cho trước ảnh vừa chụp bị nghiêng, Khi xử lý xong, Thì ảnh thẳng viền và dung lượng file luôn dưới 300KB. | M | 5 | UC-03 / FR-08 |
| US-07 | Là nhân viên, tôi muốn bấm nút nói tiếng Việt để máy tự chuyển thành chữ để không phải gõ bàn phím điện thoại ngoài đường. | Cho trước nút micro đang nhấn giữ, Khi nói tiếng Việt có dấu, Thì văn bản chuẩn xác được điền vào ô ghi chú. | M | 5 | UC-04 / FR-06 |
| US-08 | Là kỹ sư, tôi muốn lắc mạnh máy 2 cái để gửi báo cáo khẩn cấp khi tay đang bận làm việc. | Cho trước app đang mở, Khi lắc mạnh máy 2 cái liên tiếp, Thì gói tin khẩn cấp được phát đi và máy rung 3 hồi cảnh báo. | S | 5 | UC-05 / FR-07 |
| US-09 | Là người dùng, tôi muốn app tự nhận biết trạng thái mạng để xử lý tối ưu không bao giờ bị đơ màn hình. | Cho trước mạng yếu/chập chờn, Khi bấm gửi, Thì app tự nén tối đa và không làm đứng màn hình chờ tải. | M | 4 | UC-06 / FR-09 |
| **EP-03 – Mã hóa & Truyền thông an toàn** | | | | | |
| US-10 | Là nhân viên, tôi muốn dữ liệu được khóa mã hóa trước khi gửi để bảo vệ an toàn bí mật kinh doanh nội bộ. | Cho trước gói tin phát ra mạng, Khi bắt gói tin kiểm tra, Thì 100% dữ liệu đều được mã hóa bằng chuẩn AES-256. | M | 5 | UC-07 / FR-10 |
| US-11 | Là người dùng cá nhân, tôi muốn gửi thẳng dữ liệu vào Google Sheets riêng để theo dõi công việc riêng. | Cho trước link Google Sheets đã cài, Khi bấm gửi, Thì một dòng mới xuất hiện ngay trên bảng tính cá nhân. | M | 5 | UC-12 / FR-11 |
| US-12 | Là nhân viên, tôi muốn gửi thẳng thông tin/báo cáo về máy chủ công ty để các phòng ban nghiệp vụ nhận được tức thì. | Cho trước máy đã ghép nối công ty, Khi bấm gửi, Thì gói tin chạy thẳng về cổng máy chủ văn phòng an toàn. | M | 4 | UC-07 / FR-12 |
| **EP-04 – Xem lại & Trí tuệ nhân tạo hỗ trợ** | | | | | |
| US-13 | Là người dùng, tôi muốn hiện màn hình xem lại 2 giây trước khi gửi để an tâm đối chiếu thông tin trước khi phát đi. | Cho trước vừa chụp/nói xong, Khi xử lý xong, Thì bảng trượt tóm tắt hiện lên kèm nút Gửi ngay. | M | 3 | UC-10 / FR-13 |
| US-14 | Là người dùng, tôi muốn trí tuệ nhân tạo tự đọc chữ và số trên ảnh để đỡ mất công nhìn ảnh gõ lại từng con số. | Cho trước ảnh tài liệu có chữ/số, Khi quét xong, Thì hệ thống tự bóc tách đúng con số và ngày tháng vào ô tương ứng. | S | 5 | UC-10 / FR-14 |
| US-15 | Là người dùng, tôi muốn chạm tay vào ô số liệu để sửa nhanh nếu cần điều chỉnh trước khi bấm gửi. | Cho trước bảng xem lại đang hiện, Khi chạm vào ô số liệu, Thì bàn phím hiện lên và cho phép sửa đổi trong 1 giây. | M | 4 | UC-10 / FR-15 |
| US-16 | Là người dùng, tôi muốn nghe giọng nói thông báo khi gửi thành công để cất máy vào túi mà không cần nhìn. | Cho trước lệnh gửi thành công, Khi hoàn tất, Thì loa máy phát âm báo tiếng Việt ngắn rõ ràng. | S | 3 | UC-10 / FR-16 |
| **EP-05 – Thư viện mẫu tác vụ thu thập nhanh** | | | | | |
| US-17 | Là người dùng, tôi muốn có sẵn các nút mẫu tác vụ theo từng loại dữ liệu để mở app là có sẵn dùng ngay. | Cho trước app vừa cài đặt xong, Khi vào màn hình chính, Thì có sẵn các nút: Quét ảnh, Giọng nói, Khẩn cấp, Ghi chú. | M | 3 | UC-11 / FR-17 |
| US-18 | Là người dùng, tôi muốn tự đổi tên nút và ghim nút lên đầu màn hình để sắp xếp giao diện theo đúng thói quen của mình. | Cho trước nút tác vụ bất kỳ, Khi chạm giữ và chọn Đổi tên/Ghim, Thì nút đổi tên mới và bay lên vị trí số 1. | M | 3 | UC-11 / FR-18 |
| US-19 | Là người dùng, tôi muốn gán cử chỉ kích hoạt cho từng nút bấm để thao tác siêu nhanh không cần tìm kiếm nút. | Cho trước màn hình cài đặt cử chỉ, Khi gán cử chỉ vào nút tác vụ, Thì thực hiện cử chỉ máy tự kích hoạt nút đó. | S | 2 | UC-05 / FR-19 |
| US-20 | Là người dùng, tôi muốn chia sẻ bộ nút bấm cho đồng nghiệp qua mã QR để đồng nghiệp không phải cài đặt lại. | Cho trước bộ nút bấm hoàn chỉnh, Khi bấm Chia sẻ, Thì ứng dụng tạo mã QR cho máy đồng nghiệp quét dùng ngay. | S | 2 | UC-11 / FR-20 |
| **EP-06 – Vận hành ngoại tuyến & Sao lưu dữ liệu** | | | | | |
| US-21 | Là người dùng, tôi muốn xem lại danh sách các lần gửi trước đây để biết mình đã gửi những thông tin nào. | Cho trước màn hình Lịch sử, Khi mở ra xem, Thì hiển thị đầy đủ ảnh thu nhỏ, thời gian và số liệu đã gửi. | M | 3 | UC-16 / FR-21 |
| US-22 | Là nhân viên, tôi muốn khi mất sóng máy tự cất và tự gửi lại khi có mạng để không bị mất chứng từ khi đi vào hầm. | Cho trước thiết bị mất sóng hoàn toàn, Khi bấm gửi, Thì dữ liệu cất vào máy và tự động gửi bù khi có mạng lại. | M | 5 | UC-13 / FR-22 |
| US-23 | Là người dùng, tôi muốn cập nhật app mới không bị mất các nút bấm cũ để không phải cài đặt lại từ đầu. | Cho trước ứng dụng được cập nhật bản mới, Khi mở lên, Thì toàn bộ dữ liệu và nút bấm cũ vẫn giữ nguyên vẹn. | M | 3 | UC-14 / FR-23 |
| US-24 | Là người dùng, tôi muốn xuất toàn bộ cài đặt ra một file nhỏ cất giữ để khi đổi điện thoại nạp lại là xong ngay. | Cho trước máy đã cấu hình đầy đủ, Khi bấm Xuất file, Thì một file cấu hình nhỏ được tạo ra để lưu trữ an toàn. | S | 3 | UC-14 / FR-24 |
| **EP-07 – Máy chủ văn phòng & Tự động hóa tích hợp** | | | | | |
| US-25 | Là quản trị viên, tôi muốn phần mềm máy chủ văn phòng chạy liên tục 24/7 để đón nhận dữ liệu nhân viên gửi về. | Cho trước máy chủ văn phòng, Khi khởi chạy dịch vụ, Thì máy chủ chạy ngầm ổn định và sẵn sàng nhận kết nối 24/7. | M | 5 | UC-08 / FR-25 |
| US-26 | Là nhân viên phòng ban nghiệp vụ, tôi muốn máy chủ tự điền số liệu vào Excel để không phải ngồi gõ lại từng con số từ ảnh chụp. | Cho trước gói tin giải mã hợp lệ, Khi xử lý xong, Thì một dòng dữ liệu mới tự động xuất hiện trên file Excel trong ≤ 3 giây. | M | 5 | UC-09 / FR-26 |
| US-27 | Là kỹ sư IT, tôi muốn cài đặt phần mềm máy chủ chỉ bằng 1 dòng lệnh để cài đặt nhanh chóng và đơn giản. | Cho trước máy tính văn phòng, Khi gõ 1 dòng lệnh Docker, Thì toàn bộ dịch vụ máy chủ tự cài đặt và chạy ngay. | S | 4 | UC-08 / FR-27 |
| US-28 | Là quản trị viên, tôi muốn máy chủ chặn các gói tin gửi lệch quá 5 phút để chống kẻ xấu gửi lại gói tin cũ phá hoại. | Cho trước gói tin gửi lệch > 5 phút, Khi gửi đến máy chủ, Thì máy chủ tự động từ chối tiếp nhận và ghi nhật ký cảnh báo. | M | 5 | UC-08 / FR-28 |
| US-29 | Là nhân viên phòng ban nghiệp vụ, tôi muốn máy chủ tự động chặn nếu gói tin bị gửi lặp 2 lần để tránh trùng lặp dữ liệu. | Cho trước gói tin có mã Nonce đã nhận, Khi gửi lại lần 2, Thì máy chủ nhận diện trùng lặp và bỏ qua không ghi trùng. | M | 5 | UC-08 / FR-29 |
| US-30 | Là người quản lý, tôi muốn có trang web để xem danh sách máy và khóa máy từ xa để bảo vệ dữ liệu khi mất điện thoại. | Cho trước một máy bị mất, Khi bấm nút Khóa trên trang web, Thì máy chủ lập tức từ chối mọi dữ liệu từ máy đó tức thì. | M | 5 | UC-15 / FR-30 |
| **EP-08 – Quản lý Thuê bao & Tiện ích Cá nhân (Personal Pro)** | | | | | |
| US-31 | Là người dùng cá nhân, tôi muốn mua/gia hạn gói thuê bao theo thời gian (Tháng/Năm) để sử dụng không giới hạn các tính năng bóc tách AI thông minh. | Cho trước màn hình Gói thuê bao, Khi chọn gói và thanh toán thành công, Thì thời hạn dùng được cộng dồn và mở khóa toàn bộ tính năng Pro. | M | 4 | UC-17 / FR-31 |
| US-32 | Là người dùng cá nhân, tôi muốn bấm nói một câu tiếng Việt tự nhiên để ghi chép chi tiêu mà không phải gõ phím rườm rà. | Cho trước nút micro chi tiêu đang nhấn giữ, Khi nói 'Ăn trưa 45k', Thì hệ thống tự điền 45.000 đ vào danh mục Ăn uống trong ≤ 1 giây. | M | 4 | UC-18 / FR-32 |
| US-33 | Là người dùng cá nhân, tôi muốn chụp ảnh hóa đơn mua sắm để máy tự động bóc tách tổng tiền và lưu vào sổ chi tiêu. | Cho trước ảnh chụp hóa đơn rõ nét, Khi quét xong, Thì hệ thống tự nhận diện đúng tổng số tiền thanh toán với độ chính xác ≥ 90%. | M | 4 | UC-18 / FR-32 |
| US-34 | Là người dùng cá nhân, tôi muốn thu âm giọng nói hoặc gõ text nhanh để tiếp nhận thông tin quan trọng phát sinh bất chợt trong 2 giây. | Cho trước khi phát sinh thông tin quan trọng, Khi nói hoặc gõ text ngắn rồi bấm lưu, Thì ghi chú được lưu vào kho thông tin quan trọng kèm định dạng Markdown. | M | 3 | UC-19 / FR-33, 34 |
| US-35 | Là người dùng cá nhân, tôi muốn chụp ảnh tài liệu/sách hay để máy tự trích xuất chữ tiếng Việt và gắn hashtag tìm kiếm. | Cho trước camera chụp một tài liệu/sách hay, Khi chụp xong, Thì toàn bộ chữ tiếng Việt được trích xuất thành văn bản gõ máy có dấu. | S | 3 | UC-19 / FR-33, 34 |
| US-36 | Là người dùng cá nhân, tôi muốn dữ liệu chi tiêu và thông tin quan trọng tự động đồng bộ vào Google Sheets riêng để tiện theo dõi trên máy tính. | Cho trước tài khoản Google đã liên kết, Khi bấm lưu chi tiêu/thông tin, Thì dòng bản ghi xuất hiện ngay trên file Google Sheets cá nhân trong ≤ 2 giây. | M | 4 | UC-20 / FR-35 |

## 7.3 Kế hoạch phát hành dự kiến (6 sprint × 2–3 tuần)

Dự án được phân bổ thực hiện trong **6 đợt làm việc (Sprint)**, tương ứng tổng quy mô hoàn chỉnh **94 ngày công (144 Story Points)**:

| Sprint | Thời gian dự kiến | Mục tiêu và hạng mục bàn giao | Số story | Ngày công | Story point |
| --- | --- | --- | --- | --- | --- |
| **Sprint 1** | 01/12/2026 – 20/12/2026 | Khung ứng dụng di động; Camera quét nắn viền và nén ảnh dưới 300KB (US-01, 05, 06, 23) | 4 | 14 MD | 16 |
| **Sprint 2** | 21/12/2026 – 10/01/2027 | Thu âm giọng nói tiếng Việt; Cử chỉ lắc máy khẩn cấp; Màn hình xem lại nhanh (US-07, 08, 13, 15) | 4 | 15 MD | 17 |
| **Sprint 3** | 11/01/2027 – 31/01/2027 | Thư viện mẫu tác vụ; Gửi Google Sheets; Nhận biết mạng; **Module Tiếp nhận Thông tin Quan trọng & Ghi chú Markdown** (US-09, 11, 17, 18, 19, 34, 35) | 7 | 16 MD | 22 |
| **Sprint 4** | 01/02/2027 – 20/02/2027 | Vận hành ngoại tuyến; Đồng bộ gửi bù; **Module Ghi chép Chi tiêu thông minh bằng Giọng nói & Hóa đơn** (US-16, 20, 21, 22, 24, 32, 33) | 7 | 16 MD | 24 |
| **Sprint 5** | 21/02/2027 – 10/03/2027 | Máy chủ văn phòng 24/7; Mã hóa AES-256; Kiểm tra lệch giờ 5p; **Cổng quản lý thuê bao cá nhân theo thời gian & StoreKit** (US-10, 12, 25, 27, 28, 29, 31) | 7 | 17 MD | 32 |
| **Sprint 6** | 11/03/2027 – 31/03/2027 | Điền Excel công ty; Mã mời 8 ký tự; Quản trị từ xa; **Đồng bộ Google Sheets/Notion cá nhân & Nghiệm thu toàn diện** (US-02, 03, 04, 14, 26, 30, 36) | 7 | 16 MD | 33 |
| **Tổng** | **4 tháng triển khai** | **Bàn giao trọn gói nền tảng kép EveSense (Enterprise & Personal Pro) đưa vào vận hành chính thức** | **36** | **94 MD** | **144** |

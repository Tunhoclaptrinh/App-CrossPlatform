**DỰ ÁN EVESENSE**

Dự án: Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense

**SRS**

Đặc tả Yêu cầu Phần mềm (Software Requirements Specification) — EveSense (Gói Cá nhân & Gói Doanh nghiệp)

| Mã tài liệu | ES-AUTO-SRS-01 |
| --- | --- |
| Phiên bản | 1.1 |
| Ngày phát hành | 20/11/2026 |
| Trạng thái | Dự thảo hoàn thiện – chờ phê duyệt |
| Người soạn thảo | Chuyên viên Phân tích nghiệp vụ (BA) – Nhóm dự án EveSense |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 15/11/2026 | BA | Khởi tạo theo cấu trúc IEEE 830 / ISO/IEC/IEEE 29148 |
| 1.0 | 20/11/2026 | BA | Hoàn thiện yêu cầu chức năng, phi chức năng, mô hình dữ liệu và ma trận truy vết |
| 1.1 | 20/11/2026 | BA | Chuẩn hóa đặc tả kỹ thuật theo 2 gói sản phẩm: Gói Cá nhân (thuê bao theo thời gian: chi tiêu, tiếp nhận thông tin quan trọng) và Gói Doanh nghiệp (kết nối máy chủ văn phòng Gateway, tự động hóa báo cáo hiện trường) |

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

## 1.1 Mục đích

Tài liệu đặc tả đầy đủ những gì phần mềm EveSense phải thực hiện (yêu cầu chức năng) và phải đạt được (hiệu năng, an toàn, bảo mật, ràng buộc), làm căn cứ kỹ thuật chính thức giữa doanh nghiệp, khách hàng và đội ngũ phát triển. Người đọc chính: quản lý dự án, kiến trúc sư phần mềm, lập trình viên di động, lập trình viên backend, kiểm thử viên (QA/QC) và đại diện nghiệp vụ.

## 1.2 Phạm vi sản phẩm

EveSense được triển khai và đóng gói thành **2 gói sản phẩm chính**:
1. **Gói Cá nhân (Personal Plan):** Phục vụ người dùng cá nhân mua tài khoản thuê bao theo thời gian (tháng, quý, năm); tích hợp Trợ lý ghi chép chi tiêu thông minh (Smart Expense Tracker) và Trợ lý tiếp nhận thông tin quan trọng (Important Information Capture); tự động đồng bộ vào Google Sheets riêng, Notion hoặc lưu trữ bảo mật cục bộ (Local Vault).
2. **Gói Doanh nghiệp (Enterprise Plan):** Dành cho doanh nghiệp trang bị cho nhân viên hiện trường (thu thập ảnh nắn viền, giọng nói, lắc máy khẩn cấp); kết nối an toàn với máy chủ văn phòng (Central Gateway 24/7) qua mã mời 8 ký tự, tự động phân luồng dữ liệu vào bảng tính Excel nội bộ và trang web quản trị thiết bị tập trung.

Phạm vi chi tiết theo BRD ES-AUTO-BRD-01 v1.1, mục 4.

## 1.3 Thuật ngữ và viết tắt

| Thuật ngữ | Giải thích |
| --- | --- |
| FR / NFR | Functional / Non-functional Requirement – Yêu cầu chức năng / phi chức năng |
| Smart Scanner | Tính năng camera thông minh tự tìm viền tài liệu/hóa đơn, nắn thẳng góc nghiêng và làm nét chữ |
| Speech-to-Text | Nhận diện giọng nói tiếng Việt và chuyển thành văn bản gõ máy chuẩn xác có dấu |
| Expense Tracker | Module ghi chép và phân tích chi tiêu cá nhân thông minh bằng Giọng nói, Ảnh chụp hóa đơn, Text |
| Important Information Capture | Module tiếp nhận thông tin quan trọng, cuộc gọi, buổi gặp, trích dẫn sách tức thì trong 2 giây |
| Subscription | Mô hình tài khoản thuê bao trả phí theo thời gian (Tháng / Quý / Năm) |
| Offline-First | Kiến trúc ưu tiên ngoại tuyến: mất mạng vẫn lưu trữ an toàn, có mạng tự gửi bù ngầm |
| AES-256 | Chuẩn mã hóa dữ liệu cao cấp của chính phủ Hoa Kỳ, bảo vệ dữ liệu truyền qua Internet |
| HMAC-SHA256 | Chữ ký số gắn vào gói tin để kiểm tra tính toàn vẹn, chống bị sửa đổi dữ liệu |
| Nonce | Mã số ngẫu nhiên dùng 1 lần duy nhất gắn vào gói tin để phòng chống gửi lặp dữ liệu |
| Central Gateway | Phần mềm máy chủ tiếp nhận dữ liệu 24/7 đặt tại văn phòng công ty |
| Local Vault | Vùng nhớ an toàn mã hóa riêng trên điện thoại lưu trữ thông tin cá nhân của người dùng |
| RBAC | Role-Based Access Control – Phân quyền truy cập theo vai trò |
| p95 | Phân vị 95: 95% số yêu cầu có thời gian phản hồi không vượt quá giá trị nêu |

## 1.4 Tài liệu tham chiếu

- Business Case ES-AUTO-BC-01 v1.1
- BRD ES-AUTO-BRD-01 v1.1
- FRS ES-AUTO-FRS-01 v1.1 (đặc tả chi tiết chức năng)
- Use case & User story ES-AUTO-UC-01 v1.1
- Tiêu chuẩn IEEE Std 830-1998; ISO/IEC/IEEE 29148:2018
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân

## 1.5 Tổng quan tài liệu

Mục 2 mô tả tổng quan sản phẩm; mục 3 đặc tả các yêu cầu cụ thể (giao diện, chức năng, phi chức năng); mục 4 gồm mô hình dữ liệu mức khái niệm (ERD) và ma trận truy vết BR → FR → UC.

# 2. Mô tả tổng quan

## 2.1 Bối cảnh sản phẩm

EveSense là hệ thống ghi nhận dữ liệu thông minh đa phương thức phục vụ song song hai nhu cầu: tự động hóa báo cáo hiện trường cho doanh nghiệp và quản lý chi tiêu & tiếp nhận thông tin quan trọng cá nhân cho người dùng trả phí theo thời gian.

### 2.1.1 Sơ đồ Ngữ cảnh Hệ thống (System Context Diagram — C4 Context)

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/System_Context_EveSense.drawio](drawio/System_Context_EveSense.drawio)

```mermaid
flowchart TD
    subgraph Users["CÁC TÁC NHÂN CON NGƯỜI (HUMAN ACTORS)"]
        A1["Người dùng Cá nhân (Prosumer, Freelancer, Chủ hộ)"]
        A2["Nhân viên Hiện trường (Bán hàng, Kỹ thuật, Kho)"]
        A3["Các phòng ban nghiệp vụ (Business Departments)"]
        A4["Quản trị viên Hệ thống IT (System Administrator)"]
    end

    SYS["HỆ THỐNG EVESENSE (GÓI CÁ NHÂN & GÓI DOANH NGHIỆP)
    + Thu nhận đa phương thức 1-chạm (Ảnh nắn viền, Bấm nói, Lắc máy)
    + Gói Cá nhân: Bóc tách chi tiêu & Lưu Drive/Sheets/Notion
    + Gói Doanh nghiệp: Mã hóa AES-256 + HMAC & Gateway phân luồng ERP/n8n"]

    subgraph Systems["CÁC HỆ THỐNG BÊN NGOÀI (EXTERNAL SYSTEMS)"]
        S1["Động cơ AI Multimodal / OCR (Gemini / Claude API)"]
        S2["Đích lưu trữ Cloud Cá nhân (Google Drive / Sheets / Notion API)"]
        S3["Quy trình Tự động hóa Nội bộ (n8n / Webhook Engine)"]
        S4["Hệ thống Quản trị & ERP Doanh nghiệp (Excel / ERP)"]
        S5["Cổng Thanh toán & Bản quyền (Apple StoreKit / VietQR)"]
    end

    A1 -- "Ghi chép chi tiêu (ảnh/voice), thông tin quan trọng 2s" --> SYS
    A2 -- "Ảnh hiện trường (<300KB), voice tiếng Việt, lắc máy khẩn" --> SYS
    A3 -- "Rà soát số liệu tự động điền, đối soát bằng chứng" --> SYS
    A4 -- "Cấp mã mời INV-XXXX, Web Admin giám sát & Khóa máy từ xa" --> SYS

    SYS <--> S1
    SYS --> S2
    SYS --> S3
    SYS --> S4
    SYS <--> S5

    classDef centralSys fill:#f8fafc,stroke:#1e293b,stroke-width:2.5px,color:#0f172a,font-weight:bold;
    classDef actorBox fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef extSysBox fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef containerBox fill:#f1f5f9,stroke:#cbd5e1,stroke-width:1.5px,stroke-dasharray: 4 4,color:#0f172a;

    class SYS centralSys;
    class Users,Systems containerBox;
    class A1,A2,A3,A4 actorBox;
    class S1,S2,S3,S4,S5 extSysBox;
```

*Hình 1 – Sơ đồ Ngữ cảnh Hệ thống EveSense (C4 Context Diagram)*

---

### 2.1.2 Sơ đồ Kiến trúc Bối cảnh 3 Phân hệ (Architecture & Tiers)

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/03_SRS_EveSense_diagram_03.drawio](drawio/03_SRS_EveSense_diagram_03.drawio)

```mermaid
flowchart TD
    subgraph P1["PHẦN 1: ỨNG DỤNG DI ĐỘNG EVESENSE (IPHONE / ANDROID)"]
        A["1. Chụp ảnh tự nắn viền & OCR bóc tách tài liệu/hiện trường"]
        B["2. Bấm nói tiếng Việt 1-chạm (báo cáo, ghi chú, chi tiêu)"]
        C["3. Lắc điện thoại phát lệnh cảnh báo khẩn cấp"]
        D["4. Bộ chọn xử lý nhanh tại chỗ hoặc gọi AI"]
        E["5. Màn hình xem lại 2s trước khi lưu/gửi"]
        F["6. Hàng đợi tự lưu tạm & gửi bù khi mất sóng (Offline-First)"]
        F2["7. Cài đặt thiết bị & Kho bảo mật Local Vault"]
    end

    subgraph P2["PHẦN 2: MÁY CHỦ TIẾP NHẬN TẠI VĂN PHÒNG (GATEWAY & QUẢN TRỊ)"]
        G["Khóa mã hóa AES-256 & Ký số HMAC"]
        H["Cổng máy chủ văn phòng 24/7 (HTTPS Gateway)"]
        I["Kiểm tra độ trễ < 5p & Chống gửi lặp (Nonce)"]
        J["Động cơ giải mã an toàn AES-256 & Phân luồng"]
        K["Trang web quản trị thiết bị & Khóa máy từ xa"]
    end

    subgraph P3["PHẦN 3: HỆ THỐNG ĐÍCH & ĐỒNG BỘ DỮ LIỆU (DESTINATIONS & CLOUD)"]
        L["Google Drive / Google Sheets / Notion cá nhân"]
        M["Quản lý hạn dùng thuê bao & Bản quyền Pro (Tháng/Năm)"]
        N["Quy trình tự động hóa nghiệp vụ nội bộ (n8n)"]
        O["Dịch vụ AI Multimodal & Bóc tách OCR nâng cao"]
        P["Bảng tính Excel & Hệ thống ERP doanh nghiệp"]
        Q["Nhật ký giám sát an ninh & Cảnh báo xâm nhập"]
    end

    A & B & C --> D --> E
    E -- "Gói Doanh nghiệp (AES-256 + HMAC)" --> G --> H --> I --> J
    J --> P & N
    J -. "AI bóc tách" .-> O
    E -- "Gói Cá nhân (Đồng bộ trực tiếp)" --> L
    M -. "Xác thực bản quyền" .-> P1
    K -. "Mã mời INV-XXXX & Khóa từ xa" .-> F2

    classDef slateBox fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef containerBox fill:#f8fafc,stroke:#cbd5e1,stroke-width:1.5px,stroke-dasharray: 4 4,color:#0f172a;
    class P1,P2,P3 containerBox;
    class A,B,C,D,E,F,F2,G,H,I,J,K,L,M,N,O,P,Q slateBox;
```

*Hình 2 – Sơ đồ kiến trúc bối cảnh 3 phần hệ thống EveSense (Điện thoại - Gateway văn phòng - Đích lưu trữ)*

## 2.2 Chức năng chính

| Phân hệ | Chức năng chính |
| --- | --- |
| Ứng dụng di động (Dùng chung) | Quét ảnh nắn viền tự động; thu âm tiếng Việt chuyển thành chữ; cử chỉ lắc máy; màn hình xem lại 2 giây; lưu ngoại tuyến và đồng bộ ngầm; thư viện mẫu tác vụ thu thập nhanh; hỗ trợ Dark Mode |
| Phân hệ Cá nhân & Thuê bao (Personal Pro) | Quản lý hạn dùng thuê bao theo thời gian (Tháng/Năm); AI bóc tách số tiền và danh mục chi tiêu tự động; tiếp nhận thông tin quan trọng qua giọng nói, ảnh OCR và text; gắn nhãn hashtag; đồng bộ Google Sheets/Notion cá nhân; lưu trữ bảo mật Local Vault |
| Phân hệ Doanh nghiệp (Enterprise) | Mã hóa AES-256 kèm HMAC-SHA256; Cổng đón nhận 24/7; kiểm tra độ trễ < 5 phút; kiểm tra chống gửi lặp; giải mã dữ liệu; tự động phân luồng và điền số liệu vào Excel công ty; trang web quản trị thiết bị và khóa máy từ xa |

## 2.3 Đặc điểm người dùng

| Nhóm người dùng | Mô tả | Kỹ năng CNTT | Tần suất sử dụng |
| --- | --- | --- | --- |
| Người dùng cá nhân (Personal Pro) | Người mua tài khoản thuê bao theo thời gian để ghi chép chi tiêu, tiếp nhận thông tin quan trọng trong công việc và đời sống | Cơ bản, dùng điện thoại | Hàng ngày, nhiều lần/ngày |
| Nhân viên hiện trường | Nhân viên kinh doanh, giao nhận, kỹ thuật viên, thủ kho gửi chứng từ về công ty | Cơ bản, dùng điện thoại | Liên tục hàng ngày |
| Các phòng ban nghiệp vụ | Tiếp nhận dữ liệu doanh nghiệp, rà soát bảng tính tự động | Trung bình, dùng máy tính | Hàng ngày |
| Quản trị viên IT | Vận hành máy chủ văn phòng, quản lý danh sách thiết bị | Khá, quản trị hệ thống | Hàng tuần hoặc khi có sự cố |

## 2.4 Ràng buộc

- Giao diện tiếng Việt chuẩn mực; hỗ trợ chuyển đổi tiếng Anh; múi giờ GMT+7; định dạng tiền tệ VND.
- Mọi gói tin trước khi gửi qua Internet bắt buộc phải mã hóa bằng chuẩn AES-256 và ký số HMAC-SHA256.
- Kích thước file ảnh chụp sau khi nén bắt buộc dưới 300KB.
- Triển khai máy chủ nội bộ hoặc Docker container trên hạ tầng máy tính văn phòng; kinh phí và tiến độ theo Business Case.

## 2.5 Giả định và phụ thuộc

- Nhân viên sử dụng điện thoại thông minh chạy iOS 15+ hoặc Android 10+ có camera hoạt động tốt.
- Bộ phận máy chủ văn phòng có máy tính kết nối Internet ổn định và có nguồn điện liên tục.
- Nhận diện giọng nói phụ thuộc vào bộ nhận dạng tiếng Việt của hệ điều hành điện thoại (Apple Speech / Google Voice).

# 3. Yêu cầu cụ thể

## 3.1 Yêu cầu giao diện ngoài

### 3.1.1 Giao diện người dùng

- **Ứng dụng di động:** Thiết kế tối ưu cho thao tác 1 tay; nút bấm to rõ (≥ 48×48 px); màn hình chính mở camera tức thì; các nút tác vụ có màu sắc phân biệt rõ ràng; hỗ trợ Dark Mode.
- **Trang web quản trị văn phòng:** Giao diện web trực quan, hiển thị danh sách thiết bị đang kết nối, thời gian gửi tin gần nhất và nút bấm khóa thiết bị nổi bật bằng màu đỏ.

### 3.1.2 Giao diện phần cứng

- Camera điện thoại có độ phân giải tối thiểu 8MP hỗ trợ lấy nét tự động và đèn flash.
- Cảm biến gia tốc chuyển động (Accelerometer) trên điện thoại hỗ trợ nhận diện cử chỉ lắc máy.
- Cảm biến sinh trắc học vân tay (Touch ID / Fingerprint) hoặc nhận diện khuôn mặt (Face ID).

### 3.1.3 Giao diện phần mềm

| Hệ thống ngoài | Mục đích | Phương thức giao tiếp |
| --- | --- | --- |
| Google Sheets API | Gửi thẳng dữ liệu vào bảng tính cá nhân | REST API, HTTPS, OAuth 2.0 |
| Dịch vụ nhận dạng giọng nói | Chuyển tiếng Việt thành văn bản | Native Platform API (iOS Speech / Android Speech) |
| Trí tuệ nhân tạo OCR | Đọc chữ và số trên ảnh chụp | REST API, HTTPS |
| Phần mềm tự động hóa (n8n/Make) | Phân phối dữ liệu vào hệ thống công ty | Webhook, JSON, HTTPS |

### 3.1.4 Giao diện truyền thông

- Toàn bộ giao tiếp mạng sử dụng giao thức bảo mật HTTPS (TLS 1.3).
- Dữ liệu gói tin được đóng gói theo định dạng chuẩn JSON và mã hóa nhị phân an toàn.

## 3.2 Yêu cầu chức năng

Mỗi yêu cầu có mã định danh duy nhất (FR-01 đến FR-30), truy vết về yêu cầu nghiệp vụ (BR) trong BRD:

| Mã | Yêu cầu chức năng chi tiết | Nguồn (BR) | Ưu tiên |
| --- | --- | --- | --- |
| **3.2.1 Đăng ký & Bảo mật thiết bị** | | | |
| FR-01 | Hệ thống phải cho phép nhân viên đăng ký thông tin người dùng (họ tên, phòng ban) khi mở app lần đầu. | BR-10 | M |
| FR-02 | Hệ thống phải hỗ trợ mở khóa app bằng sinh trắc học (vân tay / khuôn mặt) để truy cập nhanh. | BR-10 | M |
| FR-03 | Hệ thống phải cho phép kết nối điện thoại với máy chủ công ty bằng mã mời ngắn 8 ký tự (INV-XXXX). | BR-14 | M |
| FR-04 | Hệ thống phải tự động khóa tạm thời 15 phút nếu người dùng nhập sai mã PIN quá 5 lần liên tiếp. | BR-10 | M |
| **3.2.2 Thu thập dữ liệu hiện trường (Camera, Giọng nói, Cử chỉ)** | | | |
| FR-05 | Hệ thống phải cung cấp camera thông minh tự bắt viền tài liệu, nắn thẳng góc nghiêng và làm nét chữ. | BR-01 | M |
| FR-06 | Hệ thống phải hỗ trợ thu âm giọng nói tiếng Việt tự nhiên và chuyển thành văn bản chuẩn xác có dấu. | BR-02 | M |
| FR-07 | Hệ thống phải phát hiện cử chỉ lắc mạnh điện thoại 2 cái liên tiếp để gửi báo cáo khẩn cấp. | BR-03 | M |
| FR-08 | Hệ thống phải tự động nén nhẹ dung lượng file ảnh xuống dưới 300KB trước khi truyền tải. | BR-01 | M |
| FR-09 | Hệ thống phải tự nhận biết trạng thái kết nối mạng (mạnh, yếu, mất sóng) để tối ưu luồng xử lý. | BR-05 | M |
| **3.2.3 Mã hóa & Truyền thông an toàn** | | | |
| FR-10 | Hệ thống phải mã hóa toàn bộ dữ liệu gói tin bằng chuẩn AES-256 kèm chữ ký số HMAC-SHA256 trước khi gửi. | BR-07, BR-08 | M |
| FR-11 | Hệ thống phải cho phép gửi thẳng dữ liệu vào bảng tính Google Sheets cá nhân qua đường dẫn webhook. | BR-06 | M |
| FR-12 | Hệ thống phải truyền gói tin an toàn về máy chủ tiếp nhận tại văn phòng qua kênh HTTPS. | BR-07 | M |
| **3.2.4 Xem lại & Trí tuệ nhân tạo hỗ trợ** | | | |
| FR-13 | Hệ thống phải hiển thị màn hình xem lại tóm tắt trong 2 giây trước khi phát lệnh gửi chính thức. | BR-04 | M |
| FR-14 | Hệ thống phải tự động bóc tách các trường thông tin trọng yếu (con số, ngày tháng, tên định danh) từ ảnh/giọng nói. | BR-04 | S |
| FR-15 | Hệ thống phải cho phép chạm tay trực tiếp vào ô số liệu hoặc câu chữ để sửa đổi nhanh trước khi gửi. | BR-04 | M |
| FR-16 | Hệ thống nên phát âm báo phản hồi bằng giọng nói tiếng Việt ngắn khi tác vụ hoàn thành. | BR-15 | S |
| **3.2.5 Thư viện mẫu tác vụ thu thập nhanh** | | | |
| FR-17 | Hệ thống phải cung cấp sẵn thư viện mẫu nút tác vụ (Quét ảnh, Giọng nói, Khẩn cấp, Ghi chú số liệu). | BR-06 | M |
| FR-18 | Hệ thống phải cho phép người dùng đổi tên nút bấm và ghim nút ưu tiên lên vị trí số 1 trên màn hình. | BR-06 | M |
| FR-19 | Hệ thống phải cho phép gán cử chỉ chuyển động vào nút tác vụ mong muốn (lắc máy, chạm đúp). | BR-03 | S |
| FR-20 | Hệ thống phải cho phép chia sẻ bộ mẫu nút bấm cho đồng nghiệp qua mã QR hoặc đường link cấu hình. | BR-06 | S |
| **3.2.6 Vận hành ngoại tuyến & Sao lưu dữ liệu** | | | |
| FR-21 | Hệ thống phải lưu nhật ký lịch sử các lần gửi tin trong bộ nhớ an toàn của máy điện thoại. | BR-05 | M |
| FR-22 | Hệ thống phải tự động cất dữ liệu khi mất sóng mạng và tự âm thầm gửi bù ngầm khi có mạng trở lại. | BR-05 | M |
| FR-23 | Hệ thống bắt buộc phải bảo toàn nguyên vẹn toàn bộ cài đặt và danh mục nút bấm khi nâng cấp ứng dụng. | BR-16 | M |
| FR-24 | Hệ thống phải cho phép xuất và nạp file sao lưu cài đặt ra bên ngoài khi đổi thiết bị mới. | BR-16 | S |
| **3.2.7 Cổng máy chủ văn phòng & Tự động hóa tích hợp** | | | |
| FR-25 | Máy chủ tiếp nhận văn phòng phải hoạt động liên tục 24/7 để tiếp nhận gói tin từ các thiết bị di động. | BR-11 | M |
| FR-26 | Máy chủ phải tự động giải mã và điền số liệu vào đúng các cột trong bảng tính Excel / Google Sheets dưới 3 giây. | BR-12 | M |
| FR-27 | Hệ thống phải đóng gói bộ cài đặt máy chủ văn phòng trọn gói, hỗ trợ khởi chạy bằng 1 dòng lệnh (Docker). | BR-11 | S |
| FR-28 | Máy chủ phải kiểm tra độ trễ thời gian gói tin (không lệch quá 5 phút so với đồng hồ thực tế). | BR-09 | M |
| FR-29 | Máy chủ phải kiểm tra mã Nonce duy nhất để chặn đứng các gói tin gửi lặp lại trong vòng 5 phút. | BR-09 | M |
| FR-30 | Hệ thống phải cung cấp trang web quản trị danh sách thiết bị và hỗ trợ nút bấm khóa thiết bị từ xa tức thì. | BR-13 | M |
| **3.2.8 Nghiệp vụ Cá nhân & Quản lý Thuê bao (Personal Pro & Subscription)** | | | |
| FR-31 | Hệ thống phải hỗ trợ quản lý gói thuê bao cá nhân theo thời gian (Trial 14 ngày, Gói Tháng, Gói Quý, Gói Năm) và kiểm tra hạn sử dụng khi mở app. | BR-18 | M |
| FR-32 | Hệ thống phải tự động bóc tách số tiền (VND), danh mục chi tiêu và thời gian từ câu nói tiếng Việt ("Ăn trưa 45k", "Đổ xăng 80k") hoặc ảnh chụp hóa đơn để điền vào Sổ chi tiêu cá nhân. | BR-19 | M |
| FR-33 | Hệ thống phải hỗ trợ tiếp nhận thông tin quan trọng tức thì qua giọng nói (Voice memo chuyển văn bản) và chụp ảnh tài liệu/chứng từ/sách trích xuất chữ (OCR). | BR-20 | M |
| FR-34 | Hệ thống phải hỗ trợ ghi chú văn bản nhanh (Quick Rich Text Note) với định dạng Markdown và gắn thẻ hashtag (#chi-tieu, #thong-tin-quan-trong, #sach-hay). | BR-20, BR-21 | M |
| FR-35 | Hệ thống phải cho phép người dùng cá nhân đẩy tự động dữ liệu chi tiêu và thông tin quan trọng vào bảng tính Google Sheets riêng hoặc Notion theo mẫu định sẵn. | BR-22 | M |
| FR-36 | Hệ thống phải hỗ trợ chuyển đổi mượt mà giữa Chế độ Doanh nghiệp (Enterprise Mode) và Chế độ Cá nhân (Personal Pro Mode). | BR-24 | S |


### 3.2.1 UC-01: Nhập mã mời kết nối điện thoại với máy chủ văn phòng

| Tác nhân chính | Nhân viên hiện trường / Mọi người dùng mới |
| --- | --- |
| Tác nhân phụ | Cổng tiếp nhận văn phòng (Central Gateway) |
| Mô tả | Người dùng kết nối điện thoại an toàn với máy chủ văn phòng bằng mã mời 8 ký tự do quản trị viên cấp, không cần cấu hình kỹ thuật phức tạp. |
| Mức ưu tiên / Tần suất | Cao / 1 lần khi cài đặt máy mới |
| Truy vết | BR-14; FR-03; US-01 |
| Tiền điều kiện | Ứng dụng đã cài đặt; người dùng nhận được mã mời (INV-XXXX). |
| Kích hoạt | Người dùng mở app lần đầu và chọn "Ghép nối thiết bị". |
| Hậu điều kiện thành công | Thiết bị được kết nối an toàn với máy chủ công ty, nhận khóa mã hóa riêng. |
| Hậu điều kiện thất bại | Báo lỗi mã không hợp lệ; giữ nguyên màn hình chờ ghép nối. |
| Quan hệ | Tiền đề cho toàn bộ các tác vụ gửi dữ liệu. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Mở ứng dụng lần đầu, chọn "Ghép nối thiết bị" | Hiển thị ô nhập mã mời 8 ký tự hoặc nút quét mã QR |
| 2 | Nhập mã mời 8 ký tự (hoặc quét QR do IT gửi) | Gửi mã xác thực lên máy chủ văn phòng để kiểm tra |
| 3 | – | Máy chủ kiểm tra mã hợp lệ, tự động cấp khóa mật mã hóa riêng và tên định danh thiết bị |
| 4 | – | Hiển thị chấm xanh "Đã kết nối máy chủ công ty", chuyển sang màn hình chính |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Quét mã QR: Người dùng bấm biểu tượng QR để quét nhanh mã cấu hình từ màn hình máy tính của IT. |
| E1 | 3 | Mã mời hết hạn hoặc sai: Hiển thị thông báo "Mã mời không tồn tại hoặc đã hết hạn", yêu cầu liên hệ IT. |
| E2 | 3 | Máy chủ mất mạng: Hiển thị "Không tìm thấy máy chủ văn phòng, vui lòng kiểm tra Wifi/4G". |

---

### 3.2.2 UC-02: Mở khóa ứng dụng bằng sinh trắc học

| Tác nhân chính | Mọi người dùng |
| --- | --- |
| Tác nhân phụ | Cảm biến sinh trắc học hệ điều hành (Touch ID / Face ID / Fingerprint) |
| Mô tả | Người dùng mở khóa nhanh ứng dụng bằng vân tay hoặc nhận diện khuôn mặt dưới 1 giây để thực hiện tác vụ tức thì. |
| Mức ưu tiên / Tần suất | Cao / Mỗi khi mở lại ứng dụng |
| Truy vết | BR-10; FR-02, FR-04; US-02 |
| Tiền điều kiện | Thiết bị đã cài đặt mã PIN và đăng ký sinh trắc học trên điện thoại. |
| Kích hoạt | Người dùng bấm mở icon ứng dụng EveSense. |
| Hậu điều kiện thành công | Ứng dụng mở khóa và chuyển thẳng vào màn hình làm việc chính. |
| Hậu điều kiện thất bại | Ứng dụng yêu cầu nhập mã PIN dự phòng; khóa 15 phút nếu sai quá 5 lần. |
| Quan hệ | Bảo vệ an toàn ứng dụng trước mọi truy cập trái phép. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm mở biểu tượng ứng dụng EveSense | Hiển thị màn hình khóa và tự động kích hoạt cảm biến sinh trắc học |
| 2 | Chạm vân tay hoặc hướng mặt vào camera | Cảm biến đối chiếu dữ liệu sinh trắc học |
| 3 | – | Xác thực thành công: Mở khóa ứng dụng trong ≤ 0,5 giây, sẵn sàng ghi nhận dữ liệu |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Dùng mã PIN: Người dùng chọn "Nhập mã PIN dự phòng" và gõ 6 chữ số bí mật để mở khóa. |
| E1 | 2 | Vân tay/Khuôn mặt không khớp 3 lần: Chuyển sang yêu cầu nhập mã PIN dự phòng. |
| E2 | A1 | Nhập sai mã PIN 5 lần liên tiếp: Tự động khóa ứng dụng 15 phút để phòng chống kẻ gian dò mã. |

---

### 3.2.3 UC-03: Quét ảnh thông minh tự nắn viền và làm nhẹ ảnh

| Tác nhân chính | Nhân viên hiện trường / Mọi người dùng |
| --- | --- |
| Tác nhân phụ | Dịch vụ AI OCR / Xử lý hình ảnh |
| Mô tả | Người dùng hướng camera vào tài liệu hoặc đối tượng, ứng dụng tự động phát hiện 4 góc, nắn thẳng ảnh và nén file dưới 300KB. |
| Mức ưu tiên / Tần suất | Cao / ~50–100 lần/ngày/nhân viên |
| Truy vết | BR-01; FR-05, FR-08; US-05, US-06 |
| Tiền điều kiện | Ứng dụng đã được cấp quyền truy cập Camera. |
| Kích hoạt | Người dùng mở app hoặc chọn nút tác vụ Quét ảnh. |
| Hậu điều kiện thành công | Ảnh được nắn thẳng, nén nhẹ dưới 300KB và hiển thị trên màn hình xem lại tóm tắt (UC-10). |
| Hậu điều kiện thất bại | Không chụp được ảnh; camera giữ nguyên trạng thái chờ. |
| Quan hệ | «include» UC-10 Xem lại trước khi bấm gửi. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Mở ứng dụng hoặc chạm nút Quét ảnh | Khởi động camera toàn màn hình trong ≤ 0,3 giây, hiển thị khung ngắm xanh |
| 2 | Hướng camera vào tài liệu / đối tượng | Tự động phát hiện 4 góc cạnh, khử độ nghiêng và tối ưu độ nét |
| 3 | Bấm nút tròn to [Chụp] | Chụp ảnh, nắn phẳng góc nghiêng, tự nén dung lượng file xuống < 300KB |
| 4 | – | Phát 1 nhịp rung nhẹ, tự động chuyển sang màn hình xem lại tóm tắt (UC-10) |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Môi trường thiếu sáng: Người dùng chạm nút Đèn pin để bật flash trợ sáng. |
| E1 | 1 | Chưa cấp quyền Camera: Hiển thị thông báo lỗi `ERR_CAM_01` kèm nút dẫn tới Cài đặt máy. |
| E2 | 3 | Lỗi bộ nhớ lưu trữ: Hiển thị cảnh báo bộ nhớ đầy, không thể lưu ảnh tạm. |

---

### 3.2.4 UC-04: Thu âm tiếng Việt tự nhiên và chuyển thành văn bản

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

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Nhấn và giữ nút Micro tròn màu tím | Kích hoạt bộ thu âm, hiển thị hiệu ứng sóng âm nhấp nháy màu tím |
| 2 | Đọc câu khẩu lệnh tiếng Việt tự nhiên | Thu âm luồng âm thanh theo thời gian thực |
| 3 | Thả nút Micro (hoặc ngừng nói quá 2 giây) | Dừng thu âm, rung nhẹ 2 nhịp, chuyển âm thanh sang bộ nhận dạng giọng nói |
| 4 | – | Dịch thành văn bản tiếng Việt có dấu đầy đủ trong ≤ 1 giây, điền vào ô ghi chú (UC-10) |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Người dùng chạm tay vào ô ghi chú để gõ thêm chữ bằng bàn phím ảo. |
| E1 | 3 | Thời gian nói quá ngắn (< 1 giây): Hiển thị thông báo `WARN_VOICE_01`, yêu cầu bấm giữ nói lại. |
| E2 | 1 | Chưa cấp quyền Micro: Hiển thị thông báo yêu cầu mở Cài đặt máy để cho phép. |

---

### 3.2.5 UC-05: Lắc điện thoại gửi báo cáo khẩn cấp

| Tác nhân chính | Kỹ thuật viên / Nhân viên hiện trường |
| --- | --- |
| Tác nhân phụ | Cảm biến gia tốc thiết bị (Accelerometer) |
| Mô tả | Người dùng cầm chắc điện thoại lắc mạnh 2 cái liên tiếp để kích hoạt lệnh gửi báo cáo sự cố tức thì khi đang bận cả 2 tay. |
| Mức ưu tiên / Tần suất | Cao / Khi phát sinh sự cố |
| Truy vết | BR-03; FR-07, FR-19; US-08, US-19 |
| Tiền điều kiện | Thiết bị đã bật cảm biến chuyển động và ứng dụng đang chạy. |
| Kích hoạt | Người dùng lắc mạnh điện thoại 2 cái liên tiếp. |
| Hậu điều kiện thành công | Gói tin khẩn cấp kèm tọa độ GPS được phát thẳng về máy chủ công ty. |
| Hậu điều kiện thất bại | Cử chỉ không hợp lệ; không có tác vụ nào được kích hoạt. |
| Quan hệ | «include» UC-07 Khóa an toàn dữ liệu trước khi gửi. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Lắc mạnh điện thoại 2 cái dứt khoát | Cảm biến gia tốc ghi nhận lực chuyển động vượt ngưỡng cài đặt |
| 2 | – | Điện thoại phát 3 hồi rung mạnh, màn hình nháy viền đỏ cảnh báo |
| 3 | – | Thu thập tọa độ GPS hiện tại và thời gian thực, đóng gói tác vụ khẩn cấp |
| 4 | – | Tự động mã hóa AES-256 và phát thẳng về máy chủ tiếp nhận văn phòng chỉ trong 1 giây |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Máy đang mất sóng: Tự động lưu vào hàng chờ an toàn (UC-06), có sóng tự phát ngay. |
| E1 | 1 | Dao động nhẹ do đi bộ hoặc đi xe máy: Bộ lọc cảm biến tự động bỏ qua, không kích hoạt nhầm. |

---

### 3.2.6 UC-13 (kèm UC-06): Vận hành ngoại tuyến (Offline Sync) & Tự nhận biết trạng thái mạng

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
| Quan hệ | Mở rộng cho UC-07 khi gặp sự cố mất mạng. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm [Gửi ngay] khi mất sóng mạng | Phát hiện trạng thái ngoại tuyến, tự động đóng gói dữ liệu an toàn |
| 2 | – | Cất gói tin vào hàng chờ cục bộ trong bộ nhớ an toàn của máy |
| 3 | – | Hiển thị thông báo: "Đã lưu an toàn trong máy, sẽ tự gửi khi có mạng", rung nhẹ 1 nhịp |
| 4 | – | Dịch vụ ngầm tự động thăm dò kết nối mạng mỗi 30 giây |
| 5 | Đi vào khu vực có sóng Wifi / 4G | Phát hiện mạng phục hồi, tự âm thầm gửi bù lần lượt các gói tin tồn đọng theo đúng thứ tự |
| 6 | – | Nhận phản hồi thành công từ máy chủ, cập nhật dấu tích xanh trong nhật ký lịch sử |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Người dùng tắt nguồn điện thoại: Khi mở máy lại, dịch vụ ngầm tự động kích hoạt lại hàng chờ. |
| E1 | 5 | Mạng chập chờn gửi bị lỗi: Hệ thống giữ nguyên gói tin trong hàng chờ và thử lại sau 1 phút. |

---

### 3.2.7 UC-07: Khóa an toàn dữ liệu trước khi gửi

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

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Bấm [Gửi ngay] | Thu thập thông tin bối cảnh (mức pin, tọa độ vị trí nếu có) |
| 2 | – | Mã hóa toàn bộ dữ liệu và ảnh bằng chuẩn AES-256 từ khóa mật doanh nghiệp |
| 3 | – | Gắn mã số ngẫu nhiên 1 lần (Nonce), thời gian gửi (Timestamp) và ký chữ ký số HMAC-SHA256 |
| 4 | – | Phát gói tin an toàn qua giao thức mạng HTTPS về máy chủ tiếp nhận tại văn phòng |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 4 | Mất mạng đột ngột: Chuyển gói tin sang UC-06 để lưu hàng chờ ngoại tuyến. |
| E1 | 2 | Khóa mật không hợp lệ: Hiển thị cảnh báo và yêu cầu ghép nối lại với máy chủ. |

---

### 3.2.8 UC-08: Máy chủ kiểm tra an toàn, chống gửi lặp và mở khóa dữ liệu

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

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | Gói tin truyền đến máy chủ | Tiếp nhận gói tin an toàn tại cổng kết nối trung tâm 24/7 |
| 2 | – | Kiểm tra độ trễ: So sánh giờ gửi với giờ thực tế, đảm bảo không lệch quá 5 phút |
| 3 | – | Kiểm tra chống gửi lặp: Đối chiếu mã Nonce, đảm bảo chưa từng nhận trong 5 phút vừa qua |
| 4 | – | Mở khóa an toàn: Sử dụng khóa bí mật giải mã ảnh và các trường dữ liệu |
| 5 | – | Phản hồi mã xác nhận thành công về cho điện thoại di động |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| E1 | 2 | Giờ gửi lệch quá 5 phút (trừ gói tin ngoại tuyến): Từ chối gói tin, ghi log cảnh báo an ninh. |
| E2 | 3 | Mã Nonce đã tồn tại: Nhận diện gói tin gửi lặp, bỏ qua không xử lý để tránh ghi trùng số liệu. |
| E3 | 4 | Sai chữ ký số HMAC: Hủy bỏ gói tin ngay lập tức để phòng chống dữ liệu bị can thiệp. |

---

### 3.2.9 UC-09: Tự động chuyển dữ liệu vào kho dữ liệu chung của công ty (ERP / Database / Bảng tính)

| Tác nhân chính | Cổng tiếp nhận văn phòng (Tự động) |
| --- | --- |
| Tác nhân phụ | Google Sheets API / Excel Server |
| Mô tả | Sau khi mở khóa dữ liệu thành công, máy chủ tự động phân luồng và chuyển các trường thông tin vào kho dữ liệu chung của công ty (ERP, CRM, Database hoặc file bảng tính của các phòng ban nghiệp vụ). |
| Mức ưu tiên / Tần suất | Cao / Dưới 3 giây sau mỗi lần gửi |
| Truy vết | BR-12; FR-11, FR-26; US-26 |
| Tiền điều kiện | Gói tin đã được kiểm tra và giải mã thành công từ UC-08. |
| Kích hoạt | Hệ thống hoàn tất giải mã dữ liệu sạch. |
| Hậu điều kiện thành công | Dữ liệu mới xuất hiện chính xác trong kho dữ liệu chung của công ty (ERP, CRM, Database hoặc bảng tính của các phòng ban nghiệp vụ). |
| Hậu điều kiện thất bại | Dữ liệu được cất tạm vào cơ sở dữ liệu nội bộ để thử lại. |
| Quan hệ | Tiếp nối trực tiếp từ UC-08. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | – | Đọc cấu hình phân luồng dựa trên loại tác vụ và định danh thiết bị |
| 2 | – | Mở kết nối bảo mật tới file bảng tính Google Sheets hoặc máy chủ Excel nội bộ |
| 3 | – | Chèn một hàng mới: Ghi ngày giờ, tên người gửi, số liệu bóc tách, nội dung ghi chú và link ảnh |
| 4 | – | Ghi nhận hoàn tất vào nhật ký hệ thống, đánh dấu trạng thái "Đã ghi sổ thành công" |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| E1 | 2 | Mất kết nối tới Google Sheets / Excel: Lưu trữ vào hàng chờ máy chủ và tự động thử lại sau 30 giây. |
| E2 | 3 | Trùng lặp dòng dữ liệu: Hệ thống kiểm tra khóa định danh để ghi đè hoặc bỏ qua, không nhân đôi số liệu. |

---

### 3.2.10 UC-10: Xem lại tóm tắt và chỉnh sửa trực tiếp số liệu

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
| Quan hệ | Mở rộng cho UC-03, UC-04; kích hoạt UC-07 hoặc UC-06. |

#### Luồng sự kiện chính

| Bước | Tác nhân | Hệ thống |
| --- | --- | --- |
| 1 | – | Hiển thị bảng trượt Bottom Sheet từ dưới lên: Ảnh thu nhỏ, số liệu, ghi chú và nút [Gửi ngay] |
| 2 | Liếc nhìn kiểm tra thông tin trong 2 giây | Giữ nguyên trạng thái chờ thao tác |
| 3 | Bấm nút [Gửi ngay] | Xác nhận dữ liệu hợp lệ, đóng bảng trượt và chuyển tiếp sang luồng gửi (UC-07) |

#### Luồng thay thế và ngoại lệ

| Mã | Tại bước | Mô tả |
| --- | --- | --- |
| A1 | 2 | Phát hiện số liệu sai: Chạm tay trực tiếp vào ô số liệu, bàn phím hiện lên để sửa trong 1 giây. |
| A2 | 2 | Cần chụp lại: Bấm nút [Chụp lại], hệ thống xóa ảnh cũ và mở lại camera. |
| E1 | 3 | Bấm nút [Hủy bỏ]: Hệ thống đóng bảng xem lại và xóa dữ liệu tạm thời. |

---

### 3.2.11 Vòng đời trạng thái gói tin

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/04_FRS_EveSense_diagram_05.drawio](drawio/04_FRS_EveSense_diagram_05.drawio)

```mermaid
stateDiagram-v2
    [*] --> Thu_nhận_dữ_liệu: Quét ảnh / Nói / Lắc máy
    Thu_nhận_dữ_liệu --> Xử_lý_tại_chỗ: Nắn viền, nén < 300KB, AI chuyển chữ
    Xử_lý_tại_chỗ --> Xem_lại_tóm_tắt: Bảng trượt 2 giây (chạm sửa nhanh)
    
    Xem_lại_tóm_tắt --> Hoàn_thành: Gói Cá nhân (Ghi thẳng Google Drive / Sheets cá nhân)
    Xem_lại_tóm_tắt --> Đóng_gói_và_Mã_hóa: Gói Doanh nghiệp (Bấm Gửi)
    Xem_lại_tóm_tắt --> Hủy_bỏ: Người dùng bấm Hủy
    Hủy_bỏ --> [*]
    
    Đóng_gói_và_Mã_hóa --> Lưu_tạm_ngoại_tuyến: Mất sóng 4G/Wifi hiện trường
    Lưu_tạm_ngoại_tuyến --> Gateway_tiếp_nhận: Có mạng trở lại (Tự động gửi bù ngầm)
    Lưu_tạm_ngoại_tuyến --> Hủy_bỏ: Xóa gói tin / Hết hạn
    
    Đóng_gói_và_Mã_hóa --> Gateway_tiếp_nhận: Truyền HTTPS an toàn (Khóa AES-256 + Ký SHA)
    Gateway_tiếp_nhận --> Phân_luồng_nghiệp_vụ: Hợp lệ (Độ trễ < 5 phút, chống lặp Nonce)
    Gateway_tiếp_nhận --> Lưu_tạm_ngoại_tuyến: Máy chủ gián đoạn / Timeout
    
    Phân_luồng_nghiệp_vụ --> Hoàn_thành: Ghi nhận thành công vào ERP / Sheets các phòng ban
    Hoàn_thành --> [*]: Điện thoại báo thành công & rung haptic
```

*Hình 2 – Sơ đồ vòng đời trạng thái dữ liệu từ lúc bấm nút đến khi hoàn tất*

## 3.3 Yêu cầu hiệu năng

| Mã | Yêu cầu hiệu năng | Cách kiểm chứng |
| --- | --- | --- |
| NFR-01 | Camera mở và sẵn sàng chụp trong ≤ 0,3 giây; tốc độ chụp và nắn thẳng ảnh ≤ 0,3 giây. | Đo trực tiếp trên thiết bị di động |
| NFR-02 | Kích thước file ảnh sau khi nén luôn duy trì dưới 300 Kilobyte. | Kiểm tra thuộc tính file |
| NFR-03 | Thời gian gửi tin và cập nhật dòng mới trên bảng tính Excel/Google Sheets ≤ 3 giây qua mạng 4G. | Kiểm thử end-to-end |
| NFR-04 | Máy chủ tiếp nhận văn phòng xử lý giải mã và kiểm tra an toàn ≤ 50 ms cho mỗi gói tin. | Kiểm thử tải backend |

## 3.4 Ràng buộc thiết kế

- Ứng dụng di động xây dựng trên nền tảng React Native New Architecture (TypeScript), đảm bảo hiệu năng mượt mà 60 FPS.
- Toàn bộ dữ liệu nhạy cảm trên máy điện thoại được lưu trong phân vùng an toàn Keychain (iOS) và EncryptedSharedPreferences (Android).
- Thời gian lưu trữ trên hệ thống theo chuẩn UTC, hiển thị tại giao diện theo giờ GMT+7.

## 3.5 Thuộc tính chất lượng

| Mã | Thuộc tính | Yêu cầu kỹ thuật |
| --- | --- | --- |
| NFR-05 | Tính sẵn sàng | Máy chủ tiếp nhận văn phòng đạt độ sẵn sàng ≥ 99,9% thời gian; tự khởi động lại dịch vụ trong 5 giây nếu sập nguồn. |
| NFR-06 | Độ tin cậy | Không làm rơi rớt dữ liệu: khi mất mạng bắt buộc cất vào hàng chờ an toàn và tự gửi bù ngầm khi có mạng. |
| NFR-07 | Bảo mật | Mã hóa đầu cuối AES-256; chữ ký toàn vẹn HMAC-SHA256; khóa app sau 5 lần nhập sai mã PIN; khóa máy từ xa qua web. |
| NFR-08 | Quyền riêng tư | Tuân thủ Nghị định 13/2023/NĐ-CP; không lưu trữ dữ liệu cá nhân trên máy chủ của bên thứ ba không rõ nguồn gốc. |
| NFR-09 | Dễ sử dụng | Thao tác ghi nhận hoàn thành trong 1 chạm; người không rành công nghệ học 5 phút là dùng thành thạo. |
| NFR-10 | Tính tương thích | Hoạt động mượt mà trên iPhone (iOS 15+) và điện thoại Android (Android 10+). |
| NFR-11 | Khả năng bảo trì | Ghi nhật ký tập trung; tự động cảnh báo khi tỷ lệ lỗi kết nối > 2%; mã nguồn có tài liệu kỹ thuật đầy đủ. |
| NFR-12 | Khả năng mở rộng | Dễ dàng bổ sung thêm thiết bị mới chỉ bằng mã mời 8 ký tự; hỗ trợ kết nối mở rộng vào các hệ thống ERP nội bộ. |

# 4. Phụ lục

## 4.1 Mô hình dữ liệu mức khái niệm (ERD)

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/03_SRS_EveSense_diagram_04.drawio](drawio/03_SRS_EveSense_diagram_04.drawio)

```mermaid
erDiagram
    %% Phân hệ Dùng chung (Core Platform)
    MAU_TAC_VU ||--o{ THONG_TIN_THU_THAP : "kích hoạt thu nhận"
    THONG_TIN_THU_THAP ||--|| GOI_TIN_TRUYEN_TAI : "đóng gói phát đi"
    GOI_TIN_TRUYEN_TAI ||--|| THONG_TIN_BOI_CANH : "gắn kèm cảm biến"
    GOI_TIN_TRUYEN_TAI ||--o{ HANG_CHO_SONG_KEM : "lưu tạm khi mất sóng"
    GOI_TIN_TRUYEN_TAI ||--o{ NHAT_KY_LICH_SU : "lưu vết nhật ký"
    
    %% Phân hệ Gói Cá nhân (Personal Plan - Ghi thẳng Drive/Sheets/Notion)
    TAI_KHOAN_CA_NHAN ||--o{ GOI_THUE_BAO_DICH_VU : "đăng ký bản quyền"
    TAI_KHOAN_CA_NHAN ||--o{ DICH_LUU_TRU_DRIVE_CLOUD : "cấu hình đích lưu"
    THONG_TIN_THU_THAP ||--o{ DICH_LUU_TRU_DRIVE_CLOUD : "ghi thẳng vào Drive/Sheets/Notion"

    %% Phân hệ Gói Doanh nghiệp (Enterprise Plan - Hiện trường & Văn phòng)
    THIET_BI_HIEN_TRUONG ||--o{ BAO_CAO_TAC_NGHIEP : "thu nhận tại hiện trường"
    BAO_CAO_TAC_NGHIEP ||--o{ MAY_CHU_GATEWAY : "phát về máy chủ văn phòng"
    MAY_CHU_GATEWAY ||--o{ KHO_DU_LIEU_EXCEL_CONG_TY : "tự động điền dòng dữ liệu"
    MAY_CHU_GATEWAY ||--o{ THIET_BI_HIEN_TRUONG : "quản trị và khóa từ xa"
```

*Hình 3 – Sơ đồ các nhóm thông tin lưu trữ trong hệ thống EveSense (Tổng quan Đa phương thức & Lưu trữ Drive/Excel/Máy chủ)*

| Thực thể | Thuộc tính chính | Quan hệ nghiệp vụ |
| --- | --- | --- |
| MAU_TAC_VU (Quick Task) | task_id, task_name (Hóa đơn, Sự cố, Ghi chú...), business_type, icon_name, is_pinned_dock, enable_2s_review, default_target_dest | 1–n THONG_TIN_THU_THAP |
| THONG_TIN_THU_THAP (Captured Entry) | entry_id, info_category (Hóa đơn/Biên bản/Sự cố/Tài liệu), raw_photo_path, voice_audio_path, extracted_text_ocr, quick_notes_text, captured_at | Thuộc MAU_TAC_VU; Đóng gói vào GOI_TIN_TRUYEN_TAI; Đồng bộ sang DICH_LUU_TRU_DRIVE_CLOUD |
| GOI_TIN_TRUYEN_TAI (Secure Envelope) | payload_version ("evesense-e2ee-v1"), nonce, timestamp_iso, encrypted_payload (AES-256), hmac_signature, auth_device_token | 1–1 THONG_TIN_BOI_CANH; 0–1 HANG_CHO_SONG_KEM; 1–1 NHAT_KY_LICH_SU |
| THONG_TIN_BOI_CANH (Context Sensors) | trigger_source (Nút/Giọng nói/Lắc máy), battery_level, motion_shake_detected, gps_coordinates, network_status | Thuộc GOI_TIN_TRUYEN_TAI |
| HANG_CHO_SONG_KEM (Offline Queue) | queue_id, cached_payload (SQLite trên máy), retry_count (tối đa 5), sync_status, queued_at | Thuộc GOI_TIN_TRUYEN_TAI khi mất mạng/sóng kém |
| NHAT_KY_LICH_SU (History Log) | log_id, task_title, transmitted_at, response_latency_ms, result_status (Thành công/Chờ duyệt/Lỗi) | Thuộc GOI_TIN_TRUYEN_TAI |
| TAI_KHOAN_CA_NHAN (User & Local Vault) | user_id, biometric_protection, local_vault_sqlite, subscription_tier, max_paired_devices (2), user_registered_at | 1–n GOI_THUE_BAO_DICH_VU; 1–n DICH_LUU_TRU_DRIVE_CLOUD |
| GOI_THUE_BAO_DICH_VU (Subscription) | subscription_id, plan_duration (Tháng/Quý/Năm/Trial), valid_from_date, valid_until_date, storekit_order_id, auto_renewal_flag | Thuộc TAI_KHOAN_CA_NHAN |
| DICH_LUU_TRU_DRIVE_CLOUD (Personal Cloud Destination) | destination_id, cloud_platform (Google Drive/Sheets/Notion/Excel), drive_folder_path, sheets_spreadsheet_id, notion_database_id, auto_sync_on_capture | Thuộc TAI_KHOAN_CA_NHAN; Nhận dữ liệu từ THONG_TIN_THU_THAP |
| THIET_BI_HIEN_TRUONG (Field Device) | device_id, invite_code_paired (INV-XXXX), device_secret_token, field_officer_name, operating_status (Active/Locked), registered_at | 1–n BAO_CAO_TAC_NGHIEP; Quản trị bởi MAY_CHU_GATEWAY |
| BAO_CAO_TAC_NGHIEP (Field Report) | report_id, inspection_type (Sự cố/Kiểm kho/Bàn giao/Khảo sát), field_summary, compressed_evidence_photo, verbal_instructions_audio, emergency_shake_flag | Thuộc THIET_BI_HIEN_TRUONG; Phát về MAY_CHU_GATEWAY |
| MAY_CHU_GATEWAY (Enterprise Gateway) | gateway_node_id, nonce_cache_window (5m), latency_tolerance_sec (300s), crypto_engine_status, forwarder_channel (n8n/ERP) | 1–n THIET_BI_HIEN_TRUONG; 1–n KHO_DU_LIEU_EXCEL_CONG_TY |
| KHO_DU_LIEU_EXCEL_CONG_TY (Company Repository) | repository_id, auto_mapped_columns, sync_completed_at, office_auditor (Các phòng ban nghiệp vụ rà soát), review_status (Chờ duyệt/Đã duyệt), management_notes | Thuộc phân luồng MAY_CHU_GATEWAY |

## 4.2 Ma trận truy vết BR → FR → UC

| Yêu cầu nghiệp vụ (BR) | Yêu cầu chức năng (FR) | Tình huống sử dụng (Use case) |
| --- | --- | --- |
| BR-01 | FR-05, FR-08 | UC-03 |
| BR-02 | FR-06, FR-16 | UC-04 |
| BR-03 | FR-07, FR-19 | UC-05 |
| BR-04 | FR-13, FR-14, FR-15 | UC-10 |
| BR-05 | FR-09, FR-21, FR-22 | UC-06, UC-13 |
| BR-06 | FR-17, FR-18, FR-20 | UC-11, UC-16 |
| BR-07 | FR-10, FR-12 | UC-07 |
| BR-08 | FR-10 | UC-07, UC-08 |
| BR-09 | FR-28, FR-29 | UC-08 |
| BR-10 | FR-01, FR-02, FR-04 | UC-02 |
| BR-11 | FR-25, FR-27 | UC-08 |
| BR-12 | FR-11, FR-26 | UC-09, UC-12 |
| BR-13 | FR-30 | UC-15 |
| BR-14 | FR-03 | UC-01 |
| BR-15 | FR-16 | UC-04, UC-10 |
| BR-16 | FR-23, FR-24 | UC-14 |
| BR-17 | FR-18 | UC-11 |
| BR-18 | FR-31 | UC-17 (Quản lý thuê bao cá nhân theo thời gian) |
| BR-19 | FR-32 | UC-18 (Ghi chép chi tiêu thông minh bằng giọng nói & ảnh) |
| BR-20 | FR-33, FR-34 | UC-19 (Tiếp nhận thông tin quan trọng đa phương thức) |
| BR-21 | FR-34 | UC-19 (Gắn thẻ hashtag & tìm kiếm nhanh) |
| BR-22 | FR-35 | UC-20 (Tự động đồng bộ Google Sheets / Notion cá nhân) |
| BR-23 | FR-10, FR-32, FR-33 | UC-18, UC-19 (Bảo mật dữ liệu cá nhân trong Local Vault) |
| BR-24 | FR-36 | UC-11, UC-18 (Chuyển đổi chế độ Doanh nghiệp / Cá nhân) |

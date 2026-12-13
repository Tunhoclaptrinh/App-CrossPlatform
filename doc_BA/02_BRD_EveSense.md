**DỰ ÁN EVESENSE**

Dự án: Ứng dụng Ghi nhận Dữ liệu Đa phương thức EveSense

**BRD**

Tài liệu Yêu cầu Nghiệp vụ (Business Requirements Document) — EveSense (Gói Cá nhân & Gói Doanh nghiệp)

| Mã tài liệu | ES-AUTO-BRD-01 |
| --- | --- |
| Phiên bản | 1.1 |
| Ngày phát hành | 20/11/2026 |
| Trạng thái | Dự thảo hoàn thiện – chờ phê duyệt |
| Người soạn thảo | Chuyên viên Phân tích nghiệp vụ (BA) – Nhóm dự án EveSense |

**KIỂM SOÁT TÀI LIỆU**

**Lịch sử phiên bản**

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| --- | --- | --- | --- |
| 0.1 | 10/11/2026 | BA | Khởi tạo tài liệu từ Business Case và khảo sát nghiệp vụ thực tế |
| 0.8 | 16/11/2026 | BA | Bổ sung quy trình AS-IS/TO-BE, bảng yêu cầu và quy tắc nghiệp vụ |
| 1.0 | 20/11/2026 | BA | Hoàn thiện bản chuẩn trình duyệt theo đúng định dạng mẫu |
| 1.1 | 20/11/2026 | BA | Chuẩn hóa cấu trúc sản phẩm thành 2 gói: Gói Cá nhân (thuê bao theo thời gian: ghi chép chi tiêu, tiếp nhận thông tin quan trọng) và Gói Doanh nghiệp (kết nối máy chủ văn phòng, tự động hóa báo cáo hiện trường) |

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

EveSense là ứng dụng ghi nhận dữ liệu thông minh đa phương thức trên di động (iOS và Android), được thiết kế để giải quyết dứt điểm các thao tác nhập liệu thủ công rườm rà thông qua **2 gói sản phẩm chính**:
1. **Gói Cá nhân (Personal Plan):** Phục vụ người dùng cá nhân mua tài khoản thuê bao theo thời gian (tháng, quý, năm) để tự động hóa các nhu cầu đời sống và công việc cá nhân:
   - **Ghi chú chi tiêu (Expense Tracker):** Thay thế việc gõ phím phức tạp. Người dùng chỉ cần nói 1 câu tiếng Việt ("Ăn trưa 45k", "Đổ xăng 70 nghìn"), chụp hóa đơn mua sắm (AI OCR tự tách tổng tiền, danh mục) hoặc gõ text nhanh, hệ thống tự động lưu vào sổ thu chi hoặc Google Sheets riêng.
   - **Tiếp nhận thông tin quan trọng (Important Information Capture):** Thu âm thông tin cuộc gọi/buổi gặp hoặc việc cần nhớ (chuyển thành text trong 1s), chụp tài liệu/sách/biển hiệu bóc tách văn bản OCR, ghi chú Markdown, gắn thẻ hashtag tìm kiếm nhanh.
2. **Gói Doanh nghiệp (Enterprise Plan):** Phục vụ nhân viên hiện trường (kinh doanh, giao nhận, kỹ thuật, kho vận) thu thập chứng từ, kiểm đếm 1-chạm (ảnh nắn viền, giọng nói, lắc máy), mã hóa an toàn gửi về máy chủ văn phòng (Central Gateway) 24/7 và tự động điền số liệu vào file Excel / Google Sheets công ty chỉ sau dưới 3 giây.

Tài liệu này xác định đầy đủ các yêu cầu nghiệp vụ của 2 gói sản phẩm, làm căn cứ thiết kế kiến trúc, xây dựng phần mềm và nghiệm thu chất lượng.

Tài liệu tham chiếu: Business Case ES-AUTO-BC-01 v1.1.

# 2. Bối cảnh và vấn đề nghiệp vụ

## 2.1 Hiện trạng

### Hiện trạng phía Doanh nghiệp
Nhân viên hiện trường khi đi làm việc bên ngoài thường xử lý thông tin và chứng từ thủ công: chụp ảnh camera thường, gửi qua Zalo rồi cuối tuần mở máy tính gõ lại vào file Excel. Cách làm này gây lãng phí 1–2 giờ/ngày, số liệu sai sót 6%–8%, báo cáo trễ 1–2 ngày và nguy cơ lộ bí mật kinh doanh.

### Hiện trạng phía Người dùng Cá nhân
Trong đời sống hiện đại, người dùng cá nhân (nhân viên văn phòng, freelancer, chủ shop, người quản lý chi tiêu gia đình, người ham học hỏi) đối mặt với 2 vấn đề lớn:
1. **Ghi chép chi tiêu:** Rất muốn kiểm soát dòng tiền cá nhân nhưng các ứng dụng tài chính trên thị trường đều yêu cầu mở app -> chọn tài khoản -> gõ số tiền -> chọn danh mục -> gõ giải thích. Quá nhiều thao tác khiến người dùng nản lòng và từ bỏ sau vài ngày. Thiếu công cụ 1-chạm: nói 1 câu hoặc chụp ảnh hóa đơn là AI tự hiểu và lưu lại.
2. **Tiếp nhận thông tin quan trọng & kiến thức đời sống:** Khi tiếp nhận thông tin từ cuộc gọi, cuộc gặp, đọc một đoạn trích dẫn hay trong sách hoặc thông tin công việc phát sinh bất chợt, người dùng thường không kịp ghi lại hoặc ghi tạm rải rác trên Zalo/ghi chú mặc định rồi quên lãng, không phân loại được.
3. **Mô hình tài khoản bản quyền theo thời gian:** Người dùng cá nhân có nhu cầu mua tài khoản độc lập theo thời gian (gói tháng/năm) với chi phí nhỏ gọn để sở hữu trọn vẹn công cụ hỗ trợ năng suất cá nhân, bảo mật dữ liệu riêng tư và tự động đồng bộ sang Drive riêng của họ.

## 2.2 Phát biểu vấn đề

| Phát biểu vấn đề | Phân khúc Doanh nghiệp | Phân khúc Người dùng Cá nhân |
| --- | --- | --- |
| **Vấn đề** | Nhập liệu hiện trường bằng tay và sao chép thủ công vào máy tính | Ngại ghi chép chi tiêu vì app bắt gõ quá nhiều trường; bỏ lỡ thông tin quan trọng & kiến thức vì thiếu công cụ 1-chạm đa phương thức |
| **Ảnh hưởng đến** | Nhân viên hiện trường, các phòng ban nghiệp vụ, Ban Giám đốc | Người dùng cá nhân, freelancer, người quản lý tài chính gia đình, người sáng tạo nội dung |
| **Tác động** | Tốn 25–35h/tháng/người, sai sót 6%–8%, số liệu trễ 1–2 ngày, nguy cơ rò rỉ dữ liệu | Mất kiểm soát tài chính cá nhân, lãng phí thông tin quan trọng, dữ liệu đời sống & công việc bị phân mảnh thất lạc |
| **Giải pháp thành công sẽ** | Cho phép ghi nhận 1-chạm (quét ảnh, giọng nói, lắc máy), hoạt động ngoại tuyến, tự động điền Drive công ty và mã hóa AES-256 | Cho phép ghi chép chi tiêu & tiếp nhận thông tin quan trọng trong ≤ 3s qua Giọng nói, Ảnh chụp AI, Text; quản lý thuê bao tài khoản theo thời gian; tự đồng bộ Google Sheets/Notion cá nhân |

# 3. Mục tiêu nghiệp vụ và chỉ số thành công

| Mã | Phân khúc | Mục tiêu nghiệp vụ (SMART) | KPI / Cách đo | Baseline | Mục tiêu | Thời hạn |
| --- | --- | --- | --- | --- | --- | --- |
| BO-01 | Doanh nghiệp | Rút ngắn thời gian ghi nhận dữ liệu hiện trường | Thời gian từ lúc phát sinh dữ liệu đến khi lưu vào hệ thống | 10 – 15 phút | ≤ 3 giây (thao tác 1 chạm) | 1 tháng sau go-live |
| BO-02 | Doanh nghiệp | Giảm tỷ lệ sai sót số liệu | Số bản ghi sai sót phải mở ra sửa lại / tổng bản ghi | ~7% | < 1,5% | 3 tháng sau go-live |
| BO-03 | Doanh nghiệp | Cắt giảm thời gian nhập liệu thủ công | Số giờ nhân viên phải gõ lại chứng từ vào máy tính mỗi tháng | ~35 giờ/tháng | Giảm > 80% (còn < 7 giờ) | 3 tháng sau go-live |
| BO-04 | Doanh nghiệp | Tự động hóa luồng thông tin vào Drive, các công cụ lưu trữ và xử lí riêng của công ty  | Tỷ lệ dữ liệu tự động chạy thẳng vào các công cụ lưu trữ và xử lí riêng của công ty | 0% | ≥ 95% tự động | 2 tháng sau go-live |
| BO-05 | Cả hai | Bảo vệ an toàn dữ liệu | Tỷ lệ gói tin truyền qua mạng được mã hóa bảo mật AES-256 | 0% | 100% dữ liệu | Ngay khi go-live |
| BO-06 | Cá nhân | Thao tác ghi chép thông tin | Thời gian hoàn tất ghi 1 thông tin mới | 30 – 60 giây | ≤ 3 giây (Voice/Ảnh/Text) | Ngay khi ra mắt |
| BO-07 | Cá nhân | Trí tuệ nhân tạo bóc tách thông tin chính xác | Tỷ lệ nhận diện đúng  thông tin từ giọng nói/ảnh | 0% | ≥ 90% chính xác | 2 tháng sau ra mắt |
| BO-08 | Kinh doanh B2C | Phát triển lượng người dùng mua thuê bao theo thời gian | Số tài khoản cá nhân đăng ký thuê bao trả phí (Tháng/Năm) | 0 | Đạt ≥ 500 sau 1 năm; ≥ 1.500 sau 3 năm | 12 – 36 tháng |

# 4. Phạm vi dự án

## 4.1 Trong phạm vi

| # | Hạng mục | Mô tả chức năng cốt lõi của hệ thống EveSense | Áp dụng |
| --- | --- | --- | --- |
| S1 | Quét ảnh thông minh (Smart Scanner) | Camera tự động bắt 4 góc mép tài liệu/hóa đơn, khử độ nghiêng, làm nét chữ và tự động nén file ảnh < 300KB | Doanh nghiệp & Cá nhân |
| S2 | Nhận diện giọng nói tiếng Việt (Speech-to-Text) | Nhấn giữ micro và nói tiếng Việt tự nhiên, hệ thống tự động bóc tách thành văn bản có dấu chuẩn xác trong vòng 1 giây, nhận dạng đúng số liệu, mệnh giá tiền và tên riêng | Doanh nghiệp & Cá nhân |
| S3 | Cử chỉ chuyển động vật lý (Motion Gesture) | Lắc mạnh điện thoại 2 cái liên tiếp để gửi báo cáo khẩn cấp hoặc phát lệnh tác vụ nhanh khi người dùng đang bận cả hai tay | Doanh nghiệp & Cá nhân |
| S4 | Ghi chú văn bản nhanh (Quick Text Note) | Cho phép gõ nhanh vài từ khóa, hỗ trợ mẫu định dạng có sẵn và gợi ý thông minh | Doanh nghiệp & Cá nhân |
| S5 | Màn hình xem lại nhanh (Quick Review) | Bảng trượt hiển thị tóm tắt thông tin vừa thu thập trong 2 giây, cho phép kiểm tra đối chiếu và chạm tay sửa trực tiếp số liệu trước khi lưu/gửi | Doanh nghiệp & Cá nhân |
| S6 | Vận hành ngoại tuyến (Offline-First) | Tự động lưu trữ an toàn trong bộ nhớ máy khi mất sóng mạng và tự động đồng bộ gửi bù ngầm khi có kết nối trở lại | Doanh nghiệp & Cá nhân |
| S7 | Thư viện mẫu tác vụ thu thập nhanh | Cung cấp sẵn các mẫu nút tác vụ theo phương thức (quét ảnh, ghi âm, cử chỉ, ghi chú số liệu) cho phép người dùng tùy biến tên gọi và biểu tượng | Doanh nghiệp & Cá nhân |
| S8 | Trợ lý Ghi chép Chi tiêu Thông minh (Personal Expense Tracker) | Tự động bóc tách số tiền, phân loại danh mục (Ăn uống, Di chuyển, Mua sắm, v.v.), thời gian từ câu nói tiếng Việt hoặc ảnh chụp hóa đơn để ghi vào Sổ chi tiêu | Cá nhân (Personal Pro) |
| S9 | Trợ lý Tiếp nhận Thông tin Quan trọng (Important Information Capture) | Tiếp nhận tức thì thông tin cuộc gọi, buổi gặp, đoạn trích sách, việc cần làm qua giọng nói (Voice memo sang text), ảnh chụp tài liệu/chứng từ (OCR) và văn bản; gắn nhãn hashtag tìm kiếm nhanh | Cá nhân (Personal Pro) |
| S10 | Quản lý Tài khoản & Thuê bao theo thời gian (Subscription Engine) | Đăng ký tài khoản độc lập, quản lý thời hạn bản quyền theo thời gian (Gói dùng thử 14 ngày, Gói 1 Tháng, Gói 1 Quý, Gói 1 Năm); cảnh báo và gia hạn tiện lợi | Cá nhân (Personal Pro) |
| S11 | Tích hợp Đích đến Dữ liệu Cá nhân linh hoạt | Cho phép người dùng cá nhân đẩy dữ liệu tự động vào bảng tính Google Sheets riêng, Notion hoặc lưu trữ an toàn trong kho dữ liệu cục bộ (Local Vault) trên máy | Cá nhân (Personal Pro) |
| S12 | Bảo mật và mã hóa đầu cuối AES-256 | Mã hóa dữ liệu bằng chuẩn AES-256, chữ ký số HMAC-SHA256, kiểm tra độ trễ gói tin dưới 5 phút và chống gửi lặp dữ liệu | Doanh nghiệp & Cá nhân |
| S13 | Cổng tiếp nhận trung tâm & Tự động hóa | Máy chủ tiếp nhận 24/7, tự động giải mã và điền thẳng số liệu vào các cột trong bảng tính Excel / Google Sheets chỉ trong vòng dưới 3 giây | Doanh nghiệp (Enterprise) |
| S14 | Quản trị thiết bị tập trung | Trang web quản trị cho phép ghép nối điện thoại bằng mã mời 8 ký tự và hỗ trợ khóa quyền truy cập từ xa tức thì nếu mất máy | Doanh nghiệp (Enterprise) |

## 4.2 Ngoài phạm vi

- Thay thế phần mềm chuyên dụng của các phòng ban nghiệp vụ (ERP, quản lý kho, kế toán) có sẵn trong doanh nghiệp.
- Tự động thực hiện lệnh trừ tiền ngân hàng khi ghi nhận chi tiêu (chỉ ghi chép và phân tích thông minh).
- Khai thác hay mua bán dữ liệu tài chính/ghi chú cá nhân của người dùng cho bên thứ ba.

# 5. Các bên liên quan

| Bên liên quan | Vai trò trong dự án | Mối quan tâm / Kỳ vọng | Mức ảnh hưởng |
| --- | --- | --- | --- |
| Giám đốc Vận hành | Nhà tài trợ, phê duyệt phạm vi, ngân sách và nghiệm thu | Rút ngắn thời gian xử lý, giảm chi phí nhân sự nhập tay, số liệu tức thì | Cao |
| Các phòng ban nghiệp vụ (Kho, Vận hành, Kế toán) | Đại diện nghiệp vụ tiếp nhận dữ liệu doanh nghiệp | Thông tin/số liệu gửi về ngay trong ngày, ảnh hiện trường rõ nét, không bị nhập nhầm số | Cao |
| Nhân viên hiện trường (Bán hàng, Kỹ thuật, Kho) | Người dùng hàng ngày ứng dụng di động doanh nghiệp | Thao tác 1 chạm cực nhanh, nút bấm to rõ, mất sóng vẫn chụp bình thường | Cao |
| Người dùng Cá nhân (Prosumer, Freelancer, Chủ gia đình) | Khách hàng mua tài khoản thuê bao theo thời gian (B2C) | Ghi chép chi tiêu 1-chạm (nói/chụp bill), tiếp nhận thông tin quan trọng trong 2s, dữ liệu cá nhân an toàn, chi phí thuê bao hợp lý | Rất cao |
| Quản trị viên kỹ thuật (IT) | Vận hành máy chủ văn phòng và quản lý thiết bị | Cài đặt đơn giản bằng 1 dòng lệnh, bảo mật an toàn, dễ khóa máy khi mất | Trung bình |
| Đội phát triển phần mềm (PM, BA, Dev, QA) | Xây dựng, kiểm thử và chuyển giao hệ thống kép | Yêu cầu nghiệp vụ rõ ràng, phạm vi ổn định, tiêu chí chấp nhận cụ thể | Trung bình |

# 6. Quy trình nghiệp vụ

## 6.1 Quy trình hiện tại của Doanh nghiệp (AS-IS)

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/02_BRD_EveSense_diagram_01.drawio](drawio/02_BRD_EveSense_diagram_01.drawio)

```mermaid
flowchart LR
    A["1. Phát sinh dữ liệu ngoài hiện trường"] --> B["2. Chụp ảnh bằng camera thường"]
    B --> C["3. Mở Zalo gõ tin nhắn giải thích rồi gửi"]
    C --> D["4. Chờ cuối tuần gom lại từng mẩu tin nhắn"]
    D --> E["5. Tải từng ảnh về máy tính văn phòng"]
    E --> F["6. Mở Excel ngồi gõ lại từng con số, mã hàng"]
    F --> G["7. Các phòng ban nghiệp vụ đối soát, gọi điện hỏi lại do gõ sai"]
    G --> H["8. In phiếu giấy trình ký thủ công"]

    classDef redBox fill:#fee2e2,stroke:#ef4444,stroke-width:2px,color:#991b1b;
    class B,C,D,E,F,G redBox;
```

*Hình 1 – Quy trình AS-IS Doanh nghiệp: Thu thập dữ liệu thủ công (ô đỏ: điểm nghẽn gây chậm và sai sót)*

## 6.2 Quy trình đề xuất cho Doanh nghiệp (TO-BE Enterprise)

> Mã nguồn sơ đồ Draw.io XML lưu tại: [BA_docs/drawio/02_BRD_EveSense_diagram_02.drawio](drawio/02_BRD_EveSense_diagram_02.drawio)

```mermaid
flowchart LR
    A["1. Phát sinh dữ liệu ngoài hiện trường"] --> B["2. Mở EveSense: Bấm chụp / Bấm nói / Lắc máy"]
    B --> C["3. Tự nắn thẳng ảnh & chuyển giọng nói thành chữ"]
    C --> D["4. Xem lại màn hình tóm tắt 2 giây rồi bấm Gửi"]
    D --> E{"5. Có sóng mạng?"}
    E -- "Có mạng" --> F["6. Khóa an toàn gửi về máy chủ công ty"]
    E -- "Mất sóng" --> G["7. Tự cất vào máy, có mạng tự gửi bù"]
    G --> F
    F --> H["8. Máy chủ tự động chuyển vào kho dữ liệu chung công ty"]
    H --> I["9. Các phòng ban nghiệp vụ duyệt ngay trong ngày"]

    classDef greenBox fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#166534;
    class B,C,D,F,G,H,I greenBox;
```

*Hình 2 – Quy trình TO-BE Doanh nghiệp: Ghi nhận 1-chạm và tự động hóa qua EveSense*

## 6.3 Quy trình Nghiệp vụ Người dùng Cá nhân (Personal Flow: Chi tiêu & Tiếp nhận thông tin quan trọng)

```mermaid
flowchart LR
    subgraph INPUT["1. THAO TÁC 1-CHẠM"]
        V["Nói tiếng Việt:<br>'Ăn trưa 45k' / 'Ghi chú...'"]
        I["Chụp ảnh:<br>Hóa đơn mua sắm / Sách hay"]
        T["Gõ text nhanh:<br>Việc cần làm / Ghi chú"]
    end

    subgraph AI_PARSE["2. XỬ LÝ & BÓC TÁCH AI"]
        P1["Bóc tách số tiền & Phân loại danh mục"]
        P2["Trích xuất văn bản OCR & Bóc tách thông tin quan trọng"]
    end

    subgraph REVIEW["3. XEM LẠI 2S"]
        R["Bảng trượt xem lại 2s<br>(Chạm sửa nhanh nếu cần)"]
    end

    subgraph STORAGE["4. LƯU TRỮ & ĐỒNG BỘ CÁ NHÂN"]
        S_Exp["Sổ Chi tiêu Cá nhân<br>& Biểu đồ tháng"]
        S_Note["Kho Thông tin quan trọng<br>(Gắn hashtag tìm kiếm)"]
        S_Cloud["Tự động đẩy vào<br>Google Sheets / Notion riêng"]
    end

    V & I & T --> AI_PARSE
    P1 & P2 --> REVIEW
    REVIEW --> STORAGE

    classDef blueBox fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef greenBox fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef orangeBox fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;
    class V,I,T blueBox;
    class P1,P2 greenBox;
    class R orangeBox;
    class S_Exp,S_Note,S_Cloud blueBox;
```

*Hình 3 – Quy trình TO-BE Người dùng Cá nhân: Ghi chép chi tiêu & Tiếp nhận thông tin quan trọng 1-chạm*

| Bước | Hoạt động cá nhân | Giải pháp EveSense Personal Pro |
| --- | --- | --- |
| 1 | Phát sinh chi tiêu hoặc tiếp nhận thông tin quan trọng | Người dùng chỉ cần mở app trong 0,3 giây |
| 2 | Chọn phương thức nhập liệu 1-chạm | Bấm nói tiếng Việt ("Cà phê 35k"), chụp ảnh hóa đơn/trang sách, hoặc gõ text ngắn |
| 3 | AI bóc tách thông minh | Tự động tách số tiền, danh mục, thời gian hoặc trích xuất văn bản OCR có dấu chuẩn xác |
| 4 | Màn hình xem lại 2 giây | Hiển thị thẻ tóm tắt trực quan, chạm tay sửa nhanh nếu cần chỉnh sửa |
| 5 | Tự động lưu & đồng bộ | Dữ liệu lập tức được ghi vào Sổ chi tiêu / Kho thông tin quan trọng trên máy và đồng bộ lên Google Sheets/Notion cá nhân |

# 7. Yêu cầu nghiệp vụ

Mức ưu tiên theo MoSCoW: M – Must have (bắt buộc cho go-live), S – Should have, C – Could have.

| Mã | Yêu cầu nghiệp vụ | Lý do / Mục tiêu liên quan | Ưu tiên |
| --- | --- | --- | --- |
| **Nhóm 1 – Thu thập dữ liệu tức thì trên di động** | | | |
| BR-01 | Ứng dụng phải hỗ trợ camera thông minh tự nắn thẳng viền và nén ảnh dưới 300KB. | BO-01 – thao tác dưới 0,3 giây, gửi siêu tốc | M |
| BR-02 | Ứng dụng phải hỗ trợ nhận diện giọng nói tiếng Việt tự nhiên và chuyển thành văn bản chuẩn xác. | BO-01, BO-06 – loại bỏ việc gõ phím | M |
| BR-03 | Ứng dụng phải hỗ trợ phát hiện cử chỉ lắc điện thoại 2 cái liên tiếp để gửi báo cáo khẩn cấp hoặc lệnh nhanh. | BO-01 – gửi lệnh khi tay đang bận làm việc | M |
| BR-04 | Ứng dụng phải có màn hình xem lại tóm tắt 2 giây và cho phép chạm tay sửa nhanh số liệu. | BO-02 – giảm tỷ lệ sai sót số liệu | M |
| BR-05 | Ứng dụng phải hoạt động ngoại tuyến (Offline-First), tự lưu khi mất sóng và tự gửi bù ngầm khi có mạng. | Đảm bảo tính liên tục của công việc | M |
| BR-06 | Ứng dụng phải có thư viện mẫu tác vụ thu thập nhanh, cho phép tùy chỉnh tên gọi và biểu tượng. | Tiện lợi cho người dùng | M |
| **Nhóm 2 – Nghiệp vụ Người dùng Cá nhân & Thuê bao (B2C Prosumer)** | | | |
| BR-18 | Hệ thống phải hỗ trợ quản lý tài khoản cá nhân và theo dõi hạn sử dụng gói thuê bao theo thời gian (Tháng / Quý / Năm) kèm thông báo gia hạn tự động. | BO-08 – mô hình kinh doanh thuê bao SaaS B2C | M |
| BR-19 | Ứng dụng phải tự động nhận diện và bóc tách số tiền, danh mục, thời gian từ câu nói chi tiêu tiếng Việt hoặc ảnh chụp hóa đơn để ghi vào Sổ chi tiêu cá nhân. | BO-06, BO-07 – ghi chép chi tiêu 1-chạm không cần gõ phím | M |
| BR-20 | Ứng dụng phải hỗ trợ tiếp nhận thông tin quan trọng tức thì qua giọng nói (Voice memo chuyển text), chụp ảnh tài liệu/chứng từ/sách trích xuất chữ (OCR) và ghi chú văn bản nhanh. | BO-06 – lưu giữ 100% thông tin quan trọng từ cuộc gọi/buổi gặp và đời sống | M |
| BR-21 | Ứng dụng phải cho phép người dùng cá nhân gắn nhãn (hashtag) và tìm kiếm nhanh các khoản chi hoặc thông tin quan trọng đã ghi lại. | Quản lý tri thức và tra cứu nhanh trong 1 giây | S |
| BR-22 | Ứng dụng phải cho phép người dùng cá nhân tự cấu hình đẩy thẳng dữ liệu vào file Google Sheets hoặc Notion riêng của họ. | Tính mở và trao quyền tự chủ dữ liệu cho cá nhân | M |
| BR-23 | Dữ liệu cá nhân (chi tiêu, ghi chú riêng tư) phải được bảo mật tuyệt đối, lưu trữ trong vùng nhớ an toàn trên thiết bị và không bị chia sẻ ra ngoài. | Quyền riêng tư và bảo mật thông tin cá nhân | M |
| BR-24 | Hệ thống cho phép người dùng cá nhân chuyển đổi linh hoạt giữa giao diện Chi tiêu (Expense Mode), Giao diện Tiếp nhận thông tin (Info Capture Mode) và Giao diện Doanh nghiệp (Enterprise Mode). | Đa năng, tiện lợi trong một ứng dụng duy nhất | S |
| **Nhóm 3 – Bảo mật và An toàn thông tin** | | | |
| BR-07 | Dữ liệu truyền từ điện thoại về văn phòng phải được mã hóa đầu cuối bằng chuẩn AES-256. | BO-05 – bảo vệ bí mật kinh doanh | M |
| BR-08 | Mỗi gói tin phải được gắn chữ ký xác thực toàn vẹn HMAC-SHA256 để chống sửa đổi trên đường truyền. | BO-05 – chống gian lận dữ liệu | M |
| BR-09 | Máy chủ phải kiểm tra độ trễ gói tin (không lệch quá 5 phút) và chặn đứng các gói tin gửi lặp lại. | Chống tấn công phát lại gói tin cũ | M |
| BR-10 | Ứng dụng phải hỗ trợ mở khóa nhanh bằng sinh trắc học (vân tay / khuôn mặt) và tự khóa sau 5 lần nhập sai. | Bảo vệ thiết bị khi thất lạc | M |
| **Nhóm 4 – Cổng tiếp nhận trung tâm và Tự động hóa Doanh nghiệp** | | | |
| BR-11 | Máy chủ tiếp nhận văn phòng phải hoạt động liên tục 24/7 để tiếp nhận gói tin từ thiết bị di động. | Đón nhận dữ liệu mọi lúc mọi nơi | M |
| BR-12 | Máy chủ phải tự động phân luồng và điền số liệu vào các cột trong bảng tính Excel / Google Sheets chỉ sau dưới 3 giây. | BO-04 – tự động hóa luồng thông tin | M |
| BR-13 | Hệ thống phải cung cấp trang web quản trị thiết bị để xem danh sách máy và bấm nút khóa thiết bị từ xa. | Thu hồi quyền truy cập khi mất máy | M |
| BR-14 | Hệ thống phải hỗ trợ kết nối thiết bị di động mới với máy chủ bằng mã mời xác thực ngắn 8 ký tự. | Đơn giản hóa việc cài đặt cho nhân viên | M |
| BR-15 | Ứng dụng nên phát âm báo phản hồi bằng giọng nói tiếng Việt ngắn khi gửi thành công. | Người dùng yên tâm cất máy vào túi | S |
| BR-16 | Ứng dụng nên cho phép xuất và nạp file sao lưu cài đặt khi nhân viên đổi điện thoại mới. | Tiết kiệm công sức cài đặt lại | S |
| BR-17 | Hệ thống có thể chuyển đổi linh hoạt giao diện sáng / tối (Dark Mode) theo điều kiện ánh sáng. | Tiện dụng khi làm việc ban đêm | C |

# 8. Quy tắc nghiệp vụ

| Mã | Quy tắc | Áp dụng cho |
| --- | --- | --- |
| BRL-01 | Mọi file ảnh chụp trước khi phát đi bắt buộc phải được nén dung lượng xuống dưới 300 Kilobyte. | BR-01 |
| BRL-02 | Khi mất sóng mạng, ứng dụng tuyệt đối không báo lỗi xóa dữ liệu; bắt buộc cất vào bộ nhớ đệm an toàn và tự gửi bù khi có mạng. | BR-05 |
| BRL-03 | Mỗi gói tin gửi đi có mã định danh ngẫu nhiên 1 lần (Nonce); máy chủ từ chối nếu mã này xuất hiện lần thứ 2 trong 5 phút. | BR-09 |
| BRL-04 | Máy chủ văn phòng chỉ chấp nhận gói tin có thời gian phát sinh cách thời điểm hiện tại không quá 5 phút (trừ gói tin lưu ngoại tuyến). | BR-09 |
| BRL-05 | 100% gói tin gửi về máy chủ công ty phải có chữ ký số xác thực HMAC; sai chữ ký máy chủ lập tức hủy bỏ. | BR-08 |
| BRL-06 | Khi phát hiện thiết bị bị thất lạc, quản trị viên bấm nút khóa trên web; máy chủ từ chối tiếp nhận mọi dữ liệu từ thiết bị đó ngay tức thì. | BR-13 |
| BRL-07 | Mã mời kết nối doanh nghiệp (INV-XXXX) gồm 8 ký tự và chỉ có hiệu lực sử dụng trong vòng 24 giờ kể từ khi tạo. | BR-14 |
| BRL-08 | Cập nhật ứng dụng phiên bản mới bắt buộc bảo toàn nguyên vẹn 100% danh mục nút bấm và dữ liệu đã lưu trong máy. | BR-16 |
| BRL-09 | Khi gói thuê bao cá nhân hết hạn theo thời gian, ứng dụng tự động chuyển về gói Miễn phí (Free) giới hạn 3 lần bóc tách AI/ngày, bảo toàn 100% dữ liệu lịch sử đã lưu. | BR-18 |
| BRL-10 | Khoản chi tiêu bóc tách bằng giọng nói bắt buộc phải xác định tối thiểu 2 trường: Số tiền (bằng số VND) và Tên danh mục (mặc định 'Chi tiêu khác' nếu chưa rõ). | BR-19 |
| BRL-11 | Toàn bộ dữ liệu ghi chép chi tiêu và thông tin quan trọng cá nhân thuộc quyền sở hữu riêng tư của người dùng; hệ thống tuyệt đối không gửi lên máy chủ doanh nghiệp khi đang ở Chế độ Cá nhân. | BR-23 |
| BRL-12 | Mỗi tài khoản thuê bao cá nhân trả phí được kích hoạt và đồng bộ sử dụng đồng thời trên tối đa 2 thiết bị di động của cùng một người dùng. | BR-18 |

# 9. Yêu cầu phi chức năng cấp cao

| Mã | Loại | Yêu cầu kỹ thuật chi tiết |
| --- | --- | --- |
| NBR-01 | Tốc độ (Hiệu năng) | Camera mở sẵn sàng dưới 0,3 giây; thời gian bóc tách AI giọng nói/chi tiêu dưới 1 giây; thời gian gửi tin và cập nhật bảng tính dưới 3 giây qua mạng 4G. |
| NBR-02 | Sẵn sàng & Ổn định | Phần mềm máy chủ văn phòng hoạt động 24/7 (uptime ≥ 99,9%), tự khởi động lại dịch vụ trong vòng 5 giây nếu sập nguồn. |
| NBR-03 | Tiết kiệm năng lượng | Ứng dụng tiêu thụ dưới 3% dung lượng pin cho một ngày làm việc ghi nhận thông thường; dung lượng bộ cài app < 50MB. |
| NBR-04 | Bảo mật thông tin | Mã hóa đầu cuối AES-256; dữ liệu lưu trên điện thoại nằm trong vùng nhớ an toàn của hệ điều hành iOS/Android; cam kết bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP. |
| NBR-05 | Dễ sử dụng | Người không rành công nghệ học 5 phút là dùng thành thạo; giao diện trực quan với các nút bấm to rõ, hỗ trợ thao tác 1 tay và phản hồi rung êm ái. |

# 10. Giả định, ràng buộc, phụ thuộc và rủi ro

## 10.1 Giả định

Nhân viên hiện trường và người dùng cá nhân sử dụng điện thoại thông minh (iPhone chạy iOS 15+ hoặc Android 10+) có camera và micro hoạt động tốt. Văn phòng công ty có sẵn máy tính kết nối Internet ổn định và có nguồn điện liên tục để cài đặt máy chủ tiếp nhận.

## 10.2 Ràng buộc

Tổng vốn đầu tư phát triển hệ thống không vượt quá 155 triệu đồng (ngân sách phê duyệt 149,09 triệu đồng tương đương 82 ngày công). Thời gian hoàn thành và đưa vào sử dụng trong vòng 4 tháng. Tuân thủ nghiêm ngặt Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.

## 10.3 Phụ thuộc

Tính năng chuyển giọng nói thành văn bản phụ thuộc vào bộ nhận diện tiếng Việt tích hợp sẵn trên hệ điều hành điện thoại (Apple Speech / Google Voice). Tính năng đọc ảnh tự động phụ thuộc vào dịch vụ trí tuệ nhân tạo (OCR API). Cổng thanh toán thuê bao định kỳ phụ thuộc vào Apple App Store (In-App Purchase) và Google Play Billing.

## 10.4 Rủi ro

| Rủi ro tiềm ẩn | Biện pháp giảm thiểu |
| --- | --- |
| Nhân viên quen dùng Zalo, ngại thay đổi | Thiết kế ứng dụng 1 chạm tối giản, tổ chức hướng dẫn 30 phút, ưu tiên duyệt chi phí qua app |
| Môi trường hiện trường thiếu sóng mạng | Tích hợp kiến trúc ngoại tuyến (Offline-First) tự lưu máy và tự gửi bù ngầm khi có sóng |
| Máy chủ văn phòng bị ngắt điện đột ngột | Điện thoại tự động giữ gói tin chờ máy chủ phục hồi; máy chủ tự chạy lại dịch vụ trong 5 giây |
| Người dùng cá nhân lo ngại về quyền riêng tư chi tiêu | Lưu trữ cục bộ bảo mật, đẩy trực tiếp vào Google Sheets riêng của họ, không thu thập dữ liệu cá nhân |

# 11. Thuật ngữ

| Thuật ngữ | Giải thích theo cách thông thường dễ hiểu |
| --- | --- |
| BRD | Business Requirements Document – Tài liệu yêu cầu nghiệp vụ hệ thống |
| Subscription | Mô hình tài khoản thuê bao trả phí theo thời gian (Tháng / Quý / Năm) |
| Personal Pro Mode | Chế độ người dùng cá nhân mua bản quyền theo thời gian để quản lý chi tiêu và tiếp nhận thông tin quan trọng |
| Enterprise Mode | Chế độ làm việc doanh nghiệp kết nối máy chủ văn phòng qua mã mời bảo mật |
| Expense Tracker | Bộ tính năng ghi chép và phân tích chi tiêu cá nhân thông minh bằng Giọng nói, Ảnh hóa đơn, Text |
| Important Information Capture | Bộ tính năng tiếp nhận tức thì thông tin cuộc gọi, buổi gặp, tài liệu từ giọng nói, ảnh chụp và văn bản |
| Multimodal Input | Khả năng thu thập thông tin đa phương thức: Giọng nói (Voice), Hình ảnh (Image OCR), Cử chỉ (Motion) và Chữ viết (Text) |
| Offline-First | Cơ chế ưu tiên hoạt động ngoại tuyến: mất mạng vẫn dùng bình thường, có mạng tự gửi bù |
| Smart Scanner | Tính năng camera thông minh tự tìm viền tài liệu/hóa đơn, nắn thẳng góc nghiêng và làm nét chữ |
| Speech-to-Text | Tính năng nghe giọng nói tiếng Việt và tự động chuyển đổi thành văn bản gõ máy có dấu |
| AES-256 | Chuẩn mã hóa bảo mật cao cấp nhất hiện nay, dùng để khóa an toàn dữ liệu truyền qua mạng |
| HMAC-SHA256 | Chữ ký số gắn vào gói tin để kiểm tra tính toàn vẹn, chống bị sửa đổi dữ liệu trên đường truyền |
| Central Gateway | Phần mềm máy chủ trung tâm đặt tại văn phòng làm nhiệm vụ tiếp nhận dữ liệu 24/7 |
| Local Vault | Vùng nhớ an toàn mã hóa riêng trên điện thoại lưu trữ thông tin cá nhân của người dùng |
| Nonce | Mã số ngẫu nhiên dùng một lần duy nhất gắn vào gói tin để phòng chống việc gửi lặp dữ liệu |
| MoSCoW | Phương pháp sắp xếp mức độ ưu tiên: Must have (bắt buộc), Should have (nên có), Could have (có thể có) |
| KPI | Key Performance Indicator – Chỉ số đo lường hiệu quả công việc |

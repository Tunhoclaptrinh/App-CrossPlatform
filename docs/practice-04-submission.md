# Báo cáo Thực hành 4 — StudyFlow: API & Offline Mode

**Sinh viên:** Nguyễn Tiến Tuấn  
**Mã sinh viên:** B23DCCC173  
**Lớp học phần:** RIPT1412-20261-01  
**Repository:** https://github.com/Tunhoclaptrinh/App-CrossPlatform  
**Nhánh:** `feat/practice-04-api-offline`  
**Link bài làm:** https://github.com/Tunhoclaptrinh/App-CrossPlatform/tree/feat/practice-04-api-offline  

## 1. Mục tiêu và phạm vi

Nâng cấp ứng dụng quản lý học tập của Thực hành 3 để sử dụng REST API và hoạt động offline trên một thiết bị. Ứng dụng quản lý hồ sơ sinh viên, môn học, thời khóa biểu, bài tập và kết quả học tập. Phần giao diện tiếp tục dùng bộ component, theme, nền mesh và hệ thống điều hướng của codebase để bảo đảm tính nhất quán.

## 2. Công nghệ và kiến trúc

Ứng dụng sử dụng React Native CLI 0.87.1, TypeScript, React Navigation Bottom Tabs kết hợp Native Stack, NetInfo và AsyncStorage. Backend thực hành sử dụng json-server 0.17.4, dữ liệu tại db.json và độ trễ phản hồi 800 ms.

Service từng tài nguyên gọi qua API client chung với timeout 10 giây và chuẩn hóa lỗi HTTP, timeout, mất kết nối. Màn hình nhận dữ liệu qua Context/hook; Context là lớp truy cập vào Zustand có sẵn của base. Cache và outbox được lưu chung trong cơ chế persistence hiện có, tránh tạo nhiều nguồn dữ liệu cạnh tranh.

**Khác biệt cần công khai:** đề nêu Expo, JavaScript và một số tên file/cấu trúc cụ thể; bài này giữ React Native CLI, TypeScript và quy ước base đã có. Chi tiết tương đương và rủi ro chấm hình thức được ghi trong [giải trình](practice-04-defense.md); không tuyên bố chạy được bằng Expo Go.

## 3. Chức năng đã triển khai

| Nhóm | Chức năng |
| --- | --- |
| Tổng quan | Hồ sơ, môn đang học, bài tập theo hạn, dữ liệu dùng chung từ API |
| Môn học | FlatList, tìm kiếm tên/mã có hỗ trợ tiếng Việt, lọc học kỳ, chi tiết theo ID |
| Lịch học | Chọn ngày/tuần, thông tin môn/thời gian/phòng, chi tiết buổi học |
| Bài tập | Lọc môn/trạng thái/quá hạn, đổi trạng thái lạc quan, thêm bài tập, chi tiết |
| Cá nhân | Chỉnh họ tên/email/điện thoại, giữ mã sinh viên/lớp/ngành |
| Kết quả | Lọc học kỳ, GPA theo tín chỉ, tín chỉ tích lũy, chi tiết thành phần điểm |
| Điều hướng | 5 tab với 5 stack riêng, tham số chi tiết ID, tiêu đề theo mục được chọn |
| Trạng thái | Loading, error/retry, empty, pull-to-refresh, last updated và pending |

Giữ các khả năng dùng cá nhân của TH3: thêm/sửa/xóa dữ liệu liên quan, tùy chỉnh công thức điểm, theme/ngôn ngữ và sao lưu/khôi phục JSON có kiểm tra. Đây là chức năng bổ sung kế thừa; không tự tính thành điểm thưởng của đề.

## 4. Cache và đồng bộ

Khi mở ứng dụng, dữ liệu đã lưu được hiển thị trước, sau đó tải API khi có kết nối. Khi offline, banner thông báo và thời điểm cập nhật giúp người dùng biết độ mới dữ liệu. Thay đổi trạng thái bài tập, thêm bài tập và sửa hồ sơ được cập nhật trên máy, lưu kèm action vào outbox, hiển thị nhãn chưa đồng bộ.

Khi có mạng, worker gửi tuần tự FIFO, chỉ xóa action sau khi thành công và dừng tại action lỗi. Worker cũng thử lại khi ứng dụng foreground và theo chu kỳ khi online. ID tạo trên client giúp tránh tạo trùng bài tập khi server đã nhận POST nhưng client mất phản hồi.

Trước khi PATCH, worker đọc bản ghi trên server. Nếu updatedAt server mới hơn thời gian thao tác offline, dữ liệu server được ưu tiên và ứng dụng thông báo xung đột. JSON Server không có transaction/ETag để khóa khoảng GET–PATCH, nên cơ chế này còn giới hạn khi nhiều client ghi đồng thời.

## 5. Công thức điểm

Điểm tổng kết tính theo trọng số thành phần. GPA hệ 4 bằng tổng (điểm hệ 4 × tín chỉ) chia tổng tín chỉ của các môn đủ điểm. Dùng thang A ≥8.5, B+ ≥8, B ≥7, C+ ≥6.5, C ≥5.5, D+ ≥5, D ≥4, F <4. Môn F vẫn nằm trong mẫu số GPA nhưng không được tính tín chỉ tích lũy. Môn thiếu điểm được loại khỏi GPA và thông báo chưa đầy đủ.

## 6. Kiểm thử và hướng dẫn chạy

Các lệnh, kết quả kiểm thử và phạm vi Android đã kiểm chứng nằm tại [biên bản kiểm chứng](practice-04-verification.md). Hướng dẫn cài đặt, API và build APK xem README. Kịch bản video 3–5 phút tại [practice-04-demo.md](practice-04-demo.md).

## 7. Giới hạn và hướng phát triển

Bản thực hành dùng mock API chưa có xác thực/phân quyền, chưa triển khai server conditional write và đồng bộ đa thiết bị. Bản release demo dùng debug signing key, chưa phải bản phát hành store. iOS và thiết bị vật lý cần kiểm thử riêng. Có thể phát triển tiếp bằng backend xác thực, HTTPS, version/ETag cho xung đột, giám sát lỗi và kiểm thử trên nhiều kích thước màn hình.

**Trước khi nộp:** điền thông tin đầu báo cáo, đẩy đúng nhánh lên GitHub và quay/nộp video theo đề; không để các chỗ trống này trong bản nộp cuối.

# Rà soát StudyFlow trước Thực hành 4

Ngày rà soát: 02/11/2026. Tài liệu này là ghi chú phân tích, **không thuộc nguyên văn đề bài**.

## Nhánh và nguồn đề

- Đã chuyển từ `main` sang `feat/practice-03-study-management`, sau đó tạo `feat/practice-04-api-offline`.
- Điểm xuất phát bài 4: `4f1bffa` — bản mới nhất của nhánh bài 3 tại thời điểm rà soát. Không dùng lại phiên bản cũ chỉ dựa trên lịch sử trò chuyện.
- Nguồn: `/home/tuans-ubuntu/Downloads/De_bai_Thuc_hanh_4.docx`.
- Bản chuyển đầy đủ: [practice-04-assignment.md](practice-04-assignment.md).
- SHA-256 DOCX: `7b17b6cb057ca750c480a2e9ca91e2677fff68260c944b9ea7465888133e3401`.
- Đã đối chiếu 1.215 text run, 103 đoạn không rỗng ngoài bảng, 11 bảng và 5 khối mã; giữ thứ tự nội dung, đánh số, ký tự tiếng Việt, ngắt dòng mã và cây thư mục. Khối JSON mẫu parse hợp lệ. DOCX không chứa ảnh, nội dung comment hay footnote cần bổ sung. Ký tự HTML trong văn xuôi được escape để Markdown hiển thị đúng.
- Chưa sửa mã ứng dụng, chưa cài dependency, chưa merge `main`, chưa chuyển framework hoặc triển khai API trong bước chuẩn bị này.
- Giữ nguyên hai file chưa được Git theo dõi có sẵn: `CHAT_HISTORY.md`, `SOURCE_CODE.md`.

## Hiện trạng app đã đọc lại

| Phần | Hiện trạng trên nhánh bài 3 |
| --- | --- |
| Nền tảng | React Native CLI 0.87.1, React 19, TypeScript; pnpm 12.11.2, không có Expo trong dependencies. |
| Điều hướng | 5 Bottom Tabs, các chi tiết/editor/công cụ backup ở root Native Stack; chưa phải một Stack riêng cho mỗi tab. Có routes.ts nhưng vẫn có navigate dùng chuỗi trực tiếp. |
| Giao diện | StudyPage ghép ScreenWrapper/AppHeader/AppScrollView; StudyTabBar dùng AppBottomNav; một nền mesh tại AppNavigator, Theme Studio, segmented filters, header trái. **Bản mới nhất đã đặt header không overlay** để khắc phục chồng chữ/lỗi Android, giữ dock đáy nổi; cần giữ lựa chọn này khi nâng cấp. |
| Nghiệp vụ | CRUD môn/lịch/bài tập, điểm thành phần tùy chỉnh, hồ sơ/học kỳ, kiểm tra trùng lịch/mã, tìm kiếm/lọc, backup JSON share/paste. |
| Dữ liệu | Seed trong src/data/study; model src/types/study.ts; studyData/studentProfile/assignmentCompletion trong useAppStore. Khởi tạo từ seed, ghi AsyncStorage, bảo vệ hydrate và hoàn tác lỗi ghi. |
| API dùng chung | Có src/services/api/apiClient.ts, timeout mặc định 15 giây, trả ApiResponse; có đọc token từ storage. Chưa nối dữ liệu học tập với server. |
| Mạng | useNetworkStatus.ts hiện ping HTTP và kiểm tra khi foreground; chưa dùng NetInfo hoặc subscription mạng theo đề. |
| Offline | Có lưu dữ liệu cục bộ và hàng đợi tuần tự hóa **ghi local**. Chưa có outbox request HTTP, cache GET savedAt, replay khi online hoặc xử lý conflict updatedAt. |
| Điểm | Đã có phân loại A/B/C/D/F và GPA trọng số tín chỉ trong utils/study.ts, nhưng thiếu B+/C+/D+ theo bảng bài 4. Model chưa có semester/letter/total trực tiếp trên grade. |
| Base mới trên main | main có AppScreenLayout/AppNavigationTabBar và các cải tiến sau nhánh bài 3. Chưa tự merge; cần đánh giá tái sử dụng trước khi thay shell. |

## Khoảng cách với đề bài 4

1. **Server và dữ liệu:** json-server 0.17.4, delay 800 ms, đủ ít nhất 5 bản ghi ở *mỗi* tập (kể cả students), profile cố định `/students/1`, ID/quan hệ nhất quán; BASE_URL cấu hình riêng.
2. **API:** service riêng từng tài nguyên, request timeout 10 s và lỗi `{type,status,message}`; GET cả danh sách/chi tiết; POST assignment, PATCH trạng thái/hồ sơ; loading/data/empty/error-retry, pull-to-refresh.
3. **Cache và mạng:** NetInfo, cache-first rồi revalidate, lưu `{data,savedAt}`, offline banner mọi màn hình và thời điểm cập nhật cuối. Không dùng seed để che lỗi lần mở đầu khi chưa có cache.
4. **Outbox:** bền vững qua khởi động lại, optimistic UI, nhãn pending và tổng số chưa sync. Replay tuần tự, xóa khi thành công, giữ khi lỗi, thông báo số thay đổi đã đồng bộ; đối chiếu updatedAt và ưu tiên server mới hơn. Cần thiết kế ID bài offline để retry POST không tạo trùng.
5. **Điều hướng:** mỗi tab một Native Stack, route constants, chi tiết nhận `{id}` và tự lấy dữ liệu, tiêu đề tên mục qua setOptions, AssignmentForm/EditProfile/GradeList, badge số bài chưa xong.
6. **Nghiệp vụ bổ sung:** lọc học kỳ môn/điểm, lọc bài quá hạn, hạn bài mới không ở quá khứ, GPA đúng đủ 8 mức; F vẫn trong mẫu số GPA nhưng không cộng tín chỉ tích lũy.
7. **Nộp bài:** db.json + README chạy app/server, sơ đồ luồng và conflict policy; video 3–5 phút đủ 7 kịch bản. Đề không ấn định ngày nộp cụ thể.

## Những điểm cần thống nhất trước khi đổi kiến trúc

Đề ghi rõ “bắt buộc”, không nên tự suy luận TypeScript/Zustand/CLI hiện tại là tương đương hoàn toàn khi chấm:

- **Expo/Expo Go và RN CLI:** cần xác định giảng viên cho phép dùng CLI hiện tại hay phải chuyển Expo; các dependency native của base cần được đánh giá nếu chuyển.
- **Context API và Zustand:** đề yêu cầu AppDataContext/SyncContext, base yêu cầu state toàn cục tập trung trong useAppStore. Có thể dùng Context làm lớp cung cấp dữ liệu/actions từ store để tránh hai nguồn state, nhưng phải xác nhận cách đáp ứng tiêu chí chấm.
- **Đúng cây thư mục `.js`, default export và styles cuối file:** xung đột với TS/TSX, named exports và companion styles.ts của base. Đề còn trừ 0,25 điểm cho mỗi file/component sai. Cần thống nhất có chấp nhận cấu trúc tương đương hoặc adapter giữ đúng đường dẫn không; chưa tự tạo hàng loạt file sao chép chỉ để khớp tên.
- **Component thuần props:** các thẻ học tập hiện đọc useAppStore/useThemeMode trực tiếp. Đề giới hạn components chỉ nhận props, ngoại lệ OfflineBanner. Nếu áp dụng nghiêm cần truyền dữ liệu/actions từ screen/hook mà vẫn tận dụng UI base theo cách được chấp nhận.
- **Phạm vi CRUD cá nhân có sẵn:** bài 4 chỉ chỉ định write API cho assignment và profile, trong khi app hiện sửa/xóa cả môn/lịch/điểm/học kỳ. Phải thiết kế rõ phần nào đồng bộ, phần nào local để GET mới không ghi đè dữ liệu cá nhân ngoài ý muốn.

## Trình tự nâng cấp đề xuất

1. Thống nhất các ràng buộc kiến trúc trên, đối chiếu base mới ở main; tách sửa base thành commit riêng khi thực sự cần.
2. Chốt schema server/ID/adapter model, db.json, config và hợp đồng lỗi; giữ seed trên server, xử lý dữ liệu local cũ có chủ đích.
3. Làm cache/query + NetInfo, nối các luồng đọc/danh sách/chi tiết, trạng thái và pull-to-refresh.
4. Làm optimistic writes/outbox/conflict, bảo vệ retry và đồng bộ nền không ghi đè pending edits.
5. Hoàn thiện Stack theo tab, badge, form, lọc học kỳ/quá hạn và GPA đúng đề; giữ UI base/theme/nền đã thống nhất.
6. Kiểm tra 7 kịch bản bắt buộc, regression dữ liệu cá nhân, cập nhật README và chuẩn bị video demo.

## Kiểm tra bản nền ngày 02/11/2026

- `npm run lint`: đạt, 0 lỗi/0 cảnh báo ESLint.
- `npx tsc --noEmit`: đạt, 0 lỗi.
- `npm test -- --runInBand`: đạt 7 suite, 81/81 test.
- Chỉ đọc mã và tạo tài liệu Markdown; không build/chạy native lại trong bước rà soát này. Tài liệu kiểm chứng bài 3 là bằng chứng lịch sử, không coi là kiểm chứng API/offline bài 4.

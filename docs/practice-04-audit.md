# Tự review theo toàn bộ đề — Thực hành 4

Đối chiếu với bản chuyển nguyên văn [đề bài](practice-04-assignment.md). Mục tiêu là chạy đúng các luồng được chấm và giữ codebase dùng được; không tự quy đổi kết quả thành điểm của giảng viên.

## 1. Ma trận yêu cầu

| Mục | Triển khai / chứng cứ | Đánh giá |
| --- | --- | --- |
| Server | json-server 0.17.4, delay 800; db.json có 5/7/8/10/7 bản ghi, giữ dữ liệu TH3 và đủ trường bắt buộc | Đạt chức năng; dùng loopback thay LAN mặc định |
| Năm tab / năm stack | StudyTabs + HomeStack/CourseStack/ScheduleStack/AssignmentStack/ProfileStack; dock base, icon và badge số bài chưa xong | Đã kiểm thử navigation và native |
| Chi tiết | CourseDetail/SessionDetail/AssignmentDetail/GradeDetail nhận id, gọi detail hook, setOptions theo tên; back | Đã bỏ tham số date tùy chọn của TH3 để đúng id-only |
| A1 | api/client.ts: AbortController 10 s, HTTP status, RequestError; 5 service; screens không fetch/storage trực tiếp | Test HTTP/network/timeout đạt |
| A2 | Cả 5 tab dùng dữ liệu store từ API snapshot,4 chi tiết tự GET theo id; cache luôn dùng chung | Không hiển thị seed thay cho API bị lỗi; badge chờ snapshot đầu |
| A3 | StudyPage loading/error/retry khi chưa cache; danh sách có EmptyState; khi có cache lỗi hiển thị kèm dữ liệu cũ | Có kiểm thử; fresh-install API-off đã kiểm chứng trên package riêng, còn cần ghi hình |
| A4 | Courses/Assignments/Timetable/GradeList có refreshing/onRefresh; trang scroll dùng RefreshControl | Đã kiểm thử props và thao tác Android |
| A5 | AssignmentForm trong stack, POST; title không rỗng, hạn tương lai khi tạo; edit bài quá hạn vẫn được | Thử native offline tạo bài; test chặn dữ liệu sai trước outbox |
| A6 | Domain change+outbox ghi cùng persistence; HTTP online rollback, lỗi mạng giữ pending | Test rollback/network, native cập nhật trạng thái |
| B1 | NetInfo, banner offline toàn app; banner inline không che dock | Native máy bay/restart đạt |
| B2 | Cache từng resource/detail với savedAt trong một AsyncStorage envelope; cache-first/revalidate khi focus tab, gộp refresh đồng thời | Native cache qua force-stop/relaunch |
| B3 | FIFO action id/method/url/body/createdAt; pending từng bài/hồ sơ và tổng số | Native 2 status+1 new, pending 3 tồn tại qua restart |
| B4 | Reconnect/foreground sync; retry 15 s chỉ khi còn outbox; xóa khi thành công, lỗi đầu queue chặn action sau | Native thông báo sync 3 + đối chiếu db; test lost POST response |
| B5 | GET trước PATCH, so updatedAt; server mới hơn thắng và thông báo | Native profile conflict + test; race GET/PATCH và giờ client được giải trình |
| C | GradeList theo học kỳ, FlatList, GPA8 ngưỡng có trọng số, earned credits loại F, chi tiết thành phần điểm | Test 8 ngưỡng, creditF và filter/empty recovery |
| D: chia sẻ | AppDataContext/SyncContext facade trên Zustand đã có; cập nhật bài phản ánh các tab | Một nguồn state/persistence, không thêm store độc lập |
| D: hook | useNetworkStatus/useCachedQuery/useOutboxSync/useStudyDetail | Có cleanup timer/listener; context value memo hóa |
| D: presentation | Thẻ bài tập/buổi học nhận props và callback; screen controller đọc/ghi nghiệp vụ | Cải tiến so với TH3; base vẫn có hook theme/context nội bộ |
| Quy chuẩn UI | Shared tokens/styles.ts, ScreenWrapper qua StudyPage, base header/dock/theme/mesh, segmented ngắn, mobile gutters | Kiểm tra lại trên emulator; không tuyên bố mọi theme/font size đều đã kiểm thử |
| Điểm cộng | Không triển khai thêm SQLite/TanStack/notification/cloud trong đợt này | Không tự nhận điểm thưởng; dependencySQLite có sẵn không được tính là đã dùng |
| Bài nộp | db.json, README/dataflow/conflict, báo cáo/giải trình/demo script/evidence | Chưa thay người học điền danh tính, push GitHub hoặc quay/nộp video |

## 2. Những cải tiến từ self-review

1. Banner offline cũ che dock: base hỗ trợ inline và dùng cỡ nhỏ; vẫn dùng component thật của base.
2. Thanh cache/sync quá cao: chuyển thành hàng gọn, căn trái timestamp/pending, nút icon refresh có accessibilityLabel; lỗi và kết quả sync ở dòng riêng.
3. Hồ sơ chỉnh sửa bị lặp hero/academic fields: tách màn 3 ô liên hệ, khóa thông tin học vụ trong form này; có validation, pending save, bảo vệ back/hủy và vô hiệu hóa lưu khi chưa đổi.
4. Bảng điểm dùng lại cả trang cá nhân: tách FlatList riêng với bộ lọc học kỳ, GPA, tín chỉ tích lũy, row memo, empty recovery và kéo refresh.
5. Thẻ UI tự đọc/ghi store nghiệp vụ: đưa phần kết nối vào controller ở screens, giữ componentbase nhận props/callback.
6. note của buổi học từ API chưa được dùng: bảo toàn qua adapter/schema/backup/chỉnh sửa và hiển thị chi tiết.
7. Polling rỗi tải lại 5 resource mỗi 15 s: interval chỉ retry khi outbox còn dữ liệu; reconnect/foreground vẫn revalidate.
8. Kotlin/KSP không khớp: rootKotlin 2.2.10 → KSP2.2.10-2.0.2; build xác nhận không còn “too old for kotlin”. Sửa base tách commit.
9. Kiểm tra B2 bổ sung refresh mỗi lần focus tab, giữ cache trên màn hình; coalesce các request đồng thời để tránh tải lặp.
10. README mở đầu vẫn nói TH3: đưa hướng dẫn TH4 và quy trình 3 terminal lên đầu; phân biệt install command/Metro/release.

## 3. Rủi ro chấm hình thức còn lại — cần trình bày thẳng

Đề mục 5 ghi **đúng tên file/vị trí** và trừ 0,25 cho mỗi sai lệch. Codebase được giữ theo yêu cầu người dùng: React NativeCLI/TypeScript, cây thư mục Study/<Screen>, named exports và companion styles.ts. Đây **chưa phải tuân thủ nguyên xi** Expo/JavaScript/cây thư mục/exportdefault/StyleSheet-cuối-file của đề. Tài liệu giải trình và ánh xạ giúp giảng viên đánh giá tương đương, nhưng không bảo đảm được miễn trừ hình thức.

Không tạo hàng loạt file.js re-export giả chỉ để đủ tên: chúng không biến codebase thành Expo và làm việc bảo trì khó hơn. Nếu giảng viên chấm cấu trúc tuyệt đối thì cần xác nhận khả năng chấp nhận kế thừa base trước khi nộp; không che rủi ro này bằng tuyên bố “đã đạt 10 điểm”. Bộ component base tiếp tục đọc theme/context theo thiết kế chung; các hook giao diện đó cũng là khác biệt so với presentation-only tuyệt đối trong đề.

## 4. Kiểm chứng và cách bảo vệ

Xem [biên bản](practice-04-verification.md) cho kết quả thực tế; [giải trình](practice-04-defense.md) cho quyết định kiến trúc và [báo cáo](practice-04-submission.md) cho phần văn nộp. Khi bảo vệ, mở video cho 7 kịch bản trước, sau đó chỉ rõ service/client, outbox worker, test rollback/conflict và ánh xạ tệp. Không chỉ trình chiếu giao diện khi chức năng đồng bộ chưa được chứng minh.

Tổng cuối: 95 tests/9 suites đạt; kiểm chứng thêm tương phản 48 tổ hợp, fresh-install API-off/retry trên appId riêng và layout 360 dp. Xem biên bản để biết phạm vi và ảnh thực tế.

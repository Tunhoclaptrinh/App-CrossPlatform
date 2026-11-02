# Giải trình kỹ thuật — Thực hành 4: API & Offline Mode

Tài liệu dùng để bảo vệ và đính kèm bài nộp. Đây là giải thích lựa chọn triển khai, không sửa nguyên văn đề tại [practice-04-assignment.md](practice-04-assignment.md). Kết quả và giới hạn kiểm chứng được ghi riêng tại [practice-04-verification.md](practice-04-verification.md).

## Nội dung có thể dùng khi nộp bài

Em phát triển phiên bản Thực hành 4 từ ứng dụng StudyFlow đã hoàn thành ở Thực hành 3. Phiên bản nâng cấp thay nguồn dữ liệu học tập bằng REST API của json-server 0.17.4, bổ sung NetInfo, cache AsyncStorage, cập nhật lạc quan và hàng đợi thao tác offline. Khi mạng trở lại, ứng dụng gửi hàng đợi theo thứ tự và xử lý xung đột bằng updatedAt, ưu tiên dữ liệu máy chủ mới hơn. Em giữ bộ component, theme và quy tắc tổ chức mã của codebase để bảo đảm tính nhất quán và tránh viết lại phần giao diện đã sử dụng được.

Ứng dụng tiếp tục dùng React Native CLI và TypeScript thay vì chuyển sang Expo Go và JavaScript. Các chức năng React Native/React Navigation/AsyncStorage/NetInfo vẫn được triển khai trực tiếp; bản Android có thể build APK chứa JavaScript để demo offline mà không cần Metro. Context API cung cấp dữ liệu và trạng thái đồng bộ từ store Zustand đã có, không tạo thêm một nguồn state cạnh tranh. Các khác biệt về tên tệp, cấu trúc và component được đối chiếu bên dưới để giảng viên kiểm tra được phần triển khai tương ứng.

Đây là phương án kỹ thuật được lựa chọn để tiếp nối bài 3 và tái sử dụng codebase. Nó không có nghĩa là giảng viên đã chấp thuận miễn các yêu cầu Expo hoặc cây thư mục JavaScript. Nếu các yêu cầu hình thức được chấm tuyệt đối, phần khác biệt này vẫn cần được giảng viên xem xét.

## Các quyết định và lý do

| Vấn đề | Quyết định | Căn cứ kỹ thuật và cách kiểm tra |
| --- | --- | --- |
| Expo / Expo Go | Giữ React Native CLI 0.87.1 / New Architecture | Bài 3 đã có Android/iOS native và dependency native; tránh chuyển nền tảng không cần thiết cho API/offline. Nộp APK nhúng bundle và lệnh build. Không tuyên bố chạy bằng Expo Go. |
| TypeScript / tên `.js` | Dùng `.ts`/`.tsx`, giữ conventions hiện có | Kiểm tra tĩnh model API, outbox và route; file tương đương được liệt kê trong bảng ánh xạ. Không tạo file `.js` rỗng để giả vờ đáp ứng. |
| Context / Zustand | AppDataContext và SyncContext là façade trên useAppStore | Context cung cấp dữ liệu/actions qua provider; Zustand là nguồn state duy nhất, AsyncStorage vẫn là nơi lưu bền vững. Màn hình đọc dữ liệu qua useAppData, trạng thái đồng bộ được cung cấp qua SyncContext. |
| Cache / outbox keys | Lưu cache và outbox trong cùng envelope `@app/unified_store` | Một lần ghi durable chứa cả optimistic data và action giúp tránh trường hợp dữ liệu đã đổi nhưng mất request chờ. Cache vẫn có `{data,savedAt}`, outbox vẫn có `{id,method,url,body,createdAt}` và metadata định danh. Có module storage/cache, storage/outbox. |
| API client hiện có | Client học tập riêng tại src/api/client.ts | Hợp đồng đề yêu cầu throw `{type,status,message}`, timeout 10 s và tầng API không đọc AsyncStorage; client cũ trả ApiResponse, timeout 15 s và đọc token. Không thay đổi client dùng chung gây ảnh hưởng demo/auth của base. |
| Header/tab | Mỗi tab có Native Stack độc lập; dùng AppHeader/AppBottomNav | Giữ giao diện base, header trái, nền mesh, back và theme. Chi tiết truyền `{id}`, lấy endpoint chi tiết, cập nhật title qua setOptions. Các route root cũ được giữ để tương thích liên kết trước đây. |
| Styles cuối file / default export | Tiếp tục companion styles.ts, design tokens và exports hiện có | Theo AGENTS.md và skill của repo. API/service/hook mới được phân tầng, không viết fetch trong screen. Không nhân đôi component chỉ để đổi tên. |
| Component đọc theme/state | Giữ composition base và hook theme/store đã có | Quy tắc base đòi đồng bộ giao diện qua useThemeMode. Đây là khác biệt thực tế với quy tắc component thuần props trong đề, không chỉ thay phần mở rộng tệp. Các màn hình dùng hooks/context cho API; không đưa fetch vào thẻ UI. |
| CRUD cá nhân ngoài đề | Đồng bộ thêm môn/lịch/điểm và xóa bài qua cùng outbox | Không bỏ tính năng người dùng bài 3 đã có, không để lần GET kế tiếp âm thầm ghi đè chỉnh sửa. Học kỳ và appearance vẫn là cấu hình local. json-server hỗ trợ thêm các endpoint CRUD này. |
| Điểm và GPA | Đủ A/B+/B/C+/C/D+/D/F đúng bảng đề | GPA có trọng số tín chỉ; môn F tính vào mẫu số GPA nhưng không cộng tín chỉ tích lũy. Môn chưa đủ điểm không coi là điểm 0. Công thức mặc định 10/30/60; thành phần tùy chỉnh của bài 3 giữ dưới dạng extension của API. |
| Dữ liệu cá nhân trước nâng cấp | Giữ một bản backup trước lần bật API đầu tiên | Bản này lưu trong cùng store và có nút chia sẻ tại Dữ liệu & sao lưu. Không lấy seed giả làm cache GET; chưa tải API thành công phải hiển thị lỗi hoặc trạng thái offline chưa có cache. |
| Mạng LAN / Internet | Dùng NetInfo.isConnected, phân biệt server lỗi với mất mạng | Mock API có thể chạy trong LAN không có Internet công cộng. isInternetReachable=false không đồng nghĩa server LAN không truy cập được. Mất kết nối thì banner offline; server tắt khi Wi-Fi còn hoạt động là lỗi API có retry. |
| Bản demo offline | APK release đóng gói bundle, ký bằng debug key của base | Mở lại app debug khi máy bay có thể không tải được Metro dù cache đúng. APK demo tự chứa JS xử lý được trường hợp này; debug key không phải khóa phát hành store. |

## Luồng dữ liệu và tính nhất quán

```mermaid
flowchart LR
    Screen[Màn hình] --> Context[Context / hooks]
    Context --> Store[useAppStore]
    Context --> Sync[Query / Sync engine]
    Sync --> Service[Service từng tài nguyên]
    Service --> Client[API client 10s]
    Client --> API[json-server]
    Store --> Local[AsyncStorage: data + cache + outbox]
    Local --> Store
    Sync --> Store
```

GET thành công được kiểm tra model/quan hệ, lưu snapshot cùng savedAt và cập nhật dữ liệu dùng chung. Lúc mở app, cache được áp dụng trước request mạng. Khi refresh xảy ra trong lúc còn thay đổi offline, các action pending được phủ lên snapshot mới, nên dữ liệu máy chủ cũ không xóa sửa đổi chưa gửi.

Ghi dữ liệu trước hết kiểm tra form, cập nhật giao diện và ghi đồng thời outbox vào AsyncStorage. Lỗi ghi local phải hoàn tác. Nếu offline hoặc request bị mất mạng, giữ action pending; không chặn người dùng. Lỗi HTTP của thao tác online được báo và hoàn tác. Đồng bộ dùng một worker tuần tự; lỗi ở đầu hàng đợi sẽ ngăn gửi vượt các action sau.

## Xử lý xung đột B5

Trước PATCH, ứng dụng GET bản ghi hiện tại và so sánh updatedAt máy chủ với createdAt của thao tác offline. Nếu server mới hơn, bỏ các action cũ trên cùng bản ghi, tải lại dữ liệu máy chủ và hiển thị thông báo xung đột; không gửi PATCH ghi đè. Các thao tác mới hơn vẫn được giữ. Những timestamp này dùng ISO 8601 và so sánh thời điểm thực, không so chuỗi đã định dạng theo locale.

JSON Server không cung cấp transaction/ETag cho compare-and-swap: có một khoảng thời gian giữa GET và PATCH. Cách này đáp ứng bài thực hành và kịch bản chỉnh db.json trước reconnect, nhưng không bảo đảm chống mọi race của nhiều client thật. Triển khai production cần version/ETag hoặc kiểm tra conditional update trên server. Đồng hồ thiết bị cũng cần chính xác; demo trên cùng môi trường giờ đồng bộ.

POST offline dùng ID do client sinh và giữ nguyên trong mọi lần retry. Worker kiểm tra ID trước khi POST; nếu lần gửi trước đã tạo bản ghi nhưng mất phản hồi, lần sau không tạo trùng. Với DELETE đã hoàn tất, GET 404 được coi là đã đạt trạng thái mong muốn. Khi server có hành vi hoặc dữ liệu không hợp lệ, không tự bỏ request đang lỗi.

## Ánh xạ cấu trúc đề với mã nguồn

| Nhóm đề | File/module thực tế |
| --- | --- |
| App.js / config.js / db.json | App.tsx / src/config.ts / db.json |
| api/client.js, 5 service | src/api/client.ts, studentService.ts, courseService.ts, sessionService.ts, assignmentService.ts, gradeService.ts |
| storage/keys,cache,outbox | src/storage/keys.ts, cache.ts, outbox.ts; durable transaction trong useAppStore.ts |
| context/AppDataContext,SyncContext | src/context/AppDataContext.tsx, SyncContext.tsx |
| hooks/useNetworkStatus,useCachedQuery,useOutboxSync | src/hooks/useNetworkStatus.ts, useCachedQuery.ts, useOutboxSync.ts; useStudyDetail.ts cho chi tiết |
| navigation/routes,AppNavigator và 5 Stack | src/navigation/routes.ts, AppNavigator.tsx, StudyTabs.tsx, HomeStack.tsx, CourseStack.tsx, ScheduleStack.tsx, AssignmentStack.tsx, ProfileStack.tsx |
| screens/home,courses,schedule,assignments,profile | src/screens/Study/Overview,Courses,CourseDetail,Timetable,SessionDetail,Assignments,AssignmentDetail,Editor,Profile,EditProfile,GradeList,GradeDetail |
| ScreenContainer / SearchBar / AppButton / FormInput | ScreenWrapper + StudyPage / AppSearchBar / AppButton / AppInput |
| OfflineBanner / LoadingView / ErrorView / EmptyState | OfflineBanner của base; trạng thái StudyPage dùng ActivityIndicator, EmptyState và AppButton retry |
| FilterChips / DaySelector | AppSegmentedControl và AppSelect cho bộ lọc; 7 ô chọn thứ trong Timetable |
| SyncBadge / LastUpdatedText | AppBadge và AppText trong StudyPage/thẻ bài tập/hồ sơ, lấy pending/savedAt từ store |
| CourseCard / SessionCard / AssignmentItem,StatusToggle | StudyCourseCard / StudySessionCard / StudyAssignmentCard + AppButton đổi trạng thái |
| GpaSummary / GradeRow / InfoRow | AppCard/AppText/AppBadge ghép tại Profile, GradeDetail và các dòng metadata |
| theme/colors,spacing,typography | src/constants/colors.ts và theme.ts, useThemeMode để theo tùy chọn người dùng |
| utils/date,gpa,validators | src/utils/study.ts, gpa.ts, validators.ts và studyData.ts |

## Phạm vi bảo vệ

Mục tiêu là đáp ứng các luồng được chấm và có chứng cứ chạy được, không cam kết số điểm thay giảng viên. Các khác biệt Expo, tên file/cây thư mục và component purity ở trên là rủi ro chấm hình thức còn lại. Không khai rằng đã dùng SQLite/TanStack Query/thông báo 24 giờ hoặc đã triển khai cloud nếu chưa thực hiện. Các cải tiến chất lượng như retry POST không trùng, bảo toàn dữ liệu cá nhân và kiểm thử lỗi là phần bổ sung kỹ thuật, không tự quy thành điểm thưởng mục 8.


## Bổ sung sau tự review theo toàn bộ đề

Thẻ bài tập/buổi học đã được chuyển thành component trình bày nhận dữ liệu/callback; controller ở tầng screens kết nối store và toast. Giữ hook theme của base trong UI để tôn trọng giao diện chung; chưa tuyên bố mọi component base thỏa quy tắc không đọc Context của đề. EditProfile đã tách form liên hệ riêng, GradeList dùng FlatList riêng; cả bốn route chi tiết chỉ truyền id. API session.note được bảo toàn qua cache/sửa/backup. Chi tiết từng tiêu chí và những khác biệt vẫn cần giải trình tại [bảng tự review](practice-04-audit.md).

# Rà soát base và giao diện — 02/11/2026

## Mốc so sánh và cách đưa về base

- Nhánh học tập: `feat/practice-04-api-offline`; mốc trước lượt rà: `07bd528`.
- `main` lúc rà: `50b00f3`. Nhánh học tập và main có lịch sử phát triển riêng; diff hai đầu từng liệt kê các component mới của main như bị xóa. Đó là chênh lệch nhánh, không phải chủ trương bỏ component base.
- Nhánh nhận các sửa chung: `fix/base-ui-review`, tạo trực tiếp từ main hiện tại. Worktree riêng `/tmp/react-native-base-ui-review`, dependency cài độc lập theo lockfile của base.
- Không chuyển màn hình Study, dữ liệu mẫu, API bài tập, outbox hoặc store học tập sang base. Không hạ phiên bản navigation của main. Giữ script Android, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar, AppSwipeableRow, AppCard surface/gap/disabled và các bài kiểm thử có trên main.
- Các sửa base được tách khỏi sửa nghiệp vụ. `main` và remote chưa được cập nhật tự động.

## Đối chiếu các thay đổi buổi chiều

| Commit nguồn | Kết luận | Căn cứ / phạm vi |
| --- | --- | --- |
| `c89af31` | Giữ phần build chung | Babel config đã tham chiếu plugin export namespace; pnpm cần dependency trực tiếp. Giới hạn hai worker cho bundle Android. |
| `a8a06dc` | Giữ | hermes-compiler phải hiện diện trực tiếp ở project root theo phiên bản RN0.87.1 để Gradle tìm được compiler khi bundle release. |
| `db03999` | Giữ như tùy chọn | OfflineBanner inline tham gia layout, tránh che dock. Floating vẫn là mặc định để không đổi hành vi caller cũ. |
| `ee92a64` | Giữ ở nhánh bài tập | API, cache/outbox và đồng bộ thuộc bài thực hành; không phải API của component base. |
| `7dedde6` | Giữ | Root Kotlin2.2.10 khớp bản Kotlin/KSP thực tế; không sửa node_modules hoặc che cảnh báo. |
| `b05bf2e` | Giữ ở nhánh bài tập | Card nhận props, form hồ sơ, bảng điểm, ghi chú và luồng sync là nghiệp vụ Study. |
| `0bfe910` | Giữ có kiểm tra | Trắng trên emerald sáng không đạt4.5:1; label nút chọn đen/trắng theo độ sáng, minimum target44dp. Màu nền/accent vẫn giữ. |
| `021ae67` | Giữ phần còn thiếu | Button role/label/busy/disabled cần cho trợ năng và UI automation. AppCard trên main đã có API trợ năng đầy đủ hơn, giữ API mới đó. |
| `d35284c` | Giữ ở nhánh bài tập | Revalidate khi focus và gộp request phục vụ cache của Study. |
| `c759d06` | Tài liệu bài tập | Không đưa toàn bộ tài liệu bài tập vào README base. |
| `07bd528` | Giữ, rà tiếp | Pill phải có radius pill mặc định, không phụ thuộc preset card. Dock bớt xuyên chữ, có selected fill/border rõ hơn; vẫn cho tùy biến theme. |

Các cải tiến dùng chung từ bài3 (date input, multiline radius, căn trái header, segmented accessibility, theme navigation, success button) đã có trên main qua các commit tương ứng. Không chép lại phiên bản cũ từ nhánh Study.

## Những điểm chỉnh thêm trong lượt rà

1. Chữ trên tonal button, primary badge, chip chọn, outline segment và option đang chọn dùng helper chung `readableAccentColor`. Ưu tiên primary, sau đó primaryDark; nếu cả hai thiếu tương phản trên nền tonal thì dùng đen/trắng. Kiểm tra tất cả sáu accent ở cả sáng/tối, không mặc định chữ màu primary luôn đủ rõ.
2. `infoText` sáng chuyển cyan700. Lỗi biểu mẫu và label thao tác nguy hiểm dùng errorText; màu fill error vẫn giữ cho nền, icon hoặc trạng thái phù hợp.
3. Highlight của AppCard kính chạy theo radius thực tế của thẻ và không bắt touch. Card giữ radius.card, textarea giữ radius.card, control một dòng dùng radius.control; pill header/dock giữ hình capsule có chủ đích. Không bo tất cả thành cùng một bán kính.
4. Hai biến thể dock floating/frosted dùng cùng card-colored F5 (~96%) để giảm xuyên chữ. Không giảm opacity toàn container vì sẽ làm chữ và icon mờ theo.
5. Riêng Study: hạn nộp quá hạn dùng errorText; chữ số liệu/mã môn/lịch dùng helper màu đọc được; chữ/chấm trên ngày được chọn dùng màu đen/trắng theo fill. Không thêm theme manager hoặc bảng màu Study riêng.

## Rà màn hình thực tế

Đã mở và xem ảnh emulator Android14: năm tab chính ở sáng/tối; chi tiết môn, buổi học, bài tập và điểm; sửa hồ sơ; bảng điểm; thêm bài tập (đầu/cuối form); dữ liệu & sao lưu. Kiểm tra tiêu đề dài, nút quay lại/thêm/sửa/theme, pill action group, padding, badge xuống dòng, textarea, nút lưu/hủy, selected tab và nội dung cuộn qua dock. Không bấm lưu/xóa/reset dữ liệu khi rà.

Dock là overlay theo thiết kế hiện tại: nội dung đi phía sau khi cuộn và có bottom padding để đưa mục cuối/nút cuối lên trên dock. Không coi một mục đang ở giữa hành trình cuộn phía sau dock là mất dữ liệu hoặc mất khả năng thao tác.

Kiểm tra tự động tách theo từng nhánh và ghi kết quả cuối ở phần dưới. Kiểm tra tương phản chỉ bao phủ các cặp màu opaque đã nêu; màu custom trong Theme Studio, alpha compositing, thiết bị thật/iOS và toàn bộ mức tăng chữ của hệ điều hành chưa được chứng nhận. Không tuyên bố toàn ứng dụng đạt WCAG từ một số phép đo màu.

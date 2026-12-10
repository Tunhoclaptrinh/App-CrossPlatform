# AI trên thiết bị: kiểm tra và cảnh báo — 05/11/2026

Baseline app8a16e27, workspace2b292d7. Đợt này hoàn thiện **kiểm tra/đề xuất an
toàn**, chưa cài runtime LLM hoặc tải weights. Quyền native/dependency đang xin
riêng theo Rule0; không coi bộ nhận diện từ khóa là foundation model đã chạy.
[Proposal runtime](../../tai-lieu/on-device-ai-2026-11-05/NATIVE_RUNTIME_PROPOSAL.md).

## Đã triển khai

Cài đặt → **AI trên thiết bị** đọc RAM tổng, MemAvailable và dung lượng trống.
Đề xuất profile nhỏ phù hợp ngôn ngữ: English có SmolLM2 135M; vi/en có candidate
Qwen3 0.6B. Chưa có artifact download manifest đã pin/kiểm SHA hoặc bộ chạy model,
nên không có nút cài giả hoặc tự chuyển sang Cloud. Parser hiện hữu vẫn dùng như
trước; mode, kết nối và dữ liệu app không thay đổi.

Đo RAM qua `/proc/meminfo` chỉ trên Android, disk qua FileAccess đã cài sẵn. iOS
hoặc máy từ chối đọc RAM hiển thị chưa đo được và chặn đề xuất tương thích. Không
đoán cấu hình qua tên điện thoại. Không đọc serial, AndroidID hoặc tài liệu cá
nhân; không gửi mạng. Probe có timeout 3s, nhận kết quả từng nguồn độc lập, bỏ
kết quả cũ/đến muộn khi unmount hoặc có request mới. Kiểm tra lại và app trở về
foreground lấy snapshot mới; không thêm persist/store hoặc storage listener.

Các model đang xem xét chỉ xử lý chữ, không tự biến ảnh/âm thanh thành text.
SmolLM2 nhỏ nhưng upstream nêu chủ yếu English; không tự đề xuất cho tiếng Việt.
Các profile hiện là **danh sách candidate**, không phải chứng nhận chất lượng/
model đã benchmark. Ngưỡng RAM/disk là ngân sách an toàn ban đầu của app.

| Profile | RAM tổng | RAM khả dụng | Disk trống |
| --- | --- | --- | --- |
| SmolLM2 135M text (en) | 2 GiB | 0,75 GiB | 0,5 GiB |
| Qwen3 0.6B text (vi/en) | 3 GiB | 1,25 GiB | 2 GiB |

Đủ ngưỡng tài nguyên vẫn không bật cài/suy luận khi runtime chưa tích hợp. ABI,
GPU/NPU, thermal/performance, chất lượng tiếng Việt và test release/máy thật là
các gate tiếp theo, chưa được suy từ MemAvailable hoặc dung lượng file weights.

## Android đã quan sát

Thiết bị đang kết nối là AVD sdk_gphone64_x86_64, API 34; không có điện thoại thật
đang nối qua ADB. MemTotal1505432 kB tương đương1,44 GiB; RAM khả dụng trên ảnh là
0,27 GiB, thay đổi theo thời điểm. Disk trống khoảng4,55 GiB. App hiển thị đúng:
RAM tổng thấp + khả dụng thấp → giữ parser, chưa đề xuất cài model. Có nút kiểm
tra lại và chi tiết ngưỡng/model. Không tải model để ép máy yếu chạy.

![Cảnh báo RAM](../../tai-nguyen/on-device-ai-2026-11-05/01-ram-warning.png)

![Chi tiết model](../../tai-nguyen/on-device-ai-2026-11-05/02-model-details.png)

Hai ảnh chụp trực tiếp AVD, không phải mockup. Hệ thống vẫn Light/VI/font small,
control/header sm, font_scale0.85/density272. Probe không ghi AsyncStorage; xác
minh dữ liệu cũ bằng hash từng key/value trước/sau trong backup local ignored.
Không gửi hook/Google, xóa media hoặc cài lại app.

## Kiểm thử

25 case mới: máy yếu; English/VI chọn candidate khác; đủ RAM vẫn thiếu runtime;
disk headroom; giá trị RAM invalid/không nhất quán; snapshot cũ/tương lai; parser
/proc; lỗi quyền/một nguồn probe; timeout; UI cảnh báo/chi tiết/recheck/recover;
recheck không đổi store hoặc gọi fetch. Các test cũ giữ nguyên assertion.

Gates cuối: lint0warnings, TypeScript0errors, **26 suites / 280 tests**, workspace 17/17. Mocks chỉ chứng
minh guard/UI, **chưa phải native LLM inference**. Chưa benchmark model tối ưu;
không tuyên bố đã có cơ chế cài LLM tự động hoạt động trên máy đủ RAM.

## Bước runtime sau duyệt

Thêm engine theo patch đã review; kiểm ABI/runtime thật; pin artifact/version/
size/hash/license; xác nhận tải có progress/cancel; kiểm lại RAM/disk trước tải
và trước load; context/thread/batch hữu hạn; benchmark và giải phóng memory.
Chỉ sau đó nối output có schema vào tác vụ và đánh giá tiếng Việt/permission.
Máy không đủ vẫn giữ parser và cảnh báo, không tự gửi Cloud hoặc cố load model.

Nguồn chính thức đã đối chiếu:
[llama.rn](https://github.com/mybigday/llama.rn),
[release RN0.87 fix trên nhánh0.13](https://github.com/mybigday/llama.rn/releases),
[SmolLM2 giới hạn ngôn ngữ](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct),
[Qwen3 GGUF](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF),
[LiteRT-LM lựa chọn khác](https://developers.google.com/edge/litert-lm/overview).

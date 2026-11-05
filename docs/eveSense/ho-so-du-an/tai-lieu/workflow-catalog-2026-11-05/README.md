# Workflow và gói model: trạng thái triển khai

> Cập nhật sau đợt catalog: người dùng đã duyệt lại runtime native. Xem [trạng thái mới](../native-runtime-2026-11-05/README.md); phần deferred dưới đây ghi lịch sử trước duyệt.

Ngày 05/11/2026. Người dùng **chưa cho phép sửa dependencies/native**. Không áp dụng
native-runtime.patch, không thêm llama.rn/lockfile/Gradle/Pods, không tải weights,
không load LLM và không đổi router/store/common/navigation. Máy ảo1,44GiB RAM vẫn
báo thiếu tài nguyên trong AI trên thiết bị; parser từ khóa tiếp tục dùng được.

## Kho workflow đã dùng được

Thư viện → Workflow có7 mục, tìm kiếm không dấu và lọc provider; từng mục có trạng
thái, inputs/outputs, model ở đâu và các bước setup. App bundled offline; đọc danh
mục Gateway chỉ khi bấm, không gửi auth hoặc dữ liệu nghiệp vụ. Lỗi giữ danh mục
trước đó; bản remote chỉ trong bộ nhớ màn hình. Share sheet chia sẻ đường dẫn repo,
không nhận là đã copy clipboard hệ điều hành, không tự import scenario.

Sáu blueprint Cloud đều cần cấu hình/kiểm chứng. Hồ sơ local là luồng đã có trước;
metadata mới không thêm quyền tự chạy. Không có engine thực thi mới hoặc /run API.
Hướng dẫn đội phát triển: `server/docs/WORKFLOW_CATALOG.md` trong workspace hoặc repo
Gateway; snapshot app sinh bằng `pnpm run workflows:sync` ở workspace, check bằng
`pnpm run workflows:check`. Không chỉnh trực tiếp catalog.snapshot.json.

## Logic quản lý artifact model đã chuẩn bị, chưa kích hoạt

`modelPackages.ts` pin repo/revision/file/bytes/SHA256/license cho hai candidate:

| Candidate | Gói | Ngôn ngữ | Dung lượng file |
| --- | --- | --- | --- |
| SmolLM2 135M Q8 | Quantization bartowski, nguồn model HuggingFaceTB | Chủ yếu English |144811360 bytes |
| Qwen3 0.6B Q8 | Repo GGUF chính thức Qwen | VI/EN candidate |639446688 bytes |

Đây là text model, không có vision/audio native; chưa benchmark chất lượng tiếng
Việt hoặc suy luận trên thiết bị. Ngưỡng RAM/disk là safety budget của app, không
là tuyên bố yêu cầu tối thiểu từ nhà cung cấp. Model nhỏ nhất không mặc nhiên phù
hợp tiếng Việt. Metadata không cho phép tự cài.

`createModelInstaller` là factory dùng port tệp và guard được inject; chưa có adapter
native hoặc nút Install. Logic có explicit consent, fresh compatibility guard trước
I/O và trước commit, single operation lock, `.partial`, xác minh size/hash, atomic
rename, cancel cleanup và remove chỉ artifact allowlist. Không thêm global store.
11 tests chạy mock ports, **không phải thử tải weights hoặc chạy model thật**.

Nguồn đã đối chiếu: [SmolLM2 gốc](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct),
[quantization](https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF),
[Qwen GGUF](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF).
Pin/hash trong code phải kiểm lại nếu đổi file/revision; không đổi tự động latest.

## Thứ tự tiếp theo

1. UAT blueprint trên scenario thử với credentials riêng: Drive/Sheets, receipt,
   ledger chống trùng và timeout. Chưa tự gửi dữ liệu vào Make của người dùng.
2. Bổ sung execution/receipt bền nếu cần, sau thiết kế API/migration và review bảo
   mật; catalog hiện chỉ diễn tập metadata. Không coi app queue là ledger server.
3. Runtime native giữ deferred theo quyết định người dùng. Chỉ khi scope được mở
   lại mới resolve/build và thử trên thiết bị đủ RAM; không ép chạy máy ảo hiện tại.
4. Video ngắn/resumable upload, preview PDF/audio, kiểm thử iOS/thiết bị vật lý và
   release/signing/privacy/store review là các hạng mục riêng, chưa tuyên bố xong.

Xem [báo cáo và ảnh Android](../../bao-cao/workflow-catalog-2026-11-05/README.md).

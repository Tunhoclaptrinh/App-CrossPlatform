# Kiểm chứng kho workflow — 05/11/2026

Kho7 workflow đã có metadata phiên bản, tìm kiếm/lọc, hướng dẫn và chia sẻ đường
dẫn thật. Gateway phục vụ catalog/manifest/blueprint checksum và plan chỉ metadata.
Không triển khai scenario Make, gọi Gemini, ghi Drive/Sheets/Slack hoặc thực thi LLM.

## Bằng chứng Android thật

AVD emulator-5554, API34, bản app đã cài dùng Metro; không build/cài lại hoặc clear
storage. Giữ Light/VI/font small/control sm/header sm, density272/system font0.85.

| Kiểm tra | Kết quả | Ảnh |
| --- | --- | --- |
| Đọc metadata từ Gateway | Thành công, đúng7 mục | [01](01-gateway.png) |
| Server dừng, cache hết hạn | Báo lỗi; giữ danh mục trước | [02](02-offline.png) |
| Hóa đơn kèm minh chứng | Mở/đọc setup, inputs/outputs, giới hạn ảnh | [03](03-expense.png) |
| Chia sẻ blueprint | OS Share sheet thật; đóng, không chọn người nhận | [04](04-share.png) |
| Lọc thiết bị | Một luồng hồ sơ local, không gọi Cloud | [05](05-device.png) |

Server QA cô lập port4107 chỉ load WorkflowsModule, không có dispatch. Một GET thực
`/v1/workflows/catalog`, không auth/deviceId: [log đã loại dữ liệu cá nhân](http-metadata-proof.jsonl).
Không bấm Ping hoặc thử hook thật. Cache metadata max-age60 có thể phục vụ lượt đọc
lại ngay; thử lỗi sau hết cache đã hiện thông báo đúng.

Đã xóa **chỉ** kết nối QA qua UI và dừng server QA. Force-stop, sao lưu đọc-only
SQLite+WAL vào folder ignored quyền riêng tư, đối chiếu SHA256 **toàn bộ2key/value**
trước/sau khớp hoàn toàn, sau đó mở lại app. Không viết database từ ngoài store.
Ảnh không chứa hook/token; form kết nối không đưa vào báo cáo.

## Kiểm định tự động

Kết quả cuối được ghi trong [verification.json](verification.json). Unit tests dùng
mocks cho artifact model; catalog API dùng server HTTP cô lập. Không thay UAT model,
Cloud hoặc iOS. File native proposal được cập nhật trạng thái **chưa được cho phép**;
app package/lock/android/ios/common/navigation/store/constants không thay đổi đợt này.

## Giới hạn và kế hoạch

Chưa có engine thực thi workflow mới/ledger/receipt query; API plan luôn not_executed.
Bản remote không persist. Blueprint Cloud còn cần tài khoản/model/folder/sheet và
UAT chống trùng/receipt/timeout riêng. Chưa tải hoặc suy luận LLM; máy hiện tại thiếu
RAM, native/dependency bị hoãn theo quyết định người dùng. Chưa kiểm iOS, thiết bị
vật lý, Dark/chữ lớn của panel mới, video/resumable upload hoặc ký/phát hành store.

[Hành vi và thứ tự tiếp](../../tai-lieu/workflow-catalog-2026-11-05/README.md).

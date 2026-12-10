# Kho hội thoại và minh chứng — triển khai 05/11/2026

**Đã triển khai mobile; Cloud cần cấu hình và UAT.** Người dùng duyệt đúng 4 file
Core/protocol: types/evesense.ts, constants/evesenseTemplates.ts, utils/evesense.ts,
hooks/useAppStore.ts. Không sửa common/navigation/native/dependencies/lockfile.
[Proposal gốc](README.md) và de-xuat-core.patch là hồ sơ lịch sử, không áp dụng lại.
Baseline trước triển khai: app `0a2b5ad`, Gateway `ef185d2f`, workspace `baa8f69`.

## Cách sử dụng

1. Mở **Thư viện mẫu**, chọn Hóa đơn có minh chứng, Nhật ký hội thoại, Lưu hồ sơ
   tài liệu hoặc Báo cáo hiện trường. Ba mẫu cũ vẫn giữ nguyên.
2. **Tùy chỉnh mẫu này** → bật **Lưu hội thoại và minh chứng**. Mặc định OFF cho
   cả mẫu mới và cấu hình cũ. Chọn Thiết bị/Google Drive/Cả hai, tùy chọn lưu lời
   nhắn và ảnh. Mẫu hóa đơn cần ảnh minh chứng. Lưu tác vụ.
3. Nhấn **Chạy** ở tác vụ đã cài; thêm lời nhắn, ảnh/tệp. Tất cả mẫu mới cần xem
   lại trước xác nhận. Hóa đơn cần ảnh, hội thoại cần chữ, tài liệu cần tệp,
   hiện trường cần ảnh + mô tả; thiếu nội dung thì khóa lưu/gửi.
4. Không gắn kết nối hoặc dùng Edge: nút **Lưu hồ sơ** chỉ ghi trên máy. Khi có
   kết nối từ xa, có thao tác **Chỉ lưu hồ sơ trên máy**. Cả hai thao tác local
   này bỏ qua business dispatch, offline queue và lịch sử gửi. Drive-only yêu
   cầu mode/kết nối Cloud phù hợp, không âm thầm lưu raw local thay Drive.
5. Trong **Kho hội thoại & minh chứng** trên Home, mở hồ sơ để đọc lời nhắn,
   ảnh/TXT và biên nhận. Có chia sẻ văn bản bằng share sheet, mở file Drive từ
   ID hợp lệ, xóa bản local có xác nhận. Xóa local không xóa nguồn hoặc Drive.

Mỗi lượt Chạy có eventId mới; thử lại trong cùng lượt giữ ID để đối soát. Tác vụ
đã cài dùng kết nối của chính nó, bỏ trống nghĩa là thiết bị; không tự lấy Make
mặc định của Home. Hội thoại là lời nhắn của lượt capture hiện tại, gồm composer
chưa bấm thêm, và reply AI thực nhận có eventId khớp. Không gộp chat màn khác,
không tạo reply giả, không tự lưu draft đã bỏ.

## Lưu trữ và tính nhất quán

```text
<private Documents>/EveSense/archives/
└── session-<uuid>/
    ├── rev-<uuid>/
    │   ├── manifest.json  # messages + metadata/checksum media
    │   ├── media-0.jpg
    │   └── media-1.txt    # hoặc PDF/audio/ảnh được chọn
    └── receipt-<uuid>.json
```

- Store persist **v2**, migrate v0/v1, index tối đa 200 hồ sơ; không có byte media,
  nội dung lời nhắn hay credential trong index. Backup cấu hình giữ tùy chọn
  archive của task; không chứa index, hồ sơ/media hoặc hội thoại.
- Private files là bản sao persistent, không phụ thuộc URI tạm của picker. App
  đọc lại SHA-256/size trước preview. Đây là private app storage, không phải
  mã hóa đầu cuối hoặc cloud backup. Gỡ ứng dụng sẽ mất bản local.
- Revision và receipt bất biến; persisted index là commit pointer. Serialized
  queue và rollback giữ revision cũ khi index fail; xóa đổi tên vào trash, chỉ
  hoàn tất sau cập nhật index. Lỗi unlink giữ index/file để có thể thử lại.
- Quota **256 MiB**, gồm orphan/trash thực trên đĩa; kiểm free space trước ghi.
  Không tự xóa hồ sơ cũ. Giới hạn payload media hiện hữu vẫn áp dụng.
- Local/both ghi bản local trước Cloud. Drive-only chỉ giữ metadata/receipt,
  không raw ảnh/hội thoại/AI trên máy. Cờ archive điều khiển kho minh chứng,
  không bỏ các input vốn cần gửi cho tác vụ nghiệp vụ.
- Đánh dấu attempted trước fetch. Nếu timeout/mất receipt, không tự gửi lại cùng
  event. Không có worker tự sync/replay; hồ sơ pending cần đối soát eventId.
- Chỉ cloud_saved khi processing completed, event/policy khớp và có snapshot ID,
  ảnh ID khi yêu cầu cùng mọi sourceId tệp đính kèm; IDs không trùng. HTTP 200,
  reply từ event khác hoặc chỉ upload một phần đều chưa đủ.

## Kiểm chứng

- `pnpm run lint` / `pnpm exec tsc --noEmit`: sạch; app **24 suites / 255 tests**.
- Workspace `pnpm run workspace:test`: **17/17**.
- Gateway 06: static validator **18 modules**, **8 tests / 8 mutation cases**;
  validator 05 giữ **22 modules / 4 gated branches**.
- Tests mới bao phủ commit/rollback/migration, quota/free space/orphans, SHA/UTF-8,
  privacy flags, Drive-only, receipt thiếu/sai/timeout, khóa resend, UI preset/
  editor/lưu/xóa và kết nối riêng của tác vụ. Mock không thay thế Make/Google UAT.
- Android đã tạo hồ sơ QA bằng UI: 2 lời nhắn (gồm composer chưa thêm), camera
  AVD JPEG **23.651 bytes**, TXT UTF-8 **123 bytes**. Đọc private files và so
  SHA-256/size đều khớp, TXT khớp bản nguồn. Both + local route giữ cloud_pending,
  attempted false; không gọi Make/Google. So sánh mọi field store cũ và key khác
  với backup trước migration đều khớp, bỏ qua task/index QA và version được duyệt.
- Kết quả restart/ảnh chụp/cleanup được ghi trong
  [báo cáo Android](../../bao-cao/kho-minh-chung-2026-11-05/README.md).

## Cloud và phần còn lại

Blueprint `server/deploy/make/workflows/06_expense_evidence_drive_sheets.json`
nhận opt-in conversation, upload ảnh + snapshot rồi ghi 10 cột Sheets kèm links.
Tắt lưu conversation thì bỏ messages/note/aiReply khỏi snapshot. Mẫu 06 chỉ nhận
một ảnh hóa đơn, từ chối extra files để không báo đã lưu thiếu. Ba policy khác
có guide 07 (folders, iterator/aggregator, receipts), chưa có scenario đã deploy.

Chưa import Make, kết nối OAuth/Google, ghi Sheets/Drive thật hoặc UAT OCR. Cần
map credentials/folder/sheet riêng, RAW input, thêm ledger chống trùng và receipt
bất đồng bộ/query (app timeout 12s, Gemini mẫu tối đa 40s). Không tự đổi hook cũ.

Gallery preview ảnh và TXT/CSV; **PDF/audio lưu raw nhưng chưa preview/phát lại**.
**Video tách giai đoạn sau**, cần direct/resumable upload thay base64 webhook.
Chưa UAT iOS, thiết bị thật hoặc STT tiếng nói trong đợt này. Không ghi âm micro
laptop khi làm QA kho này. Mọi commit chỉ local, không push BA master.

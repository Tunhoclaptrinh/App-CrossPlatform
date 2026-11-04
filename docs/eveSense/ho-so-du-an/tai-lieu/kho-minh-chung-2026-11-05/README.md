# Kho hội thoại và minh chứng — đề xuất 05/11/2026

**Cập nhật triển khai:** Người dùng đã duyệt đúng 4 file Core/protocol ngày
05/11/2026. Runtime đã triển khai; proposal patch và các đoạn “chưa áp dụng” bên
dưới là hồ sơ lịch sử trước duyệt, không áp dụng lại patch. Xem [nhật ký triển khai](IMPLEMENTATION_STATUS.md).

Người dùng chọn **cả Drive và bộ nhớ ứng dụng**. Baseline mobile `eb363a6`,
workspace `fa5f981`. Trạng thái: thiết kế/form và blueprint mẫu đã chuẩn bị;
**chưa thay runtime mobile hoặc áp dụng Core patch**. Không gửi Make/Drive.

- [Form cấu hình mẫu](cau-hinh.example.json) — tài liệu thiết kế, không phải file
  import backup app. `quickTaskArchive` là phần khớp proposal data contract.
- [Core patch để review](de-xuat-core.patch) — không tự áp dụng; phải triển khai
  đồng bộ UI/services/tests sau khi được duyệt. Bản standalone copy ở
  `/tmp/evesense-evidence-core-proposal.patch`.
- Blueprint riêng trong repo Gateway:
  `server/deploy/make/workflows/06_expense_evidence_drive_sheets.json`;
  hướng dẫn `server/deploy/make/06_EVIDENCE_SETUP.md`.

## Trải nghiệm đề xuất

Mỗi mẫu có phần **Lưu hội thoại và minh chứng**: bật/tắt, nơi lưu Local/Drive/Cả
hai, có lưu nội dung hội thoại/ảnh hay không, tên policy và nơi nhận. Mặc định
các tác vụ cũ không lưu thêm; mẫu mới gợi ý Cả hai nhưng vẫn cần bật rõ ràng.
Trước gửi hiển thị nơi nhận dữ liệu và nơi lưu; không tự gửi draft đang gõ lên
Cloud. Local archive lưu snapshot khi người dùng xác nhận lưu/gửi, không tự giữ
mọi ký tự/draft đã bỏ hoặc mặc nhiên ghi lại âm thanh nền.

| Mẫu mới | Nội dung / đầu ra |
| --- | --- |
| Hóa đơn có minh chứng (`expense_evidence`) | Ảnh + hội thoại + trích xuất, Drive và dòng Sheets kèm link ảnh/snapshot |
| Nhật ký hội thoại (`conversation_journal`) | Message người dùng/AI thực tế theo thứ tự, JSON và bản dễ đọc |
| Lưu hồ sơ tài liệu (`document_archive`) | PDF/TXT/ảnh được chọn, ghi chú, ngày và nhãn |
| Báo cáo hiện trường (`field_report`) | Ảnh + mô tả, vị trí nếu được cấp, video ở giai đoạn sau |

Giữ 3 mẫu cũ; 4 mẫu mới là **đề xuất chưa xuất hiện trong app**. Chỉ 06 có sơ đồ
Make mẫu cho hóa đơn. Chưa có scenario hoạt động cho cả bốn mẫu.

## Thư mục và dữ liệu

```text
<private documents>/EveSense/archives/
└── session-<id>/
    ├── manifest.json       # version, eventId, file sizes/checksums và trạng thái
    ├── conversation.json   # role/text/thời gian thực; không tạo reply giả
    ├── conversation.txt    # bản đọc được
    ├── receipt.json        # kết quả/IDs trả từ Cloud, có thể pending/error
    └── media/              # bản sao persistent của ảnh/PDF/audio/video được bật
```

Drive có thư mục riêng theo policy, ví dụ `EveSense/ChiTieu`. Mẫu 06 lưu
`EveSense_<eventId>_proof.jpg/png` và `_request.json` vào cùng folder cấu hình.
Phân tháng/thư mục con từng session là bước mở rộng, **chưa có trong 06**.
Sheet dùng 10 cột: eventId, thời gian, nhà cung cấp, số tiền, tiền tệ, ghi chú,
link ảnh, link snapshot, hai file IDs. Giữ private permissions sẵn có; không tạo
public sharing. Folder/sheet thật do Make/Gateway policy của chủ sở hữu chọn,
không tin folder/URL tùy ý từ payload client.

Snapshot 06 hiện chỉ có note của request, trích xuất và aiReply; không thể gọi
đó là toàn hội thoại. Mobile giai đoạn tiếp theo phải ghi messages có ID, role,
thứ tự/timestamp, media references và reply thực nhận; chỉnh draft chưa gửi không
sửa ngược lịch sử đã gửi. Không ghi headers, khóa kết nối, token hay encryptionKey.

Local dùng persistent Documents, không giữ đường dẫn cache tạm do picker tạo.
Zustand chỉ chứa **index metadata nhỏ**; bytes/hội thoại nằm trong tệp, không
nhét base64 vào một row AsyncStorage. Copy/validate vào staging, rename hoàn tất,
persist index với rollback. Nếu ghi index lỗi, rollback tệp mới; thao tác xóa dùng
staging/trash và hoàn nguyên khi index lỗi. Không xóa tệp gốc người dùng chọn.

Quota khởi tạo đề xuất: 256 MiB tổng/200 session, không tự xóa. Kiểm tra dung
lượng thật trước ghi, báo đầy rõ ràng, giữ dữ liệu cũ. Xóa local không tự xóa
Drive; xóa Cloud cần hành động riêng. Thư mục app-private mất khi uninstall;
backup cấu hình hiện có **không chứa media/hội thoại**. Cần Cloud sync thành công
hoặc export dữ liệu riêng trước khi kỳ vọng giữ được qua cài lại máy.
[Android storage](https://developer.android.com/training/data-storage/app-specific).

## Đồng bộ và video

```mermaid
flowchart LR
  A[Xác nhận lưu/gửi] --> L[Local snapshot và media persistent]
  L --> C{Đã bật Drive và có mạng?}
  C -->|Chưa| P[Local saved, cloud pending]
  C -->|Có| M[Make/Gateway policy và ledger eventId]
  M --> V[AI kiểm tra dữ liệu]
  V --> D[Drive media và snapshot]
  D --> S[Sheets với liên kết minh chứng]
  S --> R[Receipt eventId khớp và file IDs]
  R --> U[Cập nhật receipt/index local]
```

Đây là luồng **đích thiết kế**, chưa là worker sync của app. Local saved, Drive
uploaded và ghi Sheets xong là ba kết quả khác nhau. Cloud lỗi/timeout giữ bản
local và trạng thái chưa xác nhận; không tự gửi lại khi chưa có ledger chống
trùng. 06 chưa nối ledger thực; yêu cầu cấu hình/kiểm thử trước production.

Giữ nguyên cam kết Edge Local: chỉ lưu local, không gọi Make/Drive kể cả khi chọn
Cả hai và có mạng; Cloud giữ trạng thái pending cho tới hành động gửi được xác
nhận ở mode cho phép. Dispatcher chỉ bật opt-in Cloud khi settings enabled và
destination là drive/both. Với Cả hai, ghi local phải thành công trước khi gửi;
nếu đầy ổ/lỗi ghi, giữ draft và báo lỗi, không âm thầm bỏ qua bản local.

App hiện timeout request sau 12 giây, Gemini trong 06 có timeout 40 giây. Cần
thiết kế receipt bất đồng bộ/query hoặc giới hạn chờ phù hợp trước UAT để không
coi timeout là chắc chắn chưa ghi. Không tự replay khi chưa đối soát eventId.

Video đề xuất 15 giây/20 MiB, kiểm tra cả duration và bytes thực; đây là giới
hạn dự kiến, không phải hỗ trợ hiện tại. Make webhook chỉ nhận tối đa 5 MB,
base64 và các bản lặp bytes làm tăng dung lượng. Video cần tải trực tiếp hoặc
resumable qua endpoint xác thực rồi chỉ chuyển file ID/metadata đến router; không
đưa Google OAuth secrets vào app, không download URL tùy ý từ client. Chưa có
upload endpoint/recorder/player video hay mapping video AI trong đợt này.
[Make limit](https://apps.make.com/gateway),
[Drive resumable upload](https://developers.google.com/workspace/drive/api/guides/manage-uploads).

## Phạm vi Core cần duyệt

| File trong patch | Thay đổi đề xuất |
| --- | --- |
| `src/types/evesense.ts` | 4 IDs mẫu mới, input file/conversation, archive settings và metadata entry |
| `src/constants/evesenseTemplates.ts` | Thêm 4 preset; giữ 3 cũ; archive OFF, gợi ý both, luôn review |
| `src/utils/evesense.ts` | Schema archive/index, kiểm tra ID/path-safe, quota và unique entries; settings cũ vẫn đọc được |
| `src/hooks/useAppStore.ts` | Index metadata thống nhất và mutation có rollback; persist version 2, nhận bản cũ, không xóa cấu hình người dùng |

Patch là **foundation proposal**, chưa có UI/archiver/dispatcher tích hợp. Đã
`git apply --check` trên baseline và kiểm tra TypeScript **trong bộ nhớ với 4
file đề xuất**, 0 diagnostics; không sửa `app/src`. Điều đó không phải test tính
năng hoặc phê duyệt migration. Backup cấu hình tiếp tục dùng allowlist; chỉ
archive settings trong quickTasks được backup, không tự thêm session index/media.
Version 2 cần regression test migrate/rehydrate/failed persistence/restore và
backup trước khi nâng cấp; APK cũ không được dùng để ghi đè dữ liệu version mới.

Không đề xuất sửa common components, navigation, design tokens, Android/iOS,
dependencies/lockfile. Nếu video cần native/dependency ngoài thư viện hiện có,
phải trình riêng; patch này chưa cấp quyền đó.

## Thứ tự thực hiện và điều kiện nghiệm thu

1. **Đang chờ duyệt Core:** áp dụng data contracts/index và 4 preset cùng UI cấu
   hình ở feature screens; không bật lưu cho dữ liệu cũ. Test rollback/hydration.
2. **Local:** lưu ảnh/tệp/hội thoại sau xác nhận, gallery phiên và mở lại; kill/
   relaunch vẫn xem được; tệp cache/gốc không bị xóa nhầm, đầy ổ báo lỗi giữ draft.
3. **Drive + Sheets:** app gửi opt-in, module/policy/ledger được chọn trong tài
   khoản test; hóa đơn thật mở được ảnh, đúng dòng/link, receipt khớp. Test mất
   mạng, lỗi từng upload, lỗi Sheets, request lặp không tạo trùng; chưa deploy tự động.
4. **Video:** implement direct/resumable upload, chặn sai MIME/duration/size,
   hủy upload/permissions/background và player; Android thật + iOS khi có máy.

Đợt chuẩn bị: 06 có 18 modules, 6 offline tests/7 mutation cases pass, validator
05 vẫn pass. App baseline: 22 suites/221 tests; lint/TypeScript sạch. Không ghi
Make/Drive, không đổi AVD, không có ảnh QA giao diện mới vì runtime chưa thay.

# Hoàn thiện UI & QA — 22/12/2026

Đợt hoàn thiện giao diện và kiểm thử theo phiếu giao việc hai vai (UI + QA). Mỗi hạng
mục có ảnh trước/sau chụp trên **máy ảo Android** (Pixel, API 36, 1080×2400) chạy JS
của nhánh này. Ảnh đã thu nhỏ 50 %; mã băm ở `SCREENSHOTS.sha256`.

Chưa kiểm trên **điện thoại thật**: độ mượt, âm thanh mic/loa thật, hộp thoại quyền thật.
Xem mục "Chưa kiểm được" ở cuối.

## 1. Năm hạng mục giao diện

| # | Màn | Trước | Sau | Ảnh |
| --- | --- | --- | --- | --- |
| 1 | Danh sách kết nối | Lỗi bị cắt một dòng (`…`), không có hướng dẫn; nút "Gửi thử" chỉ còn "Gửi" | Lỗi hiện đủ (tối đa 3 dòng) + câu hướng dẫn "Bấm biểu tượng bút…"; khi lỗi, nút xuống dòng riêng bên phải; nhãn nút luôn đủ chữ | `01-truoc-…`, `01-sau-…` |
| 2 | Thêm/sửa kết nối | Header và API Key chia đôi hàng, cả hai placeholder bị cắt; Xóa và Lưu cùng nền đỏ, icon thùng rác chìm | Hai ô xếp dọc; Xóa là nút viền màu lỗi, nền trong, icon 16 px nét 2.4; Lưu vẫn nền đặc | `02-truoc-…`, `02-sau-…` |
| 3 | Bảo mật & dữ liệu | 7 đoạn dài, phải cuộn hai màn | Mỗi mục một câu tóm tắt + mũi tên; chạm mở giải thích đầy đủ, chạm lần nữa thu gọn (Android và iOS có tóm tắt riêng) | `03-truoc-…`, `03-sau-…` |
| 4 | Hoạt động → Hồ sơ / Trên máy | Cả hai tab hiện "0 lượt — đã gửi đi trong 7 ngày qua" | Hồ sơ: "N hồ sơ — đang lưu trên điện thoại này". Trên máy: "N mục — đang chờ gửi khi có mạng" hoặc "không có gì đang chờ gửi". Số 7 ngày chỉ còn ở tab Lần gửi | `04-truoc-…`, `04-sau-…` |
| 5 | Mô tả Hybrid | "Đọc chữ ghi chú ngay trên máy; ảnh và nội dung khó mới gửi lên đám mây" — sai: có kết nối thì Hybrid gửi tất cả (`dispatcher.ts`) | "Đoán loại việc và số tiền ngay trên máy, rồi gửi cả ghi chú lẫn ảnh tới kết nối để đọc kỹ. Chưa có kết nối thì chỉ lưu trên máy." Cloud AI nói thêm "bắt buộc có kết nối: chưa có thì không gửi" | `05-sau-…` |

Đã kiểm thêm: tiếng Anh (`06-…`), tối + chữ hệ thống ×1,3 (`07-…`), màn hẹp 360 dp + tối
+ chữ lớn (`08-…`). Không còn chữ bị cắt ở các màn trên.

## 2. Lỗi tìm thấy khi rà và đã sửa

Xếp theo phiếu: mất dữ liệu / gửi sai / kẹt thao tác trước, trang trí sau.

| Mã | Mức | Lỗi | Sửa | Test |
| --- | --- | --- | --- | --- |
| L1 | P0 mất dữ liệu | Đổi mẫu khi đang viết xóa tin nhắn, ô soạn, ảnh, trường đã điền | Giữ nội dung; trường chuyển sang ô tương ứng, ô không có chỗ thành trường tự đặt tên | `qa-capture-draft` |
| L2 | P0 gắn nhầm nháp | Ảnh đang nén lại / chữ quét về muộn rơi vào bản nháp khác | Chỉ gắn khi vẫn cùng mã bản ghi và tấm chat còn mở | `qa-capture-draft` |
| L3 | P0/P1 | "Lưu nháp" bỏ tệp và ghi âm không báo | Cảnh báo rõ trước khi lưu (lưu tệp thật cần kho riêng — để vòng sau) | `qa-capture-draft` |
| L4 | P0 mất dữ liệu | Sang rảnh tay vẫn đóng chat dù lưu nháp lỗi | Chờ lưu xong; lỗi thì ở lại và báo | `qa-capture-draft` |
| L5 | P2 | Đang đọc chính tả vẫn mở được bảng đính kèm/rảnh tay | Khóa khi micro đang dùng | `qa-send-handsfree` |
| R1 | P0 gửi sai | Chế độ **Trên thiết bị**: đổi tác vụ (kể cả tự đổi sau khi quét hóa đơn) làm lần gửi đi tới webhook của tác vụ đó | Đổi tác vụ ở chế độ này không gắn kết nối (`destinationForPickedTask`) | `qa-on-device-routing`, `qa-on-device-ai` |
| R2 | P1 kẹt | Giới hạn 45 s của AI trên máy không tính lúc nạp model; nạp treo thì nút Gửi kẹt "đang gửi" | Một hạn chung cho nạp + sinh; nạp xong muộn thì giữ lại cho lần sau | `qa-on-device-ai` |
| C1 | P1 kẹt (Core) | Chữ lớn: bảng dưới (bottom sheet) không cuộn tới cuối, không bấm được Lưu/Xóa | Vùng cuộn của `AppBottomSheet` được co theo chiều cao bảng (`flexShrink: 1`) | `qa-core-layout` |
| C2 | P2 (Core) | Android vẽ nhãn nút thành hai dòng trong ô một dòng ("Gửi thử" → "Gửi") | Nhãn `AppButton` một dòng (`numberOfLines={1}`) | `qa-core-layout` |

**C1 và C2 sửa Core/Base — cần nhóm duyệt.** Hai thay đổi nằm trong commit riêng để có
thể bỏ ra nếu không duyệt; nếu bỏ C1 thì lỗi không bấm được Lưu khi chữ lớn quay lại.

## 3. Còn mở

- **P2:** kết quả "Gửi thử" lưu nguyên câu theo ngôn ngữ lúc bấm, đổi sang tiếng Anh vẫn
  hiện tiếng Việt (`06-tieng-anh-ket-noi.jpg`). Cần lưu mã/HTTP status thay vì câu đã dịch —
  thay đổi store, chưa làm.
- L3 mới cảnh báo, chưa lưu tệp/ghi âm vào nháp.
- Đề xuất AI trên máy: `docs/eveSense/DE_XUAT_AI_TREN_MAY.md` (phạm vi, trạng thái model,
  giao diện xem/sửa kết quả, kế hoạch kiểm thử). Chưa làm giao diện mới — chờ duyệt phạm vi.

## 4. Xác minh

| Cổng | Kết quả |
| --- | --- |
| `npx eslint .` | 0 lỗi / 0 cảnh báo (thêm `coverage/` vào `.eslintignore`; 4 cảnh báo cũ đều từ báo cáo coverage sinh ra) |
| `npx tsc --noEmit -p .` | 0 lỗi |
| `npx jest` | xem commit; toàn bộ pass, không còn cảnh báo `act(...)` |
| Workspace tests (`server/`) | **Không chạy được ở bản clone này**: thư mục `server/` không có trong repo app nên chưa xác minh được "4 test workspace lỗi fixture" |

Bảng hành vi ↔ test: `docs/eveSense/QA_BEHAVIOUR_MATRIX.md`.

## 5. Chưa kiểm được (cần người cầm máy thật)

- Độ mượt cuộn/chuyển cảnh, phản hồi chạm, bàn phím đè nút trên máy thật.
- Loa/Rảnh tay: mic thật, TTS thật, khoảng nghỉ giữa đọc và nghe, Bluetooth/cuộc gọi.
- Hộp thoại quyền camera/mic thật; L2 trên máy chậm với ảnh 12 MP.
- R1 với ML Kit quét hóa đơn thật (đã kiểm bằng test Home, chưa chụp thật).
- Video thao tác: máy ảo không ghi âm thanh/haptic nên chưa quay.

## 6. Đợt 2: tiền xử lý trên máy, phản hồi, thiết bị, giao diện

| Ảnh | Nội dung |
| --- | --- |
| `10-feat-connections.jpg` | Thẻ kết nối trên nhánh mới: lỗi 410 hiện đủ, kết quả "Gửi thử" dịch lúc hiển thị |
| `12-preprocess-question.jpg` | Trên thiết bị, ghi chú chi tiêu không có số tiền: app hỏi lại thay vì lưu luôn |
| `13-preprocess-skipped.jpg` | Chọn "Bỏ qua": câu trả lời hiện như tin của mình, nút Lưu dùng được tiếp |

Kiểm: 176 bộ / 3.703 test pass (trước khi thêm test follow-up thiết bị), không có `act(...)` hay console.error; ESLint 0/0; tsc sạch.

**Chưa kiểm trên máy:** Qwen3-0.6B thật trả JSON thế nào và mất bao lâu; mục "Phản hồi" ở Hoạt động (dữ liệu cũ trên máy ảo chưa có phản hồi); tên máy lấy từ `Platform.constants` trên máy thật; Gateway thật trả 401/403.

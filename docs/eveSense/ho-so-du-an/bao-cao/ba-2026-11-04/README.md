# Báo cáo bộ biểu đồ BA — snapshot 04/11/2026

Đã đưa đầu ra riêng của EveSense từ xưởng vào repo app để xem độc lập. Nguồn đóng
băng theo app commit `e883c98924f94e546a32e203dd256df85d31b2d9`, xưởng local `9b7a6f7`.
Không có thao tác chạy lại nghiệp vụ Make hoặc phần cứng trong lượt tổ chức hồ sơ.

- [Biểu đồ / file chỉnh sửa / walkthrough](../../bieu-do/2026-11-04/README.md)
- [Preview HTML dùng được trong repo app](../../tai-nguyen/preview-bieu-do-2026-11-04/index.html)
- [Ảnh chụp preview trong repo app](preview/overview.png) · [PDF preview](preview/dossier.pdf)
- [PDF hồ sơ BA gốc](ho-so-ba.pdf)
- [Kiểm tra công cụ tại snapshot gốc](nguon/TOOL_VERIFICATION.json)
- [Kiểm tra render gốc](nguon/verification.json)
- [Biên bản xem ảnh gốc, giữ nguyên bytes](nguon/VISUAL_REVIEW.original.txt)
- [Nguồn và SHA-256 của các file chuyển](../../PROVENANCE.json)

6 `.drawio`, 6 PNG, 6 SVG, 6 PDF biểu đồ được giữ nguyên bytes so với bản đã render
và xem ảnh. Gallery được đổi liên kết sang cấu trúc hồ sơ app rồi chụp lại riêng.
JSON/biên bản trong `nguon/` là bằng chứng lịch sử của xưởng: đường dẫn bên trong
tính từ case gốc, không phải liên kết tương đối của thư mục hiện tại. Dùng README
này và chỉ mục biểu đồ để mở file tại repo mobile.

BPMN gốc pass strict structural/layout/palette checks cả hai bản. Use Case/ERD chỉ
kiểm tra tập quy tắc được công bố và equivalence màu; không full UML conformance.
Hồ sơ BA vẫn **draft/pending**; chưa owner signoff, chưa UAT, chưa multi-model eval.

# Biểu đồ EveSense — 04/11/2026

Ba góc nhìn: **Use Case** (actor/mục tiêu), **ERD khái niệm** (dữ liệu/quan hệ), **BPMN** (kết quả xử lý client).
Bản nháp AS-IS chưa owner duyệt, không phải schema SQL hoặc xác nhận đã xử lý tại Make.

[Gallery](../../tai-nguyen/preview-bieu-do-2026-11-04/index.html) · [Nguồn/hash](../../PROVENANCE.json) · [Form review](../../tai-lieu/ba-2026-11-04/diagram-review-form.md)

| Diagram | Nguồn chỉnh sửa | Ảnh và bản in |
| --- | --- | --- |
| Use Case | [Thường](usecase/normal.drawio) / [Màu](usecase/color.drawio) | [Thường PNG](usecase/render-normal/01-evesense-use-case-ghi-nhan-tac-vu.png) · [Thường SVG](usecase/render-normal/01-evesense-use-case-ghi-nhan-tac-vu.svg) · [Thường PDF](usecase/render-normal/01-evesense-use-case-ghi-nhan-tac-vu.pdf) · [Màu PNG](usecase/render-color/01-evesense-use-case-ghi-nhan-tac-vu.png) · [Màu SVG](usecase/render-color/01-evesense-use-case-ghi-nhan-tac-vu.svg) · [Màu PDF](usecase/render-color/01-evesense-use-case-ghi-nhan-tac-vu.pdf) |
| ERD khái niệm | [Thường](erd/normal.drawio) / [Màu](erd/color.drawio) | [Thường PNG](erd/render-normal/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.png) · [Thường SVG](erd/render-normal/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.svg) · [Thường PDF](erd/render-normal/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.pdf) · [Màu PNG](erd/render-color/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.png) · [Màu SVG](erd/render-color/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.svg) · [Màu PDF](erd/render-color/01-evesense-erd-khai-niem-cau-hinh-du-lieu-cho.pdf) |
| BPMN | [Thường](bpmn/dispatch.drawio) / [Màu](bpmn/dispatch_Co_mau.drawio) | [Thường PNG](bpmn/render-normal/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.png) · [Thường SVG](bpmn/render-normal/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.svg) · [Thường PDF](bpmn/render-normal/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.pdf) · [Màu PNG](bpmn/render-color/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.png) · [Màu SVG](bpmn/render-color/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.svg) · [Màu PDF](bpmn/render-color/01-evesense-bpmn-ket-qua-xu-ly-tren-ung-dung.pdf) |

## Đọc sơ đồ

Use Case: actor người dùng/webhook ngoài boundary Mobile. Ghi nhận tác vụ include xác định ý định; gửi từ xa extend case cơ sở khi mode và kết nối cho phép Cloud, tại extension point Phân phối tác vụ. Association không có nghĩa webhook luôn được gọi. [Bảng nguồn/phần tử](usecase/README.md).

ERD: Task gắn 0..1 Connection, Connection có 0..* Task. Event giữ snapshot task lúc enqueue; mỗi event có một logical payload inline hoặc archive. Payload có 0..* attachment, giới hạn bổ sung tối đa 3. Không suy ra FK/cascade; Task xóa sau đó không chứng minh lịch sử bị xóa. [Bảng quan hệ](erd/README.md).

BPMN: một pool client; service task DISPATCH trừu tượng hóa resolve/validate/local save hoặc HTTP/queue exception. Gateway chỉ đọc DispatchResult; các nhánh local, queued, accepted, completed và default còn lại tách biệt. Accepted chưa xác nhận nghiệp vụ; completed là Cloud báo hoàn tất khớp eventId, chưa thay UAT đích. End đỏ trong bản màu chỉ nghĩa kết thúc.

Walkthrough: Edge → lưu local; network exception + queue write thành công → queued; HTTP 2xx thiếu business status → accepted; SUCCESS/COMPLETED cùng eventId → completed; input/config lỗi hoặc review/error/mismatch/save failure → default chưa hoàn tất. Không có AND join hoặc timer tự đặt.

## Tiếp tục chỉnh sửa

Mở .drawio bằng draw.io. Hai bản phải giữ cùng nhãn, geometry, endpoints và logic, chỉ khác màu. Nếu sửa source thì export ảnh mới và review lại; không dùng hash/báo cáo của snapshot cũ để xác nhận bản mới. Specs JSON Use Case/ERD ở từng thư mục chỉ là dữ liệu đầu vào; source skill/renderer thuộc xưởng riêng, không nằm trong app.

[Sổ truy vết và câu hỏi còn mở](../../tai-lieu/README.md) · [Báo cáo kiểm chứng](../../bao-cao/ba-2026-11-04/README.md).

Nguồn notation: [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1), [OMG BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2), [draw.io crow’s foot](https://www.drawio.com/docs/tutorials/crows-foot-notation/).

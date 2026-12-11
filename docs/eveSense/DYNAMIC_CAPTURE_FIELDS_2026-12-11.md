# Trường động trong bản nháp — 11/12/2026

## Hành vi

Bản nháp không còn chỉ có bộ trường chi tiêu. Khi chọn một trong 30 mẫu có workflow, màn chat dựng các ô theo schema của mẫu; ô chưa có dữ liệu hiện thành chip thêm, ô có dữ liệu thành dòng bấm để sửa. Danh sách dài cuộn trong chat. Trường bổ sung từ phản hồi workflow được nhập vào cùng form.

Hỗ trợ chữ, số (giữ số 0), Có/Không (giữ false), ngày YYYY-MM-DD, lựa chọn và dữ liệu JSON có cấu trúc. Dữ liệu có cấu trúc được sửa qua ô nhiều dòng có kiểm định dạng, chưa phải bảng thêm/xóa từng hàng. Giới hạn 64 trường workflow và 64 trường riêng; mỗi giá trị tối đa 4000 ký tự. Tên trường riêng mới và giá trị mới đều trống; mở sửa giữ đúng giá trị của trường đó.

Nháp lưu/mở lại giữ schema và giá trị. Khi workflow hỏi lại, giá trị đã sửa tay được giữ; chỉ xác nhận gửi mới gửi lại. Trường bắt buộc hoặc dữ liệu sai kiểu chặn xác nhận form, có thông báo tên trường cần sửa. Chọn câu trả lời gợi ý vẫn có thể yêu cầu AI bổ sung giá trị còn thiếu; thao tác đó không tự ghi giá trị vào form. Các điều kiện bắt buộc ảnh/tệp và giới hạn capture cũ được giữ.

Biên nhận hoàn tất vẫn chỉ đọc và hiển thị dữ liệu workflow xác nhận, bao gồm giá trị tính toán cuối cùng; không tự gửi lại để sửa một bản đã ghi.

## Hợp đồng workflow

Workflow có thể trả `fields` hoặc map `data` kiểu n8n hiện có. Không suy diễn ô nhập từ văn bản `aiReply`. `fieldSchema` là danh sách khai báo tùy chọn, `missing` liệt kê khóa cần bổ sung. Khóa dùng chữ Latin, số, dấu gạch dưới, bắt đầu bằng chữ; không dùng khóa prototype hay credentials.

```json
{
  "eventId": "echo-event-id-from-request",
  "status": "REVIEW_REQUIRED",
  "aiReply": "Bạn bổ sung số lượng giúp mình nhé.",
  "fields": { "customer": "An", "quantity": null, "paid": false },
  "fieldSchema": [
    { "key": "customer", "label": "Khách hàng", "type": "text" },
    { "key": "quantity", "label": "Số lượng", "type": "number", "required": true },
    { "key": "paid", "label": "Đã thanh toán", "type": "boolean" }
  ],
  "missing": ["quantity"]
}
```

`type` nhận `text`, `number`, `date`, `boolean`, `json`; `options` là mảng chuỗi cho lựa chọn. Khi thiếu schema, app suy kiểu từ giá trị và dùng tên khóa làm nhãn. Form của mẫu có sẵn cung cấp nhãn vi/en và kiểu dữ liệu cho trường chưa có giá trị. Nhãn do workflow trả về được hiển thị như được cung cấp.

Sau khi người dùng nhập 4 và xác nhận, request mang `data.fields.quantity = 4`, `paid = false`, `customer = "An"`. Trường cũ (`amount`, `vendor`, `category`, `location`), `custom` và metadata `workflow` tiếp tục được giữ cho nháp/hàng đợi. `total` và `merchant` liên kết với điều khiển Số tiền/Nơi bán cũ để tránh dòng trùng.

Metadata `workflow` có `key`, `label`, `kind`, `value`, `required`, `choices`, `edited`; `value` là chuỗi phục vụ form, còn các khóa ngang cấp trong `data.fields` là giá trị đúng kiểu phục vụ workflow. Luồng ngoài cần ưu tiên giá trị được người dùng sửa, không coi các ô mẫu trống chưa sửa là yêu cầu xóa dữ liệu AI.

Các workflow n8n do `scripts/gen_templates.py` sinh đã được cập nhật để kiểm kiểu và áp dụng giá trị xác nhận sau khi AI trích dữ liệu, trước kiểm tra bắt buộc/tính toán/lưu; vẫn áp dụng quy tắc tính toán của từng workflow. Phản hồi có `fieldSchema`. JSON, manifest, bản Gateway và snapshot app đã đồng bộ. Đây là cập nhật file; **chưa import/deploy lại n8n/Make đang chạy**. Workflow Make trả chỉ `aiReply` tiếp tục hiện văn bản, không tự có schema của các cột Google Sheets.

Gateway chỉ chuyển tiếp dữ liệu khai báo có giới hạn: 64 trường/schema, 4000 ký tự/giá trị, 32000 ký tự giá trị/phản hồi, cấu trúc sâu tối đa 5 lớp và 512 nút/giá trị. App kiểm lại kiểu, lựa chọn, ngày và khóa. Không thực thi mã/UI từ phản hồi và không chấp nhận dữ liệu từ trạng thái sai eventId/lỗi.

## Bảo trì

- `app/src/services/evesense/workflowFields.ts`: parse, merge, validation, masking và tạo khóa payload đúng kiểu.
- `app/src/services/evesense/captureDrafts.ts`: thêm metadata workflow tùy chọn, tương thích nháp cũ; không đổi key lưu trữ.
- `MultimodalDialogueSheet/chat/WorkflowFieldPanel.tsx`, `workflowForm.ts`, `templateFields.json`: form cục bộ của màn hình.
- `server/src/modules/dispatch/workflow-fields.ts`: biên lọc phản hồi Gateway.
- `scripts/gen_capture_fields.py`: sinh 30 form từ bảng schema hiện có, không sinh lại constants/locales Core. Kiểm tra bằng `python3 -B scripts/gen_capture_fields.py --check`.
- Khi sửa logic n8n, sinh lại `server_files` của `gen_templates.py` và chạy `pnpm run workflows:sync`; không chạy phần sinh constants mobile nếu chưa được duyệt Core.

## Kiểm chứng

Kết quả cuối:

- App `npx tsc --noEmit`, `npm run lint`: PASS, không có lỗi TypeScript hay lỗi/cảnh báo ESLint.
- App `npm test -- --maxWorkers=2`: **65 suites / 551 tests PASS**. Jest vẫn có cảnh báo `act(...)` ở test Cài đặt không liên quan; không tắt cảnh báo hay bỏ assertion.
- Gateway `npm run build`, `npm run lint`, `npm test`: PASS, **31 tests / 12 suites**; HTTP fixture chỉ chạy localhost.
- Workspace `pnpm run workspace:test`: **19 tests PASS** với `core.excludesFile=/dev/null` chỉ trong tiến trình kiểm thử, tránh ignore cá nhân làm mất `.env.local.example` của clone fixture; không đổi Git config trên máy.
- `pnpm run workflows:check`: **33 workflows PASS**, artifact và snapshot khớp. Test thực thi code n8n đã sinh xác nhận giá trị sửa tay được áp dụng sau AI, giá trị sai kiểu bị từ chối và các ô trống chưa sửa không ghi đè AI.
- Test app bao phủ phản hồi nhiều hơn 6 trường, kiểu 0/false, số/ngày/lựa chọn/JSON sai, khóa nguy hiểm/credentials, giới hạn kích thước/độ sâu, 7 trường riêng, sửa trường cũ/mới, lưu/mở lại, giữ sửa tay khi hỏi lại, gửi lại có xác nhận, giữ ask-back và biên nhận hoàn tất theo dữ liệu xác nhận.
- `git diff --check` sạch cho workspace, app và server.

Runtime: Android Sáng, 720×1600, density 272, font scale 0.85; đã quan sát form mẫu, thêm 7 trường riêng, cuộn danh sách có bàn phím và mở sửa trường thứ bảy/trường schema. Chưa kiểm runtime iOS, mọi bảng màu/font scale, form tối trong lượt mới, hoặc tài khoản Make/n8n/Google thật. Không dùng test mô phỏng làm bằng chứng triển khai live.
 Ảnh gốc trên Android và log được giữ trong `.local/dynamic-fields-2026-12-11/` tại workspace (Git ignore). Các ảnh QA dùng dữ liệu giả, không bấm Gửi, không gọi Make/Google. Đã thêm 7 trường riêng qua UI thật và mở sửa trường thứ bảy; bản nháp QA được bỏ riêng, các nháp lưu sẵn được giữ.

Không sửa Core/common/store/native/dependencies; không commit/push, không triển khai dịch vụ ngoài.

# EveSense / ERD khái niệm — cấu hình & dữ liệu chờ

Snapshot tại lúc tạo event; không phải schema SQL, không khẳng định có FK hay cascade delete.

Bản nháp, cần review nghiệp vụ. Normal/color chỉ khác màu. Chưa render bằng lệnh này.

## Nguồn

- S-03, S-05, S-06, S-07 (sources.json)

## Giả định / cần chốt

- Quan hệ Task–Event mô tả lúc tạo. Task có thể bị xóa sau đó; queue giữ taskId/name snapshot.
- Attachment là phần của payload, không phải kho file dùng chung.
- 0..* files được ràng buộc thêm tối đa 3; ảnh là thuộc tính riêng của payload.

## Truy vết phần tử

| ID | Ý nghĩa | Căn cứ |
| --- | --- | --- |
| CONNECTION | AutomationConnection | S-05 |
| TASK | QuickTask | S-05 |
| EVENT | QueuedOfflineEvent | S-06 |
| PAYLOAD | DispatchTaskPayload | S-03; S-06 |
| FILE | Attachment trong payload | S-07 |
| REL_BIND | CONNECTION → TASK / relationship; 0..1 / 0..* | S-05: connectionId? |
| REL_TASK | TASK → EVENT / relationship; 1 / 0..* | S-06: task snapshot at enqueue |
| REL_PAYLOAD | EVENT → PAYLOAD / relationship; 1 / 1 | S-06: one complete payload, inline/archive |
| REL_FILES | PAYLOAD → FILE / relationship; 1 / 0..* | S-07: max 3 attachments |

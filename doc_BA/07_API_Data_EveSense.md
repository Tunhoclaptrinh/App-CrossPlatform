**DỰ ÁN EVESENSE**

Dự án: EveSense – Nút hành động di động (Mobile Action Node) cho quy trình tự động hóa

**ĐẶC TẢ API VÀ DỮ LIỆU**

Định dạng request, phản hồi, Gateway API và dữ liệu lưu trên máy — theo mã nguồn `app/src/services` và `server/src`

| Mã tài liệu | ES-AUTO-API-01 |
| --- | --- |
| Phiên bản | 1.0 |
| Ngày phát hành | 10/12/2026 |
| Trạng thái | Dự thảo – chờ nhóm rà soát |
| Người soạn thảo | BA – Nhóm dự án EveSense (3 thành viên) |

## 1. Request từ app tới đích

`POST <webhookUrl>` · timeout 10 s · tối đa 5 MB.

### 1.1 Header

| Header | Khi nào |
| :-- | :-- |
| `Content-Type: application/json` hoặc multipart | Luôn |
| `User-Agent: EveSense-Mobile/1.0` | Luôn |
| `<authHeaderKey>: <value>` | Khi cấu hình |
| `x-evesense-device-id` | Thiết bị đã ghép Gateway |
| `x-evesense-nonce` | Luôn khi gửi bản ghi |
| `X-EveSense-Event-Id` | Luôn |
| `X-EveSense-Timestamp`, `X-EveSense-Signature` | Khi có secret ký |
| `x-evesense-encrypted: true` | Gói mã hóa gửi Gateway |

### 1.2 Thân JSON (chưa mã hóa)

```json
{
  "event": "evesense.task.triggered",
  "event_type": "capture",
  "eventId": "…",
  "taskId": "…", "taskName": "Chi tiêu công ty", "templateId": "expense",
  "routingMode": "hybrid_auto", "inferredIntent": "expense", "confidenceScore": 0.9,
  "capturedAt": "ISO-8601", "timestamp": "ISO-8601",
  "triggerSource": "manual_fab",
  "context": { "platform": "android", "deviceId": "dev_…" },
  "note": "…", "voice": { "transcript": "…" },
  "hasImage": true,
  "image": { "base64": "…", "mimeType": "image/webp" },
  "media": { "mime_type": "image/webp", "size_bytes": 123456, "sha256": "…", "oversize": false },
  "files": [],
  "conversation": [],
  "archive": { "enabled": true, "policyId": "expense-evidence-v1", "includeConversation": true, "includeImages": true, "extraFileCount": 0 },
  "data": {},
  "provider": "make", "connectionName": "Make.com Webhook",
  "geminiParts": [ { "text": "…" }, { "inlineData": { "mimeType": "image/webp", "data": "…" } } ]
}
```

`imageBase64`, `imageMimeType` được lặp ở gốc cho các workflow cũ. `archive`, `conversation` chỉ có khi tác vụ lưu hồ sơ lên cloud.

### 1.3 Multipart
`metadata` = JSON trên (không có base64 ảnh), `media` = tệp ảnh. Chữ ký tính trên chuỗi `metadata`.

### 1.4 Gửi thử
`{ "event": "evesense.ping", "event_type": "ping", "event_id": "…", "provider": "…", "timestamp": "…", "source": "…", "message": "…" }`

## 2. Phản hồi mong đợi từ đích

| Phản hồi | App hiểu |
| :-- | :-- |
| 2xx, thân bất kỳ | `accepted` – đã nhận |
| 2xx, `{eventId khớp, status: "SUCCESS"/"COMPLETED"}` | `completed` |
| `status: "REVIEW_REQUIRED"` | Cần bổ sung thông tin |
| `status: "ERROR"/"FAILED"` | Lỗi nghiệp vụ |
| `eventId` khác | `unknown` – không tin phản hồi |
| `{action: "confirm", …}` | Yêu cầu HITL |
| 408, 429, 5xx, lỗi mạng | Tự thử lại |
| 4xx khác | Giữ lại, gửi tay |

**Callback HITL:** `POST callback_url`, có ký như §1.1, thân chứa `eventId` và `id` lựa chọn; 404/410 = hết hạn.

**Phía đích nên:** chống trùng theo `eventId`; kiểm chữ ký; trả `eventId` kèm `status`.

## 3. Gateway API (cổng 4000)

| Method & path | Quyền | Mô tả |
| :-- | :-- | :-- |
| `GET /health` | Công khai | Trạng thái |
| `GET /v1/status` | Công khai | Phiên bản, uptime |
| `GET /api/docs` | Công khai | Swagger |
| `POST /v1/pair/invite` `{ttlSeconds}` | Admin | → `inviteCode, expiresAt, pairingUrl` |
| `POST /v1/pair/claim` `{inviteCode, deviceName}` | Mã mời | → `deviceId, deviceToken, encryptionKey, signingSecret` (hai khóa riêng của thiết bị) |
| `POST /v1/tasks/dispatch` | Token thiết bị hoặc admin | Nhận, kiểm, chuyển tiếp |
| `GET /v1/admin/devices` | Admin | Danh sách thiết bị |
| `POST /v1/admin/devices/revoke` `{deviceId}` | Admin | Thu hồi |
| `GET /v1/admin/audit` | Admin | Tổng số và 50 tác vụ gần nhất |
| `GET /v1/workflows/catalog`, `/:id`, `/:id/blueprint`, `POST /:id/plan` | Xem mã | Danh mục workflow |

Token gửi qua `Authorization: Bearer` hoặc `x-evesense-token`.

**Mã lỗi dispatch:** 401 sai token, thiết bị bị thu hồi hoặc sai chữ ký; 400 sai định dạng mã hóa, giải mã thất bại, quá hạn, nonce lặp, hoặc có `destinationWebhook`; 502 chuyển tiếp tới quy trình nội bộ thất bại; 503 chưa cấu hình khóa mã hóa.

**Đích chuyển tiếp** chỉ lấy từ `DEFAULT_FORWARD_WEBHOOK` hoặc `N8N_WEBHOOK_URL` của máy chủ.

**Chống trùng** theo `eventId`: đã chuyển tiếp thành công thì trả `cached: true`. Chuyển tiếp thất bại không bị tính là trùng.

**Khóa theo thiết bị:** `HMAC-SHA256(khóa gốc, "evesense/device-key/v1|<encryption hoặc signing>|<deviceId>")`, mã hóa base64url. Kết nối tạo tay bằng token quản trị dùng khóa gốc.

**Chuyển tiếp thất bại:** Gateway trả 502 (`success: false`, kèm `upstreamStatus`); app coi là lỗi tạm thời và tự gửi lại.

**Biến môi trường:** `PORT`, `GATEWAY_ADMIN_TOKEN`, `GATEWAY_ENCRYPTION_KEY`, `GATEWAY_SIGNING_SECRET`, `GATEWAY_PUBLIC_URL`, `GATEWAY_NAME`, `GATEWAY_DATA_DIR`, `DEFAULT_FORWARD_WEBHOOK`, `N8N_WEBHOOK_URL`, `DIFY_API_KEY`.

### 3.1 Gói mã hóa `evesense-aead-v1`

```json
{ "protocol": "evesense-aead-v1", "deviceId": "…", "eventId": "…",
  "timestamp": 1760000000, "nonce": "…", "iv": "…", "ciphertext": "…", "tag": "…" }
```
Khóa = SHA-256(secret); AES-256-GCM; AAD = `protocol|eventId|timestamp|nonce`. Định dạng XOR cũ bị từ chối.

## 4. Mô hình dữ liệu trên máy

Mô hình mức khái niệm: [SRS mục 4.1](03_SRS_EveSense.md) và [ảnh](images/SRS_04_ERD.png). Bảng dưới là dữ liệu thực tế bản dựng đang lưu.

```mermaid
erDiagram
  TEMPLATE ||--o{ QUICK_TASK : "tạo ra"
  CONNECTION ||--o{ QUICK_TASK : "nhận (tùy chọn)"
  QUICK_TASK ||--o{ QUEUED_EVENT : "sinh"
  QUEUED_EVENT ||--o| HITL_RECORD : "có thể hỏi lại"
  QUICK_TASK ||--o{ ARCHIVE_ENTRY : "lưu hồ sơ"
  QUEUED_EVENT ||--o| HISTORY_ENTRY : "ghi nhật ký"
```

| Thực thể | Trường chính | Nơi lưu |
| :-- | :-- | :-- |
| QuickTask | id, templateId, templateVersion, name, pinned, reviewBeforeRun, includeNote, feedbackEnabled, connectionId?, archive?, createdAt, updatedAt | Store (AsyncStorage) |
| AutomationConnection | id, name, provider, webhookUrl, authHeaderKey?, encryptionEnabled, payloadFormat, deviceId?, lastTested* | Store; secret chỉ là dấu hiệu |
| Secret của kết nối | authHeaderValue, encryptionKey, signingSecret | Android Keystore |
| QueuedOfflineEvent | id, taskId, taskName, templateId, payload, queuedAt, status, retryCount, autoAttempts, nextAttemptAt, lastHttpStatus | AsyncStorage + tệp payload khi > 16 KB (chỉ mục ≤ 1 MB) |
| HitlRecord | eventId, connectionId, taskName, request, receivedAt, status, chosenOptionId | AsyncStorage |
| DispatchHistoryEntry | eventId, đích, thời điểm, processingState (≤ 100 mục) | AsyncStorage |
| EvidenceArchiveEntry | id, revisionId, title, status, bytes, fileCount, destination | Chỉ mục trong store; nội dung trong thư mục riêng (≤ 256 MB) |
| Tùy chỉnh | themeMode, themeStyle, radius, accent, headerFloating, language, haptics, cử chỉ, giọng nói | Store |

### 4.1 Dữ liệu trên Gateway

| Tệp trong `GATEWAY_DATA_DIR` | Nội dung |
| :-- | :-- |
| `devices.json` | Thiết bị đã ghép (token chỉ lưu SHA-256), mã mời |
| `journal.json` | Nonce đã dùng, nhật ký tác vụ (không lưu phản hồi của hệ thống đích) |

Chỉ chạy một tiến trình Gateway trên một thư mục dữ liệu. Nâng cấp từ bản cũ: thiết bị phải ghép nối lại và nên đổi cả hai khóa gốc.

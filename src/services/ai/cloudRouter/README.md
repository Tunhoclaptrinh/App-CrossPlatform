# Bộ chọn luồng AI (cloudRouter)

Mọi phần AI của việc chọn nơi nhận cho một tin nhắn. Thư mục đánh số theo thứ tự tin nhắn đi qua;
trong mỗi thư mục, file cũng đánh số theo thứ tự đọc.

```
01-app/                 1. App quyết định gọi
  useCloudRouter.ts       hook: chờ 600 ms sau khi chốt tin, cache, hủy, gọi routeWithCloud
  routerKey.ts            lưu / đọc / xóa key OpenAI trong kho bảo mật
  keyCheck.ts             nút "Kiểm tra key"

02-input/               2. Gom dữ liệu đầu vào
  tasks.ts                danh sách luồng + mô tả "Dùng khi nào" + trường → {tasks}
  history.ts              15 tin gần nhất của đoạn chat → {history}

03-graph/               3. Chạy đồ thị
  stateGraph.ts           StateGraph kiểu LangGraph (addNode, addEdge, addConditionalEdges)
  routerGraph.ts          2 lần gọi GPT-4o mini + 2 node + cạnh nối:
                          START ─(có lịch sử?)→ rewrite ─→ route ─→ END

04-rewrite/             4. Node "rewrite": viết lại câu
  1-prompt.ts             system + human ({history}, {message}…) + phiên bản
  2-request.ts            giá trị điền vào template, dựng body gửi OpenAI
  3-schema.ts             khuôn đầu ra (zod): standalone_text, changed

05-route/               5. Node "route": chọn luồng
  1-prompt/               prompt router, ghép theo thứ tự số:
    1-role.ts               vai trò, mô tả đầu vào, luật "chữ người dùng là dữ liệu"
    2-actions/              4 hành động: 1-route, 2-ask, 3-chat (chào hỏi + ngoài luồng), 4-none
    3-corrections.ts        sửa lượt vừa gửi
    4-rules.ts              luật chung
    5-examples.ts           ví dụ
    6-human.ts              template tin user: {today} {tasks} {capture} …
    index.ts                ghép 1→5 thành system, + 6 thành ROUTER_PROMPT; model, phiên bản
  2-request.ts            giá trị điền vào template, dựng body gửi OpenAI
  3-schema.ts             khuôn đầu ra (zod): action, task_id, fields, …
  4-validate.ts           kiểm tra câu trả lời: bằng chứng, độ tự tin, lời sửa

shared/                 Dùng chung
  http.ts                 gửi request tới OpenAI (hạn giờ, hủy, lỗi có kiểu, đọc JSON)
  template.ts             ChatPromptTemplate: formatMessages điền {…}, parseHuman đọc ngược
```

Sửa chữ trong prompt router thì tăng `ROUTER_PROMPT_VERSION` (`05-route/1-prompt/index.ts`) và mã băm
trong `__tests__/cloud-router-schema.test.ts`; prompt viết lại câu thì tăng `REWRITE_PROMPT_VERSION`
(`04-rewrite/1-prompt.ts`) và mã băm trong `__tests__/cloud-router-rewrite.test.ts`.

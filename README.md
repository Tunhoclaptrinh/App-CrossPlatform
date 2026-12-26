# EveSense — Multi-Repo Decoupled Workspace

Màn chat ghi nhận dùng góc bo đồng bộ ở tiêu đề, thẻ bản nháp và ô nhập. Trường bổ sung, nơi gửi và nút Gửi có hình dáng riêng để phân biệt thao tác khi xem bản nháp.

Gateway quản lý thiết bị (Node/CJS nhẹ, đã tách khỏi repo mobile) nằm ở `server/auth-gateway/README.md` trong repo `EveSense-Gateway` (workspace submodule `server/`). Cấu hình một chỗ bằng `server/auth-gateway/.env` (copy từ `.env.example`), sau đó chạy `pnpm run auth-gateway:sync-url` từ gốc workspace để đồng bộ `ACCOUNT_GATEWAY_URL` vào `src/screens/Auth/accountGatewayConfig.ts`.

Trang quản trị web nằm ở `/dashboard`. Nếu Gmail đã xác minh trong app trùng `GATEWAY_OWNER_EMAIL`, người dùng có thể mở thẳng trang quản trị. Màn đăng nhập web đặt chữ **Hoặc** giữa hai nút **Đăng nhập** và **Tiếp tục với Google**. Bấm **Thử cách khác** để nhập `GATEWAY_ADMIN_TOKEN`. Có thể xem giao diện local bằng `pnpm run auth-gateway:preview` (từ gốc workspace) hoặc `npm run preview` trong `server/auth-gateway/`.

Trong **Cài đặt → Tài khoản Gateway**, bấm **Đăng nhập / Đăng ký** để mở form Gmail hoặc Google. App tải các workflow bạn có quyền truy cập từ Gateway đăng nhập và các Gateway đã liên kết với nó. Mỗi máy dùng nút **Kết nối máy này** để nhận quyền gửi. Xem hướng dẫn cấu hình tại `server/auth-gateway/README.md` (mục Đăng nhập một lần cho nhiều Gateway).

Đăng ký bằng Gmail, mật khẩu và xác nhận mật khẩu, rồi mở email xác minh. Trên Android, bật **Ghi nhớ đăng nhập** để tự điền Gmail và mật khẩu của lần đăng nhập thành công gần nhất cho Gateway đó. Bỏ chọn để xóa thông tin đã lưu trên máy. App tự kiểm tra kết nối khi lưu hoặc ghép thiết bị.

Màn xác thực có nền tràn viền và nút quay lại ở góc trên. Tab **Đăng ký** dùng nút **Tạo tài khoản**. Trong **Tài khoản Gateway**, link quản lý web nằm trên danh sách **Workflow** và **Tải lại** nằm bên phải tiêu đề. Mỗi dòng có biểu tượng kết nối và xóa khỏi thiết bị. Kết nối tạo trong lúc đăng nhập được lưu theo Gmail. Đăng xuất ẩn các kết nối đó. Đăng nhập lại trên cùng máy để dùng tiếp với khóa đã lưu nếu quyền còn hiệu lực. Trên máy mới, danh sách đồng bộ hiển thị trong **Kết nối đã lưu theo tài khoản**. Ghép thiết bị Gateway hoặc thiết lập thông tin gửi riêng cho máy mới.

Một Gateway có thể quản lý nhiều workflow, mỗi workflow có webhook, lời mời và quyền thiết bị riêng. Chủ nhóm mời theo Gmail và chọn cấp sẵn quyền hoặc duyệt từng thiết bị. Người nhận dùng phiên Gateway đã xác minh Gmail để nhận lời mời từ QR hoặc danh sách workflow. Khi ghép thành công, app dùng lại kết nối chưa ghép nếu có đúng một thẻ cùng URL, để giữ đích của hàng đợi. Xem hướng dẫn tại `server/auth-gateway/README.md` (mục Nhiều workflow trên một Gateway).

Trong **Tùy chọn → Nơi nhận**, chọn workflow Gateway, kết nối cá nhân hoặc **Chỉ lưu trên máy**. Thẻ quản lý Gateway nằm trong **Cài đặt → Kết nối**.

Lời mời sinh cả link và mã QR. Trong app, bấm **Chia sẻ lời mời** để hiện link rồi bấm **QR code** ngay trên link để mở cửa sổ mã. Máy nhận quét từ **Cài đặt → Kết nối → Quét QR**, rồi xác minh email và chờ duyệt.

Luồng mời mới yêu cầu xác minh email và chủ nhóm duyệt trước khi thiết bị được gửi. Trục xuất xóa các thiết bị và yêu cầu đã xác minh bằng email đó. Chủ nhóm có thể mời lại cùng email ngay, người nhận vẫn cần xác minh và được duyệt. Quyền mở hoặc sửa Google Sheets do Google quản lý. URL webhook Make được cấu hình trên máy chủ.

Khi thử bằng địa chỉ gửi mặc định của Resend, chỉ mời email đăng ký Resend. App hiển thị lỗi gửi thử riêng để phân biệt với lỗi kết nối Gateway.

Màn quản lý trong app đặt ô nhập email mời có viền ngay dưới nút tải danh sách. Thẻ thiết bị có quyền gửi hiển thị loại máy, email và tên Gateway. Biểu tượng bên phải mở xác nhận thu hồi theo mã máy. Trục xuất nằm ở mục Thành viên.

Trong **Cài đặt → Kết nối**, nút bánh răng mở bảng **Chỉnh sửa kết nối**. Nếu chưa lưu cấu hình Gateway trên máy, bảng điền sẵn địa chỉ gửi của Gateway. Dòng **Quản lý thiết bị trên Gateway** mở màn quản trị. Workflow chưa ghép có nút **Kết nối máy này**. Dòng đã ghép có nút **Xem chi tiết** và **Xóa**. Bảng chi tiết chỉ hiện thông tin thiết bị và ngày ghép nối. **Dán link ghép nối** nằm cạnh **Thêm kết nối mới** ở cuối danh sách. Với Gmail chủ Gateway đã xác minh, có thể xem thiết bị, tạo lời mời và quản lý quyền gửi trong workflow đã chọn.

## Chat với bộ chọn luồng — 24/12/2026

- **Chat thuần:** khi bật bộ chọn luồng GPT-4o mini, màn nhắn là chat: không có form, AI chọn luồng, hỏi lại khi mơ hồ, rõ thì gửi sau 3 giây (có "Hoàn tác"). Màn trống có hàng "Gửi thẳng tới luồng" và tiêu đề ghi "AI chọn luồng" thay vì một nơi nhận mặc định.
- **Sửa lượt vừa gửi:** gõ "không phải, mỗi người 20k" ngay sau khi Make đã ghi thì bộ chọn luồng nhận ra lời sửa, gửi lại đúng luồng cũ (có "Hoàn tác") kèm `data.correction` và `data.correctionOf`; blueprint Make chia tiền / việc cần làm tìm dòng theo Mã sự kiện và ghi đè. Make chia tiền cũng hỏi "tổng hay mỗi người?" khi câu không rõ.
- **Prompt tách file, output khai báo bằng zod (25/12/2026):** prompt bộ chọn luồng chia mỗi mục một file trong `src/services/ai/cloudRouter/08-route/1-prompt/` (hỏi lại `ask`, chào hỏi và câu ngoài luồng `chat`…), ghép lại ở `08-route/1-prompt/index.ts`, chữ giữ nguyên nên phiên bản vẫn `2026-12-24.5`. Câu trả lời khai báo một lần ở `08-route/3-schema.ts` (giống response model FastAPI), sinh ra kiểu TypeScript và JSON schema gửi OpenAI.
- **Template + đồ thị kiểu LangGraph (25/12/2026):** prompt router và bước viết lại câu dùng template `system` cố định + `human` có `{history}`, `{message}`, `{tasks}`…; luồng chạy bằng `StateGraph` tự viết trong `cloudRouter/03-graph/` (`START → rewrite → route → END`, state truyền qua từng node). Prompt `2026-12-25.2`.
- **Gom logic AI về một chỗ (25/12/2026):** toàn bộ logic AI của bộ chọn luồng (prompt, viết lại câu, schema, gọi OpenAI, kiểm tra, key, danh sách luồng, lịch sử chat, hook `useCloudRouter`) nằm trong `src/services/ai/cloudRouter/`. Form mẫu `workflowForm.ts` và `templateFields.json` chuyển sang `src/services/evesense/`.
- **Viết lại câu trước khi chọn luồng (25/12/2026):** khi đoạn chat đã có tin trước, một bước GPT-4o mini đọc 15 tin gần nhất và viết lại câu mới thành câu tự hiểu được; router nhận cả câu gốc lẫn câu viết lại (prompt `2026-12-25.1`). Giá trị điền trường vẫn chỉ lấy từ câu gốc. Không có tin trước thì chỉ gọi router như cũ.
- **Hỏi lại nhiều lượt:** Make/n8n trả `REVIEW_REQUIRED` + `aiReply` thì app hỏi lại; câu trả lời gửi về đúng workflow; gõ chủ đề khác thì router chuyển sang luồng khác. Lời chào được giữ trên đoạn chat, tin sau là ghi chép mới.
- **Giao diện chat gọn:** nút trả lời dạng viên, tiêu đề một dòng, thẻ kết quả chỉ còn câu trả lời của luồng.
- **Lạc đề giữa chừng:** đang trả lời Make mà nhắn câu khác, AI đáp lại trong chat, không gửi nhầm sang Make.
- **Gõ như chat:** Enter là gửi; gõ câu trả lời thay vì chạm nút thì câu hỏi của AI vẫn nằm đúng chỗ.
- **An toàn:** mất mạng thì app báo và cho chọn luồng, ghi chú vào hàng đợi; gửi lại luôn đi đúng kết nối ban đầu (trước đây có thể rơi vào "Make đầu tiên").
- **Make mẫu:** `docs/eveSense/make/chia_tien_nhom_hoi_lai.json`, `viec_can_lam_hoi_lai.json` trả lời theo ngôn ngữ của ghi chú. Hướng dẫn và ảnh demo: `docs/eveSense/ho-so-du-an/bao-cao/chat-luong-2026-12-24/README.md`.

## Tiền xử lý trên máy, phản hồi, thiết bị — 22/12/2026

- **Tiền xử lý trên máy:** luật chạy trước; Qwen3-0.6B (nếu đã cài) chỉ chạy khi chưa rõ loại việc hoặc thiếu số tiền, tối đa 15 giây, hủy được, mọi giá trị phải có trong chữ gốc. Ở chế độ Trên thiết bị (hoặc Hybrid chưa có kết nối) thiếu số tiền thì app hỏi lại kèm gợi ý; không bao giờ tự gửi hay tự đổi nơi gửi.
- **Phản hồi:** câu trả lời của workflow được lưu vào lịch sử (kể cả lần gửi lại tự động) và hiện ở chi tiết Hoạt động; công tắc "nhận phản hồi" của tác vụ có tác dụng thật; đọc to đúng ngôn ngữ; nút Gửi không chờ model viết câu xác nhận.
- **Thiết bị:** đặt tên máy khi ghép Gateway, thẻ kết nối hiện tên/mã/ngày ghép; Gateway trả 401/403 thì báo bị thu hồi và mời quét QR ghép lại (gửi lại không còn đi vào kết nối đó). Danh sách/thu hồi thiết bị khác nằm ở server Gateway.
- **Giao diện:** bỏ cắt chữ ở thẻ nháp, tiêu đề chat, lỗi gửi gần đây; tab Trên máy có nút thử lại; màu cứng đổi sang token; kết quả "Gửi thử" theo ngôn ngữ app.

## Hoàn thiện UI & QA — 22/12/2026

- Danh sách mô-đun trong Cài đặt → Nâng cao dùng icon nét trong vòng tròn nền nhạt như màn Ghi nhận. Nhãn môi trường tự tăng chiều cao và nằm dưới mô tả khi màn hẹp hoặc chữ lớn.
- Kết nối lỗi hiện đủ lý do và cách sửa; nút Xóa tách hẳn khỏi nút Lưu; ô Header/API Key không còn bị cắt.
- Bảo mật & dữ liệu gọn thành tóm tắt, chạm để xem đủ. Hoạt động đếm hồ sơ / mục chờ gửi đúng từng tab. Mô tả Hybrid và Cloud AI nói đúng điều app làm.
- Mục Cách EveSense xử lý chỉ hiện mô tả của chế độ đang chọn.
- Tab Lần gửi trong Hoạt động có thẻ linh vật phía trên thanh tab, hiển thị số lượt gửi trong 7 ngày qua.
- Khi chưa có dữ liệu, Lần gửi hiện thỏ ôm thư, Hồ sơ hiện thỏ cầm bìa hồ sơ và Trên máy hiện thỏ cầm điện thoại. Hình và hướng dẫn nằm trực tiếp trên nền màn hình ở cả ba tab.
- Sửa mất nội dung khi đổi mẫu, ảnh về muộn gắn nhầm nháp, rảnh tay đóng chat khi lưu lỗi, chế độ Trên thiết bị bị gửi ra webhook, AI trên máy treo khi nạp model, bảng không cuộn tới nút Lưu khi chữ lớn.
- Báo cáo và ảnh trước/sau: `docs/eveSense/ho-so-du-an/bao-cao/ui-qa-polish-2026-12-22/`; ma trận hành vi ↔ test: `docs/eveSense/QA_BEHAVIOUR_MATRIX.md`.

## Màn chat đa năng — 10/12/2026

- Một luồng duy nhất: ảnh, ghi âm, lời nhắn và thẻ **bản nháp** (loại, số tiền, nơi bán, danh mục, vị trí); chỉ gửi khi bạn xác nhận.
- Một nút mic: chạm để nói thành chữ, giữ để ghi âm, kéo trái để bỏ, vuốt lên để thả tay. Nút ＋ gom ảnh, tệp, rảnh tay, quét chữ, vị trí; gõ `/` để chọn mẫu.
- Cách gửi: gửi ngay, hẹn giờ, khi có Wi-Fi, nhiều nơi, chỉ lưu trên máy, bản đã che số thẻ/tài khoản. Hẹn giờ chỉ chạy khi ứng dụng đang mở.
- Sửa ảnh (xoay, cắt, che, vẽ), quét chữ ngay trên máy, nhắc việc qua lịch, chia khoản, nháp và lịch sử lưu trên máy.

## Giao diện mới — 28/11/2026

- Chạm biểu tượng thỏ ở góc trên trái màn Ghi nhận để mở lại phần giới thiệu EveSense.
- Bốn tab **Ghi nhận · Hoạt động · Mẫu · Cài đặt**; tab Cử chỉ chuyển vào Cài đặt.
- Ghi nhận: thanh mẫu dạng story, thẻ chụp/ghi âm/viết, tác vụ nhanh dạng danh sách.
- Hoạt động: lần gửi, hồ sơ và mục chờ trên máy trong một tab.
- Mẫu: lưới thẻ màu; kho workflow kỹ thuật chuyển sang Cài đặt › Nâng cao.
- Cài đặt: danh sách nhóm; phần giọng nói mô phỏng được gắn nhãn "Thử nghiệm".
- Hiệu ứng kiểu Apple: thẻ gradient lưới (mesh), vòng story gradient, widget tác vụ, nút co giãn khi chạm, xuất hiện dần; hỗ trợ cả chế độ Sáng/Tối và tự tắt khi bật Giảm chuyển động (`src/screens/EveSenseShared/`).
- Header nổi giống thanh điều hướng dưới (`floatingHeader` của `ScreenWrapper`): nội dung cuộn bên dưới, không còn bị cắt ở góc; thanh cuộn dừng phía trên thanh điều hướng dưới. Vùng thanh trạng thái có dải nền gần đặc nên nội dung cuộn không chồng lên giờ/biểu tượng.
- Trang chủ một màn hình, không cần cuộn: khung ngắm co giãn kiểu Locket, nút chụp lớn giữa Ghi âm / Viết lời nhắn, dock "Tác vụ của tôi" dạng viên thuốc và dải "Gần đây" ảnh nhỏ; chip "Chưa kết nối đám mây" thay banner kết nối; nhãn ba nút thẳng hàng, khoảng cách cân đối. Thanh tab có icon và tên, header mỏng kính mờ toàn chiều ngang.
- Khung chat: header gọn một hàng (tiêu đề + dòng "nơi lưu · chế độ · ý định", nút ⓘ chi tiết và nút đóng).
- Hoạt động: số lượng nằm trên phân đoạn (không còn thẻ thống kê), lịch sử gửi mỗi mục một hàng; Thư viện mẫu gợi ý mẫu chưa cài; Chỉnh tác vụ xem trước đúng viên thuốc ở Trang chủ.
- Cài đặt, Phím tắt, Nâng cao: bỏ thẻ trang trí, chọn tác vụ bằng một ô chọn, nút và màu thống nhất, thông số AI dạng 3 ô số.
- Tính năng mới: gửi lại/xóa mục lưu trên máy (Hoạt động › Trên máy), lắc máy bằng cảm biến thật, đọc phản hồi bằng giọng (TTS hệ thống), tải và chạy model AI trên máy (llama.rn) có đồng ý và kiểm tra SHA-256; câu trả lời trên máy không được thêm số tiền, địa điểm hay chi tiết ngoài ghi chú.
- Bảo mật & kết nối theo SRS: ký HMAC mọi request, Gateway mã hóa AES-256-GCM (thay XOR cũ), secret trong Android Keystore, hàng đợi ghi trước khi gửi + tự thử lại theo backoff, đèn trạng thái 4 màu, HTTPS bắt buộc, xác nhận ngược (HITL), ghép nối QR (cả link mời dùng một lần từ trang quản trị Gateway), ảnh WebP/multipart, sao lưu mã hóa bằng mật khẩu.
- Mặc định chế độ Tối. Chế độ Sáng dùng nền xám lạnh có quầng màu nhấn; thanh điều hướng là kính mờ trung tính (blur thật trên iOS và Android, `LiquidGlassBackdrop`); các thẻ màu có lớp ánh kính (`GlassSheen`).
- Mọi vùng cuộn dùng `AppScrollView` của base; bỏ khối lời chào. Hàng story/chip cuộn ngang không hiện thanh cuộn.
- Đã rà tương phản WCAG AA cho mọi màu nhấn và màu nhóm (có test tự động), bỏ gradient tím–hồng, thống nhất bo góc theo token.
- Mọi khối (Nâng cao, Sao lưu, Lịch sử gửi, Kho hồ sơ, Chi tiết mẫu) có tiêu đề với ô icon màu thống nhất; kho workflow gọn hơn với chấm trạng thái.
- Sửa tác vụ có bản xem trước widget trực tiếp; khung chat ghi nhận được làm lại kiểu ứng dụng nhắn tin: thanh kéo, avatar gradient, nền chat dịu, bong bóng có đuôi, ô soạn tin một hàng gọn (đính kèm · nhập · micro · đọc thành chữ · gửi), trạng thái nháp chỉ hiện dưới tin nhắn cuối; gợi ý nhanh chỉ hiện khi chưa có tin nhắn.

## AI trên thiết bị: kiểm tra cấu hình — 05/11/2026

Cài đặt có **AI trên thiết bị**: đo RAM/dung lượng, đề xuất candidate theo ngôn
ngữ, cảnh báo máy yếu và kiểm tra lại. Máy ảo hiện1,44GiB RAM bị chặn; parser
nhẹ hiện có tiếp tục dùng, không tải model hay tự chuyển Cloud. Phần runtime LLM
và installer **chưa tích hợp**, cần duyệt native riêng. Lint/tsc sạch, **26 suites /
280 tests**. [Ảnh và giới hạn](docs/eveSense/ho-so-du-an/bao-cao/on-device-ai-2026-11-05/README.md).


## Cập nhật app — 05/11/2026

[Kho hội thoại/minh chứng Local + Drive và 4 mẫu mới](docs/eveSense/ho-so-du-an/tai-lieu/kho-minh-chung-2026-11-05/IMPLEMENTATION_STATUS.md).
Thư viện có Hóa đơn có minh chứng, Nhật ký hội thoại, Lưu hồ sơ tài liệu và Báo cáo
hiện trường. Bật lưu riêng từng tác vụ, chọn Thiết bị/Drive/Cả hai; mặc định OFF.
Dùng **Chạy** ở tác vụ đã cài, nhập lời nhắn/đính kèm ảnh hoặc tệp, rồi xác nhận.
**Lưu hồ sơ** ở chế độ local không gửi Cloud; kho trên Home đọc lại ảnh/TXT/hội thoại,
chia sẻ văn bản hoặc xóa riêng bản local. Dữ liệu đã lưu tồn tại qua restart app.
Drive chỉ được xác nhận khi nhận đủ receipt; cần cấu hình Make theo guide 06/07
trong repo Gateway, chưa triển khai Google thật. Không có tự sync lại, preview
PDF/audio hoặc video trong đợt này. Lint/tsc sạch, **24 suites / 255 tests**.

Chat hỏi trước khi bỏ bản nháp có nội dung. **Tiếp tục sửa** hoặc Back từ bước
xác nhận giữ nguyên chữ đang sửa/đang gõ, ảnh và tệp; **Bỏ bản nháp** mới đóng và
hủy phiên thu. Bản nháp trống hoặc biên nhận đã lưu/gửi đóng ngay. Đây là bảo vệ
khi đóng chat, chưa lưu nháp qua tắt/khởi động lại app.
[Hướng dẫn và kiểm chứng](docs/eveSense/ho-so-du-an/bao-cao/ui-bao-ve-ban-nhap-2026-11-05/README.md).

Trang **Tác vụ** có khung vuông tập trung vào ảnh và ba nút Chụp ảnh, Ghi âm,
Viết lời nhắn. Copilot cho **sửa/xóa lời nhắn trong bản nháp**, giữ đoạn đang gõ
khi sửa; ảnh có trình xem lớn với **Chụp lại/Đổi ảnh**. Các thao tác này không
sửa dữ liệu đã gửi ở Make. **Hoạt động gần đây** có tìm không dấu, 5 bộ lọc cuộn ngang,
biểu tượng và trạng thái ngắn. Chi tiết giữ đầy đủ mã HTTP, giải thích và mã sự kiện.
Hiển thị 3 lượt trước, xem thêm từng 10 lượt; đọc lại chỉ đọc dữ liệu trên máy.
Không coi HTTP 200 là hoàn tất nghiệp vụ.
Kiểm định: `pnpm run lint --max-warnings=0`, `pnpm exec tsc --noEmit`,
`pnpm test --runInBand` — **22 suites / 221 tests pass**.
[Tham khảo Telegram/Locket, ảnh và kiểm chứng](docs/eveSense/ho-so-du-an/bao-cao/ui-telegram-locket-2026-11-04/README.md).

Các số lượng test trong các mục lịch sử bên dưới thuộc các mốc cũ.

Chào mừng đến với hệ sinh thái **EveSense**. Workspace này được phân chia thành **2 kho lưu trữ Git độc lập (Multi-Repo Structure)**, tách biệt hoàn toàn ứng dụng di động và hạ tầng máy chủ:

```text
App-CrossPlatform/
├── app/                  # 📱 [REPO 1: MOBILE APP] Git: Tunhoclaptrinh/App-CrossPlatform.git (nhánh feat/evesense)
│   ├── android/          #     Mã nguồn Native Android (HTTPS Strict Network Security)
│   ├── ios/              #     Mã nguồn Native iOS (ITSAppUsesNonExemptEncryption = false)
│   ├── src/              #     Toàn bộ logic React Native (Viewport, Store, Multimodal Dispatcher)
│   ├── __tests__/        #     13 test suites (98/98 tests PASS 100%)
│   ├── package.json      #     Dependencies và scripts độc lập của Mobile App
│   ├── tsconfig.json     #     TypeScript strict config
│   ├── jest.config.js    #     Jest testing config
│   └── README.md         #     Tài liệu riêng của Mobile App
│
├── server/               # 🛡️ [REPO 2: CÁI MỚI - GATEWAY & DEPLOY] Git độc lập (nhánh main)
│   ├── src/              #     Mã nguồn NestJS Gateway (Crypto E2EE, Anti-Replay, Forwarders)
│   ├── test/             #     Unit tests Gateway (6/6 tests PASS 100%)
│   ├── deploy/           #     Cấu hình Docker Compose (Gateway + n8n cluster, starter workflows)
│   ├── Dockerfile        #     Container build non-root chuẩn an toàn
│   ├── package.json      #     Dependencies của NestJS Gateway
│   └── docs/             #     Hướng dẫn Docker Gateway (DOCKER_GATEWAY_GUIDE.md)
│
├── docs/                 # 📚 Toàn bộ tài liệu kiến trúc hệ thống và sổ tay vận hành A-Z
├── package.json          # ⚙️ Script tiện ích điều phối chạy test/dev từ thư mục gốc
└── AGENTS.md             # 🤖 Quy chuẩn AI Agent & Quality Verification Gates
```

---

## 🔒 Quy Chuẩn Quản Lý Git & AI Agent (Workspace Rules)

1. **Quy Tắc Bất Khả Xâm Phạm Cho AI Agent (Cấm Tự Ý Sửa Core / Base):**
   - Mọi AI Agent **TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ Ý SỬA ĐỔI, XÓA BỎ HOẶC REFACTOR** mã nguồn Base hoặc các Component Core (`src/components/common/*`) khi chưa được người dùng cho phép rõ ràng.
   - Nếu phát hiện vấn đề cần cải tiến ở tầng Core/Base, Agent **BẮT BUỘC PHẢI HỎI Ý KIẾN VÀ ĐƯỢC NGƯỜI DÙNG PHÊ DUYỆT RÕ RÀNG TRƯỚC**.
2. **Mobile App (`app/`):**
   - Giữ nguyên 100% kho Git gốc `Tunhoclaptrinh/App-CrossPlatform.git` trên nhánh `feat/evesense`.
   - Toàn bộ mã nguồn Mobile App nguyên vẹn, không dính bất kỳ file server hay Docker nào.
   - Khi bạn `cd app && git push origin feat/evesense`, chỉ có ứng dụng di động được đẩy lên GitHub.
3. **Gateway & Docker Deploy (`server/`):**
   - Quản lý toàn bộ phần mới (NestJS Gateway + Docker Deploy + n8n) trong 1 kho Git riêng (`server/.git`).
   - Sẵn sàng push lên repo backend riêng trên GitHub/GitLab khi cần.

---

## ⚡ Lệnh Điều Phối Nhanh (Quick Start)

### 1. Dành cho Mobile App
```bash
# Di chuyển vào thư mục Mobile App
cd app

# Khởi động Metro Bundler
pnpm start

# Cài đặt và chạy trên Android
pnpm android

# Chạy kiểm định chất lượng Mobile App (98 tests PASS)
pnpm test
pnpm run lint
npx tsc --noEmit
```

### 2. Dành cho Gateway Server & Docker (Self-Host)
```bash
# Khởi chạy cụm Gateway + n8n tự host qua Docker
cd server/deploy && docker compose up -d

# Xem tài liệu API Swagger: http://localhost:3000/api/docs
# Xem Web Admin Dashboard: http://localhost:3000/dashboard
# Chạy kiểm thử Gateway: cd server && npm test
```

### 3. Điều phối từ Thư mục Gốc Workspace
```bash
# Chạy kiểm thử cả Mobile App và Gateway
npm test

# Chạy kiểm tra linting
npm run lint
```

---

## 📚 Tài Liệu Hướng Dẫn & Đặc Tả Chuẩn Chỉ (Comprehensive Docs)

Toàn bộ hệ thống tài liệu chuyên sâu được lưu trữ tại thư mục `docs/`:
1. 📘 **[Sổ Tay Vận Hành & Hướng Dẫn Triển Khai A-Z](docs/HUONG_DAN_CHAY_VA_TRIEN_KHAI_EVESENSE.md)**: Hướng dẫn cài đặt môi trường, chạy app máy ảo/thiết bị thật, cấu hình 6 kênh kết nối, chạy Docker Gateway, ghép nối mã mời `INV-XXXX`, đóng gói phát hành Google Play (AAB/APK) và App Store (Archive).
2. 🏛️ **[Hồ Sơ Kiến Trúc Hệ Thống & Đặc Tả Tính Năng](docs/MO_TA_KIEN_TRUC_VA_TINH_NANG_EVESENSE.md)**: Bản vẽ kiến trúc 3 tầng, luồng dữ liệu E2EE Envelope v1, phòng chống Anti-Replay, tuân thủ xuất khẩu mật mã Apple và Network Security Android.
3. 🐳 **[Hướng Dẫn Docker Gateway Cho Power User](docs/DOCKER_GATEWAY_GUIDE.md)**: Chi tiết thiết lập cụm NestJS + n8n tự host.
4. 📋 **[Quy Chuẩn Lập Trình & Bảo Trì](docs/CONVENTIONS.md)**: Bộ quy tắc code conventions, Zustand store, cấm inline styles.
5. 📜 **[Báo Cáo Phiên Bản EveSense](docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md)**: Lịch sử nâng cấp qua các mốc v1.0.0, v1.1.0 và v1.2.0.
6. 🎯 **[Kiến Trúc Điều Hướng Đa Phương Thức Master (Tri-Modal Router)](docs/eveSense/KIEN_TRUC_ROUTER_DA_PHUONG_THUC_MASTER.md)**: Đặc tả chi tiết 3 chế độ điều hướng tự động (Cloud AI, Edge Local, Hybrid Adaptive) loại bỏ hoàn toàn ma sát chọn thủ công.

---

## EveSense — React Native

`main` giữ React Native base dùng chung; phần sản phẩm EveSense phát triển trên `feat/evesense`. Giữ commit tính năng trên nhánh sản phẩm trước khi chuyển về base. Các cải tiến base có thể tái sử dụng cần được tách và kiểm tra riêng trước khi đưa về `main`.

EveSense mở thẳng vào bốn tab **Ghi nhận · Hoạt động · Mẫu · Cài đặt** (xem `docs/IA_REDESIGN_EVESENSE.md`); Cử chỉ & phím tắt và Nâng cao (chế độ xử lý, kết nối, AI trên máy, kho workflow, tiện ích) mở từ Cài đặt, dùng `AppScreenLayout`/`AppNavigationTabBar` được đồng bộ từ `main`. Thẻ, hàng danh sách, nhóm thông tin, phân cách và trạng thái rỗng tái sử dụng `AppCard`, `AppListItem`, `AppListGroup`, `AppDivider`, `EmptyState` của base. Thư viện có ba mẫu (hóa đơn, ghi nhớ đồ, lịch hẹn), thông tin input/đích/chi phí và màn hình cài/chỉnh tác vụ. Có thể tạo nhiều tác vụ từ cùng mẫu, đổi tên, ghim, sắp xếp trong từng nhóm, khôi phục mặc định và xóa cấu hình có xác nhận.

Cấu hình được lưu cục bộ qua `useAppStore` và AsyncStorage; chỉ rời màn hình lưu sau khi ghi thành công. Hỗ trợ migration từ store base v0, báo lỗi đọc/ghi, bảo vệ thay đổi chưa lưu và giao diện Việt/Anh, sáng/tối. Dữ liệu cấu hình không chứa ảnh, transcript hoặc credential.

**Hạ tầng Tự động hóa Toàn diện & Trạm Gateway Tự Lưu Trữ (Self-Hosted Gateway):**
EveSense v1.2.0 chính thức tích hợp trọn vẹn hạ tầng kết nối đa kênh: Make.com, n8n, Zapier, Webhook tùy biến và **EveSense Gateway Container** (Docker Compose, Node 22 + TypeScript). Hỗ trợ mã hóa đầu cuối (E2EE) qua thuật toán AES-256 + HMAC-SHA256 (`cryptoHelper`), phòng chống tấn công phát lại (Anti-Replay) và tự động chuyển tiếp an toàn sang n8n nội bộ. Chi tiết xem tại [DOCKER_GATEWAY_GUIDE.md](docs/DOCKER_GATEWAY_GUIDE.md).

Chạy app như hướng dẫn bên dưới; app vào ngay **Tác vụ** với giao diện **Smart Multimodal Viewport** (khung ngắm camera cảm biến, thanh chọn profile nhanh, nút trigger đa phương thức 1-chạm và **Multimodal Dialogue Sheet** tương tác 2 chiều). Thiết kế áp dụng triệt để bộ Base UI v2.0: nền kính cực quang `AppleMeshBackground`, thẻ `AppleGlassCard` kính mờ Liquid Glass, và thanh dock nổi `AppBottomNav` đối xứng chuẩn Apple Liquid Glass. Nút **Bộ UI của base** trong Cài đặt chỉ hiện ở development. Tài liệu: [hướng dẫn Docker Gateway](docs/DOCKER_GATEWAY_GUIDE.md), [báo cáo cập nhật v1.1.0](docs/CAP_NHAT_PHIEN_BAN_EVESENSE.md), [changelog](CHANGELOG.md), [kế hoạch triển khai](docs/eveSense/evesense_implementation_plan_v0_1.md), [phân tích self-host/doanh nghiệp](docs/eveSense/evesense_self_hosted_enterprise_analysis_v0_1.md).

**🎙️ Hệ Thống Tương Tác Cử Chỉ & Giọng Nói AI (Voice & Spatial Gestures):**
EveSense trang bị màn hình chuyên biệt **Cài đặt Cử chỉ & Giọng nói** (`GestureVoiceSettingsScreen`):
- **Sóng âm thời gian thực (Audio Waveform):** Chạy 60 FPS Native Driver (`scaleY`), phản hồi sinh động khi người dùng nói hoặc bấm thử micro.
- **3 Giọng đọc Neural AI:** *Eve Nữ (Apple Neural)*, *Eve Nam (Pro Studio)*, *Synth 2026 (Cyber Edge)*.
- **Tùy chọn kích hoạt giọng nói:** Từ khóa "Hey Eve", Tự động đọc TTS (Auto-TTS), và Hỏi đáp liên tục (Continuous Q&A).
- **Bộ Ma Trận Gán Cử Chỉ Thành Action Node (Sensor-to-Action Binding Matrix):** Người dùng có toàn quyền gán cử chỉ vật lý (Lắc máy, Chạm đúp khung ngắm, Nhấn giữ Micro Push-to-Talk) tới từng Action Node tự động hóa độc lập (Báo sự cố hiện trường Jira/Slack, Quét hóa đơn Google Sheets, Ghi nhớ đồ Notion, hoặc Trợ lý AI).
- **Bộ Điều Phối Ngữ Cảnh Cảm Biến (Multimodal Sensor Dispatcher):** Tự động thu thập dữ liệu chuyển động gia tốc, mức pin, vị trí GPS và nguồn kích hoạt (`triggerSource`) gửi kèm theo gói tin mã hóa E2EE tới Webhook/Gateway.
- **Hộp Thoại Xác Nhận Action Node Chuẩn Base UI (Action Node Dispatch Modal):** Trình bày dưới dạng Modal toàn diện với backdrop mờ tối phủ kín màn hình, header đóng `X`, sóng âm Siri-style, bảng trích xuất dữ liệu AI, thanh nhập liệu đa phương thức, và cụm nút hành động ghim đáy **căn đều sang 2 bên đối xứng** (50/50 split).
- **Banner màn Ghi nhận:** cảnh tiên và thỏ ngọc; việc cần xử lý (chưa có nơi nhận, bản chưa gửi được) hiện trước, rảnh 5 giây thì lần lượt hiện mẹo (lắc, chạm hai lần, giữ mic, giao diện). Cụm Ghi âm, Chụp, Lời nhắn gộp thành một thanh viên thuốc; tác vụ nhanh vuốt ngang cạnh link Gần đây.
- **Ba tab đồng bộ:** Hoạt động, Mẫu, Cài đặt dùng chung header pill, icon tròn một màu nhấn và banner cảnh nền; Cài đặt có mục Kết nối.
- **Widget Android:** Ghi âm, Chụp, Lời nhắn, Chi tiêu ngay từ màn hình chính. Thêm từ Cài đặt → “Widget màn hình chính”. Mọi nội dung vẫn là bản nháp chờ bạn duyệt.
- **Rảnh tay và khay nhanh:** giữ mic rồi vuốt lên để app nghe liên tục (tự tắt sau 30 giây im lặng; nói “gửi” chỉ mở màn xem lại, không tự gửi). Tay nắm ở mép phải màn Ghi nhận mở khay Chụp, Rảnh tay, Lời nhắn và tác vụ.
- **Giao diện của tôi:** người dùng tự chọn cảnh nền tiên cảnh (Đào nguyên, Ngọc bích, Đêm trăng hoặc tắt), thỏ ngọc, màu nhấn, bo góc (gồm kiểu viên thuốc), cỡ nút, kính mờ/phẳng, sáng/tối và các khối trên màn Ghi nhận. Mở từ nút bảng màu ở màn Ghi nhận hoặc trong Cài đặt.
- **Màn Hình Cài Đặt Đồng Bộ Toàn Diện Base UI (Base UI Synchronized Settings):** Tích hợp bộ chọn nhanh 6 màu điểm nhấn chủ đạo (`AccentPalettes`), chuyển đổi phong cách bề mặt (`🍏 Liquid Glass` vs `📱 Flat Chuẩn`), nút mở `ThemeStudioModal` trực tiếp trên header và thẻ banner, cùng hệ thống danh sách `AppListGroup` kết hợp `CupertinoIconTile` chuẩn squircle Apple hiển thị trạng thái New Architecture (Fabric & TurboModules).

Phần dưới mô tả các khả năng có sẵn của React Native base mà EveSense kế thừa.

> Bộ khung ứng dụng di động đa nền tảng (React Native 0.87+ New Architecture & TypeScript) chuẩn công nghiệp, sẵn sàng cho mọi thể loại đồ án và dự án thực tế: **App Local Offline**, **App Kết nối Server REST API**, hoặc **App Trợ lý AI**.

---

## 🚀 Điểm Nổi Bật (Key Features)

* **Architecture:** Cấu trúc phân lớp chuẩn công nghiệp (`src/`), hỗ trợ Path Aliases (`@/*`).
* **Modular Component Architecture:** Mọi component đều được chuẩn hóa theo cấu trúc tách biệt rõ ràng:
  * `[Component].tsx`: Logic render giao diện thuần túy.
  * `styles.ts`: Định nghĩa kiểu dáng qua `StyleSheet.create()`, tuyệt đối không dùng inline styles.
  * `types.ts`: Toàn bộ TypeScript interfaces & props tách biệt.
  * `constants.ts`: Các hằng số, giá trị mặc định của component (nếu có).
  * `index.ts`: Re-export sạch sẽ, hỗ trợ import tiện lợi.
* **Crash Resilience & Error Boundary:** Tích hợp sẵn `ErrorBoundary` chống văng app khi gặp lỗi JavaScript runtime. Hook `useDoubleBackExit` có sẵn cho luồng cần bảo vệ thoát; showcase hiện dùng Back thông thường để trở về hub EveSense.
* **Design System Toàn Cầu:** Bảng màu Semantic Palette (50–950), Thang Bo góc (`none` đến `pill`), Khoảng cách (`Spacing`), Kiểu chữ (`Typography`) và Đổ bóng Cross-platform (`Shadows`).
* **Bộ UI Components Chuẩn Hóa:**
  * `AppButton`: Nút bấm đa năng chuẩn Agency/Apple-tier: 7 biến thể (`primary`, `secondary`, `outline`, `tonal`, `danger`, `ghost`, `glass`), 3 kích thước (`sm`, `md`, `lg`), tích hợp icon SVG Lucide (tránh lỗi ô vuông `[ ]`), và tự động phản hồi rung xúc giác (Haptics).
  * `ConfirmDialog`: Hộp thoại xác nhận hành động theo Theme (Xác nhận xóa, Đăng xuất, Hủy thao tác).
  * `AppCheckbox`: Hộp tích chọn tùy chỉnh có hiệu ứng và nhãn.
  * `AppSwitch`: Nút gạt bật/tắt thiết lập (Ghi nhớ đăng nhập, Nhận thông báo).
  * `OfflineBanner`: Thanh thông báo ngoại tuyến tự động xuất hiện khi mất mạng kèm nút chạm để thử lại.
  * `AppSearchBar`: Thanh tìm kiếm thời gian thực, tích hợp sẵn debounce, nút xóa nhanh và nút bộ lọc.
  * `OptimizedList`: Danh sách hiệu năng cao tối ưu số node render, tích hợp sẵn EmptyState, Loading và Pull-to-refresh.
  * `ScreenWrapper`: SafeArea, Dark Mode, bàn phím và slot `header`/`footer` cố định ngoài nội dung cuộn; tránh bàn phím bằng padding trên iOS và height trên Android.
  * `AppHeader`: Thanh tiêu đề tùy biến (Title, Subtitle, Back, Action buttons).
  * `AppLogo`: Logo vector đa sắc thái Gradient.
  * `AppInput`: Ô nhập chuẩn kèm Icon, ẩn/hiện mật khẩu, báo lỗi đỏ.
  * `AppCard`: Thẻ đa biến thể (`elevated`, `outlined`, `flat`, `glass` Apple Liquid Glass chuẩn khúc xạ quang học, loại bỏ viền đen đục, elevation = 0 triệt tiêu quầng shadow dơ trên Android, layout phẳng trực tiếp đồng nhất màu 100% loại bỏ anti-pattern hộp lồng hộp, tích hợp viền trắng phản quang $0.80$, specular highlight và bán kính đồng tâm).
  * `AppBadge`: Huy hiệu trạng thái (`success`, `warning`, `error`, `info`, `neutral`).
  * `Skeleton` & `SkeletonCard`: Khung xương tải dữ liệu nhấp nháy 60 FPS Native Driver.
  * `EmptyState`: Màn hình thông báo danh sách trống thân thiện kèm nút hành động.
  * `LoadingOverlay`: Lớp phủ mờ xoay vòng khi đang xử lý giao dịch.
* **Chuẩn Hóa Icon Vector SVG 100% (`lucide-react-native`):**
  * Loại bỏ hoàn toàn icon font vector cũ (nguyên nhân gây ô vuông rỗng `[ ]` trên React Native New Architecture), thay thế bằng SVG render native mượt mà và sắc nét tuyệt đối.
* **Đồng Bộ Hóa Chế Độ Giao Diện Toàn Cầu (Synchronized Dark/Light Mode):**
  * 100% component đồng bộ qua `useThemeMode()`, đảm bảo khi chuyển đổi theme không bao giờ xảy ra tình trạng lệch màu hay chớp đen màn hình.
* **Hệ Thống API & Type Response Đầy Đủ:**
  * `apiClient`: Universal HTTP client hỗ trợ REST API và AI endpoints (`get`, `post`, `put`, `patch`, `delete`, `upload` multipart/form-data) cùng tệp mẫu cấu hình môi trường `.env.example`.
  * `ApiResponse<T>`, `ApiError`, `PaginatedResponse<T>`, `PaginationParams`, `RequestOptions`, `AiChatRequest`, `AiChatResponse`.
* **Thư Viện Validate & Schemas Chặt Chẽ:**
  * `zod`: Tích hợp schema xác thực form (`loginSchema`, `registerSchema`, `searchSchema`) đa ngôn ngữ kèm hàm `validateWithZod(schema, data, t?)` dịch thông báo lỗi trực tiếp theo ngôn ngữ đang chọn.
  * `validators`: Kiểm tra nhanh Email, Số điện thoại Việt Nam (03, 05, 07, 08, 09, +84), Độ mạnh mật khẩu, URL.
* **Cảm Biến Phản Hồi Rung (Haptics Vibration Feedback):**
  * `haptics`: Mô phỏng xúc giác chuẩn mực (`light`, `medium`, `heavy`, `success`, `error`, `cancel`) cho các tương tác bấm nút, gạt switch, chọn checkbox, mở dialog hoặc báo lỗi thao tác.
* **Xác Thực Sinh Trắc Học (Biometrics):**
  * `biometricService`: Nhận diện vân tay / Face ID an toàn, tương thích New Architecture kèm fallback xác thực trực quan.
* **Bảo Mật & Định Danh (Security & Crypto):**
  * `id`: Sinh UUID v4 (RFC4122), NanoID ngắn gọn, mã ShortCode OTP và Timestamp ID.
  * `cryptoHelper`: Băm SHA-256 và mã hóa/giải mã đối xứng an toàn cho thông tin nhạy cảm.
  * `secureStorage`: Lớp lưu trữ mã hóa tự động trên nền AsyncStorage.
* **Cử Chỉ Màn Hình & Chuyển Động Thông Minh (Smart Touch & Motion Gestures):**
  * `useSwipeGesture`: Nhận diện vuốt 4 hướng (Trái, Phải, Lên, Xuống) qua PanResponder.
  * `useDoubleTap`: Nhận diện chạm đúp dưới 300ms.
  * `useShakeDetection`: Nhận diện chuyển động lắc điện thoại qua cảm biến gia tốc, phản hồi rung mạnh (`haptics.heavy()`), cơ chế cooldown chống lặp và hàm `simulateShake()` cho máy ảo / test.
  * `haptics`: Phản hồi xúc giác rung chống crash an toàn tuyệt đối trên Android (bọc kiểm tra `android.permission.VIBRATE` qua `PermissionsAndroid.check`).
  * `GestureCard`: Thẻ tương tác phản hồi cử chỉ trực quan.
* **Cầu Nối Widget & In-App Webview:**
  * `widgetBridgeService`: Xuất snapshot dữ liệu app đồng bộ ra Android AppWidget / iOS WidgetKit.
  * `WidgetCard`: Component widget bảng điều khiển trong app.
  * `AppWebView`: Khung sườn trình duyệt web an toàn tích hợp.
* **Quản Lý & Xuất Nhập File Cục Bộ (Local File I/O & Native Sharing):**
  * `fileService`: Quản lý lưu trữ tệp văn bản và JSON chuẩn hóa bằng SQLite JSI, hỗ trợ đọc, ghi, liệt kê, xóa và chia sẻ/xuất file ra ngoài ứng dụng qua **Native OS Share Sheet** (`shareHelper`).
* **Quyền Thiết Bị (Device Permissions):**
  * `permissions`: Trợ thủ xin quyền thiết bị an toàn trên Android & iOS (Camera, Thư viện ảnh, Thông báo, Microphone, Vị trí).
* **Deep Linking Tích Hợp:**
  * `linking`: Cấu hình mở app từ liên kết URL (`reactnative://` hoặc `https://reactnativebase.app`).
* **Lộ Trình Mở Rộng Native (Expansion Roadmap):**
  * Hướng dẫn chi tiết cách gắn camera picker native, webview native, Android/iOS home screen widget tại `docs/EXPANSION_ROADMAP.md`.
* **⚡ Kiến Trúc Tối Ưu Hiệu Năng Cực Hạn (Extreme Performance Architecture):**
  * Hướng dẫn chi tiết tại [`docs/PERFORMANCE_OPTIMIZATION_GUIDE.md`](file:///g:/study_material/HK7/AppCrossplatform/ReactNative/docs/PERFORMANCE_OPTIMIZATION_GUIDE.md).
  * **Gradle & Android Native**: Cấp phát JVM 4GB Heap, đa tiến trình song song, Build Cache, R8 Bytecode Optimizer, thu nhỏ APK ~60%, strip sạch logs `android.util.Log` trong Release.
  * **Hermes & Metro**: Hermes AOT Bytecode Compilation + Metro Inline Requires (giảm 50% thời gian khởi động lạnh).
  * **React Runtime & GC Prevention**: 100% Component bọc `React.memo`, tách `createStyles` ra khỏi render scope, virtualized `OptimizedList`.
  * **GPU Motion 120 FPS**: 100% Animation chạy trên `useNativeDriver: true`, tích hợp chế độ `Reduce Motion` và `ComponentMotionInspector`.
* **Tối Ưu Hiệu Năng & Chống Spam Sự Kiện:**
  * `useNetworkStatus`: Giám sát trạng thái kết nối Internet và tự động kiểm tra lại khi mở app.
  * `useDebounce`: Hoãn cập nhật state cho đến khi dừng gõ.
  * `useThrottle`: Giới hạn tần suất xử lý giá trị (scroll offset).
  * `useThrottleCallback`: Chống người dùng spam click nhiều lần vào nút Thanh toán / Gửi đơn / Gọi API.
  * `removeVietnameseTones`: Chuẩn hóa tiếng Việt có dấu thành không dấu để tìm kiếm gõ không dấu vẫn ra chính xác.
  * `timeAgo`: Định dạng thời gian tương đối bằng tiếng Việt ("Vừa xong", "5 phút trước", "Hôm qua").
  * `formatFileSize`: Định dạng dung lượng tệp (B, KB, MB, GB).
* **Thông Báo Toàn Cục (In-App Toast):** `useToast()` trượt từ đỉnh màn hình bằng Spring Animation mượt mà.
* **Cơ Sở Dữ Liệu SQLite Siêu Tốc:** `@op-engineering/op-sqlite` chạy JSI C++ trực tiếp trên New Architecture.
* **Lưu Trữ Bền Vững:** `appStorage` trên nền `@react-native-async-storage/async-storage`.
* **Chuẩn Hóa Đa Ngôn Ngữ Song Ngữ (i18n):** `i18next` + `react-i18next` hỗ trợ chuyển đổi Tiếng Việt & Tiếng Anh tức thì, phân chia theo các namespaces rõ ràng (`common`, `validation`, `network`, `home`, `details`, `dialogs`, `splash`, `crypto`, `gestures`, `biometrics`, `widget`).
* **Phong Cách Thiết Kế Apple iOS 18 Cupertino & Liquid Glass:**
  * Thẻ kính mờ Liquid Glass (`GlassCard`) viền phản xạ ánh sáng (Specular Highlight) và hào quang tinh tế.
  * Bộ màu Apple System Colors (`AppleColors`) & Tokens Liquid Glass (`AppleGlassTokens`).
  * Cơ chế chuyển đổi giao diện mô-đun an toàn (`themeStyle: 'default' | 'apple-glass'`), không phá vỡ UI mặc định.
* **Kiến Trúc Kết Nối Thời Gian Thực Đa Nền Tảng (Universal Real-Time WebSocket):**
  * `socketService`: Tự động kết nối lại lũy thừa (Exponential Backoff), hàng đợi tin nhắn ngoại tuyến (Offline Queue), nhịp tim định kỳ (Heartbeat Ping/Pong 30s) và bộ lắng nghe sự kiện có định kiểu (Typed Pub/Sub).
  * Tài liệu so sánh chuyên sâu WebSocket vs. SSE vs. WebRTC tại `docs/REALTIME_GUIDE.md`.
* **Chuẩn Mã Hóa Tương Thích Server Backend (Server-Compatible AES-256):**
  * Định dạng payload tiêu chuẩn `AESP256:iv:salt:ciphertext:tag` hỗ trợ đầy đủ IV, Salt, Ciphertext và Auth Tag băm kiểm tra tính toàn vẹn.
  * Tương thích 100% với Node.js, Python, Java Spring Boot và Go. Hướng dẫn kèm mã nguồn backend hoàn chỉnh tại `docs/SERVER_ENCRYPTION_GUIDE.md`.
* **Quản Trị Phiên Bản & Cập Nhật:** `appUpdateService` so sánh phiên bản và nhắc nhở người dùng cập nhật qua Store.
* **🤖 Trợ Lý Ảo Gemini AI Copilot & Kho Blueprint Tự Động Hóa (Make.com):**
  * `MultimodalDialogueSheet`: Khung đàm thoại trợ lý ảo dạng Modal đặt chính giữa màn hình (`centered modal dialog`, bo 4 góc 24px), thanh header tinh gọn hợp nhất sóng âm thanh động (~46px), khu vực chat cuộn độc lập ưu tiên không gian chính ở giữa (triệt tiêu đè lấn thẻ gợi ý), thanh nhập liệu docked chìm nút gửi mini, nút hành động chính chữ trắng tinh khiết `#FFFFFF` nổi bật trên nền `theme.primary`, chân trang đối xứng 50/50 [Hủy / Xác nhận gửi đi].
  * Bộ lọc Ping tự động (Clean Ping Rule): Triệt tiêu hoàn toàn rác kiểm tra đường truyền, giữ bảng tính Google Sheets luôn sạch đẹp 100%.
  * Kho 4 Blueprint mẫu Make.com sẵn sàng import tại `deploy/make/workflows/`:
    1. `01_gemini_smart_expense_copilot.json` (Bóc tách hóa đơn + Gemini 1.5 Flash + Google Sheets)
    2. `02_gemini_vision_drive_catalog.json` (Đính kèm ảnh + Google Drive + Gemini Vision)
    3. `03_field_incident_gemini_copilot.json` (Lắc máy báo sự cố + Phân tích rủi ro + Gmail khẩn cấp)
    4. `04_conversational_ai_chat.json` (Hỏi đáp đàm thoại 2 chiều thông minh)

---

## 🛠 Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Cài đặt thư viện:
```bash
pnpm install
```

### 2. Chạy máy ảo Android:

### 2. Chạy máy ảo Android:

Bật máy ảo trong Android Studio, sau đó chạy lệnh tại thư mục dự án:

```bash
pnpm android
# Hoặc: npm run android
```

Lệnh tự bật Metro trong cùng terminal, chờ server sẵn sàng rồi build/cài/mở app. Giữ terminal này mở khi dùng bản debug; nhấn `Ctrl+C` để dừng. `android:fast` (x86_64) và `android:device` (arm64-v8a) cũng dùng luồng này. Metro đang chạy cho đúng dự án sẽ được dùng lại và tiếp tục do terminal ban đầu quản lý; log Metro vẫn ở terminal đó.

Truyền tùy chọn CLI như `npm run android -- --port 8082` để đổi cổng, hoặc `npm run android -- --no-packager` để tự quản lý Metro riêng (`pnpm start`).

Nếu app debug mở ra trắng và log báo `Cannot connect to Metro`, chạy lại `npm run android` hoặc tự bật `npm start`, kết nối lại cổng và mở lại app:

```bash
adb reverse tcp:8081 tcp:8081
adb shell am force-stop com.reactnative
adb shell am start -n com.reactnative/.MainActivity
```

Khi sửa giao diện/logic JS hoặc TS, lưu file để app cập nhật qua Fast Refresh. Đổi cấu hình native hoặc thêm thư viện native cần build lại. Trong Dev Menu của emulator (`Ctrl+M`), mục **Disable Fast Refresh** nghĩa là Fast Refresh đang bật. Nếu gặp **Unable to load script**, kiểm tra Metro ở cổng 8081 và kết nối emulator trước.

### 3. Kiểm định chất lượng code (Pre-flight Quality Check):
```bash
pnpm lint          # Kiểm tra ESLint (0 errors, 0 warnings)
npx tsc --noEmit   # Kiểm tra kiểu dữ liệu TypeScript (0 errors)
pnpm test          # Chạy toàn bộ Unit Tests Jest (100% pass)
```

---

## 📁 Cấu Trúc Thư Mục Chuẩn

```text
src/
├── assets/             # Hình ảnh, icons, fonts
├── components/         # Reusable atomic UI & Toast
│   ├── common/         # Mỗi component là 1 thư mục gồm: .tsx, styles.ts, types.ts, index.ts
│   │   ├── AppBadge/
│   │   ├── AppButton/
│   │   ├── AppCard/
│   │   ├── AppCheckbox/
│   │   ├── AppHeader/
│   │   ├── AppInput/
│   │   ├── AppLogo/
│   │   ├── AppSearchBar/
│   │   ├── AppSwitch/
│   │   ├── AppText/
│   │   ├── ConfirmDialog/
│   │   ├── EmptyState/
│   │   ├── ErrorBoundary/
│   │   ├── LoadingOverlay/
│   │   ├── OfflineBanner/
│   │   ├── OptimizedList/
│   │   ├── ScreenWrapper/
│   │   ├── Skeleton/
│   │   ├── WidgetCard/
│   │   ├── GestureCard/
│   │   ├── AppWebView/
│   │   └── GlassCard/          # Apple Liquid Glass Cupertino card
│   └── toast/          # In-App spring toast provider & hook
├── constants/          # Colors, appleTheme (AppleColors & GlassTokens), Spacing, Typography, Shadows
├── hooks/              # useAppStore (ThemeStyle), useGestures (Swipe & Shake), useDebounce...
├── i18n/               # vi.json, en.json, cấu hình i18next
├── navigation/         # React Navigation v7 Native Stack & deep linking
├── screens/            # EveSenseHome, TemplateLibrary, TemplateDetails, QuickTaskEditor, EveSenseSettings; showcase base chỉ development
├── services/           # ApiClient, realtime (WebSocket), SQLite, fileService, biometricService, storage
├── types/              # Định nghĩa types toàn cục (api.ts, models.ts, index.ts)
└── utils/              # id, crypto (AESP256), image, file, clipboard, browser, haptics, permissions, schemas
```

## Kiểm thử trên npm và pnpm

Cấu hình Jest hỗ trợ cả đường dẫn npm thông thường và `node_modules/.pnpm/`. Bộ kiểm thử Atomic Design dùng các glass organism hiện có: `GlassTile` và `AppleGlassCard` (thay cho `GlassCard` cũ). Chạy `npm test -- --runInBand` khi cần giới hạn worker.

## LayoutAnimation trên React Native 0.87

LayoutLab dùng LayoutAnimation trực tiếp trên New Architecture, không gọi API bật thử nghiệm cũ khi import. Điều này tránh cảnh báo development che vùng thao tác của ứng dụng.

## Bổ sung UI dùng chung

Base có `AppDateTimeInput` (native Android/iOS, đồng bộ theme), AppInput hỗ trợ nhập nhiều dòng và AppBottomNav hỗ trợ long press/giảm chuyển động/haptics. Sau khi cài dependency datetimepicker, build lại Android/iOS (iOS cần cập nhật Pods).

NavigationContainer cũng đồng bộ với màu/theme của ứng dụng, giữ nền trong suốt ở chế độ kính và không tạo theme mới khi dữ liệu nghiệp vụ thay đổi.

### Ô nhập dài, header căn trái và segmented control

AppInput nhiều dòng mặc định dùng bo góc card, kể cả preset pill; vẫn tôn trọng borderRadius truyền rõ ràng. AppHeader căn trái bỏ khoảng trống đầu nếu không có back/action. AppSegmentedControl cung cấp trạng thái chọn/vô hiệu hóa cho trợ năng và tôn trọng tùy chọn haptics toàn cục.


## Shared screen composition and product branches

Prefer the base UI before building product UI: AppScreenLayout/ScreenWrapper, AppHeader, AppNavigationTabBar/AppBottomNav, AppCard, AppListItem/AppListGroup, AppDivider, EmptyState and the existing form controls. Product screens own business data, translated labels and navigation destinations.

- AppScreenLayout composes ScreenWrapper + AppHeader, standard content spacing and a fixed footer. Conditional null/boolean footers reserve no space; Storybook demonstrates both variants. It owns the top safe area through AppHeader; set bottomInset=false when a tab bar handles the bottom inset. ScreenWrapper header/footer stay outside the scrolling body; keyboard avoidance uses padding on iOS and height on Android.
- AppNavigationTabBar connects AppBottomNav to React Navigation bottom-tabs v7. Item keys are route names; selection comes from navigator state, tabPress can be prevented, long press is emitted and the bar hides for the keyboard. Render it as a React element in a stable tabBar callback. Applications supply labels/icons and their own typed route lists.
- Use surface="solid" on AppScreenLayout, AppCard and AppListGroup for opaque semantic surfaces without resetting the saved glass theme or accent. The default surface="theme" preserves existing behavior. AppCard accepts token-based gap and forwards accessibility/test/disabled props. AppListItem preserves disabled button semantics and respects the global haptics preference.
- Storybook's shared layout preview uses a real independent tab navigator. Base component tests cover safe area composition, accessible disabled actions and navigation events.
- Develop generic improvements on main (or a dedicated base branch), update README/CONVENTIONS/SKILL/Storybook/tests, run lint + tsc + tests, then commit the base change. Merge main into product branches before using the new API. Keep branding, domain types/store data and product routes out of base commits. Synchronize shared changes through Git; do not maintain copied components in each app.


### Reusable swipe actions
`AppSwipeableRow` adds controlled swipe-left action trays with icon/label slots, spring motion, disabled states and hidden accessibility actions while closed. Storybook includes a translated archive/delete preview. It uses React Native PanResponder/Animated; no extra dependency. Destructive confirmation and persistence stay with the product. See `docs/CONVENTIONS.md`.

### EveSense Action Node Master Documentation
Comprehensive architecture analysis, sensor triggers, Make.com / n8n / Docker E2EE integration manual, and forward-looking product roadmap: [HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md](file:///home/tuant-ubuntu-hp/Projects/Study/App-CrossPlatform/docs/eveSense/HUONG_DAN_TOAN_DIEN_EVESENSE_ACTION_NODE.md).

### UI Precision & Apple-Grade Geometric Standards (2026-11-03)
- **Concentric Segment Controls:** Standardized on `variant="standard"` ($R_{\text{track}} = 12\text{px}$, $R_{\text{thumb}} = 10\text{px}$) inside 16px cards, eliminating awkward 9999px pill shapes.
- **Pure Vector Iconography:** Replaced all OS emojis with clean, flat Lucide SVG icons across segmented controls, presets, quick replies, and modal triggers.
- **Button Contrast & Layout Forwarding:** `AppButton` forwards layout/flex styles to its root animated container for seamless 50/50 flex splits; Cancel/Confirm dialog pairs follow strict primary/outline visual hierarchy.
- **Preset Brand Palettes:** Connection presets (Make, n8n, Gateway, Zapier) feature distinct brand pastel fills, hairline borders, and flat Lucide vector `<Plus />` icons.
- **Extension Hub & On-Device Processing (Store-Ready Architecture):** 6 built-in extensions with standalone (offline local parser <30ms) and self-hosted container support, offline resilient queue (`offlineQueue`), category filtering chips, and Make.com ping isolation router.


### Reviewed Android build dependencies (2026-11-02)

Declare the Babel export-namespace plugin and RN-matched hermes-compiler directly for pnpm release bundles; cap Android bundle workers at two. Align root Kotlin2.2.10 with the resolved Gradle Kotlin/KSP toolchain. Keep main's existing scripts/android.js launcher and navigation versions: these fixes do not require downgrading dependencies or replacing the runner. Native dependencies require rebuilding the app.


### Reviewed shared UI surfaces (2026-11-02)

Keep appearance in the existing store and Theme Studio. The floating-pill header uses a real pill radius by default; explicit radius/variant overrides and stored preferences still win. Floating/frosted docks and the pill header use card-colored F5 surfaces and stronger borders; labels remain fully opaque. Selected nav fill/border is clearer without replacing the mesh background.

Use `readableAccentColor` for small accent labels on tonal surfaces: retain primary when it meets4.5:1, otherwise try primaryDark and finally black/white. Filled buttons use `readableOnColor`, preserving explicit caller colors; minimum button target is44dp. Light info text uses cyan700. These checks cover known opaque palette pairs, not arbitrary translucent/custom surfaces or full-app accessibility conformance.

Glass card highlights must follow the same radius as the card, with pointerEvents="none" so the decorative layer never captures touches. OfflineBanner placement="inline" reserves layout space for navigation shells; existing floating placement remains the default. Preserve main's AppCard surface/gap/disabled/accessibility API, ScreenWrapper slots, AppScreenLayout, AppNavigationTabBar and AppSwipeableRow when backporting; do not replace these with older study-branch files.

Validation messages (AppInput/AppSelect/AppDateTimeInput) and destructive list labels use errorText rather than fill-red; selected AppSelect/outline segments use readableAccentColor. Keep caller overrides available.
## Tri-Modal router (03/11/2026)

Đã bổ sung Auto Detect, ba chế độ Hybrid / Cloud / Edge, hộp thoại xác nhận dùng draft/ảnh thực, lịch sử cục bộ và blueprint Make số 05. Tiến độ, hợp đồng payload, kiểm thử và giới hạn camera/STT/native được ghi tại [nhật ký router](docs/eveSense/TRI_MODAL_IMPLEMENTATION.md). Blueprint là mẫu cần cấu hình và kiểm thử trên Make trước khi chạy thật.

Xác minh router ngày 03/11/2026: lint 0 lỗi/cảnh báo, TypeScript 0 lỗi, Jest 15 suites / 134 tests PASS. Chi tiết và giới hạn kiểm tra thiết bị/Make trong nhật ký router.

## Khởi chạy local bằng một lệnh (03/11/2026)

Trong workspace chứa `app/` và `server/`, chạy `npm run dev` để mở Android + Metro + Gateway Node; `npm run dev:app` chạy riêng app, `npm run dev:server` chạy riêng Gateway, `npm run dev:docker` thêm stack Docker/n8n. Xem [hướng dẫn chạy đơn/chạy tất](docs/LOCAL_DEVELOPMENT.md) cho cấu hình `.env.local`, AVD, ports và dừng an toàn. Không cần thay đổi `app/package.json` hay cài dependency toàn cục.

### Rà giao diện thực tế trên Android (03/11/2026)

Đã truy cập emulator và build/cài app thành công. Sửa cục bộ modal dùng nền đặc theo sáng/tối khi theme glass, trạng thái disabled của nút thêm ghi chú, tint vùng ngắm, căn mô tả kết nối và tự cuộn chip nhận diện vào vùng nhìn thấy. Không sửa Core/Base. Chi tiết ảnh và kết quả kiểm tra tại `docs/eveSense/UI_REVIEW_2026-11-03.md` (tính từ root mobile repo). Kiểm chứng cuối lượt được cập nhật tại tài liệu đó.

Kết quả rà UI cuối lượt: Android emulator build/install và kiểm tra ảnh thực thành công; Light/Dark, modal có bàn phím, rộng 360dp và chữ 130%. Lint/TypeScript sạch, Jest 15 suites / 134 tests PASS. Đã khôi phục density 272, system font scale 0.85 và app Light Mode. Bằng chứng và phạm vi chưa kiểm tra trong `docs/eveSense/UI_REVIEW_2026-11-03.md`.

### Modal chat rộng hơn theo Telegram/Copilot (03/11/2026)

Giữ nút bo tròn có viền; modal gần toàn màn hình theo safe area, chat cuộn độc lập, header/ngữ cảnh gọn và composer đủ chiều ngang với hàng công cụ dưới. Hướng dẫn dài mở qua Chi tiết; phản hồi dài thuộc body chat. Chỉ sửa component tính năng. Tiến độ, nguồn tham khảo và xác minh tại `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` (tính từ root mobile repo).

Modal chat mới đã kiểm tra bằng ảnh emulator Light/Dark, 360dp/chữ 130% với bàn phím: giữ viền nút pill/circle, composer đủ chiều ngang, phản hồi và Chi tiết cuộn trong body. Lint/TypeScript sạch, Jest 15 suites / 136 tests PASS. Hai test mới giữ draft qua Chi tiết và giữ text/ảnh đến xác nhận. Xem `docs/eveSense/CHAT_MODAL_REDESIGN_2026-11-03.md` để biết nguồn tham khảo và giới hạn.

### Khôi phục cấu hình local (03/11/2026)

Đã khôi phục kết nối Make cũ và font/control/header nhỏ nhất trên AVD hiện tại; kiểm tra đóng/mở app vẫn giữ cấu hình. Chưa xác định được nguyên nhân mất dữ liệu trước đó. Cấu hình này thuộc dữ liệu Android, không thuộc Git hoặc `.env.local`; không reset/uninstall khi sửa lỗi build. Xem [bằng chứng và quy trình khôi phục](docs/eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md). Không đưa URL/khóa vào repo.

### Checkpoint chuẩn bị commit — 03/11/2026

Mẫu kết nối Make dùng URL nền, không chứa hook cá nhân; nhập hook của bạn trong Settings. Bản tham chiếu riêng ở `.env.local` của workspace không tự đồng bộ sang app và không thuộc commit. Gates hiện tại: 15 suites / 136 tests; tài liệu trong `docs/eveSense/LOCAL_DATA_RECOVERY_2026-11-03.md` phân biệt ping, gửi tác vụ HTTP 200 và nghiệp vụ Cloud chưa được xác minh.

### Backup cấu hình và nhật ký gửi

Settings có xuất JSON qua Share sheet và khôi phục bản sao sau preview/xác nhận. Home có lịch sử theo eventId, phân biệt HTTP đã nhận với phản hồi xử lý xong. Bản sao có credentials chưa mã hóa, chỉ lưu ở nơi riêng; không bao gồm toàn bộ dữ liệu app. Xem [hành vi, quyền Core đã duyệt và giới hạn](docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md).

Các mẫu Make 01–04 đã bổ sung eventId trong phản hồi. App vẫn hiển thị câu trả lời AI từ scenario cũ, đồng thời ghi rõ chưa xác nhận xử lý khi thiếu mã đối chiếu; cần cập nhật module Response của scenario thực để nhận trạng thái hoàn tất.

Xác minh cuối lượt backup/delivery: app lint/TypeScript sạch, 17 suites / 165 tests PASS; Share sheet và restore snapshot qua UI Android đã kiểm tra, mở lại app giữ cấu hình/kích thước. Server test và blueprint validation PASS; không gửi Make thật. Bằng chứng và giới hạn trong `docs/eveSense/BACKUP_AND_DELIVERY_2026-11-03.md` (từ root mobile repo).

### Trạng thái chức năng thiết bị sau audit thực tế

**Tại audit 03/11, trước bản native 04/11:** ghi âm/STT, camera và picker chưa tích hợp. Khi đó mic focus bàn phím; kẹp giấy nhập JPEG/PNG data URI; lab giọng nói là mô phỏng. Đã sửa thông báo giả nhận diện và chặn ảnh chưa decode/ảnh hỏng trước gửi. [Bảng kiểm thử chức năng trên emulator](docs/eveSense/FUNCTIONAL_AUDIT_2026-11-03.md) phân biệt luồng thật, mô phỏng và phần chưa triển khai. Gates mới:17 suites/167 tests; không dùng kết quả Jest để khẳng định hardware đã hoạt động.


## Native capture — 04/11/2026

Sáu dependency và quyền native đã được người dùng duyệt. Android đã build/cài và kiểm tra camera chụp ảnh thật, photo picker, PDF/TXT/M4A, ghi âm/dừng/nghe lại. Nút micro ghi M4A/AAC tối đa 60 giây; nút sóng âm chuyển lời nói thành chữ qua recognizer hệ điều hành. Edge chỉ chấp nhận model ngoại tuyến đã cài, không tự tải hoặc fallback mạng. iOS chưa được build/runtime trên Linux.

Tối đa 3 tệp, 2 MiB/tệp; provider không báo kích thước cần tải tệp về máy trước. JSON gửi webhook tối đa 5 MiB theo byte UTF-8, không gửi URI/cache path. Payload offline trên 16 KiB được lưu trong Documents riêng, index AsyncStorage bị giới hạn 1 MiB để tránh tràn SQLite CursorWindow. Hàng đợi vẫn là plaintext; mục lỗi mạng/408/429/5xx được tự gửi lại theo backoff khi app mở (cùng `event_id`, không trùng). `recordingSession.ts` và hook cục bộ quản lý quyền/start/stop/background, dọn đúng file app sở hữu và tránh callback của bản nháp cũ can thiệp bản mới. Nút hoàn tất/đóng biên nhận đóng dialog mà không gửi lại tác vụ.

Kết quả byte, giới hạn STT/host microphone và ảnh UI: [báo cáo native](docs/eveSense/NATIVE_MEDIA_VERIFICATION_2026-11-04.md) (đường dẫn tính từ root mobile repo). Ba gates cuối: lint/TypeScript sạch, 21 suites / 203 tests pass. Không thay common/navigation/store; toàn bộ cấu hình cá nhân được đối chiếu giống bản trước khi cài APK.

Launcher workspace dev mặc định thêm `--active-arch-only` để build đúng kiến trúc thiết bị đang kết nối, giảm tải khi thử native. Giữ nguyên lựa chọn `reactNativeArchitectures` rõ ràng hoặc APK `--binary-path`; không đổi cấu hình ABI/release của mobile repo. Script workspace là cấu hình local ngoài hai Git repo; hướng dẫn trong `docs/LOCAL_DEVELOPMENT.md`.


## Rà giao diện Cử chỉ — 04/11/2026

Đối chiếu Home, hộp thoại native và màn Cử chỉ trên emulator với cấu hình cỡ chữ nhỏ hiện có. Chỉnh cục bộ GestureVoiceSettings: chip tác vụ/độ nhạy có vùng chạm tối thiểu44dp, nhãn/trạng thái có thể xuống dòng, thẻ giọng có khoảng cách cho badge. Dùng Typography/Colors/ControlSize từ tokens, đưa toàn bộ motion/tone style vào styles.ts qua StyleSheet.create; không sửa common/store/navigation/native/dependencies. Giữ đủ nút mô phỏng, các lựa chọn giọng và ánh xạ cử chỉ.

Mô tả mới phân biệt ghi âm thật ở Tác vụ với mô phỏng tại màn Cử chỉ, không nói buông micro sẽ gửi ngay. Tiêu đề giọng nêu rõ chưa phát âm thanh; wakeword/TTS/accelerometer vẫn cần tích hợp như báo cáo native. Bằng chứng/QA mới nằm trong docs/eveSense/UI_POLISH_2026-11-04.md.


## Workspace Git và onboarding team — 04/11/2026

Mobile vẫn là repo độc lập trên `feat/evesense`; repo workspace cha ghim `app/` và `server/` bằng Git submodules. Khi có workspace, đọc `docs/TEAM_SETUP.md` tại workspace root và chạy `npm run setup`, sau đó `npm run dev` tại root. Nếu chỉ clone mobile, dùng hướng dẫn mobile hiện có. Commit/push repo con trước rồi mới cập nhật con trỏ repo cha; không commit trong detached HEAD. Credentials và dữ liệu app/AVD không được chuyển bằng Git.

Workspace và Gateway đã có remote GitHub: [EveSense-Workspace](https://github.com/Tunhoclaptrinh/EveSense-Workspace), [EveSense-Gateway](https://github.com/Tunhoclaptrinh/EveSense-Gateway). Hướng dẫn clone/setup cho team: [TEAM_SETUP.md](https://github.com/Tunhoclaptrinh/EveSense-Workspace/blob/main/docs/TEAM_SETUP.md). Git dùng SSH; không cần gh auth login để push khi SSH key đã hoạt động.

## Hồ sơ dự án EveSense

[docs/eveSense/ho-so-du-an/](docs/eveSense/ho-so-du-an/README.md) là điểm vào chính
cho tài liệu, báo cáo, biểu đồ và tài nguyên của app. Có bộ Use Case / ERD / BPMN
chỉnh sửa được, PNG/SVG/PDF, gallery và form BA; mở được khi chỉ clone mobile.
Hồ sơ BA hiện là snapshot draft 04/11, chưa owner duyệt hoặc UAT. Mã nguồn skill
và môi trường phát triển vẫn ở xưởng riêng.

Đợt [nghiệp vụ chi tiết](docs/eveSense/ho-so-du-an/bieu-do/2026-11-04-chi-tiet/README.md)
thêm 5 BPMN view và ảnh thật; có 34 probe filter offline, findings, đề xuất cho 8
câu hỏi và ma trận UAT 18 dòng. App lint/TypeScript và 203 tests pass; tests có mocks
không thay UAT thiết bị/đích Make. Source app và blueprint không sửa ở đợt tài liệu này.


## Kho workflow mở rộng — 05/11/2026

Thư viện → Workflow nay đọc7 manifest phiên bản từ snapshot offline hoặc Gateway
khi bấm; tìm không dấu/lọc provider, setup, inputs/outputs và OS Share sheet đường
dẫn blueprint/guide. Cloud ghi setup_required; metadata không tự thực thi/cài scenario.
Gateway có catalog/manifest/blueprint SHA256 và plan metadata not_executed. Không gửi
credentials hoặc payload khi đọc danh mục. Runtime LLM native/dependencies **chưa
được người dùng cho phép**, không cài llama.rn hoặc tải weights; parser giữ nguyên.
Logic artifact pin/consent/guard/hash/cancel đã có11 tests mock, chưa nối UI/native.

[Báo cáo và ảnh Android](docs/eveSense/ho-so-du-an/bao-cao/workflow-catalog-2026-11-05/README.md),
[hành vi/việc tiếp theo](docs/eveSense/ho-so-du-an/tai-lieu/workflow-catalog-2026-11-05/README.md). Android đã thử HTTP local/Share/setup/filter và
lỗi giữ danh mục; xóa QA, dừng server, hash toàn bộ2key/value storage khớp baseline.
Không gọi Make/Gemini/Google thật, không đổi Core/common/store/native/dependencies.

Kiểm định đợt catalog: lint0warnings/tsc0; app29suites/301tests; workspace17tests; Gateway13tests; blueprint06 thêm8tests đều pass. Commit local, không push master.


## Native runtime đã được duyệt — 05/11/2026

Người dùng đã đổi lựa chọn trước và cho phép đúng proposal llama.rn0.13.0-rc.9,
pnpm-lock, autolink/build native. Đã pin package, thêm keep rule ProGuard và probe
JSI thật trong mục AI trên thiết bị; không sửa common/navigation/store/RN/quyền
mic/camera. Runtime linked không đồng nghĩa model đã cài hoặc máy đủ tài nguyên.
Không tự tải weights; chưa bật download UI/inference, canInstall vẫn false.

[Phạm vi, pnpm và việc tiếp](docs/eveSense/ho-so-du-an/tai-lieu/native-runtime-2026-11-05/README.md) · [Build/Android và giới hạn](docs/eveSense/ho-so-du-an/bao-cao/native-runtime-2026-11-05/README.md).
Các mục deferred ở đợt catalog là lịch sử trước khi người dùng đổi quyết định.

Xác minh sau duyệt: Android x86_64 build/install/JSI thật pass; lint0warnings/tsc0;30suites/309tests;workspace17tests. Hash toàn bộ2key/value giữ nguyên. Chưa tải/chạy model, iOS/release/thiết bị thật chưa xác minh.


## Hoạt động gần đây gọn và đồng bộ —05/11/2026

Panel Home nay gom theo ngày, nơi nhận/giờ chung dòng, tìm kiếm mở từ header và
chạm tên lượt để mở chi tiết. Giữ đủ5filter, xem thêm/thu gọn, HTTP/mã sự kiện và
phân biệt accepted/completed; bỏ lọc đưa All trở lại vùng nhìn thấy. Lỗi refresh
vẫn hiện dữ liệu cũ. Header thích ứng chữ lớn, không sửa Core/store/native/deps.

[Báo cáo, ảnh trước/sau và gallery](docs/eveSense/ho-so-du-an/bao-cao/ui-activity-refinement-2026-11-05/README.md). Lint0warnings/tsc0,30suites/313tests;
workspace17tests pass. Android Light/Dark/360dp/font1.3 và keyboard đã rà; trả đúng
Light/VI/small/control sm/header sm/272/0.85, hash toàn bộ2key/value giữ nguyên.
Không gọi Make, không ghi fixture vào thiết bị; commit local, không push master.


## Kho hội thoại & minh chứng dễ dùng hơn — 05/11/2026

Home có tìm kiếm metadata không dấu, xem/đóng hồ sơ, phân trang hội thoại và
preview ảnh/TXT. Dung lượng dễ đọc, lỗi đúng từng thao tác; xóa có xác nhận.
Trạng thái Drive chưa xác nhận được phân biệt rõ; không tự gửi hoặc đồng bộ lại.
Ô tìm kiếm tự cuộn trên bàn phím bằng scroll ref hiện có và đo vị trí viewport.
Không sửa Core/store/native/dependencies. Lint0warnings/tsc0;31suites/324tests;
workspace17tests pass. [Báo cáo và ảnh Android](docs/eveSense/ho-so-du-an/bao-cao/ui-archive-refinement-2026-11-05/README.md).

## Kiểu bề mặt Phẳng (đợt 1 refactor giao diện — 10/12/2026)

Cài đặt → Hiển thị → Kiểu bề mặt → **Phẳng**: nền một màu, thanh tiêu đề và thanh tab đặc, gần như không đổ bóng. **Kính mờ** vẫn giữ giao diện cũ và hiện vẫn là mặc định. Chi tiết kỹ thuật: `docs/CONVENTIONS.md`.

- Solid `danger` and `success` buttons (`AppButton`) use rose-600 / emerald-700 so their label is white at AA contrast (approved Core change, 2026-12-10).

- Dates in the chat and the queue follow the app language (`vi-VN` / `en-US`), never the device default. A send that was timed or held for Wi-Fi and not yet attempted (`plannedSend`) reads as waiting: it is not a retry and does not count as unsent.

- Draft card extras: up to six named fields (`payload.data.fields.custom`), often-used amounts and category chips in the amount panel, and a split-reminder offer after an expense is sent. Location asks every enabled provider and says it is working while it waits.

## Sub-screens (2026-12-10)

Template details, Advanced, task editor, voice/gesture and security screens share one layout: `AppScreenLayout` with the default floating pill header, `SectionLabel` + grouped rows, primary actions in the footer dock. `EveSenseShared/Disclosure` collapses large technical blocks (on-device AI, workflow catalog, native icon notes) behind a single row; `RoutingModePicker` is a row of pill radios.

## Liquid surface style (2026-12-10)

`themeStyle` is `'liquid' | 'apple-glass' | 'default'`; Liquid is the default. Use `isGlassStyle()` / `isGlassTheme` for "any glass" checks and `isLiquid` for Liquid-only finishing. The material lives in `constants/liquid.ts` (`liquidSurface`, `LIQUID_CARD_RADIUS = 26`): an inner bright rim plus a wide accent-tinted `boxShadow`, never `elevation`. It is applied by `AppCard`, `AppListGroup`, the pill `AppHeader`, `AppBottomNav` and the `AppScreenLayout` footer, which becomes a floating dock. Fresh installs also default to the pill radius preset; stored `'apple-glass'` from before this change is moved to Liquid once (`surfaceRevision`).

`AppScreenLayout` keeps `Spacing.md` under the pill header, so content never touches it at rest or while scrolling.

Scrollable screens fade their top edge (`fadingEdgeLength` in `ScreenWrapper`, Android only) so content dissolves under the header.

The header pill floats over scrolling content by default (`headerFloating` in the store, "Thanh tiêu đề: Nổi / Cố định" in Settings); the fixed option keeps it above the content with a short 18 dp top fade.

Connection cards (`ConnectionManager`) follow the sub-screen style: `SectionLabel` heading, `SoftIcon` row with name and URL, pill badges, tonal actions.

Home quick-task rail (10/12/2026): the add button is the last item of the horizontal rail, "Gần đây" is a pill matching the task chips, and the rail uses `fadingEdgeLength` equal to its content padding so nothing is dimmed at rest. Local to `screens/EveSenseHome`.

Template library (10/12/2026): solid selected chip (local style on `AppChip`), compact tiles with the handler badge on the icon row, tighter section gap. `SceneBanner` draws a left-to-right veil behind its copy for contrast (affects every screen that uses it).

Practical templates (10/12/2026): 22 AI-backed templates are generated by `scripts/gen_templates.py` (workspace root) into `constants/practicalTemplates.ts`, `TemplateLibrary/practicalIcons.ts`, the locale files, the Gateway workflow catalogue and `server/deploy/n8n/workflows/`. Edit the table there, never the outputs, then run `pnpm run workflows:sync`. Setup: `server/deploy/n8n/AI_TEMPLATES.md`.

Template thumbnails and flow (10/12/2026): `TemplateThumb` draws input → template → handler from the category colour; `TemplateDetails` shows `TemplateFlow`, whose texts (`fields`, `check`, `rule`) are written by `scripts/gen_templates.py` from the same table that builds the n8n workflows.

AI results (11/12/2026): the generated workflows answer with `aiReply` (labelled lines of the extracted data); the capture sheet shows and reads it. The Gateway forwards `status`, `eventId`, `aiReply` and `suggestions`. Time limits: AI step 25 s, Gateway forward 28 s, app 30 s per capture (the ping keeps the 10 s of FR-TXN-09).

Activity tabs (10/12/2026): `segmentColors` in `screens/Activity/styles.ts` restyles `AppSegmentedControl` through its props (soft accent tint thumb, white track); the shared component is unchanged.

History filters (10/12/2026): the selected filter in `DispatchHistoryPanel` is a soft accent tint, matching the Activity tabs.

History rows (10/12/2026): each record in `DispatchHistoryPanel` is a tinted tile, "show more" (a text button with a chevron) and the about icon share one footer row.

Screen rhythm (10/12/2026): every screen spreads `screenRhythm` (`screens/EveSenseShared`) into its content style so content lines up with the header edges. Activity search lives in the header; `DispatchHistoryPanel` takes `query`/`onClearQuery` and hides its own box then.

Floating header gap (10/12/2026): `FLOATING_HEADER_GAP` in `ScreenWrapper/styles.ts` is 12 (was 8), approved by the user; it applies to every screen with a floating header.

`AppHeader` `shadowLevel` (10/12/2026, approved): `'flat' | 'soft' | 'strong'` for the floating pill, default `'soft'`; screens pass it through `header={{ shadowLevel: 'strong' }}`.

Settings search (10/12/2026): the header search filters rows and connections, accent-insensitive (`screens/EveSenseSettings/settingsSearch.ts`). A new row needs its own entry in the `show` map.

Settings connections (10/12/2026): `ConnectionOverview` draws each destination as a card (platform monogram, name, platform and host only, test state) with a dashed add button; list groups on Settings drop their own bottom margin so the screen gap is even.

Choice bars (11/12/2026): screens spread `useSegmentedLook()` (`screens/EveSenseShared/segmented.ts`) onto `AppSegmentedControl` so every bar matches.

Settings (11/12/2026): theme, accent, surface and header live only in the "My look" sheet; Settings keeps the entries to it and to detailed customisation, plus language.

Advanced settings (11/12/2026): connection cards share `ProviderMark` and show the webhook host only; one add button; built-in modules sit behind a disclosure.

Appearance (11/12/2026): "My look" is its own screen (`screens/AppearanceSettings`, route `AppearanceSettings`, link `settings/appearance`), replacing the sheet. A banner photo is copied into app storage (`homeAppearance.bannerUri`, drawn by `HomeBackdrop`); it is not part of configuration backups.

Advanced (11/12/2026): header search filters routing, connections and tools; "test" on a connection card is a text link; AI, workflows and modules share one section.

Expanded blocks on Advanced (11/12/2026): no second heading under a disclosure row, secondary actions are text links, no box inside a box.

Task editor (11/12/2026): AI templates preselect an n8n or Gateway connection and warn when none is chosen (`QuickTaskEditor/aiDestination.ts`); webhook addresses show the host only. The app is named "EveSense" on both platforms.

Default destination by template (12/12/2026): a webhook pasted in the task editor becomes an n8n or Make connection by the template's `templateProviders` (one kind: that kind; both or unknown: a `make.com` host means Make, otherwise the editor asks "Make / n8n"); see `QuickTaskEditor/destinationByTemplate.ts`. On Home, a selected task with no own destination only binds to a connection of a kind its template ships for, never the first Make connection.

In-use tasks and connection usage (25/12/2026): the Templates tab gets a first "Đang dùng (n)" chip in its category rail once a task is saved, and opens on it; it shows `TemplateLibrary/components/InUseTasks` (narrowed by the library search) in place of the template grid, one card per saved task built on the same surface and `TemplateThumb` as its template's tile, ending with a "Thêm từ mẫu" tile that opens All; template tiles made into tasks carry an "Đang dùng (n)" pill that opens the chip; each card shows its template (the "Dùng khi nào" text stays in the editor), the connection it sends to (provider and host only, never the webhook path) and that connection's health from `connectionHealth` as an `AppBadge` on the picture. Cards are built from base components (`AppCard` glass, `AppBadge`, `AppListItem`, `AppButton`): tapping the card edits the task, and Test sits on the destination row. `services/evesense/taskUsage.ts` (`tasksUsing`, `taskDestination`, `taskUsages`) is the shared source; Settings connection cards use it to show "Dùng cho" chips or a "Chưa dùng" pill. A capture with no picked task never falls back to a connection bound to a saved task (that connection expects the task's data), and a new AI task preselects only a Gateway, never a single-workflow n8n webhook (`aiDestination.ts`). Photo templates block Send until a photo is attached, unless their `PRACTICAL_TEMPLATE_INFO` entry sets `textInstead: true` (currently only `split_bill`): then a typed note or filled fields count too, because the Make split-bill scenario reads only `note`. While the workflow asks back, a typed reply is checked by the router twice in parallel: with the question as context and the current task as `selectedTaskId` plus `offerSwitch: true`, and on its own with no task named (amid the conversation the rewrite folds the earlier note into it, and with a task named the model keeps it), where a pick of another task at confidence 0.8 or more also counts: content that clearly belongs to another task comes back as an offer to switch (the validator keeps it instead of forcing the selected task), so the reply starts a new capture there instead of being sent as the answer. Without `offerSwitch` a selected task is still always kept. Prompts in Vietnamese (26/12/2026): the router prompt (`ROUTER_PROMPT_VERSION` 2026-12-26.1) and the rewrite prompt (`REWRITE_PROMPT_VERSION` 2026-12-26.1) are written in Vietnamese, and so is the on-device router prompt in `src/services/ai/onDevice/preprocess.ts`; JSON keys, action names ("route", "ask", "chat", "none") and input labels (`capture.text`, `conversation`…) stay in English because the model must return or read them exactly. Editing either prompt still means bumping its version and its pinned hash.

Task editor preview (11/12/2026): a quiet card with the task button and one hint under a section heading; the destination appears only in its own field.

Launcher icon (11/12/2026): the moon-rabbit mascot head on a rose gradient, as an Android adaptive icon (`drawable/ic_launcher_{foreground,background,monochrome}.xml`), WebP fallbacks for Android 7, and the iOS AppIcon set.

### Completion pass (11/12/2026)
- Activity > Trên máy: tap an item to read, edit, copy, share, set a reminder, resend or delete; header search covers all three segments; editing an already-tried item sends it under a new `event_id`; upcoming reminders are listed with cancel.
- Android: share text, images, audio, PDF or CSV into EveSense (`useSharedContent`, native `EveSenseShare`); local reminders (`EveSenseReminders`, inexact AlarmManager, notification permission asked on first use). Neither exists on iOS yet.
- Chat accepts `shared` / `onSharedConsumed` (review only, never auto-send) and no longer raises the keyboard on open; "/" opens a command list (`MultimodalDialogueSheet/chat/`).
- Home: one-time intro (`introSeen` in `useAppStore`), distinct vibration for success / queued / error, and one more listening round after a hands-free capture is confirmed when continuous conversation is on.
- Gestures screen: real speech-to-text and shake tests, system-voice presets named by what they change, wake word shown as unsupported.
- Settings: read-only "Bảo mật & dữ liệu" sheet; its text (`evesense.security.*`) must change together with signing, encryption, vault, backup and HTTPS code. `SecuritySettings` stays a dev-only demo.
- Bottom sheets in app screens use `useSolidSheetStyle()` because the glass theme makes cards translucent.
- `AppBottomSheet` (core, approved change): its scroll view uses `keyboardShouldPersistTaps="handled"`, so a button in a sheet fires on the first tap while the keyboard is open.
- LAN Gateway (approved): `network_security_config.xml` permits cleartext app-wide (it cannot name IP ranges); public HTTP is refused by `classifyEndpoint` (`services/security/endpoint.ts`) on save, pairing, HITL, test, send and the Gateway workflow catalog (GET without credentials). It parses the address itself because React Native's `URL` misreads hosts. New calls to user-supplied addresses must use it.

### Layout tidy-up (11/12/2026)
- Settings: backup/restore opens from a row in "Dữ liệu" (`ConfigurationBackupPanel` takes `visible`/`onClose`); connections are one grouped card.
- Activity: the history list has no outer card, and its result count shows only while filtering or searching.
- `SceneBanner` is shorter (smaller mascot, two-line subtitle) on every screen that uses it.
- Chat empty state: shortcuts sit three to a row; the template library has no intro line under its suggestion.
- Gestures: the try-out card follows the theme. Template detail: the three figures share one strip.
- Home is two blocks: the scenery card and one capture panel (`CaptureHero` `footer`): the three capture buttons on a light primary tint, saved tasks as an evenly split flat row (`TaskChip flat`), and one line with the newest capture that opens Activity (`components/RecentRow`, outbox merged with the delivery journal).

### Chat with the AI (11/12/2026)
- The chat keeps its earlier turns until it is closed (`services/evesense/chatTurns.ts`, `chat/Thread.tsx`); nothing is stored.
- `history` (6 turns, 1000 characters each, always masked) goes only to the connection that already received those turns; it is also inside the first `geminiParts` text. Local routing and send-to-many to other destinations carry none.
- Ask-back: a reply `status: "REVIEW_REQUIRED"` with `aiReply` and `suggestions` (up to 4, 60 characters) appears as a question with tappable answers; one tap sends the same capture again with the answer added. The generated n8n workflows do this when the model returns `question` and `options`. This is separate from the §7.4 confirmation (`HitlSheet`), which needs a `callback_url`.
- While waiting, a bubble names the destination and says so if it takes long. Replies are not streamed.

### Taking a workflow to n8n or Make (11/12/2026)
- Template details and the workflow catalogue have "Sao chép JSON" and "Lưu file" (`services/evesense/workflows/blueprints.ts`, `EveSenseShared/BlueprintActions.tsx`). The app carries every workflow file, so no Gateway is needed. n8n accepts the JSON pasted onto the canvas; Make needs the file ("Import Blueprint").
- After changing any workflow file run `pnpm run workflows:sync` from the workspace root (`scripts/gen_templates.py` now does): it refreshes the Gateway copies, `catalog.snapshot.json` and `blueprints.snapshot.json`. `workflows:check` reports drift.
- Server tests run against `dist`: build first (`npm run build && npm test`).

### AI money book on Make (11/12/2026)
- `scripts/gen_make_money_book.py` builds the Make blueprint `07_so_tai_chinh_ai.json`, its guide and catalog entry `ai-money-book`: Make calls the AI (gemini-3.8-flash, then gemini-3.5-flash-lite, then openrouter/free) and `server/deploy/make/sheets/so_tai_chinh.gs` writes the user's private spreadsheet and any linked shared funds from whatever columns each tab has (adds rows, appends columns and tables on request, asks back when a value does not fit). Not yet run in a real Make or Google account.

### Simple receipt template for Make (11/12/2026)
- Catalog entry `receipt-drive-sheets` (`server/deploy/make/workflows/08_hoa_don_drive_sheets.json`, guide `09_HOA_DON_DON_GIAN_GUIDE.md`): webhook → Google Drive upload → Google Sheets row → reply, with no AI or Apps Script. Amount, vendor and category come from `data.fields` as the user entered them. A first import showed empty File Name and Data (wrong Drive mapper keys, since fixed); the fixed file has not been re-imported.

## Workflow templates: featured and imported (11/12/2026)
- The Template library shows "Mẫu quy trình": the import button and the user's imports; the bundled `ai-invoice-drive` scenario is only on its own `ai_invoice` template. It is also first on the expense template screen (`FEATURED_WORKFLOW_ID`).
- Imports (file picker or paste) go through `sanitizeBlueprint` before anything is stored: connections, webhooks, resource ids, e-mail addresses are removed; keys and secrets become `DAN_*` placeholders. Imported templates live in AsyncStorage (`@evesense_custom_templates_v1`, 20 at most), not in `useAppStore` or backups.
- Before cleaning, `sanitizeBlueprint` checks the minimum shape (`TEMPLATE_SHAPE_ERRORS`): an empty `flow`/`nodes` list gives `templateEmpty`; a Make step without `module` gives `makeMissingModule`; n8n needs a `connections` object (`n8nMissingConnections`) and a trigger node (type ending in `Trigger`, `.webhook` or `.start`; `respondToWebhook` does not count, `n8nMissingTrigger`). `WorkflowTemplates` shows `evesense.workflowTemplates.<code>`. Every bundled blueprint passes (`__tests__/blueprint-shape.test.ts`).
- `__tests__/gateway-workflow-integration.test.tsx` runs app -> fake Gateway -> fake workflow for `business_card` (n8n, photo), `meeting_minutes` (n8n, text) and `ai_invoice` (Make): destination by template kind, `data` holds every `templateFields.json` key, returned `fieldSchema` appears as `draft-field-workflow-<key>`, and 4xx/5xx keep the capture queued. `fetch` is faked; no real n8n/Make runs.
- A template with placeholders offers "Điền khóa": typed values go only into the copied text or saved file and are never stored.
- The cleaner works by key names and known key formats; a secret under an unusual name can pass, so check a file before sharing it.
- `ai-invoice-drive` is the Gemini scenario that ran in Make on 11/12/2026 with one synthetic receipt, with account values stripped; the stripped file itself has not been re-imported.
- `ai_invoice` is its own template (first in the library) and the only workflow on its screen; `ai-invoice-drive` no longer appears under the expense template.
- Template `shared_savings` + `shared-savings` workflow (`10_quy_tiet_kiem_ai.json`, Make modules only, no script): a transfer screenshot fills the next empty ledger row, deduplicated by transaction code. Asks who sent it (suggestions Tuấn/Kim) when unclear. Not yet imported or run in Make.

## Confirm before sending a photo (11/12/2026)
- A photo in the chat is read with the existing on-device ML Kit OCR (`captureDetection.ts`): transfer or receipt, amount, transaction code. The matching installed task is selected and `ConfirmCard` asks once; "Thêm chi tiết" opens the full draft. OCR values are shown only; the workflow reads the photo again.
- A reply starting with "CHƯA GHI" is labelled "Chưa ghi", not completed.
- Chat options (intent chips, remind, split, keep record, extra field) live in the "+" panel; starter tiles are behind "Xem gợi ý".
- The task editor accepts a pasted HTTPS webhook and creates the task's own Make connection on save.

### Compact draft card in chat (11/12/2026)
- `MultimodalDialogueSheet/chat/DraftCard.tsx` uses `chat/draftCardStyles.ts` (`theme.card`, `theme.border` 1px neutral border, 24 dp radius, light shadow): header shows `"Bản nháp"` (preserving sent/waiting status titles) and the `"Loại"` value chip (`draft-field-type`) on the right.
- Only fields with values render as `>= 44` dp rows; empty editable fields render as compact `+ <Field>` chips retaining their `draft-field-*` testIDs.
- `DestinationPill` (`draft-destination`) is a single tappable lock line (`"Gửi đến {{destination}}"` / `"Chỉ lưu trên máy, không gửi đi"`), placed after auxiliary rows and above the 48 dp `"Gửi"` button (`confirm-capture`) and 48 dp circular `"⋯"` menu button (`send-menu`).


## Modal thêm nội dung — 11/12/2026

Nút ＋ trong chat mở modal giữa màn hình: ba ô Chụp ảnh/Ảnh/Tệp, các dòng Giọng nói, Quét chữ, Vị trí, Dùng mẫu và Khác. Giọng nói, mẫu và tùy chọn có lớp riêng; khi có nội dung, Khác đổi thành “Tùy chọn cho bản này”. Back Android quay lại lớp chính trước khi đóng. Bảng Gửi, Tùy chọn và chỉnh trường cũng dùng modal giữa màn hình; Lịch sử và sửa ảnh giữ toàn màn hình. [Kiểm chứng và vị trí ảnh máy ảo](docs/eveSense/CHAT_ATTACHMENT_MODAL_2026-12-11.md).


## Trường thông tin theo workflow — 11/12/2026

Bản nháp hỗ trợ nhiều trường theo mẫu và dữ liệu workflow/AI trả về: chữ, số, ngày, lựa chọn, Có/Không và dữ liệu có cấu trúc. Chạm từng dòng để sửa; danh sách dài cuộn trong chat. Có form cho 30 mẫu có sẵn, tối đa 64 trường workflow và 64 trường tự thêm. Nháp lưu/mở lại giữ giá trị; AI không ghi đè phần bạn đã sửa. Chỉ gửi khi xác nhận, biên nhận đã hoàn tất giữ chế độ chỉ đọc. [Hợp đồng phản hồi, kiểm chứng và ảnh](docs/eveSense/DYNAMIC_CAPTURE_FIELDS_2026-12-11.md).

## Hộp thoại lưu hoặc bỏ bản nháp — 11/12/2026

- Khi đóng bản nháp chưa gửi hoặc đang ghi âm, `MultimodalDialogueSheet` mở `DiscardDialog` (`chat/DiscardDialog.tsx`) giữa màn hình với ba trường hợp: lưu bản nháp thường, đang ghi âm ("Tiếp tục ghi" / "Dừng và bỏ") và nội dung không lưu nháp được (ẩn nút lưu, giữ nút "Tiếp tục sửa" làm hành động chính). Chạm nền mờ hoặc nút Back đều giữ lại nội dung đang sửa.


## Chat gọn bằng liên kết chữ — 11/12/2026

Modal thêm nội dung, thẻ bản nháp, hỏi lưu nháp và xác nhận ảnh dùng thẻ bo 16, nút chính bo 12 và các hành động phụ dạng liên kết. Lựa chọn là hàng chữ, mục đang chọn đậm theo màu nhấn; các nút ảnh không còn nền. Giữ đầy đủ chức năng và vùng chạm tối thiểu 44 dp. Ảnh sáng/tối và log kiểm chứng nằm local tại `.local/chat-link-style-2026-12-11/` trong workspace.


## Giữ số tiền từ ảnh khi mở bản nháp — 11/12/2026

Số tiền đọc được từ ảnh hóa đơn xuất hiện trong “Thêm chi tiết”, dữ liệu lưu tại máy và nội dung gửi đã xác nhận. Đổi tác vụ giữ số và ảnh; bỏ/đổi ảnh xóa số tự điền cũ, còn số bạn sửa hoặc chủ động xóa trống được giữ. Ảnh và báo cáo kiểm tra nằm local tại `.local/photo-amount-fix-2026-12-11/` trong workspace.


## Tiêu đề chat theo tác vụ — 11/12/2026

Mở tác vụ đã cài như Ghi nợ, cho vay hoặc đổi tác vụ trên thẻ xác nhận ảnh sẽ hiện đúng tên ở tiêu đề chat và dòng Loại của bản nháp, kể cả tên bạn tự đặt. Chế độ Tự động chưa chọn tác vụ vẫn hiện Ghi chép mới.

## Hoạt động: tab Trên máy và Hồ sơ

Hành động phụ là chữ liên kết, không có nút đặc. Hồ sơ: chạm dòng để mở, mũi tên chỉ hiện Đóng/Xóa mà không đọc tệp (hồ sơ hỏng vẫn xóa được). Thanh chuyển tab gạch chân chỉ đổi qua props ở `ActivityScreen`.

## Hoàn thiện trước đóng băng code

- Banner và nhãn nơi nhận ở trang chủ theo cấu hình kết nối chung, không theo tác vụ vừa đóng; nơi gửi trong chat không đổi.
- Bản nháp của mẫu có form riêng chỉ hiện Nơi bán/Danh mục khi form có trường đó hoặc đã có giá trị; lời hỏi chia tiền chỉ cho mẫu chi tiêu. Nhãn trong `templateFields.json` viết hoa chữ đầu.
- Chữ người dùng đọc nói "webhook của bạn (Make hoặc n8n)", không dùng "local", "Edge Local".
- Tab Lần gửi dùng bộ lọc chữ, liên kết và `HistoryIconButton`.

## Giao diện đợt 3 — 12/12/2026

- Trang chủ giữ hàng vòng tròn chính: chạm để mở tác vụ, bỏ bút sửa trên vòng tròn theo yêu cầu ngày 12/12/2026. Chỉ hiện hàng ĐÃ GHIM khi còn tác vụ ghim chưa được thể hiện phía trên; hàng ghim giữ nút chạy/sửa, Thêm và Gần đây vẫn truy cập được. Tên dài có dấu ba chấm.
- Thẻ ảnh có viền 1 dp nhạt, icon cắt/bỏ ảnh trung tính; nút xác nhận vẫn là điểm nhấn chính.
- Lần gửi bỏ tiêu đề/số lặp, chuyển xóa/làm mới lên thanh tiêu đề và đưa tổng kết tuần xuống cuối danh sách. Hai tab Hồ sơ/Trên máy giữ banner. Bộ lọc Lần gửi và thư viện dùng chữ có gạch chân ở mục chọn.
- Thư viện ẩn nhãn Tự động hóa lặp trên thẻ, giữ Trên thiết bị, lưới hai cột, icon màu, Nhập mẫu và gợi ý.

Test hồi quy nằm trong `app/__tests__/{home-pinned-tasks,photo-confirm-card,activity-sent-layout,library-filters}.test.tsx` (đường dẫn từ workspace). Log kiểm tra giữ local tại `.local/round3-agent1-2026-12-12/` của workspace. Không tự khởi động máy ảo/Metro trong đợt này; giao diện thực tế cần người dùng kiểm tra.

## Lưu trước tác vụ AI chưa có nơi gửi — 12/12/2026

Mẫu AI chưa có đích/webhook hiện lỗi nhỏ tại phần cấu hình. Bạn vẫn có thể bấm Lưu tác vụ rồi chọn **Vẫn lưu**, hoặc chọn **Thêm nơi gửi** để quay lại sửa mà giữ nguyên bản nháp. Khi dữ liệu thực tế chỉ được lưu trên máy do thiếu đích, chat nói rõ **“Đã lưu trên máy, chưa gửi đi vì tác vụ chưa có nơi gửi”**, kể cả khi sao chép hoặc đọc thông báo. Có đích hợp lệ thì lưu tác vụ trực tiếp; kết quả gửi từ xa và lỗi vẫn được phân biệt.

Test mới: `__tests__/ai-missing-destination-{editor,chat}.test.tsx`. Log kiểm tra nằm local tại `.local/ai-no-destination-2026-12-12/` của workspace. Dispatcher và Core giữ nguyên; chưa kiểm giao diện thực tế trên máy ảo.

Dọn sót vòng 5 (mục E): chi tiết hồ sơ chỉ hiện 8 ký tự đầu của mã sự kiện kèm liên kết "Sao chép mã" (sao chép đủ mã); chip "Làm lại như lần trước" ở chat trống mở đầu bằng tên tác vụ (bỏ khi chưa phân loại); xóa khóa thừa `evesense.details.statVersion`. Dòng "Đã gửi" trong chat chưa tự đổi sang "Đã hoàn tất" khi Hoạt động hoàn tất sau đó. Test: `evidence-archive-panel`, `chat-empty-state-again`.

## Loa trong Rảnh tay — 12/12/2026

Phần giao diện và bộ điều khiển Rảnh tay có vòng tròn đánh thức, bốn trạng thái, đọc lại lệnh trước khi xác nhận, sửa số tiền, giới hạn hai lần hỏi lại và liên kết Xem lệnh mẫu. Giữ các nút Dừng nghe/Nghe tiếp/Thoát/Xem lại, hỗ trợ sáng/tối và Giảm chuyển động. Không nghe nền, không lưu âm thanh; từ khóa mặc định tắt và chưa mở công tắc cho tới khi kiểm tiếng Việt trên máy thật.

Đã nối các lối mở ở Home/widget/chat với khóa mic chung và chống gọi trùng trong 2 giây. Xác nhận chi tiêu, nợ hoặc nhật ký mở đúng tác vụ và giữ đích đã cấu hình; dữ liệu vẫn cần nút gửi ở màn xem lại. Nhắc việc và bỏ bản nháp cũng cần xác nhận; Hoạt động mở tab hiện có với lượt mới nhất ở trên. Mic bận không bị ngắt, chữ cuối sau khi dừng chính tả vẫn được giữ. Test mới: `__tests__/{smart-speaker,smart-speaker-sheet,speaker-home-integration,speaker-microphone-integration}.test.tsx`; log tại `.local/smart-speaker-2026-12-12/` của workspace.

Intent step (26/12/2026): the cloud router rewrites the message when the chat has history, then classifies it (`cloudRouter/05-intent`) into exactly three intents: greeting (`06-greeting` replies and asks what to note), off-topic (`07-off-topic` answers the question) and action (`08-route` loads the task descriptions and picks one of the user's Make / n8n workflows; a correction of the last send goes back to that workflow). The route prompt only answers `route` or `ask`. All prompts are in Vietnamese with pinned versions and hashes; intent cases are in `__tests__/fixtures/intent-cases.json` and `node scripts/eval-intent.mjs` checks them against OpenAI without calling Make.


## Chốt học phần và nhánh base — 26/12/2026

Chủ dự án chọn giữ bản EveSense đầy đủ trên main và thêm nhánh base của App-CrossPlatform để tái sử dụng. Base lấy component hiện tại, tách domain sản phẩm khỏi shell/store/navigation và chia theme thành core dùng chung cùng hai preset: default (light/Apple Glass/Aurora theo tag archive/base/pre-evesense) và evesense (dark/Liquid/minimal). Hai preset dùng một store và cùng component, không sao chép UI theo theme. Xem hướng dẫn ở nhánh base; sửa shared code thành commit có phạm vi riêng trước khi đưa sang sản phẩm.

Bản chốt đồng bộ 36 workflow, gồm ba interaction workflow setup_required. Nguồn generator form được cập nhật để giữ metadata family/money/routerFields đã có ở app; 30 form nghiệp vụ và hai định nghĩa chỉ phục vụ router. Fixture setup giữ rõ ngoại lệ .env.local.example để không phụ thuộc ignore toàn cục của từng máy. Kiểm thử app bổ sung xác nhận ba workflow mới và vẫn giữ readiness chưa nghiệm thu.

Tài liệu cá nhân, cấu hình, bản sao và xưởng BA local được bảo toàn riêng; không đưa vào commit/push. Dọn local chỉ thực hiện sau khi kiểm tra bản GitHub và bộ khôi phục.

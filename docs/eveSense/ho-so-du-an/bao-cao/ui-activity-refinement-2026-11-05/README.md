# Hoạt động gần đây — tinh chỉnh 05/11/2026

Đã làm gọn và đồng bộ panel trên Home, chỉ sửa trong DispatchHistoryPanel và chuỗi
VI/EN. Không sửa common/navigation/store/native/dependencies, schema hoặc lịch sử
đã lưu. Baseline mobile 3ac34db; không build/cài lại APK trong đợt UI này.

## Hành vi đã chốt

- Cùng surface theme với Kho minh chứng; header gọn, tổng số giữ hiển thị khi đọc
  lại. Tìm kiếm mở từ biểu tượng; autofocus bàn phím. Đóng tìm kiếm xóa từ khóa,
  giữ nhóm trạng thái và trở về preview 3. Nút xóa từ khóa riêng vẫn còn.
- Giữ đủ 5 bộ lọc có số đếm; cuộn ngang. Bỏ lọc đưa chip Tất cả về đầu vùng nhìn
  thấy, không để selection mới bị khuất ngoài màn hình.
- Sắp mới nhất trước bằng bản sao, không ghi/reorder dữ liệu lưu. Nhóm Hôm nay/
  Hôm qua theo lịch/múi giờ thiết bị; ngày cũ có tháng, thêm năm nếu khác năm.
  Nơi nhận và giờ chung một dòng có wrap; mỗi lượt giữ badge đúng nghiệp vụ.
- Chạm tên/nơi nhận hoặc nút Chi tiết đều mở cùng một disclosure; chỉ một lượt
  mở. Chi tiết giữ giải thích, HTTP, mã sự kiện selectable và thêm thời điểm đầy
  đủ tới giây/năm. Không biến accepted/queued thành completed.
- Lỗi đọc mới giữ danh sách và receipt đã tải còn hiện/tìm được. Retry không
  gửi lại hoặc sửa bản ghi. Preview3/xem thêm 10/thu gọn, rỗng, loading và Về lịch
  sử hoạt động đều được giữ.
- Khi system font>1.1, app font large hoặc màn <360dp, hàng tìm/đọc lại xuống dưới
  để tiêu đề có đủ chiều ngang. Mục tiêu chạm vẫn tối thiểu 44dp; styles ở styles.ts
  dùng tokens. Ref ScrollView dùng ComponentRef đúng API RN0.87.

## Xác minh

| Gate | Kết quả |
| --- | --- |
| pnpm run lint --max-warnings=0 |0 errors / 0 warnings |
| pnpm exec tsc --noEmit |0 errors |
| pnpm test --runInBand |30 suites / 313 tests pass |
| pnpm run workspace:test |17 tests pass |

4 test mới bảo vệ tìm kiếm on-demand/giữ filter; chạm hàng và nút cùng receipt;
read failure sau tải vẫn hiện dữ liệu; sắp xếp không mutate/nhóm ngày qua giao năm.
Các assertion cũ về 7 trạng thái, search không dấu, HTTP/mã sự kiện, phân trang,
selectable ID, unmount và không gửi/ghi vẫn được giữ. Test reset cập nhật đúng
hành vi input đóng thay vì input trống đang hiện.

Android dùng **đúng 1 lượt accepted đã có**, không chèn fixture/mô phỏng thành công.
Đã bấm hàng/Chi tiết, mở tìm kiếm/gõ make với bàn phím/đóng, lọc hoàn tất và local 0,
bỏ lọc, cuộn rail về cuối và xác minh All trở lại. Light/Dark, 360dp/font 1.3 và cuộn
receipt dài đã chụp thật. Các nhóm ngày nhiều bản ghi, lỗi đọc/phân trang dùng Jest;
không gây lỗi/ghi fixture vào database người dùng để làm ảnh.

Đã trả Light/VI/font small/control sm/header sm, Android density272/font 0.85.
Force-stop, sao lưu SQLite+WAL đọc-only vào folder ignored quyền0700/0600 và so
SHA256 **toàn bộ 2 key/value** trước/sau khớp. Sau đó mở lại app. Không clear/uninstall,
không gửi/ping Make và không thay connections/queue/history. Báo cáo riêng .local
của chủ repo không sửa/commit. Chỉ commit local, không push BA master.

Trong lúc thêm hook, Fast Refresh xuất hiện dev overlay getSnapshot; cold restart
sau cập nhật và các lượt navigation/đổi theme đã chạy bình thường. Không sửa Core
hoặc thêm workaround để che lỗi; ảnh bản cuối đến từ app nạp lại mã mới.

## Ảnh và giới hạn

[Xem gallery](index.html) · [verification.json](verification.json).
Ảnh trước/sau cùng font/theme; vị trí cuộn khác nhau, chỉ đối chiếu bố cục, không
là benchmark thẩm mỹ hoặc phép đo hiệu suất. Ảnh được chụp qua các bước QA; ảnh
Light cuối và Dark chữ lớn đã gồm header responsive/reset rail mới nhất.

Chưa UAT iOS/thiết bị vật lý, trạng thái lỗi Cloud tại đích, danh sách100 bản ghi
trên Android hoặc kiểm accessibility toàn app. Event ID vẫn chọn/sao chép bằng
menu văn bản OS như trước; không có replay, polling receipt hoặc preview nội dung
hội thoại trong nhật ký metadata. Native LLM bridge đợt trước không thay đổi ở đây.

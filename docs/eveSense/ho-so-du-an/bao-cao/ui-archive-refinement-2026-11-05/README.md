# Kho hội thoại & minh chứng — 05/11/2026

Đợt này hoàn thiện panel kho trên Home, nối tiếp phần Hoạt động gần đây. Không
đổi schema, store, common components, navigation, native hay dependencies.

## Hành vi hiện tại

- Header, số lượng và nút tìm kiếm đồng bộ với nhật ký; thích ứng chữ lớn/màn hẹp.
- Tìm không dấu theo **metadata tên, trạng thái hoặc eventId**. Không quét nội dung
  mọi hội thoại/tệp. Đóng tìm kiếm xóa từ khóa, trả danh sách về ba hồ sơ đầu.
- Sắp mới nhất trước trên bản sao; ban đầu ba hồ sơ, thêm từng mười và thu gọn.
- Mỗi hồ sơ có thời gian đủ năm, dung lượng B/KiB/MiB, số tệp và trạng thái riêng.
  “Chưa xác nhận Drive” không được hiển thị thành đã lưu Drive.
- Xem/đóng hồ sơ rõ ràng; nội dung đọc từ revision đã lưu. Lời nhắn có vai trò,
  ngày giờ; xem mười tin mỗi lượt, thu gọn về mười. **Chia sẻ văn bản dùng toàn bộ
  lời nhắn đã lưu**, kể cả phần chưa mở thêm trong UI.
- Ảnh có preview và lỗi đọc; TXT có thông báo giới hạn preview 8.000 ký tự.
  PDF/audio vẫn lưu tệp gốc nhưng chưa có viewer/player. Drive-only giữ metadata,
  không dựng preview local. Nút Drive chỉ mở URL Google khi người dùng bấm.
- Lỗi đọc/xóa/chia sẻ/mở Drive có thông báo đúng thao tác. Khóa đồng bộ chống
  bấm lặp; bỏ callback khi unmount và từ chối revision/receipt đã thay đổi.
  Xóa B không đóng A đang đọc; lỗi đọc B giữ nội dung A.
- Xóa có xác nhận/hủy, chỉ tác động bản trên thiết bị; tệp gốc và Drive giữ nguyên.
  Trạng thái trống dẫn tới thư viện để người dùng tự chọn mẫu lưu hồ sơ.
- Phần “Về kho lưu trữ” vẫn chứa hướng dẫn riêng tư, backup, quota và cấu hình
  Cloud. Không bỏ khả năng đang có để làm giao diện gọn hơn.

## Phạm vi kiểm chứng

Luồng Android thực dùng một tác vụ QA **local-only** mới, hai lời nhắn, một PNG từ
Photo Picker và một TXT từ Document Picker. PNG là ảnh chụp UI có sẵn của dự án,
không phải hóa đơn khách hàng. Hai camera AVD đang tắt; đợt này không thử chụp camera.
Sau lưu và force-stop/start, đọc lại đủ hai tin/hai tệp; SHA-256 và size bytes gốc
khớp manifest. Share sheet Android đã mở và được đóng, không chọn người nhận.
Không gọi Make/Gemini/Drive/Sheets, không tải weights hoặc chạy model.

Kiểm chứng paging, Drive-only và các lỗi/race dùng unit mocks, tách biệt với
bằng chứng native local ở trên. Chưa UAT iOS/điện thoại thật, video, Drive upload
hay kết quả ghi Sheets. Đây là cải thiện kho hiện có, không phải bộ chat đa phương
thức có đồng bộ Cloud hoàn chỉnh.

## Kiểm định và bảo toàn dữ liệu

`pnpm run lint --max-warnings=0` đạt 0 lỗi/0 cảnh báo; `pnpm exec tsc --noEmit`
đạt 0 lỗi; `pnpm test --runInBand` đạt **31/31 suites, 324/324 tests**. Có 11 test
panel mới: tìm/paging/export đầy đủ, singular EN, lỗi từng thao tác, chống bấm
lặp, unmount/revision cũ, Drive-only và xóa B vẫn giữ A. Root
`pnpm run workspace:test` đạt 17/17. Không có test bị bỏ qua để đạt pass.

Android API34 x86_64 đã rà Light/Dark, 360dp/font1,3, tìm với IME và đóng/reset;
đã sửa lỗi ô nhập bị che bằng scrollRef hiện có, đo viewport dưới header.
Không thay shared ScreenWrapper/AppInput. Sau khi thử hủy/xác nhận xóa, archive
QA bị xóa, **PNG/TXT nguồn vẫn có size/hash đúng**. Sau đó xóa tác vụ QA qua
editor và xóa đúng hai nguồn QA cùng MediaStore row của PNG, không động ảnh cũ.

Snapshot database chỉ được đọc; không sửa DB thiết bị. So sánh **toàn bộ 2
key/value bằng SHA-256** sau cleanup khớp bản trước thử, bao gồm cấu hình Make,
UI preferences và dispatch history. Trả Light/VI/small/control sm/header sm;
Android density272/font0,85. Không clear data/uninstall/reset. App được mở lại.
Backup riêng và dữ liệu cấu hình cá nhân vẫn ignored, không có trong commit.

- [Gallery 10 ảnh native](index.html) · [kết quả máy đọc được](verification.json)
  · [SHA-256 ảnh](SCREENSHOTS.sha256).
- Không có ảnh “trước sửa” riêng cho đợt này. Các ảnh phản ánh lần QA tương ứng;
  ảnh Share/preview được chụp trước bản sửa cuộn bàn phím, nội dung kho không đổi.

## Cách dùng

1. Home → Kho hội thoại & minh chứng → Chọn mẫu lưu hồ sơ.
2. Chọn Nhật ký hội thoại (hoặc mẫu phù hợp), bật lưu và chọn Thiết bị/Drive/Cả
   hai. Drive cần workflow/kết nối được cấu hình và kiểm chứng riêng.
3. Lưu tác vụ, bấm Chạy ở danh sách, nhập lời nhắn/chọn ảnh/tệp, xem lại và xác nhận.
   “Chỉ lưu hồ sơ trên máy” không thực thi workflow Cloud.
4. Trở lại kho để tìm metadata, xem lời nhắn/ảnh/TXT, chia sẻ văn bản hoặc xóa bản
   trên thiết bị. Share không chứng minh đã gửi; trạng thái lưu Drive khác kết quả
   nghiệp vụ Sheets và không được dùng để khẳng định dòng Sheet đã được tạo.

Việc tiếp theo: UAT Drive/Sheets với thư mục và sheet QA được chủ sở hữu cấu hình,
đối chiếu receipt/file IDs/link minh chứng. Video, viewer PDF/audio và model trên
điện thoại vẫn là phần riêng, chưa được coi là hoàn tất bởi đợt UI này.

# Modal chat rộng hơn — 03/11/2026

## Yêu cầu và tham khảo

Người dùng yêu cầu nới rộng modal, giữ các nút bo tròn có viền và tham khảo Telegram/Copilot cùng các ứng dụng chat khác. Lượt này dùng skill react-native-base và chỉ sửa component tính năng `EveSenseHome/components/MultimodalDialogueSheet`, chuỗi vi/en, kiểm thử và tài liệu. Không sửa Core/Base, navigation, global store hoặc dependencies.

Nguồn hình tham khảo đã tìm/xem (không sao chép ảnh vào asset sản phẩm):
- [Telegram: thanh nhập/đính kèm/micro ghim dưới](https://www.androidcentral.com/how-use-spoiler-formatting-telegram-avoid-ruining-surprises-your-chats).
- [Microsoft Copilot: vùng chat và composer mobile](https://inspireca.design/apps/microsoft-copilot).
- [Claude: ô nhập rộng với công cụ ở hàng dưới](https://www.tomsguide.com/how-to-use/claude-ai-on-your-smartphone).

Các nguồn trên chỉ là tham khảo bố cục; EveSense giữ luồng xem lại và xác nhận tác vụ của mình.

## Thiết kế đã triển khai

- Modal dùng phần lớn vùng màn hình khả dụng, cách cạnh ngang 8dp và tôn trọng safe area; max-width theo token là 768dp cho màn hình rộng, thay vì 440dp.
- Header gọn, đích nhận luôn hiện. Thanh ngữ cảnh hiển thị mode và intent; phần giải thích dài mở qua nút Chi tiết, không chiếm mặc định một card lớn.
- Vùng chat có flex riêng và cuộn độc lập; phản hồi dài nằm trong cuộc hội thoại, tránh đẩy ô nhập/nút xác nhận ra khỏi khung.
- Composer cho nội dung nhập dùng đủ chiều ngang. Đính kèm/micro/nút thêm ghi chú ở hàng công cụ dưới, giữ đủ hành vi và target 44dp.
- Giữ nút Hủy/Xác nhận bo tròn, cùng viền tròn rõ cho chip gợi ý và icon button; màu viền dùng token đặc để không mất viền ở Liquid Glass.
- Giữ ảnh thật, parser, manual override, validation và trạng thái gửi. Không tạo trả lời AI giả. Không tự gửi khi bấm thêm ghi chú.
- Cuộn chỉ theo tin mới khi đang đọc gần cuối; mở Chi tiết không tự kéo người đang đọc về cuối.

## Xác minh

Đã full reload app để nhận thay đổi số lượng hook trong Fast Refresh trước khi lấy ảnh cuối. Kiểm tra trực tiếp trên Android emulator 720×1600:

- Light Mode ở density 272, chữ 0.85: modal rộng, composer nhiều dòng đủ chiều ngang, gửi ghi chú vào thread tạo bong bóng thật.
- Dark Mode ở density 320 (360dp), chữ 130%, có bàn phím: ô nhập nhiều dòng, mic/đính kèm/arrow và Hủy/Lưu không đè nhau; body có thể cuộn riêng.
- Nút Chi tiết có expanded state, mở/đóng không làm mất draft; bộ kiểm thử xác nhận text đã thêm + text chưa thêm + ảnh thật đều còn trong payload khi xác nhận.
- Sau khi có ghi chú trong thread, lời chào dài được thu gọn; hướng dẫn vẫn còn ở Chi tiết. Chip gợi ý vẫn hiện và cuộn ngang.
- Khi thêm ghi chú, tự theo cuối thread; nếu người dùng kéo lên đọc thì không kéo về cuối chỉ do layout/khối parser thay đổi.

| Gate | Kết quả |
| --- | --- |
| `npm run lint` | 0 lỗi/cảnh báo |
| `npx tsc --noEmit` | 0 lỗi |
| `npm test -- --runInBand` | 15 suites / 136 tests PASS |

Hai test hành vi mới bổ sung cho disclosure giữ draft và composer giữ text đã thêm/text đang nhập/ảnh thật đến xác nhận. Không bỏ assertion hay test cũ. Không gửi webhook thật trong kiểm tra emulator.

Ảnh ở UI review cũ là mốc trước thay đổi modal này; ảnh thiết kế mới nằm trong `ui-review/chat-wide-*.png`. Camera/STT native và hội thoại Cloud liên tục chưa được bổ sung trong lượt bố cục này. Không tuyên bố đã thử iOS, tablet hoặc mọi kích thước màn hình.

## Ảnh bản mới

- [Modal rộng, Light Mode](ui-review/chat-wide-light.png)
- [Composer với bàn phím, Light Mode](ui-review/chat-wide-keyboard-light.png)
- [Dark Mode, 360dp và chữ 130%](ui-review/chat-wide-dark-130.png)
- [Ghi chú nhiều dòng với bàn phím, Dark Mode/chữ 130%](ui-review/chat-wide-dark-keyboard-130.png)
- [Thông tin định tuyến mở qua Chi tiết](ui-review/chat-wide-details.png)

Đã khôi phục density 272, system font scale 0.85 và app Light Mode. App đang mở modal mới để người dùng xem trực tiếp. Không xác nhận gửi webhook hoặc ghi dữ liệu thử ra ngoài trong thao tác emulator.

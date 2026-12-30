# Vòng 34 slice S2 — premium ocean họ trang giới thiệu nền tảng

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r34-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `efeccfbee`, worktree riêng `~/workspace/wt-r34-s2`.
- Họ đã nâng premium các vòng gần nhất (loại trừ): hồ sơ chi tiết người dùng (29), danh sách người dùng (30), đầu trang quản lý từ điển (31), đầu trang tổ chức và ứng dụng (32), đầu trang danh mục dùng chung (33). Rà soát toàn bộ `src/**/*.tsx` theo dấu hiệu phẳng (chữ `text-xs`, thiếu vạch gradient, thiếu mốc 44px): họ còn phẳng nhất là **trang giới thiệu nền tảng `/gioi-thieu`** — lần nâng riêng gần nhất là vòng 13, còn 5 chỗ `text-xs`, eyebrow là dòng chữ trần, ba chip điểm chính cao khoảng 24px, số thứ tự thẻ là chữ trần nhỏ, ghi chú cuối trang là khối chữ phẳng, không huy chương nhận diện họ, không vạch gradient.
- Không chọn trang lỗi/không tìm thấy: hai trang dùng lớp dùng chung `his-system-*` trong `globals.css`, chạm vào dễ trùng slice khác cùng vòng; trang giới thiệu tự chứa trong một file, disjoint rõ ràng.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 5 (token ocean, thẻ trắng viền nhạt, nhãn phạm vi kèm chữ) và mẫu đã duyệt vòng 29–33 (hero xanh biển, vạch gradient, huy hiệu phạm vi 44px kèm điểm nhấn, huy chương biểu tượng, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

- Bảng màu xanh nước biển + trắng sạch, nghiêm túc đúng HIS: `#073B5C`/`#0A4D73`/`#1283C3` qua token `--his-ocean-*`/`--his-gradient-sidebar` sẵn có; không thêm màu mới, không amber/teal trang trí. Chữ trắng không đặt trên `#1283C3` (chỉ 4,15:1, dưới AA) — huy chương số thứ tự dùng gradient `#0A4D73 → #073B5C`.
- Eyebrow thành huy hiệu phạm vi tối thiểu 44px, nền xanh biển đậm 60% (chữ `#7FC3E6` trên màu trộn `#084265` đạt 5,49:1), kèm điểm nhấn xanh sáng như mẫu vòng 31–33.
- Thêm huy chương biểu tượng lớp nền tảng (nét vẽ, chỉ trang trí `aria-hidden`, ẩn dưới `md` để không chèn ép tiêu đề trên di động) và vạch gradient đáy hero; giới thiệu nâng `text-base`.
- Ba chip điểm chính nâng tối thiểu 44px, chữ `text-sm` đậm, đệm thoáng hơn; nội dung chip và chấm trạng thái giữ nguyên (chữ trắng trên trắng 10% phủ đầu sáng gradient đạt 6,95:1).
- Thẻ nội dung: số thứ tự thành huy chương 44px chữ trắng trên xanh biển đậm, tiêu đề `text-lg`, nội dung 15px giãn dòng 7, đệm thẻ thoáng hơn, nhấc nhẹ khi di chuột chỉ khi người dùng không tắt chuyển động (`motion-safe`).
- Ghi chú cuối trang thêm biểu tượng thông tin trong ô trắng 44px, chữ nâng 15px màu chính; vạch trái và nền tint giữ nguyên.
- Giữ nguyên mọi chuỗi lớp mà test vòng 13/dot-3367 khóa (kể cả chuỗi h1 nguyên văn), giữ `aria-labelledby`/`aria-label` cũ, không đổi API/nghiệp vụ/route/`data-testid`/payload, không thêm chữ hiển thị mới ngoài biểu tượng trang trí; tiếng Việt có dấu giữ nguyên.

## Development

- Sửa duy nhất `src/app/gioi-thieu/page.tsx`, thêm test khóa `tests/unit/dot-r34-s2-premium.test.ts` và tài liệu này. Không chạm `Shell.tsx`, `globals.css`, họ tổ chức/từ điển/người dùng/danh mục dùng chung.

## Testing

- Test targeted: `vitest run tests/unit/dot-r34-s2-premium.test.ts` kèm các test khóa cũ của họ này (vòng 13 S2, dot-3367, dot-3374, dot-3411) để chứng minh không phá chuẩn cũ.
- Kiểm tra kiểu: `tsc --noEmit -p tsconfig.json`.
- Kết quả chạy thật: test mới vòng 34 S2 đạt 7/7; dot-3374 và dot-3411 đạt; `tsc --noEmit` thoát mã 0. Hai test khóa cũ còn đỏ ngoài phạm vi slice (vòng 13 S2 đỏ 2 mục trang chủ/đăng nhập, dot-3367 đỏ 1 mục chuỗi hero `PremiumCatalogHero`) — đã chạy đối chứng trên nền `efeccfbee` chưa sửa và đỏ y hệt, tức lỗi có sẵn trên nền, không do slice này; không sửa ngoài phạm vi, báo parent.

## Review — rà soát sau phát triển

- Rà diff: chỉ trình bày trong một trang tĩnh; nội dung bốn thẻ, chip, ghi chú, guard `requireOperator` và nhãn truy cập giữ nguyên (test khóa kiểm chứng), trang vẫn không tự gọi API/nút ghi.
- Tương phản AA kiểm bằng số trong test: eyebrow trên huy hiệu đậm, chữ trắng chip, giới thiệu trên gradient, số thứ tự trên huy chương, tiêu đề/nội dung thẻ trên trắng, ghi chú trên nền tint.
- Rủi ro còn lại: chưa chụp màn hình trực tiếp trong slice này (parent kiểm tra trực tiếp khi duyệt); huy chương ẩn trên di động nên bố cục hẹp không đổi ngoài huy hiệu eyebrow/chip có thể xuống dòng (`max-w-full`, chữ bọc).

## Publishing

- Chỉ commit trên branch `dot-r34-baseweb-s2-premium` tại worktree `~/workspace/wt-r34-s2`; không merge, không push, không chạm HO71 — parent duyệt, gộp và kiểm tra trực tiếp.
- Kết quả test/kiểm tra kiểu và mã băm commit báo trong báo cáo của slice cho parent.

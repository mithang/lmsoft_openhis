# Vòng 33 slice S1 — premium ocean họ đầu trang danh mục dùng chung

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r33-baseweb-s1-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `da3790666`, worktree riêng `~/workspace/wt-r33-s1`.
- Họ đã nâng premium các vòng gần nhất (loại trừ): hồ sơ chi tiết người dùng (29), danh sách người dùng (30), đầu trang quản lý từ điển (31), đầu trang tổ chức và ứng dụng (32). Theo phân công vòng 33 cũng không trùng ba họ tổ chức/từ điển/người dùng.
- Họ được chọn: **đầu trang danh mục dùng chung `PremiumCatalogHero`/`PremiumCatalogCard` trong `src/app/du-lieu-co-ban/PremiumCatalogHero.tsx`** — phục vụ dữ liệu cơ bản (qua `CatalogPageShell` và các trang độc lập), danh mục thuốc/thu phí cùng hai trang chi tiết, phục hồi chức năng và cấu hình toàn cục. Lần nâng riêng gần nhất là vòng 18 S3 (bỏ vòng tròn trang trí, vạch accent); từ đó chuẩn premium vòng 29–32 đã lên một bậc (huy hiệu phạm vi 44px kèm điểm nhấn, tiêu đề phân cấp lớn, ghi chú có biểu tượng, vạch gradient) mà họ này chưa theo: eyebrow còn là dòng chữ trần giãn hẹp, tiêu đề một cấp `text-3xl`, ghi chú phạm vi là khối chữ phẳng đệm hẹp, nút quay lại mũi tên trần, thẻ nội dung viền trên một màu cứng, không điểm nhận diện họ danh mục.
- Không chọn dải hướng dẫn `PremiumGuideStrip`: trang từ điển cũng dùng dải này, chạm vào sẽ trùng họ từ điển theo phân công. Không chọn `OrgsClient`: không còn trang nào dùng.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền: mã là danh tính, trạng thái là vòng đời), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn phạm vi kèm chữ), mục 6.4–6.5 (dữ liệu cơ bản, danh mục thuốc/thu phí) và mẫu đã duyệt vòng 29–32 (hero xanh biển, vạch gradient, huy hiệu phạm vi 44px, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

- Eyebrow thành huy hiệu phạm vi tối thiểu 44px, nền xanh biển đậm mờ 60% (không dùng trắng mờ: chữ `#9CCFE8` trên trắng 10% phủ gradient chỉ đạt 3,41:1, dưới AA; nền đậm đạt 5,77:1), kèm điểm nhấn xanh sáng như mẫu vòng 31–32.
- Thêm huy chương biểu tượng cơ sở dữ liệu (nét vẽ, chỉ trang trí `aria-hidden`, ẩn dưới `md` để không chèn ép tiêu đề trên di động) làm điểm nhận diện họ danh mục, cùng ngôn ngữ huy chương khiên ở trang đổi mật khẩu.
- Tiêu đề lên `sm:text-4xl` siết khoảng chữ; giới thiệu giữ `text-base`; ghi chú phạm vi đệm thoáng hơn, bo góc lớn, thêm biểu tượng khiên trong ô bo góc — đọc như cam kết phạm vi đọc/ghi, không thêm chữ mới.
- Nút quay lại giữ tối thiểu 44px và vòng tiêu điểm trắng, mũi tên vào vòng tròn mờ trang trí (tên truy cập vẫn là nhãn chữ).
- Thẻ nội dung thêm vạch gradient đỉnh phủ viền trên; cố ý không `overflow-hidden` ở thẻ để hộp chọn/hộp thoại CRUD bên trong không bị cắt, thanh hành động dính đáy biểu mẫu không bị ảnh hưởng.
- Giữ nguyên mọi chuỗi lớp mà test vòng 13/18/dot-3368 khóa, giữ `data-testid` tiêu đề/ghi chú, không đổi API/nghiệp vụ/route/payload của trang gọi; tiếng Việt có dấu giữ nguyên, không thêm nội dung hiển thị mới ngoài biểu tượng trang trí.

## Development

- Sửa duy nhất `src/app/du-lieu-co-ban/PremiumCatalogHero.tsx` (hero + thẻ), thêm test khóa `tests/unit/dot-r33-s1-premium.test.ts` và tài liệu này. Không chạm `Shell.tsx`, `globals.css`, họ tổ chức/từ điển/người dùng, dải hướng dẫn dùng chung.

## Testing

- Test targeted: `vitest run tests/unit/dot-r33-s1-premium.test.ts` kèm các test khóa cũ của họ này (dot-3368, vòng 13 S4, vòng 18 S3, dot-3371) để chứng minh không phá chuẩn cũ.
- Kiểm tra kiểu: `tsc --noEmit -p tsconfig.json`.
- Kết quả chạy thật: test mới vòng 33 S1 đạt 6/6; dot-3368 đạt 11/11; dot-3371 đạt 9/9; `tsc --noEmit` thoát mã 0. Hai test khóa cũ còn đỏ một mục mỗi file (vòng 13 S4 mục giữ API/tiếng Việt, vòng 18 S3 mục `text-xs` trong `DutyDoctors.tsx` ngoài phạm vi slice) — đã chạy đối chứng trên nền `da3790666` chưa sửa và đỏ y hệt, tức lỗi có sẵn trên nền, không do slice này; không sửa ngoài phạm vi, báo parent.

## Review — rà soát sau phát triển

- Rà diff: chỉ trình bày trong một component dùng chung; trang gọi không đổi nên action gốc, ghi chú chỉ-đọc và `data-testid` giữ nguyên (test khóa kiểm chứng trên trang cấu hình toàn cục, khoản thu phục hồi, chi tiết thuốc, khung danh mục).
- Tương phản AA kiểm bằng số trong test: eyebrow trên huy hiệu đậm, chữ trắng ghi chú/nút quay lại trên nền trắng mờ phủ gradient, giới thiệu và tiêu đề trên gradient.
- Rủi ro còn lại: chưa chụp màn hình trực tiếp trong slice này (parent kiểm tra trực tiếp khi duyệt); huy chương ẩn trên di động nên bố cục hẹp không đổi ngoài huy hiệu eyebrow có thể xuống dòng (`max-w-full`, chữ bọc).

## Publishing

- Chỉ commit trên branch `dot-r33-baseweb-s1-premium` tại worktree `~/workspace/wt-r33-s1`; không merge, không push, không chạm HO71 — parent duyệt, gộp và kiểm tra trực tiếp.
- Kết quả test/kiểm tra kiểu và mã băm commit báo trong báo cáo của slice cho parent.

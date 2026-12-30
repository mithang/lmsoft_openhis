# Vòng 13 slice S7 — sửa ba kiểm thử đỏ còn lại (web-base-web)

- Nền: `fcb9e9ebb`, branch `r13-baseweb-s7-testdo-docs`, worktree
  `~/workspace/wt-r13-s7`.
- Phạm vi chỉ gồm:
  `tests/unit/dot3398-baseweb-viet-dau-a11y.test.ts`,
  `tests/unit/dot3354-baseweb-docs-guard.test.ts`,
  `tests/unit/dot3389-baseweb-livecheck112-plan.test.ts`,
  `docs/livecheck112-plan.md`, `docs/round12-s6-workflow.md` và
  tài liệu này.
- Ngoài phạm vi: sáu kiểm thử đỏ `dot3403` thuộc slice S3b khôi
  phục họ F3, không chạm; không chạy `next build`, không
  merge/push, không đụng HO71.

## 1. Planning (kế hoạch)

- Tái hiện trước khi sửa: chạy targeted đúng ba file trên nền
  `fcb9e9ebb` cho 3 đỏ / 18 xanh trên tổng 21 kiểm thử, khớp
  đúng ba nguyên nhân được giao, không đỏ thêm.
- Nguyên nhân một: `dot3398` vẫn chờ ring trong suốt cũ
  `focus:ring-[rgb(18_131_195/0.35)]` ở `DiagnoseLookup`, trong
  khi chuẩn hiện hành là ring đặc ocean qua token
  `--his-ocean-accent` (giá trị `#1283C3`). Đọc đối chiếu branch
  `r13-baseweb-s4-du-lieu` của slice S4 (chỉ đọc): chuỗi lớp
  focus ở đó giống hệt nền hiện tại, nên assertion mới phải
  khớp cả hai trạng thái trước và sau khi S4 được merge.
- Nguyên nhân hai: bộ quét `dot3354` báo hai âm tiết `co` và
  `quen` trong `docs/round12-s6-workflow.md`. Cả hai đều đúng
  chính tả tại chỗ (`co giãn`, `thói quen`) nên là báo động
  giả, nhưng âm tiết `co` cũng là dạng thiếu dấu rất thường
  gặp của một từ hiển thị phổ biến.
- Nguyên nhân ba: `dot3389` chờ cụm `không nâng mục nào lên`
  trong `docs/livecheck112-plan.md`; câu cập nhật vòng 12 đã
  viết lại thành ý tương đương nhưng làm mất cụm được khóa.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt ba quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Không nới lỏng assertion ring: khóa đúng chuỗi lớp đặc
     hiện hành và thêm assert phủ định cấm chuỗi trong suốt cũ
     quay lại, thay vì chỉ kiểm tra lỏng lẻo sự hiện diện của
     một mảnh lớp.
  2. Không mở allowlist cho `co`/`quen`: allowlist theo âm
     tiết áp dụng toàn cục trên mọi tài liệu, mở cho `co` sẽ
     làm mù bộ quét trước lỗi thiếu dấu thật ở bất kỳ tài liệu
     nào về sau. Chọn sửa câu chữ trong tài liệu vòng 12 sang
     cách diễn đạt tương đương, giữ bộ quét nghiêm như cũ;
     vì vậy `dot3354` không cần sửa.
  3. Khôi phục đúng cụm `không nâng mục nào lên` vào câu cập
     nhật vòng 12, giữ nguyên ý gốc: chưa bằng chứng trực
     tiếp vòng 12 và parent chưa kiểm chứng thì không nâng
     PASS live, không mở cổng xóa Web MVC. Đây là sửa câu
     chữ, không nâng trạng thái thật nào; PASS live vẫn
     0/112 và chưa live vẫn 112/112.
- Không sửa mã nguồn giao diện, không sửa ma trận, không đổi
  định danh hay đường dẫn; diff nằm trọn trong phạm vi được
  giao.

## 3. Development (thực hiện)

- `tests/unit/dot3398-baseweb-viet-dau-a11y.test.ts`: assertion
  `DiagnoseLookup` khóa chuỗi
  `focus:ring-[var(--his-ocean-accent)]` đặc kèm
  `focus-visible:outline-2`, thêm assert phủ định chuỗi trong
  suốt cũ, chú thích ghi rõ chuẩn mới và lý do khớp cả S4.
- `docs/round12-s6-workflow.md`: hai cụm diễn đạt được viết lại
  tương đương (`mẫu khung quản trị thường gặp`, `cấu trúc linh
  hoạt theo bề rộng`), nội dung và tiêu chí giữ nguyên.
- `docs/livecheck112-plan.md`: câu cập nhật vòng 12 khôi phục
  cụm `không nâng mục nào lên PASS live` kèm điều kiện bằng
  chứng trực tiếp và parent kiểm chứng.
- `tests/unit/dot3354-baseweb-docs-guard.test.ts` và
  `tests/unit/dot3389-baseweb-livecheck112-plan.test.ts`:
  không sửa, hai bộ guard giữ nguyên độ nghiêm.

## 4. Testing (kiểm thử)

- Trước khi sửa: 3 file, 3 đỏ / 18 xanh trên 21 kiểm thử.
- Sau khi sửa: chạy targeted đúng ba file
  `dot3398` + `dot3354` + `dot3389` bằng vitest tại chỗ cho
  kết quả 3 file xanh, 21/21 kiểm thử xanh; chạy lại lần cuối
  sau khi ghi tài liệu này (tài liệu mới cũng nằm trong vùng
  quét tiếng Việt của hai bộ guard) vẫn xanh trọn.
- Kiểm tra diff: chỉ các file trong phạm vi, dấu xung đột bằng
  0, không file lạ lọt vào commit; liên kết tượng trưng
  `node_modules` chỉ để chạy kiểm thử tại chỗ và không vào
  commit.

## 5. Review (rà soát sau sửa)

- Assertion ring mới khớp cả nền `fcb9e9ebb` lẫn branch S4, nên
  thứ tự merge S4 và S7 không làm đỏ lại kiểm thử này.
- Bộ quét tài liệu giữ nguyên độ nghiêm: không allowlist mới,
  hai báo động giả được xử lý bằng câu chữ đúng chính tả và
  tương đương về nghĩa.
- Cụm khôi phục trong kế hoạch kiểm tra trực tiếp đúng ý
  không nâng PASS live khi chưa bằng chứng; trạng thái trung
  thực 0/112 không đổi.
- Phần còn lại ngoài slice: sáu đỏ `dot3403` chờ slice S3b;
  slice này chỉ đóng đúng ba đỏ được giao, không tuyên bố toàn
  bộ suite xanh trước khi parent merge cả S3b.

## 6. Publishing (bàn giao)

- Commit local trên branch `r13-baseweb-s7-testdo-docs`, báo
  hash cùng kết quả targeted cho parent; không merge, không
  push, HO71 không đụng. Parent verify rồi mới merge theo quy
  trình chung của vòng 13.

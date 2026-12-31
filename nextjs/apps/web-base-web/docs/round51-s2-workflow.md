# Vòng 51 — slice S2 cập nhật khóa dot3390 web-base-web

- Nền: `1bef334f2` trên `V2.2`, branch
  `dot-r51-baseweb-s2-dot3390`, worktree riêng `~/workspace/wt-r51-s2`.
- Phạm vi duy nhất:
  `tests/unit/dot3390-baseweb-ocean-shell-home.test.ts` và tài liệu
  này. Không sửa `src`, không merge/push, không build, không đụng HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.

## 1. Planning

Vòng 50 S3 đổi 13 control trang chủ từ
`focus-visible:outline-none` chỉ kèm ring sang outline đặc 2px
`#003087` lệch ngoài 2px (tiêu điểm không biến mất ở
forced-colors), và ghi residual: khóa cũ dot3390 dòng 78 còn khóa
nguyên chuỗi `outline-none` của thẻ chỉ số, chờ cập nhật khi hợp
nhất. Slice này đóng residual đó và rà toàn bộ khóa còn lại trong
file xem chuỗi nào khác đã bị thay thế (superseded).

## 2. Review kế hoạch

Senior tự duyệt: chỉ cập nhật khóa kiểm thử theo sự thật hiện tại
của `src/app/page.tsx`, không xóa assertion lặng lẽ, không sửa mã
nguồn, không đổi nghiệp vụ/API/nhãn. Chuỗi mới lấy nguyên văn từ
`docs/round50-s3-workflow.md` mục 2 và đối chiếu trực tiếp trong
`src/app/page.tsx` (xuất hiện đúng 1 lần ở thẻ chỉ số). Kèm một
khóa âm `home` không còn `focus-visible:outline-none` để chuỗi cũ
không quay lại lặng lẽ; guard vòng 50 S3 đã khóa số lượng 13
control nên không tạo thêm tệp guard trùng lặp vòng 51.

## 3. Development

- `tests/unit/dot3390-baseweb-ocean-shell-home.test.ts`: thay khóa
  dòng 78
  `hover:border-[#003087] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2`
  bằng
  `hover:border-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2`,
  thêm khóa âm chống chuỗi cũ, cập nhật chú thích đầu tệp ghi rõ
  lần cập nhật vòng 51 S2.
- Rà toàn file: 8 test còn lại (tương phản AA mẫu 3, thanh trên/menu
  ngang không sidebar, vòng focus Shell, full màn hình, thẻ trắng
  viền xám, biểu đồ, logic dữ liệu/API) vẫn đúng với mã hiện tại —
  bằng chứng: trước khi sửa chỉ đúng 1/9 test đỏ tại dòng 78, còn
  lại xanh; không chuỗi khóa nào khác đã bị thay thế. Ghi nhận
  trung thực ngoài phạm vi: `src/components/Shell.tsx` còn 8 chỗ
  `focus-visible:outline-none` kèm ring và chưa có outline đặc —
  slice này không sửa `src` và không khóa trạng thái đó vào test;
  đề xuất slice a11y riêng cho Shell nếu parent muốn đóng nốt họ
  lỗi forced-colors.

## 4. Testing

- Trước khi sửa: dot3390 đỏ đúng 1 assertion (dòng 78), 8/9 pass —
  khớp residual vòng 50 S3 đã ghi.
- Sau khi sửa: dot3390 xanh 9/9; chạy kèm guard a11y liên quan
  `round42-s4-a11y`, `round45-s3-a11y`, `round49-s3-a11y`,
  `round50-s3-a11y` xanh toàn bộ (số liệu cụ thể trong báo cáo
  commit của slice).
- Không build, không đăng nhập thật, không POST thật trong slice
  này; `node_modules` trong worktree là symlink mượn từ cây chính
  để chạy vitest, không nằm trong commit.

## 5. Review kết quả

Đối chiếu diff: chỉ hai tệp trong phạm vi (test dot3390 + tài liệu
này), không assertion nào bị xóa — một khóa được cập nhật theo
chuỗi mới và một khóa âm được thêm. Residual Shell nêu ở mục 3 là
việc của slice a11y `src` riêng, không tự nâng mục ma trận nào.

## 6. Publishing

Worker chỉ commit trên branch `dot-r51-baseweb-s2-dot3390`;
parent verify, merge/push và xóa branch sau hợp nhất. Ma trận mục
và số vòng review báo cáo tách bạch như thường lệ.

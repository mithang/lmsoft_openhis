# Vòng 70 S2 — giao diện mẫu 3 web-base-web (ServerPagedBrowse, ChargeFeeBrowse)

Quy trình bắt buộc: Planning → Review → Development → Testing → Review →
Publishing. Slice này chỉ commit trên branch `dot-r70-baseweb-s2-ui` nền
`f38561ccd`, không merge/push (Publishing thuộc parent), không đụng
HO71, không đăng nhập, không ghi dữ liệu, không đụng `Shell.tsx`.

## Planning

- Phạm vi được giao: chọn component chưa đồng bộ mẫu 3, khác vòng 69
  (OrgsClient/SystemAppsClient/TopOrgsClient đã làm), không đụng
  `Shell.tsx`; test mới `tests/unit/round70-s2-ui.test.ts`, tài liệu
  này; được cập nhật test cũ khóa style cũ nếu chính thay đổi này làm
  stale, ghi rõ từng tệp.
- Chuẩn mẫu 3 đã chọn: thanh trên xanh đậm, menu ngang, không thanh
  bên; nội dung trắng trải hết chiều ngang, vạch trái/trên một xanh
  `#003087`, đỏ chỉ cho lỗi thật, không gradient/xám phủ khối/nền
  màu/căn giữa/cụm giữa, tiếng Việt có dấu đầy đủ.
- Chọn cặp duyệt chỉ-đọc đối xứng `ServerPagedBrowse.tsx` +
  `ChargeFeeBrowse.tsx` (ChargeFeeBrowse dùng lại ServerPagedBrowse cho
  hạng mục của nhóm đã chọn) vì còn nhiều lệch thật, trong khi
  Mau3Alert/Mau3States đã trắng vạch trái căn trái từ các vòng trước.

## Review (senior tự duyệt, ghi quyết định)

Kết quả rà soát trên nền `f38561ccd`:

- Lệch thật còn sót, sửa trong vòng này:
  - Khung bảng cả hai còn `w-full max-w-full` mâu thuẫn, chưa bo nhỏ,
    chưa căn trái tường minh.
  - Khung gốc, biểu mẫu tìm, vùng kết quả, dòng đếm kết quả, hàng nút
    và thanh phân trang chưa khai trắng hết ngang căn trái
    (`min-w-0 max-w-none bg-white text-left`); dòng đếm còn
    `max-w-full`.
  - Biểu mẫu tìm và panel hạng mục còn `rounded-none`, chưa có vạch
    trái một xanh như hộp trạng thái/panel chi tiết các vòng trước.
  - Hộp gợi ý "chọn nhóm" của ChargeFeeBrowse còn viền đứt
    `border-dashed`, bo `rounded-none`.
  - Nút chính/phụ của ChargeFeeBrowse thiếu `!rounded-sm shadow-none`
    như ServerPagedBrowse; ô tìm nhóm thiếu `shadow-none`.
- Không còn nền xám tĩnh phủ khối, không gradient, không màu lạ, không
  đỏ trong hai tệp (lỗi thật do Mau3ErrorState dùng chung vẽ, ngoài
  phạm vi). Xám `#f0f4f5` còn lại đúng chỗ mẫu 3 đã khóa ở vòng 50/65:
  đầu bảng, di chuột nút/dòng bảng, dòng chứa tiêu điểm, nút phân
  trang biên bị khóa. Quyết định: giữ nguyên, không gỡ xám đầu bảng/di
  chuột để tránh lệch mọi lưới còn lại của portal.
- Căn giữa còn lại chỉ là nhãn trong nút bấm 44px (`justify-center`),
  không phải hộp trạng thái hay cụm nội dung; giữ nguyên đích chạm.

## Development

- Cả hai component (đối xứng nhau, chỉ trình bày):
  - Khung gốc, biểu mẫu tìm, phần trong biểu mẫu (đoạn giới thiệu/lưới
    điều kiện/nhãn/gợi ý), vùng kết quả, dòng đếm, hàng nút, thanh
    phân trang về `w-full min-w-0 max-w-none bg-white text-left`.
  - Biểu mẫu tìm thêm vạch trái một xanh `#003087`, bo `rounded-sm`.
  - Khung bảng bỏ `max-w-full`, về `min-w-0 max-w-none`, bo
    `rounded-sm`, thêm `text-left`; giữ nguyên cuộn ngang, nhãn truy
    cập, `data-testid`, xám đầu bảng/di chuột và khử khung lồng của
    AppTable dùng chung.
- ChargeFeeBrowse thêm: đầu mục "Nhóm thu phí" trắng hết ngang căn
  trái; panel hạng mục và hộp gợi ý chọn nhóm vạch trái một xanh, bo
  nhỏ, hết viền đứt; nút chính/phụ bo nhỏ khử bóng như
  ServerPagedBrowse; ô tìm nhóm khử bóng; dòng đếm ngắt chữ dài như
  ServerPagedBrowse.
- Không đổi điều kiện hiện, câu chữ hiển thị, API, logic
  tải/lọc/phân trang/chọn nhóm, phân quyền hay dữ liệu.

Test cũ cập nhật vì chính thay đổi này làm stale (ghi rõ, không nới
lỏng khóa):

- `tests/unit/round21-s3-premium.test.ts`: tiêu đề đầu mục trắng căn
  trái; panel hạng mục/hộp gợi ý vạch trái bo nhỏ, hết viền đứt (đổi
  cả tên test "khung đứt" thành "hộp vạch trái").
- `tests/unit/round35-s3-mau3-bang.test.ts`: khung bảng/khung gốc hai
  khung duyệt bỏ `max-w-full`; BaseCrudClient ngoài phạm vi vòng 70
  giữ khóa khung cũ riêng.
- `tests/unit/round36-s5-tables.test.ts`: như trên cho
  ServerPagedBrowse, thêm lưới điều kiện trắng hết ngang; lưới CRUD
  giữ khóa cũ riêng.
- `tests/unit/round60-s2-ui.test.ts`: hộp gợi ý hết viền đứt.
- `tests/unit/round67-s3-a11y.test.ts`: vùng kết quả hai component
  trắng hết ngang căn trái, giữ nguyên viền tiêu điểm `focus:`.

## Testing

- Test mới `tests/unit/round70-s2-ui.test.ts` viết trước, chạy đỏ trên
  nền chưa sửa: 7 failed / 0 passed; sau khi sửa: 7/7 passed.
- Chạy targeted cụm 49 tệp test liên quan hai component (gồm test
  mới): 336 passed, 9 failed — cả 9 đều đỏ sẵn trên nền (đối chiếu
  bằng cách chạy cùng cụm trên cây chưa sửa: 10 đỏ sẵn ngoài test mới
  đỏ 7/7, vòng này không thêm test đỏ nào và một mục allowlist của
  dot3398 hết stale nhờ tài liệu/test mới).
- `tsc --noEmit -p tsconfig.json`: thoát 0, không lỗi.

## Review sau sửa

- Rà lại diff: chỉ hai tệp component được giao, test mới, tài liệu này
  và năm test cũ liệt kê ở trên. Không gradient, không màu lạ, không
  đỏ trang trí, không `text-center`/`mx-auto`/viền đứt, không bóng
  nặng.
- Tiếng Việt hiển thị giữ nguyên câu chữ có dấu; chú thích và tài
  liệu mới viết có dấu đầy đủ.

## Publishing

- Một commit duy nhất trên branch `dot-r70-baseweb-s2-ui` cho parent
  kiểm tra, hợp nhất và đẩy; worker không merge/push, không xóa
  branch, không build.

## Residual trung thực

- Chưa kiểm trực tiếp trên trình duyệt trong slice này (không đăng
  nhập theo phân công): web-checker xác nhận máy tính và điện thoại
  sau khi parent hợp nhất, gồm biểu mẫu tìm/panel vạch trái, bảng hết
  ngang không tràn ngang ngoài vùng cuộn bảng.
- Trạng thái tải/lỗi và rỗng trong bảng do Mau3States/AppTable dùng
  chung vẽ, ngoài hai tệp được giao nên không sửa tại đây.
- Xám đầu bảng/di chuột `#f0f4f5` giữ nguyên có chủ đích theo mẫu 3
  vòng 50/65; nếu parent muốn bỏ hẳn xám này phải là quyết định toàn
  portal, không làm lệch riêng hai màn hình.
- Test đỏ sẵn trên nền `f38561ccd` trong cụm liên quan (kiểm chứng
  bằng cách chạy cùng cụm trên cây chưa sửa): `dot-r22-s4-a11y` (2),
  `dot-r52-baseweb-s6-form-dialog` (1),
  `dot3380-baseweb-premium-tables-forms` (1),
  `dot3398-baseweb-viet-dau-a11y` (1 còn lại), `round35-s3-mau3-bang` mục giữ
  nguyên CRUD (1), `round36-s5-tables` mục giữ nguyên logic (1),
  `round40-s4-a11y` (1), `round53-s4-a11y` (1). Ngoài phạm vi hai tệp
  vòng 70, không sửa trong slice này.

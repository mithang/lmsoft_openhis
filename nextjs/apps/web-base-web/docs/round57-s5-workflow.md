# Vòng 57 — S5: tiếng Việt có dấu + 0 CJK (components, CSS content, icon.svg, toàn src)

Nền: V2.2 `6ce914557`. Nhánh: `dot-r57-baseweb-s5-diacritics`.
Phạm vi: audit chuỗi hiển thị trong `src`, chỉ sửa chuỗi hiển
thị thiếu dấu nếu có lỗi thật, cộng guard
`tests/unit/round57-s5-diacritics.test.ts`. Không đổi mã định
danh/khóa/route, không đụng `Shell.tsx`, `globals.css`,
`src/lib/**`, tệp của S1–S4/S6, HO71; không hợp nhất, không
đẩy mã, không `next build`, không đăng nhập thật.

## 1. Planning

- Toàn `src` 169 tệp (95 `.ts` + 70 `.tsx` + `globals.css` +
  `icon.svg` + `favicon.ico` + `apple-icon.png`) quét CJK mở
  rộng (gồm Hangul, kana, toàn chiều rộng, mặt phẳng bổ sung),
  ký tự ẩn/điều khiển, U+FFFD và chuẩn NFC.
- Bề mặt khóa riêng vòng này là phần các vòng 47–51 chưa khóa
  riêng và vừa đổi ở vòng 52–56: 18 tệp `src/components/**`
  (thuộc tính `aria-label/title/placeholder/alt` 58 lượt/57
  dạng phân biệt, khóa nhãn 106 lượt/101 dạng, mẫu nội suy
  nhãn 33 dạng phân biệt kể cả mẫu lồng nhau và chuỗi dự phòng
  có dấu trong nội suy như `'đang chọn'`, chữ JSX 166 lượt/131
  dạng, `setError/friendlyErrorMessage` và `return` nhãn trạng
  thái), `content` trong `globals.css` và `title/desc` của
  `icon.svg`.
- Đối chiếu: âm tiết tiếng Việt gần như luôn mang dấu khi viết
  đúng (vòng 57 bổ sung `tai/cap/nhat` — tải/cập/nhật — so với
  vòng 51), cụm hành chính/y tế rõ nghĩa khi thiếu dấu, từ mượn
  giao diện mở rộng (`retry/refresh/export/import/print/
  download/upload/confirm/filter/close/view/details/total/
  results` và nhóm tổ chức/y tế), đặt dấu thanh kiểu cũ trên
  `oa/oe`, tồn kho ASCII đúng hiện trạng theo từng loại trích
  xuất. Nội suy `${...}` và tên riêng/thuật ngữ (`Viet HIS`,
  `Base Web`, `BHYT`, `API`, `HTTP`, `Excel`, `SSO`, `Email`,
  `Fax`, `WeChat`) được loại trước khi đối chiếu.

## 2. Review (senior tự approve)

Audit thật cho **0 chuỗi hiển thị thiếu dấu, 0 CJK, toàn src
đã NFC** nên **không sửa chuỗi hiển thị nào** ở vòng này
(0 chuỗi sửa). Phần ASCII còn lại đều có lý do và được khóa
theo tồn kho, không sửa bừa tên riêng/mã kỹ thuật:

- Nhãn components ASCII (4 dạng): `Email`, `Fax` (thuật ngữ
  chuẩn), `Khoa` (âm tiết hợp lệ không dấu), `WeChat` (tên
  riêng trường gốc của cơ sở). Chữ JSX ASCII (3 dạng):
  `Trang sau`, `Xem` (âm tiết hợp lệ không dấu), `VH` (huy
  hiệu thương hiệu, `aria-hidden`). Thuộc tính/mẫu/thông
  điệp/`return`: 0 ASCII. Câu dài không dấu duy nhất được
  phép là dòng thương hiệu `Viet HIS — Base Web` — hai tên
  riêng, không phải câu tiếng Việt.
- 33 giá trị `note` trong `Shell.tsx` (`Home/Default`,
  `SysUser`, `Organize/Details`, `BaseData/GetMedicineList`…)
  là mã controller/action gốc để đối chiếu, **không hiển
  thị**: không nơi nào trong `Shell.tsx` đọc `.note`. Guard
  khóa đúng tồn kho 33 giá trị và khẳng định `.note` không
  được đọc; nếu sau này hiển thị `note` thì phải Việt hoá
  hoặc rà lại guard, không lặng lẽ hiện mã tiếng Anh. Nhãn
  menu đi kèm đều có dấu, trừ `Khoa`.
- `globals.css`: `content` chỉ có `''` (6 chỗ) và `none`
  (4 chỗ), không `attr()`/`url()` để lách chữ hiển thị.
  `icon.svg`: `title`/`desc` đều có dấu đầy đủ.
- **Lỗi guard cũ đỏ sẵn trên nền này (không phải chuỗi hiển
  thị, ngoài phạm vi S5):** guard vòng 47 đỏ 1 mục và vòng 48
  đỏ 2 mục. Nguyên nhân đã xác minh: (1) regex hostname
  trong `src/lib/csrf.ts` chứa dấu nháy đơn nên bộ quét
  literal cũ trích nhầm đoạn mã thành câu và báo từ mượn
  `number`; (2) một ký tự NUL literal trong
  `` `${scopeKey}<NUL>${normalizedCode}` `` ở
  `src/lib/base-api.ts` làm dấu phân cách khóa nội bộ, không
  hiển thị. Vòng 57 không sửa `src/lib` (phạm vi S1/S4) và
  không sửa guard cũ; thay vào đó guard mới trích xuất theo
  ngữ cảnh hiển thị (regex không bị trích thành nhãn — có
  mẫu tự chứng minh) và khóa tồn kho ký tự ẩn toàn `src`
  đúng 1 NUL đó, để ký tự ẩn mới ở bất cứ đâu cũng đỏ.
  Parent/S4 nên đổi NUL literal thành escape `'\u0000'` khi
  chạm tệp, và cân nhắc sửa bộ quét vòng 47/48 để bỏ qua
  regex literal.

## 3. Development

Chỉ thêm `tests/unit/round57-s5-diacritics.test.ts` (10 kiểm
tra) và tài liệu này. Không đổi chuỗi hiển thị, mã định danh,
khóa, route hay tệp của slice khác. Symlink `node_modules`
chỉ để chạy kiểm tra tại chỗ, không đưa vào commit.

## 4. Testing

Targeted vitest: guard vòng 57 (10/10) cùng guard vòng
49/50/51 (22/22) — tổng 32/32 PASS. Guard vòng 47/48 vẫn đỏ
đúng 1/2 mục như trên nền gốc vì hai nguyên nhân ngoài phạm
vi nêu ở mục 2 (đã chạy để xác minh, không phải hồi quy của
vòng này). Không `next build`, không đăng nhập thật.

## 5. Review

Quét lại: 0 vi phạm hiển thị, tồn kho ASCII/`note`/`content`
CSS/ký tự ẩn không stale, diff chỉ gồm tệp kiểm tra và tài
liệu của S5.

## 6. Publishing

Commit local trên nhánh `dot-r57-baseweb-s5-diacritics` cho
parent verify/hợp nhất. Không hợp nhất, không đẩy mã, HO71
không đụng.

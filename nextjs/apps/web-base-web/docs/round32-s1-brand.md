# Vòng 32 S1 web-base-web — thương hiệu thanh bên bị cắt "Viet H…"

Nền V2.2 `1724b0198`, nhánh `dot-r32-baseweb-s1-brand`,
worktree `~/workspace/wt-r32-s1`. Không merge/push, không đụng
HO71, không login, không POST, không build Next.

## 1. Planning

Web-checker vòng 31 quan sát trên web thật: thương hiệu thanh
bên máy tính hiện "Viet H…" thay vì "Viet HIS — Base Web".
Truy nguyên nhân đo được trong `Shell.tsx`: thanh bên máy tính
rộng 288px (`lg:w-72`); hàng thương hiệu gồm đệm ngang 32px,
biểu tượng 44px, hai khoảng `gap-3` (24px) và huy hiệu "Cổng
quản trị" `shrink-0` khoảng 115px, nên cột chữ chỉ còn khoảng
73px và lớp `truncate` cắt tên cổng thành dấu ba chấm. Trên
điện thoại hẹp huy hiệu vốn ẩn (`hidden sm:block`) nên lỗi lộ
rõ nhất ở máy tính/máy tính bảng — đúng nơi thanh bên cố định.

Senior tự phê duyệt (mẫu khung quản trị HIS/EMR: thương hiệu là
điểm neo nhận diện, không bao giờ cắt cụt; huy hiệu vai trò là
thông tin phụ, xếp dưới tên cổng): bỏ huy hiệu khỏi hàng ngang,
đưa xuống dòng riêng dưới dòng phụ trong cùng cột chữ
(`sm:inline-flex w-fit`, vẫn ẩn dưới `sm` như cũ); tên thương
hiệu bỏ `truncate`, dùng `break-words` kèm `title` đầy đủ nên
hiển thị trọn ở mọi bề rộng và mức phóng to, không phụ thuộc
dấu ba chấm; dòng phụ cũng `break-words`. Sau sửa cột chữ máy
tính rộng khoảng 200px (288 − 32 − 44 − 12), đủ cho tên cổng
một dòng, và vẫn xuống dòng an toàn khi phóng to 200%. Giữ
premium ocean xanh biển + trắng nghiêm túc, đích chạm thương
hiệu `min-h-[44px]` + biểu tượng 44×44px, nhãn đọc màn hình và
vòng focus giữ nguyên, tiếng Việt có dấu. Không đổi menu,
route, logic phiên hay nghiệp vụ. DOD: test đỏ trước, targeted
xanh, hồi quy Shell xanh (trừ fail có từ nền, chứng minh riêng),
tsc toàn app xanh nếu RAM cho phép.

## 2. Review (kế hoạch)

Phạm vi đúng ba tệp: `src/components/Shell.tsx` (khối thương
hiệu + chú thích nguyên nhân), test mới
`tests/unit/round32-s1-brand.test.ts`, tài liệu này. Không sửa
`globals.css` (quy tắc `.his-brand a { overflow-wrap: anywhere }`
đã hỗ trợ xuống dòng), không nới thanh bên (288px là chuẩn khung
quản trị, nới sẽ ăn bề ngang nội dung), không giảm cỡ chữ tên
cổng (18px bold là điểm neo premium), không bỏ huy hiệu (mất
thông tin vai trò cổng). Phương án ellipsis + title đơn thuần bị
loại: tên cổng vẫn không đọc được trọn trên màn hình.

## 3. Development

- `Shell.tsx`: tên thương hiệu
  `block break-words … text-white` kèm
  `title="Viet HIS — Base Web"`; dòng phụ "Quản trị dữ liệu cơ
  sở" thêm `break-words`; huy hiệu "Cổng quản trị" chuyển vào
  cột chữ dưới dòng phụ với `mt-2 hidden w-fit … sm:inline-flex`
  (bỏ `shrink-0`/`sm:block` của hàng ngang). Màu giữ nguyên:
  tên trắng, dòng phụ `#C2DCEC`, huy hiệu `#EAF4FA` trên nền
  trắng 10% phủ gradient `#073B5C→#0A4D73`.
- Test mới khóa: không còn `truncate` ở tên thương hiệu, có
  `title` đầy đủ, thứ tự tên → dòng phụ → huy hiệu trong cột
  chữ, đích chạm 44px, tương phản AA tính bằng công thức WCAG
  trên cả hai đầu gradient, tiếng Việt có dấu.

## 4. Testing

- Test đỏ trước khi sửa: 3 fail (thiếu `title`/`break-words`,
  huy hiệu còn cùng hàng `sm:block`, dòng phụ chưa
  `break-words`), 2 pass (đích chạm/focus, tương phản).
- Sau sửa: targeted `round32-s1-brand` xanh 5/5.
- Hồi quy Shell + kề bên (round29-s1, dot3357, dot3379,
  dot3390, dot3396, dot3422, round13-s1, round31-s1,
  round28-s4-a11y, kèm targeted): 78 pass, 3 fail/81. Ba fail
  (dot3396 hero đăng nhập slate, dot3422 + round13-s1 lớp CSS
  màu ngoài bảng) đã chứng minh có từ nền: stash thay đổi
  Shell rồi chạy lại đúng ba tệp đó trên nền `1724b0198` vẫn
  fail y hệt 3/31, sau đó khôi phục thay đổi. Không phải hồi
  quy của slice này; không sửa ngoài phạm vi.
- `tsc --noEmit -p tsconfig.json` toàn app xanh (exit 0, heap
  1024MB). Không build Next, không login, không POST.
- Tương phản tính tay + khóa trong test: tên trắng trên
  `#073B5C` 11,74:1 và `#0A4D73` 9,04:1; dòng phụ `#C2DCEC`
  8,24:1 / 6,35:1; huy hiệu `#EAF4FA` trên nền pha trắng 10%
  (`#204F6C`/`#225F81`) 7,85:1 / 6,23:1 — đều trên AA 4,5:1
  cho chữ nhỏ.

## 5. Review (kết quả)

Đối chiếu DOD: tên cổng không còn đường cắt cụt nào trong khối
thương hiệu (không `truncate`, cột chữ `min-w-0 flex-1` +
`break-words`, `.his-brand a` đã có `overflow-wrap: anywhere`);
huy hiệu không còn tranh bề ngang với tên cổng; khối thương
hiệu cao thêm khoảng một dòng huy hiệu từ `sm` trở lên, thanh
bên máy tính tự cuộn (`lg:overflow-y-auto`) nên không đẩy mất
nội dung, điện thoại dưới `sm` giữ nguyên chiều cao cũ. Residual
trung thực: chưa chụp màn hình live trong slice này (không
login theo lệnh slice) — web-checker live của vòng cần xác nhận
thanh bên máy tính hiện trọn "Viet HIS — Base Web" kèm huy hiệu
dưới dòng phụ, và điện thoại không tràn ngang. Ba fail hồi quy
có từ nền nêu ở mục 4 vẫn chờ slice đúng phạm vi xử lý.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r32-baseweb-s1-brand`;
parent review, merge, push và xóa nhánh sau merge. Không commit
symlink `node_modules`/`.env.local` (symlink chỉ để chạy
test/tsc trong worktree, `git status` không ghi nhận).

# Vòng 72 web-check — sửa build lint envelope-strip

Build production standalone trên nền V2.2 `7a4b2caeb` đỏ ở
bước lint: `src/lib/envelope-strip.ts:251` dùng regex khoảng
ký tự điều khiển U+0000–U+001F/U+007F, bị rule
`no-control-regex` chặn (lỗi thật trên nền, vòng 71 S4 thêm
regex này khi chốt khóa đệm trắng/điều khiển).

Sửa tối thiểu đúng gốc, không né lint: thêm helper
`hasControlChar` quét `charCodeAt` (mã ≤ 0x1f hoặc bằng
0x7f) cạnh `hasLoneSurrogate` cùng phong cách, thay regex
bằng `hasControlChar(k)`. Tập ký tự bị chặn giữ nguyên
tuyệt đối: khóa chứa ký tự điều khiển vẫn ném `TypeError`,
khóa hợp lệ/khóa map có khoảng trắng trong/ký tự biên
U+007E, U+0080 giữ nguyên. Không thêm `eslint-disable`.

Kiểm chứng: `tests/unit/round72-webcheck-buildfix.test.ts`
(guard tĩnh cấm regex/disable quay lại + hành vi biên), chạy
cùng test envelope vòng 69–71, ESLint file sửa, `tsc
--noEmit`, rồi build lại production standalone và web-check
live 21 màn trong cùng lượt (báo cáo ở thư mục bằng chứng
`verify-baseweb-r72-webcheck`).

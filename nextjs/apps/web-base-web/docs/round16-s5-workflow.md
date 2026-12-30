# Vòng 16 slice S5 — Tiếng Việt có dấu, ký tự CJK hiển thị và chống báo nhầm (web-base-web)

- **Nền:** `V2.2` tại `146084352`, nhánh `dot-r16-baseweb-s5-diacritics`,
  cây làm việc riêng `~/workspace/wt-r16-s5`.
- **Phạm vi duy nhất:** rà soát toàn bộ chuỗi hiển thị của
  `web-base-web` (tiếng Việt thiếu dấu, ký tự CJK hiển thị, từ mượn
  tiếng Anh chưa Việt hoá mà bộ guard cũ bỏ sót), sửa chuỗi hiển thị
  thiếu dấu, khóa guard chống báo nhầm và chống bỏ sót, kiểm thử
  đích, tài liệu này. Không đổi định danh, khóa, đường dẫn, trường
  giao diện lập trình hay lớp định kiểu; không dựng bản nặng, không
  đăng nhập trực tiếp, không hợp nhất, không đẩy mã, không đụng HO71.

## 1. Planning (lập kế hoạch)

Quy tắc đứng: toàn bộ nội dung tiếng Việt hiển thị phải có dấu đầy
đủ, không còn ký tự CJK hiển thị, thuật ngữ nghiệp vụ Việt Nam như
các hệ thống thông tin bệnh viện trong nước (FPT eHospital, VNPT
HIS, Viettel HIS) và nguyên tắc nhãn chữ rõ của Bahmni/OpenMRS,
Epic/Oracle Health đã chốt ở `docs/ux-redesign-senior-approve.md`.

Hiện trạng đo trên nền `146084352`:

- Guard hiện có chưa phủ hết: `dot3419` chỉ quét `src/app` (85 tệp,
  loại `layout.tsx`), `dot3398` quét toàn `src` nhưng với danh sách
  cụm cũ, thiếu các cụm mới của `dot3419` và thiếu các cụm dễ thiếu
  dấu như “sử dụng”, “nội dung”, “chức năng”, “thời gian”, “hướng
  dẫn”, “liên hệ”, “trang chủ”, “sao lưu”, “khôi phục”, “tải xuống”,
  “phiên bản”. Thành phần dùng chung (`src/components`) và thư viện
  (`src/lib`) vì vậy chưa được khóa bằng danh sách mới nhất.
- Cả hai guard đều bỏ sót từ mượn tiếng Anh chưa Việt hoá trong câu
  hiển thị: vòng 15 slice S5 đã Việt hoá “Menu theo vai trò” ở trang
  chủ và ghi rõ còn một chỗ ở `src/app/api/connection-status` để
  slice sở hữu sửa; rà soát vòng này còn thấy “menu” trong thông báo
  lỗi `src/app/api/menu`, trong băng cảnh báo trang chủ và từ
  “field” mở đầu sáu thông báo kiểm tra dữ liệu ở `src/lib`.
- Quét mở rộng trên nền: 151 tệp `.ts/.tsx/.svg` trong toàn `src`
  (gồm `layout.tsx`, `middleware.ts`, `src/components`, `src/lib`),
  0 chuỗi thiếu dấu theo danh sách mở rộng, 0 ký tự CJK trong `src`,
  `public` và `globals.css` (các thuộc tính `content` đều rỗng).

Tiêu chí hoàn thành đo được: guard mới quét đủ 151 tệp của `src`
cộng `globals.css` và `public`; 0 thiếu dấu, 0 CJK, 0 từ mượn
“menu/field” trong câu hiển thị; bộ quét tự chứng minh bắt được mẫu
sai và bỏ qua mẫu đúng/kỹ thuật; danh sách cho phép không cũ; kiểm
thử đích xanh; khác biệt mã chỉ gồm chuỗi hiển thị, kiểm thử mới và
tài liệu này.

## 2. Review (rà soát kế hoạch — senior tự phê duyệt)

Quyết định của senior, tự phê duyệt và ghi tại đây:

1. **Việt hoá đúng bốn họ chuỗi hiển thị, không đổi khóa.** “Menu
   theo vai trò” thành “Danh mục theo vai trò” ở trạng thái kết nối
   (khóa `id: 'menu'` giữ nguyên), “menu hiển thị … menu cố định”
   thành “danh mục hiển thị … danh mục cố định”, thông báo lỗi
   “Không lấy được menu theo vai trò” thành “… danh mục theo vai
   trò”, băng cảnh báo trang chủ “menu theo vai trò” thành “danh mục
   theo vai trò”, và sáu thông báo kiểm tra dữ liệu mở đầu “field …”
   thành “Trường …” (riêng “field menu” thành “Trường danh mục”).
   Tên riêng “Viet HIS”, “Base Web”, “BaseAPI”, viết tắt chuẩn
   “BHYT”, “ICD-10”, “API”, “HTTP”, “SSO” và từ mượn đã thành thuật
   ngữ chuẩn “email”, “web” (trang web, nền tảng web) giữ nguyên.
2. **Chống báo nhầm là một nửa của guard.** Trước khi đối chiếu phải
   làm sạch: chú thích mã, đường dẫn và đoạn đường dẫn có gạch nối,
   lớp định kiểu (chuỗi trong `className`/`class` và mã lớp có gạch
   nối như `his-menu-group`, `text-base`), định danh viết liền hoa
   thường (`fieldName`, `SysMedicine_GetGridJson`), viết tắt toàn
   hoa, biểu thức nội suy `${...}`, địa chỉ mạng và chuỗi khóa một
   từ (`id: 'menu'` là khóa, không phải câu hiển thị). Từ mượn chỉ
   bị bắt khi đứng riêng trong chuỗi nhiều từ hoặc văn bản giao diện.
3. **Chống bỏ sót là nửa còn lại.** Guard vòng 16 phủ toàn `src`
   thay vì chỉ `src/app`, gộp danh sách cụm mới nhất của `dot3419`
   với các cụm bổ sung ở mục 1, và thêm kiểm tra từ mượn
   “menu/field”. Guard cũ giữ nguyên để không làm yếu lịch sử kiểm
   chứng; guard mới là lớp khóa chặt hơn ở trên.
4. **Không sửa ghi chú mã và tài liệu cũ chỉ vì chứa từ “menu”.**
   Chú thích không hiển thị cho người dùng; đổi chúng gây nhiễu khác
   biệt và rủi ro xung đột với các slice song song mà không tăng
   chất lượng hiển thị.

## 3. Development (phát triển)

Sửa chuỗi hiển thị theo quyết định 1 tại:
`src/app/api/connection-status/route.ts`,
`src/app/api/menu/route.ts`, `src/app/page.tsx`,
`src/lib/baseapi.ts` (bốn thông báo), `src/lib/catalog.ts` (một
thông báo), `src/lib/users.ts` (một thông báo). Đồng thời sửa một
báo nhầm có sẵn trên nền: `docs/round13-s5-workflow.md` trích nguyên
văn ví dụ gõ không dấu khiến guard `dot3398` (quét cả `docs`) đỏ sẵn
trên nền; viết lại thành mô tả có dấu, giữ nguyên nghĩa, không nới
guard. Thêm kiểm thử guard
`tests/unit/dot-r16-s5-diacritics.test.ts` quét toàn `src` cộng
`globals.css` và `public`, tự chứng minh bắt mẫu thiếu dấu, ký tự
CJK và từ mượn, đồng thời bỏ qua mẫu đúng, lớp định kiểu, đường
dẫn, định danh, khóa một từ và tên riêng trong danh sách cho phép.

## 4. Testing (kiểm thử)

Chạy kiểm thử đích của tệp guard mới cùng các guard tiếng Việt liên
quan (`dot3419`, `dot3392`, `dot3398`) và kiểm thử premium vòng 15
slice S5 bằng vitest, không dựng bản nặng và không đăng nhập.

## 5. Review (rà soát sau kiểm thử)

Kết quả thật: guard mới quét 151 tệp `.ts/.tsx/.svg` của toàn `src`
cộng `globals.css` và `public`, 0 thiếu dấu, 0 ký tự CJK, 0 từ mượn
“menu/field” trong câu hiển thị; danh sách cho phép không cũ; bộ
quét tự chứng minh bắt mẫu sai và bỏ qua khóa một từ, mã lớp, đường
dẫn, định danh, tên riêng. Kiểm thử đích xanh: guard vòng 16 S5
(6 kiểm thử), `dot3419` (5), `dot3392` (4), `dot3398` (9, đỏ sẵn
trên nền vì ví dụ trích dẫn ở tài liệu vòng 13, đã sửa ở mục 3),
premium vòng 15 slice S5 (12) — tổng 36 kiểm thử đạt. Khác biệt mã
chỉ gồm chuỗi hiển thị ở sáu tệp nguồn, một dòng tài liệu vòng 13,
kiểm thử guard mới và tài liệu này; không đổi định danh, khóa
`id: 'menu'`, đường dẫn hay trường giao diện lập trình.

## 6. Publishing (công bố)

Commit local trên nhánh `dot-r16-baseweb-s5-diacritics` cho parent
rà soát và hợp nhất; không tự hợp nhất, không đẩy mã, HO71 không
đụng.

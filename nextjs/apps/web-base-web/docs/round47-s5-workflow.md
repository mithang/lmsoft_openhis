# Vòng 47 — audit tiếng Việt có dấu và CJK (slice S5)

- Nền: `00ea8cbcc` trên `V2.2`, branch
  `dot-r47-baseweb-s5-diacritics`, worktree riêng
  `~/workspace/wt-r47-s5`.
- Phạm vi duy nhất của slice S5: audit tiếng Việt có dấu và
  ký tự CJK trong chuỗi hiển thị của `web-base-web`, sửa
  chuỗi thiếu dấu thật nếu có, guard tests và tài liệu của
  mình. Không sửa mã định danh, khóa, route hay logic nghiệp
  vụ; không đăng nhập thật; không dựng bản dựng nặng; không
  hợp nhất (merge); không đẩy mã (push); không đụng HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Tách bạch hai con số: ma trận mục giữ nguyên **112/112
  mục** PASS live trên mẫu số hiệu lực 112 mục; vòng review
  đang thực hiện là **47/100**. Số mục không thay thế số
  vòng và số vòng không làm thay đổi số mục. Slice này không
  tự nâng mục nào và không tự chốt vòng 47, parent kiểm
  chứng trước khi chốt chính thức.

## 1. Planning (kế hoạch)

- Quét toàn bộ `src`: 166 tệp gồm 93 tệp `.ts`, 69 tệp
  `.tsx`, `icon.svg`, `globals.css`, `favicon.ico` và
  `apple-icon.png`, cộng thư mục `public`.
- Trích mọi chuỗi literal và chữ JSX ngoài chú thích, gồm
  trang, thành phần, thư viện, middleware, layout, manifest
  và biểu tượng; giải mã mã thoát Unicode và thực thể HTML
  trước khi đối chiếu để ký tự CJK hoặc chuỗi thiếu dấu giấu
  sau mã thoát vẫn bị bắt.
- Đối chiếu thêm các bề mặt guard vòng 33 chưa khóa: nhãn
  dựng bằng mẫu nội suy, chuỗi hiển thị nối bằng dấu cộng
  (kể cả nối có điều kiện), locale định dạng viết nháy kép
  hoặc bỏ trống đối số, giá trị enum kỹ thuật của
  metadata/manifest, và `content` CSS dạng `attr()`/`url()`.
- Mở rộng danh sách đối chiếu theo hướng y tế và hành chính:
  âm tiết khi viết đúng gần như luôn mang dấu (viện, khỏe,
  pháp, luật, nghiệp, điều, giới, viêm, nhiễm, phẫu, thuật,
  cứu, huyết, phổi, mũi, răng, loét, ngạt, nhẹ, siêu, chụp,
  lớp, bướu, kháng, tiêm, thuế, ngân, khoản, phiếu, hoạch,
  duyệt, sửa, hủy, vùng, huyện, thôn, cảng, gác, tiếp, hành,
  phép), cụm y tế/hành chính dễ thiếu dấu (y tế, xã hội,
  khám bệnh, điều trị, bệnh án, nhập viện, bảo hiểm, ngân
  hàng, kế hoạch, phê duyệt, ban hành, vệ sinh môi trường
  và nhiều cụm cùng loại), cùng từ mượn tổ chức/cơ sở vật
  chất/y tế chưa Việt hoá (website, hotline, center, service,
  customer, employee, manager, office, pharmacy, laboratory,
  surgery, emergency, symptom, disease, infection, security
  và các từ cùng loại), kể cả `base` đứng riêng ngoài tên
  riêng.
- Âm tiết hợp lệ không dấu phổ biến (nguy, vòng, tham, kỳ,
  hạn, giá, bán, mua, khám trong khám phá, tế, xã, hội, dân,
  giao, đào, sinh, cấp, bậc, ốm, sốt) không khóa đơn lẻ để
  tránh báo nhầm, chỉ bắt qua cụm rõ nghĩa.

## 2. Review (senior tự approve)

- Audit thật trên nền `00ea8cbcc`: 6.899 chuỗi hiển thị
  được quét, **0 chuỗi thiếu dấu, 0 ký tự CJK** (kể cả kana
  và Hangul) trong `src`, `globals.css` và `public`, **0 từ
  mượn ngoài allowlist**, 0 ký tự thay thế U+FFFD.
- Vì vậy vòng này **không sửa chuỗi hiển thị nào**: không có
  chuỗi thiếu dấu thật để sửa. Hai trường hợp đã xét kỹ và
  giữ nguyên có lý do:
  - "hệ thống Base gốc" trong mô tả các trang quản trị là
    tên riêng của hệ thống gốc, không phải từ mượn chưa
    Việt hoá; đưa vào allowlist hẹp kèm lý do, trong khi
    `base` đứng riêng ngoài tên riêng này vẫn bị guard bắt.
  - "Thuốc cơ bản bổ sung Quý An" trong nhãn cờ thuốc cơ bản
    đã có dấu đầy đủ và là tên riêng; tính đúng của tên
    riêng này so với hệ thống gốc nằm ngoài phạm vi audit
    dấu/CJK của slice này, ghi nhận ở phần tồn đọng để
    parent quyết định có đối chiếu riêng hay không, không
    tự sửa bừa.
- Allowlist chỉ gồm tên riêng và mã kỹ thuật có lý do rõ
  ràng: Viet HIS, Base Web, Base gốc, ICD-10, BHYT, Email,
  WeChat, Fax, Excel, Redis, SQL Server, MySQL, Oracle,
  SQLite, Access, Newtouch, Apache License, Aspirin, Sett,
  cùng mã kỹ thuật `base.api`, `base64url`, `BASE.BASE`,
  `bigint` và bộ chọn CSS `details[open]`.
- Giá trị enum của chuẩn metadata/manifest (`medical`,
  `productivity`, `website`, `summary`, `ltr`, `standalone`,
  `default`) bắt buộc tiếng Anh theo đặc tả, không phải chữ
  hiển thị; guard khóa đúng tập hiện tại để giá trị tiếng
  Anh mới phải được xét, trong khi tiêu đề/mô tả/tên/chữ
  thay thế của metadata và manifest phải có dấu hoặc là tên
  riêng đã allowlist.
- Ba chỗ locale `en-US` có lý do kỹ thuật giữ nguyên như
  vòng 33 (ngăn nghìn/thập phân đúng lưới gốc và trích phần
  ngày giờ cho dấu thời gian phong bì API); mọi lời gọi định
  dạng còn lại phải khai `vi-VN` tường minh, kể cả viết nháy
  kép, và không được bỏ trống đối số locale.

## 3. Development (phát triển)

- Thêm `tests/unit/round47-s5-diacritics.test.ts` (13 kiểm
  tra) mở rộng guard vòng 33 theo đúng kế hoạch và quyết
  định tự approve ở trên, gồm bộ quét tự chứng minh bắt mẫu
  sai vòng 47 và bỏ qua mẫu đúng, tên riêng, mã kỹ thuật
  cùng âm tiết hợp lệ không dấu.
- Thêm tài liệu này `docs/round47-s5-workflow.md`.
- Không đổi chuỗi hiển thị, mã định danh, khóa, route, logic
  nghiệp vụ hay tài liệu của slice khác.

## 4. Testing (kiểm thử)

- Targeted vitest đã chạy thật trên worktree này:
  `round47-s5-diacritics.test.ts` (13 kiểm tra) cùng guard
  vòng 33 `round33-s5-diacritics4.test.ts` (9 kiểm tra) —
  **2 tệp, 22/22 kiểm tra PASS**.
- Kiểm tra kiểu `tsc --noEmit` cho toàn ứng dụng: còn 6 lỗi
  cú pháp có sẵn trên nền `00ea8cbcc` tại
  `src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx` (dòng
  107), ngoài phạm vi slice này và không do slice này gây
  ra; tệp kiểm tra mới không có lỗi kiểu nào. Lỗi có sẵn
  này ghi rõ để parent giao slice phù hợp sửa, không tự sửa
  ngoài phạm vi.
- Không chạy `next build`, không đăng nhập thật, không gọi
  API thật: guard chỉ đọc tệp tĩnh trong `src` và `public`.

## 5. Review (rà soát lại)

- Quét lại sau khi thêm guard: 0 vi phạm trên toàn bộ chuỗi
  hiển thị; allowlist, danh sách nhãn ASCII, danh sách chữ
  JSX thuần ASCII và tập enum metadata/manifest đều không
  stale (mọi mục còn xuất hiện thật trong `src` và có lý
  do).
- Diff của slice chỉ gồm tệp kiểm tra mới và tài liệu này
  trong `nextjs/apps/web-base-web`.

## 6. Publishing (bàn giao)

- Commit local trên branch `dot-r47-baseweb-s5-diacritics`
  cho parent kiểm chứng; worker không hợp nhất, không đẩy
  mã, không xóa Web MVC.
- Tồn đọng ghi rõ, không tự quyết: dữ liệu thật trả về từ
  API gốc (tên cơ sở, danh mục, nội dung bản ghi) nằm ngoài
  phạm vi quét chuỗi tĩnh của slice này và vẫn cần kiểm tra
  trực tiếp trên web thật; tên riêng "Quý An" cần đối chiếu
  hệ thống gốc nếu parent muốn xác minh tính đúng của tên,
  ngoài phạm vi dấu/CJK.

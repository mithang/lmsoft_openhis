# Vòng 50 — S5: tiếng Việt có dấu + 0 CJK (page.tsx và thông điệp lib)

Nền: V2.2 `6c9583fc8`. Nhánh: `dot-r50-baseweb-s5-diacritics`.
Phạm vi: chuỗi hiển thị trong `src/**`, ưu tiên chữ trong
`src/app/**/page.tsx` và thông điệp trong `src/lib/**`; chỉ sửa
chuỗi hiển thị nếu có lỗi, không đổi mã định danh/khóa/route.
Không đụng `Shell.tsx`, `globals.css`, HO71 và các tệp S1–S4
đang sửa; không hợp nhất, không đẩy mã, không `next build`.

## 1. Planning

- Quét toàn `src` (167 tệp: 94 `.ts`, 69 `.tsx`, `globals.css`,
  `icon.svg`, `favicon.ico`, `apple-icon.png`) cho CJK mở rộng
  (gồm Hangul, kana, dấu câu/toàn chiều rộng, mặt phẳng bổ sung
  U+20000 trở lên), ký tự ẩn/điều khiển hai chiều, U+FFFD và
  chuẩn NFC.
- Trích riêng 38 `page.tsx`: 416 dạng nhãn phân biệt (901 lượt)
  qua khóa mở rộng `label/title/placeholder/aria-label/alt/
  eyebrow/caption/keywordPlaceholder/selectLabel/intro/
  description/note/positiveInteger/body/heading/subtitle/
  emptyText/confirmText/message/error/detail/reason/hint/
  helperText/submitLabel/cancelLabel/searchLabel`, cộng 41 dạng
  giá trị `valueLabels` (80 lượt) và 142 dạng chữ JSX phân biệt.
  Đây là bề mặt vòng 47–49 chưa khóa riêng theo từng trang
  (vòng 47/48 khóa toàn `src` theo literal, vòng 49 khóa
  `src/app` theo nhãn hẹp hơn).
- Trích thông điệp `src/lib/**` (57 tệp) theo vị trí phát thông
  điệp: `Error(...)`, trường `message/error/detail/reason/
  notice/title/label/description` và `return '...'`; lọc câu
  thật từ 3 từ trở lên (83 dạng phân biệt, loại chuỗi cookie
  `HttpOnly`, đường dẫn và mã dựng ngày tháng `padStart`).
- Đối chiếu: âm tiết tiếng Việt gần như luôn mang dấu khi viết
  đúng, cụm hành chính/y tế rõ nghĩa khi thiếu dấu (bổ sung
  `trang truoc`, `ma loi`, `khu benh`, `don vi`, `gia tri`,
  `thoi gian`, `trang thai`, `hieu luc`, `bat buoc`, `hop le`),
  từ mượn giao diện tiếng Anh, đặt dấu thanh kiểu cũ trên
  `oa/oe`, và tồn kho ASCII đúng hiện trạng.

## 2. Review (senior tự approve)

Audit thật cho **0 chuỗi thiếu dấu, 0 CJK, 0 ký tự ẩn, toàn
`src` đã NFC** nên **không sửa chuỗi hiển thị nào** ở vòng này
(0 chuỗi sửa). Phần ASCII còn lại đều có lý do và được khóa
theo tồn kho, không sửa bừa tên riêng/mã kỹ thuật:

- Nhãn page ASCII (8 dạng): `Chung`, `Khoa`, `Khoa cha`,
  `Khoa BHYT` (âm tiết hợp lệ không dấu, BHYT là viết tắt bảo
  hiểm y tế), `Email`, `Fax` (thuật ngữ chuẩn), `WeChat` (tên
  riêng trường gốc của cơ sở), `ICD-10` (mã phân loại bệnh
  quốc tế). Giá trị `valueLabels` ASCII còn lại chỉ là số
  `0`/`0.00` và `Chung`.
- Chữ JSX ASCII (6 dạng): `Khu theo khoa`, `Trang sau` (âm
  tiết hợp lệ), `Viet HIS` (tên riêng), `VH`, `i` (trang trí,
  `aria-hidden`), `IDENTITY_SIG_INVALID` (mã kỹ thuật trong
  thẻ code).
- Thông điệp lib: mọi câu từ 3 từ đều có dấu tiếng Việt; phần
  ASCII trong câu chỉ là tên biến môi trường
  (`BFF_SESSION_SECRET`, `SVC_NEXTJS_ACCOUNT`,
  `SVC_NEXTJS_PASSWORD`, `AUTHCENTER_URL`, `BASE_API_URL`,
  `HOSP_API_URL`, `MANAGE_API_URL`, `REDIS_URL`, `SSO_URL`) và
  thuật ngữ kỹ thuật (`JSON`, `symbol`, `BigInt`, `bigint`,
  `Date`, `Map`, `Set`, `Redis`, `API`, `Sett`,
  `ItemsData/SubmitForm`, `DeleteForm`,
  `ISysItemsRepository`, `ISysItemsDetailRepository`). Guard
  loại các mã này khỏi câu trước khi bắt thiếu dấu/từ mượn,
  đồng thời khóa luật mạnh hơn: câu thông điệp từ 3 từ mà
  không có dấu nào là vi phạm.
- Tên riêng trong trang giới thiệu (`Newtouch`,
  `Apache License 2.0`, `SQL Server`, `MySQL`, `Oracle`,
  `SQLite`, `Access`) và ví dụ thuốc (`Aspirin`) giữ nguyên,
  chỉ loại khỏi đối chiếu thiếu dấu.

## 3. Development

Chỉ thêm hai tệp của S5, không đổi mã chạy:

- `tests/unit/round50-s5-diacritics.test.ts` — guard 7 kiểm
  tra: đủ phạm vi quét (38 page, 57 tệp lib, ngưỡng số lượng
  nhãn/chữ JSX/câu thông điệp), 0 thiếu dấu/từ mượn ở nhãn và
  chữ JSX của page, tồn kho ASCII nhãn + chữ JSX đúng
  allowlist có lý do và không stale, mọi câu thông điệp lib
  có dấu và sạch thiếu dấu/từ mượn, toàn `src` 0 CJK/0 ký tự
  ẩn/NFC, không đặt dấu thanh kiểu cũ, bộ quét tự chứng minh
  bằng mẫu sai/mẫu đúng/mẫu kỹ thuật.
- `docs/round50-s5-workflow.md` — tài liệu này.

## 4. Testing

Chạy targeted vitest tệp vòng 50 cùng guard vòng 49
(`round49-s5-diacritics.test.ts`) bằng `node_modules` của cây
chính qua symlink tạm, không đưa symlink vào commit. Không
`next build`, không đăng nhập thật, không ghi dữ liệu. Kết quả
ghi ở báo cáo commit của S5 cho parent.

## 5. Review

Quét lại bằng guard mới: 0 vi phạm; tồn kho ASCII khớp đúng
hiện trạng (không stale, không mục lạ); diff chỉ hai tệp của
S5. Rủi ro còn lại: dữ liệu thật từ API/cơ sở dữ liệu (tên cơ
sở, danh mục) không nằm trong `src` nên guard không bao phủ;
chuỗi trong `src/components/**` và `route.ts` vẫn do guard
vòng 47–49 bao phủ, vòng này chỉ quét CJK/NFC toàn `src` cho
chúng để tránh chồng tệp với S1–S4.

## 6. Publishing

Commit local trên nhánh `dot-r50-baseweb-s5-diacritics` cho
parent kiểm tra và hợp nhất; S5 không hợp nhất, không đẩy mã,
không đụng HO71.

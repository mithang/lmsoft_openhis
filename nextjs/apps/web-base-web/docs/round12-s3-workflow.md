# Quy trình slice 3 vòng 12 — web-base-web: tiếng Việt có dấu

- **Việc:** dot-3419, nhánh `dot-3419-baseweb-tieng-viet-dau`, cây
  làm việc `~/workspace/wt-baseweb-r12-s3`, nền `26670d244`.
  Phạm vi duy nhất: chuỗi hiển thị trong `src/app/` (trừ
  `globals.css`, `layout.tsx`) của `nextjs/apps/web-base-web`,
  một test guard và tài liệu này. Không đổi identifier, khóa,
  route, trường API hay logic; không tự hợp nhất, không tự đẩy
  mã, không đụng cây HO71.
- **Quy trình bắt buộc sáu bước:** Planning → Review →
  Development → Testing → Review → Publishing. Không bỏ bước
  nào; mỗi bước có bằng chứng ghi dưới đây.

## 1. Planning

- Rà soát toàn bộ văn bản hiển thị trong `src/app/**` gồm
  `page.tsx`, thành phần khách trong `src/app`, `login`,
  `manifest.ts`, `error.tsx`, `not-found.tsx`, `icon.svg` và
  thông báo trả về từ `src/app/api/**` (chuỗi người dùng đọc
  được), trừ `globals.css` và `layout.tsx` theo phân slice.
- Tiêu chí: tiếng Việt thiếu dấu phải thành có dấu đầy đủ;
  chữ Hán hiển thị (CJK) phải dịch; không đổi identifier,
  khóa, route, trường API. Tên riêng và thuật ngữ kỹ thuật
  chuẩn (Viet HIS, Base Web, ICD-10, BHYT, Email, Fax, WeChat,
  Khoa, Chung, Trang sau) giữ nguyên vì không phải câu tiếng
  Việt thiếu dấu.

## 2. Review (senior tự approve)

- Cách quét: trích string literal và JSX text sau khi bỏ
  comment (comment không hiển thị), đối chiếu âm tiết và cụm
  tiếng Việt không dấu chắc chắn, cộng kiểm tra CJK. Bộ quét
  làm sạch URL, route, lớp CSS dạng kebab, identifier
  camelCase, viết tắt in hoa và biểu thức `${...}` trước khi
  đối chiếu để tránh báo nhầm; allowlist hẹp chỉ gồm tên
  riêng và thuật ngữ chuẩn, kèm lý do và kiểm tra không cũ
  (stale).
- Senior tự approve phạm vi quét toàn bộ `src/app` (85 tệp
  `.ts`/`.tsx`/`.svg` ngoài hai tệp bị loại) thay vì chỉ
  `page.tsx` như vòng 11, vì thông báo API, trang đăng nhập,
  manifest và trang lỗi cũng là nội dung người dùng đọc.
  Guard phải tự chứng minh bắt được mẫu thiếu dấu và mẫu CJK,
  đồng thời bỏ qua mẫu đúng dấu và tên riêng trong allowlist.

## 3. Development

- Quét trước khi sửa: 85 tệp, **0 chuỗi hiển thị thiếu dấu,
  0 CJK**. Chuỗi ASCII hiển thị còn lại đều hợp lệ (Khoa,
  Chung, Trang sau, Email, Fax, WeChat, ICD-10, BHYT,
  Viet HIS); không sửa các chuỗi này.
- Sửa **2 chuỗi** thông báo API có dấu nhưng khó hiểu, viết
  lại rõ nghĩa tiếng Việt, không đổi khóa hay logic:
  1. `src/app/api/danh-muc/bac-si-theo-chuc-vu/route.ts`:
     ghi chú cũ nói nhà cung cấp "bỏ qua bản gốc" (sai nghĩa);
     nay nêu rõ hệ thống gốc bỏ qua mã chức vụ nên danh sách
     luôn trống, kèm bằng chứng kiểm chứng đã có.
  2. `src/app/api/danh-muc/khu-theo-khoa/route.ts`: ghi chú cũ
     "Nhà cung cấp chỉ nhận tổ chức"; nay nêu rõ hệ thống gốc
     chỉ nhận mã tổ chức, không hỗ trợ lọc theo khoa.
- Thêm guard `tests/unit/dot3419-baseweb-tieng-viet-dau.test.ts`
  khóa toàn bộ phạm vi 85 tệp, tự chứng minh bộ quét, kiểm tra
  allowlist không cũ và hai chuỗi đã sửa không hồi quy.

## 4. Testing

- Chạy targeted vitest đúng tệp guard mới; kết quả ghi ở mục
  Review sau khi chạy. Không chạy build, không đăng nhập,
  không ghi dữ liệu.

## 5. Review

- Quét lại sau khi sửa: vẫn 85 tệp, 0 chuỗi thiếu dấu, 0 CJK;
  hai ghi chú mới có dấu đầy đủ. Kiểm tra diff chỉ chạm hai
  chuỗi hiển thị, một test guard và tài liệu này; không chạm
  `globals.css`, `layout.tsx`, identifier, khóa, route hay
  trường API.

## 6. Publishing

- Commit local trên nhánh `dot-3419-baseweb-tieng-viet-dau`
  cho parent kiểm chứng và hợp nhất; worker không tự hợp
  nhất, không tự đẩy mã, không xóa nhánh, không đụng HO71.

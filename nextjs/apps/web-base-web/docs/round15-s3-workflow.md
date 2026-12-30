# Vòng 15 slice S3 — họ F5 vị trí/chẩn đoán/quốc tịch/dân tộc (LC-065 đến LC-084, đợt live L5)

- **Nền:** V2.2 `e55bec24a`, branch `dot-r15-baseweb-s3-f5`,
  worktree `~/workspace/wt-baseweb-r15-s3`.
- **Phạm vi duy nhất:** file thuộc 4 danh mục họ F5 trong
  `nextjs/apps/web-base-web/src` — trang
  `du-lieu-co-ban/vi-tri|chan-doan|quoc-tich|dan-toc`, BFF
  `api/danh-muc/chan-doan/route.ts` và component tra cứu chẩn đoán
  `components/DiagnoseLookup.tsx` (chỉ phục vụ trang chẩn đoán) —
  kèm test mới `tests/unit/dot-r15-s3-f5.test.ts` và tài liệu này.
  Không build nặng, không đăng nhập, không hợp nhất, không đẩy mã,
  không đụng HO71, họ khác, `Shell` hay `globals`.

## 1. Planning (kế hoạch)

Mục tiêu: audit đối chiếu gốc 20 mục LC-065 đến LC-084
(`docs/livecheck112-plan.md` đợt L5), sửa defect thật trong phạm vi
để đợt live L5 không vấp lỗi hiển thị/hành vi tránh được, giữ giao
diện premium ocean xanh biển và trắng sạch, tiếng Việt đủ dấu,
fail-closed. DOD đo được:

1. Mọi chữ hiển thị khớp hành vi thật (không số dòng cứng, không
   mâu thuẫn chỉ-đọc/ghi thật, placeholder đúng trường lọc gốc).
2. Probe không hợp lệ phía trình duyệt/BFF cho lỗi rõ và 0 lần ghi
   (trường bắt buộc đúng form gốc; từ khóa quá dài bị chặn 400).
3. Test targeted mới + test liên quan cũ xanh; không sửa ngoài phạm vi.

Nghiên cứu mẫu HIS/EMR: danh mục quản trị hiển thị tổng số bản ghi
theo dữ liệu thật thay vì số cứng trong văn bản giới thiệu; phần tra
cứu chỉ đọc và phần quản trị ghi tách nhãn rõ để người dùng không
hiểu nhầm quyền ghi. Senior tự approve hướng này, ghi tại đây.

## 2. Review (kế hoạch)

Đối chiếu gốc trước khi sửa:

- Controller gốc `Duty`, `SysDiagnosis`, `SysNationality`,
  `SysNation`: mỗi họ có `Index/Form/GetGridJson/GetFormJson/
  SubmitForm`; `SubmitForm` đổi `zt` checkbox `"true"` thành `"1"`,
  còn lại `"0"`; chẩn đoán ép `OrganizeId="*"`. Next đi qua BFF
  `/api/base` với đúng 12 action `*_GetGridJson/GetFormJson/
  SubmitForm`, `zt` mặc định tick và `mxb` chẩn đoán tick sẵn đúng
  form HOSP gốc (khóa dot-1655) — giữ nguyên.
- Form gốc: trường bắt buộc vị trí `Name/Code`; chẩn đoán
  `zdmc/zdCode/py`; dân tộc `mzmc/mzCode/py`; quốc tịch
  `gjmc/gjCode/py`; `zt` checkbox Hiệu lực tick sẵn cả 4. Cấu hình
  Next khớp, không sửa.
- Index gốc: placeholder vị trí `Tên/Mã`; ba danh mục còn lại
  `Tên/Mã/Mã đầu chữ` (đã khóa dot-1710). Repo gốc: vị trí lọc
  `Name/Code`; dân tộc/quốc tịch chỉ lọc mã + tên, **không lọc
  `py`** dù placeholder gốc hứa mã đầu chữ; chẩn đoán lọc mã, tên,
  `py`, `icd10`. Không sửa placeholder ba danh mục sau để giữ đúng
  gốc đã khóa; ghi lưu ý cho live L5 ở mục 5.
- Defect thật tìm thấy trong phạm vi:
  1. Trang quốc tịch/dân tộc ghi cứng "262 quốc tịch"/"71 dân tộc"
     trong giới thiệu — số thật đổi theo dữ liệu nên live L5 đối
     chiếu tổng thật sẽ lệch chữ hiển thị.
  2. Trang vị trí thiếu giới thiệu hero và placeholder keyword riêng
     (rơi mặc định chung), trong khi Index gốc ghi `Tên/Mã`.
  3. Trang chẩn đoán giới thiệu nói "chỉ đọc" và comment nói thêm/
     sửa chờ quyết ghi, mâu thuẫn mục Quản trị chẩn đoán ghi thật
     ngay bên dưới cùng trang.
  4. `DiagnoseLookup`: bấm Tìm kiếm lại với đúng từ khóa ở trang 1
     là no-op (state không đổi, effect không chạy) — sau lỗi tải,
     người dùng kẹt với thông báo lỗi dù đã bấm tìm lại.
  5. BFF `api/danh-muc/chan-doan` nhận từ khóa không giới hạn độ
     dài rồi lọc toàn danh mục — cần chặn fail-closed.

Quyết định senior: sửa đúng 5 defect trên, không mở thêm trường,
không đổi action/schema dùng chung, không sửa backend.

## 3. Development (thực hiện)

- `quoc-tich/page.tsx`, `dan-toc/page.tsx`: bỏ số dòng cứng, giới
  thiệu nói tổng số dòng hiển thị theo dữ liệu tải về.
- `vi-tri/page.tsx`: thêm giới thiệu hero premium ocean (tìm theo
  tên hoặc mã, thêm/sửa ở biểu mẫu quản trị), khai
  `keywordPlaceholder: 'Tên/Mã'` đúng Index gốc và trường lọc repo.
- `chan-doan/page.tsx`: giới thiệu ghi rõ phần tra cứu chỉ đọc phía
  trên, thêm/sửa ở mục quản trị bên dưới; sửa comment stale.
- `components/DiagnoseLookup.tsx`: tìm lại cùng từ khóa ở trang 1
  tải lại tường minh; sửa comment stale về quyền ghi.
- `api/danh-muc/chan-doan/route.ts`: `keyword` tối đa 200 ký tự,
  vượt giới hạn trả 400 "Tham số truy vấn không hợp lệ" trước khi
  chạm dữ liệu (fail-closed, 0 lần ghi).

## 4. Testing (kiểm thử)

- Test mới `tests/unit/dot-r15-s3-f5.test.ts`: provenance placeholder
  và trường lọc repo gốc, trường bắt buộc form gốc, và khóa 5 sửa
  trên phía Next.
- Chạy targeted test mới cùng test liên quan cũ (dot-1655, dot-1710,
  diagnose dot-119) bằng vitest; kết quả ghi ở mục 5 sau khi chạy.
- Không build nặng, không đăng nhập, không live trong slice này —
  live L5 do web-checker/parent chạy sau khi hợp nhất.

## 5. Review (kết quả)

Kết quả kiểm thử và lưu ý live L5 ghi sau khi chạy targeted test
(cập nhật trong cùng commit): xem mục "Kết quả chạy test" cuối tài
liệu. Lưu ý cho web-checker đợt L5:

- Lưới quản trị quốc tịch/dân tộc tìm theo mã hoặc tên; tìm theo mã
  vần (`py`) chỉ đúng ở danh sách chỉ đọc phía trên (lọc phía trình
  duyệt), không kỳ vọng ở lưới quản trị vì repo gốc không lọc `py`.
- Lưới quản trị chẩn đoán tìm được theo mã, tên, mã đầu chữ và
  ICD-10; phần tra cứu phía trên tìm theo mã/tên của nguồn Manage.
- Probe không hợp lệ: để trống trường bắt buộc (mã/tên, thêm mã đầu
  chữ ở chẩn đoán/quốc tịch/dân tộc) trước khi lưu cho 0 lần ghi;
  chỉ ghi trên hàng giả đánh dấu rõ rồi khôi phục, đếm trước/sau.
- Tổng số dòng quốc tịch/dân tộc đối chiếu số thật tải về, không
  còn số cứng trên giao diện để đối chiếu.

## 6. Publishing (phát hành)

Worker chỉ commit trên branch `dot-r15-baseweb-s3-f5` và báo hash +
kết quả test cho parent. Parent kiểm chứng, hợp nhất, đẩy mã và xóa
branch/worktree đã hợp nhất; cổng xóa Web MVC vẫn đóng tới khi ma
trận và live đạt đủ theo kế hoạch 112 mục.

## Kết quả chạy test

Targeted vitest xanh 27/27 (4 file: test mới dot-r15-s3-f5 9 test, dot1655 6 test, dot1710 3 test, diagnose-dot119 9 test); `tsc --noEmit` toàn app exit 0. Chưa build nặng, chưa đăng nhập, chưa live — live L5 chờ parent/web-checker sau hợp nhất.

# Vòng 15 lát S1 — họ F2 từ điển LC-011..023 (web-base-web)

- **Nền:** V2.2 `e55bec24a`, nhánh `dot-r15-baseweb-s1-f2`, worktree riêng.
- **Phạm vi duy nhất:** `src/app/tu-dien/**`,
  `src/app/du-lieu-co-ban/sys-items/**`,
  `tests/unit/dot-r15-s1*.test.ts`, tài liệu này.
- **Không làm:** build nặng (RAM thấp, web-checker giữ flock), đăng
  nhập, merge/push, đụng HO71, sửa file ngoài phạm vi.

## 1. Planning (kế hoạch)

Đối chiếu 13 mục LC-011..023 trong `docs/livecheck112-plan.md` và
`docs/round14-l3-f2-checklist.md` với controller gốc
`ItemsDataController`/`ItemsTypeController`
(`Newtouch.HIS.Base.Web/Controllers/Sys/`): ItemsData có
GetSelectJson/GetGridJson/GetFormJson/SubmitForm, ItemsType có
GetTreeSelectJson/GetTreeJson/GetTreeGridJson/GetFormJson/SubmitForm;
cả hai gốc không có DeleteForm. Hai trang Next.js đã nối đúng các
action này qua `BaseCrudClient` (phần đọc + bảng quản trị ghi thật).
Defect còn sửa được trong phạm vi lát: D4 (số đếm in cứng 72/388 từ
thăm dò 2026-12-14), D5 (chú thích đầu trang từ điển lỗi thời mô tả
phần ghi bị chặn), placeholder Mô tả/Thứ tự thiếu ở trang loại
(đồng bộ dot-3374 của trang từ điển), thiếu ghi chú hành vi loại
cha/ngừng dùng ở trang loại.

Ngoài phạm vi lát (không sửa, ghi nhận): D2/D3 (route bằng chứng
LC-013/LC-020 trong kế hoạch — thuộc tài liệu kế hoạch/livecheck),
D7 (chữ cạnh hộp kiểm trạng thái — thuộc `BaseCrudClient`), D8
(phân trang lưới cây — thuộc `BaseCrudClient`/BFF), D1/D6 (không có
xóa, sửa mục thật chạm dữ liệu dùng chung — đúng gốc, thuộc giao
thức livecheck). Không nâng PASS live mục nào; trạng thái giữ
PASS-code — chưa live cho cả 13 mục.

## 2. Review (rà soát trước khi sửa)

Senior tự duyệt: bỏ số đếm in cứng thay vì thay bằng số cứng mới
(số thật thay đổi theo dữ liệu; lưới/catalog đã đếm trực tiếp lúc
chạy) — trung thực, không fake-empty, không bịa số. Chữ thay thế
tiếng Việt đủ dấu, giữ nguyên bảng màu xanh nước biển + trắng và
cấu trúc premium hiện có; không đổi action/trường/bắt buộc nào của
hai biểu mẫu nên không đổi nghiệp vụ ghi. Ghi chú trang loại chỉ nêu
hành vi đã đọc từ mã gốc (loại cha rỗng = loại gốc; loại ngừng dùng
vẫn hiện ở lưới quản trị nhưng không hiện ở cây chọn; gốc không có
xóa). Test mới khóa các điểm trên bằng đọc nguồn, cùng phong cách
test hiện có của cổng.

## 3. Development (phát triển)

- `src/app/tu-dien/page.tsx`: bỏ "72 loại từ điển"/"388 mục con đang
  dùng" ở chip đầu trang và đoạn mô tả, thay bằng chữ nêu đếm trực
  tiếp từ dữ liệu thật; viết lại chú thích đầu tệp khớp trạng thái
  ghi thật (hết BLOCKED-NO-API/BlockedPanel).
- `src/app/du-lieu-co-ban/sys-items/page.tsx`: bỏ "72 nhóm"/"72
  dòng" in cứng ở phần giới thiệu và chú thích; bổ sung placeholder
  đủ dấu cho Mô tả/Thứ tự; thêm `note` hướng dẫn loại cha/ngừng dùng.
- `tests/unit/dot-r15-s1-f2-tu-dien.test.ts`: 9 kiểm tra khóa D4/D5,
  đúng action gốc, không `deleteAction`, tên/mã bắt buộc, loại từ
  điển bắt buộc, loại cha không bắt buộc, placeholder đủ dấu, ghi
  chú trung thực, màu ocean + trắng.

## 4. Testing (kiểm thử)

Targeted vitest (heap 512MB, không build nặng, không tsc toàn cổng):
test mới `dot-r15-s1-f2-tu-dien` 9/9 đạt; test liên quan sẵn có
`tu-dien-dot132` 4/4 và `dot1382-sysitems-fe` 12/12 đạt.

## 5. Review (rà soát sau sửa)

Kiểm tra `git diff` chỉ chạm file trong phạm vi; không còn chuỗi số
cứng 72/388 trong hai trang; không đổi action, trường, tính bắt
buộc; tiếng Việt hiển thị đủ dấu; không thêm nút/form giả.

## 6. Publishing (công bố trong lát)

Commit trên nhánh `dot-r15-baseweb-s1-f2`, không merge/push (parent
kiểm chứng và tích hợp). Báo cáo kèm hash commit, kết quả test,
defect đã sửa (D4, D5, placeholder/ghi chú trang loại) và defect
không sửa thuộc ngoài phạm vi (D1, D2, D3, D6, D7, D8) để parent
phân lát tiếp.

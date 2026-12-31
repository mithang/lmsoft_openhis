# Vòng 50 S2 — rà giao diện component web-base-web

- Nền: `6c9583fc8` trên `V2.2`, branch `dot-r50-baseweb-s2-ui`,
  worktree riêng `~/workspace/wt-r50-baseweb-s2`.
- Phạm vi duy nhất: component trong `src/components/**` trừ
  `Shell.tsx`, kiểm thử `tests/unit/round50-s2-ui.test.ts` và
  tài liệu này. Không sửa `globals.css`, không hợp nhất, không
  đẩy mã, không đụng cây HO71, không dựng bản dựng nặng vì bộ
  nhớ thấp.
- Quy trình: Planning → Review → Development → Testing →
  Review → Publishing.

## 1. Planning (kế hoạch)

Tiêu chí mẫu 3 đã chốt: trắng trong nghiêm túc, một xanh biển
`#003087` nhấn, không chuyển màu, không thẻ nhiều màu, nội
dung trải hết màn hình không gom giữa, bảng trắng đầu bảng xám
nhạt. Rà toàn bộ 16 component ngoài `Shell.tsx` theo các tiêu
chí đó, chỉ sửa lệch chuẩn thật, tối thiểu.

## 2. Review (rà soát)

Đã kiểm: mã màu hex của từng component (chỉ xanh `#003087`,
xanh di chuột `#00215c`, thang xám và trắng; đỏ chỉ cho lỗi
thật), không hàm chuyển màu, không nền phấn nhiều màu, không
`mx-auto`, trần chiều rộng chỉ còn ở thẻ đăng nhập, hộp xác
nhận (`max-w-md`) và ô tìm từ điển (`max-w-sm`) có chủ đích.

Lệch chuẩn thật tìm thấy ở bốn khung bảng dùng `AppTable` dùng
chung — `DiagnoseLookup.tsx`, `OrgsClient.tsx`,
`SystemAppsClient.tsx`, `VisitNumChart.tsx`:

- `AppTable` tự bọc bảng trong khung viền slate bo góc; ba
  lưới `BaseCrudClient`, `ChargeFeeBrowse`, `ServerPagedBrowse`
  đã khử khung trong đó bằng ghi đè tại chỗ, bốn khung trên
  chưa khử nên hiện hai viền lồng nhau, bo góc trong lệch bo
  góc ngoài.
- Đầu bảng bốn khung trên nhận xám `#e8edee` từ `globals.css`,
  trong khi các lưới còn lại ép xám nhạt `#f0f4f5`; ô dữ liệu
  còn chữ slate của gói dùng chung thay vì chữ tối `#212b32`
  của cổng.

Phần còn lại chưa sửa trong slice này: trạng thái rỗng của gói
dùng chung (`EmptyState` trong `packages/ui-web`) còn biểu
tượng cảm xúc và chữ slate, nằm ngoài phạm vi component của
cổng; cần slice riêng ở gói dùng chung nếu muốn khử.

## 3. Development (phát triển)

Bốn khung bảng trên nhận cùng bộ ghi đè tại chỗ như ba lưới
đã chuẩn: `w-full`, bảng trắng trải hết chiều ngang, đầu bảng
`#f0f4f5` chữ tối `#212b32` không ảnh nền, dòng trắng di
chuột và dòng chứa tiêu điểm xám rất nhạt `#f0f4f5`, viền ô
mỏng xám, khử khung trong của `AppTable`
(`[&>div]:!rounded-none [&>div]:!border-0`), không bóng.
Không đổi dữ liệu, nhãn truy cập, `data-testid` hay logic.

## 4. Testing (kiểm thử)

`tests/unit/round50-s2-ui.test.ts` (5 kiểm thử): mọi khung
`AppTable` trắng một viền đầu bảng xám nhạt; bốn khung vừa
sửa trải hết chiều ngang, chữ ô tối đạt tương phản AA trên
xám nhạt và trắng, không bóng mềm; bảng viết tay giữ đầu bảng
xám nhạt; toàn bộ component không chuyển màu, không nền nhiều
màu, mã hex nằm trong thang trắng/xám/một xanh; nội dung
không gom giữa ngoài ba ngoại lệ có chủ đích.

Chạy kèm kiểm thử vòng 49 S2 và các kiểm thử khóa khung bảng
cũ (`dot3403`, `round20-s3`, `dot3412`, `dot-r28-s3`): 6 tệp,
39 kiểm thử đều đạt. Không chạy dựng bản dựng (build) theo
chỉ định bộ nhớ thấp; parent dựng lại khi hợp nhất.

## 5. Review (rà lại)

Đối chiếu lại phạm vi: chỉ bốn component, một tệp kiểm thử và
tài liệu này thay đổi; `Shell.tsx` và `globals.css` không
đụng. Khóa cũ về chuỗi lớp khung bảng
(`his-crud-table his-crud-scroll max-w-full overflow-x-auto`)
giữ nguyên thứ tự, ghi đè mới chỉ nối thêm cuối chuỗi lớp.

## 6. Publishing (bàn giao)

Commit trên branch `dot-r50-baseweb-s2-ui` để parent kiểm
chứng, hợp nhất và đẩy mã; worker không tự hợp nhất hay đẩy
mã. Số mục ma trận và số vòng review do slice tài liệu của
vòng chốt, slice này không tự nâng số nào.

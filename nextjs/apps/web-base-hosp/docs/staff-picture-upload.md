# Ảnh chữ ký nhân viên A211/A208 — trạng thái upload (dot-2779, review141 slice4)

## Đối chiếu gốc

| Khía cạnh | Gốc Web MVC | Next trước dot-2779 | Next sau dot-2779 |
|---|---|---|---|
| Xem ảnh hiện có | `Staff/GetFormPicture?keyValue&orgId` → `ImagePrefix+ImageData`, gán `dzqmImage` (40px), lỗi lặng | BFF `Staff_GetFormPicture` typed + preview, lỗi tường minh + tải lại (dot-2521/2629/2641) | Giữ nguyên + chặn magic bytes lệch MIME ngay ở `pictureFromData` |
| Chọn file | `dzqmUpload` change: regex `file.type` bmp/png/jpeg/jpg, `>10*1024` cảnh báo, FileReader preview | Không có input chọn file | Input file accept `.jpg,.png,image/jpeg,image/png`, nhãn gốc "Chữ ký điện tử (jpg/png):", hint giới hạn tại control |
| Validate | Client tin `file.type`; server `FileUpLoad` đuôi chỉ `.jpg/.png`, `>10kb` ném — `.bmp`/`.jpeg` qua client rồi chết lặng (error handler rỗng) | — | `src/lib/staff-picture-upload.ts`: đuôi `.jpg/.png`, MIME khớp đuôi (`image/jpg` chuẩn hóa), 1..10240 byte, magic bytes PNG signature+IHDR+IEND / JPEG SOI..EOI; lỗi inline `aria-live` + `aria-invalid` |
| Preview file mới | FileReader → `dzqmImage` | — | Object URL local, cao 40px như gốc, tên + kích thước tệp, nút bỏ chọn, đổi nhân viên/cơ sở tự bỏ lựa chọn |
| Lưu lên máy chủ | `POST /Staff/FileUpLoad?staffId&orgId` multipart sau SubmitForm: ghi `wwwroot/PictureUploadFile/` + `SysStaffSignature` (`ImagePrefix="data:"+ContentType+";base64,"`) | API `Staff_FileUpLoad` Blocked, BFF không allowlist | **Vẫn blocked, không POST**: ảnh hợp lệ hiện cảnh báo "chưa được lưu… Staff_FileUpLoad đang bị chặn, cần endpoint file riêng" |

## Senior tự approve (Planning/Review)

Mẫu HIS/EMR profile-signature (Epic/Oracle Health staff profile,
NHS e-RS attachment): giới hạn định dạng/kích thước ghi ngay tại
control, validate trước preview, lỗi inline cạnh control, trạng
thái chưa-lưu tách bạch khỏi ảnh máy chủ. Bác bỏ: drag-drop/crop
(ngoài gốc), cho `.bmp`/`.jpeg` qua như client gốc (server gốc
reject), nút "Tải lên" khi API còn Blocked (nút giả).

## Còn lại để mở upload thật (ngoài slice, cần parent/backend)

1. Endpoint file riêng phía HOSP.API nhận multipart (hoặc base64
   có trần) ghi `SysStaffSignature` đúng `StaffId/OrganizeId/zt=1`,
   validate server-side đuôi/kích thước/magic bytes như client
   này (không tin client), không ghi file vật lý tùy tiện như gốc
   `wwwroot/PictureUploadFile` (path traversal qua tên file gốc).
2. BFF allowlist + authz action upload (slice này cấm chạm
   session/authz/base-bff), CSRF như các write action khác.
3. Sau khi lưu thành công: nạp lại `Staff_GetFormPicture` chứng
   minh ảnh mới, test ZZFAKE ghi/xóa trên demo DB có kiểm soát —
   slice này không lưu file thật, ảnh giả ZZFAKE chỉ là byte
   trong `tests/unit/dot2779-*.test.ts`.

A211 giữ PARTIAL tới khi upload lưu được thật + live-check; slice
này không promote.

## dot-2786 (review142 slice5) — rà lại fake-flow

- Validate cấu trúc thật: PNG đi từng chunk (IHDR 13 byte đầu,
  rộng/cao > 0, có IDAT, IEND rỗng, sau IEND chỉ đệm 0; không ép
  CRC để ảnh render được không bị chặn oan), JPEG đi marker tới
  SOS bắt buộc SOF0/1/2 trước đó + EOI cuối file. Trước đây PNG
  signature+IHDR+IEND không IDAT và JPEG SOI+EOI vẫn qua.
- `staffPictureDataUriKind` giải mã toàn bộ + kiểm cấu trúc:
  data URI máy chủ cắt cụt/magic-only bị chặn ở `pictureFromData`
  thay vì thành ảnh vỡ. Lock cũ dùng fixture signature-only
  (dot2521/2592/2599) đã cập nhật sang ảnh 1x1 thật; lock
  `type="file"` cũ (dot2521/2629/2641) cập nhật theo dot-2779.
- Token lựa chọn local: đổi nhân viên/cơ sở trong lúc đọc file
  làm kết quả cũ hết hiệu lực, preview không gắn nhầm người sau.
- Residual giữ nguyên: upload lưu thật chờ endpoint file riêng +
  BFF allowlist/authz phía production/backend; A211 không promote.

## dot-2794 (review143 slice5) — mở lưu thật A211/A208

Audit HOSP.API: `Staff_FileUpLoad` còn `Blocked(...)` nhưng
domain `SysStaffSignatureRepo.SubmitFor` (upsert theo
StaffId+OrganizeId) đã có sẵn — không cần endpoint mới, mở
chính action này wrap domain logic.

Quyết định senior tự approve (Planning/Review, mẫu HIS/EMR
profile-signature + attachment có trần): nhận **base64 có
trần qua envelope BaseRequest** thay multipart (BFF JSON sẵn,
ảnh tối đa 10kb nên base64 ~13,7k ký tự), **không ghi file
vật lý** `wwwroot/PictureUploadFile` như gốc (path traversal
qua tên file; `GetFormPicture` chỉ đọc
`ImagePrefix+ImageData` nên DB là nguồn duy nhất,
`ImageUrl` rỗng). Bác bỏ: multipart endpoint riêng (thêm bề
mặt CSRF/parser file cho 10kb), tin ContentType client như
gốc, cho `.jpeg/.bmp` (server gốc reject).

- Backend `Staff_FileUpLoad` (không deploy 5333 ở slice này):
  validate lại toàn bộ không tin BFF — staffId sạch,
  fileName basename ≤100 không đường dẫn, đuôi `.jpg/.png`,
  MIME khớp đuôi (`image/jpg` chuẩn hóa), base64 canonical
  ≤13656 ký tự, giải mã 1..10240 byte, cấu trúc PNG/JPEG
  thật gương dot-2786, nhân viên phải thuộc đúng cơ sở
  envelope `Org(r)`; ghi `SysStaffSignatureEntity`
  (`ImagePrefix="data:"+mime+";base64,"`) qua `SubmitFor`.
  `SubmitFor` sửa thêm `zt="1"` khi cập nhật (dòng cũ zt=0
  tải lại xong trước đây vẫn không đọc được vì
  GetFormPicture lọc zt=1).
- BFF: allowlist ghi `Staff_FileUpLoad: 'ack'` (101 action
  ghi, authz `login-only-org-structure` như Staff_SubmitForm
  gốc không gate tường minh), `staffId` là param nghiệp vụ
  cấp cao nhất, validator strict
  `validateStaffPictureUpload` (đúng tập khóa, trùng case
  khớp, field lạ/entity chặn, base64 canonical + byte qua
  `validateStaffPictureFile`), scope cơ sở con
  `ORG_SCOPE_WRITE_ACTIONS` như đọc GetFormPicture (kiểm cây
  con rồi đổi envelope). GET action này 403 allowlist đọc.
- UI: nút "Lưu ảnh chữ ký" khi đã chọn ảnh hợp lệ, POST qua
  `uploadStaffPicture`, thành công nạp lại GetFormPicture +
  thông báo đã lưu, lỗi giữ lựa chọn + lỗi tường minh, đang
  lưu khóa chọn/bỏ/lưu, đổi nhân viên/cơ sở không gắn trạng
  thái sang người sau. Chưa có bản ghi nhân viên: nút lưu
  khóa + hướng dẫn lưu nhân viên trước (gốc cần staffId sau
  SubmitForm).
- ZZFAKE reversible: byte ảnh giả chỉ trong test dot2794
  (callBase mock, 0 upstream/DB/login). Live ghi/xóa đảo
  ngược trên demo DB + web-check desktop/mobile chờ parent
  deploy HOSP.API 5333 sau merge — A211 chưa promote ở slice
  này, residual deploy ghi rõ trong report vòng 143 slice5.

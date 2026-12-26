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

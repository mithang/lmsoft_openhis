# Patch plan driver A211 — tên file ZZFAKE147 (dot-2825 review149 slice1)

Driver web-check nằm ở `hidden_files/verify-r148-webcheck/check.py`
(ngoài phạm vi repo của slice này) nên không sửa trực tiếp tại đây;
web-checker vòng 149 copy driver r148 rồi áp đúng các sửa dưới đây
trước khi chạy. Khóa bằng `tests/unit/dot2825-*.test.ts`.

## Lỗi r148 (evidence)

- Interlock `allow_seed_body` chỉ cho POST `Staff_FileUpLoad` khi
  `staffId` = staff seed ZZFAKE_ROOT và `fileName` bắt đầu
  `ZZFAKE147` (nguồn sự thật, giữ nguyên — không nới allowlist).
- Flow lưu `r144_a211_save` lại gửi file tên `ZZFAKE146.png` nên
  interlock abort cả 2 POST (desktop+mobile), UI `NetworkError`,
  `Sys_StaffSignature` 0→0, 0 ghi DB. App chưa được chứng minh hỏng.
- SQL verify trong flow dùng `LEN(ImageData)` trên cột ntext →
  Msg 8116; phải dùng `DATALENGTH(ImageData)`.

## Sửa bắt buộc trong driver copy vòng 149

1. Trong `r144_a211_save`: đổi tên file upload
   `ZZFAKE146.png` → `ZZFAKE147.png` (khớp prefix interlock
   `ZZFAKE147`), và docstring "anh ZZFAKE146" → "anh ZZFAKE147".
   Không đổi `allow_seed_body`.
2. SQL verify sau lưu: `MAX(LEN(ImageData))` →
   `MAX(DATALENGTH(ImageData))`.
3. Giữ nguyên các interlock còn lại: chỉ dòng ZZFAKE_ROOT, khôi
   phục xóa đúng dòng `Sys_StaffSignature` vừa tạo khi baseline 0,
   đếm POST delta/aborted delta và báo trong report vòng.
4. Kiểm tra tĩnh trước chạy: `grep -n ZZFAKE146.png check.py`
   trong flow lưu phải 0 hit (hit ở flow preview không lưu
   `ZZFAKE147.png` đã đúng từ r147, giữ nguyên); `py_compile` PASS.

## Tiêu chí đóng A211 (web-checker, không phải slice này)

Panel + preview + lưu thành công desktop (mobile đọc/lưu theo
kế hoạch vòng), `sig 0→1→0` sau khôi phục, `aborted_delta=0` cho
POST lưu, counts bảng không đổi sau đảo ngược.

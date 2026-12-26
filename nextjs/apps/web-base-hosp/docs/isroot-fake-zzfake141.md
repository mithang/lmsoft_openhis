# IsRoot fake ZZFAKE141 — A111/A113/A403 (vòng 141, dot-2778)

Base V2.2 `5095f3acd`. Căn cứ: `decisions-vn-group34.md` mục 7
(mọi tài khoản/dòng giả chứa dấu `ZZFAKE`, seed idempotent + dọn +
đếm ZZFAKE = 0 trước go-live; promote ghi "PASS (fake-flow, chờ
vendor/production data thật)") + lệnh user dùng data fake.
Không tạo user DB thật trong slice này, không login, không ghi DB.

## Vấn đề

Panel Ủy quyền cơ sở của ModuleButton (Organizes A111,
UpdateAuthOrganizeList/AuthAll/AuthCancelAll A113) là root-only
như gốc (`Views/ModuleButton/Index.cshtml` chỉ hiện nút khi
`IsRoot`; BFF gate 5 action ghi, `docs/authz-matrix.md`).
Backend hiện không còn đường nào cấp `IsRoot=true`: backdoor
root đã xóa ở 7-fix, `BuildLoginStatusOpr` chỉ đặt
`IsAdministrator` (account `admin`) và `IsHospAdministrator`
(role HospAdministrator) — residual đã ghi ở
`fake-seed-zzfake139.md`. Tạo tài khoản fake trong DB vì vậy
không tự mở được panel; cần operator fake tường minh ở tầng
Next.js/BFF, vẫn least-privilege và tắt được ở production.

## Quy trình 6 bước + senior tự approve

1. **Planning:** rà gate hiện tại — page `nut-chuc-nang` resolve
   root qua `authority.ts` (enrich BuildLoginStatusOpr), client
   ẩn Tạo/Sửa/Xóa/Ủy quyền khi không root, BFF 403
   `FORBIDDEN_ROOT_ONLY` cho 5 action ghi ModuleButton,
   `saveButtonOrgs` đã chặn payload invalid trước fetch
   (dot-2590/2597). Mẫu app tương tự: OpenMRS/Bahmni privilege
   khai tường minh từng endpoint, ẩn nút UI không phải bảo mật;
   tài khoản demo/test phải đánh dấu, tắt ở production, audit
   được (OWASP least-privilege + test account hygiene).
2. **Review (senior tự approve):** fake chỉ mở đúng panel ủy
   quyền (3 action Organizes), KHÔNG Submit/Delete nút (A403
   form vẫn root thật), không action ngoài họ ModuleButton.
   Hai điều kiện đồng thời: env demo `HIS_DEMO_FAKE_ISROOT='1'`
   (mặc định tắt, `'true'`/thiếu đều tắt fail-closed) + operator
   đánh dấu ZZFAKE cả mã lẫn tên. Username đơn thuần không bao
   giờ là quyền: production không đặt env thì ZZFAKE sót lại vẫn
   403 như non-root. Không hardcode mật khẩu, không tạo user DB
   thật ở slice này — parent quyết định seed tài khoản demo
   `ZZFAKE_ROOT` (tên hiển thị chứa ZZFAKE) bằng script seed/dọn
   riêng khi live-check, theo mục 7.
3. **Development:** `src/lib/module-button-isroot-fake.ts` (gate
   thuần `isFakeRootOperator` + `authorizeModuleButtonWrite`:
   root thật qua 5 action, fake qua 3 action ủy quyền, non-root
   403, payload Organizes invalid 400 trước ghi gồm khóa lạ
   audit/`*`/trùng/vắng orgList; `[]` tường minh = xóa hết như
   gốc), page truyền `canAuthOrgs/isFakeRoot`, client hiện nút
   Ủy quyền + banner ZZFAKE cho fake, Tạo/Sửa/Xóa vẫn chỉ root
   thật.
4. **Testing:** `tests/unit/dot2778-*.test.ts` — fake qua,
   non-root/env tắt 403, least-privilege Submit/Delete 403,
   biến thể mã/tên bị từ chối, invalid payload 400 +
   `saveButtonOrgs` 0 fetch. FAIL-on-base trước khi code.
5. **Review:** tự review diff đúng allowed-path, không chạm
   `base-bff.ts`/session/`Shell.tsx`; residual BFF wiring ghi
   thẳng dưới đây, không tự promote A111/A113/A403.
6. **Publishing:** commit branch slice, parent verify/merge +
   wiring BFF + seed fake + live-check desktop/mobile mới xét
   promote fake-flow.

## Thiết kế tài khoản/operator fake (cho parent seed demo)

| Hạng mục | Giá trị |
|---|---|
| Mã đăng nhập (userCode) | `ZZFAKE_ROOT` (hoặc `ZZFAKE_ROOT_<suffix số/chữ hoa>`) |
| Tên hiển thị (userName) | chứa `ZZFAKE`, vd `ZZFAKE Quản trị gốc demo` |
| Phạm vi quyền | chỉ panel Ủy quyền cơ sở ModuleButton: `UpdateAuthOrganizeList`, `AuthAllOrganize`, `AuthCancelAllOrganize` |
| Không được | Submit/Delete nút, mọi action admin/root khác, đổi mật khẩu hộ, cấu hình hệ thống |
| Bật demo | `HIS_DEMO_FAKE_ISROOT=1` ở env deployment demo duy nhất |
| Production thật | KHÔNG đặt env (hoặc ≠ `1`); xóa tài khoản ZZFAKE; `SELECT` đếm ZZFAKE = 0 trước go-live; audit log phải phân biệt được ZZFAKE |
| Mật khẩu | do parent cấp qua kênh an toàn khi seed, không ghi vào code/docs/log; buộc đổi sau live-check nếu còn giữ demo |

## Residual trung thực

- **BFF wiring chưa làm (ngoài allowed-path):** dispatch trong
  `base-bff.ts` vẫn gate 5 action bằng `resolveRootAuthority`
  thật, nên fake mở được panel nhưng POST ghi vẫn 403 cho tới
  khi parent wiring `authorizeModuleButtonWrite` vào nhánh
  root-only (kèm audit `FAKE_ROOT_DEMO`) ở slice/parent commit
  riêng. Slice này không trình bày panel mở là ghi đã qua và
  không promote A111/A113.
- Chưa seed tài khoản, chưa bật env, chưa live-check: promote
  cần parent seed ZZFAKE + bật env demo + wiring BFF +
  web-check desktop/mobile (fake qua panel/lưu, non-root 403,
  invalid payload 0 ghi, session không timeout) rồi ghi ma trận
  "PASS (fake-flow, chờ production data thật)".
- A403 (Form/px) không đổi: fake không sửa nút; tiêu chí A403
  vẫn cần root thật hoặc quyết định riêng, không mượn fake này.

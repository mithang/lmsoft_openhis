# Quyết định Việt Nam cho nhóm 3/4 — web-base-hosp (vòng 138, dot-2763)

Base V2.2 `eefc32fff`, ma trận 423/461, 38 PARTIAL. Ủy quyền: user 2026-12-26 11:06 ICT (tự quyết theo luật VN, không hỏi lại) + 10:52 ICT (data fake được phép, production nhập thật). Senior tự approve theo quy trình 6 bước. Tài liệu này chốt TIÊU CHÍ; promote PASS vẫn cần code + targeted test + parent merge + live web-check desktop/mobile 0 POST ghi ngoài ý muốn như mọi vòng.

## Nguyên tắc chung suy từ luật VN

1. Dữ liệu sức khỏe trong hồ sơ bệnh án là dữ liệu cá nhân nhạy cảm (Luật BVDLCN 91/2025/QH15 + NĐ 356/2025/NĐ-CP thay NĐ 13/2023 từ 01/01/2026; Luật KBCB 15/2023/QH15 Điều 10, 69): least-privilege, đúng mục đích, tối thiểu hóa, audit truy cập/sửa, không sửa làm sai lệch hồ sơ (Điều 7 Luật KBCB).
2. Hồ sơ bệnh án điện tử giá trị pháp lý như giấy (Điều 69 Luật KBCB; TT 13/2025/TT-BYT thay TT 46/2018): ký/xác nhận điện tử theo TT13 Điều 3, chữ ký số theo Luật Giao dịch điện tử 20/2023/QH15 Điều 22–23; lưu trữ theo TT 33/2025/TT-BYT (nội/ngoại trú 10 năm, nhóm đặc biệt 20 năm, tử vong 30 năm, sự cố y khoa vĩnh viễn).
3. BHYT: Luật BHYT sửa đổi 51/2024/QH15 + NĐ 188/2025/NĐ-CP — dữ liệu chi phí phải xác thực điện tử (ký số tổ chức) từ 01/01/2026 mới được quỹ thanh toán; XML theo QĐ 130/QĐ-BYT sửa đổi 4750/3176 (QĐ 4210 hết hiệu lực 01/07/2024).
4. An toàn hệ thống: Luật ATTT mạng 86/2015/QH13 (phân cấp độ 1–5), Luật An ninh mạng 24/2018/QH14 + NĐ 53/2022/NĐ-CP — HIS bệnh viện tối thiểu thiết kế theo cấp độ 3 (tự quyết: dữ liệu nhạy cảm quy mô cơ sở KCB; production đánh giá chính thức khi triển khai thật).

## 1. A401/A499 Details superset

Quyết định: chấp nhận superset (form Sửa điền sẵn) NHƯNG "Chi tiết" mở ở chế độ chỉ-đọc (field disabled, không nút Lưu), nút "Sửa" riêng chuyển sang sửa và chịu gate X-07 + audit. Lý do: gốc chỉ-đọc là hành vi an toàn; superset không gate vi phạm least-privilege với dữ liệu nhạy cảm; chỉ-đọc mặc định giữ parity hành vi gốc + giữ tiện ích Next. Hệ quả: slice UI nhỏ 2 trang + test readonly + live-check.

## 2. A346/X-26 Admin reset mật khẩu

Quyết định: mở `User_SubmitRevisePassword` cho bộ ba admin (IsRoot/IsAdministrator/hosp administrator) qua BFF; admin thường không reset được tài khoản IsRoot; bắt buộc: audit log (ai reset ai, thời gian, IP), buộc đổi mật khẩu lần đăng nhập kế, mật khẩu tạm sinh ngẫu nhiên hiển thị 1 lần không lưu plaintext/log. Backend không kiểm admin → gate BFF là biên duy nhất, ghi residual; production bổ sung kiểm tra phía API khi sửa backend. Tự đổi mật khẩu cá nhân (A350) giữ nguyên.

## 3. X-07 Gate 20 action nhạy cảm

Quyết định: gate admin bộ ba tại BFF cho 20 action `login-only-sensitive-identity` (authz-matrix r114): Organize_DeleteForm, Organize_SubmitForm, Role_DeleteForm, Role_SubmitForm, Role_SubmitRoleUser, User_DisabledAccount, User_EnabledAccount, User_UpdateUserRole, User_SubmitUserStaff, User_SubmitUserYfbm, Module_DeleteForm, Module_SubmitForm, Application_AuthAllOrganize, Application_AuthCancelAllOrganize, Application_SubmitForm, Application_UpdateAuthOrganizeList, SysGlobalConfig_SubmitForm, Registor_SubmitForm, SysMedicineAuthority_SubmitForm, SysMedicineAuthorityRelation_UpdateAuthority. Kèm audit log mọi lần gọi (kể cả bị 403). 12 org-structure + 60 master-data: giữ login-only + org-scope + audit vòng này (tránh khóa nghiệp vụ danh mục thật); production map role×module theo Sys_ModuleButton khi bệnh viện có ma trận role thật — ghi là giai đoạn 2, không chặn xóa Web MVC nếu audit + gate 20 đã live PASS (tiêu chí tự quyết). Test bắt buộc: tài khoản fake không-admin bị 403 cả 20, admin qua được gate (invalid payload để 0 ghi DB thật khi live-check).

## 4. X-04/X-09/X-06 Session/BFF trust

Quyết định production: session store Redis (bền qua restart, share multi-instance), cookie HttpOnly + Secure + SameSite=Lax (Strict nếu không cần SSO cross-site), idle timeout 30 phút trượt, absolute cap 12 giờ, rotate session id sau login/đổi quyền, logout hủy phía server. BFF svc credential: secret store/env, không commit, rotation ≤90 ngày hoặc khi nghi lộ, backend API chỉ nhận từ mạng nội bộ BFF + identity ký kèm (không tin body trần từ client). Demo hiện tại in-memory được phép tiếp tục cho live-check nhưng X-06 chỉ promote khi Redis store live PASS (restart không logout).

Cập nhật dot-2792 (review143): Secure cookie khi production hoặc `NEXT_PUBLIC_APP_URL` https (không có công tắc hạ Secure ở production; clear-cookie cùng tiêu chí). Identity envelope gỡ control-char, userCode rỗng fail-closed tại BFF (không fallback danh tính svc vào audit). Envelope Base ký HMAC `identitySig` (userCode/userName/OrganizeId/Timestamp/TokenType) khi `BFF_SESSION_SECRET` đặt tường minh — staged, backend chưa verify (trường vào `BaseRequest.Extra`), residual: parent đặt secret env khi deploy + backend bật verify. Ký HMAC giá trị cookie session cần sweep migration riêng (124 file test helper cookie bare-id + đá phiên live) — chưa làm trong slice này, ghi residual.

Cập nhật dot-2801 (review144): không ký `identitySig` bằng secret mặc định dev (mọi môi trường, sau trim) hay secret production <32 ký tự; `sessionSecret()` production fail-closed cùng tiêu chí + trim nhất quán (backend verify phải trim env tương tự). Verify chữ ký chỉ nhận Timestamp ICT trong ±5 phút chống replay — backend bật verify phải áp cùng cửa sổ. Identity/audit gỡ thêm C1/bidi/zero-width, userCode >128 fail-closed. Mật khẩu tự đổi/admin reset (X-26) phải có chữ cái + chữ số Unicode thật, không ký tự điều khiển (bịt bypass toàn số/chữ fullwidth của regex gốc). Residual production giữ nguyên: parent đặt `BFF_SESSION_SECRET` thật qua secret store khi deploy + backend verify identitySig + must-change sau admin reset.

Cập nhật dot-2807 (review145): production thiếu `BFF_SESSION_SECRET` hợp lệ (thiếu/dev/<32 sau trim/placeholder) bị chặn hai lớp — launcher `run-next-portal.sh` từ chối khởi động web-base-hosp (parse `.env.local` không source, không in giá trị; env tiến trình ưu tiên) và dispatch `/api/base` 502 `IDENTITY_CONFIG` trước upstream. `identitySig` client mọi hoa-thường/cấp lồng bị cắt tại BFF (sanitize cũ chưa cấm, khóa trùng mơ hồ với bind .NET). `verifyIdentityEnvelope` (lib/session-identity-guard) là hợp đồng verify tầng BFF cho backend đối chiếu: đúng 1 khóa sig + TokenType + HMAC + Timestamp ±5 phút; identity giả/sig giả/replay ngoài cửa sổ bị chặn. Residual: parent đặt secret thật trước deploy/rebuild (không có là portal không khởi động — đúng fail-closed), backend C# bật verify + nonce chống replay trong cửa sổ (slice1), đường callBase trực tiếp ngoài /api/base (doi-mat-khau/visit-num) chưa qua guard dispatch, must-change sau admin reset.

Cập nhật dot-2813 (review146): ký HMAC cookie session `id.sig` bằng `BFF_SESSION_SECRET` (domain riêng) khi secret hợp lệ — normalize tại mọi entry `session.ts`, store/Redis/tombstone giữ id trần; production + secret hợp lệ từ chối bare-id (cookie cũ tự lành qua adopt SSO/login mint signed), ngoài production/chưa secret giữ bare dev/test, sig sai fail-closed mọi môi trường. `callBase` tự chặn `IDENTITY_CONFIG` ở production thiếu secret trước token/fetch (bịt đường trực tiếp doi-mat-khau/visit-num qua mặt guard dispatch dot-2807) và `buildBaseEnvelope` cắt `identitySig` client mọi hoa-thường/cấp lồng tại nguồn. Redis fail-closed + idle 30m/cap 12h giữ nguyên dot-2767 (regression test). Residual: backend C# verify identitySig + nonce replay trong cửa sổ (slice backend), rotate secret ≤90 ngày vận hành, must-change sau admin reset.

## 5. X-03/A020 Menu động

Quyết định: đích là menu động theo quyền (authorizeMenu/Sys_Module) — người dùng chỉ thấy menu được cấp (least-privilege hiển thị, giảm lộ cấu trúc hệ thống); Shell tĩnh là fallback khi API menu lỗi với tập tối thiểu (trang chủ/đăng xuất/thông báo lỗi), tuyệt đối không fallback thành full menu. Menu ẩn không thay gate action X-07. Promote khi live-check 2 tài khoản fake khác quyền thấy menu khác nhau đúng dữ liệu cấp quyền.

## 6. X-15 In ấn/báo cáo

Phạm vi chốt: (a) in/xuất PDF biểu mẫu theo TT 32/2023/TT-BYT — ưu tiên bìa hồ sơ, phiếu khám, phiếu theo dõi/chăm sóc, giấy cam kết, bản tóm tắt hồ sơ bệnh án; render HTML→PDF phía server, mẫu đúng mã BV1/BV2, có tên cơ sở/mã người bệnh/thời gian in/người in; (b) bảng kê chi phí KCB + xuất XML giám định BHYT QĐ 130 ký số tổ chức (demo cert fake đánh dấu ZZFAKE, production chứng thư thật của cơ sở); (c) CRUD cây báo cáo ReportManagement giữ như hiện tại. Ngoài phạm vi: Report Server/DCWriter (Windows-only) — không port, thay bằng (a); hóa đơn điện tử thuế là hệ riêng tích hợp sau. Promote X-15 khi PDF mẫu ưu tiên + XML mẫu live PASS với dữ liệu ZZFAKE.

## 7. Vendor DDL / IsRoot / seed — ZZFAKE

Quyết định: mọi bảng/cột/tài khoản/dòng giả trong demo DB phải chứa dấu `ZZFAKE` (tên bảng/cột phụ, mã/tên dòng, username) + script seed idempotent + script dọn + kiểm tra `SELECT` đếm ZZFAKE = 0 trước go-live production. Áp dụng: cột zt giả cho Dzcf (A021/A111/A153/A154/A155/A296), bảng xt_accessregistor giả (A163), tài khoản IsRoot fake (A113), seed danh mục 0 dòng (X-36), cert ký số fake (X-15). Tiêu chí promote bằng fake: flow UI→BFF→API→DB đọc/ghi đúng với dữ liệu ZZFAKE live desktop+mobile + targeted PASS + ghi rõ trong ma trận "PASS (fake-flow, chờ vendor/production data thật)" — không trình bày fake là dữ liệu thật; khi vendor DDL/data thật về, chạy lại live-check thay thế, nếu lệch schema thì mở lại PARTIAL. YiBao đồng bộ: ngoài phạm vi VN (hệ BHYT Trung Quốc gốc), production VN thay bằng cổng giám định BHYT BHXH — ghi residual tích hợp, không chặn promote fake-flow của các mục trên.

## Hệ quả triển khai / thứ tự vòng sau

AUTHZ (X-07+A346) → FAKE-SEED + live A113/A163/Dzcf/X-36 → DETAILS → SESSION Redis → MENU động → PRINT/PDF+XML. Mỗi slice disjoint path, 1 build RAM-gated, 1 web-checker live, parent merge/promote.

# Ma trận review100 — web-base-web (Base Web) vs Web MVC gốc

- **Lập:** 2026-12-30, slice 1/6 dot-3343, từ V2.2 `2a59fdec6`.
- **Cập nhật:** vòng 14 slice S6, branch `dot-r14-baseweb-s6-docs`, từ V2.2 `5eeac579f`: ghi kết quả thật vòng 13 là **PASS-code 112/112** giữ nguyên trên mẫu số hiệu lực 112, đợt L1 đạt trọn 10/10 gồm chứng minh phiên trượt (sliding) quá 30 phút, đợt L2 đạt 11/16 và 5 mục ủy quyền còn lại ở trạng thái **PARTIAL** tầng kiểm tra trực tiếp với defect trạng thái tích chọn (checkstate), `AuthCancelAll` và số đếm (counts); tổng **PASS live đề nghị 21/112** (10 + 11) mới là đề nghị chờ parent kiểm chứng, slice này không tự nâng PASS live nên PASS live chính thức vẫn **0/112** và cổng xóa Web MVC vẫn đóng. Hai defect dữ liệu riêng, chưa sửa, ghi tách khỏi ma trận 112 mục: mô tả cơ sở còn CJK = 6 và tên hàng giả ZZFAKE mất dấu do mã hóa (encoding) của cơ sở dữ liệu. Chi tiết ở mục vòng 14 cuối ma trận và `docs/round14-s6-workflow.md`. Trước đó: vòng 12 slice 4, dot-3420, từ nền `26670d244`: ghi trạng thái thật vòng 11 là **bản dựng bị chặn ở bước kiểm tra mã (lint), 0 lần đăng nhập**, nên đợt L1 và L2 vòng 11 chưa chạy được, **PASS live vẫn 0/112** và trần PASS live **26/112** của vòng 11 chưa đạt; kế hoạch vòng 12 chạy lại L1 đủ 10 mục LC-001 đến LC-010 kèm chứng minh phiên trượt quá 30 phút, L1 đạt trọn mới chạy L2 họ F3 đủ 16 mục LC-024 đến LC-039, không nâng PASS khi chưa có bằng chứng trực tiếp vòng 12 và parent kiểm chứng; chi tiết ở mục vòng 12 cuối ma trận và `docs/round12-workflow.md`. Trước đó: vòng 10 slice 6/6 dot-3404, từ V2.2 `6596f506d`: ghi kết quả đợt kiểm tra trực tiếp L1 vòng 9 là **PASS 8/10**, **PARTIAL LC-002**, **FAIL LC-010**; chưa nâng PASS live khi chưa có bằng chứng vòng 10 (PASS live vẫn **0/112**), ma trận giữ nguyên **PASS-code 112/112** trên mẫu số hiệu lực 112; chi tiết ở mục vòng 10 cuối ma trận và `docs/round10-workflow.md`. Trước đó: vòng 9 slice 6/6 dot-3399, từ V2.2 `849ed8402`: vòng 9 là review round tiếp theo tiến tới 100 vòng review thật, ma trận vẫn **PASS-code 112/112** trên mẫu số hiệu lực 112, đợt kiểm tra trực tiếp L1 đang chạy trong vòng này và chưa mục nào được tự nâng PASS live (PASS live **0/112**) khi chưa có bằng chứng trực tiếp và parent kiểm chứng; chi tiết ở mục vòng 9 cuối ma trận và `docs/round9-workflow.md`. Trước đó: vòng 7 slice 5/6 dot-3386, từ V2.2 `9dc0a53f7`: ghi `identitySig` là mục **đang làm, chưa live** (registry `docs/identity-sig-registry.md` + kế hoạch kiểm tra trực tiếp 112 mục theo họ trang ở cuối ma trận); không mục nào đổi trạng thái, không tự nâng PASS live khi chưa có bằng chứng trực tiếp, mẫu số hiệu lực vẫn **112** và **PASS-code 112/112**. Trước đó: vòng 6 slice 6/6 dot-3381, từ V2.2 `e7c15756a`: ghi quyết định tự quyết mẫu số hiệu lực **112** (loại 18 BLOCKED chết/hard-ban + 1 MISSING `Login/GetUALoginAddres` theo quyết định fail-closed không lộ token dot-3352), còn **PASS-code 112/112** trên mẫu số hiệu lực; lịch sử denominator 131 giữ nguyên bên dưới. Trước đó: vòng 5 slice 1/6 dot-3369, từ V2.2 `93acf56af` (đã gồm vòng 1 dot-3343..3348, vòng 2 dot-3349..3354, vòng 3 dot-3355..3361 và vòng 4 dot-3362..3368 đã merge, riêng dot-3364 không có commit riêng — xem delta thật vòng 4): ghi delta thật vòng 4 vào bảng trạng thái; mọi PASS vẫn là PASS-code, chưa live-check vòng review100. Chưa xóa Web MVC ở slice này: chỉ xóa sau khi live-check vòng review100 đạt và parent verify.
- **Nguồn gốc:** `Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Controllers` (20 controller concrete + `ControllerBase` trừu tượng hoá Details) + base dùng chung `NewtouchHIS.Framework.Web` (`BaseController`/`OrgControllerBase`/`LoginBaseController` trong `Newtouch.HIS.SSO`).
- **Đối chiếu Next:** `nextjs/apps/web-base-web/src/app` (route), BFF `src/app/api/base` + allowlist `src/lib/base-actions.ts` (HOSP.API `BaseController`, contract `<Controller>_<Action>`), caller UI trong `src`.
- **Tài liệu cũ:** `ROUTE-INVENTORY.md` (2026-12-11) giữ làm lịch sử; trạng thái SHELL/BLOCKED-NO-API trong đó đã lỗi thời sau dot-147 (BFF /api/base) và các vòng sau — ma trận này thay thế về trạng thái.

## Denominator (mẫu số)

Đếm lại từ source, không copy số cũ:

| Thành phần | Số |
|---|---:|
| Action tường minh ở 20 controller concrete (gồm 6 override Index/Form) | 82 |
| Kế thừa LoginBaseController (GetAuthCode, CheckLogin, OutLogin, GetUALoginAddres) | 4 |
| Kế thừa Index/Form/Details của 17 controller danh mục (51 ô − 6 override đã đếm) | 45 |
| **Tổng denominator** | **131** |

Kiểm chứng phụ: 21 file controller (20 concrete + ControllerBase), 51 file `.cshtml` (17 Index + 17 Form danh mục, Organize Details, Application Organizes, SysMedicineFormulation CorrelationUsage, Home Index/Default/About, Login Index, Organize Applications mồ côi không action, 7 Shared, 2 cấu hình view). View mồ côi `Organize/Applications.cshtml` không có action nên không vào denominator; route Next `/co-so/ung-dung` vẫn tồn tại.

**Denominator hiệu lực đã quyết định (vòng 6, dot-3381):** 131 − 18 BLOCKED chết/hard-ban (16 Details không view + `Login/GetAuthCode` captcha tắt + `Home/GetNewFieldUniqueValue` cấm gọi) − 1 MISSING `Login/GetUALoginAddres` (quyết định fail-closed không lộ token, dot-3352) = **112**. Trên mẫu số hiệu lực này: **PASS-code 112/112**, PARTIAL 0. Lịch sử: trước vòng 6 đoạn này ghi mẫu số hiệu lực đề xuất 113 và "cần user ký; slice này không tự loại"; quyết định vòng 6 thay thế ghi chú đó theo căn cứ ở mục quyết định ngay dưới, còn denominator lịch sử 131 và toàn bộ bảng 131 mục giữ nguyên để đối chiếu.

## Quyết định mẫu số hiệu lực 112 (tự quyết vòng 6, dot-3381)

- **Căn cứ tự quyết, không hỏi lại user:** lệnh đứng của user ngày 2026-12-26 — ứng dụng Việt Nam, tiêu chí theo luật pháp Việt Nam thì tự nghiên cứu rồi ra quyết định, ghi tài liệu, không hỏi lại; dữ liệu giả chỉ dùng khi đánh dấu rõ và dữ liệu thật để dành production. Tiền lệ cùng loại: web-base-hosp được user ký bỏ 56 route chết ở gốc + 21 mục blocked ngày 2026-12-25, mẫu số hiệu lực còn 461 mục. Quyết định này áp cùng nguyên tắc cho web-base-web và được ghi tại đây để user đọc, không trình ký lại.
- **Loại 18 BLOCKED chết/hard-ban:** 16 action `Details` kế thừa `ControllerBase.Details` nhưng không có view `Details.cshtml` tương ứng nên chết ngay ở gốc Web MVC (chỉ `Organize/Details` có view và đã PASS); `Login/GetAuthCode` là captcha đã tắt ở gốc (`Is_CheckChkCode=false`, gốc trả 404) nên không có chức năng để port; `Home/GetNewFieldUniqueValue` ghi DB Sett để sinh số chứng từ, thuộc hard-ban cấm gọi probe, không port chiều gọi từ cổng này. Cả 18 mục giữ nguyên trạng thái BLOCKED trong bảng lịch sử 131, chỉ loại khỏi mẫu số hiệu lực.
- **Loại 1 MISSING `Login/GetUALoginAddres`:** action gốc ghép địa chỉ cổng đích rồi gắn khóa phiên SSO hiện tại vào địa chỉ trả cho trình duyệt. dot-3352 đã quyết định fail-closed không trả khóa phiên cho trình duyệt và có guard khóa việc không lộ token; port đúng gốc sẽ lộ khóa phiên, trái nguyên tắc an toàn phiên đăng nhập. Mục này giữ nguyên trạng thái MISSING trong bảng lịch sử 131 (không tự nâng PASS, vì chức năng sinh địa chỉ chiều ra không được port), chỉ loại khỏi mẫu số hiệu lực theo quyết định fail-closed đó. Nếu sau này cần chuyển cổng chiều ra, phải thiết kế chuyển hướng phía máy chủ không lộ token và mở mục mới, không hồi sinh action gốc.
- **Kết quả:** mẫu số hiệu lực **112**, PASS-code **112/112**, PARTIAL 0. `ClientsData/GetClientsDataJson` nằm trong mẫu số hiệu lực và đã đóng ở vòng 3 bằng dot-3355 (endpoint API thật + caller giao diện thật).
- **Cổng xóa Web MVC chưa mở ở slice này:** 112/112 mới là PASS-code. Chỉ khi live-check vòng review100 (đăng nhập thật, dữ liệu thật, ghi đảo ngược, desktop + mobile, session không timeout) đạt trên cả 112 mục và parent verify xong mới được xóa Web MVC của Base Web; slice dot-3381 chỉ ghi tài liệu, không xóa Web MVC, không merge, không push. Nếu live-check phát hiện mục nào hỏng, mục đó quay về PARTIAL/MISSING trên mẫu số hiệu lực và cổng xóa đóng lại tới khi sửa xong và kiểm lại.

## Trạng thái hiện tại sau vòng 4 đã merge (bằng chứng code, chưa live-check vòng review100)

Khởi đầu dot-3343: PASS 106 / PARTIAL 5 / MISSING 1 / BLOCKED 19. Vòng 1 đã merge: dot-3347 đóng 3 PARTIAL thành PASS-code, đưa về PASS 109 / PARTIAL 2 / MISSING 1 / BLOCKED 19; dot-3348 ngoài denominator. Delta thật vòng 2 đã merge (dot-3349..3354, chi tiết ở mục delta thật vòng 2): dot-3349 + dot-3352 đóng `Login/ReturnSSOHome` PARTIAL thành PASS-code, dot-3350 đóng `Organize/GetGridJson` PARTIAL thành PASS-code; dot-3352 ghi quyết định fail-closed cho `Login/GetUALoginAddres` nhưng mục này vẫn MISSING (không tự nâng, lý do ở mục 6); dot-3351 (biểu mẫu), dot-3353 (dữ liệu/API) và dot-3354 (tài liệu/guard) nằm ngoài denominator nên không đổi số mục. Delta thật vòng 3 đã merge (dot-3355..3361, chi tiết ở mục delta thật vòng 3): dot-3355 đóng `ClientsData/GetClientsDataJson` (mục 13) từ BLOCKED thành PASS-code bằng endpoint HOSP.API thật, allowlist BFF và caller giao diện thật `ClientsDataPanel` ở `/tu-dien`; dot-3356 là chính bản ghi delta vòng 2 của ma trận này; dot-3357 (Shell/trang chủ/đăng nhập premium ocean), dot-3358 (bảng/CRUD premium ocean), dot-3359 (biểu mẫu trợ năng), dot-3360 (quét tiếng Việt có dấu/ocean) và dot-3361 (bổ sung import `TopOrgsClient`, sửa README) nằm ngoài denominator nên không đổi số mục. Delta thật vòng 4 đã merge (dot-3362..3368, chi tiết ở mục delta thật vòng 4): cả 7 slice đều nằm ngoài denominator hoặc không có commit riêng (dot-3364) nên không mục nào đổi trạng thái và số mục giữ nguyên. PASS ở đây vẫn là PASS-code, chưa phải PASS live-check. Vòng 6 slice 6/6 (dot-3381) không đổi trạng thái mục nào trong bảng 131, chỉ ghi quyết định mẫu số hiệu lực 112 ở đầu ma trận: PASS-code 112/112 trên mẫu số hiệu lực, chờ live-check + parent verify mới xóa Web MVC.

| Trạng thái | Số | Nghĩa ở vòng khởi đầu này |
|---|---:|---|
| PASS | 112 | Route/BFF tồn tại + caller UI thật + action trong allowlist/backend tương ứng, không dấu hiệu chặn trong code. Đây là PASS-code khởi đầu; vòng review100 phải live-check (đăng nhập, dữ liệu thật, ghi đảo ngược, desktop+mobile, session) mới giữ PASS. |
| PARTIAL | 0 | Hai PARTIAL sau vòng 1 (`Login/ReturnSSOHome`, `Organize/GetGridJson`) đã đóng ở vòng 2 và vòng 3, vòng 4 không phát sinh PARTIAL mới; không còn mục PARTIAL. |
| MISSING | 1 | `Login/GetUALoginAddres`: chưa có route/UI tương đương; quyết định fail-closed ở dot-3352 là quyết định không port chiều ra, không phải chức năng đã port nên không tính PASS. Vòng 6 (dot-3381) loại mục này khỏi mẫu số hiệu lực theo quyết định fail-closed đó; trạng thái MISSING trong lịch sử 131 giữ nguyên. |
| BLOCKED | 18 | 16 Details chết ở gốc + 2 hard-ban; `ClientsData/GetClientsDataJson` đã hết BLOCKED nhờ dot-3355. Vòng 6 (dot-3381) loại cả 18 mục khỏi mẫu số hiệu lực; trạng thái BLOCKED trong lịch sử 131 giữ nguyên. |
| **Tổng** | **131** | PASS 112 + PARTIAL 0 + MISSING 1 + BLOCKED 18 = 131 (lịch sử). Trên mẫu số hiệu lực đã quyết định vòng 6 (131 − 18 − 1 = 112): **PASS-code 112/112**. Chưa live-check vòng review100 và chưa parent verify nên chưa xóa Web MVC. |

## Ma trận từng mục (131)

| # | Controller/Action gốc | Route Next.js / BFF | Trạng thái | Ghi chú |
|---:|---|---|---|---|
| 1 | `Login/Index` | `/login` | PASS | Form đăng nhập; captcha tắt đúng gốc |
| 2 | `Login/CheckLogin` | BFF `POST /api/auth/login` | PASS | Kế thừa LoginBaseController; qua BaseAPI CheckPwd |
| 3 | `Login/GetAuthCode` | — | BLOCKED | HARD-BAN: captcha tắt (`Is_CheckChkCode=false`), gốc trả 404 |
| 4 | `Login/OutLogin` | BFF `POST /api/auth/logout` + nút Đăng xuất | PASS | Kế thừa LoginBaseController |
| 5 | `Login/UALogin` | middleware rewrite → BFF `GET /api/auth/sso-adopt` | PASS | Nhận phiên SSO Redis (dot-96, 11/11) |
| 6 | `Login/GetUALoginAddres` | — | MISSING | Kế thừa LoginBaseController; dot-3352 quyết định fail-closed không port chiều ra và có guard không lộ token, nhưng gốc sinh địa chỉ cổng đích kèm khóa phiên SSO nên chức năng chưa được port: vẫn MISSING, không tự nâng PASS trong lịch sử 131; vòng 6 dot-3381 loại mục này khỏi mẫu số hiệu lực 112 theo quyết định fail-closed đó |
| 7 | `Login/ReturnSSOHome` | BFF `GET /api/auth/return-sso-home` + nút Về trang chủ SSO | PASS | dot-3349 + dot-3352: hủy phiên cổng này, xóa cookie cờ đăng nhập, về trang chủ SSO theo cấu hình fail-closed (thiếu/sai thì về `/login`), không chạm phiên SSO; PASS-code, chưa live-check vòng review100 |
| 8 | `Home/Index` | `/` (Shell + tổng quan) | PASS | Guard chưa đăng nhập → `/login` |
| 9 | `Home/Default` | `/` (nội dung tổng quan + biểu đồ) | PASS | Gộp vào trang chủ, không iframe như gốc |
| 10 | `Home/About` | `/gioi-thieu` | PASS | Trang tĩnh |
| 11 | `Home/GetVisitNum` | BFF `GET /api/visit-num` → HOSP.API `Home_GetVisitNum` | PASS | Biểu đồ 12 tháng dữ liệu thật (dot-161) |
| 12 | `Home/GetNewFieldUniqueValue` | — | BLOCKED | HARD-BAN: ghi DB Sett sinh số chứng từ, cấm gọi probe |
| 13 | `ClientsData/GetClientsDataJson` | `/tu-dien` (`ClientsDataPanel`) + BFF `GET /api/base?action=ClientsData_GetClientsDataJson` | PASS | dot-3355: endpoint HOSP.API thật `BaseController.ClientsData_GetClientsDataJson`, allowlist BFF và caller giao diện thật với parser fail-closed; PASS-code, chưa live-check vòng review100 |
| 14 | `ItemsData/Index` | `/tu-dien` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 15 | `ItemsData/Form` | `/tu-dien` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 16 | `ItemsData/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 17 | `ItemsData/GetSelectJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 18 | `ItemsData/GetGridJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 19 | `ItemsData/GetFormJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 20 | `ItemsData/SubmitForm` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 21 | `ItemsType/Index` | `/du-lieu-co-ban/sys-items` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 22 | `ItemsType/Form` | `/du-lieu-co-ban/sys-items` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 23 | `ItemsType/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 24 | `ItemsType/GetTreeSelectJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 25 | `ItemsType/GetTreeJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 26 | `ItemsType/GetTreeGridJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 27 | `ItemsType/GetFormJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 28 | `ItemsType/SubmitForm` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 29 | `Organize/Index` | `/co-so` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 30 | `Organize/Form` | `/co-so` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 31 | `Organize/Details` | `/co-so/chi-tiet` | PASS | Controller duy nhất có view Details gốc |
| 32 | `Organize/GetGridJson` | `/co-so` + BFF `POST/GET /api/base` (`Organize_GetGridJson`) | PASS | dot-3350: caller UI thật `TopOrgsClient` lưới cơ sở cấp cao nhất chỉ đọc đúng gốc, cây quản trị CRUD giữ nguyên; PASS-code, chưa live-check vòng review100 |
| 33 | `Organize/GetFormJson` | `/co-so` + BFF `POST/GET /api/base` (`Organize_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 34 | `Organize/SubmitForm` | `/co-so` + BFF `POST/GET /api/base` (`Organize_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 35 | `Organize/GetAuthOrganizeList` | `/ung-dung/co-so` + BFF `POST/GET /api/base` (`Organize_GetAuthOrganizeList`) | PASS | dot-3347: caller UI thật `AppOrgAuthClient`, parser fail-closed; chưa live-check vòng review100 |
| 36 | `Application/Index` | `/ung-dung` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 37 | `Application/Form` | `/ung-dung` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 38 | `Application/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 39 | `Application/GetGridJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 40 | `Application/GetFormJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 41 | `Application/SubmitForm` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 42 | `Application/Organizes` | `/ung-dung/co-so` | PASS | dot-3347: chọn ứng dụng + tích từng cơ sở ủy quyền như gốc, kèm cấp/thu tất cả; chưa live-check vòng review100 |
| 43 | `Application/UpdateAuthOrganizeList` | `/ung-dung/co-so` + BFF `POST/GET /api/base` (`Application_UpdateAuthOrganizeList`) | PASS | dot-3347: caller UI thật, danh sách rỗng bị chặn và hướng sang hủy tất cả như gốc; chưa live-check vòng review100 |
| 44 | `Application/AuthAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthAllOrganize`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 45 | `Application/AuthCancelAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthCancelAllOrganize`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 46 | `SysMedicineUnit/Index` | `/du-lieu-co-ban/don-vi-thuoc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 47 | `SysMedicineUnit/Form` | `/du-lieu-co-ban/don-vi-thuoc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 48 | `SysMedicineUnit/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 49 | `SysMedicineUnit/GetGridJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 50 | `SysMedicineUnit/GetFormJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 51 | `SysMedicineUnit/submitForm` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 52 | `SysMedicineFormulation/Index` | `/du-lieu-co-ban/dang-bao-che` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 53 | `SysMedicineFormulation/Form` | `/du-lieu-co-ban/dang-bao-che` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 54 | `SysMedicineFormulation/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 55 | `SysMedicineFormulation/GetGridJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 56 | `SysMedicineFormulation/GetFormJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 57 | `SysMedicineFormulation/submitForm` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 58 | `SysMedicineFormulation/CorrelationUsage` | `/du-lieu-co-ban/dang-bao-che` | PASS | Tab/panel liên hệ cách dùng trong trang dạng bào chế; route cũ `/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung` redirect về tab |
| 59 | `SysMedicineFormulation/GetDosageTree` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetDosageTree`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 60 | `SysMedicineFormulation/submitUsage` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitUsage`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 61 | `SysMedicineUsage/Index` | `/du-lieu-co-ban/cach-dung-thuoc` | PASS | Override Index; trang danh sách BaseCrudClient |
| 62 | `SysMedicineUsage/Form` | `/du-lieu-co-ban/cach-dung-thuoc` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 63 | `SysMedicineUsage/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 64 | `SysMedicineUsage/SubmitForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 65 | `SysMedicineUsage/GetGridJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 66 | `SysMedicineUsage/GetFormJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 67 | `SysMedicineUsage/DeleteForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 68 | `SysMedicineClassification/Index` | `/du-lieu-co-ban/phan-loai-thuoc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 69 | `SysMedicineClassification/Form` | `/du-lieu-co-ban/phan-loai-thuoc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 70 | `SysMedicineClassification/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 71 | `SysMedicineClassification/GetListSelectJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetListSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 72 | `SysMedicineClassification/GetGridJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 73 | `SysMedicineClassification/GetFormJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 74 | `SysMedicineClassification/submitForm` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 75 | `Duty/Index` | `/du-lieu-co-ban/vi-tri` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 76 | `Duty/Form` | `/du-lieu-co-ban/vi-tri` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 77 | `Duty/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 78 | `Duty/GetGridJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 79 | `Duty/GetFormJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 80 | `Duty/SubmitForm` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 81 | `SysDiagnosis/Index` | `/du-lieu-co-ban/chan-doan` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 82 | `SysDiagnosis/Form` | `/du-lieu-co-ban/chan-doan` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 83 | `SysDiagnosis/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 84 | `SysDiagnosis/GetGridJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 85 | `SysDiagnosis/GetFormJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 86 | `SysDiagnosis/SubmitForm` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 87 | `SysNationality/Index` | `/du-lieu-co-ban/quoc-tich` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 88 | `SysNationality/Form` | `/du-lieu-co-ban/quoc-tich` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 89 | `SysNationality/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 90 | `SysNationality/GetGridJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 91 | `SysNationality/GetFormJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 92 | `SysNationality/SubmitForm` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 93 | `SysNation/Index` | `/du-lieu-co-ban/dan-toc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 94 | `SysNation/Form` | `/du-lieu-co-ban/dan-toc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 95 | `SysNation/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 96 | `SysNation/GetGridJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 97 | `SysNation/GetFormJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 98 | `SysNation/SubmitForm` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 99 | `SysMedicineStorageIOMode/Index` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 100 | `SysMedicineStorageIOMode/Form` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 101 | `SysMedicineStorageIOMode/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 102 | `SysMedicineStorageIOMode/GetGridJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 103 | `SysMedicineStorageIOMode/GetFormJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 104 | `SysMedicineStorageIOMode/submitForm` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 105 | `SysTCMSyndrome/Index` | `/du-lieu-co-ban/chung-hau-dong-y` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 106 | `SysTCMSyndrome/Form` | `/du-lieu-co-ban/chung-hau-dong-y` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 107 | `SysTCMSyndrome/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 108 | `SysTCMSyndrome/GetGridJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 109 | `SysTCMSyndrome/GetFormJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 110 | `SysTCMSyndrome/SubmitForm` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 111 | `SysGlobalConfig/Index` | `/cau-hinh-toan-cuc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 112 | `SysGlobalConfig/Form` | `/cau-hinh-toan-cuc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 113 | `SysGlobalConfig/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 114 | `SysGlobalConfig/GetGridJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 115 | `SysGlobalConfig/GetFormJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 116 | `SysGlobalConfig/SubmitForm` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 117 | `RehabChargeClassification/Index` | `/phuc-hoi/phan-loai-phi` | PASS | Override Index; trang danh sách BaseCrudClient |
| 118 | `RehabChargeClassification/Form` | `/phuc-hoi/phan-loai-phi` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 119 | `RehabChargeClassification/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 120 | `RehabChargeClassification/SubmitForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 121 | `RehabChargeClassification/GetRehabChargeClassificationList` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetRehabChargeClassificationList`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 122 | `RehabChargeClassification/GetFormJson` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 123 | `RehabChargeClassification/DeleteForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 124 | `RehabChargeItem/Index` | `/phuc-hoi/khoan-thu` | PASS | Override Index; trang danh sách BaseCrudClient |
| 125 | `RehabChargeItem/Form` | `/phuc-hoi/khoan-thu` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 126 | `RehabChargeItem/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 127 | `RehabChargeItem/GetsfflBindSelect` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetsfflBindSelect`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 128 | `RehabChargeItem/SubmitForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 129 | `RehabChargeItem/GetRehabChargeItemList` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetRehabChargeItemList`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 130 | `RehabChargeItem/GetFormJson` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 131 | `RehabChargeItem/DeleteForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |

## Việc còn lại theo trạng thái (đầu vào cho các slice tiếp theo)

- **PARTIAL (0):** không còn mục PARTIAL sau vòng 4 đã merge.
- **MISSING (1):** `Login/GetUALoginAddres` — gốc (`LoginBaseController.GetUALoginAddres`) ghép địa chỉ cổng đích từ cấu hình host ứng dụng rồi gắn khóa phiên SSO hiện tại vào địa chỉ trả cho trình duyệt; phía Next không có registry host ứng dụng tương đương và dot-3352 đã quyết định fail-closed không trả khóa phiên cho trình duyệt, kèm guard khóa việc không lộ token. Quyết định đó giữ an toàn nhưng không tạo chức năng sinh địa chỉ chiều ra, nên trung thực là vẫn MISSING chứ không phải PASS-code hay PARTIAL. Vòng 6 (dot-3381) tự quyết loại mục này khỏi mẫu số hiệu lực theo quyết định fail-closed đó, không trình ký lại; nếu sau này cần chiều ra thì thiết kế chuyển hướng phía máy chủ không lộ token và mở mục mới.
- **BLOCKED (18):** 16 Details chết ở gốc + 2 hard-ban = 18 mục đã loại khỏi mẫu số hiệu lực ở vòng 6 (dot-3381) theo quyết định tự quyết ghi ở đầu ma trận (lịch sử trước vòng 6: "18 mục chờ user ký loại khỏi mẫu số hiệu lực, không tự loại"); `ClientsData/GetClientsDataJson` đã đóng ở vòng 3 bằng dot-3355 nên không còn trong nhóm BLOCKED.
- **Cổng xóa Web MVC:** mẫu số hiệu lực 112 đã đạt PASS-code 112/112, nhưng chưa live-check vòng review100 và chưa parent verify nên chưa xóa Web MVC ở slice này. Việc còn lại trước khi xóa: live-check đủ 112 mục (đăng nhập thật, dữ liệu thật, ghi đảo ngược, desktop + mobile, session), sửa mọi defect phát hiện và kiểm lại, rồi parent verify mới xóa.
- **Ngoài denominator (không đếm, review riêng):** route Next từ HOSP/BaseAPI không thuộc Base Web gốc — `/du-lieu-co-ban/khoa`, `khu-benh`, `nhom-thu-phi`, `chuc-vu` (trùng Duty), `ma-loi`, `phuong-thuc-tra-tien-mat`, `tinh-chat-benh-nhan` (ItemsData theo loại), `/danh-muc-thuoc`, `/danh-muc-thu-phi`, `/quan-tri/nguoi-dung`. Xoá Web MVC Base Web chỉ gate trên 131 mục trên, nhưng các route phụ này vẫn phải live-check trước demo.
- **Lưu ý comment lỗi thời trong code:** nhiều trang còn comment BLOCKED-NO-API/stub từ trước dot-147 (vd `src/app/tu-dien/page.tsx`, `src/app/co-so/page.tsx`, `src/lib/blocked.ts` mục master-data) trong khi CRUD thật đã nối — slice sau nên sửa comment để không đọc nhầm trạng thái.

## Delta thật vòng 2 đã merge (dot-3349..3354)

| Slice đã merge | Mục | Delta thật |
|---|---|---|
| dot-3349 + dot-3352 | `Login/ReturnSSOHome` (mục 7) | PARTIAL thành PASS-code: route về trang chủ SSO + nút Về trang chủ SSO, fail-closed theo cấu hình, không chạm phiên SSO |
| dot-3350 | `Organize/GetGridJson` (mục 32) | PARTIAL thành PASS-code: caller UI thật lưới cơ sở cấp cao nhất chỉ đọc, cây CRUD giữ nguyên |
| dot-3352 | `Login/GetUALoginAddres` (mục 6) | Không đổi trạng thái: quyết định fail-closed không lộ token được ghi trong mã nguồn và guard, nhưng chức năng gốc chưa được port nên vẫn MISSING, không tự nâng PASS |
| dot-3351, dot-3353, dot-3354 | Ngoài denominator | Biểu mẫu, dữ liệu/API, tài liệu/guard (gồm khóa token ocean xanh biển + trắng): không đổi số mục của ma trận 131 |

Tổng sau delta thật vòng 2: PASS-code 111 / PARTIAL 0 / MISSING 1 / BLOCKED 19 = 131. Điều kiện nêu tại thời điểm đó cho `ClientsData/GetClientsDataJson` đã xảy ra ở vòng 3 bằng dot-3355 (xem mục delta thật vòng 3 ngay dưới); `Login/GetUALoginAddres` chỉ đổi trạng thái khi user ký loại hoặc duyệt thiết kế chiều ra an toàn rồi port xong.

## Delta thật vòng 3 đã merge (dot-3355..3361)

| Slice đã merge | Mục | Delta thật |
|---|---|---|
| dot-3355 | `ClientsData/GetClientsDataJson` (mục 13) | BLOCKED thành PASS-code: endpoint HOSP.API thật, allowlist BFF `ClientsData_GetClientsDataJson`, caller giao diện thật `ClientsDataPanel` ở `/tu-dien` với parser fail-closed; chưa live-check vòng review100 |
| dot-3356 | Ngoài denominator | Bản ghi delta thật vòng 2 của chính ma trận này (111/0/1/19 tại thời điểm đó): không đổi số mục |
| dot-3357 | Ngoài denominator | Shell/trang chủ/đăng nhập premium ocean: không đổi số mục của ma trận 131 |
| dot-3358 | Ngoài denominator | Bảng/CRUD dùng chung premium ocean: không đổi số mục của ma trận 131 |
| dot-3359 | Ngoài denominator | Biểu mẫu trợ năng, hộp thoại xác nhận ocean, lỗi theo trường và cảnh báo dữ liệu chưa lưu: không đổi số mục của ma trận 131 |
| dot-3360 | Ngoài denominator | Quét trang còn thiếu dấu/CJK/teal, đổi token teal sang ocean: không đổi số mục của ma trận 131 |
| dot-3361 | Ngoài denominator | Bổ sung import `TopOrgsClient` sửa lỗi kiểu của dot-3350 và cập nhật README theo số vòng 2: không đổi số mục của ma trận 131 |

Tổng sau delta thật vòng 3: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131. Trên mẫu số hiệu lực đề xuất 113 (chưa ký): PASS-code 112/113, mục còn lại duy nhất là `Login/GetUALoginAddres` MISSING — đóng mục này cần user ký loại khỏi mẫu số, hoặc duyệt thiết kế chiều ra an toàn rồi port và kiểm chứng; slice này không tự loại và không tự nâng PASS. Kể cả khi mục đó đóng, vẫn cần user ký loại 18 mục chết/hard-ban mới có mẫu số hiệu lực 113 chính thức, và mọi PASS vẫn phải qua live-check vòng review100 mới giữ được.

## Delta thật vòng 4 đã merge (dot-3362..3368)

| Slice đã merge | Mục | Delta thật |
|---|---|---|
| dot-3362 | Ngoài denominator | Bản ghi delta thật vòng 3 của chính ma trận này (112/0/1/18 tại thời điểm đó): không đổi số mục |
| dot-3363 | Ngoài denominator | Premium ocean cơ sở/ứng dụng/quản trị người dùng (chỉ trình bày, giữ nguyên dữ liệu/API): không đổi số mục của ma trận 131 |
| dot-3364 | Ngoài denominator | Không có commit riêng trên V2.2: đầu nhánh `dot-3364-baseweb-premium-dulieu` vẫn là `fa489b739` (merge dot-3361) và cây làm việc sạch, nên không có delta để ghi; phần premium dữ liệu cơ bản/thuốc/thu phí thực tế đã vào bằng dot-3368 ở dưới |
| dot-3365 | Ngoài denominator | Xác nhận hành động dòng/xóa qua `OceanConfirmDialog` (trợ năng hộp thoại xác nhận): không đổi số mục của ma trận 131 |
| dot-3366 | Ngoài denominator | Siết typed parser fail-closed cho action `any` và null/count giả ở BFF/base-api: không đổi số mục của ma trận 131 |
| dot-3367 | Ngoài denominator | Quét tiếng Việt có dấu đợt 2: hero ocean cấu hình/phục hồi/từ điển/giới thiệu + guard 0 thiếu dấu/CJK/teal: không đổi số mục của ma trận 131 |
| dot-3368 | Ngoài denominator | Premium ocean dữ liệu cơ bản/danh mục thuốc/danh mục thu phí (`PremiumCatalogHero`): không đổi số mục của ma trận 131 |

Tổng sau delta thật vòng 4: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131. Vòng 4 không đóng thêm mục nào trong denominator và không phát sinh PARTIAL/MISSING/BLOCKED mới, nên số mục giữ nguyên như sau vòng 3. Trên mẫu số hiệu lực đề xuất 113 (chưa ký): PASS-code 112/113, mục còn lại duy nhất là `Login/GetUALoginAddres` MISSING — đóng mục này cần user ký loại khỏi mẫu số, hoặc duyệt thiết kế chiều ra an toàn rồi port và kiểm chứng; slice này không tự loại và không tự nâng PASS. Kể cả khi mục đó đóng, vẫn cần user ký loại 18 mục chết/hard-ban mới có mẫu số hiệu lực 113 chính thức, và mọi PASS vẫn phải qua live-check vòng review100 mới giữ được.

## Số liệu kiểm thử và triển khai (ảnh chụp dot-3369)

- Kiểm thử đơn vị: 181 file `tests/unit/*.test.ts` tại dot-3369 (180 file tại V2.2 `93acf56af` sau vòng 4 đã merge + 1 file guard mới của dot-3369; ảnh chụp trước đó là 175 file tại dot-3362 và 168 file tại dot-3356); slice khác thêm file kiểm thử thì số này tăng, guard chỉ khóa mức tối thiểu để không đỏ oan khi merge song song. Kiểm thử đầu-cuối: 4 file `tests/e2e/*.spec.ts` + 3 file `*.setup.ts`.
- Cập nhật danh mục kiểm thử vòng 19: ảnh chụp 181 file ở trên là số lịch sử tại dot-3369, đã cũ. Mốc khóa tối thiểu hiện hành là **245 file** `tests/unit/*.test.ts` (nền 244 file cộng 1 file kiểm thử phiên của slice S5 vòng 18, khóa tại `tests/unit/round18-s5-session-tests.test.ts`); số file thật đếm tại nền vòng 19 `9d8bb916c` là **249 file**, kiểm thử đầu-cuối vẫn 4 file `tests/e2e/*.spec.ts` cộng 3 file `*.setup.ts`. Chi tiết tại mục vòng 19 ở cuối tài liệu này.
- Triển khai: cổng Next.js của web-base-web là 3538 (khớp `dev`/`start` trong `package.json` và bảng cổng 11 ứng dụng ở `nextjs/deploy/README.md`); cổng .NET gốc 5238 đang shed. Đổi cổng phải sửa cả ba nơi cùng lúc, guard dot-3354 kiểm tra chéo.
- Guard liên quan: dot-3343 khóa ma trận, dot-3344 khóa token ocean, dot-3345 khóa tiếng Việt có dấu/CJK trong mã nguồn, dot-3354 khóa tài liệu có dấu/CJK + token ocean + số liệu kiểm thử/triển khai; dot-3356 cập nhật hai guard ma trận/tài liệu theo delta thật vòng 2 (111/0/1/19); dot-3362 thêm guard khóa delta thật vòng 3 (112/0/1/18, mục 13 PASS, mục 6 vẫn MISSING, mẫu số hiệu lực đề xuất 113 chưa ký); dot-3369 thêm guard khóa delta thật vòng 4 (giữ nguyên 112/0/1/18, dot-3364 không có commit riêng, mọi PASS vẫn là PASS-code chưa live-check).

## Vòng 7 `identitySig`: đang làm, chưa live (dot-3386)

- Vòng 7 ký đường BFF → HOSP.API (`POST /api/Base/<Action>` bằng
  `identitySig`, `POST /api/Auth/GetToken` bằng `bffSig`) theo
  registry `docs/identity-sig-registry.md`: domain phía máy chủ đang
  kiểm chứng, biến môi trường staging và production (chỉ tên biến,
  không ghi giá trị secret), rotation ba pha tối đa 90 ngày, và
  residual BaseAPI/Manage chưa ký kèm lý do.
- Slice dot-3386 chỉ ghi tài liệu và khóa tài liệu; các slice ký
  vòng 7 chạy song song chưa merge vào nền `9dc0a53f7` của slice
  này. Vì vậy `identitySig` ghi là **đang làm, chưa live**: không
  mục nào trong bảng 131 đổi trạng thái, PASS vẫn là PASS-code
  112/112 trên mẫu số hiệu lực, chưa có PASS live nào được ghi.
  Chỉ ghi PASS live từng mục khi có bằng chứng kiểm tra trực tiếp
  theo kế hoạch dưới đây và parent verify; phát hiện defect thì
  mục đó quay về PARTIAL hoặc MISSING trên mẫu số hiệu lực, sửa
  xong kiểm lại mới nâng.
- Cổng xóa Web MVC vẫn đóng: cần kiểm tra trực tiếp đủ 112 mục,
  100 vòng review thật (mục dưới) đạt, rồi parent verify mới xóa.

## Kế hoạch kiểm tra trực tiếp 112 mục theo họ trang

Chia 112 mục của mẫu số hiệu lực theo họ trang để kiểm tra trực
tiếp từng họ trọn vẹn, số mục mỗi họ cộng đúng 112; số thứ tự mục
lấy theo bảng 131 ở trên, 19 mục đã loại khỏi mẫu số hiệu lực
không kiểm tra lại trong kế hoạch này.

| Họ trang | Mục trong bảng 131 | Số mục | Trọng tâm kiểm tra trực tiếp |
| --- | --- | ---: | --- |
| Đăng nhập, trang chủ, từ điển khách | 1, 2, 4, 5, 7, 8, 9, 10, 11, 13 | 10 | Đăng nhập thật tối đa một lần với hash đã kiểm tra, nhận phiên SSO, về trang chủ SSO không lộ khóa phiên, biểu đồ lượt khám dữ liệu thật, đăng xuất; desktop và mobile |
| Từ điển dữ liệu và loại dữ liệu | 14, 15, 17–20, 21, 22, 24–28 | 13 | Lưới, cây, biểu mẫu thêm/sửa, chọn dữ liệu; ghi đảo ngược trên hàng giả đánh dấu rõ, đếm bản ghi trước và sau |
| Cơ sở và ứng dụng | 29–35, 36, 37, 39–45 | 16 | Cây cơ sở, chi tiết cơ sở, lưới cơ sở cấp cao nhất chỉ đọc, ủy quyền cơ sở cho ứng dụng, cấp và thu tất cả; danh sách rỗng bị chặn đúng gốc |
| Thuốc: đơn vị, dạng bào chế, cách dùng, phân loại | 46, 47, 49–51, 52, 53, 55–60, 61, 62, 64–67, 68, 69, 71–74 | 25 | Bốn trang danh mục thuốc, liên hệ cách dùng, xóa biểu mẫu cách dùng; ghi đảo ngược, kiểm tra dữ liệu thật hiển thị đủ dấu tiếng Việt |
| Vị trí, chẩn đoán, quốc tịch, dân tộc | 75, 76, 78–80, 81, 82, 84–86, 87, 88, 90–92, 93, 94, 96–98 | 20 | Bốn trang danh mục dùng chung mẫu CRUD; tìm kiếm, phân trang, biểu mẫu, lỗi theo trường khi dữ liệu không hợp lệ trước khi lưu |
| Phương thức nhập xuất, chứng hậu đông y, cấu hình toàn cục | 99, 100, 102–104, 105, 106, 108–110, 111, 112, 114–116 | 15 | Ba trang danh mục; cấu hình toàn cục chỉ ghi trên hàng giả đánh dấu rõ và khôi phục nguyên trạng sau kiểm tra |
| Phục hồi chức năng: phân loại phí và khoản thu | 117, 118, 120–123, 124, 125, 127–131 | 13 | Danh sách, biểu mẫu, xóa, chọn phân loại phí; ghi đảo ngược, đối chiếu số tiền và mã hiển thị với dữ liệu thật |
| **Tổng mẫu số hiệu lực** |  | **112** | 10 + 13 + 16 + 25 + 20 + 15 + 13 = 112 |

Quy tắc chung cho mọi họ, áp dụng từng vòng kiểm tra:

- Đăng nhập demo tối đa một lần mỗi cổng, kiểm tra script gửi đúng
  hash đã tính trước khi đăng nhập; sai một lần là dừng và điều
  tra, không thử lại. Dùng `http://127.0.0.1:5208` cho SSO.
- Kiểm tra không ghi theo mặc định: probe biểu mẫu phải làm một
  trường không hợp lệ trước khi bấm lưu, kể cả trường hộp kiểm đã
  tích sẵn phải bỏ tích; ghi duy nhất trên hàng giả đánh dấu rõ và
  đảo ngược được, đếm bản ghi trước và sau, công khai ngay mọi
  lần ghi ngoài ý muốn kèm cách dọn.
- Mỗi họ kiểm tra desktop và mobile, ảnh chụp sau đăng nhập, giao
  diện ocean xanh biển và trắng, tiếng Việt đủ dấu, phiên không
  hết hạn sớm khi để yên và khi thao tác liên tục.
- Riêng vòng 7 `identitySig`, trước hoặc cùng lượt kiểm tra họ đầu
  tiên: probe âm không chạm cơ sở dữ liệu (envelope không ký, chữ
  ký giả, chữ ký của action khác, phát lại cùng envelope,
  `GetToken` không ký) đều phải nhận `IDENTITY_SIG_INVALID`;
  luồng thật của mọi họ phải qua khi đã bật kiểm chứng phía máy
  chủ, nếu một họ nhận `IDENTITY_SIG_INVALID` ở luồng thật thì
  dừng, ghi defect, không tắt kiểm chứng để cho qua.
- Bằng chứng mỗi họ: thời gian, mã HTTP và `sub_code` khi có, ảnh
  desktop và mobile, số lần ghi (bằng 0 ngoài hàng giả), kết quả
  phiên và để yên, danh sách defect kèm mục bị hạ trạng thái.

## Tiến tới 100 vòng review

- 100 vòng review là 100 lượt kiểm tra thật, không đếm hình thức:
  mỗi vòng quét đủ 112 mục theo bảy họ trang ở trên đối chiếu gốc
  Web MVC (chức năng, nghiệp vụ, giao diện, phiên), cộng probe âm
  `identitySig` và kiểm tra tài sản giao diện; vòng nào phát hiện
  defect thì sửa, kiểm lại họ chứa defect và ghi delta thật vào ma
  trận này trước khi tính vòng tiếp theo.
- Thứ tự ưu tiên: vòng đầu đóng bằng chứng live 112 mục và
  `identitySig` trên staging; các vòng sau lặp lại toàn bộ bảy họ
  với trọng tâm luân phiên (ghi đảo ngược, trợ năng, mobile, phiên
  dài, lỗi mạng và thử lại không phát lại nonce, rotation secret
  khi tới lịch) để defect hồi quy bị bắt sớm.
- Chỉ khi 100 vòng đạt, ma trận hiệu lực vẫn 112/112 ở trạng thái
  PASS live và parent verify xong mới xóa Web MVC của Base Web,
  để lại API và cổng Next.js; thiếu vòng hoặc thiếu bằng chứng
  thì ghi rõ số vòng đã đạt và phần còn thiếu, không tuyên bố
  hoàn thành.

## Vòng 9: review round tiếp theo, đợt L1 đang chạy (dot-3399)

- Vòng 9 là review round tiếp theo tiến tới 100 vòng review thật,
  mở sau khi vòng 8 (dot-3388 đến dot-3393) đã hợp nhất vào V2.2
  `849ed8402`. Vòng 9 đang chạy nên chưa tính là vòng đã đạt;
  báo cáo tách bạch số mục của ma trận, số vòng đã đạt trên mục
  tiêu 100 vòng và kết quả từng đợt kiểm tra trực tiếp.
- Ma trận không đổi ở vòng 9 slice 6/6: mẫu số hiệu lực **112**,
  **PASS-code 112/112**, PARTIAL 0; lịch sử 131 mục giữ nguyên
  PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18. Slice dot-3399 chỉ
  ghi tài liệu, kiểm thử khóa tài liệu và dọn cây làm việc đã hợp
  nhất, sạch, không đổi trạng thái mục nào.
- Đợt kiểm tra trực tiếp L1 (đăng nhập, phiên, trang chủ và từ
  điển khách, 10 mục: 1, 2, 4, 5, 7, 8, 9, 10, 11, 13 theo họ đầu
  tiên ở kế hoạch trên và `docs/livecheck112-plan.md`) đang chạy
  trong vòng này. L1 đang chạy chưa phải bằng chứng đã đạt: chưa
  mục nào được tự nâng PASS live, PASS live vẫn **0/112**, và
  cổng xóa Web MVC vẫn đóng. Chỉ khi bằng chứng trực tiếp từng
  mục đủ theo tiêu chí của kế hoạch kiểm tra trực tiếp và parent
  kiểm chứng xong mới ghi PASS live cho mục đó; phát hiện defect
  thì mục đó quay về PARTIAL hoặc MISSING trên mẫu số hiệu lực,
  sửa xong kiểm lại mới nâng.
- Quy trình vòng 9 đủ sáu bước Planning → Review → Development →
  Testing → Review → Publishing, phân công sáu slice rời rạc cộng
  một web-checker chạy đợt L1, ghi tại `docs/round9-workflow.md`.
  Tiêu chí kẹt giữ nguyên: vòng kiểm tra mười lăm phút chỉ kiểm
  tra và kích hoạt lại việc đã dừng; controller hoặc worker không
  hoạt động quá 30 phút thì coi là kẹt dù trạng thái vẫn ghi đang
  chạy, phải báo ngay, đóng lại và thay bằng agent mới nhận đúng
  phạm vi còn dở, không để yên chờ và không mở trùng.
- Dọn cây làm việc ở slice này: trước khi dọn 39 cây, sau khi dọn
  28 cây, đã gỡ 11 cây đã hợp nhất và sạch (sáu cây vòng 8 kèm xóa
  an toàn sáu nhánh và năm cây tách rời, chỉ gỡ liên kết tượng
  trưng `node_modules` trước khi gỡ cây, không gỡ ép); giữ mọi cây
  bẩn, chưa hợp nhất, đang chạy và cây HO71. Chi tiết danh sách đã
  gỡ và lý do giữ từng nhóm tại `docs/round9-workflow.md`.

## Vòng 10: ghi kết quả L1 vòng 9, chưa nâng PASS live (dot-3404)

- Vòng 10 là review round tiếp theo tiến tới 100 vòng review thật,
  mở sau khi vòng 9 (dot-3394 đến dot-3399) đã hợp nhất vào V2.2
  `6596f506d`. Vòng 10 đang chạy nên chưa tính là vòng đã đạt;
  báo cáo tách bạch số mục của ma trận, số vòng đã đạt trên mục
  tiêu 100 vòng và kết quả từng đợt kiểm tra trực tiếp.
- Kết quả đợt kiểm tra trực tiếp L1 vòng 9 (10 mục: 1, 2, 4, 5, 7,
  8, 9, 10, 11, 13 theo `docs/livecheck112-plan.md`, mã LC-001 đến
  LC-010): **PASS 8/10** ở LC-001, LC-003, LC-004, LC-005, LC-006,
  LC-007, LC-008 và LC-009; **PARTIAL LC-002** (mục 2
  `Login/CheckLogin`, đạt một phần, chưa đóng); **FAIL LC-010**
  (mục 13 `ClientsData/GetClientsDataJson`, chưa đạt, phải sửa và
  kiểm lại). Slice tài liệu này ghi nguyên kết quả, không tự đoán
  nguyên nhân khi chưa có báo cáo bằng chứng kèm theo.
- Ma trận không đổi ở tầng mã nguồn: mẫu số hiệu lực **112**,
  **PASS-code 112/112** giữ nguyên, PARTIAL 0 ở tầng mã nguồn;
  lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1,
  BLOCKED 18. Kết quả L1 vòng 9 nằm ở sổ kiểm tra trực tiếp, không
  đổi trạng thái PASS-code của mục 2 và mục 13 trong bảng 131.
- Chưa nâng PASS live khi chưa có bằng chứng vòng 10: tám mục PASS
  của L1 vòng 9 chưa thành PASS live, PASS live vẫn **0/112**, và
  cổng xóa Web MVC vẫn đóng. Chỉ khi LC-002 và LC-010 đã sửa, lượt
  kiểm lại toàn bộ L1 vòng 10 đạt 10/10 với bằng chứng đủ theo tiêu
  chí của kế hoạch kiểm tra trực tiếp và parent kiểm chứng xong mới
  ghi PASS live cho từng mục; kiểm lại còn hỏng thì giữ nguyên
  PARTIAL hoặc FAIL ở sổ kiểm tra trực tiếp, sửa tiếp và kiểm lại.
- Quy trình vòng 10 đủ sáu bước Planning → Review → Development →
  Testing → Review → Publishing, phân công các slice rời rạc cộng
  một web-checker kiểm lại L1, và tiêu chí hoàn thành đo được ghi
  tại `docs/round10-workflow.md`. Slice dot-3404 chỉ chạm tài liệu,
  không sửa chức năng, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71.

## Vòng 11: tiêu chí nâng PASS live theo L1 và L2, chưa nâng mục nào (dot-3413)

- Vòng 11 là review round tiếp theo tiến tới 100 vòng review thật,
  mở từ nền V2.2 `2f127f4a2` sau các hợp nhất vòng 10. Vòng 11
  đang chạy nên chưa tính là vòng đã đạt; báo cáo tách bạch số
  mục của ma trận, số vòng đã đạt trên mục tiêu 100 vòng và kết
  quả từng đợt kiểm tra trực tiếp.
- Ma trận không đổi ở tầng mã nguồn: mẫu số hiệu lực **112**,
  **PASS-code 112/112** giữ nguyên, PARTIAL 0 ở tầng mã nguồn;
  lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1,
  BLOCKED 18. Tại thời điểm ghi mục này chưa có bằng chứng
  web-checker vòng 11, nên **không tự nâng mục nào** và PASS live
  hiện tại vẫn **0/112**; cổng xóa Web MVC vẫn đóng.
- Đợt L1 vòng 11 kiểm 10 mục LC-001 đến LC-010, tập trung đóng
  LC-010 (mục 13 `ClientsData/GetClientsDataJson`: dữ liệu từ
  điển khách thật hiển thị đúng ở `/tu-dien`, bộ phân tích chặn
  dữ liệu sai định dạng, danh mục rỗng không lỗi, ảnh máy tính và
  điện thoại sau đăng nhập) và chứng minh phiên trượt qua mốc 30
  phút khi có hoạt động, không đăng xuất sớm, còn để yên quá 30
  phút thì hết hạn thật và không hồi sinh. Chín mục còn lại phải
  đạt trong cùng lượt vòng 11 để chắc chắn không hồi quy, gồm
  đăng nhập đúng một lần với giá trị băm đã kiểm tra, không lộ
  khóa phiên và số lần ghi bằng 0 ngoài hàng giả đánh dấu rõ.
  Chỉ chứng minh được LC-010 hoặc chỉ chứng minh được phiên
  trượt thì chưa nâng mục nào của L1.
- Đợt L2 vòng 11 chỉ chạy khi L1 đạt trọn, kiểm 16 mục LC-024
  đến LC-039 của họ F3 cơ sở và ứng dụng theo tiêu chí riêng
  từng mục trong `docs/livecheck112-plan.md`: trang cơ sở, chi
  tiết cơ sở, trang ứng dụng và trang ủy quyền mở đúng trên máy
  tính và điện thoại, lưới và biểu mẫu khớp dữ liệu thật, trạng
  thái tích chọn ủy quyền khớp dữ liệu thật, mọi thao tác ghi
  chỉ trên hàng giả đánh dấu rõ với số bản ghi và trạng thái ủy
  quyền trước và sau rồi khôi phục nguyên trạng và dọn sạch hàng
  giả, thăm dò biểu mẫu không hợp lệ trước khi lưu cho 0 lần
  ghi, phiên không hết hạn sớm trong suốt đợt.
- Chỉ nâng từng mục lên PASS live khi bằng chứng trực tiếp vòng
  11 của chính mục đó đủ theo tiêu chí L1 hoặc L2 ở trên, kèm
  thời gian, route, mã HTTP và `sub_code` khi có, ảnh máy tính
  và điện thoại sau đăng nhập, số lần ghi, và parent kiểm chứng
  xong; không nâng hàng loạt theo họ và không nâng theo kết quả
  vòng trước, kiểm thử targeted hay bản dựng xanh. Mục còn lỗi
  hoặc thiếu bằng chứng giữ nguyên chưa live, sửa xong kiểm lại
  toàn bộ họ chứa lỗi mới được nâng lại. Nếu cả L1 và L2 đều đạt
  trọn và parent kiểm chứng xong, PASS live tối đa sau vòng 11
  là 26/112; đó là trần theo phạm vi hai đợt, không phải kết quả
  hiện tại.
- Quy trình vòng 11 đủ sáu bước Planning → Review → Development
  → Testing → Review → Publishing, phân công các slice rời rạc
  cộng một web-checker kiểm L1 rồi L2, tiêu chí hoàn thành đo
  được và tiêu chí kẹt quá 30 phút ghi tại
  `docs/round11-workflow.md`. Slice dot-3413 chỉ chạm tài liệu,
  không sửa chức năng, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71.

## Vòng 12: ghi trạng thái thật vòng 11 và kế hoạch kiểm lại L1, L2 (dot-3420)

- Vòng 12 là review round tiếp theo tiến tới 100 vòng review thật,
  mở từ nền `26670d244` sau các hợp nhất vòng 11. Vòng 12 đang
  chạy nên chưa tính là vòng đã đạt; báo cáo tách bạch số mục
  của ma trận, số vòng đã đạt trên mục tiêu 100 vòng và kết quả
  từng đợt kiểm tra trực tiếp.
- Trạng thái thật vòng 11: bản dựng bị chặn ở bước kiểm tra mã
  (lint) nên không có bản dựng xanh để kiểm tra trực tiếp, và
  đã thực hiện **0 lần đăng nhập** trong vòng 11. Vì chưa đăng
  nhập được, đợt L1 (10 mục LC-001 đến LC-010) và đợt L2 (16 mục
  LC-024 đến LC-039 họ F3) của vòng 11 đều chưa chạy, chưa có
  bằng chứng trực tiếp vòng 11 cho mục nào, và không mục nào
  được nâng lên PASS live. Trần PASS live **26/112** ghi ở mục
  vòng 11 (10 mục L1 cộng 16 mục L2) là trần theo phạm vi hai
  đợt và **chưa đạt**; kết quả thật sau vòng 11 vẫn là PASS live
  **0/112**, chưa live **112/112**.
- Ma trận không đổi ở tầng mã nguồn: mẫu số hiệu lực **112**,
  **PASS-code 112/112** giữ nguyên, PARTIAL 0 ở tầng mã nguồn;
  lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1,
  BLOCKED 18 (112 + 0 + 1 + 18 = 131). Cổng xóa Web MVC vẫn
  đóng.
- Kế hoạch vòng 12, đợt L1: sau khi bản dựng qua bước kiểm tra
  mã và qua cổng bộ nhớ, kiểm đủ 10 mục LC-001 đến LC-010 trong
  cùng một lượt đăng nhập duy nhất, gồm đóng LC-010 (mục 13
  `ClientsData/GetClientsDataJson`) và chứng minh phiên trượt
  quá 30 phút: có hoạt động trước mốc 30 phút thì qua mốc vẫn
  dùng được, không đăng xuất sớm; để yên quá 30 phút thì hết hạn
  thật và không hồi sinh. Chín mục còn lại phải đạt trong cùng
  lượt để chắc chắn không hồi quy, đăng nhập đúng một lần với
  giá trị băm đã kiểm tra, không lộ khóa phiên, số lần ghi bằng
  0 ngoài hàng giả đánh dấu rõ, ảnh máy tính và điện thoại sau
  đăng nhập. Chỉ chứng minh được một phần của L1 thì chưa nâng
  mục nào của L1.
- Kế hoạch vòng 12, đợt L2: chỉ chạy khi L1 đạt trọn 10/10, kiểm
  đủ 16 mục LC-024 đến LC-039 của họ F3 cơ sở và ứng dụng theo
  tiêu chí riêng từng mục trong `docs/livecheck112-plan.md`,
  gồm trang cơ sở, chi tiết cơ sở, trang ứng dụng và trang ủy
  quyền trên máy tính và điện thoại, lưới và biểu mẫu khớp dữ
  liệu thật, trạng thái tích chọn ủy quyền khớp dữ liệu thật,
  thao tác ghi chỉ trên hàng giả đánh dấu rõ với số bản ghi và
  trạng thái ủy quyền trước và sau rồi khôi phục nguyên trạng,
  thăm dò biểu mẫu không hợp lệ trước khi lưu cho 0 lần ghi,
  phiên không hết hạn sớm trong suốt đợt.
- Không nâng PASS khi chưa có bằng chứng trực tiếp vòng 12:
  chỉ nâng từng mục lên PASS live khi bằng chứng vòng 12 của
  chính mục đó đủ theo tiêu chí L1 hoặc L2, kèm thời gian,
  route, mã HTTP và `sub_code` khi có, ảnh máy tính và điện
  thoại sau đăng nhập, số lần ghi, và parent kiểm chứng xong;
  không nâng hàng loạt theo họ, không nâng theo kết quả vòng 9,
  vòng 10 hay vòng 11, không nâng theo kiểm thử targeted hay
  bản dựng xanh. Nếu cả L1 và L2 vòng 12 đều đạt trọn và parent
  kiểm chứng xong, PASS live tối đa sau vòng 12 là **26/112**
  (10 + 16), còn lại 86 mục chưa live; đó là trần theo phạm vi
  hai đợt, không phải kết quả hiện tại, vì hiện tại PASS live
  vẫn **0/112**.
- Quy trình vòng 12 đủ sáu bước Planning → Review → Development
  → Testing → Review → Publishing, phân công các slice rời rạc
  cộng một web-checker kiểm L1 rồi L2, tiêu chí hoàn thành đo
  được và tiêu chí kẹt quá 30 phút ghi tại
  `docs/round12-workflow.md`. Slice dot-3420 chỉ chạm tài liệu,
  không sửa chức năng, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71.

## Vòng 14: ghi kết quả vòng 13, PASS live đề nghị 21/112 (slice S6)

Vòng 14 là review round tiếp theo tiến tới 100 vòng review thật,
mở từ V2.2 `5eeac579f` sau các hợp nhất vòng 13. Slice S6 chỉ
ghi lại kết quả vòng 13 vào ma trận và kế hoạch kiểm tra trực
tiếp; slice này không sửa mã, không sửa dữ liệu, không tự nâng
PASS live, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Báo cáo tách bạch ba tầng số liệu: số
mục PASS-code của ma trận, số mục PASS live đề nghị chờ parent
kiểm chứng và số vòng review đã chạy trên mục tiêu 100 vòng.

Kết quả thật vòng 13:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục (lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18 ở tầng mã nguồn) |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10**, gồm chứng minh phiên trượt (sliding) quá 30 phút khi có hoạt động, không đăng xuất sớm |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt **11/16**; 5 mục ủy quyền còn lại ở trạng thái PARTIAL tầng kiểm tra trực tiếp |
| PASS live đề nghị | **21/112** (10 mục L1 + 11 mục L2), chờ parent kiểm chứng |
| PARTIAL tầng kiểm tra trực tiếp | **5/112**, đều thuộc nhóm ủy quyền cơ sở cho ứng dụng |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa chạy) |
| PASS live chính thức | Vẫn **0/112** cho tới khi parent kiểm chứng 21 mục đề nghị; slice này không tự nâng mục nào |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 21 mục đề nghị PASS live + 5 mục PARTIAL +
86 mục chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực.
Trần 26/112 của hai đợt L1 và L2 ghi ở mục vòng 11 và vòng 12
chưa đạt trọn vì L2 mới đạt 11/16, không phải 16/16.

Năm mục ủy quyền PARTIAL tầng kiểm tra trực tiếp, kèm defect đã
ghi nhận ở vòng 13. Defect ghi ở mức nhóm vì bằng chứng vòng 13
chưa tách riêng từng defect cho từng mục, trừ defect
`AuthCancelAll` gắn với chính action hủy ủy quyền tất cả:

| Mã | Mục ma trận | Controller/Action gốc | Defect vòng 13 |
| --- | ---: | --- | --- |
| LC-030 | 35 | `Organize/GetAuthOrganizeList` | Nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) |
| LC-036 | 42 | `Application/Organizes` | Nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) |
| LC-037 | 43 | `Application/UpdateAuthOrganizeList` | Nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) |
| LC-038 | 44 | `Application/AuthAllOrganize` | Nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) |
| LC-039 | 45 | `Application/AuthCancelAllOrganize` | Defect `AuthCancelAll`, kèm nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) |

Năm mục trên giữ nguyên PASS-code trong bảng lịch sử 131 vì
route, BFF và caller giao diện vẫn tồn tại; PARTIAL ở đây là
trạng thái tầng kiểm tra trực tiếp, nghĩa là luồng thật còn
defect nên chưa đủ điều kiện đề nghị PASS live. Việc tiếp theo
của vòng 14 là sửa ba nhóm defect trên, kiểm lại trọn họ F3
(16 mục LC-024 đến LC-039) thay vì chỉ kiểm năm mục đã sửa, rồi
mới đề nghị nâng phần còn lại của L2; không nâng theo kết quả
vòng trước hay kiểm thử targeted.

### Defect dữ liệu riêng, chưa sửa (không thuộc ma trận 112 mục)

Hai defect dưới đây là defect dữ liệu hiển thị, ghi thành mục
riêng để theo dõi, không đổi trạng thái PASS-code của mục nào
trong ma trận 112 và không tính vào số PASS live đề nghị. Slice
S6 chỉ ghi nhận, chưa sửa, vì sửa dữ liệu nằm ngoài phạm vi tài
liệu của slice này:

1. **Mô tả cơ sở còn CJK = 6:** nội dung mô tả cơ sở hiển thị
   còn 6 ký tự CJK chưa dịch, trái yêu cầu toàn bộ nội dung
   tiếng Việt hiển thị phải đủ dấu và không còn chữ Hán. Đây là
   dữ liệu trong cơ sở dữ liệu, không phải chuỗi giao diện trong
   mã nguồn. Trạng thái: chưa sửa, chờ slice dữ liệu xử lý và
   kiểm lại trên trang cơ sở sau đăng nhập.
2. **Tên hàng giả ZZFAKE mất dấu do mã hóa cơ sở dữ liệu:** tên
   của hàng giả đánh dấu rõ ZZFAKE khi ghi vào cơ sở dữ liệu bị
   mất dấu tiếng Việt do mã hóa (encoding) phía cơ sở dữ liệu,
   nên hiển thị không đủ dấu dù chuỗi gốc có dấu. Trạng thái:
   chưa sửa; cần xác định đúng tầng mã hóa gây mất dấu trước khi
   ghi lại dữ liệu giả, và vẫn phải dọn sạch hàng giả về 0 trước
   khi đưa lên môi trường thật theo quy tắc dữ liệu giả đã chốt.

Quy trình vòng 14 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, phạm vi chỉ gồm
tài liệu ma trận này, `docs/livecheck112-plan.md` và
`docs/round14-s6-workflow.md`, kèm kiểm tra khóa số lượng
(counts/inventory lock test) vì tài liệu đổi số liệu vòng 13.

## Vòng 15: kế hoạch kiểm tra trực tiếp lại 5 mục F3 rồi đợt L3 (slice S6)

Vòng 15 là review round tiếp theo tiến tới 100 vòng review thật,
mở từ V2.2 `e55bec24a` sau các hợp nhất vòng 14. Slice S6 chỉ
thêm mục vòng 15 vào ma trận này và `docs/livecheck112-plan.md`,
kèm `docs/round15-s6-workflow.md`; slice này không sửa mã, không
sửa dữ liệu, không chạy bản dựng, không đăng nhập, không tự nâng
PASS live, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Mọi con số dưới đây tách bạch ba tầng:
PASS-code của ma trận, PASS live đề nghị chờ parent kiểm chứng
và PASS live chính thức sau khi parent kiểm chứng xong.

Điểm xuất phát của vòng 15 giữ nguyên kết quả vòng 13 đã ghi ở
mục vòng 14: PASS-code **112/112** trên mẫu số hiệu lực 112,
PASS live đề nghị **21/112** (đợt L1 đạt trọn 10/10 và đợt L2
đạt 11/16), **5/112** mục ủy quyền PARTIAL tầng kiểm tra trực
tiếp, **86/112** mục chưa kiểm tra trực tiếp và PASS live chính
thức vẫn **0/112** cho tới khi parent kiểm chứng 21 mục đề
nghị. Kiểm tra cộng số: 21 + 5 + 86 = 112. Vòng 14 đã sửa các
nhóm defect trạng thái tích chọn (checkstate), `AuthCancelAll`
và số đếm (counts) của họ F3 ở tầng mã và kiểm thử, nhưng sửa ở
tầng mã chưa phải bằng chứng trực tiếp, nên năm mục dưới đây
vẫn giữ nguyên PARTIAL tầng kiểm tra trực tiếp cho tới khi
web-checker kiểm lại trên web thật ở vòng 15.

Thứ tự kiểm tra vòng 15, không đổi thứ tự để né defect đang mở:

1. **Kiểm tra trực tiếp lại đúng 5 mục F3 còn PARTIAL:**
   LC-030 `Organize/GetAuthOrganizeList`, LC-036
   `Application/Organizes`, LC-037
   `Application/UpdateAuthOrganizeList`, LC-038
   `Application/AuthAllOrganize` và LC-039
   `Application/AuthCancelAllOrganize`, theo tiêu chí riêng
   từng mục trong `docs/livecheck112-plan.md`. Trọng tâm là
   chứng minh ba nhóm defect vòng 13 đã hết trên dữ liệu thật:
   trạng thái tích chọn khớp đúng dữ liệu ủy quyền thật của ứng
   dụng đã chọn, số đếm trước và sau mỗi thao tác khớp số dòng
   ủy quyền thật, và hủy ủy quyền tất cả chỉ xóa đúng ủy quyền
   của ứng dụng giả đánh dấu rõ. Thao tác ghi chỉ trên ứng dụng
   giả đánh dấu rõ, chụp trạng thái ủy quyền và số đếm trước và
   sau, khôi phục nguyên trạng và dọn sạch hàng giả; danh sách
   rỗng phải bị chặn đúng gốc và cho 0 lần ghi; ảnh máy tính và
   điện thoại sau đăng nhập, phiên không hết hạn sớm.
2. **Đợt L3 họ F2, 13 mục LC-011 đến LC-023:** chỉ mở sau khi
   năm mục F3 trên đạt trọn 5/5 ở mức đề nghị nâng PASS live,
   hoặc parent quyết định thứ tự khác và ghi lại quyết định đó.
   Đợt L3 gồm từ điển dữ liệu LC-011 đến LC-016 ở `/tu-dien` và
   loại dữ liệu LC-017 đến LC-023 ở
   `/du-lieu-co-ban/sys-items`, chạy theo tiêu chí riêng từng
   mục trong `docs/livecheck112-plan.md` và danh sách kiểm tra
   chi tiết `docs/round14-l3-f2-checklist.md`: đọc dữ liệu thật
   trước, thăm dò biểu mẫu không hợp lệ trước khi lưu cho 0 lần
   ghi, ghi duy nhất trên hàng giả đánh dấu rõ rồi vô hiệu, khôi
   phục và dọn sạch theo đúng giao thức đã ghi, ảnh máy tính và
   điện thoại sau đăng nhập, tiếng Việt đủ dấu, phiên không hết
   hạn sớm trong suốt đợt.

Tiêu chí nâng PASS live từ mức đề nghị 21/112 hiện tại:

- Chỉ đề nghị nâng từng mục khi bằng chứng vòng 15 của chính
  mục đó đủ năm điều kiện ở mục tiêu chí nâng trạng thái trong
  `docs/livecheck112-plan.md`: luồng thật trên dữ liệu thật qua
  giao diện thật, tiêu chí riêng của mục đạt, bằng chứng ghi đủ
  thời gian, route, mã HTTP và `sub_code` khi có, ảnh máy tính
  và điện thoại sau đăng nhập, số lần ghi và số bản ghi trước và
  sau nếu có ghi, giao diện xanh nước biển và trắng với tiếng
  Việt đủ dấu và phiên không hết hạn sớm. Mục không có trang
  riêng thì ảnh của trang chứa nó và ghi rõ trang chứa.
- Không tự nâng khi chưa có bằng chứng của web-checker và
  parent kiểm chứng: web-checker chỉ đề nghị nâng từng mục kèm
  bằng chứng, parent kiểm chứng bằng chứng của chính mục đó
  xong mới ghi PASS live chính thức vào ma trận. Không nâng
  hàng loạt theo họ, không nâng theo kết quả vòng trước, không
  nâng theo kiểm thử targeted hay bản dựng xanh, và slice tài
  liệu này không nâng mục nào.
- Mục nào còn defect sau kiểm lại thì giữ nguyên PARTIAL tầng
  kiểm tra trực tiếp, hoặc hạ MISSING nếu route hay action không
  còn gọi được, kèm defect cụ thể của chính mục đó; các mục còn
  lại trong cùng lượt vẫn xét riêng theo bằng chứng của mình.
- Trần của vòng này là **39/112** nếu trọn: 21 mục đề nghị hiện
  tại + 5 mục F3 kiểm lại đạt trọn + 13 mục L3 đạt trọn = 39.
  Trần này chỉ thành PASS live chính thức khi parent kiểm chứng
  xong cả 21 mục đề nghị trước đây lẫn 18 mục mới; nếu chỉ một
  phần đạt thì PASS live đề nghị bằng 21 cộng số mục mới đạt
  thật, phần chưa đạt giữ nguyên PARTIAL hoặc chưa kiểm tra trực
  tiếp, và 73 mục của các đợt L4 đến L7 vẫn chưa kiểm tra trực
  tiếp (39 + 73 = 112 khi đạt trọn trần). Cổng xóa Web MVC vẫn
  đóng trong mọi trường hợp của vòng này.

Quy trình vòng 15 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round15-s6-workflow.md`.

## Vòng 16: trạng thái thật sau vòng 15 và kế hoạch đợt L3 (slice S6)

Vòng 16 là review round tiếp theo tiến tới 100 vòng review thật,
mở từ V2.2 `146084352` sau khi sáu slice vòng 15 đã hợp nhất.
Slice S6 chỉ thêm mục vòng 16 vào ma trận này và
`docs/livecheck112-plan.md`, kèm `docs/round16-s6-workflow.md`;
slice này không sửa mã, không sửa kiểm thử, không sửa dữ liệu,
không chạy bản dựng, không đăng nhập, không tự nâng PASS live,
không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không
đụng cây HO71.

Trạng thái thật tại điểm mở vòng 16, tách bạch ba tầng số liệu:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục (lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18 ở tầng mã nguồn) |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13, gồm chứng minh phiên trượt quá 30 phút |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt **11/16** ở vòng 13; 5 mục ủy quyền còn lại PARTIAL tầng kiểm tra trực tiếp |
| PASS live đề nghị | **21/112** (10 mục L1 + 11 mục L2), chờ parent kiểm chứng |
| PARTIAL tầng kiểm tra trực tiếp | **5/112**: LC-030 và LC-036 đến LC-039 |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa chạy) |
| PASS live chính thức | Vẫn **0/112** cho tới khi parent kiểm chứng 21 mục đề nghị; slice này không tự nâng mục nào |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 21 mục đề nghị PASS live + 5 mục PARTIAL +
86 mục chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực.
Trần **39/112** ghi ở mục vòng 15 là trần theo phạm vi nếu kiểm
lại năm mục F3 đạt trọn 5/5 rồi đợt L3 đạt trọn 13/13
(21 + 5 + 13 = 39); trần này chưa đạt và chưa phải kết quả,
vì chưa có bằng chứng kiểm tra trực tiếp mới nào được parent
kiểm chứng kể từ mức đề nghị 21/112.

Năm mục PARTIAL tầng kiểm tra trực tiếp giữ nguyên, kèm defect
nhóm đã ghi nhận ở vòng 13; sửa chữa họ F3 của vòng 14 và các
slice mã vòng 15 ở tầng mã và kiểm thử không tự làm năm mục hết
PARTIAL:

| Mã | Mục ma trận | Controller/Action gốc | Trạng thái vòng 16 |
| --- | ---: | --- | --- |
| LC-030 | 35 | `Organize/GetAuthOrganizeList` | PARTIAL live: nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) chờ kiểm lại trên web thật |
| LC-036 | 42 | `Application/Organizes` | PARTIAL live: nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) chờ kiểm lại trên web thật |
| LC-037 | 43 | `Application/UpdateAuthOrganizeList` | PARTIAL live: nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) chờ kiểm lại trên web thật |
| LC-038 | 44 | `Application/AuthAllOrganize` | PARTIAL live: nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts) chờ kiểm lại trên web thật |
| LC-039 | 45 | `Application/AuthCancelAllOrganize` | PARTIAL live: defect `AuthCancelAll`, kèm nhóm defect trạng thái tích chọn (checkstate) và số đếm (counts), chờ kiểm lại trên web thật |

Các slice mã vòng 15 đã hợp nhất vào nền vòng 16 chỉ là chuẩn bị
ở tầng mã cho các đợt kiểm tra trực tiếp sau: họ F2 (LC-011 đến
LC-023, đợt L3), họ F4 (LC-040 đến LC-064, đợt L4), họ F5
(LC-065 đến LC-084, đợt L5), họ F6 và F7 (LC-085 đến LC-112,
đợt L6 và L7) cùng khung trang premium xanh nước biển và trắng.
Không slice nào trong số đó tạo bằng chứng trực tiếp mới, nên
không mục nào được nâng trạng thái và PASS-code giữ nguyên
112/112.

Kế hoạch kiểm tra trực tiếp vòng 16 giữ nguyên thứ tự đã chốt ở
vòng 15, không đổi thứ tự để né defect đang mở:

1. **Kiểm tra trực tiếp lại đúng 5 mục F3 còn PARTIAL** LC-030,
   LC-036, LC-037, LC-038 và LC-039 theo tiêu chí riêng từng mục
   trong `docs/livecheck112-plan.md`: trạng thái tích chọn khớp
   dữ liệu ủy quyền thật của ứng dụng đã chọn, số đếm trước và
   sau khớp số dòng ủy quyền thật, hủy ủy quyền tất cả chỉ xóa
   đúng ủy quyền của ứng dụng giả đánh dấu rõ, danh sách rỗng bị
   chặn đúng gốc cho 0 lần ghi, ảnh máy tính và điện thoại sau
   đăng nhập, phiên không hết hạn sớm.
2. **Đợt L3 họ F2, 13 mục LC-011 đến LC-023:** chỉ mở sau khi
   năm mục F3 đạt trọn 5/5 ở mức đề nghị nâng PASS live, hoặc
   parent quyết định thứ tự khác và ghi lại quyết định đó. Đợt
   L3 gồm từ điển dữ liệu LC-011 đến LC-016 ở `/tu-dien` và loại
   dữ liệu LC-017 đến LC-023 ở `/du-lieu-co-ban/sys-items`,
   chạy theo tiêu chí riêng từng mục trong
   `docs/livecheck112-plan.md` và danh sách kiểm tra chi tiết
   `docs/round14-l3-f2-checklist.md`.

Tiêu chí nâng PASS live giữ nguyên: chỉ đề nghị nâng từng mục
khi bằng chứng vòng 16 của chính mục đó đủ năm điều kiện ở mục
tiêu chí nâng trạng thái trong `docs/livecheck112-plan.md`, và
chỉ ghi PASS live chính thức sau khi web-checker giao bằng
chứng và parent kiểm chứng xong. Không nâng hàng loạt theo họ,
không nâng theo kết quả vòng trước, kiểm thử targeted hay bản
dựng xanh. Mục còn defect giữ nguyên PARTIAL tầng kiểm tra trực
tiếp hoặc hạ MISSING kèm defect cụ thể; mục chưa chạy giữ nguyên
chưa kiểm tra trực tiếp. Đạt một phần thì PASS live đề nghị
bằng 21 cộng số mục mới đạt thật; đạt trọn cả hai bước thì trần
39/112, còn lại 73 mục của các đợt L4 đến L7 chưa kiểm tra trực
tiếp (39 + 73 = 112). Cổng xóa Web MVC vẫn đóng trong mọi
trường hợp của vòng này; chỉ xét xóa sau khi đủ 112 mục PASS
live, đủ 100 vòng review thật và parent kiểm chứng xong.

Quy trình vòng 16 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round16-s6-workflow.md`.

## Vòng 17: PASS live 26/112 sau vòng 16 và kế hoạch đợt L3 (slice S6b)

Vòng 17 là review round tiếp theo tiến tới 100 vòng review thật,
mở từ `38451034c` sau khi các slice vòng 16 đã hợp nhất. Slice
S6b thay slice S6 bị chặn execution-risk ở worktree cũ (worktree
cũ giữ nguyên, không đụng), chạy trên worktree mới do controller
provision, branch `dot-r17-baseweb-s6b-docs`. Slice này chỉ cập
nhật tài liệu: không sửa mã nguồn, không sửa kiểm thử, không sửa
dữ liệu, không đăng nhập, không tự nâng PASS, không tự hợp nhất,
không tự đẩy mã, không xóa Web MVC và không đụng cây HO71.

Trạng thái thật tại điểm mở vòng 17, tách bạch các tầng số liệu:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục (lịch sử 131 mục giữ nguyên PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18 ở tầng mã nguồn) |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13, gồm chứng minh phiên trượt quá 30 phút |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt trọn **16/16** ở vòng 16: 11 mục đạt từ vòng 13 cộng 5 mục ủy quyền LC-030 và LC-036 đến LC-039 kiểm lại đạt trọn 5/5, hết PARTIAL tầng kiểm tra trực tiếp |
| PASS live | **26/112** (10 mục L1 + 16 mục L2/F3) ghi nhận từ kết quả kiểm tra trực tiếp vòng 16; slice này không tự nâng thêm mục nào, parent kiểm chứng bằng chứng để chốt chính thức từng mục |
| PARTIAL tầng kiểm tra trực tiếp | **0/112** |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa chạy) |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 26 mục PASS live + 0 mục PARTIAL + 86 mục
chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực. Năm mục
ủy quyền từng PARTIAL ở vòng 13 (LC-030
`Organize/GetAuthOrganizeList`, LC-036 `Application/Organizes`,
LC-037 `Application/UpdateAuthOrganizeList`, LC-038
`Application/AuthAllOrganize`, LC-039
`Application/AuthCancelAllOrganize`) đã kiểm lại đạt ở vòng 16:
trạng thái tích chọn khớp dữ liệu ủy quyền thật, số đếm trước và
sau khớp số dòng ủy quyền thật, hủy ủy quyền tất cả đúng phạm vi
ứng dụng giả đánh dấu rõ và danh sách rỗng bị chặn đúng gốc.
Defect nhóm trạng thái tích chọn (checkstate), số đếm (counts) và
`AuthCancelAll` vì vậy đã đóng ở tầng kiểm tra trực tiếp; họ F3
đạt trọn 16/16.

Kế hoạch kiểm tra trực tiếp vòng 17 là đợt L3 họ F2, 13 mục
LC-011 đến LC-023, mở được vì điều kiện tiên quyết đã thỏa: năm
mục F3 còn PARTIAL đã kiểm lại đạt trọn 5/5 ở vòng 16. Đợt L3
gồm từ điển dữ liệu LC-011 đến LC-016 ở `/tu-dien` và loại dữ
liệu LC-017 đến LC-023 ở `/du-lieu-co-ban/sys-items`, chạy theo
tiêu chí riêng từng mục trong `docs/livecheck112-plan.md` và danh
sách kiểm tra chi tiết `docs/round14-l3-f2-checklist.md`: đọc dữ
liệu thật trước, thăm dò biểu mẫu không hợp lệ trước khi lưu cho
0 lần ghi, ghi duy nhất trên hàng giả đánh dấu rõ rồi vô hiệu,
khôi phục và dọn sạch, ảnh máy tính và điện thoại sau đăng nhập,
tiếng Việt đủ dấu, phiên không hết hạn sớm trong suốt đợt.

Tiêu chí nâng PASS live giữ nguyên và slice này không tự nâng
PASS: chỉ đề nghị nâng từng mục L3 khi bằng chứng vòng 17 của
chính mục đó đủ năm điều kiện ở mục tiêu chí nâng trạng thái
trong `docs/livecheck112-plan.md`, và chỉ ghi PASS live chính
thức sau khi web-checker giao bằng chứng và parent kiểm chứng
xong. Không nâng hàng loạt theo họ, không nâng theo kết quả vòng
trước, kiểm thử targeted hay bản dựng xanh. Mục còn defect giữ
nguyên PARTIAL tầng kiểm tra trực tiếp hoặc hạ MISSING kèm defect
cụ thể; mục chưa chạy giữ nguyên chưa kiểm tra trực tiếp.

Trần của vòng 17 là **39/112** nếu đợt L3 đạt trọn 13/13
(26 + 13 = 39), còn lại 73 mục của các đợt L4 đến L7 chưa kiểm
tra trực tiếp (39 + 73 = 112). Đạt một phần thì PASS live bằng
26 cộng số mục L3 đạt thật. Cổng xóa Web MVC vẫn đóng trong mọi
trường hợp của vòng này; chỉ xét xóa sau khi đủ 112 mục PASS
live, đủ 100 vòng review thật và parent kiểm chứng xong.

Quy trình vòng 17 slice S6b đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round17-s6-workflow.md`.

## Vòng 18: PASS live giữ nguyên 26/112, đợt L3 bị chặn bộ nhớ ở vòng 17 (slice S6)

Vòng 18 là review round tiếp theo tiến tới 100 vòng review thật,
mở từ `2643fc5c8` trên `V2.2` sau khi các slice vòng 17 đã hợp
nhất, branch `dot-r18-baseweb-s6-docs`, worktree riêng. Slice S6
chỉ cập nhật tài liệu: không sửa mã nguồn, không sửa kiểm thử,
không sửa dữ liệu, không đăng nhập, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71.

Trạng thái thật tại điểm mở vòng 18, tách bạch các tầng số liệu:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13 |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt trọn **16/16** ở vòng 16; residual ủy quyền đã đóng, năm mục LC-030 và LC-036 đến LC-039 kiểm lại đạt trọn 5/5 |
| PASS live | **26/112** (10 mục L1 + 16 mục L2/F3); slice này không tự nâng thêm mục nào |
| PARTIAL tầng kiểm tra trực tiếp | **0/112** |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa chạy) |
| Đợt L3 (13 mục LC-011 đến LC-023, họ F2) | **BLOCKED-RAM ở vòng 17**: chưa qua cổng bộ nhớ nên chưa chạy, chưa có bằng chứng trực tiếp, không mục nào được tính PASS live hay PARTIAL vì việc bị chặn này |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 26 mục PASS live + 0 mục PARTIAL + 86 mục chưa
kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực. Residual ủy
quyền đã đóng từ vòng 16: họ F3 đạt trọn 16/16, không còn defect
ủy quyền nào đang mở để mang sang vòng 18, và vòng 18 không mở
lại họ F3.

Kế hoạch kiểm tra trực tiếp vòng 18 là chạy đợt L3 họ F2 đủ 13
mục LC-011 đến LC-023, gồm từ điển dữ liệu LC-011 đến LC-016 ở
`/tu-dien` và loại dữ liệu LC-017 đến LC-023 ở
`/du-lieu-co-ban/sys-items`, theo tiêu chí riêng từng mục trong
`docs/livecheck112-plan.md` và danh sách kiểm tra chi tiết
`docs/round14-l3-f2-checklist.md`. Thứ tự tài nguyên so với buổi
demo web-base-hosp tối 30/12: đợt L3 chỉ dựng và chạy khi qua
cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng tối thiểu 1400MB,
một bản dựng tại một thời điểm) và phải nhường cửa sổ cho việc
chuẩn bị cùng buổi demo đó; chưa qua cổng thì hoãn đợt L3 sang
sau demo, ghi rõ bị chặn, không lấy ảnh hay bằng chứng cũ thay
thế và không dựng dưới cổng. Demo web-base-hosp là portal khác,
kết quả demo đó không đổi bất kỳ số liệu nào của web-base-web.

Tiêu chí nâng PASS live giữ nguyên và slice này không tự nâng
PASS: chỉ đề nghị nâng từng mục L3 khi bằng chứng của chính mục
đó đủ năm điều kiện ở mục tiêu chí nâng trạng thái trong
`docs/livecheck112-plan.md`, và chỉ ghi PASS live chính thức sau
khi web-checker giao bằng chứng và parent kiểm chứng xong. Không
nâng hàng loạt theo họ, không nâng theo kết quả vòng trước, kiểm
thử targeted hay bản dựng xanh. Mục còn defect giữ PARTIAL tầng
kiểm tra trực tiếp hoặc hạ MISSING kèm defect cụ thể; mục chưa
chạy giữ nguyên chưa kiểm tra trực tiếp.

Trần PASS live sau đợt L3 là **39/112** nếu đợt L3 đạt trọn
13/13 (26 + 13 = 39), còn lại 73 mục của các đợt L4 đến L7 chưa
kiểm tra trực tiếp (39 + 73 = 112). Đây là trần theo phạm vi đợt
L3, không phải kết quả hiện tại; đạt một phần thì PASS live bằng
26 cộng số mục L3 đạt thật sau khi parent kiểm chứng. Cổng xóa
Web MVC vẫn đóng trong mọi trường hợp của vòng này; chỉ xét xóa
sau khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
kiểm chứng xong.

Quy trình vòng 18 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round18-s6-workflow.md`.

## Vòng 19: cập nhật danh mục kiểm thử 181 → 245, PASS live giữ nguyên 26/112 (slice S6)

Vòng 19 mở từ `9d8bb916c` trên `V2.2` sau khi sáu slice vòng 18
đã hợp nhất, branch `dot-r19-baseweb-s6-docs`, worktree riêng.
Slice S6 chỉ cập nhật tài liệu: không sửa mã nguồn, không sửa
kiểm thử, không sửa dữ liệu, không đăng nhập, không tự nâng
PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
không đụng cây HO71.

Cập nhật danh mục kiểm thử (counts/inventory) là việc chính của
slice này. Ảnh chụp 181 file tại dot-3369 trong mục số liệu
kiểm thử ở trên là số lịch sử đúng tại thời điểm đó nhưng đã
cũ so với cây mã hiện tại, nên vòng 19 ghi rõ mốc mới thay vì
sửa lại lịch sử: mốc khóa tối thiểu hiện hành là **245 file**
`tests/unit/*.test.ts`, gồm nền 244 file cộng 1 file kiểm thử
phiên của slice S5 vòng 18 và được khóa mức tối thiểu tại
`tests/unit/round18-s5-session-tests.test.ts` để slice song
song thêm file không đỏ oan khi parent hợp nhất. Số file thật
đếm trực tiếp tại nền vòng 19 `9d8bb916c` là **249 file** kiểm
thử đơn vị, vì các slice vòng 18 còn lại cũng đã thêm file
kiểm thử sau mốc 245; kiểm thử đầu-cuối giữ nguyên 4 file
`tests/e2e/*.spec.ts` cộng 3 file `*.setup.ts`. Khi số file
thật tăng tiếp, tài liệu ghi số thật của nền mới và giữ mốc
khóa tối thiểu 245 cho tới khi guard được nâng có chủ đích.

Trạng thái thật tại điểm mở vòng 19, tách bạch các tầng số
liệu và không tự nâng mục nào:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13 |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt trọn **16/16** ở vòng 16; residual ủy quyền đã đóng |
| PASS live | **26/112** (10 mục L1 + 16 mục L2/F3); slice này không tự nâng thêm mục nào |
| PARTIAL tầng kiểm tra trực tiếp | **0/112** |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa có bằng chứng trực tiếp mới ghi trong tài liệu tới nền `9d8bb916c`) |
| Đợt L3 (13 mục LC-011 đến LC-023, họ F2) | Vẫn chưa chạy trong bằng chứng đã ghi: bị chặn bộ nhớ ở vòng 17 và chưa có kết quả trực tiếp nào của vòng 18 được ghi vào tài liệu, nên 13 mục giữ nguyên chưa kiểm tra trực tiếp |
| Danh mục kiểm thử đơn vị | Mốc khóa tối thiểu **245 file**, số thật **249 file** tại nền `9d8bb916c` |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 26 mục PASS live + 0 mục PARTIAL + 86 mục
chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực. Kế
hoạch kiểm tra trực tiếp vòng 19 giữ nguyên đợt L3 họ F2 đủ
13 mục LC-011 đến LC-023 theo `docs/livecheck112-plan.md` và
`docs/round14-l3-f2-checklist.md`, chỉ dựng và chạy khi qua
cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng tối thiểu
1400MB, một bản dựng tại một thời điểm) và không tranh tài
nguyên với buổi demo web-base-hosp tối 30/12. Trần PASS live
sau đợt L3 vẫn là **39/112** nếu đợt L3 đạt trọn 13/13
(26 + 13 = 39), còn lại 73 mục của các đợt L4 đến L7 chưa
kiểm tra trực tiếp (39 + 73 = 112); đây là trần theo phạm vi,
không phải kết quả hiện tại. Chỉ ghi PASS live chính thức
từng mục sau khi web-checker giao bằng chứng của chính mục đó
và parent kiểm chứng xong. Cổng xóa Web MVC vẫn đóng; chỉ xét
xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review thật và
parent kiểm chứng xong.

Quy trình vòng 19 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round19-s6-workflow.md`.

## Vòng 20: PASS live 37/112, LC-016 và LC-023 PARTIAL, đợt L4 là mục tiêu (slice S6)

Vòng 20 mở từ `54c209b75` trên `V2.2` sau khi các slice vòng 19
đã hợp nhất, branch `dot-r20-baseweb-s6-docs`, worktree riêng.
Slice S6 chỉ cập nhật tài liệu và guard kiểm thử tài liệu: không
sửa mã nguồn sản phẩm, không sửa `Shell.tsx`, không sửa
`globals.css`, không sửa middleware, không sửa backend, không
đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy
mã, không xóa Web MVC và không đụng cây HO71.

Trạng thái thật tại điểm mở vòng 20, tách bạch các tầng số liệu
và không tự nâng mục nào. Đợt L3 họ F2 đã có bằng chứng trực
tiếp đạt 11/13 mục; hai mục còn lại là LC-016 và LC-023 ở trạng
thái PARTIAL tầng kiểm tra trực tiếp, chờ quyết đường kiểm
trước khi xét lại, không tự nâng trong slice này:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13 |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt trọn **16/16** ở vòng 16; residual ủy quyền đã đóng |
| Đợt L3 (13 mục LC-011 đến LC-023, họ F2) | Đạt **11/13**; LC-016 và LC-023 còn PARTIAL chờ quyết đường kiểm |
| PASS live | **37/112** (10 mục L1 + 16 mục L2/F3 + 11 mục L3/F2); slice này không tự nâng thêm mục nào |
| PARTIAL tầng kiểm tra trực tiếp | **2/112** (LC-016 và LC-023) |
| Chưa kiểm tra trực tiếp | **73/112** (đợt L4 25 mục + L5 20 mục + L6 15 mục + L7 13 mục) |
| Đợt L4 (25 mục LC-040 đến LC-064, họ F4) | **Mục tiêu vòng 20**: chưa chạy, trần PASS live sau đợt L4 là **62/112** nếu đạt trọn 25/25 |
| Danh mục kiểm thử đơn vị | Mốc khóa tối thiểu 245 file, số thật **254 file** tại nền `54c209b75` |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 37 mục PASS live + 2 mục PARTIAL + 73 mục
chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực
(37 + 2 + 73 = 112). Kế hoạch kiểm tra trực tiếp vòng 20 đặt
đợt L4 họ F4 đủ 25 mục LC-040 đến LC-064 làm mục tiêu vòng 20
theo `docs/livecheck112-plan.md`, chỉ dựng và chạy khi qua cổng
bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một
bản dựng tại một thời điểm). Trần PASS live sau đợt L4 là
**62/112** nếu đợt L4 đạt trọn 25/25 (37 + 25 = 62), còn lại
48 mục của các đợt L5 đến L7 chưa kiểm tra trực tiếp và 2 mục
PARTIAL của đợt L3 chờ quyết đường kiểm (62 + 2 + 48 = 112);
đây là trần theo phạm vi, không phải kết quả hiện tại. Chỉ ghi
PASS live chính thức từng mục sau khi web-checker giao bằng
chứng của chính mục đó và parent kiểm chứng xong. Cổng xóa Web
MVC vẫn đóng; chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100
vòng review thật và parent kiểm chứng xong.

Bối cảnh portal đầu tiên web-base-hosp tại thời điểm mở vòng
20: ma trận **461/461 mục** và pilot demo **99 PASS + 1 PASS\* +
0 FAIL** đã PASS sát giờ demo tối 30/12, nhưng giao diện xanh
nước biển (ocean) vẫn chờ user duyệt nên chưa coi là nghiệm thu
xong. Kết quả của portal đó không đổi PASS live 37/112 hay bất
kỳ số liệu nào của web-base-web và không thay thế bằng chứng
đợt L4.

Quy trình vòng 20 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round20-s6-workflow.md`.

## Vòng 21: PASS live 56/112, tám mục PARTIAL, đợt L5 là mục tiêu (slice S6)

Vòng 21 mở từ `c6294d298` trên `V2.2` sau khi các slice vòng 20
đã hợp nhất, branch `dot-r21-baseweb-s6-docs`, worktree riêng.
Slice S6 chỉ cập nhật tài liệu và guard kiểm thử tài liệu: không
sửa mã nguồn sản phẩm, không sửa `Shell.tsx`, không sửa
`globals.css`, không sửa middleware, không sửa backend, không
đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy
mã, không xóa Web MVC và không đụng cây HO71.

Trạng thái thật đầu vòng 21, tách bạch các tầng số liệu và
không tự nâng mục nào. Đợt L4 họ F4 đã có bằng chứng trực tiếp
đạt 19/25 mục; sáu mục còn lại của đợt L4 cùng hai mục LC-016
và LC-023 của đợt L3 ở trạng thái PARTIAL tầng kiểm tra trực
tiếp, chờ quyết đường kiểm trước khi xét lại, không tự nâng
trong slice này:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| Đợt L1 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10** ở vòng 13 |
| Đợt L2 (16 mục LC-024 đến LC-039, họ F3) | Đạt trọn **16/16** ở vòng 16; residual ủy quyền đã đóng |
| Đợt L3 (13 mục LC-011 đến LC-023, họ F2) | Đạt **11/13**; LC-016 và LC-023 còn PARTIAL chờ quyết đường kiểm |
| Đợt L4 (25 mục LC-040 đến LC-064, họ F4) | Đạt **19/25**; LC-040, LC-042, LC-050, LC-052, LC-055 và LC-058 còn PARTIAL chờ quyết đường kiểm |
| PASS live | **56/112** (10 mục L1 + 16 mục L2/F3 + 11 mục L3/F2 + 19 mục L4/F4); slice này không tự nâng thêm mục nào |
| PARTIAL tầng kiểm tra trực tiếp | **8/112** (LC-016, LC-023, LC-040, LC-042, LC-050, LC-052, LC-055 và LC-058) |
| Chưa kiểm tra trực tiếp | **48/112** (đợt L5 20 mục + L6 15 mục + L7 13 mục) |
| Đợt L5 (20 mục LC-065 đến LC-084, họ F5) | **Mục tiêu vòng 21**: chưa chạy, trần PASS live sau đợt L5 là **76/112** nếu đạt trọn 20/20 |
| Danh mục kiểm thử đơn vị | Mốc khóa tối thiểu 245 file, số thật **259 file** tại nền `c6294d298` |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 56 mục PASS live + 8 mục PARTIAL + 48 mục
chưa kiểm tra trực tiếp = 112 mục của mẫu số hiệu lực
(56 + 8 + 48 = 112). Kế hoạch kiểm tra trực tiếp vòng 21 đặt
đợt L5 họ F5 đủ 20 mục LC-065 đến LC-084 làm mục tiêu vòng 21
theo `docs/livecheck112-plan.md`, chỉ dựng và chạy khi qua cổng
bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một
bản dựng tại một thời điểm). Trần PASS live sau đợt L5 là
**76/112** nếu đợt L5 đạt trọn 20/20 (56 + 20 = 76), còn lại
28 mục của các đợt L6 đến L7 chưa kiểm tra trực tiếp và 8 mục
PARTIAL chờ quyết đường kiểm (76 + 8 + 28 = 112); đây là trần
theo phạm vi, không phải kết quả hiện tại. Chỉ ghi PASS live
chính thức từng mục sau khi web-checker giao bằng chứng của
chính mục đó và parent kiểm chứng xong. Cổng xóa Web MVC vẫn
đóng; chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng
review thật và parent kiểm chứng xong.

Quy trình vòng 21 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round21-s6-workflow.md`.

## Vòng 22: PASS live 75/112, các mục nêu tên chờ live hoặc đang sửa, đợt L6 sắp chạy (slice S6b)

Vòng 22 mở từ `e56d9c9e7` trên `V2.2` sau khi các slice vòng 21
đã hợp nhất, branch `dot-r22-baseweb-s6b-docs`, worktree riêng.
Slice S6b thay slice S6 bị chặn ở cây `wt-r22-s6-docs` và không
đụng cây đó; slice này chỉ cập nhật tài liệu và guard kiểm thử
tài liệu: không sửa mã nguồn sản phẩm, không sửa `Shell.tsx`,
không sửa `globals.css`, không sửa middleware, không sửa
backend, không đăng nhập, không tự nâng PASS, không tự hợp
nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71.

Trạng thái thật đầu vòng 22, tách bạch các tầng số liệu và ghi
đúng trạng thái được giao, không tự nâng mục nào:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| PASS live | **75/112**; slice này không tự nâng thêm mục nào |
| LC-040 và LC-042 | PARTIAL hoặc còn khuyết điểm, **chờ kiểm tra trực tiếp** (live-check) |
| LC-055 | Kiểm chứng dữ liệu đầu vào (validation) **chờ kiểm tra trực tiếp** |
| LC-067, LC-075, LC-077, LC-080 và LC-082 | Nhóm phân trang phía trình duyệt (clientPaging), **đang sửa trong vòng 22** |
| LC-070, LC-071 và LC-072 | Nhóm phạm vi tổ chức (orgScope), **đang sửa trong vòng 22** |
| Đợt L6 | **Sắp chạy** |
| Danh mục kiểm thử đơn vị | Số thật **265 file** tại nền `e56d9c9e7`, guard vòng 22 khóa mức tối thiểu 266 file |
| Cổng xóa Web MVC | Vẫn đóng |

Không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm tra
trực tiếp trong vòng 22: danh sách mục nêu tên ở bảng trên là
danh sách rút gọn được giao, cộng với các đợt L6 và L7 sẽ vượt
mẫu số 112, nên tài liệu chỉ ghi đúng trạng thái được giao theo
từng mục nêu tên, không cộng dồn thành tổng và không tự nâng
PASS. Chỉ ghi PASS live chính thức từng mục sau khi web-checker
giao bằng chứng của chính mục đó và parent kiểm chứng xong.
Cổng xóa Web MVC vẫn đóng; chỉ xét xóa sau khi đủ 112 mục PASS
live, đủ 100 vòng review thật và parent kiểm chứng xong.

Bối cảnh portal đầu tiên web-base-hosp tại thời điểm mở vòng
22: ma trận **461/461 mục**, pilot demo **99 PASS + 1 PASS\* +
0 FAIL**, demo đã PASS, nhưng giao diện xanh nước biển (ocean)
vẫn chờ user duyệt nên chưa coi là nghiệm thu xong. Kết quả của
portal đó không đổi PASS live 75/112 hay bất kỳ số liệu nào của
web-base-web.

Hạn chế dữ liệu đã biết: cột `Name` kiểu `varchar` theo bảng mã
GBK làm mất dấu tiếng Việt khi lưu tên. Việc chuyển cột sang
`nvarchar` là migration chờ quyết định ở môi trường production;
vòng này chỉ ghi nhận hạn chế, không tự thực hiện migration và
không ghi thành đã xử lý.

Quy trình vòng 22 slice S6b đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round22-s6b-workflow.md`.

## Vòng 23: PASS live 88/112, kế hoạch sửa LC-090 đến LC-094, kiểm tra trực tiếp nhóm phân trang, lưới chẩn đoán và đợt L7 (slice S6)

Vòng 23 mở từ `be58277e9` trên `V2.2`, branch
`dot-r23-baseweb-s6-docs`, worktree riêng. Slice S6 chỉ cập nhật
tài liệu và guard kiểm thử tài liệu: không sửa mã nguồn sản phẩm,
không sửa `Shell.tsx`, không sửa `globals.css`, không sửa
middleware, không sửa backend, không đăng nhập, không tự nâng
PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
không đụng cây HO71.

Trạng thái thật đầu vòng 23, tách bạch các tầng số liệu và ghi
đúng trạng thái được giao, không tự nâng mục nào:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| PASS live | **88/112**; slice này không tự nâng thêm mục nào |
| LC-090 đến LC-094 | Họ chứng hậu Đông y (`SysTCMSyndrome`), **sửa trong vòng 23** rồi kiểm tra trực tiếp lại |
| LC-067, LC-075, LC-077, LC-080 và LC-082 | Nhóm phân trang phía trình duyệt (clientPaging), **kiểm tra trực tiếp trong vòng 23** |
| LC-070, LC-071 và LC-072 | Lưới chẩn đoán (`SysDiagnosis`), **kiểm tra trực tiếp trong vòng 23** |
| LC-100 đến LC-112 | Đợt L7 họ phục hồi chức năng, **kiểm tra trực tiếp trong vòng 23** |
| Danh mục kiểm thử đơn vị | Số thật **271 file** tại nền `be58277e9`, guard vòng 23 khóa mức tối thiểu 272 file |
| Cổng xóa Web MVC | Vẫn đóng |

Kế hoạch vòng 23 gồm bốn nhóm nêu tên ở bảng trên: sửa năm mục
LC-090 đến LC-094; kiểm tra trực tiếp năm mục phân trang phía
trình duyệt LC-067, LC-075, LC-077, LC-080 và LC-082; kiểm tra
trực tiếp ba mục lưới chẩn đoán LC-070, LC-071 và LC-072; và
kiểm tra trực tiếp đợt L7 đủ mười ba mục LC-100 đến LC-112.

Trần PASS live và các mục PARTIAL còn lại phải ghi trung thực,
không suy tổng: bốn nhóm kế hoạch nêu tên tổng cộng hai mươi sáu
lượt mục, trong khi PASS live hiện tại 88/112 chỉ còn hai mươi
bốn chỗ chưa đạt trên mẫu số 112, nên không thể cộng máy móc
88 cộng 26. Trần tuyệt đối không vượt **112/112**; trần theo
phạm vi vòng 23 chỉ xác định được sau khi parent đối chiếu từng
mục nêu tên với sổ PASS live hiện tại để biết mục nào đã được
tính, mục nào còn PARTIAL và mục nào chưa kiểm tra trực tiếp.
Slice tài liệu này không tự suy tổng số mục PARTIAL hay tổng số
mục chưa kiểm tra trực tiếp, và không trình bày con số trần tự
suy. Nếu đạt hết các mục thật sự chưa PASS trong kế hoạch và
parent kiểm chứng xong, PASS live tăng đúng bằng số mục đạt thật
chưa được tính trước đó, tối đa chạm 112/112; các mục PARTIAL
còn lại ngoài phạm vi vòng 23, cùng mọi mục trong kế hoạch không
đạt kiểm tra trực tiếp, giữ nguyên PARTIAL hoặc chưa kiểm tra
trực tiếp kèm khuyết điểm nêu tên, không nâng theo kết quả các
mục khác.

Chỉ ghi PASS live chính thức từng mục sau khi web-checker giao
bằng chứng của chính mục đó và parent kiểm chứng xong. Điều kiện
chạy giữ nguyên giao thức đã chốt: chỉ dựng và chạy khi qua cổng
bộ nhớ (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng
tại một thời điểm), đăng nhập tối đa một lần với giá trị băm đã
kiểm tra, thăm dò không hợp lệ trước khi lưu cho 0 lần ghi (bỏ
tích hộp kiểm trạng thái đang tích sẵn trước khi bấm lưu), ghi
duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã
thăm dò phải thật sự không tồn tại và không đệm khoảng trắng vào
mã thật. Bằng chứng từng mục gồm thời gian, route, mã HTTP, ảnh
máy tính và điện thoại sau đăng nhập, số lần ghi, giao diện xanh
nước biển và trắng, tiếng Việt đủ dấu và phiên không hết hạn
sớm. Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không
lấy ảnh hay bằng chứng cũ thay thế. Cổng xóa Web MVC vẫn đóng;
chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
thật và parent kiểm chứng xong.

Bối cảnh portal đầu tiên web-base-hosp tại thời điểm mở vòng 23:
ma trận **461/461 mục**, pilot demo **99 PASS + 1 PASS\* + 0
FAIL**, demo tối 30/12 đã PASS sát giờ, nhưng giao diện xanh nước
biển (ocean) vẫn chờ user duyệt nên chưa coi là nghiệm thu xong.
Kết quả của portal đó không đổi PASS live 88/112 hay bất kỳ số
liệu nào của web-base-web.

Quy trình vòng 23 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round23-s6-workflow.md`.

## Vòng 24: PASS live giữ nguyên 88/112, sáu slice vòng 23 đã hợp nhất, kiểm tra trực tiếp lại các nhóm nêu tên và đợt L7 (slice S6)

Vòng 24 mở từ `fe5f4c6db` trên `V2.2`, branch
`dot-r24-baseweb-s6-docs`, worktree riêng. Slice S6 chỉ cập nhật
tài liệu và guard kiểm thử tài liệu: không sửa mã nguồn sản phẩm,
không sửa `Shell.tsx`, không sửa `globals.css`, không sửa
middleware, không sửa backend, không đăng nhập, không tự nâng
PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
không đụng cây HO71.

Trạng thái thật đầu vòng 24, tách bạch các tầng số liệu và ghi
đúng trạng thái được giao, không tự nâng mục nào. Nền
`fe5f4c6db` đã gồm đủ sáu slice vòng 23 đã hợp nhất: S1 sửa lưới
chứng hậu Đông y theo tổ chức phiên, S2 premium ocean, S3 tiếp
cận (a11y), S4 guard kiểu chặt (typed), S5 dấu tiếng Việt và S6
tài liệu; đó là bằng chứng tầng mã, không tự nâng PASS live:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112**, không mục nào đổi trạng thái ở tầng mã nguồn |
| PASS live | **88/112**, giữ nguyên như đầu vòng 23; slice này không tự nâng thêm mục nào |
| LC-090 đến LC-094 | Họ chứng hậu Đông y (`SysTCMSyndrome`) đã sửa ở vòng 23 S1, **kiểm tra trực tiếp lại trong vòng 24** |
| LC-067, LC-075, LC-077, LC-080 và LC-082 | Nhóm phân trang phía trình duyệt (clientPaging), **kiểm tra trực tiếp trong vòng 24** |
| LC-070, LC-071 và LC-072 | Lưới chẩn đoán (`SysDiagnosis`), **kiểm tra trực tiếp trong vòng 24** |
| LC-100 đến LC-112 | Đợt L7 họ phục hồi chức năng, **kiểm tra trực tiếp trong vòng 24** |
| Danh mục kiểm thử đơn vị | Số thật **277 file** tại nền `fe5f4c6db`, guard vòng 24 khóa mức tối thiểu 278 file |
| Cổng xóa Web MVC | Vẫn đóng |

Kế hoạch vòng 24 gồm bốn nhóm nêu tên ở bảng trên: kiểm tra trực
tiếp lại năm mục LC-090 đến LC-094 sau sửa vòng 23; kiểm tra
trực tiếp năm mục phân trang phía trình duyệt LC-067, LC-075,
LC-077, LC-080 và LC-082; kiểm tra trực tiếp ba mục lưới chẩn
đoán LC-070, LC-071 và LC-072; và kiểm tra trực tiếp đợt L7 đủ
mười ba mục LC-100 đến LC-112.

Trần PASS live và các mục PARTIAL còn lại phải ghi trung thực,
không suy tổng: bốn nhóm kế hoạch nêu tên tổng cộng hai mươi sáu
lượt mục, trong khi PASS live hiện tại 88/112 chỉ còn hai mươi
bốn chỗ chưa đạt trên mẫu số 112, nên không thể cộng máy móc.
Trần tuyệt đối không vượt **112/112**; trần theo phạm vi vòng 24
chỉ xác định được sau khi parent đối chiếu từng mục nêu tên với
sổ PASS live hiện tại để biết mục nào đã được tính, mục nào còn
PARTIAL và mục nào chưa kiểm tra trực tiếp. Slice tài liệu này
không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm tra
trực tiếp, và không trình bày con số trần tự suy. Nếu đạt hết
các mục thật sự chưa PASS trong kế hoạch và parent kiểm chứng
xong, PASS live tăng đúng bằng số mục đạt thật chưa được tính
trước đó, tối đa chạm 112/112; các mục PARTIAL còn lại ngoài
phạm vi vòng 24, cùng mọi mục trong kế hoạch không đạt kiểm tra
trực tiếp, giữ nguyên PARTIAL hoặc chưa kiểm tra trực tiếp kèm
khuyết điểm nêu tên, không nâng theo kết quả các mục khác.

Chỉ ghi PASS live chính thức từng mục sau khi web-checker giao
bằng chứng của chính mục đó và parent kiểm chứng xong. Điều kiện
chạy giữ nguyên giao thức đã chốt: chỉ dựng và chạy khi qua cổng
bộ nhớ (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng
tại một thời điểm), đăng nhập tối đa một lần với giá trị băm đã
kiểm tra, thăm dò không hợp lệ trước khi lưu cho 0 lần ghi (bỏ
tích hộp kiểm trạng thái đang tích sẵn trước khi bấm lưu), ghi
duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã
thăm dò phải thật sự không tồn tại và không đệm khoảng trắng vào
mã thật. Bằng chứng từng mục gồm thời gian, route, mã HTTP, ảnh
máy tính và điện thoại sau đăng nhập, số lần ghi, giao diện xanh
nước biển và trắng, tiếng Việt đủ dấu và phiên không hết hạn
sớm. Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không
lấy ảnh hay bằng chứng cũ thay thế. Cổng xóa Web MVC vẫn đóng;
chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
thật và parent kiểm chứng xong.

Bối cảnh portal đầu tiên web-base-hosp tại thời điểm mở vòng 24:
ma trận **461/461 mục**, pilot demo **99 PASS + 1 PASS\* + 0
FAIL**, demo tối 30/12 đã PASS sát giờ, nhưng giao diện xanh nước
biển (ocean) vẫn chờ user duyệt nên chưa coi là nghiệm thu xong.
Kết quả của portal đó không đổi PASS live 88/112 hay bất kỳ số
liệu nào của web-base-web.

Quy trình vòng 24 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round24-s6-workflow.md`.

## Vòng 25: PASS-code 112/112, PASS live 112/112, residual nêu tên, cổng xóa Web MVC chưa mở (slice S6)

Vòng 25 mở từ `6bd1c3c86` trên `V2.2`, branch
`dot-r25-baseweb-s6-docs`, worktree riêng. Slice S6 chỉ cập nhật
tài liệu và guard kiểm thử tài liệu: không sửa mã nguồn sản phẩm,
không sửa `Shell.tsx`, không sửa `globals.css`, không sửa
middleware, không sửa backend, không đăng nhập, không tự nâng
PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
không đụng cây HO71.

Trạng thái thật đầu vòng 25, ghi đúng trạng thái được giao và tách
bạch các tầng số liệu. Sổ vòng 24 chốt PASS live 108/112 với bốn
mục PARTIAL cuối thuộc họ chứng hậu Đông y; đầu vòng 25 parent
giao PASS live **112/112**. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; số 112/112 là
trạng thái đầu vòng được giao để ghi lại, parent kiểm chứng bằng
chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 25 theo trạng thái được giao |
| LC-019 | **PASS\***, residual thăm dò tự-cha còn nợ, không tính là PASS trọn vẹn |
| Phân trang tầng API | Residual hợp đồng phân trang tầng API còn ghi nhận, chưa đóng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang `nvarchar` là migration chờ môi trường production, chưa tự làm |
| Danh mục kiểm thử đơn vị | Số thật **283 file** tại nền `6bd1c3c86`, guard vòng 25 khóa mức tối thiểu 284 file |
| Cổng xóa Web MVC | **Chưa mở** |

Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê duyệt
xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
review thật, parent kiểm chứng xong và phê duyệt rõ ràng. Ba
residual nêu tên ở bảng trên — LC-019 PASS\*, hợp đồng phân trang
tầng API và cột `Name` kiểu `varchar` theo bảng mã GBK chờ
migration production — giữ nguyên ghi nhận, không trình bày là đã
đóng và không dùng số 112/112 để che các residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật. Bằng chứng
từng mục gồm thời gian, route, mã HTTP, ảnh máy tính và điện
thoại sau đăng nhập, số lần ghi, giao diện xanh nước biển và
trắng, tiếng Việt đủ dấu và phiên không hết hạn sớm.

Bối cảnh portal đầu tiên web-base-hosp tại thời điểm mở vòng 25:
ma trận **461/461 mục**, pilot demo **99 PASS + 1 PASS\* + 0
FAIL**, demo tối 30/12 đã PASS sát giờ, nhưng giao diện xanh nước
biển (ocean) vẫn chờ user duyệt nên chưa coi là nghiệm thu xong.
Kết quả của portal đó không đổi bất kỳ số liệu nào của
web-base-web.

Quy trình vòng 25 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round25-s6-workflow.md`.

## Vòng 26: PASS-code 112/112, PASS live 112/112, residual nêu tên, cổng xóa Web MVC chưa mở (slice S6b)

Vòng 26 mở từ `8ff05d67d` trên `V2.2`, branch
`dot-r26-baseweb-s6b-docs`, worktree riêng mới. Slice S6b thay
slice S6 gốc bị chặn ở khâu thực thi; cây `wt-r26-s6-docs` của
slice gốc giữ nguyên không đụng. Slice S6b chỉ cập nhật tài liệu
và guard kiểm thử tài liệu: không sửa mã nguồn sản phẩm, không
đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy
mã, không xóa Web MVC và không đụng cây HO71.

Trạng thái thật đầu vòng 26, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 26 theo trạng thái được giao |
| LC-019 | **PASS\***, residual còn nợ, không tính là PASS trọn vẹn |
| Phân trang tầng API | Residual hợp đồng phân trang tầng API còn ghi nhận, chưa đóng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` chờ môi trường production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **289 file** tại nền `8ff05d67d`, guard vòng 26 khóa mức tối thiểu 290 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 25 và vòng 26 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Ba residual nêu tên ở bảng trên — LC-019 PASS\*, hợp đồng phân
  trang tầng API và cột `Name` kiểu `varchar` theo bảng mã GBK
  mất dấu tiếng Việt chờ migration `nvarchar` ở môi trường
  production — giữ nguyên ghi nhận, không trình bày là đã đóng,
  không tự làm migration và không dùng số 112/112 để che các
  residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 26 slice S6b đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round26-s6b-workflow.md`.

## Vòng 27: PASS-code 112/112, PASS live 112/112, LC-019 giao diện đã đóng, cổng xóa Web MVC chưa mở (slice S6)

Vòng 27 mở từ `88bd8c97c` trên `V2.2`, branch
`dot-r27-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree vòng
26 đã hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng
nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy mã,
không xóa Web MVC và không đụng cây HO71 hay ba cây residual
1968, 1970 và 1973.

Trạng thái thật đầu vòng 27, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 27 theo trạng thái được giao |
| LC-019 | LC-019 giao diện đã đóng, defect backend tự-cha đang sửa ở slice S1 vòng 27, chưa trình bày defect backend là đã đóng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **295 file** tại nền `88bd8c97c`, guard vòng 27 khóa mức tối thiểu 296 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 26 và vòng 27 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Hai residual nêu tên ở bảng trên giữ nguyên ghi nhận: LC-019
  giao diện đã đóng nhưng defect backend tự-cha đang sửa ở slice
  S1 vòng 27, và cột `Name` kiểu `varchar` theo bảng mã GBK mất
  dấu tiếng Việt chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration và không dùng số
  112/112 để che các residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 27 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round27-s6-workflow.md`.

## Vòng 28: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 28 mở từ `900269683` trên `V2.2`, branch
`dot-r28-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree vòng
27 đã hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng
nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy mã,
không xóa Web MVC và không đụng cây HO71 hay ba cây residual
1968, 1970 và 1973.

Trạng thái thật đầu vòng 28, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 28 theo trạng thái được giao |
| LC-019 | Giao diện đã đóng từ vòng 27; sửa defect backend tự-cha của slice S1 vòng 27 đã hợp nhất vào nền, chờ kiểm chứng trực tiếp lại ở vòng 28, chưa trình bày là đã đóng ở tầng live |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **300 file** tại nền `900269683`, guard vòng 28 khóa mức tối thiểu 301 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 27 và vòng 28 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Hai residual nêu tên ở bảng trên giữ nguyên ghi nhận: LC-019
  chờ kiểm chứng trực tiếp lại phần sửa backend tự-cha, và cột
  `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ
  quyết định migration `nvarchar` cho môi trường production,
  không tự làm migration và không dùng số 112/112 để che các
  residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 28 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round28-s6-workflow.md`.

## Vòng 29: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 29 mở từ `3886acac5` trên `V2.2`, branch
`dot-r29-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree vòng
28 đã hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng
nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy mã,
không xóa Web MVC và không đụng cây HO71 hay ba cây residual
1968, 1970 và 1973.

Trạng thái thật đầu vòng 29, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 29 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live: bằng chứng trực tiếp nợ từ vòng 27 đã đóng ở slice S1 vòng 28 (triển khai lại HOSP.API, guard chặn tự-cha và chu trình trên API đang chạy cho cả ba cây, hành vi hợp lệ không phá, dữ liệu không đổi sau lần bị chặn, hàng giả đã dọn sạch); residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **306 file** tại nền `3886acac5`, guard vòng 29 khóa mức tối thiểu 307 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 28 và vòng 29 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Hai residual nêu tên ở bảng trên giữ nguyên ghi nhận: LC-019
  đã đóng ở tầng live nhưng các residual phụ của guard cây vẫn
  còn, và cột `Name` kiểu `varchar` theo bảng mã GBK mất dấu
  tiếng Việt chờ quyết định migration `nvarchar` cho môi trường
  production, không tự làm migration và không dùng số 112/112
  để che các residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 29 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round29-s6-workflow.md`.

## Vòng 30: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 30 mở từ `1983409d3` trên `V2.2`, branch
`dot-r30-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree đã
hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng nhập,
không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
xóa Web MVC và không đụng cây HO71 hay ba cây residual 1968,
1970 và 1973.

Trạng thái thật đầu vòng 30, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 30 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Việc kiểm tra trực tiếp vòng 30 | Thăm dò CSRF và chụp ảnh liên kết đổi mật khẩu là việc của web-checker vòng này; slice tài liệu không tự thực hiện và không tự ghi kết quả thay web-checker |
| Danh mục kiểm thử đơn vị | Số thật **312 file** tại nền `1983409d3`, guard vòng 30 khóa mức tối thiểu 313 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 29 và vòng 30 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.
- Việc của web-checker vòng 30 gồm thăm dò CSRF và chụp ảnh liên
  kết đổi mật khẩu trên web thật; kết quả do web-checker báo cáo,
  slice tài liệu này không thay thế bằng chứng đó.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 30 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round30-s6-workflow.md`.

## Vòng 31: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 31 mở từ `585ab8888` trên `V2.2`, branch
`dot-r31-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree đã
hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng nhập,
không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
xóa Web MVC và không đụng cây HO71 hay ba cây residual 1968,
1970 và 1973.

Trạng thái thật đầu vòng 31, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 31 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **318 file** tại nền `585ab8888`, guard vòng 31 khóa mức tối thiểu 319 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 30 và vòng 31 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 31 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round31-s6-workflow.md`.

## Vòng 32: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 32 mở từ `1724b0198` trên `V2.2`, branch
`dot-r32-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree đã
hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng nhập,
không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
xóa Web MVC và không đụng cây HO71 hay ba cây residual 1968,
1970 và 1973.

Trạng thái thật đầu vòng 32, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 32 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **324 file** tại nền `1724b0198`, guard vòng 32 khóa mức tối thiểu 325 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 31 và vòng 32 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 32 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round32-s6-workflow.md`.

## Vòng 33: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6)

Vòng 33 mở từ `da3790666` trên `V2.2`, branch
`dot-r33-baseweb-s6-docs`, worktree riêng mới. Slice S6 chỉ cập
nhật tài liệu và guard kiểm thử tài liệu, cùng dọn worktree đã
hợp nhất và sạch: không sửa mã nguồn sản phẩm, không đăng nhập,
không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
xóa Web MVC và không đụng cây HO71 hay ba cây residual 1968,
1970 và 1973.

Trạng thái thật đầu vòng 33, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 33 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **330 file** tại nền `da3790666`, guard vòng 33 khóa mức tối thiểu 331 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 32 và vòng 33 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 33 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round33-s6-workflow.md`.

## Vòng 34: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở (slice S6b)

Vòng 34 mở từ `efeccfbee` trên `V2.2`, branch
`dot-r34-baseweb-s6b-docs`, worktree riêng mới `wt-r34-s6b`.
Slice S6 gốc bị chặn thực thi tại worktree `wt-r34-s6` được giữ
nguyên, không đụng vào. Slice S6b chỉ cập nhật tài liệu và guard
kiểm thử tài liệu, cùng dọn sáu worktree vòng 33 đã hợp nhất và
sạch: không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web
MVC và không đụng cây HO71, các cây bẩn, cây bị chặn, ba cây
residual 1968, 1970 và 1973, cùng các cây `wt-r14-*`.

Trạng thái thật đầu vòng 34, ghi đúng trạng thái được giao và
tách bạch các tầng số liệu. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp; parent kiểm
chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** đầu vòng 34 theo trạng thái được giao |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; chuyển sang migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **336 file** tại nền `efeccfbee`, guard vòng 34 khóa mức tối thiểu 337 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC

- Sổ vòng review ghi các vòng đã chạy tới vòng 33 và vòng 34 là
  vòng review tiếp theo hướng tới mục tiêu **100 vòng** review
  thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ
  web, controller, action, job và lịch chạy đối chiếu Web MVC
  gốc, khuyết điểm phát hiện phải sửa và kiểm lại; không đếm
  hình thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Cổng xóa Web MVC chưa mở dù PASS-code và PASS live đều ghi
  112/112, vì hai điều kiện còn lại chưa đủ: số vòng review thật
  chưa đủ **100 vòng** và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 34 slice S6b đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round34-s6b-workflow.md`.

## Vòng 35: mẫu 3, review 35/100, ma trận 112/112 mục giữ nguyên, cổng xóa Web MVC chưa mở (slice S6b)

Vòng 35 mở từ `cf14fefbf` trên `V2.2`, branch
`dot-r35-baseweb-s6b-docs`, worktree riêng mới
`lmsoft_openhis-r35s6b`. Slice S6 gốc bị chặn thực thi tại
worktree `lmsoft_openhis-r35s6` được giữ nguyên, không đụng
vào; không đụng cây HO71. Slice S6b chỉ cập nhật tài liệu và
guard kiểm thử tài liệu: không sửa mã nguồn sản phẩm, không
đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy
mã và không xóa Web MVC. Chi tiết quyết định mẫu 3 và phạm vi
6 slice vòng 35 ghi tại `docs/round35-mau3.md`.

Quyết định mẫu 3 của user là hướng giao diện bắt buộc của vòng
35: thanh trên màu xanh biển đậm `#003087`, menu ngang, không
sidebar, tổng thể trắng trong và nghiêm túc, nội dung full màn
hình không gom giữa, cấm gradient và cấm thẻ nhiều màu. Phạm
vi 6 slice vòng 35: S1 khung giao diện (shell), S2 đăng nhập và
trang chủ, S3 bảng dữ liệu, S4 thành phần dùng chung, S5 rà
soát đối chiếu, S6b tài liệu.

Trạng thái thật đầu vòng 35, tách bạch các tầng số liệu. Slice
tài liệu này không tự nâng mục nào và không tự suy bằng chứng
kiểm tra trực tiếp; parent kiểm chứng bằng chứng của từng mục
trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** theo trạng thái đã ghi ở vòng 34 |
| Vòng review | **35/100** — vòng 35 là vòng review tiếp theo sau vòng 34, hướng tới 100 vòng review thật, không đếm hình thức |
| Giao diện | Mẫu 3: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **342 file** tại nền `cf14fefbf`, guard vòng 35 khóa mức tối thiểu 343 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 35)

- Sổ vòng review ghi các vòng đã chạy tới vòng 34 và vòng 35 là
  vòng review tiếp theo, tức vòng review **35/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện
  phải sửa và kiểm lại; không đếm hình thức và không cộng dồn
  số slice thành số vòng. Số vòng review thật hiện **chưa đủ
  100 vòng**.
- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục; áp dụng mẫu 3 là thay đổi giao diện, không tự làm thay
  đổi trạng thái mục nào trong ma trận.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 35) và parent chưa kiểm chứng xong để
  phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa
  khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration và không dùng số 112/112 để che residual này.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536,
bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời
điểm), đăng nhập tối đa một lần với giá trị băm đã kiểm tra,
thăm dò không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp
kiểm trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất
trên hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
phải thật sự không tồn tại và không đệm khoảng trắng vào mã
thật.

Quy trình vòng 35 slice S6b đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round35-mau3.md`.

## Vòng 36: mẫu 3 đã chốt, review 36/100, ma trận 112/112 mục PASS live, cổng xóa Web MVC chưa mở (slice S6)

Vòng 36 mở từ `979184064` trên `V2.2`, branch
`dot-r36-baseweb-s6-docs`, worktree riêng
`~/workspace/wt-r36-s6`. Slice S6 chỉ cập nhật tài liệu và guard
kiểm thử tài liệu: không sửa mã nguồn sản phẩm, không đăng nhập,
không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Chi tiết ghi tại
`docs/round36-s6-workflow.md`.

Mẫu 3 đã chốt là hướng giao diện bắt buộc, nghiên cứu tham chiếu
NHS/TrakCare: thanh trên màu xanh biển đậm `#003087`, menu ngang,
không sidebar, tổng thể trắng trong và nghiêm túc, nội dung full
màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu. Vòng
35 đã áp mẫu 3 và đã hợp nhất vào nền vòng 36; slice tài liệu này
không tự tuyên bố kết quả giao diện vòng 36 chưa kiểm.

Tách bạch số mục với số vòng: **112/112 mục** là số mục của ma
trận trên mẫu số hiệu lực 112 mục, còn **36/100** là số vòng
review thật hướng tới 100 vòng. Hai số đo hai thứ khác nhau,
không thay thế nhau và không đọc lẫn nhau.

Trạng thái thật đầu vòng 36. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 36; parent
kiểm chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** theo trạng thái đã ghi ở vòng 34, giữ nguyên qua vòng 35 |
| Vòng review | **36/100** — vòng 36 là vòng review tiếp theo sau vòng 35, hướng tới 100 vòng review thật, không đếm hình thức |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **348 file** tại nền `979184064`, guard vòng 36 khóa mức tối thiểu 349 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 36)

- Sổ vòng review ghi các vòng đã chạy tới vòng 35 và vòng 36 là
  vòng review tiếp theo, tức vòng review **36/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live trên mẫu số hiệu
  lực 112 mục; số mục này tách bạch với số vòng 36/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 36, tức 36/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu `varchar`
  theo bảng mã GBK mất dấu tiếng Việt chờ quyết định migration
  `nvarchar` cho môi trường production, không tự làm migration;
  residual phụ LC-019 như bảng trên; 18 mục BLOCKED và 1 mục
  MISSING `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu lực;
  kiểm chứng trực tiếp vòng 36 chưa chạy trong slice tài liệu
  này. Không dùng số 112/112 để che residual và không bịa kết
  quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ
nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng
thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả
đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
không tồn tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 36 slice S6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round36-s6-workflow.md`.

## Vòng 38: mẫu 3 full màn hình, manifest/icon `#003087`, review 38/100, ma trận 112/112 mục PASS live, cổng xóa Web MVC chưa mở (slice S5)

Vòng 38 mở từ `99c1cb015` trên `V2.2`, branch tài liệu
`dot-r38-baseweb-s5-docs`, worktree riêng `../wt-r38-s5`. Slice
S5 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Hai con số dưới đây đo hai thứ khác
nhau và không thay thế nhau: **112/112 mục** là số mục của ma
trận trên mẫu số hiệu lực 112 mục, còn **38/100** là số vòng
review thật hướng tới 100 vòng.

Trạng thái thật đầu vòng 38. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 38; parent
kiểm chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** theo trạng thái đã ghi ở vòng 34, giữ nguyên qua vòng 35, 36, 37 |
| Vòng review | **38/100** — vòng 38 là vòng review tiếp theo sau vòng 37, hướng tới 100 vòng review thật, không đếm hình thức |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| Manifest/icon | Mục tiêu đồng bộ manifest/icon về `#003087` ở slice S2 vòng 38; tại nền `99c1cb015` manifest và biểu tượng vẫn là màu cũ `#073B5C`, chưa ghi nhận đã đồng bộ |
| Dọn worktree | Parent đã dọn 41 worktree đã hợp nhất, giải phóng khoảng 11GB; worktree chưa hợp nhất, worktree còn thay đổi và cây HO71 giữ nguyên |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **359 file** tại nền `99c1cb015`, guard vòng 38 khóa mức tối thiểu 360 file |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 38)

- Sổ vòng review ghi các vòng đã chạy tới vòng 37 và vòng 38 là
  vòng review tiếp theo, tức vòng review **38/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live trên mẫu số hiệu
  lực 112 mục; số mục này tách bạch với số vòng 38/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 38, tức 38/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu `varchar`
  theo bảng mã GBK mất dấu tiếng Việt chờ quyết định migration
  `nvarchar` cho môi trường production, không tự làm migration;
  residual phụ LC-019 như bảng trên; 18 mục BLOCKED và 1 mục
  MISSING `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu lực;
  kiểm chứng trực tiếp vòng 38 chưa chạy trong slice tài liệu
  này. Không dùng số 112/112 để che residual và không bịa kết
  quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 38 slice S5 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round38-s5-workflow.md`.

## Vòng 39: ma trận 112/112 mục PASS live từ vòng 24, review 39/100, mẫu 3 full màn hình, gradient legacy đang xóa ở slice 1, Web MVC chưa xóa (slice 6)

Vòng 39 mở từ `2ba303b0a` trên `V2.2`, branch tài liệu
`dot-r39-baseweb-s6-docs`, worktree riêng `../wt-r39-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Hai con số dưới đây đo hai thứ khác
nhau và không thay thế nhau: **112/112 mục** là số mục của ma
trận trên mẫu số hiệu lực 112 mục, còn **39/100** là số vòng
review thật hướng tới 100 vòng.

Trạng thái thật đầu vòng 39. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 39; parent
kiểm chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 38 |
| Vòng review | **39/100** — vòng 39 là vòng review tiếp theo sau vòng 38, hướng tới 100 vòng review thật, không đếm hình thức |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| Gradient legacy | Tại nền `2ba303b0a` còn **15 dòng** `linear-gradient`/`radial-gradient` và **19 dòng** biến `--his-gradient` trong `src/app/globals.css`; đang xóa ở slice 1 vòng 39, slice 6 không tự tuyên bố đã xóa xong |
| Manifest/icon | Trạng thái thật: đã đồng bộ `#003087` tại nền `2ba303b0a` (slice S2 vòng 38 đã hợp nhất); ghi nhận vòng 38 về màu cũ `#073B5C` chờ đồng bộ đã lệch so với code thật và được mục này thay thế |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **361 file** tại nền `2ba303b0a`, guard vòng 39 khóa mức tối thiểu 362 file |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 39)

- Sổ vòng review ghi các vòng đã chạy tới vòng 38 và vòng 39 là
  vòng review tiếp theo, tức vòng review **39/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  39/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 39, tức 39/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu `varchar`
  theo bảng mã GBK mất dấu tiếng Việt chờ quyết định migration
  `nvarchar` cho môi trường production, không tự làm migration;
  residual phụ LC-019 như bảng trên; gradient legacy đang xóa ở
  slice 1 vòng 39 chưa kiểm chứng kết quả; 18 mục BLOCKED và 1
  mục MISSING `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu
  lực; kiểm chứng trực tiếp vòng 39 chưa chạy trong slice tài
  liệu này. Không dùng số 112/112 để che residual và không bịa
  kết quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 39 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round39-s6-workflow.md`.

## Vòng 40: ma trận 112/112 mục PASS live từ vòng 24, review 40/100, mẫu 3 full màn hình và token xám, Web MVC chưa xóa (slice 6)

Vòng 40 mở từ `17e1df18e` trên `V2.2`, branch tài liệu
`dot-r40-baseweb-s6-docs`, worktree riêng `../wt-r40-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Hai con số dưới đây đo hai thứ khác
nhau và không thay thế nhau: **112/112 mục** là số mục của ma
trận trên mẫu số hiệu lực 112 mục, còn **40/100** là số vòng
review thật hướng tới 100 vòng.

Trạng thái thật đầu vòng 40. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 40; parent
kiểm chứng bằng chứng của từng mục trước khi chốt chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 39 |
| Vòng review | **40/100** — vòng 40 là vòng review tiếp theo sau vòng 39, hướng tới 100 vòng review thật, không đếm hình thức |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| Token xám mẫu 3 | Tại nền `17e1df18e`: `--his-mau3-bg` `#f0f4f5`, `--his-mau3-header-grey` `#e8edee`, `--his-mau3-border` `#d8dde0`, `--his-mau3-control-border` `#768692`, `--his-mau3-muted` `#4c6272`, `--his-mau3-text` `#212b32`, bề mặt trắng `#ffffff`, một màu xanh `#003087` duy nhất làm nhấn |
| Gradient legacy | Tại nền `17e1df18e` còn **0 dòng** hàm `linear-gradient`/`radial-gradient` trong `src/app/globals.css`; tên biến `--his-gradient` còn **19 dòng** nhưng giá trị phẳng một màu mẫu 3, residual chỉ là đổi tên biến |
| Tiếng Việt trong tài liệu | Rà 117 file `docs` tại nền: không cụm thiếu dấu thật, không ký tự CJK; nội dung mới vòng 40 đủ dấu, không sửa tài liệu cũ khi không có căn cứ |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **367 file** tại nền `17e1df18e`, guard vòng 40 khóa mức tối thiểu 368 file |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 40)

- Sổ vòng review ghi các vòng đã chạy tới vòng 39 và vòng 40 là
  vòng review tiếp theo, tức vòng review **40/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  40/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 40, tức 40/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu `varchar`
  theo bảng mã GBK mất dấu tiếng Việt chờ quyết định migration
  `nvarchar` cho môi trường production, không tự làm migration;
  residual phụ LC-019 như bảng trên; tên biến `--his-gradient`
  phẳng một màu chờ đổi tên ở slice mã nguồn; 18 mục BLOCKED và
  1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu
  lực; kiểm chứng trực tiếp vòng 40 chưa chạy trong slice tài
  liệu này. Không dùng số 112/112 để che residual và không bịa
  kết quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 40 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round40-s6-workflow.md`.

## Vòng 41: ma trận 112/112 mục PASS live từ vòng 24, review 41/100, đỏ nền 12 tệp / 19 test đỏ, Web MVC chưa xóa (slice 6)

Vòng 41 mở từ `155bde540` trên `V2.2`, branch tài liệu
`dot-r41-baseweb-s6-docs`, worktree riêng `../wt-r41-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không sửa
`src/app/globals.css`, không đăng nhập, không tự nâng PASS,
không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không
đụng cây HO71. Hai con số dưới đây đo hai thứ khác nhau và
không thay thế nhau: **112/112 mục** là số mục của ma trận trên
mẫu số hiệu lực 112 mục, còn **41/100** là số vòng review thật
hướng tới 100 vòng.

Trạng thái thật đầu vòng 41. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 41;
parent kiểm chứng bằng chứng của từng mục trước khi chốt chính
thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 40 |
| Vòng review | **41/100** — vòng 41 là vòng review tiếp theo sau vòng 40, hướng tới 100 vòng review thật, không đếm hình thức |
| Đỏ nền đo thật của controller | **12 tệp / 19 test đỏ, 2742 pass** tại nền `155bde540`, tổng 2761 test đã đo |
| Guard CSS đỏ | 11 guard CSS / 18 test đỏ sau gộp `:root` vòng 40 S3b: `round36-s3` ×3, `round38-s6` ×1, `round39-s1` ×2, `dot3391` ×3, `dot3380` ×1, `dot-r17-s4` ×1, `dot3410` ×1, `dot3412` ×1, `dot3398` ×1, `dot3422` ×3, `round39-s2` ×1 (`LogoutButton` `bg-red-50`) |
| Guard CJK đỏ | `round19-s4` CJK stale ×1; 18 test đỏ CSS cộng 1 test đỏ CJK bằng đúng 19 test đỏ |
| Phân công | S1: `round36-s3` ×3 + `round38-s6` ×1 + `round39-s1` ×2 (6 test đỏ); S2: `dot3391` ×3 + `dot3380` ×1 + `dot-r17-s4` ×1 (5 test đỏ); S3: `dot3410` ×1 + `dot3412` ×1 + `dot3398` ×1 (3 test đỏ); S4: `dot3422` ×3 + `round39-s2` ×1 (4 test đỏ), sửa nguồn `LogoutButton` `bg-red-50` thành `bg-white`; S5: `round19-s4` CJK stale ×1 (1 test đỏ) và siết typed một họ `src/lib`; S6: tài liệu vòng 41; web-checker: form probe thăm dò không hợp lệ trước khi lưu, POST ghi 0, kiểm cả desktop và mobile trên web thật. Cộng S1–S5: 6 + 5 + 3 + 4 + 1 = 19 test đỏ |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| LC-019 | Đã đóng ở tầng live từ vòng 28; residual giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller và các cây ngoài ba cây được giao chưa áp guard |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Danh mục kiểm thử đơn vị | Số thật **373 file** tại nền `155bde540`, guard vòng 41 khóa mức tối thiểu 374 file |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 41)

- Sổ vòng review ghi các vòng đã chạy tới vòng 40 và vòng 41 là
  vòng review tiếp theo, tức vòng review **41/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  41/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 41, tức 41/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: đỏ nền **12 tệp / 19
  test đỏ, 2742 pass** chờ S1–S5 sửa và parent kiểm chứng; cột
  `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ
  quyết định migration `nvarchar` cho môi trường production,
  không tự làm migration; residual phụ LC-019 như bảng trên; 18
  mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; form probe của web-checker và kiểm
  chứng trực tiếp vòng 41 chưa chạy trong slice tài liệu này.
  Không dùng số 112/112 để che residual và không bịa kết quả
  chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 41 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round41-s6-workflow.md`.

## Vòng 43: ma trận 112/112 mục PASS live từ vòng 24, review 43/100, focus trang chủ 13 chỗ, Web MVC chưa xóa (slice 6)

Vòng 43 mở từ `a3111ee05` trên `V2.2`, branch tài liệu
`dot-r43-baseweb-s6-docs`, worktree riêng
`../lmsoft_openhis-wt-r43-s6`. Slice 6 chỉ sửa ma trận này,
`docs/round43-s6-workflow.md` và guard
`tests/unit/round43-s6-docs.test.ts`; không sửa mã nguồn sản
phẩm, không đăng nhập, không tự nâng PASS, không tự hợp nhất,
không tự đẩy mã, không xóa Web MVC và không đụng cây HO71. Hai
con số dưới đây đo hai thứ khác nhau và không thay thế nhau:
**112/112 mục** là số mục của ma trận trên mẫu số hiệu lực 112
mục, còn **43/100** là số vòng review thật hướng tới 100 vòng.

Trạng thái thật đầu vòng 43. Slice tài liệu này không tự nâng mục
nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 43;
parent kiểm chứng bằng chứng của từng mục trước khi chốt chính
thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 42 |
| Vòng review | **43/100** — vòng 43 là vòng review tiếp theo sau vòng 42, hướng tới 100 vòng review thật, không đếm hình thức |
| Trọng tâm vòng 43 | Focus trang chủ 13 chỗ: rà soát tiêu điểm bàn phím tại 13 chỗ trên trang chủ; slice tài liệu chỉ ghi trọng tâm, không tự khẳng định 13 chỗ đã đạt, bằng chứng thuộc slice mã nguồn, web-checker và parent kiểm chứng |
| Giao diện | Mẫu 3 đã chốt: thanh trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Danh mục kiểm thử đơn vị | Số thật **381 file** tại nền `a3111ee05`, guard vòng 43 khóa mức tối thiểu 382 file |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 43)

- Sổ vòng review ghi các vòng đã chạy tới vòng 42 và vòng 43 là
  vòng review tiếp theo, tức vòng review **43/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  43/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 43, tức 43/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong máy
  ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật; 18
  mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 43 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che residual
  và không bịa kết quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 43 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round43-s6-workflow.md`.

## Vòng 44: ma trận 112/112 mục PASS live từ vòng 24, review 44/100, số đếm cây mã tại nền, Web MVC chưa xóa (slice 6)

Vòng 44 mở từ `46e4dcb29` trên `V2.2`, branch tài liệu
`dot-r44-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r44-s6-docs`. Slice 6 chỉ sửa ma trận này,
`docs/round44-s6-workflow.md` và guard
`tests/unit/round44-s6-docs.test.ts`; không sửa mã nguồn trong
`src`, không đăng nhập, không dựng bản dựng, không tự nâng
PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
không đụng cây HO71. Hai con số dưới đây đo hai thứ khác nhau
và không thay thế nhau: **112/112 mục** là số mục của ma trận
trên mẫu số hiệu lực 112 mục, còn **44/100** là số vòng review
thật hướng tới 100 vòng.

Trạng thái thật đầu vòng 44. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng 44;
parent kiểm chứng bằng chứng của từng mục trước khi chốt chính
thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 43 |
| Vòng review | **44/100** — vòng 44 là vòng review tiếp theo sau vòng 43, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `46e4dcb29` | 38 trang (`page.tsx`), 1 bố cục (`layout.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), 2 tệp trang lỗi, **387 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 126 file tài liệu, 161 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round44-s6-workflow.md` |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Form và phiên vòng 43 | Kiểm tra trực tiếp form và phiên đăng nhập vòng 43 bị reboot cắt giữa chừng, vòng 44 đang kiểm lại; slice tài liệu không tự khẳng định kết quả |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 44)

- Sổ vòng review ghi các vòng đã chạy tới vòng 43 và vòng 44 là
  vòng review tiếp theo, tức vòng review **44/100**, hướng tới
  mục tiêu **100 vòng** review thật. Mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  44/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 44, tức 44/100) và parent chưa kiểm chứng
  xong để phê duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét
  xóa khi đủ 100 vòng review thật, parent kiểm chứng xong và phê
  duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng này chỉ giữ
  API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong máy
  ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật; form
  và phiên vòng 43 bị reboot cắt đang kiểm lại vòng 44; 18 mục
  BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 44 chưa chạy trong
  slice tài liệu này. Không dùng số 112/112 để che residual và
  không bịa kết quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một
thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một lần với
giá trị băm đã kiểm tra, thăm dò không hợp lệ trước khi lưu cho
0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích sẵn trước khi
bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục và
dọn sạch, mã thăm dò phải thật sự không tồn tại và không đệm
khoảng trắng vào mã thật.

Quy trình vòng 44 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round44-s6-workflow.md`.

## Vòng 46: ma trận 112/112 mục PASS live từ vòng 24, review 46/100, Web MVC chưa xóa (slice 6)

Vòng 46 mở từ `f476ca0c6` trên `V2.2`, branch tài liệu
`dot-r46-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r46-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round46-s6-workflow.md`);
không sửa mã nguồn trong `src`, không sửa kiểm thử, không
đăng nhập, không dựng bản dựng, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng
cây HO71. Vòng 45 các slice S1 đến S6 đã hợp nhất tới nền
`f476ca0c6`; slice S6 vòng 45 không sửa ma trận nên mục vòng
44 là mục cuối của ma trận trước vòng này. Hai con số dưới
đây đo hai thứ khác nhau và không thay thế nhau: **112/112
mục** là số mục của ma trận trên mẫu số hiệu lực 112 mục,
còn **46/100** là số vòng review thật hướng tới 100 vòng,
vòng 46 đang thực hiện.

Trạng thái thật đầu vòng 46. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
46; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 45 |
| Vòng review | **46/100** — vòng 46 là vòng review tiếp theo sau vòng 45, đang thực hiện, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `f476ca0c6` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **398 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 133 file tài liệu tại nền (134 file sau khi thêm tài liệu vòng 46), 161 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round46-s6-workflow.md` |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 46)

- Sổ vòng review ghi các vòng đã chạy tới vòng 45 và vòng 46
  là vòng review tiếp theo, tức vòng review **46/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật. Mỗi
  vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  46/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 46, tức 46/100) và parent chưa kiểm
  chứng xong để phê duyệt xóa. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm chứng
  xong và phê duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng
  này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong
  máy ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 46 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 46 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round46-s6-workflow.md`.

## Vòng 47: ma trận 112/112 mục PASS live từ vòng 24, review 47/100, Web MVC chưa xóa (slice 6)

Vòng 47 mở từ `00ea8cbcc` trên `V2.2`, branch tài liệu
`dot-r47-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r47-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round47-s6-workflow.md`) và
guard `tests/unit/round47-s6-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Vòng 46 các slice S1 đến S6
đã hợp nhất tới nền `00ea8cbcc`. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **47/100**
là số vòng review thật hướng tới 100 vòng, vòng 47 đang thực
hiện.

Trạng thái thật đầu vòng 47. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
47; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 46 |
| Vòng review | **47/100** — vòng 47 là vòng review tiếp theo sau vòng 46, đang thực hiện, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `00ea8cbcc` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **403 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 134 file tài liệu tại nền (135 file sau khi thêm tài liệu vòng 47), 162 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round47-s6-workflow.md` |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 47)

- Sổ vòng review ghi các vòng đã chạy tới vòng 46 và vòng 47
  là vòng review tiếp theo, tức vòng review **47/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật. Mỗi
  vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  47/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 47, tức 47/100) và parent chưa kiểm
  chứng xong để phê duyệt xóa. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm chứng
  xong và phê duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng
  này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong
  máy ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 47 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round47-s6-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round47-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 47, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 47 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round47-s6-workflow.md`.

## Vòng 48: ma trận 112/112 mục PASS live từ vòng 24, review 48/100, Web MVC chưa xóa (slice 6)

Vòng 48 mở từ `e13eb690e` trên `V2.2`, branch tài liệu
`dot-r48-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r48-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round48-s6-workflow.md`) và
guard `tests/unit/round48-s6-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Vòng 47 các slice S1 đến S6
đã hợp nhất tới nền `e13eb690e`. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **48/100**
là số vòng review thật hướng tới 100 vòng, vòng 48 đang thực
hiện.

Trạng thái thật đầu vòng 48. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
48; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 47 |
| Vòng review | **48/100** — vòng 48 là vòng review tiếp theo sau vòng 47, đang thực hiện, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `e13eb690e` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **409 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 139 file tài liệu tại nền (140 file sau khi thêm tài liệu vòng 48), 163 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round48-s6-workflow.md` |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Build vòng 47 | Build vòng 47 hỏng đã sửa ở nền `e13eb690e`, chờ web-check vòng 48 xác nhận; chưa ghi thành đã xác nhận live |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 48)

- Sổ vòng review ghi các vòng đã chạy tới vòng 47 và vòng 48
  là vòng review tiếp theo, tức vòng review **48/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật. Mỗi
  vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  48/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 48, tức 48/100) và parent chưa kiểm
  chứng xong để phê duyệt xóa. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm chứng
  xong và phê duyệt rõ ràng. Sau khi xóa, nguồn .NET của cổng
  này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong
  máy ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 48 chưa chạy
  trong slice tài liệu này; build vòng 47 hỏng đã sửa ở `e13eb690e` chờ web-check vòng 48 xác nhận. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round48-s6-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round48-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 48, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 48 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round48-s6-workflow.md`.

## Vòng 50: ma trận 112/112 mục PASS live từ vòng 24, review 50/100, Web MVC chưa xóa (slice 6)

Vòng 50 mở từ `6c9583fc8` trên `V2.2`, branch tài liệu
`dot-r50-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r50-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round50-s6-workflow.md`) và
guard `tests/unit/round50-s6-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Vòng 49 đã hợp nhất tới nền
`6c9583fc8`; slice 6b của vòng 49 chỉ thêm tài liệu quy trình
và guard, không sửa ma trận này, nên mục cuối của ma trận
trước vòng 50 vẫn là mục vòng 48 và mục vòng 50 này ghi trạng
thái tích lũy tới hết vòng 49. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **50/100**
là số vòng review thật hướng tới 100 vòng, vòng 50 đang thực
hiện.

Trạng thái thật đầu vòng 50. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
50; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 49 |
| Vòng review | **50/100** — vòng 50 là vòng review tiếp theo sau vòng 49, đang thực hiện, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `6c9583fc8` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **421 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 141 file tài liệu tại nền (142 file sau khi thêm tài liệu vòng 50), 163 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round50-s6-workflow.md` |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 50 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 50)

- Sổ vòng review ghi các vòng đã chạy tới vòng 49 và vòng 50
  là vòng review tiếp theo, tức vòng review **50/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật. Mỗi
  vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  50/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 50, tức 50/100) và parent chưa kiểm
  chứng xong để phê duyệt xóa. Chưa xóa Web MVC ở vòng 50.
  Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng.
  Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong
  máy ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật;
  phân trang `clientPaging` phía trình duyệt ở một số lưới dữ
  liệu; 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu lực; kiểm
  chứng trực tiếp vòng 50 chưa chạy trong slice tài liệu này.
  Không dùng số 112/112 để che residual và không bịa kết quả
  chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round50-s6-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round50-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 50, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 50 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round50-s6-workflow.md`.

## Vòng 51: ma trận 112/112 mục PASS live từ vòng 24, review 51/100, Web MVC chưa xóa (slice 6)

Vòng 51 mở từ `1bef334f2` trên `V2.2`, branch tài liệu
`dot-r51-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r51-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round51-s6-workflow.md`) và
guard `tests/unit/round51-s6-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **51/100**
là số vòng review thật hướng tới 100 vòng, vòng 51 đang thực
hiện.

Trạng thái thật đầu vòng 51. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
51; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 50 |
| Vòng review | **51/100** — vòng 51 là vòng review tiếp theo sau vòng 50, đang thực hiện, hướng tới 100 vòng review thật, không đếm hình thức |
| Số đếm cây mã tại nền `1bef334f2` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **428 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 147 file tài liệu tại nền (148 file sau khi thêm tài liệu vòng 51), 164 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round51-s6-workflow.md` |
| Residual tree-caller | Đang xử lý vòng này: `src/lib/tree-node-schema.ts` chưa được nối vào caller `parseItemsTypeTree` và `parseParentTree`, chưa ghi là đã fail-closed trên web thật; parent kiểm chứng sau khi slice phụ trách bàn giao |
| Residual dot3390 | Đang xử lý vòng này: khóa `tests/unit/dot3390-baseweb-ocean-shell-home.test.ts` còn khóa chuỗi trình bày cũ của thẻ chỉ số trang chủ và đỏ đúng một assertion tại vòng 50; chưa ghi là đã xanh, parent kiểm chứng sau khi slice phụ trách bàn giao |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Cột `Name` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production, không tự làm |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 51 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 51)

- Sổ vòng review ghi các vòng đã chạy tới vòng 50 và vòng 51
  là vòng review tiếp theo, tức vòng review **51/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật. Mỗi
  vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng. Số vòng
  review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  51/100.
- Cổng xóa Web MVC chưa mở dù ma trận ghi 112/112 mục, vì hai
  điều kiện còn lại chưa đủ: số vòng review thật chưa đủ **100
  vòng** (mới tới vòng 51, tức 51/100) và parent chưa kiểm
  chứng xong để phê duyệt xóa. Chưa xóa Web MVC ở vòng 51.
  Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng.
  Sau khi xóa, nguồn .NET của cổng này chỉ giữ API.
- Residual đang xử lý vòng này ghi rõ nguyên trạng: residual
  tree-caller (schema cây lựa chọn chưa nối vào caller, chưa
  fail-closed trên web thật) và residual dot3390 (khóa chuỗi
  trình bày cũ của thẻ chỉ số trang chủ) đều do slice phụ
  trách tương ứng xử lý ở vòng 51, slice tài liệu này không
  ghi thành đã xong và parent kiểm chứng lại khi bàn giao.
- Residual còn lại giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết định
  migration `nvarchar` cho môi trường production, không tự làm
  migration; kiểm thử trình đọc màn hình thật BLOCKED trong
  máy ảo; tên cơ sở demo còn ký tự CJK chờ tên bệnh viện thật;
  phân trang `clientPaging` phía trình duyệt ở một số lưới dữ
  liệu; 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu lực; kiểm
  chứng trực tiếp vòng 51 chưa chạy trong slice tài liệu này.
  Không dùng số 112/112 để che residual và không bịa kết quả
  chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round51-s6-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round51-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 51, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 51 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round51-s6-workflow.md`.

## Vòng 52: ma trận 112/112 mục PASS live từ vòng 24, review 52/100, Web MVC chưa xóa (slice 5)

Vòng 52 mở từ `7c029c263` trên `V2.2`, branch tài liệu
`dot-r52-baseweb-s5`, worktree duy nhất
`~/workspace/wt-r52-s5-docs`. Slice 5 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round52-s5-workflow.md`) và
guard `tests/unit/round52-s5-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **52/100**
là số vòng review thật hướng tới 100 vòng, vòng 52 đang thực
hiện, còn 48 vòng nữa mới đủ 100 vòng review thật.

Trạng thái thật đầu vòng 52. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
52; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 51 |
| Vòng review | **52/100** — vòng 52 là vòng review tiếp theo sau vòng 51, đang thực hiện, hướng tới 100 vòng review thật, còn 48 vòng nữa, không đếm hình thức |
| Số đếm cây mã tại nền `7c029c263` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **433 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 153 file tài liệu tại nền (154 file sau khi thêm tài liệu vòng 52), 164 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round52-s5-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so`, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 52 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 52)

- Sổ vòng review ghi các vòng đã chạy tới vòng 51 và vòng 52
  là vòng review tiếp theo, tức vòng review **52/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  48 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  52/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 52, tức
  52/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 52. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 52: cột
  `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt
  chờ quyết định migration `nvarchar` cho môi trường
  production, không tự làm migration; kiểm thử trình đọc màn
  hình thật BLOCKED trong máy ảo; tên cơ sở demo còn ký tự
  CJK tại `/co-so` chờ tên bệnh viện thật; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 52 chưa
  chạy trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round52-s5-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round52-s5-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 52, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 52 slice 5 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round52-s5-workflow.md`.

## Vòng 53: ma trận 112/112 mục PASS live từ vòng 24, review 53/100, Web MVC chưa xóa (slice 6)

Vòng 53 mở từ `c473adfb4` trên `V2.2`, branch tài liệu
`dot-r53-baseweb-s6`, worktree duy nhất
`~/workspace/wt-r53-s6`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round53-s6-workflow.md`) và
guard `tests/unit/round53-s6-docs.test.ts` chống số đếm cũ
(stale counts); không sửa logic, không sửa mã nguồn trong
`src`, không đăng nhập thật, không dựng bản dựng nặng, không
tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
Web MVC và không đụng cây HO71. Hai con số dưới đây đo hai
thứ khác nhau và không thay thế nhau: **112/112 mục** là số
mục của ma trận trên mẫu số hiệu lực 112 mục, còn **53/100**
là số vòng review thật hướng tới 100 vòng, vòng 53 đang thực
hiện, còn 47 vòng nữa mới đủ 100 vòng review thật.

Trạng thái thật đầu vòng 53. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
53; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 52 |
| Vòng review | **53/100** — vòng 53 là vòng review tiếp theo sau vòng 52, đang thực hiện, hướng tới 100 vòng review thật, còn 47 vòng nữa, không đếm hình thức |
| Mẫu 3 một xanh | Thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu; một màu xanh biển `#003087` duy nhất làm màu nhấn |
| Bỏ `#047857` | Màu xanh lá `#047857` ngoài bảng màu mẫu 3 một xanh phải bỏ khỏi giao diện; tại nền `c473adfb4` còn thật trong `src/app/globals.css` (biến `--his-success` và một khai báo nền), việc bỏ thuộc slice giao diện/CSS vòng 53, slice tài liệu này không ghi thành đã bỏ và parent kiểm chứng sau bàn giao |
| E2E dot55 | `tests/e2e/dot55-catalog.spec.ts` cùng `tests/e2e/dot55.setup.ts` và `playwright.dot55.config.ts` còn trên cây mã; đăng nhập đúng một lần duy nhất, mật khẩu qua biến môi trường, không kiểm thử sai mật khẩu; slice này không chạy e2e dot55 vòng 53 nên không ghi thành PASS, số dòng trong spec phải đối chiếu lại khi chạy thật |
| Số đếm cây mã tại nền `c473adfb4` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **439 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 155 file tài liệu tại nền (156 file sau khi thêm tài liệu vòng 53), 164 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round53-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so`, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 53 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 53)

- Sổ vòng review ghi các vòng đã chạy tới vòng 52 và vòng 53
  là vòng review tiếp theo, tức vòng review **53/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  47 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  53/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 53, tức
  53/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 53. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 53: màu
  xanh lá `#047857` ngoài bảng màu mẫu 3 một xanh `#003087`
  phải bỏ ở slice giao diện/CSS, tại nền còn thật trong
  `src/app/globals.css`; e2e dot55 còn trên cây mã nhưng chưa
  chạy lại vòng 53; cột `Name` kiểu `varchar` theo bảng mã GBK
  mất dấu tiếng Việt chờ quyết định migration `nvarchar` cho
  môi trường production, không tự làm migration; kiểm thử
  trình đọc màn hình thật BLOCKED trong máy ảo; tên cơ sở demo
  còn ký tự CJK tại `/co-so` chờ tên bệnh viện thật; phân
  trang `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 53 chưa
  chạy trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard chống số đếm cũ `tests/unit/round53-s6-docs.test.ts`
  đối chiếu số đếm ghi ở mục này và trong
  `docs/round53-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 53, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 53 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round53-s6-workflow.md`.

## Vòng 54: ma trận 112/112 mục PASS live từ vòng 24, review 54/100, Web MVC chưa xóa (slice 6)

Vòng 54 mở từ `2aba93792` trên `V2.2`, branch tài liệu
`dot-r54-baseweb-s6`, worktree duy nhất
`~/workspace/wt-r54-s6`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round54-s6-workflow.md`) và
guard `tests/unit/round54-s6-docs.test.ts` khóa tiếng Việt đầy
đủ dấu, 0 ký tự CJK và chống số đếm cũ (stale counts); không
sửa logic, không sửa mã nguồn trong `src`, không đăng nhập
thật, không dựng bản dựng nặng, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71. Hai con số dưới đây đo hai thứ khác nhau và không thay
thế nhau: **112/112 mục** là số mục của ma trận trên mẫu số
hiệu lực 112 mục, còn **54/100** là số vòng review thật hướng
tới 100 vòng, vòng 54 đang thực hiện, còn 46 vòng nữa mới đủ
100 vòng review thật.

Trạng thái thật đầu vòng 54. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
54; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 53 |
| Vòng review | **54/100** — vòng 54 là vòng review tiếp theo sau vòng 53, đang thực hiện, hướng tới 100 vòng review thật, còn 46 vòng nữa, không đếm hình thức |
| Tiếng Việt có dấu và CJK | Rà soát toàn bộ chuỗi hiển thị trong `src` (164 tệp `.ts`/`.tsx`, `globals.css`, `icon.svg`, gồm trang chủ và `/co-so`) cùng 156 tệp `docs` tại nền: **0 ký tự CJK** trong `src` và `docs`, **0 chuỗi thiếu dấu** ngoài danh sách cho phép hẹp (tên riêng Viet HIS, Base Web; thuật ngữ ICD-10, BHYT; nhãn trường gốc Email, Fax, WeChat); một dòng slug thiếu dấu trong `docs/round33-s4-workflow.md` đã sửa bằng dấu huyền ngược đúng dạng định danh, guard vòng 54 khóa chống tái phát |
| Mẫu 3 một xanh | Thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu; một màu xanh biển `#003087` duy nhất làm màu nhấn; residual màu xanh lá của vòng 53 đã đóng tại nền `2aba93792` (quét `src` 0 lượt mã màu cũ, `--his-success` trỏ về xanh biển mẫu 3) |
| E2E dot55 | `tests/e2e/dot55-catalog.spec.ts` cùng `tests/e2e/dot55.setup.ts` và `playwright.dot55.config.ts` còn trên cây mã; đăng nhập đúng một lần duy nhất, mật khẩu qua biến môi trường, không kiểm thử sai mật khẩu; slice này không chạy e2e dot55 vòng 54 nên không ghi thành PASS, số dòng trong spec phải đối chiếu lại khi chạy thật |
| Số đếm cây mã tại nền `2aba93792` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **446 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 156 file tài liệu tại nền (157 file sau khi thêm tài liệu vòng 54), 164 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round54-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 54 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 54)

- Sổ vòng review ghi các vòng đã chạy tới vòng 53 và vòng 54
  là vòng review tiếp theo, tức vòng review **54/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  46 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  54/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 54, tức
  54/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 54. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 54: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; e2e dot55 còn
  trên cây mã nhưng chưa chạy lại vòng 54; kiểm thử trình đọc
  màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 54 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round54-s6-docs.test.ts` quét toàn bộ
  `src` và `docs` khóa 0 ký tự CJK và 0 chuỗi thiếu dấu ngoài
  danh sách cho phép, đối chiếu số đếm ghi ở mục này và trong
  `docs/round54-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 54, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 54 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round54-s6-workflow.md`.

## Vòng 55: ma trận 112/112 mục PASS live từ vòng 24, review 55/100, Web MVC chưa xóa (slice 6)

Vòng 55 mở từ `44bcaa9dc` trên `V2.2`, branch tài liệu
`dot-r55-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r55-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round55-s6-workflow.md`) và
guard `tests/unit/round55-s6-docs.test.ts` khóa tiếng Việt đầy
đủ dấu, 0 ký tự CJK và chống số đếm cũ (stale counts); không
sửa logic, không sửa mã nguồn trong `src`, không đăng nhập
thật, không dựng bản dựng nặng, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71. Hai con số dưới đây đo hai thứ khác nhau và không thay
thế nhau: **112/112 mục** là số mục của ma trận trên mẫu số
hiệu lực 112 mục, còn **55/100** là số vòng review thật hướng
tới 100 vòng, vòng 55 đang thực hiện, còn 45 vòng nữa mới đủ
100 vòng review thật.

Trạng thái thật đầu vòng 55. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
55; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 55 |
| Vòng review | **55/100** — vòng 55 là vòng review tiếp theo sau vòng 54, đang thực hiện, hướng tới 100 vòng review thật, còn 45 vòng nữa, không đếm hình thức |
| Tiếng Việt có dấu và CJK | Rà soát toàn bộ chuỗi hiển thị trong `src` (164 tệp `.ts`/`.tsx`, `globals.css`, `icon.svg`, gồm trang chủ và `/co-so`) cùng 162 tệp `docs` tại nền: **0 ký tự CJK** trong `src` và `docs`, **0 chuỗi thiếu dấu** ngoài danh sách cho phép hẹp (tên riêng Viet HIS, Base Web; thuật ngữ ICD-10, BHYT; nhãn trường gốc Email, Fax, WeChat); dòng slug thiếu dấu trong `docs/round33-s4-workflow.md` đã sửa ở vòng 54 bằng dấu huyền ngược, rà soát lại vòng 55 cho 0 dòng thiếu dấu, guard vòng 55 khóa chống tái phát |
| Mẫu 3 một xanh | Thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu; một màu xanh biển `#003087` duy nhất làm màu nhấn; residual màu xanh lá của vòng 53 đã đóng tại nền `44bcaa9dc` (quét `src` 0 lượt mã màu cũ, `--his-success` trỏ về xanh biển mẫu 3) |
| E2E dot55 | `tests/e2e/dot55-catalog.spec.ts` cùng `tests/e2e/dot55.setup.ts` và `playwright.dot55.config.ts` còn trên cây mã; đăng nhập đúng một lần duy nhất, mật khẩu qua biến môi trường, không kiểm thử sai mật khẩu; slice này không chạy e2e dot55 vòng 55 nên không ghi thành PASS, số dòng trong spec phải đối chiếu lại khi chạy thật |
| Số đếm cây mã tại nền `44bcaa9dc` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **451 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 162 file tài liệu tại nền (163 file sau khi thêm tài liệu vòng 55), 164 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round55-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 55 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 55)

- Sổ vòng review ghi các vòng đã chạy tới vòng 54 và vòng 55
  là vòng review tiếp theo, tức vòng review **55/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  45 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  55/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 55, tức
  55/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 55. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 55: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; e2e dot55 còn
  trên cây mã nhưng chưa chạy lại vòng 55; kiểm thử trình đọc
  màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 55 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round55-s6-docs.test.ts` quét toàn bộ
  `src` và `docs` khóa 0 ký tự CJK và 0 chuỗi thiếu dấu ngoài
  danh sách cho phép, đối chiếu số đếm ghi ở mục này và trong
  `docs/round55-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 55, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 55 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round55-s6-workflow.md`.

## Vòng 56: ma trận 112/112 mục PASS live từ vòng 24, review 56/100, Web MVC chưa xóa (slice 6)

Vòng 56 mở từ `94a7418b1` trên `V2.2`, branch tài liệu
`dot-r56-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r56-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round56-s6-workflow.md`) và
guard `tests/unit/round56-s6-docs.test.ts` khóa tiếng Việt đầy
đủ dấu, 0 ký tự CJK và chống số đếm cũ (stale counts); không
sửa logic, không sửa mã nguồn trong `src`, không đăng nhập
thật, không dựng bản dựng nặng, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71. Hai con số dưới đây đo hai thứ khác nhau và không thay
thế nhau: **112/112 mục** là số mục của ma trận trên mẫu số
hiệu lực 112 mục, còn **56/100** là số vòng review thật hướng
tới 100 vòng, vòng 56 đang thực hiện, còn 44 vòng nữa mới đủ
100 vòng review thật.

Trạng thái thật đầu vòng 56. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
55; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 56 |
| Vòng review | **56/100** — vòng 56 là vòng review tiếp theo sau vòng 55, đang thực hiện, hướng tới 100 vòng review thật, còn 44 vòng nữa, không đếm hình thức |
| Tiếng Việt có dấu và CJK | Rà soát toàn bộ chuỗi hiển thị trong `src` (165 tệp `.ts`/`.tsx`, `globals.css`, `icon.svg`, gồm trang chủ và `/co-so`) cùng 165 tệp `docs` tại nền: **0 ký tự CJK** trong `src` và `docs`, **0 chuỗi thiếu dấu** ngoài danh sách cho phép hẹp (tên riêng Viet HIS, Base Web; thuật ngữ ICD-10, BHYT; nhãn trường gốc Email, Fax, WeChat); dòng slug thiếu dấu trong `docs/round33-s4-workflow.md` đã sửa ở vòng 54 bằng dấu huyền ngược, rà soát lại vòng 56 cho 0 dòng thiếu dấu, guard vòng 56 khóa chống tái phát |
| Mẫu 3 một xanh | Thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu; một màu xanh biển `#003087` duy nhất làm màu nhấn; residual màu xanh lá của vòng 53 đã đóng tại nền `94a7418b1` (quét `src` 0 lượt mã màu cũ, `--his-success` trỏ về xanh biển mẫu 3) |
| E2E dot55 | `tests/e2e/dot55-catalog.spec.ts` cùng `tests/e2e/dot55.setup.ts` và `playwright.dot55.config.ts` còn trên cây mã; đăng nhập đúng một lần duy nhất, mật khẩu qua biến môi trường, không kiểm thử sai mật khẩu; slice này không chạy e2e dot55 vòng 56 nên không ghi thành PASS, số dòng trong spec phải đối chiếu lại khi chạy thật |
| Số đếm cây mã tại nền `94a7418b1` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **458 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 165 file tài liệu tại nền (166 file sau khi thêm tài liệu vòng 56), 165 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round56-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 56 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 56)

- Sổ vòng review ghi các vòng đã chạy tới vòng 55 và vòng 56
  là vòng review tiếp theo, tức vòng review **56/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  44 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  56/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 56, tức
  56/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 56. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 56: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; e2e dot55 còn
  trên cây mã nhưng chưa chạy lại vòng 56; kiểm thử trình đọc
  màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 56 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round56-s6-docs.test.ts` quét toàn bộ
  `src` và `docs` khóa 0 ký tự CJK và 0 chuỗi thiếu dấu ngoài
  danh sách cho phép, đối chiếu số đếm ghi ở mục này và trong
  `docs/round56-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 56, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 56 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round56-s6-workflow.md`.

## Vòng 57: ma trận 112/112 mục PASS live từ vòng 24, review 57/100, Web MVC chưa xóa (slice 6)

Vòng 57 mở từ `6ce914557` trên `V2.2`, branch tài liệu
`dot-r57-baseweb-s6-docs`, worktree duy nhất
`~/workspace/wt-r57-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round57-s6-workflow.md`) và
guard `tests/unit/round57-s6-docs.test.ts` khóa tiếng Việt đầy
đủ dấu, 0 ký tự CJK và chống số đếm cũ (stale counts); không
sửa logic, không sửa mã nguồn trong `src`, không đăng nhập
thật, không dựng bản dựng nặng, không tự nâng PASS, không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
HO71. Hai con số dưới đây đo hai thứ khác nhau và không thay
thế nhau: **112/112 mục** là số mục của ma trận trên mẫu số
hiệu lực 112 mục, còn **57/100** là số vòng review thật hướng
tới 100 vòng, vòng 57 đang thực hiện, còn 43 vòng nữa mới đủ
100 vòng review thật.

Trạng thái thật đầu vòng 57. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
55; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 57 |
| Vòng review | **57/100** — vòng 57 là vòng review tiếp theo sau vòng 56, đang thực hiện, hướng tới 100 vòng review thật, còn 43 vòng nữa, không đếm hình thức |
| Tiếng Việt có dấu và CJK | Rà soát toàn bộ chuỗi hiển thị trong `src` (165 tệp `.ts`/`.tsx`, `globals.css`, `icon.svg`, gồm trang chủ và `/co-so`) cùng 166 tệp `docs` tại nền: **0 ký tự CJK** trong `src` và `docs`, **0 chuỗi thiếu dấu** ngoài danh sách cho phép hẹp (tên riêng Viet HIS, Base Web; thuật ngữ ICD-10, BHYT; nhãn trường gốc Email, Fax, WeChat); dòng slug thiếu dấu trong `docs/round33-s4-workflow.md` đã sửa ở vòng 54 bằng dấu huyền ngược, rà soát lại vòng 57 cho 0 dòng thiếu dấu, guard vòng 57 khóa chống tái phát |
| Mẫu 3 một xanh | Thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều màu; một màu xanh biển `#003087` duy nhất làm màu nhấn; residual màu xanh lá của vòng 53 đã đóng tại nền `6ce914557` (quét `src` 0 lượt mã màu cũ, `--his-success` trỏ về xanh biển mẫu 3) |
| E2E dot55 | `tests/e2e/dot55-catalog.spec.ts` cùng `tests/e2e/dot55.setup.ts` và `playwright.dot55.config.ts` còn trên cây mã; đăng nhập đúng một lần duy nhất, mật khẩu qua biến môi trường, không kiểm thử sai mật khẩu; slice này không chạy e2e dot55 vòng 57 nên không ghi thành PASS, số dòng trong spec phải đối chiếu lại khi chạy thật |
| Số đếm cây mã tại nền `6ce914557` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **464 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối, 166 file tài liệu tại nền (167 file sau khi thêm tài liệu vòng 57), 165 tệp mã nguồn trong `src`; lệnh đếm ghi tại `docs/round57-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo (VM) vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 57 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 57)

- Sổ vòng review ghi các vòng đã chạy tới vòng 56 và vòng 57
  là vòng review tiếp theo, tức vòng review **57/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, còn
  44 vòng nữa. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành
  số vòng. Số vòng review thật hiện **chưa đủ 100 vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  57/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 57, tức
  57/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 57. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 57: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; e2e dot55 còn
  trên cây mã nhưng chưa chạy lại vòng 57; kiểm thử trình đọc
  màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 57 chưa chạy
  trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round57-s6-docs.test.ts` quét toàn bộ
  `src` và `docs` khóa 0 ký tự CJK và 0 chuỗi thiếu dấu ngoài
  danh sách cho phép, đối chiếu số đếm ghi ở mục này và trong
  `docs/round57-s6-workflow.md` với cây mã thật, khóa mục cuối
  của ma trận là vòng 57, để số đếm của vòng trước không bị
  đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 57 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round57-s6-workflow.md`.

## Vòng 58: ma trận 112/112 mục PASS live từ vòng 24, review 58/100, Web MVC chưa xóa (slice 6)

Vòng 58 mở từ `0e6de25e3` trên `V2.2`, branch tài liệu
`dot-r58-baseweb-s6-docs`, worktree riêng
`~/workspace/wt-r58-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round58-s6-workflow.md`) và
guard `tests/unit/round58-s6-docs.test.ts`; không sửa logic,
không sửa mã nguồn trong `src`, không đăng nhập thật, không
dựng bản dựng nặng, không tự nâng PASS, không tự hợp nhất,
không tự đẩy mã, không xóa Web MVC và không đụng cây HO71.
Hai con số dưới đây đo hai thứ khác nhau và không thay thế
nhau: **112/112 mục** là số mục của ma trận trên mẫu số hiệu
lực 112 mục, còn **58/100** là số vòng review thật hướng tới
100 vòng, vòng 58 đang thực hiện, tính cả vòng 58 còn 43 vòng
nữa mới đủ 100 vòng review thật.

Trạng thái thật đầu vòng 58. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
58; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 58 |
| Vòng review | **58/100** — vòng 58 là vòng review tiếp theo sau vòng 57, đang thực hiện, hướng tới 100 vòng review thật, tính cả vòng 58 còn 43 vòng nữa, không đếm hình thức |
| Số đếm cây mã tại nền `0e6de25e3` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **470 file** kiểm thử đơn vị tại nền (471 file sau guard vòng 58), 7 tệp kiểm thử đầu-cuối, 168 file tài liệu tại nền (169 file sau tài liệu vòng 58), 165 tệp mã nguồn `.ts`/`.tsx` trong `src`; lệnh đếm ghi tại `docs/round58-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 58 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 58)

- Sổ vòng review ghi các vòng đã chạy tới vòng 57 và vòng 58
  là vòng review tiếp theo, tức vòng review **58/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, tính
  cả vòng 58 còn 43 vòng nữa. Mỗi vòng chỉ tính khi là lượt
  kiểm tra thật trên toàn bộ web, controller, action, job và
  lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  58/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 58, tức
  58/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 58. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 58: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; kiểm thử trình
  đọc màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 58 chưa
  chạy trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round58-s6-docs.test.ts` đối chiếu số đếm
  ghi ở mục này và trong `docs/round58-s6-workflow.md` với cây
  mã thật tại nền, khóa mục cuối của ma trận là vòng 58, để số
  đếm của vòng trước không bị đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 58 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round58-s6-workflow.md`.

## Vòng 59: ma trận 112/112 mục PASS live từ vòng 24, review 59/100, Web MVC chưa xóa (slice 6)

Vòng 59 mở từ `6babe02c2` trên `V2.2`, branch tài liệu
`dot-r59-baseweb-s6-docs`, worktree riêng
`~/workspace/wt-r59-s6-docs`. Slice 6 chỉ sửa tài liệu trong
`docs/**` (ma trận này và `docs/round59-s6-workflow.md`) và
guard `tests/unit/round59-s6-docs.test.ts`; không sửa logic,
không sửa mã nguồn trong `src`, không đăng nhập thật, không
dựng bản dựng nặng, không tự nâng PASS, không tự hợp nhất,
không tự đẩy mã, không xóa Web MVC và không đụng cây HO71.
Hai con số dưới đây đo hai thứ khác nhau và không thay thế
nhau: **112/112 mục** là số mục của ma trận trên mẫu số hiệu
lực 112 mục, còn **59/100** là số vòng review thật hướng tới
100 vòng, vòng 59 đang thực hiện, tính cả vòng 59 còn 42 vòng
nữa mới đủ 100 vòng review thật.

Trạng thái thật đầu vòng 59. Slice tài liệu này không tự nâng
mục nào và không tự suy bằng chứng kiểm tra trực tiếp vòng
59; parent kiểm chứng bằng chứng của từng mục trước khi chốt
chính thức:

| Chỉ số | Giá trị |
| --- | --- |
| Mẫu số hiệu lực | **112** mục |
| PASS-code | **112/112** |
| PASS live | **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 59 |
| Vòng review | **59/100** — vòng 59 là vòng review tiếp theo sau vòng 58, đang thực hiện, hướng tới 100 vòng review thật, tính cả vòng 59 còn 42 vòng nữa, không đếm hình thức |
| Số đếm cây mã tại nền `6babe02c2` | 38 trang (`page.tsx`), 35 tuyến API (`route.ts` dưới `src/app/api`), **476 file** kiểm thử đơn vị tại nền (477 file sau guard vòng 59), 7 tệp kiểm thử đầu-cuối, 170 file tài liệu tại nền (171 file sau tài liệu vòng 59), 165 tệp mã nguồn `.ts`/`.tsx` trong `src`; lệnh đếm ghi tại `docs/round59-s6-workflow.md` |
| Cột `Name` và `nvarchar` | Kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho môi trường production chờ quyết định migration production riêng, không tự làm và không ghi là đã hết mất dấu |
| Trình đọc màn hình thật | BLOCKED trong máy ảo vì không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc màn hình thật nên không ghi thành PASS |
| Tên cơ sở demo | Còn ký tự CJK tại `/co-so` ở dữ liệu tổ chức, chờ tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện |
| RAM gate | Chỉ dựng khi qua cổng bộ nhớ: heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng dưới cổng |
| Web MVC gốc | Chưa xóa, thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền; ghi rõ chưa xóa Web MVC ở vòng 59 |
| Cổng xóa Web MVC | **Chưa mở** |

### Sổ vòng review hướng cổng xóa Web MVC (cập nhật vòng 59)

- Sổ vòng review ghi các vòng đã chạy tới vòng 58 và vòng 59
  là vòng review tiếp theo, tức vòng review **59/100** đang
  thực hiện, hướng tới mục tiêu **100 vòng** review thật, tính
  cả vòng 59 còn 42 vòng nữa. Mỗi vòng chỉ tính khi là lượt
  kiểm tra thật trên toàn bộ web, controller, action, job và
  lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện phải
  sửa và kiểm lại; không đếm hình thức và không cộng dồn số
  slice thành số vòng. Số vòng review thật hiện **chưa đủ 100
  vòng**.
- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục; số mục này tách bạch với số vòng
  59/100.
- Quy trình cổng xóa Web MVC: cổng chưa mở dù ma trận ghi
  112/112 mục, vì hai điều kiện còn lại chưa đủ: số vòng
  review thật chưa đủ **100 vòng** (mới tới vòng 59, tức
  59/100) và parent chưa kiểm chứng xong để phê duyệt xóa.
  Chưa xóa Web MVC ở vòng 59. Không slice nào tự xóa Web MVC;
  chỉ xét xóa khi đủ đồng thời ma trận 112/112 mục, đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng. Thứ tự khi cổng mở: parent kiểm chứng và
  phê duyệt trước, rồi mới xóa thư mục Web MVC của cổng này,
  giữ API cùng phụ thuộc dùng chung sao cho API vẫn dựng và
  chạy được, kiểm tra trực tiếp cổng Next.js sau xóa, commit,
  đẩy mã và xóa branch đã hợp nhất. Sau khi xóa, nguồn .NET
  của cổng này chỉ giữ API.
- Residual còn lại giữ nguyên ghi nhận, trọng tâm vòng 59: dấu
  tiếng Việt ở tầng dữ liệu cột `Name` kiểu `varchar` theo
  bảng mã GBK chờ quyết định migration `nvarchar` cho môi
  trường production, không tự làm migration; ký tự CJK tên cơ
  sở demo tại `/co-so` chờ tên bệnh viện thật; kiểm thử trình
  đọc màn hình thật BLOCKED trong máy ảo; phân trang
  `clientPaging` phía trình duyệt ở một số lưới dữ liệu;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 59 chưa
  chạy trong slice tài liệu này. Không dùng số 112/112 để che
  residual và không bịa kết quả chưa kiểm.
- Guard `tests/unit/round59-s6-docs.test.ts` đối chiếu số đếm
  ghi ở mục này và trong `docs/round59-s6-workflow.md` với cây
  mã thật tại nền, khóa mục cuối của ma trận là vòng 59, để số
  đếm của vòng trước không bị đọc thành trạng thái hiện tại.

Điều kiện chạy kiểm tra trực tiếp các vòng sau giữ nguyên giao
thức đã chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
tại và không đệm khoảng trắng vào mã thật.

Quy trình vòng 59 slice 6 đủ sáu bước Planning → Review →
Development → Testing → Review → Publishing, ghi tại
`docs/round59-s6-workflow.md`.

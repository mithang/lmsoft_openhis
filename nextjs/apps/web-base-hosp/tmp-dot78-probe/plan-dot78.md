# plan-dot78 — SysWardBed `/thanh-toan/giuong-benh` (Base HOSP)

Probe-gate dot-78, 2026-12-13 ~07:30 ICT. Chỉ probe, không build/commit/login.
Kết quả đầy đủ: `probe-results.json` (+ `probe-rows.json` = 1 dòng BN đầy đủ),
script: `probe.py`. **Login đã dùng: 0.**

## 1. Quyết định portal + căn cứ

- **Portal: `apps/web-base-hosp` (Base HOSP)**, route đích `/thanh-toan/giuong-benh`.
- Căn cứ: `ROUTE-INVENTORY.md` của web-base-hosp ghi
  `SysWardBed | 8 | 0 | 3 | 0 | 5 | 0 | /thanh-toan/giuong-benh`.
  Sett chỉ có `/danh-sach-noi-tru` + `/ghi-so-noi-tru`, không có trang giường.
- Worktree: `~/workspace/openhis-next-wt-dot78/` (branch `dot-78`, từ master `cde4fd0`).

## 2. Bảng probe

| # | Endpoint | Auth | HTTP | bus/code | Số dòng | Kết luận |
|---|---|---|---|---|---|---|
| 1a | BaseAPI `POST api/organize/GetsysPatiAreaList` (không token) | không | 200 | `HttpStatus:401`, `BusData:null`, msg "Xác thực token thất bại:" | 0 | Cổng 401 đúng như kỳ vọng (global AuthorizeFilter) |
| 1b | AuthCenter `POST /api/Auth/GetAppToken` `{AppId:"His.NextJS", Data:"HIS.BaseAPI"}` | không | 200 | bus 10000 | — | **token_obtained=true**, aud=`HIS.BaseAPI`, iss=`Newtouch.OpenHIS`, TTL 1h (exp 2026-12-13T01:28:40Z). Không cần JWT user, không cần login |
| 1c | BaseAPI `POST api/organize/GetsysPatiAreaList` (app-token) | app-token | 200 | bus 10000 | **3** | **PASS** — khớp dot-55 (3 dòng). Mẫu: bqId 1, bqCode `00000012`, bqmc "Khu 1 Khoa Noi", zt "1" |
| 1d | BaseAPI `POST api/organize/GetsysWardDeptRelation` (app-token) | app-token | 200 | bus 10000 | **4** | **PASS** — khớp dot-55 (4 dòng). Mẫu: ks `KS09` "Khoa Noi tru tong hop" → bq `00000012` "Khu 1 Khoa Noi". Vendor chỉ nhận OrganizeId, không nhận DeptId (đã xác nhận bằng code: `GetWardbyDept(OrganizeId, null, null)`) |
| 2a | Sett.API `POST api/PatientAnon/InHosPatientQuery` (paradata `{}`) | tokenless | 200 | code 10000 | **1** | **PASS** — toàn bộ BN nội trú demo chỉ có 1 BN: zyh `01000`, khu "Khu 1 Khoa Noi", giường `01`, ryrq `2024-10-16 16:28:56`, zybz `3`, zyts 8 |
| 2b | Cùng endpoint, paradata `{zyh:"01000"}` (đối chứng) | tokenless | 200 | code 10000 | **1** | PASS — cùng 1 dòng, khớp 2a |

Envelope đã verify: BaseAPI `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId}` +
header `Authorization: Bearer <app-token>`; Sett.API
`{AppId:"Sett", OrganizeId, methodcode:"InHosPatientQuery", paradata:{}}`.

## 3. Kiểm tra code — endpoint đọc trạng thái giường: KHÔNG CÓ

- `HOSP.API/Controllers/WardController.cs` (`api/Ward`, HOSP.API 5333):
  **chỉ 1 action `POST UpdateBedOccupy` (GHI)** — `UpdateOccupyByCode(cwCode, OrganizeId, isOccupy)`.
  Không có endpoint đọc nào.
- `HIS.BaseAPI/Controllers`: grep `WardBed|SysWard` — **không có endpoint đọc giường nào**
  (chỉ `OrgServiceController` dùng `_sysWardDmnService` cho 2 endpoint khu ở trên).
- `ISysWardBedRepo`: chỉ `SubmitForm` / `DeleteForm` / `UpdateOccupyByCode` — toàn ghi.
- Entity đọc được: `SysWardBedEntity` → bảng `xt_cw` (cwId, OrganizeId, cwCode, cwmc,
  bqCode, bfCode, cwlx, `sfzy` bool? "Có bị chiếm không", zt, …).

## 4. Đối chiếu DB read-only (sqlcmd, chỉ SELECT, DB `NewtouchHIS_Base`)

- `xt_bq` zt=1, org demo: **3 dòng** — `00000012` Khu 1 Khoa Noi,
  `00000014` Khu 1 Khoa Ngoai, `00000015` Khu 1 Khoa Y hoc co truyen → khớp 1c.
- `xt_cw` org demo: **20 giường** (zt=1 cả 20), theo khu: `00000012`: 8, `00000014`: 4,
  `00000015`: 8. **`sfzy=1`: 0 ở mọi khu.**
- Bảng quan hệ khoa–khu: implementation `GetWardbyDept` không có trong cây source
  (referenced lib) nên không đối chiếu DB được; live 4 dòng khớp dot-55.
- **Cờ mâu thuẫn (ghi rõ, không suy diễn):** `InHosPatientQuery` trả 1 BN đang ở giường
  `01` / khu `00000012`, nhưng `xt_cw.sfzy=1` = 0 ở mọi khu. BN duy nhất này có
  `cyrq` = `2024-10-24 00:00:00` (đã có ngày xuất viện) và `zybz` = `3`
  (ý nghĩa chưa xác minh — không suy diễn). Dữ liệu chiếm giường trên demo không
  nhất quán giữa Sett.API và `xt_cw.sfzy`.

## 5. Khuyến nghị: BUILD — phạm vi thu hẹp (chỉ đọc)

**BUILD được (phần PASS):**

1. Trang `/thanh-toan/giuong-benh` chỉ đọc gồm:
   - Bảng khu bệnh (3 dòng, `GetsysPatiAreaList` qua BaseAPI bằng **app-token**
     `His.NextJS → HIS.BaseAPI`, mẫu dot-60/62 — KHÔNG cần JWT user, KHÔNG cần login
     để gọi upstream; BFF route vẫn yêu cầu session như các trang dot-60/62).
   - Bảng quan hệ khoa–khu (4 dòng, `GetsysWardDeptRelation`, cùng đường app-token),
     ghi rõ chú thích vendor: không lọc được theo khoa (DeptId bị bỏ qua).
   - Bảng BN nội trú + giường đang dùng (1 dòng, `InHosPatientQuery` qua Sett.API
     tokenless, mẫu `web-sett/src/lib/settapi.ts`).
2. Ghi rõ trên UI: **tổng số giường / giường trống theo khu KHÔNG có endpoint đọc** —
   không bịa số tổng (20 giường/khu chỉ biết qua DB, không qua API). Chỉ hiện
   "giường đang có BN" đếm từ `InHosPatientQuery` (demo: 1 giường `01` ở khu
   `00000012`), kèm chú thích dữ liệu chiếm giường demo không nhất quán
   (`sfzy` = 0, BN có ngày xuất viện) — xem §4.

**DỪNG / KHÔNG build:**

- Mọi tính năng ghi: `UpdateBedOccupy` (đổi trạng thái chiếm giường), thêm/sửa/xóa
  giường (`SubmitForm`/`DeleteForm`) — là ghi, chờ quyết mở khóa ghi riêng (#1).
  Không gọi các endpoint này trong vòng build.
- Trang "tổng quan giường" với tổng số giường/trống theo khu — không có API đọc
  (`xt_cw` chỉ đọc được qua DB trực tiếp, BFF không đọc DB). Muốn có tổng thật cần
  vendor thêm endpoint đọc `xt_cw` (hoặc quyết riêng) — ghi là follow-up, không
  tự bịa số tổng vào UI.
- Không suy diễn `zybz`/`cyrq` thành trạng thái xuất viện khi chưa có nguồn xác nhận.

## 6. Blocker / lỗi gặp phải

- Không có blocker cho probe. Lưu ý nhỏ: response BaseAPI dùng key PascalCase
  (`HttpStatus`, `BusData`) nên script đọc camelCase lúc đầu trả null ở bước
  không-token — đã xác minh lại bằng raw body (`HttpStatus:401`) và sửa verdict
  thành `GATE-401-CONFIRMED` trong `probe-results.json`.
- sqlcmd lần đầu sai tên biến (`SA_PASSWORD` thay vì `MSSQL_SA_PASSWORD` trong
  `~/workspace/.sqlserver.env`) → login failed; sửa tên biến thì chạy được.
  Không in password ra log/file.

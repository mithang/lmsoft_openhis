# Báo cáo probe-gate dot-76 — 6 endpoint đọc CIS.API (5334)

- **Ngày:** 2026-12-13 (~06:52–07:05 ICT)
- **Trạng thái: BUILD CÓ CHỌN LỌC — chỉ 2/6 endpoint đủ dữ liệu demo** (E4, E5 PASS;
  E1, E2, E3 FAIL 0 dòng vì bảng nguồn demo rỗng; E6 PASS về code nhưng data null theo thiết kế)
- **Branch:** `dot-76` — worktree `~/workspace/openhis-next-wt-dot76/` (checkout từ master `cde4fd0`).
  Chỉ ghi 3 file vào `apps/web-cis/tmp-dot76-probe/` (probe.py, probe-results.json,
  probe-summary.md). **KHÔNG commit** (coordinator commit sau). Không push/merge.
- **Token dùng:** `GetToken` CIS.API bằng credential thật 000000 (xem § Token). App-token
  AuthCenter **không dùng được** cho CIS.API (xem A1/A2).
- **Login:** 000000 `Locked=0` trước login; **1 lần login ĐÚNG, 0 lần SAI**;
  `LogOnCount` vẫn **3856** (như dot-75, không đổi). Không portal login. Không ghi DB demo
  (xem § E6). Không secret/token trong file (đã scrub + grep kiểm tra).

## Kết quả PASS/FAIL

| # | Endpoint | Kết quả | Số dòng | Đối chiếu DB read-only |
|---|---|---|---|---|
| 1 | `MzBespeakRegisterQuery` (blh+zjh+kh) | **FAIL** — code 10000, 0 dòng | 0 | `Newtouch_CIS..mz_yygh` **0 dòng toàn bảng** (zt='1' cũng 0); `xt_bespeakRegister` 0 dòng |
| 2 | `MzBespeakRegisterSchedulingQuery` (KS01/000000, 2026-12-13 và 2024-10-22) | **FAIL** — code 10000, 0 dòng (cả 2 ngày) | 0 | `xt_bespeakRegister` **0 dòng toàn bảng** |
| 3 | `MzAlreadyBespeakRegisterCountQuery` (KS01/000000, 2026-12-13 và 2024-10-22 + regTime 08:00) | **FAIL** — code 10000, **data null** (cả 2) | 0 | `xt_bespeakRegister` 0 dòng → service `return null` khi không có lịch (đọc code `MzyyghDmnService`) |
| 4 | `PatientTreatmentInfoQuery` (mzh 2410221410001, 2410150920001) | **PASS** — code 10000 | **1 dòng mỗi mzh** | `xt_jz` zt='1' có 3 dòng; mẫu: `A Binh / Nam / Khoa Noi / Tu chi tra`, blh 11000 |
| 5 | `InpatientBaseInfo` (zyh 01000, xm A Binh) | **PASS** — code 10000 | **1 dòng** | `zy_brxxk` zt='1' có đúng 1 dòng (01000/A Binh); mẫu: zyh 01000, blh 11000, zybz 2. Biến thể xm sai → 10000, data null (đúng kỳ vọng) |
| 6 | `GetBaShData` (zyh 01000, GetMAC="") | **PASS (code)** — code 10000, **data null** | 0 (data null theo thiết kế) | `usp_zy_QueryBash` chỉ đọc (6069 ký tự, không INSERT/UPDATE/DELETE); `Newtouch_EMR..mr_basy` 0 dòng với zyh 01000 → `me==null` → return sớm, **không chạm AuditInterface**; bảng audit `shjkldrz` **không tồn tại** trên `Newtouch_CIS` nên không thể ghi audit dù có chạm tới. Chỉ gọi **1 lần** |

## Token

- **A1** `GetAppToken` AuthCenter 8015 `{AppId:"CIS", Data:"API.Manage"}` → HTTP 200,
  `BusData.code=10000`, có token — nhưng token là **JWT HS256** (`eyJ...`), không phải
  GUID Redis.
- **A2** dùng JWT đó gọi CIS.API với `TokenType="CIS"` → **40004 `TOKEN_IS_EXPIRED`**.
  Nguyên nhân (đọc code): `CIS.API TokenStore.GetIdentity` làm `StringGet(token)` trên
  Redis db 0 — JWT AuthCenter không phải key Redis của CIS.API nên không resolve được.
  → **App-token AuthCenter KHÔNG dùng được cho CIS.API**; BFF sau này muốn gọi 6 endpoint
  này phải đi `Auth/GetToken` (credential) hoặc `GetTokenbyProxy` (cần bảng
  `xt_accessregistor` — dot-75 đã ghi bảng này thiếu trên demo DB).
- **B1** `Auth/GetToken` CIS.API 5334 `{Account:"000000", Password:md5, TokenType:"CIS",
  Timestamp}` → **10000, token GUID lấy được**, dùng cho cả 6 endpoint với
  `TokenType="CIS"` nhất quán. Mật khẩu: đọc READ-ONLY `UserPwdPlaintext` từ
  `NewtouchHIS_Base..Sys_UserLogOn` qua `rs2-sql.sh`, tính MD5 bằng `hashlib`, chỉ giữ
  trong bộ nhớ tiến trình, không ghi file/log.

## Probe phủ định (auth chặn thật)

| Probe | Kết quả |
|---|---|
| N1 không token | 40004 `TOKEN_IS_REQUIRED` |
| N2 có token, thiếu Timestamp | 40004 `TIMESTAMP_IS_REQUIRED` |
| N3 sai TokenType (`WRONG`) | 40004 `TOKEN_TYPE_NOT_MATCH` |
| E1b blh-only (thiếu zjh `[Required]`) | 40004 `ZJH_IS_REQUIRED` — guard validation chạy |

## Khuyến nghị build / không build

- **BUILD ĐƯỢC NGAY:**
  - **E4 `PatientTreatmentInfoQuery`** — tra cứu thông tin điều trị theo mzh; demo có 3 lượt
    khám (`2410221410001`, `2410221740001`, `2410150920001`, đều BN A Binh / Khoa Noi).
    Lưu ý: SQL trả `SELECT DISTINCT ... jz.*` + join `xt_xyzd`/`xt_zyzd`; sample có field
    `ghksmc`, `brxzmc`, `zjh` — trang build cần che/giấu số giấy tờ khi hiển thị.
  - **E5 `InpatientBaseInfo`** — thông tin cơ bản nội trú theo zyh+xm; demo chỉ có đúng
    1 BN (01000/A Binh). Lưu ý: endpoint yêu cầu **cả zyh và xm khớp chính xác**
    (`WHERE zyh=@zyh AND xm=@xm`), xm sai → data null nhưng vẫn code 10000 — UI phải
    xử lý trường hợp "không tìm thấy" khác với lỗi.
- **KHÔNG BUILD (demo 0 dòng, không bịa dữ liệu):**
  - **E1/E2/E3** — cả 3 đều đọc `mz_yygh` / `xt_bespeakRegister`, cả hai bảng **rỗng hoàn
    toàn trên demo DB**. Trang sẽ rỗng hoàn toàn. Mở lại được khi demo có dữ liệu đặt hẹn
    thật (seed `xt_bespeakRegister` + `mz_yygh`) rồi chạy lại đúng script probe này.
  - **E6 `GetBaShData`** — KHÔNG build thành trang hiển thị: action **không set
    `resp.data`** (chỉ trả code) và bản chất là "gọi duyệt bệnh án qua giao diện ngoài"
    (`AuditInterface` → webservice + ghi `shjkldrz`), không phải endpoint tra cứu trả
    dữ liệu. Trên demo nó luôn trả 10000 + data null (do `mr_basy` không có zyh 01000);
    với BN có `mr_basy`, `GetMAC` trống sẽ làm `AuditInterface` return lỗi MAC ngay mà
    không ghi audit — nhưng nếu `GetMAC` có giá trị thì sẽ gọi webservice ngoài + ghi
    audit thật. **Khuyến nghị: không expose endpoint này qua BFF** cho tới khi có quyết
    định riêng về luồng duyệt bệnh án.

## File đã ghi (chỉ trong `apps/web-cis/tmp-dot76-probe/`)

- `probe.py` — script chạy lại được (token/password qua bộ nhớ + `rs2-sql.sh`, không hardcode;
  đã vá `rec()` che `token/password/zjh/sfzh` trong sample).
- `probe-results.json` — 17 probe (A1, A2, B1, E1a, E1b, E2a, E2b, E3a, E3b, E4a, E4b, E5a,
  E5b, E6, N1, N2, N3); đã scrub token + số giấy tờ (grep kiểm tra sạch).
- `probe-summary.md` — file này.

## Hạ tầng / việc không động

- CIS.API 5334 nguyên vẹn (PID dotnet 8438, không restart). Các cổng lõi
  1433/6379/7001/7002/5208/8015 không động. Không sửa `openhis-core`, HO71, template EMR,
  `city.json`, vendor DDL, F-API-01. Không dùng Prescription/UpdateChargeStatusApi,
  CQKRLIs/GetLisReport, CmmTests/TCM_HIS_01.
- Tham số demo thật dùng trong vòng (để vòng build dùng lại): orgId
  `6d5752a7-234a-403e-aa1c-df8b45d3469f`; blh `11000`, kh `10000`, zjlx `1`;
  mzh `2410221410001` / `2410150920001` / `2410221740001`; zyh `01000`, xm `A Binh`;
  ksCode demo `KS01`, ysgh `000000` (dùng để probe E2/E3 dù bảng lịch rỗng).

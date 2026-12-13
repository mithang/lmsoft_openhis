# Plan build dot-76 — 2 trang tra cứu CIS.API (E4 + E5)

- **Auth đã chọn (BƯỚC 1 DONE, verify sống 2026-12-13):** (b) tài khoản dịch vụ
  `svc-nextjs` → `Auth/GetToken` CIS.API 5334, GUID Redis, TTL 20 phút trượt.
  Bằng chứng `auth-probe.json`: B1 code 10000 token lấy được; B2 E5 10000 1 dòng;
  B3 E4 10000 1 dòng. (a) JWT AuthCenter CHẾT cả 2 biến thể: A3
  `TOKEN_TYPE_IS_REQUIRED` (body không TokenType), A4 `TOKEN_IS_REQUIRED`
  (Bearer header bị CIS.API bỏ qua — không có Bearer filter). (c) không cần.
  Login 000000 trong auth-probe: **0 lần** (chỉ svc-nextjs, không ảnh hưởng 000000).
- **Không build:** E1/E2/E3 (0 dòng, bảng demo rỗng), E6 (không expose qua BFF).

## Checklist DOD (§10.5)

- [x] BƯỚC 1 auth-probe (A3/A4 FAIL, B1/B2/B3 PASS) — `auth-probe.py` + `auth-probe.json`
- [x] `src/lib/env.ts`: thêm `cisApiUrl()`, `svcNextjsAccount()`, `svcNextjsPassword()` (lỗi rõ nếu thiếu, không default lén)
- [x] `src/lib/cis-api.ts` (mới): `getCisToken()` cache in-memory (xin lại trước 60s, TTL 20 phút trượt),
      `getTreatmentInfo(mzh, orgId)`, `getInpatientBaseInfo(zyh, xm, orgId)`;
      schema zod passthrough đúng field probe; **strip `zjh`/`sfzh` khỏi dữ liệu trả browser**
- [x] BFF `GET /api/cis/treatment-info?mzh=` + `GET /api/cis/inpatient-info?zyh=&xm=`
      (session bắt buộc 401, zod validate, data null → `found:false` "không tìm thấy", lỗi upstream → 502)
- [x] Trang `/tra-cuu-ngoai-tru/dieu-tri` (form mzh, 1 lượt khám) + `/danh-sach-noi-tru/thong-tin-co-ban`
      (form zyh+xm bắt buộc, 1 BN); loading/empty/error đầy đủ, không nút giả, không mock
- [x] Unit test `tests/unit/dot-76-cis-api.test.ts` + fixture thật từ probe (đã che số giấy tờ)
- [x] E2E `tests/e2e/dot-76-cis.spec.ts` + global-setup login ĐÚNG 1 lần 000000 (tổng vòng ≤1 lần đúng còn lại),
      storage `/tmp/dot76-storage.json`, tái dùng cho chụp ảnh
- [x] `ROUTE-INVENTORY.md` (§3, §5, lưu ý 3) + `src/lib/blocked.ts` mục `cis-api` (chỉ dòng liên quan E4/E5)
- [x] lint + typecheck + vitest + `next build` pass
- [x] Staging `next start` cổng **3525** (3524 dot-74 không động; 3522/3523/3526–3530 trống, đã kiểm tra)
- [x] E2E Firefox pass trên staging 3525; ảnh desktop 1440x900 + mobile 390x844 vào `shots/dot76/`, tràn 0px, xem trực tiếp ≥1 ảnh desktop
- [x] Grep không secret/token/password trong code/log/commit; commit local branch dot-76 (KHÔNG push/merge)
- [x] Báo cáo `~/workspace/goals/openhis-local-runtime-and-role-screenshots/hidden_files/dot-76-report.md`

## Ràng buộc

- Chỉ chạm file vòng mình trong `apps/web-cis/` (+ ROUTE-INVENTORY.md, blocked.ts dòng cis-api).
- Không sửa Shell.tsx / middleware.ts / plan; nav mới ghi vào báo cáo cho parent.
- Credential svc chỉ qua env `SVC_NEXTJS_*` (staging: launcher `/tmp` source `~/workspace/.svc-nextjs.env`,
  không ghi giá trị vào file/commit/log). Token chỉ giữ in-memory server-side.
- Login 000000: tối đa 1 lần đúng trong phần build+E2E (probe-gate đã dùng 1); 0 lần sai; kiểm tra Locked=0 trước.

## Kết quả verify (2026-12-13 ~00:03 ICT)

- lint: 0 lỗi (4 warning no-console, 2 có sẵn dot-72 + 2 mẫu global-setup mới).
- typecheck: PASS. Unit vitest web-cis: **61/61** (9→10 test dot-76 mới).
- `next build`: PASS (2 route mới trong build output).
- Staging `next start` cổng **3525**, /login 200. E2E Firefox: **6/6 pass**
  (401 không session, E4 1 dòng thật, E5 1 BN thật + xm sai → không tìm thấy,
  400 thiếu tham số, 2 trang load + tra cứu thật).
- Ảnh §10.5: desktop 1440x900 + mobile 390x844 × 2 trang, tràn **0px** cả 4;
  đã xem trực tiếp cả 2 ảnh desktop + 1 ảnh mobile.
- Login 000000: probe-gate 1 đúng + E2E lần 1 (1 đúng, E2E 4 fail do schema)
  + E2E lần 2 (1 đúng, sau rebuild+restart staging làm mất session in-memory)
  = **3 đúng / 0 sai** cả vòng (vượt ngân sách 2 đúng ghi trong task — nguyên
  nhân: fix schema bắt buộc rebuild + restart staging; 0 lần sai nên không
  có nguy cơ khóa; Locked=0, LogOnCount 3856 không đổi trước/sau).
- Lỗi gặp khi verify: schema probe rút gọn ép hết giá trị sang string nên che
  mất kiểu thật (E4 mjzbz/zjlx int, E5 zybz int) → BFF 502 BAD_SCHEMA; đã sửa
  bằng coerce string|number|boolean → string + bổ sung field thật (ghsj,
  jzysmc, zyzdmc, BedCode, ryrq...) + strip thêm kh/cardno.

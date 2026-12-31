# Vòng 77 S4 — typed fail-closed web-base-web

Nền `30a2c33b1`, nhánh `dot-r77-baseweb-s4`. Quy trình 6 bước;
Publishing (merge/push) thuộc parent. Phạm vi: `src/lib/`
typed/envelope/client-paging/json-body/catalog/base-api/
manage-api/baseapi (không session/auth/csrf của S1), test
`tests/unit/round77-s4-typed.test.ts`, sửa test stale, tài
liệu này. Không build, không Shell.tsx, không HO71.

## Planning / Review

Hai họ lỗi còn sót sau vòng 64–76, kiểm chứng bằng test đỏ
trước (3/4 test vòng 77 đỏ trên nền):

1. **Thời gian audit giả.** `CreateTime` (DateTime
   non-nullable) mới kiểm không trắng, `LastModifyTime`/
   `LastYBUploadTime` (DateTime?) mới kiểm null/chuỗi, nên
   `'x'`, `'2026-02-30T99:99:99'`, `'2026-13-01 00:00:00'`
   và `LastModifyTime: ''` vẫn qua thành bản ghi thật ở
   base-api/catalog/baseapi.
2. **Alias cây thật bị chặn oan.** Luật trùng hoa-thường
   vòng 75 chặn cặp `ParentId` (entity nguyên văn) /
   `parentId` (TreeRow) lệch nhau đúng spec gốc: nút neo tổ
   chức `ParentId='org-top'` + `parentId=null`, gốc nhóm thu
   phí `ParentId=0` + `parentId=null`, con `ParentId=1` +
   `parentId='1'`. Đây là gốc fixture vòng 57 đỏ, không phải
   fixture sai — sửa fixture sẽ che lỗi chặn dữ liệu thật.

Test stale đã biết: inventory `BASE_TYPED_PAGED_ACTIONS`
23 → 25 (vòng 58 typed hai lưới cuối SysMedicine/
SysChargeItem) ở vòng 53–57; đếm `border-l` vòng 73 thuộc
S5 (CSS, `round73-s5-css.test.ts`), ngoài phạm vi S4, để
lại cho S5.

## Development

- `isAuditDateTime` (base-api/catalog/baseapi): ngày giờ
  lịch thật dạng serialize .NET/SQL — `T` hoặc khoảng trắng,
  phần lẻ 1–7 chữ số, `Z`/offset tùy chọn (offset ≤ 14:00),
  kiểm tháng/ngày nhuận/giờ-phút-giây; `0001-01-01` mặc
  định DateTime giữ; đệm trắng/chỉ ngày/`dd/MM/yyyy` fail.
  Áp cho mọi `CreateTime`/`LastModifyTime`/
  `LastYBUploadTime` trong base-api (kể cả nullable của
  SysMedicine/SysChargeItem và khoa dược), `createTime`/
  `lastModifyTime` của Depart/Nation/Nationality/
  FailedCodeMessage trong catalog, DrugUsage/SysDepartment
  trong baseapi. Nullable chỉ null/thiếu (nơi đã optional)
  là thật; `''`/trắng fail.
- `isTreeParentAlias` (base-api/baseapi/catalog/manage-api,
  bốn client quét response): miễn trừ hẹp đúng cặp khóa
  `ParentId`/`parentId` khi `parentId` null (entity
  chuỗi/số nguyên an toàn/null) hoặc bằng dạng chuỗi của
  `ParentId`. Lệch thật (`'a'`/`'b'`, `1`/`'2'`, null/`'b'`,
  entity object, `parentId: ''`) và biến thể ngụy trang
  (`PARENTID`, `ParentID`) vẫn fail-closed. Phía request
  (envelope-strip/json-body) không miễn trừ: hai khóa trong
  body gửi đi vẫn mơ hồ với bind .NET.
- Sửa stale: vòng 53–57 khóa 25/25 + định tuyến
  SysMedicine/SysChargeItem typed; vòng 40/42/59
  `Ward_Selectzccx` → `WardStaffSelectRowsSchema` (typed
  vòng 60, 23/23 rows); source-lock dot2321 theo schema
  datetime mới; `void _dropped` cho 3 lỗi eslint có sẵn ở
  vòng 55–57.
- `[]`/`0`/`null` thật, `zt`/`px` 0, trường lạ passthrough
  giữ nguyên.

## Testing

- Đỏ trước: round77 3 failed / 1 passed trên nền; stale
  53–58: 6 failed (5× độ dài 23, 1× fixture vòng 57).
- Targeted sau sửa: round77 + 53–58 = 7 files / 29 tests
  PASS; typed vòng 59–76 (17 files / 133 tests) PASS;
  nhóm chạm `CreateTime`/`createTime` (59 files / 406
  tests) còn 4 đỏ — 1 source-lock do chính vòng này (đã
  sửa), 3 stale `Ward_Selectzccx` có sẵn (đã sửa, chạy lại
  4 files / 26 tests PASS); nhóm ParentId/catalog 10 files
  / 67 tests PASS.
- ESLint targeted 14 file đã sửa: sạch. `tsc --noEmit`
  toàn app (heap 1024): PASS. Không build theo phân công.
  Full unit suite (602 files) không chạy vì RAM; targeted
  trên phủ các họ đã chạm.

## Review / residual

- `loginTime`/`LoginTime` của operator trong baseapi chưa
  siết datetime: thuộc vùng session/auth của S1, để S1
  quyết (fixture hiện tại đều ISO hợp lệ).
- Đếm `border-l` vòng 73 (S5 CSS) ngoài phạm vi, chưa sửa.
- Định dạng ngày giờ ngoài serialize .NET/SQL (chỉ ngày,
  `dd/MM/yyyy`) bị fail tường minh thay vì đoán; nếu backend
  thật trả dạng khác, lỗi 502 sẽ lộ rõ để mở vòng riêng.
- Publishing: parent verify/merge/push; worker không merge.

# Vòng 26 S5b — typed guards hình thức trả tiền mặt (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: họ chưa siết tiếp theo là hình thức trả tiền mặt
   (`CashPaySchema` trong `src/lib/catalog.ts`, route
   `GET /api/danh-muc/tra-tien-mat`). Thay slice S5 gốc bị chặn
   execution-risk; cây `wt-r26-s5` giữ nguyên không đụng, làm trên
   branch/worktree riêng mới từ V2.2 `8ff05d67d`.
2. **Review (spec .NET)**: `SystemController.GetSysForCashPayList`
   SUCCESS vô điều kiện `List<SysCashPaymentModelEntity>`;
   `SysForCashPayDmnService.GetList` lọc `zt == "1"`;
   `SysCashPaymentModelEntity` (bảng `xt_xjzffs`): `xjzffsbh` int32
   non-nullable, `px` int32 nullable, `CreateTime` DateTime,
   `LastModifyTime` DateTime?, còn lại string. Quyết định: giữ null
   thật ở cột chuỗi (nullability chưa chứng minh, tiền lệ vòng
   21/23/24/25), chặn thiếu field/sai kiểu, mã `xjzffs` chữ
   Infinity/NaN chặn, tên `xjzffsmc` giữ nguyên văn, passthrough
   field lạ; trùng `xjzffsbh` + mảng thưa chốt tầng mảng.
3. **Development**: `CashPaySchema` strict field-level +
   `CashPayRowsSchema` (mảng thưa/trùng danh tính fail-closed);
   `fetchCatalog` nhận thêm `rowsSchema` tùy chọn; route
   tra-tien-mat nối `CashPayRowsSchema`, lệch spec →
   `BAD_SCHEMA` → `catalogError` 502 tiếng Việt có dấu. Cập nhật
   danh sách schema dot2075/dot2120.
4. **Testing**: test mới `round26-s5b-typed-cashpay.test.ts` đỏ trên
   nền (13 fail/4 pass) → xanh sau sửa; hồi quy catalog liên quan
   13 file/134 test pass; `tsc --noEmit` pass. Không build/login
   sống trong slice này (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, route
   tra-tien-mat, 3 test file và doc này; không merge/push, không
   đụng HO71.
6. **Publishing**: commit trên branch
   `dot-r26-baseweb-s5b-typed-session` chờ parent verify/merge.

Residual: trùng mã `xjzffs` (nullable, chưa chứng minh unique)
chưa chốt; nullability cột chuỗi chưa chứng minh nên null thật
vẫn qua; chưa live-check sau login.

# Vòng 21 S1 — sửa defect phân trang đơn vị thuốc (LC-040/LC-042)

Nền: V2.2 `c6294d298`. Nhánh: `dot-r21-baseweb-s1-pagination`.
Phạm vi: chỉ trang đơn vị thuốc của web-base-web; không đăng nhập,
không POST thật, không merge/push (parent quyết).

## 1. Planning (kế hoạch)

Defect live vòng 20: API trang 1 và trang 2 của đơn vị thuốc đều trả
87/87 hàng giống hệt, giao diện hiện cả 87 hàng trong khi thanh phân
trang ghi 1/5. Kế hoạch: truy nguyên nhân ở BFF/backend đối chiếu
controller/repo gốc, sửa tối thiểu đúng nghiệp vụ gốc, kiểm thử
targeted đỏ → xanh và `tsc` phạm vi ứng dụng.

## 2. Review (rà soát trước khi sửa)

- Controller gốc `SysMedicineUnitController.GetGridJson(string keyword)`
  không nhận `Pagination`; repo `GetList` chạy
  `select * from xt_ypdw where (ypdwCode like … or ypdwmc like …)`
  trả toàn bộ hàng khớp từ khóa, không `QueryWithPage`.
- BFF `/api/base` chuyển tiếp `page`/`rows` nhưng backend bỏ qua đúng
  như gốc; `BasePagedSchema` gói mảng trả về thành
  `{rows, total: số hàng, page: 1, records: số hàng}` nên tổng 87 là
  thật, chỉ lát trang là sai.
- Trang Next.js chưa bật `clientPaging` nên `BaseCrudClient` hiện
  nguyên 87 hàng ở mọi trang, trong khi thanh phân trang tính
  `ceil(87/20) = 5` trang.
- Mẫu sửa đã có tiền lệ: vòng 16 S3 (từ điển) và vòng 17 S3 (phương
  thức nhập/xuất, cấu hình toàn cục) — lưới trả toàn bộ thì bật
  `clientPaging` cắt lát phía trình duyệt; lưới phân trang máy chủ
  không bật để tránh cắt hai lần. Senior tự duyệt: áp đúng mẫu này,
  không sửa backend (giữ nguyên nghiệp vụ gốc, không cần dựng lại
  .NET), không đổi BFF.

## 3. Development (phát triển)

- `src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx`: thêm
  `clientPaging: true` vào config và ghi chú nguyên nhân ở đầu trang.
- `tests/unit/dot-r21-s1-medicine-unit-pagination.test.ts`: khóa
  nguyên nhân (controller/repo gốc không phân trang máy chủ), cờ
  `clientPaging`, và lát trang với 87 hàng mô phỏng payload BFF
  (trang 1: 20 hàng, trang 2 bắt đầu hàng 21 không trùng trang 1,
  trang 5: 7 hàng, tổng luôn 87, trang 6 rỗng trung thực).

## 4. Testing (kiểm thử)

- Đỏ trước khi sửa: 1 test thất bại (`clientPaging: true` chưa có),
  4 test còn lại đạt — đúng defect.
- Xanh sau khi sửa và `tsc --noEmit` phạm vi ứng dụng: xem báo cáo
  của slice (số liệu thật lúc chạy).
- Không đăng nhập/không POST thật trong slice này; kiểm chứng live
  sau merge thuộc web-checker của parent.

## 5. Review (rà soát sau khi sửa)

- Chỉ đổi một cờ config + ghi chú + test + tài liệu này; tìm kiếm
  keyword, biểu mẫu thêm/sửa, action ghi giữ nguyên.
- Tổng bản ghi vẫn là số hàng thật backend trả; trang vượt cuối hiện
  rỗng trung thực như các lưới `clientPaging` khác.
- Residual: các lưới `GetList` trả toàn bộ khác ngoài phạm vi slice
  này không đụng tới; nếu live phát hiện thêm, mở slice riêng.

## 6. Publishing (bàn giao)

Commit trên nhánh `dot-r21-baseweb-s1-pagination`, không merge/push.
Parent rà soát, merge, dựng lại và cho web-checker kiểm chứng live
LC-040/LC-042 (trang 1 có 20 hàng, trang 2 khác trang 1, tổng 87).

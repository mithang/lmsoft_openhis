# Vòng 26 S2 — Bật clientPaging cho lưới phẳng còn thiếu (web-base-web)

Nền: V2.2 `8ff05d67d`. Nhánh: `dot-r26-baseweb-s2-clientpaging`.
Phạm vi: residual giao diện vòng 25 S2
(`docs/round25-s2-pagination-api.md` mục 3); không đổi hợp đồng
API/backend, không merge/push (parent quyết).

## 1. Planning (kế hoạch)

Mẫu HIS/EMR quản trị danh mục: lưới phẳng 20 dòng/trang, tổng hiển
thị khớp số dòng thật, chuyển trang không trùng/thiếu hàng; lưới cây
giữ toàn bộ cây để không tách con khỏi cha. Kế hoạch: kiểm kê mọi
`listAction` của `BaseCrudClient` trong web-base-web, đối chiếu phân
loại vòng 25 S2 (14 action trả toàn bộ bỏ qua `page`/`rows`, 10
action phân trang máy chủ), bật `clientPaging: true` cho lưới phẳng
trả toàn bộ còn thiếu, khóa bằng test targeted chứng minh cắt trang.

## 2. Review (rà soát trước khi sửa)

Kiểm kê 30 cấu hình lưới: 8 trang đã bật cờ (vòng 16/17/21/22);
9 trang phẳng dùng action trả toàn bộ nhưng chưa bật cờ nên mọi
trang hiện cùng toàn bộ hàng — ứng dụng (`co-so/ung-dung`,
`ung-dung`, `ung-dung/co-so`), phục hồi chức năng
(`phuc-hoi/khoan-thu`, `phuc-hoi/phan-loai-phi`), chức vụ dùng chung
`Duty_GetGridJson` (`du-lieu-co-ban/chuc-vu`), mục từ điển
(`du-lieu-co-ban/ma-loi`, `phuong-thuc-tra-tien-mat`,
`tinh-chat-benh-nhan`). Lưới cây tổ chức/khoa/nhóm thu phí (4 trang)
giữ toàn bộ cây theo quyết định vòng 25; 9 trang phân trang máy chủ
không bật cờ tránh cắt hai lần. Các lưới ngoài `BaseCrudClient`
(`CatalogClient`, `ServerPagedBrowse`, `ChargeFeeBrowse`,
`DiagnoseLookup`) đã cắt lát/phân trang máy chủ đúng và đích bấm
≥44px; thanh phân trang `BaseCrudClient` sẵn nút ≥44px, giao diện
premium ocean không đổi.

## 3. Development (thực hiện)

Chỉ thêm `clientPaging: true` cạnh `listAction`/`idField` ở 9 trang
trên. `BaseCrudClient` đã có sẵn đường cắt lát `pageClientRows`
(20 dòng/trang, tổng = số dòng thật, trang vượt cuối rỗng trung
thực); không sửa component, BFF hay backend.

## 4. Testing (kiểm thử)

`tests/unit/dot-r26-s2-clientpaging.test.ts`: (a) 9 trang có cờ cạnh
đúng `listAction` gốc; (b) guard kiểm kê toàn app — 30 cấu hình,
lưới phẳng trả toàn bộ đều bật cờ (17 trang có cờ), lưới máy chủ
không bật, lưới cây giữ nguyên (chỉ `sys-items` có cờ từ vòng 16),
`listAction` mới chưa phân loại sẽ làm guard đỏ; (c) cắt trang với
tổng 0/1/19/20/21/45/100 hàng qua `normalizeRows` +
`pageClientRows`: hợp các trang bằng toàn bộ danh sách đúng thứ tự,
0 trùng/thiếu, tổng khớp mọi trang, trang vượt cuối rỗng. Chạy
targeted test + `tsc --noEmit` (số liệu thật ở báo cáo slice).
Không đăng nhập/POST thật; kiểm chứng live sau merge thuộc
web-checker của parent.

## 5. Review (rà soát sau sửa) và residual

Diff chỉ gồm 9 cờ cấu hình + test + tài liệu này; không đổi route,
nghiệp vụ ghi, hợp đồng API. Residual còn lại: thanh phân trang của
4 lưới cây chưa khớp lát hiển thị (giữ toàn bộ cây) — quyết định
riêng theo vòng 25 S2, không cắt phẳng trong slice này.

## 6. Publishing (bàn giao)

Commit trên nhánh `dot-r26-baseweb-s2-clientpaging`, không
merge/push. Parent rà soát, merge và cho web-checker kiểm chứng live
các lưới vừa bật cờ (trang 1/2, tổng, 0 trùng/thiếu hàng).

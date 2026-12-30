# Vòng 17 slice S5 — họ F7 phục hồi: phân loại phí và khoản thu

- **Nền:** `38451034c`, branch `dot-r17-baseweb-s5-f7`,
  worktree riêng `~/workspace/wt-r17-s5-f7`.
- **Phạm vi duy nhất:** họ F7 (LC-100 đến LC-112, đợt L7) trong
  `docs/livecheck112-plan.md`, gồm
  `src/app/phuc-hoi/phan-loai-phi/page.tsx`,
  `src/app/phuc-hoi/khoan-thu/page.tsx`, test mới
  `tests/unit/dot-r17-s5-f7.test.ts`, một assert khóa cấu hình
  F7 trong `tests/unit/dot1613-baseweb-dept-rehab.test.ts` và
  tài liệu này. Không dựng nặng, không đăng nhập, không hợp
  nhất, không đẩy mã, không đụng HO71, Shell, globals hay họ
  khác.

## 1. Planning (kế hoạch)

Mục tiêu: rà soát sẵn sàng kiểm tra trực tiếp đợt L7 cho họ
F7 — đối chiếu từng trang Next.js với controller, biểu mẫu,
lưới gốc .NET (Base.Web và bản chụp HOSP), entity, repo và
lớp bọc HOSP.API — sửa defect thật trong phạm vi file của họ,
giữ premium ocean xanh biển + trắng và tiếng Việt đủ dấu.

Kết quả đối chiếu:

- Đủ 13 mục LC-100 đến LC-112 ở tầng mã: hai trang Index/Form,
  chín action (`GetRehabChargeClassificationList`,
  `GetFormJson`, `SubmitForm`, `DeleteForm` của phân loại phí;
  `GetsfflBindSelect`, `GetRehabChargeItemList`, `GetFormJson`,
  `SubmitForm`, `DeleteForm` của khoản thu) đều có trong
  allowlist BFF `src/lib/base-actions.ts` (đọc `paged`/`row`/
  `rows`, ghi `ack`) và schema typed cho hai `GetFormJson`
  trong `src/lib/base-api.ts`. Lớp bọc
  `BaseController.RehabProduct.cs` ép `OrganizeId` của phiên,
  gộp bản ghi cũ khi sửa (`Ent(r, old)`) nên trường không có
  trên biểu mẫu (`dw`, `duration`) không bị xóa khi sửa.
- **Defect thật 1 — bản ghi cũ `CollectionMethod = 0` hiện sai
  trên biểu mẫu sửa.** Biểu mẫu gốc Base.Web của khoản thu
  không có trường phương thức tính phí nên bản ghi tạo từ gốc
  mang giá trị mặc định `0`; lưới gốc HOSP hiện `0` là "Thời
  lượng" và trang Next.js cũng gắn nhãn `0` là "Thời lượng"
  trong bảng. Nhưng danh sách chọn trên biểu mẫu chỉ có rỗng,
  `1` (Số lần dịch vụ) và `2` (Thời lượng): mở sửa bản ghi cũ
  thì ô chọn hiện "==Vui lòng chọn==" trong khi giá trị thật
  vẫn là `0`, kiểm tra bắt buộc vẫn qua và bấm Lưu ghi lại
  `0` mà người dùng tưởng chưa chọn — hoặc bị ép đổi sang
  `1`/`2` làm đổi nghĩa dữ liệu cũ. Component dùng chung
  `BaseCrudClient` chỉ giữ lựa chọn hiện tại cho selector mã
  và cây cấp cha, không giữ cho danh sách chọn tĩnh.
- **Defect thật 2 — xóa phân loại phí đang được khoản thu
  tham chiếu không có cảnh báo.** `DeleteForm` gốc và repo
  xóa cứng theo khóa, không kiểm tra khoản thu nào đang gắn
  `sfflCode`; xóa phân loại đang dùng làm khoản thu mất tên
  phân loại (nối bảng cho rỗng) mà giao diện không hề nhắc.
  Trang phân loại phí cũng chưa hướng dẫn ngừng dùng bằng
  cách tắt Trạng thái thay vì xóa.
- Các điểm tưởng là defect nhưng kiểm chứng gốc thì đúng, giữ
  nguyên: nút xóa có mặt vì controller gốc có `DeleteForm`
  và ma trận LC-105/LC-112 tính mục xóa (khác họ F6 vòng 15);
  `CollectionMethod` bắt buộc chọn `1`/`2` đúng biểu mẫu HOSP
  (`EnumCollectionMethod` Service = 1, Time = 2, dot-1613);
  mã khoản thu nhập tay vì tự sinh mã qua
  `Home/GetNewFieldUniqueValue` bị cấm cứng (ghi cơ sở dữ
  liệu Sett); danh sách chọn phân loại gồm cả phân loại đã
  tắt trạng thái đúng repo gốc không lọc `zt`; nhãn "Mã vần"
  thống nhất toàn portal.

## 2. Review (senior tự approve)

Senior tự approve các quyết định sau, ghi tại đây:

1. Thêm lựa chọn `0` — "Thời lượng (mặc định cũ)" — vào cuối
   danh sách chọn phương thức tính phí, sau hai lựa chọn
   chuẩn `1`/`2`, để biểu mẫu sửa hiện đúng giá trị thật của
   bản ghi cũ và lưu giữ nguyên được. Nhãn ghi rõ đây là mặc
   định cũ; tạo mới vẫn hướng dẫn chọn Số lần dịch vụ hoặc
   Thời lượng. Nghĩa của `0` đúng formatter lưới gốc nên kể
   cả khi chọn nhầm cũng không làm sai nghĩa tính phí, chỉ
   không chuẩn hóa. Giải pháp triệt để hơn (component dùng
   chung tự giữ lựa chọn hiện tại cho danh sách chọn tĩnh
   như selector mã) nằm ngoài phạm vi họ, ghi residual cho
   parent/tích hợp.
2. Bổ sung cảnh báo vào dải hướng dẫn trang phân loại phí:
   chỉ xóa phân loại chưa gắn khoản thu nào, phân loại đang
   dùng thì tắt Trạng thái. Không tự thêm kiểm tra tham
   chiếu ở backend vì repo/lớp bọc là file dùng chung ngoài
   phạm vi họ; ghi residual.
3. Bổ sung ghi chú bản ghi cũ vào dải hướng dẫn trang khoản
   thu để người kiểm tra đợt L7 và người dùng hiểu nhãn
   "Thời lượng (mặc định cũ)".
4. Cập nhật đúng một assert khóa chuỗi cấu hình F7 trong
   `dot1613-baseweb-dept-rehab.test.ts` theo lựa chọn mới;
   không sửa phần còn lại của test cũ.

## 3. Development (phát triển)

- `src/app/phuc-hoi/khoan-thu/page.tsx`: thêm lựa chọn
  `{ value: '0', label: 'Thời lượng (mặc định cũ)' }` vào
  danh sách chọn `CollectionMethod`; dải hướng dẫn thêm ghi
  chú bản ghi cũ và hướng chọn khi tạo mới.
- `src/app/phuc-hoi/phan-loai-phi/page.tsx`: dải hướng dẫn
  thêm cảnh báo chỉ xóa phân loại chưa gắn khoản thu, đang
  dùng thì tắt Trạng thái.
- `tests/unit/dot-r17-s5-f7.test.ts`: khóa hai sửa trên và
  chốt sẵn sàng L7 — đủ chín action F7 trong hai trang và
  allowlist BFF, mã/tên/mã vần bắt buộc, phân loại phí bắt
  buộc qua selector gốc, xóa đúng gốc LC-105/LC-112, nội
  dung đủ dấu.
- `tests/unit/dot1613-baseweb-dept-rehab.test.ts`: cập nhật
  một assert chuỗi cấu hình `CollectionMethod` theo lựa
  chọn `0` mới.

## 4. Testing (kiểm thử)

Chạy targeted bằng vitest của ứng dụng trên worktree này
(liên kết `node_modules` từ cây chính chỉ để chạy test,
không đưa vào commit; không dựng Next.js, không đăng nhập):

- Test mới `dot-r17-s5-f7` (6 test) cùng `dot1613`,
  `dot-r15-s4-f6f7`, `dot2378`: **26/26 xanh**.
- Nhóm test chạm hai trang F7 (dot1324, dot1343, dot1355,
  dot1366, dot1391, dot1515, dot1710, dot1717, dot1722,
  dot3367, dot3371, round13-s5): **90/92 xanh**. Hai test
  đỏ `dot1710`/`dot1717` ở trang `ung-dung` ngoài phạm vi
  họ này; đã kiểm chứng đỏ sẵn trên nền `38451034c` khi cất
  diff của slice (stash) và chạy lại, không do diff này.

## 5. Review (rà soát sau kiểm thử)

Diff chỉ gồm hai trang F7, một test mới, một assert trong
test cũ và tài liệu này. Không tự nâng PASS trực tiếp cho
mục nào: đợt L7 vẫn
do người kiểm tra web chạy trực tiếp sau khi parent hợp
nhất, ghi chỉ trên hàng giả đánh dấu rõ rồi khôi phục như
kế hoạch 112 mục, probe không hợp lệ trước khi lưu cho 0
lần ghi. Lưu ý cho đợt L7: khi sửa bản ghi thật có
`CollectionMethod = 0`, ô chọn nay hiện "Thời lượng (mặc
định cũ)"; probe không hợp lệ phải xóa trắng một trường bắt
buộc trước khi bấm Lưu, không lưu nguyên trạng bản ghi thật.

Residual giao parent/tích hợp, không tự sửa ngoài phạm vi:

1. `BaseCrudClient` (dùng chung) chưa giữ lựa chọn hiện tại
   cho danh sách chọn tĩnh như selector mã/cây cấp cha; khi
   component có cơ chế đó, cân nhắc bỏ lựa chọn `0` khỏi
   danh sách tạo mới của khoản thu phục hồi.
2. Backend `RehabChargeClassification_DeleteForm` chưa kiểm
   tra khoản thu đang tham chiếu `sfflCode` trước khi xóa
   cứng; cần slice backend riêng có phạm vi file dùng chung
   được giao nếu muốn chặn ở máy chủ.
3. Backend `SubmitForm` của hai họ F7 chưa tự kiểm tra bắt
   buộc mã/tên/mã vần/phân loại (chỉ biểu mẫu client và
   kiểm tra trùng mã ở repo); gọi thẳng BFF vẫn ghi được
   giá trị rỗng.

## 6. Publishing (phát hành)

Commit local trên branch `dot-r17-baseweb-s5-f7` cho parent
kiểm chứng và hợp nhất cùng các slice vòng 17. Slice không
tự hợp nhất, không đẩy mã, không xóa Web MVC.

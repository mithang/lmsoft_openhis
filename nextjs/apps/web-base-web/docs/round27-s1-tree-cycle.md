# Vòng 27 S1 — backend chặn tự-cha/chu trình cây (ItemsType/Department/ChargeCategory)

Nền `88bd8c97c` trên `V2.2`, branch `dot-r27-baseweb-s1-tree-cycle`,
worktree riêng `~/workspace/wt-r27-s1`. Phạm vi: backend .NET dùng
chung cho `web-base-web`/`web-base-hosp` (Infrastructure +
HOSP.API liên quan) và tài liệu này. Không hợp nhất, không đẩy mã,
không đụng HO71/worktree của slice khác.

## 1. Planning

Vòng 26 chứng minh giao diện/BFF đã chặn tự-cha, nhưng gọi thẳng
API backend vẫn ghi được `ParentId` tự-trỏ trên hàng ZZFAKE
(residual mục 5 của `round26-s1-lc019.md`). Việc vòng này: chốt
kiểm tra phía máy chủ trong `SubmitForm` của ba cây
ItemsType/Department/ChargeCategory:

- Tự-cha bị từ chối bằng lỗi tiếng Việt có dấu.
- Chu trình gián tiếp (cha là con/cháu của bản ghi, hoặc chuỗi cha
  đã chứa vòng lặp) bị từ chối.
- Cha không tồn tại hoặc khác phạm vi (tổ chức) bị từ chối
  fail-closed khi gốc xác định được phạm vi.
- Không phá hành vi gốc hợp lệ: gốc rỗng/`0`, cha thật trong phạm
  vi, sửa giữ nguyên cha hợp lệ vẫn qua.

Quy trình: Planning → Review → Development → Testing → Review →
Publishing; kiểm thử đỏ trước khi sửa.

## 2. Review (điều tra trước sửa)

- `ItemsType_SubmitForm` (HOSP.API `BaseController.Sys2.cs`)
  không hề kiểm tra tự-cha: chỉ chuẩn hóa `ParentId` rỗng/`0`
  thành null rồi gọi `ISysItemsRepository.SubmitForm`. Đây là lỗ
  tự-cha vòng 26 đã chứng minh.
- `Department_SubmitForm` (`BaseController.Sys.cs`) và
  `ChargeCategory_SubmitForm` (`BaseController.Settlement.cs`) chỉ
  chặn tự-cha trực tiếp bằng so sánh đúng chuỗi/số với `keyValue`
  ở tầng controller; không chặn chu trình gián tiếp, cha không
  tồn tại, cha khác tổ chức; so sánh chuỗi của Department còn bỏ
  qua khác hoa-thường/khoảng trắng quanh GUID.
- Tầng repository Infrastructure (`SysItemsRepo`,
  `SysDepartmentRepo`, `SysChargeCategoryRepo`,
  `SysChargeCategoryBaseRepo`) không kiểm tra cây nào, nên mọi
  caller bỏ qua controller (API trực tiếp, Web MVC còn lại) đều
  ghi được cây hỏng.
- Phạm vi gốc xác định được: ItemsType là cây toàn cục
  (`Sys_Items`, không `OrganizeId`); Department chọn cha trong
  cùng `OrganizeId` (`Department_GetTreeSelectJson` theo tổ chức
  phiên); ChargeCategory chọn cha trong cùng `OrganizeId`
  (`orgScope="*"` là bảng dùng chung `xt_sfdl_base`, còn lại
  `xt_sfdl` theo tổ chức). Gốc cây: `ParentId` null/rỗng/`0`
  (ItemsType chuẩn hóa ở controller; ChargeCategory `int?` 0/rỗng
  là gốc theo `parent-tree.ts`).
- Quyết định tự duyệt (senior): đặt kiểm tra dùng chung
  `TreeParentGuard` ở Infrastructure và gọi từ `SubmitForm` của
  bốn repository trên — mọi caller đều được chốt, controller giữ
  nguyên kiểm tra tự-cha cũ (thông báo gốc) như lớp ngoài.
  Chỉ cha trực tiếp phải tồn tại + đúng phạm vi; tổ tiên phía
  trên vẫn được đi theo để phát hiện chu trình kể cả khi khác
  phạm vi, nhưng tổ tiên đã bị xóa (chuỗi mồ côi có từ trước,
  không phải do lần ghi này tạo) không chặn sửa bản ghi — tránh
  phá dữ liệu cũ hợp lệ theo gốc. Cha đã vô hiệu (`zt="0"`) vẫn
  được chấp nhận nếu tồn tại đúng phạm vi, vì cây chọn chỉ hiện
  bản ghi hiệu lực nhưng sửa con của cha vô hiệu là hành vi gốc.
  So sánh mã không phân biệt hoa-thường và cắt khoảng trắng
  (GUID). Tạo mới: mã bản ghi do máy chủ sinh (`Create(true)`/
  cột identity) nên tự-cha không thể xảy ra; cha không tồn tại
  vẫn bị chặn. Organize không thuộc phạm vi slice này (đã chặn
  tự-cha ở controller; chu trình gián tiếp của Organize ghi
  residual).

## 3. Development

- Mới `TreeParentGuard.cs` (Infrastructure, cạnh
  `UnicodeColumnRewrite.cs` vòng 20): kiểm tra dùng chung như mục
  2, ném `FailedException` của Lib.Base để API trả envelope FAIL
  với `sub_msg` tiếng Việt có dấu ("Không thể chọn chính bản ghi
  làm cấp cha của …, vui lòng chọn lại.", "Cấp cha đã chọn cho …
  không tồn tại hoặc không thuộc phạm vi hiện tại…", "… tạo
  thành chu trình trong cây…"), trần độ sâu chuỗi tổ tiên 10000.
- Gọi guard đầu `SubmitForm` của `SysItemsRepo` (toàn cục),
  `SysDepartmentRepo` (phạm vi `OrganizeId` của bản ghi),
  `SysChargeCategoryRepo` và `SysChargeCategoryBaseRepo` (phạm vi
  `OrganizeId`, bảng dùng chung `"*"`; `ParentId` 0/null giữ
  nguyên giá trị gốc). Mọi caller — API trực tiếp, BFF, Web MVC
  còn lại (`ItemsTypeController` của Base.Web) — đều bị chốt.
- `CommonLibraryDmnService.SyncCommonSfdl`: ánh xạ `ParentId` của
  bảng dùng chung qua `dlCode` của cha sang bản ghi cùng mã trong
  tổ chức đích; cha chưa đồng bộ thì để gốc null. Trước đây sao
  nguyên `dlId` của `xt_sfdl_base` sang `xt_sfdl` tạo cha treo
  hoặc trỏ nhầm; sửa điểm này để guard không chặn đồng bộ hợp lệ
  từ thư viện chung.

## 4. Testing

- Đỏ trước: thêm 14 kiểm thử `TreeParentGuard` vào
  `Newtouch.HIS.Base.Infrastructure.Tests/Program.cs` (cây giả
  trong bộ nhớ, không kết nối DB) rồi chạy — biên dịch lỗi
  CS0246 `TreeParentNode` chưa tồn tại, đúng trạng thái chưa có
  chốt backend.
- Sau sửa: `dotnet run` dự án kiểm thử (SDK
  `~/workspace/dotnet8/dotnet`, `-m:1`): 26/26 PASS (12 kiểm thử
  vòng 20 cũ + 14 mới: tự-cha, tự-cha khác hoa-thường/khoảng
  trắng, cha là con/cháu, vòng lặp có sẵn, chu trình qua tổ tiên
  khác phạm vi, cha không tồn tại/khác phạm vi, tạo mới cha
  không tồn tại, gốc null/rỗng/`0`, cha thật, giữ nguyên cha hợp
  lệ, tổ tiên mồ côi không chặn sửa), `ALL PASS`, mã thoát 0.
- Dựng `Newtouch.HIS.Base.HOSP.API.csproj`: 0 lỗi, 19 cảnh báo
  cũ (MSB3277 xung đột phiên bản DLL vendor, không phát sinh
  mới từ slice này).
- Chưa thăm dò trực tiếp trên API đang chạy trong slice này
  (không triển khai lại backend từ worktree slice); web-checker
  chạy sau khi parent hợp nhất và dựng/triển khai lại HOSP.API:
  trên hàng ZZFAKE, gọi thẳng API đặt `ParentId` tự-trỏ cho cả
  ba cây phải nhận FAIL với thông báo có dấu và dữ liệu không
  đổi; đặt cha là cấp dưới phải FAIL chu trình; cha thật và gốc
  rỗng vẫn lưu thành công.

## 5. Review (sau sửa)

- Đối chiếu phạm vi: chỉ Infrastructure (guard + 4 repository +
  đồng bộ thư viện chung), kiểm thử offline và tài liệu này;
  không sửa giao diện/BFF/`Shell.tsx`, không đổi hợp đồng API
  ngoài việc từ chối ghi cây hỏng bằng envelope FAIL sẵn có.
- Residual nêu rõ: (1) hai lần sửa đồng thời chéo nhau
  (A→B và B→A cùng lúc) vẫn có thể lọt vì kiểm tra và ghi không
  nằm trong một giao dịch khóa — gốc cũng không có giao dịch ở
  các `SubmitForm` này, cần quyết định riêng nếu muốn khóa;
  (2) Organize mới chỉ chặn tự-cha ở controller, chu trình gián
  tiếp/cha khác phạm vi của Organize chưa chốt; (3) các cây
  khác ngoài ba cây được giao (ví dụ
  SysAgriInsuranceChargeCategory, SysMedicalRecordChargeCategory)
  chưa áp guard; (4) bằng chứng trực tiếp trên API đang chạy còn
  nợ web-checker như mục 4.

## 6. Publishing

Chỉ commit trên branch `dot-r27-baseweb-s1-tree-cycle`, không
hợp nhất, không đẩy mã. Parent kiểm chứng, hợp nhất, dựng/triển
khai lại HOSP.API qua cổng bộ nhớ và giao web-checker thăm dò
mục 4.

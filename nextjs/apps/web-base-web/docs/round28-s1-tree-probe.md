# Vòng 28 S1 — triển khai lại HOSP.API và thăm dò trực tiếp TreeParentGuard

Nền `900269683` trên `V2.2`, branch `dot-r28-baseweb-s1-tree-probe`,
worktree riêng `~/workspace/wt-r28-s1`. Phạm vi: triển khai lại
HOSP.API (5333) từ mã nền đã hợp nhất guard vòng 27, thăm dò trực
tiếp ba cây SysItems/SysDepartment/SysChargeCategory bằng hàng
ZZFAKE, và tài liệu này. Không hợp nhất, không đẩy mã, không đụng
HO71/worktree của slice khác.

## 1. Planning

Vòng 27 S1 đã thêm `TreeParentGuard` ở tầng repository nhưng chưa
triển khai lại backend và chưa thăm dò trực tiếp (residual mục 4
của `round27-s1-tree-cycle.md`). Việc vòng này:

- Dựng HOSP.API từ nền `900269683`, sao lưu DLL đang chạy, dừng
  đúng tiến trình 5333 sau khi kiểm tra dòng lệnh và thư mục làm
  việc, thay DLL, khởi động lại và xác nhận cổng mở.
- Thăm dò gọi thẳng API (bỏ qua BFF, nơi đã chốt tự-cha từ vòng
  26) trên hàng ZZFAKE tự tạo: tự-cha và chu trình gián tiếp
  (cha là cấp dưới) phải bị từ chối bằng thông báo tiếng Việt có
  dấu, dữ liệu không đổi; tạo cha/con và sửa giữ cha hợp lệ vẫn
  thành công.
- Dọn sạch hàng ZZFAKE của vòng này về 0, tổng số bản ghi ba
  bảng trước và sau bằng nhau.

Quy trình: Planning → Review → Development → Testing → Review →
Publishing. Đăng nhập an toàn: kiểm tra `Locked=0` trước, đúng
một lần đăng nhập SSO tại `127.0.0.1:5208` với mật khẩu băm MD5
tính lúc chạy (không in giá trị băm), lỗi thì dừng không thử lại.
POST ghi chỉ trên hàng ZZFAKE của vòng này.

## 2. Review (điều tra trước khi triển khai)

- Máy ảo vừa khởi động lại khi mở slice: mọi cổng lõi (1433,
  5208, 5333, 7001, 6379, 8015, 8016, 41142) đều đóng. Khôi phục
  bằng `recovery.sh` có khóa `flock` (idempotent, tôn trọng danh
  sách shed): đủ 8 cổng mở sau khoảng 72 giây.
- DLL Infrastructure đang chạy trong bản chạy `openhis-core`
  chưa chứa `TreeParentGuard` (chuỗi ký tự xuất hiện 0 lần),
  đúng trạng thái nợ triển khai lại của vòng 27.
- `Department_SubmitForm` và `ChargeCategory_SubmitForm` có lớp
  chặn tự-cha đúng chuỗi/số ở controller; `ItemsType_SubmitForm`
  không có. Vì vậy thăm dò tự-cha của Department dùng biến thể
  hoa-thường kèm khoảng trắng quanh GUID (lọt qua so khớp đúng
  chuỗi của controller) để chứng minh chính guard ở repository
  chặn; chu trình gián tiếp của cả ba cây chỉ guard mới chặn
  được. Tự-cha đúng số của ChargeCategory bị lớp controller
  chặn trước, ghi rõ trong bằng chứng, không nhận là guard.
- Ba action không có `DeleteForm` tương ứng trong HOSP.API nên
  dọn dẹp bằng SQL xóa đúng mã ZZFAKE của vòng này (con trước,
  cha sau), như giao thức hàng giả có đánh dấu và đảo ngược
  được đã được phép.
- Trước thăm dò: `Sys_Items` 73, `Sys_Department` 19,
  `xt_sfdl` 58, `xt_sfdl_base` 0 bản ghi; ZZFAKE sẵn có:
  Items 0, Department 1 (khoa gốc demo có từ trước, không phải
  của vòng này, giữ nguyên), ChargeCategory 0. Tài khoản demo
  `Locked=0`.

## 3. Development (triển khai lại)

- Dựng `Newtouch.HIS.Base.HOSP.API.csproj` Release bằng SDK
  `~/workspace/dotnet8/dotnet`, `-m:1`, dưới khóa dựng chung:
  0 lỗi, 36 cảnh báo cũ MSB3277. Chỉ hai DLL khác bản đang
  chạy: `Newtouch.HIS.Base.HOSP.API.dll` và
  `Newtouch.HIS.Base.Infrastructure.dll`; DLL mới chứa
  `TreeParentGuard`.
- Sao lưu hai DLL cũ kèm băm SHA-256 trước/sau tại
  `~/workspace/openhis-core/dll-backup-hospapi-r28-s1-20261230-130704`
  (ngoài repo). Băm trước: API `eb87eb5b…`, Infrastructure
  `2305e5f1…`; băm mới: API `aa7da79a…`, Infrastructure
  `8652b0a6…`.
- Dừng đúng PID 6215 sau khi kiểm tra `/proc/6215/cmdline` là
  DLL HOSP.API và thư mục làm việc là thư mục HOSP.API của bản
  chạy (không dùng `pkill`), thay hai DLL, khởi động lại bằng
  `run-base-api.sh`: PID mới 12570, cổng 5333 mở, nhật ký ghi
  "Now listening on: http://127.0.0.1:5333". Không sửa mã sản
  phẩm trong slice này; mã guard đã ở nền.

## 4. Testing (thăm dò trực tiếp)

Đăng nhập SSO đúng một lần thành công ("Đăng nhập thành công"),
`Locked` vẫn 0 sau thăm dò. Token dịch vụ xin qua
`Auth/GetToken` có ký; envelope gọi thẳng
`POST /api/Base/<Action>_SubmitForm` có ký identitySig như BFF.
Mã kết quả: 10000 là SUCCESS, 40004 là FAIL (theo
`Envelope/ApiEnvelope.cs`).

Mỗi cây tạo cha A và con B (mã `ZZFAKER28IA/IB`, `ZZFAKER28DA/DB`,
`ZZFAKER28CA/CB`), đều thành công 10000. Kết quả chặn:

- SysItems tự-cha (A đặt cha là A): FAIL 40004 "Không thể chọn
  chính bản ghi làm cấp cha của loại từ điển, vui lòng chọn
  lại."
- SysItems chu trình (A đặt cha là con B): FAIL 40004 "Cấp cha
  đã chọn cho loại từ điển tạo thành chu trình trong cây, vui
  lòng chọn lại."
- SysDepartment tự-cha biến thể hoa/khoảng trắng: FAIL 40004
  "Không thể chọn chính bản ghi làm cấp cha của khoa/phòng,
  vui lòng chọn lại." — thông báo của guard, chứng minh lớp
  repository chặn cả biến thể lọt qua controller.
- SysDepartment chu trình (A đặt cha là con B): FAIL 40004
  "Cấp cha đã chọn cho khoa/phòng tạo thành chu trình trong
  cây, vui lòng chọn lại."
- SysChargeCategory tự-cha đúng số: FAIL 40004 "Chọn nhóm lớn
  cấp trên sai" (lớp controller chặn trước, như đã nêu ở mục
  Review).
- SysChargeCategory chu trình (A đặt cha là con B): FAIL 40004
  "Cấp cha đã chọn cho nhóm thu phí tạo thành chu trình trong
  cây, vui lòng chọn lại." — chỉ guard chặn được trường hợp
  này.

Sửa con B giữ nguyên cha A hợp lệ ở cả ba cây đều thành công
10000. Sau các lần bị chặn, `ParentId` của cha A không đổi
(Items/Department vẫn rỗng, ChargeCategory vẫn 0). Dọn dẹp:
xóa đúng sáu hàng ZZFAKE của vòng này, kiểm tra lại còn 0;
tổng số bản ghi sau bằng trước (73/19/58/0), ZZFAKE sẵn có của
Department vẫn đúng 1 hàng demo cũ.

Lưu ý trung thực về lần chạy thăm dò: kịch bản lần đầu nhận
diện mã thành công chưa gồm 10000 nên in nhãn FAIL cho chín
lần tạo/sửa hợp lệ dù máy chủ trả 10000 SUCCESS và dữ liệu tạo
đúng (các lần chặn và dọn dẹp đều PASS thật). Không chạy lại
kịch bản để tránh đăng nhập lần hai; mã 10000 đối chiếu
`ApiEnvelope.cs` xác nhận SUCCESS, và kịch bản đã sửa nhận
diện 10000 cho lần dùng sau.

## 5. Review (sau thăm dò)

- Bằng chứng trực tiếp nợ từ vòng 27 mục 4 đã đóng: guard chặn
  tự-cha và chu trình trên API đang chạy cho cả ba cây, hành
  vi hợp lệ không phá, dữ liệu không đổi sau lần bị chặn.
- Residual giữ nguyên từ vòng 27: hai lần sửa đồng thời chéo
  nhau chưa có giao dịch khóa; Organize mới chặn tự-cha ở
  controller; các cây ngoài ba cây được giao chưa áp guard.
  Thêm residual vận hành: một hàng ZZFAKE khoa gốc demo có từ
  trước vẫn còn trong `Sys_Department` (không thuộc vòng này,
  thuộc kiểm tra không-còn-ZZFAKE trước khi lên production).
- Không sửa mã sản phẩm, giao diện, BFF hay `Shell.tsx` trong
  slice này.

## 6. Publishing

Chỉ commit tài liệu này và kiểm thử guard tài liệu trên branch
`dot-r28-baseweb-s1-tree-probe`, không hợp nhất, không đẩy mã.
HOSP.API đang chạy bản đã triển khai lại (PID 12570) với guard;
bản sao lưu DLL cũ nằm ngoài repo như mục 3 để khôi phục khi
cần. Parent kiểm chứng và quyết định hợp nhất.

# Kiểm kê web-mrqc — vòng review 68/100

- **Nền mã nguồn:** `c98efe757` (đã merge đủ vòng 67: S1–S6 và nghiên cứu
  vòng 67 về kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời),
  nhánh `dot-mrqc-r68-s6`, lát S6 tài liệu/kiểm kê.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-68.md` và guard test mới
  `tests/unit/mrqc-r68-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build, không seed dữ liệu và không kiểm tra live trong lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **68/100** là số **vòng review** (không trùng số vòng với 48
  mục gốc lẫn mẫu số hiệu dụng 47; ba con số 48, 47 và 68 khác khái niệm).
  Ba con số này không liên quan nhau, không được đọc gộp:
  ma trận mục không phải vòng review, và vòng review không phải số mục.
- **Chốt vòng 68: giữ nguyên 47/47 mục hiệu dụng PASS**, không có mục nào
  chuyển trạng thái so với vòng 67. Cả 48 dòng trạng thái (47 PASS + 1
  LOẠI TRỪ) khớp từng mục với `docs/kiem-ke-vong-67.md` tại nền, guard vòng
  68 kiểm chứng điều này bằng cách so sánh từng action giữa hai tài liệu
  (so sánh thật hai tài liệu khác nhau, không so một tài liệu với chính nó).
  Mục 9 DCWriter là LOẠI TRỪ, loại trừ không phải PASS, không tính vào tử
  số lẫn mẫu số hiệu dụng. Lát S6 không tự nâng PASS, không tự tạo bằng
  chứng live; nguồn chốt 47/47 vẫn là chốt parent ở vòng 25 trên bằng
  chứng web-checker vòng 24 cho mục 5 toàn văn hồ sơ, ghi trung thực
  trong tài liệu vòng 25 và giữ nguyên qua các vòng 26–67.
- **Nợ live vòng 44 do build fail, đã sửa ở S7, chờ web-check vòng 68:**
  merge các lát vòng 43 (S2+S3) giữ cả hai lần thêm thuộc tính
  `enterKeyHint` trên ô tìm người dùng khiến `next build` type-check FAIL
  mã TS17001, nên vòng 44 chưa web-check live được trên bản build xanh.
  Lát S7 vòng 44 (`e27f2a1fe`, đã merge từ nền vòng 45) đã bỏ bản
  trùng và thêm guard trùng thuộc tính JSX; bằng chứng tại nền là mức mã
  nguồn, chưa phải live. Tại nền vòng 68 `c98efe757` vẫn chưa có tài liệu
  kết quả web-check vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên khoản nợ này
  chưa được ghi nhận là đã đóng. Web-checker vòng 68 phải xác nhận build
  xanh và hồi quy live màn chọn người dùng cùng các khoản nợ live cũ
  (chi tiết residual 12, 15, 23, 24, 26, 27, 28, 29, 30 và 31); lát S6 vòng 68 không tự nhận khoản nợ này
  đã đóng.
- **Nợ live vòng 45, chờ web-check vòng 68:** các lát vòng 45 đã merge vào
  nền (S1 thu hồi token SSO hủy phiên BFF anh em cùng token trong cổng;
  S2 ChamDiem phím Tìm mobile, fallback tên loại/mẫu tiếng Việt, HangMuc
  khung nút co chống tràn; S3 a11y NoticeTabs/TinNhanClient vùng sống phân
  biệt kết quả, Label-in-Name nút gửi/placeholder, focus tab theo nút đang
  focus; S4 chặn blob Salted__/os_crypt trần trong secret-guard/strip; S5
  nút khóa còn dấu hiệu ở prefers-contrast; S6 kiểm kê vòng 45; nghiên cứu
  vòng 45 về liên thông dữ liệu chuyển tuyến) mới có bằng chứng mức mã
  nguồn và guard unit tại nền, chưa có tài liệu kết quả web-check vòng 45,
  vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền `c98efe757`. Web-checker vòng 68 phải
  hồi quy live các thay đổi trên cùng toàn bộ nợ live cũ (chi tiết
  residual 12, 15, 16, 17, 18, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30 và 31); lát S6 vòng 68 không tự nhận nợ live vòng 45
  đã đóng và không tự
  nâng trạng thái mục nào.
- **Nợ live vòng 46, chờ web-check vòng 68:** các lát vòng 46 đã merge vào
  nền (S1 gắn liên kết token SSO cho phiên adopt khi cookie đã ký; S2
  thông tin cá nhân lỗi bẻ chuỗi liền và mã ngôn ngữ EN viết hoa vẫn hiện
  Tiếng Anh, chọn cơ sở lỗi tải danh sách không nuốt kèm nút tải lại
  44px, liên kết inline sàn ngang 44px; S3 a11y ChamDiem/HangMuc/SysConfig
  vùng sống lỗi tải luôn mounted, nút thử lại chỉ hiện khi có lỗi; S4 chặn
  khóa riêng bech32 trần (nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano
  *_sk/*_xsk) trong secret-guard/strip; S5 nút chính giữ cặp Highlight khi
  hover ở forced-colors; S6 kiểm kê vòng 46; nghiên cứu vòng 46 về hồ sơ
  lọc máu thận nhân tạo chu kỳ) mới có bằng chứng mức mã nguồn và guard
  unit tại nền, chưa có tài liệu kết quả web-check vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67
  trong `docs/` tại nền `c98efe757`. Web-checker vòng 68 phải hồi quy live
  các thay đổi trên cùng toàn bộ nợ live cũ (chi tiết residual 12, 15, 16,
  17, 18, 20, 21, 22, 23 và 24); lát S6 vòng 68 không tự nhận nợ live vòng 46 đã đóng và không tự nâng trạng
  thái mục nào.
- **Nợ kiểm tra live vòng 30 và vòng 31:** web-checker vòng 30 bị kẹt RAM
  nên vòng 30 chưa web-check hồi quy live đầy đủ; lượt web-check vòng 31
  bị reboot cắt 21/46 lượt nên phần bù chưa trọn. Tại nền vòng 68
  `51a830738` vẫn không có tài liệu kết quả bù live vòng 32, vòng 33,
  vòng 34, vòng 35, vòng 36, vòng 37, vòng 38, vòng 39, vòng 40, vòng 41,
  vòng 42, vòng 43, vòng 44, vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50,
  vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`
  (chỉ thêm kiểm kê vòng 57 và nghiên cứu vòng 57), nên lát S6 vòng 68
  **không tự nhận khoản bù đó đã xong** và không tự nâng trạng thái mục
  nào; parent/web-checker vòng 68
  phải xác nhận kết quả bù hoặc chạy bù toàn bộ hồi quy live đã ghi ở
  residual 12 rồi báo riêng kết quả.
- **Route sso-adopt, cookie BFF chết và deep link:** vòng 33 S1 đã nối đối
  chiếu danh tính SSO vào route `GET /api/auth/sso-adopt` (mục 48
  `Login/UALogin`), vòng 34 S1 bổ sung cookie BFF chết còn SSO sống thì
  nhận lại phiên thay vì đá về đăng nhập, vòng 35 S1 bổ sung giữ deep link
  an toàn sau sso-adopt khi cookie BFF chết, vòng 36 S1 bổ sung điều hướng
  client RSC khi cookie BFF chết thì nhận lại phiên SSO giữ deep link,
  vòng 39 S1 bổ sung đăng xuất xóa cả cookie SSO để không tự adopt lại
  trên máy dùng chung, vòng 41 S1 bổ sung đăng xuất hủy token SSO phía máy
  chủ, vòng 42 S1 bổ sung cache JWT người dùng/dịch vụ khóa theo host
  AuthCenter và gỡ cấu hình fail-closed, vòng 43 S1 bổ sung khóa cache
  token Manage/MRQC theo host và tài khoản, fail-closed khi gỡ cấu hình
  môi trường, vòng 44 S1 bổ sung đăng nhập thành công hủy phiên BFF cũ
  trình kèm, vòng 45 S1 bổ sung thu hồi token SSO hủy phiên BFF anh em
  cùng token trong cổng, vòng 46 S1 bổ sung gắn liên kết token SSO cho
  phiên adopt khi cookie đã ký, vòng 47 S1 bổ sung trần 32 phiên liên kết
  mỗi token SSO vượt trần hủy phiên cũ nhất, vòng 48 S1 bổ sung trần
  10.000 token bảng liên kết SSO, vượt trần hủy phiên bị loại thay vì mất
  liên kết lặng lẽ, vòng 49 S1 bổ sung đăng xuất hủy mọi phiên cùng người
  trong cổng này, không chỉ phiên gắn token bị thu hồi, vòng 50 S1 bổ sung
  đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi Redis, theo
  danh tính đã chứng minh lúc validate, vòng 52 S1 bổ sung khóa client
  Redis SSO theo cấu hình hiện tại (đổi cấu hình thì ngắt client cũ, thiếu
  cấu hình Redis thì fail-closed thay vì đọc/ghi trên Redis cũ), vòng 54 S1 đã nối wrapper token vòng 53 vào caller baseapi/sso-admin/users (token JWT user/dịch vụ bị từ chối xác thực thì hủy cache, xin lại đúng 1 lần và thử lại đúng 1 lần, lỗi khác giữ nguyên), vòng 55 S1 bổ sung khóa client BaseAPI theo `BASE_API_URL` hiện tại (đổi host thì tạo client mới, thiếu cấu hình thì fail-closed thay vì gọi host cũ kèm JWT/CheckPwd), vòng 56 S1 bổ sung guard operator/tổ chức phiên và tổ chức đích trước khi ghi vai trò người dùng, vòng 60 S1 chỉ sửa assertion cũ và thêm test hành vi vai trò/menu session-refresh ở mức test, không đổi route, vòng 61 S1 bổ sung menu lùi organizeId khi thiếu topOrganizeId, cả hai thiếu/trắng thì 401 fail-closed, vòng 62 S1 bổ sung qc routes và chọn cơ sở chuẩn hóa tổ chức phiên như menu vòng 61, bỏ fallback demo, cả hai thiếu thì 401 fail-closed, vòng 64 S1 bổ sung envelope dịch vụ thiếu tổ chức fail-closed tại lib trừ chọn cơ sở theo userId, vòng 65 S1 bổ sung `getMenuListbyAppId` fail-closed tổ chức/danh tính tại lib, vòng 66 S1 bổ sung enrich `BuildLoginStatusOpr` đối chiếu tổ chức phiên fail-closed (tập mã tổ chức của operator enrich phải giao với tập mã tổ chức của phiên, lệch hẳn hoặc thiếu cả hai thì trả null để caller fail-closed), vòng 67 S1 bổ sung enrich `BuildLoginStatusOpr` lệch cơ sở anh em khi phiên có organizeId cụ thể thì fail-closed. Lát S6 không chạm route và
  không đổi trạng thái mục 48; bằng chứng tại nền là test mức mã nguồn của
  S1 vòng 33–36, vòng 39, vòng 41, vòng 42, vòng 43, vòng 44, vòng 45,
  vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 52, vòng 54, vòng 55, vòng 56, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 và vòng 67, chưa phải hồi quy live. Vòng 68 phải hồi quy live điều hướng client RSC khi cookie BFF chết, đăng nhập
  một lần/đổi người dùng SSO, cùng người sau khi đã chuyển cơ sở, cookie
  BFF chết còn SSO sống kèm deep link an toàn (đích nội bộ hợp lệ được
  giữ, đích ngoài/mở chuyển hướng bị chặn), ca SSO lỗi, đăng xuất xong
  không tự adopt lại, token SSO đã hủy không dùng lại được, cache token
  không lẫn giữa các host/tài khoản, đăng nhập thành công hủy phiên BFF
  cũ trình kèm, thu hồi token SSO hủy phiên BFF anh em cùng token trong
  cổng, gắn liên kết token SSO cho phiên adopt khi cookie đã ký, trần 32
  phiên liên kết mỗi token SSO, trần 10.000 token bảng liên kết SSO,
  đăng xuất hủy mọi phiên cùng người trong cổng này, đăng xuất quét phiên
  cùng người cả khi token SSO đã mất khỏi Redis, khóa client Redis SSO
  theo cấu hình hiện tại và fail-closed khi thiếu cấu hình Redis,
  wrapper token vòng 53 đã nối caller baseapi/sso-admin/users ở S1 vòng 54 tự hủy cache xin lại đúng 1 lần khi token bị từ chối xác thực,
  khóa client BaseAPI theo `BASE_API_URL` hiện tại ở S1 vòng 55 (đổi host tạo client mới, thiếu cấu hình fail-closed, không gọi host cũ), guard operator/tổ chức phiên và tổ chức đích trước ghi vai trò ở S1 vòng 56, menu lùi organizeId khi thiếu topOrganizeId và cả hai thiếu/trắng 401 fail-closed ở S1 vòng 61, qc routes và chọn cơ sở chuẩn hóa tổ chức phiên, bỏ fallback demo, cả hai thiếu 401 fail-closed ở S1 vòng 62, envelope dịch vụ thiếu tổ chức fail-closed ở S1 vòng 64, menu theo ứng dụng `getMenuListbyAppId` fail-closed tổ chức/danh tính ở S1 vòng 65, enrich `BuildLoginStatusOpr` đối chiếu tổ chức phiên fail-closed ở S1 vòng 66 (operator lệch tổ chức phiên hoặc thiếu cả hai mã tổ chức thì fail-closed, không dùng vai trò/khoa của cơ sở khác), enrich lệch cơ sở anh em khi phiên có organizeId cụ thể thì fail-closed ở S1 vòng 67,
  phiên BFF liên cổng chưa hủy chéo và phiên
  không hết hạn sớm trước khi parent chốt bất kỳ
  điều gì thêm về mục 48.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-67.md` (ma trận vòng 67 tại
  nền: 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng
  47, không chuyển trạng thái so với vòng 66, nợ live vòng 44 build fail
  đã sửa ở S7, nợ live vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50,
  vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64 và vòng 66 chờ web-check vòng 68, nợ live vòng 30 kẹt RAM và vòng 31 reboot
  cắt 21/46 lượt chưa có tài liệu kết quả bù, route sso-adopt/cookie BFF
  chết/deep link, phiên BFF liên cổng và khóa client BaseAPI vòng 55 còn nợ hồi quy live,
  web-checker vòng 58 BLOCKED-RAM 0/46, web-checker vòng 59 chờ RAM bị
  đóng trước khi trả nợ nên menu sau S1 vòng 57 chưa xác nhận, chưa có
  tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền),
  `docs/kiem-ke-vong-22.md` (quy trình seed ZZFAKE/restore/zero-ZZFAKE đầy
  đủ) và `docs/round67-research.md` (kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ
  và cuối đời: nhận diện nhu cầu và mục tiêu chăm sóc, nguyện vọng và người
  đại diện, kiểm soát triệu chứng và thuốc dự phòng, kế hoạch những ngày
  cuối, bàn giao về nhà và hỗ trợ gia đình sau tử vong).
- **Nợ live vòng 47, chờ web-check vòng 68:** các lát vòng 47 đã merge vào
  nền `c98efe757` (S1 trần 32 phiên liên kết mỗi token SSO, vượt trần hủy
  phiên liên kết cũ nhất; S2 fallback tên/mã rỗng có dấu, đích chạm 44px,
  khung co ngang component UI; S3 a11y PatientSearch/SsoAdminGrids/
  ToanVanHoSo/BllxTree vùng sống status luôn mounted, trong sr-only; S4
  chặn khóa khôi phục BitLocker/1Password trần trong secret-guard/strip;
  S5 nút chính bị khóa về ButtonFace/GrayText ở forced-colors; S6 kiểm kê
  vòng 47; nghiên cứu vòng 47 về hồ sơ điều trị ung thư và hóa trị toàn
  thân) mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng
  61 vẫn chưa có tài liệu kết quả web-check vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
  `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 47 đã đóng. Kèm theo là tồn đọng
  phiên BFF liên cổng: trần và thu hồi liên kết token SSO mới áp trong cổng
  web-mrqc này; phiên BFF ở cổng khác dùng cùng token SSO chưa bị hủy chéo
  khi thu hồi token hay đăng xuất tại cổng này, còn nợ thiết kế và hồi quy
  liên cổng, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 48, chờ web-check vòng 68:** các lát vòng 48 đã merge vào
  nền `c98efe757` (S1 trần 10.000 token bảng liên kết SSO, vượt trần hủy
  phiên bị loại thay vì mất liên kết lặng lẽ; S2 fallback ô bảng rỗng có
  dấu, enterKeyHint ô lưu, co ngang mobile; S3 a11y UserDetail khối lỗi tự
  vẽ luôn mounted và focus tiêu đề hồ sơ, ManageBrowse Label-in-Name
  placeholder/nút gửi và phân trang status, TinNhan focus ô nhập trực tiếp
  khi không bác sĩ chọn được; S4 chặn số thẻ thanh toán (PAN) trần trong
  secret-guard/strip; S5 ô kiểm khóa còn dấu hiệu ở prefers-contrast; S6
  kiểm kê vòng 48; nghiên cứu vòng 48 về hồ sơ tim mạch can thiệp) mới có
  bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa
  có tài liệu kết quả web-check vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68
  không tự nhận nợ live vòng 48 đã đóng (chi tiết residual 20). Kèm theo là
  tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý
  (chi tiết residual 19).
- **Nợ live vòng 49, chờ web-check vòng 68:** các lát vòng 49 đã merge vào
  nền `c98efe757` (S1 đăng xuất hủy mọi phiên cùng người trong cổng này,
  không chỉ phiên gắn token bị thu hồi; S2 enterKeyHint đăng nhập, tên cơ sở
  rỗng một dòng, nhãn 44px, co ngang Shell/DRG; S3 a11y LoginForm khối lỗi
  tự vẽ luôn mounted và Label-in-Name khi bận, LogoutButton Label-in-Name
  khi bận, Shell ghi chú menu cố định vùng status luôn mounted; S4 chặn
  IBAN trần trong secret-guard/strip; S5 viền hover forced-colors thấy được
  trên nền Highlight; S6 kiểm kê vòng 49; nghiên cứu vòng 49 về hồ sơ ngoại
  trú và phòng khám) mới có bằng chứng mức mã nguồn và guard unit tại nền.
  Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
  `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 49 đã đóng (chi
  tiết residual 21). Kèm theo là tồn đọng phiên BFF liên cổng chưa hủy chéo,
  không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 50, chờ web-check vòng 68:** các lát vòng 50 đã merge vào
  nền `c98efe757` (S1 đăng xuất quét phiên cùng người cả khi token SSO đã
  mất khỏi Redis, theo danh tính đã chứng minh lúc validate; S2 ô rỗng có
  chữ cho trình đọc ở bảng hồ sơ/nhân viên/người dùng/thuốc, fallback tiếng
  Việt đơn xin và chọn cơ sở, enterKeyHint tin nhắn, liên kết tài khoản
  44px; S3 a11y HangMucTypes vùng sống luôn mounted, focus thử lại không
  rơi body; S4 chặn URI otpauth-migration cùng PresharedKey/psk trần trong
  secret-guard/strip; S5 thẻ lọc phía máy khách không in thành khung rỗng
  (globals.css); S6 kiểm kê vòng 50; nghiên cứu vòng 50 về hồ sơ xạ trị ung
  thư) mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng
  61 vẫn chưa có tài liệu kết quả web-check vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát
  S6 vòng 68 không tự nhận nợ live vòng 50 đã đóng (chi tiết residual 22).
  Kèm theo là tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã
  xử lý (chi tiết residual 19).
- **Nợ live vòng 51, chờ web-check vòng 68:** các lát vòng 51 đã merge vào
  nền `c98efe757` (S1 token MRQC.API hết hạn phía máy chủ thì hủy cache,
  xin lại và thử lại đúng 1 lần; S2 ManageBrowse ô ngày bỏ enterKeyHint
  search, tiêu đề chi tiết rỗng fallback, DrgGroupForm nhãn/ô số rỗng
  fallback và ô số hồ sơ tắt tự sửa; S3 a11y Label-in-Name khi bận và
  focus không rơi body ở ChamDiem/HangMuc/SysConfig; S4 chặn verifier mật
  khẩu SCRAM/SQL Server/ASP.NET cùng storedKey/serverKey trong
  secret-guard/strip; S5 thẻ tìm kiếm BllxTree không in thành khung rỗng
  (globals.css); S6 kiểm kê vòng 51; nghiên cứu vòng 51 về hồ sơ phục hồi
  chức năng) mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền
  vòng 67 vẫn chưa có tài liệu kết quả web-check vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên
  lát S6 vòng 68 không tự nhận nợ live vòng 51 đã đóng (chi tiết residual
  23). Kèm theo là tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự
  nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 52, chờ web-check vòng 68:** các lát vòng 52 đã merge vào
  nền `c98efe757` (S1 khóa client Redis SSO theo cấu hình hiện tại, đổi
  cấu hình thì ngắt client cũ, thiếu cấu hình Redis thì fail-closed; S2
  tắt tự viết hoa/sửa chính tả cho 5 ô mã định danh
  ChamDiem/HangMuc/StaffByDuty/SysConfig; S3 a11y badge chưa đọc vùng sống
  luôn mounted, Shell bỏ khai popup menu sai mẫu theo mẫu disclosure
  navigation, BlockedPanel tiêu đề trống fallback; S4 chặn mã QR Wi-Fi
  trần trong secret-guard/strip; S5 nút nhóm menu hiện tại gạch chân
  Highlight ở forced-colors; S6 kiểm kê vòng 52; nghiên cứu vòng 52 về hồ
  sơ chẩn đoán hình ảnh) mới có bằng chứng mức mã nguồn và guard unit tại
  nền. Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
  `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 52 đã đóng (chi
  tiết residual 24). Kèm selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53 mức mã nguồn, chờ web-check vòng 68 (chi tiết residual 25) và tồn đọng phiên BFF liên cổng
  chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 53, chờ web-check vòng 68:** các lát vòng 53 đã merge vào
  nền `c98efe757` (S1 wrapper token JWT user/dịch vụ BaseAPI tự hủy cache và
  xin lại đúng 1 lần khi 401/INVALIDTOKEN, caller baseapi/sso-admin/users
  đã được S1 vòng 54 nối wrapper ở mức mã nguồn, chờ web-check vòng 68; S2
  aria-label fallback tiếng Việt có dấu thay gạch trần ở
  ChamDiem/DonXin/HangMuc; S3 a11y nút Thử lại Label-in-Name khi bận, vùng
  sống PatientSearch luôn mounted, ô Giá trị SysConfig chống tự sửa; S4 chặn
  tên khóa tài nguyên Azure AccountKey/primaryKey trần trong
  secret-guard/strip; S5 neo selector forced-colors nhóm menu theo
  aria-expanded sau khi S3 bỏ aria-haspopup, đóng tồn đọng selector CSS
  aria-haspopup vòng 52 ở mức mã nguồn; S6 kiểm kê vòng 53; nghiên cứu vòng
  53 về hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người) mới có bằng chứng
  mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu
  kết quả web-check vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68 không tự nhận
  nợ live vòng 53 đã đóng (chi tiết residual 26). Kèm tồn đọng phiên BFF
  liên cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 54, chờ web-check vòng 68:** các lát vòng 54 đã merge vào
  nền `c98efe757` (S1 nối wrapper token vòng 53 vào caller
  baseapi/sso-admin/users, token JWT user/dịch vụ bị từ chối xác thực thì
  hủy cache, xin lại đúng 1 lần và thử lại đúng 1 lần; S2 PatientSearch
  aria-label/tiêu đề fallback tiếng Việt có dấu thay gạch trần; S3 a11y giữ
  focus khi thu lại danh sách người dùng; S4 chặn token Fernet trần theo cấu
  trúc thân trong secret-guard/strip; S5 con trỏ progress cho trạng thái
  aria-busy đang xử lý; S6 kiểm kê vòng 54; nghiên cứu vòng 54 về hồ sơ gây
  mê hồi sức chu phẫu) mới có bằng chứng mức mã nguồn và guard unit tại nền.
  Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
  `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 54 đã đóng (chi
  tiết residual 27). Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự
  nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 55, chờ web-check vòng 68:** các lát vòng 55 đã merge vào
  nền `c98efe757` (S1 khóa client BaseAPI theo `BASE_API_URL` hiện tại, đổi
  host tạo client mới, thiếu cấu hình fail-closed thay vì gọi host cũ kèm
  JWT/CheckPwd; S2 PatientSearch dòng chi tiết hồ sơ Khoa/Giường/Bác sĩ/
  Trạng thái bệnh án fallback tiếng Việt có dấu thay gạch trần; S3 a11y
  Label-in-Name nút thử lại ManageBrowse, vùng status StaffByDuty/SysConfig
  thông báo đang tải; S4 chặn token PASETO trần v1-v4 local/public trong
  secret-guard/strip; S5 phản hồi `:active` khi chạm trên máy không hover
  được (globals.css); S6 kiểm kê vòng 55; nghiên cứu vòng 55 về hồ sơ nhi
  khoa) mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng
  61 vẫn chưa có tài liệu kết quả web-check vòng 55 trong `docs/`, nên lát
  S6 vòng 68 không tự nhận nợ live vòng 55 đã đóng (chi tiết residual 28).
  Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý
  (chi tiết residual 19).
- **Nợ live vòng 56, chờ web-check vòng 68:** các lát vòng 56 đã merge vào
  nền `c98efe757` (S1 guard operator/tổ chức phiên và tổ chức đích trước
  khi ghi vai trò người dùng; S2 BllxTree aria-label nameLabel fallback
  tiếng Việt có dấu thay gạch trần; S3 a11y OrgSwitchList thông báo tiến
  trình chuyển cơ sở, giữ trạng thái bận khi thành công, tên gạch trần có
  nhãn thay thế; S4 chặn khóa Fernet trần 32 byte urlsafe-base64 trong
  secret-guard/strip; S5 nút aria-disabled kèm aria-busy giữ con trỏ
  not-allowed thay progress (globals.css); S6 kiểm kê vòng 56; nghiên cứu
  vòng 56 về hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ) mới có bằng chứng
  mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu
  kết quả web-check vòng 56 trong `docs/`, nên lát S6 vòng 68 không tự
  nhận nợ live vòng 56 đã đóng (chi tiết residual 29). Kèm tồn đọng phiên
  BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 57, chờ web-check vòng 68:** các lát vòng 57 đã merge vào
  nền `c98efe757` (S1 đối chiếu danh tính enrich operator
  BuildLoginStatusOpr: hai đường getMenuList và
  resolveOperatorDepartmentCode phải khớp userId với phiên, lệch/thiếu
  thì fail-closed không xin menu theo vai trò người khác và khoa phê
  duyệt trả null để caller chặn ghi; S2 BllxTree hết nhãn trùng mã (mã)
  ở aria mẫu, TinNhan tiêu đề nameLabel fallback tiếng Việt có dấu; S3
  a11y NoticeTabs giữ focus khi chuyển tab, badge thông báo lỗi tải và
  không chen tiếng lan tái đầu; S4 chặn mnemonic BIP39 trần 12–24 từ
  checksum hợp lệ trong secret-guard/strip; S5 nhãn ô kiểm không
  cursor-pointer có viền :active khi chạm (globals.css); S6 kiểm kê vòng
  57; nghiên cứu vòng 57 về kiểm soát chất lượng hồ sơ kiểm thảo tử vong)
  mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68
  vẫn chưa có tài liệu kết quả web-check vòng 57 trong `docs/`, nên lát
  S6 vòng 68 không tự nhận nợ live vòng 57 đã đóng (chi tiết residual
  30). Riêng S1 enrich identity chờ xác nhận live vòng 68: đăng nhập
  trực tiếp vẫn xin được menu đúng vai trò của chính mình, phê duyệt đơn
  xin (đường dot1402) lấy đúng khoa người phê duyệt hoặc chặn rõ trước
  mọi ghi khi thiếu khoa, không dùng khoa/vai trò của operator người
  khác. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã
  xử lý (chi tiết residual 19).
- **Nợ live vòng 58, chờ web-check vòng 68:** các lát vòng 58 đã merge vào
  nền `c98efe757` (S1 fixture dot1402 theo withSessionRefresh, token EMR
  chốt sub_code và hủy token mới hỏng; S2 TinNhanClient và BllxTree chi
  tiết hết fmt trần, fallback tiếng Việt có dấu; S3 a11y
  UserSelectorClient thông báo xác nhận thành công và sao chép lặp; S4
  chặn authority user:password@host thiếu scheme trần trong
  secret-guard/strip; S5 nhãn ô kiểm không cursor-pointer có viền
  hover/focus Highlight ở forced-colors (globals.css); S6 kiểm kê vòng
  58; nghiên cứu vòng 58 về kiểm soát chất lượng hồ sơ phục hồi chức
  năng theo khung ICF, mục tiêu SMART và tái hòa nhập cộng đồng) mới có
  bằng chứng mức mã nguồn và guard unit tại nền. Web-checker vòng 58
  BLOCKED-RAM 0/46, chưa chạy được lượt nào, nên menu sau S1 vòng 57
  chưa xác nhận live (đăng nhập trực tiếp xin menu đúng vai trò của
  chính mình, khoa phê duyệt dot1402 đúng người hoặc chặn ghi khi thiếu
  khoa) và toàn bộ nợ live cũ vẫn còn nguyên; web-checker vòng 59 chờ
  RAM bị đóng trước khi trả nợ, chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền,
  chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền nên lát S6 vòng 68
  không tự nhận nợ live vòng 58 đã đóng và không tự nhận menu đã xác
  nhận (chi tiết residual 31). Kèm tồn đọng phiên BFF liên cổng chưa hủy
  chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 59, chờ web-check vòng 68:** các lát vòng 59 đã merge vào
  nền `c98efe757` (S1 bổ sung mock withSessionRefresh cho 6 fixture cũ,
  chỉ mức test; S2 StaffByDuty và SsoAdminGrids nameLabel fallback tiếng
  Việt có dấu, trim đếm; S3 a11y nút lọc đơn xin có ngữ cảnh và lý do
  khóa nút In hồ sơ; S4 chặn URI otpauth TOTP/HOTP trần trong
  secret-guard/strip, strip giữ issuer/label; S5 viền hover/focus nhãn ô
  kiểm ở prefers-contrast (globals.css); S6 kiểm kê vòng 59; nghiên cứu
  vòng 59 về kiểm soát chất lượng hồ sơ truyền máu chuyên sâu) mới có
  bằng chứng mức mã nguồn và guard unit tại nền. Web-checker vòng 58
  BLOCKED-RAM 0/46 và web-checker vòng 59 chờ RAM bị đóng trước khi trả
  nợ, nên menu sau S1 vòng 57 chưa xác nhận live và toàn bộ nợ live cũ
  vẫn còn nguyên; chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền, tài liệu tại
  nền chưa có bằng chứng vòng 61 nên lát S6 vòng 68 không tự nhận nợ
  live vòng 59 đã đóng, không tự nhận menu đã xác nhận và không tự nhận
  khoản nợ live đã đóng (chi tiết residual 32). Kèm tồn đọng phiên BFF
  liên cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 60, chờ web-check vòng 68:** các lát vòng 60 đã merge vào
  nền `c98efe757` (S1 sửa assertion cũ quét guard prepare dùng chung và
  thêm test hành vi vai trò/menu session-refresh, chỉ mức test, không sửa
  mã sản phẩm; S2 ChamDiem/HangMuc ô bảng hết fmt() trần, fallback tiếng
  Việt có dấu và trim đệm; S3 a11y DonXin thu lại Label-in-Name khi bận
  và lý do khóa phê duyệt, ToanVanHoSo focus không rơi body khi tải lại;
  S4 chặn khóa bí mật Stellar StrKey trần trong secret-guard/strip; S5
  tắt viền hover/focus nhãn ô kiểm khi in (globals.css); S6 kiểm kê vòng
  60; nghiên cứu vòng 60 về kiểm soát chất lượng hồ sơ nội soi tiêu hóa)
  mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68
  vẫn chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát
  S6 vòng 68 không tự nhận nợ live vòng 60 đã đóng. Web-checker vòng 58
  BLOCKED-RAM 0/46, web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ
  và chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền,
  nên menu sau S1 vòng 57 vẫn chưa xác nhận live (đăng nhập trực tiếp xin
  menu đúng vai trò của chính mình, khoa phê duyệt dot1402 đúng người
  hoặc chặn ghi khi thiếu khoa) và toàn bộ nợ live cũ vẫn còn nguyên;
  lát S6 vòng 68 không tự nhận menu đã xác nhận và không tự nhận khoản
  nợ live đã đóng (chi tiết residual 33). Kèm tồn đọng phiên BFF liên
  cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 61, build nền vòng 60 FAIL cú pháp DonXinClient đã sửa ở
  S7 vòng 61, chờ rebuild xác nhận của web-checker vòng 68:** các lát vòng
  61 đã merge vào nền `c98efe757` (S1 menu lùi organizeId khi thiếu
  topOrganizeId, cả hai thiếu/trắng thì 401 fail-closed; S2
  DonXin/PatientSearch cellValueNode qua nameLabel, fallback tiếng Việt có
  dấu; S3 a11y BllxTree một cây render vùng sống luôn mounted, thu lại
  không rơi focus body, đóng chi tiết nút mở đã tháo thì về ô tìm; S4 chặn
  secret tách field/mảng mảnh trong secret-guard/strip; S5 textarea chỉ
  kéo dọc, nút lịch/xóa gốc có con trỏ pointer (globals.css); S6 kiểm kê
  vòng 61; nghiên cứu vòng 61 về kiểm soát chất lượng hồ sơ lọc máu thận
  nhân tạo đào sâu; S7 chuyển comment JSX ra ngoài ngoặc ternary
  DonXinClient, thêm guard cú pháp) mới có bằng chứng mức mã nguồn và
  guard unit tại nền. Build nền vòng 60 FAIL cú pháp DonXinClient, lỗi đã
  được sửa ở S7 vòng 61 và bản sửa đã merge vào nền `c98efe757`, nhưng tại
  nền chưa có bằng chứng rebuild xác nhận trên nền đã merge — rebuild xác
  nhận thuộc web-checker vòng 68, lát S6 vòng 68 không tự nhận khoản nợ
  build này đã đóng. Live vòng 61 ghi PARTIAL 46/46 sau sửa cục bộ: kết
  quả 46/46 đó đạt được sau sửa cục bộ trong lượt live vòng 61, không phải
  bằng chứng rebuild/web-check trên nền `c98efe757` đã merge, và tại nền
  vẫn chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` nên lát S6
  vòng 68 không tự nhận nợ live vòng 61 đã đóng, không tự nhận menu đã xác
  nhận và không tự nhận khoản nợ live đã đóng (chi tiết residual 34).
  Web-checker vòng 68 phải rebuild xác nhận build xanh trên nền đã merge
  rồi hồi quy live toàn bộ 46 lượt cùng các thay đổi vòng 61 và toàn bộ nợ
  live cũ. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận
  đã xử lý (chi tiết residual 19).
- **Nợ live vòng 62, chờ web-check vòng 68:** các lát vòng 62 đã merge vào
  nền `c98efe757` (S1 qc routes và chọn cơ sở chuẩn hóa tổ chức phiên như
  menu vòng 61, bỏ fallback demo, cả hai thiếu thì 401 fail-closed; S2
  ManageBrowse/SysConfig/DRG hết fmt trần, nameLabel trim và fallback
  tiếng Việt có dấu; S3 a11y nút Thử lại ChamDiem/HangMuc/TinNhan
  Label-in-Name khi bận; S4 chặn seed/khóa riêng hex có ngữ cảnh khóa
  trong secret-guard/strip/schema; S5 nút chính nền xanh trực tiếp theo
  Highlight ở forced-colors (globals.css); S6 kiểm kê vòng 62; nghiên cứu
  vòng 62 về kiểm soát chất lượng hồ sơ đột quỵ cấp) mới có bằng chứng mức
  mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu kết
  quả web-check vòng 62 trong `docs/`, nên lát S6 vòng 68 không tự nhận nợ
  live vòng 62 đã đóng, không tự nhận menu đã xác nhận và không tự nhận
  khoản nợ live đã đóng (chi tiết residual 35). Web-checker vòng 68 phải
  hồi quy live toàn bộ 46 lượt cùng các thay đổi vòng 62 và toàn bộ nợ
  live cũ. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận
  đã xử lý (chi tiết residual 19) và tồn đọng console mờ Hồ sơ QC chưa rõ nguồn, chưa xác
  minh live (chi tiết residual 36).
- **Live vòng 63 PARTIAL do build fail type `hexSeedMaterial`, parent đã
  sửa ở `51a830738`, chờ rebuild xác nhận ở web-check vòng 68:** lượt
  live vòng 63 chỉ đạt PARTIAL vì `next build` FAIL lỗi type ở hàm
  `hexSeedMaterial` trong `src/lib/strip-payload.ts` (thu hẹp kiểu mảng
  byte), nên chưa có bằng chứng live trọn vẹn trên bản build xanh của
  các lát vòng 63. Parent đã sửa lỗi type này ở commit `51a830738`
  (`fix(mrqc): hexSeedMaterial type narrowing`, nền của vòng 65); đó là
  bằng chứng mức mã nguồn, chưa phải rebuild xanh và chưa phải live.
  Rebuild xác nhận build xanh cùng hồi quy live toàn bộ thuộc
  web-checker vòng 68; lát S6 vòng 68 không build, không đăng nhập,
  không kiểm tra live nên không tự nhận khoản nợ này đã đóng và không
  đổi trạng thái mục nào trong ma trận vì nó (chi tiết residual 37).
  Kèm tồn đọng console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh live
  (chi tiết residual 36).
- **Nợ live vòng 64, chưa trả, chờ web-check vòng 68:** các lát vòng
  64 đã merge vào nền `c98efe757` (S1 envelope dịch vụ thiếu tổ chức
  fail-closed tại lib, trừ chọn cơ sở theo userId, cập nhật assertion
  demo/mock cũ; S2 BlockedPanel/OrgSwitchList/HangMucTypes hết đệm và
  gạch trần, fallback tiếng Việt có dấu; S3 a11y DrgGroupForm placeholder
  vào tên truy cập, giữ focus khi chạy lại hàng loạt; S4 chặn mnemonic
  Electrum trần trong secret-guard/strip; S5 tắt vệt chạm mặc định ngoài
  mẫu 3 trên điều khiển tương tác (globals.css); S6 kiểm kê vòng 64;
  nghiên cứu vòng 64 về kiểm soát chất lượng hồ sơ quản lý kháng sinh và
  dược lâm sàng) mới có bằng chứng mức mã nguồn và guard unit tại nền.
  Tại nền vòng 68 `c98efe757` chưa có tài liệu kết quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67
  trong `docs/`, nên khoản nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa được ghi nhận là đã trả;
  khoản nợ này chờ web-check vòng 68 cùng toàn bộ nợ live cũ, nhưng
  tài liệu tại nền chưa có bằng chứng kết quả, nên lát S6 vòng 68 không
  tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng, không tự nhận menu đã xác nhận và
  không tự nâng trạng thái mục nào (chi tiết residual 38, residual 39, residual 40 và residual 41). Kèm tồn đọng
  phiên BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết
  residual 19) và console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh live
  (chi tiết residual 36).
- **Nợ live vòng 65, chưa trả, chờ web-check vòng 68:** các lát vòng
  65 đã merge vào nền `c98efe757` (S1 `getMenuListbyAppId` fail-closed tổ
  chức/danh tính tại lib, cập nhật assertion vòng 12; S2
  StaffByDuty/SsoAdminGrids hết gạch trần, tên khoa placeholder không chặn
  mã khoa; S3 a11y ToanVanHoSo vùng sống luôn mounted, nút Thử lại
  Label-in-Name khi bận; S4 chặn mnemonic Polyseed trần trong
  secret-guard/strip; S5 con trỏ pointer cho select và nút tăng/giảm ô số
  (globals.css, residual vòng 61); S6 kiểm kê vòng 65; nghiên cứu vòng 65
  về kiểm soát chất lượng hồ sơ tim mạch can thiệp và đặt stent mạch vành)
  mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68
  `c98efe757` chưa có tài liệu kết quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67 trong
  `docs/`, nên khoản nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa được ghi nhận là đã
  trả; các khoản nợ này chờ web-check vòng 68 cùng toàn bộ nợ live
  cũ, nhưng tài liệu tại nền chưa có bằng chứng kết quả, nên lát S6 vòng
  67 không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng, không tự nhận menu
  đã xác nhận và không tự nâng trạng thái mục nào (chi tiết residual 38,
  residual 39, residual 40 và residual 41). Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã
  xử lý (chi tiết residual 19) và console mờ Hồ sơ QC chưa rõ nguồn, chưa
  xác minh live (chi tiết residual 36).
- **Nợ live vòng 66, chưa trả, chờ web-check vòng 68:** các lát vòng 66 đã
  merge vào nền `c98efe757` (S1 enrich `BuildLoginStatusOpr` đối chiếu tổ
  chức phiên fail-closed, tập mã tổ chức của operator enrich phải giao với
  tập mã tổ chức của phiên, lệch hẳn hoặc thiếu cả hai thì trả null để
  caller fail-closed; S2 Shell và ToanVanHoSo hết gạch trần chân fallback
  qua nameLabel; S3 a11y PatientSearch placeholder vào tên truy cập, vùng
  status đang tải luôn mounted, cứu focus khi tải lại; S4 chặn mnemonic
  Monero legacy trần trong secret-guard/strip; S5 chặn cuộn chuỗi đúng trục
  cho bảy khung cuộn nội dung (globals.css); S6 kiểm kê vòng 66; nghiên cứu
  vòng 66 về kiểm soát chất lượng hồ sơ kiểm soát nhiễm khuẩn và giám sát
  nhiễm khuẩn bệnh viện: định nghĩa ca bệnh có phiên bản, mẫu số ngày thiết
  bị, gói phòng ngừa, vệ sinh tay, cách ly và vi khuẩn đa kháng, nhiễm
  khuẩn vết mổ sau ra viện, cụm ca và dịch) mới có bằng chứng mức mã nguồn
  và guard unit tại nền. Tại nền vòng 68 `c98efe757` chưa có tài liệu kết
  quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên nợ live
  vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả; rebuild xác nhận sửa type
  `hexSeedMaterial` chưa chạy live và console mờ Hồ sơ QC chưa rõ nguồn,
  chưa xác minh live. Lát S6 vòng 68 không tự nhận nợ live vòng 64, vòng 65
  hay vòng 66 đã đóng, không tự nhận build đã xanh, không tự nhận menu đã
  xác nhận và không tự nâng trạng thái mục nào (chi tiết residual 36,
  residual 37, residual 38, residual 39, residual 40 và residual 41). Kèm tồn đọng phiên
  BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý (chi tiết residual 19).
- **Nợ live vòng 67, chưa trả, chờ web-check vòng 68:** các lát vòng 67 đã
  merge vào nền `c98efe757` (S1 enrich `BuildLoginStatusOpr` lệch cơ sở anh
  em khi phiên có organizeId cụ thể thì fail-closed; S2
  ChamDiem/HangMuc/TinNhan hết gạch trần placeholder chặn fallback, fallback
  tiếng Việt có dấu; S3 a11y cứu focus khi tải lại ManageBrowse/DonXin và
  vùng status đang tải DonXin; S4 chặn mnemonic Algorand Algo25 trần
  fail-closed trong secret-guard/strip; S5 hàng bảng bấm được
  `tr.cursor-pointer` không chờ double-tap phóng to, touch-action
  manipulation (globals.css); S6 kiểm kê vòng 67; nghiên cứu vòng 67 về kiểm
  soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời: nhận diện nhu cầu và
  mục tiêu chăm sóc, nguyện vọng và người đại diện, kiểm soát triệu chứng và
  thuốc dự phòng, kế hoạch những ngày cuối, bàn giao về nhà và hỗ trợ gia
  đình sau tử vong) mới có bằng chứng mức mã nguồn và guard unit tại nền.
  Tại nền vòng 68 `c98efe757` chưa có tài liệu kết quả web-check vòng 64,
  vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên nợ live vòng 64, vòng 65,
  vòng 66 và vòng 67 chưa trả; web-check vòng 68 đang chạy song song với lát
  này, tài liệu tại nền chưa có bằng chứng kết quả nên lát S6 vòng 68 không
  tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng, không tự
  nhận build đã xanh, không tự nhận menu đã xác nhận và không tự nâng trạng
  thái mục nào (chi tiết residual 38, residual 39, residual 40 và residual
  41). Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo, không tự nhận đã xử lý
  (chi tiết residual 19) và console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh
  live (chi tiết residual 36).
- **Fixture Slack vòng 39:** fixture URL webhook Slack trong test S4 vòng
  39 đã được đổi (giá trị giả lập, ghép từ biến) để qua push protection
  của GitHub khi đẩy, S4 vòng 40 đã khôi phục fixture placeholder Slack
  vòng 39 bằng chuỗi ghép đồng thời chặn hash mật khẩu định dạng cố định
  trần, S4 vòng 41 chặn dump credential Windows/AD định dạng cố định
  trần, S4 vòng 42 chặn khóa riêng ví tiền mã hóa định dạng cố định trần,
  S4 vòng 43 chặn container khóa riêng không có lớp giáp PEM định dạng
  cố định trần và S4 vòng 44 chặn keystore/vault blob trần
  (PKCS#12/JKS/JCEKS/KeePass/keytab/DPAPI/Bitwarden) S4 vòng 45 chặn blob Salted__/os_crypt trần và S4 vòng 46 chặn khóa
  riêng bech32 trần (nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano *_sk/*_xsk)
  S4 vòng 47 chặn khóa khôi phục BitLocker/1Password trần và S4 vòng 48
  chặn số thẻ thanh toán (PAN) trần, S4 vòng 49 chặn IBAN trần và S4 vòng
  50 chặn URI otpauth-migration cùng PresharedKey/psk trần, S4 vòng 51
  chặn verifier mật khẩu SCRAM/SQL Server/ASP.NET cùng
  storedKey/serverKey S4 vòng 52 chặn mã QR Wi-Fi trần và S4 vòng 53 chặn tên khóa tài nguyên
  Azure AccountKey/primaryKey trần, S4 vòng 54 chặn token Fernet trần theo cấu trúc thân và S4 vòng 55 chặn token PASETO trần v1-v4 local/public S4 vòng 56 chặn khóa Fernet trần 32 byte urlsafe-base64 và S4 vòng 57 chặn mnemonic BIP39 trần 12–24 từ checksum hợp lệ S4 vòng 58 chặn authority user:password@host thiếu scheme trần và S4 vòng 59 chặn URI otpauth TOTP/HOTP trần, strip giữ issuer/label S4 vòng 60 chặn khóa bí mật Stellar StrKey trần và S4 vòng 61 chặn secret tách field/mảng mảnh trong secret-guard/strip và S4 vòng 62 chặn seed/khóa riêng hex có ngữ cảnh khóa trong secret-guard/strip/schema S4 vòng 63 chặn share mnemonic SLIP-0039 trần, S4 vòng 64 chặn mnemonic Electrum trần, S4 vòng 65 chặn mnemonic Polyseed trần S4 vòng 66 chặn mnemonic Monero legacy trần và S4 vòng 67 chặn mnemonic Algorand Algo25 trần fail-closed trong secret-guard/strip;
  đây là dữ liệu kiểm
  thử giả, không phải bí mật thật, không ghi giá trị nào vào tài liệu
  này, và việc đổi fixture không đổi trạng thái mục nào trong ma trận
  (chi tiết residual 14).

## Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái

Không mục nào chuyển trạng thái: **47 PASS**; PARTIAL 0; MISSING 0;
LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến độ **47/47**,
giữ nguyên như vòng 67. Các lát vòng 67 đã merge vào nền (S1 enrich
`BuildLoginStatusOpr` lệch cơ sở anh em khi phiên có organizeId cụ thể thì
fail-closed; S2 ChamDiem/HangMuc/TinNhan hết gạch trần placeholder chặn
fallback; S3 a11y cứu focus khi tải lại ManageBrowse/DonXin và vùng status
đang tải DonXin; S4 chặn mnemonic Algorand Algo25 trần fail-closed trong
secret-guard/strip; S5 hàng bảng bấm được không chờ double-tap phóng to
(globals.css); S6 kiểm kê vòng 67; nghiên cứu vòng 67 về kiểm soát chất
lượng hồ sơ chăm sóc giảm nhẹ và cuối đời) không làm thay đổi trạng thái mục nào trong ma trận; chúng
là cải tiến trong các mục đã PASS và cần hồi quy live — nợ live vòng
44 build fail đã sửa ở S7, nợ live vòng 45, nợ live vòng 46, nợ live
vòng 47, nợ live vòng 48, nợ live vòng 49, nợ live vòng 50, nợ live
vòng 51, nợ live vòng 52, nợ live vòng 53, nợ live vòng 54, nợ live
vòng 55, nợ live vòng 56, nợ live vòng 57, nợ live vòng 58, nợ live
vòng 59, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live
vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 cùng chờ web-check vòng 68
chưa trả, cùng
nợ live vòng 30 kẹt RAM và vòng 31 reboot cắt 21/46 lượt chưa có kết
quả bù ghi tại nền — không phải căn cứ nâng thêm mục.

| Mục | Vòng 67 (tài liệu tại nền) | Vòng 68 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PASS | PASS | Giữ nguyên PASS theo chốt parent vòng 25 trên bằng chứng web-checker vòng 24 (toàn văn ZZFAKE hiện thật máy tính + điện thoại qua EMR.API 5335, BFF 200, quyền xem, ca âm tính, restore/zero-ZZFAKE của lượt chạy). Lát S6 vòng 68 không đăng nhập/seed nên không tự chứng minh lại; giới hạn bằng chứng ZZFAKE ghi ở residual |
| 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) | LOẠI TRỪ | LOẠI TRỪ | Action gốc chết tại gốc, phê duyệt parent từ vòng 19; năng lực DCWriter vẫn BLOCKED ngoài mẫu số, không ghi PASS |
| 29 `SysUser/Index` (`/nguoi-dung`) | PASS | PASS | Không đổi; màn `/nguoi-dung limit=100` vẫn là màn hồi quy live bắt buộc sau fix S4 các vòng trước |
| 32 `SysUser/Selector` (`/nguoi-dung/chon`) | PASS | PASS | Không đổi; PASS live vòng 19, vòng 68 phải hồi quy live máy tính + điện thoại sau sửa build S7 vòng 44 và các lát vòng 46–66, không tự nhận đã kiểm tra trong lát S6 |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 45 `Home/SwithOrg` | PASS | PASS | PASS theo chốt parent vòng 20, giữ nguyên; giới hạn một cơ sở của tài khoản demo ghi ở residual |
| 48 `Login/UALogin` (`GET /api/auth/sso-adopt`) | PASS | PASS | Không đổi trạng thái; route đã nối chốt đối chiếu danh tính SSO ở S1 vòng 33, xử lý cookie BFF chết ở S1 vòng 34, giữ deep link an toàn ở S1 vòng 35, điều hướng client RSC khi cookie BFF chết nhận lại phiên SSO giữ deep link ở S1 vòng 36, đăng xuất xóa cả cookie SSO không tự adopt lại ở S1 vòng 39, đăng xuất hủy token SSO phía máy chủ ở S1 vòng 41, cache JWT khóa theo host AuthCenter ở S1 vòng 42, khóa cache token Manage/MRQC theo host và tài khoản ở S1 vòng 43 đăng nhập thành công hủy phiên BFF cũ trình kèm ở S1 vòng 44 và thu hồi token SSO hủy phiên BFF anh em cùng token trong cổng ở S1 vòng 45 gắn liên kết token SSO cho phiên adopt khi cookie đã ký ở S1 vòng 46 và trần 32 phiên liên kết mỗi token SSO vượt trần hủy phiên cũ nhất ở S1 vòng 47 trần 10.000 token bảng liên kết SSO ở S1 vòng 48 và đăng xuất hủy mọi phiên cùng người trong cổng này ở S1 vòng 49 và đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi Redis theo danh tính đã chứng minh lúc validate ở S1 vòng 50 và khóa client Redis SSO theo cấu hình hiện tại, thiếu cấu hình Redis thì fail-closed ở S1 vòng 52, nối wrapper token vòng 53 vào caller baseapi/sso-admin/users ở S1 vòng 54, khóa client BaseAPI theo `BASE_API_URL` hiện tại ở S1 vòng 55, đã merge vào nền, bằng chứng tại nền là test mức mã nguồn, phải hồi quy live vòng 68 (điều hướng client RSC khi cookie BFF chết, đổi người SSO, cùng người đã chuyển cơ sở, cookie BFF chết còn SSO sống kèm deep link an toàn, SSO lỗi, đăng xuất xong không tự adopt lại, token SSO đã hủy không dùng lại được, cache token không lẫn giữa các host/tài khoản, đăng nhập thành công hủy phiên BFF cũ trình kèm, thu hồi token SSO hủy phiên BFF anh em cùng token trong cổng, gắn liên kết token SSO cho phiên adopt khi cookie đã ký, trần 32 phiên liên kết mỗi token SSO, trần 10.000 token bảng liên kết SSO, đăng xuất hủy mọi phiên cùng người trong cổng này, đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi Redis, khóa client Redis SSO theo cấu hình hiện tại và fail-closed khi thiếu cấu hình Redis, wrapper token đã nối caller tự hủy cache xin lại đúng 1 lần khi token bị từ chối xác thực, khóa client BaseAPI theo `BASE_API_URL` hiện tại đổi host/thiếu cấu hình fail-closed không gọi host cũ, guard operator/tổ chức phiên và tổ chức đích trước ghi vai trò, đối chiếu danh tính enrich operator BuildLoginStatusOpr vòng 57 (menu đúng vai trò chính mình, khoa phê duyệt dot1402 đúng người hoặc chặn ghi khi thiếu khoa), menu lùi organizeId khi thiếu topOrganizeId và cả hai thiếu/trắng 401 fail-closed ở S1 vòng 61, qc routes và chọn cơ sở chuẩn hóa tổ chức phiên, bỏ fallback demo, cả hai thiếu 401 fail-closed ở S1 vòng 62, phiên BFF liên cổng chưa hủy chéo, phiên không hết hạn sớm) |

Mục 9 DCWriter giữ nguyên **LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê
duyệt parent từ vòng 19 (action gốc chết tại gốc, căn cứ
`docs/round18-research.md`, tiền lệ 56 route chết tại gốc của web-base-hosp
được người dùng ký duyệt loại bỏ ngày 25/12/2026), **không ghi PASS**,
không hồi sinh ActiveX/Internet Explorer, không mô phỏng lại giao thức
DCWriter. Loại trừ không phải PASS: mục này không tính vào tử số lẫn mẫu
số hiệu dụng 47. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản bệnh
án thuộc cổng EMR.

## Đếm thật tại nền `c98efe757` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 623 |
| Tài liệu | `ls docs/ \| wc -l` | 135 |

Guard của lát này là tệp unit thứ 624 và tài liệu này là tệp `docs/` thứ 136
sau khi thêm (guard/tài liệu mới làm tăng số đếm sau khi thêm); số tại nền
vẫn ghi như trên để đối chiếu được. So với nền vòng 67 (26 trang, 39 API,
616 unit, 133 tài liệu): số trang và API không đổi, thêm 7 unit và 2 tài
liệu từ các lát vòng 67 (S1 enrich `BuildLoginStatusOpr` lệch cơ sở anh em
khi phiên có organizeId cụ thể thì fail-closed, S2
ChamDiem/HangMuc/TinNhan hết gạch trần placeholder chặn fallback, S3 a11y
cứu focus khi tải lại ManageBrowse/DonXin và vùng status đang tải DonXin,
S4 chặn mnemonic Algorand Algo25 trần fail-closed, S5 hàng bảng bấm được
không chờ double-tap phóng to, S6 kiểm kê vòng 67, nghiên cứu vòng 67 về
kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời).
Đếm mã không phải bằng chứng live,
và không thay cho hồi quy live còn nợ vòng 44 build fail đã sửa ở S7, nợ
live vòng 45, nợ live vòng 46, nợ live vòng 47, nợ live vòng 48, nợ live
vòng 49, nợ live vòng 50, nợ live vòng 51, nợ live vòng 52, nợ live vòng 53, nợ live vòng 54, nợ live vòng 55, nợ live vòng 56, nợ live vòng 57, nợ live vòng 58, nợ live vòng 59, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 chờ web-check vòng 68, vòng 30 kẹt RAM và vòng 31 reboot cắt 21/46 lượt chưa
có kết quả bù ghi tại nền. Tại nền chưa có tài liệu kết quả web-check
vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`; nợ live vòng 64, vòng 65, vòng 66 và
vòng 67 chưa trả, chờ web-check vòng 68, tài liệu tại nền chưa có bằng
chứng kết quả; rebuild xác nhận sửa type `hexSeedMaterial` chưa chạy live
và console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh live.

## Quy trình sáu bước của vòng 68 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 67 tại nền `c98efe757`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 68 và guard, không chạm mã sản phẩm, không đăng
   nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** đối chiếu chỉ đạo giữ nguyên 47/47 với
   tài liệu vòng 67 tại nền (đã là 47/47), kết luận vòng 68 không chuyển
   trạng thái mục nào, cả 48 dòng khớp từng mục vòng 67; ghi rõ nợ live
   vòng 44 build fail đã sửa ở S7, nợ live vòng 45, nợ live vòng 46, nợ
   live vòng 47, nợ live vòng 48, nợ live vòng 49, nợ live vòng 50, nợ live vòng 51, nợ live vòng 52, nợ live vòng 53, nợ live vòng 54, nợ live vòng 55, nợ live vòng 56, nợ live vòng 57, nợ live vòng 58, nợ live vòng 59, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 chờ web-check vòng 68, nợ live vòng 30
   kẹt RAM và vòng 31 reboot cắt 21/46 lượt chưa có tài liệu kết quả bù
   tại nền, route sso-adopt/cookie BFF chết/deep link còn nợ hồi quy live,
   mục 9 giữ LOẠI TRỪ với năng lực DCWriter BLOCKED, screen-reader
   BLOCKED, nhãn menu DB không dấu, fixture Slack vòng 39 đã đổi để qua
   push protection, selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53
   mức mã nguồn chờ web-check vòng 68, wrapper token vòng 53 đã nối caller ở S1 vòng 54, khóa client BaseAPI theo `BASE_API_URL` hiện tại ở S1 vòng 55, guard operator/tổ chức trước ghi vai trò ở S1 vòng 56 chờ web-check vòng 68, web-checker vòng 58 BLOCKED-RAM 0/46, web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ nên menu sau S1 vòng 57 chưa xác nhận, chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền không tự nhận đã đóng, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 chờ web-check vòng 68, build nền vòng 60 FAIL cú pháp DonXinClient đã sửa ở S7 vòng 61 nhưng rebuild xác nhận thuộc web-checker vòng 68 chưa có bằng chứng tại nền, live vòng 61 PARTIAL 46/46 sau sửa cục bộ không tự nhận đã đóng và các residual khác phải ghi đầy đủ, không bịa bằng
   chứng live mới.
3. **Development (thực hiện):** viết tài liệu vòng 68 này với bảng 48 mục
   đầy đủ đánh số tuần tự chép trạng thái từng mục từ vòng 67, số đếm thật
   tại nền kèm lệnh đếm, residual trung thực, và guard test
   `mrqc-r68-s6-docs-guard` khóa tổng 47 PASS + 0 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, mục 9 LOẠI TRỪ không PASS và từng mục
   khớp vòng 67 không ngoại lệ (guard so hai tài liệu khác nhau).
4. **Testing (kiểm thử):** chạy guard vòng 68 kèm guard vòng 67 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local` hay symlink.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (47 PASS +
   0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với
   48 mục gốc và vòng 68/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã
   tại nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng
   sau đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent
   kiểm tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review
   thật, ma trận hiệu dụng đạt 100% và parent xác minh — dù ma trận đã
   47/47, mới ở vòng 68/100 nên chưa tới điều kiện đó.

## Ma trận 48 mục tại vòng 68 (mẫu số hiệu dụng 47, giữ nguyên 47/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho
các mục cũ, live vòng 19 cho 7 mục, chốt parent cho mục 45 với giới hạn
ghi rõ, cho mục 35 ở vòng 21 và cho mục 5 ở vòng 25 trên bằng chứng
web-checker vòng 24); PARTIAL là tương đương một phần, chưa đủ bằng chứng
live cho phần còn lại; MISSING là chưa có tương đương đã xác minh; LOẠI
TRỪ là action gốc chết tại gốc, được parent phê duyệt loại khỏi ma trận
hiệu dụng, không tính PASS và không tính vào mẫu số hiệu dụng. Bảng dưới
đây giữ nguyên từng dòng trạng thái và ghi chú căn cứ của vòng 67 để đối
chiếu được; vòng 68 không thêm bằng chứng live mới trong lát S6, và bằng
chứng live hồi quy còn nợ vòng 44 build fail đã sửa ở S7, nợ live vòng 45,
nợ live vòng 46, nợ live vòng 47, nợ live vòng 48, nợ live vòng 49, nợ live vòng 50, nợ
live vòng 51, nợ live vòng 52, nợ live vòng 53, nợ live vòng 54, nợ live vòng 55, nợ live vòng 56, nợ live vòng 57, nợ live vòng 58, nợ live vòng 59, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 chờ web-check vòng 68, vòng 30 kẹt RAM cùng vòng 31 bị reboot
cắt 21/46 lượt chưa có
kết quả bù ghi tại nền.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PASS | PASS theo chốt parent giao lát vòng 25 (parent xác nhận bằng chứng web-checker vòng 24 theo tiêu chí đã ghi ở `docs/kiem-ke-vong-24.md`; lát S6 vòng 25 không tự tạo bằng chứng live, không đăng nhập/seed). Đây là chuyển trạng thái duy nhất so với tài liệu vòng 24 tại nền (mục 5 PARTIAL → PASS), đưa ma trận hiệu dụng lên **47/47**. Bằng chứng ZZFAKE chỉ chứng minh đường đọc/hiển thị/quyền xem toàn văn qua EMR.API 5335, không chứng minh chất lượng dữ liệu hồ sơ thật của bệnh viện; hồi quy các vòng sau vẫn phải giữ nhãn dữ liệu mẫu ZZFAKE, restore và zero-ZZFAKE của lượt chạy |
| 6 | `MedicalCenter/MessageQuery` | `/tin-nhan`, `/thong-bao` | PASS | Tra cứu tin đã gửi |
| 7 | `MedicalCenter/ScoreFrom` | `/ho-so/cham-diem` | PASS | Biểu mẫu chấm điểm (tên gốc `ScoreFrom` giữ nguyên văn) |
| 8 | `MedicalCenter/QcMessageManage` | `/tin-nhan`, `/thong-bao-chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 9 | `MedicalCenter/MoreHandleDCWriterServicePage` | — | LOẠI TRỪ | **LOẠI TRỪ khỏi ma trận hiệu dụng theo phê duyệt parent** tại vòng 19, căn cứ nghiên cứu vòng 18 (`docs/round18-research.md`): action gốc chỉ là stub trả lỗi tường minh, DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời, tiền lệ 56 route chết tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026. **Không ghi PASS**, không giả vờ có trình soạn thảo; nhu cầu đọc toàn văn thuộc mục 5, soạn thảo văn bản bệnh án thuộc cổng EMR Năng lực DCWriter gốc vẫn **BLOCKED** (DCSoft.Writer/ActiveX/Internet Explorer hết vòng đời) — BLOCKED này là tồn đọng năng lực ngoài mẫu số, không đổi trạng thái LOẠI TRỪ và không tính PASS |
| 10 | `MedicalCenter/GetPatList` | `GET /api/qc/patients`, `GET /api/qc/benh-nhan-trung-tam` | PASS | Danh sách hồ sơ/bệnh nhân trung tâm |
| 11 | `MedicalCenter/GetMedicalCenterDiag` | `GET /api/qc/chan-doan` | PASS | Chẩn đoán theo số nhập viện |
| 12 | `MedicalCenter/GetMedicalCenterBlTree` | `GET /api/qc/cay-benh-an` | PASS | Cây văn bản bệnh án |
| 13 | `MedicalCenter/GetDoctorsAdviceRecord` | `GET /api/qc/y-lenh` | PASS | Y lệnh theo số nhập viện/loại y lệnh |
| 14 | `MedicalCenter/GetInspectionExaminationRecore` | `GET /api/qc/can-lam-sang` | PASS | Cận lâm sàng xét nghiệm/kiểm tra (tên gốc `Recore` giữ nguyên văn) |
| 15 | `MedicalCenter/GetTyzkxm` | `GET /api/qc/cham-diem` (phần hạng mục) | PASS | Hạng mục kiểm soát theo loại bệnh án |
| 16 | `MedicalCenter/SendMsg` | `POST /api/qc/tin-nhan/gui` | PASS | Gửi tin kiểm soát chất lượng; thao tác ghi, kiểm tra live phải có kiểm soát |
| 17 | `MedicalCenter/MessageSendQuery` | `GET /api/qc/thong-bao/da-gui` | PASS | Tin đã gửi theo trạng thái/khoảng ngày |
| 18 | `MedicalCenter/GetDclMsgJson` | `GET /api/qc/thong-bao/cho-xu-ly`, `GET /api/qc/thong-bao/chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 19 | `MedicalCenter/Getybbxbldata` | `GET /api/qc/cham-diem` (phần dữ liệu chấm) | PASS | Dữ liệu chấm điểm theo loại bệnh án/số nhập viện |
| 20 | `MedicalCenter/SaveScoreDate` | `POST /api/qc/cham-diem` | PASS | Lưu điểm; thao tác ghi, kiểm tra live phải có kiểm soát |
| 21 | `SysItem/Index` | `/hang-muc` | PASS | Trang bảo trì hạng mục |
| 22 | `SysItem/Form` | Biểu mẫu trong `/hang-muc` | PASS | Biểu mẫu thêm/sửa hạng mục nằm trong cùng trang, không tách trang riêng như gốc |
| 23 | `SysItem/GetQcBllxMbTree` | `GET /api/qc/cay-loai-mau-benh-an`, `GET /api/qc/cay-loai-mau` | PASS | Cây loại/mẫu bệnh án |
| 24 | `SysItem/GetZkxmList` | `GET /api/qc/hang-muc` | PASS | Danh sách hạng mục theo mẫu |
| 25 | `SysItem/GetItemMXData` | `GET /api/qc/hang-muc` (theo mã) | PASS | Chi tiết hạng mục |
| 26 | `SysItem/SubmitForm` | `POST /api/qc/hang-muc` | PASS | Lưu hạng mục; thao tác ghi |
| 27 | `SysItem/ZkDetailDel` | `DELETE /api/qc/hang-muc` | PASS | Xóa hạng mục; thao tác ghi |
| 28 | `Common/GetStaffListByDutyCode` | `GET /api/qc/nhan-vien` | PASS | Nhân viên theo chức vụ/từ khóa |
| 29 | `SysUser/Index` | `/nguoi-dung` | PASS | Danh sách người dùng thật, chỉ đọc |
| 30 | `SysUser/PersonalInfo` | `/thong-tin-ca-nhan`, `/nguoi-dung/[account]` | PASS | Live vòng 19 PASS: `/thong-tin-ca-nhan` hiện hồ sơ chính tài khoản đăng nhập, vai trò đang giữ, cơ sở và phiên hiện tại bằng dữ liệu thật |
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]`, `GET/POST /api/nguoi-dung/[account]/vai-tro` | PASS | Live vòng 19 PASS phần đọc/hiển thị vai trò; phần ghi đi kèm mục 35 đã đóng cùng mục 35 theo chốt parent vòng 21, giữ nguyên ở vòng 22 |
| 32 | `SysUser/Selector` | `/nguoi-dung/chon` | PASS | Live vòng 19 PASS: `/nguoi-dung/chon` máy tính + điện thoại, cây tổ chức thật, chọn người dùng và nút xác nhận lựa chọn hiện đúng, tràn ngang 0 |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | Cây chọn người dùng qua `POST /api/sso-admin` (`src/lib/user-selector.ts`) | PASS | Live vòng 19 PASS: `GetSysUserSelectorTree` qua BFF trả 200, cây 3 node đúng cấu trúc id/parentId/text/value/code/checkstate |
| 35 | `SysUser/UpdateUserRole` | `POST /api/nguoi-dung/[account]/vai-tro` | PASS | PASS theo chốt parent vòng 21 (vòng 20 S2 tuần tự hóa ghi vai trò, chống thành công giả phía client, guard `mrqc-r20-s2-user-role-write-safety`), giữ nguyên ở vòng 22; hồi quy ghi các vòng sau chỉ trên tài khoản ZZFAKE, không ghi lên tài khoản thật |
| 36 | `ClientsData/GetModuleDataJson` | `GET /api/menu` | PASS | Menu theo ứng dụng/quyền |
| 37 | `ClientsData/GetClientsDataJson` | — (tương đương) | PASS | Gốc trả đối tượng rỗng, không có dữ liệu đồng bộ; không cần route |
| 38 | `ClientsData/GetAsyncClientsDataJson` | `GET /api/qc/clients-data`, nhãn trạng thái trong `/don-xin` | PASS | Live vòng 19 PASS: `GET /api/qc/clients-data` 200, `itemDetails` 72 loại từ điển/388 mục từ máy chủ, nhãn trạng thái thật trên `/don-xin` |
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/`, khối chỉ số kiểm soát chất lượng dữ liệu thật | PASS | Live vòng 19 PASS: khối chỉ số kiểm soát chất lượng dữ liệu thật trên `/` khớp counts hệ thống gốc khi tải, ghi rõ nguồn, không hiện 0 thay lỗi |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PASS | Live vòng 19 PASS: `/chon-co-so` hiện cơ sở hiện tại của tài khoản và ghi trung thực hệ thống chỉ trả một cơ sở nên không có lựa chọn khác để chuyển đổi, không giả nút chuyển |
| 45 | `Home/SwithOrg` | `POST /api/auth/switch-org` | PASS | **PASS theo chốt parent vòng 20, không còn nằm trong 2 PARTIAL còn lại.** Căn cứ ghi trung thực: endpoint BaseAPI `SwithOrg` đã deploy thật vòng 19 S1 (probe không token 401 đúng thiết kế, có trong swagger), trang chọn cơ sở live vòng 19 hiện đúng một cơ sở cho tài khoản demo nên không có cơ sở đích để bấm chuyển/khôi phục và POST chuyển cơ sở chưa được gửi trong lượt live đó; vòng 19 S4 đã sửa tên cơ sở hiện tại. Không tuyên bố đã chứng minh chuyển hai cơ sở thật trên live — giới hạn một cơ sở của tài khoản demo ghi ở residual |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc, phiên có trần tuyệt đối 12 giờ và fail-closed mốc hỏng (vòng 2 S1); kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 68

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 47 | 100% |
| PARTIAL | 0 | 0% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 68/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng
  và 68 là số vòng review hiện tại — ba con số khác nhau, khác khái niệm,
  tách bạch cả ba. Tiến độ vòng 68 giữ nguyên **47/47** mục hiệu
  dụng, khớp từng mục với vòng 67, không mục nào chuyển trạng thái.
- 47/47 không có nghĩa mọi năng lực đã xong: mục 9 DCWriter vẫn LOẠI TRỪ
  với năng lực gốc BLOCKED, screen-reader thật vẫn BLOCKED, nhãn menu DB
  không dấu vẫn còn và sổ thiếu sót nghiên cứu vòng 1–67 chưa có mã đầy đủ
  (xem residual).
- Chưa đạt điều kiện xóa Web MVC (chưa đủ cổng xóa Web MVC): ma trận hiệu
  dụng đã 100% nhưng mới ở vòng 68/100, cần đủ 100 vòng review thật và
  parent xác minh.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được,
  chỉ trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu
  không hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật
  khẩu đã xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không
  ghi giá trị vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)


1. **DCWriter BLOCKED:** mục 9 `MoreHandleDCWriterServicePage` LOẠI TRỪ
   khỏi mẫu số hiệu dụng và không ghi PASS; năng lực soạn thảo
   DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời nên vẫn
   BLOCKED, không hồi sinh ActiveX/Internet Explorer, không mô phỏng giao
   thức DCWriter. Năng lực còn thiếu thật phía sau nó — hiển thị toàn văn
   chỉ đọc đạt chuẩn ký/khóa (phần thuộc mục 5) và soạn thảo web theo
   mục/trường ở cổng EMR — là việc code các vòng sau, không tính vào mẫu
   số 47 của web-mrqc trừ phần toàn văn thuộc mục 5.
2. **Screen-reader BLOCKED:** kiểm tra bằng trình đọc màn hình thật vẫn
   BLOCKED: môi trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng
   chứng mức mã nguồn và guard; không nhận là đã kiểm tra screen-reader
   thật.
3. **Nhãn menu DB gốc không dấu:** Nhãn menu DB không dấu lấy từ cơ sở dữ liệu gốc còn không dấu
   ở phía dữ liệu nguồn, nên menu hiển thị có thể chưa có dấu đầy đủ dù
   giao diện tĩnh đã có dấu. Lát S6 chỉ ghi nhận tồn đọng này, không sửa
   dữ liệu DB và không tự nhận đã khắc phục; cần sửa ở dữ liệu nguồn/seed
   của môi trường đích (kèm kiểm tra mã hóa cột trước production) rồi hồi
   quy live menu sau đăng nhập. Tồn đọng này không đổi trạng thái mục 36
   `ClientsData/GetModuleDataJson` trong ma trận, nhưng là nợ chất lượng
   tiếng Việt phải đóng trước nghiệm thu production.
4. **Giới hạn bằng chứng mục 5 toàn văn hồ sơ:** PASS mục 5 dựa trên chốt
   parent vòng 25 xác nhận bằng chứng web-checker vòng 24 bằng dữ liệu
   ZZFAKE; bằng chứng đó chỉ chứng minh đường đọc/hiển thị/quyền xem,
   không chứng minh chất lượng dữ liệu hồ sơ thật của bệnh viện. Các vòng
   sau vẫn hồi quy toàn văn theo quy trình seed ZZFAKE/restore/zero-ZZFAKE
   ở `docs/kiem-ke-vong-22.md`, gồm ca âm tính khi EMR.API 5335 tắt/lỗi
   phải báo lỗi tiếng Việt rõ ràng, không hiện toàn văn rỗng giả như thành
   công. Seed ZZFAKE là dữ liệu giả lập có đánh dấu rõ, đảo ngược được,
   chỉ dùng trên môi trường demo/staging theo chốt người dùng ngày
   26/12/2026, tuyệt đối không seed ZZFAKE lên production.
5. **Hai màn hồi quy sau fix S4 các vòng trước vẫn phải tái kiểm tra live
   mỗi vòng:** `/nguoi-dung limit=100` và `/nhat-ky` (20 dòng) — hai màn
   từng BFF 502 ở vòng 21 do secret-guard chặn oan GUID/mã định danh lành
   tính, đã sửa ở vòng 22 S4 và siết thêm các vòng sau với guard unit tại
   nền. Báo riêng từng màn; còn 502/sai dữ liệu thì phân biệt thượng nguồn
   tắt/shed với hồi quy mã thật, lát code sửa và kiểm tra lại live, parent
   chốt lại trạng thái mục liên quan nếu chức năng thật bị ảnh hưởng.
6. **Selector (mục 32/34) hồi quy live:** mục 32 `SysUser/Selector` và mục
   34 `GetSysUserSelectorTree` giữ PASS live vòng 19; web-checker vòng 68
   phải hồi quy live màn chọn người dùng `/nguoi-dung/chon` máy tính +
   điện thoại, cây tổ chức thật và nút xác nhận lựa chọn sau các lát UI/a11y
   vòng 25–67 (nợ live vòng 30 kẹt RAM và vòng 31 bị reboot cắt 21/46 lượt
   chưa có kết quả bù ghi tại nền). Lát S6 không tự nhận đã kiểm tra
   live phần này.
7. Mục 35 `UpdateUserRole` đã PASS theo chốt parent vòng 21; các vòng sau
   chỉ hồi quy ghi vai trò có kiểm soát trên tài khoản ZZFAKE, không ghi
   lên tài khoản thật, không mở lại PARTIAL trừ khi parent chốt khác.
8. Mục 45 `SwithOrg` đã PASS theo chốt parent từ vòng 20; giới hạn còn
   lại ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên chưa chứng
   minh chuyển/khôi phục giữa hai cơ sở thật trên live. Nếu sau này có liên
   kết nhân viên ZZFAKE ở cơ sở thứ hai, web-checker nên bổ sung bằng
   chứng chuyển thật ở một vòng sau, nhưng không mở lại PARTIAL trừ khi
   parent chốt khác.
9. Secret phiên cho môi trường staging đã được cấp với độ dài ≥32 ký tự
   (đủ ngưỡng fail-closed) và vòng 26 S1 đã siết entropy thấp; giá trị bí
   mật không ghi vào tài liệu này. Production vẫn phải cấp secret thật
   riêng trước khi triển khai, không dùng chung secret staging.
10. Kiểm tra zero-ZZFAKE trước production là cổng chặn go-live độc lập với
    ma trận 47 mục: còn dòng/tệp ZZFAKE nào (gồm seed toàn văn và cơ sở con
    ZZFAKE137 trên demo) trong môi trường đích thì không go-live, phải
    restore/xóa có ghi vết, kiểm tra lại kết quả 0 và đính kèm bằng chứng
    vào hồ sơ nghiệm thu như quy trình ở `docs/kiem-ke-vong-22.md`. Nói
    ngắn gọn: ZZFAKE phải về zero trước production.
11. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67 (sổ thiếu sót duy nhất,
    hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn,
    phân tầng rủi ro/lấy mẫu, ba cổng kiểm tra đồng thời/trước xuất
    viện/trước thanh toán, vòng đời tiêu chí/kháng nghị kết quả chấm, cải
    tiến hệ thống, chống tái phạm, quản trị truy cập và nhật ký kiểm toán
    hồ sơ, quản trị chỉ số chất lượng cấp khoa và bệnh viện, đào tạo/chứng
    nhận năng lực người kiểm tra, hiệu chuẩn liên người chấm, toàn vẹn định
    danh người bệnh, đối soát liên thông hồ sơ, chất lượng mã hóa ICD-10 và
    sẵn sàng DRG, quản trị trí tuệ nhân tạo hỗ trợ kiểm tra hồ sơ, ký xác
    nhận điện tử/chữ ký số/đồng ký và giá trị pháp lý hồ sơ bệnh án điện
    tử, không giấy/lưu trữ dài hạn/giữ pháp lý và hủy hồ sơ hết thời hạn,
    chất lượng hồ sơ trước gửi giám định BHYT/đối soát/kiểm tra trước gửi,
    rà soát tử vong/biến chứng và vòng học hỏi an toàn người bệnh, quản trị
    khép kín kết quả cận lâm sàng, phân quyền vai trò và xem toàn văn có
    kiểm soát, hiển thị toàn văn chỉ đọc/soạn thảo web thay DCWriter ở cổng
    EMR, bằng chứng nghiệm thu bốn tầng, kiểm thử ghi dữ liệu giả lập, làm
    sạch HTML toàn văn bằng trình phân tích cú pháp theo danh sách cho phép
    thay regex denylist, CSP hai nhịp báo cáo trước/thực thi sau kèm
    `no-store`/`no-referrer`/`nosniff` cho phản hồi toàn văn, chặn tài
    nguyên ngoài trong toàn văn, dấu vết bản in/bản sao toàn văn, quản trị
    dữ liệu mẫu/demo theo nghiên cứu vòng 22, kiểm soát chất lượng tài liệu
    bàn giao/chuyển tiếp chăm sóc theo nghiên cứu vòng 23, quản trị hồ sơ
    khi HIS/EMR ngừng hoạt động/giấy tạm/mã tạm/nhập bù/đối soát theo
    nghiên cứu vòng 24, kiểm soát chất lượng đồng thuận/cam kết can thiệp
    theo nghiên cứu vòng 25, và quyền người bệnh đối với hồ sơ/đính chính/
    niêm phong tranh chấp theo nghiên cứu vòng 26, kiểm toán truy cập hồ sơ
    và phát hiện bất thường theo nghiên cứu vòng 27, sẵn sàng giám định chủ
    động BHYT và giải trình sau thanh toán theo nghiên cứu vòng 28,
    quản trị phiên bản hạng mục/tiêu chí chấm điểm, hiệu lực theo thời gian,
    không sửa hồi tố điểm đã chấm, phê duyệt thay đổi và truy vết theo
    nghiên cứu vòng 29, kiểm soát chất lượng ghi chép sao chép-chuyển tiếp
    và ghi chép nhân bản, truy nguồn đoạn văn, thông tin lỗi thời mang
    sang, phình ghi chép và trách nhiệm người ký theo nghiên cứu vòng 30,
    đóng vòng phản hồi lỗi chất lượng hồ sơ tới khoa/phòng, giao việc sửa,
    xác minh sửa độc lập, leo thang quá hạn và chỉ số tái phạm theo
    nghiên cứu vòng 31, phân đoạn nội dung nhạy cảm trong hồ sơ bệnh án, nhãn bảo
    mật theo tài liệu/đoạn ghi chép, tiết lộ chọn lọc theo mục đích và đồng
    ý, chống lộ qua kênh phụ và MRQC chấm hồ sơ trong vùng che theo
    nghiên cứu vòng 32, bảo toàn tính toàn vẹn hồ sơ dài hạn: băm cố định và
    chuỗi băm, dấu thời gian tin cậy gia hạn được, bằng chứng kiểm chứng dài hạn,
    kho WORM chống ghi đè, di trú định dạng/hệ thống có đối soát băm và
    linh hoạt thuật toán theo nghiên cứu vòng 33, quản trị viết tắt, ký hiệu
    và thuật ngữ hồ sơ bệnh án: danh mục viết tắt cấm tuyệt đối, danh mục
    được phép một viết tắt một nghĩa và mở rộng đầy đủ lần đầu, phím tắt mở
    rộng có quản trị để nội dung lưu luôn là chữ đầy đủ, quét/chấm/phản hồi
    lỗi viết tắt và đo tái phạm theo nghiên cứu vòng 34, kiểm soát chất
    lượng tài liệu quét và đính kèm: trạng thái chờ gán chỉ mục với bốn
    trường bắt buộc, đối chiếu hai định danh trước khi gán, kiểm tra bốn
    mắt theo rủi ro, tiêu chí chất lượng ảnh đạt/không đạt, OCR chỉ là lớp
    tìm kiếm không phải lớp sự thật, tài liệu gán nhầm cách ly và gán lại
    có truy vết không xóa lặng lẽ, chống trùng lặp bằng băm nội dung theo
    nghiên cứu vòng 35, kiểm soát chất lượng đối soát thuốc tại các điểm
    chuyển tiếp chăm sóc: tiền sử dùng thuốc tốt nhất có thể từ ít nhất
    hai nguồn, quyết định cho từng thuốc tại nhập viện/chuyển khoa/ra
    viện, phân loại chênh lệch có chủ đích và không chủ đích, thuốc tạm
    ngừng có điều kiện và thời điểm dùng lại, danh sách thuốc ra viện
    viết cho người bệnh đọc theo nghiên cứu vòng 36, kiểm soát chất
    lượng ghi nhận dị ứng và phản ứng có hại: tác nhân có mã, biểu hiện và
    mức độ nặng, phân biệt dị ứng thật với không dung nạp và tác dụng phụ
    dự kiến được, trạng thái xác minh và vòng đời nhãn, đối soát nhãn với
    bằng chứng dung nạp sau đó, gỡ nhãn sai theo quy trình an toàn có phê
    duyệt, phản ứng mới trong viện khép kín và cảnh báo kê đơn không gây
    mệt mỏi theo nghiên cứu vòng 37, kiểm soát chất lượng tài liệu phẫu
    thuật và thủ thuật xâm lấn: bảng kiểm an toàn ba giai đoạn trước gây
    mê/trước rạch da/trước khi rời phòng mổ đo riêng tuân thủ từng giai
    đoạn và tính đầy đủ từng mục, biên bản phẫu thuật đầy đủ và kịp thời,
    kiểm đếm gạc kim dụng cụ đối soát giữa biên bản và phiếu kiểm đếm,
    nhãn bệnh phẩm đọc to kèm tên người bệnh, truy xuất vật liệu cấy ghép
    theo nhà sản xuất/mã hàng/số lô, vật cố ý để lại có kế hoạch lấy ra
    ghi rõ, và phạm vi thủ thuật xâm lấn ngoài phòng mổ theo
    nghiên cứu vòng 38, kiểm soát chất lượng hồ sơ truyền máu: truy xuất chế phẩm
    máu hai chiều từ người hiến tới người nhận và ngược lại theo từng đơn
    vị, chỉ định và đồng thuận truyền máu, mẫu xét nghiệm hòa hợp đúng
    người dán nhãn tại giường, kiểm tra tại giường hai người hoặc quét mã
    đối chiếu túi máu, theo dõi dấu hiệu sinh tồn và phản ứng truyền máu
    khép kín điều tra, số phận cuối của từng đơn vị máu đã cấp phát và
    quản lý máu người bệnh đánh giá lại sau từng đơn vị theo
    nghiên cứu vòng 39, kiểm soát chất lượng hồ sơ gây mê hồi sức ba giai
    đoạn: khám trước gây mê kèm phân loại ASA và đánh giá đường thở, tiền
    sử gây mê, nhịn ăn uống, kế hoạch gây mê và đồng thuận gây mê, bản ghi
    theo thời gian trong mổ với mốc khởi mê/thoát mê, thuốc, dịch, lượng
    máu mất và nước tiểu, dữ liệu máy tự động đối chiếu ghi thủ công và
    artefact, sự kiện bất thường suy ra từ dấu hiệu sinh tồn không bị ghi
    thiếu kèm xử trí khép kín, hồi tỉnh, tiêu chí ra phòng hồi tỉnh, bàn
    giao có cấu trúc và đánh giá sau gây mê theo nghiên cứu vòng 40,
    kiểm soát chất lượng hồ sơ sản khoa và liên kết mẹ–sơ sinh: biểu đồ
    chuyển dạ, theo dõi tim thai, định danh sơ sinh và giấy chứng sinh
    theo nghiên cứu vòng 41, kiểm soát chất lượng hồ sơ cấp cứu: phân loại
    ưu tiên và tái phân loại khi chờ, chuỗi mốc thời gian vàng từ lúc tới
    cửa tới kết cục rời khoa, bàn giao cấp cứu trước viện, bỏ về chưa
    được khám, rời khoa trái khuyến cáo y tế, lưu trú chờ giường nội trú
    tại khoa cấp cứu và quay lại cấp cứu trong bảy mươi hai giờ theo
    nghiên cứu vòng 42, kiểm soát chất lượng hồ sơ điều dưỡng và kế hoạch
    chăm sóc: nhận định ban đầu theo nhu cầu cơ bản và phân cấp chăm sóc,
    chẩn đoán điều dưỡng phân biệt với chẩn đoán y khoa, mục tiêu chăm sóc
    đo được có thời hạn, can thiệp gắn mục tiêu và đối soát bằng chứng
    thực hiện với y lệnh, đánh giá lại theo ca và khi tình trạng thay đổi,
    bàn giao ca có cấu trúc kèm việc tồn và xác nhận người nhận theo
    nghiên cứu vòng 43, kiểm soát chất lượng hồ sơ hồi sức tích cực: hỗ trợ
    cơ quan theo ngày, dữ liệu máy và thuốc truyền liên tục đối soát với ghi
    chép người chăm sóc, vòng đời thiết bị xâm lấn và ngày thiết bị làm mẫu
    số nhiễm khuẩn liên quan thiết bị, gói chăm sóc hằng ngày ABCDEF (đau,
    thử thức tỉnh/thở tự nhiên, giảm đau và an thần, sàng lọc mê sảng, vận
    động sớm, gắn kết gia đình) và rời khoa hồi sức kèm thiết bị còn mang
    theo/tái nhập sớm theo nghiên cứu vòng 44, kiểm soát chất lượng liên
    thông dữ liệu chuyển tuyến: gói dữ liệu máy đọc được đủ trường bắt buộc
    và đúng chuẩn phiên bản, ánh xạ thuật ngữ chẩn đoán/thuốc/xét nghiệm/
    dị ứng/thủ thuật sang danh mục dùng chung thay chữ tự do, nguồn gốc dữ
    liệu và phiên bản gói, vòng đời xác nhận tiếp nhận đã gửi/đã nhận/đã
    nhập/đã đối soát/bị từ chối kèm lý do, phát hiện gói gửi trùng và xung
    đột dữ liệu nơi gửi với nơi nhận, lan truyền sửa đổi và hủy bỏ sau khi
    đã gửi theo nghiên cứu vòng 45, kiểm soát chất lượng hồ sơ lọc máu thận
    nhân tạo chu kỳ: chỉ định từng buổi đối chiếu thực hiện,
    đường vào mạch máu theo buổi, liều lọc Kt/V và siêu lọc,
    cách ly viêm gan theo máy/ca,
    xét nghiệm định kỳ và biến chứng trong buổi khép kín theo nghiên cứu
    vòng 46; hồ sơ điều trị ung thư và hóa trị toàn thân: nền chẩn đoán neo
    mô bệnh học, giai đoạn, dấu ấn sinh học và mục tiêu điều trị,
    phác đồ theo chu kỳ có phiên bản, liều tính lại theo diện tích cơ thể và chức
    năng cơ quan, điều kiện mở chu kỳ, kiểm tra hai người trước pha chế và
    trước truyền, độc tính phân độ khép kín tới quyết định chu kỳ sau, đáp
    ứng đo bằng tổn thương đích kèm hình ảnh so sánh và liều tích lũy trọn
    đời theo nghiên cứu vòng 47; hồ sơ tim mạch can thiệp: chỉ định phân nhóm
    ST chênh lên/không ST chênh lên/mạn tính, chuỗi mốc thời gian tái tưới
    máu và lý do chậm từng đoạn, tổn thương theo đoạn mạch với mức hẹp và
    dòng chảy TIMI trước/sau, stent truy xuất hãng/dòng/đường kính/chiều
    dài/số lô/vị trí đối soát xuất kho và thanh toán, thuốc cản quang và
    liều bức xạ gắn chức năng thận, biến chứng khép kín và kháng kết tập
    tiểu cầu kép có ngày bắt đầu/ngày kết thúc dự kiến/thuốc duy trì theo
    nghiên cứu vòng 48; hồ sơ ngoại trú và phòng khám: lượt khám khép kín
    trong ngày, vấn đề đang theo dõi qua nhiều lượt, kết quả chờ và chuyển
    tuyến không mất dấu, hẹn tái khám có người chịu trách nhiệm theo nghiên
    cứu vòng 49; hồ sơ xạ trị ung thư: chỉ định và mô phỏng, vẽ thể tích
    đích có rà soát đồng cấp, kế hoạch và liều phân đoạn có kiểm tra độc
    lập, từng phân liều đã chiếu đối soát với chỉ định, độc tính và liều
    tích lũy khi tái xạ trị theo nghiên cứu vòng 50;
    hồ sơ phục hồi chức năng: đánh giá chức năng ban đầu, mục tiêu chức
    năng đo được có thời hạn, thang điểm chuẩn đo lặp lại cùng điều kiện,
    kế hoạch theo giai đoạn có rà soát đa chuyên khoa, từng buổi can thiệp
    đối soát kế hoạch, dụng cụ hỗ trợ truy xuất được tới từng chiếc và kết
    cục xuất viện so với mục tiêu theo nghiên cứu vòng 51; hồ sơ chẩn đoán
    hình ảnh: chỉ định đúng câu hỏi lâm sàng, sàng lọc an toàn thai kỳ và
    thuốc cản quang, bộ ảnh và kết quả khớp một nghiên cứu trong PACS, kết
    quả nguy kịch và phát hiện tình cờ khép kín có xác nhận, bản bổ sung
    không ghi đè bản gốc, rà soát đồng cấp học từ sai lệch, liều bức xạ và
    tỷ lệ chụp lại truy vết được theo nghiên cứu vòng 52; hồ sơ hiến, lấy và
    ghép mô, bộ phận cơ thể người: đồng thuận tự nguyện không thương mại,
    xác định chết não tách khỏi ê-kíp ghép,
    điều phối và phân bổ truy vết được, tương thích và chuỗi bảo quản, ẩn danh hai chiều,
    theo dõi người hiến sống và người được ghép suốt đời theo nghiên cứu vòng 53; hồ sơ gây mê hồi sức chu phẫu: đánh giá tiền mê gồm ASA và đường thở, đồng thuận phương pháp vô cảm, checklist an toàn phẫu thuật ba thời điểm trước khởi mê/trước rạch da/trước rời phòng mổ, ghi chép gây mê theo dòng thời gian khớp thuốc/đường thở/dịch/máu/biến cố, hồi tỉnh và PACU theo tiêu chí không theo đồng hồ, biến cố gây mê khép kín tới kết cục và bàn giao có cấu trúc theo nghiên cứu vòng 54; hồ sơ nhi khoa: định danh và tuổi chính xác kèm người giám hộ và quyền đồng ý, cân nặng hiện tại đo đúng đơn vị làm nền cho mọi liều thuốc theo cân nặng, tăng trưởng và phát triển chấm theo tuổi và giới bằng chuẩn tham chiếu kèm xu hướng, tiêm chủng khép kín từ sàng lọc trước tiêm tới số lô, phản ứng sau tiêm và mũi còn thiếu, cảnh báo sớm theo nhóm tuổi kèm lo ngại của cha mẹ hoặc người chăm sóc, bảo vệ trẻ em tới kế hoạch an toàn, chuyển tiếp sang chăm sóc người lớn theo nghiên cứu vòng 55; hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ: phát hiện ca nghi ngờ không chờ xác nhận mới hành động, xét nghiệm xác nhận và phân loại ca theo vòng đời, cách ly đúng chỉ định, truy vết tiếp xúc khép kín, báo cáo cơ quan y tế dự phòng đúng hạn hai chiều, kết cục ca khép kín và bảo mật dữ liệu nhạy cảm chia sẻ đủ để điều tra không mở rộng hơn mục đích theo nghiên cứu vòng 56; hồ sơ kiểm thảo tử vong và tử vong trong bệnh viện: xác định tử vong và đối soát chống sót ca, chuỗi nguyên nhân tử vong không dùng cơ chế chết thay nguyên nhân chính, mã ICD-10 từng dòng và nguyên nhân chính cho thống kê, quyết định khám nghiệm tử thi/giải phẫu bệnh hoặc chuyển cơ quan có thẩm quyền, kiểm thảo đa chuyên khoa có ý kiến không thống nhất, hành động khắc phục có người chịu trách nhiệm, hạn và bằng chứng, bàn giao gia đình và giấy báo tử đúng định danh, báo cáo cơ quan quản lý và bảo mật hồ sơ người đã mất theo nghiên cứu vòng 57; hồ sơ phục hồi chức năng theo khung ICF: phân biệt năng lực trong môi trường chuẩn với thực hiện trong môi trường sống thật, yếu tố môi trường là rào cản hay yếu tố hỗ trợ, mục tiêu SMART cụ thể, đo được, khả thi, liên quan và có hạn rà soát, kế hoạch trị liệu đa chuyên khoa chung có hội chẩn đội và liều trị liệu, thang đo kết cục có độ giá trị, độ tin cậy, độ nhạy thay đổi và thay đổi tối thiểu có ý nghĩa lâm sàng, an toàn té ngã khi vận động tăng, bàn giao và chuyển tuyến có xác nhận phía nhận kèm mức chức năng hiện tại, tái hòa nhập gia đình, học tập, lao động và cộng đồng được theo dõi sau xuất viện theo nghiên cứu vòng 58; hồ sơ truyền máu chuyên sâu: chỉ định theo ngưỡng hemoglobin và mục tiêu, một đơn vị rồi đánh giá lại, định nhóm hai lần độc lập và máu chéo đúng logic, đồng thuận và từ chối từng chế phẩm, truy vết túi máu hai chiều người hiến và người nhận kèm truy ngược khi có biến cố, phản ứng truyền máu phân loại và điều tra, sự cố khép kín, hoàn trả và hủy chế phẩm đúng dây chuyền lạnh, kết cục từng đơn vị theo nghiên cứu vòng 59; hồ sơ nội soi tiêu hóa:
    chỉ định đúng câu hỏi lâm sàng và chuẩn bị đạt thang chuẩn, đồng thuận
    và an thần truy vết thuốc/liều/theo dõi/hồi tỉnh, mức hoàn thành có ảnh
    mốc giải phẫu, tổn thương mô tả vị trí/kích thước/hình thái và cắt trọn,
    sinh thiết khép kín giải phẫu bệnh tới thông báo người bệnh, tái xử lý
    ống soi truy vết số sê-ri/máy rửa/lô hóa chất hai chiều, biến chứng và
    khoảng theo dõi có ngày đến hạn theo nghiên cứu vòng 60; hồ sơ lọc máu
    thận nhân tạo đào sâu theo nghiên cứu vòng 61; kiểm soát chất lượng
    hồ sơ đột quỵ cấp: mốc thời gian vàng, tiêu sợi huyết và lấy huyết khối, dự phòng thứ phát, bàn giao và kết cục chín mươi ngày theo nghiên cứu vòng 62; chất lượng hồ sơ tâm thần,
    nguy cơ tự sát và kế hoạch an toàn theo nghiên cứu vòng 63; kiểm soát
    chất lượng hồ sơ quản lý kháng sinh và dược lâm sàng: chỉ định và
    nuôi cấy trước kháng sinh, xem xét lại bốn mươi tám tới bảy mươi hai
    giờ và giảm bậc, liều theo chức năng thận, dị ứng và tương tác, kháng
    sinh dự phòng phẫu thuật, theo dõi nồng độ thuốc và kháng thuốc theo
    nghiên cứu vòng 64; kiểm soát chất lượng hồ sơ tim mạch can thiệp và đặt
    stent mạch vành: chỉ định và tính phù hợp, đồng thuận có thông tin,
    chống đông và kháng kết tập tiểu cầu kép, biến chứng và tổn thương thận
    do thuốc cản quang, thuốc ra viện, theo dõi và tái nhập viện theo
    nghiên cứu vòng 65; kiểm soát chất lượng hồ sơ kiểm soát nhiễm khuẩn và
    giám sát nhiễm khuẩn bệnh viện: định nghĩa ca bệnh có phiên bản và người
    xác nhận, mẫu số ngày thiết bị và ngày người bệnh đối soát được, gói
    phòng ngừa toàn bộ hoặc không, vệ sinh tay theo năm thời điểm và mẫu số
    cơ hội, cách ly và vi khuẩn đa kháng đi theo người bệnh qua mọi lần
    chuyển, nhiễm khuẩn vết mổ theo dõi sau ra viện và công khai mất theo
    dõi, cụm ca và dịch mở điều tra có đường cong dịch và truy vết phơi
    nhiễm theo nghiên cứu vòng 66; kiểm soát chất lượng hồ sơ chăm sóc giảm
    nhẹ và cuối đời: nhận diện nhu cầu giảm nhẹ và trao đổi mục tiêu chăm
    sóc, nguyện vọng và người đại diện quyết định, đánh giá và kiểm soát
    triệu chứng lặp lại, thuốc giảm đau và thuốc dự phòng những ngày cuối,
    kế hoạch hấp hối, bàn giao về nhà và cộng đồng, khép kín sau tử vong và
    hỗ trợ gia đình theo nghiên cứu vòng 67)
    chưa có mã đầy đủ; là hướng phát triển các vòng sau, không tính vào mẫu số hiệu dụng 47.
12. Chưa kiểm tra live trong lát S6 này, không tự nhận bằng chứng live
    vòng 67; nợ live còn các khoản chưa có tài liệu kết quả bù tại nền
    `c98efe757`: web-checker vòng 30 bị kẹt RAM nên vòng 30 chưa web-check
    hồi quy đầy đủ, lượt web-check vòng 31 bị reboot cắt 21/46 lượt nên
    phần bù chưa trọn, nợ live vòng 44 build fail đã sửa ở S7, nợ live vòng
    45, nợ live vòng 46, nợ live vòng 47, nợ live vòng 48, nợ live vòng 49,
    nợ live vòng 50, nợ live vòng 51, nợ live vòng 52, nợ live vòng 53, nợ live vòng 54, nợ live vòng 55, nợ live vòng 56, nợ live vòng 57, nợ live vòng 58, nợ live vòng 59, nợ live vòng 60, nợ live vòng 61, nợ live vòng 62, nợ live vòng 63, nợ live vòng 64, nợ live vòng 65, nợ live vòng 66 và nợ live vòng 67 chưa có tài liệu
    kết quả web-check — tài liệu vòng 32 ghi đang được bù vòng 32, tài liệu vòng
    33, vòng 34, vòng 35, vòng 36, vòng 37, vòng 38, vòng 39, vòng 40, vòng
    41, vòng 42, vòng 43, vòng 44, vòng 45, vòng 46, vòng 47, vòng 48, vòng
    49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55 và vòng 56 ghi không có
    tài liệu kết quả bù live vòng 32 tại nền của chúng, và tại nền vòng 68
    cũng không có tài liệu kết quả bù live vòng 32, vòng 33, vòng 34, vòng
    35, vòng 36, vòng 37, vòng 38, vòng 39, vòng 40, vòng 41, vòng 42, vòng
    43, vòng 44, vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
    `docs/`, nên lát S6 vòng 68 không tự nhận khoản bù đó đã xong.
    Web-checker vòng 58 BLOCKED-RAM 0/46, web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ nên menu sau S1 vòng 57 chưa xác nhận, chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền, không tự nhận đã đóng. Parent/web-checker vòng 68 phải xác nhận kết quả bù hoặc chạy bù
    và báo riêng kết quả live gồm hồi quy mục 5 toàn văn ZZFAKE máy tính +
    điện thoại + EMR.API 5335 + restore, hồi quy Selector
    `/nguoi-dung/chon` theo residual 6, hai màn hồi quy
    `/nguoi-dung limit=100` và `/nhat-ky` theo residual 5, nhãn menu DB
    không dấu theo residual 3, hồi quy route sso-adopt/cookie BFF chết/deep link
    theo residual 13, Shell mẫu 3, phiên đăng nhập không hết hạn sớm, giao
    diện máy tính/điện thoại, số thao tác ghi và ảnh chụp sau đăng nhập.
    Lát S6 không tự nâng trạng thái mục nào.
13. **Route sso-adopt, cookie BFF chết và deep link, còn nợ hồi quy live:**
    logic đối chiếu danh tính SSO của vòng 32 S1 (đổi người ở SSO thì hủy phiên cũ
    cấp phiên mới, cùng người giữ nguyên kể cả cơ sở đã chuyển,
    SSO lỗi giữ phiên trực tiếp) đã được nối vào route
    `GET /api/auth/sso-adopt` (mục 48 `Login/UALogin`) ở lát S1 vòng 33,
    S1 vòng 34 bổ sung cookie BFF chết còn SSO sống thì nhận lại phiên thay
    vì đá về đăng nhập, S1 vòng 35 bổ sung giữ deep link an toàn sau
    sso-adopt khi cookie BFF chết (chỉ đích nội bộ hợp lệ mới được giữ,
    đích ngoài/mở chuyển hướng phải bị chặn), và S1 vòng 36 bổ sung điều
    hướng client RSC khi cookie BFF chết thì nhận lại phiên SSO giữ deep
    link; cả bốn đã merge vào nền từ vòng 37, S1 vòng 39 bổ sung đăng
    xuất xóa cả cookie SSO để không tự adopt lại trên máy dùng chung,
    S1 vòng 41 bổ sung đăng xuất hủy token SSO phía máy chủ, S1 vòng 42
    bổ sung cache JWT người dùng/dịch vụ khóa theo host AuthCenter, gỡ cấu
    hình fail-closed, và S1 vòng 43 bổ sung khóa cache token Manage/MRQC
    theo host và tài khoản, fail-closed khi gỡ cấu hình môi trường, và
    S1 vòng 44 bổ sung đăng nhập thành công hủy phiên BFF cũ trình kèm,
    S1 vòng 45 bổ sung thu hồi token SSO hủy phiên BFF anh em cùng token
    trong cổng, S1 vòng 46 bổ sung gắn liên kết token SSO cho phiên adopt
    khi cookie đã ký S1 vòng 47 bổ sung trần 32 phiên liên kết mỗi token
    SSO, vượt trần hủy phiên liên kết cũ nhất, và S1 vòng 48 bổ sung trần
    10.000 token bảng liên kết SSO, vượt trần hủy phiên bị loại thay vì mất
    liên kết lặng lẽ, S1 vòng 49 bổ sung đăng xuất hủy mọi phiên cùng
    người trong cổng này, không chỉ phiên gắn token bị thu hồi, và S1 vòng
    50 bổ sung đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi
    Redis, theo danh tính đã chứng minh lúc validate, và S1 vòng 52 bổ sung
    khóa client Redis SSO theo cấu hình hiện tại, đổi cấu hình thì ngắt
    client cũ, thiếu cấu hình Redis thì fail-closed, S1 vòng 54 nối
    wrapper token vòng 53 vào caller baseapi/sso-admin/users, và S1 vòng 55
    khóa client BaseAPI theo `BASE_API_URL` hiện tại, đổi host tạo client
    mới, thiếu cấu hình fail-closed thay vì gọi host cũ kèm JWT/CheckPwd,
    và S1 vòng 56 bổ sung guard operator/tổ chức phiên và tổ chức đích
    trước khi ghi vai trò người dùng, và S1 vòng 66 bổ sung enrich
    `BuildLoginStatusOpr` đối chiếu tổ chức phiên fail-closed (tập mã tổ
    chức của operator enrich phải giao với tập mã tổ chức của phiên, lệch
    hẳn hoặc thiếu cả hai thì trả null để caller fail-closed).
    Bằng chứng tại nền là test mức mã nguồn của S1 vòng 33–36, vòng 39, vòng 41, vòng 42, vòng 43, vòng 44, vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 52, vòng 54, vòng 55 và vòng 56,
    chưa phải hồi quy live. Lát S6 vòng 61
    không chạm route và không đổi trạng thái mục 48. Vòng 61 phải hồi quy live: điều hướng client RSC
    khi cookie BFF chết, đăng nhập một lần đúng
    người, đổi người dùng ở SSO, cùng người sau khi đã chuyển cơ sở, cookie
    BFF chết còn SSO sống kèm deep link an toàn, SSO lỗi/tắt, đăng xuất
    xong không tự adopt lại trên máy dùng chung, token SSO đã hủy không
    dùng lại được, cache token không lẫn giữa các host/tài khoản, đăng nhập thành
    công hủy phiên BFF cũ trình kèm, thu hồi token SSO hủy phiên BFF anh em
    cùng token trong cổng, gắn liên kết token SSO cho phiên adopt khi cookie đã ký, trần 32 phiên liên kết mỗi token SSO, trần 10.000 token bảng liên kết SSO, đăng xuất hủy mọi phiên cùng người trong cổng này, đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi Redis, khóa client Redis SSO theo cấu hình hiện tại và fail-closed khi thiếu cấu hình Redis, wrapper token đã nối caller tự hủy cache xin lại đúng 1 lần khi token bị từ chối xác thực, khóa client BaseAPI theo `BASE_API_URL` hiện tại đổi host/thiếu cấu hình fail-closed không gọi host cũ, guard operator/tổ chức phiên và tổ chức đích trước ghi vai trò, phiên BFF liên cổng chưa hủy chéo, phiên
    không hết hạn sớm, không lộ mã truy cập trong URL/log/tài liệu; parent
    chốt kết quả, không suy từ guard thư viện hay test mức mã nguồn.
14. **Fixture Slack vòng 39 đã đổi để qua push protection:** fixture URL
    webhook Slack trong test S4 vòng 39 (`mrqc-r39-s4-typed-secret`) đã
    được đổi thành giá trị giả lập ghép từ biến để qua push protection
    của GitHub khi đẩy, vì chuỗi dạng URL webhook nguyên văn bị bộ quét
    bí mật chặn dù là dữ liệu kiểm thử giả. Ghi trung thực: đây là
    fixture giả, không phải bí mật thật bị lộ, không ghi giá trị fixture
    vào tài liệu này, và việc đổi fixture không đổi trạng thái mục nào
    trong ma trận 47/47; các vòng sau giữ fixture dạng ghép biến, không
    dán URL webhook nguyên văn vào mã kiểm thử. S4 vòng 40 đã khôi phục
    fixture placeholder Slack vòng 39 bằng chuỗi ghép và chặn hash mật
    khẩu định dạng cố định trần, S4 vòng 41 chặn dump credential
    Windows/AD định dạng cố định trần, S4 vòng 42 chặn khóa riêng ví tiền
    mã hóa định dạng cố định trần, S4 vòng 43 chặn container khóa riêng
    không có lớp giáp PEM định dạng cố định trần, S4 vòng 44 chặn
    keystore/vault blob trần (PKCS#12/JKS/JCEKS/KeePass/keytab/DPAPI/
    Bitwarden) trong secret-guard/strip, S4 vòng 45 chặn blob
    Salted__/os_crypt trần, S4 vòng 46 chặn khóa riêng bech32 trần
    (nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano *_sk/*_xsk), S4 vòng 47
    chặn khóa khôi phục BitLocker/1Password trần và S4 vòng 48 chặn số thẻ
    thanh toán (PAN) trần, S4 vòng 49 chặn IBAN trần và S4 vòng 50 chặn URI
    otpauth-migration cùng PresharedKey/psk trần, S4 vòng 51 chặn
    verifier mật khẩu SCRAM/SQL Server/ASP.NET cùng storedKey/serverKey
    S4 vòng 52 chặn mã QR Wi-Fi trần và S4 vòng 53 chặn tên khóa tài nguyên
    Azure AccountKey/primaryKey trần, S4 vòng 54 chặn token Fernet trần theo cấu trúc thân và S4 vòng 55 chặn token PASETO trần v1-v4 local/public S4 vòng 56 chặn khóa Fernet trần 32 byte urlsafe-base64 và S4 vòng 57 chặn mnemonic BIP39 trần 12–24 từ checksum hợp lệ trong secret-guard/strip; các việc này cũng
    không đổi trạng thái mục nào trong ma trận.
15. **Nợ live vòng 44 do build fail, đã sửa ở S7, chờ web-check vòng 68:**
    merge các lát vòng 43 (S2+S3) giữ cả hai lần thêm thuộc tính
    `enterKeyHint` trên ô tìm người dùng
    (`src/app/nguoi-dung/chon/UserSelectorClient.tsx`) khiến `next build`
    type-check FAIL mã TS17001 (trùng thuộc tính JSX), nên vòng 44 chưa
    có web-check live trên bản build được. Lát S7 vòng 44
    (`e27f2a1fe`, đã merge từ nền vòng 45) đã bỏ bản `enterKeyHint`
    trùng và thêm guard quét trùng thuộc tính JSX trên mọi phần tử của
    tệp đó; đây là bằng chứng mức mã nguồn, chưa phải bằng chứng live.
    Tại nền vòng 68 `c98efe757` vẫn chưa có tài liệu kết quả web-check vòng
    45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên khoản nợ này chưa được ghi
    nhận là đã đóng. Web-checker vòng 68 phải xác nhận build/type-check xanh trên nền đã
    sửa và hồi quy live màn chọn người dùng `/nguoi-dung/chon` (máy tính
    + điện thoại, ô tìm người dùng, phím Tìm) cùng toàn bộ hồi quy live
    còn nợ ở residual 12 trước khi parent chốt bất kỳ điều gì thêm; lát
    S6 vòng 68 không tự nhận khoản nợ live vòng 44 đã đóng.
16. **Nợ live vòng 45, chờ web-check vòng 68:** các lát vòng 45 đã merge vào
    nền vòng 46 `c9fc0211c` và giữ nguyên tại nền vòng 68 `c98efe757` (S1 thu hồi token SSO hủy phiên BFF anh em cùng token
    trong cổng; S2 ChamDiem phím Tìm mobile, fallback tên loại/mẫu tiếng
    Việt, HangMuc khung nút co chống tràn; S3 a11y NoticeTabs/TinNhanClient
    vùng sống phân biệt kết quả, Label-in-Name nút gửi/placeholder, focus
    tab theo nút đang focus; S4 chặn blob Salted__/os_crypt trần trong
    secret-guard/strip; S5 nút khóa còn dấu hiệu ở prefers-contrast (viền
    đứt nét trong globals.css); S6 kiểm kê vòng 45; nghiên cứu vòng 45 về
    liên thông dữ liệu chuyển tuyến) mới có bằng chứng mức mã nguồn và
    guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu kết quả
    web-check vòng 45, vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên
    lát S6 vòng 68 không tự nhận nợ live vòng 45 đã đóng. Web-checker vòng 68 phải hồi quy live: thu hồi
    token SSO hủy phiên BFF anh em cùng token trong cổng (residual 13),
    ChamDiem phím Tìm trên điện thoại và fallback tên loại/mẫu tiếng Việt,
    HangMuc khung nút co chống tràn trên điện thoại, NoticeTabs/
    TinNhanClient vùng sống và focus tab, nút khóa còn dấu hiệu ở
    prefers-contrast, màn chọn người dùng `/nguoi-dung/chon` sau sửa build
    S7 vòng 44 (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual
    12, rồi báo riêng kết quả; parent chốt, không suy từ guard unit hay
    test mức mã nguồn.
17. **Nợ live vòng 46, chờ web-check vòng 68:** các lát vòng 46 đã merge vào
    nền vòng 47 `f87773c5d` và giữ nguyên tại nền vòng 68 `c98efe757` (S1 gắn
    liên kết token SSO cho phiên adopt khi cookie đã
    ký; S2 thông tin cá nhân lỗi bẻ chuỗi liền và mã ngôn ngữ EN viết hoa
    vẫn hiện Tiếng Anh, chọn cơ sở lỗi tải danh sách không nuốt kèm nút tải
    lại 44px, liên kết inline sàn ngang 44px; S3 a11y
    ChamDiem/HangMuc/SysConfig vùng sống lỗi tải luôn mounted, nút thử lại
    chỉ hiện khi có lỗi; S4 chặn khóa riêng bech32 trần
    (nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano *_sk/*_xsk) trong
    secret-guard/strip; S5 nút chính giữ cặp Highlight khi hover ở
    forced-colors; S6 kiểm kê vòng 46; nghiên cứu vòng 46 về
    hồ sơ lọc máu thận nhân tạo chu kỳ) mới có bằng chứng mức mã nguồn và guard unit tại
    nền. Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67
    trong `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 46 đã đóng.
    Web-checker vòng 68 phải hồi quy live: gắn liên kết token SSO cho phiên
    adopt khi cookie đã ký (residual 13), thông tin cá nhân lỗi chuỗi liền
    và mã ngôn ngữ EN viết hoa, chọn cơ sở lỗi tải danh sách kèm
    nút tải lại 44px trên điện thoại, ChamDiem/HangMuc/SysConfig vùng sống lỗi tải và nút
    thử lại, nút chính giữ cặp Highlight khi hover ở forced-colors, màn chọn
    người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng
    toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent
    chốt, không suy từ guard unit hay test mức mã nguồn.
18. **Nợ live vòng 47, chờ web-check vòng 68:** các lát vòng 47 đã merge vào
    nền `c98efe757` (S1 trần 32 phiên liên kết mỗi token SSO, vượt trần hủy
    phiên liên kết cũ nhất thay vì chỉ bỏ liên kết; S2 fallback tên/mã rỗng
    có dấu, đích chạm 44px, khung co ngang component UI; S3 a11y
    PatientSearch/SsoAdminGrids/ToanVanHoSo/BllxTree vùng sống status luôn
    mounted, trong sr-only; S4 chặn khóa khôi phục BitLocker/1Password trần
    trong secret-guard/strip; S5 nút chính bị khóa về ButtonFace/GrayText ở
    forced-colors; S6 kiểm kê vòng 47; nghiên cứu vòng 47 về hồ sơ điều trị
    ung thư và hóa trị toàn thân) mới có bằng chứng mức mã nguồn và guard
    unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check
    vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 47
    đã đóng. Web-checker vòng 68 phải hồi quy live: trần 32 phiên liên kết
    mỗi token SSO và hủy phiên cũ nhất khi vượt trần (residual 13), fallback
    tên/mã rỗng có dấu và đích chạm 44px trên điện thoại, vùng sống status
    PatientSearch/SsoAdminGrids/ToanVanHoSo/BllxTree, nút chính bị khóa về
    ButtonFace/GrayText ở forced-colors, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn bộ
    hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent chốt,
    không suy từ guard unit hay test mức mã nguồn.
19. **Phiên BFF liên cổng chưa hủy chéo:** trần 32 phiên liên kết, thu hồi
    token SSO, đăng xuất hủy token phía máy chủ và đăng xuất hủy mọi phiên
    cùng người (vòng 49) và đăng xuất quét phiên cùng người cả khi token SSO
    đã mất khỏi Redis (vòng 50) mới áp trong cổng
    web-mrqc này; phiên BFF ở cổng khác dùng cùng token SSO chưa bị hủy
    chéo khi thu hồi token hay đăng xuất tại cổng này, và ngược lại. Đây là
    tồn đọng thiết kế liên cổng (cần cơ chế thu hồi/hủy phiên dùng chung
    giữa các cổng hoặc xác nhận parent rằng phạm vi một cổng là đủ), chưa
    có bằng chứng live liên cổng, không tự nhận đã xử lý và không đổi trạng
    thái mục 48 trong ma trận.
20. **Nợ live vòng 48, chờ web-check vòng 68:** các lát vòng 48 đã merge vào
    nền `c98efe757` (S1 trần 10.000 token bảng liên kết SSO, vượt trần hủy
    phiên bị loại thay vì mất liên kết lặng lẽ; S2 fallback ô bảng rỗng có
    dấu, enterKeyHint ô lưu, co ngang mobile; S3 a11y UserDetail khối lỗi
    tự vẽ luôn mounted và focus tiêu đề hồ sơ, ManageBrowse Label-in-Name
    placeholder/nút gửi và phân trang status, TinNhan focus ô nhập trực
    tiếp khi không bác sĩ chọn được; S4 chặn số thẻ thanh toán (PAN) trần
    trong secret-guard/strip; S5 ô kiểm khóa còn dấu hiệu ở
    prefers-contrast; S6 kiểm kê vòng 48; nghiên cứu vòng 48 về hồ sơ tim
    mạch can thiệp, mốc thời gian tái tưới máu, tổn thương và stent truy
    xuất được, thuốc cản quang và liều bức xạ, kháng kết tập tiểu cầu kép
    có ngày kết thúc) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
    `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 48 đã đóng.
    Web-checker vòng 68 phải hồi quy live: trần 10.000 token bảng liên kết
    SSO (residual 13), fallback ô bảng rỗng có dấu và co ngang mobile trên
    điện thoại, UserDetail/ManageBrowse/TinNhan a11y, ô kiểm khóa còn dấu
    hiệu ở prefers-contrast, màn chọn người dùng `/nguoi-dung/chon` sau sửa
    build S7 vòng 44 (residual 15) cùng toàn bộ hồi quy live còn nợ ở
    residual 12, rồi báo riêng kết quả; parent chốt, không suy từ guard
    unit hay test mức mã nguồn.
21. **Nợ live vòng 49, chờ web-check vòng 68:** các lát vòng 49 đã merge vào
    nền `c98efe757` (S1 đăng xuất hủy mọi phiên cùng người trong cổng này,
    không chỉ phiên gắn token bị thu hồi; S2 enterKeyHint đăng nhập, tên cơ sở rỗng một dòng, nhãn 44px, co ngang Shell/DRG; S3 a11y LoginForm khối lỗi tự vẽ luôn mounted và Label-in-Name khi bận, LogoutButton
    Label-in-Name khi bận, Shell ghi chú menu cố định vùng status luôn
    mounted; S4 chặn IBAN trần trong secret-guard/strip; S5 viền hover
    forced-colors thấy được trên nền Highlight; S6 kiểm kê vòng 49; nghiên
    cứu vòng 49 về hồ sơ ngoại trú và phòng khám, lượt khám khép kín trong ngày, vấn đề đang theo dõi qua nhiều lượt, kết quả chờ và chuyển tuyến không mất dấu, hẹn tái khám có người chịu trách nhiệm) mới có bằng
    chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có
    tài liệu kết quả web-check vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68
    không tự nhận nợ live vòng 49 đã đóng. Web-checker vòng 68 phải hồi quy
    live: đăng xuất hủy mọi phiên cùng người trong cổng này (residual 13),
    enterKeyHint đăng nhập và co ngang Shell/DRG trên điện thoại, LoginForm/
    LogoutButton/Shell a11y, viền hover forced-colors trên nền Highlight,
    màn chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44
    (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo
    riêng kết quả; parent chốt, không suy từ guard unit hay test mức mã
    nguồn.
22. **Nợ live vòng 50, chờ web-check vòng 68:** các lát vòng 50 đã merge vào
    nền `c98efe757` (S1 đăng xuất quét phiên cùng người cả khi token SSO đã
    mất khỏi Redis, theo danh tính đã chứng minh lúc validate; S2 ô rỗng có
    chữ cho trình đọc ở bảng hồ sơ/nhân viên/người dùng/thuốc, fallback
    tiếng Việt đơn xin và chọn cơ sở, enterKeyHint tin nhắn, liên kết tài
    khoản 44px; S3 a11y HangMucTypes vùng sống luôn mounted, focus thử lại
    không rơi body; S4 chặn URI otpauth-migration cùng PresharedKey/psk
    trần trong secret-guard/strip; S5 thẻ lọc phía máy khách không in
    thành khung rỗng (globals.css); S6 kiểm kê vòng 50; nghiên cứu vòng 50
    về hồ sơ xạ trị ung thư, chỉ định và mô phỏng, vẽ thể tích đích có rà
    soát đồng cấp, kế hoạch và liều phân đoạn có kiểm tra độc lập, từng
    phân liều đã chiếu đối soát với chỉ định, độc tính và liều tích lũy
    khi tái xạ trị) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
    `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 50 đã đóng.
    Web-checker vòng 68 phải hồi quy live: đăng xuất quét phiên cùng người
    cả khi token SSO đã mất khỏi Redis (residual 13), ô rỗng có chữ cho
    trình đọc và fallback tiếng Việt trên điện thoại, HangMucTypes vùng
    sống luôn mounted và focus thử lại, thẻ lọc phía máy khách khi in,
    màn chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44
    (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo
    riêng kết quả; parent chốt, không suy từ guard unit hay test mức mã
    nguồn.
23. **Nợ live vòng 51, chờ web-check vòng 68:** các lát vòng 51 đã merge vào
    nền `c98efe757` (S1 token MRQC.API hết hạn phía máy chủ thì hủy cache,
    xin lại và thử lại đúng 1 lần; S2 ManageBrowse ô ngày bỏ enterKeyHint
    search, tiêu đề chi tiết rỗng fallback, DrgGroupForm nhãn/ô số rỗng
    fallback và ô số hồ sơ tắt tự sửa; S3 a11y Label-in-Name khi bận và
    focus không rơi body ở ChamDiem/HangMuc/SysConfig; S4 chặn verifier
    mật khẩu SCRAM/SQL Server/ASP.NET cùng storedKey/serverKey trong
    secret-guard/strip; S5 thẻ tìm kiếm BllxTree không in thành khung rỗng
    (globals.css); S6 kiểm kê vòng 51; nghiên cứu vòng 51 về hồ sơ phục
    hồi chức năng, mục tiêu chức năng đo được, thang điểm chuẩn đo lặp
    lại, kế hoạch theo giai đoạn, dụng cụ hỗ trợ truy xuất được và kết cục
    xuất viện) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
    `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 51 đã đóng.
    Web-checker vòng 68 phải hồi quy live: token MRQC.API hết hạn hủy cache
    xin lại thử lại đúng 1 lần không lặp vô hạn, ManageBrowse/DrgGroupForm
    fallback rỗng trên điện thoại, ChamDiem/HangMuc/SysConfig
    Label-in-Name khi bận và focus không rơi body, thẻ tìm kiếm BllxTree
    khi in, màn chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44
    (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo
    riêng kết quả; parent chốt, không suy từ guard unit hay test mức mã
    nguồn.

24. **Nợ live vòng 52, chờ web-check vòng 68:** các lát vòng 52 đã merge vào
    nền `c98efe757` (S1 khóa client Redis SSO theo cấu hình hiện tại, đổi
    cấu hình thì ngắt client cũ, thiếu cấu hình Redis thì fail-closed; S2
    tắt tự viết hoa/sửa chính tả cho 5 ô mã định danh
    ChamDiem/HangMuc/StaffByDuty/SysConfig; S3 a11y badge chưa đọc vùng
    sống luôn mounted, Shell bỏ khai popup menu sai mẫu theo mẫu
    disclosure navigation, BlockedPanel tiêu đề trống fallback; S4 chặn mã
    QR Wi-Fi trần trong secret-guard/strip; S5 nút nhóm menu hiện tại gạch
    chân Highlight ở forced-colors (globals.css); S6 kiểm kê vòng 52;
    nghiên cứu vòng 52 về hồ sơ chẩn đoán hình ảnh, chỉ định đúng câu hỏi
    lâm sàng, ảnh và kết quả khớp một nghiên cứu, kết quả nguy kịch khép
    kín, rà soát đồng cấp và liều bức xạ truy vết được) mới có bằng chứng
    mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài
    liệu kết quả web-check vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68 không
    tự nhận nợ live vòng 52 đã đóng. Web-checker vòng 68 phải hồi quy
    live: khóa client Redis SSO theo cấu hình hiện tại và fail-closed khi
    thiếu cấu hình Redis (residual 13), 5 ô mã định danh không bị bàn phím
    mobile tự viết hoa/sửa chính tả trên điện thoại, badge chưa đọc vùng
    sống luôn mounted và Shell disclosure navigation, BlockedPanel tiêu đề
    trống fallback, nút nhóm menu hiện tại còn dấu ở forced-colors sau khi
    S5 vòng 53 sửa selector CSS aria-haspopup (residual 25), màn chọn
    người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15)
    cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả;
    parent chốt, không suy từ guard unit hay test mức mã nguồn.
25. **Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check
    vòng 56:** S3 vòng 52 bỏ thuộc tính `aria-haspopup` khỏi nút nhóm menu
    của Shell theo mẫu disclosure navigation, còn S5 vòng 52 thêm selector
    nhắm `aria-haspopup='true'` nên selector không khớp phần tử nào tại nền
    vòng 53. S5 vòng 53 đã neo lại selector forced-colors nhóm menu theo
    `aria-expanded` (luôn hiện diện cả khi nhóm đang đóng) kèm guard tương
    ứng, đóng tồn đọng này ở mức mã nguồn; không khôi phục `aria-haspopup`
    sai mẫu chỉ để selector khớp. Tại nền vòng 68 vẫn chưa có tài liệu kết
    quả web-check vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên lát S6 vòng 68 không tự nhận dấu
    gạch chân Highlight cho nhóm menu hiện tại ở forced-colors đã có hiệu
    lực live; web-checker vòng 68 phải kiểm tra forced-colors rồi báo riêng,
    parent chốt, không suy từ guard unit.
26. **Wrapper token vòng 53 đã nối caller ở S1 vòng 54, nợ live vòng 53 và
    vòng 54:** S1 vòng 53 đã thêm trong `src/lib/user-token.ts` các hàm hủy
    cache `invalidateUserToken`/`invalidateServiceToken` và wrapper
    `callWithUserToken`/`callWithServiceToken` cho JWT user/dịch vụ BaseAPI:
    bị từ chối xác thực (HTTP 401 hoặc envelope INVALIDTOKEN code 40000 /
    sub_code TOKEN_IS_EXPIRED) thì hủy đúng token hỏng, xin lại đúng 1 lần và
    thử lại đúng 1 lần; lỗi khác giữ nguyên, không thử lại, không hủy cache.
    S1 vòng 54 đã nối caller baseapi/sso-admin/users qua wrapper ở mức mã
    nguồn (giữ nguyên hành vi lỗi khác, không thử lại đường ghi khi action có
    thể đã chạy) kèm guard `mrqc-r54-s1-token-wrapper-callers`, đóng tồn đọng
    chờ nối caller ở mức mã nguồn; tại nền `c98efe757` vẫn chưa có tài liệu
    kết quả web-check vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên chưa tự nhận token JWT
    user/dịch vụ chết phía máy chủ trước hạn cache đã tự phục hồi trên đường
    gọi thật. Web-checker vòng 68 hồi quy live token hết hạn/bị thu hồi tự
    hủy xin lại đúng 1 lần không lặp vô hạn, lỗi khác không thử lại, cùng toàn
    bộ hồi quy live còn nợ ở residual 12. Lát S6 vòng 68 không sửa mã và
    không đổi trạng thái mục nào trong ma trận. Kèm các lát vòng 53 còn lại
    chờ web-check vòng 68: S2 aria-label fallback tiếng Việt có dấu thay gạch
    trần ở ChamDiem/DonXin/HangMuc, S3 a11y nút Thử lại Label-in-Name khi bận,
    vùng sống PatientSearch luôn mounted, ô Giá trị SysConfig chống tự sửa,
    S4 chặn tên khóa tài nguyên Azure AccountKey/primaryKey trần trong
    secret-guard/strip, S5 neo selector forced-colors nhóm menu theo
    aria-expanded, nghiên cứu vòng 53 về hồ sơ hiến, lấy và ghép mô, bộ phận
    cơ thể người.
27. **Nợ live vòng 54, chờ web-check vòng 68:** các lát vòng 54 đã merge vào
    nền `c98efe757` (S1 nối wrapper token vòng 53 vào caller
    baseapi/sso-admin/users, token JWT user/dịch vụ bị từ chối xác thực thì
    hủy cache, xin lại đúng 1 lần và thử lại đúng 1 lần, chi tiết residual 26;
    S2 PatientSearch aria-label/tiêu đề fallback tiếng Việt có dấu thay gạch
    trần; S3 a11y giữ focus khi thu lại danh sách người dùng; S4 chặn token
    Fernet trần theo cấu trúc thân trong secret-guard/strip; S5 con trỏ
    progress cho trạng thái aria-busy đang xử lý (globals.css); S6 kiểm kê
    vòng 54; nghiên cứu vòng 54 về hồ sơ gây mê hồi sức chu phẫu, đánh giá
    tiền mê và đồng thuận, checklist an toàn phẫu thuật ba thời điểm, ghi chép
    gây mê theo dòng thời gian, hồi tỉnh và PACU theo tiêu chí, biến cố và bàn
    giao có cấu trúc) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong
    `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 54 đã đóng.
    Web-checker vòng 68 phải hồi quy live: wrapper token đã nối caller tự hủy
    cache xin lại đúng 1 lần khi token bị từ chối xác thực không lặp vô hạn
    (residual 13 và 26), PatientSearch aria-label/tiêu đề fallback tiếng Việt
    có dấu trên điện thoại, giữ focus khi thu lại danh sách người dùng, con
    trỏ progress cho trạng thái aria-busy, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn bộ hồi
    quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent chốt, không
    suy từ guard unit hay test mức mã nguồn.
28. **Nợ live vòng 55, chờ web-check vòng 68:** các lát vòng 55 đã merge vào
    nền `c98efe757` (S1 khóa client BaseAPI theo `BASE_API_URL` hiện tại, đổi
    host tạo client mới, thiếu cấu hình fail-closed thay vì gọi host cũ kèm
    JWT/CheckPwd, chi tiết residual 13; S2 PatientSearch dòng chi tiết hồ sơ
    Khoa/Giường/Bác sĩ/Trạng thái bệnh án fallback tiếng Việt có dấu thay
    gạch trần; S3 a11y Label-in-Name nút thử lại ManageBrowse, vùng status
    StaffByDuty/SysConfig thông báo đang tải; S4 chặn token PASETO trần v1-v4
    local/public trong secret-guard/strip; S5 phản hồi `:active` khi chạm
    trên máy không hover được (globals.css); S6 kiểm kê vòng 55; nghiên cứu
    vòng 55 về hồ sơ nhi khoa, cân nặng hiện tại làm nền liều thuốc theo cân
    nặng, tăng trưởng và phát triển theo tuổi, tiêm chủng khép kín, cảnh báo
    sớm theo nhóm tuổi, bảo vệ trẻ em và chuyển tiếp sang chăm sóc người lớn)
    mới có bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn
    chưa có tài liệu kết quả web-check vòng 55 trong `docs/`, nên lát S6 vòng
    56 không tự nhận nợ live vòng 55 đã đóng. Web-checker vòng 68 phải hồi
    quy live: khóa client BaseAPI theo `BASE_API_URL` hiện tại, đổi host
    không gọi host cũ và thiếu cấu hình fail-closed (residual 13),
    PatientSearch dòng chi tiết hồ sơ fallback tiếng Việt có dấu trên điện
    thoại, Label-in-Name nút thử lại ManageBrowse và vùng status
    StaffByDuty/SysConfig thông báo đang tải, phản hồi `:active` khi chạm
    trên máy không hover được, màn chọn người dùng `/nguoi-dung/chon` sau sửa
    build S7 vòng 44 (residual 15) cùng toàn bộ hồi quy live còn nợ ở
    residual 12, rồi báo riêng kết quả; parent chốt, không suy từ guard unit
    hay test mức mã nguồn.
29. **Nợ live vòng 56, chờ web-check vòng 68:** các lát vòng 56 đã merge vào
    nền `c98efe757` (S1 guard operator/tổ chức phiên và tổ chức đích trước
    khi ghi vai trò người dùng, chi tiết residual 13; S2 BllxTree aria-label
    nameLabel fallback tiếng Việt có dấu thay gạch trần; S3 a11y
    OrgSwitchList thông báo tiến trình chuyển cơ sở, giữ trạng thái bận khi
    thành công, tên gạch trần có nhãn thay thế; S4 chặn khóa Fernet trần
    32 byte urlsafe-base64 trong secret-guard/strip; S5 nút aria-disabled
    kèm aria-busy giữ con trỏ not-allowed thay progress (globals.css); S6
    kiểm kê vòng 56; nghiên cứu vòng 56 về hồ sơ bệnh truyền nhiễm và báo
    cáo dịch tễ, phát hiện ca, xét nghiệm xác nhận, cách ly, truy vết tiếp
    xúc, báo cáo cơ quan y tế dự phòng đúng hạn, khép kín kết cục và bảo
    mật dữ liệu nhạy cảm) mới có bằng chứng mức mã nguồn và guard unit tại
    nền. Tại nền vòng 68 vẫn chưa có tài liệu kết quả web-check vòng 56
    trong `docs/`, nên lát S6 vòng 68 không tự nhận nợ live vòng 56 đã
    đóng. Web-checker vòng 68 phải hồi quy live: guard operator/tổ chức
    phiên và tổ chức đích trước ghi vai trò chỉ trên tài khoản ZZFAKE
    (residual 13), BllxTree aria-label fallback tiếng Việt có dấu,
    OrgSwitchList thông báo tiến trình chuyển cơ sở và giữ bận khi thành
    công, nút aria-disabled kèm aria-busy giữ con trỏ not-allowed, màn
    chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual
    15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết
    quả; parent chốt, không suy từ guard unit hay test mức mã nguồn.

30. **Nợ live vòng 57, chờ web-check vòng 68:** các lát vòng 57 đã merge vào
    nền `c98efe757` (S1 đối chiếu danh tính enrich operator
    BuildLoginStatusOpr, chi tiết dưới đây; S2 BllxTree hết nhãn trùng mã
    (mã) ở aria mẫu, TinNhan tiêu đề nameLabel fallback tiếng Việt có
    dấu; S3 a11y NoticeTabs giữ focus khi chuyển tab, badge thông báo lỗi
    tải và không chen tiếng lan tái đầu; S4 chặn mnemonic BIP39 trần
    12–24 từ checksum hợp lệ trong secret-guard/strip; S5 nhãn ô kiểm
    không cursor-pointer có viền :active khi chạm (globals.css); S6 kiểm
    kê vòng 57; nghiên cứu vòng 57 về kiểm soát chất lượng hồ sơ kiểm
    thảo tử vong và tử vong trong bệnh viện, chuỗi nguyên nhân tử vong và
    mã ICD-10, kiểm thảo đa chuyên khoa, hành động khắc phục khép kín,
    bàn giao gia đình, báo cáo cơ quan quản lý và bảo mật) mới có bằng
    chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có
    tài liệu kết quả web-check vòng 57 trong `docs/`, nên lát S6 vòng 68
    không tự nhận nợ live vòng 57 đã đóng. Web-checker vòng 68 phải hồi
    quy live: S1 enrich identity chờ xác nhận live vòng 68 (đăng nhập
    trực tiếp xin menu đúng vai trò của chính mình qua getMenuList;
    operator upstream lệch/thiếu userId thì fail-closed, không xin menu
    theo vai trò người khác; resolveOperatorDepartmentCode chỉ trả khoa
    của chính người phê duyệt, thiếu khoa thì chặn rõ trước mọi ghi),
    đường phê duyệt đơn xin dot1402 (session đăng nhập trực tiếp không có
    departmentCode phải lấy khoa thật qua BuildLoginStatusOpr, thiếu
    khoa/mã người phê duyệt thì chặn trước khi ghi xuống Manage
    ModifyApplyApprove, chỉ kiểm tra ghi trên dữ liệu ZZFAKE, không ghi
    lên đơn thật), BllxTree aria mẫu không còn nhãn trùng mã (mã),
    TinNhan tiêu đề nameLabel fallback có dấu, NoticeTabs giữ focus khi
    chuyển tab, badge thông báo lỗi tải không chen tiếng lan tái đầu,
    nhãn ô kiểm không cursor-pointer có viền :active khi chạm, màn chọn
    người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15)
    cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết
    quả; parent chốt, không suy từ guard unit hay test mức mã nguồn.

31. **Nợ live vòng 58, chờ web-check vòng 68:** các lát vòng 58 đã merge vào
    nền `c98efe757` (S1 fixture dot1402 theo withSessionRefresh, token
    EMR chốt sub_code và hủy token mới hỏng; S2 TinNhanClient và
    BllxTree chi tiết hết fmt trần, fallback tiếng Việt có dấu; S3 a11y
    UserSelectorClient thông báo xác nhận thành công và sao chép lặp;
    S4 chặn authority user:password@host thiếu scheme trần trong
    secret-guard/strip; S5 nhãn ô kiểm không cursor-pointer có viền
    hover/focus Highlight ở forced-colors (globals.css); S6 kiểm kê
    vòng 58; nghiên cứu vòng 58 về kiểm soát chất lượng hồ sơ phục hồi
    chức năng theo khung ICF, phân biệt năng lực với thực hiện, mục
    tiêu SMART, kế hoạch trị liệu đa chuyên khoa, thang đo kết cục,
    an toàn té ngã, bàn giao/chuyển tuyến có xác nhận và tái hòa nhập
    cộng đồng) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Web-checker vòng 58 BLOCKED-RAM 0/46, chưa chạy được lượt nào, nên
    menu sau S1 vòng 57 chưa xác nhận live và toàn bộ nợ live cũ còn
    nguyên; web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ, chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền, nên lát S6 vòng 68 không tự nhận nợ live vòng 58 đã
    đóng, không tự nhận menu đã xác nhận. Web-checker vòng 68 phải hồi
    quy live: menu sau S1 vòng 57 (đăng nhập trực tiếp xin menu đúng
    vai trò của chính mình qua getMenuList, operator lệch/thiếu userId
    thì fail-closed, khoa phê duyệt dot1402 đúng người hoặc chặn rõ
    trước mọi ghi), token EMR chốt sub_code và hủy token mới hỏng,
    TinNhanClient và BllxTree chi tiết fallback có dấu,
    UserSelectorClient thông báo xác nhận thành công, nhãn ô kiểm có
    viền hover/focus Highlight ở forced-colors, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn
    bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả;
    parent chốt, không suy từ guard unit hay test mức mã nguồn.

32. **Nợ live vòng 59, chờ web-check vòng 68:** các lát vòng 59 đã merge vào
    nền `c98efe757` (S1 bổ sung mock withSessionRefresh cho 6 fixture cũ,
    chỉ mức test; S2 StaffByDuty và SsoAdminGrids nameLabel fallback
    tiếng Việt có dấu, trim đếm; S3 a11y nút lọc đơn xin có ngữ cảnh và
    lý do khóa nút In hồ sơ; S4 chặn URI otpauth TOTP/HOTP trần trong
    secret-guard/strip, strip giữ issuer/label; S5 viền hover/focus nhãn
    ô kiểm ở prefers-contrast (globals.css); S6 kiểm kê vòng 59; nghiên
    cứu vòng 59 về kiểm soát chất lượng hồ sơ truyền máu chuyên sâu: chỉ
    định theo ngưỡng hemoglobin, định nhóm và máu chéo, đồng thuận và từ
    chối từng chế phẩm, truy vết túi máu hai chiều người hiến và người
    nhận, giám sát phản ứng, hoàn trả và hủy chế phẩm, khép kín kết cục
    từng đơn vị) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Web-checker vòng 58 BLOCKED-RAM 0/46, chưa chạy được lượt nào, và
    web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ, nên menu sau S1
    vòng 57 chưa xác nhận live (đăng nhập trực tiếp xin menu đúng vai trò
    của chính mình qua getMenuList, operator lệch/thiếu userId thì
    fail-closed, khoa phê duyệt dot1402 đúng người hoặc chặn rõ trước mọi
    ghi) và toàn bộ nợ live cũ còn nguyên; chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền, nên lát S6
    vòng 61 không tự nhận nợ live vòng 59 đã đóng, không tự nhận menu đã
    xác nhận, không tự nhận khoản nợ live đã đóng. Web-checker vòng 68
    phải hồi quy live: menu sau S1 vòng 57, StaffByDuty và SsoAdminGrids
    nameLabel fallback có dấu, nút lọc đơn xin có ngữ cảnh, lý do khóa
    nút In hồ sơ, nhãn ô kiểm viền hover/focus ở prefers-contrast, màn
    chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual
    15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết
    quả; parent chốt, không suy từ guard unit hay test mức mã nguồn.

33. **Nợ live vòng 60, chờ web-check vòng 68:** các lát vòng 60 đã merge vào
    nền `c98efe757` (S1 sửa assertion cũ quét guard prepare dùng chung và
    thêm test hành vi vai trò/menu session-refresh, chỉ mức test; S2
    ChamDiem/HangMuc ô bảng hết fmt() trần, fallback tiếng Việt có dấu và
    trim đệm; S3 a11y DonXin thu lại Label-in-Name khi bận và lý do khóa
    phê duyệt, ToanVanHoSo focus không rơi body khi tải lại; S4 chặn khóa
    bí mật Stellar StrKey trần trong secret-guard/strip; S5 tắt viền
    hover/focus nhãn ô kiểm khi in (globals.css); S6 kiểm kê vòng 60;
    nghiên cứu vòng 60 về kiểm soát chất lượng hồ sơ nội soi tiêu hóa: chỉ
    định và chuẩn bị, an thần, mức hoàn thành và ảnh mốc giải phẫu, phát
    hiện và cắt tổn thương, sinh thiết khép kín giải phẫu bệnh, tái xử lý
    ống soi truy vết được, biến chứng và khoảng theo dõi sau nội soi) mới
    có bằng chứng mức mã nguồn và guard unit tại nền. Web-checker vòng 58
    BLOCKED-RAM 0/46, chưa chạy được lượt nào, web-checker vòng 59 chờ RAM
    bị đóng trước khi trả nợ và tại nền vòng 68 vẫn chưa có tài liệu kết
    quả web-check vòng 60 trong `docs/`, nên menu sau S1 vòng 57 chưa xác
    nhận live (đăng nhập trực tiếp xin menu đúng vai trò của chính mình
    qua getMenuList, operator lệch/thiếu userId thì fail-closed, khoa phê
    duyệt dot1402 đúng người hoặc chặn rõ trước mọi ghi) và toàn bộ nợ
    live cũ còn nguyên; lát S6 vòng 68 không tự nhận nợ live vòng 60 đã
    đóng, không tự nhận menu đã xác nhận, không tự nhận khoản nợ live đã
    đóng. Web-checker vòng 68 phải hồi quy live: menu sau S1 vòng 57,
    ChamDiem/HangMuc ô bảng fallback có dấu và trim đệm, DonXin
    Label-in-Name khi bận và lý do khóa phê duyệt, ToanVanHoSo focus
    không rơi body khi tải lại, nhãn ô kiểm tắt viền hover/focus khi in,
    màn chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44
    (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo
    riêng kết quả; parent chốt, không suy từ guard unit hay test mức mã
    nguồn.

34. **Nợ live vòng 61, build nền vòng 60 FAIL cú pháp DonXinClient đã sửa ở
    S7 vòng 61, chờ rebuild xác nhận của web-checker vòng 68:** các lát
    vòng 61 đã merge vào nền `c98efe757` (S1 menu lùi organizeId khi thiếu
    topOrganizeId, cả hai thiếu/trắng thì 401 fail-closed; S2
    DonXin/PatientSearch cellValueNode qua nameLabel, fallback tiếng Việt
    có dấu; S3 a11y BllxTree một cây render vùng sống luôn mounted, thu
    lại không rơi focus body, đóng chi tiết nút mở đã tháo thì về ô tìm;
    S4 chặn secret tách field/mảng mảnh trong secret-guard/strip; S5
    textarea chỉ kéo dọc, nút lịch/xóa gốc có con trỏ pointer
    (globals.css); S6 kiểm kê vòng 61; nghiên cứu vòng 61 về kiểm soát
    chất lượng hồ sơ lọc máu thận nhân tạo đào sâu: chỉ định, đường vào
    mạch máu, liều lọc Kt/V, kiểm soát nhiễm khuẩn HBV và HCV, biến chứng
    trong lọc, bàn giao và kết cục; S7 chuyển comment JSX ra ngoài ngoặc
    ternary DonXinClient, thêm guard cú pháp) mới có bằng chứng mức mã
    nguồn và guard unit tại nền. Build nền vòng 60 FAIL cú pháp
    DonXinClient đã sửa ở S7 vòng 61 và bản sửa đã merge vào nền
    `c98efe757`, nhưng tại nền chưa có bằng chứng rebuild xác nhận trên
    nền đã merge; rebuild xác nhận thuộc web-checker vòng 68 nên lát S6
    vòng 68 không tự nhận khoản nợ build này đã đóng. Live vòng 61 ghi
    PARTIAL 46/46 sau sửa cục bộ: 46/46 đạt được sau sửa cục bộ trong lượt
    live vòng 61, không phải bằng chứng rebuild/web-check trên nền
    `c98efe757` đã merge, và tại nền vẫn chưa có tài liệu kết quả
    web-check vòng 62 trong `docs/`, nên không tự nhận nợ live vòng 61 đã
    đóng, không tự nhận menu đã xác nhận, không tự nhận khoản nợ live đã
    đóng. Web-checker vòng 68 phải rebuild xác nhận build xanh trên nền đã
    merge rồi hồi quy live: menu lùi organizeId khi thiếu topOrganizeId và
    cả hai thiếu/trắng 401 fail-closed, DonXin/PatientSearch fallback
    tiếng Việt có dấu, BllxTree vùng sống luôn mounted và focus không rơi
    body, textarea chỉ kéo dọc và nút lịch/xóa gốc con trỏ pointer, màn
    đơn xin `/don-xin` sau sửa cú pháp DonXinClient, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn bộ
    hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent chốt,
    không suy từ guard unit hay test mức mã nguồn.

35. **Nợ live vòng 62, chờ web-check vòng 68:** các lát vòng 62 đã merge vào
    nền `c98efe757` (S1 qc routes và chọn cơ sở chuẩn hóa tổ chức phiên
    như menu vòng 61, bỏ fallback demo, cả hai thiếu thì 401 fail-closed;
    S2 ManageBrowse/SysConfig/DRG hết fmt trần, nameLabel trim và
    fallback tiếng Việt có dấu; S3 a11y nút Thử lại
    ChamDiem/HangMuc/TinNhan Label-in-Name khi bận; S4 chặn seed/khóa
    riêng hex có ngữ cảnh khóa trong secret-guard/strip/schema; S5 nút
    chính nền xanh trực tiếp theo Highlight ở forced-colors
    (globals.css); S6 kiểm kê vòng 62; nghiên cứu vòng 62 về kiểm soát
    chất lượng hồ sơ đột quỵ cấp: mốc thời gian vàng, tiêu sợi huyết và
    lấy huyết khối, đơn vị đột quỵ, dự phòng thứ phát, sàng lọc nuốt
    trước ăn uống đường miệng, điểm NIHSS thành phần, bàn giao và kết
    cục chín mươi ngày theo Rankin sửa đổi) mới có bằng chứng mức mã
    nguồn và guard unit tại nền. Tại nền vòng 68 vẫn chưa có tài liệu
    kết quả web-check vòng 62 trong `docs/`, nên lát S6 vòng 68 không tự
    nhận nợ live vòng 62 đã đóng, không tự nhận menu đã xác nhận và
    không tự nhận khoản nợ live đã đóng. Web-checker vòng 68 phải hồi
    quy live: qc routes và chọn cơ sở chuẩn hóa tổ chức phiên, bỏ
    fallback demo, cả hai thiếu thì 401 fail-closed (không hiện dữ liệu
    demo thay lỗi, không xin dữ liệu theo tổ chức người khác),
    ManageBrowse/SysConfig/DRG fallback tiếng Việt có dấu và trim đệm,
    nút Thử lại ChamDiem/HangMuc/TinNhan Label-in-Name khi bận, nút
    chính nền xanh trực tiếp theo Highlight ở forced-colors, màn chọn
    người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15)
    cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết
    quả; parent chốt, không suy từ guard unit hay test mức mã nguồn.

36. **Console mờ Hồ sơ QC, chưa rõ nguồn, chưa xác minh live:** tồn đọng
    console mờ ở màn Hồ sơ QC chưa rõ nguồn, chưa xác minh live (chưa xác định được là chữ/
    nhãn bị mờ thiếu tương phản hay cảnh báo/lỗi console trình duyệt,
    hay nguyên nhân khác) được ghi nhận để web-checker vòng 68 xác minh
    live trên máy
    tính và điện thoại (chữ/nhãn Hồ sơ QC có bị mờ, thiếu tương phản hay
    console trình duyệt có cảnh báo/lỗi liên quan hay không), chụp bằng
    chứng và báo riêng kết quả. Lát S6 vòng 68 không đăng nhập, không
    kiểm tra live nên không tự nhận tồn đọng này đã đóng, không tự suy
    nguyên nhân và không đổi trạng thái mục nào trong ma trận vì nó;
    nếu xác minh là lỗi thật thì lát code sửa và hồi quy lại, parent
    chốt. Tồn đọng này đi cùng các residual trung thực khác: screen-reader
    BLOCKED, nhãn menu DB không dấu, ZZFAKE phải về zero trước
    production và phiên BFF liên cổng chưa hủy chéo.
37. **Nợ live vòng 63, live PARTIAL do build fail type `hexSeedMaterial`,
    parent đã sửa ở `51a830738`, chờ rebuild xác nhận ở web-check vòng
    67:** các lát vòng 63 đã merge vào nền (S1 guard tổ chức residual
    401 fail-closed bỏ fallback demo envelope dịch vụ; S2 truy vết
    JSHandle@object, trim nhãn menu/toàn văn hồ sơ; S3 a11y
    SsoAdminGrids vùng sống luôn mounted, placeholder Label-in-Name,
    aria-busy form/lưới/phân trang; S4 chặn share mnemonic SLIP-0039
    trần trong secret-guard/strip; S5 màu/nền hover và viền active
    không in lên giấy; S6 kiểm kê vòng 63; nghiên cứu vòng 63 về chất
    lượng hồ sơ tâm thần, nguy cơ tự sát, pháp lý bắt buộc chữa bệnh,
    cưỡng chế ít hạn chế và kế hoạch an toàn) mới có bằng chứng mức mã
    nguồn và guard unit tại nền. Lượt live vòng 63 chỉ đạt PARTIAL vì
    build FAIL lỗi type `hexSeedMaterial` trong
    `src/lib/strip-payload.ts`; parent đã sửa ở `51a830738` nhưng
    rebuild xác nhận build xanh chưa có bằng chứng tại nền và thuộc
    web-checker vòng 68, kèm hồi quy live toàn bộ 46 lượt cùng các thay
    đổi vòng 63 và toàn bộ nợ live cũ. Tại nền vòng 68 vẫn chưa có tài
    liệu kết quả web-check vòng 63 trong `docs/`, nên lát S6 vòng 68
    không tự nhận nợ live vòng 63 đã đóng, không tự nhận build đã xanh
    và không tự nhận menu đã xác nhận; parent chốt, không suy từ guard
    unit hay test mức mã nguồn. Kèm tồn đọng console mờ Hồ sơ QC chưa rõ
    nguồn (residual 36), phiên BFF liên cổng chưa hủy chéo (residual
    19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải
    về zero trước production.

38. **Nợ live vòng 64, chưa trả, chờ web-check vòng 68:** các lát
    vòng 64 đã merge vào nền `c98efe757` (S1 envelope dịch vụ thiếu tổ
    chức fail-closed tại lib, trừ chọn cơ sở theo userId; S2
    BlockedPanel/OrgSwitchList/HangMucTypes hết đệm và gạch trần,
    fallback tiếng Việt có dấu; S3 a11y DrgGroupForm placeholder vào
    tên truy cập, giữ focus khi chạy lại hàng loạt; S4 chặn mnemonic
    Electrum trần trong secret-guard/strip; S5 tắt vệt chạm mặc định
    ngoài mẫu 3 trên điều khiển tương tác (globals.css); S6 kiểm kê
    vòng 64; nghiên cứu vòng 64 về kiểm soát chất lượng hồ sơ quản lý
    kháng sinh và dược lâm sàng) mới có bằng chứng mức mã nguồn và
    guard unit tại nền. Tại nền vòng 68 chưa có tài liệu kết quả
    web-check vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả;
    khoản nợ này chờ web-check vòng 68 cùng toàn bộ nợ live cũ ở
    residual 12, nhưng tài liệu tại nền chưa có bằng chứng kết quả nên
    lát S6 vòng 68 không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng, không tự
    nhận menu đã xác nhận và không tự nhận khoản nợ live đã đóng.
    Web-checker vòng 68 phải hồi quy live: envelope dịch vụ thiếu tổ
    chức fail-closed (không hiện dữ liệu demo thay lỗi, chọn cơ sở
    theo userId vẫn chạy), BlockedPanel/OrgSwitchList/HangMucTypes
    hết đệm và gạch trần trên máy tính và điện thoại, DrgGroupForm
    placeholder vào tên truy cập và giữ focus khi chạy lại hàng loạt,
    vệt chạm mặc định ngoài mẫu 3 đã tắt, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng
    toàn bộ hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả;
    parent chốt, không suy từ guard unit hay test mức mã nguồn. Kèm
    tồn đọng console mờ Hồ sơ QC chưa rõ nguồn (residual 36), phiên
    BFF liên cổng chưa hủy chéo (residual 19), screen-reader BLOCKED,
    nhãn menu DB không dấu và ZZFAKE phải về zero trước production.

39. **Nợ live vòng 65, chưa trả, chờ web-check vòng 68:** các lát
    vòng 65 đã merge vào nền `c98efe757` (S1 `getMenuListbyAppId`
    fail-closed tổ chức/danh tính tại lib, cập nhật assertion vòng 12;
    S2 StaffByDuty/SsoAdminGrids hết gạch trần, tên khoa placeholder
    không chặn mã khoa; S3 a11y ToanVanHoSo vùng sống luôn mounted, nút
    Thử lại Label-in-Name khi bận; S4 chặn mnemonic Polyseed trần trong
    secret-guard/strip; S5 con trỏ pointer cho select và nút tăng/giảm ô
    số (globals.css, residual vòng 61); S6 kiểm kê vòng 65; nghiên cứu
    vòng 65 về kiểm soát chất lượng hồ sơ tim mạch can thiệp và đặt stent
    mạch vành: chỉ định và tính phù hợp, đồng thuận có thông tin, chống
    đông và kháng kết tập tiểu cầu kép, biến chứng và tổn thương thận do
    thuốc cản quang, thuốc ra viện, theo dõi và tái nhập viện) mới có
    bằng chứng mức mã nguồn và guard unit tại nền. Tại nền vòng 68 chưa
    có tài liệu kết quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên
    nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả; các khoản nợ này chờ
    web-check vòng 68 cùng toàn bộ nợ live cũ ở residual 12, nhưng tài liệu
    tại nền chưa có bằng chứng kết quả nên lát S6 vòng 68 không tự nhận
    nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng, không tự nhận menu đã xác nhận
    và không tự nhận khoản nợ live đã đóng. Web-checker vòng 68 phải hồi
    quy live: menu theo ứng dụng fail-closed tổ chức/danh tính (không xin
    menu theo tổ chức hay vai trò người khác, thiếu tổ chức thì chặn rõ
    thay vì hiện dữ liệu demo), StaffByDuty/SsoAdminGrids hết gạch trần
    và tên khoa placeholder không chặn mã khoa trên máy tính và điện
    thoại, ToanVanHoSo vùng sống luôn mounted và nút Thử lại
    Label-in-Name khi bận, con trỏ pointer cho select và nút tăng/giảm ô
    số, màn chọn người dùng `/nguoi-dung/chon` sau sửa build S7 vòng 44
    (residual 15) cùng toàn bộ hồi quy live còn nợ ở residual 12, rồi báo
    riêng kết quả; parent chốt, không suy từ guard unit hay test mức mã
    nguồn. Kèm tồn đọng console mờ Hồ sơ QC chưa rõ nguồn (residual 36),
    phiên BFF liên cổng chưa hủy chéo (residual 19), screen-reader
    BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero trước
    production.

40. **Nợ live vòng 66, chưa trả, chờ web-check vòng 68:** các lát
    vòng 66 đã merge vào nền `c98efe757` (S1 enrich
    `BuildLoginStatusOpr` đối chiếu tổ chức phiên fail-closed, tập mã tổ
    chức của operator enrich phải giao với tập mã tổ chức của phiên, lệch
    hẳn hoặc thiếu cả hai thì trả null để caller fail-closed, không dùng
    vai trò/khoa của cơ sở khác dưới envelope tổ chức phiên; S2 Shell và
    ToanVanHoSo hết gạch trần chân fallback qua nameLabel; S3 a11y
    PatientSearch placeholder vào tên truy cập, vùng status đang tải luôn
    mounted, cứu focus khi tải lại; S4 chặn mnemonic Monero legacy trần
    trong secret-guard/strip; S5 chặn cuộn chuỗi đúng trục cho bảy khung
    cuộn nội dung (globals.css); S6 kiểm kê vòng 66; nghiên cứu vòng 66 về
    kiểm soát chất lượng hồ sơ kiểm soát nhiễm khuẩn và giám sát nhiễm
    khuẩn bệnh viện: định nghĩa ca bệnh có phiên bản, mẫu số ngày thiết bị
    đối soát được, gói phòng ngừa toàn bộ hoặc không, vệ sinh tay theo năm
    thời điểm, cách ly và vi khuẩn đa kháng, nhiễm khuẩn vết mổ sau ra
    viện, cụm ca và dịch) mới có bằng chứng mức mã nguồn và guard unit tại
    nền. Tại nền vòng 68 chưa có tài liệu kết quả web-check vòng 64, vòng 65
    hay vòng 66 trong `docs/`, nên nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa
    trả; rebuild xác nhận sửa type `hexSeedMaterial` chưa chạy live (residual
    37) và console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh live (residual
    36). Lát S6 vòng 68 không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67
    đã đóng, không tự nhận build đã xanh, không tự nhận menu đã xác nhận và
    không tự nhận khoản nợ live đã đóng. Web-checker vòng 68 phải rebuild
    xác nhận build xanh rồi hồi quy live: enrich đối chiếu tổ chức phiên
    fail-closed (operator lệch tổ chức phiên hoặc thiếu cả hai mã tổ chức
    thì chặn rõ, không xin menu theo vai trò/khoa cơ sở khác), Shell và
    ToanVanHoSo fallback tiếng Việt có dấu trên máy tính và điện thoại,
    PatientSearch placeholder vào tên truy cập, vùng status đang tải và cứu
    focus khi tải lại, chặn cuộn chuỗi đúng trục không bẫy cuộn dọc của
    trang, console mờ Hồ sơ QC xác minh live, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn bộ
    hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent chốt,
    không suy từ guard unit hay test mức mã nguồn. Kèm tồn đọng phiên BFF
    liên cổng chưa hủy chéo (residual 19), screen-reader BLOCKED, nhãn menu
    DB không dấu và ZZFAKE phải về zero trước production.

41. **Nợ live vòng 67, chưa trả, chờ web-check vòng 68:** các lát
    vòng 67 đã merge vào nền `c98efe757` (S1 enrich `BuildLoginStatusOpr`
    lệch cơ sở anh em khi phiên có organizeId cụ thể thì fail-closed, không
    dùng vai trò/khoa của cơ sở anh em dưới envelope tổ chức phiên; S2
    ChamDiem/HangMuc/TinNhan hết gạch trần placeholder chặn fallback,
    fallback tiếng Việt có dấu; S3 a11y cứu focus khi tải lại
    ManageBrowse/DonXin và vùng status đang tải DonXin; S4 chặn mnemonic
    Algorand Algo25 trần fail-closed trong secret-guard/strip; S5 hàng bảng
    bấm được `tr.cursor-pointer` không chờ double-tap phóng to, touch-action
    manipulation (globals.css); S6 kiểm kê vòng 67; nghiên cứu vòng 67 về
    kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời: nhận diện nhu
    cầu và mục tiêu chăm sóc, nguyện vọng và người đại diện, kiểm soát triệu
    chứng và thuốc dự phòng, kế hoạch những ngày cuối, bàn giao về nhà và hỗ
    trợ gia đình sau tử vong) mới có bằng chứng mức mã nguồn và guard unit
    tại nền. Tại nền vòng 68 chưa có tài liệu kết quả web-check vòng 64,
    vòng 65, vòng 66 hay vòng 67 trong `docs/`, nên nợ live vòng 64, vòng
    65, vòng 66 và vòng 67 chưa trả; web-check vòng 68 đang chạy song song
    với lát này, tài liệu tại nền chưa có bằng chứng kết quả nên lát S6 vòng
    68 không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng,
    không tự nhận build đã xanh, không tự nhận menu đã xác nhận và không tự
    nhận khoản nợ live đã đóng. Web-checker vòng 68 phải hồi quy live:
    enrich lệch cơ sở anh em khi phiên có organizeId cụ thể thì fail-closed
    (không xin menu theo vai trò/khoa cơ sở anh em), ChamDiem/HangMuc/TinNhan
    fallback tiếng Việt có dấu trên máy tính và điện thoại, cứu focus khi tải
    lại ManageBrowse/DonXin và vùng status đang tải DonXin, hàng bảng bấm
    được không chờ double-tap phóng to trên điện thoại, màn chọn người dùng
    `/nguoi-dung/chon` sau sửa build S7 vòng 44 (residual 15) cùng toàn bộ
    hồi quy live còn nợ ở residual 12, rồi báo riêng kết quả; parent chốt,
    không suy từ guard unit hay test mức mã nguồn. Kèm tồn đọng console mờ Hồ
    sơ QC chưa rõ nguồn (residual 36), phiên BFF liên cổng chưa hủy chéo
    (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE
    phải về zero trước production.

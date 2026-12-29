# Checklist GO/NO-GO và kiểm kê ảnh dự phòng demo tối 30/12/2026 — web-base-hosp (dot-3257)

Tài liệu này là bản chốt lại trên cơ sở V2.2 `4d64fcd42` cho buổi
giới thiệu tối 2026-12-30 của portal đầu tiên `web-base-hosp`,
thay thế chốt `docs/demo-gonogo-screenshots-dot3250.md` (cơ sở cũ
`7f3379bbf`) bằng trạng thái mới nhất đo trong slice này: lượt
web-check final24 trên cơ sở `7f3379bbf` kết thúc GATE_FAIL bộ
nhớ (đỉnh 1280 MB dưới cổng 1400 MB sau 1215 giây chờ, không hạ
cổng) nên không dựng lại, 0 lần đăng nhập, 0 POST, thư mục ảnh
final24 demo16 vẫn trống 0 PNG; bằng chứng trực tiếp gần nhất
vẫn là final23 tại cơ sở `9b8077b78` đạt mọi mục kiểm được trừ
phiên rảnh (idle) mười hai phút bị máy ảo khởi động lại cắt ở
khoảng sáu tới bảy phút nên chưa đóng, và bộ ảnh dự phòng chính
thức vẫn là bộ final23 32/32 kiểm kê lại thật trên đĩa ngày
2026-12-29 với băm không đổi. Cơ sở `4d64fcd42` chưa có lượt
web-check trực tiếp trọn vòng. Kịch bản sáu chặng theo
`docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`, bản rà soát
tập dượt mới nhất `docs/kich-ban-demo-ra-soat-dot3245.md`, sổ
pilot theo `docs/pilot100-tracker.md`, kiểm tra chỉ đọc ZZFAKE
theo `docs/zzfake-verify-readonly-dot3251.md`, residual pilot
theo `docs/pilot-residual-production-dot3249.md`, đếm kiểm thử
theo `docs/test-deploy-matrix.md`. Người giới thiệu cầm bản chốt
mới nhất này kèm kịch bản, không cầm nhầm chốt dot-3250, residual
dot-3242 hay bản rà soát dot-3238 đã bị thay thế. Slice dot-3257
chỉ thêm tài liệu này và khóa test của nó: không dựng bản mới,
không đăng nhập, không gửi dữ liệu ghi, không sửa nghiệp vụ,
không chuyển sang portal khác, bảy API portal khác và Sett.API
giữ tắt, HO71 không đụng. Worktree thưa riêng
`dot-3257-demo-gonogo` từ V2.2 `4d64fcd42`.

## Kết luận: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** chỉ khi mọi điều kiện bắt
buộc sát giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp trên
bản sẽ trình diễn, gồm phiên rảnh mười hai phút chạy lại trọn vẹn
mà final23 chưa đóng được. Đây là GO cho buổi giới thiệu portal
đầu tiên, không phải GO vận hành thật tại bệnh viện.

Đồng thời là **NO-GO cho các tuyên bố sau**, bất kể buổi demo chạy
tốt đến đâu:

- NO-GO tuyên bố pilot đạt tuyệt đối: sổ còn một vòng PASS* ở
  vòng 11, không nói tròn thành đạt hết.
- NO-GO tuyên bố dùng thật ngay: chưa có dữ liệu bệnh viện thật,
  chưa đào tạo và nghiệm thu với nhân viên thật, dữ liệu mẫu
  ZZFAKE chưa dọn về không trước go-live.
- NO-GO trình diễn màn phụ thuộc Sett.API hoặc danh mục nhà cung
  cấp như dữ liệu thật: hai tồn đọng này ghi rõ ở mục residual,
  ngoài sáu chặng.
- NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live trên
  bản demo hiện hành: chặng thông báo chỉ đọc danh sách, không
  gửi thật.
- NO-GO tuyên bố final23 đã PASS trọn vòng gồm idle, bản của cơ
  sở `4d64fcd42` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh
  final23 là ảnh của chính cơ sở `4d64fcd42`: final23 tại cơ sở
  `9b8077b78`, BUILD_ID `UlOEatx3vx4ZC37AnAG1b`, đạt mọi mục kiểm
  được nhưng idle bị reboot cắt ở khoảng sáu tới bảy trên mười
  hai phút nên chưa phải PASS trọn vòng; lượt final24 trên cơ sở
  `7f3379bbf` GATE_FAIL bộ nhớ nên 0 lần đăng nhập, 0 POST và
  thư mục final24 demo16 trống 0 PNG, không đóng được mục nào;
  phần chênh từ `9b8077b78` tới cơ sở này chưa có lượt web-check
  trực tiếp trọn vòng nào đóng.

Nếu một điều kiện bắt buộc không đạt, quyết định hạ xuống **GO chỉ
bằng bộ ảnh dự phòng 32/32** (nói rõ là ảnh chụp trước, đúng slug,
đúng thứ tự sáu chặng) khi bộ ảnh mở được ngoại tuyến; thiếu cả
đường trực tiếp lẫn bộ ảnh thì **NO-GO hoãn buổi giới thiệu**.
Không che lỗi bằng dữ liệu mẫu, không đăng nhập thử lại nhiều
lần, không chạy cleanup hay seed sát giờ demo, không bật thêm dịch
vụ ngoài phạm vi chỉ để làm đẹp con số khi chưa kiểm tra lại trực
tiếp.

## Trạng thái thật tại cơ sở 4d64fcd42

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 99+1+0 = 100**, tức 99 vòng PASS
  sạch, 1 vòng PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng trong cơ sở dữ liệu trình diễn, và 0 vòng FAIL.
  PASS* không phải PASS sạch và không được nâng khống; chưa đạt
  100/100 sạch.
- **Bằng chứng trực tiếp gần nhất là final23 tại `9b8077b78`, đạt
  mọi mục kiểm được trừ idle bị reboot cắt:** cổng bộ nhớ đạt
  1626 MB sau 45 giây chờ (cổng 1400 MB không hạ), dựng heap 1536
  thành công BUILD_ID `UlOEatx3vx4ZC37AnAG1b` thay BUILD_ID
  `PcrNIT7CuFQorkSDjJh1k` của final22, staging 3533 khỏe
  (`/api/health` và `/login` đều 200, một asset tĩnh 200), đúng
  một lần đăng nhập demo thành công lần đầu lúc 15:50:46 ICT ngày
  2026-12-29, tài khoản không bị khóa trước lẫn sau reboot, 36 họ
  máy tính 36/36 và điện thoại 36/36 (tràn ngang tối đa 0, lỗi
  console 0, ảnh vỡ 0, HTTP 200 cả 72 lượt, ký tự Trung Quốc 0 ở
  cả hai kích thước theo quét final23), demo sáu chặng 6/6 với 22
  màn, demo16 32/32, retest vòng 61 đạt 8/8 và vòng 100 đạt
  68/68, validation invalid-before-save đạt, POST ghi của giao
  diện gửi đi bằng 0 (khóa liên động chặn 12 POST `/api/thong-bao`
  tự động của giao diện), write âm tính ZZFAKE đều bị từ chối và
  0 write thành công, đếm 22 bảng trước bằng sau (13, 11, 161,
  10, 214, 219, 93, 5854, 1925, 12, 4, 19, 3, 5, 20, 4, 5, 18,
  48, 4, 27, 58). Idle mười hai phút không hoàn thành: bắt đầu
  15:57:01 ICT, máy ảo khởi động lại khoảng 16:03 tới 16:04 ICT
  khi idle mới chạy khoảng sáu tới bảy phút, không đăng nhập lần
  hai, staging 3533 tắt do reboot, nên final23 không chứng minh
  được phiên sau mười hai phút và mục idle phải chạy lại trọn vẹn
  ở lượt sau. Quét ký tự Trung Quốc bằng 0 của final23 khác ghi
  nhận 12 ký tự của final22; slice này không tự đóng residual tên
  tổ chức mẫu vì residual dot-3249 chưa đóng và parent phải đối
  chiếu, không tuyên bố hiển thị đã sạch tuyệt đối.
- **Lượt final24 trên cơ sở `7f3379bbf` là GATE_FAIL bộ nhớ,
  không phải bằng chứng đạt:** chờ cổng bộ nhớ 1215 giây, đỉnh
  RAM available 1280 MB, trung vị 566 MB, cuối lượt chờ khoảng
  222 MB và lúc đóng vòng 171 MB, đều dưới cổng 1400 MB không
  hạ; không dựng lại, BUILD_ID vẫn là `UlOEatx3vx4ZC37AnAG1b`
  của final23 tại `9b8077b78`, 0 lần đăng nhập, 0 POST, staging
  3533 không khởi động, thư mục ảnh final24 demo16 trống 0 PNG,
  đếm 22 bảng không lấy. Final24 không đóng idle, không thay bộ
  ảnh final23 và không chứng minh gì cho cơ sở `4d64fcd42`;
  lượt sau phải chờ cửa sổ RAM available đạt cổng rồi dựng lại,
  đăng nhập đúng một lần, kiểm 36 họ hai kích thước, demo16
  32/32, validation và idle mười hai phút trọn vẹn.
- **Lịch sử trước final23 nói thẳng, không dùng thay final23:**
  final22 tại `4b37c4faf` PASS trọn vòng gồm idle mười hai phút
  với cổng 1487 MB ngay mẫu đầu, chờ 0 giây và BUILD_ID
  `PcrNIT7CuFQorkSDjJh1k`, bộ ảnh final22 32/32 nay đã bị bộ
  final23 thay thế, không trộn hai bộ; final21 tại `54ca40746`
  PASS trọn vòng gồm idle mười hai phút với cổng 1872 MB sau 30
  giây chờ và BUILD_ID `5arsetB9j0iaFmzgxWBa1`; final20 tại
  `3a0bfb8f5` PASS trọn vòng với cổng 1550 MB và BUILD_ID
  `3usXdO3f9QQV0CiFXnCfl`; final19 tại `12b78d09e` PASS trọn
  vòng với cổng 1679 MB và BUILD_ID `gKVpRvoFxOjFOE3rVjrF3`;
  final18 tại `bebe193d9` là PARTIAL vì máy ảo khởi động lại cắt
  giữa demo16 ở 19/32 ảnh, cổng 2762 MB, BUILD_ID
  `oawM0Df42r2l8hejb_Ch7`, chưa chạy xong 36 họ, validation và
  idle nên không phải bằng chứng trọn vòng; final16 đỉnh bộ nhớ
  khả dụng 1357 MB dưới cổng 1400 MB không hạ, không dựng lại,
  không đăng nhập lần nào, thư mục ảnh trống. Idle trọn mười hai
  phút gần nhất đã chứng minh là final22 tại `4b37c4faf`, không
  phải final23. Bộ dở dang 19/32 của final18 và thư mục ảnh
  final24 demo16 trống 0 PNG sau GATE_FAIL không phải bộ dự phòng.
  Sát giờ demo vẫn phải khởi động lại staging và kiểm tra lại trên
  bản sẽ trình diễn, không suy ra đạt từ final23 hay final22;
  parent phải đối chiếu báo cáo lượt web-check mới nhất, kể cả
  final24 nếu lượt đó xong, trước khi chốt GO, và nếu một lượt mới
  PASS trọn vòng gồm idle thì bộ ảnh của lượt đó thay toàn bộ bộ
  dự phòng kèm kiểm kê lại băm, không trộn hai bộ.
- **Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở
  `4d64fcd42` lúc kiểm kê:** từ `7f3379bbf` tới cơ sở này đã hợp
  nhất dot-3245, dot-3246, dot-3247, dot-3249, dot-3250 và
  dot-3251 (rà soát tập dượt, planning, dấu tiếng Việt, residual,
  chốt GO/NO-GO, kiểm tra ZZFAKE) và commit đếm kiểm thử final24
  của parent; sổ pilot không đổi trong khoảng này. Khác biệt mã
  nguồn từ `7f3379bbf` tới `4d64fcd42` nói thẳng: 32 tệp trong
  `src` đổi với 276 dòng thêm và 276 dòng xóa, toàn bộ là sửa dấu
  tiếng Việt trong chú thích ở dot-3247, thư mục `public` không
  đổi. Đếm kiểm thử final24 là 938 tệp kiểm thử đơn vị và 6208
  khai báo kiểm thử trong `docs/test-deploy-matrix.md`; đó là đếm
  tĩnh, không phải bằng chứng trực tiếp. Dù vậy tài liệu này
  không tự đánh dấu điều kiện nào đã đạt trên `4d64fcd42`: bản sẽ
  trình diễn phải được dựng lại qua cổng bộ nhớ và kiểm tra trực
  tiếp sát giờ trọn vòng gồm idle, hoặc nếu parent quyết định
  trình diễn trên BUILD_ID final23 thì phải nói đúng cơ sở
  `9b8077b78` của BUILD_ID đó và idle của final23 chưa đóng,
  không nói là bản của `4d64fcd42` đã PASS trọn vòng.
- **Bộ nhớ, đĩa, quota và reboot lúc kiểm kê dot-3257
  (2026-12-29 khoảng 16:36 ICT):** RAM available đo trong slice
  dao động mạnh theo các agent song song, từ 1158 MB tới 1806 MB
  rồi 2950 MB, và final24 vừa GATE_FAIL với đỉnh 1280 MB sau
  1215 giây chờ, nên một mẫu đo trên cổng lúc kiểm kê không bảo
  đảm sát giờ demo còn cửa sổ dựng lại; cổng 1400 MB vẫn phải đo
  lại sát giờ, không hạ cổng, slice này bị cấm dựng lại nên
  không tự chứng minh. Kiểm tra cổng lúc kiểm kê: tám cổng lõi
  1433, 6379, 41142, 7001, 5208, 8015, 8016, 5333 đang mở, còn
  staging 3533, Sett.API 7002 và bảy API portal khác 5320, 5331,
  5332, 5334, 5335, 5336, 5337 đang đóng; staging 3533 không tự
  lên lại sau reboot như final8, final12, final18 và final23 đã
  chứng minh, nên phải kiểm tra và khởi động lại có kiểm soát,
  không suy ra đạt từ tám cổng lõi. Đĩa hệ thống còn khoảng
  51 GB trống nhưng quota workspace đã chạm giới hạn thật trong
  slice dot-3250 khi tạo worktree thưa, nên nhìn dung lượng đĩa
  trống không đủ kết luận còn quota và phải kiểm tra bằng ghi
  thử thật sát giờ. Reboot cắt final12, final18 và idle final23,
  final13, final14, final16 và final24 dừng ở cổng bộ nhớ là sự
  cố thật vừa xảy ra, không phải giả định. Parent cần dọn
  worktree đã hợp nhất theo quy trình an toàn trước giờ demo để
  lấy lại quota và bộ nhớ cho bản dựng và bộ ảnh, không đụng
  HO71.

Câu nói trung thực khi được hỏi về pilot, đọc đúng nguyên văn ý:
“Portal đầu tiên đã qua một trăm vòng pilot demo trực tiếp: chín
mươi chín vòng PASS sạch, một vòng PASS* còn tồn đọng bảng nhà
cung cấp, không còn vòng FAIL trong sổ. Chúng tôi chưa tuyên bố
đạt tuyệt đối; vòng PASS* chỉ đóng khi có dữ liệu nhà cung cấp
thật và kiểm tra lại trực tiếp đạt toàn bộ.”

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `4d64fcd42` với sổ
   pilot 99+1+0, checklist dot-3250, kịch bản dot-3101 và bản rà
   soát dot-3245, kiểm tra ZZFAKE dot-3251, residual dot-3249,
   báo cáo web-check final23 đạt mọi mục trừ idle bị reboot cắt,
   báo cáo final24 GATE_FAIL bộ nhớ 0 lần đăng nhập cùng bộ ảnh
   trên đĩa; không đoán trạng thái từ số vòng.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt GO
   có điều kiện cho sáu chặng, NO-GO cho năm tuyên bố ở trên, sáu
   residual phải nói thẳng kèm câu mẫu, và đường lui bằng bộ ảnh
   final23 32/32 đã kiểm kê lại; bác phương án giấu tên tổ chức
   mẫu, hứa thời gian thực chưa chứng minh live, trình bày dữ
   liệu mẫu là dữ liệu thật, nói bộ ảnh là ảnh của bản hiện
   hành, nói final23 đã PASS trọn vòng gồm idle khi idle bị
   reboot cắt, nói bản `4d64fcd42` đã kiểm tra trực tiếp trọn
   vòng khi chưa có lượt trọn vòng trên cơ sở đó, nói final18
   PARTIAL hay final16 là bằng chứng trọn vòng, dùng bộ ảnh
   final22 đã bị thay thế, bộ dở dang 19/32 của final18 hay thư
   mục ảnh trống làm dự phòng, hoặc bật Sett.API sát giờ mà chưa
   kiểm tra lại trực tiếp.
3. **Development (phát triển):** chỉ thêm checklist này và khóa
   test `tests/unit/dot3257-demo-gonogo-screenshots.test.ts`;
   không chạm sổ pilot, kịch bản, mã nghiệp vụ hay portal khác.
4. **Testing (kiểm thử):** kiểm kê ảnh bằng đọc tiêu đề PNG, kích
   thước, dung lượng và băm SHA-256 từng tệp, không đăng nhập,
   không gửi dữ liệu ghi; khóa test targeted kiểm tra số đếm
   461/461 mục và 99+1+0, đủ mười sáu slug hai kích thước, đủ
   điều kiện bắt buộc sát giờ, đủ sáu residual kèm câu mẫu, đủ
   phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp,
   tài liệu tham chiếu tồn tại thật, không khẳng định sai, không
   ký tự Trung Quốc trong tài liệu, tiếng Việt có dấu.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng
   chứng trực tiếp gần nhất; mục nào chưa có bằng chứng mới thì
   ghi chưa chứng minh, không suy ra đạt từ bản dựng hay test
   targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3257-demo-gonogo`, chờ parent kiểm tra, hợp nhất và đẩy;
   slice không tự hợp nhất, không tự đẩy, không chuyển sang
   portal tiếp theo khi người dùng chưa đồng ý.

## Kiểm kê bộ ảnh dự phòng 32/32 hiện có

Bộ ảnh hiện có nằm ngoài kho mã, tại
`~/workspace/goals/openhis-next-js-portals-and-expo-mobile-app/hidden_files/verify-demo-final23-shots/demo16/`,
chụp trong lượt web-check final23 tại cơ sở `9b8077b78`, BUILD_ID
`UlOEatx3vx4ZC37AnAG1b`, sau một lần đăng nhập thật; lượt đó ghi
nhận mười sáu màn nhân hai kích thước đạt 32/32, không màn trắng,
không bị đá về đăng nhập, không tràn ngang. Đây vẫn là bộ ảnh
mới nhất có đủ ảnh vì thư mục final24 demo16 trống 0 PNG sau
GATE_FAIL. Slice này kiểm kê lại trên đĩa ngày 2026-12-29: đủ
**32/32 tệp**, mười sáu slug, mỗi
slug một bản máy tính 1440×900 và một bản điện thoại 390×844,
tổng dung lượng 4048416 byte; 31/32 tệp trùng băm với bộ final22,
chỉ khác ảnh máy tính `11-thuoc` (198586 byte so với 171570 byte
của final22), chênh ròng đúng dương 27016 byte của tổng. Thư mục
cha `verify-demo-final23-shots/` còn 29 PNG ngoài demo16 và thiếu
hai ảnh after-idle vì reboot cắt idle; 29 ảnh đó không thay bộ dự
phòng 32/32. Bộ dở dang final18 demo16 chỉ có 19/32 tệp và thư mục
final24 demo16 trống 0 PNG sau GATE_FAIL, cả hai không phải bộ dự
phòng. Cột băm là mười hai ký tự đầu của SHA-256 từng tệp để đối
chiếu bản sao ngoại tuyến. Ảnh không đưa vào kho mã; parent giữ bộ
ảnh và sao lưu ngoại tuyến trước giờ demo theo mục chặn ở dưới.

| Slug | Tuyến | Máy tính 1440×900 (byte, băm) | Điện thoại 390×844 (byte, băm) |
|---|---|---:|---:|
| `01-dang-nhap` | `/login` | 93033, `f9dbe1ef5843` | 69544, `d6131008f94b` |
| `02-tong-quan` | `/` | 254074, `3967d5051b04` | 114243, `9b1c208d367a` |
| `03-gioi-thieu` | `/gioi-thieu` | 249873, `71ce99556804` | 118521, `ab3ca0966b88` |
| `04-to-chuc` | `/to-chuc` | 143714, `dbba90cd494c` | 68614, `6722e6546b81` |
| `05-khoa-phong` | `/to-chuc/khoa-phong` | 208658, `8b82416e10dd` | 70020, `21340180e28d` |
| `06-nhan-vien` | `/to-chuc/nhan-vien` | 208438, `a2f6c5e5112d` | 81112, `e92d6867fb05` |
| `07-nguoi-dung` | `/to-chuc/nguoi-dung` | 228463, `20e8a1d2e17a` | 75852, `bfd4f8b2101f` |
| `08-vai-tro` | `/to-chuc/vai-tro` | 140945, `478359470d18` | 55214, `23405d4fd1a0` |
| `09-phan-quyen` | `/to-chuc/phan-quyen` | 95981, `2da9b7d1021e` | 56560, `ba8106c7050d` |
| `10-menu` | `/to-chuc/menu` | 138702, `1ef162ea1555` | 57419, `de0ec72e902e` |
| `11-thuoc` | `/du-lieu-co-ban/thuoc` | 198586, `a4a9830638ca` | 72916, `87696b86713a` |
| `12-chan-doan` | `/du-lieu-co-ban/chan-doan` | 175521, `17954650c49f` | 81868, `de3fd23ccae9` |
| `13-hang-muc-phi` | `/thanh-toan/hang-muc-phi` | 151925, `187c385ed2d7` | 70249, `f055c343f829` |
| `14-giuong-benh` | `/thanh-toan/giuong-benh` | 227825, `64ce1df9c6f5` | 81793, `f0a579722079` |
| `15-thong-bao` | `/thong-bao` | 189505, `b62c64bb1b4e` | 65760, `f7ac5b841aad` |
| `16-hoi-chan` | `/he-thong/tu-van` | 144801, `7ec961b29e3f` | 58687, `3564bc46c56b` |

Giới hạn của bộ ảnh phải nói thẳng: đây là ảnh chụp trước tại cơ
sở `9b8077b78`, không phải ảnh của chính cơ sở `4d64fcd42`; thay
đổi từ đó chỉ là sửa dấu chú thích ở dot-3240 và dot-3247 nên
không đổi hình hiển thị theo mã nguồn, nhưng chưa có ảnh chụp
lại đủ 32/32 trên `4d64fcd42` để chứng minh (final24 trống sau
GATE_FAIL), và khi
trình chiếu bằng ảnh phải nói rõ là ảnh chụp trước, không giả vờ
hệ thống đang chạy trực tiếp. Nếu sát giờ demo có cửa sổ bộ nhớ
đạt cổng và người kiểm tra web chụp lại bộ mới trên bản hiện hành
thì thay toàn bộ bộ ảnh và kiểm kê lại băm; không trộn ảnh cũ và
ảnh mới trong cùng một buổi.

## Điều kiện bắt buộc sát giờ demo (mục chặn)

Mỗi mục chỉ đánh dấu xong khi có bằng chứng thật sát giờ của
parent hoặc người kiểm tra web trên bản sẽ trình diễn. Thiếu một
mục chặn là không GO trực tiếp.

- [ ] **Cổng lõi còn sống:** cơ sở dữ liệu 1433, bộ nhớ đệm 6379,
  máy chủ tệp tĩnh 41142, API nền 7001, đăng nhập tập trung 5208,
  hai dịch vụ lõi 8015 và 8016, API của Base HOSP 5333 và portal
  Next.js 3533 tại `http://127.0.0.1:3533` (đúng địa chỉ số vì
  cookie gắn theo máy chủ). Bảy API portal khác 5320, 5331, 5332,
  5334, 5335, 5336, 5337 và Sett.API 7002 giữ tắt để dành bộ nhớ
  cho đúng portal đầu tiên. Staging 3533 tắt do reboot final23 và
  không tự lên lại sau reboot như final8, final12, final18 và
  final23 đã chứng minh, nên phải kiểm tra và khởi động lại có
  kiểm soát, không suy ra đạt từ tám cổng lõi hay từ final23.
- [ ] **Cổng bộ nhớ khi dựng lại (rebuild gate RAM):** bản đang
  chạy là bản đã kiểm chứng trực tiếp; nếu phải dựng lại trên
  `4d64fcd42` thì bộ nhớ khả dụng tối thiểu 1400 MB với heap
  1536, một bản dựng tại một thời điểm, không hạ cổng, không ép
  dựng dưới cổng, không tạo bộ nhớ ảo khi chưa có quyết định của
  người dùng. Final24 vừa GATE_FAIL trên cơ sở `7f3379bbf` với
  đỉnh 1280 MB sau 1215 giây chờ nên không dựng lại, 0 lần đăng
  nhập; lúc kiểm kê dot-3257 RAM available dao động 1158 MB tới
  2950 MB theo agent song song và slice không dựng lại, một mẫu
  trên cổng không bảo đảm cửa sổ sát giờ. Final16 đỉnh 1357 MB
  dưới cổng nên không dựng lại và không đăng nhập, final22 đạt
  cổng 1487 MB ngay mẫu đầu và PASS trọn vòng gồm idle, final23
  đạt cổng 1626 MB sau 45 giây chờ nhưng idle bị reboot cắt. Sát giờ vẫn phải đo lại
  cổng, dựng kiểm chứng bản sẽ trình diễn và chạy trọn vòng
  web-check (demo16 đủ 32/32, 36 họ hai kích thước, validation,
  idle mười hai phút trọn vẹn) với ngân sách đăng nhập mới, hoặc
  trình diễn trên BUILD_ID final23 và nói đúng cơ sở `9b8077b78`
  cùng idle chưa đóng. Đĩa và quota workspace còn đủ cho buổi
  demo, cho bản dựng và cho bộ ảnh dự phòng; kiểm tra bằng ghi
  thử thật, không chỉ nhìn dung lượng trống, vì quota đã chạm
  ngay trong slice dot-3250 khi tạo worktree thưa ngày
  2026-12-29; đĩa còn khoảng 51 GB trống không chứng minh quota
  đủ cho bản dựng đầy đủ.
- [ ] **Ba mươi sáu họ chức năng đạt trực tiếp:** người kiểm tra
  web mở đủ 36 họ chức năng ở cả máy tính 1440×900 và điện thoại
  390×844 trên bản đang chạy: không màn trắng, không tràn ngang,
  không lỗi chặn thao tác, không bị đá về đăng nhập, tài nguyên
  và biểu tượng tải đủ. Final23 đã đạt mục này tại `9b8077b78`,
  nên bản sẽ trình diễn sát giờ vẫn phải kiểm lại; không lấy kết
  quả final23 thay cho kiểm tra sát giờ khi bản chạy, máy ảo hay
  phiên đã thay đổi. Sáu chặng demo nằm trong lượt kiểm này và
  phải mở trọn vẹn theo đúng thứ tự kịch bản.
- [ ] **Phiên rảnh (idle) đạt trên bản sẽ trình diễn:** final23
  chưa chứng minh được idle mười hai phút vì reboot cắt ở khoảng
  sáu tới bảy phút, idle trọn gần nhất là final22 tại
  `4b37c4faf`, nên bản sẽ trình diễn sát giờ phải để phiên rảnh
  ít nhất mười hai phút không bị đá về đăng nhập, rồi thao tác
  tiếp được ngay; phiên trượt ba mươi phút nên trong mười phút
  kịch bản phải thao tác liên tục, không để màn hình đứng quá lâu
  giữa các chặng. Không dùng idle final22 hay idle dở dang
  final23 để bỏ qua kiểm tra sát giờ.
- [ ] **Đăng nhập an toàn đúng một lần:** đăng nhập đúng một lần
  sát giờ demo bằng tài khoản trình diễn qua
  `http://127.0.0.1:5208`, vào được trang chủ, tài khoản chưa bị
  khóa. Sai một lần là dừng và điều tra, tuyệt đối không thử lại
  liên tục, không tự cập nhật cơ sở dữ liệu để mở khóa; khóa tài
  khoản là NO-GO trực tiếp và chuyển sang bộ ảnh dự phòng.
- [ ] **Bộ ảnh dự phòng 32/32 mở được ngoại tuyến:** sao lưu bộ
  ảnh final23 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với
  máy ảo (máy trình chiếu và một bản rời), mở thử ngoại tuyến đủ
  mười sáu slug hai kích thước trước giờ demo, đối chiếu dung
  lượng hoặc băm khi nghi ngờ bản sao hỏng; ảnh bị đá về trang
  đăng nhập đội lốt màn chức năng tính là chưa đạt. Bộ ảnh là
  đường lui bắt buộc kể cả khi đường trực tiếp đang tốt.
- [ ] **Dữ liệu mẫu khớp sổ:** kiểm tra chỉ đọc ZZFAKE theo
  dot-3251 đã chạy và khớp sổ sáu chặng; người giới thiệu thuộc
  câu nói rõ dữ liệu mẫu từng chặng. Không seed thêm, không
  cleanup sát giờ demo.
- [ ] **Sáu residual đã đọc lại:** người giới thiệu thuộc câu mẫu
  nói thẳng của từng residual ở mục dưới; không mở màn ngoài sáu
  chặng, đặc biệt màn phụ thuộc Sett.API, màn tổ hợp và màn bảng
  nhà cung cấp giả.
- [ ] **Tập dượt trọn mười phút ít nhất một lần,** gồm đường lui
  khi một màn lỗi: tải lại đúng một lần, vẫn lỗi thì nói rõ lỗi,
  chuyển ảnh dự phòng đúng slug và đi tiếp.

Mốc thời gian tối 30/12 để quyết định không bị dồn vào phút cuối:
trước giờ demo hai giờ kiểm cổng lõi, bộ nhớ, quota bằng ghi thử
thật và mở thử bộ ảnh ngoại tuyến; trước một giờ người kiểm tra
web hoàn tất 36 họ hai kích thước, phiên rảnh mười hai phút trọn
vẹn và đăng nhập đúng một lần, parent chốt GO trực tiếp hay GO chỉ
bằng ảnh; trước mười lăm phút đóng băng thay đổi, không dựng lại,
không seed, không cleanup, không bật thêm dịch vụ, chỉ giữ phiên
và bộ ảnh dự phòng sẵn sàng. Quá mốc một giờ mà mục chặn chưa đạt
thì hạ mức GO ngay theo đường lui, không chờ phép màu bộ nhớ hay
reboot tự khỏi.

## Sáu residual phải nói thẳng khi giới thiệu

### Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc, nhưng tên tổ
chức trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức theo
residual dot-3249 chưa đóng (final22 ghi nhận còn 12 ký tự tổng
trên mỗi kích thước ở 36 họ, final23 quét được 0 ký tự ở cả hai
kích thước; hai ghi nhận khác nhau nên slice này không tự đóng
residual và parent phải đối chiếu trước khi tuyên bố sạch), và
trang chủ còn banner ba mục menu chưa hiển thị được vì thiếu nhóm
cha hoặc trang tương ứng. Đây là dữ liệu mẫu của môi trường trình
diễn chờ tên bệnh viện thật, không phải tên bệnh viện thật và
không bịa tên thay thế; không bấm ẩn để che banner. Câu mẫu: “Tên
tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn; tên và
thông tin thật của bệnh viện nhập khi triển khai, và ba mục menu
chưa hiển thị được sẽ khớp lại khi nạp cấu trúc thật.” Không tuyên
bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc cho tới khi dòng
dữ liệu này được thay bằng dữ liệu thật và parent đối chiếu quét
final23. Residual này không chặn GO sáu chặng nếu nói thẳng; nó
chặn tuyên bố hiển thị đã sạch tuyệt đối và chặn go-live với dữ
liệu mẫu.

### Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)

Một số bảng và danh mục của nhà cung cấp vắng trong cơ sở dữ liệu
trình diễn, gồm bảng `xt_mldz` của vòng pilot PASS* vòng 11; lưới
liên quan trả rỗng có kiểm soát kèm ghi chú tiếng Việt, và rỗng
có kiểm soát không phải dữ liệu bảo hiểm y tế thật. Schema các
bảng giả họ ZZFAKE là suy từ thực thể và dịch vụ gốc, không phải
DDL thật của nhà cung cấp. Câu mẫu: “Phần danh mục nhà cung cấp
đang chờ DDL và dữ liệu thật; màn hình nói rõ khi chưa có dữ liệu
thay vì bịa số.” Khi DDL và danh mục thật về phải cleanup họ giả
liên quan rồi kiểm tra trực tiếp lại; lệch schema thì mở lại mục
tương ứng. Không mở màn tổ hợp hay màn bảng nhà cung cấp trong
buổi demo, không hứa đã nối dữ liệu nhà cung cấp thật. Residual
này chặn tuyên bố danh mục đã có dữ liệu thật và chặn go-live
phần liên quan, không chặn GO sáu chặng.

### Residual 3 — Sett.API và bảy API portal khác đang tắt theo lệnh một portal

Sett.API cổng 7002 và bảy API portal khác 5320, 5331, 5332, 5334,
5335, 5336, 5337 đang tắt theo lệnh tập trung một portal để dành
bộ nhớ cho portal đầu tiên, nên các màn phụ thuộc Sett.API, như
đối chiếu nội trú, không trình diễn trực tiếp trong buổi này; màn
nội trú trong portal chỉ suy giảm có kiểm soát, không phải dữ
liệu nội trú thật. Số pilot 99+1+0 không đổi sự thật cấu hình đó
và không được dùng để hứa đã nối Sett thật. Câu mẫu nếu người xem
hỏi về nội trú: “Phân hệ nội trú và thu phí thuộc portal nghiệp
vụ tiếp theo trong lộ trình từng portal một; tối nay chỉ giới
thiệu portal quản trị nền đầu tiên, và dịch vụ thu phí đang tắt
theo lệnh tập trung một portal.” Không bật Sett.API sát giờ chỉ
để làm đẹp buổi demo: muốn trình diễn phần đó phải bật dịch vụ
theo quyết định của parent, kiểm tra lại trực tiếp đúng kịch bản,
đếm dòng không đổi, rồi mới cập nhật tuyên bố. Residual này chặn
trình diễn nội trú phụ thuộc Sett, không chặn GO sáu chặng.

### Residual 4 — Thông báo thời gian thực chưa chứng minh live

Trang thông báo render đạt và danh sách thông báo đọc được, nhưng
đường đẩy thời gian thực chưa chứng minh live trên bản demo hiện
hành trong lượt kiểm cuối, vì kiểm tra không ghi không gửi thông
báo thật, và hub thông báo gốc chưa có xác thực theo residual
dot-3249 nên không mở đường gửi thật trong buổi giới thiệu. Bằng
chứng cũ không thay cho chứng minh trên bản hiện hành. Câu mẫu:
“Tối nay tôi trình diễn đọc thông báo và hội chẩn; không gửi
thông báo thật tới người dùng thật trong buổi giới thiệu.” Chặng
thông báo chỉ đọc danh sách và trạng thái, không gửi thông báo
thật, không hứa tin đẩy tức thì. Muốn tuyên bố thời gian thực đạt
thì parent hoặc người kiểm tra web phải chứng minh trực tiếp
riêng trước giờ demo trên bản hiện hành; chưa có chứng minh đó
thì bỏ tuyên bố, không vì thế mà hoãn toàn buổi nếu các mục chặn
còn lại đạt.

### Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật

Toàn bộ dòng ZZFAKE là dữ liệu giả có đánh dấu rõ, nhập để trình
diễn và kiểm tra; dữ liệu thật chỉ nhập khi lên production. Trước
go-live phải dọn sạch ZZFAKE đếm về không, trừ nhật ký kiểm toán,
và kiểm tra lại trực tiếp sau cleanup. Câu mẫu: “Dữ liệu trên màn
là dữ liệu mẫu có đánh dấu ZZFAKE để giới thiệu luồng; triển khai
thật sẽ nạp dữ liệu của bệnh viện và dọn sạch dữ liệu mẫu trước
khi vận hành.” Không trình bày dòng ZZFAKE là bệnh nhân, nhân
viên hay bảng giá thật; không cleanup sát giờ demo vì cleanup đổi
trạng thái đã kiểm chứng. Residual này chặn go-live và chặn
tuyên bố dữ liệu thật, không chặn demo nếu nói rõ là dữ liệu mẫu.

### Residual 6 — Pilot còn PASS* vòng 11 và chưa nghiệm thu với nhân viên thật

Sổ pilot 99+1+0 chưa phải 100/100 sạch, và portal chưa qua đào
tạo, nghiệm thu với nhân viên thật tại bệnh viện. Câu mẫu: “Đây
là portal đầu tiên để xem và đánh giá; dùng thật cần dữ liệu bệnh
viện thật, đào tạo và nghiệm thu với nhân viên thật, và vòng
PASS* chỉ đóng khi dữ liệu nhà cung cấp thật về rồi kiểm tra lại
trực tiếp đạt.” Residual này chặn tuyên bố sẵn sàng vận hành và
chặn chuyển sang portal tiếp theo khi người dùng chưa đồng ý,
không chặn buổi giới thiệu sáu chặng.

## Phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp

| Tình huống | Quyết định | Đường lui trung thực |
|---|---|---|
| Máy ảo khởi động lại (VM reboot) trước giờ demo, như final12 bị cắt khoảng 11:41 ICT, final18 bị cắt khoảng 13:56 ICT và idle final23 bị cắt khoảng 16:03 tới 16:04 ICT ngày 2026-12-29 | Chờ khôi phục xong rồi kiểm tra lại toàn bộ mục chặn, không suy ra đạt từ trạng thái trước reboot | Kiểm tra cổng lõi 1433, 6379, 41142, 7001, 5208, 8015, 8016, 5333, 3533; staging 3533 không tự lên lại sau reboot như final8, final12, final18 và final23 đã chứng minh, phải khởi động lại có kiểm soát; đăng nhập đúng một lần; kiểm lại 36 họ, phiên rảnh mười hai phút trọn vẹn và sáu chặng. Chưa khôi phục đủ trước giờ demo thì GO chỉ bằng bộ ảnh dự phòng 32/32, thiếu cả ảnh thì NO-GO hoãn |
| Máy ảo khởi động lại giữa buổi demo | Dừng trình diễn trực tiếp ngay, nói rõ sự cố | Chuyển bộ ảnh dự phòng đúng slug đang nói dở và đi tiếp; không đăng nhập lại vội, không hứa khôi phục trong vài phút khi chưa có bằng chứng |
| Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB | NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo | Nếu bản đã kiểm chứng còn chạy và đạt đủ mục chặn thì trình diễn trên bản đó; nếu bản hiện tại chưa kiểm chứng thì GO chỉ bằng bộ ảnh dự phòng 32/32 hoặc NO-GO hoãn. Final16 đỉnh 1357 MB dưới cổng nên không dựng lại và không đăng nhập, final22 đạt cổng 1487 MB ngay mẫu đầu và PASS trọn vòng gồm idle tại `4b37c4faf`, final23 đạt cổng 1626 MB sau 45 giây chờ tại `9b8077b78` nhưng idle bị reboot cắt; final24 GATE_FAIL đỉnh 1280 MB sau 1215 giây chờ trên `7f3379bbf`, 0 lần đăng nhập, 0 POST; lúc kiểm kê dot-3257 RAM available dao động 1158 MB tới 2950 MB theo agent song song và slice bị cấm dựng lại, nên chưa có bản dựng `4d64fcd42` được kiểm chứng trọn vòng lúc kiểm kê; quota workspace cũng đã chạm ngay khi tạo worktree thưa của dot-3250 |
| Bộ nhớ thấp làm portal chậm hoặc lỗi lặp lại sau một lần tải lại | NO-GO trực tiếp cho phần bị ảnh hưởng | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug; lỗi lan nhiều chặng thì chuyển toàn bộ sang bộ ảnh. Chỉ parent quyết định tắt dịch vụ ngoài phạm vi theo đúng tiến trình đã xác minh, không tắt bừa cổng lõi |
| Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng không mở được | NO-GO trình diễn chay không đường lui | Khôi phục bộ ảnh từ bản sao ngoại tuyến và đối chiếu băm trong bảng kiểm kê; parent dọn worktree đã hợp nhất theo quy trình an toàn để lấy lại quota trước giờ demo, không xóa bừa, không đụng worktree đang khóa hay HO71; kiểm tra quota bằng ghi thử thật vì đĩa còn khoảng 51 GB trống vẫn không chứng minh còn quota workspace, và quota đã chạm ngay trong slice dot-3250 khi tạo worktree thưa dù đĩa còn khoảng 40 GB trống lúc đó. Không còn bản sao đạt thì bổ sung bằng một lần đăng nhập của người kiểm tra web trước giờ demo khi còn đủ bộ nhớ và đĩa, không đủ thì hoãn |
| Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa | NO-GO trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng 32/32, nói rõ sự cố đăng nhập; điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |
| Người xem yêu cầu mở nội trú, tổ hợp bảo hiểm y tế hoặc gửi thông báo thật | NO-GO cho yêu cầu đó, buổi demo vẫn tiếp tục trong sáu chặng | Trả lời theo residual Sett.API, nhà cung cấp và thời gian thực ở trên; ghi nhận câu hỏi theo lộ trình, không hứa tính năng chưa chứng minh |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp sát giờ của người kiểm tra web trên bản sẽ trình diễn,
gồm idle mười hai phút trọn vẹn mà final23 chưa đóng. Không tuyên
bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot 99+1+0, bộ ảnh
32/32, bản dựng thành công hay test targeted đơn thuần; và không
chuyển sang portal tiếp theo cho tới khi người dùng đồng ý.

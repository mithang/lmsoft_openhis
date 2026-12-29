# Checklist GO/NO-GO và kiểm kê ảnh dự phòng demo tối 30/12/2026 — web-base-hosp (dot-3208)

Tài liệu này là bản chốt lại trên cơ sở V2.2 `12b78d09e` cho buổi
giới thiệu tối 2026-12-30 của portal đầu tiên `web-base-hosp`,
thay thế chốt `docs/demo-gonogo-screenshots-dot3202.md` (cơ sở cũ
`bebe193d9`) bằng trạng thái mới nhất đo trong slice này: lượt
web-check final18 tại cơ sở `bebe193d9` kết luận PARTIAL vì máy
ảo khởi động lại cắt giữa demo16 (báo cáo
`verify-demo-final18-webcheck-report.md`), bộ ảnh dự phòng chính
thức vẫn là bộ final17 32/32 kiểm kê lại thật trên đĩa ngày
2026-12-29, thư mục ảnh final19 lúc kiểm kê còn trống 0 PNG
trong demo16 và chưa có báo cáo trọn vòng, cùng trạng thái cổng,
bộ nhớ, đĩa đo trong slice này. Kịch bản sáu chặng theo
`docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`, bản rà soát
tập dượt mới nhất `docs/kich-ban-demo-ra-soat-dot3197.md`, sổ
pilot theo `docs/pilot100-tracker.md`, kiểm tra chỉ đọc ZZFAKE
theo `docs/zzfake-verify-readonly-dot3200.md`, residual pilot
theo `docs/pilot-residual-production-dot3201.md`, đếm kiểm thử
theo `docs/test-deploy-matrix.md`. Người giới thiệu cầm bản chốt
mới nhất này kèm kịch bản, không cầm nhầm chốt dot-3202, residual
dot-3194 hay bản rà soát dot-3190 đã bị thay thế. Slice dot-3208
chỉ thêm tài liệu này và khóa test của nó: không dựng bản mới,
không đăng nhập, không gửi dữ liệu ghi, không sửa nghiệp vụ,
không chuyển sang portal khác, bảy API portal khác và Sett.API
giữ tắt.

## Kết luận: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** chỉ khi mọi điều kiện bắt
buộc sát giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp trên
bản sẽ trình diễn. Đây là GO cho buổi giới thiệu portal đầu tiên,
không phải GO vận hành thật tại bệnh viện.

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
- NO-GO tuyên bố bản của cơ sở `12b78d09e` đã được kiểm tra trực
  tiếp trọn vòng hay bộ ảnh final17 là ảnh của chính cơ sở
  `12b78d09e`: final17 PASS trọn vòng tại cơ sở `2dddfa644`,
  BUILD_ID `eOp1wuIyeg_zvHNxzfqTR`; final18 tại `bebe193d9` chỉ
  PARTIAL vì reboot cắt giữa demo16, nên phần chênh từ
  `2dddfa644` tới cơ sở này chưa có lượt web-check trực tiếp trọn
  vòng nào đóng.

Nếu một điều kiện bắt buộc không đạt, quyết định hạ xuống **GO chỉ
bằng bộ ảnh dự phòng 32/32** (nói rõ là ảnh chụp trước, đúng slug,
đúng thứ tự sáu chặng) khi bộ ảnh mở được ngoại tuyến; thiếu cả
đường trực tiếp lẫn bộ ảnh thì **NO-GO hoãn buổi giới thiệu**.
Không che lỗi bằng dữ liệu mẫu, không đăng nhập thử lại nhiều
lần, không chạy cleanup hay seed sát giờ demo, không bật thêm dịch
vụ ngoài phạm vi chỉ để làm đẹp con số khi chưa kiểm tra lại trực
tiếp.

## Trạng thái thật tại cơ sở 12b78d09e

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 99+1+0 = 100**, tức 99 vòng PASS
  sạch, 1 vòng PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng trong cơ sở dữ liệu trình diễn, và 0 vòng FAIL.
  PASS* không phải PASS sạch và không được nâng khống; chưa đạt
  100/100 sạch.
- **Bằng chứng trọn vòng gần nhất là final17 tại `2dddfa644`, kết
  luận PASS trọn vòng, gồm idle mười hai phút:** cổng bộ nhớ đạt
  1455 MB ngay mẫu đầu (cổng 1400 MB không hạ, chờ 0 giây), dựng
  heap 1536 thành công BUILD_ID `eOp1wuIyeg_zvHNxzfqTR`, staging
  3533 khỏe (`/api/health` và `/login` đều 200, một asset tĩnh
  200), đúng một lần đăng nhập demo thành công lần đầu lúc
  13:26:58 ICT ngày 2026-12-29, tài khoản không bị khóa trước lẫn
  sau, 36 họ máy tính 36/36 và điện thoại 36/36 (tràn ngang tối
  đa 0, lỗi console 0, ảnh vỡ 0, tiêu đề đúng cả 72 lượt), demo
  sáu chặng 6/6 với 22 màn, demo16 32/32, retest vòng 61 đạt 8/8
  và vòng 100 đạt 68/68, validation invalid-before-save đạt, POST
  ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 10 POST
  `/api/thong-bao` tự động của giao diện), write âm tính ZZFAKE
  đều bị từ chối và 0 write thành công, đếm 22 bảng trước bằng
  sau (13, 11, 161, 10, 214, 219, 93, 5854, 1925, 12, 4, 19, 3,
  5, 20, 4, 5, 18, 48, 4, 27, 58). Idle mười hai phút đạt:
  13:32:24 tới 13:44:24 ICT, phiên không bị đá về đăng nhập, sau
  idle thao tác tiếp được ngay, đủ hai ảnh after-idle, tổng
  17,62 phút tính từ lúc đăng nhập. Residual còn ghi ký tự Trung
  Quốc trong dữ liệu hiển thị: final17 ghi nhận máy tính 0, điện
  thoại còn 12 ký tự trên mỗi trang tổng, không chặn vòng
  final17 nhưng không được tuyên bố hiển thị đã sạch tuyệt đối.
- **Final18 tại `bebe193d9` là PARTIAL, nói thẳng phần đạt và
  phần chưa chứng minh:** cổng bộ nhớ đạt 2762 MB sau 60 giây chờ
  (các mẫu 1031, 1070, 1294, 1363 rồi 2762 MB), dựng heap 1536
  thành công BUILD_ID `oawM0Df42r2l8hejb_Ch7` thay BUILD_ID
  `eOp1wuIyeg_zvHNxzfqTR` của final17, staging 3533 khỏe
  (`/api/health` và `/login` đều 200), đúng một lần đăng nhập
  demo thành công lần đầu lúc 13:54:18 ICT ngày 2026-12-29,
  Locked bằng 0 trước lẫn sau reboot, retest vòng 61 đạt 8/8 và
  vòng 100 đạt 68/68, demo sáu chặng 6/6 với 22 màn, POST ghi của
  giao diện gửi đi bằng 0 (khóa liên động chặn 4 POST tự động),
  write âm tính ZZFAKE đều bị từ chối, đếm 22 bảng trước bằng sau
  đúng dãy của final17. Khoảng 13:56 ICT máy ảo khởi động lại cắt
  vòng giữa demo16: mới chụp 19/32 ảnh demo16, còn 36 họ hai kích
  thước, demo16 đủ 32/32, validation và idle mười hai phút chưa
  chạy xong trong final18, không suy diễn đạt. Bộ dở dang 19/32
  của final18 không phải bộ dự phòng và không trộn với final17;
  bộ dự phòng chính thức vẫn là trọn bộ final17 32/32. Staging
  3533 đã đóng do reboot; sát giờ demo vẫn phải khởi động lại
  staging và kiểm tra lại trên bản sẽ trình diễn, không suy ra
  đạt từ final17 hay phần đã chạy của final18. Thư mục
  `verify-demo-final19-shots/demo16/` lúc kiểm kê dot-3208 còn
  trống 0 PNG và chưa có báo cáo final19 trọn vòng trong kho, nên
  tài liệu này không tuyên bố final19 đạt hay hỏng; parent phải
  đối chiếu báo cáo lượt web-check mới nhất khi lượt đó xong
  trước khi chốt GO, và nếu một lượt mới PASS trọn vòng thì bộ
  ảnh của lượt đó thay toàn bộ bộ dự phòng kèm kiểm kê lại băm,
  không trộn hai bộ.
- **Lịch sử trước final17 nói thẳng, không dùng thay final17:**
  final11 tại `d9570ea55` PASS toàn bộ gồm idle mười hai phút;
  final12 tại `caed3b9df` bị máy ảo khởi động lại cắt khoảng
  11:41 ICT ngày 2026-12-29 giữa demo16, mới 21/32 ảnh, chưa
  chạy 36 họ, validation và idle, nên không PASS trọn vòng;
  final13 đỉnh bộ nhớ khả dụng 1398 MB và final14 đỉnh 1185 MB,
  cả hai dưới cổng 1400 MB không hạ, không dựng lại, không đăng
  nhập lần nào, thư mục ảnh trống; final15 tại `bef37a360` PASS
  trọn vòng gồm idle mười hai phút với cổng 1402 MB sau 75 giây
  chờ và BUILD_ID `r_jTs34KDtCHFTx13IZue`, bộ ảnh final15 32/32
  nay đã bị bộ final17 thay thế, không trộn hai bộ. Final16 tại
  `caef9ca54` dừng ở cổng bộ nhớ: chờ khoảng hai mươi phút
  (1215 giây), đỉnh bộ nhớ khả dụng 1357 MB dưới cổng 1400 MB
  không hạ, nên không dựng lại, không khởi động staging, 0 đăng
  nhập, 0 POST, thư mục ảnh final16 trống 0 PNG; final16 không
  phải bằng chứng trọn vòng. Bộ dở dang 21/32 của final12, bộ dở
  dang 19/32 của final18 và thư mục ảnh trống của final13,
  final14, final16, final19 lúc kiểm kê không phải bộ dự phòng.
- **Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở
  `12b78d09e` lúc kiểm kê:** từ `bebe193d9` tới cơ sở này đã hợp
  nhất dot-3197 tới dot-3202 (rà soát tập dượt dot-3197, dấu
  tiếng Việt dot-3199, kiểm tra ZZFAKE chỉ đọc dot-3200,
  residual dot-3201, chốt GO/NO-GO dot-3202) và commit đếm kiểm
  thử final18 của parent; sổ pilot không đổi trong khoảng này.
  Khác biệt mã nguồn từ `bebe193d9` tới `12b78d09e` nói thẳng:
  31 tệp trong `src` đổi với 192 dòng thêm và 192 dòng xóa, toàn
  bộ là sửa dấu tiếng Việt trong chú thích ở dot-3199 (sáu dòng
  còn lại ngoài mẫu chú thích một dòng đều là dòng tiếp nối của
  chú thích JSX nhiều dòng), thư mục `public` không đổi. Đếm kiểm
  thử final18 là 904 tệp kiểm thử đơn vị và 5950 khai báo kiểm
  thử trong `docs/test-deploy-matrix.md`; đó là đếm tĩnh, không
  phải bằng chứng trực tiếp. Dù vậy tài liệu này không tự đánh
  dấu điều kiện nào đã đạt trên `12b78d09e`: bản sẽ trình diễn
  phải được dựng lại qua cổng bộ nhớ và kiểm tra trực tiếp sát
  giờ trọn vòng, hoặc nếu parent quyết định trình diễn trên
  BUILD_ID final17 đã kiểm chứng trọn vòng thì phải nói đúng cơ
  sở `2dddfa644` của BUILD_ID đó, không nói là bản của
  `12b78d09e`; BUILD_ID final18 `oawM0Df42r2l8hejb_Ch7` mới chỉ
  có bằng chứng PARTIAL, chưa đủ thay final17 làm bằng chứng trọn
  vòng.
- **Bộ nhớ, đĩa, quota và reboot lúc kiểm kê dot-3208
  (2026-12-29 khoảng 14:00 ICT, máy ảo vừa khởi động lại, uptime
  khoảng bốn phút):** RAM available đo trong slice là 1505 MB rồi
  1583 MB, trên cổng 1400 MB tại thời điểm đo nhưng dao động mạnh
  theo các agent song song và slice bị cấm dựng lại, nên không
  bảo đảm sát giờ demo, cổng vẫn phải đo lại sát giờ, không hạ
  cổng. Kiểm tra cổng lúc kiểm kê: tám cổng lõi 1433, 6379,
  41142, 7001, 5208, 8015, 8016, 5333 đang mở, còn staging 3533,
  Sett.API 7002 và bảy API portal khác 5320, 5331, 5332, 5334,
  5335, 5336, 5337 đang đóng; staging 3533 đóng sau reboot
  final18 và không tự lên lại sau reboot như final8, final12 và
  final18 đã chứng minh, nên phải kiểm tra và khởi động lại có
  kiểm soát, không suy ra đạt từ tám cổng lõi. Đĩa hệ thống còn
  khoảng 48 GB trống và worktree thưa của dot-3208 chỉ gồm
  `nextjs/apps/web-base-hosp` tạo được, nhưng ghi thử nhỏ đó
  không chứng minh quota còn đủ cho worktree đầy đủ hay bản dựng:
  quota workspace đã chạm giới hạn thật khi tạo worktree đầy đủ
  của dot-3174 ngày 2026-12-29, đĩa còn trống vẫn từng chạm
  quota, nên nhìn dung lượng đĩa trống không đủ kết luận còn quota
  và phải kiểm tra bằng ghi thử thật sát giờ. Reboot cắt final12
  và final18, final13, final14 và final16 dừng ở cổng bộ nhớ
  (đỉnh 1398 MB, 1185 MB, 1357 MB) là sự cố thật vừa xảy ra,
  không phải giả định; final15 đạt cổng 1402 MB sau 75 giây,
  final17 đạt cổng 1455 MB ngay mẫu đầu và final18 đạt cổng
  2762 MB sau 60 giây cho thấy cửa sổ bộ nhớ có thật nhưng dao
  động. Parent cần dọn worktree đã hợp nhất theo quy trình an
  toàn trước giờ demo để lấy lại quota và bộ nhớ cho bản dựng và
  bộ ảnh, không đụng HO71.

Câu nói trung thực khi được hỏi về pilot, đọc đúng nguyên văn ý:
“Portal đầu tiên đã qua một trăm vòng pilot demo trực tiếp: chín
mươi chín vòng PASS sạch, một vòng PASS* còn tồn đọng bảng nhà
cung cấp, không còn vòng FAIL trong sổ. Chúng tôi chưa tuyên bố
đạt tuyệt đối; vòng PASS* chỉ đóng khi có dữ liệu nhà cung cấp
thật và kiểm tra lại trực tiếp đạt toàn bộ.”

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `12b78d09e` với sổ
   pilot 99+1+0, checklist dot-3202, kịch bản dot-3101 và bản rà
   soát dot-3197, kiểm tra ZZFAKE dot-3200, residual dot-3201,
   báo cáo web-check final17 và final18 PARTIAL, thư mục final19
   trống lúc kiểm kê cùng bộ ảnh trên đĩa; không đoán trạng thái
   từ số vòng.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt GO
   có điều kiện cho sáu chặng, NO-GO cho năm tuyên bố ở trên, sáu
   residual phải nói thẳng kèm câu mẫu, và đường lui bằng bộ ảnh
   final17 32/32 đã kiểm kê lại; bác phương án giấu tên tổ chức
   mẫu, hứa thời gian thực chưa chứng minh live, trình bày dữ
   liệu mẫu là dữ liệu thật, nói bộ ảnh là ảnh của bản hiện
   hành, nói bản `12b78d09e` đã kiểm tra trực tiếp trọn vòng khi
   chưa có lượt trọn vòng trên cơ sở đó, nói final18 PARTIAL hay
   final16 là bằng chứng trọn vòng, dùng bộ ảnh final15 đã bị
   thay thế, bộ dở dang 21/32 của final12, bộ dở dang 19/32 của
   final18 hay thư mục ảnh trống làm dự phòng, hoặc bật Sett.API
   sát giờ mà chưa kiểm tra lại trực tiếp.
3. **Development (phát triển):** chỉ thêm checklist này và khóa
   test `tests/unit/dot3208-demo-gonogo-screenshots.test.ts`;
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
   `dot-3208-demo-gonogo`, chờ parent kiểm tra, hợp nhất và đẩy;
   slice không tự hợp nhất, không tự đẩy, không chuyển sang
   portal tiếp theo khi người dùng chưa đồng ý.

## Kiểm kê bộ ảnh dự phòng 32/32 hiện có

Bộ ảnh hiện có nằm ngoài kho mã, tại
`~/workspace/goals/openhis-next-js-portals-and-expo-mobile-app/hidden_files/verify-demo-final17-shots/demo16/`,
chụp trong lượt web-check final17 tại cơ sở `2dddfa644`, BUILD_ID
`eOp1wuIyeg_zvHNxzfqTR`, sau một lần đăng nhập thật; lượt đó ghi
nhận mười sáu màn nhân hai kích thước đạt 32/32, không màn trắng,
không bị đá về đăng nhập, không tràn ngang. Slice này kiểm kê lại
trên đĩa ngày 2026-12-29: đủ **32/32 tệp**, mười sáu slug, mỗi
slug một bản máy tính 1440×900 và một bản điện thoại 390×844,
tổng dung lượng 4049307 byte, từng dung lượng và băm khớp bảng
kiểm kê dot-3202. Thư mục cha `verify-demo-final17-shots/` còn
31 PNG ngoài demo16 gồm đủ hai ảnh after-idle; 31 ảnh đó không
thay bộ dự phòng 32/32. Bộ dở dang final18 demo16 chỉ có 19/32
tệp tổng 2502549 byte (thiếu từ ảnh điện thoại `10-menu` trở đi)
và thư mục final19 demo16 trống 0 PNG lúc kiểm kê, cả hai không
phải bộ dự phòng. Cột băm là mười hai ký tự đầu của SHA-256 từng
tệp để đối chiếu bản sao ngoại tuyến. Ảnh không đưa vào kho mã;
parent giữ bộ ảnh và sao lưu ngoại tuyến trước giờ demo theo mục
chặn ở dưới.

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
| `11-thuoc` | `/du-lieu-co-ban/thuoc` | 198586, `a4a9830638ca` | 73807, `e28bf8bccf24` |
| `12-chan-doan` | `/du-lieu-co-ban/chan-doan` | 175521, `17954650c49f` | 81868, `de3fd23ccae9` |
| `13-hang-muc-phi` | `/thanh-toan/hang-muc-phi` | 151925, `187c385ed2d7` | 70249, `f055c343f829` |
| `14-giuong-benh` | `/thanh-toan/giuong-benh` | 227825, `64ce1df9c6f5` | 81793, `f0a579722079` |
| `15-thong-bao` | `/thong-bao` | 189505, `b62c64bb1b4e` | 65760, `f7ac5b841aad` |
| `16-hoi-chan` | `/he-thong/tu-van` | 144801, `7ec961b29e3f` | 58687, `3564bc46c56b` |

Giới hạn của bộ ảnh phải nói thẳng: đây là ảnh chụp trước tại cơ
sở `2dddfa644`, không phải ảnh của chính cơ sở `12b78d09e`; thay
đổi từ đó chỉ là sửa dấu chú thích ở dot-3192 và dot-3199 nên
không đổi hình hiển thị theo mã nguồn, nhưng chưa có ảnh chụp lại
đủ 32/32 trên `12b78d09e` để chứng minh (final18 mới 19/32 rồi
reboot, final19 trống lúc kiểm kê), và khi trình chiếu bằng ảnh
phải nói rõ là ảnh chụp trước, không giả vờ hệ thống đang chạy
trực tiếp. Nếu sát giờ demo có cửa sổ bộ nhớ đạt cổng và người
kiểm tra web chụp lại bộ mới trên bản hiện hành thì thay toàn bộ
bộ ảnh và kiểm kê lại băm; không trộn ảnh cũ và ảnh mới trong
cùng một buổi.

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
  cho đúng portal đầu tiên. Staging 3533 đã đóng do reboot
  final18 và không tự lên lại sau reboot như final8, final12 và
  final18 đã chứng minh, nên phải kiểm tra và khởi động lại có
  kiểm soát, không suy ra đạt từ tám cổng lõi hay từ final17.
- [ ] **Cổng bộ nhớ khi dựng lại (rebuild gate RAM):** bản đang
  chạy là bản đã kiểm chứng trực tiếp; nếu phải dựng lại trên
  `12b78d09e` thì bộ nhớ khả dụng tối thiểu 1400 MB với heap
  1536, một bản dựng tại một thời điểm, không hạ cổng, không ép
  dựng dưới cổng, không tạo bộ nhớ ảo khi chưa có quyết định của
  người dùng. Lúc kiểm kê dot-3208 RAM available đo 1505 MB và
  1583 MB dao động theo agent song song và slice không dựng lại;
  final15 đạt cổng 1402 MB sau 75 giây, final16 đỉnh 1357 MB sau
  1215 giây chờ dưới cổng nên không dựng lại và không đăng nhập,
  final17 đạt cổng 1455 MB ngay mẫu đầu và PASS trọn vòng,
  final18 đạt cổng 2762 MB sau 60 giây, dựng thành công nhưng
  PARTIAL vì reboot cắt giữa demo16. Sát giờ vẫn phải đo lại
  cổng, dựng kiểm chứng bản sẽ trình diễn và chạy trọn vòng
  web-check (demo16 đủ 32/32, 36 họ hai kích thước, validation,
  idle mười hai phút) với ngân sách đăng nhập mới, hoặc trình
  diễn trên BUILD_ID final17 đã kiểm chứng trọn vòng và nói đúng
  cơ sở `2dddfa644`. Đĩa và quota workspace còn đủ cho buổi demo,
  cho bản dựng và cho bộ ảnh dự phòng; kiểm tra bằng ghi thử thật,
  không chỉ nhìn dung lượng trống, vì quota đã chạm lúc tạo
  worktree đầy đủ của dot-3174 ngày 2026-12-29; worktree thưa của
  dot-3208 tạo được và đĩa còn khoảng 48 GB trống không chứng
  minh quota đủ cho bản dựng đầy đủ.
- [ ] **Ba mươi sáu họ chức năng đạt trực tiếp:** người kiểm tra
  web mở đủ 36 họ chức năng ở cả máy tính 1440×900 và điện thoại
  390×844 trên bản đang chạy: không màn trắng, không tràn ngang,
  không lỗi chặn thao tác, không bị đá về đăng nhập, tài nguyên
  và biểu tượng tải đủ. Final17 đã đạt mục này tại `2dddfa644`,
  final18 chưa chạy xong mục này vì reboot, nên bản sẽ trình
  diễn sát giờ vẫn phải kiểm lại; không lấy kết quả final17 thay
  cho kiểm tra sát giờ khi bản chạy, máy ảo hay phiên đã thay
  đổi. Sáu chặng demo nằm trong lượt kiểm này và phải mở trọn vẹn
  theo đúng thứ tự kịch bản.
- [ ] **Phiên rảnh (idle) đạt trên bản sẽ trình diễn:** final17 đã
  chứng minh idle mười hai phút tại `2dddfa644`, final18 chưa
  chứng minh idle vì reboot, nên bản sẽ trình diễn sát giờ vẫn
  phải để phiên rảnh ít nhất mười hai phút không bị đá về đăng
  nhập, rồi thao tác tiếp được ngay; phiên trượt ba mươi phút nên
  trong mười phút kịch bản phải thao tác liên tục, không để màn
  hình đứng quá lâu giữa các chặng. Không dùng idle final17 để bỏ
  qua kiểm tra sát giờ.
- [ ] **Đăng nhập an toàn đúng một lần:** đăng nhập đúng một lần
  sát giờ demo bằng tài khoản trình diễn qua
  `http://127.0.0.1:5208`, vào được trang chủ, tài khoản chưa bị
  khóa. Sai một lần là dừng và điều tra, tuyệt đối không thử lại
  liên tục, không tự cập nhật cơ sở dữ liệu để mở khóa; khóa tài
  khoản là NO-GO trực tiếp và chuyển sang bộ ảnh dự phòng.
- [ ] **Bộ ảnh dự phòng 32/32 mở được ngoại tuyến:** sao lưu bộ
  ảnh final17 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với
  máy ảo (máy trình chiếu và một bản rời), mở thử ngoại tuyến đủ
  mười sáu slug hai kích thước trước giờ demo, đối chiếu dung
  lượng hoặc băm khi nghi ngờ bản sao hỏng; ảnh bị đá về trang
  đăng nhập đội lốt màn chức năng tính là chưa đạt. Bộ ảnh là
  đường lui bắt buộc kể cả khi đường trực tiếp đang tốt.
- [ ] **Dữ liệu mẫu khớp sổ:** kiểm tra chỉ đọc ZZFAKE theo
  dot-3200 đã chạy và khớp sổ sáu chặng; người giới thiệu thuộc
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
web hoàn tất 36 họ hai kích thước, phiên rảnh và đăng nhập đúng
một lần, parent chốt GO trực tiếp hay GO chỉ bằng ảnh; trước
mười lăm phút đóng băng thay đổi, không dựng lại, không seed,
không cleanup, không bật thêm dịch vụ, chỉ giữ phiên và bộ ảnh
dự phòng sẵn sàng. Quá mốc một giờ mà mục chặn chưa đạt thì hạ
mức GO ngay theo đường lui, không chờ phép màu bộ nhớ hay reboot
tự khỏi.

## Sáu residual phải nói thẳng khi giới thiệu

### Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc, nhưng tên tổ
chức trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức
(final17 ghi nhận máy tính 0, điện thoại còn 12 ký tự trên mỗi
trang tổng ở 36 họ), và trang chủ còn banner ba mục menu chưa
hiển thị được vì thiếu nhóm cha hoặc trang tương ứng. Đây là dữ
liệu mẫu của môi trường trình diễn chờ tên bệnh viện thật, không
phải tên bệnh viện thật và không bịa tên thay thế; không bấm ẩn
để che banner. Câu mẫu: “Tên tổ chức trên màn là dữ liệu mẫu của
môi trường trình diễn; tên và thông tin thật của bệnh viện nhập
khi triển khai, và ba mục menu chưa hiển thị được sẽ khớp lại khi
nạp cấu trúc thật.” Không tuyên bố toàn bộ chữ hiển thị đã hết ký
tự Trung Quốc cho tới khi dòng dữ liệu này được thay bằng dữ liệu
thật. Residual này không chặn GO sáu chặng nếu nói thẳng; nó chặn
tuyên bố hiển thị đã sạch tuyệt đối và chặn go-live với dữ liệu
mẫu.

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
dot-3201 nên không mở đường gửi thật trong buổi giới thiệu. Bằng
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
| Máy ảo khởi động lại (VM reboot) trước giờ demo, như final12 bị cắt khoảng 11:41 ICT và final18 bị cắt khoảng 13:56 ICT ngày 2026-12-29 | Chờ khôi phục xong rồi kiểm tra lại toàn bộ mục chặn, không suy ra đạt từ trạng thái trước reboot | Kiểm tra cổng lõi 1433, 6379, 41142, 7001, 5208, 8015, 8016, 5333, 3533; staging 3533 không tự lên lại sau reboot như final8, final12 và final18 đã chứng minh, phải khởi động lại có kiểm soát; đăng nhập đúng một lần; kiểm lại 36 họ, phiên rảnh và sáu chặng. Chưa khôi phục đủ trước giờ demo thì GO chỉ bằng bộ ảnh dự phòng 32/32, thiếu cả ảnh thì NO-GO hoãn |
| Máy ảo khởi động lại giữa buổi demo | Dừng trình diễn trực tiếp ngay, nói rõ sự cố | Chuyển bộ ảnh dự phòng đúng slug đang nói dở và đi tiếp; không đăng nhập lại vội, không hứa khôi phục trong vài phút khi chưa có bằng chứng |
| Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB | NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo | Nếu bản đã kiểm chứng còn chạy và đạt đủ mục chặn thì trình diễn trên bản đó; nếu bản hiện tại chưa kiểm chứng thì GO chỉ bằng bộ ảnh dự phòng 32/32 hoặc NO-GO hoãn. Lượt final4 đã dừng đúng luật này với đỉnh 613 MB; final11 đạt cổng 1491 MB ngay mẫu đầu, final12 đạt cổng 1453 MB nhưng bị reboot cắt giữa demo16, final13 đỉnh 1398 MB, final14 đỉnh 1185 MB và final16 đỉnh 1357 MB sau 1215 giây chờ đều dưới cổng nên không dựng lại và không đăng nhập, final15 đạt cổng 1402 MB sau 75 giây và PASS trọn vòng, final17 đạt cổng 1455 MB ngay mẫu đầu và PASS trọn vòng, final18 đạt cổng 2762 MB sau 60 giây, dựng thành công nhưng PARTIAL vì reboot cắt giữa demo16 ở 19/32 ảnh; lúc kiểm kê RAM available đo 1505 MB và 1583 MB dao động theo agent song song và slice bị cấm dựng lại, nên chưa có bản dựng `12b78d09e` được kiểm chứng trọn vòng lúc kiểm kê; quota workspace cũng đã chạm khi tạo worktree đầy đủ của dot-3174, worktree thưa của dot-3208 tạo được không chứng minh quota đủ cho bản dựng |
| Bộ nhớ thấp làm portal chậm hoặc lỗi lặp lại sau một lần tải lại | NO-GO trực tiếp cho phần bị ảnh hưởng | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug; lỗi lan nhiều chặng thì chuyển toàn bộ sang bộ ảnh. Chỉ parent quyết định tắt dịch vụ ngoài phạm vi theo đúng tiến trình đã xác minh, không tắt bừa cổng lõi |
| Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng không mở được | NO-GO trình diễn chay không đường lui | Khôi phục bộ ảnh từ bản sao ngoại tuyến và đối chiếu băm trong bảng kiểm kê; parent dọn worktree đã hợp nhất theo quy trình an toàn để lấy lại quota trước giờ demo, không xóa bừa, không đụng worktree đang khóa hay HO71; kiểm tra quota bằng ghi thử thật vì đĩa còn khoảng 48 GB trống vẫn không chứng minh còn quota workspace, và đĩa còn khoảng 41 GB trống đã từng chạm quota ở dot-3174. Không còn bản sao đạt thì bổ sung bằng một lần đăng nhập của người kiểm tra web trước giờ demo khi còn đủ bộ nhớ và đĩa, không đủ thì hoãn |
| Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa | NO-GO trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng 32/32, nói rõ sự cố đăng nhập; điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |
| Người xem yêu cầu mở nội trú, tổ hợp bảo hiểm y tế hoặc gửi thông báo thật | NO-GO cho yêu cầu đó, buổi demo vẫn tiếp tục trong sáu chặng | Trả lời theo residual Sett.API, nhà cung cấp và thời gian thực ở trên; ghi nhận câu hỏi theo lộ trình, không hứa tính năng chưa chứng minh |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp sát giờ của người kiểm tra web trên bản sẽ trình diễn.
Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot
99+1+0, bộ ảnh 32/32, bản dựng thành công hay test targeted đơn
thuần; và không chuyển sang portal tiếp theo cho tới khi người
dùng đồng ý.

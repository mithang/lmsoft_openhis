import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3286 residual pilot web-base-hosp, cơ sở V2.2 aede682b5
 * (461/461 mục, pilot 99 PASS + 1 PASS* vòng 11 vendor + 0
 * FAIL): rà lại bốn residual sau khi dot-3274, dot-3275,
 * dot-3277, dot-3279 và dot-3280 hợp nhất — DDL nhà cung cấp
 * xt_mldz (vòng 11 PASS*), Sett.API tắt theo lệnh một portal,
 * thông báo thời gian thực chưa chứng minh live + hub chưa xác
 * thực, tên tổ chức mẫu còn ký tự Trung Quốc kèm banner ba mục
 * menu — kết luận chưa residual nào đóng, final27 PASS toàn bộ
 * gồm idle mười hai phút tại cơ sở cũ cbbfe90d7 nhưng còn 6 ký
 * tự Trung Quốc trên /to-chuc, final26 PASS toàn bộ tại cơ sở
 * cũ hơn, final25 PASS toàn bộ, final23 đạt mọi mục trừ idle,
 * final24 dừng ở cổng bộ nhớ và bản chốt đếm final28 tại
 * aede682b5 không phải bằng chứng trực tiếp trên aede682b5, kế
 * hoạch đóng production trung thực theo bằng chứng trực tiếp
 * kèm điều kiện tiên quyết và câu nói thẳng khi demo, gắn cổng
 * preflight ZZFAKE dot-3133, dot-3138, dot-3152, dot-3158,
 * dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232,
 * dot-3244 và dot-3251, khóa sổ pilot 99+1+0 không tuyên bố
 * quá. Quy trình 6 bước: Planning (đối chiếu sổ pilot,
 * dot-3277, dot-3280, dot-3251, dot-3275, dot-3279, dot-3274,
 * mã degrade) → Review (senior tự phê duyệt giữ 99+1+0, bốn
 * residual nói thẳng) → Development (chỉ tài liệu + khóa test
 * này) → Testing (khóa này: đếm lại sổ 100 vòng, delta, bốn
 * residual, kế hoạch đóng, điều kiện tiên quyết, câu nói
 * thẳng, tiêu chí đo được; không login, không POST, không dựng
 * bản mới, bảy API portal khác và Sett.API giữ tắt) → Review
 * (chưa bằng chứng trực tiếp thì chưa đóng) → Publishing
 * (commit cục bộ chờ parent; không merge/push, HO71 không
 * đụng, không sang portal tiếp theo khi người dùng chưa đồng
 * ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/pilot-residual-production-dot3286.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Đếm lại sổ pilot từ bảng từng vòng trong tracker, không tin số
// viết tay trong tài liệu dot-3286.
const tracker = read('docs/pilot100-tracker.md');
type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3286 residual pilot bốn mục và kế hoạch đóng production', () => {
  it('khóa sổ 99+1+0 đếm lại từ tracker, vòng 11 là PASS* duy nhất', () => {
    expect(rows.size).toBe(100);
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
    expect(byConclusion('PASS')).toHaveLength(99);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(rows.get(11)?.line).toContain('xt_mldz');
    for (const needle of [
      'cơ sở V2.2 `aede682b5`',
      'ma trận 461/461 mục, pilot 99 PASS + 1 PASS\\* vòng 11 vendor + 0 FAIL',
      '99 vòng PASS sạch, 1 vòng PASS* (vòng 11) và 0 vòng FAIL',
      'PASS* không phải PASS sạch và không được nâng khống',
      'Chúng tôi chưa tuyên bố đạt tuyệt đối và chưa tuyên bố sẵn sàng vận hành thật tại bệnh viện',
      'Ma trận rà soát 461/461 mục là số mục, không phải số vòng',
      'bảy API của các portal khác và Sett.API giữ tắt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('delta dot-3274 tới dot-3280 không đóng residual nào', () => {
    for (const needle of [
      'Delta từ cơ sở cedfe23c8 tới aede682b5, và vì sao chưa residual nào đóng',
      'Kết luận rà lại: **chưa residual nào đóng**',
      'không phần nào mang bằng chứng trực tiếp mới đóng bốn residual',
      'Sổ `docs/pilot100-tracker.md` không đổi trong delta',
      '`src/lib/sett-unavailable.ts` cùng',
      'chỉ ở chú thích thiếu dấu của dot-3275 trên 22 tệp (68 dòng thêm và 68 dòng xóa), gồm cả `src/lib/notice-realtime.ts` và `src/lib/orgs.ts`, không đổi chuỗi hiển thị, định danh hay logic, và `public` không đổi trong delta',
      'tên tổ chức trong dữ liệu mẫu vẫn chờ tên bệnh viện thật, nên residual 4 chưa đóng',
      'Dot-3275 sửa dấu lớp để, bên, cạnh, đến với 71 lượt chú thích trên 22 tệp',
      'Sửa chú thích trong tệp thời gian thực cũng không chứng minh đường đẩy đã chạy trực tiếp và không bổ sung xác thực hub',
      'Dot-3280 chốt GO có điều kiện kèm kiểm kê ảnh final27 32/32',
      'final27 tại cơ sở `cbbfe90d7` với BUILD_ID `YI8HjfCGOipL2pBzUxQLE`',
      'cổng bộ nhớ đạt 1803 MB ngay mẫu đầu, đúng một lần đăng nhập lúc 18:31:13 ICT ngày 2026-12-29, demo sáu chặng 6/6 với 22 màn, vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ máy tính 36/36 và điện thoại 36/36, demo16 đủ 32/32 ảnh, validation đạt, POST ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 10 POST `/api/thong-bao` tự động), 14 POST âm tính ZZFAKE đều bị từ chối, đếm 22 bảng không đổi',
      'Idle mười hai phút chạy trọn từ 18:36:57 tới 18:48:57 ICT và sau idle phiên còn 200',
      'Bộ ảnh final27 tổng 4021400 byte, trùng băm 30/32 với bộ final26',
      'Trang `/to-chuc` còn 6 ký tự Trung Quốc trên cả hai kích thước do tên tổ chức dữ liệu mẫu, các trang còn lại 0 ký tự',
      'Final26 tại cơ sở `ca78b5a3d` với BUILD_ID `0z8WhG_9qTzqbUoqbLTUz` PASS toàn bộ gồm idle mười hai phút nay là lịch sử, đã bị final27 thay làm bằng chứng gần nhất',
      'Final25 tại cơ sở `4d64fcd42` PASS toàn bộ gồm idle mười hai phút cũng là lịch sử, final23 đạt mọi mục trừ idle',
      'final22 PASS trọn vòng và final24 dừng ở cổng bộ nhớ',
      'final24 dừng ở cổng bộ nhớ với đỉnh 1280 MB dưới cổng 1400 MB sau 1215 giây chờ, 0 lần đăng nhập và 0 POST',
      'không phải bằng chứng final28 PASS trọn vòng và không phải bằng chứng trực tiếp trên chính cơ sở `aede682b5`',
      'kể cả final27 tại `cbbfe90d7` cũng không tự chứng minh phần chênh chú thích dot-3268 và dot-3275 tới `aede682b5`',
      'final27 PASS toàn bộ tại cơ sở cũ, final26 PASS toàn bộ tại cơ sở cũ hơn, final25 PASS toàn bộ, final23 đạt mọi mục trừ idle, final22 PASS trọn vòng, final24 dừng ở cổng bộ nhớ và bản chốt đếm final28 đều không đóng residual nào',
      'parent phải đối chiếu báo cáo lượt trực tiếp tiếp theo khi lượt đó xong',
      'Không phần nào trong delta mang DDL nhà cung cấp thật, bật Sett.API, gửi thông báo thời gian thực thật hay nạp tên tổ chức thật',
      'Cổng preflight ZZFAKE nay gồm dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232, dot-3244 và dot-3251',
      'tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight với lệnh gọi vẫn chặn chạy `--execute`',
      '958 tệp test đơn vị và 6372 khai báo test (họ domain-early 275, họ residual 42)',
      'parent cập nhật khóa đếm ở bản chốt cuối sau khi hợp nhất',
      'Dot-3279 rà soát tập dượt demo sáu chặng trên bản đọc chính thức dot-3101 tại cơ sở `cedfe23c8`',
      'hai con trỏ đó nay đã bị dot-3280 và dot-3277 thay thế, nói thẳng để không cầm nhầm bản cũ',
      'Dot-3274 lập kế hoạch kinh doanh giai đoạn 22 về cấp cứu hồi sức tích cực khép kín',
      'Dot-3277 chốt lại bốn residual và kế hoạch đóng ở cơ sở cũ `cedfe23c8` sau dot-3266 tới dot-3271',
      'delta này không có lượt dọn thật nào',
      'không residual nào được nâng trạng thái',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tuyên bố bị cấm ghi rõ đủ bốn residual, không khẳng định quá', () => {
    for (const needle of [
      'Không nói pilot đạt tuyệt đối, vì vòng 11 còn PASS*',
      'Không nói danh mục bảo hiểm y tế đã có dữ liệu thật',
      'Không nói dữ liệu nội trú thật đã nối',
      'Không hứa thông báo đẩy thời gian thực đã chứng minh live trên bản hiện hành',
      'Không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc',
      'final27 ghi nhận còn 6 ký tự Trung Quốc trên màn `/to-chuc` ở cả hai kích thước',
      'dot-3240, dot-3247, dot-3254, dot-3261, dot-3268 và dot-3275',
      'Không trình bày dòng ZZFAKE, lưới rỗng kèm ghi chú, degrade nội trú hay tên tổ chức mẫu là dữ liệu thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const banned of [
      'pilot đã đạt 100/100 dữ liệu thật',
      'danh mục BHYT thật đã nạp xong',
      'Sett.API đang chạy và đã nối thật',
      'thời gian thực đã chứng minh live nên hứa',
      'toàn bộ chữ hiển thị đã hết ký tự Trung Quốc rồi',
      'đã sẵn sàng vận hành thật tại bệnh viện, dù',
      'bốn residual đã đóng',
      'final27 đã đóng bốn residual',
      'final26 đã đóng bốn residual',
      'final28 đã PASS trọn vòng',
      'final23 đã PASS trọn vòng',
      'final24 đã PASS trọn vòng',
      'final22 đã đóng bốn residual',
      'final23 đã đóng bốn residual',
      'cơ sở `aede682b5` đã được kiểm tra trực tiếp toàn bộ',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
  });

  it('residual 1: DDL nhà cung cấp xt_mldz, VENDOR_TABLE_MISSING', () => {
    for (const needle of [
      'Residual 1 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)',
      'tab mặc định đạt trực tiếp với dữ liệu thật mười một dòng',
      '`Combination_GetMldzxxList` với `type=101` từng trả 502',
      'residual A021',
      'mã phụ `VENDOR_TABLE_MISSING` nêu tên bảng',
      'chỉ map đúng bốn action đọc đối mã',
      'lỗi khác giữ nguyên 502, không nuốt lỗi',
      'vòng 11 chưa được kiểm lại trực tiếp riêng cho `type=101` sau sửa dot-3075',
      '`vw_gb_ypxx`, `vw_gb_clxx`, `vw_gb_sfxm`',
      'Không tự dựng bảng nhà cung cấp theo schema suy từ thực thể',
      'không nạp dòng ZZFAKE vào bảng nhà cung cấp tự dựng',
      'Delta dot-3274 tới dot-3280 không mang DDL thật hay lượt kiểm trực tiếp mới cho vòng 11',
      'Phần danh mục nhà cung cấp đang chờ DDL và dữ liệu thật; màn hình nói rõ khi chưa có dữ liệu thay vì bịa số',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 2: Sett.API 7002 tắt, degrade trung thực, vòng 61/100', () => {
    for (const needle of [
      'Residual 2 — Sett.API đang tắt theo lệnh tập trung một portal',
      'Sett.API cổng 7002 đang tắt',
      'bảy API của các portal khác 5320, 5331, 5332, 5334, 5335, 5336, 5337 cũng giữ tắt',
      '`/api/noi-tru/benh-nhan` phụ thuộc Sett.API',
      'degrade trung thực 200 rỗng kèm cờ `degraded`',
      'tổng số để trống chưa xác định, không bịa bệnh nhân',
      'lỗi thật từ upstream vẫn trả 502',
      'vòng 61 kiểm lại trực tiếp đạt 8/8 và vòng 100 đạt 68/68',
      'không có nghĩa dữ liệu nội trú thật đã nối',
      'delta dot-3274 tới dot-3280 không bật Sett.API hay kiểm lại nội trú với dữ liệu thật',
      'kể cả trong final27 tại cơ sở `cbbfe90d7` và final26 tại cơ sở `ca78b5a3d`',
      'Không bật Sett.API sát giờ giới thiệu chỉ để làm đẹp buổi demo',
      'dịch vụ thu phí đang tắt theo lệnh tập trung một portal nên màn nội trú chỉ suy giảm có kiểm soát',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 3: realtime chưa chứng minh live, hub chưa xác thực', () => {
    for (const needle of [
      'Residual 3 — Thông báo thời gian thực chưa chứng minh live',
      '`src/lib/notice-realtime.ts`',
      'negotiate đi qua BFF `/api/thong-bao` lấy danh tính từ phiên',
      'bộ chặn ghi đã chặn các POST negotiate',
      'đường đẩy thời gian thực chưa chứng minh live trên bản demo hiện hành',
      'Bằng chứng cũ không thay cho chứng minh trên bản hiện hành',
      'delta dot-3274 tới dot-3280 không bổ sung lượt gửi thật nào',
      'final27 cũng là lượt kiểm không ghi với khóa liên động chặn 10 POST `/api/thong-bao` tự động và POST ghi gửi đi bằng 0',
      'dot-3240, dot-3247, dot-3254, dot-3261, dot-3268 và dot-3275 không đổi logic và không thay cho lượt gửi thật',
      'hub gốc chưa có xác thực',
      'không gửi thông báo thật tới người dùng thật và không hứa tin đẩy tức thì',
      'Chặng thông báo tối nay chỉ đọc danh sách; đường đẩy thời gian thực chưa chứng minh live trên bản hiện hành',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 4: tên tổ chức CJK và banner ba mục menu', () => {
    for (const needle of [
      'Residual 4 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu',
      'Chuỗi giao diện của portal đã sạch ký tự Trung Quốc',
      'quét dot-3134 đã kiểm chứng văn xuôi tài liệu, chuỗi hiển thị và chú thích mã',
      'dot-3240, dot-3247, dot-3254, dot-3261, dot-3268 và dot-3275 sửa thêm dấu trong chú thích mã, siêu dữ liệu và khóa tài sản',
      'tên tổ chức trong dữ liệu mẫu còn chờ tên bệnh viện thật: final27 ghi nhận còn 6 ký tự Trung Quốc trên màn `/to-chuc` ở cả hai kích thước và các trang còn lại 0 ký tự',
      'banner ba mục menu chưa hiển thị được vì thiếu nhóm cha hoặc trang tương ứng',
      'không phải tên bệnh viện thật, không bịa tên thay thế, không bấm ẩn để che banner',
      'Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn',
      'nó chặn tuyên bố hiển thị đã sạch tuyệt đối và chặn go-live với dữ liệu mẫu',
      'Quét sạch trong `src` và `public` không đóng residual này, vì phần còn lại nằm trong dữ liệu',
      'không tự quyết thay người dùng và không lấy tên mẫu dịch máy làm tên thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('kế hoạch đóng production đủ bốn residual, điều kiện tiên quyết, đường lui', () => {
    for (const needle of [
      'Kế hoạch đóng production trung thực',
      'sửa mã, test targeted hay bản dựng thành công đơn thuần không đóng residual nào',
      'không lấy bằng chứng của residual này bù cho residual kia',
      'Đóng đủ bốn residual vẫn chưa tự nó là go-live',
      'dọn ZZFAKE đếm về không trước go-live theo cổng preflight dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232, dot-3244 và dot-3251',
      'Mốc production đầu tiên sau buổi giới thiệu tối 30/12 là parent đối chiếu lượt web-check trực tiếp trọn vòng',
      'Điều kiện tiên quyết: nhà cung cấp bàn giao DDL chính thức và nguồn danh mục thật',
      'Nhận DDL chính thức của nhà cung cấp cho `xt_mldz`',
      'áp DDL lên môi trường staging trước, nạp danh mục thật',
      'chạy khô mặc định, preflight toàn bộ trước lệnh gọi cơ sở dữ liệu đầu tiên',
      'bốn mươi bảy dạng định dạng tập dòng, gợi ý bảng, tự so sánh, hằng số dựng sẵn, nguồn rỗng, gán compound, hàm môi trường, danh sách trắng `SET`, lệnh quản trị cleanup và UTF-8 của dot-3251',
      'Kiểm lại trực tiếp vòng 11 riêng cho `type=101` cùng các vòng 37, 38 và 91',
      'Chỉ khi parent chấp nhận bằng chứng trên mới đổi vòng 11 từ PASS* thành PASS',
      'Trước thời điểm đó sổ giữ nguyên 99+1+0',
      'quay về trạng thái rỗng kèm ghi chú `VENDOR_TABLE_MISSING` và giữ PASS*',
      'Điều kiện tiên quyết: người dùng đồng ý chuyển sang cấu hình đa portal hoặc cấp đủ bộ nhớ cho Sett.API',
      'quyết định thời điểm chạy đa portal và cấp đủ bộ nhớ',
      'Bật Sett.API cổng 7002 theo đúng tiến trình đã xác minh',
      'cờ `degraded` tắt, tổng số là số thật khớp đối chiếu với phân hệ thu phí',
      'Điều kiện tiên quyết: backend có phương án xác thực hub được parent phê duyệt',
      'Backend bổ sung xác thực cho hub thông báo',
      'gửi một thông báo mang dấu ZZFAKE tới chính tài khoản trình diễn',
      'không cần tải lại trang',
      'không thông báo nào gửi tới người dùng thật',
      'Điều kiện tiên quyết: bệnh viện triển khai cung cấp tên, địa chỉ và cấu trúc tổ chức thật bằng văn bản; parent đối chiếu ghi nhận quét ký tự Trung Quốc final27 còn 6 ký tự trên màn `/to-chuc`',
      'Bệnh viện triển khai cung cấp tên tổ chức thật, địa chỉ và cấu trúc tổ chức thật bằng văn bản',
      'quét ký tự Trung Quốc trên chữ hiển thị bằng không',
      'banner ba mục menu không còn xuất hiện hoặc đã có quyết định loại bỏ ghi trong sổ',
      'không trình bày tên mẫu là tên bệnh viện thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tiêu chí đo được bốn hàng, quy trình sáu bước, tham chiếu thật', () => {
    for (const needle of [
      'Tiêu chí hoàn thành đo được',
      'Đổi PASS* thành PASS, sổ thành một trăm vòng PASS sạch',
      'Nói dữ liệu nội trú thật đã nối, trình diễn màn nội trú',
      'Hứa thông báo đẩy thời gian thực',
      'Tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc',
      'Cả bốn hàng chưa đóng thì không tuyên bố sẵn sàng vận hành thật tại bệnh viện, dù ma trận đạt 461/461 mục và sổ pilot là 99+1+0',
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'commit cục bộ trên nhánh `dot-3286-pilot-residual`',
      'không tự hợp nhất, không tự đẩy, HO71 không đụng',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3286.md',
      'docs/pilot-residual-production-dot3277.md',
      'docs/demo-gonogo-screenshots-dot3280.md',
      'docs/kich-ban-demo-ra-soat-dot3279.md',
      'docs/planning-kinh-doanh-phase22-dot3274.md',
      'docs/pilot-residual-production-dot3270.md',
      'docs/demo-gonogo-screenshots-dot3271.md',
      'docs/kich-ban-demo-ra-soat-dot3266.md',
      'docs/planning-kinh-doanh-phase21-dot3267.md',
      'docs/pilot-residual-production-dot3263.md',
      'docs/demo-gonogo-screenshots-dot3264.md',
      'docs/kich-ban-demo-ra-soat-dot3259.md',
      'docs/planning-kinh-doanh-phase20-dot3260.md',
      'docs/pilot-residual-production-dot3256.md',
      'docs/demo-gonogo-screenshots-dot3257.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/kich-ban-demo-ra-soat-dot3252.md',
      'docs/planning-kinh-doanh-phase19-dot3253.md',
      'docs/pilot-residual-production-dot3249.md',
      'docs/demo-gonogo-screenshots-dot3250.md',
      'docs/zzfake-verify-readonly-dot3244.md',
      'docs/zzfake-verify-readonly-dot3232.md',
      'docs/zzfake-verify-readonly-dot3225.md',
      'docs/zzfake-verify-readonly-dot3200.md',
      'docs/zzfake-verify-readonly-dot3193.md',
      'docs/zzfake-verify-readonly-dot3180.md',
      'docs/zzfake-verify-readonly-dot3176.md',
      'docs/zzfake-verify-readonly-dot3158.md',
      'docs/zzfake-verify-readonly-dot3152.md',
      'docs/zzfake-verify-readonly-dot3138.md',
      'docs/zzfake-verify-readonly-dot3133.md',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/test-deploy-matrix.md',
      'scripts/fake-seed/cleanup-zzfake-all.sh',
      'src/lib/combination-vendor-missing.ts',
      'src/lib/sett-unavailable.ts',
      'src/lib/notice-realtime.ts',
      'src/app/api/noi-tru/benh-nhan/route.ts',
      'tests/unit/dot3280-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3279-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3277-pilot-residual-production.test.ts',
      'tests/unit/dot3275-diacritics-assets.test.ts',
      'tests/unit/dot3274-business-planning-phase22.test.ts',
      'tests/unit/dot3271-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3270-pilot-residual-production.test.ts',
      'tests/unit/dot3268-diacritics-assets.test.ts',
      'tests/unit/dot3267-business-planning-phase21.test.ts',
      'tests/unit/dot3266-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3264-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3263-pilot-residual-production.test.ts',
      'tests/unit/dot3261-diacritics-assets.test.ts',
      'tests/unit/dot3260-business-planning-phase20.test.ts',
      'tests/unit/dot3259-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3257-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3256-pilot-residual-production.test.ts',
      'tests/unit/dot3254-diacritics-assets.test.ts',
      'tests/unit/dot3253-business-planning-phase19.test.ts',
      'tests/unit/dot3252-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3251-zzfake-verify-readonly.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
    }
  });

  it('tiếng Việt có dấu, không ký tự Trung Quốc', () => {
    expect(doc).not.toBe('');
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const diacritics = doc.match(
      /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi,
    );
    expect((diacritics ?? []).length).toBeGreaterThan(500);
  });
});

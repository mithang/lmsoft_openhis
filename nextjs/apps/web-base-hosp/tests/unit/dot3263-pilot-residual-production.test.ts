import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3263 residual pilot web-base-hosp, cơ sở V2.2 ca78b5a3d
 * (461/461 mục, pilot 99 PASS + 1 PASS* vòng 11 vendor + 0
 * FAIL): rà lại bốn residual sau khi dot-3252, dot-3253,
 * dot-3254, dot-3256 và dot-3257 hợp nhất — DDL nhà
 * cung cấp xt_mldz (vòng 11 PASS*), Sett.API tắt theo lệnh một
 * portal, thông báo thời gian thực chưa chứng minh live + hub
 * chưa xác thực, tên tổ chức mẫu còn ký tự Trung Quốc kèm
 * banner ba mục menu — kết luận chưa residual nào đóng, final23
 * đạt mọi mục trừ idle bị reboot cắt, final22 PASS trọn vòng
 * tại cơ sở cũ 4b37c4faf, final18 PARTIAL 19/32, final24 dừng
 * ở cổng bộ nhớ và bản chốt đếm final25 tại ca78b5a3d không
 * phải bằng chứng trực tiếp trên ca78b5a3d, kế hoạch đóng production trung thực theo bằng
 * chứng trực tiếp kèm điều kiện tiên quyết và câu nói thẳng
 * khi demo, gắn cổng preflight ZZFAKE dot-3133, dot-3138,
 * dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200,
 * dot-3225, dot-3232, dot-3244 và dot-3251, khóa sổ pilot
 * 99+1+0 không tuyên bố quá. Quy trình 6 bước: Planning (đối
 * chiếu sổ pilot, dot-3256, dot-3257, dot-3251, dot-3254,
 * dot-3252, dot-3253, mã degrade) → Review (senior tự phê
 * duyệt giữ 99+1+0, bốn residual nói thẳng) → Development
 * (chỉ tài liệu + khóa test này) → Testing (khóa này: đếm lại
 * sổ 100 vòng, delta, bốn residual, kế hoạch đóng, điều kiện
 * tiên quyết, câu nói thẳng, tiêu chí đo được; không login,
 * không POST, không dựng bản mới, bảy API portal khác và
 * Sett.API giữ tắt) → Review (chưa bằng chứng trực tiếp thì
 * chưa đóng) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, không sang portal tiếp theo khi
 * người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/pilot-residual-production-dot3263.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Đếm lại sổ pilot từ bảng từng vòng trong tracker, không tin số
// viết tay trong tài liệu dot-3263.
const tracker = read('docs/pilot100-tracker.md');
type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3263 residual pilot bốn mục và kế hoạch đóng production', () => {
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
      'cơ sở V2.2 `ca78b5a3d`',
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

  it('delta dot-3252 tới dot-3257 không đóng residual nào', () => {
    for (const needle of [
      'Delta từ cơ sở 4d64fcd42 tới ca78b5a3d, và vì sao chưa residual nào đóng',
      'Kết luận rà lại: **chưa residual nào đóng**',
      'không phần nào mang bằng chứng trực tiếp mới đóng bốn residual',
      'Sổ `docs/pilot100-tracker.md` không đổi trong delta',
      '`src/lib/sett-unavailable.ts` cùng',
      'chỉ ở chú thích thiếu dấu của dot-3254 trên 33 tệp (272 dòng thêm và 272 dòng xóa), gồm cả `src/lib/notice-realtime.ts` và `src/lib/orgs.ts`, không đổi chuỗi hiển thị, định danh hay logic; kiểm tra ghép cặp từng dòng sau khi bỏ dấu cho 272/272 dòng trùng nhau, và `public` không đổi trong delta',
      'tên tổ chức trong dữ liệu mẫu vẫn chờ tên bệnh viện thật, nên residual 4 chưa đóng',
      'Dot-3254 sửa dấu lớp là, như, bản, lần trong 295 lượt chú thích trên 33 tệp',
      'Sửa chú thích trong tệp thời gian thực cũng không chứng minh đường đẩy đã chạy trực tiếp và không bổ sung xác thực hub',
      'Dot-3257 chốt GO có điều kiện kèm kiểm kê ảnh final23 32/32',
      'final23 tại cơ sở `9b8077b78` với BUILD_ID `UlOEatx3vx4ZC37AnAG1b`',
      'cổng bộ nhớ đạt 1626 MB sau 45 giây chờ, đúng một lần đăng nhập, demo sáu chặng 6/6, vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ máy tính 36/36 và điện thoại 36/36, demo16 đủ 32/32 ảnh, validation đạt, POST ghi của giao diện gửi đi bằng 0, đếm 22 bảng không đổi',
      'phiên rảnh mười hai phút bị máy ảo khởi động lại cắt ở khoảng sáu tới bảy phút nên final23 không phải PASS trọn vòng',
      'Bộ ảnh final23 tổng 4048416 byte, 31/32 ảnh trùng final22, khác ảnh thuốc máy tính, chênh lệch dương 27016 byte so với final22',
      'Final22 PASS trọn vòng tại cơ sở `4b37c4faf` với BUILD_ID `PcrNIT7CuFQorkSDjJh1k`, cổng bộ nhớ đạt 1487 MB ngay mẫu đầu chờ 0 giây, idle mười hai phút thao tác tiếp được, bộ ảnh tổng 4021400 byte, vẫn là lượt trọn vòng gần nhất gồm cả idle',
      'Final21 PASS trọn vòng tại cơ sở `54ca40746` với BUILD_ID `5arsetB9j0iaFmzgxWBa1`, cổng bộ nhớ 1872 MB, bộ ảnh tổng 4074149 byte, nay là lịch sử',
      'Final20 PASS trọn vòng tại cơ sở `3a0bfb8f5` với BUILD_ID `3usXdO3f9QQV0CiFXnCfl` cũng là lịch sử',
      'Final18 tại cơ sở `bebe193d9` là PARTIAL: máy ảo khởi động lại cắt giữa demo16 mới 19/32 ảnh, BUILD_ID `oawM0Df42r2l8hejb_Ch7`',
      '36 họ hai kích thước, demo16 đủ 32/32, validation và idle mười hai phút chưa chứng minh trong final18',
      'Thư mục ảnh final24 lúc dot-3252 và dot-3257 kiểm kê còn trống 0 PNG trong demo16, final24 trên cơ sở `7f3379bbf` dừng ở cổng bộ nhớ với đỉnh 1280 MB dưới cổng 1400 MB sau 1215 giây chờ, 0 lần đăng nhập và 0 POST, và chưa có báo cáo final24 trọn vòng trong kho',
      'không phải bằng chứng final25 PASS trọn vòng và không phải bằng chứng trực tiếp trên chính cơ sở `ca78b5a3d`',
      'kể cả final23 tại `9b8077b78` hay final22 PASS trọn vòng tại `4b37c4faf` cũng không tự chứng minh phần chênh chú thích dot-3254 tới `ca78b5a3d`',
      'Quét ký tự Trung Quốc của final23 bằng 0 ở cả hai kích thước ở 36 họ, khác ghi nhận còn 12 ký tự tổng trên mỗi kích thước của final22',
      'final17, final18 PARTIAL, final19 PASS trọn vòng, final20 PASS trọn vòng, final21 PASS trọn vòng, final22 PASS trọn vòng, final23 đạt mọi mục trừ idle, final24 dừng ở cổng bộ nhớ và bản chốt đếm final25 đều không đóng residual nào',
      'final12 dở dang 21/32 do máy ảo khởi động lại',
      'parent phải đối chiếu báo cáo lượt trực tiếp tiếp theo khi lượt đó xong',
      'Không phần nào trong delta mang DDL nhà cung cấp thật, bật Sett.API, gửi thông báo thời gian thực thật hay nạp tên tổ chức thật',
      'Cổng preflight ZZFAKE nay gồm dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232, dot-3244 và dot-3251',
      'tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight với lệnh gọi vẫn chặn chạy `--execute`',
      '943 tệp test đơn vị và 6249 khai báo test (họ domain-early 263, họ residual 39)',
      'parent cập nhật khóa đếm ở bản chốt cuối sau khi hợp nhất',
      'Dot-3252 rà soát tập dượt demo sáu chặng trên bản đọc chính thức dot-3101 tại cơ sở `4d64fcd42`',
      'Dot-3253 lập kế hoạch kinh doanh giai đoạn mười chín về cận lâm sàng khép kín gồm xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu',
      'Dot-3256 chốt lại bốn residual và kế hoạch đóng ở cơ sở cũ `4d64fcd42` sau dot-3245 tới dot-3251',
      'cổng preflight ZZFAKE trong delta này không có lượt dọn thật nào',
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
      'quét final23 bằng 0 chưa được parent đối chiếu với ghi nhận 12 ký tự của final22',
      'dot-3233, dot-3240, dot-3247 và dot-3254',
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
      'final23 đã PASS trọn vòng',
      'final24 đã PASS trọn vòng',
      'final25 đã PASS trọn vòng',
      'final22 đã đóng bốn residual',
      'final23 đã đóng bốn residual',
      'final21 đã đóng bốn residual',
      'final20 đã đóng bốn residual',
      'final18 đã PASS trọn vòng',
      'final18 đã đóng bốn residual',
      'final19 đã đóng bốn residual',
      'final17 đã đóng bốn residual',
      'final12 đã đạt toàn bộ',
      'cơ sở `ca78b5a3d` đã được kiểm tra trực tiếp toàn bộ',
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
      'Delta dot-3252 tới dot-3257 không mang DDL thật hay lượt kiểm trực tiếp mới cho vòng 11',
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
      'delta dot-3252 tới dot-3257 không bật Sett.API hay kiểm lại nội trú với dữ liệu thật',
      'kể cả trong final23 tại cơ sở `9b8077b78` và final22 PASS trọn vòng tại cơ sở `4b37c4faf`',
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
      'delta dot-3252 tới dot-3257 không bổ sung lượt gửi thật nào',
      'final22 và final23 cũng là lượt kiểm không ghi với khóa liên động chặn 12 POST `/api/thong-bao` tự động',
      'dot-3233, dot-3240, dot-3247 và dot-3254 không đổi logic và không thay cho lượt gửi thật',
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
      'dot-3233, dot-3240, dot-3247 và dot-3254 sửa thêm dấu trong chú thích mã, siêu dữ liệu và khóa tài sản',
      'tên tổ chức trong dữ liệu mẫu còn chờ tên bệnh viện thật: final22 ghi nhận còn 12 ký tự tổng trên mỗi kích thước ở 36 họ, final23 quét được 0 ký tự ở cả hai kích thước, hai ghi nhận khác nhau nên chưa tự đóng residual và parent phải đối chiếu',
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
      'Điều kiện tiên quyết: bệnh viện triển khai cung cấp tên, địa chỉ và cấu trúc tổ chức thật bằng văn bản; parent đối chiếu ghi nhận quét ký tự Trung Quốc final22 và final23',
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
      'commit cục bộ trên nhánh `dot-3263-pilot-residual`',
      'không tự hợp nhất, không tự đẩy, HO71 không đụng',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3263.md',
      'docs/pilot-residual-production-dot3256.md',
      'docs/demo-gonogo-screenshots-dot3257.md',
      'docs/kich-ban-demo-ra-soat-dot3252.md',
      'docs/planning-kinh-doanh-phase19-dot3253.md',
      'docs/pilot-residual-production-dot3249.md',
      'docs/demo-gonogo-screenshots-dot3250.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/kich-ban-demo-ra-soat-dot3245.md',
      'docs/pilot-residual-production-dot3242.md',
      'docs/demo-gonogo-screenshots-dot3243.md',
      'docs/zzfake-verify-readonly-dot3244.md',
      'docs/kich-ban-demo-ra-soat-dot3238.md',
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
      'tests/unit/dot3257-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3256-pilot-residual-production.test.ts',
      'tests/unit/dot3254-diacritics-assets.test.ts',
      'tests/unit/dot3253-business-planning-phase19.test.ts',
      'tests/unit/dot3252-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3251-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3250-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3249-pilot-residual-production.test.ts',
      'tests/unit/dot3247-diacritics-assets.test.ts',
      'tests/unit/dot3246-business-planning-phase18.test.ts',
      'tests/unit/dot3245-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3244-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3243-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3242-pilot-residual-production.test.ts',
      'tests/unit/dot3240-diacritics-assets.test.ts',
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

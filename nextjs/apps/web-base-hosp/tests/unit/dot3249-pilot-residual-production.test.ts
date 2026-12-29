import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3249 residual pilot web-base-hosp, cơ sở V2.2 7f3379bbf
 * (461/461 mục, pilot 99 PASS + 1 PASS* vòng 11 vendor + 0
 * FAIL): rà lại bốn residual sau khi dot-3238, dot-3239,
 * dot-3240, dot-3242, dot-3243 và dot-3244 hợp nhất — DDL nhà
 * cung cấp xt_mldz (vòng 11 PASS*), Sett.API tắt theo lệnh một
 * portal, thông báo thời gian thực chưa chứng minh live + hub
 * chưa xác thực, tên tổ chức mẫu còn ký tự Trung Quốc kèm
 * banner ba mục menu — kết luận chưa residual nào đóng, final22
 * PASS trọn vòng tại cơ sở cũ 4b37c4faf, final18 PARTIAL 19/32
 * và bản chốt đếm final23 tại 7f3379bbf không phải bằng chứng
 * trực tiếp trên 7f3379bbf, kế hoạch đóng production trung
 * thực theo bằng chứng trực tiếp, gắn cổng preflight ZZFAKE
 * dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180,
 * dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244, khóa sổ
 * pilot 99+1+0 không tuyên bố quá. Quy trình 6 bước: Planning
 * (đối chiếu sổ pilot, dot-3242, dot-3243, dot-3244, dot-3240,
 * dot-3238, dot-3239, mã degrade) → Review (senior tự phê
 * duyệt giữ 99+1+0, bốn residual nói thẳng) → Development
 * (chỉ tài liệu + khóa test này) → Testing (khóa này: đếm lại
 * sổ 100 vòng, delta, bốn residual, kế hoạch đóng, tiêu chí
 * đo được; không login, không POST, không dựng bản mới, bảy
 * API portal khác và Sett.API giữ tắt) → Review (chưa bằng
 * chứng trực tiếp thì chưa đóng) → Publishing (commit cục bộ
 * chờ parent; không merge/push, HO71 không đụng, không sang
 * portal tiếp theo khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/pilot-residual-production-dot3249.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Đếm lại sổ pilot từ bảng từng vòng trong tracker, không tin số
// viết tay trong tài liệu dot-3249.
const tracker = read('docs/pilot100-tracker.md');
type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3249 residual pilot bốn mục và kế hoạch đóng production', () => {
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
      'cơ sở V2.2 `7f3379bbf`',
      '99 PASS + 1 PASS\\* + 0 FAIL',
      '99 vòng PASS sạch, 1 vòng PASS* (vòng 11) và 0 vòng FAIL',
      'PASS* không phải PASS sạch và không được nâng khống',
      'Chúng tôi chưa tuyên bố đạt tuyệt đối và chưa tuyên bố sẵn sàng vận hành thật tại bệnh viện',
      'Ma trận rà soát 461/461 mục là số mục, không phải số vòng',
      'bảy API của các portal khác và Sett.API giữ tắt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('delta dot-3238 tới dot-3244 không đóng residual nào', () => {
    for (const needle of [
      'Delta từ cơ sở 9b8077b78 tới 7f3379bbf, và vì sao chưa residual nào đóng',
      'Kết luận rà lại: **chưa residual nào đóng**',
      'không phần nào mang bằng chứng trực tiếp mới đóng bốn residual',
      'Sổ `docs/pilot100-tracker.md` không đổi trong delta',
      '`src/lib/sett-unavailable.ts` cùng',
      'chỉ ở chú thích thiếu dấu của dot-3240 trên 32 tệp (271 dòng thêm và 271 dòng xóa), gồm cả `src/lib/notice-realtime.ts` và `src/lib/orgs.ts`, không đổi chuỗi hiển thị, định danh hay logic; kiểm tra ghép cặp từng dòng sau khi bỏ dấu cho 271/271 dòng trùng nhau, và `public` không đổi trong delta',
      'tên tổ chức trong dữ liệu mẫu vẫn còn ký tự Trung Quốc, nên residual 4 chưa đóng',
      'Dot-3240 sửa dấu lớp đang, nói, đổi, của, chưa trong 270 chú thích trên 32 tệp kèm 99 đối tác cụm',
      'Sửa chú thích trong tệp thời gian thực cũng không chứng minh đường đẩy đã chạy trực tiếp và không bổ sung xác thực hub',
      'Dot-3243 chốt GO có điều kiện kèm kiểm kê ảnh final22 32/32',
      'final22 PASS tại cơ sở `4b37c4faf` với BUILD_ID `PcrNIT7CuFQorkSDjJh1k`',
      'cổng bộ nhớ đạt 1487 MB ngay mẫu đầu chờ 0 giây, một lần đăng nhập, demo sáu chặng 6/6, vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ máy tính 36/36 và điện thoại 36/36, demo16 đủ 32/32 ảnh, validation đạt, idle mười hai phút',
      'Bộ ảnh final22 tổng 4021400 byte, 30/32 ảnh trùng final21, khác ảnh thuốc máy tính và ảnh chẩn đoán máy tính, chênh lệch âm 52749 byte so với final21',
      'Final21 PASS trọn vòng tại cơ sở `54ca40746` với BUILD_ID `5arsetB9j0iaFmzgxWBa1`, cổng bộ nhớ 1872 MB, nay là lịch sử đã bị final22 thay thế',
      'bộ ảnh final21 tổng 4074149 byte, 29/32 ảnh trùng final20',
      'Final20 PASS trọn vòng tại cơ sở `3a0bfb8f5` với BUILD_ID `3usXdO3f9QQV0CiFXnCfl` cũng là lịch sử',
      'Final18 tại cơ sở `bebe193d9` là PARTIAL: máy ảo khởi động lại cắt giữa demo16 mới 19/32 ảnh, BUILD_ID `oawM0Df42r2l8hejb_Ch7`',
      '36 họ hai kích thước, demo16 đủ 32/32, validation và idle mười hai phút chưa chứng minh trong final18',
      'Thư mục ảnh final23 lúc dot-3238 và dot-3243 kiểm kê còn trống 0 PNG trong demo16 và chưa có báo cáo final23 trọn vòng trong kho',
      'không phải bằng chứng final23 PASS trọn vòng và không phải bằng chứng trực tiếp trên chính cơ sở `7f3379bbf`',
      'kể cả final22 PASS trọn vòng tại `4b37c4faf` cũng không tự chứng minh phần chênh chú thích dot-3233 và dot-3240 tới `7f3379bbf`',
      'final22 ghi nhận còn 12 ký tự tổng trên mỗi kích thước ở 36 họ',
      'final17, final18 PARTIAL, final19 PASS trọn vòng, final20 PASS trọn vòng, final21 PASS trọn vòng, final22 PASS trọn vòng và bản chốt đếm final23 đều không đóng residual nào',
      'final12 dở dang 21/32 do máy ảo khởi động lại',
      'parent phải đối chiếu báo cáo final23 khi lượt đó xong',
      'Không phần nào trong delta mang DDL nhà cung cấp thật, bật Sett.API, gửi thông báo thời gian thực thật hay nạp tên tổ chức thật',
      'Cổng preflight ZZFAKE nay gồm dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244',
      'tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight với lệnh gọi vẫn chặn chạy `--execute`',
      '932 tệp test đơn vị và 6163 khai báo test',
      'parent cập nhật khóa đếm ở bản chốt cuối sau khi hợp nhất',
      'Dot-3238 rà soát tập dượt demo sáu chặng trên bản đọc chính thức dot-3101 tại cơ sở `9b8077b78`',
      'dot-3239 lập kế hoạch kinh doanh giai đoạn mười bảy về quản trị rủi ro, tuân thủ, kiểm toán, đạo đức và minh bạch',
      'Dot-3242 chốt lại bốn residual và kế hoạch đóng ở cơ sở cũ `9b8077b78`',
      'Dot-3244 bịt khe hở cổng dọn ZZFAKE dạng OFFSET, TOP biểu thức, hằng số hàm, bitwise, subquery hằng, triệt tiêu COUNT, collation, SET ANSI_DEFAULTS và DATEFORMAT, đồng thời khóa cấu trúc alias `must_be_0`',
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
      'dù chuỗi giao diện trong `src` và `public` đã sạch theo quét dot-3134 và chú thích mã, siêu dữ liệu đã đủ dấu hơn sau dot-3137, dot-3143, dot-3151, dot-3157, dot-3163, dot-3171, dot-3179, dot-3185, dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240',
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
      'final11 đã đóng bốn residual',
      'final15 đã đóng bốn residual',
      'final18 đã PASS trọn vòng',
      'final23 đã PASS trọn vòng',
      'final22 đã đóng bốn residual',
      'final21 đã đóng bốn residual',
      'final20 đã đóng bốn residual',
      'final18 đã đóng bốn residual',
      'final19 đã đóng bốn residual',
      'final17 đã đóng bốn residual',
      'final12 đã đạt toàn bộ',
      'final12 đã đóng bốn residual',
      'cơ sở `7f3379bbf` đã được kiểm tra trực tiếp toàn bộ',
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
      'Delta dot-3238 tới dot-3244 không mang DDL thật hay lượt kiểm trực tiếp mới cho vòng 11',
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
      'delta dot-3238 tới dot-3244 không bật Sett.API hay kiểm lại nội trú với dữ liệu thật',
      'kể cả trong final22 PASS trọn vòng tại cơ sở `4b37c4faf`',
      'Không bật Sett.API sát giờ giới thiệu chỉ để làm đẹp buổi demo',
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
      'delta dot-3238 tới dot-3244 không bổ sung lượt gửi thật nào',
      'final19 khóa liên động chặn 12 POST `/api/thong-bao` tự động và POST ghi gửi đi bằng 0, final22 cũng là lượt kiểm không ghi',
      'sửa dấu chú thích trong tệp này ở dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240 không đổi logic và không thay cho lượt gửi thật',
      'hub gốc chưa có xác thực',
      'không gửi thông báo thật tới người dùng thật và không hứa tin đẩy tức thì',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 4: tên tổ chức CJK và banner ba mục menu', () => {
    for (const needle of [
      'Residual 4 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu',
      'Chuỗi giao diện của portal đã sạch ký tự Trung Quốc',
      'quét dot-3134 đã kiểm chứng văn xuôi tài liệu, chuỗi hiển thị và chú thích mã',
      'dot-3137, dot-3143, dot-3151, dot-3157, dot-3163, dot-3171, dot-3179, dot-3185, dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240 sửa thêm dấu trong chú thích mã, siêu dữ liệu và khóa tài sản',
      'tên tổ chức trong dữ liệu mẫu còn ký tự Trung Quốc',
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

  it('kế hoạch đóng production đủ bốn residual, đường lui từng mục', () => {
    for (const needle of [
      'Kế hoạch đóng production trung thực',
      'sửa mã, test targeted hay bản dựng thành công đơn thuần không đóng residual nào',
      'không lấy bằng chứng của residual này bù cho residual kia',
      'Đóng đủ bốn residual vẫn chưa tự nó là go-live',
      'dọn ZZFAKE đếm về không trước go-live theo cổng preflight dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244',
      'Nhận DDL chính thức của nhà cung cấp cho `xt_mldz`',
      'áp DDL lên môi trường staging trước, nạp danh mục thật',
      'chạy khô mặc định, preflight toàn bộ trước lệnh gọi cơ sở dữ liệu đầu tiên',
      'quét verify chỉ đọc không phân biệt hoa thường, từ chối gán lại `@DryRun` kể cả dạng ghép và dạng chú thích, bịt khe `SELECT INTO`, `FETCH INTO`, `OUTPUT`, kỷ luật đếm ba lớp cho lệnh `EXEC`, chuẩn hóa dấu chấm phẩy trong chuỗi, chặn lệnh quản trị, hàm tập dòng và lệnh `USE`, kiểm kê tệp fake-seed lạ kể cả tệp ẩn và thư mục con, từ chối gán compound `@DryRun`, chuẩn hóa mã hóa UTF-16/BOM trước khi quét và chặn lệnh không chỉ đọc theo dot-3152, hình dạng cổng chạy khô đúng một khối `IF @DryRun = 1` có `RETURN` không lệnh ghi hay rẽ nhánh nuốt cổng, kỷ luật `GO` không đếm và không giữa tệp, chặn chỉ thị sqlcmd, biến script, tên ba và bốn phần sang cơ sở dữ liệu khác, sequence, giao dịch, con trỏ, gợi ý khóa, `SET` lạ và liên kết tệp trỏ ra ngoài sổ theo dot-3158, sáu họ khe hở `ELSE` lồng cổng khô, chỉ thị sqlcmd, SQL động, ký tự CR/FF, `SET` lạ, symlink và hardlink theo dot-3176 đã được dot-3180 bịt, chín dạng `ELSE` trước cổng, `RETURN` và `EXIT` thoát sớm, nối chuỗi và `REPLACE` dựng SQL động, byte VT, `RS2_SQL` tên trần qua symlink thư mục và hardlink đã được dot-3193 bịt, chín dạng `TRY/CATCH` nuốt lỗi, `WHILE` bọc phần đếm, `CAST` hex, `REVERSE` và hàm biến đổi chuỗi dựng SQL động, byte C0 và DEL, symlink thư mục con, FIFO, thư mục tên `.sql`, `SET LOCK_TIMEOUT` và `SET DEADLOCK_PRIORITY` đã được dot-3200 bịt, nối biến, SET đổi ngữ nghĩa, giao dịch lệch, điều kiện hằng số sai, DECOMPRESS và RS2_SQL không phải tệp thường (FIFO) đã được dot-3225 bịt, mười chín dạng điều kiện hằng số dạng khác, TOP 0, nối qua hàm hoặc ngoặc biến, JSON/XML và giao dịch phân tán đã được dot-3232 bịt, OFFSET, TOP biểu thức, hằng số hàm, bitwise, subquery hằng, triệt tiêu COUNT, collation, SET ANSI_DEFAULTS và DATEFORMAT cùng khóa cấu trúc alias `must_be_0` đã được dot-3244 bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight với lệnh gọi phải được parent rà diff và giảm thiểu thủ công trước khi chạy `--execute`',
      'Kiểm lại trực tiếp vòng 11 riêng cho `type=101` cùng các vòng 37, 38 và 91',
      'Chỉ khi parent chấp nhận bằng chứng trên mới đổi vòng 11 từ PASS* thành PASS',
      'Trước thời điểm đó sổ giữ nguyên 99+1+0',
      'quay về trạng thái rỗng kèm ghi chú `VENDOR_TABLE_MISSING` và giữ PASS*',
      'quyết định thời điểm chạy đa portal và cấp đủ bộ nhớ',
      'Bật Sett.API cổng 7002 theo đúng tiến trình đã xác minh',
      'cờ `degraded` tắt, tổng số là số thật khớp đối chiếu với phân hệ thu phí',
      'Backend bổ sung xác thực cho hub thông báo',
      'gửi một thông báo mang dấu ZZFAKE tới chính tài khoản trình diễn',
      'không cần tải lại trang',
      'không thông báo nào gửi tới người dùng thật',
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
      'commit cục bộ trên nhánh `dot-3249-pilot-residual`',
      'không tự hợp nhất, không tự đẩy, HO71 không đụng',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3249.md',
      'docs/pilot-residual-production-dot3242.md',
      'docs/demo-gonogo-screenshots-dot3243.md',
      'docs/zzfake-verify-readonly-dot3244.md',
      'docs/kich-ban-demo-ra-soat-dot3238.md',
      'docs/pilot-residual-production-dot3236.md',
      'docs/demo-gonogo-screenshots-dot3231.md',
      'docs/zzfake-verify-readonly-dot3232.md',
      'docs/kich-ban-demo-ra-soat-dot3226.md',
      'docs/pilot-residual-production-dot3222.md',
      'docs/pilot-residual-production-dot3214.md',
      'docs/demo-gonogo-screenshots-dot3223.md',
      'docs/demo-gonogo-screenshots-dot3216.md',
      'docs/kich-ban-demo-ra-soat-dot3224.md',
      'docs/kich-ban-demo-ra-soat-dot3210.md',
      'docs/pilot-residual-production-dot3207.md',
      'docs/demo-gonogo-screenshots-dot3208.md',
      'docs/kich-ban-demo-ra-soat-dot3203.md',
      'docs/pilot-residual-production-dot3201.md',
      'docs/demo-gonogo-screenshots-dot3202.md',
      'docs/kich-ban-demo-ra-soat-dot3197.md',
      'docs/zzfake-verify-readonly-dot3225.md',
      'docs/zzfake-verify-readonly-dot3200.md',
      'docs/pilot-residual-production-dot3194.md',
      'docs/demo-gonogo-screenshots-dot3195.md',
      'docs/kich-ban-demo-ra-soat-dot3190.md',
      'docs/zzfake-verify-readonly-dot3193.md',
      'docs/pilot-residual-production-dot3187.md',
      'docs/demo-gonogo-screenshots-dot3188.md',
      'docs/kich-ban-demo-ra-soat-dot3183.md',
      'docs/pilot-residual-production-dot3181.md',
      'docs/demo-gonogo-screenshots-dot3182.md',
      'docs/zzfake-verify-readonly-dot3180.md',
      'docs/kich-ban-demo-ra-soat-dot3177.md',
      'docs/pilot-residual-production-dot3165.md',
      'docs/pilot-residual-production-dot3159.md',
      'docs/pilot-residual-production-dot3153.md',
      'docs/pilot-residual-production-dot3145.md',
      'docs/demo-gonogo-screenshots-dot3166.md',
      'docs/demo-gonogo-screenshots-dot3160.md',
      'docs/zzfake-verify-readonly-dot3158.md',
      'docs/zzfake-verify-readonly-dot3152.md',
      'docs/zzfake-verify-readonly-dot3138.md',
      'docs/zzfake-verify-readonly-dot3133.md',
      'docs/kich-ban-demo-ra-soat-dot3161.md',
      'docs/kich-ban-demo-ra-soat-dot3155.md',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/test-deploy-matrix.md',
      'scripts/fake-seed/cleanup-zzfake-all.sh',
      'src/lib/combination-vendor-missing.ts',
      'src/lib/sett-unavailable.ts',
      'src/lib/notice-realtime.ts',
      'src/app/api/noi-tru/benh-nhan/route.ts',
      'tests/unit/dot3163-diacritics-assets.test.ts',
      'tests/unit/dot3157-diacritics-assets.test.ts',
      'tests/unit/dot3158-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3242-pilot-residual-production.test.ts',
      'tests/unit/dot3243-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3244-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3240-diacritics-assets.test.ts',
      'tests/unit/dot3239-business-planning-phase17.test.ts',
      'tests/unit/dot3238-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3236-pilot-residual-production.test.ts',
      'tests/unit/dot3231-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3232-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3233-diacritics-assets.test.ts',
      'tests/unit/dot3237-business-planning-phase16.test.ts',
      'tests/unit/dot3226-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3222-pilot-residual-production.test.ts',
      'tests/unit/dot3223-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3224-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3225-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3220-diacritics-assets.test.ts',
      'tests/unit/dot3219-business-planning-phase15.test.ts',
      'tests/unit/dot3214-pilot-residual-production.test.ts',
      'tests/unit/dot3216-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3212-diacritics-assets.test.ts',
      'tests/unit/dot3211-business-planning-phase14.test.ts',
      'tests/unit/dot3210-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3207-pilot-residual-production.test.ts',
      'tests/unit/dot3208-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3205-diacritics-assets.test.ts',
      'tests/unit/dot3204-business-planning-phase13.test.ts',
      'tests/unit/dot3203-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3201-pilot-residual-production.test.ts',
      'tests/unit/dot3194-pilot-residual-production.test.ts',
      'tests/unit/dot3195-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3193-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3192-diacritics-assets.test.ts',
      'tests/unit/dot3190-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3187-pilot-residual-production.test.ts',
      'tests/unit/dot3188-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3185-diacritics-assets.test.ts',
      'tests/unit/dot3184-business-planning-phase11.test.ts',
      'tests/unit/dot3183-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3180-zzfake-verify-readonly.test.ts',
      'tests/unit/dot3179-diacritics-assets.test.ts',
      'tests/unit/dot3177-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3178-business-planning-phase10.test.ts',
      'tests/unit/dot3165-pilot-residual-production.test.ts',
      'tests/unit/dot3166-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3160-demo-gonogo-screenshots.test.ts',
      'tests/unit/dot3161-demo-rehearsal-verify.test.ts',
      'tests/unit/dot3159-pilot-residual-production.test.ts',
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

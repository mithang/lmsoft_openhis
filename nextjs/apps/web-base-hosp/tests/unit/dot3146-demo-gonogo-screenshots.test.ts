import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3146 checklist GO/NO-GO + kiểm kê ảnh dự phòng 32/32 demo
 * tối 30/12 web-base-hosp, cơ sở V2.2 93aa8826c (461/461 mục,
 * pilot 99+1+0, final9 PASS gồm idle 12 phút tại 257b68b74). Quy trình 6
 * bước: Planning (đối chiếu sổ pilot, dot-3140, dot-3101,
 * dot-3135, dot-3138, dot-3139, final9, bộ ảnh trên đĩa) → Review
 * (senior tự phê duyệt GO có điều kiện sáu chặng, NO-GO năm tuyên
 * bố, sáu residual nói thẳng kèm câu mẫu) → Development (chỉ
 * checklist này + khóa test) → Testing (khóa này: số đếm, kiểm kê
 * mười sáu slug hai kích thước, điều kiện bắt buộc sát giờ,
 * residual, dự phòng reboot/bộ nhớ thấp; không login, không POST,
 * không dựng bản mới) → Review (chưa chứng minh thì ghi chưa
 * chứng minh) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, bảy API portal khác giữ tắt, không
 * sang portal tiếp theo khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-screenshots-dot3146.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Kiểm kê thật trên đĩa ngày 2026-12-29: slug, tuyến, dung lượng
// máy tính 1440×900, dung lượng điện thoại 390×844, băm SHA-256
// mười hai ký tự đầu của từng tệp trong verify-demo-final9-shots.
const inventory: Array<[string, string, number, number, string, string]> = [
  ['01-dang-nhap', '/login', 93033, 69544, 'f9dbe1ef5843', 'd6131008f94b'],
  ['02-tong-quan', '/', 254074, 114243, '3967d5051b04', '9b1c208d367a'],
  ['03-gioi-thieu', '/gioi-thieu', 249873, 118521, '71ce99556804', 'ab3ca0966b88'],
  ['04-to-chuc', '/to-chuc', 174702, 68614, '63cd53a87b23', '6722e6546b81'],
  ['05-khoa-phong', '/to-chuc/khoa-phong', 208658, 70020, '8b82416e10dd', '21340180e28d'],
  ['06-nhan-vien', '/to-chuc/nhan-vien', 208438, 81112, 'a2f6c5e5112d', 'e92d6867fb05'],
  ['07-nguoi-dung', '/to-chuc/nguoi-dung', 228463, 75852, '20e8a1d2e17a', 'bfd4f8b2101f'],
  ['08-vai-tro', '/to-chuc/vai-tro', 140945, 55214, '478359470d18', '23405d4fd1a0'],
  ['09-phan-quyen', '/to-chuc/phan-quyen', 95981, 56560, '2da9b7d1021e', 'ba8106c7050d'],
  ['10-menu', '/to-chuc/menu', 138702, 57419, '1ef162ea1555', 'de0ec72e902e'],
  ['11-thuoc', '/du-lieu-co-ban/thuoc', 171570, 72916, 'b8992d5160ce', '87696b86713a'],
  ['12-chan-doan', '/du-lieu-co-ban/chan-doan', 175521, 81868, '17954650c49f', 'de3fd23ccae9'],
  ['13-hang-muc-phi', '/thanh-toan/hang-muc-phi', 151925, 70249, '187c385ed2d7', 'f055c343f829'],
  ['14-giuong-benh', '/thanh-toan/giuong-benh', 227825, 81793, '64ce1df9c6f5', 'f0a579722079'],
  ['15-thong-bao', '/thong-bao', 189505, 65760, 'b62c64bb1b4e', 'f7ac5b841aad'],
  ['16-hoi-chan', '/he-thong/tu-van', 144801, 58687, '7ec961b29e3f', '3564bc46c56b'],
];

describe('dot3146 checklist GO/NO-GO và ảnh dự phòng demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO năm tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn màn phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live',
      'NO-GO tuyên bố bản của cơ sở `93aa8826c` đã được kiểm tra trực tiếp',
      'GO chỉ bằng bộ ảnh dự phòng 32/32',
      'NO-GO hoãn buổi giới thiệu',
      'không đăng nhập thử lại nhiều lần',
      'không chạy cleanup hay seed sát giờ demo',
      'bảy API portal khác và Sett.API giữ tắt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 99+1+0, final9 PASS gồm idle', () => {
    expect(99 + 1 + 0).toBe(100);
    for (const needle of [
      'cơ sở V2.2 `93aa8826c`',
      'Ma trận rà soát: 461/461 mục',
      '461 PASS, 0 PARTIAL, 77 mục SIGNED-OFF',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* ở vòng 11',
      'bảng nhà cung cấp `xt_mldz` vắng',
      'PASS* không phải PASS sạch và không được nâng khống',
      'chưa đạt 100/100 sạch',
      'Bằng chứng trực tiếp gần nhất là final9 tại `257b68b74`, kết luận PASS toàn bộ, gồm idle mười hai phút',
      'cổng bộ nhớ đạt 1609 MB sau 30 giây chờ (cổng 1400 MB không hạ)',
      'BUILD_ID `-Zu5u5VP4evUD6n54dycj`',
      '36 họ máy tính 36/36 và điện thoại 36/36',
      'demo sáu chặng 6/6 với 22 màn, demo16 32/32',
      'retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68',
      'POST ghi của giao diện gửi đi bằng 0',
      'chỉ 14 write âm tính ZZFAKE đều bị từ chối',
      'đếm 22 bảng trước bằng sau',
      'Idle mười hai phút đạt: phiên không bị đá về đăng nhập',
      'đủ hai ảnh after-idle còn thiếu ở final8',
      'mục final8 bị máy ảo khởi động lại cắt giữa chừng đã được đóng ở final9',
      'Sau final9 staging 3533 đã dừng có kiểm soát',
      'màn tổ chức còn sáu ký tự Trung Quốc trong dữ liệu hiển thị',
      'Chưa có bằng chứng trực tiếp trên chính cơ sở `93aa8826c`',
      'đã hợp nhất dot-3135, dot-3136, dot-3137, dot-3138, dot-3139, dot-3140',
      'commit đếm kiểm thử final9 của parent (855 tệp test đơn vị, 5577 khai báo test)',
      'sổ pilot không đổi trong khoảng này',
      '31 tệp trong `src` đổi ở dot-3137 chỉ sửa dấu tiếng Việt trong chú thích',
      '418 dòng đổi trong đó 416 dòng bắt đầu bằng dấu chú thích và 2 dòng còn lại là dòng tiếp nối của chú thích khối, không đổi mã chạy',
      '`scripts/fake-seed/cleanup-zzfake-all.sh` ở dot-3138, tuyệt đối không chạy sát giờ demo',
      'không tự đánh dấu điều kiện nào đã đạt trên `93aa8826c`',
      'không nói là bản của `93aa8826c`',
      'RAM available đo được trong slice dao động 967 MB tới 1331 MB, dưới cổng dựng lại 1400 MB tại thời điểm đo',
      'tại thời điểm này là NO-GO dựng lại, không hạ cổng, không ép dựng',
      'một ảnh chụp bộ nhớ tại một thời điểm không bảo đảm gì cho lúc dựng lại thật',
      'việc tạo worktree thưa thành công chỉ là bằng chứng ghi yếu, không thay kiểm tra quota bằng ghi thử sát giờ',
      'quota workspace từng chạm giới hạn khi tạo worktree đầy đủ ở dot-3118',
      'Đĩa hệ thống còn khoảng 47 GB tới 48 GB trống',
      'nhìn dung lượng đĩa trống không đủ kết luận còn quota',
      'slice này dùng sparse-checkout chỉ thư mục portal',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(norm(doc)).not.toContain('100 vòng PASS sạch');
    expect(norm(doc)).not.toContain('pilot đạt 100/100');
    expect(norm(doc)).not.toContain('idle chưa chứng minh ở final9');
  });

  it('kiểm kê ảnh dự phòng đủ 32/32: mười sáu slug, hai kích thước, băm', () => {
    expect(inventory).toHaveLength(16);
    expect(new Set(inventory.map(([slug]) => slug)).size).toBe(16);
    const total = inventory.reduce((sum, row) => sum + row[2] + row[3], 0);
    expect(total).toBe(4052388);
    for (const needle of [
      'Kiểm kê bộ ảnh dự phòng 32/32 hiện có',
      'verify-demo-final9-shots/demo16/',
      'đủ **32/32 tệp**, mười sáu slug, mỗi slug một bản máy tính 1440×900 và một bản điện thoại 390×844',
      'tổng dung lượng 4052388 byte',
      '30/32 tệp trùng nguyên dung lượng và băm',
      'ảnh máy tính của slug `04-to-chuc` đổi từ 143714 byte sang 174702 byte',
      'ảnh máy tính của slug `11-thuoc` đổi từ 198586 byte sang 171570 byte',
      'còn 31 PNG ngoài demo16, gồm đủ hai ảnh after-idle',
      '`after-idle-home-desktop.png` 252797 byte băm `f663709ee663`',
      '`after-idle-home-mobile.png` 114243 byte băm `9b1c208d367a`',
      '31 ảnh đó không thay bộ dự phòng 32/32',
      'mười hai ký tự đầu của SHA-256',
      'Ảnh không đưa vào kho mã',
      'ảnh chụp trước tại cơ sở `257b68b74`, không phải ảnh của chính cơ sở `93aa8826c`',
      'không giả vờ hệ thống đang chạy trực tiếp',
      'không trộn ảnh cũ và ảnh mới trong cùng một buổi',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const [slug, route, desktop, mobile, desktopHash, mobileHash] of inventory) {
      expect(doc, slug).toContain(`\`${slug}\``);
      expect(doc, route).toContain(`\`${route}\``);
      expect(doc, `${slug} desktop`).toContain(`${desktop}, \`${desktopHash}\``);
      expect(doc, `${slug} mobile`).toContain(`${mobile}, \`${mobileHash}\``);
    }
  });

  it('quy trình sáu bước và tài liệu tham chiếu tồn tại thật', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không tự hợp nhất, không tự đẩy',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/demo-gonogo-screenshots-dot3140.md',
      'docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md',
      'docs/pilot100-tracker.md',
      'docs/kich-ban-demo-ra-soat-dot3135.md',
      'docs/zzfake-verify-readonly-dot3138.md',
      'docs/pilot-residual-production-dot3139.md',
      'tests/unit/dot3146-demo-gonogo-screenshots.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc).toContain(rel);
    }
  });

  it('điều kiện bắt buộc sát giờ: RAM gate, 36 họ, idle chạy lại, ảnh, login', () => {
    for (const needle of [
      'Điều kiện bắt buộc sát giờ demo (mục chặn)',
      'Thiếu một mục chặn là không GO trực tiếp',
      '1433',
      '6379',
      '41142',
      '7001',
      '5208',
      '8015 và 8016',
      '5333',
      'http://127.0.0.1:3533',
      'Bảy API portal khác 5320, 5331, 5332, 5334, 5335, 5336, 5337 và Sett.API 7002 giữ tắt',
      'Sau final9 staging 3533 đã dừng có kiểm soát và sau reboot staging 3533 không tự lên lại như final8 đã chứng minh',
      'Cổng bộ nhớ khi dựng lại (rebuild gate RAM)',
      'nếu phải dựng lại trên `93aa8826c` thì bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536',
      'Lúc kiểm kê dot-3146 RAM available chỉ 967 MB tới 1331 MB, dưới cổng',
      'trình diễn trên BUILD_ID final9 đã kiểm chứng và nói đúng cơ sở',
      'một bản dựng tại một thời điểm, không hạ cổng, không ép dựng dưới cổng',
      'Ba mươi sáu họ chức năng đạt trực tiếp',
      '36 họ chức năng ở cả máy tính 1440×900 và điện thoại 390×844',
      'Phiên rảnh (idle) đạt trên bản sẽ trình diễn',
      'final9 đã chứng minh idle mười hai phút tại `257b68b74`',
      'để phiên rảnh ít nhất mười hai phút không bị đá về đăng nhập',
      'Không dùng idle final9 để bỏ qua kiểm tra sát giờ',
      'phiên trượt ba mươi phút',
      'Đăng nhập an toàn đúng một lần',
      'http://127.0.0.1:5208',
      'Sai một lần là dừng và điều tra',
      'không tự cập nhật cơ sở dữ liệu để mở khóa',
      'Bộ ảnh dự phòng 32/32 mở được ngoại tuyến',
      'sao lưu bộ ảnh đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy ảo',
      'ảnh bị đá về trang đăng nhập đội lốt màn chức năng',
      'kiểm tra chỉ đọc ZZFAKE theo dot-3138',
      'Tập dượt trọn mười phút ít nhất một lần',
      'tải lại đúng một lần',
      'trước giờ demo hai giờ kiểm cổng lõi, bộ nhớ, quota bằng ghi thử thật',
      'trước một giờ người kiểm tra web hoàn tất 36 họ hai kích thước, phiên rảnh và đăng nhập đúng một lần',
      'parent chốt GO trực tiếp hay GO chỉ bằng ảnh',
      'trước mười lăm phút đóng băng thay đổi, không dựng lại, không seed, không cleanup, không bật thêm dịch vụ',
      'Quá mốc một giờ mà mục chặn chưa đạt thì hạ mức GO ngay theo đường lui',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('sáu residual nói thẳng kèm câu mẫu tiếng Việt có dấu', () => {
    for (const needle of [
      'Sáu residual phải nói thẳng khi giới thiệu',
      'Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu',
      'tên tổ chức trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức (lượt final9 ghi sáu ký tự trong dữ liệu hiển thị)',
      'không phải tên bệnh viện thật và không bịa tên thay thế',
      'không bấm ẩn để che banner',
      'Câu mẫu: “Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn;',
      'Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)',
      'rỗng có kiểm soát không phải dữ liệu bảo hiểm y tế thật',
      'không phải DDL thật của nhà cung cấp',
      'Câu mẫu: “Phần danh mục nhà cung cấp đang chờ DDL và dữ liệu thật;',
      'Residual 3 — Sett.API và bảy API portal khác đang tắt theo lệnh một portal',
      'Sett.API cổng 7002 và bảy API portal khác 5320, 5331, 5332, 5334, 5335, 5336, 5337 đang tắt',
      'không phải dữ liệu nội trú thật',
      'Không bật Sett.API sát giờ chỉ để làm đẹp buổi demo',
      'Residual 4 — Thông báo thời gian thực chưa chứng minh live',
      'chưa chứng minh live trên bản demo hiện hành',
      'không gửi thông báo thật, không hứa tin đẩy tức thì',
      'hub thông báo gốc chưa có xác thực theo residual dot-3139',
      'Câu mẫu: “Tối nay tôi trình diễn đọc thông báo và hội chẩn;',
      'Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật',
      'dữ liệu thật chỉ nhập khi lên production',
      'dọn sạch ZZFAKE đếm về không',
      'Câu mẫu: “Dữ liệu trên màn là dữ liệu mẫu có đánh dấu ZZFAKE để giới thiệu luồng;',
      'Residual 6 — Pilot còn PASS* vòng 11 và chưa nghiệm thu với nhân viên thật',
      'chưa qua đào tạo, nghiệm thu với nhân viên thật tại bệnh viện',
      'Câu mẫu: “Đây là portal đầu tiên để xem và đánh giá;',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(doc.match(/Câu mẫu/g)).toHaveLength(6);
  });

  it('dự phòng máy ảo khởi động lại, bộ nhớ thấp và quota đủ đường lui', () => {
    for (const needle of [
      'Phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp',
      'Máy ảo khởi động lại (VM reboot) trước giờ demo',
      'không suy ra đạt từ trạng thái trước reboot',
      'staging 3533 không tự lên lại sau reboot như final8 và đã dừng sau final9, phải khởi động lại có kiểm soát',
      'Máy ảo khởi động lại giữa buổi demo',
      'Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB',
      'NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo',
      'GO chỉ bằng bộ ảnh dự phòng 32/32 hoặc NO-GO hoãn',
      'Lượt final4 đã dừng đúng luật này với đỉnh 613 MB',
      'lượt final9 đạt cổng 1609 MB',
      'lúc kiểm kê dot-3146 RAM available dao động 967 MB tới 1331 MB, dưới cổng, nên chưa dựng lại bản `93aa8826c` tại thời điểm kiểm kê',
      'không tắt bừa cổng lõi',
      'NO-GO trình diễn chay không đường lui',
      'quota workspace chạm giới hạn',
      'kiểm tra quota bằng ghi thử thật vì đĩa còn khoảng 47 GB tới 48 GB trống vẫn từng chạm quota workspace',
      'không đụng worktree đang khóa hay HO71',
      'đối chiếu băm trong bảng kiểm kê',
      'Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa',
      'Phiên hết hạn giữa buổi',
      'Kết bằng ảnh `02-tong-quan`',
      'Quyết định GO cuối cùng thuộc parent',
      'Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot 99+1+0, bộ ảnh 32/32',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tiếng Việt có dấu, không ký tự Trung Quốc, không khẳng định sai', () => {
    expect(doc).not.toBe('');
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const diacritics = doc.match(
      /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi,
    );
    expect((diacritics ?? []).length).toBeGreaterThan(500);
    for (const banned of [
      'đã sẵn sàng vận hành thật',
      'dữ liệu bệnh viện thật đã nạp',
      'Sett.API đang chạy và đã nối thật',
      'thời gian thực đã chứng minh live trên bản hiện hành nên hứa',
      'ảnh chụp tại cơ sở `93aa8826c`',
      'idle mười hai phút chưa đạt ở final9',
      'mã nguồn `src` còn nguyên vẹn tuyệt đối',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
  });
});

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3257 checklist GO/NO-GO + kiểm kê ảnh dự phòng 32/32 demo
 * tối 30/12 web-base-hosp, cơ sở V2.2 4d64fcd42 (461/461 mục,
 * pilot 99+1+0, final24 trên 7f3379bbf GATE_FAIL bộ nhớ đỉnh
 * 1280 MB dưới cổng 1400 MB sau 1215 giây chờ, 0 đăng nhập,
 * 0 POST, ảnh final24 trống 0 PNG; bằng chứng trực tiếp gần nhất
 * final23 tại 9b8077b78 BUILD_ID UlOEatx3vx4ZC37AnAG1b đạt mọi
 * mục kiểm được trừ idle bị reboot cắt khoảng 6-7/12 phút; chưa
 * web-check trọn vòng trên 4d64fcd42).
 * Quy trình 6 bước: Planning (đối chiếu sổ pilot, dot-3250,
 * dot-3101, dot-3245, dot-3251, dot-3249, final23, final24, bộ
 * ảnh trên đĩa) → Review (senior tự phê duyệt GO có điều kiện
 * sáu chặng, NO-GO năm tuyên bố, sáu residual nói thẳng kèm câu
 * mẫu) → Development (chỉ checklist này + khóa test) → Testing
 * (khóa này: số đếm, kiểm kê mười sáu slug hai kích thước
 * final23, điều kiện bắt buộc sát giờ gồm idle chạy lại trọn
 * vẹn, residual, dự phòng reboot/bộ nhớ thấp/quota; không
 * login, không POST, không dựng bản mới) → Review (chưa chứng
 * minh thì ghi chưa chứng minh, 4d64fcd42 chưa kiểm tra trực
 * tiếp trọn vòng lúc kiểm kê) → Publishing (commit cục bộ chờ
 * parent; không merge/push, HO71 không đụng, bảy API portal
 * khác giữ tắt, không sang portal tiếp theo khi người dùng chưa
 * đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-screenshots-dot3257.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Kiểm kê thật trên đĩa ngày 2026-12-29: slug, tuyến, dung lượng
// máy tính 1440×900, dung lượng điện thoại 390×844, băm SHA-256
// mười hai ký tự đầu của từng tệp trong verify-demo-final23-shots.
const inventory: Array<[string, string, number, number, string, string]> = [
  ['01-dang-nhap', '/login', 93033, 69544, 'f9dbe1ef5843', 'd6131008f94b'],
  ['02-tong-quan', '/', 254074, 114243, '3967d5051b04', '9b1c208d367a'],
  ['03-gioi-thieu', '/gioi-thieu', 249873, 118521, '71ce99556804', 'ab3ca0966b88'],
  ['04-to-chuc', '/to-chuc', 143714, 68614, 'dbba90cd494c', '6722e6546b81'],
  ['05-khoa-phong', '/to-chuc/khoa-phong', 208658, 70020, '8b82416e10dd', '21340180e28d'],
  ['06-nhan-vien', '/to-chuc/nhan-vien', 208438, 81112, 'a2f6c5e5112d', 'e92d6867fb05'],
  ['07-nguoi-dung', '/to-chuc/nguoi-dung', 228463, 75852, '20e8a1d2e17a', 'bfd4f8b2101f'],
  ['08-vai-tro', '/to-chuc/vai-tro', 140945, 55214, '478359470d18', '23405d4fd1a0'],
  ['09-phan-quyen', '/to-chuc/phan-quyen', 95981, 56560, '2da9b7d1021e', 'ba8106c7050d'],
  ['10-menu', '/to-chuc/menu', 138702, 57419, '1ef162ea1555', 'de0ec72e902e'],
  ['11-thuoc', '/du-lieu-co-ban/thuoc', 198586, 72916, 'a4a9830638ca', '87696b86713a'],
  ['12-chan-doan', '/du-lieu-co-ban/chan-doan', 175521, 81868, '17954650c49f', 'de3fd23ccae9'],
  ['13-hang-muc-phi', '/thanh-toan/hang-muc-phi', 151925, 70249, '187c385ed2d7', 'f055c343f829'],
  ['14-giuong-benh', '/thanh-toan/giuong-benh', 227825, 81793, '64ce1df9c6f5', 'f0a579722079'],
  ['15-thong-bao', '/thong-bao', 189505, 65760, 'b62c64bb1b4e', 'f7ac5b841aad'],
  ['16-hoi-chan', '/he-thong/tu-van', 144801, 58687, '7ec961b29e3f', '3564bc46c56b'],
];

describe('dot3257 checklist GO/NO-GO và ảnh dự phòng demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO năm tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn màn phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live',
      'NO-GO tuyên bố final23 đã PASS trọn vòng gồm idle, bản của cơ sở `4d64fcd42` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final23 là ảnh của chính cơ sở `4d64fcd42`',
      'lượt final24 trên cơ sở `7f3379bbf` GATE_FAIL bộ nhớ nên 0 lần đăng nhập, 0 POST',
      'final23 tại cơ sở `9b8077b78`, BUILD_ID `UlOEatx3vx4ZC37AnAG1b`',
      'GO chỉ bằng bộ ảnh dự phòng 32/32',
      'NO-GO hoãn buổi giới thiệu',
      'không đăng nhập thử lại nhiều lần',
      'không chạy cleanup hay seed sát giờ demo',
      'bảy API portal khác và Sett.API giữ tắt',
      'HO71 không đụng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 99+1+0, final23 trừ idle reboot', () => {
    expect(99 + 1 + 0).toBe(100);
    for (const needle of [
      'Ma trận rà soát: 461/461 mục',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 99+1+0 = 100',
      'chưa đạt 100/100 sạch',
      'Bằng chứng trực tiếp gần nhất là final23 tại `9b8077b78`, đạt mọi mục kiểm được trừ idle bị reboot cắt',
      'cổng bộ nhớ đạt 1626 MB sau 45 giây chờ',
      'BUILD_ID `UlOEatx3vx4ZC37AnAG1b` thay BUILD_ID `PcrNIT7CuFQorkSDjJh1k` của final22',
      '36 họ máy tính 36/36 và điện thoại 36/36',
      'demo sáu chặng 6/6 với 22 màn, demo16 32/32',
      'retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68',
      'POST ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 12 POST',
      'đếm 22 bảng trước bằng sau',
      'Idle mười hai phút không hoàn thành: bắt đầu 15:57:01 ICT, máy ảo khởi động lại khoảng 16:03 tới 16:04 ICT',
      'final23 không chứng minh được phiên sau mười hai phút',
      'bộ ảnh final22 32/32 nay đã bị bộ final23 thay thế',
      'final18 tại `bebe193d9` là PARTIAL vì máy ảo khởi động lại cắt giữa demo16 ở 19/32 ảnh',
      'Lượt final24 trên cơ sở `7f3379bbf` là GATE_FAIL bộ nhớ, không phải bằng chứng đạt',
      'chờ cổng bộ nhớ 1215 giây, đỉnh RAM available 1280 MB, trung vị 566 MB',
      '0 lần đăng nhập, 0 POST, staging 3533 không khởi động, thư mục ảnh final24 demo16 trống 0 PNG',
      'Final24 không đóng idle, không thay bộ ảnh final23',
      'thư mục ảnh final24 demo16 trống 0 PNG sau GATE_FAIL không phải bộ dự phòng',
      'Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở `4d64fcd42` lúc kiểm kê',
      '32 tệp trong `src` đổi với 276 dòng thêm và 276 dòng xóa',
      '938 tệp kiểm thử đơn vị và 6208 khai báo kiểm thử',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('kiểm kê ảnh final23 đủ 32/32, mười sáu slug hai kích thước, tổng dung lượng khớp', () => {
    expect(inventory).toHaveLength(16);
    const total = inventory.reduce((sum, row) => sum + row[2] + row[3], 0);
    expect(total).toBe(4048416);
    for (const [slug, route, desktop, mobile, desktopHash, mobileHash] of inventory) {
      expect(doc, slug).toContain(`| \`${slug}\` | \`${route}\` | ${desktop}, \`${desktopHash}\` | ${mobile}, \`${mobileHash}\` |`);
    }
    for (const needle of [
      'verify-demo-final23-shots/demo16/',
      'đủ **32/32 tệp**, mười sáu slug',
      'tổng dung lượng 4048416 byte',
      '31/32 tệp trùng băm với bộ final22',
      'chỉ khác ảnh máy tính `11-thuoc` (198586 byte so với 171570 byte của final22), chênh ròng đúng dương 27016 byte của tổng',
      'Bộ dở dang final18 demo16 chỉ có 19/32 tệp',
      'thư mục final24 demo16 trống 0 PNG sau GATE_FAIL',
      'Đây vẫn là bộ ảnh mới nhất có đủ ảnh vì thư mục final24 demo16 trống 0 PNG sau GATE_FAIL',
      '29 PNG ngoài demo16 và thiếu hai ảnh after-idle vì reboot cắt idle',
      'không phải ảnh của chính cơ sở `4d64fcd42`',
      'không trộn ảnh cũ và ảnh mới trong cùng một buổi',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện bắt buộc sát giờ và mốc thời gian quyết định', () => {
    for (const needle of [
      'Cổng lõi còn sống',
      'portal Next.js 3533 tại `http://127.0.0.1:3533`',
      'Cổng bộ nhớ khi dựng lại (rebuild gate RAM)',
      'bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536',
      'không hạ cổng, không ép dựng dưới cổng, không tạo bộ nhớ ảo',
      'Ba mươi sáu họ chức năng đạt trực tiếp',
      'Phiên rảnh (idle) đạt trên bản sẽ trình diễn',
      'final23 chưa chứng minh được idle mười hai phút vì reboot cắt ở khoảng sáu tới bảy phút',
      'Đăng nhập an toàn đúng một lần',
      'Sai một lần là dừng và điều tra',
      'Bộ ảnh dự phòng 32/32 mở được ngoại tuyến',
      'sao lưu bộ ảnh final23 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy ảo',
      'Dữ liệu mẫu khớp sổ',
      'kiểm tra chỉ đọc ZZFAKE theo dot-3251',
      'Sáu residual đã đọc lại',
      'Tập dượt trọn mười phút ít nhất một lần',
      'trước giờ demo hai giờ kiểm cổng lõi, bộ nhớ, quota bằng ghi thử thật',
      'trước mười lăm phút đóng băng thay đổi',
      'Thiếu một mục chặn là không GO trực tiếp',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('sáu residual nói thẳng kèm câu mẫu, không residual nào bị giấu', () => {
    for (const needle of [
      'Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu',
      'Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)',
      'Residual 3 — Sett.API và bảy API portal khác đang tắt theo lệnh một portal',
      'Residual 4 — Thông báo thời gian thực chưa chứng minh live',
      'Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật',
      'Residual 6 — Pilot còn PASS* vòng 11 và chưa nghiệm thu với nhân viên thật',
      'Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn',
      'Phần danh mục nhà cung cấp đang chờ DDL và dữ liệu thật',
      'tối nay chỉ giới thiệu portal quản trị nền đầu tiên',
      'Tối nay tôi trình diễn đọc thông báo và hội chẩn',
      'Dữ liệu trên màn là dữ liệu mẫu có đánh dấu ZZFAKE',
      'Đây là portal đầu tiên để xem và đánh giá',
      'hub thông báo gốc chưa có xác thực theo residual dot-3249',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('dự phòng reboot, bộ nhớ thấp, quota và các sự cố sát giờ', () => {
    for (const needle of [
      'Máy ảo khởi động lại (VM reboot) trước giờ demo',
      'staging 3533 không tự lên lại sau reboot như final8, final12, final18 và final23 đã chứng minh',
      'Máy ảo khởi động lại giữa buổi demo',
      'Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB',
      'Final16 đỉnh 1357 MB dưới cổng nên không dựng lại và không đăng nhập',
      'final23 đạt cổng 1626 MB sau 45 giây chờ tại `9b8077b78` nhưng idle bị reboot cắt',
      'final24 GATE_FAIL đỉnh 1280 MB sau 1215 giây chờ trên `7f3379bbf`, 0 lần đăng nhập, 0 POST',
      'RAM available dao động 1158 MB tới 2950 MB',
      'quota workspace cũng đã chạm ngay khi tạo worktree thưa của dot-3250',
      'Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng không mở được',
      'đĩa còn khoảng 51 GB trống vẫn không chứng minh còn quota workspace',
      'không đụng worktree đang khóa hay HO71',
      'Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa',
      'Phiên hết hạn giữa buổi',
      'Quyết định GO cuối cùng thuộc parent',
      'không chuyển sang portal tiếp theo cho tới khi người dùng đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tài liệu tham chiếu tồn tại thật và chốt cũ bị thay thế rõ ràng', () => {
    for (const rel of [
      'docs/demo-gonogo-screenshots-dot3250.md',
      'docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md',
      'docs/kich-ban-demo-ra-soat-dot3245.md',
      'docs/pilot100-tracker.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/pilot-residual-production-dot3249.md',
      'docs/test-deploy-matrix.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(norm(doc)).toContain('không cầm nhầm chốt dot-3250, residual dot-3242 hay bản rà soát dot-3238 đã bị thay thế');
  });

  it('không khẳng định sai, không ký tự Trung Quốc, tiếng Việt có dấu', () => {
    for (const forbidden of [
      'pilot 100/100 sạch',
      'đã sẵn sàng vận hành thật',
      'final23 đã PASS trọn vòng tại',
      'bộ ảnh final23 là ảnh của chính cơ sở `4d64fcd42` chụp',
      'final24 đã PASS',
      'GO vận hành thật tại bệnh viện ngay',
    ]) {
      expect(norm(doc), forbidden).not.toContain(forbidden);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

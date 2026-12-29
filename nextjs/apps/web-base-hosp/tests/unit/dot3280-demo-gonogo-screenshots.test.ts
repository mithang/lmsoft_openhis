import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3280 checklist GO/NO-GO + kiểm kê ảnh final27 32/32 demo
 * tối 30/12 web-base-hosp, cơ sở V2.2 cedfe23c8 (461/461 mục,
 * pilot 99+1+0, final27 tại cbbfe90d7 BUILD_ID
 * YI8HjfCGOipL2pBzUxQLE PASS toàn bộ gồm idle 12 phút trọn vẹn
 * 18:36:57-18:48:57 ICT, cổng 1803 MB ngay mẫu đầu, 1 đăng nhập,
 * 36/36 hai kích thước, demo 6/6, demo16 32/32 tổng 4021400 byte,
 * counts 22 bảng không đổi; delta src tới cedfe23c8 chỉ chú thích
 * dấu tiếng Việt, chưa web-check trọn vòng trên cedfe23c8).
 * Quy trình 6 bước: Planning (đối chiếu báo cáo final27, bộ ảnh
 * trên đĩa, dot-3271, dot-3270, dot-3266, dot-3251) → Review
 * (senior tự phê duyệt GO có điều kiện sáu chặng, NO-GO năm tuyên
 * bố, sáu residual nói thẳng kèm câu mẫu) → Development (chỉ
 * checklist này + khóa test) → Testing (khóa này: số đếm, kiểm kê
 * mười sáu slug hai kích thước final27, điều kiện bắt buộc sát
 * giờ gồm dựng lại và web-check trên bản sẽ trình diễn, residual,
 * dự phòng reboot/bộ nhớ thấp/quota; không login, không POST,
 * không dựng bản mới) → Review (chưa chứng minh thì ghi chưa
 * chứng minh, cedfe23c8 chưa kiểm tra trực tiếp trọn vòng lúc
 * kiểm kê) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, bảy API portal khác giữ tắt,
 * không sang portal tiếp theo khi người dùng chưa đồng ý).
 * Test chỉ khóa nội dung docs trong repo, không phụ thuộc đường
 * dẫn ngoài repo.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-screenshots-dot3280.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Kiểm kê thật trên đĩa ngày 2026-12-29: slug, tuyến, dung lượng
// máy tính 1440×900, dung lượng điện thoại 390×844, băm SHA-256
// mười hai ký tự đầu của từng tệp trong verify-demo-final27-shots.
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
  ['11-thuoc', '/du-lieu-co-ban/thuoc', 171570, 72916, 'b8992d5160ce', '87696b86713a'],
  ['12-chan-doan', '/du-lieu-co-ban/chan-doan', 175521, 81868, '17954650c49f', 'de3fd23ccae9'],
  ['13-hang-muc-phi', '/thanh-toan/hang-muc-phi', 151925, 70249, '187c385ed2d7', 'f055c343f829'],
  ['14-giuong-benh', '/thanh-toan/giuong-benh', 227825, 81793, '64ce1df9c6f5', 'f0a579722079'],
  ['15-thong-bao', '/thong-bao', 189505, 65760, 'b62c64bb1b4e', 'f7ac5b841aad'],
  ['16-hoi-chan', '/he-thong/tu-van', 144801, 58687, '7ec961b29e3f', '3564bc46c56b'],
];

describe('dot3280 checklist GO/NO-GO và ảnh final27 demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO năm tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn màn phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live',
      'NO-GO tuyên bố bản của cơ sở `cedfe23c8` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final27 là ảnh của chính cơ sở `cedfe23c8`',
      'final27 tại cơ sở `cbbfe90d7`, BUILD_ID `YI8HjfCGOipL2pBzUxQLE`, PASS toàn bộ gồm idle mười hai phút',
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

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 99+1+0, final27 PASS gồm idle', () => {
    expect(99 + 1 + 0).toBe(100);
    for (const needle of [
      'Ma trận rà soát: 461/461 mục',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 99+1+0 = 100',
      'chưa đạt 100/100 sạch',
      'Bằng chứng trực tiếp gần nhất là final27 tại `cbbfe90d7`, PASS toàn bộ gồm idle',
      'bộ nhớ khả dụng 1803 MB (cổng 1400 MB không hạ, chờ 0 giây)',
      'BUILD_ID `YI8HjfCGOipL2pBzUxQLE` thay BUILD_ID `0z8WhG_9qTzqbUoqbLTUz` của final26',
      'đúng một lần đăng nhập demo thành công lần đầu lúc 18:31:13 ICT',
      '36 họ máy tính 36/36 và điện thoại 36/36',
      'demo sáu chặng 6/6 với 22 màn, demo16 32/32',
      'retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68',
      'POST ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 10 POST',
      '14 POST âm tính ZZFAKE đều bị từ chối và 0 write thành công',
      'đếm 22 bảng trước bằng sau',
      'Idle mười hai phút chạy trọn từ 18:36:57 tới 18:48:57 ICT',
      'từ đăng nhập tới sau idle là 17,73 phút',
      'Trang `/to-chuc` còn 6 ký tự Trung Quốc',
      'final26 tại `ca78b5a3d` BUILD_ID `0z8WhG_9qTzqbUoqbLTUz` PASS toàn bộ gồm idle mười hai phút, nay đã bị final27 thay thế',
      'final24 trên cơ sở `7f3379bbf` GATE_FAIL bộ nhớ, đỉnh 1280 MB',
      'thư mục ảnh final24 demo16 trống 0 PNG',
      'Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở `cedfe23c8` lúc kiểm kê',
      'chỉ là sửa dấu tiếng Việt trong chú thích (25 tệp, 112 dòng đổi, toàn bộ dòng đổi đều nằm trong chú thích, thư mục `public` không đổi)',
      'không được bỏ qua bằng lập luận chênh lệch nhỏ hay chỉ là chú thích',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('kiểm kê ảnh final27 đủ 32/32, mười sáu slug hai kích thước, tổng dung lượng khớp', () => {
    expect(inventory).toHaveLength(16);
    const total = inventory.reduce((sum, row) => sum + row[2] + row[3], 0);
    expect(total).toBe(4021400);
    for (const [slug, route, desktop, mobile, desktopHash, mobileHash] of inventory) {
      expect(doc, slug).toContain(`| \`${slug}\` | \`${route}\` | ${desktop}, \`${desktopHash}\` | ${mobile}, \`${mobileHash}\` |`);
    }
    for (const needle of [
      'verify-demo-final27-shots/demo16/',
      'đủ **32/32 tệp**, mười sáu slug',
      'tổng dung lượng 4021400 byte',
      '30/32 tệp trùng băm',
      'chỉ hai ảnh màn thuốc `11-thuoc` khác ở cả hai kích thước (máy tính 171570 byte so với 198586 byte, điện thoại 72916 byte so với 73807 byte)',
      'Bộ chính thức là final27 theo cơ sở và BUILD_ID, không trộn hai bộ',
      '31 PNG (trang chủ, demo sáu chặng, retest vòng 61 và vòng 100, validation, sau idle), tổng 63 PNG',
      'Bộ dở dang 19/32 của final18',
      'không phải ảnh của chính cơ sở `cedfe23c8`',
      'không trộn ảnh cũ và ảnh mới trong cùng một buổi',
      'tổng bộ final27 nhỏ hơn final26 27907 byte',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện bắt buộc sát giờ gồm dựng lại, web-check và mốc thời gian quyết định', () => {
    for (const needle of [
      'Cổng lõi còn sống',
      'portal Next.js 3533 tại `http://127.0.0.1:3533`',
      'Cổng bộ nhớ khi dựng lại (rebuild gate RAM)',
      'bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536',
      'không hạ cổng, không ép dựng dưới cổng, không tạo bộ nhớ ảo',
      'Final27 đạt cổng 1803 MB ngay mẫu đầu tại `cbbfe90d7`',
      'Dựng lại và web-check trên bản sẽ trình diễn',
      'ba mươi sáu họ chức năng đạt trực tiếp ở cả hai kích thước (36/36 máy tính và 36/36 điện thoại',
      'Không dùng kết quả final27 để bỏ qua kiểm tra sát giờ trên bản khác cơ sở',
      'Phiên rảnh (idle) đạt trên bản sẽ trình diễn',
      'Đăng nhập an toàn đúng một lần',
      'sai một lần là dừng và điều tra',
      'Bộ ảnh dự phòng 32/32 mở được ngoại tuyến',
      'sao lưu bộ ảnh final27 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy ảo',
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
      'còn 6 ký tự Trung Quốc trên màn `/to-chuc` ở cả hai kích thước theo final27',
      'Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn',
      'Phần danh mục nhà cung cấp đang chờ DDL và dữ liệu thật',
      'Tối nay chỉ giới thiệu portal quản trị nền đầu tiên',
      'Tối nay tôi trình diễn đọc thông báo và hội chẩn',
      'Dữ liệu trên màn là dữ liệu mẫu có đánh dấu ZZFAKE',
      'Đây là portal đầu tiên để xem và đánh giá',
      'hub thông báo gốc chưa có xác thực theo residual dot-3270',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('dự phòng reboot, bộ nhớ thấp, quota và các sự cố sát giờ', () => {
    for (const needle of [
      'Máy ảo khởi động lại (VM reboot) trước giờ demo',
      'staging 3533 không tự lên lại sau reboot',
      'Máy ảo khởi động lại giữa buổi demo',
      'Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB',
      'final24 GATE_FAIL đỉnh 1280 MB và final27 đạt 1803 MB',
      'Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng không mở được',
      'đĩa còn trống không chứng minh còn quota workspace',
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
      'docs/demo-gonogo-screenshots-dot3271.md',
      'docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md',
      'docs/kich-ban-demo-ra-soat-dot3266.md',
      'docs/pilot100-tracker.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/pilot-residual-production-dot3270.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(norm(doc)).toContain('không cầm nhầm chốt dot-3271 hay dot-3264 đã bị thay thế');
  });

  it('không khẳng định sai, không ký tự Trung Quốc, tiếng Việt có dấu', () => {
    for (const forbidden of [
      'pilot 100/100 sạch',
      'đã sẵn sàng vận hành thật',
      'bộ ảnh final27 là ảnh của chính cơ sở `cedfe23c8` chụp',
      'final24 đã PASS',
      'GO vận hành thật tại bệnh viện ngay',
    ]) {
      expect(norm(doc), forbidden).not.toContain(forbidden);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3195 checklist GO/NO-GO + kiểm kê ảnh dự phòng 32/32 demo
 * tối 30/12 web-base-hosp, cơ sở V2.2 2dddfa644 (461/461 mục,
 * pilot 99+1+0, final15 PASS trọn vòng gồm idle 12 phút tại
 * bef37a360 BUILD_ID r_jTs34KDtCHFTx13IZue, cổng RAM 1402 MB;
 * final16 GATE_FAIL đỉnh 1357 MB 0 login, final17 tại
 * 2dddfa644 đang chạy cổng 1455 MB chưa có kết quả).
 * Quy trình 6 bước: Planning (đối chiếu sổ pilot, dot-3188,
 * dot-3101, dot-3183, dot-3180, dot-3187, final15, final16,
 * final17 đang chạy, bộ ảnh trên đĩa) → Review (senior tự phê duyệt GO có điều kiện sáu chặng,
 * NO-GO năm tuyên bố, sáu residual nói thẳng kèm câu mẫu) →
 * Development (chỉ checklist này + khóa test) → Testing (khóa
 * này: số đếm, kiểm kê mười sáu slug hai kích thước final15,
 * điều kiện bắt buộc sát giờ, residual, dự phòng
 * reboot/bộ nhớ thấp/quota; không login, không POST, không dựng
 * bản mới) → Review (chưa chứng minh thì ghi chưa chứng minh,
 * 2dddfa644 chưa kiểm tra trực tiếp trọn vòng lúc kiểm kê) → Publishing
 * (commit cục bộ chờ parent; không merge/push, HO71 không đụng,
 * bảy API portal khác giữ tắt, không sang portal tiếp theo khi
 * người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-screenshots-dot3195.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Kiểm kê thật trên đĩa ngày 2026-12-29: slug, tuyến, dung lượng
// máy tính 1440×900, dung lượng điện thoại 390×844, băm SHA-256
// mười hai ký tự đầu của từng tệp trong verify-demo-final15-shots.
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

describe('dot3195 checklist GO/NO-GO và ảnh dự phòng demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO năm tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn màn phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live',
      'NO-GO tuyên bố bản của cơ sở `2dddfa644` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final15 là ảnh của chính cơ sở `2dddfa644`',
      'final15 PASS trọn vòng tại cơ sở `bef37a360`, BUILD_ID `r_jTs34KDtCHFTx13IZue`',
      'GO chỉ bằng bộ ảnh dự phòng 32/32',
      'NO-GO hoãn buổi giới thiệu',
      'không đăng nhập thử lại nhiều lần',
      'không chạy cleanup hay seed sát giờ demo',
      'bảy API portal khác và Sett.API giữ tắt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 99+1+0, final15 PASS gồm idle', () => {
    expect(99 + 1 + 0).toBe(100);
    for (const needle of [
      'cơ sở V2.2 `2dddfa644`',
      'Ma trận rà soát: 461/461 mục',
      '461 PASS, 0 PARTIAL, 77 mục SIGNED-OFF',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* ở vòng 11',
      'bảng nhà cung cấp `xt_mldz` vắng',
      'PASS* không phải PASS sạch và không được nâng khống',
      'chưa đạt 100/100 sạch',
      'Bằng chứng trực tiếp gần nhất là final15 tại `bef37a360`, kết luận PASS trọn vòng, gồm idle mười hai phút',
      'cổng bộ nhớ đạt 1402 MB sau 75 giây chờ (cổng 1400 MB không hạ, các mẫu 1000, 1227, 1087, 1182, 1262 rồi 1402 MB)',
      'BUILD_ID `r_jTs34KDtCHFTx13IZue` thay BUILD_ID `5pev1PRKsstNo4sIYGzkH` của final12',
      '36 họ máy tính 36/36 và điện thoại 36/36',
      'demo sáu chặng 6/6 với 22 màn, demo16 32/32',
      'retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68',
      'POST ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 11 POST `/api/thong-bao` tự động của giao diện)',
      'write âm tính ZZFAKE đều bị từ chối và 0 write thành công',
      'đếm 22 bảng trước bằng sau',
      'Idle mười hai phút đạt: phiên không bị đá về đăng nhập',
      'tổng 17,84 phút tính từ lúc đăng nhập',
      'Final15 đóng trọn phần còn thiếu của final12 (36 họ hai kích thước, validation, idle, demo16 đủ 32/32)',
      'tổng 12 ký tự trên mỗi kích thước màn hình',
      'Staging 3533 đã dừng có kiểm soát sau final15',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(norm(doc)).not.toContain('100 vòng PASS sạch');
    expect(norm(doc)).not.toContain('pilot đạt 100/100');
  });

  it('lịch sử final11 tới final17 và chênh lệch tới 2dddfa644 nói thẳng', () => {
    for (const needle of [
      'final11 tại `d9570ea55` PASS toàn bộ gồm idle mười hai phút',
      'final12 tại `caed3b9df` bị máy ảo khởi động lại cắt khoảng 11:41 ICT ngày 2026-12-29 giữa demo16, mới 21/32 ảnh, chưa chạy 36 họ, validation và idle, nên không PASS trọn vòng',
      'final13 đỉnh bộ nhớ khả dụng 1398 MB và final14 đỉnh 1185 MB, cả hai dưới cổng 1400 MB không hạ, không dựng lại, không đăng nhập lần nào, thư mục ảnh trống',
      'Bộ dở dang 21/32 của final12 và thư mục ảnh trống của final13, final14 không phải bộ dự phòng; bộ dự phòng chính thức nay là bộ final15 32/32',
      'Final16 tại `caef9ca54` dừng ở cổng bộ nhớ: chờ khoảng hai mươi phút (1215 giây), đỉnh bộ nhớ khả dụng 1357 MB dưới cổng 1400 MB không hạ, trung vị 277 MB, nên không dựng lại, không khởi động staging, 0 đăng nhập, 0 POST, thư mục ảnh final16 trống 0 PNG',
      'final16 không phải bằng chứng trọn vòng và không thay final15',
      'Final17 tại chính cơ sở `2dddfa644` đang chạy lúc kiểm kê dot-3195 (khoảng 13:21 ICT ngày 2026-12-29): cổng bộ nhớ đạt 1455 MB ngay mẫu đầu, đang dựng bản heap 1536, thư mục ảnh final17 còn trống 0 PNG lúc kiểm kê',
      'không tuyên bố final17 đạt hay hỏng',
      'Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở `2dddfa644` lúc kiểm kê',
      'đã hợp nhất dot-3177 tới dot-3188 (rà soát tập dượt dot-3183, planning kinh doanh dot-3184, dấu tiếng Việt dot-3179 và dot-3185, kiểm tra ZZFAKE chỉ đọc dot-3180, residual dot-3181 và dot-3187, chốt GO/NO-GO dot-3182 và dot-3188) và các commit đếm kiểm thử final15, final16 của parent',
      'sổ pilot không đổi trong khoảng này',
      '38 tệp trong `src` đổi với 243 dòng thêm và 243 dòng xóa, toàn bộ là sửa dấu tiếng Việt trong chú thích ở dot-3185',
      'thư mục `public` không đổi',
      'Đếm kiểm thử final16 là 893 tệp kiểm thử đơn vị và 5871 khai báo kiểm thử trong `docs/test-deploy-matrix.md`; đó là đếm tĩnh, không phải bằng chứng trực tiếp',
      'không tự đánh dấu điều kiện nào đã đạt trên `2dddfa644`',
      'không nói là bản của `2dddfa644`',
      'Bộ nhớ, đĩa, quota và reboot lúc kiểm kê dot-3195 (2026-12-29 khoảng 13:21 ICT)',
      'RAM available đo trong slice là 645 MB lúc mở slice, rồi 1521 MB, 1132 MB và 1006 MB trong lúc final17 đang dựng bản, dao động mạnh theo các agent song song',
      'tám cổng lõi 1433, 6379, 41142, 7001, 5208, 8015, 8016, 5333 đang mở, còn staging 3533, Sett.API 7002 và bảy API portal khác 5320, 5331, 5332, 5334, 5335, 5336, 5337 đang đóng',
      'Đĩa hệ thống còn khoảng 51 GB trống và worktree thưa của dot-3195 chỉ gồm `nextjs/apps/web-base-hosp` tạo được, nhưng ghi thử nhỏ đó không chứng minh quota còn đủ cho worktree đầy đủ hay bản dựng',
      'quota workspace đã chạm giới hạn thật khi tạo worktree đầy đủ của dot-3174 ngày 2026-12-29',
      'nhìn dung lượng đĩa trống không đủ kết luận còn quota',
      'final15 đạt cổng 1402 MB sau 75 giây và final17 đạt cổng 1455 MB ngay mẫu đầu cho thấy cửa sổ bộ nhớ có thật nhưng hẹp',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(norm(doc)).not.toContain('final12 PASS toàn bộ');
    expect(norm(doc)).not.toContain('final13 PASS toàn bộ');
    expect(norm(doc)).not.toContain('final14 PASS toàn bộ');
  });

  it('kiểm kê ảnh dự phòng đủ 32/32 final15, khác final11 đúng một tệp', () => {
    expect(inventory).toHaveLength(16);
    expect(new Set(inventory.map(([slug]) => slug)).size).toBe(16);
    const total = inventory.reduce((sum, row) => sum + row[2] + row[3], 0);
    expect(total).toBe(4052388);
    for (const needle of [
      'Kiểm kê bộ ảnh dự phòng 32/32 hiện có',
      'verify-demo-final15-shots/demo16/',
      'đủ **32/32 tệp**, mười sáu slug, mỗi slug một bản máy tính 1440×900 và một bản điện thoại 390×844',
      'tổng dung lượng 4052388 byte',
      '31/32 tệp trùng nguyên dung lượng và băm, chỉ khác một tệp là ảnh máy tính `04-to-chuc` 174702 byte băm `63cd53a87b23` thay 143714 byte băm `dbba90cd494c` của final11',
      'không trộn hai bộ để giả thành bộ mới, bộ dự phòng chính thức là trọn bộ final15',
      'còn 31 PNG ngoài demo16, tổng dung lượng 4249577 byte, gồm đủ hai ảnh after-idle',
      '`after-idle-home-desktop.png` 252797 byte băm `f663709ee663`',
      '`after-idle-home-mobile.png` 114243 byte băm `9b1c208d367a`',
      '31 ảnh đó không thay bộ dự phòng 32/32',
      'mười hai ký tự đầu của SHA-256',
      'Ảnh không đưa vào kho mã',
      'ảnh chụp trước tại cơ sở `bef37a360`, không phải ảnh của chính cơ sở `2dddfa644`',
      'chưa có ảnh chụp lại trên `2dddfa644` để chứng minh (thư mục ảnh final16 và final17 đều trống 0 PNG lúc kiểm kê)',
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
      'dùng bộ ảnh dở dang 21/32 của final12 hay thư mục ảnh trống của final13, final14 làm dự phòng',
      'không tự hợp nhất, không tự đẩy',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/demo-gonogo-screenshots-dot3188.md',
      'docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md',
      'docs/pilot100-tracker.md',
      'docs/kich-ban-demo-ra-soat-dot3183.md',
      'docs/zzfake-verify-readonly-dot3180.md',
      'docs/pilot-residual-production-dot3187.md',
      'docs/test-deploy-matrix.md',
      'tests/unit/dot3195-demo-gonogo-screenshots.test.ts',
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
      'Staging 3533 đã dừng có kiểm soát sau final15, final16 không khởi động staging vì dừng ở cổng bộ nhớ, và staging không tự lên lại sau reboot như final8 và final12 đã chứng minh',
      'Cổng bộ nhớ khi dựng lại (rebuild gate RAM)',
      'nếu phải dựng lại trên `2dddfa644` thì bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536',
      'Lúc kiểm kê dot-3195 RAM available đo 645 MB, 1521 MB, 1132 MB và 1006 MB dao động theo agent song song và slice không dựng lại; final15 đạt cổng 1402 MB sau 75 giây, final16 đỉnh 1357 MB sau 1215 giây chờ dưới cổng nên không dựng lại và không đăng nhập, final17 đạt cổng 1455 MB ngay mẫu đầu và đang dựng lúc kiểm kê nhưng chưa có kết quả trọn vòng',
      'chạy trọn vòng web-check (demo16 đủ 32/32, 36 họ hai kích thước, validation, idle mười hai phút) với ngân sách đăng nhập mới',
      'trình diễn trên BUILD_ID final15 đã kiểm chứng trọn vòng và nói đúng cơ sở `bef37a360`',
      'một bản dựng tại một thời điểm, không hạ cổng, không ép dựng dưới cổng',
      'Ba mươi sáu họ chức năng đạt trực tiếp',
      '36 họ chức năng ở cả máy tính 1440×900 và điện thoại 390×844',
      'Final15 đã đạt mục này tại `bef37a360`, nhưng bản sẽ trình diễn sát giờ vẫn phải kiểm lại',
      'Phiên rảnh (idle) đạt trên bản sẽ trình diễn',
      'final15 đã chứng minh idle mười hai phút tại `bef37a360`',
      'để phiên rảnh ít nhất mười hai phút không bị đá về đăng nhập',
      'Không dùng idle final15 để bỏ qua kiểm tra sát giờ',
      'phiên trượt ba mươi phút',
      'Đăng nhập an toàn đúng một lần',
      'http://127.0.0.1:5208',
      'Sai một lần là dừng và điều tra',
      'không tự cập nhật cơ sở dữ liệu để mở khóa',
      'Bộ ảnh dự phòng 32/32 mở được ngoại tuyến',
      'sao lưu bộ ảnh final15 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy ảo',
      'ảnh bị đá về trang đăng nhập đội lốt màn chức năng',
      'kiểm tra chỉ đọc ZZFAKE theo dot-3180',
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
      'final15 ghi nhận tổng 12 ký tự trên mỗi kích thước màn hình ở 36 họ',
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
      'hub thông báo gốc chưa có xác thực theo residual dot-3187',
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
      'Máy ảo khởi động lại (VM reboot) trước giờ demo, như final12 bị cắt khoảng 11:41 ICT ngày 2026-12-29',
      'không suy ra đạt từ trạng thái trước reboot',
      'staging 3533 không tự lên lại sau reboot như final8 và final12 đã chứng minh, phải khởi động lại có kiểm soát',
      'Máy ảo khởi động lại giữa buổi demo',
      'Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB',
      'NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo',
      'GO chỉ bằng bộ ảnh dự phòng 32/32 hoặc NO-GO hoãn',
      'Lượt final4 đã dừng đúng luật này với đỉnh 613 MB',
      'final11 đạt cổng 1491 MB ngay mẫu đầu, final12 đạt cổng 1453 MB nhưng bị reboot cắt giữa demo16, final13 đỉnh 1398 MB, final14 đỉnh 1185 MB và final16 đỉnh 1357 MB sau 1215 giây chờ đều dưới cổng nên không dựng lại và không đăng nhập, final15 đạt cổng 1402 MB sau 75 giây và PASS trọn vòng, final17 đạt cổng 1455 MB ngay mẫu đầu và đang dựng lúc kiểm kê dot-3195 nhưng chưa có kết quả trọn vòng',
      'lúc kiểm kê RAM available đo 645 MB, 1521 MB, 1132 MB và 1006 MB dao động theo agent song song và slice bị cấm dựng lại, nên chưa có bản dựng `2dddfa644` được kiểm chứng trọn vòng lúc kiểm kê; quota workspace cũng đã chạm khi tạo worktree đầy đủ của dot-3174, worktree thưa của dot-3195 tạo được không chứng minh quota đủ cho bản dựng',
      'không tắt bừa cổng lõi',
      'NO-GO trình diễn chay không đường lui',
      'quota workspace chạm giới hạn',
      'kiểm tra quota bằng ghi thử thật vì đĩa còn khoảng 51 GB trống vẫn không chứng minh còn quota workspace, và đĩa còn khoảng 41 GB trống đã từng chạm quota ở dot-3174',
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
      'ảnh chụp tại cơ sở `2dddfa644`',
      'final16 đã PASS trọn vòng',
      'final17 đã PASS trọn vòng',
      'bộ ảnh final16 đủ 32/32',
      'bộ ảnh final17 đủ 32/32',
      'idle mười hai phút chưa đạt ở final15',
      'final12 đạt toàn bộ, gồm idle',
      'bộ ảnh final12 đủ 32/32',
      'bộ ảnh final13 đủ 32/32',
      'bộ ảnh final14 đủ 32/32',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
  });
});

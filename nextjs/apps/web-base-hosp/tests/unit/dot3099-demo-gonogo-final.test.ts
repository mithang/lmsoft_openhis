import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3099 chốt GO/NO-GO demo tối 30/12 web-base-hosp, cơ sở
 * V2.2 b91e525f7 (461/461 mục, pilot 97+1+2). Quy trình 6 bước:
 * Planning (đối chiếu sổ pilot, dot-3095, dot-3093, dot-3094,
 * bằng chứng web-checker demo cuối 2) → Review (senior tự phê
 * duyệt GO có điều kiện sáu chặng, NO-GO bốn tuyên bố, năm
 * residual nói thẳng) → Development (chỉ tài liệu chốt + khóa
 * này) → Testing (khóa này: số đếm, tuyến và tài liệu tham
 * chiếu tồn tại thật, residual, NO-GO/đường lui; không login,
 * không POST, không dựng bản mới) → Review (residual đối chiếu
 * bằng chứng trực tiếp, chưa chứng minh thì ghi chưa chứng
 * minh) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, không sang portal tiếp theo).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-final-dot3099.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const DEMO_ROUTES = [
  '/login',
  '/',
  '/gioi-thieu',
  '/to-chuc',
  '/to-chuc/khoa-phong',
  '/to-chuc/nhan-vien',
  '/to-chuc/nguoi-dung',
  '/to-chuc/vai-tro',
  '/to-chuc/phan-quyen',
  '/to-chuc/menu',
  '/du-lieu-co-ban/thuoc',
  '/du-lieu-co-ban/chan-doan',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/giuong-benh',
  '/thong-bao',
  '/he-thong/tu-van',
];

const routePage = (route: string) =>
  route === '/' ? 'src/app/page.tsx' : `src/app${route}/page.tsx`;

describe('dot3099 chốt GO/NO-GO demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO bốn tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận của senior: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn đường nội trú phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã được chứng minh lại',
      'GO chỉ bằng bộ ảnh dự phòng',
      'NO-GO hoãn buổi giới thiệu',
      'không đăng nhập thử lại nhiều lần',
      'không chạy cleanup hay seed sát giờ demo',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 97+1+2', () => {
    // Phép cộng sổ pilot phải khớp đúng một trăm vòng.
    expect(97 + 1 + 2).toBe(100);
    for (const needle of [
      'cơ sở V2.2 `b91e525f7`',
      'Ma trận rà soát: 461/461 mục',
      '461 PASS, 0 PARTIAL, 77 mục SIGNED-OFF',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 97+1+2 = 100',
      '97 vòng PASS sạch, 1 vòng PASS* và 2 vòng FAIL',
      'thay thế số cũ 96+1+3',
      'vòng 91 đã được kiểm tra lại trực tiếp đạt 36/36 checks',
      'Vòng PASS* là vòng 11',
      'Hai vòng FAIL là vòng 61 và vòng 100',
      'mỗi vòng còn đúng một check không đạt',
      '/api/noi-tru/benh-nhan` trả 502 vì Sett.API cổng 7002 đang tắt',
      'chưa tuyên bố đạt tuyệt đối',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    // Số cũ chỉ được nhắc như số đã thay thế, không làm trạng thái hiện hành.
    expect(norm(doc)).not.toContain('pilot ghi 96+1+3 theo chốt');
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
      'docs/demo-gonogo-zzfake-dot3095.md',
      'docs/kich-ban-demo-toi-30-12-dot3093.md',
      'docs/pilot100-tracker.md',
      'tests/unit/dot3099-demo-gonogo-final.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
    }
    expect(doc).toContain('docs/demo-gonogo-zzfake-dot3095.md');
    expect(doc).toContain('docs/kich-ban-demo-toi-30-12-dot3093.md');
  });

  it('checklist GO đủ cổng lõi, RAM gate, login một lần, ảnh dự phòng', () => {
    for (const needle of [
      'Checklist GO trước giờ demo (mục chặn)',
      'Thiếu một mục chặn là không GO trực tiếp',
      '1433',
      '6379',
      '41142',
      '7001',
      '5208',
      '5333',
      'http://127.0.0.1:3533',
      'Sett.API 7002 giữ tắt theo lệnh một portal',
      'khả dụng tối thiểu 1400 MB với heap 1536',
      'không hạ cổng, không ép dựng dưới cổng',
      'Đăng nhập đúng một lần sát giờ demo',
      'phiên trượt ba mươi phút',
      'Sai một lần là dừng và điều tra',
      '1440×900',
      '390×844',
      'mười sáu slug `01-dang-nhap` đến `16-hoi-chan`',
      'ảnh bị đá về trang đăng nhập đội lốt màn chức năng',
      'Verify chỉ đọc ZZFAKE theo dot-3095',
      'tải lại đúng một lần',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('mười sáu tuyến demo trong tài liệu tồn tại thật và export default', () => {
    for (const route of DEMO_ROUTES) {
      expect(doc, route).toContain(`\`${route}\``);
      const page = read(routePage(route));
      expect(page, routePage(route)).not.toBe('');
      expect(page, routePage(route)).toMatch(/export default/);
    }
  });

  it('năm residual ghi thẳng: CJK tổ chức, banner, realtime, vendor, Sett', () => {
    for (const needle of [
      'Năm residual phải nói thẳng',
      'Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc',
      'sáu ký tự Trung Quốc trên màn `/to-chuc`',
      'không phải tên bệnh viện thật và không bịa tên thay thế',
      'Residual 2 — Banner ba mục menu chưa hiển thị được',
      'Có 3 mục menu chưa hiển thị được.',
      'thiếu nhóm cha hoặc chưa có trang Next tương ứng',
      'Không bấm Ẩn trước buổi demo để che banner',
      'Residual 3 — Thông báo thời gian thực chưa chứng minh lại ở lượt cuối',
      'chặn mười một POST negotiate `/api/thong-bao`',
      'chưa được chứng minh lại trong lượt đó',
      'không gửi thông báo thật, không hứa tin đẩy tức thì',
      'Residual 4 — DDL và danh mục nhà cung cấp chưa có thật',
      'rỗng có kiểm soát không phải dữ liệu bảo hiểm y tế thật',
      'không phải DDL thật của nhà cung cấp',
      'xt_accessregistor',
      'Dzcf_CFYP_output',
      'Residual 5 — Sett.API đang tắt, vòng 61 và 100 còn FAIL',
      'Không bật Sett.API sát giờ chỉ để đổi màu con số',
      'chặn go-live, không chặn demo nếu nói rõ là giả',
      'trình đọc màn hình thật chưa làm được',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện NO-GO và đường lui đủ cổng lõi, khóa tài khoản, phiên hết hạn', () => {
    for (const needle of [
      'Điều kiện NO-GO và đường lui',
      'Bất kỳ cổng lõi nào tắt (1433, 6379, 41142, 7001, 5208, 5333, 3533)',
      'Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa',
      'không tự cập nhật cơ sở dữ liệu để mở khóa',
      'Bộ nhớ dưới cổng dựng lại 1400 MB',
      'Banner menu tăng số mục, menu của sáu chặng thiếu',
      'Verify ZZFAKE thấy dòng giả ngoài sổ',
      'Phiên hết hạn giữa buổi',
      'Kết bằng ảnh `02-tong-quan`',
      'Quyết định GO cuối cùng thuộc parent',
      'Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot 97+1+2',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('không khẳng định sai, không CJK, tiếng Việt có dấu đầy đủ', () => {
    for (const banned of [
      'dữ liệu giả là dữ liệu thật',
      'ZZFAKE là dữ liệu thật',
      'đây là bệnh nhân thật',
      'pilot đạt 100/100',
      'đã đạt đầy đủ khả năng tiếp cận',
      'đã hết ký tự Trung Quốc trên mọi màn',
      'thông báo thời gian thực đã đạt',
      'danh mục bảo hiểm y tế thật đã nạp',
      'nội trú đã trình diễn được',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'dữ liệu',
      'trình diễn',
      'bệnh viện',
      'kiểm thử',
      'tồn đọng',
      'giới thiệu',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});

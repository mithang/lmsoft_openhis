import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3095 slice6 checklist GO/NO-GO demo tối 30/12 + sổ ZZFAKE
 * web-base-hosp, cơ sở V2.2 83ea59d50 (461/461 mục, pilot
 * 96+1+3). Quy trình 6 bước: Planning (rà dot-3036 seed chạy
 * khô, họ ZZFAKE137/139/142/146/149/153/169/3036, kịch bản sáu
 * chặng dot-3088) → Review (senior tự phê duyệt ba mức GO trực
 * tiếp / GO chỉ bằng ảnh dự phòng / NO-GO hoãn; bác che lỗi
 * bằng dữ liệu mẫu và cleanup sát giờ demo) → Development (chỉ
 * tài liệu + khóa này) → Testing (khóa này: đủ mục, tuyến demo
 * và script nhắc tới tồn tại thật, không khẳng định giả là
 * thật; không login/POST/ghi DB, không chạy seed/cleanup) →
 * Review (đối chiếu sổ từng chặng với dot-3088/dot-3036, tồn
 * đọng vendor/Sett/CJK tên tổ chức ghi thẳng) → Publishing
 * (commit cục bộ chờ parent; không merge/push, HO71 không đụng,
 * không sang portal tiếp theo).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-zzfake-dot3095.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Tuyến demo sáu chặng (dot-3088), mỗi tuyến phải có page.tsx thật.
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
  route === '/'
    ? 'src/app/page.tsx'
    : `src/app${route}/page.tsx`;

describe('dot3095 tài liệu GO/NO-GO và sổ ZZFAKE', () => {
  it('đủ quy trình sáu bước, ba mức quyết định, nguyên tắc ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'GO trình diễn trực tiếp',
      'GO chỉ bằng bộ ảnh dự phòng',
      'NO-GO hoãn buổi giới thiệu',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật',
      'đếm về không trước go-live',
      '461/461 mục',
      'pilot ghi 96+1+3',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('sổ ZZFAKE đủ sáu chặng kèm cách nói rõ dữ liệu mẫu', () => {
    for (const needle of [
      'Sổ ZZFAKE theo sáu chặng demo',
      'Chặng 1 — Đăng nhập và trang chủ',
      'Chặng 2 — Tổ chức, con người và phân quyền',
      'Chặng 3 — Dữ liệu cơ bản dùng chung',
      'Chặng 4 — Thanh toán',
      'Chặng 5 — Thông báo và hội chẩn',
      'Chặng 6 — Kết và khung điện thoại',
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'ZZFAKE139',
      'dữ liệu giả có đánh dấu để trình diễn',
      'không phải bảng giá thật của bệnh viện',
      'không phải hồ sơ nhân sự thật',
      '01-dang-nhap',
      '16-hoi-chan',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('mọi tuyến demo nhắc trong tài liệu tồn tại thật và export default', () => {
    for (const route of DEMO_ROUTES) {
      expect(doc, route).toContain(`\`${route}\``);
      const page = read(routePage(route));
      expect(page, routePage(route)).not.toBe('');
      expect(page, routePage(route)).toMatch(/export default/);
    }
  });

  it('lệnh verify/cleanup ghi đủ mọi họ, chỉ ghi không chạy trong slice', () => {
    for (const script of [
      'verify-demo-zzfake3036.sql',
      'verify-zzfake139.sql',
      'verify-zzfake142-root.sql',
      'verify-zzfake146-menu.sql',
      'verify-zzfake149-isroot-grant.sql',
      'verify-zzfake153.sql',
      'verify-zzfake169-consult.sql',
      'verify-zzfake-must-change.sql',
      'cleanup-zzfake-must-change.sql',
      'cleanup-demo-zzfake3036.sql',
      'cleanup-zzfake169-consult.sql',
      'cleanup-zzfake149-isroot-grant.sql',
      'cleanup-zzfake146-menu.sql',
      'cleanup-zzfake142-root.sql',
      'cleanup-zzfake153.sql',
      'cleanup-zzfake139.sql',
    ]) {
      expect(doc, script).toContain(
        `~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/${script}`,
      );
      expect(
        existsSync(join(appRoot, 'scripts/fake-seed', script)),
        script,
      ).toBe(true);
    }
    for (const needle of [
      'chỉ ghi, không chạy trong slice này',
      'Slice dot-3095 không chạy bất kỳ lệnh nào',
      'mặc định chạy khô (`@DryRun = 1`',
      'trừ `Sys_Log`',
      'Còn dòng ZZFAKE không rõ họ thì dừng go-live',
      'tuyệt đối không chạy sát giờ demo',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    // Thứ tự cleanup theo phụ thuộc: 149 trước 142, 153 trước 139.
    const cleanupOrder = [
      'cleanup-zzfake149-isroot-grant.sql',
      'cleanup-zzfake142-root.sql',
      'cleanup-zzfake153.sql',
      'cleanup-zzfake139.sql',
    ].map((s) => doc.lastIndexOf(s));
    expect(cleanupOrder).toEqual([...cleanupOrder].sort((a, b) => a - b));
  });

  it('điều kiện NO-GO đủ cổng lõi, login khóa, RAM gate, ảnh dự phòng', () => {
    for (const needle of [
      'Checklist GO trước giờ demo',
      'Điều kiện NO-GO và đường lui',
      '1433',
      '6379',
      '41142',
      '7001',
      '5208',
      '5333',
      'http://127.0.0.1:3533',
      'tài khoản trình diễn bị khóa',
      'không thử lại',
      'cổng bộ nhớ dựng lại vẫn là khả dụng tối thiểu 1400 MB',
      'heap 1536',
      'không hạ cổng',
      'Bộ ảnh dự phòng thiếu slug',
      'ảnh là trang đăng nhập đội lốt màn chức năng',
      'phiên trượt ba mươi phút',
      '1440×900',
      '390×844',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tồn đọng vendor/Sett/CJK tên tổ chức ghi thẳng, không che', () => {
    for (const needle of [
      'Tồn đọng trung thực: nhà cung cấp, Sett, tên tổ chức',
      'không phải DDL thật của nhà cung cấp',
      'xt_accessregistor',
      'Dzcf_CFYP_output',
      'Sett.API đang tắt',
      '/api/noi-tru/benh-nhan',
      'sáu ký tự Trung Quốc ở tên tổ chức demo',
      'không phải tên bệnh viện thật',
      'chưa có script cleanup trong repo',
      'chặn go-live',
      'Khoa/phòng mã `ZZFAKE` chưa rõ họ',
      'trình đọc màn hình thật chưa làm được',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('không khẳng định dữ liệu giả là thật, không CJK, có dấu tiếng Việt', () => {
    // Khẳng định sai phải vắng mặt; câu phủ định trung thực được phép.
    for (const banned of [
      'dữ liệu giả là dữ liệu thật',
      'ZZFAKE là dữ liệu thật',
      'đây là bệnh nhân thật',
      'bảng giá thật của bệnh viện là',
      'đã sẵn sàng demo',
      'đã đạt đầy đủ khả năng tiếp cận',
      'đã hết ký tự Trung Quốc trên mọi màn',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    // Tiếng Việt có dấu thật trong tài liệu, không viết trần không dấu.
    for (const needle of ['dữ liệu', 'trình diễn', 'bệnh viện', 'kiểm thử']) {
      expect(doc, needle).toContain(needle);
    }
  });
});

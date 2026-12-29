import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3093 slice4 tập dượt demo tối 30/12/2026 web-base-hosp,
 * cơ sở V2.2 83ea59d50, kế thừa khóa dot-3080/dot-3088.
 * Quy trình 6 bước: Planning (kịch bản sáu chặng đã có nhưng
 * chưa có bản tập dượt cuối gồm mốc phút, lời thoại đọc
 * nguyên văn, dự phòng thiếu bộ nhớ/phiên hết hạn, danh sách
 * GO/NO-GO và hỏi đáp theo sổ pilot thật 96 PASS + 1 PASS*
 * + 3 FAIL vòng 61/91/100) → Review (senior tự phê duyệt:
 * tài liệu mới giữ nguyên mười sáu tuyến, slug và quy ước
 * ZZFAKE đã khóa; nói thẳng tồn đọng residual, không hứa
 * ngoài portal đầu tiên) → Development (chỉ thêm tài liệu +
 * khóa này) → Testing (targeted vitest dot3093+dot3088+
 * dot3080, scanner tự chứng minh bắt mẫu sai; không
 * live/login/build) → Review (mọi route trong tài liệu có
 * trang thật src/app, không CJK/thiếu dấu, đủ ZZFAKE và
 * residual) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, không commit symlink hay
 * .env.local).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-toi-30-12-dot3093.md'),
  'utf8',
);
const norm = (text: string) => text.replace(/\s+/g, ' ');

const EXPECTED_ROUTES = [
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

const EXPECTED_SLUGS = [
  '01-dang-nhap',
  '02-tong-quan',
  '03-gioi-thieu',
  '04-to-chuc',
  '05-khoa-phong',
  '06-nhan-vien',
  '07-nguoi-dung',
  '08-vai-tro',
  '09-phan-quyen',
  '10-menu',
  '11-thuoc',
  '12-chan-doan',
  '13-hang-muc-phi',
  '14-giuong-benh',
  '15-thong-bao',
  '16-hoi-chan',
];

function backtickRoutes(text: string): string[] {
  return [...text.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
}

function pageFile(route: string): string {
  return route === '/'
    ? join(appRoot, 'src/app/page.tsx')
    : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
}

describe('dot-3093 mốc phút sáu chặng và route thật', () => {
  it('đủ sáu chặng đúng mốc phút, mỗi chặng có lời thoại và đường lui', () => {
    const parts = doc
      .split(/### Chặng \d/)
      .slice(1)
      .map((part) => part.split('\n## ')[0]);
    expect(parts).toHaveLength(6);
    const marks = [
      '0:00–1:30',
      '1:30–3:30',
      '3:30–5:30',
      '5:30–7:30',
      '7:30–9:00',
      '9:00–10:00',
    ];
    marks.forEach((mark) => {
      // Mốc phút xuất hiện ở bảng mốc và tiêu đề chặng.
      expect(doc.split(mark).length - 1, mark).toBeGreaterThanOrEqual(2);
    });
    parts.forEach((part, i) => {
      expect(part, `chặng ${i + 1}`).toContain('**Lời thoại:**');
      expect(part, `chặng ${i + 1}`).toContain('**Đường lui khi lỗi:**');
      expect(norm(part), `chặng ${i + 1}`).toContain('ảnh dự phòng');
      expect(norm(part), `chặng ${i + 1}`).toContain(
        'tải lại đúng một lần',
      );
    });
    expect(doc).toContain('1440×900');
    expect(doc).toContain('390×844');
    expect(norm(doc)).toContain('ba mươi hai ảnh dự phòng');
  });

  it('mọi route trong kịch bản tồn tại thật trong src/app, không route lạc', () => {
    const routes = backtickRoutes(doc);
    expect([...new Set(routes)]).toEqual(
      expect.arrayContaining(EXPECTED_ROUTES),
    );
    expect(new Set(routes).size).toBe(16);
    for (const route of routes) {
      expect(EXPECTED_ROUTES, route).toContain(route);
    }
    for (const route of EXPECTED_ROUTES) {
      const file = pageFile(route);
      expect(existsSync(file), `${route} -> ${file}`).toBe(true);
      expect(statSync(file).size, route).toBeGreaterThan(0);
      expect(readFileSync(file, 'utf8'), route).toContain(
        'export default',
      );
    }
    for (const slug of EXPECTED_SLUGS) {
      expect(doc, slug).toContain(`\`${slug}\``);
    }
  });
});

const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long'
  ).split(' '),
);

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function bareViolations(text: string): string[] {
  const prose = text
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const words = prose.match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

describe('dot-3093 guard tiếng Việt có dấu, không CJK', () => {
  it('scanner tự chứng minh bắt mẫu thiếu dấu và bỏ qua mẫu đúng', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(bareViolations('Bệnh viện không có dữ liệu giả')).toEqual([]);
    expect(CJK.test('医院')).toBe(true);
  });

  it('toàn bộ tài liệu tập dượt không CJK, không âm tiết trần thiếu dấu', () => {
    expect(doc).not.toMatch(CJK);
    expect(bareViolations(doc)).toEqual([]);
  });
});

describe('dot-3093 ZZFAKE, residual và sổ pilot trung thực', () => {
  it('nhắc ZZFAKE cụ thể kèm câu nói rõ dữ liệu mẫu từng điểm', () => {
    const needles = [
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'ZZFAKE139',
      'dữ liệu mẫu giả',
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật',
      'dọn sạch đếm về không trước go-live',
      'phải nói rõ',
    ];
    needles.forEach((needle) => {
      expect(norm(doc), needle).toContain(needle);
    });
    expect(norm(doc)).not.toContain('ZZFAKE là dữ liệu thật');
    expect(norm(doc)).toContain(
      'Không bấm lưu trên biểu mẫu dữ liệu thật',
    );
  });

  it('sổ pilot 96 PASS + 1 PASS* + 3 FAIL 61/91/100 và 461/461 mục', () => {
    const flat = norm(doc);
    expect(flat).toContain('461/461 mục');
    expect(flat).toContain('96 vòng PASS');
    expect(flat).toContain('1 vòng PASS*');
    expect(flat).toContain('3 vòng FAIL là vòng 61, vòng 91 và vòng 100');
    expect(flat).toContain('chưa đạt 100/100');
    expect(flat).not.toContain('đã đạt 100/100');
  });

  it('đủ dự phòng màn lỗi, bộ nhớ, phiên và GO/NO-GO tám cổng lõi', () => {
    const flat = norm(doc);
    const needles = [
      'Phương án dự phòng chung khi sự cố',
      'Một màn lỗi hoặc trắng',
      'Thiếu bộ nhớ hoặc máy chậm',
      'Phiên hết hạn hoặc bị đá về đăng nhập',
      'GO/NO-GO',
      'Tám cổng lõi',
      '`1433`',
      '`6379`',
      '`41142`',
      '`7001`',
      '`5208`',
      '`8015`',
      '`8016`',
      '`5333`',
      '`3533`',
      'sai một lần là dừng',
      'phiên trượt ba mươi phút',
      'giữ tắt để dành bộ nhớ',
    ];
    needles.forEach((needle) => {
      expect(flat, needle).toContain(needle);
    });
  });

  it('đủ hỏi đáp và mục tồn đọng residual nói thẳng', () => {
    const flat = norm(doc);
    const needles = [
      'Hỏi đáp giới thiệu sản phẩm',
      'Dữ liệu này là thật hay giả?',
      'Đã dùng thật cho bệnh viện được chưa?',
      'Pilot đạt bao nhiêu?',
      'Ba vòng FAIL hỏng ở đâu?',
      'Các portal còn lại đâu?',
      'Tồn đọng residual phải nói thẳng',
      'Residual pilot',
      'Residual dữ liệu',
      'Residual vận hành',
      'Residual phạm vi',
      'chưa nghiệm thu với nhân viên bệnh viện thật',
    ];
    needles.forEach((needle) => {
      expect(flat, needle).toContain(needle);
    });
  });
});

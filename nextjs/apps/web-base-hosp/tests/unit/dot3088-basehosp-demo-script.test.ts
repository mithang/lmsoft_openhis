import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3088 slice4b kịch bản demo sáu chặng web-base-hosp,
 * cơ sở V2.2 d740adf00, kế thừa khóa dot-3080 (mười sáu
 * tuyến, guard tiếng Việt có dấu/không CJK, ZZFAKE cụ thể).
 * Quy trình 6 bước: Planning (báo cáo slice4: kịch bản
 * dot-3067 thiếu điểm nhấn bán hàng và đường lui khi lỗi
 * riêng từng chặng; thao tác chưa tách tường minh máy tính
 * 1440x900 và điện thoại 390x844 kèm slug ảnh từng chặng)
 * → Review (senior tự phê duyệt: tài liệu mới dot3088 giữ
 * nguyên tuyến/thứ tự/slug/ZZFAKE đã khóa ở dot-3080, bổ
 * sung đúng hai mục thiếu cho cả sáu chặng; không đổi
 * nghiệp vụ, không hứa ngoài portal đầu tiên) →
 * Development (chỉ thêm tài liệu + khóa này) → Testing
 * (targeted vitest dot3088+dot3080+dot3067, scanner tự
 * chứng minh bắt mẫu sai; không live/login/build) →
 * Review (mỗi chặng đủ sáu nhãn mục, slug đường lui khớp
 * script chụp, mọi trang thật tồn tại và export default)
 * → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, không commit symlink hay
 * .env.local).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-6-chang-dot3088.md'),
  'utf8',
);
const shots = readFileSync(
  join(appRoot, 'scripts/demo-screenshots.mjs'),
  'utf8',
);
const norm = (text: string) => text.replace(/\s+/g, ' ');

const STAGE_ROUTES: string[][] = [
  ['/login', '/', '/gioi-thieu'],
  [
    '/to-chuc',
    '/to-chuc/khoa-phong',
    '/to-chuc/nhan-vien',
    '/to-chuc/nguoi-dung',
    '/to-chuc/vai-tro',
    '/to-chuc/phan-quyen',
    '/to-chuc/menu',
  ],
  ['/du-lieu-co-ban/thuoc', '/du-lieu-co-ban/chan-doan'],
  ['/thanh-toan/hang-muc-phi', '/thanh-toan/giuong-benh'],
  ['/thong-bao', '/he-thong/tu-van'],
  ['/'],
];

const STAGE_SLUGS: string[][] = [
  ['01-dang-nhap', '02-tong-quan', '03-gioi-thieu'],
  [
    '04-to-chuc',
    '05-khoa-phong',
    '06-nhan-vien',
    '07-nguoi-dung',
    '08-vai-tro',
    '09-phan-quyen',
    '10-menu',
  ],
  ['11-thuoc', '12-chan-doan'],
  ['13-hang-muc-phi', '14-giuong-benh'],
  ['15-thong-bao', '16-hoi-chan'],
  ['02-tong-quan'],
];

const LABELS = [
  '**Trang:**',
  '**Thao tác máy tính (1440×900):**',
  '**Thao tác điện thoại (390×844):**',
  '**Dữ liệu ZZFAKE/thật:**',
  '**Điểm nhấn bán hàng:**',
  '**Đường lui khi lỗi:**',
];

function stageParts(): string[] {
  return doc
    .split(/### Chặng \d/)
    .slice(1)
    .map((part) => part.split('\n## ')[0]);
}

function backtickRoutes(text: string): string[] {
  return [...text.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
}

function pageFile(route: string): string {
  return route === '/'
    ? join(appRoot, 'src/app/page.tsx')
    : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
}

describe('dot-3088 sáu chặng đủ mục, tuyến và slug khớp dot-3080', () => {
  it('đủ sáu chặng đúng thứ tự, mỗi chặng đủ sáu nhãn mục đúng thứ tự', () => {
    const parts = stageParts();
    expect(parts).toHaveLength(6);
    const headings = [...doc.matchAll(/^### (Chặng .+)$/gm)].map(
      (m) => m[1],
    );
    expect(headings).toHaveLength(6);
    headings.forEach((heading, i) => {
      expect(heading.startsWith(`Chặng ${i + 1} `), heading).toBe(true);
    });
    parts.forEach((part, i) => {
      const positions = LABELS.map((label) => part.indexOf(label));
      positions.forEach((pos, j) => {
        expect(pos, `chặng ${i + 1}: ${LABELS[j]}`).toBeGreaterThanOrEqual(0);
      });
      expect(positions, `chặng ${i + 1}`).toEqual(
        [...positions].sort((a, b) => a - b),
      );
    });
    expect(norm(doc)).toContain('mười phút');
    expect(doc).toContain('1440×900');
    expect(doc).toContain('390×844');
  });

  it('tuyến trích từ từng chặng khớp bảng kỳ vọng, không route lạc', () => {
    const parts = stageParts();
    const perStage = parts.map(backtickRoutes);
    expect(perStage).toEqual(STAGE_ROUTES);
    expect(backtickRoutes(doc)).toEqual(perStage.flat());
  });

  it('mọi route demo có trang thật tồn tại và export default', () => {
    const distinct = [...new Set(STAGE_ROUTES.flat())];
    expect(distinct).toHaveLength(16);
    for (const route of distinct) {
      const file = pageFile(route);
      expect(existsSync(file), `${route} -> ${file}`).toBe(true);
      expect(statSync(file).size, route).toBeGreaterThan(0);
      expect(readFileSync(file, 'utf8'), route).toContain(
        'export default',
      );
    }
  });

  it('thứ tự route và slug khớp mười sáu màn script chụp, đủ hai kích thước', () => {
    const shotRoutes = [...shots.matchAll(/route: '([^']+)'/g)].map(
      (m) => m[1],
    );
    const shotSlugs = [...shots.matchAll(/slug: '([^']+)'/g)].map(
      (m) => m[1],
    );
    expect(shotRoutes).toHaveLength(16);
    expect([...new Set(STAGE_ROUTES.flat())]).toEqual(shotRoutes);
    expect([...new Set(STAGE_SLUGS.flat())]).toEqual(shotSlugs);
    expect(shots).toContain('width: 1440, height: 900');
    expect(shots).toContain('width: 390, height: 844');
  });

  it('slug ảnh từng chặng có mặt, đường lui nhắc ảnh dự phòng đúng slug', () => {
    const parts = stageParts();
    parts.forEach((part, i) => {
      for (const slug of STAGE_SLUGS[i]) {
        expect(part, `chặng ${i + 1}: ${slug}`).toContain(`\`${slug}\``);
      }
      const fallback = part.split('**Đường lui khi lỗi:**')[1] ?? '';
      expect(norm(fallback), `chặng ${i + 1}`).toContain('ảnh dự phòng');
      expect(norm(fallback), `chặng ${i + 1}`).toContain(
        'tải lại đúng một lần',
      );
      // Ít nhất một slug của chính chặng nằm trong đường lui,
      // trừ chặng 2 dùng slug liệt kê ở mục Trang.
      if (i !== 1) {
        expect(
          STAGE_SLUGS[i].some((slug) => fallback.includes(slug)),
          `chặng ${i + 1} slug đường lui`,
        ).toBe(true);
      }
    });
    expect(norm(doc)).toContain('sai một lần là dừng');
    expect(norm(doc)).toContain('Không bấm lưu trên biểu mẫu dữ liệu thật');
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
const DIACRITIC = /[\u00c0-\u024f\u1e00-\u1eff]/;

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

describe('dot-3088 guard tiếng Việt có dấu, không CJK', () => {
  it('scanner tự chứng minh bắt mẫu thiếu dấu và bỏ qua mẫu đúng', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(bareViolations('Bệnh viện không có dữ liệu giả')).toEqual([]);
    expect(CJK.test('医院')).toBe(true);
  });

  it('toàn bộ kịch bản không CJK, không âm tiết trần thiếu dấu', () => {
    expect(doc).not.toMatch(CJK);
    expect(bareViolations(doc)).toEqual([]);
  });

  it('tiêu đề sáu chặng đều có dấu, không CJK', () => {
    const headings = [...doc.matchAll(/^### (Chặng .+)$/gm)].map(
      (m) => m[1],
    );
    expect(headings).toHaveLength(6);
    for (const heading of headings) {
      expect(heading, heading).toMatch(DIACRITIC);
      expect(heading, heading).not.toMatch(CJK);
      expect(bareViolations(heading), heading).toEqual([]);
    }
  });
});

describe('dot-3088 ZZFAKE cụ thể và nói rõ dữ liệu giả từng chặng', () => {
  it('mỗi chặng liệt kê đúng dấu ZZFAKE sẽ thấy kèm câu giải thích', () => {
    const expected: string[][] = [
      ['chưa xuất hiện', 'quy ước ZZFAKE'],
      [
        'ZZFAKE137',
        'ZZFAKE_TOP',
        'ZZFAKE169A/B',
        'ZZFAKE_ROOT',
        'ZZFAKE_MENU_A/B',
        'ZZFAKE3036_DEMO',
        'phải nói rõ',
      ],
      ['nói rõ là dòng giả', 'danh mục thật của bệnh viện'],
      ['ZZFAKE137', 'phải nói rõ là dữ liệu', 'không phải bảng giá thật'],
      ['ZZFAKE169A/B', 'ZZFAKE139', 'phải nói rõ'],
      ['dữ liệu giả có đánh', 'dọn sạch đếm về không trước go-live'],
    ];
    const parts = stageParts();
    expect(parts).toHaveLength(6);
    parts.forEach((part, i) => {
      expect(part, `chặng ${i + 1}`).toContain('ZZFAKE');
      for (const needle of expected[i]) {
        expect(norm(part), `chặng ${i + 1}: ${needle}`).toContain(needle);
      }
    });
  });

  it('không trình bày ZZFAKE như dữ liệu thật ở bất kỳ đâu', () => {
    expect(norm(doc)).not.toContain('ZZFAKE là dữ liệu thật');
    expect(norm(doc)).toContain('dữ liệu giả để trình');
    expect(norm(doc)).toContain(
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai',
    );
  });
});

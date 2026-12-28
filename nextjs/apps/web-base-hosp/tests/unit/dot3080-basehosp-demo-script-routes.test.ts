import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3080 slice3b thay thế khóa kịch bản demo web-base-hosp,
 * cơ sở V2.2 73200339b, kịch bản đã hợp nhất
 * docs/kich-ban-demo-6-chang-dot3067.md + khóa dot-3067.
 * Quy trình 6 bước: Planning (khóa dot-3067 mới kiểm tra tài
 * liệu chứa chuỗi route/slug; route bị đổi tên hoặc xóa trang
 * vẫn PASS mà demo sẽ 404, tài liệu mất dấu/lọt chữ Trung
 * Quốc chưa bị bắt, ZZFAKE mới khóa dạng gộp) → Review
 * (senior tự phê duyệt: bổ sung đúng ba lớp thiếu — đối chiếu
 * route kịch bản với trang thật src/app, guard tiếng Việt có
 * dấu/không CJK trên chính tài liệu và tên màn chụp, ZZFAKE
 * cụ thể kèm câu nói rõ dữ liệu giả ở từng chặng; không đổi
 * nghiệp vụ, không hứa ngoài portal đầu tiên) → Development
 * (chỉ thêm khóa này) → Testing (targeted vitest + eslint,
 * scanner tự chứng minh bắt mẫu sai; không live/login/build)
 * → Review (mười sáu route phân biệt khớp mười sáu màn chụp
 * đúng thứ tự chặng, mọi trang thật tồn tại và export
 * default) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-6-chang-dot3067.md'),
  'utf8',
);
const shots = readFileSync(
  join(appRoot, 'scripts/demo-screenshots.mjs'),
  'utf8',
);

// Route kỳ vọng từng chặng, đúng thứ tự trình diễn.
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

describe('dot-3080 route kịch bản đối chiếu trang thật src/app', () => {
  it('route trích từ từng chặng khớp bảng kỳ vọng, không route lạc ngoài chặng', () => {
    const parts = stageParts();
    expect(parts).toHaveLength(6);
    const perStage = parts.map(backtickRoutes);
    expect(perStage).toEqual(STAGE_ROUTES);
    // Toàn tài liệu không chứa route nào ngoài sáu chặng.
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

  it('thứ tự route theo chặng (khử trùng) khớp mười sáu màn script chụp', () => {
    const shotRoutes = [...shots.matchAll(/route: '([^']+)'/g)].map(
      (m) => m[1],
    );
    expect(shotRoutes).toHaveLength(16);
    expect([...new Set(STAGE_ROUTES.flat())]).toEqual(shotRoutes);
  });
});

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần
// trong văn bản hiển thị = thiếu dấu (cùng bộ với dot-3073).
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

describe('dot-3080 guard tiếng Việt có dấu, không CJK', () => {
  it('scanner tự chứng minh bắt mẫu thiếu dấu và bỏ qua mẫu đúng', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(
      bareViolations('Bệnh viện không có dữ liệu giả'),
    ).toEqual([]);
    expect(CJK.test('医院')).toBe(true);
  });

  it('toàn bộ kịch bản không CJK, không âm tiết trần thiếu dấu', () => {
    expect(doc).not.toMatch(CJK);
    expect(bareViolations(doc)).toEqual([]);
  });

  it('tiêu đề sáu chặng và tên mười sáu màn chụp đều có dấu', () => {
    const headings = [...doc.matchAll(/^### (Chặng .+)$/gm)].map(
      (m) => m[1],
    );
    expect(headings).toHaveLength(6);
    for (const heading of headings) {
      expect(heading, heading).toMatch(DIACRITIC);
      expect(heading, heading).not.toMatch(CJK);
    }
    const screensBlock = shots.split('export const VIEWPORTS')[0];
    const names = [...screensBlock.matchAll(/name: '([^']+)'/g)].map(
      (m) => m[1],
    );
    expect(names).toHaveLength(16);
    for (const name of names) {
      expect(name, name).toMatch(DIACRITIC);
      expect(name, name).not.toMatch(CJK);
      expect(bareViolations(name), name).toEqual([]);
    }
  });
});

describe('dot-3080 ZZFAKE cụ thể và nói rõ dữ liệu giả từng chặng', () => {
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
        expect(part, `chặng ${i + 1}: ${needle}`).toContain(needle);
      }
    });
  });

  it('không trình bày ZZFAKE như dữ liệu thật ở bất kỳ đâu', () => {
    expect(doc).not.toContain('ZZFAKE là dữ liệu thật');
    expect(doc).toContain('dữ liệu giả để trình');
    expect(doc).toContain(
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai',
    );
  });
});

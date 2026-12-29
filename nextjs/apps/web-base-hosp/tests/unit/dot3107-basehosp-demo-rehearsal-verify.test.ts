import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3107 rà kịch bản demo tối 30/12/2026 web-base-hosp trên
 * nền V2.2 4f1ae90da, kế thừa dot-3093/dot-3101/dot-3106.
 * Quy trình 6 bước: Planning (đối chiếu kịch bản sáu chặng
 * với chốt GO/NO-GO trên nền mới) → Review (senior tự phê
 * duyệt giữ nguyên mười sáu tuyến, lời thoại, ZZFAKE từng
 * chặng và Q&A residual; bác nâng khống 100/100 sạch) →
 * Development (chỉ thêm tài liệu rà soát + khóa này) →
 * Testing (targeted vitest dot3107 + dot3101; không build
 * Next, không login, không POST) → Review (từng tuyến khớp
 * trang thật src/app, tiêu đề trang và nhãn điều hướng thật
 * trong dynamic-menu, tiếng Việt có dấu, số 461/461 mục và
 * pilot 99+1+0 khớp chốt dot-3106) → Publishing (commit cục
 * bộ chờ parent; không merge/push, không sửa code sản phẩm,
 * không qua portal khác, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const verifyDoc = read('docs/kich-ban-demo-ra-soat-dot3107.md');
const scriptDoc = read('docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md');
const gonogoDoc = read('docs/demo-gonogo-dot3106.md');
const dynamicMenu = read('src/lib/dynamic-menu.ts');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// route -> [tiêu đề trang thật, nhãn điều hướng thật | null, slug]
const EXPECTED: Record<string, [string, string | null, string]> = {
  '/login': ['Đăng nhập', null, '01-dang-nhap'],
  '/': ['Trang tổng quan', 'Trang chủ', '02-tong-quan'],
  '/gioi-thieu': ['Giới thiệu nền tảng', 'Giới thiệu nền tảng', '03-gioi-thieu'],
  '/to-chuc': ['Quản lý tổ chức', 'Quản lý tổ chức', '04-to-chuc'],
  '/to-chuc/khoa-phong': ['Khoa / Phòng', 'Khoa / Phòng', '05-khoa-phong'],
  '/to-chuc/nhan-vien': ['Nhân viên', 'Nhân viên', '06-nhan-vien'],
  '/to-chuc/nguoi-dung': [
    'Người dùng hệ thống',
    'Người dùng hệ thống',
    '07-nguoi-dung',
  ],
  '/to-chuc/vai-tro': ['Vai trò', 'Vai trò', '08-vai-tro'],
  '/to-chuc/phan-quyen': ['Phân quyền vai trò', 'Phân quyền vai trò', '09-phan-quyen'],
  '/to-chuc/menu': ['Menu chức năng', 'Menu chức năng', '10-menu'],
  '/du-lieu-co-ban/thuoc': ['Thuốc (danh mục)', 'Thuốc (danh mục)', '11-thuoc'],
  '/du-lieu-co-ban/chan-doan': [
    'Danh mục chẩn đoán',
    'Danh mục chẩn đoán',
    '12-chan-doan',
  ],
  '/thanh-toan/hang-muc-phi': ['Hạng mục phí', 'Hạng mục phí', '13-hang-muc-phi'],
  '/thanh-toan/giuong-benh': ['Giường bệnh', 'Giường bệnh', '14-giuong-benh'],
  '/thong-bao': ['Thông báo hệ thống', 'Thông báo hệ thống', '15-thong-bao'],
  '/he-thong/tu-van': ['Hội chẩn / Tư vấn', 'Hội chẩn / Tư vấn', '16-hoi-chan'],
};

function pageFile(route: string): string {
  return route === '/'
    ? join(appRoot, 'src/app/page.tsx')
    : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
}

describe('dot-3107 kịch bản khớp route, trang và nhãn điều hướng thật', () => {
  it('mười sáu tuyến: trang thật tồn tại, tiêu đề khớp tài liệu rà soát', () => {
    const routes = Object.keys(EXPECTED);
    expect(routes).toHaveLength(16);
    for (const route of routes) {
      const [title, , slug] = EXPECTED[route];
      const file = pageFile(route);
      expect(existsSync(file), route).toBe(true);
      const page = readFileSync(file, 'utf8');
      expect(page, route).toContain(`title: '${title} | Base HOSP'`);
      expect(page, route).toContain('export default');
      expect(verifyDoc, route).toContain(`| \`${route}\` | ${title} |`);
      expect(verifyDoc, slug).toContain(`\`${slug}\``);
      expect(scriptDoc, route).toContain(`\`${route}\``);
      expect(scriptDoc, slug).toContain(`\`${slug}\``);
    }
    const scriptRoutes = new Set(
      [...scriptDoc.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]),
    );
    expect([...scriptRoutes].sort()).toEqual([...routes].sort());
  });

  it('mười lăm tuyến sau đăng nhập có nhãn điều hướng thật có dấu', () => {
    let labelled = 0;
    for (const [route, [, label]] of Object.entries(EXPECTED)) {
      if (label === null) {
        expect(route).toBe('/login');
        expect(dynamicMenu).not.toContain(`'/login':`);
        continue;
      }
      labelled += 1;
      expect(dynamicMenu, route).toContain(`'${route}': '${label}'`);
      expect(dynamicMenu, route).toContain(`'${route}',`);
      expect(verifyDoc, route).toContain(`| ${label} |`);
    }
    expect(labelled).toBe(15);
    expect(norm(verifyDoc)).toContain('Không có nhãn menu');
    expect(norm(verifyDoc)).toContain('1440×900');
    expect(norm(verifyDoc)).toContain('390×844');
  });

  it('sáu chặng giữ lời thoại, ZZFAKE riêng và đường lui', () => {
    const parts = scriptDoc
      .split(/### Chặng \d/)
      .slice(1)
      .map((part) => part.split('\n## ')[0]);
    expect(parts).toHaveLength(6);
    parts.forEach((part, i) => {
      expect(part, `chặng ${i + 1}`).toContain('**Lời thoại:**');
      expect(part, `chặng ${i + 1}`).toContain('**ZZFAKE chặng này:**');
      expect(part, `chặng ${i + 1}`).toContain('**Đường lui khi lỗi:**');
    });
    expect(verifyDoc).toContain('4f1ae90da');
    expect(norm(verifyDoc)).toContain('không thêm tuyến mới');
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
  const prose = text.replace(/`[^`]*`/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  const words = prose.match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

describe('dot-3107 tiếng Việt có dấu, ZZFAKE và residual trung thực', () => {
  it('scanner tự chứng minh, tài liệu rà soát không CJK/thiếu dấu', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(bareViolations('Bệnh viện không có dữ liệu giả')).toEqual([]);
    expect(verifyDoc).not.toMatch(CJK);
    expect(bareViolations(verifyDoc)).toEqual([]);
    expect(bareViolations(scriptDoc)).toEqual([]);
  });

  it('ZZFAKE ghi rõ từng chặng, gồm chặng không có dòng giả', () => {
    const flat = norm(verifyDoc);
    [
      'chặng một không có dòng ZZFAKE',
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'màn menu không có dòng ZZFAKE',
      'chặng ba không có dòng ZZFAKE ở thuốc và chẩn đoán',
      'chặng bốn không có dòng ZZFAKE ở hạng mục phí và giường bệnh',
      'thông báo không có dòng ZZFAKE',
      'ZZFAKE139',
      'chặng sáu không có dòng ZZFAKE mới',
      'dữ liệu mẫu giả có đánh dấu',
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật',
      'dọn sạch đếm về không trước go-live',
    ].forEach((needle) => expect(flat, needle).toContain(needle));
    expect(flat).not.toContain('ZZFAKE là dữ liệu thật');
  });

  it('số 461/461 mục và pilot 99+1+0 khớp chốt dot-3106', () => {
    for (const doc of [verifyDoc, scriptDoc, gonogoDoc]) {
      expect(norm(doc)).toContain('461/461 mục');
      expect(norm(doc)).toContain('99+1+0');
    }
    const flat = norm(verifyDoc);
    expect(flat).toContain('99 vòng PASS');
    expect(flat).toContain('1 vòng PASS*');
    expect(flat).toContain('0 vòng FAIL');
    expect(flat).toContain('vòng 11');
    expect(flat).toContain('chưa đạt 100/100 sạch');
    expect(flat).not.toContain('đã đạt 100/100');
  });

  it('Q&A residual nói thẳng, không hứa ngoài portal đầu tiên', () => {
    const flat = norm(verifyDoc);
    [
      'sáu ký tự Trung Quốc',
      'banner ba mục menu chưa hiển thị được',
      'không bấm ẩn để che',
      'thời gian thực chưa chứng minh lại',
      'đồng bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích',
      'chưa nghiệm thu với nhân viên bệnh viện thật',
      'không tuyên bố dùng thật ngay',
      'sai một lần là dừng',
      'không bấm lưu trên biểu mẫu dữ liệu thật',
      'không gửi thông báo thật',
      'giữ tắt để dành bộ nhớ',
    ].forEach((needle) => expect(flat, needle).toContain(needle));
  });
});

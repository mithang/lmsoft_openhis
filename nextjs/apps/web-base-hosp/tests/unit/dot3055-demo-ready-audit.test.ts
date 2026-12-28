import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayMenuLabel } from '@/lib/dynamic-menu';

/**
 * dot-3055 slice6 demo-ready audit web-base-hosp (cơ sở V2.2
 * e3c060def, demo tối 2026-12-30, chỉ portal đầu tiên).
 * Quy trình 6 bước: Planning (kiểm tra đăng nhập → trang chủ →
 * tổ chức → dữ liệu cơ bản → thanh toán → thông báo; mẫu HIS/EMR +
 * NHS/GOV.UK) → Review (senior tự phê duyệt: chỉ trình bày nhỏ,
 * không nghiệp vụ/route/quyền, không nút/logo giả) → Development
 * (loading.tsx gốc + đăng nhập, biểu tượng màn đăng nhập, bỏ slug
 * khỏi chữ hiển thị, docs/demo-ready-audit-dot3055.md) → Testing
 * (khóa này: FAIL-on-base vì loading/biểu tượng/docs chưa có) →
 * Review (web-checker đối chiếu trực tiếp) → Publishing (commit
 * cục bộ chờ parent; không merge/push/login/build nặng, HO71
 * không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

// Cụm thuật ngữ bệnh viện/quản trị: viết đúng gần như luôn có dấu;
// xuất hiện dạng không dấu trong chữ hiển thị = thiếu dấu (mở rộng
// danh sách dot-3027 theo họ chức năng của luồng giới thiệu).
const PHRASES = [
  'trang chu', 'gioi thieu', 'chuc nang', 'bao tri', 'nha thuoc',
  'khoa phong', 'phong benh', 'giuong benh', 'hang muc',
  'phan loai', 'tu dien', 'ung dung', 'chuc vu', 'co so y te',
  'benh nhan', 'dieu tri', 'kham benh', 'xet nghiem', 'don thuoc',
  'bao hiem y te', 'suc khoe', 'cap cuu', 'noi tru', 'ngoai tru',
  'phau thuat', 'hoi chan', 'tu van', 'quan ly', 'danh muc',
  'chan doan', 'cach dung thuoc', 'dang bao che', 'don vi thuoc',
  'khoa duoc', 'thanh toan', 'phuc hoi', 'san pham', 'he thong',
  'cau hinh', 'bao cao', 'thong bao', 'dang nhap', 'dang xuat',
  'xin chao', 'chao mung', 'tong quan', 'du lieu', 'to chuc',
  'nhan vien', 'nguoi dung', 'vai tro', 'phan quyen', 'tim kiem',
  'them moi', 'vui long', 'khong tim thay', 'dang tai', 'tai lai',
  'thu lai', 'ket noi', 'may chu', 'mat khau', 'tai khoan',
  'quyen truy cap', 'thanh cong', 'that bai', 'bat buoc', 'hop le',
  'da luu', 'da xoa', 'cap nhat', 'xac nhan', 'canh bao',
  'trang thai', 'danh sach', 'chi tiet', 'dia chi', 'dien thoai',
  'ghi chu', 'benh vien', 'cai dat', 'thong ke', 'lich su',
  'het han', 'kiem tra', 'ket qua', 'so luong', 'don vi', 'dich vu',
  'khong the', 'khong co', 'chua co', 'hay chon', 'hay nhap',
  'nhap lai', 'quay lai', 'tiep tuc', 'hoan thanh', 'xu ly',
  'truy cap', 'ho ten', 'ngay sinh', 'gioi tinh', 'phong ban',
  'gia ban', 'ton kho', 'han su dung', 'quyet dinh', 'van ban',
  'thong tu', 'nghi dinh', 'quan tri',
];

function violationsIn(text: string): string[] {
  const cleaned = text
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ');
  const c = ` ${[...cleaned]
    .map((ch) => (ch.charCodeAt(0) > 127 ? 'x' : ch))
    .join('')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  return PHRASES.filter((p) => c.includes(` ${p} `));
}

describe('dot-3055 tiếng Việt có dấu trong chữ hiển thị', () => {
  it('quét mở rộng JSX text + nhãn/placeholder/aria/title: 0 cụm không dấu, 0 chữ Trung Quốc', () => {
    const hits: string[] = [];
    for (const base of ['src/app', 'src/components']) {
      for (const p of walk(join(appRoot, base))) {
        if (!p.endsWith('.tsx') || p.includes('/api/')) continue;
        const rel = relative(appRoot, p);
        const code = readFileSync(p, 'utf8')
          .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
          .replace(/^(\s*)\/\/.*$/gm, '$1');
        const texts: { line: number; text: string }[] = [];
        for (const m of code.matchAll(/>([^<>{}]+)</g)) {
          texts.push({ line: code.slice(0, m.index).split('\n').length, text: m[1] });
        }
        for (const m of code.matchAll(
          /(?:label|placeholder|aria-label|title|keywordPlaceholder|emptyTitle|description)\s*[:=]\s*(?:\{)?\s*['"`]([^'"`]+)['"`]/g,
        )) {
          texts.push({ line: code.slice(0, m.index).split('\n').length, text: m[1] });
        }
        for (const { line, text } of texts) {
          const v = violationsIn(text);
          if (v.length > 0) hits.push(`${rel}:${line} [${v.join(',')}] ${text.trim().slice(0, 100)}`);
          if (/[\u4e00-\u9fff]/.test(text)) hits.push(`${rel}:${line} [CJK] ${text.trim().slice(0, 100)}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it('bí danh menu suy khóa từ nhãn có dấu, hành vi hiển thị giữ nguyên', () => {
    const lib = read('src/lib/dynamic-menu.ts');
    expect(lib).toContain('dict[menuLabelKey(alias)] = label;');
    expect(lib).not.toContain("'menu he thong':");
    expect(lib).not.toContain("'nha thuoc thuoc bao tri':");
    expect(displayMenuLabel('Menu he thong')).toBe('Menu hệ thống');
    expect(displayMenuLabel('Khu phong')).toBe('Khu / Buồng bệnh');
    expect(displayMenuLabel('Nha thuoc Thuoc Bao tri')).toBe(
      'Nhà thuốc - Thuốc - Bảo trì',
    );
    expect(displayMenuLabel('Quan tri vien')).toBe('Quản trị viên');
  });

  it('trang Ứng dụng hệ thống không còn slug kỹ thuật trong câu hiển thị', () => {
    const page = read('src/app/to-chuc/ung-dung/page.tsx');
    expect(page).toContain('cổng đăng nhập chung đã có mục Quản trị ứng dụng tương đương');
    expect(page).not.toContain('cổng SSO (quan-tri/ung-dung)');
  });
});

describe('dot-3055 biểu tượng/nhận diện màn đầu tiên', () => {
  it('favicon/icon/manifest có file thật và layout khai báo đầy đủ', () => {
    for (const f of ['public/favicon.ico', 'public/icon.svg', 'public/manifest.webmanifest']) {
      expect(existsSync(join(appRoot, f)), f).toBe(true);
    }
    const layout = read('src/app/layout.tsx');
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("url: '/icon.svg'");
    expect(layout).toContain('lang="vi"');
    expect(layout).toContain('Quản trị bệnh viện');
  });

  it('màn đăng nhập hiển thị biểu tượng chung Viet HIS cạnh tiêu đề', () => {
    const login = read('src/components/LoginForm.tsx');
    expect(login).toContain('<img src="/icon.svg" alt="" width={48} height={48}');
    expect(login).toContain('Viet HIS — Quản trị bệnh viện (Base HOSP)');
    expect(login).toContain('Đăng nhập để vào quản trị bệnh viện');
  });
});

describe('dot-3055 trạng thái tải khi chuyển màn (senior UX)', () => {
  it('khung chờ gốc: nhãn có dấu, role status, khung xương đáp ứng, không nút giả', () => {
    const loading = read('src/app/loading.tsx');
    expect(loading).toContain('Đang tải trang…');
    expect(loading).toContain('role="status"');
    expect(loading).toContain('aria-live="polite"');
    expect(loading).toContain('aria-hidden="true"');
    expect(loading).toContain('his-skeleton');
    expect(loading).toContain('sm:grid-cols-2');
    expect(loading).toContain('lg:flex-row');
    expect(loading).toContain('src="/icon.svg"');
    expect(loading).not.toContain('<button');
    expect(loading).not.toContain('<a ');
  });

  it('khung chờ đăng nhập riêng: đúng hình thẻ đăng nhập, không khung quản trị', () => {
    const loading = read('src/app/login/loading.tsx');
    expect(loading).toContain('Đang tải trang đăng nhập…');
    expect(loading).toContain('role="status"');
    expect(loading).toContain('max-w-md');
    expect(loading).toContain('src="/icon.svg"');
    expect(loading).not.toContain('<button');
    expect(loading).not.toContain('<form');
  });

  it('trạng thái rỗng/lỗi chung và trang lỗi vẫn tiếng Việt có dấu', () => {
    const states = read('src/components/DataStates.tsx');
    expect(states).toContain('Đang tải dữ liệu…');
    expect(states).toContain('Không tải được dữ liệu');
    expect(states).toContain('Thử lại');
    expect(read('src/app/error.tsx')).toContain('Đã xảy ra lỗi');
    expect(read('src/app/not-found.tsx')).toContain('Không tìm thấy trang');
    expect(read('src/app/forbidden.tsx')).toContain('Không có quyền truy cập');
  });
});

describe('dot-3055 tài liệu kịch bản giới thiệu sáu chặng', () => {
  it('docs đủ luồng đăng nhập → trang chủ → tổ chức → dữ liệu cơ bản → thanh toán → thông báo', () => {
    const doc = read('docs/demo-ready-audit-dot3055.md');
    for (const needle of [
      'đăng nhập → trang chủ → tổ chức → dữ liệu cơ bản → thanh toán →',
      'thông báo',
      '/login',
      '/to-chuc/khoa-phong',
      '/du-lieu-co-ban/thuoc',
      '/thanh-toan/hang-muc-phi',
      '/thanh-toan/giuong-benh',
      '/thong-bao',
      'ZZFAKE',
      'Danh sách còn thiếu trước buổi giới thiệu',
      'chưa sẵn sàng giới thiệu',
    ]) {
      expect(doc, needle).toContain(needle);
    }
    // Tài liệu kiểm tra không tuyên bố đã đạt khi chưa kiểm chứng trực tiếp.
    expect(doc).toContain('Chưa kiểm chứng trực tiếp ở đợt này');
  });
});

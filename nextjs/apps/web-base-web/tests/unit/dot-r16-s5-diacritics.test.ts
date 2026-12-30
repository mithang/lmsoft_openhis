import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 16 slice S5 (web-base-web): tiếng Việt có dấu đầy đủ, 0 ký
 * tự CJK hiển thị và 0 từ mượn chưa Việt hoá trên TOÀN bộ src
 * (app + components + lib + middleware + layout), cộng globals.css
 * và public. Quy trình sáu bước ghi ở docs/round16-s5-workflow.md:
 * Planning (guard cũ dot3419 chỉ phủ src/app, dot3398 danh sách cụm
 * cũ; cả hai bỏ sót từ mượn "menu/field" trong câu hiển thị) ->
 * Review (senior tự approve: gộp danh sách cụm mới nhất + cụm bổ
 * sung, thêm kiểm tra từ mượn, làm sạch lớp định kiểu/đường dẫn/
 * định danh/khóa một từ trước khi đối chiếu để chống báo nhầm,
 * allowlist hẹp tên riêng/kỹ thuật) -> Development (Việt hoá
 * "Menu theo vai trò" ở connection-status, thông báo lỗi api/menu,
 * băng cảnh báo trang chủ và sáu thông báo "field ..." ở lib;
 * không đổi identifier/khóa/route) -> Testing (targeted vitest) ->
 * Review (quét lại 0 vi phạm, allowlist không stale, diff chỉ chuỗi
 * hiển thị) -> Publishing (commit local cho parent; không hợp
 * nhất/đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị = thiếu dấu.
// (Loại trừ âm tiết hợp lệ không dấu: trang, khoa, chung, xem,
// thanh, quan, danh, song, lang...)
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem xuat nhap chon luu xoa'
  ).split(' '),
);

const PHRASES = [
  'vui long', 'that bai', 'thanh cong', 'bat buoc', 'hop le',
  'du lieu', 'nguoi dung', 'mat khau', 'dang nhap', 'dang xuat',
  'tim kiem', 'them moi', 'cap nhat', 'xac nhan', 'thong bao',
  'canh bao', 'trang thai', 'danh sach', 'chi tiet', 'dia chi',
  'dien thoai', 'ghi chu', 'vai tro', 'nhan vien', 'benh vien',
  'benh nhan', 'to chuc', 'he thong', 'quan tri', 'cai dat',
  'cau hinh', 'bao cao', 'thong ke', 'lich su', 'het han',
  'tu choi', 'cho phep', 'kiem tra', 'ket qua', 'so luong',
  'don vi', 'dich vu', 'danh muc', 'phan quyen', 'tai khoan',
  'khong the', 'khong co', 'chua co', 'chua duoc', 'hay chon',
  'hay nhap', 'nhap lai', 'thu lai', 'quay lai', 'tiep tuc',
  'hoan thanh', 'dang tai', 'xu ly', 'gap loi', 'truy cap',
  'bi tu choi', 'du quyen', 'ho ten', 'ngay sinh', 'gioi tinh',
  'phong ban', 'gia ban', 'ton kho', 'han su dung', 'quyet dinh',
  'van ban', 'thong tu', 'nghi dinh', 'phai co', 'da xoa',
  'da luu', 'co so', 'ung dung', 'thu phi', 'bac si', 'chuc vu',
  'dan toc', 'quoc tich', 'chan doan', 'khu benh', 'ma loi',
  'tinh chat', 'cach dung', 'dang bao che', 'phan loai',
  'phuong thuc', 'nhap xuat', 'tra tien', 'tien mat', 'khoan thu',
  'phuc hoi', 'gioi thieu', 'tu dien', 'toan cuc',
  'du lieu co ban', 'chung hau', 'dong y', 'vi tri',
  'xet nghiem', 'phi xet', 'kham ngoai', 'ngoai tru', 'so kham',
  'tong quan', 'khong tim thay', 'da xay ra', 'bieu tuong',
  'bieu mau', 'co so du lieu', 'du lieu co so', 'trang dang nhap',
  'cap quyen', 'thu quyen', 'hieu luc', 'vo hieu', 'dong bo',
  'tu tra', 'gia ban le', 'nha san xuat', 'dang ky', 'thuong mai',
  'noi tru', 'can lam sang',
  // Vòng 16 S5: cụm dễ thiếu dấu mà guard cũ chưa khóa.
  'su dung', 'noi dung', 'chuc nang', 'tinh nang', 'thoi gian',
  'huong dan', 'lien he', 'trang chu', 'sao luu', 'khoi phuc',
  'tai xuong', 'tai len', 'phien ban', 'tro giup', 'dia diem',
];

// Từ mượn tiếng Anh chưa Việt hoá trong câu hiển thị. Chỉ bắt khi
// đứng riêng trong chuỗi nhiều từ: khóa một từ (id: 'menu'), mã lớp
// có gạch nối (his-menu-group) và định danh (fieldName) không phải
// câu hiển thị. "email"/"web" đã là thuật ngữ chuẩn, giữ nguyên.
const LOANWORDS = new Set(['menu', 'field']);

// Allowlist hẹp, chỉ tên riêng/kỹ thuật — không phải câu tiếng
// Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  { phrase: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { phrase: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { phrase: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
  { phrase: 'BHYT', reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn' },
];

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function clean(s: string): string {
  let out = s;
  for (const a of ALLOWLIST) out = out.split(a.phrase).join(' ');
  return out
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string): string[] {
  const c = ` ${clean(text)
    .replace(/[^\p{ASCII}]/gu, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const words = c.split(' ').filter(Boolean);
  const out: string[] = [];
  for (const w of words) if (STRONG.has(w)) out.push(w);
  for (const p of PHRASES) if (c.includes(` ${p} `)) out.push(p);
  if (words.length > 1) {
    for (const w of words) if (LOANWORDS.has(w)) out.push(`từ mượn: ${w}`);
  }
  if (CJK.test(text)) out.push('CJK');
  return out;
}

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

function scanFiles(): string[] {
  return walk(srcRoot)
    .filter((p) => ['.ts', '.tsx', '.svg'].includes(extname(p)))
    .sort();
}

interface Hit { file: string; line: number; tokens: string[]; text: string }

function scanSrc(): { hits: Hit[]; corpus: string } {
  const hits: Hit[] = [];
  let corpus = '';
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of scanFiles()) {
    const rel = relative(srcRoot, p);
    const raw = readFileSync(p, 'utf8');
    corpus += `\n${raw}`;
    // Bỏ comment (không hiển thị), giữ số dòng.
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1')
      .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1));
    const lineAt = (idx: number) => code.slice(0, idx).split('\n').length;
    const push = (s: string, idx: number) => {
      if (s.length < 3) return;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: `src/${rel}`, line: lineAt(idx), tokens, text: s.slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      // Chuỗi lớp định kiểu không phải văn bản hiển thị: chỉ còn
      // kiểm tra ký tự CJK, tránh báo nhầm mã lớp như text-base.
      const before = code.slice(Math.max(0, m.index - 40), m.index);
      if (/(?:className|class)\s*[=:]\s*\{?\s*$/.test(before)) {
        if (CJK.test(m[0])) push(m[0], m.index);
        continue;
      }
      push(m[0].slice(1, -1), m.index);
    }
    if (p.endsWith('.tsx') || p.endsWith('.svg')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) continue;
        push(s, m.index);
      }
    }
  }
  return { hits, corpus };
}

// Chuỗi không dấu dựng bằng mã ký tự để mẫu sai không nằm nguyên
// văn trong file test.
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('vòng 16 S5 tiếng Việt có dấu toàn bộ src + globals.css + public', () => {
  it('quét đủ toàn src gồm layout/middleware/components/lib, không chỉ src/app', () => {
    const files = scanFiles().map((p) => relative(srcRoot, p));
    expect(files.length).toBeGreaterThanOrEqual(151);
    for (const rel of [
      join('app', 'layout.tsx'),
      join('app', 'page.tsx'),
      join('app', 'api', 'connection-status', 'route.ts'),
      join('app', 'api', 'menu', 'route.ts'),
      join('components', 'Shell.tsx'),
      join('components', 'LoginForm.tsx'),
      join('lib', 'baseapi.ts'),
      join('lib', 'catalog.ts'),
      join('lib', 'users.ts'),
      'middleware.ts',
    ]) {
      expect(files, rel).toContain(rel);
    }
    expect(existsSync(join(srcRoot, 'app', 'globals.css'))).toBe(true);
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK, 0 từ mượn menu/field', () => {
    const { hits } = scanSrc();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('globals.css và public không có CJK hiển thị, content rỗng', () => {
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    expect(CJK.test(css)).toBe(false);
    for (const m of css.matchAll(/content\s*:\s*'([^']*)'/g)) {
      expect(violationsIn(m[1]), m[1]).toEqual([]);
    }
    for (const p of walk(join(appRoot, 'public'))) {
      expect(CJK.test(relative(appRoot, p))).toBe(false);
      if (['.svg', '.txt', '.json', '.webmanifest'].includes(extname(p))) {
        expect(CJK.test(readFileSync(p, 'utf8')), p).toBe(false);
      }
    }
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong src', () => {
    const { corpus } = scanSrc();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và kỹ thuật', () => {
    // Bắt thiếu dấu, gồm cụm bổ sung vòng 16.
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Hướng dẫn sử dụng nội dung chức năng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Sao lưu và khôi phục phiên bản'))).not.toEqual([]);
    // Bắt CJK và từ mượn trong câu hiển thị.
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    expect(violationsIn('Menu theo vai trò')).toContain('từ mượn: menu');
    expect(violationsIn('field khoa bắt buộc không được trắng')).toContain('từ mượn: field');
    // Bỏ qua tiếng Việt đúng dấu và thuật ngữ chuẩn.
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Hướng dẫn sử dụng nội dung chức năng')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Email, Fax, WeChat')).toEqual([]);
    expect(violationsIn('Vui lòng nhập địa chỉ email, xem trang web')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT')).toEqual([]);
    // Chống báo nhầm: khóa một từ, mã lớp, đường dẫn, định danh.
    expect(violationsIn('menu')).toEqual([]);
    expect(violationsIn('his-menu-group text-base flex min-h-[44px]')).toEqual([]);
    expect(violationsIn('/quan-tri/nguoi-dung his-coso-page SysMedicine_GetGridJson')).toEqual([]);
    expect(violationsIn('fieldName identityText IDENTITY_SIG_INVALID')).toEqual([]);
  });

  it('chuỗi đã Việt hoá vòng 16, bản cũ không còn, khóa giữ nguyên', () => {
    const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');

    const status = read(join('app', 'api', 'connection-status', 'route.ts'));
    expect(status).toContain("id: 'menu', name: 'Danh mục theo vai trò'");
    expect(status).toContain('danh mục hiển thị của Base Web là danh mục cố định');
    expect(status).not.toContain('Menu theo vai trò');
    expect(status).not.toContain('menu hiển thị');

    const menuApi = read(join('app', 'api', 'menu', 'route.ts'));
    expect(menuApi).toContain('Không lấy được danh mục theo vai trò từ BaseAPI');
    expect(menuApi).not.toContain('Không lấy được menu');

    const home = read(join('app', 'page.tsx'));
    expect(home).toContain('danh mục theo vai trò và ứng dụng đã đăng ký');
    expect(home).not.toContain('menu theo vai trò');

    for (const rel of [join('lib', 'baseapi.ts'), join('lib', 'catalog.ts'), join('lib', 'users.ts')]) {
      const src = read(rel);
      expect(src, rel).not.toContain("'field ");
      expect(src, rel).toContain('Trường ');
      expect(src, rel).toContain('không được để trắng');
    }
    expect(read(join('lib', 'baseapi.ts'))).toContain(
      "'Trường danh mục bắt buộc không được để trắng'",
    );
  });
});

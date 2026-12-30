import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 18 slice S4 (web-base-web): audit tiếng Việt thiếu dấu và
 * ký tự CJK hiển thị trên TOÀN bộ src, base V2.2 2643fc5c8.
 * Quy trình sáu bước:
 * Planning (quét 153 tệp src gồm 85 .ts + 66 .tsx + globals.css +
 * icon.svg, trích mọi chuỗi literal và chữ JSX ngoài comment;
 * guard vòng 16 chỉ cấm từ mượn menu/field nên bỏ sót viết tắt
 * và từ mượn kỹ thuật trong thông điệp lỗi hiển thị) ->
 * Review (senior tự approve: mở rộng bộ từ mượn/viết tắt cấm
 * trong câu hiển thị nhiều từ — vd, production, dev, allowlist,
 * payload, bigint, timeout, failed, unknown, action, total,
 * offset, limit, rows, dashboard, loading; làm sạch đường dẫn,
 * truy vấn, định danh camelCase/underscore/ALL_CAPS, mã lớp,
 * biến nội suy trước khi đối chiếu để không báo nhầm khóa một
 * từ, route, tên trường API; allowlist hẹp tên riêng/thuật ngữ
 * chuẩn kèm lý do và kiểm tra không stale) ->
 * Development (Việt hoá 18 lượt chuỗi hiển thị ở 8 tệp lib/API:
 * "vd" thành "ví dụ:" 6 lượt, production/dev thành "môi trường
 * vận hành thật/giá trị mặc định phát triển" 3 lượt, allowlist
 * thành "danh sách được phép" kèm "thiếu mã thao tác", payload
 * thành "Dữ liệu ký" 3 lượt, Redis timeout thành "Redis phản
 * hồi quá thời gian chờ", nhật ký sso-adopt failed/unknown
 * thành thất bại/không rõ lỗi, rows.length/total/offset/limit
 * thành câu tiếng Việt 2 lượt; không đổi identifier, khóa,
 * route, tên biến môi trường hay mã lỗi) ->
 * Testing (targeted vitest tệp này + guard vòng 16 + kiểm tra
 * kiểu tsc, không next build) ->
 * Review (quét lại 0 chuỗi thiếu dấu, 0 CJK, 0 từ mượn ngoài
 * allowlist; diff chỉ chuỗi hiển thị) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị là thiếu dấu.
// Âm tiết hợp lệ không dấu (trang, khoa, chung, xem, thanh,
// quan, danh, song, lang, theo, trong, khi...) không nằm ở đây.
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
  'su dung', 'noi dung', 'chuc nang', 'tinh nang', 'thoi gian',
  'huong dan', 'lien he', 'trang chu', 'sao luu', 'khoi phuc',
  'tai xuong', 'tai len', 'phien ban', 'tro giup', 'dia diem',
  // Vòng 18 S4: viết tắt/cụm dễ thiếu dấu mà guard cũ chưa khóa.
  'vi du', 'thoi gian cho', 'danh sach duoc phep', 'ma thao tac',
];

// Từ mượn/viết tắt tiếng Anh chưa Việt hoá trong câu hiển thị.
// Chỉ bắt khi đứng riêng trong chuỗi nhiều từ: khóa một từ
// (NODE_ENV 'production'), mã lớp gạch nối, định danh camelCase
// và đường dẫn không phải câu hiển thị. Thuật ngữ chuẩn giữ
// nguyên nằm ở allowlist dưới đây.
const LOANWORDS = new Set([
  'menu', 'field', 'vd', 'production', 'dev', 'allowlist',
  'payload', 'bigint', 'timeout', 'failed', 'unknown', 'action',
  'total', 'offset', 'limit', 'rows', 'dashboard', 'loading',
]);

// Allowlist hẹp, chỉ tên riêng/thuật ngữ chuẩn — không phải câu
// tiếng Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  { phrase: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { phrase: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { phrase: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
  { phrase: 'BHYT', reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn' },
  { phrase: 'Email', reason: 'tên trường thư điện tử, thuật ngữ chuẩn' },
  { phrase: 'WeChat', reason: 'tên riêng ứng dụng liên lạc của cơ sở' },
  { phrase: 'Fax', reason: 'tên trường máy fax, thuật ngữ chuẩn' },
  { phrase: 'Excel', reason: 'tên riêng định dạng tập tin bảng tính' },
  { phrase: 'Redis', reason: 'tên riêng hệ quản trị dữ liệu phiên' },
  { phrase: 'bigint', reason: 'tên kiểu số nguyên lớn của JavaScript, giữ để tra cứu lỗi' },
];

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function clean(s: string): string {
  let out = s;
  // Giữ một từ giữ chỗ để câu như "Redis timeout" vẫn là câu
  // nhiều từ và từ mượn đứng cạnh tên riêng vẫn bị bắt.
  for (const a of ALLOWLIST) out = out.split(a.phrase).join(' x ');
  return out
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ')
    // Đường dẫn/truy vấn/mã gạch nối/underscore: identifier, không
    // phải câu hiển thị (vd /api/nguoi-dung?offset=..&limit=..).
    .replace(/\S*[/?=&]\S*/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+_[A-Za-z0-9_]+\b/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ');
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

function scanSrc(): { hits: Hit[]; corpus: string; strings: number } {
  const hits: Hit[] = [];
  let corpus = '';
  let strings = 0;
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
      strings += 1;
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
  return { hits, corpus, strings };
}

// Chuỗi không dấu dựng bằng mã ký tự để mẫu sai không nằm nguyên
// văn trong file test.
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('vòng 18 S4 tiếng Việt có dấu toàn bộ src + globals.css', () => {
  it('quét đủ toàn src gồm layout/middleware/components/lib, không chỉ src/app', () => {
    const files = scanFiles().map((p) => relative(srcRoot, p));
    expect(files.length).toBeGreaterThanOrEqual(152);
    for (const rel of [
      join('app', 'layout.tsx'),
      join('app', 'manifest.ts'),
      join('app', 'icon.svg'),
      join('app', 'api', 'auth', 'sso-adopt', 'route.ts'),
      join('components', 'Shell.tsx'),
      join('components', 'LoginForm.tsx'),
      join('lib', 'env.ts'),
      join('lib', 'session.ts'),
      join('lib', 'base-bff.ts'),
      join('lib', 'baseapi.ts'),
      join('lib', 'identity-sig.ts'),
      join('lib', 'sso-adopt.ts'),
      join('lib', 'users.ts'),
      'middleware.ts',
    ]) {
      expect(files, rel).toContain(rel);
    }
    expect(existsSync(join(srcRoot, 'app', 'globals.css'))).toBe(true);
    expect(scanSrc().strings).toBeGreaterThanOrEqual(5900);
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK, 0 từ mượn/viết tắt ngoài allowlist', () => {
    const { hits } = scanSrc();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('globals.css không có CJK hiển thị, content rỗng hoặc có dấu', () => {
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    expect(CJK.test(css)).toBe(false);
    for (const m of css.matchAll(/content\s*:\s*'([^']*)'/g)) {
      expect(violationsIn(m[1]), m[1]).toEqual([]);
    }
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong src, có lý do', () => {
    const { corpus } = scanSrc();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Ví dụ: thiếu cấu hình'))).not.toEqual([]);
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    // Từ mượn/viết tắt vòng 18 trong câu hiển thị.
    expect(violationsIn('Thiếu cấu hình (vd http://127.0.0.1)')).toContain('từ mượn: vd');
    expect(violationsIn('riêng cho production không dùng dev')).toContain(
      'từ mượn: production',
    );
    expect(violationsIn('không nằm trong allowlist')).toContain('từ mượn: allowlist');
    expect(violationsIn('payload chứa bigint')).toContain('từ mượn: payload');
    expect(violationsIn('Redis timeout')).toContain('từ mượn: timeout');
    expect(violationsIn('lệch total ở offset')).toContain('từ mượn: total');
    // Bỏ qua tiếng Việt đúng dấu, âm tiết hợp lệ không dấu, thuật ngữ chuẩn.
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Khu theo khoa')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT · Email · Fax · WeChat')).toEqual([]);
    expect(violationsIn('Redis phản hồi quá thời gian chờ')).toEqual([]);
    // Chống báo nhầm: khóa một từ, mã lớp, đường dẫn/truy vấn, định danh.
    expect(violationsIn('production')).toEqual([]);
    expect(violationsIn('his-menu-group text-base flex min-h-[44px]')).toEqual([]);
    expect(violationsIn('/api/nguoi-dung?offset=0&limit=100 SysMedicine_GetGridJson')).toEqual([]);
    expect(violationsIn('fieldName identityText IDENTITY_SIG_INVALID')).toEqual([]);
  });

  it('chuỗi đã Việt hoá vòng 18, bản cũ không còn, khóa giữ nguyên', () => {
    const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');
    const { corpus } = scanSrc();

    const env = read(join('lib', 'env.ts'));
    expect(env).toContain('Thiếu cấu hình BASE_API_URL (ví dụ: http://127.0.0.1:7001)');
    expect(env).toContain('Thiếu cấu hình REDIS_URL (ví dụ: redis://127.0.0.1:6379)');
    expect(env).toContain(
      'BFF_SESSION_SECRET riêng cho môi trường vận hành thật (không dùng giá trị mặc định phát triển)',
    );
    expect(env).toContain("process.env.NODE_ENV === 'production'");

    expect(read(join('lib', 'session.ts'))).toContain(
      'riêng cho môi trường vận hành thật',
    );
    expect(read(join('lib', 'base-bff.ts'))).toContain(
      'Thao tác không nằm trong danh sách được phép:',
    );
    expect(read(join('lib', 'base-bff.ts'))).toContain('(thiếu mã thao tác)');
    expect(read(join('lib', 'identity-sig.ts'))).toContain('Dữ liệu ký chứa vòng lặp');
    expect(read(join('lib', 'identity-sig.ts'))).toContain(
      'Dữ liệu ký chứa số nguyên lớn (bigint) không hỗ trợ',
    );
    expect(read(join('lib', 'sso-adopt.ts'))).toContain(
      'Redis phản hồi quá thời gian chờ',
    );
    expect(read(join('app', 'api', 'auth', 'sso-adopt', 'route.ts'))).toContain(
      "'[sso-adopt] thất bại:'",
    );
    for (const rel of [join('lib', 'baseapi.ts'), join('lib', 'users.ts')]) {
      expect(read(rel), rel).toContain('Số dòng trả về ${data.rows.length} lệch tổng số');
      expect(read(rel), rel).toContain('tại vị trí bắt đầu ${offset}, giới hạn ${limit}');
    }

    for (const old of [
      '(vd http',
      '(vd redis',
      'cho production (không dùng mặc định dev)',
      'trong allowlist:',
      "'payload ",
      "'Redis timeout'",
      'lệch total',
      "'unknown'",
    ]) {
      expect(corpus, old).not.toContain(old);
    }
  });
});

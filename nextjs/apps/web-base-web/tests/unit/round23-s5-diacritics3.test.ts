import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 23 slice S5 (web-base-web): audit tiếng Việt có dấu,
 * ký tự CJK hiển thị và từ mượn/viết tắt tiếng Anh trên toàn
 * bộ chuỗi hiển thị, nền V2.2 be58277e9. Quy trình sáu bước:
 * Planning (quét 154 tệp src gồm 86 .ts + 66 .tsx +
 * globals.css + icon.svg, trích mọi chuỗi literal và chữ JSX
 * ngoài chú thích; guard vòng 18 khóa từ mượn đời đầu, vòng
 * 19 khóa chú thích/tài liệu/cấu hình và phân loại CJK toàn
 * ứng dụng, nhưng danh sách CJK vòng 19 đã stale khi 6 tệp
 * kiểm tra vòng 19–22 thêm khoảng ký tự CJK vào biểu thức,
 * và bộ từ mượn chưa gồm viết tắt kiến trúc cùng từ giao
 * diện đời sau) ->
 * Review (senior tự approve: mở rộng bộ âm tiết/cụm thiếu
 * dấu và bộ từ mượn/viết tắt cấm trong câu hiển thị nhiều
 * từ — bff, stub, parity, premium, ocean, hero, chip, panel,
 * badge, modal, tooltip, dropdown, sidebar, breadcrumb,
 * pagination, workflow, server, client, browser, online,
 * offline, search, filter, sort, save, cancel, delete, edit,
 * create, update, close, login, logout, home, back, next,
 * previous, profile, settings, help, support, contact,
 * version, copyright, required, invalid, valid, active,
 * inactive, enabled, disabled, readonly, lookup, mapping,
 * chart, report, preview, refresh, retry, confirm, alert,
 * notice, message; làm sạch đường dẫn, truy vấn, định danh
 * camelCase/underscore/ALL_CAPS, mã lớp, biến nội suy và chỉ
 * thị 'use client' trước khi đối chiếu để không báo nhầm
 * khóa, route, tên trường API hay tên controller gốc ở ghi
 * chú điều hướng; allowlist hẹp tên riêng/thuật ngữ chuẩn
 * kèm lý do và kiểm tra không stale; nhãn một từ không dấu
 * khóa riêng theo danh sách cho phép; cột cơ sở dữ liệu
 * varchar tính theo byte/GBK làm mất dấu là quyết định
 * chuyển đổi dữ liệu production riêng, không tự sửa, không
 * ghi dữ liệu thật ở vòng này) ->
 * Development (Việt hoá viết tắt BFF trong 2 thông điệp
 * thiếu cấu hình tài khoản dịch vụ ở lib/env.ts thành "lớp
 * trung gian của cổng", giữ nguyên tên biến môi trường;
 * bổ sung 6 tệp kiểm tra vòng 19–22 vào danh sách cho phép
 * CJK vòng 19 kèm lý do sau khi xác minh cả 6 chỉ chứa
 * khoảng ký tự trong biểu thức kiểm tra; không đổi mã định
 * danh, khóa, route hay tài liệu ma trận của S6 và giao
 * diện premium của S2) ->
 * Testing (targeted vitest tệp này + guard vòng 18 + guard
 * vòng 19 + kiểm tra kiểu tsc, không next build) ->
 * Review (quét lại 0 chuỗi thiếu dấu, 0 CJK hiển thị gồm cả
 * kana/Hangul, 0 từ mượn ngoài allowlist, nhãn một từ đúng
 * danh sách; diff chỉ 2 chuỗi hiển thị và 2 tệp kiểm tra) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị là thiếu dấu.
// Vòng 23 bổ sung từ audit thật: nhan, phan, khop, luoi, rac,
// chuoi, thuan (vòng 19 mới khóa ở chú thích) và muc, thuc,
// phuc, luc, cuc, duc, vuc, buc, chuc, suc, tuc, dia, nghia,
// huu, giu. Âm tiết hợp lệ không dấu (trang, khoa, chung,
// xem, thanh, quan, danh, song, lang, theo, trong, khi...)
// không nằm ở đây, chỉ bắt qua cụm rõ nghĩa.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem xuat nhap chon luu xoa ' +
    'nhan phan khop luoi rac chuoi thuan muc thuc phuc luc cuc ' +
    'duc vuc buc chuc suc tuc dia nghia huu giu'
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
  'vi du', 'thoi gian cho', 'danh sach duoc phep', 'ma thao tac',
  'gia tri', 'chac chan', 'dang hong', 'huu han', 'trung thuc',
  'khai bao', 'ma tho', 'o luoi', 'hien thi', 'khong khop',
  'chuoi trang', 'chuoi that', 'phan trang gia', 'nguyen thap',
  // Vòng 23 S5: cụm quanh chuỗi đã Việt hoá và giới hạn byte.
  'lop trung gian', 'tai khoan dich vu', 'thieu cau hinh',
  'chu co dau', 'toi da', 'hien tai', 'rut ngan', 'luu lai',
  'phan trang', 'ma vach', 'uy quyen', 'xac thuc', 'ket noi',
];

// Từ mượn/viết tắt tiếng Anh chưa Việt hoá trong câu hiển thị.
// Chỉ bắt khi đứng riêng trong chuỗi nhiều từ: khóa một từ
// (NODE_ENV 'production'), mã lớp gạch nối, định danh camelCase
// và đường dẫn không phải câu hiển thị. Thuật ngữ chuẩn giữ
// nguyên nằm ở allowlist dưới đây. 'byte' (đơn vị dung lượng),
// 'email'/'fax' (thuật ngữ chuẩn đã allowlist dạng viết hoa),
// 'Esc' (tên phím) và viết tắt chuẩn API/HTTP/BHYT/ICD-10
// không nằm ở đây vì đổi sẽ gây hiểu sai hoặc vỡ nhận diện.
const LOANWORDS = new Set([
  'menu', 'field', 'vd', 'production', 'dev', 'allowlist',
  'payload', 'bigint', 'timeout', 'failed', 'unknown', 'action',
  'total', 'offset', 'limit', 'rows', 'dashboard', 'loading',
  // Vòng 23 S5: viết tắt kiến trúc và từ giao diện đời sau.
  'bff', 'stub', 'parity', 'premium', 'ocean', 'hero', 'chip',
  'panel', 'badge', 'modal', 'tooltip', 'dropdown', 'sidebar',
  'breadcrumb', 'pagination', 'workflow', 'server', 'client',
  'browser', 'online', 'offline', 'search', 'filter', 'sort',
  'save', 'cancel', 'delete', 'edit', 'create', 'update',
  'close', 'login', 'logout', 'home', 'back', 'next',
  'previous', 'profile', 'settings', 'help', 'support',
  'contact', 'version', 'copyright', 'required', 'invalid',
  'valid', 'active', 'inactive', 'enabled', 'disabled',
  'readonly', 'lookup', 'mapping', 'chart', 'report',
  'preview', 'refresh', 'retry', 'confirm', 'alert', 'notice',
  'message',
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
  { phrase: 'SQL Server', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
];

// Nhãn/tiêu đề/gợi ý nhập không dấu được phép: âm tiết tiếng
// Việt hợp lệ không dấu hoặc tên riêng/thuật ngữ chuẩn ở trên.
// Nhãn mới không dấu ngoài danh sách này sẽ làm kiểm tra đỏ.
const ASCII_LABELS: Array<{ label: string; reason: string }> = [
  { label: 'Chung', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Khoa', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Khoa BHYT', reason: 'khoa kèm viết tắt bảo hiểm y tế chuẩn' },
  { label: 'Khoa cha', reason: 'hai âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { label: 'Email', reason: 'tên trường thư điện tử, thuật ngữ chuẩn' },
  { label: 'Fax', reason: 'tên trường máy fax, thuật ngữ chuẩn' },
  { label: 'WeChat', reason: 'tên riêng ứng dụng liên lạc của cơ sở' },
  { label: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
];

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
// CJK gồm Hán, kana và Hangul; viết bằng mã thoát để chính tệp
// kiểm tra này không chứa ký tự CJK nguyên văn.
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;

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
    // Biến thể lớp định kiểu (disabled:opacity-50, hover:...)
    // không phải chữ hiển thị, dù chuỗi lớp gán qua hằng số.
    .replace(
      /\b(?:disabled|hover|focus|focus-visible|focus-within|active|visited|checked|required|invalid|valid|read-only|empty|first|last|odd|even|sm|md|lg|xl|2xl|dark|placeholder|selection|marker|before|after|group-hover|group-focus|peer-hover|peer-focus|peer-checked|peer-disabled):[^\s]*/g,
      ' ',
    )
    // Đường dẫn/truy vấn/mã gạch nối/underscore: identifier, không
    // phải câu hiển thị (vd /api/nguoi-dung?offset=..&limit=..).
    .replace(/\S*[/?=&]\S*/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+_[A-Za-z0-9_]+\b/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, (m) =>
      LOANWORDS.has(m.toLowerCase()) ? m : ' ',
    )
    // Viết tắt toàn chữ hoa bị cấm (BFF) không được làm sạch
    // mất trước khi đối chiếu; viết tắt chuẩn (API, HTTP,
    // BHYT) và mã lỗi vẫn là định danh, bỏ qua như cũ.
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, (m) =>
      LOANWORDS.has(m.toLowerCase()) ? m : ' ',
    );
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
    // Bỏ chú thích (không hiển thị), giữ số dòng.
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1')
      .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1));
    const lineAt = (idx: number) => code.slice(0, idx).split('\n').length;
    const push = (s: string, idx: number) => {
      if (s.length < 3) return;
      // Chỉ thị khung làm việc, không phải chữ hiển thị.
      if (s === 'use client' || s === 'use server') return;
      strings += 1;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: `src/${rel}`, line: lineAt(idx), tokens, text: s.slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      // Chuỗi lớp định kiểu và danh sách mã định danh liên kết
      // trợ năng không phải văn bản hiển thị: chỉ còn kiểm tra
      // ký tự CJK, tránh báo nhầm mã lớp như text-base.
      const before = code.slice(Math.max(0, m.index - 40), m.index);
      if (/(?:className|class|aria-labelledby|aria-describedby)\s*[=:]\s*\{?\s*$/.test(before)) {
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

function asciiLabels(): Set<string> {
  const found = new Set<string>();
  const re =
    /(?:label|title|placeholder|aria-label|caption|heading|keywordPlaceholder)\s*[:=]\s*['"]([^'"]+)['"]/g;
  for (const p of scanFiles()) {
    const raw = readFileSync(p, 'utf8');
    for (const m of raw.matchAll(re)) {
      // eslint-disable-next-line no-control-regex
      if (/^[\x00-\x7f]+$/.test(m[1]) && /[A-Za-z]{2,}/.test(m[1])) found.add(m[1]);
    }
  }
  return found;
}

// Chuỗi không dấu dựng bằng mã ký tự để mẫu sai không nằm nguyên
// văn trong file test.
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('vòng 23 S5 tiếng Việt có dấu + CJK + từ mượn toàn bộ chuỗi hiển thị', () => {
  it('quét đủ toàn src gồm layout/manifest/middleware/components/lib', () => {
    const files = scanFiles().map((p) => relative(srcRoot, p));
    expect(files.length).toBeGreaterThanOrEqual(153);
    for (const rel of [
      join('app', 'layout.tsx'),
      join('app', 'manifest.ts'),
      join('app', 'icon.svg'),
      join('components', 'Shell.tsx'),
      join('components', 'LoginForm.tsx'),
      join('components', 'OceanConfirmDialog.tsx'),
      join('lib', 'env.ts'),
      join('lib', 'utf8-byte-length.ts'),
      join('lib', 'code-labels.ts'),
      'middleware.ts',
    ]) {
      expect(files, rel).toContain(rel);
    }
    expect(existsSync(join(srcRoot, 'app', 'globals.css'))).toBe(true);
    expect(scanSrc().strings).toBeGreaterThanOrEqual(6000);
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK, 0 từ mượn/viết tắt ngoài allowlist', () => {
    const { hits } = scanSrc();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('CJK rộng (Hán/kana/Hangul) bằng 0 trong src, globals.css và tên tệp public', () => {
    for (const p of scanFiles()) {
      expect(CJK.test(readFileSync(p, 'utf8')), relative(srcRoot, p)).toBe(false);
    }
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    expect(CJK.test(css)).toBe(false);
    for (const m of css.matchAll(/content\s*:\s*'([^']*)'/g)) {
      expect(violationsIn(m[1]), m[1]).toEqual([]);
    }
    for (const name of readdirSync(join(appRoot, 'public'))) {
      expect(CJK.test(name), name).toBe(false);
    }
  });

  it('nhãn một từ không dấu đúng danh sách cho phép có lý do, không stale', () => {
    const found = asciiLabels();
    expect([...found].sort()).toEqual(ASCII_LABELS.map((a) => a.label).sort());
    for (const a of ASCII_LABELS) expect(a.reason.length).toBeGreaterThan(10);
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong src, có lý do', () => {
    const { corpus } = scanSrc();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu sai vòng 23, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Mức chức năng phục hồi'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Lớp trung gian của cổng'))).not.toEqual([]);
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    expect(violationsIn('\u30c6\u30b9\u30c8')).toContain('CJK');
    expect(violationsIn('\ud14c\uc2a4\ud2b8')).toContain('CJK');
    // Từ mượn/viết tắt vòng 23 trong câu hiển thị.
    expect(violationsIn('tài khoản dịch vụ cho BFF')).toContain('từ mượn: bff');
    expect(violationsIn('trang stub chờ parity')).toContain('từ mượn: stub');
    expect(violationsIn('thẻ premium ocean hero')).toContain('từ mượn: premium');
    expect(violationsIn('chip panel badge modal')).toContain('từ mượn: chip');
    expect(violationsIn('sidebar breadcrumb pagination')).toContain('từ mượn: sidebar');
    expect(violationsIn('nhấn Save rồi Cancel')).toContain('từ mượn: save');
    expect(violationsIn('SQL Server timeout')).toContain('từ mượn: timeout');
    // Bỏ qua tiếng Việt đúng dấu, âm tiết hợp lệ không dấu, thuật ngữ chuẩn.
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Khu theo khoa')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT · Email · Fax · WeChat')).toEqual([]);
    expect(violationsIn('Hỗ trợ SQL Server và Redis')).toEqual([]);
    expect(violationsIn('Nhấn phím Esc để hủy bỏ')).toEqual([]);
    expect(violationsIn('tối đa 50 byte, chữ có dấu tính nhiều byte hơn')).toEqual([]);
    // Chống báo nhầm: khóa một từ, mã lớp, đường dẫn/truy vấn, định danh.
    expect(violationsIn('production')).toEqual([]);
    expect(violationsIn('his-menu-group text-base flex min-h-[44px]')).toEqual([]);
    expect(violationsIn('disabled:opacity-50 hover:bg-white focus-visible:outline')).toEqual([]);
    expect(violationsIn('/api/nguoi-dung?offset=0&limit=100 SysMedicine_GetGridJson')).toEqual([]);
    expect(violationsIn('fieldName identityText IDENTITY_SIG_INVALID')).toEqual([]);
    expect(violationsIn('ItemsData → Sys_Items')).toEqual([]);
  });

  it('chuỗi đã Việt hoá vòng 23, bản cũ không còn, tên biến môi trường giữ nguyên', () => {
    const env = readFileSync(join(srcRoot, 'lib', 'env.ts'), 'utf8');
    expect(env).toContain(
      'Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ cho lớp trung gian của cổng)',
    );
    expect(env).toContain(
      'Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ cho lớp trung gian của cổng)',
    );
    expect(env).toContain('process.env.SVC_NEXTJS_ACCOUNT');
    expect(env).toContain('process.env.SVC_NEXTJS_PASSWORD');
    expect(env).not.toContain('cho BFF)');
    // Giới hạn byte của cột varchar giữ nguyên hành vi: chỉ nêu
    // rõ giới hạn cho người nhập, không tự chuyển đổi dữ liệu.
    const byteLimit = readFileSync(join(srcRoot, 'lib', 'utf8-byte-length.ts'), 'utf8');
    expect(byteLimit).toContain('chữ có dấu tính nhiều byte hơn một ký tự');
  });
});

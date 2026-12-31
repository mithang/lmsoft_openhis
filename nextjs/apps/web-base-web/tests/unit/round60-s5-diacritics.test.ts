import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 60 slice S5 (web-base-web): tiếng Việt có dấu + 0 CJK,
 * nền V2.2 b7d89f472. Quy trình sáu bước:
 * Planning (guard vòng 57-59 đã phủ nhãn/JSX/error:/return,
 * khóa phụ, note, steps, valueLabels, mẫu nội suy, hộp thoại
 * gốc, mojibake, locale; vòng 60 audit các kênh hiển thị CHƯA
 * được trích: hai nhánh chuỗi của biểu thức ba ngôi, chuỗi dự
 * phòng sau ||/??, setter lỗi chuyên biệt set*Error ngoài
 * setError/setNotice/setMessage, hằng thông điệp *_ERR/
 * *_MESSAGE, khóa endpoint/confirm/positiveInteger, và giá trị
 * name: dạng tên hiển thị tách khỏi name: định danh trường;
 * kèm quét lại CJK/NFC toàn src) ->
 * Review (senior tự approve: audit thật 0 chuỗi thiếu dấu ở
 * mọi kênh trên và 0 CJK trong src nên không cần allowlist
 * tên tổ chức demo — tên đó đến từ dữ liệu, không nằm trong
 * mã; nhánh ba ngôi là lớp CSS/danh sách id/phím mũi tên/cổng
 * và name: một token là định danh trường gốc nên loại theo
 * hình dạng kỹ thuật, không sửa thành tiếng Việt; ASCII còn
 * lại chỉ là Trang sau/Xem (Trang chủ có dấu ủ, A → Z/Z → A
 * là ký hiệu thứ tự); không sửa
 * chuỗi hiển thị nào ở vòng này) ->
 * Development (chỉ thêm tệp kiểm tra này; không đổi mã định
 * danh, khóa, route, chuỗi hiển thị hay tệp của S1-S4/S6) ->
 * Testing (targeted vitest tệp này + guard vòng 58/59, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, tồn kho ASCII không stale, diff
 * chỉ tệp kiểm tra này, symlink node_modules không đưa vào
 * commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');

// Âm tiết mạnh + cụm rõ nghĩa khi thiếu dấu (kế thừa vòng
// 57-59). Âm tiết hợp lệ không dấu (khoa, trang, xem, chung,
// thanh, quan, danh, theo, trong, khi, hay, chi, cung, bao,
// vui, quay, sau, khu, cha, dung...) chỉ bắt qua cụm.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong hong cang hang ' +
    'vang tinh dinh hinh lanh manh tien hien bien dien lien mien ' +
    'phien kien tuan chuan luan hoan toan doan dem them mem tot mot ' +
    'sach mach cach khach lich dich thich truoc buoc nuoc thuoc tuoi ' +
    'muoi cuoi duoi chiu hieu lieu thieu dieu kieu rieng xuong buon ' +
    'muon luon viec tiec biet thiet kiet chiec quoc dang viet benh ' +
    'nghiem xuat nhap chon luu xoa nhan phan khop luoi rac chuoi ' +
    'thuan muc thuc phuc luc cuc duc vuc buc chuc suc tuc dia nghia ' +
    'huu giu cua voi den tren ngoai giua neu chua cac nhung bon tam ' +
    'chin tram nghin trieu chieu toi som cham xau dep lon nho thap ' +
    'dai rong hep thua chinh phu khau kiem sua huy gui that bai loi ' +
    'tai cap nhat bam'
  ).split(' '),
);

const PHRASES = [
  'dang nhap', 'mat khau', 'tim kiem', 'du lieu', 'co so',
  'danh muc', 'quan tri', 'nguoi dung', 'ung dung', 'tu dien',
  'gioi thieu', 'phuc hoi', 'trang chu', 'trang truoc', 'quay lai',
  'vui long', 'khong tim thay', 'bao hiem y te', 'kham benh',
  'chua benh', 'dieu tri', 'benh nhan', 'bac si', 'y ta',
  'thu phi', 'thanh toan', 'hoa don', 'chung tu', 'so sach',
  'bao cao', 'thong ke', 'cau hinh', 'he thong', 'phan quyen',
  'vai tro', 'phien dang nhap', 'dang xuat', 'doi mat khau',
  'quen mat khau', 'luu thay doi', 'xoa du lieu', 'them moi',
  'chinh sua', 'cap nhat', 'tai lai', 'dang tai', 'thanh cong',
  'that bai', 'ma loi', 'khu benh', 'don vi', 'gia tri',
  'thoi gian', 'trang thai', 'hieu luc', 'bat buoc', 'hop le',
  'may chu', 'ket noi', 'tong quan', 'chi tiet', 'danh sach',
  'tai xuong', 'tai len', 'xuat du lieu', 'nhap du lieu',
  'giao dien', 'man hinh', 'bam vao', 'chon lai', 'thu lai',
];

const TECH_TOKENS = [
  'Viet HIS', 'Base Web', 'BHYT', 'ICD-10', 'API', 'HTTP', 'JSON',
  'BaseAPI', 'Excel', 'SSO', 'Email', 'Fax', 'WeChat',
];

const CJK =
  /[\u1100-\u11FF\u2E80-\u31EF\u31F0-\u31FF\u3200-\u32FF\u3300-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]|\u{20000}-\u{2FA1F}/u;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out.sort();
}

function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ');
}

function hasDiacritic(s: string): boolean {
  return /[À-ỹĐđ]/.test(s);
}

function wordCount(s: string): number {
  return (s.match(/[A-Za-zÀ-ỹ]+/g) ?? []).length;
}

function violationsIn(raw: string): string[] {
  let plain = raw.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, ' ');
  for (const token of TECH_TOKENS) plain = plain.replaceAll(token, ' ');
  const lower = ` ${plain.toLowerCase()} `;
  const words = lower.match(/[a-z]+/g) ?? [];
  const bad = words.filter((w) => STRONG.has(w));
  for (const phrase of PHRASES) {
    if (lower.includes(` ${phrase} `) || lower.includes(` ${phrase},`) ||
        lower.includes(` ${phrase}.`) || lower.includes(` ${phrase}:`)) {
      bad.push(phrase);
    }
  }
  return [...new Set(bad)];
}

// Nhánh ba ngôi kỹ thuật, không phải văn bản hiển thị: lớp
// CSS tiện ích, danh sách id dạng slug gạch ngang, phím mũi
// tên, hậu tố cổng, mã trạng thái một token chữ thường.
function isTechnicalBranch(v: string): boolean {
  if (hasDiacritic(v)) return false;
  if (/^:\d+$/.test(v)) return true;
  if (/^Arrow(?:Down|Up|Left|Right)$/.test(v)) return true;
  if (/^[a-z][a-z0-9-]*$/.test(v)) return true;
  if (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?:\s+[a-z][a-z0-9]*(?:-[a-z0-9]+)+)*$/
    .test(v)) return true;
  if (v.includes('#')) return true;
  return /(?:^|\s)(?:bg|text|border|rounded|flex|grid|hidden|block|inline-block|mt|mb|ml|mr|px|py|pt|pb|w|h|min-w|max-w|cursor|hover|focus|font|items|justify|shrink|break|tabular|underline|shadow|ring|outline|gap|leading|tracking|uppercase|truncate|overflow|absolute|relative|fixed|sticky|opacity|transition|pointer-events|select|whitespace|align|sr-only)(?:-|\s|$|:)/.test(v);
}

// Chuỗi dự phòng/endpoint/name chỉ là hiển thị khi có khoảng
// trắng hoặc dấu; một token còn lại là route, MIME, URL, mã
// trường hay định danh gốc (Id, BASE.BASE, api/...).
function isDisplayValue(v: string): boolean {
  return /\s/.test(v.trim()) || hasDiacritic(v);
}

interface Found {
  file: string;
  text: string;
  kind: string;
}

function collectFromCode(rawCode: string, rel: string): Found[] {
  const code = stripComments(rawCode);
  const found: Found[] = [];
  const push = (text: string, kind: string) => {
    const t = text.replace(/\s+/g, ' ').trim();
    if (t && /[A-Za-zÀ-ỹ]/.test(t)) found.push({ file: rel, text: t, kind });
  };
  // Hai nhánh chuỗi của biểu thức ba ngôi.
  for (const m of code.matchAll(/\?\s*'([^'\n]{2,})'\s*:\s*'([^'\n]{2,})'/g)) {
    for (const branch of [m[1], m[2]]) {
      if (!isTechnicalBranch(branch)) push(branch, 'ternary');
    }
  }
  // Chuỗi dự phòng hiển thị sau || hoặc ??.
  for (const m of code.matchAll(/(?:\|\||\?\?)\s*'([^'\n]{2,})'/g)) {
    if (isDisplayValue(m[1])) push(m[1], 'fallback');
  }
  // Setter lỗi/thông báo chuyên biệt (ngoài ba setter chung
  // vòng 58 đã phủ: setError/setNotice/setMessage).
  for (const m of code.matchAll(
    /\b(set[A-Z]\w*(?:Error|Notice|Message))\s*\(\s*'([^'\n]+)'/g,
  )) {
    if (!['setError', 'setNotice', 'setMessage'].includes(m[1])) {
      push(m[2], 'setter');
    }
  }
  // Hằng thông điệp hiển thị dùng chung.
  for (const m of code.matchAll(
    /\bconst\s+[A-Z][A-Z0-9_]*(?:ERR|ERROR|MESSAGE)\w*\s*=\s*'([^'\n]+)'/g,
  )) push(m[1], 'constMessage');
  // Khóa hiển thị vòng 60: nguồn dữ liệu, xác nhận, thông
  // điệp kiểm tra số nguyên dương.
  for (const m of code.matchAll(/\bendpoint\s*:\s*'([^'\n]+)'/g)) {
    if (isDisplayValue(m[1])) push(m[1], 'endpoint');
  }
  for (const m of code.matchAll(/\bconfirm\s*:\s*'([^'\n]+)'/g)) {
    push(m[1], 'confirm');
  }
  for (const m of code.matchAll(/\bpositiveInteger\s*:\s*'([^'\n]+)'/g)) {
    push(m[1], 'positiveInteger');
  }
  // name: dạng tên hiển thị (có khoảng trắng/dấu); name: một
  // token là định danh trường gốc, không hiển thị nguyên văn.
  for (const m of code.matchAll(/\bname\s*:\s*'([^'\n]+)'/g)) {
    if (isDisplayValue(m[1])) push(m[1], 'nameDisplay');
  }
  return found;
}

function collectAll(): Found[] {
  return walk(srcRoot)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
    .flatMap((p) =>
      collectFromCode(readFileSync(p, 'utf8'), relative(srcRoot, p)));
}

// Tồn kho ASCII đúng hiện trạng theo kênh vòng 60, kèm lý do;
// mục không còn xuất hiện là stale, mục mới là vi phạm cần rà.
const ASCII_ALLOW: Record<string, Record<string, string>> = {
  ternary: {
    'Trang sau': 'hai âm tiết hợp lệ không dấu',
    Xem: 'âm tiết hợp lệ không dấu',
  },
  fallback: {},
  setter: {},
  constMessage: {},
  endpoint: {},
  confirm: {},
  positiveInteger: {},
  nameDisplay: {},
};

describe('vòng 60 S5 tiếng Việt có dấu + 0 CJK: ba ngôi/dự phòng/setter/hằng/khóa mới', () => {
  it('trích đủ mọi kênh hiển thị vòng 60', () => {
    const found = collectAll();
    const distinct = (kind: string) =>
      new Set(found.filter((f) => f.kind === kind).map((f) => f.text)).size;
    expect(distinct('ternary')).toBeGreaterThanOrEqual(65);
    expect(distinct('fallback')).toBeGreaterThanOrEqual(14);
    expect(distinct('setter')).toBeGreaterThanOrEqual(5);
    expect(distinct('constMessage')).toBeGreaterThanOrEqual(4);
    expect(distinct('endpoint')).toBeGreaterThanOrEqual(4);
    expect(distinct('confirm')).toBeGreaterThanOrEqual(3);
    expect(distinct('positiveInteger')).toBeGreaterThanOrEqual(3);
    expect(distinct('nameDisplay')).toBeGreaterThanOrEqual(11);
    expect(found.length).toBeGreaterThanOrEqual(130);
    expect(new Set(found.map((f) => f.file)).size)
      .toBeGreaterThanOrEqual(25);
  });

  it('kênh vòng 60: 0 chuỗi thiếu dấu ngoài allowlist ASCII', () => {
    const found = collectAll();
    const bad = found
      .filter((f) => !(f.text in (ASCII_ALLOW[f.kind] ?? {})))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
    // Câu từ 3 từ (thông điệp từ 2 từ) phải có dấu tiếng Việt.
    const noDia = found.filter((f) => {
      if (f.text in (ASCII_ALLOW[f.kind] ?? {})) return false;
      const min =
        f.kind === 'setter' || f.kind === 'constMessage' ||
        f.kind === 'confirm' || f.kind === 'positiveInteger' ? 2 : 3;
      return wordCount(f.text) >= min && !hasDiacritic(f.text);
    });
    expect(noDia).toEqual([]);
  });

  it('tồn kho ASCII kênh vòng 60 đúng allowlist, không stale', () => {
    const found = collectAll();
    for (const [kind, allow] of Object.entries(ASCII_ALLOW)) {
      const ascii = [...new Set(
        found.filter((f) => f.kind === kind).map((f) => f.text)
          .filter((t) => /^[ -~]+$/.test(t) && /[A-Za-z]/.test(t)),
      )].sort();
      expect(ascii, kind).toEqual(Object.keys(allow).sort());
      for (const reason of Object.values(allow)) {
        expect(reason.length, kind).toBeGreaterThan(3);
      }
    }
  });

  it('toàn src 169 tệp: 0 CJK trong mã và tên tệp, NFC', () => {
    const files = walk(srcRoot);
    expect(files.length).toBe(169);
    expect(files.filter((f) => extname(f) === '.ts')).toHaveLength(95);
    expect(files.filter((f) => extname(f) === '.tsx')).toHaveLength(70);
    for (const p of files) {
      const rel = relative(srcRoot, p);
      // 0 CJK nên không cần allowlist tên tổ chức demo trong
      // mã; tên đó đến từ dữ liệu và không nằm trong src.
      expect(CJK.test(rel), `CJK tên tệp: ${rel}`).toBe(false);
      if (!['.ts', '.tsx', '.css', '.svg'].includes(extname(p))) continue;
      const raw = readFileSync(p, 'utf8');
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
    }
    expect(CJK.test('\u7ba1\u7406')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });

  it('vệ sinh typography + dấu thanh kiểu cũ trên kênh vòng 60', () => {
    const oldTone =
      /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    const bad: string[] = [];
    for (const f of collectAll()) {
      if (f.text !== f.text.trim()) bad.push(`trim:${f.file}:${f.text}`);
      if (/ {2,}/.test(f.text)) bad.push(`double-space:${f.file}:${f.text}`);
      if (/\s[.,;:!?](\s|$)/.test(f.text)) {
        bad.push(`space-punct:${f.file}:${f.text}`);
      }
      if (oldTone.test(f.text)) bad.push(`old-tone:${f.file}:${f.text}`);
      const dupInClause = f.text.split(/[.;:!?/]/).some((clause) => {
        const tokens = clause.toLowerCase().match(/[a-zà-ỹđ]+/g) ?? [];
        return tokens.some((w, i) => i > 0 && w === tokens[i - 1]);
      });
      if (dupInClause) bad.push(`dup-word:${f.file}:${f.text}`);
    }
    expect(bad).toEqual([]);
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua lớp CSS/id/định danh trường', () => {
    const snippet = [
      "const a = ok ? 'Dang ket noi' : 'Chua ket noi duoc';",
      "const b = name || 'Chua co ten nguoi dung';",
      "setRolesError('Khong tra duoc vai tro nguoi dung');",
      "const SAMPLE_ERR = 'Du lieu khong hop le, vui long thu lai';",
      "const c = { endpoint: 'He thong goc', confirm: 'Xoa ban ghi nay?',",
      "  positiveInteger: 'He so phai lon hon 0', name: 'Quan tri he thong' };",
      "const d = { name: 'zt', endpoint: 'api/sysuser/GetPage' };",
      "const e = ok ? 'bg-white text-red-700' : 'hidden';",
      "const f = ok ? 'goi-y-mat-khau loi-dang-nhap' : 'goi-y-mat-khau';",
    ].join('\n');
    const got = collectFromCode(snippet, 'snippet.tsx');
    expect(new Set(got.map((g) => g.kind))).toEqual(new Set([
      'ternary', 'fallback', 'setter', 'constMessage',
      'endpoint', 'confirm', 'positiveInteger', 'nameDisplay',
    ]));
    expect(got.flatMap((g) => violationsIn(g.text))).toEqual(
      expect.arrayContaining(
        ['dang', 'ket noi', 'chua', 'duoc', 'nguoi dung', 'du lieu',
          'khong', 'vui long', 'xoa', 'he thong', 'quan tri']),
    );
    // Mẫu đúng có dấu và kỹ thuật không bị bắt.
    expect(violationsIn('Đang kết nối, chưa kết nối được')).toEqual([]);
    expect(violationsIn('Xuất Excel nhân viên (BHYT) qua API')).toEqual([]);
    expect(isTechnicalBranch('bg-[#003087] text-white')).toBe(true);
    expect(isTechnicalBranch('Trang chủ')).toBe(false);
    expect(isDisplayValue('zt')).toBe(false);
    expect(isDisplayValue('Tổ chức')).toBe(true);
  });
});

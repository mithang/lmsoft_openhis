import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 58 slice S5 (web-base-web): tiếng Việt có dấu + 0 CJK,
 * nền V2.2 0e6de25e3. Quy trình sáu bước:
 * Planning (guard vòng 57 chỉ trích chuỗi hiển thị trong 18
 * component; vòng 58 mở rộng cùng bộ trích xuất theo ngữ cảnh
 * ra TOÀN src 169 tệp — app 68 tệp có chuỗi, components, lib,
 * middleware — gồm thuộc tính aria-label/title/placeholder/
 * alt, khóa nhãn cả nháy đơn lẫn nháy kép, mẫu nội suy nhãn
 * kể cả mẫu lồng nhau và chuỗi dự phòng, chữ JSX chỉ trong
 * .tsx, setError/friendlyErrorMessage/throw, trường error:
 * của API/middleware và return nhãn; đối chiếu âm tiết/cụm
 * thiếu dấu, từ mượn giao diện, dấu thanh kiểu cũ, tồn kho
 * ASCII theo loại, CJK/ký tự ẩn/NFC toàn src) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi hiển thị
 * thiếu dấu, 0 CJK trong src nên không cần allowlist tên tổ
 * chức demo — tên đó đến từ dữ liệu, không nằm trong mã;
 * ASCII còn lại chỉ là âm tiết hợp lệ không dấu
 * Khoa/Chung/Xem/Trang/Khu theo khoa/Khoa cha, thuật ngữ
 * chuẩn Email/Fax/ICD-10/BHYT, tên riêng Viet HIS/Base Web/
 * WeChat/VH/i, mã lỗi kỹ thuật IDENTITY_SIG_INVALID trong
 * thẻ code để quản trị tra cứu, và mã trạng thái/route nội
 * bộ ở return một từ không hiển thị nguyên văn; không sửa
 * chuỗi hiển thị nào ở vòng này, không chạm components/app
 * của slice khác) ->
 * Development (chỉ thêm tệp kiểm tra này; không đổi mã định
 * danh, khóa, route, chuỗi hiển thị hay tệp của S1-S4/S6) ->
 * Testing (targeted vitest tệp này + guard vòng 57, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, tồn kho ASCII không stale,
 * diff chỉ tệp kiểm tra này, symlink node_modules không đưa
 * vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chuỗi hiển thị là thiếu dấu. Vòng
// 58 bổ sung bam/chon (bấm/chọn) và cụm giao dien/man hinh; giao là âm tiết hợp lệ không dấu nên chỉ bắt qua cụm. Âm tiết hợp
// lệ không dấu phổ biến (khoa, trang, xem, chung, thanh, quan,
// danh, theo, trong, khi, hay, chi, cung, bao, vui, quay, sau,
// khu, cha, dung...) không nằm ở đây, chỉ bắt qua cụm rõ nghĩa
// bên dưới để tránh báo nhầm.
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

// Cụm rõ nghĩa khi thiếu dấu, bắt cả âm tiết hợp lệ đứng riêng.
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

// Từ mượn tiếng Anh trong giao diện. Tên riêng/thuật ngữ chuẩn
// (Viet HIS, Base Web, BHYT, API, HTTP, Excel, SSO, Email, Fax,
// WeChat) ở TECH_TOKENS, loại khỏi câu trước khi đối chiếu.
const ENGLISH = new Set(
  (
    'login logout search save delete edit create update cancel submit ' +
    'loading error success warning please select required invalid ' +
    'password username home back next previous users roles session ' +
    'sessions settings profile account dashboard welcome hello ' +
    'retry refresh export import print download upload confirm ' +
    'filter close view details total results apply clear reset ' +
    'remove choose data status action list item group department ' +
    'hospital patient doctor staff menu header footer content ' +
    'description message information help about contact address ' +
    'phone website form table card button input checkbox layout ' +
    'theme dark light user role permission admin system items ' +
    'errors info detail page add optional token cookie network ' +
    'database request response health demo sample example file ' +
    'image icon link click value type category level order price ' +
    'quantity unit amount date time mobile language currency ' +
    'format template document record medicine drug dose treatment ' +
    'diagnosis service fee payment invoice receipt insurance ' +
    'number mode state option avatar notification history backup ' +
    'restore sync share member team organization company branch ' +
    'location region country city district province street postal ' +
    'center customer vendor supplier partner employee manager ' +
    'director office building floor reception guard parking ' +
    'pharmacy laboratory radiology surgery emergency symptom ' +
    'disease infection fever cough allergy specimen gender ' +
    'security safety quality standard procedure policy guideline ' +
    'manual training education'
  ).split(' '),
);

const TECH_TOKENS = [
  'Viet HIS', 'Base Web', 'BHYT', 'ICD-10', 'API', 'HTTP', 'JSON',
  'BaseAPI', 'username', 'Excel', 'SSO', 'Email', 'Fax', 'WeChat',
  'IDENTITY_SIG_INVALID',
];

// Tồn kho ASCII đúng hiện trạng theo loại trích xuất trên toàn
// src, kèm lý do; mục không còn xuất hiện là stale, mục mới
// ngoài danh sách là vi phạm cần rà soát.
const ASCII_BY_KIND: Record<string, Record<string, string>> = {
  attr: {
    Khoa: 'âm tiết hợp lệ không dấu',
  },
  label: {
    'Base Web': 'tên riêng cổng quản trị dữ liệu cơ sở',
    Chung: 'âm tiết hợp lệ không dấu',
    Email: 'thuật ngữ chuẩn của trường cơ sở',
    Fax: 'thuật ngữ chuẩn của trường cơ sở',
    'ICD-10': 'tên chuẩn kỹ thuật phân loại bệnh quốc tế',
    Khoa: 'âm tiết hợp lệ không dấu',
    'Khoa BHYT': 'âm tiết hợp lệ + viết tắt chuẩn bảo hiểm y tế',
    'Khoa cha': 'hai âm tiết hợp lệ không dấu',
    'Khoa | Base Web': 'âm tiết hợp lệ không dấu + tên riêng cổng (tiêu đề thẻ trang khoa, vòng 92 S2)',
    WeChat: 'tên riêng trường gốc của cơ sở',
    Xem: 'âm tiết hợp lệ không dấu',
  },
  template: {},
  jsx: {
    IDENTITY_SIG_INVALID: 'mã lỗi kỹ thuật trong thẻ code để quản trị tra cứu',
    Khoa: 'âm tiết hợp lệ không dấu',
    'Khu theo khoa': 'ba âm tiết hợp lệ không dấu',
    Trang: 'âm tiết hợp lệ không dấu',
    'Trang sau': 'âm tiết hợp lệ không dấu',
    VH: 'huy hiệu thương hiệu, aria-hidden',
    'Viet HIS': 'tên riêng thương hiệu hệ thống',
    Xem: 'âm tiết hợp lệ không dấu',
    i: 'biểu tượng thông tin, aria-hidden',
  },
  message: {},
  apiError: {},
  return: {
    '/login': 'route nội bộ, không phải văn bản hiển thị',
    Web: 'tên loại ứng dụng gốc (authType=1)',
    WebApi: 'tên loại ứng dụng gốc (authType=2)',
    empty: 'mã trạng thái nội bộ, không hiển thị nguyên văn',
    filtered: 'mã trạng thái nội bộ, không hiển thị nguyên văn',
    'load-error': 'mã trạng thái nội bộ, không hiển thị nguyên văn',
    'needs-type': 'mã trạng thái nội bộ, không hiển thị nguyên văn',
    null: 'chuỗi phân biệt giá trị rỗng khi ký danh tính',
    opener: 'mã trạng thái nội bộ, không hiển thị nguyên văn',
  },
};

// Câu dài không dấu duy nhất được phép: dòng thương hiệu gồm
// hai tên riêng, không phải câu tiếng Việt.
const NO_DIACRITIC_SENTENCES: Record<string, string> = {
  'Viet HIS — Base Web': 'dòng thương hiệu, hai tên riêng',
  'Khu theo khoa': 'ba âm tiết hợp lệ không dấu',
};

const CJK =
  /[\u1100-\u11FF\u2E80-\u31EF\u31F0-\u31FF\u3200-\u32FF\u3300-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]|\u{20000}-\u{2FA1F}/u;
const INVISIBLE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\uE000-\uF8FF]/g;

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

function stripTech(s: string): string {
  let out = s.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, ' ');
  for (const token of TECH_TOKENS) out = out.replaceAll(token, ' ');
  return out;
}

function violationsIn(raw: string): string[] {
  const plain = raw.replace(/\$\{[^}]*\}/g, ' ');
  const lower = ` ${stripTech(plain).toLowerCase()} `;
  const words = lower.match(/[a-z]+/g) ?? [];
  const bad = words.filter((w) => STRONG.has(w) || ENGLISH.has(w));
  for (const phrase of PHRASES) {
    if (lower.includes(` ${phrase} `) || lower.includes(` ${phrase},`) ||
        lower.includes(` ${phrase}.`) || lower.includes(` ${phrase}:`)) {
      bad.push(phrase);
    }
  }
  return [...new Set(bad)];
}

function hasDiacritic(s: string): boolean {
  return /[À-ỹĐđ]/.test(s);
}

function wordCount(s: string): number {
  const plain = s.replace(/\$\{[^}]*\}/g, ' ');
  return (plain.match(/[A-Za-zÀ-ỹ]+/g) ?? []).length;
}

interface Found {
  file: string;
  text: string;
  kind: 'attr' | 'label' | 'template' | 'jsx' | 'message' | 'apiError' | 'return';
}

// Quét một mẫu nội suy bắt đầu tại dấu huyền ngược: gom mọi
// phần tĩnh, kể cả mẫu lồng trong nội suy và chuỗi dự phòng
// có dấu/có khoảng trắng trong nội suy (ví dụ 'đang chọn').
// Chuỗi kỹ thuật một từ trong nội suy ('error') không gom.
function scanTemplate(code: string, start: number): { text: string; end: number } {
  const parts: string[] = [];
  let i = start + 1;
  let buf = '';
  while (i < code.length) {
    const ch = code[i];
    if (ch === '\\') { buf += code[i + 1] ?? ''; i += 2; continue; }
    if (ch === '`') { i += 1; break; }
    if (ch === '$' && code[i + 1] === '{') {
      parts.push(buf); buf = '';
      i += 2;
      let depth = 1;
      while (i < code.length && depth > 0) {
        const c = code[i];
        if (c === '{') { depth += 1; i += 1; continue; }
        if (c === '}') { depth -= 1; i += 1; continue; }
        if (c === '`') {
          const inner = scanTemplate(code, i);
          parts.push(inner.text);
          i = inner.end;
          continue;
        }
        if (c === "'" || c === '"') {
          let j = i + 1;
          let lit = '';
          while (j < code.length && code[j] !== c) {
            if (code[j] === '\\') { lit += code[j + 1] ?? ''; j += 2; }
            else { lit += code[j]; j += 1; }
          }
          if (hasDiacritic(lit) || /\s/.test(lit.trim())) parts.push(lit);
          i = j + 1;
          continue;
        }
        i += 1;
      }
      continue;
    }
    buf += ch;
    i += 1;
  }
  parts.push(buf);
  return { text: parts.join(' '), end: i };
}

const LABEL_KEYS =
  'label|title|placeholder|aria-label|alt|eyebrow|caption|header|' +
  'keywordPlaceholder|selectLabel|intro|description|heading|' +
  'subtitle|emptyText|emptyTitle|emptyDescription|confirmText|' +
  'hint|helperText|submitLabel|cancelLabel|searchLabel|retryLabel|' +
  'closeLabel|message|notice';

function collectFromCode(rawCode: string, rel: string): Found[] {
  const code = stripComments(rawCode);
  const found: Found[] = [];
  const push = (text: string, kind: Found['kind']) => {
    const t = text.replace(/\s+/g, ' ').trim();
    if (t && /[A-Za-zÀ-ỹ]/.test(t)) found.push({ file: rel, text: t, kind });
  };
  for (const m of code.matchAll(/\b(?:aria-label|title|placeholder|alt)="([^"]+)"/g)) {
    push(m[1], 'attr');
  }
  const labelRe = new RegExp(`\\b(?:${LABEL_KEYS})\\s*[:=]\\s*'([^']+)'`, 'g');
  for (const m of code.matchAll(labelRe)) push(m[1], 'label');
  const labelDqRe = new RegExp(`\\b(?:${LABEL_KEYS})\\s*[:=]\\s*"([^"]+)"`, 'g');
  for (const m of code.matchAll(labelDqRe)) push(m[1], 'label');
  const tplRe = new RegExp(`\\b(?:${LABEL_KEYS})\\s*[:=]\\s*\\{?\\s*\``, 'g');
  for (const m of code.matchAll(tplRe)) {
    const start = (m.index ?? 0) + m[0].length - 1;
    push(scanTemplate(code, start).text, 'template');
  }
  for (const m of code.matchAll(/\berror\s*:\s*'([^']+)'/g)) {
    push(m[1], 'apiError');
  }
  // Chữ JSX chỉ trích trong .tsx; trong .ts mẫu >...< là mã
  // so sánh/generic, không phải văn bản hiển thị.
  if (rel.endsWith('.tsx')) {
    for (const m of code.matchAll(/>([^<>{}]+)</g)) {
      if (!/[;()=?:]/.test(m[1])) push(m[1], 'jsx');
    }
  }
  for (const m of code.matchAll(
    /(?:setError|setMessage|setNotice|throw new Error|new Error)\s*\(\s*'([^']+)'/g,
  )) push(m[1], 'message');
  for (const m of code.matchAll(/friendlyErrorMessage\([^,]+,\s*'([^']+)'\)/g)) {
    push(m[1], 'message');
  }
  for (const m of code.matchAll(/return\s+'([^']+)'/g)) push(m[1], 'return');
  return found;
}

function collectAllSrc(): { files: string[]; found: Found[] } {
  const files = walk(srcRoot).filter(
    (f) => f.endsWith('.ts') || f.endsWith('.tsx'),
  );
  const found = files.flatMap((p) =>
    collectFromCode(readFileSync(p, 'utf8'), relative(srcRoot, p)));
  return { files, found };
}

describe('vòng 58 S5 tiếng Việt có dấu + 0 CJK: toàn src app/components/lib/middleware', () => {
  it('quét đủ 165 tệp mã, trích đủ mọi loại chuỗi ở cả bốn vùng src', () => {
    const { files, found } = collectAllSrc();
    expect(files.length).toBe(165);
    const distinct = (kind: Found['kind']) =>
      new Set(found.filter((f) => f.kind === kind).map((f) => f.text)).size;
    expect(distinct('attr')).toBeGreaterThanOrEqual(110);
    expect(distinct('label')).toBeGreaterThanOrEqual(550);
    expect(distinct('template')).toBeGreaterThanOrEqual(30);
    expect(distinct('jsx')).toBeGreaterThanOrEqual(300);
    expect(distinct('message')).toBeGreaterThanOrEqual(55);
    expect(distinct('apiError')).toBeGreaterThanOrEqual(14);
    expect(distinct('return')).toBeGreaterThanOrEqual(40);
    expect(new Set(found.map((f) => f.file)).size).toBeGreaterThanOrEqual(105);
    for (const area of ['app', 'components', 'lib']) {
      const inArea = found.filter((f) => f.file.startsWith(`${area}/`));
      expect(new Set(inArea.map((f) => f.file)).size, area)
        .toBeGreaterThanOrEqual(15);
    }
    // Middleware: hai thông điệp error: đều có dấu đầy đủ.
    const mw = found.filter((f) => f.file === 'middleware.ts');
    expect(mw).toHaveLength(2);
    expect(mw.every((f) => f.kind === 'apiError' && hasDiacritic(f.text)))
      .toBe(true);
  });

  it('toàn src: 0 chuỗi hiển thị thiếu dấu hoặc từ mượn ngoài allowlist', () => {
    const { found } = collectAllSrc();
    const bad = found
      // return một từ là mã trạng thái/route nội bộ (tồn kho
      // ASCII khóa riêng); return dạng câu/nhãn vẫn kiểm đủ.
      .filter((f) => f.kind !== 'return' || f.text.includes(' '))
      .filter((f) => !(f.text in (ASCII_BY_KIND[f.kind] ?? {})))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('toàn src: thông điệp từ 2 từ, chữ hiển thị từ 3 từ đều có dấu', () => {
    const { found } = collectAllSrc();
    const bad = found.filter((f) => {
      if (f.text in NO_DIACRITIC_SENTENCES) return false;
      if (f.text in (ASCII_BY_KIND[f.kind] ?? {})) return false;
      const min = f.kind === 'message' || f.kind === 'apiError' ? 2 : 3;
      return wordCount(f.text) >= min && !hasDiacritic(f.text);
    });
    expect(bad).toEqual([]);
    const texts = new Set(found.map((f) => f.text));
    for (const [t, reason] of Object.entries(NO_DIACRITIC_SENTENCES)) {
      expect(texts.has(t), `stale: ${t}`).toBe(true);
      expect(reason.length).toBeGreaterThan(3);
    }
  });

  it('toàn src: tồn kho ASCII theo loại đúng allowlist, không stale', () => {
    const { found } = collectAllSrc();
    for (const [kind, allow] of Object.entries(ASCII_BY_KIND)) {
      const ascii = [...new Set(
        found.filter((f) => f.kind === kind).map((f) => f.text)
          .filter((t) => /^[ -~]+$/.test(t) && /[A-Za-z]/.test(t)),
      )].sort();
      expect(ascii, kind).toEqual(Object.keys(allow).sort());
      for (const reason of Object.values(allow)) {
        expect(reason.length).toBeGreaterThan(3);
      }
    }
  });

  it('metadata layout có dấu, không thiếu dấu/CJK', () => {
    const layout = readFileSync(join(srcRoot, 'app', 'layout.tsx'), 'utf8');
    expect(layout).toContain(
      "title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS'",
    );
    expect(layout).toContain('Cổng quản trị dữ liệu cơ sở');
    expect(CJK.test(layout)).toBe(false);
  });

  it('toàn src 169 tệp: 0 CJK, NFC, 0 ký tự ẩn (NUL phân cách khóa đã thành escape)', () => {
    const files = walk(srcRoot);
    expect(files.length).toBe(169);
    const byExt = (ext: string) => files.filter((f) => extname(f) === ext).length;
    expect(byExt('.ts')).toBe(95);
    expect(byExt('.tsx')).toBe(70);
    expect(byExt('.css')).toBe(1);
    expect(byExt('.svg')).toBe(1);
    const invisible: Array<{ file: string; count: number }> = [];
    for (const p of files) {
      if (!['.ts', '.tsx', '.css', '.svg'].includes(extname(p))) continue;
      const raw = readFileSync(p, 'utf8');
      const rel = relative(srcRoot, p);
      // 0 CJK nên không cần allowlist tên tổ chức demo trong
      // mã; tên đó đến từ dữ liệu và không nằm trong src.
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(CJK.test(rel), `CJK tên tệp: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
      const hits = raw.match(INVISIBLE);
      if (hits) invisible.push({ file: rel, count: hits.length });
    }
    // NUL literal vòng 57 ghi tồn kho nay đã là escape
    // trong lib/base-api.ts nên tồn kho ký tự ẩn về 0;
    // guard vòng 57 vì thế đỏ sẵn trên nền này (residual
    // cho parent, ngoài phạm vi S5 vòng 58).
    expect(invisible).toEqual([]);
    const baseApi = readFileSync(join(srcRoot, 'lib', 'base-api.ts'), 'utf8');
    expect(baseApi).toContain('${scopeKey}\\u0000${normalizedCode}');
  });

  it('không đặt dấu thanh kiểu cũ trong chuỗi hiển thị toàn src', () => {
    const oldTone = /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    const { found } = collectAllSrc();
    expect(found.filter((f) => oldTone.test(f.text))).toEqual([]);
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng/kỹ thuật/mã nội bộ', () => {
    expect(violationsIn('Khong tai duoc du lieu, vui long thu lai'))
      .toEqual(expect.arrayContaining(['khong', 'tai', 'duoc', 'du lieu', 'vui long']));
    expect(violationsIn('Giao dien man hinh, bam vao nut chon lai'))
      .toEqual(expect.arrayContaining(['dien', 'giao dien', 'man hinh', 'bam', 'chon']));
    expect(violationsIn('Please retry, refresh or export the data'))
      .toEqual(expect.arrayContaining(['please', 'retry', 'refresh', 'export', 'data']));
    expect(violationsIn('Không tải được dữ liệu, vui lòng thử lại')).toEqual([]);
    expect(violationsIn('Giao diện màn hình, bấm vào nút chọn lại')).toEqual([]);
    expect(violationsIn('Khu theo khoa, Khoa cha, Chung, Trang sau, Xem')).toEqual([]);
    expect(violationsIn('Xuất Excel nhân viên (BHYT) qua API')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web')).toEqual([]);
    expect(violationsIn('mã lỗi IDENTITY_SIG_INVALID')).toEqual([]);
    // error: của API/middleware và nhãn nháy kép được trích.
    const snippet =
      "return NextResponse.json({ error: 'Phien dang nhap khong hop le' });\n" +
      'const x = <input placeholder="Tim kiem nguoi dung" />;';
    const got = collectFromCode(snippet, 'snippet.tsx');
    expect(got.map((g) => g.kind)).toEqual(
      expect.arrayContaining(['apiError', 'attr']),
    );
    expect(got.flatMap((g) => violationsIn(g.text))).toEqual(
      expect.arrayContaining(['phien', 'dang nhap', 'khong', 'tim kiem', 'nguoi']),
    );
    // Chữ JSX không trích từ .ts (mã so sánh/generic).
    expect(collectFromCode('const y = a > b < c;', 'snippet.ts')
      .filter((g) => g.kind === 'jsx')).toEqual([]);
    expect(CJK.test('管理')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });
});

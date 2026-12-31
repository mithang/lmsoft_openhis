import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 57 slice S5 (web-base-web): rà soát tiếng Việt có dấu +
 * 0 CJK trong src, nền V2.2 6ce914557. Quy trình sáu bước
 * (chi tiết docs/round57-s5-workflow.md):
 * Planning (quét toàn src 169 tệp: 95 .ts + 70 .tsx + globals.css
 * + icon.svg + favicon.ico + apple-icon.png cho CJK/ký tự ẩn/
 * NFC; trích riêng bề mặt các vòng 47-51 chưa khóa riêng và
 * vừa đổi ở vòng 52-56: 18 tệp src/components qua thuộc tính
 * aria-label/title/placeholder/alt, khóa nhãn, mẫu nội suy
 * nhãn kể cả mẫu lồng nhau và chuỗi dự phòng trong nội suy,
 * chữ JSX, setError/friendlyErrorMessage, return nhãn trạng
 * thái; content CSS và title/desc của icon.svg; đối chiếu âm
 * tiết/cụm thiếu dấu mở rộng tai/lieu/cap/nhat, từ mượn giao
 * diện mở rộng, dấu thanh kiểu cũ, tồn kho ASCII) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi hiển thị
 * thiếu dấu, 0 CJK, toàn src NFC; ASCII còn lại chỉ là
 * Email/Fax/WeChat/Khoa ở nhãn, Trang sau/VH/Xem ở chữ JSX,
 * 33 giá trị note trong Shell là mã gốc KHÔNG hiển thị (không
 * có chỗ nào đọc .note) nên không sửa bừa thành tiếng Việt;
 * hai lỗi guard cũ vòng 47/48 đỏ sẵn trên nền này KHÔNG phải
 * chuỗi hiển thị: regex hostname trong lib/csrf.ts chứa dấu
 * nháy làm bộ quét literal cũ trích nhầm mã thành câu, và một
 * ký tự NUL literal làm dấu phân cách khóa trong
 * lib/base-api.ts — cả hai ngoài phạm vi S5, ghi tồn kho ký
 * tự ẩn đúng 1 NUL đó để ký tự ẩn mới ở bất cứ đâu cũng đỏ,
 * parent/S4 sửa bằng escape khi chạm tệp; không sửa chuỗi
 * hiển thị nào ở vòng này) ->
 * Development (chỉ thêm tệp kiểm tra này và tài liệu của mình;
 * không đổi mã định danh, khóa, route, chuỗi hiển thị,
 * Shell.tsx, globals.css, src/lib hay tệp của S1-S4/S6) ->
 * Testing (targeted vitest tệp này + guard vòng 49-51, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm hiển thị, tồn kho ASCII/note/CSS/
 * ký tự ẩn không stale, diff chỉ tệp kiểm tra + tài liệu,
 * symlink node_modules không đưa vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');
const componentsRoot = join(srcRoot, 'components');

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chuỗi hiển thị là thiếu dấu. Vòng
// 57 bổ sung tai/lieu/cap/nhat (tải/liệu/cập/nhật) so với vòng
// 51. Âm tiết hợp lệ không dấu phổ biến (khoa, trang, xem,
// chung, thanh, quan, danh, theo, trong, khi, hay, chi, cung,
// bao, vui, quay, sau, khu, dung...) không nằm ở đây, chỉ bắt
// qua cụm rõ nghĩa bên dưới để tránh báo nhầm.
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
    'tai cap nhat'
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
];

// Từ mượn tiếng Anh trong giao diện; vòng 57 bổ sung nhóm
// retry/refresh/export/import/print/download/upload/confirm/
// filter/close/view/details/total/results so với vòng 51. Tên
// riêng/thuật ngữ chuẩn (Viet HIS, Base Web, BHYT, API, HTTP,
// Excel, SSO) ở TECH_TOKENS, loại khỏi câu trước khi đối chiếu.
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
];

// Tồn kho ASCII đúng hiện trạng theo loại trích xuất, kèm lý
// do; mục không còn xuất hiện là stale, mục mới ngoài danh
// sách là vi phạm cần rà soát.
const ASCII_BY_KIND: Record<string, Record<string, string>> = {
  attr: {},
  label: {
    Email: 'thuật ngữ chuẩn của trường cơ sở',
    Fax: 'thuật ngữ chuẩn của trường cơ sở',
    Khoa: 'âm tiết hợp lệ không dấu',
    WeChat: 'tên riêng trường gốc của cơ sở',
  },
  template: {},
  jsx: {
    'Trang sau': 'âm tiết hợp lệ không dấu',
    VH: 'huy hiệu thương hiệu, aria-hidden',
    Xem: 'âm tiết hợp lệ không dấu',
  },
  message: {},
  return: {},
};

// 33 giá trị note trong Shell.tsx: mã controller/action gốc
// để đối chiếu, KHÔNG hiển thị (không nơi nào đọc .note).
// Khóa đúng tồn kho; nếu sau này note được hiển thị, guard này
// phải được rà lại thay vì lặng lẽ hiện mã tiếng Anh.
const SHELL_NOTES = [
  'Application', 'Application/Organizes', 'BaseData/GetChargeItemPage',
  'BaseData/GetMedicineList', 'CorrelationUsage', 'Duty',
  'GetItemDetailsList', 'GetSysFailedCodeMessageMapList',
  'GetSysForCashPayList', 'GetsysDepartList', 'GetsysMajorClassList',
  'GetsysPatiAreaList', 'GetsysPatientNatureList', 'GetsysStaffDutyList',
  'Home/About', 'Home/Default', 'ItemsData → Sys_Items', 'Organize',
  'Organize/Applications', 'Organize/Details',
  'RehabChargeClassification', 'RehabChargeItem', 'SysDiagnosis',
  'SysGlobalConfig', 'SysMedicineClassification',
  'SysMedicineFormulation', 'SysMedicineStorageIOMode',
  'SysMedicineUnit', 'SysMedicineUsage', 'SysNation',
  'SysNationality', 'SysTCMSyndrome', 'SysUser',
];

// Câu dài không dấu duy nhất được phép: dòng thương hiệu gồm
// hai tên riêng, không phải câu tiếng Việt.
const NO_DIACRITIC_SENTENCES: Record<string, string> = {
  'Viet HIS — Base Web': 'dòng thương hiệu, hai tên riêng',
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
  kind: 'attr' | 'label' | 'template' | 'jsx' | 'message' | 'return';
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
  const tplRe = new RegExp(`\\b(?:${LABEL_KEYS})\\s*[:=]\\s*\\{?\\s*\``, 'g');
  for (const m of code.matchAll(tplRe)) {
    const start = (m.index ?? 0) + m[0].length - 1;
    push(scanTemplate(code, start).text, 'template');
  }
  for (const m of code.matchAll(/>([^<>{}]+)</g)) {
    if (!/[;()=?:]/.test(m[1])) push(m[1], 'jsx');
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

function collectComponents(): { files: string[]; found: Found[] } {
  const files = walk(componentsRoot).filter((f) => f.endsWith('.tsx'));
  const found = files.flatMap((p) =>
    collectFromCode(readFileSync(p, 'utf8'), relative(srcRoot, p)));
  return { files, found };
}

describe('vòng 57 S5 tiếng Việt có dấu + 0 CJK: components, CSS content, icon.svg, toàn src', () => {
  it('quét đủ 18 component và trích đủ thuộc tính/nhãn/mẫu/JSX/thông điệp', () => {
    const { files, found } = collectComponents();
    expect(files.length).toBe(18);
    const distinct = (kind: Found['kind']) =>
      new Set(found.filter((f) => f.kind === kind).map((f) => f.text)).size;
    expect(distinct('attr')).toBeGreaterThanOrEqual(50);
    expect(distinct('label')).toBeGreaterThanOrEqual(95);
    expect(distinct('template')).toBeGreaterThanOrEqual(30);
    expect(distinct('jsx')).toBeGreaterThanOrEqual(120);
    expect(distinct('message')).toBeGreaterThanOrEqual(25);
    expect(distinct('return')).toBeGreaterThanOrEqual(5);
    expect(new Set(found.map((f) => f.file)).size).toBeGreaterThanOrEqual(16);
  });

  it('components: 0 chuỗi hiển thị thiếu dấu hoặc từ mượn ngoài allowlist', () => {
    const { found } = collectComponents();
    const bad = found
      .filter((f) => !(f.text in (ASCII_BY_KIND[f.kind] ?? {})))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('components: thông điệp từ 2 từ, chữ hiển thị từ 3 từ đều có dấu', () => {
    const { found } = collectComponents();
    const bad = found.filter((f) => {
      if (f.text in NO_DIACRITIC_SENTENCES) return false;
      if (f.text in (ASCII_BY_KIND[f.kind] ?? {})) return false;
      const min = f.kind === 'message' ? 2 : 3;
      return wordCount(f.text) >= min && !hasDiacritic(f.text);
    });
    expect(bad).toEqual([]);
    const texts = new Set(found.map((f) => f.text));
    for (const [t, reason] of Object.entries(NO_DIACRITIC_SENTENCES)) {
      expect(texts.has(t), `stale: ${t}`).toBe(true);
      expect(reason.length).toBeGreaterThan(3);
    }
  });

  it('components: tồn kho ASCII theo loại đúng allowlist, không stale', () => {
    const { found } = collectComponents();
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

  it('Shell: 33 note là mã gốc không hiển thị, nhãn menu đều có dấu hoặc Khoa', () => {
    const shell = readFileSync(join(componentsRoot, 'Shell.tsx'), 'utf8');
    const notes = [...shell.matchAll(/\bnote:\s*'([^']+)'/g)].map((m) => m[1]);
    expect([...notes].sort()).toEqual([...SHELL_NOTES].sort());
    // Không nơi nào đọc .note để hiển thị; nếu sau này hiển
    // thị, phải Việt hoá hoặc rà lại guard này.
    expect(/\.note\b/.test(shell)).toBe(false);
    const labels = [...shell.matchAll(/\blabel:\s*'([^']+)'/g)].map((m) => m[1]);
    expect(labels.length).toBeGreaterThanOrEqual(33);
    expect(labels.filter((t) => t !== 'Khoa' && !hasDiacritic(t))).toEqual([]);
    expect(labels.flatMap((t) => violationsIn(t))).toEqual([]);
  });

  it('globals.css: content chỉ rỗng/none, không attr()/url(), 0 CJK/ẩn, NFC', () => {
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    const contents = [...css.matchAll(/(?<!-)content\s*:\s*([^;]+);/g)]
      .map((m) => m[1].trim());
    expect(contents.sort()).toEqual([
      "''", "''", "''", "''", "''", "''",
      'none', 'none', 'none', 'none',
    ]);
    expect(CJK.test(css)).toBe(false);
    expect(css.match(INVISIBLE)).toBeNull();
    expect(css.normalize('NFC')).toBe(css);
  });

  it('icon.svg: title/desc có dấu, 0 thiếu dấu/CJK/ẩn, NFC', () => {
    const svg = readFileSync(join(srcRoot, 'app', 'icon.svg'), 'utf8');
    const title = svg.match(/<title[^>]*>([^<]+)<\/title>/)?.[1] ?? '';
    const desc = svg.match(/<desc[^>]*>([^<]+)<\/desc>/)?.[1] ?? '';
    expect(title).toBe('Biểu tượng Viet HIS — Base Web');
    expect(desc).toContain('Dấu thập y tế màu trắng trên nền xanh biển đậm');
    expect(hasDiacritic(title)).toBe(true);
    expect(hasDiacritic(desc)).toBe(true);
    expect(violationsIn(title)).toEqual([]);
    expect(violationsIn(desc)).toEqual([]);
    expect(CJK.test(svg)).toBe(false);
    expect(svg.match(INVISIBLE)).toBeNull();
    expect(svg.normalize('NFC')).toBe(svg);
  });

  it('toàn src 169 tệp: 0 CJK, NFC; ký tự ẩn chỉ đúng 1 NUL phân cách khóa ở lib/base-api.ts', () => {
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
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
      const hits = raw.match(INVISIBLE);
      if (hits) invisible.push({ file: rel, count: hits.length });
    }
    // NUL literal trong `${scopeKey}<NUL>${normalizedCode}` là
    // dấu phân cách khóa nội bộ, không hiển thị; ghi tồn kho
    // để ký tự ẩn mới ở bất cứ đâu cũng bị bắt. Parent/S4 nên
    // đổi thành escape khi chạm tệp (ngoài phạm vi S5).
    expect(invisible).toEqual([{ file: join('lib', 'base-api.ts'), count: 1 }]);
    const baseApi = readFileSync(join(srcRoot, 'lib', 'base-api.ts'), 'utf8');
    expect(baseApi.includes('${scopeKey}\u0000${normalizedCode}')).toBe(true);
  });

  it('không đặt dấu thanh kiểu cũ trong chuỗi hiển thị components', () => {
    const oldTone = /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    const { found } = collectComponents();
    expect(found.filter((f) => oldTone.test(f.text))).toEqual([]);
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng/kỹ thuật/regex', () => {
    expect(violationsIn('Khong tai duoc du lieu, vui long thu lai'))
      .toEqual(expect.arrayContaining(['khong', 'tai', 'duoc', 'du lieu', 'vui long']));
    expect(violationsIn('Cap nhat danh sach nguoi dung'))
      .toEqual(expect.arrayContaining(['cap', 'nhat', 'danh sach', 'nguoi']));
    expect(violationsIn('Please retry, refresh or export the data'))
      .toEqual(expect.arrayContaining(['please', 'retry', 'refresh', 'export', 'data']));
    expect(violationsIn('Không tải được dữ liệu, vui lòng thử lại')).toEqual([]);
    expect(violationsIn('Cập nhật danh sách người dùng')).toEqual([]);
    expect(violationsIn('Xuất Excel nhân viên (BHYT) qua API')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web')).toEqual([]);
    // Regex hostname chứa dấu nháy (lib/csrf.ts) không phải
    // chuỗi hiển thị: bộ trích xuất theo ngữ cảnh không trích
    // nó thành nhãn/thông điệp như bộ quét literal vòng 47/48.
    const snippet = "if (/[[\\]#?;,=<>\"^`{|}%!$&'()*+~]/.test(host)) return null;";
    expect(collectFromCode(snippet, 'snippet.ts')).toEqual([]);
    // Mẫu lồng nhau + chuỗi dự phòng có dấu được gom đúng.
    const tpl = "const x = <button aria-label={`Tải lại ${name ? ` cho ${name}` : 'đang chọn'}`} />;";
    const got = collectFromCode(tpl, 'snippet.tsx');
    expect(got).toHaveLength(1);
    expect(got[0].kind).toBe('template');
    expect(got[0].text).toContain('Tải lại');
    expect(got[0].text).toContain('đang chọn');
    expect(violationsIn(got[0].text)).toEqual([]);
    expect(CJK.test('管理')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });
});

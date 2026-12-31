import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 49 slice S5 (web-base-web): rà soát tiếng Việt có dấu +
 * 0 CJK, phạm vi DUY NHẤT chuỗi hiển thị trong src/app, nền
 * V2.2 f8700bbc8. Quy trình sáu bước:
 * Planning (quét 92 tệp src/app: 52 .tsx + 36 .ts + globals.css
 * + icon.svg + favicon.ico + apple-icon.png, gồm 38 page.tsx và
 * 35 route.ts; trích khoảng 857 dạng chuỗi hiển thị phân biệt /
 * 1.556 lượt từ literal, mẫu nội suy, chữ JSX và thuộc tính
 * nhãn, ngoài chú thích; đối chiếu CJK rộng, ký tự ẩn/điều
 * khiển hai chiều, U+FFFD, chuẩn NFC, đặt dấu thanh kiểu cũ,
 * thực thể HTML, mã thoát unicode, content CSS) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi thiếu dấu,
 * 0 CJK, 0 ký tự ẩn, toàn bộ tệp chữ đã NFC; các dạng ASCII còn
 * lại chỉ là tên riêng Viet HIS/Base Web, âm tiết hợp lệ không
 * dấu như Khoa/Trang sau/Khu theo khoa/Chung, viết tắt BHYT/VH,
 * mã kỹ thuật IDENTITY_SIG_INVALID hiện trong thẻ code, chỉ thị
 * 'use client', đường vẽ SVG và khóa truy vấn — không sửa chuỗi
 * hiển thị nào, sửa bừa tên riêng/mã kỹ thuật sẽ sai nhận diện
 * và phạm vi; 'hoá' duy nhất nằm trong chú thích gioi-thieu,
 * không hiển thị, 'Quý An' là chính tả đúng; thay vào đó khóa
 * guard riêng cho src/app bổ sung guard toàn src vòng 47/48:
 * cụm hành chính/y tế dễ thiếu dấu, từ mượn giao diện, nhãn một
 * từ qua thuộc tính nhãn, metadata/manifest/icon.svg và tồn kho
 * ASCII đúng hiện trạng có lý do, không stale) ->
 * Development (chỉ thêm tệp kiểm tra này; không đổi mã định
 * danh, khóa, route, chuỗi hiển thị hay tài liệu của S6) ->
 * Testing (targeted vitest tệp này + guard vòng 48, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, allowlist không stale, diff chỉ
 * một tệp kiểm tra, symlink node_modules không đưa vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const appRoot = join(process.cwd(), 'src', 'app');

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chuỗi hiển thị là thiếu dấu. Âm
// tiết hợp lệ không dấu phổ biến (khoa, trang, chung, xem,
// thanh, quan, danh, theo, trong, khi, hay, chi, cung, bao,
// vui, quay, sau, khu...) không nằm ở đây, chỉ bắt qua cụm rõ
// nghĩa bên dưới để tránh báo nhầm.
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
    'dai rong hep thua chinh phu khau kiem sua huy gui that bai loi'
  ).split(' '),
);

// Cụm rõ nghĩa khi thiếu dấu, bắt cả âm tiết hợp lệ đứng riêng.
const PHRASES = [
  'dang nhap', 'mat khau', 'tim kiem', 'du lieu', 'co so',
  'danh muc', 'quan tri', 'nguoi dung', 'ung dung', 'tu dien',
  'gioi thieu', 'phuc hoi', 'trang chu', 'quay lai', 'vui long',
  'khong tim thay', 'bao hiem y te', 'kham benh', 'chua benh',
  'dieu tri', 'benh nhan', 'bac si', 'y ta', 'thu phi',
  'thanh toan', 'hoa don', 'chung tu', 'so sach', 'bao cao',
  'thong ke', 'cau hinh', 'he thong', 'phan quyen', 'vai tro',
  'phien dang nhap', 'dang xuat', 'doi mat khau', 'quen mat khau',
  'luu thay doi', 'xoa du lieu', 'them moi', 'chinh sua',
  'cap nhat', 'tai lai', 'dang tai', 'thanh cong', 'that bai',
];

// Từ mượn tiếng Anh trong giao diện; tên riêng/thuật ngữ chuẩn
// (Viet HIS, Base Web, Email, Fax, BHYT) ở allowlist.
const ENGLISH = new Set(
  (
    'login logout search save delete edit create update cancel submit ' +
    'loading error success warning please select required invalid ' +
    'password username home back next previous users roles session ' +
    'sessions settings profile account dashboard welcome hello'
  ).split(' '),
);

// Chuỗi ASCII hiển thị hợp lệ đúng hiện trạng, kèm lý do; mục
// nào không còn xuất hiện trong src/app là stale và phải xóa.
const ASCII_ALLOW: Record<string, string> = {
  'use client': 'chỉ thị khung Next.js, không hiển thị',
  'Base Web': 'tên riêng cổng',
  'Viet HIS': 'tên riêng hệ thống',
  'Khoa cha': 'âm tiết hợp lệ không dấu',
  'Khoa BHYT': 'khoa + viết tắt bảo hiểm y tế',
  'Trang sau': 'âm tiết hợp lệ không dấu',
  'Khu theo khoa': 'âm tiết hợp lệ không dấu',
  Trang: 'âm tiết hợp lệ không dấu',
  Khoa: 'âm tiết hợp lệ không dấu',
  Chung: 'âm tiết hợp lệ không dấu',
  VH: 'chữ tắt trang trí, aria-hidden',
  i: 'ký tự trang trí, aria-hidden',
  IDENTITY_SIG_INVALID: 'mã kỹ thuật hiện trong thẻ code',
  Email: 'thuật ngữ chuẩn',
  Fax: 'thuật ngữ chuẩn',
  Xem: 'âm tiết hợp lệ không dấu',
  'ICD-10': 'mã phân loại bệnh quốc tế',
};

const CJK =
  /[\u1100-\u11FF\u2E80-\u31EF\u31F0-\u31FF\u3200-\u32FF\u3300-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]|\u{20000}-\u{2FA1F}/u;
const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\uFFFD]/;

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

function isDisplayLike(s: string): boolean {
  const t = s.trim();
  if (!t.includes(' ') || !/[A-Za-zÀ-ỹ]/.test(t)) return false;
  if (/[;{}]|=>|\$\{|=/.test(t)) return false;
  if (/https?:\/\/|www\.|@/.test(t)) return false;
  if (t.includes('(') && t.includes(',')) return false;
  const toks = t.split(/\s+/);
  const classy = toks.filter((x) => /[-#[\]:]/.test(x)).length;
  return classy / toks.length < 0.3;
}

function violationsIn(raw: string): string[] {
  const s = raw.replaceAll('Viet HIS', ' ').replaceAll('Base Web', ' ');
  const lower = ` ${s.toLowerCase()} `;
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

interface Found {
  file: string;
  text: string;
  kind: 'literal' | 'jsx' | 'label';
}

function collect(): { files: string[]; found: Found[] } {
  const files = walk(appRoot);
  const found: Found[] = [];
  for (const p of files) {
    if (!['.ts', '.tsx'].includes(extname(p))) continue;
    const code = stripComments(readFileSync(p, 'utf8'));
    const rel = relative(appRoot, p);
    for (const m of code.matchAll(
      /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g,
    )) {
      const s = m[0].slice(1, -1).replace(/\$\{[^}]*\}/g, ' ');
      if (isDisplayLike(s)) found.push({ file: rel, text: s.trim(), kind: 'literal' });
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(/>([^<>{}]+)</g)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s && /[A-Za-zÀ-ỹ]/.test(s) && !/[;()=?:]/.test(s)) {
          found.push({ file: rel, text: s, kind: 'jsx' });
        }
      }
    }
    // Nhãn qua thuộc tính/khóa nhãn, kể cả nhãn một từ; giá trị
    // dạng mã định danh (camelCase, gạch dưới, mã trường) bỏ qua.
    for (const m of code.matchAll(
      /\b(?:label|title|placeholder|aria-label|alt|eyebrow|caption|keywordPlaceholder|selectLabel)\s*[:=]\s*['"]([^'"]+)['"]/g,
    )) {
      const s = m[1].trim();
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(s) && /[a-z][A-Z]|_/.test(s)) continue;
      if (/^[a-z][a-z0-9]*$/.test(s) && s.length <= 8 && !STRONG.has(s.toLowerCase())) continue;
      found.push({ file: rel, text: s, kind: 'label' });
    }
  }
  return { files, found };
}

describe('vòng 49 S5 tiếng Việt có dấu + 0 CJK trong src/app', () => {
  it('quét đủ src/app gồm page, route API, layout, manifest, css, icon', () => {
    const { files, found } = collect();
    expect(files.length).toBeGreaterThanOrEqual(92);
    expect(files.filter((f) => f.endsWith('page.tsx')).length).toBeGreaterThanOrEqual(38);
    expect(files.filter((f) => f.endsWith('route.ts')).length).toBeGreaterThanOrEqual(35);
    for (const name of ['layout.tsx', 'manifest.ts', 'globals.css', 'icon.svg',
      'error.tsx', 'not-found.tsx', 'favicon.ico', 'apple-icon.png']) {
      expect(existsSync(join(appRoot, name)), name).toBe(true);
    }
    expect(new Set(found.map((f) => f.text)).size).toBeGreaterThanOrEqual(700);
    expect(found.length).toBeGreaterThanOrEqual(1300);
  });

  it('0 chuỗi hiển thị thiếu dấu hoặc từ mượn ngoài allowlist', () => {
    const { found } = collect();
    const bad = found
      .filter((f) => !(f.text in ASCII_ALLOW))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('chuỗi ASCII hiển thị đúng allowlist có lý do, không stale', () => {
    const { found } = collect();
    const ascii = [...new Set(
      found.map((f) => f.text).filter((t) => /^[\x00-\x7F]+$/.test(t)),
    )].sort();
    // Đường vẽ SVG, khóa truy vấn và chỉ thị khung không phải
    // chữ hiển thị; phần còn lại phải nằm trong allowlist.
    const displayAscii = ascii.filter(
      (t) => !/^[MmLlHhVvCcSsQqTtAaZz0-9 .\-]+$/.test(t) && !t.includes('_LoginFlag'),
    );
    expect(displayAscii.filter((t) => !(t in ASCII_ALLOW))).toEqual([]);
    for (const [text, reason] of Object.entries(ASCII_ALLOW)) {
      expect(reason.length, text).toBeGreaterThan(3);
      expect(ascii, `allowlist stale: ${text}`).toContain(text);
    }
  });

  it('0 CJK rộng, 0 ký tự ẩn/U+FFFD, tệp chữ chuẩn NFC trong src/app', () => {
    for (const p of walk(appRoot)) {
      if (!['.ts', '.tsx', '.css', '.svg'].includes(extname(p))) continue;
      const raw = readFileSync(p, 'utf8');
      const rel = relative(appRoot, p);
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(HIDDEN.test(raw), `ký tự ẩn: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
      expect(/&[A-Za-z][A-Za-z0-9]+;|&#\d+;|&#x[0-9a-fA-F]+;/.test(raw),
        `thực thể HTML: ${rel}`).toBe(false);
      expect(/\\u[0-9a-fA-F]{4}/.test(stripComments(raw)),
        `mã thoát unicode: ${rel}`).toBe(false);
    }
  });

  it('không đặt dấu thanh kiểu cũ trong chữ hiển thị', () => {
    const { found } = collect();
    const oldTone = /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    expect(found.filter((f) => oldTone.test(f.text))).toEqual([]);
    expect(violationsIn('chuẩn hoá dữ liệu')).toEqual([]);
  });

  it('metadata/manifest/icon: chữ hiển thị có dấu, lang vi-VN', () => {
    const layout = readFileSync(join(appRoot, 'layout.tsx'), 'utf8');
    const manifest = readFileSync(join(appRoot, 'manifest.ts'), 'utf8');
    const icon = readFileSync(join(appRoot, 'icon.svg'), 'utf8');
    expect(layout).toContain("locale: 'vi_VN'");
    expect(manifest).toContain("lang: 'vi-VN'");
    for (const text of [
      'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
      'Biểu tượng Viet HIS — Base Web',
    ]) {
      expect(layout.includes(text) || manifest.includes(text), text).toBe(true);
      expect(violationsIn(text), text).toEqual([]);
    }
    expect(icon).toContain('<title id="title">Biểu tượng Viet HIS — Base Web</title>');
    expect(CJK.test(icon)).toBe(false);
  });

  it('content CSS không chèn chữ hiển thị lách guard', () => {
    const css = readFileSync(join(appRoot, 'globals.css'), 'utf8');
    const contents = [...css.matchAll(/content\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(contents.length).toBeGreaterThan(0);
    for (const c of contents) {
      expect(['center', "''", 'none'].includes(c) || !/[A-Za-zÀ-ỹ]{2,}/.test(c), c).toBe(true);
      expect(/attr\(|url\(/.test(c), c).toBe(false);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn('Dang nhap khong thanh cong, vui long thu lai'))
      .toEqual(expect.arrayContaining(['dang', 'khong', 'vui long']));
    expect(violationsIn('Please login to search users'))
      .toEqual(expect.arrayContaining(['please', 'login', 'search', 'users']));
    expect(violationsIn('Đăng nhập không thành công, vui lòng thử lại')).toEqual([]);
    expect(violationsIn('Viet HIS — Quản trị dữ liệu cơ sở')).toEqual([]);
    expect(violationsIn('Khoa BHYT')).toEqual([]);
    expect(isDisplayLike('mt-4 flex flex-wrap gap-2')).toBe(false);
    expect(isDisplayLike('/quan-tri/nguoi-dung')).toBe(false);
    expect(isDisplayLike('Quản trị người dùng')).toBe(true);
    expect(CJK.test('管理')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });
});

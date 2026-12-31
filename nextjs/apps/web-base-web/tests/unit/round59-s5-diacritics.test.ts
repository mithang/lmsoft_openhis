import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 59 slice S5 (web-base-web): tiếng Việt có dấu/CJK/mojibake
 * hiển thị, nền V2.2 6babe02c2. Quy trình sáu bước:
 * Planning (guard vòng 58 đã phủ nhãn/JSX/error:/return toàn src;
 * vòng 59 audit các kênh hiển thị CHƯA được trích: khóa phụ
 * searchPlaceholder/emptyHint/confirmLabel/Heading/unlock/group/
 * body, note hiển thị tách khỏi note nội bộ của menu Shell,
 * mảng steps của PremiumGuideStrip, giá trị valueLabels, thông
 * điệp mẫu nội suy setError/setNotice/throw và hộp thoại gốc
 * window.confirm/prompt, đối số thông điệp orMessage/
 * catalogError/BaseApiError/TypeError, tên metadata/manifest
 * name/short_name/applicationName/siteName; thêm quét mojibake
 * mã hóa đôi + ký tự thay thế trên tệp văn bản, tồn kho escape
 * unicode, chữ giả phần tử CSS content:, title/desc của icon
 * SVG, tồn kho locale hiển thị, vệ sinh typography chuỗi hiển
 * thị) ->
 * Review (senior tự approve: audit thật 0 chuỗi thiếu dấu ở mọi
 * kênh trên, 0 mojibake, CSS content chỉ ''/none nên không có
 * chữ hiển thị qua giả phần tử, locale hiển thị vi-VN/vi_VN/vi
 * trừ en-US có lý do kỹ thuật ghi tồn kho; note một token của
 * Shell là ánh xạ route gốc nội bộ không render — kiểm chứng
 * Shell không đọc .note — nên khóa tồn kho riêng thay vì coi là
 * văn bản hiển thị; không sửa chuỗi hiển thị nào ở vòng này) ->
 * Development (chỉ thêm tệp kiểm tra này; không đổi mã định
 * danh, khóa, route, chuỗi hiển thị hay tệp của S1-S4/S6) ->
 * Testing (targeted vitest tệp này + guard vòng 57/58, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, tồn kho không stale, diff chỉ tệp
 * kiểm tra này, symlink node_modules không đưa vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');

// Âm tiết mạnh: viết đúng gần như luôn mang dấu (rút gọn từ
// vòng 57/58, đủ cho các kênh phụ vòng 59).
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong chuyen tuyen ' +
    'quyen nguyen thong dong cong tinh dinh hinh tien hien bien dien ' +
    'lien tuan chuan hoan toan them tot mot sach mach cach khach lich ' +
    'dich truoc buoc nuoc thuoc tuoi muoi cuoi duoi chieu thieu dieu ' +
    'rieng xuong muon luon viec biet thiet dang viet benh nghiem xuat ' +
    'nhap chon luu xoa nhan phan muc thuc phuc luc dia nghia cua voi ' +
    'den tren ngoai giua neu chua cac nhung tram nghin trieu toi som ' +
    'cham dep lon nho thap dai rong hep chinh phu kiem sua huy gui ' +
    'that bai loi tai cap nhat bam phien khau kiem lieu hiem kham ' +
    'nhan toan tiet xuong'
  ).split(' '),
);

const TECH_TOKENS = [
  'Viet HIS', 'Base Web', 'BHYT', 'ICD-10', 'API', 'HTTP', 'JSON',
  'BaseAPI', 'Excel', 'SSO', 'Email', 'Fax', 'WeChat', 'SQL Server',
  'MySQL', 'Oracle', 'SQLite', 'Access', 'Apache License', 'Newtouch',
  'IDENTITY_SIG_INVALID',
];

// Mojibake mã hóa đôi UTF-8 đọc như Latin-1/Windows-1252 và ký
// tự thay thế; viết bằng escape để tệp kiểm tra không chứa sẵn
// mẫu hỏng. Chữ tiếng Việt đúng (à á â ã è é ê ì í ò ó ô õ ù ú ý
// ă đ ĩ ũ ơ ư ạ ả ấ ầ ẩ ẫ ậ...) không khớp các mẫu này.
const MOJIBAKE =
  /Ã[\u0080-\u00BF]|Ä[\u0080-\u00BF]|Æ[\u0080-\u00BF]|â€|á»|áº|Ã©|Ã¨|Ã­|Ã³|Ãº|Ã½|Ä‘|Æ°|â€™|â€œ|â€�|\uFFFD/;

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
  const plain = s.replace(/\$\{[^}]*\}/g, ' ');
  return (plain.match(/[A-Za-zÀ-ỹ]+/g) ?? []).length;
}

function violationsIn(raw: string): string[] {
  let plain = raw.replace(/\$\{[^}]*\}/g, ' ');
  plain = plain.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, ' ');
  for (const token of TECH_TOKENS) plain = plain.replaceAll(token, ' ');
  const words = plain.toLowerCase().match(/[a-z]+/g) ?? [];
  return [...new Set(words.filter((w) => STRONG.has(w)))];
}

interface Found {
  file: string;
  text: string;
  kind: string;
}

const EXTRA_KEYS =
  'searchPlaceholder|emptyHint|confirmLabel|Heading|unlock|group|body';

function collectFromCode(rawCode: string, rel: string): Found[] {
  const code = stripComments(rawCode);
  const found: Found[] = [];
  const push = (text: string, kind: string) => {
    if (text && /[A-Za-zÀ-ỹ]/.test(text)) {
      found.push({ file: rel, text, kind });
    }
  };
  // Khóa nhãn phụ chưa có trong LABEL_KEYS vòng 58, cả hai loại
  // nháy và dạng thuộc tính JSX (emptyHint=/note= trong .tsx).
  for (const m of code.matchAll(
    new RegExp(`\\b(?:${EXTRA_KEYS})\\s*[:=]\\s*'([^'\\n]+)'`, 'g'),
  )) push(m[1], 'extraLabel');
  for (const m of code.matchAll(
    new RegExp(`\\b(?:${EXTRA_KEYS})\\s*[:=]\\s*"([^"\\n]+)"`, 'g'),
  )) push(m[1], 'extraLabel');
  // note: có khoảng trắng là ghi chú hiển thị (config.note, hero,
  // KPI); note một token/đường dẫn là ánh xạ nội bộ (tồn kho riêng).
  for (const m of code.matchAll(/\bnote\s*[:=]\s*'([^'\n]+)'/g)) {
    push(m[1], m[1].includes(' ') ? 'noteDisplay' : 'noteInternal');
  }
  for (const m of code.matchAll(/\bnote\s*[:=]\s*"([^"\n]+)"/g)) {
    push(m[1], m[1].includes(' ') ? 'noteDisplay' : 'noteInternal');
  }
  // Mảng steps của PremiumGuideStrip: chuỗi hướng dẫn hiển thị.
  for (const m of code.matchAll(/steps=\{\[([\s\S]*?)\]\}/g)) {
    for (const s of m[1].matchAll(/'([^'\n]+)'/g)) push(s[1], 'steps');
  }
  // valueLabels: nhãn hiển thị theo mã giá trị gốc.
  for (const m of code.matchAll(/valueLabels\s*:\s*\{([^}]*)\}/g)) {
    for (const s of m[1].matchAll(/:\s*'([^'\n]+)'/g)) {
      push(s[1], 'valueLabel');
    }
  }
  // Thông điệp mẫu nội suy + hộp thoại gốc của trình duyệt.
  for (const m of code.matchAll(
    /(?:setError|setNotice|setMessage|throw new Error|new Error|window\.confirm|window\.prompt|window\.alert)\s*\(\s*`([^`]*)`/g,
  )) push(m[1].replace(/\s+/g, ' ').trim(), 'templateMessage');
  for (const m of code.matchAll(
    /(?:window\.confirm|window\.prompt|window\.alert)\s*\(\s*'([^'\n]+)'/g,
  )) push(m[1], 'dialog');
  // Đối số thông điệp dự phòng của helper lỗi (hiển thị cho
  // người dùng qua error:/setError ở tầng trên).
  for (const m of code.matchAll(
    /(?:orMessage|catalogError|friendlyErrorMessage)\([^,]+,\s*'([^'\n]+)'\)/g,
  )) push(m[1], 'fallbackMessage');
  for (const m of code.matchAll(
    /new (?:BaseApiError|TypeError)\(\s*'([^'\n]+)'/g,
  )) push(m[1], 'fallbackMessage');
  // Tên metadata/manifest chỉ trong layout/manifest (name: ở nơi
  // khác là tên trường dữ liệu, không phải văn bản hiển thị).
  if (rel === 'app/layout.tsx' || rel === 'app/manifest.ts') {
    for (const m of code.matchAll(
      /\b(?:name|short_name|applicationName|siteName)\s*:\s*'([^'\n]+)'/g,
    )) push(m[1], 'metadataName');
  }
  return found;
}

function collectAll(): Found[] {
  return walk(srcRoot)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
    .flatMap((p) =>
      collectFromCode(readFileSync(p, 'utf8'), relative(srcRoot, p)));
}

// Tồn kho ASCII đúng hiện trạng theo kênh vòng 59, kèm lý do;
// mục không còn xuất hiện là stale, mục mới là vi phạm cần rà.
const ASCII_ALLOW: Record<string, Record<string, string>> = {
  extraLabel: {
    Khoa: 'âm tiết hợp lệ không dấu (Heading cột khoa)',
    'Trang chủ': 'hai âm tiết hợp lệ không dấu (group menu)',
    'Tổ chức': 'có dấu — không ASCII, giữ để bắt stale nếu đổi',
  },
  noteDisplay: {
    'ItemsData → Sys_Items':
      'ánh xạ bảng gốc nội bộ trong menu Shell, không render',
  },
  steps: {},
  valueLabel: {
    Chung: 'âm tiết hợp lệ không dấu',
    'Loại A': 'âm tiết có dấu + ký hiệu loại gốc',
    'Loại B': 'âm tiết có dấu + ký hiệu loại gốc',
    'Loại C': 'âm tiết có dấu + ký hiệu loại gốc',
  },
  templateMessage: {
    'HTTP ${res.status}': 'mã trạng thái HTTP kỹ thuật, tầng trên dịch',
  },
  dialog: {},
  fallbackMessage: {},
  metadataName: {
    'Base Web': 'tên riêng cổng quản trị dữ liệu cơ sở',
    'Viet HIS — Base Web': 'dòng thương hiệu, hai tên riêng',
  },
};

describe('vòng 59 S5 tiếng Việt có dấu/mojibake: kênh hiển thị phụ', () => {
  it('trích đủ mọi kênh phụ vòng 59', () => {
    const found = collectAll();
    const distinct = (kind: string) =>
      new Set(found.filter((f) => f.kind === kind).map((f) => f.text)).size;
    expect(distinct('extraLabel')).toBeGreaterThanOrEqual(40);
    expect(distinct('noteDisplay')).toBeGreaterThanOrEqual(15);
    expect(distinct('steps')).toBeGreaterThanOrEqual(25);
    expect(distinct('valueLabel')).toBeGreaterThanOrEqual(20);
    expect(distinct('templateMessage')).toBeGreaterThanOrEqual(6);
    expect(distinct('dialog')).toBeGreaterThanOrEqual(1);
    expect(distinct('fallbackMessage')).toBeGreaterThanOrEqual(30);
    expect(distinct('metadataName')).toBeGreaterThanOrEqual(3);
    // Hộp thoại gốc duy nhất là xác nhận đổi mật khẩu, có dấu.
    const dialogs = found.filter((f) => f.kind === 'dialog');
    expect(dialogs.map((f) => f.text)).toEqual([
      'Đổi mật khẩu của tài khoản đang đăng nhập?',
    ]);
  });

  it('kênh phụ: 0 chuỗi thiếu dấu ngoài allowlist ASCII', () => {
    const found = collectAll().filter((f) => f.kind !== 'noteInternal');
    const bad = found
      .filter((f) => !(f.text in (ASCII_ALLOW[f.kind] ?? {})))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
    // Câu từ 3 từ (thông điệp từ 2 từ) phải có dấu tiếng Việt.
    const noDia = found.filter((f) => {
      if (f.text in (ASCII_ALLOW[f.kind] ?? {})) return false;
      const min =
        f.kind === 'templateMessage' || f.kind === 'fallbackMessage' ||
        f.kind === 'dialog' ? 2 : 3;
      return wordCount(f.text) >= min && !hasDiacritic(f.text);
    });
    expect(noDia).toEqual([]);
  });

  it('tồn kho ASCII kênh phụ đúng allowlist, không stale', () => {
    const found = collectAll();
    for (const [kind, allow] of Object.entries(ASCII_ALLOW)) {
      const ascii = [...new Set(
        found.filter((f) => f.kind === kind).map((f) => f.text)
          .filter((t) => /^[ -~]+$/.test(t) && /[A-Za-z]/.test(t)),
      )].sort();
      const expected = Object.keys(allow)
        .filter((t) => /^[ -~]+$/.test(t)).sort();
      expect(ascii, kind).toEqual(expected);
      for (const [text, reason] of Object.entries(allow)) {
        expect(reason.length, text).toBeGreaterThan(3);
        // Mục có dấu trong allowlist vẫn phải còn xuất hiện.
        if (!/^[ -~]+$/.test(text)) {
          expect(
            found.some((f) => f.kind === kind && f.text === text),
            `stale: ${kind}:${text}`,
          ).toBe(true);
        }
      }
    }
  });

  it('note nội bộ menu Shell: tồn kho ánh xạ route gốc, không render', () => {
    const found = collectAll().filter((f) => f.kind === 'noteInternal');
    const texts = [...new Set(found.map((f) => f.text))].sort();
    // Mọi note nội bộ đều nằm trong Shell và là tên controller/
    // action gốc một token hoặc đường dẫn controller/action.
    expect(found.every((f) => f.file === 'components/Shell.tsx')).toBe(true);
    for (const t of texts) {
      expect(t, t).toMatch(/^[A-Za-z]+(\/[A-Za-z]+)?$/);
    }
    expect(texts.length).toBeGreaterThanOrEqual(25);
    const shell = readFileSync(join(srcRoot, 'components', 'Shell.tsx'), 'utf8');
    // Shell không đọc .note khi render: ánh xạ nội bộ không hiển thị.
    expect(shell).not.toMatch(/\.note\b/);
  });

  it('toàn src tệp văn bản: 0 mojibake, 0 ký tự thay thế', () => {
    const textFiles = walk(srcRoot).filter((f) =>
      ['.ts', '.tsx', '.css', '.svg'].includes(extname(f)));
    expect(textFiles.length).toBeGreaterThanOrEqual(165);
    for (const p of textFiles) {
      const raw = readFileSync(p, 'utf8');
      expect(MOJIBAKE.test(raw), `mojibake: ${relative(srcRoot, p)}`)
        .toBe(false);
    }
    // Tự chứng minh bộ quét: mẫu hỏng dựng bằng escape bị bắt,
    // tiếng Việt đúng không bị bắt.
    const broken = 'Kh\u00F4ng t\u1EA3i \u0111\u01B0\u1EE3c'.normalize('NFD');
    const doubleEncoded = Buffer.from('Không tải được', 'utf8')
      .toString('latin1');
    expect(MOJIBAKE.test(doubleEncoded)).toBe(true);
    expect(MOJIBAKE.test('Không tải được dữ liệu cơ sở')).toBe(false);
    expect(MOJIBAKE.test(broken.normalize('NFC'))).toBe(false);
    expect(MOJIBAKE.test('giá trị \uFFFD hỏng')).toBe(true);
  });

  it('tồn kho escape unicode: chỉ dải dấu tổ hợp và NUL phân cách', () => {
    const escapes = new Set<string>();
    for (const p of walk(srcRoot)) {
      if (!p.endsWith('.ts') && !p.endsWith('.tsx')) continue;
      const raw = readFileSync(p, 'utf8');
      for (const m of raw.matchAll(/\\u([0-9a-fA-F]{4})/g)) {
        escapes.add(m[1].toLowerCase());
      }
    }
    // 0300/036f: dải dấu tổ hợp để tách dấu khi tìm kiếm không
    // dấu; 0000: phân cách khóa nội bộ. Không escape nào giấu
    // chữ hiển thị/CJK.
    expect([...escapes].sort()).toEqual(['0000', '0300', '036f']);
  });

  it('CSS content: không chữ hiển thị qua giả phần tử; SVG có dấu', () => {
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    const contents = [...css.matchAll(/(?<!-)content\s*:\s*([^;]+);/g)]
      .map((m) => m[1].trim());
    expect(contents.length).toBeGreaterThanOrEqual(8);
    for (const c of contents) {
      expect(['\'\'', '""', 'none'], c).toContain(c);
    }
    const svg = readFileSync(join(srcRoot, 'app', 'icon.svg'), 'utf8');
    const title = svg.match(/<title[^>]*>([^<]+)<\/title>/)?.[1] ?? '';
    const desc = svg.match(/<desc[^>]*>([^<]+)<\/desc>/)?.[1] ?? '';
    expect(title).toContain('Biểu tượng');
    expect(hasDiacritic(desc)).toBe(true);
    expect(violationsIn(`${title} ${desc}`)).toEqual([]);
    expect(MOJIBAKE.test(svg)).toBe(false);
  });

  it('locale hiển thị tiếng Việt; en-US chỉ ở chỗ kỹ thuật có lý do', () => {
    const layout = readFileSync(join(srcRoot, 'app', 'layout.tsx'), 'utf8');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain("locale: 'vi_VN'");
    const manifest = readFileSync(
      join(srcRoot, 'app', 'manifest.ts'), 'utf8');
    expect(manifest).toContain("lang: 'vi-VN'");
    // Mọi định dạng số/ngày hiển thị dùng vi-VN; en-US duy nhất
    // ở: ngăn nghìn/thập phân khớp jqGrid gốc (BaseCrudClient)
    // và timestamp envelope máy-máy theo Asia/Ho_Chi_Minh
    // (base-api/manage-api, không hiển thị cho người dùng).
    const enUsFiles: string[] = [];
    let viCount = 0;
    for (const p of walk(srcRoot)) {
      if (!p.endsWith('.ts') && !p.endsWith('.tsx')) continue;
      const code = stripComments(readFileSync(p, 'utf8'));
      for (const m of code.matchAll(
        /(?:toLocale\w+|Intl\.\w+)\(\s*'([^']+)'/g,
      )) {
        if (m[1] === 'vi-VN') viCount += 1;
        else if (m[1] === 'en-US') enUsFiles.push(relative(srcRoot, p));
        else throw new Error(`locale lạ ${m[1]} trong ${relative(srcRoot, p)}`);
      }
    }
    expect(viCount).toBeGreaterThanOrEqual(30);
    expect(enUsFiles.sort()).toEqual([
      'components/BaseCrudClient.tsx',
      'lib/base-api.ts',
      'lib/manage-api.ts',
    ]);
  });

  it('vệ sinh typography chuỗi kênh phụ: không thừa khoảng trắng/lặp từ', () => {
    const found = collectAll().filter((f) => f.kind !== 'noteInternal');
    const bad: string[] = [];
    for (const f of found) {
      const t = f.text;
      if (t !== t.trim()) bad.push(`trim:${f.file}:${t}`);
      if (/ {2,}/.test(t)) bad.push(`double-space:${f.file}:${t}`);
      if (/\s[.,;:!?](\s|$)/.test(t)) bad.push(`space-punct:${f.file}:${t}`);
      // Lặp từ liên tiếp theo token (regex \b là ASCII nên
      // khớp nhầm qua ranh giới âm tiết có dấu như "sách chức").
      // Chỉ trong cùng mệnh đề: "khung lỗi; lỗi còn..." và
      // liệt kê "(tên / mã / mã vần)" là lặp hợp lệ qua ranh giới.
      const dupInClause = t.split(/[.;:!?/]/).some((clause) => {
        const tokens = clause.toLowerCase().match(/[a-zà-ỹđ]+/g) ?? [];
        return tokens.some((w, i) => i > 0 && w === tokens[i - 1]);
      });
      if (dupInClause) bad.push(`dup-word:${f.file}:${t}`);
    }
    expect(bad).toEqual([]);
    // Tự chứng minh.
    expect(violationsIn('Tim kiem nguoi dung, vui long thu lai'))
      .toEqual(expect.arrayContaining(['kiem', 'nguoi']));
    expect(violationsIn('Tìm kiếm người dùng, vui lòng thử lại')).toEqual([]);
    const snippet =
      "const a = { searchPlaceholder: 'Tim kiem khoa', " +
      "emptyHint: 'Bang trong, xoa tu khoa' };\n" +
      "window.confirm('Xoa ban ghi nay?');";
    const got = collectFromCode(snippet, 'snippet.tsx');
    expect(got.map((g) => g.kind)).toEqual(
      expect.arrayContaining(['extraLabel', 'dialog']));
    expect(got.flatMap((g) => violationsIn(g.text))).toEqual(
      expect.arrayContaining(['kiem', 'xoa']));
  });
});

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3360 slice 6/6 vòng 3 web-base-web, base V2.2 6e081a91d.
 * Quét trang con (src/app/** /page.tsx, trừ home + login thuộc
 * slice 3/4): tiếng Việt hiển thị thiếu dấu, CJK hiển thị, màu
 * teal/cầu vồng sót ngoài phạm vi slice 3/4.
 *
 * Planning: quét toàn bộ string literal + JSX text của trang
 * con bằng bộ âm tiết trần đã chứng minh ở dot-3345 (âm tiết
 * hợp lệ không dấu khoa/cha/chung/xem/trang... không nằm trong
 * bộ cấm; token hoá theo \p{L}+ nên "giá/giới/giữ" không bị
 * chẻ thành "gi" — false-positive kiểu dot3027; slug route,
 * testid, mã action là identifier, được clean() loại trước khi
 * xét) + quét utility màu theo họ hue.
 * Review (senior tự approve): kết quả quét thật — thiếu dấu 0,
 * CJK hiển thị 0 (Email/Fax/WeChat/ICD-10/BHYT là tên trường/
 * thương hiệu/viết tắt chuẩn, giữ nguyên như residual
 * dot-3345; tên tiếng Trung trong dữ liệu mẫu là dữ liệu API
 * trả lúc chạy, trang đã ghi rõ "hiển thị đúng như dữ liệu
 * gốc, không tự dịch"); teal sót 8 token ở 3 trang con
 * (danh-muc-thu-phi/[sfxmCode], danh-muc-thuoc/[ypCode],
 * tu-dien) dù globals.css đã nhuộm legacy teal -> ocean, đổi
 * thẳng sang token ocean var(--his-ocean-*) giữ nguyên màu
 * render (primary/deep/border/tint/gradient-primary) theo
 * tiền lệ BaseCrudClient. Amber ở 4 trang con là hộp cảnh báo
 * ngữ nghĩa ("Phần ghi ở mục quản trị bên dưới"), thuộc token
 * warning — allowlist có lý do bên dưới, không đổi sang ocean
 * vì mất nghĩa cảnh báo. Slate/trắng là trung tính nghiêm túc
 * đã được globals nhuộm ocean, giữ nguyên.
 * Development: sửa 8 token teal -> ocean ở 3 file page.tsx
 * trang con; không đụng Shell/home/login/BaseCrud/form/docs/
 * base-actions.
 * Testing: targeted vitest file này + dot3345 + dot3344;
 * scanner tự chứng minh bắt mẫu sai và không bắt slug/testid/
 * "Giá trị"/"Chung"/amber allowlist.
 * Review: guard chỉ khoá phạm vi trang con sửa được trong
 * slice này (component/home/login do slice khác giữ, không
 * khoá chéo gây đỏ oan); màu ngữ nghĩa mới (đỏ/xanh lá/amber)
 * muốn vào trang con phải thêm allowlist kèm lý do.
 * Publishing: commit local cho parent; không merge/push/build.
 *
 * dot-3376 cập nhật theo sự thật hiện tại: premium catalog
 * (dot-3368) đã bỏ hộp amber ở hai trang danh mục thuốc/thu
 * phí, amber chỉ còn ở hai trang quản trị người dùng nên
 * allowlist thu hẹp từ 4 xuống đúng 2 file; hai trang chi
 * tiết danh mục nay dùng PremiumCatalogHero/Card (gradient
 * ocean #073B5C -> #0A4D73) thay liên kết token cũ, neo hồi
 * quy khóa component premium + không teal/amber thay vì khóa
 * class liên kết đã bị thay thế.
 */

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần trong
// văn bản hiển thị = thiếu dấu (bộ của dot-3345, đã audit).
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long xet nghiem ngoai'
  ).split(' '),
);

// Họ hue cầu vồng/teal cấm ở trang con. Amber KHÔNG nằm trong
// danh sách cấm vì là cảnh báo ngữ nghĩa (allowlist dưới đây
// khoá đúng 4 file được dùng); slate/white/black trung tính.
const BANNED_HUES =
  'teal|cyan|emerald|lime|green|yellow|orange|red|rose|pink|fuchsia|purple|violet|indigo|sky';
const hueRe = new RegExp(
  `\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|placeholder|shadow)-(${BANNED_HUES})-\\d+`,
  'g',
);
// Hex teal/cyan cũ (Tailwind teal/cyan 50-950 tiêu biểu).
const BANNED_HEX = [
  '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#2dd4bf', '#14b8a6',
  '#0d9488', '#0f766e', '#115e59', '#134e4a', '#042f2e',
  '#ecfeff', '#cffafe', '#a5f3fc', '#67e8f9', '#22d3ee', '#06b6d4',
  '#0891b2', '#0e7490', '#155e75', '#164e63', '#083344',
];

// Vòng 36 S1: mẫu 3 đã bỏ amber khỏi trang quản trị — allowlist rỗng.
const AMBER_ALLOWLIST: Array<{ file: string; reason: string }> = [];

const appRoot = join(__dirname, '..', '..');
// Home + login thuộc slice 3/4 vòng 3, không khoá chéo.
const EXCLUDED = new Set(['src/app/page.tsx', 'src/app/login/page.tsx']);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function stripComments(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
    .replace(/^(\s*)\/\/.*$/gm, '$1');
}

function clean(s: string): string {
  return s
    // Mã màu hex là identifier trình bày, không phải chữ hiển thị:
    // #d0d7de từng bị chẻ thành âm tiết trần "de" (vòng 38 S4).
    .replace(/#[0-9a-fA-F]{3,8}/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\blang="[^"]*"/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string): string[] {
  const words = clean(text).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

function colorViolationsIn(code: string): string[] {
  const out = [...code.matchAll(hueRe)].map((m) => m[0]);
  const lower = code.toLowerCase();
  for (const hex of BANNED_HEX) {
    if (lower.includes(hex)) out.push(hex);
  }
  return [...new Set(out)];
}

interface Scan {
  files: string[];
  strings: number;
  bare: string[];
  cjk: string[];
  colors: string[];
  amberFiles: string[];
}

let cached: Scan | null = null;
function scan(): Scan {
  if (cached) return cached;
  const pages = walk(join(appRoot, 'src/app'))
    .filter((p) => p.endsWith('/page.tsx'))
    .map((p) => relative(appRoot, p))
    .filter((rel) => !EXCLUDED.has(rel))
    .sort();
  const bare: string[] = [];
  const cjk: string[] = [];
  const colors: string[] = [];
  const amberFiles: string[] = [];
  let strings = 0;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const rel of pages) {
    const code = stripComments(readFileSync(join(appRoot, rel), 'utf8'));
    for (const c of colorViolationsIn(code)) colors.push(`${rel} ${c}`);
    if (/\b(?:bg|text|border)-amber-\d+/.test(code)) amberFiles.push(rel);
    const check = (s: string, index: number) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        bare.push(`${rel}:${line} [${tokens.join(',')}] ${s.trim().slice(0, 100)}`);
      }
      if (/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(s)) {
        cjk.push(`${rel}:${line} ${s.trim().slice(0, 100)}`);
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    for (const m of code.matchAll(jsxRe)) {
      const s = m[1].replace(/\s+/g, ' ').trim();
      if (s.length < 2 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
        continue;
      }
      check(s, m.index);
    }
  }
  cached = { files: pages, strings, bare, cjk, colors, amberFiles };
  return cached;
}

describe('dot3360 quét trang con web-base-web: dấu/CJK/mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('scanner bắt mẫu sai, không bắt slug/testid/giá/Chung/amber', () => {
    expect(violationsIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(violationsIn('Danh muc thuoc')).toContain('thuoc');
    // Không false-positive: từ có dấu không bị chẻ, âm tiết hợp
    // lệ không dấu, slug/testid/mã action là identifier.
    expect(violationsIn('Giá trị · Giới thiệu · Giữ nguyên · Đơn giá')).toEqual([]);
    expect(violationsIn('Khoa cha · Chung · Xem trang sau')).toEqual([]);
    expect(violationsIn('tinh-chat-benh-nhan')).toEqual([]);
    expect(violationsIn('tu-dien-sys-items-link')).toEqual([]);
    expect(violationsIn('/du-lieu-co-ban/dang-bao-che?tab=lien-he-cach-dung')).toEqual([]);
    expect(colorViolationsIn('className="bg-teal-700 text-cyan-600"')).toEqual([
      'bg-teal-700',
      'text-cyan-600',
    ]);
    expect(colorViolationsIn('style={{ color: "#0d9488" }}')).toEqual(['#0d9488']);
    // Hex mẫu 3 trong class không phải chữ thiếu dấu.
    expect(violationsIn('border-[#d0d7de] bg-white text-[#1f2a33]')).toEqual([]);
    expect(
      colorViolationsIn(
        'border-amber-200 bg-amber-50 text-amber-900 text-slate-900 ' +
          'bg-[image:var(--his-gradient-primary)] text-[var(--his-ocean-primary)]',
      ),
    ).toEqual([]);
  });

  it('quét đủ phạm vi trang con (không quét rỗng)', () => {
    const { files, strings } = scan();
    expect(files.length).toBeGreaterThanOrEqual(30);
    expect(files).toContain('src/app/tu-dien/page.tsx');
    expect(files).toContain('src/app/co-so/page.tsx');
    expect(files).toContain('src/app/du-lieu-co-ban/khoa/page.tsx');
    expect(files).not.toContain('src/app/page.tsx');
    expect(files).not.toContain('src/app/login/page.tsx');
    expect(strings).toBeGreaterThan(800);
  }, 60000);

  it('trang con 0 thiếu dấu, 0 CJK hiển thị, 0 teal/cầu vồng', () => {
    const { bare, cjk, colors } = scan();
    expect(bare).toEqual([]);
    expect(cjk).toEqual([]);
    expect(colors).toEqual([]);
  }, 60000);

  it('amber chỉ ở đúng allowlist cảnh báo, allowlist không stale', () => {
    const { amberFiles } = scan();
    expect([...amberFiles].sort()).toEqual(
      AMBER_ALLOWLIST.map((a) => a.file).sort(),
    );
  }, 60000);

  it('3 trang con mẫu 3 trắng/#003087, không teal/amber/gradient sót (neo hồi quy)', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    // Hai trang chi tiết danh mục dùng hero/card dùng chung; khóa
    // cả component để mẫu 3 không chỉ nằm ở tên gọi.
    const hero = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
    expect(hero).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(hero).toContain('border border-[#D0D7DE]');
    expect(hero).not.toContain('gradient');
    expect(hero).not.toContain('#073B5C');
    expect(hero).not.toContain('#0A4D73');
    expect(hero).not.toContain('teal');
    for (const rel of [
      'src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx',
      'src/app/danh-muc-thuoc/[ypCode]/page.tsx',
    ]) {
      const t = read(rel);
      expect(t).toContain('PremiumCatalogHero');
      expect(t).toContain('PremiumCatalogCard');
      expect(t).not.toContain('teal');
      expect(t).not.toContain('amber');
    }
    const tuDien = read('src/app/tu-dien/page.tsx');
    expect(tuDien).toContain('border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white');
    expect(tuDien).toContain('bg-[#003087]');
    expect(tuDien).not.toContain('gradient');
    expect(tuDien).not.toContain('var(--his-ocean-');
    expect(tuDien).not.toContain('teal');
  });
});

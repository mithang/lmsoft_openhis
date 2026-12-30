import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3375 slice thay thế 5/6 vòng 5 web-base-web, base V2.2
 * 93acf56af. Phạm vi: src/components/** + guard test này;
 * không sửa globals.css/Shell logic/API, HO71 không đụng.
 *
 * Planning: đếm thật trước sửa — 29 utility teal-* ở 7 file
 * (BaseDot160Tools 11, AppOrgAuthClient 7, LoginForm 4,
 * ChargeFeeBrowse/OrgsClient/SystemAppsClient mỗi file 2,
 * VisitNumChart 1) + 2 hex #0f766e ở VisitNumChart; quét
 * tiếng Việt không dấu (bộ âm tiết trần dot-3345/dot-3360,
 * token hoá, identifier slug/testid/mã action được clean()
 * loại) + CJK hiển thị trên toàn bộ components.
 * Review (senior tự approve): ánh xạ teal -> token ocean đã
 * có trong globals.css, theo tiền lệ BaseCrudClient/
 * LogoutButton: bg/focus:border teal-700 -> --his-ocean-
 * primary, hover:bg teal-800 + text-teal-800 -> --his-ocean-
 * header, text-teal-900 -> --his-ocean-deep, border-teal-200
 * -> --his-ocean-border, bg-teal-50 -> --his-ocean-tint,
 * focus:ring-teal-600 -> --his-ocean-accent. SVG VisitNumChart
 * không có tiền lệ stroke="var(...)" trong repo nên dùng
 * arbitrary property [stroke:var(--his-ocean-primary)] /
 * [fill:var(--his-ocean-primary)] (CSS thật, áp chắc cho SVG).
 * Quét tiếng Việt: 0 chỗ thiếu dấu thật, 0 CJK; chỉ 3 chuỗi
 * allowlist đã audit ở dot-3345 — "đổi so với" đúng chính tả
 * không dấu, 2 placeholder ví dụ là tên dữ liệu thật lưu
 * không dấu trong DB gốc (dlmc/sfxmmc) nên giữ để từ khóa ví
 * dụ còn khớp dữ liệu khi tìm, không sửa dữ liệu.
 * Development: chỉ thay className/hex màu trong 7 file trên
 * (31 chỗ = 29 teal + 2 hex), không đổi logic/API/testid.
 * Testing: targeted vitest file này; scanner tự chứng minh
 * bắt mẫu sai và không bắt slug/testid/từ có dấu/ocean token.
 * Review: guard khoá toàn bộ src/components/*.tsx (đọc thư
 * mục, file component mới cũng bị khoá) cho teal/hex teal cũ,
 * thiếu dấu ngoài allowlist đúng 3 chuỗi, CJK hiển thị.
 * Publishing: commit local cho parent; không merge/push/build.
 */

const appRoot = join(__dirname, '..', '..');
const componentsDir = join(appRoot, 'src', 'components');
const FILES = readdirSync(componentsDir)
  .filter((f) => f.endsWith('.tsx'))
  .sort()
  .map((f) => `src/components/${f}`);
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần trong
// văn bản hiển thị = thiếu dấu (bộ dot-3345/dot-3360, đã audit).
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

// dot-3409: 2 placeholder ví dụ ChargeFeeBrowse đã có dấu đầy đủ
// từ dot-3398 nên allowlist chỉ còn đúng 1 chuỗi đã audit dot-3345
// ("đổi so với" đúng chính tả không dấu), khoá nguyên văn: chuỗi
// mới thiếu dấu không lọt qua allowlist này.
const ALLOWLIST = new Set([
  'Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị. Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.',
]);

const BANNED_HEX = [
  '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#2dd4bf', '#14b8a6',
  '#0d9488', '#0f766e', '#115e59', '#134e4a', '#042f2e',
];
const tealRe =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|placeholder|shadow)-teal-\d+/g;

function stripComments(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
    .replace(/^(\s*)\/\/.*$/gm, '$1');
}

function clean(s: string): string {
  return s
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
  const out = [...code.matchAll(tealRe)].map((m) => m[0]);
  const lower = code.toLowerCase();
  for (const hex of BANNED_HEX) {
    if (lower.includes(hex)) out.push(hex);
  }
  return [...new Set(out)];
}

interface Scan {
  strings: number;
  bare: string[];
  cjk: string[];
  colors: string[];
  allowlisted: string[];
}

let cached: Scan | null = null;
function scan(): Scan {
  if (cached) return cached;
  const bare: string[] = [];
  const cjk: string[] = [];
  const colors: string[] = [];
  const allowlisted: string[] = [];
  let strings = 0;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const rel of FILES) {
    const code = stripComments(read(rel));
    for (const c of colorViolationsIn(code)) colors.push(`${rel} ${c}`);
    const check = (s: string, index: number) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      if (ALLOWLIST.has(s.trim())) {
        allowlisted.push(`${rel}:${line}`);
        return;
      }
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
  cached = { strings, bare, cjk, colors, allowlisted };
  return cached;
}

describe('dot3375 components: ocean thay teal, dấu/CJK guard', () => {
  it('scanner bắt mẫu sai, không bắt slug/testid/từ có dấu/ocean token', () => {
    expect(violationsIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(violationsIn('Phi xet nghiem')).toContain('nghiem');
    expect(violationsIn('Giá trị · Giới thiệu · Đơn giá · Ngoại trú')).toEqual([]);
    expect(violationsIn('charge-category-result')).toEqual([]);
    expect(violationsIn('SysGlobalConfig_GetGridJson')).toEqual([]);
    expect(colorViolationsIn('className="bg-teal-700 focus:ring-teal-600"')).toEqual([
      'bg-teal-700',
      'ring-teal-600',
    ]);
    expect(colorViolationsIn('stroke="#0f766e"')).toEqual(['#0f766e']);
    expect(
      colorViolationsIn(
        'bg-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-header)] ' +
          'focus:ring-[var(--his-ocean-accent)] [stroke:var(--his-ocean-primary)] ' +
          '[fill:var(--his-ocean-primary)] bg-white text-white',
      ),
    ).toEqual([]);
  });

  it('quét đủ toàn bộ components (không quét rỗng)', () => {
    const { strings } = scan();
    expect(FILES.length).toBeGreaterThanOrEqual(16);
    for (const rel of FILES) expect(read(rel).length, rel).toBeGreaterThan(200);
    expect(strings).toBeGreaterThan(500);
  }, 60000);

  it('components 0 teal/hex teal, 0 thiếu dấu ngoài allowlist, 0 CJK', () => {
    const { bare, cjk, colors, allowlisted } = scan();
    expect(colors).toEqual([]);
    expect(bare).toEqual([]);
    expect(cjk).toEqual([]);
    // Allowlist đúng 1 chuỗi đã audit, không phình thêm (dot-3409).
    expect(allowlisted).toHaveLength(1);
  }, 60000);

  it('7 file đã sửa dùng token ocean đúng chỗ teal/hex cũ', () => {
    const anchors: Record<string, string[]> = {
      'src/components/BaseDot160Tools.tsx': [
        // dot-3417: dot-3412 premium ocean — ring rgb nhấn + outline đặc,
        // nút chính gradient, nút phụ viền điều khiển trên trắng.
        'focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[rgb(18_131_195/0.35)] focus-visible:outline-2',
        'bg-[image:var(--his-gradient-primary)] px-4 py-2 text-sm font-semibold text-white',
        'hover:bg-[image:var(--his-gradient-primary-hover)]',
        'border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--his-ocean-header)]',
      ],
      'src/components/AppOrgAuthClient.tsx': [
        // dot-3409: premium ocean khôi phục dot-3407 — thông báo
        // font-medium, nút chính gradient ocean thay bg đặc cũ.
        'text-sm font-medium text-[var(--his-ocean-header)]',
        'bg-[image:var(--his-gradient-primary)] px-4 py-2 text-sm font-semibold text-white',
        'hover:bg-[image:var(--his-gradient-primary-hover)]',
      ],
      'src/components/LoginForm.tsx': [
        'focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)]',
      ],
      'src/components/ChargeFeeBrowse.tsx': [
        // dot-3380: ring tint + outline đặc ocean khi focus bàn phím.
        'focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[rgb(18_131_195/0.35)] focus-visible:outline-2',
        // dot-3409: placeholder ví dụ đã có dấu đầy đủ (dot-3398).
        'placeholder="Ví dụ: 04, Phí xét nghiệm…"',
        "placeholder: 'Ví dụ: 20240613, Sổ khám ngoại trú…'",
      ],
      // dot-3409: vòng focus premium ocean dùng rgb nhấn trong suốt.
      'src/components/OrgsClient.tsx': [
        'focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[rgb(18_131_195/0.4)]',
      ],
      'src/components/SystemAppsClient.tsx': [
        'focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[rgb(18_131_195/0.4)]',
      ],
      'src/components/VisitNumChart.tsx': [
        // dot-3409: hai series xanh biển đậm/nhạt, chú giải khớp màu
        // đường — vẫn 0 teal/hex teal, không đổi nghiệp vụ biểu đồ.
        'stroke="#0A5C8C"',
        'stroke="#1283C3"',
        // dot-3417: chú giải nay dùng token, khớp màu hai đường.
        'rounded bg-[var(--his-ocean-primary)]',
        'rounded bg-[var(--his-ocean-accent)]',
      ],
    };
    for (const [rel, list] of Object.entries(anchors)) {
      const t = read(rel);
      for (const a of list) expect(t, `${rel} :: ${a}`).toContain(a);
    }
  });
});

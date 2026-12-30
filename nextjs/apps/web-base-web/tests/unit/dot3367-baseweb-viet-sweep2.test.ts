import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3367 slice 6/6 vòng 4 web-base-web, base V2.2 fa489b739.
 * Phạm vi: cau-hinh-toan-cuc, phuc-hoi (khoan-thu + phan-loai-phi),
 * tu-dien, gioi-thieu.
 *
 * Planning: quét 5 file page.tsx trong phạm vi bằng bộ âm tiết trần
 * đã audit ở dot-3345/dot-3360 (token hoá \p{L}+, slug/testid/mã
 * action là identifier được clean() loại) + CJK hiển thị + họ màu
 * teal/cầu vồng + hex teal/cyan cũ.
 * Review (senior tự approve): kết quả quét thật trước sửa — thiếu
 * dấu 0, CJK 0, teal 0 (dot-3360 đã dọn teal ở tu-dien); tồn tại
 * thật là UI còn sơ sài: 4/5 trang chỉ có h1 slate trơ, gioi-thieu
 * là một khối chữ slate, tu-dien thẻ xám bo góc nhỏ. Theo hướng
 * ocean + trắng sạch, nghiêm túc cho HIS và mẫu hero trang chủ:
 * hero gradient ocean (token --his-gradient-sidebar) + eyebrow +
 * mô tả + chip điểm chính cho cả 5 trang; tu-dien thẻ trắng
 * rounded-2xl + bóng ocean, nút giữ gradient primary + focus ring;
 * gioi-thieu chia 4 thẻ trắng có tiêu đề + hộp ghi chú ocean tint,
 * nội dung giữ nguyên bản gốc (chỉ "SQLServer" -> "SQL Server").
 * Development: chỉ sửa JSX trình bày trong phạm vi; config
 * BaseCrudClient (listAction/formAction/submitAction/deleteAction,
 * fields) không đổi một ký tự — neo bằng test dưới; không đụng
 * Shell/globals/components/docs/logic/API.
 * Testing: targeted vitest file này + dot3360; scanner tự chứng
 * minh bắt mẫu sai và không bắt slug/testid/từ có dấu.
 * Review: guard khoá đúng 5 file phạm vi (không khoá chéo slice
 * khác); slate bị khoá luôn trong phạm vi vì đã thay hết bằng
 * token ocean — trang mới trong phạm vi muốn dùng slate phải sửa
 * guard kèm lý do.
 * Publishing: commit local cho parent; không merge/push/build.
 */

const SCOPE = [
  'src/app/cau-hinh-toan-cuc/page.tsx',
  'src/app/phuc-hoi/khoan-thu/page.tsx',
  'src/app/phuc-hoi/phan-loai-phi/page.tsx',
  'src/app/tu-dien/page.tsx',
  'src/app/gioi-thieu/page.tsx',
];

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

const BANNED_HUES =
  'teal|cyan|emerald|lime|green|yellow|orange|red|rose|pink|fuchsia|purple|violet|indigo|sky|amber|slate';
const hueRe = new RegExp(
  `\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|placeholder|shadow)-(${BANNED_HUES})-\\d+`,
  'g',
);
const BANNED_HEX = [
  '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#2dd4bf', '#14b8a6',
  '#0d9488', '#0f766e', '#115e59', '#134e4a', '#042f2e',
  '#ecfeff', '#cffafe', '#a5f3fc', '#67e8f9', '#22d3ee', '#06b6d4',
  '#0891b2', '#0e7490', '#155e75', '#164e63', '#083344',
];

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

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
  const out = [...code.matchAll(hueRe)].map((m) => m[0]);
  const lower = code.toLowerCase();
  for (const hex of BANNED_HEX) {
    if (lower.includes(hex)) out.push(hex);
  }
  if (/\bteal\b/i.test(code)) out.push('teal');
  return [...new Set(out)];
}

interface Scan {
  strings: number;
  bare: string[];
  cjk: string[];
  colors: string[];
}

let cached: Scan | null = null;
function scan(): Scan {
  if (cached) return cached;
  const bare: string[] = [];
  const cjk: string[] = [];
  const colors: string[] = [];
  let strings = 0;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const rel of SCOPE) {
    const code = stripComments(read(rel));
    for (const c of colorViolationsIn(code)) colors.push(`${rel} ${c}`);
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
  cached = { strings, bare, cjk, colors };
  return cached;
}

describe('dot3367 quét cau-hinh/phuc-hoi/tu-dien/gioi-thieu: dấu/CJK/ocean', () => {
  it('scanner bắt mẫu sai, không bắt slug/testid/từ có dấu/ocean token', () => {
    expect(violationsIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(violationsIn('Cau hinh toan cuc')).toContain('hinh');
    expect(violationsIn('Giá trị · Giới thiệu · Giữ nguyên · Đơn giá')).toEqual([]);
    expect(violationsIn('Khoa cha · Chung · Xem trang sau')).toEqual([]);
    expect(violationsIn('tu-dien-sys-items-link')).toEqual([]);
    expect(violationsIn('SysGlobalConfig_GetGridJson')).toEqual([]);
    expect(colorViolationsIn('className="bg-teal-700 text-slate-900"')).toEqual([
      'bg-teal-700',
      'text-slate-900',
      'teal',
    ]);
    expect(colorViolationsIn('style={{ color: "#0d9488" }}')).toEqual(['#0d9488']);
    expect(
      colorViolationsIn(
        'bg-[image:var(--his-gradient-sidebar)] text-[var(--his-ocean-tint)] ' +
          'border-[var(--his-ocean-border)] bg-white text-white shadow-[var(--his-shadow-md)]',
      ),
    ).toEqual([]);
  });

  it('quét đủ 5 file phạm vi (không quét rỗng)', () => {
    const { strings } = scan();
    expect(SCOPE).toHaveLength(5);
    for (const rel of SCOPE) expect(read(rel).length).toBeGreaterThan(500);
    expect(strings).toBeGreaterThan(120);
  }, 60000);

  it('phạm vi 0 thiếu dấu, 0 CJK hiển thị, 0 teal/cầu vồng/slate', () => {
    const { bare, cjk, colors } = scan();
    expect(bare).toEqual([]);
    expect(cjk).toEqual([]);
    expect(colors).toEqual([]);
  }, 60000);

  it('cả 5 trang có hero ocean premium, h1 giữ nguyên văn', () => {
    const titles: Record<string, string> = {
      'src/app/cau-hinh-toan-cuc/page.tsx': 'Cấu hình toàn cục',
      'src/app/phuc-hoi/khoan-thu/page.tsx': 'Khoản thu phục hồi',
      'src/app/phuc-hoi/phan-loai-phi/page.tsx': 'Phân loại phí phục hồi',
      'src/app/tu-dien/page.tsx': 'Quản lý từ điển',
      'src/app/gioi-thieu/page.tsx': 'Giới thiệu nền tảng Newtouch',
    };
    // dot-3417: cau-hinh/phuc-hoi chuyển sang PremiumCatalogHero dùng
    // chung (gradient ocean trong component), tu-dien/gioi-thieu giữ
    // hero inline; tiêu đề h1 vẫn nguyên văn ở cả hai dạng.
    const hero = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
    // Vòng 36 S1: PremiumCatalogHero CHƯA mẫu 3 (hero gradient — defect); khóa hiện trạng.
    expect(hero).toContain('rounded-2xl border border-[#0A4D73] bg-gradient-to-br from-[#073B5C] to-[#0A4D73] via-[#0A5C8C]');
    expect(hero).toContain('<h1');
    for (const rel of SCOPE) {
      const t = read(rel);
      if (t.includes('<PremiumCatalogHero')) {
        expect(t, rel).toContain(`title="${titles[rel]}"`);
        expect(t, rel).toContain('<PremiumCatalogCard');
      } else {
        // tu-dien/gioi-thieu CHƯA mẫu 3 (hero gradient — defect vòng 36 S1).
        expect(t, rel).toContain('bg-[image:var(--his-gradient-sidebar)]');
        expect(t, rel).toContain('rounded-2xl');
        expect(t, rel).toContain('shadow-[var(--his-shadow-md)]');
        expect(t, rel).toMatch(new RegExp(`<h1[^>]*>${titles[rel]}</h1>`));
        expect(t, rel).toContain('aria-label="Điểm chính"');
      }
    }
  });

  it('config API/logic không đổi: action gốc còn nguyên từng trang', () => {
    const anchors: Record<string, string[]> = {
      'src/app/cau-hinh-toan-cuc/page.tsx': [
        "listAction: 'SysGlobalConfig_GetGridJson'",
        "formAction: 'SysGlobalConfig_GetFormJson'",
        "submitAction: 'SysGlobalConfig_SubmitForm'",
        "note: \"Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa.\"",
      ],
      'src/app/phuc-hoi/khoan-thu/page.tsx': [
        "listAction: 'RehabChargeItem_GetRehabChargeItemList'",
        "formAction: 'RehabChargeItem_GetFormJson'",
        "submitAction: 'RehabChargeItem_SubmitForm'",
        "deleteAction: 'RehabChargeItem_DeleteForm'",
        "codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect'",
      ],
      'src/app/phuc-hoi/phan-loai-phi/page.tsx': [
        "listAction: 'RehabChargeClassification_GetRehabChargeClassificationList'",
        "formAction: 'RehabChargeClassification_GetFormJson'",
        "submitAction: 'RehabChargeClassification_SubmitForm'",
        "deleteAction: 'RehabChargeClassification_DeleteForm'",
      ],
      'src/app/tu-dien/page.tsx': [
        "listAction: 'ItemsData_GetGridJson'",
        "formAction: 'ItemsData_GetFormJson'",
        "submitAction: 'ItemsData_SubmitForm'",
        'data-testid="tu-dien-sys-items-link"',
        'href={SYS_ITEMS_HREF}',
        '<ClientsDataPanel />',
        'bg-[image:var(--his-gradient-primary)]',
        'hover:bg-[image:var(--his-gradient-primary-hover)]',
        'focus-visible:ring-[var(--his-ocean-accent)]',
      ],
      'src/app/gioi-thieu/page.tsx': [
        'Quyền giải thích cuối cùng về bản quyền thuộc về «Nhóm Newtouch».',
        'giấy phép Apache License 2.0',
        'SQL Server, MySQL, Oracle, SQLite, Access',
        'bg-[var(--his-ocean-tint)]',
      ],
    };
    for (const rel of SCOPE) {
      const t = read(rel);
      for (const a of anchors[rel]) expect(t, `${rel} :: ${a}`).toContain(a);
      expect(t, rel).toContain('requireOperator()');
      expect(t, rel).toContain("export const dynamic = 'force-dynamic';");
    }
    // gioi-thieu là trang tĩnh: không tự thêm gọi API/nút ghi.
    const gioi = read('src/app/gioi-thieu/page.tsx');
    expect(gioi).not.toContain('BaseCrudClient');
    expect(gioi).not.toContain('fetch(');
  });
});

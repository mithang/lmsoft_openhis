import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3398 (vòng 9 web-base-web, slice 5/6): tiếng Việt có dấu/CJK
 * toàn src+docs + trợ năng. Quy trình 6 bước: Planning (mở rộng
 * guard dot-3392 từ src/app ra toàn src + docs; đích chạm ≥44px,
 * focus-visible ocean, nhãn aria; không sửa Shell layout/matrix,
 * không đổi identifier/key/route) -> Review (senior tự approve:
 * scanner âm tiết/cụm không dấu chắc chắn + cụm mới bắt lỗi thật
 * "xet nghiem/ngoai tru", allowlist hẹp tên riêng/kỹ thuật; a11y
 * loại trừ Shell.tsx vì thuộc slice layout khác, checkbox tính
 * theo nhãn bọc ≥44px) -> Development (sửa 2 placeholder thiếu
 * dấu ở ChargeFeeBrowse; DiagnoseLookup khóa min-h-[44px] + focus
 * ocean và bỏ aria-label ghi đè nhãn nhìn thấy; focus-visible
 * ocean tường minh cho 11 nút/liên kết trước chỉ dựa vòng toàn
 * cục; aria-label phân biệt 2 nút "Xem" lặp theo dòng) ->
 * Testing (targeted vitest) -> Review (0 vi phạm, allowlist không
 * stale, diff không chạm Shell/matrix) -> Publishing (commit
 * local cho parent; không merge/push, HO71 không đụng).
 * Cập nhật vòng 41 S3: vòng 40 S3b hợp nhất :root nên
 * --his-focus nay là var(--his-mau3-blue) (= #003087; 11,85:1
 * trên trắng, 10,70:1 trên #f0f4f5) và --his-focus-on-dark là
 * #ffdd00 (8,80:1 trên #003087); guard khóa chuỗi token thật
 * kèm tương phản tính lại, không hạ ngưỡng, không sửa CSS.
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị = thiếu dấu.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem'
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
  // dot-3398: cụm bắt 2 placeholder thiếu dấu thật ở ChargeFeeBrowse.
  'xet nghiem', 'phi xet', 'kham ngoai', 'ngoai tru', 'so kham',
];

// Allowlist hẹp, chỉ tên riêng/kỹ thuật — không phải câu tiếng
// Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  { phrase: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { phrase: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { phrase: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
  { phrase: 'BHYT', reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn' },
  { phrase: 'Viet H…', reason: 'trích nguyên văn thương hiệu bị cắt trong tài liệu vòng 32' },
  { phrase: 'chan-doan, thuoc, hang-muc-thu-phi, nhom-thu-phi-manage', reason: 'tên route kỹ thuật liệt kê trong tài liệu vòng 33' },
];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

/** Tương phản WCAG thật từ mã màu (vòng 41 S3). */
function contrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace('#', '');
    const channel = (index: number) => {
      const srgb = parseInt(value.slice(index, index + 2), 16) / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  };
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function clean(s: string): string {
  let out = s;
  for (const a of ALLOWLIST) out = out.split(a.phrase).join(' ');
  return out
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string): string[] {
  const c = ` ${clean(text)
    .replace(/[^\p{ASCII}]/gu, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const out: string[] = [];
  for (const w of c.split(' ')) if (STRONG.has(w)) out.push(w);
  for (const p of PHRASES) if (c.includes(` ${p} `)) out.push(p);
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

interface Hit { file: string; line: number; tokens: string[]; text: string }

function scanViet(): { hits: Hit[]; corpus: string; cjkFiles: string[] } {
  const hits: Hit[] = [];
  const cjkFiles: string[] = [];
  let corpus = '';
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const base of ['src', 'docs']) {
    for (const p of walk(join(appRoot, base))) {
      const rel = `${base}/${relative(join(appRoot, base), p)}`;
      if (!/\.(ts|tsx|svg|md|css)$/.test(rel)) continue;
      const raw = readFileSync(p, 'utf8');
      corpus += `\n${raw}`;
      if (CJK.test(raw)) cjkFiles.push(rel);
      const push = (s: string, line: number) => {
        if (s.length < 3) return;
        const tokens = violationsIn(s);
        if (tokens.length > 0) {
          hits.push({ file: rel, line, tokens, text: s.slice(0, 120) });
        }
      };
      if (rel.endsWith('.md')) {
        // Văn xuôi tài liệu: bỏ khối mã + mã nội dòng (identifier/
        // đường dẫn, không phải câu hiển thị).
        let inFence = false;
        raw.split('\n').forEach((line, i) => {
          if (line.trim().startsWith('```')) { inFence = !inFence; return; }
          if (!inFence) push(line.replace(/`[^`]*`/g, ' '), i + 1);
        });
        continue;
      }
      const code = raw
        .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1))
        .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
        .replace(/^(\s*)\/\/.*$/gm, '$1');
      const lineAt = (idx: number) => code.slice(0, idx).split('\n').length;
      if (rel.endsWith('.css')) {
        for (const m of code.matchAll(/content\s*:\s*(['"])(.*?)\1/g)) {
          push(m[2], lineAt(m.index));
        }
        continue;
      }
      if (rel.endsWith('.svg')) {
        for (const m of code.matchAll(jsxRe)) {
          push(m[1].replace(/\s+/g, ' ').trim(), lineAt(m.index));
        }
        continue;
      }
      for (const m of code.matchAll(stringRe)) {
        push(m[0].slice(1, -1), lineAt(m.index));
      }
      if (rel.endsWith('.tsx')) {
        for (const m of code.matchAll(jsxRe)) {
          const s = m[1].replace(/\s+/g, ' ').trim();
          if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) continue;
          push(s, lineAt(m.index));
        }
      }
    }
  }
  return { hits, corpus, cjkFiles };
}

// --- Trợ năng: thẻ tương tác, cân bằng ngoặc để không cắt ở "=>" ---
interface Tag {
  file: string; line: number; tag: string; attrs: string;
  cls: string; before: string; raw: string;
}

function interactiveTags(): Tag[] {
  const out: Tag[] = [];
  for (const p of walk(join(appRoot, 'src'))) {
    const rel = `src/${relative(join(appRoot, 'src'), p)}`;
    // Shell layout thuộc slice khác (phạm vi dot-3398: không sửa
    // Shell); quét tiếng Việt ở trên vẫn gồm Shell.tsx.
    if (!rel.endsWith('.tsx') || rel === 'src/components/Shell.tsx') continue;
    const raw = readFileSync(p, 'utf8');
    const consts = new Map<string, string>();
    for (const m of raw.matchAll(/const (\w+)\s*=\s*'([^']*)'/g)) {
      consts.set(m[1], m[2]);
    }
    for (const m of raw.matchAll(/const (\w+)\s*=\s*(\w+);/g)) {
      if (consts.has(m[2])) consts.set(m[1], consts.get(m[2])!);
    }
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, (m) => '\n'.repeat(m.split('\n').length - 1));
    for (const m of code.matchAll(/<(button|a|Link|input|select|textarea|summary)\b/g)) {
      let i = m.index + m[0].length;
      let depth = 0;
      let quote: string | null = null;
      while (i < code.length) {
        const c = code[i];
        if (quote) {
          if (c === '\\') { i += 2; continue; }
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'" || c === '`') quote = c;
        else if (c === '{') depth += 1;
        else if (c === '}') depth -= 1;
        else if (c === '>' && depth === 0) break;
        i += 1;
      }
      const attrs = code.slice(m.index + m[0].length, i);
      // className: literal, template (kèm hằng ${btn}), hằng Cls,
      // hoặc biểu thức tam nguyên — gom mọi literal + hằng tham chiếu.
      let cls = '';
      const cm = attrs.match(/className=(?:"([^"]*)"|\{([\s\S]*?)\}\s*(?:[a-zA-Z-]+(?:=|\s|>)|\/>|$))/);
      const expr = cm ? (cm[1] ?? cm[2] ?? '') : '';
      cls = expr;
      for (const lit of expr.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)) {
        cls += ` ${lit[1] ?? lit[2] ?? lit[3] ?? ''}`;
      }
      for (const name of expr.matchAll(/\b([A-Za-z_]\w*)\b/g)) {
        if (consts.has(name[1])) cls += ` ${consts.get(name[1])}`;
      }
      out.push({
        file: rel,
        line: code.slice(0, m.index).split('\n').length,
        tag: m[1],
        attrs,
        cls,
        before: code.slice(Math.max(0, m.index - 1200), m.index),
        raw,
      });
    }
  }
  return out;
}

const isCheckbox = (t: Tag) => t.tag === 'input' && /type="checkbox"/.test(t.attrs);
const has44 = (t: Tag) =>
  // dot-3417: min-h 44px trở lên đều đạt (LoginForm dùng 48px).
  /min-h-\[(?:4[4-9]|[5-9]\d|\d{3,})px\]|min-h-11|h-11|his-btn|his-input/.test(t.cls) ||
  // Checkbox 20px nằm trong nhãn/span bọc đích chạm ≥44px.
  (isCheckbox(t) &&
    t.before.lastIndexOf('min-h-[44px]') >
      Math.max(t.before.lastIndexOf('</label>'), t.before.length - 900));

describe('dot3398 tiếng Việt có dấu + CJK toàn src+docs web-base-web', () => {
  it('scanner bắt chuỗi không dấu (kèm cụm mới) + CJK, bỏ qua có dấu/route/tên riêng', () => {
    expect(violationsIn('Phi xet nghiem')).toContain('xet nghiem');
    expect(violationsIn('So kham ngoai tru')).toContain('ngoai tru');
    expect(violationsIn('khong duoc phep')).toContain('khong');
    expect(CJK.test('药品目录')).toBe(true);
    expect(violationsIn('Phí xét nghiệm — Sổ khám ngoại trú')).toEqual([]);
    expect(violationsIn('Không được phép, vui lòng nhập lại mật khẩu')).toEqual([]);
    expect(violationsIn('/du-lieu-co-ban/danh-muc-thuoc')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT')).toEqual([]);
  });

  it('0 chuỗi tiếng Việt không dấu hiển thị và 0 CJK trong src+docs', () => {
    const { hits, cjkFiles } = scanViet();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
    expect(cjkFiles).toEqual([]);
  });

  it('allowlist không stale: mọi tên riêng/kỹ thuật còn tồn tại thật', () => {
    const { corpus } = scanViet();
    for (const a of ALLOWLIST) {
      expect(corpus.includes(a.phrase), `${a.phrase}: ${a.reason}`).toBe(true);
    }
  });

  it('2 placeholder ChargeFeeBrowse đã có dấu đầy đủ', () => {
    const src = readFileSync(join(appRoot, 'src/components/ChargeFeeBrowse.tsx'), 'utf8');
    expect(src).toContain('placeholder="Ví dụ: 04, Phí xét nghiệm…"');
    expect(src).toContain("placeholder: 'Ví dụ: 20240613, Sổ khám ngoại trú…'");
    expect(src).not.toContain('Phi xet nghiem');
    expect(src).not.toContain('So kham ngoai tru');
  });
});

describe('dot3398 trợ năng: đích chạm ≥44px, focus mẫu 3, nhãn aria (trừ Shell)', () => {
  const tags = interactiveTags();

  it('quét đủ thẻ tương tác và mọi đích chạm ≥44px (checkbox theo nhãn bọc)', () => {
    expect(tags.length).toBeGreaterThanOrEqual(100);
    const bad = tags.filter((t) => !has44(t));
    expect(bad.map((t) => `${t.file}:${t.line} <${t.tag}> ${t.cls.slice(0, 80)}`)).toEqual([]);
  });

  it('mọi nút/liên kết/trường (trừ checkbox) có focus tường minh; vòng toàn cục mẫu 3 còn nguyên', () => {
    const bad = tags.filter((t) => !isCheckbox(t) && !/focus/.test(t.cls));
    expect(bad.map((t) => `${t.file}:${t.line} <${t.tag}>`)).toEqual([]);
    const css = readFileSync(join(appRoot, 'src/app/globals.css'), 'utf8');
    expect(css).toMatch(/:focus-visible\s*\{\s*outline:\s*2px solid var\(--his-focus\)/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    // Vòng 40 S3b hợp nhất :root: --his-focus trỏ token mẫu 3
    // thay hex trực tiếp; giá trị thật vẫn #003087 (11,85:1
    // trên trắng, 10,70:1 trên nền #f0f4f5, vượt 3:1 thành
    // phần giao diện), vòng trên nền đậm #ffdd00 đạt 8,80:1.
    expect(css).toContain('--his-focus: var(--his-mau3-blue);');
    expect(css).toContain('--his-focus-on-dark: #ffdd00;');
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#003087', '#f0f4f5')).toBeGreaterThanOrEqual(3);
    expect(contrast('#ffdd00', '#003087')).toBeGreaterThanOrEqual(3);
    expect(css.toLowerCase()).not.toContain('#0a5c8c');
  });

  it('mọi trường biểu mẫu có nhãn: aria-label/labelledby, htmlFor khớp id, hoặc nằm trong <label>', () => {
    const bad: string[] = [];
    for (const t of tags) {
      if (!['input', 'select', 'textarea'].includes(t.tag)) continue;
      if (/aria-label|aria-labelledby/.test(t.attrs)) continue;
      const idLit = t.attrs.match(/\bid="([^"]+)"/)?.[1];
      const idExpr = t.attrs.match(/\bid=\{([^}]+)\}/)?.[1]?.trim();
      if (idLit && t.raw.includes(`htmlFor="${idLit}"`)) continue;
      if (idExpr && t.raw.includes(`htmlFor={${idExpr}}`)) continue;
      if (t.before.lastIndexOf('<label') > t.before.lastIndexOf('</label>')) continue;
      bad.push(`${t.file}:${t.line} <${t.tag}>`);
    }
    expect(bad).toEqual([]);
  });

  it('DiagnoseLookup: nhãn nhìn thấy là tên truy cập, đích chạm/focus khóa tường minh', () => {
    const src = readFileSync(join(appRoot, 'src/components/DiagnoseLookup.tsx'), 'utf8');
    expect(src).toContain('<label htmlFor="chan-doan-search-input"');
    expect(src).not.toContain('aria-label="Từ khóa tìm kiếm');
    expect(src).toContain('min-h-[44px] w-full min-w-0 rounded border border-[#768692] bg-white');
    // Vòng 13 S7: chuẩn mới là ring đặc ocean qua token nhấn
    // (--his-ocean-accent = #1283C3) + outline đặc khi focus bàn
    // phím, thay ring trong suốt rgb(18_131_195/0.35) cũ. Khóa
    // đúng chuỗi lớp hiện tại (khớp cả nền lẫn slice S4 cùng
    // vòng) và cấm chuỗi trong suốt cũ quay lại.
    expect(src).toContain('focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2');
    expect(src).not.toContain('focus:ring-[rgb(18_131_195/0.35)]');
  });

  it('nút "Xem" lặp theo dòng có aria-label phân biệt + focus-visible ocean', () => {
    const orgs = readFileSync(join(appRoot, 'src/components/OrgsClient.tsx'), 'utf8');
    const apps = readFileSync(join(appRoot, 'src/components/SystemAppsClient.tsx'), 'utf8');
    expect(orgs).toContain('aria-label={`Xem chi tiết cơ sở ${r.name');
    expect(apps).toContain('aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}');
    for (const src of [orgs, apps]) {
      expect(src).toContain('focus-visible:ring-[#003087]');
    }
  });
});

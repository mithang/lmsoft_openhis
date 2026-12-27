import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2643 (review115 X-21, slice2): đóng phần tự làm được còn lại
 * ngoài Shell aside (parent). Senior UI/UX tự approve:
 * 1. Mẫu số live-coverage đo được: registry
 *    docs/x21-live-coverage.md liệt kê đúng 69 route page.tsx ×
 *    desktop/mobile = 138 lượt (dot-2879 thêm /doi-mat-khau;
 *    lúc dot-2643 là 68 × 2 = 136), trạng thái từng lượt ghi trung
 *    thực "chưa ghi nhận theo route trong repo" (không suy diễn
 *    PASS từ web-check theo họ), route động/login/forbidden có
 *    ghi chú cách kiểm; web-checker điền dần theo giao thức
 *    1 login, invalid-only, 0 POST ghi DB.
 * 2. Aria còn sót: nút/link hành động dòng lặp lại (Chọn/Sửa/Xóa/
 *    Xem/Xem chi tiết/Gán người dùng/…) trước đây chỉ có nhãn
 *    chung, trình đọc màn hình liệt kê nút không phân biệt được
 *    bản ghi (WCAG 2.4.4/4.1.2, nhãn chứa nguyên văn chữ nhìn
 *    thấy theo 2.5.3; tiền lệ ModuleButton dot-2569, ProjectMx
 *    dot-2641) — nay aria-label kèm tên/mã bản ghi.
 * 3. WardBedClient: 2 tab dùng chung id panel — nay mỗi tab
 *    aria-controls panel riêng (APG tabs).
 * 4. Guard khóa các chiều đã sạch: 127 ô nhập đều có nhãn liên
 *    kết, tham chiếu aria tĩnh đều trỏ id tồn tại, role
 *    region/dialog/tree/listbox/tabpanel đều có tên, tab/option
 *    có aria-selected, img có alt, không tabIndex dương, h1
 *    67/69 page trực tiếp + login/forbidden ủy quyền component (dot-2879).
 * Residual: Shell aside (parent), live 138 lượt + screen-reader
 * thật thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string, suffix: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, suffix));
    else if (e.name.endsWith(suffix)) out.push(relative(appRoot, p));
  }
  return out.sort();
}

const tsxFiles = walk(join(appRoot, 'src'), '.tsx');

/** Tách thẻ JSX mở đầu tiên tại vị trí i (bỏ qua > trong chuỗi/{…}). */
function openTag(src: string, i: number): { tag: string; end: number } {
  let depth = 0;
  let quote: string | null = null;
  for (let j = i; j < src.length; j += 1) {
    const c = src[j];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) return { tag: src.slice(i, j + 1), end: j };
  }
  return { tag: src.slice(i), end: src.length };
}

function tagsOf(src: string, name: string): { tag: string; end: number }[] {
  const out: { tag: string; end: number }[] = [];
  const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) out.push(openTag(src, m.index));
  return out;
}

describe('dot-2643 X-21 live-coverage registry 69 route × 2 = 138 lượt', () => {
  it('registry khớp đúng 69 route page.tsx, 70 ô PASS r154 + 68 ô chờ r157 (dot-2867/dot-2879)', () => {
    const docPath = 'docs/x21-live-coverage.md';
    expect(existsSync(join(appRoot, docPath))).toBe(true);
    const doc = read(docPath);
    const routes = walk(join(appRoot, 'src/app'), 'page.tsx')
      .filter((p) => p.endsWith('/page.tsx') || p === 'src/app/page.tsx')
      .map((p) => {
        const dir = p.replace(/^src\/app/, '').replace(/\/page\.tsx$/, '');
        return dir === '' ? '/' : dir;
      })
      .sort();
    expect(routes).toHaveLength(69);
    // dot-2883: chỉ đếm dòng mục Registry, bảng tiêu chí 68 lượt
    // trước đó liệt kê lại 34 route chờ.
    const rows = doc
      .slice(doc.indexOf('## Registry 69 route'))
      .split('\n')
      .filter((l) => l.startsWith('| /'))
      .map((l) => l.split('|').map((c) => c.trim()));
    expect(rows.map((r) => r[1]).sort()).toEqual(routes);
    let passCells = 0;
    let waitingCells = 0;
    for (const r of rows) {
      // cột: route | title (chứa "| Base HOSP") | họ | desktop | mobile | ghi chú
      expect(r).toHaveLength(9);
      for (const cell of [r[5], r[6]]) {
        if (cell.includes('PASS r154')) passCells += 1;
        else if (cell.includes('chờ web-checker r157')) waitingCells += 1;
        else throw new Error(`ô registry không rõ trạng thái: ${r[1]} ${cell}`);
      }
    }
    expect(passCells).toBe(70);
    expect(waitingCells).toBe(68);
    expect(doc).toContain('138');
    expect(doc).toContain('0 POST');
    expect(doc).toContain('overflow');
    expect(doc).toContain('screenshot');
    // 4 route động + login/forbidden có ghi chú cách kiểm riêng.
    for (const dyn of ['[sfxmCode]', '[ypCode]', '[gysCode]', '[account]']) {
      const row = rows.find((r) => r[1].includes(dyn));
      expect(row?.[7]).toContain('động');
    }
    expect(rows.find((r) => r[1] === '/login')?.[7]).toContain('không cần đăng nhập');
    expect(rows.find((r) => r[1] === '/forbidden')?.[7]).toContain('403');
    expect(doc).toContain('Shell aside');
  });

  it('denominators + a11y matrix trỏ registry, không khai live PASS suy diễn', () => {
    expect(read('docs/x-coverage-denominators.md')).toContain('x21-live-coverage.md');
    expect(read('docs/a11y-responsive-matrix.md')).toContain('dot-2643');
  });
});

describe('dot-2643 X-21 aria-label ngữ cảnh cho hành động dòng lặp lại', () => {
  it('không còn nút/link nhãn chung (Chọn/Sửa/Xóa/Xem/Xem chi tiết…) thiếu aria-label', () => {
    const generic = new Set([
      'Chọn',
      'Sửa',
      'Xóa',
      'Xem',
      'Xem chi tiết',
      'Gán người dùng',
      'Thêm chi tiết',
      'Xóa báo cáo chính',
      'Xóa chi tiết',
      'Bật',
      'Vô hiệu',
    ]);
    const offenders: string[] = [];
    for (const f of tsxFiles) {
      const src = read(f);
      for (const name of ['button', 'Link', 'a']) {
        for (const { tag, end } of tagsOf(src, name)) {
          if (tag.includes('aria-label') || tag.includes('aria-labelledby')) continue;
          const inner = src.slice(end + 1, end + 400);
          const text = inner
            .split(/<\/(?:button|Link|a)>/)[0]
            .replace(/\{[^}]*\}/g, '')
            .replace(/<[^>]+>/g, '')
            .trim();
          if (generic.has(text)) offenders.push(`${f}: ${text}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('aria-label kèm tên/mã bản ghi ở từng họ đã sửa (nhãn chứa chữ nhìn thấy)', () => {
    const needles: [string, string[]][] = [
      [
        'src/components/BaseCrudClient.tsx',
        ['aria-label={`Sửa bản ghi ${', 'aria-label={`Xóa bản ghi ${', 'aria-label={`${a.label} bản ghi ${'],
      ],
      [
        'src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx',
        ['aria-label={`Chọn thuốc BHYT ${r.ypmc}', 'aria-label={`Chọn thuốc ${r.name}', 'aria-label={`Chọn hạng mục ${r.xmmc}'],
      ],
      ['src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx', ['aria-label={`Chọn nhân viên ${r.Name}']],
      [
        'src/app/he-thong/bao-cao/ReportClient.tsx',
        ['aria-label={`Sửa báo cáo ${row.reportName ||', 'aria-label={`Thêm chi tiết cho báo cáo ${row.reportName ||', 'aria-label={`Xóa báo cáo chính ${row.reportName ||'],
      ],
      [
        'src/app/to-chuc/vai-tro/RoleClient.tsx',
        ['aria-label={`Sửa vai trò ${row.Name}', 'aria-label={`Gán người dùng cho vai trò ${row.Name}', 'aria-label={`Xóa vai trò ${row.Name}'],
      ],
      ['src/components/OrgsClient.tsx', ['aria-label={`Xem chi tiết cơ sở ${r.name}']],
      ['src/components/SystemAppsClient.tsx', ['aria-label={`Xem chi tiết ứng dụng ${r.appName ||']],
      ['src/app/to-chuc/nguoi-dung/UsersClient.tsx', ["aria-label={`Xem chi tiết người dùng ${r.account ?? ''}`"]],
      ['src/components/ChargeItemSearch.tsx', ['aria-label={`Xem chi tiết hạng mục ${identityText(row.sfxmCode)}`']],
      ['src/components/MedicineSearch.tsx', ['aria-label={`Xem chi tiết thuốc ${cell(row.ypmc)} (']],
      ['src/components/SupplierSearch.tsx', ['aria-label={`Xem chi tiết nhà cung cấp ${cell(row.gysmc)} (']],
    ];
    for (const [file, list] of needles) {
      const src = read(file);
      for (const n of list) expect(src, `${file} thiếu ${n}`).toContain(n);
    }
  });

  it('WardBedClient: mỗi tab aria-controls panel riêng, id không trùng', () => {
    const src = read('src/components/WardBedClient.tsx');
    // dot-2685 (review126 X-21): panel tab không active unmount
    // nên controls có điều kiện theo tab đang hiện, không khai
    // thẳng IDREF treo.
    expect(src).toContain("aria-controls={tab === 'giuong' ? 'ward-bed-panel-giuong' : undefined}");
    expect(src).toContain("aria-controls={tab === 'cho-xep' ? 'ward-bed-panel-cho-xep' : undefined}");
    expect(src).toContain('id="ward-bed-panel-giuong"');
    expect(src).toContain('id="ward-bed-panel-cho-xep"');
    // dot-2828: panel ngoài id="ward-bed-panel" (focus chu kỳ
    // Thử lại) là region bọc, không phải panel tab dùng chung —
    // khóa đúng 1 id ngoài + 2 panel tab riêng ở trên.
    expect((src.match(/id="ward-bed-panel"/g) ?? []).length).toBe(1);
  });
});

describe('dot-2643 X-21 guard các chiều aria đã sạch ngoài Shell', () => {
  it('140 ô nhập/select/textarea đều có nhãn (bọc label, htmlFor hoặc aria-label; đo lại dot-2879)', () => {
    let total = 0;
    const unlabelled: string[] = [];
    for (const f of tsxFiles) {
      const src = read(f);
      const labelSpans: [number, number][] = [];
      const labelRe = /<label\b[\s\S]*?<\/label>/g;
      let lm: RegExpExecArray | null;
      while ((lm = labelRe.exec(src)) !== null) labelSpans.push([lm.index, lm.index + lm[0].length]);
      const htmlFors = new Set(
        // dot-2879: thêm dạng htmlFor={bienId} (StaffSignaturePreview
        // inputId) — nhãn thật có, parser cũ chỉ nhận chuỗi/template.
        [...src.matchAll(/htmlFor=(?:"([^"]+)"|\{`([^`]+)`\}|\{([A-Za-z_$][\w$]*)\})/g)].map(
          (m) => m[1] ?? m[2] ?? m[3],
        ),
      );
      for (const name of ['input', 'select', 'textarea']) {
        const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
        let m: RegExpExecArray | null;
        while ((m = re.exec(src)) !== null) {
          const { tag } = openTag(src, m.index);
          if (tag.includes('type="hidden"')) continue;
          total += 1;
          const wrapped = labelSpans.some(([a, b]) => a < m!.index && m!.index < b);
          const idm = tag.match(/\bid=(?:"([^"]+)"|\{`([^`]+)`\}|\{([A-Za-z_$][\w$]*)\})/);
          const idv = idm?.[1] ?? idm?.[2] ?? idm?.[3];
          const labelled =
            wrapped ||
            tag.includes('aria-label') ||
            tag.includes('aria-labelledby') ||
            (idv !== undefined &&
              [...htmlFors].some(
                (h) => h === idv || (h.includes('${') && h.split('${')[0] === idv.split('${')[0]),
              ));
          if (!labelled) unlabelled.push(`${f}: ${tag.slice(0, 80)}`);
        }
      }
    }
    expect(total).toBe(140); // dot-2879 đo lại (127 lúc dot-2643)
    expect(unlabelled).toEqual([]);
  });

  it('tham chiếu aria tĩnh trỏ id tồn tại; role có tên; tab/option có aria-selected', () => {
    const problems: string[] = [];
    for (const f of tsxFiles) {
      const src = read(f);
      const ids = new Set([...src.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
      for (const attr of ['aria-describedby', 'aria-controls', 'aria-labelledby']) {
        for (const m of src.matchAll(new RegExp(`${attr}="([^"]+)"`, 'g'))) {
          for (const ref of m[1].split(/\s+/)) {
            if (!ids.has(ref)) problems.push(`${f}: ${attr} -> ${ref}`);
          }
        }
      }
      const tagRe = /<[a-zA-Z][\w.]*/g;
      let m: RegExpExecArray | null;
      while ((m = tagRe.exec(src)) !== null) {
        const { tag } = openTag(src, m.index);
        const role = tag.match(/role="([^"]+)"/)?.[1];
        if (!role) continue;
        if (
          ['region', 'dialog', 'tree', 'listbox', 'tabpanel'].includes(role) &&
          !tag.includes('aria-label') &&
          !tag.includes('aria-labelledby')
        ) {
          problems.push(`${f}: role=${role} thiếu tên`);
        }
        if (['tab', 'option'].includes(role) && !tag.includes('aria-selected')) {
          problems.push(`${f}: role=${role} thiếu aria-selected`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('img có alt, không tabIndex dương, h1 đủ 69 page (67 trực tiếp + 2 ủy quyền)', () => {
    for (const f of tsxFiles) {
      const src = read(f);
      for (const { tag } of tagsOf(src, 'img')) expect(tag, f).toContain('alt=');
      expect(src, f).not.toMatch(/tabIndex=\{[1-9]/);
    }
    const pages = walk(join(appRoot, 'src/app'), 'page.tsx').filter(
      (p) => p.endsWith('/page.tsx') || p === 'src/app/page.tsx',
    );
    expect(pages).toHaveLength(69);
    const withoutH1 = pages.filter((p) => !read(p).includes('<h1'));
    expect(withoutH1.sort()).toEqual(['src/app/forbidden/page.tsx', 'src/app/login/page.tsx']);
    expect(read('src/components/LoginForm.tsx')).toContain('<h1');
    expect(read('src/app/forbidden.tsx')).toContain('<h1');
  });
});

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2556 (review86 X-21 residual r85): 8 khung overflow-x-auto cuối
 * ngoài Shell.tsx chưa keyboard region + 1 text-slate-400 contrast.
 *
 * Audit thật tại base 1e19576c6 (quét toàn src): 33 khung cuộn
 * ngang/overflow-auto trong tsx ngoài Shell, 8 khung chưa
 * tabIndex/role="region"/tên — page.tsx 2 (kết nối hệ thống, cách
 * dùng thuốc), VisitNumChart 2 (biểu đồ đường, bảng theo tháng),
 * ModuleButtonClient, RoleClient, SystemAppsClient, OrganizeLookup;
 * 1 text-slate-400 ModuleButtonClient (mã cơ sở, 2,56:1 < 4,5:1
 * WCAG 1.4.3). Khung overflow-y-auto danh sách checkbox/nút tới được
 * qua phần tử focusable bên trong (quyết dot-2552) không thuộc khóa
 * này. Residual Shell.tsx (parent, worker không đụng): aside
 * lg:overflow-y-auto điều hướng chính — link bên trong focusable,
 * không có overflow-x-auto thật (chỉ nhắc trong comment); parent
 * quyết có gắn region riêng hay không.
 *
 * Senior UI/UX tự approve (report r86 slice2): mẫu NHS/WCAG 2.2 như
 * dot-2542/2552 — region lấy tên caption/heading sẵn có + "(cuộn
 * ngang)", tabIndex 0, focus-visible toàn cục globals.css; mã cơ sở
 * phụ slate-400 -> slate-600 (7,58:1, vẫn phân cấp dưới nhãn
 * slate-700). Không đổi nhãn/cột/nghiệp vụ, không thêm chữ nhìn thấy.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory()
      ? tsxFiles(p)
      : name.endsWith('.tsx')
        ? [p]
        : [];
  });
}

function luminance(hex: string): number {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((x) =>
    x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot2556 X-21 khung cuộn ngang toàn src trừ Shell', () => {
  it('mọi overflow-x-auto/overflow-auto có tabIndex+role region+tên tiếng Việt', () => {
    const lacking: string[] = [];
    let total = 0;
    for (const f of tsxFiles(join(appRoot, 'src'))) {
      const rel = relative(appRoot, f);
      // Residual Shell.tsx của parent — ghi ở đầu file + ma trận a11y.
      if (rel.endsWith('/Shell.tsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/<div\b[^\n]*>/g)) {
        if (!/overflow-(?:x-)?auto/.test(m[0])) continue;
        total += 1;
        const named = /aria-(?:label|labelledby)=(?:\{[^}]+\}|"[^"]+")/.test(m[0]);
        if (!m[0].includes('tabIndex={0}') || !m[0].includes('role="region"') || !named) {
          lacking.push(`${rel}: ${m[0].replace(/\s+/g, ' ')}`);
        }
      }
    }
    expect(total).toBeGreaterThanOrEqual(32); // mẫu 3 bỏ 1 khung cuộn thừa
    expect(lacking).toEqual([]);
  });

  it('8 khung residual r85 có aria-label đúng ngữ cảnh caption/heading', () => {
    const labels: Array<[string, string[]]> = [
      [
        'src/app/page.tsx',
        [
          'aria-label="Bảng Kết quả kiểm tra kết nối hệ thống (cuộn ngang)"',
          'aria-label="Bảng Danh sách cách dùng thuốc (cuộn ngang)"',
        ],
      ],
      [
        'src/components/VisitNumChart.tsx',
        [
          'aria-label="Biểu đồ đường số lượng người khám 12 tháng (cuộn ngang)"',
          'aria-label="Bảng Số lượng người khám theo tháng (ngoại trú / nội trú) (cuộn ngang)"',
        ],
      ],
      [
        'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
        ['aria-label="Bảng Nút chức năng (cuộn ngang)"'],
      ],
      [
        'src/app/to-chuc/vai-tro/RoleClient.tsx',
        ['aria-label="Bảng Danh sách vai trò (cuộn ngang)"'],
      ],
      [
        'src/components/SystemAppsClient.tsx',
        ['aria-label="Bảng Danh sách ứng dụng hệ thống đã đăng ký (cuộn ngang)"'],
      ],
      [
        'src/app/to-chuc/OrganizeLookup.tsx',
        ['aria-label="Bảng Tra cứu cơ sở (cuộn ngang)"'],
      ],
    ];
    for (const [rel, expected] of labels) {
      const src = read(rel);
      for (const label of expected) expect(src, rel).toContain(label);
    }
  });
});

describe('dot2556 X-21 tương phản chữ toàn src trừ Shell', () => {
  it('không còn text slate/gray/zinc/neutral/stone 300/400; slate-600 đạt 4,5:1', () => {
    const hits: string[] = [];
    for (const f of tsxFiles(join(appRoot, 'src'))) {
      const rel = relative(appRoot, f);
      if (rel.endsWith('/Shell.tsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(
        /text-(?:slate|gray|zinc|neutral|stone)-(?:300|400)\b/g,
      )) {
        hits.push(`${rel}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
    // slate-400 #94a3b8 = 2,56:1 (fail AA), slate-600 #475569 =
    // 7,58:1 trên trắng (pass, vẫn nhạt hơn nhãn slate-700).
    expect(contrast('94a3b8', 'ffffff')).toBeLessThan(4.5);
    expect(contrast('475569', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(
      read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx'),
    ).toContain('<span className="text-slate-600">({o.code})</span>');
  });

  it('focus-visible toàn cục cho region bàn phím còn nguyên', () => {
    const css = read('src/app/globals.css');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('outline: 2px solid #003087');
  });
});

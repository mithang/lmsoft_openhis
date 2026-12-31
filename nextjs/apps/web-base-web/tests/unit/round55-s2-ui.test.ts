import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 55 S2 web-base-web — giao diện mẫu 3: thanh trên xanh
 * biển đậm #003087, menu ngang, trắng trong nghiêm túc, nội
 * dung trải hết màn hình, cấm chuyển màu và màu lạ.
 *
 * Khuyết hiển thị thật đã sửa (residual vòng 46 S2 ghi trung
 * thực, nay đóng): trạng thái tải/lỗi của gói giao diện dùng
 * chung hiện biểu tượng cảm xúc đồng hồ cát/tam giác cảnh báo
 * kèm chữ xám xanh slate, mô tả gom giữa tối đa 28rem, nút thử
 * lại của gói dùng chung; trạng thái rỗng trong bảng dùng chung
 * hiện biểu tượng tủ hồ sơ căn giữa. Lớp nhuộm globals.css chỉ
 * trả màu chữ slate về mẫu 3, không bỏ được biểu tượng cảm xúc.
 * Nay 8 nơi tải + 7 nơi lỗi qua Mau3States của cổng (trắng trải
 * hết chiều ngang, viền xám nhạt, vạch trái một xanh, đỏ chỉ
 * cho lỗi thật, vòng quay trang trí tắt khi giảm chuyển động,
 * nút thử lại 44px) và 11 vùng bọc bảng gắn mau3EmptyTableCls
 * để bỏ biểu tượng rỗng, căn trái trải hết chiều ngang.
 *
 * Residual trung thực: bảng dùng chung vẫn nằm trong gói giao
 * diện ngoài phạm vi slice (đầu bảng/chữ slate đã được
 * globals.css trả mẫu 3 từ các vòng trước); trạng thái rỗng chỉ
 * bị lớp tại nơi dùng che biểu tượng và trả căn trái, cấu trúc
 * gốc vẫn của gói dùng chung. Chưa kiểm trực tiếp trên trình
 * duyệt trong slice này — web-checker xác nhận máy tính và
 * điện thoại sau khi parent hợp nhất; lớp chọn trạng thái rỗng
 * đã được Tailwind sinh CSS thật kiểm chứng ngoài test này.
 */
const SRC = join(process.cwd(), 'src');
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const files = tsxFiles(SRC).map((full) => ({
  rel: relative(process.cwd(), full),
  code: strip(readFileSync(full, 'utf8')),
}));

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 55 S2 — trạng thái tải/lỗi/rỗng mẫu 3, không biểu tượng cảm xúc', () => {
  it('không nơi nào còn nhập trạng thái tải/lỗi/rỗng của gói dùng chung, không biểu tượng cảm xúc trong mã', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(
        /import\s*\{[^}]*\b(?:LoadingState|ErrorState|EmptyState)\b[^}]*\}\s*from\s*'@his-next\/ui-web'/,
      );
      expect(code, rel).not.toMatch(/[\u{1F000}-\u{1FAFF}⚠⏳🗂]/u);
      expect(code, rel).not.toMatch(/gradient/i);
    }
  });

  it('cả 8 nơi tải và 7 nơi lỗi đều qua Mau3States của cổng', () => {
    const loading = files.filter((f) => f.code.includes('<LoadingState'));
    const error = files.filter((f) => f.code.includes('<ErrorState'));
    expect(loading.map((f) => f.rel).sort()).toEqual([
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
      'src/app/login/page.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/components/ChargeFeeBrowse.tsx',
      'src/components/ServerPagedBrowse.tsx',
    ]);
    expect(error.map((f) => f.rel).sort()).toEqual([
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/components/ChargeFeeBrowse.tsx',
      'src/components/ServerPagedBrowse.tsx',
    ]);
    const total = (list: typeof files, tag: string) =>
      list.reduce((sum, f) => sum + (f.code.match(new RegExp(`<${tag}\\b`, 'g')) ?? []).length, 0);
    expect(total(loading, 'LoadingState')).toBe(8);
    expect(total(error, 'ErrorState')).toBe(7);
    for (const f of loading) {
      expect(f.code, f.rel).toContain('Mau3LoadingState as LoadingState');
      expect(f.code, f.rel).toContain("from '@/components/Mau3States'");
    }
    for (const f of error) {
      expect(f.code, f.rel).toContain('Mau3ErrorState as ErrorState');
    }
  });

  it('Mau3States: trắng full chiều ngang, vạch một xanh, đỏ chỉ cho lỗi, ngữ nghĩa giữ nguyên', () => {
    const code = strip(read('src/components/Mau3States.tsx'));
    expect(code).toContain('role="status"');
    expect(code).toContain('aria-live="polite"');
    expect(code).toContain('role="alert"');
    expect(code).toContain("label = 'Đang tải…'");
    expect(code).toContain("title = 'Đã xảy ra lỗi'");
    expect(code).toContain('Thử lại');
    expect(code).toContain('w-full min-w-0 max-w-none');
    expect(code).toContain('bg-white');
    expect(code).toContain('border-[#d8dde0]');
    expect(code).toContain('border-l-4 border-l-[#003087]');
    expect(code).toContain('border-l-4 border-l-red-700');
    expect(code).toContain('shadow-none');
    expect(code).toContain('animate-spin');
    expect(code).toContain('motion-reduce:animate-none');
    expect(code).toContain('min-h-[44px] min-w-[44px]');
    expect(code).not.toMatch(/\bmx-auto\b/);
    expect(code).not.toMatch(/\bmax-w-md\b/);
    expect(code).not.toMatch(/\btext-slate-/);
    // Chỉ các màu mẫu 3 trong mã thật: một xanh, xám, đỏ lỗi.
    const hexes = new Set(
      [...code.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    expect([...hexes].sort()).toEqual([
      '#003087',
      '#212b32',
      '#768692',
      '#d0d7de',
      '#d8dde0',
      '#f0f4f5',
    ]);
    // Chữ tối, chữ lỗi đỏ và chữ nút xanh trên nền trắng đều đạt AA.
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991b1b', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
  });

  it('cả 11 vùng bọc bảng dùng chung đều gắn lớp bỏ biểu tượng rỗng, căn trái full chiều ngang', () => {
    const code = strip(read('src/components/Mau3States.tsx'));
    expect(code).toContain('[&_[role=status]>span:first-child]:hidden');
    expect(code).toContain('[&_[role=status]]:!items-start');
    expect(code).toContain('[&_[role=status]]:!text-left');
    expect(code).toContain('[&_[role=status]]:!px-4');
    expect(code).toContain('[&_[role=status]_p]:!max-w-none');

    const tables = files.filter((f) => f.code.includes('<AppTable'));
    expect(tables.map((f) => f.rel).sort()).toEqual([
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/app/page.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/components/ChargeFeeBrowse.tsx',
      'src/components/DiagnoseLookup.tsx',
      'src/components/OrgsClient.tsx',
      'src/components/ServerPagedBrowse.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/VisitNumChart.tsx',
    ]);
    const appTables = tables.reduce(
      (sum, f) => sum + (f.code.match(/<AppTable\b/g) ?? []).length,
      0,
    );
    expect(appTables).toBe(11);
    for (const f of tables) {
      expect(f.code, f.rel).toContain('mau3EmptyTableCls');
      // Nhập một lần, dùng ít nhất một lần tại vùng bọc bảng.
      expect((f.code.match(/mau3EmptyTableCls/g) ?? []).length, f.rel).toBeGreaterThanOrEqual(2);
    }
    // Trang chủ có hai bảng nên dùng lớp hai lần ngoài dòng nhập.
    const home = tables.find((f) => f.rel === 'src/app/page.tsx');
    expect((home?.code.match(/mau3EmptyTableCls/g) ?? []).length).toBe(3);
  });
});

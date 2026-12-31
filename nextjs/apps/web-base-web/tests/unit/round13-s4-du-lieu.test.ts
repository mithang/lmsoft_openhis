import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 13 slice S4 web-base-web: premium ocean + tiếng Việt có dấu cho
 * dữ liệu cơ bản / danh mục thuốc / danh mục thu phí +
 * ChargeFeeBrowse/DiagnoseLookup. Khóa khoảng trống đo được trên nền
 * fcb9e9ebb: ring focus trong suốt rgb(18 131 195/0,4–0,55) chỉ đạt
 * 1,57–2,09:1 trên trắng (dưới ngưỡng 3:1 của chỉ báo focus, vòng 12
 * S2 đã sửa ở component dùng chung nhưng sót ở phạm vi này), nhãn
 * eyebrow/hướng dẫn text-xs, ô tìm kiếm chưa type=search, chưa có nút
 * xóa từ khóa ở thu phí/chẩn đoán, lỗi bác sĩ theo chức vụ chưa có
 * thử lại tại chỗ. Không đổi logic/API/action/data-testid cũ.
 * Vòng 52 S1: tiêu đề cũ còn ghi tên mẫu cũ và kiểu đếm cũ
 * trong khi mẫu 3 đã đổi đếm thành chữ thường và ring thành outline
 * đặc #003087 — cập nhật tiêu đề theo thực tế, khóa đúng số tệp
 * phạm vi (33 tệp: 31 tsx trong 3 thư mục + 2 component) để tệp mới
 * lọt phạm vi mà chưa rà ring/màu sẽ đỏ thay vì fail-soft qua
 * chuỗi nối toàn phạm vi.
 */
const read = (p: string) => readFileSync(p, 'utf8');
const client = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const hero = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
const strip = read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const fee = read('src/components/ChargeFeeBrowse.tsx');
const diag = read('src/components/DiagnoseLookup.tsx');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}
const scopeFiles = [
  ...tsxFiles('src/app/du-lieu-co-ban'),
  ...tsxFiles('src/app/danh-muc-thuoc'),
  ...tsxFiles('src/app/danh-muc-thu-phi'),
  'src/components/ChargeFeeBrowse.tsx',
  'src/components/DiagnoseLookup.tsx',
];
const scope = scopeFiles.map(read).join('\n');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrastOnWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

describe('vòng 13 S4 ring/outline focus đặc mẫu 3, không còn ring trong suốt (cập nhật vòng 38 S4, vòng 52 S1)', () => {
  it('toàn phạm vi đúng 33 tệp, từng tệp 0 ring trong suốt, 0 teal/amber/cầu vồng', () => {
    expect(scopeFiles).toHaveLength(33);
    for (const file of scopeFiles) {
      const src = read(file);
      expect(src, file).not.toContain('rgb(18_131_195/');
      expect(src, file).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia)-[0-9]/);
    }
    expect(scope).not.toContain('rgb(18_131_195/');
  });

  it('outline/ring đặc #003087 đạt AA trên trắng ở cả ba component', () => {
    expect(contrastOnWhite('003087')).toBeGreaterThanOrEqual(4.5);
    for (const src of [client, tabs, link]) {
      expect(src).toContain('focus-visible:outline-[#003087]');
      expect(src).not.toContain('var(--his-ocean-');
      expect(src).not.toContain('gradient');
    }
    expect(client).toContain('focus:ring-2 focus:ring-[#003087]');
  });

  it('eyebrow xanh + hướng dẫn nhanh text-sm, giới thiệu đầu trang text-base', () => {
    expect(hero).toContain('text-xs font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(hero).toContain('mt-3 w-full text-base leading-relaxed text-[#4c6272]');
    expect(strip).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(strip).toContain('Cách dùng nhanh');
    expect(link).toContain('px-3 py-1 text-sm font-medium');
  });
});

describe('vòng 13 S4 tìm kiếm + trạng thái', () => {
  it('ô tìm kiếm type=search, không tự điền, phím Enter tìm kiếm', () => {
    for (const src of [client, fee, diag]) {
      expect(src).toContain('type="search"');
      expect(src).toContain('autoComplete="off"');
      expect(src).toContain('enterKeyHint="search"');
    }
  });

  it('thu phí: nút xóa từ khóa tải lại toàn bộ, đếm chữ thường tabular-nums, aria-pressed nhóm đang xem', () => {
    expect(fee).toContain('data-testid="charge-category-clear"');
    expect(fee).toContain("void fetchCategories('')");
    expect(fee).toContain('Xóa từ khóa');
    expect(fee).toContain('aria-pressed={active}');
    expect(fee).toContain('data-testid="charge-category-count"');
    // Mẫu 3: đếm là chữ thường tabular-nums, không viên thuốc.
    expect(fee).toContain('text-sm font-semibold tabular-nums text-[#1f2a33]');
  });

  it('chẩn đoán: nút xóa từ khóa đặt lại trang 1, lỗi vạch trái đỏ, đếm tổng số', () => {
    expect(diag).toContain('data-testid="chan-doan-clear-search"');
    expect(diag).toContain("setAppliedQ('')");
    expect(diag).toContain('border-l-4 border-l-red-700');
    expect(diag).toContain('data-testid="chan-doan-total"');
    expect(diag).toContain('Thử tải lại');
  });

  it('bác sĩ theo chức vụ: lỗi có thử lại tại chỗ như mẫu dot-3397', () => {
    expect(duty).toContain('onRetry={() => setReloadSeq((n) => n + 1)}');
    expect(duty).toContain('}, [dutyCode, reloadSeq]);');
    expect(duty).toContain('Không tải được danh sách bác sĩ');
  });

  it('giữ nguyên API/data-testid cũ và tiếng Việt có dấu', () => {
    expect(fee).toContain('/api/danh-muc/nhom-thu-phi-manage');
    expect(diag).toContain('/api/danh-muc/chan-doan');
    expect(client).toContain('Tổng số:');
    expect(client).toContain('Trang trước');
    expect(fee).toContain('nhóm thu phí thật.`}');
    expect(diag).toContain('Tìm theo mã hoặc tên chẩn đoán');
  });
});

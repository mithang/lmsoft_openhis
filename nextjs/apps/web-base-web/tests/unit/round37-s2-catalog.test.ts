import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S2 web-base-web — họ danh mục dùng chung sang mẫu 3:
 * trắng chủ đạo, một xanh duy nhất #003087, viền xám mỏng #D0D7DE,
 * phẳng nghiêm túc, nội dung rộng hết màn hình. Chỉ trình bày:
 * giữ nguyên export, logic tải/lọc/phân trang, dữ liệu và
 * data-testid. Không sửa các tệp ngoài phạm vi được giao.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const files: Record<string, string> = {
  hero: read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx'),
  shell: read('src/app/du-lieu-co-ban/CatalogPageShell.tsx'),
  client: read('src/app/du-lieu-co-ban/CatalogClient.tsx'),
  strip: read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx'),
};
const all = Object.values(files).join('\n');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 37 S2 — danh mục mẫu 3 trắng/xanh duy nhất', () => {
  it('hết lớp màu cũ trong cả bốn tệp được giao', () => {
    for (const [name, src] of Object.entries(files)) {
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(/ocean/i);
      expect(src, name).not.toContain('his-shadow');
      expect(src, name).not.toContain('rounded-2xl');
      expect(src, name).not.toMatch(
        /#(?:073B5C|0A4D73|0A5C8C|1283C3|9CCFE8|7FC3E6|EAF4FA|DCEEF7|F4F9FC|00215C)/i,
      );
    }
  });

  it('bảng màu chỉ còn một xanh #003087 cùng trắng/xám mẫu 3', () => {
    const hexes = new Set(
      [...all.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase()),
    );
    expect([...hexes].sort()).toEqual(
      ['#003087', '#212B32', '#4C6272', '#768692', '#D0D7DE', '#F0F4F5'].sort(),
    );
    expect(all).toContain('bg-white');
    expect(all).toContain('border-[#D0D7DE]');
    expect(all).toContain('shadow-none');
  });

  it('đầu trang là header trắng phẳng, giữ tên export và data-testid', () => {
    expect(files.hero).toContain('export function PremiumCatalogHero({');
    expect(files.hero).toContain('export function PremiumCatalogCard({');
    expect(files.hero).toContain(
      'mb-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-6',
    );
    expect(files.hero).toContain(
      'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5',
    );
    expect(files.hero).toContain('data-testid={titleTestId}');
    expect(files.hero).toContain('data-testid={noteTestId}');
    expect(files.hero).toContain('min-h-[44px]');
    expect(files.hero).not.toContain('max-w-3xl');
    expect(files.shell).toContain('<PremiumCatalogHero');
    expect(files.shell).toContain('note="Phần ghi ở mục quản trị bên dưới."');
    expect(files.shell).toContain('noteTestId="readonly-note"');
    expect(files.shell).toContain('<PremiumCatalogCard label={title}>{children}</PremiumCatalogCard>');
  });

  it('bảng danh mục + dải hướng dẫn trắng phẳng, rộng hết màn hình', () => {
    expect(files.client).toContain('className="w-full min-w-0 max-w-none"');
    expect(files.client).toContain(
      'mb-4 flex w-full flex-wrap items-end gap-2 rounded-sm border border-[#D0D7DE] bg-white p-3 shadow-none sm:p-4',
    );
    expect(files.client).toContain(
      'w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white shadow-none',
    );
    expect(files.strip).toContain('export function PremiumGuideStrip({');
    expect(files.strip).toContain(
      'mb-5 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-4 shadow-none sm:p-5',
    );
    expect(files.strip).toContain('bg-[#003087] text-sm font-bold text-white');
    expect(files.strip).toContain('Cách dùng nhanh');
    expect(files.strip).toContain('role="note"');
  });

  it('giữ nguyên logic tải, lọc, phân trang và chọn dòng', () => {
    expect(files.client).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(files.client).toContain('extractCatalogRows(body)');
    expect(files.client).toContain('if (next < 1 || next > totalPages) return;');
    expect(files.client).toContain('aria-disabled={safePage <= 1}');
    expect(files.client).toContain('aria-disabled={safePage >= totalPages}');
    expect(files.client).toContain('data-testid={`${testId}-search`}');
    expect(files.client).toContain('data-testid={`${testId}-count`}');
    expect(files.client).toContain('data-testid={`${testId}-table`}');
    expect(files.client).toContain('Tổng số: {filtered.length} / {rows.length} dòng');
    expect(files.client).toContain('onClick={() => onSelectRow(r)}');
    expect(files.strip).toContain('{steps.map((step, index) => (');
    expect(files.strip).toContain('{emptyHint}');
  });

  it('tương phản chữ trên trắng đạt AA', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212B32', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});

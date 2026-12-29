import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3332 FIX PREMIUM (cơ sở tích hợp ca262fd8b, web-checker phụ):
// 1) header bảng Khoa/Phòng (CatalogClient, client riêng ngoài
//    BaseCrud) gradient nhạt -> đậm chữ trắng như BaseCrudClient;
// 2) input/select đo live 44-46px -> sàn cao thật >= 48px toàn
//    portal trong globals.css, không hạ ô premium 52/56px;
// 3) thanh Lưu/Hủy dính đáy phân quyền che chú giải desktop ->
//    padding-bottom nội dung .pq-form đủ cao hơn thanh dính.
// Chỉ trình bày: không đổi chức năng/API/validate.
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const catalog = read('src/components/CatalogClient.tsx');
const crud = read('src/components/BaseCrudClient.tsx');
const globals = read('src/app/globals.css');
const pqCss = read('src/app/to-chuc/phan-quyen/phan-quyen-premium.css');

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3332 header CatalogClient đậm như BaseCrud', () => {
  it('gradient đậm #073B5C->#0A4D73 chữ trắng, viền xanh biển, sticky giữ nguyên', () => {
    // Cùng cặp màu header BaseCrudClient đang dùng.
    expect(crud).toContain('background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff');
    expect(catalog).toContain(
      '.bh-catalog3292 thead th{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff',
    );
    expect(catalog).toContain('font-weight:800;letter-spacing:.055em');
    expect(catalog).toContain('border-bottom:2px solid #0A5C8C');
    expect(catalog).toContain('.bh-catalog3292 thead th:first-child{border-top-left-radius:1rem}');
    expect(catalog).toContain('.bh-catalog3292 thead th:last-child{border-top-right-radius:1rem}');
    // Gradient nhạt cũ không còn ở header (vẫn còn ở hover/count pill).
    expect(catalog).not.toContain('thead th{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,#f0fdfa');
    expect(catalog).not.toContain('color:#134e4a;font-size:.75rem');
  });

  it('chữ trắng tương phản AA trên cả hai đầu gradient; in/forced-colors đọc được', () => {
    expect(contrast('#ffffff', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(catalog).toContain(
      '@media (forced-colors:active){.bh-catalog3292 thead th{background:Canvas;color:CanvasText;box-shadow:none}}',
    );
    expect(catalog).toContain(
      '@media print{.bh-catalog3292 thead th{background:#fff;color:#000;border-bottom:1px solid #000;box-shadow:none}}',
    );
  });

  it('không đổi chức năng CatalogClient: API/tìm kiếm/phân trang giữ nguyên', () => {
    expect(catalog).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(catalog).toContain('data-testid={`${testId}-search`}');
    expect(catalog).toContain('Trang trước');
    expect(catalog).toContain('Trang sau');
  });
});

describe('dot-3332 input/select cao thật >= 48px', () => {
  const block = globals.slice(globals.indexOf('dot-3332 (FIX PREMIUM'));

  it('rule cuối globals: input/select min-height 48px, thắng utility 44px', () => {
    expect(block).toContain("input:not([type='checkbox']):not([type='radio']):not([type='hidden'])");
    expect(block).toContain("body select:not(.sr-only)");
    expect(block).toContain('min-height: 48px;');
    // Đứng sau his-input 44px và sàn base 44px để là lớp quyết định.
    expect(globals.indexOf('dot-3332 (FIX PREMIUM')).toBeGreaterThan(
      globals.indexOf(':where(.his-input)'),
    );
    // Sàn 44px cũ (button/nhãn checkbox) giữ nguyên, không bị xóa.
    expect(globals).toContain('min-height: 44px;');
  });

  it('loại trừ ô tích/ẩn và ô premium cao hơn sàn (52/56px không bị hạ)', () => {
    expect(block).toContain("[type='range']");
    expect(block).toContain(":not([type='color'])");
    expect(block).toContain(':not(.sr-only)');
    expect(block).toContain(':not(.his-input-premium)');
    expect(block).toContain(':not(.pq-select)');
    // Chiều cao riêng của hai lớp premium vẫn còn trong CSS gốc.
    expect(globals).toMatch(/\.his-input-premium \{\s*\n\s*min-height: 56px;/);
    expect(pqCss).toMatch(/\.pq-select \{[\s\S]*?min-height: 3\.25rem;/);
  });
});

describe('dot-3332 thanh dính phân quyền không che chú giải', () => {
  it('padding-bottom .pq-form 8rem desktop, 11rem điện thoại', () => {
    expect(pqCss).toMatch(/\.pq-form \{\s*\n\s*display: grid;\s*\n\s*gap: 1\.25rem;[\s\S]*?padding-bottom: 8rem;/);
    const mobile = pqCss.slice(pqCss.indexOf('@media (max-width: 639px)'));
    expect(mobile).toMatch(/\.pq-form \{\s*\n\s*padding-bottom: 11rem;/);
    expect(pqCss).not.toContain('padding-bottom: 0.5rem;');
  });

  it('thanh dính giữ nguyên vị trí/nút; chú giải giữ nguyên', () => {
    expect(pqCss).toMatch(/\.pq-actions \{\s*\n\s*position: sticky;\s*\n\s*bottom: 0\.75rem;/);
    expect(pqCss).toContain('.pq-legend {');
    expect(pqCss).toContain('.pq-btn-save {');
    expect(pqCss).toContain('.pq-btn-cancel {');
  });
});

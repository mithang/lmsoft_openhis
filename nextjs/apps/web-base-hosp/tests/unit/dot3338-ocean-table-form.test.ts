import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3338 — OCEAN bảng/form, cơ sở 90004c532.
 * Chỉ BaseCrudClient + CatalogClient: palette xanh biển điềm đạm
 * thay màu chủ đạo cũ/gradient rực — header #003087->#003087 chữ
 * trắng, zebra trắng/#F4F9FC, hover xanh biển rất nhạt #E8F3F9,
 * nút chính đặc #003087, focus ring xanh biển, badge trạng thái
 * điềm đạm (xanh lá chỉ trạng thái đang dùng/Có). Giữ nguyên
 * bảng/form premium, input 48px, chức năng/API/testid/aria.
 * Tương phản chữ/nền chính đạt WCAG AA (>= 4.5).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const crud = read('src/components/BaseCrudClient.tsx');
const catalog = read('src/components/CatalogClient.tsx');
const count = (s: string, sub: string) => s.split(sub).length - 1;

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

// Mẫu 3: cấm cả amber/green hiển thị + hex hổ phách/xanh lá.
const OLD_PALETTE =
  /(?:teal|emerald|amber|green)-\d+|#0f766e|#14b8a6|#10b981|#5eead4|#99f6e4|#ccfbf1|#f0fdfa|#115e59|#0d5c55|#123a52|#fffbeb|#fef3c7|#fde68a|#92400e|#78350f|#f59e0b|#b45309|#ecfdf5|#a7f3d0|#065f46|#047857|#059669|rgb\(13 148 136|rgb\(20 184 166|rgb\(15 118 110/i;

describe('dot-3338 ocean bảng/form BaseCrudClient', () => {
  it('header xanh biển đậm #003087->#003087 chữ trắng, sticky giữ nguyên', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table thead th{position:sticky;top:0;z-index:3');
    expect(crud).toContain('background:#edf2f3;color:#212b32');
    expect(crud).not.toContain('linear-gradient');
    expect(crud).toContain('border-bottom:2px solid #003087');
    expect(crud).toContain('font-weight:700');
  });

  it('zebra trắng/#F4F9FC, hover xanh biển rất nhạt, focus/đã chọn rõ', () => {
    expect(crud).toContain('tbody tr:nth-child(odd){background:#fff}');
    expect(crud).toContain('tbody tr:nth-child(even){background:#f8fafa}');
    expect(crud).toContain('tbody tr:hover{background:#f0f4f5;box-shadow:inset 3px 0 0 #003087}');
    expect(crud).toContain('tbody tr:focus-within{background:#f0f4f5');
    expect(crud).toContain('tr:has(>td input[type="checkbox"]:checked){background:#e8f1f8');
  });

  it('nút chính/thêm mới đặc #003087, input 48px focus ring xanh biển', () => {
    expect(count(crud, 'bg-[#003087] px-5 py-2.5')).toBe(2);
    expect(count(crud, 'hover:bg-[#00215c]')).toBe(2);
    expect(crud).toContain(
      "'min-h-[48px] w-full min-w-0 border border-[#768692] bg-white px-3 py-2.5",
    );
    expect(crud).toContain('caret-[#003087]');
    expect(crud).toContain('focus-visible:outline-[#ffdd00]');
    expect(crud).toContain('.bh-field:focus-within{border-color:#212b32');
    expect(count(crud, 'accent-[#003087]')).toBe(8);
  });

  it('badge điềm đạm: xanh lá chỉ đang dùng, ngừng dùng hổ phách nhạt, không gradient', () => {
    expect(crud).toContain('<span className={badgeOnCls}>Đang dùng (1)</span>');
    expect(crud).toContain('<span className={badgeOffCls}>Ngừng dùng (0)</span>');
    expect(crud).toContain('border:1px solid #d8dde0;background:#fff');
    expect(crud).toContain('.bh-badge-off::before{background:#768692}');
    expect(crud).not.toContain('.bh-badge-on{background:linear-gradient');
    expect(crud).not.toContain('.bh-badge-off{background:linear-gradient');
  });

  it('không còn màu chủ đạo cũ/gradient rực; chức năng/API giữ nguyên', () => {
    expect(crud).not.toMatch(OLD_PALETTE);
    expect(crud).toContain('onClick={applySearch}');
    expect(crud).toContain('onClick={openAdd}');
    expect(crud).toContain('onClick={() => void submitForm()}');
    expect(crud).toContain('void load(p, appliedKeyword, appliedSearch)');
    expect(crud).toContain('data-testid="base-crud-count"');
    expect(crud).not.toContain('globals.css');
  });
});

describe('dot-3338 ocean bảng/form CatalogClient', () => {
  it('header/zebra/hover cùng palette xanh biển như BaseCrudClient', () => {
    expect(catalog).toContain(
      '.bh-catalog3292 thead th{position:sticky;top:0;z-index:2;background:#003087;color:#fff',
    );
    expect(catalog).toContain('tbody tr:nth-child(odd){background:#fff}');
    expect(catalog).toContain('tbody tr:nth-child(even){background:#F4F9FC}');
    expect(catalog).toContain(
      'tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #003087}',
    );
  });

  it('ô tìm 48px focus ring xanh biển, nút đang chọn đặc #003087', () => {
    expect(catalog).toContain('className="min-h-[48px] w-full min-w-0 rounded-xl');
    expect(catalog).toContain('caret-[#003087]');
    expect(catalog).toContain('focus:border-[#003087] focus:ring-4 focus:ring-[#003087]/20');
    expect(catalog).toContain(
      "'border-[#003087] bg-[#003087] text-white",
    );
    expect(catalog).toContain('hover:bg-[#00215C]');
    expect(catalog).toContain('focus-visible:ring-[#003087]/25');
  });

  it('badge Có/Không điềm đạm, không màu chủ đạo cũ, API giữ nguyên', () => {
    expect(catalog).toContain('.bh-catalog3292 .bh-badge-on{background:#E8F3F9;border-color:#B9D6E6;color:#003087}');
    expect(catalog).toContain('.bh-catalog3292 .bh-badge-off{background:#F1F5F9;border-color:#CBD5E1;color:#475569}');
    expect(catalog).not.toMatch(OLD_PALETTE);
    expect(catalog).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(catalog).toContain('data-testid={`${testId}-search`}');
    expect(catalog).toContain('Trang trước');
    expect(catalog).toContain('Trang sau');
  });
});

describe('dot-3338 tương phản AA palette ocean', () => {
  it('chữ trắng trên header/nút chính và chữ badge đạt AA', () => {
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#00215C')).toBeGreaterThanOrEqual(4.5);
    // Badge Có/Không mẫu 3: xanh biển đậm/slate trên nền nhạt.
    expect(contrast('#003087', '#E8F3F9')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#475569', '#F1F5F9')).toBeGreaterThanOrEqual(4.5);
    // Chữ thân bảng (slate-800) trên zebra/hover.
    expect(contrast('#1e293b', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1e293b', '#E8F3F9')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });
});

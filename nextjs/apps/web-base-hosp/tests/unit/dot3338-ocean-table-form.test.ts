import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3338 — OCEAN bảng/form, cơ sở 90004c532.
 * Chỉ BaseCrudClient + CatalogClient: palette xanh biển điềm đạm
 * thay màu chủ đạo cũ/gradient rực — header #073B5C->#0A4D73 chữ
 * trắng, zebra trắng/#F4F9FC, hover xanh biển rất nhạt #E8F3F9,
 * nút chính đặc #0A5C8C, focus ring xanh biển, badge trạng thái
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

const OLD_PALETTE =
  /(?:teal|emerald)-\d+|#0f766e|#14b8a6|#10b981|#5eead4|#99f6e4|#ccfbf1|#f0fdfa|#115e59|#0d5c55|#123a52|rgb\(13 148 136|rgb\(20 184 166|rgb\(15 118 110/i;

describe('dot-3338 ocean bảng/form BaseCrudClient', () => {
  it('header xanh biển đậm #073B5C->#0A4D73 chữ trắng, sticky giữ nguyên', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table thead th{position:sticky;top:0;z-index:3');
    expect(crud).toContain('background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff');
    expect(crud).toContain('border-bottom:2px solid #0A5C8C');
    expect(crud).toContain('font-weight:800;letter-spacing:.055em;text-transform:uppercase');
  });

  it('zebra trắng/#F4F9FC, hover xanh biển rất nhạt, focus/đã chọn rõ', () => {
    expect(crud).toContain('tbody tr:nth-child(odd){background:#fff}');
    expect(crud).toContain('tbody tr:nth-child(even){background:#F4F9FC}');
    expect(crud).toContain('tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #0A5C8C}');
    expect(crud).toContain('tbody tr:focus-within{background:#DDECF5');
    expect(crud).toContain('tr:has(>td input[type="checkbox"]:checked){background:#CFE6F2');
  });

  it('nút chính/thêm mới đặc #0A5C8C, input 48px focus ring xanh biển', () => {
    expect(count(crud, 'rounded-xl bg-[#0A5C8C] px-6 py-2.5')).toBe(2);
    expect(count(crud, 'hover:bg-[#084A73]')).toBe(2);
    expect(crud).toContain(
      "'min-h-[48px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-2.5",
    );
    expect(crud).toContain('caret-[#0A5C8C]');
    expect(crud).toContain(
      'focus-visible:border-[#0A5C8C] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/20',
    );
    expect(crud).toContain('.bh-field:focus-within{border-color:#0A5C8C');
    expect(crud).toContain('box-shadow:0 0 0 4px rgb(10 92 140/.16)');
    expect(count(crud, 'accent-[#0A5C8C]')).toBe(8);
  });

  it('badge điềm đạm: xanh lá chỉ đang dùng, ngừng dùng hổ phách nhạt, không gradient', () => {
    expect(crud).toContain('<span className={badgeOnCls}>Đang dùng (1)</span>');
    expect(crud).toContain('<span className={badgeOffCls}>Ngừng dùng (0)</span>');
    expect(crud).toContain('.bh-badge-on{background:#EAF6EE;border-color:#A9D6B5;color:#166534}');
    expect(crud).toContain('.bh-badge-off{background:#FBF3E4;border-color:#E3CDA3;color:#9A3412}');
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
      '.bh-catalog3292 thead th{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff',
    );
    expect(catalog).toContain('tbody tr:nth-child(odd){background:#fff}');
    expect(catalog).toContain('tbody tr:nth-child(even){background:#F4F9FC}');
    expect(catalog).toContain(
      'tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #0A5C8C}',
    );
  });

  it('ô tìm 48px focus ring xanh biển, nút đang chọn đặc #0A5C8C', () => {
    expect(catalog).toContain('className="min-h-[48px] w-full min-w-0 rounded-xl');
    expect(catalog).toContain('caret-[#0A5C8C]');
    expect(catalog).toContain('focus:border-[#0A5C8C] focus:ring-4 focus:ring-[#0A5C8C]/20');
    expect(catalog).toContain(
      "'border-[#0A5C8C] bg-[#0A5C8C] text-white",
    );
    expect(catalog).toContain('hover:bg-[#084A73]');
    expect(catalog).toContain('focus-visible:ring-[#0A5C8C]/25');
  });

  it('badge Có/Không điềm đạm, không màu chủ đạo cũ, API giữ nguyên', () => {
    expect(catalog).toContain('.bh-badge-on{background:#EAF6EE;border-color:#A9D6B5;color:#166534}');
    expect(catalog).toContain('.bh-badge-off{background:#FBF3E4;border-color:#E3CDA3;color:#9A3412}');
    expect(catalog).not.toMatch(OLD_PALETTE);
    expect(catalog).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(catalog).toContain('data-testid={`${testId}-search`}');
    expect(catalog).toContain('Trang trước');
    expect(catalog).toContain('Trang sau');
  });
});

describe('dot-3338 tương phản AA palette ocean', () => {
  it('chữ trắng trên header/nút chính và chữ badge đạt AA', () => {
    expect(contrast('#ffffff', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#084A73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#166534', '#EAF6EE')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#9A3412', '#FBF3E4')).toBeGreaterThanOrEqual(4.5);
    // Chữ thân bảng (slate-800) trên zebra/hover.
    expect(contrast('#1e293b', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1e293b', '#E8F3F9')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#073B5C', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });
});

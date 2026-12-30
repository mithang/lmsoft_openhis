import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3292 — premium redesign slice D (CRUD/table/form), cơ sở
 * V2.2 aede682b5. Chỉ sửa BaseCrudClient.tsx + CatalogClient.tsx:
 * toolbar card, search/filter rõ, header bảng sticky + gradient
 * nhẹ, zebra + hover, badge trạng thái, pagination bar, form
 * panel đẹp, phân cấp nút primary/thêm mới/secondary/danger,
 * input focus ring, validation rõ. Style tự chứa scope
 * .bh-crud3292/.bh-catalog3292, không sửa globals/Shell, không
 * đổi API/logic/validation/POST. Tiếng Việt có dấu, bảng cuộn
 * trong container (mobile không tràn trang), vùng bấm >=44px.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const crud = read('src/components/BaseCrudClient.tsx');
const catalog = read('src/components/CatalogClient.tsx');
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('dot-3292 BaseCrudClient premium', () => {
  it('style tự chứa scope .bh-crud3292, toolbar/panel/pagination card', () => {
    expect(crud).toContain('const premiumCrudCss');
    expect(crud).toContain('<style>{premiumCrudCss}</style>');
    expect(crud).toContain('bh-crud3292 mt-4 min-w-0 w-full max-w-full border border-[#d8dde0] bg-white');
    expect(count(crud, 'bh-toolbar mt-4 flex flex-wrap items-end gap-3')).toBe(2);
    expect(count(crud, 'bh-panel mt-4 w-full border border-[#d8dde0] bg-white')).toBe(5);
    expect(count(crud, 'bh-pagination mt-3 flex flex-wrap')).toBe(2);
    expect(crud).toContain('bh-count-pill');
    // Không kéo globals/Shell vào component.
    expect(crud).not.toContain('globals.css');
    expect(crud).not.toContain("from '@/components/Shell'");
  });

  it('bảng: đầu xám nhạt dính, zebra + hover, cuộn trong container', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table thead th{position:sticky;top:0');
    // Mẫu 3: đầu bảng xám rất nhạt, chữ đen, gạch dưới xanh đậm.
    expect(crud).toContain('background:#edf2f3;color:#212b32');
    expect(crud).toContain('border-bottom:2px solid #003087');
    expect(crud).toContain('tbody tr:nth-child(even){background:#f8fafa}');
    expect(crud).toContain('tbody tr:hover{background:#f0f4f5');
    expect(crud).toContain('tr:has(>td input[type="checkbox"]:checked)');
    expect(count(crud, 'bh-table-wrap mt-4 w-full max-w-full overflow-auto')).toBe(2);
    expect(crud).toContain('.bh-table-wrap{max-height:min(72vh,760px)');
    expect(crud).toContain('min-w-[560px]');
    expect(crud).toContain('@media (max-width:640px)');
    expect(crud).toContain('prefers-reduced-motion');
  });

  it('badge trạng thái zt giữ nguyên chữ Đang dùng (1)/Ngừng dùng (0)', () => {
    expect(crud).toContain('<span className={badgeOnCls}>Đang dùng (1)</span>');
    expect(crud).toContain('<span className={badgeOffCls}>Ngừng dùng (0)</span>');
    // Mẫu 3: badge trắng viền xám chữ đen, chấm xanh đậm/xám.
    expect(crud).toContain('.bh-crud3292 .bh-badge::before{content:"";width:.5rem;height:.5rem;flex:none;border-radius:999px;background:#003087}');
    expect(crud).toContain('.bh-crud3292 .bh-badge-off::before{background:#768692}');
  });

  it('phân cấp nút primary/thêm mới/secondary/danger, vùng bấm >=44px', () => {
    expect(crud).toContain('bg-[#003087]');
    expect(crud).toContain('const btnAddCls');
    expect(crud).toContain('bg-[#003087]');
    expect(crud).toContain('const btnDangerCls');
    expect(crud).toContain('hover:bg-red-700 hover:text-white');
    // Thêm mới dùng btnAddCls, Xóa dùng btnDangerCls, handler giữ nguyên.
    expect(crud).toContain('-add-btn`}\n            className={btnAddCls}');
    expect(crud).toContain('className={btnDangerCls} aria-label={`Xóa bản ghi');
    expect(crud).toContain('onClick={() => void deleteRow(row)}>Xóa</button>');
    // dot-3328 nâng input/nút chính/thẻ chọn lên 48px: đếm cả hai mức >=44px.
    expect(count(crud, 'min-h-[44px]') + count(crud, 'min-h-[48px]')).toBeGreaterThanOrEqual(10);
    expect(count(crud, 'h-11 w-11 shrink-0 cursor-pointer accent-[#003087]')).toBe(8);
  });

  it('input focus ring + validation aria-invalid rõ, lỗi có nền đỏ', () => {
    expect(crud).toContain('.bh-crud3292 .bh-field:focus-within{border-color:#212b32');
    expect(crud).toContain('input[aria-invalid="true"]');
    expect(crud).toContain('border-color:#d4351c!important');
    expect(crud).toContain('bh-field-error mt-1.5 flex items-center gap-2 rounded-lg border border-red-100 bg-red-50');
    expect(crud).toContain('{fieldError.message}');
  });

  it('không đổi logic: submit/search/phân trang/form giữ nguyên handler', () => {
    expect(crud).toContain('onClick={applySearch}');
    expect(crud).toContain('onClick={openAdd}');
    expect(crud).toContain('onClick={() => void submitForm()}');
    expect(crud).toContain('void load(p, appliedKeyword, appliedSearch)');
    expect(crud).toContain('Tìm kiếm');
    expect(crud).toContain('Thêm mới');
    expect(crud).toContain('Trang trước');
    expect(crud).toContain('Trang sau');
  });
});

describe('dot-3292 CatalogClient premium', () => {
  it('style tự chứa scope .bh-catalog3292, toolbar/pagination/count pill', () => {
    expect(catalog).toContain('const premiumCatalogCss');
    expect(catalog).toContain('<style>{premiumCatalogCss}</style>');
    expect(catalog).toContain('bh-catalog3292 w-full min-w-0');
    expect(catalog).toContain('bh-toolbar mb-4 flex flex-wrap items-end gap-3');
    expect(catalog).toContain('bh-pagination mt-3 flex flex-wrap');
    expect(count(catalog, 'bh-count-pill')).toBeGreaterThanOrEqual(3);
    expect(catalog).not.toContain('globals.css');
  });

  it('bảng AppTable: đầu dính phẳng một xanh, zebra + hover, cuộn trong container', () => {
    expect(catalog).toContain('.bh-catalog3292 thead th{position:sticky;top:0');
    // Mẫu 3: phẳng đặc một xanh, cấm gradient (globals phủ đầu xám).
    expect(catalog).toContain('background:#003087;color:#fff');
    expect(catalog).not.toContain('linear-gradient');
    expect(catalog).toContain('tbody tr:nth-child(even){background:#F4F9FC}');
    expect(catalog).toContain('tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #003087}');
    expect(catalog).toContain('bh-table-wrap w-full overflow-auto rounded-lg');
    expect(catalog).toContain('table{width:100%;min-width:560px');
    // Container trong của AppTable không chặn sticky của header.
    expect(catalog).toContain('.bh-table-wrap>div{overflow:visible;border:0;border-radius:0}');
  });

  it('badge Có/Không/Đang dùng/Ngừng dùng, giá trị cellText giữ nguyên', () => {
    expect(catalog).toContain("text === 'Có' || text === 'Đang dùng (1)'");
    expect(catalog).toContain("text === 'Không' || text === 'Ngừng dùng (0)'");
    expect(catalog).toContain('const text = cellText(r[c.field ?? c.key], c.format, c.field ?? c.key);');
    expect(catalog).toContain('.bh-catalog3292 .bh-badge-on{background:#E8F3F9;border-color:#B9D6E6;color:#003087}');
    expect(catalog).toContain('.bh-catalog3292 .bh-badge-off{background:#F1F5F9;border-color:#CBD5E1;color:#475569}');
  });

  it('search focus ring, nút chọn/phân trang >=44px, API giữ nguyên', () => {
    expect(catalog).toContain('focus:ring-4 focus:ring-[#003087]/20');
    expect(catalog).toContain('const catalogPageBtnCls');
    expect(count(catalog, 'className={catalogPageBtnCls}')).toBe(2);
    expect(catalog).toContain('bg-[#003087]');
    // dot-3338 OCEAN: ô tìm nâng 44->48px; còn 2 định nghĩa 44px
    // (catalogPageBtnCls 2 nút trang, nút chọn dòng).
    expect(catalog).toContain('min-h-[48px] w-full min-w-0 rounded-xl');
    expect(count(catalog, 'min-h-[44px]')).toBeGreaterThanOrEqual(2);
    expect(catalog).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(catalog).toContain('Trang trước');
    expect(catalog).toContain('Trang sau');
    expect(catalog).toContain('Nguồn: {source}');
  });
});

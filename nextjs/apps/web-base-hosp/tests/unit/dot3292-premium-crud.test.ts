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
    expect(crud).toContain('bh-crud3292 mt-4 min-w-0 max-w-full rounded-3xl');
    expect(count(crud, 'bh-toolbar mt-4 flex flex-wrap items-end gap-3')).toBe(2);
    expect(count(crud, 'bh-panel mt-4 rounded-2xl')).toBe(5);
    expect(count(crud, 'bh-pagination mt-3 flex flex-wrap')).toBe(2);
    expect(crud).toContain('bh-count-pill');
    // Không kéo globals/Shell vào component.
    expect(crud).not.toContain('globals.css');
    expect(crud).not.toContain("from '@/components/Shell'");
  });

  it('bảng: header sticky gradient, zebra + hover, cuộn trong container', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table thead th{position:sticky;top:0');
    expect(crud).toContain('linear-gradient(180deg,#123a52,#0d5c55)'); // dot-3325 header đậm
    expect(crud).toContain('tbody tr:nth-child(even){background:#f2f8f7}'); // dot-3325
    expect(crud).toContain('tbody tr:hover{background:#e2f2ec'); // dot-3325
    expect(crud).toContain('tr:has(>td input[type="checkbox"]:checked)');
    expect(count(crud, 'bh-table-wrap mt-4 max-w-full overflow-auto')).toBe(2);
    expect(crud).toContain('.bh-table-wrap{max-height:min(72vh,760px)');
    expect(crud).toContain('min-w-[560px]');
    expect(crud).toContain('@media (max-width:640px)');
    expect(crud).toContain('prefers-reduced-motion');
  });

  it('badge trạng thái zt giữ nguyên chữ Đang dùng (1)/Ngừng dùng (0)', () => {
    expect(crud).toContain('<span className={badgeOnCls}>Đang dùng (1)</span>');
    expect(crud).toContain('<span className={badgeOffCls}>Ngừng dùng (0)</span>');
    expect(crud).toContain('.bh-badge-on{background:linear-gradient(180deg,#ecfdf5,#d1fae5)'); // dot-3325
    expect(crud).toContain('.bh-badge-off{background:linear-gradient(180deg,#fff7ed,#ffedd5)'); // dot-3325
  });

  it('phân cấp nút primary/thêm mới/secondary/danger, vùng bấm >=44px', () => {
    expect(crud).toContain('from-teal-600 to-teal-700');
    expect(crud).toContain('const btnAddCls');
    expect(crud).toContain('from-emerald-600 to-teal-700');
    expect(crud).toContain('const btnDangerCls');
    expect(crud).toContain('hover:bg-red-600 hover:text-white');
    // Thêm mới dùng btnAddCls, Xóa dùng btnDangerCls, handler giữ nguyên.
    expect(crud).toContain('-add-btn`}\n            className={btnAddCls}');
    expect(crud).toContain('className={btnDangerCls} aria-label={`Xóa bản ghi');
    expect(crud).toContain('onClick={() => void deleteRow(row)}>Xóa</button>');
    // dot-3328 nâng input/nút chính/thẻ chọn lên 48px: đếm cả hai mức >=44px.
    expect(count(crud, 'min-h-[44px]') + count(crud, 'min-h-[48px]')).toBeGreaterThanOrEqual(10);
    expect(count(crud, 'h-11 w-11 shrink-0 cursor-pointer accent-teal-700')).toBe(8);
  });

  it('input focus ring + validation aria-invalid rõ, lỗi có nền đỏ', () => {
    expect(crud).toContain('focus-visible:ring-4 focus-visible:ring-teal-600/20');
    expect(crud).toContain('input[aria-invalid="true"]');
    expect(crud).toContain('border-color:#dc2626!important');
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
    expect(catalog).toContain('bh-catalog3292 min-w-0 max-w-full');
    expect(catalog).toContain('bh-toolbar mb-4 flex flex-wrap items-end gap-3');
    expect(catalog).toContain('bh-pagination mt-3 flex flex-wrap');
    expect(count(catalog, 'bh-count-pill')).toBeGreaterThanOrEqual(3);
    expect(catalog).not.toContain('globals.css');
  });

  it('bảng AppTable: header sticky gradient, zebra + hover, cuộn trong container', () => {
    expect(catalog).toContain('.bh-catalog3292 thead th{position:sticky;top:0');
    // dot-3332: header gradient đậm chữ trắng như BaseCrud, bỏ
    // gradient nhạt cũ (web-checker: header Khoa/Phòng vẫn nhạt).
    expect(catalog).toContain('linear-gradient(180deg,#123a52,#0d5c55);color:#fff');
    expect(catalog).toContain('tbody tr:nth-child(even){background:#f8fafc}');
    expect(catalog).toContain('tbody tr:hover{background:#f0fdfa}');
    expect(catalog).toContain('bh-table-wrap max-w-full overflow-auto rounded-2xl');
    expect(catalog).toContain('table{min-width:560px');
    // Container trong của AppTable không chặn sticky của header.
    expect(catalog).toContain('.bh-table-wrap>div{overflow:visible;border:0;border-radius:0}');
  });

  it('badge Có/Không/Đang dùng/Ngừng dùng, giá trị cellText giữ nguyên', () => {
    expect(catalog).toContain("text === 'Có' || text === 'Đang dùng (1)'");
    expect(catalog).toContain("text === 'Không' || text === 'Ngừng dùng (0)'");
    expect(catalog).toContain('const text = cellText(r[c.field ?? c.key], c.format, c.field ?? c.key);');
    expect(catalog).toContain('.bh-badge-on{background:#ecfdf5');
    expect(catalog).toContain('.bh-badge-off{background:#fff7ed');
  });

  it('search focus ring, nút chọn/phân trang >=44px, API giữ nguyên', () => {
    expect(catalog).toContain('focus:ring-4 focus:ring-teal-600/20');
    expect(catalog).toContain('const catalogPageBtnCls');
    expect(count(catalog, 'className={catalogPageBtnCls}')).toBe(2);
    expect(catalog).toContain('from-teal-600 to-teal-700');
    // 3 định nghĩa: ô tìm, catalogPageBtnCls (2 nút trang), nút chọn dòng.
    expect(count(catalog, 'min-h-[44px]')).toBeGreaterThanOrEqual(3);
    expect(catalog).toContain('fetch(fetchUrl ?? `/api/danh-muc/${slug}`');
    expect(catalog).toContain('Trang trước');
    expect(catalog).toContain('Trang sau');
    expect(catalog).toContain('Nguồn: {source}');
  });
});

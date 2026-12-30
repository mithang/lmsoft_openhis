// dot-1382 (Dot A còn lại của dot-1323, scan W179 §1): sys-items FE.
// Payload thật GetItemDetailsList: { type, items: [{name, code, zt:'1'}] }
// (SysItemExtendVO/SysItemDetailVO, JSON camelCase). Bản cũ: CatalogClient
// format 'keys' dùng Object.keys(mảng) -> hiện chỉ số "0, 1, 2" thay mã mục;
// SysItemSchema items: z.unknown() + fixture {key:'value'} tự chế nên test
// xanh mà lỗi sống. Fix: catalogCellText nhánh mảng (mã mục thật), siết
// schema thành mảng {name,code,zt} (nullable theo VO, passthrough).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';
import { SysItemSchema } from '@/lib/catalog';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const items = [
  { name: 'Bệnh viện', code: '1', zt: '1' },
  { name: 'Phòng khám', code: '2', zt: '1' },
  { name: 'Trạm y tế', code: '3', zt: '1' },
];

describe('dot-1382 catalogCellText trên mảng items thật', () => {
  it("format 'keys' liệt kê MÃ mục, không phải chỉ số mảng", () => {
    expect(catalogCellText(items, 'keys')).toBe('1, 2, 3');
    expect(catalogCellText(items, 'keys')).not.toBe('0, 1, 2');
  });

  it("format 'count' đếm phần tử mảng", () => {
    expect(catalogCellText(items, 'count')).toBe('3 mục');
    expect(catalogCellText([], 'count')).toBe('0 mục');
  });

  it('mảng rỗng / null / thiếu -> — cho keys', () => {
    expect(catalogCellText([], 'keys')).toBe('—');
    expect(catalogCellText(null, 'keys')).toBe('—');
    expect(catalogCellText(undefined, 'count')).toBe('—');
  });

  it('mục thiếu code thì dự phòng name; mục rỗng bị bỏ', () => {
    expect(
      catalogCellText(
        [
          { name: 'Chỉ tên', code: null, zt: '1' },
          { name: null, code: null, zt: '1' },
          { name: 'Có mã', code: 'X9', zt: '1' },
        ],
        'keys',
      ),
    ).toBe('Chỉ tên, X9');
  });

  it('cắt 150 ký tự + báo tổng mục (dot-2045) khi danh sách mã dài', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ name: `Mục ${i}`, code: `CODE${i}`, zt: '1' }));
    const out = catalogCellText(many, 'keys');
    // dot-2052: needle cũ endsWith('…')/151 đỏ sẵn trên base sau
    // dot-2045 thêm hậu tố tổng; khóa đúng hành vi hiện tại.
    expect(out.endsWith('… (tổng 60 mục)')).toBe(true);
    expect(out.length).toBe(150 + '… (tổng 60 mục)'.length);
    expect(out.startsWith('CODE0, CODE1')).toBe(true);
  });

  it('nhánh object cũ giữ nguyên (tương thích consumer khác nếu có)', () => {
    expect(catalogCellText({ a: 1, b: 2 }, 'keys')).toBe('a, b');
    expect(catalogCellText({ a: 1, b: 2 }, 'count')).toBe('2 mục');
    expect(catalogCellText({}, 'keys')).toBe('—');
  });

  it('text/boolean không đổi', () => {
    expect(catalogCellText('OrganizeType', 'text')).toBe('OrganizeType');
    expect(catalogCellText(true, 'text')).toBe('Có');
    expect(catalogCellText(false, 'text')).toBe('Không');
    expect(catalogCellText('', 'text')).toBe('—');
  });
});

describe('dot-1382 SysItemSchema khớp payload backend thật', () => {
  it('parse dòng thật + giữ nguyên mục con', () => {
    const row = SysItemSchema.parse({ type: 'OrganizeType', items });
    expect(row.items).toEqual(items);
  });

  it('nhóm rỗng [] parse; Items null/thiếu fail-closed (vòng 28 S5, service luôn ToList)', () => {
    expect(SysItemSchema.parse({ type: 'XT_YP_TSSX', items: [] }).items).toEqual([]);
    expect(SysItemSchema.safeParse({ type: 'XT_YP_TSSX', items: null }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'XT_YP_TSSX' }).success).toBe(false);
  });

  it('field null trong mục con + cột lạ vendor thêm không vỡ', () => {
    const row = SysItemSchema.parse({
      type: 'X',
      // Vòng 28 S5: zt mục con luôn '1' do service lọc zt=="1".
      items: [{ name: null, code: 'A', zt: '1', cotLa: 1 }],
      cotLaDong: 'y',
    });
    expect(row.items?.[0]?.code).toBe('A');
  });

  it('items dạng object (fixture tự chế cũ) bị TỪ CHỐI — khóa contract mảng', () => {
    expect(SysItemSchema.safeParse({ type: 'OrganizeType', items: { key: 'value' } }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'XT_YP_TSSX', items: {} }).success).toBe(false);
  });
});

describe('dot-1382 wiring trang sys-items', () => {
  it('page khai count/keys trên field items; CatalogClient dùng catalogCellText', () => {
    const page = read('src/app/du-lieu-co-ban/sys-items/page.tsx');
    expect(page).toContain("field: 'items', header: 'Số mục', format: 'count'");
    expect(page).toContain("field: 'items', header: 'Các mục', format: 'keys'");
    const client = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
    expect(client).toContain("from '@/lib/catalog-cell-text'");
    expect(client).not.toContain('Object.keys(value');
  });
});

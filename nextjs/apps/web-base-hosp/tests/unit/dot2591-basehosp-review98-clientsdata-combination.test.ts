import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDataItems } from '@/lib/clients-data';
import { basePagedSchemaForAction } from '@/lib/base-api';

/**
 * dot-2591 review98 slice1 (A020 ClientsData/GetClientsDataJson,
 * A021 Combination/CatalogComparison, A368 Combination/Form).
 * Đối chiếu gốc:
 * - A020: dataItems là Dictionary<string,Dictionary<string,string>>
 *   (ClientsDataController.cs) — khóa "__proto__" là khóa thường,
 *   JSON phải giữ; object JS thường gán items["__proto__"]=chuỗi bị
 *   nuốt lặng, gán dataItems["__proto__"]=object đổi prototype và
 *   mất hẳn loại khỏi JSON preload.
 * - A021: GetPaginationListMldzxx (SysMedicineDmnService) CASE isdz
 *   luôn đúng 2 nhãn "Đã đối chiếu"/"Chưa đối chiếu", không bao giờ
 *   null/'1'/'0'/rỗng; schema nullableStr cũ cho mọi chuỗi qua nên
 *   UI hiện trạng thái thô/giả thay vì fail-closed 502.
 * - A021 UI: radio tab danh-mục là loại danh mục (101/102/201/301
 *   CatalogComparison.cshtml), không phải trạng thái đối mã
 *   qb/yd/wd — legend sr-only cũ dùng chung một câu cho cả 4 tab.
 *   Ô lọc BHYT pzwh/ypmc thiếu Enter như ô gjybdm/keyword.
 * - A368 Form kế thừa không view (nhóm route chết chờ ký): không
 *   redirect hộ, giữ nguyên fail-closed (khóa ở dot2537).
 */
const client = readFileSync(
  join(process.cwd(), 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
  'utf8',
);

describe('dot2591 A020 buildDataItems khóa đặc biệt', () => {
  it('type/code "__proto__" giữ nguyên trong JSON, không đổi prototype', () => {
    const dataItems = buildDataItems([
      {
        type: '__proto__',
        items: [{ name: 'Mục A', code: '__proto__', zt: '1' }],
      },
      {
        type: 'OrganizeType',
        items: [{ name: 'Mục B', code: 'constructor', zt: '1' }],
      },
    ]);
    const json = JSON.parse(JSON.stringify(dataItems)) as Record<
      string,
      Record<string, string>
    >;
    expect(json['__proto__']).toEqual({ ['__proto__']: 'Mục A' });
    expect(json.OrganizeType).toEqual({ constructor: 'Mục B' });
    expect(Object.getPrototypeOf(dataItems)).toBeNull();
  });
});

describe('dot2591 A021 isdz enum fail-closed', () => {
  const schema = basePagedSchemaForAction('Combination_GetMldzxxList');
  const row = {
    code: 'YP01',
    name: 'Paracetamol',
    gg: '500mg',
    gjybdm: '123',
    isdz: 'Đã đối chiếu',
  };
  const paged = (r: Record<string, unknown>) => ({
    rows: [r],
    total: 1,
    page: 1,
    records: 1,
  });

  it('2 nhãn CASE gốc qua; null/1/0/rỗng/lạ chặn', () => {
    expect(schema.safeParse(paged(row)).success).toBe(true);
    expect(
      schema.safeParse(paged({ ...row, isdz: 'Chưa đối chiếu' })).success,
    ).toBe(true);
    for (const bad of [null, '1', '0', '', '  ', 'Đã đối mã', 1]) {
      expect(schema.safeParse(paged({ ...row, isdz: bad })).success).toBe(false);
    }
  });
});

describe('dot2591 A021 UI legend + Enter ô lọc BHYT', () => {
  it('legend radio theo tab: danh-mục là loại danh mục, còn lại trạng thái đối mã', () => {
    expect(client).toContain('Loại danh mục đối chiếu');
    expect(client).toContain('Lọc theo trạng thái đối mã');
    expect(client).toMatch(/tab\.id === 'danh-muc'/);
  });

  it('pzwh/ypmc Enter tìm BHYT như gjybdm', () => {
    const enterSearches = client.match(
      /if \(e\.key === 'Enter'\)\s*\n?\s*void loadYb\(\{ gjybdm, pzwh, ypmc, dataSource \}\)/g,
    );
    expect(enterSearches?.length).toBe(3);
  });
});

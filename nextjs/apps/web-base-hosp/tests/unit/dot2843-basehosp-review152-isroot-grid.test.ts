import { describe, expect, it } from 'vitest';
import { buttonRowsFromPaged } from '@/app/to-chuc/nut-chuc-nang/module-button';
import { applicationOptionsFromData } from '@/app/to-chuc/ung-dung/ApplicationOrganizeAuth';
import { BasePagedSchema, basePagedSchemaForAction } from '@/lib/base-api';
import { isConsistentPagedCounts } from '@/lib/pagination';

/**
 * dot-2843 (review152 slice1, A111/A113): trace payload thật
 * ModuleButton_GetGridJson moduleId=2 (svc-envelope probe
 * 2026-12-27, identity ZZFAKE_ROOT, org demo, code 10000):
 * backend trả mảng trần 3 dòng SysModuleButtonVO (12/test2/
 * testtttttt, zt '1', px 12/null/null, IsOpenToOrg bool,
 * audit root/2017). BFF schema 'paged' bọc {rows,total,page,
 * records} rồi parser client phải ra 3 dòng, test2 có nút
 * Ủy quyền. Fixture dưới đây là nguyên văn shape probe.
 */
const REAL_GRID_ROWS = [
  {
    IsOpenToOrg: false,
    Id: '385fd611-5d94-474f-816d-fde9e8c3cbcb',
    ModuleId: '2',
    Name: 'test',
    Code: '12',
    UrlAddress: '12111',
    Description: 'test2',
    CreateTime: '2017-01-17 13:45:59',
    CreatorCode: 'root',
    LastModifyTime: null,
    LastModifierCode: null,
    px: 12,
    zt: '1',
  },
  {
    IsOpenToOrg: false,
    Id: 'c4f91a9b-a583-41fc-85f0-49334a41e40a',
    ModuleId: '2',
    Name: 'test2',
    Code: 'test2',
    UrlAddress: 'test2',
    Description: 'test2',
    CreateTime: '2017-01-18 13:05:20',
    CreatorCode: 'root',
    LastModifyTime: null,
    LastModifierCode: null,
    px: null,
    zt: '1',
  },
  {
    IsOpenToOrg: false,
    Id: '35236d32-bcad-446b-ab8c-39c55976ff96',
    ModuleId: '2',
    Name: 'testtttttt1122222',
    Code: 'testtttttt',
    UrlAddress: null,
    Description: null,
    CreateTime: '2017-01-19 16:45:25',
    CreatorCode: 'root',
    LastModifyTime: '2017-01-19 16:45:48',
    LastModifierCode: 'root',
    px: null,
    zt: '1',
  },
];

describe('dot2843 lưới ModuleButton module2 payload thật backend->BFF->UI', () => {
  it('BFF schema bọc mảng trần rồi parser ra 3 dòng gồm test2', () => {
    const parsed = basePagedSchemaForAction('ModuleButton_GetGridJson').parse(
      REAL_GRID_ROWS,
    ) as { rows: unknown[]; total: number; page: number; records: number };
    // total = số trang (nguyên danh sách trần 1 trang), records
    // = số bản ghi — trước dot-2843 total=3 tự mâu thuẫn bất
    // biến dot-2533 (page 1 < total 3 mà records = rows.length).
    expect(parsed).toMatchObject({ total: 1, page: 1, records: 3 });
    const rows = buttonRowsFromPaged(parsed, '2');
    expect(rows.map((r) => r.code)).toEqual(['12', 'test2', 'testtttttt']);
    expect(rows[1].id).toBe('c4f91a9b-a583-41fc-85f0-49334a41e40a');
  });

  it('mảng trần 0/1/nhiều dòng tự nhất quán bất biến paged, không nới schema', () => {
    for (const len of [0, 1, 2, 52, 500]) {
      const rows = Array.from({ length: len }, (_, i) => ({ Id: `r${i}` }));
      const parsed = BasePagedSchema.parse(rows);
      expect(parsed).toMatchObject({
        total: len === 0 ? 0 : 1,
        page: 1,
        records: len,
      });
      expect(
        isConsistentPagedCounts(len, parsed.total, parsed.page, parsed.records),
      ).toBe(true);
    }
    // Nhánh object Paged() thật giữ nguyên, total giả vẫn fail.
    expect(
      BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }),
    ).toMatchObject({ total: 5, page: 2, records: 41 });
    expect(() =>
      BasePagedSchema.parse({
        rows: REAL_GRID_ROWS,
        total: 3,
        page: 1,
        records: 3,
      }),
    ).toThrow();
  });

  it('consumer đếm bản ghi đọc records, không đọc total trang', () => {
    const data = BasePagedSchema.parse([
      { Id: 'app-1', Name: 'Ứng dụng 1' },
      { Id: 'app-2', Name: 'Ứng dụng 2' },
      { Id: 'app-3', Name: 'Ứng dụng 3' },
    ]);
    expect(applicationOptionsFromData(data).total).toBe(3);
    expect(applicationOptionsFromData(data).options).toHaveLength(3);
  });
});

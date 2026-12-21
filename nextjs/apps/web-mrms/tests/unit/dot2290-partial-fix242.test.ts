import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, baseApiTypedRows } from '@/lib/baseapi';
import { DepartmentSchema } from '@/lib/catalog';

// dot-2290 (partial-fix242): đóng residual consumer nullable họ
// fetchCatalog ở web-mrms catalog-api.ts (mẫu web-base-web dot-2282,
// web-cis dot-2289) — nhưng đối chiếu spec trực tiếp, không sửa mù.
// Caller duy nhất qua catalog-api getDepartList: route
// /api/danh-muc/khoa → POST /api/organize/GetsysDepartList.
// Spec .NET: OrgServiceController.GetsysDepartList
// (HIS.BaseAPI/Controllers/OrgServiceController.cs:75-82) OrganizeId
// trắng → FAIL, còn lại SUCCESS Data=List<SysDepartmentEntity>;
// SysDepartmentDmnService.GetList (SysDepartmentDmnService.cs:22-25)
// → FindAllWithAttr (SugarRepository.cs:466-468, ToListAsync) luôn
// List, rỗng thật [], không nhánh Data=null+SUCCESS. FAIL bị
// api-client ném theo code != SUCCESS trước schema.
describe('dot-2290 web-mrms catalog Department Data=null fail-closed (partial-fix242)', () => {
  const rows = baseApiTypedRows(DepartmentSchema);

  it('rỗng thật [] và dòng đúng spec (kể cả {}) pass, không siết field-level', () => {
    expect(rows.parse([])).toEqual([]);
    expect(rows.parse([{ code: 'KS04', name: 'Khoa Phu san', zt: '1' }, {}])).toEqual([
      expect.objectContaining({ code: 'KS04', name: 'Khoa Phu san' }),
      expect.anything(),
    ]);
    // Field nullable thật giữ nguyên (DepartmentSchema guard cũ).
    expect(rows.parse([{ code: null, name: null }])[0].code).toBeNull();
  });

  it('Data null/thiếu/không mảng kèm SUCCESS fail, không thành khoa rỗng giả', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(rows.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('dòng rác lẫn dòng thật fail-closed', () => {
    for (const junk of [null, true, 5, 'x', [1]]) {
      expect(rows.safeParse([{ code: 'KS04' }, junk]).success).toBe(false);
    }
  });

  it('source-lock: catalog-api strict, menu nullable→[] giữ nguyên', () => {
    const catalogApi = readFileSync(join(process.cwd(), 'src/lib/catalog-api.ts'), 'utf8');
    expect(catalogApi).toContain('baseApiTypedRows(DepartmentSchema)');
    expect(catalogApi).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
    expect(catalogApi).not.toContain('rows ?? []');
    expect(catalogApi).not.toContain('Department[] | null');
    // Menu null là rỗng thật theo spec (SystemController.cs:52,88) — giữ.
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
  });
});

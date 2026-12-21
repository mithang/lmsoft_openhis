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

  it('rỗng thật [] và dòng đúng spec pass; {} fail field-level dot-2299', () => {
    expect(rows.parse([])).toEqual([]);
    const goodDept = {
      id: 'dept-1', code: 'KS04', name: 'Khoa Phu san',
      organizeId: 'org-1', topOrganizeId: 'top-1', zt: '1',
      mzzybz: 0, yjbz: true, parentId: null, ybksbm: null,
      // dot-2326: creatorCode/createTime NOT NULL theo spec entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    expect(rows.parse([goodDept])).toEqual([
      expect.objectContaining({ code: 'KS04', name: 'Khoa Phu san' }),
    ]);
    // dot-2299: {} / code+name null (NOT NULL) fail-closed;
    // nullable that parentId/ybksbm null o dong du field giu.
    expect(rows.safeParse([{}]).success).toBe(false);
    expect(rows.safeParse([{ code: null, name: null }]).success).toBe(false);
  });

  it('Data null/thiếu/không mảng kèm SUCCESS fail, không thành khoa rỗng giả', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(rows.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('dòng rác lẫn dòng thật fail-closed', () => {
    const goodDept = {
      id: 'dept-1', code: 'KS04', name: 'Khoa', organizeId: 'org-1',
      topOrganizeId: 'top-1', zt: '1', mzzybz: 0, yjbz: true,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    for (const junk of [null, true, 5, 'x', [1]]) {
      expect(rows.safeParse([goodDept, junk]).success).toBe(false);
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

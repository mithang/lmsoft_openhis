import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2242 (partial-fix194): web-sett chi goi GetMenuList cho menu
// (khong GetMenuListbyAppId/GetAppMenuList); Data=null+SUCCESS la
// rong that (SystemController.cs:52, SysConfigDmnService.cs:
// 189,207,237). GetRegAppList khong nhanh null -> strict.
describe('dot-2242 web-sett BaseAPI wiring (partial-fix194)', () => {
  it('menu null rong that, RegApp null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
  });
  it('wiring: GetMenuList menu-schema, GetRegAppList strict, khong endpoint menu khac', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth)");
    // dot-2358: GetRegAppList khóa schema typed AuthAppVO.
    expect(src).toContain("post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema");
    expect(src).not.toContain("post('/api/system/GetMenuListbyAppId'");
    expect(src).not.toContain("post('/api/system/GetAppMenuList'");
  });
  it('admin-ops nullable caller da dong dot-2293, settapi khong cham', () => {
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    expect(admin).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
    expect(admin).not.toContain('baseApiTypedRows(PatiAreaSchema).nullable()');
    expect(admin).not.toContain('baseApiTypedRows(WardDeptRelationSchema).nullable()');
    expect(admin).toContain('requireAdminOpsRows(rows,');
    const settapi = readFileSync(join(process.cwd(), 'src/lib/settapi.ts'), 'utf8');
    expect(settapi).toContain('z.array(z.object({}).passthrough())');
  });
});

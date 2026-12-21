import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2239 (partial-fix191): web-base-web BaseAPI rows fail-closed.
// Đối chiếu spec .NET trực tiếp: GetMenuList (SystemController.cs:45,
// Data=null+SUCCESS cs:52) + GetAppMenuList (cs:61, cs:72) —
// service null/default khi 0 module/không module theo vai trò
// (SysConfigDmnService.cs:111,129,159,189,207,237) => menu null là
// rỗng thật. GetRegAppList (cs:148; AppManageDmnService.cs:29-32
// Adapt query zt="1", không nhánh null) => strict, null là lệch spec.
describe('dot-2239 web-base-web baseapi fail-closed (partial-fix191)', () => {
  it('menu null -> [] rỗng thật, GetRegAppList strict null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    // dot-2352: schema typed AuthAppVO thay record lỏng.
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
  });
  it('caller wiring: 2 endpoint menu dùng menu schema, GetRegAppList giữ strict', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth)");
    const appMenu = src.slice(src.indexOf("'/api/system/GetAppMenuList'"));
    expect(appMenu.slice(0, 400)).toContain('BaseApiMenuRowsSchema');
    expect(src).toContain("post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema");
  });
  it('không còn mẫu lọc lặng trong baseapi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2241 (partial-fix193): web-pds BaseAPI rows fail-closed.
// Đối chiếu spec .NET trực tiếp: GetMenuList
// (SystemController.cs:45, Data=null+SUCCESS cs:52) +
// GetMenuListbyAppId (cs:81, cs:88) — service null/default khi
// 0 module/không module theo vai trò (SysConfigDmnService.cs:83
// byAppId; cs:189,207,237 overload org) => menu null là rỗng
// thật. GetRegAppList (cs:148; AppManageDmnService.cs:29-32
// Adapt query zt="1", không nhánh null) => strict. web-pds
// không gọi GetAppMenuList (cs:61).
describe('dot-2241 web-pds baseapi fail-closed (partial-fix193)', () => {
  it('menu null -> [] rỗng thật, GetRegAppList strict null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
  });
  it('caller wiring: 2 endpoint menu dùng menu schema, GetRegAppList giữ strict', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth)");
    const byAppId = src.slice(src.indexOf("'/api/System/GetMenuListbyAppId'"));
    expect(byAppId.slice(0, 400)).toContain('BaseApiMenuRowsSchema');
    // dot-2357: GetRegAppList khóa schema typed AuthAppVO.
    expect(src).toContain("post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema");
    expect(src).not.toContain('GetAppMenuList\',');
  });
  it('catalog fetchSysItems strict từ dot-2291 (GetItemDetailsList luôn List, items luôn List con)', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(SysItemGroupSchema),');
    expect(catalog).toContain('items: baseApiTypedRows(SysItemDetailSchema),');
    expect(catalog).not.toContain('SysItemGroupSchema).nullable()');
    expect(catalog).not.toContain('return rows ?? [];');
  });
  it('không còn mẫu lọc lặng trong baseapi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
  });
});

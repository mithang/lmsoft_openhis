import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sysUserPageResult } from '@/lib/baseapi';
import { sysUserUpstreamRows } from '@/lib/users-page';

/**
 * dot-2262 partial-fix214 (verify254) — đóng residual (a)
 * baseapi rows=null ở web-cis (đường getSysUserPage trang chủ +
 * probe connection-status, gọi 1/1).
 * Spec đối chiếu trực tiếp .NET:
 * - HIS.BaseAPI SysUserController.cs:28-31
 *   GetPagintionUserListAsync trả SUCCESS vô điều kiện
 *   BusResult<PageResponseRow<List<SysUserVO>>> (Data=data).
 * - SysUserDmnService.cs:24,56-78 GetPagintionUserList dựng
 *   pageData qua GetJoinOrderbyPageList, null-check phòng thủ
 *   trước ForEach (cs:74), return pageData nguyên trạng —
 *   không nhánh nào gán rows=null/Data=null.
 * - BaseDmnService.cs:276-286 GetJoinOrderbyPageList:
 *   rows=result của ToPageListAsync(PageIndexOffset(offset,
 *   limit), limit, totalNumber), total=totalNumber;
 *   PageIndexOffset cs:367-374 offset>0&&limit>0 ->
 *   offset/limit+1 chia nguyên, còn lại 1. SqlSugar
 *   ToPageListAsync luôn trả List (rỗng thật []+total 0, trang
 *   vượt cuối []+total>0).
 * - PageResponse.cs:5 total int, :15 rows T? nullable chỉ là
 *   khai báo kiểu generic, không phải nhánh null thật.
 * Cùng kết luận dot-2255 đã áp cho lib/users.ts (trang người
 * dùng); đường baseapi còn sót: SysUserPageSchema
 * rows .nullable() + sysUserUpstreamRows cho rows=null+total=0
 * qua thành {total:0,rows:[]} rỗng giả thành công. Nay
 * fail-closed: schema bỏ nullable (ApiClient BAD_SCHEMA),
 * helper/result trả null -> getSysUserPage ném 502
 * UPSTREAM_SHAPE tường minh. Rỗng thật []/0, trang vượt cuối
 * []/total>0, field nullable trong dòng giữ nguyên.
 */
const ROW = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  languageType: null,
  locked: null,
  zt: '1',
};
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2262 baseapi rows=null fail-closed (web-cis)', () => {
  it('rows=null kể cả total=0 là lệch spec -> null cả hai tầng', () => {
    expect(sysUserUpstreamRows({ total: 0, rows: null }, 0, 1)).toBeNull();
    expect(sysUserUpstreamRows({ total: 0, rows: null }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: null }, 0, 1)).toBeNull();
    expect(sysUserPageResult({ total: 0, rows: null }, 0, 1)).toBeNull();
    expect(sysUserPageResult({ total: 7, rows: null }, 0, 1)).toBeNull();
    // rows thiếu hẳn cũng không thành rỗng giả.
    expect(sysUserPageResult({ total: 0 }, 0, 1)).toBeNull();
  });

  it('rỗng thật []/0 và trang vượt cuối []/total>0 giữ nguyên', () => {
    expect(sysUserUpstreamRows({ total: 0, rows: [] }, 0, 1)).toEqual([]);
    expect(sysUserPageResult({ total: 0, rows: [] }, 0, 1)).toEqual({
      total: 0,
      rows: [],
    });
    expect(sysUserPageResult({ total: 7, rows: [] }, 10, 10)).toEqual({
      total: 7,
      rows: [],
    });
  });

  it('trang đúng spec + field nullable trong dòng giữ nguyên', () => {
    const r = sysUserPageResult({ total: 7, rows: [ROW] }, 0, 1);
    expect(r?.total).toBe(7);
    expect(r?.rows[0]).toMatchObject({
      account: '000000',
      gh: null,
      name: null,
      departmentCode: null,
      locked: null,
    });
  });

  it('wiring: SysUserPageSchema hết nullable, lỗi 502 tường minh giữ nguyên', () => {
    const s = src('lib/baseapi.ts');
    expect(s).toContain('rows: z.array(z.unknown()),');
    expect(s).not.toContain('rows: z.array(z.unknown()).nullable()');
    expect(s).toContain('sysUserPageResult(resultPage, offset, safeRows)');
    expect(s).toContain("code: 'UPSTREAM_SHAPE'");
    // Menu rows=null là rỗng thật theo spec riêng (dot-2240);
    // dot-2338 siết typed SysModuleRowSchema, nullable->[] giữ.
    expect(s).toContain('SysModuleRowSchema');
    expect(s).not.toContain('BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()');
    const u = src('lib/users-page.ts');
    expect(u).not.toContain('total === 0 ? []');
  });
});

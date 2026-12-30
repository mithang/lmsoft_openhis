import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 14 slice S2 web-base-web — đường ghi/xóa ủy quyền ứng dụng
 * LC-037/038/039 (UpdateAuthOrganizeList / AuthAllOrganize /
 * AuthCancelAllOrganize), quy trình ở docs/round14-s2-workflow.md.
 *
 * Bằng chứng vòng 13: AuthCancelAll báo thành công nhưng hàng ủy
 * quyền ZZFAKE vẫn còn 1, tổng Sys_OrganizeApplication bằng 7 mọi
 * mốc, nghi UpdateAuth xóa hàng của ứng dụng khác. Rà soát mã nền
 * 5eeac579f: cả ba câu xóa đều đã lọc `ApplicationId = @appId`
 * (không lọc OrganizeId là đúng ngữ nghĩa thay toàn bộ/hủy tất cả
 * của một ứng dụng), chèn đều ghi ApplicationId = @appId — xóa chéo
 * ứng dụng không xảy ra nếu keyValue đúng Id ứng dụng đích. Lỗ hổng
 * thật: không thao tác nào kiểm tra số dòng bị ảnh hưởng nên trạng
 * thái lệch kỳ vọng vẫn báo "Thao tác thành công."; chèn theo danh
 * sách chưa DISTINCT theo Id tổ chức; hàng wildcard
 * ApplicationId = '*' (SSO dựa vào) chỉ được bảo vệ gián tiếp nhờ
 * không có ứng dụng Id = '*'.
 *
 * Test này khóa trên mã nguồn C# (mẫu dot-3069) + mô phỏng mock
 * ngữ nghĩa WHERE trên bảng giả để chứng minh phạm vi xóa/chèn.
 * Đây là mô phỏng, không phải kiểm tra trực tiếp trên cơ sở dữ
 * liệu thật; slice không đăng nhập, không ghi dữ liệu thật.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..', '..');
const dmn = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysApplicationDmnService.cs',
  ),
  'utf8',
);

function methodSlice(signature: string, nextSignature?: string): string {
  const start = dmn.indexOf(signature);
  expect(start, signature).toBeGreaterThanOrEqual(0);
  const end = nextSignature ? dmn.indexOf(nextSignature, start) : dmn.length;
  expect(end, nextSignature ?? 'EOF').toBeGreaterThan(start);
  return dmn.slice(start, end);
}

const updateAuth = methodSlice(
  'public void UpdateAuthOrganizeList',
  'public void AuthAllOrganize',
);
const authAll = methodSlice(
  'public void AuthAllOrganize',
  'public void AuthCancelAllOrganize',
);
const authCancelAll = methodSlice('public void AuthCancelAllOrganize');
const writeMethods = [updateAuth, authAll, authCancelAll];

describe('vòng 14 S2 — WHERE xóa/chèn ủy quyền ứng dụng LC-037/038/039', () => {
  it('cả ba câu xóa lọc đúng ApplicationId = @appId, không câu xóa thiếu lọc', () => {
    const deletes = dmn.match(/delete from Sys_OrganizeApplication[^;"]*/g) ?? [];
    expect(deletes).toHaveLength(3);
    for (const sql of deletes) {
      expect(sql).toContain('where ApplicationId = @appId');
    }
    // Không lọc OrganizeId khi xóa: ngữ nghĩa gốc là thay toàn bộ /
    // hủy tất cả ủy quyền của đúng một ứng dụng.
    for (const method of writeMethods) {
      expect(method).toContain(
        'delete from Sys_OrganizeApplication where ApplicationId = @appId',
      );
    }
  });

  it('chèn luôn ghi ApplicationId = @appId, OrganizeId từ danh sách hoặc wildcard tổ chức', () => {
    expect(updateAuth).toContain(
      'insert into Sys_OrganizeApplication(Id, OrganizeId, ApplicationId, CreateTime, CreatorCode,zt)',
    );
    expect(updateAuth).toContain("select newid(), org.Id, @appId, GETDATE(), @creatorCode, '1'");
    expect(authAll).toContain(
      "values(newid(), '*', @appId, GETDATE(), @creatorCode, '1')",
    );
  });

  it('chốt wildcard: appId = * bị từ chối trước mọi ghi/xóa, giữ hàng SSO ApplicationId = *', () => {
    for (const method of writeMethods) {
      const guard = method.indexOf('if (appId == "*")');
      expect(guard).toBeGreaterThanOrEqual(0);
      expect(guard).toBeLessThan(
        method.indexOf('delete from Sys_OrganizeApplication'),
      );
      expect(method).toContain('Không thể ủy quyền cho mã ứng dụng đặc biệt.');
    }
  });

  it('UpdateAuth chèn DISTINCT theo Id tổ chức và số dòng chèn phải bằng số đã chọn', () => {
    expect(updateAuth).toContain('select distinct Id from Sys_Organize');
    expect(updateAuth).toContain('var inserted = db.ExecuteSqlCommand(');
    const check = updateAuth.indexOf('if (inserted != requested)');
    expect(check).toBeGreaterThanOrEqual(0);
    // Lệch kỳ vọng ném lỗi trong giao dịch (rollback cả phần xóa),
    // trước Commit — không thành công giả, không mất ủy quyền cũ.
    expect(check).toBeLessThan(updateAuth.indexOf('db.Commit();'));
  });

  it('AuthAll số dòng chèn phải đúng 1 trước Commit', () => {
    expect(authAll).toContain('var inserted = db.ExecuteSqlCommand(');
    const check = authAll.indexOf('if (inserted != 1)');
    expect(check).toBeGreaterThanOrEqual(0);
    expect(check).toBeLessThan(authAll.indexOf('db.Commit();'));
  });

  it('AuthCancelAll đếm trước/sau trong giao dịch, xóa lệch kỳ vọng thì ném lỗi', () => {
    expect(authCancelAll).toContain('using (var db = new DbTrans())');
    expect(authCancelAll).toContain('var before = db.IQueryable<SysOrganizeAppEntity>()');
    expect(authCancelAll).toContain('var deleted = db.ExecuteSqlCommand(');
    expect(authCancelAll).toContain('var remaining = db.IQueryable<SysOrganizeAppEntity>()');
    const check = authCancelAll.indexOf('if (deleted != before || remaining != 0)');
    expect(check).toBeGreaterThanOrEqual(0);
    expect(check).toBeLessThan(authCancelAll.indexOf('db.Commit();'));
    // Kiểm tra tồn tại ứng dụng vẫn trước câu xóa (dot-3069).
    expect(authCancelAll.indexOf('Sys_Application')).toBeLessThan(
      authCancelAll.indexOf('delete from Sys_OrganizeApplication'),
    );
  });

  it('đường đọc SSO giữ nguyên wildcard ApplicationId/OrganizeId', () => {
    expect(dmn).toContain(
      "where (a.ApplicationId = @appId or a.ApplicationId = '*')",
    );
    expect(dmn).toContain("OrganizeId = '*' and zt = '1'");
  });
});

/**
 * Mô phỏng mock đúng ngữ nghĩa WHERE đã khóa ở trên: xóa chỉ chạm
 * hàng ApplicationId bằng ứng dụng đích, chèn ghi ApplicationId của
 * ứng dụng đích, appId = '*' bị từ chối. Chứng minh UpdateAuth /
 * AuthAll / AuthCancelAll trên ứng dụng A không chạm hàng của ứng
 * dụng B và hàng wildcard cấp mọi ứng dụng, tổng số dòng biến thiên
 * đúng kỳ vọng từng mốc (đối chứng triệu chứng tổng không đổi vòng
 * 13: với keyValue đúng, tổng phải đổi đúng số hàng của A).
 */
type AuthRow = { applicationId: string; organizeId: string };

function guardWildcard(appId: string): void {
  if (appId === '*') throw new Error('Không thể ủy quyền cho mã ứng dụng đặc biệt.');
}

function updateAuthMock(rows: AuthRow[], appId: string, orgIds: string[]): AuthRow[] {
  guardWildcard(appId);
  const distinctOrgs = [...new Set(orgIds)];
  return [
    ...rows.filter((r) => r.applicationId !== appId),
    ...distinctOrgs.map((organizeId) => ({ applicationId: appId, organizeId })),
  ];
}

function authAllMock(rows: AuthRow[], appId: string): AuthRow[] {
  guardWildcard(appId);
  return [
    ...rows.filter((r) => r.applicationId !== appId),
    { applicationId: appId, organizeId: '*' },
  ];
}

function authCancelAllMock(rows: AuthRow[], appId: string): AuthRow[] {
  guardWildcard(appId);
  return rows.filter((r) => r.applicationId !== appId);
}

describe('vòng 14 S2 — mô phỏng phạm vi ghi/xóa trên bảng giả', () => {
  const baseline: AuthRow[] = [
    { applicationId: 'ZZFAKE-APP-A', organizeId: 'ORG-1' },
    { applicationId: 'ZZFAKE-APP-A', organizeId: '*' },
    { applicationId: 'APP-B', organizeId: 'ORG-1' },
    { applicationId: '*', organizeId: 'ORG-1' },
  ];
  const untouched = [
    { applicationId: 'APP-B', organizeId: 'ORG-1' },
    { applicationId: '*', organizeId: 'ORG-1' },
  ];

  it('LC-037 UpdateAuth trên A chỉ thay hàng của A, tổng đổi đúng', () => {
    const after = updateAuthMock(baseline, 'ZZFAKE-APP-A', ['ORG-2', 'ORG-3', 'ORG-2']);
    expect(after).toHaveLength(4);
    expect(after.filter((r) => r.applicationId === 'ZZFAKE-APP-A')).toEqual([
      { applicationId: 'ZZFAKE-APP-A', organizeId: 'ORG-2' },
      { applicationId: 'ZZFAKE-APP-A', organizeId: 'ORG-3' },
    ]);
    expect(after.filter((r) => r.applicationId !== 'ZZFAKE-APP-A')).toEqual(untouched);
  });

  it('LC-038 AuthAll trên A còn đúng 1 hàng wildcard tổ chức của A', () => {
    const after = authAllMock(baseline, 'ZZFAKE-APP-A');
    expect(after).toHaveLength(3);
    expect(after.filter((r) => r.applicationId === 'ZZFAKE-APP-A')).toEqual([
      { applicationId: 'ZZFAKE-APP-A', organizeId: '*' },
    ]);
    expect(after.filter((r) => r.applicationId !== 'ZZFAKE-APP-A')).toEqual(untouched);
  });

  it('LC-039 AuthCancelAll trên A xóa sạch hàng của A, giữ B và wildcard SSO', () => {
    const after = authCancelAllMock(baseline, 'ZZFAKE-APP-A');
    expect(after).toHaveLength(2);
    expect(after.filter((r) => r.applicationId === 'ZZFAKE-APP-A')).toEqual([]);
    expect(after).toEqual(untouched);
  });

  it('appId = * bị từ chối ở cả ba thao tác, bảng không đổi', () => {
    expect(() => updateAuthMock(baseline, '*', ['ORG-1'])).toThrow();
    expect(() => authAllMock(baseline, '*')).toThrow();
    expect(() => authCancelAllMock(baseline, '*')).toThrow();
    expect(baseline).toHaveLength(4);
  });
});

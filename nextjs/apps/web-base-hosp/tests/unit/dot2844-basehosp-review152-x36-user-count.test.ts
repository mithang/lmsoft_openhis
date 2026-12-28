import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2844 (review152 X-36 slice2): User live "Tổng 12" (r150/r151)
 * vs scope 9 của registry dot-2839 — đối chiếu DB/BFF/UI scope org.
 *
 * Planning → Review (senior tự approve): registry dot-2839 chỉ neo
 * nhánh else của SysUserDmnService.GetPagintionList (join nhân viên
 * thuộc org = 9) mà bỏ nhánh if OrganizeId == TopOrganizeId (mọi
 * user TopOrganizeId trừ 'admin'). Phiên demo org DY chính là
 * Top_OrganizeId cấu hình HOSP.API và BFF sessionOrganizeId ưu tiên
 * topOrganizeId, nên lưới live đi nhánh top: raw 13 - 1 admin = 12,
 * khớp nhãn live r150/r151 cả desktop+mobile. Kết luận: 12 đúng,
 * scope 9 sai gốc (thiếu nhánh), không sửa src/backend/UI; sửa
 * registry thành 2 dòng phạm vi User (top-org 12 / child-org 9),
 * doc + khóa test. Đo DB SELECT-only 2026-12-27 qua rs2-sql.sh:
 * raw=13, top-branch=12, admin=1, staff-join=9, user không link
 * nhân viên org (trừ admin)=3 — 12 = 9 + 3. X-36 giữ PARTIAL
 * (34/58 action chưa đo), không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

interface CountRow {
  action: string;
  scope: string;
  caller: string;
  ret: string;
  org: string;
  table: string;
  from: string;
  where: string;
  anchors: [string, string][];
  measuredR151: { raw: number; scoped: number };
}

async function registry(): Promise<{
  COUNT_SCOPE_ROWS: CountRow[];
  buildCountSql: (org: string) => string;
}> {
  const path = join(appRoot, 'scripts/x36-count-scope.mjs');
  expect(existsSync(path), 'thiếu scripts/x36-count-scope.mjs').toBe(true);
  return import(path);
}

const SVC =
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysUserDmnService.cs';

describe('dot-2844 review152 X-36 User count 12 vs scope 9', () => {
  it('backend có 2 nhánh predicate: top-org trừ admin / org con join nhân viên', () => {
    const svc = readRepo(SVC);
    expect(svc).toContain('if (OrganizeId == Constants.TopOrganizeId)');
    expect(svc).toContain(
      'and a.TopOrganizeId = @topOrganizeId and a.Account != \'admin\'',
    );
    expect(svc).toContain('and c.OrganizeId = @OrganizeId and c.Id is not null');
    // API truyền Org(r) từ envelope BFF vào đúng service này.
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs',
    );
    expect(api).toContain(
      'Svc<ISysUserDmnService>().GetPagintionList(pagination, Org(r), Keyword(r))',
    );
    // Gốc MVC: OrganizeId từ DDL chọn cơ sở trên toolbar.
    const view = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/User/Index.cshtml',
    );
    expect(view).toContain('_OrganizeIdDDLToolbarSearchView');
    expect(view).toContain('OrganizeId: $("#OrganizeId").val()');
  });

  it('BFF ép OrganizeId phiên ưu tiên topOrganizeId nên phiên demo đi nhánh top', () => {
    const orgScope = read('src/lib/org-scope.ts');
    expect(orgScope).toContain(
      "pickOrganizeId(operator.topOrganizeId, operator.organizeId)",
    );
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('const organizeId = sessionOrganizeId(operator);');
    // Trang người dùng đọc đúng action này qua BaseCrudClient (nhãn Tổng = records).
    const page = read('src/app/to-chuc/nguoi-dung/page.tsx');
    expect(page).toContain("listAction: 'User_GetGridJson'");
  });

  it('registry tách User 2 phạm vi: top-org 12 khớp live, child-org 9 nhánh else', async () => {
    const { COUNT_SCOPE_ROWS, buildCountSql } = await registry();
    const user = COUNT_SCOPE_ROWS.filter((r) => r.action === 'User_GetGridJson');
    expect(user.map((r) => r.scope).sort()).toEqual(['child-org', 'top-org']);
    const top = user.find((r) => r.scope === 'top-org');
    const child = user.find((r) => r.scope === 'child-org');
    // Số đo DB r152 (SELECT-only): raw 13, admin 1 -> top 12; join nhân viên 9.
    expect(top?.measuredR151).toEqual({ raw: 13, scoped: 12 });
    expect(child?.measuredR151).toEqual({ raw: 13, scoped: 9 });
    expect(top?.where).toContain("a.Account <> 'admin'");
    expect(top?.where).toContain('a.TopOrganizeId=@org');
    expect(child?.where).toContain('c.OrganizeId=@org');
    // Anchor cả hai nhánh + điều kiện rẽ nhánh, không còn neo một phía.
    const anchorText = user.flatMap((r) => r.anchors.map(([, s]) => s)).join('\n');
    expect(anchorText).toContain('OrganizeId == Constants.TopOrganizeId');
    expect(anchorText).toContain("a.Account != 'admin'");
    expect(anchorText).toContain('c.OrganizeId = @OrganizeId');
    for (const row of user) {
      for (const [file, snippet] of row.anchors) {
        expect(readRepo(file), `${row.scope} anchor lệch ${file}`).toContain(snippet);
      }
    }
    const sql = buildCountSql('ORG-DEMO-TEST');
    expect(sql).toContain("'User_GetGridJson|top-org'");
    expect(sql).toContain("'User_GetGridJson|child-org'");
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|EXEC|MERGE|TRUNCATE)\b/i);
    // Tổng registry: 24 action, 28 dòng (User thêm 1 dòng nhánh).
    expect(new Set(COUNT_SCOPE_ROWS.map((r) => r.action)).size).toBe(24);
    expect(COUNT_SCOPE_ROWS).toHaveLength(28);
  });

  it('doc dot-2844 ghi chứng minh 12 đúng, 9 sai gốc, X-36 giữ PARTIAL', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2844')[1] ?? '';
    expect(section, 'thiếu mục dot-2844 trong data-counts-matrix').toBeTruthy();
    expect(section).toContain('Tổng 12');
    expect(section).toContain('13');
    expect(section).toContain('admin');
    expect(section).toContain('top-org');
    expect(section).toContain('child-org');
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).not.toMatch(/X-36 (đã )?PASS/);
    // Bảng dot-2839 cập nhật 2 dòng User + mẫu số 28/19/9.
    expect(doc).toContain('| `User_GetGridJson` | top-org | Sys_User | 13 | 12 | lệch-scope |');
    expect(doc).toContain('| `User_GetGridJson` | child-org | Sys_User | 13 | 9 | lệch-scope |');
    expect(doc).toContain('19/28');
    expect(doc).toContain('9/28');
  });
});

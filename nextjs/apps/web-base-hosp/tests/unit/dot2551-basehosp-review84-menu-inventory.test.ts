import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2551 review84 slice3 (X-03 menu động theo vai trò + A020
 * ClientsData/GetClientsDataJson): khóa inventory menu gốc .NET vs
 * Next (/api/menu + lib/clients-data + Shell/DynamicMenuNav) khớp
 * code thật. docs/menu-matrix.md là nguồn số máy-đọc; đổi nav/route/
 * lib/gốc mà không cập nhật ma trận thì FAIL có chủ đích. Chỉ đọc
 * file tĩnh — không login/DB/ghi. dot-2770: Shell đã nối menu động,
 * NAV tĩnh = 0, shell-menu-consumers = 1.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const docPath = join(appRoot, 'docs', 'menu-matrix.md');
const doc = existsSync(docPath) ? readFileSync(docPath, 'utf8') : '';
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');
const shell = readFileSync(join(appRoot, 'src', 'components', 'Shell.tsx'), 'utf8');
const menuRoute = readFileSync(
  join(appRoot, 'src', 'app', 'api', 'menu', 'route.ts'),
  'utf8',
);
const clientsData = readFileSync(join(appRoot, 'src', 'lib', 'clients-data.ts'), 'utf8');
const baseapi = readFileSync(join(appRoot, 'src', 'lib', 'baseapi.ts'), 'utf8');
const original = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base',
    'Newtouch.HIS.Base.HOSP.Web',
    'Controllers',
    'ClientsDataController.cs',
  ),
  'utf8',
);
const domain = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base',
    'Newtouch.HIS.Base.Infrastructure',
    'DomainServices',
    'SystemManage',
    'SysModuleDmnService.cs',
  ),
  'utf8',
);

/** Số máy-đọc trong ma trận: dòng `| \`key\` | 123 |`. */
function docCount(key: string): number {
  const match = doc.match(new RegExp(`\\|\\s*\`${key}\`\\s*\\|\\s*(\\d+)\\s*\\|`));
  return match ? Number(match[1]) : -1;
}

describe('dot-2551 X-03/A020 menu inventory lock', () => {
  it('ma trận tồn tại, README link, NAV tĩnh Shell = 0 sau dot-2770', () => {
    expect(doc.length).toBeGreaterThan(0);
    expect(readme).toContain('docs/menu-matrix.md');
    const groups = shell.match(/group: '[^']+'/g) ?? [];
    const hrefs = [...shell.matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
    expect(docCount('shell-nav-groups')).toBe(groups.length);
    expect(docCount('shell-nav-items')).toBe(hrefs.length);
    expect(docCount('shell-nav-unique-hrefs')).toBe(new Set(hrefs).size);
    const withPage = hrefs.filter((href) =>
      existsSync(join(appRoot, 'src', 'app', href === '/' ? '' : href, 'page.tsx')),
    );
    expect(docCount('shell-nav-hrefs-with-page')).toBe(withPage.length);
    expect(groups.length).toBe(0);
    expect(hrefs.length).toBe(0);
  });

  it('Shell đã tiêu thụ menu động qua DynamicMenuNav (dot-2770), hết BLOCKED-JWT stale', () => {
    expect(shell).toContain("import { DynamicMenuNav } from './DynamicMenuNav';");
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toContain('BLOCKED-JWT');
    expect(shell).not.toContain('const NAV');
    expect(docCount('shell-menu-consumers')).toBe(1);
    expect(doc).toContain('dot-2770');
  });

  it('gốc ClientsData: payload {dataItems, authorizeMenu}, root null, fallback BHOSP-001', () => {
    expect(original).toContain('GetClientsDataJson');
    expect(original).toContain('dataItems');
    expect(original).toContain('authorizeMenu = this.GetMenuList()');
    expect(original).toContain('BHOSP-001');
    expect(original).toContain('GetMenuListByTopOrg');
    expect(original).toMatch(/if \(opr\.IsRoot\)\s*\{\s*return null;/);
    expect(original).toContain('ChildNodes');
    expect(domain).toContain('p.zt == "1"');
    expect(domain).toContain('EnumModuleTargetType.subpage');
    expect(domain).toContain('OrderBy(t => t.px)');
  });

  it('Next /api/menu: session 401, thiếu org 403, upstream 502, preload dataItems, root null', () => {
    expect(menuRoute).toContain('getOrAdoptSession');
    expect(menuRoute).toContain('status: 401');
    expect(menuRoute).toContain('organizeIdMissingResponse');
    expect(menuRoute).toContain('status: 502');
    expect(menuRoute).toContain('parseMenuPreloadParam(req.nextUrl.searchParams)');
    expect(menuRoute).toContain('authorizeMenu: operator.isRoot ? null : tree');
    expect(menuRoute).toContain('orphanCount');
    expect(menuRoute).toContain('buildDataItems');
  });

  it('lib/clients-data: dedupe fail-closed, sort px, cây ChildNodes, dataItems trùng khóa fail-closed', () => {
    expect(clientsData).toContain('ClientsDataConflictError');
    expect(clientsData).toContain('normalizeMenuRows');
    expect(clientsData).toContain('buildAuthorizeMenu');
    expect(clientsData).toContain('buildDataItems');
    expect(clientsData).toContain('ChildNodes');
    expect(clientsData).toContain('orphanCount');
  });

  it('nguồn menu Next khác gốc + residual ghi rõ, không tự promote X-03/A020', () => {
    expect(baseapi).toContain('BuildLoginStatusOpr');
    expect(baseapi).toContain('/api/system/GetMenuList');
    expect(baseapi).toContain('ValidLimit: true');
    expect(doc).toContain('GetMenuListByTopOrg');
    expect(doc).toContain('quyền menu ≠ quyền action');
    expect(doc).toContain('X-07');
    expect(doc).toContain('zt="1"');
    expect(doc).toContain('PARTIAL');
  });
});

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2918 review162 slice5 X-34: deletion inventory/plan cho
 * parent verify khi 461/461. Quy trình 6 bước: Planning (rà lại
 * inventory r159-r161 tại base mới + ref sống cổng Web) ->
 * Review (senior tự approve: plan dòng-chính-xác theo action
 * DELETE/REPOINT/DB/KEEP/FREEZE + rủi ro, số dòng tính động
 * không chốt cứng, manifest freeze giữ nguyên) -> Development
 * (dry-run --plan + docs mục r162) -> Testing (test này +
 * dot2910 + dot2903 + dot2548, eslint targeted) -> Review ->
 * Publishing (commit local chờ parent; TUYỆT ĐỐI không xóa
 * MVC/file, không sửa .NET, không merge/push/deploy/login).
 * X-34 giữ PARTIAL, không tự promote. File này cố ý không chứa
 * literal tên cây gốc/cổng kèm hai chấm để không tự tăng count.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const doc = readFileSync(join(appRoot, 'docs', 'test-deploy-matrix.md'), 'utf8');

interface PlanEntry {
  action: string;
  target: string;
  file: string;
  needle: string;
  detail: string;
  risk: string;
  present: boolean;
  lines: number[];
}
interface DryRun {
  webFiles: number;
  apiFiles: number;
  infraFiles: number;
  baseWebFiles: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestMatches: boolean;
  webTreeBreakdown: Record<string, number>;
  deletionPlan: PlanEntry[];
  deletionPlanMissing: number;
  deletionRisks: string[];
  parentChecklist: string[];
  blockers: string[];
  drift: string[];
  missing: string[];
}

let cached: DryRun | undefined;
function dryRun(): DryRun {
  if (!cached) {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 60_000,
    });
    cached = JSON.parse(out) as DryRun;
  }
  return cached;
}

describe('dot2918 r162 X-34 deletion plan parent verify 461', () => {
  it('plan đủ 24 entry theo action, needle còn tồn tại kèm số dòng', () => {
    const inv = dryRun();
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.deletionPlan).toHaveLength(24);
    const byAction = (a: string) =>
      inv.deletionPlan.filter((e) => e.action === a).length;
    expect(byAction('DELETE')).toBe(8);
    expect(byAction('REPOINT')).toBe(4);
    expect(byAction('DB-REPOINT')).toBe(2);
    expect(byAction('DB-KEEP')).toBe(1);
    expect(byAction('KEEP')).toBe(7);
    expect(byAction('FREEZE')).toBe(2);
    for (const e of inv.deletionPlan) {
      expect(e.present, `${e.action} ${e.target}`).toBe(true);
      expect(e.lines.length, e.target).toBeGreaterThan(0);
      expect(e.detail.length, e.target).toBeGreaterThan(10);
      expect(e.risk.length, e.target).toBeGreaterThan(0);
    }
  }, 60_000);

  it('cây Web 309 breakdown đúng, giữ API 38/Infra 348/Base.Web 138', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.webTreeBreakdown).toEqual({
      Areas: 74,
      Configs: 1,
      Controllers: 52,
      Helpers: 2,
      Hubs: 2,
      Models: 1,
      ['Newtouch.HIS.Base.HOSP' + '.Web.csproj']: 1,
      'Program.cs': 1,
      Shims: 5,
      Views: 132,
      'appsettings.json': 1,
      wwwroot: 37,
    });
    expect(
      Object.values(inv.webTreeBreakdown).reduce((a, b) => a + b, 0),
    ).toBe(309);
    expect(inv.apiFiles).toBe(38);
    expect(inv.infraFiles).toBe(348);
    expect(inv.baseWebFiles).toBe(138);
  }, 60_000);

  it('DELETE/REPOINT/DB/KEEP liệt kê đúng project/sln/docker/launcher/SSO/menu', () => {
    const inv = dryRun();
    const joined = inv.deletionPlan
      .map((e) => `${e.action} ${e.target} ${e.file} ${e.needle} ${e.detail}`)
      .join('\n');
    for (const needle of [
      '{09F67705-2AE3-4ECD-9556-37E430771A7A}',
      'basehosp:',
      'run-base-hosp.sh',
      'run-hosp-stg.sh',
      'setup.sh',
      'sync-assets.sh',
      'DOCKER-SETUP.md',
      'SiteBaseHospWebHost',
      'Sys_Application',
      'Sys_ShortcutMenu',
      'Sys_App_Modules',
      'newtouch.base.web',
      'his-dll-common',
      'NoticeHubTicketVerifier',
      '3533',
    ]) {
      expect(joined, needle).toContain(needle);
    }
    const keep = inv.deletionPlan.filter((e) => e.action === 'KEEP');
    expect(keep.some((e) => e.target.includes('HOSP.API'))).toBe(true);
    expect(keep.some((e) => e.target.includes('Infrastructure'))).toBe(true);
    expect(keep.some((e) => e.target.includes('Base.Web'))).toBe(true);
  }, 60_000);

  it('freeze 153 giữ nguyên + checklist 8 mục + 9 rủi ro', () => {
    const inv = dryRun();
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.parentChecklist).toHaveLength(8);
    expect(inv.deletionRisks).toHaveLength(9);
    const risks = inv.deletionRisks.join('\n');
    for (const needle of [
      '461/461',
      '/Login/UALogin',
      'Sys_ShortcutMenu',
      'newtouch.base.web',
      'ENOENT',
      'NoticeHub',
      'ngoài repo',
      'rollback',
      'ZZFAKE=0',
    ]) {
      expect(risks, needle).toContain(needle);
    }
    expect(inv.blockers).toHaveLength(4);
  }, 60_000);

  it('ma trận ghi mục r162 plan/rủi ro, không tự promote X-34', () => {
    expect(doc).toContain('dot-2918 (r162)');
    expect(doc).toContain('--plan');
    expect(doc).toContain('24 entry');
    expect(doc).toContain('TUYỆT ĐỐI không xóa');
    expect(doc).toContain('không tự promote X-34');
  });
});

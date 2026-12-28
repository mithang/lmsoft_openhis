import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2929 review164 slice3 X-34: verify deletion inventory tại
 * 92bb3d169 + chứng minh API build độc lập về tham chiếu. Quy
 * trình 6 bước: Planning (kiểm kê lại project/solution/docker/
 * launcher/SSO host/menu + freeze) -> Review (senior tự approve:
 * đóng bao ProjectReference đệ quy + HintPath/PackageReference
 * từ API, quét ref sống chưa phân loại ngoài danh sách đã biết,
 * không build .NET trong slice) -> Development (dry-run mở rộng
 * chỉ-đọc + docs/x34-deletion-inventory.md) -> Testing (test
 * này + dot2918/dot2910/dot2903/dot2548) -> Review ->
 * Publishing (commit local chờ parent; KHÔNG xóa MVC, không
 * merge/push/deploy/login). X-34 giữ PARTIAL, không tự promote.
 * File này cố ý không chứa literal tên cây gốc/cổng kèm hai chấm
 * để không tự tăng freeze count 152.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const matrix = readFileSync(
  join(appRoot, 'docs', 'test-deploy-matrix.md'),
  'utf8',
);

interface DryRun {
  webFiles: number;
  apiFiles: number;
  infraFiles: number;
  baseWebFiles: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestMatches: boolean;
  historicalRefs: number;
  projectRefsToWeb: number;
  apiClosureProjects: number;
  apiClosureProjectList: string[];
  apiClosureHintPaths: number;
  apiClosureHintPathList: string[];
  apiClosurePackages: number;
  apiClosureWebRefs: number;
  slnRefsToWeb: number;
  slnRefsToWebList: string[];
  csprojLiveRefsToWeb: number;
  liveUnclassifiedRefs: number;
  liveUnclassifiedList: string[];
  menuSqlPortRefs: number;
  deletionPlan: { action: string; present: boolean }[];
  deletionPlanMissing: number;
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
      timeout: 120_000,
    });
    cached = JSON.parse(out) as DryRun;
  }
  return cached;
}

describe('dot2929 X-34 deletion inventory verify r164', () => {
  it('script vẫn read-only: không API ghi/xóa, không DB/mạng', () => {
    for (const banned of [
      'writeFileSync',
      'appendFileSync',
      'unlinkSync',
      'rmSync',
      'renameSync',
      'mkdirSync',
      'createWriteStream',
      'fetch(',
    ]) {
      expect(script, banned).not.toContain(banned);
    }
    expect(script).toContain('KHÔNG xóa');
  });

  it('inventory cây + freeze khớp filesystem tại base r164', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.apiFiles).toBe(38);
    expect(inv.infraFiles).toBe(348);
    expect(inv.baseWebFiles).toBe(138);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 120_000);

  it('API closure: 2 project, HintPath his-dll-common, chạm Web 0', () => {
    const inv = dryRun();
    expect(inv.apiClosureProjects).toBe(2);
    expect(inv.apiClosureProjectList[0]).toContain('HOSP.API.csproj');
    expect(inv.apiClosureProjectList[1]).toContain(
      'Base.Infrastructure.csproj',
    );
    expect(inv.apiClosureHintPaths).toBe(15);
    expect(inv.apiClosureHintPathList).toHaveLength(11);
    for (const hint of inv.apiClosureHintPathList) {
      expect(hint.startsWith('his-dll-common/Net6/'), hint).toBe(true);
    }
    expect(inv.apiClosurePackages).toBe(22);
    expect(inv.apiClosureWebRefs).toBe(0);
    expect(inv.projectRefsToWeb).toBe(0);
  }, 120_000);

  it('solution/csproj/ref sống/menu SQL: không ref nào ngoài plan', () => {
    const inv = dryRun();
    expect(inv.slnRefsToWeb).toBe(1);
    expect(inv.slnRefsToWebList[0]).toContain('Newtouch.HIS.Base.sln');
    expect(inv.csprojLiveRefsToWeb).toBe(0);
    expect(inv.liveUnclassifiedRefs).toBe(0);
    expect(inv.liveUnclassifiedList).toEqual([]);
    expect(inv.menuSqlPortRefs).toBe(0);
  }, 120_000);

  it('plan 24 entry + checklist 8 + blocker 4 còn nguyên', () => {
    const inv = dryRun();
    expect(inv.deletionPlan).toHaveLength(24);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.parentChecklist).toHaveLength(8);
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers.join('\n')).toContain('461/461');
    expect(inv.blockers.join('\n')).toContain('/Login/UALogin');
  }, 120_000);

  it('docs x34 + ma trận ghi r164, không tự promote X-34', () => {
    expect(doc).toContain('dot-2929');
    expect(doc).toContain('92bb3d169');
    expect(doc).toContain('API closure');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
    expect(matrix).toContain('dot-2929 (r164)');
    expect(matrix).toContain('x34-deletion-inventory.md');
  });
});

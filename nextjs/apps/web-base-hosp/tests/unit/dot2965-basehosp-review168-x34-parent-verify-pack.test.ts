import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2965 review168 slice6 X-34: goi parent-verify xoa Web MVC
 * tai cc463fc53, ma tran 460/461 chi con X-34 PARTIAL. Quy trinh
 * 6 buoc: Planning (gom inventory r164-r167 thanh checklist
 * lenh-chinh-xac theo pha) -> Review (senior tu approve: tach
 * 3 commit freeze+repoint/xoa/chot ma tran, repoint menu DB
 * truoc lenh xoa, baseline build/run API truoc xoa so hau-xoa,
 * dry-run so chot moi cung commit xoa) -> Development (chi
 * docs/x34-parent-verify-pack.md + test nay, khong sua docs
 * x34 khac tranh chong slice) -> Testing (test nay + dry-run
 * --check + eslint targeted) -> Review -> Publishing (commit
 * local cho parent; TUYET DOI khong tu xoa MVC, khong
 * merge/push/login/build nang, HO71 khong dung).
 * X-34 giu PARTIAL, khong tu promote. File nay co y khong chua
 * literal ten cay goc/cuong Web de khong tu tang freeze 152.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as { base: string; sha256: string; entries: unknown[] };

interface PlanEntry {
  action: string;
  file: string;
}
interface DryRunModule {
  DELETION_PLAN: PlanEntry[];
  PARENT_CHECKLIST: string[];
  EXPECTED: Record<string, number>;
}

async function loadModule(): Promise<DryRunModule> {
  const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
  return (await import(
    pathToFileURL(scriptPath).href
  )) as unknown as DryRunModule;
}

describe('dot2965 X-34 parent-verify pack r168', () => {
  it('gate 460/461 kich hoat, chot 461/461 sau xoa+verify, khong tu xoa/promote', () => {
    expect(pack).toContain('cc463fc53');
    expect(pack).toContain('460/461');
    expect(pack).toContain('461/461');
    expect(pack).toContain('chỉ X-34');
    expect(pack).toContain('PARTIAL');
    expect(pack).toContain('worker KHÔNG tự xóa MVC');
    expect(pack).toContain('không tự promote');
    expect(pack).toContain('Quy trình 6 bước (senior tự approve)');
    expect(pack).toContain('77 mục signed-off');
  });

  it('pha 0 tieu chi dung S1-S12 + lenh dry-run chi-doc', () => {
    for (const s of ['S1', 'S3', 'S4', 'S6', 'S7', 'S9', 'S11', 'S12']) {
      expect(pack, s).toContain(`| ${s} |`);
    }
    expect(pack).toContain('x34-deletion-dry-run.mjs --check');
    expect(pack).toContain('x34-deletion-dry-run.mjs --plan');
    expect(pack).toContain('x34-deletion-dry-run.mjs --checklist');
    expect(pack).toContain('/Login/UALogin');
    expect(pack).toContain('ZZFAKE');
    expect(pack).toContain('HO71');
  });

  it('pha 1 freeze 153 = 134 parity-read + 19 comment-only, manifest khop', () => {
    expect(pack).toContain('153 = 134 parity-read');
    expect(pack).toContain('19 comment-only');
    expect(pack).toContain('web-base-hosp 95');
    expect(pack).toContain('web-base-web 37');
    expect(pack).toContain('web-pds 2');
    expect(pack).toContain('direct 13 / indirect 121');
    expect(pack).toContain('count-inventory.mjs');
    expect(pack).toContain('ENOENT');
    expect(manifest.entries).toHaveLength(153);
    expect(manifest.base).toBe('986cb168e');
    expect(pack).toContain(manifest.sha256);
  });

  it('pha 2 KEEP API build/run proof baseline so hau-xoa', () => {
    expect(pack).toContain('HOSP.API **38 file net8.0 cổng 5333**');
    expect(pack).toContain('Infrastructure **348**');
    expect(pack).toContain('Base.Web **138 cổng 5238**');
    expect(pack).toContain('newtouch.base.web');
    expect(pack).toContain('his-dll-common/Net6');
    expect(pack).toContain('dotnet build');
    expect(pack).toContain('Newtouch.HIS.Base.sln -c Release');
    expect(pack).toContain('15333');
    expect(pack).toContain('baseline');
    expect(pack).toContain('run-base-api.sh');
    expect(pack).toContain('net6.0');
  });

  it('pha 3 repoint SSO/tile/mobile/nginx + menu DB backup/rollback', () => {
    expect(pack).toContain('SiteBaseHospWebHost');
    expect(pack).toContain('appsettings.json:102');
    expect(pack).toContain('BusinessConfig.cs:106');
    expect(pack).toContain('web-sso/src/app/page.tsx:55');
    expect(pack).toContain('dotNetPort: 5233');
    expect(pack).toContain('proxy/nginx.conf:4');
    expect(pack).toContain('SELECT Id, Name, Host, zt FROM Sys_Application');
    expect(pack).toContain('FROM Sys_ShortcutMenu');
    expect(pack).toContain('Sys_Module.UrlAddress');
    expect(pack).toContain('@@ROWCOUNT');
    expect(pack).toContain('rollback SQL');
  });

  it('pha 4 xoa tung buoc: cay 309/sln GUID/docker/launcher/setup/sync/docs', () => {
    expect(pack).toContain('git rm -r Newtouch.HIS.Base/');
    expect(pack).toContain('309 file');
    expect(pack).toContain('{09F67705-2AE3-4ECD-9556-37E430771A7A}');
    expect(pack).toContain('docker-compose.yml:359');
    expect(pack).toContain('basehosp');
    expect(pack).toContain('hospapi');
    expect(pack).toContain('git rm run-base-hosp.sh run-hosp-stg.sh');
    expect(pack).toContain('ALL_PORTS');
    expect(pack).toContain('sync-assets.sh');
    expect(pack).toContain('DOCKER-SETUP.md:119');
  });

  it('pha 5 hau-xoa + pha 6 rollback + bang ky parent', () => {
    expect(pack).toContain('docker compose config');
    expect(pack).toContain('/api/health');
    expect(pack).toContain('git revert <commit-xóa>');
    expect(pack).toContain('Bảng ký parent');
    expect(pack).toContain('460/461, ghi rõ mục fail');
  });

  it('plan/checklist dry-run khop goi: 24 entry, checklist 8, so chot goc', async () => {
    const mod = await loadModule();
    expect(mod.DELETION_PLAN).toHaveLength(24);
    const counts: Record<string, number> = {};
    for (const e of mod.DELETION_PLAN) {
      counts[e.action] = (counts[e.action] ?? 0) + 1;
    }
    expect(counts).toEqual({
      DELETE: 8,
      REPOINT: 4,
      'DB-REPOINT': 2,
      'DB-KEEP': 1,
      KEEP: 7,
      FREEZE: 2,
    });
    expect(mod.PARENT_CHECKLIST).toHaveLength(8);
    expect(mod.EXPECTED.webFiles).toBe(309);
    expect(mod.EXPECTED.apiFiles).toBe(38);
    expect(mod.EXPECTED.freezeParityRead).toBe(134);
    expect(mod.EXPECTED.freezeCommentOnly).toBe(19);
    expect(mod.EXPECTED.planGuardViolations).toBe(0);
    expect(pack).toContain('DELETE 8 / REPOINT 4 / DB-REPOINT 2');
  });
});

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3001 review173 slice2 X-34 dry-run REPOINT gate, base
 * 56b6f4ed8, ma tran 460/461 muc chi con X-34 PARTIAL, vong
 * 173. Quy trinh 6 buoc: Planning (r172 dot-2993 da chot ke
 * hoach atomic: mobile type optional + go dotNetPort base +
 * sua test, bo 5233 khoi comment nginx, cap nhat needle
 * dry-run; slice1 dot-3000 lam mobile/nginx, slice2 nay chi
 * gate) -> Review (senior tu approve: EXPECTED
 * mobileRepointed/nginxRepointed=1 do ngu nghia fail-closed
 * + needle vang-mat '!5233', khong phu thuoc cau chu slice1,
 * quay lai 5233 bat ky dau trong 2 file la drift/missing;
 * neo song apiPort 5333/Next 3533 chong xoa trang PASS gia)
 * -> Development (script + test nay + muc r173 inventory
 * doc) -> Testing (synthetic truoc/sau/quay-lai + dry-run
 * --json --check dung trang thai hien tai + eslint) ->
 * Review (branch slice2 CHUA merge slice1: mobile/nginx con
 * 5233 nen --check do dung thiet ke 2 drift + missing !5233;
 * merge slice1+slice2 thi exit 0; blocker/plan/freeze/
 * allowlist/HO71/API guard nguyen) -> Publishing (commit
 * local cho parent; khong merge/push/xoa MVC/login/build,
 * khong dung mobile/nginx/evaluator/freeze/launcher/Shell).
 * File nay co y khong chua literal ten cay goc de khong tu
 * tang freeze count 153.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

interface DryRun {
  mobileRepointed: number;
  nginxRepointed: number;
  drift: string[];
  missing: string[];
  blockers: string[];
  repointRefs: { file: string; needle: string; present: boolean }[];
  deletionPlan: {
    action: string;
    file: string;
    needle: string;
    present: boolean;
  }[];
  deletionPlanMissing: number;
  planGuardViolations: number;
  freezeManifestEntries: number;
}

describe('dot3001 X-34 dry-run REPOINT gate r173 slice2', () => {
  it('script + doc ghi dot-3001 r173, trang thai chua merge slice1', () => {
    expect(script).toContain('dot-3001 r173 slice2');
    expect(script).toContain('CHƯA merge');
    expect(script).toContain('ĐỎ ĐÚNG THIẾT');
    expect(doc).toContain('dot-3001');
    expect(doc).toContain('vòng 173');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('mobileRepointed=1');
    expect(doc).toContain('nginxRepointed=1');
    expect(doc).toContain('!5233');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });

  it('detector synthetic: truoc=0, sau repoint=1, quay lai 5233=0', async () => {
    const mod = (await import(pathToFileURL(scriptPath).href)) as {
      EXPECTED: Record<string, number>;
      isMobileRepointed: (src: string) => boolean;
      isNginxRepointed: (src: string) => boolean;
      DELETION_PLAN: { action: string; file: string; needle: string }[];
      validateDeletionPlan: (
        plan: { action: string; file: string }[],
      ) => string[];
    };
    expect(mod.EXPECTED.mobileRepointed).toBe(1);
    expect(mod.EXPECTED.nginxRepointed).toBe(1);
    // Truoc repoint (hien trang base).
    expect(
      mod.isMobileRepointed('dotNetPort: 5233,\n  apiPort: 5333,'),
    ).toBe(false);
    expect(mod.isNginxRepointed('# Base HOSP 5233,\n# Next 3533')).toBe(
      false,
    );
    // Sau repoint slice1: go dotNetPort/comment 5233, giu neo.
    expect(mod.isMobileRepointed('apiPort: 5333,')).toBe(true);
    expect(
      mod.isMobileRepointed('dotNetPort: 3533,\n  apiPort: 5333,'),
    ).toBe(true);
    expect(mod.isNginxRepointed('# web-base-hosp 3533')).toBe(true);
    // Quay lai 5233 du chi comment lich su / upstream: fail.
    expect(
      mod.isMobileRepointed('// Base HOSP 5233\napiPort: 5333,'),
    ).toBe(false);
    expect(
      mod.isNginxRepointed('# 3533\nupstream x { server 127.0.0.1:5233; }'),
    ).toBe(false);
    // Xoa trang / mat neo song khong PASS gia.
    expect(mod.isMobileRepointed('')).toBe(false);
    expect(mod.isMobileRepointed('khong con cong nao')).toBe(false);
    expect(mod.isNginxRepointed('')).toBe(false);
    expect(mod.isNginxRepointed('# khong con cong nao')).toBe(false);
    // Plan REPOINT mobile/nginx needle vang-mat, guard nguyen.
    const repoint = mod.DELETION_PLAN.filter((e) => e.action === 'REPOINT');
    expect(repoint).toHaveLength(4);
    expect(
      repoint.find((e) => e.file.includes('mobile'))?.needle,
    ).toBe('!5233');
    expect(repoint.find((e) => e.file.includes('nginx'))?.needle).toBe(
      '!5233',
    );
    expect(mod.validateDeletionPlan(mod.DELETION_PLAN)).toEqual([]);
  });

  it('dry-run --check dung trang thai: chua slice1 do, du slice1 xanh', () => {
    const mobile = readFileSync(
      join(repoRoot, 'nextjs/apps/mobile/src/features/base/module.ts'),
      'utf8',
    );
    const nginx = readFileSync(join(repoRoot, 'proxy/nginx.conf'), 'utf8');
    const slice1Merged = !mobile.includes('5233') && !nginx.includes('5233');

    const r = spawnSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
      maxBuffer: 32 * 1024 * 1024,
    });
    const inv = JSON.parse(r.stdout) as DryRun;
    expect(inv.freezeManifestEntries).toBe(115);
    expect(inv.planGuardViolations).toBe(0);
    expect(inv.blockers).toHaveLength(1); // dot-3024 hau-xoa
    expect(inv.repointRefs).toHaveLength(4);
    expect(
      inv.repointRefs.filter((x) => x.needle === '!5233'),
    ).toHaveLength(2);
    if (slice1Merged) {
      expect(r.status).toBe(0);
      expect(inv.drift).toEqual([]);
      expect(inv.missing).toEqual([]);
      expect(inv.mobileRepointed).toBe(1);
      expect(inv.nginxRepointed).toBe(1);
      expect(inv.deletionPlanMissing).toBe(0);
      expect(inv.blockers[0]).toContain('461/461');
    } else {
      // Trang thai branch slice2 hien tai: do dung thiet ke,
      // chi drift/missing mobile+nginx, khong drift la.
      expect(r.status).toBe(1);
      expect(inv.mobileRepointed).toBe(0);
      expect(inv.nginxRepointed).toBe(0);
      expect(inv.drift.join('\n')).toContain('mobileRepointed');
      expect(inv.drift.join('\n')).toContain('nginxRepointed');
      expect(inv.drift).toHaveLength(2);
      expect(inv.missing.join('\n')).toContain('!5233');
      expect(inv.missing).toHaveLength(4);
      expect(inv.blockers[1]).toContain('chưa đủ 4/4');
    }
  }, 180_000);
});

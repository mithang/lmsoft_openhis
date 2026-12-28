import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2993 review172 slice3 X-34 mobile/nginx gate, base
 * 3211aeb54, 460/461 muc chi con X-34 PARTIAL, vong 172.
 * Quy trinh 6 buoc senior tu approve trong inventory doc.
 * Khoa phan loai DELETE/REPOINT/KEEP + chung minh mobile
 * dotNetPort khong co consumer runtime va nginx khong co
 * upstream 5233. Khong sua dry-run/freeze/middleware/mobile
 * logic, khong xoa MVC, HO71 khong dung.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('dot2993 X-34 mobile/nginx gate vong 172', () => {
  it('doc ghi base, 460/461, phan loai va quyet dinh atomic', () => {
    expect(doc).toContain('Rà r172 (dot-2993)');
    expect(doc).toContain('3211aeb54');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng\n172');
    for (const marker of [
      'nextjs/apps/mobile/src/features/base/module.ts:14',
      'nextjs/apps/mobile/src/lib/modules.ts:30',
      'nextjs/apps/mobile/src/lib/__tests__/modules.test.ts:17',
      'proxy/nginx.conf:4',
      'run-base-hosp.sh:2,8,11,14',
      'setup.sh:76',
      'nextjs/deploy/run-next-portal.sh:26',
      'consumer\nruntime ngoài định nghĩa/type/test = **0**',
      'atomic một commit',
      'senior tự\napprove',
      'KHÔNG xóa gì',
      'không tự promote',
      'HO71 không đụng',
    ]) {
      expect(doc).toContain(marker);
    }
  });

  it('nginx: 5233 chi o comment, 0 upstream/proxy_pass 5233', () => {
    const nginx = readRepo('proxy/nginx.conf');
    expect(nginx).toContain('Base HOSP 5233');
    expect(nginx).toContain('web-base-hosp 3533');
    expect(nginx).toContain('KHONG co upstream/location');
    const liveLines = nginx
      .split('\n')
      .filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
    expect(liveLines.some((l) => l.includes('5233'))).toBe(false);
    expect(liveLines.filter((l) => l.includes('upstream '))).toHaveLength(3);
    expect(nginx).toContain('server 127.0.0.1:5208');
    expect(nginx).toContain('server 127.0.0.1:5220');
  });

  it('mobile: dotNetPort 19 lan, chi dinh nghia/type/test', () => {
    const base = readRepo('nextjs/apps/mobile/src/features/base/module.ts');
    expect(base).toContain('dotNetPort: 5233');
    expect(base).toContain('apiPort: 5333');
    expect(readRepo('nextjs/apps/mobile/src/lib/modules.ts')).toContain(
      'dotNetPort: number;',
    );
    expect(
      readRepo('nextjs/apps/mobile/src/lib/__tests__/modules.test.ts'),
    ).toContain("byId['base']?.dotNetPort).toBe(5233)");

    const mobileSrc = join(repoRoot, 'nextjs/apps/mobile/src');
    const hits = walk(mobileSrc)
      .filter((p) => /\.(ts|tsx)$/.test(p))
      .flatMap((p) =>
        readFileSync(p, 'utf8')
          .split('\n')
          .filter((l) => l.includes('dotNetPort'))
          .map((l) => `${p}:${l.trim()}`),
      );
    // 9 dinh nghia module + 1 type + 9 expect test = 19.
    expect(hits).toHaveLength(19);
    expect(
      hits.every(
        (h) =>
          h.includes('/features/') ||
          h.includes('/lib/modules.ts') ||
          h.includes('/lib/__tests__/modules.test.ts'),
      ),
    ).toBe(true);
  });

  it('KEEP Next/API 3533/5333 va DELETE launcher con nguyen', () => {
    expect(readRepo('nextjs/deploy/run-next-portal.sh')).toContain(
      'web-base-hosp) port=3533',
    );
    expect(readRepo('nextjs/deploy/recovery-next.sh')).toContain(
      '[web-base-hosp]=3533',
    );
    const apiLauncher = readRepo('run-base-api.sh');
    expect(apiLauncher).toContain('# Base HOSP API on 5333');
    expect(apiLauncher).toContain('ASPNETCORE_URLS=http://127.0.0.1:5333');
    for (const rel of ['run-base-hosp.sh', 'run-hosp-stg.sh', 'setup.sh']) {
      expect(existsSync(join(repoRoot, rel))).toBe(true);
      expect(readRepo(rel)).toContain('5233');
    }
  });
});
